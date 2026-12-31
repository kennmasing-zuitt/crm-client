<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { LPager, LSpinner, PageHeading } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';

import { type AuditQuery, fetchAuditActors, fetchAuditEvents } from '../audit.api';
import AuditFilters from '../components/AuditFilters.vue';
import AuditTable from '../components/AuditTable.vue';
import { emptyFilter, toAuditFilter } from '../filters';

const PAGE_SIZE = 50;
const form = ref(emptyFilter());
const page = ref(1);
watch(form, () => (page.value = 1), { deep: true });

const query = computed<AuditQuery>(() => ({
  filter: toAuditFilter(form.value),
  page: page.value,
  pageSize: PAGE_SIZE,
}));
const events = useQuery(fetchAuditEvents, query);
const actors = useQuery(fetchAuditActors);

const actorOptions = computed(() =>
  (actors.data.value ?? [])
    .map((a) => ({ id: a.id, label: `${a.name.display} · ${a.roleLabel}` }))
    .sort((a, b) => a.label.localeCompare(b.label)),
);
const total = computed(() => events.data.value?.total ?? 0);
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)));
const facts = computed(() =>
  events.data.value
    ? `${total.value.toLocaleString('en-PH')} ${total.value === 1 ? 'event' : 'events'}`
    : undefined,
);
</script>

<template>
  <div class="l-page">
    <PageHeading title="Audit" :facts="facts" />
    <AuditFilters v-model="form" :actors="actorOptions" />
    <p v-if="events.error.value" class="l-err" role="alert">{{ events.error.value.message }}</p>
    <template v-else-if="events.data.value">
      <AuditTable :events="events.data.value.items" empty="No events" />
      <LPager v-if="pageCount > 1" v-model:page="page" :page-count="pageCount" />
    </template>
    <LSpinner v-else />
  </div>
</template>
