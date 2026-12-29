"use client";

import { useRef, useState } from "react";
import { CHAPTERS } from "@/lib/site-content";
import { gsap, MOTION_OK, useGSAP } from "./motion";
import { scene, sculpture } from "./scene-state";

const COUNT = CHAPTERS.length;

type Draw = (g: CanvasRenderingContext2D, font: string) => void;

/** The figure the particles take in each chapter, drawn on a 100 × 100 canvas. */
const FIGURES: Draw[] = [
  // Somos tres: the LumarSoft monogram.
  (g, font) => {
    g.font = `900 66px ${font}`;
    g.fillText("LS", 50, 54);
  },
  // Escuchamos: a speech bubble with a question inside.
  (g, font) => {
    g.beginPath();
    g.roundRect(10, 12, 80, 60, 18);
    g.moveTo(30, 70);
    g.lineTo(24, 92);
    g.lineTo(50, 70);
    g.fill();
    g.globalCompositeOperation = "destination-out";
    g.font = `900 46px ${font}`;
    g.fillText("?", 50, 45);
  },
  // Hablamos claro: plain letters.
  (g, font) => {
    g.font = `900 70px ${font}`;
    g.fillText("Aa", 50, 55);
  },
  // Fechas reales: a calendar with the day ticked.
  (g) => {
    g.lineWidth = 6;
    g.beginPath();
    g.roundRect(13, 20, 74, 68, 10);
    g.stroke();
    g.fillRect(13, 20, 74, 18);
    g.fillRect(30, 9, 7, 18);
    g.fillRect(63, 9, 7, 18);
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(33, 62);
    g.lineTo(45, 74);
    g.lineTo(68, 49);
    g.stroke();
  },
  // Es tuyo: the code itself.
  (g, font) => {
    g.font = `900 50px ${font}`;
    g.fillText("</>", 50, 54);
  },
];

FIGURES.forEach((draw, i) => scene.register(`sculpt${i}`, sculpture(draw)));

/**
 * Who we are and how we work, as five full-screen scenes. The section pins and
 * the scroll turns the particles into one figure per chapter, next to a single
 * word. Without motion it is a plain list.
 */
export function Chapters() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const tl = gsap.timeline({
          defaults: { ease: "power1.inOut" },
          // Follows the smoothed motion, so word and figure change together.
          onUpdate: () =>
            setActive(
              Math.max(0, Math.min(COUNT - 1, Math.round(scene.chapter - 1))),
            ),
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: `+=${COUNT * 105}%`,
            pin: true,
            scrub: 0.6,
          },
        });
        tl.to(scene, { chapter: 1, duration: 1 });
        for (let i = 1; i < COUNT; i++) {
          tl.to({}, { duration: 0.6 }).to(scene, {
            chapter: i + 1,
            duration: 1,
          });
        }
        // Let the last figure go before the next section arrives.
        tl.to({}, { duration: 0.6 }).to(scene, {
          chapter: COUNT + 1,
          duration: 0.7,
        });

        return () => {
          scene.chapter = 0;
        };
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="proceso"
      className="chapters sheet sheet-ink sheet-over"
    >
      <div className="chapters-glow" aria-hidden="true" />
      <div className="wrap chapters-inner">
        <ol className="chapters-list">
          {CHAPTERS.map((chapter, i) => (
            <li key={chapter.word} className="chapter" data-on={i === active}>
              <p className="mono flex items-center gap-3">
                <span className="text-[var(--orange)]">
                  0{i + 1} / 0{COUNT}
                </span>
                <span className="text-[var(--mute)]">{chapter.label}</span>
              </p>
              <h2 className="chapter-word display">{chapter.word}</h2>
              <p className="chapter-body">{chapter.body}</p>
            </li>
          ))}
        </ol>

        <ul className="chapters-index mono" aria-hidden="true">
          {CHAPTERS.map((chapter, i) => (
            <li key={chapter.word} data-on={i === active}>
              <i />
              {chapter.word.replace(".", "")}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
