// Gemeinsame Teile der Lager in den Ausbaustufen 2–6 (Holz, Stein, Schilf, Werkzeug, Waffen, Vorräte): Höfe, Innenräume, Gestell, Wagen, Aufzug, Pfosten für Fahnen.
// Die Stufe `n` ist zugleich die Epoche. Die Ware selbst ist auf jeder Stufe dieselbe wie im ersten Lager. Meter, Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { paving } from './antikhof';
import * as B from './bronze';
import { cycle, track } from './fliessen';
import { hash01 } from './kit';
import { stoneOf } from './krieger-stufen';
import { arcStones } from './kultur';
import { ropeCoil, sled, split, stocked } from './lager';
import { QUOIN } from './mittelalter';
import { GOLD as REN_GOLD, PAVE_TONES, tone } from './renaissance';
import { CART_WHEELS, cartWheel, flatCart, sheave } from './stahl';
import type { Kits, StageSpec } from './stufen';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { bark, dressYard, peeled, ROPE, yard } from './urzeit';

const { lerp } = THREE.MathUtils;

// ── Hof ─────────────────────────────────────────────

export const rimOf = (R: number) => (a: number) => R - 0.18 + 0.08 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 311) - 0.5) * 0.35;
/** Erdhof mit Radius `R`; Gras wächst nur dort hinein, wo `free` es erlaubt. */
export function ground({ t }: Kits, R: number, free: (x: number, z: number) => boolean, tufts = 60) { const rim = rimOf(R); yard(t, R, rim); dressYard(t, R, rim, 40, tufts, free); }
/** Gepflasterter Hof der Stufen 4–6 bis zum Radius `r`; `keep` spart Häuser aus, `edge` = Randsteine [von, bis] im Winkel. */
export function court(k: Kits, n: number, r: number, size: number, keep: (x: number, z: number) => boolean, edges: Array<[number, number]>) {
  const { mat } = stoneOf(k, n), tones = [A.PAVING, QUOIN, PAVE_TONES][n - 4], c = shade(tones[1], 3, 0.02), e = r / Math.SQRT2;
  k.b.grid(mat, range(0, TAU, k.far ? 16 : 40), [0.001, r * 0.5, r], (q, s) => ({ p: pol(q, s, 0.036), uv: [(Math.sin(q) * s) / 1.6, (Math.cos(q) * s) / 1.6], c, s: 0.86 }), { closed: true, flip: true });
  if (!k.far) paving(k.b, { ...k.a.m, marble: mat }, -r, r, -e, r, size, 0.058, 900 + n, (x, z) => Math.hypot(x, z) < r - size * 0.55 && keep(x, z));
  for (const [i, [a0, a1]] of edges.entries()) arcStones(k.b, mat, { r0: r - 0.1, r1: r + 0.2, y0: -0.05, y1: 0.085, a0, a1 }, 0.6, (s) => pick(tones, s), 930 + n * 9 + i, { outer: true, inner: true, bev: 0.02 });
}

// ── Räume ───────────────────────────────────────────

export interface Room { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
/** Nach vorn offener Innenraum: Rückwand, Seiten, Decke, Boden, von innen gesehen. */
export function hollow({ b, x }: Kits, q: Room, mat: THREE.Material, c: number, o: { floor?: THREE.Color; tile?: number; ceiling?: number } = {}) {
  const { x0, x1, y0, y1, z0, z1 } = q, w = new THREE.Color(c), T = o.tile ?? 2.4, P = v3;
  b.quad(mat, P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0), w, T, [0, 0], [0.8, 0.66]);
  b.quad(mat, P(x0, y0, z1), P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), w, T, [0, 0], [0.86, 0.72]);
  b.quad(mat, P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), w, T, [0, 0], [0.86, 0.72]);
  b.quad(x.m.wood, P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1), new THREE.Color(o.ceiling ?? 0xb98d5e), 0.9, [0, 0], [0.62, 0.72]);
  b.quad(o.floor ? x.m.stone : x.m.wood, P(x0, y0, z1), P(x1, y0, z1), P(x1, y0, z0), P(x0, y0, z0), o.floor ?? new THREE.Color(0xcfa878), 1.2, [0, 0], [0.95, 0.72]);
}
/** Zwei Balken als Unterlage gegen die Nässe. */
export function dunnage({ t }: Kits, x0: number, x1: number, y: number, zs: number[], seed: number) { for (const [i, z] of zs.entries()) t.log(v3(x0, y + 0.055, z), v3(x1, y + 0.055, z), 0.07, 0.065, { mat: t.m.wood, tint: peeled(seed + i), seed: seed + i, seg: 8, rings: 3 }); }

