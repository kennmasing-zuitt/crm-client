<script setup lang="ts">
import { computed } from 'vue';

import { LStatusDot, WeightBar } from '@/components/ui';
import type { DealStage } from '@/generated/gql/graphql';

import type { Deal } from '../deals.api';
import { pesoWhole } from '../lib/money';
import { initials, signalOf } from '../lib/signal';
import MoveMenu from './MoveMenu.vue';

// One board card (DESIGN.md deal-card, a1): line 1 title + stale dot + owner initials; line 2
// company + next-activity word; line 3 weight bar + whole-peso value. The title button opens the
// drawer (its hit area covers the card); the card itself is the drag handle.
const props = defineProps<{
  deal: Deal;
  largest: number;
  today: string;
  selected: boolean;
  lifted: boolean;
  dropBefore: boolean;
  canMove: boolean;
  busy: boolean;
}>();
const emit = defineEmits<{ open: []; move: [stage: DealStage]; grab: [event: PointerEvent] }>();
const signal = computed(() => signalOf(props.deal, props.today));
const value = computed(() => pesoWhole(props.deal.amount));
</script>

<template>
  <li
    class="deal-card"
    :class="{
      'is-selected': selected,
      'is-lifted': lifted,
      'is-before': dropBefore,
      'is-busy': busy,
      'can-drag': canMove,
    }"
    :data-deal-id="deal.id"
    :aria-busy="busy || undefined"
    @pointerdown="canMove && emit('grab', $event)"
  >
    <div class="deal-card-l1">
      <button
        type="button"
        class="deal-card-name"
        :aria-current="selected || undefined"
        :title="deal.title"
        @click="emit('open')"
      >
        {{ deal.title }}
      </button>
      <LStatusDot v-if="deal.stale" tone="waiting" label="Stale" />
      <span class="deal-card-own" :title="deal.owner.name">{{ initials(deal.owner.name) }}</span>
    </div>
    <div class="deal-card-l2">
      <span class="deal-card-company" :title="deal.company?.title">{{ deal.company?.title }}</span>
      <span class="deal-signal" :class="`is-${signal.tone}`">{{ signal.text }}</span>
    </div>
    <div class="deal-card-l3">
      <WeightBar
        :value="deal.amount"
        :max="largest"
        :weight-pct="deal.probability"
        :format="pesoWhole"
      />
      <b class="l-fig">{{ value }}</b>
    </div>
    <MoveMenu
      v-if="canMove"
      class="deal-card-menu"
      :title="deal.title"
      :stage="deal.stage"
      compact
      @move="emit('move', $event)"
    />
  </li>
</template>
