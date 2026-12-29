"use client";

import { useRef, useState } from "react";
import { SERVICES, STACK } from "@/lib/site-content";
import { Eyebrow, WhatsAppIcon } from "./bits";
import {
  DESKTOP,
  gsap,
  MOTION_OK,
  ScrollTrigger,
  useGSAP,
  useScrollTo,
} from "./motion";

const COUNT = SERVICES.length;

function Bar({ url, children }: { url: string; children?: React.ReactNode }) {
  return (
    <div className="vg-bar">
      <i />
      <i />
      <i />
      <span>{url}</span>
      {children}
    </div>
  );
}

/** A shop: someone adds a product and the seller answers on WhatsApp. */
function Shop() {
  const items = [
    ["Caña 9 pies", "$ 184.000", "#c96f3b"],
    ["Reel clásico", "$ 96.500", "#2f6f55"],
    ["Línea flotante", "$ 41.200", "#2f5f9a"],
  ];
  return (
    <>
      <Bar url="tutienda.com.ar">
        <b className="vg-cart">
          Carrito <em className="vg-badge">1</em>
        </b>
      </Bar>
      <div className="grid flex-1 grid-cols-3 gap-[2cqw] p-[3cqw]">
        {items.map(([name, price, tone], i) => (
          <div key={name} className="vg-card flex flex-col">
            <span
              className="block flex-1 rounded-[1.4cqw]"
              style={{ background: tone }}
            />
            <b className="mt-[1.4cqw] block text-[2.3cqw]">{name}</b>
            <span className="text-[2cqw] opacity-60">{price}</span>
            <span className={`vg-btn mt-[1.4cqw] ${i === 1 ? "vg-press" : ""}`}>
              Agregar
            </span>
          </div>
        ))}
      </div>
      <div className="vg-toast">
        <WhatsAppIcon className="size-[4cqw] flex-none text-[#1fa855]" />
        <span>
          <b className="block">Tu tienda</b>
          ¡Listo! Te confirmo el pedido por acá 🙌
        </span>
      </div>
      <i className="vg-cursor" />
    </>
  );
}

/** A landing page: visits turn into enquiries. */
function Landing() {
  return (
    <>
      <Bar url="tunegocio.com.ar" />
      <div className="grid flex-1 grid-cols-[1.1fr_0.9fr] gap-[3cqw] p-[4cqw]">
        <div className="flex flex-col justify-center gap-[1.8cqw]">
          <span className="block h-[4.4cqw] w-[92%] rounded-[1cqw] bg-[var(--ink)]" />
          <span className="block h-[4.4cqw] w-[64%] rounded-[1cqw] bg-[var(--ink)]" />
          <span className="mt-[1cqw] block h-[1.6cqw] w-[80%] rounded-full bg-[var(--ink)]/20" />
          <span className="block h-[1.6cqw] w-[58%] rounded-full bg-[var(--ink)]/20" />
          <span className="vg-btn vg-pulse mt-[2cqw] self-start !px-[3.5cqw] !py-[1.6cqw] !text-[2.3cqw]">
            Pedir presupuesto
          </span>
        </div>
        <div className="vg-card flex flex-col">
          <span className="text-[2cqw] opacity-60">Consultas esta semana</span>
          <b className="vg-count text-[9cqw] font-black leading-none tracking-tight" />
          <svg
            viewBox="0 0 100 30"
            className="mt-[1cqw] w-full"
            aria-hidden="true"
          >
            <path
              className="vg-spark"
              pathLength={100}
              d="M2 26 C 18 24, 22 18, 34 19 S 52 10, 64 12 S 84 4, 98 3"
              fill="none"
              stroke="var(--orange)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
          <div className="mt-auto flex flex-col gap-[1cqw]">
            {["María · Presupuesto", "Jorge · Consulta", "Carla · Turno"].map(
              (note, i) => (
                <span
                  key={note}
                  className="vg-note"
                  style={{ animationDelay: `${1.6 + i * 1.2}s` }}
                >
                  <i />
                  {note}
                </span>
              ),
            )}
          </div>
        </div>
      </div>
    </>
  );
}

