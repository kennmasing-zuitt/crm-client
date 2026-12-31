<script setup lang="ts">
import { computed, useId } from 'vue';

import LField from './LField.vue';

const props = withDefaults(
  defineProps<{
    label?: string;
    rows?: number;
    error?: string | null;
    readonly?: boolean;
    disabled?: boolean;
    optional?: boolean;
    maxlength?: number;
    id?: string;
  }>(),
  { label: undefined, rows: 3, error: null, maxlength: undefined, id: undefined },
);
const model = defineModel<string>({ default: '' });
const auto = useId();
const fieldId = computed(() => props.id ?? auto);
</script>

<template>
  <LField :label="label" :error="error" :for="fieldId" :optional="optional">
    <textarea
      :id="fieldId"
      v-model="model"
      class="l-textarea"
      :class="{ 'is-error': error }"
      :rows="rows"
      :readonly="readonly"
      :disabled="disabled"
      :maxlength="maxlength"
      :aria-invalid="error ? true : undefined"
      :aria-describedby="error ? `${fieldId}-err` : undefined"
    />
  </LField>
</template>
