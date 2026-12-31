<script setup lang="ts">
import { LButton } from '@/components/ui';
</script>

<template>
  <div class="l-page">
    <header class="l-page-head">
      <h1>Page not found</h1>
    </header>
    <RouterLink v-slot="{ navigate }" to="/" custom>
      <LButton variant="secondary" @click="navigate">Go to start page</LButton>
    </RouterLink>
  </div>
</template>
