import type { CompanySize, Industry } from '@/generated/schema';

export const INDUSTRY_LABEL: Record<Industry, string> = {
  AGRICULTURE: 'Agriculture',
  BPO: 'BPO',
  CONSTRUCTION: 'Construction',
  EDUCATION: 'Education',
  FINANCE: 'Finance',
  FOOD_BEVERAGE: 'Food and beverage',
  HEALTHCARE: 'Healthcare',
  LOGISTICS: 'Logistics',
  MANUFACTURING: 'Manufacturing',
  REAL_ESTATE: 'Real estate',
  RETAIL: 'Retail',
  TECHNOLOGY: 'Technology',
};

/** Employee head-count bands. */
export const SIZE_LABEL: Record<CompanySize, string> = {
  S_1_10: '1–10',
  S_11_50: '11–50',
  S_51_200: '51–200',
  S_201_1000: '201–1,000',
  S_1000_PLUS: '1,000+',
};

const keys = <K extends string>(labels: Record<K, string>) => Object.keys(labels) as K[];
export const INDUSTRIES = keys(INDUSTRY_LABEL);
export const SIZES = keys(SIZE_LABEL);
export const INDUSTRY_OPTIONS = INDUSTRIES.map((value) => ({
  value,
  label: INDUSTRY_LABEL[value],
}));
export const SIZE_OPTIONS = SIZES.map((value) => ({ value, label: SIZE_LABEL[value] }));

export const isIndustry = (v: unknown): v is Industry =>
  typeof v === 'string' && (INDUSTRIES as string[]).includes(v);
export const isSize = (v: unknown): v is CompanySize =>
  typeof v === 'string' && (SIZES as string[]).includes(v);
