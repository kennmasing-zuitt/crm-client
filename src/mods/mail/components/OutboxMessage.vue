<script setup lang="ts">
import { LChip, LDataRow } from '@/components/ui';
import { formatDateTime } from '@/lib/format/dates';

import { SOURCE, sourcePath } from '../lib/source';
import type { OutboxRow } from '../mail.api';
import '../mail.css';

// One held outbox message as the drawer shows it: addressing, source, status, then the body.
defineProps<{ message: OutboxRow }>();
</script>

<template>
  <dl class="l-datarows">
    <LDataRow label="To" :value="message.to" />
    <LDataRow v-if="message.toContact" label="Contact">
      <RouterLink :to="`/contacts/${message.toContact.id}`">{{
        message.toContact.title
      }}</RouterLink>
    </LDataRow>
    <LDataRow label="Source">
      <RouterLink :to="sourcePath(message)">{{ SOURCE[message.source.kind] }}</RouterLink>
    </LDataRow>
    <LDataRow label="Status"><LChip>Held</LChip></LDataRow>
    <LDataRow label="Created" :value="formatDateTime(message.createdAt)" />
  </dl>
  <pre class="m-body" aria-label="Message">{{ message.bodyText }}</pre>
</template>
