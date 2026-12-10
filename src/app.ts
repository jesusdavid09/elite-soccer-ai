import express from "express";
import helmet from "helmet";
import { healthRouter } from "./routes/health.routes.js";
import { whatsappRouter } from "./routes/whatsapp.routes.js";
import { registrationRouter } from "./routes/registration.routes.js";

export const app = express();

app.disable("x-powered-by");

app.get("/", (_req, res) => {
  res.status(200).json({
    name: "Elite Soccer AI",
    description: "Asistente digital de Elite Soccer",
    status: "running",
    health: "/health",
    whatsappWebhook: "/whatsapp/webhook"
  });
});
app.use(helmet());

app.use("/health", healthRouter);

// WhatsApp requires the unmodified request bytes for signature verification.
app.use("/whatsapp", express.raw({ type: "application/json", limit: "1mb" }), whatsappRouter);

app.use(express.json({ limit: "100kb" }));
app.use("/api/registrations", registrationRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});
