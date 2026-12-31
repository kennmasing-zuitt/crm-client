<script setup lang="ts">
import { computed, ref } from 'vue';

import { LDrawer, type DrawerPosition } from '@/components/ui';
import { RecordTimeline } from '@/mods/timeline/public';

import type { useStageMove } from '../composables/useStageMove';
import type { Deal } from '../deals.api';
import type { Editor } from '../lib/form';
import { pesoWhole } from '../lib/money';
import DealActions from './DealActions.vue';
import DealDetails from './DealDetails.vue';
import DealEditors from './DealEditors.vue';

// The selected board deal in the 480 px drawer (WINNER graft 2): "n of N in <stage>" with J/K,
// amount and weighted, actions, properties and the timeline, without leaving the board. While
// one of its dialogs is open the drawer steps aside (one overlay owns the keyboard at a time).
const props = defineProps<{
  deal: Deal | null;
  position: DrawerPosition | null;
  today: string;
  canWrite: boolean;
  canReassign: boolean;
  mover: ReturnType<typeof useStageMove>;
}>();
const emit = defineEmits<{ close: []; prev: []; next: []; changed: [deal: Deal] }>();
const editor = ref<Editor>(null);
const editors = ref<InstanceType<typeof DealEditors> | null>(null);
const shown = computed(() => !!props.deal && !editor.value && !props.mover.asking.value);
</script>

<template>
  <LDrawer
    :open="shown"
    :title="deal?.title ?? ''"
    :position="position"
    @close="emit('close')"
    @prev="emit('prev')"
    @next="emit('next')"
  >
    <div v-if="deal" class="l-stack deal-drawer">
      <p class="deal-drawer-facts">
        <b class="l-fig">{{ pesoWhole(deal.amount) }}</b>
        <span aria-hidden="true"> · </span>
        <span
          ><b class="l-fig">{{ pesoWhole(deal.weighted) }}</b> weighted</span
        >
      </p>
      <div class="l-row">
        <DealActions
          :deal="deal"
          :can-write="canWrite"
          @move="mover.request(deal, $event)"
          @edit="editor = 'edit'"
        />
        <RouterLink class="l-btn l-btn-ghost" :to="`/deals/${deal.id}`">Open deal</RouterLink>
      </div>
      <DealDetails
        :deal="deal"
        :today="today"
        :can-write="canWrite"
        :can-reassign="canReassign"
        @reassign="editor = 'reassign'"
        @follow-up="editor = 'followUp'"
        @clear-follow-up="editors?.clear()"
      />
      <section class="l-stack l-stack-sm" aria-label="Activity">
        <h3 class="t-section">Activity</h3>
        <RecordTimeline
          :key="`${deal.id}:${deal.version}`"
          :record="{ type: 'DEAL', id: deal.id }"
        />
      </section>
    </div>
  </LDrawer>
  <DealEditors
    v-if="deal"
    ref="editors"
    v-model:editor="editor"
    :deal="deal"
    :today="today"
    :can-reassign="canReassign"
    @saved="emit('changed', $event)"
  />
</template>
