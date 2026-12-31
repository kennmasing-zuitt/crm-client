<script setup lang="ts">
import { ref } from 'vue';

import { LButton, LDialog, LDrawer, LInput, LMenu, useToast } from '../components/ui';

const dialog = ref(false);
const drawer = ref(false);
const reason = ref('');
const toast = useToast();
</script>

<template>
  <section class="kit-sec" aria-label="Overlays">
    <h2 class="t-section">Dialog, drawer, menu, toast</h2>
    <div class="l-row">
      <LButton @click="dialog = true">Open dialog</LButton>
      <LButton @click="drawer = true">Open drawer</LButton>
      <LMenu label="More actions" align="start" trigger-class="l-btn">
        <template #trigger>More</template>
        <button type="button" role="menuitem">Reassign</button>
        <button type="button" role="menuitem">Archive</button>
      </LMenu>
      <LButton @click="toast.push({ tone: 'success', text: 'Deal moved to Proposal.' })">
        Show toast
      </LButton>
    </div>
    <LDialog :open="dialog" title="Archive Lakbay Freight Inc.?" @close="dialog = false">
      <LInput v-model="reason" label="Reason" />
      <template #footer>
        <LButton @click="dialog = false">Cancel</LButton>
        <LButton variant="danger" @click="dialog = false">Archive</LButton>
      </template>
    </LDialog>
    <LDrawer :open="drawer" title="Filters" @close="drawer = false">
      <LInput v-model="reason" label="City" />
      <template #footer>
        <LButton @click="drawer = false">Cancel</LButton>
        <LButton variant="primary" @click="drawer = false">Apply</LButton>
      </template>
    </LDrawer>
  </section>
</template>
