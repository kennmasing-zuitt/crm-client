<script setup lang="ts">
import { LButton, PageHeading } from '@/components/ui';
</script>

<template>
  <div class="l-page">
    <PageHeading title="No access" />
    <div class="l-stack">
      <p>Your account does not have permission to open this page.</p>
      <div>
        <RouterLink v-slot="{ navigate }" to="/" custom>
          <LButton @click="navigate">Go to start page</LButton>
        </RouterLink>
      </div>
    </div>
  </div>
</template>
