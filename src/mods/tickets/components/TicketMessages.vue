<script setup lang="ts">
import { computed } from 'vue';

import { formatDateTime } from '@/lib/format/dates';

import type { Ticket, TicketMessage } from '../tickets.api';

// The conversation, oldest first: the customer's request, public replies and internal notes
// (dashed, labelled "Internal note"). The request is the ticket's description unless the server
// already returns it as the first message.
const props = defineProps<{ ticket: Ticket; messages: readonly TicketMessage[] }>();

interface Shown {
  id: string;
  author: string;
  kind: string;
  body: string;
  at: string;
  internal: boolean;
}
const shown = computed<Shown[]>(() => {
  const t = props.ticket;
  const requester = t.contact?.title ?? 'Requester';
  const out: Shown[] = props.messages.map((m) => ({
    id: m.id,
    author: m.author.name,
    kind: !m.public ? 'Internal note' : m.author.id === t.contactId ? 'Requester' : 'Reply',
    body: m.body,
    at: m.at,
    internal: !m.public,
  }));
  if (props.messages[0]?.body.trim() !== t.description.trim()) {
    const request = { id: 'request', author: requester, kind: 'Requester', internal: false };
    out.unshift({ ...request, body: t.description, at: t.createdAt });
  }
  return out;
});
</script>

<template>
  <ol class="tk-msgs" aria-label="Messages">
    <li v-for="m in shown" :key="m.id">
      <article class="tk-msg" :class="{ 'is-internal': m.internal }" :data-kind="m.kind">
        <header class="tk-msg-head">
          <span>{{ m.author }}</span>
          <span class="tk-msg-kind">{{ m.kind }}</span>
          <time class="tk-msg-time" :datetime="m.at">{{ formatDateTime(m.at) }}</time>
        </header>
        <p class="tk-msg-body">{{ m.body }}</p>
      </article>
    </li>
  </ol>
</template>
