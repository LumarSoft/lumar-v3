"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Flip } from "gsap/Flip";
import { useGSAP } from "@gsap/react";
import { scene } from "./scene-state";

gsap.registerPlugin(ScrollTrigger, SplitText, Flip, useGSAP);

export { Flip, gsap, ScrollTrigger, SplitText, useGSAP };

export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
export const DESKTOP = "(min-width: 900px)";

const Scene = dynamic(() => import("./scene"), { ssr: false });

type ScrollTo = (target: string | number, offset?: number) => void;
const ScrollContext = createContext<ScrollTo>(() => {});

/** Scrolls to a section, smoothly when motion is allowed. */
export const useScrollTo = () => useContext(ScrollContext);

/**
 * Smooth scrolling for the landing, driven by the same clock as every
 * animation so pinned sections and the particles never drift apart.
 */
export function SiteMotion({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const [withScene, setWithScene] = useState(false);

  useEffect(() => {
    if (!window.matchMedia(MOTION_OK).matches) return;
    setWithScene(true);

    const lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, autoRaf: false });
    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Late layout shifts (fonts, images) move every trigger: measure again.
    const refresh = () => {
      scene.invalidate(); // shapes drawn with text need the real font
      ScrollTrigger.refresh();
    };
    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);

    return () => {
      window.removeEventListener("load", refresh);
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollTo: ScrollTo = (target, offset = 0) => {
    const lenis = lenisRef.current;
    if (lenis) {
      lenis.scrollTo(target, { offset, duration: 1.4 });
      return;
    }
    if (typeof target === "number") window.scrollTo({ top: target });
    else document.querySelector(target)?.scrollIntoView();
  };

  return (
    <ScrollContext.Provider value={scrollTo}>
      {withScene && <Scene />}
      {children}
    </ScrollContext.Provider>
  );
}

/**
 * Page-wide entrance animations, declared in markup:
 * - `data-split`: a heading whose lines rise out of a mask while its width axis opens.
 * - `data-reveal`: a block that fades up; siblings entering together are staggered.
 * - `data-dim`: a section with a light background, where the particles step back.
 */
export function Reveals() {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      gsap.utils.toArray<HTMLElement>("[data-split]").forEach((el) => {
        SplitText.create(el, {
          type: "lines",
          mask: "lines",
          linesClass: "split-line",
          autoSplit: true,
          onSplit(self) {
            gsap.set(el, { visibility: "visible" });
            return gsap.from(self.lines, {
              yPercent: 110,
              duration: 1.1,
              ease: "expo.out",
              stagger: 0.09,
              scrollTrigger: { trigger: el, start: "top 88%", once: true },
            });
          },
        });
        if (el.hasAttribute("data-stretch")) {
          gsap.fromTo(
            el,
            { "--wdth": 68 },
            {
              "--wdth": Number(el.dataset.stretch) || 112,
              duration: 1.6,
              ease: "expo.out",
              scrollTrigger: { trigger: el, start: "top 88%", once: true },
            },
          );
        }
      });

      ScrollTrigger.batch("[data-reveal]", {
        start: "top 90%",
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            duration: 0.9,
            ease: "expo.out",
            stagger: 0.07,
            overwrite: true,
          }),
      });

      gsap.utils.toArray<HTMLElement>("[data-dim]").forEach((el) => {
        ScrollTrigger.create({
          trigger: el,
          start: "top 55%",
          end: "bottom 45%",
          onToggle: (self) =>
            gsap.to(scene, {
              alpha: self.isActive ? 0 : 1,
              duration: 0.5,
              overwrite: "auto",
            }),
        });
      });
    });
  });
  return null;
}
