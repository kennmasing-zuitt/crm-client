<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { LButton, LTabs, useToast } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { formMessage } from '@/lib/forms/fieldErrors';
import type { RecordRefLike } from '@/lib/registry/types';

import { logActivity, type ActivityRow } from '../activities.api';
import {
  checkForm,
  emptyForm,
  KIND_LABEL,
  KINDS,
  toInput,
  type ComposerForm,
  type ComposerKind,
} from '../lib/compose';
import { announceLogged, onLogRequest } from '../lib/signals';
import { shortDay } from '../lib/words';
import '../composer.css';
import ComposerFields from './ComposerFields.vue';
import FollowUpPrompt from './FollowUpPrompt.vue';

// The Log composer (a1 contact.html, DESIGN.md record page): Call / Email / Meeting / Note /
// Task tabs above the record's timeline. Save is secondary because the page header holds the
// primary "Log call". After a call without a follow-up date it asks for one in place.
const props = defineProps<{ record: RecordRefLike }>();
const { push } = useToast();
const root = ref<HTMLElement | null>(null);
const kind = ref<ComposerKind>('CALL');
const tabs = KINDS.map((key) => ({ key, label: KIND_LABEL[key] }));
let defaultWhen = '';
const form = ref<ComposerForm>(fresh());
const checked = ref<Record<string, string>>({});
const prompt = ref<ActivityRow | null>(null);
const save = useMutation(logActivity);
const FIELDS = ['subject', 'body', 'durationMin', 'occurredAt', 'followUpOn', 'dueOn'];
const errors = computed(() => ({ ...save.fieldErrors.value, ...checked.value }));
const message = computed(() => formMessage(save.error.value, FIELDS));

function fresh(): ComposerForm {
  const next = emptyForm(new Date());
  defaultWhen = next.when;
  return next;
}
function clear() {
  form.value = fresh();
  checked.value = {};
  save.reset();
}
function pick(next: string) {
  kind.value = next as ComposerKind;
  prompt.value = null;
  checked.value = {};
  save.reset();
}

async function openOn(next: ComposerKind) {
  pick(next);
  await nextTick();
  root.value?.scrollIntoView({ block: 'nearest' });
  root.value?.querySelector<HTMLElement>('[role=tabpanel] :is(select, input, textarea)')?.focus();
}
onLogRequest(() => props.record, openOn);
// The record header may also hand off through the route (c-people): ?compose=call|email|...
const route = useRoute();
const router = useRouter();
const asked = () => String(route.query.compose ?? '').toUpperCase();
const fromRoute = () => KINDS.find((k) => k === asked());
onMounted(() => {
  const next = fromRoute();
  if (next) void openOn(next);
});
watch(asked, () => {
  const next = fromRoute();
  if (next) void openOn(next);
});
function clearAsked() {
  if (!route.query.compose) return;
  const query = { ...route.query };
  delete query.compose;
  void router.replace({ query });
}

async function submit() {
  const at = kind.value;
  checked.value = checkForm(at, form.value, new Date());
  if (Object.keys(checked.value).length) return;
  const result = await save.run(toInput(at, form.value, props.record, defaultWhen));
  if (!result.ok) return;
  const followUpOn = form.value.followUpOn;
  clear();
  clearAsked();
  announceLogged({ record: props.record, activity: result.data });
  const logged = at === 'TASK' ? 'Task added' : `${KIND_LABEL[at]} logged`;
  push({
    tone: 'success',
    text: followUpOn ? `${logged} · follow-up task ${shortDay(followUpOn)}` : logged,
  });
  if (at === 'CALL' && !followUpOn) prompt.value = result.data;
}
function promptDone(task: ActivityRow | null) {
  if (task && prompt.value) announceLogged({ record: props.record, activity: task });
  prompt.value = null;
}
</script>

<template>
  <div ref="root" class="a-composer" data-composer>
    <LTabs :model-value="kind" :tabs="tabs" label="Log" @update:model-value="pick" />
    <FollowUpPrompt v-if="prompt" :source="prompt" title="Call logged" @done="promptDone" />
    <form
      v-else
      class="a-composer-body"
      role="tabpanel"
      :aria-label="KIND_LABEL[kind]"
      novalidate
      @submit.prevent="submit"
    >
      <ComposerFields v-model:form="form" :kind="kind" :errors="errors" />
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
      <div class="a-composer-actions">
        <LButton @click="clear">Cancel</LButton>
        <LButton type="submit" :loading="save.loading.value">Save</LButton>
      </div>
    </form>
  </div>
</template>
