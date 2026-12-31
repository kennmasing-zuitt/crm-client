import { readonly, ref } from 'vue';

export type ToastTone = 'success' | 'error' | 'info';
export interface Toast {
  id: number;
  tone: ToastTone;
  text: string;
}

const LIFETIME_MS = 5000;
const queue = ref<Toast[]>([]);
let nextId = 1;

function dismiss(id: number) {
  queue.value = queue.value.filter((t) => t.id !== id);
}

/** Errors stay until dismissed; everything else leaves after 5 s. */
function push(toast: { tone: ToastTone; text: string }): number {
  const id = nextId++;
  queue.value = [...queue.value, { id, ...toast }];
  if (toast.tone !== 'error') setTimeout(() => dismiss(id), LIFETIME_MS);
  return id;
}

export function useToast() {
  return { toasts: readonly(queue), push, dismiss };
}
