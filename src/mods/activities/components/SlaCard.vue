<script setup lang="ts">
import { LChip } from '@/components/ui';

import type { SlaTicketRow } from '../activities.api';
import { slaWord } from '../lib/words';

// My day SLA risk: open tickets whose first response is breached or at risk. The chip says it
// in words ("Breached 2h 18m", "Due in 1h 12m"); each row opens the ticket.
defineProps<{ rows: SlaTicketRow[]; now: Date }>();
const who = (row: SlaTicketRow) => row.company?.title ?? row.contact?.title ?? '';
</script>

<template>
  <section class="a-card" aria-labelledby="myday-sla" data-myday="sla">
    <h2 id="myday-sla" class="t-section">
      SLA risk <span class="l-count l-fig">{{ rows.length }}</span>
    </h2>
    <ul class="a-list">
      <li v-if="!rows.length" class="a-row"><span class="l-muted">No tickets</span></li>
      <li v-for="row in rows" :key="row.id" class="a-row">
        <span class="a-row-main">
          <RouterLink :to="`/tickets/${row.id}`">{{ row.subject }}</RouterLink>
          <span class="l-sr">, </span
          ><span class="a-row-meta">{{ [row.ref, who(row)].filter(Boolean).join(' · ') }}</span>
        </span>
        <LChip :tone="slaWord(row, now).tone === 'danger' ? 'danger' : 'waiting'">{{
          slaWord(row, now).text
        }}</LChip>
      </li>
    </ul>
  </section>
</template>
