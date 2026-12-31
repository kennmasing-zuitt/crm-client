// Money is integer centavos end to end (contract Centavos). Board cards and column headers show
// whole pesos, tables and records two decimals (DESIGN.md typography rules).
const GROUP = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 0 });

function split(centavos: number): { sign: string; pesos: number; cents: number } {
  const n = Math.round(Number.isFinite(centavos) ? centavos : 0);
  const abs = Math.abs(n);
  return { sign: n < 0 ? '−' : '', pesos: Math.floor(abs / 100), cents: abs % 100 };
}

/** "₱1,240,000" (rounded half up to the peso). */
export function pesoWhole(centavos: number): string {
  const { sign, pesos, cents } = split(centavos);
  return `${sign}₱${GROUP.format(pesos + (cents >= 50 ? 1 : 0))}`;
}

/** "₱1,240,000.00" */
export function peso(centavos: number): string {
  const { sign, pesos, cents } = split(centavos);
  return `${sign}₱${GROUP.format(pesos)}.${String(cents).padStart(2, '0')}`;
}

/** Centavos as the amount field shows them: "1240000.5" -> "1240000.50"; whole -> no decimals. */
export function centavosToInput(centavos: number): string {
  const { pesos, cents } = split(centavos);
  return cents ? `${pesos}.${String(cents).padStart(2, '0')}` : String(pesos);
}

/**
 * A typed amount in pesos ("1,240,000", "₱ 50000.5") -> integer centavos, without floating
 * point. Null when it is not an amount (more than two decimals, letters, empty).
 */
export function parsePesos(text: string): number | null {
  const clean = text.replace(/[₱,\s]/g, '');
  const match = /^(\d{1,11})(?:\.(\d{1,2}))?$/.exec(clean);
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}
