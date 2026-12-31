<script setup lang="ts">
import { computed } from 'vue';

import { LSpinner } from '@/components/ui';
import { useQuery } from '@/lib/async/useQuery';
import type { RecordRefLike } from '@/lib/registry/types';
import { CompanyCard } from '@/mods/companies/public';

import { fetchContact } from '../contacts.api';

// Contact page association: the contact's company. `company` is null when there is none or the
// reader may not see it (contract), and then the card says "No company".
const props = defineProps<{ record: RecordRefLike }>();
const query = useQuery(fetchContact, () => props.record.id);
const contact = computed(() =>
  query.data.value?.id === props.record.id ? query.data.value : null,
);
</script>

<template>
  <p v-if="query.error.value" class="l-err" role="alert">{{ query.error.value.message }}</p>
  <CompanyCard v-else-if="contact" :id="contact.company?.id ?? null" />
  <LSpinner v-else />
</template>
