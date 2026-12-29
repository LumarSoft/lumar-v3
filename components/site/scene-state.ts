// Shared state between the WebGL particle scene and the sections that drive it.
// Kept free of three.js so sections can import it without pulling the library.

/** Builds a shape as x, y, z, alpha per particle, in CSS pixels from the viewport center (y up). */
export type ShapeFactory = (
  count: number,
  width: number,
  height: number,
) => Float32Array;

export type Rect = { x: number; y: number; w: number; h: number };

/**
 * Shapes the particles travel through, in order. The hero moves `t` from the
 * cloud to the blueprint to loose dust; the chapters then add `chapter`, one
 * sculpture per scene, and let go again at the end.
 */
export const TRACK = [
  "nebula",
  "window",
  "dust",
  "sculpt0",
  "sculpt1",
  "sculpt2",
  "sculpt3",
  "sculpt4",
  "dust",
] as const;

export const scene = {
  factories: {} as Record<string, ShapeFactory>,
  /** Hero progress: 0 = nebula, 1 = window, 2 = dust. */
  t: 0,
  /** Chapter progress: 0 = not started, 1..5 = sculptures, 6 = released. */
  chapter: 0,
  /** Overall opacity; sections with light backgrounds fade the particles out. */
  alpha: 1,
  /** Bumped whenever shapes must be rebuilt (new factory, layout change). */
  version: 0,
  register(name: string, factory: ShapeFactory) {
    this.factories[name] = factory;
    this.version++;
  },
  invalidate() {
    this.version++;
  },
};

