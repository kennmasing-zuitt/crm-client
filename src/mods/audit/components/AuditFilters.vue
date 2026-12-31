<script setup lang="ts">
import { computed } from 'vue';

import { LButton, LInput, LSelect } from '@/components/ui';
import type { AuditCategory } from '@/generated/gql/graphql';

import { type AuditFilterForm, emptyFilter, isFiltered } from '../filters';
import { CATEGORY_LABEL, OUTCOME_LABEL } from '../labels';

const props = defineProps<{
  categories: AuditCategory[];
  actors: { id: string; label: string }[];
}>();
const form = defineModel<AuditFilterForm>({ required: true });

const categoryOptions = computed(() => [
  { value: '', label: 'All categories' },
  ...props.categories.map((value) => ({ value, label: CATEGORY_LABEL[value] })),
]);
const actorOptions = computed(() => [
  { value: '', label: 'All accounts' },
  ...props.actors.map((actor) => ({ value: actor.id, label: actor.label })),
]);
const outcomeOptions = [
  { value: '', label: 'All outcomes' },
  ...Object.entries(OUTCOME_LABEL).map(([value, label]) => ({ value, label })),
];
</script>

<template>
  <form class="audit-filters" aria-label="Filters" @submit.prevent>
    <LInput v-model="form.from" label="From" type="date" />
    <LInput v-model="form.to" label="To" type="date" />
    <LSelect v-model="form.category" label="Category" :options="categoryOptions" />
    <LSelect v-model="form.actorId" label="Actor" :options="actorOptions" />
    <LSelect v-model="form.outcome" label="Outcome" :options="outcomeOptions" />
    <LButton variant="ghost" :disabled="!isFiltered(form)" @click="form = emptyFilter()">
      Clear
    </LButton>
  </form>
</template>

<style scoped>
.audit-filters {
  display: grid;
  grid-template-columns: 148px 148px 168px minmax(180px, 280px) 148px auto;
  gap: 12px;
  align-items: end;
  justify-content: start;
  padding: 0 0 16px;
}
@media (max-width: 1100px) {
  .audit-filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
