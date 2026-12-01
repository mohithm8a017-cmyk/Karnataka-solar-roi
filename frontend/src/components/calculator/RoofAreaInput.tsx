import { formatNumber1, sqmToSqft } from "@/lib/format";

/** Live sq. m → sq. ft helper. Roof-area rule of thumb: 10 sq. m ≈ 108 sq. ft per 1 kWp (informational only). */
export function RoofHelper({ sqm }: { sqm: number | null }) {
  const ok = sqm !== null && Number.isFinite(sqm) && sqm > 0;
  return (
    <p className="gd-roof-helper" aria-live="polite">
      <span>≈ <b className="gd-num">{ok ? formatNumber1(sqmToSqft(sqm)) : "—"}</b> sq. ft</span>
      <span>Rule of thumb: 10 sq. m ≈ 108 sq. ft per 1 kWp</span>
      {ok && (
        <span>
          Roof could physically fit about <b className="gd-num">{formatNumber1(sqm / 10)} kWp</b> — not your recommended size; the calculation also checks consumption, load and the 10 kWp residential cap.
        </span>
      )}
    </p>
  );
}
