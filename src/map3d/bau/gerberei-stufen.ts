// Gerberei, Ausbaustufen 2–5 (s_tannery): Unter einem Portal heben Haken alle Häute zugleich aus den Becken, fahren ein Becken weiter und tauchen sie
// wieder ein: Kalk macht sie hell, Eichenlohe braun, die Farbe rot (ab Stufe 4 dazwischen klares Wasser). Links rollt eine rohe Haut aus dem Vorrat und
// rollt sich ab, rechts rollt sich das fertige Leder auf und läuft in die Kiste. Vorn rechts mahlt der Kollergang die Eichenrinde, hinten rechts steht
// der Räucherturm, hinten links die offene Halle voller Leder. Mit jeder Stufe mehr und größere Becken. Meter (Platz 5,1 bis 7 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import * as A from './antike';
import * as B from './bronze';
import { addSoftSmoke } from './effekte';
import { swarm } from './esse';
import { cycle, poolMaterial, track } from './fliessen';
import { fitting } from './grube-stufen';
import { besidePier, FLOOR, house, light, lightFire, pier, way, type House } from './haus-stufen';
import { hash01, type BauKit } from './kit';
import { stoneOf } from './krieger-stufen';
import { style } from './land-stufen';
import { hideRoll, hungSheet, stretchFrame } from './leder';
import { kilnFire } from './ofen';
import { kiln, mouthFire, rimOf, ventTop, type Kiln } from './ofen-stufen';
import { BLUE as REN_BLUE } from './renaissance';
import { kitSwarm, type Kits, type Stages, type StageSpec } from './stufen';
import { frame, pol, range, shade, v3, type V } from './teile';
import { dressYard, ROPE, yard } from './urzeit';
import { bar, basin, flywheel, liquid, post, timber } from './werk-stufen';
import { wheelOf } from './lager-stufen';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße je Stufe ───────────────────────────────────

const LIME = 0xf3ead6, BARK = 0x8a4a24, RED = 0xb5432a, WATER = 0x6f9ca6;
/** `P` = Abstand der Becken, `pits` = Farben der Brühen, `tones` = Farbe der Haut nach jedem Becken, `tw` = Räucherturm [x, z, Halbmesser]. */
const Q = [
  { R: 4.95, P: 1.2, pits: [LIME, BARK, RED], tones: [0xe8c79a, 0xfaf4e6, 0xb87440, 0xc24a2c], hall: { x: -0.95, w: 3.9, d: 1.45, H: 3.1, bays: 3 }, tw: [2.55, -2.45, 0.95] },
  { R: 5.6, P: 1.36, pits: [LIME, BARK, RED], tones: [0xe8c79a, 0xfaf4e6, 0xb87440, 0xc24a2c], hall: { x: -1.05, w: 4.5, d: 1.65, H: 3.5, bays: 3 }, tw: [2.95, -2.75, 1.1] },
  { R: 6.2, P: 1.26, pits: [LIME, BARK, WATER, RED], tones: [0xe8c79a, 0xfaf4e6, 0xb87440, 0xc98a54, 0xc24a2c], hall: { x: -1.15, w: 5.2, d: 1.85, H: 3.4, bays: 3, up: 1.0 }, tw: [3.3, -3.0, 1.22] },
  { R: 6.8, P: 1.42, pits: [LIME, BARK, WATER, 0x2f5fa8], tones: [0xe8c79a, 0xfaf4e6, 0xb87440, 0xc98a54, 0x4674bc], hall: { x: -1.25, w: 5.9, d: 2.05, H: 3.4, bays: 5, up: 1.6 }, tw: [3.65, -3.3, 1.35] },
] as const;
const q = (T: number) => Q[T - 2];
const Z = 0.7, RIM = 0.92, REST = RIM + 0.055, HANG = 0.78, UP = 0.95, DEEP = 0.62;
/** Plätze: 0 = Bock links, dann die Becken, zuletzt der Bock rechts. */
const S = (T: number) => q(T).pits.length + 2, stationX = (T: number, i: number) => (i - (S(T) - 1) / 2) * q(T).P;
const inner = (T: number) => q(T).P - 0.36, wide = (T: number) => inner(T) - 0.08, RAIL = 3.05;
const PX = (T: number) => stationX(T, S(T) - 1) + q(T).P / 2 + 0.12;

