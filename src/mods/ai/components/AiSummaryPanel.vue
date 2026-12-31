<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';

import { LButton } from '@/components/ui';
import type { GraphqlError } from '@/lib/errors/graphqlError';
import type { RecordRefLike } from '@/lib/registry/types';
import { useCan } from '@/mods/roles/public';

import { summarizeRecord } from '../ai.api';
import { markAiUnavailable, useAiStatus } from '../lib/useAiStatus';

// A short summary of a CONTACT, COMPANY, DEAL or TICKET thread with the visitor's own key, on
// request (one click; nothing is sent until then). The text is labelled as an AI draft; errors
// show the server's message in place. Without a key the button reads "AI unavailable"; its
// accessible name says which action is off, because a page can hold the draft button too.
const props = defineProps<{ record: RecordRefLike }>();

const can = useCan();
const { status, available } = useAiStatus();
const summary = ref<string | null>(null);
const error = ref<string | null>(null);
const busy = ref(false);
const headingId = useId();
const off = computed(() => status.value !== null && !available.value);
const label = computed(() => (off.value ? 'AI unavailable' : 'Summarize'));

watch(
  () => `${props.record.type}:${props.record.id}`,
  () => {
    summary.value = null;
    error.value = null;
  },
);

async function run() {
  busy.value = true;
  error.value = null;
  try {
    summary.value = await summarizeRecord({ type: props.record.type, id: props.record.id });
  } catch (thrown) {
    const failed = thrown as GraphqlError;
    if (failed.code === 'AI_UNAVAILABLE') markAiUnavailable();
    error.value = failed.message;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section
    v-if="can('ai:use')"
    class="l-stack l-stack-sm"
    :aria-labelledby="headingId"
    data-ai-summary
  >
    <div class="l-row">
      <h2 :id="headingId" class="t-section">Summary</h2>
      <LButton
        class="l-row-end"
        size="sm"
        :disabled="!available"
        :loading="busy"
        :aria-label="off && !summary ? 'Summarize — unavailable' : undefined"
        @click="run"
      >
        {{ summary ? 'Summarize again' : label }}
      </LButton>
    </div>
    <p v-if="error" class="l-err" role="alert">{{ error }}</p>
    <template v-if="summary">
      <p class="t-micro l-muted">AI draft</p>
      <p class="t-data">{{ summary }}</p>
    </template>
  </section>
</template>
