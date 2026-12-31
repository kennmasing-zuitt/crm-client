<script setup lang="ts">
import { CircleAlert } from 'lucide-vue-next';

defineProps<{ label?: string; error?: string | null; for?: string; required?: boolean }>();
</script>

<template>
  <div class="l-field">
    <component
      :is="$props.for ? 'label' : 'span'"
      v-if="label"
      class="l-field-label"
      :for="$props.for"
    >
      {{ label }}<span v-if="required" class="l-req" aria-hidden="true">*</span>
    </component>
    <slot />
    <p v-if="error" :id="$props.for ? `${$props.for}-err` : undefined" class="l-err" role="alert">
      <CircleAlert :size="14" :stroke-width="1.5" />{{ error }}
    </p>
  </div>
</template>
