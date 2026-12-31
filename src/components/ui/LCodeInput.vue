<script setup lang="ts">
import { computed, onMounted, ref, useId } from 'vue';

import LField from './LField.vue';

// One field for the 6-digit authenticator code: numeric keypad, one-time-code autofill, digits
// only. The sixth digit emits `complete` so the step can submit without a click.
const props = withDefaults(
  defineProps<{
    length?: number;
    label?: string;
    error?: string | null;
    autofocus?: boolean;
    disabled?: boolean;
  }>(),
  { length: 6, label: 'Code', error: null },
);
const model = defineModel<string>({ default: '' });
const emit = defineEmits<{ complete: [code: string] }>();
const id = useId();
const el = ref<HTMLInputElement | null>(null);
const pattern = computed(() => `[0-9]{${props.length}}`);

function onInput(event: Event) {
  const input = event.target as HTMLInputElement;
  const next = input.value.replace(/\D/g, '').slice(0, props.length);
  input.value = next;
  model.value = next;
  if (next.length === props.length) emit('complete', next);
}
onMounted(() => {
  if (props.autofocus) el.value?.focus();
});
defineExpose({ focus: () => el.value?.focus() });
</script>

<template>
  <LField :label="label" :error="error" :for="id">
    <input
      :id="id"
      ref="el"
      class="l-input l-code"
      :class="{ 'is-error': error }"
      type="text"
      inputmode="numeric"
      autocomplete="one-time-code"
      :pattern="pattern"
      :maxlength="length"
      :value="model"
      :disabled="disabled"
      :aria-invalid="error ? true : undefined"
      :aria-describedby="error ? `${id}-err` : undefined"
      @input="onInput"
    />
  </LField>
</template>
