"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  CASES,
  HANDOVER,
  HERO,
  PROCESS,
  SERVICES,
  TEAM,
  type CaseStudy,
} from "@/lib/site-content";
import { whatsappUrl } from "@/lib/site";
import { Arrow, CtaLink, Rise } from "./bits";
import { Detail } from "./portfolio";
import { COMPACT, MOTION_OK, useScrollTo } from "./motion";
import { Contact, Faq, Footer, Voices } from "./sections";
import type { Stage } from "./stage";
import { Scene } from "./scene";
import { TONE, type SceneId } from "./stage/scenes";
import { trackEvent } from "./tracking";

const hostOf = (item: CaseStudy) =>
  item.url?.replace(/^https?:\/\//, "") ?? item.category;

export function Experience() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const grip = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [scene, setScene] = useState<SceneId>("hero");
  const [service, setService] = useState(0);
  const [shot, setShot] = useState(0);
  const [auto, setAuto] = useState(true);
  const [open, setOpen] = useState<CaseStudy | null>(null);
  const [sent, setSent] = useState(false);
  const now = useRef({ shot, sent });
  const scrollTo = useScrollTo();

  const openCase = useCallback((item: CaseStudy) => {
    trackEvent("caso", item.id);
    setAuto(false);
    setOpen(item);
  }, []);

  /* The page also does this before first paint; this covers coming from
     another route. */
  useLayoutEffect(() => {
    const root = document.querySelector<HTMLElement>(".lm");
    if (root && "WebGL2RenderingContext" in window) root.dataset.live = "";
  }, []);

  /* Which scene is on, from where the page is. */
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".lm");
    if (!root) return;
    const sections = [
      ...root.querySelectorAll<HTMLElement>("section[data-scene]"),
    ];
    const compact = window.matchMedia(COMPACT);
    let on: HTMLElement | null = null;
    let id: SceneId | null = null;

    const sync = () => {
      const mid = window.scrollY + window.innerHeight / 2;
      const el =
        sections.find((s) => mid < s.offsetTop + s.offsetHeight) ??
        sections[sections.length - 1];
      let next = el.dataset.scene as SceneId;
      const steps = Number(el.dataset.steps);
      if (steps > 1) {
        const k = Math.floor(((mid - el.offsetTop) / el.offsetHeight) * steps);
        const step = Math.min(steps - 1, Math.max(0, k));
        next = SERVICES[step].scene;
        setService(step);
      }
      if (next === "contact" && now.current.sent) next = "sent";
      if (el !== on) {
        on?.removeAttribute("data-on");
        el.dataset.on = "";
        on = el;
      }
      const flows = compact.matches && el.dataset.flow !== undefined;
      root.toggleAttribute("data-flowing", flows);
      if (next !== id) {
        id = next;
        el.dataset.tone = root.dataset.tone = TONE[next];
        root.dataset.now = next;
        setScene(next);
        stage.current?.go(next);
      }
      stage.current?.attach(flows ? window.scrollY - el.offsetTop : null);
    };
    // The keyboard can reach a scene that is not showing: go there.
    const onFocus = (e: FocusEvent) => {
      const el = (e.target as Element).closest<HTMLElement>(
        "section[data-scene]",
      );
      if (el && el !== on) window.scrollTo({ top: el.offsetTop + 2 });
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    root.addEventListener("focusin", onFocus);
    syncRef.current = sync;
    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      root.removeEventListener("focusin", onFocus);
    };
  }, []);
  const syncRef = useRef<() => void>(() => {});

  /* three.js loads apart from the page, so the text never waits for it. */
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".lm");
    if (!root || !canvas.current || !grip.current) return;
    let cancelled = false;
    const plain = () => {
      // No WebGL: the page reads as plain sections.
      delete root.dataset.live;
      syncRef.current();
    };
    if (root.dataset.live === undefined) return;
    const family = getComputedStyle(root).fontFamily.split(",")[0].trim();
    Promise.all([
      import("./stage"),
      document.fonts
        .load(`900 expanded 100px ${family}`, "construimos")
        .catch(() => {}),
    ])
      .then(([{ createStage }]) => {
        if (cancelled || !canvas.current || !grip.current) return;
        const made = createStage(canvas.current, grip.current, {
          font: family,
          still: !window.matchMedia(MOTION_OK).matches,
          cases: CASES.map((item) => ({ src: item.image, bar: hostOf(item) })),
          team: { src: "/teamImage.jpeg", focusY: 1 },
          onTap: (id) => {
            if (id !== "cases") return false;
            openCase(CASES[now.current.shot]);
            return true;
          },
        });
        stage.current = made;
        made.go((root.dataset.now as SceneId) ?? "hero");
        syncRef.current();
        root.dataset.ready = "";
      })
      .catch((error) => {
        console.error(error);
        if (!cancelled) plain();
      });
    return () => {
      cancelled = true;
      stage.current?.destroy();
      stage.current = null;
      delete root.dataset.ready;
    };
  }, [openCase]);

  /* The cases change on their own until the visitor picks one. */
  useEffect(() => {
    now.current.shot = shot;
    stage.current?.setCase(shot);
    if (scene !== "cases" || !auto || open) return;
    if (!window.matchMedia(MOTION_OK).matches) return;
    const id = setTimeout(() => setShot((n) => (n + 1) % CASES.length), 7000);
    return () => clearTimeout(id);
  }, [shot, scene, auto, open]);

  useEffect(() => {
    now.current.sent = sent;
    // The form gives way to a short thank you: stay on it where pages scroll.
    if (sent && window.matchMedia(COMPACT).matches)
      document.querySelector("#contacto")?.scrollIntoView();
    syncRef.current();
  }, [sent]);

  useEffect(() => stage.current?.pause(!!open), [open]);

  const goToService = (i: number) => {
    const el = document.querySelector<HTMLElement>("#servicios");
    if (el)
      scrollTo(el.offsetTop + (el.offsetHeight / SERVICES.length) * i + 2);
  };

  return (
    <>
      <canvas ref={canvas} className="set" aria-hidden="true" />
      <div ref={grip} className="grip" aria-hidden="true" />

      <main id="contenido">
        <Scene id="inicio" scene="hero" className="hero">
          <h1>
            <span className="lead">
              <Rise>{HERO.lead}</Rise>
            </span>
            <span className="big">{HERO.word}</span>
          </h1>
          <div className="foot">
            <p className="body">{HERO.sub}</p>
            <CtaLink href={whatsappUrl()} track="hero-whatsapp">
              {HERO.cta}
            </CtaLink>
          </div>
        </Scene>

        {PROCESS.map((it, i) => (
          <Scene
            key={it.scene}
            id={it.id}
            scene={it.scene}
            side={i % 2 ? "left" : "right"}
          >
            <p className="pain">“{it.pain}”</p>
            <h2>
              <Rise>{it.title}</Rise>
            </h2>
            <p className="body">{it.body}</p>
          </Scene>
        ))}

        <Scene id="servicios" scene="shop" steps={SERVICES.length}>
          <h2 className="sr-only">Servicios</h2>
          <ul className="index">
            {SERVICES.map((it, i) => (
              <li key={it.title} data-open={i === service}>
                <h3>
                  <button
                    type="button"
                    aria-current={i === service}
                    onClick={() => goToService(i)}
                  >
                    {it.title}
                  </button>
                </h3>
                <div className="fold">
                  <div>
                    <p className="body">{it.description}</p>
                    <ul className="points">
                      {it.points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Scene>

        <Scene id="casos" scene="cases" className="cases">
          <h2>
            <Rise>Trabajos nuestros que hoy están funcionando.</Rise>
          </h2>
          <ul className="index small">
            {CASES.map((item, i) => (
              <li key={item.id} data-open={i === shot}>
                <h3>
                  <button
                    type="button"
                    aria-current={i === shot}
                    onClick={() => {
                      setAuto(false);
                      setShot(i);
                    }}
                  >
                    {item.client}
                  </button>
                </h3>
                <div className="fold" inert={i !== shot}>
                  <div>
                    <p className="body">{item.summary}</p>
                    <button
                      type="button"
                      className="btn btn-small"
                      onClick={() => openCase(item)}
                    >
                      Ver el caso
                      <Arrow className="btn-arrow" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Scene>

        <Scene scene={HANDOVER.scene}>
          <p className="pain">“{HANDOVER.pain}”</p>
          <h2>
            <Rise>{HANDOVER.title}</Rise>
          </h2>
          <p className="body">{HANDOVER.body}</p>
          <CtaLink href={whatsappUrl()} track="llave-whatsapp">
            Contanos tu proyecto
          </CtaLink>
        </Scene>

        <Scene id="equipo" scene="team" side="right">
          <h2>
            <Rise>Los que fundamos LumarSoft escribimos tu código.</Rise>
          </h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="photo"
            src="/teamImage.jpeg"
            alt="Lucas Quaroni, Marcelo Benitez y Mateo Bodini, el equipo de LumarSoft"
            loading="lazy"
            decoding="async"
          />
          <ul className="people">
            {TEAM.map((it) => (
              <li key={it.name}>
                <h3>{it.name}</h3>
                <p className="body">{it.bio}</p>
                <p className="links">
                  <a
                    href={it.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    LinkedIn
                    <span className="sr-only"> de {it.name}</span>
                  </a>
                  <a href={it.github} target="_blank" rel="noopener noreferrer">
                    GitHub
                    <span className="sr-only"> de {it.name}</span>
                  </a>
                </p>
              </li>
            ))}
          </ul>
        </Scene>

        <Voices active={scene === "voices"} />
        <Faq onToggle={() => stage.current?.hit()} />
        <Contact
          sent={sent}
          onSent={setSent}
          onType={() => stage.current?.hit()}
        />
      </main>
      <Footer />

      {/* Mounted on the page root so it sits above the menu and every scene. */}
      {open &&
        createPortal(
          <Detail item={open} onClose={() => setOpen(null)} />,
          document.querySelector(".lm") ?? document.body,
        )}
    </>
  );
}
