import test from "node:test";
import assert from "node:assert/strict";
import type { Request, Response } from "express";
import { prisma } from "../models/index.ts";
import { ForbiddenError } from "../lib/errors.ts";
import { getMyDeveloperOrders } from "./dev.controller.ts";

// Faux objet "res" : garde en mémoire le status et le body envoyés
function createRes() {
  const res = {
    statusCode: 0,
    body: undefined as unknown,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(data: unknown) {
      res.body = data;
      return res;
    },
  };
  return res;
}

// Faux objet "req" : un utilisateur connecté (id 1)
function createReq() {
  return { session: { userId: 1 } } as unknown as Request;
}

// ----------------------------------------------------------------------------
// GET /developers/me/orders
// ----------------------------------------------------------------------------

test("getMyDeveloperOrders rejects a user without a developer profile", async (t) => {
  t.mock.property(prisma, "developerProfile", {
    findUnique: async () => null,
  } as never);

  await assert.rejects(
    getMyDeveloperOrders(createReq(), createRes() as unknown as Response),
    ForbiddenError,
  );
});

test("getMyDeveloperOrders lists the developer's orders without the client's full name", async (t) => {
  t.mock.property(prisma, "developerProfile", {
    findUnique: async () => ({ id: 7 }),
  } as never);
  const proposal = {
    id: 3,
    initiatedBy: "client",
    priceHour: "45",
    expiresAt: new Date(),
  };
  const findMany = t.mock.fn(async (_args: unknown) => [
    {
      id: 12,
      title: "Formulaire cassé",
      status: "searching",
      client: { firstname: "Léa", lastname: "Martin" },
      proposals: [proposal],
    },
  ]);
  t.mock.property(prisma, "order", { findMany } as never);
  const res = createRes();

  await getMyDeveloperOrders(createReq(), res as unknown as Response);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, [
    {
      id: 12,
      title: "Formulaire cassé",
      status: "searching",
      client: { name: "Léa M." },
      pendingProposals: [proposal],
    },
  ]);
  // Seulement les commandes de CE développeur : en cours, ou avec sa proposition encore valable
  const { where } = findMany.mock.calls[0]?.arguments[0] as {
    where: {
      OR: {
        developerId?: number;
        proposals?: { some: { developerId: number; status: string } };
      }[];
    };
  };
  assert.equal(where.OR[0]?.developerId, 7);
  assert.equal(where.OR[1]?.proposals?.some.developerId, 7);
  assert.equal(where.OR[1]?.proposals?.some.status, "pending");
});
