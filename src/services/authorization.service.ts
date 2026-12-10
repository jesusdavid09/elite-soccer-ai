import type { AccountRole } from "./access-control.service.js";

export type Permission =
  | "registration:create"
  | "registration:review" | "guardian:verify"
  | "event:read_public"
  | "event:manage"
  | "callup:read_own"
  | "callup:read_linked"
  | "player:read_own"
  | "player:read_linked"
  | "player:read_any"
  | "attendance:manage"
  | "club:manage";

const rolePermissions: Record<AccountRole, readonly Permission[]> = {
  admin: [
    "registration:create", "registration:review", "guardian:verify", "event:read_public", "event:manage",
    "callup:read_own", "callup:read_linked", "player:read_own", "player:read_linked",
    "player:read_any", "attendance:manage", "club:manage"
  ],
  coach: [
    "registration:create", "registration:review", "guardian:verify", "event:read_public", "event:manage",
    "callup:read_own", "callup:read_linked", "player:read_own", "player:read_linked",
    "player:read_any", "attendance:manage"
  ],
  player: ["event:read_public", "callup:read_own", "player:read_own"],
  guardian: ["registration:create", "event:read_public", "callup:read_linked", "player:read_linked"],
  visitor: ["registration:create", "event:read_public"]
};

export function hasPermission(role: AccountRole, permission: Permission): boolean {
  return rolePermissions[role].includes(permission);
}

export function canReadPlayer(
  role: AccountRole,
  requestedPlayerId: string,
  ownPlayerIds: readonly string[],
  linkedPlayerIds: readonly string[]
): boolean {
  if (role === "admin" || role === "coach") return true;
  if (role === "player") return ownPlayerIds.includes(requestedPlayerId);
  if (role === "guardian") return linkedPlayerIds.includes(requestedPlayerId);
  return false;
}
