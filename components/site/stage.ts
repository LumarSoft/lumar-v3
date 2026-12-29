import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  HemisphereLight,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
  type Material,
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
    x: 0.58,
    y: -0.48,
    s: 1.4,
    ry: -0.22,
    tilt: 0.2,
    rh: [0.98, 1.45, 0.35],
    eye: 1.25,
    bubble: 1,
  }),
  draw: pose({ x: 0.72, s: 0.72, ry: -0.5, frame: 1, eye: 0.85 }),
  build: pose({ x: 0.72, s: 0.72, ry: -0.5, frame: 1, eye: 0.9 }),
  // It peeks from behind the case card, hands on its top edge. Where and how
  // big comes from the card itself: see place().
  show: pose({
    x: 0.45,
    y: 0.6,
    s: 0.5,
    ry: 0,
    lh: [-0.85, 0, 0.5],
    rh: [0.85, 0, 0.5],
    eye: 0.9,
  }),
  key: pose({ x: 0.48, s: 1.15, ry: -0.18, ...HOLD }),
  team: pose({
    x: 0.14,
    y: -0.56,
    s: 0.62,
    ry: 0.55,
    rh: [1.55, 0.55, 0.4],
    eye: 0.55,
  }),
  // After the story it stays around: peeking over the services window,
  // listening to clients and thinking over the questions.
  services: pose({ x: 0.8, y: 0.66, s: 0.4, ry: -0.55, tilt: 0.08 }),
  voices: pose({
    x: 0.82,
    y: 0.34,
    s: 0.42,
    ry: -0.4,
    tilt: 0.18,
    rh: [0.98, 1.45, 0.35],
    eye: 1.2,
  }),
  faq: pose({
    x: -0.6,
    y: -0.5,
    s: 0.48,
    ry: 0.35,
    tilt: 0.22,
    rh: [0.4, 0.8, 0.85],
    eye: 0.9,
  }),
  contact: pose({ x: 0.52, y: -0.1, s: 1.05, ry: -0.3, wave: 1, eye: 0.55 }),
};

const NARROW: Record<string, Pose> = {
  hero: pose({ x: 0, y: 0.52, s: 0.52, ry: 0, wave: 1 }),
  listen: pose({
    x: 0.16,
    y: 0.42,
    s: 0.58,
    ry: 0,
    tilt: 0.2,
    rh: [0.98, 1.45, 0.35],
    eye: 1.25,
    bubble: 1,
  }),
  draw: pose({ x: 0, y: 0.77, s: 0.37, ry: 0, frame: 1, eye: 0.85 }),
  build: pose({ x: 0, y: 0.77, s: 0.37, ry: 0, frame: 1, eye: 0.9 }),
  // The case is a card on the page here, so the 3D screen stays away.
  show: pose({ x: 0.22, y: 0.7, s: 0.4, ry: 0 }),
  key: pose({ x: 0, y: 0.5, s: 0.6, ry: 0, ...HOLD }),
  team: pose({ x: 0, y: 0.62, s: 0.44, ry: 0, wave: 1, eye: 0.55 }),
  // On narrow screens these sections fill the column, so the robot waits above.
  services: pose({ x: 0, y: 1.6, s: 0.4, ry: 0 }),
  voices: pose({ x: 0, y: 1.6, s: 0.4, ry: 0 }),
  faq: pose({ x: 0, y: 1.6, s: 0.4, ry: 0 }),
  contact: pose({ x: 0, y: 0.5, s: 0.46, ry: 0, wave: 1, eye: 0.55 }),
};

/**
 * Poses it tries on while it has nothing to do: where each hand goes, how the
 * head tilts and how open the eyes are.
 */
const IDLE: { l: Vec; r: Vec; tilt: number; eye: number }[] = [
  { l: [-0.72, -0.3, 0.5], r: [0.72, -0.3, 0.5], tilt: 0, eye: 1 }, // hands on hips
  { l: [0.25, -0.05, 0.75], r: [0.38, 0.82, 0.85], tilt: 0.18, eye: 0.9 }, // thinking, hand on chin
  { l: [0.32, 0.12, 0.8], r: [-0.32, 0.02, 0.86], tilt: -0.06, eye: 0.8 }, // arms crossed
  { l: [-1.35, 1.55, 0.2], r: [1.35, 1.55, 0.2], tilt: 0, eye: 0.5 }, // a good stretch
  { l: REST_L, r: [0.55, 1.72, 0.75], tilt: -0.1, eye: 1.15 }, // hand over the eyes, looking far
  { l: [-0.3, 0.55, 0.9], r: [0.3, 0.55, 0.9], tilt: 0.08, eye: 1.1 }, // hands together, expectant
];

/** Seconds the robot takes to fly from one moment to the next. */
const FLIGHT = 1.25;

/** Seconds each moment takes to play out once the robot is there. */
const PLAY: Record<string, number> = {
  draw: 2.2,
  build: 2.4,
  key: 1.4,
  hero: 3,
  listen: 2.5,
  team: 2.2,
};

/** Moments where the scroll itself picks what is shown: which case, which service. */
const BY_SCROLL = new Set(["show", "services", "voices"]);

/** How far it wanders on its own in each moment, as a fraction of the viewport. */
const WANDER: Record<string, number> = {
  hero: 0.05,
  listen: 0.015,
  draw: 0.008,
  build: 0.008,
  show: 0.02,
  key: 0.02,
  team: 0.03,
  services: 0.02,
  voices: 0.04,
  faq: 0.03,
  contact: 0.05,
};

/** Where it perches around the services window, one spot per service. */
const PERCHES: [number, number][] = [
  [0, 0], // over the top right corner of the window
  [-0.5, 0.04], // over its top left corner
  [-0.18, -1.34], // hanging below it
  [-0.8, -1.32], // down by the text
];

const THEMES: Record<
  string,
  {
    bg: Vec;
    fg: string;
    on: string;
    mute: string;
    line: string;
    accent: string;
  }
