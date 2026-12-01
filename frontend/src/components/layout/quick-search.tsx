"use client";

import { ArrowRight, ChevronRight, MapPin, Search, ScrollText, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { GlassModal } from "@/components/ui/glass-modal";
import { api, type District } from "@/lib/api";
import { matchDistricts } from "@/lib/districts";
import { NAV } from "@/lib/nav";

interface Entry {
  key: string;
  href: string;
  title: string;
  hint: string;
  icon: typeof Search;
  haystack: string;
}

const EXTRA_PAGES: Entry[] = [
  { key: "privacy", href: "/privacy", title: "Privacy notice", hint: "How installer-lead data and consent are handled", icon: ShieldCheck, haystack: "privacy dpdp consent data lead" },
  { key: "disclaimer", href: "/disclaimer", title: "Disclaimer", hint: "Estimates only, not financial advice", icon: ScrollText, haystack: "disclaimer financial advice legal" },
];

/** Quick-navigation dialog (reference "ask" pattern): jump to a page or a district guide. */
export function QuickSearch({ close }: { close: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [districts, setDistricts] = useState<District[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    api.districts(ctrl.signal).then(setDistricts).catch((e) => {
      if (!(e instanceof DOMException)) setFailed(true);
    });
    return () => ctrl.abort();
  }, []);

  const pages: Entry[] = useMemo(
    () => [
      ...NAV.map((n) => ({ key: n.href, href: n.href, title: n.label, hint: n.description, icon: n.icon, haystack: `${n.label} ${n.description}`.toLowerCase() })),
      ...EXTRA_PAGES,
    ],
    [],
  );
  const q = query.trim().toLowerCase();
  const pageResults = pages.filter((p) => q.split(/\s+/).every((t) => p.haystack.includes(t)));
  const districtResults = (q ? matchDistricts(districts, q) : []).slice(0, 8);

  const go = (href: string) => {
    close();
    router.push(href);
  };
  const first = pageResults[0]?.href ?? (districtResults[0] ? `/solar/karnataka/${districtResults[0].district_id}` : null);

  return (
    <GlassModal title="Quick navigation" description="Find a page or a Karnataka district guide." close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (first) go(first);
        }}
      >
        <label className="gd-search gd-command-input">
          <Search aria-hidden="true" />
          <input type="search" aria-label="Search pages and districts" placeholder="Try “calculator”, “Bangalore”, “Mysore”…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </form>
      <div className="gd-quick-list">
        <p className="gd-quick-group">Pages</p>
        {pageResults.map(({ key, href, title, hint, icon: Icon }) => (
          <button key={key} type="button" onClick={() => go(href)}>
            <Icon aria-hidden="true" />
            <div><strong>{title}</strong><small>{hint}</small></div>
            <ChevronRight aria-hidden="true" />
          </button>
        ))}
        {q && (
          <>
            <p className="gd-quick-group">Districts</p>
            {districtResults.map((d) => (
              <button key={d.district_id} type="button" onClick={() => go(`/solar/karnataka/${d.district_id}`)}>
                <MapPin aria-hidden="true" />
                <div><strong>{d.district_name}</strong><small>{d.discom} · {d.climate_zone} · {d.annual_yield_kwh_kwp} kWh/kWp/yr</small></div>
                <ArrowRight aria-hidden="true" />
              </button>
            ))}
            {districtResults.length === 0 && (
              <p className="gd-empty" role="status">{failed ? "District list unavailable while the calculation service is offline." : "No matching districts."}</p>
            )}
          </>
        )}
        {pageResults.length === 0 && !q && <p className="gd-empty">No matching pages.</p>}
      </div>
    </GlassModal>
  );
}
