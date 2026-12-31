<script setup lang="ts">
import { LChip, LDataRow } from '@/components/ui';
import { formatDateTime } from '@/lib/format/dates';

import type { Campaign } from '../campaigns.api';
import { STATUS_LABEL, statusTone } from '../lib/display';
import '../styles/campaigns.css';

// A campaign that can no longer change (queued, or read without campaigns:write): what was sent.
defineProps<{ campaign: Campaign }>();
</script>

<template>
  <section class="l-stack l-form" aria-label="Campaign">
    <dl class="l-datarows">
      <LDataRow label="Segment" :value="campaign.segmentName" />
      <LDataRow label="Subject" :value="campaign.subject" />
      <LDataRow label="Status">
        <LChip :tone="statusTone(campaign.status)">{{ STATUS_LABEL[campaign.status] }}</LChip>
      </LDataRow>
      <LDataRow
        v-if="campaign.recipientCount != null"
        label="Recipients"
        :value="campaign.recipientCount.toLocaleString('en-PH')"
      />
      <LDataRow label="Updated" :value="formatDateTime(campaign.updatedAt)" />
    </dl>
    <section class="l-stack l-stack-sm" aria-labelledby="cp-body">
      <h2 id="cp-body" class="t-section">Message</h2>
      <p class="cp-body">{{ campaign.bodyText }}</p>
    </section>
  </section>
</template>
