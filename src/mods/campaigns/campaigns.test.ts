// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it } from 'vitest';

import { GraphqlError } from '@/lib/errors/graphqlError';
import type { ModuleMocks } from '@/lib/registry/mocks';

import {
  createCampaign,
  fetchCampaign,
  fetchCampaigns,
  sendCampaign,
  updateCampaign,
} from './campaigns.api';
import { campaignsMocks } from './campaigns.mocks';
import SendDialog from './components/SendDialog.vue';
import { stubContractFetch } from './tests/contractFetch';

// The segments module's answers this page reads, kept here (modules meet only through public.ts).
const rule = {
  op: 'AND' as const,
  conditions: [{ field: 'LIFECYCLE' as const, op: 'EQ' as const, value: 'PROSPECT' }],
  groups: [],
};
const segmentsMocks: ModuleMocks = {
  Query: {
    segments: () => [{ id: 'mock-segment-3', name: 'Quiet prospects', rule }],
    previewSegment: () => ({ count: 23, sample: [] }),
  },
};
const failure = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: GraphqlError) => e.code,
  );
const settle = async () => {
  for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0));
};

describe('campaigns over the contract mock link', () => {
  beforeEach(() =>
    stubContractFetch({
      Query: { ...campaignsMocks.Query, ...segmentsMocks.Query },
      Mutation: campaignsMocks.Mutation,
    }),
  );

  it('a draft is saved, sent once, then final', async () => {
    const draft = await createCampaign({
      name: 'Cebu Q1 promo',
      segmentId: 'mock-segment-1',
      subject: 'New pricing',
      bodyText: 'Magandang araw.',
    });
    expect(draft).toMatchObject({
      status: 'DRAFT',
      segmentName: 'Cebu customers',
      recipientCount: null,
    });
    const sent = await sendCampaign(draft.id, draft.version);
    expect(sent).toMatchObject({ status: 'QUEUED', recipientCount: 16 });
    expect(await failure(sendCampaign(sent.id, sent.version))).toBe('CAMPAIGN_STATE');
    const input = { name: 'x', segmentId: 'mock-segment-1', subject: 'x', bodyText: 'x' };
    expect(await failure(updateCampaign(sent.id, sent.version, input))).toBe('CAMPAIGN_STATE');
    expect((await fetchCampaigns())[0]?.id).toBe(sent.id);
  });

  it('send confirm shows the segment count, and the server refusal inline', async () => {
    const empty = await createCampaign({
      name: 'Quiet prospects nudge',
      segmentId: 'mock-segment-3',
      subject: 'Still interested?',
      bodyText: 'Kumusta?',
    });
    const dialog = mount(SendDialog, {
      props: { open: true, campaign: empty },
      attachTo: document.body,
    });
    await settle();
    const body = document.body;
    expect(body.querySelector('[data-recipient-count]')?.textContent).toBe('23');
    const send = [...body.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Send campaign',
    )!;
    send.click();
    await settle();
    expect(body.querySelector('[role=alert]')?.textContent?.trim()).toBe(
      'No contact in this segment has an email.',
    );
    expect(dialog.emitted('sent')).toBeUndefined();
    expect((await fetchCampaign(empty.id)).status).toBe('DRAFT');
    dialog.unmount();
  });
});
