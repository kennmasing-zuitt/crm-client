<script setup lang="ts">
import { useToast } from '@/components/ui';
import { toGraphqlError } from '@/lib/errors/graphqlError';

import { clearFollowUp, type Deal } from '../deals.api';
import type { Editor } from '../lib/form';
import DealFormDialog from './DealFormDialog.vue';
import FollowUpDialog from './FollowUpDialog.vue';
import ReassignDialog from './ReassignDialog.vue';

// The small editors of one deal (Edit, Follow-up, Reassign, Clear follow-up), shared by the
// drawer and the record page. Each success hands the server's copy up through `saved`. The
// parent owns which editor is open (v-model:editor), so a drawer can step aside while one is.
const props = defineProps<{ deal: Deal; today: string; canReassign: boolean }>();
const emit = defineEmits<{ saved: [deal: Deal] }>();
const open = defineModel<Editor>('editor', { default: null });
const { push } = useToast();

function saved(deal: Deal) {
  open.value = null;
  emit('saved', deal);
}
async function clear() {
  try {
    saved(await clearFollowUp(props.deal.id));
    push({ tone: 'success', text: 'Follow-up cleared' });
  } catch (thrown) {
    push({ tone: 'error', text: toGraphqlError(thrown).message });
  }
}
defineExpose({ clear });
</script>

<template>
  <DealFormDialog :open="open === 'edit'" :deal="deal" @close="open = null" @saved="saved" />
  <FollowUpDialog
    :open="open === 'followUp'"
    :deal="deal"
    :today="today"
    @close="open = null"
    @saved="saved"
  />
  <ReassignDialog
    v-if="canReassign"
    :open="open === 'reassign'"
    :deal="deal"
    @close="open = null"
    @saved="saved"
  />
</template>
