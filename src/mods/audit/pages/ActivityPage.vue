<script setup lang="ts">
import { computed, ref } from 'vue';

import { LPager, LSpinner } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';

import { fetchMyAccountActivity, type PageQuery } from '../audit.api';
import AuditTable from '../components/AuditTable.vue';

const PAGE_SIZE = 20;
const page = ref(1);
const query = computed<PageQuery>(() => ({ page: page.value, pageSize: PAGE_SIZE }));
const activity = useQuery(fetchMyAccountActivity, query);
const total = computed(() => activity.data.value?.total ?? 0);
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)));
</script>

<template>
  <div class="l-page">
    <header class="l-page-head">
      <h1>Account activity</h1>
      <span v-if="activity.data.value" class="l-count">{{ total.toLocaleString('en-PH') }}</span>
      <LSpinner v-if="activity.loading.value" />
    </header>
    <p v-if="activity.error.value" class="l-err" role="alert">{{ activity.error.value.message }}</p>
    <div v-else-if="activity.data.value" class="l-panel">
      <AuditTable :events="activity.data.value.items" own empty="No activity." />
      <LPager v-if="pageCount > 1" v-model:page="page" :page-count="pageCount" />
    </div>
  </div>
</template>
