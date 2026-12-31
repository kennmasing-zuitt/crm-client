<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink, useRoute } from 'vue-router';

import { currentNav, type ShellNavGroup } from './shellNav';

// The left nav: product name, then each section (label + 32 px items). Built by the app from
// the module nav files filtered by can(); this component only draws it.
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
        @click="emit('navigate')"
      >
        <component :is="item.icon" :size="16" :stroke-width="1.5" aria-hidden="true" />{{
          item.label
        }}
      </RouterLink>
    </div>
  </nav>
</template>
