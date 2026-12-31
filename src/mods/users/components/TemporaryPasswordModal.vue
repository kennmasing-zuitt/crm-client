<script setup lang="ts">
import { Check, Copy } from 'lucide-vue-next';
import { ref, watch } from 'vue';

import { LButton, LChip, LDataRow, LDialog } from '@/components/ui';
import { formatDateTime } from '@/lib/format/dates';

import { copyText } from '../lib/copy';

const props = defineProps<{
  /** Null = closed. The value lives only in this prop; nothing stores it. */
  issued: { email: string; value: string; expiresAt: string } | null;
}>();
const emit = defineEmits<{ close: [] }>();

const copied = ref(false);
const failed = ref(false);
watch(
  () => props.issued,
  () => {
    copied.value = false;
    failed.value = false;
  },
);

async function copy() {
  if (!props.issued) return;
  copied.value = await copyText(props.issued.value);
  failed.value = !copied.value;
}
</script>

<template>
  <LDialog :open="issued !== null" title="Temporary password" @close="emit('close')">
    <div v-if="issued" class="l-stack">
      <div class="l-secret">
        <output aria-label="Temporary password">{{ issued.value }}</output>
        <LButton :icon="copied ? Check : Copy" @click="copy">
          {{ copied ? 'Copied' : 'Copy' }}
        </LButton>
      </div>
      <p v-if="failed" class="l-err" role="alert">
        Could not copy. Select the password and copy it.
      </p>
      <dl class="l-datarows">
        <LDataRow label="Account" :value="issued.email" />
        <LDataRow label="Expires" :value="formatDateTime(issued.expiresAt)" />
        <LDataRow label="Shown"><LChip tone="waiting">Once only</LChip></LDataRow>
      </dl>
    </div>
    <template #footer>
      <LButton variant="primary" @click="emit('close')">Done</LButton>
    </template>
  </LDialog>
</template>
