<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import { LButton, LSelect } from '@/components/ui';
import type { RoleKey } from '@/generated/gql/graphql';
import { useMutation } from '@/lib/async/useMutation';
import { formMessage } from '@/lib/forms/fieldErrors';
import { useSession } from '@/mods/auth/public';
import { assignableRoles, roleOptions } from '@/mods/roles/public';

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
const form = ref(emptyForm());
const create = useMutation(createAccount);
const created = ref<{ id: string; email: string; value: string; expiresAt: string } | null>(null);

const emailError = computed(() =>
  create.error.value?.code === 'EMAIL_TAKEN' ? create.error.value.message : '',
);
const message = computed(() =>
  emailError.value ? '' : formMessage(create.error.value, FIELD_KEYS),
);

async function submit() {
  if (!roleKey.value) return;
  const result = await create.run(toCreateInput(form.value, roleKey.value));
  if (!result.ok) return;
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
    <header class="l-page-head">
      <RouterLink v-slot="{ navigate }" to="/admin/accounts" custom>
        <LButton
          variant="ghost"
          :icon="ArrowLeft"
          aria-label="Back to accounts"
          @click="navigate"
        />
      </RouterLink>
      <h1>New account</h1>
    </header>
    <form novalidate @submit.prevent="submit">
      <section class="l-section">
        <h3><span class="l-n">01</span>Role</h3>
        <div class="account-role">
          <LSelect v-model="roleKey" label="Role" :options="roles" />
        </div>
      </section>
      <section class="l-section">
        <h3><span class="l-n">02</span>Details</h3>
        <AccountFormFields
          v-model="form"
          :errors="create.fieldErrors.value"
          :email-error="emailError"
        />
      </section>
      <section class="l-section">
        <span />
        <div class="l-stack l-stack-sm">
          <p v-if="message" class="l-err" role="alert">{{ message }}</p>
          <div class="l-row">
            <LButton type="submit" variant="primary" :loading="create.loading.value">
              Create account
            </LButton>
            <RouterLink v-slot="{ navigate }" to="/admin/accounts" custom>
              <LButton @click="navigate">Cancel</LButton>
            </RouterLink>
          </div>
        </div>
      </section>
    </form>
    <TemporaryPasswordModal :issued="created" @close="finish" />
  </div>
</template>

<style scoped>
.account-role {
  max-width: 272px;
}
</style>
