"use client";

import { CircleCheck, Loader2, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { api, ApiError, isAbortError, type District } from "@/lib/api";
import { PINCODE_RE } from "@/lib/validation";

export type PincodeState =
  | { kind: "idle" }
  | { kind: "partial" }
  | { kind: "malformed" }
  | { kind: "loading" }
  | { kind: "found"; district: District }
  | { kind: "notfound"; message: string }
  | { kind: "error"; message: string };

/** Validates and debounce-looks-up a pincode. A syntactically valid pincode is only trusted once the API confirms it. */
export function usePincodeLookup(pincode: string, enabled: boolean): PincodeState {
  const [state, setState] = useState<PincodeState>({ kind: "idle" });

  useEffect(() => {
    if (!enabled) return;
    if (pincode.length === 0) return setState({ kind: "idle" });
    if (pincode.length < 6) return setState({ kind: "partial" });
    if (!PINCODE_RE.test(pincode)) return setState({ kind: "malformed" });
    const ctrl = new AbortController();
    setState({ kind: "loading" });
    const timer = setTimeout(() => {
      api
        .pincode(pincode, ctrl.signal)
        .then((district) => setState({ kind: "found", district }))
        .catch((e) => {
          if (isAbortError(e)) return;
          if (e instanceof ApiError && e.status === 404) {
            setState({ kind: "notfound", message: e.messages[0] ?? "Pincode not found in the Karnataka dataset." });
          } else if (e instanceof ApiError && e.status === 0) {
            setState({ kind: "error", message: e.messages[0] });
          } else {
            setState({ kind: "error", message: "Could not verify this pincode right now." });
          }
        });
    }, 350);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [pincode, enabled]);

  return state;
}

export function PincodeStatus({ state, id }: { state: PincodeState; id: string }) {
  let node: React.ReactNode = null;
  if (state.kind === "partial") node = <p className="gd-hint">Enter all 6 digits of your Karnataka pincode.</p>;
  if (state.kind === "malformed")
    node = (
      <p className="gd-field-status" data-state="bad"><TriangleAlert aria-hidden="true" />Karnataka pincodes are 6 digits starting with 56–59.</p>
    );
  if (state.kind === "loading")
    node = (
      <p className="gd-field-status" data-state="busy"><Loader2 aria-hidden="true" className="gd-spin" />Looking up pincode…</p>
    );
  if (state.kind === "notfound")
    node = (
      <p className="gd-field-status" data-state="warn"><TriangleAlert aria-hidden="true" />{state.message} Check the digits or choose your district instead.</p>
    );
  if (state.kind === "error")
    node = <p className="gd-field-status" data-state="bad"><TriangleAlert aria-hidden="true" />{state.message}</p>;
  if (state.kind === "found") {
    const d = state.district;
    node = (
      <div className="gd-field-status" data-state="ok">
        <CircleCheck aria-hidden="true" />
        <span>
          Matched <b>{d.district_name}</b> · {d.discom} · {d.climate_zone} · <b>{d.annual_yield_kwh_kwp} kWh/kWp/yr</b> solar yield
        </span>
      </div>
    );
  }
  return <div id={id} role="status" aria-live="polite">{node}</div>;
}
