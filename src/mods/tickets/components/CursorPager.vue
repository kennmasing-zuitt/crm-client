<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';

import { LButton } from '@/components/ui';

// Previous / next over the server's cursor pages (no page numbers: a cursor cannot jump).
defineProps<{ page: number; hasNext: boolean; summary: string }>();
const emit = defineEmits<{ previous: []; next: [] }>();
</script>

<template>
  <nav v-if="page > 1 || hasNext" class="l-pager" aria-label="Pagination">
    <span>{{ summary }}</span>
    <div class="l-pager-end">
      <LButton
        variant="ghost"
        size="sm"
        :icon="ChevronLeft"
        aria-label="Previous page"
        :disabled="page <= 1"
        @click="emit('previous')"
      />
      <LButton
        variant="ghost"
        size="sm"
        :icon="ChevronRight"
        aria-label="Next page"
        :disabled="!hasNext"
        @click="emit('next')"
      />
    </div>
  </nav>
</template>
