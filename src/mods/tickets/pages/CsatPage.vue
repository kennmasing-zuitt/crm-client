<script setup lang="ts">
import { computed, ref } from 'vue';

import AuthLayout from '@/components/layout/AuthLayout.vue';
import { LButton, LDataRow, LField, LSpinner, LTextarea } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { useQuery } from '@/lib/async/useQuery';
import { formatDate } from '@/lib/format/dates';
import { formMessage } from '@/lib/forms/fieldErrors';

import { fetchCsatRequest, submitCsat } from '../tickets.api';
import '../styles/tickets.css';

// Public CSAT page /csat/:token, outside the shell and without a session: score 1-5 and an
// optional comment (0-500), single use. Unknown, expired and used links show the server's words.
const props = defineProps<{ token: string }>();
const SCORES = ['1', '2', '3', '4', '5'];
const request = useQuery(fetchCsatRequest, () => props.token);
const score = ref('');
const comment = ref('');
const sent = ref(false);
const send = useMutation(submitCsat, { fieldPrefix: '' });
const message = computed(() => formMessage(send.error.value, ['score', 'comment'], ''));

async function submit() {
  const result = await send.run(props.token, Number(score.value), comment.value.trim() || null);
  if (result.ok) sent.value = true;
}
const title = computed(() => {
  if (sent.value) return 'Rating sent';
  if (request.error.value?.code === 'CSAT_ALREADY_SUBMITTED') return 'Rating already sent';
  if (request.error.value) return 'Link not valid';
  return 'Rate your support';
});
</script>

<template>
  <AuthLayout :title="title">
    <div v-if="request.loading.value && !request.data.value" class="l-row" aria-busy="true">
      <LSpinner /><span class="t-meta">Loading</span>
    </div>
    <p v-else-if="request.error.value" class="l-auth-error" role="alert">
      {{ request.error.value.message }}
    </p>
    <div v-else-if="request.data.value" class="l-stack">
      <dl class="l-datarows">
        <LDataRow label="Ticket" :value="request.data.value.ticketRef" />
        <LDataRow label="Subject" :value="request.data.value.subject" />
        <LDataRow
          v-if="!sent"
          label="Link valid until"
          :value="formatDate(request.data.value.expiresAt)"
        />
        <LDataRow v-if="sent" label="Score" :value="`${score} of 5`" />
      </dl>
      <form v-if="!sent" class="l-stack" novalidate @submit.prevent="submit">
        <LField label="Score" :error="send.fieldErrors.value.score">
          <div class="tk-score-pick" role="radiogroup" aria-label="Score, 1 to 5">
            <label v-for="n in SCORES" :key="n">
              <input v-model="score" class="l-sr" type="radio" name="score" :value="n" />
              <span>{{ n }}</span>
            </label>
          </div>
        </LField>
        <LTextarea
          v-model="comment"
          label="Comment"
          optional
          :rows="4"
          :maxlength="500"
          :error="send.fieldErrors.value.comment"
        />
        <p v-if="message" class="l-err" role="alert">{{ message }}</p>
        <LButton
          type="submit"
          variant="primary"
          block
          :loading="send.loading.value"
          :disabled="!score"
        >
          Send rating
        </LButton>
      </form>
    </div>
  </AuthLayout>
</template>