// ── Holz ────────────────────────────────────────────

export interface Rack { x0: number; x1: number; /** Unterseite und Höhe des vollen Stapels. */ y: number; h: number; /** Hinten und vorn. */ z0: number; z1: number }
/** Liegende Stämme oder Stangen vom Radius `r`, Stirnseiten nach vorn, von unten her gefüllt; `rind` = Anteil mit Rinde. */
export function logRack({ t }: Kits, q: Rack, r: number, seed: number, rind: number, fill: number) {
  const { m, hi } = t, n = Math.max(1, Math.floor((q.x1 - q.x0) / (r * 2))), dx = (q.x1 - q.x0) / n, rows = Math.max(1, Math.floor((q.h - r * 2) / (r * 1.76)) + 1);
  let left = stocked(rows * n - Math.floor(rows / 2), fill);
  for (let j = 0; j < rows; j++) for (let i = 0; i < n - (j % 2) && left > 0; i++, left--) {
    const s = seed + j * 23 + i * 5, x = q.x0 + dx * (i + 0.5 + (j % 2) * 0.5), y = q.y + r + j * r * 1.76, rr = r * (0.92 + hash01(s) * 0.1), b = hash01(s + 1) < rind, e = (hash01(s + 2) - 0.5) * Math.min(0.24, r * 1.3);
    t.log(v3(x, y, q.z0), v3(x + (hash01(s + 3) - 0.5) * 0.03, y, q.z1 + e), rr, rr * 0.97, { mat: b ? m.bark : m.wood, tint: b ? bark(s) : peeled(s), seed: s, seg: r > 0.15 ? 16 : 10, rings: hi && r > 0.15 ? 3 : 1, bend: r > 0.15 ? 0.01 : 0, knots: r > 0.15 && hash01(s + 4) > 0.6 ? 1 : 0, caps: [false, true] });
  }
}
/** Scheite, kreuz und quer gedreht, dicht an dicht. */
export function splitRack(k: Kits, q: Rack, seed: number, fill: number) {
  const { t, b, far } = k, W = q.x1 - q.x0, cols = Math.round(W / (far ? 0.26 : 0.112)), rows = Math.round(q.h / (far ? 0.36 : 0.158)), dx = W / cols, dy = q.h / rows, n = stocked(cols * rows, fill), mid = lerp(q.z1, q.z0, 0.42);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols && j * cols + i < n; i++) {
    const s = seed + j * 31 + i * 3, up = (i + j) % 2, x = q.x0 + dx * (i + 0.5), y = q.y + dy * (j + 0.5), e = hash01(s) * 0.12;
    split(t, x, y + (up ? 0.52 : -0.52) * dy, far ? q.z0 : mid, q.z1 + e - 0.06, dy * 1.05, (up ? -Math.PI / 2 : Math.PI / 2) - 0.68 + (hash01(s + 1) - 0.5) * 0.3, s);
  }
  const top = Math.max(dy, Math.floor(n / cols) * dy); if (!far && fill) b.block(t.m.wood, (q.x0 + q.x1) / 2, q.y + top / 2, (q.z0 + mid) / 2, W - 0.05, top - 0.02, mid - q.z0 - 0.02, shade(0xd2a878, 7), 'z', 0);
}

// ── Gestell ─────────────────────────────────────────

/** Leeres Gestell für Lehnendes (Werkzeug, Waffen), halbe Breite `W`, Stufen 3–6: Steinfüße, bemalte Pfosten, Holm bei 1,1 m, Fußleiste vorn. */
export function trestle(k: Kits, n: number, W: number) {
  const { b, x, a, far } = k, { mat, c } = stoneOf(k, n), w = (s: number) => shade([0, 0, 0, B.RED, 0x9c6a42, 0x4a7a5c, 0x6d4a34][n], s, 0.06);
  for (const s of [-1, 1]) {
    b.slab(mat, s * W - 0.13, s * W + 0.13, 0, 0.16, -0.4, 0.42, c(s), { bev: 0.03 }); b.block(x.m.wood, s * W, 0.72, 0, 0.1, 1.2, 0.12, w(s), 'y', 0.15);
    b.blob(n > 3 && !far ? a.m.gold : x.m.wood, v3(s * W, 1.38, 0), 0.075, 0.075, 0.075, new THREE.Color(0xf0c050), 1, 1, 0, 10, 6); b.block(x.m.wood, s * W, 0.3, 0.12, 0.07, 0.07, 0.26, w(5 + s), 'z', 0.1);
  }
  b.block(x.m.wood, 0, 1.1, 0, W * 2, 0.08, 0.09, w(3), 'x', 0.12); b.block(x.m.wood, 0, 0.3, 0.24, W * 2, 0.07, 0.09, w(4), 'x', 0.12);
}

