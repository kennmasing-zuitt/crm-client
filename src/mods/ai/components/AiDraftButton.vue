<script setup lang="ts">
import { computed, ref } from 'vue';

import { LButton, useToast } from '@/components/ui';
import type { GraphqlError } from '@/lib/errors/graphqlError';
import type { RecordRefLike } from '@/lib/registry/types';
import { useCan } from '@/mods/roles/public';

import { draftReply } from '../ai.api';
import { markAiUnavailable, useAiStatus } from '../lib/useAiStatus';

// Drafts the next reply with the visitor's own key (c-service's ticket reply box; CONTACT,
// COMPANY or DEAL drafts an email). Emits the text; the host puts it in its editor, where the
// person reads and edits it before sending. Without a key it reads "AI unavailable"; its
// accessible name says which action is off, because a page can hold the summary button too.
const props = withDefaults(defineProps<{ record: RecordRefLike; instruction?: string }>(), {
  instruction: '',
});
const emit = defineEmits<{ draft: [text: string] }>();

const can = useCan();
const { status, available } = useAiStatus();
const { push } = useToast();
const drafting = ref(false);
const off = computed(() => status.value !== null && !available.value);
const label = computed(() => (off.value ? 'AI unavailable' : 'Draft reply'));

async function run() {
  drafting.value = true;
  try {
    const text = await draftReply(
      { type: props.record.type, id: props.record.id },
      props.instruction,
    );
    emit('draft', text);
  } catch (thrown) {
    const error = thrown as GraphqlError;
    if (error.code === 'AI_UNAVAILABLE') markAiUnavailable();
    push({ tone: 'error', text: error.message });
  } finally {
    drafting.value = false;
  }
}
</script>

<template>
  <LButton
    v-if="can('ai:use')"
    variant="secondary"
    :disabled="!available"
    :loading="drafting"
    :aria-label="off ? 'Draft reply — unavailable' : undefined"
    data-ai-draft
    @click="run"
  >
    {{ label }}
  </LButton>
</template>
