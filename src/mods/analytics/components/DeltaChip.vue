<script setup lang="ts">
import { computed } from 'vue';

import { LChip } from '@/components/ui';

import { deltaOf, type Direction } from '../lib/delta';

// A change as a word plus a colour: "Up 12.4%" green, "Down 5.6%" red, "No change" grey.
const props = withDefaults(
  defineProps<{ pct: number | null; direction?: Direction; same?: boolean }>(),
  { direction: 'up-good', same: false },
);
const delta = computed(() => deltaOf(props.pct, props.direction, props.same));
</script>

<template>
  <LChip :tone="delta.tone">{{ delta.text }}</LChip>
</template>
