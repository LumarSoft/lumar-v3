import { CELEBRITIES, type Celebrity } from "./celebrities";

export const ROUNDS = 10;

/** Years apart at which age starts giving the answer away. */
const MAX_GAP = 10;

/** Rounds one pool may take in a game, so that it stays varied. */
const PER_POOL = 2;

export type Round = { answer: Celebrity; options: Celebrity[] };

function shuffle<T>(list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Everyone who can share a round: same trade, same scene, same gender. */
const poolOf = (c: Celebrity) => `${c.circle}/${c.gender}`;

const POOLS = new Map<string, Celebrity[]>();
for (const c of CELEBRITIES) {
  POOLS.set(poolOf(c), [...(POOLS.get(poolOf(c)) ?? []), c]);
}

/**
 * Deals a game. The three photos of a round always come from one pool, so
 * nobody can be ruled out by what they do. Each round takes three people out
 * of its pool, so nobody shows up twice. `asked` counts how often each person
 * has been the answer: those with the fewest go first.
 */
export function deal(asked: ReadonlyMap<string, number> = new Map()): Round[] {
  const times = (c: Celebrity) => asked.get(c.id) ?? 0;
  const queue = shuffle(CELEBRITIES).sort((a, b) => times(a) - times(b));
  const taken = new Map<string, number>();
  const answers: Celebrity[] = [];
  for (const c of queue) {
    if (answers.length === ROUNDS) break;
    const pool = poolOf(c);
    const rounds = taken.get(pool) ?? 0;
    const size = POOLS.get(pool)!.length;
    // Small pools get one round, or the second would be left with odd ages.
    if (size < 3 || rounds >= Math.min(PER_POOL, Math.floor(size / 4) || 1))
      continue;
    taken.set(pool, rounds + 1);
    answers.push(c);
  }

  const used = new Set(answers.map((c) => c.id));
  return answers.map((answer) => {
    const gap = (c: Celebrity) => Math.abs(c.born - answer.born);
    const closest = shuffle(POOLS.get(poolOf(answer))!)
      .filter((c) => !used.has(c.id))
      .sort((a, b) => gap(a) - gap(b))
      .filter((c, i) => i < 2 || gap(c) <= MAX_GAP);
    const rivals = shuffle(closest).slice(0, 2);
    rivals.forEach((c) => used.add(c.id));
    return { answer, options: shuffle([answer, ...rivals]) };
  });
}

export const photoOf = (c: Celebrity) => `/juego/${c.id}.webp`;
