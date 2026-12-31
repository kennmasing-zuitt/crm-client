<script setup lang="ts">
import { computed } from 'vue';

import { LTable, type Column } from '@/components/ui';
import { formatDate } from '@/lib/format/dates';

import type { Company } from '../companies.api';
import { INDUSTRY_LABEL, SIZE_LABEL } from '../lib/display';
import { placeOf } from '../lib/format';

// The companies table: compact 32 px rows (WINNER: data tables default compact); the row opens
// the record.
const props = defineProps<{ companies: readonly Company[]; loading: boolean }>();
const COLUMNS: Column[] = [
  { key: 'name', label: 'Name' },
  { key: 'domain', label: 'Domain', wide: true },
  { key: 'industry', label: 'Industry' },
  { key: 'size', label: 'Employees', wide: true },
  { key: 'place', label: 'City', wide: true },
  { key: 'owner', label: 'Owner', wide: true },
  { key: 'lastActivity', label: 'Last activity', wide: true },
];
interface Row {
  id: string;
  name: string;
  domain: string;
  industry: string;
  size: string;
  place: string;
  owner: string;
  lastActivity: string;
}
const rows = computed<Row[]>(() =>
  props.companies.map((c) => ({
    id: c.id,
    name: c.name,
    domain: c.domain ?? '',
    industry: c.industry ? INDUSTRY_LABEL[c.industry] : '',
    size: c.size ? SIZE_LABEL[c.size] : '',
    place: placeOf(c.city, c.province),
    owner: c.owner.name,
    lastActivity: c.lastActivityAt ? formatDate(c.lastActivityAt) : 'None',
  })),
);
const asRow = (row: unknown) => row as Row;
</script>

<template>
  <LTable
    :columns="COLUMNS"
    :rows="rows"
    :row-key="(row) => asRow(row).id"
    :row-to="(row) => `/companies/${asRow(row).id}`"
    :empty="loading ? 'Loading' : 'No companies'"
    label="Companies"
    compact
  >
    <template #cell-lastActivity="{ row }">
      <span :class="{ 'l-muted': asRow(row).lastActivity === 'None' }">
        {{ asRow(row).lastActivity }}
      </span>
    </template>
  </LTable>
</template>
