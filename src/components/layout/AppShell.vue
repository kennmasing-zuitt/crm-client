<script setup lang="ts">
import { LogOut } from 'lucide-vue-next';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';

import { fmtDayDate } from '../ui/format';
import { currentNav, initialsOf, type ShellNavItem, type ShellUser } from './shellNav';
import TabBar from './TabBar.vue';

const props = defineProps<{
  nav: ShellNavItem[];
  user: ShellUser;
  productName: string;
}>();
const emit = defineEmits<{ signOut: [] }>();
const route = useRoute();
const head = ref<HTMLElement | null>(null);
const headHeight = ref(48);
let observer: ResizeObserver | undefined;

const initials = computed(() => initialsOf(props.user.name));
const today = computed(() => fmtDayDate(new Date()));
const current = computed(() =>
  currentNav(
    route.path,
    props.nav.map((item) => item.to),
  ),
);
onMounted(() => {
  if (!head.value || typeof ResizeObserver === 'undefined') return;
  observer = new ResizeObserver(() => (headHeight.value = head.value?.offsetHeight ?? 48));
  observer.observe(head.value);
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <div class="l-app" :style="{ '--head-h': `${headHeight}px` }">
    <header ref="head" class="l-shell-head">
      <div class="l-top">
        <RouterLink class="l-brand" to="/" :aria-label="`${productName} home`">
          <span class="l-mark" aria-hidden="true">{{ productName.charAt(0) }}</span><span>{{
            productName
          }}</span>
        </RouterLink>
        <div class="l-top-meta">
          <span>{{ today }}</span>
        </div>
        <div class="l-user">
          <span class="l-avatar" aria-hidden="true">{{ initials }}</span>
          <span class="l-user-nm">
            <b>{{ user.name }}</b><small>{{ user.roleLabel }}</small>
          </span>
        </div>
      </div>
    </header>
    <div class="l-shell">
      <aside class="l-rail">
        <nav aria-label="Main">
          <RouterLink
            v-for="item in nav"
            :key="item.to"
            v-slot="{ href, navigate }"
            :to="item.to"
            custom
          >
            <a
              :href="href"
              :aria-current="item.to === current ? 'page' : undefined"
              @click="navigate"
            >
              <component :is="item.icon" :size="20" :stroke-width="1.5" />{{ item.label }}
            </a>
          </RouterLink>
          <button class="l-rail-end" type="button" @click="emit('signOut')">
            <LogOut :size="20" :stroke-width="1.5" />Sign out
          </button>
        </nav>
      </aside>
      <main class="l-main"><slot /></main>
    </div>
    <TabBar :nav="nav" :current="current" :user="user" @sign-out="emit('signOut')" />
  </div>
</template>
