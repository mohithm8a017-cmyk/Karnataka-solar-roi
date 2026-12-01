"use client";

import { Activity, CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

type State = "checking" | "up" | "down";

export function BackendStatus() {
  const [state, setState] = useState<State>("checking");
  const [open, setOpen] = useState(false);
  const [lastChecked, setLastChecked] = useState<string>("");
  const containerRef = useRef<HTMLDivElement>(null);

  const check = useCallback(() => {
    const ctrl = new AbortController();
    setState("checking");
    const timer = setTimeout(() => ctrl.abort(), 6000);
    api
      .health(ctrl.signal)
      .then(() => setState("up"))
      .catch(() => setState("down"))
      .finally(() => {
        clearTimeout(timer);
        setLastChecked(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      });
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, []);

  useEffect(() => check(), [check]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  const text =
    state === "up"
      ? "Calculation service online"
      : state === "down"
      ? "Calculation service unreachable"
      : "Checking calculation service…";

  return (
    <div ref={containerRef} style={{ position: "relative", display: "inline-flex" }}>
      <button
        type="button"
        className="gd-icon-button gd-status-dot"
        data-state={state}
        title={text}
        aria-label={text}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Activity aria-hidden="true" />
        <i aria-hidden="true" />
        <span className="gd-sr" role="status">{text}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Calculation service status"
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 10px)",
            width: "270px",
            padding: "14px",
            borderRadius: "16px",
            background: "var(--surface-elevated, #ffffff)",
            color: "var(--ink, #0f172a)",
            border: "1px solid rgba(15, 23, 42, 0.12)",
            boxShadow: "0 14px 34px rgba(15, 23, 42, 0.16)",
            zIndex: 60,
            fontSize: "12.5px",
            lineHeight: 1.45,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, marginBottom: "6px" }}>
            {state === "up" ? (
              <CheckCircle2 size={16} color="#15803d" />
            ) : (
              <XCircle size={16} color="#b91c1c" />
            )}
            <span>{text}</span>
          </div>
          <p style={{ opacity: 0.78, margin: "0 0 8px 0" }}>
            Dataset: 31 Karnataka districts · PVGIS-ERA5 · KERC FY2026–27
          </p>
          {lastChecked && (
            <p style={{ opacity: 0.65, fontSize: "11px", margin: "0 0 10px 0" }}>
              Last checked: {lastChecked}
            </p>
          )}
          <button
            type="button"
            onClick={check}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 10px",
              borderRadius: "8px",
              border: "1px solid rgba(15, 23, 42, 0.16)",
              background: "transparent",
              fontWeight: 600,
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            <RefreshCw size={13} /> Re-check API
          </button>
        </div>
      )}
    </div>
  );
}