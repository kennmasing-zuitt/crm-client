// Mock mode only (imported by <m>.mocks.ts files and their fixtures, never by app code): the
// twelve demo accounts as ONE set of ids and names (DECISIONS 20). Every module's mock owners,
// assignees and agents come from here, and the ids equal the mock session's `me.id`
// (`mock-<email>`), so owner selects show a name and "Mine" matches in every module. Names and
// teams are the server seed's (crm-server src/shared/seed/demo.ts), so mock and live read alike.
const NAMES = {
  super: ['Maria Lourdes', 'Santos'],
  regular: ['Jose Ramon', 'Dela Cruz'],
  'support-admin': ['Angelica', 'Reyes'],
  manager: ['Antonio', 'Bautista', 'NCR'],
  rep: ['Carmela', 'Villanueva', 'NCR'],
  rep2: ['Paolo', 'Aquino', 'NCR'],
  rep3: ['Kristine', 'Lim', 'Cebu'],
  marketing: ['Rafael', 'Mendoza'],
  agent: ['Flordeliza', 'Torres'],
  agent2: ['Ramil', 'Garcia'],
  agent3: ['Joy', 'Navarro'],
  viewer: ['Marites', 'Castillo'],
} as const satisfies Record<string, readonly [string, string, string?]>;

export type MockLocal = keyof typeof NAMES;
export const MOCK_LOCALS = Object.keys(NAMES) as MockLocal[];

/** The mock id of a demo account: the same string the mock session uses for `me.id`. */
export const mockUserId = (local: MockLocal): string => `mock-${local}@crm.local`;

/** The sales team of a demo account, or null for roles without one. */
export const mockTeam = (local: MockLocal): string | null => NAMES[local][2] ?? null;

export function mockPersonName(local: MockLocal) {
  const [given, family] = NAMES[local];
  return { given, middle: null, family, suffix: null, display: `${given} ${family}` };
}

/** `{ id, name }` as owner and assignee fields carry them (UserRef). */
export const mockPerson = (local: MockLocal) => ({
  id: mockUserId(local),
  name: mockPersonName(local).display,
});
