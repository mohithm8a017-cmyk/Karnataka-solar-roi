import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="gd-footer">
      <div className="gd-footer-row">
        <p className="gd-footer-note">
          <strong>Estimates only, not financial advice.</strong> · Built by{" "}
          <strong>Mohith M</strong>
        </p>
        <nav className="gd-footer-links" aria-label="Footer">
          <Link href="/methodology">Assumptions &amp; sources</Link>
          <Link href="/privacy">Privacy (DPDP)</Link>
          <Link href="/disclaimer">Disclaimer</Link>
          <Link href="/information">All districts</Link>
          <a
            href="https://github.com/mohithm8a017-cmyk"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          <a
            href="https://www.linkedin.com/in/mohith-m-51a01b384"
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn
          </a>
          <a href="mailto:mohith.m8a017@gmail.com">Contact</a>
        </nav>
      </div>
      <p className="gd-hint" style={{ paddingInline: 4 }}>
        Solar yield from PVGIS-ERA5 · Tariffs and export rates per KERC FY2026-27 / DSPV Regulations 2026 as recorded on the methodology page · Supports UN SDG 7 and SDG 13.
      </p>
    </footer>
  );
}