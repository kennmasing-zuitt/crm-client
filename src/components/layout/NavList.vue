<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink, useRoute } from 'vue-router';

import { currentNav, formatCount, type ShellNavGroup } from './shellNav';

// The left nav: product name, then each section (label + 32 px text items with an optional count
// at the right end). No icons (DECISIONS 17). Built by the app from the module nav files filtered
// by can(); this component only draws it. A link with a count is named "My day, 7" (label, then
// the figure), never the run-together "My day7".
const props = defineProps<{ groups: ShellNavGroup[]; productName: string }>();
const emit = defineEmits<{ navigate: [] }>();
const route = useRoute();
const current = computed(() =>
  currentNav(
    route.path,
    props.groups.flatMap((g) => g.entries.map((e) => e.to)),
  ),
);
</script>

<template>
  <nav class="l-nav" aria-label="Main">
    <RouterLink class="l-nav-brand" to="/" @click="emit('navigate')">{{ productName }}</RouterLink>
    <div v-for="group in groups" :key="group.key" class="l-nav-group">
      <span v-if="group.label" class="l-nav-label">{{ group.label }}</span>
      <RouterLink
        v-for="item in group.entries"
        :key="item.to"
        :to="item.to"
        :aria-current="item.to === current ? 'page' : undefined"
        :aria-label="
          formatCount(item.count) ? `${item.label}, ${formatCount(item.count)}` : undefined
        "
        @click="emit('navigate')"
      >
        <span class="l-nav-text">{{ item.label }}</span>
        <span v-if="formatCount(item.count)" class="l-nav-count">{{
          formatCount(item.count)
        }}</span>
      </RouterLink>
    </div>
  </nav>
</template>
