import { GraphQLError } from 'graphql';

import type { ModuleMocks } from '@/lib/registry/mocks';

import { mockKeyProvider } from './ai.api';

// Mock-mode answers (VITE_API=mock, development only). aiStatus follows the dialog (the provider
// set through setAiKey in mock mode); drafts are fixed text labelled by the page as a draft.
// The server's default model per provider (its allow-list, DECISIONS 21).
const MODELS = {
  ANTHROPIC: 'claude-haiku-5-5',
  OPENAI: 'gpt-6-luna',
  GEMINI: 'gemini-3.5-flash-lite',
  OPENROUTER: 'openai/gpt-6-luna',
} as const;

function unavailable(): never {
  throw new GraphQLError('Set your AI key first.', { extensions: { code: 'AI_UNAVAILABLE' } });
}

export const aiMocks: ModuleMocks = {
  Query: {
    aiStatus: () => {
      const provider = mockKeyProvider();
      return provider
        ? { available: true, provider, model: MODELS[provider] }
        : { available: false, provider: null, model: null };
    },
  },
  Mutation: {
    draftReply: () => {
      if (!mockKeyProvider()) unavailable();
      return {
        text: 'Hi Maricel, thank you for the details. We have reset the sync on your account and the invoices from 28 Dec should now appear. Please check again and reply here if any are still missing.',
      };
    },
    summarizeRecord: () => {
      if (!mockKeyProvider()) unavailable();
      return {
        text: 'Lakbay Freight is evaluating the segment rollout. Last call on 29 Dec agreed a revised quote by 6 Jan; the open question is the Cebu warehouse start date.',
      };
    },
  },
};
