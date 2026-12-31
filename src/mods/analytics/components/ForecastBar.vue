<script setup lang="ts">
import { computed } from 'vue';

import { forecastBar, forecastBarLabel } from '../lib/forecastBar';

// The forecast bar (WINNER graft 1, a3): the outlined track is the month's expected total (won +
// weighted open) on the table's shared scale, the solid part inside it is what is already won,
// and the tick is the previous period's won on the same scale. Kit classes only (marks.css).
const props = withDefaults(
  defineProps<{
    expected: number;
    won: number;
    previous?: number | null;
    max: number;
    compare: string;
    format: (n: number) => string;
  }>(),
  { previous: null },
);
const shape = computed(() => forecastBar(props.expected, props.won, props.previous, props.max));
const label = computed(() =>
  forecastBarLabel(props.expected, props.won, props.previous, props.compare, props.format),
);
</script>

<template>
  <div class="l-weight" role="img" :aria-label="label">
    <div class="l-weight-track" :style="{ width: `${shape.lengthPct}%` }">
      <div
        class="l-weight-fill"
        :style="{ width: `calc(${shape.inkPct}% + ${shape.inkPct / 50}px)` }"
      />
    </div>
    <span
      v-if="shape.tickPct !== null"
      class="l-weight-tick"
      data-tick
      :style="{ left: `${shape.tickPct}%` }"
    />
  </div>
</template>
