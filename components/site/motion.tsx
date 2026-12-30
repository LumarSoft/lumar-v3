"use client";

export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
/** Narrow or short screens: the longer sections scroll inside their panel. */
export const COMPACT = "(max-width: 899px), (max-height: 640px)";
/** The compact ones that are wider than tall, as a phone on its side. */
export const SIDEWAYS =
  "(max-width: 899px) and (min-aspect-ratio: 85/100), (max-height: 640px) and (min-aspect-ratio: 85/100)";

/**
 * Goes to a section. On the set there is nothing to travel through: the scene
 * changes where it stands. Without 3D the page scrolls as any other.
 */
export function scrollTo(target: string) {
  const el = document.querySelector<HTMLElement>(target);
  if (!el) return;
  const live = !!el.closest(".lm[data-live]");
  const smooth = !live && window.matchMedia(MOTION_OK).matches;
  window.scrollTo({
    top: el.offsetTop + (live ? 2 : 0),
    behavior: smooth ? "smooth" : "instant",
  });
}
