<script setup lang="ts">
import { ChevronDown, ChevronUp, X } from 'lucide-vue-next';
import { onBeforeUnmount, onMounted, ref, useId } from 'vue';

import { typingIn } from '@/lib/dom/typing';

import { useFocusTrap } from './focusTrap';
import LButton from './LButton.vue';

/** Where the open record sits in the list behind the drawer: index is 0-based. */
export interface DrawerPosition {
  index: number;
  total: number;
  label: string;
}

// 480 px drawer from the right. With `position` the header reads "3 of 12 in Proposal" with
// previous/next buttons, and J (next) / K (previous) step while it is open and focus is in it,
// never while typing in a field (DECISIONS 17, a5 graft). At either end the button is
// aria-disabled, not disabled, so focus stays on it and the keys keep working.
const props = withDefaults(
  defineProps<{ open: boolean; title: string; position?: DrawerPosition | null }>(),
  { position: null },
);
const emit = defineEmits<{ close: []; prev: []; next: [] }>();
const panel = ref<HTMLElement | null>(null);
const titleId = useId();
useFocusTrap(
  panel,
  () => props.open,
  () => emit('close'),
);

const hasPrev = () => !!props.position && props.position.index > 0;
const hasNext = () => !!props.position && props.position.index < props.position.total - 1;

function onKey(event: KeyboardEvent) {
  if (!props.open || !props.position || event.defaultPrevented) return;
  if (event.metaKey || event.ctrlKey || event.altKey || typingIn(event.target)) return;
  if (!(event.target instanceof Node) || !panel.value?.contains(event.target)) return;
  const key = event.key.toLowerCase();
  if (key === 'j' && hasNext()) emit('next');
  else if (key === 'k' && hasPrev()) emit('prev');
  else return;
  event.preventDefault();
}
onMounted(() => document.addEventListener('keydown', onKey));
onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="l-scrim" @mousedown.self="emit('close')">
      <aside
        ref="panel"
        class="l-drawer"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
      >
        <header class="l-drawer-head" :class="{ 'has-step': position }">
          <h2 :id="titleId">{{ title }}</h2>
          <div v-if="position" class="l-drawer-step">
            <span aria-live="polite"
              ><span class="l-fig">{{ position.index + 1 }}</span> of
              <span class="l-fig">{{ position.total }}</span> in {{ position.label }}</span
            >
            <LButton
              variant="ghost"
              :icon="ChevronUp"
              aria-label="Previous"
              aria-keyshortcuts="K"
              :aria-disabled="!hasPrev()"
              @click="hasPrev() && emit('prev')"
            />
            <LButton
              variant="ghost"
              :icon="ChevronDown"
              aria-label="Next"
              aria-keyshortcuts="J"
              :aria-disabled="!hasNext()"
              @click="hasNext() && emit('next')"
            />
          </div>
          <LButton variant="ghost" :icon="X" aria-label="Close" @click="emit('close')" />
        </header>
        <div class="l-drawer-body"><slot /></div>
        <footer v-if="$slots.footer" class="l-drawer-foot"><slot name="footer" /></footer>
      </aside>
    </div>
  </Teleport>
</template>
