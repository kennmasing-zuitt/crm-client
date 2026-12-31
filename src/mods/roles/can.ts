import { computed } from 'vue';

import { roleHolds, type PermissionKey } from '@/lib/authz/table';
import { useSession } from '@/mods/auth/public';

/**
 * `const can = useCan()` then `can('deals:write')` in script or template. It reads the one
 * permission table (contract/permissions.json) for the signed-in role, so controls follow the
 * same rows the server guards with. The server still refuses anything the table does not allow.
 */
export function useCan(): (key: PermissionKey) => boolean {
  const { me } = useSession();
  const roleKey = computed(() => me.value?.roleKey ?? null);
  return (key) => roleHolds(roleKey.value, key);
}
