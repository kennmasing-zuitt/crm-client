<script setup lang="ts">
import { LogOut, X } from 'lucide-vue-next';
import { ref, useId } from 'vue';
import { RouterLink } from 'vue-router';

import { useFocusTrap } from '../ui/focusTrap';
import LButton from '../ui/LButton.vue';
import { initialsOf, type ShellNavItem, type ShellUser } from './shellNav';

// Phone only: the entries that do not fit the tab bar, who is signed in, and Sign out.
const props = defineProps<{
  open: boolean;
  nav: ShellNavItem[];
  current?: string;
  user: ShellUser;
}>();
const emit = defineEmits<{ close: []; signOut: [] }>();
const panel = ref<HTMLElement | null>(null);
const titleId = useId();
useFocusTrap(
  panel,
  () => props.open,
  () => emit('close'),
);
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="l-scrim l-scrim-sheet" @mousedown.self="emit('close')">
      <div
        ref="panel"
        class="l-sheet"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
      >
        <header class="l-sheet-head">
          <span class="l-avatar" aria-hidden="true">{{ initialsOf(user.name) }}</span>
          <p :id="titleId" class="l-user-nm">
            <b>{{ user.name }}</b><small>{{ user.roleLabel }}</small>
          </p>
          <LButton variant="ghost" :icon="X" aria-label="Close" @click="emit('close')" />
        </header>
        <nav class="l-sheet-nav" aria-label="More">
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
              @click="
                navigate($event);
                emit('close');
              "
            >
              <component :is="item.icon" :size="20" :stroke-width="1.5" />{{ item.label }}
            </a>
          </RouterLink>
          <button type="button" @click="emit('signOut')">
            <LogOut :size="20" :stroke-width="1.5" />Sign out
          </button>
        </nav>
      </div>
    </div>
  </Teleport>
</template>
