import { formatINR, formatINRCompact, formatInt, formatNumber1, formatNumber2, formatPercent1 } from "@/lib/format";

export type CountFormat = "number" | "inr" | "compact" | "decimal1" | "decimal2" | "percent1";

export const formatCount: Record<CountFormat, (v: number) => string> = {
  number: formatInt,
  inr: formatINR,
  compact: formatINRCompact,
  decimal1: formatNumber1,
  decimal2: formatNumber2,
  percent1: (v) => formatPercent1(v),
};

/**
 * Animated numeric readout. The visual span is animated by GSAP (see useEntrance);
 * the screen-reader span always carries the final value.
 */
export function Counter({ value, format = "number", suffix }: { value: number; format?: CountFormat; suffix?: string }) {
  const text = formatCount[format](value);
  return (
    <>
      <span data-gd-count={value} data-format={format} aria-hidden="true">
        {text}
      </span>
      {suffix && <span aria-hidden="true">{suffix}</span>}
      <span className="gd-sr">
        {text}
        {suffix}
      </span>
    </>
  );
}
