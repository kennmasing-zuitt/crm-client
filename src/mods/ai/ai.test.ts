// @vitest-environment happy-dom
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GraphqlError } from '@/lib/errors/graphqlError';
import { setSession, type Me } from '@/mods/auth/public';

import AiDraftButton from './components/AiDraftButton.vue';
import AiKeyDialog from './components/AiKeyDialog.vue';
import AiSummaryPanel from './components/AiSummaryPanel.vue';
import { refreshAiStatus } from './lib/useAiStatus';

const CANARY = 'sk-canary-c-insights-0000000000000000';
const OFF = { available: false, provider: null, model: null };
const ON = { available: true, provider: 'ANTHROPIC', model: 'claude-haiku-5-5' };

const api = vi.hoisted(() => ({
  status: vi.fn(),
  set: vi.fn(),
  clear: vi.fn(),
  draft: vi.fn(),
  summary: vi.fn(),
}));
vi.mock('./ai.api', () => ({
  fetchAiStatus: api.status,
  setAiKey: api.set,
  clearAiKey: api.clear,
  draftReply: api.draft,
  summarizeRecord: api.summary,
}));

function signIn(roleKey: Me['roleKey'], id = `u-${roleKey}`) {
  setSession({
    stage: 'FULL',
    me: {
      id,
      email: 'x@crm.local',
      name: { given: 'Paolo', middle: null, family: 'Dizon', suffix: null, display: 'P D' },
      roleKey,
      roleLabel: roleKey,
      permissions: [],
      lastSignInAt: null,
    },
  } as never);
}
let user = 0;
beforeEach(() => {
  // A new person per test, so the shared status is read afresh.
  signIn('SUPPORT_AGENT', `u-${++user}`);
  api.status.mockResolvedValue(OFF);
});
enableAutoUnmount(afterEach);
afterEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = '';
});

const dialog = () => mount(AiKeyDialog, { attachTo: document.body, props: { open: false } });
const keyInput = () => document.querySelector<HTMLInputElement>('input[type="password"]')!;
const button = (name: string) =>
  [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === name)!;
async function typeKey(value: string) {
  keyInput().value = value;
  keyInput().dispatchEvent(new Event('input'));
  await flushPromises();
}

describe('AiKeyDialog', () => {
  it('reads the status when opened and shows it, never a key', async () => {
    const w = dialog();
    await flushPromises();
    expect(api.status).not.toHaveBeenCalled();
    await w.setProps({ open: true });
    await flushPromises();
    expect(api.status).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[aria-label="AI key status"]')?.textContent).toContain(
      'Not set',
    );
    expect(button('Clear key')).toBeUndefined();
  });

  it('posts provider and key, empties the field and stores nothing in the browser', async () => {
    const local = vi.spyOn(Storage.prototype, 'setItem');
    api.set.mockResolvedValue(undefined);
    const w = dialog();
    await w.setProps({ open: true });
    await flushPromises();
    const select = document.querySelector<HTMLSelectElement>('select')!;
    select.value = 'OPENAI';
    select.dispatchEvent(new Event('change'));
    await typeKey(CANARY);
    api.status.mockResolvedValue({ ...ON, provider: 'OPENAI', model: 'gpt-6-luna' });
    button('Save key').click();
    await flushPromises();
    expect(api.set).toHaveBeenCalledWith('OPENAI', CANARY);
    expect(keyInput().value).toBe('');
    expect(local).not.toHaveBeenCalled();
    const status = document.querySelector('[aria-label="AI key status"]')!.textContent ?? '';
    expect(status).toContain('Set · OpenAI');
    expect(status).toContain('gpt-6-luna');
    expect(document.body.innerHTML.includes(CANARY)).toBe(false);
    local.mockRestore();
  });

  it('asks for a key before sending anything', async () => {
    const w = dialog();
    await w.setProps({ open: true });
    await flushPromises();
    button('Save key').click();
    await flushPromises();
    expect(api.set).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('Enter a key.');
  });

  it("shows the server's field message under Key and still empties the field", async () => {
    api.set.mockRejectedValue(
      new GraphqlError([
        {
          message: 'Some fields need attention.',
          extensions: {
            code: 'VALIDATION_ERROR',
            fields: [{ path: 'key', rule: 'invalid', message: 'Not a valid key.' }],
          },
        },
      ]),
    );
    const w = dialog();
    await w.setProps({ open: true });
    await flushPromises();
    await typeKey('too-short');
    button('Save key').click();
    await flushPromises();
    expect(keyInput().value).toBe('');
    expect(keyInput().getAttribute('aria-invalid')).toBe('true');
    expect(document.body.textContent).toContain('Not a valid key.');
  });

  it('Clear key forgets the key on the server and the status follows', async () => {
    api.status.mockResolvedValue(ON);
    api.clear.mockResolvedValue(undefined);
    const w = dialog();
    await w.setProps({ open: true });
    await flushPromises();
    api.status.mockResolvedValue(OFF);
    button('Clear key').click();
    await flushPromises();
    expect(api.clear).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[aria-label="AI key status"]')?.textContent).toContain(
      'Not set',
    );
  });

  it('closing empties a typed key', async () => {
    const w = dialog();
    await w.setProps({ open: true });
    await flushPromises();
    await typeKey(CANARY);
    button('Close').click();
    await flushPromises();
    expect(w.emitted('close')).toHaveLength(1);
    await w.setProps({ open: false });
    await w.setProps({ open: true });
    await flushPromises();
    expect(keyInput().value).toBe('');
  });
});

