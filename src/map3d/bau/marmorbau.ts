// Bauteile der Renaissance in Marmor (zuerst für den Dom der Epoche 6): Wände mit eingelegten Feldern in Weiß, Grün und Rosa,
// Rundbogenfenster mit Buntglas, Rundfenster, gekröpfte Gesimse, Gebälk, Pilaster und Säulen mit Blattkapitell, Giebel, Balustraden,
// Rosetten, Bronzetüren mit vergoldeten Bildfeldern und achteckige Kuppeln aus Tonziegeln (Vorbilder: Dom von Florenz, Santa Maria Novella).
// Lage der Wände wie in `gotik.ts`: Ursprung unten in der Mitte, Blick nach +Z. Farben kommen aus den Vertex-Farben.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { P2 } from './antike';
import type { Antik } from './antikhof';
import { GILT, GLASS_CELL, gotik, roseGlass, type Gotik, type GotikMaterials } from './gotik';
import { hash01, type BauKit } from './kit';
import { archLine } from './mittelalter';
import { frame, pick, pol, range, soft, TAU, v3, withEdges, type V } from './teile';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Farben und Material ─────────────────────────────
export const WHITE_MARBLE = [0xfffaf0, 0xfaf3e6, 0xfffdf6, 0xf5eddf];
export const VERDE = [0x5c8a72, 0x527e6b, 0x68957c];
export const ROSA = [0xe3a08c, 0xd9927f, 0xebb09f];
export const COTTO = [0xd2683c, 0xc45a34, 0xde7a49, 0xb7502f, 0xd87f58];
export const white = (seed: number) => pick(WHITE_MARBLE, seed);
export const verde = (seed: number) => pick(VERDE, seed);
export const rosa = (seed: number) => pick(ROSA, seed);
const gilt = () => new THREE.Color(GILT);
const FULL = new THREE.Color(0xffffff);

export interface Marmor { b: Antik['b']; G: Gotik; m: GotikMaterials & { clay: THREE.Material; /** Innenraum der Kuppel: gleichmäßig hell bis oben. */ dome: THREE.Material } }
export function marmor(kit: BauKit, a: Antik, day?: DaylightState): Marmor {
  const G = gotik(kit, a, day);
  return { b: a.b, G, m: { ...G.m, clay: a.m.clay, dome: a.m.inner } };
}

// ── Profile und Gesimse ─────────────────────────────

/** Zieht das Profil `prof` = [Ausladung, Höhe] (von unten nach oben) auf einer Wand der Breite `w` entlang; `mitre` = Verlängerung je Meter
 *  Ausladung an den Enden (1 = rechtwinklige Ecke, tan 22,5° = Achteck, 0 = stumpf). */
export function moulding({ b, m }: Marmor, w: number, y: number, prof: P2[], tone: (k: number, i: number) => THREE.Color, mitre: number | P2 = 0, mat = m.stone) {
  const [ml, mr] = typeof mitre === 'number' ? [mitre, mitre] : mitre, n = b.far ? 1 : Math.max(1, Math.round(w / 1.4));
  for (let i = 0; i < n; i++) for (let k = 0; k < prof.length - 1; k++) {
    const [z0, y0] = prof[k], [z1, y1] = prof[k + 1], l = (z: number) => (i ? lerp(-w / 2, w / 2, i / n) + 0.002 : -w / 2 - z * ml), r = (z: number) => (i < n - 1 ? lerp(-w / 2, w / 2, (i + 1) / n) - 0.002 : w / 2 + z * mr), dark = z1 > z0 + 1e-4 && y1 - y0 < z1 - z0 ? 0.84 : 1;
    b.quad(mat, v3(l(z0), y + y0, z0), v3(r(z0), y + y0, z0), v3(r(z1), y + y1, z1), v3(l(z1), y + y1, z1), tone(k, i), 1.6, [i * 0.37, k * 0.11], [dark, dark]);
  }
}
const scaled = (p: P2[], s: number): P2[] => p.map(([z, y]) => [z * s, y * s]);
/** Kranzgesims, 0,5 m hoch und 0,42 m ausladend bei `s` = 1. */
const CORNICE: P2[] = [[0, 0], [0.07, 0.02], [0.07, 0.09], [0.13, 0.13], [0.13, 0.2], [0.33, 0.24], [0.33, 0.34], [0.42, 0.44], [0.42, 0.5], [0, 0.54]];
const FAR_CORNICE: P2[] = [[0, 0], [0.33, 0.22], [0.42, 0.5], [0, 0.54]];
export function cornice(M: Marmor, w: number, y: number, s: number, seed: number, mitre: number | P2 = 0, teeth = true) {
  const { b, m } = M;
  moulding(M, w, y, scaled(b.far ? FAR_CORNICE : CORNICE, s), (_k, i) => white(seed + i), mitre);
  if (b.far || !teeth) return;
  const n = Math.max(1, Math.round(w / (0.27 * Math.max(0.8, s)))), t = (w / n) * 0.27, z0 = 0.12 * s, z1 = 0.26 * s, y0 = y + 0.11 * s, y1 = y + 0.225 * s;
  for (let i = 0; i < n; i++) {
    const x = lerp(-w / 2, w / 2, (i + 0.5) / n), c = white(seed + i * 3);
    b.quad(m.stone, v3(x - t, y0, z1), v3(x + t, y0, z1), v3(x + t, y1, z1), v3(x - t, y1, z1), c);
    b.quad(m.stone, v3(x - t, y0, z0), v3(x + t, y0, z0), v3(x + t, y0, z1), v3(x - t, y0, z1), c, 1.6, [0, 0], [0.8, 0.8]);
    b.quad(m.stone, v3(x - t, y0, z0), v3(x - t, y0, z1), v3(x - t, y1, z1), v3(x - t, y1, z0), c, 1.6, [0, 0], [0.88, 0.88]); b.quad(m.stone, v3(x + t, y0, z1), v3(x + t, y0, z0), v3(x + t, y1, z0), v3(x + t, y1, z1), c, 1.6, [0, 0], [0.88, 0.88]);
  }
}
/** Schmales Gurtgesims. */
export const stringCourse = (M: Marmor, w: number, y: number, seed: number, mitre: number | P2 = 0, s = 1) => moulding(M, w, y, scaled(M.b.far ? [[0, 0], [0.13, 0.05], [0.13, 0.16], [0, 0.2]] : [[0, 0], [0.05, 0.02], [0.05, 0.06], [0.13, 0.1], [0.13, 0.16], [0, 0.2]], s), (_k, i) => white(seed + i), mitre);
/** Sockel mit grünem Fußband. */
export const plinth = (M: Marmor, w: number, y: number, h: number, seed: number, mitre: number | P2 = 0) => moulding(M, w, y, [[0.2, 0], [0.2, h * 0.62], [0.12, h * 0.74], [0.12, h * 0.86], [0, h]], (k, i) => (k === 0 ? verde(seed + i) : white(seed + i)), mitre);
/** Gebälk der Höhe `h`: Architrav, Fries mit eingelegten Rauten, Kranzgesims. */
export function entablature(M: Marmor, w: number, y: number, h: number, seed: number, mitre: number | P2 = 0, teeth = true) {
  const { b, m } = M, a = h * 0.24, f = h * 0.34, z = 0.05;
  moulding(M, w, y, [[0, 0], [z, 0.01], [z, a * 0.5], [z + 0.03, a * 0.55], [z + 0.03, a], [z, a], [z, a + f]], (k, i) => (k === 5 ? verde(seed + i) : white(seed + i)), mitre);
  const n = Math.max(1, Math.round(w / (f * (b.far ? 4 : 1.7)))), yc = y + a + f / 2, r = f * 0.36, d = b.far ? 0.03 : 0.008;
  for (let i = 0; i < n; i++) {
    const x = lerp(-w / 2, w / 2, (i + 0.5) / n), q = (k: number, c: THREE.Color, o: number, sx = 1) => b.quad(m.stone, v3(x, yc - r * k, z + o), v3(x + r * k * sx, yc, z + o), v3(x, yc + r * k, z + o), v3(x - r * k * sx, yc, z + o), c);
    q(1, white(seed + i), d, 1.8); if (!b.far) q(0.55, rosa(seed + i), d * 2, 1.8);
  }
  cornice(M, w, y + a + f, (h - a - f) / 0.54, seed + 40, mitre, teeth);
}

