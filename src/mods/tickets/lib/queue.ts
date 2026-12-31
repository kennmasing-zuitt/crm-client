import { computed, ref, watch } from 'vue';

import type { SlaState, TicketStatus } from '@/generated/gql/graphql';
import { useCan } from '@/mods/roles/public';

import { SLA_LABEL, SLA_STATES, STATUS_LABEL, STATUSES } from './display';

// Queue state: saved view (All / Mine for Support Agents), status and SLA filters, and cursor
// paging (the server pages by cursor, so Previous walks back a stack of cursors).
export const PAGE_SIZE = 20;
export const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  ...STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] })),
];
export const SLA_OPTIONS = [
  { value: '', label: 'Any SLA' },
  ...SLA_STATES.map((s) => ({ value: s, label: SLA_LABEL[s] })),
];

export function useQueue() {
  // Assignees are Support Agents: they reply (tickets:write) but do not assign. The generated
  // RoleDef has no isAgent yet (Request for Staff in reports/w4-c-service.md).
  const can = useCan();
  const isAgent = computed(() => can('tickets:write') && !can('tickets:assign'));
  const tabs = computed(() =>
    isAgent.value
      ? [
          { key: 'mine', label: 'Mine' },
          { key: 'all', label: 'All' },
        ]
      : [{ key: 'all', label: 'All' }],
  );
  const view = ref(isAgent.value ? 'mine' : 'all');
  const status = ref('');
  const sla = ref('');
  const cursors = ref<(string | null)[]>([null]);
  watch([view, status, sla], () => (cursors.value = [null]));

  const args = computed(() => ({
    filter: {
      mine: view.value === 'mine' || null,
      status: (status.value || null) as TicketStatus | null,
      slaState: (sla.value || null) as SlaState | null,
    },
    cursor: cursors.value.at(-1) ?? null,
    first: PAGE_SIZE,
  }));
  const page = computed(() => cursors.value.length);
  const next = (cursor: string | null | undefined) => {
    if (cursor) cursors.value = [...cursors.value, cursor];
  };
  const previous = () => {
    if (cursors.value.length > 1) cursors.value = cursors.value.slice(0, -1);
  };
  const chips = computed(() => [
    ...(status.value
      ? [{ key: 'status', label: `Status: ${STATUS_LABEL[status.value as TicketStatus]}` }]
      : []),
    ...(sla.value ? [{ key: 'sla', label: `SLA: ${SLA_LABEL[sla.value as SlaState]}` }] : []),
  ]);
  const removeChip = (key: string) => (key === 'status' ? (status.value = '') : (sla.value = ''));
  return { tabs, view, status, sla, args, page, next, previous, chips, removeChip };
}

/** "21–40 of 45" */
export function rangeText(page: number, shown: number, total: number): string {
  if (!total) return '0 tickets';
  const first = (page - 1) * PAGE_SIZE + 1;
  return `${first}–${first + shown - 1} of ${total.toLocaleString('en-PH')}`;
}
