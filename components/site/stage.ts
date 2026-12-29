import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  WebGLRenderer,
  type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/*
 * One 3D scene for the whole landing. A small builder robot is the lead: the
 * page declares "beats" (`data-beat` sections) and the scroll position decides
 * where the robot stands, what it does with its hands and which props are out.
 */

type Vec = [number, number, number];

/** Where the robot is and what it is doing at one beat. x and y are fractions of the viewport from its center. */
type Pose = {
  x: number;
  y: number;
  s: number;
  ry: number;
  tilt: number;
  lh: Vec;
  rh: Vec;
  /** Eye opening: 1 neutral, above 1 wide, below 1 smiling. */
  eye: number;
  bubble: number;
  frame: number;
  key: number;
  wave: number;
};

const REST_L: Vec = [-1.05, -0.2, 0.3];
const REST_R: Vec = [1.05, -0.2, 0.3];
const pose = (o: Partial<Pose>): Pose => ({
  x: 0.5,
  y: -0.06,
  s: 1,
  ry: -0.3,
  tilt: 0,
  lh: REST_L,
  rh: REST_R,
  eye: 1,
  bubble: 0,
  frame: 0,
  key: 0,
  wave: 0,
  ...o,
});

const HOLD: Partial<Pose> = {
  lh: [-0.42, -0.3, 1.05],
  rh: [0.42, -0.3, 1.05],
  key: 1,
  eye: 0.55,
};

const WIDE: Record<string, Pose> = {
  hero: pose({ x: 0.5, ry: -0.32, wave: 1 }),
  listen: pose({
    x: 0.5,
    y: -0.62,
    s: 1.65,
    ry: -0.22,
    tilt: 0.2,
    rh: [0.98, 1.45, 0.35],
    eye: 1.25,
    bubble: 1,
  }),
  draw: pose({ x: 0.74, s: 0.82, ry: 0.6, frame: 1, eye: 0.85 }),
  build: pose({ x: 0.74, s: 0.82, ry: 0.6, frame: 1, eye: 0.9 }),
  show: pose({
    x: 0.74,
    y: -0.12,
    s: 0.82,
    ry: 0.55,
    frame: 1,
    rh: [-0.25, 0.5, 0.9],
  }),
  key: pose({ x: 0.48, s: 1.15, ry: -0.18, ...HOLD }),
  team: pose({ x: -0.06, y: -0.6, s: 0.62, ry: 0.5, wave: 1, eye: 0.55 }),
  contact: pose({ x: 0.52, y: -0.1, s: 1.05, ry: -0.3, wave: 1, eye: 0.55 }),
};

const NARROW: Record<string, Pose> = {
  hero: pose({ x: 0, y: 0.52, s: 0.52, ry: 0, wave: 1 }),
  listen: pose({
    x: 0.1,
    y: 0.5,
    s: 0.68,
    ry: 0,
    tilt: 0.2,
    rh: [0.98, 1.45, 0.35],
    eye: 1.25,
    bubble: 1,
  }),
  draw: pose({ x: 0, y: 0.77, s: 0.37, ry: 0, frame: 1, eye: 0.85 }),
  build: pose({ x: 0, y: 0.77, s: 0.37, ry: 0, frame: 1, eye: 0.9 }),
  show: pose({ x: 0, y: 0.77, s: 0.37, ry: 0, frame: 1 }),
  key: pose({ x: 0, y: 0.5, s: 0.6, ry: 0, ...HOLD }),
  team: pose({ x: 0, y: 0.62, s: 0.44, ry: 0, wave: 1, eye: 0.55 }),
  contact: pose({ x: 0.52, y: 0.84, s: 0.34, ry: -0.3, wave: 1, eye: 0.55 }),
};

const THEMES: Record<
  string,
  { bg: Vec; fg: string; mute: string; line: string }
> = {
  ink: {
    bg: [11, 11, 12],
    fg: "#f4f1ea",
    mute: "#96918a",
    line: "rgb(244 241 234 / 0.14)",
  },
  bone: {
    bg: [244, 241, 234],
    fg: "#0b0b0c",
    mute: "rgb(11 11 12 / 0.62)",
    line: "rgb(11 11 12 / 0.16)",
  },
  orange: {
    bg: [249, 115, 22],
    fg: "#0b0b0c",
    mute: "rgb(11 11 12 / 0.72)",
    line: "rgb(11 11 12 / 0.25)",
  },
};

