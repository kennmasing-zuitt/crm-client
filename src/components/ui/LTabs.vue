<script setup lang="ts">
defineProps<{ tabs: { key: string; label: string; count?: number }[]; label?: string }>();
const model = defineModel<string>({ default: '' });

function move(event: KeyboardEvent, step: number) {
  const list = (event.currentTarget as HTMLElement).parentElement;
  const all = Array.from(list?.querySelectorAll<HTMLButtonElement>('[role=tab]') ?? []);
  const at = all.indexOf(event.currentTarget as HTMLButtonElement);
  const next = all[(at + step + all.length) % all.length];
  next?.focus();
  next?.click();
}
</script>

<template>
  <div class="l-tabs" role="tablist" :aria-label="label">
    <button
      v-for="t in tabs"
      :key="t.key"
      type="button"
      role="tab"
      :aria-selected="t.key === model"
      :tabindex="t.key === model ? 0 : -1"
      @click="model = t.key"
      @keydown.right.prevent="move($event, 1)"
      @keydown.left.prevent="move($event, -1)"
    >
      {{ t.label }}<span v-if="t.count !== undefined" class="l-n">{{ t.count }}</span>
    </button>
    <div v-if="$slots.end" class="l-tabs-end"><slot name="end" /></div>
  </div>
</template>
