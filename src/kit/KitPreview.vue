<script setup lang="ts">
import { provide } from 'vue';

import { CRM } from '../components/crm/keys';
import { AppShell } from '../components/layout';
import { LToaster, PageHeading } from '../components/ui';
import { KIT_OWNERS, KIT_PANELS, kitSearch } from './fixtures';
import KitAuth from './KitAuth.vue';
import KitControls from './KitControls.vue';
import KitCrm from './KitCrm.vue';
import KitData from './KitData.vue';
import KitLedger from './KitLedger.vue';
import KitOverlays from './KitOverlays.vue';

// The a1 Ledger Strict nav: text labels, counts where a module supplies one, labelled blocks.
const groups = [
  {
    key: 'work',
    label: null,
    entries: [
      { to: '/today', label: 'My day', count: 7 },
      { to: '/contacts', label: 'Contacts', count: 1284 },
      { to: '/companies', label: 'Companies', count: 342 },
      { to: '/pipeline', label: 'Pipeline', count: 74 },
      { to: '/tickets', label: 'Tickets' },
    ],
  },
  { key: 'marketing', label: 'Marketing', entries: [{ to: '/segments', label: 'Segments' }] },
  { key: 'insights', label: 'Insights', entries: [{ to: '/forecast', label: 'Forecast' }] },
  { key: 'admin', label: 'Admin', entries: [{ to: '/admin/accounts', label: 'Accounts' }] },
];
provide(CRM, {
  can: () => true,
  panels: KIT_PANELS,
  searchRecords: kitSearch,
  loadOwners: async () => KIT_OWNERS,
});
</script>

<template>
  <AppShell :groups="groups" product-name="CRM">
    <div class="l-page">
      <PageHeading title="UI kit" facts="Weighted Ledger" />
      <KitControls />
      <KitData />
      <KitLedger />
      <KitOverlays />
      <KitCrm />
      <KitAuth />
    </div>
    <LToaster />
  </AppShell>
</template>
