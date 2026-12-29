"use client";

import { useRef } from "react";
import { HERO } from "@/lib/site-content";
import { whatsappUrl } from "@/lib/site";
import { CtaLink, PolisendMark } from "./bits";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "./motion";
import { layoutRect, outline, scene } from "./scene-state";

const NAV_ITEMS = [
  ["Inicio", ""],
  ["Bandeja", "3"],
  ["Asegurados", ""],
  ["Siniestros", "1"],
  ["Cobranzas", ""],
  ["Renovaciones", ""],
  ["Solicitudes", ""],
  ["Métricas", ""],
] as const;

const KPIS = [
  ["Asegurados", "1.284"],
  ["Solicitudes nuevas", "37"],
  ["Deuda por cobrar", "$ 4,8 M"],
  ["Siniestros abiertos", "12"],
] as const;

const RENEWALS = [
  ["Nov", 64],
  ["Dic", 81],
  ["Ene", 58],
  ["Feb", 47],
  ["Mar", 72],
  ["Abr", 55],
] as const;

const NEWS = [
  ["Nuevo siniestro", "Lucía G. · Peugeot 208 · 4 adjuntos", "#f5a524"],
  ["Solicitud de cotización", "Sofía M. · Moto", "#1f4fe0"],
  ["Débito rechazado", "Jorge L. · Cuota 09/12", "#d6303a"],
] as const;

/**
 * What the hero builds: Polisend's panel and the chat that feeds it, redrawn
 * with example data. Every `data-wire` box is first traced by the particles
 * and then filled in.
 */
