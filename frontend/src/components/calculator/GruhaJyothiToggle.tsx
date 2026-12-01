"use client";

import { Notice } from "@/components/ui/notice";

export const GRUHA_JYOTHI_WARNING =
  "Gruha Jyothi interaction with rooftop solar net metering is based on an unverified working assumption. Your actual electricity bill savings may differ.";

export function GruhaJyothiToggle({ checked, onChange, id }: { checked: boolean; onChange: (v: boolean) => void; id: string }) {
  return (
    <div className="gd-switch-row">
      <div>
        <strong id={`${id}-label`}>Enrolled in Gruha Jyothi</strong>
        <small id={`${id}-desc`}>
          Eligible households may receive up to 200 free units a month, so a rupee bill can look near zero even at 95–190 units of use.
        </small>
      </div>
      <button
        type="button"
        role="switch"
        id={id}
        className="gd-switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-desc`}
        onClick={() => onChange(!checked)}
      >
        <span className="gd-sr">{checked ? "On" : "Off"}</span>
      </button>
    </div>
  );
}

export function GruhaJyothiNotice() {
  return (
    <Notice tone="warn" role="status">
      <strong>Why units, not rupees: </strong>
      with Gruha Jyothi your bill hides real consumption, so we ask for monthly units and your FY 2022–23 average (your entitlement is that average +10%, minimum 50 units).{" "}
      <span className="gd-notice-strong">{GRUHA_JYOTHI_WARNING}</span>
    </Notice>
  );
}
