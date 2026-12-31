<script setup lang="ts">
import { computed } from 'vue';

import type { RecordRefLike } from '@/lib/registry/types';

import { useCrm } from './useCrm';

// The panels other modules contribute to a record page (src/app/panels.ts), filtered by the
// record's type and the user's permissions. `area` picks the associations pane ('side') or the
// centre column above the timeline ('main').
const props = withDefaults(defineProps<{ record: RecordRefLike; area?: 'side' | 'main' }>(), {
  area: 'side',
});
const { can, panels } = useCrm();
const shown = computed(() =>
  panels.filter(
    (panel) =>
      panel.area === props.area && panel.types.includes(props.record.type) && can(panel.requires),
  ),
);
</script>

<template>
  <div class="l-panels">
    <section
      v-for="panel in shown"
      :key="panel.id"
      class="l-panel-block"
      :aria-label="panel.title"
      :data-panel="panel.id"
    >
      <component :is="panel.component" :record="record" />
    </section>
  </div>
</template>
