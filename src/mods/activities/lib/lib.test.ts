import { describe, expect, it } from 'vitest';

import type { ActivityRow } from '../activities.api';
import { checkForm, emptyForm, linksFor, subjectOf, toInput, wallTime } from './compose';
import { followUpInput, followUpSubject, linkIdsOf } from './followUp';
import { dueWord, followUpChoices, nextBusinessDay, peso, slaWord, span, staleWord } from './words';

// Thursday 31 December 2026, 09:30 in Manila.
const NOW = new Date('2026-12-31T01:30:00.000Z');
const CONTACT = { type: 'CONTACT' as const, id: 'c-1' };

describe('composer form → logActivity input', () => {
  it('a call with defaults is valid and leaves occurredAt to the server', () => {
    const form = emptyForm(NOW);
    expect(form.when).toBe('2026-12-31T09:30');
    expect(checkForm('CALL', form, NOW)).toEqual({});
    expect(toInput('CALL', form, CONTACT, form.when)).toEqual({
      kind: 'CALL',
      subject: 'Connected call',
      body: '',
      links: { contactIds: ['c-1'] },
      direction: 'OUT',
      callOutcome: 'CONNECTED',
    });
  });

  it('a changed When becomes a Manila instant; duration and follow-up are sent', () => {
    const form = { ...emptyForm(NOW), when: '2026-12-31T08:05', durationMin: '12' };
    form.followUpOn = '2027-01-04';
    form.body = 'Confirmed 40 units\nfor Calamba';
    const input = toInput('CALL', form, CONTACT, '2026-12-31T09:30');
    expect(input.occurredAt).toBe('2026-12-31T00:05:00.000Z');
    expect(input.durationMin).toBe(12);
    expect(input.followUpOn).toBe('2027-01-04');
    expect(input.subject).toBe('Confirmed 40 units');
  });

  it('subjects: typed for email, meeting and task; first line of a note; clipped at 160', () => {
    const form = { ...emptyForm(NOW), subject: '  Site visit  ', body: 'Budget approved\nby CFO' };
    expect(subjectOf('MEETING', form)).toBe('Site visit');
    expect(subjectOf('NOTE', form)).toBe('Budget approved');
    const long = subjectOf('NOTE', { ...form, body: 'x'.repeat(200) });
    expect(long).toHaveLength(160);
    expect(long.endsWith('…')).toBe(true);
    expect(subjectOf('CALL', { ...form, body: '', durationMin: '7', callOutcome: 'BUSY' })).toBe(
      'Busy call, 7 min',
    );
  });

  it('names each field the server would refuse', () => {
    const base = emptyForm(NOW);
    expect(checkForm('MEETING', base, NOW)).toEqual({ subject: 'Required.' });
    expect(checkForm('NOTE', base, NOW)).toEqual({ body: 'Write the note.' });
    expect(checkForm('CALL', { ...base, durationMin: '1441' }, NOW).durationMin).toBe(
      'Whole minutes, 0 to 1440.',
    );
    expect(checkForm('CALL', { ...base, durationMin: '2.5' }, NOW).durationMin).toBeDefined();
    expect(checkForm('CALL', { ...base, when: '2026-12-31T09:31' }, NOW).occurredAt).toBe(
      'Cannot be in the future.',
    );
    expect(checkForm('CALL', { ...base, followUpOn: '2026-12-30' }, NOW).followUpOn).toBe(
      'Must be today or later.',
    );
    expect(checkForm('TASK', { ...base, subject: 'Send', dueOn: '' }, NOW)).toEqual({
      dueOn: 'Required.',
    });
  });

  it('kind-specific fields go only with their kind', () => {
    const form = { ...emptyForm(NOW), subject: 'Price list', followUpOn: '2027-01-04' };
    const email = toInput('EMAIL', { ...form, direction: 'IN' }, CONTACT, form.when);
    expect(email.direction).toBe('IN');
    expect(email.callOutcome).toBeUndefined();
    expect(email.followUpOn).toBeUndefined();
    const task = toInput('TASK', { ...form, assigneeId: 'u-9' }, CONTACT, form.when);
    expect(task).toMatchObject({ dueOn: '2026-12-31', assigneeId: 'u-9' });
    expect(task.occurredAt).toBeUndefined();
    expect(task.direction).toBeUndefined();
  });

  it('links the record the composer sits on', () => {
    expect(linksFor({ type: 'COMPANY', id: 'co' })).toEqual({ companyId: 'co' });
    expect(linksFor({ type: 'DEAL', id: 'd' })).toEqual({ dealId: 'd' });
    expect(linksFor({ type: 'TICKET', id: 't' })).toEqual({ ticketId: 't' });
    expect(() => linksFor({ type: 'SEGMENT', id: 's' })).toThrow(/SEGMENT/);
  });

  it('wallTime reads Manila whatever the instant', () => {
    expect(wallTime(new Date('2026-12-31T16:05:00Z'))).toBe('2027-01-01T00:05');
  });
});

