import type { TimelineItem } from '@/components/crm/timeline';
import { graphql } from '@/generated/gql';
import type { RecordType } from '@/generated/schema';
import { gql } from '@/lib/http/client';

const TimelineDoc = graphql(`
  query Timeline($ref: RecordRefInput!, $cursor: String, $first: Int) {
    timeline(ref: $ref, cursor: $cursor, first: $first) {
      items {
        id
        at
        kind
        actorName
        summary
      }
      nextCursor
    }
  }
`);

export interface TimelineArgs {
  type: RecordType;
  id: string;
  cursor: string | null;
}
export interface TimelineChunk {
  items: TimelineItem[];
  nextCursor: string | null;
}

/** One page of a record's timeline, newest first (30 entries). */
export async function fetchTimeline({ type, id, cursor }: TimelineArgs): Promise<TimelineChunk> {
  const data = await gql(TimelineDoc, { ref: { type, id }, cursor, first: 30 });
  return { items: data.timeline.items, nextCursor: data.timeline.nextCursor ?? null };
}
