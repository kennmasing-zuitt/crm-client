<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import { LButton, LInput } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { useMutation } from '@/lib/async/useMutation';
import { formMessage } from '@/lib/forms/fieldErrors';

import { changePassword } from '../auth.api';
import { useNewPassword } from '../composables/useNewPassword';
import { loadSession } from '../session';

const current = ref('');
const { password, repeat, filled, mismatch, check, clear } = useNewPassword();
const { run, loading, error, fieldErrors } = useMutation(changePassword);
const toast = useToast();
const router = useRouter();

const newError = computed(
  () =>
    fieldErrors.value.newPassword ??
    (error.value?.code === 'WEAK_PASSWORD' ? error.value.message : ''),
);
const currentError = computed(
  () =>
    fieldErrors.value.currentPassword ??
    (error.value?.code === 'INVALID_CREDENTIALS' ? error.value.message : ''),
);
const message = computed(() =>
  newError.value || currentError.value ? '' : formMessage(error.value),
);

async function submit() {
  if (!check()) return;
  const result = await run({ currentPassword: current.value, newPassword: password.value });
  if (!result.ok) return;
  current.value = '';
  clear();
  toast.push({ tone: 'success', text: 'Password changed.' });
  // A password change ends every session of the account; follow whatever the server kept.
  const session = await loadSession(true);
  if (session.stage !== 'FULL') await router.replace('/sign-in');
}
</script>

<template>
  <form class="l-stack account-form" novalidate @submit.prevent="submit">
    <LInput
      v-model="current"
      label="Current password"
      type="password"
      autocomplete="current-password"
      :maxlength="128"
      :error="currentError"
    />
    <LInput
      v-model="password"
      label="New password"
      type="password"
      autocomplete="new-password"
      :maxlength="128"
      :error="newError"
    />
    <LInput
      v-model="repeat"
      label="Repeat new password"
      type="password"
      autocomplete="new-password"
      :maxlength="128"
      :error="mismatch"
    />
    <p v-if="message" class="l-err" role="alert">{{ message }}</p>
    <div>
      <LButton type="submit" variant="primary" :loading="loading" :disabled="!current || !filled">
        Change password
      </LButton>
    </div>
  </form>
</template>

<style scoped>
.account-form {
  max-width: 320px;
}
</style>
