<script setup lang="ts">
withDefaults(defineProps<{ size?: 'md' | 'lg'; label?: string }>(), {
  size: 'md',
  label: 'Loading',
});
</script>

<template>
  <span class="l-spinner" :class="{ 'l-spinner-lg': size === 'lg' }" role="status">
    <span class="l-sr">{{ label }}</span>
  </span>
</template>