// ── Ablauf ──────────────────────────────────────────

const STEP = 15;
const u = (t: number) => cycle(t, STEP);
/** Hub und Weg des Hakenbalkens; `carry` = solange die Häute an den Haken hängen. */
const lift = (t: number) => track(u(t), [[0.4, 0], [2.4, 1], [5.2, 1], [7.2, 0], [7.9, 0], [9.4, 1], [12.0, 1], [13.8, 0]]);
const shift = (t: number) => track(u(t), [[2.4, 0], [5.2, 1], [9.4, 1], [12.0, 0]]);
const carry = (t: number) => u(t) < 7.5;
/** Rohe Rolle kommt (5,4–7,2), rollt sich ab (7,2–9,2); fertige rollt sich auf (8,2–10,4) und läuft in die Kiste (10,4–12). */
const come = (t: number) => clamp((u(t) - 5.4) / 1.8, 0, 1), unroll = (t: number) => smoothstep(u(t), 7.2, 9.2), rollUp = (t: number) => smoothstep(u(t), 8.2, 10.4), leave = (t: number) => clamp((u(t) - 10.4) / 1.6, 0, 1);
const RR = 0.13, IN = 1.15;
/** Weg der Rolle auf den schrägen Leisten: Vorrat hinten oben → Bock, Bock → Kiste hinten unten. */
const inAt = (T: number, k: number): V => v3(stationX(T, 0), REST + 0.52 * (1 - k), Z - IN * (1 - k));
const outAt = (T: number, k: number): V => v3(stationX(T, S(T) - 1), REST - 0.4 * k - (k > 0.86 ? (k - 0.86) * 1.6 : 0), Z - (IN + 0.05) * k);

