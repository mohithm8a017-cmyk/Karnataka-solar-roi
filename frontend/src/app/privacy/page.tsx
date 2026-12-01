import type { Metadata } from "next";
import Link from "next/link";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Notice } from "@/components/ui/notice";

export const metadata: Metadata = {
  title: "Privacy & consent (DPDP)",
  description: "What personal data the Karnataka rooftop solar calculator collects when you request installer quotes, why, and how consent is recorded.",
};

export default function PrivacyPage() {
  return (
    <div className="gd-section" style={{ gap: 22 }}>
      <header className="gd-view-head" style={{ display: "block" }}>
        <h1 className="gd-h1">Privacy &amp; consent</h1>
        <p className="gd-lead">Calculating needs no personal details. Contact details are collected only if you choose to request installer quotes.</p>
      </header>
      <GlassPanel solid>
        <div className="gd-prose">
          <h2>Operator &amp; Data Fiduciary</h2>
          <p>
            This service is operated by <strong>Mohith M</strong> (contact:{" "}
            <a className="gd-link" href="mailto:mohith.m8a017@gmail.com">mohith.m8a017@gmail.com</a>).
          </p>
          <h2>What we collect</h2>
          <ul>
            <li><strong>When you calculate:</strong> your district or pincode, bill or units, roof area, sanctioned load and subsidy choice are used to produce the estimate, which is stored so your results link can be reopened. No name, phone number or email is involved.</li>
            <li><strong>When you request installer quotes:</strong> your name, Indian mobile number, optional email, district and recommended system size, linked to the estimate you were viewing.</li>
          </ul>
          <h2>Why, and whether it’s optional</h2>
          <p>Lead submission is optional and exists only so you can receive rooftop solar installation quotations. You can use the whole calculator without submitting it.</p>
          <h2>Consent</h2>
          <p>The consent box is never pre-ticked and the request is rejected without it. When you submit, the service records that you consented together with the date and time of consent, alongside your request.</p>
          <h2>Mobile number and email</h2>
          <p>Your mobile number and email are processed only for the quotation purpose above. Please check that your mobile number is entered correctly; we validate its format but do not verify ownership.</p>
          <h2>Sharing with installers</h2>
          <p>This website records your request in an internal lead inbox accessible only to the site administrator behind authentication. Your details are shared only with solar installers when you explicitly opt in to receive quotes.</p>
          <h2>Deleting your data</h2>
          <p>
            To request deletion or correction of your lead record under India&apos;s Digital Personal Data Protection (DPDP) Act, email{" "}
            <a className="gd-link" href="mailto:mohith.m8a017@gmail.com">mohith.m8a017@gmail.com</a>{" "}
            quoting the name and mobile number you submitted.
          </p>
          <h2>Browser storage</h2>
          <p>Your light/dark theme choice and, for “Edit inputs”, the form values for your latest estimates are kept in your browser only. Contact details are never stored in your browser.</p>
        </div>
      </GlassPanel>
      <Notice tone="info"><p>Questions about estimates? See the <Link className="gd-link" href="/disclaimer">disclaimer</Link> and <Link className="gd-link" href="/methodology">methodology</Link>.</p></Notice>
    </div>
  );
}