// ── Wagen ───────────────────────────────────────────

/** Höhe der Ladefläche je Stufe. */
export const bedOf = (n: number) => (n === 2 ? 0.37 : 0.46);
/** Schlitten (Stufe 2) oder Plattenwagen, Länge entlang Z, Ursprung = Mitte am Boden. */
export function dray(k: Kits, n: number, seed: number) {
  if (n === 2) { sled(k.t, frame(v3(0, 0, -0.05))); return; }
  flatCart(k.M, seed);
  for (const p of CART_WHEELS) k.b.within(frame(p), () => drayWheel(k, n, seed));
}
/** Rad des Plattenwagens, Achse X, Ursprung = Nabe. */
export function drayWheel(k: Kits, n: number, seed: number) {
  if (k.far) { k.b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => k.b.lathe(k.x.m.wood, [[0.001, -0.04], [0.24, -0.04], [0.24, 0.04], [0.001, 0.04]], 9, () => new THREE.Color(B.WOOD))); return; }
  if (n > 3) { cartWheel(k.M, seed); return; }
  // Scheibenräder der Bronzezeit
  k.b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => k.b.lathe(k.x.m.wood, [[0.001, -0.045], [0.24, -0.04], [0.24, 0.04], [0.09, 0.05], [0.08, 0.09], [0.001, 0.09]], 20, (_a, i) => new THREE.Color(i < 3 ? B.WOOD : i < 4 ? B.RED : B.BRONZE)));
}
/** Aufgerolltes Seil, von weitem ein flacher Ring. */
export const coil = (k: Kits, at: V, seed: number, r = 0.22) => ropeCoil(k.t, at, r, 4, seed);

// ── Aufzug: Rolle an einem Balken, der weit aus dem Giebel ragt ─

