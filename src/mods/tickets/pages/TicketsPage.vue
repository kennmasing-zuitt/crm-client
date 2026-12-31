<script setup lang="ts">
import { ChevronLeft, ChevronRight, Plus } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import {
  LButton,
  LChip,
  LFilterBar,
  LSelect,
  LTable,
  LTabs,
  PageHeading,
  type Column,
  type HeadingFact,
} from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import { useCan } from '@/mods/roles/public';

import NewTicketDialog from '../components/NewTicketDialog.vue';
import {
  PRIORITY_LABEL,
  SLA_LABEL,
  slaDetail,
  slaTone,
  STATUS_LABEL,
  statusTone,
} from '../lib/display';
import { rangeText, SLA_OPTIONS, STATUS_OPTIONS, useQueue } from '../lib/queue';
import { fetchTicketCounts, fetchTickets, type Ticket } from '../tickets.api';
import '../styles/tickets.css';
import '../styles/queue.css';

// Ticket queue: most urgent SLA first (server order), SLA as word + colour, compact rows.
const ALL_COLUMNS: Column[] = [
  { key: 'subject', label: 'Subject' },
  { key: 'ref', label: 'Reference', wide: true },
  { key: 'requester', label: 'Requester', wide: true },
  { key: 'priority', label: 'Priority', wide: true },
  { key: 'status', label: 'Status', wide: true },
  { key: 'sla', label: 'SLA' },
  { key: 'due', label: 'First response', wide: true },
  { key: 'assignee', label: 'Assignee', wide: true },
];
const can = useCan();
const q = useQueue();
// "Mine" needs no assignee column.
const COLUMNS = computed(() =>
  q.view.value === 'mine' ? ALL_COLUMNS.filter((c) => c.key !== 'assignee') : ALL_COLUMNS,
);
const list = useQuery(fetchTickets, q.args);
const counts = useQuery(fetchTicketCounts, () => ({}));
const creating = ref(false);
const router = useRouter();

const items = computed(() => list.data.value?.items ?? []);
const rows = computed(() =>
  items.value.map((t) => ({
    id: t.id,
    subject: t.subject,
    ref: t.ref,
    requester: t.contact?.title ?? '',
    priority: PRIORITY_LABEL[t.priority],
    status: t.status,
    sla: t.slaState,
    due: t.status === 'CLOSED' && !t.firstRespondedAt ? '' : slaDetail(t),
    assignee: t.assignee?.name ?? 'Unassigned',
  })),
);
type Row = (typeof rows.value)[number];
const asRow = (row: unknown) => row as Row;
const facts = computed<HeadingFact[] | undefined>(() => {
  const c = counts.data.value;
  if (!c) return undefined;
  return [
    { value: c.all, label: c.all === 1 ? 'ticket' : 'tickets' },
    { value: c.breached, label: 'breached' },
    { value: c.atRisk, label: 'at risk' },
  ];
});
const total = computed(() => list.data.value?.total ?? 0);
const range = computed(() => rangeText(q.page.value, items.value.length, total.value));
const empty = computed(() => (list.loading.value && !list.data.value ? 'Loading' : 'No tickets'));
function opened(t: Ticket) {
  creating.value = false;
  void router.push(`/tickets/${t.id}`);
}
</script>

<template>
  <div class="l-page tk-queue">
    <PageHeading title="Tickets" :facts="facts">
      <template v-if="can('tickets:write')" #actions>
        <LButton variant="primary" :icon="Plus" @click="creating = true">New ticket</LButton>
      </template>
    </PageHeading>
    <LTabs v-model="q.view.value" :tabs="q.tabs.value" label="Views" />
    <LFilterBar label="Ticket filters" :chips="q.chips.value" :count="range" @remove="q.removeChip">
      <LSelect v-model="q.status.value" aria-label="Status" size="sm" :options="STATUS_OPTIONS" />
      <LSelect v-model="q.sla.value" aria-label="SLA" size="sm" :options="SLA_OPTIONS" />
    </LFilterBar>
    <p v-if="list.error.value" class="l-err" role="alert">{{ list.error.value.message }}</p>
    <LTable
      :columns="COLUMNS"
      :rows="rows"
      :row-key="(row) => asRow(row).id"
      :row-to="(row) => `/tickets/${asRow(row).id}`"
      :empty="empty"
      label="Tickets"
      compact
    >
      <template #cell-status="{ row }">
        <LChip :tone="statusTone(asRow(row).status)">{{ STATUS_LABEL[asRow(row).status] }}</LChip>
      </template>
      <template #cell-sla="{ row }">
        <LChip :tone="slaTone(asRow(row).sla)" dot>{{ SLA_LABEL[asRow(row).sla] }}</LChip>
      </template>
      <template #cell-assignee="{ row }">
        <span :class="{ 'l-muted': asRow(row).assignee === 'Unassigned' }">{{
          asRow(row).assignee
        }}</span>
      </template>
    </LTable>
    <nav
      v-if="q.page.value > 1 || list.data.value?.nextCursor"
      class="l-pager"
      aria-label="Pagination"
    >
      <span>{{ range }}</span>
      <div class="l-pager-end">
        <LButton
          variant="ghost"
          size="sm"
          :icon="ChevronLeft"
          aria-label="Previous page"
          :disabled="q.page.value <= 1"
          @click="q.previous()"
        />
        <LButton
          variant="ghost"
          size="sm"
          :icon="ChevronRight"
          aria-label="Next page"
          :disabled="!list.data.value?.nextCursor"
          @click="q.next(list.data.value?.nextCursor)"
        />
      </div>
    </nav>
    <NewTicketDialog
      v-if="can('tickets:write')"
      :open="creating"
      @close="creating = false"
      @opened="opened"
    />
  </div>
</template>