// ── Eingelegte Felder ───────────────────────────────

/** Rahmen aus vier Streifen der Breite `t`. */
function strip({ b, m }: Marmor, x0: number, x1: number, y0: number, y1: number, t: number, z: number, c: THREE.Color, mat = m.stone) {
  const p = (x: number, y: number) => v3(x, y, z), O = [p(x0, y0), p(x1, y0), p(x1, y1), p(x0, y1)], I = [p(x0 + t, y0 + t), p(x1 - t, y0 + t), p(x1 - t, y1 - t), p(x0 + t, y1 - t)];
  for (let k = 0; k < 4; k++) b.quad(mat, O[k], O[(k + 1) % 4], I[(k + 1) % 4], I[k], c, 1.3, [k * 0.3, x0]);
}
/** Rosette aus Keilen, Ursprung = Mitte; bis Radius `r`. */
export function rosette({ b, m }: Marmor, r: number, n: number, z: number, seed: number, gold = true) {
  const at = (a: number, q: number, o = 0) => v3(Math.sin(a) * q, Math.cos(a) * q, z + o), N = b.far ? 6 : n;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU, e = ((i + 1) / N) * TAU, h = (a + e) / 2;
    b.tri(m.stone, at(0, 0), at(e, r), at(a, r), verde(seed)); if (b.far) continue;
    b.quad(m.stone, at(0, 0, 0.004), at(h + 0.62 * (e - h), r * 0.62, 0.004), at(h, r * 0.9, 0.004), at(h - 0.62 * (e - h), r * 0.62, 0.004), i % 2 ? white(seed + i) : rosa(seed + i));
  }
  if (!b.far && gold) b.blob(m.gold, v3(0, 0, z), r * 0.17, r * 0.17, r * 0.1, gilt(), seed, 1, 0, 8, 4);
}
export type Inlay = 'plain' | 'arch' | 'star' | 'lozenge';
/** Eingelegtes Feld: grüner Rahmen, darin feiner rosa Rahmen und ein Zeichen. */
export function panel(M: Marmor, x0: number, x1: number, y0: number, y1: number, kind: Inlay, seed: number) {
  const { b, m } = M, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, t = Math.min(0.085, w * 0.1), z = 0.012, r = Math.min(w, h) / 2;
  if (w < 0.16 || h < 0.16) return;
  if (b.far) {
    const p = (k: number, o: number, c: THREE.Color) => b.quad(m.stone, v3(x0 + k, y0 + k, o), v3(x1 - k, y0 + k, o), v3(x1 - k, y1 - k, o), v3(x0 + k, y1 - k, o), c);
    p(0, 0.02, verde(seed)); p(t * 1.7, 0.05, kind === 'plain' ? rosa(seed) : white(seed)); return;
  }
  strip(M, x0, x1, y0, y1, t, z, verde(seed));
  if (w < 0.4) { b.quad(m.stone, v3(x0 + t * 1.5, y0 + t * 1.5, z), v3(x1 - t * 1.5, y0 + t * 1.5, z), v3(x1 - t * 1.5, y1 - t * 1.5, z), v3(x0 + t * 1.5, y1 - t * 1.5, z), rosa(seed)); return; }
  const g = t * 2;
  if (kind === 'arch') {
    // Blendbogen aus grünem Marmor, darunter ein rosa Grund
    const W = w - g * 2, S = h - g * 2 - W / 2, L = archLine(W, 'round', 8), yb = y0 + g;
    b.quad(m.stone, v3(cx - W / 2, yb, z), v3(cx + W / 2, yb, z), v3(cx + W / 2, yb + S, z), v3(cx - W / 2, yb + S, z), rosa(seed));
    for (let i = 0; i < 8; i++) { const P = L[i], Q = L[i + 1]; b.tri(m.stone, v3(cx, yb + S, z), v3(cx + Q.x, yb + S + Q.y, z), v3(cx + P.x, yb + S + P.y, z), rosa(seed)); }
    const k = 0.74; b.quad(m.stone, v3(cx - (W / 2) * k, yb + W * 0.13, z * 1.6), v3(cx + (W / 2) * k, yb + W * 0.13, z * 1.6), v3(cx + (W / 2) * k, yb + S, z * 1.6), v3(cx - (W / 2) * k, yb + S, z * 1.6), white(seed + 2));
    for (let i = 0; i < 8; i++) { const P = L[i], Q = L[i + 1]; b.tri(m.stone, v3(cx, yb + S, z * 1.6), v3(cx + Q.x * k, yb + S + Q.y * k, z * 1.6), v3(cx + P.x * k, yb + S + P.y * k, z * 1.6), white(seed + 2)); }
    return;
  }
  strip(M, x0 + g, x1 - g, y0 + g, y1 - g, t * 0.45, z, rosa(seed + 1));
  if (kind === 'star') b.within(frame(v3(cx, cy, 0)), () => rosette(M, r - g * 1.7, 10, z, seed));
  if (kind === 'lozenge') for (const [k, c, o] of [[1, verde(seed + 3), 1], [0.62, white(seed), 1.6]] as const) { const rx = (w / 2 - g * 1.6) * k, ry = (h / 2 - g * 1.6) * k; b.quad(m.stone, v3(cx, cy - ry, z * o), v3(cx + rx, cy, z * o), v3(cx, cy + ry, z * o), v3(cx - rx, cy, z * o), c); }
}

