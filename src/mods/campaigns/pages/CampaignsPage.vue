<script setup lang="ts">
import { Plus } from 'lucide-vue-next';
import { computed } from 'vue';

import {
  LButton,
  LChip,
  LTable,
  PageHeading,
  type Column,
  type HeadingFact,
} from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import { formatDateTime } from '@/lib/format/dates';
import { useCan } from '@/mods/roles/public';

import { fetchCampaigns } from '../campaigns.api';
import { STATUS_LABEL, statusTone } from '../lib/display';

// Campaigns, newest change first: segment, status word + colour, recipients once queued.
const COLUMNS: Column[] = [
  { key: 'name', label: 'Name' },
  { key: 'segment', label: 'Segment', wide: true },
  { key: 'status', label: 'Status' },
  { key: 'recipients', label: 'Recipients', numeric: true },
  { key: 'queued', label: 'Queued', wide: true },
  { key: 'updated', label: 'Updated', wide: true },
];
const can = useCan();
const list = useQuery(fetchCampaigns, () => ({}));
const items = computed(() => list.data.value ?? []);
const rows = computed(() =>
  items.value.map((c) => ({
    id: c.id,
    name: c.name,
    segment: c.segmentName,
    status: c.status,
    recipients: c.recipientCount == null ? '' : c.recipientCount.toLocaleString('en-PH'),
    queued: c.queuedAt ? formatDateTime(c.queuedAt) : '',
    updated: formatDateTime(c.updatedAt),
  })),
);
type Row = (typeof rows.value)[number];
const asRow = (row: unknown) => row as Row;
const facts = computed<HeadingFact[] | undefined>(() => {
  if (!list.data.value) return undefined;
  const queued = items.value.filter((c) => c.status === 'QUEUED').length;
  const n = items.value.length;
  return [
    { value: n, label: n === 1 ? 'campaign' : 'campaigns' },
    { value: queued, label: 'queued' },
    { value: n - queued, label: n - queued === 1 ? 'draft' : 'drafts' },
  ];
});
const empty = computed(() => (list.loading.value && !list.data.value ? 'Loading' : 'No campaigns'));
</script>

<template>
  <div class="l-page">
    <PageHeading title="Campaigns" :facts="facts">
      <template v-if="can('campaigns:write')" #actions>
        <RouterLink v-slot="{ navigate }" to="/campaigns/new" custom>
          <LButton variant="primary" :icon="Plus" @click="navigate">New campaign</LButton>
        </RouterLink>
      </template>
    </PageHeading>
    <p v-if="list.error.value" class="l-err" role="alert">{{ list.error.value.message }}</p>
    <LTable
      :columns="COLUMNS"
      :rows="rows"
      :row-key="(row) => asRow(row).id"
      :row-to="(row) => `/campaigns/${asRow(row).id}`"
      :empty="empty"
      label="Campaigns"
      compact
    >
      <template #cell-status="{ row }">
        <LChip :tone="statusTone(asRow(row).status)">{{ STATUS_LABEL[asRow(row).status] }}</LChip>
      </template>
    </LTable>
  </div>
</template>
