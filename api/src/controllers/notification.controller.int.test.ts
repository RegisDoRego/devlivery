import { describe, it } from "node:test";
import assert from "node:assert/strict";
import argon2 from "argon2";
import { prisma } from "../models/index.ts";

const BASE_URL = `http://localhost:${process.env.PORT}/api`;
const PASSWORD = "Password123!";

// Same helpers as order.controller.int.test.ts (rootDir is ./src: they cannot live in test/)

// Logs a user in and returns the session cookie to send with the next requests
async function loginAndGetCookie(email: string): Promise<string> {
  const response = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  assert.strictEqual(response.status, 200);

  const cookie = response.headers.get("set-cookie");
  assert.ok(cookie, "login should return a session cookie");
  return cookie.split(";")[0] ?? "";
}

// Creates a user (with a developer profile if requested) using the shared test password
async function createUser(email: string, { isDeveloper = false } = {}) {
  return prisma.user.create({
    data: {
      firstname: isDeveloper ? "Dev" : "Client",
      lastname: "Test",
      email,
      password: await argon2.hash(PASSWORD),
      ...(isDeveloper
        ? {
            developerProfile: {
              create: { priceHour: 50, availability: "available" },
            },
          }
        : {}),
    },
  });
}

// A notification always belongs to an order: create one for the given client
async function createOrder(clientId: number, title = "Test order") {
  const stack = await prisma.stack.upsert({
    where: { name: "React" },
    update: {},
    create: { name: "React" },
  });
  return prisma.order.create({
    data: {
      clientId,
      stackId: stack.id,
      title,
      description: `Description of ${title}`,
      isOpen: true,
    },
  });
}

// Builds notifications one minute apart, the last one being the most recent
function minutesAgo(minutes: number) {
  return new Date(Date.now() - minutes * 60_000);
}

describe("Notification persistence", () => {
  it("should save a notification for the developer when the client declines their proposal", async () => {
    // Arrange
    const client = await createUser("client@test.io");
    const developer = await createUser("dev@test.io", { isDeveloper: true });
    const order = await createOrder(client.id, "Fix my login page");
    const profile = await prisma.developerProfile.findUnique({
      where: { userId: developer.id },
    });
    assert.ok(profile);
    const proposal = await prisma.proposal.create({
      data: {
        orderId: order.id,
        developerId: profile.id,
        initiatedBy: "developer",
        priceHour: profile.priceHour,
      },
    });
    const clientCookie = await loginAndGetCookie(client.email);

    // Act: the client declines the developer's proposal
    const declineResponse = await fetch(
      `${BASE_URL}/proposals/${proposal.id}/decline`,
      { method: "PATCH", headers: { Cookie: clientCookie } },
    );

    // Assert: the action succeeded
    assert.strictEqual(declineResponse.status, 200);

    // Assert: database (notifyUser is awaited, so the row exists once the response is sent)
    const notifications = await prisma.notification.findMany();
    assert.strictEqual(
      notifications.length,
      1,
      "only the developer is notified",
    );
    const [saved] = notifications;
    assert.ok(saved);
    assert.strictEqual(saved.userId, developer.id);
    assert.strictEqual(saved.orderId, order.id);
    assert.strictEqual(saved.type, "order:status");
    assert.strictEqual(
      saved.text,
      "Votre proposition sur « Fix my login page » a été refusée",
    );
    assert.strictEqual(saved.readAt, null);

    // Assert: the developer gets it from the API, even without having been connected
    const developerCookie = await loginAndGetCookie(developer.email);
    const listResponse = await fetch(`${BASE_URL}/notifications`, {
      headers: { Cookie: developerCookie },
    });
    const body = await listResponse.json();

    assert.strictEqual(listResponse.status, 200);
    assert.strictEqual(body.unreadCount, 1);
    assert.strictEqual(body.notifications.length, 1);
    assert.strictEqual(body.notifications[0].id, saved.id);
    assert.strictEqual(body.notifications[0].readAt, null);
  });
});