function moving(T: number): NonNullable<StageSpec['moving']> {
  const n = style(T), m = S(T) - 1, x0 = stationX(T, 0), P = q(T).P, L = (m - 1) * P, beamY = REST + 0.34, mid = x0 + L / 2, holds = [mid - L * 0.32, mid + L * 0.32], wx = -PX(T) - 0.24, wr = 0.42 + T * 0.03, mill = millAt(T);
  return [
    { name: 'laufkatze', at: v3(mid, RAIL, Z), move: (o, t) => { o.position.x = shift(t) * P; }, build: (k) => { const [met, mc] = fitting(k, n); k.b.block(k.x.m.wood, 0, -0.17, 0, L * 0.64 + 0.4, 0.12, 0.14, timber(n, 2), 'x', 0.12); for (const h of holds) { const X = h - mid; for (const s of [-1, 1]) k.b.block(met, X, 0, s * 0.125, 0.2, 0.36, 0.03, mc, 'y', 0.1); for (const e of [-1, 1]) k.b.within(frame(v3(X + e * 0.08, 0.125, 0), 0, Math.PI / 2), () => k.b.lathe(met, [[0.001, -0.11], [0.05, -0.11], [0.05, 0.11], [0.001, 0.11]], k.far ? 9 : 14, () => mc)); } } },
    ...holds.map((h, i): NonNullable<StageSpec['moving']>[number] => ({ name: `hubseil${i}`, at: v3(h, RAIL - 0.23, Z), move: (o, t) => { o.position.x = shift(t) * P; o.scale.y = RAIL - 0.23 - (beamY + 0.05 + lift(t) * UP); }, build: (k) => k.b.tube(k.t.m.rope, [v3(0, 0, 0), v3(0, -1, 0)], [k.far ? 0.03 : 0.02], new THREE.Color(ROPE), 6) })),
    { name: 'hakenbalken', at: v3(mid, beamY, Z), move: (o, t) => { o.position.set(shift(t) * P, lift(t) * UP, 0); }, build: (k) => { const [met, mc] = fitting(k, n); k.b.block(k.x.m.wood, 0, 0, 0, L + wide(T) + 0.2, 0.1, 0.11, timber(n, 5), 'x', 0.12); for (const e of [-1, 1]) k.b.block(met, e * (L + wide(T) + 0.2) * 0.5, 0, 0, 0.06, 0.12, 0.13, mc, 'x', 0.1);
      for (let i = 0; i < m; i++) for (const s of [-1, 1]) { const X = i * P - L / 2 + s * (wide(T) / 2 + 0.055); k.b.tube(met, [v3(X, -0.04, 0), v3(X, -0.24, 0.0), v3(X, -0.3, 0.06), v3(X, -0.4, 0.045), v3(X, -0.395, -0.015), v3(X, -0.36, -0.045)], [0.02], mc, 6); } } },
    { name: 'winde', at: v3(wx, 1.35, Z), move: (o, t) => { o.rotation.x = (lift(t) * UP) / 0.12; }, build: (k) => { flywheel(k, n, wr, 0.09, 6, 18000, -1); const [met, mc] = fitting(k, n); k.b.within(frame(v3(0.09, 0, 0), 0, 0, Math.PI / 2), () => k.b.lathe(met, [[0.15, -0.05], [0.12, -0.03], [0.12, 0.03], [0.15, 0.05]], k.far ? 12 : 16, () => mc)); } },
    // Kollergang: Läuferstein rollt um den Königsbaum
    { name: 'koller', at: mill, move: (o, t) => { o.rotation.y = -t * 0.55; }, build: (k) => { const r = MILL(T), [met, mc] = fitting(k, n); k.b.block(k.x.m.wood, 0, 1.0, 0, 0.17, 0.95, 0.17, timber(n, 7), 'y', 0.12); k.b.block(met, 0, 1.49, 0, 0.2, 0.06, 0.2, mc, 'y', 0.1); bar(k, n, v3(-r * 0.75, 0.42 + r * 0.52, 0), v3(r * 1.5, 0.42 + r * 0.52, 0), 0.09, 18010); bar(k, n, v3(0, 1.32, 0), v3(r * 1.35, 0.46 + r * 0.52, 0), 0.06, 18011); for (const e of [-1, 1]) { const a = v3(-r * 0.55, 0.44, e * 0.02 + (e > 0 ? 0.1 : -0.1)); k.b.beam(k.x.m.wood, v3(0, 0.62, 0), a, 0.05, 0.05, timber(n, 8), { bevel: 0.1 }); } } },
    ...(T > 3 ? [0, 1] : [0]).map((i): NonNullable<StageSpec['moving']>[number] => ({ name: `laeufer${i}`, at: mill, move: (o, t) => { o.rotation.y = -t * 0.55 + i * Math.PI; }, build: (k) => { const r = MILL(T); k.b.within(frame(v3(r * 0.6, 0.42 + r * 0.52, 0)), () => runner(k, r * 0.52, 0.2 + T * 0.015, 18020 + i)); } })),
  ];
}
/** Läuferstein, Achse X. */
function runner(k: Kits, r: number, w: number, seed: number) { const { b, far } = k; b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(k.t.m.stone, [[0.001, -w / 2], [r - 0.03, -w / 2], [r, -w / 2 + 0.03], [r, w / 2 - 0.03], [r - 0.03, w / 2], [0.001, w / 2]], far ? 18 : 32, (a, i) => shade(0xcdbb9e, seed + Math.floor(a * 3) + i, 0.1))); }
const MILL = (T: number) => 0.68 + T * 0.07, millAt = (T: number) => pol(0.93, q(T).R - MILL(T) - 0.55, 0);

// ── Festes ──────────────────────────────────────────

