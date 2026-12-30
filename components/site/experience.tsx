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
import { createDeck } from "./deck";
import { COMPACT, MOTION_OK, SIDEWAYS } from "./motion";
import { Contact, Faq, Footer, Voices } from "./sections";
import type { Room, Stage } from "./stage";
import { Scene } from "./scene";
import { TONE, type SceneId } from "./stage/scenes";
import { trackEvent } from "./tracking";

const hostOf = (item: CaseStudy) =>
  item.url?.replace(/^https?:\/\//, "") ?? item.category;

/** What a scene leaves free for the pieces, measured on the page itself. */
function roomOf(root: HTMLElement, id: SceneId): Room {
  const name = id === "sent" ? "contact" : id;
  const step = SERVICES.findIndex((it) => it.scene === id);
  const el = root.querySelector<HTMLElement>(
    `[data-scene="${step < 0 ? name : SERVICES[0].scene}"]`,
  );
  const copy = el?.querySelector<HTMLElement>(".copy");
  const nav = root.querySelector<HTMLElement>(".nav");
  const H = window.innerHeight;
  const text = copy?.offsetTop ?? H;
  const top = (nav?.offsetHeight ?? 60) + 6;
  const side = window.matchMedia(SIDEWAYS).matches && id !== "footer";
  const over = !side && (window.matchMedia(COMPACT).matches || id === "footer");
  const room = { top, text, side, bottom: over ? text - 14 : H * 0.955 };
  const big = id === "hero" && el?.querySelector<HTMLElement>(".big");
  if (!big) return room;
  // The first word is already on the page while the set loads: land on it.
  const css = getComputedStyle(big);
  const em = parseFloat(css.fontSize);
  const g = document.createElement("canvas").getContext("2d")!;
  g.font = `900 expanded ${em}px ${css.fontFamily}`;
  const m = g.measureText("o");
  const { top: y, height } = big.getBoundingClientRect();
  const [up, down] = [m.fontBoundingBoxAscent, m.fontBoundingBoxDescent];
  const foot = root.querySelector<HTMLElement>(".hero .foot")!;
  return {
    ...room,
    bottom: over ? foot.getBoundingClientRect().top - 14 : room.bottom,
    word: { em, line: y + (height - up - down) / 2 + up },
  };
}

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
  /** Which canvas is on: a lost one is thrown away for a new one. */
  const [take, setTake] = useState(0);
  /** No 3D here: the page reads as plain sections. */
  const [plain, setPlain] = useState(false);
  const now = useRef({ shot, sent });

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
    const sideways = window.matchMedia(SIDEWAYS);
    let on: HTMLElement | null = null;
    let id: SceneId | null = null;
    let want: SceneId = "hero";

    const stops = () =>
      sections.flatMap((el) => {
        const n = Number(el.dataset.steps);
        return Array.from(
          { length: n },
          (_, i) => el.offsetTop + (el.offsetHeight / n) * i + 2,
        );
      });
    /* The one that scrolls inside its panel, where screens are small. */
    const inner = () =>
      compact.matches && on?.dataset.flow !== undefined
        ? on.querySelector<HTMLElement>(".panel")
        : null;
    const follow = () => {
      const panel = root.dataset.live === undefined ? null : inner();
      const y = panel?.scrollTop ?? 0;
      root.toggleAttribute("data-flowing", y > 8);
      stage.current?.attach(panel && !sideways.matches ? y : null);
    };

    const sync = () => {
      // Phones move the page to show the field that is being written.
      if (on?.contains(document.activeElement?.closest("form") ?? null)) return;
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
      if (el !== on) {
        on?.removeAttribute("data-on");
        el.dataset.on = "";
        on = el;
        const panel = inner();
        if (panel) panel.scrollTop = 0;
      }
      want = next;
      show();
    };
    const show = () => {
      let next = want;
      if (next === "contact" && now.current.sent) next = "sent";
      if (next !== id) {
        id = next;
        if (on) on.dataset.tone = TONE[next];
        root.dataset.tone = TONE[next];
        root.dataset.now = next;
        setScene(next);
        stage.current?.go(next);
      }
      follow();
    };

    const step = (by: number) => {
      const all = stops();
      const y = window.scrollY + window.innerHeight * 0.4;
      const at = all.filter((top) => top <= y).length - 1;
      const to = Math.min(all.length - 1, Math.max(0, at + by));
      if (to === at) return false;
      (document.activeElement as HTMLElement | null)?.blur();
      window.scrollTo({ top: all[to], behavior: "instant" });
      sync();
      return true;
    };
    // The keyboard can reach a scene that is not showing: go there.
    const onFocus = (e: FocusEvent) => {
      const el = (e.target as Element).closest<HTMLElement>(
        "section[data-scene]",
      );
      if (!el || el === on) return;
      window.scrollTo({ top: el.offsetTop + 2, behavior: "instant" });
      sync();
    };
    const onBlur = (e: FocusEvent) => {
      if (on && (e.target as Element).closest("form"))
        window.scrollTo({ top: on.offsetTop + 2, behavior: "instant" });
    };
    const live = root.dataset.live !== undefined;
    const drop = live ? createDeck({ step, inner }) : undefined;
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    root.addEventListener("scroll", follow, { passive: true, capture: true });
    if (live) {
      root.addEventListener("focusin", onFocus);
      root.addEventListener("focusout", onBlur);
    }
    syncRef.current = show;
    return () => {
      drop?.();
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      root.removeEventListener("scroll", follow, { capture: true });
      root.removeEventListener("focusin", onFocus);
      root.removeEventListener("focusout", onBlur);
    };
  }, [plain]);
  const syncRef = useRef<() => void>(() => {});

  /* three.js loads apart from the page, so the text never waits for it. */
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".lm");
    if (!root || !canvas.current || !grip.current) return;
    if (root.dataset.live === undefined) return;
    let gone = false;
    let made: Stage | null = null;
    const clear = () => {
      gone = true;
      made?.destroy();
      made = null;
      stage.current = null;
      delete root.dataset.ready;
    };
    const giveUp = () => {
      clear();
      delete root.dataset.live;
      setPlain(true);
    };
    const family = getComputedStyle(root).fontFamily.split(",")[0].trim();
    const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
    const frame = () => new Promise((r) => requestAnimationFrame(r));

    const build = async () => {
      const font = document.fonts
        .load(`900 expanded 100px ${family}`, "construimos")
        .catch(() => {});
      const [{ createStage }] = await Promise.all([
        import("./stage"),
        Promise.race([font, wait(3000)]),
      ]);
      if (gone || !canvas.current || !grip.current) return;
      made = createStage(canvas.current, grip.current, {
        font: family,
        still: !window.matchMedia(MOTION_OK).matches,
        cases: CASES.map((item) => ({ src: item.image, bar: hostOf(item) })),
        team: { src: "/teamImage.jpeg", focusY: 1 },
        onTap: (id) => {
          if (id !== "cases") return false;
          openCase(CASES[now.current.shot]);
          return true;
        },
        room: (id) => roomOf(root, id),
        // Phones drop it when they run short of memory.
        onLost: () => (take < 2 ? setTake(take + 1) : giveUp()),
      });
      await made.ready;
      if (gone) return;
      stage.current = made;
      made.setCase(now.current.shot);
      made.go((root.dataset.now as SceneId) ?? "hero");
      syncRef.current();
      // The page keeps its own word up until the pieces are really there.
      await frame();
      await frame();
      if (!gone) root.dataset.ready = "";
    };
    build().catch((error) => {
      console.error(error);
      if (!gone) giveUp();
    });
    return clear;
  }, [openCase, take]);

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
    // The form gives way to a short thank you, seen from its top.
    if (sent) document.querySelector("#contacto .panel")?.scrollTo(0, 0);
    syncRef.current();
  }, [sent]);

  useEffect(() => stage.current?.pause(!!open), [open]);

  const goToService = (i: number) => {
    const el = document.querySelector<HTMLElement>("#servicios");
    if (!el) return;
    if (plain) return setService(i);
    const top = el.offsetTop + (el.offsetHeight / SERVICES.length) * i + 2;
    window.scrollTo({ top, behavior: "instant" });
  };

  return (
    <>
      <canvas key={take} ref={canvas} className="set" aria-hidden="true" />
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
