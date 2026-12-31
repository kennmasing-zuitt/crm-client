<script setup lang="ts">
import { computed, useId } from 'vue';

import LField from './LField.vue';

const props = defineProps<{
  label?: string;
  options: { value: string; label: string; disabled?: boolean }[];
  error?: string | null;
  id?: string;
  disabled?: boolean;
  required?: boolean;
}>();
const model = defineModel<string>({ default: '' });
const auto = useId();
const fieldId = computed(() => props.id ?? auto);
</script>

<template>
  <LField :label="label" :error="error" :for="fieldId" :required="required">
    <select
      :id="fieldId"
      v-model="model"
      class="l-select"
      :class="{ 'is-error': error }"
      :disabled="disabled"
      :required="required"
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
