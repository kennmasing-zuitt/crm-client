<script setup lang="ts">
import { Plus, Search } from 'lucide-vue-next';
import { computed, ref, watch } from 'vue';

import {
  LButton,
  LChip,
  LFilterBar,
  LInput,
  LPager,
  LSegmented,
  LSelect,
  LTable,
  PageHeading,
  type Column,
} from '@/components/ui';
import type { AccountStatus, RoleKey } from '@/generated/gql/graphql';
import { useQuery } from '@/lib/async/useQuery';
import { formatDateTime } from '@/lib/format/dates';
import { familyFirst } from '@/lib/format/names';
import { ROLE_KEYS, roleOptions, useCan } from '@/mods/roles/public';

import { LIMITS, statusBadge } from '../lib/display';
import { fetchAccounts } from '../users.api';

const PAGE_SIZE = 20;
const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'DISABLED', label: 'Disabled' },
];
const ROLE_FILTER = [{ value: '', label: 'All roles' }, ...roleOptions()];
const COLUMNS: Column[] = [
  { key: 'name', label: 'Name' },
  { key: 'roleLabel', label: 'Role' },
  { key: 'email', label: 'Email', wide: true },
  { key: 'totp', label: 'Authenticator', wide: true },
  { key: 'lastSignIn', label: 'Last sign-in', wide: true },
  { key: 'status', label: 'Status' },
];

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

interface Row {
  id: string;
  name: string;
  roleLabel: string;
  email: string;
  totp: string;
  lastSignIn: string;
  status: ReturnType<typeof statusBadge>;
}
const rows = computed<Row[]>(() =>
  (paged.data.value?.items ?? []).map((account) => ({
    id: account.id,
    name: familyFirst(account.name),
    roleLabel: account.roleLabel,
    email: account.email,
    totp: account.totpEnrolled ? 'Enrolled' : 'Not set up',
    lastSignIn: account.lastSignInAt ? formatDateTime(account.lastSignInAt) : 'Never',
    status: statusBadge(account),
  })),
);
const total = computed(() => paged.data.value?.total ?? 0);
const facts = computed(() =>
  paged.data.value ? `${total.value.toLocaleString('en-PH')} accounts` : undefined,
);
const summary = computed(() => {
  const first = (page.value - 1) * PAGE_SIZE + 1;
  const last = Math.min(page.value * PAGE_SIZE, total.value);
  return `${first}–${last} of ${total.value.toLocaleString('en-PH')}`;
});
const empty = computed(() => (paged.loading.value ? 'Loading' : 'No accounts'));
const asRow = (row: unknown) => row as Row;
</script>

<template>
  <div class="l-page">
    <PageHeading title="Accounts" :facts="facts">
      <template v-if="can('users:manage')" #actions>
        <RouterLink v-slot="{ navigate }" to="/admin/accounts/new" custom>
          <LButton variant="primary" :icon="Plus" @click="navigate">New account</LButton>
        </RouterLink>
      </template>
    </PageHeading>
    <form role="search" novalidate @submit.prevent>
      <LFilterBar label="Account filters">
        <div class="l-field-narrow">
          <LInput
            v-model="search"
            aria-label="Search accounts"
            type="search"
            size="sm"
            :icon="Search"
            :maxlength="LIMITS.search"
          />
        </div>
        <LSelect v-model="role" aria-label="Role" size="sm" :options="ROLE_FILTER" />
        <template #end>
          <LSegmented v-model="status" label="Status" :options="STATUS_OPTIONS" />
        </template>
      </LFilterBar>
    </form>
    <p v-if="paged.error.value" class="l-err" role="alert">{{ paged.error.value.message }}</p>
    <LTable
      :columns="COLUMNS"
      :rows="rows"
      :row-key="(row) => asRow(row).id"
      :row-to="(row) => `/admin/accounts/${asRow(row).id}`"
      :empty="empty"
      label="Accounts"
    >
      <template #cell-totp="{ row }">
        <span :class="{ 'l-muted': asRow(row).totp !== 'Enrolled' }">{{ asRow(row).totp }}</span>
      </template>
      <template #cell-status="{ row }">
        <LChip :tone="asRow(row).status.tone">{{ asRow(row).status.label }}</LChip>
      </template>
    </LTable>
    <LPager
      v-if="total > PAGE_SIZE"
      v-model:page="page"
      :page-count="Math.ceil(total / PAGE_SIZE)"
      :summary="summary"
    />
  </div>
</template>
