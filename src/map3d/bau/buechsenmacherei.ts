// Büchsenmacherei (Epoche 6, s_gunsmith): zweistöckiges Haus mit Rüstkammer in einer offenen Bogenhalle, davor die lange Bohrbank. Aus der
// linken Luke rollt ein geschmiedeter Lauf über zwei Schienen auf den Schlitten, zwei Klammern halten ihn, der Schlitten schiebt ihn auf den
// sich drehenden Bohrer; Späne fallen in den Kasten. Danach kippt der Schlitten den fertigen Lauf auf die unteren Schienen, er rollt durch
// die zweite Luke zurück ins Haus. Ein Schwungrad mit Tritt treibt den Bohrer. Kein Schmiedefeuer: Hier wird gebohrt und zusammengesetzt.
// Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, paving, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { crate } from './baustoff';
import { luke, lukeLeaf, lukeRoom, table } from './druck';
import { hotMetal, IRON, IRON_DARK, piece, stretch, swarm } from './esse';
import { cycle, track } from './fliessen';
import { musket } from './kanone';
import { hash01, type BauKit } from './kit';
import { kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { chamber, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, type Box } from './mittelalter';
import { cuirass, helmet } from './plattnerei';
import { boxTree, facade, GOLD, hipRoof, renaissance, starCornice, stringCourse, tone, type Bay, type Ren } from './renaissance';
import { hofOf } from './stahl';
import { frame, pick, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, yard } from './urzeit';

const { clamp, lerp } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 4.35, rim = (a: number) => 4.08 + 0.09 * Math.sin(a * 3 + 1.7) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 22001) - 0.5) * 0.28;
const HOUSE: Box = { x0: -3.15, x1: 0.55, z0: -2.75, z1: -0.8 }, HCX = (HOUSE.x0 + HOUSE.x1) / 2, EAVE = 4.75, RISE = 1.3, L = (x: number) => x - HCX;
const HALL: Box = { x0: 0.55, x1: 3.25, z0: -2.45, z1: -0.75 }, HX = (HALL.x0 + HALL.x1) / 2, HEAVE = 3.05;
/** Bohrbank: Achse, Höhe des Laufs, Ende links und rechts; Halt an der oberen und unteren Luke. */
const BZ = 0.85, AY = 1.06, B0 = -2.95, B1 = 2.1, TOP = 0.8, XA = -2.35, XB = -1.05, TIP = 0.95, LAUF = { L: 0.95, r: 0.045 }, IN = 0.4, DEEP = 1.33;
/** Schwungrad mit Kurbel und Tritt. */
const WHEEL = { x: 2.5, r: 0.62 }, CRANK = 0.13, SPIN = 3.2, ROD = 0.86, PEDAL = { x: 2.78, z0: BZ - 0.75, z: BZ + 0.12 };
const HIN = { y: 1.34, w: 1.12, h: 0.66 }, HOUT = { y: 0.42, w: 1.12, h: 0.66 };
/** Wege der Laufachse: hinab zum Schlitten, vom Schlitten zurück ins Haus. */
const DOWN = [v3(XA, 1.47, HOUSE.z1 - 0.7), v3(XA, 1.44, HOUSE.z1 - 0.15), v3(XA, 1.13, BZ - 0.17), v3(XA, AY, BZ)], BACK = [v3(XB, AY, BZ), v3(XB, 1.0, BZ - 0.17), v3(XB, 0.52, HOUSE.z1 - 0.15), v3(XB, 0.5, HOUSE.z1 - 0.8)];

