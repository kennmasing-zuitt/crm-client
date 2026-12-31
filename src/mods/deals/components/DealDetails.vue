<script setup lang="ts">
import { computed } from 'vue';

import { LButton, LChip, LDataRow } from '@/components/ui';
import { formatDate, formatDateOnly, formatDateTime, manilaDateKey } from '@/lib/format/dates';
import { CompanyChip } from '@/mods/companies/public';
import { ContactChip } from '@/mods/contacts/public';

import type { Deal } from '../deals.api';
import { peso } from '../lib/money';
import { daysBetween, signalOf } from '../lib/signal';
import { STAGE_LABEL, isClosedStage, lostReasonLabel } from '../lib/stages';

// A deal's properties as label/value rows (drawer and record page). Owner and follow-up carry
// their own small actions when the reader may use them.
const props = defineProps<{
  deal: Deal;
  today: string;
  canWrite: boolean;
  canReassign: boolean;
}>();
const emit = defineEmits<{ reassign: []; followUp: []; clearFollowUp: [] }>();
const closed = computed(() => isClosedStage(props.deal.stage));
const signal = computed(() => signalOf(props.deal, props.today));
const inStage = computed(() => {
  const days = Math.max(0, daysBetween(manilaDateKey(props.deal.stageChangedAt), props.today));
  return days === 1 ? '1 day in stage' : `${days} days in stage`;
});
const tone = computed(() =>
  props.deal.stage === 'WON' ? 'success' : props.deal.stage === 'LOST' ? 'closed' : 'neutral',
);
</script>

<template>
  <dl class="l-datarows deal-props">
    <LDataRow label="Stage">
      <LChip :tone="tone">{{ STAGE_LABEL[deal.stage] }}</LChip>
      <span class="t-meta">{{ inStage }}</span>
    </LDataRow>
    <LDataRow label="Amount"
      ><span class="l-fig">{{ peso(deal.amount) }}</span></LDataRow
    >
    <LDataRow label="Weighted">
      <span class="l-fig">{{ peso(deal.weighted) }}</span>
      <span class="t-meta l-fig">{{ deal.probability }}%</span>
    </LDataRow>
    <LDataRow label="Company">
      <CompanyChip v-if="deal.company" :id="deal.company.id" :title="deal.company.title" />
    </LDataRow>
    <LDataRow label="Contacts">
      <span v-if="!deal.contacts.length" class="l-muted">None</span>
      <ul v-else class="deal-props-list">
        <li v-for="c in deal.contacts" :key="c.id"><ContactChip :id="c.id" :title="c.title" /></li>
      </ul>
    </LDataRow>
    <LDataRow label="Owner">
      <span>{{ deal.owner.name }}</span>
      <LButton v-if="canReassign" variant="ghost" size="sm" @click="emit('reassign')"
        >Reassign</LButton
      >
    </LDataRow>
    <LDataRow label="Expected close" :value="formatDateOnly(deal.expectedCloseOn)" />
    <LDataRow v-if="!closed" label="Next activity">
      <span class="deal-signal" :class="`is-${signal.tone}`">{{ signal.text }}</span>
    </LDataRow>
    <LDataRow v-if="!closed" label="Follow-up">
      <span
        v-if="deal.followUpOn"
        class="deal-props-text"
        :class="{ 'deal-due': deal.followUpDue }"
      >
        {{ formatDateOnly(deal.followUpOn)
        }}<template v-if="deal.followUpNote"> · {{ deal.followUpNote }}</template>
      </span>
      <span v-else class="l-muted">None</span>
      <span v-if="canWrite" class="deal-props-actions">
        <LButton variant="ghost" size="sm" @click="emit('followUp')">{{
          deal.followUpOn ? 'Change' : 'Set'
        }}</LButton>
        <LButton v-if="deal.followUpOn" variant="ghost" size="sm" @click="emit('clearFollowUp')"
          >Clear</LButton
        >
      </span>
    </LDataRow>
    <LDataRow v-if="closed" label="Closed" :value="formatDate(deal.closedAt)" />
    <LDataRow
      v-if="deal.stage === 'LOST'"
      label="Lost reason"
      :value="lostReasonLabel(deal.lostReason)"
    />
    <LDataRow v-if="deal.lostNote" label="Lost note" :value="deal.lostNote" />
    <LDataRow label="Last activity" :value="formatDateTime(deal.lastActivityAt)" />
    <LDataRow label="Created" :value="formatDate(deal.createdAt)" />
  </dl>
</template>
