import { computed, toValue, type MaybeRefOrGetter } from 'vue';

import { useSession } from '@/mods/auth/session';
import { useCan } from '@/mods/roles/can';
import { assistNeedsSuperKey, manageKeyFor } from '@/mods/roles/labels';

import type { Account } from '../users.api';

const NONE = { edit: false, status: false, tempPassword: false, unlock: false, reset: false };

/**
 * What the signed-in admin may do to one account, from permission keys only. Mirrors the server:
 * a Super Admin account needs users:manage-super-admins (to change it, unlock it or reset its
 * authenticator), and nobody disables, resets or re-passwords their own account.
 */
export function useAccountAccess(account: MaybeRefOrGetter<Account | undefined>) {
  const can = useCan();
  const { me } = useSession();
  return computed(() => {
    const target = toValue(account);
    if (!target) return NONE;
    const self = me.value?.id === target.id;
    const manage = can(manageKeyFor(target.roleKey));
    const assist = !assistNeedsSuperKey(target.roleKey) || can('users:manage-super-admins');
    return {
      edit: manage,
      status: manage && !self,
      tempPassword: manage && !self,
      unlock: can('users:unlock') && assist,
      reset: can('users:reset-totp') && assist && !self,
    };
  });
}
