import { GraphQLError } from 'graphql';

import { addDays, manilaDateKey } from '@/lib/format/dates';

import { ME, seedTasks, titleFor, type MockActivity } from './fixtures';

// The mock activities store (VITE_API=mock): logActivity and completeTask change it, so My day,
// Tasks and the composer behave as they do against the server, rules included.

interface LinksIn {
  contactIds?: string[] | null;
  companyId?: string | null;
  dealId?: string | null;
  ticketId?: string | null;
}
export interface LogIn {
  kind: string;
  subject: string;
  body?: string | null;
  occurredAt?: string | null;
  durationMin?: number | null;
  direction?: string | null;
  callOutcome?: string | null;
  dueOn?: string | null;
  assigneeId?: string | null;
  followUpOn?: string | null;
  links: LinksIn;
}

let store: MockActivity[] = [];
let nextId = 1000;
const refuse = (code: string, message: string) =>
  new GraphQLError(message, { extensions: { code } });

/** Fresh fixtures (tests, and the first mock-mode read). */
export function resetStore(): void {
  store = seedTasks();
}
export function allActivities(): MockActivity[] {
  if (!store.length) resetStore();
  return store;
}

function links(input: LinksIn): NonNullable<MockActivity['links']> & { contacts: unknown[] } {
  const contacts = (input.contactIds ?? []).map((id) => ({
    type: 'CONTACT' as const,
    id,
    title: titleFor('CONTACT', id),
  }));
  const one = (type: 'COMPANY' | 'DEAL' | 'TICKET', id?: string | null) =>
    id ? { type, id, title: titleFor(type, id) } : null;
  return {
    contacts,
    company: one('COMPANY', input.companyId),
    deal: one('DEAL', input.dealId),
    ticket: one('TICKET', input.ticketId),
  };
}

export function logOne(input: LogIn): MockActivity {
  const l = links(input.links);
  if (!l.contacts.length && !l.company && !l.deal && !l.ticket) {
    throw refuse('LINK_REQUIRED', 'Link at least one record.');
  }
  const subject = input.subject.trim();
  if (!subject || subject.length > 160)
    throw refuse('VALIDATION_ERROR', 'Some fields need attention.');
  const today = manilaDateKey(new Date());
  if (input.followUpOn && input.followUpOn < today) {
    throw refuse('VALIDATION_ERROR', 'Some fields need attention.');
  }
  const isTask = input.kind === 'TASK';
  const activity: MockActivity = {
    id: `a-${nextId++}`,
    kind: input.kind as MockActivity['kind'],
    subject,
    body: input.body ?? '',
    occurredAt: isTask ? new Date().toISOString() : (input.occurredAt ?? new Date().toISOString()),
    durationMin: input.durationMin ?? null,
    direction: ['CALL', 'EMAIL'].includes(input.kind)
      ? ((input.direction ?? 'OUT') as MockActivity['direction'])
      : null,
    callOutcome: input.kind === 'CALL' ? (input.callOutcome as MockActivity['callOutcome']) : null,
    dueOn: isTask ? input.dueOn : null,
    doneAt: null,
    assignee: isTask ? ME : null,
    owner: ME,
    links: l,
    version: 1,
  };
  allActivities().push(activity);
  if (input.followUpOn) {
    logOne({
      kind: 'TASK',
      subject: `Follow up: ${subject}`,
      dueOn: input.followUpOn,
      links: input.links,
    });
  }
  return activity;
}

export function completeOne(id: string, expectedVersion: number, followUpOn?: string | null) {
  const task = allActivities().find((a) => a.id === id);
  if (!task) throw refuse('NOT_FOUND', 'Not found.');
  if (task.kind !== 'TASK' || task.doneAt) throw refuse('TASK_STATE', 'This task is already done.');
  if (task.version !== expectedVersion) {
    throw refuse('VERSION_CONFLICT', 'Someone else changed this task. Reload and try again.');
  }
  task.doneAt = new Date().toISOString();
  task.version += 1;
  if (followUpOn) {
    const ids = task.links ?? {};
    logOne({
      kind: 'TASK',
      subject: `Follow up: ${task.subject}`,
      dueOn: followUpOn,
      links: {
        contactIds: (ids.contacts ?? []).map((c) => c.id ?? ''),
        companyId: ids.company?.id ?? null,
      },
    });
  }
  return task;
}

/** Open tasks by due date, or done tasks newest first; cursor = index. */
export function taskPage(open: boolean, cursor: string | null, first: number) {
  const tasks = allActivities()
    .filter((a) => a.kind === 'TASK' && Boolean(a.doneAt) !== open)
    .sort((a, b) =>
      open
        ? String(a.dueOn).localeCompare(String(b.dueOn))
        : String(b.doneAt).localeCompare(String(a.doneAt)),
    );
  const start = cursor ? Number(cursor) : 0;
  const items = tasks.slice(start, start + first);
  const more = start + first < tasks.length;
  return { items, nextCursor: more ? String(start + first) : null };
}

/** Open tasks due today and before today (Manila). */
export function myTasksToday() {
  const today = manilaDateKey(new Date());
  const open = allActivities().filter((a) => a.kind === 'TASK' && !a.doneAt);
  return {
    tasksDue: open.filter((a) => a.dueOn === today),
    overdue: open
      .filter((a) => String(a.dueOn) < today)
      .sort((a, b) => String(a.dueOn).localeCompare(String(b.dueOn))),
    tomorrow: addDays(today, 1),
  };
}
