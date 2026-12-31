<script setup lang="ts" generic="T">
import { useRouter } from 'vue-router';

import type { Column } from './table';

// The data table: sticky header, 36 px rows, text left, numbers right (tabular), never wraps.
// The row is the click target when `rowTo` is given; its first cell is also a real link so the
// row works from the keyboard. Empty: the headers plus one plain row (`empty`, e.g. "No deals").
const props = withDefaults(
  defineProps<{
    columns: Column[];
    rows: readonly T[];
    rowKey: (row: T) => string;
    empty: string;
    label: string;
    rowTo?: (row: T) => string;
    selected?: string | null;
    compact?: boolean;
  }>(),
  { rowTo: undefined, selected: null },
);
const router = useRouter();

function cell(row: T, key: string): unknown {
  return (row as Record<string, unknown>)[key];
}
function open(row: T, event: MouseEvent) {
  if (!props.rowTo || (event.target as HTMLElement).closest('a,button,input,label')) return;
  void router.push(props.rowTo(row));
}
</script>

<template>
  <div class="l-table-wrap">
    <table class="l-table" :class="{ 'is-compact': compact }" :aria-label="label">
      <thead>
        <tr>
          <th
            v-for="c in columns"
            :key="c.key"
            scope="col"
            :class="{ 't-num': c.numeric, 'l-hide-s': c.wide, 'l-narrow': c.narrow }"
          >
            {{ c.label }}
          </th>
          <th v-if="$slots.actions" scope="col"><span class="l-sr">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="!rows.length">
          <td class="l-empty-row" :colspan="columns.length + ($slots.actions ? 1 : 0)">
            {{ empty }}
          </td>
        </tr>
        <tr
          v-for="row in rows"
          :key="rowKey(row)"
          :class="{ 'l-clickable': rowTo }"
          :aria-selected="selected === rowKey(row) ? 'true' : undefined"
          @click="open(row, $event)"
        >
          <td
            v-for="(c, i) in columns"
            :key="c.key"
            :class="{
              't-num': c.numeric,
              'l-pri': i === 0,
              'l-hide-s': c.wide,
              'l-narrow': c.narrow,
            }"
            :title="String(cell(row, c.key) ?? '')"
          >
            <slot :name="`cell-${c.key}`" :row="row" :value="cell(row, c.key)">
              <RouterLink v-if="i === 0 && rowTo" :to="rowTo(row)">{{
                cell(row, c.key)
              }}</RouterLink>
              <template v-else>{{ cell(row, c.key) }}</template>
            </slot>
          </td>
          <td v-if="$slots.actions" class="l-row-actions"><slot name="actions" :row="row" /></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