export interface Hoist {
  n: number;
  /** Höhe der Rollenachse, Radius der Rolle, Unterkante des Balkens = axle + r + 0.07. */
  axle: number; r: number;
  /** Wo die Last hängt: draußen über dem Wagen, drinnen auf dem Speicherboden; Ende des Seils im Haus. */
  out: number; in: number; end: number;
  /** Unterseite der Last auf dem Wagen und auf dem Speicherboden. */
  low: number; high: number;
  /** Abstand vom Haken zur Unterseite der Last. */
  drop: number;
  load: (k: Kits) => void;
}
const T = 32;
/** Ein Bündel wird vom Wagen in den Speicher gezogen, nach einer Pause kommt das nächste herunter: einlagern, ausliefern. */
const heightAt = (h: Hoist, t: number) => track(cycle(t, T), [[2.5, h.low], [10.5, h.high + 0.22], [14, h.high + 0.22], [15, h.high], [18.5, h.high], [19.5, h.high + 0.22], [23, h.high + 0.22], [31, h.low]]);
const slideAt = (h: Hoist, t: number) => track(cycle(t, T), [[10.8, h.out], [13.8, h.in], [19.7, h.in], [22.7, h.out]]);
export function hoistParts(h: Hoist): NonNullable<StageSpec['moving']> {
  // `at` = Ort zu Beginn (Bündel auf dem Wagen), die Bewegung zählt von dort
  const w = h.r, hook0 = h.low + h.drop, rope = (q: V) => ({ b, t }: Kits) => b.tube(t.m.rope, [v3(0, 0, 0), q], [b.far ? 0.03 : 0.022], new THREE.Color(ROPE), 7);
  return [
    { name: 'last', at: v3(0, hook0, h.out), build: h.load, move: (o, t) => { const s = slideAt(h, t), y = heightAt(h, t), free = Math.min(1, Math.max(0, (y - h.low) * 3)) * (s > h.out - 0.05 ? 1 : 0.2); o.position.set(0, y - h.low, s - h.out); o.rotation.y = 0.05 * free * Math.sin(t * 0.9); } },
    { name: 'seil', at: v3(0, h.axle, h.out), build: rope(v3(0, hook0 - h.axle, 0)), move: (o, t) => { o.position.z = slideAt(h, t) - h.out; o.scale.y = (h.axle - heightAt(h, t) - h.drop) / (h.axle - hook0); } },
    { name: 'zug', at: v3(0, h.axle + w, h.out - w), build: rope(v3(0, 0, h.end - h.out + w)), move: (o, t) => { const s = slideAt(h, t); o.position.z = s - h.out; o.scale.z = (s - w - h.end) / (h.out - w - h.end); } },
    { name: 'rolle', at: v3(0, h.axle, h.out - w), build: (k) => wheelOf(k, h.n, w), move: (o, t) => { o.position.z = slideAt(h, t) - h.out; o.rotation.x = -heightAt(h, t) / w; } },
    { name: 'katze', at: v3(0, h.axle, h.out - w), build: (k) => trolley(k, h), move: (o, t) => { o.position.z = slideAt(h, t) - h.out; } },
  ];
}
/** Rolle der Stufe, Achse X: Holzscheibe, bemalte Scheibe mit Bronze, Eisenbeschlag, Messingrad mit Speichen. */
export function wheelOf(k: Kits, n: number, r: number) {
  const { b, x, a, M, S } = k;
  if (n > 3 && n < 6) { sheave(M, r, 0.1, 60 + n); return; }
  b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => {
    if (n === 6) {
      b.lathe(S.r.brass, [[r * 0.8, -0.05], [r, -0.05], [r * 0.93, 0], [r, 0.05], [r * 0.8, 0.05], [r * 0.8, -0.05]], 26, () => tone(REN_GOLD)); b.lathe(S.r.brass, [[0.001, -0.08], [0.06, -0.08], [0.06, 0.08], [0.001, 0.08]], 12, () => tone(0xd9a441));
      for (let i = 0; i < (k.far ? 3 : 6); i++) b.within(frame(v3(0, 0, 0), (i / 6) * TAU), () => b.block(S.r.brass, 0, 0, r * 0.45, 0.035, 0.045, r * 0.8, tone(0xe8b050), 'z', 0));
      return;
    }
    b.lathe(x.m.wood, [[0.001, -0.05], [r, -0.05], [r * 0.86, 0], [r, 0.05], [r * 0.5, 0.05], [r * 0.48, 0.07], [0.001, 0.07]], 20, (_q, i) => new THREE.Color(n === 2 ? (i > 4 ? 0xb5482c : 0xc49a6a) : i > 4 ? B.BRONZE : B.RED));
    b.lathe(n === 2 ? x.m.wood : a.m.bronze, [[0.001, -0.09], [0.035, -0.09], [0.035, 0.1], [0.001, 0.1]], 8, () => new THREE.Color(n === 2 ? 0x8a6340 : B.BRONZE));
  });
}
/** Gehänge: zwei Wangen von der Achse zum Balken, oben läuft es mit Röllchen auf der Balkenkante. */
function trolley({ b, x, a, M, S }: Kits, h: Hoist) {
  const { n, r } = h, mat = n === 2 ? x.m.wood : n === 3 ? a.m.bronze : n === 6 ? S.r.brass : M.m.iron, c = new THREE.Color([0, 0, 0x9a7550, B.BRONZE, 0x8d8a88, 0x77726e, 0xd9a441][n]), top = r + 0.07 + BEAM.h;
  for (const s of [-1, 1]) { b.block(mat, s * (BEAM.w / 2 + 0.035), top / 2, 0, 0.035, top + 0.12, 0.1, c, 'y', 0.1); }
  b.block(mat, 0, 0, 0, BEAM.w + 0.16, 0.045, 0.045, c, 'x', 0.1); b.block(mat, 0, top + 0.035, 0, BEAM.w + 0.14, 0.07, 0.12, c, 'x', 0.1);
}
export const BEAM = { w: 0.2, h: 0.24 };
/** Der Kranbalken selbst mit Schmuck am Ende. */
export function craneBeam(k: Kits, n: number, axle: number, r: number, z0: number, z1: number, seed: number) {
  const { b, x, a, S, M } = k, y = axle + r + 0.07 + BEAM.h / 2, c = [0, 0, 0xc49a6a, B.RED, A.OAK, 0x8f6440, 0x9a6a44][n];
  b.block(x.m.wood, 0, y, (z0 + z1) / 2, BEAM.w, BEAM.h, z1 - z0, shade(c, seed, 0.05), 'z', 0.12);
  const cap = n === 3 ? a.m.bronze : n === 6 ? S.r.brass : n > 3 ? M.m.iron : x.m.wood, cc = new THREE.Color([0, 0, 0xb5482c, B.BRONZE, 0xc98d4c, 0x6d757d, REN_GOLD][n]);
  b.block(cap, 0, y, z1 + 0.02, BEAM.w + 0.05, BEAM.h + 0.05, 0.1, cc, 'z', 0.1);
  if (n > 2) b.blob(cap, v3(0, y, z1 + 0.1), 0.07, 0.07, 0.06, cc, 1, 1, 0, 10, 6);
}
/** Bündel aus Stangen entlang X mit zwei Schlingen zum Haken; Ursprung = Haken, Unterseite bei -drop. */
export function poleBundle(k: Kits, L: number, count: number, drop: number, seed: number) {
  const { t, b, far } = k, r = 0.105, spots = ([[-1, 0], [1, 0], [0, 1], [2, 1], [-2, 1], [1, 2], [-1, 2]] as const).slice(0, count).map(([i, j]) => [i * r, r + j * r * 1.75]), wide = count > 4;
  for (const [i, [z, y]] of spots.entries()) { const s = seed + i * 7, q = i % 3 !== 1; t.log(v3(-L / 2 - hash01(s) * 0.06, y - drop, wide ? z : z), v3(L / 2 - hash01(s + 1) * 0.06, y - drop, z), r * 0.98, r * 0.9, { mat: q ? t.m.wood : t.m.bark, tint: q ? peeled(s) : bark(s), seed: s, seg: 10, rings: far ? 1 : 3, bend: 0.005 }); }
  const H = Math.max(...spots.map(([, y]) => y)) + r, W = Math.max(...spots.map(([z]) => Math.abs(z))) + r;
  for (const s of [-1, 1]) {
    const e = v3(s * L * 0.3, H - drop + 0.01, 0);
    b.tube(t.m.rope, [v3(0, 0, 0), e], [far ? 0.03 : 0.017], new THREE.Color(ROPE), 6);
    if (!far) t.tube(t.m.rope, range(0, TAU, 18).slice(0, -1).map((q) => v3(e.x, H / 2 - drop + Math.cos(q) * (H / 2 + 0.018), Math.sin(q) * (W + 0.018) * (0.8 + 0.2 * Math.abs(Math.sin(q))))), 0.016, v3(1, 0, 0), new THREE.Color(ROPE), { sides: 5, closed: true });
  }
  if (!far) b.tube(k.M.m.iron, [v3(0, 0.1, 0), v3(0, 0.03, 0.045), v3(0, -0.03, 0.03), v3(0, -0.04, -0.02), v3(0, 0, -0.045)], [0.017], new THREE.Color(0x8d8a88), 6);
}

