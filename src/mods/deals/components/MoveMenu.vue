<script setup lang="ts">
import { ChevronDown, MoreHorizontal } from 'lucide-vue-next';
import { computed } from 'vue';

import { LMenu } from '@/components/ui';
import type { DealStage } from '@/generated/gql/graphql';

import { STAGES, STAGE_LABEL } from '../lib/stages';

// "Move to…": the keyboard (and touch) way to move a deal, same result as a drag. Lists every
// stage but the current one; Lost and Won then ask for the reason / confirm like a drop does.
// `compact` is the icon trigger on a card; otherwise a labelled toolbar button.
const props = withDefaults(defineProps<{ title: string; stage: DealStage; compact?: boolean }>(), {
  compact: false,
});
const emit = defineEmits<{ move: [stage: DealStage] }>();
const targets = computed(() => STAGES.filter((s) => s !== props.stage));
</script>

<template>
  <LMenu
    :label="`Move ${title} to…`"
    :trigger-class="compact ? 'l-btn l-btn-ghost l-btn-sm l-btn-icon deal-move' : 'l-btn'"
    data-no-drag
  >
    <template #trigger>
      <MoreHorizontal v-if="compact" :size="14" :stroke-width="1.5" aria-hidden="true" />
      <template v-else>
        <span>Move to</span><ChevronDown :size="16" :stroke-width="1.5" aria-hidden="true" />
      </template>
    </template>
    <button v-for="s in targets" :key="s" type="button" role="menuitem" @click="emit('move', s)">
      {{ STAGE_LABEL[s] }}
    </button>
  </LMenu>
</template>
