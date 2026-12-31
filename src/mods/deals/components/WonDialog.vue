<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { LButton, LDataRow, LDialog, LInput } from '@/components/ui';
import { formatDateOnly, manilaDateKey } from '@/lib/format/dates';

import { pesoWhole } from '../lib/money';

// Dropping on Won (or "Move to… Won", "Mark won") confirms the close: the close date is a Manila
// date, today (the default) or earlier but not before the deal was created; it goes to moveDeal
// as closedOn. The amount being won is shown for the check.
const props = defineProps<{ open: boolean; title: string; amount: number; createdAt: string }>();
const emit = defineEmits<{ close: []; confirm: [closedOn: string] }>();
const today = ref(manilaDateKey());
const on = ref('');
const tried = ref(false);
const earliest = computed(() => manilaDateKey(props.createdAt) || undefined);

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    today.value = manilaDateKey();
    on.value = today.value;
    tried.value = false;
  },
  { immediate: true },
);

const dateError = computed(() => {
  if (!tried.value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(on.value)) return 'Enter a date.';
  if (on.value > today.value) return `Choose ${formatDateOnly(today.value)} or earlier.`;
  if (earliest.value && on.value < earliest.value)
    return `Choose ${formatDateOnly(earliest.value)} or later.`;
  return null;
});

function submit() {
  tried.value = true;
  if (!dateError.value) emit('confirm', on.value);
}
</script>

<template>
  <LDialog :open="open" :title="`Mark ${title} won`" @close="emit('close')">
    <form id="deal-won-form" class="l-stack" novalidate @submit.prevent="submit">
      <LInput
        v-model="on"
        label="Close date"
        type="date"
        required
        :min="earliest"
        :max="today"
        :error="dateError"
      />
      <dl class="l-datarows">
        <LDataRow label="Amount"
          ><span class="l-fig">{{ pesoWhole(amount) }}</span></LDataRow
        >
      </dl>
    </form>
    <template #footer>
      <LButton @click="emit('close')">Cancel</LButton>
      <LButton variant="primary" type="submit" form="deal-won-form">Mark won</LButton>
    </template>
  </LDialog>
</template>
