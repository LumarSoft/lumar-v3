import * as THREE from "three";
import { gsap } from "gsap";
import { createStudio, type Look } from "./studio";
import { TONE, type SceneId, type Tone } from "./scenes";
import {
  buildShape,
  INKS,
  mosaic,
  rnd,
  type Shape,
  type ShapeName,
} from "./shapes";

/*
 * The lead of the landing: thousands of solid pieces that build one figure per
 * scene. The scroll decides when a scene starts; every move then plays on its
 * own clock, start to end.
 */

/** A figure, seconds to build it, how much pieces overtake each other, how far they fly. */
type Step = [ShapeName, number, number, number];
type Scene = {
  word: string;
  /** On wide screens the text takes the whole height, so there is no word. */
  hush?: boolean;
  steps: Step[];
  /** Center and width of the figure next to its text, in screen widths. */
  wide: [number, number];
  /** Width of the figure on tall screens, over its text. */
  tall: number;
  /** Resting turn, and how far it sways. */
  turn: [number, number, number];
  sway: number;
  /** Rests on the floor instead of floating. */
  stands?: boolean;
  /** Faces the visitor: dragging only tilts it. */
  front?: boolean;
  look?: Partial<Look>;
};

/** Where the page leaves room on screen, in pixels from the top. */
export type Room = {
  top: number;
  bottom: number;
  /** Where the text of the scene starts. */
  text: number;
  /** Short and wide: text on the left, figure on the right, no word. */
  side: boolean;
  /** The page already holds a place for the word: its size and baseline. */
  word?: { em: number; line: number };
};

const TONES: Record<Tone, Omit<Look, "word" | "wordAt">> = {
  ink: {
    bg: "#0b0b0c",
    glow: "#6b2a07",
    radius: 0.62,
    wordColor: "#f4f1ea",
    mirror: 0.5,
    vignette: 0.5,
    wallShade: 0.4,
    floorShade: 0.45,
    rim: 290,
    key: 2.3,
    env: 0.72,
  },
  bone: {
    bg: "#e9e4d9",
    glow: "#fbf8f1",
    radius: 0.9,
    wordColor: "#bfb299",
    mirror: 0.25,
    vignette: 0.2,
    wallShade: 0.12,
    floorShade: 0.18,
    rim: 60,
    key: 2.6,
    env: 0.85,
  },
  orange: {
    bg: "#b5420a",
    glow: "#ff7d1f",
    radius: 0.72,
    wordColor: "#f4f1ea",
    mirror: 0.3,
    vignette: 0.3,
    wallShade: 0.3,
    floorShade: 0.42,
    rim: 90,
    key: 2.4,
    env: 0.8,
  },
};

export const SCENES: Record<SceneId, Scene> = {
  hero: {
    word: "construimos",
    steps: [["dot", 2.2, 0.7, 1]],
    wide: [0.19, 0.46],
    tall: 0.68,
    turn: [0, 0, 0],
    sway: 0,
  },
  listen: {
    word: "escuchamos",
    steps: [["bubble", 1.9, 0.7, 1]],
    wide: [-0.2, 0.42],
    tall: 0.84,
    turn: [0.04, 0.34, 0],
    sway: 0.14,
  },
  plan: {
    word: "desde cero",
    steps: [
      ["plan", 1.7, 0.7, 0.9],
      ["screen", 1.9, 2.2, 0.12],
    ],
    wide: [0.2, 0.5],
    tall: 0.9,
    turn: [-0.14, -0.3, 0],
    sway: 0.08,
    front: true,
  },
  dates: {
    word: "en fecha",
    steps: [
      ["month", 1.7, 0.7, 0.9],
      ["monthDone", 2.8, 5, 0.06],
    ],
    wide: [-0.21, 0.42],
    tall: 0.84,
    turn: [-0.04, 0.26, 0],
    sway: 0.08,
    front: true,
  },
  shop: {
    word: "vendé",
    steps: [["shop", 2, 0.9, 1]],
    wide: [0.2, 0.44],
    tall: 0.82,
    turn: [0, -0.46, 0],
    sway: 0.12,
    stands: true,
    front: true,
  },
  phone: {
    word: "consultas",
    steps: [["phone", 1.8, 0.8, 1]],
    wide: [0.2, 0.4],
    tall: 0.8,
    turn: [0.02, -0.36, 0.05],
    sway: 0.12,
    front: true,
  },
  gears: {
    word: "a medida",
    steps: [["gears", 1.9, 0.8, 1]],
    wide: [0.2, 0.44],
    tall: 0.86,
    turn: [-0.12, -0.4, 0],
    sway: 0.12,
  },
  lens: {
    word: "aparecé",
    steps: [["lens", 1.8, 0.8, 1]],
    wide: [0.2, 0.42],
    tall: 0.8,
    turn: [-0.08, -0.32, 0],
    sway: 0.16,
  },
  cases: {
    word: "funcionando",
    steps: [],
    wide: [0.172, 0.585],
    tall: 0.92,
    turn: [0, -0.1, 0],
    sway: 0,
    front: true,
    look: { radius: 0.8, glow: "#43200c" },
  },
  key: {
    word: "es tuyo",
    steps: [["key", 2, 0.9, 1.1]],
    wide: [0.175, 0.54],
    tall: 0.94,
    turn: [0.24, -0.3, 0.3],
    sway: 0.5,
  },
  team: {
    word: "somos tres",
    steps: [],
    wide: [-0.2, 0.5],
    tall: 0.92,
    turn: [0, 0.12, 0],
    sway: 0,
    front: true,
  },
  voices: {
    word: "lo dicen ellos",
    steps: [["quotes", 1.8, 0.7, 1]],
    wide: [-0.28, 0.3],
    tall: 0.5,
    turn: [0.05, 0.42, 0],
    sway: 0.2,
  },
  faq: {
    word: "preguntá",
    hush: true,
    steps: [["question", 1.8, 0.8, 1]],
    wide: [-0.27, 0.34],
    tall: 0.5,
    turn: [0, 0.4, 0],
    sway: 0.3,
  },
  contact: {
    word: "contanos",
    steps: [["dot", 2, 0.7, 1]],
    wide: [-0.24, 0.36],
    tall: 0.6,
    turn: [0, 0, 0],
    sway: 0,
  },
  sent: {
    word: "contanos",
    steps: [["check", 1.6, 0.8, 1]],
    wide: [-0.25, 0.36],
    tall: 0.6,
    turn: [0, 0.4, 0],
    sway: 0.3,
  },
  footer: {
    word: "",
    steps: [["wordmark", 2, 1, 1]],
    wide: [0, 0.93],
    tall: 0.9,
    turn: [0, 0, 0],
    sway: 0.05,
    front: true,
    look: { radius: 0.9, key: 3.4, env: 0.95 },
  },
};

