"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CASE_FILTERS,
  CASES,
  POLISEND,
  POLISEND_CHAT,
  type CaseFilter,
  type CaseStudy,
  type ChatMsg,
} from "@/lib/site-content";
import { Arrow, Eyebrow, PolisendMark } from "./bits";
import { Flip, gsap, MOTION_OK } from "./motion";

const PHOTO_TONES = ["#2c5b3f", "#2a4766", "#35506e", "#4a2f26"];

function hostOf(url: string) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

function Message({ msg }: { msg: ChatMsg }) {
  if (msg.kind === "event")
    return <span className="bubble bubble-event">{msg.text}</span>;
  if (msg.kind === "photos") {
    return (
      <div className="bubble bubble-out grid w-[82%] grid-cols-2 gap-1 !p-1">
        {msg.labels.map((label, i) => (
          <span
            key={label}
            className="flex aspect-[4/3] items-end rounded-[0.7rem] p-1.5 text-[9.5px] font-semibold text-white/90"
            style={{
              background: `linear-gradient(140deg, ${PHOTO_TONES[i % 4]}, #0b1526)`,
            }}
          >
            {label}
          </span>
        ))}
      </div>
    );
  }
  if (msg.kind === "buttons") {
    return (
      <div className="bubble bubble-in">
        {msg.text}
        <span className="mt-2 grid gap-1">
          {msg.buttons.map((button, i) => (
            <span
              key={button}
              className={`rounded-lg border px-2 py-1.5 text-center text-[11.5px] font-semibold ${
                i === msg.picked
                  ? "border-[#1f4fe0] bg-[#1f4fe0] text-white"
                  : "border-[#0b1526]/12 text-[#1f4fe0]"
              }`}
            >
              {button}
            </span>
          ))}
        </span>
      </div>
    );
  }
  return (
    <span
      className={`bubble ${msg.kind === "in" ? "bubble-in" : "bubble-out"}`}
    >
      {msg.text}
      <span className="ml-2 align-bottom text-[9px] opacity-55">
        {msg.time}
      </span>
    </span>
  );
}