function machine(k: Kits, T: number) {
  const { b, x, t, far } = k, n = style(T), { pits } = q(T), { mat, c } = stoneOf(k, n), [met, mc] = fitting(k, n), X = PX(T), last = S(T) - 1;
  pits.forEach((_, i) => b.within(frame(v3(stationX(T, i + 1), 0, Z)), () => { basin(k, n, inner(T), DEEP, RIM, 18100 + i * 60, 0.15, 0xa8906c); for (const s of [-1, 1]) b.block(met, s * (inner(T) / 2 + 0.075), RIM + 0.012, 0, 0.08, 0.025, 0.2, mc, 'z', 0.1); }));
  // Portal mit Laufschiene
  for (const s of [-1, 1]) { post(k, n, s * X, Z, RAIL - 0.09, 18300 + s, 0.17, false); b.slab(mat, s * X - 0.3, s * X + 0.3, 0, 0.14, Z - 0.3, Z + 0.3, c(s), { bev: 0.04 }); for (const e of [-1, 1]) bar(k, n, v3(s * X, 0.14, Z + e * 0.62), v3(s * X, 1.5, Z + e * 0.07), 0.1, 18304 + e + s); for (const e of [-1, 1]) b.slab(mat, s * X - 0.12, s * X + 0.12, 0, 0.16, Z + e * 0.64 - 0.12, Z + e * 0.64 + 0.12, c(e + 9), { bev: 0.03 }); }
  b.block(x.m.wood, 0, RAIL, Z, X * 2 + 0.5, 0.14, 0.14, timber(n, 9), 'x', 0.1); b.block(met, 0, RAIL + 0.072, Z, X * 2 + 0.4, 0.012, 0.09, mc, 'x', 0);
  for (const s of [-1, 1]) { bar(k, n, v3(s * X, RAIL - 0.6, Z), v3(s * (X - 0.42), RAIL - 0.07, Z), 0.09, 18310 + s); if (n === 3) B.horns(b, k.a.bronze, v3(s * X, RAIL + 0.08, Z), 0.5); else b.blob(k.a.m.gold, v3(s * (X + 0.3), RAIL, Z), 0.1, 0.11, 0.11, new THREE.Color(0xf0c050), 1, 1, 0, 12, 8); }
  // Winde am linken Pfosten, Seil über die Rolle
  const wx = -X - 0.24; b.beam(met, v3(wx - 0.12, 1.35, Z), v3(-X, 1.35, Z), 0.05, 0.05, mc, { bevel: 0.2 }); b.within(frame(v3(-X - 0.15, RAIL + 0.22, Z)), () => wheelOf(k, n, 0.12)); for (const s of [-1, 1]) b.block(met, -X - 0.15 + s * 0.07, RAIL + 0.16, Z, 0.025, 0.24, 0.07, mc, 'y', 0.1);
  b.tube(t.m.rope, [v3(wx + 0.09, 1.35, Z + 0.125), v3(-X - 0.15, RAIL + 0.2, Z + 0.13)], [0.018], new THREE.Color(ROPE), 6);
  // Böcke links und rechts mit schrägen Leisten, Vorrat und Kiste
  for (const [i, back] of [[0, true], [last, false]] as const) {
    const cx = stationX(T, i), w = wide(T) / 2 + 0.03, y1 = REST - 0.055, z1 = Z - IN + 0.16;
    for (const s of [-1, 1]) { const Xp = cx + s * w; post(k, n, Xp, Z + 0.07, y1 - 0.02, 18320 + i * 4 + s, 0.09, false); const slope = back ? 0.52 / IN : -0.4 / IN, near1 = v3(Xp, y1 - 0.01, Z + 0.13); bar(k, n, near1, v3(Xp, y1 - 0.01 - slope * (z1 - Z), z1), 0.07, 18330 + i * 4 + s, 0.06); b.block(met, Xp, y1 + 0.05, Z + 0.1, 0.075, 0.1, 0.03, mc, 'y', 0.1); }
    // Kasten hinter dem Bock
    const zc = Z - IN - 0.28, H = back ? 1.62 : 0.72, hw = wide(T) / 2 + 0.1, d = 0.36, gap = back ? REST + 0.24 : 9;
    b.slab(mat, cx - hw - 0.06, cx + hw + 0.06, 0, back ? 1.0 : 0.14, zc - d, zc + d, c(18340 + i), { bev: 0.03 });
    const plank = (xa: number, xb: number, ya: number, yb: number, za: number, zb: number, s: number) => b.slab(x.m.wood, xa, xb, ya, yb, za, zb, back ? timber(n, s) : shade(0xd2a268, s), { bev: 0.012, under: true }), y0 = back ? 1.0 : 0.14;
    plank(cx - hw - 0.05, cx + hw + 0.05, y0, H + (back ? 0.12 : 0), zc - d, zc - d + 0.06, 1); for (const s of [-1, 1]) plank(cx + s * (hw + 0.02) - 0.03, cx + s * (hw + 0.02) + 0.03, y0, H, zc - d + 0.06, zc + d - 0.06, 2 + s); plank(cx - hw - 0.05, cx + hw + 0.05, y0, back ? Math.min(H, gap - 0.05) - 0.12 : 0.44, zc + d - 0.06, zc + d, 5);
    for (const s of [-1, 1]) for (const e of [-1, 1]) b.block(met, cx + s * (hw + 0.04), (y0 + H) / 2, zc + e * (d - 0.03), 0.06, H - y0, 0.08, mc, 'y', 0.05);
    const base = back ? 1.0 : 0.14, col = back ? q(T).tones[0] : q(T).tones[last - 1]; for (let j = 0; j < 2; j++) for (let e = 0; e < 2; e++) if (!(back && j === 1 && e === 1)) hideRoll(t, frame(v3(cx, base + 0.02 + j * 0.21, zc + (e - 0.5) * 0.27)), wide(T) - 0.04, 0.125, col, 18350 + i * 9 + j * 3 + e);
  }
  // Kollergang: Teller aus Stein mit Rand, Rinde darin
  const M = millAt(T), r = MILL(T), sg = far ? 18 : 40; b.within(frame(M), () => { b.lathe(mat, [[r + 0.18, 0], [r + 0.18, 0.12], [r + 0.08, 0.16], [r + 0.08, 0.5], [r, 0.52], [r - 0.02, 0.4], [0.001, 0.4]], sg, (a, i) => c(18400 + i + Math.floor(a * 2))); b.lathe(t.m.stone, [[r - 0.02, 0.43], [r * 0.5, 0.415], [0.001, 0.45]], sg, (a) => shade(0xa8683c, Math.floor(a * 3), 0.12)); if (!far) for (let i = 0; i < 70; i++) { const p = pol(i * 2.4, r * 0.92 * Math.sqrt(hash01(i + 184)), 0.425); b.block(t.m.stone, p.x, p.y, p.z, 0.07, 0.014, 0.04, shade(0x9a5a34, i, 0.2), i % 2 ? 'x' : 'z', 0); } });
  // Stapel Eichenrinde daneben
  { const p = barkAt(T); b.within(frame(p, 0.4), () => { for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) { const X1 = (i - (3 - j) / 2) * 0.24; b.grid(t.m.bark, range(-0.42, 0.42, far ? 1 : 4), range(-1.2, 1.2, far ? 3 : 6), (z, a) => ({ p: v3(X1 + Math.sin(a) * 0.13, 0.02 + j * 0.12 + Math.cos(a) * 0.12, z), uv: [a * 0.2, z], c: shade(0xa87850, i + j * 4, 0.1) }), { flip: true }); } }); }
}
const barkAt = (T: number) => { const a = 0.93 + 0.42 - T * 0.012; return pol(a, q(T).R - 0.72, 0); };

