<script setup lang="ts">
import { Search } from 'lucide-vue-next';
import { computed, ref } from 'vue';

import { LDataRow, LInput } from '@/components/ui';
import { formatDate, formatDateTime } from '@/lib/format/dates';

import type { Company } from '../companies.api';
import { INDUSTRY_LABEL, SIZE_LABEL } from '../lib/display';
import { formatPhone } from '../lib/format';

// The company's properties pane: label/value rows with a field search at the top.
const props = defineProps<{ company: Company }>();
const q = ref('');
const all = computed(() => {
  const c = props.company;
  const list: [string, string | null | undefined][] = [
    ['Domain', c.domain],
    ['Phone', formatPhone(c.phone)],
    ['Industry', c.industry ? INDUSTRY_LABEL[c.industry] : null],
    ['Employees', c.size ? SIZE_LABEL[c.size] : null],
    ['City', c.city],
    ['Province', c.province],
    ['Owner', c.owner.name],
    ['Created', formatDate(c.createdAt)],
    ['Last activity', formatDateTime(c.lastActivityAt)],
  ];
  return list.filter(([, v]) => v).map(([label, value]) => ({ label, value: value! }));
});
const shown = computed(() => {
  const term = q.value.trim().toLowerCase();
  return term
    ? all.value.filter((p) => `${p.label} ${p.value}`.toLowerCase().includes(term))
    : all.value;
});
</script>

<template>
  <aside class="l-stack" aria-label="Properties">
    <LInput v-model="q" aria-label="Search properties" type="search" size="sm" :icon="Search" />
    <section class="l-section">
      <h2 class="t-section">
        Details <span class="l-count">{{ shown.length }}</span>
      </h2>
      <dl class="l-datarows">
        <LDataRow v-for="p in shown" :key="p.label" :label="p.label">
          <a v-if="p.label === 'Phone'" :href="`tel:${company.phone}`">{{ p.value }}</a>
          <span v-else-if="p.label === 'Domain'" class="l-nav-text" :title="p.value">{{
            p.value
          }}</span>
          <template v-else>{{ p.value }}</template>
        </LDataRow>
      </dl>
    </section>
  </aside>
</template>
