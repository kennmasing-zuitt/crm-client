<script setup lang="ts">
import { Plus, X } from 'lucide-vue-next';

import { LButton, LSegmented } from '@/components/ui';
import type { GroupOp } from '@/generated/gql/graphql';

import {
  LIMITS,
  newGroup,
  type DraftCondition,
  type DraftGroup,
  type DraftRule,
} from '../lib/rule';
import ConditionList from './ConditionList.vue';

// AND/OR builder, depth 2: the rule's own conditions and up to five groups of conditions, each
// level matching all (AND) or any (OR) of its rows.
const model = defineModel<DraftRule>({ required: true });
const MATCH = [
  { value: 'AND', label: 'All' },
  { value: 'OR', label: 'Any' },
];
const setOp = (op: string) => (model.value = { ...model.value, op: op as GroupOp });
const setTop = (conditions: DraftCondition[]) => (model.value = { ...model.value, conditions });
const setGroup = (i: number, next: Partial<DraftGroup>) =>
  (model.value = {
    ...model.value,
    groups: model.value.groups.map((g, at) => (at === i ? { ...g, ...next } : g)),
  });
const addGroup = () =>
  (model.value = { ...model.value, groups: [...model.value.groups, newGroup()] });
const removeGroup = (i: number) =>
  (model.value = { ...model.value, groups: model.value.groups.filter((_, at) => at !== i) });
</script>

<template>
  <div class="sg-builder">
    <div class="l-row">
      <span class="t-label">Match</span>
      <LSegmented
        :model-value="model.op"
        label="Match"
        :options="MATCH"
        @update:model-value="setOp"
      />
    </div>
    <ConditionList
      :model-value="model.conditions"
      prefix="Condition"
      @update:model-value="setTop"
    />
    <section
      v-for="(g, i) in model.groups"
      :key="g.key"
      class="sg-group"
      :aria-label="`Group ${i + 1}`"
    >
      <div class="l-row">
        <h3 class="t-label">Group {{ i + 1 }}</h3>
        <LSegmented
          :model-value="g.op"
          :label="`Group ${i + 1} match`"
          :options="MATCH"
          @update:model-value="setGroup(i, { op: $event as GroupOp })"
        />
        <LButton class="l-row-end" variant="ghost" size="sm" :icon="X" @click="removeGroup(i)">
          Remove group
        </LButton>
      </div>
      <ConditionList
        :model-value="g.conditions"
        :prefix="`Group ${i + 1} condition`"
        @update:model-value="setGroup(i, { conditions: $event })"
      />
    </section>
    <div>
      <LButton
        variant="ghost"
        size="sm"
        :icon="Plus"
        :disabled="model.groups.length >= LIMITS.groups"
        @click="addGroup"
      >
        Add group
      </LButton>
    </div>
  </div>
</template>
