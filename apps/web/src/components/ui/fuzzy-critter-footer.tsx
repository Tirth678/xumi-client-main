"use client";

import * as React from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type CritterShape = "cloud" | "flower" | "cube" | "triangle" | "bean" | "puff";
export type CritterEyes = "pills" | "short" | "dashes" | "big";
export type Critter = { shape: CritterShape; colors: [string, string]; eyes: CritterEyes; size?: number };
export type FooterLink = { label: string; href: string };
export type FooterColumn = { title: string; links: FooterLink[] };
export type FuzzyCritterFooterProps = {
  wordmark?: string;
  name?: string;
  tagline?: string;
  columns?: FooterColumn[];
  legal?: FooterLink[];
  copyright?: string;
  critters?: Critter[];
  gravity?: number;
  bounce?: number;
  wind?: number;
  density?: number;
  sound?: boolean;
  volume?: number;
  curve?: boolean;
  idleHops?: boolean;
  dropLabel?: string;
  onDrop?: () => void;
  onCritterClick?: (shape: CritterShape) => void;
  className?: string;
};

type Body = { x: number; y: number; vx: number; vy: number; angle: number; spin: number; radius: number; size: number; live: boolean; onFloor: boolean };
type Rig = { outer: THREE.Group; fur: THREE.Mesh; shape: CritterShape; bodyGeometry: THREE.BufferGeometry; eyes: THREE.Group[]; pupils: THREE.Mesh[]; shadow: THREE.Mesh; blinkAt: number; blink: number };

const DEFAULT_CRITTERS: Critter[] = [
  { shape: "cloud", colors: ["#e4a316", "#ffe07b"], eyes: "dashes", size: 1.05 },
  { shape: "flower", colors: ["#e36b9a", "#ffc5dc"], eyes: "short", size: 0.86 },
  { shape: "cube", colors: ["#2e7ed6", "#b3e0ff"], eyes: "pills", size: 1.08 },
  { shape: "triangle", colors: ["#f04a37", "#ffb1a1"], eyes: "short", size: 0.96 },
  { shape: "bean", colors: ["#32a960", "#baf3ca"], eyes: "big", size: 0.92 },
  { shape: "puff", colors: ["#9b7de8", "#ded1ff"], eyes: "pills", size: 0.94 },
];
const DEFAULT_COLUMNS: FooterColumn[] = [
  { title: "Discover", links: [{ label: "Meet XUMI", href: "/#product" }, { label: "How it works", href: "/#how-it-works" }, { label: "Pre-order", href: "/preorder" }] },
  { title: "Your account", links: [{ label: "My order", href: "/account" }, { label: "Sign in", href: "/login" }] },
  { title: "Say hello", links: [{ label: "Contact RoboCraft", href: "mailto:robocraftsolution@gmail.com" }] },
];
const DEFAULT_LEGAL: FooterLink[] = [{ label: "Privacy", href: "/privacy" }, { label: "Terms", href: "/terms" }];

