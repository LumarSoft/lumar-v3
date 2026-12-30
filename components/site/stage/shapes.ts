import * as THREE from "three";
import { wideCanvas, wideFace } from "./lettering";

/*
 * Every figure the pieces can build. A figure is a list of pieces: where each
 * one sits, its size, color, turn and what it does while the scene rests.
 */

export type V3 = [number, number, number];
export type V4 = [number, number, number, number];
export type Piece = {
  p: V3;
  s: V3;
  c: V3;
  q?: V4;
  /**
   * Motion at rest. Third value 0: a bounce, [phase, up, 0, forward].
   * Otherwise a turn: [center x, center y, radians per second, 0].
   */
  f?: V4;
  /** When it leaves for this figure, 0 (first) to 1 (last). */
  d?: number;
};
export type Shape = {
  p: Float32Array;
  s: Float32Array;
  c: Float32Array;
  q: Float32Array;
  f: Float32Array;
  d: Float32Array;
  w: number;
  h: number;
  /** How many pieces make the figure; the rest hide or float around it. */
  solid: number;
};

const rgb = (hex: string): V3 => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};
export const INKS = {
  orange: rgb("#ec5c00"),
  deep: rgb("#a83a00"),
  bone: rgb("#e6dfd0"),
  black: rgb("#151517"),
  grey: rgb("#2b2b2e"),
  steel: rgb("#8f8c88"),
};
const { orange, deep, bone, black, grey, steel } = INKS;

let seed = 11;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp = THREE.MathUtils.clamp;
const smooth = THREE.MathUtils.smoothstep;

/** Paint is never perfectly even from one piece to the next. */
function vary(c: V3): V3 {
  if (c === orange) {
    const k = rnd() * 0.45;
    return [
      c[0] + (deep[0] - c[0]) * k,
      c[1] + (deep[1] - c[1]) * k,
      c[2] + (deep[2] - c[2]) * k,
    ];
  }
  const k = 0.86 + rnd() * 0.16;
  return [c[0] * k, c[1] * k, c[2] * k];
}

/** Lays a list of pieces over all of them; the spare ones hide or float. */
function pack(
  n: number,
  list: Piece[],
  w: number,
  h: number,
  { loose = 0, even = false, crumb = 1 } = {},
): Shape {
  const T: Shape = {
    p: new Float32Array(n * 3),
    s: new Float32Array(n * 3),
    c: new Float32Array(n * 3),
    q: new Float32Array(n * 4),
    f: new Float32Array(n * 4),
    d: new Float32Array(n),
    w,
    h,
    solid: Math.min(list.length, n),
  };
  const m = T.solid;
  for (let i = 0; i < n; i++) {
    const spare = i >= m;
    const it = list[spare ? i % m : i];
    let { p, s } = it;
    let c = even ? it.c : vary(it.c);
    let q: V4 = it.q ?? [0, 0, 0, 1];
    let f: V4 = it.f ?? [0, 0, 0, 0];
    if (spare) {
      s = [0, 0, 0];
      if (i - m < loose) {
        const a = rnd() * 6.283;
        const r = 0.54 + rnd() * 0.2;
        const k = (0.03 + rnd() * rnd() * 0.09) * crumb;
        p = [Math.cos(a) * w * r, Math.sin(a) * h * r, (rnd() - 0.4) * 2.2];
        s = [k, k, k];
        c = rnd() < 0.55 ? orange : rnd() < 0.6 ? bone : grey;
        f = [rnd() * 6.283, 0.06 + rnd() * 0.12, 0, 0];
        const e = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3),
        );
        q = [e.x, e.y, e.z, e.w];
      }
    }
    T.p.set(p, i * 3);
    T.s.set(s, i * 3);
    T.c.set(c, i * 3);
    T.q.set(q, i * 4);
    T.f.set(f, i * 4);
    T.d[i] = clamp(it.d ?? rnd(), 0, 1);
  }
  return T;
}

/** Finds the piece size that spends about `max` pieces on a figure. */
function fit(make: (e: number) => Piece[], e: number, max: number) {
  let list = make(e);
  for (let k = 0; k < 6; k++) {
    if (list.length <= max && list.length > max * 0.88) break;
    e *= Math.sqrt(list.length / (max * 0.95));
    list = make(e);
  }
  while (list.length > max) list = make((e *= 1.03));
  return list;
}

/* ─── Building blocks ──────────────────────────────────────── */

const X = new THREE.Vector3();
const Y = new THREE.Vector3();
const Z = new THREE.Vector3();
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
/** Turn that lays a tile flat on a surface with this normal and tangent. */
function facing(normal: THREE.Vector3, tangent: THREE.Vector3): V4 {
  Z.copy(normal).normalize();
  X.copy(tangent).normalize();
  Y.crossVectors(Z, X);
  Q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  return [Q.x, Q.y, Q.z, Q.w];
}

