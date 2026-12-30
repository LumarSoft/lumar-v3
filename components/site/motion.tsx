"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import Lenis from "lenis";
import { gsap } from "gsap";

export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
/** Narrow or short screens: the longer sections scroll as a normal page. */
export const COMPACT = "(max-width: 899px), (max-height: 640px)";

type ScrollTo = (target: string | number) => void;
const ScrollContext = createContext<ScrollTo>(() => {});

/** Scrolls to a section, smoothly when motion is allowed. */
export const useScrollTo = () => useContext(ScrollContext);

/** Smooth scrolling for the landing, on the same clock as the scene. */
export function SiteMotion({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (!window.matchMedia(MOTION_OK).matches) return;
    const lenis = new Lenis({
      lerp: 0.14,
      wheelMultiplier: 1.1,
      autoRaf: false,
    });
    lenisRef.current = lenis;
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollTo: ScrollTo = (target) => {
    const lenis = lenisRef.current;
    if (lenis) {
      // Far sections are a jump, not a tour of everything in between.
      lenis.scrollTo(target, { duration: 1.1, force: true });
      return;
    }
    if (typeof target === "number") window.scrollTo({ top: target });
    else document.querySelector(target)?.scrollIntoView();
  };

  return (
    <ScrollContext.Provider value={scrollTo}>{children}</ScrollContext.Provider>
  );
}
