// Every GraphQL call of the deals module lives here (eslint: no HTTP elsewhere).
import type {
  CreateDealInput,
  DealFieldsFragment,
  DealFilter,
  DealStage,
  LostReason,
  PipelineScope,
  UpdateDealInput,
} from '@/generated/gql/graphql';
import { gql } from '@/lib/http/client';

import {
  ClearFollowUpDoc,
  CreateDealDoc,
  MoveDealDoc,
  ReassignDealDoc,
  SetFollowUpDoc,
  UpdateDealDoc,
} from './documents/mutations.api';
import { DealDoc, DealsDoc, PipelineDoc } from './documents/queries.api';

export type Deal = DealFieldsFragment;

export const fetchPipeline = (scope: PipelineScope) =>
  gql(PipelineDoc, { scope }).then((d) => d.pipeline);
export const fetchDeal = (id: string) => gql(DealDoc, { id }).then((d) => d.deal);

export interface DealsArgs {
  filter: DealFilter;
  cursor?: string | null;
  first?: number;
}
export const fetchDeals = (args: DealsArgs) => gql(DealsDoc, args).then((d) => d.deals);

export const createDeal = (input: CreateDealInput) =>
  gql(CreateDealDoc, { input }).then((d) => d.createDeal);
export const updateDeal = (id: string, expectedVersion: number, input: UpdateDealInput) =>
  gql(UpdateDealDoc, { id, expectedVersion, input }).then((d) => d.updateDeal);

export interface MoveArgs {
  id: string;
  stage: DealStage;
  beforeId: string | null;
  expectedVersion: number;
  lostReason?: LostReason | null;
  lostNote?: string | null;
  /** WON/LOST only: the Manila close date, today or earlier (the server defaults to today). */
  closedOn?: string | null;
}
export const moveDeal = (args: MoveArgs) => gql(MoveDealDoc, args).then((d) => d.moveDeal);

export const setFollowUp = (id: string, on: string, note: string | null) =>
  gql(SetFollowUpDoc, { id, on, note }).then((d) => d.setFollowUp);
export const clearFollowUp = (id: string) =>
  gql(ClearFollowUpDoc, { id }).then((d) => d.clearFollowUp);
export const reassignDeal = (id: string, ownerId: string) =>
  gql(ReassignDealDoc, { id, ownerId }).then((d) => d.reassignDeal);
