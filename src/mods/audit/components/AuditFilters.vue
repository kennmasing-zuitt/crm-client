<script setup lang="ts">
import { computed } from 'vue';

import { LButton, LInput, LSelect } from '@/components/ui';

import { type AuditFilterForm, emptyFilter, isFiltered } from '../filters';
import { ALL_CATEGORIES, CATEGORY_LABEL, OUTCOME_LABEL } from '../labels';

const props = defineProps<{ actors: { id: string; label: string }[] }>();
const form = defineModel<AuditFilterForm>({ required: true });

const categoryOptions = [
  { value: '', label: 'All categories' },
  ...ALL_CATEGORIES.map((value) => ({ value, label: CATEGORY_LABEL[value] })),
];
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
  <form class="l-filterbar" aria-label="Filters" @submit.prevent>
    <LInput v-model="form.from" aria-label="From" type="date" size="sm" />
    <LInput v-model="form.to" aria-label="To" type="date" size="sm" />
    <LSelect v-model="form.category" aria-label="Category" :options="categoryOptions" size="sm" />
    <LSelect v-model="form.actorId" aria-label="Actor" :options="actorOptions" size="sm" />
    <LSelect v-model="form.outcome" aria-label="Outcome" :options="outcomeOptions" size="sm" />
    <LButton variant="ghost" :disabled="!isFiltered(form)" @click="form = emptyFilter()">
      Clear
    </LButton>
  </form>
</template>