const SHOTS = [
  "/casos/polisend-landing.jpg",
  "/casos/john-web.jpg",
  "/casos/heroica.jpg",
  "/casos/uesevi.jpg",
  "/casos/flyspirits.jpg",
];

const FRAME_W = 3.4;
const FRAME_H = 2.15;

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixVec = (a: Vec, b: Vec, t: number): Vec => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];

function mixPose(a: Pose, b: Pose, t: number): Pose {
  return {
    x: mix(a.x, b.x, t),
    y: mix(a.y, b.y, t),
    s: mix(a.s, b.s, t),
    ry: mix(a.ry, b.ry, t),
    tilt: mix(a.tilt, b.tilt, t),
    lh: mixVec(a.lh, b.lh, t),
    rh: mixVec(a.rh, b.rh, t),
    eye: mix(a.eye, b.eye, t),
    bubble: mix(a.bubble, b.bubble, t),
    frame: mix(a.frame, b.frame, t),
    key: mix(a.key, b.key, t),
    wave: mix(a.wave, b.wave, t),
  };
}

/** A point along the outline of the frame, starting top-left and going clockwise. */
function outlinePoint(t: number): [number, number] {
  const w = FRAME_W;
  const h = FRAME_H;
  let d = clamp01(t) * 2 * (w + h);
  if (d < w) return [-w / 2 + d, h / 2];
  if ((d -= w) < h) return [w / 2, h / 2 - d];
  if ((d -= h) < w) return [w / 2 - d, -h / 2];
  return [-w / 2, -h / 2 + (d - w)];
}

function box(w: number, h: number, d: number, r: number) {
  return new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2, h / 2, d / 2));
}

export type StageOptions = {
  /** Called when the case on the robot's screen changes. */
  onShot?: (index: number) => void;
};