const tower = (T: number): Kiln => { const r = q(T).tw[2]; return { r, h: 1.9 + T * 0.18, cap: r * 0.95, rv: 0.24 + T * 0.02, hv: 0.6 + T * 0.12, seed: 18500 + T * 30, mouths: [{ a: -0.35, w: 0.42 + T * 0.02, h: 0.95, y: 0.2, deep: r, T: 0.17, crest: T > 3 }], piers: [0.9, ...(T > 3 ? [2.4] : [])] }; };
const hallZ = (T: number) => -(q(T).R - q(T).hall.d / 2 - 0.92);
/** Offene Halle: an Stangen hängt gefärbtes Leder in zwei Reihen, darunter liegen Rollen. */
function hall(k: Kits, T: number) {
  const { b, x, t, far } = k, n = style(T), { hall: h } = q(T), y = FLOOR[n], D = h.d - 0.45, o: House = { ...h, seed: 18600 + T * 20, rise: n === 5 ? 1.2 : n === 4 ? 0.7 : 0.95, porch: D, blind: true, doors: [], arch: 0.86 }, cols = [0xb5432a, 0xd8a050, 0x9a5c30, 0x5f7f5a, 0x4674bc, 0xf0dcb4];
  b.within(frame(v3(h.x, 0, hallZ(T))), () => {
    house(k, n, o); const zb = h.d / 2 - D, bw = h.w / h.bays, top = h.H - y - (n === 3 ? 1.1 : 0.8);
    for (let i = 0; i < h.bays; i++) { const X = -h.w / 2 + (i + 0.5) * bw, W = bw / 2 - 0.24;
      for (const [j, z] of [zb + 0.2, zb + 0.66].entries()) { const Yh = y + Math.min(1.85, top) - j * 0.35; b.beam(x.m.wood, v3(X - W - 0.06, Yh, z), v3(X + W + 0.06, Yh, z), 0.07, 0.07, timber(n, i + j), { bevel: 0.25 }); for (const s of [-1, 1]) b.block(x.m.wood, X + s * (W + 0.02), y + (Yh - y) / 2, z, 0.07, Yh - y, 0.07, timber(n, i + s), 'y', 0.1); const N = W > 0.6 ? 2 : 1; for (let m = 0; m < N; m++) b.within(frame(v3(X + (N > 1 ? (m - 0.5) * W : 0), Yh, z)), () => hungSheet(t, 0.05, (W * 2) / N - 0.14, 0.62 + 0.12 * hash01(i + j * 3 + m), cols[(i * 2 + j * 3 + m) % 6], 18620 + i * 7 + j * 3 + m)); }
      if (!far) hideRoll(t, frame(v3(X, y + 0.01, zb + 0.44)), W * 1.6, 0.12, cols[(i + 2) % 6], 18660 + i); }
  });
}
/** Vorn links: Schabebaum mit Haut und Spannrahmen. */
const beamAt = (T: number) => pol(-0.72, q(T).R - 1.25, 0), framesAt = (T: number): Array<[V, number]> => { const { R } = q(T), a = (v: number) => pol(v, R - 0.75, 0); return T < 4 ? [[a(-1.16), 1.0]] : [[a(-1.06), 0.95], [a(-1.43), 1.25]]; };
function front(k: Kits, T: number) {
  const { b, t } = k, n = style(T), p = beamAt(T), { mat, c } = stoneOf(k, n);
  b.within(frame(p, 0.7), () => { b.slab(mat, -0.32, 0.32, 0, 0.62, -0.72, -0.44, c(18700), { bev: 0.03 }); t.log(v3(0, 0.17, 0.72), v3(0, 0.74, -0.6), 0.2, 0.22, { mat: t.m.wood, tint: shade(0xe0b47c, 3), seed: 18701, seg: 16, rings: 4 }); b.within(frame(v3(0, 0.51, 0.0), -Math.PI / 2, 0, 0).multiply(frame(v3(0, 0, 0), 0, 0, -0.41)), () => hungSheet(t, 0.225, 0.95, 0.55, 0xf2dcb4, 18702)); });
  framesAt(T).forEach(([at, ry], i) => stretchFrame(t, k.x, at, -ry, 1.15 + T * 0.05, 1.35 + T * 0.05, i ? [0xe8a878, 0xc86a48, 0xa84a30] : [0xf4e0b8, 0xe0bc88, 0xc89a64], 18710 + i));
}

