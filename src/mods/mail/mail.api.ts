// Every GraphQL document and call of the mail module lives here (eslint: no HTTP elsewhere).
import { graphql } from '@/generated/gql';
import type { OutboxMessageFieldsFragment } from '@/generated/gql/graphql';
import { gql } from '@/lib/http/client';

export type OutboxRow = OutboxMessageFieldsFragment;
export interface OutboxPage {
  items: OutboxRow[];
  nextCursor: string | null;
}

export const OutboxMessageFields = graphql(`
  fragment OutboxMessageFields on OutboxMessage {
    id
    to
    toContact {
      type
      id
      title
    }
    subject
    bodyText
    source {
      kind
      id
    }
    status
    createdAt
  }
`);

const OutboxDoc = graphql(`
  query Outbox($cursor: String, $first: Int) {
    outbox(cursor: $cursor, first: $first) {
      items {
        ...OutboxMessageFields
      }
      nextCursor
    }
  }
`);

/** The outbox, newest first, 50 a page. The stub adapter never sends: every message is HELD. */
export async function fetchOutbox(cursor: string | null): Promise<OutboxPage> {
  const data = await gql(OutboxDoc, { cursor, first: 50 });
  return { items: data.outbox.items, nextCursor: data.outbox.nextCursor ?? null };
}
