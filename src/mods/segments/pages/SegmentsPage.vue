<script setup lang="ts">
import { Plus } from 'lucide-vue-next';
import { computed } from 'vue';

import { LButton, LTable, PageHeading, type Column } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import { formatDateTime } from '@/lib/format/dates';
import { useCan } from '@/mods/roles/public';

import { ruleSize } from '../lib/rule';
import { fetchSegments } from '../segments.api';

// Segments list, by name: contacts at the last evaluation, rule size, owner, last change.
const COLUMNS: Column[] = [
  { key: 'name', label: 'Name' },
  { key: 'count', label: 'Contacts', numeric: true },
  { key: 'rule', label: 'Rule', wide: true },
  { key: 'owner', label: 'Owner', wide: true },
  { key: 'updated', label: 'Updated', wide: true },
];
const can = useCan();
const list = useQuery(fetchSegments, () => ({}));
const rows = computed(() =>
  (list.data.value ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    count:
      s.lastCount === null || s.lastCount === undefined ? '' : s.lastCount.toLocaleString('en-PH'),
    rule: ruleSize(s.rule),
    owner: s.owner.name,
    updated: formatDateTime(s.updatedAt),
  })),
);
type Row = (typeof rows.value)[number];
const asRow = (row: unknown) => row as Row;
const facts = computed(() => {
  const n = list.data.value?.length;
  return n === undefined ? undefined : [{ value: n, label: n === 1 ? 'segment' : 'segments' }];
});
const empty = computed(() => (list.loading.value && !list.data.value ? 'Loading' : 'No segments'));
</script>

<template>
  <div class="l-page">
    <PageHeading title="Segments" :facts="facts">
      <template v-if="can('segments:write')" #actions>
        <RouterLink v-slot="{ navigate }" to="/segments/new" custom>
          <LButton variant="primary" :icon="Plus" @click="navigate">New segment</LButton>
        </RouterLink>
      </template>
    </PageHeading>
    <p v-if="list.error.value" class="l-err" role="alert">{{ list.error.value.message }}</p>
    <LTable
      :columns="COLUMNS"
      :rows="rows"
      :row-key="(row) => asRow(row).id"
      :row-to="(row) => `/segments/${asRow(row).id}`"
      :empty="empty"
      label="Segments"
      compact
    />
  </div>
</template>
