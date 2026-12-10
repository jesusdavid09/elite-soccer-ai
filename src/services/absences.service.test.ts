import test from "node:test";
import assert from "node:assert/strict";
import { hasPermission } from "./authorization.service.js";

test("only coach and admin may review absence requests", () => {
  assert.equal(hasPermission("coach", "attendance:manage"), true);
  assert.equal(hasPermission("admin", "attendance:manage"), true);
  assert.equal(hasPermission("player", "attendance:manage"), false);
  assert.equal(hasPermission("guardian", "attendance:manage"), false);
});

test("private absence review is denied to visitors", () => {
  assert.equal(hasPermission("visitor", "attendance:manage"), false);
});
