<script setup lang="ts">
import { computed, ref } from 'vue';

import { formatTime } from '@/lib/format/dates';

import { glyphFor, groupByDay, type TimelineItem } from './timeline';

// A record's history: one 36 px line per entry (glyph, summary, actor and time), grouped by
// Manila day under a 28 px day header. A click opens the line in place to show it all.
const props = withDefaults(
  defineProps<{ items: readonly TimelineItem[]; now?: Date; empty?: string }>(),
  { now: () => new Date(), empty: 'No activity' },
);
const days = computed(() => groupByDay(props.items, props.now));
const open = ref<Set<string>>(new Set());
function toggle(id: string) {
  const next = new Set(open.value);
  if (!next.delete(id)) next.add(id);
  open.value = next;
}
</script>

<template>
  <div class="l-timeline">
    <p v-if="!items.length" class="l-empty">{{ empty }}</p>
    <section v-for="day in days" :key="day.key" :aria-label="day.label">
      <h3 class="l-timeline-day">{{ day.label }}</h3>
      <ul>
        <li v-for="item in day.items" :key="item.id">
          <button
            type="button"
            class="l-timeline-entry"
            :class="{ 'is-open': open.has(item.id) }"
            :aria-expanded="open.has(item.id)"
            @click="toggle(item.id)"
          >
            <component
              :is="glyphFor(item.kind)"
              :size="16"
              :stroke-width="1.5"
              aria-hidden="true"
            />
            <span class="l-timeline-summary">{{ item.summary }}</span>
            <span class="l-timeline-meta">{{ item.actorName }} · {{ formatTime(item.at) }}</span>
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>
