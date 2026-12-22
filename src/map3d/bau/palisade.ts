// Palisadenwall der Urzeit mit Toren: dieselben hellen Stämme, Seile und Ockerbänder wie beim Holzturm (`holzturm.ts`).
// - Der Wall besteht aus rund 6 m langen Stücken in drei Fassungen, die sich um die Stadt wiederholen (`WallRing`):
//   von weitem wenige Flächen und wenige Zeichenaufrufe für den ganzen Ring, nahe der Kamera jeder Pfahl und jedes Seil
// - Jedes Tor ist ein eigenes Modell mit einem Stück Wall links und rechts, dort stehen die Türme
// - Baustoff „Erdwall“ (Jungsteinzeit): dieselbe Palisade, unten mit Erde angeschüttet
// Alles in Metern; lokal läuft X am Wall entlang, +Z zeigt nach außen (Feindseite), Y = 0 ist der Boden.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { hash01, type BauKit } from './kit';
import { banner, flicker, PAINT_WHITE, shield, torch, torchFlames } from './krieger';
import { pole, ropeCoil, torchGlow } from './lager';
import { frame, range, shade, soft, tuft, v3, type V } from './teile';
import { antlers, bark, FRESH, hide, OCHRE, peeled, ROPE, skull, spear, UrzeitBuilder, urzeitMaterials } from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
/** Höhe der Pfähle samt Spitze. */
export const PALISADE_H = 2.95;
/** Halbe Breite des Tormodells: Durchfahrt, Torpfosten und das Wallstück, in dem der Turm steht. */
export const GATE_SPAN = 7;
const OPEN = 2.35; // halbe lichte Weite
const POST_X = 2.62;
const PITCH = 0.3;
const RAILS = [0.95, 2.02];
const BANK_H = 0.72;

/** Lage auf dem Mauerkreis: `s` Meter am Wall entlang, `z` nach außen. */
type Arc = (s: number, y: number, z: number) => V;
const arcOf = (r: number): Arc => (s, y, z) => { const a = s / r; return v3(Math.sin(a) * (r + z), y, Math.cos(a) * (r + z) - r); };
/** Querschnitt des Erdwalls. */
const bankY = (z: number) => BANK_H * smoothstep(1 - Math.abs(z - 0.15) / (z > 0.15 ? 1.75 : 1.35), 0, 0.85);

// ── Wallstück ───────────────────────────────────────

/** Pfahlreihe von `s0` bis `s1` mit Querhölzern innen, geflochtenen Seilen und Erde am Fuß. `top` begrenzt die Höhe an einzelnen Stellen. */
function fence(t: UrzeitBuilder, at: Arc, s0: number, s1: number, seed: number, earth: boolean, top?: (s: number) => number) {
  const { m, hi } = t, L = s1 - s0, n = Math.round(L / PITCH), N = hi ? n : Math.round(n / 2), step = L / N;
  const ochre = new THREE.Color(OCHRE), white = new THREE.Color(PAINT_WHITE);
  for (let i = 0; i < N; i++) {
    const s = s0 + (i + 0.5) * step, q = seed + i * 7, plain = hash01(q + 1) > 0.4, H = Math.min(top?.(s) ?? 9, PALISADE_H - (hi ? hash01(q) * 0.26 : 0.1 + (i % 2) * 0.08)), r = hi ? 0.138 + hash01(q + 2) * 0.026 : step * 0.53;
    const p = at(s, -0.04, 0), e = at(s + (hi ? (hash01(q + 3) - 0.5) * 0.06 : 0), H, hi ? (hash01(q + 4) - 0.5) * 0.05 : 0), band = i % (hi ? 6 : 3) === 2, pt = 0.44, y1 = H + 0.04 - pt - 0.1;
    t.log(p, e, r, r * 0.9, {
      mat: plain ? m.wood : m.bark, tint: plain ? peeled(q) : bark(q), seed: q, seg: 9, rings: 5, bend: 0.02, point: pt, ground: true, knots: hash01(q + 5) > 0.55 ? 1 : 0,
      stops: hi && band ? [y1 - 0.495, y1 - 0.485, y1 - 0.36, y1 - 0.35, y1 - 0.13, y1 - 0.12] : [], paint: hi && band ? (y) => (y > y1 - 0.125 ? null : y > y1 - 0.355 ? ochre : y > y1 - 0.49 && y > 1 ? white : null) : undefined,
    });
  }
  // Querhölzer auf der Stadtseite, stückweise und an den Stößen gebunden
  const parts = Math.max(1, Math.round(L / 3.1));
  for (const [k, y] of RAILS.entries()) for (let i = 0; i < parts; i++) {
    const a = at(s0 + (i / parts) * L, y, -0.21), c = at(s0 + ((i + 1) / parts) * L, y, -0.21), d = c.clone().sub(a).normalize(), q = seed + 300 + i * 5 + k;
    t.log(a.clone().addScaledVector(d, -0.12), c.clone().addScaledVector(d, 0.12), 0.066, 0.06, { mat: (i + k) % 3 ? m.wood : m.bark, tint: (i + k) % 3 ? peeled(q) : bark(q), seed: q, seg: 9, rings: 5, bend: 0.02, knots: 1 });
    for (const u of [0.02, 0.35, 0.68]) t.square(a.clone().lerp(c, u).add(v3(0, 0, 0.065)), v3(0, 1, 0), 0.14, d, 0.064, v3(0, 0, -1), q + u * 9, 3, 0.021);
  }
  if (hi) for (const y of [RAILS[0] + 0.17, RAILS[1] + 0.17]) for (const ph of [0, Math.PI]) {
    // Zwei gegenläufig um die Pfähle geflochtene Seile wie an der Brustwehr des Turms
    const k = N * 3;
    t.tube(m.rope, range(0, k, k).map((q) => at(s0 + (q / k) * L, y + (ph ? 0.026 : -0.026), Math.sin((q / 3) * Math.PI + ph) * 0.168)), 0.026, v3(0, 1, 0), shade(ROPE, seed + y + ph, 0.1), { sides: 4, vScale: 6 });
  }
  foot(t, at, s0, s1, seed, earth);
}

