// Every GraphQL call of the contacts module lives here (eslint: no HTTP elsewhere).
import type { ContactFieldsFragment } from '@/generated/gql/graphql';
import type { ContactFilter, ContactInput } from '@/generated/schema';
import { gql } from '@/lib/http/client';

import { ArchiveContactDoc, CreateContactDoc, UpdateContactDoc } from './documents/mutations.api';
import { ContactCountDoc, ContactDoc, ContactsDoc } from './documents/queries.api';

export type Contact = ContactFieldsFragment;

export interface ContactsArgs {
  filter: ContactFilter;
  cursor: string | null;
  first: number;
}

/** One page of contacts inside the caller's scope (family then given name). */
export const fetchContacts = (args: ContactsArgs) => gql(ContactsDoc, args).then((d) => d.contacts);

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