const PIERS = (T: number) => { const { R } = q(T), r = R - 0.42; return [-1, 1].map((e) => { const x = e * 1.05; return v3(x, 0, Math.sqrt(r * r - x * x) - 0.05); }); };
const LAMPS = (T: number) => { const { R } = q(T); return [pol(-1.92, R - 0.75, 0), pol(1.74, R - 0.75, 0)]; };
const FRONT = Z + DEEP / 2 + 0.15 + 0.56;

const build = (T: number) => (k: Kits) => {
  const n = style(T), { R, hall: h, tw } = q(T), rim = rimOf(R, 1801), wet = new THREE.Color(0xa08060), E = PIERS(T), X = PX(T), M = millAt(T), Bm = beamAt(T), Bk = barkAt(T), half = stationX(T, S(T) - 2) + q(T).P / 2;
  yard(k.t, R, rim, (px, pz, c) => { c.lerp(wet, 0.45 * (1 - smoothstep(Math.max(Math.abs(px) - half, Math.abs(pz - Z) - 0.5), 0, 0.7))); return 1.14; });
  hall(k, T); machine(k, T); front(k, T); k.b.within(frame(v3(tw[0], 0, tw[1])), () => kiln(k, n, tower(T)));
  way(k, n, E[0].x + 0.27, E[1].x - 0.27, FRONT + 0.42, E[0].z + 0.12, 18800); way(k, n, -half, half, FRONT - 0.4, FRONT + 0.4, 18810);
  E.forEach((p, i) => pier(k, n, p, 1.1 + T * 0.12, 0.36 + T * 0.03, 18820 + i)); LAMPS(T).forEach((p, i) => light(k, n, p, 18830 + i));
  dressYard(k.t, R, rim, 50, 55, (px, pz) => Math.hypot(px, pz) < R - 0.1 && !(px < h.x + h.w / 2 + 0.4 && pz < hallZ(T) + h.d / 2 + 0.3) && Math.hypot(px - tw[0], pz - tw[1]) > tw[2] + 0.35 && !(Math.abs(px) < X + 0.7 && pz < FRONT + 0.45 && pz > -1.1) && !(Math.abs(px) < 1.15 && pz > 0) && Math.hypot(px - M.x, pz - M.z) > MILL(T) + 0.35 && Math.hypot(px - Bm.x, pz - Bm.z) > 0.95 && Math.hypot(px - Bk.x, pz - Bk.z) > 0.65 && framesAt(T).every(([p]) => Math.hypot(px - p.x, pz - p.z) > 0.75));
};

