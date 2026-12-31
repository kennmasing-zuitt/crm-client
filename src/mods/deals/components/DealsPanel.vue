<script setup lang="ts">
import { computed } from 'vue';

import { LChip, LSpinner } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import type { RecordRefLike } from '@/lib/registry/types';

import { fetchDeals } from '../deals.api';
import { pesoWhole } from '../lib/money';
import { STAGE_LABEL } from '../lib/stages';
import DealChip from './DealChip.vue';

// The Deals panel on contact and company records: the linked deals the reader may see, newest
// stage change first, each with its stage and amount. Until the list arrives: the spinner and no
// count (a 0 would claim there are none).
const props = defineProps<{ record: RecordRefLike }>();
const query = useQuery(fetchDeals, () => ({
  filter:
    props.record.type === 'COMPANY'
      ? { companyId: props.record.id }
      : { contactId: props.record.id },
  first: 20,
}));
const items = computed(() => query.data.value?.items ?? []);
const total = computed(() => query.data.value?.total ?? 0);
const tone = (stage: string) =>
  stage === 'WON' ? 'success' : stage === 'LOST' ? 'closed' : 'neutral';
</script>

<template>
  <h2 class="t-section">
    Deals <span v-if="query.data.value" class="l-count l-fig">{{ total }}</span>
  </h2>
  <p v-if="query.error.value" class="l-err" role="alert">{{ query.error.value.message }}</p>
  <LSpinner v-else-if="!query.data.value" />
  <p v-else-if="!items.length" class="l-muted">No deals</p>
  <ul v-else class="l-stack l-stack-sm deals-panel">
    <li v-for="d in items" :key="d.id" class="l-row">
      <DealChip :id="d.id" :title="d.title" />
      <LChip :tone="tone(d.stage)">{{ STAGE_LABEL[d.stage] }}</LChip>
      <span class="l-row-end l-fig">{{ pesoWhole(d.amount) }}</span>
    </li>
  </ul>
</template>
