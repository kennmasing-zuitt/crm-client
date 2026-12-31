<script setup lang="ts">
defineProps<{ text?: string }>();
</script>

<template>
  <p class="l-empty">
    <slot>{{ text }}</slot>
  </p>
</template>
