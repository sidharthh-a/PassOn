"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const ENABLED = process.env.NEXT_PUBLIC_PERF === "1";

/**
 * Dev-only navigation timer. When the site is built with NEXT_PUBLIC_PERF=1,
 * it marks the moment an internal link is clicked and the moment the new route
 * has painted, then logs:
 *
 *   [perf] nav /browse -> /safety 180ms
 */
export function PerfMarks() {
  const pathname = usePathname();
  const pending = useRef<{ href: string; from: string } | null>(null);

  useEffect(() => {
    if (!ENABLED) return;

    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const anchor = (event.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("//")) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      pending.current = { href, from: location.pathname };
      performance.mark("passon:nav-start");
    }

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (!ENABLED) return;
    const nav = pending.current;
    if (!nav) return;
    pending.current = null;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        performance.mark("passon:nav-end");
        try {
          const measure = performance.measure("passon:nav", "passon:nav-start", "passon:nav-end");
          console.info(`[perf] nav ${nav.from} -> ${nav.href} ${measure.duration.toFixed(0)}ms`);
        } catch {
          // Marks can be missing when the browser cleared the buffer.
        }
      });
    });
  }, [pathname]);

  return null;
}
