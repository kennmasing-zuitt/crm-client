<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { LSpinner } from '@/components/ui';
import type { SegmentRuleInput } from '@/generated/gql/graphql';
import { useQuery } from '@/lib/async/useQuery';

import { previewSegment } from '../segments.api';

// Live preview: the server's count of non-archived matching contacts and up to ten of them,
// 400 ms after the last complete edit. An incomplete rule shows no figure.
const props = defineProps<{ rule: SegmentRuleInput | null }>();
const settled = ref<SegmentRuleInput | null>(props.rule);
let timer: ReturnType<typeof setTimeout> | undefined;
watch(
  () => JSON.stringify(props.rule),
  () => {
    clearTimeout(timer);
    timer = setTimeout(() => (settled.value = props.rule), 400);
  },
);
const preview = useQuery(previewSegment, settled);
const count = computed(() => (props.rule ? preview.data.value?.count : undefined));
const sample = computed(() => (props.rule ? (preview.data.value?.sample ?? []) : []));
const pending = computed(
  () => preview.loading.value || JSON.stringify(settled.value) !== JSON.stringify(props.rule),
);
</script>

<template>
  <section class="l-stack l-stack-sm" aria-labelledby="sg-preview" aria-live="polite">
    <h2 id="sg-preview" class="t-section">Preview</h2>
    <p class="sg-count">
      <template v-if="!rule"><span class="t-meta">Incomplete rule</span></template>
      <template v-else-if="count !== undefined">
        <b class="l-fig" data-preview-count>{{ count.toLocaleString('en-PH') }}</b>
        <span class="t-meta">{{ count === 1 ? 'contact' : 'contacts' }}</span>
      </template>
      <LSpinner v-if="rule && pending" />
    </p>
    <p v-if="rule && preview.error.value" class="l-err" role="alert">
      {{ preview.error.value.message }}
    </p>
    <ul v-if="rule" aria-label="Matching contacts">
      <li v-if="!sample.length && count !== undefined" class="sg-sample">No contacts</li>
      <li v-for="c in sample" :key="c.id" class="sg-sample">
        <RouterLink :to="`/contacts/${c.id}`">{{ c.title }}</RouterLink>
      </li>
    </ul>
  </section>
</template>
