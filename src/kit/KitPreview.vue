<script setup lang="ts">
import { CircleUser, Kanban, ScrollText, UserCog } from 'lucide-vue-next';
import { ref } from 'vue';

import { AppShell } from '../components/layout';
import { LToaster } from '../components/ui';
import KitAuth from './KitAuth.vue';
import KitControls from './KitControls.vue';
import KitData from './KitData.vue';
import KitOverlays from './KitOverlays.vue';

const query = new URLSearchParams(location.search);
const nav = [
  { to: '/pipeline', label: 'Pipeline', icon: Kanban },
  { to: '/accounts', label: 'Accounts', icon: UserCog },
  { to: '/audit', label: 'Audit', icon: ScrollText },
  { to: '/account', label: 'Account', icon: CircleUser },
];
const signOuts = ref(0);
</script>

<template>
  <AppShell
    :nav="nav"
    :user="{ name: 'Maria Santos', roleLabel: 'Regular Admin' }"
    product-name="CRM"
    @sign-out="signOuts += 1"
  >
    <div class="l-page">
      <div class="l-page-head">
        <h1>UI kit</h1>
        <span class="l-count">CRM</span>
      </div>
      <div class="l-bleed">
        <KitControls />
        <KitData />
        <KitOverlays :open="query.get('open')" />
        <KitAuth />
      </div>
    </div>
    <LToaster />
  </AppShell>
</template>