/** Häute am Balken und in den Becken, die Rollen links und rechts. */
function hides(T: number, g: THREE.Group, kit: BauKit, day: DaylightState, anims: Anim[]) {
  const n = style(T), m = S(T) - 1, { P, tones } = q(T), W = wide(T), col = tones.map((c) => new THREE.Color(c)), eu = new THREE.Euler(), sc = v3(1, 1, 1), tint = new THREE.Color();
  const poles = swarm(g, m + 1, (b) => { b.lathe(A.antikMaterials(kit, day).wood, [[0.001, -W / 2 - 0.1], [0.032, -W / 2 - 0.1], [0.036, 0], [0.032, W / 2 + 0.1], [0.001, W / 2 + 0.1]], 10, () => timber(n, 4)); });
  const skins = kitSwarm(g, kit, day, m + 1, (k) => hungSheet(k.t, 0.04, W - 0.1, HANG, 0xffffff, 18900)), rolls = kitSwarm(g, kit, day, 2, (k) => hideRoll(k.t, frame(v3(0, -1, 0)), W - 0.1, 1, 0xffffff, 18901));
  const step = (t: number) => {
    const s = u(t), y = REST + (carry(t) ? lift(t) * UP : 0), dx = carry(t) ? shift(t) * P : P;
    const place = (i: number, p: V, len: number, c: THREE.Color, turn = 0) => { eu.set(turn, 0, Math.PI / 2); poles.put(i, p, new THREE.Euler(turn, 0, Math.PI / 2)); if (len < 0.04) { skins.hide(i); return; } eu.set(0, 0, 0); sc.set(1, len, 1); skins.put(i, p, eu, sc); skins.tint(i, c); };
    // Farbe wechselt, solange die Haut im Becken liegt
    for (let i = 0; i < m; i++) { const lastOne = i === m - 1 && !carry(t); if (lastOne && s > 8.2) continue; tint.copy(col[Math.min(i, col.length - 1)]); place(i, v3(stationX(T, i) + dx, y, Z), 1, tint); }
    // rechts: aufrollen und in die Kiste
    rolls.hide(0); rolls.hide(1); const R0 = 0.05, roll = (i: number, p: V, k: number, a: number, c: THREE.Color, sink = 0) => { const r = lerp(R0, RR, Math.sqrt(k)); p.y -= sink; eu.set(a, 0, 0); sc.set(1, r, r); rolls.put(i, p, eu, sc); rolls.tint(i, c); };
    if (s > 8.2) { const k = rollUp(t), e = leave(t), p = outAt(T, e), sink = 0.24 * smoothstep(s, 12.2, 14.6); if (s < 14.6) { p.y -= sink; place(m - 1, p, 1 - k, col[m - 1], -(k * 9 + (e * IN) / RR)); roll(1, p.clone(), k, -(k * 9 + (e * IN) / RR), col[m - 1]); } else poles.hide(m - 1), skins.hide(m - 1); }
    // links: Rolle kommt aus dem Vorrat und rollt sich ab
    if (s > 5.4) { const k = come(t), e = k * k * (3 - 2 * k), un = unroll(t), p = inAt(T, e); place(m, p, un, col[0], (e * IN) / RR); if (un < 0.995) roll(0, p.clone(), 1 - un, (e * IN) / RR + un * 9, col[0]); } else { poles.hide(m); skins.hide(m); }
    poles.done(); skins.done(); rolls.done();
  };
  step(0); anims.push(step);
}

