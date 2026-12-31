<script setup lang="ts">
import { Ellipsis } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';

import NavSheet from './NavSheet.vue';
import { TAB_SLOTS, type ShellNavItem, type ShellUser } from './shellNav';

// Phone navigation: the rail turned on its side. Four entries, then More.
const props = defineProps<{ nav: ShellNavItem[]; current?: string; user: ShellUser }>();
const emit = defineEmits<{ signOut: [] }>();
const open = ref(false);
const tabs = computed(() => props.nav.slice(0, TAB_SLOTS));
const rest = computed(() => props.nav.slice(TAB_SLOTS));
const inRest = computed(() => rest.value.some((item) => item.to === props.current));

function signOut() {
  open.value = false;
  emit('signOut');
}
</script>

<template>
  <nav class="l-tabbar" aria-label="Main">
    <RouterLink
      v-for="item in tabs"
      :key="item.to"
      v-slot="{ href, navigate }"
      :to="item.to"
      custom
    >
      <a :href="href" :aria-current="item.to === current ? 'page' : undefined" @click="navigate">
        <component :is="item.icon" :size="20" :stroke-width="1.5" /><span>{{ item.label }}</span>
      </a>
    </RouterLink>
    <button
      class="l-tabbar-more"
      :class="{ 'is-current': inRest }"
      type="button"
      aria-haspopup="dialog"
      :aria-expanded="open"
      @click="open = true"
    >
      <Ellipsis :size="20" :stroke-width="1.5" /><span>More</span>
    </button>
  </nav>
  <NavSheet
    :open="open"
    :nav="rest"
    :current="current"
    :user="user"
    @close="open = false"
    @sign-out="signOut"
  />
</template>
