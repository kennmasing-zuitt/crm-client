<script setup lang="ts">
import { computed } from 'vue';

import { LButton, LDataRow, LDialog } from '@/components/ui';
import { formatDateOnly, manilaDateKey } from '@/lib/format/dates';

import { pesoWhole } from '../lib/money';

// Dropping on Won confirms the close: the server records the close date as the moment it
// accepts the move, so the dialog shows today's Manila date and the amount being won.
defineProps<{ open: boolean; title: string; amount: number }>();
const emit = defineEmits<{ close: []; confirm: [] }>();
const closeDate = computed(() => formatDateOnly(manilaDateKey()));
</script>

<template>
  <LDialog :open="open" :title="`Mark ${title} won`" @close="emit('close')">
    <dl class="l-datarows">
      <LDataRow label="Close date" :value="closeDate" />
      <LDataRow label="Amount"
        ><span class="l-fig">{{ pesoWhole(amount) }}</span></LDataRow
      >
    </dl>
    <template #footer>
      <LButton @click="emit('close')">Cancel</LButton>
      <LButton variant="primary" @click="emit('confirm')">Mark won</LButton>
    </template>
  </LDialog>
</template>
