// Pulvermühle (Epoche 6, s_powdermill): runder Säulenbau mit Kupferkuppel. Darin rollen zwei schwere Läufersteine über eine steinerne
// Schale und reiben helle und dunkle Körner zu grauschwarzem Pulver. Ein oberschlächtiges Wasserrad treibt sie: Seine Welle läuft unter die
// Schale, ein Kammrad dreht dort die stehende Welle. Aus der Luke des Packhauses rutscht neues Mahlgut in die Schale; ist es fein, geht der
// Schieber auf, das Pulver rutscht in ein Fass auf dem kleinen Wagen, der es ins Packhaus fährt. Wegen des Pulvers brennt hier keine Fackel.
// Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, drainChannel, drainWater, paving, pool, sink, spout, toRim, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { chute, TRUCK, truck, truckWheel, truckWheels, tub } from './baustoff';
import { luke, lukeLeaf, lukeRoom } from './druck';
import { IRON_DARK } from './esse';
import { cycle, foamMaterial, poolMaterial, pour, material, ribbon, sheet, stream, streamMaterial, track, waterMaterial, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones, bucketWheel, gear, roundPaving } from './kultur';
import { channelBed, kerbs, type Hof } from './landgut';
import { OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, RUBBLE_TILE, wall, type Box } from './mittelalter';
import { BLUE, boxTree, dome, domeLantern, facade, GOLD, hipRoof, lantern, PAVE_TONES, renaissance, slimColumn, star, starCornice, tone, type Bay, type Ren } from './renaissance';
import { hofOf } from './stahl';
import { barrel, frame, pick, pol, sack, shade, soft, TAU, v3 } from './teile';
import { dressYard, yard } from './urzeit';
import { bucketWater, drops } from './wasserbau';

const { lerp } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 5.35, rim = (a: number) => 5.02 + 0.1 * Math.sin(a * 3 + 1.1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 18001) - 0.5) * 0.34;
/** Mitte der Mühle; Schale: Boden, lichter Radius, Rand; Säulenkranz. */
const P = v3(0.55, 0, 0.2), BED = 1.3, PAN = 1.02, LIP = 0.17, BASE = 1.22, COLS = 1.78, DAIS = 0.14, HEAD = 3.02;
/** Läufersteine: Radius, Breite, Abstand von der Mitte (nicht gleich, damit sie die ganze Schale bestreichen). */
const STONE = { r: 0.46, w: 0.25 }, ORBIT = [0.56, 0.72], YOKE = BED + 0.035 + STONE.r;
/** Packhaus mit Tor und Luke. */
const HOUSE: Box = { x0: -3.1, x1: 1.1, z0: -4.05, z1: -2.2 }, HCX = (HOUSE.x0 + HOUSE.x1) / 2, EAVE = 3.75, RISE = 1.15, TRACK = -1.95;
const DOOR = { w: 1.16, h: 1.55 }, FEED = { x: 0.4, y: 2.45, w: 0.52, h: 0.56 }, FALL = v3(FEED.x, BED + 0.4, P.z - 0.86);
/** Wagen mit Fass; hält unter der Pulverrutsche. */
const TW = 0.72, TL = 0.9, KEG = { r: 0.27, h: 0.52 }, HOME = P.z, INSIDE = -3.35, SPOUT = [v3(P.x - PAN - 0.02, BED + 0.02, P.z), v3(TRACK + 0.2, 1.0, P.z)];
/** Wasserrad, Welle unter der Schale, Kammräder. */
const W = v3(3.3, 1.02, P.z), WR = 0.86, WW = 0.46, BUCKETS = 14, SPIN = 0.85, PINION = 0.24, CROWN = 0.36, TURN = (SPIN * PINION) / CROWN;
const TANK: Box = { x0: W.x - 0.62, x1: W.x + 0.62, z0: -2.85, z1: -1.6 }, TH = 1.86, LEVEL = 2.04, SPRING = v3(W.x, 0, TANK.z0 + 0.24), FLUME = W.z - 0.06;
const RACE = [v3(W.x, 0.14, W.z - 0.65), v3(W.x, 0.125, W.z + 1.2), v3(W.x - 0.05, 0.11, 2.5)];

// ── Ablauf ──────────────────────────────────────────
const T = 58;
const hatch = (t: number) => track(cycle(t, T), [[0.5, 0], [2, 1], [7.6, 1], [9, 0]]);
/** Füllung der Schale: Mahlgut kommt, am Ende rutscht das Pulver hinaus. */
const level = (t: number) => track(cycle(t, T), [[3, 0], [7.8, 1], [33.4, 1], [42.5, 0]]);
const slideGate = (t: number) => track(cycle(t, T), [[32.4, 0], [33.6, 1], [42.8, 1], [44, 0]]);
const cart = (t: number) => track(cycle(t, T), [[25, INSIDE], [30.6, HOME], [44.6, HOME], [50.4, INSIDE]]);
const gate = (t: number) => track(cycle(t, T), [[22.6, 0], [24.8, 1], [30, 1], [32, 0], [42.4, 0], [44.4, 1], [50.4, 1], [52.6, 0]]);
const keg = (t: number) => { const c = cycle(t, T); return c > 25 && c < 53 ? track(c, [[34.2, 0], [42.9, 1]]) : 0; };
const SALT = 0xf2ecdc, YELLOW = 0xe6c33e, BLACK = 0x5e5650, POWDER = 0x8c847c, GRAINS = [SALT, YELLOW, BLACK, 0xe4dcc8, BLACK];

