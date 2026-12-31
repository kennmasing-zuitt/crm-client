import { nextTick, onBeforeUnmount, watch, type Ref } from 'vue';

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

// Overlays stack (a modal over a drawer): the page scrolls again when the last one closes.
let locks = 0;
function lockScroll(on: boolean) {
  const root = document.documentElement;
  const was = locks;
  locks = Math.max(0, locks + (on ? 1 : -1));
  if (was === 0 && locks === 1) {
    // Keep the width the scrollbar took, so the page behind the scrim does not shift.
    root.style.paddingRight = `${window.innerWidth - root.clientWidth}px`;
    root.style.overflow = 'hidden';
  } else if (locks === 0) {
    root.style.overflow = '';
    root.style.paddingRight = '';
  }
}

/** Keeps Tab inside `panel` while `open`, closes on Escape, restores focus afterwards. */
export function useFocusTrap(
  panel: Ref<HTMLElement | null>,
  open: () => boolean,
  close: () => void,
) {
  let before: HTMLElement | null = null;
  let held = false;

  function items(): HTMLElement[] {
    return Array.from(panel.value?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
  }
  function onKey(event: KeyboardEvent) {
    if (!open()) return;
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const list = items();
    const first = list[0];
    const last = list[list.length - 1];
    if (!first || !last) return event.preventDefault();
    const active = document.activeElement;
    const outside = !panel.value?.contains(active);
    if (event.shiftKey && (active === first || outside)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || outside)) {
      event.preventDefault();
      first.focus();
    }
  }
  function release() {
    if (held) lockScroll(false);
    held = false;
    document.removeEventListener('keydown', onKey, true);
    before?.focus();
    before = null;
  }
  watch(
    open,
    async (isOpen) => {
      if (!isOpen) return release();
      before = document.activeElement as HTMLElement | null;
      held = true;
      lockScroll(true);
      document.addEventListener('keydown', onKey, true);
      await nextTick();
      const target =
        panel.value?.querySelector<HTMLElement>('[autofocus]') ?? items()[1] ?? items()[0];
      (target ?? panel.value)?.focus();
    },
    { immediate: true, flush: 'post' },
  );
  onBeforeUnmount(release);
}