/** Boden am Wall: abgetretene Erde, Steine und Gras; beim Erdwall die Anschüttung. */
function foot(t: UrzeitBuilder, at: Arc, s0: number, s1: number, seed: number, earth: boolean) {
  const { b, m, hi } = t, L = s1 - s0, wob = (s: number) => Math.sin(((s - s0) / L) * Math.PI * 2 + seed) * Math.sin(((s - s0) / L) * Math.PI);
  const ss = range(s0, s1, hi ? Math.round(L * 3) : 3), soil = [new THREE.Color(0xbf9c6c), new THREE.Color(0xa3835a)];
  if (earth) {
    // Fuß der Böschung läuft weich ins Gras aus
    b.grid(m.soil, ss, [-2.3, -1.35, -0.8, 1.4, 2.1, 3.1], (s, z) => ({ p: at(s, 0.014, z), uv: [s * 0.7, z * 0.7], c: soil[0], a: 0.85 * (1 - smoothstep(Math.abs(z - 0.35) + wob(s) * 0.12, 1.35, 2.6)) }), { flip: true });
    const zs = hi ? range(-1.2, 1.9, 15) : [-1.2, -0.45, 0.6, 1.9];
    b.grid(m.parts.mound, ss, zs, (s, z) => {
      // Rauschen läuft zu den Enden aus, damit die Stücke aneinander passen
      const e = smoothstep(Math.min(s - s0, s1 - s), 0, 0.7), y = bankY(z), n = soft(s * 2.1 + 40 + seed, z * 2.1 + 40, 401) - 0.5;
      const edge = Math.abs(z - 0.35) / 1.55;
      return { p: at(s, y - 0.03 + n * 0.14 * e * (y > 0.02 ? 1 : 0), z), uv: [s * 0.7, z * 0.7], c: soil[0].clone().lerp(soil[1], 0.5 + n * e).lerp(new THREE.Color(0x86a04a), smoothstep(edge + n * 0.5 * e, 0.45, 1) * 0.75) };
    }, { flip: true });
  } else {
    const zs = hi ? range(-1.15, 1.15, 12) : [-1.1, -0.35, 0.35, 1.1];
    b.grid(m.soil, ss, zs, (s, z) => ({ p: at(s, 0.014, z), uv: [s * 0.7, z * 0.7], c: soil[0].clone().lerp(soil[1], Math.exp(-Math.pow(z / 0.35, 2))), a: 0.92 * (1 - smoothstep(Math.abs(z) + wob(s) * 0.14, 0.25, 1.05)) }), { flip: true });
  }
  const lift = (z: number) => (earth ? bankY(z) : 0);
  for (let i = 0; i < L * (hi ? 2.1 : 0.5); i++) {
    const s = seed + 500 + i * 5, side = hash01(s) > 0.35 ? 1 : -1, z = side * (0.24 + hash01(s + 1) * 0.16), k = 0.09 + Math.pow(hash01(s + 2), 2) * 0.13;
    t.pebble(at(lerp(s0 + 0.2, s1 - 0.2, hash01(s + 3)), lift(z) + k * 0.35, z + side * k * 0.4), k * 1.25, k * 0.85, k, s);
  }
  for (let i = 0; i < L * (hi ? 3.4 : 0.8); i++) {
    const s = seed + 800 + i * 5, side = i % 2 ? 1 : -1, z = side * (0.4 + hash01(s) * (earth ? 1.2 : 0.6)), p = at(lerp(s0 + 0.1, s1 - 0.1, hash01(s + 1)), 0, z), f = hash01(s + 2);
    b.within(frame(v3(0, lift(z) - 0.02, 0)), () => tuft(b, m.parts, p.x, p.z, 0.16 + hash01(s + 3) * 0.2, s, f > 0.93 ? 0xe0503a : f > 0.84 ? 0xfaf4e4 : f > 0.78 ? 0x8a8ce8 : undefined));
  }
}