describe('My day words', () => {
  it('due dates against Manila today', () => {
    expect(dueWord('2026-12-29', NOW)).toEqual({ text: 'Overdue 2d', tone: 'danger' });
    expect(dueWord('2026-12-31', NOW)).toEqual({ text: 'Today', tone: 'neutral' });
    expect(dueWord('2027-01-04', NOW).text).toBe('Mon 4 Jan');
  });

  it('stale days and SLA time left or breached', () => {
    expect(staleWord('2026-12-17T02:00:00Z', NOW)).toEqual({ text: 'Stale 14d', tone: 'waiting' });
    const due = (h: number) => new Date(NOW.getTime() + h * 3_600_000).toISOString();
    expect(slaWord({ slaState: 'AT_RISK', firstResponseDueAt: due(1.2) }, NOW)).toEqual({
      text: 'Due in 1h 12m',
      tone: 'waiting',
    });
    expect(slaWord({ slaState: 'BREACHED', firstResponseDueAt: due(-2.3) }, NOW)).toEqual({
      text: 'Breached 2h 18m',
      tone: 'danger',
    });
    expect(span(26 * 3_600_000)).toBe('1d 2h');
    expect(span(-5)).toBe('0m');
  });

  it('follow-up choices skip weekends: next business day, +3 business days, +7 days', () => {
    expect(nextBusinessDay('2027-01-01')).toBe('2027-01-04');
    expect(followUpChoices(NOW)).toEqual(['2027-01-01', '2027-01-05', '2027-01-07']);
  });

  it('pesos from integer centavos', () => {
    expect(peso(111_800_000)).toBe('₱1,118,000');
    expect(peso(298_700_050)).toBe('₱2,987,000.50');
  });
});

describe('follow-up task', () => {
  const ref = (type: 'CONTACT' | 'COMPANY', id: string) => ({ type, id, title: id });
  const source = {
    id: 'a1',
    kind: 'TASK',
    subject: 'Send signed contract',
    assignee: { id: 'u-2', name: 'Andrea Reyes' },
    links: { contacts: [ref('CONTACT', 'c-1')], company: ref('COMPANY', 'co-1'), deal: null },
  } as unknown as ActivityRow;

  it('copies links and assignee and uses the server follow-up subject', () => {
    expect(followUpInput(source, '2027-01-04')).toEqual({
      kind: 'TASK',
      subject: 'Follow up: Send signed contract',
      links: { contactIds: ['c-1'], companyId: 'co-1' },
      dueOn: '2027-01-04',
      assigneeId: 'u-2',
    });
    expect(followUpSubject('Follow up: Send')).toBe('Follow up: Send');
    expect(followUpSubject('y'.repeat(160))).toHaveLength(160);
  });

  it('a call follow-up is assigned to the caller (no assigneeId)', () => {
    const call = { ...source, kind: 'CALL', assignee: null } as unknown as ActivityRow;
    expect(followUpInput(call, '2027-01-04').assigneeId).toBeUndefined();
    expect(linkIdsOf({ ...source.links, contacts: [] })).toEqual({ companyId: 'co-1' });
  });
});
