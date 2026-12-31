"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CtaLink } from "@/components/site/bits";
import { trackEvent } from "@/components/site/tracking";
import { ROUNDS, deal, photoOf, type Round } from "@/lib/game/deal";
import { SITE, whatsappUrl } from "@/lib/site";
import { BigName } from "./name";

const RECORD = "lumarsoft-juego-record";

function readRecord() {
  try {
    return Number(localStorage.getItem(RECORD)) || 0;
  } catch {
    return 0;
  }
}

function saveRecord(score: number) {
  try {
    localStorage.setItem(RECORD, String(score));
  } catch {
    // Private browsing: the record lasts as long as the page does.
  }
}

/** Resolves once the photos can be painted, or right away if one is missing. */
function load(round: Round) {
  return Promise.all(
    round.options.map((c) => {
      const img = new Image();
      img.src = photoOf(c);
      return img.decode().catch(() => {});
    }),
  );
}

function comment(score: number) {
  if (score === ROUNDS) return "Perfecto. No se te escapa nadie.";
  if (score >= 7) return "Muy bien. Te faltó poquito.";
  if (score >= 4) return "Nada mal. La próxima sale mejor.";
  return "Hoy no fue tu día. ¿Revancha?";
}

export function Game() {
  // Dealt in the browser: the page itself is the same for everyone.
  const [rounds, setRounds] = useState<Round[] | null>(null);
  const [turn, setTurn] = useState(0);
  const [picks, setPicks] = useState<string[]>([]);
  const [loaded, setLoaded] = useState<Round | null>(null);
  const [record, setRecord] = useState(0);
  const seen = useRef(new Set<string>());
  const next = useRef<HTMLButtonElement>(null);
  const question = useRef<HTMLHeadingElement>(null);

  const start = useCallback(() => {
    const dealt = deal(seen.current);
    // Everyone has been asked: the next game starts from a full deck.
    if (dealt.some((r) => seen.current.has(r.answer.id))) seen.current.clear();
    dealt.forEach((r) => seen.current.add(r.answer.id));
    setRounds(dealt);
    setPicks([]);
    setTurn(0);
  }, []);

  useEffect(() => {
    setRecord(readRecord());
    start();
  }, [start]);

  const over = rounds !== null && turn === ROUNDS;
  const round = rounds?.[turn];
  const ready = round !== undefined && loaded === round;
  const pick = picks[turn];
  const right = pick !== undefined && pick === round?.answer.id;
  const hits = rounds
    ? picks.filter((id, i) => id === rounds[i].answer.id).length
    : 0;

  useEffect(() => {
    if (!round) return;
    let stale = false;
    load(round).then(() => {
      if (stale) return;
      setLoaded(round);
      const after = rounds?.[turn + 1];
      if (after) load(after);
    });
    return () => {
      stale = true;
    };
  }, [round, rounds, turn]);

  const choose = useCallback(
    (id: string) => {
      if (!ready || pick !== undefined) return;
      setPicks((list) => [...list, id]);
    },
    [ready, pick],
  );

  useEffect(() => {
    if (pick !== undefined) next.current?.focus({ preventScroll: true });
  }, [pick]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const option = round?.options[Number(e.key) - 1];
      if (option) choose(option.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [round, choose]);

  const advance = () => {
    if (turn + 1 === ROUNDS) {
      trackEvent("juego", `${hits} de ${ROUNDS}`);
      if (hits > record) {
        setRecord(hits);
        saveRecord(hits);
      }
    }
    setTurn(turn + 1);
    question.current?.focus({ preventScroll: true });
  };

  const share = async () => {
    const url = `${SITE.url}/juego`;
    const text = `Acerté ${hits} de ${ROUNDS} en el juego de famosos de LumarSoft. ¿Me ganás?`;
    if (navigator.share) {
      try {
        await navigator.share({ text, url });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
      "_blank",
      "noopener",
    );
  };

  if (over) {
    return (
      <main id="contenido" className="game end">
        <div className="score">
          <h1>
            <span className="sr-only">Tu resultado: </span>
            <strong>{hits}</strong> <span>de {ROUNDS}</span>
          </h1>
          <p>{comment(hits)}</p>
          <p className="quiet">Tu récord: {Math.max(record, hits)}</p>
          <div className="actions">
            <button type="button" className="btn" onClick={start} autoFocus>
              Jugar otra vez
            </button>
            <button type="button" className="btn btn-line" onClick={share}>
              Desafiar a alguien
            </button>
          </div>
        </div>
        <ol className="recap" aria-label="Los famosos de esta partida">
          {rounds.map((r, i) => {
            const hit = picks[i] === r.answer.id;
            return (
              <li key={r.answer.id} data-hit={hit}>
                <img src={photoOf(r.answer)} alt="" draggable={false} />
                <span>{r.answer.name}</span>
                <span className="sr-only">
                  {hit ? ", acertaste" : ", no acertaste"}
                </span>
              </li>
            );
          })}
        </ol>
        <section className="pitch">
          <h2>Este juego lo hicimos nosotros.</h2>
          <p>
            También hacemos webs, tiendas y sistemas a medida para empresas.
            ¿Tenés una idea? Empecemos.
          </p>
          <CtaLink
            href={whatsappUrl(
              "Hola, jugué al juego de famosos y quiero contarles mi proyecto.",
            )}
            track="juego-final"
          >
            Contanos tu proyecto
          </CtaLink>
        </section>
      </main>
    );
  }

  const state = pick === undefined ? "ask" : right ? "right" : "wrong";
  const open = round?.options.findIndex((c) => c.id === round.answer.id);
  const picked = round?.options.find((c) => c.id === pick);
  let streak = 0;
  while (
    rounds &&
    streak < picks.length &&
    picks[picks.length - 1 - streak] ===
      rounds[picks.length - 1 - streak].answer.id
  )
    streak++;

  return (
    <main id="contenido" className="game" data-state={state}>
      <h1 className="sr-only">Juego de famosos: adiviná quién es quién</h1>

      <ol className="steps" aria-hidden="true">
        {Array.from({ length: ROUNDS }, (_, i) => (
          <li
            key={i}
            data-now={i === turn}
            data-hit={
              rounds && picks[i] !== undefined
                ? picks[i] === rounds[i].answer.id
                : undefined
            }
          />
        ))}
      </ol>

      <h2 ref={question} tabIndex={-1} key={`q${turn}`}>
        <span className="sr-only">
          Ronda {turn + 1} de {ROUNDS}.{" "}
        </span>
        <span className="lead">¿Cuál es</span>{" "}
        {round && <BigName name={round.answer.name} />}
      </h2>

      <div
        className="panes"
        key={`p${turn}`}
        data-ready={ready}
        data-open={pick === undefined ? undefined : open}
      >
        {round
          ? round.options.map((c, i) => (
              <button
                key={c.id}
                type="button"
                className="pane"
                onClick={() => choose(c.id)}
                disabled={pick !== undefined}
                data-answer={pick !== undefined && c.id === round.answer.id}
                data-picked={c.id === pick}
                aria-label={
                  pick === undefined
                    ? `Foto ${i + 1}`
                    : `Foto ${i + 1}: ${c.name}`
                }
              >
                <img src={photoOf(c)} alt="" draggable={false} />
                {pick !== undefined && (
                  <span className="tag">
                    <b>{c.name}</b>
                    {c.id === round.answer.id && (
                      <small>
                        Foto: {c.author} · <i>{c.license}</i>
                      </small>
                    )}
                  </span>
                )}
              </button>
            ))
          : [0, 1, 2].map((i) => <span key={i} className="pane" />)}
      </div>

      <div className="under">
        <p role="status">
          {pick === undefined && "Tocá la foto correcta."}
          {right &&
            (streak > 1 ? `¡Esa es! Van ${streak} seguidas.` : "¡Esa es!")}
          {picked &&
            !right &&
            `Esa foto es de ${picked.name.replace(/\.$/, "")}.`}
        </p>
        {pick !== undefined && (
          <button ref={next} type="button" className="btn" onClick={advance}>
            {turn + 1 === ROUNDS ? "Ver resultado" : "Siguiente"}
          </button>
        )}
      </div>

      <noscript>
        <p>Para jugar necesitás tener JavaScript activado.</p>
      </noscript>
    </main>
  );
}
