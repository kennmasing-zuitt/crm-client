<script setup lang="ts">
import { computed } from 'vue';

import { weightBar, weightBarLabel } from './weight';

// The deal weight bar (DECISIONS 17-18): a 6 px outlined track in rule-strong whose length is the
// value's share of the largest (`max`), inked at the stage weight (`weightPct`). `format` writes
// the figures in the accessible name (e.g. whole pesos on board cards). The fill starts on the
// track's left edge and, at 100 %, covers both edges.
const props = withDefaults(
  defineProps<{ value: number; max: number; weightPct: number; format?: (n: number) => string }>(),
  { format: undefined },
);
const shape = computed(() => weightBar(props.value, props.max, props.weightPct));
const label = computed(() => weightBarLabel(props.value, props.max, props.weightPct, props.format));
</script>

<template>
  <div class="l-weight" role="img" :aria-label="label">
    <div class="l-weight-track" :style="{ width: `${shape.lengthPct}%` }">
      <div
        class="l-weight-fill"
        :style="{ width: `calc(${shape.inkPct}% + ${shape.inkPct / 50}px)` }"
      />
    </div>
  </div>
</template>