// ── Wände mit Öffnungen ─────────────────────────────

export interface Gap {
  x: number; y: number; w: number; h: number;
  /** Eigene Füllung (Portal, Schallöffnung); sonst Fenster mit Buntglas. Ursprung = Mitte der Unterkante. */
  fill?: () => void;
  /** Auch in der Fern-Fassung ausschneiden. */ cut?: boolean;
  lights?: 1 | 2; k?: number; T?: number; /** Rundfenster: `y` = Mitte, `w` = Durchmesser; nur die Felder weichen aus. */ round?: boolean;
  /** Breite des Rahmens, so weit bleiben die Felder weg. */ rim?: number;
  /** Fenster mit Pilastern und Giebel. */ gable?: 'tri' | 'arc';
}
export interface Row { y0: number; y1: number; w: number; kind: Inlay | Inlay[] }
/** Teilstücke eines Rundbogens der Weite `w`: große Bögen feiner. */
const segs = (b: Marmor['b'], w: number) => (b.far ? 6 : w > 2 ? 24 : 12);
/** Marmorwand der Breite `w` und Höhe `h` mit Rundbogenöffnungen; `rows` = waagerechte Reihen eingelegter Felder, die den Öffnungen ausweichen. */
export function marbleWall(M: Marmor, w: number, h: number, gaps: Gap[], rows: Row[], seed: number, o: { foot?: boolean; back?: number; inset?: number; tone?: number } = {}) {
  const { b, m } = M, cut = gaps.filter((q) => !q.round && (!b.far || q.cut)), step = b.far ? 4 : 1.5;
  const xs = withEdges(range(-w / 2, w / 2, Math.max(1, Math.round(w / step))), cut.flatMap((q) => [q.x - q.w / 2, q.x + q.w / 2])), ys = withEdges(range(0, h, Math.max(1, Math.round(h / step))), cut.flatMap((q) => [q.y, q.y + q.h]));
  const look = (x: number, y: number) => { const n = soft(x * 1.1 + seed * 5 + 20, y * 0.3 + 9, 77); return { uv: [(x + seed * 0.43) / 1.7, y / 1.7] as P2, c: new THREE.Color(o.tone ?? 0xfff9ee), s: 0.95 + 0.07 * n - (o.foot ? 0.1 * (1 - smoothstep(y, 0, 1)) : 0) }; };
  const skip = (x: number, y: number) => cut.some((q) => Math.abs(x - q.x) < q.w / 2 && y > q.y && y < q.y + q.h);
  b.grid(m.stone, xs, ys, (x, y) => ({ p: v3(x, y, 0), ...look(x, y) }), { skip });
  if (o.back !== undefined) b.grid(m.stone, xs, ys, (x, y) => ({ p: v3(x, y, -o.back!), ...look(x, y), s: 0.8 }), { skip, flip: true });
  for (const [i, q] of gaps.entries()) {
    if (cut.includes(q)) {
      const L = archLine(q.w, 'round', segs(b, q.w)), S = q.y + q.h - q.w / 2, Y = q.y + q.h;
      for (const f of o.back !== undefined ? [1, -1] : [1]) for (let j = 0; j < L.length - 1; j++) {
        const P: P2[] = [[q.x + L[j].x, S + L[j].y], [q.x + L[j + 1].x, S + L[j + 1].y], [q.x + L[j + 1].x, Y], [q.x + L[j].x, Y]];
        for (const e of f > 0 ? [0, 1, 2, 0, 2, 3] : [1, 0, 3, 1, 3, 2]) { const l = look(...P[e]); b.vertex(m.stone, v3(P[e][0], P[e][1], f > 0 ? 0 : -o.back!), v3(0, 0, f), l.uv[0], l.uv[1], l.c, f > 0 ? l.s : 0.8); }
      }
    }
    b.within(frame(v3(q.x, q.y, 0)), () => { if (q.fill) q.fill(); else if (q.round) oculus(M, q.w / 2, seed * 3 + i, q.k ?? 0); else window(M, q, seed * 13 + i * 7); });
  }
  for (const [j, r] of rows.entries()) {
    const inset = o.inset ?? 0.14;
    let free: P2[] = [[-w / 2 + inset, w / 2 - inset]];
    for (const q of gaps) {
      const e = q.rim ?? 0.34, [lo, hi] = q.round ? [q.y - q.w / 2 - e, q.y + q.w / 2 + e] : [q.y - 0.2, q.y + q.h + e];
      if (r.y1 <= lo || r.y0 >= hi) continue;
      free = free.flatMap(([a, c]): P2[] => [[a, Math.min(c, q.x - q.w / 2 - e)], [Math.max(a, q.x + q.w / 2 + e), c]].filter(([p, s]) => s - p > 0.22) as P2[]);
    }
    for (const [f, [a, c]] of free.entries()) { const n = Math.max(1, Math.round((c - a) / (r.w * (b.far ? 1.7 : 1)))), g = b.far ? 0.08 : 0.05; for (let i = 0; i < n; i++) panel(M, lerp(a, c, i / n) + g, lerp(a, c, (i + 1) / n) - g, r.y0, r.y1, Array.isArray(r.kind) ? r.kind[i % r.kind.length] : r.kind, seed + j * 40 + f * 13 + i); }
  }
}
/** Rahmenprofil rund um eine Rundbogenöffnung; `prof` = [Abstand vom Rand, Vorsprung]. */
export function archBand({ b, m }: Marmor, w: number, h: number, prof: P2[], tone: (k: number) => THREE.Color, o: { from?: number; mat?: THREE.Material; n?: number } = {}) {
  const S = h - w / 2, L = [{ x: -w / 2, y: o.from ?? 0, nx: -1, ny: 0 }, ...archLine(w, 'round', o.n && !b.far ? o.n : segs(b, w)).map((p) => ({ ...p, y: S + p.y })), { x: w / 2, y: o.from ?? 0, nx: 1, ny: 0 }];
  for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < prof.length - 1; k++) { const at = (p: (typeof L)[0], [d, z]: P2) => v3(p.x + p.nx * d, p.y + p.ny * d, z); b.quad(o.mat ?? m.stone, at(L[i], prof[k]), at(L[i + 1], prof[k]), at(L[i + 1], prof[k + 1]), at(L[i], prof[k + 1]), tone(k), 1.5, [i * 0.2, k * 0.1]); }
}
/** Rundbogenscheibe mit einem der vier Fensterbilder. */
export function archPane({ b, m }: Marmor, w: number, h: number, z: number, k: number, mat = m.glass, tint = FULL) {
  const [u0, v0, du, dv] = GLASS_CELL.lancet(k), S = h - w / 2, L = archLine(w, 'round', segs(b, w)), n = v3(0, 0, 1), put = (x: number, y: number) => b.vertex(mat, v3(x, y, z), n, u0 + (x / w + 0.5) * du, v0 + (y / h) * dv, tint);
  for (let i = 0; i < L.length - 1; i++) { const P = L[i], Q = L[i + 1]; put(P.x, 0); put(Q.x, 0); put(Q.x, S + Q.y); put(P.x, 0); put(Q.x, S + Q.y); put(P.x, S + P.y); }
}
export function reveal({ b, m }: Marmor, w: number, h: number, T: number, c: THREE.Color, sill = true, mat = m.stone) {
  const S = h - w / 2, L: P2[] = [[-w / 2, 0], ...archLine(w, 'round', segs(b, w)).map((p): P2 => [p.x, S + p.y]), [w / 2, 0]];
  for (let i = 0; i < L.length - 1; i++) b.quad(mat, v3(L[i][0], L[i][1], 0), v3(L[i][0], L[i][1], -T), v3(L[i + 1][0], L[i + 1][1], -T), v3(L[i + 1][0], L[i + 1][1], 0), c, 1.4, [i * 0.2, 0], [0.88, 0.8]);
  if (sill) b.quad(mat, v3(-w / 2, 0, 0), v3(w / 2, 0, 0), v3(w / 2, 0, -T), v3(-w / 2, 0, -T), c, 1.4);
}
/** Rundbogenfenster: Laibung, profilierter Rahmen, Sohlbank, Mittelsäule mit Kreis darüber, Buntglas; auf Wunsch mit Pilastern und Giebel. */
export function window(M: Marmor, q: Gap, seed: number) {
  const { b, m } = M, { w, h } = q, T = q.T ?? 0.34, k = q.k ?? seed % 4, c = white(seed), two = (q.lights ?? (w > 1 ? 2 : 1)) === 2, S = h - w / 2, z = -T * 0.62;
  if (b.far) {
    archBand(M, w, h, [[0, 0.05], [0.2, 0.05]], () => verde(seed)); archPane(M, w, h, 0.05, k);
    if (two) b.quad(m.stone, v3(-0.05, 0, 0.08), v3(0.05, 0, 0.08), v3(0.05, S + w * 0.1, 0.08), v3(-0.05, S + w * 0.1, 0.08), c);
  } else {
    reveal(M, w, h, T, c);
    archBand(M, w, h, [[0, 0], [0.015, 0.05], [0.075, 0.05]], () => c, { from: -0.02 }); archBand(M, w, h, [[0.075, 0.03], [0.17, 0.03]], () => verde(seed), { from: -0.02 }); archBand(M, w, h, [[0.17, 0.03], [0.185, 0.085], [0.26, 0.1], [0.27, 0]], () => white(seed + 1), { from: -0.02 });
    b.slab(m.stone, -w / 2 - 0.34, w / 2 + 0.34, -0.14, 0, -0.03, 0.17, white(seed + 4), { bev: 0.03, under: true });
    archPane(M, w, h, z - 0.02, k);
    if (two) {
      const lw = w / 2, low = S - lw * 0.12, r = 0.035, rib = (pts: V[]) => b.tube(m.stone, pts, [r], c, 4);
      b.within(frame(v3(0, 0, z + 0.03)), () => b.lathe(m.stone, [[0.075, 0], [0.045, 0.09], [0.042, low - 0.15], [0.085, low - 0.02], [0.085, low]], 8, () => c));
      for (const s of [-1, 1]) rib(archLine(lw - 0.02, 'round', 6).map((p) => v3((s * lw) / 2 + p.x, low + p.y, z + 0.02)));
      const R = w * 0.15, cy = low + lw * 0.5 + (h - low - lw * 0.5) * 0.47; rib(range(0, TAU, 10).map((a) => v3(Math.cos(a) * R, cy + Math.sin(a) * R, z + 0.02)));
    }
    for (const y of [0.22, 0.44, 0.66]) if (y * h < S) b.block(m.lead, 0, y * h, z, w * 0.97, 0.025, 0.02, new THREE.Color(0x77777c), 'x', 0);
  }
  if (q.gable) {
    const X = w / 2 + 0.42, H = h + 0.3;
    for (const s of [-1, 1]) pilaster(M, s * X, 0, H, 0.2, 0.12, seed + s, { plain: true });
    b.within(frame(v3(0, H, 0)), () => { stringCourse(M, X * 2 + 0.34, 0, seed, 1, 1.1); pediment(M, X + 0.24, 0.62, 0.22, seed, q.gable === 'arc'); });
  }
}
/** Rundfenster mit tiefem Rahmen und Buntglas; Ursprung = Mitte. */
export function oculus(M: Marmor, R: number, seed: number, k = 0, big = false) {
  const { b, m, G } = M, wide = Math.min(0.42, R * 0.4);
  roseGlass(G, R, 0.02, big ? GLASS_CELL.rose : GLASS_CELL.star, 28);
  const ring = (p: P2[], c: (i: number) => THREE.Color, n = big ? 32 : 22) => b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.stone, p, n, (_a, i) => c(i)));
  if (b.far) { ring([[R + wide, 0.02], [R + wide, 0.12], [R + wide * 0.5, 0.12]], () => verde(seed), 36); ring([[R + wide * 0.5, 0.14], [R, 0.14], [R, 0.03]], () => white(seed), 36); return; }
  ring([[R + wide, 0], [R + wide, 0.08], [R + wide * 0.86, 0.09], [R + wide * 0.82, 0.05]], () => white(seed)); ring([[R + wide * 0.82, 0.05], [R + wide * 0.42, 0.05]], () => verde(seed));
  ring([[R + wide * 0.42, 0.05], [R + wide * 0.38, 0.17], [R + wide * 0.18, 0.19], [R + 0.01, 0.12], [R - 0.03, 0.02]], () => white(seed + 1));
  const n = Math.max(12, Math.round(R * 18)); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = R + wide * 0.62; b.within(frame(v3(Math.sin(a) * q, Math.cos(a) * q, 0.056), 0, 0, -a), () => b.quad(m.stone, v3(0, -wide * 0.15, 0), v3(wide * 0.1, 0, 0), v3(0, wide * 0.15, 0), v3(-wide * 0.1, 0, 0), i % 2 ? rosa(i) : white(i))); }
  // Sprossen
  const spokes = big ? 12 : 8, at = (a: number, r: number) => v3(Math.cos(a) * r, Math.sin(a) * r, 0.05); for (let i = 0; i < spokes; i++) { const a = ((i + k * 0.5) / spokes) * TAU; b.beam(m.stone, at(a, R * 0.3), at(a, R), 0.03 + R * 0.02, 0.05, white(seed), { bevel: 0, ends: false, up: v3(0, 0, 1) }); }
  for (const r of big ? [0.3, 0.68] : [0.3]) b.tube(m.stone, range(0, TAU, big ? 28 : 18).map((a) => at(a, R * r)), [0.025 + R * 0.013], white(seed), 4);
}

