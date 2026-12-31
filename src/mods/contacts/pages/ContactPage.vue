<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import { RecordPanels, useCompose, useCrm } from '@/components/crm';
import { LSpinner, PageHeading, useToast, type HeadingFact } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import { formatDateTime } from '@/lib/format/dates';
import { onActivityLogged } from '@/mods/activities/public';
import { RecordActions } from '@/mods/companies/public';
import { RecordTimeline } from '@/mods/timeline/public';

import ContactArchiveDialog from '../components/ContactArchiveDialog.vue';
import ContactFormDialog from '../components/ContactFormDialog.vue';
import ContactProperties from '../components/ContactProperties.vue';
import { type Contact, fetchContact } from '../contacts.api';
import { LIFECYCLE_LABEL } from '../lib/display';

// a1 contact.html: heading + facts + header actions; properties | composer + timeline |
// associations (Company, Deals, Tickets, Contacts at company — panels in registry order).
const props = defineProps<{ id: string }>();
const router = useRouter();
const { can } = useCrm();
const toast = useToast();
const { compose } = useCompose();

const query = useQuery(fetchContact, () => props.id);
const contact = computed<Contact | undefined>(() =>
  query.data.value?.id === props.id ? query.data.value : undefined,
);
const record = computed(() => ({ type: 'CONTACT' as const, id: props.id }));
const timeline = ref<{ reload: () => Promise<void> } | null>(null);

const facts = computed<HeadingFact[]>(() => {
  const c = contact.value;
  if (!c) return [];
  const out: HeadingFact[] = [];
  if (c.company)
    out.push({ lead: c.jobTitle ? `${c.jobTitle},` : undefined, value: c.company.title });
  else if (c.jobTitle) out.push({ value: c.jobTitle });
  out.push({ lead: 'Owner', value: c.owner.name });
  out.push({ lead: 'Lifecycle', value: LIFECYCLE_LABEL[c.lifecycle] });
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
function saved(next: Contact) {
  editing.value = false;
  query.data.value = next;
  toast.push({ tone: 'success', text: 'Contact saved' });
  void timeline.value?.reload();
}
function archived() {
  archiving.value = false;
  toast.push({ tone: 'success', text: `${contact.value?.name.display ?? 'Contact'} archived` });
  void router.push('/contacts');
}
</script>

<template>
  <div class="l-page">
    <template v-if="contact">
      <PageHeading :title="contact.name.display" :facts="facts" record>
        <template #actions>
          <RecordActions
            noun="contact"
            :can-log="can('activities:write')"
            :can-write="can('contacts:write')"
            @compose="compose"
            @edit="editing = true"
            @archive="archiving = true"
          />
        </template>
      </PageHeading>
      <div class="l-record">
        <ContactProperties :contact="contact" />
        <div class="l-stack">
          <RecordPanels :record="record" area="main" />
          <RecordTimeline ref="timeline" :record="record" />
        </div>
        <RecordPanels :record="record" />
      </div>
      <ContactFormDialog
        :open="editing"
        :contact="contact"
        :with-owner="can('deals:reassign')"
        @close="editing = false"
        @saved="saved"
      />
      <ContactArchiveDialog
        :open="archiving"
        :contact="contact"
        @close="archiving = false"
        @archived="archived"
      />
    </template>
    <template v-else-if="query.error.value">
      <PageHeading title="Contact" record />
      <p class="l-err" role="alert">{{ query.error.value.message }}</p>
    </template>
    <LSpinner v-else />
  </div>
</template>
