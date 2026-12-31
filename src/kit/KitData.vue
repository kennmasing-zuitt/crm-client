<script setup lang="ts">
import { ref } from 'vue';

import * as ui from '../components/ui';

const tab = ref('active');
const page = ref(3);
const ROWS = [
  ['DELA CRUZ', 'Maria Lourdes', 'Sales Manager', 'mdelacruz@crm.local', '17 Nov 2026, 08:12'],
  ['REYES', 'Jose Antonio', 'Sales Rep', 'jreyes@crm.local', '12 Nov 2026, 14:40'],
  ['PANGILINAN', 'Rafael', 'Support Agent', 'rpangilinan@crm.local', '10 Nov 2026, 09:03'],
  ['VILLANUEVA', 'Corazon', 'Marketing', 'cvillanueva@crm.local', '04 Nov 2026, 16:25'],
];
</script>

<template>
  <section class="kit-sec">
    <h2>Status, navigation, data</h2>
    <div class="l-row">
      <ui.LBadge>Lead</ui.LBadge>
      <ui.LBadge tone="blue">Proposal</ui.LBadge>
      <ui.LBadge tone="green">Active</ui.LBadge>
      <ui.LBadge tone="red">Locked</ui.LBadge>
      <ui.LBadge tone="amber">Stale</ui.LBadge>
      <ui.LBadge tone="outline">Disabled</ui.LBadge>
      <ui.LBadge tone="blue" :marker="false">Sales Rep</ui.LBadge>
    </div>
    <div class="kit-bleed" style="margin-top: 16px">
      <ui.LTabs
        v-model="tab"
        label="Accounts"
        :tabs="[
          { key: 'active', label: 'Active', count: 9 },
          { key: 'disabled', label: 'Disabled', count: 2 },
          { key: 'all', label: 'All' },
        ]"
      />
      <table class="l-table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Role</th>
            <th scope="col" class="l-hide-s">Email</th>
            <th scope="col" class="l-hide-s">Last sign-in</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in ROWS" :key="r[3]" :aria-selected="i === 1 ? 'true' : undefined">
            <td class="l-pri">
              {{ r[0] }}, <span>{{ r[1] }}</span>
            </td>
            <td>{{ r[2] }}</td>
            <td class="l-hide-s">{{ r[3] }}</td>
            <td class="l-hide-s">{{ r[4] }}</td>
          </tr>
        </tbody>
      </table>
      <ui.LPager v-model:page="page" :page-count="12" summary="41-60 of 231" />
      <table class="l-table">
        <thead>
          <tr>
            <th scope="col">Time</th>
            <th scope="col">Event</th>
            <th scope="col">Outcome</th>
          </tr>
        </thead>
      </table>
      <ui.LEmpty text="No events." />
    </div>
    <div class="kit-cols" style="margin-top: 16px">
      <dl class="l-datarows">
        <ui.LDataRow label="Email" value="jreyes@crm.local" />
        <ui.LDataRow label="Role" value="Sales Rep" />
        <ui.LDataRow label="Status"><ui.LBadge tone="green">Active</ui.LBadge></ui.LDataRow>
      </dl>
      <ui.LField label="Status" error="Select one">
        <ui.LSegmented
          model-value=""
          label="Status"
          :options="[
            { value: 'ACTIVE', label: 'Active' },
            { value: 'DISABLED', label: 'Disabled' },
          ]"
        />
      </ui.LField>
    </div>
  </section>
</template>
