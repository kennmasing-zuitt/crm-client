// Every GraphQL call of the contacts module lives here (eslint: no HTTP elsewhere).
import type { ContactFieldsFragment } from '@/generated/gql/graphql';
import type { ContactFilter, ContactInput, ContactSort } from '@/generated/schema';
import { gql } from '@/lib/http/client';

import { ArchiveContactDoc, CreateContactDoc, UpdateContactDoc } from './documents/mutations.api';
import { ContactCountDoc, ContactDoc, ContactsDoc } from './documents/queries.api';

export type Contact = ContactFieldsFragment;

/** A list query: the filter and the order (NAME_ASC, or LAST_ACTIVITY_DESC for Recently active). */
export interface ContactQuery {
  filter: ContactFilter;
  sort: ContactSort;
}
export interface ContactsArgs {
  filter: ContactQuery;
  cursor: string | null;
  first: number;
}

/** One page of contacts inside the caller's scope, in the query's order. */
export const fetchContacts = ({ filter, cursor, first }: ContactsArgs) =>
  gql(ContactsDoc, { ...filter, cursor, first }).then((d) => d.contacts);

/** How many contacts match, without the rows (saved-view tab counts). */
export const countContacts = (filter: ContactFilter) =>
  gql(ContactCountDoc, { filter }).then((d) => d.contacts.total);

/** NOT_FOUND when missing or outside the caller's scope. */
export const fetchContact = (id: string) => gql(ContactDoc, { id }).then((d) => d.contact);

export const createContact = (input: ContactInput) =>
  gql(CreateContactDoc, { input }).then((d) => d.createContact);

/** Replaces every field; VERSION_CONFLICT when `expectedVersion` is stale. */
export const updateContact = (id: string, expectedVersion: number, input: ContactInput) =>
  gql(UpdateContactDoc, { id, expectedVersion, input }).then((d) => d.updateContact);

export const archiveContact = (id: string, expectedVersion: number) =>
  gql(ArchiveContactDoc, { id, expectedVersion }).then((d) => d.archiveContact);
