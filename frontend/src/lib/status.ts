/**
 * Maps a backend verification-status string to a display tone.
 * Rule: only statuses that begin with VERIFIED or CONFIRMED (and carry no qualifier) look verified.
 * Pending, unverified, assumed or partial items must never look officially verified.
 */
export type StatusTone = "verified" | "partial" | "unverified" | "assumption" | "neutral";

export function statusTone(status: string | null | undefined): StatusTone {
  if (!status) return "unverified";
  const s = status.toUpperCase();
  if (s.includes("UNVERIFIED") || s.includes("PENDING") || s.includes("PLACEHOLDER") || s.includes("NOT_VERIFIED")) {
    return "unverified";
  }
  if (/^(VERIFIED|CONFIRMED)/.test(s)) {
    return /ONLY|PARTLY|PARTIAL|CHECK|UNCONFIRMED/.test(s) ? "partial" : "verified";
  }
  if (/PARTLY|PARTIAL/.test(s)) return "partial";
  if (/ASSUMPTION|INFERRED|CONSISTENT|UNCONFIRMED/.test(s)) return "assumption";
  return "neutral";
}

export const statusLabel = (status: string | null | undefined): string =>
  status ? status.replace(/_/g, " ") : "No status provided";

/** Only well-formed http(s) URLs are ever rendered as links. */
export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}
