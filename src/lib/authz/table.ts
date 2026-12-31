import {
  PERMISSION_KEYS,
  ROLE_KEYS,
  ROLES,
  TABLE,
  type PermissionKey,
  type RoleKey,
  type ScopeLetter,
} from '@/generated/authz';

// The one permission table, generated from contract/permissions.json (crm-server
// src/mods/roles/table.ts). can(), nav, panels and routes read it; nothing else lists keys.
export { PERMISSION_KEYS, ROLE_KEYS, type PermissionKey, type RoleKey, type ScopeLetter };

/** Scope of `key` for the role, or null when the role does not hold it. */
export function scopeOf(roleKey: RoleKey, key: PermissionKey): ScopeLetter | null {
  return TABLE[roleKey][key] ?? null;
}

/** True when the role holds `key` (any scope). */
export function roleHolds(roleKey: RoleKey | null | undefined, key: PermissionKey): boolean {
  return roleKey ? scopeOf(roleKey, key) !== null : false;
}

/** Every key the role holds, in table order. */
export function keysOf(roleKey: RoleKey): PermissionKey[] {
  return PERMISSION_KEYS.filter((key) => roleHolds(roleKey, key));
}

export const roleDef = (roleKey: RoleKey) => ROLES[roleKey];

/** Narrows a server string to a key of the table (unknown keys are refused). */
export function isPermissionKey(value: string): value is PermissionKey {
  return (PERMISSION_KEYS as readonly string[]).includes(value);
}
