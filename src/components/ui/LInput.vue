<script setup lang="ts">
import { Eye, EyeOff } from 'lucide-vue-next';
import { computed, ref, useId, type Component } from 'vue';

import LField from './LField.vue';

const props = withDefaults(
  defineProps<{
    label?: string;
    type?: string;
    error?: string | null;
    id?: string;
    autocomplete?: string;
    readonly?: boolean;
    disabled?: boolean;
    mono?: boolean;
    required?: boolean;
    maxlength?: number;
    suffix?: string;
    icon?: Component;
    inputmode?: 'text' | 'numeric' | 'decimal' | 'tel' | 'email' | 'search';
    size?: 'md' | 'lg';
  }>(),
  { type: 'text', size: 'md', label: undefined, id: undefined, icon: undefined },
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
  <LField :label="label" :error="error" :for="fieldId" :required="required">
    <div class="l-input-wrap" :class="{ 'has-icon': icon, 'has-end': isPassword || suffix }">
      <component :is="icon" v-if="icon" :size="16" :stroke-width="1.5" />
      <input
        :id="fieldId"
        ref="el"
        v-model="model"
        class="l-input"
        :class="{ 'is-error': error, 'is-mono': mono, 'l-input-lg': size === 'lg' }"
        :type="isPassword && shown ? 'text' : type"
        :autocomplete="autocomplete"
        :readonly="readonly"
        :disabled="disabled"
        :required="required"
        :maxlength="maxlength"
        :inputmode="inputmode"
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
