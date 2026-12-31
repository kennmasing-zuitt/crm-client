<script setup lang="ts">
import { Search } from 'lucide-vue-next';
import { computed, onBeforeUnmount, ref, watch } from 'vue';

import type { OwnerOption } from '@/components/crm/keys';
import { LFilterBar, LInput, LSelect } from '@/components/ui';

import {
  INDUSTRY_LABEL,
  INDUSTRY_OPTIONS,
  isIndustry,
  isSize,
  SIZE_LABEL,
  SIZE_OPTIONS,
} from '../lib/display';
import { LIMITS } from '../lib/form';
import type { CompanyListState } from '../lib/views';

// Search, industry, employees and owner, the set filters as removable chips, the count right.
const props = defineProps<{
  state: CompanyListState;
  owners: readonly OwnerOption[];
  count: string;
}>();
const emit = defineEmits<{ change: [patch: Partial<CompanyListState>] }>();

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

const industry = computed({
  get: () => props.state.industry ?? '',
  set: (v: string) => emit('change', { industry: isIndustry(v) ? v : null }),
});
const size = computed({
  get: () => props.state.size ?? '',
  set: (v: string) => emit('change', { size: isSize(v) ? v : null }),
});
const owner = computed({
  get: () => props.state.ownerId ?? '',
  set: (v: string) => emit('change', { ownerId: v || null }),
});
const ownerOptions = computed(() => [
  { value: '', label: 'All owners' },
  ...props.owners.map((o) => ({ value: o.id, label: o.name })),
]);
const chips = computed(() => {
  const s = props.state;
  const out: { key: string; label: string }[] = [];
  if (s.industry) out.push({ key: 'industry', label: `Industry: ${INDUSTRY_LABEL[s.industry]}` });
  if (s.size) out.push({ key: 'size', label: `Employees: ${SIZE_LABEL[s.size]}` });
  if (s.ownerId && s.view !== 'mine') {
    const name = props.owners.find((o) => o.id === s.ownerId)?.name ?? 'Other owner';
    out.push({ key: 'ownerId', label: `Owner: ${name}` });
  }
  return out;
});
function remove(key: string) {
  if (key === 'industry' || key === 'size' || key === 'ownerId') emit('change', { [key]: null });
}
</script>

<template>
  <form role="search" novalidate @submit.prevent>
    <LFilterBar label="Company filters" :chips="chips" :count="count" @remove="remove">
      <div class="l-field-narrow">
        <LInput
          v-model="search"
          aria-label="Search companies"
          type="search"
          size="sm"
          :icon="Search"
          :maxlength="LIMITS.search"
        />
      </div>
      <LSelect
        v-model="industry"
        aria-label="Industry"
        size="sm"
        :options="[{ value: '', label: 'All industries' }, ...INDUSTRY_OPTIONS]"
      />
      <LSelect
        v-model="size"
        aria-label="Employees"
        size="sm"
        :options="[{ value: '', label: 'Any size' }, ...SIZE_OPTIONS]"
      />
      <LSelect
        v-if="owners.length && state.view !== 'mine'"
        v-model="owner"
        aria-label="Owner"
        size="sm"
        :options="ownerOptions"
      />
    </LFilterBar>
  </form>
</template>
