// Fusionsreaktor (Epoche 9, r_fusion): Tokamak mit offen sichtbarem Plasmaring zwischen D-förmigen Magnetspulen,
// weißer Keramikkuppel auf acht Kühlrippen, Eingang mit Foyer, Leitwarte, Kälteanlage, Strahlheizung und Kühlern.
// Vorderseite (Eingang) zeigt nach +Z, 1 Einheit = 1 Meter, Grundfläche rund mit 10 m Radius (= `size` in map.ts).
// - Verkleidung, Pflaster, Spulen, Geländer sind einzelne Teile mit Fugen und Fasen (First-Person-tauglich)
// - Farben kommen aus Vertex-Farben auf wenigen Materialien, Texturen entstehen beim Laden (0 KB Download)
// - Das Plasma leuchtet als Ringlicht auf seine Umgebung (im Shader gerechnet, ohne echte Lichtquelle)
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { type BauKit, hash01 } from './kit';
import { frame, pol, soft, TAU, tileNoise as noise, type V, v3 } from './teile';

type P2 = [number, number];
const { lerp, clamp, smoothstep } = THREE.MathUtils;
const DEG = Math.PI / 180;
const UP = v3(0, 1, 0);

// ── Farben ──────────────────────────────────────────
const WHITE = 0xf4f5f3;
const PEARL = 0xe2e6e8;
const TITAN = 0xa9b3bb;
const STEEL = 0xd2d9de;
const DARK = 0x3a434c;
const RUBBER = 0x23282e;
const COPPER = 0xe08a52;
const COPPER_LIGHT = 0xf0a86c;
const CYAN = 0x00c8f4;
const AMBER = 0xffa22e;
const BLUE = 0x2f7fc4;
const YELLOW = 0xf2b52a;

// ── Maße ────────────────────────────────────────────
/** Mitte des Reaktors (etwas nach hinten versetzt, vorn bleibt Platz für den Eingang). */
const RZ = -0.8;
const RING = { r: 2.75, y: 4.6 };
const DECK = 3.0;
const FLOOR = 0.3;
const wallR = (y: number) => 5.02 - 0.035 * y;

// ── Texturen ────────────────────────────────────────

