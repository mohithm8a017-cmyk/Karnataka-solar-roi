/** Display formatting only. All financial values arrive from the backend already computed. */

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const inrCompact = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});
const num0 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const num1 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 });
const num2 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export const formatINR = (v: number): string => inr.format(v);
export const formatINRCompact = (v: number): string => inrCompact.format(v);
export const formatInt = (v: number): string => num0.format(Math.round(v));
export const formatNumber1 = (v: number): string => num1.format(v);
export const formatNumber2 = (v: number): string => num2.format(v);
export const formatKwp = (v: number): string => `${num2.format(v)} kWp`;
export const formatKwh = (v: number): string => `${num0.format(Math.round(v))} kWh`;
export const formatPercent1 = (fraction: number): string => `${num1.format(fraction * 100)}%`;
export const formatTonnes = (kg: number): string => `${num2.format(kg / 1000)} t`;
export const formatKg = (kg: number): string => `${num0.format(Math.round(kg))} kg`;

export function formatDate(iso: string | null | undefined, withTime = false): string {
  if (!iso) return "—";
  // Backend returns naive UTC datetimes without a zone suffix.
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(iso);
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) || hasZone ? iso : `${iso}Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", hour12: true } : {}),
    timeZone: withTime ? undefined : "UTC",
  }).format(date);
}

export const sqmToSqft = (sqm: number): number => sqm * 10.7639;
