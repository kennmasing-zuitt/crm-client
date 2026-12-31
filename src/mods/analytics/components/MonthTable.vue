<script setup lang="ts">
import { computed } from 'vue';

import { LTable, type Column } from '@/components/ui';

import type { ForecastData } from '../analytics.api';
import { pesos } from '../lib/figures';
import { compareName, monthRows, monthScale, type MonthRow } from '../lib/forecastRows';
import DeltaChip from './DeltaChip.vue';
import ForecastBar from './ForecastBar.vue';

// By month: weighted open, won, expected (won + weighted), the previous period's won in the
// matching month, the change, and the graft-1 bar. The total row closes the period.
const props = defineProps<{ current: ForecastData; previous: ForecastData }>();
const compare = computed(() => compareName(props.previous));
const rows = computed(() => monthRows(props.current, props.previous));
const max = computed(() => monthScale(rows.value));
const columns = computed<Column[]>(() => [
  { key: 'label', label: 'Month' },
  { key: 'weighted', label: 'Weighted open', numeric: true, wide: true },
  { key: 'won', label: 'Won', numeric: true },
  { key: 'expected', label: 'Expected', numeric: true, wide: true },
  { key: 'previousWon', label: `Won, ${compare.value}`, numeric: true, wide: true },
  { key: 'changePct', label: 'Change', wide: true },
  { key: 'bar', label: 'Won of expected' },
]);
const money = (n: number | null) => (n === null ? '–' : pesos(n));
const row = (r: unknown) => r as MonthRow;
</script>

<template>
  <section class="l-section" aria-labelledby="by-month">
    <h2 id="by-month" class="t-section">
      By month <span class="l-count">{{ current.byMonth.length }}</span>
    </h2>
    <LTable
      :columns="columns"
      :rows="rows"
      :row-key="(r) => r.key"
      empty="No months"
      label="By month"
      compact
    >
      <template #cell-weighted="{ row: r }">{{ money(row(r).weighted) }}</template>
      <template #cell-won="{ row: r }">{{ money(row(r).won) }}</template>
      <template #cell-expected="{ row: r }">{{ money(row(r).expected) }}</template>
      <template #cell-previousWon="{ row: r }">
        <span class="l-muted">{{ money(row(r).previousWon) }}</span>
      </template>
      <template #cell-changePct="{ row: r }">
        <DeltaChip :pct="row(r).changePct" :same="row(r).won === row(r).previousWon" />
      </template>
      <template #cell-bar="{ row: r }">
        <ForecastBar
          v-if="!row(r).isTotal"
          :expected="row(r).expected"
          :won="row(r).won"
          :previous="row(r).previousWon"
          :max="max"
          :compare="compare"
          :format="pesos"
        />
      </template>
    </LTable>
  </section>
</template>
