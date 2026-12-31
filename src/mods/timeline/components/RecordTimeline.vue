<script setup lang="ts">
import { ref, watch } from 'vue';

import RecordTimelineList from '@/components/crm/RecordTimelineList.vue';
import type { TimelineItem } from '@/components/crm/timeline';
import { LButton, LSpinner } from '@/components/ui';
import type { RecordRefLike } from '@/lib/registry/types';
import { toGraphqlError } from '@/lib/errors/graphqlError';

import { fetchTimeline } from '../timeline.api';

// A record's timeline from the server: 30 entries at a time, "Show more" for the next page.
const props = defineProps<{ record: RecordRefLike }>();
const items = ref<TimelineItem[]>([]);
const next = ref<string | null>(null);
const loading = ref(false);
const error = ref('');

async function load(cursor: string | null) {
  loading.value = true;
  error.value = '';
  try {
    const page = await fetchTimeline({ ...props.record, cursor });
    items.value = cursor ? [...items.value, ...page.items] : page.items;
    next.value = page.nextCursor;
  } catch (thrown) {
    error.value = toGraphqlError(thrown).message;
  } finally {
    loading.value = false;
  }
}
watch(
  () => `${props.record.type}:${props.record.id}`,
  () => void load(null),
  { immediate: true },
);
defineExpose({ reload: () => load(null) });
</script>

<template>
  <section aria-label="Timeline">
    <p v-if="error" class="l-err" role="alert">{{ error }}</p>
    <LSpinner v-else-if="loading && !items.length" />
    <RecordTimelineList v-else :items="items" />
    <LButton v-if="next" variant="ghost" :loading="loading" @click="load(next)">Show more</LButton>
  </section>
</template>
