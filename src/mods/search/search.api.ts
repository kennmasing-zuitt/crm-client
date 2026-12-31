import type { RecordHit } from '@/components/crm/keys';
import { graphql } from '@/generated/gql';
import type { RecordType } from '@/generated/schema';
import { gql } from '@/lib/http/client';

const SearchDoc = graphql(`
  query Search($q: String!, $types: [RecordType!], $first: Int) {
    search(q: $q, types: $types, first: $first) {
      type
      id
      title
      subtitle
    }
  }
`);

/** Hits across the record types the caller may read; the server applies each type's scope. */
export async function searchRecords(q: string, types: readonly RecordType[]): Promise<RecordHit[]> {
  const data = await gql(SearchDoc, { q, types: types.length ? [...types] : null, first: 8 });
  return data.search.map((hit) => ({
    type: hit.type,
    id: hit.id,
    title: hit.title,
    meta: hit.subtitle,
  }));
}
