<script setup lang="ts">
import { Menu, Search } from 'lucide-vue-next';
import { ref, useId } from 'vue';

import { useFocusTrap } from '../ui/focusTrap';
import LButton from '../ui/LButton.vue';
import NavList from './NavList.vue';
import type { ShellNavGroup } from './shellNav';

// App frame: left nav (248 px; a sheet under 960 px), top bar with the search field and the
// account menu, then the page. The search field only opens the palette (`/` and ⌘K do too).
defineProps<{ groups: ShellNavGroup[]; productName: string }>();
const emit = defineEmits<{ search: [] }>();
const sheetOpen = ref(false);
const sheet = ref<HTMLElement | null>(null);
const sheetId = useId();
useFocusTrap(
  sheet,
  () => sheetOpen.value,
  () => (sheetOpen.value = false),
);
</script>

<template>
  <div class="l-app">
    <NavList :groups="groups" :product-name="productName" />
    <div class="l-column">
      <header class="l-topbar">
        <LButton
          class="l-topbar-menu"
          variant="ghost"
          :icon="Menu"
          aria-label="Menu"
          aria-haspopup="dialog"
          :aria-expanded="sheetOpen"
          :aria-controls="sheetOpen ? sheetId : undefined"
          @click="sheetOpen = true"
        />
        <button type="button" class="l-search" aria-label="Search" @click="emit('search')">
          <Search :size="16" :stroke-width="1.5" aria-hidden="true" />
          <span>Search</span>
          <span class="l-keycap" aria-hidden="true">/</span>
          <span class="l-keycap" aria-hidden="true">⌘K</span>
        </button>
        <div class="l-topbar-end"><slot name="account" /></div>
      </header>
      <main class="l-main"><slot /></main>
    </div>
    <Teleport to="body">
      <div v-if="sheetOpen" class="l-scrim" @mousedown.self="sheetOpen = false">
        <div
          :id="sheetId"
          ref="sheet"
          class="l-navsheet"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          tabindex="-1"
        >
          <NavList :groups="groups" :product-name="productName" @navigate="sheetOpen = false" />
        </div>
      </div>
    </Teleport>
  </div>
</template>
