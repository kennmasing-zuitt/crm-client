<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import type { RecordHit } from '@/components/crm/keys';
import {
  goToRows,
  groupRows,
  LPalette,
  type PaletteDestination,
  type PaletteRow,
} from '@/components/ui';

import { recordPath, TYPE_LABELS } from '../paths';
import { searchRecords } from '../search.api';

// The shell's command palette over the `search` query: hits grouped by record type, then the
// nav destinations the reader holds under "Go to" (DECISIONS 17, a4 graft).
const props = defineProps<{ open: boolean; destinations: readonly PaletteDestination[] }>();
const emit = defineEmits<{ close: [] }>();
const router = useRouter();
const q = ref('');
const hits = ref<RecordHit[]>([]);
const state = ref<'idle' | 'loading' | 'done' | 'failed'>('idle');
let timer: ReturnType<typeof setTimeout> | undefined;
let ticket = 0;

const rowId = (hit: RecordHit) => `${hit.type}:${hit.id}`;
const groups = computed(() => {
  const records = groupRows(
    hits.value,
    (hit) => TYPE_LABELS[hit.type],
    (hit) => ({ id: rowId(hit), label: hit.title, meta: hit.meta }),
  );
  const go = goToRows(props.destinations, q.value);
  return go.length ? [...records, { label: 'Go to', rows: go }] : records;
});

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    q.value = '';
    hits.value = [];
    state.value = 'idle';
  },
);
watch(q, (text) => {
  clearTimeout(timer);
  const term = text.trim();
  ticket++;
  if (term.length < 2) return void ((hits.value = []), (state.value = 'idle'));
  state.value = 'loading';
  timer = setTimeout(async () => {
    const mine = ++ticket;
    try {
      const found = await searchRecords(term, []);
      if (mine !== ticket) return;
      hits.value = found;
      state.value = 'done';
    } catch {
      if (mine === ticket) state.value = 'failed';
    }
  }, 150);
});
onBeforeUnmount(() => clearTimeout(timer));

async function onPick(row: PaletteRow) {
  const hit = hits.value.find((h) => rowId(h) === row.id);
  const path = row.id.startsWith('go:') ? row.id.slice(3) : hit && recordPath(hit);
  if (!path) return;
  emit('close');
  await router.push(path);
}
</script>

<template>
  <LPalette
    v-model:query="q"
    :open="open"
    :groups="groups"
    :status="state"
    @close="emit('close')"
    @pick="onPick"
  />
</template>
