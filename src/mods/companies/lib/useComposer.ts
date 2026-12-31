import { nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';

/** The composer tabs a record header can open (c-activities' Log panel, panel id "log"). */
export type ComposeKind = 'call' | 'email' | 'meeting' | 'note' | 'task';
const KINDS: readonly ComposeKind[] = ['call', 'email', 'meeting', 'note', 'task'];
const LABEL: Record<ComposeKind, string> = {
  call: 'Call',
  email: 'Email',
  meeting: 'Meeting',
  note: 'Note',
  task: 'Task',
};

export const isComposeKind = (value: unknown): value is ComposeKind =>
  typeof value === 'string' && (KINDS as readonly string[]).includes(value);

/**
 * Header "Log call" / "Email" / "Task" -> the Log panel on that tab. The hand-off is the route
 * query `?compose=<kind>` (report, request 3), which the panel reads; here the panel is also
 * brought into view, its tab of that name selected and its first field focused, so the header
 * works the same whether the panel reads the query or not.
 */
export function useComposer() {
  const route = useRoute();
  const router = useRouter();

  async function focusPanel(kind: ComposeKind) {
    await nextTick();
    const panel = document.querySelector<HTMLElement>('[data-panel="log"]');
    if (!panel) return;
    panel.scrollIntoView({ block: 'nearest' });
    const tab = Array.from(panel.querySelectorAll<HTMLElement>('[role="tab"]')).find((el) =>
      el.textContent?.trim().startsWith(LABEL[kind]),
    );
    if (tab && tab.getAttribute('aria-selected') !== 'true') tab.click();
    await nextTick();
    const field = panel.querySelector<HTMLElement>(
      '[role="tabpanel"] input, [role="tabpanel"] select, [role="tabpanel"] textarea',
    );
    if (field ?? tab) return (field ?? tab)!.focus();
    // No tabs yet (the panel not built): land on the panel itself.
    if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
    panel.focus();
  }

  async function compose(kind: ComposeKind) {
    await router.replace({ query: { ...route.query, compose: kind } });
    await focusPanel(kind);
  }

  /** After the record has rendered: honour a `?compose=` the page was opened with. */
  function composeFromQuery() {
    const kind = route.query.compose;
    if (isComposeKind(kind)) void focusPanel(kind);
  }

  return { compose, composeFromQuery };
}
