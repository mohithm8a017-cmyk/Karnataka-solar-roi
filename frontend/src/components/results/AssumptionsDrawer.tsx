"use client";

import { ExternalLink } from "lucide-react";
import { GlassModal } from "@/components/ui/glass-modal";
import { StatusBadge } from "@/components/ui/status-badge";
import type { SourceSnapshot } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { safeHttpUrl } from "@/lib/status";

export function AssumptionsDrawer({ sources, close }: { sources: SourceSnapshot[]; close: () => void }) {
  return (
    <GlassModal
      title="Assumptions & source verification"
      description="Exactly as recorded with this calculation. Items that are pending or unverified are labelled as such."
      size="drawer"
      close={close}
    >
      <div>
        {sources.length === 0 && <p className="gd-empty">No source records were stored with this calculation.</p>}
        {sources.map((s, i) => {
          const url = safeHttpUrl(s.source_url);
          return (
            <article className="gd-source" key={`${s.label}-${i}`}>
              <h3>{s.label}</h3>
              <p>{s.value}</p>
              <div className="gd-source-meta">
                <StatusBadge status={s.status} />
                <span>Last verified: {formatDate(s.last_verified)}</span>
              </div>
              {url ? (
                <a className="gd-link" href={url} target="_blank" rel="noopener noreferrer">
                  Source<ExternalLink aria-hidden="true" /><span className="gd-sr"> (opens in a new tab)</span>
                </a>
              ) : (
                <span className="gd-hint">No source link provided.</span>
              )}
            </article>
          );
        })}
      </div>
    </GlassModal>
  );
}
