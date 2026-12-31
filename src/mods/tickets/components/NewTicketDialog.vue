<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { RecordPicker, type RecordHit } from '@/components/crm';
import { LButton, LDialog, LInput, LSelect, LTextarea } from '@/components/ui';
import type { TicketPriority } from '@/generated/gql/graphql';
import { useMutation } from '@/lib/async/useMutation';
import { formMessage } from '@/lib/forms/fieldErrors';

import { PRIORITIES, PRIORITY_LABEL } from '../lib/display';
import { openTicket, type Ticket } from '../tickets.api';

// Open a ticket for a contact (tickets:write). Round robin assigns it on the server; the company
// defaults to the contact's. Limits from the SDL: subject 1-160, description 1-5000.
const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: []; opened: [ticket: Ticket] }>();
const OPTIONS = PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABEL[p] }));
const subject = ref('');
const description = ref('');
const contact = ref<RecordHit | null>(null);
const priority = ref<string>('NORMAL');
const { run, loading, error, fieldErrors, reset } = useMutation(openTicket);
const FIELDS = ['subject', 'description', 'contactId', 'priority'];
const message = computed(() => formMessage(error.value, FIELDS));
const dirty = computed(() => Boolean(subject.value || description.value || contact.value));
const ready = computed(
  () => subject.value.trim() && description.value.trim() && contact.value && !loading.value,
);

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    subject.value = '';
    description.value = '';
    contact.value = null;
    priority.value = 'NORMAL';
    reset();
  },
);
async function submit() {
  if (!contact.value) return;
  const result = await run({
    subject: subject.value.trim(),
    description: description.value.trim(),
    contactId: contact.value.id,
    priority: priority.value as TicketPriority,
  });
  if (result.ok) emit('opened', result.data);
}
</script>

<template>
  <LDialog :open="open" title="New ticket" :guarded="dirty && loading" @close="emit('close')">
    <form id="tk-new" class="l-stack" novalidate @submit.prevent="submit">
      <RecordPicker
        v-model="contact"
        label="Requester"
        :types="['CONTACT']"
        :error="fieldErrors.contactId"
      />
      <LInput v-model="subject" label="Subject" :maxlength="160" :error="fieldErrors.subject" />
      <LTextarea
        v-model="description"
        label="Description"
        :rows="5"
        :maxlength="5000"
        :error="fieldErrors.description"
      />
      <LSelect
        v-model="priority"
        label="Priority"
        :options="OPTIONS"
        :error="fieldErrors.priority"
      />
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
    </form>
    <template #footer>
      <LButton @click="emit('close')">Cancel</LButton>
      <LButton type="submit" form="tk-new" variant="primary" :loading="loading" :disabled="!ready">
        Open ticket
      </LButton>
    </template>
  </LDialog>
</template>
