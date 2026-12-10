import { pool } from "../db/pool.js";
import type { WhatsAppIdentity } from "./access-control.service.js";
import { hasPermission } from "./authorization.service.js";

export interface UpcomingCallup {
  playerName: string;
  eventTitle: string;
  startsAt: string;
  location: string | null;
  status: "invited" | "confirmed" | "declined";
}

export async function getUpcomingCallups(identity: WhatsAppIdentity): Promise<UpcomingCallup[]> {
  const permission = identity.role === "player" ? "callup:read_own" :
    identity.role === "guardian" ? "callup:read_linked" : null;
  if (!permission || !hasPermission(identity.role, permission)) throw new Error("FORBIDDEN");
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  if (identity.linkedPlayerIds.length === 0) return [];

  const result = await pool.query<{
    player_name: string;
    event_title: string;
    starts_at: Date;
    location: string | null;
    status: "invited" | "confirmed" | "declined";
  }>(
    `SELECT p.display_name AS player_name, e.title AS event_title, e.starts_at,
            e.location, c.status
     FROM callups c
     JOIN players p ON p.id = c.player_id
     JOIN events e ON e.id = c.event_id
     WHERE c.player_id = ANY($1::bigint[]) AND p.status = 'active' AND e.starts_at >= NOW()
     ORDER BY e.starts_at ASC LIMIT 10`,
    [identity.linkedPlayerIds]
  );

  await pool.query(
    `INSERT INTO audit_logs (actor_user_id, action, resource_type, resource_id)
     VALUES ($1, 'callup.read_authorized', 'callup', NULL)`,
    [identity.userId]
  );

  return result.rows.map(row => ({
    playerName: row.player_name,
    eventTitle: row.event_title,
    startsAt: row.starts_at.toISOString(),
    location: row.location,
    status: row.status
  }));
}
