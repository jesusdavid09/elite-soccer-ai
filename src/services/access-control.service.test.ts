import test from "node:test";
import assert from "node:assert/strict";
import { canAccessPrivateClubData, normalizeWhatsAppPhone } from "./access-control.service.js";

test("normalizes Colombian mobile numbers to E.164", () => {
  assert.equal(normalizeWhatsAppPhone("3001234567"), "+573001234567");
  assert.equal(normalizeWhatsAppPhone("+57 300 123 4567"), "+573001234567");
});

test("rejects invalid phone numbers", () => {
  assert.equal(normalizeWhatsAppPhone("123"), null);
  assert.equal(normalizeWhatsAppPhone("abc"), null);
});

test("private data stays blocked until resource-level permissions exist", () => {
  assert.equal(canAccessPrivateClubData(null), false);
  assert.equal(canAccessPrivateClubData({
    userId: "1",
    linkedPlayerIds: [],
    role: "coach",
    status: "active",
    phoneE164: "+573001234567",
    linkedPlayerCount: 0
  }), false);
});
