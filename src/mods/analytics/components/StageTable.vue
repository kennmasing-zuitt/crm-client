<script setup lang="ts">
import { computed } from 'vue';

import { LTable, WeightBar, type Column } from '@/components/ui';

import type { ForecastData } from '../analytics.api';
import { count, pesos } from '../lib/figures';
import { compareName, stageRows, stageScale, type StageRow } from '../lib/forecastRows';
import DeltaChip from './DeltaChip.vue';

// By stage (open stages): weight, deals, total, weighted, the previous period's weighted and the
// change; the bar is the kit WeightBar, total on the table's scale inked at the stage weight.
const props = defineProps<{ current: ForecastData; previous: ForecastData }>();
const compare = computed(() => compareName(props.previous));
const rows = computed(() => stageRows(props.current, props.previous));
const max = computed(() => stageScale(rows.value));
const columns = computed<Column[]>(() => [
  { key: 'label', label: 'Stage' },
  { key: 'probability', label: 'Weight', numeric: true, wide: true },
  { key: 'count', label: 'Deals', numeric: true, wide: true },
  { key: 'total', label: 'Total', numeric: true, wide: true },
  { key: 'weighted', label: 'Weighted', numeric: true },
  { key: 'previousWeighted', label: `Weighted, ${compare.value}`, numeric: true, wide: true },
  { key: 'changePct', label: 'Change', wide: true },
  { key: 'bar', label: 'Inked at weight' },
]);
const money = (n: number | null) => (n === null ? '–' : pesos(n));
const row = (r: unknown) => r as StageRow;
</script>

<template>
  <section class="l-section" aria-labelledby="by-stage">
    <h2 id="by-stage" class="t-section">
      By stage <span class="l-count">{{ current.byStage.length }}</span>
    </h2>
    <LTable
      :columns="columns"
      :rows="rows"
      :row-key="(r) => r.key"
      empty="No open deals"
      label="By stage"
      compact
    >
      <template #cell-probability="{ row: r }">
        <span class="l-muted">{{
          row(r).probability === null ? '' : `${row(r).probability}%`
        }}</span>
      </template>
      <template #cell-count="{ row: r }">{{ count(row(r).count) }}</template>
      <template #cell-total="{ row: r }">{{ money(row(r).total) }}</template>
      <template #cell-weighted="{ row: r }">{{ money(row(r).weighted) }}</template>
      <template #cell-previousWeighted="{ row: r }">
        <span class="l-muted">{{ money(row(r).previousWeighted) }}</span>
      </template>
      <template #cell-changePct="{ row: r }">
        <DeltaChip :pct="row(r).changePct" :same="row(r).weighted === row(r).previousWeighted" />
      </template>
      <template #cell-bar="{ row: r }">
        <WeightBar
          v-if="!row(r).isTotal"
          :value="row(r).total"
          :max="max"
          :weight-pct="row(r).probability ?? 0"
          :format="pesos"
        />
      </template>
    </LTable>
  </section>
</template>