// ── Ablauf ──────────────────────────────────────────
const T = 38;
const hatchIn = (t: number) => track(cycle(t, T), [[0, 0], [1.4, 1], [4, 1], [5.4, 0]]), hatchOut = (t: number) => track(cycle(t, T), [[24, 0], [25.4, 1], [29.6, 1], [31, 0]]);
const sled = (t: number) => track(cycle(t, T), [[5.2, XA], [8.6, IN], [9, IN], [20.5, DEEP], [22, DEEP], [24, IN], [26.6, XB], [31, XB], [34, XA]]);
const held = (t: number) => track(cycle(t, T), [[4, 0], [5, 1], [26.7, 1], [27.5, 0]]);
const tipped = (t: number) => 0.62 * track(cycle(t, T), [[27.6, 0], [28.3, 1], [29.2, 1], [30.2, 0]]);
const ROLL_IN: [number, number] = [1.6, 3.9], ROLL_OUT: [number, number] = [28.0, 29.8];
const dark = () => tone(IRON_DARK), oak = (s: number) => shade(OAK, 22010 + s, 0.09), LEAF = 0x3f6f5a;
/** Punkt auf einem Weg, gemessen in Metern ab dem Anfang. */
function along(way: THREE.Vector3[], d: number) { for (let i = 1; i < way.length; i++) { const l = way[i].distanceTo(way[i - 1]); if (d <= l || i === way.length - 1) return way[i - 1].clone().lerp(way[i], Math.min(1, d / l)); d -= l; } return way[0].clone(); }
const length = (way: THREE.Vector3[]) => way.reduce((s, p, i) => (i ? s + p.distanceTo(way[i - 1]) : 0), 0);

