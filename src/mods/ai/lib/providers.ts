import type { AiProvider } from '@/generated/gql/graphql';

const LABELS: Record<AiProvider, string> = {
  ANTHROPIC: 'Anthropic',
  OPENAI: 'OpenAI',
  GEMINI: 'Google Gemini',
  OPENROUTER: 'OpenRouter',
};

/** The four fixed providers (contract AiProvider), in contract order. */
export const PROVIDER_OPTIONS = (Object.keys(LABELS) as AiProvider[]).map((value) => ({
  value,
  label: LABELS[value],
}));

export function providerLabel(provider: string | null | undefined): string {
  return provider && provider in LABELS ? LABELS[provider as AiProvider] : '';
}