interface TexSet { map?: THREE.Texture; bumpMap?: THREE.Texture; roughnessMap?: THREE.Texture }
/** `fn` liefert [Helligkeit, Höhe, Rauheit] je 0..1. */
function bake(size: number, fn: (u: number, v: number) => [number, number, number]): TexSet {
  if (typeof document === 'undefined') return {};
  const cs = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = size; return c; });
  const im = cs.map((c) => c.getContext('2d')!.createImageData(size, size));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const o = fn(x / size, 1 - y / size), i = (y * size + x) * 4;
    for (let k = 0; k < 3; k++) { im[k].data.fill(clamp(o[k], 0, 1) * 255, i, i + 3); im[k].data[i + 3] = 255; }
  }
  const [map, bumpMap, roughnessMap] = cs.map((c, k) => {
    c.getContext('2d')!.putImageData(im[k], 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (k === 0) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
  return { map, bumpMap, roughnessMap };
}

/** Felder der Beschriftungstafel in Pixeln: [x, y, Breite, Höhe] auf 1024 × 1024. */
const SIGN = {
  fusion: [0, 0, 640, 128], one: [640, 0, 192, 128], bolt: [832, 0, 128, 128],
  lhe: [0, 128, 256, 128], ln2: [256, 128, 256, 128], d2: [512, 128, 256, 128], hazard: [0, 272, 1024, 40], nbi: [768, 128, 256, 128],
  torus: [0, 328, 636, 372], graph: [644, 328, 380, 180], bars: [644, 516, 380, 184], grid: [0, 712, 380, 192], list: [388, 712, 380, 192],
} satisfies Record<string, [number, number, number, number]>;
type Sign = keyof typeof SIGN;

function signTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d')!;
  const text = (s: string, id: Sign, px: number, col: string, spacing = '0px') => {
    const [x, y, w, h] = SIGN[id];
    g.fillStyle = col;
    g.font = `700 ${px}px "Helvetica Neue", Arial, sans-serif`;
    (g as unknown as { letterSpacing: string }).letterSpacing = spacing;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(s, x + w / 2, y + h / 2 + px * 0.04);
  };
  text('FUSION', 'fusion', 118, '#26323c', '14px');
  text('01', 'one', 118, '#1b9fc0');
  text('LHe', 'lhe', 112, '#1f5f96'); text('LN₂', 'ln2', 112, '#1f5f96'); text('D₂', 'd2', 116, '#c04a1c'); text('NBI', 'nbi', 104, '#26323c');
  // Hochspannung
  g.fillStyle = '#f2b52a'; g.beginPath(); g.moveTo(896, 6); g.lineTo(956, 118); g.lineTo(836, 118); g.fill();
  g.fillStyle = '#1c1f22'; g.beginPath(); g.moveTo(904, 36); g.lineTo(880, 80); g.lineTo(896, 80); g.lineTo(886, 110); g.lineTo(914, 68); g.lineTo(898, 68); g.fill();
  // Warnstreifen
  g.save(); g.beginPath(); g.rect(0, 264, 1024, 56); g.clip();
  g.fillStyle = '#f2b52a'; g.fillRect(0, 264, 1024, 56); g.fillStyle = '#23282e';
  for (let x = -64; x < 1088; x += 64) { g.beginPath(); g.moveTo(x, 320); g.lineTo(x + 32, 320); g.lineTo(x + 96, 256); g.lineTo(x + 64, 256); g.fill(); }
  g.restore();
  // Bildschirme
  const screen = (id: Sign): readonly number[] => {
    const [x, y, w, h] = SIGN[id];
    g.fillStyle = '#06202e'; g.fillRect(x, y, w, h);
    g.strokeStyle = '#0f4256'; g.lineWidth = 2;
    for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(x + (w * i) / 8, y); g.lineTo(x + (w * i) / 8, y + h); g.moveTo(x, y + (h * i) / 8); g.lineTo(x + w, y + (h * i) / 8); g.stroke(); }
    return [x, y, w, h];
  };
  {
    const [x, y, w, h] = screen('torus'), cx = x + w * 0.42, cy = y + h * 0.54;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU, px = cx + Math.cos(a) * 150, py = cy + Math.sin(a) * 58;
      g.strokeStyle = i % 2 ? '#38e8ff' : '#c26bff'; g.lineWidth = 4;
      g.beginPath(); g.ellipse(px, py, 26 + Math.abs(Math.cos(a)) * 26, 62, 0, 0, TAU); g.stroke();
    }
    g.strokeStyle = '#eaffff'; g.lineWidth = 9; g.beginPath(); g.ellipse(cx, cy, 150, 58, 0, 0, TAU); g.stroke();
    g.fillStyle = '#9ff4ff'; g.font = '700 34px Arial, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText('PLASMA STABIL', x + 24, y + 44);
    g.font = '700 40px Arial, sans-serif'; g.fillText('150 Mio °C', x + w - 220, y + h - 26);
    g.fillStyle = '#ffb648'; g.fillText('Q 10', x + w - 120, y + 96);
  }
  {
    const [x, y, w, h] = screen('graph');
    for (const [k, col] of [[0, '#38e8ff'], [1, '#ffb648'], [2, '#7dff9a']] as const) {
      g.strokeStyle = col; g.lineWidth = 5; g.beginPath();
      for (let i = 0; i <= 60; i++) { const q = y + h * (0.3 + k * 0.2) + Math.sin(i * 0.3 + k * 2) * 16 + (hash01(i + k * 99) - 0.5) * 16; if (i) g.lineTo(x + (w * i) / 60, q); else g.moveTo(x, q); }
      g.stroke();
    }
  }
  {
    const [x, y, , h] = screen('bars');
    for (let i = 0; i < 14; i++) { const q = 0.25 + hash01(i * 3) * 0.6; g.fillStyle = q > 0.72 ? '#ffb648' : '#38c8ef'; g.fillRect(x + 14 + i * 26, y + h - 14 - q * (h - 30), 18, q * (h - 30)); }
  }
  {
    const [x, y] = screen('grid');
    for (let j = 0; j < 5; j++) for (let i = 0; i < 10; i++) { const q = hash01(i * 7 + j * 31); g.fillStyle = q > 0.9 ? '#ff7a4a' : q > 0.6 ? '#7dff9a' : '#1d7f9c'; g.fillRect(x + 14 + i * 36, y + 14 + j * 35, 28, 26); }
  }
  {
    const [x, y] = screen('list');
    for (let j = 0; j < 8; j++) { g.fillStyle = j === 2 ? '#ffb648' : '#7fe6f6'; g.fillRect(x + 16, y + 16 + j * 21, 60 + hash01(j) * 160, 9); g.fillRect(x + 290, y + 16 + j * 21, 30 + hash01(j + 9) * 40, 9); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ── Materialien ─────────────────────────────────────

interface Mats {
  panel: THREE.Material; metal: THREE.Material; concrete: THREE.Material; lit: THREE.Material; solar: THREE.Material;
  plant: THREE.Material; glow: THREE.Material; glass: THREE.Material; sign: THREE.Material; screen: THREE.Material;
  core: THREE.Material; halo: THREE.Material;
  time: { value: number };
}
const cache = new WeakMap<object, Mats>();

/** Plasma als Ringlicht: hellt Flächen auf, die zum Ring zeigen. `self` = zusätzliches Eigenlicht (Innenräume). */
function ringLit(m: THREE.MeshStandardMaterial, time: { value: number }, self = 0): THREE.MeshStandardMaterial {
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;\nvarying vec3 vObjN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;\nvObjN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;\nvarying vec3 vObjN;\nuniform float uTime;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          vec2 q = vObj.xz - vec2(0.0, ${RZ.toFixed(2)});
          float l = max(length(q), 0.001);
          vec3 ring = vec3(q.x / l * ${RING.r.toFixed(2)}, ${RING.y.toFixed(2)}, q.y / l * ${RING.r.toFixed(2)} + ${RZ.toFixed(2)});
          vec3 to = ring - vObj;
          float d = length(to);
          float facing = clamp(dot(normalize(vObjN), to / d) * 0.75 + 0.25, 0.0, 1.0);
          float pulse = 0.92 + 0.08 * sin(uTime * 2.3 + atan(q.y, q.x) * 3.0);
          totalEmissiveRadiance += diffuseColor.rgb * vec3(0.16, 0.86, 1.0) * facing * pulse * 1.5 / (0.35 + d * d * 0.8) * smoothstep(5.5, 2.5, d);
          totalEmissiveRadiance += diffuseColor.rgb * ${self.toFixed(2)};
        }`);
  };
  m.customProgramCacheKey = () => `fusion-ring-${self}`;
  return m;
}

function plasmaMaterial(time: { value: number }, halo: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: time }, transparent: halo, depthWrite: !halo, blending: halo ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vE;
      void main() { vUv = uv; vec4 e = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = normalize(-e.xyz); gl_Position = projectionMatrix * e; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vE; uniform float uTime;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p, vec2 per) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(mod(i, per)), h(mod(i + vec2(1, 0), per)), f.x), mix(h(mod(i + vec2(0, 1), per)), h(mod(i + vec2(1, 1), per)), f.x), f.y); }
      void main() {
        // Feldlinien laufen schraubenförmig um den Ring
        float tw = vUv.y * 5.0 + vUv.x * 15.0;
        float a = n(vec2(vUv.x * 60.0 - uTime * 3.0, tw * 2.0), vec2(60.0, 10.0));
        float b = n(vec2(vUv.x * 24.0 + uTime * 1.3, tw * 4.0 + 3.0), vec2(24.0, 20.0));
        float line = pow(0.5 + 0.5 * sin((tw + a * 0.35) * 6.2832 - uTime * 2.0), 3.0);
        float face = abs(dot(normalize(vN), normalize(vE)));
        ${halo
    ? `float rim = pow(1.0 - face, 1.6);
        vec3 col = mix(vec3(0.05, 0.62, 1.0), vec3(0.72, 0.2, 1.0), rim * 0.85) * (0.05 + rim * 0.42 + line * 0.16 + a * b * 0.2);
        gl_FragColor = vec4(col, 1.0);`
    : `vec3 col = mix(vec3(0.0, 0.16, 0.62), vec3(0.0, 0.62, 0.95), a * 0.5 + b * 0.5);
        col = mix(col, vec3(0.42, 0.12, 0.95), pow(1.0 - face, 1.5) * 0.7);
        col += vec3(0.3, 0.85, 1.0) * line * (0.25 + a * 0.6) + vec3(0.9, 1.0, 1.0) * pow(a * b, 2.0) * 1.3;
        gl_FragColor = vec4(col * 0.82, 1.0);`}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

function materials(owner: object): Mats {
  const hit = cache.get(owner);
  if (hit) return hit;
  const time = { value: 0 };
  const std = (tex: TexSet, bumpScale: number, o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ ...tex, bumpScale, vertexColors: true, ...o });
  const ceramic = bake(512, (u, v) => {
    const cloud = noise(u, v, 5, 5, 1), streak = noise(u, v, 70, 3, 2), fine = noise(u, v, 150, 150, 3);
    return [0.94 + cloud * 0.045 - Math.max(0, streak - 0.72) * 0.16 + (fine - 0.5) * 0.02, 0.5 + cloud * 0.2 + fine * 0.1, 0.72 + cloud * 0.16 + fine * 0.1];
  });
  const brushed = bake(512, (u, v) => {
    const line = noise(u, v, 6, 256, 11) * 0.6 + noise(u, v, 14, 128, 12) * 0.4, cloud = noise(u, v, 6, 6, 13);
    return [0.84 + line * 0.12 + cloud * 0.05, line * 0.6, 0.62 + line * 0.24 + cloud * 0.14];
  });
  const cast = bake(512, (u, v) => {
    const a = noise(u, v, 6, 6, 21), b = noise(u, v, 30, 30, 22), c = noise(u, v, 170, 170, 23), pit = smoothstep(noise(u, v, 80, 80, 24), 0.86, 0.95);
    return [0.84 + a * 0.08 + b * 0.05 + c * 0.08 - pit * 0.16, a * 0.2 + b * 0.25 + c * 0.35 - pit * 0.6, 0.84 + c * 0.14];
  });
  const cells = bake(256, (u, v) => {
    const cx = (u * 4) % 1, cy = (v * 4) % 1, edge = Math.min(cx, 1 - cx, cy, 1 - cy), bus = Math.abs(cx - 0.33) < 0.018 || Math.abs(cx - 0.67) < 0.018;
    return [edge < 0.03 ? 0.95 : bus ? 0.72 : 0.42 + noise(u, v, 8, 8, 31) * 0.1, 0.5, 0.5];
  });
  const sign = signTexture();
  const mats: Mats = {
    time,
    panel: ringLit(std(ceramic, 0.25, { roughness: 0.62 }), time),
    metal: ringLit(std(brushed, 0.35, { roughness: 0.62, metalness: 0.38 }), time),
    concrete: std(cast, 0.8, { roughness: 1 }),
    lit: ringLit(std({}, 1, { roughness: 0.7 }), time, 0.42),
    solar: std({}, 1, { map: cells.map ?? null, roughness: 0.16, metalness: 0.25 }),
    plant: std({}, 1, { roughness: 0.8, side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.26, roughness: 0.06, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    sign: new THREE.MeshStandardMaterial({ map: sign, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    screen: new THREE.MeshBasicMaterial({ map: sign, vertexColors: true }),
    core: plasmaMaterial(time, false),
    halo: plasmaMaterial(time, true),
  };
  cache.set(owner, mats);
  return mats;
}

// ── Teile-Sammler ───────────────────────────────────

interface Vtx { p: V; n: V; u: number; v: number; c: THREE.Color; s?: number }
interface Station { p: V; x: V; y: V }
type Tint = THREE.Color | ((a: number, k: number) => THREE.Color);
const at = (t: Tint, a: number, k: number) => (typeof t === 'function' ? t(a, k) : t);

/** Sammelt Flächen je Material in Puffern. Die Laufrichtung der Dreiecke folgt immer der angegebenen Normale. */
class Parts {
  private bins = new Map<THREE.Material, { p: number[]; n: number[]; u: number[]; c: number[] }>();
  private m = new THREE.Matrix4();
  /** `far` = einfache Fassung: ohne Fasen und Kleinteile, grobe Rundungen. */
  constructor(readonly far: boolean) {}

  /** Anzahl Unterteilungen: in der Fern-Fassung etwa ein Drittel. */
  seg(n: number, min = 3): number { return this.far ? Math.max(min, Math.round(n / 3)) : n; }

  within(local: THREE.Matrix4, fn: () => void) {
    const old = this.m;
    this.m = old.clone().multiply(local);
    fn();
    this.m = old;
  }

  tri(mat: THREE.Material, a: Vtx, b: Vtx, c: Vtx) {
    const g = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    if (g.lengthSq() < 1e-14) return;
    let bin = this.bins.get(mat);
    if (!bin) this.bins.set(mat, (bin = { p: [], n: [], u: [], c: [] }));
    const order = g.dot(a.n) + g.dot(b.n) + g.dot(c.n) < 0 ? [a, c, b] : [a, b, c];
    for (const w of order) {
      const p = w.p.clone().applyMatrix4(this.m), n = w.n.clone().transformDirection(this.m), s = w.s ?? 1;
      bin.p.push(p.x, p.y, p.z); bin.n.push(n.x, n.y, n.z); bin.u.push(w.u, w.v); bin.c.push(w.c.r * s, w.c.g * s, w.c.b * s);
    }
  }

  /** Ebenes Viereck a-b-c-d mit Normale `n`; UV in Metern oder als Rechteck `uv` [u0, v0, u1, v1]. */
  quad(mat: THREE.Material, a: V, b: V, c: V, d: V, n: V, tint: THREE.Color, o: { uv?: number[]; s?: P2; seed?: number } = {}) {
    const w = a.distanceTo(b), h = a.distanceTo(d), k = o.seed ?? 0, [u0, v0, u1, v1] = o.uv ?? [k, k * 0.7, k + w, k * 0.7 + h], [s0, s1] = o.s ?? [1, 1];
    const A = { p: a, n, u: u0, v: v0, c: tint, s: s0 }, B = { p: b, n, u: u1, v: v0, c: tint, s: s0 }, C = { p: c, n, u: u1, v: v1, c: tint, s: s1 }, D = { p: d, n, u: u0, v: v1, c: tint, s: s1 };
    this.tri(mat, A, B, C);
    this.tri(mat, A, C, D);
  }

  /** Zieht ein Profil (gegen den Uhrzeigersinn) an Stationen entlang; flache Profilseiten oder rund (`smooth`). */
  sweep(mat: THREE.Material, path: Station[], prof: P2[], tint: Tint, o: { closed?: boolean; smooth?: boolean; caps?: boolean; uv?: number } = {}) {
    const n = prof.length, uv = o.uv ?? 1, len = [0];
    for (let i = 1; i <= path.length; i++) len.push(len[i - 1] + path[i % path.length].p.distanceTo(path[i - 1].p));
    const pos = (s: Station, k: number) => s.p.clone().addScaledVector(s.x, prof[k][0]).addScaledVector(s.y, prof[k][1]);
    let around = 0;
    for (let k = 0; k < n; k++) {
      const k1 = (k + 1) % n, dx = prof[k1][0] - prof[k][0], dy = prof[k1][1] - prof[k][1], w = Math.hypot(dx, dy);
      if (w < 1e-6) continue;
      const nor = (s: Station, j: number) => o.smooth
        ? s.x.clone().multiplyScalar(prof[j][0]).addScaledVector(s.y, prof[j][1]).normalize()
        : s.x.clone().multiplyScalar(dy / w).addScaledVector(s.y, -dx / w);
      for (let i = 0; i < path.length - (o.closed ? 0 : 1); i++) {
        const s = path[i], e = path[(i + 1) % path.length], c = at(tint, i / path.length, k);
        const mk = (q: Station, j: number, l: number, t: number): Vtx => ({ p: pos(q, j), n: nor(q, j), u: len[l] * uv, v: t * uv, c });
        const A = mk(s, k, i, around), B = mk(e, k, i + 1, around), C = mk(e, k1, i + 1, around + w), D = mk(s, k1, i, around + w);
        this.tri(mat, A, B, C); this.tri(mat, A, C, D);
      }
      around += w;
    }
    if (o.closed || o.caps === false) return;
    for (const [s, e] of [[path[0], path[1]], [path[path.length - 1], path[path.length - 2]]]) {
      const nn = s.p.clone().sub(e.p).normalize(), c = at(tint, 0, 0);
      for (let k = 1; k < n - 1; k++) this.tri(mat, ...([0, k, k + 1].map((j) => ({ p: pos(s, j), n: nn, u: prof[j][0], v: prof[j][1], c })) as [Vtx, Vtx, Vtx]));
    }
  }

  /** Balken mit gefasten Kanten von `p` nach `q`; `w` quer, `h` in Richtung `up`. */
  beam(mat: THREE.Material, p: V, q: V, w: number, h: number, tint: THREE.Color, o: { up?: V; bevel?: number; caps?: boolean } = {}) {
    if (this.far && Math.max(w, h) < 0.045) return;
    const d = q.clone().sub(p).normalize();
    let up = o.up ?? UP;
    if (Math.abs(up.dot(d)) > 0.97) up = v3(0, 0, 1);
    const x = up.clone().cross(d).normalize(), y = d.clone().cross(x);
    this.sweep(mat, [{ p, x, y }, { p: q, x, y }], box(w, h, this.far ? 0 : o.bevel ?? Math.min(w, h) * 0.12), tint, { caps: o.caps });
  }
  /** Gefaster Quader um seine Mitte. */
  block(mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, tint: THREE.Color, bevel?: number) {
    this.beam(mat, v3(x, y - h / 2, z), v3(x, y + h / 2, z), w, d, tint, { up: v3(0, 0, 1), bevel });
  }

  /** Rohr durch die Punkte mit runden Bögen (`bend` = Bogenradius). */
  pipe(mat: THREE.Material, pts: V[], r: number, tint: Tint, o: { bend?: number; seg?: number } = {}) {
    if (this.far && r < 0.03) return;
    const line = rounded(pts, o.bend ?? r * 3, this.far ? 2 : 7), n = this.seg(o.seg ?? 12, 5);
    let x = Math.abs(line[1].clone().sub(line[0]).normalize().y) > 0.9 ? v3(1, 0, 0) : UP.clone();
    const st = line.map((p, i) => {
      const d = line[Math.min(i + 1, line.length - 1)].clone().sub(line[Math.max(i - 1, 0)]).normalize();
      x = x.clone().addScaledVector(d, -x.dot(d)).normalize();
      return { p, x, y: d.clone().cross(x) };
    });
    this.sweep(mat, st, circle(r, n), tint, { smooth: true });
  }

  /** Rotationskörper aus Profil [r, y] von unten außen nach oben innen; Kanten bleiben scharf, `smooth` rundet. */
  lathe(mat: THREE.Material, prof: P2[], seg: number, tint: Tint, o: { smooth?: boolean; a0?: number; a1?: number } = {}) {
    const a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, n = this.seg(seg, a1 - a0 > 6 ? 6 : 1);
    const pn = prof.slice(1).map((q, k) => { const dr = q[0] - prof[k][0], dy = q[1] - prof[k][1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l] as P2; });
    const nor = (k: number, j: number) => {
      if (!o.smooth) return pn[k];
      const a = pn[Math.max(0, j - 1)], b = pn[Math.min(pn.length - 1, j)], l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1;
      return [(a[0] + b[0]) / l, (a[1] + b[1]) / l] as P2;
    };
    let run = 0;
    for (let k = 0; k < prof.length - 1; k++) {
      const h = Math.hypot(prof[k + 1][0] - prof[k][0], prof[k + 1][1] - prof[k][1]);
      if (h < 1e-6) continue;
      for (let i = 0; i < n; i++) {
        const c = at(tint, a0 + ((a1 - a0) * (i + 0.5)) / n, k);
        const mk = (ii: number, j: number): Vtx => {
          const a = a0 + ((a1 - a0) * ii) / n, [r, y] = prof[j], q = nor(k, j);
          return { p: pol(a, r, y), n: v3(Math.sin(a) * q[0], q[1], Math.cos(a) * q[0]), u: a * Math.max(prof[k][0], prof[k + 1][0]), v: run + (j - k) * h, c };
        };
        const A = mk(i, k), B = mk(i + 1, k), C = mk(i + 1, k + 1), D = mk(i, k + 1);
        this.tri(mat, A, B, C); this.tri(mat, A, C, D);
      }
      run += h;
    }
  }
  /** Rotationskörper entlang der Achse `p` → `q` (Profil: [r, Abstand von p]). */
  turned(mat: THREE.Material, p: V, q: V, prof: P2[], seg: number, tint: Tint, smooth = false) {
    this.within(axis(p, q), () => this.lathe(mat, prof, seg, tint, { smooth }));
  }

  /** Verkleidungsplatte auf einer Drehfläche: Profil `f(t)` → [r, y], mit Fuge und gefaster Kante. */
  plate(mat: THREE.Material, f: (t: number) => P2, a0: number, a1: number, t0: number, t1: number, thick: number, tint: THREE.Color, nu = 3, nv = 1) {
    if (this.far) { nu = Math.max(1, Math.round(nu / 3)); nv = Math.max(1, Math.round(nv / 2)); }
    const e = 0.004, len = Math.hypot(f(t1)[0] - f(t0)[0], f(t1)[1] - f(t0)[1]), rm = Math.max(0.3, (f(t0)[0] + f(t1)[0]) / 2), gap = 0.013, bev = this.far ? 0 : 0.022;
    const nor = (a: number, t: number) => { const [r0, y0] = f(t - e), [r1, y1] = f(t + e), l = Math.hypot(r1 - r0, y1 - y0); return v3((Math.sin(a) * (y1 - y0)) / l, -(r1 - r0) / l, (Math.cos(a) * (y1 - y0)) / l); };
    const point = (i: number, j: number, inset: number, h: number): Vtx => {
      const da = (gap + inset) / rm, dt = ((gap + inset) / len) * (t1 - t0), a = lerp(a0 + da, a1 - da, i / nu), t = lerp(t0 + dt, t1 - dt, j / nv), [r, y] = f(t), n = nor(a, t);
      return { p: pol(a, r, y).addScaledVector(n, h), n, u: a * rm, v: t * len / (t1 - t0), c: tint };
    };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const q = [point(i, j, bev, thick), point(i + 1, j, bev, thick), point(i + 1, j + 1, bev, thick), point(i, j + 1, bev, thick)];
      this.tri(mat, q[0], q[1], q[2]); this.tri(mat, q[0], q[2], q[3]);
    }
    if (this.far) return;
    const rim = [...range(0, nu, nu).map((i) => [i, 0]), ...range(1, nv, nv - 1).map((j) => [nu, j]), ...range(1, nu, nu - 1).map((i) => [nu - i, nv]), ...range(1, nv, nv - 1).map((j) => [0, nv - j])];
    const mid = point(nu / 2, nv / 2, 0, 0).p;
    for (let k = 0; k < rim.length - 1; k++) {
      const [i, j] = rim[k], [i1, j1] = rim[k + 1], A = point(i, j, 0, 0), B = point(i1, j1, 0, 0), C = point(i1, j1, bev, thick), D = point(i, j, bev, thick);
      const n = B.p.clone().sub(A.p).cross(D.p.clone().sub(A.p)).normalize();
      if (n.dot(A.p.clone().sub(mid)) < 0) n.negate();
      this.quad(mat, A.p, B.p, C.p, D.p, n, tint, { s: [0.8, 0.95] });
    }
  }

  /** Schrift oder Bildschirm als Rechteck um die Mitte, Blick auf +Z des lokalen Systems. */
  label(mat: THREE.Material, id: Sign, w: number, h: number, part = 1) {
    const [x, y, pw, ph] = SIGN[id], n = v3(0, 0, 1);
    this.quad(mat, v3(-w / 2, -h / 2, 0), v3(w / 2, -h / 2, 0), v3(w / 2, h / 2, 0), v3(-w / 2, h / 2, 0), n, col(0xffffff), { uv: [(x + 3) / 1024, 1 - (y + ph - 3) / 1024, (x + pw * part - 3) / 1024, 1 - (y + 3) / 1024] });
  }

  build(noCast: THREE.Material[]): THREE.Group {
    const g = new THREE.Group();
    for (const [mat, b] of this.bins) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = !noCast.includes(mat);
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    return g;
  }
}

function range(a: number, b: number, n: number): number[] {
  return n < 1 ? [a] : Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}
const col = (hex: number) => new THREE.Color(hex);
/** Farbe mit leichter, fester Zufallsschwankung. */
const shade = (hex: number, seed: number, amount = 0.05) => col(hex).multiplyScalar(1 + (hash01(seed) - 0.5) * 2 * amount);
const axis = (p: V, q: V) => new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, q.clone().sub(p).normalize())).setPosition(p);
const circle = (r: number, n: number): P2[] => range(0, TAU * (1 - 1 / n), n - 1).map((a) => [Math.cos(a) * r, Math.sin(a) * r]);
function box(w: number, h: number, b: number): P2[] {
  const x = w / 2, y = h / 2;
  return b > 0
    ? [[-x + b, -y], [x - b, -y], [x, -y + b], [x, y - b], [x - b, y], [-x + b, y], [-x, y - b], [-x, -y + b]]
    : [[-x, -y], [x, -y], [x, y], [-x, y]];
}
function rounded(pts: V[], bend: number, n: number): V[] {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1].clone().sub(pts[i]), b = pts[i + 1].clone().sub(pts[i]), r = Math.min(bend, a.length() * 0.48, b.length() * 0.48);
    const p = pts[i].clone().addScaledVector(a.normalize(), r), q = pts[i].clone().addScaledVector(b.normalize(), r);
    for (const t of range(0, 1, n)) out.push(p.clone().multiplyScalar((1 - t) ** 2).addScaledVector(pts[i], 2 * t * (1 - t)).addScaledVector(q, t * t));
  }
  return [...out, pts[pts.length - 1]];
}
/** Waagerechter Ring oder Bogen als Stationen: x zeigt nach außen, y nach oben. */
const arc = (r: number, y: number, a0: number, a1: number, n: number): Station[] => range(a0, a1, n).map((a) => ({ p: pol(a, r, y), x: pol(a, 1, 0), y: UP }));
const hoop = (r: number, y: number, n: number) => arc(r, y, 0, TAU * (1 - 1 / n), n - 1);
/** D-förmiger Querschnitt des Tokamaks: [r, y] zum Winkel `q`. */
const dee = (q: number, a: number, k: number): P2 => [RING.r + a * Math.cos(q + 0.35 * Math.sin(q)), RING.y + a * k * Math.sin(q)];

// ── Boden ───────────────────────────────────────────

const BEDS: Array<[number, number, number, number]> = [[-62, -17, 7.55, 9.15], [17, 38, 7.4, 9.15], [-172, -158, 7.7, 9.15], [156, 170, 8.0, 9.15]];
const inBed = (a: number, r: number, m = 0) => BEDS.some(([a0, a1, r0, r1]) => a > a0 * DEG - m / r && a < a1 * DEG + m / r && r > r0 - m && r < r1 + m);

function buildGround(b: Parts, m: Mats) {
  // Unterbau und heller Randstein mit Lichtlinie
  b.lathe(m.concrete, [[9.98, -0.12], [9.98, 0.06], [9.94, 0.1], [9.32, 0.1], [9.32, 0.06], [0, 0.06]], 96, (_a, k) => col(k < 4 ? 0xdedcd4 : 0xb2b5b2));
  const stones = b.far ? 24 : 60;
  for (let i = 0; i < stones; i++) {
    b.plate(m.concrete, (t) => [lerp(9.95, 9.34, t), 0.1], (i / stones) * TAU, ((i + 1) / stones) * TAU, 0, 1, 0.02, shade(0xe6e4dc, i, 0.05), 2);
  }
  b.lathe(m.glow, [[9.31, 0.075], [9.24, 0.075]], 96, col(CYAN).multiplyScalar(0.9));
  b.lathe(m.metal, [[9.24, 0.06], [9.24, 0.088], [9.2, 0.088]], 96, col(TITAN));

  // Sechseck-Pflaster mit Fugen
  const S = b.far ? 1.0 : 0.5, w = S * Math.sqrt(3), rows = Math.ceil(10 / (S * 1.5));
  for (let j = -rows; j <= rows; j++) for (let i = -rows; i <= rows; i++) {
    const x = (i + (j & 1) * 0.5) * w, z = j * S * 1.5, r = Math.hypot(x, z), a = Math.atan2(x, z);
    if (r > 9.2 - S * 0.86 || Math.hypot(x, z - RZ) < 5.3 || inBed(a, r, S * (b.far ? 0.2 : 0.75)) || (Math.abs(x) < 1.15 + S * 0.8 && z > 4)) continue;
    const seed = i * 71 + j * 13, h = hash01(seed), c = shade(h > 0.93 ? 0x9fb0b8 : h > 0.7 ? 0xc3c3bb : 0xd8d6cc, seed + 1, 0.05), y = 0.095 + hash01(seed + 2) * 0.006;
    const P = (k: number, rr: number, yy: number) => v3(x + Math.sin((k / 6) * TAU) * rr, yy, z + Math.cos((k / 6) * TAU) * rr);
    const V0 = (k: number): Vtx => { const p = P(k, S * 0.945, y); return { p, n: UP, u: p.x + h * 3, v: p.z, c }; };
    for (let k = 1; k < 5; k++) b.tri(m.concrete, V0(0), V0(k), V0(k + 1));
    if (!b.far) for (let k = 0; k < 6; k++) b.quad(m.concrete, P(k, S * 0.98, 0.06), P(k + 1, S * 0.98, 0.06), P(k + 1, S * 0.945, y), P(k, S * 0.945, y), v3(Math.sin(((k + 0.5) / 6) * TAU), 0.6, Math.cos(((k + 0.5) / 6) * TAU)).normalize(), c, { s: [0.65, 0.9] });
  }

  // Zugang: große Platten, seitlich Lichtlinien
  for (let i = 0; i < 6; i++) {
    const z = 5.95 + i * 0.68;
    if (z > 9.2) break;
    for (const s of [-1, 1]) b.block(m.concrete, s * 0.56, 0.08, z, 1.1, 0.05, 0.66, shade(0xf0eee6, i * 3 + s, 0.04), 0.012);
  }
  for (const s of [-1, 1]) {
    b.block(m.metal, s * 1.19, 0.08, 7.4, 0.12, 0.05, 3.6, col(TITAN), 0.01);
    b.block(m.glow, s * 1.19, 0.1, 7.4, 0.05, 0.03, 3.5, col(CYAN), 0);
    for (let i = 0; i < 3; i++) bollard(b, m, s * 1.5, 6.6 + i * 1.1);
  }

  for (const bed of BEDS) buildBed(b, m, bed);
}

function bollard(b: Parts, m: Mats, x: number, z: number) {
  b.within(frame(v3(x, 0.08, z)), () => {
    b.lathe(m.metal, [[0.09, 0], [0.09, 0.03], [0.055, 0.04], [0.055, 0.52]], 12, col(TITAN));
    b.lathe(m.glow, [[0.05, 0.52], [0.05, 0.6]], 12, col(0xbff6ff));
    b.lathe(m.panel, [[0.05, 0.6], [0.075, 0.605], [0.075, 0.64], [0.05, 0.665], [0, 0.67]], 12, col(WHITE));
  });
}

function buildBed(b: Parts, m: Mats, [d0, d1, r0, r1]: [number, number, number, number]) {
  const a0 = d0 * DEG, a1 = d1 * DEG, n = b.seg(Math.round((d1 - d0) / 2.5), 2), curb = box(0.13, 0.26, b.far ? 0 : 0.025);
  for (const r of [r0, r1]) b.sweep(m.panel, arc(r, 0.17, a0, a1, n), curb, (_a, k) => shade(WHITE, k, 0.02));
  for (const a of [a0, a1]) b.beam(m.panel, pol(a, r0 - 0.06, 0.17), pol(a, r1 + 0.06, 0.17), 0.13, 0.26, col(WHITE), { bevel: 0.025 });
  const us = range(a0, a1, n * 2), vs = range(r0, r1, b.seg(6, 2));
  const g = (a: number, r: number): Vtx => {
    const p = pol(a, r, 0.21 + soft(Math.sin(a) * r * 2 + 30, Math.cos(a) * r * 2 + 30, 5) * 0.07);
    return { p, n: UP, u: p.x, v: p.z, c: col(0x5d8f38).lerp(col(0x86b04c), soft(p.x * 3 + 40, p.z * 3 + 40, 7)) };
  };
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) {
    const A = g(us[i], vs[j]), B = g(us[i + 1], vs[j]), C = g(us[i + 1], vs[j + 1]), D = g(us[i], vs[j + 1]);
    b.tri(m.concrete, A, B, C); b.tri(m.concrete, A, C, D);
  }
  const area = (a1 - a0) * ((r1 * r1 - r0 * r0) / 2), count = Math.round(area * (b.far ? 4 : 26));
  for (let i = 0; i < count; i++) {
    const s = i * 7 + d0 * 31, a = lerp(a0 + 0.02, a1 - 0.02, hash01(s)), r = lerp(r0 + 0.16, r1 - 0.16, Math.sqrt(hash01(s + 1))), f = hash01(s + 2);
    tuft(b, m, pol(a, r, 0.22), 0.16 + hash01(s + 3) * 0.2, s, f > 0.86 ? 0xffffff : f > 0.74 ? 0xf2709a : f > 0.64 ? 0x7f8cf0 : undefined);
  }
  const mid = (r0 + r1) / 2;
  if (d1 - d0 > 30) {
    tree(b, m, pol(a0 + 0.13, mid, 0.2), 3.0, 11 + d0);
    tree(b, m, pol(a1 - 0.17, mid + 0.1, 0.2), 2.5, 23 + d0);
    for (let i = 0; i < 5; i++) shrub(b, m, pol(lerp(a0 + 0.26, a1 - 0.3, i / 4), mid + (i % 2 ? 0.3 : -0.25), 0.2), 0.34 + (i % 3) * 0.06, i * 9 + 3);
  } else {
    if (d0 > 0 && d0 < 90) tree(b, m, pol(a1 - 0.13, mid, 0.2), 2.7, 41);
    for (let i = 0; i < 3; i++) shrub(b, m, pol(lerp(a0 + 0.06, a1 - 0.06, i / 2), mid + (i % 2 ? 0.25 : -0.2), 0.2), 0.36, i * 5 + d0 + 200);
  }
}

function tuft(b: Parts, m: Mats, p: V, size: number, seed: number, flower?: number) {
  for (let i = 0; i < (b.far ? 3 : 6); i++) {
    const a = hash01(seed + i) * TAU, h = size * (0.7 + hash01(seed + i + 20) * 0.6), d = pol(a, 1, 0), s = v3(d.z, 0, -d.x).multiplyScalar(size * (b.far ? 0.16 : 0.08));
    const base = p.clone().addScaledVector(d, size * 0.1), mid = base.clone().addScaledVector(d, h * 0.14).setY(p.y + h * 0.6), top = base.clone().addScaledVector(d, h * 0.42).setY(p.y + h);
    const c = shade(hash01(seed + i + 60) > 0.55 ? 0x9cc04e : 0x5f9a3c, seed + i, 0.14), n = UP.clone().addScaledVector(d, 0.35).normalize();
    const q = (w: V, k: number): Vtx => ({ p: w, n, u: 0, v: 0, c, s: k });
    const L = q(base.clone().sub(s), 0.55), R = q(base.clone().add(s), 0.55), ML = q(mid.clone().sub(s), 0.9), MR = q(mid.clone().add(s), 0.9);
    b.tri(m.plant, L, R, MR); b.tri(m.plant, L, MR, ML); b.tri(m.plant, ML, MR, q(top, 1.1));
    if (flower === undefined || i > 2) continue;
    const rr = size * (b.far ? 0.24 : 0.17), fc = shade(flower, seed + i, 0.08);
    for (let k = 0; k < (b.far ? 2 : 5); k++) {
      const e = (t: number): Vtx => ({ p: top.clone().add(pol((t / 5) * TAU, rr, 0.02)), n: UP, u: 0, v: 0, c: fc });
      b.tri(m.plant, { p: top, n: UP, u: 0, v: 0, c: col(YELLOW) }, e(k), e(k + 0.85));
    }
  }
}

/** Laubwolke aus einzelnen Blättern um eine Kugel; Normalen zeigen nach außen (weiches Licht). */
function leaves(b: Parts, m: Mats, c: V, r: number, count: number, size: number, seed: number, tones: number[]) {
  const n0 = b.far ? Math.round(count / 7) : count, big = b.far ? size * 2.3 : size;
  for (let i = 0; i < n0; i++) {
    const y = 1 - (2 * (i + 0.5)) / n0, a = i * 2.39996 + hash01(seed + i), rad = Math.sqrt(1 - y * y), d = v3(Math.sin(a) * rad, y, Math.cos(a) * rad);
    const p = c.clone().addScaledVector(d, r * (0.72 + hash01(seed + i * 3) * 0.32)), t = v3(hash01(i + seed) - 0.5, hash01(i + seed + 1) - 0.3, hash01(i + seed + 2) - 0.5).normalize();
    const s = d.clone().cross(t).normalize().multiplyScalar(big * 0.45), l = s.clone().cross(d).normalize().addScaledVector(d, 0.35).multiplyScalar(big);
    const cc = shade(tones[Math.floor(hash01(seed + i * 5) * tones.length)], seed + i, 0.12), k = 0.72 + 0.32 * smoothstep(d.y, -0.8, 0.7), n = d.clone().add(v3(0, 0.25, 0)).normalize();
    const q = (w: V): Vtx => ({ p: w, n, u: 0, v: 0, c: cc, s: k });
    const A = q(p.clone().sub(l)), B = q(p.clone().add(s)), C = q(p.clone().add(l)), D = q(p.clone().sub(s));
    b.tri(m.plant, A, B, C); b.tri(m.plant, A, C, D);
  }
}
const GREENS = [0x6da23e, 0x87b64a, 0x5a9038, 0x9cc45a];
function shrub(b: Parts, m: Mats, p: V, r: number, seed: number) {
  leaves(b, m, p.clone().add(v3(0, r * 0.75, 0)), r, 150, r * 0.27, seed, GREENS);
}
function tree(b: Parts, m: Mats, p: V, h: number, seed: number) {
  const top = p.clone().add(v3(0, h * 0.62, 0)), bark = col(0xb9a78e);
  b.pipe(m.concrete, [p, p.clone().add(v3(0.04, h * 0.3, 0.02)), top], 0.05, bark, { seg: 8 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + seed, q = p.clone().add(pol(a, h * 0.13, h * (0.62 + (i % 2) * 0.1)));
    b.pipe(m.concrete, [p.clone().add(v3(0.03, h * 0.36, 0.02)), q], 0.025, bark, { seg: 6 });
    leaves(b, m, q, h * 0.17, 210, 0.095, seed + i * 50, GREENS);
  }
  leaves(b, m, p.clone().add(v3(0, h * 0.82, 0)), h * 0.18, 250, 0.095, seed + 300, GREENS);
}

// ── Sockelbau ───────────────────────────────────────

type SectorKind = 'entry' | 'window' | 'stairs' | 'louvre' | 'pipes';
const SECTORS: SectorKind[] = ['entry', 'stairs', 'louvre', 'pipes', 'louvre', 'pipes', 'louvre', 'window'];
const FINS = range(0, 7, 7).map((i) => (22.5 + i * 45) * DEG);

function buildBase(b: Parts, m: Mats) {
  b.lathe(m.concrete, [[5.75, 0.05], [5.75, 0.16], [5.72, 0.19], [5.42, 0.19], [5.42, 0.27], [5.39, FLOOR], [0, FLOOR]], 72, (_a, k) => shade(0xcfd0cb, k, 0.05));
  const wall = (t: number): P2 => [wallR(t), t];
  const dark = col(DARK);
  SECTORS.forEach((kind, i) => {
    const mid = i * 45 * DEG, half = kind === 'entry' ? 15.6 : kind === 'window' ? 16 : kind === 'louvre' ? 13 : 0, open = half * DEG;
    const [y0, y1] = kind === 'entry' ? [FLOOR, 2.78] : [1.02, 2.2];
    // dunkler Untergrund hinter den Fugen, mit Aussparung
    const back = (a0: number, a1: number, ya: number, yb: number) => b.lathe(m.metal, [[wallR(ya) - 0.05, ya], [wallR(yb) - 0.05, yb]], Math.max(3, Math.round((a1 - a0) / 0.09)), dark, { a0, a1 });
    const L = mid - 22.5 * DEG, R = mid + 22.5 * DEG;
    if (open) { back(L, mid - open, FLOOR, 2.9); back(mid + open, R, FLOOR, 2.9); back(mid - open, mid + open, y1, 2.9); if (y0 > FLOOR) back(mid - open, mid + open, FLOOR, y0); } else back(L, R, FLOOR, 2.9);
    // Platten: Fußband (Titan), Hauptfeld, Kopfband
    const cols = 4, inner = 20.2 * DEG;
    const rowsY: Array<[number, number, number]> = [[FLOOR + 0.02, 0.98, 0], [1.0, 2.24, 1], [2.38, 2.86, 2]];
    for (const [ya, yb, row] of rowsY) for (let k = 0; k < cols; k++) {
      let a0 = mid - inner + (k / cols) * inner * 2, a1 = mid - inner + ((k + 1) / cols) * inner * 2;
      if (open && ya < y1 && yb > y0 + 0.05) {
        if (a0 < mid - open) a1 = Math.min(a1, mid - open); else if (a1 > mid + open) a0 = Math.max(a0, mid + open); else continue;
        if (a1 - a0 < 1.2 * DEG) continue;
      }
      const c = shade(row === 0 ? 0x8d99a3 : row === 2 ? PEARL : WHITE, i * 17 + k * 3 + row, 0.025);
      b.plate(row === 0 ? m.metal : m.panel, wall, a0, a1, ya, yb, 0.05, c, 4);
      if (row === 1 && !b.far) for (const [ta, ty] of [[0.1, 0.06], [0.9, 0.06], [0.1, 0.94], [0.9, 0.94]]) bolt(b, m, lerp(a0, a1, ta), lerp(ya, yb, ty));
    }
    // Lichtband zwischen Haupt- und Kopffeld
    const strip = (a0: number, a1: number) => {
      b.lathe(m.glow, [[wallR(2.28) + 0.005, 2.285], [wallR(2.33) + 0.005, 2.335]], 14, col(CYAN), { a0, a1 });
      b.lathe(m.metal, [[wallR(2.26) + 0.05, 2.25], [wallR(2.28) + 0.05, 2.28], [wallR(2.28), 2.285]], 14, col(TITAN), { a0, a1 });
      b.lathe(m.metal, [[wallR(2.34), 2.335], [wallR(2.34) + 0.05, 2.34], [wallR(2.38) + 0.05, 2.37]], 14, col(TITAN), { a0, a1 });
    };
    if (kind === 'entry') { strip(mid - inner, mid - open); strip(mid + open, mid + inner); } else strip(mid - inner, mid + inner);
    if (kind === 'window') buildControlRoom(b, m, mid, open, y0, y1);
    if (kind === 'louvre') buildLouvre(b, m, mid, open, y0, y1, i);
    if (kind === 'pipes') buildManifold(b, m, mid);
  });

  // Umgang mit Gitterplatten, Kante und Geländer
  b.lathe(m.metal, [[4.7, 2.84], [5.2, 2.9], [5.24, 2.93], [5.24, DECK], [5.2, DECK + 0.03], [5.1, DECK + 0.03], [5.1, DECK - 0.03], [1.0, DECK - 0.03]], 72, (_a, k) => shade(k > 5 ? 0x59646e : STEEL, k, 0.03));
  const n = b.far ? 24 : 64;
  for (let i = 0; i < n; i++) {
    b.plate(m.metal, (t) => [lerp(5.09, 4.3, t), DECK - 0.02], (i / n) * TAU, ((i + 1) / n) * TAU, 0, 1, 0.025, shade(0xa4afb8, i, 0.05), 2);
    if (i % 2 === 0) b.plate(m.metal, (t) => [lerp(4.28, 2.6, t), DECK - 0.02], (i / n) * TAU, ((i + 2) / n) * TAU, 0, 1, 0.025, shade(0x8d99a3, i + 90, 0.05), 2);
  }
  SECTORS.forEach((kind, i) => {
    const mid = i * 45 * DEG, a0 = mid - 20 * DEG, a1 = mid + (kind === 'stairs' ? 9.5 : 20) * DEG;
    railing(b, m, range(a0, a1, kind === 'stairs' ? 3 : 4).map((a) => pol(a, 5.16, DECK + 0.02)));
  });
}

function bolt(b: Parts, m: Mats, a: number, y: number) {
  const p = pol(a, wallR(y) + 0.048, y);
  b.turned(m.metal, p, p.clone().add(pol(a, 1, 0)), [[0.026, 0], [0.026, 0.008], [0, 0.014]], 7, col(TITAN));
}

/** Geländer: Pfosten, Handlauf und Glasfelder entlang der Punkte (Fußpunkte). */
function railing(b: Parts, m: Mats, pts: V[], h = 0.95) {
  const up = (p: V, y: number) => p.clone().add(v3(0, y, 0));
  pts.forEach((p) => b.beam(m.metal, p, up(p, h), 0.05, 0.05, col(STEEL)));
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1], d = q.clone().sub(p).normalize(), n = v3(d.z, 0, -d.x).normalize(), a = p.clone().addScaledVector(d, 0.06), c = q.clone().addScaledVector(d, -0.06);
    b.quad(m.glass, up(a, 0.12), up(c, 0.12), up(c, h - 0.12), up(a, h - 0.12), n, col(0x9fe4f2));
    if (b.far) continue;
    for (const w of [a, c]) for (const y of [0.24, h - 0.24]) b.block(m.metal, w.x, w.y + y, w.z, 0.05, 0.06, 0.05, col(TITAN), 0.008);
  }
  b.pipe(m.metal, pts.map((p) => up(p, h + 0.02)), 0.036, col(WHITE), { bend: 0.1, seg: 10 });
}

/** Runder Rahmen um eine Öffnung in der Trommelwand samt Laibung. */
function curvedFrame(b: Parts, m: Mats, mid: number, open: number, y0: number, y1: number, depth: number) {
  const n = b.seg(10, 3), w = 0.09, c = col(TITAN), prof = box(0.18, w, b.far ? 0 : 0.02);
  for (const y of [y0, y1]) b.sweep(m.metal, arc(wallR(y) + 0.02, y, mid - open, mid + open, n), prof, c);
  for (const a of [mid - open, mid + open]) b.beam(m.metal, pol(a, wallR(y0) + 0.02, y0 - w / 2), pol(a, wallR(y1) + 0.02, y1 + w / 2), w, 0.18, c, { up: pol(a, 1, 0), bevel: 0.02 });
  b.lathe(m.lit, [[wallR(y0), y0 + 0.04], [wallR(y0) - depth, y0 + 0.04]], 12, col(PEARL), { a0: mid - open, a1: mid + open });
}

/** Leitwarte: gebogenes Fensterband, dahinter Pulte, Stühle und Bildschirmwand. */
function buildControlRoom(b: Parts, m: Mats, mid: number, open: number, y0: number, y1: number) {
  curvedFrame(b, m, mid, open, y0, y1, 0.2);
  const R = wallR(1.6), D = 1.55, a0 = mid - open - 0.06, a1 = mid + open + 0.06, white = col(0xdfe8ec);
  // Raum: Rückwand, Boden, Decke, Seiten (Flächen zeigen nach innen)
  const cell = (r0: number, ya: number, r1: number, yb: number, ny: number, nr: number, c: THREE.Color) => {
    const k = b.seg(8, 2);
    for (let i = 0; i < k; i++) {
      const p = lerp(a0, a1, i / k), q = lerp(a0, a1, (i + 1) / k), mm = (p + q) / 2;
      b.quad(m.lit, pol(p, r0, ya), pol(q, r0, ya), pol(q, r1, yb), pol(p, r1, yb), v3(Math.sin(mm) * nr, ny, Math.cos(mm) * nr), c);
    }
  };
  cell(R - D, FLOOR + 0.02, R - D, 2.6, 0, 1, col(0x5d7482)); cell(R - D, FLOOR + 0.03, R - 0.06, FLOOR + 0.03, 1, 0, col(0x8798a2)); cell(R - D, 2.6, R - 0.06, 2.6, -1, 0, white);
  for (const [a, s] of [[a0, 1], [a1, -1]]) b.quad(m.lit, pol(a, R - D, FLOOR), pol(a, R - 0.06, FLOOR), pol(a, R - 0.06, 2.6), pol(a, R - D, 2.6), v3(Math.cos(a) * s, 0, -Math.sin(a) * s), col(0x7d929e));
  const wallScreens: Sign[] = ['graph', 'torus', 'bars'];
  wallScreens.forEach((id, i) => {
    const a = mid + (i - 1) * 0.235;
    b.within(frame(pol(a, R - D + 0.06, 1.72), a), () => { b.block(m.metal, 0, 0, -0.01, 0.8, 0.52, 0.03, col(RUBBER)); b.within(frame(v3(0, 0, 0.012)), () => b.label(m.screen, id, 0.75, 0.47)); });
  });
  for (let i = 0; i < 3; i++) {
    const a = mid + (i - 1) * 0.185;
    b.within(frame(pol(a, R - 0.98, FLOOR), a + Math.PI), () => {
      b.block(m.lit, 0, 0.72, 0, 0.74, 0.05, 0.42, white, 0.01);
      if (b.far) return;
      b.block(m.lit, 0, 0.36, 0.1, 0.64, 0.7, 0.05, col(0xb6c4cc), 0.01);
      for (const x of [-0.18, 0.18]) b.within(frame(v3(x, 0.93, 0.08), Math.PI, -0.1), () => { b.block(m.lit, 0, 0, -0.012, 0.33, 0.22, 0.02, col(RUBBER), 0.006); b.within(frame(v3(0, 0, 0.002)), () => b.label(m.screen, x < 0 ? 'grid' : 'list', 0.31, 0.2)); });
      // Stuhl
      b.block(m.lit, 0, 0.46, -0.45, 0.38, 0.06, 0.36, col(0x2f7fc4), 0.02); b.block(m.lit, 0, 0.76, -0.62, 0.36, 0.5, 0.05, col(0x2f7fc4), 0.02); b.pipe(m.metal, [v3(0, 0, -0.45), v3(0, 0.44, -0.45)], 0.03, col(DARK), { seg: 8 });
    });
  }
  b.lathe(m.glow, [[R - 0.5, 2.585], [R - 0.62, 2.585]].reverse() as P2[], 10, col(0xf4fbff), { a0: a0 + 0.05, a1: a1 - 0.05 });
  // Scheiben mit Sprossen
  b.lathe(m.glass, [[wallR(y0) - 0.03, y0], [wallR(y1) - 0.03, y1]], 15, col(0x8fd8e8), { a0: mid - open, a1: mid + open });
  for (let i = 1; i < 6; i++) { const a = lerp(mid - open, mid + open, i / 6); b.beam(m.metal, pol(a, wallR(y0) - 0.02, y0), pol(a, wallR(y1) - 0.02, y1), 0.045, 0.09, col(TITAN), { up: pol(a, 1, 0) }); }
}

function buildLouvre(b: Parts, m: Mats, mid: number, open: number, y0: number, y1: number, seed: number) {
  curvedFrame(b, m, mid, open, y0, y1, 0.3);
  b.lathe(m.metal, [[wallR(y0) - 0.28, y0], [wallR(y1) - 0.28, y1]], 9, col(RUBBER), { a0: mid - open, a1: mid + open });
  const n = b.far ? 6 : 13;
  for (let i = 0; i < n; i++) {
    const y = lerp(y0 + 0.08, y1 - 0.08, i / (n - 1)), r = wallR(y) - 0.05;
    b.lathe(m.metal, [[r + 0.05, y - 0.035], [r + 0.055, y - 0.022], [r - 0.1, y + 0.05], [r - 0.1, y + 0.036], [r + 0.05, y - 0.035]], 9, shade(STEEL, i + seed * 20, 0.05), { a0: mid - open, a1: mid + open });
  }
  for (const s of [-1, 0, 1]) b.beam(m.metal, pol(mid + s * open * 0.5, wallR(y0) + 0.015, y0), pol(mid + s * open * 0.5, wallR(y1) + 0.015, y1), 0.04, 0.04, col(TITAN), { up: pol(mid, 1, 0) });
}

function flange(b: Parts, m: Mats, p: V, d: V, r: number, c = STEEL) {
  if (b.far) return;
  b.within(axis(p.clone().addScaledVector(d, -0.05), p), () => {
    b.lathe(m.metal, [[0, 0], [r, 0], [r + 0.01, 0.01], [r + 0.01, 0.045], [r, 0.05], [r, 0.056], [r + 0.01, 0.06], [r + 0.01, 0.095], [r, 0.105], [0, 0.105]], 20, col(c));
    const n = 6;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; b.within(frame(pol(a, r * 0.86, -0.02)), () => b.lathe(m.metal, [[0.018, 0], [0.018, 0.145], [0, 0.145]], 5, col(DARK))); }
  });
}

/** Sammelrohre an der Wand: zwei Ringleitungen mit Ventilen. */
function buildManifold(b: Parts, m: Mats, mid: number) {
  for (const [y, c, r] of [[0.78, 0x5fa8d8, 0.1], [1.18, 0xf08a48, 0.1], [1.9, STEEL, 0.15]] as const) {
    const pts = range(mid - 17 * DEG, mid + 17 * DEG, 6).map((a) => pol(a, 5.24, y));
    b.pipe(m.metal, [pol(mid - 17 * DEG, 4.95, y), ...pts, pol(mid + 17 * DEG, 4.95, y)], r, col(c), { bend: 0.16, seg: 14 });
    for (const s of [-0.62, 0.62]) { const a = mid + s * 17 * DEG; flange(b, m, pol(a, 5.24, y), v3(Math.cos(a), 0, -Math.sin(a)), r * 1.5); }
    if (b.far || y > 1.5) continue;
    // Handrad
    const q = pol(mid, 5.24, y), o = pol(mid, 1, 0);
    b.turned(m.metal, q, q.clone().add(o), [[r * 1.4, -0.02], [r * 1.4, 0.13], [0.03, 0.14], [0.03, 0.3]], 14, col(TITAN));
    b.within(axis(q.clone().addScaledVector(o, 0.3), q.clone().addScaledVector(o, 1)), () => { b.sweep(m.metal, hoop(0.12, 0, b.seg(18, 6)), circle(0.016, b.seg(6)), col(0xd8432e), { closed: true, smooth: true }); for (let k = 0; k < 3; k++) b.beam(m.metal, pol(k * 2.09, 0.12, 0), pol(k * 2.09 + Math.PI, 0.12, 0), 0.018, 0.018, col(0xd8432e)); });
  }
}

/** Außentreppe auf den Umgang, folgt der Rundung zwischen zwei Rippen. */
function buildStairs(b: Parts, m: Mats) {
  const N = 14, a0 = 27.5 * DEG, a1 = 60.5 * DEG, rIn = 5.24, rOut = 6.0, A = (i: number) => lerp(a0, a1, i / N), Y = (i: number) => 0.1 + ((DECK - 0.1) * i) / N;
  for (let i = 1; i <= N; i++) {
    const p = A(i - 1), q = A(i) + 0.012;
    b.plate(m.metal, (t) => [lerp(rOut, rIn, t), Y(i) - 0.02], p, q, 0, 1, 0.03, shade(STEEL, i, 0.04), 1);
    b.quad(m.metal, pol(p, rIn, Y(i) - 0.03), pol(q, rIn, Y(i) - 0.03), pol(q, rOut, Y(i) - 0.03), pol(p, rOut, Y(i) - 0.03), v3(0, -1, 0), col(TITAN));
    if (!b.far) b.beam(m.glow, pol(p + 0.004, rIn + 0.05, Y(i) - 0.035), pol(p + 0.004, rOut - 0.05, Y(i) - 0.035), 0.015, 0.018, col(CYAN), { bevel: 0 });
  }
  for (const r of [rIn, rOut]) b.sweep(m.panel, range(0, N, N).map((i) => ({ p: pol(A(i), r, Y(i) - 0.05), x: pol(A(i), 1, 0), y: UP })), box(0.06, 0.3, b.far ? 0 : 0.012), col(WHITE));
  railing(b, m, range(0, N, 5).map((i) => pol(A(i), rOut, Y(i) + 0.05)), 0.92);
  for (const i of [6, 10]) b.beam(m.metal, pol(A(i), rOut - 0.1, 0.08), pol(A(i), rOut - 0.1, Y(i) - 0.1), 0.1, 0.1, col(TITAN));
}

/** Eingang: Portal mit Vordach aus Solarglas, Glastüren und beleuchtetem Foyer. */
function buildPortal(b: Parts, m: Mats) {
  const W = 1.32, Z0 = 4.55, Z1 = 5.55, H = 2.62, white = col(WHITE), F = FLOOR;
  // Rahmen: Seitenwangen und Sturz aus einem Zug mit runden Ecken
  const bow = rounded([v3(-W, 0.1, 0), v3(-W, H, 0), v3(W, H, 0), v3(W, 0.1, 0)], 0.42, b.far ? 3 : 10);
  const st = (z: number, list: V[]) => list.map((p, i) => {
    const d = list[Math.min(i + 1, list.length - 1)].clone().sub(list[Math.max(i - 1, 0)]).normalize();
    return { p: p.clone().setZ(z), x: v3(-d.y, d.x, 0), y: v3(0, 0, 1) };
  });
  b.sweep(m.panel, st((Z0 + Z1) / 2 + 0.12, bow), box(0.26, Z1 - Z0 + 0.24, b.far ? 0 : 0.035), white);
  const inner = rounded([v3(-W + 0.15, 0.3, 0), v3(-W + 0.15, H - 0.15, 0), v3(W - 0.15, H - 0.15, 0), v3(W - 0.15, 0.3, 0)], 0.3, b.far ? 3 : 10);
  b.sweep(m.glow, st(Z1 + 0.1, inner), box(0.03, 0.05, 0), col(CYAN));
  // Foyer
  const zb = 2.7, w = W - 0.13, y1 = H - 0.1, lit = (p: V, q: V, r: V, s: V, n: V, c: number) => b.quad(m.lit, p, q, r, s, n, col(c));
  lit(v3(-w, F + 0.01, zb), v3(w, F + 0.01, zb), v3(w, F + 0.01, Z1), v3(-w, F + 0.01, Z1), v3(0, 1, 0), 0xb9c2c4);
  lit(v3(-w, y1, zb), v3(w, y1, zb), v3(w, y1, Z0 + 0.2), v3(-w, y1, Z0 + 0.2), v3(0, -1, 0), 0xe8eef0);
  lit(v3(-w, F, zb), v3(w, F, zb), v3(w, y1, zb), v3(-w, y1, zb), v3(0, 0, 1), 0x6f8a98);
  for (const s of [-1, 1]) {
    lit(v3(s * w, F, zb), v3(s * w, F, Z0 + 0.1), v3(s * w, y1, Z0 + 0.1), v3(s * w, y1, zb), v3(-s, 0, 0), 0xe2e8ea);
    if (!b.far) for (let i = 0; i < 3; i++) b.block(m.lit, s * (w - 0.02), 1.35, zb + 0.4 + i * 0.6, 0.03, 1.5, 0.05, col(0xc89a68), 0.006);
    b.block(m.glow, s * 0.55, y1 - 0.012, 3.7, 0.08, 0.02, 1.5, col(0xf6fcff), 0);
  }
  b.within(frame(v3(0, 1.72, zb + 0.05)), () => { b.block(m.lit, 0, 0, -0.02, 1.62, 1.0, 0.05, col(RUBBER), 0.01); b.within(frame(v3(0, 0, 0.012)), () => b.label(m.screen, 'torus', 1.54, 0.92)); });
  b.block(m.lit, 0, F + 0.5, zb + 0.7, 1.3, 0.98, 0.4, col(0xf0f2f2), 0.05); b.block(m.lit, 0, F + 1.01, zb + 0.72, 1.42, 0.05, 0.5, col(0xc89a68), 0.012); b.block(m.glow, 0, F + 0.12, zb + 0.905, 1.2, 0.03, 0.01, col(CYAN), 0);
  // Glastüren, beide halb aufgeschoben
  const zd = Z1 - 0.42, top = 2.12;
  b.block(m.metal, 0, F + top + 0.05, zd, W * 2 - 0.28, 0.1, 0.14, col(TITAN), 0.015);
  b.quad(m.glass, v3(-w, F + top + 0.1, zd), v3(w, F + top + 0.1, zd), v3(w, y1, zd), v3(-w, y1, zd), v3(0, 0, 1), col(0x8fd8e8));
  for (const s of [-1, 1]) {
    const x0 = s * 0.42, x1 = s * w, cx = (x0 + x1) / 2, ww = Math.abs(x1 - x0);
    b.quad(m.glass, v3(cx - ww / 2, F + 0.06, zd), v3(cx + ww / 2, F + 0.06, zd), v3(cx + ww / 2, F + top, zd), v3(cx - ww / 2, F + top, zd), v3(0, 0, 1), col(0x9fe4f2));
    for (const x of [x0, x1 - s * 0.03]) b.block(m.metal, x, F + top / 2, zd, 0.055, top, 0.06, col(STEEL), 0.01);
    for (const y of [0.04, top - 0.03]) b.block(m.metal, cx, F + y, zd, ww, 0.06, 0.05, col(STEEL), 0.01);
    b.block(m.metal, x0 + s * 0.09, F + 1.05, zd + 0.05, 0.03, 0.5, 0.03, col(DARK), 0.008);
    b.block(m.glow, cx, F + 1.05, zd + 0.004, ww * 0.6, 0.03, 0.004, col(CYAN), 0);
  }
  // Stufen
  b.block(m.concrete, 0, 0.2, 5.62, 2.86, 0.2, 0.75, col(0xe2e0d8), 0.02); b.block(m.concrete, 0, 0.13, 5.86, 3.1, 0.14, 0.8, col(0xd6d4cc), 0.02);
  b.block(m.glow, 0, 0.17, 6.0, 2.5, 0.02, 0.012, col(CYAN), 0);
  // Schwebendes Vordach mit Solarglas
  b.within(frame(v3(0, H + 0.2, Z1 + 0.35), 0, 0.09), () => {
    b.block(m.panel, 0, 0, 0, 3.0, 0.1, 1.3, white, 0.03);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = -1.05 + i * 0.7, z = -0.29 + j * 0.58; b.block(m.metal, x, 0.06, z, 0.68, 0.03, 0.56, col(STEEL), 0.008); b.quad(m.solar, v3(x - 0.32, 0.078, z + 0.26), v3(x + 0.32, 0.078, z + 0.26), v3(x + 0.32, 0.078, z - 0.26), v3(x - 0.32, 0.078, z - 0.26), UP, col(0x4a86d8), { uv: [0, 0, 1, 0.75] }); }
    b.block(m.glow, 0, -0.01, 0.655, 2.86, 0.035, 0.012, col(CYAN), 0);
    for (const x of [-0.7, 0.7]) b.block(m.glow, x, -0.055, 0.2, 0.5, 0.012, 0.08, col(0xf6fcff), 0);
  });
  for (const s of [-1, 1]) b.pipe(m.metal, [v3(s * 1.2, 3.4, 4.4), v3(s * 1.2, H + 0.24, Z1 + 0.7)], 0.025, col(STEEL), { seg: 8 });
  // Schriftzug auf dem Umgang über dem Portal
  b.within(frame(v3(0, 3.42, 5.22)), () => {
    b.block(m.panel, 0, 0, 0, 2.3, 0.52, 0.08, white, 0.02);
    b.block(m.glow, 0, -0.285, 0, 2.2, 0.03, 0.04, col(CYAN), 0);
    b.within(frame(v3(-0.22, 0, 0.046)), () => b.label(m.sign, 'fusion', 1.65, 0.33));
    b.within(frame(v3(0.87, 0, 0.046)), () => b.label(m.sign, 'one', 0.46, 0.31));
  });
}

// ── Tokamak ─────────────────────────────────────────

function buildTokamak(b: Parts, m: Mats) {
  // Zentralspule: Kupferlagen zwischen dunklen Zwischenringen
  const layers = b.far ? 6 : 12, prof: P2[] = [[1.3, DECK - 0.02], [1.3, DECK + 0.12]];
  for (let i = 0; i < layers; i++) { const y = lerp(DECK + 0.12, 6.2, i / layers), h = (6.2 - DECK - 0.12) / layers; prof.push([1.0, y], [1.0, y + h * 0.2], [1.1, y + h * 0.26], [1.1, y + h * 0.94], [1.0, y + h]); }
  b.lathe(m.metal, prof, 36, (_a, k) => (k < 2 ? col(TITAN) : (k - 2) % 5 >= 1 && (k - 2) % 5 <= 3 ? shade(COPPER, Math.floor(k / 5), 0.06) : col(DARK)));

  // 16 Hauptspulen: Titangehäuse mit Kupferband und Klammern
  const n = b.far ? 12 : 52;
  const deeStations = (a: number, half: number, k: number, count: number): Station[] => range(0, TAU * (1 - 1 / count), count - 1).map((q) => {
    const [r, y] = dee(q, half, k), [r0, y0] = dee(q - 0.01, half, k), [r1, y1] = dee(q + 0.01, half, k), l = Math.hypot(r1 - r0, y1 - y0), nr = (y1 - y0) / l, ny = -(r1 - r0) / l;
    return { p: pol(a, r, y), x: v3(Math.sin(a) * nr, ny, Math.cos(a) * nr), y: v3(Math.cos(a), 0, -Math.sin(a)) };
  });
  for (let i = 0; i < 16; i++) {
    const a = i * 22.5 * DEG, st = deeStations(a, 1.2, 1.15, n);
    b.sweep(m.metal, st, box(0.34, 0.36, b.far ? 0 : 0.05), shade(STEEL, i, 0.03), { closed: true });
    b.sweep(m.metal, st.map((s) => ({ ...s, p: s.p.clone().addScaledVector(s.x, 0.16) })), box(0.07, 0.17, b.far ? 0 : 0.012), shade(COPPER_LIGHT, i, 0.05), { closed: true });
    if (!b.far) {
      for (const q of [-1.35, -0.75, 0, 0.75, 1.35]) {
        const s = st[(Math.round((q / TAU) * n) + n) % n], up = s.x.clone().cross(s.y);
        b.beam(m.panel, s.p.clone().addScaledVector(up, -0.09), s.p.clone().addScaledVector(up, 0.09), 0.42, 0.44, col(WHITE), { up: s.y, bevel: 0.05 });
        for (const e of [-1, 1]) { const w = s.p.clone().addScaledVector(s.x, 0.21).addScaledVector(s.y, e * 0.14); b.turned(m.metal, w, w.clone().add(s.x), [[0.03, 0], [0.03, 0.025], [0, 0.03]], 6, col(DARK)); }
      }
      // Rahmen der Glasfelder beiderseits der Spule
      for (const e of [-1, 1]) b.sweep(m.metal, deeStations(a + e * 4.6 * DEG, 0.94, 1.17, 40), box(0.07, 0.05, 0), col(TITAN), { closed: true });
    }
    const f = dee(-Math.PI / 2, 1.2, 1.15)[0];
    b.beam(m.metal, pol(a, f + 0.3, DECK), pol(a, f + 0.3, DECK + 0.3), 0.24, 0.5, col(TITAN), { up: pol(a, 1, 0) });
  }
  // Glasgefäß
  const us = b.seg(64, 16), vs = b.seg(20, 8);
  const gv = (i: number, j: number): Vtx => { const a = (i / us) * TAU, q = (j / vs) * TAU, [r, y] = dee(q, 0.92, 1.17); return { p: pol(a, r, y), n: v3(Math.sin(a) * Math.cos(q), Math.sin(q), Math.cos(a) * Math.cos(q)), u: 0, v: 0, c: col(0x9fe8f8) }; };
  for (let i = 0; i < us; i++) for (let j = 0; j < vs; j++) { b.tri(m.glass, gv(i, j), gv(i + 1, j), gv(i + 1, j + 1)); b.tri(m.glass, gv(i, j), gv(i + 1, j + 1), gv(i, j + 1)); }

  // Waagerechte Ringspulen mit Haltern an den Rippen
  for (const [r, y, w] of [[4.46, 3.5, 0.24], [3.92, 5.88, 0.22]]) {
    b.sweep(m.metal, hoop(r, y, b.far ? 32 : 96), box(w, w, b.far ? 0 : 0.035), (t) => shade(COPPER, Math.floor(t * 32), 0.07), { closed: true });
    for (const f of FINS) for (const da of [-13, 0, 13]) { const a = f + da * DEG; b.beam(m.panel, pol(a - 0.02, r, y), pol(a + 0.02, r, y), w + 0.08, w + 0.08, col(PEARL), { bevel: 0.02 }); }
  }
}

function buildPlasma(m: Mats, far: boolean): THREE.Group {
  const g = new THREE.Group();
  for (const [mat, half] of [[m.core, 0.4], [m.halo, 0.7]] as const) {
    const nu = far ? 48 : 128, nv = far ? 10 : 24, p: number[] = [], n: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const a = (i / nu) * TAU, q = (j / nv) * TAU, [r, y] = dee(q, half, 1.15), w = pol(a, r, y);
      p.push(w.x, w.y, w.z); n.push(Math.sin(a) * Math.cos(q), Math.sin(q), Math.cos(a) * Math.cos(q)); uv.push(i / nu, j / nv);
      if (i < nu && j < nv) { const k = i * (nv + 1) + j, l = k + nv + 1; idx.push(k, l, l + 1, k, l + 1, k + 1); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = half > 0.5 ? 2 : 0;
    g.add(mesh);
  }
  return g;
}

// ── Kuppel und Rippen ───────────────────────────────

const DOME = new THREE.CatmullRomCurve3([v3(4.02, 6.42, 0), v3(3.72, 6.92, 0), v3(3.02, 7.46, 0), v3(2.1, 7.88, 0), v3(1.25, 8.08, 0)]);
const dome = (t: number): P2 => { const p = DOME.getPoint(clamp(t, 0, 1)); if (t < 0 || t > 1) { const d = DOME.getTangent(clamp(t, 0, 1)), o = t < 0 ? t : t - 1; return [p.x + d.x * o * 3, p.y + d.y * o * 3]; } return [p.x, p.y]; };

function buildDome(b: Parts, m: Mats) {
  // Ringträger mit Lichtkante unter der Kuppel
  b.lathe(m.metal, [[2.2, 6.2], [3.8, 6.12], [4.06, 6.14], [4.12, 6.2], [4.12, 6.38], [4.04, 6.44], [3.6, 6.46]], 72, (_a, k) => shade(k === 0 ? 0x77838d : k < 3 ? TITAN : STEEL, k, 0.03));
  b.lathe(m.glow, [[4.135, 6.26], [4.135, 6.32]], 72, col(CYAN));
  b.lathe(m.metal, range(0, 1, 8).map((t) => { const [r, y] = dome(t); return [r - 0.05, y - 0.03] as P2; }), 48, col(DARK), { smooth: true });
  const rows = [0.0, 0.3, 0.58, 0.82, 1.0];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) {
    const a = i * 22.5 * DEG, solar = j === 1 && i % 2 === 0, w = 11.25 * DEG;
    if (j === 3 && i % 2) continue;
    const wide = j === 3 ? 2 * w : w;
    b.plate(solar ? m.metal : m.panel, dome, a - wide, a + wide, rows[j], rows[j + 1], 0.05, shade(solar ? TITAN : (i + j) % 5 === 0 ? PEARL : WHITE, i * 9 + j, 0.02), 6, 3);
    if (!solar) continue;
    // Solarglas liegt als eigene Scheiben auf der Platte
    for (let k = 0; k < 3; k++) {
      const a0 = a - w * 0.86 + (k / 3) * w * 1.72, a1 = a0 + (w * 1.72) / 3 - 0.012, t0 = rows[1] + 0.025, t1 = rows[2] - 0.025, P = (aa: number, t: number) => { const [r, y] = dome(t); return pol(aa, r + 0.045, y + 0.062); };
      const tm = (t0 + t1) / 2, pa = [P(a0, t0), P(a1, t0), P(a1, tm), P(a0, tm), P(a1, t1), P(a0, t1)], nn = (x: V, y: V, z: V) => { const q = y.clone().sub(x).cross(z.clone().sub(x)).normalize(); return q.y < 0 ? q.negate() : q; };
      b.quad(m.solar, pa[0], pa[1], pa[2], pa[3], nn(pa[0], pa[1], pa[2]), col(0x4a86d8), { uv: [0, 0, 0.75, 0.75] });
      b.quad(m.solar, pa[3], pa[2], pa[4], pa[5], nn(pa[3], pa[2], pa[4]), col(0x4a86d8), { uv: [0, 0.75, 0.75, 1.5] });
    }
  }
  // Krone: Lüftungsring, Leuchtring, Deckel und Antenne
  b.lathe(m.metal, [[1.34, 8.02], [1.34, 8.16], [1.28, 8.2], [1.08, 8.2]], 40, col(STEEL));
  b.lathe(m.metal, [[0.98, 8.18], [0.98, 8.62]], 32, col(RUBBER));
  const slats = b.far ? 16 : 40;
  for (let i = 0; i < slats; i++) { const a = (i / slats) * TAU; b.beam(m.metal, pol(a, 1.04, 8.2), pol(a, 1.04, 8.56), 0.03, 0.12, col(STEEL), { up: pol(a, 1, 0), bevel: 0.005 }); }
  b.lathe(m.glow, [[1.1, 8.57], [1.1, 8.63]], 40, col(CYAN));
  b.lathe(m.panel, [[1.12, 8.63], [1.18, 8.66], [1.18, 8.72], [1.12, 8.78], [0.7, 8.92], [0.34, 8.98]], 40, col(WHITE));
  b.lathe(m.metal, [[0.34, 8.95], [0.34, 9.08], [0.3, 9.12], [0.07, 9.16], [0.05, 9.3], [0.035, 9.8]], 20, col(TITAN));
  b.lathe(m.glow, [[0.03, 9.78], [0.065, 9.82], [0.065, 9.9], [0.03, 9.95], [0, 9.96]], 12, col(0xff5a3c));
  for (let i = 0; i < 3; i++) b.beam(m.metal, pol(i * 2.09 + 0.5, 0.28, 9.05), pol(i * 2.09 + 0.5, 0.05, 9.42), 0.03, 0.03, col(STEEL));
}

const OUTER = new THREE.CatmullRomCurve3([[6.0, 0.19], [5.98, 1.5], [5.72, 3.3], [5.2, 5.05], [4.36, 6.6], [3.1, 7.74], [1.62, 8.3]].map(([x, y]) => v3(x, y, 0)));
const INNER = new THREE.CatmullRomCurve3([[4.92, 0.19], [4.94, 1.5], [4.84, 3.15], [4.5, 4.8], [3.82, 6.18], [2.75, 7.26], [1.52, 7.86]].map(([x, y]) => v3(x, y, 0)));

/** Acht Kühlrippen: tragen die Kuppel, außen Titan mit Lichtlinie, unten Lamellenpakete. */
function buildFins(b: Parts, m: Mats) {
  const n = b.far ? 9 : 30, W = 0.17, e = b.far ? 0 : 0.035;
  FINS.forEach((a, fi) => b.within(frame(v3(0, 0, 0), a - Math.PI / 2), () => {
    // lokal: x = nach außen, y = oben, z = quer
    const O = range(0, 1, n).map((t) => OUTER.getPoint(t)), I = range(0, 1, n).map((t) => INNER.getPoint(t));
    const oN = range(0, 1, n).map((t) => { const d = OUTER.getTangent(t); return v3(d.y, -d.x, 0); });
    const white = shade(WHITE, fi, 0.015);
    for (let i = 0; i < n; i++) {
      const o0 = O[i], o1 = O[i + 1], c0 = o0.clone().addScaledVector(oN[i], -e), c1 = o1.clone().addScaledVector(oN[i + 1], -e), z = (p: V, zz: number) => v3(p.x, p.y, zz);
      for (const s of [-1, 1]) {
        // Seitenfläche in Feldern: alle paar Schritte eine Fuge
        const seam = !b.far && i % 5 === 4, tone = seam ? white.clone().multiplyScalar(0.42) : white, f = seam ? 0.82 : 0, p0 = I[i].clone().lerp(I[i + 1], f), q0 = c0.clone().lerp(c1, f);
        if (seam) b.quad(m.panel, z(I[i], s * W), z(c0, s * W), z(q0, s * W), z(p0, s * W), v3(0, 0, s), white);
        b.quad(m.panel, z(p0, s * W), z(q0, s * W), z(c1, s * W), z(I[i + 1], s * W), v3(0, 0, s), tone);
        if (e) b.quad(m.metal, z(c0, s * W), z(c1, s * W), z(o1, s * (W - e)), z(o0, s * (W - e)), oN[i].clone().add(v3(0, 0, s)).normalize(), col(STEEL));
      }
      const mk = (p: V, k: number, zz: number): Vtx => ({ p: z(p, zz), n: oN[k], u: k * 0.3, v: zz, c: col(STEEL) });
      const A = mk(o0, i, -W + e), B = mk(o1, i + 1, -W + e), C = mk(o1, i + 1, W - e), D = mk(o0, i, W - e);
      b.tri(m.metal, A, B, C); b.tri(m.metal, A, C, D);
      b.quad(m.panel, z(I[i], -W), z(I[i + 1], -W), z(I[i + 1], W), z(I[i], W), oN[i].clone().negate(), white);
    }
    // Lichtlinie auf dem Rücken
    b.sweep(m.glow, range(0, n, n).filter((i) => i / n > 0.1 && i / n < 0.93).map((i) => ({ p: O[i].clone().addScaledVector(oN[i], 0.004), x: oN[i], y: v3(0, 0, 1) })), box(0.02, 0.06, 0), col(CYAN));
    // Lamellen
    const plates = b.far ? 0 : 15;
    for (let i = 0; i < plates; i++) {
      const y = 0.52 + i * 0.13, x1 = OUTER.getPoint(0.02 + i * 0.022).x - 0.1;
      for (const s of [-1, 1]) b.block(m.metal, (5.2 + x1) / 2, y, s * (W + 0.055), x1 - 5.2, 0.028, 0.13, shade(STEEL, i, 0.04), 0.006);
    }
    if (plates) for (const s of [-1, 1]) for (const x of [5.32, 5.62]) b.pipe(m.metal, [v3(x, 0.4, s * (W + 0.06)), v3(x, 2.46, s * (W + 0.06))], 0.028, col(COPPER), { seg: 8 });
    b.block(m.concrete, 5.62, 0.16, 0, 1.0, 0.26, 0.78, col(0xc8c9c4), 0.03);
    if (!b.far) for (const x of [5.3, 5.95]) for (const s of [-1, 1]) b.within(frame(v3(x, 0.29, s * 0.3)), () => b.lathe(m.metal, [[0.045, 0], [0.045, 0.04], [0.02, 0.05], [0.02, 0.09], [0, 0.09]], 6, col(DARK)));
  }));
}

// ── Nebenanlagen ────────────────────────────────────

/** Stehender Kältetank mit Leiter, Banderole und Armaturen. */
function cryoTank(b: Parts, m: Mats, x: number, z: number, h: number, label: Sign, seed: number) {
  const r = 0.74, out = Math.atan2(x, z + 0.8);
  b.within(frame(v3(x, 0.08, z), out), () => {
    b.lathe(m.concrete, [[1.0, 0], [1.0, 0.12], [0.97, 0.15], [0, 0.15]], 28, col(0xc8c9c4));
    for (let i = 0; i < 4; i++) { const a = (i + 0.5) * (TAU / 4); b.beam(m.metal, pol(a, r * 0.84, 0.14), pol(a, r * 0.84, 0.95), 0.11, 0.11, col(TITAN)); b.beam(m.metal, pol(a, r * 0.84, 0.17), pol(a, r * 0.84, 0.2), 0.24, 0.24, col(TITAN)); }
    const y0 = 0.62, prof: P2[] = [...range(-Math.PI / 2, 0, b.seg(7, 2)).map((q) => [Math.cos(q) * r, y0 + 0.36 + Math.sin(q) * 0.36] as P2), [r, h * 0.5], ...range(0, Math.PI / 2, b.seg(8, 3)).map((q) => [Math.cos(q) * r, h + Math.sin(q) * 0.4] as P2)];
    b.lathe(m.panel, prof, 36, shade(WHITE, seed, 0.015), { smooth: true });
    b.lathe(m.panel, [[r + 0.004, h * 0.62], [r + 0.012, h * 0.62 + 0.01], [r + 0.012, h * 0.62 + 0.2], [r + 0.004, h * 0.62 + 0.21]], 36, col(BLUE));
    for (const y of [1.05, h - 0.06]) b.lathe(m.metal, [[r, y], [r + 0.03, y + 0.01], [r + 0.03, y + 0.07], [r, y + 0.08]], 36, col(STEEL));
    for (const s of [-0.75, 0.55]) b.within(frame(pol(s, r + 0.012, h * 0.62 + 0.52), s), () => b.label(m.sign, label, 0.56, 0.28));
    // Kopf: Ventil und Entlüftung
    b.lathe(m.metal, [[0.2, h + 0.36], [0.2, h + 0.46], [0.09, h + 0.47], [0.09, h + 0.62], [0.12, h + 0.63], [0.12, h + 0.7], [0, h + 0.7]], 16, col(STEEL));
    b.pipe(m.metal, [v3(0.35, h + 0.3, 0), v3(0.35, h + 0.62, 0), v3(0.35, h + 0.62, 0.3)], 0.035, col(STEEL), { seg: 8 });
    // Leiter außen
    const lx = 0.2, lz = r + 0.16;
    for (const s of [-1, 1]) b.pipe(m.metal, [v3(s * lx, 0.15, lz), v3(s * lx, h + 0.5, lz), v3(s * lx, h + 0.5, 0.35)], 0.022, col(YELLOW), { bend: 0.2, seg: 8 });
    if (!b.far) for (let y = 0.4; y < h + 0.4; y += 0.27) b.beam(m.metal, v3(-lx, y, lz), v3(lx, y, lz), 0.024, 0.024, col(YELLOW));
    for (const y of [1.2, h - 0.2]) for (const s of [-1, 1]) b.beam(m.metal, v3(s * lx, y, r - 0.02), v3(s * lx, y, lz), 0.03, 0.03, col(TITAN));
  });
}

function buildCryo(b: Parts, m: Mats) {
  const tanks: Array<[number, number, number, Sign]> = [[-7.75, 0.35, 3.7, 'lhe'], [-7.95, -1.85, 4.1, 'lhe'], [-6.95, -3.95, 3.7, 'ln2']];
  tanks.forEach(([x, z, h, id], i) => cryoTank(b, m, x, z, h, id, i));
  // Isolierte Sammelleitung hinter den Tanks auf den Umgang
  const y = 0.55, spine = [v3(-6.72, y, 1.1), v3(-6.72, y, -1.6), v3(-6.1, y, -3.4)];
  b.pipe(m.metal, [...spine, v3(-6.1, 3.42, -3.4), v3(-4.2, 3.42, -2.45)], 0.15, col(0xe6ebee), { bend: 0.45, seg: 16 });
  b.pipe(m.metal, [v3(-6.4, y - 0.12, 1.1), v3(-6.4, y - 0.12, -1.3), v3(-5.0, y - 0.12, -1.6)], 0.09, col(0x5fa8d8), { bend: 0.3 });
  for (const [x, z] of [[-6.72, 0.7], [-6.72, -0.5], [-6.55, -2.1]]) { flange(b, m, v3(x, y, z), z < -2 ? v3(0.32, 0, -0.94) : v3(0, 0, 1), 0.23); b.block(m.metal, x, 0.22, z + 0.35, 0.36, 0.3, 0.14, col(DARK)); }
  flange(b, m, v3(-6.1, 1.6, -3.4), UP, 0.23); flange(b, m, v3(-6.1, 2.9, -3.4), UP, 0.23);
  for (const [x, z] of tanks) { const d = v3(-6.72 - x, 0, 0); b.pipe(m.metal, [v3(x, 0.72, z), v3(x, y, z), v3(x + d.x + (z < -3 ? 0.55 : 0), y, z + (z < -3 ? 0.75 : 0))], 0.08, col(STEEL), { bend: 0.12 }); }

  // Kugeltank für Deuterium
  b.within(frame(v3(-7.15, 0.08, 2.75), -1.2), () => {
    b.lathe(m.concrete, [[1.0, 0], [1.0, 0.1], [0.97, 0.13], [0, 0.13]], 28, col(0xc8c9c4));
    const c = 1.42, r = 0.86;
    b.lathe(m.panel, range(-Math.PI / 2, Math.PI / 2, b.seg(20, 8)).map((q) => [Math.cos(q) * r, c + Math.sin(q) * r] as P2), 36, col(WHITE), { smooth: true });
    b.lathe(m.metal, [[r + 0.002, c - 0.05], [r + 0.03, c - 0.045], [r + 0.03, c + 0.045], [r + 0.002, c + 0.05]], 36, col(0xf08a48));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.pipe(m.metal, [pol(a, r + 0.06, 0.12), pol(a, r + 0.02, c)], 0.05, col(TITAN), { seg: 10 }); if (!b.far) b.beam(m.metal, pol(a, r + 0.05, 0.3), pol(a + TAU / 6, r + 0.05, 1.0), 0.025, 0.025, col(STEEL)); }
    b.within(frame(v3(0, c + 0.34, r * 0.94), 0, -0.4), () => b.label(m.sign, 'd2', 0.52, 0.26));
    b.lathe(m.metal, [[0.16, c + r - 0.03], [0.16, c + r + 0.07], [0.06, c + r + 0.08], [0.06, c + r + 0.2], [0, c + r + 0.2]], 14, col(STEEL));
  });
  b.pipe(m.metal, [v3(-7.15, 0.75, 2.75), v3(-7.15, 0.4, 2.75), v3(-5.6, 0.4, 2.1), v3(-4.3, 0.4, 1.2)], 0.07, col(0xf08a48), { bend: 0.3 });
}

/** Strahlheizung (Neutralteilchen-Injektor): schießt Teilchen auf Höhe des Rings ins Plasma. */
function buildInjector(b: Parts, m: Mats) {
  const p = v3(3.5, RING.y, -1.7), q = v3(8.35, RING.y, -3.55), d = q.clone().sub(p).normalize(), L = p.distanceTo(q), side = v3(d.z, 0, -d.x);
  const P = (t: number, s = 0, y = 0) => p.clone().addScaledVector(d, t).addScaledVector(side, s).add(v3(0, y, 0));
  b.turned(m.metal, p, q, [[0.36, 0], [0.36, 1.35], [0.44, 1.36], [0.44, 1.46], [0.36, 1.47], [0.36, 1.7]], 24, (_a, k) => col(k > 0 && k < 4 ? TITAN : STEEL));
  b.turned(m.panel, p, q, [[0.36, 1.68], [0.7, 1.95], [0.76, 2.0], [0.76, L - 0.75], [0.7, L - 0.7], [0.5, L - 0.68]], 36, col(WHITE));
  for (let i = 0; i < 4; i++) { const t = lerp(2.1, L - 0.85, i / 3); b.turned(m.metal, P(t - 0.05), q, [[0.76, 0], [0.84, 0.005], [0.84, 0.095], [0.76, 0.1]], 36, col(i === 0 || i === 3 ? TITAN : STEEL)); }
  b.turned(m.glow, P(2.45), q, [[0.772, 0], [0.772, 0.05]], 36, col(CYAN));
  // Hochspannungskopf: Kupfer und Keramikringe
  const prof: P2[] = [];
  for (let i = 0; i < 5; i++) { const t = L - 0.7 + i * 0.13; prof.push([0.42, t], [0.52, t + 0.03], [0.52, t + 0.07], [0.42, t + 0.1]); }
  b.turned(m.panel, p, q, prof, 28, (_a, k) => col(k % 4 === 3 ? COPPER : 0xd9b48c));
  b.turned(m.metal, p, q, [[0.42, L - 0.05], [0.46, L - 0.03], [0.46, L + 0.12], [0.3, L + 0.2], [0, L + 0.22]], 28, col(COPPER_LIGHT));
  for (const s of [-1, 1]) b.within(frame(P(3.22, s * 0.768), Math.atan2(side.x * s, side.z * s)), () => b.label(m.sign, 'nbi', 0.62, 0.31));
  // Gestell
  for (const t of [2.35, L - 1.05]) {
    for (const s of [-1, 1]) {
      b.beam(m.metal, P(t, s * 0.85, 0.12 - RING.y), P(t, s * 0.55, -0.6), 0.17, 0.17, col(TITAN));
      b.beam(m.metal, P(t, s * 0.85, 0.1 - RING.y), P(t, s * 0.85, 0.18 - RING.y), 0.4, 0.4, col(STEEL));
    }
    b.beam(m.metal, P(t, -0.72, -0.66), P(t, 0.72, -0.66), 0.2, 0.2, col(TITAN));
    b.beam(m.metal, P(t, -0.8, -3.3), P(t, 0.6, -1.1), 0.07, 0.07, col(STEEL)); b.beam(m.metal, P(t, 0.8, -3.3), P(t, -0.6, -1.1), 0.07, 0.07, col(STEEL));
  }
  for (const s of [-1, 1]) b.beam(m.metal, P(2.35, s * 0.7, -0.98), P(L - 1.05, s * 0.7, -0.98), 0.12, 0.14, col(TITAN));
  // Stromkabel zum Umspanner
  for (let i = 0; i < 3; i++) b.pipe(m.metal, [P(L - 0.3 + i * 0.12, 0, -0.45), P(L - 0.3 + i * 0.12, 0.1, -1.6), v3(8.35 - i * 0.05, 2.35, -1.6 + i * 0.42), v3(7.9, 2.2, -0.75 + i * 0.42)], 0.045, col([0xd8432e, YELLOW, BLUE][i]), { bend: 0.6, seg: 8 });
}

function insulator(b: Parts, m: Mats, p: V, h: number) {
  const prof: P2[] = [[0.07, 0]], n = 6;
  for (let i = 0; i < n; i++) { const y = (i / n) * h; prof.push([0.06, y + 0.01], [0.12, y + h * 0.05], [0.12, y + h * 0.07], [0.06, y + h * 0.12]); }
  prof.push([0.05, h], [0, h]);
  b.within(frame(p), () => { b.lathe(m.panel, prof, 16, col(0xc8785a)); b.lathe(m.metal, [[0.035, h], [0.035, h + 0.08], [0, h + 0.09]], 10, col(COPPER)); });
}

/** Umspanner und Kondensatorbank rechts. */
function buildPower(b: Parts, m: Mats) {
  b.within(frame(v3(7.75, 0.08, -0.3), 0), () => {
    b.block(m.concrete, 0, 0.07, 0, 2.5, 0.14, 2.5, col(0xc8c9c4), 0.03);
    b.block(m.metal, 0.05, 0.98, 0, 1.15, 1.6, 1.75, col(0xb9c6cc), 0.05);
    b.block(m.metal, 0.05, 1.83, 0, 1.3, 0.1, 1.9, col(TITAN), 0.02);
    const n = b.far ? 5 : 13;
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) b.block(m.metal, 0.05 + s * 0.78, 0.95, lerp(-0.76, 0.76, i / (n - 1)), 0.36, 1.25, b.far ? 0.14 : 0.04, shade(STEEL, i, 0.04), 0.008);
    for (const s of [-1, 1]) for (const y of [0.42, 1.5]) b.pipe(m.metal, [v3(0.05 + s * 0.8, y, -0.85), v3(0.05 + s * 0.8, y, 0.85)], 0.055, col(TITAN), { seg: 10 });
    for (let i = 0; i < 3; i++) insulator(b, m, v3(0.1, 1.87, -0.42 + i * 0.42), 0.5);
    b.within(frame(v3(0.05, 1.15, 0.882)), () => b.label(m.sign, 'bolt', 0.42, 0.42));
    b.pipe(m.metal, [v3(-0.3, 2.12, -0.7), v3(-0.3, 2.12, 0.7)], 0.16, col(WHITE), { seg: 16 });
    for (const z of [-0.5, 0.5]) b.block(m.metal, -0.3, 1.94, z, 0.12, 0.24, 0.1, col(TITAN));
  });
  // Kondensatorbank: Zylinder in zwei Reihen unter Kupferschienen
  b.within(frame(v3(7.05, 0.08, 2.75), 1.2), () => {
    b.block(m.concrete, 0, 0.07, 0, 2.6, 0.14, 1.35, col(0xc8c9c4), 0.03);
    b.block(m.metal, 0, 0.22, 0, 2.4, 0.16, 1.15, col(DARK), 0.02);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
      const x = -0.98 + i * 0.392;
      b.within(frame(v3(x, 0.3, s * 0.3)), () => {
        b.lathe(m.panel, [[0.165, 0], [0.175, 0.02], [0.175, 0.86], [0.16, 0.9], [0.06, 0.91]], 20, col(WHITE));
        b.lathe(m.panel, [[0.178, 0.62], [0.178, 0.72]], 20, col(BLUE));
        if (b.far) return;
        b.lathe(m.glow, [[0.179, 0.3], [0.179, 0.33]], 20, col(i === 4 && s > 0 ? AMBER : CYAN));
        b.lathe(m.metal, [[0.05, 0.9], [0.05, 1.02]], 10, col(COPPER));
      });
    }
    for (const s of [-1, 1]) b.block(m.metal, 0, 1.33, s * 0.3, 2.3, 0.05, 0.13, col(COPPER_LIGHT), 0.01);
    b.block(m.metal, 1.1, 1.33, 0, 0.13, 0.05, 0.6, col(COPPER_LIGHT), 0.01);
    for (const x of [-1.24, 1.24]) b.block(m.metal, x, 0.75, 0, 0.06, 1.0, 1.15, col(TITAN), 0.012);
    b.within(frame(v3(0, 0.22, 0.58)), () => b.label(m.sign, 'hazard', 2.3, 0.14));
  });
  b.pipe(m.metal, [v3(7.4, 1.41, 1.8), v3(6.7, 1.41, 1.45), v3(6.0, 1.41, 0.95), v3(4.3, 1.41, 0.4)], 0.07, col(COPPER), { bend: 0.3 });
  flange(b, m, v3(4.9, 1.41, 0.594), v3(0.951, 0, 0.308), 0.17);
}

const COOLERS = [-2.35, 0, 2.35];
const COOL_Z = -8.2;
/** Rückkühler hinten; die Lüfterräder drehen sich (eigene Gruppe). */
function buildCoolers(b: Parts, m: Mats) {
  COOLERS.forEach((x, i) => b.within(frame(v3(x, 0.08, COOL_Z)), () => {
    const w = 1.95, h = 1.9;
    b.block(m.concrete, 0, 0.06, 0, 2.15, 0.12, 2.05, col(0xc8c9c4), 0.03);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.block(m.panel, sx * (w / 2 - 0.07), 0.12 + h / 2, sz * (w / 2 - 0.07), 0.16, h, 0.16, col(WHITE), 0.025);
    b.block(m.metal, 0, 0.12 + h / 2, 0, w - 0.28, h - 0.1, w - 0.28, col(RUBBER), 0);
    const n = b.far ? 6 : 15;
    for (let k = 0; k < n; k++) for (let s = 0; s < 4; s++) b.within(frame(v3(0, lerp(0.3, h - 0.02, k / (n - 1)), 0), (s * TAU) / 4), () => b.within(frame(v3(0, 0, w / 2 - 0.09), 0, 0.6), () => b.block(m.metal, 0, 0, 0, w - 0.3, 0.02 + (b.far ? 0.05 : 0), 0.12, shade(STEEL, k + s * 9, 0.04), 0.004)));
    b.block(m.panel, 0, h + 0.18, 0, w, 0.14, w, shade(WHITE, i, 0.02), 0.03);
    b.within(frame(v3(0, h + 0.24, 0)), () => {
      b.lathe(m.metal, [[0.93, 0], [0.86, 0.12], [0.86, 0.3], [0.9, 0.34], [0.84, 0.34], [0.8, 0.28], [0.8, 0.02], [0, 0.02]], 36, (_a, k) => col(k > 5 ? RUBBER : k > 3 ? TITAN : STEEL));
      if (b.far) return;
      for (const r of [0.25, 0.45, 0.65]) b.sweep(m.metal, hoop(r, 0.33, 28), circle(0.009, 5), col(STEEL), { closed: true, smooth: true });
      for (let k = 0; k < 6; k++) b.beam(m.metal, pol((k * TAU) / 6, 0.06, 0.33), pol((k * TAU) / 6, 0.85, 0.33), 0.02, 0.02, col(STEEL));
    });
  }));
  for (const [y, c] of [[0.6, 0x5fa8d8], [1.15, 0xf08a48]] as const) {
    b.pipe(m.metal, [v3(-2.9, y, -7.02), v3(2.9, y, -7.02)], 0.12, col(c), { seg: 14 });
    for (const x of COOLERS) { flange(b, m, v3(x + 0.6, y, -7.02), v3(1, 0, 0), 0.19); b.pipe(m.metal, [v3(x, y, -7.02), v3(x, y, -7.5)], 0.1, col(c)); }
    b.pipe(m.metal, [v3(y > 1 ? 0.6 : -0.6, y, -7.02), v3(y > 1 ? 0.6 : -0.6, y, -5.7)], 0.12, col(c), { seg: 14 });
  }
}
function buildFans(m: Mats, far: boolean): THREE.Group {
  const g = new THREE.Group();
  g.name = 'luefter';
  for (const x of COOLERS) {
    const b = new Parts(far), n = 7;
    for (let k = 0; k < n; k++) b.within(frame(v3(0, 0, 0), (k * TAU) / n), () => b.sweep(m.metal, range(0.1, 0.76, b.seg(5, 2)).map((r) => { const w = 0.62 - r * 0.42; return { p: v3(0, 0, r), x: v3(Math.cos(w), Math.sin(w), 0), y: v3(-Math.sin(w), Math.cos(w), 0) }; }), box(0.27, 0.022, 0), col(PEARL)));
    b.lathe(m.metal, [[0.13, -0.06], [0.13, 0.06], [0.08, 0.1], [0, 0.11]], 16, col(BLUE));
    const f = b.build([]);
    f.position.set(x, 2.47, COOL_Z);
    f.scale.y = 0.9;
    g.add(f);
  }
  return g;
}

/** Kleiner Wartungsroboter und Bank auf dem Vorplatz. */
function buildForecourt(b: Parts, m: Mats) {
  b.within(frame(v3(4.7, 0.1, 4.75), -0.35), () => {
    b.block(m.panel, 0, 0.36, 0, 0.62, 0.3, 0.92, col(WHITE), 0.07); b.block(m.metal, 0, 0.2, 0, 0.5, 0.1, 0.8, col(DARK), 0.02);
    for (const x of [-1, 1]) for (const z of [-0.29, 0.29]) b.turned(m.metal, v3(x * 0.25, 0.14, z), v3(x, 0.14, z), [[0, 0], [0.13, 0], [0.14, 0.02], [0.14, 0.09], [0.13, 0.11], [0.05, 0.11], [0.05, 0.125], [0, 0.125]], 20, (_a, k) => col(k < 4 ? RUBBER : STEEL));
    b.block(m.glow, 0, 0.4, 0.462, 0.42, 0.04, 0.01, col(CYAN), 0);
    b.within(frame(v3(0, 0.36, -0.462), Math.PI), () => b.label(m.sign, 'hazard', 0.46, 0.09, 0.4));
    // Greifarm
    b.lathe(m.metal, [[0.13, 0.5], [0.13, 0.56], [0.09, 0.58], [0.09, 0.66], [0, 0.68]], 16, col(TITAN));
    b.beam(m.panel, v3(0, 0.62, 0), v3(0, 1.08, -0.2), 0.1, 0.1, col(YELLOW)); b.beam(m.panel, v3(0, 1.08, -0.2), v3(0, 1.0, 0.32), 0.08, 0.08, col(YELLOW));
    for (const [y, z] of [[0.62, 0], [1.08, -0.2], [1.0, 0.32]]) b.turned(m.metal, v3(-0.08, y, z), v3(1, y, z), [[0, 0], [0.065, 0], [0.065, 0.16], [0, 0.16]], 14, col(DARK));
    for (const s of [-1, 1]) b.pipe(m.metal, [v3(0, 1.0, 0.32), v3(s * 0.07, 0.94, 0.42), v3(s * 0.04, 0.82, 0.46)], 0.018, col(STEEL), { bend: 0.03, seg: 6 });
  });
  for (const a of [-40 * DEG]) b.within(frame(pol(a, 7.05, 0.09), a + Math.PI), () => {
    b.block(m.panel, 0, 0.44, 0, 1.7, 0.09, 0.46, col(WHITE), 0.03);
    for (let i = 0; i < (b.far ? 0 : 5); i++) b.block(m.concrete, 0, 0.5, -0.17 + i * 0.085, 1.6, 0.03, 0.07, shade(0xc89a68, i, 0.08), 0.008);
    for (const s of [-1, 1]) b.block(m.panel, s * 0.62, 0.21, 0, 0.12, 0.4, 0.4, col(PEARL), 0.02);
    b.block(m.glow, 0, 0.388, 0.18, 1.3, 0.015, 0.02, col(CYAN), 0);
  });
}

// ── Zusammenbau ─────────────────────────────────────

/** Eine Fassung des Reaktors; `luefter` enthält die drehenden Lüfterräder. */
export function fusionsreaktorModel(owner: object, far = false): THREE.Group {
  const m = materials(owner), noCast = [m.glow, m.glass, m.sign, m.screen], g = new THREE.Group();
  const ground = new Parts(far);
  buildGround(ground, m);
  const site = ground.build(noCast);

  const b = new Parts(far);
  b.within(frame(v3(0, 0, RZ)), () => {
    buildBase(b, m); buildStairs(b, m); buildPortal(b, m); buildTokamak(b, m); buildDome(b, m); buildFins(b, m);
  });
  buildCryo(b, m); buildInjector(b, m); buildPower(b, m); buildCoolers(b, m); buildForecourt(b, m);
  const plasma = buildPlasma(m, far);
  plasma.position.z = RZ;
  g.add(site, b.build(noCast), plasma, buildFans(m, far));
  return g;
}

/** Bewegt Plasma und Lüfterräder aller übergebenen Fassungen (`t` in Sekunden). */
export function animateFusionsreaktor(owner: object, models: THREE.Object3D[], t: number) {
  materials(owner).time.value = t % 1000;
  for (const g of models) g.getObjectByName('luefter')?.children.forEach((f, i) => { f.rotation.y = -t * (3.2 + i * 0.35); });
}

/** Fusionsreaktor fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. */
export function buildFusionsreaktor(kit: BauKit, _daylight: DaylightState, anims: Anim[]): THREE.Group {
  const model = new DetailModel(kit, 'fusionsreaktor', (far) => fusionsreaktorModel(kit, far), 75);
  live(model);
  const g = new THREE.Group();
  g.add(model);
  anims.push((t) => animateFusionsreaktor(kit, model.parts('luefter').map((f) => f.parent!), t));
  return g;
}