// ── Stufen ──────────────────────────────────────────

const stage = (T: number, colors: [number, number]): StageSpec => {
  const n = style(T), E = PIERS(T), M = millAt(T), out = MILL(T) + 0.62, w2 = v3(M.x - out * 0.98, 0, M.z - 0.1);
  return {
    key: `gerberei-${T}`, distance: 37 + T * 4, build: build(T), moving: moving(T), fires: LAMPS(T).map((p) => lightFire(n, p)),
    flags: E.map((p, i) => ({ at: besidePier(p, 0.36 + T * 0.03, i ? 1 : -1), top: 2.3 + T * 0.25, len: 0.85, h: 0.44, dir: (i ? 1 : -1) as 1 | -1, color: colors[i] })),
    work: [
      { at: [stationX(T, 2), FRONT], face: Math.PI, job: 'rührt die Eichenlohe und wendet die Häute', path: [[0, E[0].z], [0, FRONT + 0.3], [stationX(T, 2), FRONT]] },
      { at: [w2.x, w2.z], face: Math.PI / 2, job: 'schaufelt Rinde in den Kollergang', path: [[0, E[0].z], [0, Math.min(E[0].z - 0.7, w2.z + 0.5)], [w2.x, w2.z]] },
    ],
    effects: (g, day, anims, kit) => {
      hides(T, g, kit, day, anims);
      q(T).pits.forEach((c, i) => { const o = liquid(inner(T), DEEP, RIM - 0.14, 0.7, poolMaterial(anims, c, c === LIME ? 0.15 : 0.3)); o.position.x = stationX(T, i + 1); o.position.z = Z; g.add(o); });
      const K = tower(T), at = v3(q(T).tw[0], 0, q(T).tw[1]); kilnFire(g, kit, day, anims, [mouthFire(K, K.mouths[0], 0.22, at)]); addSoftSmoke(g, day, anims, at.clone().setY(ventTop(K) - 0.06), { opacity: 0.55, size: 1.1 + T * 0.08, height: 3.4 });
    },
  };
};

export const GERBEREI_STUFEN: Stages = { 2: stage(2, [B.RED, B.OCHRE]), 3: stage(3, [A.RED, A.BLUE]), 4: stage(4, [0xb5392f, 0xe0a53c]), 5: stage(5, [REN_BLUE, 0xb5392f]) };
