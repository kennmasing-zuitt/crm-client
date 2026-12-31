<script setup lang="ts">
import { ArrowLeft, Pencil } from 'lucide-vue-next';
import { computed, ref, watch } from 'vue';

import { LButton, LSpinner, useToast } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import { displayName } from '@/lib/format/names';

import AccountActions from '../components/AccountActions.vue';
import AccountEditDrawer from '../components/AccountEditDrawer.vue';
import AccountProfile from '../components/AccountProfile.vue';
import AccountSignIn from '../components/AccountSignIn.vue';
import { useAccountAccess } from '../lib/access';
import { isLocked } from '../lib/display';
import { type Account, fetchAccount } from '../users.api';

const props = defineProps<{ id: string }>();

const query = useQuery(fetchAccount, () => props.id);
// Mutations return the fresh account; it replaces the loaded one without another read.
const account = ref<Account>();
watch(query.data, (loaded) => (account.value = loaded), { immediate: true });
watch(
  () => props.id,
  () => (account.value = undefined),
);

const access = useAccountAccess(account);
const toast = useToast();
const editing = ref(false);
const anyAction = computed(() => {
  const a = access.value;
  const target = account.value;
  if (!target) return false;
  const reset = a.reset && target.totpEnrolled;
  return a.status || a.tempPassword || reset || (a.unlock && isLocked(target));
});

function onSaved(saved: Account) {
  account.value = saved;
  editing.value = false;
  toast.push({ tone: 'success', text: 'Account saved.' });
}
</script>

<template>
  <div class="l-page">
    <header class="l-page-head">
      <RouterLink v-slot="{ navigate }" to="/admin/accounts" custom>
        <LButton
          variant="ghost"
          :icon="ArrowLeft"
          aria-label="Back to accounts"
          @click="navigate"
        />
      </RouterLink>
      <template v-if="account">
        <h1>{{ displayName(account.name) }}</h1>
        <div v-if="access.edit" class="l-end">
          <LButton :icon="Pencil" @click="editing = true">Edit</LButton>
        </div>
      </template>
    </header>
    <p v-if="query.error.value && !account" class="l-err" role="alert">
      {{ query.error.value.message }}
    </p>
    <LSpinner v-else-if="!account" />
    <template v-else>
      <AccountProfile :account="account" />
      <AccountSignIn :account="account" />
      <section v-if="anyAction" class="l-section">
        <h3><span class="l-n">03</span>Actions</h3>
        <AccountActions :account="account" @updated="account = $event" />
      </section>
      <AccountEditDrawer
        v-if="access.edit"
        :open="editing"
        :account="account"
        @close="editing = false"
        @saved="onSaved"
      />
    </template>
  </div>
</template>

<style scoped>
.l-page :deep(.account-rows) {
  border-top: 0;
  padding-top: 0;
  grid-template-columns: 128px minmax(0, 1fr);
  max-width: 720px;
}
</style>
