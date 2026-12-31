<script setup lang="ts">
defineProps<{ title: string }>();
</script>

<template>
  <div class="l-page">
    <header class="l-page-head">
      <h1>{{ title }}</h1>
    </header>
  </div>
</template>
