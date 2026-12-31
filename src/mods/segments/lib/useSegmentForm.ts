import { computed, ref, watch, type Ref } from 'vue';
import { useRouter } from 'vue-router';

import { useToast } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { useQuery } from '@/lib/async/useQuery';
import { formMessage } from '@/lib/forms/fieldErrors';

import {
  createSegment,
  deleteSegment,
  fetchSegment,
  updateSegment,
  type Segment,
} from '../segments.api';
import { fromRule, newRule, toRule, type DraftRule } from './rule';

// Load, edit, save and delete one segment. `id` null = a new segment. Saving sends the version it
// loaded; a stale one comes back as VERSION_CONFLICT with the server's message.
export function useSegmentForm(id: Ref<string | null>) {
  const router = useRouter();
  const toast = useToast();
  const loaded = useQuery(fetchSegment, id);
  const segment = ref<Segment>();
  const name = ref('');
  const rule = ref<DraftRule>(newRule());
  const saved = ref('');
  const snapshot = () => JSON.stringify([name.value.trim(), toRule(rule.value)]);

  function adopt(s: Segment | undefined) {
    segment.value = s;
    if (!s) return;
    name.value = s.name;
    rule.value = fromRule(s.rule);
    saved.value = snapshot();
  }
  watch(loaded.data, adopt, { immediate: true });

  const input = computed(() => toRule(rule.value));
  const dirty = computed(() => snapshot() !== saved.value);
  const save = useMutation(async () => {
    const payload = { name: name.value.trim(), rule: input.value! };
    const s = segment.value;
    return s ? updateSegment(s.id, s.version, payload) : createSegment(payload);
  });
  const remove = useMutation(() => deleteSegment(segment.value!.id, segment.value!.version));
  const message = computed(() => formMessage(save.error.value, ['name']));
  const canSave = computed(() => Boolean(name.value.trim() && input.value) && dirty.value);

  async function submit() {
    const result = await save.run();
    if (!result.ok) return;
    const isNew = !segment.value;
    adopt(result.data);
    toast.push({ tone: 'success', text: `Segment ${result.data.name} saved` });
    if (isNew) await router.replace(`/segments/${result.data.id}`);
  }
  async function destroy() {
    const gone = segment.value?.name;
    const result = await remove.run();
    if (!result.ok) return false;
    toast.push({ tone: 'success', text: `Segment ${gone} deleted` });
    await router.push('/segments');
    return true;
  }
  return {
    loaded,
    segment,
    name,
    rule,
    input,
    dirty,
    save,
    remove,
    message,
    canSave,
    submit,
    destroy,
  };
}
