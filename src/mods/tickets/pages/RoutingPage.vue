<script setup lang="ts">
import { ArrowDown, ArrowUp, X } from 'lucide-vue-next';
import { computed, ref, watch } from 'vue';

import { LButton, LSelect, LTable, PageHeading, useToast, type Column } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { useQuery } from '@/lib/async/useQuery';
import { formMessage } from '@/lib/forms/fieldErrors';

import { fetchSupportAgents, fetchTicketRouting, setRoutingPool } from '../tickets.api';

// Round-robin pool (tickets:configure): active Support Agents in rotation order, 0-50.
interface Agent {
  id: string;
  name: string;
}
const COLUMNS: Column[] = [
  { key: 'order', label: 'Order', numeric: true },
  { key: 'name', label: 'Agent' },
];
const toast = useToast();
const routing = useQuery(fetchTicketRouting, () => ({}));
const agents = useQuery(fetchSupportAgents, () => ({}));
const pool = ref<Agent[]>([]);
const adding = ref('');
watch(routing.data, (list) => (pool.value = (list ?? []).map(({ id, name }) => ({ id, name }))), {
  immediate: true,
});
const saved = computed(() => (routing.data.value ?? []).map((a) => a.id).join());
const dirty = computed(() => pool.value.map((a) => a.id).join() !== saved.value);
const options = computed(() => [
  { value: '', label: 'Add agent' },
  ...(agents.data.value ?? [])
    .filter((a) => !pool.value.some((p) => p.id === a.id))
    .map((a) => ({ value: a.id, label: a.name })),
]);
const rows = computed(() => pool.value.map((a, i) => ({ ...a, order: i + 1 })));
const save = useMutation(setRoutingPool);
const message = computed(() =>
  formMessage(save.error.value ?? routing.error.value ?? agents.error.value),
);

watch(adding, (id) => {
  const agent = agents.data.value?.find((a) => a.id === id);
  if (agent) pool.value = [...pool.value, { id: agent.id, name: agent.name }];
  adding.value = '';
});
function shift(i: number, step: number) {
  const next = pool.value.slice();
  const [moved] = next.splice(i, 1);
  next.splice(i + step, 0, moved!);
  pool.value = next;
}
const remove = (i: number) => (pool.value = pool.value.filter((_, at) => at !== i));
async function submit() {
  const result = await save.run(pool.value.map((a) => a.id));
  if (!result.ok) return;
  await routing.refetch();
  toast.push({ tone: 'success', text: 'Routing pool saved' });
}
const asRow = (row: unknown) => row as Agent & { order: number };
</script>

<template>
  <div class="l-page">
    <PageHeading
      title="Routing"
      :facts="
        routing.data.value ? [{ value: pool.length, label: 'agents in rotation' }] : undefined
      "
    >
      <template #actions>
        <LButton variant="primary" :disabled="!dirty" :loading="save.loading.value" @click="submit">
          Save
        </LButton>
      </template>
    </PageHeading>
    <div class="l-stack l-form">
      <div class="l-field-narrow">
        <LSelect v-model="adding" aria-label="Add agent" size="sm" :options="options" />
      </div>
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
      <LTable
        :columns="COLUMNS"
        :rows="rows"
        :row-key="(row) => asRow(row).id"
        empty="No agents"
        label="Routing pool"
        compact
      >
        <template #actions="{ row }">
          <LButton
            variant="ghost"
            size="sm"
            :icon="ArrowUp"
            :aria-label="`Move ${asRow(row).name} up`"
            :disabled="asRow(row).order === 1"
            @click="shift(asRow(row).order - 1, -1)"
          />
          <LButton
            variant="ghost"
            size="sm"
            :icon="ArrowDown"
            :aria-label="`Move ${asRow(row).name} down`"
            :disabled="asRow(row).order === pool.length"
            @click="shift(asRow(row).order - 1, 1)"
          />
          <LButton
            variant="ghost"
            size="sm"
            :icon="X"
            :aria-label="`Remove ${asRow(row).name}`"
            @click="remove(asRow(row).order - 1)"
          />
        </template>
      </LTable>
    </div>
  </div>
</template>
