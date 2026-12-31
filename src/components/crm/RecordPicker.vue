<script setup lang="ts">
import { X } from 'lucide-vue-next';
import { onBeforeUnmount, ref, useId, watch } from 'vue';

import type { RecordType } from '@/generated/schema';

import LField from '../ui/LField.vue';
import type { RecordHit } from './keys';
import { useCrm } from './useCrm';

// Pick one record over the shell's `search` query (types limit the hits). A combobox: type two
// or more characters, ↑/↓ to move, Enter to pick, Esc to close. The pick shows with a clear button.
const props = withDefaults(
  defineProps<{ label: string; types: readonly RecordType[]; error?: string | null }>(),
  { error: null },
);
const model = defineModel<RecordHit | null>({ default: null });
const { searchRecords } = useCrm();
const id = useId();
const q = ref('');
const hits = ref<RecordHit[]>([]);
const active = ref(-1);
const open = ref(false);
const failed = ref('');
let timer: ReturnType<typeof setTimeout> | undefined;
let ticket = 0;

watch(q, (text) => {
  clearTimeout(timer);
  failed.value = '';
  if (text.trim().length < 2) return void ((hits.value = []), (open.value = false));
  timer = setTimeout(async () => {
    const mine = ++ticket;
    try {
      const found = await searchRecords(text.trim(), props.types);
      if (mine !== ticket) return;
      hits.value = found;
      active.value = found.length ? 0 : -1;
      open.value = true;
    } catch {
      if (mine === ticket) failed.value = 'Search failed. Try again.';
    }
  }, 200);
});
onBeforeUnmount(() => clearTimeout(timer));

function pick(hit: RecordHit | undefined) {
  if (!hit) return;
  model.value = hit;
  q.value = '';
  open.value = false;
}
function move(step: number) {
  if (!hits.value.length) return;
  active.value = (active.value + step + hits.value.length) % hits.value.length;
}
</script>

<template>
  <LField :label="label" :error="error || failed" :for="id">
    <div v-if="model" class="l-row">
      <span class="l-chip">{{ model.title }}</span>
      <button type="button" class="l-link-btn" :aria-label="`Clear ${label}`" @click="model = null">
        <X :size="14" :stroke-width="1.5" />
      </button>
    </div>
    <div v-else class="l-picker">
      <input
        :id="id"
        v-model="q"
        class="l-input"
        role="combobox"
        autocomplete="off"
        :aria-expanded="open"
        :aria-controls="`${id}-list`"
        :aria-activedescendant="open && active >= 0 ? `${id}-${active}` : undefined"
        @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)"
        @keydown.enter.prevent="pick(hits[active])"
        @keydown.esc="open = false"
        @blur="open = false"
      />
      <ul v-if="open" :id="`${id}-list`" class="l-picker-list" role="listbox" :aria-label="label">
        <li v-if="!hits.length" class="l-palette-note">No matches</li>
        <li
          v-for="(hit, i) in hits"
          :id="`${id}-${i}`"
          :key="`${hit.type}:${hit.id}`"
          class="l-palette-row"
          role="option"
          :aria-selected="i === active"
          @mousedown.prevent="pick(hit)"
        >
          <span>{{ hit.title }}</span><span v-if="hit.meta" class="t-meta">{{ hit.meta }}</span>
        </li>
      </ul>
    </div>
  </LField>
</template>
