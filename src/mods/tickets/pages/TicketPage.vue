<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';

import { RecordPanels } from '@/components/crm';
import { PageHeading, type HeadingFact } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import { useCan } from '@/mods/roles/public';

import CsatResult from '../components/CsatResult.vue';
import EarlierTickets from '../components/EarlierTickets.vue';
import ReplyBox from '../components/ReplyBox.vue';
import TicketActions from '../components/TicketActions.vue';
import TicketDetails from '../components/TicketDetails.vue';
import TicketMessages from '../components/TicketMessages.vue';
import { PRIORITY_LABEL, whenShort } from '../lib/display';
import { fetchTicket, type Ticket, type TicketDetail } from '../tickets.api';
import '../styles/tickets.css';

// Ticket page = a1 ticket.html: details + SLA | messages + reply box (closed: CSAT) | requester's
// earlier tickets and the panels other modules add for TICKET records.
const props = defineProps<{ id: string }>();
const can = useCan();
const query = useQuery(fetchTicket, () => props.id);
const detail = shallowRef<TicketDetail>();
watch(query.data, (d) => (detail.value = d), { immediate: true });
const ticket = computed(() => detail.value?.ticket);

const facts = computed<HeadingFact[]>(() => {
  const t = ticket.value;
  if (!t) return [];
  const out: HeadingFact[] = [{ value: t.ref }];
  if (t.company) out.push({ value: t.company.title });
  out.push({ lead: 'Priority', value: PRIORITY_LABEL[t.priority] });
  out.push({ lead: 'Assigned', value: t.assignee?.name ?? 'nobody' });
  if (t.closedAt) out.push({ lead: 'Closed', value: whenShort(t.closedAt) });
  else out.push({ lead: 'Opened', value: whenShort(t.createdAt) });
  return out;
});
const title = computed(() => ticket.value?.subject ?? (query.error.value ? 'Ticket' : 'Loading'));

function changed(next: Ticket) {
  if (detail.value) detail.value = { ...detail.value, ticket: next };
}
</script>

<template>
  <div class="l-page">
    <PageHeading :title="title" :facts="facts" record>
      <template v-if="ticket" #actions>
        <TicketActions :ticket="ticket" @changed="changed" @conflict="query.refetch()" />
      </template>
    </PageHeading>
    <p v-if="query.error.value" class="l-err" role="alert">{{ query.error.value.message }}</p>
    <div v-if="ticket && detail" class="l-record">
      <aside aria-label="Ticket details"><TicketDetails :ticket="ticket" /></aside>
      <div class="tk-centre l-stack">
        <TicketMessages :ticket="ticket" :messages="detail.messages" />
        <CsatResult v-if="ticket.status === 'CLOSED'" :ticket="ticket" />
        <ReplyBox
          v-else-if="can('tickets:write')"
          :ticket="ticket"
          @sent="detail = $event"
          @closed="changed"
        />
      </div>
      <aside class="l-stack" aria-label="Related">
        <EarlierTickets :ticket="ticket" />
        <RecordPanels :record="{ type: 'TICKET', id: ticket.id }" />
      </aside>
    </div>
  </div>
</template>
