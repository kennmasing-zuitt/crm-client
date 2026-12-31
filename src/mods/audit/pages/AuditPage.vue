<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { LPager, LSpinner } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import { useCan } from '@/mods/roles/can';

import {
  type AuditQuery,
  fetchAuditActors,
  fetchAuditEvents,
  fetchSecurityAuditEvents,
} from '../audit.api';
import AuditFilters from '../components/AuditFilters.vue';
import AuditTable from '../components/AuditTable.vue';
import { emptyFilter, toAuditFilter } from '../filters';
import { ALL_CATEGORIES, SECURITY_CATEGORIES } from '../labels';

const PAGE_SIZE = 50;
const can = useCan();
// audit:read sees every category; audit:read-security sees sign-in and account events only.
const everything = computed(() => can('audit:read'));
const form = ref(emptyFilter());
const page = ref(1);
watch(form, () => (page.value = 1), { deep: true });

const query = computed<AuditQuery>(() => ({
  filter: toAuditFilter(form.value),
  page: page.value,
  pageSize: PAGE_SIZE,
}));
const events = useQuery(
  (q: AuditQuery) => (everything.value ? fetchAuditEvents(q) : fetchSecurityAuditEvents(q)),
  query,
);
const actors = useQuery(fetchAuditActors);

const actorOptions = computed(() =>
  (actors.data.value ?? [])
    .map((a) => ({ id: a.id, label: `${a.name.display} · ${a.roleLabel}` }))
    .sort((a, b) => a.label.localeCompare(b.label)),
);
const total = computed(() => events.data.value?.total ?? 0);
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)));
</script>

<template>
  <div class="l-page">
    <header class="l-page-head">
      <h1>Audit log</h1>
      <span v-if="events.data.value" class="l-count">{{ total.toLocaleString('en-PH') }}</span>
      <LSpinner v-if="events.loading.value" />
    </header>
    <AuditFilters
      v-model="form"
      :categories="everything ? ALL_CATEGORIES : SECURITY_CATEGORIES"
      :actors="actorOptions"
    />
    <p v-if="events.error.value" class="l-err" role="alert">{{ events.error.value.message }}</p>
    <div v-else-if="events.data.value" class="l-panel">
      <AuditTable :events="events.data.value.items" empty="No events." />
      <LPager v-if="pageCount > 1" v-model:page="page" :page-count="pageCount" />
    </div>
  </div>
</template>
