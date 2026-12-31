import type { DealStage } from '@/generated/gql/graphql';

// Where a dragged card would land, from the column and card boxes on screen (pure, so it is unit
// tested without a browser): the column under the pointer's x, then before the first other card
// whose middle is below the pointer (null = the end of the column).
export interface DropTarget {
  stage: DealStage;
  before: string | null;
}
export interface ColumnBox {
  stage: DealStage;
  left: number;
  right: number;
  cards: { id: string; top: number; bottom: number }[];
}

export function pickTarget(
  boxes: readonly ColumnBox[],
  x: number,
  y: number,
  dragged: string,
): DropTarget | null {
  const col = boxes.find((b) => x >= b.left && x <= b.right);
  if (!col) return null;
  const next = col.cards.find((c) => c.id !== dragged && (c.top + c.bottom) / 2 > y);
  return { stage: col.stage, before: next?.id ?? null };
}

/** Reads the boxes of every `[data-drop-stage]` column and its `[data-deal-id]` cards. */
export function readBoxes(root: ParentNode): ColumnBox[] {
  return Array.from(root.querySelectorAll<HTMLElement>('[data-drop-stage]')).map((el) => {
    const box = el.getBoundingClientRect();
    const cards = Array.from(el.querySelectorAll<HTMLElement>('[data-deal-id]')).map((card) => {
      const r = card.getBoundingClientRect();
      return { id: card.dataset.dealId ?? '', top: r.top, bottom: r.bottom };
    });
    return { stage: el.dataset.dropStage as DealStage, left: box.left, right: box.right, cards };
  });
}