const ticket = { type: 'TICKET', id: 't1' } as const;

describe('AiDraftButton', () => {
  it('reads "Draft unavailable" and is disabled without a key', async () => {
    const w = mount(AiDraftButton, { props: { record: ticket } });
    await flushPromises();
    expect(w.text()).toBe('Draft unavailable');
    expect(w.find('button').attributes('disabled')).toBeDefined();
  });

  it('drafts with the record ref and emits the text', async () => {
    api.status.mockResolvedValue(ON);
    api.draft.mockResolvedValue('Hi Maricel, the sync is fixed.');
    const w = mount(AiDraftButton, { props: { record: ticket, instruction: 'Short' } });
    await flushPromises();
    expect(w.text()).toBe('Draft reply');
    await w.find('button').trigger('click');
    await flushPromises();
    expect(api.draft).toHaveBeenCalledWith({ type: 'TICKET', id: 't1' }, 'Short');
    expect(w.emitted('draft')).toEqual([['Hi Maricel, the sync is fixed.']]);
  });

  it('turns to "Draft unavailable" when the server says the key is gone', async () => {
    api.status.mockResolvedValue(ON);
    api.draft.mockRejectedValue(
      new GraphqlError([
        { message: 'Set your AI key first.', extensions: { code: 'AI_UNAVAILABLE' } },
      ]),
    );
    const w = mount(AiDraftButton, { props: { record: ticket } });
    await flushPromises();
    await w.find('button').trigger('click');
    await flushPromises();
    expect(w.text()).toBe('Draft unavailable');
    expect(w.find('button').attributes('aria-label')).toBeUndefined();
    expect(w.emitted('draft')).toBeUndefined();
  });

  it('is not drawn for a role without ai:use, and reads no status', async () => {
    signIn('VIEWER', `u-${++user}`);
    const w = mount(AiDraftButton, { props: { record: ticket } });
    await flushPromises();
    expect(w.find('button').exists()).toBe(false);
    expect(api.status).not.toHaveBeenCalled();
  });
});

describe('AiSummaryPanel', () => {
  it('summarizes on request and labels the text as an AI draft', async () => {
    api.status.mockResolvedValue(ON);
    api.summary.mockResolvedValue('Evaluating the rollout; quote due 6 Jan.');
    const w = mount(AiSummaryPanel, { props: { record: { type: 'DEAL', id: 'd1' } } });
    await flushPromises();
    expect(api.summary).not.toHaveBeenCalled();
    await w.find('button').trigger('click');
    await flushPromises();
    expect(api.summary).toHaveBeenCalledWith({ type: 'DEAL', id: 'd1' });
    expect(w.text()).toContain('AI draft');
    expect(w.text()).toContain('Evaluating the rollout; quote due 6 Jan.');
    expect(w.find('button').text()).toBe('Summarize again');
  });

  it("shows the server's message in place when the provider fails", async () => {
    api.status.mockResolvedValue(ON);
    api.summary.mockRejectedValue(
      new GraphqlError([
        { message: 'The AI provider did not answer.', extensions: { code: 'AI_PROVIDER_ERROR' } },
      ]),
    );
    const w = mount(AiSummaryPanel, { props: { record: { type: 'CONTACT', id: 'c1' } } });
    await flushPromises();
    await w.find('button').trigger('click');
    await flushPromises();
    expect(w.find('[role="alert"]').text()).toBe('The AI provider did not answer.');
  });

  it('shares one status with every AI control on screen', async () => {
    api.status.mockResolvedValue(OFF);
    const a = mount(AiSummaryPanel, { props: { record: { type: 'DEAL', id: 'd1' } } });
    const b = mount(AiDraftButton, { props: { record: ticket } });
    await flushPromises();
    expect(api.status).toHaveBeenCalledTimes(1);
    // Distinct visible text, and no aria-label: the accessible name is the visible text
    // (WCAG 2.5.3 label in name), so both are findable on one ticket page.
    const overrides = () => [a, b].map((w) => w.find('button').attributes('aria-label'));
    expect([a.find('button').text(), b.text()]).toEqual([
      'Summary unavailable',
      'Draft unavailable',
    ]);
    expect(overrides()).toEqual([undefined, undefined]);
    api.status.mockResolvedValue(ON);
    await refreshAiStatus();
    await flushPromises();
    expect([a.find('button').text(), b.text()]).toEqual(['Summarize', 'Draft reply']);
    expect(overrides()).toEqual([undefined, undefined]);
  });
});