/** Schräge Stütze auf der Stadtseite, unten gegen einen Pflock gestemmt. */
function strut(t: UrzeitBuilder, at: Arc, s: number, seed: number, earth: boolean) {
  const { m } = t, z = -1.42, y0 = earth ? 0.02 : 0, p = at(s, y0, z), q = at(s, RAILS[1] - 0.05, -0.32);
  t.log(p, q.clone().addScaledVector(q.clone().sub(p).normalize(), 0.16), 0.078, 0.066, { tint: bark(seed), seed, seg: 10, rings: 6, knots: 2, bend: 0.03 });
  t.coil(q, q.clone().sub(p), 0.074, 5, 0.02, seed);
  t.log(at(s + 0.03, -0.05, z - 0.1), at(s + 0.03, 0.34, z - 0.16), 0.05, 0.045, { mat: m.wood, tint: peeled(seed + 2), seed: seed + 2, seg: 8 });
}

/** Ein Wallstück der Länge `L`; `variant` 0 schlicht, 1 mit Schilden und Speeren, 2 mit Fell und Vorrat an Pfählen. */
export function wallPiece(kit: BauKit, far: boolean, r: number, L: number, variant: number, earth: boolean): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far), at = arcOf(r), seed = 41000 + variant * 1500, { b, hi } = t;
  fence(t, at, -L / 2, L / 2, seed, earth);
  for (const k of [-0.25, 0.25]) strut(t, at, k * L, seed + 900 + k * 8, earth);
  const y0 = earth ? 0.35 : 0;
  if (variant === 1) {
    for (const [i, s] of [-1.05, 0, 1.05].entries()) b.within(frame(at(s, 1.72 + (i % 2) * 0.12 + y0 * 0.6, 0.24), s / r), () => shield(t, i % 2 ? 0.42 : 0.35, i, seed + 940 + i * 9));
    for (let i = 0; i < (hi ? 4 : 2); i++) spear(t, at(-0.55 + i * 0.36, bankY(-0.9) * +earth, -0.95), at(-0.5 + i * 0.33, 2.32, -0.33), seed + 980 + i * 5, i % 2 === 0);
  }
  if (variant === 2) {
    b.within(frame(at(0.1, 1.62 + y0 * 0.6, 0.2)), () => hide(t, 0.82, 0.76, [0xc78552, 0xf5e3c4, 0x8f5732], seed + 940, { hairs: 1800 }));
    // Angespitzte Ersatzpfähle liegen bereit
    for (let i = 0; i < 6; i++) { const row = i > 3 ? 1 : i > 5 ? 2 : 0, k = row ? i - 4 + 0.5 : i; t.log(at(-1.25 + hash01(i) * 0.15, 0.12 + row * 0.21, -1.0 - k * 0.25), at(1.2 + hash01(i + 4) * 0.2, 0.12 + row * 0.21, -1.0 - k * 0.25), 0.12, 0.105, { mat: i % 2 ? m.wood : m.bark, tint: i % 2 ? peeled(seed + i) : bark(seed + i), seed: seed + i, seg: 9, rings: 4, point: 0.36 }); }
  }
  return t.b.build([m.soil]);
}

// ── Tor ─────────────────────────────────────────────

