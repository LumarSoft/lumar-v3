"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { NAV } from "@/lib/site-content";
import { whatsappUrl } from "@/lib/site";
import { WhatsAppIcon } from "./bits";
import { useScrollTo } from "./motion";

export function Nav() {
  const [open, setOpen] = useState(false);
  const scrollTo = useScrollTo();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const go = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setOpen(false);
    // The page unlocks its scroll first when it comes from the open menu.
    requestAnimationFrame(() => scrollTo(href));
  };

  return (
    <>
      <header className="nav" data-open={open}>
        <a
          href="#inicio"
          onClick={(e) => go(e, "#inicio")}
          className="logo"
          aria-label="LumarSoft, ir al inicio"
        >
          LumarSoft<i>.</i>
        </a>
        <nav aria-label="Secciones">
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
        <a
          href={whatsappUrl("Hola, quiero contarles mi proyecto.")}
          data-track="menu-whatsapp"
          target="_blank"
          rel="noopener noreferrer"
          className="talk"
        >
          <WhatsAppIcon />
          <span>Hablemos</span>
        </a>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-controls="menu"
          aria-label={open ? "Cerrar el menú" : "Abrir el menú"}
          onClick={() => setOpen((v) => !v)}
        >
          <i />
          <i />
        </button>
      </header>

      <div id="menu" className="menu" data-open={open} inert={!open}>
        <nav aria-label="Menú">
          {[...NAV, { href: "#contacto", label: "Contacto" }].map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => go(e, item.href)}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <p>Rosario, Argentina. Respondemos en menos de 24 hs.</p>
      </div>
    </>
  );
}
