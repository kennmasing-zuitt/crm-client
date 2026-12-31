<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { LButton, LDialog, LSelect, LTextarea } from '@/components/ui';
import type { LostReason } from '@/generated/gql/graphql';

import type { LostInput } from '../composables/useBoard';
import { LIMITS, LOST_REASONS } from '../lib/stages';

// Dropping on Lost (or "Move to… Lost", "Mark lost") asks why: one of six reasons is required,
// a note of up to 200 characters is optional. Cancel leaves the deal where it was.
const props = defineProps<{ open: boolean; title: string }>();
const emit = defineEmits<{ close: []; confirm: [lost: LostInput] }>();
const reason = ref('');
const note = ref('');
const tried = ref(false);
const options = LOST_REASONS.map((r) => ({ value: r.value, label: r.label }));
const picked = computed(() => LOST_REASONS.find((r) => r.value === reason.value)?.value ?? null);
const reasonError = computed(() => (tried.value && !picked.value ? 'Choose a reason.' : null));
const noteError = computed(() =>
  note.value.length > LIMITS.note ? `Use ${LIMITS.note} characters or fewer.` : null,
);

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    reason.value = '';
    note.value = '';
    tried.value = false;
  },
);

function submit() {
  tried.value = true;
  const value: LostReason | null = picked.value;
  if (!value || noteError.value) return;
  emit('confirm', { reason: value, note: note.value.trim() || null });
}
</script>

<template>
  <LDialog :open="open" :title="`Mark ${title} lost`" :guarded="!!note" @close="emit('close')">
    <form id="deal-lost-form" class="l-stack" novalidate @submit.prevent="submit">
      <LSelect v-model="reason" label="Reason" :options="options" :error="reasonError" />
      <LTextarea
        v-model="note"
        label="Note"
        optional
        :rows="3"
        :maxlength="LIMITS.note"
        :error="noteError"
      />
    </form>
    <template #footer>
      <LButton @click="emit('close')">Cancel</LButton>
      <LButton variant="danger" type="submit" form="deal-lost-form">Mark lost</LButton>
    </template>
  </LDialog>
</template>