/** A custom app: the spreadsheet gives way to a system. */
function CustomApp() {
  return (
    <>
      <Bar url="sistema.tuempresa.com.ar">
        <b className="vg-chip vg-before">Antes · planillas</b>
        <b className="vg-chip vg-after">Ahora · tu sistema</b>
      </Bar>
      <div className="relative flex-1">
        <div className="absolute inset-0 grid grid-cols-6 grid-rows-7 gap-px bg-[var(--ink)]/15 p-px">
          {Array.from({ length: 42 }, (_, i) => (
            <span
              key={i}
              className={`flex items-center px-[1cqw] text-[1.6cqw] ${
                [9, 16, 27, 33].includes(i)
                  ? "bg-[#f8d7d7] font-bold text-[#b42318]"
                  : i < 6
                    ? "bg-[#e6e1d6] font-bold"
                    : "bg-white"
              }`}
            >
              {[9, 16, 27, 33].includes(i)
                ? "#¡REF!"
                : i < 6
                  ? "ABCDEF"[i]
                  : i % 5 === 0
                    ? "1.240"
                    : ""}
            </span>
          ))}
        </div>
        <div className="vg-app absolute inset-0 flex bg-[var(--bone)]">
          <div className="flex w-[22%] flex-col gap-[1.2cqw] bg-[var(--ink)] p-[2cqw]">
            {[1, 0, 0, 0, 0].map((on, i) => (
              <span
                key={i}
                className={`block h-[2.6cqw] rounded-[0.8cqw] ${on ? "bg-[var(--orange)]" : "bg-white/15"}`}
              />
            ))}
          </div>
          <div className="flex flex-1 flex-col gap-[1.6cqw] p-[2.6cqw]">
            <div className="grid grid-cols-3 gap-[1.6cqw]">
              {[
                ["Pedidos", "128"],
                ["Por cobrar", "$ 2,4 M"],
                ["Vencen hoy", "3"],
              ].map(([k, v]) => (
                <div key={k} className="vg-card">
                  <span className="text-[1.7cqw] opacity-60">{k}</span>
                  <b className="block text-[3.6cqw] font-black tracking-tight">
                    {v}
                  </b>
                </div>
              ))}
            </div>
            <div className="vg-card flex flex-1 flex-col justify-between">
              {["Aprobado", "En revisión", "Aprobado", "Pendiente"].map(
                (state, i) => (
                  <span
                    key={i}
                    className="flex items-center gap-[1.4cqw] text-[1.8cqw]"
                  >
                    <span className="h-[1.4cqw] flex-1 rounded-full bg-[var(--ink)]/12" />
                    <b
                      className={`rounded-full px-[1.4cqw] py-[0.3cqw] ${
                        state === "Aprobado"
                          ? "bg-[#d1fadf] text-[#067647]"
                          : "bg-[#fef0c7] text-[#93370d]"
                      }`}
                    >
                      {state}
                    </b>
                  </span>
                ),
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/** Being found: the business climbs to the first result. */
function Presence() {
  return (
    <>
      <Bar url="buscador" />
      <div className="grid flex-1 grid-cols-[1.25fr_0.75fr] gap-[3cqw] p-[3.5cqw]">
        <div className="flex flex-col gap-[1.4cqw]">
          <span className="vg-search">tu rubro en tu ciudad</span>
          <div className="relative flex flex-1 flex-col gap-[1.4cqw]">
            <span className="vg-rank vg-rank-you">
              <b>tuempresa.com.ar</b>
              <em>Tu empresa · Lo que hacés, explicado claro</em>
            </span>
            {[0, 1, 2].map((i) => (
              <span key={i} className="vg-rank vg-rank-other">
                <i className="w-[46%]" />
                <i className="w-[78%] opacity-50" />
              </span>
            ))}
          </div>
        </div>
        <div className="vg-card flex flex-col">
          <span className="text-[2cqw] opacity-60">Visitas</span>
          <div className="mt-[1.5cqw] flex flex-1 items-end gap-[1.2cqw]">
            {[22, 30, 28, 44, 58, 76, 100].map((height, i) => (
              <span
                key={i}
                className="vg-grow flex-1 rounded-t-[0.8cqw] bg-[var(--orange)]"
                style={{
                  height: `${height}%`,
                  animationDelay: `${0.8 + i * 0.22}s`,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

const SCENES = [Shop, Landing, CustomApp, Presence];

/**
 * What we build, shown working. On desktop the section pins and each service
 * takes the stage in turn with a small live interface; elsewhere they stack.
 */
export function Services() {
  const root = useRef<HTMLElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);
  const [staged, setStaged] = useState(false);
  const scrollTo = useScrollTo();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(`${MOTION_OK} and ${DESKTOP}`, () => {
        setStaged(true);
        trigger.current = ScrollTrigger.create({
          trigger: ".svc-pin",
          start: "top top",
          end: `+=${COUNT * 55}%`,
          pin: true,
          onUpdate: (self) =>
            setActive(Math.min(COUNT - 1, Math.floor(self.progress * COUNT))),
        });
        return () => {
          trigger.current = null;
          setStaged(false);
        };
      });
    },
    { scope: root },
  );

  const jump = (i: number) => {
    const st = trigger.current;
    if (!st) return;
    scrollTo(st.start + ((i + 0.5) / COUNT) * (st.end - st.start));
  };

  return (
    <section
      ref={root}
      id="servicios"
      className="sheet sheet-ink scene"
      data-beat="services"
      data-bg="ink"
    >
      <div className="svc-pin" data-staged={staged}>
        <div className="wrap svc-wrap">
          <header className="svc-head">
            <h2 className="sr-only">Servicios</h2>
            <Eyebrow index="Servicios">Lo que desarrollamos para vos</Eyebrow>
          </header>

          <div className="svc-stage">
            {SERVICES.map((service, i) => {
              const Scene = SCENES[i];
              const on = !staged || i === active;
              return (
                <article
                  key={service.number}
                  className="svc-item"
                  data-on={on}
                  aria-hidden={!on}
                >
                  <div className="svc-copy">
                    <p className="mono text-[var(--mute)]">
                      <span className="text-[var(--orange)]">
                        {service.number}
                      </span>{" "}
                      · {service.tag}
                    </p>
                    <h3 className="svc-title display">{service.title}</h3>
                    <p className="mt-5 max-w-lg text-base leading-relaxed text-[var(--mute)] md:text-xl">
                      {service.description}
                    </p>
                    <ul className="mt-7 grid max-w-lg gap-x-8 border-t border-[var(--line)] sm:grid-cols-2">
                      {service.points.map((point) => (
                        <li
                          key={point}
                          className="flex gap-2.5 border-b border-[var(--line)] py-2.5 text-sm leading-snug"
                        >
                          <span className="text-[var(--orange)]">↗</span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="vg" aria-hidden="true">
                    <Scene />
                  </div>
                </article>
              );
            })}
          </div>

          <nav className="svc-nav mono" aria-label="Servicios">
            {SERVICES.map((service, i) => (
              <button
                key={service.number}
                type="button"
                data-on={i === active}
                onClick={() => jump(i)}
              >
                <i />
                {service.title}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div
        className="marquee-wrap overflow-hidden border-y border-[var(--line)] py-6"
        aria-label="Tecnologías con las que trabajamos"
      >
        <div className="marquee">
          {[0, 1].map((copy) => (
            <ul
              key={copy}
              className="flex flex-none items-center"
              aria-hidden={copy === 1}
            >
              {STACK.map((tech) => (
                <li
                  key={tech}
                  className="flex items-center gap-8 pr-8 text-2xl font-bold tracking-tight text-[var(--mute-2)] transition-colors duration-300 hover:text-[var(--bone)] md:text-4xl"
                >
                  {tech}
                  <span className="size-1.5 rounded-full bg-[var(--orange)]" />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