const TORCHES = [v3(-3.05, 0, -1.7), v3(3.05, 0, -1.7), v3(-3.3, 0, 1.75), v3(3.3, 0, 1.75)];
const DECK_Y = 3.5;
export interface GateOptions { earth: boolean; bell: boolean; repair: boolean }

/** Tor: zwei mächtige Pfostenpaare mit Wehrgang darüber, offene Flügel, Schädel mit Geweih über der Durchfahrt. */
export function gateModel(kit: BauKit, far: boolean, r: number, o: GateOptions): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far), { b, hi } = t, at = arcOf(r), ochre = new THREE.Color(OCHRE), white = new THREE.Color(PAINT_WHITE);
  // Wallstücke daneben; im Turm niedriger, damit der Steigbaum Platz hat
  for (const s of [-1, 1]) {
    const lo = s > 0 ? POST_X + 0.3 : -GATE_SPAN, up = s > 0 ? GATE_SPAN : -POST_X - 0.3;
    fence(t, at, lo, up, 46000 + s * 400, o.earth, (x) => (Math.abs(Math.abs(x) - 5) < 0.4 ? 2.5 : 9));
  }
  // Durchfahrt: festgetretene Erde
  b.grid(m.soil, range(-3.3, 3.3, hi ? 18 : 4), range(-2.6, 2.6, hi ? 14 : 4), (x, z) => ({
    p: at(x, 0.018, z), uv: [x * 0.7, z * 0.7], c: new THREE.Color(0xc4a172).multiplyScalar(0.92 + 0.16 * soft(x * 2 + 20, z * 2 + 20, 402)), a: (1 - smoothstep(Math.abs(x), 1.9, 3.2)) * (1 - smoothstep(Math.abs(z), 1.0, 2.5)),
  }), { flip: true });

  const POST_Z = [0.72, -0.72], H = DECK_Y + 1.28;
  for (const s of [-1, 1]) for (const [j, z] of POST_Z.entries()) {
    const seed = 47000 + s * 20 + j * 7, front = j === 0, h = front ? H + 0.35 : H;
    t.log(v3(s * POST_X, -0.05, z), v3(s * (POST_X - 0.04), h, z), 0.27, 0.215, {
      mat: front ? m.wood : m.bark, tint: front ? peeled(seed) : bark(seed), seed, seg: 18, rings: 16, bend: 0.02, ground: true, knots: 3, point: 0.5,
      stops: hi ? [1.0, 1.01, 1.16, 1.17, 1.72, 1.73, 1.88, 1.89] : [1.0, 1.01, 1.88, 1.89],
      paint: front ? (y) => ((y > 1.005 && y < 1.165) || (y > 1.725 && y < 1.885) ? ochre : y > 1.165 && y < 1.725 ? white : null) : undefined,
    });
    for (let i = 0; i < (hi ? 10 : 3); i++) { const a = (i / (hi ? 10 : 3)) * Math.PI * 2, k = 0.15 + hash01(seed + i) * 0.06; t.pebble(v3(s * POST_X + Math.sin(a) * 0.38, 0.07, z + Math.cos(a) * 0.38), k * 1.2, k * 0.8, k, seed + i); }
  }
  // Doppelter Sturz vorn und hinten, Riegel zur Tiefe, Kopfbänder
  for (const z of [0.99, -0.99]) for (const [i, y] of [DECK_Y - 0.36, DECK_Y - 0.13].entries()) {
    const seed = 47100 + z * 10 + i * 3, e = 3.25 - i * 0.12;
    t.log(v3(-e, y, z), v3(e, y, z), 0.135, 0.125, { mat: i ? m.bark : m.wood, tint: i ? bark(seed) : peeled(seed), seed, seg: 13, rings: 14, bend: 0.025, knots: 3 });
    for (const s of [-1, 1]) t.square(v3(s * POST_X, y, z * 0.86), v3(0, 1, 0), 0.23, v3(1, 0, 0), 0.13, v3(0, 0, Math.sign(z)), seed + s, 4, 0.024);
  }
  for (const s of [-1, 1]) {
    pole(t, v3(s * (POST_X + 0.3), 2.2, -1.1), v3(s * (POST_X + 0.3), 2.2, 1.1), 0.09, 47150 + s, { ties: [0.16, 0.84] });
    for (const z of [0.72, -0.72]) t.log(v3(s * (POST_X - 0.2), 2.35, z), v3(s * (POST_X - 1.05), DECK_Y - 0.42, z), 0.075, 0.07, { mat: m.wood, tint: peeled(47160 + s + z), seed: 47160 + s + z * 3, seg: 10, rings: 4, knots: 1 });
  }
  // Wehrgang aus gespaltenen Stämmen, Brustwehr aus Pfählen wie am Turm
  const planks = hi ? 15 : 1, D = 2.4;
  for (let i = 0; i < planks; i++) { const w = D / planks, z = -D / 2 + (i + 0.5) * w; b.beam(m.wood, v3(-2.95 - hash01(i) * 0.05, DECK_Y + 0.05, z), v3(2.95 + hash01(i + 5) * 0.05, DECK_Y + 0.05, z), w * 0.95, 0.1, peeled(47200 + i), { bevel: 0.2, seed: i * 3 }); }
  const parapet = (n: number, p: (k: number) => V, top: (k: number) => number, seed: number) => {
    const N = hi ? n : Math.ceil(n / 2), len = p(0).distanceTo(p(1)), rr = (len / N) * (hi ? 0.48 : 0.52);
    for (let i = 0; i < N; i++) {
      const k = (i + 0.5) / N, q = seed + i * 3, plain = hash01(q) > 0.42, h = top(k) - (hi ? hash01(q + 1) * 0.12 : 0.06), a = p(k).setY(DECK_Y - 0.28 - hash01(q + 2) * 0.14), l = h - a.y;
      t.log(a, p(k).setY(h), rr, rr * 0.92, { mat: plain ? m.wood : m.bark, tint: plain ? peeled(q) : bark(q), seed: q, seg: 8, rings: 4, bend: 0.01, point: 0.26, paint: hi && i % 4 === 1 ? (y) => (y > l - 0.45 && y < l - 0.3 ? ochre : null) : undefined });
    }
    if (hi) for (const y of [DECK_Y + 0.32, DECK_Y + 0.78]) for (const ph of [0, Math.PI]) {
      const d = p(1).sub(p(0)).normalize(), out = v3(-d.z, 0, d.x);
      t.tube(m.rope, range(0, N * 3, N * 3).map((q) => p(q / (N * 3)).addScaledVector(out, Math.sin((q / 3) * Math.PI + ph) * (rr + 0.022)).setY(y + (ph ? 0.018 : -0.018))), 0.019, v3(0, 1, 0), shade(ROPE, seed + ph + y), { sides: 4 });
    }
  };
  parapet(33, (k) => v3(lerp(-2.92, 2.92, k), 0, 1.24), (k) => (Math.abs(Math.abs(k - 0.5) - 0.2) < 0.045 ? DECK_Y + 0.72 : DECK_Y + 1.24 + 0.22 * (1 - Math.abs(k - 0.5) * 2)), 47300);
  for (const s of [-1, 1]) parapet(11, (k) => v3(s * 2.98, 0, lerp(-1.0, 1.1, k)), () => DECK_Y + 1.0, 47500 + s * 60);

  // Schädel und Geweih über der Durchfahrt, Schilde daneben (Feindseite); Fell zur Stadt hin
  b.within(frame(v3(0, DECK_Y + 0.42, 1.44), 0, 0.05), () => skull(t, 2.1));
  b.within(frame(v3(0, DECK_Y + 0.62, 1.38), 0, 0.1), () => antlers(t, 1.05));
  for (const s of [-1, 1]) b.within(frame(v3(s * 2.05, DECK_Y + 0.36, 1.4), 0, -0.03), () => shield(t, 0.44, s > 0 ? 1 : 0, 47600 + s * 9));
  b.within(frame(v3(0, DECK_Y - 0.62, -1.16), Math.PI), () => skull(t, 1.1));

  // Offene Torflügel aus Pfählen, nach innen geschwenkt
  for (const s of [-1, 1]) b.within(frame(v3(s * (OPEN - 0.06), 0, -0.98), s * 1.36), () => {
    const n = hi ? 8 : 4, W = 1.98, w = W / n;
    for (let i = 0; i < n; i++) { const q = 47700 + s * 30 + i, plain = i % 3 > 0; t.log(v3(-s * (i + 0.5) * w, 0.12, 0), v3(-s * (i + 0.5) * w, 2.72 + 0.12 * Math.sin((i / n) * Math.PI), 0), w * 0.5, w * 0.46, { mat: plain ? m.wood : m.bark, tint: plain ? peeled(q) : bark(q), seed: q, seg: 9, rings: 5, point: 0.24 }); }
    for (const y of [0.6, 1.95]) for (const f of [-1, 1]) t.log(v3(s * 0.06, y, f * 0.17), v3(-s * (W + 0.05), y, f * 0.17), 0.058, 0.052, { mat: m.wood, tint: peeled(47800 + y + s), seed: 47800 + y * 3 + s + f, seg: 9 });
    t.log(v3(0, 0.62, 0.19), v3(-s * W * 0.98, 1.93, 0.19), 0.05, 0.046, { tint: bark(47820 + s), seed: 47820 + s, seg: 8 });
    if (hi) for (const y of [0.6, 1.95]) for (let i = 0; i < 4; i++) t.coil(v3(-s * (0.2 + i * 0.5), y, 0.17), v3(1, 0, 0), 0.06, 4, 0.016, 47830 + i + y);
  });
  // Leiter zum Wehrgang auf der Stadtseite
  for (const x of [1.62, 2.12]) t.log(v3(x, -0.02, -2.35), v3(x, DECK_Y + 0.85, -1.18), 0.055, 0.045, { mat: m.wood, tint: peeled(47900 + x), seed: 47900 + x * 5, seg: 9, rings: 8, bend: 0.02 });
  for (let i = 0; i < (hi ? 11 : 6); i++) { const k = (i + 0.7) / (hi ? 12.6 : 7), y = k * (DECK_Y + 0.85), z = lerp(-2.35, -1.18, k); t.log(v3(1.48, y, z - 0.05), v3(2.26, y, z - 0.05), 0.034, 0.032, { tint: bark(47910 + i), seed: 47910 + i, seg: 7 }); for (const x of [1.62, 2.12]) t.coil(v3(x, y, z), v3(0, 1, 0.27), 0.055, 2, 0.014, i + x); }
  ropeCoil(t, v3(-3.9, 0.02, -1.6), 0.24, 4, 47950);
  TORCHES.forEach((p, i) => torch(t, p, 47960 + i * 5));

  if (o.repair) {
    // Ausbesserung: kleines Gerüst und frische Pfähle vor dem Wall auf der Stadtseite
    for (const x of [-6.4, -4.2]) { t.log(v3(x, -0.05, -2.35), v3(x, 2.5, -2.3), 0.07, 0.06, { mat: m.wood, tint: peeled(48000 + x), seed: 48000 + x, seg: 10 }); pole(t, v3(x, 1.5, -2.5), v3(x, 1.5, -0.45), 0.05, 48010 + x, { ties: [0.1] }); }
    for (const z of [-2.1, -1.75, -1.4]) b.beam(m.wood, v3(-6.75, 1.6, z), v3(-3.85, 1.6, z), 0.31, 0.08, shade(FRESH, z * 9, 0.08), { bevel: 0.2 });
    for (let i = 0; i < 4; i++) t.log(v3(-6.2 + i * 0.3, 0, -2.85), v3(-6.1 + i * 0.28, 2.6, -2.42), 0.1, 0.09, { mat: m.wood, tint: shade(FRESH, i, 0.08), seed: 48020 + i, seg: 9, point: 0.34 });
  }
  const g = t.b.build([m.soil]);
  const part = (name: string, p: V, build: (q: UrzeitBuilder) => void) => {
    const q = new UrzeitBuilder(m, !far, far);
    build(q);
    const e = q.b.build();
    e.name = name;
    e.position.copy(p);
    g.add(e);
  };
  for (const [i, s] of [-1, 1].entries()) part(`banner${i}`, v3(s * 1.45, DECK_Y - 0.44, 1.2), (q) => banner(q, 0.72, 1.2, { ground: i ? 0xf0dcb4 : OCHRE, motif: i ? 'aurochs' : 'sun', ink: i ? OCHRE : PAINT_WHITE, trim: i ? OCHRE : 0x5a3626 }, 48100 + i));
  if (o.bell) {
    // Wachglocke der Urzeit: ein hohler, bemalter Klangstamm am Galgen über dem Wehrgang
    const y = DECK_Y + 2.25;
    const s = new UrzeitBuilder(m, !far, far);
    for (const x of [-0.72, 0.72]) s.log(v3(x, DECK_Y + 0.05, -0.55), v3(x, y + 0.22, -0.55), 0.07, 0.058, { mat: m.wood, tint: peeled(48200 + x), seed: 48200 + x * 3, seg: 10, rings: 5 });
    s.log(v3(-0.98, y, -0.47), v3(0.98, y, -0.47), 0.066, 0.06, { tint: bark(48210), seed: 48210, seg: 10, rings: 5 });
    for (const x of [-0.72, 0.72]) s.square(v3(x, y, -0.52), v3(0, 1, 0), 0.06, v3(1, 0, 0), 0.062, v3(0, 0, 1), 48220 + x, 4, 0.018);
    g.add(s.b.build());
    part('glocke', v3(0, y, -0.47), (q) => {
      q.log(v3(-0.5, -0.52, 0), v3(0.5, -0.52, 0), 0.19, 0.18, { mat: m.wood, tint: peeled(48230), seed: 48230, seg: 16, rings: 9, bend: 0, stops: hi ? [0.2, 0.21, 0.3, 0.31, 0.7, 0.71, 0.8, 0.81] : [], paint: (k) => ((k > 0.205 && k < 0.305) || (k > 0.705 && k < 0.805) ? ochre : null) });
      if (hi) q.b.beam(m.stone, v3(-0.17, -0.52, 0.18), v3(0.17, -0.52, 0.18), 0.03, 0.05, new THREE.Color(0x2e211a), { ends: false });
      for (const x of [-0.32, 0.32]) q.tube(m.rope, [v3(x, 0.05, 0), v3(x, -0.36, 0)], 0.018, v3(1, 0, 0), shade(ROPE, x * 9));
    });
  }
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