// ── Pilaster, Säulen, Giebel ────────────────────────

/** Kapitell mit zwei Blattreihen und Eckvoluten; Ursprung = Mitte unten, `r` = Halbmesser des Schafts, `flat` = vor einer Wand. */
export function capital({ b, m }: Marmor, r: number, h: number, seed: number, flat = false, mat = m.stone, tone = white(seed)) {
  const top = r * 1.5;
  if (b.far) { b.within(frame(v3(0, 0, 0), flat ? 0 : TAU / 8), () => b.beam(mat, v3(0, 0, 0), v3(0, h, 0), r * 2, r * 2, tone, { w1: top * 2, h1: top * 2, up: v3(0, 0, 1) })); return; }
  b.lathe(mat, [[r * 1.0, -h * 0.06], [r * 1.12, -h * 0.03], [r * 1.0, 0], [r * 0.98, h * 0.4], [r * 1.12, h * 0.75], [r * 1.35, h * 0.86]], flat ? 8 : 14, () => tone);
  const leaf = (a: number, y: number, l: number, w: number) => { if (flat && Math.cos(a) < 0.1) return; b.tube(mat, flat ? [pol(a, r * 1.0, y), pol(a, r * 1.2, y + l * 0.7), pol(a, r * 1.5, y + l * 0.86)] : [pol(a, r * 0.98, y), pol(a, r * 1.12, y + l * 0.55), pol(a, r * 1.36, y + l * 0.95), pol(a, r * 1.5, y + l * 0.82)], flat ? [w, w, w * 0.4] : [w, w * 1.1, w * 0.8, w * 0.35], tone, flat ? 3 : 4, 0.5); };
  for (let i = 0; i < 8; i++) { leaf((i / 8) * TAU, 0, h * 0.42, r * 0.34); leaf(((i + 0.5) / 8) * TAU, h * 0.2, h * 0.5, r * 0.32); }
  for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 4) * TAU; if (flat && Math.cos(a) < 0) continue; b.blob(m.gold, pol(a, r * 1.55, h * 0.76), r * 0.24, r * 0.24, r * 0.24, gilt(), i, 1, 0, flat ? 6 : 7, flat ? 3 : 4); }
  b.slab(mat, -top, top, h * 0.86, h, flat ? -r * 0.4 : -top, top, tone, { bev: 0.015, under: true });
}
/** Säule mit Sockel und Blattkapitell; `H` = Gesamthöhe. */
export function column(M: Marmor, x: number, z: number, y: number, H: number, r: number, seed: number, shaft: THREE.Color = white(seed), mat = M.m.stone) {
  const { b } = M, cap = r * 2.3, foot = r * 0.95, w = white(seed), slim = r < 0.12, N = slim ? 9 : 16;
  b.within(frame(v3(x, y, z)), () => {
    if (b.far) b.lathe(mat, [[r * 1.3, 0], [r * 1.3, foot], [r, foot], [r * 0.86, H - cap]], 18, (_a, k) => (k < 2 ? w : shaft));
    else {
      b.slab(mat, -r * 1.42, r * 1.42, 0, foot * 0.36, -r * 1.42, r * 1.42, w, { bev: 0.012 });
      b.lathe(mat, [[r * 1.38, foot * 0.36], [r * 1.42, foot * 0.5], [r * 1.36, foot * 0.62], [r * 1.14, foot * 0.7], [r * 1.12, foot * 0.8], [r * 1.22, foot * 0.88], [r * 1.18, foot], [r * 1.02, foot * 1.04]].filter((_, i) => !slim || i % 2 === 1) as P2[], N, () => w);
      const T = H - cap - foot; b.lathe(mat, (slim ? [0, 0.4, 1] : [0, 0.33, 0.66, 0.97, 0.975, 1]).map((k): P2 => [r * (1 - 0.15 * Math.max(0, k - 0.3) / 0.7) + (k > 0.97 ? 0.012 : 0), foot + T * k]), N, () => shaft, 1.4);
    }
    b.within(frame(v3(0, H - cap, 0)), () => capital(M, r * 0.86, cap, seed, slim, mat, w));
  });
}
/** Pilaster vor der Wand: Breite `w`, Vorsprung `d`; mit eingelegtem Feld. */
export function pilaster(M: Marmor, x: number, y: number, H: number, w: number, d: number, seed: number, o: { plain?: boolean; stripes?: boolean } = {}) {
  const { b, m } = M, c = white(seed), cap = w * 0.95, r = w / 2;
  b.within(frame(v3(x, y, 0)), () => {
    if (o.stripes) { const n = Math.max(2, Math.round(H / (b.far ? 0.9 : 0.3))); for (let i = 0; i < n; i++) b.slab(m.stone, -r, r, (i / n) * H, ((i + 1) / n) * H, -0.02, d, i % 2 ? verde(seed + i) : white(seed + i), { bev: 0 }); return; }
    b.slab(m.stone, -r, r, 0, H - cap, -0.02, d, c, { bev: 0, low: 0.95 });
    b.slab(m.stone, -r * 1.2, r * 1.2, 0, w * 0.42, -0.02, d + r * 0.2, white(seed + 1), { bev: b.far ? 0 : 0.03 });
    if (!o.plain) b.within(frame(v3(0, 0, d)), () => panel(M, -r * 0.72, r * 0.72, w * 0.62, H - cap - w * 0.2, 'plain', seed));
    if (b.far) { b.slab(m.stone, -r * 1.25, r * 1.25, H - cap, H, -0.02, d + r * 0.25, white(seed + 2), { bev: 0 }); return; }
    b.slab(m.stone, -r * 0.96, r * 0.96, H - cap, H - cap * 0.14, -0.02, d, c, { bev: 0 }); b.slab(m.stone, -r * 1.3, r * 1.3, H - cap * 0.14, H, -0.02, d + r * 0.32, c, { bev: 0.012, under: true }); b.slab(m.stone, -r * 1.06, r * 1.06, H - cap - 0.05, H - cap, -0.02, d + 0.03, c, { bev: 0, under: true });
    for (const [k, lift] of [[-0.62, 0], [0, 0], [0.62, 0], [-0.32, 0.3], [0.32, 0.3]] as const) b.tube(m.stone, [v3(k * r, H - cap * (1 - lift), d), v3(k * r, H - cap * (0.68 - lift), d + r * 0.1), v3(k * r * 1.1, H - cap * (0.48 - lift * 0.9), d + r * 0.3)], [r * 0.24, r * 0.26, r * 0.12], c, 4, 0.55);
    for (const s of [-1, 1]) b.blob(m.gold, v3(s * r * 1.05, H - cap * 0.27, d + r * 0.14), r * 0.24, r * 0.24, r * 0.16, gilt(), seed, 1, 0, 7, 4);
  });
}
/** Giebel über der halben Breite `d`; Ursprung = Mitte auf dem Gesims, `T` = Vorsprung; `arc` = Segmentbogen. `relief` füllt das Feld. */
export function pediment(M: Marmor, d: number, rise: number, T: number, seed: number, arc = false, relief?: () => void) {
  const { b, m } = M, n = arc ? (b.far ? 4 : 10) : 2, R = (d * d + rise * rise) / (2 * rise), top = (x: number) => (arc ? Math.sqrt(Math.max(0, R * R - x * x)) - R + rise : rise * (1 - Math.abs(x) / d)), xs = range(-d, d, n), t = Math.min(0.2, rise * 0.24);
  for (let i = 0; i < n; i++) {
    const a = xs[i], c = xs[i + 1], P = [v3(a, 0, T * 0.4), v3(c, 0, T * 0.4), v3(c, top(c), T * 0.4), v3(a, top(a), T * 0.4)], e = v3(0, 0, 1);
    for (const k of [0, 1, 2, 0, 2, 3]) b.vertex(m.stone, P[k], e, P[k].x / 1.6, P[k].y / 1.6, relief ? verde(seed) : rosa(seed));
    const p = v3(a, top(a) + t * 0.1, 0), q = v3(c, top(c) + t * 0.1, 0), D = q.clone().sub(p).normalize(), up = v3(-D.y, D.x, 0), L = p.distanceTo(q), at = (k: number, u: number, z: number) => p.clone().addScaledVector(D, k * L).addScaledVector(up, u).setZ(z);
    const S: P2[] = b.far ? [[-t * 0.5, T * 0.4], [t * 0.5, T], [t * 0.5, -0.3]] : [[-t * 0.5, T * 0.4], [-t * 0.5, T * 0.7], [0, T * 0.8], [t * 0.3, T], [t * 0.5, T], [t * 0.5, -0.3]];
    for (let k = 0; k < S.length - 1; k++) b.quad(m.stone, at(0, S[k][0], S[k][1]), at(1, S[k][0], S[k][1]), at(1, S[k + 1][0], S[k + 1][1]), at(0, S[k + 1][0], S[k + 1][1]), white(seed + i), 1.5);
  }
  if (relief) b.within(frame(v3(0, 0, T * 0.4)), relief);
}

