import test from "node:test";
import assert from "node:assert/strict";
import { canReadPlayer, hasPermission } from "./authorization.service.js";

test("only coach and admin can review registration requests", () => {
  assert.equal(hasPermission("coach", "registration:review"), true);
  assert.equal(hasPermission("admin", "registration:review"), true);
  assert.equal(hasPermission("coach", "guardian:verify"), true);
  assert.equal(hasPermission("admin", "guardian:verify"), true);
  assert.equal(hasPermission("player", "guardian:verify"), false);
  assert.equal(hasPermission("guardian", "registration:review"), false);
  assert.equal(hasPermission("player", "registration:review"), false);
  assert.equal(hasPermission("visitor", "registration:review"), false);
});

test("players can only read their own player record", () => {
  assert.equal(canReadPlayer("player", "10", ["10"], []), true);
  assert.equal(canReadPlayer("player", "11", ["10"], []), false);
});

test("guardians can only read verified linked player IDs supplied by the identity resolver", () => {
  assert.equal(canReadPlayer("guardian", "20", [], ["20"]), true);
  assert.equal(canReadPlayer("guardian", "21", [], ["20"]), false);
});

test("coach and admin can manage player records; visitors cannot", () => {
  assert.equal(canReadPlayer("coach", "99", [], []), true);
  assert.equal(canReadPlayer("admin", "99", [], []), true);
  assert.equal(canReadPlayer("visitor", "99", [], []), false);
});