/** Polisend answering a claim report, message by message, on a loop. */
function ChatDemo() {
  const total = POLISEND_CHAT.length;
  const [count, setCount] = useState(total);

  useEffect(() => {
    if (!window.matchMedia(MOTION_OK).matches) return;
    setCount(1);
    const id = window.setInterval(
      () => setCount((c) => (c >= total + 2 ? 1 : c + 1)),
      1500,
    );
    return () => window.clearInterval(id);
  }, [total]);

  return (
    <div className="phone mx-auto !w-[15rem]">
      <span className="phone-island" aria-hidden="true" />
      <div className="phone-screen">
        <div className="flex flex-none items-center gap-2.5 bg-white px-4 pb-2.5 pt-9">
          <span className="grid size-8 place-items-center rounded-full bg-[#1f4fe0] text-white">
            <PolisendMark className="h-3.5 w-auto" />
          </span>
          <span>
            <b className="block text-[13px] font-semibold leading-tight text-[#0b1526]">
              Tu Productora
            </b>
            <span className="block text-[11px] text-[#56617a]">en línea</span>
          </span>
        </div>
        <div className="chat">
          {POLISEND_CHAT.slice(0, Math.min(count, total)).map((msg, i) => (
            <Message key={i} msg={msg} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Detail({ item, onClose }: { item: CaseStudy; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      previous?.focus();
    };
  }, [onClose]);

  return (
    <div
      className="pdialog"
      role="dialog"
      aria-modal="true"
      aria-label={item.client}
    >
      <button
        type="button"
        className="pdialog-back"
        aria-label="Cerrar"
        onClick={onClose}
      />
      <div className="pdialog-panel" data-lenis-prevent>
        <div className="flex items-center justify-between gap-4">
          <p className="mono flex items-center gap-3">
            <span className="text-[var(--orange)]">{item.number}</span>
            <span className="text-[var(--mute)]">{item.category}</span>
          </p>
          <button
            ref={close}
            type="button"
            className="mono link"
            onClick={onClose}
          >
            Cerrar ✕
          </button>
        </div>

        <h3 className="display mt-6 text-5xl md:text-7xl">{item.client}</h3>
        <p className="mono mt-3 text-[var(--mute)]">{item.industry}</p>

        <div className="browser mt-8">
          <div
            className="browser-view"
            style={{ aspectRatio: item.ratio ?? "16 / 10" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.image} alt={`Captura de ${item.client}`} />
          </div>
        </div>

        <p className="mt-8 text-base leading-relaxed text-[var(--mute)]">
          {item.problem}
        </p>
        <p className="mt-4 text-lg leading-relaxed">{item.solution}</p>
        {item.own && (
          <p className="mt-4 text-base leading-relaxed text-[var(--mute)]">
            {POLISEND.origin}
          </p>
        )}

        <ul className="mt-7 border-t border-[var(--line)]">
          {item.impact.map((line) => (
            <li
              key={line}
              className="flex gap-3 border-b border-[var(--line)] py-3 text-[15px]"
            >
              <span className="text-[var(--orange)]">↗</span>
              {line}
            </li>
          ))}
        </ul>

        {item.own && (
          <>
            <div className="mt-12 grid items-center gap-8 sm:grid-cols-[auto_1fr]">
              <ChatDemo />
              <div>
                <p className="mono text-[var(--orange)]">Un ejemplo</p>
                <p className="display mt-3 text-3xl">
                  A las 7:40 un cliente choca. A las 7:44 la denuncia está en el
                  panel.
                </p>
                <p className="mono mt-4 text-[var(--mute)] [--mono-size:10px]">
                  Nombres, patentes y horarios de ejemplo
                </p>
              </div>
            </div>
            {POLISEND.groups.map((group) => (
              <div key={group.title} className="mt-10">
                <h4 className="text-xl font-extrabold tracking-tight">
                  {group.title}
                </h4>
                <p className="mt-1 text-sm text-[var(--mute)]">{group.note}</p>
                <ul className="mt-4 border-t border-[var(--line)]">
                  {group.items.map((line) => (
                    <li
                      key={line}
                      className="flex gap-3 border-b border-[var(--line)] py-2.5 text-sm"
                    >
                      <span className="mt-[0.45em] size-1.5 flex-none rounded-full bg-[var(--orange)]" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-1.5">
          {item.stack.map((tech) => (
            <span
              key={tech}
              className="mono rounded-md bg-[var(--bone)]/8 px-2 py-1 text-[var(--mute)] [--mono-size:10px]"
            >
              {tech}
            </span>
          ))}
        </div>

        {item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn mt-10"
          >
            Ver {hostOf(item.url)}
            <span className="btn-ico">
              <Arrow className="size-4" />
            </span>
          </a>
        )}
      </div>
    </div>
  );
}

/**
 * The portfolio, kept short: a grid of cases that a filter rearranges. The
 * detail of each one opens on demand.
 */
export function Portfolio() {
  const grid = useRef<HTMLDivElement>(null);
  const before = useRef<ReturnType<typeof Flip.getState> | null>(null);
  const [filter, setFilter] = useState<CaseFilter>("Todos");
  const [open, setOpen] = useState<CaseStudy | null>(null);

  const choose = (next: CaseFilter) => {
    if (next === filter) return;
    if (grid.current && window.matchMedia(MOTION_OK).matches) {
      before.current = Flip.getState(grid.current.querySelectorAll(".pcard"));
    }
    setFilter(next);
  };

  // Cards glide to their new place instead of jumping.
  useLayoutEffect(() => {
    if (!before.current) return;
    Flip.from(before.current, {
      duration: 0.7,
      ease: "expo.out",
      absolute: true,
      onEnter: (els) =>
        gsap.fromTo(
          els,
          { opacity: 0, scale: 0.92 },
          { opacity: 1, scale: 1, duration: 0.5 },
        ),
      onLeave: (els) =>
        gsap.to(els, { opacity: 0, scale: 0.92, duration: 0.3 }),
    });
    before.current = null;
  }, [filter]);

  return (
    <section
      id="casos"
      className="sheet sheet-ink scene"
      data-beat="cases"
      data-bg="ink"
    >
      <div className="wrap py-24 md:py-36">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Eyebrow index="Casos">Lo que ya construimos</Eyebrow>
            <h2
              className="display mt-6 text-5xl md:text-7xl"
              data-split
              data-stretch
            >
              Casos reales,{" "}
              <span className="text-[var(--mute-2)]">no demos.</span>
            </h2>
          </div>
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filtrar casos"
            data-reveal
          >
            {CASE_FILTERS.map((name) => (
              <button
                key={name}
                type="button"
                className="pfilter mono"
                aria-pressed={filter === name}
                onClick={() => choose(name)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        <div
          ref={grid}
          className="cases-grid mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {CASES.map((item) => {
            const shown = filter === "Todos" || item.tags.includes(filter);
            return (
              <button
                key={item.id}
                type="button"
                className="pcard"
                data-flip-id={item.id}
                style={{
                  ["--glow" as string]: item.glow,
                  display: shown ? undefined : "none",
                }}
                onClick={() => setOpen(item)}
              >
                <span className="pcard-shot">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                </span>
                <span className="mono mt-4 flex items-center gap-2">
                  <span className="text-[var(--orange)]">{item.number}</span>
                  <span className="text-[var(--mute)]">
                    {item.own ? "Producto propio" : item.category}
                  </span>
                </span>
                <span className="mt-2 block text-2xl font-extrabold tracking-tight md:text-3xl">
                  {item.client}
                </span>
                <span className="mt-2 block text-sm leading-relaxed text-[var(--mute)]">
                  {item.summary}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mounted on the page root so it sits above the nav, the particles and every section. */}
      {open &&
        createPortal(
          <Detail item={open} onClose={() => setOpen(null)} />,
          document.querySelector(".lm") ?? document.body,
        )}
    </section>
  );
}
