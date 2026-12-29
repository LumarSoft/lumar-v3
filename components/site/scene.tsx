"use client";

import { useEffect, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  Points,
  Scene as ThreeScene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { gsap } from "gsap";
import { scene, sculptPlace, TRACK } from "./scene-state";

/** How each shape behaves: idle drift (px), point size (px), camera sway, scroll parallax, turning. */
type Traits = {
  drift: number;
  size: number;
  sway: number;
  wrap: number;
  spin: number;
};
const TRAITS: Record<string, Traits> = {
  nebula: { drift: 22, size: 3.1, sway: 1, wrap: 0, spin: 0 },
  window: { drift: 0.7, size: 2.1, sway: 0, wrap: 0, spin: 0 },
  dust: { drift: 16, size: 2.9, sway: 1, wrap: 1, spin: 0 },
  sculpt: { drift: 1.6, size: 3.4, sway: 0.25, wrap: 0, spin: 1 },
};
const traitsOf = (name: string) =>
  TRAITS[name.startsWith("sculpt") ? "sculpt" : name];

const VERTEX = /* glsl */ `
  attribute vec4 aA;
  attribute vec4 aB;
  attribute vec4 aRand;
  uniform float uTime, uMorph, uDpr, uH, uScroll, uFocal;
  uniform float uDriftA, uDriftB, uSizeA, uSizeB, uWrapA, uWrapB, uSpinA, uSpinB;
  uniform vec3 uCenter;
  uniform float uYaw, uPitch;
  uniform vec2 uPointer;
  uniform float uPush;
  varying float vAlpha;
  varying float vTone;

  vec3 wrapY(vec3 p, float on) {
    float y = mod(p.y + uScroll * (0.2 + aRand.y * 0.9) + uH * 0.5, uH) - uH * 0.5;
    p.y = mix(p.y, y, on);
    return p;
  }

  // Sculptures turn on their own axis; everything else stays put.
  vec3 turn(vec3 p, float on) {
    vec3 q = p - uCenter;
    float cy = cos(uYaw * on), sy = sin(uYaw * on);
    q = vec3(q.x * cy + q.z * sy, q.y, -q.x * sy + q.z * cy);
    float cx = cos(uPitch * on), sx = sin(uPitch * on);
    q = vec3(q.x, q.y * cx - q.z * sx, q.y * sx + q.z * cx);
    return q + uCenter;
  }

  void main() {
    // Each particle leaves and lands at its own moment.
    float lag = 0.6;
    float p = clamp(uMorph * (1.0 + lag) - aRand.x * lag, 0.0, 1.0);
    p = p * p * (3.0 - 2.0 * p);

    vec3 pos = mix(turn(wrapY(aA.xyz, uWrapA), uSpinA), turn(wrapY(aB.xyz, uWrapB), uSpinB), p);

    // In flight, particles swirl off the straight line.
    float mid = sin(p * 3.14159265);
    float ang = aRand.y * 6.2831 + uTime * 0.25;
    pos += vec3(cos(ang + pos.y * 0.004), sin(ang * 1.3 + pos.x * 0.004), sin(ang * 0.7))
      * mid * (50.0 + 190.0 * aRand.z);

    float drift = mix(uDriftA, uDriftB, p);
    pos += vec3(
      sin(uTime * (0.25 + aRand.z * 0.3) + aRand.x * 40.0),
      cos(uTime * (0.2 + aRand.w * 0.3) + aRand.y * 40.0),
      sin(uTime * 0.3 + aRand.z * 40.0)
    ) * drift;

    // The pointer pushes loose particles away; settled ones barely move.
    vec2 d = pos.xy - uPointer;
    float near = exp(-dot(d, d) / (150.0 * 150.0));
    pos.xy += normalize(d + 0.0001) * near * uPush * clamp(drift / 8.0, 0.08, 1.0);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = mix(uSizeA, uSizeB, p) * (0.55 + aRand.w * 1.1) * uDpr * (uFocal / -mv.z);

    float twinkle = 0.62 + 0.38 * sin(uTime * (0.6 + aRand.x * 1.6) + aRand.y * 30.0);
    // Points facing away from the viewer dim, which gives the figures volume.
    float facing = mix(1.0, 0.6 + 0.4 * smoothstep(-90.0, 90.0, pos.z), mix(uSpinA, uSpinB, p));
    vAlpha = mix(aA.w, aB.w, p) * twinkle * facing * (1.0 + near * 0.8);
    vTone = aRand.z;
  }
`;

const FRAGMENT = /* glsl */ `
  precision mediump float;
  uniform float uAlpha;
  varying float vAlpha;
  varying float vTone;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.04, d);
    a *= a;
    vec3 orange = vec3(0.976, 0.451, 0.086);
    vec3 hot = vec3(1.0, 0.72, 0.44);
    vec3 bone = vec3(0.957, 0.945, 0.918);
    vec3 col = vTone > 0.8 ? bone : mix(orange, hot, smoothstep(0.45, 0.8, vTone));
    float alpha = a * vAlpha * uAlpha;
    // Premultiplied, slightly "lighter than over" so particles glow on dark.
    gl_FragColor = vec4(col * alpha, alpha * 0.8);
  }
`;

export default function Scene() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        premultipliedAlpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return; // No WebGL: the page works without the particles.
    }

    const small =
      window.innerWidth < 900 || window.matchMedia("(pointer: coarse)").matches;
    const count = small ? 5200 : 15000;
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);

    const fov = 35;
    const camera = new PerspectiveCamera(fov, 1, 10, 6000);
    const world = new ThreeScene();

    const geometry = new BufferGeometry();
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    const attrA = new BufferAttribute(new Float32Array(count * 4), 4);
    const attrB = new BufferAttribute(new Float32Array(count * 4), 4);
    // three needs a `position` attribute to size the draw call; the shader ignores it.
    geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(count * 3), 3),
    );
    geometry.setAttribute("aA", attrA);
    geometry.setAttribute("aB", attrB);
    geometry.setAttribute("aRand", new BufferAttribute(seeds, 4));

    const uniforms = {
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uDpr: { value: dpr },
      uH: { value: 1 },
      uScroll: { value: 0 },
      uFocal: { value: 1 },
      uDriftA: { value: 0 },
      uDriftB: { value: 0 },
      uSizeA: { value: 1 },
      uSizeB: { value: 1 },
      uWrapA: { value: 0 },
      uWrapB: { value: 0 },
      uSpinA: { value: 0 },
      uSpinB: { value: 0 },
      uCenter: { value: new Vector3() },
      uYaw: { value: 0 },
      uPitch: { value: 0 },
      uPointer: { value: new Vector2(9999, 9999) },
      uPush: { value: 0 },
      uAlpha: { value: 1 },
    };
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
    });
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    world.add(points);

    let width = 0;
    let height = 0;
    let shapes: Record<string, Float32Array> = {};
    let builtVersion = -1;
    let segment = -1;

    const build = () => {
      shapes = {};
      for (const name of TRACK) {
        const factory = scene.factories[name] ?? scene.factories.nebula;
        shapes[name] = factory(count, width, height);
      }
      builtVersion = scene.version;
      segment = -1;
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // Distance at which one world unit is one CSS pixel on the z = 0 plane.
      const focal = height / 2 / Math.tan((fov * Math.PI) / 360);
      camera.position.set(0, 0, focal);
      camera.updateProjectionMatrix();
      uniforms.uFocal.value = focal;
      uniforms.uH.value = height;
      const place = sculptPlace(width, height);
      uniforms.uCenter.value.set(place.x, place.y, 0);
      build();
    };
    resize();

    const pointer = { x: 9999, y: 9999, nx: 0, ny: 0, active: 0 };
    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX - width / 2;
      pointer.y = -(e.clientY - height / 2);
      pointer.nx = e.clientX / width - 0.5;
      pointer.ny = e.clientY / height - 0.5;
      pointer.active = 1;
    };
    const onLeave = () => (pointer.active = 0);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", resize);

    let swayX = 0;
    let swayY = 0;
    let push = 0;
    let yaw = 0;
    let pitch = 0;
    const start = performance.now();

    const frame = () => {
      if (document.hidden) return;
      if (builtVersion !== scene.version) build();

      const last = TRACK.length - 2;
      const t = scene.t + scene.chapter;
      const seg = Math.min(last, Math.max(0, Math.floor(t)));
      const m = Math.min(1, Math.max(0, t - seg));
      const from = TRACK[seg];
      const to = TRACK[seg + 1];
      if (seg !== segment) {
        (attrA.array as Float32Array).set(shapes[from]);
        (attrB.array as Float32Array).set(shapes[to]);
        attrA.needsUpdate = true;
        attrB.needsUpdate = true;
        segment = seg;
      }
      const a = traitsOf(from);
      const b = traitsOf(to);
      uniforms.uMorph.value = m;
      uniforms.uDriftA.value = a.drift;
      uniforms.uDriftB.value = b.drift;
      uniforms.uSizeA.value = a.size;
      uniforms.uSizeB.value = b.size;
      uniforms.uWrapA.value = a.wrap;
      uniforms.uWrapB.value = b.wrap;
      uniforms.uSpinA.value = a.spin;
      uniforms.uSpinB.value = b.spin;
      uniforms.uTime.value = (performance.now() - start) / 1000;
      uniforms.uScroll.value = window.scrollY * 0.35;
      uniforms.uAlpha.value = scene.alpha;
      canvas.style.visibility = scene.alpha < 0.01 ? "hidden" : "visible";
      if (scene.alpha < 0.01) return;

      // The camera leans with the pointer, except while the blueprint must line up with the page.
      const sway = a.sway + (b.sway - a.sway) * m;
      swayX += (pointer.nx * 90 * sway - swayX) * 0.05;
      swayY += (-pointer.ny * 60 * sway - swayY) * 0.05;
      camera.position.x = swayX;
      camera.position.y = swayY;
      camera.lookAt(0, 0, 0);

      // Figures sway on their own and lean toward the pointer.
      const now = uniforms.uTime.value;
      yaw += (Math.sin(now * 0.45) * 0.5 + pointer.nx * 0.9 - yaw) * 0.06;
      pitch += (pointer.ny * 0.45 - pitch) * 0.06;
      uniforms.uYaw.value = yaw;
      uniforms.uPitch.value = pitch;

      push += (pointer.active * 46 - push) * 0.08;
      uniforms.uPush.value = push;
      uniforms.uPointer.value.set(pointer.x, pointer.y);

      renderer.render(world, camera);
    };
    gsap.ticker.add(frame);

    return () => {
      gsap.ticker.remove(frame);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", resize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return <canvas ref={ref} className="lm-scene" aria-hidden="true" />;
}
