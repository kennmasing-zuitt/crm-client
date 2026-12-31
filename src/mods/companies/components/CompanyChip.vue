<script setup lang="ts">
// A link to one record by its title. Other modules import it from public.ts.
defineProps<{ id: string; title: string }>();
</script>

<template>
  <RouterLink :to="`/companies/${id}`">{{ title }}</RouterLink>
</template>
