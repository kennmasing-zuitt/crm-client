import { computed, ref, watch, type Ref } from 'vue';
import { useRouter } from 'vue-router';

import { useToast } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { useQuery } from '@/lib/async/useQuery';
import { formMessage } from '@/lib/forms/fieldErrors';

import { createCampaign, fetchCampaign, updateCampaign, type Campaign } from '../campaigns.api';

// Load and save one campaign (`id` null = new). Saves send the loaded version; DRAFT only.
const FIELDS = ['name', 'segmentId', 'subject', 'bodyText'] as const;
type Draft = Record<(typeof FIELDS)[number], string>;
const blank = (): Draft => ({ name: '', segmentId: '', subject: '', bodyText: '' });

export function useCampaignForm(id: Ref<string | null>) {
  const router = useRouter();
  const toast = useToast();
  const loaded = useQuery(fetchCampaign, id);
  const campaign = ref<Campaign>();
  const draft = ref<Draft>(blank());
  const saved = ref(JSON.stringify(blank()));
  const trimmed = () => ({
    name: draft.value.name.trim(),
    segmentId: draft.value.segmentId,
    subject: draft.value.subject.trim(),
    bodyText: draft.value.bodyText.trim(),
  });

  function adopt(c: Campaign | undefined) {
    campaign.value = c;
    if (!c) return;
    draft.value = {
      name: c.name,
      segmentId: c.segmentId,
      subject: c.subject,
      bodyText: c.bodyText,
    };
    saved.value = JSON.stringify(trimmed());
  }
  watch(loaded.data, adopt, { immediate: true });

  const dirty = computed(() => JSON.stringify(trimmed()) !== saved.value);
  const complete = computed(() => Object.values(trimmed()).every(Boolean));
  const save = useMutation(async () => {
    const c = campaign.value;
    return c ? updateCampaign(c.id, c.version, trimmed()) : createCampaign(trimmed());
  });
  const message = computed(() => formMessage(save.error.value, [...FIELDS]));

  async function submit() {
    const result = await save.run();
    if (!result.ok) return;
    const isNew = !campaign.value;
    adopt(result.data);
    toast.push({ tone: 'success', text: `Campaign ${result.data.name} saved` });
    if (isNew) await router.replace(`/campaigns/${result.data.id}`);
  }
  return { loaded, campaign, draft, dirty, complete, save, message, submit, adopt };
}
