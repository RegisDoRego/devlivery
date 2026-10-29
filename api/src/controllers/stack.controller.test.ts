import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import type { Request, Response } from "express";
import { prisma } from "../models/index.ts";
import { NotFoundError } from "../lib/errors.ts";
import { getAll, getStack } from "./stack.controller.ts";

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

// Remplace prisma.stack par un faux objet pour la durée du test (pas de vraie BDD)
function mockStackModel(t: TestContext, fake: object) {
    t.mock.property(prisma, "stack", fake as never);
}

const stacks = [
    { id: 1, name: "React" },
    { id: 2, name: "Node.js" },
];

test("getAll returns every stack with a 200", async (t) => {
    mockStackModel(t, { findMany: async () => stacks });
    const res = createRes();

    await getAll({} as Request, res as unknown as Response);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, stacks);
});

test("getStack returns the stack matching the id with a 200", async (t) => {
    const findUnique = t.mock.fn(async (_args: unknown) => stacks[0]);
    mockStackModel(t, { findUnique });
    const res = createRes();

    await getStack({ params: { id: "1" } } as unknown as Request, res as unknown as Response);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, stacks[0]);
    assert.deepEqual(findUnique.mock.calls[0]?.arguments[0], { where: { id: 1 } });
});

test("getStack throws a NotFoundError when the stack does not exist", async (t) => {
    mockStackModel(t, { findUnique: async () => null });
    const res = createRes();

    await assert.rejects(
        getStack({ params: { id: "999" } } as unknown as Request, res as unknown as Response),
        NotFoundError,
    );
});
