"use client";

import { useEffect, useRef, useState } from "react";
import { NAV, TEAM } from "@/lib/site-content";
import { faqs } from "@/lib/data/faq";
import { testimonials } from "@/lib/data/testimonials";
import { SITE, whatsappUrl } from "@/lib/site";
import { Arrow, Eyebrow, WhatsAppIcon } from "./bits";
import { trackEvent } from "./tracking";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP, useScrollTo } from "./motion";

/* ─── Testimonials ─────────────────────────────────────────── */

export function Voices() {
  const half = Math.ceil(testimonials.length / 2);
  const rows = [testimonials.slice(0, half), testimonials.slice(half)];

  return (
    <section
      id="testimonios"
      className="sheet sheet-ink scene overflow-hidden"
      data-beat="voices"
      data-bg="ink"
    >
      <div className="wrap pt-24 md:pt-40">
        <Eyebrow index="Testimonios">Lo que dicen</Eyebrow>
        <h2
          className="display mt-6 max-w-5xl text-5xl md:text-7xl xl:text-8xl"
          data-split
          data-stretch
        >
          No te lo decimos nosotros.{" "}
          <span className="text-[var(--mute-2)]">Te lo dicen ellos.</span>
        </h2>
      </div>

      <div className="mt-14 flex flex-col gap-5 pb-24 md:mt-20 md:pb-40">
        {rows.map((row, r) => (
          <div key={r} className="marquee-wrap">
            <div
              className="marquee"
              data-reverse={r === 1}
              style={{ animationDuration: "70s" }}
            >
              {[0, 1].map((copy) => (
                <ul
                  key={copy}
                  className="flex flex-none"
                  aria-hidden={copy === 1}
                >
                  {row.map((item) => (
                    <li
                      key={item.name}
                      className="mr-5 flex w-[min(84vw,34rem)] flex-none flex-col justify-between rounded-3xl border border-[var(--line)] bg-[var(--ink-2)] p-7 md:p-9"
                    >
                      <p className="text-lg leading-snug md:text-2xl md:leading-snug">
                        “{item.text}”
                      </p>
                      <p className="mt-8 flex items-center gap-3">
                        <span className="grid size-10 flex-none place-items-center rounded-full bg-[var(--orange)] text-sm font-extrabold text-white">
                          {item.name
                            .split(" ")
                            .slice(0, 2)
                            .map((word) => word[0])
                            .join("")}
                        </span>
                        <span>
                          <b className="block text-base font-bold leading-tight">
                            {item.name}
                          </b>
                          <span className="mono [--mono-size:10px] text-[var(--mute)]">
                            {item.role}
                          </span>
                        </span>
                      </p>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── FAQ ──────────────────────────────────────────────────── */

export function Faq() {
  const [open, setOpen] = useState(0);

  return (
    <section
      id="faq"
      className="sheet sheet-ink scene"
      data-beat="faq"
      data-bg="ink"
    >
      <div className="wrap grid gap-12 pb-24 md:pb-40 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Eyebrow index="Preguntas">Antes de empezar</Eyebrow>
          <h2
            className="display mt-6 text-4xl md:text-6xl xl:text-7xl"
            data-split
            data-stretch="106"
          >
            Resolvemos tus dudas antes de empezar.
          </h2>
          <p
            className="mt-6 max-w-sm text-base leading-relaxed text-[var(--mute)]"
            data-reveal
          >
            Las preguntas que más nos hacen. Si te queda otra,{" "}
            <a
              href={whatsappUrl("Hola, tengo una consulta sobre un proyecto.")}
              data-track="preguntas-whatsapp"
              target="_blank"
              rel="noopener noreferrer"
              className="link text-[var(--bone)]"
            >
              escribinos por WhatsApp
            </a>
            .
          </p>
          {/* Free room under the heading, where the robot stands on wide screens. */}
          <div className="robot-spot" data-robot-spot aria-hidden="true" />
        </div>

        <div>
          {faqs.map((item, i) => (
            <div
              key={item.question}
              className="faq-item"
              data-open={open === i}
              data-reveal
            >
              <h3>
                <button
                  type="button"
                  className="flex w-full items-start gap-6 py-6 text-left md:py-7"
                  aria-expanded={open === i}
                  aria-controls={`faq-${i}`}
                  onClick={() => setOpen(open === i ? -1 : i)}
                >
                  <span className="flex-1 text-xl font-bold leading-snug tracking-tight md:text-2xl">
                    {item.question}
                  </span>
                  <span
                    className="service-plus relative mt-1.5 block size-5 flex-none text-[var(--orange)]"
                    aria-hidden="true"
                  >
                    <i className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current" />
                    <i className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-current" />
                  </span>
                </button>
              </h3>
              <div id={`faq-${i}`} className="faq-body" inert={open !== i}>
                <div className="min-h-0 overflow-hidden">
                  <p className="max-w-2xl pb-7 text-base leading-relaxed text-[var(--mute)] md:text-lg">
                    {item.answer}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Contact ──────────────────────────────────────────────── */

export function Contact() {
  const [form, setForm] = useState({ nombre: "", mensaje: "" });
  const [sent, setSent] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    window.open(
      whatsappUrl(`Hola, soy ${form.nombre}.\n\n${form.mensaje}`),
      "_blank",
    );
    trackEvent("contacto", "formulario-enviado");
    setSent(true);
  };

  return (
    <section
      id="contacto"
      className="beat beat-flow"
      data-beat="contact"
      data-bg="bone"
    >
      <div className="wrap contact-wrap">
        <p className="mono flex items-center gap-3" data-reveal>
          <span
            className="inline-block h-px w-8 bg-[var(--ink)]"
            aria-hidden="true"
          />
          Contacto
        </p>
        <h2
          className="display mt-6 text-[clamp(2.8rem,6.6vw,7rem)]"
          data-split
          data-stretch="110"
        >
          ¿Tenés un proyecto en mente? Contanos.
        </h2>

        <div className="mt-12 grid gap-10 md:mt-16">
          <div data-reveal>
            <p className="max-w-md text-xl font-medium leading-snug md:text-2xl">
              No hace falta tener todo definido. Contanos el problema y vemos
              juntos qué tiene sentido construir, con qué alcance y en qué
              tiempo.
            </p>
            <p className="mono mt-8 max-w-xs">
              Respondemos en menos de 24 hs. Sin spam, sin vendedores.
            </p>
            <a
              href={whatsappUrl()}
              data-track="contacto-telefono"
              target="_blank"
              rel="noopener noreferrer"
              className="link mt-8 inline-flex items-center gap-3 text-lg font-bold"
            >
              <WhatsAppIcon className="size-6 text-[#1fa855]" />
              +54 9 341 569 0470
            </a>
          </div>

          {sent ? (
            <div className="flex flex-col justify-center" role="status">
              <p className="display text-4xl md:text-6xl">
                Gracias, {form.nombre}.
              </p>
              <p className="mt-4 text-xl font-medium">
                Te abrimos WhatsApp para seguir la charla.
              </p>
              <button
                type="button"
                className="link mono mt-8 self-start"
                onClick={() => setSent(false)}
              >
                Escribir otro mensaje
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="flex flex-col gap-6" data-reveal>
              <div>
                <label htmlFor="nombre" className="mono">
                  Nombre
                </label>
                <input
                  id="nombre"
                  name="nombre"
                  type="text"
                  required
                  autoComplete="name"
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  placeholder="Tu nombre"
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="mensaje" className="mono">
                  Mensaje
                </label>
                <textarea
                  id="mensaje"
                  name="mensaje"
                  required
                  rows={3}
                  value={form.mensaje}
                  onChange={(e) =>
                    setForm({ ...form, mensaje: e.target.value })
                  }
                  placeholder="Contanos qué necesitás, aunque sea a grandes rasgos"
                  className="field"
                />
              </div>
              <button
                type="submit"
                className="btn mt-4 self-start !bg-[var(--ink)] !text-[var(--bone)]"
              >
                Enviar por WhatsApp
                <span className="btn-ico !bg-[var(--bone)] !text-[var(--ink)]">
                  <Arrow className="size-4" />
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

/* ─── Footer ───────────────────────────────────────────────── */

export function Footer() {
  const root = useRef<HTMLElement>(null);
  const scrollTo = useScrollTo();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        // The wordmark widens as the page reaches its end.
        gsap.fromTo(
          ".wordmark",
          { "--wdth": 62 },
          {
            "--wdth": 112,
            ease: "none",
            scrollTrigger: {
              trigger: root.current,
              start: "top bottom",
              end: "bottom bottom",
              scrub: 0.4,
            },
          },
        );
      });
    },
    { scope: root },
  );

  return (
    <footer ref={root} className="sheet-ink relative z-[5] overflow-hidden">
      <div className="wrap grid gap-12 pb-10 pt-20 md:grid-cols-[1.4fr_0.8fr_0.8fr] md:pt-28">
        <div>
          <p className="max-w-sm text-xl leading-snug md:text-2xl">
            Desarrollo web y software a medida desde Rosario. Escuchamos el
            problema antes de escribir una línea de código.
          </p>
          <a
            href={whatsappUrl()}
            data-track="pie-whatsapp"
            target="_blank"
            rel="noopener noreferrer"
            className="link mono mt-8 inline-block text-[var(--orange)]"
          >
            Hablemos por WhatsApp ↗
          </a>
        </div>
        <nav aria-label="Pie de página">
          <p className="mono text-[var(--mute)]">Navegación</p>
          <ul className="mt-5 flex flex-col gap-2.5 text-lg">
            {[...NAV, { href: "#contacto", label: "Contacto" }].map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="link"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollTo(item.href);
                  }}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="mono text-[var(--mute)]">El equipo</p>
          <ul className="mt-5 flex flex-col gap-2.5 text-lg">
            {TEAM.map((member) => (
              <li key={member.name}>
                <a
                  href={member.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link"
                >
                  {member.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p
        className="wordmark px-[var(--pad)] text-center text-[var(--bone)]"
        aria-hidden="true"
      >
        LumarSoft<span className="dot">.</span>
      </p>

      <div className="wrap mono flex flex-col gap-2 py-8 [--mono-size:10px] text-[var(--mute)] sm:flex-row sm:justify-between">
        <span>
          © {new Date().getFullYear()} {SITE.name}
        </span>
        <span>Hecho con cuidado en Rosario, Argentina</span>
      </div>
    </footer>
  );
}

/* ─── Floating WhatsApp ────────────────────────────────────── */

/** Always one tap away, except on the hero and on the contact section itself. */
export function FloatingWhatsApp() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const trigger = ScrollTrigger.create({
      start: () => window.innerHeight * 0.8,
      endTrigger: "#contacto",
      end: "top 60%",
      onToggle: (self) => setShow(self.isActive),
    });
    return () => trigger.kill();
  }, []);

  return (
    <a
      href={whatsappUrl("Hola, me gustaría contarles un proyecto.")}
      data-track="boton-flotante-whatsapp"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Hablar por WhatsApp"
      tabIndex={show ? 0 : -1}
      className="fixed bottom-5 right-5 z-40 grid size-14 place-items-center rounded-full bg-[#25d366] text-white shadow-[0_10px_30px_rgb(37_211_102/0.35)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-110"
      style={{
        opacity: show ? 1 : 0,
        transform: show ? undefined : "translateY(24px) scale(0.6)",
        pointerEvents: show ? "auto" : "none",
      }}
    >
      <WhatsAppIcon className="size-7" />
    </a>
  );
}
