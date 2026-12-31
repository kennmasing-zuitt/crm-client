import { computed, toValue, type MaybeRefOrGetter } from 'vue';

import { useSession } from '@/mods/auth/public';
import { canActOn, useCan } from '@/mods/roles/public';

import type { Account } from '../users.api';

const NONE = { edit: false, status: false, tempPassword: false, unlock: false, reset: false };

/**
 * What the signed-in admin may do to one account. Mirrors the server: the permission key, then the
 * rank rule (act only on lower rank; users:manage-admins also on equal rank), and nobody
 * disables, resets or re-passwords their own account.
 */
export function useAccountAccess(account: MaybeRefOrGetter<Account | undefined>) {
  const can = useCan();
  const { me } = useSession();
  return computed(() => {
    const target = toValue(account);
    if (!target) return NONE;
    const self = me.value?.id === target.id;
    const ranked = me.value ? canActOn(me.value.roleKey, target.roleKey) : false;
    const manage = can('users:manage') && ranked;
    const assist = ranked;
    return {
      edit: manage,
      status: manage && !self,
      tempPassword: manage && !self,
      unlock: can('users:unlock') && assist,
      reset: can('users:reset-totp') && assist && !self,
    };
  });
}
