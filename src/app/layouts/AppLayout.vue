<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import AppShell from '@/components/layout/AppShell.vue';
import { initialsOf } from '@/components/layout/shellNav';
import { LMenu } from '@/components/ui';
import { PRODUCT_NAME } from '@/lib/config/brand';
import { clearNavCounts, navCounts } from '@/lib/registry/navCounts';
import { AiKeyDialog } from '@/mods/ai/public';
import { signOutSession, useSession } from '@/mods/auth/public';
import { useCan } from '@/mods/roles/public';
import { SearchPalette } from '@/mods/search/public';

import { navFor } from '../nav';
import { isSearchShortcut } from './shortcuts';
import { useNavCounts } from './useNavCounts';

const router = useRouter();
const { me } = useSession();
const can = useCan();
const searching = ref(false);
const aiKeyOpen = ref(false);

const visible = computed(() => navFor(can));
const groups = computed(() =>
  visible.value.map((group) => ({
    key: group.key,
    label: group.label,
    entries: group.entries.map(({ to, label }) => ({ to, label, count: navCounts.get(to) })),
  })),
);
useNavCounts(
  computed(() => visible.value.flatMap((group) => group.entries)),
  can,
);
// The palette's "Go to" list: the same destinations the nav shows this reader.
const destinations = computed(() =>
  visible.value.flatMap((group) =>
    group.entries.map(({ to, label }) => ({ to, label, section: group.label })),
  ),
);
const name = computed(() => (me.value ? `${me.value.name.given} ${me.value.name.family}` : ''));

function onKey(event: KeyboardEvent) {
  if (searching.value || !isSearchShortcut(event)) return;
  event.preventDefault();
  searching.value = true;
}
onMounted(() => document.addEventListener('keydown', onKey));
onBeforeUnmount(() => document.removeEventListener('keydown', onKey));

async function onSignOut() {
  clearNavCounts();
  await signOutSession().catch(() => undefined);
  await router.replace('/sign-in');
}
</script>

<template>
  <AppShell :groups="groups" :product-name="PRODUCT_NAME" @search="searching = true">
    <template #account>
      <LMenu label="Account" trigger-class="l-account-btn">
        <template #trigger>
          <span class="l-chip" aria-hidden="true">{{ initialsOf(name) }}</span>
          <span class="l-account-name">
            <b>{{ name }}</b><small>{{ me?.roleLabel }}</small>
          </span>
        </template>
        <div class="l-menu-head">
          <b class="t-data-strong">{{ name }}</b>
          <p class="t-meta">{{ me?.email }}</p>
        </div>
        <RouterLink role="menuitem" to="/account">Change password</RouterLink>
        <RouterLink role="menuitem" to="/account/activity">Sign-in activity</RouterLink>
        <button v-if="can('ai:use')" type="button" role="menuitem" @click="aiKeyOpen = true">
          AI key
        </button>
        <button type="button" role="menuitem" @click="onSignOut">Sign out</button>
      </LMenu>
    </template>
    <slot />
  </AppShell>
  <SearchPalette :open="searching" :destinations="destinations" @close="searching = false" />
  <AiKeyDialog :open="aiKeyOpen" @close="aiKeyOpen = false" />
</template>
