<script setup lang="ts">
import { computed } from 'vue';

import { fmtDayDate, fmtTime } from '../ui/format';

withDefaults(
  defineProps<{
    productName: string;
    title?: string;
    release?: string;
  }>(),
  {
    title: undefined,
    release: undefined,
  },
);
const now = new Date();
const stamp = computed(() => `${fmtDayDate(now)} · ${fmtTime(now)} PHT`);
</script>

<template>
  <div class="l-auth">
    <aside class="l-auth-id">
      <span class="l-mark l-mark-lg" aria-hidden="true">{{ productName.charAt(0) }}</span>
      <p class="l-auth-word">{{ productName }}</p>
      <p class="l-auth-desc"><b>Customer relationship management</b></p>
      <p class="l-auth-foot">
        <span v-if="release">Release {{ release }}</span
        ><span>{{ stamp }}</span>
      </p>
    </aside>
    <main class="l-auth-step">
      <div class="l-auth-card">
        <h1 v-if="title">{{ title }}</h1>
        <div class="l-auth-body"><slot /></div>
      </div>
    </main>
  </div>
</template>
