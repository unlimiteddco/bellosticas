/**
 * Booking quarter label, auto-derived from today's date so the "Booking · Q2
 * 2026" tags never need manual updates. Returns e.g. "Q2 2026".
 *
 * Used via next-intl's ICU interpolation: messages hold "Booking · {q}" and the
 * consuming component passes `{ q: bookingQuarter() }`.
 */
export function bookingQuarter(date: Date = new Date()): string {
  const quarter = Math.floor(date.getMonth() / 3) + 1; // Jan-Mar→1 … Oct-Dec→4
  return `Q${quarter} ${date.getFullYear()}`;
}

// A partir del día 21 se anuncia el mes siguiente, también al cambiar de año.
function inicio(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + (date.getDate() > 20 ? 1 : 0), 1);
}

const HUECOS_POR_MES: Record<string, number> = {
  "2026-12": 1,
  "2027-01": 2,
};

export function huecosLibres(date: Date = new Date()): number {
  const d = inicio(date);
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  return HUECOS_POR_MES[d.getFullYear() + "-" + mes] ?? 3;
}

export function mesDeInicio(locale: string, date: Date = new Date()): string {
  return new Intl.DateTimeFormat(locale, { month: "long" }).format(inicio(date));
}
