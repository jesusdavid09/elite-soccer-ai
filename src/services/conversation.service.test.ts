import test from "node:test";
import assert from "node:assert/strict";
import { buildPublicReply, detectIntent } from "./conversation.service.js";

test("detects common public questions", () => {
  assert.equal(detectIntent("¿Cuáles son los horarios de entrenamiento?"), "schedule");
  assert.equal(detectIntent("¿Dónde queda la cancha?"), "location");
  assert.equal(detectIntent("Quiero inscribirme"), "enrollment");
});

test("answers schedule without exposing private data", () => {
  const answer = buildPublicReply("¿Qué días entrenan?");
  assert.match(answer, /lunes, miércoles y viernes/i);
  assert.match(buildPublicReply("¿Estoy convocado?"), /Por seguridad/);
});

test("unknown messages get a safe fallback", () => {
  assert.match(buildPublicReply("asdfghjkl"), /No estoy seguro/);
});
