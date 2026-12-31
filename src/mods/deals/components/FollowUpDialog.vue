<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { LButton, LDialog, LInput, LTextarea } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { formatDateOnly } from '@/lib/format/dates';
import { formMessage } from '@/lib/forms/fieldErrors';

import { setFollowUp, type Deal } from '../deals.api';
import { LIMITS } from '../lib/stages';

// Follow-up date (a Manila date, today or later) and an optional note of up to 200 characters.
const props = defineProps<{ open: boolean; deal: Deal; today: string }>();
const emit = defineEmits<{ close: []; saved: [deal: Deal] }>();
const on = ref('');
const note = ref('');
const tried = ref(false);
const save = useMutation(setFollowUp, { fieldPrefix: '' });

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    on.value = props.deal.followUpOn ?? props.today;
    note.value = props.deal.followUpNote ?? '';
    tried.value = false;
    save.reset();
  },
);

const dateError = computed(() => {
  if (!tried.value) return save.fieldErrors.value.on ?? null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(on.value)) return 'Enter a date.';
  if (on.value < props.today) return `Choose ${formatDateOnly(props.today)} or later.`;
  return save.fieldErrors.value.on ?? null;
});
const noteError = computed(
  () =>
    (note.value.length > LIMITS.note ? `Use ${LIMITS.note} characters or fewer.` : null) ??
    save.fieldErrors.value.note ??
    null,
);
const message = computed(() => formMessage(save.error.value, ['on', 'note'], ''));

async function submit() {
  tried.value = true;
  if (dateError.value || noteError.value) return;
  const result = await save.run(props.deal.id, on.value, note.value.trim() || null);
  if (result.ok) emit('saved', result.data);
}
</script>

<template>
  <LDialog :open="open" title="Follow-up" :guarded="save.loading.value" @close="emit('close')">
    <form id="deal-follow-up-form" class="l-stack" novalidate @submit.prevent="submit">
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
      <LInput v-model="on" label="Date" type="date" required :error="dateError" />
      <LTextarea v-model="note" label="Note" optional :maxlength="LIMITS.note" :error="noteError" />
    </form>
    <template #footer>
      <LButton @click="emit('close')">Cancel</LButton>
      <LButton
        variant="primary"
        type="submit"
        form="deal-follow-up-form"
        :loading="save.loading.value"
        >Save</LButton
      >
    </template>
  </LDialog>
</template>