// ── Schmuck ─────────────────────────────────────────

/** Zeichen des Holzlagers: Scheibe eines dicken Stamms mit Jahresringen, Rand je Stufe wertvoller; Blick nach +Z. */
export function trunkDisc(k: Kits, n: number, r: number, seed: number) {
  const { b, t, a, S, M } = k, rim = n === 6 ? S.r.brass : n > 3 ? M.m.gold : a.m.bronze, gold = new THREE.Color(n === 6 ? REN_GOLD : n === 3 ? B.BRONZE : 0xe8b545);
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => {
    b.lathe(t.m.bark, [[r, -0.02], [r * 1.03, 0.08], [r * 0.93, 0.12]], 28, () => bark(seed));
    const rings = k.far ? 3 : 9; for (let i = 0; i < rings; i++) b.lathe(t.m.wood, [[(r * 0.94 * (rings - i)) / rings, 0.12 + i * 0.002], [(r * 0.94 * (rings - i - 1)) / rings + 0.001, 0.121 + i * 0.002]], 28, () => new THREE.Color(i % 2 ? 0xf6ddae : 0xd9a866));
    if (n > 2) b.lathe(rim, [[r * 1.02, 0], [r * 1.16, 0.01], [r * 1.18, 0.09], [r * 1.1, 0.15], [r * 0.98, 0.13]], 32, () => gold);
  });
}

