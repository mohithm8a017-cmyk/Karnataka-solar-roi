import { CircleCheck, CircleHelp, ShieldAlert, TriangleAlert } from "lucide-react";
import { statusLabel, statusTone } from "@/lib/status";

/** Verification badge. Only genuinely verified/confirmed statuses get the teal "verified" look. */
export function StatusBadge({ status }: { status: string | null | undefined }) {
  const tone = statusTone(status);
  const Icon = tone === "verified" ? CircleCheck : tone === "unverified" ? ShieldAlert : tone === "neutral" ? CircleHelp : TriangleAlert;
  return (
    <span className="gd-status" data-state={tone} title={status ?? "No status provided"}>
      <Icon aria-hidden="true" />
      <span className="gd-sr">{tone === "verified" ? "Verified: " : tone === "unverified" ? "Unverified or pending: " : "Not fully verified: "}</span>
      {statusLabel(status)}
    </span>
  );
}
