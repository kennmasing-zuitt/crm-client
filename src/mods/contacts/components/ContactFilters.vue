<script setup lang="ts">
import { Search } from 'lucide-vue-next';
import { computed, onBeforeUnmount, ref, watch } from 'vue';

import type { OwnerOption } from '@/components/crm/keys';
import { LFilterBar, LInput, LSegmented, LSelect } from '@/components/ui';

import { isLifecycle, LIFECYCLE_LABEL, LIFECYCLE_OPTIONS } from '../lib/display';
import { LIMITS } from '../lib/form';
import type { ContactListState } from '../lib/views';

// The filter bar under the view tabs: search, lifecycle and owner controls, the set filters as
// removable chips, then the result count and the 32|36 row switch at the right.
const props = defineProps<{
  state: ContactListState;
  owners: readonly OwnerOption[];
  companyTitle: string | null;
  count: string;
}>();
const emit = defineEmits<{ change: [patch: Partial<ContactListState>] }>();
const rows = defineModel<string>('rows', { required: true });

const search = ref(props.state.q);
let timer: ReturnType<typeof setTimeout> | undefined;
watch(search, (value) => {
  clearTimeout(timer);
  timer = setTimeout(() => emit('change', { q: value.trim() }), 250);
});
watch(
  () => props.state.q,
  (q) => {
    if (q !== search.value.trim()) search.value = q;
  },
);
onBeforeUnmount(() => clearTimeout(timer));

const lifecycle = computed({
  get: () => props.state.lifecycle ?? '',
  set: (value: string) => emit('change', { lifecycle: isLifecycle(value) ? value : null }),
});
const owner = computed({
  get: () => props.state.ownerId ?? '',
  set: (value: string) => emit('change', { ownerId: value || null }),
});
const lifecycleOptions = [{ value: '', label: 'All lifecycles' }, ...LIFECYCLE_OPTIONS];
const ownerOptions = computed(() => [
  { value: '', label: 'All owners' },
  ...props.owners.map((o) => ({ value: o.id, label: o.name })),
]);
const ownerName = (id: string) => props.owners.find((o) => o.id === id)?.name ?? 'Other owner';

const chips = computed(() => {
  const s = props.state;
  const out: { key: keyof ContactListState; label: string }[] = [];
  if (s.lifecycle)
    out.push({ key: 'lifecycle', label: `Lifecycle: ${LIFECYCLE_LABEL[s.lifecycle]}` });
  if (s.ownerId && s.view !== 'mine')
    out.push({ key: 'ownerId', label: `Owner: ${ownerName(s.ownerId)}` });
  if (s.companyId)
    out.push({ key: 'companyId', label: `Company: ${props.companyTitle ?? 'Selected'}` });
  if (s.tag) out.push({ key: 'tag', label: `Tag: ${s.tag}` });
  return out;
});
function remove(key: string) {
  if (key === 'lifecycle' || key === 'ownerId' || key === 'companyId' || key === 'tag') {
    emit('change', { [key]: null });
  }
}
const ROWS = [
  { value: '32', label: '32' },
  { value: '36', label: '36' },
];
</script>

<template>
  <form role="search" novalidate @submit.prevent>
    <LFilterBar label="Contact filters" :chips="chips" :count="count" @remove="remove">
      <div class="l-field-narrow">
        <LInput
          v-model="search"
          aria-label="Search contacts"
          type="search"
          size="sm"
          :icon="Search"
          :maxlength="LIMITS.search"
        />
      </div>
      <LSelect v-model="lifecycle" aria-label="Lifecycle" size="sm" :options="lifecycleOptions" />
      <LSelect
        v-if="owners.length && state.view !== 'mine'"
        v-model="owner"
        aria-label="Owner"
        size="sm"
        :options="ownerOptions"
      />
      <template #end>
        <span class="t-meta" aria-hidden="true">Rows</span>
        <LSegmented v-model="rows" label="Row height" :options="ROWS" />
      </template>
    </LFilterBar>
  </form>
</template>
