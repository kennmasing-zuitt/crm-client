/** One fact of a heading's facts line: "74 deals", "₱180,172,000 total", "Owner Andrea Reyes". */
export interface HeadingFact {
  /** Words before the value ("Owner"). */
  lead?: string;
  value: string | number;
  /** Words after the value ("deals", "total"). */
  label?: string;
}

const GROUPED = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 2 });
const FIGURE = /^[₱+\-\u2212]?\d[\d,]*(\.\d+)?%?$/;

/** A count, amount or percent: these, and only these, take tabular figures (DECISIONS 17, a2). */
export function isFigure(value: string | number): boolean {
  return typeof value === 'number' ? Number.isFinite(value) : FIGURE.test(value.trim());
}

/** The value as shown: numbers grouped ("1,284"), strings as given. */
export function showFact(value: string | number): string {
  return typeof value === 'number' ? GROUPED.format(value) : value;
}
