import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import argon2 from "argon2";
import z from "zod";
import type { Request, Response } from "express";
import { prisma } from "../models/index.ts";
import {
  BadRequestError,
  ConflictError,
  UnauthorizedError,
} from "../lib/errors.ts";
import { changePassword, updateMe } from "./user.controller.ts";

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
    send() {
      return res;
    },
  };
  return res;
}

// Faux objet "req" : un utilisateur connecté (id 1) et un body
function createReq(body: unknown) {
  return { session: { userId: 1 }, body } as unknown as Request;
}

// Remplace prisma.user par un faux objet pour la durée du test (pas de vraie BDD)
function mockUserModel(t: TestContext, fake: object) {
  t.mock.property(prisma, "user", fake as never);
}

const OLD_PASSWORD = "Old1234!";
const NEW_PASSWORD = "New1234!";
const hashedOld = await argon2.hash(OLD_PASSWORD);

const user = {
  id: 1,
  firstname: "Léa",
  lastname: "Martin",
  email: "lea@example.com",
  password: hashedOld,
};

// ----------------------------------------------------------------------------
// PATCH /users/me
// ----------------------------------------------------------------------------

test("updateMe saves the name without a password when the email is unchanged", async (t) => {
  const update = t.mock.fn(async (_args: unknown) => ({
    firstname: "Léa",
    lastname: "Durand",
    email: user.email,
  }));
  mockUserModel(t, { findUnique: async () => user, update });
  const res = createRes();

  await updateMe(
    createReq({ firstname: "Léa", lastname: "Durand", email: user.email }),
    res as unknown as Response,
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, {
    firstname: "Léa",
    lastname: "Durand",
    email: user.email,
  });
  assert.deepEqual(
    (update.mock.calls[0]?.arguments[0] as { data: unknown }).data,
    {
      firstname: "Léa",
      lastname: "Durand",
      email: user.email,
    },
  );
});

test("updateMe rejects an email change without the current password", async (t) => {
  const update = t.mock.fn(async (_args: unknown) => ({}));
  mockUserModel(t, { findUnique: async () => user, update });

  await assert.rejects(
    updateMe(
      createReq({
        firstname: "Léa",
        lastname: "Martin",
        email: "new@example.com",
      }),
      createRes() as unknown as Response,
    ),
    UnauthorizedError,
  );
  assert.equal(update.mock.callCount(), 0);
});

test("updateMe rejects an email change with a wrong current password", async (t) => {
  const update = t.mock.fn(async (_args: unknown) => ({}));
  mockUserModel(t, { findUnique: async () => user, update });

  await assert.rejects(
    updateMe(
      createReq({
        firstname: "Léa",
        lastname: "Martin",
        email: "new@example.com",
        currentPassword: "Wrong123!",
      }),
      createRes() as unknown as Response,
    ),
    UnauthorizedError,
  );
  assert.equal(update.mock.callCount(), 0);
});

test("updateMe rejects an email already used by another account", async (t) => {
  const update = t.mock.fn(async (_args: unknown) => ({}));
  mockUserModel(t, {
    findUnique: async () => user,
    findFirst: async () => ({ id: 2, email: "new@example.com" }),
    update,
  });

  await assert.rejects(
    updateMe(
      createReq({
        firstname: "Léa",
        lastname: "Martin",
        email: "new@example.com",
        currentPassword: OLD_PASSWORD,
      }),
      createRes() as unknown as Response,
    ),
    ConflictError,
  );
  assert.equal(update.mock.callCount(), 0);
});

