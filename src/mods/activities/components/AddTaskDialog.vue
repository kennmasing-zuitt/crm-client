<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { RecordPicker, type RecordHit } from '@/components/crm';
import { LButton, LDialog, LInput, LTextarea, useToast } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { manilaDateKey } from '@/lib/format/dates';
import { formMessage } from '@/lib/forms/fieldErrors';

import { logActivity, type ActivityRow } from '../activities.api';
import { LIMITS, linksFor } from '../lib/compose';
import { shortDay } from '../lib/words';

// Add task from My day: a task needs one linked record (LINK_REQUIRED), a subject and a due date.
const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: []; added: [task: ActivityRow] }>();
const { push } = useToast();
const link = ref<RecordHit | null>(null);
const subject = ref('');
const dueOn = ref('');
const body = ref('');
const checked = ref<Record<string, string>>({});
const save = useMutation(logActivity);
const errors = computed(() => ({ ...save.fieldErrors.value, ...checked.value }));
const message = computed(() =>
  formMessage(save.error.value, ['subject', 'dueOn', 'body', 'links']),
);
const dirty = computed(() => Boolean(link.value || subject.value.trim() || body.value.trim()));

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    link.value = null;
    subject.value = '';
    body.value = '';
    dueOn.value = manilaDateKey(new Date());
    checked.value = {};
    save.reset();
  },
);

async function submit() {
  const next: Record<string, string> = {};
  if (!link.value) next.links = 'Pick a record.';
  if (!subject.value.trim()) next.subject = 'Required.';
  if (!dueOn.value) next.dueOn = 'Required.';
  checked.value = next;
  if (Object.keys(next).length || !link.value) return;
  const result = await save.run({
    kind: 'TASK',
    subject: subject.value.trim(),
    body: body.value.trim(),
    dueOn: dueOn.value,
    links: linksFor(link.value),
  });
  if (!result.ok) return;
  push({ tone: 'success', text: `Task added for ${shortDay(dueOn.value)}` });
  emit('added', result.data);
}
</script>

<template>
  <LDialog :open="open" title="Add task" :guarded="dirty" @close="emit('close')">
    <form id="add-task" class="l-stack" novalidate @submit.prevent="submit">
      <RecordPicker
        v-model="link"
        label="Record"
        :types="['CONTACT', 'COMPANY', 'DEAL', 'TICKET']"
        :error="errors.links"
      />
      <LInput
        v-model="subject"
        label="Subject"
        :maxlength="LIMITS.subject"
        :error="errors.subject"
      />
      <LInput v-model="dueOn" label="Due" type="date" :error="errors.dueOn" />
      <LTextarea
        v-model="body"
        label="Notes"
        optional
        :maxlength="LIMITS.body"
        :error="errors.body"
      />
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
    </form>
    <template #footer>
      <LButton @click="emit('close')">Cancel</LButton>
      <LButton variant="primary" type="submit" form="add-task" :loading="save.loading.value"
        >Add task</LButton
      >
    </template>
  </LDialog>
</template>
