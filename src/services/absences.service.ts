import { pool } from "../db/pool.js";
import type { WhatsAppIdentity } from "./access-control.service.js";
import { hasPermission } from "./authorization.service.js";

export interface PendingAbsence {
  id: string; playerName: string; eventTitle: string | null; reason: string; createdAt: string;
}

export async function requestAbsence(
  identity: WhatsAppIdentity, reason: string, eventId?: string
): Promise<string> {
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  if (!reason || reason.trim().length < 2 || reason.trim().length > 240) throw new Error("INVALID_ABSENCE_REASON");
  if (!identity.linkedPlayerIds.length) throw new Error("NO_LINKED_PLAYER");
  if (eventId && !/^\d+$/.test(eventId)) throw new Error("INVALID_EVENT_ID");
  const playerId = identity.linkedPlayerIds.length === 1 ? identity.linkedPlayerIds[0] : null;
  if (!playerId) throw new Error("PLAYER_SELECTION_REQUIRED");
  const permission = identity.role === "player" ? "callup:read_own" :
    identity.role === "guardian" ? "callup:read_linked" : null;
  if (!permission || !hasPermission(identity.role, permission)) throw new Error("FORBIDDEN");
  const result = await pool.query<{ id: string }>(
    `INSERT INTO absence_requests (player_id, event_id, requested_by, reason)
     SELECT p.id, e.id, $3, $4
     FROM players p LEFT JOIN events e ON e.id = $2
     WHERE p.id = $1 AND p.status = 'active'
       AND ($2::bigint IS NULL OR (e.status = 'scheduled' AND e.starts_at >= NOW()))
     RETURNING id::text`,
    [playerId, eventId ?? null, identity.userId, reason.trim()]
  );
  if (!result.rows[0]) throw new Error("EVENT_OR_PLAYER_NOT_FOUND");
  return result.rows[0].id;
}

export async function listPendingAbsences(actor: WhatsAppIdentity): Promise<PendingAbsence[]> {
  if (!hasPermission(actor.role, "attendance:manage")) throw new Error("FORBIDDEN");
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  const result = await pool.query<{
    id: string; player_name: string; event_title: string | null; reason: string; created_at: Date;
  }>(
    `SELECT a.id::text, p.display_name AS player_name, e.title AS event_title, a.reason, a.created_at
     FROM absence_requests a JOIN players p ON p.id = a.player_id
     LEFT JOIN events e ON e.id = a.event_id
     WHERE a.status = 'pending' ORDER BY a.created_at ASC LIMIT 30`
  );
  return result.rows.map(row => ({
    id: row.id, playerName: row.player_name, eventTitle: row.event_title,
    reason: row.reason, createdAt: row.created_at.toISOString()
  }));
}

export async function reviewAbsence(
  actor: WhatsAppIdentity, requestId: string, decision: "approve" | "reject"
): Promise<void> {
  if (!hasPermission(actor.role, "attendance:manage")) throw new Error("FORBIDDEN");
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  if (!/^\d+$/.test(requestId)) throw new Error("INVALID_ABSENCE_ID");
  const result = await pool.query(
    `UPDATE absence_requests SET status = $1, reviewed_by = $2, reviewed_at = NOW()
     WHERE id = $3 AND status = 'pending' RETURNING id`,
    [decision === "approve" ? "approved" : "rejected", actor.userId, requestId]
  );
  if (!result.rowCount) throw new Error("ABSENCE_NOT_FOUND_OR_REVIEWED");
  await pool.query(
    `INSERT INTO audit_logs (actor_user_id, action, resource_type, resource_id)
     VALUES ($1, $2, 'absence_request', $3)`,
    [actor.userId, `absence.${decision}`, requestId]
  );
}
