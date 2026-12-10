import { Router } from "express";
import { env } from "../config/env.js";
import { checkDatabase } from "../db/pool.js";

export const healthRouter = Router();

healthRouter.get("/", async (_req, res) => {
  let database: "not_configured" | "ok" | "error" = "not_configured";

  try {
    database = await checkDatabase();
  } catch {
    database = "error";
  }

  const healthy = database !== "error";
  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "degraded",
    service: "elite-soccer-ai",
    environment: env.NODE_ENV,
    database
  });
});
