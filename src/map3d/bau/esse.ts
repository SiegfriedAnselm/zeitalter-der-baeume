// Gemeinsame Teile der Schmieden (zuerst Schmiede, Kriegs-, Waffen-, Zeugschmiede und Werkstatt der Antike), gedacht auch für Rennofen,
// Stahlschmiede, Hammerwerk und Plattnerei: Eisen, das glüht und erkaltet, Funken, Dampfstöße, Amboss, gemauerter Schlot, Keilbalg,
// Schleifstein, Schwerter, Rundschilde und Werkzeug. Flüssiges Metall und Wasser: `fliessen.ts`, Feuer: `ofen.ts`.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { AntikBin, blockRing, BLUE, BRONZE, GOLD, IVORY, OAK, RED, type AntikMaterials, type P2 } from './antike';
import { softPuffs } from './effekte';
import { hash01 } from './kit';
import { frame, pick, pol, range, shade, TAU, v3, type V } from './teile';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Farben ──────────────────────────────────────────
export const IRON = 0xa9b2ba;
export const IRON_DARK = 0x6d757d;
export const STEEL = 0xd8e0e8;
export const LEATHER = 0xa8623a;
/** Bruchstein der Essen: wärmer und gröber als Marmor. */
export const HEARTH = [0xd2bd98, 0xc4ab84, 0xdfccaa, 0xb79c78, 0xcdb48e];
const SOOTY = new THREE.Color(0x4c423c);

// ── Glühendes Eisen ─────────────────────────────────

export interface Hot { mat: THREE.MeshStandardMaterial; /** 0 = kalt, 1 = weißgelb. */ set: (heat: number) => void }
const GLOW: Array<[number, number, number, number]> = [[0, 0, 0, 0], [0.25, 0.45, 0.03, 0], [0.58, 1.3, 0.24, 0.01], [1, 2.0, 0.92, 0.2]];
/** Metall mit einstellbarer Glut; die kalte Farbe steckt in den Vertex-Farben. Jedes Stück mit eigener Hitze braucht sein eigenes. */
export function hotMetal(): Hot {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.45, envMapIntensity: 0.95, side: THREE.DoubleSide });
  mat.emissive.setRGB(0, 0, 0);
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= 0.35 + vColor.rgb;'); };
  mat.customProgramCacheKey = () => 'esse-glut';
  return {
    mat,
    set: (k) => {
      const i = clamp(GLOW.findIndex((g) => g[0] >= k), 1, GLOW.length - 1), a = GLOW[i - 1], b = GLOW[i], f = clamp((k - a[0]) / (b[0] - a[0]), 0, 1);
      mat.emissive.setRGB(lerp(a[1], b[1], f), lerp(a[2], b[2], f), lerp(a[3], b[3], f));
      mat.color.setScalar(1 - 0.85 * smoothstep(k, 0, 0.4));
    },
  };
}
/** Einzelnes bewegtes Stück außerhalb der festen Modelle (Werkstück, Schwert, Kugel). */
export function piece(g: THREE.Object3D, build: (b: AntikBin) => void): THREE.Group {
  const b = new AntikBin();
  build(b);
  const o = b.build();
  o.traverse((q) => live(q));
  g.add(o);
  return o;
}

/** Seil oder Stange von einem Meter; `stretch` spannt sie zwischen zwei Punkte. */
export const cord = (g: THREE.Object3D, mat: THREE.Material, r: number, tint = 0xe8c890): THREE.Group => piece(g, (b) => b.tube(mat, [v3(0, 0, 0), v3(0, 1, 0)], [r], new THREE.Color(tint), 7));
export function stretch(o: THREE.Object3D, p: V, q: V) {
  const d = q.clone().sub(p), L = Math.max(1e-3, d.length());
  o.position.copy(p); o.quaternion.setFromUnitVectors(v3(0, 1, 0), d.divideScalar(L)); o.scale.set(1, L, 1);
}

// ── Funken und Dampf ────────────────────────────────

