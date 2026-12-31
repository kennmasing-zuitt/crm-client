<script setup lang="ts">
import { computed } from 'vue';

import AuthStepLayout from '@/app/layouts/AuthStepLayout.vue';
import { LButton, LInput } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { formMessage } from '@/lib/forms/fieldErrors';

import { setNewPassword } from '../auth.api';
import StepExit from '../components/StepExit.vue';
import { useNewPassword } from '../composables/useNewPassword';
import { useStepAdvance } from '../composables/useStepAdvance';

const { password, repeat, filled, mismatch, check } = useNewPassword();
const { go, recover } = useStepAdvance();
const { run, loading, error, fieldErrors } = useMutation(setNewPassword);
// WEAK_PASSWORD carries no field list; it belongs on the new-password field.
const passwordError = computed(
  () =>
    fieldErrors.value.newPassword ??
    (error.value?.code === 'WEAK_PASSWORD' ? error.value.message : ''),
);
const message = computed(() => (passwordError.value ? '' : formMessage(error.value)));

async function submit() {
  if (!check()) return;
  const result = await run(password.value);
  if (result.ok) await go(result.data);
  else await recover(result.error);
}
</script>

<template>
  <AuthStepLayout title="Set a new password">
    <form class="l-stack" novalidate @submit.prevent="submit">
      <LInput
        v-model="password"
        label="New password"
        type="password"
        autocomplete="new-password"
        size="lg"
        :maxlength="128"
        :error="passwordError"
      />
      <LInput
        v-model="repeat"
        label="Repeat new password"
        type="password"
        autocomplete="new-password"
        size="lg"
        :maxlength="128"
        :error="mismatch"
      />
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
      <LButton
        type="submit"
        variant="primary"
        size="lg"
        block
        :loading="loading"
        :disabled="!filled"
      >
        Continue
      </LButton>
      <StepExit />
    </form>
  </AuthStepLayout>
</template>
