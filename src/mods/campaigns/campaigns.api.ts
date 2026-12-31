// Every GraphQL call of the campaigns module lives here (eslint: no HTTP elsewhere).
import type { CampaignFieldsFragment, CampaignInput } from '@/generated/gql/graphql';
import { gql } from '@/lib/http/client';

import {
  CampaignDoc,
  CampaignsDoc,
  CreateCampaignDoc,
  SendCampaignDoc,
  UpdateCampaignDoc,
} from './documents/campaigns.api';

export type Campaign = CampaignFieldsFragment;

export const fetchCampaigns = () => gql(CampaignsDoc).then((d) => d.campaigns);
export const fetchCampaign = (id: string) => gql(CampaignDoc, { id }).then((d) => d.campaign);
export const createCampaign = (input: CampaignInput) =>
  gql(CreateCampaignDoc, { input }).then((d) => d.createCampaign);
export const updateCampaign = (id: string, expectedVersion: number, input: CampaignInput) =>
  gql(UpdateCampaignDoc, { id, expectedVersion, input }).then((d) => d.updateCampaign);
export const sendCampaign = (id: string, expectedVersion: number) =>
  gql(SendCampaignDoc, { id, expectedVersion }).then((d) => d.sendCampaign);
