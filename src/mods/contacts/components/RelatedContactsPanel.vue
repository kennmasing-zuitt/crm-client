<script setup lang="ts">
import { computed } from 'vue';

import { LTable, type Column } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import type { RecordRefLike } from '@/lib/registry/types';

import { fetchContact, fetchContacts } from '../contacts.api';

// "Contacts" on a company page; "Contacts at company" on a contact page (the other people at
// that contact's company). Ten rows; the count links to the full filtered list.
const props = defineProps<{ record: RecordRefLike }>();
const LIMIT = 10;
// One column (name, job title right) so the 304 px pane never scrolls sideways.
const COLUMNS: Column[] = [{ key: 'name', label: 'Name' }];

const self = useQuery(fetchContact, () =>
  props.record.type === 'CONTACT' ? props.record.id : null,
);
const companyId = computed(() => {
  if (props.record.type === 'COMPANY') return props.record.id;
  return self.data.value?.id === props.record.id ? (self.data.value.company?.id ?? null) : null;
});
const list = useQuery(fetchContacts, () =>
  companyId.value
    ? {
        filter: { filter: { companyId: companyId.value }, sort: 'NAME_ASC' as const },
        cursor: null,
        first: LIMIT + 1,
      }
    : null,
);
const others = computed(() =>
  (list.data.value?.items ?? [])
    .filter((c) => c.id !== props.record.id)
    .slice(0, LIMIT)
    .map((c) => ({ id: c.id, name: c.name.display, jobTitle: c.jobTitle ?? '' })),
);
const count = computed(() => {
  const total = list.data.value?.total ?? 0;
  return props.record.type === 'CONTACT' && self.data.value ? Math.max(total - 1, 0) : total;
});
const title = computed(() =>
  props.record.type === 'COMPANY' ? 'Contacts' : 'Contacts at company',
);
const error = computed(() => self.error.value?.message ?? list.error.value?.message ?? '');
const asRow = (row: unknown) => row as { id: string; name: string; jobTitle: string };
</script>

<template>
  <template v-if="record.type === 'COMPANY' || companyId">
    <h2 class="t-section">
      {{ title }}
      <RouterLink
        v-if="companyId && count"
        class="l-count"
        :to="{ path: '/contacts', query: { company: companyId } }"
        :aria-label="`All ${count} contacts at this company`"
        >{{ count }}</RouterLink
      >
    </h2>
    <p v-if="error" class="l-err" role="alert">{{ error }}</p>
    <LTable
      v-else
      :columns="COLUMNS"
      :rows="others"
      :row-key="(row) => asRow(row).id"
      :row-to="(row) => `/contacts/${asRow(row).id}`"
      :empty="list.loading.value ? 'Loading' : 'No contacts'"
      :label="title"
      compact
    >
      <template #cell-name="{ row }">
        <span class="l-row l-row-nowrap">
          <RouterLink class="l-truncate" :to="`/contacts/${asRow(row).id}`">{{
            asRow(row).name
          }}</RouterLink>
          <span v-if="asRow(row).jobTitle" class="t-meta l-row-end l-truncate">{{
            asRow(row).jobTitle
          }}</span>
        </span>
      </template>
    </LTable>
  </template>
</template>
