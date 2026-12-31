<script setup lang="ts">
import { LButton, PageHeading } from '@/components/ui';
</script>

<template>
  <div class="l-page">
    <PageHeading title="Page not found" />
    <div>
      <RouterLink v-slot="{ navigate }" to="/" custom>
        <LButton @click="navigate">Go to start page</LButton>
      </RouterLink>
    </div>
  </div>
</template>
