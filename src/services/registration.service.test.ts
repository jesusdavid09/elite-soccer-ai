import test from "node:test";
import assert from "node:assert/strict";
import { validateRegistrationInput } from "./registration.service.js";

const valid = {
  playerName: "Jugador Ejemplo",
  playerBirthDate: "2012-05-20",
  guardianName: "Acudiente Ejemplo",
  guardianPhone: "3001234567",
  guardianConsent: true
};

test("requires explicit guardian consent", () => {
  assert.throws(() => validateRegistrationInput({ ...valid, guardianConsent: false }));
});

test("accepts a valid registration payload only with consent true", () => {
  const result = validateRegistrationInput(valid);
  assert.equal(result.guardianConsent, true);
  assert.equal(result.playerName, "Jugador Ejemplo");
});

test("rejects malformed dates and short phone numbers", () => {
  assert.throws(() => validateRegistrationInput({ ...valid, playerBirthDate: "20/05/2012" }));
  assert.throws(() => validateRegistrationInput({ ...valid, guardianPhone: "123" }));
});
