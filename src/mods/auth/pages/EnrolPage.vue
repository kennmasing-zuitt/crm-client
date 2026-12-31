<script setup lang="ts">
import { computed } from 'vue';

import AuthStepLayout from '@/app/layouts/AuthStepLayout.vue';
import { LButton, LCodeInput, LSpinner } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { useQuery } from '@/lib/async/useQuery';

import { beginTotpEnrolment, confirmTotpEnrolment } from '../auth.api';
import StepExit from '../components/StepExit.vue';
import { useCodeStep } from '../composables/useCodeStep';

// Asking again replaces the pending secret on the server, so a reload shows a fresh QR.
const { data: enrolment, error: loadError } = useQuery(beginTotpEnrolment);
const { code, complete, codeError, loading, submit } = useCodeStep(confirmTotpEnrolment);
const toast = useToast();

// Base32 in groups of four, the way authenticator apps show it.
const keyGroups = computed(() => enrolment.value?.secret.match(/.{1,4}/g) ?? []);

async function copyKey() {
  if (!enrolment.value) return;
  try {
    await navigator.clipboard.writeText(enrolment.value.secret);
    toast.push({ tone: 'success', text: 'Setup key copied.' });
  } catch {
    toast.push({ tone: 'error', text: 'Could not copy. Type the setup key by hand.' });
  }
}
</script>

<template>
  <AuthStepLayout title="Enrol authenticator">
    <form class="l-stack" novalidate @submit.prevent="submit">
      <p v-if="loadError" class="l-err" role="alert">{{ loadError.message }}</p>
      <LSpinner v-else-if="!enrolment" />
      <div v-else class="l-qr">
        <img :src="enrolment.qrDataUrl" width="132" height="132" alt="Authenticator QR code" />
        <div class="l-stack l-stack-sm">
          <div>
            <p class="l-label">Setup key</p>
            <p class="l-key">{{ keyGroups.join(' ') }}</p>
          </div>
          <div>
            <LButton size="sm" @click="copyKey">Copy key</LButton>
          </div>
        </div>
      </div>
      <LCodeInput
        v-model="code"
        label="6-digit code"
        :error="codeError"
        :disabled="loading || !enrolment"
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
        Confirm enrolment
      </LButton>
      <StepExit />
    </form>
  </AuthStepLayout>
</template>
