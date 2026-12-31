<script setup lang="ts">
import type { Component } from 'vue';

import LSpinner from './LSpinner.vue';

withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    icon?: Component;
    loading?: boolean;
    disabled?: boolean;
    type?: 'button' | 'submit' | 'reset';
    block?: boolean;
  }>(),
  { variant: 'secondary', size: 'md', icon: undefined, type: 'button' },
);
</script>

<template>
  <button
    class="l-btn"
    :class="[
      `l-btn-${variant}`,
      `l-btn-${size}`,
      { 'l-btn-block': block, 'l-btn-icon': !$slots.default, 'is-loading': loading },
    ]"
    :type="type"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
  >
    <LSpinner v-if="loading" />
    <component :is="icon" v-if="icon" :size="size === 'sm' ? 14 : 16" :stroke-width="1.5" />
    <span v-if="$slots.default"><slot /></span>
  </button>
</template>
