"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { NAV } from "@/lib/nav";

/**
 * Reference floating dock with animated active indicator — wired to real Next.js routes.
 * `side` = desktop vertical dock with hover/focus tooltips; otherwise the mobile bottom pill.
 */
export function GlassDock({ side = false }: { side?: boolean }) {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = nav.current;
    const indicator = marker.current;
    if (!container || !indicator) return;
    const adjust = () => {
      const current = container.querySelector<HTMLElement>('[aria-current="page"]');
      if (!current || current.offsetWidth === 0) {
        indicator.dataset.ready = "false";
        return;
      }
      indicator.style.width = `${current.offsetWidth}px`;
      indicator.style.height = `${current.offsetHeight}px`;
      indicator.style.transform = `translate(${current.offsetLeft}px, ${current.offsetTop}px)`;
      indicator.dataset.ready = "true";
    };
    const observer = new ResizeObserver(adjust);
    observer.observe(container);
    container.querySelectorAll("a").forEach((a) => observer.observe(a));
    adjust();
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <nav ref={nav} className={side ? "gd-dock gd-dock-side" : "gd-dock gd-dock-bottom"} aria-label={side ? "Site sections" : "Site sections (mobile)"}>
      <span ref={marker} className="gd-dock-indicator" aria-hidden="true" />
      {NAV.map(({ href, label, short, icon: Icon, isActive }) => (
        <Link key={href} href={href} aria-label={label} aria-current={isActive(pathname) ? "page" : undefined}>
          <Icon aria-hidden="true" />
          <span className="gd-dock-text" aria-hidden="true">{label}</span>
          <span className="gd-dock-short" aria-hidden="true">{short}</span>
          {side && <span className="gd-dock-tip" aria-hidden="true">{label}</span>}
        </Link>
      ))}
    </nav>
  );
}
