<script setup lang="ts">
import { computed, provide } from 'vue';
import { useRoute } from 'vue-router';

import { CRM } from '@/components/crm/keys';
import { LToaster } from '@/components/ui';
import { useSession } from '@/mods/auth/public';
import { useCan } from '@/mods/roles/public';
import { searchRecords } from '@/mods/search/public';
import { loadOwners } from '@/mods/users/public';

import AppLayout from './app/layouts/AppLayout.vue';
import { PANELS } from './app/panels';

const route = useRoute();
const { me } = useSession();
// The shared CRM components (RecordPanels, RecordPicker, OwnerPicker) read these.
provide(CRM, { can: useCan(), panels: PANELS, searchRecords, loadOwners });
// The shell needs a signed-in user. Sign-in steps and public pages bring their own frame.
const inShell = computed(() => route.meta.layout === 'app' && me.value !== null);
</script>

<template>
  <AppLayout v-if="inShell">
    <RouterView />
  </AppLayout>
  <RouterView v-else />
  <LToaster />
</template>
