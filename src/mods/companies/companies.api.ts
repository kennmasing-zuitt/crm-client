// Every GraphQL call of the companies module lives here (eslint: no HTTP elsewhere).
import type { CompanyFieldsFragment } from '@/generated/gql/graphql';
import type { CompanyFilter, CompanyInput, CompanySort } from '@/generated/schema';
import { gql } from '@/lib/http/client';

import { ArchiveCompanyDoc, CreateCompanyDoc, UpdateCompanyDoc } from './documents/mutations.api';
import { CompaniesDoc, CompanyCountDoc, CompanyDoc } from './documents/queries.api';

export type Company = CompanyFieldsFragment;

/** A list query: the filter and the order (NAME_ASC, or LAST_ACTIVITY_DESC for Recently active). */
export interface CompanyQuery {
  filter: CompanyFilter;
  sort: CompanySort;
}
export interface CompaniesArgs {
  filter: CompanyQuery;
  cursor: string | null;
  first: number;
}

/** One page of companies inside the caller's scope, in the query's order. */
export const fetchCompanies = ({ filter, cursor, first }: CompaniesArgs) =>
  gql(CompaniesDoc, { ...filter, cursor, first }).then((d) => d.companies);

/** How many companies match, without the rows (saved-view tab counts). */
export const countCompanies = (filter: CompanyFilter) =>
  gql(CompanyCountDoc, { filter }).then((d) => d.companies.total);

/** NOT_FOUND when missing or outside the caller's scope. */
export const fetchCompany = (id: string) => gql(CompanyDoc, { id }).then((d) => d.company);

export const createCompany = (input: CompanyInput) =>
  gql(CreateCompanyDoc, { input }).then((d) => d.createCompany);

/** Replaces every field; VERSION_CONFLICT when `expectedVersion` is stale. */
export const updateCompany = (id: string, expectedVersion: number, input: CompanyInput) =>
  gql(UpdateCompanyDoc, { id, expectedVersion, input }).then((d) => d.updateCompany);

export const archiveCompany = (id: string, expectedVersion: number) =>
  gql(ArchiveCompanyDoc, { id, expectedVersion }).then((d) => d.archiveCompany);
