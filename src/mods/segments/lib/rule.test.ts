import { describe, expect, it } from 'vitest';

import { FIELDS, FIELD_KEYS, shapeOf } from './fields';
import { fromRule, newCondition, newGroup, newRule, ruleSize, toCondition, toRule } from './rule';

describe('segment field whitelist', () => {
  it('lists the twelve contract fields and pairs ops as the SDL says', () => {
    expect(FIELD_KEYS).toHaveLength(12);
    const contains = FIELD_KEYS.filter((f) => FIELDS[f].ops.includes('CONTAINS'));
    expect(contains).toEqual(['CITY', 'PROVINCE', 'JOB_TITLE']);
    const dated = FIELD_KEYS.filter((f) => FIELDS[f].ops.includes('WITHIN_DAYS'));
    expect(dated).toEqual(['CREATED_AT', 'LAST_ACTIVITY_AT']);
    for (const f of FIELD_KEYS)
      if (FIELDS[f].kind === 'enum') expect([f, FIELDS[f].choices?.length]).not.toEqual([f, 0]);
  });

  it('types the value by field and operator', () => {
    expect(shapeOf('LIFECYCLE', 'EQ')).toBe('one');
    expect(shapeOf('LIFECYCLE', 'IN')).toBe('many');
    expect(shapeOf('CITY', 'IN')).toBe('list');
    expect(shapeOf('CITY', 'CONTAINS')).toBe('text');
    expect(shapeOf('CREATED_AT', 'BEFORE')).toBe('date');
    expect(shapeOf('LAST_ACTIVITY_AT', 'WITHIN_DAYS')).toBe('days');
    expect(shapeOf('TAG', 'IS_EMPTY')).toBe('none');
  });
});

describe('builder rule to SegmentRuleInput', () => {
  it('sends only the argument each operator takes', () => {
    const c = newCondition('CITY');
    expect(toCondition({ ...c, op: 'CONTAINS', value: ' Cebu ' })).toEqual({
      field: 'CITY',
      op: 'CONTAINS',
      value: 'Cebu',
    });
    expect(toCondition({ ...c, op: 'IN', list: 'Cebu, Davao, ,Iloilo' })).toEqual({
      field: 'CITY',
      op: 'IN',
      values: ['Cebu', 'Davao', 'Iloilo'],
    });
    expect(toCondition({ ...c, op: 'IS_EMPTY', value: 'ignored' })).toEqual({
      field: 'CITY',
      op: 'IS_EMPTY',
    });
    const d = newCondition('LAST_ACTIVITY_AT');
    expect(toCondition({ ...d, op: 'WITHIN_DAYS', days: '30' })).toEqual({
      field: 'LAST_ACTIVITY_AT',
      op: 'WITHIN_DAYS',
      days: 30,
    });
  });

  it('holds back incomplete or out-of-limit conditions', () => {
    const d = newCondition('CREATED_AT');
    expect(toCondition({ ...d, op: 'BEFORE', value: '31/12/2026' })).toBeNull();
    expect(toCondition({ ...d, op: 'WITHIN_DAYS', days: '0' })).toBeNull();
    expect(toCondition({ ...d, op: 'WITHIN_DAYS', days: '3661' })).toBeNull();
    expect(toCondition({ ...d, op: 'WITHIN_DAYS', days: '2.5' })).toBeNull();
    const t = newCondition('TAG');
    expect(toCondition({ ...t, op: 'EQ', value: 'x'.repeat(121) })).toBeNull();
    expect(toCondition({ ...t, op: 'EQ', value: '   ' })).toBeNull();
    const l = newCondition('LIFECYCLE');
    expect(toCondition({ ...l, op: 'IN', values: [] })).toBeNull();
    const many = Array.from({ length: 51 }, (_, i) => `t${i}`).join(',');
    expect(toCondition({ ...t, op: 'IN', list: many })).toBeNull();
  });

  it('needs every condition complete and at least one in total', () => {
    const rule = newRule();
    expect(toRule(rule)).toBeNull();
    rule.conditions[0] = { ...rule.conditions[0]!, value: 'CUSTOMER' };
    expect(toRule(rule)).toEqual({
      op: 'AND',
      conditions: [{ field: 'LIFECYCLE', op: 'EQ', value: 'CUSTOMER' }],
      groups: [],
    });
    const group = newGroup();
    rule.groups.push(group);
    expect(toRule(rule)).toBeNull();
    group.conditions[0] = { ...group.conditions[0]!, op: 'IN', values: ['LEAD', 'PROSPECT'] };
    expect(toRule(rule)?.groups).toEqual([
      { op: 'OR', conditions: [{ field: 'LIFECYCLE', op: 'IN', values: ['LEAD', 'PROSPECT'] }] },
    ]);
    group.conditions = [];
    expect(toRule(rule)).toBeNull();
    expect(toRule({ op: 'AND', conditions: [], groups: [] })).toBeNull();
  });

  it('round-trips a saved rule through the builder', () => {
    const saved = {
      op: 'OR' as const,
      conditions: [{ field: 'BIRTH_MONTH' as const, op: 'EQ' as const, value: '12' }],
      groups: [
        {
          op: 'AND' as const,
          conditions: [
            { field: 'CITY' as const, op: 'IN' as const, values: ['Cebu', 'Mandaue'] },
            { field: 'LAST_ACTIVITY_AT' as const, op: 'WITHIN_DAYS' as const, days: 90 },
          ],
        },
      ],
    };
    expect(toRule(fromRule(saved))).toEqual(saved);
    expect(ruleSize(saved)).toBe('3 conditions · 1 group');
  });
});
