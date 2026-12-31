// Every GraphQL call of the segments module lives here (eslint: no HTTP elsewhere).
import type {
  SegmentFieldsFragment,
  SegmentInput,
  SegmentRuleInput,
} from '@/generated/gql/graphql';
import { gql } from '@/lib/http/client';

import {
  CreateSegmentDoc,
  DeleteSegmentDoc,
  PreviewSegmentDoc,
  SegmentDoc,
  SegmentsDoc,
  UpdateSegmentDoc,
} from './documents/segments.api';

export type Segment = SegmentFieldsFragment;

export const fetchSegments = () => gql(SegmentsDoc).then((d) => d.segments);
export const fetchSegment = (id: string) => gql(SegmentDoc, { id }).then((d) => d.segment);
export const previewSegment = (rule: SegmentRuleInput) =>
  gql(PreviewSegmentDoc, { rule }).then((d) => d.previewSegment);
export const createSegment = (input: SegmentInput) =>
  gql(CreateSegmentDoc, { input }).then((d) => d.createSegment);
export const updateSegment = (id: string, expectedVersion: number, input: SegmentInput) =>
  gql(UpdateSegmentDoc, { id, expectedVersion, input }).then((d) => d.updateSegment);
export const deleteSegment = (id: string, expectedVersion: number) =>
  gql(DeleteSegmentDoc, { id, expectedVersion }).then((d) => d.deleteSegment);
