"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CASES, HERO, STORY, TEAM, type CaseStudy } from "@/lib/site-content";
import { whatsappUrl } from "@/lib/site";
import { Arrow, CtaLink } from "./bits";
import { Detail } from "./portfolio";
import { trackEvent } from "./tracking";
import { MOTION_OK } from "./motion";

/**
 * The story of the landing. One 3D scene sits behind these sections and the
 * builder robot acts each of them out as the page scrolls: it greets, listens,
 * draws the plan, builds it, shows finished work, hands over the key and
 * introduces the team. Each section is a "beat" the scene reads from the page.
 */
export function Story() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shot, setShot] = useState(0);
  const [open, setOpen] = useState<CaseStudy | null>(null);
  const [picked, setPicked] = useState(false);

  useEffect(() => {
    const node = canvas.current;
    const root = document.querySelector<HTMLElement>(".lm");
    if (!node || !root || !window.matchMedia(MOTION_OK).matches) return;
    let stage: { destroy(): void } | undefined;
    let cancelled = false;
    // three.js loads apart from the page, so the text never waits for it.
    import("./stage")
      .then(({ createStage }) => {
        if (cancelled) return;
        stage = createStage(node, root, {
          onShot: setShot,
          onKey: () => {
            setPicked(true);
            trackEvent("llave", "agarrada");
          },
        });
        root.dataset.stage = "on";
      })
      .catch(() => {
        // No WebGL: the page reads fine as plain sections.
      });
    return () => {
      cancelled = true;
      stage?.destroy();
      delete root.dataset.stage;
    };
  }, []);

  const current = CASES[shot] ?? CASES[0];
  const openCase = (item: CaseStudy) => {
    trackEvent("caso", item.id);
    setOpen(item);
  };

  return (
    <>
      <div className="lm-wipe" aria-hidden="true" />
      <div className="lm-glow" aria-hidden="true" />
      <canvas ref={canvas} className="lm-stage" aria-hidden="true" />

      <section
        id="inicio"
        className="beat beat-hero"
        data-beat="hero"
        data-bg="ink"
      >
        <div className="beat-stage">
          <div className="beat-copy">
            <h1 className="display hero-title">
              <span className="line font-[250] opacity-75">
                <span>{HERO.lines[0]}</span>
              </span>
              <span className="line font-[250] opacity-75">
                <span>{HERO.lines[1]}</span>
              </span>
              <span className="line font-[900]">
                <span>
                  lo construimos<span className="dot">.</span>
                </span>
              </span>
            </h1>
            <div className="hero-in mt-8 md:mt-10">
              <p className="max-w-lg text-base leading-relaxed text-[var(--mute)] md:text-xl">
                {HERO.sub}
              </p>
              <CtaLink
                href={whatsappUrl()}
                className="mt-7"
                track="hero-whatsapp"
              >
                {HERO.cta}
              </CtaLink>
            </div>
          </div>
          <p className="beat-hint mono text-[var(--mute)]">
            Scrolleá y te contamos cómo
            <i aria-hidden="true" />
          </p>
        </div>
      </section>

      {STORY.map((beat, i) => (
        <section
          key={beat.beat}
          id={beat.id}
          className="beat"
          data-beat={beat.beat}
          data-bg={beat.bg}
          data-side={beat.side}
        >
          <div className="beat-stage">
            <div className="beat-copy">
              <p className="mono flex items-center gap-3">
                <span className="text-[var(--accent)]" data-accent>
                  0{i + 1} / 0{STORY.length}
                </span>
                <span className="text-[var(--mute)]">{beat.label}</span>
              </p>
              {beat.pain && (
                <p className="beat-pain">
                  <span>“{beat.pain}”</span>
                </p>
              )}
              <h2 className="beat-word display">{beat.word}</h2>
              <p className="beat-body">{beat.body}</p>
              {beat.points && (
                <ul className="beat-points">
                  {beat.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )}
              {beat.beat === "key" && (
                <div className="key-take" aria-live="polite">
                  {picked ? (
                    <>
                      <p className="key-done">
                        Listo, ya es tuya. ¿Arrancamos?
                      </p>
                      <CtaLink
                        href={whatsappUrl()}
                        className="mt-4"
                        track="llave-whatsapp"
                      >
                        Contanos tu proyecto
                      </CtaLink>
                    </>
                  ) : (
                    <p className="key-hint mono">
                      <i aria-hidden="true" />
                      Tocá la llave: es tuya
                    </p>
                  )}
                </div>
              )}

              {beat.beat === "show" && (
                <div className="show-cards">
                  <div className="show-deck" data-grip={shot % 5}>
                    {CASES.map((item, n) => (
                      <button
                        key={item.id}
                        type="button"
                        className="show-card"
                        data-on={n === shot}
                        aria-hidden={n !== shot}
                        tabIndex={n === shot ? 0 : -1}
                        aria-label={`Ver el caso ${item.client}`}
                        onClick={() => openCase(item)}
                      >
                        <span className="show-card-bar">
                          <i />
                          <i />
                          <i />
                          <em className="mono">
                            {item.url
                              ? item.url.replace(/^https?:\/\//, "")
                              : item.category}
                          </em>
                        </span>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image}
                          alt=""
                          loading="lazy"
                          decoding="async"
                        />
                      </button>
                    ))}
                  </div>
                  <div className="show-dots" aria-hidden="true">
                    {CASES.map((item, n) => (
                      <i key={item.id} data-on={n === shot} />
                    ))}
                  </div>
                </div>
              )}

              {beat.beat === "show" && (
                <div className="show-info mt-8 max-w-md border-t border-[var(--line)] pt-5">
                  <p className="mono text-[var(--mute)]">
                    {current.number} ·{" "}
                    {current.own ? "Producto propio" : current.category}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold tracking-tight md:text-4xl">
                    {current.client}
                  </p>
                  <p className="show-summary mt-1 text-sm leading-relaxed text-[var(--mute)] md:text-base">
                    {current.summary}
                  </p>
                  <button
                    type="button"
                    className="btn mt-5 !h-12"
                    onClick={() => openCase(current)}
                  >
                    Ver este caso
                    <span className="btn-ico !size-8">
                      <Arrow className="size-3.5" />
                    </span>
                  </button>
                  <ul className="show-list mono mt-6 flex flex-wrap gap-x-5 gap-y-2">
                    {CASES.map((item, n) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className="link"
                          style={{ opacity: n === shot ? 1 : 0.5 }}
                          aria-current={n === shot}
                          onClick={() => openCase(item)}
                        >
                          {item.client}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {beat.beat === "team" && (
                <ul className="mono mt-8 flex flex-wrap gap-x-6 gap-y-2">
                  {TEAM.map((member) => (
                    <li key={member.name}>
                      <a
                        href={member.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link"
                      >
                        {member.name} ↗
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {beat.beat === "team" && (
              <figure className="beat-photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/teamImage.jpeg"
                  alt="Lucas Quaroni, Marcelo Benitez y Mateo Bodini, el equipo de LumarSoft"
                  loading="lazy"
                  decoding="async"
                />
              </figure>
            )}
          </div>
        </section>
      ))}
      {/* Mounted on the page root so it sits above the nav and every section. */}
      {open &&
        createPortal(
          <Detail item={open} onClose={() => setOpen(null)} />,
          document.querySelector(".lm") ?? document.body,
        )}
    </>
  );
}