> = {
  ink: {
    bg: [11, 11, 12],
    fg: "#f4f1ea",
    on: "#0b0b0c",
    mute: "#96918a",
    line: "rgb(244 241 234 / 0.14)",
    accent: "#f97316",
  },
  // On the light page, orange text needs to be darker to stay readable.
  bone: {
    bg: [244, 241, 234],
    fg: "#0b0b0c",
    on: "#f4f1ea",
    mute: "rgb(11 11 12 / 0.62)",
    line: "rgb(11 11 12 / 0.16)",
    accent: "#c2410c",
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
  /** Called once, when the visitor takes the key the robot offers. */
  onKey?: () => void;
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
  // Phones get a lighter canvas: the scene looks the same and costs far less.
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, window.innerWidth < 900 ? 1.5 : 2),
  );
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
  scene.add(
    key,
    rimWarm,
    rimCool,
    new HemisphereLight(0xffffff, 0x1a1a1c, 0.7),
  );

  // --- Materials ---------------------------------------------------------
  const graphite = new MeshStandardMaterial({
    color: 0x2a2a2f,
    roughness: 0.36,
    metalness: 0.78,
  });
  const shell = new MeshStandardMaterial({
    color: 0xf4f1ea,
    roughness: 0.4,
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
    roughness: 0.32,
    metalness: 0.4,
  });
  const glow = new MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf97316,
    emissiveIntensity: 2.8,
    roughness: 0.4,
  });
  const dark = new MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.6 });

  type AnyMaterial = MeshStandardMaterial | MeshBasicMaterial;
  const mesh = (
    geometry: ConstructorParameters<typeof Mesh>[0],
    material: AnyMaterial,
  ) => new Mesh(geometry, material);

  /** A soft round gradient, for the glow and the shadow. */
  const halo = (inner: string, outer: string) => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, inner);
    gradient.addColorStop(1, outer);
    g.fillStyle = gradient;
    g.fillRect(0, 0, 128, 128);
    return new CanvasTexture(c);
  };

  // --- Robot -------------------------------------------------------------
  const actor = new Group(); // placed and scaled by the pose
  const robot = new Group(); // turns and leans
  const body = new Group(); // bobs
  actor.add(robot);
  robot.add(body);
  scene.add(actor);

  const torso = mesh(box(1.3, 1.25, 0.95, 0.3), graphite);
  const chest = mesh(box(0.7, 0.42, 0.08, 0.08), glass);
  chest.position.set(0, 0.14, 0.46);
  // The LumarSoft monogram on its chest.
  const logo = document.createElement("canvas");
  logo.width = 256;
  logo.height = 128;
  const lg = logo.getContext("2d")!;
  lg.fillStyle = "#050506";
  lg.fillRect(0, 0, 256, 128);
  lg.font = "900 92px system-ui, sans-serif";
  lg.textAlign = "center";
  lg.textBaseline = "middle";
  lg.fillStyle = "#f4f1ea";
  lg.fillText("L", 100, 70);
  lg.fillStyle = "#f97316";
  lg.fillText("S", 154, 70);
  const logoTexture = new CanvasTexture(logo);
  logoTexture.colorSpace = SRGBColorSpace;
  const badge = mesh(
    new PlaneGeometry(0.6, 0.3),
    new MeshBasicMaterial({ map: logoTexture, toneMapped: false }),
  );
  badge.position.set(0, 0.14, 0.505);
  const belt = mesh(new CylinderGeometry(0.52, 0.44, 0.15, 40), orange);
  belt.position.y = -0.56;
  const base = mesh(new CylinderGeometry(0.43, 0.2, 0.36, 40), graphite);
  base.position.y = -0.82;
  const jet = mesh(
    new PlaneGeometry(1.05, 0.75),
    new MeshBasicMaterial({
      map: halo("rgba(255,170,90,0.7)", "rgba(249,115,22,0)"),
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  jet.position.set(0, -1.12, 0);
  const neck = mesh(new CylinderGeometry(0.16, 0.21, 0.24, 24), dark);
  neck.position.y = 0.72;
  body.add(torso, chest, badge, belt, base, jet, neck);
  for (const side of [-1, 1]) {
    const shoulder = mesh(new SphereGeometry(0.17, 24, 24), graphite);
    shoulder.position.set(side * 0.7, 0.36, 0);
    const ring = mesh(new TorusGeometry(0.17, 0.025, 10, 28), orange);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * 0.74, 0.36, 0);
    body.add(shoulder, ring);
  }

  const head = new Group();
  head.position.y = 1.42;
  const skull = mesh(box(1.58, 1.14, 1.12, 0.36), shell);
  const visor = mesh(box(1.24, 0.68, 0.22, 0.18), glass);
  visor.position.set(0, -0.02, 0.48);
  // Two sets of eyes: open ones, and arcs for when it smiles.
  const eyeGeometry = box(0.17, 0.27, 0.05, 0.08);
  const smileGeometry = new TorusGeometry(0.105, 0.036, 10, 24, Math.PI);
  const eyes = [-0.27, 0.27].map((x) => {
    const open = mesh(eyeGeometry, glow);
    const smile = mesh(smileGeometry, glow);
    open.position.set(x, -0.02, 0.6);
    smile.position.set(x, -0.06, 0.6);
    head.add(open, smile);
    return { open, smile, x };
  });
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
  head.add(skull, visor, mast, tip);
  body.add(head);

  // A soft shadow that grounds it on light pages.
  const shadow = mesh(
    new PlaneGeometry(2.6, 0.55),
    new MeshBasicMaterial({
      map: halo("rgba(0,0,0,0.42)", "rgba(0,0,0,0)"),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.position.set(0, -1.72, -0.4);
  actor.add(shadow);

  // Hands float free of the body, so they can reach anywhere. They have their
  // own materials: the body can hide behind a card while they stay in front.
  const handShell = shell.clone();
  const handCuff = orange.clone();
  const makeHand = (side: number) => {
    const hand = new Group();
    const mitt = mesh(box(0.4, 0.46, 0.3, 0.15), handShell);
    const thumb = mesh(box(0.13, 0.22, 0.16, 0.06), handShell);
    thumb.position.set(-side * 0.24, 0.02, 0.06);
    const cuff = mesh(new CylinderGeometry(0.17, 0.17, 0.12, 24), handCuff);
    cuff.position.y = -0.3;
    hand.add(mitt, thumb, cuff);
    actor.add(hand);
    return hand;
  };
  const handL = makeHand(-1);
  const handR = makeHand(1);
  // The pen it draws the plan with.
  const pen = new Group();
  const barrel = mesh(new CylinderGeometry(0.035, 0.035, 0.62, 12), graphite);
  barrel.position.y = 0.31;
  const nib = mesh(new SphereGeometry(0.06, 16, 16), glow);
  nib.position.y = 0.64;
  pen.add(barrel, nib);
  pen.position.set(-0.08, 0.1, 0.12);
  pen.rotation.z = 0.5;
  handR.add(pen);
  const PEN_TIP: Vec = [-0.39, 0.66, 0.12];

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
    frame.add(block);
    return { mesh: block, x: b.x, y: b.y };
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
  // The captures are only fetched once the story gets near the screen that shows them.
  let shotsRequested = false;
  const loadShots = () => {
    if (shotsRequested) return;
    shotsRequested = true;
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
  };

  // --- Hiding behind a card ------------------------------------------------
  // The canvas can come in front of the page. To still stand behind a card,
  // whatever falls inside the card's rectangle is not drawn, except the hands.
  const cover = [0, 1, 2, 3].map(() => new Plane(new Vector3(0, 1, 0), 1e6));
  renderer.localClippingEnabled = true;
  const hidden = new Set<Material>();
  [robot, shadow].forEach((part) =>
    part.traverse((node) => {
      const material = (node as Mesh).material;
      if (material && !Array.isArray(material)) hidden.add(material);
    }),
  );
  hidden.forEach((material) => {
    material.clippingPlanes = cover;
    material.clipIntersection = true;
  });

  // --- Score: beats read from the page -----------------------------------
  type Beat = {
    el: HTMLElement;
    name: string;
    theme: string;
    top: number;
    height: number;
    /** Where the text starts inside the beat's stage, in px; null when it has no stage. */
    free: number | null;
    /** The case card inside the beat's stage, in px; null when the beat has none. */
    card: { left: number; top: number; width: number; height: number } | null;
    /** Room the section keeps free for the robot on wide screens, if it has any. */
    spot: HTMLElement | null;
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
    const cardOf = (el: HTMLElement) => {
      const stageEl = el.querySelector<HTMLElement>(".beat-stage");
      const deck = el.querySelector<HTMLElement>(".show-deck");
      if (!stageEl || !deck || !deck.offsetWidth) return null;
      // Read from the layout, so a tilt on the card does not change the numbers.
      let left = 0;
      let top = 0;
      for (
        let node: HTMLElement | null = deck;
        node && node !== stageEl;
        node = node.offsetParent as HTMLElement | null
      ) {
        left += node.offsetLeft;
        top += node.offsetTop;
      }
      return { left, top, width: deck.offsetWidth, height: deck.offsetHeight };
    };
    beats = [...root.querySelectorAll<HTMLElement>("[data-beat]")].map(
      (el) => ({
        el,
        card: cardOf(el),
        spot: el.querySelector<HTMLElement>("[data-robot-spot]"),
        name: el.dataset.beat ?? "hero",
        theme: el.dataset.bg ?? "ink",
        top: el.getBoundingClientRect().top + window.scrollY,
        height: el.offsetHeight,
        free: el.querySelector<HTMLElement>(".beat-copy")?.offsetTop ?? null,
      }),
    );
  };
  measure();

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  // The robot can be clicked, unless the click belongs to something on the page.
  const overRobot = (e: PointerEvent) =>
    Math.hypot(e.clientX - hit.x, e.clientY - hit.y) < hit.r &&
    !(
      e.target instanceof Element &&
      e.target.closest("a, button, input, textarea, label, [role=dialog]")
    );
  const onMove = (e: PointerEvent) => {
    pointer.x = e.clientX / width - 0.5;
    pointer.y = e.clientY / height - 0.5;
    overNow = overRobot(e);
    root.style.cursor = overNow ? "pointer" : "";
  };
  const onDown = (e: PointerEvent) => {
    if (!overRobot(e)) return;
    const at = (performance.now() - start) / 1000;
    if (offering) {
      // The visitor takes the key: it flies to them and the robot approves.
      pickedAt = at;
      reactAt = at + 0.45;
      reactKind = 2;
      options.onKey?.();
      // The text changes once the key is taken; read the layout again.
      window.setTimeout(measure, 80);
      window.setTimeout(measure, 500);
      return;
    }
    reactAt = at;
    reactKind = (reactKind + 1) % 5;
  };
  window.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("resize", measure);
  const observer = new ResizeObserver(measure);
  observer.observe(root);

  /**
   * On narrow screens the robot shares the column with the text, so it is
   * placed and sized to fill the room between the menu and where the text
   * starts, whatever the height of the screen.
   */
  const place = (base: Pose, beat: Beat): Pose => {
    if (!narrow) {
      const perUnit = (height * 0.46) / 3.2;
      if (beat.name === "services" && work) {
        // Working inside the service window: wherever the job is.
        return {
          ...base,
          x: (2 * work.body[0]) / width - 1,
          y: 1 - (2 * work.body[1]) / height,
          s: SERVICE_SCALE,
          ry: 0,
          tilt: 0,
        };
      }
      if (beat.spot) {
        // The section keeps a free spot for it, and it stays there as the page scrolls.
        const room = beat.spot.getBoundingClientRect();
        if (room.width > 0) {
          const scale = Math.min(0.5, room.height / (3.9 * perUnit));
          return {
            ...base,
            x: (2 * (room.left + 1.7 * perUnit * scale)) / width - 1,
            y: 1 - (2 * (room.top + 2.5 * perUnit * scale)) / height,
            s: scale,
          };
        }
      }
      if (beat.name !== "show" || !grab) return base;
      return {
        ...base,
        x: (2 * grab.body[0]) / width - 1,
        y: 1 - (2 * grab.body[1]) / height,
        s: grab.scale,
        tilt: grab.side === "left" ? -0.16 * grab.out : 0,
      };
    }
    if (beat.free === null || beat.name === "contact") return base;
    const withFrame = beat.name === "draw" || beat.name === "build";
    // Over the cases card it may dip behind its top edge, as if peeking.
    const peek = beat.name === "show" ? 64 : 0;
    const above = 2.5; // units from the robot's center to the tip of its antenna
    const below = withFrame ? 4.5 : 1.35; // down past the frame and the hand that draws it, or to its thruster
    const pxPerUnit = (height * 0.46) / 3.2;
    const menu = 76;
    const room = Math.max(140, beat.free - menu - 48 + peek); // leaves air above the text
    const scale = Math.min(
      beat.name === "listen" ? 0.72 : withFrame ? 0.6 : 0.68,
      room / ((above + below) * pxPerUnit),
      (width * 0.86) / (3.6 * pxPerUnit),
    );
    const used = (above + below) * pxPerUnit * scale;
    const center = menu + 12 + (room - used) / 2 + above * pxPerUnit * scale;
    return {
      ...base,
      x: beat.name === "listen" ? 0.14 : beat.name === "show" ? 0.3 : 0,
      y: 1 - (2 * center) / height,
      s: scale,
    };
  };

  // --- Services: on a wide screen the robot operates the little interfaces ---
  type Px = [number, number];
  type Work = {
    /** Where its chest goes, in px on screen. */
    body: Px;
    /** What each hand touches, if anything. */
    left: Px | null;
    right: Px | null;
    /** How far the hands have reached, 0 to 1, and how hard they press. */
    reach: number;
    press: number;
    look: Px;
    glad: number;
    cheer: number;
  };
  type Service = { item: HTMLElement; vg: HTMLElement };
  const SERVICE_SCALE = 0.42;
  const LOOP = 7000; // every little interface runs on a 7 s loop
  let services: Service[] = [];
  let work: Work | null = null;
  const sync = { index: -1, at: 0, base: 0 };
  const within = (a: number, b: number, x: number) =>
    smooth(clamp01((x - a) / (b - a)));
  const mixPx = (a: Px, b: Px, k: number): Px => [
    mix(a[0], b[0], k),
    mix(a[1], b[1], k),
  ];
  const centerOf = (el: Element | null, fallback: Px): Px => {
    if (!el) return fallback;
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  const serviceWork = (time: number): Work | null => {
    if (!services.length || !services[0].item.isConnected)
      services = [
        ...root.querySelectorAll<HTMLElement>(
          '.svc-pin[data-staged="true"] .svc-item',
        ),
      ].flatMap((item) => {
        const vg = item.querySelector<HTMLElement>(".vg");
        return vg ? [{ item, vg }] : [];
      });
    const index = services.findIndex((s) => s.item.dataset.on === "true");
    if (index < 0) return null;
    const { vg } = services[index];
    const find = (q: string) => vg.querySelector<HTMLElement>(q);
    // The interfaces are CSS loops; read where theirs is, then keep time.
    if (index !== sync.index || time - sync.at > 2) {
      const ref = find(
        [".vg-press", ".vg-count", ".vg-app", ".vg-rank-you"][index] ?? "*",
      );
      const anim = ref?.getAnimations()[0];
      sync.index = index;
      sync.at = time;
      sync.base = Number(anim?.currentTime ?? 0);
    }
    const ph = ((sync.base + (time - sync.at) * 1000) % LOOP) / LOOP;
    const box = vg.getBoundingClientRect();
    const u = ((height * 0.46) / 3.2) * SERVICE_SCALE; // px per unit of robot
    const at = (fx: number, fy: number): Px => [
      box.left + box.width * fx,
      box.top + box.height * fy,
    ];

    if (index === 0) {
      // Shop: its hand is the pointer. It presses "Agregar", the cart counts
      // it and the seller answers.
      const button = centerOf(find(".vg-press"), at(0.5, 0.88));
      const there = within(0.03, 0.22, ph) * (1 - within(0.9, 0.98, ph));
      return {
        // It stands under the button and reaches up, so it never hides what it presses.
        body: mixPx(
          at(-0.12, 0.72),
          [button[0] - 0.75 * u, button[1] + 2.35 * u],
          there,
        ),
        left: null,
        right: button,
        reach: within(0.1, 0.26, ph) * (1 - within(0.37, 0.44, ph)),
        press: clamp01(1 - Math.abs(ph - 0.33) / 0.035),
        look:
          ph < 0.37
            ? button
            : ph < 0.47
              ? centerOf(find(".vg-badge"), at(0.9, 0.05))
              : centerOf(find(".vg-toast"), at(0.7, 0.88)),
        glad: within(0.5, 0.58, ph) * (1 - within(0.9, 0.97, ph)),
        cheer: 0,
      };
    }
    if (index === 1) {
      // Landing: it presses "Pedir presupuesto" and watches the enquiries climb.
      const button = centerOf(find(".vg-pulse"), at(0.2, 0.72));
      const there =
        ph < 0.5 ? 1 - within(0.16, 0.3, ph) : within(0.84, 0.96, ph);
      const watching = ph > 0.14 && ph < 0.86;
      return {
        body: mixPx(
          at(0.45, 1.13),
          [button[0] + 0.75 * u, button[1] + 2.35 * u],
          there,
        ),
        left: button,
        right: null,
        reach: ph < 0.5 ? 1 - within(0.1, 0.16, ph) : within(0.9, 0.98, ph),
        press: clamp01(1 - Math.abs(ph - 0.06) / 0.035),
        look: watching ? centerOf(find(".vg-count"), at(0.75, 0.3)) : button,
        glad: within(0.55, 0.68, ph) * (1 - within(0.84, 0.9, ph)),
        cheer: within(0.68, 0.72, ph) * (1 - within(0.8, 0.86, ph)),
      };
    }
    if (index === 2) {
      // Custom app: it drags the system across, over the spreadsheet.
      const app = find(".vg-app");
      const inset = app
        ? parseFloat(getComputedStyle(app).clipPath.split(" ")[1] ?? "0")
        : 0;
      const across =
        ph > 0.9 ? 1 - within(0.9, 1, ph) : 1 - clamp01(inset / 100);
      const grip = at(0.04 + across * 0.92, 0.5);
      return {
        body: [grip[0] + 0.35 * u, grip[1] + 1.75 * u],
        left: grip,
        right: null,
        reach: within(0.2, 0.3, ph) * (1 - within(0.54, 0.62, ph)),
        press: 0,
        look: ph < 0.3 ? at(0.45, 0.4) : ph < 0.56 ? grip : at(0.55, 0.35),
        glad: within(0.56, 0.64, ph) * (1 - within(0.86, 0.92, ph)),
        cheer: 0,
      };
    }
    // Presence: it lifts the business up to the first result, then watches
    // the visits grow.
    const rank = find(".vg-rank-you")?.getBoundingClientRect();
    if (!rank) return null;
    const holding = ph < 0.7 ? 1 - within(0.6, 0.68, ph) : within(0.92, 1, ph);
    const under: Px = [rank.left + rank.width * 0.74, rank.bottom + 2.25 * u];
    return {
      body: mixPx(at(0.62, 1.13), under, holding),
      left: [rank.left + rank.width * 0.6, rank.bottom + 0.12 * u],
      right: [rank.left + rank.width * 0.88, rank.bottom + 0.12 * u],
      reach: holding,
      press: 0,
      look:
        holding > 0.5
          ? [rank.left + rank.width * 0.5, rank.top]
          : at(0.86, 0.45),
      glad: within(0.64, 0.72, ph) * (1 - within(0.9, 0.96, ph)),
      cheer: within(0.7, 0.74, ph) * (1 - within(0.82, 0.88, ph)),
    };
  };
  /** A point on screen, as a place next to the robot at a given depth. */
  const reachFor = (px: Px, z: number): Vec => {
    const unit = Math.max(0.001, actor.scale.x);
    const wz = actor.position.z + z * unit;
    const spread = (DIST - wz) / DIST;
    return [
      (((2 * px[0]) / width - 1) * halfW * spread - actor.position.x) / unit,
      ((1 - (2 * px[1]) / height) * halfH * spread - actor.position.y) / unit,
      z,
    ];
  };
  let front = false;

  // --- Cases: on a wide screen it holds the case card, from a different place each case ---
  const GRIPS: { side: "top" | "left"; at: number }[] = [
    { side: "top", at: 0.72 },
    { side: "left", at: 0.36 },
    { side: "top", at: 0.26 },
    { side: "left", at: 0.68 },
    { side: "top", at: 0.88 },
  ];
  const GRIP_TIME = 1.1; // seconds to let go, duck behind the card and come out elsewhere
  type Hold = {
    side: "top" | "left";
    /** How far it has come out from behind the card, 0 to 1. */
    out: number;
    body: Px;
    scale: number;
    left: Px | null;
    right: Px | null;
    /** The card on screen: left, top, right, bottom. */
    box: [number, number, number, number];
  };
  let grab: Hold | null = null;
  const grip = { now: 0, from: 0, at: -10 };
  const holdOf = (beat: Beat, wanted: number, time: number): Hold | null => {
    const card = beat.card;
    if (!card) return null;
    if (wanted !== grip.now && time - grip.at > GRIP_TIME) {
      grip.from = grip.now;
      grip.now = wanted;
      grip.at = time;
    }
    const k = clamp01((time - grip.at) / GRIP_TIME);
    const leaving = k < 0.42;
    const { side, at } = GRIPS[(leaving ? grip.from : grip.now) % GRIPS.length];
    const out = leaving ? 1 - smooth(k / 0.42) : smooth((k - 0.42) / 0.58);
    // The card scrolls into place and away again; the robot goes with it.
    const scrollY = window.scrollY;
    const lead =
      scrollY < beat.top
        ? beat.top - scrollY
        : Math.min(0, beat.top + beat.height - height - scrollY);
    const top = card.top + lead;
    const perUnit = (height * 0.46) / 3.2;
    const box: Hold["box"] = [
      card.left,
      top,
      card.left + card.width,
      top + card.height,
    ];
    if (side === "top") {
      // Over the top edge: chest level with it, as big as the room above allows.
      const scale = Math.min(
        0.62,
        Math.max(70, card.top - 60) / (2.3 * perUnit),
      );
      const u = perUnit * scale;
      const x = card.left + card.width * at;
      return {
        side,
        out,
        scale,
        body: [x, mix(top + 3 * u, top + 0.3 * u, out)],
        left: [x - 0.9 * u, top + 0.08 * u],
        right: [x + 0.9 * u, top + 0.08 * u],
        box,
      };
    }
    // Round the left edge: half out, one hand on the edge.
    // As big as the gap between the text and the card allows.
    const scale = Math.min(
      0.6,
      Math.max(0.3, (card.left - width * 0.385) / (1.65 * perUnit)),
    );
    const u = perUnit * scale;
    const y = top + card.height * at;
    return {
      side,
      out,
      scale,
      body: [mix(card.left + 1.5 * u, card.left - 0.55 * u, out), y],
      left: null,
      right: [card.left + 0.1 * u, y - 0.75 * u],
      box,
    };
  };

  let activeEl: HTMLElement | null = null;
  let shotIndex = -1;
  let themeKey = "";
  let frameId = 0;
  let activeIndex = -1;
  let prevIndex = 0;
  let enteredAt = 0;
  let flights = 0;
  let sweepDir = -1;
  let flightFrom: Pose | null = null;
  let lastPose: Pose | null = null;
  let flip = 0;
  let waving = 0;
  let bornAt = -1;
  let reactAt = -10;
  let reactKind = 0;
  let offering = false;
  let pickedAt = -1;
  let overNow = false;
  let hover = 0;
  let rush = 0;
  let lastY = window.scrollY;
  let lastTime = 0;
  const hit = { x: -999, y: -999, r: 0 };
  const start = performance.now();
  const hand = { l: [...REST_L] as Vec, r: [...REST_R] as Vec };
  // The robot trails its target a little, which gives its moves some weight.
  const at = { x: 0, y: 0, s: 1, ready: false };
  const gaze = { yaw: 0, pitch: 0 };
  const vel = { x: 0, y: 0, px: 0, py: 0 };

  const render = () => {
    frameId = requestAnimationFrame(render);
    if (document.hidden || !beats.length) return;
    const time = (performance.now() - start) / 1000;
    const y = window.scrollY;

    // The scroll only decides which moment the page is on. Once that changes,
    // the robot flies there and plays its part on its own clock, at full frame
    // rate, whether or not the visitor keeps scrolling.
    const line = y + height * 0.5;
    let at0 = 0;
    for (let k = 0; k < beats.length; k++) if (beats[k].top <= line) at0 = k;
    // On narrow screens the text shares the column with the robot, so the
    // outgoing text steps aside as soon as the next section shows up.
    const textLine = y + height * (narrow ? 0.9 : 0.5);
    let textAt = 0;
    for (let k = 0; k < beats.length; k++)
      if (beats[k].top <= textLine) textAt = k;
    if (at0 !== activeIndex) {
      if (activeIndex !== -1 && lastPose) {
        prevIndex = activeIndex;
        flightFrom = { ...lastPose };
        // The arc bows toward the middle of the screen, on the side it leaves from.
        sweepDir = -Math.sign(lastPose.x || 1);
        flights++;
      }
      activeIndex = at0;
      enteredAt = time;
    }
    const act = beats[activeIndex];
    const flying = flightFrom !== null && time - enteredAt < FLIGHT;
    // While it flies, `cur` is the moment it leaves and `next` the one it heads to.
    const cur = flying ? (beats[prevIndex] ?? act) : act;
    const next = flying ? act : undefined;
    const t = flying ? smooth((time - enteredAt) / FLIGHT) : 0;
    work = !narrow && act.name === "services" ? serviceWork(time) : null;
    // The case card it holds: the one of the moment it is in, or the one it is just leaving.
    const showing =
      narrow || !act
        ? null
        : act.name === "show"
          ? act
          : flying && cur.name === "show" && t < 0.5
            ? cur
            : null;
    grab = showing
      ? holdOf(
          showing,
          Math.min(
            SHOTS.length - 1,
            Math.floor(
              clamp01(
                (y - showing.top) / Math.max(1, showing.height - height),
              ) * SHOTS.length,
            ),
          ),
          time,
        )
      : null;
    // Working on a service it comes in front of the window; elsewhere it stays behind the page.
    const inFront =
      !narrow &&
      ((work !== null && (!flying || t > 0.6)) ||
        (grab !== null && (!flying || t > 0.6 || cur.name === "show")) ||
        (flying && cur.name === "services" && t < 0.5));
    // In front of the page it still stands behind the card: nothing of it is
    // drawn inside the card's rectangle, except its hands.
    if (grab && inFront) {
      const [l, tp, r, bt] = grab.box;
      const xl = ((2 * l) / width - 1) * halfW;
      const xr = ((2 * r) / width - 1) * halfW;
      const yt = (1 - (2 * tp) / height) * halfH;
      const yb = (1 - (2 * bt) / height) * halfH;
      // Each plane passes through the camera and one edge of the card.
      cover[0].normal.set(0, DIST, yt).normalize(); // shown above the top edge
      cover[0].constant = -cover[0].normal.y * yt;
      cover[1].normal.set(-DIST, 0, -xl).normalize(); // shown left of the left edge
      cover[1].constant = -cover[1].normal.x * xl;
      cover[2].normal.set(DIST, 0, xr).normalize(); // shown right of the right edge
      cover[2].constant = -cover[2].normal.x * xr;
      cover[3].normal.set(0, -DIST, -yb).normalize(); // shown below the bottom edge
      cover[3].constant = -cover[3].normal.y * yb;
    } else {
      cover[0].normal.set(0, 1, 0);
      cover[0].constant = 1e6;
    }
    if (inFront !== front) {
      front = inFront;
      if (front) root.dataset.front = "on";
      else delete root.dataset.front;
    }
    /** How far a moment has played, 0 to 1: by the clock, starting once the robot arrives. */
    const played = (name: string) =>
      name === act.name
        ? clamp01(
            (time - enteredAt - (flightFrom ? FLIGHT * 0.7 : 0)) /
              (PLAY[name] ?? 2.5),
          )
        : 1;
    /** How far the page has scrolled through a moment; only for what the scroll itself picks. */
    const scrolled = (beat: Beat) =>
      beat.height - height < height * 0.6
        ? // A section that just scrolls by: from the moment it becomes the
          // active one until the next one does.
          clamp01((y + height / 2 - beat.top) / Math.max(1, beat.height))
        : clamp01((y - beat.top) / Math.max(1, beat.height - height));
    const progress = (beat: Beat) =>
      BY_SCROLL.has(beat.name) ? scrolled(beat) : played(beat.name);

    const reading = beats[textAt].el;
    if (reading !== activeEl) {
      activeEl?.removeAttribute("data-on");
      reading.setAttribute("data-on", "true");
      activeEl = reading;
    }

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
      root.style.setProperty("--on", tone.on);
      root.style.setProperty("--accent", tone.accent);
      root.style.setProperty("--mute", tone.mute);
      root.style.setProperty("--line", tone.line);
    }
    root.style.setProperty("--wipe", wipe.toFixed(3));

    const table = narrow ? NARROW : WIDE;
    const goal = place(table[act.name] ?? table.hero, act);
    const now: Pose =
      flying && flightFrom ? mixPose(flightFrom, goal, t) : { ...goal };
    // On narrow screens the closing section scrolls, and the robot goes up with it.
    if (narrow && act.name === "contact") now.y += (2 * (y - act.top)) / height;
    const weight = (name: string) =>
      (cur.name === name ? 1 - t : 0) + (next?.name === name ? t : 0);
    if (act.name !== "hero" && act.name !== "listen") loadShots();

    // It does not stand still. Every moment has a route that plays with the
    // scroll (it comes closer, crosses over, changes perch), and on top of that
    // it wanders a little on its own.
    const routeOf = (name: string, q: number): Vec => {
      switch (name) {
        case "hero":
          return [-0.06 * q, -0.05 * q, 0];
        case "listen":
          // It leans in to listen, without covering what it is being told.
          return [-0.02 * q, 0.04 * q, 0.1 * q];
        case "show":
          if (grab)
            return [
              Math.sin(time * 0.9) * 0.008,
              Math.cos(time * 0.7) * 0.012,
              0,
            ];
          return [
            Math.sin(q * Math.PI * 5) * 0.035,
            Math.cos(q * Math.PI * 5) * 0.05,
            0,
          ];
        case "key":
          return [0.14 * (1 - q), 0.1 * (1 - q), -0.35 * (1 - smooth(q))];
        case "team":
          // It comes up from below and settles beside the photo.
          return [
            0.06 * Math.sin(q * Math.PI),
            -0.4 * (1 - smooth(clamp01(q * 2))),
            0,
          ];
        case "services": {
          if (work) return [0, 0, 0];
          const f = Math.min(PERCHES.length - 1.001, q * PERCHES.length);
          const a = PERCHES[Math.floor(f)];
          const b = PERCHES[Math.min(PERCHES.length - 1, Math.floor(f) + 1)];
          const hop = smooth(clamp01(((f % 1) - 0.7) / 0.3));
          return [mix(a[0], b[0], hop), mix(a[1], b[1], hop), 0];
        }
        case "voices":
          return [0, 0.25 - 0.6 * q, 0];
        case "faq":
          return [Math.sin(time * 0.45) * 0.1, 0, 0];
        case "contact":
          return [Math.cos(time * 0.6) * 0.05, Math.sin(time * 0.6) * 0.07, 0];
        default:
          return [0, 0, 0];
      }
    };
    const route = mixVec(
      routeOf(cur.name, progress(cur)),
      next
        ? routeOf(next.name, progress(next))
        : routeOf(cur.name, progress(cur)),
      t,
    );
    const reach = narrow ? 0.3 : 1; // on narrow screens there is far less room to roam
    const wander =
      mix(WANDER[cur.name] ?? 0.02, WANDER[next?.name ?? cur.name] ?? 0.02, t) *
      (narrow ? 0.5 : 1);
    now.x +=
      route[0] * reach +
      (Math.sin(time * 0.37) * 0.5 +
        Math.sin(time * 0.61 + 1.3) * 0.3 +
        Math.sin(time * 1.07 + 4) * 0.2) *
        wander;
    now.y +=
      route[1] * reach +
      (Math.sin(time * 0.43 + 2) * 0.5 +
        Math.sin(time * 0.71) * 0.3 +
        Math.sin(time * 1.19 + 1) * 0.2) *
        wander;
    if (!narrow) now.s *= 1 + route[2];

    // With nothing to do, it tries on a pose for a few seconds, then another.
    const CYCLE = 6.5;
    const idlePose = IDLE[Math.floor(time / CYCLE) % IDLE.length];
    const phase = time % CYCLE;
    const busy =
      weight("draw") +
      weight("build") +
      weight("listen") +
      weight("key") +
      (narrow ? 0 : weight("team")) +
      (work || grab ? 1 : 0) +
      (time - reactAt < 1.15 ? 1 : 0) +
      waving +
      Math.abs(rush) * 3;
    const idle =
      smooth(clamp01((phase - 1.2) / 0.7)) *
      (1 - smooth(clamp01((phase - 4.8) / 0.7))) *
      clamp01(1 - busy);
    now.tilt += idle * idlePose.tilt;
    now.eye = mix(now.eye, idlePose.eye, idle);
    if (work) now.eye = mix(now.eye, 0.55, work.glad * weight("services"));
    lastPose = now;

    pointer.sx += (pointer.x - pointer.sx) * 0.06;
    pointer.sy += (pointer.y - pointer.sy) * 0.06;

    // Props.
    const frameAt: Vec = narrow ? [0, -2.6, 0] : [-3.05, 0.3, 0];
    const drawn =
      weight("draw") * played("draw") + weight("build") + weight("show");
    const filled = weight("build") * played("build") + weight("show");
    const shown = weight("show");
    const frameScale = Math.max(0.0001, smooth(clamp01(now.frame)));

    flip *= 0.9;
    frame.position.set(...frameAt);
    frame.scale.setScalar(frameScale);
    frame.rotation.y = (narrow ? 0 : 0.16) + flip * 0.7;
    const penAt = drawn / 0.85;
    edges.forEach((edge, k) => {
      const amount = Math.max(0.0001, clamp01(penAt * 4 - k));
      if (edge.horizontal) edge.pivot.scale.x = amount;
      else edge.pivot.scale.y = amount;
    });
    const step = filled * (blocks.length + 0.6);
    blocks.forEach((block, k) => {
      const amount = smooth(clamp01(step - k));
      // Each piece leaves the hand that places it and clicks into its slot.
      const rest = k % 2 === 0 ? REST_R : REST_L;
      const fromX = (rest[0] - frameAt[0]) / frameScale;
      const fromY = (rest[1] - frameAt[1]) / frameScale;
      block.mesh.position.set(
        mix(fromX, block.x, amount),
        mix(fromY, block.y, amount),
        mix(0.9, 0.06, amount),
      );
      block.mesh.rotation.z = (1 - amount) * 0.6;
      const pop =
        amount < 1 ? amount * (1 + 0.2 * Math.sin(amount * Math.PI)) : 1;
      block.mesh.scale.setScalar(Math.max(0.0001, pop * (1 - shown)));
    });
    bezel.scale.setScalar(Math.max(0.0001, shown));
    const index = Math.min(
      SHOTS.length - 1,
      Math.floor((act.name === "show" ? scrolled(act) : 0) * SHOTS.length),
    );
    if (shown > 0.01 && index !== shotIndex && shots[index]) {
      if (shotIndex !== -1) flip = 1; // the screen turns as the case changes
      shotIndex = index;
      screenMaterial.map = shots[index];
      screenMaterial.needsUpdate = true;
      options.onShot?.(index);
    }
    screenMaterial.opacity = screenMaterial.map ? shown * (1 - flip * 0.6) : 0;

    bubble.position.set(
      narrow ? -1.2 : -1.95,
      (narrow ? 1.75 : 1.85) + Math.sin(time * 1.3) * 0.05,
      0.2,
    );
    bubble.scale.setScalar(Math.max(0.0001, smooth(clamp01(now.bubble))));
    dots.forEach(
      (dot, k) =>
        (dot.position.y = Math.max(0, Math.sin(time * 5 - k * 0.7)) * 0.12),
    );

    // The key: the robot holds it out to the visitor, and a click takes it.
    const give = weight("key") * smooth(played("key"));
    const taken = pickedAt < 0 ? 0 : clamp01((time - pickedAt) / 0.75);
    const offer = give * (1 - smooth(clamp01(taken * 2)));
    offering = act.name === "key" && !flying && give > 0.6 && pickedAt < 0;
    // Where the camera is, seen from the robot: the key flies there when taken.
    const camX = -actor.position.x / Math.max(0.001, actor.scale.x);
    const camY = -actor.position.y / Math.max(0.001, actor.scale.x);
    const camZ = (DIST - actor.position.z) / Math.max(0.001, actor.scale.x);
    const fly = 0.86 * Math.pow(taken, 1.6);
    keyProp.position.set(
      mix(-0.2, camX, fly),
      mix(-0.25 + give * 0.3 + Math.sin(time * 1.8) * 0.05, camY, fly),
      mix(1.2 + give * 1.2, camZ, fly),
    );
    keyProp.rotation.set(0.1, Math.sin(time * 1.1) * 0.5 + taken * 2.4, -0.5);
    keyProp.scale.setScalar(
      Math.max(
        0.0001,
        smooth(clamp01(now.key)) *
          (0.75 + give * 0.2) *
          (1 + (offering ? Math.sin(time * 4.2) * 0.05 : 0)) *
          (1 - smooth(clamp01((taken - 0.75) / 0.25))),
      ),
    );

    // Robot: it follows its mark with a little lag, drifts while idle, hops
    // between moments and moves along with whatever it is working on.
    if (!at.ready)
      Object.assign(at, { x: now.x, y: now.y, s: now.s, ready: true });
    const lagX = now.x - at.x;
    at.x += lagX * 0.12;
    at.y += (now.y - at.y) * 0.12;
    at.s += (now.s - at.s) * 0.12;
    const unit = ((2 * halfH * 0.46) / 3.2) * at.s;
    const travel = Math.sin(t * Math.PI);
    const [penX, penY] = outlinePoint(penAt);
    const slot = blocks[Math.min(blocks.length - 1, Math.floor(step))];
    const follow =
      weight("draw") * (penX / FRAME_W) * 0.5 +
      weight("build") * (slot.x / FRAME_W) * 0.35;
    // Clicked: it answers with one of five gestures, taking turns: a spin
    // with a jump, two bounces, a nod with a thumbs-up, a somersault and a wink.
    const since = clamp01((time - reactAt) / 1.15);
    const kind = since < 1 ? reactKind : -1;
    const reacting = kind === -1 ? 0 : Math.sin(since * Math.PI);
    const cheering = Math.max(
      kind === 0 || kind === 1 || kind === 3 ? reacting : 0,
      work ? work.cheer * weight("services") : 0,
    );
    const spin = kind === 0 ? Math.PI * 2 * smooth(since) : 0;
    const somersault = kind === 3 ? Math.PI * 2 * smooth(since) : 0;
    const hop =
      kind === 0 || kind === 3
        ? reacting * 0.8
        : kind === 1
          ? Math.abs(Math.sin(since * Math.PI * 2)) * 0.45
          : 0;
    const yes =
      kind === 2 ? Math.sin(since * Math.PI * 4) * 0.28 * reacting : 0;
    const wink = kind === 4 ? reacting : 0;

    // Scrolling fast pushes it around: it leans, its hands trail behind and its eyes open wide.
    const dt = Math.max(0.001, time - lastTime);
    const speed = MathUtils.clamp((y - lastY) / dt / (height * 4), -1, 1);
    lastY = y;
    lastTime = time;
    rush += (speed - rush) * 0.12;
    // With the pointer on it, it perks up and looks straight at the visitor.
    hover += ((overNow ? 1 : 0) - hover) * 0.12;

    const driftX = Math.sin(time * 0.7) * 0.1 + follow;
    const driftY =
      Math.sin(time * 1.1) * 0.08 +
      travel * 0.45 +
      flip * 0.25 +
      hop +
      rush * 0.5 +
      hover * 0.1;
    // Arrival: the first time it is drawn it flies up into place, turning,
    // and overshoots a touch before it settles.
    if (bornAt < 0) bornAt = time;
    const k = clamp01((time - bornAt) / 1.5) - 1;
    const arriving = -(2.70158 * k * k * k + 1.70158 * k * k);
    // It uses the whole space. Between moments it flies a wide arc across the
    // screen, alternately swooping toward the camera and off into the distance,
    // and while it waits it circles in depth.
    const toward = flights % 2 === 0;
    const sweep = sweepDir * travel * (narrow ? 0.16 : 0.3) * halfW;
    const orbit =
      weight("hero") +
      weight("contact") +
      weight("voices") * 0.6 +
      weight("faq") * 0.6;
    const depth =
      travel * (toward ? 5 : -10) * (narrow ? 0.4 : 1) +
      Math.sin(time * 0.31) * 1.3 +
      Math.sin(time * 0.25) * 2.6 * orbit * (narrow ? 0.4 : 1);
    // On a wide screen it never ends up cut by the edge.
    const edge = narrow ? Infinity : Math.max(0, halfW * 0.95 - 1.3 * unit);
    actor.position.set(
      MathUtils.clamp(
        at.x * halfW +
          driftX * unit +
          sweep +
          Math.cos(time * 0.25) * 0.05 * halfW * orbit,
        -edge,
        edge,
      ),
      at.y * halfH + driftY * unit - arriving * halfH * 2.2,
      depth,
    );
    // A barrel roll on the passes that come close to the camera.
    const roll = toward && t > 0 && t < 1 ? smooth(t) * Math.PI * 2 : 0;
    actor.scale.setScalar(unit);
    // It banks into its own movement and turns toward where it is going.
    vel.x += ((actor.position.x - vel.px) / dt / halfW - vel.x) * 0.15;
    vel.y += ((actor.position.y - vel.py) / dt / halfH - vel.y) * 0.15;
    vel.px = actor.position.x;
    vel.py = actor.position.y;
    const bank = MathUtils.clamp(-vel.x * 0.45, -0.4, 0.4);
    const heading = MathUtils.clamp(vel.x * 0.7, -0.6, 0.6);
    // Where it is on screen, for clicks: nearer means bigger and further from the center.
    const near = DIST / (DIST - depth);
    hit.x = (((actor.position.x * near) / halfW + 1) / 2) * width;
    hit.y =
      ((1 - ((actor.position.y + 0.6 * unit) * near) / halfH) / 2) * height;
    hit.r = (unit / (2 * halfH)) * height * 1.7 * near;

    // Where it looks: at what it is doing, and at the pointer when it is free.
    // Each focus is a point next to the robot plus how much it holds its gaze.
    const focusOf = (name: string): Vec => {
      switch (name) {
        case "listen":
          return [-1.95, 1.85, 0.6];
        case "draw":
          return [frameAt[0] + penX, frameAt[1] + penY, 1];
        case "build":
          return [frameAt[0] + slot.x, frameAt[1] + slot.y, 1];
        case "show":
          return grab ? [0, 1.2, 0] : [frameAt[0], frameAt[1], 0.85];
        case "key":
          return [-0.2, 0.3, 0.6 * (1 - give)];
        case "team":
          return narrow ? [0, -2, 0.5] : [3.6, 2.4, 0.9];
        case "services": {
          if (!work) return [-2.6, -1.6, 0.75];
          const seen = reachFor(work.look, 0);
          return [seen[0], seen[1], 0.95];
        }
        case "voices":
          return [-3.2, -1.4, 0.75];
        case "faq":
          return [3.4, 0.8, 0.8];
        default:
          return [0, 1.2, 0];
      }
    };
    const focus = mixVec(
      focusOf(cur.name),
      next ? focusOf(next.name) : focusOf(cur.name),
      t,
    );
    const hold = focus[2] * (1 - hover);
    gaze.yaw +=
      (mix(pointer.sx * 0.9, Math.atan2(focus[0], 3.2), hold) - gaze.yaw) * 0.1;
    gaze.pitch +=
      (mix(pointer.sy * 0.5, -Math.atan2(focus[1] - 1.42, 3.4), hold) -
        gaze.pitch) *
      0.1;
    // When nothing holds its attention it glances around.
    const glance =
      Math.sin(time * 0.5) * Math.sin(time * 0.23) * 0.14 * (1 - hold);

    robot.rotation.y =
      now.ry * (1 - hold) +
      gaze.yaw * 0.55 +
      heading * (1 - hold) +
      spin +
      arriving * Math.PI * 1.5;
    robot.rotation.z =
      roll + bank + Math.sin(time * 1.3) * 0.03 - gaze.yaw * 0.06;
    robot.rotation.x =
      weight("listen") * 0.12 +
      (weight("draw") + weight("build")) * 0.08 +
      offer * 0.16 -
      rush * 0.4 +
      somersault;
    const press =
      weight("build") * Math.abs(Math.sin((step % 1) * Math.PI)) * 0.1;
    const lift = weight("contact") * Math.abs(Math.sin(time * 3.2)) * 0.1;
    body.position.y = Math.sin(time * 1.9) * 0.09 + lift + press;
    body.rotation.z = Math.sin(time * 0.95) * 0.035;
    const nod = weight("listen") * Math.sin(time * 2.4) * 0.07;
    head.rotation.set(
      gaze.pitch + nod + yes - rush * 0.25,
      gaze.yaw * 0.5 + glance,
      now.tilt + Math.sin(time * 0.9) * 0.03 + wink * 0.25,
    );

    const blink = time % 3.6 < 0.13 ? 0.12 : 1;
    const smiling = Math.max(
      smooth(clamp01((0.9 - now.eye) / 0.3)),
      Math.min(1, cheering * 3),
    );
    const eyeShift = MathUtils.clamp(gaze.yaw * 0.16, -0.12, 0.12);
    const wide = 1 + hover * 0.25 + Math.abs(rush) * 0.5;
    for (const eye of eyes) {
      eye.open.position.set(eye.x + eyeShift, -0.02 - gaze.pitch * 0.12, 0.6);
      eye.smile.position.x = eye.x + eyeShift;
      // A wink closes just one eye.
      const shut = eye.x > 0 ? 1 - wink * 0.92 : 1;
      eye.open.scale.set(
        1,
        Math.max(0.0001, now.eye * wide * blink * shut * (1 - smiling)),
        1,
      );
      eye.smile.scale.setScalar(Math.max(0.0001, smiling));
    }
    tip.scale.setScalar(1 + Math.sin(time * 4) * 0.18 + hover * 0.6);
    const thrust = Math.min(1.2, Math.hypot(vel.x, vel.y) * 1.6);
    jet.scale.set(
      1 + Math.sin(time * 11) * 0.08 + thrust * 0.3,
      1 + Math.sin(time * 13) * 0.14 + thrust,
      1,
    );
    shadow.scale.setScalar(front ? 0.0001 : 1 - body.position.y * 1.5);

    // Hands: the pose, plus whatever the beat has them doing.
    // Offering the key, both hands reach out under it; once it is taken they rest.
    const gave = weight("key") * smooth(taken);
    let targetL: Vec = mixVec(
      mixVec(now.lh, [-0.4, -0.62, 1.95], offer),
      REST_L,
      gave,
    );
    let targetR: Vec = mixVec(
      mixVec(now.rh, [0.3, -0.62, 1.95], offer),
      REST_R,
      gave,
    );
    if (idle > 0.01) {
      targetL = mixVec(targetL, idlePose.l, idle);
      targetR = mixVec(targetR, idlePose.r, idle);
    }
    if (work) {
      const working = weight("services") * work.reach;
      const depth = 0.75 + work.press * 0.45;
      if (work.left)
        targetL = mixVec(targetL, reachFor(work.left, depth), working);
      if (work.right)
        targetR = mixVec(targetR, reachFor(work.right, depth), working);
    }
    if (grab) {
      const holding = weight("show") * smooth(clamp01(grab.out * 1.6 - 0.4));
      if (grab.left)
        targetL = mixVec(targetL, reachFor(grab.left, 0.7), holding);
      if (grab.right)
        targetR = mixVec(targetR, reachFor(grab.right, 0.7), holding);
    }
    const drawing = weight("draw");
    if (drawing > 0.01) {
      const [px, py] = outlinePoint(penAt);
      const tipAt: Vec = [
        frameAt[0] + px - PEN_TIP[0],
        frameAt[1] + py - PEN_TIP[1],
        0.3,
      ];
      targetR = mixVec(targetR, tipAt, drawing);
    }
    pen.scale.setScalar(Math.max(0.0001, smooth(clamp01(drawing * 1.6))));
    const building = weight("build");
    if (building > 0.01 && step < blocks.length) {
      const block = blocks[Math.floor(step)];
      const reach = Math.sin((step % 1) * Math.PI) * building;
      const slot: Vec = [frameAt[0] + block.x, frameAt[1] + block.y, 0.7];
      if (Math.floor(step) % 2 === 0) targetR = mixVec(targetR, slot, reach);
      else targetL = mixVec(targetL, slot, reach);
    }
    // In the hero it waves hello now and then; at the end it keeps waving.
    const wantsWave =
      now.wave *
      (cur.name === "hero" && t < 0.5 ? (time % 7 < 2.6 ? 1 : 0) : 1);
    waving += (wantsWave - waving) * 0.08;
    if (waving > 0.01) targetR = mixVec(targetR, [1.25, 1.1, 0.3], waving);
    if (kind === 3) {
      // Hands tuck in for the somersault, so it turns as one piece.
      targetL = mixVec(targetL, [-0.55, 0.25, 0.3], reacting);
      targetR = mixVec(targetR, [0.55, 0.25, 0.3], reacting);
    } else if (cheering > 0.01) {
      targetL = [
        targetL[0] - cheering * 0.2,
        targetL[1] + cheering * 0.95,
        targetL[2],
      ];
      targetR = [
        targetR[0] + cheering * 0.2,
        targetR[1] + cheering * 0.95,
        targetR[2],
      ];
    } else if (kind === 2) {
      targetR = mixVec(targetR, [0.85, 0.55, 1.1], reacting); // a thumbs-up toward the visitor
    } else if (kind === 4) {
      targetR = mixVec(targetR, [1.25, 1.15, 0.3], reacting);
    }
    targetL = [targetL[0], targetL[1] + rush * 0.7, targetL[2]];
    targetR = [targetR[0], targetR[1] + rush * 0.7, targetR[2]];
    if (flip > 0.02) {
      targetL = [targetL[0] - flip * 0.25, targetL[1] + flip * 0.6, targetL[2]];
      targetR = [targetR[0] + flip * 0.25, targetR[1] + flip * 0.6, targetR[2]];
    }
    hand.l = mixVec(hand.l, targetL, 0.14);
    hand.r = mixVec(hand.r, targetR, 0.14);
    // Behind the card its hands go with it.
    const handsOut = grab && front ? smooth(clamp01(grab.out * 2.2 - 0.5)) : 1;
    handL.scale.setScalar(Math.max(0.0001, handsOut));
    handR.scale.setScalar(Math.max(0.0001, handsOut));
    handL.position.set(
      hand.l[0],
      hand.l[1] + Math.sin(time * 1.7) * 0.07,
      hand.l[2],
    );
    handR.position.set(
      hand.r[0],
      hand.r[1] + Math.sin(time * 1.7 + 1) * 0.07,
      hand.r[2],
    );
    handR.rotation.z =
      waving * Math.sin(time * 7) * 0.45 -
      weight("team") * (narrow ? 0 : 1.1) +
      wink * Math.sin(time * 9) * 0.5;
    handL.rotation.x = handR.rotation.x = -offer * 0.5;

    // A soft light under the robot, where the page is dark.
    root.style.setProperty("--rx", `${((at.x + 1) / 2) * 100}%`);
    root.style.setProperty("--ry", `${((1 - at.y) / 2) * 100}%`);

    renderer.render(scene, camera);
  };
  frameId = requestAnimationFrame(render);

  return {
    measure,
    destroy() {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      delete root.dataset.front;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      root.style.cursor = "";
      window.removeEventListener("resize", measure);
      activeEl?.removeAttribute("data-on");
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