export interface SparkOptions {
  n: number; at: V; /** Hauptrichtung und Streuung (0 = Strahl, 1 = Halbkugel). */ dir: V; spread: number; speed: number; life: number; seed: number; size?: number;
  /** Alter des Funkens in Sekunden, negativ = nicht zu sehen; `h` ist sein fester Zufallswert. */
  age: (t: number, h: number) => number;
}
/** Funken, die wegspringen, fallen und verglühen (ein Zeichenaufruf). */
export function sparks(g: THREE.Object3D, anims: Anim[], o: SparkOptions) {
  const m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), o.n), q = new THREE.Object3D(), c = new THREE.Color(), d = o.dir.clone().normalize();
  m.frustumCulled = false; m.castShadow = false;
  live(m); g.add(m);
  const way = Array.from({ length: o.n }, (_, i) => v3(hash01(o.seed + i * 3) - 0.5, hash01(o.seed + i * 3 + 1) - 0.5, hash01(o.seed + i * 3 + 2) - 0.5).normalize().multiplyScalar(o.spread).add(d).normalize().multiplyScalar(o.speed * (0.45 + 0.75 * hash01(o.seed + i * 7))));
  const step = (t: number) => {
    for (let i = 0; i < o.n; i++) {
      const h = hash01(o.seed + i * 11), life = o.life * (0.45 + 0.55 * hash01(o.seed + i * 13)), a = o.age(t, h), k = a / life;
      if (a < 0 || k > 1) { q.scale.setScalar(0); q.updateMatrix(); m.setMatrixAt(i, q.matrix); m.setColorAt(i, c.setRGB(0, 0, 0)); continue; }
      const w = way[i], vy = w.y - 9.8 * a;
      q.position.set(o.at.x + w.x * a, Math.max(0.03, o.at.y + w.y * a - 4.9 * a * a), o.at.z + w.z * a);
      q.lookAt(q.position.x + w.x, q.position.y + vy, q.position.z + w.z);
      const s = (o.size ?? 0.023) * (1 - k * 0.6);
      q.scale.set(s, s, s * 3.6);
      q.updateMatrix(); m.setMatrixAt(i, q.matrix);
      m.setColorAt(i, c.setRGB(1, lerp(0.86, 0.3, k), lerp(0.5, 0.04, k)));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  };
  step(0);
  anims.push(step);
}
/** Dampf, der nach dem Abschrecken hochschießt; `age` = Sekunden seit dem Eintauchen (negativ = keiner). */
export function steam(g: THREE.Group, day: DaylightState, anims: Anim[], at: V, age: (t: number) => number, o: { n?: number; size?: number; height?: number; life?: number; during?: number } = {}) {
  const n = o.n ?? 30, puffs = softPuffs(g, at, n), tone = lerp(0.97, 0.42, day.nightGlow), life = o.life ?? 1.9;
  if (!puffs) return;
  const step = (t: number) => {
    const a = age(t);
    for (let i = 0; i < n; i++) {
      const h = hash01(i * 3 + 5), w = hash01(i * 5 + 9) * TAU, f = a < 0 ? -1 : (a - (i / n) * (o.during ?? 0.9)) / life;
      if (f < 0 || f > 1) { puffs.set(i, 0, 0, 0, tone, 0, 0.01); continue; }
      const up = 1 - Math.pow(1 - f, 2);
      puffs.set(i, Math.sin(w) * (0.1 + up * 0.45 * h), up * (o.height ?? 1.7) * (0.6 + 0.4 * h), Math.cos(w) * (0.1 + up * 0.35 * h), tone, 0.85 * smoothstep(f, 0, 0.1) * Math.pow(1 - f, 1.2), (0.5 + up * 1.3) * (o.size ?? 1));
    }
    puffs.done();
  };
  step(0);
  anims.push(step);
}

