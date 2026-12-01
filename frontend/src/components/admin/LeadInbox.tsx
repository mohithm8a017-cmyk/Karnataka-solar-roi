"use client";

import { ArrowDownToLine, LogOut, RefreshCw, Search, ShieldCheck, Loader2, Filter } from "lucide-react";
import { useMemo, useState } from "react";
import { GlassModal } from "@/components/ui/glass-modal";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Notice } from "@/components/ui/notice";
import { api, ApiError, describeError, type LeadOut } from "@/lib/api";
import { formatDate, formatKwp } from "@/lib/format";
import { toCsv } from "@/lib/validation";

/** Credentials live only in component state (memory). They are never written to storage or URLs. */
export function LeadInbox() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [creds, setCreds] = useState<{ u: string; p: string } | null>(null);
  const [leads, setLeads] = useState<LeadOut[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [district, setDistrict] = useState("all");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<LeadOut | null>(null);

  const fetchLeads = async (u: string, p: string) => {
    setLoading(true);
    setError(null);
    try {
      const rows = await api.adminLeads(u, p);
      setLeads(rows);
      setCreds({ u, p });
      setPassword("");
    } catch (e) {
      setLeads(null);
      setCreds(null);
      setError(e instanceof ApiError && e.status === 401 ? "Sign-in failed: invalid admin credentials." : describeError(e, "Could not fetch leads."));
    } finally {
      setLoading(false);
    }
  };

  const signOut = () => {
    setCreds(null);
    setLeads(null);
    setPassword("");
    setSelected(null);
  };

  const districts = useMemo(() => Array.from(new Set((leads ?? []).map((l) => l.district_id))).sort(), [leads]);
  const statuses = useMemo(() => Array.from(new Set((leads ?? []).map((l) => l.status))).sort(), [leads]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (leads ?? []).filter(
      (l) =>
        (district === "all" || l.district_id === district) &&
        (status === "all" || l.status === status) &&
        (!q || `${l.name} ${l.phone} ${l.district_id.replace(/_/g, " ")} ${l.district_id}`.toLowerCase().includes(q)),
    );
  }, [leads, query, district, status]);

  const exportCsv = () => {
    const rows = [
      ["ID", "Created at", "Name", "Phone", "Email", "District", "Recommended kWp", "Calculation ID", "DPDP consent", "Consent timestamp", "Status"],
      ...filtered.map((l) => [l.id, l.created_at, l.name, l.phone, l.email, l.district_id, l.recommended_kwp, l.calculation_id, l.dpdp_consent, l.consent_timestamp, l.status]),
    ];
    const url = URL.createObjectURL(new Blob(["﻿" + toCsv(rows)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "installer-leads.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  if (!creds || !leads) {
    return (
      <GlassPanel solid title="Admin sign-in" subtitle="Uses the service’s HTTP Basic authentication. Credentials are kept in memory only.">
        <form
          className="gd-login"
          onSubmit={(e) => {
            e.preventDefault();
            if (username && password && !loading) fetchLeads(username, password);
          }}
        >
          <div className="gd-field">
            <label className="gd-label" htmlFor="adm-u">Username</label>
            <input id="adm-u" className="gd-input" autoComplete="off" value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>
          <div className="gd-field">
            <label className="gd-label" htmlFor="adm-p">Password</label>
            <input id="adm-p" className="gd-input" type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error && <Notice tone="danger" role="alert">{error}</Notice>}
          <button type="submit" className="gd-primary" disabled={loading || !username || !password}>
            {loading ? <><Loader2 aria-hidden="true" className="gd-spin" />Checking…</> : <><ShieldCheck aria-hidden="true" />Fetch leads</>}
          </button>
          <p className="gd-hint">Use HTTPS in production. Nothing is stored in your browser.</p>
        </form>
      </GlassPanel>
    );
  }

  return (
    <div className="gd-section">
      <Notice tone="info" role="status"><p>Signed in as <b>{creds.u}</b>. Showing <b>{filtered.length}</b> of {leads.length} leads.</p></Notice>
      <div className="gd-toolbar">
        <label className="gd-search"><Search aria-hidden="true" /><input type="search" aria-label="Search by name, phone or district" placeholder="Search name, phone or district" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        <label className="gd-filter"><Filter aria-hidden="true" /><select aria-label="Filter by district" value={district} onChange={(e) => setDistrict(e.target.value)}><option value="all">All districts</option>{districts.map((d) => <option key={d} value={d}>{d.replace(/_/g, " ")}</option>)}</select></label>
        <label className="gd-filter"><Filter aria-hidden="true" /><select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All statuses</option>{statuses.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
        <button type="button" className="gd-secondary" onClick={() => fetchLeads(creds.u, creds.p)} disabled={loading}><RefreshCw aria-hidden="true" className={loading ? "gd-spin" : undefined} />Refresh</button>
        <button type="button" className="gd-primary" onClick={exportCsv} disabled={filtered.length === 0}><ArrowDownToLine aria-hidden="true" />Export CSV</button>
        <button type="button" className="gd-ghost" onClick={signOut}><LogOut aria-hidden="true" />Sign out</button>
      </div>
      {error && <Notice tone="danger" role="alert">{error}</Notice>}
      <GlassPanel solid>
        <div className="gd-table-wrap" tabIndex={0} role="region" aria-label="Leads (scrollable)">
          <table style={{ minInlineSize: 760 }}>
            <caption className="gd-sr">Installer quote leads, newest first</caption>
            <thead><tr><th scope="col">Name</th><th scope="col" style={{ textAlign: "start" }}>Phone</th><th scope="col" style={{ textAlign: "start" }}>District</th><th scope="col" style={{ textAlign: "start" }}>kWp</th><th scope="col" style={{ textAlign: "start" }}>Received</th><th scope="col" style={{ textAlign: "start" }}>Status</th></tr></thead>
            <tbody>
              {filtered.map((l) => (
                <tr key={l.id}>
                  <th scope="row"><button type="button" className="gd-row-btn" onClick={() => setSelected(l)}>{l.name}</button></th>
                  <td style={{ textAlign: "start" }}>{l.phone}</td>
                  <td style={{ textAlign: "start" }}>{l.district_id.replace(/_/g, " ")}</td>
                  <td style={{ textAlign: "start" }}>{formatKwp(l.recommended_kwp)}</td>
                  <td style={{ textAlign: "start" }}>{formatDate(l.created_at, true)}</td>
                  <td style={{ textAlign: "start" }}>{l.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <p className="gd-empty" role="status">{leads.length === 0 ? "No leads have been submitted yet." : "No leads match these filters."}</p>}
      </GlassPanel>
      {selected && (
        <GlassModal title={selected.name} description={`Lead ${selected.id}`} close={() => setSelected(null)}>
          <dl className="gd-facts">
            <div><dt>Phone</dt><dd>{selected.phone}</dd></div>
            <div><dt>Email</dt><dd>{selected.email ?? "—"}</dd></div>
            <div><dt>District</dt><dd>{selected.district_id.replace(/_/g, " ")}</dd></div>
            <div><dt>Recommended size</dt><dd>{formatKwp(selected.recommended_kwp)}</dd></div>
            <div><dt>Status</dt><dd>{selected.status}</dd></div>
            <div><dt>Received</dt><dd>{formatDate(selected.created_at, true)}</dd></div>
            <div><dt>DPDP consent</dt><dd>{selected.dpdp_consent ? "Given" : "Not recorded"}</dd></div>
            <div><dt>Consent timestamp</dt><dd>{formatDate(selected.consent_timestamp, true)}</dd></div>
            <div><dt>Calculation</dt><dd>{selected.calculation_id ?? "—"}</dd></div>
          </dl>
        </GlassModal>
      )}
    </div>
  );
}
