<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';

import { RecordPanels, useCompose, useCrm } from '@/components/crm';
import { LButton, LSpinner, PageHeading, useToast } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import { toGraphqlError } from '@/lib/errors/graphqlError';
import { formatDate, manilaDateKey } from '@/lib/format/dates';
import { onActivityLogged } from '@/mods/activities/public';
import { CompanyChip } from '@/mods/companies/public';
import { ContactChip } from '@/mods/contacts/public';
import { useCan } from '@/mods/roles/public';
import { RecordTimeline } from '@/mods/timeline/public';

import DealActions from '../components/DealActions.vue';
import DealDetails from '../components/DealDetails.vue';
import DealEditors from '../components/DealEditors.vue';
import StageDialogs from '../components/StageDialogs.vue';
import { useStageMove, type MoveRunner } from '../composables/useStageMove';
import { fetchDeal, moveDeal, type Deal } from '../deals.api';
import type { Editor } from '../lib/form';
import { peso } from '../lib/money';
import { STAGE_LABEL } from '../lib/stages';
import '../styles/deal.css';

// Deal record (a1 record pattern): heading with facts and actions; properties | composer slot +
// timeline | company and contacts with the other modules' panels.
const props = defineProps<{ id: string }>();
const can = useCan();
const { panels } = useCrm();
const { push } = useToast();
const today = manilaDateKey();
const query = useQuery(fetchDeal, () => props.id);
const deal = shallowRef<Deal | null>(null);
watch(query.data, (d) => (deal.value = d ?? null), { immediate: true });
const editor = ref<Editor>(null);
const editors = ref<InstanceType<typeof DealEditors> | null>(null);
const record = computed(() => ({ type: 'DEAL' as const, id: props.id }));
const timeline = ref<{ reload: () => Promise<void> } | null>(null);
const { compose } = useCompose();
const composer = computed(() =>
  panels.some((p) => p.area === 'main' && p.types.includes('DEAL') && can(p.requires)),
);

const run: MoveRunner = async (id, stage, _before, lost, closedOn) => {
  if (!deal.value) return false;
  try {
    deal.value = await moveDeal({
      id,
      stage,
      beforeId: null,
      expectedVersion: deal.value.version,
      lostReason: lost?.reason ?? null,
      lostNote: lost?.note ?? null,
      closedOn: closedOn ?? null,
    });
    push({ tone: 'success', text: `${deal.value.title} moved to ${STAGE_LABEL[stage]}` });
    return true;
  } catch (thrown) {
    const failure = toGraphqlError(thrown);
    push({ tone: 'error', text: failure.message });
    if (failure.code === 'VERSION_CONFLICT') void query.refetch();
    return false;
  }
};
const mover = useStageMove(run);

const facts = computed(() => {
  const d = deal.value;
  if (!d) return undefined;
  return [
    { lead: 'Owner', value: d.owner.name },
    { value: STAGE_LABEL[d.stage] },
    { value: peso(d.amount) },
    { lead: 'Last activity', value: formatDate(d.lastActivityAt) },
  ];
});
// The record pages' one reload mechanism (DECISIONS 20): a saved entry refetches facts + timeline.
onActivityLogged(({ record: at }) => {
  if (at.type !== 'DEAL' || at.id !== props.id) return;
  void query.refetch();
  void timeline.value?.reload();
});
</script>

<template>
  <div class="l-page">
    <p v-if="query.error.value" class="l-err" role="alert">{{ query.error.value.message }}</p>
    <LSpinner v-else-if="!deal" />
    <template v-if="deal">
      <PageHeading class="deal-heading" :title="deal.title" :facts="facts" record>
        <template #actions>
          <DealActions
            :deal="deal"
            :can-write="can('deals:write')"
            @move="mover.request(deal, $event)"
            @edit="editor = 'edit'"
          />
          <LButton v-if="composer" variant="primary" @click="compose('call')">Log call</LButton>
        </template>
      </PageHeading>
      <div class="l-record">
        <DealDetails
          :deal="deal"
          :today="today"
          :can-write="can('deals:write')"
          :can-reassign="can('deals:reassign')"
          @reassign="editor = 'reassign'"
          @follow-up="editor = 'followUp'"
          @clear-follow-up="editors?.clear()"
        />
        <div class="l-stack deal-record-main">
          <RecordPanels :record="record" area="main" />
          <RecordTimeline ref="timeline" :key="deal.version" :record="record" />
        </div>
        <div class="l-stack">
          <section class="l-panel-block" aria-label="Company">
            <h2 class="t-section">Company</h2>
            <CompanyChip v-if="deal.company" :id="deal.company.id" :title="deal.company.title" />
          </section>
          <section class="l-panel-block" aria-label="Contacts">
            <h2 class="t-section">
              Contacts <span class="l-count l-fig">{{ deal.contacts.length }}</span>
            </h2>
            <p v-if="!deal.contacts.length" class="l-muted">No contacts</p>
            <ul v-else class="l-stack l-stack-sm">
              <li v-for="c in deal.contacts" :key="c.id">
                <ContactChip :id="c.id" :title="c.title" />
              </li>
            </ul>
          </section>
          <RecordPanels :record="record" area="side" />
        </div>
      </div>
      <DealEditors
        ref="editors"
        v-model:editor="editor"
        :deal="deal"
        :today="today"
        :can-reassign="can('deals:reassign')"
        @saved="deal = $event"
      />
      <StageDialogs :mover="mover" />
    </template>
  </div>
</template>
