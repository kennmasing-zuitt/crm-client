// Mock-mode data (VITE_API=mock, development only): 120 Filipino contacts, deterministic.
// Company ids and names match companies/fixtures/companies.ts (`mock-co-<n>`); modules may not
// import each other's fixtures, so the names are repeated here.
import type { ContactSource, Gender, Lifecycle } from '@/generated/schema';

export const MOCK_OWNERS = [
  { id: 'mock-manager@crm.local', name: 'Ramon Bautista' },
  { id: 'mock-rep@crm.local', name: 'Carmela Villanueva' },
  { id: 'mock-rep2@crm.local', name: 'Paolo Ramos' },
  { id: 'mock-rep3@crm.local', name: 'Kristine Mendoza' },
];

const COMPANIES = [
  'Banahaw Foods Corp.',
  'Baguio Bakeries',
  'Pampanga Poultry',
  'Mindanao Solar',
  'Tagaytay Resorts',
  'Taal Steel Fabricators',
  'Clark Aviation Services',
  'Visayas Cold Chain',
  'Zambales Mining Supply',
  'Laguna Agri-Ventures',
  'Ilocos Textile Mills',
  'Makati Ledger Advisory',
  'Pasig Code Works',
  'Cebu Contact Hub',
  'Iloilo Learning Centre',
  'Bicol Coco Products',
  'Quezon City Health Partners',
  'Bulacan Builders',
  'Cagayan Valley Rice',
  'Palawan Island Retail',
  'Antipolo Hardware',
  'Subic Freight Lines',
  'Bacolod Sugar Traders',
  'Cavite Electronics',
  'Taguig Realty Group',
  'Dagupan Seafoods',
  'Cagayan de Oro Clinics',
  'Ortigas Outsourcing',
  'Lipa Coffee Roasters',
  'Tarlac Agro Machinery',
  'Naga Learning Hub',
  'Alabang Capital',
  'General Santos Tuna Co.',
  'Tacloban Supply Depot',
  'Marikina Footwear',
  'Zamboanga Ports Services',
  'Dumaguete Digital',
  'Bataan Petrochem Services',
  'Manila Bay Hotels',
  'Vigan Heritage Crafts',
];
const GIVEN_F = [
  'Maria Theresa',
  'Josefina',
  'Angelica',
  'Liza',
  'Kristine',
  'Rowena',
  'Jasmine',
  'Cristina',
  'Lourdes',
  'Marites',
];
const GIVEN_M = [
  'Ramon',
  'Ricardo',
  'Benjamin',
  'Noel',
  'Paolo',
  'Emmanuel',
  'Arnel',
  'Dennis',
  'Jose Miguel',
  'Rodrigo',
];
const FAMILY = [
  'Villanueva',
  'Aquino',
  'Tan',
  'Lim',
  'Ramos',
  'Cruz',
  'Mercado',
  'Garcia',
  'Santos',
  'Reyes',
  'Navarro',
  'Bautista',
];
const TITLES = [
  'Procurement head',
  'CFO',
  'IT manager',
  'Plant manager',
  'Operations lead',
  'Owner',
  'HR director',
  'Sales director',
];
const LIFECYCLES: Lifecycle[] = ['LEAD', 'PROSPECT', 'CUSTOMER', 'CUSTOMER', 'PROSPECT', 'CHURNED'];
const SOURCES: ContactSource[] = ['WEB', 'REFERRAL', 'EVENT', 'OUTBOUND', 'OTHER'];
const CITIES: [string, string][] = [
  ['Calamba', 'Laguna'],
  ['Quezon City', 'Metro Manila'],
  ['Cebu City', 'Cebu'],
  ['Davao City', 'Davao del Sur'],
  ['Makati', 'Metro Manila'],
  ['San Fernando', 'Pampanga'],
  ['Iloilo City', 'Iloilo'],
  ['Baguio', 'Benguet'],
  ['Batangas City', 'Batangas'],
];

const at = (daysAgo: number, minutes = 0) =>
  new Date(Date.UTC(2026, 11, 31, 1, 30) - daysAgo * 86_400_000 - minutes * 60_000).toISOString();
const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, '');

export const MOCK_CONTACTS = Array.from({ length: 120 }, (_, i) => {
  const female = i % 2 === 0;
  const pool = female ? GIVEN_F : GIVEN_M;
  const given = pool[Math.floor(i / 2) % pool.length]!;
  const family = FAMILY[(i + Math.floor(i / 20) * 2) % FAMILY.length]!; // 120 distinct names
  const companyAt = (i * 13) % COMPANIES.length;
  const company = COMPANIES[companyAt]!;
  const [city, province] = CITIES[i % CITIES.length]!;
  const gender: Gender = female ? 'FEMALE' : 'MALE';
  return {
    id: `mock-ct-${i + 1}`,
    name: { given, middle: null, family, suffix: null, display: `${given} ${family}` },
    email: `${slug(given.split(' ')[0]!)}.${slug(family)}${i}@${slug(company)}.ph`,
    phone: `+639${String(170000000 + i * 104729).slice(0, 9)}`,
    jobTitle: TITLES[i % TITLES.length]!,
    companyId: i % 11 === 10 ? null : `mock-co-${companyAt + 1}`,
    owner: MOCK_OWNERS[(i * 3 + Math.floor(i / 7)) % MOCK_OWNERS.length]!,
    lifecycle: LIFECYCLES[(i * 5 + Math.floor(i / 9)) % LIFECYCLES.length]!,
    source: SOURCES[i % SOURCES.length]!,
    birthDate: `19${70 + (i % 30)}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
    gender,
    city,
    province,
    country: 'PH',
    tags: i % 4 === 0 ? ['decision-maker'] : [],
    masked: false,
    lastActivityAt: i % 9 === 8 ? null : at(i % 45, i * 17),
    archived: false,
    version: 1,
    createdAt: at(90 + (i % 30)),
    updatedAt: at(i % 45),
  };
});

export const companyTitle = (id: string | null) => {
  const n = id ? Number(/^mock-co-(\d+)$/.exec(id)?.[1]) : NaN;
  return Number.isInteger(n) ? (COMPANIES[n - 1] ?? null) : null;
};
