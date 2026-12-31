<script setup lang="ts">
import { ref } from 'vue';

import type { DealStage } from '@/generated/gql/graphql';

import { useCardDrag } from '../composables/useCardDrag';
import type { useStageMove } from '../composables/useStageMove';
import { isNoop, locate, type BoardColumn } from '../lib/board';
import type { DropTarget } from '../lib/drop';
import BoardColumnView from './BoardColumn.vue';

// Six columns side by side (184 px minimum, then horizontal scroll). A card moves by one drag
// or by its "Move to…" menu; both go through the shared stage-move flow (Lost asks why, Won
// confirms), which the page wires to the optimistic board move.
const props = defineProps<{
  columns: readonly BoardColumn[];
  largest: number;
  today: string;
  selectedId: string | null;
  canMove: boolean;
  pending: ReadonlySet<string>;
  mover: ReturnType<typeof useStageMove>;
}>();
const emit = defineEmits<{ open: [id: string] }>();
const root = ref<HTMLElement | null>(null);

function request(id: string, stage: DealStage, before: string | null) {
  const at = locate(props.columns, id);
  if (!at || isNoop(props.columns, id, stage, before)) return;
  props.mover.request(at.deal, stage, before);
}
const { dragging, target, grab } = useCardDrag(root, (id, where: DropTarget) =>
  request(id, where.stage, where.before),
);
</script>

<template>
  <div ref="root" class="board" :class="{ 'is-dragging': dragging }">
    <BoardColumnView
      v-for="col in columns"
      :key="col.stage"
      :col="col"
      :largest="largest"
      :today="today"
      :selected-id="selectedId"
      :dragging="dragging"
      :target="target"
      :can-move="canMove"
      :pending="pending"
      @open="emit('open', $event)"
      @move="(id, stage) => request(id, stage, null)"
      @grab="grab"
    />
  </div>
</template>
