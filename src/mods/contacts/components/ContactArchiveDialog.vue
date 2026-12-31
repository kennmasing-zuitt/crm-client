<script setup lang="ts">
import { watch } from 'vue';

import { LButton, LDialog } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';

import { archiveContact, type Contact } from '../contacts.api';

// "Archive <name>?" — never a hard delete; the contact leaves lists and search. A stale version
// or a lost permission shows the server's sentence and keeps the dialog open.
const props = defineProps<{ open: boolean; contact: Contact }>();
const emit = defineEmits<{ close: []; archived: [] }>();
const archive = useMutation(archiveContact);
watch(
  () => props.open,
  (open) => open && archive.reset(),
);
async function confirm() {
  const result = await archive.run(props.contact.id, props.contact.version);
  if (result.ok) emit('archived');
}
</script>

<template>
  <LDialog
    :open="open"
    :title="`Archive ${contact.name.display}?`"
    :guarded="archive.loading.value"
    @close="emit('close')"
  >
    <p v-if="archive.error.value" class="l-err" role="alert">{{ archive.error.value.message }}</p>
    <template #footer>
      <LButton :disabled="archive.loading.value" @click="emit('close')">Cancel</LButton>
      <LButton variant="danger" :loading="archive.loading.value" @click="confirm">Archive</LButton>
    </template>
  </LDialog>
</template>
