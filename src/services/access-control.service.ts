import { pool } from "../db/pool.js";

export type AccountRole = "admin" | "coach" | "player" | "guardian" | "visitor";

export interface WhatsAppIdentity {
  userId: string;
  linkedPlayerIds: string[];
  role: AccountRole;
  status: "active";
  phoneE164: string;
  linkedPlayerCount: number;
}

export function normalizeWhatsAppPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("3")) {
    return `+57${digits}`;
  }
  if (digits.length < 8 || digits.length > 15) return null;
  return `+${digits}`;
}

export async function resolveWhatsAppIdentity(sender: string): Promise<WhatsAppIdentity | null> {
  if (!pool) return null;
  const phoneE164 = normalizeWhatsAppPhone(sender);
  if (!phoneE164) return null;
  const digits = phoneE164.slice(1);

  const result = await pool.query<{
    id: number;
    role: AccountRole;
    status: "active" | "pending" | "suspended";
    phone_e164: string;
    linked_player_count: string;
    linked_player_ids: string[];
  }>(
    `SELECT u.id, u.role, u.status, u.phone_e164,
       CASE
         WHEN u.role = 'player' THEN (
           SELECT COUNT(*)::text FROM players p
           WHERE p.user_id = u.id AND p.status = 'active'
         )
         WHEN u.role = 'guardian' THEN (
           SELECT COUNT(DISTINCT pg.player_id)::text
           FROM guardians g
           JOIN player_guardians pg ON pg.guardian_id = g.id
           JOIN players p ON p.id = pg.player_id AND p.status = 'active'
           WHERE g.user_id = u.id AND pg.verification_status = 'verified'
         )
         ELSE '0'
       END AS linked_player_count,
       CASE
         WHEN u.role = 'player' THEN COALESCE((SELECT array_agg(p.id::text) FROM players p WHERE p.user_id = u.id AND p.status = 'active'), ARRAY[]::text[])
         WHEN u.role = 'guardian' THEN COALESCE((SELECT array_agg(DISTINCT pg.player_id::text) FROM guardians g JOIN player_guardians pg ON pg.guardian_id = g.id JOIN players p ON p.id = pg.player_id AND p.status = 'active' WHERE g.user_id = u.id AND pg.verification_status = 'verified'), ARRAY[]::text[])
         ELSE ARRAY[]::text[]
       END AS linked_player_ids
     FROM users u
     WHERE regexp_replace(u.phone_e164, '[^0-9]', '', 'g') = $1
     LIMIT 1`,
    [digits]
  );

  const user = result.rows[0];
  if (!user || user.status !== "active") return null;

  const linkedPlayerCount = Number(user.linked_player_count);
  if ((user.role === "player" || user.role === "guardian") && linkedPlayerCount < 1) {
    return null;
  }

  return {
    userId: String(user.id),
    role: user.role,
    status: "active",
    phoneE164,
    linkedPlayerCount,
    linkedPlayerIds: user.linked_player_ids ?? []
  };
}

export function canAccessPrivateClubData(identity: WhatsAppIdentity | null): boolean {
  // This is deliberately deny-by-default until resource-specific authorization
  // and audited private-data handlers are implemented.
  return identity !== null && false;
}