const CSS = `.fcf-root{position:relative;overflow:hidden;width:100%;padding:64px clamp(20px,5vw,64px) 0;border-top:1px solid hsl(var(--border));background:hsl(var(--background));color:hsl(var(--foreground));font-family:var(--font-body,ui-sans-serif,system-ui,sans-serif);-webkit-font-smoothing:antialiased}.fcf-root,.fcf-root *{box-sizing:border-box}.fcf-top{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,2fr);gap:48px}.fcf-name{margin:0;font-family:var(--font-display,sans-serif);font-size:24px;font-weight:700;letter-spacing:-.04em}.fcf-tag{margin:9px 0 0;max-width:30ch;font-size:14px;line-height:1.55;color:hsl(var(--muted-foreground))}.fcf-cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}.fcf-ct{margin:0 0 14px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:hsl(var(--muted-foreground))}.fcf-list{margin:0;padding:0;list-style:none}.fcf-list li+li{margin-top:10px}.fcf-link{position:relative;z-index:3;color:hsl(var(--foreground));text-decoration:none;font-size:14px;transition:opacity .2s}.fcf-link:hover{opacity:.65}.fcf-link:focus-visible,.fcf-again:focus-visible{outline:2px solid hsl(var(--ring));outline-offset:3px;border-radius:2px}.fcf-bottom{position:relative;z-index:3;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:12px 24px;margin-top:48px;padding-top:18px;border-top:1px solid hsl(var(--border));font-size:12px;color:hsl(var(--muted-foreground))}.fcf-legal{display:inline-flex;flex-wrap:wrap;gap:18px}.fcf-legal .fcf-link{font-size:12px;color:hsl(var(--muted-foreground))}.fcf-again{padding:0;border:0;background:none;color:inherit;font:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer}.fcf-word{position:relative;z-index:1;display:block;left:50%;width:max-content;margin:clamp(55px,8vw,110px) 0 0;padding:0 .04em .06em 0;transform:translateX(-50%);font-family:var(--font-display,sans-serif);font-size:22vw;font-weight:800;letter-spacing:-.085em;line-height:.8;white-space:nowrap;color:hsl(var(--foreground));user-select:none}.fcf-stage{position:absolute;inset:auto 0 0;height:clamp(190px,24vw,320px);z-index:2;pointer-events:auto;opacity:0;transition:opacity .4s}.fcf-stage.fcf-ready{opacity:1}.fcf-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}.fcf-sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}@media(max-width:760px){.fcf-root{padding-top:44px}.fcf-top{grid-template-columns:1fr;gap:32px}.fcf-cols{grid-template-columns:repeat(2,minmax(0,1fr));row-gap:28px}.fcf-bottom{margin-top:36px}.fcf-word{margin-top:68px;font-size:23vw}.fcf-stage{height:210px}}@media(prefers-reduced-motion:reduce){.fcf-stage,.fcf-link{transition:none}}`;

function makeBodyGeometry(shape: CritterShape) {
  if (shape === "cube") return new RoundedBoxGeometry(1, 0.9, 0.72, 5, 0.22);
  const outline = new THREE.Shape();
  const steps = 100;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const puff = shape === "flower" ? 0.12 * Math.cos(5 * t) : shape === "cloud" ? 0.055 * Math.cos(5 * t + 0.6) + 0.03 * Math.cos(3 * t + 1.4) : shape === "puff" ? 0.075 * Math.cos(6 * t) * Math.max(0, Math.sin(t) * 1.6) : 0;
    const r = (shape === "triangle" ? 0.48 + 0.1 * Math.cos(3 * t + Math.PI) : 0.47 + puff);
    let x = Math.cos(t) * r, y = Math.sin(t) * r;
    if (shape === "bean") { x *= 1.3; y *= 0.78; }
    if (i === 0) outline.moveTo(x, y); else outline.lineTo(x, y);
  }
  const g = new THREE.ExtrudeGeometry(outline, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.08, bevelSegments: 4, curveSegments: 16 });
  g.center();
  g.deleteAttribute("normal");
  const merged = mergeVertices(g, 1e-3);
  merged.computeVertexNormals();
  g.dispose();
  return merged;
}

