<script setup lang="ts">
import { computed } from 'vue';

import { LDataRow, LSpinner } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';

import { fetchCompany } from '../companies.api';
import { INDUSTRY_LABEL, SIZE_LABEL } from '../lib/display';

// The "Company" association on another record (a contact): name and place, then industry,
// employees and domain. `id` null = no company, or one the reader may not see. While it loads
// the panel shows the spinner, never an empty box.
const props = defineProps<{ id: string | null }>();
const query = useQuery(fetchCompany, () => props.id);
const company = computed(() =>
  props.id && query.data.value?.id === props.id ? query.data.value : null,
);
</script>

<template>
  <h2 class="t-section">Company</h2>
  <p v-if="!id" class="l-muted">No company</p>
  <p v-else-if="query.error.value" class="l-err" role="alert">{{ query.error.value.message }}</p>
  <template v-else-if="company">
    <p class="l-row">
      <RouterLink :to="`/companies/${company.id}`">{{ company.name }}</RouterLink>
      <span v-if="company.province || company.city" class="t-meta l-row-end">
        {{ company.province ?? company.city }}
      </span>
    </p>
    <dl class="l-datarows">
      <LDataRow
        v-if="company.industry"
        label="Industry"
        :value="INDUSTRY_LABEL[company.industry]"
      />
      <LDataRow v-if="company.size" label="Employees" :value="SIZE_LABEL[company.size]" />
      <LDataRow v-if="company.domain" label="Domain">
        <span class="l-truncate" :title="company.domain">{{ company.domain }}</span>
      </LDataRow>
    </dl>
  </template>
  <LSpinner v-else />
</template>