// ── Ring aus Wallstücken ────────────────────────────

type Template = THREE.Mesh[];
const cache = new WeakMap<object, Map<string, Template>>();
const meshesOf = (g: THREE.Object3D): Template => { const out: Template = []; g.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); }); return out; };

/** Alle Wallstücke eines Rings: nahe Stücke in voller Fassung, der Rest einfach. Je Fassung und Material ein Zeichenaufruf. */
export class WallRing extends THREE.LOD {
  private readonly last = new THREE.Vector3(Infinity, 0, 0);
  private readonly sets: { far: THREE.InstancedMesh[]; near: THREE.InstancedMesh[] }[] = [];
  private readonly isNear: boolean[];
  private pending = false;

  /** `spots` = Lage und Fassung je Stück; `make` baut eine Fassung. Fertige Fassungen bleiben je Baukasten im Speicher. */
  constructor(private readonly owner: object, private readonly key: string, private readonly spots: Array<{ at: THREE.Matrix4; variant: number }>, private readonly make: (far: boolean, variant: number) => THREE.Group, private readonly distance: number) {
    super();
    this.isNear = spots.map(() => false);
    const variants = Math.max(-1, ...spots.map((s) => s.variant)) + 1;
    for (let v = 0; v < variants; v++) this.sets.push({ far: this.instances(this.template(true, v)!), near: [] });
    this.place();
  }

