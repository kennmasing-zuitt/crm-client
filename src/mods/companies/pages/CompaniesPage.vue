<script setup lang="ts">
import { Plus } from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { useCrm } from '@/components/crm';
import type { OwnerOption } from '@/components/crm/keys';
import { LButton, LTabs, PageHeading, useToast } from '@/components/ui';
import type { HeadingFact } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import { useSession } from '@/mods/auth/public';

import { type Company, countCompanies, fetchCompanies } from '../companies.api';
import CompaniesTable from '../components/CompaniesTable.vue';
import CompanyFilters from '../components/CompanyFilters.vue';
import CompanyFormDialog from '../components/CompanyFormDialog.vue';
import CursorPager from '../components/CursorPager.vue';
import { useCursorList } from '../lib/useCursorList';
import {
  type CompanyListState,
  filterOf,
  isCompanyView,
  queryFromState,
  rangeOf,
  sortOf,
  stateFromQuery,
  VIEWS,
} from '../lib/views';

const PAGE_SIZE = 20;

const route = useRoute();
const router = useRouter();
const { can, loadOwners } = useCrm();
const { me } = useSession();
const toast = useToast();

const state = computed(() => stateFromQuery(route.query));
const meId = computed(() => me.value?.id ?? null);
const list = useCursorList(
  fetchCompanies,
  () => ({ filter: filterOf(state.value, meId.value), sort: sortOf(state.value) }),
  PAGE_SIZE,
);
const counts = useQuery(
  async (id: string | null) => {
    const [all, mine] = await Promise.all([
      countCompanies({}),
      id ? countCompanies({ ownerId: id }) : 0,
    ]);
    return { all, mine };
  },
  () => meId.value,
);

function change(patch: Partial<CompanyListState>) {
  void router.replace({ query: queryFromState({ ...state.value, ...patch }) });
}
const view = computed({
  get: () => state.value.view,
  set: (key: string) => change({ view: isCompanyView(key) ? key : 'all' }),
});
const tabs = computed(() =>
  VIEWS.map((v) => ({
    key: v.key,
    label: v.label,
    // Recently active is an order of the whole list, not a subset: no count of its own.
    count: v.key !== 'recent' && counts.data.value ? counts.data.value[v.key] : undefined,
  })),
);

const owners = ref<OwnerOption[]>([]);
onMounted(async () => {
  if (!can('deals:reassign')) return;
  owners.value = await loadOwners().catch(() => []);
});

const items = computed<readonly Company[]>(() => list.query.data.value?.items ?? []);
const total = computed(() => list.query.data.value?.total ?? 0);
const facts = computed<HeadingFact[] | undefined>(() => {
  const all = counts.data.value?.all;
  if (all === undefined) return undefined;
  const out: HeadingFact[] = [{ value: all, label: all === 1 ? 'company' : 'companies' }];
  if (list.query.data.value && total.value !== all)
    out.push({ value: total.value, label: 'in this view' });
  return out;
});
const countLabel = computed(() =>
  list.query.data.value ? `${total.value.toLocaleString('en-PH')} companies` : '',
);

const adding = ref(false);
function added(company: Company) {
  adding.value = false;
  toast.push({ tone: 'success', text: `${company.name} added` });
  void counts.refetch();
  void router.push(`/companies/${company.id}`);
}
</script>

<template>
  <div class="l-page">
    <PageHeading title="Companies" :facts="facts">
      <template v-if="can('companies:write')" #actions>
        <LButton variant="primary" :icon="Plus" @click="adding = true">Add company</LButton>
      </template>
    </PageHeading>
    <LTabs v-model="view" :tabs="tabs" label="Saved views" />
    <CompanyFilters :state="state" :owners="owners" :count="countLabel" @change="change" />
    <p v-if="list.query.error.value" class="l-err" role="alert">
      {{ list.query.error.value.message }}
    </p>
    <CompaniesTable
      :companies="items"
      :loading="list.query.loading.value && !list.query.data.value"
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
    <CompanyFormDialog
      :open="adding"
      :with-owner="can('deals:reassign')"
      @close="adding = false"
      @saved="added"
    />
  </div>
</template>
