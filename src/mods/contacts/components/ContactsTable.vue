<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';

import { LButton, LChip, LTable, type Column } from '@/components/ui';
import { formatDate } from '@/lib/format/dates';

import type { Contact } from '../contacts.api';
import { formatPhone } from '@/mods/companies/public';

import { LIFECYCLE_LABEL, LIFECYCLE_TONE, type Tone } from '../lib/display';

// The contacts table: 36 px rows (32 with the switch), the row opens the record, "Log call" at
// the row end opens the record with the composer on Call (two clicks to a logged call).
const props = defineProps<{
  contacts: readonly Contact[];
  compact: boolean;
  loading: boolean;
  canLog: boolean;
}>();
const router = useRouter();

const COLUMNS: Column[] = [
  { key: 'name', label: 'Name' },
  { key: 'company', label: 'Company', wide: true },
  { key: 'email', label: 'Email', wide: true, narrow: true },
  { key: 'phone', label: 'Phone', wide: true },
  { key: 'owner', label: 'Owner', wide: true },
  { key: 'lifecycle', label: 'Lifecycle' },
  { key: 'lastActivity', label: 'Last activity', wide: true },
];

interface Row {
  id: string;
  name: string;
  company: string;
  companyId: string | null;
  email: string;
  phone: string;
  owner: string;
  lifecycle: string;
  tone: Tone;
  lastActivity: string;
}
const rows = computed<Row[]>(() =>
  props.contacts.map((c) => ({
    id: c.id,
    name: c.name.display,
    company: c.company?.title ?? '',
    companyId: c.company?.id ?? null,
    email: c.email ?? '',
    phone: formatPhone(c.phone),
    owner: c.owner.name,
    lifecycle: LIFECYCLE_LABEL[c.lifecycle],
    tone: LIFECYCLE_TONE[c.lifecycle],
    lastActivity: c.lastActivityAt ? formatDate(c.lastActivityAt) : 'None',
  })),
);
const asRow = (row: unknown) => row as Row;
const logCall = (row: unknown) =>
  router.push({ path: `/contacts/${asRow(row).id}`, query: { compose: 'call' } });
</script>

<template>
  <LTable
    :columns="COLUMNS"
    :rows="rows"
    :row-key="(row) => asRow(row).id"
    :row-to="(row) => `/contacts/${asRow(row).id}`"
    :empty="loading ? 'Loading' : 'No contacts'"
    :compact="compact"
    label="Contacts"
  >
    <template #cell-company="{ row }">
      <RouterLink v-if="asRow(row).companyId" :to="`/companies/${asRow(row).companyId}`">
        {{ asRow(row).company }}
      </RouterLink>
    </template>
    <template #cell-lifecycle="{ row }">
      <LChip :tone="asRow(row).tone">{{ asRow(row).lifecycle }}</LChip>
    </template>
    <template #cell-lastActivity="{ row }">
      <span :class="{ 'l-muted': asRow(row).lastActivity === 'None' }">
        {{ asRow(row).lastActivity }}
      </span>
    </template>
    <template v-if="canLog" #actions="{ row }">
      <LButton size="sm" @click="logCall(row)">Log call</LButton>
    </template>
  </LTable>
</template>