/** Tiled ring lying on the screen plane. */
function ring(
  e: number,
  [cx, cy]: [number, number],
  R: number,
  r: number,
  paint: (a: number) => V3,
) {
  const out: Piece[] = [];
  const nv = Math.max(6, Math.round((6.283 * r) / e));
  const n = new THREE.Vector3();
  const t = new THREE.Vector3();
  for (let j = 0; j < nv; j++) {
    const v = (j / nv) * 6.283;
    const rr = R + Math.cos(v) * r;
    const nu = Math.round((6.283 * rr) / e);
    for (let i = 0; i < nu; i++) {
      const u = ((i + (j % 2) * 0.5) / nu) * 6.283;
      n.set(Math.cos(u) * Math.cos(v), Math.sin(u) * Math.cos(v), Math.sin(v));
      t.set(-Math.sin(u), Math.cos(u), 0);
      out.push({
        p: [cx + Math.cos(u) * rr, cy + Math.sin(u) * rr, Math.sin(v) * r],
        s: [e * 0.92, e * 0.92, 0.07],
        c: paint(u),
        q: facing(n, t),
      });
    }
  }
  return out;
}

/** Tiled bar between two points of the screen plane, closed at both ends. */
function bar(
  e: number,
  from: [number, number],
  to: [number, number],
  r: number,
  paint: (t: number, a: number) => V3,
  r2 = r,
) {
  const out: Piece[] = [];
  const dir = new THREE.Vector3(to[0] - from[0], to[1] - from[1], 0);
  const len = dir.length();
  dir.normalize();
  const side = new THREE.Vector3(-dir.y, dir.x, 0);
  const n = new THREE.Vector3();
  const rows = Math.max(1, Math.round(len / e));
  for (let i = 0; i < rows; i++) {
    const t = (i + 0.5) / rows;
    const rr = r + (r2 - r) * t;
    const m = Math.max(6, Math.round((6.283 * rr) / e));
    for (let j = 0; j < m; j++) {
      const a = ((j + (i % 2) * 0.5) / m) * 6.283;
      n.copy(side).multiplyScalar(Math.cos(a));
      n.z = Math.sin(a);
      out.push({
        p: [
          from[0] + dir.x * len * t + n.x * rr,
          from[1] + dir.y * len * t + n.y * rr,
          n.z * rr,
        ],
        s: [e * 0.92, e * 0.92, 0.07],
        c: paint(t, a),
        q: facing(n, dir),
      });
    }
  }
  for (const end of [0, 1]) {
    const rr = end ? r2 : r;
    n.copy(dir).multiplyScalar(end ? 1 : -1);
    for (let k = e * 0.5; k < rr; k += e) {
      const m = Math.max(1, Math.round((6.283 * k) / e));
      for (let j = 0; j < m; j++) {
        const a = (j / m) * 6.283;
        const o = side.clone().multiplyScalar(Math.cos(a) * k);
        out.push({
          p: [
            from[0] + dir.x * len * end + o.x,
            from[1] + dir.y * len * end + o.y,
            Math.sin(a) * k,
          ],
          s: [e * 0.92, e * 0.92, 0.07],
          c: paint(end, a),
          q: facing(n, side),
        });
      }
    }
  }
  return out;
}

/** Solid block seen from the front: one layer of pieces as deep as it is. */
function slab(
  e: number,
  [x0, y0, x1, y1]: V4,
  z: number,
  depth: number,
  c: V3,
  f?: V4,
) {
  const out: Piece[] = [];
  const nx = Math.max(1, Math.round((x1 - x0) / e));
  const ny = Math.max(1, Math.round((y1 - y0) / e));
  const ex = (x1 - x0) / nx;
  const ey = (y1 - y0) / ny;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++)
      out.push({
        p: [x0 + (i + 0.5) * ex, y0 + (j + 0.5) * ey, z],
        s: [ex * 0.94, ey * 0.94, depth],
        c,
        f,
      });
  return out;
}

/* ─── Figures drawn as a silhouette ────────────────────────── */

type Paint = (
  x: number,
  y: number,
  edge: number,
) => { c: V3; up?: number; f?: V4; d?: number; behind?: V3 };

