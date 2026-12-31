<script setup lang="ts">
import { Search } from 'lucide-vue-next';
import { computed, ref } from 'vue';

import { LChip, LDataRow, LInput } from '@/components/ui';
import { formatDate, formatDateOnly, formatDateTime } from '@/lib/format/dates';

import type { Contact } from '../contacts.api';
import { formatPhone, placeOf } from '@/mods/companies/public';

import { GENDER_LABEL, LIFECYCLE_LABEL, LIFECYCLE_TONE, SOURCE_LABEL } from '../lib/display';

// The properties pane: label/value rows as the server returned them (masked email and phone
// stay masked, a masked birth date is absent), with a field search at the top.
const props = defineProps<{ contact: Contact }>();
const q = ref('');

type Kind = 'text' | 'email' | 'masked' | 'phone' | 'company' | 'lifecycle' | 'tags';
interface Prop {
  label: string;
  value: string;
  kind: Kind;
}
const all = computed<Prop[]>(() => {
  const c = props.contact;
  const list: [string, string | null | undefined, Kind?][] = [
    ['Email', c.email, c.masked ? 'masked' : 'email'],
    ['Phone', c.masked ? c.phone : formatPhone(c.phone), c.masked ? 'text' : 'phone'],
    ['Company', c.company?.title, 'company'],
    ['Job title', c.jobTitle],
    ['Lifecycle', LIFECYCLE_LABEL[c.lifecycle], 'lifecycle'],
    ['Owner', c.owner.name],
    ['City', placeOf(c.city, c.province)],
    ['Country', c.country],
    ['Source', c.source ? SOURCE_LABEL[c.source] : null],
    ['Birth date', formatDateOnly(c.birthDate)],
    ['Gender', c.gender ? GENDER_LABEL[c.gender] : null],
    ['Tags', c.tags.join(', '), 'tags'],
    ['Created', formatDate(c.createdAt)],
    ['Last activity', formatDateTime(c.lastActivityAt)],
  ];
  return list
    .filter(([, value]) => value)
    .map(([label, value, kind]) => ({ label, value: value!, kind: kind ?? 'text' }));
});
const shown = computed(() => {
  const term = q.value.trim().toLowerCase();
  return term
    ? all.value.filter((p) => `${p.label} ${p.value}`.toLowerCase().includes(term))
    : all.value;
});
const tel = (phone: string | null | undefined) => `tel:${phone ?? ''}`;
</script>

<template>
  <aside class="l-stack" aria-label="Properties">
    <LInput v-model="q" aria-label="Search properties" type="search" size="sm" :icon="Search" />
    <section class="l-section">
      <h2 class="t-section">
        Details <span class="l-count">{{ shown.length }}</span>
        <LChip v-if="contact.masked" tone="closed">Masked</LChip>
      </h2>
      <dl class="l-datarows">
        <LDataRow v-for="p in shown" :key="p.label" :label="p.label">
          <a
            v-if="p.kind === 'email'"
            class="l-nav-text"
            :href="`mailto:${p.value}`"
            :title="p.value"
            >{{ p.value }}</a
          >
          <span v-else-if="p.kind === 'masked'" class="l-nav-text" :title="p.value">{{
            p.value
          }}</span>
          <a v-else-if="p.kind === 'phone'" :href="tel(contact.phone)">{{ p.value }}</a>
          <RouterLink
            v-else-if="p.kind === 'company' && contact.company"
            :to="`/companies/${contact.company.id}`"
            >{{ p.value }}</RouterLink
          >
          <LChip v-else-if="p.kind === 'lifecycle'" :tone="LIFECYCLE_TONE[contact.lifecycle]">
            {{ p.value }}
          </LChip>
          <span v-else-if="p.kind === 'tags'" class="l-row">
            <RouterLink
              v-for="tag in contact.tags"
              :key="tag"
              :to="{ path: '/contacts', query: { tag } }"
              >{{ tag }}</RouterLink
            >
          </span>
          <template v-else>{{ p.value }}</template>
        </LDataRow>
      </dl>
    </section>
  </aside>
</template>
