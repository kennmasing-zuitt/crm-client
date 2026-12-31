<script setup lang="ts">
import { computed } from 'vue';

import { LChip, LDataRow } from '@/components/ui';
import { formatDateTime } from '@/lib/format/dates';

import { PRIORITY_LABEL, SLA_LABEL, slaTone, STATUS_LABEL, statusTone } from '../lib/display';
import type { Ticket } from '../tickets.api';

// Left pane of the ticket page: the ticket's properties, then its first-response SLA
// (4 business hours, Mon-Fri 09:00-18:00 Manila, PH holidays excluded, computed by the server).
const props = defineProps<{ ticket: Ticket }>();
const tone = computed(() => slaTone(props.ticket.slaState));
const contactTo = computed(() => `/contacts/${props.ticket.contactId}`);
const companyTo = computed(() =>
  props.ticket.companyId ? `/companies/${props.ticket.companyId}` : '',
);
</script>

<template>
  <div class="l-stack">
    <section class="l-stack l-stack-sm" aria-labelledby="tk-details">
      <h2 id="tk-details" class="t-section">Details</h2>
      <dl class="l-datarows">
        <LDataRow label="Status">
          <LChip :tone="statusTone(ticket.status)">{{ STATUS_LABEL[ticket.status] }}</LChip>
        </LDataRow>
        <LDataRow label="Priority" :value="PRIORITY_LABEL[ticket.priority]" />
        <LDataRow label="Reference" :value="ticket.ref" />
        <LDataRow label="Requester">
          <RouterLink
            v-if="ticket.contact"
            :to="contactTo"
            class="tk-ellipsis"
            :title="ticket.contact.title"
            >{{ ticket.contact.title }}</RouterLink
          >
          <span v-else class="l-muted">Not visible</span>
        </LDataRow>
        <LDataRow label="Company">
          <RouterLink
            v-if="ticket.company"
            :to="companyTo"
            class="tk-ellipsis"
            :title="ticket.company.title"
            >{{ ticket.company.title }}</RouterLink
          >
          <span v-else class="l-muted">None</span>
        </LDataRow>
        <LDataRow label="Assignee">
          <template v-if="ticket.assignee">{{ ticket.assignee.name }}</template>
          <span v-else class="l-muted">Unassigned</span>
        </LDataRow>
        <LDataRow label="Opened" :value="formatDateTime(ticket.createdAt)" />
        <LDataRow v-if="ticket.closedAt" label="Closed" :value="formatDateTime(ticket.closedAt)" />
      </dl>
    </section>
    <section class="l-stack l-stack-sm" aria-labelledby="tk-sla">
      <h2 id="tk-sla" class="t-section">SLA</h2>
      <div class="tk-sla">
        <div class="l-row">
          <span class="t-label">First response</span>
          <LChip :tone="tone" data-sla>{{ SLA_LABEL[ticket.slaState] }}</LChip>
        </div>
        <div class="tk-sla-rule" :class="tone !== 'neutral' && `is-${tone}`" aria-hidden="true" />
      </div>
      <dl class="l-datarows">
        <LDataRow label="Due" :value="formatDateTime(ticket.firstResponseDueAt)" />
        <LDataRow
          v-if="ticket.firstRespondedAt"
          label="Responded"
          :value="formatDateTime(ticket.firstRespondedAt)"
        />
        <LDataRow label="Target" value="4 business hours" />
        <LDataRow label="Business days" value="Mon–Fri" />
        <LDataRow label="Business hours" value="09:00–18:00" />
      </dl>
    </section>
  </div>
</template>
