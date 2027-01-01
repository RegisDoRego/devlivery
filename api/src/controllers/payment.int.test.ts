import { beforeEach, describe, it, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { setTimeout } from "node:timers/promises";
import argon2 from "argon2";
import { prisma } from "../models/index.ts";
import { stripe, webhookSecret } from "../lib/stripe.ts";
import { confirmExpiredOrders } from "../lib/order-sweeper.ts";

const BASE_URL = `http://localhost:${process.env.PORT}/api`;
const PASSWORD = "Password123!";
const MINUTE = 60 * 1000;

// ---------- Fake Stripe: no network, no real key ----------

type FakeIntent = { id: string; status: string; captures: number };
const intents = new Map<string, FakeIntent>();

function findIntent(id: string) {
  const intent = intents.get(id);
  if (!intent) throw new Error(`Unknown intent ${id}`);
  return intent;
}

// Same rule as Stripe: only a held payment can be captured or cancelled
function settle(id: string, status: "succeeded" | "canceled") {
  const intent = findIntent(id);
  if (intent.status !== "requires_capture")
    throw new Error(`Intent ${id} is ${intent.status}`);
  intent.status = status;
  return intent;
}

beforeEach((t) => {
  const { mock } = t as TestContext;
  const usedKeys = new Set<string>();
  intents.clear();

  mock.method(stripe.paymentIntents, "retrieve", async (id: string) => {
    const intent = { ...findIntent(id) };
    await setTimeout(100); // network delay: lets two simultaneous requests overlap
    return intent;
  });
  mock.method(stripe.paymentIntents, "cancel", async (id: string) =>
    settle(id, "canceled"),
  );
  mock.method(
    stripe.paymentIntents,
    "capture",
    async (
      id: string,
      _params: object,
      options: { idempotencyKey: string },
    ) => {
      // Same key = same answer, without a second charge
      if (usedKeys.has(options.idempotencyKey)) return findIntent(id);
      usedKeys.add(options.idempotencyKey);
      const intent = settle(id, "succeeded");
      intent.captures += 1;
      return intent;
    },
  );
});

// Sends a signed event to the webhook, like Stripe does
async function sendEvent(type: string, object: object, secret = webhookSecret) {
  const payload = JSON.stringify({
    id: "evt_test",
    object: "event",
    type,
    data: { object },
  });
  const signature = stripe.webhooks.generateTestHeaderString({
    payload,
    secret,
  });
  const response = await fetch(`${BASE_URL}/webhooks/stripe`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "stripe-signature": signature,
    },
    body: payload,
  });
  return response.status;
}

// The client has filled in the card form: Stripe holds the money and tells the API
async function pay(proposalId: number, intentId = "pi_test") {
  if (!intents.has(intentId))
    intents.set(intentId, {
      id: intentId,
      status: "requires_capture",
      captures: 0,
    });
  const status = await sendEvent("checkout.session.completed", {
    metadata: { proposalId: String(proposalId) },
    payment_intent: intentId,
  });
  assert.strictEqual(status, 200);
}

// ---------- Helpers ----------

async function createUser(email: string, { isDeveloper = false } = {}) {
  return prisma.user.create({
    data: {
      firstname: isDeveloper ? "Dev" : "Client",
      lastname: "Test",
      email,
      password: await argon2.hash(PASSWORD),
      ...(isDeveloper && {
        developerProfile: {
          create: { priceHour: 50, availability: "available" },
        },
      }),
    },
    include: { developerProfile: true },
  });
}

// Logs a user in and returns a function that sends requests as this user
async function loginAs(email: string) {
  const login = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  assert.strictEqual(login.status, 200);
  const cookie = login.headers.get("set-cookie")?.split(";")[0] ?? "";

  return async (method: string, path: string) => {
    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: { Cookie: cookie },
    });
    return { status: response.status, body: await response.json() };
  };
}

// An order with one pending proposal: sent by the developer (open order) or by the client (direct offer)
async function createScenario(initiatedBy: "client" | "developer") {
  const client = await createUser("client@test.io");
  const developer = await createUser("dev@test.io", { isDeveloper: true });
  const stack = await prisma.stack.create({ data: { name: "React" } });
  const order = await prisma.order.create({
    data: {
      clientId: client.id,
      stackId: stack.id,
      title: "Test order",
      description: "Description of the test order",
      isOpen: initiatedBy === "developer",
      proposals: {
        create: {
          developerId: developer.developerProfile!.id,
          initiatedBy,
          priceHour: 50,
        },
      },
    },
    include: { proposals: true },
  });

  return {
    client,
    developer,
    orderId: order.id,
    proposalId: order.proposals[0]!.id,
    asClient: await loginAs(client.email),
    asDeveloper: await loginAs(developer.email),
  };
}

