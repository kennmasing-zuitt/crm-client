<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { computed } from 'vue';

import LButton from './LButton.vue';

const props = defineProps<{ page: number; pageCount: number; summary?: string }>();
const emit = defineEmits<{ 'update:page': [page: number] }>();

const pages = computed<(number | null)[]>(() => {
  const { page, pageCount } = props;
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const near = [page - 1, page, page + 1].filter((p) => p > 1 && p < pageCount);
  const out: (number | null)[] = [1];
  if ((near[0] ?? pageCount) > 2) out.push(null);
  out.push(...near);
  if ((near[near.length - 1] ?? 1) < pageCount - 1) out.push(null);
  out.push(pageCount);
  return out;
});
function go(page: number) {
  if (page >= 1 && page <= props.pageCount && page !== props.page) emit('update:page', page);
}
</script>

<template>
  <nav class="l-pager" aria-label="Pagination">
    <span>{{ summary ?? `Page ${page} of ${Math.max(pageCount, 1)}` }}</span>
    <div class="l-pager-end">
      <LButton
        variant="ghost"
        size="sm"
        :icon="ChevronLeft"
        aria-label="Previous page"
        :disabled="page <= 1"
        @click="go(page - 1)"
      />
      <template v-for="(p, i) in pages" :key="i">
        <span v-if="p === null" class="l-pg-gap l-hide-s">…</span>
        <button
          v-else
          class="l-pg"
          :class="{ 'l-hide-s': p !== page }"
          type="button"
          :aria-current="p === page ? 'page' : undefined"
          :aria-label="`Page ${p}`"
          @click="go(p)"
        >
          {{ p }}
        </button>
      </template>
      <LButton
        variant="ghost"
        size="sm"
        :icon="ChevronRight"
        aria-label="Next page"
        :disabled="page >= pageCount"
        @click="go(page + 1)"
      />
    </div>
  </nav>
</template>
