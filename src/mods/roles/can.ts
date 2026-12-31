import type { PermissionKey } from '@/lib/authz/permissions';
import { useSession } from '@/mods/auth/session';

/** Pure check against a list of keys (`me.permissions`). */
export function holds(permissions: readonly string[] | null | undefined, key: PermissionKey) {
  return permissions?.includes(key) ?? false;
}

/**
 * `const can = useCan()` then `can('users:manage')` in script or template. Reactive: it follows
 * `me.permissions`, so controls appear and disappear without per-page code.
 */
export function useCan(): (key: PermissionKey) => boolean {
  const { me } = useSession();
  return (key) => holds(me.value?.permissions, key);
}
