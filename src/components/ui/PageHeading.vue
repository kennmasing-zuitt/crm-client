<script setup lang="ts">
// The single heavy heading of a screen: page name (or record name with `record`), one line of
// facts under it, the primary action at the right end, then the strong rule.
withDefaults(defineProps<{ title: string; facts?: string; record?: boolean }>(), {
  facts: undefined,
});
</script>

<template>
  <header class="l-heading">
    <h1 :class="record ? 't-record' : 't-page'">{{ title }}</h1>
    <p v-if="facts || $slots.facts" class="l-heading-facts">
      <slot name="facts">{{ facts }}</slot>
    </p>
    <div v-if="$slots.actions" class="l-heading-actions"><slot name="actions" /></div>
  </header>
</template>
