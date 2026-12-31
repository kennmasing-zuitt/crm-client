<script setup lang="ts">
import { LBadge, LEmpty } from '@/components/ui';
import { formatDateTime } from '@/lib/format/dates';

import type { AuditEventRow } from '../audit.api';
import { actionLabel, CATEGORY_LABEL, OUTCOME_LABEL, OUTCOME_TONE, targetText } from '../labels';

// `own` = the caller's account activity: no category column.
defineProps<{ events: AuditEventRow[]; own?: boolean; empty: string }>();

const actor = (event: AuditEventRow) =>
  [event.actorName, event.actorRoleLabel].filter(Boolean).join(' · ');
</script>

<template>
  <div>
    <table class="l-table audit-table">
      <thead>
        <tr>
          <th scope="col">Time</th>
          <th v-if="!own" scope="col" class="l-hide-s">Category</th>
          <th scope="col">Event</th>
          <th scope="col">{{ own ? 'By' : 'Actor' }}</th>
          <th scope="col" class="l-hide-s">Record</th>
          <th scope="col">Outcome</th>
          <th scope="col" class="l-hide-s">IP address</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="event in events" :key="event.id">
          <td class="c-time">{{ formatDateTime(event.at) }}</td>
          <td v-if="!own" class="l-hide-s c-category">{{ CATEGORY_LABEL[event.category] }}</td>
          <td class="l-pri c-event">{{ actionLabel(event.action) }}</td>
          <td class="c-actor" :class="{ blank: !actor(event) }" :data-label="own ? 'By' : 'Actor'">
            {{ actor(event) }}
          </td>
          <td class="l-hide-s c-record" :class="{ blank: !targetText(event) }" data-label="Record">
            {{ targetText(event) }}
          </td>
          <td class="c-outcome">
            <LBadge :tone="OUTCOME_TONE[event.outcome]">{{ OUTCOME_LABEL[event.outcome] }}</LBadge>
          </td>
          <td class="l-hide-s l-id c-ip" :class="{ blank: !event.ip }" data-label="IP address">
            {{ event.ip }}
          </td>
        </tr>
      </tbody>
    </table>
    <LEmpty v-if="events.length === 0" :text="empty" />
  </div>
</template>

<style scoped>
.audit-table {
  width: 100%;
}
@media (min-width: 721px) {
  .audit-table td {
    white-space: normal;
  }
  .audit-table .c-time,
  .audit-table .c-ip {
    white-space: nowrap;
  }
}
/* Below 720 px each event is a card: event and outcome, time and category, then labelled facts. */
@media (max-width: 720px) {
  .audit-table,
  .audit-table tbody {
    display: block;
  }
  .audit-table thead {
    display: none;
  }
  .audit-table tbody tr {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas: 'event outcome' 'time category' 'actor actor' 'record record' 'ip ip';
    gap: 2px 12px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--line);
  }
  .audit-table tbody td {
    display: block;
    height: auto;
    padding: 0;
    border: 0;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .audit-table tbody td.blank {
    display: none;
  }
  .audit-table .c-event {
    grid-area: event;
    font-size: 15px;
  }
  .audit-table .c-outcome {
    grid-area: outcome;
  }
  .audit-table .c-time {
    grid-area: time;
    color: var(--ink-2);
    padding-bottom: 4px;
  }
  .audit-table .c-category {
    grid-area: category;
    color: var(--ink-2);
    text-align: right;
  }
  .audit-table .c-actor {
    grid-area: actor;
  }
  .audit-table .c-record {
    grid-area: record;
  }
  .audit-table .c-ip {
    grid-area: ip;
  }
  .audit-table td[data-label]:not(.blank) {
    display: grid;
    grid-template-columns: 96px minmax(0, 1fr);
    gap: 8px;
  }
  .audit-table td[data-label]::before {
    content: attr(data-label);
    font: 600 11px/20px var(--font);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--ink-3);
  }
}
</style>
