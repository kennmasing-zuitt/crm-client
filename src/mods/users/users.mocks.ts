import { roleDef, ROLE_KEYS } from '@/lib/authz/table';
import type { ModuleMocks } from '@/lib/registry/mocks';
import { DEMO_ACCOUNTS } from '@/mods/roles/public';

// Mock-mode answers (VITE_API=mock, development only): the twelve demo accounts with Filipino
// names, so Accounts, an account page and the owner picker can be walked without a server.
const NAMES: [string, string][] = [
  ['Maria Lourdes', 'Santos'],
  ['Jose Miguel', 'Reyes'],
  ['Ana Patricia', 'Cruz'],
  ['Ramon', 'Bautista'],
  ['Carmela', 'Villanueva'],
  ['Paolo', 'Ramos'],
  ['Kristine', 'Mendoza'],
  ['Joanna', 'Villareal'],
  ['Flordeliza', 'Torres'],
  ['Mark Anthony', 'Garcia'],
  ['Rhea', 'Navarro'],
  ['Eduardo', 'Panganiban'],
];

const ACCOUNTS = Object.entries(DEMO_ACCOUNTS).map(([local, roleKey], i) => {
  const [given, family] = NAMES[i % NAMES.length]!;
  return {
    id: `mock-${local}`,
    email: `${local}@crm.local`,
    name: { given, middle: null, family, suffix: null, display: `${given} ${family}` },
    roleKey,
    roleLabel: roleDef(roleKey).label,
    team: roleDef(roleKey).hasTeam ? (i % 2 ? 'Cebu' : 'NCR') : null,
    status: 'ACTIVE' as const,
    totpEnrolled: true,
    mustChangePassword: false,
    lockedUntil: null,
    lastSignInAt: '2026-12-30T01:15:00.000Z',
    createdAt: '2026-12-01T00:00:00.000Z',
  };
});

interface Filter {
  search?: string | null;
  roleKey?: string | null;
  status?: string | null;
}
function matches(account: (typeof ACCOUNTS)[number], filter: Filter): boolean {
  const words = (filter.search ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  const text = `${account.email} ${account.name.display}`.toLowerCase();
  return (
    words.every((word) => text.includes(word)) &&
    (!filter.roleKey || account.roleKey === filter.roleKey) &&
    (!filter.status || account.status === filter.status)
  );
}

export const usersMocks: ModuleMocks = {
  Query: {
    accounts: ({ filter, page, pageSize }) => {
      const size = Number(pageSize ?? 20);
      const at = Number(page ?? 1);
      const items = ACCOUNTS.filter((a) => matches(a, (filter ?? {}) as Filter)).sort(
        (a, b) => ROLE_KEYS.indexOf(a.roleKey) - ROLE_KEYS.indexOf(b.roleKey),
      );
      return {
        items: items.slice((at - 1) * size, at * size),
        total: items.length,
        page: at,
        pageSize: size,
      };
    },
    account: ({ id }) => ACCOUNTS.find((a) => a.id === id) ?? ACCOUNTS[0]!,
    assignableOwners: () =>
      ACCOUNTS.filter((a) => a.team).map(({ id, name, roleKey, team }) => ({
        id,
        name: name.display,
        roleKey,
        team,
      })),
  },
};