const dark = () => tone(IRON_DARK), oak = (s: number) => shade(OAK, 18010 + s, 0.09);
/** Teile entlang X: Lathe-Achse Y wird zu X. */
const alongX = (S: Ren, x: number, fn: () => void) => S.b.within(frame(v3(x, 0, 0), 0, 0, -Math.PI / 2), fn);

// ── Packhaus ────────────────────────────────────────
function buildHouse(S: Ren) {
  const { b, m } = S, L = (x: number) => x - HCX, base = 0.36, pane = (x: number, y = 1.0): Bay => ({ x, y, w: 0.66, h: 0.98, kind: 'cross', top: 'flat' });
  const door = luke(L(TRACK), 0, DOOR.w, DOOR.h, 0.24), feed = luke(L(FEED.x), FEED.y, FEED.w, FEED.h, 0.2);
  for (const f of ['front', 'back', 'left', 'right'] as const) {
    const bays: Bay[] = f === 'front' ? [door, feed, pane(L(-0.55), 1.0)] : f === 'back' ? [-1.3, 0, 1.3].map((x) => pane(x)) : f === 'left' ? [pane(0)] : [];
    onFace(b, HOUSE, f, 0, (w) => {
      facade(S, w, EAVE, bays, 1801 + w);
      for (const [x0, x1] of f === 'front' ? [[-w / 2 - 0.05, door.x - DOOR.w / 2 - 0.24], [door.x + DOOR.w / 2 + 0.24, w / 2 + 0.05]] : [[-w / 2 - 0.05, w / 2 + 0.05]]) b.slab(m.stone, x0, x1, 0, base, -0.02, 0.07, tone(0xe2caa0), { bev: b.far ? 0 : 0.02 });
      starCornice(S, w, EAVE - 0.68, 18022, { corner: f === 'left' || f === 'right' ? 0.296 : 0.3, stars: 0.55 });
      if (f !== 'front') return;
      // Hinter dem Tor stehen gefüllte Fässer, hinter der Luke Säcke mit Mahlgut
      lukeRoom(S, door, 1.5, 18024, () => { for (const x of [-0.56, 0.56]) for (const z of [-0.35, -0.85]) barrel(b, m.parts, v3(x * 1.05, 0, z), 0.6, 18020 + x * 9 + z * 4); for (const x of [-0.5, 0, 0.5]) barrel(b, m.parts, v3(x, 0, -1.28), 0.62, 18026 + x * 4); for (const x of [-0.25, 0.25]) barrel(b, m.parts, v3(x, 0.62, -1.28), 0.6, 18030 + x * 8); }, { side: 0.28, up: 0.14, tint: 0xe8c890 });
      lukeRoom(S, feed, 1.3, 18034, () => { for (const [i, c] of [SALT, YELLOW, 0x6a6460].entries()) b.within(frame(v3((i - 1) * 0.36, 0, -1.0)), () => { b.lathe(m.wood, [[0.001, 0], [0.15, 0], [0.17, 0.34], [0.14, 0.34], [0.135, 0.28]], 14, (e) => shade(OAK_LIGHT, 18036 + i * 9 + Math.floor(e * 3), 0.1)); b.blob(m.stone, v3(0, 0.3, 0), 0.14, 0.1, 0.14, tone(c), 18040 + i, 1, 0.1, 10, 6); }); }, { side: 0.26, up: 0.14, tint: 0xe8c890 });
      // Laterne hinter Glas statt einer Fackel
      b.within(frame(v3(L(-1.12), 1.9, 0.03)), () => lantern(b, S.r));
    });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(S, sx < 0 ? HOUSE.x0 : HOUSE.x1, sz < 0 ? HOUSE.z0 : HOUSE.z1, sx, sz, base + 0.02, EAVE - 0.7, 18044 + sx * 3 + sz, 0.5);
  hipRoof(S, HOUSE, EAVE + 0.06, RISE, 18050, 0.3);
}

// ── Mühle unter der Kuppel ──────────────────────────
function buildMill(S: Ren, h: Hof) {
  const { b, m, r } = S, seg = b.far ? 16 : 40;
  b.within(frame(P), () => {
    // Runder Tritt mit Pflaster
    arcStones(b, m.stone, { r0: 1.94, r1: 2.12, y0: -0.05, y1: DAIS, a0: 0, a1: TAU }, 0.55, (s) => pick(QUOIN, s), 18060, { outer: true, bev: 0.025 });
    b.lathe(m.stone, [[1.94, DAIS - 0.028], [0.001, DAIS - 0.028]], seg, () => tone(0xc8b48c));
    roundPaving(b, h.a.m, 0.02, 1.94, DAIS - 0.01, 0.42, 18070, (_r, s) => pick(PAVE_TONES, s));
    // Sockel mit zwei Öffnungen: vorn sieht man die Kammräder, rechts kommt die Welle herein
    for (const [a0, a1] of [[0.52, 1.24], [1.9, TAU - 0.52]]) for (const [y0, y1, out] of [[DAIS, 0.5, 0.02], [0.5, 0.86, 0], [0.86, 1.08, 0]] as const) arcStones(b, m.stone, { r0: BASE - 0.24, r1: BASE + out, y0, y1, a0, a1 }, 0.5, (s) => pick(QUOIN, s), 18080 + y0 * 50, { outer: true, bev: 0 });
    // Schale: Bodenstein, Rand aus Marmor, links die Öffnung für den Schieber
    b.lathe(m.stone, [[0.1, 1.08], [BASE + 0.07, 1.08], [BASE + 0.07, BED - 0.02], [BASE + 0.05, BED], [0.1, BED]], seg, (e) => shade(0xe6d4b0, 18090 + Math.floor((e / TAU) * 6), 0.04));
    arcStones(b, h.a.m.marble, { r0: PAN, r1: PAN + 0.16, y0: BED, y1: BED + LIP, a0: -Math.PI / 2 + 0.2, a1: Math.PI * 1.5 - 0.2 }, 0.42, (s) => shade(0xf4ead2, s, 0.05), 18092, { outer: true, bev: 0.015 });
    for (const s of [-1, 1]) b.within(frame(pol(-Math.PI / 2 + s * 0.2, PAN + 0.08, 0), -Math.PI / 2), () => b.block(m.iron, 0, BED + 0.2, 0, 0.05, 0.42, 0.09, dark(), 'y', 0));
    // Säulen, Gebälk mit blauem Band und Sternen, Kuppel mit Laterne
    for (let i = 0; i < 8; i++) slimColumn(S, pol(((i + 0.5) / 8) * TAU, COLS, DAIS), HEAD - DAIS, 0.115, 18100 + i);
    const y = HEAD, o = COLS + 0.19, n = b.far ? 16 : 48, cream = () => tone(0xf6e6c0);
    b.lathe(m.stone, [[COLS - 0.17, y], [o, y], [o, y + 0.13], [o - 0.03, y + 0.15]], n, cream); b.lathe(m.stone, [[o - 0.03, y + 0.15], [o - 0.03, y + 0.45]], n, () => tone(BLUE)); b.lathe(m.stone, [[o - 0.03, y + 0.45], [o + 0.07, y + 0.47], [o + 0.2, y + 0.55], [o + 0.2, y + 0.64], [COLS - 0.1, y + 0.68]], n, cream);
    b.lathe(m.stone, [[COLS - 0.17, y + 0.2], [COLS - 0.17, y]], n, cream); b.lathe(m.plaster, [[0.001, y + 0.52], [COLS * 0.6, y + 0.42], [COLS - 0.17, y + 0.2]], n, () => tone(0xe8d4a8));
    if (!b.far) for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; b.within(frame(pol(a, o - 0.028, y + 0.3), a), () => star(b, r.brass, i % 2 ? 0.07 : 0.11, i % 2 ? 5 : 8, tone(GOLD), 0.42, 0.2)); }
    b.within(frame(v3(0, y + 0.72, 0)), () => { dome(S, COLS - 0.05, 1.18, 8, 18110); b.within(frame(v3(0, 1.16, 0)), () => domeLantern(S, 0.24, 0.44, 18115)); });
    // Fußlager der stehenden Welle
    b.block(m.stone, 0, DAIS + 0.06, 0, 0.42, 0.16, 0.42, pick(QUOIN, 18118), 'y', 0.12); b.lathe(m.iron, [[0.13, DAIS + 0.13], [0.11, DAIS + 0.24], [0.001, DAIS + 0.24]], 14, () => dark());
  });
  // Rutsche von der Luke in die Schale, Rutsche vom Schieber zum Fass
  const M = h.M; chute(M, v3(FEED.x, FEED.y + 0.01, HOUSE.z1 - 0.16), FALL, 0.38, 18120, 0.15); chute(M, SPOUT[0], SPOUT[1], 0.32, 18124, 0.15);
  for (const s of [-1, 1]) b.beam(m.wood, v3(FEED.x + s * 0.17, 1.98, P.z - 1.34), v3(FEED.x + s * 0.3, DAIS, P.z - 1.42), 0.07, 0.07, oak(s), { bevel: 0.1 }); b.block(m.wood, FEED.x, 1.94, P.z - 1.34, 0.5, 0.07, 0.08, oak(3), 'x', 0.1);
  for (const s of [-1, 1]) b.beam(m.wood, v3(-0.95, 1.12, P.z + s * 0.17), v3(-0.95, 0.05, P.z + s * 0.24), 0.07, 0.07, oak(5 + s), { bevel: 0.1 });
}
/** Stehende Welle mit Kammrad, Querbalken und Schabern; Ursprung = Boden in der Mitte der Mühle. */
const spindle = (S: Ren) => {
  const { b, m, r } = S, y = W.y - PINION - 0.06;
  b.lathe(m.wood, [[0.001, DAIS + 0.24], [0.085, DAIS + 0.24], [0.085, 2.62], [0.001, 2.62]], b.far ? 8 : 14, (e) => shade(OAK, 18130 + Math.floor(e * 2), 0.08));
  b.within(frame(v3(0, y, 0)), () => { gear(b, m.wood, CROWN + 0.03, 0.08, 18, shade(OAK_LIGHT, 18132)); if (!b.far) for (let i = 0; i < 18; i++) { const e = (i / 18) * TAU; b.block(m.wood, Math.cos(e) * CROWN, 0.075, Math.sin(e) * CROWN, 0.045, 0.09, 0.045, shade(0xc79a62, i), 'y', 0.15); } });
  for (const z of [YOKE - 0.12, YOKE + 0.12, 2.5]) b.lathe(m.iron, [[0.087, z - 0.03], [0.105, z - 0.03], [0.105, z + 0.03], [0.087, z + 0.03]], 14, () => dark());
  // Querbalken als Achse der Steine, darüber ein Joch mit Zugstangen
  const x0 = -ORBIT[1] - STONE.w / 2 - 0.1, x1 = ORBIT[0] + STONE.w / 2 + 0.1;
  b.block(m.iron, (x0 + x1) / 2, YOKE, 0, x1 - x0, 0.075, 0.075, tone(0x8e979e), 'x', 0.25); b.block(m.wood, (x0 + x1) / 2, 2.36, 0, x1 - x0, 0.11, 0.13, oak(10), 'x', 0.12);
  for (const x of [x0 + 0.03, x1 - 0.03]) { b.block(m.iron, x, (YOKE + 2.36) / 2, 0, 0.03, 2.44 - YOKE, 0.06, dark(), 'y', 0); b.blob(r.brass, v3(x, 2.46, 0), 0.05, 0.05, 0.05, tone(GOLD), 1, 1, 0, 10, 6); }
  // Schaber schieben das Pulver unter die Steine
  for (const s of [-1, 1]) { const a = s > 0 ? 0 : Math.PI; b.within(frame(v3(0, 0, 0), a), () => { b.beam(m.iron, v3(0, YOKE + 0.05, 0.07), v3(0, YOKE + 0.05, 0.62), 0.04, 0.04, dark(), { bevel: 0 }); b.beam(m.iron, v3(0, YOKE + 0.05, 0.6), v3(0, BED + 0.18, 0.6), 0.03, 0.03, dark(), { bevel: 0 }); b.within(frame(v3(0, BED + 0.1, 0.6), s > 0 ? 1.0 : 0.6), () => b.block(m.wood, 0, 0, 0, 0.42, 0.15, 0.03, shade(OAK_LIGHT, 18140 + s), 'x', 0.1)); }); }
};
/** Läuferstein, Achse X: heller Stein mit Eisenreifen in den Flanken und Buchse aus Messing. */
const runnerStone = (S: Ren, seed: number) => alongX(S, 0, () => {
  const { b, m, r } = S, { r: q, w } = STONE, n = b.far ? 14 : 36, c = (e: number) => shade(0xe0d2b4, seed + Math.floor((e / TAU) * 9), 0.09);
  b.lathe(m.stone, [[0.1, -w / 2], [q * 0.94, -w / 2], [q, -w / 2 + 0.025], [q, w / 2 - 0.025], [q * 0.94, w / 2], [0.1, w / 2]], n, c);
  if (!b.far) for (const s of [-1, 1]) { const y = (s * w) / 2; b.lathe(m.iron, s > 0 ? [[q * 0.72, y + 0.008], [q * 0.62, y + 0.008]] : [[q * 0.62, y - 0.008], [q * 0.72, y - 0.008]], n, () => dark()); for (let i = 0; i < 4; i++) { const e = (i / 4) * TAU; b.block(m.iron, Math.cos(e) * q * 0.42, y, Math.sin(e) * q * 0.42, Math.abs(Math.cos(e)) > 0.5 ? q * 0.5 : 0.06, 0.02, Math.abs(Math.cos(e)) > 0.5 ? 0.06 : q * 0.5, dark(), 'y', 0); } }
  b.lathe(r.brass, [[0.001, -w / 2 - 0.035], [0.1, -w / 2 - 0.035], [0.1, w / 2 + 0.035], [0.001, w / 2 + 0.035]], 14, () => tone(GOLD));
});

