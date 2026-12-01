import { Info, TriangleAlert, OctagonAlert } from "lucide-react";
import type { ReactNode } from "react";

export function Notice({
  tone = "warn",
  children,
  role,
}: {
  tone?: "warn" | "info" | "danger";
  children: ReactNode;
  role?: "alert" | "status";
}) {
  const Icon = tone === "info" ? Info : tone === "danger" ? OctagonAlert : TriangleAlert;
  return (
    <div className="gd-notice" data-tone={tone} role={role}>
      <Icon aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
