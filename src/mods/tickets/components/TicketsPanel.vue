<script setup lang="ts">
import { computed } from 'vue';

import { LChip, LSpinner } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import type { RecordRefLike } from '@/lib/registry/types';

import { SLA_LABEL, slaTone, STATUS_LABEL } from '../lib/display';
import { fetchTickets } from '../tickets.api';
import '../styles/tickets.css';

// "Tickets" association panel on contact and company pages (tickets:read): newest SLA first. The
// spinner until the list arrives ("No tickets" only once the server said so).
const props = defineProps<{ record: RecordRefLike }>();
const list = useQuery(fetchTickets, () => ({
  filter:
    props.record.type === 'COMPANY'
      ? { companyId: props.record.id }
      : { contactId: props.record.id },
  cursor: null,
  first: 5,
}));
const items = computed(() => list.data.value?.items ?? []);
</script>

<template>
  <h2 class="t-section">
    Tickets <span class="t-meta l-fig">{{ list.data.value?.total ?? '' }}</span>
  </h2>
  <p v-if="list.error.value" class="l-err" role="alert">{{ list.error.value.message }}</p>
  <LSpinner v-else-if="!list.data.value" />
  <ul v-else>
    <li v-if="!items.length" class="tk-assoc"><span class="tk-assoc-tail">No tickets</span></li>
    <li v-for="t in items" :key="t.id" class="tk-assoc">
      <RouterLink :to="`/tickets/${t.id}`" :title="`${t.ref} ${t.subject}`">{{
        t.subject
      }}</RouterLink>
      <LChip v-if="t.status !== 'CLOSED'" :tone="slaTone(t.slaState)">{{
        SLA_LABEL[t.slaState]
      }}</LChip>
      <span v-else class="tk-assoc-tail">{{ STATUS_LABEL[t.status] }}</span>
    </li>
  </ul>
</template>
