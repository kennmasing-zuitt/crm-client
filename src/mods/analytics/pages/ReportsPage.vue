<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import {
  LFilterBar,
  LSegmented,
  LSelect,
  LSpinner,
  LTable,
  PageHeading,
  type Column,
} from '@/components/ui';
import type { TrendPeriod } from '@/generated/gql/graphql';
import { useQuery } from '@/lib/async/useQuery';
import { manilaDateKey } from '@/lib/format/dates';

import { fetchTrends } from '../analytics.api';
import DeltaChip from '../components/DeltaChip.vue';
import { dayLabel, periodLabel, periodOptions, periodStart } from '../lib/periods';
import { trendRows, type TrendRowView } from '../lib/trends';

// Reports (DECISIONS 20, formerly Trends): the seven trends: this period against the equal period before it (Manila boundaries), each
// change as a word plus a colour. Period and date live in the route query.
const PERIODS = [
  { value: 'WEEK', label: 'Week' },
  { value: 'MONTH', label: 'Month' },
  { value: 'QUARTER', label: 'Quarter' },
];
const route = useRoute();
const router = useRouter();
const today = manilaDateKey();
const one = (v: unknown) => (typeof v === 'string' ? v : undefined);

const kind = computed<TrendPeriod>(
  () =>
    (['WEEK', 'MONTH', 'QUARTER'] as const).find((p) => p === one(route.query.period)) ?? 'MONTH',
);
const on = computed(() => {
  const asked = one(route.query.on);
  return periodStart(kind.value, asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : today);
});
const set = (patch: Record<string, string>) =>
  void router.replace({ query: { ...route.query, ...patch } });
const period = computed({
  get: () => kind.value,
  set: (next: string) => set({ period: next, on: periodStart(next as TrendPeriod, on.value) }),
});
const chosen = computed({ get: () => on.value, set: (next: string) => set({ on: next }) });
const options = computed(() => periodOptions(kind.value, today).slice(1));

const query = useQuery(fetchTrends, () => ({ period: kind.value, on: on.value }));
const data = computed(() => query.data.value);
const rows = computed(() => (data.value ? trendRows(data.value) : []));
const thisLabel = computed(() =>
  data.value ? periodLabel(data.value.period, data.value.start) : '',
);
const prevLabel = computed(() =>
  data.value ? periodLabel(data.value.period, data.value.previousStart) : '',
);
const facts = computed(() => {
  const t = data.value;
  if (!t) return undefined;
  return [
    { value: thisLabel.value },
    { value: `${dayLabel(t.start)} – ${dayLabel(t.end)}` },
    { lead: 'vs', value: prevLabel.value },
  ];
});
const columns = computed<Column[]>(() => [
  { key: 'label', label: 'Metric' },
  { key: 'current', label: thisLabel.value || 'Current', numeric: true },
  { key: 'previous', label: prevLabel.value || 'Previous', numeric: true, wide: true },
  { key: 'deltaPct', label: 'Change' },
]);
const row = (r: unknown) => r as TrendRowView;
</script>

<template>
  <div class="l-page">
    <PageHeading title="Reports" :facts="facts" />
    <LFilterBar label="Report filters">
      <LSegmented v-model="period" :options="PERIODS" label="Period length" />
      <LSelect v-model="chosen" :options="options" aria-label="Period" size="sm" />
    </LFilterBar>
    <p v-if="query.error.value" class="l-err" role="alert">{{ query.error.value.message }}</p>
    <LSpinner v-else-if="!data" size="lg" label="Loading reports" />
    <LTable
      v-if="data"
      :columns="columns"
      :rows="rows"
      :row-key="(r) => r.key"
      empty="No trends"
      label="Reports"
      compact
      :aria-busy="query.loading.value || undefined"
    >
      <template #cell-previous="{ row: r }">
        <span class="l-muted">{{ row(r).previous }}</span>
      </template>
      <template #cell-deltaPct="{ row: r }">
        <DeltaChip :pct="row(r).deltaPct" :direction="row(r).direction" :same="row(r).same" />
      </template>
    </LTable>
  </div>
</template>
