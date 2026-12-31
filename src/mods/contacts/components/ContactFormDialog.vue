<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import type { RecordHit } from '@/components/crm/keys';
import { LButton, LDialog } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { formMessage, type FieldErrors } from '@/lib/forms/fieldErrors';

import { type Contact, createContact, updateContact } from '../contacts.api';
import { checkForm, FIELD_KEYS } from '../lib/checks';
import { emptyForm, formOf, toInput, type ContactForm } from '../lib/form';

import ContactDetailFields from './ContactDetailFields.vue';
import ContactPersonFields from './ContactPersonFields.vue';

// Add contact (no `contact`) or Edit contact. The server's field errors land under their fields;
// a duplicate email names the email field; anything else (a stale version, a lost permission)
// is shown as the server worded it above the actions.
const props = withDefaults(
  defineProps<{
    open: boolean;
    contact?: Contact | null;
    company?: RecordHit | null;
    withOwner: boolean;
  }>(),
  { contact: null, company: null },
);
const emit = defineEmits<{ close: []; saved: [contact: Contact] }>();

const form = ref<ContactForm>(emptyForm());
let initial = '';
const local = ref<FieldErrors>({});
const save = useMutation(async (input: ReturnType<typeof toInput>) =>
  props.contact
    ? updateContact(props.contact.id, props.contact.version, input)
    : createContact(input),
);
watch(
  () => props.open,
  (open) => {
    if (!open) return;
    form.value = props.contact ? formOf(props.contact) : emptyForm(props.company);
    initial = JSON.stringify(form.value);
    local.value = {};
    save.reset();
  },
  { immediate: true },
);

const dirty = computed(() => JSON.stringify(form.value) !== initial);
const errors = computed<FieldErrors>(() => {
  const server = { ...save.fieldErrors.value };
  if (save.error.value?.code === 'CONTACT_EMAIL_TAKEN') server.email = save.error.value.message;
  return { ...server, ...local.value };
});
const message = computed(() =>
  save.error.value?.code === 'CONTACT_EMAIL_TAKEN' ? '' : formMessage(save.error.value, FIELD_KEYS),
);

async function submit() {
  local.value = checkForm(form.value);
  if (Object.keys(local.value).length) return;
  const result = await save.run(toInput(form.value, props.withOwner));
  if (result.ok) emit('saved', result.data);
}
</script>

<template>
  <LDialog
    :open="open"
    :title="contact ? 'Edit contact' : 'Add contact'"
    :guarded="dirty || save.loading.value"
    @close="emit('close')"
  >
    <form id="contact-form" class="l-stack" novalidate @submit.prevent="submit">
      <ContactPersonFields v-model="form" :errors="errors" />
      <ContactDetailFields v-model="form" :errors="errors" :with-owner="withOwner" />
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
    </form>
    <template #footer>
      <LButton :disabled="save.loading.value" @click="emit('close')">Cancel</LButton>
      <LButton type="submit" form="contact-form" variant="primary" :loading="save.loading.value">
        {{ contact ? 'Save' : 'Add contact' }}
      </LButton>
    </template>
  </LDialog>
</template>
