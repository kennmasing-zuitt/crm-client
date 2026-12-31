<script setup lang="ts">
import { computed, ref } from 'vue';

import { LCheckbox, useToast } from '@/components/ui';
import { formMessage } from '@/lib/forms/fieldErrors';
import { toGraphqlError } from '@/lib/errors/graphqlError';
import { recordPath } from '@/mods/search/public';

import { completeTask, type ActivityRow } from '../activities.api';
import { firstLink, linkTitle } from '../lib/followUp';
import { announceLogged } from '../lib/signals';
import { dueWord } from '../lib/words';
import FollowUpPrompt from './FollowUpPrompt.vue';

// My day Tasks: overdue (2 px danger rule) then due today. The checkbox completes the task in
// place, then the row asks for a follow-up; the row leaves once that is answered.
const props = defineProps<{ overdue: ActivityRow[]; due: ActivityRow[]; now: Date }>();
const emit = defineEmits<{ changed: [] }>();
const { push } = useToast();
const done = ref(new Map<string, ActivityRow>());
const busy = ref(new Set<string>());
const gone = ref(new Set<string>());
const groups = computed(() =>
  [
    { key: 'overdue', label: 'Overdue', rows: props.overdue },
    { key: 'today', label: 'Today', rows: props.due },
  ]
    .map((g) => ({ ...g, rows: g.rows.filter((t) => !gone.value.has(t.id)) }))
    .filter((g) => g.rows.length),
);
const count = computed(() => groups.value.reduce((n, g) => n + g.rows.length, 0));

function linkOf(task: ActivityRow): string | null {
  const ref = firstLink(task.links);
  return ref ? recordPath(ref) : null;
}
async function complete(task: ActivityRow) {
  if (busy.value.has(task.id) || done.value.has(task.id)) return;
  busy.value = new Set(busy.value).add(task.id);
  try {
    const finished = await completeTask(task);
    done.value = new Map(done.value).set(task.id, finished);
    announceLogged({ record: { type: 'ACTIVITY', id: task.id }, activity: finished });
  } catch (thrown) {
    push({ tone: 'error', text: formMessage(toGraphqlError(thrown)) });
    if (toGraphqlError(thrown).code === 'VERSION_CONFLICT') emit('changed');
  } finally {
    const next = new Set(busy.value);
    next.delete(task.id);
    busy.value = next;
  }
}
function answered(task: ActivityRow) {
  gone.value = new Set(gone.value).add(task.id);
  const open = new Map(done.value);
  open.delete(task.id);
  done.value = open;
  // A refetch drops done tasks, so wait until no other row is still asking.
  if (!open.size) emit('changed');
}
</script>

<template>
  <section class="a-card" aria-labelledby="myday-tasks">
    <h2 id="myday-tasks" class="t-section">
      Tasks <span class="l-count l-fig">{{ count }}</span>
    </h2>
    <ul v-if="!groups.length" class="a-list">
      <li class="a-row"><span class="l-muted">No tasks</span></li>
    </ul>
    <template v-for="group in groups" :key="group.key">
      <h3 class="a-sub">
        {{ group.label }} <span class="l-fig">{{ group.rows.length }}</span>
      </h3>
      <ul class="a-list" :aria-label="group.label">
        <li v-for="task in group.rows" :key="task.id" :data-task="task.id">
          <div class="a-row" :class="{ 'is-overdue': group.key === 'overdue' }">
            <LCheckbox
              :model-value="done.has(task.id)"
              :disabled="busy.has(task.id) || done.has(task.id)"
              @update:model-value="complete(task)"
              ><span class="l-sr">Done: {{ task.subject }}</span></LCheckbox
            >
            <span class="a-row-main">
              <RouterLink v-if="linkOf(task)" :to="linkOf(task)!">{{ task.subject }}</RouterLink>
              <template v-else>{{ task.subject }}</template>
              <span class="l-sr">, </span
              ><span class="a-row-meta">{{ linkTitle(task.links) }}</span>
            </span>
            <span
              class="a-row-end"
              :class="dueWord(task.dueOn ?? '', now).tone === 'danger' && 'is-danger'"
              >{{ dueWord(task.dueOn ?? '', now).text }}</span
            >
          </div>
          <div v-if="done.get(task.id)" class="a-row-prompt">
            <FollowUpPrompt
              :source="done.get(task.id)!"
              :title="`Done: ${task.subject}`"
              @done="answered(task)"
            />
          </div>
        </li>
      </ul>
    </template>
  </section>
</template>
