<script setup lang="ts">
import { computed, useId } from 'vue';

import LField from './LField.vue';

const props = withDefaults(
  defineProps<{
    label?: string;
    ariaLabel?: string;
    options: { value: string; label: string; disabled?: boolean }[];
    error?: string | null;
    id?: string;
    disabled?: boolean;
    optional?: boolean;
    size?: 'sm' | 'md';
  }>(),
  { label: undefined, ariaLabel: undefined, error: null, id: undefined, size: 'md' },
);
const model = defineModel<string>({ default: '' });
const auto = useId();
const fieldId = computed(() => props.id ?? auto);
</script>

<template>
  <LField :label="label" :error="error" :for="fieldId" :optional="optional">
    <select
      :id="fieldId"
      v-model="model"
      class="l-select"
      :class="{ 'is-error': error, 'is-sm': size === 'sm' }"
      :disabled="disabled"
      :aria-label="ariaLabel"
      :aria-invalid="error ? true : undefined"
      :aria-describedby="error ? `${fieldId}-err` : undefined"
    >
      <option v-if="!options.some((o) => o.value === model)" :value="model" disabled hidden />
      <option v-for="o in options" :key="o.value" :value="o.value" :disabled="o.disabled">
        {{ o.label }}
      </option>
    </select>
  </LField>
</template>