// ── Balustrade, Kugel, Kreuz ────────────────────────

/** Balustrade von p nach q (Außenseite rechts der Laufrichtung p→q bei Blick von oben … nach +Z gesehen links nach rechts). */
export function balustrade({ b, m }: Marmor, p: V, q: V, h: number, seed: number, o: { posts?: boolean | 'end'; gap?: number } = {}) {
  const len = p.distanceTo(q), d = q.clone().sub(p).normalize(), out = d.clone().cross(v3(0, 1, 0)), n = Math.max(1, Math.round(len / (o.gap ?? 0.3)));
  b.within(new THREE.Matrix4().makeBasis(d, v3(0, 1, 0), out).setPosition(p.clone().lerp(q, 0.5)), () => {
    b.slab(m.stone, -len / 2, len / 2, h - 0.13, h, -0.13, 0.13, white(seed), { bev: 0.03, under: true }); b.slab(m.stone, -len / 2, len / 2, 0, 0.12, -0.12, 0.12, white(seed + 1), { bev: 0.02 });
    if (b.far) { for (const f of [1, -1]) b.within(frame(v3(0, 0, 0), f > 0 ? 0 : Math.PI), () => b.quad(m.stone, v3(-len / 2, 0.1, 0.02), v3(len / 2, 0.1, 0.02), v3(len / 2, h - 0.1, 0.02), v3(-len / 2, h - 0.1, 0.02), new THREE.Color(0xd8cfbd))); }
    else for (let i = 0; i < n; i++) b.within(frame(v3(lerp(-len / 2, len / 2, (i + 0.5) / n), 0.12, 0)), () => { const H = h - 0.25; b.lathe(m.stone, [[0.045, 0], [0.03, H * 0.15], [0.075, H * 0.38], [0.026, H * 0.78], [0.045, H]], 6, () => white(seed + i)); });
    if (o.posts !== false) for (const s of o.posts === 'end' ? [1] : [-1, 1]) { b.slab(m.stone, (s * len) / 2 - 0.15, (s * len) / 2 + 0.15, 0, h + 0.05, -0.16, 0.16, white(seed + 5 + s), { bev: 0.03 }); }
  });
}
/** Vergoldete Kugel auf Hals, darüber auf Wunsch ein Kreuz; Ursprung = Fuß. */
export function orb({ b, m }: Marmor, at: V, r: number, cross = 0) {
  const c = gilt();
  b.within(frame(at), () => {
    b.lathe(m.gold, [[r * 0.62, 0], [r * 0.3, r * 0.3], [r * 0.24, r * 0.6]], 9, () => c);
    b.within(frame(v3(0, r * 1.45, 0)), () => b.lathe(m.gold, range(-Math.PI / 2, Math.PI / 2, b.far ? 4 : r > 0.3 ? 10 : 7).map((a): P2 => [Math.max(0.001, Math.cos(a) * r), Math.sin(a) * r]), b.far ? 21 : r > 0.3 ? 20 : 14, () => c));
    if (!cross) return;
    const y = r * 2.4; b.beam(m.gold, v3(0, y, 0), v3(0, y + cross, 0), cross * 0.1, cross * 0.08, c, { bevel: 0 }); b.beam(m.gold, v3(-cross * 0.33, y + cross * 0.64, 0), v3(cross * 0.33, y + cross * 0.64, 0), cross * 0.1, cross * 0.08, c, { bevel: 0 });
    if (!b.far) for (const [x, h] of [[-0.33, 0.64], [0.33, 0.64], [0, 1]]) b.blob(m.gold, v3(x * cross, y + h * cross, 0), cross * 0.09, cross * 0.09, cross * 0.07, c, 1, 1, 0, 7, 4);
  });
}
/** Strahlende Sonne ohne Gesicht (Vorbild: Giebel von Santa Maria Novella); Ursprung = Mitte. */
export function sun({ b, m }: Marmor, r: number, z: number) {
  const c = gilt(), n = 16, at = (a: number, q: number, o = 0) => v3(Math.sin(a) * q, Math.cos(a) * q, z + o);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, w = 0.15, L = i % 2 ? r : r * 1.35; b.tri(m.gold, at(a - w, r * 0.5), at(a, r * 0.4, 0.05), at(a, L), c); b.tri(m.gold, at(a, r * 0.4, 0.05), at(a + w, r * 0.5), at(a, L), c.clone().multiplyScalar(0.86)); }
  b.within(frame(v3(0, 0, z), 0, Math.PI / 2), () => b.lathe(m.gold, [[r * 0.56, 0], [r * 0.54, 0.06], [r * 0.46, 0.05], [r * 0.4, 0.09], [r * 0.2, 0.13], [0.001, 0.14]], 20, () => c));
}
/** Bronzetür mit vergoldeten Bildfeldern (Vorbild: Paradiespforte in Florenz); Ursprung = Bandseite unten, Blatt läuft nach +X. */
export function giltDoor({ b, m }: Marmor, w: number, h: number, rows: number, seed: number) {
  const br = new THREE.Color(0xb98548), c = gilt(), e = 0.09;
  b.slab(m.bronze, 0, w, 0, h, -0.07, 0, br, { bev: 0.01, under: true });
  for (const f of [1, -1]) b.within(f > 0 ? frame(v3(0, 0, 0.002)) : frame(v3(w, 0, -0.072), Math.PI), () => {
    for (let j = 0; j < rows; j++) {
      const y0 = lerp(e, h - e, j / rows) + 0.03, y1 = lerp(e, h - e, (j + 1) / rows) - 0.03;
      strip({ b, m } as Marmor, e, w - e, y0, y1, 0.035, 0.022, c, m.gold); b.quad(m.gold, v3(e + 0.03, y0 + 0.03, 0.006), v3(w - e - 0.03, y0 + 0.03, 0.006), v3(w - e - 0.03, y1 - 0.03, 0.006), v3(e + 0.03, y1 - 0.03, 0.006), c.clone().multiplyScalar(0.72));
      if (f < 0) continue;
      // Kleine Szene: Baum, Hügel und zwei bis drei Gestalten
      const H = y1 - y0, W = w - e * 2, id = seed + j * 17, bx = e + W * (0.25 + hash01(id) * 0.5);
      b.blob(m.gold, v3(e + W * 0.5, y0 + 0.05, 0.004), W * 0.38, H * 0.14, 0.03, c, id, 1, 0, 8, 3);
      b.beam(m.gold, v3(bx, y0 + 0.08, 0.015), v3(bx, y0 + H * 0.6, 0.015), 0.025, 0.02, c, { bevel: 0 }); b.blob(m.gold, v3(bx, y0 + H * 0.68, 0.01), W * 0.13, H * 0.17, 0.035, c, id + 1, 1, 0.1, 7, 4);
      for (let k = 0; k < 3; k++) { const x = e + W * (0.18 + k * 0.3 + hash01(id + k) * 0.06), s = H * (0.34 + hash01(id + k + 5) * 0.1); if (Math.abs(x - bx) < W * 0.1) continue; b.blob(m.gold, v3(x, y0 + 0.08 + s * 0.45, 0.012), s * 0.16, s * 0.46, 0.035, c, id + k, 1, 0, 5, 3); b.blob(m.gold, v3(x, y0 + 0.08 + s * 1.02, 0.02), s * 0.13, s * 0.15, 0.03, c, id + k, 1, 0, 5, 3); }
    }
  });
}

