<script setup lang="ts">
import { Plus } from 'lucide-vue-next';
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { useCrm } from '@/components/crm';
import type { OwnerOption } from '@/components/crm/keys';
import { LButton, LTabs, PageHeading, useToast } from '@/components/ui';
import type { HeadingFact } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import { useSession } from '@/mods/auth/public';
import { CursorPager, fetchCompany, rangeOf, useCursorList } from '@/mods/companies/public';

import ContactFilters from '../components/ContactFilters.vue';
import ContactFormDialog from '../components/ContactFormDialog.vue';
import ContactsTable from '../components/ContactsTable.vue';
import { type Contact, countContacts, fetchContacts } from '../contacts.api';
import {
  type ContactListState,
  filterOf,
  isContactView,
  queryFromState,
  sortOf,
  stateFromQuery,
  VIEWS,
} from '../lib/views';

const PAGE_SIZE = 20;
const ROWS_KEY = 'crm.contacts.rows';

const route = useRoute();
const router = useRouter();
const { can, loadOwners } = useCrm();
const { me } = useSession();
const toast = useToast();

const state = computed(() => stateFromQuery(route.query));
const meId = computed(() => me.value?.id ?? null);
const list = useCursorList(
  fetchContacts,
  () => ({ filter: filterOf(state.value, meId.value), sort: sortOf(state.value) }),
  PAGE_SIZE,
);
const counts = useQuery(
  async (id: string | null) => {
    const [all, mine] = await Promise.all([
      countContacts({}),
      id ? countContacts({ ownerId: id }) : 0,
    ]);
    return { all, mine };
  },
  () => meId.value,
);

function change(patch: Partial<ContactListState>) {
  void router.replace({ query: queryFromState({ ...state.value, ...patch }) });
}
const view = computed({
  get: () => state.value.view,
  set: (key: string) => change({ view: isContactView(key) ? key : 'all' }),
});
const tabs = computed(() =>
  VIEWS.map((v) => ({
    key: v.key,
    label: v.label,
    // Recently active is an order of the whole list, not a subset: no count of its own.
    count: v.key !== 'recent' && counts.data.value ? counts.data.value[v.key] : undefined,
  })),
);

const rows = ref(localStorage.getItem(ROWS_KEY) === '32' ? '32' : '36');
watch(rows, (value) => localStorage.setItem(ROWS_KEY, value));

const owners = ref<OwnerOption[]>([]);
onMounted(async () => {
  if (!can('deals:reassign')) return;
  owners.value = await loadOwners().catch(() => []);
});

const items = computed<readonly Contact[]>(() => list.query.data.value?.items ?? []);
const total = computed(() => list.query.data.value?.total ?? 0);
const companyFilter = useQuery(fetchCompany, () => state.value.companyId);
const companyTitle = computed(() =>
  companyFilter.data.value?.id === state.value.companyId ? companyFilter.data.value.name : null,
);
const facts = computed<HeadingFact[] | undefined>(() => {
  const all = counts.data.value?.all;
  if (all === undefined) return undefined;
  const out: HeadingFact[] = [{ value: all, label: all === 1 ? 'contact' : 'contacts' }];
  if (list.query.data.value && total.value !== all)
    out.push({ value: total.value, label: 'in this view' });
  return out;
});
const countLabel = computed(() =>
  list.query.data.value ? `${total.value.toLocaleString('en-PH')} contacts` : '',
);

const adding = ref(false);
function added(contact: Contact) {
  adding.value = false;
  toast.push({ tone: 'success', text: `${contact.name.display} added` });
  void counts.refetch();
  void router.push(`/contacts/${contact.id}`);
}
</script>

<template>
  <div class="l-page">
    <PageHeading title="Contacts" :facts="facts">
      <template v-if="can('contacts:write')" #actions>
        <LButton variant="primary" :icon="Plus" @click="adding = true">Add contact</LButton>
      </template>
    </PageHeading>
    <LTabs v-model="view" :tabs="tabs" label="Saved views" />
    <ContactFilters
      v-model:rows="rows"
      :state="state"
      :owners="owners"
      :company-title="companyTitle"
      :count="countLabel"
      @change="change"
    />
    <p v-if="list.query.error.value" class="l-err" role="alert">
      {{ list.query.error.value.message }}
    </p>
    <ContactsTable
      :contacts="items"
      :compact="rows === '32'"
      :loading="list.query.loading.value && !list.query.data.value"
      :can-log="can('activities:write')"
    />
    <CursorPager
      v-if="total > PAGE_SIZE"
      :summary="rangeOf(list.page.value, PAGE_SIZE, total)"
      :page="list.page.value"
      :page-count="list.pageCount.value"
      :loading="list.query.loading.value"
      @previous="list.previous"
      @next="list.next"
    />
    <ContactFormDialog
      :open="adding"
      :with-owner="can('deals:reassign')"
      @close="adding = false"
      @saved="added"
    />
  </div>
</template>
