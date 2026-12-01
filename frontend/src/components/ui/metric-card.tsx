import type { ReactNode } from "react";

/** Reference KPI card: label + icon, big figure, supporting description, optional contextual badge. */
export function MetricCard({
  label,
  icon,
  value,
  caption,
  badge,
  tone,
  children,
  solid = false,
}: {
  label: string;
  icon: ReactNode;
  value: ReactNode;
  caption?: ReactNode;
  badge?: ReactNode;
  tone?: "teal" | "attention";
  children?: ReactNode;
  solid?: boolean;
}) {
  return (
    <article className="gd-metric" data-tone={tone} data-gd-enter data-solid={solid || undefined}>
      <div className="gd-metric-head">
        <span>{label}</span>
        <span className="gd-metric-icon" aria-hidden="true">
          {icon}
        </span>
      </div>
      <strong className="gd-metric-value">{value}</strong>
      {(caption || badge) && (
        <div className="gd-metric-caption">
          {badge}
          {caption && <span>{caption}</span>}
        </div>
      )}
      {children}
    </article>
  );
}
