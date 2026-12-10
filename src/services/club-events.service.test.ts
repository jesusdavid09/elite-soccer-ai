import test from "node:test";
import assert from "node:assert/strict";
import { hasPermission } from "./authorization.service.js";

test("players and guardians cannot manage club events or attendance", () => {
  assert.equal(hasPermission("player", "event:manage"), false);
  assert.equal(hasPermission("guardian", "event:manage"), false);
  assert.equal(hasPermission("player", "attendance:manage"), false);
  assert.equal(hasPermission("guardian", "attendance:manage"), false);
});

test("coach and admin can manage events and attendance", () => {
  for (const role of ["coach", "admin"] as const) {
    assert.equal(hasPermission(role, "event:manage"), true);
    assert.equal(hasPermission(role, "attendance:manage"), true);
  }
});

test("visitors cannot access attendance", () => {
  assert.equal(hasPermission("visitor", "attendance:manage"), false);
});
