<script setup lang="ts">
import { ref, useId, watch } from 'vue';

import type { StepUp } from '@/lib/async/useStepUp';

import { LButton, LCodeInput, LDialog } from '../ui';

// The step-up prompt (graft 4): one code field. It opens only when the server asked for a code;
// a wrong code keeps it open with the server's message under the field.
const props = defineProps<{ state: StepUp }>();
const code = ref('');
const formId = useId();
watch(
  () => props.state.open.value,
  (open) => {
    if (open) code.value = '';
  },
);
watch(
  () => props.state.error.value,
  (error) => {
    if (error) code.value = '';
  },
);
const submit = () => {
  if (code.value.length === 6) void props.state.submit(code.value);
};
</script>

<template>
  <LDialog :open="state.open.value" title="Confirm with your authenticator" @close="state.cancel()">
    <form :id="formId" class="l-stack" novalidate @submit.prevent="submit">
      <LCodeInput
        v-model="code"
        autofocus
        :error="state.error.value || null"
        :disabled="state.loading.value"
        @complete="submit"
      />
    </form>
    <template #footer>
      <LButton @click="state.cancel()">Cancel</LButton>
      <LButton
        type="submit"
        :form="formId"
        variant="primary"
        :loading="state.loading.value"
        :disabled="code.length !== 6"
      >
        Confirm
      </LButton>
    </template>
  </LDialog>
</template>
