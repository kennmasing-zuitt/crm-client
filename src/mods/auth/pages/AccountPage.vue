<script setup lang="ts">
import { useRouter } from 'vue-router';

import { LButton, LDataRow } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { formatDateTime } from '@/lib/format/dates';
import { displayName } from '@/lib/format/names';

import { signOutEverywhere } from '../auth.api';
import ChangePasswordForm from '../components/ChangePasswordForm.vue';
import { clearSession, useSession } from '../session';

const { me } = useSession();
const router = useRouter();
const everywhere = useMutation(signOutEverywhere);

async function onSignOutEverywhere() {
  const result = await everywhere.run();
  if (!result.ok) return;
  clearSession();
  await router.replace('/sign-in');
}
</script>

<template>
  <div v-if="me" class="l-page">
    <header class="l-page-head">
      <h1>Account</h1>
    </header>
    <section class="l-section">
      <h3><span class="l-n">01</span>Profile</h3>
      <dl class="l-datarows account-rows">
        <LDataRow label="Name" :value="displayName(me.name)" />
        <LDataRow label="Email" :value="me.email" />
        <LDataRow label="Role" :value="me.roleLabel" />
        <LDataRow
          v-if="me.lastSignInAt"
          label="Last sign-in"
          :value="formatDateTime(me.lastSignInAt)"
        />
      </dl>
    </section>
    <section class="l-section">
      <h3><span class="l-n">02</span>Password</h3>
      <ChangePasswordForm />
    </section>
    <section class="l-section">
      <h3><span class="l-n">03</span>Sessions</h3>
      <div class="l-stack l-stack-sm">
        <p v-if="everywhere.error.value" class="l-err" role="alert">
          {{ everywhere.error.value.message }}
        </p>
        <div>
          <LButton
            variant="danger"
            :loading="everywhere.loading.value"
            @click="onSignOutEverywhere"
          >
            Sign out everywhere
          </LButton>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.account-rows {
  border-top: 0;
  padding-top: 0;
  grid-template-columns: 128px minmax(0, 1fr);
  max-width: 720px;
}
</style>
