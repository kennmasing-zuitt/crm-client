<script setup lang="ts">
import { ref } from 'vue';

import { LButton } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import { AiDraftButton, AiKeyDialog } from '@/mods/ai/public';
import { useCan } from '@/mods/roles/public';

import { fetchAiStatus } from '../tickets.api';

// Thin wrapper for the reply box (c-service). With a key it shows the ai module's AiDraftButton;
// without one it reads "Unavailable" from aiStatus and offers Set key. Staff swaps this for
// c-insights' public AiDraftButton at integration (reports/w4-c-service.md).
const props = defineProps<{ ticketId: string }>();
const emit = defineEmits<{ draft: [text: string] }>();
const can = useCan();
const status = useQuery(fetchAiStatus, () => (can('ai:use') ? {} : null));
const keyOpen = ref(false);

function closeKey() {
  keyOpen.value = false;
  void status.refetch();
}
const onDraft = (text: string) => emit('draft', text);
</script>

<template>
  <div v-if="can('ai:use')" class="l-row" data-ai-draft>
    <AiDraftButton
      v-if="status.data.value?.available"
      :record="{ type: 'TICKET', id: props.ticketId }"
      @draft="onDraft"
    />
    <template v-else>
      <LButton variant="ghost" size="sm" disabled>AI draft</LButton>
      <span class="t-meta">Unavailable</span>
      <button type="button" class="l-link-btn" @click="keyOpen = true">Set key</button>
      <AiKeyDialog :open="keyOpen" @close="closeKey" />
    </template>
  </div>
</template>
