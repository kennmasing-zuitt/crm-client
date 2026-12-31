// Figures as shown on the insights pages. Money arrives as integer centavos and is written with
// integer math, so a displayed figure is exactly the server's (no float rounding).
const GROUPED = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 0 });
const ONE_DECIMAL = new Intl.NumberFormat('en-PH', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** 1234567 centavos -> '₱12,345.67'. */
export function pesos(centavos: number): string {
  const sign = centavos < 0 ? '−' : '';
  const abs = Math.abs(Math.trunc(centavos));
  const cents = String(abs % 100).padStart(2, '0');
  return `${sign}₱${GROUPED.format(Math.floor(abs / 100))}.${cents}`;
}

/** 1234567 centavos -> '₱12,346' (whole pesos, for the heading facts). */
export function pesosWhole(centavos: number): string {
  const sign = centavos < 0 ? '−' : '';
  return `${sign}₱${GROUPED.format(Math.round(Math.abs(centavos) / 100))}`;
}

/** 1284 -> '1,284'. */
export const count = (n: number): string => GROUPED.format(n);

/** 93.75 -> '93.8%'. */
export const percent = (n: number): string => `${ONE_DECIMAL.format(n)}%`;

/** 4.25 -> '4.3'. */
export const oneDecimal = (n: number): string => ONE_DECIMAL.format(n);

/** (current - previous) / previous × 100 to one decimal; null when there is no previous value. */
export function changePct(current: number, previous: number | null | undefined): number | null {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}
