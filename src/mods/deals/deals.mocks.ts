import type { DealStage, PipelineScope } from '@/generated/gql/graphql';
import type { ModuleMocks } from '@/lib/registry/mocks';
import { currentSession } from '@/mods/auth/public';

import type { Deal } from './deals.api';
import { MOCK_OWNERS, mockDeals } from './fixtures/deals.fixture';
import {
  checkTitle,
  closedInstant,
  deals,
  derive,
  find,
  inClosedWindow,
  inScope,
  matches,
  refuse,
  save,
  setDeals,
} from './fixtures/mockStore';
import { LIMITS, OPEN_STAGES, STAGE_WEIGHT, isClosedStage } from './lib/stages';

// Mock-mode answers (VITE_API=mock, development only) over the mock deal store.
const CLOSED_PAGE = 200;
function column(stage: DealStage, list: Deal[]) {
  return {
    stage,
    probability: STAGE_WEIGHT[stage],
    count: list.length,
    total: list.reduce((a, d) => a + d.amount, 0),
    weighted: list.reduce((a, d) => a + d.weighted, 0),
    deals: isClosedStage(stage) ? list.slice(0, CLOSED_PAGE) : list,
  };
}

function moveTo(args: Record<string, unknown>): Deal {
  const stage = args.stage as DealStage;
  if (stage === 'LOST' && !args.lostReason)
    throw refuse('LOST_REASON_REQUIRED', 'Choose why the deal was lost.');
  const note = (args.lostNote as string | null) ?? null;
  if (note && note.length > LIMITS.note) throw refuse('VALIDATION_ERROR', 'Note is too long.');
  const closes = isClosedStage(stage);
  if (!closes && args.closedOn != null)
    throw refuse('VALIDATION_ERROR', 'Only a won or lost deal takes a close date.', [
      { path: 'closedOn', rule: 'invalid' },
    ]);
  const before = args.beforeId ? find(args.beforeId).position : null;
  const now = new Date().toISOString();
  const closedAt = closes ? closedInstant(args.closedOn, find(args.id).createdAt, now) : null;
  return save(String(args.id), Number(args.expectedVersion), {
    stage,
    probability: STAGE_WEIGHT[stage],
    weighted: Math.round((find(args.id).amount * STAGE_WEIGHT[stage]) / 100),
    position: before === null ? Date.now() : before - 0.5,
    closedAt,
    lostReason: stage === 'LOST' ? (args.lostReason as Deal['lostReason']) : null,
    lostNote: stage === 'LOST' ? note : null,
    stageChangedAt: now,
  });
}

export const dealsMocks: ModuleMocks = {
  Query: {
    pipeline: ({ scope }) => {
      const pick = inScope((scope as PipelineScope) ?? 'MINE');
      const all = deals().map(derive).filter(pick);
      const columns = OPEN_STAGES.map((stage) =>
        column(
          stage,
          all.filter((d) => d.stage === stage).sort((a, b) => a.position - b.position),
        ),
      );
      const recent = all.filter(inClosedWindow);
      const closed = (['WON', 'LOST'] as const).map((stage) =>
        column(
          stage,
          recent
            .filter((d) => d.stage === stage)
            .sort((a, b) => (b.closedAt ?? '').localeCompare(a.closedAt ?? '')),
        ),
      );
      return { scope: (scope as PipelineScope) ?? 'MINE', columns, closed };
    },
    deal: ({ id }) => derive(find(id)),
    deals: ({ filter, first }) => {
      const items = deals()
        .map(derive)
        .filter((d) => matches(d, (filter ?? {}) as Parameters<typeof matches>[1]))
        .sort((a, b) => b.stageChangedAt.localeCompare(a.stageChangedAt));
      return { items: items.slice(0, Number(first ?? 20)), total: items.length, nextCursor: null };
    },
  },
  Mutation: {
    moveDeal: (args) => moveTo(args),
    updateDeal: ({ id, expectedVersion, input }) => {
      const i = input as Record<string, unknown>;
      return save(String(id), Number(expectedVersion), {
        title: checkTitle(i.title),
        amount: Number(i.amount),
        expectedCloseOn: (i.expectedCloseOn as string | null) ?? null,
      });
    },
    createDeal: ({ input }) => {
      const i = input as Record<string, unknown>;
      const base = mockDeals()[0]!;
      const stage = (i.stage as DealStage | undefined) ?? 'LEAD';
      const owner = MOCK_OWNERS.find((o) => o.id === currentSession().me?.id) ?? MOCK_OWNERS[0]!;
      const amount = Number(i.amount);
      const now = new Date().toISOString();
      const deal: Deal = {
        ...base,
        id: `mock-deal-${Date.now()}`,
        title: checkTitle(i.title),
        amount,
        stage,
        probability: STAGE_WEIGHT[stage],
        weighted: Math.round((amount * STAGE_WEIGHT[stage]) / 100),
        companyId: String(i.companyId),
        company: { type: 'COMPANY', id: String(i.companyId), title: 'New company' },
        contactIds: (i.contactIds as string[] | null) ?? [],
        contacts: [],
        owner,
        expectedCloseOn: (i.expectedCloseOn as string | null) ?? null,
        followUpOn: null,
        followUpNote: null,
        position: Date.now(),
        version: 1,
        lastActivityAt: now,
        stageChangedAt: now,
        createdAt: now,
        updatedAt: now,
      };
      setDeals([...deals(), deal]);
      return derive(deal);
    },
    setFollowUp: ({ id, on, note }) =>
      save(String(id), null, {
        followUpOn: String(on),
        followUpNote: (note as string | null) ?? null,
      }),
    clearFollowUp: ({ id }) => save(String(id), null, { followUpOn: null, followUpNote: null }),
    reassignDeal: ({ id, ownerId }) => {
      const owner = MOCK_OWNERS.find((o) => o.id === ownerId) ?? {
        id: String(ownerId),
        name: 'New owner',
      };
      return save(String(id), null, { owner });
    },
  },
};
