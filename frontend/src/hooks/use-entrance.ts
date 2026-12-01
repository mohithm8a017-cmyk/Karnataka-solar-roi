"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import type { RefObject } from "react";
import { formatCount, type CountFormat } from "@/components/ui/counter";
import { useReducedMotion } from "./use-reduced-motion";

gsap.registerPlugin(useGSAP);

/**
 * Reference dashboard's GSAP reveal pattern, scoped + context-safe:
 * panel entrances ([data-gd-enter]), animated counters ([data-gd-count]), meter fills (.gd-fill).
 * Runs once per mount. Respects prefers-reduced-motion and cleans up under React Strict Mode.
 */
export function useEntrance(scope: RefObject<HTMLElement | null>) {
  const reduced = useReducedMotion();
  useGSAP(
    () => {
      const root = scope.current;
      if (!root) return;
      const counts = Array.from(root.querySelectorAll<HTMLElement>("[data-gd-count]"));
      const restore = () =>
        counts.forEach((el) => {
          el.textContent = formatCount[(el.dataset.format as CountFormat) ?? "number"](Number(el.dataset.gdCount));
        });
      if (reduced) {
        restore();
        return;
      }
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from("[data-gd-enter]", { y: 16, opacity: 0, stagger: 0.05, duration: 0.5, clearProps: "transform,opacity" }, 0);
      const fills = root.querySelectorAll(".gd-fill");
      if (fills.length) tl.from(fills, { scaleX: 0, duration: 0.6, stagger: 0.05, clearProps: "transform" }, 0.15);
      counts.forEach((el, i) => {
        const target = Number(el.dataset.gdCount);
        const fmt = formatCount[(el.dataset.format as CountFormat) ?? "number"];
        const state = { v: 0 };
        tl.to(
          state,
          { v: target, duration: 0.7, onUpdate: () => (el.textContent = fmt(state.v)), onComplete: () => (el.textContent = fmt(target)) },
          0.1 + i * 0.02,
        );
      });
      return restore;
    },
    { scope, dependencies: [reduced], revertOnUpdate: true },
  );
}
