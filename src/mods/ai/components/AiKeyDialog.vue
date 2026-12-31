<script setup lang="ts">
import { LButton, LDialog } from '@/components/ui';

// The visitor's own AI key (account menu). Slice 0 stub: c-insights adds the provider, key and
// model fields over POST /ai/key (never a GraphQL variable, SYNTHESIS graft 1).
defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <LDialog :open="open" title="AI key" @close="emit('close')">
    <template #footer>
      <LButton @click="emit('close')">Close</LButton>
    </template>
  </LDialog>
</template>
