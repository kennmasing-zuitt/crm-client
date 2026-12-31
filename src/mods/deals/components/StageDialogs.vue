<script setup lang="ts">
import type { useStageMove } from '../composables/useStageMove';
import LostDialog from './LostDialog.vue';
import WonDialog from './WonDialog.vue';

// The Lost and Won dialogs of one useStageMove (board, drawer and deal page share the flow).
defineProps<{ mover: ReturnType<typeof useStageMove> }>();
</script>

<template>
  <LostDialog
    :open="mover.lostOpen.value"
    :title="mover.asking.value?.title ?? ''"
    @close="mover.cancel()"
    @confirm="mover.confirm($event)"
  />
  <WonDialog
    :open="mover.wonOpen.value"
    :title="mover.asking.value?.title ?? ''"
    :amount="mover.asking.value?.amount ?? 0"
    :created-at="mover.asking.value?.createdAt ?? ''"
    @close="mover.cancel()"
    @confirm="mover.confirm(undefined, $event)"
  />
</template>
