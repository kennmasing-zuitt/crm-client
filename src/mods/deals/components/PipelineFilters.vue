<script setup lang="ts">
import { Plus } from 'lucide-vue-next';
import { computed } from 'vue';

import { LFilterBar, LMenu, LSegmented, LSelect } from '@/components/ui';
import type { PipelineScope } from '@/generated/gql/graphql';

import { STAGES, STAGE_LABEL, asScope, asStage } from '../lib/stages';
import { clearFilter, filterChips, type DealView, type FilterKey } from '../lib/view';

// Under the heading: Filter (Stale, Follow-up due), Owner, Stage (table), the set filters as
// chips; right: the count, Mine / Team / All and the Table / Board switch.
const props = defineProps<{
  view: DealView;
  owners: readonly { id: string; name: string }[];
  count: string;
  scopeOptions: { value: PipelineScope; label: string; disabled: boolean }[];
}>();
const emit = defineEmits<{ change: [view: DealView] }>();
const set = (patch: Partial<DealView>) => emit('change', { ...props.view, ...patch });

const ownerOptions = computed(() => [
  { value: '', label: 'All owners' },
  ...props.owners.map((o) => ({ value: o.id, label: o.name })),
]);
const stageOptions = [
  { value: '', label: 'All stages' },
  ...STAGES.map((s) => ({ value: s, label: STAGE_LABEL[s] })),
];
const chips = computed(() =>
  filterChips(props.view, (id) => props.owners.find((o) => o.id === id)?.name ?? 'Unknown'),
);
const owner = computed({
  get: () => props.view.ownerId ?? '',
  set: (v) => set({ ownerId: v || null }),
});
const stage = computed({
  get: () => props.view.stage ?? '',
  set: (v) => set({ stage: asStage(v) }),
});
const scope = computed({
  get: () => props.view.scope,
  set: (v: string) => set({ scope: asScope(v) ?? props.view.scope }),
});
const mode = computed({
  get: () => props.view.view,
  set: (v: string) => set({ view: v === 'table' ? 'table' : 'board' }),
});
const remove = (key: string) => emit('change', clearFilter(props.view, key as FilterKey));
</script>

<template>
  <LFilterBar label="Deal filters" :chips="chips" :count="count" @remove="remove">
    <LMenu label="Filter" align="start" trigger-class="l-btn l-btn-ghost l-btn-sm deal-filter-add">
      <template #trigger><Plus :size="14" :stroke-width="1.5" /><span>Filter</span></template>
      <button
        type="button"
        role="menuitem"
        :aria-pressed="view.stale"
        @click="set({ stale: !view.stale })"
      >
        Stale
      </button>
      <button
        type="button"
        role="menuitem"
        :aria-pressed="view.followUpDue"
        @click="set({ followUpDue: !view.followUpDue })"
      >
        Follow-up due
      </button>
    </LMenu>
    <LSelect
      v-model="owner"
      class="deal-filter-select"
      aria-label="Owner"
      size="sm"
      :options="ownerOptions"
    />
    <LSelect
      v-if="view.view === 'table'"
      v-model="stage"
      aria-label="Stage"
      size="sm"
      :options="stageOptions"
    />
    <template #end>
      <LSegmented v-model="scope" label="Whose deals" :options="scopeOptions" />
      <LSegmented
        v-model="mode"
        label="View"
        :options="[
          { value: 'table', label: 'Table' },
          { value: 'board', label: 'Board' },
        ]"
      />
    </template>
  </LFilterBar>
</template>
