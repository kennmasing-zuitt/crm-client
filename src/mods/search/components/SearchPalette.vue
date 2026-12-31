<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import { useRouter } from 'vue-router';

import { useFocusTrap } from '@/components/ui';
import type { RecordHit } from '@/components/crm/keys';

import { recordPath, TYPE_LABELS } from '../paths';
import { searchRecords } from '../search.api';

// Command palette (640 px at 15 vh) over the `search` query: one input, hits grouped by record
// type in 36 px rows. ↑/↓ move, Enter opens, Esc closes and returns focus.
const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();
const router = useRouter();
const panel = ref<HTMLElement | null>(null);
const input = ref<HTMLInputElement | null>(null);
const id = useId();
const q = ref('');
const hits = ref<RecordHit[]>([]);
const active = ref(0);
const state = ref<'idle' | 'loading' | 'done' | 'failed'>('idle');
let timer: ReturnType<typeof setTimeout> | undefined;
let ticket = 0;

useFocusTrap(
  panel,
  () => props.open,
  () => emit('close'),
);
const groups = computed(() => {
  const out: { label: string; rows: { hit: RecordHit; index: number }[] }[] = [];
  hits.value.forEach((hit, index) => {
    const label = TYPE_LABELS[hit.type];
    const group = out.find((g) => g.label === label) ?? out[out.push({ label, rows: [] }) - 1]!;
    group.rows.push({ hit, index });
  });
  return out;
});

watch(
  () => props.open,
  async (open) => {
    if (!open) return;
    q.value = '';
    hits.value = [];
    state.value = 'idle';
    await nextTick();
    input.value?.focus();
  },
);
watch(q, (text) => {
  clearTimeout(timer);
  const term = text.trim();
  if (term.length < 2) return void ((hits.value = []), (state.value = 'idle'));
  state.value = 'loading';
  timer = setTimeout(async () => {
    const mine = ++ticket;
    try {
      const found = await searchRecords(term, []);
      if (mine !== ticket) return;
      hits.value = found;
      active.value = 0;
      state.value = 'done';
    } catch {
      if (mine === ticket) state.value = 'failed';
    }
  }, 150);
});
onBeforeUnmount(() => clearTimeout(timer));

function move(step: number) {
  if (hits.value.length)
    active.value = (active.value + step + hits.value.length) % hits.value.length;
}
async function openHit(hit: RecordHit | undefined) {
  const path = hit && recordPath(hit);
  if (!path) return;
  emit('close');
  await router.push(path);
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="l-scrim l-scrim-palette" @mousedown.self="emit('close')">
      <div ref="panel" class="l-palette" role="dialog" aria-modal="true" aria-label="Search">
        <input
          ref="input"
          v-model="q"
          class="l-palette-input"
          role="combobox"
          aria-label="Search"
          autocomplete="off"
          :maxlength="60"
          aria-expanded="true"
          :aria-controls="`${id}-list`"
          :aria-activedescendant="hits.length ? `${id}-${active}` : undefined"
          @keydown.down.prevent="move(1)"
          @keydown.up.prevent="move(-1)"
          @keydown.enter.prevent="openHit(hits[active])"
        />
        <div :id="`${id}-list`" class="l-palette-list" role="listbox" aria-label="Results">
          <p v-if="state === 'done' && !hits.length" class="l-palette-note">No matches</p>
          <p v-else-if="state === 'failed'" class="l-palette-note" role="alert">
            Search failed. Try again.
          </p>
          <div v-for="group in groups" :key="group.label" role="group" :aria-label="group.label">
            <p class="l-palette-group" aria-hidden="true">{{ group.label }}</p>
            <div
              v-for="{ hit, index } in group.rows"
              :id="`${id}-${index}`"
              :key="`${hit.type}:${hit.id}`"
              class="l-palette-row"
              role="option"
              :aria-selected="index === active"
              @mousemove="active = index"
              @click="openHit(hit)"
            >
              <span>{{ hit.title }}</span><span v-if="hit.meta" class="t-meta">{{ hit.meta }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
