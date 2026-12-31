import { mockPerson } from '@/lib/registry/mockPeople';
import { GraphQLError } from 'graphql';

import type { SegmentRuleInput } from '@/generated/gql/graphql';
import type { ModuleMocks } from '@/lib/registry/mocks';

// Mock-mode answers (VITE_API=mock, development only), in memory for the tab. The preview count
// is a stable figure derived from the rule, so editing a rule visibly changes it.
const OWNER = mockPerson('marketing');
const SAMPLE = [
  'Aquino, Bea',
  'Bautista, Noel',
  'Castro, Rowena',
  'Cruz, Edgardo',
  'Lacson, Jerome',
  'Manalo, Rodel',
  'Mercado, Ana Liza',
  'Ocampo, Grace',
  'Pascual, Lorna',
  'Ramos, Danilo',
];
const at = '2026-12-28T02:00:00.000Z';
const seg = (n: number, name: string, rule: SegmentRuleInput, lastCount: number) => ({
  id: `mock-segment-${n}`,
  name,
  rule: { op: rule.op, conditions: rule.conditions, groups: rule.groups ?? [] },
  owner: OWNER,
  lastCount,
  lastEvaluatedAt: at,
  version: 1,
  createdAt: at,
  updatedAt: at,
});
const segments = [
  seg(
    1,
    'Cebu customers',
    {
      op: 'AND',
      conditions: [
        { field: 'LIFECYCLE', op: 'EQ', value: 'CUSTOMER' },
        { field: 'PROVINCE', op: 'EQ', value: 'Cebu' },
      ],
    },
    18,
  ),
  seg(
    2,
    'December birthdays',
    { op: 'AND', conditions: [{ field: 'BIRTH_MONTH', op: 'EQ', value: '12' }] },
    11,
  ),
  seg(
    3,
    'Quiet prospects',
    {
      op: 'AND',
      conditions: [{ field: 'LIFECYCLE', op: 'EQ', value: 'PROSPECT' }],
      groups: [
        {
          op: 'OR',
          conditions: [
            { field: 'LAST_ACTIVITY_AT', op: 'IS_EMPTY' },
            { field: 'LAST_ACTIVITY_AT', op: 'BEFORE', value: '2026-10-01' },
          ],
        },
      ],
    },
    23,
  ),
  seg(
    4,
    'Retail and food chains',
    {
      op: 'AND',
      conditions: [{ field: 'COMPANY_INDUSTRY', op: 'IN', values: ['RETAIL', 'FOOD_BEVERAGE'] }],
    },
    31,
  ),
];
const IN_USE = new Set(['mock-segment-1', 'mock-segment-2']);

const refuse = (code: string, message: string, extensions: Record<string, unknown> = {}) =>
  new GraphQLError(message, { extensions: { code, ...extensions } });
function countOf(rule: SegmentRuleInput): number {
  let h = 7;
  for (const ch of JSON.stringify(rule)) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return h % 48;
}
function find(id: unknown) {
  const s = segments.find((x) => x.id === id);
  if (!s) throw refuse('NOT_FOUND', 'Segment not found.');
  return s;
}
function checkName(name: string, id?: string) {
  const taken = segments.some(
    (s) => s.id !== id && s.name.toLowerCase() === name.trim().toLowerCase(),
  );
  if (taken)
    throw refuse('VALIDATION_ERROR', 'A segment with this name already exists.', {
      fields: [{ path: 'input.name', message: 'A segment with this name already exists.' }],
    });
}
const byName = () => segments.sort((a, b) => a.name.localeCompare(b.name));

export const segmentsMocks: ModuleMocks = {
  Query: {
    segments: () => byName(),
    segment: ({ id }) => find(id),
    previewSegment: ({ rule }) => {
      const count = countOf(rule as SegmentRuleInput);
      return {
        count,
        sample: SAMPLE.slice(0, Math.min(count, 10)).map((title, i) => ({
          type: 'CONTACT' as const,
          id: `mock-contact-${i + 1}`,
          title,
        })),
      };
    },
  },
  Mutation: {
    createSegment: ({ input }) => {
      const i = input as { name: string; rule: SegmentRuleInput };
      checkName(i.name);
      const s = seg(segments.length + 1, i.name.trim(), i.rule, countOf(i.rule));
      s.createdAt = s.updatedAt = s.lastEvaluatedAt = new Date().toISOString();
      segments.push(s);
      return s;
    },
    updateSegment: ({ id, expectedVersion, input }) => {
      const s = find(id);
      if (expectedVersion !== s.version)
        throw refuse('VERSION_CONFLICT', 'Someone changed this segment. Reload it.', {
          currentVersion: s.version,
        });
      const i = input as { name: string; rule: SegmentRuleInput };
      checkName(i.name, s.id);
      Object.assign(s, seg(0, i.name.trim(), i.rule, countOf(i.rule)), {
        id: s.id,
        createdAt: s.createdAt,
        version: s.version + 1,
        updatedAt: new Date().toISOString(),
      });
      return s;
    },
    deleteSegment: ({ id }) => {
      const s = find(id);
      if (IN_USE.has(s.id)) throw refuse('SEGMENT_IN_USE', 'A campaign uses this segment.');
      segments.splice(segments.indexOf(s), 1);
      return true;
    },
  },
};
