import type { SegmentField, SegmentOp } from '@/generated/gql/graphql';

// The whitelist the server compiles (segments.graphql, plan C section 6): each field's label,
// value kind and the operators it pairs with. Any other pairing is SEGMENT_RULE_INVALID.
export type ValueKind = 'enum' | 'text' | 'date';
export interface FieldDef {
  label: string;
  kind: ValueKind;
  ops: SegmentOp[];
  choices?: { value: string; label: string }[];
}

const words = (literal: string) =>
  literal.charAt(0) + literal.slice(1).toLowerCase().replace(/_/g, ' ');
const choices = (list: string[], label = words) =>
  list.map((value) => ({ value, label: label(value) }));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SIZES: Record<string, string> = {
  S_1_10: '1–10',
  S_11_50: '11–50',
  S_51_200: '51–200',
  S_201_1000: '201–1,000',
  S_1000_PLUS: '1,000+',
};
const ENUM_OPS: SegmentOp[] = ['EQ', 'NEQ', 'IN', 'IS_EMPTY'];
const TEXT_OPS: SegmentOp[] = ['EQ', 'NEQ', 'CONTAINS', 'IN', 'IS_EMPTY'];

export const FIELDS: Record<SegmentField, FieldDef> = {
  LIFECYCLE: {
    label: 'Lifecycle',
    kind: 'enum',
    ops: ['EQ', 'NEQ', 'IN'],
    choices: choices(['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED']),
  },
  SOURCE: {
    label: 'Source',
    kind: 'enum',
    ops: ENUM_OPS,
    choices: choices(['WEB', 'REFERRAL', 'EVENT', 'OUTBOUND', 'OTHER']),
  },
  CITY: { label: 'City', kind: 'text', ops: TEXT_OPS },
  PROVINCE: { label: 'Province', kind: 'text', ops: TEXT_OPS },
  TAG: { label: 'Tag', kind: 'text', ops: ENUM_OPS },
  JOB_TITLE: { label: 'Job title', kind: 'text', ops: TEXT_OPS },
  GENDER: {
    label: 'Gender',
    kind: 'enum',
    ops: ENUM_OPS,
    choices: choices(['FEMALE', 'MALE', 'OTHER', 'UNDISCLOSED']),
  },
  BIRTH_MONTH: {
    label: 'Birth month',
    kind: 'enum',
    ops: ENUM_OPS,
    choices: MONTHS.map((label, i) => ({ value: String(i + 1), label })),
  },
  COMPANY_INDUSTRY: {
    label: 'Company industry',
    kind: 'enum',
    ops: ENUM_OPS,
    choices: choices(
      [
        'AGRICULTURE',
        'BPO',
        'CONSTRUCTION',
        'EDUCATION',
        'FINANCE',
        'FOOD_BEVERAGE',
        'HEALTHCARE',
        'LOGISTICS',
        'MANUFACTURING',
        'REAL_ESTATE',
        'RETAIL',
        'TECHNOLOGY',
      ],
      (v) => (v === 'BPO' ? 'BPO' : v === 'FOOD_BEVERAGE' ? 'Food and beverage' : words(v)),
    ),
  },
  COMPANY_SIZE: {
    label: 'Company size',
    kind: 'enum',
    ops: ENUM_OPS,
    choices: Object.entries(SIZES).map(([value, label]) => ({ value, label })),
  },
  CREATED_AT: { label: 'Created', kind: 'date', ops: ['BEFORE', 'AFTER', 'WITHIN_DAYS'] },
  LAST_ACTIVITY_AT: {
    label: 'Last activity',
    kind: 'date',
    ops: ['BEFORE', 'AFTER', 'WITHIN_DAYS', 'IS_EMPTY'],
  },
};
export const FIELD_KEYS = Object.keys(FIELDS) as SegmentField[];

export const OP_LABEL: Record<SegmentOp, string> = {
  EQ: 'is',
  NEQ: 'is not',
  IN: 'is any of',
  CONTAINS: 'contains',
  BEFORE: 'before',
  AFTER: 'after',
  WITHIN_DAYS: 'in the last',
  IS_EMPTY: 'is empty',
};

/** How the value of a condition is typed: one choice, several, a word, a date, days or none. */
export type ValueShape = 'one' | 'many' | 'text' | 'list' | 'date' | 'days' | 'none';
export function shapeOf(field: SegmentField, op: SegmentOp): ValueShape {
  if (op === 'IS_EMPTY') return 'none';
  if (op === 'WITHIN_DAYS') return 'days';
  if (op === 'BEFORE' || op === 'AFTER') return 'date';
  const enumField = FIELDS[field].kind === 'enum';
  if (op === 'IN') return enumField ? 'many' : 'list';
  return enumField ? 'one' : 'text';
}
