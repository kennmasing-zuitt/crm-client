<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';

import { LButton, LDialog, LInput, LSelect } from '@/components/ui';
import type { RoleKey } from '@/generated/gql/graphql';
import { useSession } from '@/mods/auth/public';
import { assignableRoles, roleHasTeam, roleOptions } from '@/mods/roles/public';

import { LIMITS } from '../lib/display';
import type { Account } from '../users.api';

// Change an account's role: only roles the caller may give (rank rule), never the current one.
// A sales role needs a team. Changing the role ends every session of the account.
const props = defineProps<{
  open: boolean;
  account: Account;
  loading?: boolean;
  error?: string;
  teamError?: string;
}>();
const emit = defineEmits<{ close: []; confirm: [roleKey: RoleKey, team: string | null] }>();

const { me } = useSession();
const formId = useId();
const choices = computed(() =>
  (me.value ? assignableRoles(me.value.roleKey) : []).filter((k) => k !== props.account.roleKey),
);
const roleKey = ref<RoleKey | undefined>();
const team = ref('');
const withTeam = computed(() => (roleKey.value ? roleHasTeam(roleKey.value) : false));
watch(
  () => props.open,
  (open) => {
    if (!open) return;
    roleKey.value = choices.value[choices.value.length - 1];
    team.value = props.account.team ?? '';
  },
  { immediate: true },
);
const ready = computed(() => Boolean(roleKey.value) && (!withTeam.value || team.value.trim()));

function submit() {
  if (!roleKey.value || !ready.value) return;
  emit('confirm', roleKey.value, withTeam.value ? team.value.trim() : null);
}
</script>

<template>
  <LDialog :open="open" title="Change role" @close="emit('close')">
    <form :id="formId" class="l-stack" novalidate @submit.prevent="submit">
      <LSelect v-model="roleKey" label="New role" :options="roleOptions(choices)" />
      <LInput
        v-if="withTeam"
        v-model="team"
        label="Team"
        autocomplete="off"
        :maxlength="LIMITS.team"
        :error="teamError"
      />
      <p v-if="error" class="l-err" role="alert">{{ error }}</p>
    </form>
    <template #footer>
      <LButton @click="emit('close')">Cancel</LButton>
      <LButton type="submit" :form="formId" variant="primary" :loading="loading" :disabled="!ready">
        Change role
      </LButton>
    </template>
  </LDialog>
</template>
