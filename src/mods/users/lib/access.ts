import { computed, toValue, type MaybeRefOrGetter } from 'vue';

import { useSession } from '@/mods/auth/public';
import { canActOn, useCan } from '@/mods/roles/public';

import type { Account } from '../users.api';

const NONE = {
  edit: false,
  changeRole: false,
  status: false,
  tempPassword: false,
  unlock: false,
  reset: false,
};
export type AccountAccess = typeof NONE;

/**
 * What the signed-in admin may do to one account. Mirrors the server: the permission key, then the
 * rank rule (act only on lower rank; users:manage-admins also on equal rank), and nobody changes
 * the role of, disables, resets or re-passwords their own account (CANNOT_MODIFY_SELF).
 */
export function useAccountAccess(account: MaybeRefOrGetter<Account | undefined>) {
  const can = useCan();
  const { me } = useSession();
  return computed<AccountAccess>(() => {
    const target = toValue(account);
    if (!target || !me.value) return NONE;
    const self = me.value.id === target.id;
    const ranked = canActOn(me.value.roleKey, target.roleKey);
    const manage = can('users:manage') && ranked;
    return {
      edit: manage,
      changeRole: manage && !self,
      status: manage && !self,
      tempPassword: manage && !self,
      unlock: can('users:unlock') && ranked,
      reset: can('users:reset-totp') && ranked && !self,
    };
  });
}
