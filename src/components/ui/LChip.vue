<script setup lang="ts">
// A status always pairs its colour with a word: the word is the slot, the colour is the tone.
withDefaults(
  defineProps<{ tone?: 'neutral' | 'success' | 'waiting' | 'danger' | 'closed'; dot?: boolean }>(),
  { tone: 'neutral' },
);
</script>

<template>
  <span class="l-chip" :class="tone !== 'neutral' && `l-chip-${tone}`">
    <span
      v-if="dot"
      class="l-dot"
      :class="tone !== 'neutral' && `l-dot-${tone}`"
      aria-hidden="true"
    />
    <slot />
  </span>
</template>