// ── Haus und Rüstkammer ─────────────────────────────
function buildHouse(S: Ren) {
  const { b, m, r } = S, base = 0.34, hin = luke(L(XA), HIN.y, HIN.w, HIN.h, 0.2), hout = luke(L(XB), HOUT.y, HOUT.w, HOUT.h, 0.2), pane = (x: number, y: number, w = 0.62): Bay => ({ x, y, w, h: 0.95, kind: 'cross', top: 'flat' }), MID = 2.55;
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, HOUSE, f, 0, (w) => {
    const door: Bay = { x: L(0.02), y: 0, w: 0.72, h: 1.8, kind: 'leaf' }, bays: Bay[] = f === 'front' ? [hin, hout, door, pane(-1.25, 2.92), pane(1.25, 2.92)] : f === 'back' ? [-1.1, 0, 1.1].flatMap((x) => [pane(x, 0.95), pane(x, 2.92)]) : f === 'left' ? [pane(0, 0.95), pane(0, 2.92)] : [pane(0, 3.25, 0.5)];
    facade(S, w, EAVE, bays, 2201 + w); for (const [x0, x1] of f === 'front' ? [[-w / 2 - 0.05, door.x - 0.52], [door.x + 0.52, w / 2 + 0.05]] : [[-w / 2 - 0.05, w / 2 + 0.05]]) b.slab(m.stone, x0, x1, 0, base, -0.02, 0.07, tone(0xe2caa0), { bev: b.far ? 0 : 0.02 });
    if (f !== 'right') stringCourse(S, w, MID, 22020); starCornice(S, w, EAVE - 0.68, 22022, { corner: f === 'left' || f === 'right' ? 0.296 : 0.3, stars: 0.55 });
    if (f !== 'front') return;
    // Hinter den Luken: rohe Läufe auf dem Bord, fertige Läufe im Gestell
    const bars = (y: number, z: number, n: number, c: number) => { for (let i = 0; i < n; i++) b.within(frame(v3(0, y, z - i * 0.105), 0, 0, Math.PI / 2), () => b.lathe(m.iron, [[0.001, -0.46], [0.045, -0.46], [0.036, 0.46], [0.001, 0.46]], 10, () => shade(c, i + y * 9, 0.08))); };
    lukeRoom(S, hin, 1.2, 22024, () => { b.slab(m.wood, -0.6, 0.6, 0.0, 0.05, -1.15, 0.0, oak(1), { bev: 0 }); bars(0.1, -0.55, 6, 0x6c6864); bars(0.18, -0.6, 5, 0x6c6864); }, { side: 0.12, up: 0.1, tint: 0xe8c890 });
    lukeRoom(S, hout, 1.2, 22026, () => { for (const y of [0.02, 0.3, 0.56]) { b.slab(m.wood, -0.6, 0.6, y - 0.03, y, -1.15, y ? -0.72 : 0, oak(3 + y * 9), { bev: 0 }); bars(y + 0.05, -0.8, 3, 0xaeb8c0); } }, { side: 0.12, up: 0.1, tint: 0xe8c890 });
    // Hauszeichen: zwei gekreuzte Musketen auf blauem Schild
    b.within(frame(v3(0, 3.42, 0.03)), () => { const n = b.far ? 14 : 36; b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(m.stone, [[0.52, 0], [0.52, 0.05], [0.001, 0.06]], n, () => tone(0x365ca6)); b.lathe(r.brass, [[0.5, 0.045], [0.52, 0.075], [0.56, 0.075], [0.58, 0.04], [0.58, 0]].reverse() as Array<[number, number]>, n, () => tone(GOLD)); }); for (const s of [-1, 1]) b.within(frame(v3(s * 0.46, -0.46, 0.085 + (s > 0 ? 0.035 : 0)), s > 0 ? 0 : Math.PI, 0, Math.PI / 4), () => musket(S, 1.3, 22030 + s)); });
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(S, sx < 0 ? HOUSE.x0 : HOUSE.x1, sz < 0 ? HOUSE.z0 : HOUSE.z1, sx, sz, base + 0.02, EAVE - 0.7, 22034 + sx * 3 + sz, 0.5);
  hipRoof(S, HOUSE, EAVE + 0.06, RISE, 22040, 0.3);
}
/** Offene Bogenhalle mit Musketen an der Rückwand, zwei Harnischen und Hellebarden. */
function buildHall(S: Ren, h: Hof) {
  const { b, m } = S, q = HALL, arches: Bay[] = [-0.63, 0.63].map((x) => ({ x, y: 0, w: 1.02, h: 2.1, kind: 'open', T: 0.24 })), zb = q.z0 + 0.14;
  for (const f of ['front', 'back', 'right'] as const) onFace(b, q, f, 0, (w) => { const bays: Bay[] = f === 'front' ? arches : f === 'back' ? [-0.7, 0.7].map((x) => ({ x, y: 1.3, w: 0.5, h: 0.7, kind: 'grille' })) : []; facade(S, w, HEAVE, bays, 2210 + w); starCornice(S, w, HEAVE - 0.68, 22050, { corner: f === 'right' ? 0.236 : f === 'front' ? 0.24 : 0.24, stars: 0.5 }); if (f !== 'front') b.slab(m.stone, -w / 2 - 0.05, w / 2 + 0.05, 0, 0.34, -0.02, 0.07, tone(0xe2caa0), { bev: b.far ? 0 : 0.02 }); });
  for (const sz of [-1, 1]) quoins(S, q.x1, sz < 0 ? q.z0 : q.z1, 1, sz, 0.36, HEAVE - 0.7, 22052 + sz, 0.5);
  hipRoof(S, q, HEAVE + 0.06, 0.95, 22055, 0.26); chamber(S, q.x0 + 0.02, q.x1 - 0.14, 0.05, 2.32, q.z1 - 0.24, q.z1 - 0.24 - zb, 22060, { tint: 0xf0dcb4 });
  paving(b, h.a.m, q.x0 + 0.03, q.x1 - 0.15, zb, q.z1 + 0.02, 0.5, 0.08, 22062);
  // Gestell an der Rückwand
  b.within(frame(v3(HX - 0.05, 0.08, zb)), () => {
    for (const [y, z] of [[0.18, 0.2], [0.98, 0.09]]) { b.block(m.wood, 0, y, z, 2.1, 0.08, 0.12, shade(OAK_DARK, 22064 + y * 5), 'x', 0.1); } for (const x of [-1.06, 1.06]) b.block(m.wood, x, 0.6, 0.12, 0.08, 1.2, 0.16, shade(OAK_DARK, 22066 + x), 'y', 0.1); b.slab(m.wood, -1.05, 1.05, 0.1, 0.14, 0.02, 0.32, oak(8), { bev: 0, under: true });
    for (let i = 0; i < 9; i++) b.within(frame(v3(-0.88 + i * 0.22, 0.14, 0.24), Math.PI / 2, 0, 0.1), () => musket(S, 1.42, 22070 + i));
  });
  // Harnische auf Ständern in den Bögen
  for (const s of [-1, 1]) b.within(frame(v3(HX + s * 0.63 + 0.02, 0.08, q.z1 - 0.62), s * -0.12), () => { b.block(m.wood, 0, 0.45, 0, 0.07, 0.9, 0.07, shade(OAK_DARK, 22080 + s), 'y', 0.1); for (const e of [0, Math.PI / 2]) b.within(frame(v3(0, 0.04, 0), e + 0.4), () => b.block(m.wood, 0, 0, 0, 0.5, 0.07, 0.07, shade(OAK_DARK, 22082 + s), 'x', 0.1)); b.within(frame(v3(0, 0.82, 0)), () => cuirass(h)); b.within(frame(v3(0, 1.32, 0.01)), () => helmet(h, undefined, false, s > 0 ? 0xc4442e : 0x3f72bb)); });
}
/** Hellebarde, Schaft entlang +Y. */
export function halberd({ b, m }: Ren, H: number, seed: number) {
  const st = tone(0xc6d0d8); b.beam(m.wood, v3(0, 0, 0), v3(0, H, 0), 0.036, 0.036, shade(0x9a5f35, seed, 0.1), { bevel: 0.25 }); b.within(frame(v3(0, H, 0)), () => { b.beam(m.iron, v3(0, -0.08, 0), v3(0, 0.42, 0), 0.05, 0.022, st, { w1: 0.004, h1: 0.004, bevel: 0 }); b.beam(m.iron, v3(0.01, -0.03, 0), v3(0.2, -0.05, 0), 0.03, 0.26, st, { up: v3(0, 1, 0), w1: 0.006, h1: 0.36, bevel: 0 }); b.beam(m.iron, v3(-0.01, -0.03, 0), v3(-0.17, -0.09, 0), 0.028, 0.1, st, { up: v3(0, 1, 0), w1: 0.005, h1: 0.01, bevel: 0 }); b.block(m.iron, 0, -0.1, 0, 0.05, 0.3, 0.05, dark(), 'y', 0.1); });
}