// ── Achteckkuppel ───────────────────────────────────

export interface Shell { /** Umkreis am Fuß und oben. */ R: number; r: number; /** Umkreis und Höhe am Winkel `t` (0 = Fuß, 1 = oben). */ at: (t: number) => P2; rise: number; len: number }
/** Spitzbogige Kuppelform wie in Florenz (Bogenradius = 4/5 des Durchmessers). */
export function shell(R: number, r: number): Shell {
  const rho = 1.6 * R, c = 0.6 * R, end = Math.acos((r + c) / rho), at = (t: number): P2 => [rho * Math.cos(end * t) - c, rho * Math.sin(end * t)];
  return { R, r, at, rise: at(1)[1], len: rho * end };
}
const COS = Math.cos(Math.PI / 8), SIN = Math.sin(Math.PI / 8);
/** Eine Kuppelseite aus Ziegeln; Ursprung = Kuppelmitte am Fuß, Seite nach +Z. `n` Seiten des Vielecks (8). */
export function shellTiles({ b, m }: Marmor, s: Shell, seed: number, size = 0.32, keep: (p: V) => boolean = () => true) {
  const rows = b.far ? 9 : Math.round(s.len / (size * 0.9)), P = (t: number, u: number, lift: number) => { const [r, y] = s.at(t), e = 1e-3, [r2, y2] = s.at(t + e), n = v3(0, -(r2 - r) * COS, y2 - y).normalize(); return { p: v3(u * r * SIN, y, r * COS).addScaledVector(n, lift), n }; };
  if (!b.far) for (let j = 0; j < 14; j++) { if (!keep(P((j + 0.5) / 14, 0, 0).p)) continue; const A = P(j / 14, -1, -0.02).p, B = P(j / 14, 1, -0.02).p, C = P((j + 1) / 14, 1, -0.02).p, D = P((j + 1) / 14, -1, -0.02).p; b.quad(m.clay, A, B, C, D, new THREE.Color(0x8e4a32)); }
  for (let j = 0; j < rows; j++) {
    const t0 = j / rows, t1 = Math.min(1, (j + (b.far ? 1 : 1.22)) / rows), wide = 2 * s.at(t0)[0] * SIN, N = Math.max(1, Math.round(wide / (b.far ? 1.5 : size))) + (b.far ? 0 : 1), cut = (k: number) => clamp((k - (b.far ? 0 : (j % 2) * 0.5)) / (N - (b.far ? 0 : 1)), 0, 1) * 2 - 1;
    for (let i = 0; i < N; i++) {
      const u = cut(i), v = cut(i + 1), id = seed + j * 61 + i * 7; if (v - u < 1e-3 || !keep(P((t0 + t1) / 2, (u + v) / 2, 0).p)) continue;
      const c = pick(COTTO, id).multiplyScalar(0.94 + 0.13 * soft(u * 4 + seed + 9, j * 0.4 + 5, 91)), z = b.far ? 0.03 : 0.05 + hash01(id + 1) * 0.014;
      const A = P(t0, u, z), B = P(t0, v, z), C = P(t1, v, 0.01), D = P(t1, u, 0.01), put = (q: { p: V; n: V }, k: number) => b.vertex(m.clay, q.p, A.n, q.p.x * 1.2 + hash01(id), q.p.y * 1.2, c, k);
      if (b.far) { put(A, 1); put(B, 1); put(C, 0.97); put(A, 1); put(C, 0.97); put(D, 0.97); continue; }
      // Biberschwanz: unten leicht spitz, damit die Reihen aus der Nähe lebendig wirken
      const M = P(t0 - 0.16 / rows, (u + v) / 2, z + 0.004), g = 0.012 / Math.max(0.3, s.at(t0)[0] * SIN), A2 = P(t0, u + g, z), B2 = P(t0, v - g, z);
      put(A2, 1); put(M, 1.04); put(B2, 1); put(A2, 1); put(B2, 1); put(C, 0.68); put(A2, 1); put(C, 0.68); put(D, 0.68);
      for (const [p, q] of [[A2, M], [M, B2]] as const) b.quad(m.clay, p.p.clone().addScaledVector(A.n, -0.045), q.p.clone().addScaledVector(A.n, -0.045), q.p, p.p, c, 0.8, [0, 0], [0.5, 0.62]);
    }
  }
}
/** Marmorrippe an der Kuppelkante, Ebene +Z; Ursprung = Kuppelmitte am Fuß. */
export function shellRib({ b, m }: Marmor, s: Shell, w0: number, w1: number, h: number, seed: number, keep: (p: V) => boolean = () => true) {
  const n = b.far ? 7 : 20, S: P2[] = b.far ? [[-0.5, -0.2], [-0.5, 1], [0.5, 1], [0.5, -0.2]] : [[-0.5, -0.3], [-0.5, 0.55], [-0.34, 0.66], [-0.3, 1], [0.3, 1], [0.34, 0.66], [0.5, 0.55], [0.5, -0.3]];
  const at = (t: number, [x, o]: P2) => { const [r, y] = s.at(t), [r2, y2] = s.at(t + 1e-3), e = v3(0, -(r2 - r), y2 - y).normalize(), w = lerp(w0, w1, t); return v3(x * w, y, r).addScaledVector(e, o * h * lerp(1, 0.75, t)); };
  for (let i = 0; i < n; i++) if (keep(at((i + 0.5) / n, [0, 0]))) for (let k = 0; k < S.length - 1; k++) b.quad(m.stone, at(i / n, S[k + 1]), at(i / n, S[k]), at((i + 1) / n, S[k]), at((i + 1) / n, S[k + 1]), white(seed + i), 1.5);
}
/** Führt `fn` für jede der acht Seiten aus: Ursprung = Mitte der Seite in Höhe `y`, Blick nach außen; `R` = Umkreis. */
export function eightSides(b: Marmor['b'], c: V, R: number, y: number, fn: (w: number, k: number) => void, only: number[] = [0, 1, 2, 3, 4, 5, 6, 7]) {
  for (const k of only) { const a = (k * TAU) / 8; b.within(frame(pol(a, R * COS, y).add(c), a), () => fn(2 * R * SIN, k)); }
}
export const OCT = Math.tan(Math.PI / 8);
