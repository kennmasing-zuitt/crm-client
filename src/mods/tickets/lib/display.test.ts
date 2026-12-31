import { describe, expect, it } from 'vitest';

import { nextStatuses, slaDetail, slaTone, STATUS_LABEL, statusTone, whenShort } from './display';

// 31 Dec 2026 09:30 Manila.
const NOW = new Date('2026-12-31T01:30:00.000Z');

describe('ticket display', () => {
  it('names every status and keeps Closed grey, never red', () => {
    expect(Object.values(STATUS_LABEL)).toEqual(['New', 'Open', 'Pending', 'Resolved', 'Closed']);
    expect(statusTone('CLOSED')).toBe('closed');
    expect(statusTone('OPEN')).toBe('neutral');
  });

  it('gives each SLA state one colour meaning', () => {
    expect([slaTone('ON_TRACK'), slaTone('AT_RISK'), slaTone('BREACHED'), slaTone('MET')]).toEqual([
      'neutral',
      'waiting',
      'danger',
      'success',
    ]);
  });

  it('offers the other open statuses and nothing for a closed ticket', () => {
    expect(nextStatuses('NEW')).toEqual(['OPEN', 'PENDING', 'RESOLVED']);
    expect(nextStatuses('PENDING')).toEqual(['OPEN', 'RESOLVED']);
    expect(nextStatuses('CLOSED')).toEqual([]);
  });

  it('writes Manila times relative to today and the year', () => {
    expect(whenShort('2026-12-31T05:00:00.000Z', NOW)).toBe('Today 13:00');
    // 16:30 UTC on the 30th is 00:30 on the 31st in Manila.
    expect(whenShort('2026-12-30T16:30:00.000Z', NOW)).toBe('Today 00:30');
    expect(whenShort('2026-12-29T05:00:00.000Z', NOW)).toBe('29 Dec 13:00');
    expect(whenShort('2025-12-29T05:00:00.000Z', NOW)).toBe('29 Dec 2025 13:00');
  });

  it('shows due until the first public reply, then when it was answered', () => {
    const due = { slaState: 'AT_RISK' as const, firstResponseDueAt: '2026-12-31T05:00:00.000Z' };
    expect(slaDetail(due, NOW)).toBe('Due Today 13:00');
    expect(
      slaDetail({ ...due, slaState: 'MET', firstRespondedAt: '2026-12-29T02:10:00.000Z' }, NOW),
    ).toBe('Responded 29 Dec 10:10');
  });
});