  private template(far: boolean, v: number, build = true): Template | undefined {
    let all = cache.get(this.owner);
    if (!all) cache.set(this.owner, (all = new Map()));
    const k = `${this.key}-${v}-${far ? 'fern' : 'nah'}`;
    if (!all.has(k) && build) all.set(k, meshesOf(this.make(far, v)));
    return all.get(k);
  }

  private instances(from: Template): THREE.InstancedMesh[] {
    return from.map((src) => {
      const im = new THREE.InstancedMesh(src.geometry, src.material, this.spots.length);
      im.castShadow = src.castShadow;
      im.receiveShadow = true;
      im.userData.sharedGeo = true; // gehört dem Zwischenspeicher
      this.add(im);
      return im;
    });
  }

  private place() {
    this.sets.forEach((set, v) => {
      for (const [near, list] of [[false, set.far], [true, set.near]] as const) for (const im of list) {
        let n = 0;
        this.spots.forEach((s, i) => { if (s.variant === v && this.isNear[i] === near) im.setMatrixAt(n++, s.at); });
        im.count = n;
        im.visible = n > 0;
        im.instanceMatrix.needsUpdate = true;
        im.boundingSphere = null;
      }
    });
  }

  update(camera: THREE.Camera) {
    const cam = _cam.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(_inv.copy(this.matrixWorld).invert());
    if (cam.distanceTo(this.last) < 1.5) return;
    let changed = false;
    const next = this.spots.map((s, i) => { const e = s.at.elements, d = Math.hypot(e[12] - cam.x, e[13] - cam.y, e[14] - cam.z); return d < this.distance * (this.isNear[i] ? 1.08 : 1); });
    if (next.some(Boolean) && !this.sets.every((s) => s.near.length)) {
      if (!this.sets.every((_, v) => this.template(false, v, false))) {
        // nicht mitten im Bild bauen: bis dahin bleibt die einfache Fassung stehen
        if (!this.pending) { this.pending = true; setTimeout(() => this.sets.forEach((_, v) => this.template(false, v)), 0); }
        return;
      }
      const shadows = this.sets.some((s) => s.far.some((f) => f.castShadow));
      this.sets.forEach((s, v) => { s.near = this.instances(this.template(false, v)!); if (!shadows) for (const n of s.near) n.castShadow = false; });
      changed = true;
    }
    this.last.copy(cam);
    next.forEach((n, i) => { if (n !== this.isNear[i]) { this.isNear[i] = n; changed = true; } });
    if (changed) this.place();
  }
}
const _cam = new THREE.Vector3(), _inv = new THREE.Matrix4();

