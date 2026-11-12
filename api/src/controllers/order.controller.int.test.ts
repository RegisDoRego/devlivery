import { describe, it } from "node:test";
import assert from "node:assert/strict";
import argon2 from "argon2";
import { prisma } from "../models/index.ts";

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

describe("[GET] /api/orders", () => {
  it("should return the open orders of other clients to an authenticated developer", async () => {
    // Arrange
    const hashedPassword = await argon2.hash(PASSWORD);

    const client = await prisma.user.create({
      data: {
        firstname: "Client",
        lastname: "Test",
        email: "client@test.io",
        password: hashedPassword,
      },
    });
    const developer = await prisma.user.create({
      data: {
        firstname: "Dev",
        lastname: "Test",
        email: "dev@test.io",
        password: hashedPassword,
        developerProfile: { create: { priceHour: 50 } },
      },
    });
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
  it("should create a new order", async () => {
    //Arrange
    const hashedPassword = await argon2.hash(PASSWORD);

    const client = await prisma.user.create({
      data: {
        firstname: "Client",
        lastname: "Test",
        email: "client@test.io",
        password: hashedPassword,
      },
    });

    const cookie = await loginAndGetCookie(client.email);
    const react = await prisma.stack.create({
      data: { name: "React" },
    });
    // Act
    const httpResponse = await fetch(`${BASE_URL}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: cookie },
      body: JSON.stringify({
        title: "Test order number 1",
        description: "Description du test Order number 1",
        stackId: react.id,
      }),
    });
    const body = await httpResponse.json();
    //Assert
    assert.equal(httpResponse.status, 201);
    assert.equal(body.id, 1);
    assert.equal(body.title, "Test order number 1");
    assert.equal(body.description, "Description du test Order number 1");
  });
});