/** Pultdach im Bogen um den Ursprung, fällt nach innen; Tonziegel in Reihen. `y0` innen an der Traufe, `y1` außen am First. */
export function arcRoof(b: AntikBin, m: AntikMaterials, q: { r0: number; r1: number; y0: number; y1: number; a0: number; a1: number }, tones: number[], seed: number) {
  const rows = b.far ? 1 : 4, n = Math.round(((q.a1 - q.a0) * q.r1) / (b.far ? 0.9 : 0.36)), at = (a: number, k: number, up: number) => pol(a, lerp(q.r0, q.r1, k), lerp(q.y0, q.y1, k) + up);
  for (let i = 0; i < n; i++) {
    const p = lerp(q.a0, q.a1, i / n), s = lerp(q.a0, q.a1, (i + 1) / n);
    b.quad(m.clay, at(p, 0, -0.04), at(p, 1, -0.04), at(s, 1, -0.04), at(s, 0, -0.04), new THREE.Color(0x7a5a40));
    for (let r = 0; r < rows; r++) {
      const k0 = r / rows, k1 = (r + 1) / rows, id = seed + r * 37 + i * 5, up = 0.05 + hash01(id) * 0.014, c = pick(tones, id);
      b.quad(m.clay, at(s, k0, up), at(p, k0, up), at(p, k1, 0.01), at(s, k1, 0.01), c, 0.8, [hash01(id), 0], [1.04, 0.82]);
      b.quad(m.clay, at(s, k0, r ? 0 : -0.04), at(p, k0, r ? 0 : -0.04), at(p, k0, up), at(s, k0, up), c, 0.8, [0, 0], [0.55, 0.85]);
      if (!b.far) b.beam(m.clay, at(p, k0 - 0.01, 0.06), at(p, k1, 0.035), 0.11, 0.08, pick(tones, id + 3), { w1: 0.1, up: v3(0, 1, 0), bevel: 0.3, ends: r === 0 });
    }
  }
}

// ── Amboss, Schlot, Balg ────────────────────────────

/** Amboss mit Horn auf einem Eichenklotz mit Eisenringen; Bahn auf Höhe `h`, Horn nach +X. */
export function anvil(b: AntikBin, m: AntikMaterials, local: THREE.Matrix4, h: number, k = 1, seed = 1) {
  const c = shade(IRON_DARK, seed, 0.05), top = new THREE.Color(IRON), s = h - 0.36 * k;
  b.within(local, () => {
    b.lathe(m.wood, [[0.33 * k, 0], [0.3 * k, s * 0.5], [0.28 * k, s], [0.001, s + 0.004]], 18, (a, i) => shade(i > 1 ? 0xcf9f6c : 0x94683f, seed + Math.floor(a * 3), 0.08), 0.9);
    if (!b.far) for (const y of [0.22, 0.78]) b.lathe(m.bronze, [[0.33 * k, s * y - 0.035], [0.335 * k, s * y - 0.03], [0.33 * k, s * y + 0.03], [0.3 * k, s * y + 0.035]], 18, () => c);
    b.slab(m.bronze, -0.24 * k, 0.24 * k, s, s + 0.08 * k, -0.15 * k, 0.15 * k, c, { bev: 0.015 });
    b.slab(m.bronze, -0.13 * k, 0.13 * k, s + 0.07 * k, s + 0.22 * k, -0.09 * k, 0.09 * k, c, { bev: 0 });
    b.slab(m.bronze, -0.32 * k, 0.22 * k, s + 0.2 * k, h - 0.004, -0.13 * k, 0.13 * k, c, { bev: 0.01, under: true });
    b.quad(m.bronze, v3(-0.31 * k, h, 0.12 * k), v3(0.21 * k, h, 0.12 * k), v3(0.21 * k, h, -0.12 * k), v3(-0.31 * k, h, -0.12 * k), top);
    b.tube(m.bronze, [v3(0.2 * k, h - 0.085 * k, 0), v3(0.36 * k, h - 0.07 * k, 0), v3(0.52 * k, h - 0.03 * k, 0)], [0.1 * k, 0.07 * k, 0.012 * k], c, 10, 0.8);
  });
}