/** Lage der Wallstücke zwischen den Toren (`gates` in Grad). `length` = Baulänge der Stücke, einzelne werden höchstens leicht gestreckt. */
export function wallSpots(radius: number, gates: number[]): { length: number; spots: Array<{ angle: number; stretch: number; variant: number }> } {
  const sorted = [...gates].sort((a, b) => a - b).map((d) => (d * Math.PI) / 180), half = GATE_SPAN / radius;
  const spots: Array<{ angle: number; stretch: number; variant: number }> = [];
  let length = 0;
  sorted.forEach((g, i) => {
    const a0 = g + half, a1 = (sorted[i + 1] ?? sorted[0] + Math.PI * 2) - half, n = Math.max(1, Math.round(((a1 - a0) * radius) / 6.2)), l = ((a1 - a0) * radius) / n;
    length ||= l;
    for (let k = 0; k < n; k++) spots.push({ angle: a0 + ((k + 0.5) / n) * (a1 - a0), stretch: l / length, variant: [0, 1, 0, 2][(k + i) % 4] });
  });
  return { length, spots };
}

/** Der ganze Wall fürs Spiel. `level` macht ihn etwas höher; Glocke und Ausbesserung zeigt das Südtor (Wellenseite). */
export function buildPalisade(kit: BauKit, daylight: DaylightState, anims: Anim[], w: { radius: number; gates: number[]; level: number; earth: boolean; bell: boolean; repair: boolean }): THREE.Group {
  const g = new THREE.Group(), rise = 0.91 + 0.03 * clamp(w.level, 1, 10), up = v3(0, 1, 0), key = `palisade-${w.radius}-${w.earth ? 'erde' : 'holz'}`;
  const at = (a: number, sx: number) => new THREE.Matrix4().compose(v3(Math.sin(a) * w.radius, 0, -Math.cos(a) * w.radius), new THREE.Quaternion().setFromAxisAngle(up, Math.PI - a), v3(sx, rise, 1));
  const { length, spots } = wallSpots(w.radius, w.gates);
  const ring = new WallRing(kit, key, spots.map((s) => ({ at: at(s.angle, s.stretch), variant: s.variant })), (far, v) => wallPiece(kit, far, w.radius, length, v, w.earth), 36);
  live(ring);
  g.add(ring);
  for (const [i, deg] of w.gates.entries()) {
    const south = Math.abs(deg - 180) < 1e-6, o: GateOptions = { earth: w.earth, bell: south && w.bell, repair: south && w.repair };
    const holder = new THREE.Group(), model = new DetailModel(kit, `${key}-tor-${+o.bell}${+o.repair}`, (far) => gateModel(kit, far, w.radius, o), 46);
    holder.applyMatrix4(at((deg * Math.PI) / 180, 1));
    live(model);
    holder.add(model);
    torchGlow(holder, kit, daylight, TORCHES);
    g.add(holder);
    anims.push((t) => {
      for (const k of [0, 1]) {
        for (const f of model.parts(`banner${k}`)) f.rotation.set(0.06 * Math.sin(t * 1.4 + i + k) + 0.03 * Math.sin(t * 3.3 + k), 0, 0);
      }
      TORCHES.forEach((_, k) => { for (const f of model.parts(`flamme${k}`)) flicker(f, t, i * 4 + k); });
      for (const f of model.parts('glocke')) f.rotation.x = Math.sin(t * 1.8) * 0.1;
    });
  }
  return g;
}
