<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { LButton, LDataRow, LDialog, LInput, LSelect, useToast } from '@/components/ui';
import type { AiProvider } from '@/generated/gql/graphql';
import type { GraphqlError } from '@/lib/errors/graphqlError';

import { clearAiKey, setAiKey } from '../ai.api';
import { PROVIDER_OPTIONS, providerLabel } from '../lib/providers';
import { useAiStatus } from '../lib/useAiStatus';

// The visitor's own AI key (account menu). The key goes to POST /ai/key and nowhere else: it
// lives in this field only until the request is sent, then the field is emptied, whatever the
// answer. The dialog shows the status the server reports, never the key.
const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();

const { status, refresh } = useAiStatus(false);
const { push } = useToast();
const provider = ref<string>('ANTHROPIC');
const key = ref('');
const keyError = ref<string | null>(null);
const formError = ref<string | null>(null);
const saving = ref(false);
const clearing = ref(false);

watch(
  () => props.open,
  (open) => {
    key.value = '';
    keyError.value = null;
    formError.value = null;
    if (!open) return;
    void refresh().then(() => {
      if (status.value?.provider) provider.value = status.value.provider;
    });
  },
);

// The server names the field (VALIDATION_ERROR fields[].path 'key'); anything else is shown
// above the actions with the server's own message.
function show(error: GraphqlError) {
  const onKey = error.fields.find((f) => f.path === 'key');
  if (onKey) keyError.value = onKey.message;
  else if (error.code === 'AI_KEY_REJECTED') keyError.value = error.message;
  else formError.value = error.fields[0]?.message ?? error.message;
}

async function save() {
  keyError.value = null;
  formError.value = null;
  const typed = key.value.trim();
  key.value = '';
  if (!typed) {
    keyError.value = 'Enter a key.';
    return;
  }
  saving.value = true;
  try {
    await setAiKey(provider.value as AiProvider, typed);
    await refresh();
    push({ tone: 'success', text: `AI key set for ${providerLabel(provider.value)}.` });
  } catch (thrown) {
    show(thrown as GraphqlError);
  } finally {
    saving.value = false;
  }
}

async function clear() {
  formError.value = null;
  clearing.value = true;
  try {
    await clearAiKey();
    await refresh();
    push({ tone: 'success', text: 'AI key cleared.' });
  } catch (thrown) {
    show(thrown as GraphqlError);
  } finally {
    clearing.value = false;
  }
}

function close() {
  key.value = '';
  emit('close');
}
const statusWord = computed(() =>
  status.value?.available ? `Set · ${providerLabel(status.value.provider)}` : 'Not set',
);
</script>

<template>
  <LDialog :open="open" title="AI key" @close="close">
    <form id="ai-key-form" class="l-stack" novalidate @submit.prevent="save">
      <dl class="l-datarows" aria-label="AI key status">
        <LDataRow label="Status" :value="statusWord" />
        <LDataRow
          v-if="status?.available"
          label="Provider"
          :value="providerLabel(status.provider)"
        />
        <LDataRow v-if="status?.model" label="Model" :value="status.model" />
      </dl>
      <LSelect v-model="provider" label="Provider" :options="PROVIDER_OPTIONS" />
      <LInput
        v-model="key"
        label="Key"
        type="password"
        autocomplete="off"
        :maxlength="400"
        :error="keyError"
      />
      <p v-if="formError" class="l-err" role="alert">{{ formError }}</p>
    </form>
    <template #footer>
      <LButton v-if="status?.available" :loading="clearing" @click="clear">Clear key</LButton>
      <LButton @click="close">Close</LButton>
      <LButton variant="primary" type="submit" form="ai-key-form" :loading="saving"
        >Save key</LButton
      >
    </template>
  </LDialog>
</template>