/** Turns anything drawn on a canvas into a rounded, solid figure. */
function silhouette(
  n: number,
  w: number,
  h: number,
  depth: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  paint: Paint,
  loose: number,
) {
  const cw = 1400;
  const ch = Math.round((cw * h) / w);
  const cv = wideCanvas(cw, ch);
  const g = cv.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "#fff";
  draw(g, cw, ch);
  const px = g.getImageData(0, 0, cw, ch).data;
  cv.remove();
  let on = 0;
  let all = 0;
  for (let i = 3; i < px.length; i += 4 * 7) {
    all++;
    if (px[i] > 127) on++;
  }
  const cell = Math.sqrt(((on / all) * w * h) / ((n - loose) * 0.9));
  const cols = Math.floor(w / cell);
  const rows = Math.floor(h / cell);
  const grid = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i =
        Math.floor(((y + 0.5) / rows) * ch) * cw +
        Math.floor(((x + 0.5) / cols) * cw);
      grid[y * cols + x] = px[i * 4 + 3] > 127 ? 1e3 : 0;
    }
  // Distance to the border, so the figure is thicker in the middle.
  const get = (x: number, y: number) =>
    x < 0 || y < 0 || x >= cols || y >= rows ? 0 : grid[y * cols + x];
  for (const back of [false, true])
    for (let k = 0; k < grid.length; k++) {
      const i = back ? grid.length - 1 - k : k;
      if (!grid[i]) continue;
      const x = i % cols;
      const y = Math.floor(i / cols);
      const s = back ? 1 : -1;
      grid[i] = Math.min(
        grid[i],
        get(x + s, y) + 1,
        get(x, y + s) + 1,
        get(x + s, y + s) + 1.41,
        get(x - s, y + s) + 1.41,
      );
    }
  const list: Piece[] = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const near = grid[y * cols + x];
      if (!near) continue;
      const px2 = (x + 0.5 - cols / 2) * cell;
      const py = (rows / 2 - y - 0.5) * cell;
      const t = clamp((near * cell) / (depth * 0.7), 0, 1);
      const thick = depth * (0.42 + 0.58 * Math.sqrt(1 - (1 - t) * (1 - t)));
      const it = paint(px2, py, near * cell);
      list.push({
        p: [px2, py, it.up ?? 0],
        s: [cell * 0.94, cell * 0.94, thick * (0.97 + rnd() * 0.06)],
        c: it.c,
        f: it.f,
        d: it.d ?? (px2 / w + 0.5) * 0.65 + rnd() * 0.35,
      });
      // What a moving piece leaves uncovered.
      if (it.behind)
        list.push({
          p: [px2, py, 0],
          s: [cell * 0.94, cell * 0.94, thick * 0.9],
          c: it.behind,
        });
    }
  return pack(n, list, w, h, { loose, crumb: Math.min(1, h * 0.55) });
}

function lettering(
  n: number,
  font: string,
  text: string,
  depth: number,
  paint: Paint,
  loose = 60,
) {
  const ruler = wideCanvas();
  const g = ruler.getContext("2d")!;
  const face = wideFace(400, font);
  g.font = face;
  g.letterSpacing = "-14px";
  const lines = text.split("\n").map((line) => {
    const m = g.measureText(line);
    return { line, m, left: m.actualBoundingBoxLeft };
  });
  ruler.remove();
  const lead = 330;
  const pw = Math.max(
    ...lines.map(({ m, left }) => m.actualBoundingBoxRight + left),
  );
  const top = lines[0].m.actualBoundingBoxAscent;
  const ph =
    top +
    lead * (lines.length - 1) +
    lines[lines.length - 1].m.actualBoundingBoxDescent;
  const w = 4;
  const h = (w * ph) / pw;
  return silhouette(
    n,
    w,
    h,
    depth * Math.min(1, h),
    (c, cw) => {
      const k = cw / pw;
      c.scale(k, k);
      c.font = face;
      c.letterSpacing = "-14px";
      lines.forEach(({ line, left }, i) =>
        c.fillText(line, left, top + lead * i),
      );
    },
    paint,
    loose,
  );
}

/* ─── Figures raised from a board ──────────────────────────── */

/** Left, top, right, bottom (0 to 1), color, height, and motion if any. */
type Block = [number, number, number, number, V3, number, V4?];

export function gridOf(n: number, aspect: number) {
  const cols = Math.floor(Math.sqrt(n * aspect));
  return { cols, rows: Math.floor(n / cols) };
}

function relief(
  n: number,
  w: number,
  aspect: number,
  blocks: Block[],
  opts: {
    base?: V3;
    order?: (u: number, v: number) => number;
    outline?: boolean;
  } = {},
) {
  const { cols, rows } = gridOf(n, aspect);
  const h = w / aspect;
  const cw = w / cols;
  const ch = h / rows;
  const { base = grey, outline } = opts;
  const list: Piece[] = [];
  for (let i = 0; i < cols * rows; i++) {
    const u = ((i % cols) + 0.5) / cols;
    const v = (Math.floor(i / cols) + 0.5) / rows;
    let c = base;
    let up = 0.1;
    let f: V4 | undefined;
    for (const b of blocks) {
      if (u < b[0] || v < b[1] || u > b[2] || v > b[3]) continue;
      if (outline) {
        const edge =
          Math.min(u - b[0], b[2] - u) * cols < 1.05 ||
          Math.min(v - b[1], b[3] - v) * rows < 1.05;
        c = edge ? bone : base;
        up = edge ? 0.2 : 0.1;
      } else {
        c = b[4];
        up = b[5];
        f = b[6];
      }
    }
    list.push({
      p: [(u - 0.5) * w, (0.5 - v) * h, up * 0.5 - 0.1],
      s: [cw * 0.94, ch * 0.94, up],
      c,
      f,
      d: opts.order ? opts.order(u, v) : (1 - v) * 0.6 + rnd() * 0.4,
    });
  }
  return pack(n, list, w, h);
}

