"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { NAV } from "@/lib/site-content";
import { whatsappUrl } from "@/lib/site";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP, useScrollTo } from "./motion";

/**
 * Turns the animated layout on for visitors who allow motion. The page also
 * does this inline before first paint; this covers client-side navigation.
 * It must render before any animated section so their setup sees the class.
 */
export function MotionFlag() {
  useLayoutEffect(() => {
    if (window.matchMedia(MOTION_OK).matches) {
      document.querySelector(".lm")?.classList.add("lm-motion");
    }
  }, []);
  return null;
}

export function Nav() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const progress = useRef<HTMLDivElement>(null);
  const scrollTo = useScrollTo();

  useGSAP(() => {
    gsap.to(progress.current, {
      scaleX: 1,
      ease: "none",
      scrollTrigger: { start: 0, end: "max", scrub: 0.3 },
    });
    // Out of the way while reading down, back as soon as the visitor scrolls up.
    ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) =>
        setHidden(
          self.direction === 1 && self.scroll() > window.innerHeight * 0.6,
        ),
    });
  });

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setOpen(false);
    scrollTo(href);
  };

  return (
    <>
      <div ref={progress} className="nav-progress" aria-hidden="true" />
      <header
        className="nav"
        data-hidden={hidden && !open}
        style={
          open ? { mixBlendMode: "normal", color: "var(--ink)" } : undefined
        }
      >
        <a
          href="#inicio"
          onClick={(e) => go(e, "#inicio")}
          className="text-xl font-extrabold tracking-[-0.04em]"
          aria-label="LumarSoft, ir al inicio"
        >
          LumarSoft
        </a>

        <nav
          className="nav-links mono hidden items-center gap-7 lg:flex"
          aria-label="Secciones"
        >
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => go(e, item.href)}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a
            href="#contacto"
            onClick={(e) => go(e, "#contacto")}
            className="btn btn-ghost mono !h-10 !px-5 max-sm:!hidden"
          >
            Contanos tu proyecto
          </a>
          <button
            type="button"
            className="mono flex h-10 items-center gap-2 lg:hidden"
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Cerrar" : "Menú"}
            <span className="relative block h-2.5 w-5" aria-hidden="true">
              <i
                className="absolute inset-x-0 top-0 h-px bg-current transition-transform duration-500"
                style={
                  open
                    ? { transform: "translateY(5px) rotate(45deg)" }
                    : undefined
                }
              />
              <i
                className="absolute inset-x-0 bottom-0 h-px bg-current transition-transform duration-500"
                style={
                  open
                    ? { transform: "translateY(-4px) rotate(-45deg)" }
                    : undefined
                }
              />
            </span>
          </button>
        </div>
      </header>

      <div id="menu" className="menu" data-open={open} inert={!open}>
        <nav className="flex flex-col gap-1" aria-label="Menú">
          {[...NAV, { href: "#contacto", label: "Contacto" }].map((item, i) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => go(e, item.href)}
              className="display flex items-baseline gap-4 py-1 text-[11vw] sm:text-6xl"
            >
              <span className="mono w-6 text-[11px] opacity-60">0{i + 1}</span>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="flex flex-col gap-4">
          <a
            href={whatsappUrl("Hola, quiero contarles mi proyecto.")}
            target="_blank"
            rel="noopener noreferrer"
            className="btn self-start !bg-[var(--ink)] !text-[var(--bone)]"
          >
            Hablemos por WhatsApp
            <span className="btn-ico !bg-[var(--orange)] !text-[var(--ink)]">
              →
            </span>
          </a>
          <p className="mono opacity-70">
            Rosario, Argentina · Respondemos en menos de 24 hs
          </p>
        </div>
      </div>
    </>
  );
}

/** A disc that follows the pointer and names what a click will do. */
export function Cursor() {
  const el = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = el.current;
    if (
      !node ||
      !window.matchMedia(`${MOTION_OK} and (hover: hover) and (pointer: fine)`)
        .matches
    )
      return;
    const x = gsap.quickTo(node, "x", { duration: 0.45, ease: "power3.out" });
    const y = gsap.quickTo(node, "y", { duration: 0.45, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      x(e.clientX);
      y(e.clientY);
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        "[data-cursor]",
      );
      node.dataset.on = target ? "true" : "false";
      if (target && label.current)
        label.current.textContent = target.dataset.cursor ?? "";
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  return (
    <div ref={el} className="cursor" aria-hidden="true">
      <div className="cursor-disc mono text-center [--mono-size:10px] leading-tight">
        <span ref={label} />
      </div>
    </div>
  );
}
