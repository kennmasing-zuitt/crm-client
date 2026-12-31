<script setup lang="ts">
// A label above the control, then the error under it. Labels only: no hint text.
withDefaults(
  defineProps<{ label?: string; error?: string | null; for?: string; optional?: boolean }>(),
  { label: undefined, error: null, for: undefined },
);
</script>

<template>
  <div class="l-field">
    <component
      :is="$props.for ? 'label' : 'span'"
      v-if="label"
      class="l-field-label"
      :for="$props.for"
    >
      {{ label }}<span v-if="optional" class="l-optional">Optional</span>
    </component>
    <slot />
    <p v-if="error" :id="$props.for ? `${$props.for}-err` : undefined" class="l-err" role="alert">
      {{ error }}
    </p>
  </div>
</template>
