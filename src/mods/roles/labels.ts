import { ROLE_KEYS, roleDef, roleHolds, type RoleKey } from '@/lib/authz/table';

// Role names, kinds and the rank rule, all read from the permission table. Role logic lives only
// in src/mods/roles (eslint); other code asks for a permission.

export const roleLabel = (key: RoleKey): string => roleDef(key).label;
export const roleKind = (key: RoleKey): 'ADMIN' | 'USER' => roleDef(key).kind;
export const roleHasTeam = (key: RoleKey): boolean => roleDef(key).hasTeam;
export { ROLE_KEYS };

/** { value, label }[] for LSelect, in table order. */
export const roleOptions = (keys: readonly RoleKey[] = ROLE_KEYS) =>
  keys.map((key) => ({ value: key, label: roleLabel(key) }));

/**
 * Rank rule (SYNTHESIS graft 3, mirrors server roles.canManage): act on an account, or give a
 * role, only when it ranks strictly below you. Holders of users:manage-admins (Super Admin) may
 * also act on equal rank. Nobody acts on themselves here; the server also refuses the last
 * active Super Admin (LAST_SUPER_ADMIN), which the client cannot know.
 */
export function canActOn(actor: RoleKey, target: RoleKey): boolean {
  const mine = roleDef(actor).rank;
  const theirs = roleDef(target).rank;
  return mine > theirs || (mine === theirs && roleHolds(actor, 'users:manage-admins'));
}

/** The roles an actor may give when creating or changing an account. */
export const assignableRoles = (actor: RoleKey): RoleKey[] =>
  ROLE_KEYS.filter((target) => canActOn(actor, target));
