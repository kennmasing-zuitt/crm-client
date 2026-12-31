<script setup lang="ts">
import { isFigure, showFact, type HeadingFact } from './facts';

// The single heavy heading of a screen: page name (or record name with `record`), one line of
// facts under it, the primary action at the right end, then the strong rule. Facts given as a
// list draw each value in ink with its words in support grey; only counts, amounts and percents
// take tabular figures (DECISIONS 17). The `facts` slot replaces the line entirely. A separator
// is " ·" that never breaks, then a plain space: a wrapped line never starts with the dot.
withDefaults(
  defineProps<{ title: string; facts?: string | readonly HeadingFact[]; record?: boolean }>(),
  { facts: undefined },
);
</script>

<template>
  <header class="l-heading">
    <h1 :class="record ? 't-record' : 't-page'">{{ title }}</h1>
    <p v-if="facts?.length || $slots.facts" class="l-heading-facts">
      <slot name="facts">
        <template v-if="typeof facts === 'string'">{{ facts }}</template>
        <template v-else>
          <template v-for="(fact, i) in facts" :key="i">
            <span v-if="i > 0" class="l-fact-sep" aria-hidden="true"> ·</span>{{ i > 0 ? ' ' : ''
            }}<span class="l-fact"
              >{{ fact.lead ? `${fact.lead} ` : ''
              }}<b :class="{ 'l-fig': isFigure(fact.value) }">{{ showFact(fact.value) }}</b
              >{{ fact.label ? ` ${fact.label}` : '' }}</span
            >
          </template>
        </template>
      </slot>
    </p>
    <div v-if="$slots.actions" class="l-heading-actions"><slot name="actions" /></div>
  </header>
</template>
