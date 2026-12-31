<script setup lang="ts">
import { X } from 'lucide-vue-next';

// Under the heading: optional leading controls, the set filters as "Field: value" chips with a
// remove button, then the result count and any view switch at the right.
withDefaults(
  defineProps<{ chips?: { key: string; label: string }[]; count?: string; label?: string }>(),
  { chips: () => [], count: undefined, label: 'Filters' },
);
const emit = defineEmits<{ remove: [key: string] }>();
</script>

<template>
  <div class="l-filterbar" role="group" :aria-label="label">
    <slot />
    <span v-for="chip in chips" :key="chip.key" class="l-filter-chip is-active">
      {{ chip.label }}
      <button type="button" :aria-label="`Remove ${chip.label}`" @click="emit('remove', chip.key)">
        <X :size="14" :stroke-width="1.5" />
      </button>
    </span>
    <div class="l-filterbar-end">
      <span v-if="count" class="l-filterbar-count">{{ count }}</span>
      <slot name="end" />
    </div>
  </div>
</template>
