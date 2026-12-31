import { addDays, manilaDateKey, manilaInstant } from '@/lib/format/dates';
import type { ModuleMocks } from '@/lib/registry/mocks';

// Mock-mode answers for this module's root fields (VITE_API=mock). Typed by codegen.
// 64 held messages (campaign mail and CSAT requests), so paging shows.
const NAMES = ['Maria Villanueva', 'Ramon Aquino', 'Josefina Tan', 'Ricardo Lim', 'Angelica Ramos'];

function messages() {
  const today = manilaDateKey(new Date());
  return Array.from({ length: 64 }, (_, i) => {
    const csat = i % 4 === 0;
    const name = NAMES[i % NAMES.length]!;
    const local = name.toLowerCase().replace(' ', '.');
    return {
      id: `m-${i + 1}`,
      to: `${local}${i}@example.ph`,
      toContact:
        i % 3 === 2 ? null : { type: 'CONTACT' as const, id: `c-${101 + (i % 5)}`, title: name },
      subject: csat ? 'How did we do? TCK-26-0002041-3' : 'January POS promo for Laguna stores',
      bodyText: csat
        ? `Hi ${name.split(' ')[0]},\n\nRate your support experience: https://crm.local/csat/<token>\n`
        : `Hi ${name.split(' ')[0]},\n\nOur January promo covers POS terminals and printers.\n`,
      source: csat
        ? { kind: 'CSAT' as const, id: 'k-401' }
        : { kind: 'CAMPAIGN' as const, id: 'cp-1' },
      status: 'HELD' as const,
      createdAt: manilaInstant(
        addDays(today, -Math.floor(i / 8)),
        `${String(17 - (i % 8)).padStart(2, '0')}:05`,
      ),
    };
  });
}

export const mailMocks: ModuleMocks = {
  Query: {
    outbox: ({ cursor, first }) => {
      const all = messages();
      const start = cursor ? Number(cursor) : 0;
      const size = Number(first ?? 20);
      const items = all.slice(start, start + size);
      return { items, nextCursor: start + size < all.length ? String(start + size) : null };
    },
  },
};