// ── Wasser ──────────────────────────────────────────
function buildWater(h: Hof) {
  const { M, a } = h, { b, m } = M, q = TANK, E = 0.18, white = tone(0xffffff), rubble = { bev: 0, tile: RUBBLE_TILE };
  for (const f of ['back', 'left', 'right', 'front'] as const) onFace(b, q, f, 0, (w) => wall(M, w, TH, [], 18150 + w));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, TH, 18152 + sx * 3 + sz, 0.5);
  b.quad(m.stone, v3(q.x0, TH, q.z1), v3(q.x1, TH, q.z1), v3(q.x1, TH, q.z0), v3(q.x0, TH, q.z0), tone(0x7d9088));
  for (const [i, [x0, x1, z0, z1]] of [[q.x0 + E, W.x - 0.26, q.z1 - E, q.z1], [W.x + 0.26, q.x1 - E, q.z1 - E, q.z1], [q.x0, q.x1, q.z0, q.z0 + E], [q.x0, q.x0 + E, q.z0 + E, q.z1], [q.x1 - E, q.x1, q.z0 + E, q.z1]].entries()) { b.slab(m.stone, x0, x1, TH, TH + 0.26, z0, z1, pick(QUOIN, 18156 + i), { bev: 0 }); b.slab(m.stone, x0 - 0.03, x1 + 0.03, TH + 0.26, TH + 0.33, z0 - 0.03, z1 + 0.03, pick(QUOIN, 18161 + i), { bev: 0.02, under: true }); }
  b.slab(m.stone, SPRING.x - 0.24, SPRING.x + 0.24, TH + 0.2, TH + 0.82, SPRING.z - 0.2, SPRING.z, pick(QUOIN, 18168), { bev: 0.03 }); b.slab(m.stone, SPRING.x - 0.3, SPRING.x + 0.3, TH + 0.82, TH + 0.91, SPRING.z - 0.23, SPRING.z + 0.05, pick(QUOIN, 18169), { bev: 0.025, under: true });
  b.beam(m.iron, v3(SPRING.x, TH + 0.6, SPRING.z - 0.04), v3(SPRING.x, TH + 0.585, SPRING.z + 0.13), 0.09, 0.08, dark(), { bevel: 0.28 });
  // Gerinne auf einem Joch
  b.slab(m.wood, W.x - 0.26, W.x + 0.26, LEVEL - 0.13, LEVEL - 0.07, q.z1 - 0.06, FLUME, oak(20), { bev: 0, under: true }); for (const s of [-1, 1]) b.slab(m.wood, W.x + s * 0.26 - 0.025, W.x + s * 0.26 + 0.025, LEVEL - 0.15, LEVEL + 0.1, q.z1 - 0.02, FLUME, oak(22 + s), { bev: 0.008, under: true });
  { const z = W.z - 1.1; b.block(m.wood, W.x, LEVEL - 0.19, z, 0.84, 0.1, 0.12, oak(25), 'x', 0.1); for (const s of [-1, 1]) b.beam(m.wood, v3(W.x + s * 0.44, 0, z), v3(W.x + s * 0.35, LEVEL - 0.22, z), 0.11, 0.11, shade(OAK_DARK, 18172 + s), { bevel: 0.12 }); }
  // Radgraben mit Lagern, Ablauf
  for (const s of [-1, 1]) { const x = W.x + s * 0.43; b.slab(m.rubble, x - 0.1, x + 0.1, 0, 0.5, W.z - 0.88, W.z + 0.88, white, rubble); b.slab(m.stone, x - 0.13, x + 0.13, 0.5, 0.58, W.z - 0.91, W.z + 0.91, pick(QUOIN, 18176 + s), { bev: 0.02 }); b.slab(m.stone, x - 0.1, x + 0.1, 0.58, W.y - 0.08, W.z - 0.17, W.z + 0.17, pick(QUOIN, 18179 + s), { bev: 0.03 }); b.block(m.iron, x, W.y - 0.01, W.z, 0.15, 0.22, 0.26, dark(), 'y', 0.15); }
  b.slab(m.rubble, W.x - 0.33, W.x + 0.33, 0, 0.5, W.z - 0.88, W.z - 0.72, white, rubble); b.slab(m.stone, W.x - 0.3, W.x + 0.3, 0.5, 0.579, W.z - 0.91, W.z - 0.69, pick(QUOIN, 18182), { bev: 0.02 });
  channelBed(h, RACE.map((p) => p.clone().setY(p.y - 0.05)), 0.46, 18184); drainChannel(b, a.m, RACE.map((p, i) => (i ? p : p.clone().setZ(W.z + 0.88))), 0.44, 18185, true);
}
/** Wasserrad mit der Welle, die unter der Schale endet; dort sitzt das Stockrad. */
const wheelShaft = (S: Ren, h: Hof) => {
  const { b, m } = S, end = P.x + CROWN - W.x;
  bucketWheel(b, h.a.m, WR, WW, BUCKETS, 18190);
  alongX(S, 0, () => b.lathe(m.wood, [[WR * 0.765, -WW / 2], [WR * 0.79, -WW / 2], [WR * 0.79, WW / 2], [WR * 0.765, WW / 2], [WR * 0.765, -WW / 2]], b.far ? 14 : 28, (e) => shade(OAK_DARK, 18192 + Math.floor((e / TAU) * 14 + 7), 0.08)));
  alongX(S, 0, () => b.lathe(m.wood, [[0.001, end - 0.09], [0.08, end - 0.09], [0.08, 0.57], [0.001, 0.57]], 12, (e) => shade(OAK, 18195 + Math.floor(e * 2), 0.09)));
  alongX(S, end, () => { for (const y of [-0.075, 0.075]) b.lathe(m.wood, [[0.081, y - 0.02], [PINION + 0.02, y - 0.02], [PINION + 0.02, y + 0.02], [0.081, y + 0.02]], b.far ? 10 : 20, () => shade(OAK_LIGHT, 18198)); if (!b.far) for (let i = 0; i < 12; i++) { const e = (i / 12) * TAU; b.block(m.wood, Math.cos(e) * (PINION - 0.02), 0, Math.sin(e) * (PINION - 0.02), 0.035, 0.14, 0.035, shade(OAK_DARK, i), 'y', 0.2); } });
  for (const x of [-1.05, 0.34]) alongX(S, x, () => b.lathe(m.iron, [[0.081, -0.03], [0.098, -0.03], [0.098, 0.03], [0.081, 0.03]], 12, () => dark()));
};

