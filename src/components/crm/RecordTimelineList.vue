<script setup lang="ts">
import { computed, ref } from 'vue';

import TimelineTag from '../ui/TimelineTag.vue';
import { groupByDay, tagFor, whenOf, type TimelineItem } from './timeline';

// A record's timeline: Upcoming first, then history grouped by Manila day under a 28 px header
// with its count. One 36 px line per entry: type tag (outlined = scheduled, filled = done),
// summary, then time and actor right-aligned. A click opens the line in place to show it all.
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
      <h3 class="l-timeline-day" :class="{ 'is-today': day.today }">
        <span>{{ day.label }}</span><span class="l-fig">{{ day.items.length }}</span>
      </h3>
      <ul>
        <li v-for="item in day.items" :key="item.id">
          <button
            type="button"
            class="l-timeline-entry"
            :class="{ 'is-open': open.has(item.id) }"
            :aria-expanded="open.has(item.id)"
            @click="toggle(item.id)"
          >
            <TimelineTag
              :label="tagFor(item.kind)"
              :variant="item.scheduled ? 'scheduled' : 'done'"
            />
            <span class="l-timeline-summary">{{ item.summary }}</span>
            <span class="l-timeline-meta">{{ whenOf(item, now) }} · {{ item.actorName }}</span>
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>
