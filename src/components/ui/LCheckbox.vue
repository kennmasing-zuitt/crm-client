<script setup lang="ts">
defineProps<{ label?: string; disabled?: boolean; id?: string }>();
const model = defineModel<boolean>({ default: false });
</script>

<template>
  <label class="l-check" :class="{ 'is-disabled': disabled }">
    <input :id="id" v-model="model" type="checkbox" :disabled="disabled" />
    <span
      ><slot>{{ label }}</slot></span
    >
  </label>
</template>
