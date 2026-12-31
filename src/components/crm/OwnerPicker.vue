<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import LSelect from '../ui/LSelect.vue';
import type { OwnerOption } from './keys';
import { useCrm } from './useCrm';

// Pick an owner from the people records may be assigned to (`assignableOwners`, provided by
// the app). The list is already scoped by the server: a Sales Manager sees only their team.
withDefaults(defineProps<{ label?: string; error?: string | null }>(), {
  label: 'Owner',
  error: null,
});
const model = defineModel<string>({ default: '' });
const { loadOwners } = useCrm();
const owners = ref<OwnerOption[]>([]);
const failed = ref('');
const options = computed(() =>
  owners.value.map((o) => ({ value: o.id, label: o.team ? `${o.name} · ${o.team}` : o.name })),
);
onMounted(async () => {
  try {
    owners.value = await loadOwners();
  } catch {
    failed.value = 'Owners could not be loaded.';
  }
});
</script>

<template>
  <LSelect v-model="model" :label="label" :options="options" :error="error || failed" />
</template>