export function createStage(
  canvas: HTMLCanvasElement,
  root: HTMLElement,
  options: StageOptions = {},
) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const FOV = 28;
  const DIST = 20;
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, DIST);

  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(4, 6, 8);
  const rimWarm = new PointLight(0xf97316, 60, 30);
  rimWarm.position.set(-5, 2, -3);
  const rimCool = new PointLight(0xffffff, 40, 30);
  rimCool.position.set(5, 4, -4);
  scene.add(key, rimWarm, rimCool);

  // --- Materials ---------------------------------------------------------
  const graphite = new MeshStandardMaterial({
    color: 0x26262a,
    roughness: 0.38,
    metalness: 0.75,
  });
  const shell = new MeshStandardMaterial({
    color: 0xf4f1ea,
    roughness: 0.42,
    metalness: 0.05,
  });
  const glass = new MeshPhysicalMaterial({
    color: 0x050506,
    roughness: 0.08,
    metalness: 0.6,
    clearcoat: 1,
  });
  const orange = new MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.35,
    metalness: 0.35,
  });
  const glow = new MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf97316,
    emissiveIntensity: 2.6,
    roughness: 0.4,
  });
  const dark = new MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.6 });

  const mesh = (
    geometry: ConstructorParameters<typeof Mesh>[0],
    material: MeshStandardMaterial | MeshBasicMaterial,
  ) => new Mesh(geometry, material);

  // --- Robot -------------------------------------------------------------
  const actor = new Group(); // placed and scaled by the pose
  const robot = new Group(); // turns
  const body = new Group(); // bobs
  actor.add(robot);
  robot.add(body);
  scene.add(actor);

  const torso = mesh(box(1.3, 1.25, 0.95, 0.3), graphite);
  const chest = mesh(box(0.66, 0.4, 0.08, 0.08), glass);
  chest.position.set(0, 0.14, 0.46);
  const chestLight = mesh(box(0.34, 0.07, 0.03, 0.03), glow);
  chestLight.position.set(0, 0.14, 0.51);
  const belt = mesh(new CylinderGeometry(0.52, 0.44, 0.15, 40), orange);
  belt.position.y = -0.56;
  const base = mesh(new CylinderGeometry(0.43, 0.2, 0.36, 40), graphite);
  base.position.y = -0.82;
  const jet = mesh(
    new CircleGeometry(0.42, 40),
    new MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.55,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  jet.rotation.x = Math.PI / 2;
  jet.position.y = -1.02;
  const neck = mesh(new CylinderGeometry(0.16, 0.21, 0.24, 24), dark);
  neck.position.y = 0.72;
  body.add(torso, chest, chestLight, belt, base, jet, neck);

  const head = new Group();
  head.position.y = 1.42;
  const skull = mesh(box(1.58, 1.14, 1.12, 0.36), shell);
  const visor = mesh(box(1.24, 0.68, 0.22, 0.18), glass);
  visor.position.set(0, -0.02, 0.48);
  const eyeGeometry = box(0.17, 0.27, 0.05, 0.08);
  const eyeL = mesh(eyeGeometry, glow);
  const eyeR = mesh(eyeGeometry, glow);
  eyeL.position.set(-0.27, -0.02, 0.6);
  eyeR.position.set(0.27, -0.02, 0.6);
  const earGeometry = new CylinderGeometry(0.21, 0.21, 0.14, 28);
  const ringGeometry = new TorusGeometry(0.14, 0.03, 12, 32);
  for (const side of [-1, 1]) {
    const ear = mesh(earGeometry, graphite);
    ear.rotation.z = Math.PI / 2;
    ear.position.x = side * 0.84;
    const ring = mesh(ringGeometry, glow);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = side * 0.92;
    head.add(ear, ring);
  }
  const mast = mesh(new CylinderGeometry(0.025, 0.025, 0.42, 10), graphite);
  mast.position.set(0.4, 0.76, 0);
  const tip = mesh(new SphereGeometry(0.075, 20, 20), glow);
  tip.position.set(0.4, 1.0, 0);
  head.add(skull, visor, eyeL, eyeR, mast, tip);
  body.add(head);

  // Hands float free of the body, so they can reach anywhere.
  const makeHand = () => {
    const hand = new Group();
    const mitt = mesh(box(0.4, 0.46, 0.3, 0.15), shell);
    const cuff = mesh(new CylinderGeometry(0.17, 0.17, 0.12, 24), orange);
    cuff.position.y = -0.3;
    hand.add(mitt, cuff);
    actor.add(hand);
    return hand;
  };
  const handL = makeHand();
  const handR = makeHand();

  // --- Props -------------------------------------------------------------
  // What the client says, while the robot listens.
  const bubble = new Group();
  const bubbleBody = mesh(box(1.7, 1.05, 0.3, 0.34), shell);
  const tail = mesh(new ConeGeometry(0.2, 0.4, 4), shell);
  tail.position.set(0.5, -0.62, 0);
  tail.rotation.z = Math.PI;
  const dots = [-0.4, 0, 0.4].map((x) => {
    const dot = mesh(new SphereGeometry(0.11, 16, 16), dark);
    dot.position.set(x, 0, 0.17);
    return dot;
  });
  bubble.add(bubbleBody, tail, ...dots);
  actor.add(bubble);

  // The plan: an outline drawn edge by edge, then blocks, then a real screen.
  const frame = new Group();
  const edgeThickness = 0.05;
  const edges = [
    { len: FRAME_W, x: 0, y: FRAME_H / 2, horizontal: true, dir: 1 },
    { len: FRAME_H, x: FRAME_W / 2, y: 0, horizontal: false, dir: -1 },
    { len: FRAME_W, x: 0, y: -FRAME_H / 2, horizontal: true, dir: -1 },
    { len: FRAME_H, x: -FRAME_W / 2, y: 0, horizontal: false, dir: 1 },
  ].map((edge) => {
    const pivot = new Group();
    const bar = mesh(
      edge.horizontal
        ? box(edge.len, edgeThickness, edgeThickness, 0.02)
        : box(edgeThickness, edge.len, edgeThickness, 0.02),
      glow,
    );
    // The bar grows from the corner where the pen arrives.
    if (edge.horizontal) {
      pivot.position.set(edge.x - (edge.dir * edge.len) / 2, edge.y, 0);
      bar.position.x = (edge.dir * edge.len) / 2;
    } else {
      pivot.position.set(edge.x, edge.y - (edge.dir * edge.len) / 2, 0);
      bar.position.y = (edge.dir * edge.len) / 2;
    }
    pivot.add(bar);
    frame.add(pivot);
    return { pivot, horizontal: edge.horizontal };
  });
  const blocks = [
    { w: 3.0, h: 0.32, x: 0, y: 0.72, material: graphite },
    { w: 0.82, h: 1.28, x: -1.09, y: -0.22, material: shell },
    { w: 2.02, h: 0.6, x: 0.49, y: 0.12, material: orange },
    { w: 2.02, h: 0.56, x: 0.49, y: -0.58, material: shell },
  ].map((b) => {
    const block = mesh(box(b.w, b.h, 0.14, 0.06), b.material);
    block.position.set(b.x, b.y, 0);
    frame.add(block);
    return block;
  });
  const screenMaterial = new MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    toneMapped: false,
  });
  const screen = mesh(
    new PlaneGeometry(FRAME_W - 0.12, FRAME_H - 0.12),
    screenMaterial,
  );
  screen.position.z = 0.09;
  const bezel = mesh(box(FRAME_W + 0.1, FRAME_H + 0.1, 0.12, 0.08), graphite);
  bezel.position.z = -0.02;
  frame.add(bezel, screen);
  actor.add(frame);

  // The handover: the key to the project.
  const keyProp = new Group();
  const bow = mesh(new TorusGeometry(0.3, 0.09, 16, 40), orange);
  const shaft = mesh(box(0.95, 0.13, 0.13, 0.05), orange);
  shaft.position.x = 0.76;
  const tooth1 = mesh(box(0.13, 0.26, 0.13, 0.04), orange);
  tooth1.position.set(1.1, -0.16, 0);
  const tooth2 = mesh(box(0.13, 0.2, 0.13, 0.04), orange);
  tooth2.position.set(0.86, -0.13, 0);
  keyProp.add(bow, shaft, tooth1, tooth2);
  actor.add(keyProp);

  // --- Screenshots of real work ------------------------------------------
  const loader = new TextureLoader();
  const shots: (Texture | null)[] = SHOTS.map(() => null);
  const planeAspect = (FRAME_W - 0.12) / (FRAME_H - 0.12);
  SHOTS.forEach((src, i) => {
    loader.load(src, (texture) => {
      texture.colorSpace = SRGBColorSpace;
      const image = texture.image as { width: number; height: number };
      const aspect = image.width / image.height;
      // Tall captures show their top; wide ones are centered.
      if (aspect < planeAspect) {
        texture.repeat.set(1, aspect / planeAspect);
        texture.offset.set(0, 1 - aspect / planeAspect);
      } else {
        texture.repeat.set(planeAspect / aspect, 1);
        texture.offset.set((1 - planeAspect / aspect) / 2, 0);
      }
      shots[i] = texture;
    });
  });

  // --- Score: beats read from the page -----------------------------------
  type Beat = {
    el: HTMLElement;
    name: string;
    theme: string;
    top: number;
    height: number;
  };
  let beats: Beat[] = [];
  let width = 0;
  let height = 0;
  let halfH = 0;
  let halfW = 0;
  let narrow = false;

  const measure = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    narrow = width < 900;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    halfH = Math.tan(MathUtils.degToRad(FOV / 2)) * DIST;
    halfW = halfH * camera.aspect;
    beats = [...root.querySelectorAll<HTMLElement>("[data-beat]")].map(
      (el) => ({
        el,
        name: el.dataset.beat ?? "hero",
        theme: el.dataset.bg ?? "ink",
        top: el.getBoundingClientRect().top + window.scrollY,
        height: el.offsetHeight,
      }),
    );
  };
  measure();

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const onMove = (e: PointerEvent) => {
    pointer.x = e.clientX / width - 0.5;
    pointer.y = e.clientY / height - 0.5;
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("resize", measure);
  const observer = new ResizeObserver(measure);
  observer.observe(root);

  let activeEl: HTMLElement | null = null;
  let shotIndex = -1;
  let themeKey = "";
  let frameId = 0;
  const start = performance.now();
  const hand = { l: [...REST_L] as Vec, r: [...REST_R] as Vec };

  const render = () => {
    frameId = requestAnimationFrame(render);
    if (document.hidden || !beats.length) return;
    const time = (performance.now() - start) / 1000;
    const y = window.scrollY;

    // Which two beats the scroll sits between, and how far along.
    let i = 0;
    for (let k = 0; k < beats.length; k++) if (beats[k].top <= y) i = k;
    const cur = beats[i];
    const next = beats[i + 1];
    const p = clamp01((y - cur.top) / Math.max(1, cur.height - height));
    const t = next ? smooth(clamp01((y - (next.top - height)) / height)) : 0;

    // Between the story and the contact beat the page covers the scene.
    const covered =
      !!next &&
      y > cur.top + cur.height + height * 0.2 &&
      y < next.top - height * 1.2;
    canvas.style.visibility = covered ? "hidden" : "visible";

    const active = t > 0.5 && next ? next : cur;
    if (active.el !== activeEl) {
      activeEl?.removeAttribute("data-on");
      active.el.setAttribute("data-on", "true");
      activeEl = active.el;
    }
    cur.el.style.setProperty("--p", p.toFixed(3));

    // Page color follows the beat: the next one opens from where the robot is.
    const a = THEMES[cur.theme] ?? THEMES.ink;
    const b = THEMES[next?.theme ?? cur.theme] ?? a;
    const wipe = a === b ? 0 : smooth(clamp01((t - 0.12) / 0.7));
    const tone = wipe > 0.45 ? b : a;
    const nextKey = `${cur.theme}|${next?.theme}|${tone.fg}`;
    if (nextKey !== themeKey) {
      themeKey = nextKey;
      root.style.setProperty("--bg", `rgb(${a.bg.join(" ")})`);
      root.style.setProperty("--bg-next", `rgb(${b.bg.join(" ")})`);
      root.style.setProperty("--fg", tone.fg);
      root.style.setProperty("--mute", tone.mute);
      root.style.setProperty("--line", tone.line);
    }
    root.style.setProperty("--wipe", wipe.toFixed(3));
    if (covered) return;

    const table = narrow ? NARROW : WIDE;
    const from = table[cur.name] ?? table.hero;
    const to = next ? (table[next.name] ?? from) : from;
    const now = mixPose(from, to, t);
    const weight = (name: string) =>
      (cur.name === name ? 1 - t : 0) + (next?.name === name ? t : 0);

    pointer.sx += (pointer.x - pointer.sx) * 0.06;
    pointer.sy += (pointer.y - pointer.sy) * 0.06;

    // Robot.
    const unit = ((2 * halfH * 0.46) / 3.2) * now.s;
    actor.position.set(now.x * halfW, now.y * halfH, 0);
    actor.scale.setScalar(unit);
    robot.rotation.y = now.ry + pointer.sx * 0.5;
    body.position.y = Math.sin(time * 1.6) * 0.06;
    head.rotation.set(
      pointer.sy * 0.35,
      pointer.sx * 0.45,
      now.tilt + Math.sin(time * 0.9) * 0.02,
    );
    const blink = time % 3.6 < 0.13 ? 0.12 : 1;
    const open = now.eye * blink;
    eyeL.scale.set(now.eye < 1 ? 1.25 : 1, open, 1);
    eyeR.scale.set(now.eye < 1 ? 1.25 : 1, open, 1);
    eyeL.position.x = -0.27 + pointer.sx * 0.1;
    eyeR.position.x = 0.27 + pointer.sx * 0.1;
    tip.scale.setScalar(1 + Math.sin(time * 4) * 0.18);
    jet.scale.setScalar(1 + Math.sin(time * 9) * 0.06);

    // Props.
    const frameAt: Vec = narrow ? [0, -2.6, 0] : [-3.05, 0.3, 0];
    const drawn = weight("draw") * p + weight("build") + weight("show");
    const filled = weight("build") * p + weight("show");
    const shown = weight("show");

    frame.position.set(...frameAt);
    frame.scale.setScalar(Math.max(0.0001, smooth(clamp01(now.frame))));
    frame.rotation.y = narrow ? 0 : 0.16;
    const penAt = drawn / 0.85;
    edges.forEach((edge, k) => {
      const amount = Math.max(0.0001, clamp01(penAt * 4 - k));
      if (edge.horizontal) edge.pivot.scale.x = amount;
      else edge.pivot.scale.y = amount;
    });
    blocks.forEach((block, k) => {
      const amount = clamp01(filled * (blocks.length + 0.6) - k);
      // A small overshoot, like a piece clicking into place.
      const pop =
        amount < 1
          ? smooth(amount) * (1 + 0.25 * Math.sin(amount * Math.PI))
          : 1;
      block.scale.setScalar(Math.max(0.0001, pop * (1 - shown)));
      block.position.z = 0.06 + (1 - smooth(amount)) * 1.2;
    });
    bezel.scale.setScalar(Math.max(0.0001, shown));
    const index = Math.min(
      SHOTS.length - 1,
      Math.floor(clamp01(cur.name === "show" ? p : 0) * SHOTS.length),
    );
    if (shown > 0.01 && index !== shotIndex && shots[index]) {
      shotIndex = index;
      screenMaterial.map = shots[index];
      screenMaterial.needsUpdate = true;
      options.onShot?.(index);
    }
    screenMaterial.opacity = screenMaterial.map ? shown : 0;

    bubble.position.set(
      narrow ? -1.5 : -1.95,
      1.85 + Math.sin(time * 1.3) * 0.05,
      0.2,
    );
    bubble.scale.setScalar(Math.max(0.0001, smooth(clamp01(now.bubble))));
    dots.forEach(
      (dot, k) =>
        (dot.position.y = Math.max(0, Math.sin(time * 5 - k * 0.7)) * 0.12),
    );

    keyProp.position.set(-0.4, -0.2 + Math.sin(time * 1.8) * 0.04, 1.2);
    keyProp.rotation.set(0.1, Math.sin(time * 1.1) * 0.5, -0.5);
    keyProp.scale.setScalar(Math.max(0.0001, smooth(clamp01(now.key)) * 0.75));

    // Hands: the pose, plus whatever the beat has them doing.
    let targetL = now.lh;
    let targetR = now.rh;
    const drawing = weight("draw");
    if (drawing > 0.01) {
      const [px, py] = outlinePoint(penAt);
      targetR = mixVec(
        targetR,
        [frameAt[0] + px, frameAt[1] + py, 0.45],
        drawing,
      );
    }
    const building = weight("build");
    if (building > 0.01) {
      const beat = filled * (blocks.length + 0.6);
      const block = blocks[Math.min(blocks.length - 1, Math.floor(beat))];
      const reach = Math.sin((beat % 1) * Math.PI);
      const at: Vec = [
        frameAt[0] + block.position.x,
        frameAt[1] + block.position.y,
        0.7,
      ];
      const useRight = Math.floor(beat) % 2 === 0;
      if (useRight) targetR = mixVec(targetR, at, building * reach);
      else targetL = mixVec(targetL, at, building * reach);
    }
    if (now.wave > 0.01) {
      targetR = mixVec(
        targetR,
        [1.25, 1.1 + Math.sin(time * 6) * 0.05, 0.3],
        now.wave,
      );
    }
    hand.l = mixVec(hand.l, targetL, 0.14);
    hand.r = mixVec(hand.r, targetR, 0.14);
    handL.position.set(
      hand.l[0],
      hand.l[1] + Math.sin(time * 1.7) * 0.04,
      hand.l[2],
    );
    handR.position.set(
      hand.r[0],
      hand.r[1] + Math.sin(time * 1.7 + 1) * 0.04,
      hand.r[2],
    );
    handR.rotation.z = now.wave * Math.sin(time * 7) * 0.45;
    handL.rotation.z = 0;

    // A soft light under the robot, where the page is dark.
    root.style.setProperty("--rx", `${((now.x + 1) / 2) * 100}%`);
    root.style.setProperty("--ry", `${((1 - now.y) / 2) * 100}%`);

    renderer.render(scene, camera);
  };
  frameId = requestAnimationFrame(render);

  return {
    measure,
    destroy() {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", measure);
      activeEl?.removeAttribute("data-on");
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
