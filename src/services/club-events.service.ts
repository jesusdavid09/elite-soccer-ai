import { pool } from "../db/pool.js";
import type { WhatsAppIdentity } from "./access-control.service.js";
import { hasPermission } from "./authorization.service.js";

export interface ClubEvent {
  id: string;
  title: string;
  eventType: "training" | "match" | "meeting" | "other";
  startsAt: string;
  location: string | null;
  description: string | null;
}

export async function listUpcomingEvents(limit = 10): Promise<ClubEvent[]> {
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  const result = await pool.query<{
    id: string; title: string; event_type: ClubEvent["eventType"];
    starts_at: Date; location: string | null; description: string | null;
  }>(
    `SELECT id::text, title, event_type, starts_at, location, description
     FROM events WHERE status = 'scheduled' AND starts_at >= NOW()
     ORDER BY starts_at ASC LIMIT $1`,
    [Math.min(Math.max(limit, 1), 20)]
  );
  return result.rows.map(row => ({
    id: row.id, title: row.title, eventType: row.event_type,
    startsAt: row.starts_at.toISOString(), location: row.location, description: row.description
  }));
}

export async function createClubEvent(
  actor: WhatsAppIdentity,
  input: { title: string; eventType: ClubEvent["eventType"]; startsAt: string; location?: string; description?: string }
): Promise<string> {
  if (!hasPermission(actor.role, "event:manage")) throw new Error("FORBIDDEN");
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  if (input.title.trim().length < 3 || input.title.length > 100) throw new Error("INVALID_EVENT_TITLE");
  const date = new Date(input.startsAt);
  if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) throw new Error("INVALID_EVENT_DATE");
  const result = await pool.query<{ id: string }>(
    `INSERT INTO events (title, event_type, starts_at, location, description, created_by)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id::text`,
    [input.title.trim(), input.eventType, date.toISOString(),
      input.location?.trim().slice(0, 120) || null,
      input.description?.trim().slice(0, 240) || null, actor.userId]
  );
  await pool.query(
    `INSERT INTO audit_logs (actor_user_id, action, resource_type, resource_id)
     VALUES ($1, 'event.created', 'event', $2)`,
    [actor.userId, result.rows[0].id]
  );
  return result.rows[0].id;
}

export async function cancelClubEvent(actor: WhatsAppIdentity, eventId: string): Promise<void> {
  if (!hasPermission(actor.role, "event:manage")) throw new Error("FORBIDDEN");
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  if (!/^\d+$/.test(eventId)) throw new Error("INVALID_EVENT_ID");
  const result = await pool.query(
    "UPDATE events SET status = 'cancelled' WHERE id = $1 AND status = 'scheduled' RETURNING id",
    [eventId]
  );
  if (!result.rowCount) throw new Error("EVENT_NOT_FOUND");
  await pool.query(
    `INSERT INTO audit_logs (actor_user_id, action, resource_type, resource_id)
     VALUES ($1, 'event.cancelled', 'event', $2)`,
    [actor.userId, eventId]
  );
}

export async function recordAttendance(
  actor: WhatsAppIdentity, eventId: string, playerId: string,
  status: "present" | "absent" | "late" | "excused"
): Promise<void> {
  if (!hasPermission(actor.role, "attendance:manage")) throw new Error("FORBIDDEN");
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  if (!/^\d+$/.test(eventId) || !/^\d+$/.test(playerId)) throw new Error("INVALID_ATTENDANCE_ID");
  const result = await pool.query(
    `INSERT INTO attendance (event_id, player_id, status, recorded_by)
     SELECT e.id, p.id, $3, $4 FROM events e, players p
     WHERE e.id = $1 AND e.status = 'scheduled' AND p.id = $2 AND p.status = 'active'
     ON CONFLICT (event_id, player_id) DO UPDATE
       SET status = EXCLUDED.status, recorded_by = EXCLUDED.recorded_by, recorded_at = NOW()
     RETURNING event_id`,
    [eventId, playerId, status, actor.userId]
  );
  if (!result.rowCount) throw new Error("EVENT_OR_PLAYER_NOT_FOUND");
  await pool.query(
    `INSERT INTO audit_logs (actor_user_id, action, resource_type, resource_id)
     VALUES ($1, 'attendance.recorded', 'event_player', $2)`,
    [actor.userId, `${eventId}:${playerId}`]
  );
}

export async function assignCallup(actor: WhatsAppIdentity, eventId: string, playerId: string): Promise<void> {
  if (!hasPermission(actor.role, "event:manage")) throw new Error("FORBIDDEN");
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  if (!/^\\d+$/.test(eventId) || !/^\\d+$/.test(playerId)) throw new Error("INVALID_CALLUP_ID");
  const result = await pool.query(
    `INSERT INTO callups (event_id, player_id, status)
     SELECT e.id, p.id, 'invited' FROM events e, players p
     WHERE e.id = $1 AND e.status = 'scheduled' AND p.id = $2 AND p.status = 'active'
     ON CONFLICT (event_id, player_id) DO UPDATE SET status = 'invited'
     RETURNING event_id`,
    [eventId, playerId]
  );
  if (!result.rowCount) throw new Error("EVENT_OR_PLAYER_NOT_FOUND");
  await pool.query(
    `INSERT INTO audit_logs (actor_user_id, action, resource_type, resource_id)
     VALUES ($1, 'callup.assigned', 'event_player', $2)`,
    [actor.userId, `${eventId}:${playerId}`]
  );
}

export interface AttendanceRecord {
  playerName: string;
  eventTitle: string;
  startsAt: string;
  status: "present" | "absent" | "late" | "excused";
}

export async function getAuthorizedAttendance(identity: WhatsAppIdentity): Promise<AttendanceRecord[]> {
  const permission = identity.role === "player" ? "player:read_own" :
    identity.role === "guardian" ? "player:read_linked" : null;
  if (!permission || !hasPermission(identity.role, permission)) throw new Error("FORBIDDEN");
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  if (!identity.linkedPlayerIds.length) return [];
  const result = await pool.query<{
    player_name: string; event_title: string; starts_at: Date;
    status: AttendanceRecord["status"];
  }>(
    `SELECT p.display_name AS player_name, e.title AS event_title, e.starts_at, a.status
     FROM attendance a
     JOIN players p ON p.id = a.player_id
     JOIN events e ON e.id = a.event_id
     WHERE a.player_id = ANY($1::bigint[])
     ORDER BY e.starts_at DESC LIMIT 20`,
    [identity.linkedPlayerIds]
  );
  await pool.query(
    `INSERT INTO audit_logs (actor_user_id, action, resource_type, resource_id)
     VALUES ($1, 'attendance.read_authorized', 'attendance', NULL)`,
    [identity.userId]
  );
  return result.rows.map(row => ({
    playerName: row.player_name, eventTitle: row.event_title,
    startsAt: row.starts_at.toISOString(), status: row.status
  }));
}