const PICTURE_W = 4.7;
const PICTURE_RATIO = 1.6;

/* ─── The pieces ───────────────────────────────────────────── */

const GLSL = `
  attribute vec3 p0,p1,s0,s1,c0,c1,rd; attribute vec4 q0,q1,f0,f1;
  uniform float uT,uSpread,uTime,uWave,uSwirl,uPush; uniform vec3 uPtr; uniform vec4 uHit;
  varying vec3 vPC; varying float vRd;
  vec3 qrot(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
  vec4 qmul(vec4 a, vec4 b){ return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz)); }
  float prog(){ float t=clamp(uT*(1.+uSpread)-rd.x*uSpread,0.,1.); return t*t*t*(t*(t*6.-15.)+10.); }
  vec3 liveP(vec3 p, vec4 f){
    if(abs(f.z)>.001){ float a=uTime*f.z,c=cos(a),s=sin(a); vec2 d=p.xy-f.xy; p.xy=f.xy+vec2(c*d.x-s*d.y,s*d.x+c*d.y); }
    else { float b=max(0.,sin(uTime*2.4+f.x)); b*=b; p.y+=f.y*b; p.z+=f.w*b; }
    return p; }
  vec4 liveQ(vec4 q, vec4 f){ if(abs(f.z)<.001) return q; float a=uTime*f.z*.5; return qmul(vec4(0.,0.,sin(a),cos(a)),q); }
  float ripple(vec3 p){ if(uHit.w<0.) return 0.; float x=(length(p-uHit.xyz)-uHit.w*4.2)*2.; return exp(-x*x)*exp(-uHit.w*1.5); }
  vec4 pieceQ(float t){ vec4 a=liveQ(q0,f0), b=liveQ(q1,f1); if(dot(a,b)<0.) b=-b; vec4 q=normalize(mix(a,b,t));
    float an=sin(t*3.14159)*(rd.y-.5)*7.*min(1.,uSwirl*1.4)+ripple(mix(p0,p1,t))*(rd.z-.5)*5.;
    vec3 ax=normalize(rd-.5+vec3(.01)); return normalize(qmul(q,vec4(ax*sin(an*.5),cos(an*.5)))); }
  vec3 pieceP(float t){ vec3 p=mix(liveP(p0,f0),liveP(p1,f1),t); float a=sin(t*3.14159);
    p+=a*uSwirl*vec3(rd.y-.5,rd.z*.9-.1,rd.x-.2)*2.4;
    vec3 n=normalize(p+vec3(.0001));
    float w=sin(n.x*5.+uTime*1.1)*sin(n.y*4.-uTime*.8)*sin(n.z*5.+uTime*.6);
    p+=n*uWave*(w*.5+.16*max(0.,sin(uTime*.7+rd.z*40.)-.72)*3.);
    vec3 d=p-uPtr; float l=length(d*vec3(1.,1.,.6)); float k=smoothstep(1.15,0.,l)*uPush; p+=normalize(d+vec3(0.,0.,.35))*k*.7;
    float r=ripple(p); p+=(normalize(p-uHit.xyz+vec3(.001))*.55+vec3(0.,0.,.8)*(.4+rd.z))*r*.8;
    return p; }
  vec3 body(vec3 s){ float b=min(s.x,min(s.y,s.z))*BEVEL; return sign(position)*(.5*s-b*(1.-abs(normal))); }`;

