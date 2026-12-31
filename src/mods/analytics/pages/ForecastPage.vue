<script setup lang="ts">
import { computed } from 'vue';

import { LFilterBar, LSegmented, LSelect, LSpinner, PageHeading } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';

import { fetchForecastPair } from '../analytics.api';
import MonthTable from '../components/MonthTable.vue';
import StageTable from '../components/StageTable.vue';
import { pesosWhole } from '../lib/figures';
import { dayLabel, periodLabel } from '../lib/periods';
import { useForecastControls } from '../lib/useForecastControls';

// a1 forecast.html with WINNER graft 1: heading + facts, the period / scope filter bar, then By
// month (won inside the outlined expected, tick = previous period) and By stage.
const PERIODS = [
  { value: 'MONTH', label: 'Month' },
  { value: 'QUARTER', label: 'Quarter' },
];
const controls = useForecastControls();
const { period, on, scope, options, scopeOptions } = controls;
const query = useQuery(fetchForecastPair, controls.args);
const data = computed(() => query.data.value);

const facts = computed(() => {
  const f = data.value?.current;
  if (!f) return undefined;
  return [
    { value: periodLabel(f.period, f.start) },
    { value: pesosWhole(f.won), label: 'won' },
    { value: pesosWhole(f.weighted), label: 'weighted open' },
    { value: pesosWhole(f.won + f.weighted), label: `expected by ${dayLabel(f.end)}` },
  ];
});
const compareLabel = computed(() => {
  const p = data.value?.previous;
  return p ? `Compared with ${periodLabel(p.period, p.start)}` : undefined;
});
</script>

<template>
  <div class="l-page">
    <PageHeading title="Forecast" :facts="facts" />
    <LFilterBar label="Forecast filters" :count="compareLabel">
      <LSegmented v-model="period" :options="PERIODS" label="Period length" />
      <LSelect v-model="on" :options="options" aria-label="Period" size="sm" />
      <template #end>
        <LSegmented
          v-if="scopeOptions.length > 1"
          v-model="scope"
          :options="scopeOptions"
          label="Scope"
        />
      </template>
    </LFilterBar>
    <p v-if="query.error.value" class="l-err" role="alert">{{ query.error.value.message }}</p>
    <LSpinner v-else-if="!data" size="lg" label="Loading forecast" />
    <div v-if="data" :aria-busy="query.loading.value || undefined">
      <MonthTable :current="data.current" :previous="data.previous" />
      <StageTable :current="data.current" :previous="data.previous" />
    </div>
  </div>
</template>
