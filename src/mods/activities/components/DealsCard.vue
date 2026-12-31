<script setup lang="ts">
import { LStatusDot, TimelineTag } from '@/components/ui';

import type { FollowUpRow, StaleDealRow } from '../activities.api';
import { dueWord, peso, staleWord } from '../lib/words';

// My day deal lists: follow-ups due (outlined Deal tag = scheduled) and stale deals (amber dot,
// "Stale 14d"). Each row opens the deal.
defineProps<
  | { variant: 'followUps'; rows: FollowUpRow[]; now: Date }
  | { variant: 'stale'; rows: StaleDealRow[]; now: Date }
>();
const STAGE: Record<string, string> = {
  LEAD: 'Lead',
  QUALIFIED: 'Qualified',
  PROPOSAL: 'Proposal',
  NEGOTIATION: 'Negotiation',
  WON: 'Won',
  LOST: 'Lost',
};
const meta = (row: { company?: { title: string } | null; stage: string }) =>
  [row.company?.title, STAGE[row.stage]].filter(Boolean).join(' · ');
</script>

<template>
  <section
    class="a-card"
    :aria-labelledby="`myday-${variant}`"
    :data-myday="variant === 'stale' ? 'stale' : 'follow-ups'"
  >
    <h2 :id="`myday-${variant}`" class="t-section">
      {{ variant === 'stale' ? 'Stale deals' : 'Follow-ups' }}
      <span class="l-count l-fig">{{ rows.length }}</span>
    </h2>
    <ul class="a-list">
      <li v-if="!rows.length" class="a-row"><span class="l-muted">No deals</span></li>
      <template v-if="variant === 'followUps'">
        <li v-for="row in rows as FollowUpRow[]" :key="row.id" class="a-row">
          <TimelineTag label="Deal" variant="scheduled" />
          <span class="a-row-main">
            <RouterLink :to="`/deals/${row.id}`">{{ row.title }}</RouterLink>
            <span class="l-sr">, </span
            ><span class="a-row-meta">{{ row.followUpNote || meta(row) }}</span>
          </span>
          <span
            v-if="row.followUpOn"
            class="a-row-end"
            :class="dueWord(row.followUpOn, now).tone === 'danger' && 'is-danger'"
            >{{ dueWord(row.followUpOn, now).text }}</span
          >
        </li>
      </template>
      <template v-else>
        <li v-for="row in rows as StaleDealRow[]" :key="row.id" class="a-row">
          <LStatusDot tone="waiting" label="Stale" />
          <span class="a-row-main">
            <RouterLink :to="`/deals/${row.id}`">{{ row.title }}</RouterLink>
            <span class="l-sr">, </span><span class="a-row-meta">{{ meta(row) }}</span>
          </span>
          <span class="a-row-end">{{ peso(row.amount) }}</span>
          <span class="a-row-end is-waiting">{{ staleWord(row.lastActivityAt, now).text }}</span>
        </li>
      </template>
    </ul>
  </section>
</template>
