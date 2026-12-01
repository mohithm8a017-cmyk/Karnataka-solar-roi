"use client";

import { ChevronDown, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { District } from "@/lib/api";
import { matchDistricts } from "@/lib/districts";

/** Searchable district combobox (WAI-ARIA 1.2 pattern). Supports aliases such as "Bangalore" and "Mysore". */
export function DistrictSelector({
  districts,
  value,
  onChange,
  id,
  invalid,
  describedBy,
}: {
  districts: District[];
  value: string;
  onChange: (districtId: string) => void;
  id: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const current = districts.find((d) => d.district_id === value);
  const results = useMemo(() => matchDistricts(districts, query), [districts, query]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  useEffect(() => setCursor(0), [query]);

  const choose = (d: District) => {
    onChange(d.district_id);
    setOpen(false);
    setQuery("");
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setCursor((c) => Math.min(c + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      if (results[cursor]) choose(results[cursor]);
    } else if (e.key === "Escape" && open) {
      e.stopPropagation();
      setOpen(false);
    }
  };

  const showText = open ? query : current ? current.district_name : "";
  return (
    <div className="gd-combo" ref={wrap}>
      <div className="gd-input-affix">
        <span aria-hidden="true"><Search size={16} /></span>
        <input
          id={id}
          className="gd-input"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          aria-activedescendant={open && results[cursor] ? `${listId}-${results[cursor].district_id}` : undefined}
          autoComplete="off"
          placeholder={districts.length ? "Search district — e.g. Bangalore, Mysore, Udupi" : "Districts unavailable"}
          disabled={districts.length === 0}
          value={showText}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={onKey}
        />
        <ChevronDown aria-hidden="true" size={16} style={{ position: "absolute", insetBlock: 0, insetInlineEnd: 14, marginBlock: "auto", pointerEvents: "none" }} />
      </div>
      {open && (
        <div className="gd-combo-list" role="listbox" id={listId} aria-label="Karnataka districts">
          {results.map((d, i) => (
            <button
              type="button"
              role="option"
              key={d.district_id}
              id={`${listId}-${d.district_id}`}
              aria-selected={i === cursor}
              data-current={d.district_id === value || undefined}
              className="gd-combo-option"
              tabIndex={-1}
              onMouseEnter={() => setCursor(i)}
              onClick={() => choose(d)}
            >
              <strong>{d.district_name}</strong>
              <span>{d.discom}</span>
              <span className="gd-combo-meta">{d.climate_zone} · {d.annual_yield_kwh_kwp} kWh/kWp/yr</span>
            </button>
          ))}
          {results.length === 0 && <p className="gd-combo-empty" role="status">No district matches “{query}”.</p>}
        </div>
      )}
    </div>
  );
}