const SCREEN: Block[] = [
  [0.03, 0.04, 0.97, 0.13, bone, 0.2],
  [0.05, 0.065, 0.085, 0.105, orange, 0.3],
  [0.62, 0.075, 0.7, 0.095, black, 0.27],
  [0.73, 0.075, 0.81, 0.095, black, 0.27],
  [0.85, 0.06, 0.95, 0.11, orange, 0.32],
  [0.03, 0.18, 0.6, 0.64, orange, 0.3],
  [0.07, 0.25, 0.45, 0.31, bone, 0.44],
  [0.07, 0.35, 0.36, 0.41, bone, 0.44],
  [0.07, 0.5, 0.22, 0.58, black, 0.5, [0, 0, 0, 0.12]],
  [0.63, 0.18, 0.97, 0.39, bone, 0.22],
  [0.66, 0.22, 0.76, 0.35, orange, 0.38],
  [0.79, 0.24, 0.94, 0.265, black, 0.3],
  [0.79, 0.3, 0.9, 0.325, black, 0.3],
  [0.63, 0.43, 0.97, 0.64, bone, 0.22],
  [0.66, 0.47, 0.76, 0.6, black, 0.38],
  [0.79, 0.49, 0.94, 0.515, black, 0.3],
  [0.79, 0.55, 0.9, 0.575, black, 0.3],
  ...[0.06, 0.1, 0.08, 0.13, 0.12, 0.17, 0.15, 0.19, 0.18, 0.22].map(
    (tall, i): Block => [
      0.05 + i * 0.056,
      0.94 - tall,
      0.09 + i * 0.056,
      0.94,
      i > 6 ? orange : steel,
      0.2 + i * 0.035,
      [i * 0.5, 0, 0, 0.07],
    ],
  ),
  [0.63, 0.69, 0.97, 0.95, grey, 0.2],
  [0.66, 0.73, 0.82, 0.77, bone, 0.32],
  [0.66, 0.84, 0.94, 0.9, orange, 0.36, [2, 0, 0, 0.08]],
];

/** Five weeks. Working days up to the delivery one count as done. */
function month(done: boolean): Block[] {
  const out: Block[] = [
    [0, 0, 1, 0.19, orange, 0.3],
    [0.07, 0.065, 0.4, 0.125, bone, 0.4],
    [0.2, -0.02, 0.25, 0.05, black, 0.56],
    [0.75, -0.02, 0.8, 0.05, black, 0.56],
  ];
  for (let i = 0; i < 35; i++) {
    const x = 0.04 + (i % 7) * 0.1325;
    const y = 0.245 + Math.floor(i / 7) * 0.148;
    const rest = i % 7 > 4;
    const last = i === DELIVERY;
    const past = done && i < DELIVERY && !rest;
    out.push([
      x,
      y,
      x + 0.118,
      y + 0.128,
      rest ? steel : past ? orange : last && done ? black : bone,
      rest ? 0.16 : last && done ? 0.62 : past ? 0.34 : 0.24,
      last && done ? [0, 0, 0, 0.1] : undefined,
    ]);
  }
  if (done) {
    // The tick on the delivery day, step by step.
    const x = 0.04 + (DELIVERY % 7) * 0.1325;
    const y = 0.245 + Math.floor(DELIVERY / 7) * 0.148;
    for (let k = 0; k < 24; k++) {
      const t = k / 23;
      const u = t < 0.35 ? 0.024 + t * 0.075 : 0.05 + (t - 0.35) * 0.075;
      const v = t < 0.35 ? 0.062 + t * 0.1 : 0.097 - (t - 0.35) * 0.105;
      out.push([
        x + u,
        y + v,
        x + u + 0.018,
        y + v + 0.022,
        bone,
        0.72,
        [0, 0, 0, 0.1],
      ]);
    }
  }
  return out;
}
const DELIVERY = 25;
const dayOf = (u: number, v: number) => {
  const col = clamp(Math.floor((u - 0.035) / 0.1325), 0, 6);
  const row = Math.floor((v - 0.24) / 0.148);
  return row < 0 ? 0 : clamp((row * 7 + col) / 27, 0, 1);
};

/* ─── The catalog ──────────────────────────────────────────── */

const FONT: Record<string, string> = {
  A: "01110100011000111111100011000110001",
  B: "11110100011000111110100011000111110",
  I: "01110001000010000100001000010001110",
  E: "11111100001000011110100001000011111",
  R: "11110100011000111110101001001010001",
  T: "11111001000010000100001000010000100",
  O: "01110100011000110001100011000101110",
};

export type ShapeName =
  | "dot"
  | "bubble"
  | "plan"
  | "screen"
  | "month"
  | "monthDone"
  | "shop"
  | "phone"
  | "gears"
  | "lens"
  | "key"
  | "quotes"
  | "question"
  | "check"
  | "wordmark";

