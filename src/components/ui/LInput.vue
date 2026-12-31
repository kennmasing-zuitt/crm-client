<script setup lang="ts">
import { Eye, EyeOff } from 'lucide-vue-next';
import { computed, ref, useId, type Component } from 'vue';

import LField from './LField.vue';

const props = withDefaults(
  defineProps<{
    label?: string;
    /** Accessible name when there is no visible label (toolbar search). */
    ariaLabel?: string;
    type?: string;
    error?: string | null;
    id?: string;
    autocomplete?: string;
    readonly?: boolean;
    disabled?: boolean;
    required?: boolean;
    optional?: boolean;
    maxlength?: number;
    /** Date and number inputs: the native picker's bounds (validation still runs in the form). */
    min?: string;
    max?: string;
    suffix?: string;
    icon?: Component;
    inputmode?: 'text' | 'numeric' | 'decimal' | 'tel' | 'email' | 'search';
    size?: 'sm' | 'md';
  }>(),
  {
    label: undefined,
    ariaLabel: undefined,
    type: 'text',
    error: null,
    id: undefined,
    autocomplete: undefined,
    maxlength: undefined,
    min: undefined,
    max: undefined,
    suffix: undefined,
    icon: undefined,
    inputmode: undefined,
    size: 'md',
  },
);
const model = defineModel<string>({ default: '' });
const auto = useId();
const fieldId = computed(() => props.id ?? auto);
const shown = ref(false);
const isPassword = computed(() => props.type === 'password');
const el = ref<HTMLInputElement | null>(null);
defineExpose({ focus: () => el.value?.focus() });
</script>

<template>
  <LField :label="label" :error="error" :for="fieldId" :optional="optional">
    <div class="l-input-wrap" :class="{ 'has-icon': icon, 'has-end': isPassword || suffix }">
      <component :is="icon" v-if="icon" :size="16" :stroke-width="1.5" />
      <input
        :id="fieldId"
        ref="el"
        v-model="model"
        class="l-input"
        :class="{ 'is-error': error, 'is-sm': size === 'sm' }"
        :type="isPassword && shown ? 'text' : type"
        :autocomplete="autocomplete"
        :readonly="readonly"
        :disabled="disabled"
        :required="required"
        :maxlength="maxlength"
        :min="min"
        :max="max"
        :inputmode="inputmode"
        :aria-label="ariaLabel"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="error ? `${fieldId}-err` : undefined"
      />
      <button
        v-if="isPassword"
        class="l-input-end"
        type="button"
        :aria-label="shown ? 'Hide password' : 'Show password'"
        :aria-pressed="shown"
        @click="shown = !shown"
      >
        <component :is="shown ? EyeOff : Eye" :size="16" :stroke-width="1.5" />
      </button>
      <span v-else-if="suffix" class="l-input-end">{{ suffix }}</span>
    </div>
  </LField>
</template>
