<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';

import { LButton } from '@/components/ui';

// Previous/next over a cursor connection (the contract pages by cursor, so there is no jump to
// page n): "21–40 of 120" on the left, the two steps on the right.
defineProps<{ summary: string; page: number; pageCount: number; loading?: boolean }>();
const emit = defineEmits<{ previous: []; next: [] }>();
</script>

<template>
  <nav class="l-pager" aria-label="Pagination">
    <span>{{ summary }}</span>
    <div class="l-pager-end">
      <LButton
        variant="ghost"
        size="sm"
        :icon="ChevronLeft"
        aria-label="Previous page"
        :disabled="page <= 1 || loading"
        @click="emit('previous')"
      />
      <LButton
        variant="ghost"
        size="sm"
        :icon="ChevronRight"
        aria-label="Next page"
        :disabled="page >= pageCount || loading"
        @click="emit('next')"
      />
    </div>
  </nav>
</template>
