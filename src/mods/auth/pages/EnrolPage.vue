<script setup lang="ts">
import { computed } from 'vue';

import AuthLayout from '@/components/layout/AuthLayout.vue';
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

// The server's SVG shown as an image: an <img> never runs anything inside the document.
const qrSrc = computed(() =>
  enrolment.value
    ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(enrolment.value.qrSvg)}`
    : '',
);

async function copyKey() {
  if (!enrolment.value) return;
  try {
    await navigator.clipboard.writeText(enrolment.value.manualKey.replace(/\s/g, ''));
    toast.push({ tone: 'success', text: 'Setup key copied.' });
  } catch {
    toast.push({ tone: 'error', text: 'Could not copy. Type the setup key by hand.' });
  }
}
</script>

<template>
  <AuthLayout title="Set up authenticator">
    <form class="l-stack" novalidate @submit.prevent="submit">
      <p v-if="loadError" class="l-auth-error" role="alert">{{ loadError.message }}</p>
      <LSpinner v-else-if="!enrolment" />
      <template v-else>
        <div class="l-qr">
          <img :src="qrSrc" alt="Authenticator QR code" />
        </div>
        <div class="l-key">
          <code aria-label="Setup key">{{ enrolment.manualKey }}</code>
          <LButton size="sm" @click="copyKey">Copy</LButton>
        </div>
      </template>
      <LCodeInput
        v-model="code"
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
        Confirm
      </LButton>
      <StepExit />
    </form>
  </AuthLayout>
</template>
