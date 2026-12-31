<script setup lang="ts">
withDefaults(
  defineProps<{
    tone?: 'neutral' | 'blue' | 'green' | 'red' | 'amber' | 'outline';
    marker?: boolean;
  }>(),
  { tone: 'neutral', marker: true },
);
</script>

<template>
  <span class="l-badge" :class="[`l-badge-${tone}`, { 'no-marker': !marker }]"><slot /></span>
</template>
