<script setup lang="ts">
import { Plus, Search } from 'lucide-vue-next';
import { computed, ref, watch } from 'vue';

import { LButton, LEmpty, LInput, LPager, LSegmented, LSelect, LSpinner } from '@/components/ui';
import type { AccountStatus, RoleKey } from '@/generated/gql/graphql';
import { useQuery } from '@/lib/async/useQuery';
import { useCan } from '@/mods/roles/can';
import { ROLE_KEYS, roleOptions } from '@/mods/roles/labels';

import AccountsTable from '../components/AccountsTable.vue';
import { LIMITS } from '../lib/display';
import { fetchAccounts } from '../users.api';

const PAGE_SIZE = 20;
const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'DISABLED', label: 'Disabled' },
];
const ROLE_FILTER = [{ value: '', label: 'All roles' }, ...roleOptions()];

const can = useCan();

const role = ref('');
const status = ref('ALL');
const search = ref('');
const term = ref('');
const page = ref(1);

let timer: ReturnType<typeof setTimeout> | undefined;
watch(search, (value) => {
  clearTimeout(timer);
  timer = setTimeout(() => (term.value = value.trim()), 250);
});
watch([role, status, term], () => (page.value = 1));

const STATUSES: Record<string, AccountStatus | null> = { ACTIVE: 'ACTIVE', DISABLED: 'DISABLED' };
const roleKeyOf = (value: string): RoleKey | null => ROLE_KEYS.find((key) => key === value) ?? null;
const paged = useQuery(fetchAccounts, () => ({
  filter: {
    search: term.value || null,
    status: STATUSES[status.value] ?? null,
    roleKey: roleKeyOf(role.value),
  },
  page: page.value,
  pageSize: PAGE_SIZE,
}));

const rows = computed(() => paged.data.value?.items ?? []);
const total = computed(() => paged.data.value?.total ?? 0);
const summary = computed(() => {
  const first = (page.value - 1) * PAGE_SIZE + 1;
  const last = Math.min(page.value * PAGE_SIZE, total.value);
  return `${first}-${last} of ${total.value.toLocaleString('en-PH')}`;
});
</script>

<template>
  <div class="l-page">
    <header class="l-page-head">
      <h1>Accounts</h1>
      <span v-if="paged.data.value" class="l-count">{{ total.toLocaleString('en-PH') }}</span>
      <div v-if="can('users:manage')" class="l-end">
        <RouterLink v-slot="{ navigate }" to="/admin/accounts/new" custom>
          <LButton variant="primary" :icon="Plus" @click="navigate">New account</LButton>
        </RouterLink>
      </div>
    </header>
    <form class="accounts-filters" role="search" novalidate @submit.prevent>
      <LInput
        v-model="search"
        label="Name or email"
        type="search"
        inputmode="search"
        :icon="Search"
        :maxlength="LIMITS.search"
      />
      <LSelect v-model="role" label="Role" :options="ROLE_FILTER" />
      <div class="l-field">
        <span class="l-field-label">Status</span>
        <LSegmented v-model="status" label="Status" :options="STATUS_OPTIONS" />
      </div>
    </form>
    <div class="l-panel">
      <AccountsTable :accounts="rows" />
      <p v-if="paged.error.value" class="l-err accounts-note" role="alert">
        {{ paged.error.value.message }}
      </p>
      <div v-else-if="!rows.length && paged.loading.value" class="accounts-note">
        <LSpinner />
      </div>
      <LEmpty v-else-if="!rows.length" text="No accounts." />
    </div>
    <LPager
      v-if="total > PAGE_SIZE"
      v-model:page="page"
      :page-count="Math.ceil(total / PAGE_SIZE)"
      :summary="summary"
    />
  </div>
</template>

<style scoped>
.accounts-filters {
  display: grid;
  grid-template-columns: minmax(0, 392px) minmax(0, 220px) auto;
  justify-content: start;
  gap: 12px 16px;
  padding-bottom: 16px;
}
.accounts-note {
  padding: 12px 24px;
}
@media (max-width: 760px) {
  .accounts-filters {
    grid-template-columns: minmax(0, 1fr);
  }
  .accounts-note {
    padding: 12px;
  }
}
</style>