test("updateMe changes the email when the current password is right", async (t) => {
  const findFirst = t.mock.fn(async (_args: unknown) => null);
  const update = t.mock.fn(async (_args: unknown) => ({
    firstname: "Léa",
    lastname: "Martin",
    email: "new@example.com",
  }));
  mockUserModel(t, { findUnique: async () => user, findFirst, update });
  const res = createRes();

  await updateMe(
    createReq({
      firstname: "Léa",
      lastname: "Martin",
      email: "new@example.com",
      currentPassword: OLD_PASSWORD,
    }),
    res as unknown as Response,
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, {
    firstname: "Léa",
    lastname: "Martin",
    email: "new@example.com",
  });
  // Le contrôle d'unicité ignore le compte lui-même
  assert.deepEqual(findFirst.mock.calls[0]?.arguments[0], {
    where: { email: "new@example.com", NOT: { id: 1 } },
  });
});

test("updateMe rejects an invalid body with a ZodError", async (t) => {
  mockUserModel(t, { findUnique: async () => user });

  await assert.rejects(
    updateMe(
      createReq({ firstname: "  ", lastname: "Martin", email: "pas-un-email" }),
      createRes() as unknown as Response,
    ),
    z.ZodError,
  );
});

test("updateMe rejects a request without a session", async (t) => {
  mockUserModel(t, { findUnique: async () => user });

  await assert.rejects(
    updateMe(
      // Session vide (pas createReq : passer undefined redonnerait la valeur par défaut 1)
      {
        session: {},
        body: { firstname: "Léa", lastname: "Martin", email: user.email },
      } as unknown as Request,
      createRes() as unknown as Response,
    ),
    UnauthorizedError,
  );
});

// ----------------------------------------------------------------------------
// PUT /users/me/password
// ----------------------------------------------------------------------------

test("changePassword rejects a confirmation that does not match", async (t) => {
  const update = t.mock.fn(async (_args: unknown) => ({}));
  mockUserModel(t, { findUnique: async () => user, update });

  await assert.rejects(
    changePassword(
      createReq({
        currentPassword: OLD_PASSWORD,
        newPassword: NEW_PASSWORD,
        confirm: "Other123!",
      }),
      createRes() as unknown as Response,
    ),
    BadRequestError,
  );
  assert.equal(update.mock.callCount(), 0);
});

test("changePassword rejects a new password that breaks the rules", async (t) => {
  const update = t.mock.fn(async (_args: unknown) => ({}));
  mockUserModel(t, { findUnique: async () => user, update });

  await assert.rejects(
    changePassword(
      createReq({
        currentPassword: OLD_PASSWORD,
        newPassword: "faible",
        confirm: "faible",
      }),
      createRes() as unknown as Response,
    ),
    BadRequestError,
  );
  assert.equal(update.mock.callCount(), 0);
});

test("changePassword rejects a wrong current password", async (t) => {
  const update = t.mock.fn(async (_args: unknown) => ({}));
  mockUserModel(t, { findUnique: async () => user, update });

  await assert.rejects(
    changePassword(
      createReq({
        currentPassword: "Wrong123!",
        newPassword: NEW_PASSWORD,
        confirm: NEW_PASSWORD,
      }),
      createRes() as unknown as Response,
    ),
    UnauthorizedError,
  );
  assert.equal(update.mock.callCount(), 0);
});

test("changePassword stores a hash of the new password and answers 204", async (t) => {
  const update = t.mock.fn(async (_args: unknown) => ({}));
  mockUserModel(t, { findUnique: async () => user, update });
  const res = createRes();

  await changePassword(
    createReq({
      currentPassword: OLD_PASSWORD,
      newPassword: NEW_PASSWORD,
      confirm: NEW_PASSWORD,
    }),
    res as unknown as Response,
  );

  assert.equal(res.statusCode, 204);
  const { data } = update.mock.calls[0]?.arguments[0] as {
    data: { password: string };
  };
  // Jamais le mot de passe en clair : un haché qui valide le nouveau mot de passe seulement
  assert.notEqual(data.password, NEW_PASSWORD);
  assert.equal(await argon2.verify(data.password, NEW_PASSWORD), true);
  assert.equal(await argon2.verify(data.password, OLD_PASSWORD), false);
});