const furVertex = `attribute vec3 aRoot;attribute vec3 aNormal;attribute vec4 aHair;uniform float uTime,uWind;varying float vShade;varying float vTint;void main(){float s=position.y;float s2=s*s;vec3 n=normalize(aNormal);vec3 ref=abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.);vec3 u=normalize(cross(n,ref));vec3 v=cross(n,u);float cs=cos(aHair.x),sn=sin(aHair.x);vec3 side=u*cs+v*sn;vec3 lean=v*cs-u*sn;float len=aHair.y;vec3 p=aRoot+side*position.x+n*s*len+lean*aHair.z*s2*len;float sway=.7*sin(uTime*1.1+dot(aRoot,vec3(1.6,1.2,1.4)))+.3*sin(uTime*1.7+dot(aRoot,vec3(-2.,2.5,.6)));vec3 wd=normalize(vec3(1.,0.,.45));wd-=n*dot(wd,n);p+=wd*(sway*uWind*s2*len*.55);vShade=s;vTint=aHair.w;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const furFragment = `uniform vec3 uRoot,uMid,uTip;varying float vShade;varying float vTint;void main(){vec3 c=mix(uRoot,uMid,smoothstep(0.,.45,vShade));c=mix(c,uTip,smoothstep(.5,1.,vShade));c*=.94+vTint*.12;gl_FragColor=vec4(c,1.);}`;

export default function FuzzyCritterFooter({
  wordmark = "XUMIII", name = "Xumiii", tagline = "A tiny desk buddy, made for big little moments.",
  columns = DEFAULT_COLUMNS, legal = DEFAULT_LEGAL, copyright = `© ${new Date().getFullYear()} RoboCraft. All rights reserved.`,
  critters = DEFAULT_CRITTERS, gravity = 2300, bounce = 0.3, wind = 1, density = 1, curve = true,
  sound = false, volume = 0.25, idleHops = true, dropLabel = "Drop them again", onDrop, onCritterClick, className = "",
}: FuzzyCritterFooterProps) {
  const rootRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const wordRef = React.useRef<HTMLDivElement>(null);
  const dropRef = React.useRef<() => void>(() => {});
  const callbacks = React.useRef({ onDrop, onCritterClick, sound, volume });
  callbacks.current = { onDrop, onCritterClick, sound, volume };
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    const root = rootRef.current, stage = stageRef.current;
    if (!root || !stage) return;
    if (typeof window.WebGLRenderingContext === "undefined" && typeof window.WebGL2RenderingContext === "undefined") return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" }); }
    catch { return; }
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.setClearColor(0, 0);
    renderer.domElement.className = "fcf-canvas";
    stage.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(0, 1, 1, 0, -20, 20);
    camera.position.z = 10;
    const world = { w: 1, h: 1, floor: 12 };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bodies: Body[] = [];
    const rigs: Rig[] = [];
    const clock = { value: 0 };
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = shadowCanvas.height = 64;
    const shadowContext = shadowCanvas.getContext("2d");
    if (shadowContext) {
      const gradient = shadowContext.createRadialGradient(32, 32, 2, 32, 32, 32);
      gradient.addColorStop(0, "rgba(20,20,30,.3)");
      gradient.addColorStop(0.5, "rgba(20,20,30,.12)");
      gradient.addColorStop(1, "rgba(20,20,30,0)");
      shadowContext.fillStyle = gradient;
      shadowContext.fillRect(0, 0, 64, 64);
    }
    const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
    const resize = () => {
      world.w = Math.max(1, stage.clientWidth); world.h = Math.max(1, stage.clientHeight);
      world.floor = Math.max(12, world.h * 0.055);
      renderer.setSize(world.w, world.h, false); camera.right = world.w; camera.top = world.h; camera.updateProjectionMatrix();
      rigs.forEach((r, i) => {
        const u = Math.min(90, world.w / Math.max(7, critters.length * 1.4)) * (critters[i].size ?? 1);
        r.outer.scale.setScalar(u);
        const body = bodies[i];
        if (body) {
          body.radius = u * 0.62;
          body.x = Math.max(body.radius, Math.min(world.w - body.radius, body.x));
          if (reduced && body.live) { body.x = ((i + 1) / (bodies.length + 1)) * world.w; body.y = world.floor + body.radius; }
          else if (body.live && body.y < world.floor + body.radius) body.y = world.floor + body.radius;
        }
      });
    };
    critters.forEach((spec, i) => {
      const geo = makeBodyGeometry(spec.shape); geo.computeBoundingBox();
      const base = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: spec.colors[0], roughness: 0.78 }));
      const furCount = Math.round(Math.min(10000, Math.max(1800, 8000 * density)) * (world.w < 640 ? 0.6 : 1));
      const sampler = new MeshSurfaceSampler(base).build();
      const roots = new Float32Array(furCount * 3), normals = new Float32Array(furCount * 3), hairs = new Float32Array(furCount * 4);
      const p = new THREE.Vector3(), n = new THREE.Vector3(), front = geo.boundingBox?.max.z ?? 0.3, eyeGap = 0.13, eyeY = 0;
      for (let k = 0; k < furCount; k++) {
        const seed = k * 7.13 + i * 97;
        sampler.sample(p, n); n.normalize();
        let length = 0.17 * (0.86 + Math.random() * 0.28);
        if (n.z > 0.35 && p.z > front - 0.22) {
          const eyeDistance = Math.min(Math.hypot(p.x - eyeGap, p.y - eyeY), Math.hypot(p.x + eyeGap, p.y - eyeY));
          if (eyeDistance < 0.2) length *= 0.035 + 0.965 * Math.pow(eyeDistance / 0.2, 2);
        }
        const bend = n.z > 0.55 ? (0.42 + Math.random() * 0.36) * Math.min(1, length / 0.12) : (Math.random() - 0.5) * 0.38;
        roots.set(p.toArray(), k * 3); normals.set(n.toArray(), k * 3);
        hairs.set([Math.random() * Math.PI * 2, length, bend, (Math.sin(seed) + 1) * 0.5], k * 4);
      }
      const cards = new THREE.InstancedBufferGeometry(), positions: number[] = [], indices: number[] = [], segments = 5;
      for (let j = 0; j <= segments; j++) {
        const t = j / segments, half = 0.019 * Math.pow(1 - t, 0.85) + 0.0008;
        positions.push(-half, t, 0, half, t, 0);
      }
      for (let j = 0; j < segments; j++) { const a = j * 2; indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      cards.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3)); cards.setIndex(indices);
      cards.setAttribute("aRoot", new THREE.InstancedBufferAttribute(roots, 3)); cards.setAttribute("aNormal", new THREE.InstancedBufferAttribute(normals, 3)); cards.setAttribute("aHair", new THREE.InstancedBufferAttribute(hairs, 4)); cards.instanceCount = furCount;
      const fur = new THREE.Mesh(cards, new THREE.ShaderMaterial({ vertexShader: furVertex, fragmentShader: furFragment, side: THREE.DoubleSide, uniforms: { uTime: clock, uWind: { value: reduced ? 0 : wind }, uRoot: { value: new THREE.Color(spec.colors[0]).multiplyScalar(0.78) }, uMid: { value: new THREE.Color(spec.colors[0]) }, uTip: { value: new THREE.Color(spec.colors[1]) } } }));
      fur.frustumCulled = false;
      const face = new THREE.Group(); face.position.set(0, -0.02, (geo.boundingBox?.max.z ?? 0.2) + 0.2);
      const eyeStyles: Record<CritterEyes, [number, number, number]> = { pills: [0.052, 0.085, 0], short: [0.045, 0.035, 0], dashes: [0.039, 0.085, 1.15], big: [0.067, 0.105, 0] };
      const [eyeR, eyeH, eyeTilt] = eyeStyles[spec.eyes];
      const eyes: THREE.Group[] = [], pupils: THREE.Mesh[] = [];
      for (const side of [-1, 1]) {
        const eye = new THREE.Group(); eye.position.set(side * 0.13, 0.02, 0.015); eye.rotation.z = eyeTilt;
        const white = new THREE.Mesh(new THREE.CapsuleGeometry(eyeR, eyeH, 5, 12), new THREE.MeshBasicMaterial({ color: "#fff", toneMapped: false }));
        eye.add(white);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.44, 12, 10), new THREE.MeshBasicMaterial({ color: "#201b23", toneMapped: false }));
        pupil.position.set(0, -eyeH * 0.08, eyeR * 0.82); eye.add(pupil); pupils.push(pupil);
        const glint = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.13, 8, 8), new THREE.MeshBasicMaterial({ color: "#fff", toneMapped: false }));
        glint.position.set(-eyeR * 0.12, eyeH * 0.05, eyeR * 1.18); eye.add(glint);
        face.add(eye); eyes.push(eye);
      }
      const inner = new THREE.Group(); inner.add(base, fur, face);
      const outer = new THREE.Group(); outer.add(inner); scene.add(outer);
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }));
      shadow.position.z = -5; shadow.visible = false; scene.add(shadow);
      const unit = Math.min(90, world.w / Math.max(7, critters.length * 1.4)) * (spec.size ?? 1);
      bodies.push({ x: ((i + 0.5) / critters.length) * world.w, y: world.h + 150 + i * 55, vx: (Math.random() - 0.5) * 80, vy: -80, angle: 0, spin: 0, radius: unit * 0.62, size: spec.size ?? 1, live: reduced, onFloor: false });
      rigs.push({ outer, fur, shape: spec.shape, bodyGeometry: geo, eyes, pupils, shadow, blinkAt: 1.8 + Math.random() * 3.5, blink: -1 });
    });
    const ambient = new THREE.AmbientLight(0xffffff, 2); scene.add(ambient);
    const light = new THREE.DirectionalLight(0xffffff, 2.2); light.position.set(-2, 4, 8); scene.add(light);
    resize();
    const ro = new ResizeObserver(resize); ro.observe(stage); ro.observe(root);
    let raf = 0, last = performance.now(), elapsed = 0, nextHop = 4, held = -1, visible = false, started = false;
    const pointer = { x: 0, y: 0, down: false, moved: false };
    const drop = () => {
      bodies.forEach((b, i) => { b.live = true; b.x = ((i + 0.5) / bodies.length) * world.w; b.y = world.h + 80 + i * 60; b.vx = (Math.random() - 0.5) * 100; b.vy = -80 - Math.random() * 100; });
      callbacks.current.onDrop?.();
    };
    dropRef.current = drop;
    if (reduced) bodies.forEach((b, i) => { b.live = true; b.x = ((i + 1) / (bodies.length + 1)) * world.w; b.y = world.floor + b.radius; });
    const pos = (e: PointerEvent) => { const r = stage.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = r.bottom - e.clientY; };
    const down = (e: PointerEvent) => { pos(e); if (reduced) return; let nearest = -1, dist = Infinity; bodies.forEach((b,i) => { const d = Math.hypot(b.x-pointer.x,b.y-pointer.y); if (b.live && d < b.radius*1.2 && d < dist) { nearest=i; dist=d; } }); if (nearest >= 0) { held=nearest; pointer.down=true; pointer.moved=false; stage.setPointerCapture?.(e.pointerId); } };
    const move = (e: PointerEvent) => {
      pos(e);
      if (!pointer.down) return;
      const b = bodies[held];
      if (b) { pointer.moved = true; b.x = pointer.x; b.y = pointer.y; b.vx = b.vy = 0; }
    };
    const up = () => { if (held >= 0) { const b = bodies[held]; if (!pointer.moved) { b.vy = 780; callbacks.current.onCritterClick?.(rigs[held].shape); if (callbacks.current.sound) { try { const a = new AudioContext(); const o = a.createOscillator(), g = a.createGain(); o.frequency.value=520; g.gain.value=Math.min(.25,callbacks.current.volume)*.12; o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime+.09); o.onended=()=>void a.close(); } catch { /* audio is optional */ } } } held=-1; } pointer.down=false; };
    stage.addEventListener("pointerdown", down); stage.addEventListener("pointermove", move); stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
    const frame = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      elapsed += dt;
      clock.value = elapsed;

      bodies.forEach((body, i) => {
        if (!body.live) return;
        if (!reduced && i !== held) {
          body.vy -= gravity * dt;
          body.x += body.vx * dt;
          body.y += body.vy * dt;
          body.angle += body.spin * dt;
          body.onFloor = false;
          if (body.y < world.floor + body.radius) {
            body.y = world.floor + body.radius;
            body.onFloor = true;
            if (body.vy < -70) body.vy = -body.vy * Math.max(0, Math.min(0.9, bounce));
            if (Math.abs(body.vy) < 60) body.vy = 0;
            body.vx *= 1 - Math.min(0.9, dt * 3);
            body.spin += (-body.vx / Math.max(1, body.radius) - body.spin) * Math.min(1, dt * 3);
          }
          if (body.x < body.radius) { body.x = body.radius; body.vx = Math.abs(body.vx) * bounce; }
          if (body.x > world.w - body.radius) { body.x = world.w - body.radius; body.vx = -Math.abs(body.vx) * bounce; }
          body.spin *= 1 - dt * 0.6;
          if (body.onFloor) body.spin += -body.angle * 8 * dt;
        }
      });

      // Soft disc collisions keep the little bodies from occupying the same space.
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i], b = bodies[j];
          if (!a.live || !b.live) continue;
          const dx = b.x - a.x, dy = b.y - a.y, distance = Math.hypot(dx, dy), min = (a.radius + b.radius) * 0.9;
          if (distance <= 0 || distance >= min) continue;
          const nx = dx / distance, ny = dy / distance, overlap = (min - distance) * 0.5;
          a.x -= nx * overlap; a.y -= ny * overlap; b.x += nx * overlap; b.y += ny * overlap;
          const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (closing < 0) {
            const impulse = (-(1 + bounce) * closing) * 0.5;
            a.vx -= impulse * nx; a.vy -= impulse * ny; b.vx += impulse * nx; b.vy += impulse * ny;
          }
        }
      }

      bodies.forEach((body, i) => {
        const rig = rigs[i];
        rig.outer.visible = body.live;
        rig.shadow.visible = body.live;
        if (!body.live) return;
        const unit = Math.min(90, world.w / Math.max(7, critters.length * 1.4)) * body.size;
        const targetX = pointer.x - body.x, targetY = pointer.y - body.y;
        const distance = Math.hypot(targetX, targetY) || 1;
        const gazeX = pointer.x ? Math.max(-1, Math.min(1, targetX / distance)) * 0.025 : 0;
        const gazeY = pointer.y ? Math.max(-1, Math.min(1, targetY / distance)) * 0.025 : 0;
        rig.pupils.forEach((pupil, eyeIndex) => {
          pupil.position.x += (gazeX - pupil.position.x) * Math.min(1, dt * 10);
          pupil.position.y += (gazeY - eyeIndex * 0.002 - pupil.position.y) * Math.min(1, dt * 10);
        });
        if (rig.blink < 0 && elapsed > rig.blinkAt) rig.blink = 0;
        if (rig.blink >= 0) {
          rig.blink += dt / 0.16;
          const lid = 1 - Math.sin(Math.min(1, rig.blink) * Math.PI) * 0.92;
          rig.eyes.forEach((eye) => { eye.scale.y = lid; });
          if (rig.blink >= 1) { rig.blink = -1; rig.blinkAt = elapsed + 2.5 + Math.random() * 3.5; }
        }
        const breath = reduced ? 1 : 1 + Math.sin(elapsed * 2 + i) * 0.015;
        const squash = body.onFloor ? 1 : Math.min(0.12, Math.abs(body.vy) / 6000);
        rig.outer.position.set(body.x, body.y - squash * body.radius * 0.25, 0);
        rig.outer.rotation.z = body.angle;
        rig.outer.scale.set(unit * (1 - squash * 0.45), unit * (1 + squash), unit);
        rig.shadow.position.set(body.x, world.floor - 2, -5);
        rig.shadow.scale.set(unit * 1.65, unit * 0.42, 1);
        (rig.shadow.material as THREE.MeshBasicMaterial).opacity = 0.62 - Math.min(0.35, Math.max(0, body.y - body.radius - world.floor) / 500);
      });

      if (idleHops && !reduced && elapsed > nextHop) {
        nextHop = elapsed + 4 + Math.random() * 4;
        const resting = bodies.filter((body, i) => body.live && body.onFloor && i !== held);
        const body = resting[Math.floor(Math.random() * resting.length)];
        if (body) body.vy = 500 + Math.random() * 180;
      }
      renderer.render(scene, camera);
      if (visible) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) { cancelAnimationFrame(raf); raf = 0; return; }
      if (!started && !reduced) {
        started = true;
        bodies.forEach((b, i) => { b.live = true; b.x = ((i + 0.5) / bodies.length) * world.w; b.y = world.h + 90 + i * 48; b.vx = (Math.random() - 0.5) * 90; b.vy = -80 - Math.random() * 100; });
      }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }, { threshold: 0.05 });
    io.observe(root); setReady(true);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); stage.removeEventListener("pointerdown",down); stage.removeEventListener("pointermove",move); stage.removeEventListener("pointerup",up); stage.removeEventListener("pointercancel",up); scene.traverse((o) => { const m=o as THREE.Mesh; m.geometry?.dispose(); if (Array.isArray(m.material)) m.material.forEach((x)=>x.dispose()); else m.material?.dispose(); }); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); shadowTexture.dispose(); setReady(false); };
  }, [critters, gravity, bounce, wind, density, idleHops]);

  React.useEffect(() => {
    const root = rootRef.current, word = wordRef.current;
    if (!root || !word || !curve || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const glyphs = Array.from(word.querySelectorAll<HTMLElement>(".fcf-ch"));
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = root.getBoundingClientRect();
      const bend = 1 - Math.min(1, Math.max(0, (window.innerHeight - rect.top) / Math.max(1, rect.height)));
      glyphs.forEach((glyph, i) => {
        const c = glyphs.length > 1 ? (i / (glyphs.length - 1)) * 2 - 1 : 0;
        glyph.style.transform = bend < 0.01 ? "" : `translate(${(bend * 0.14 * c).toFixed(3)}em, ${(bend * 0.2 * c * c).toFixed(3)}em) rotate(${(bend * 13 * c).toFixed(2)}deg)`;
      });
    };
    const request = () => { if (!raf) raf = requestAnimationFrame(update); };
    request(); window.addEventListener("scroll", request, { passive: true }); window.addEventListener("resize", request);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", request); window.removeEventListener("resize", request); glyphs.forEach((glyph) => { glyph.style.transform = ""; }); };
  }, [wordmark, curve]);

  return <footer ref={rootRef} className={`fcf-root ${className}`}>
    <style>{CSS}</style>
    <div className="fcf-top"><div><p className="fcf-name">{name}</p><p className="fcf-tag">{tagline}</p></div>
      <nav className="fcf-cols" aria-label="Footer">{columns.map((col)=><div key={col.title}><p className="fcf-ct">{col.title}</p><ul className="fcf-list">{col.links.map((link)=><li key={link.label}><a className="fcf-link" href={link.href}>{link.label}</a></li>)}</ul></div>)}</nav>
    </div>
    <div className="fcf-bottom"><span>{copyright}</span><span className="fcf-legal">{legal.map((l)=><a key={l.label} className="fcf-link" href={l.href}>{l.label}</a>)}{dropLabel&&<button className="fcf-again" type="button" onClick={()=>dropRef.current()}>{dropLabel}</button>}</span></div>
    <div ref={wordRef} className="fcf-word" aria-label={wordmark} role="img">{Array.from(wordmark).map((ch,i)=><span className="fcf-ch" key={`${ch}-${i}`}>{ch}</span>)}</div>
    <div ref={stageRef} className={`fcf-stage${ready?" fcf-ready":""}`} aria-label="Interactive fuzzy critters" />
    <p className="fcf-sr">Drag the fuzzy creatures around, or click one to make it hop.</p>
  </footer>;
}
