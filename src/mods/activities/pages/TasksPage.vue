<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { useCrm } from '@/components/crm';
import {
  LButton,
  LCheckbox,
  LTable,
  LTabs,
  PageHeading,
  useToast,
  type Column,
} from '@/components/ui';
import { toGraphqlError } from '@/lib/errors/graphqlError';
import { formatDateTime } from '@/lib/format/dates';
import { formMessage } from '@/lib/forms/fieldErrors';
import { recordPath } from '@/mods/search/public';

import { completeTask, fetchMyTasks, type ActivityRow } from '../activities.api';
import FollowUpPrompt from '../components/FollowUpPrompt.vue';
import { firstLink } from '../lib/followUp';
import { announceLogged } from '../lib/signals';
import { dueWord } from '../lib/words';
import '../composer.css';
import '../myday.css';

// My tasks (the activities list): Open / Done tabs on the heading rule, 32 px rows, 50 a page.
// Completing a task asks for a follow-up above the table.
const { can } = useCrm();
const { push } = useToast();
const view = ref<'open' | 'done'>('open');
const rows = ref<ActivityRow[]>([]);
const next = ref<string | null>(null);
const loading = ref(false);
const loaded = ref(false); // this tab's first page is in: until then no figures, table "Loading"
const error = ref('');
const prompt = ref<ActivityRow | null>(null);
const busy = ref(new Set<string>());
const now = ref(new Date());
const open = computed(() => view.value === 'open');
const tabs = [
  { key: 'open', label: 'Open' },
  { key: 'done', label: 'Done' },
];
const columns = computed<Column[]>(() => [
  { key: 'subject', label: 'Subject' },
  { key: 'record', label: 'Record', wide: true },
  { key: 'assigneeName', label: 'Assignee', wide: true },
  open.value ? { key: 'due', label: 'Due' } : { key: 'doneAt', label: 'Done' },
]);
const overdue = computed(() =>
  open.value ? rows.value.filter((t) => dueWord(t.dueOn ?? '', now.value).tone === 'danger') : [],
);
const facts = computed(() =>
  loaded.value
    ? [
        { value: rows.value.length, label: next.value ? 'shown' : open.value ? 'open' : 'done' },
        ...(open.value ? [{ value: overdue.value.length, label: 'overdue' }] : []),
      ]
    : undefined,
);

async function load(cursor: string | null) {
  loading.value = true;
  error.value = '';
  try {
    const page = await fetchMyTasks({ open: open.value, cursor });
    rows.value = cursor ? [...rows.value, ...page.items] : page.items;
    next.value = page.nextCursor;
    now.value = new Date();
    loaded.value = true;
  } catch (thrown) {
    error.value = toGraphqlError(thrown).message;
  } finally {
    loading.value = false;
  }
}
function reload() {
  prompt.value = null;
  loaded.value = false;
  void load(null);
}
watch(view, reload, { immediate: true });

async function complete(task: ActivityRow) {
  if (busy.value.has(task.id)) return;
  busy.value = new Set(busy.value).add(task.id);
  try {
    const done = await completeTask(task);
    rows.value = rows.value.filter((t) => t.id !== task.id);
    prompt.value = done;
    announceLogged({ record: { type: 'ACTIVITY', id: task.id }, activity: done });
  } catch (thrown) {
    push({ tone: 'error', text: formMessage(toGraphqlError(thrown)) });
    if (toGraphqlError(thrown).code === 'VERSION_CONFLICT') void load(null);
  } finally {
    const left = new Set(busy.value);
    left.delete(task.id);
    busy.value = left;
  }
}
function answered(task: ActivityRow | null) {
  prompt.value = null;
  if (task) void load(null);
}
const linkOf = (t: ActivityRow) => firstLink(t.links);
</script>

<template>
  <div class="l-page">
    <PageHeading title="Tasks" :facts="facts" />
    <LTabs v-model="view" :tabs="tabs" label="Tasks" />
    <FollowUpPrompt
      v-if="prompt"
      :source="prompt"
      :title="`Done: ${prompt.subject}`"
      @done="answered"
    />
    <p v-if="error" class="l-err" role="alert">{{ error }}</p>
    <LTable
      v-else
      :columns="columns"
      :rows="rows"
      :row-key="(t) => t.id"
      :empty="loading ? 'Loading' : 'No tasks'"
      label="Tasks"
      compact
    >
      <template #cell-subject="{ row }">
        <span class="l-row l-row-nowrap">
          <LCheckbox
            v-if="open && can('activities:write')"
            :model-value="false"
            :disabled="busy.has(row.id)"
            @update:model-value="complete(row)"
            ><span class="l-sr">Done: {{ row.subject }}</span></LCheckbox
          >
          <span class="l-truncate">{{ row.subject }}</span>
        </span>
      </template>
      <template #cell-record="{ row }">
        <RouterLink v-if="linkOf(row) && recordPath(linkOf(row)!)" :to="recordPath(linkOf(row)!)!">
          {{ linkOf(row)!.title }}
        </RouterLink>
      </template>
      <template #cell-assigneeName="{ row }">{{ row.assignee?.name ?? '' }}</template>
      <template #cell-due="{ row }">
        <span :class="{ 'a-row-end is-danger': dueWord(row.dueOn ?? '', now).tone === 'danger' }">
          {{ dueWord(row.dueOn ?? '', now).text }}
        </span>
      </template>
      <template #cell-doneAt="{ row }">{{ formatDateTime(row.doneAt) }}</template>
    </LTable>
    <LButton v-if="next" variant="ghost" :loading="loading" @click="load(next)">Show more</LButton>
  </div>
</template>
