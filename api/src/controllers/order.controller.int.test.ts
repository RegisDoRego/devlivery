import { describe, it } from "node:test";
import assert from "node:assert/strict";
import argon2 from "argon2";
import { prisma } from "../models/index.ts";
import { isAuthenticated } from "../middlewares/authenticated.middleware.ts";
import { isDeveloper } from "../middlewares/is-developer.middleware.ts";

const BASE_URL = `http://localhost:${process.env.PORT}/api`;
const PASSWORD = "Password123!";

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

describe("[GET] /api/orders", () => {
  it("should return the open orders of other clients to an authenticated developer", async () => {
    // Arrange
    const client = await createUser("client@test.io");
    const developer = await createUser("dev@test.io", { isDeveloper: true });
    const [react, node] = await prisma.stack.createManyAndReturn({
      data: [{ name: "React" }, { name: "Node.js" }],
    });
    assert.ok(react && node);

    const openOrders = await prisma.order.createManyAndReturn({
      data: [
        {
          clientId: client.id,
          stackId: react.id,
          title: "Test Order number 1",
          description: "Description du test Order number 1",
          isOpen: true,
        },
        {
          clientId: client.id,
          stackId: node.id,
          title: "Test Order number 2",
          description: "Description du test Order number 2",
          isOpen: true,
        },
      ],
    });
    // Must not be returned: not open, and an order created by the developer themself
    await prisma.order.createMany({
      data: [
        {
          clientId: client.id,
          stackId: react.id,
          title: "Closed order",
          description: "Not open",
          isOpen: false,
        },
        {
          clientId: developer.id,
          stackId: node.id,
          title: "Own order",
          description: "Created by the developer",
          isOpen: true,
        },
      ],
    });

    const cookie = await loginAndGetCookie(developer.email);

    // Act
    const httpResponse = await fetch(`${BASE_URL}/orders`, {
      headers: { Cookie: cookie },
    });
    const body = await httpResponse.json();

    // Assert
    assert.strictEqual(httpResponse.status, 200);
    assert.strictEqual(body.length, openOrders.length);

    // Orders inserted in the same statement share the same createdAt: compare them by id
    body.sort((a: { id: number }, b: { id: number }) => a.id - b.id);
    openOrders.sort((a, b) => a.id - b.id);

    for (const [i, expected] of openOrders.entries()) {
      const actual = body[i];
      assert.strictEqual(actual.id, expected.id);
      assert.strictEqual(actual.stackId, expected.stackId);
      assert.strictEqual(actual.title, expected.title);
      assert.strictEqual(actual.description, expected.description);
      assert.strictEqual(actual.createdAt, expected.createdAt.toISOString());
      assert.strictEqual(actual.updatedAt, expected.updatedAt.toISOString());
    }
  });

  it("should return 401 when the user is not authenticated", async () => {
    const httpResponse = await fetch(`${BASE_URL}/orders`);

    assert.strictEqual(httpResponse.status, 401);
  });
});

