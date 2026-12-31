<script setup lang="ts">
import { X } from 'lucide-vue-next';
import { computed } from 'vue';

import { LButton, LCheckbox, LInput, LSelect } from '@/components/ui';
import type { SegmentField, SegmentOp } from '@/generated/gql/graphql';

import { FIELD_KEYS, FIELDS, OP_LABEL, shapeOf } from '../lib/fields';
import { LIMITS, type DraftCondition } from '../lib/rule';

// One field / operator / value row. Changing the field keeps the operator only when the new
// field allows it, and clears the value.
const props = defineProps<{ name: string }>();
const emit = defineEmits<{ remove: [] }>();
const model = defineModel<DraftCondition>({ required: true });
const FIELD_OPTIONS = FIELD_KEYS.map((f) => ({ value: f, label: FIELDS[f].label }));
const def = computed(() => FIELDS[model.value.field]);
const opOptions = computed(() => def.value.ops.map((o) => ({ value: o, label: OP_LABEL[o] })));
const shape = computed(() => shapeOf(model.value.field, model.value.op));
const choices = computed(() => def.value.choices ?? []);

const patch = (next: Partial<DraftCondition>) => (model.value = { ...model.value, ...next });
const cleared = { value: '', values: [], list: '', days: '' };
const field = computed({
  get: () => model.value.field,
  set: (f: string) => {
    const ops = FIELDS[f as SegmentField].ops;
    const op = ops.includes(model.value.op) ? model.value.op : ops[0]!;
    patch({ field: f as SegmentField, op, ...cleared });
  },
});
const op = computed({
  get: () => model.value.op,
  set: (o: string) => {
    const keep = shapeOf(model.value.field, o as SegmentOp) === shape.value;
    patch({ op: o as SegmentOp, ...(keep ? {} : cleared) });
  },
});
const text = (key: 'value' | 'list' | 'days') =>
  computed({ get: () => model.value[key], set: (v: string) => patch({ [key]: v }) });
const value = text('value');
const list = text('list');
const days = text('days');
const has = (v: string) => model.value.values.includes(v);
function toggle(v: string, on: boolean) {
  const values = model.value.values.filter((x) => x !== v);
  patch({ values: on ? [...values, v] : values });
}
</script>

<template>
  <div class="sg-cond" role="group" :aria-label="props.name">
    <LSelect
      v-model="field"
      :aria-label="`${props.name} field`"
      size="sm"
      :options="FIELD_OPTIONS"
    />
    <LSelect v-model="op" :aria-label="`${props.name} operator`" size="sm" :options="opOptions" />
    <div class="sg-cond-value">
      <LSelect
        v-if="shape === 'one'"
        v-model="value"
        :aria-label="`${props.name} value`"
        size="sm"
        :options="choices"
      />
      <div
        v-else-if="shape === 'many'"
        class="sg-choices"
        :aria-label="`${props.name} values`"
        role="group"
      >
        <LCheckbox
          v-for="c in choices"
          :key="c.value"
          :model-value="has(c.value)"
          :label="c.label"
          @update:model-value="toggle(c.value, $event)"
        />
      </div>
      <LInput
        v-else-if="shape === 'text'"
        v-model="value"
        :aria-label="`${props.name} value`"
        size="sm"
        :maxlength="LIMITS.value"
      />
      <LInput
        v-else-if="shape === 'list'"
        v-model="list"
        :aria-label="`${props.name} values, comma separated`"
        size="sm"
      />
      <LInput
        v-else-if="shape === 'date'"
        v-model="value"
        :aria-label="`${props.name} date`"
        type="date"
        size="sm"
      />
      <LInput
        v-else-if="shape === 'days'"
        v-model="days"
        :aria-label="`${props.name} days`"
        inputmode="numeric"
        suffix="days"
        size="sm"
        :maxlength="4"
      />
    </div>
    <LButton
      variant="ghost"
      size="sm"
      :icon="X"
      :aria-label="`Remove ${props.name.toLowerCase()}`"
      @click="emit('remove')"
    />
  </div>
</template>
