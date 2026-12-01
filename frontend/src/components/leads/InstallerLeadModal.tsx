"use client";

import { CircleCheck, Loader2, TriangleAlert } from "lucide-react";
import { useId, useRef, useState } from "react";
import { GlassModal } from "@/components/ui/glass-modal";
import { Notice } from "@/components/ui/notice";
import { api, describeError } from "@/lib/api";
import { formatKwp } from "@/lib/format";
import { EMAIL_RE, PHONE_RE } from "@/lib/validation";
import Link from "next/link";

export const CONSENT_TEXT =
  "I consent to sharing the contact information I have provided for the purpose of receiving rooftop solar installation quotations. I understand that my information will be processed for this purpose.";

type Errors = Partial<Record<"name" | "phone" | "email" | "consent", string>>;

export function InstallerLeadModal({
  calculationId,
  districtId,
  districtName,
  recommendedKwp,
  close,
}: {
  calculationId: string;
  districtId: string;
  districtName: string;
  recommendedKwp: number;
  close: () => void;
}) {
  const uid = useId();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false); // never pre-selected
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const guard = useRef(false);

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (guard.current) return;
    const e: Errors = {};
    if (name.trim().length < 2) e.name = "Enter your full name (at least 2 characters).";
    if (!PHONE_RE.test(phone.trim())) e.phone = "Enter a valid Indian mobile number, e.g. 9876543210 or +91 9876543210.";
    if (email.trim() && !EMAIL_RE.test(email.trim())) e.email = "That email address doesn’t look right — or leave it blank.";
    if (!consent) e.consent = "Please tick the consent box to request quotations. Without consent we cannot accept your details.";
    setErrors(e);
    setSubmitError(null);
    if (Object.keys(e).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("dialog [aria-invalid='true']")?.focus());
      return;
    }
    guard.current = true;
    setPending(true);
    try {
      await api.createLead({
        calculation_id: calculationId,
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || null,
        district_id: districtId,
        recommended_kwp: recommendedKwp,
        dpdp_consent: true,
      });
      setDone(true);
    } catch (err) {
      setSubmitError(describeError(err, "Your request could not be submitted. Please try again."));
      guard.current = false;
    } finally {
      setPending(false);
    }
  };

  if (done) {
    return (
      <GlassModal title="Request received" close={close}>
        <Notice tone="info" role="status">
          <strong>Thank you, {name.trim().split(" ")[0]}.</strong> Your quotation request for a {formatKwp(recommendedKwp)} system in {districtName} has been recorded with your consent.
          We can’t promise a response time or a particular installer.
        </Notice>
        <p className="gd-hint">Want your details removed? See the <Link className="gd-link" href="/privacy">privacy notice</Link> for how to ask.</p>
        <button type="button" className="gd-primary gd-block" onClick={close}><CircleCheck aria-hidden="true" />Done</button>
      </GlassModal>
    );
  }

  const id = (n: string) => `${uid}-${n}`;
  return (
    <GlassModal
      title="Get installer quotes"
      description="Optional. Share your contact details only if you want installers to quote for this estimate."
      close={close}
    >
      <form className="gd-form" onSubmit={submit} noValidate aria-busy={pending}>
        <div className="gd-field">
          <label className="gd-label" htmlFor={id("name")}>Full name</label>
          <input id={id("name")} className="gd-input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name || undefined} />
          {errors.name && <p className="gd-error" role="alert"><TriangleAlert aria-hidden="true" />{errors.name}</p>}
        </div>
        <div className="gd-field">
          <label className="gd-label" htmlFor={id("phone")}>Indian mobile number</label>
          <input id={id("phone")} className="gd-input" type="tel" inputMode="tel" autoComplete="tel" placeholder="9876543210" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!errors.phone || undefined} />
          {errors.phone && <p className="gd-error" role="alert"><TriangleAlert aria-hidden="true" />{errors.phone}</p>}
        </div>
        <div className="gd-field">
          <label className="gd-label" htmlFor={id("email")}>Email <small>(optional)</small></label>
          <input id={id("email")} className="gd-input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email || undefined} />
          {errors.email && <p className="gd-error" role="alert"><TriangleAlert aria-hidden="true" />{errors.email}</p>}
        </div>
        <dl className="gd-facts">
          <div><dt>District</dt><dd>{districtName}</dd></div>
          <div><dt>Recommended size</dt><dd>{formatKwp(recommendedKwp)}</dd></div>
        </dl>
        <div className="gd-field">
          <label className="gd-check">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-invalid={!!errors.consent || undefined} aria-describedby={id("consent-err")} />
            <span>{CONSENT_TEXT}</span>
          </label>
          <div id={id("consent-err")}>{errors.consent && <p className="gd-error" role="alert"><TriangleAlert aria-hidden="true" />{errors.consent}</p>}</div>
          <p className="gd-hint">Details: <Link className="gd-link" href="/privacy">privacy notice</Link>. Consent is recorded with a timestamp when you submit.</p>
        </div>
        {submitError && <Notice tone="danger" role="alert">{submitError}</Notice>}
        <button type="submit" className="gd-primary gd-block" disabled={pending}>
          {pending ? <><Loader2 aria-hidden="true" className="gd-spin" />Submitting…</> : "Submit quote request"}
        </button>
      </form>
    </GlassModal>
  );
}