function Product() {
  return (
    <div className="pw">
      <div className="pw-frame wire" data-wire>
        <div className="flex h-full flex-col text-[1.12cqw] leading-tight">
          <div
            className="wire flex h-[4.4cqw] flex-none items-center gap-[0.55cqw] border-b border-[#0b1526]/10 bg-white px-[1.4cqw]"
            data-wire
          >
            {[0, 1, 2].map((i) => (
              <i
                key={i}
                className="size-[0.85cqw] rounded-full bg-[#0b1526]/15"
              />
            ))}
            <span className="mx-auto rounded-full bg-[#eef2f7] px-[1.8cqw] py-[0.4cqw] font-mono text-[0.95cqw] text-[#56617a]">
              polisend.com.ar/admin
            </span>
          </div>

          <div className="flex min-h-0 flex-1">
            <aside
              className="wire flex w-[19%] flex-none flex-col gap-[0.45cqw] border-r border-[#0b1526]/10 bg-white p-[1.2cqw]"
              data-wire
            >
              <div className="mb-[1cqw] flex items-center gap-[0.6cqw] text-[1.5cqw] font-bold tracking-tight">
                <PolisendMark className="h-[1.9cqw] w-auto text-[#1f4fe0]" />
                polisend
              </div>
              {NAV_ITEMS.map(([label, badge], i) => (
                <span
                  key={label}
                  data-wire
                  className={`wire flex items-center justify-between rounded-[0.6cqw] px-[0.8cqw] py-[0.55cqw] ${
                    i === 0
                      ? "bg-[#1f4fe0]/10 font-semibold text-[#1f4fe0]"
                      : "text-[#56617a]"
                  }`}
                >
                  {label}
                  {badge && (
                    <b className="rounded-full bg-[#1f4fe0] px-[0.55cqw] text-[0.85cqw] text-white">
                      {badge}
                    </b>
                  )}
                </span>
              ))}
            </aside>

            <div className="flex min-w-0 flex-1 flex-col gap-[1.1cqw] p-[1.5cqw]">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[0.95cqw] text-[#56617a]">Inicio</p>
                  <p className="text-[2.1cqw] font-bold tracking-tight">
                    Buen día, Martina
                  </p>
                </div>
                <span className="flex items-center gap-[0.5cqw] rounded-full bg-[#12b76a]/12 px-[1cqw] py-[0.45cqw] text-[0.95cqw] font-semibold text-[#0f6b45]">
                  <i className="size-[0.6cqw] rounded-full bg-[#12b76a]" />
                  Bot atendiendo
                </span>
              </div>

              <div className="grid grid-cols-4 gap-[0.9cqw]">
                {KPIS.map(([label, value]) => (
                  <div
                    key={label}
                    data-wire
                    className="wire rounded-[0.9cqw] border border-[#0b1526]/10 bg-white p-[1cqw]"
                  >
                    <p className="truncate text-[0.9cqw] text-[#56617a]">
                      {label}
                    </p>
                    <p className="mt-[0.5cqw] text-[1.75cqw] font-bold tracking-tight">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid min-h-0 flex-1 grid-cols-[1.45fr_1fr] gap-[0.9cqw]">
                <div
                  data-wire
                  className="wire flex flex-col rounded-[0.9cqw] border border-[#0b1526]/10 bg-white p-[1.1cqw]"
                >
                  <p className="font-semibold">Próximas renovaciones</p>
                  <p className="text-[0.9cqw] text-[#56617a]">
                    Pólizas que vencen por mes
                  </p>
                  <div className="mt-[0.8cqw] flex min-h-0 flex-1 items-end gap-[1cqw]">
                    {RENEWALS.map(([month, value], i) => (
                      <div
                        key={month}
                        className="flex h-full flex-1 flex-col justify-end gap-[0.4cqw]"
                      >
                        <span
                          data-wire
                          className={`wire block rounded-t-[0.5cqw] ${i === 1 ? "bg-[#1f4fe0]" : "bg-[#c9d3e3]"}`}
                          style={{ height: `${value * 0.82}%` }}
                        />
                        <span className="text-center text-[0.85cqw] text-[#56617a]">
                          {month}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  data-wire
                  className="wire flex flex-col gap-[0.6cqw] rounded-[0.9cqw] border border-[#0b1526]/10 bg-white p-[1.1cqw]"
                >
                  <p className="font-semibold">Novedades</p>
                  {NEWS.map(([title, detail, color]) => (
                    <div
                      key={title}
                      data-wire
                      className="wire flex items-start gap-[0.7cqw] rounded-[0.7cqw] bg-[#f5f7fa] p-[0.75cqw]"
                    >
                      <i
                        className="mt-[0.3cqw] size-[0.75cqw] flex-none rounded-full"
                        style={{ background: color }}
                      />
                      <span className="min-w-0">
                        <b className="block truncate font-semibold">{title}</b>
                        <span className="block truncate text-[0.9cqw] text-[#56617a]">
                          {detail}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="pw-phone wire" data-wire>
        <div className="pw-screen text-[1.02cqw] leading-snug">
          <div className="flex flex-none items-center gap-[0.6cqw] bg-white px-[1cqw] pb-[0.8cqw] pt-[2.2cqw]">
            <span className="grid size-[2.3cqw] place-items-center rounded-full bg-[#1f4fe0] text-white">
              <PolisendMark className="h-[1.2cqw] w-auto" />
            </span>
            <span>
              <b className="block text-[1.08cqw] font-semibold text-[#0b1526]">
                Tu Productora
              </b>
              <span className="block text-[0.82cqw] text-[#56617a]">
                en línea
              </span>
            </span>
          </div>
          <div className="flex flex-1 flex-col justify-end gap-[0.55cqw] p-[0.8cqw]">
            <span
              data-wire
              className="wire max-w-[84%] self-end rounded-[1.1cqw] rounded-tr-[0.3cqw] bg-[#1f4fe0] px-[0.9cqw] py-[0.6cqw] text-white"
            >
              Hola, me acaban de chocar 😣
            </span>
            <span
              data-wire
              className="wire max-w-[88%] self-start rounded-[1.1cqw] rounded-tl-[0.3cqw] bg-white px-[0.9cqw] py-[0.6cqw] text-[#0b1526]"
            >
              ¡Hola! Soy Sofía 👋 Pasame tu DNI o la patente y te busco.
            </span>
            <span
              data-wire
              className="wire self-end rounded-[1.1cqw] rounded-tr-[0.3cqw] bg-[#1f4fe0] px-[0.9cqw] py-[0.6cqw] text-white"
            >
              AB123CD
            </span>
            <span
              data-wire
              className="wire self-center rounded-full bg-[#0b1526]/10 px-[0.9cqw] py-[0.3cqw] text-[0.85cqw] font-semibold text-[#56617a]"
            >
              Cliente identificado
            </span>
            <span
              data-wire
              className="wire max-w-[88%] self-start rounded-[1.1cqw] rounded-tl-[0.3cqw] bg-white px-[0.9cqw] py-[0.6cqw] text-[#0b1526]"
            >
              ✅ Denuncia registrada, con las 4 fotos.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const meter = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();

      mm.add(MOTION_OK, () => {
        // The blueprint is traced from where the real boxes sit on the page.
        const measure = () => {
          const rects = gsap.utils
            .toArray<HTMLElement>("[data-wire]", el)
            .map((node) => layoutRect(node, el));
          scene.register("window", outline(rects));
        };
        measure();
        ScrollTrigger.addEventListener("refreshInit", measure);

        const built = { value: 0 };
        const stepIn = { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" };
        const stepOut = {
          opacity: 0,
          y: -36,
          duration: 0.3,
          ease: "power2.in",
        };

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: "+=460%",
            pin: true,
            scrub: 0.6,
            anticipatePin: 1,
          },
        });

        tl.to(
          ".hero-title .line",
          {
            yPercent: -130,
            autoAlpha: 0,
            stagger: 0.06,
            duration: 0.5,
            ease: "power2.in",
          },
          0,
        )
          .fromTo(
            ".hero-under, .hero-hint",
            { autoAlpha: 1, y: 0 },
            { autoAlpha: 0, y: -30, duration: 0.35 },
            0,
          )
          .to(".hero-meter", { autoAlpha: 1, duration: 0.3 }, 0.2)
          .to(
            built,
            {
              value: 100,
              duration: 3.6,
              onUpdate: () => {
                if (meter.current) {
                  meter.current.textContent = String(
                    Math.round(built.value),
                  ).padStart(3, "0");
                }
              },
            },
            0.2,
          )
          // The idea, still a cloud.
          .fromTo(".hero-step-0", { opacity: 0, y: 36 }, stepIn, 0.35)
          .to(".hero-step-0", stepOut, 1.2)
          // Idea → blueprint.
          .to(scene, { t: 1, duration: 1.3, ease: "power1.inOut" }, 0.7)
          .fromTo(".hero-step-1", { opacity: 0, y: 36 }, stepIn, 1.6)
          .to(".hero-blue", { autoAlpha: 1, duration: 0.3 }, 1.85)
          .to(".hero-step-1", stepOut, 2.6)
          // Blueprint → working software.
          .to(
            ".hero-stage .wire",
            { opacity: 1, duration: 0.3, stagger: 0.026, ease: "power1.out" },
            2.8,
          )
          .to(".hero-blue", { autoAlpha: 0, duration: 0.3 }, 2.95)
          .to(scene, { t: 2, duration: 0.95, ease: "power1.in" }, 2.9)
          .fromTo(".hero-step-2", { opacity: 0, y: 36 }, stepIn, 3.05)
          .fromTo(
            ".hero-tag",
            { autoAlpha: 0, y: 10 },
            { autoAlpha: 1, y: 0, duration: 0.3 },
            3.6,
          )
          // Hold while the next section slides over.
          .to({}, { duration: 1.1 }, 3.9);

        return () => {
          ScrollTrigger.removeEventListener("refreshInit", measure);
          scene.t = 0;
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="inicio" className="hero">
      <div className="hero-grid" aria-hidden="true" />

      <div className="hero-head">
        <p className="hero-under mono mb-6 text-[var(--mute)] md:mb-8">
          <span className="hero-in block">
            Software a medida · Rosario, Argentina
          </span>
        </p>
        <h1 className="display hero-title">
          <span className="line font-[250] text-[var(--bone)]/75">
            <span>{HERO.lines[0]}</span>
          </span>
          <span className="line font-[250] text-[var(--bone)]/75">
            <span>{HERO.lines[1]}</span>
          </span>
          <span className="line font-[900]">
            <span>
              lo construimos<span className="dot">.</span>
            </span>
          </span>
        </h1>
        <div className="hero-under mt-8 md:mt-10">
          <div className="hero-in flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl">
              <p className="text-base leading-relaxed text-[var(--mute)] md:text-xl">
                {HERO.sub}
              </p>
              <CtaLink
                href={whatsappUrl()}
                className="mt-7"
                cursor="Escribinos"
              >
                {HERO.cta}
              </CtaLink>
            </div>
            <dl className="grid max-w-md grid-cols-3 gap-6 md:gap-10">
              {HERO.stats.map((stat) => (
                <div key={stat.label}>
                  <dd className="display text-3xl md:text-5xl">
                    {stat.value}
                    <span className="dot">{stat.suffix}</span>
                  </dd>
                  <dt className="mono mt-2 [--mono-size:10px] text-[var(--mute)]">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      <div className="hero-build">
        <div className="hero-steps">
          {HERO.steps.map((step, i) => (
            <div key={step.title} className={`hero-step hero-step-${i}`}>
              <p className="mono text-[var(--orange)]">0{i + 1} / 03</p>
              <h2 className="display mt-3 text-3xl md:mt-5 md:text-5xl xl:text-6xl">
                {step.title}
              </h2>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--mute)] md:mt-5 md:text-lg">
                {step.body}
              </p>
              {i === 2 && (
                <p className="hero-tag mono mt-6 hidden text-[var(--bone)]/70 md:block">
                  Lo que ves es Polisend, uno de nuestros productos
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="hero-stage">
          <div
            className="hero-blue mono [--mono-size:10px] text-[var(--orange)]"
            aria-hidden="true"
          >
            <span className="absolute left-0 top-0">
              Plano 01 · Panel de gestión
            </span>
            <span className="absolute right-0 top-0">Escala 1:1</span>
            <span className="absolute bottom-0 left-0">Chat · WhatsApp</span>
            <span className="absolute bottom-0 right-0">Datos de ejemplo</span>
            {[
              "left-0 top-5",
              "right-0 top-5",
              "left-0 bottom-5",
              "right-0 bottom-5",
            ].map((pos) => (
              <i
                key={pos}
                className={`absolute ${pos} block size-3 border border-current opacity-70`}
              />
            ))}
          </div>
          <Product />
        </div>
      </div>

      <p className="hero-meter mono items-center gap-3 text-[var(--mute)]">
        Construido
        <span className="text-[var(--bone)]">
          <span ref={meter}>000</span>%
        </span>
      </p>
      <p className="hero-hint mono flex-col items-end gap-3 text-[var(--mute)]">
        Scrolleá para construir
        <i aria-hidden="true" />
      </p>
    </section>
  );
}
