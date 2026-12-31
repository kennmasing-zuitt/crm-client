<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import { StepUpDialog } from '@/components/crm';
import { LButton, LSelect, PageHeading } from '@/components/ui';
import type { RoleKey } from '@/generated/gql/graphql';
import { useMutation } from '@/lib/async/useMutation';
import { useStepUp } from '@/lib/async/useStepUp';
import { formMessage } from '@/lib/forms/fieldErrors';
import { useSession } from '@/mods/auth/public';
import { assignableRoles, roleHasTeam, roleOptions } from '@/mods/roles/public';

import AccountFormFields from '../components/AccountFormFields.vue';
import TemporaryPasswordModal from '../components/TemporaryPasswordModal.vue';
import { emptyForm, FIELD_KEYS, toCreateInput } from '../lib/form';
import { createAccount } from '../users.api';

const router = useRouter();

// The list offers only the roles the caller may give (rank rule). It starts on the last one,
// the least privileged, so a new account never gets more access by default.
const { me } = useSession();
const assignable = computed(() => (me.value ? assignableRoles(me.value.roleKey) : []));
const roles = computed(() => roleOptions(assignable.value));
const roleKey = ref<RoleKey | undefined>(assignable.value[assignable.value.length - 1]);
const withTeam = computed(() => (roleKey.value ? roleHasTeam(roleKey.value) : false));
const form = ref(emptyForm());
const create = useMutation(createAccount);
const stepUp = useStepUp();
const created = ref<{ id: string; email: string; value: string; expiresAt: string } | null>(null);

const emailError = computed(() =>
  create.error.value?.code === 'EMAIL_TAKEN' ? create.error.value.message : '',
);
const message = computed(() =>
  emailError.value ? '' : formMessage(create.error.value, FIELD_KEYS),
);

async function submit() {
  const role = roleKey.value;
  if (!role) return;
  const input = toCreateInput(form.value, role, withTeam.value);
  // An admin-kind role needs a fresh authenticator code; the dialog asks only when the server does.
  const result = await stepUp.guard((code) => create.run(input, code), { clear: create.reset });
  if (!result?.ok) return;
  const { account, temporaryPassword } = result.data;
  created.value = { id: account.id, email: account.email, ...temporaryPassword };
}
async function finish() {
  const id = created.value?.id;
  created.value = null;
  await router.replace(id ? `/admin/accounts/${id}` : '/admin/accounts');
}
</script>

<template>
  <div class="l-page">
    <PageHeading title="New account" />
    <form class="l-stack" novalidate @submit.prevent="submit">
      <section class="l-section">
        <h2 class="t-section">Role</h2>
        <div class="l-field-narrow">
          <LSelect v-model="roleKey" label="Role" :options="roles" />
        </div>
      </section>
      <section class="l-section">
        <h2 class="t-section">Details</h2>
        <AccountFormFields
          v-model="form"
          :errors="create.fieldErrors.value"
          :email-error="emailError"
          :with-team="withTeam"
        />
      </section>
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
      <div class="l-row">
        <LButton type="submit" variant="primary" :loading="create.loading.value">
          Create account
        </LButton>
        <RouterLink v-slot="{ navigate }" to="/admin/accounts" custom>
          <LButton @click="navigate">Cancel</LButton>
        </RouterLink>
      </div>
    </form>
    <StepUpDialog :state="stepUp" />
    <TemporaryPasswordModal :issued="created" @close="finish" />
  </div>
</template>