// ── Dach und Gebälk ─────────────────────────────────

/** Dachfläche aus einzelnen Ziegeln oder Schiefern: A, B = Traufe (von außen gesehen links, rechts), C, D = First rechts, links. */
export function slope({ b, x, far }: Kits, mat: THREE.Material, [A0, B0, C0, D0]: [V, V, V, V], tones: number[], seed: number, w = 0.24, e = 0.26, ribs = false) {
  const N = B0.clone().sub(A0).cross(D0.clone().sub(A0)).normalize(), run = A0.clone().add(B0).distanceTo(C0.clone().add(D0)) / 2, rows = far ? 2 : Math.max(2, Math.round(run / e)), P = (u: number, k: number, up: number) => A0.clone().lerp(D0, k).lerp(B0.clone().lerp(C0, k), u).addScaledVector(N, up);
  b.quad(x.m.wood, P(1, 0, -0.03), P(0, 0, -0.03), P(0, 1, -0.03), P(1, 1, -0.03), new THREE.Color(0x9a7650), 0.9, [0, 0], [0.75, 0.6]);
  for (let j = 0; j < rows; j++) {
    const k0 = j / rows, k1 = Math.min(1, (j + (far ? 1 : 1.12)) / rows), W = P(0, k0, 0).distanceTo(P(1, k0, 0)), n = Math.max(1, Math.round(W / (far ? 1.1 : w)));
    for (let i = 0; i < n; i++) {
      const s = seed + j * 37 + i * 5, sh = j % 2 && !ribs ? 0.5 / n : 0, u0 = Math.max(0, i / n - sh), u1 = i === n - 1 ? 1 : (i + 1) / n - sh, l = 0.045 + (far ? 0 : hash01(s) * 0.014), c = pick(tones, s);
      b.quad(mat, P(u0, k0, l), P(u1, k0, l), P(u1, k1, 0.012), P(u0, k1, 0.012), c, 0.8, [hash01(s), hash01(s + 1)], [1.02, 0.84]);
      if (!far) { b.quad(mat, P(u0, k0, -0.02), P(u1, k0, -0.02), P(u1, k0, l), P(u0, k0, l), c, 0.8, [0, 0], [0.6, 0.85]); if (ribs && i) b.beam(mat, P(u0, k0, 0.05), P(u0, k1, 0.03), 0.09, 0.07, pick(tones, s + 3), { up: N, bevel: 0.3, ends: false }); }
    }
  }
}
/** Gebälk einer geraden Seite: Architrav mit Mäander, roter Fries mit Goldscheiben, Kranz. Höhe 0,62. */
export function beam4({ a, b, far }: Kits, w: number, seed: number) {
  const { m } = a; b.slab(m.marble, -w / 2, w / 2, 0, 0.24, -0.3, 0.02, A.marble(seed), { bev: 0.01, under: true }); b.band(m.paint, v3(-w / 2, 0.05, 0.024), v3(w / 2, 0.05, 0.024), v3(w / 2, 0.2, 0.024), v3(-w / 2, 0.2, 0.024), A.BAND.meander, Math.max(1, w / 0.15));
  b.quad(m.marble, v3(-w / 2, 0.24, -0.01), v3(w / 2, 0.24, -0.01), v3(w / 2, 0.48, -0.01), v3(-w / 2, 0.48, -0.01), new THREE.Color(A.RED)); b.slab(m.marble, -w / 2 - 0.04, w / 2 + 0.04, 0.48, 0.6, -0.34, 0.16, A.marble(seed + 1), { bev: 0.02, under: true });
  const n = Math.round(w / 0.55); for (let i = 0; i <= n; i++) b.slab(m.marble, -w / 2 + 0.07 + ((w - 0.14) * i) / n - 0.06, -w / 2 + 0.07 + ((w - 0.14) * i) / n + 0.06, 0.25, 0.475, -0.02, 0.03, new THREE.Color(A.BLUE), { bev: 0.01 });
  if (!far) for (let i = 0; i < n; i++) b.within(frame(v3(-w / 2 + 0.07 + ((w - 0.14) * (i + 0.5)) / n, 0.36, -0.01), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.075, 0], [0.07, 0.02], [0.03, 0.015], [0.001, 0.03]], 12, () => new THREE.Color(A.GOLD)));
}
