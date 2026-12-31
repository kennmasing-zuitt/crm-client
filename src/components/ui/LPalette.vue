<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue';

import { useFocusTrap } from './focusTrap';
import { flatRows, type PaletteGroup, type PaletteRow } from './palette';

// Command palette (640 px at 15 vh): one borderless input over grouped 36 px rows. ↑/↓ move,
// Enter opens, Esc closes and returns focus. The palette is the one place keyboard shortcuts
// are shown (DECISIONS 17, a4 graft); controls elsewhere never carry key caps.
const props = withDefaults(
  defineProps<{
    open: boolean;
    groups: readonly PaletteGroup[];
    status?: 'idle' | 'loading' | 'done' | 'failed';
    label?: string;
  }>(),
  { status: 'idle', label: 'Search' },
);
const query = defineModel<string>('query', { default: '' });
const emit = defineEmits<{ close: []; pick: [row: PaletteRow] }>();
const panel = ref<HTMLElement | null>(null);
const input = ref<HTMLInputElement | null>(null);
const id = useId();
const active = ref(0);
const rows = computed(() => flatRows(props.groups));
const indexOf = (row: PaletteRow) => rows.value.indexOf(row);

useFocusTrap(
  panel,
  () => props.open,
  () => emit('close'),
);
watch(rows, () => (active.value = 0));
watch(
  () => props.open,
  async (open) => {
    if (!open) return;
    active.value = 0;
    await nextTick();
    input.value?.focus();
  },
  { immediate: true },
);

function move(step: number) {
  const n = rows.value.length;
  if (n) active.value = (active.value + step + n) % n;
}
function pick(row: PaletteRow | undefined) {
  if (row) emit('pick', row);
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="l-scrim l-scrim-palette" @mousedown.self="emit('close')">
      <div ref="panel" class="l-palette" role="dialog" aria-modal="true" :aria-label="label">
        <input
          ref="input"
          v-model="query"
          class="l-palette-input"
          role="combobox"
          :aria-label="label"
          autocomplete="off"
          :maxlength="60"
          aria-expanded="true"
          :aria-controls="`${id}-list`"
          :aria-activedescendant="rows.length ? `${id}-${active}` : undefined"
          @keydown.down.prevent="move(1)"
          @keydown.up.prevent="move(-1)"
          @keydown.enter.prevent="pick(rows[active])"
        />
        <div :id="`${id}-list`" class="l-palette-list" role="listbox" aria-label="Results">
          <p v-if="status === 'failed'" class="l-palette-note" role="alert">
            Search failed. Try again.
          </p>
          <p v-else-if="status === 'done' && !rows.length" class="l-palette-note">No matches</p>
          <div v-for="group in groups" :key="group.label" role="group" :aria-label="group.label">
            <p class="l-palette-group" aria-hidden="true">{{ group.label }}</p>
            <div
              v-for="row in group.rows"
              :id="`${id}-${indexOf(row)}`"
              :key="row.id"
              class="l-palette-row"
              role="option"
              :aria-selected="indexOf(row) === active"
              @mousemove="active = indexOf(row)"
              @click="pick(row)"
            >
              <span>{{ row.label }}</span><span v-if="row.meta" class="t-meta">{{ row.meta }}</span>
            </div>
          </div>
        </div>
        <p class="l-palette-keys" aria-hidden="true">
          <span><kbd class="l-keycap">↑</kbd><kbd class="l-keycap">↓</kbd>Move</span>
          <span><kbd class="l-keycap">↵</kbd>Open</span>
          <span><kbd class="l-keycap">Esc</kbd>Close</span>
          <span><kbd class="l-keycap">/</kbd><kbd class="l-keycap">⌘K</kbd>Search</span>
          <span
            ><kbd class="l-keycap">J</kbd><kbd class="l-keycap">K</kbd>Next, previous record</span
          >
        </p>
      </div>
    </div>
  </Teleport>
</template>
