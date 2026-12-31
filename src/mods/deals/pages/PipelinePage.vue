<script setup lang="ts">
import { Plus } from 'lucide-vue-next';
import { computed, ref, watch } from 'vue';

import { LButton, LSpinner, PageHeading, type DrawerPosition } from '@/components/ui';
import { manilaDateKey } from '@/lib/format/dates';
import { setNavCount } from '@/lib/registry/navCounts';
import { useCan } from '@/mods/roles/public';

import DealDrawer from '../components/DealDrawer.vue';
import DealFormDialog from '../components/DealFormDialog.vue';
import DealsTable from '../components/DealsTable.vue';
import PipelineBoard from '../components/PipelineBoard.vue';
import PipelineFilters from '../components/PipelineFilters.vue';
import StageDialogs from '../components/StageDialogs.vue';
import { useBoard } from '../composables/useBoard';
import { usePipelineView } from '../composables/usePipelineView';
import { useStageMove } from '../composables/useStageMove';
import type { Deal } from '../deals.api';
import { locate } from '../lib/board';
import { pesoWhole } from '../lib/money';
import { STAGE_LABEL } from '../lib/stages';
import { filterColumns, hasBoardFilter, largestAmount, openTotals } from '../lib/view';
import '../styles/board.css';
import '../styles/card.css';
import '../styles/deal.css';

// Pipeline (a1 pipeline.html): heading + facts (open deals), filter bar, then the six-column
// board or the table. A card opens in the drawer with J/K; a drag or "Move to…" moves it.
const can = useCan();
const pv = usePipelineView();
const board = useBoard(pv.scope, pv.meId);
const mover = useStageMove(board.move);
const today = manilaDateKey();
const adding = ref(false);
const tableTotal = ref<number | null>(null);

const shown = computed(() => filterColumns(board.columns.value, pv.view.value));
const largest = computed(() => largestAmount(board.columns.value));
const totals = computed(() => openTotals(shown.value));
const loaded = computed(() => board.columns.value.length > 0);
const plural = (n: number) => (n === 1 ? 'deal' : 'deals');
const facts = computed(() => {
  if (pv.view.value.view === 'table')
    return tableTotal.value === null
      ? undefined
      : [{ value: String(tableTotal.value), label: plural(tableTotal.value) }];
  if (!loaded.value) return undefined;
  const t = totals.value;
  return [
    { value: String(t.count), label: `open ${plural(t.count)}` },
    { value: pesoWhole(t.total), label: 'total' },
    { value: pesoWhole(t.weighted), label: 'weighted' },
  ];
});
const count = computed(() => {
  const n =
    pv.view.value.view === 'table' ? tableTotal.value : loaded.value ? totals.value.count : null;
  return n === null ? '' : `${n.toLocaleString('en-PH')} ${plural(n)}`;
});
const owners = computed(() => {
  const seen = new Map<string, string>();
  for (const col of board.columns.value)
    for (const d of col.deals) seen.set(d.owner.id, d.owner.name);
  return [...seen].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
});
watch(
  [totals, () => hasBoardFilter(pv.view.value), loaded],
  ([t, filtered, ready]) => ready && !filtered && setNavCount('/pipeline', t.count),
);

const selected = computed(() => (pv.openId.value ? locate(shown.value, pv.openId.value) : null));
const position = computed<DrawerPosition | null>(() => {
  const at = selected.value;
  if (!at) return null;
  const col = shown.value[at.c]!;
  return { index: at.d, total: col.deals.length, label: STAGE_LABEL[col.stage] };
});
function step(by: number) {
  const at = selected.value;
  const next = at && shown.value[at.c]!.deals[at.d + by];
  if (next) pv.openDeal(next.id);
}
function added(deal: Deal) {
  adding.value = false;
  board.add(deal);
  pv.openDeal(deal.id);
}
</script>

<template>
  <div class="l-page deal-page">
    <PageHeading title="Pipeline" :facts="facts">
      <template v-if="can('deals:write')" #actions>
        <LButton variant="primary" :icon="Plus" @click="adding = true">Add deal</LButton>
      </template>
    </PageHeading>
    <PipelineFilters
      :view="pv.view.value"
      :owners="owners"
      :count="count"
      :scope-options="pv.scopeOptions.value"
      @change="pv.setView($event)"
    />
    <DealsTable
      v-if="pv.view.value.view === 'table'"
      :view="pv.view.value"
      :me-id="pv.meId()"
      :today="today"
      @total="tableTotal = $event"
    />
    <template v-else>
      <div v-if="board.error.value" class="l-row" role="alert">
        <p class="l-err">{{ board.error.value.message }}</p>
        <LButton variant="ghost" @click="board.load()">Try again</LButton>
      </div>
      <LSpinner v-else-if="!loaded" />
      <PipelineBoard
        v-if="loaded"
        :columns="shown"
        :largest="largest"
        :today="today"
        :selected-id="pv.openId.value"
        :can-move="can('deals:write')"
        :pending="board.pending.value"
        :mover="mover"
        @open="pv.openDeal($event)"
      />
    </template>
    <DealDrawer
      :deal="selected?.deal ?? null"
      :position="position"
      :today="today"
      :can-write="can('deals:write')"
      :can-reassign="can('deals:reassign')"
      :mover="mover"
      @close="pv.openDeal(null)"
      @prev="step(-1)"
      @next="step(1)"
      @changed="board.patch($event)"
    />
    <StageDialogs :mover="mover" />
    <DealFormDialog
      :open="adding"
      :can-reassign="can('deals:reassign')"
      @close="adding = false"
      @saved="added"
    />
  </div>
</template>
