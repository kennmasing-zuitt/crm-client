<script setup lang="ts">
// An 8 px status dot. It carries its meaning as an accessible name and a tooltip, never colour alone.
defineProps<{ tone: 'success' | 'waiting' | 'danger' | 'closed'; label: string }>();
</script>

<template>
  <span class="l-dot" :class="`l-dot-${tone}`" role="img" :aria-label="label" :title="label" />
</template>
