<script setup lang="ts">
import { Ellipsis } from 'lucide-vue-next';
import { computed } from 'vue';

import { LButton, LMenu } from '@/components/ui';

import type { ComposeKind } from '../lib/useComposer';
import { useNarrow } from '../lib/useNarrow';

// The record header's actions: Log call (the view's one primary), Email, Task, then ⋯ with
// Edit and Archive for readers who may write the record. Under 960 px Email and Task move into ⋯.
const props = defineProps<{ canLog: boolean; canWrite: boolean; noun: string }>();
const emit = defineEmits<{ compose: [kind: ComposeKind]; edit: []; archive: [] }>();
const narrow = useNarrow();
const inMenu = computed(() => props.canLog && narrow.value);
</script>

<template>
  <template v-if="canLog">
    <LButton variant="primary" @click="emit('compose', 'call')">Log call</LButton>
    <template v-if="!narrow">
      <LButton @click="emit('compose', 'email')">Email</LButton>
      <LButton @click="emit('compose', 'task')">Task</LButton>
    </template>
  </template>
  <LMenu
    v-if="canWrite || inMenu"
    :label="`More ${noun} actions`"
    trigger-class="l-btn l-btn-secondary l-btn-icon"
  >
    <template #trigger><Ellipsis :size="16" :stroke-width="1.5" /></template>
    <template v-if="inMenu">
      <button type="button" role="menuitem" @click="emit('compose', 'email')">Email</button>
      <button type="button" role="menuitem" @click="emit('compose', 'task')">Task</button>
    </template>
    <template v-if="canWrite">
      <button type="button" role="menuitem" @click="emit('edit')">Edit</button>
      <button type="button" role="menuitem" @click="emit('archive')">Archive</button>
    </template>
  </LMenu>
</template>
