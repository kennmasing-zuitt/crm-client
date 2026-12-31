<script setup lang="ts">
defineProps<{
  options: { value: string; label: string; disabled?: boolean }[];
  label?: string;
}>();
const model = defineModel<string>({ default: '' });
</script>

<template>
  <div class="l-seg" role="group" :aria-label="label">
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      :aria-pressed="o.value === model"
      :disabled="o.disabled"
      @click="model = o.value"
    >
      {{ o.label }}
    </button>
  </div>
</template>
