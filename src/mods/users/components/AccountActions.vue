<script setup lang="ts">
import { computed, ref } from 'vue';

import { LButton, useToast } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { formMessage } from '@/lib/forms/fieldErrors';

import { useAccountAccess } from '../lib/access';
import { isLocked } from '../lib/display';
import {
  type Account,
  issueTemporaryPassword,
  resetAuthenticator,
  setAccountStatus,
  unlockAccount,
} from '../users.api';

import ReasonModal from './ReasonModal.vue';
import TemporaryPasswordModal from './TemporaryPasswordModal.vue';

const props = defineProps<{ account: Account }>();
const emit = defineEmits<{ updated: [account: Account] }>();

const access = useAccountAccess(() => props.account);
const toast = useToast();
const asking = ref<'status' | 'reset' | null>(null);
const issued = ref<{ email: string; value: string; expiresAt: string } | null>(null);

const status = useMutation(setAccountStatus, { fieldPrefix: '' });
const reset = useMutation(resetAuthenticator, { fieldPrefix: '' });
const temp = useMutation(issueTemporaryPassword);
const unlock = useMutation(unlockAccount);

const disabled = computed(() => props.account.status === 'DISABLED');
const pending = computed(() => (asking.value === 'reset' ? reset : status));
const inlineError = computed(() => formMessage(temp.error.value ?? unlock.error.value));

function ask(what: 'status' | 'reset') {
  status.reset();
  reset.reset();
  asking.value = what;
}
function done(account: Account, text: string) {
  asking.value = null;
  emit('updated', account);
  toast.push({ tone: 'success', text });
}
async function confirm(reason: string) {
  const { id } = props.account;
  if (asking.value === 'reset') {
    const result = await reset.run(id, reason);
    if (result.ok) done(result.data, 'Authenticator reset.');
    return;
  }
  const next = disabled.value ? 'ACTIVE' : 'DISABLED';
  const result = await status.run(id, next, reason);
  if (result.ok) done(result.data, next === 'ACTIVE' ? 'Account enabled.' : 'Account disabled.');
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
      :open="asking !== null"
      :title="
        asking === 'reset' ? 'Reset authenticator' : disabled ? 'Enable account' : 'Disable account'
      "
      :confirm-label="asking === 'reset' ? 'Reset authenticator' : disabled ? 'Enable' : 'Disable'"
      :danger="asking === 'reset' || !disabled"
      :loading="pending.loading.value"
      :reason-error="pending.fieldErrors.value.reason"
      :error="formMessage(pending.error.value, ['reason'], '')"
      @close="asking = null"
      @confirm="confirm"
    />
    <TemporaryPasswordModal :issued="issued" @close="issued = null" />
  </div>
</template>
