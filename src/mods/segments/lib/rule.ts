import type {
  GroupOp,
  SegmentConditionInput,
  SegmentField,
  SegmentOp,
  SegmentRuleInput,
} from '@/generated/gql/graphql';

import { FIELDS, shapeOf } from './fields';

// The builder's editable rule and its conversion to SegmentRuleInput. Limits (segments.graphql):
// value 1-120, values 1-50 of 1-120, days 1-3660, conditions 0-20 per level (1-20 in a group),
// groups 0-5, at least one condition in total.
export const LIMITS = { value: 120, values: 50, days: 3660, conditions: 20, groups: 5, name: 80 };

export interface DraftCondition {
  key: number;
  field: SegmentField;
  op: SegmentOp;
  value: string;
  values: string[];
  /** Comma-separated words for IN on a text field. */
  list: string;
  days: string;
}
export interface DraftGroup {
  key: number;
  op: GroupOp;
  conditions: DraftCondition[];
}
export interface DraftRule {
  op: GroupOp;
  conditions: DraftCondition[];
  groups: DraftGroup[];
}

let seq = 0;
export const nextKey = () => ++seq;

export function newCondition(field: SegmentField = 'LIFECYCLE'): DraftCondition {
  return {
    key: nextKey(),
    field,
    op: FIELDS[field].ops[0]!,
    value: '',
    values: [],
    list: '',
    days: '',
  };
}
export const newGroup = (): DraftGroup => ({
  key: nextKey(),
  op: 'OR',
  conditions: [newCondition()],
});
export const newRule = (): DraftRule => ({ op: 'AND', conditions: [newCondition()], groups: [] });

/** A server condition back into the builder. */
export function fromCondition(c: {
  field: SegmentField;
  op: SegmentOp;
  value?: string | null;
  values?: readonly string[] | null;
  days?: number | null;
}): DraftCondition {
  const values = [...(c.values ?? [])];
  return {
    ...newCondition(c.field),
    op: c.op,
    value: c.value ?? '',
    values,
    list: values.join(', '),
    days: c.days == null ? '' : String(c.days),
  };
}
export function fromRule(rule: {
  op: GroupOp;
  conditions: readonly Parameters<typeof fromCondition>[0][];
  groups: readonly { op: GroupOp; conditions: readonly Parameters<typeof fromCondition>[0][] }[];
}): DraftRule {
  return {
    op: rule.op,
    conditions: rule.conditions.map(fromCondition),
    groups: rule.groups.map((g) => ({
      key: nextKey(),
      op: g.op,
      conditions: g.conditions.map(fromCondition),
    })),
  };
}

const splitList = (list: string) =>
  list
    .split(',')
    .map((word) => word.trim())
    .filter(Boolean);

/** The condition as the server takes it, or null while it is incomplete or out of limits. */
export function toCondition(c: DraftCondition): SegmentConditionInput | null {
  const base = { field: c.field, op: c.op };
  const shape = shapeOf(c.field, c.op);
  if (shape === 'none') return base;
  if (shape === 'days') {
    const days = Number(c.days);
    return Number.isInteger(days) && days >= 1 && days <= LIMITS.days ? { ...base, days } : null;
  }
  if (shape === 'many' || shape === 'list') {
    const values = shape === 'many' ? c.values : splitList(c.list);
    const ok = values.length >= 1 && values.length <= LIMITS.values;
    return ok && values.every((v) => v.length <= LIMITS.value) ? { ...base, values } : null;
  }
  const value = c.value.trim();
  if (shape === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return value && value.length <= LIMITS.value ? { ...base, value } : null;
}

/** The whole rule, or null while any condition is incomplete or the rule is empty. */
export function toRule(rule: DraftRule): SegmentRuleInput | null {
  const top = rule.conditions.map(toCondition);
  const groups = rule.groups.map((g) => ({ op: g.op, conditions: g.conditions.map(toCondition) }));
  const all = [...top, ...groups.flatMap((g) => g.conditions)];
  if (!all.length || all.some((c) => c === null)) return null;
  if (groups.some((g) => !g.conditions.length)) return null;
  return {
    op: rule.op,
    conditions: top as SegmentConditionInput[],
    groups: groups.map((g) => ({ op: g.op, conditions: g.conditions as SegmentConditionInput[] })),
  };
}

/** "3 conditions · 2 groups" for the segments table. */
export function ruleSize(rule: {
  conditions: readonly unknown[];
  groups: readonly { conditions: readonly unknown[] }[];
}): string {
  const n = rule.conditions.length + rule.groups.reduce((sum, g) => sum + g.conditions.length, 0);
  const head = `${n} ${n === 1 ? 'condition' : 'conditions'}`;
  const g = rule.groups.length;
  return g ? `${head} · ${g} ${g === 1 ? 'group' : 'groups'}` : head;
}

/** A saved segment's rule as SegmentRuleInput (for a preview of its audience). */
export const ruleInputOf = (rule: Parameters<typeof fromRule>[0]) => toRule(fromRule(rule));
