<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';

// A button that opens a menu below it. ↑/↓ move between items, Esc closes and returns focus,
// a click outside or on an item closes it.
const props = withDefaults(
  defineProps<{ label: string; align?: 'start' | 'end'; triggerClass?: string }>(),
  { align: 'end', triggerClass: 'l-btn l-btn-ghost' },
);
const open = ref(false);
const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const menuId = useId();

const items = () =>
  Array.from(root.value?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
function move(step: number) {
  const list = items();
  const at = list.indexOf(document.activeElement as HTMLElement);
  list[(at + step + list.length) % list.length]?.focus();
}
function close(refocus = false) {
  open.value = false;
  if (refocus) trigger.value?.focus();
}
function onDocument(event: MouseEvent) {
  if (!root.value?.contains(event.target as Node)) close();
}
watch(open, async (isOpen) => {
  if (!isOpen) return document.removeEventListener('mousedown', onDocument);
  document.addEventListener('mousedown', onDocument);
  await nextTick();
  items()[0]?.focus();
});
onBeforeUnmount(() => document.removeEventListener('mousedown', onDocument));
defineExpose({ close });
</script>

<template>
  <div ref="root" class="l-menu-root" @keydown.esc.stop="close(true)">
    <button
      ref="trigger"
      type="button"
      :class="props.triggerClass"
      :aria-label="props.label"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="open ? menuId : undefined"
      @click="open = !open"
    >
      <slot name="trigger" />
    </button>
    <div
      v-if="open"
      :id="menuId"
      class="l-menu"
      :class="`l-menu-${align}`"
      role="menu"
      :aria-label="props.label"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
      @click="close()"
    >
      <slot />
    </div>
  </div>
</template>