describe("[GET] /api/notifications", () => {
  it("should return only the user's notifications, newest first, with the unread count", async () => {
    // Arrange
    const user = await createUser("user@test.io");
    const otherUser = await createUser("other@test.io");
    const order = await createOrder(user.id);
    const [oldest, middle, newest] =
      await prisma.notification.createManyAndReturn({
        data: [
          {
            userId: user.id,
            orderId: order.id,
            type: "order:status",
            text: "Oldest",
            createdAt: minutesAgo(3),
            readAt: minutesAgo(1), // already read
          },
          {
            userId: user.id,
            orderId: order.id,
            type: "order:proposal",
            text: "Middle",
            createdAt: minutesAgo(2),
          },
          {
            userId: user.id,
            orderId: order.id,
            type: "message:new",
            text: "Newest",
            createdAt: minutesAgo(1),
          },
        ],
      });
    assert.ok(oldest && middle && newest);
    // Must not be returned: it belongs to someone else
    await prisma.notification.create({
      data: {
        userId: otherUser.id,
        orderId: order.id,
        type: "order:status",
        text: "Not yours",
      },
    });
    const cookie = await loginAndGetCookie(user.email);

    // Act
    const httpResponse = await fetch(`${BASE_URL}/notifications`, {
      headers: { Cookie: cookie },
    });
    const body = await httpResponse.json();

    // Assert
    assert.strictEqual(httpResponse.status, 200);
    assert.deepStrictEqual(
      body.notifications.map((n: { id: number }) => n.id),
      [newest.id, middle.id, oldest.id],
    );
    assert.strictEqual(body.unreadCount, 2);
  });

  it("should return the 20 most recent notifications but count every unread one", async () => {
    // Arrange: 25 unread notifications, one minute apart
    const user = await createUser("user@test.io");
    const order = await createOrder(user.id);
    await prisma.notification.createMany({
      data: Array.from({ length: 25 }, (_, i) => ({
        userId: user.id,
        orderId: order.id,
        type: "order:status",
        text: `Notification ${i + 1}`,
        createdAt: minutesAgo(25 - i), // "Notification 25" is the most recent
      })),
    });
    const cookie = await loginAndGetCookie(user.email);

    // Act
    const httpResponse = await fetch(`${BASE_URL}/notifications`, {
      headers: { Cookie: cookie },
    });
    const body = await httpResponse.json();

    // Assert
    assert.strictEqual(httpResponse.status, 200);
    assert.strictEqual(body.notifications.length, 20);
    assert.strictEqual(body.notifications[0].text, "Notification 25");
    assert.strictEqual(body.notifications[19].text, "Notification 6");
    // The badge counts the unread ones that are not loaded too
    assert.strictEqual(body.unreadCount, 25);
  });

  it("should return 401 when the user is not authenticated", async () => {
    const httpResponse = await fetch(`${BASE_URL}/notifications`);

    assert.strictEqual(httpResponse.status, 401);
  });
});

describe("[PATCH] /api/notifications/:id/read", () => {
  it("should mark the user's notification as read, and accept a second call", async () => {
    // Arrange
    const user = await createUser("user@test.io");
    const order = await createOrder(user.id);
    const notification = await prisma.notification.create({
      data: {
        userId: user.id,
        orderId: order.id,
        type: "order:status",
        text: "To read",
      },
    });
    const cookie = await loginAndGetCookie(user.email);
    const url = `${BASE_URL}/notifications/${notification.id}/read`;

    // Act
    const httpResponse = await fetch(url, {
      method: "PATCH",
      headers: { Cookie: cookie },
    });

    // Assert
    assert.strictEqual(httpResponse.status, 204);
    const saved = await prisma.notification.findUnique({
      where: { id: notification.id },
    });
    assert.ok(saved?.readAt, "readAt should be set");

    // Act + Assert: already read is not an error, and readAt keeps its first value
    const secondResponse = await fetch(url, {
      method: "PATCH",
      headers: { Cookie: cookie },
    });
    assert.strictEqual(secondResponse.status, 204);
    const afterSecondCall = await prisma.notification.findUnique({
      where: { id: notification.id },
    });
    assert.deepStrictEqual(afterSecondCall?.readAt, saved.readAt);
  });

  it("should return 404 for another user's notification and leave it unread", async () => {
    // Arrange
    const user = await createUser("user@test.io");
    const owner = await createUser("owner@test.io");
    const order = await createOrder(owner.id);
    const notification = await prisma.notification.create({
      data: {
        userId: owner.id,
        orderId: order.id,
        type: "order:status",
        text: "Not yours",
      },
    });
    const cookie = await loginAndGetCookie(user.email);

    // Act
    const httpResponse = await fetch(
      `${BASE_URL}/notifications/${notification.id}/read`,
      { method: "PATCH", headers: { Cookie: cookie } },
    );

    // Assert: same answer as a notification that does not exist
    assert.strictEqual(httpResponse.status, 404);
    const saved = await prisma.notification.findUnique({
      where: { id: notification.id },
    });
    assert.strictEqual(saved?.readAt, null);
  });

  it("should return 400 when the id is not a number", async () => {
    const user = await createUser("user@test.io");
    const cookie = await loginAndGetCookie(user.email);

    const httpResponse = await fetch(`${BASE_URL}/notifications/abc/read`, {
      method: "PATCH",
      headers: { Cookie: cookie },
    });

    assert.strictEqual(httpResponse.status, 400);
  });
});

