import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { gsap } from "gsap";

/*
 * The photo studio every scene is shot in: a painted wall with one word on it,
 * a polished floor, softboxes and a camera. It knows nothing about the pieces.
 */

/** What changes from one scene to the next. */
export type Look = {
  /** Wall paint, and the light that falls on it behind the subject. */
  bg: string;
  glow: string;
  radius: number;
  word: string;
  wordColor: string;
  /** Height of the word on screen, from -0.5 (bottom) to 0.5 (top). */
  wordY: number;
  mirror: number;
  vignette: number;
  wallShade: number;
  floorShade: number;
  rim: number;
  key: number;
  env: number;
};

const LOOK_AT = 2.05;
const FOV = 26;
const WALL_Z = -2.6;
const WORD_W = 2560;
const WORD_H = 560;

function softbox() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const img = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const u = Math.min(1, Math.min(x, 127 - x) / 22);
      const v = Math.min(1, Math.min(y, 127 - y) / 22);
      const e = u * v;
      const k = (y * 128 + x) * 4;
      img.data[k] =
        img.data[k + 1] =
        img.data[k + 2] =
          255 * e * e * (3 - 2 * e);
      img.data[k + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The softboxes around the set: what every glossy surface reflects. */
function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  const map = softbox();
  s.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(20, 32, 16),
      new THREE.MeshBasicMaterial({ color: "#17140f", side: THREE.BackSide }),
    ),
  );
  const box = (
    w: number,
    h: number,
    at: [number, number, number],
    power: number,
    color: string,
  ) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    m.material.color.set(color).multiplyScalar(power);
    m.position.set(...at);
    m.lookAt(0, 1, 0);
    s.add(m);
  };
  box(11, 8, [0, 10, 2], 7, "#fff3e4");
  box(2.2, 11, [-10, 3, 4], 15, "#ffffff");
  box(1.4, 10, [10, 3, 5], 11, "#fff6ea");
  box(5, 7, [9, 4, -7], 8, "#ff8a3a");
  box(5, 7, [-9, 4, -7], 6, "#dfe9ff");
  box(8, 3, [0, -1, 11], 1.1, "#ffe9d2");
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.012);
  pm.dispose();
  map.dispose();
  return rt;
}

/** Floor that mirrors the set, blurred. */
class Mirror {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  target: THREE.WebGLRenderTarget;
  private cam = new THREE.PerspectiveCamera();
  private p = new THREE.Vector3();
  private d = new THREE.Vector3();