export function buildShape(
  name: ShapeName,
  n: number,
  font: string,
  tall: boolean,
): Shape {
  const LOOSE = 70;
  switch (name) {
    /* The dot of the logo: the idea a client walks in with. */
    case "dot": {
      const R = 1.62;
      const m = n - 40;
      const e = Math.sqrt((4 * Math.PI) / m) * R;
      const up = new THREE.Vector3(0, 1, 0);
      const v = new THREE.Vector3();
      const t = new THREE.Vector3();
      const list = Array.from({ length: m }, (_, i): Piece => {
        const y = 1 - ((i + 0.5) / m) * 2;
        const r = Math.sqrt(1 - y * y);
        const a = i * 2.399963;
        v.set(Math.cos(a) * r, y, Math.sin(a) * r);
        t.crossVectors(up, v);
        const k = rnd();
        const out = R + (k > 0.94 ? 0.16 * rnd() : 0);
        return {
          p: [v.x * out, v.y * out, v.z * out],
          s: [e * 0.86, e * 0.86, 0.13 + rnd() * 0.1],
          c: k < 0.05 ? bone : k < 0.09 ? black : orange,
          q: facing(v, t),
          d: (1 - y) * 0.35 + rnd() * 0.3,
        };
      });
      return pack(n, list, R * 2, R * 2, { loose: 40 });
    }

    /* A conversation: someone is writing. */
    case "bubble":
      return silhouette(
        n,
        4,
        3.1,
        0.62,
        (g, w, h) => {
          g.beginPath();
          g.roundRect(0, 0, w, h * 0.8, h * 0.3);
          g.fill();
          g.beginPath();
          g.moveTo(w * 0.17, h * 0.7);
          g.lineTo(w * 0.13, h);
          g.lineTo(w * 0.42, h * 0.74);
          g.fill();
        },
        (x, y) => {
          for (let i = 0; i < 3; i++) {
            const r = Math.hypot(x - (i - 1) * 0.86, y - 0.31);
            if (r < 0.27)
              return {
                c: orange,
                behind: bone,
                up: 0.16 + 0.1 * Math.sqrt(1 - (r / 0.27) ** 2),
                f: [-i * 0.75, 0.13, 0, 0.16],
              };
          }
          return { c: bone };
        },
        LOOSE,
      );

    case "plan":
      return relief(n, 4.7, 1.6, SCREEN, { outline: true, base: black });
    case "screen":
      return relief(n, 4.7, 1.6, SCREEN, {
        order: (u, v) => v * 0.6 + u * 0.2 + rnd() * 0.2,
      });

    case "month":
      return relief(n, 3.9, 1.26, month(false), { base: black });
    case "monthDone":
      return relief(n, 3.9, 1.26, month(true), { base: black, order: dayOf });

    /* A shop with its awning out. */
    case "shop": {
      const make = (e: number) => {
        const sign = "ABIERTO";
        const x0 = -((sign.length * 6 - 1) * e) / 2;
        const solid = (x: number, y: number, z: number): Piece | null => {
          if (y < 0.12)
            return Math.abs(x) < 1.95 && z > -0.8 && z < 0.95
              ? { p: [x, y, z], s: [e, e, e], c: steel }
              : null;
          // Awning: slopes down and forward, with a scalloped edge.
          const slope = 2.02 - (z - 0.42) * 0.72;
          const lane = Math.floor((x + 1.9) / 0.38);
          const swing: V4 = [x * 1.6, 0.035, 0, 0];
          if (Math.abs(x) < 1.9 && z > 0.42 && z < 1.12) {
            const c = lane % 2 ? bone : orange;
            if (Math.abs(y - slope) < 0.06)
              return { p: [x, y, z], s: [e, e, e], c, f: swing };
            const mid = ((x + 1.9) % 0.38) - 0.19;
            const drop = 0.2 + 0.1 * Math.sqrt(1 - (mid / 0.2) ** 2);
            if (z > 1.04 && y < slope && y > slope - drop)
              return { p: [x, y, z], s: [e, e, e], c, f: swing };
          }
          if (Math.abs(x) > 1.72 || z < -0.75) return null;
          if (y > 2.05 && y < 2.75 && z < 0.5) {
            const cx = Math.floor((x - x0) / e);
            const row = Math.floor((2.4 + 3.5 * e - y) / e);
            const ch = FONT[sign[Math.floor(cx / 6)] ?? ""];
            const lit =
              ch && cx >= 0 && row >= 0 && row < 7 && cx % 6 < 5
                ? ch[row * 5 + (cx % 6)] === "1"
                : false;
            const front = z > 0.5 - e;
            return {
              p: [x, y, front && lit ? z + 0.05 : z],
              s: [e, e, front && lit ? e + 0.1 : e],
              c: front && lit ? bone : black,
            };
          }
          if (y > 2.05 || z > 0.44) return null;
          const glass = x > -1.48 && x < 0.35 && y > 0.5 && y < 1.62;
          const door = x > 0.62 && x < 1.4 && y < 1.72;
          if (glass) {
            // Goods on two shelves behind the glass.
            const shelf = y < 0.62 || (y > 1.06 && y < 1.14);
            if (shelf) return { p: [x, y, z], s: [e, e, e], c: bone };
            const item = Math.floor((x + 1.48) / 0.31);
            const inset = (x + 1.48) % 0.31;
            const base = y > 1.1 ? 1.14 : 0.62;
            const tall = 0.18 + ((item * 7 + (y > 1.1 ? 3 : 0)) % 5) * 0.045;
            if (z < 0.3 && inset > 0.05 && inset < 0.27 && y < base + tall)
              return {
                p: [x, y, z],
                s: [e, e, e],
                c: [orange, bone, steel][(item + (y > 1.1 ? 1 : 0)) % 3],
              };
            return z < 0.06 ? { p: [x, y, z], s: [e, e, e], c: black } : null;
          }
          if (door) {
            if (z > 0.34) return null;
            const knob = x < 0.8 && y > 0.75 && y < 1.05 && z > 0.34 - e * 1.1;
            return { p: [x, y, z], s: [e, e, e], c: knob ? orange : grey };
          }
          return { p: [x, y, z], s: [e, e, e], c: bone };
        };
        const at = (i: number, j: number, k: number) =>
          solid(-1.98 + i * e, e / 2 + j * e, -0.82 + k * e);
        const nx = Math.ceil(3.96 / e);
        const ny = Math.ceil(2.8 / e);
        const nz = Math.ceil(2 / e);
        const full = new Uint8Array((nx + 2) * (ny + 2) * (nz + 2));
        const id = (i: number, j: number, k: number) =>
          (i + 1) * (ny + 2) * (nz + 2) + (j + 1) * (nz + 2) + k + 1;
        const all: [Piece, number][] = [];
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < ny; j++)
            for (let k = 0; k < nz; k++) {
              const it = at(i, j, k);
              if (!it) continue;
              full[id(i, j, k)] = 1;
              all.push([it, id(i, j, k)]);
            }
        const dx = (ny + 2) * (nz + 2);
        const dy = nz + 2;
        // Only what can be seen: skip what others cover, and the back.
        return all
          .filter(
            ([, k]) =>
              !full[k + 1] || !full[k + dy] || !full[k + dx] || !full[k - dx],
          )
          .map(([it]) => ({
            ...it,
            p: [it.p[0], it.p[1] - 1.38, it.p[2]] as V3,
            s: it.s.map((v) => v * 0.95) as V3,
            d: (it.p[1] / 2.8) * 0.75 + rnd() * 0.25,
          }));
      };
      return pack(n, fit(make, 0.058, n - LOOSE), 3.96, 2.78, {
        loose: LOOSE,
      });
    }

    /* A page on a phone, and the enquiries it brings. */
    case "phone": {
      const W = 1.9;
      const H = 3.9;
      const screen: Block[] = [
        [0.07, 0.035, 0.93, 0.965, bone, 0.36],
        [0.36, 0.045, 0.64, 0.068, black, 0.42],
        [0.14, 0.095, 0.2, 0.12, orange, 0.44],
        [0.68, 0.1, 0.86, 0.113, black, 0.42],
        [0.14, 0.16, 0.86, 0.47, orange, 0.46],
        [0.2, 0.2, 0.74, 0.232, bone, 0.56],
        [0.2, 0.248, 0.62, 0.28, bone, 0.56],
        [0.2, 0.37, 0.6, 0.43, black, 0.66, [0, 0, 0, 0.16]],
        [0.14, 0.51, 0.48, 0.65, steel, 0.42],
        [0.52, 0.51, 0.86, 0.65, grey, 0.42],
        [0.14, 0.685, 0.8, 0.7, black, 0.4],
        [0.14, 0.72, 0.66, 0.735, black, 0.4],
        [0.14, 0.8, 0.86, 0.9, black, 0.46],
        [0.2, 0.835, 0.5, 0.865, bone, 0.54],
      ];
      const make = (e: number) => {
        const out: Piece[] = [];
        const nx = Math.round(W / e);
        const ny = Math.round(H / e);
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++) {
            const u = (i + 0.5) / nx;
            const v = (j + 0.5) / ny;
            const dx = Math.max(0, Math.abs(u - 0.5) * W - (W / 2 - 0.3));
            const dy = Math.max(0, Math.abs(v - 0.5) * H - (H / 2 - 0.3));
            if (Math.hypot(dx, dy) > 0.3) continue;
            let c = black;
            let up = 0.42;
            let f: V4 | undefined;
            for (const b of screen)
              if (u > b[0] && v > b[1] && u < b[2] && v < b[3]) {
                c = b[4];
                up = b[5];
                f = b[6];
              }
            out.push({
              p: [(u - 0.5) * W - 0.45, (0.5 - v) * H, up / 2 - 0.2],
              s: [(W / nx) * 0.94, (H / ny) * 0.94, up],
              c,
              f,
              d: v * 0.6 + rnd() * 0.3,
            });
          }
        [1.12, 0.36, -0.4].forEach((y, i) => {
          const f: V4 = [-i * 0.8, 0.05, 0, 0.12];
          const x = 0.62 + i * 0.1;
          out.push(
            ...slab(e, [x, y - 0.27, x + 1.15, y + 0.27], 0.42, 0.2, bone, f),
            ...slab(
              e,
              [x + 0.12, y - 0.13, x + 0.38, y + 0.13],
              0.5,
              0.22,
              orange,
              f,
            ),
            ...slab(
              e,
              [x + 0.48, y + 0.04, x + 1.02, y + 0.11],
              0.48,
              0.2,
              black,
              f,
            ),
            ...slab(
              e,
              [x + 0.48, y - 0.12, x + 0.84, y - 0.05],
              0.48,
              0.2,
              steel,
              f,
            ),
          );
        });
        return out;
      };
      return pack(n, fit(make, 0.034, n - LOOSE), 3.2, H, { loose: LOOSE });
    }

    /* Machinery cut to measure: every tooth meets its gap. */
    case "gears": {
      const turn = 0.5;
      const make = (e: number) => {
        const out: Piece[] = [];
        const gear = (
          cx: number,
          cy: number,
          R: number,
          teeth: number,
          phase: number,
          w: number,
          c: V3,
          hub: V3,
        ) => {
          const f: V4 = [cx, cy, w, 0];
          const add = (
            r: number,
            a: number,
            wide: number,
            deep_: number,
            ink: V3,
          ) =>
            out.push({
              p: [cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0],
              s: [e * 0.93, wide * 0.93, deep_],
              c: ink,
              q: [0, 0, Math.sin(a / 2), Math.cos(a / 2)],
              f,
              d: (r / R) * 0.5 + rnd() * 0.4,
            });
          const inner = R - 0.15;
          const rings = Math.round((inner - 0.17) / e);
          for (let k = 0; k < rings; k++) {
            const r = 0.17 + (k + 0.5) * ((inner - 0.17) / rings);
            const m = Math.round((6.283 * r) / e);
            const t = r / inner;
            const boss = r < 0.36;
            const web = !boss && t < 0.8;
            for (let i = 0; i < m; i++) {
              const a = ((i + (k % 2) * 0.5) / m) * 6.283;
              // Round windows lighten the body.
              const holes = R > 1 ? 6 : 5;
              const step = 6.283 / holes;
              const b = ((((a - phase) % step) + step) % step) - step / 2;
              const mid = 0.36 + (inner * 0.8 - 0.36) / 2;
              const hole = Math.hypot(r * Math.sin(b), r * Math.cos(b) - mid);
              if (web && hole < (inner * 0.8 - 0.36) * 0.36) continue;
              add(
                r,
                a,
                (6.283 * r) / m,
                boss ? 0.72 : web ? 0.3 : 0.5,
                boss ? hub : c,
              );
            }
          }
          const out2 = R + 0.13;
          const rows = Math.round((out2 - inner) / e);
          for (let g = 0; g < teeth; g++) {
            const a0 = phase + (g / teeth) * 6.283;
            for (let k = 0; k < rows; k++) {
              const r = inner + (k + 0.5) * ((out2 - inner) / rows);
              const half =
                (1.62 / teeth) * (1 - 0.42 * smooth(k / rows, 0.2, 1));
              const m = Math.max(2, Math.round((2 * half * r) / e));
              for (let i = 0; i < m; i++)
                add(
                  r,
                  a0 - half + ((i + 0.5) / m) * 2 * half,
                  (2 * half * r) / m,
                  0.5,
                  c,
                );
            }
          }
        };
        const size = 0.0893; // radius per tooth
        const [A, B, C] = [14, 9, 7];
        const a1 = [-0.72, -0.1];
        const ab = 0.42;
        const ac = 2.0;
        const link = (dir: number, teeth: number) => {
          const d = (A + teeth) * size;
          return [a1[0] + Math.cos(dir) * d, a1[1] + Math.sin(dir) * d];
        };
        const mesh = (dir: number, teeth: number) => {
          const pa = 6.283185 / A;
          const lag = ((((dir - ab) % pa) + pa) % pa) / pa;
          return dir + Math.PI + ((lag + 0.5) * 6.283185) / teeth;
        };
        const b1 = link(ab, B);
        const c1 = link(ac, C);
        gear(a1[0], a1[1], A * size, A, ab, turn, orange, black);
        gear(
          b1[0],
          b1[1],
          B * size,
          B,
          mesh(ab, B),
          (-turn * A) / B,
          bone,
          orange,
        );
        gear(
          c1[0],
          c1[1],
          C * size,
          C,
          mesh(ac, C),
          (-turn * A) / C,
          steel,
          black,
        );
        return out;
      };
      const list = fit(make, 0.04, Math.min(n - LOOSE, 7600));
      return pack(n, list, 4.1, 3.7, { loose: LOOSE });
    }

    /* Someone searching, and you as the first answer. */
    case "lens": {
      const make = (e: number) => {
        const c: [number, number] = [-0.35, 0.42];
        const a = -Math.PI / 4;
        const on = (r: number): [number, number] => [
          c[0] + Math.cos(a) * r,
          c[1] + Math.sin(a) * r,
        ];
        const out = [
          ...ring(e, c, 1.22, 0.19, () => orange),
          ...bar(e, on(1.36), on(1.72), 0.13, () => steel),
          ...bar(
            e,
            on(1.7),
            on(2.95),
            0.2,
            (t) => (t < 0.08 ? orange : black),
            0.25,
          ),
        ];
        const rows: [number, number, V3][] = [
          [0.5, 0.86, orange],
          [0.06, 0.62, steel],
          [-0.32, 0.72, steel],
          [-0.7, 0.4, steel],
        ];
        const m = Math.round(2.1 / e);
        for (let j = 0; j < m; j++)
          for (let i = 0; i < m; i++) {
            const x = -1.05 + (i + 0.5) * (2.1 / m);
            const y = -1.05 + (j + 0.5) * (2.1 / m);
            if (Math.hypot(x, y) > 1.05) continue;
            let ink = bone;
            let up = 0.1;
            let f: V4 | undefined;
            rows.forEach(([ry, half, tone], k) => {
              const tall = k ? 0.1 : 0.19;
              if (Math.abs(y - ry) < tall && Math.abs(x) < half) {
                ink = tone;
                up = k ? 0.2 : 0.42;
                if (!k) f = [0, 0, 0, 0.14];
              }
              if (!k && Math.abs(y - ry) < 0.06 && x > -0.45 && x < 0.3) {
                ink = bone;
                up = 0.52;
              }
            });
            out.push({
              p: [c[0] + x, c[1] + y, up / 2 - 0.12],
              s: [(2.1 / m) * 0.94, (2.1 / m) * 0.94, up],
              c: ink,
              f,
            });
          }
        return out;
      };
      return pack(n, fit(make, 0.045, n - LOOSE), 3.6, 3.7, { loose: LOOSE });
    }

    /* The key: when we finish, it is yours. */
    case "key": {
      const make = (e: number) => [
        ...ring(e, [-1.42, 0], 0.66, 0.2, () => bone),
        ...ring(e, [-0.5, 0], 0.27, 0.09, () => black),
        ...bar(e, [-0.6, 0], [2.15, 0], 0.17, (t) =>
          t > 0.05 && t < 0.13 ? black : bone,
        ),
        ...bar(e, [-0.42, 0], [-0.22, 0], 0.27, () => black),
        ...slab(e, [1.12, -0.78, 1.34, -0.1], 0, 0.26, bone),
        ...slab(e, [1.44, -0.58, 1.64, -0.1], 0, 0.26, bone),
        ...slab(e, [1.74, -0.86, 2.04, -0.1], 0, 0.26, bone),
      ];
      const list = fit(make, 0.045, n - 110).filter(
        (it) => it.p[0] < -0.62 || it.p[0] > -0.42 || Math.abs(it.p[1]) < 0.4,
      );
      return pack(n, list, 4.5, 1.9, { loose: 110, crumb: 0.8 });
    }

    case "quotes":
      return lettering(n, font, "“", 0.9, () => ({ c: orange }));
    case "question":
      return lettering(n, font, "?", 0.62, (x, y) => ({
        c: orange,
        d: 0.5 + y * 0.15 + rnd() * 0.3,
        f: y < -1.4 ? [0, 0.12, 0, 0] : undefined,
      }));
    case "check":
      return silhouette(
        n,
        4,
        3,
        0.7,
        (g, w, h) => {
          g.strokeStyle = "#fff";
          g.lineWidth = w * 0.17;
          g.lineCap = g.lineJoin = "round";
          g.beginPath();
          g.moveTo(w * 0.11, h * 0.55);
          g.lineTo(w * 0.38, h * 0.85);
          g.lineTo(w * 0.89, h * 0.15);
          g.stroke();
        },
        () => ({ c: orange }),
        LOOSE,
      );
    case "wordmark": {
      const ruler = wideCanvas();
      const g = ruler.getContext("2d")!;
      g.font = wideFace(400, font);
      g.letterSpacing = "-14px";
      const wide = (text: string) => g.measureText(text).width;
      // Two lines where the screen is tall. The dot is the orange one.
      const cut = tall
        ? wide("Soft") / wide("Lumar")
        : wide("LumarSoft") / wide("LumarSoft.");
      ruler.remove();
      return lettering(
        n,
        font,
        tall ? "Lumar\nSoft." : "LumarSoft.",
        0.62,
        (x, y) =>
          x / 4 + 0.5 > cut - 0.002 && (!tall || y < 0)
            ? { c: orange, f: [0, 0.05, 0, 0.05] }
            : { c: bone },
        50,
      );
    }
  }
}