describe("[POST] /api/orders", () => {
  const SEARCH_DURATION_MS = 2 * 60 * 60 * 1000;

  it("should create a new order", async () => {
    // Arrange
    const client = await createUser("client@test.io");
    const cookie = await loginAndGetCookie(client.email);
    const react = await prisma.stack.create({ data: { name: "React" } });
    const payload = {
      title: "Test order number 1",
      description: "Description du test Order number 1",
      stackId: react.id,
    };

    // Act
    const before = Date.now();
    const httpResponse = await fetch(`${BASE_URL}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify(payload),
    });
    const after = Date.now();
    const body = await httpResponse.json();

    // Assert: HTTP response
    assert.strictEqual(httpResponse.status, 201);
    assert.strictEqual(body.message, "Order created successfully");
    assert.strictEqual(typeof body.id, "number");
    assert.strictEqual(body.clientId, client.id);
    assert.strictEqual(body.title, payload.title);
    assert.strictEqual(body.description, payload.description);
    assert.strictEqual(body.stackId, payload.stackId);
    assert.strictEqual(body.status, "searching");
    assert.strictEqual(body.isOpen, true);

    // deadlineAt = request time + 2h (bounded by the time before/after the request)
    const deadline = new Date(body.deadlineAt).getTime();
    assert.ok(deadline >= before + SEARCH_DURATION_MS);
    assert.ok(deadline <= after + SEARCH_DURATION_MS);

    // Assert: database, compared with the expected values (not with the response)
    const orders = await prisma.order.findMany();
    assert.strictEqual(orders.length, 1);
    const [saved] = orders;
    assert.ok(saved);
    assert.strictEqual(saved.id, body.id);
    assert.strictEqual(saved.clientId, client.id);
    assert.strictEqual(saved.title, payload.title);
    assert.strictEqual(saved.description, payload.description);
    assert.strictEqual(saved.stackId, payload.stackId);
    assert.strictEqual(saved.status, "searching");
    assert.strictEqual(saved.isOpen, true);
    assert.strictEqual(saved.deadlineAt?.getTime(), deadline);
  });

  it("should return 401 when the user is not authenticated", async () => {
    // Arrange: a valid body, so that only the missing session can explain the refusal
    const node = await prisma.stack.create({ data: { name: "Node.js" } });

    // Act
    const httpResponse = await fetch(`${BASE_URL}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Test order number 2",
        description: "Description du test Order number 2",
        stackId: node.id,
      }),
    });

    // Assert
    assert.strictEqual(httpResponse.status, 401);
    assert.strictEqual(await prisma.order.count(), 0);
  });

  it("should return 400 when the body is invalid", async () => {
    // Arrange
    const client = await createUser("client@test.io");
    const cookie = await loginAndGetCookie(client.email);
    const node = await prisma.stack.create({ data: { name: "Node.js" } });

    // Act: stackId sent as a string instead of a number
    const httpResponse = await fetch(`${BASE_URL}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        title: "Test order number 2",
        description: "Description du test Order number 2",
        stackId: node.id.toString(),
      }),
    });
    const body = await httpResponse.json();

    // Assert: a Zod validation error on stackId (not the "Invalid JSON" 400)
    assert.strictEqual(httpResponse.status, 400);
    assert.match(body.error, /stackId/);
    assert.strictEqual(await prisma.order.count(), 0);
  });
});

describe("[POST] /api/orders/:id/propose", () => {
  const PROPOSAL_DURATION_MS = 15 * 60 * 1000;

  it("should create a pending proposal from the developer on an open order", async () => {
    // Arrange
    const client = await createUser("client@test.io");
    const developer = await createUser("dev@test.io", { isDeveloper: true });
    const react = await prisma.stack.create({ data: { name: "React" } });
    const testOrder = await prisma.order.create({
      data: {
        clientId: client.id,
        title: "Test order 3",
        description: "Content of test order number 3",
        stackId: react.id,
        isOpen: true,
      },
    });
    // Proposal.developerId points to the developer profile, not to the user
    const profile = await prisma.developerProfile.findUnique({
      where: { userId: developer.id },
    });
    assert.ok(profile);
    const cookie = await loginAndGetCookie(developer.email);

    // Act: no body, the server derives everything from the session and the URL
    const before = Date.now();
    const httpResponse = await fetch(
      `${BASE_URL}/orders/${testOrder.id}/propose`,
      { method: "POST", headers: { Cookie: cookie } },
    );
    const after = Date.now();
    const body = await httpResponse.json();

    // Assert: HTTP response
    assert.strictEqual(httpResponse.status, 201);
    assert.strictEqual(body.message, "Proposal sent");

    // Assert: database
    const proposals = await prisma.proposal.findMany();
    assert.strictEqual(proposals.length, 1);
    const [proposal] = proposals;
    assert.ok(proposal);
    assert.strictEqual(proposal.orderId, testOrder.id);
    assert.strictEqual(proposal.developerId, profile.id);
    assert.strictEqual(proposal.initiatedBy, "developer");
    assert.strictEqual(proposal.status, "pending");
    assert.strictEqual(proposal.priceHour, profile.priceHour);

    // expiresAt = request time + 15 min (bounded by the time before/after the request)
    const expiresAt = proposal.expiresAt.getTime();
    assert.ok(expiresAt >= before + PROPOSAL_DURATION_MS);
    assert.ok(expiresAt <= after + PROPOSAL_DURATION_MS);
  });
});
