<script setup lang="ts">
import { X } from 'lucide-vue-next';
import { ref, useId } from 'vue';

import { useFocusTrap } from './focusTrap';
import LButton from './LButton.vue';

const props = defineProps<{ open: boolean; title: string }>();
const emit = defineEmits<{ close: [] }>();
const panel = ref<HTMLElement | null>(null);
const titleId = useId();
useFocusTrap(
  panel,
  () => props.open,
  () => emit('close'),
);
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="l-scrim l-scrim-modal" @mousedown.self="emit('close')">
      <div
        ref="panel"
        class="l-modal"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
      >
        <header class="l-modal-head">
          <h2 :id="titleId">{{ title }}</h2>
          <LButton variant="ghost" :icon="X" aria-label="Close" @click="emit('close')" />
        </header>
        <div class="l-modal-body"><slot /></div>
        <footer v-if="$slots.footer" class="l-modal-foot"><slot name="footer" /></footer>
      </div>
    </div>
  </Teleport>
</template>
