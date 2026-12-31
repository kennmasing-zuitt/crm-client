<script setup lang="ts">
defineProps<{ label: string; value?: string | number | null }>();
</script>

<template>
  <div class="l-datarow">
    <dt>{{ label }}</dt>
    <dd>
      <slot>{{ value }}</slot>
    </dd>
  </div>
</template>
