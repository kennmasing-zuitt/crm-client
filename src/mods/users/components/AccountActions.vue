<script setup lang="ts">
import { computed, ref } from 'vue';

import { StepUpDialog } from '@/components/crm';
import { LButton, useToast } from '@/components/ui';
import type { RoleKey } from '@/generated/gql/graphql';
import { useMutation } from '@/lib/async/useMutation';
import { useStepUp } from '@/lib/async/useStepUp';
import { formMessage } from '@/lib/forms/fieldErrors';

import type { AccountAccess } from '../lib/access';
import { isLocked } from '../lib/display';
import {
  type Account,
  changeAccountRole,
  issueTemporaryPassword,
  resetTotp,
  setAccountStatus,
  unlockAccount,
} from '../users.api';

import ChangeRoleDialog from './ChangeRoleDialog.vue';
import ReasonModal from './ReasonModal.vue';
import TemporaryPasswordModal from './TemporaryPasswordModal.vue';

const props = defineProps<{ account: Account; access: AccountAccess }>();
const emit = defineEmits<{ updated: [account: Account] }>();

const toast = useToast();
const stepUp = useStepUp();
const asking = ref<'status' | 'reset' | 'role' | null>(null);
const issued = ref<{ email: string; value: string; expiresAt: string } | null>(null);

const status = useMutation(setAccountStatus, { fieldPrefix: '' });
const reset = useMutation(resetTotp, { fieldPrefix: '' });
const role = useMutation(changeAccountRole, { fieldPrefix: '' });
const temp = useMutation(issueTemporaryPassword);
const unlock = useMutation(unlockAccount);

const disabled = computed(() => props.account.status === 'DISABLED');
const pending = computed(() => (asking.value === 'reset' ? reset : status));
// Errors after a step-up code (dialog already closed) and of the one-click actions show here.
const inlineError = computed(() =>
  formMessage(
    temp.error.value ??
      unlock.error.value ??
      (asking.value ? undefined : (role.error.value ?? reset.error.value)),
  ),
);

function ask(what: 'status' | 'reset' | 'role') {
  for (const m of [status, reset, role, temp, unlock]) m.reset();
  asking.value = what;
}
function done(account: Account, text: string) {
  asking.value = null;
  emit('updated', account);
  toast.push({ tone: 'success', text });
}
const closeForm = () => (asking.value = null);

async function confirmReason(reason: string) {
  const { id } = props.account;
  if (asking.value === 'reset') {
    // An admin-kind target needs a fresh code from the caller's authenticator.
    const result = await stepUp.guard((code) => reset.run(id, reason, code), {
      prompt: closeForm,
      clear: reset.reset,
    });
    if (result?.ok) done(result.data, 'Authenticator reset.');
    return;
  }
  const next = disabled.value ? 'ACTIVE' : 'DISABLED';
  const result = await status.run(id, next, reason);
  if (result.ok) done(result.data, next === 'ACTIVE' ? 'Account enabled.' : 'Account disabled.');
}
async function confirmRole(roleKey: RoleKey, team: string | null) {
  const { id } = props.account;
  const result = await stepUp.guard((code) => role.run(id, roleKey, team, code), {
    prompt: closeForm,
    clear: role.reset,
  });
  if (result?.ok) done(result.data, 'Role changed.');
}
async function onTemporaryPassword() {
  unlock.reset();
  const result = await temp.run(props.account.id);
  if (!result.ok) return;
  issued.value = { email: props.account.email, ...result.data };
  emit('updated', { ...props.account, mustChangePassword: true, lockedUntil: null });
}
async function onUnlock() {
  temp.reset();
  const result = await unlock.run(props.account.id);
  if (result.ok) done(result.data, 'Account unlocked.');
}
</script>

<template>
  <div class="l-stack l-stack-sm">
    <div class="l-row">
      <LButton v-if="access.changeRole" @click="ask('role')">Change role</LButton>
      <LButton
        v-if="access.tempPassword"
        :loading="temp.loading.value"
        @click="onTemporaryPassword"
      >
        Issue temporary password
      </LButton>
      <LButton
        v-if="access.unlock && isLocked(account)"
        :loading="unlock.loading.value"
        @click="onUnlock"
      >
        Unlock
      </LButton>
      <LButton v-if="access.reset && account.totpEnrolled" @click="ask('reset')">
        Reset authenticator
      </LButton>
      <LButton v-if="access.status && disabled" @click="ask('status')">Enable account</LButton>
      <LButton v-else-if="access.status" variant="danger" @click="ask('status')">
        Disable account
      </LButton>
    </div>
    <p v-if="inlineError" class="l-err" role="alert">{{ inlineError }}</p>
    <ReasonModal
      :open="asking === 'status' || asking === 'reset'"
      :title="
        asking === 'reset' ? 'Reset authenticator' : disabled ? 'Enable account' : 'Disable account'
      "
      :confirm-label="asking === 'reset' ? 'Reset authenticator' : disabled ? 'Enable' : 'Disable'"
      :danger="asking === 'reset' || !disabled"
      :loading="pending.loading.value"
      :reason-error="pending.fieldErrors.value.reason"
      :error="formMessage(pending.error.value, ['reason'], '')"
      @close="asking = null"
      @confirm="confirmReason"
    />
    <ChangeRoleDialog
      :open="asking === 'role'"
      :account="account"
      :loading="role.loading.value"
      :team-error="role.fieldErrors.value.team"
      :error="formMessage(role.error.value, ['team'], '')"
      @close="asking = null"
      @confirm="confirmRole"
    />
    <StepUpDialog :state="stepUp" />
    <TemporaryPasswordModal :issued="issued" @close="issued = null" />
  </div>
</template>
