"use client";

import { Moon, Sun, SunMedium } from "lucide-react";
import Link from "next/link";
import { type ReactNode } from "react";
import { BackendStatus } from "./backend-status";
import { GlassDock } from "./glass-dock";
import { SiteFooter } from "./site-footer";
import { useTheme } from "./theme-provider";

/** Reference layout adapted to real routes: floating pill topbar, translucent stage, floating docks. */
export function AppShell({ children }: { children: ReactNode }) {
  const { theme, toggle } = useTheme();

  return (
    <div className="gd-app">
      <div className="gd-background" style={{ pointerEvents: "none" }} aria-hidden="true" />
      <a className="gd-skip" href="#main">Skip to content</a>
      <div className="gd-surround">
        <header
          className="gd-top"
          style={{
            position: "relative",
            zIndex: 30,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Link href="/" className="gd-brand" aria-label="Karnataka Solar ROI — home">
            <span className="gd-logo" aria-hidden="true"><SunMedium /></span>
            <div><strong>Karnataka Solar ROI</strong><small>Rooftop solor energy calculator </small></div>
          </Link>

          <div className="gd-top-actions" style={{ position: "relative", zIndex: 31, marginLeft: "auto" }}>
            <BackendStatus />
            <button
              type="button"
              className="gd-icon-button"
              aria-label="Dark theme"
              aria-pressed={theme === "dark"}
              title="Toggle light/dark theme"
              onClick={toggle}
            >
              <Moon className="gd-theme-moon" aria-hidden="true" />
              <Sun className="gd-theme-sun" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="gd-stage-wrap">
          <GlassDock side />
          <main id="main" className="gd-stage" tabIndex={-1}>
            <div className="gd-stage-scroll">
              <div className="gd-stage-body">{children}</div>
            </div>
          </main>
        </div>
        <SiteFooter />
      </div>
      <GlassDock />
    </div>
  );
}