function rand(seed: number) {
  // Deterministic pseudo-random, so shapes are stable across rebuilds.
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function gauss(seed: number) {
  const u = Math.max(1e-6, rand(seed));
  const v = rand(seed + 0.5);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** The idea: a loose cloud of light, off to the side of the headline. */
export const nebula: ShapeFactory = (count, w, h) => {
  const out = new Float32Array(count * 4);
  const narrow = w < 900;
  const cx = narrow ? 0 : w * 0.22;
  const cy = narrow ? -h * 0.16 : -h * 0.02;
  const R = Math.min(w, h) * (narrow ? 0.34 : 0.4);
  const lobes = [
    [0, 0, 1],
    [0.55, 0.3, 0.62],
    [-0.5, -0.28, 0.7],
    [0.2, -0.55, 0.45],
  ];
  for (let i = 0; i < count; i++) {
    const lobe = lobes[i % lobes.length];
    const halo = i % 9 === 0;
    const spread = halo ? 2.3 : 1;
    const j = i * 4;
    out[j] = cx + (lobe[0] + gauss(i + 1) * 0.36 * lobe[2] * spread) * R;
    out[j + 1] = cy + (lobe[1] + gauss(i + 2.3) * 0.3 * lobe[2] * spread) * R;
    out[j + 2] = gauss(i + 5.7) * R * 0.55;
    out[j + 3] = halo ? 0.25 + rand(i + 9) * 0.3 : 0.35 + rand(i + 3) * 0.65;
  }
  return out;
};

/** Ambient dust across the whole viewport; most particles rest invisible. */
export const dust: ShapeFactory = (count, w, h) => {
  const out = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const j = i * 4;
    out[j] = (rand(i + 0.11) - 0.5) * w * 1.3;
    out[j + 1] = (rand(i + 0.47) - 0.5) * h;
    out[j + 2] = (rand(i + 0.83) - 0.65) * 900;
    out[j + 3] = i % 14 === 0 ? 0.25 + rand(i + 0.2) * 0.6 : 0;
  }
  return out;
};

/** A blueprint: particles laid along the edges of real layout boxes. */
export function outline(rects: Rect[]): ShapeFactory {
  return (count, w, h) => {
    const out = new Float32Array(count * 4);
    if (!rects.length) return nebula(count, w, h);
    const lengths = rects.map((r) => 2 * (r.w + r.h));
    const total = lengths.reduce((a, b) => a + b, 0);
    let i = 0;
    rects.forEach((r, k) => {
      const last = k === rects.length - 1;
      const n = last ? count - i : Math.round((lengths[k] / total) * count);
      const per = lengths[k];
      for (let q = 0; q < n && i < count; q++, i++) {
        let d = ((q + rand(i) * 0.9) / n) * per;
        let x: number;
        let y: number;
        if (d < r.w) {
          x = r.x + d;
          y = r.y;
        } else if ((d -= r.w) < r.h) {
          x = r.x + r.w;
          y = r.y + d;
        } else if ((d -= r.h) < r.w) {
          x = r.x + r.w - d;
          y = r.y + r.h;
        } else {
          x = r.x;
          y = r.y + r.h - (d - r.w);
        }
        const j = i * 4;
        out[j] = x - w / 2 + (rand(i + 0.3) - 0.5) * 0.8;
        out[j + 1] = -(y - h / 2) + (rand(i + 0.6) - 0.5) * 0.8;
        out[j + 2] = (rand(i + 0.9) - 0.5) * 6;
        out[j + 3] = 0.55 + rand(i + 0.4) * 0.45;
      }
    });
    return out;
  };
}

/** Layout box of `node` relative to `root`, ignoring any CSS transform in between. */
export function layoutRect(node: HTMLElement, root: HTMLElement): Rect {
  let x = 0;
  let y = 0;
  let el: HTMLElement | null = node;
  while (el && el !== root) {
    x += el.offsetLeft;
    y += el.offsetTop;
    el = el.offsetParent as HTMLElement | null;
  }
  return { x, y, w: node.offsetWidth, h: node.offsetHeight };
}

/** Where the chapter sculptures stand: beside the text on wide screens, above it on narrow ones. */
export function sculptPlace(w: number, h: number) {
  const narrow = w < 900;
  return {
    x: narrow ? 0 : w * 0.23,
    y: narrow ? h * 0.19 : 0,
    size: narrow ? Math.min(w * 0.66, h * 0.32) : Math.min(w * 0.38, h * 0.6),
  };
}

/**
 * A solid figure made of particles: whatever `draw` paints on a 100 × 100
 * canvas is extruded into a slab, with points on both faces and on the walls.
 */
export function sculpture(
  draw: (g: CanvasRenderingContext2D, font: string) => void,
): ShapeFactory {
  return (count, w, h) => {
    const R = 220;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = R;
    const g = canvas.getContext("2d", { willReadFrequently: true });
    if (!g) return dust(count, w, h);
    g.fillStyle = g.strokeStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = g.lineCap = "round";
    g.scale(R / 100, R / 100);
    const root = document.querySelector(".lm") ?? document.body;
    draw(g, getComputedStyle(root).fontFamily);

    const data = g.getImageData(0, 0, R, R).data;
    const on = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < R && y < R && data[(y * R + x) * 4 + 3] > 110;
    const fill: number[] = [];
    const edge: number[] = [];
    for (let y = 0; y < R; y++) {
      for (let x = 0; x < R; x++) {
        if (!on(x, y)) continue;
        fill.push(x, y);
        if (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1))
          edge.push(x, y);
      }
    }
    if (!fill.length) return dust(count, w, h);

    const place = sculptPlace(w, h);
    const k = place.size / R;
    const depth = place.size * 0.2;
    const out = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const wall = edge.length > 0 && rand(i + 0.7) < 0.42;
      const src = wall ? edge : fill;
      const q = Math.floor(rand(i + 0.13) * (src.length / 2)) * 2;
      const j = i * 4;
      out[j] = place.x + (src[q] + rand(i + 0.31) - R / 2) * k;
      out[j + 1] = place.y - (src[q + 1] + rand(i + 0.59) - R / 2) * k;
      out[j + 2] = wall
        ? (rand(i + 0.91) - 0.5) * depth
        : (rand(i + 0.37) < 0.5 ? -0.5 : 0.5) * depth;
      out[j + 3] = wall
        ? 0.55 + rand(i + 0.2) * 0.4
        : 0.8 + rand(i + 0.4) * 0.4;
    }
    return out;
  };
}

scene.factories.nebula = nebula;
scene.factories.dust = dust;
