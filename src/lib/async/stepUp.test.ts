import { describe, expect, it, vi } from 'vitest';

import { GraphqlError } from '../errors/graphqlError';

import type { MutationResult } from './useMutation';
import { useStepUp } from './useStepUp';

const fail = (code: string, message = code): MutationResult<string> => ({
  ok: false,
  error: GraphqlError.local(code, message),
});
const ok = (data: string): MutationResult<string> => ({ ok: true, data });
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('useStepUp (graft 4)', () => {
  it('a write that needs no code never opens the dialog and spends no code', async () => {
    const stepUp = useStepUp();
    const attempt = vi.fn(async () => ok('saved'));
    expect(await stepUp.guard(attempt)).toEqual(ok('saved'));
    expect(attempt).toHaveBeenCalledWith();
    expect(stepUp.open.value).toBe(false);
  });

  it('STEP_UP_REQUIRED opens the dialog, clears the page error, retries with the code', async () => {
    const stepUp = useStepUp();
    const prompt = vi.fn();
    const clear = vi.fn();
    const attempt = vi.fn(async (code?: string) =>
      code ? ok(`saved with ${code}`) : fail('STEP_UP_REQUIRED'),
    );
    const settled = stepUp.guard(attempt, { prompt, clear });
    await tick();
    expect(stepUp.open.value).toBe(true);
    expect(prompt).toHaveBeenCalledOnce();
    expect(clear).toHaveBeenCalledOnce();
    await stepUp.submit('419027');
    expect(await settled).toEqual(ok('saved with 419027'));
    expect(attempt).toHaveBeenLastCalledWith('419027');
    expect(stepUp.open.value).toBe(false);
  });

  it('a wrong code keeps the dialog open with the server message; the next code can succeed', async () => {
    const stepUp = useStepUp();
    const attempt = vi.fn(async (code?: string) => {
      if (!code) return fail('STEP_UP_REQUIRED');
      return code === '111111' ? fail('INVALID_TOTP_CODE', 'Code does not match.') : ok('saved');
    });
    const settled = stepUp.guard(attempt);
    await tick();
    await stepUp.submit('111111');
    expect(stepUp.open.value).toBe(true);
    expect(stepUp.error.value).toBe('Code does not match.');
    await stepUp.submit('222222');
    expect(await settled).toEqual(ok('saved'));
    expect(stepUp.error.value).toBe('');
  });

  it('another error ends the prompt with that result; cancel settles null', async () => {
    const stepUp = useStepUp();
    const conflict = stepUp.guard(async (code?: string) =>
      code ? fail('VERSION_CONFLICT') : fail('STEP_UP_REQUIRED'),
    );
    await tick();
    await stepUp.submit('333333');
    expect((await conflict)?.ok).toBe(false);
    expect(stepUp.open.value).toBe(false);

    const cancelled = stepUp.guard(async () => fail('STEP_UP_REQUIRED'));
    await tick();
    stepUp.cancel();
    expect(await cancelled).toBeNull();
  });

  it('other failures on the first try pass straight through', async () => {
    const stepUp = useStepUp();
    const result = await stepUp.guard(async () => fail('FORBIDDEN'));
    expect(result).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(stepUp.open.value).toBe(false);
  });
});