const spec = (kit: BauKit): AntikYard => {
  const S = (t: Hof['t'], a: Hof['a']) => { hofOf(kit, t, a); return renaissance(kit, a); }, hof = (t: Hof['t'], a: Hof['a']) => hofOf(kit, t, a), Z0 = cart(0), low = 0.05;
  return {
    key: 'pulvermuehle', distance: 58, fires: [],
    moving: [
      { name: 'rad', at: W, build: (t, a) => wheelShaft(S(t, a), hof(t, a)), move: (o, t) => { o.rotation.x = t * SPIN; } },
      { name: 'spindel', at: P, build: (t, a) => spindle(S(t, a)), move: (o, t) => { o.rotation.y = t * TURN; } },
      ...ORBIT.map((d, i) => ({ name: `stein${i}`, at: v3(P.x, YOKE, P.z), build: (t: Hof['t'], a: Hof['a']) => runnerStone(S(t, a), 18200 + i * 20), move: (o: THREE.Object3D, t: number) => { const e = t * TURN + i * Math.PI; o.position.set(Math.cos(e) * d, 0, -Math.sin(e) * d); o.rotation.order = 'YXZ'; o.rotation.set((-t * TURN * d) / STONE.r, e, 0); } })),
      { name: 'schieber', at: v3(P.x - PAN - 0.08, BED + 0.005, P.z), build: (t, a) => { const { b, m } = S(t, a); b.block(m.iron, 0, 0.1, 0, 0.03, 0.2, 0.36, tone(0x9aa3a9), 'y', 0); b.block(m.iron, 0, 0.3, 0, 0.03, 0.24, 0.04, dark(), 'y', 0); b.block(m.wood, 0, 0.44, 0, 0.05, 0.05, 0.24, shade(OAK_LIGHT, 18215), 'z', 0.2); }, move: (o, t) => { o.position.y = 0.17 * slideGate(t); } },
      { name: 'wagen', at: v3(TRACK, low, Z0), build: (t, a) => { const M = hof(t, a).M; truck(M, TW, TL, 18220); M.b.within(frame(v3(0, TRUCK.bed, 0)), () => tub(M, KEG.r, KEG.h, 18224)); for (const s of [-1, 1]) M.b.block(M.m.wood, 0, TRUCK.bed + 0.04, s * 0.3, 0.5, 0.08, 0.07, oak(30 + s), 'x', 0.1); }, move: (o, t) => { o.position.z = cart(t) - Z0; } },
      ...truckWheels(TW).map((w, i) => ({ name: `rad${i}`, at: w.clone().add(v3(TRACK, low, Z0)), build: (t: Hof['t'], a: Hof['a']) => truckWheel(hof(t, a).M, 18230 + i), move: (o: THREE.Object3D, t: number) => { o.position.z = cart(t) - Z0; o.rotation.x = (cart(t) - Z0) / TRUCK.r; } })),
      ...([-1, 1] as const).map((s) => ({ name: `tor${s}`, at: v3(TRACK + s * (DOOR.w / 2 + 0.01), 0.03, HOUSE.z1 + 0.1), build: (t: Hof['t'], a: Hof['a']) => lukeLeaf(S(t, a), -s as 1 | -1, DOOR.w / 2, DOOR.h - 0.03, true, 18240 + s), move: (o: THREE.Object3D, t: number) => { o.rotation.y = s * 2.3 * gate(t); } })),
      ...([-1, 1] as const).map((s) => ({ name: `laden${s}`, at: v3(FEED.x + s * (FEED.w / 2 + 0.01), FEED.y + 0.01, HOUSE.z1 + 0.09), build: (t: Hof['t'], a: Hof['a']) => lukeLeaf(S(t, a), -s as 1 | -1, FEED.w / 2, FEED.h - 0.02, true, 18244 + s), move: (o: THREE.Object3D, t: number) => { o.rotation.y = s * 2.5 * hatch(t); } })),
    ],
    fill: (t, a) => {
      a.b.lean = true;
      const h = hof(t, a), p = renaissance(kit, a), m = h.M.m;
      yard(t, R, rim, () => 0.93, 0.95);
      buildHouse(p); buildMill(p, h); buildWater(h);
      const x0 = HOUSE.x0 + 0.02, x1 = -1.18, z0 = HOUSE.z1 + 0.08, z1 = 1.55, onDais = (x: number, z: number) => Math.hypot(x - P.x, z - P.z) > 2.0;
      paving(a.b, a.m, x0, x1, z0, z1, 0.56, 0.06, 18250, onDais); kerbs(h, x0 - 0.05, x1 + 0.05, z0, z1 + 0.04, 0.1, 18251, 'lf'); kerbs(h, x0, x1 + 0.05, 1.25, z1 + 0.04, 0.1, 18252, 'r');
      paving(a.b, a.m, -0.15, 1.25, 2.32, 3.7, 0.52, 0.06, 18255); kerbs(h, -0.2, 1.3, 2.3, 3.74, 0.1, 18256, 'lrf');
      // Fässer auf einem Lagerholz, Säcke mit Mahlgut
      for (const z of [2.35, 2.85]) a.b.block(m.wood, -2.35, 0.06, z, 1.7, 0.12, 0.12, shade(OAK_DARK, 18260 + z), 'x', 0.1);
      for (let i = 0; i < 3; i++) a.b.within(frame(v3(-2.9 + i * 0.55, 0.36, 2.28), 0, Math.PI / 2), () => barrel(a.b, m.parts, v3(0, 0, 0), 0.72, 18262 + i)); for (let i = 0; i < 2; i++) a.b.within(frame(v3(-2.62 + i * 0.55, 0.8, 2.28), 0, Math.PI / 2), () => barrel(a.b, m.parts, v3(0, 0, 0), 0.72, 18266 + i));
      for (const [i, [x, z]] of [[-3.75, -1.3], [-3.8, -0.75], [-3.6, -0.2]].entries()) sack(a.b, m.parts, v3(x, 0, z), 0.72, 18270 + i);
      boxTree(a.b, p.r, 1.75, -2.55 + 0.35, 0, 18275); boxTree(a.b, p.r, -3.55, 1.35, 0, 18276);
      dressYard(t, R, rim, 52, 88, (x, z) => Math.hypot(x, z) < R - 0.35 && !(x > x0 - 0.25 && x < x1 + 0.3 && z < z1 + 0.3) && Math.hypot(x - P.x, z - P.z) > 2.35 && !(x > -0.5 && x < 1.55 && z > 1.5) && !(x > 2.4 && z < 2.9 && x < 4.2) && !(z < HOUSE.z1 + 0.3 && x < 1.4) && !(x > -3.6 && x < -1.2 && z > 1.9 && z < 3.4) && !(x < -3.2 && Math.abs(z) < 1.8));
    },
  };
};
export const pulvermuehleModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const PULVERMUEHLE_WORK: WorkSpot[] = [
  { at: [0.55, 2.0], face: Math.PI, job: 'prüft das Pulver in der Schale', path: [[0.55, 4.9], [0.55, 2.0]] },
  { at: [-1.35, 1.42], face: -2.4, job: 'zieht den Schieber und rollt das volle Fass ins Packhaus', path: [[-0.6, 4.9], [-0.9, 2.6], [-1.35, 1.42]] },
];

