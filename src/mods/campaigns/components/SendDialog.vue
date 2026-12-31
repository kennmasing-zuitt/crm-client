<script setup lang="ts">
import { computed } from 'vue';

import { LButton, LDataRow, LDialog, LSpinner } from '@/components/ui';
import type { SegmentRuleInput } from '@/generated/gql/graphql';
import { useMutation } from '@/lib/async/useMutation';
import { useQuery } from '@/lib/async/useQuery';
import { fetchSegments, previewSegment, ruleInputOf } from '@/mods/segments/public';

import { sendCampaign, type Campaign } from '../campaigns.api';
import { RECIPIENT_CAP } from '../lib/display';

// Send confirm: names the campaign and shows the segment's current contact count (the server
// snapshots those with an email at send, at most 5,000). SEGMENT_EMPTY, CAMPAIGN_STATE and the
// cap come back inline in the server's words.
const props = defineProps<{ open: boolean; campaign: Campaign }>();
const emit = defineEmits<{ close: []; sent: [campaign: Campaign] }>();
const segments = useQuery(fetchSegments, () => (props.open ? {} : null));
const rule = computed<SegmentRuleInput | null>(() => {
  const s = segments.data.value?.find((x) => x.id === props.campaign.segmentId);
  return s ? ruleInputOf(s.rule) : null;
});
const preview = useQuery(previewSegment, () => (props.open ? rule.value : null));
const count = computed(() => preview.data.value?.count);
const send = useMutation(sendCampaign);

async function confirm() {
  const result = await send.run(props.campaign.id, props.campaign.version);
  if (result.ok) emit('sent', result.data);
}
function close() {
  send.reset();
  emit('close');
}
</script>

<template>
  <LDialog
    :open="open"
    :title="`Send ${campaign.name}?`"
    :guarded="send.loading.value"
    @close="close"
  >
    <dl class="l-datarows">
      <LDataRow label="Segment" :value="campaign.segmentName" />
      <LDataRow label="Contacts now">
        <b v-if="count !== undefined" class="l-fig" data-recipient-count>{{
          count.toLocaleString('en-PH')
        }}</b>
        <LSpinner v-else-if="preview.loading.value || segments.loading.value" />
        <span v-else class="l-muted">Not available</span>
      </LDataRow>
      <LDataRow
        label="Recipients"
        :value="`With an email, at most ${RECIPIENT_CAP.toLocaleString('en-PH')}`"
      />
      <LDataRow label="Subject" :value="campaign.subject" />
    </dl>
    <p v-if="preview.error.value" class="l-err" role="alert">{{ preview.error.value.message }}</p>
    <p v-if="send.error.value" class="l-err" role="alert">{{ send.error.value.message }}</p>
    <template #footer>
      <LButton @click="close">Cancel</LButton>
      <LButton variant="primary" :loading="send.loading.value" @click="confirm"
        >Send campaign</LButton
      >
    </template>
  </LDialog>
</template>
