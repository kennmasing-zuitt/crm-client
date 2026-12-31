<script setup lang="ts">
import AuthStepLayout from '@/app/layouts/AuthStepLayout.vue';
import { LButton, LCodeInput } from '@/components/ui';

import { verifyTotp } from '../auth.api';
import StepExit from '../components/StepExit.vue';
import { useCodeStep } from '../composables/useCodeStep';

const { code, complete, codeError, loading, submit } = useCodeStep(verifyTotp);
</script>

<template>
  <AuthStepLayout title="Verify">
    <form class="l-stack" novalidate @submit.prevent="submit">
      <LCodeInput
        v-model="code"
        label="6-digit code"
        autofocus
        :error="codeError"
        :disabled="loading"
        @complete="submit"
      />
      <LButton
        type="submit"
        variant="primary"
        size="lg"
        block
        :loading="loading"
        :disabled="!complete"
      >
        Verify
      </LButton>
      <StepExit />
    </form>
  </AuthStepLayout>
</template>
