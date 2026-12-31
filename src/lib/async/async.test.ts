import { describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';

import { GraphqlError } from '../errors/graphqlError';

import { useMutation } from './useMutation';
import { useQuery } from './useQuery';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
const settle = async () => {
  await nextTick();
  await new Promise((r) => setTimeout(r, 0));
};

describe('useQuery', () => {
  it('loads immediately and exposes data', async () => {
    const fn = vi.fn().mockResolvedValue({ mrn: '2026-000417-3' });
    const q = useQuery(fn);
    expect(q.loading.value).toBe(true);
    await settle();
    expect(q.loading.value).toBe(false);
    expect(q.data.value).toEqual({ mrn: '2026-000417-3' });
    expect(q.error.value).toBeUndefined();
  });

  it('refetches when args change by value, not by identity', async () => {
    const fn = vi.fn(async (a: { page: number }) => a.page);
    const page = ref(1);
    const q = useQuery(fn, () => ({ page: page.value }));
    await settle();
    expect(fn).toHaveBeenCalledTimes(1);
    page.value = 2;
    await settle();
    expect(fn).toHaveBeenCalledTimes(2);
    expect(q.data.value).toBe(2);
  });

  it('skips while args are null', async () => {
    const fn = vi.fn(async (id: string) => id);
    const id = ref<string | null>(null);
    const q = useQuery(fn, id);
    await settle();
    expect(fn).not.toHaveBeenCalled();
    expect(q.loading.value).toBe(false);
    id.value = 'p1';
    await settle();
    expect(q.data.value).toBe('p1');
  });

  it('drops a slow earlier response', async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const fn = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const id = ref('a');
    const q = useQuery(fn, id);
    id.value = 'b';
    await settle();
    second.resolve('B');
    await settle();
    first.resolve('A');
    await settle();
    expect(q.data.value).toBe('B');
    expect(q.loading.value).toBe(false);
  });

  it('stores a GraphqlError, keeps old data, and clears the error on refetch', async () => {
    const boom = GraphqlError.local('NOT_FOUND', 'Account not found.');
    const fn = vi
      .fn()
      .mockResolvedValueOnce('ok')
      .mockRejectedValueOnce(boom)
      .mockResolvedValue('again');
    const q = useQuery(fn);
    await settle();
    await q.refetch();
    expect(q.error.value?.code).toBe('NOT_FOUND');
    expect(q.data.value).toBe('ok');
    await q.refetch();
    expect(q.error.value).toBeUndefined();
    expect(q.data.value).toBe('again');
  });

  it('wraps a non-GraphqlError and ignores results after the scope stops', async () => {
    const q = useQuery(vi.fn().mockRejectedValue(new TypeError('x')));
    await settle();
    expect(q.error.value?.code).toBe('INTERNAL_ERROR');

    const late = deferred<string>();
    const scope = effectScope();
    const scoped = scope.run(() => useQuery(() => late.promise));
    scope.stop();
    late.resolve('late');
    await settle();
    expect(scoped?.data.value).toBeUndefined();
  });
});

describe('useMutation', () => {
  it('resolves ok with data', async () => {
    const m = useMutation(async (a: number, b: number) => a + b);
    const pending = m.run(2, 3);
    expect(m.loading.value).toBe(true);
    expect(await pending).toEqual({ ok: true, data: 5 });
    expect(m.loading.value).toBe(false);
  });

  it('never rejects: exposes error and fieldErrors, then reset clears them', async () => {
    const error = new GraphqlError([
      {
        message: 'Check the fields.',
        extensions: {
          code: 'VALIDATION_ERROR',
          fields: [{ path: 'input.reason', message: 'Reason is required.' }],
        },
      },
    ]);
    const m = useMutation(vi.fn().mockRejectedValue(error));
    const result = await m.run();
    expect(result).toEqual({ ok: false, error });
    expect(m.fieldErrors.value).toEqual({ reason: 'Reason is required.' });
    m.reset();
    expect(m.fieldErrors.value).toEqual({});
  });

  it('refuses a double submit while one is in flight', async () => {
    const gate = deferred<string>();
    const fn = vi.fn().mockReturnValue(gate.promise);
    const m = useMutation(fn);
    const a = m.run();
    const b = m.run();
    gate.resolve('done');
    expect(await a).toBe(await b);
    expect(fn).toHaveBeenCalledTimes(1);
    await m.run();
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
