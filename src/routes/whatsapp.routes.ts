import { Router } from "express";
import { env } from "../config/env.js";
import { isValidWhatsAppSignature } from "../services/whatsapp-signature.js";

export const whatsappRouter = Router();

whatsappRouter.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (
    mode === "subscribe" &&
    typeof token === "string" &&
    env.WHATSAPP_VERIFY_TOKEN.length > 0 &&
    token === env.WHATSAPP_VERIFY_TOKEN &&
    typeof challenge === "string"
  ) {
    return res.status(200).type("text/plain").send(challenge);
  }

  return res.sendStatus(403);
});

whatsappRouter.post("/webhook", (req, res) => {
  if (!Buffer.isBuffer(req.body)) {
    return res.status(400).json({ error: "Expected raw webhook body" });
  }

  if (!env.WHATSAPP_APP_SECRET) {
    if (env.NODE_ENV === "production") {
      return res.status(503).json({ error: "Webhook signature validation is not configured" });
    }
  } else {
    const signature = req.header("x-hub-signature-256");
    if (!isValidWhatsAppSignature(req.body, signature, env.WHATSAPP_APP_SECRET)) {
      return res.sendStatus(401);
    }
  }

  let payload: unknown;
  try {
    payload = JSON.parse(req.body.toString("utf8"));
  } catch {
    return res.status(400).json({ error: "Invalid JSON payload" });
  }

  // Acknowledge only. Message processing and replies are added in a later phase.
  // Never log message contents or personal data here.
  res.sendStatus(200);
  void payload;
});
