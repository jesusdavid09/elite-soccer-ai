import { z } from "zod";
import { pool } from "../db/pool.js";
import type { WhatsAppIdentity } from "./access-control.service.js";
import { hasPermission } from "./authorization.service.js";
import { normalizeWhatsAppPhone } from "./access-control.service.js";

const registrationSchema = z.object({
  playerName: z.string().trim().min(2).max(100),
  playerBirthDate: z.string().date(),
  guardianName: z.string().trim().min(2).max(100),
  guardianPhone: z.string().trim().min(8).max(20),
  guardianConsent: z.literal(true)
});

export type RegistrationInput = z.infer<typeof registrationSchema>;

export function validateRegistrationInput(input: unknown): RegistrationInput {
  return registrationSchema.parse(input);
}

export async function createRegistrationRequest(input: unknown): Promise<{ id: string; status: "pending" }> {
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  const data = validateRegistrationInput(input);
  const guardianPhone = normalizeWhatsAppPhone(data.guardianPhone);
  if (!guardianPhone) throw new Error("INVALID_GUARDIAN_PHONE");
  const birthDate = new Date(`${data.playerBirthDate}T00:00:00.000Z`);
  const today = new Date();
  let age = today.getUTCFullYear() - birthDate.getUTCFullYear();
  const beforeBirthday = today.getUTCMonth() < birthDate.getUTCMonth() ||
    (today.getUTCMonth() === birthDate.getUTCMonth() && today.getUTCDate() < birthDate.getUTCDate());
  if (beforeBirthday) age -= 1;
  if (!Number.isFinite(age) || age < 12 || age > 18) {
    throw new Error("PLAYER_AGE_OUT_OF_RANGE");
  }

  const result = await pool.query<{ id: string }>(
    `INSERT INTO registration_requests
      (applicant_name, player_birth_date, guardian_name, guardian_phone,
       guardian_consent_at, guardian_consent_method)
     VALUES ($1, $2, $3, $4, NOW(), 'explicit_web_or_api_consent')
     RETURNING id::text`,
    [data.playerName, data.playerBirthDate, data.guardianName, guardianPhone]
  );
  return { id: result.rows[0].id, status: "pending" };
}

export async function reviewRegistrationRequest(
  actor: WhatsAppIdentity,
  requestId: string,
  decision: "approve" | "reject",
  notes?: string
): Promise<void> {
  if (!hasPermission(actor.role, "registration:review")) {
    throw new Error("FORBIDDEN");
  }
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  if (!/^\d+$/.test(requestId)) throw new Error("INVALID_REQUEST_ID");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query<{
      id: string;
      applicant_name: string;
      player_birth_date: string;
      guardian_name: string;
      guardian_phone: string;
      status: string;
      guardian_consent_at: Date | null;
    }>(
      `SELECT id::text, applicant_name, player_birth_date::text, guardian_name,
              guardian_phone, status, guardian_consent_at
       FROM registration_requests WHERE id = $1 FOR UPDATE`,
      [requestId]
    );
    const request = found.rows[0];
    if (!request) throw new Error("REQUEST_NOT_FOUND");
    if (request.status !== "pending") throw new Error("REQUEST_ALREADY_REVIEWED");
    if (decision === "approve") {
      if (!request.guardian_consent_at || !request.guardian_phone || !request.guardian_name) {
        throw new Error("GUARDIAN_CONSENT_REQUIRED");
      }
      const player = await client.query<{ id: string }>(
        `INSERT INTO players (display_name, birth_date, status)
         VALUES ($1, $2, 'active') RETURNING id::text`,
        [request.applicant_name, request.player_birth_date]
      );
      const guardianUser = await client.query<{ id: string }>(
        `INSERT INTO users (phone_e164, role, status)
         VALUES ($1, 'guardian', 'pending')
         ON CONFLICT (phone_e164) DO UPDATE SET phone_e164 = EXCLUDED.phone_e164
         WHERE users.role = 'guardian'
         RETURNING id::text`,
        [request.guardian_phone]
      );
      if (!guardianUser.rows[0]) throw new Error("GUARDIAN_PHONE_CONFLICT");
      const guardian = await client.query<{ id: string }>(
        `INSERT INTO guardians (user_id, display_name)
         VALUES ($1, $2)
         ON CONFLICT (user_id) DO UPDATE SET display_name = EXCLUDED.display_name
         RETURNING id::text`,
        [guardianUser.rows[0].id, request.guardian_name]
      );
      await client.query(
        `INSERT INTO player_guardians (player_id, guardian_id, verification_status)
         VALUES ($1, $2, 'pending')
         ON CONFLICT (player_id, guardian_id) DO NOTHING`,
        [player.rows[0].id, guardian.rows[0].id]
      );
    }
    await client.query(
      `UPDATE registration_requests
       SET status = $1, reviewed_by = $2, reviewed_at = NOW(), review_notes = $3
       WHERE id = $4`,
      [decision === "approve" ? "approved" : "rejected", actor.userId, notes?.slice(0, 500) ?? null, requestId]
    );
    await client.query(
      `INSERT INTO audit_logs (actor_user_id, action, resource_type, resource_id)
       VALUES ($1, $2, 'registration_request', $3)`,
      [actor.userId, `registration.${decision}`, requestId]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export interface PendingRegistration {
  id: string;
  playerName: string;
  birthDate: string;
  guardianName: string;
  createdAt: string;
}

export async function listPendingRegistrationRequests(actor: WhatsAppIdentity): Promise<PendingRegistration[]> {
  if (!hasPermission(actor.role, "registration:review")) throw new Error("FORBIDDEN");
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  const result = await pool.query<{
    id: string; applicant_name: string; player_birth_date: string;
    guardian_name: string; created_at: Date;
  }>(
    `SELECT id::text, applicant_name, player_birth_date::text, guardian_name, created_at
     FROM registration_requests WHERE status = 'pending' ORDER BY created_at ASC LIMIT 20`
  );
  return result.rows.map(row => ({
    id: row.id, playerName: row.applicant_name, birthDate: row.player_birth_date,
    guardianName: row.guardian_name, createdAt: row.created_at.toISOString()
  }));
}
