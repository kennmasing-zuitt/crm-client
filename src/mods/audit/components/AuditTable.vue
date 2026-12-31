<script setup lang="ts">
import { LChip, LTable } from '@/components/ui';
import { formatDateTime } from '@/lib/format/dates';

import type { AuditEventRow } from '../audit.api';
import {
  actionLabel,
  CATEGORY_LABEL,
  OUTCOME_LABEL,
  OUTCOME_TONE,
  REASON_LABEL,
  targetText,
} from '../labels';

// `own` = the caller's account activity: no category or actor column. Under 960 px the audit
// log keeps Event, Time and Outcome (the actor and the rest are wide-only), so Event stays legible.
const props = defineProps<{ events: AuditEventRow[]; own?: boolean; empty: string }>();

const rows = () =>
  props.events.map((event) => ({
    id: event.id,
    time: formatDateTime(event.at),
    event: actionLabel(event.action),
    category: CATEGORY_LABEL[event.category],
    actor: [event.actorName, event.actorRoleLabel].filter(Boolean).join(' · '),
    record: targetText(event),
    outcome: event.outcome,
    reason: event.reason ? REASON_LABEL[event.reason] : '',
    ip: event.ip ?? '',
  }));
const columns = props.own
  ? [
      { key: 'event', label: 'Event' },
      { key: 'time', label: 'Time' },
      { key: 'outcome', label: 'Outcome' },
      { key: 'ip', label: 'IP address', wide: true },
    ]
  : [
      { key: 'event', label: 'Event' },
      { key: 'time', label: 'Time' },
      { key: 'category', label: 'Category', wide: true },
      { key: 'actor', label: 'Actor', wide: true },
      { key: 'record', label: 'Record', wide: true },
      { key: 'outcome', label: 'Outcome' },
      { key: 'ip', label: 'IP address', wide: true },
    ];
</script>

<template>
  <LTable
    :columns="columns"
    :rows="rows()"
    :row-key="(row) => row.id"
    :empty="empty"
    :label="own ? 'Sign-in activity' : 'Audit events'"
  >
    <template #cell-outcome="{ row }">
      <LChip :tone="OUTCOME_TONE[row.outcome]">{{ OUTCOME_LABEL[row.outcome] }}</LChip>
      <span v-if="row.reason" class="t-meta"> {{ row.reason }}</span>
    </template>
  </LTable>
</template>
