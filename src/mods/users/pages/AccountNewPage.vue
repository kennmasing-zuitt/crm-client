<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import { LButton, LSelect } from '@/components/ui';
import type { RoleKey } from '@/generated/gql/graphql';
import { useMutation } from '@/lib/async/useMutation';
import { formMessage } from '@/lib/forms/fieldErrors';
import { useCan } from '@/mods/roles/can';
import { ROLE_KEYS, roleKind, roleOptions } from '@/mods/roles/labels';

import AccountFormFields from '../components/AccountFormFields.vue';
import TemporaryPasswordModal from '../components/TemporaryPasswordModal.vue';
import { emptyForm, FIELD_KEYS, toCreateInput } from '../lib/form';
import { createAccount } from '../users.api';

const router = useRouter();
const can = useCan();

// An admin account needs users:manage-admins; the list offers only what the caller may create.
const roles = computed(() =>
  roleOptions(ROLE_KEYS.filter((key) => roleKind(key) !== 'ADMIN' || can('users:manage-admins'))),
);
const roleKey = ref<RoleKey>('SALES_REP');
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
          <LSelect v-model="roleKey" label="Role" required :options="roles" />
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
