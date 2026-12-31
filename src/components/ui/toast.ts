import { readonly, ref } from 'vue';

export type ToastTone = 'success' | 'error' | 'info';
export interface Toast {
  id: number;
  tone: ToastTone;
  text: string;
}

const LIFETIME_MS = 5000;
const queue = ref<Toast[]>([]);
const timers = new Map<number, ReturnType<typeof setTimeout>>();
let nextId = 1;

function dismiss(id: number) {
  clearTimeout(timers.get(id));
  timers.delete(id);
  queue.value = queue.value.filter((t) => t.id !== id);
}

function arm(id: number) {
  clearTimeout(timers.get(id));
  timers.set(
    id,
    setTimeout(() => dismiss(id), LIFETIME_MS),
  );
}

/** Errors stay until dismissed; everything else leaves after 5 s. */
function push(toast: { tone: ToastTone; text: string }): number {
  const id = nextId++;
  queue.value = [...queue.value, { id, ...toast }];
  if (toast.tone !== 'error') arm(id);
  return id;
}

/** Hover or focus pauses the 5 s; leaving starts it again. */
function hold(id: number, paused: boolean) {
  const toast = queue.value.find((t) => t.id === id);
  if (!toast || toast.tone === 'error') return;
  if (paused) {
    clearTimeout(timers.get(id));
    timers.delete(id);
  } else arm(id);
}

export function useToast() {
  return { toasts: readonly(queue), push, dismiss, hold };
}
