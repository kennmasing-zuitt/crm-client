<script setup lang="ts">
import { computed } from 'vue';

import { useQuery } from '@/lib/async/useQuery';

import { fetchTickets, type Ticket } from '../tickets.api';
import { STATUS_LABEL } from '../lib/display';

// Right pane: the requester's other tickets (scope-filtered by the server), newest SLA first.
const props = defineProps<{ ticket: Ticket }>();
const others = useQuery(fetchTickets, () => ({
  filter: { contactId: props.ticket.contactId },
  cursor: null,
  first: 6,
}));
const rows = computed(() =>
  (others.data.value?.items ?? []).filter((t) => t.id !== props.ticket.id).slice(0, 5),
);
const count = computed(() => Math.max((others.data.value?.total ?? 1) - 1, 0));
const tail = (t: Ticket) => (t.csat ? `CSAT ${t.csat.score}` : STATUS_LABEL[t.status]);
</script>

<template>
  <section class="l-stack l-stack-sm" aria-labelledby="tk-earlier">
    <h2 id="tk-earlier" class="t-section">
      Earlier tickets <span class="t-meta l-fig">{{ count }}</span>
    </h2>
    <p v-if="others.error.value" class="l-err" role="alert">{{ others.error.value.message }}</p>
    <ul>
      <li v-if="!rows.length" class="tk-assoc"><span class="tk-assoc-tail">No tickets</span></li>
      <li v-for="t in rows" :key="t.id" class="tk-assoc">
        <RouterLink :to="`/tickets/${t.id}`" :title="`${t.ref} ${t.subject}`">{{
          t.subject
        }}</RouterLink>
        <span class="tk-assoc-tail">{{ tail(t) }}</span>
      </li>
    </ul>
  </section>
</template>
