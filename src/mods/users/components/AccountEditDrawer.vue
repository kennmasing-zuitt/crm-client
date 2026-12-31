<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { LButton, LDrawer } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { formMessage } from '@/lib/forms/fieldErrors';
import { roleHasTeam } from '@/mods/roles/public';

import { emptyForm, FIELD_KEYS, formOf, toUpdateInput } from '../lib/form';
import { type Account, updateAccount } from '../users.api';

import AccountFormFields from './AccountFormFields.vue';

const props = defineProps<{ open: boolean; account: Account }>();
const emit = defineEmits<{ close: []; saved: [account: Account] }>();

const form = ref(emptyForm());
const save = useMutation(updateAccount);
const withTeam = computed(() => roleHasTeam(props.account.roleKey));
watch(
  () => props.open,
  (open) => {
    if (!open) return;
    form.value = formOf(props.account);
    save.reset();
  },
  { immediate: true },
);

const emailError = computed(() =>
  save.error.value?.code === 'EMAIL_TAKEN' ? save.error.value.message : '',
);
const message = computed(() => (emailError.value ? '' : formMessage(save.error.value, FIELD_KEYS)));
const incomplete = computed(
  () =>
    !form.value.given.trim() ||
    !form.value.family.trim() ||
    !form.value.email.trim() ||
    (withTeam.value && !form.value.team.trim()),
);

async function submit() {
  const result = await save.run(props.account.id, toUpdateInput(form.value, withTeam.value));
  if (result.ok) emit('saved', result.data);
}
</script>

<template>
  <LDrawer :open="open" title="Edit account" @close="emit('close')">
    <form id="account-edit" class="l-stack" novalidate @submit.prevent="submit">
      <AccountFormFields
        v-model="form"
        :errors="save.fieldErrors.value"
        :email-error="emailError"
        :with-team="withTeam"
      />
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
    </form>
    <template #footer>
      <LButton @click="emit('close')">Cancel</LButton>
      <LButton
        type="submit"
        form="account-edit"
        variant="primary"
        :loading="save.loading.value"
        :disabled="incomplete"
      >
        Save
      </LButton>
    </template>
  </LDrawer>
</template>
