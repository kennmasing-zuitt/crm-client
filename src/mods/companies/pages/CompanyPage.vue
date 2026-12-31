<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import { RecordPanels, useCompose, useCrm } from '@/components/crm';
import { LSpinner, PageHeading, useToast, type HeadingFact } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import { formatDateTime } from '@/lib/format/dates';
import { onActivityLogged } from '@/mods/activities/public';
import { RecordTimeline } from '@/mods/timeline/public';

import { type Company, fetchCompany } from '../companies.api';
import CompanyArchiveDialog from '../components/CompanyArchiveDialog.vue';
import CompanyFormDialog from '../components/CompanyFormDialog.vue';
import CompanyProperties from '../components/CompanyProperties.vue';
import RecordActions from '../components/RecordActions.vue';
import { INDUSTRY_LABEL, SIZE_LABEL } from '../lib/display';
import { placeOf } from '../lib/format';

// Same pattern as the contact page: heading + facts + header actions; properties | composer +
// timeline | associations (Contacts, Deals, Tickets — panels in registry order).
const props = defineProps<{ id: string }>();
const router = useRouter();
const { can } = useCrm();
const toast = useToast();
const { compose } = useCompose();

const query = useQuery(fetchCompany, () => props.id);
const company = computed<Company | undefined>(() =>
  query.data.value?.id === props.id ? query.data.value : undefined,
);
const record = computed(() => ({ type: 'COMPANY' as const, id: props.id }));
const timeline = ref<{ reload: () => Promise<void> } | null>(null);

const facts = computed<HeadingFact[]>(() => {
  const c = company.value;
  if (!c) return [];
  const out: HeadingFact[] = [];
  if (c.industry) out.push({ value: INDUSTRY_LABEL[c.industry] });
  if (c.size) out.push({ value: SIZE_LABEL[c.size], label: 'employees' });
  const place = placeOf(c.city, c.province);
  if (place) out.push({ value: place });
  out.push({ lead: 'Owner', value: c.owner.name });
  if (c.lastActivityAt)
    out.push({ lead: 'Last activity', value: formatDateTime(c.lastActivityAt) });
  return out;
});

// One reload mechanism for every record page (DECISIONS 20): the activities module announces each
// entry its composer (or follow-up prompt) saved; the page refetches its facts and its timeline.
onActivityLogged(({ record: at }) => {
  if (at.type !== record.value.type || at.id !== record.value.id) return;
  void query.refetch();
  void timeline.value?.reload();
});

const editing = ref(false);
const archiving = ref(false);
function saved(next: Company) {
  editing.value = false;
  query.data.value = next;
  toast.push({ tone: 'success', text: 'Company saved' });
  void timeline.value?.reload();
}
function archived() {
  archiving.value = false;
  toast.push({ tone: 'success', text: `${company.value?.name ?? 'Company'} archived` });
  void router.push('/companies');
}
</script>

<template>
  <div class="l-page">
    <template v-if="company">
      <PageHeading :title="company.name" :facts="facts" record>
        <template #actions>
          <RecordActions
            noun="company"
            :can-log="can('activities:write')"
            :can-write="can('companies:write')"
            @compose="compose"
            @edit="editing = true"
            @archive="archiving = true"
          />
        </template>
      </PageHeading>
      <div class="l-record">
        <CompanyProperties :company="company" />
        <div class="l-stack">
          <RecordPanels :record="record" area="main" />
          <RecordTimeline ref="timeline" :record="record" />
        </div>
        <RecordPanels :record="record" />
      </div>
      <CompanyFormDialog
        :open="editing"
        :company="company"
        :with-owner="can('deals:reassign')"
        @close="editing = false"
        @saved="saved"
      />
      <CompanyArchiveDialog
        :open="archiving"
        :company="company"
        @close="archiving = false"
        @archived="archived"
      />
    </template>
    <template v-else-if="query.error.value">
      <PageHeading title="Company" record />
      <p class="l-err" role="alert">{{ query.error.value.message }}</p>
    </template>
    <LSpinner v-else />
  </div>
</template>
