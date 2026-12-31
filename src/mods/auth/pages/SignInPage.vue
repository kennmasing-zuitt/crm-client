<script setup lang="ts">
import { computed, ref } from 'vue';

import AuthStepLayout from '@/app/layouts/AuthStepLayout.vue';
import { LButton, LInput } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { formMessage } from '@/lib/forms/fieldErrors';

import { signIn } from '../auth.api';
import { useStepAdvance } from '../composables/useStepAdvance';
import { rememberSignInEmail } from '../session';

const email = ref('');
const password = ref('');
const { go } = useStepAdvance();
const { run, loading, error, fieldErrors } = useMutation(signIn);
const message = computed(() => formMessage(error.value, ['email', 'password']));

async function submit() {
  const typed = email.value.trim();
  const result = await run({ email: typed, password: password.value });
  if (!result.ok) {
    password.value = '';
    return;
  }
  await go(result.data);
  rememberSignInEmail(typed);
}
</script>

<template>
  <AuthStepLayout title="Sign in">
    <form class="l-stack" novalidate @submit.prevent="submit">
      <LInput
        v-model="email"
        label="Email"
        type="email"
        inputmode="email"
        autocomplete="username"
        size="lg"
        :maxlength="254"
        :error="fieldErrors.email"
      />
      <LInput
        v-model="password"
        label="Password"
        type="password"
        autocomplete="current-password"
        size="lg"
        :maxlength="128"
        :error="fieldErrors.password"
      />
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
      <LButton
        type="submit"
        variant="primary"
        size="lg"
        block
        :loading="loading"
        :disabled="!email.trim() || !password"
      >
        Continue
      </LButton>
    </form>
  </AuthStepLayout>
</template>