// ── Bohrbank ────────────────────────────────────────
function buildBench(S: Ren, h: Hof) {
  const { b, m } = S, wood = (s: number) => shade(OAK_LIGHT, 22100 + s, 0.08);
  for (const s of [-1, 1]) { b.block(m.wood, (B0 + B1) / 2, TOP - 0.08, BZ + s * 0.13, B1 - B0, 0.16, 0.1, wood(s), 'x', 0.1); b.block(m.iron, (B0 + 1.86) / 2 + 0.02, TOP + 0.008, BZ + s * 0.13, 1.86 - B0 - 0.06, 0.016, 0.045, tone(0x9aa4aa), 'x', 0); }
  for (const x of [-2.75, -1.72, -0.35, 0.75, 1.92]) { for (const s of [-1, 1]) b.beam(m.wood, v3(x, 0.02, BZ + s * 0.3), v3(x, TOP - 0.14, BZ + s * 0.13), 0.1, 0.1, shade(OAK_DARK, 22104 + x + s), { up: v3(1, 0, 0), bevel: 0.12 }); b.block(m.wood, x, 0.26, BZ, 0.07, 0.09, 0.5, oak(x), 'z', 0.1); }
  // Führung des Bohrers und Lager des Schwungrads
  for (const x of [1.22 + 0.72, WHEEL.x + 0.42]) { const y0 = x > B1 ? 0 : TOP; for (const s of [-1, 1]) b.beam(m.wood, v3(x, y0, BZ + s * (y0 ? 0.12 : 0.28)), v3(x, AY, BZ + s * 0.05), 0.1, 0.1, shade(OAK_DARK, 22110 + x + s), { up: v3(1, 0, 0), bevel: 0.1 }); b.block(m.iron, x, AY, BZ, 0.11, 0.16, 0.17, dark(), 'x', 0.15); }
  b.block(m.wood, WHEEL.x + 0.42, 0.04, BZ, 0.14, 0.09, 0.8, oak(12), 'z', 0.1);
  // Schienen von der oberen Luke herab und zur unteren Luke zurück
  for (const [way, i0, i1] of [[DOWN, 1, 2], [BACK, 1, 2]] as const) for (const s of [-1, 1]) { const p = way[i0].clone().add(v3(s * 0.33, -LAUF.r - 0.035, 0)), q = way[i1].clone().add(v3(s * 0.33, -LAUF.r - 0.035, 0)); b.beam(m.wood, p, q, 0.07, 0.07, wood(20 + s), { bevel: 0.08 }); const [a, e] = p.z < q.z ? [p, q] : [q, p], k = a.clone().lerp(e, 0.86); b.block(m.wood, k.x, k.y / 2 - 0.02, k.z, 0.08, k.y - 0.05, 0.08, shade(OAK_DARK, 22116 + s + way[0].x), 'y', 0.12); b.block(m.stone, k.x, 0.08, k.z, 0.18, 0.1, 0.18, pick(QUOIN, 22118 + s), 'y', 0.1); }
  // Kasten für die Späne, darin schon ein Haufen
  b.within(frame(v3(0.95, 0.06, BZ)), () => { crate(h.M, 0.5, 0.36, 0, 0.24, 22120); for (let i = 0; i < (b.far ? 0 : 60); i++) b.within(frame(v3((hash01(i) - 0.5) * 0.4, 0.15 + hash01(i + 5) * 0.08, (hash01(i + 9) - 0.5) * 0.28), i, i * 2), () => curl(b, m.iron, 22122 + i)); });
}
/** Ein gekringelter Span. */
const curl = (b: Hof['M']['b'], mat: THREE.Material, seed: number) => b.tube(mat, range(0, 7, 6).map((e) => v3(Math.cos(e) * 0.016, e * 0.006, Math.sin(e) * 0.016)), [0.005], shade(0xc8d2da, seed, 0.1), 4);
/** Schwungrad mit Bohrstange; Achse X, Ursprung = Mitte des Rads. */
const drill = (S: Ren) => {
  const { b, m } = S, { r } = WHEEL, n = b.far ? 14 : 36, ax = (fn: () => void) => b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), fn);
  ax(() => { b.lathe(m.wood, [[r - 0.12, -0.06], [r, -0.06], [r, 0.06], [r - 0.12, 0.06], [r - 0.12, -0.06]], n, (e) => shade(OAK, 22130 + Math.floor((e / TAU) * 8 + 4), 0.09)); b.lathe(m.iron, [[r + 0.001, -0.062], [r + 0.016, -0.06], [r + 0.016, 0.06], [r + 0.001, 0.062]], n, () => dark()); b.lathe(m.wood, [[0.001, -0.09], [0.1, -0.09], [0.1, 0.09], [0.001, 0.09]], 14, () => shade(OAK_DARK, 22131)); b.lathe(m.iron, [[0.001, TIP - WHEEL.x], [0.012, TIP - WHEEL.x + 0.002], [0.02, TIP - WHEEL.x + 0.05], [0.02, -0.7], [0.032, -0.68], [0.032, 0.3 - 0.07], [0.001, 0.3 - 0.07]], b.far ? 6 : 12, () => tone(0xb4bec6)); });
  for (let i = 0; i < 6; i++) { const e = (i / 6) * TAU; b.beam(m.wood, v3(0, Math.cos(e) * 0.08, Math.sin(e) * 0.08), v3(0, Math.cos(e) * (r - 0.1), Math.sin(e) * (r - 0.1)), 0.06, 0.07, oak(30 + i), { up: v3(1, 0, 0), bevel: 0.12 }); }
  // Drall des Bohrers
  if (!b.far) for (const o of [0, Math.PI]) b.tube(m.iron, range(0, 1, 60).map((k) => { const e = o + k * 36; return v3(TIP - WHEEL.x + 0.03 + k * 0.75, Math.cos(e) * 0.02, Math.sin(e) * 0.02); }), [0.006], tone(0x8d979f), 4);
  // Kurbelwange und Zapfen für die Stange zum Tritt
  b.beam(m.iron, v3(0.22, -0.05, 0), v3(0.22, CRANK + 0.04, 0), 0.05, 0.07, dark(), { up: v3(1, 0, 0), bevel: 0.15 }); b.block(m.iron, 0.28, CRANK, 0, 0.13, 0.035, 0.035, tone(IRON), 'x', 0.25); b.beam(m.iron, v3(0.34, CRANK + 0.04, 0), v3(0.34, -0.05, 0), 0.05, 0.07, dark(), { up: v3(1, 0, 0), bevel: 0.15 }); b.block(m.iron, 0.42, 0, 0, 0.18, 0.06, 0.06, tone(IRON), 'x', 0.25);
};
/** Höhe des Trittbretts dort, wo die Stange angreift. */
const pedalY = (t: number) => { const e = t * SPIN, y = AY + Math.cos(e) * CRANK, z = BZ + Math.sin(e) * CRANK; return y - Math.sqrt(ROD * ROD - (z - PEDAL.z) ** 2); };
const sledPart = (S: Ren) => {
  const { b, m } = S; b.block(m.wood, 0, TOP + 0.055, 0, 0.92, 0.08, 0.36, shade(OAK, 22140), 'x', 0.1); for (const x of [-0.36, 0.36]) { b.block(m.iron, x, TOP + 0.05, 0, 0.06, 0.1, 0.38, dark(), 'z', 0.05); b.block(m.iron, x, TOP + 0.12, -0.13, 0.08, 0.06, 0.05, dark(), 'x', 0.2); }
};
/** Wiege mit zwei Lagern, vorn höher als hinten; Ursprung = hintere Kante, um die sie kippt. */
const cradle = (S: Ren) => { const { b, m } = S; for (const x of [-0.3, 0.3]) { b.block(m.wood, x, 0.03, 0.13, 0.1, 0.07, 0.28, shade(OAK_LIGHT, 22145 + x), 'z', 0.1); b.block(m.wood, x, 0.07, 0.225, 0.1, 0.12, 0.09, shade(OAK_LIGHT, 22147 + x), 'y', 0.12); b.beam(m.wood, v3(x, 0.06, 0.03), v3(x, 0.09, 0.02), 0.1, 0.05, shade(OAK_LIGHT, 22149 + x), { bevel: 0.1 }); } b.block(m.wood, 0, 0.02, 0.13, 0.64, 0.045, 0.1, shade(OAK, 22150), 'x', 0.1); };
const CRADLE = v3(0, AY - LAUF.r - 0.075, -0.13);

