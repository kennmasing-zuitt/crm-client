<script setup lang="ts">
// A timeline type tag (DECISIONS 17): the kind in 11 px uppercase inside a 64 px tag, outlined
// when scheduled and filled when done. The state is also given in words to screen readers.
withDefaults(defineProps<{ label: string; variant?: 'scheduled' | 'done' }>(), {
  variant: 'done',
});
</script>

<template>
  <span class="l-tag" :class="variant === 'scheduled' ? 'is-scheduled' : 'is-done'"
    >{{ label
    }}<span class="l-sr">, {{ variant === 'scheduled' ? 'scheduled' : 'done' }}</span></span
  >
</template>