/** A picture as a mosaic: darker areas stand out a little more. */
export function mosaic(
  n: number,
  w: number,
  aspect: number,
  img: HTMLCanvasElement,
) {
  const { cols, rows } = gridOf(n, aspect);
  const h = w / aspect;
  const cv = document.createElement("canvas");
  cv.width = cols;
  cv.height = rows;
  const g = cv.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, cols, rows);
  const px = g.getImageData(0, 0, cols, rows).data;
  const col = new THREE.Color();
  const list: Piece[] = [];
  for (let i = 0; i < cols * rows; i++) {
    const u = ((i % cols) + 0.5) / cols;
    const v = (Math.floor(i / cols) + 0.5) / rows;
    col.setRGB(
      px[i * 4] / 255,
      px[i * 4 + 1] / 255,
      px[i * 4 + 2] / 255,
      THREE.SRGBColorSpace,
    );
    const l = col.r * 0.3 + col.g * 0.6 + col.b * 0.1;
    const up = 0.12 + (1 - l) * 0.14;
    list.push({
      p: [(u - 0.5) * w, (0.5 - v) * h, up * 0.5 - 0.13],
      s: [(w / cols) * 0.95, (h / rows) * 0.95, up],
      c: [col.r, col.g, col.b],
      d: (u * 0.7 + v * 0.3) * 0.75 + rnd() * 0.25,
    });
  }
  return pack(n, list, w, h, { even: true });
}
