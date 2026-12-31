<script setup lang="ts">
import { ref } from 'vue';

import {
  LButton,
  LEmpty,
  LFilterBar,
  LPager,
  LSegmented,
  LTable,
  type Column,
} from '../components/ui';
import { KIT_CONTACTS } from './fixtures';

const columns: Column[] = [
  { key: 'name', label: 'Name' },
  { key: 'company', label: 'Company' },
  { key: 'city', label: 'City', wide: true },
  { key: 'deals', label: 'Open deals', numeric: true },
  { key: 'value', label: 'Pipeline value', numeric: true },
];
const chips = ref([
  { key: 'owner', label: 'Owner: Carmela Villanueva' },
  { key: 'lifecycle', label: 'Lifecycle: Customer' },
]);
const page = ref(2);
const view = ref('table');
</script>

<template>
  <section class="kit-sec" aria-label="Data">
    <h2 class="t-section">Table, filter bar, pager</h2>
    <LFilterBar
      :chips="chips"
      count="128 contacts"
      @remove="(key) => (chips = chips.filter((c) => c.key !== key))"
    >
      <LButton variant="ghost">Filter</LButton>
      <template #end>
        <LSegmented
          v-model="view"
          label="View"
          :options="[
            { value: 'table', label: 'Table' },
            { value: 'board', label: 'Board' },
          ]"
        />
      </template>
    </LFilterBar>
    <LTable
      :columns="columns"
      :rows="KIT_CONTACTS"
      :row-key="(row) => row.id"
      :row-to="(row) => `/contacts/${row.id}`"
      selected="c2"
      empty="No contacts"
      label="Contacts"
    >
      <template #actions>
        <LButton size="sm" variant="ghost">Log call</LButton>
      </template>
    </LTable>
    <LPager v-model:page="page" :page-count="7" summary="51–100 of 312" />
    <h3 class="t-label">Empty</h3>
    <LTable :columns="columns" :rows="[]" :row-key="() => ''" empty="No contacts" label="Empty" />
    <LEmpty text="No activity" />
  </section>
</template>
