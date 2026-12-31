import type { CallOutcome, Direction, LogActivityInput } from '@/generated/gql/graphql';
import { formatTime, manilaDateKey, manilaInstant } from '@/lib/format/dates';
import type { FieldErrors } from '@/lib/forms/fieldErrors';
import type { RecordRefLike } from '@/lib/registry/types';

// The Log composer's form, its checks (SDL limits) and the logActivity input it becomes.

export const KINDS = ['CALL', 'EMAIL', 'MEETING', 'NOTE', 'TASK'] as const;
export type ComposerKind = (typeof KINDS)[number];

export const KIND_LABEL: Record<ComposerKind, string> = {
  CALL: 'Call',
  EMAIL: 'Email',
  MEETING: 'Meeting',
  NOTE: 'Note',
  TASK: 'Task',
};
export const OUTCOME_LABEL: Record<CallOutcome, string> = {
  CONNECTED: 'Connected',
  NO_ANSWER: 'No answer',
  VOICEMAIL: 'Voicemail',
  BUSY: 'Busy',
};

export const LIMITS = { subject: 160, body: 5000, durationMin: 1440 } as const;

export interface ComposerForm {
  subject: string;
  body: string;
  callOutcome: CallOutcome;
  direction: Direction;
  /** Minutes as typed; '' leaves it out. */
  durationMin: string;
  /** Manila wall time "YYYY-MM-DDTHH:mm"; '' or the untouched default means now. */
  when: string;
  followUpOn: string;
  dueOn: string;
  assigneeId: string;
}

/** Manila wall time of an instant, as a datetime-local value. */
export function wallTime(now: Date): string {
  return `${manilaDateKey(now)}T${formatTime(now)}`;
}

export function emptyForm(now: Date): ComposerForm {
  return {
    subject: '',
    body: '',
    callOutcome: 'CONNECTED',
    direction: 'OUT',
    durationMin: '',
    when: wallTime(now),
    followUpOn: '',
    dueOn: manilaDateKey(now),
    assigneeId: '',
  };
}

const firstLine = (text: string) => text.trim().split('\n')[0]?.trim() ?? '';
const clip = (text: string) =>
  text.length > LIMITS.subject ? `${text.slice(0, LIMITS.subject - 1)}…` : text;

/** The subject sent: typed for email, meeting and task; from the notes for calls and notes. */
export function subjectOf(kind: ComposerKind, form: ComposerForm): string {
  if (kind === 'NOTE') return clip(firstLine(form.body));
  if (kind !== 'CALL') return form.subject.trim();
  const minutes = form.durationMin.trim() ? `, ${Number(form.durationMin)} min` : '';
  return clip(firstLine(form.body) || `${OUTCOME_LABEL[form.callOutcome]} call${minutes}`);
}

const DURATION_KINDS: readonly ComposerKind[] = ['CALL', 'MEETING'];
const WHEN_KINDS: readonly ComposerKind[] = ['CALL', 'EMAIL', 'MEETING', 'NOTE'];

/** Problems the server would refuse, keyed like the server's `input.<field>` paths. */
export function checkForm(kind: ComposerKind, form: ComposerForm, now: Date): FieldErrors {
  const errors: FieldErrors = {};
  const subject = subjectOf(kind, form);
  if (kind === 'NOTE' && !subject) errors.body = 'Write the note.';
  else if (!subject) errors.subject = 'Required.';
  if (form.body.length > LIMITS.body) errors.body = `At most ${LIMITS.body} characters.`;
  if (DURATION_KINDS.includes(kind) && form.durationMin.trim()) {
    const n = Number(form.durationMin);
    if (!Number.isInteger(n) || n < 0 || n > LIMITS.durationMin) {
      errors.durationMin = `Whole minutes, 0 to ${LIMITS.durationMin}.`;
    }
  }
  if (WHEN_KINDS.includes(kind) && form.when && form.when > wallTime(now)) {
    errors.occurredAt = 'Cannot be in the future.';
  }
  const today = manilaDateKey(now);
  if (DURATION_KINDS.includes(kind) && form.followUpOn && form.followUpOn < today) {
    errors.followUpOn = 'Must be today or later.';
  }
  if (kind === 'TASK' && !form.dueOn) errors.dueOn = 'Required.';
  return errors;
}

/** The links of the record the composer sits on. */
export function linksFor(record: RecordRefLike): LogActivityInput['links'] {
  switch (record.type) {
    case 'CONTACT':
      return { contactIds: [record.id] };
    case 'COMPANY':
      return { companyId: record.id };
    case 'DEAL':
      return { dealId: record.id };
    case 'TICKET':
      return { ticketId: record.id };
    default:
      throw new Error(`The Log composer does not link ${record.type} records.`);
  }
}

/** The logActivity input. `defaultWhen` is the untouched When value (left out: server now). */
export function toInput(
  kind: ComposerKind,
  form: ComposerForm,
  record: RecordRefLike,
  defaultWhen: string,
): LogActivityInput {
  const input: LogActivityInput = {
    kind,
    subject: subjectOf(kind, form),
    body: form.body.trim(),
    links: linksFor(record),
  };
  if (WHEN_KINDS.includes(kind) && form.when && form.when !== defaultWhen) {
    const [date = '', time = ''] = form.when.split('T');
    input.occurredAt = manilaInstant(date, time);
  }
  if (DURATION_KINDS.includes(kind) && form.durationMin.trim()) {
    input.durationMin = Number(form.durationMin);
  }
  if (kind === 'CALL' || kind === 'EMAIL') input.direction = form.direction;
  if (kind === 'CALL') input.callOutcome = form.callOutcome;
  if (DURATION_KINDS.includes(kind) && form.followUpOn) input.followUpOn = form.followUpOn;
  if (kind === 'TASK') {
    input.dueOn = form.dueOn;
    if (form.assigneeId) input.assigneeId = form.assigneeId;
  }
  return input;
}
