<script setup lang="ts">
import { LButton } from '@/components/ui';
</script>

<template>
  <div class="l-page">
    <header class="l-page-head">
      <h1>No access</h1>
    </header>
    <div class="l-stack">
      <p>Your account does not have permission to open this page.</p>
      <div>
        <RouterLink v-slot="{ navigate }" to="/account" custom>
          <LButton variant="secondary" @click="navigate">Go to account</LButton>
        </RouterLink>
      </div>
    </div>
  </div>
</template>
