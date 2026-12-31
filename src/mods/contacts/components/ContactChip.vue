<script setup lang="ts">
// A link to one record by its title. Other modules import it from public.ts.
defineProps<{ id: string; title: string }>();
</script>

<template>
  <RouterLink :to="`/contacts/${id}`">{{ title }}</RouterLink>
</template>
