"use client";

import { useEffect } from "react";
import { track } from "@vercel/analytics";

/**
 * Records a visitor action in Vercel Analytics. Only what was clicked and
 * where is sent; nothing the visitor types ever goes along.
 */
export function trackEvent(name: string, where: string) {
  try {
    track(name, { lugar: where });
  } catch {
    // Analytics blocked or unavailable: the page works the same.
  }
}

/**
 * Counts clicks on every way of contacting us. Mark an element with
 * `data-track="where-it-is"` and it is reported as a "contacto" event.
 */
export function Tracking() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>(
        "[data-track]",
      );
      if (el?.dataset.track) trackEvent("contacto", el.dataset.track);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
