<script setup lang="ts">
import { PRODUCT_NAME } from '@/lib/config/brand';

// Sign-in frame: one 400 px panel centred on the page, nothing else on screen.
defineProps<{ title: string }>();
</script>

<template>
  <main class="l-auth">
    <section class="l-auth-panel" :aria-label="title">
      <p class="l-auth-product">{{ PRODUCT_NAME }}</p>
      <h1>{{ title }}</h1>
      <slot />
    </section>
  </main>
</template>