// A paid order whose work is finished
async function createDeliveredOrder() {
  const scenario = await createScenario("developer");
  await pay(scenario.proposalId);
  const { status } = await scenario.asDeveloper(
    "PATCH",
    `/orders/${scenario.orderId}/complete`,
  );
  assert.strictEqual(status, 200);
  return scenario;
}

function findOrder(id: number) {
  return prisma.order.findUniqueOrThrow({
    where: { id },
    include: { payment: true, proposals: { orderBy: { id: "asc" } } },
  });
}

// ---------- Tests ----------

describe("[POST] /api/proposals/:id/checkout", () => {
  it("should hold one hour at the developer's rate, without charging it", async (t) => {
    const { asClient, proposalId } = await createScenario("client");
    const create = t.mock.method(
      stripe.checkout.sessions,
      "create",
      async () => ({
        url: "https://checkout.stripe.com/test",
      }),
    );

    const { status, body } = await asClient(
      "POST",
      `/proposals/${proposalId}/checkout`,
    );

    assert.strictEqual(status, 201);
    assert.strictEqual(body.url, "https://checkout.stripe.com/test");
    const params = (create.mock.calls[0]?.arguments as unknown[])[0] as {
      payment_intent_data: object;
      line_items: { quantity: number; price_data: { unit_amount: number } }[];
    };
    assert.deepStrictEqual(params.payment_intent_data, {
      capture_method: "manual",
    });
    assert.strictEqual(params.line_items[0]?.quantity, 1);
    assert.strictEqual(params.line_items[0]?.price_data.unit_amount, 5000);
  });

  it("should return 403 when the user is not the client", async () => {
    const { asDeveloper, proposalId } = await createScenario("client");

    const { status } = await asDeveloper(
      "POST",
      `/proposals/${proposalId}/checkout`,
    );

    assert.strictEqual(status, 403);
  });
});

describe("[POST] /api/webhooks/stripe", () => {
  it("should return 400 when the signature is wrong", async () => {
    const status = await sendEvent("payment_intent.succeeded", {}, "whsec_bad");

    assert.strictEqual(status, 400);
  });

  it("should start an open order once paid, even if the event is sent twice", async () => {
    const { orderId, proposalId } = await createScenario("developer");
    const other = await createUser("dev2@test.io", { isDeveloper: true });
    await prisma.proposal.create({
      data: {
        orderId,
        developerId: other.developerProfile!.id,
        initiatedBy: "developer",
        priceHour: 60,
      },
    });

    await pay(proposalId);
    await pay(proposalId);

    const order = await findOrder(orderId);
    assert.strictEqual(order.status, "in_progress");
    assert.strictEqual(Number(order.price), 50);
    assert.strictEqual(order.payment?.status, "authorized");
    assert.deepStrictEqual(
      order.proposals.map((proposal) => proposal.status),
      ["accepted", "declined"],
    );
    assert.strictEqual(findIntent("pi_test").status, "requires_capture");
  });

  it("should release the hold when the order was cancelled before the payment", async () => {
    const { asClient, orderId, proposalId } = await createScenario("client");
    await asClient("PATCH", `/orders/${orderId}/cancel`);

    await pay(proposalId);

    assert.strictEqual(findIntent("pi_test").status, "canceled");
    assert.strictEqual((await findOrder(orderId)).payment, null);
  });

  it("should cancel an active order when its hold expires", async () => {
    const { orderId, proposalId } = await createScenario("developer");
    await pay(proposalId);

    await sendEvent("payment_intent.canceled", { id: "pi_test" });

    const order = await findOrder(orderId);
    assert.strictEqual(order.status, "cancelled");
    assert.strictEqual(order.cancelReason, "payment_failed");
    assert.strictEqual(order.payment?.status, "released");
  });
});