type Uniforms = Record<string, THREE.IUniform>;

function patch<T extends THREE.Material>(
  mat: T,
  uniforms: Uniforms,
  bevel: number,
  depth = false,
) {
  mat.defines = { ...mat.defines, BEVEL: bevel.toFixed(3) };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${GLSL}`)
      .replace(
        "#include <beginnormal_vertex>",
        "float pt=prog(); vec4 pq=pieceQ(pt); vec3 objectNormal = qrot(pq, normal);",
      )
      .replace(
        "#include <begin_vertex>",
        `${depth ? "float pt=prog(); vec4 pq=pieceQ(pt);" : ""} vPC=mix(c0,c1,smoothstep(.2,.8,pt)); vRd=rd.y; vec3 transformed = pieceP(pt)+qrot(pq, body(mix(s0,s1,pt)));`,
      );
    if (depth) return;
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vPC; varying float vRd;",
      )
      .replace("#include <color_fragment>", "diffuseColor.rgb *= vPC;")
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor = roughness*(.7+vRd*.6);",
      );
  };
  mat.customProgramCacheKey = () => `piece-${bevel}-${depth}`;
  return mat;
}

/** A box whose rounded edges keep their width however it is stretched. */
function pieceGeometry(bevel: boolean) {
  const pos: number[] = [];
  const nor: number[] = [];
  const at = new Map<string, number>();
  for (let a = 0; a < 3; a++)
    for (const s of [-1, 1])
      for (const u of [-1, 1])
        for (const v of [-1, 1]) {
          const c = [0, 0, 0];
          c[a] = s;
          c[(a + 1) % 3] = u;
          c[(a + 2) % 3] = v;
          const n = [0, 0, 0];
          n[a] = s;
          at.set(`${a}|${c}`, pos.length / 3);
          pos.push(...c.map((k) => k * 0.5));
          nor.push(...n);
        }
  const index: number[] = [];
  const point = (i: number) =>
    new THREE.Vector3(
      ...([0, 1, 2].map(
        (k) => pos[i * 3 + k] - (nor[i * 3 + k] ? 0 : pos[i * 3 + k] * 0.2),
      ) as [number, number, number]),
    );
  const tri = (i: number, j: number, k: number) => {
    const [a, b, c] = [point(i), point(j), point(k)];
    const out = b
      .clone()
      .sub(a)
      .cross(c.clone().sub(a))
      .dot(a.clone().add(b).add(c));
    index.push(i, ...(out > 0 ? [j, k] : [k, j]));
  };
  const quad = (i: number, j: number, k: number, l: number) => {
    tri(i, j, k);
    tri(i, k, l);
  };
  const id = (face: number, c: number[]) => at.get(`${face}|${c}`)!;
  const corner = (a: number, s: number, b: number, u: number, v: number) => {
    const c = [0, 0, 0];
    c[a] = s;
    c[b] = u;
    c[3 - a - b] = v;
    return c;
  };
  for (let a = 0; a < 3; a++)
    for (const s of [-1, 1]) {
      const b = (a + 1) % 3;
      quad(
        id(a, corner(a, s, b, -1, -1)),
        id(a, corner(a, s, b, 1, -1)),
        id(a, corner(a, s, b, 1, 1)),
        id(a, corner(a, s, b, -1, 1)),
      );
    }
  if (bevel) {
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [0, 2],
    ])
      for (const s of [-1, 1])
        for (const u of [-1, 1]) {
          const lo = corner(a, s, b, u, -1);
          const hi = corner(a, s, b, u, 1);
          quad(id(a, lo), id(b, lo), id(b, hi), id(a, hi));
        }
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        for (const z of [-1, 1])
          tri(id(0, [x, y, z]), id(1, [x, y, z]), id(2, [x, y, z]));
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(index);
  return g;
}

/* ─── Pictures ─────────────────────────────────────────────── */

export type Picture = { src: string; bar?: string; focusY?: number };

/** A capture set in a browser window, or a photo, at one shared size. */
async function drawPicture({ src, bar, focusY = 0 }: Picture, font: string) {
  const im = new Image();
  im.src = src;
  await im.decode();
  const w = 1400;
  const h = w / PICTURE_RATIO;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const g = cv.getContext("2d")!;
  const top = bar ? 46 : 0;
  const k = Math.max(w / im.width, (h - top) / im.height);
  g.fillStyle = "#fff";
  g.fillRect(0, 0, w, h);
  g.imageSmoothingQuality = "high";
  g.drawImage(
    im,
    (w - im.width * k) / 2,
    top + (h - top - im.height * k) * focusY,
    im.width * k,
    im.height * k,
  );
  if (bar) {
    g.fillStyle = "#161617";
    g.fillRect(0, 0, w, top);
    ["#f97316", "#4a4a4d", "#4a4a4d"].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(28 + i * 23, top / 2, 6.5, 0, 7);
      g.fill();
    });
    g.fillStyle = "#b5b0a8";
    g.font = `500 19px ${font}, sans-serif`;
    g.fillText(bar, 110, 30);
  }
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return { canvas: cv, map };
}

/* ─── The stage ────────────────────────────────────────────── */

export type Stage = ReturnType<typeof createStage>;

const ARRAYS = [
  ["p0", 3],
  ["p1", 3],
  ["s0", 3],
  ["s1", 3],
  ["c0", 3],
  ["c1", 3],
  ["q0", 4],
  ["q1", 4],
  ["f0", 4],
  ["f1", 4],
  ["rd", 3],
] as const;
type Key = (typeof ARRAYS)[number][0];

export function createStage(
  canvas: HTMLCanvasElement,
  grip: HTMLElement,
  opts: {
    font: string;
    still: boolean;
    cases: Picture[];
    team: Picture;
    /** Return true when the tap was handled and the pieces should not react. */
    onTap: (scene: SceneId) => boolean;
    /** What the page leaves free around the text of a scene. */
    room: (scene: SceneId) => Room;
    /** The browser took the 3D context away. */
    onLost: () => void;
  },
) {
  const { font, still } = opts;
  const small = window.matchMedia("(max-width: 760px)").matches;
  const S = createStudio(canvas, { font, small, still });
  const N = small ? 5120 : 10240;

  const A = {} as Record<Key, THREE.InstancedBufferAttribute>;
  for (const [k, size] of ARRAYS) {
    A[k] = new THREE.InstancedBufferAttribute(new Float32Array(N * size), size);
    A[k].setUsage(THREE.DynamicDrawUsage);
  }
  for (let i = 0; i < N * 3; i++) A.rd.array[i] = rnd();

  const U = {
    uT: { value: 1 },
    uSpread: { value: 0.7 },
    uTime: { value: 0 },
    uWave: { value: 0 },
    uSwirl: { value: 1 },
    uPush: { value: 0 },
    uPtr: { value: new THREE.Vector3(9, 9, 9) },
    uHit: { value: new THREE.Vector4(0, 0, 0, -1) },
  };
  const wire = (g: THREE.InstancedBufferGeometry) => {
    for (const [k] of ARRAYS) g.setAttribute(k, A[k]);
    g.instanceCount = N;
    return g;
  };
  const fine = new THREE.Mesh(
    wire(pieceGeometry(true)),
    patch(
      new THREE.MeshStandardMaterial({ roughness: 0.36, metalness: 0.06 }),
      U,
      0.15,
    ),
  );
  fine.customDepthMaterial = patch(
    new THREE.MeshDepthMaterial(),
    U,
    0.15,
    true,
  );
  fine.castShadow = fine.receiveShadow = true;
  // Same pieces without rounded edges, for the blurred reflection.
  const plain = new THREE.Mesh(
    wire(pieceGeometry(false)),
    patch(new THREE.MeshLambertMaterial(), U, 0),
  );
  plain.visible = false;
  fine.frustumCulled = plain.frustumCulled = false;
  const group = new THREE.Group();
  group.add(fine);
  if (S.mirrored) group.add(plain);
  const lift = new THREE.Group();
  lift.add(group);
  S.scene.add(lift);
  S.actors.push(fine);
  if (S.mirrored) S.proxies.push(plain);

  /* Once the pieces settle, each one resolves into the real picture. */
  const grid = {
    cols: Math.floor(Math.sqrt(N * PICTURE_RATIO)),
    rows: Math.floor(N / Math.floor(Math.sqrt(N * PICTURE_RATIO))),
  };
  const crisp = new THREE.Mesh(
    new THREE.PlaneGeometry(PICTURE_W, PICTURE_W / PICTURE_RATIO),
    new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        map: { value: null },
        r: { value: 0 },
        n: { value: new THREE.Vector2(grid.cols / 2, grid.rows / 2) },
      },
      vertexShader:
        "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `uniform sampler2D map; uniform float r; uniform vec2 n; varying vec2 v;
        float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
        void main(){ vec2 c=floor(v*n); float k=h(c)*.35+(c.x/n.x*.7+(1.-c.y/n.y)*.3)*.65;
          float a=smoothstep(k,k+.06,r*1.08); if(a<.01) discard; gl_FragColor=vec4(texture2D(map,v).rgb,a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment> }`,
    }),
  );
  crisp.position.z = 0.16;
  crisp.visible = false;
  const reveal = crisp.material.uniforms.r as { value: number };
  group.add(crisp);

  /* ── Figures, built the first time they are needed ── */
  const shapes = new Map<ShapeName, Shape>();
  const shape = (name: ShapeName) => {
    let s = shapes.get(name);
    if (!s) shapes.set(name, (s = buildShape(name, N, font, S.portrait)));
    return s;
  };
  type Loaded = { map: THREE.Texture; shape: Shape };
  const pictures = new Map<string, Promise<Loaded>>();
  const picture = (p: Picture) => {
    let job = pictures.get(p.src);
    if (!job) {
      job = drawPicture(p, font).then(({ canvas: cv, map }) => ({
        map,
        shape: mosaic(N, PICTURE_W, PICTURE_RATIO, cv),
      }));
      pictures.set(p.src, job);
      job.catch(() => pictures.delete(p.src));
    }
    return job;
  };

  let scene: SceneId | null = null;
  let current: Shape = shape("dot");
  let caseIndex = 0;
  let turnId = 0;
  let queue: gsap.core.Tween[] = [];
  let alive = true;
  let waiting: ReturnType<typeof setTimeout> | undefined;

  /** Freeze whatever is on screen as the start, and set where to go next. */
  function morph(T: Shape, dur: number, spread: number, swirl: number) {
    const a = (k: Key) => A[k].array as Float32Array;
    const [p0, p1, s0, s1, c0, c1] = (
      ["p0", "p1", "s0", "s1", "c0", "c1"] as const
    ).map(a);
    const [q0, q1, f0, f1, rd] = (["q0", "q1", "f0", "f1", "rd"] as const).map(
      a,
    );
    const time = U.uTime.value;
    const live = (
      p: Float32Array,
      q: Float32Array,
      f: Float32Array,
      i: number,
    ) => {
      const j = i * 3;
      const k = i * 4;
      const w = f[k + 2];
      if (Math.abs(w) > 0.001) {
        const an = time * w;
        const [c, s] = [Math.cos(an), Math.sin(an)];
        const dx = p[j] - f[k];
        const dy = p[j + 1] - f[k + 1];
        p[j] = f[k] + c * dx - s * dy;
        p[j + 1] = f[k + 1] + s * dx + c * dy;
        const [hc, hs] = [Math.cos(an / 2), Math.sin(an / 2)];
        const [x, y, z, r] = [q[k], q[k + 1], q[k + 2], q[k + 3]];
        q[k] = hc * x - hs * y;
        q[k + 1] = hc * y + hs * x;
        q[k + 2] = hc * z + hs * r;
        q[k + 3] = hc * r - hs * z;
      } else if (f[k + 1] || f[k + 3]) {
        const b = Math.max(0, Math.sin(time * 2.4 + f[k])) ** 2;
        p[j + 1] += f[k + 1] * b;
        p[j + 2] += f[k + 3] * b;
      }
    };
    const was = U.uSpread.value;
    for (let i = 0; i < N; i++) {
      const x = THREE.MathUtils.clamp(
        U.uT.value * (1 + was) - rd[i * 3] * was,
        0,
        1,
      );
      const t = x * x * x * (x * (x * 6 - 15) + 10);
      live(p0, q0, f0, i);
      live(p1, q1, f1, i);
      const k = i * 4;
      const flip =
        q0[k] * q1[k] +
          q0[k + 1] * q1[k + 1] +
          q0[k + 2] * q1[k + 2] +
          q0[k + 3] * q1[k + 3] <
        0
          ? -1
          : 1;
      for (let j = i * 3; j < i * 3 + 3; j++) {
        p0[j] += (p1[j] - p0[j]) * t;
        s0[j] += (s1[j] - s0[j]) * t;
        c0[j] += (c1[j] - c0[j]) * t;
      }
      for (let j = k; j < k + 4; j++) q0[j] += (q1[j] * flip - q0[j]) * t;
      rd[i * 3] = T.d[i];
    }
    f0.fill(0);
    p1.set(T.p);
    s1.set(T.s);
    c1.set(T.c);
    q1.set(T.q);
    f1.set(T.f);
    for (const k in A) A[k as Key].needsUpdate = true;
    U.uSpread.value = spread;
    U.uSwirl.value = swirl;
    current = T;
    gsap.killTweensOf(U.uT);
    U.uT.value = still ? 1 : 0;
    if (!still)
      gsap.to(U.uT, { value: 1, duration: dur, ease: "none", overwrite: true });
  }

  /* ── Placement ── */
  const home = new THREE.Vector3();
  /** A figure attached to a section that scrolls, and how firmly. */
  const drift = { px: 0, on: false, k: 0 };
  const spins = (id: SceneId) => SCENES[id].steps[0]?.[0] === "dot";

  /** How far a figure gets from its center once turned, at scale 1. */
  const reaches = new Map<string, [number, number, number, number]>();
  function reach(id: SceneId) {
    const name = `${id}|${S.portrait}`;
    const seen = reaches.get(name);
    if (seen) return seen;
    const it = SCENES[id];
    const out: [number, number, number, number] = [9, -9, 9, -9];
    const away = S.camera.position.z || 12;
    const [p, a, q] = [
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Quaternion(),
    ];
    const turns = (spins(id) ? [0] : [-1, 0, 1]).map((i) => {
      const [rx, ry, rz] = it.turn;
      const y = (S.portrait ? ry * 0.55 : ry) + i * (it.sway + 0.06);
      return new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, y, rz));
    });
    const add = (rx: number, ry: number) => {
      const k = away / (away - p.z);
      out[0] = Math.min(out[0], (p.x - rx) * k);
      out[1] = Math.max(out[1], (p.x + rx) * k);
      out[2] = Math.min(out[2], (p.y - ry) * k);
      out[3] = Math.max(out[3], (p.y + ry) * k);
    };
    const last = it.steps[it.steps.length - 1]?.[0];
    const T = last && shape(last);
    for (const turn of turns) {
      if (!T) {
        // A picture: its corners are enough.
        const [w, h] = [PICTURE_W / 2, PICTURE_W / PICTURE_RATIO / 2];
        for (const x of [-w, w])
          for (const y of [-h, h]) {
            p.set(x, y, 0.16).applyQuaternion(turn);
            add(0, 0);
          }
        continue;
      }
      for (let i = 0; i < T.solid; i += 3) {
        p.fromArray(T.p, i * 3).applyQuaternion(turn);
        q.fromArray(T.q, i * 4).premultiply(turn);
        let [rx, ry] = [0, 0];
        for (let j = 0; j < 3; j++) {
          a.set(0, 0, 0)
            .setComponent(j, T.s[i * 3 + j] / 2)
            .applyQuaternion(q);
          rx += Math.abs(a.x);
          ry += Math.abs(a.y);
        }
        add(rx, ry);
      }
    }
    // The dot breathes.
    if (spins(id)) out.forEach((v, i) => (out[i] = v + (i % 2 ? 0.1 : -0.1)));
    reaches.set(name, out);
    return out;
  }

  /** Shares the free room of the screen: the word first, the figure under it. */
  function arrange(id: SceneId) {
    const it = SCENES[id];
    const tall = S.portrait;
    const room = opts.room(id);
    const W = canvas.clientWidth || window.innerWidth;
    const H = canvas.clientHeight || window.innerHeight;
    const v = S.view(0.3);
    const unit = H / v.h;
    const gap = H * 0.022;
    const mute = tall ? false : it.hush || (room.side && !room.word);
    let word = mute ? "" : it.word;
    const m = S.measure(word || "o");
    let em = 0;
    let line = room.top;
    let top = room.top;
    if (word) {
      const high = m.up + m.down;
      em =
        room.word?.em ??
        Math.min(
          (W * 0.95) / m.wide,
          (H * (tall ? 0.15 : 0.2)) / high,
          tall ? Infinity : (room.text - room.top - gap) / high,
        );
      line = room.word?.line ?? room.top + m.up * em;
      if (em > H * 0.05) top = line + m.down * em + gap;
      else word = "";
    }
    const [middle, share] = room.side && !room.word ? [0.255, 0.43] : it.wide;
    const floor = (0.5 - S.heightOf(it.stands ? 0 : 0.12, 0.3)) * H;
    const bottom = Math.min(room.bottom, floor);
    const [left, right, low, high] = reach(id);
    const k = Math.min(
      (W * (tall ? it.tall : share)) / ((right - left) * unit),
      Math.max(H * 0.12, bottom - top) / ((high - low) * unit),
    );
    const spare = Math.max(0, bottom - top - (high - low) * k * unit);
    const under = it.stands ? 0 : spare / 2;
    // On tall screens the word stays close to its figure.
    if (tall && word && !room.word) line += spare - under;
    const cx = tall ? 0 : middle;
    const foot = 0.5 - (bottom - under) / H;
    S.at(cx, foot, 0.3, home);
    return {
      k,
      x: home.x - ((left + right) / 2) * k,
      y: home.y - low * k,
      focus: [cx, foot + ((high - low) * k) / 2 / v.h] as [number, number],
      word: { em: em / H, y: 0.5 - line / H },
      text: word,
    };
  }

  function place(dur: number) {
    if (!scene) return;
    const { k, x, y, word } = arrange(scene);
    const vars = { duration: dur, ease: "power3.inOut", overwrite: true };
    gsap.to(group.position, { x, y, z: 0.3, ...vars });
    gsap.to(group.scale, { x: k, y: k, z: k, ...vars });
    S.moveWord(word, dur);
  }
  S.onresize = () => place(0);

  const later = (sec: number, run: () => void) =>
    queue.push(gsap.delayedCall(sec, run));

  function hidePicture() {
    gsap.to(reveal, {
      value: 0,
      duration: still ? 0 : 0.3,
      overwrite: true,
      onComplete: () => {
        crisp.visible = false;
      },
    });
  }

  function showPicture(p: Picture, dur: number, spread: number, swirl: number) {
    const id = turnId;
    hidePicture();
    picture(p)
      .then((it) => {
        if (id !== turnId || !alive) return;
        morph(it.shape, dur, spread, swirl);
        place(still ? 0 : 1.3);
        later(still ? 0 : dur * 0.96, () => {
          crisp.material.uniforms.map.value = it.map;
          crisp.visible = true;
          gsap.to(reveal, {
            value: 1,
            duration: still ? 0 : 0.8,
            ease: "power1.inOut",
            overwrite: true,
          });
        });
      })
      .catch(() => {
        // The capture did not load: the interface stands in for it.
        if (id !== turnId || !alive) return;
        morph(shape("screen"), dur, spread, swirl);
        place(1.3);
      });
  }

  function clearQueue() {
    turnId++;
    queue.forEach((t) => t.kill());
    queue = [];
  }

  function enter(id: SceneId, first: boolean) {
    const it = SCENES[id];
    const { focus, word, text } = arrange(id);
    scene = id;
    S.stir();
    clearQueue();
    S.look(
      {
        ...TONES[TONE[id]],
        ...it.look,
        word: text,
        wordColor: TONES[TONE[id]].wordColor,
        radius:
          (it.look?.radius ?? TONES[TONE[id]].radius) * (S.portrait ? 0.72 : 1),
        // On tall screens the floor is right behind the text.
        mirror: TONES[TONE[id]].mirror * (S.portrait ? 0.3 : 1),
        wordAt: word,
      },
      focus,
      first || still ? 0.01 : 0.95,
    );
    const round = spins(id);
    gsap.to(U.uWave, {
      value: round && !still ? 0.4 : 0,
      duration: 1.2,
      overwrite: true,
    });
    if (id === "cases") showPicture(opts.cases[caseIndex], 1.8, 0.7, 0.9);
    else if (id === "team") showPicture(opts.team, 1.8, 0.7, 0.9);
    else {
      hidePicture();
      let wait = 0;
      it.steps.forEach(([name, dur, spread, swirl], i) => {
        if (still && i < it.steps.length - 1) return;
        const run = () => {
          morph(shape(name), dur, spread, swirl);
          place(first || still ? 0 : 1.3);
        };
        if (!wait || still) run();
        else later(wait, run);
        wait += dur + 0.15;
      });
    }
    // The text over a tall screen may take a moment to open.
    if (S.portrait) later(0.6, () => place(still ? 0 : 0.9));
    prepare(id);
    if (!still && !first) {
      // The camera leans in while the pieces travel.
      gsap
        .timeline()
        .to(S.move, {
          push: 0.9,
          duration: 0.5,
          ease: "power2.out",
          overwrite: true,
        })
        .to(S.move, { push: 0, duration: 1.3, ease: "power2.inOut" });
    }
  }

  function go(id: SceneId) {
    if (id === scene) return;
    const first = !scene;
    if (first && !still) {
      // The pieces start scattered over the floor.
      const p = A.p1.array as Float32Array;
      const s = A.s1.array as Float32Array;
      const c = A.c1.array as Float32Array;
      const q = A.q1.array as Float32Array;
      for (let i = 0; i < N; i++) {
        const a = rnd() * 6.283;
        const r = 0.8 + rnd() * 6;
        p.set([Math.cos(a) * r, -1.75, Math.sin(a) * r * 0.5], i * 3);
        s.set([0.05, 0.05, 0.05], i * 3);
        c.set(INKS.orange, i * 3);
        q.set([0, Math.sin(a), 0, Math.cos(a)], i * 4);
      }
    }
    enter(id, first);
  }

  /* ── Touch: push, drag to turn, tap to shake ── */
  const held = {
    on: false,
    x: 0,
    y: 0,
    at: 0,
    moved: 0,
    yaw: 0,
    pitch: 0,
    v: 0,
  };
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const spot = new THREE.Vector3();
  const under = (x: number, y: number) => {
    ray.setFromCamera(new THREE.Vector2(x, y), S.camera);
    plane.constant = -(group.position.z + 0.35);
    return ray.ray.intersectPlane(plane, spot)
      ? group.worldToLocal(spot)
      : null;
  };
  function hit(x?: number, y?: number) {
    if (still) return;
    S.stir();
    const p =
      x === undefined || y === undefined
        ? spot.set((rnd() - 0.5) * 1.2, (rnd() - 0.5) * 1.2, 0.6)
        : under(
            (x / window.innerWidth) * 2 - 1,
            1 - (y / window.innerHeight) * 2,
          );
    if (p) U.uHit.value.set(p.x, p.y, p.z, 0);
  }
  const onDown = (e: PointerEvent) => {
    if (e.button) return;
    Object.assign(held, {
      on: true,
      x: e.clientX,
      y: e.clientY,
      at: e.timeStamp,
      moved: 0,
    });
    if (e.pointerType !== "touch") grip.setPointerCapture(e.pointerId);
  };
  const onDrag = (e: PointerEvent) => {
    if (!held.on) return;
    S.stir();
    const dx = e.clientX - held.x;
    const dy = e.clientY - held.y;
    held.x = e.clientX;
    held.y = e.clientY;
    held.moved += Math.abs(dx) + Math.abs(dy);
    held.yaw += dx * 0.009;
    held.v = dx * 0.009;
    held.pitch = THREE.MathUtils.clamp(held.pitch + dy * 0.004, -0.5, 0.5);
    grip.dataset.held = "true";
  };
  const onUp = (e: PointerEvent) => {
    if (!held.on) return;
    held.on = false;
    delete grip.dataset.held;
    if (e.type === "pointercancel") return;
    if (held.moved < 8 && e.timeStamp - held.at < 450 && scene)
      if (!opts.onTap(scene)) hit(e.clientX, e.clientY);
  };
  grip.addEventListener("pointerdown", onDown);
  grip.addEventListener("pointermove", onDrag);
  grip.addEventListener("pointerup", onUp);
  grip.addEventListener("pointercancel", onUp);

  let yaw = 0;
  S.frame.push((dt, t) => {
    if (!scene) return;
    const it = SCENES[scene];
    const ease = (k: number) => 1 - Math.exp(-dt * k);
    if (!still) U.uTime.value = t;
    const h = U.uHit.value;
    if (h.w >= 0) h.w = h.w > 3 ? -1 : h.w + dt;

    if (!held.on) {
      held.yaw += held.v;
      held.v *= Math.exp(-dt * 3);
      const full = Math.PI * 2;
      if (it.front) held.yaw += (0 - held.yaw) * ease(3);
      else {
        const near = Math.round(held.yaw / full) * full;
        held.yaw +=
          (near - held.yaw) * ease(Math.abs(held.v) > 0.004 ? 0 : 1.6);
      }
      held.pitch += (0 - held.pitch) * ease(2.4);
    }
    const spun = it.front ? Math.tanh(held.yaw) * 0.55 : held.yaw;

    const spin = spins(scene);
    const [rx, ry, rz] = it.turn;
    const sway = still ? 0 : Math.sin(t * 0.55) * it.sway;
    const flat = it.steps.length ? 1 : 0.6;
    const aim = spin
      ? still
        ? 0.4
        : t * 0.18
      : (S.portrait ? ry * 0.55 : ry) + sway + S.soft.x * 0.12 * flat;
    if (spin) yaw += (aim - yaw) * (Math.abs(aim - yaw) < 0.05 ? 1 : ease(2.4));
    else {
      const gap = aim - yaw;
      yaw += Math.atan2(Math.sin(gap), Math.cos(gap)) * ease(2.8);
    }
    group.rotation.x +=
      (rx - S.soft.y * 0.08 + held.pitch - group.rotation.x) * ease(4);
    group.rotation.y = yaw + spun;
    group.rotation.z += (rz - group.rotation.z) * ease(3);
    drift.k += ((drift.on ? 1 : 0) - drift.k) * ease(drift.on ? 5 : 8);
    if (drift.on && drift.k > 0.995) drift.k = 1;
    S.slide = (drift.px / window.innerHeight) * drift.k;
    lift.position.y = S.slide * S.view(0.3).h;

    const pushes = it.steps.length && !S.portrait ? (it.front ? 0.5 : 0.9) : 0;
    U.uPush.value += (pushes * S.mouse.v - U.uPush.value) * ease(5);
    if (U.uPush.value > 0.01) {
      const p = under(S.soft.x, S.soft.y);
      if (p) U.uPtr.value.copy(p);
    }
  });

  /* Build what comes next while the visitor reads, one figure at a time. */
  const idle: (cb: () => void) => void = (cb) =>
    "requestIdleCallback" in window
      ? window.requestIdleCallback(() => cb(), { timeout: 1500 })
      : setTimeout(cb, 120);
  const order = Object.keys(SCENES) as SceneId[];
  const jobs: (() => void)[] = [];
  const warm = () => {
    if (!alive) return;
    jobs.shift()?.();
    if (jobs.length) idle(warm);
  };
  /** Only what is around the corner: a visit rarely sees everything. */
  function prepare(id: SceneId) {
    const at = order.indexOf(id);
    const load = (p: Picture) =>
      jobs.push(() => void picture(p).catch(() => {}));
    jobs.length = 0;
    for (const next of order.slice(at + 1, at + 3)) {
      SCENES[next].steps.forEach(([name]) => jobs.push(() => void shape(name)));
      jobs.push(() => void reach(next));
      if (next === "cases") load(opts.cases[0]);
      if (next === "team") load(opts.team);
    }
    if (id === "cases") opts.cases.forEach(load);
    // Once the pieces have landed.
    clearTimeout(waiting);
    waiting = setTimeout(() => idle(warm), 2000);
  }

  const onLost = (e: Event) => {
    e.preventDefault();
    if (alive) opts.onLost();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    /** Settles once everything is compiled and the set is on screen. */
    ready: S.start(),
    go,
    hit,
    /** Which case the pieces are showing. */
    setCase(i: number) {
      if (i === caseIndex) return;
      caseIndex = i;
      S.stir();
      if (scene !== "cases") return;
      clearQueue();
      showPicture(opts.cases[i], 1.5, 0.9, 0.4);
    },
    /** Keeps the figure attached to a section that scrolls, in pixels. */
    attach(px: number | null) {
      if (px !== null && px !== drift.px) S.stir();
      drift.on = px !== null;
      if (px !== null) drift.px = px;
    },
    pause(on: boolean) {
      S.paused = on;
    },
    destroy() {
      alive = false;
      clearTimeout(waiting);
      canvas.removeEventListener("webglcontextlost", onLost);
      clearQueue();
      gsap.killTweensOf([
        U.uT,
        U.uWave,
        group.position,
        group.scale,
        reveal,
        S.move,
      ]);
      grip.removeEventListener("pointerdown", onDown);
      grip.removeEventListener("pointermove", onDrag);
      grip.removeEventListener("pointerup", onUp);
      grip.removeEventListener("pointercancel", onUp);
      fine.geometry.dispose();
      fine.material.dispose();
      plain.geometry.dispose();
      plain.material.dispose();
      crisp.geometry.dispose();
      crisp.material.dispose();
      S.dispose();
    },
  };
}
