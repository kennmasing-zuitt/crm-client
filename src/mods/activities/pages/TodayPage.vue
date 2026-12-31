<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { useCrm } from '@/components/crm';
import { LButton, LSpinner, PageHeading, type HeadingFact } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import { formatDay } from '@/lib/format/dates';
import { setNavCount } from '@/lib/registry/navCounts';

import { fetchMyDay } from '../activities.api';
import AddTaskDialog from '../components/AddTaskDialog.vue';
import DealsCard from '../components/DealsCard.vue';
import SlaCard from '../components/SlaCard.vue';
import TasksCard from '../components/TasksCard.vue';
import '../composer.css';
import '../myday.css';

// My day (WINNER graft 1): one screen, a 2 x 2 grid of Tasks, Follow-ups, Stale deals and SLA
// risk. A list the reader has no permission for is left out (the server returns [] for it).
const { can } = useCrm();
const day = useQuery(fetchMyDay);
const now = ref(new Date());
const adding = ref(false);
watch(day.data, () => (now.value = new Date()));
const showDeals = computed(() => can('deals:read'));
const showTickets = computed(() => can('tickets:read'));
const taskCount = computed(() =>
  day.data.value ? day.data.value.overdue.length + day.data.value.tasksDue.length : null,
);
// Nav count: open tasks due today or earlier; none shows no figure.
watch(taskCount, (n) => setNavCount('/today', n || null), { immediate: true });
const plural = (n: number, one: string, many: string) => ({
  value: n,
  label: n === 1 ? one : many,
});

const facts = computed<HeadingFact[]>(() => {
  const d = day.data.value;
  const [weekday = '', ...date] = formatDay(now.value).split(' ');
  const out: HeadingFact[] = [{ lead: weekday, value: date.join(' ') }];
  if (!d) return out;
  out.push(plural(d.overdue.length + d.tasksDue.length, 'task', 'tasks'));
  out.push({ value: d.overdue.length, label: 'overdue' });
  if (showDeals.value) {
    out.push(plural(d.followUps.length, 'follow-up', 'follow-ups'));
    out.push(plural(d.staleDeals.length, 'stale deal', 'stale deals'));
  }
  if (showTickets.value) out.push({ value: d.breachingTickets.length, label: 'SLA risk' });
  return out;
});
function added() {
  adding.value = false;
  void day.refetch();
}
</script>

<template>
  <div class="l-page">
    <PageHeading title="My day" :facts="facts">
      <template v-if="can('activities:write')" #actions>
        <LButton variant="primary" @click="adding = true">Add task</LButton>
      </template>
    </PageHeading>
    <p v-if="day.error.value" class="l-err" role="alert">{{ day.error.value.message }}</p>
    <LSpinner v-else-if="!day.data.value" />
    <div v-else class="a-grid">
      <div class="a-col">
        <TasksCard
          :overdue="day.data.value.overdue"
          :due="day.data.value.tasksDue"
          :now="now"
          @changed="day.refetch()"
        />
        <DealsCard
          v-if="showDeals"
          variant="followUps"
          :rows="day.data.value.followUps"
          :now="now"
        />
      </div>
      <div v-if="showDeals || showTickets" class="a-col">
        <DealsCard v-if="showDeals" variant="stale" :rows="day.data.value.staleDeals" :now="now" />
        <SlaCard v-if="showTickets" :rows="day.data.value.breachingTickets" :now="now" />
      </div>
    </div>
    <AddTaskDialog :open="adding" @close="adding = false" @added="added" />
  </div>
</template>
