<script setup lang="ts">
import { X } from 'lucide-vue-next';
import { computed, ref, watch } from 'vue';

import { RecordPicker, type RecordHit } from '@/components/crm';

import { LIMITS } from '../lib/stages';

// Up to 10 linked contacts: pick one at a time, each shows as a chip with a remove button.
const props = withDefaults(defineProps<{ error?: string | null }>(), { error: null });
const model = defineModel<RecordHit[]>({ default: () => [] });
const pick = ref<RecordHit | null>(null);
const full = computed(() => model.value.length >= LIMITS.contacts);
const label = 'Contacts';

watch(pick, (hit) => {
  if (!hit) return;
  if (!model.value.some((c) => c.id === hit.id)) model.value = [...model.value, hit];
  pick.value = null;
});
const remove = (id: string) => (model.value = model.value.filter((c) => c.id !== id));
</script>

<template>
  <div class="l-stack l-stack-sm">
    <RecordPicker
      v-if="!full"
      v-model="pick"
      :label="label"
      :types="['CONTACT']"
      :error="props.error"
    />
    <p v-else class="l-field-label">{{ label }}</p>
    <ul v-if="model.length" class="l-row" aria-label="Linked contacts">
      <li v-for="c in model" :key="c.id" class="l-chip">
        {{ c.title }}
        <button
          type="button"
          class="l-link-btn"
          :aria-label="`Remove ${c.title}`"
          @click="remove(c.id)"
        >
          <X :size="14" :stroke-width="1.5" />
        </button>
      </li>
    </ul>
  </div>
</template>
