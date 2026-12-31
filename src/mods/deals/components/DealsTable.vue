<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { LButton, LChip, LTable, type Column } from '@/components/ui';
import type { DealFilter } from '@/generated/gql/graphql';
import { toGraphqlError } from '@/lib/errors/graphqlError';
import { formatDateOnly } from '@/lib/format/dates';

import { fetchDeals, type Deal } from '../deals.api';
import { peso } from '../lib/money';
import { signalOf } from '../lib/signal';
import { STAGE_LABEL } from '../lib/stages';
import type { DealView } from '../lib/view';

// Table view: every deal in the reader's scope matching the filters, newest stage change first,
// 50 at a time with "Show more". Two decimals on money (DESIGN.md), compact 32 px rows.
const props = defineProps<{ view: DealView; meId: string | null; today: string }>();
const emit = defineEmits<{ total: [n: number | null] }>();
const PAGE = 50;
const COLUMNS: Column[] = [
  { key: 'title', label: 'Deal' },
  { key: 'company', label: 'Company', wide: true },
  { key: 'stage', label: 'Stage' },
  { key: 'owner', label: 'Owner', wide: true },
  { key: 'amount', label: 'Amount', numeric: true },
  { key: 'weighted', label: 'Weighted', numeric: true, wide: true },
  { key: 'next', label: 'Next activity', wide: true },
  { key: 'close', label: 'Expected close', wide: true },
];
const items = ref<Deal[]>([]);
const cursor = ref<string | null>(null);
const loading = ref(false);
const error = ref('');
let ticket = 0;

const filter = computed<DealFilter>(() => {
  const v = props.view;
  const ownerId = v.ownerId ?? (v.scope === 'MINE' ? props.meId : null);
  return {
    ...(v.stage ? { stage: v.stage } : {}),
    ...(v.stale ? { stale: true } : {}),
    ...(v.followUpDue ? { followUpDue: true } : {}),
    ...(ownerId ? { ownerId } : {}),
  };
});

async function load(next: string | null) {
  const mine = ++ticket;
  loading.value = true;
  error.value = '';
  try {
    const page = await fetchDeals({ filter: filter.value, cursor: next, first: PAGE });
    if (mine !== ticket) return;
    items.value = next ? [...items.value, ...page.items] : page.items;
    cursor.value = page.nextCursor;
    emit('total', page.total);
  } catch (thrown) {
    if (mine === ticket) error.value = toGraphqlError(thrown).message;
  } finally {
    if (mine === ticket) loading.value = false;
  }
}
watch(
  () => JSON.stringify(filter.value),
  () => void load(null),
  { immediate: true },
);

const rows = computed(() =>
  items.value.map((d) => ({
    id: d.id,
    title: d.title,
    company: d.company?.title ?? '',
    stage: STAGE_LABEL[d.stage],
    stageKey: d.stage,
    owner: d.owner.name,
    amount: peso(d.amount),
    weighted: peso(d.weighted),
    next: signalOf(d, props.today).text,
    nextTone: signalOf(d, props.today).tone,
    close: formatDateOnly(d.expectedCloseOn),
  })),
);
type Row = (typeof rows.value)[number];
const asRow = (row: unknown) => row as Row;
const tone = (stage: string) =>
  stage === 'WON' ? 'success' : stage === 'LOST' ? 'closed' : 'neutral';
</script>

<template>
  <p v-if="error" class="l-err" role="alert">{{ error }}</p>
  <LTable
    :columns="COLUMNS"
    :rows="rows"
    :row-key="(row) => asRow(row).id"
    :row-to="(row) => `/deals/${asRow(row).id}`"
    :empty="loading ? 'Loading' : 'No deals'"
    label="Deals"
    compact
  >
    <template #cell-stage="{ row }">
      <LChip :tone="tone(asRow(row).stageKey)">{{ asRow(row).stage }}</LChip>
    </template>
    <template #cell-next="{ row }">
      <span class="deal-signal" :class="`is-${asRow(row).nextTone}`">{{ asRow(row).next }}</span>
    </template>
  </LTable>
  <LButton v-if="cursor" variant="ghost" :loading="loading" @click="load(cursor)"
    >Show more</LButton
  >
</template>