function water(g: THREE.Group, anims: Anim[]) {
  const run = waterMaterial(anims, 1.3), fall = waterMaterial(anims, 2.2), q = TANK, i = 0.17, S = v3(SPRING.x, LEVEL, SPRING.z + 0.36);
  g.add(ribbon(spout(v3(SPRING.x, TH + 0.59, SPRING.z + 0.13), v3(0, 0, 1), 0.23, TH + 0.6 - LEVEL, 8), 0.085, fall));
  const top = sheet([[q.x0 + i, q.z0 + i], [q.x1 - i, q.z0 + i], [q.x1 - i, q.z1 - i], [W.x + 0.25, q.z1 - i], [W.x - 0.25, q.z1 - i], [q.x0 + i, q.z1 - i]].map(([x, z]): [number, number] => [x - S.x, z - S.z]), poolMaterial(anims)); top.position.copy(S); g.add(top);
  g.add(ribbon([v3(W.x, LEVEL, q.z1 - i), v3(W.x, LEVEL - 0.012, W.z - 0.9), v3(W.x, LEVEL - 0.03, FLUME - 0.04)], 0.46, run), stream([v3(W.x, LEVEL - 0.05, FLUME - 0.05), v3(W.x, LEVEL - 0.075, FLUME + 0.05), v3(W.x, W.y + 0.89, W.z + 0.13), v3(W.x, W.y + 0.75, W.z + 0.21)], WW - 0.1, fall, 0.045));
  bucketWater(g, anims, { at: W, R: WR, w: WW - 0.06, n: BUCKETS, spin: SPIN, fill: [0.2, 0.62], full: 0.5, floor: 0.13 }, waterMaterial(anims, 0.12), fall, 2.2);
  const back = sheet([[-0.22, 0], [0.22, 0], [0.22, 0.92], [-0.22, 0.92]].map(([x, z]): [number, number] => [x, z + 2]), poolMaterial(anims)); back.position.set(W.x, 0.144, RACE[0].z - 2); g.add(back);
  g.add(drainWater(toRim([v3(W.x, 0.146, W.z + 0.27), ...RACE.slice(1)], 0.44).map((p) => p.clone().setY(p.y + 0.005)), 0.44, run), sink(RACE[2], 0.44, run));
  const foam = ribbon([v3(W.x, 0.152, W.z + 0.35), v3(W.x, 0.148, W.z + 0.9), v3(W.x, 0.144, W.z + 1.3)], 0.38, foamMaterial(anims, 1.4, 1.0, 0.38, 0.9)); foam.renderOrder = 2; foam.castShadow = false; g.add(foam);
  drops(g, anims, 26, 0.011, 0.42, (k, _s, s) => { const p = v3(W.x + (hash01(k + 7) - 0.5) * WW * 0.8, 0.15 + (0.5 + 0.8 * hash01(k * 3 + 1)) * s - 4.9 * s * s, W.z + lerp(0.62, 0.84, hash01(k * 5 + 2)) + (hash01(k * 9) - 0.3) * 0.7 * s); return p.y > 0.145 ? p : null; });
}

