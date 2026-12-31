<script setup lang="ts">
import { Plus } from 'lucide-vue-next';

import { LButton } from '@/components/ui';

import { LIMITS, newCondition, type DraftCondition } from '../lib/rule';
import ConditionRow from './ConditionRow.vue';

// The rows of one level (the rule's own, or a group's), with Add condition up to the limit.
const props = defineProps<{ prefix: string }>();
const model = defineModel<DraftCondition[]>({ required: true });
const replace = (i: number, next: DraftCondition) =>
  (model.value = model.value.map((c, at) => (at === i ? next : c)));
const remove = (i: number) => (model.value = model.value.filter((_, at) => at !== i));
const add = () => (model.value = [...model.value, newCondition()]);
</script>

<template>
  <div class="sg-list">
    <ConditionRow
      v-for="(c, i) in model"
      :key="c.key"
      :model-value="c"
      :name="`${props.prefix} ${i + 1}`"
      @update:model-value="replace(i, $event)"
      @remove="remove(i)"
    />
    <div>
      <LButton
        variant="ghost"
        size="sm"
        :icon="Plus"
        :disabled="model.length >= LIMITS.conditions"
        @click="add"
      >
        Add condition
      </LButton>
    </div>
  </div>
</template>
