"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { NAV, TEAM } from "@/lib/site-content";
import { faqs } from "@/lib/data/faq";
import { testimonials } from "@/lib/data/testimonials";
import { SITE, whatsappUrl } from "@/lib/site";
import { Arrow, Rise, WhatsAppIcon } from "./bits";
import { MOTION_OK, useScrollTo } from "./motion";
import { Scene } from "./scene";
import { trackEvent } from "./tracking";

/* ─── Testimonials ─────────────────────────────────────────── */

export function Voices({ active }: { active: boolean }) {
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(true);
  const total = testimonials.length;

  // They change on their own until the visitor takes over.
  useEffect(() => {
    if (!active || !auto || !window.matchMedia(MOTION_OK).matches) return;
    const id = setTimeout(() => setAt((n) => (n + 1) % total), 8000);
    return () => clearTimeout(id);
  }, [active, auto, at, total]);

  const move = (by: number) => {
    setAuto(false);
    setAt((n) => (n + by + total) % total);
  };

  return (
    <Scene id="testimonios" scene="voices" side="right" className="voices">
      <h2 className="sr-only">Lo que dicen nuestros clientes</h2>
      <div className="quotes" onPointerEnter={() => setAuto(false)}>
        {testimonials.map((item, i) => (
          <figure key={item.name} data-open={i === at} aria-hidden={i !== at}>
            <blockquote>{item.text}</blockquote>
            <figcaption>
              <b>{item.name}</b>
              <span>{item.role}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="arrows">
        <button
          type="button"
          onClick={() => move(-1)}
          aria-label="Testimonio anterior"
        >
          <Arrow className="back" />
        </button>
        <button
          type="button"
          onClick={() => move(1)}
          aria-label="Testimonio siguiente"
        >
          <Arrow />
        </button>
        <span>
          {at + 1} de {total}
        </span>
      </div>
    </Scene>
  );
}

/* ─── FAQ ──────────────────────────────────────────────────── */

export function Faq({ onToggle }: { onToggle: () => void }) {
  const [open, setOpen] = useState(0);

  return (
    <Scene id="faq" scene="faq" side="right" flow className="faq">
      <h2>
        <Rise>Lo que nos preguntan antes de empezar.</Rise>
      </h2>
      <div className="answers">
        {faqs.map((item, i) => (
          <div key={item.question} data-open={open === i}>
            <h3>
              <button
                type="button"
                aria-expanded={open === i}
                aria-controls={`faq-${i}`}
                onClick={() => {
                  setOpen(open === i ? -1 : i);
                  onToggle();
                }}
              >
                {item.question}
                <span className="plus" aria-hidden="true" />
              </button>
            </h3>
            <div id={`faq-${i}`} className="fold" inert={open !== i}>
              <div>
                <p className="body">{item.answer}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Scene>
  );
}

/* ─── Contact ──────────────────────────────────────────────── */

export function Contact({
  sent,
  onSent,
  onType,
}: {
  sent: boolean;
  onSent: (sent: boolean) => void;
  /** The pieces answer while the visitor writes. */
  onType: () => void;
}) {
  const [form, setForm] = useState({ nombre: "", mensaje: "" });
  const last = useRef(0);

  const write = (part: Partial<typeof form>) => {
    setForm((f) => ({ ...f, ...part }));
    const now = performance.now();
    if (now - last.current < 420) return;
    last.current = now;
    onType();
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    window.open(
      whatsappUrl(`Hola, soy ${form.nombre}.\n\n${form.mensaje}`),
      "_blank",
    );
    trackEvent("contacto", "formulario-enviado");
    onSent(true);
  };

  return (
    <Scene id="contacto" scene="contact" side="right" flow className="contact">
      <h2>
        <Rise key={String(sent)}>
          {sent ? "Seguimos por WhatsApp." : "¿Tenés un proyecto en mente?"}
        </Rise>
      </h2>
      {sent ? (
        <div className="thanks" role="status">
          <p className="body">
            Gracias, {form.nombre}. Te abrimos WhatsApp con tu mensaje para
            seguir la charla ahí.
          </p>
          <button type="button" className="btn" onClick={() => onSent(false)}>
            Escribir otro mensaje
          </button>
        </div>
      ) : (
        <>
          <p className="body">
            No hace falta tener todo definido. Contanos el problema y vemos
            juntos qué conviene construir.
          </p>
          <form onSubmit={submit}>
            <label htmlFor="nombre">Nombre</label>
            <input
              id="nombre"
              name="nombre"
              type="text"
              required
              autoComplete="name"
              value={form.nombre}
              onChange={(e) => write({ nombre: e.target.value })}
            />
            <label htmlFor="mensaje">¿Qué necesitás?</label>
            <textarea
              id="mensaje"
              name="mensaje"
              required
              rows={3}
              value={form.mensaje}
              onChange={(e) => write({ mensaje: e.target.value })}
              placeholder="Aunque sea a grandes rasgos"
            />
            <div className="send">
              <button type="submit" className="btn btn-wa">
                <WhatsAppIcon />
                Enviar por WhatsApp
              </button>
              <p>Respondemos en menos de 24 hs. Sin spam, sin vendedores.</p>
            </div>
          </form>
        </>
      )}
    </Scene>
  );
}

/* ─── Footer ───────────────────────────────────────────────── */

export function Footer() {
  const scrollTo = useScrollTo();

  return (
    <footer>
      <Scene scene="footer" side="full" className="footer">
        <p className="wordmark" aria-hidden="true">
          LumarSoft<i>.</i>
        </p>
        <div className="cols">
          <div>
            <p className="body">
              Desarrollo web y software a medida, desde Rosario, Argentina.
            </p>
            <CtaLinkInline />
          </div>
          <nav aria-label="Pie de página">
            <ul>
              {[...NAV, { href: "#contacto", label: "Contacto" }].map((it) => (
                <li key={it.href}>
                  <a
                    href={it.href}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo(it.href);
                    }}
                  >
                    {it.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <ul>
            {TEAM.map((it) => (
              <li key={it.name}>
                <a href={it.linkedin} target="_blank" rel="noopener noreferrer">
                  {it.name}
                </a>
              </li>
            ))}
            <li className="legal">
              © {new Date().getFullYear()} {SITE.name}
            </li>
          </ul>
        </div>
      </Scene>
    </footer>
  );
}

function CtaLinkInline() {
  return (
    <a
      href={whatsappUrl()}
      data-track="pie-whatsapp"
      target="_blank"
      rel="noopener noreferrer"
      className="phone-link"
    >
      <WhatsAppIcon />
      +54 9 341 569 0470
    </a>
  );
}