/** Mahlgut als loses Korn: helle, gelbe und dunkle Körner, die mit `mix` zu gleichmäßigem Pulver werden; `turn` = Drehung der Schaber. */
function gristMaterial() {
  const u = { uTime: { value: 0 }, uMix: { value: 0 }, uTurn: { value: 0 }, uSalt: { value: tone(SALT) }, uYellow: { value: tone(YELLOW) }, uBlack: { value: tone(BLACK) }, uPowder: { value: tone(POWDER) } };
  return {
    mat: material(0xffffff, u, 'pulvermuehle-korn', 'uniform float uMix, uTurn;\nuniform vec3 uSalt, uYellow, uBlack, uPowder;', `
      float r = length(vFlow), a = atan(vFlow.x, vFlow.y), w = uTurn * 0.55;
      vec2 q = mat2(cos(w), -sin(w), sin(w), cos(w)) * vFlow;
      float grain = flowNoise(q * 100.0 + 40.0), patchy = flowNoise(q * 5.0 + 9.0) - 0.5, k = grain + patchy * 0.7;
      vec3 raw = mix(uBlack, uYellow, smoothstep(0.36, 0.42, k)); raw = mix(raw, uSalt, smoothstep(0.54, 0.6, k));
      vec3 fine = uPowder * (0.86 + 0.28 * flowNoise(q * 130.0));
      diffuseColor.rgb = mix(raw, fine, uMix);
      float behind = fract((uTurn - a) / 3.14159265);
      diffuseColor.rgb *= 1.0 - 0.2 * (0.5 + 0.5 * sin(r * 46.0 + 1.6 * flowNoise(q * 5.0))) * (1.0 - 0.6 * behind);`, { roughness: 1, envMapIntensity: 0.3 }),
    set: (mix: number, turn: number) => { u.uMix.value = mix; u.uTurn.value = turn; },
  };
}
/** Mahlgut, Pulver in Schale und Fass. */
function powder(g: THREE.Group, anims: Anim[]) {
  const age = (from: number) => (t: number) => { const c = cycle(t, T); return c < from ? -1 : c - from; };
  pour(g, anims, [v3(FEED.x, FEED.y + 0.2, HOUSE.z1 - 0.7), v3(FEED.x, FEED.y + 0.05, HOUSE.z1 - 0.16), FALL.clone().add(v3(0, 0.05, 0)), v3(lerp(FALL.x, P.x, 0.5), BED + 0.07, P.z - 0.66)], { n: 190, size: 0.034, tones: GRAINS, time: 1.4, during: 4.2, width: 0.26, seed: 18300, age: age(2.2) });
  pour(g, anims, [v3(P.x - 0.75, BED + 0.06, P.z), SPOUT[0].clone().add(v3(0, 0.03, 0)), SPOUT[1].clone().add(v3(0, 0.03, 0)), v3(TRACK + 0.08, 0.84, P.z), v3(TRACK, 0.05 + TRUCK.bed + 0.24, P.z)], { n: 420, size: 0.022, tones: [POWDER, 0x786f68, 0xa09890], time: 1.1, during: 8, width: 0.22, seed: 18520, age: age(33.6) });
  // Dazwischen ein geschlossener Strom, damit es rieselt und nicht nur einzelne Körner fallen
  const inflow = [v3(FEED.x, FEED.y + 0.09, HOUSE.z1 - 0.5), v3(FEED.x, FEED.y + 0.035, HOUSE.z1 - 0.16), FALL.clone().add(v3(0, 0.03, 0)), v3(FALL.x + 0.01, FALL.y - 0.1, FALL.z + 0.09), v3(FALL.x + 0.02, BED + 0.05, FALL.z + 0.14)], outflow = [v3(P.x - 0.86, BED + 0.025, P.z), SPOUT[0].clone().add(v3(0, 0.02, 0)), SPOUT[1].clone().add(v3(0, 0.02, 0)), v3(TRACK + 0.1, 0.9, P.z), v3(TRACK + 0.06, 0.44, P.z)];
  const grist = streamMaterial(anims, 0xd8c890, 1.5, { streak: 0x8c8480, amount: 0.8, fine: 2.4, rough: 1 }), dust = streamMaterial(anims, POWDER, 1.5, { streak: 0xb0a89e, amount: 0.7, fine: 2.4, rough: 1 }), Lout = wayLength(outflow);
  g.add(stream(inflow, 0.2, grist.mat, 0.05), stream(outflow, 0.17, dust.mat, 0.045));
  const mix = gristMaterial(), pan = pool(PAN - 0.005, 0, v3(0, 0, 0), mix.mat); pan.position.set(P.x, BED, P.z); g.add(pan);
  const full = gristMaterial(), top = pool(KEG.r * 0.86, 0, v3(0, 0, 0), full.mat); g.add(top); full.set(1, 0);
  const step = (t: number) => {
    const c = cycle(t, T), k = level(t); pan.position.y = BED - 0.012 + 0.075 * k; pan.visible = k > 0.02;
    mix.set(track(c, [[7, 0], [30, 1]]), t * TURN);
    grist.set(c < 2.2 ? -1 : (c - 2.2) * 1.5, c < 6.4 ? -1 : (c - 6.4) * 1.5); dust.set(c < 33.6 ? -1 : Math.min(Lout, (c - 33.6) * 1.5), c < 41.6 ? -1 : (c - 41.6) * 1.5);
    const q = keg(t); top.visible = q > 0.01; top.position.set(TRACK, 0.05 + TRUCK.bed + 0.07 + 0.36 * q, cart(t)); top.scale.setScalar(lerp(0.96, 1.04, q));
  };
  step(0); anims.push(step);
}

/** Pulvermühle fürs Spiel. */
export function buildPulvermuehle(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  water(g, anims); powder(g, anims);
  return g;
}
