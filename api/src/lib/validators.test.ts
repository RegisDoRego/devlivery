import test from "node:test";
import assert from "node:assert/strict";
import { isValidPassword } from "./validators.ts";

test("accepts a valid password", () => {
    assert.equal(isValidPassword("Test1234!"), true);
});

test("rejects a password without special character", () => {
    assert.equal(isValidPassword("Test1234"), false);
})

test("rejects a password with less than 8 characters", () => {
    assert.equal(isValidPassword("Test12!"), false);
})

test("rejects a password with more than 16 characters", () => {
    assert.equal(isValidPassword("Testtest1234567890!"), false);
})

test("rejects a password without  number", () => {
    assert.equal(isValidPassword("Testtest!"), false);
})

test("rejects a password without uppercase", () => {
    assert.equal(isValidPassword("test1234!"), false);
})

test("rejects a password without lowercase", () => {
    assert.equal(isValidPassword("TEST1234!"), false);
})