  constructor(size: number) {
    this.target = new THREE.WebGLRenderTarget(size, size, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 40),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          t: { value: this.target.texture },
          m: { value: new THREE.Matrix4() },
          k: { value: 0.4 },
        },
        vertexShader: `uniform mat4 m; varying vec4 q; varying vec3 w;
          void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; q=m*p; gl_Position=projectionMatrix*viewMatrix*p; }`,
        fragmentShader: `uniform sampler2D t; uniform float k; varying vec4 q; varying vec3 w;
          float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
          void main(){
            vec2 uv=q.xy/q.w; float a=h(gl_FragCoord.xy)*6.283; vec4 c=vec4(0.);
            for(int i=0;i<12;i++){ float r=sqrt((float(i)+.5)/12.)*.011; a+=2.39996;
              c+=textureLod(t,uv+vec2(cos(a),sin(a)*1.7)*r,1.6); }
            c/=12.;
            float fade=smoothstep(9.,1.,length(w.xz*vec2(.7,1.)));
            gl_FragColor=vec4(c.rgb/max(c.a,.001),c.a*k*fade);
          }`,
      }),
    );
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.renderOrder = -5;
  }

  get strength() {
    return this.mesh.material.uniforms.k as { value: number };
  }

  capture(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
  ) {
    const { cam: c, p, d } = this;
    camera.getWorldPosition(p);
    camera.getWorldDirection(d);
    c.position.set(p.x, -p.y, p.z);
    c.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    c.up.y *= -1;
    c.lookAt(p.x + d.x, -(p.y + d.y), p.z + d.z);
    c.projectionMatrix.copy(camera.projectionMatrix);
    c.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    c.updateMatrixWorld();
    (this.mesh.material.uniforms.m.value as THREE.Matrix4)
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(c.projectionMatrix)
      .multiply(c.matrixWorldInverse);
    renderer.setRenderTarget(this.target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, c);
    renderer.setRenderTarget(null);
  }

  dispose() {
    this.target.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

const Finish = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    vig: { value: 0.5 },
  },
  vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time,vig; varying vec2 v;
    float h(vec2 p){ p=fract(p*vec2(443.8,441.4)); p+=dot(p,p.yx+19.19); return fract(p.x*p.y); }
    void main(){ vec2 d=v-.5; float r=dot(d,d); vec2 o=d*r*.0028;
      vec3 c=vec3(texture2D(tDiffuse,v+o).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-o).b);
      c*=1.-vig*smoothstep(.12,.62,r); c+=(h(v*1000.+fract(time))-.5)*.016;
      gl_FragColor=vec4(c,1.); }`,
};

export type Studio = ReturnType<typeof createStudio>;

export function createStudio(
  canvas: HTMLCanvasElement,
  opts: { font: string; small: boolean; still: boolean },
) {
  const { font, small, still } = opts;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  const env = studioEnvironment(renderer);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.75;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 80);
  /** Where the camera stands when nobody moves it; layouts measure from here. */
  const rest = new THREE.PerspectiveCamera(FOV, 1, 0.5, 80);

  // The wall, painted edge to edge.
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        a: { value: new THREE.Color("#0b0b0c") },
        b: { value: new THREE.Color("#0b0b0c") },
        c: { value: new THREE.Vector2(0.62, 0.6) },
        r: { value: 0.7 },
        ar: { value: 1 },
      },
      vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }`,
      fragmentShader: `uniform vec3 a,b; uniform vec2 c; uniform float r,ar; varying vec2 v;
        float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
        void main(){ vec2 d=(v-c)*vec2(max(ar,1.),1.); float g=exp(-dot(d,d)/(r*r)*2.2);
          vec3 k=mix(a,b,g); k*=1.-.3*smoothstep(.34,.0,v.y); k+=(h(gl_FragCoord.xy)-.5)*.004;
          gl_FragColor=vec4(k,1.); }`,
    }),
  );
  wall.frustumCulled = false;
  wall.renderOrder = -100;

  const key = new THREE.DirectionalLight("#fff1df", 2.6);
  key.position.set(-4.5, 8, 7.5);
  key.target.position.set(0, 1.2, 0);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(key.shadow.camera, {
    left: -8,
    right: 8,
    top: 7,
    bottom: -5,
    near: 1,
    far: 26,
  });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  const rim = new THREE.SpotLight("#ff7a22", 260, 30, 0.7, 0.8);
  rim.position.set(6, 5.5, -5);
  rim.target.position.set(0, 1.4, 0);
  const kick = new THREE.SpotLight("#dbe7ff", 120, 30, 0.7, 0.9);
  kick.position.set(-6.5, 4, -4.5);
  kick.target.position.set(0, 1.6, 0);

  // Wall and floor only catch shadows; the paint is the backdrop itself.
  const wallShade = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 20),
    new THREE.ShadowMaterial({ opacity: 0.4 }),
  );
  wallShade.position.set(0, 10, WALL_Z + 0.05);
  wallShade.receiveShadow = true;
  const floorShade = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 20),
    new THREE.ShadowMaterial({ opacity: 0.45 }),
  );
  floorShade.rotation.x = -Math.PI / 2;
  floorShade.position.y = 0.003;
  floorShade.receiveShadow = true;
  floorShade.renderOrder = -4;
  const mirror = new Mirror(small ? 512 : 1024);

  // The word painted on the wall.
  const wordCanvas = document.createElement("canvas");
  wordCanvas.width = WORD_W;
  wordCanvas.height = WORD_H;
  const wordTex = new THREE.CanvasTexture(wordCanvas);
  wordTex.colorSpace = THREE.SRGBColorSpace;
  wordTex.anisotropy = 8;
  const word = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: wordTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    }),
  );
  word.renderOrder = -10;
  const painted = { text: "", color: "#fff", y: 0.12, k: 1, size: 1, span: 1 };

  function paintWord() {
    const g = wordCanvas.getContext("2d")!;
    const face = (f: number) => {
      g.font = `900 expanded ${f}px ${font}, Arial Black, sans-serif`;
      g.letterSpacing = `${-f * 0.035}px`;
    };
    g.clearRect(0, 0, WORD_W, WORD_H);
    face(400);
    const size = Math.min(
      440,
      (400 * (WORD_W - 60)) / g.measureText(painted.text).width,
    );
    face(size);
    const span = g.measureText(painted.text).width;
    g.fillStyle = painted.color;
    g.fillText(painted.text, (WORD_W - span) / 2, 410);
    painted.size = size;
    painted.span = span;
    wordTex.needsUpdate = true;
  }

  scene.add(
    wall,
    key,
    key.target,
    rim,
    rim.target,
    kick,
    kick.target,
    wallShade,
    floorShade,
    mirror.mesh,
    word,
  );

  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      samples: 4,
    }),
  );
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.3, 0.7, 1.05);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const finish = new ShaderPass(Finish);
  composer.addPass(finish);

  const pointer = new THREE.Vector2();
  const soft = new THREE.Vector2();
  /** How recently the mouse moved, 0 to 1. Touch never drags the scene. */
  const mouse = { v: 0, hold: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch" || still) return;
    pointer.set(
      (e.clientX / window.innerWidth) * 2 - 1,
      1 - (e.clientY / window.innerHeight) * 2,
    );
    mouse.hold = 1.4;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  const S = {
    /** How far the word has scrolled away, in screens. */
    slide: 0,
    scene,
    camera,
    renderer,
    soft,
    mouse,
    small,
    still,
    portrait: false,
    aspect: 1,
    /** Camera moves on top of its resting place. */
    move: { yaw: 0, push: 0 },
    /** Only seen by the mirror and the shadows, or only by the camera. */
    proxies: [] as THREE.Object3D[],
    actors: [] as THREE.Object3D[],
    /** Runs before each frame is drawn. */
    frame: [] as ((dt: number, t: number) => void)[],
    onresize: null as (() => void) | null,
    paused: false,

    /** World size visible at a depth. */
    view(z = 0) {
      const h =
        2 * (rest.position.z - z) * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      return { w: h * rest.aspect, h };
    },
    /** World point under a spot of the screen, on the plane at depth z. */
    at(x: number, y: number, z = 0, out = new THREE.Vector3()) {
      out
        .set(x * 2, y * 2, 0.5)
        .unproject(rest)
        .sub(rest.position);
      const k = (z - rest.position.z) / out.z;
      return out.multiplyScalar(k).add(rest.position);
    },

    look(o: Look, focus: [number, number], dur = 1.1) {
      const u = wall.material.uniforms;
      const paint = (c: THREE.Color, v: string) => {
        const t = new THREE.Color(v);
        gsap.to(c, {
          r: t.r,
          g: t.g,
          b: t.b,
          duration: dur,
          ease: "power2.inOut",
          overwrite: true,
        });
      };
      const to = (target: object, vars: gsap.TweenVars) =>
        gsap.to(target, {
          duration: dur,
          ease: "power2.inOut",
          overwrite: true,
          ...vars,
        });
      paint(u.a.value, o.bg);
      paint(u.b.value, o.glow);
      to(u.c.value, { x: focus[0] + 0.5, y: focus[1] + 0.5 });
      to(u.r, { value: o.radius });
      to(finish.uniforms.vig, { value: o.vignette });
      to(floorShade.material, { opacity: o.floorShade });
      to(wallShade.material, { opacity: o.wallShade });
      to(mirror.strength, { value: o.mirror });
      to(rim, { intensity: o.rim });
      to(key, { intensity: o.key });
      to(scene, { environmentIntensity: o.env });

      const swap = () => {
        painted.text = o.word;
        painted.color = o.wordColor;
        painted.y = o.wordY;
        if (o.word) paintWord();
      };
      gsap.killTweensOf([word.material, painted]);
      if (!painted.text || dur < 0.1) {
        swap();
        word.material.opacity = o.word ? 1 : 0;
        return;
      }
      gsap
        .timeline()
        .to(word.material, { opacity: 0, duration: dur * 0.25 })
        .add(swap)
        .fromTo(
          painted,
          { k: 0.9 },
          { k: 1, duration: dur * 0.8, ease: "power3.out" },
        )
        .to(
          word.material,
          { opacity: o.word ? 1 : 0, duration: dur * 0.5 },
          "<",
        );
    },
    dispose,
  };

  const spot = new THREE.Vector3();
  function layoutWord() {
    if (!painted.text) return;
    const v = S.view(WALL_Z);
    const wide = v.w * (S.portrait ? 0.97 : 0.95);
    const size = Math.min(
      (wide * painted.size) / painted.span,
      v.h * (S.portrait ? 0.3 : 0.37),
    );
    word.scale.set(
      ((size * WORD_W) / painted.size) * (0.6 + painted.k * 0.4),
      ((size * WORD_H) / painted.size) * painted.k,
      1,
    );
    S.at(0, painted.y + S.slide, WALL_Z, spot);
    word.position.copy(spot);
  }

  let quality = 1;
  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const cap = small ? 1.75 : w > 1700 ? 1.25 : 1.6;
    const dpr = Math.min(window.devicePixelRatio, cap) * quality;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    S.aspect = camera.aspect = rest.aspect = w / h;
    S.portrait = S.aspect < 0.85;
    wall.material.uniforms.ar.value = S.aspect;
    // Tall screens look lower, so the floor meets the text under the subject.
    const y = S.portrait ? 0.7 : LOOK_AT;
    rest.position.set(0, y + 0.35, S.portrait ? 14.4 : 11.6);
    rest.lookAt(0, y, 0);
    camera.updateProjectionMatrix();
    rest.updateProjectionMatrix();
    rest.updateMatrixWorld();
    layoutWord();
    S.onresize?.();
  }
  window.addEventListener("resize", resize);

  /** Slower machines get fewer pixels instead of fewer frames. */
  const pace = { wait: 4, seen: [] as number[] };
  function adapt(dt: number) {
    if ((pace.wait -= dt) > 0 || quality <= 0.55) return;
    pace.seen.push(dt);
    if (pace.seen.length < 60) return;
    // The typical frame, so one hiccup does not cost sharpness for good.
    const typical = pace.seen.sort((x, y) => x - y)[36];
    pace.seen = [];
    if (typical < 1 / 42) return;
    quality = Math.max(0.55, quality * 0.82);
    if (quality < 0.7) bloom.enabled = false;
    pace.wait = 1;
    resize();
  }

  const aim = new THREE.Vector3();
  const clock = { last: performance.now(), t: 0 };
  function step(dt: number) {
    clock.t += dt;
    soft.lerp(pointer, 1 - Math.exp(-dt * 3.2));
    mouse.hold -= dt;
    mouse.v += ((mouse.hold > 0 ? 1 : 0) - mouse.v) * (1 - Math.exp(-dt * 4));
    const yaw = S.move.yaw + soft.x * 0.05;
    const y = rest.position.y - 0.35;
    const dist = rest.position.z - S.move.push;
    aim.set(0, y, 0);
    camera.position.set(
      Math.sin(yaw) * dist,
      rest.position.y + soft.y * 0.25,
      Math.cos(yaw) * dist,
    );
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    layoutWord();
    S.frame.forEach((f) => f(dt, clock.t));
    finish.uniforms.time.value = clock.t % 10;

    // Shadows and reflection are drawn with the light version of the pieces.
    const only = [mirror.mesh, floorShade, wallShade, wall, ...S.actors];
    const was = only.map((o) => o.visible);
    only.forEach((o) => (o.visible = false));
    S.proxies.forEach((o) => (o.visible = true));
    renderer.shadowMap.needsUpdate = true;
    mirror.capture(renderer, scene, camera);
    only.forEach((o, i) => (o.visible = was[i]));
    S.proxies.forEach((o) => (o.visible = false));
    composer.render();
  }

  let raf = 0;
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const real = (now - clock.last) / 1000;
    clock.last = now;
    if (S.paused) return;
    step(Math.min(0.05, real));
    if (real < 0.25) adapt(real);
  }

  function dispose() {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", onMove);
    mirror.dispose();
    env.dispose();
    wordTex.dispose();
    composer.dispose();
    renderer.dispose();
  }

  resize();
  raf = requestAnimationFrame(loop);
  return S;
}
