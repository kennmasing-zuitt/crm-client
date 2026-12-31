<script setup lang="ts">
import { computed, ref } from 'vue';

import type { DealStage } from '@/generated/gql/graphql';

import type { BoardColumn } from '../lib/board';
import type { DropTarget } from '../lib/drop';
import { pesoWhole } from '../lib/money';
import { COLUMN_PAGE, STAGE_LABEL, isClosedStage } from '../lib/stages';
import DealCard from './DealCard.vue';

// One stage column (DESIGN.md board-column): the 2 px weight track at the stage probability,
// name + count, then total (support) and weighted (ink, right); Won and Lost show their window.
// Cards follow; past 12 a "n more" button shows the rest. While a card is dragged over it the
// column is the drop target.
const props = defineProps<{
  col: BoardColumn;
  largest: number;
  today: string;
  selectedId: string | null;
  dragging: string | null;
  target: DropTarget | null;
  canMove: boolean;
  pending: ReadonlySet<string>;
}>();
const emit = defineEmits<{
  open: [id: string];
  move: [id: string, stage: DealStage];
  grab: [event: PointerEvent, id: string];
}>();
const expanded = ref(false);
const label = computed(() => STAGE_LABEL[props.col.stage]);
const shown = computed(() => {
  const all = props.col.deals;
  if (expanded.value || all.length <= COLUMN_PAGE) return all;
  const cut = all.slice(0, COLUMN_PAGE);
  // A selected or dragged card beyond the cut stays visible.
  const keep = all.filter(
    (d) => !cut.includes(d) && (d.id === props.selectedId || d.id === props.dragging),
  );
  return [...cut, ...keep];
});
const more = computed(() => props.col.deals.length - shown.value.length);
const isTarget = computed(() => !!props.dragging && props.target?.stage === props.col.stage);
const total = computed(() => (props.col.complete ? pesoWhole(props.col.total) : ''));
// Won and Lost hold the deals closed in the last 90 Manila days (DECISIONS 21): the window and
// the amount closed, no weighted figure (it is the total for Won and nothing for Lost).
const closed = computed(() => isClosedStage(props.col.stage));
</script>

<template>
  <section
    class="board-col"
    :class="{ 'is-drop': isTarget }"
    :data-drop-stage="col.stage"
    :aria-label="`${label}, ${col.count} deals`"
  >
    <header class="board-col-head">
      <div class="board-track" aria-hidden="true">
        <div class="board-fill" :style="{ width: `${col.probability}%` }" />
        <span class="board-pct l-fig">{{ col.probability }}%</span>
      </div>
      <div class="board-col-l1">
        <h2 class="board-col-name">{{ label }}</h2>
        <span class="board-col-meta l-fig">{{ col.count }}</span>
      </div>
      <div v-if="closed" class="board-col-l2">
        <span class="board-col-meta">Last 90 days</span>
        <b class="l-fig" :aria-label="total ? `Total ${total}` : undefined">{{ total }}</b>
      </div>
      <div v-else class="board-col-l2">
        <span class="board-col-meta l-fig">{{ total }}</span>
        <b class="l-fig" :aria-label="`Weighted ${pesoWhole(col.weighted)}`">{{
          pesoWhole(col.weighted)
        }}</b>
      </div>
    </header>
    <ol class="board-cards" :aria-label="`${label} deals`">
      <DealCard
        v-for="deal in shown"
        :key="deal.id"
        :deal="deal"
        :largest="largest"
        :today="today"
        :selected="deal.id === selectedId"
        :lifted="deal.id === dragging"
        :drop-before="isTarget && target?.before === deal.id"
        :can-move="canMove"
        :busy="pending.has(deal.id)"
        @open="emit('open', deal.id)"
        @move="emit('move', deal.id, $event)"
        @grab="emit('grab', $event, deal.id)"
      />
      <li v-if="isTarget && !target?.before" class="board-drop-end" aria-hidden="true" />
    </ol>
    <button v-if="more > 0" type="button" class="l-link-btn board-more" @click="expanded = true">
      {{ more }} more
    </button>
  </section>
</template>