describe("[PATCH] /api/notifications/read", () => {
  // Two orders for the user, and a notification for someone else on the first one
  async function arrange() {
    const user = await createUser("user@test.io");
    const otherUser = await createUser("other@test.io");
    const firstOrder = await createOrder(user.id, "First order");
    const secondOrder = await createOrder(user.id, "Second order");
    await prisma.notification.createMany({
      data: [
        {
          userId: user.id,
          orderId: firstOrder.id,
          type: "message:new",
          text: "1",
        },
        {
          userId: user.id,
          orderId: firstOrder.id,
          type: "order:status",
          text: "2",
        },
        {
          userId: user.id,
          orderId: secondOrder.id,
          type: "message:new",
          text: "3",
        },
        {
          userId: otherUser.id,
          orderId: firstOrder.id,
          type: "message:new",
          text: "4",
        },
      ],
    });
    const cookie = await loginAndGetCookie(user.email);
    return { user, otherUser, firstOrder, secondOrder, cookie };
  }

  function countUnread(where: { userId: number; orderId?: number }) {
    return prisma.notification.count({ where: { ...where, readAt: null } });
  }

  it("should mark only the given order's notifications of the user as read", async () => {
    // Arrange
    const { user, otherUser, firstOrder, secondOrder, cookie } =
      await arrange();

    // Act
    const httpResponse = await fetch(
      `${BASE_URL}/notifications/read?orderId=${firstOrder.id}`,
      { method: "PATCH", headers: { Cookie: cookie } },
    );

    // Assert
    assert.strictEqual(httpResponse.status, 204);
    assert.strictEqual(
      await countUnread({ userId: user.id, orderId: firstOrder.id }),
      0,
    );
    assert.strictEqual(
      await countUnread({ userId: user.id, orderId: secondOrder.id }),
      1,
      "the other order is untouched",
    );
    assert.strictEqual(
      await countUnread({ userId: otherUser.id }),
      1,
      "another user's notification on the same order is untouched",
    );
  });

  it("should mark all of the user's notifications as read without orderId", async () => {
    // Arrange
    const { user, otherUser, cookie } = await arrange();

    // Act
    const httpResponse = await fetch(`${BASE_URL}/notifications/read`, {
      method: "PATCH",
      headers: { Cookie: cookie },
    });

    // Assert
    assert.strictEqual(httpResponse.status, 204);
    assert.strictEqual(await countUnread({ userId: user.id }), 0);
    assert.strictEqual(await countUnread({ userId: otherUser.id }), 1);
  });

  it("should return 400 when orderId is not a number", async () => {
    const { cookie } = await arrange();

    const httpResponse = await fetch(
      `${BASE_URL}/notifications/read?orderId=abc`,
      { method: "PATCH", headers: { Cookie: cookie } },
    );

    assert.strictEqual(httpResponse.status, 400);
  });
});
