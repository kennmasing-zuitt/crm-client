<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId } from 'vue';

import LField from './LField.vue';

const props = withDefaults(
  defineProps<{
    length?: number;
    error?: string | null;
    autofocus?: boolean;
    label?: string;
    disabled?: boolean;
  }>(),
  { length: 6, label: undefined },
);
const model = defineModel<string>({ default: '' });
const emit = defineEmits<{ complete: [code: string] }>();
const id = useId();
const cells = ref<HTMLInputElement[]>([]);
const digits = computed(() => Array.from({ length: props.length }, (_, i) => model.value[i] ?? ''));

function focusCell(i: number) {
  const cell = cells.value[Math.max(0, Math.min(props.length - 1, i))];
  cell?.focus();
  cell?.select();
}
function commit(value: string, focusAt: number) {
  const next = value.replace(/\D/g, '').slice(0, props.length);
  model.value = next;
  void nextTick(() => focusCell(focusAt));
  if (next.length === props.length) emit('complete', next);
}
function onInput(i: number, event: Event) {
  const typed = (event.target as HTMLInputElement).value.replace(/\D/g, '');
  const head = model.value.slice(0, i);
  if (!typed) return commit(head + model.value.slice(i + 1), i);
  commit(head + typed + model.value.slice(i + 1), i + typed.length);
}
function onPaste(i: number, event: ClipboardEvent) {
  event.preventDefault();
  const pasted = (event.clipboardData?.getData('text') ?? '').replace(/\D/g, '');
  if (!pasted) return;
  const base = pasted.length >= props.length ? '' : model.value.slice(0, i);
  commit(base + pasted, base.length + pasted.length);
}
function onKey(i: number, event: KeyboardEvent) {
  if (event.key === 'Backspace' && !digits.value[i] && i > 0) {
    event.preventDefault();
    commit(model.value.slice(0, i - 1), i - 1);
  } else if (event.key === 'ArrowLeft') focusCell(i - 1);
  else if (event.key === 'ArrowRight') focusCell(i + 1);
}
onMounted(() => {
  if (props.autofocus) focusCell(model.value.length);
});
defineExpose({ focus: () => focusCell(model.value.length) });
</script>

<template>
  <LField :label="label" :error="error" :for="`${id}-0`">
    <div
      class="l-otp"
      role="group"
      :aria-label="label ?? `${length}-digit code`"
      :style="{ '--n': length }"
    >
      <input
        v-for="(d, i) in digits"
        :id="`${id}-${i}`"
        :key="i"
        :ref="
          (el) => {
            if (el) cells[i] = el as HTMLInputElement;
          }
        "
        class="l-input"
        :class="{ 'is-error': error }"
        type="text"
        inputmode="numeric"
        pattern="[0-9]*"
        maxlength="1"
        :autocomplete="i === 0 ? 'one-time-code' : 'off'"
        :value="d"
        :disabled="disabled"
        :aria-label="`Digit ${i + 1} of ${length}`"
        :aria-invalid="error ? true : undefined"
        @input="onInput(i, $event)"
        @paste="onPaste(i, $event)"
        @keydown="onKey(i, $event)"
        @focus="($event.target as HTMLInputElement).select()"
      />
    </div>
  </LField>
</template>
