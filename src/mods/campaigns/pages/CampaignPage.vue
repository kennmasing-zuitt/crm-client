<script setup lang="ts">
import { computed, ref } from 'vue';

import {
  LButton,
  LDataRow,
  LInput,
  LSelect,
  LTextarea,
  PageHeading,
  useToast,
  type HeadingFact,
} from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import { formatDateTime } from '@/lib/format/dates';
import { useCan } from '@/mods/roles/public';
import { fetchSegments } from '@/mods/segments/public';

import type { Campaign } from '../campaigns.api';
import SendDialog from '../components/SendDialog.vue';
import { LIMITS, STATUS_LABEL } from '../lib/display';
import { useCampaignForm } from '../lib/useCampaignForm';
import '../styles/campaigns.css';

// Campaign editor (/campaigns/new, /campaigns/:id). A DRAFT is edited and saved, then sent with
// a confirm; a QUEUED campaign is final and shows what went to the outbox.
const props = defineProps<{ id?: string }>();
const can = useCan();
const toast = useToast();
const id = computed(() => (props.id && props.id !== 'new' ? props.id : null));
const form = useCampaignForm(id);
const sending = ref(false);
const c = computed(() => form.campaign.value);
const queued = computed(() => c.value?.status === 'QUEUED');
const editable = computed(() => can('campaigns:write') && !queued.value);
const segments = useQuery(fetchSegments, () => (editable.value ? {} : null));
const segmentOptions = computed(() =>
  (segments.data.value ?? []).map((s) => ({ value: s.id, label: s.name })),
);
const errors = computed(() => form.save.fieldErrors.value);

const title = computed(() => {
  if (!id.value) return 'New campaign';
  return c.value?.name ?? (form.loaded.error.value ? 'Campaign' : 'Loading');
});
const facts = computed<HeadingFact[] | undefined>(() => {
  if (!c.value) return undefined;
  const out: HeadingFact[] = [
    { value: STATUS_LABEL[c.value.status] },
    { lead: 'Segment', value: c.value.segmentName },
  ];
  if (c.value.recipientCount != null)
    out.push({ value: c.value.recipientCount, label: 'recipients' });
  if (c.value.queuedAt) out.push({ lead: 'Queued', value: formatDateTime(c.value.queuedAt) });
  return out;
});
function sent(next: Campaign) {
  sending.value = false;
  form.adopt(next);
  toast.push({
    tone: 'success',
    text: `${next.name} queued for ${next.recipientCount ?? 0} recipients`,
  });
}
</script>

<template>
  <div class="l-page">
    <PageHeading :title="title" :facts="facts" :record="Boolean(id)">
      <template v-if="editable" #actions>
        <LButton
          :variant="c && can('campaigns:send') ? 'secondary' : 'primary'"
          :disabled="!form.dirty.value || !form.complete.value"
          :loading="form.save.loading.value"
          @click="form.submit()"
        >
          Save
        </LButton>
        <LButton
          v-if="c && can('campaigns:send')"
          variant="primary"
          :disabled="form.dirty.value"
          @click="sending = true"
        >
          Send
        </LButton>
      </template>
    </PageHeading>
    <p v-if="form.loaded.error.value" class="l-err" role="alert">
      {{ form.loaded.error.value.message }}
    </p>
    <form
      v-if="editable && (!id || c)"
      class="l-stack l-form"
      novalidate
      @submit.prevent="form.submit()"
    >
      <LInput
        v-model="form.draft.value.name"
        label="Name"
        :maxlength="LIMITS.name"
        :error="errors.name"
      />
      <LSelect
        v-model="form.draft.value.segmentId"
        label="Segment"
        :options="segmentOptions"
        :error="errors.segmentId"
      />
      <LInput
        v-model="form.draft.value.subject"
        label="Subject"
        :maxlength="LIMITS.subject"
        :error="errors.subject"
      />
      <LTextarea
        v-model="form.draft.value.bodyText"
        label="Message"
        :rows="10"
        :maxlength="LIMITS.bodyText"
        :error="errors.bodyText"
      />
      <p v-if="segments.error.value" class="l-err" role="alert">
        {{ segments.error.value.message }}
      </p>
      <p v-if="form.message.value" class="l-err" role="alert">{{ form.message.value }}</p>
    </form>
    <section v-else-if="c" class="l-stack l-form" aria-label="Campaign">
      <dl class="l-datarows">
        <LDataRow label="Segment" :value="c.segmentName" />
        <LDataRow label="Subject" :value="c.subject" />
        <LDataRow label="Status" :value="STATUS_LABEL[c.status]" />
        <LDataRow
          v-if="c.recipientCount != null"
          label="Recipients"
          :value="c.recipientCount.toLocaleString('en-PH')"
        />
        <LDataRow label="Updated" :value="formatDateTime(c.updatedAt)" />
      </dl>
      <section class="l-stack l-stack-sm" aria-labelledby="cp-body">
        <h2 id="cp-body" class="t-section">Message</h2>
        <p class="cp-body">{{ c.bodyText }}</p>
      </section>
    </section>
    <SendDialog
      v-if="c && editable"
      :open="sending"
      :campaign="c"
      @close="sending = false"
      @sent="sent"
    />
  </div>
</template>
