import { computed, toValue, type MaybeRefOrGetter } from 'vue';

import { useSession } from '@/mods/auth/session';
import { useCan } from '@/mods/roles/can';
import { roleKind } from '@/mods/roles/labels';

import type { Account } from '../users.api';

const NONE = { edit: false, status: false, tempPassword: false, unlock: false, reset: false };

/**
 * What the signed-in admin may do to one account, from permission keys only. Mirrors the server:
 * an admin account needs users:manage-admins, and nobody disables or resets their own account.
 */
export function useAccountAccess(account: MaybeRefOrGetter<Account | undefined>) {
  const can = useCan();
  const { me } = useSession();
  return computed(() => {
    const target = toValue(account);
    if (!target) return NONE;
    const adminTarget = roleKind(target.roleKey) === 'ADMIN';
    const self = me.value?.id === target.id;
    const manage = can(adminTarget ? 'users:manage-admins' : 'users:manage');
    const reset = can('users:reset-totp') && (!adminTarget || can('users:manage-admins'));
    const unlock = can('users:unlock') && (!adminTarget || can('users:manage-admins'));
    return {
      edit: manage,
      status: manage && !self,
      tempPassword: manage && !self,
      unlock,
      reset: reset && !self,
    };
  });
}