/** Zielscheibe aus Stroh auf einem Dreibein. */
function target({ b, m }: Ren) {
  for (const [x, z] of [[-0.34, 0], [0.34, 0], [0, -0.55]]) b.beam(m.wood, v3(x, 0, z), v3(x * 0.15, 1.55, -0.1), 0.06, 0.06, oak(50 + x), { bevel: 0.12 });
  b.within(frame(v3(0, 1.05, 0.02), 0, Math.PI / 2 - 0.1), () => { const n = b.far ? 14 : 36, rs = [0.46, 0.36, 0.26, 0.16, 0.07]; b.lathe(m.wood, [[0.001, -0.1], [0.46, -0.1], [0.48, -0.05], [0.46, 0]], n, (e) => shade(0xd8b468, 22160 + Math.floor(e * 6), 0.12)); rs.forEach((q, i) => b.lathe(m.stone, [[q, i * 0.0035], [rs[i + 1] ?? 0.001, i * 0.0035 + 0.0005]], n, () => tone([0xf6ecd4, 0x3f72bb, 0xf6ecd4, 0xc4442e, GOLD][i]))); });
}
const spec = (kit: BauKit): AntikYard => {
  const S = (t: Hof['t'], a: Hof['a']) => { hofOf(kit, t, a); return renaissance(kit, a); }, X0 = sled(0), ped = (t: number) => Math.atan2(pedalY(t) - 0.09, PEDAL.z - PEDAL.z0);
  return {
    key: 'buechsenmacherei', distance: 52, fires: [torchFlame(v3(-3.55, 0, 0.2))],
    moving: [
      { name: 'schwungrad', at: v3(WHEEL.x, AY, BZ), build: (t, a) => drill(S(t, a)), move: (o, t) => { o.rotation.x = t * SPIN; } },
      { name: 'tritt', at: v3(PEDAL.x, 0.09, PEDAL.z0), build: (t, a) => { const { b, m } = S(t, a); b.slab(m.wood, -0.1, 0.1, -0.02, 0.02, 0, 1.32, shade(OAK_LIGHT, 22155), { bev: 0.01, under: true }); b.block(m.iron, 0, 0.0, 0.0, 0.3, 0.05, 0.05, dark(), 'x', 0.2); b.block(m.iron, 0, 0.04, PEDAL.z - PEDAL.z0, 0.05, 0.05, 0.05, dark(), 'y', 0.1); }, move: (o, t) => { o.rotation.x = -ped(t); } },
      { name: 'schlitten', at: v3(X0, 0, BZ), build: (t, a) => sledPart(S(t, a)), move: (o, t) => { o.position.x = sled(t) - X0; } },
      { name: 'wiege', at: v3(X0, CRADLE.y, BZ + CRADLE.z), build: (t, a) => cradle(S(t, a)), move: (o, t) => { o.position.x = sled(t) - X0; o.rotation.x = -tipped(t); } },
      ...[-0.3, 0.3].map((x, i) => ({ name: `klammer${i}`, at: v3(X0 + x, AY + 0.02, BZ + 0.1), build: (t: Hof['t'], a: Hof['a']) => { const { b, m } = S(t, a); b.tube(m.iron, [v3(0, 0, 0), v3(0, 0.05, -0.04), v3(0, 0.055, -0.1), v3(0, 0.03, -0.155), v3(0, -0.01, -0.17)], [0.016], dark(), 7); b.block(m.iron, 0, -0.01, 0, 0.06, 0.05, 0.04, dark(), 'x', 0.1); }, move: (o: THREE.Object3D, t: number) => { o.position.x = sled(t) - X0; o.rotation.x = 1.9 * (1 - held(t)); } })),
      ...([[XA, HIN, hatchIn, 'ein'], [XB, HOUT, hatchOut, 'aus']] as const).flatMap(([x, q, f, name], i) => ([-1, 1] as const).map((s) => ({ name: `laden-${name}${s}`, at: v3(x + s * (q.w / 2 + 0.01), q.y + 0.01, HOUSE.z1 + 0.09), build: (t: Hof['t'], a: Hof['a']) => lukeLeaf(S(t, a), -s as 1 | -1, q.w / 2, q.h - 0.02, true, 22170 + s + i * 5, LEAF), move: (o: THREE.Object3D, t: number) => { o.rotation.y = s * 2.5 * f(t); } }))),
    ],
    fill: (t, a) => {
      a.b.lean = true;
      const h = hofOf(kit, t, a), p = renaissance(kit, a), { b, m } = p;
      yard(t, R, rim, () => 0.93, 0.95);
      buildHouse(p); buildHall(p, h); buildBench(p, h);
      const x0 = -3.12, x1 = 3.2, z0 = HOUSE.z1 + 0.1, z1 = 1.95;
      paving(b, a.m, x0, x1, z0, z1, 0.52, 0.06, 22180); kerbs(h, x0 - 0.05, x1 + 0.05, z0, z1 + 0.04, 0.1, 22181, 'lrf');
      // Hellebarden im Ständer vor der Halle, Tisch mit Muskete und Kugeln, Zielscheibe
      b.within(frame(v3(2.98, 0.06, -0.3)), () => { crate(h.M, 0.5, 0.26, 0, 0.36, 22185); for (let i = 0; i < 4; i++) b.within(frame(v3(-0.17 + i * 0.115, 0.05, 0.02), 0, -0.06, 0.05 - i * 0.03), () => halberd(p, 1.95 + (i % 2) * 0.12, 22188 + i)); });
      b.within(frame(v3(-1.5, 0, 2.62), 0.12), () => { table(p, 1.5, 0.56, 0.74, 22190); b.within(frame(v3(0.62, 0.79, 0.08), 0, Math.PI / 2, Math.PI / 2), () => musket(p, 1.25, 22192)); b.within(frame(v3(-0.42, 0.74, -0.12)), () => { b.lathe(m.wood, [[0.001, 0], [0.1, 0], [0.13, 0.06], [0.115, 0.06], [0.09, 0.02]], 14, () => shade(OAK_DARK, 22194)); if (!b.far) for (let i = 0; i < 16; i++) b.blob(m.iron, v3(Math.cos(i * 2.4) * 0.024 * Math.sqrt(i), 0.04 + (i < 7 ? 0.024 : 0), Math.sin(i * 2.4) * 0.024 * Math.sqrt(i)), 0.02, 0.02, 0.02, tone(0x9aa4ac), 1, 1, 0, 8, 5); }); });
      b.within(frame(v3(2.05, 0, 3.2), -0.55), () => target(p));
      torchPost(h, v3(-3.55, 0, 0.2), 22196); boxTree(b, p.r, -3.55, -0.75, 0, 22198);
      dressYard(t, R, rim, 38, 66, (x, z) => Math.hypot(x, z) < R - 0.35 && !(x > x0 - 0.3 && x < x1 + 0.3 && z < z1 + 0.3 && z > -1) && !(z < -0.4 && x > -3.4 && x < 3.5 && z > -2.95) && !(x > -2.5 && x < -0.5 && z > 1.8 && z < 3.1) && Math.hypot(x - 2.05, z - 3.15) > 0.7);
    },
  };
};
export const buechsenmachereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const BUECHSENMACHEREI_WORK: WorkSpot[] = [
  { at: [PEDAL.x, 1.95], face: Math.PI, job: 'tritt das Schwungrad der Bohrbank', path: [[4.0, 2.6], [3.65, 1.95], [PEDAL.x, 1.95]] },
  { at: [-1.7, 1.55], face: Math.PI, job: 'spannt den Lauf auf den Schlitten', path: [[0.6, 4.1], [0.5, 1.9], [-1.7, 1.55]] },
];

