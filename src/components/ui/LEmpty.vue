<script setup lang="ts">
withDefaults(defineProps<{ text?: string }>(), { text: undefined });
</script>

<template>
  <p class="l-empty">
    <slot>{{ text }}</slot>
  </p>
</template>
