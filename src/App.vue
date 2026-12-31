<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

import { LToaster } from '@/components/ui';

import AppLayout from './app/layouts/AppLayout.vue';
import { useSession } from './mods/auth/session';

const route = useRoute();
const { me } = useSession();
// The shell needs a signed-in user. Sign-in steps bring their own frame (AuthStepLayout).
const inShell = computed(() => route.meta.layout === 'app' && me.value !== null);
</script>

<template>
  <AppLayout v-if="inShell">
    <RouterView />
  </AppLayout>
  <RouterView v-else />
  <LToaster />
</template>
