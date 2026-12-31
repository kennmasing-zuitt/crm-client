<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { OwnerPicker } from '@/components/crm';
import { LButton, LDialog } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { formMessage } from '@/lib/forms/fieldErrors';

import { reassignDeal, type Deal } from '../deals.api';

// Give the deal to another active Sales Manager or Rep. The list is the server's
// assignableOwners: a Sales Manager sees their team, admins everyone.
const props = defineProps<{ open: boolean; deal: Deal }>();
const emit = defineEmits<{ close: []; saved: [deal: Deal] }>();
const ownerId = ref('');
const save = useMutation(reassignDeal, { fieldPrefix: '' });
watch(
  () => props.open,
  (open) => {
    if (!open) return;
    ownerId.value = props.deal.owner.id;
    save.reset();
  },
);
const message = computed(() => formMessage(save.error.value, ['ownerId'], ''));
const unchanged = computed(() => !ownerId.value || ownerId.value === props.deal.owner.id);

async function submit() {
  if (unchanged.value) return;
  const result = await save.run(props.deal.id, ownerId.value);
  if (result.ok) emit('saved', result.data);
}
</script>

<template>
  <LDialog :open="open" :title="`Reassign ${deal.title}`" @close="emit('close')">
    <form id="deal-reassign-form" class="l-stack" novalidate @submit.prevent="submit">
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
      <OwnerPicker v-model="ownerId" :error="save.fieldErrors.value.ownerId" />
    </form>
    <template #footer>
      <LButton @click="emit('close')">Cancel</LButton>
      <LButton
        variant="primary"
        type="submit"
        form="deal-reassign-form"
        :disabled="unchanged"
        :loading="save.loading.value"
        >Reassign</LButton
      >
    </template>
  </LDialog>
</template>
