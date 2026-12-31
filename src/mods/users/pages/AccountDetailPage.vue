<script setup lang="ts">
import { Pencil } from 'lucide-vue-next';
import { computed, ref, watch } from 'vue';

import { LButton, LSpinner, PageHeading, useToast } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import { displayName } from '@/lib/format/names';

import AccountActions from '../components/AccountActions.vue';
import AccountEditDrawer from '../components/AccountEditDrawer.vue';
import AccountProfile from '../components/AccountProfile.vue';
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
  return a.changeRole || a.status || a.tempPassword || reset || (a.unlock && isLocked(target));
});
const facts = computed(() =>
  account.value ? `${account.value.roleLabel} · ${account.value.email}` : undefined,
);

function onSaved(saved: Account) {
  account.value = saved;
  editing.value = false;
  toast.push({ tone: 'success', text: 'Account saved.' });
}
</script>

<template>
  <div class="l-page">
    <p v-if="query.error.value && !account" class="l-err" role="alert">
      {{ query.error.value.message }}
    </p>
    <LSpinner v-else-if="!account" />
    <template v-else>
      <PageHeading :title="displayName(account.name)" :facts="facts" record>
        <template v-if="access.edit" #actions>
          <LButton :icon="Pencil" @click="editing = true">Edit</LButton>
        </template>
      </PageHeading>
      <AccountProfile :account="account" />
      <section v-if="anyAction" class="l-section" aria-label="Actions">
        <h2 class="t-section">Actions</h2>
        <AccountActions :account="account" :access="access" @updated="account = $event" />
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
