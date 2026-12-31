<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';

import AppShell from '@/components/layout/AppShell.vue';
import { signOutSession, useSession } from '@/mods/auth/session';
import { useCan } from '@/mods/roles/can';
import { homeFor } from '@/mods/roles/home';

import { PRODUCT_NAME } from '../brand';
import { navFor } from '../nav';

const router = useRouter();
const { me } = useSession();
const can = useCan();

const nav = computed(() =>
  me.value
    ? navFor(can, homeFor(me.value)).map(({ to, label, icon }) => ({ to, label, icon }))
    : [],
);
const user = computed(() => ({
  // Given + family only: the shell derives the two avatar letters from the first two words.
  name: me.value ? `${me.value.name.given} ${me.value.name.family}` : '',
  roleLabel: me.value?.roleLabel ?? '',
}));

async function onSignOut() {
  await signOutSession().catch(() => undefined);
  await router.replace('/sign-in');
}
</script>

<template>
  <AppShell :nav="nav" :user="user" :product-name="PRODUCT_NAME" @sign-out="onSignOut">
    <slot />
  </AppShell>
</template>
