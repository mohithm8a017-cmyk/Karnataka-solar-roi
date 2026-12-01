import type { Metadata } from "next";
import { LeadInbox } from "@/components/admin/LeadInbox";

export const metadata: Metadata = { title: "Lead inbox (admin)", robots: { index: false, follow: false } };

export default function AdminLeadsPage() {
  return (
    <div className="gd-section" style={{ gap: 22 }}>
      <header className="gd-view-head" style={{ display: "block" }}>
        <h1 className="gd-h1">Installer lead inbox</h1>
        <p className="gd-lead">Internal use only. Leads include personal data submitted with DPDP consent.</p>
      </header>
      <LeadInbox />
    </div>
  );
}
