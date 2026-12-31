<script setup lang="ts">
import { X } from 'lucide-vue-next';
import { computed } from 'vue';

import { useToast } from './toast';

const { toasts, dismiss } = useToast();
// One at a time: the newest message replaces the one on screen.
const current = computed(() => toasts.value[toasts.value.length - 1]);
</script>

<template>
  <div class="l-toaster" aria-live="polite">
    <div
      v-if="current"
      :key="current.id"
      class="l-toast"
      :class="`l-toast-${current.tone}`"
      :role="current.tone === 'error' ? 'alert' : 'status'"
    >
      <span>{{ current.text }}</span>
      <button type="button" aria-label="Dismiss" @click="dismiss(current.id)">
        <X :size="14" :stroke-width="1.5" />
      </button>
    </div>
  </div>
</template>
