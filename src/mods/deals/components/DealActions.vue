<script setup lang="ts">
import { computed } from 'vue';

import { LButton } from '@/components/ui';
import type { DealStage } from '@/generated/gql/graphql';

import type { Deal } from '../deals.api';
import { isClosedStage } from '../lib/stages';
import MoveMenu from './MoveMenu.vue';

// The deal's actions row: Move to…, Mark won, Mark lost (open deals), Edit. Secondary buttons
// only: the view's one primary action lives elsewhere (Add deal on the board, Log call on records).
const props = defineProps<{ deal: Deal; canWrite: boolean }>();
const emit = defineEmits<{ move: [stage: DealStage]; edit: [] }>();
const open = computed(() => !isClosedStage(props.deal.stage));
</script>

<template>
  <div class="l-row deal-actions">
    <template v-if="canWrite">
      <MoveMenu :title="deal.title" :stage="deal.stage" @move="emit('move', $event)" />
      <template v-if="open">
        <LButton @click="emit('move', 'WON')">Mark won</LButton>
        <LButton @click="emit('move', 'LOST')">Mark lost</LButton>
      </template>
      <LButton @click="emit('edit')">Edit</LButton>
    </template>
  </div>
</template>
