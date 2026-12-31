<script setup lang="ts">
import { useRouter } from 'vue-router';

import { LButton, LDataRow, PageHeading } from '@/components/ui';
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
    <PageHeading title="Account" />
    <section class="l-section" aria-label="Profile">
      <h2 class="t-section">Profile</h2>
      <dl class="l-datarows l-form">
        <LDataRow label="Name" :value="displayName(me.name)" />
        <LDataRow label="Email" :value="me.email" />
        <LDataRow label="Role" :value="me.roleLabel" />
        <LDataRow
          label="Last sign-in"
          :value="me.lastSignInAt ? formatDateTime(me.lastSignInAt) : 'Never'"
        />
      </dl>
    </section>
    <section class="l-section" aria-label="Password">
      <h2 class="t-section">Password</h2>
      <ChangePasswordForm />
    </section>
    <section class="l-section" aria-label="Sessions">
      <h2 class="t-section">Sessions</h2>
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
