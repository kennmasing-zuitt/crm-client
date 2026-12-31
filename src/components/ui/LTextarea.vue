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
    required?: boolean;
    maxlength?: number;
    id?: string;
  }>(),
  { rows: 3, label: undefined, id: undefined, maxlength: undefined },
);
const model = defineModel<string>({ default: '' });
const auto = useId();
const fieldId = computed(() => props.id ?? auto);
</script>

<template>
  <LField :label="label" :error="error" :for="fieldId" :required="required">
    <textarea
      :id="fieldId"
      v-model="model"
      class="l-textarea"
      :class="{ 'is-error': error }"
      :rows="rows"
      :readonly="readonly"
      :disabled="disabled"
      :required="required"
      :maxlength="maxlength"
      :aria-invalid="error ? true : undefined"
      :aria-describedby="error ? `${fieldId}-err` : undefined"
    />
  </LField>
</template>