describe("Direct offer", () => {
  it("should stay hidden from the developer until it is paid", async () => {
    const { asDeveloper, orderId, proposalId } = await createScenario("client");

    const list = await asDeveloper("GET", "/developers/me/orders");
    const page = await asDeveloper("GET", `/orders/${orderId}`);
    const accept = await asDeveloper("PATCH", `/offers/${proposalId}/accept`);

    assert.deepStrictEqual(list.body, []);
    assert.strictEqual(page.status, 403);
    assert.strictEqual(accept.status, 409);
    assert.strictEqual((await findOrder(orderId)).status, "searching");
  });

  it("should be paid, accepted, delivered, then charged once confirmed", async () => {
    const { asClient, asDeveloper, orderId, proposalId } =
      await createScenario("client");

    await pay(proposalId);
    const list = await asDeveloper("GET", "/developers/me/orders");
    assert.strictEqual(list.body.length, 1);

    const accept = await asDeveloper("PATCH", `/offers/${proposalId}/accept`);
    assert.strictEqual(accept.status, 200);
    const complete = await asDeveloper("PATCH", `/orders/${orderId}/complete`);
    assert.strictEqual(complete.status, 200);
    assert.strictEqual(findIntent("pi_test").status, "requires_capture");

    const validate = await asClient("PATCH", `/orders/${orderId}/validate`);
    assert.strictEqual(validate.status, 200);
    assert.strictEqual(findIntent("pi_test").status, "succeeded");

    await sendEvent("payment_intent.succeeded", { id: "pi_test" });
    const order = await findOrder(orderId);
    assert.strictEqual(order.status, "closed");
    assert.strictEqual(order.payment?.status, "captured");
  });

  it("should release the hold when the developer declines", async () => {
    const { asDeveloper, orderId, proposalId } = await createScenario("client");
    await pay(proposalId);

    const { status } = await asDeveloper(
      "PATCH",
      `/offers/${proposalId}/decline`,
    );

    assert.strictEqual(status, 200);
    assert.strictEqual(findIntent("pi_test").status, "canceled");
    assert.strictEqual((await findOrder(orderId)).cancelReason, "no_developer");
  });

  it("should release the hold when the client cancels", async () => {
    const { asClient, orderId, proposalId } = await createScenario("client");
    await pay(proposalId);

    const { status } = await asClient("PATCH", `/orders/${orderId}/cancel`);

    assert.strictEqual(status, 200);
    assert.strictEqual(findIntent("pi_test").status, "canceled");
  });
});

describe("Payment confirmation", () => {
  it("should charge only once when the client clicks twice", async () => {
    const { asClient, orderId } = await createDeliveredOrder();
    const validate = () => asClient("PATCH", `/orders/${orderId}/validate`);

    const responses = await Promise.all([validate(), validate()]);

    assert.deepStrictEqual(
      responses.map((response) => response.status).sort(),
      [200, 409],
    );
    assert.strictEqual(findIntent("pi_test").captures, 1);
  });

  it("should not charge before the work is delivered", async () => {
    const { asClient, orderId, proposalId } = await createScenario("developer");
    await pay(proposalId);

    const { status } = await asClient("PATCH", `/orders/${orderId}/validate`);

    assert.strictEqual(status, 409);
    assert.strictEqual(findIntent("pi_test").status, "requires_capture");
  });

  it("should be automatic 15 minutes after the notification is read", async () => {
    const { asClient, orderId } = await createDeliveredOrder();
    const readSince = (minutes: number) =>
      prisma.notification.updateMany({
        where: { orderId, type: "order:validation" },
        data: { readAt: new Date(Date.now() - minutes * MINUTE) },
      });

    await readSince(14);
    await confirmExpiredOrders();
    const { body } = await asClient("GET", `/orders/${orderId}`);
    assert.strictEqual(body.status, "awaiting_validation");
    // The countdown shown to the client matches the real deadline
    const remaining = new Date(body.autoConfirmAt).getTime() - Date.now();
    assert.ok(remaining > 0 && remaining <= MINUTE);

    await readSince(16);
    await confirmExpiredOrders();
    assert.strictEqual((await findOrder(orderId)).status, "closed");
    assert.strictEqual(findIntent("pi_test").captures, 1);
  });

  it("should be automatic 24 hours after delivery when never read", async () => {
    const { orderId } = await createDeliveredOrder();
    const deliveredSince = (hours: number) =>
      prisma.order.update({
        where: { id: orderId },
        data: { deliveredAt: new Date(Date.now() - hours * 60 * MINUTE) },
      });

    await deliveredSince(23);
    await confirmExpiredOrders();
    assert.strictEqual(
      (await findOrder(orderId)).status,
      "awaiting_validation",
    );

    await deliveredSince(25);
    await confirmExpiredOrders();
    assert.strictEqual((await findOrder(orderId)).status, "closed");
  });
});
