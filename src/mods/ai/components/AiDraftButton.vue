<script setup lang="ts">
import { LButton } from '@/components/ui';
import type { RecordRefLike } from '@/lib/registry/types';

// Used by the ticket reply box (c-service) to draft a reply with the visitor's key. Slice 0
// stub: no key can be set yet, so it reads "AI unavailable" (DESIGN.md Voice).
defineProps<{ record: RecordRefLike }>();
</script>

<template>
  <LButton variant="ghost" disabled>AI unavailable</LButton>
</template>