/** Schlot aus einzelnen Steinen, der sich nach oben verjüngt und oben verrußt; Rückgabe: Oberkante. `w0`/`w1` = halbe Breite unten und oben. */
export function stack(b: AntikBin, m: AntikMaterials, at: V, w0: number, w1: number, h: number, seed: number, o: { d0?: number; d1?: number; cap?: boolean; tones?: number[]; soot?: number } = {}): number {
  const n = Math.max(2, Math.round(h / (b.far ? 1.1 : 0.3))), tones = o.tones ?? HEARTH, d0 = o.d0 ?? w0, d1 = o.d1 ?? w1;
  b.within(frame(at), () => {
    for (let i = 0; i < n; i++) {
      const k = i / Math.max(1, n - 1), w = lerp(w0, w1, k), d = lerp(d0, d1, k), y = (i * h) / n;
      blockRing(b, m.marble, w, d, Math.min(0.26, Math.min(w, d) * 0.5), y, y + h / n + 0.002, 0.42, seed + i * 40, (s) => pick(tones, s).lerp(SOOTY, (o.soot ?? 0.5) * smoothstep(k, 0.55, 1)), 0.022);
    }
    if (o.cap === false) return;
    blockRing(b, m.marble, w1 + 0.12, d1 + 0.12, 0.3, h, h + 0.13, 0.5, seed + 900, (s) => pick(tones, s), 0.02);
    blockRing(b, m.marble, w1 + 0.03, d1 + 0.03, 0.2, h + 0.13, h + 0.3, 0.4, seed + 950, (s) => pick(tones, s).lerp(SOOTY, 0.45), 0.02);
    b.quad(m.marble, v3(-w1 * 0.8, h + 0.12, d1 * 0.8), v3(w1 * 0.8, h + 0.12, d1 * 0.8), v3(w1 * 0.8, h + 0.12, -d1 * 0.8), v3(-w1 * 0.8, h + 0.12, -d1 * 0.8), new THREE.Color(0x14100e));
  });
  return at.y + h + 0.3;
}

/** Oberer Teil eines Keilbalgs: Angel im Ursprung, läuft `L` nach +Z; Höhe am Ende 1, bewegt wird `scale.y`. */
export function wedgeBellows(b: AntikBin, m: AntikMaterials, L: number, W: number, seed: number) {
  const folds = b.far ? 2 : 10, w = W / 2, hide = (k: number) => shade(LEATHER, seed + k, 0.05).multiplyScalar(k % 2 ? 0.72 : 1.08);
  for (const s of [-1, 1]) b.grid(m.clay, range(0, L, b.far ? 1 : 6), range(0, 1, folds), (z, k) => ({ p: v3(s * (w - 0.02 - (Math.round(k * folds) % 2) * 0.05), k * (z / L), z), uv: [z, k], c: hide(Math.round(k * folds)) }), { flip: s > 0 });
  b.grid(m.clay, [-w + 0.02, w - 0.02], range(0, 1, folds), (x, k) => ({ p: v3(x, k, L - 0.01 - (Math.round(k * folds) % 2) * 0.05), uv: [x, k], c: hide(Math.round(k * folds)) }));
  const T = 0.09, P = (x: number, z: number, y: number) => v3(x, z / L + y, z), c = shade(OAK, seed, 0.05);
  b.quad(m.wood, P(-w, L, T), P(w, L, T), P(w, 0, T), P(-w, 0, T), c, 0.9);
  b.quad(m.wood, P(-w, L, 0), P(w, L, 0), P(w, L, T), P(-w, L, T), c, 0.9);
  for (const s of [-1, 1]) { const q = [P(s * w, 0, 0), P(s * w, L, 0), P(s * w, L, T), P(s * w, 0, T)]; b.quad(m.wood, ...(s < 0 ? q : [q[1], q[0], q[3], q[2]]) as [V, V, V, V], c, 0.9); }
}

/** Schleifstein, Achse X, Mitte im Ursprung. */
export function grindstone(b: AntikBin, m: AntikMaterials, R: number, w: number, seed: number) {
  b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => {
    b.lathe(m.marble, [[0.001, -w / 2], [R * 0.95, -w / 2], [R, -w * 0.4], [R, w * 0.4], [R * 0.95, w / 2], [0.001, w / 2]], 36, (a, k) => shade(0xc9b79a, seed + Math.floor(a * 4) + k, 0.05));
    b.lathe(m.bronze, [[0.001, -w / 2 - 0.05], [R * 0.2, -w / 2 - 0.05], [R * 0.2, w / 2 + 0.05], [0.001, w / 2 + 0.05]], 12, () => new THREE.Color(IRON_DARK));
  });
  if (!b.far) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.within(frame(v3((s * w) / 2, 0, 0), 0, (k * Math.PI) / 2), () => b.block(m.bronze, s * 0.012, R * 0.36, 0, 0.022, R * 0.5, 0.05, new THREE.Color(IRON), 'y', 0.1));
}

