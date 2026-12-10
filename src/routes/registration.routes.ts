import { Router } from "express";
import { ZodError } from "zod";
import { createRegistrationRequest } from "../services/registration.service.js";

export const registrationRouter = Router();

// Lightweight per-process abuse control. Production deployments should also
// apply an edge/API-gateway rate limit and CAPTCHA or equivalent protection.
const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

registrationRouter.post("/", async (req, res) => {
  const key = req.ip ?? "unknown";
  const now = Date.now();
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else if (current.count >= MAX_ATTEMPTS) {
    return res.status(429).json({ error: "Too many registration attempts. Try again later." });
  } else {
    current.count += 1;
  }

  try {
    const request = await createRegistrationRequest(req.body);
    return res.status(201).json({
      ...request,
      message: "Solicitud recibida. Queda pendiente de revisión del entrenador; no confirma un cupo."
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({ error: "Invalid registration data", details: error.issues });
    }
    if (error instanceof Error && error.message === "DATABASE_NOT_CONFIGURED") {
      return res.status(503).json({ error: "Registration is temporarily unavailable." });
    }
    if (error instanceof Error && error.message === "INVALID_GUARDIAN_PHONE") {\n      return res.status(400).json({ error: "Enter a valid guardian phone number." });\n    }\n    if (error instanceof Error && error.message === "PLAYER_AGE_OUT_OF_RANGE") {
      return res.status(400).json({ error: "La categoría de inscripción es de 12 a 18 años." });
    }
    return res.status(500).json({ error: "Could not create registration request." });
  }
});
