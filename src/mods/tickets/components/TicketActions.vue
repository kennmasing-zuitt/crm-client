<script setup lang="ts">
import { Ellipsis } from 'lucide-vue-next';
import { computed, ref } from 'vue';

import { LButton, LDataRow, LDialog, LMenu, useToast } from '@/components/ui';
import type { TicketStatus } from '@/generated/gql/graphql';
import { useMutation } from '@/lib/async/useMutation';
import { useCan } from '@/mods/roles/public';

import { nextStatuses, STATUS_LABEL } from '../lib/display';
import { closeTicket, setTicketStatus, type Ticket } from '../tickets.api';
import AssignDialog from './AssignDialog.vue';

// Heading actions on an open ticket, each by permission: Assign (tickets:assign), Close ticket
// with a confirm that names the ticket, and status moves in the menu (tickets:write). Closed
// tickets take no change (TICKET_STATE), so none of these show.
const props = defineProps<{ ticket: Ticket }>();
const emit = defineEmits<{ changed: [ticket: Ticket]; conflict: [] }>();
const can = useCan();
const toast = useToast();
const assigning = ref(false);
const confirming = ref(false);
const open = computed(() => props.ticket.status !== 'CLOSED');
const statusMove = useMutation(setTicketStatus);
const close = useMutation(closeTicket);

function failed(code: string, message: string) {
  toast.push({ tone: 'error', text: message });
  if (code === 'VERSION_CONFLICT') emit('conflict');
}
async function move(status: TicketStatus) {
  const result = await statusMove.run(props.ticket.id, status, props.ticket.version);
  if (!result.ok) return failed(result.error.code, result.error.message);
  emit('changed', result.data);
  toast.push({ tone: 'success', text: `${props.ticket.ref} is ${STATUS_LABEL[status]}` });
}
async function confirmClose() {
  const result = await close.run(props.ticket.id, props.ticket.version);
  confirming.value = false;
  if (!result.ok) return failed(result.error.code, result.error.message);
  emit('changed', result.data);
  toast.push({ tone: 'success', text: `${props.ticket.ref} closed` });
}
function assigned(ticket: Ticket) {
  assigning.value = false;
  emit('changed', ticket);
  toast.push({ tone: 'success', text: `Assigned to ${ticket.assignee?.name ?? 'nobody'}` });
}
</script>

<template>
  <template v-if="open">
    <LButton v-if="can('tickets:assign')" @click="assigning = true">Assign</LButton>
    <template v-if="can('tickets:write')">
      <LButton @click="confirming = true">Close ticket</LButton>
      <LMenu label="Set status" trigger-class="l-btn l-btn-secondary l-btn-md l-btn-icon">
        <template #trigger><Ellipsis :size="16" :stroke-width="1.5" /></template>
        <button
          v-for="s in nextStatuses(ticket.status)"
          :key="s"
          type="button"
          role="menuitem"
          @click="move(s)"
        >
          Mark {{ STATUS_LABEL[s].toLowerCase() }}
        </button>
      </LMenu>
    </template>
    <AssignDialog
      v-if="can('tickets:assign')"
      :open="assigning"
      :ticket="ticket"
      @close="assigning = false"
      @assigned="assigned"
    />
    <LDialog :open="confirming" :title="`Close ${ticket.ref}?`" @close="confirming = false">
      <dl class="l-datarows">
        <LDataRow label="Subject" :value="ticket.subject" />
        <LDataRow label="Rating link" :value="ticket.contact?.title ?? 'Requester'" />
      </dl>
      <template #footer>
        <LButton @click="confirming = false">Cancel</LButton>
        <LButton variant="primary" :loading="close.loading.value" @click="confirmClose">
          Close ticket
        </LButton>
      </template>
    </LDialog>
  </template>
</template>