// ── Waffen ──────────────────────────────────────────

/** Klinge entlang -Y (Spitze unten) mit Mittelgrat; Breite `w(k)`, k = 0 am Heft. */
export function blade(b: AntikBin, mat: THREE.Material, L: number, w: (k: number) => number, th: number, tint: THREE.Color) {
  const ks = b.far ? [0, 0.7, 1] : range(0, 1, 12), edge = tint.clone().multiplyScalar(1.12);
  for (const f of [1, -1]) for (const s of [-1, 1]) for (let i = 0; i < ks.length - 1; i++) {
    const [p, q] = [ks[i], ks[i + 1]], a = v3(s * w(p), -p * L, 0), c = v3(0, -p * L, f * th * (1 - p * 0.7)), d = v3(0, -q * L, f * th * (1 - q * 0.7)), e = v3(s * w(q), -q * L, 0);
    if (s * f > 0) b.quad(mat, d, e, a, c, edge); else b.quad(mat, e, d, c, a, edge);
  }
}
/** Blattförmige Klinge der Antike (Xiphos). */
export const xiphos = (W: number) => (k: number) => W * (k > 0.97 ? 0 : (0.78 + 0.34 * Math.exp(-Math.pow((k - 0.62) / 0.2, 2))) * Math.pow(1 - Math.max(0, (k - 0.7) / 0.3), 0.8));
/** Heft: Parierstange, gewickelter Griff, Knauf; steht auf dem Ursprung nach oben. */
export function hilt(b: AntikBin, m: AntikMaterials, k: number, grip: number) {
  b.beam(m.gold, v3(-0.1 * k, 0.012, 0), v3(0.1 * k, 0.012, 0), 0.05 * k, 0.035 * k, new THREE.Color(GOLD), { bevel: 0.25 });
  b.tube(m.clay, b.far ? [v3(0, 0.02, 0), v3(0, 0.15 * k, 0)] : range(0, 8, 8).map((i) => v3(0, 0.025 + (i / 8) * 0.12 * k, 0)), b.far ? [0.035 * k] : range(0, 8, 8).map((i) => (i % 2 ? 0.018 : 0.023) * k), new THREE.Color(grip), 8);
  b.blob(m.gold, v3(0, 0.17 * k, 0), 0.034 * k, 0.03 * k, 0.03 * k, new THREE.Color(GOLD), 1, 1, 0, 9, 6);
}
/** Ganzes Schwert, Spitze unten, Heft ab dem Ursprung nach oben; `L` = Länge der Klinge. */
export function sword(b: AntikBin, m: AntikMaterials, local: THREE.Matrix4, L: number, grip: number, seed: number) {
  b.within(local, () => { blade(b, m.bronze, L, xiphos(L * 0.052 + 0.012), 0.014, shade(STEEL, seed, 0.05)); hilt(b, m, 0.7 + L * 0.35, grip); });
}

