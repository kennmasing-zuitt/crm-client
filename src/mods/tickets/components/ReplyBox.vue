<script setup lang="ts">
import { computed, ref } from 'vue';

import { LButton, LTabs, LTextarea } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { formMessage } from '@/lib/forms/fieldErrors';
import { AiDraftButton } from '@/mods/ai/public';
import { useCan } from '@/mods/roles/public';

import { closeTicket, replyToTicket, type Ticket, type TicketDetail } from '../tickets.api';

// Reply box (a1 ticket.html): Reply (to the requester) or Internal note, body 1-5000. "Send and
// close" replies, then closes with the version the reply returned. Server errors show inline.
// AI: the ai module's AiDraftButton (DECISIONS 20) fills the Reply box with a draft to edit.
const props = defineProps<{ ticket: Ticket }>();
const emit = defineEmits<{ sent: [detail: TicketDetail]; closed: [ticket: Ticket] }>();
const can = useCan();
const TABS = [
  { key: 'public', label: 'Reply' },
  { key: 'internal', label: 'Internal note' },
];
const MAX = 5000;
const tab = ref('public');
const body = ref('');
const isPublic = computed(() => tab.value === 'public');
const reply = useMutation(replyToTicket, { fieldPrefix: '' });
const close = useMutation(closeTicket);
const busy = computed(() => reply.loading.value || close.loading.value);
const message = computed(() => formMessage(reply.error.value ?? close.error.value, ['body'], ''));
const ready = computed(() => body.value.trim().length > 0 && !busy.value);

async function send(andClose = false) {
  close.reset();
  const sent = await reply.run(props.ticket.id, body.value.trim(), isPublic.value);
  if (!sent.ok) return;
  body.value = '';
  emit('sent', sent.data);
  if (!andClose) return;
  const done = await close.run(sent.data.ticket.id, sent.data.ticket.version);
  if (done.ok) emit('closed', done.data);
}
const onDraft = (text: string) => {
  tab.value = 'public';
  body.value = text.slice(0, MAX);
};
</script>

<template>
  <section class="tk-reply" aria-label="Reply box">
    <LTabs v-model="tab" :tabs="TABS" label="Reply or note" />
    <form class="tk-reply-body" novalidate @submit.prevent="send()">
      <dl v-if="isPublic" class="l-datarows">
        <div class="l-datarow">
          <dt>To</dt>
          <dd>{{ ticket.contact?.title ?? 'Requester' }}</dd>
        </div>
      </dl>
      <LTextarea
        v-model="body"
        :label="isPublic ? 'Reply' : 'Internal note'"
        :rows="4"
        :maxlength="MAX"
        :error="reply.fieldErrors.value.body"
      />
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
      <div class="tk-reply-foot">
        <AiDraftButton :record="{ type: 'TICKET', id: ticket.id }" @draft="onDraft" />
        <div class="l-row l-row-end">
          <LButton
            v-if="isPublic && can('tickets:write')"
            :disabled="!ready"
            :loading="close.loading.value"
            @click="send(true)"
          >
            Send and close
          </LButton>
          <LButton
            type="submit"
            variant="primary"
            :disabled="!ready"
            :loading="reply.loading.value"
          >
            {{ isPublic ? 'Send reply' : 'Add note' }}
          </LButton>
        </div>
      </div>
    </form>
  </section>
</template>
