// Display helpers shared with contacts (through public.ts).

/**
 * E.164 for reading: PH mobiles "+63 917 555 0142", Metro Manila landlines "+63 2 8123 4567",
 * other PH area codes "+63 49 545 1820". Masked or foreign numbers are shown as returned.
 */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  const ph = /^\+63(\d+)$/.exec(phone);
  if (!ph) return phone;
  const n = ph[1]!;
  if (/^9\d{9}$/.test(n)) return `+63 ${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`;
  if (/^2\d{8}$/.test(n)) return `+63 2 ${n.slice(1, 5)} ${n.slice(5)}`;
  if (/^\d{9}$/.test(n)) return `+63 ${n.slice(0, 2)} ${n.slice(2, 5)} ${n.slice(5)}`;
  return phone;
}

/** "Calamba, Laguna"; either part alone; empty when neither. */
export const placeOf = (city?: string | null, province?: string | null) =>
  [city, province].filter((part) => part?.trim()).join(', ');
