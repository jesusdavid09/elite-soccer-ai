import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { isValidWhatsAppSignature } from "./whatsapp-signature.js";

test("accepts a valid WhatsApp signature", () => {
  const body = Buffer.from(JSON.stringify({ object: "whatsapp_business_account" }));
  const secret = "test-secret";
  const digest = createHmac("sha256", secret).update(body).digest("hex");
  assert.equal(isValidWhatsAppSignature(body, `sha256=${digest}`, secret), true);
});

test("rejects an invalid or missing signature", () => {
  const body = Buffer.from("{}");
  assert.equal(isValidWhatsAppSignature(body, "sha256=bad", "secret"), false);
  assert.equal(isValidWhatsAppSignature(body, undefined, "secret"), false);
});
