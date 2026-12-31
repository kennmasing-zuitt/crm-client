import { MOCK_MODE } from '@/lib/config/env';

/**
 * VITE_API=mock (development only): gql() answers from the composed contract and every module's
 * <m>.mocks.ts instead of a server. Every import here is dynamic, so none of it reaches the
 * production build (scripts/check-dist.mjs fails the build output if it does).
 */
export async function installMockMode(): Promise<void> {
  // Vite must see DEV at the import site: an imported false constant still emits chunks.
  if (import.meta.env.DEV && MOCK_MODE) {
    const [{ createMockPost }, { MOCKS }, { setTransport }] = await Promise.all([
      import('@/lib/http/mockLink'),
      import('./mocks'),
      import('@/lib/http/client'),
    ]);
    setTransport(createMockPost(MOCKS));
  }
}
