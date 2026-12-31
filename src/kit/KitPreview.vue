<script setup lang="ts">
import { Building2, CalendarCheck, Contact, Kanban, UserCog } from 'lucide-vue-next';
import { provide } from 'vue';

import { CRM } from '../components/crm/keys';
import { AppShell } from '../components/layout';
import { LToaster, PageHeading } from '../components/ui';
import { KIT_OWNERS, KIT_PANELS, kitSearch } from './fixtures';
import KitAuth from './KitAuth.vue';
import KitControls from './KitControls.vue';
import KitCrm from './KitCrm.vue';
import KitData from './KitData.vue';
import KitOverlays from './KitOverlays.vue';

const groups = [
  { key: 'work', label: null, entries: [{ to: '/today', label: 'My day', icon: CalendarCheck }] },
  {
    key: 'customers',
    label: 'Customers',
    entries: [
      { to: '/contacts', label: 'Contacts', icon: Contact },
      { to: '/companies', label: 'Companies', icon: Building2 },
    ],
  },
  { key: 'sales', label: 'Sales', entries: [{ to: '/pipeline', label: 'Pipeline', icon: Kanban }] },
  {
    key: 'admin',
    label: 'Admin',
    entries: [{ to: '/admin/accounts', label: 'Accounts', icon: UserCog }],
  },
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
      <KitOverlays />
      <KitCrm />
      <KitAuth />
    </div>
    <LToaster />
  </AppShell>
</template>