/** Der wandernde Lauf, Späne, Stange zum Tritt. */
function work(g: THREE.Group, anims: Anim[]) {
  const iron = hotMetal(); iron.set(0); iron.mat.color.setScalar(1);
  const lauf = piece(g, (b) => { const n = 8, y = LAUF.L / 2, c = (e: number) => shade(0x9aa3aa, 22200 + Math.round((e / TAU) * 8), 0.05); b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => { b.lathe(iron.mat, [[0.001, -y], [LAUF.r + 0.006, -y], [LAUF.r + 0.006, -y + 0.3], [LAUF.r, -y + 0.32], [LAUF.r - 0.006, y], [0.022, y]], n, c); b.lathe(iron.mat, [[0.022, y], [0.021, y - 0.06], [0.001, y - 0.062]], n, () => tone(0x3a3c40)); }); });
  const rod = piece(g, (b) => { b.tube(iron.mat, [v3(0, 0, 0), v3(0, 1, 0)], [0.016], tone(IRON), 7); }), steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.6 }), N = 26, chips = swarm(g, N, (b) => curl(b, steel, 22210)), L1 = length(DOWN), L2 = length(BACK);
  const step = (t: number) => {
    const c = cycle(t, T), x = sled(t); lauf.visible = c > ROLL_IN[0] && c < ROLL_OUT[1];
    if (lauf.visible) {
      if (c < ROLL_IN[1]) { const k = clamp((c - ROLL_IN[0]) / (ROLL_IN[1] - ROLL_IN[0]), 0, 1), d = L1 * Math.pow(k, 1.5); lauf.position.copy(along(DOWN, d)); lauf.rotation.x = (d - L1) / LAUF.r; }
      else if (c < ROLL_OUT[0]) { const e = tipped(t), dy = AY - CRADLE.y, dz = -CRADLE.z; lauf.position.set(x, CRADLE.y + dy * Math.cos(e) + dz * Math.sin(e), BZ + CRADLE.z + dz * Math.cos(e) - dy * Math.sin(e)); lauf.rotation.x = -e; }
      else { const k = (c - ROLL_OUT[0]) / (ROLL_OUT[1] - ROLL_OUT[0]), d = L2 * Math.pow(k, 1.5), e = tipped(ROLL_OUT[0]), dy = AY - CRADLE.y, dz = -CRADLE.z, from = v3(XB, CRADLE.y + dy * Math.cos(e) + dz * Math.sin(e), BZ + CRADLE.z + dz * Math.cos(e) - dy * Math.sin(e)); lauf.position.copy(from.lerp(along(BACK, Math.max(d, 0.18)), clamp(k * 5, 0, 1))); lauf.rotation.x = -e - d / LAUF.r; }
    }
    // Späne kringeln aus der Mündung und fallen in den Kasten
    const boring = c > 9.4 && c < 20.6;
    for (let i = 0; i < N; i++) { const life = 0.62, q = cycle(t + (i / N) * life * 3, life * 3), h = hash01(i * 7 + Math.floor((t + (i / N) * life * 3) / (life * 3)) * 13); if (!boring || q > life) { chips.hide(i); continue; } const mx = x + LAUF.L / 2, tx = clamp(mx, 0.78, 1.12); chips.put(i, v3(lerp(mx + 0.01, tx, Math.min(1, q / 0.35)) + (h - 0.5) * 0.1 * (q / life), Math.max(0.2, AY - 0.02 - 4.9 * q * q), BZ + (h - 0.5) * 0.3 * (q / life)), new THREE.Euler(q * 9, i, q * 6), 1.25); } chips.done();
    const e = t * SPIN; stretch(rod, v3(PEDAL.x, pedalY(t) + 0.04, PEDAL.z), v3(PEDAL.x, AY + Math.cos(e) * CRANK, BZ + Math.sin(e) * CRANK));
  };
  step(0); anims.push(step);
}

/** Büchsenmacherei fürs Spiel. */
export function buildBuechsenmacherei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  work(g, anims);
  return g;
}
