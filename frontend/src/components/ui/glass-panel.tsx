import type { ReactNode } from "react";

export function GlassPanel({
  title,
  subtitle,
  action,
  className = "",
  solid = false,
  id,
  headingLevel = 2,
  children,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  className?: string;
  /** More opaque surface for important financial data. */
  solid?: boolean;
  id?: string;
  headingLevel?: 2 | 3;
  children: ReactNode;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <section className={`gd-panel ${className}`} id={id} data-gd-enter data-solid={solid || undefined}>
      {(title || action) && (
        <header className="gd-panel-head">
          <div>
            {title && <H>{title}</H>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