/** Umrisse der Schildzeichen (Einheit = Schildradius). */
export type Emblem = 'star' | 'lambda' | 'tree' | 'bolt' | 'ring';
const EMBLEMS: Record<Emblem, P2[][]> = {
  star: [range(0, TAU, 16).slice(1).map((a, i): P2 => { const r = i % 2 ? 0.62 : 0.26; return [Math.sin(a) * r, Math.cos(a) * r]; })],
  lambda: [[[-0.5, -0.5], [-0.1, 0.58], [0.12, 0.58], [0.52, -0.5], [0.28, -0.5], [0.01, 0.26], [-0.26, -0.5]]],
  tree: [[[-0.07, -0.6], [0.07, -0.6], [0.06, -0.1], [0.42, -0.12], [0.5, 0.14], [0.32, 0.3], [0.3, 0.5], [0, 0.66], [-0.3, 0.5], [-0.32, 0.3], [-0.5, 0.14], [-0.42, -0.12], [-0.06, -0.1]]],
  bolt: [[[-0.1, 0.62], [0.26, 0.62], [0.06, 0.14], [0.32, 0.14], [-0.2, -0.64], [-0.04, -0.06], [-0.32, -0.06]]],
  ring: [range(0, TAU, 14).slice(1).map((a): P2 => [Math.sin(a) * 0.4, Math.cos(a) * 0.4])],
};
/** Höhe der Schildwölbung am Radius `r` (Einheit = Schildradius). */
export const domeAt = (r: number) => (r > 0.84 ? 0.06 : 0.06 + 0.3 * Math.sqrt(Math.max(0, 1 - Math.pow(r / 0.84, 2.2))));
/** Schildzeichen auf der Wölbung, Blick nach +Z. */
export function emblem(b: AntikBin, mat: THREE.Material, R: number, kind: Emblem, tint: THREE.Color) {
  if (b.far) { b.quad(mat, v3(-0.35 * R, -0.35 * R, 0.385 * R), v3(0.35 * R, -0.35 * R, 0.385 * R), v3(0.35 * R, 0.35 * R, 0.385 * R), v3(-0.35 * R, 0.35 * R, 0.385 * R), tint); return; }
  const at = (p: THREE.Vector2) => v3(p.x * R, p.y * R, (domeAt(p.length()) + 0.018) * R);
  const split = (q: THREE.Vector2[], n: number): void => {
    if (n) { const m = [0, 1, 2].map((i) => q[i].clone().add(q[(i + 1) % 3]).multiplyScalar(0.5)); for (const s of [[q[0], m[0], m[2]], [m[0], q[1], m[1]], [m[2], m[1], q[2]], m]) split(s, n - 1); return; }
    b.tri(mat, at(q[0]), at(q[1]), at(q[2]), tint);
  };
  for (const poly of EMBLEMS[kind]) { const s = poly.map(([x, y]) => new THREE.Vector2(x, y)); if (THREE.ShapeUtils.isClockWise(s)) s.reverse(); for (const t of THREE.ShapeUtils.triangulateShape(s, [])) split(t.map((i) => s[i]), 2); }
}
/** Rundschild (Aspis), Blick nach +Z, Mitte im Ursprung. */
export function aspis(b: AntikBin, m: AntikMaterials, local: THREE.Matrix4, R: number, face: number, kind: Emblem, sign: number, seed: number) {
  const c = shade(face, seed, 0.05), rim = new THREE.Color(0xe0a758);
  b.within(local, () => {
    b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.bronze, [[R, 0], [R, 0.05 * R], ...(b.far ? [0.84, 0.5, 0.001] : [0.92, 0.84, 0.83, 0.78, 0.68, 0.52, 0.32, 0.12, 0.001]).map((r): P2 => [r * R, domeAt(r) * R])], b.far ? 24 : 36, (_a, k) => (k < (b.far ? 3 : 4) ? rim : c)));
    b.within(frame(v3(0, 0, 0), Math.PI, Math.PI / 2), () => b.lathe(m.wood, [[R * 0.98, 0], [0.001, 0.0]], 18, () => new THREE.Color(0x8a5c38)));
    emblem(b, m.bronze, R, kind, new THREE.Color(sign));
  });
}

// ── Werkzeug ────────────────────────────────────────

