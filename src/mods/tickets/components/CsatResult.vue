<script setup lang="ts">
import { LChip, LDataRow } from '@/components/ui';
import { formatDateTime } from '@/lib/format/dates';

import type { Ticket } from '../tickets.api';

// Closed view (a1 ticket-closed.html): the requester's rating once it arrives, else that the
// one-time link (14 days) is waiting in the outbox.
defineProps<{ ticket: Ticket }>();
const SCORES = [1, 2, 3, 4, 5];
</script>

<template>
  <section class="tk-csat" aria-labelledby="tk-csat">
    <div class="tk-csat-head">
      <h2 id="tk-csat" class="t-section">Satisfaction</h2>
      <LChip v-if="ticket.csat" tone="success">CSAT received</LChip>
      <LChip v-else tone="closed">No rating yet</LChip>
    </div>
    <template v-if="ticket.csat">
      <dl class="l-datarows">
        <LDataRow label="Score">
          <span
            ><b class="l-fig">{{ ticket.csat.score }}</b> <span class="l-muted">of 5</span></span
          >
        </LDataRow>
      </dl>
      <div class="tk-score" role="img" :aria-label="`Score ${ticket.csat.score} of 5`">
        <span v-for="n in SCORES" :key="n" :class="{ 'is-on': n === ticket.csat.score }">{{
          n
        }}</span>
      </div>
      <dl class="l-datarows">
        <LDataRow label="Comment">
          <template v-if="ticket.csat.comment">{{ ticket.csat.comment }}</template>
          <span v-else class="l-muted">None</span>
        </LDataRow>
        <LDataRow label="Received" :value="formatDateTime(ticket.csat.at)" />
      </dl>
    </template>
    <dl v-else class="l-datarows">
      <LDataRow label="Rating link" value="In the outbox, valid 14 days" />
    </dl>
    <p v-if="ticket.closedAt" class="t-meta">Closed {{ formatDateTime(ticket.closedAt) }}</p>
  </section>
</template>
