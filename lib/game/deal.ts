import { CELEBRITIES, type Celebrity } from "./celebrities";

export const ROUNDS = 10;

export type Round = { answer: Celebrity; options: Celebrity[] };

function shuffle<T>(list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Deals a game. Nobody shows up twice in it, and whoever was already asked in
 * `seen` waits until everyone else has had a turn.
 */
export function deal(seen: ReadonlySet<string> = new Set()): Round[] {
  const fresh = shuffle(CELEBRITIES.filter((c) => !seen.has(c.id)));
  const rest = shuffle(CELEBRITIES.filter((c) => seen.has(c.id)));
  const answers = [...fresh, ...rest].slice(0, ROUNDS);
  const used = new Set(answers.map((c) => c.id));

  return answers.map((answer) => {
    const others = shuffle(
      CELEBRITIES.filter((c) => c.gender === answer.gender && !used.has(c.id)),
    );
    const rivals = [
      ...others.filter((c) => c.kind === answer.kind),
      ...others.filter((c) => c.kind !== answer.kind),
    ].slice(0, 2);
    rivals.forEach((c) => used.add(c.id));
    return { answer, options: shuffle([answer, ...rivals]) };
  });
}

export const photoOf = (c: Celebrity) => `/juego/${c.id}.webp`;