export type Tool = 'hammer' | 'tongs' | 'pick' | 'sickle' | 'saw' | 'axe';
/** Werkzeug, hängt am Ursprung nach unten, Blick nach +Z, Länge etwa `L`; `metal` = Farbe von Klinge und Kopf. */
export function tool(b: AntikBin, m: AntikMaterials, local: THREE.Matrix4, kind: Tool, L: number, seed: number, metal = IRON) {
  const iron = shade(metal, seed, 0.06), dark = new THREE.Color(IRON_DARK), wood = shade(0xc08a56, seed + 1, 0.08), r = Math.max(0.016, L * 0.026), shaft = (y0: number, y1: number) => b.tube(m.wood, [v3(0, y0, 0), v3(0, (y0 + y1) / 2, 0), v3(0, y1, 0)], [r, r * 0.85, r * 1.05], wood, 7);
  b.within(local, () => {
    if (b.far) b.block(m.wood, 0, -L / 2, 0, Math.max(0.05, r * 2), L, 0.04, kind === 'saw' ? iron : wood);
    else if (kind !== 'tongs' && kind !== 'saw') shaft(-L, 0);
    if (kind === 'hammer') b.block(m.bronze, 0, -L * 0.1, 0, L * 0.4, L * 0.17, L * 0.17, iron, 'x', 0.18);
    if (kind === 'axe') { b.within(frame(v3(0, -L * 0.13, 0)), () => { const q: V[] = [v3(-L * 0.05, L * 0.05, 0.02), v3(-L * 0.05, -L * 0.05, 0.02), v3(L * 0.24, -L * 0.15, 0.004), v3(L * 0.28, 0, 0.004), v3(L * 0.24, L * 0.15, 0.004)]; for (const f of [1, -1]) for (let i = 1; i < 4; i++) { const t = [q[0], q[i], q[i + 1]].map((p) => v3(p.x, p.y, p.z * f)); b.tri(m.bronze, t[0], t[f > 0 ? 1 : 2], t[f > 0 ? 2 : 1], iron); } }); }
    if (kind === 'pick') b.tube(m.bronze, range(-1, 1, b.far ? 2 : 10).map((k) => v3(k * L * 0.36, -L * 0.05 - k * k * L * 0.13, 0)), (b.far ? [0, 1, 0] : range(-1, 1, 10).map((k) => 1 - Math.abs(k))).map((k) => 0.008 + k * L * 0.036), iron, 7);
    if (kind === 'sickle') b.tube(m.bronze, range(0, 1, b.far ? 3 : 14).map((k) => { const a = -0.4 + k * 3.4; return v3(L * 0.27 * Math.sin(a), -L * 0.27 + L * 0.27 * Math.cos(a), 0); }), range(0, 1, b.far ? 3 : 14).map((k) => L * 0.045 * (1 - k * 0.85)), iron, 6, 0.4);
    if (kind === 'tongs' && !b.far) for (const s of [-1, 1]) b.tube(m.bronze, [v3(s * L * 0.1, -L, 0), v3(s * L * 0.045, -L * 0.6, 0), v3(0, -L * 0.3, s * 0.008), v3(-s * L * 0.09, -L * 0.16, 0), v3(-s * L * 0.02, 0, 0)], [r * 0.6, r * 0.65, r * 0.9, r * 0.8, r * 0.7], s > 0 ? dark : iron, 7);
    if (kind === 'saw' && !b.far) {
      b.slab(m.bronze, -L * 0.075, L * 0.055, -L * 0.8, 0, -0.006, 0.006, iron, { bev: 0 });
      const n = Math.round(L / 0.045); for (let i = 0; i < n; i++) { const y = -(i / n) * L * 0.8, e = (L * 0.8) / n; for (const f of [1, -1]) { const p = v3(L * 0.055, y - e, f * 0.006), q = v3(L * 0.055, y, f * 0.006), t = v3(L * 0.105, y - e, 0); if (f > 0) b.tri(m.bronze, p, t, q, iron); else b.tri(m.bronze, t, p, q, iron); } }
      b.tube(m.wood, [v3(-L * 0.01, -L * 0.8, 0), v3(L * 0.01, -L, 0)], [r * 1.1, r * 1.4], wood, 8);
    }
  });
}
/** Kohlebett: dunkle Stücke auf dem Rechteck; das Feuer dazu setzt der Aufrufer. */
export function coalBed(b: AntikBin, m: AntikMaterials, at: V, w: number, d: number, seed: number) {
  b.quad(m.marble, v3(at.x - w / 2, at.y, at.z + d / 2), v3(at.x + w / 2, at.y, at.z + d / 2), v3(at.x + w / 2, at.y, at.z - d / 2), v3(at.x - w / 2, at.y, at.z - d / 2), new THREE.Color(0x2c2422));
  if (!b.far) for (let i = 0; i < 26; i++) b.blob(m.marble, v3(at.x + (hash01(seed + i) - 0.5) * w * 0.9, at.y + 0.03 + hash01(seed + i + 50) * 0.04, at.z + (hash01(seed + i + 90) - 0.5) * d * 0.9), 0.06, 0.045, 0.055, shade(0x3c3634, i, 0.3), i, 0.6, 0.15, 6, 4);
}
/** Glühende Kohlen auf dem Rechteck, pulsieren leicht (Effekt, liegt über `coalBed`). */
export function embers(g: THREE.Object3D, anims: Anim[], at: V, w: number, d: number, seed: number) {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true }), b = new AntikBin(), n = Math.round(70 * Math.min(3, w * d * 1.6));
  b.quad(mat, v3(at.x - w / 2, at.y, at.z + d / 2), v3(at.x + w / 2, at.y, at.z + d / 2), v3(at.x + w / 2, at.y, at.z - d / 2), v3(at.x - w / 2, at.y, at.z - d / 2), new THREE.Color(0xa83208));
  for (let i = 0; i < n; i++) {
    const x = hash01(seed + i * 3) - 0.5, z = hash01(seed + i * 3 + 1) - 0.5, k = clamp(1.15 - Math.hypot(x, z) * 1.7 + (hash01(seed + i * 3 + 2) - 0.5) * 0.7, 0, 1);
    b.blob(mat, v3(at.x + x * w * 0.96, at.y + 0.02 + k * 0.05, at.z + z * d * 0.96), 0.05, 0.035, 0.045, new THREE.Color(0x4a140a).lerp(new THREE.Color(k > 0.6 ? 0xffb648 : 0xf0601a), k), i, 0.7, 0.2, 6, 3);
  }
  const o = b.build([mat]);
  o.traverse((q) => { live(q); q.receiveShadow = false; });
  g.add(o);
  anims.push((t) => mat.color.setScalar(0.92 + 0.1 * Math.sin(t * 5.3 + seed) + 0.06 * Math.sin(t * 13.1)));
}
export { BLUE, BRONZE, IVORY, RED };

