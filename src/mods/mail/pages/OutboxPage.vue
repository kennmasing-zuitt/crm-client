<script setup lang="ts">
import { computed, ref } from 'vue';

import {
  LButton,
  LChip,
  LDataRow,
  LDrawer,
  LTable,
  PageHeading,
  type Column,
} from '@/components/ui';
import { toGraphqlError } from '@/lib/errors/graphqlError';
import { formatDateTime } from '@/lib/format/dates';

import { fetchOutbox, type OutboxRow } from '../mail.api';
import '../mail.css';

// Outbox (read-only): messages the stub mail adapter holds, newest first, 50 a page. A row opens
// the message in the drawer with J/K stepping through the loaded rows.
const rows = ref<OutboxRow[]>([]);
const next = ref<string | null>(null);
const loading = ref(false);
const error = ref('');
const openId = ref<string | null>(null);
const columns: Column[] = [
  { key: 'to', label: 'To' },
  { key: 'subject', label: 'Subject' },
  { key: 'origin', label: 'Source', wide: true },
  { key: 'status', label: 'Status', wide: true },
  { key: 'createdAt', label: 'Created', wide: true },
];
const SOURCE = { CAMPAIGN: 'Campaign', CSAT: 'CSAT request' } as const;
const index = computed(() => rows.value.findIndex((r) => r.id === openId.value));
const current = computed(() => rows.value[index.value] ?? null);
const facts = computed(() => [{ value: rows.value.length, label: next.value ? 'shown' : 'held' }]);
const sourcePath = (row: OutboxRow) =>
  row.source.kind === 'CAMPAIGN' ? `/campaigns/${row.source.id}` : `/tickets/${row.source.id}`;

async function load(cursor: string | null) {
  loading.value = true;
  error.value = '';
  try {
    const page = await fetchOutbox(cursor);
    rows.value = cursor ? [...rows.value, ...page.items] : page.items;
    next.value = page.nextCursor;
  } catch (thrown) {
    error.value = toGraphqlError(thrown).message;
  } finally {
    loading.value = false;
  }
}
void load(null);
function step(by: number) {
  const target = rows.value[index.value + by];
  if (target) openId.value = target.id;
}
function show(row: OutboxRow, event: MouseEvent) {
  if ((event.target as HTMLElement).closest('a')) return;
  openId.value = row.id;
}
</script>

<template>
  <div class="l-page">
    <PageHeading title="Outbox" :facts="facts" />
    <p v-if="error" class="l-err" role="alert">{{ error }}</p>
    <LTable
      v-else
      :columns="columns"
      :rows="rows"
      :row-key="(r) => r.id"
      :empty="loading ? '' : 'No messages'"
      :selected="openId"
      label="Outbox"
      compact
    >
      <template #cell-to="{ row }">
        <button type="button" class="l-link-btn" @click="show(row, $event)">{{ row.to }}</button>
      </template>
      <template #cell-origin="{ row }">
        <RouterLink :to="sourcePath(row)">{{ SOURCE[row.source.kind] }}</RouterLink>
      </template>
      <template #cell-status><LChip>Held</LChip></template>
      <template #cell-createdAt="{ row }">{{ formatDateTime(row.createdAt) }}</template>
    </LTable>
    <LButton v-if="next" variant="ghost" :loading="loading" @click="load(next)">Show more</LButton>
    <LDrawer
      :open="current !== null"
      :title="current?.subject ?? ''"
      :position="current ? { index: index, total: rows.length, label: 'Outbox' } : null"
      @close="openId = null"
      @prev="step(-1)"
      @next="step(1)"
    >
      <dl v-if="current" class="l-datarows">
        <LDataRow label="To" :value="current.to" />
        <LDataRow v-if="current.toContact" label="Contact">
          <RouterLink :to="`/contacts/${current.toContact.id}`">{{
            current.toContact.title
          }}</RouterLink>
        </LDataRow>
        <LDataRow label="Source">
          <RouterLink :to="sourcePath(current)">{{ SOURCE[current.source.kind] }}</RouterLink>
        </LDataRow>
        <LDataRow label="Status"><LChip>Held</LChip></LDataRow>
        <LDataRow label="Created" :value="formatDateTime(current.createdAt)" />
      </dl>
      <pre v-if="current" class="m-body" aria-label="Message">{{ current.bodyText }}</pre>
    </LDrawer>
  </div>
</template>
