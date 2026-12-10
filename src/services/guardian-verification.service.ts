import { pool } from "../db/pool.js";
import type { WhatsAppIdentity } from "./access-control.service.js";
import { hasPermission } from "./authorization.service.js";

export interface PendingGuardianLink {
  playerId: string;
  guardianId: string;
  playerName: string;
  guardianName: string;
}

export async function listPendingGuardianLinks(actor: WhatsAppIdentity): Promise<PendingGuardianLink[]> {
  if (!hasPermission(actor.role, "guardian:verify")) throw new Error("FORBIDDEN");
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  const result = await pool.query<{
    player_id: string; guardian_id: string; player_name: string; guardian_name: string;
  }>(
    `SELECT p.id::text AS player_id, g.id::text AS guardian_id,
            p.display_name AS player_name, g.display_name AS guardian_name
     FROM player_guardians pg
     JOIN players p ON p.id = pg.player_id
     JOIN guardians g ON g.id = pg.guardian_id
     WHERE pg.verification_status = 'pending'
     ORDER BY p.display_name ASC LIMIT 30`
  );
  return result.rows.map(row => ({
    playerId: row.player_id, guardianId: row.guardian_id,
    playerName: row.player_name, guardianName: row.guardian_name
  }));
}

export async function verifyGuardianLink(
  actor: WhatsAppIdentity,
  playerId: string,
  guardianId: string
): Promise<void> {
  if (!hasPermission(actor.role, "guardian:verify")) throw new Error("FORBIDDEN");
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  if (!/^\d+$/.test(playerId) || !/^\d+$/.test(guardianId)) throw new Error("INVALID_LINK_ID");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const updated = await client.query<{ user_id: string | null }>(
      `UPDATE player_guardians pg
       SET verification_status = 'verified', verified_at = NOW()
       FROM guardians g
       WHERE pg.player_id = $1 AND pg.guardian_id = $2
         AND pg.verification_status = 'pending'
         AND g.id = pg.guardian_id
       RETURNING g.user_id::text`,
      [playerId, guardianId]
    );
    if (!updated.rows[0]) throw new Error("PENDING_LINK_NOT_FOUND");
    if (!updated.rows[0].user_id) throw new Error("GUARDIAN_ACCOUNT_NOT_FOUND");
    const activated = await client.query(
      "UPDATE users SET status = 'active', updated_at = NOW() WHERE id = $1 AND role = 'guardian' RETURNING id",
      [updated.rows[0].user_id]
    );
    if (!activated.rows[0]) throw new Error("GUARDIAN_ACCOUNT_NOT_FOUND");
    await client.query(
      `INSERT INTO audit_logs (actor_user_id, action, resource_type, resource_id)
       VALUES ($1, 'guardian_link.verified', 'player_guardians', $2)`,
      [actor.userId, `${playerId}:${guardianId}`]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