// ── Viele gleiche bewegte Teile ─────────────────────

/** `n` gleiche Stücke (Eimer, Münzen, Barren) mit einem Zeichenaufruf je Material; `put` setzt Lage und Größe eines Stücks, `done` schließt das Bild ab. */
export interface Swarm { put: (i: number, at: V, q?: THREE.Quaternion | THREE.Euler, scale?: number | V) => void; hide: (i: number) => void; /** Farbton je Stück, mal der eigenen Farbe. */ tint: (i: number, c: THREE.Color) => void; done: () => void }
export function swarm(g: THREE.Object3D, n: number, build: (b: AntikBin) => void): Swarm {
  const b = new AntikBin();
  build(b);
  return swarmOf(g, n, b.build());
}
/** Dasselbe aus einem fertigen Modell (Teile ohne eigene Drehung). */
export function swarmOf(g: THREE.Object3D, n: number, model: THREE.Object3D): Swarm {
  const all: THREE.InstancedMesh[] = [], o = new THREE.Object3D();
  model.traverse((c) => { const q = c as THREE.Mesh; if (q.isMesh) all.push(new THREE.InstancedMesh(q.geometry, q.material, n)); });
  for (const m of all) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; live(m); g.add(m); }
  const set = (i: number) => { o.updateMatrix(); for (const m of all) m.setMatrixAt(i, o.matrix); };
  const hide = (i: number) => { o.position.set(0, -50, 0); o.scale.setScalar(0.0001); set(i); };
  for (let i = 0; i < n; i++) hide(i);
  return {
    put: (i, at, q, scale = 1) => { o.position.copy(at); if (q instanceof THREE.Quaternion) o.quaternion.copy(q); else if (q) o.rotation.copy(q); else o.rotation.set(0, 0, 0); if (typeof scale === 'number') o.scale.setScalar(scale); else o.scale.copy(scale); set(i); },
    hide, tint: (i, c) => { for (const m of all) m.setColorAt(i, c); },
    done: () => { for (const m of all) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } },
  };
}
