<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { LButton, LDialog, LSelect } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { useQuery } from '@/lib/async/useQuery';
import { formMessage } from '@/lib/forms/fieldErrors';

import { assignTicket, fetchSupportAgents, type Ticket } from '../tickets.api';

// Assign to an active Support Agent (tickets:assign). AGENT_NOT_ELIGIBLE comes back inline.
const props = defineProps<{ open: boolean; ticket: Ticket }>();
const emit = defineEmits<{ close: []; assigned: [ticket: Ticket] }>();
const agents = useQuery(fetchSupportAgents, () => (props.open ? {} : null));
const choice = ref('');
watch(
  () => props.open,
  (open) => open && (choice.value = props.ticket.assignee?.id ?? ''),
  { immediate: true },
);
const options = computed(() =>
  (agents.data.value ?? []).map((a) => ({ value: a.id, label: a.name })),
);
const { run, loading, error, reset } = useMutation(assignTicket);
const message = computed(() => formMessage(error.value ?? agents.error.value));

async function submit() {
  const result = await run(props.ticket.id, choice.value);
  if (result.ok) emit('assigned', result.data);
}
function close() {
  reset();
  emit('close');
}
</script>

<template>
  <LDialog :open="open" :title="`Assign ${ticket.ref}`" @close="close">
    <form id="tk-assign" class="l-stack" novalidate @submit.prevent="submit">
      <LSelect v-model="choice" label="Assignee" :options="options" />
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
    </form>
    <template #footer>
      <LButton @click="close">Cancel</LButton>
      <LButton
        type="submit"
        form="tk-assign"
        variant="primary"
        :loading="loading"
        :disabled="!choice || choice === ticket.assignee?.id"
      >
        Assign
      </LButton>
    </template>
  </LDialog>
</template>
