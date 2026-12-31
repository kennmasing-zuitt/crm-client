/** One 36 px palette row. */
export interface PaletteRow {
  id: string;
  label: string;
  meta?: string | null;
}
/** Rows under one group label ("Contacts", "Go to"). */
export interface PaletteGroup {
  label: string;
  rows: PaletteRow[];
}
/** A nav destination the palette lists under "Go to". */
export interface PaletteDestination {
  to: string;
  label: string;
  /** The nav block it sits in ("Marketing"), shown as the row's meta. */
  section?: string | null;
}

/** Items grouped under their label, groups in first-seen order (records by type). */
export function groupRows<T>(
  items: readonly T[],
  groupOf: (item: T) => string,
  rowOf: (item: T) => PaletteRow,
): PaletteGroup[] {
  const out: PaletteGroup[] = [];
  for (const item of items) {
    const label = groupOf(item);
    let group = out.find((g) => g.label === label);
    if (!group) out.push((group = { label, rows: [] }));
    group.rows.push(rowOf(item));
  }
  return out;
}

/** "Go to" rows: every destination for an empty query, else those whose label holds it. */
export function goToRows(destinations: readonly PaletteDestination[], query: string): PaletteRow[] {
  const q = query.trim().toLowerCase();
  return destinations
    .filter((d) => !q || d.label.toLowerCase().includes(q))
    .map((d) => ({ id: `go:${d.to}`, label: d.label, meta: d.section ?? null }));
}

/** Every row top to bottom, for ↑/↓ and the active row. */
export function flatRows(groups: readonly PaletteGroup[]): PaletteRow[] {
  return groups.flatMap((g) => g.rows);
}
