<script setup lang="ts">
import { ref, useId, watch } from 'vue';

import { LButton, LDialog, LTextarea } from '@/components/ui';

import { LIMITS } from '../lib/display';

const props = defineProps<{
  open: boolean;
  title: string;
  confirmLabel: string;
  danger?: boolean;
  loading?: boolean;
  /** The server's message for a failed attempt. */
  error?: string;
  reasonError?: string;
}>();
const emit = defineEmits<{ close: []; confirm: [reason: string] }>();

const formId = useId();
const reason = ref('');
watch(
  () => props.open,
  (open) => {
    if (open) reason.value = '';
  },
);
</script>

<template>
  <LDialog :open="open" :title="title" @close="emit('close')">
    <form :id="formId" class="l-stack" novalidate @submit.prevent="emit('confirm', reason)">
      <slot />
      <LTextarea
        v-model="reason"
        label="Reason"
        required
        :rows="3"
        :maxlength="LIMITS.reason"
        :error="reasonError"
      />
      <p v-if="error" class="l-err" role="alert">{{ error }}</p>
    </form>
    <template #footer>
      <LButton @click="emit('close')">Cancel</LButton>
      <LButton
        type="submit"
        :form="formId"
        :variant="danger ? 'danger' : 'primary'"
        :loading="loading"
        :disabled="!reason.trim()"
      >
        {{ confirmLabel }}
      </LButton>
    </template>
  </LDialog>
</template>
