// Hochofen (Epoche 6, s_blastfurnace): gemauerter Schachtofen mit blauem Sternenfries. Links steht das Möllerhaus: Oben öffnet sich das Tor,
// ein Wagen mit Erz und Steinkohle rollt über die Gichtbrücke an den Schlund und kippt. Rechts hebt ein oberschlächtiges Wasserrad mit Nocken
// zwei große Bälge, Steine drücken sie wieder zu und blasen Luft in den Ofen. Vorn läuft das Roheisen aus dem Stich in ein Sandbett mit
// Formen („Masseln“). Ist es erkaltet, hebt der Drehkran den ganzen Kamm auf den Wagen, der ins Eisenlager im Erdgeschoss rollt.
// Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { blockRing } from './antike';
import { antikModel, buildAntikYard, drainChannel, drainWater, paving, sink, spout, toRim, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { ropeDrum, tipBox, TRUCK, truck, truckWheel, truckWheels } from './baustoff';
import { lukeLeaf, lukeRoom, luke } from './druck';
import { addSoftSmoke } from './effekte';
import { oreHeap, slagHeap, spot } from './erz';
import { cord, embers, hotMetal, IRON_DARK, piece, sparks, stretch, wedgeBellows } from './esse';
import { cycle, foamMaterial, moltenMaterial, poolMaterial, pour, ribbon, sheet, stream, track, waterMaterial, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { bucketWheel } from './kultur';
import { channelBed, kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { IRONWORK, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, RUBBLE_TILE, treeShield, wall, type Box } from './mittelalter';
import { coalHeap } from './ofen';
import { balustrade, boxTree, facade, hipRoof, renaissance, starCornice, stringCourse, tone, type Bay, type Ren } from './renaissance';
import { CART, CART_WHEELS, cartWheel, flatCart, hofOf, ironHoop, runner, sheave, steelBar, tapered } from './stahl';
import { BRICK_TILE, frame, pick, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, yard } from './urzeit';
import { bucketWater, drops } from './wasserbau';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 7.4, rim = (a: number) => 7.05 + 0.12 * Math.sin(a * 3 + 1.4) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 17001) - 0.5) * 0.4;
/** Ofen: Mitte, Höhe des Schachts, halbe Breite; Krone um den Schlund, Schlund. */
const F = v3(0.6, 0, -2.2), H = 4.7, TOP = 1.2, half = (y: number) => lerp(1.8, TOP, Math.pow(clamp(y / H, 0, 1), 0.85)), CROWN = 2.0, THICK = 0.28, HOLE = 0.52, ARCH = { w: 1.5, h: 1.95, T: 0.75 };
/** Möllerhaus und Gichtbrücke. */
const HOUSE: Box = { x0: -6.0, x1: -3.3, z0: -3.65, z1: -0.75 }, HX = (HOUSE.x0 + HOUSE.x1) / 2, EAVE = 7.25, RISE = 1.2, DECK = H + 0.2;
const DOOR = { w: 1.65, h: 2.1 }, UPPER = { w: 1.06, h: 1.42 }, SPAN = { x0: HOUSE.x1, x1: F.x - TOP }, BW = 0.62;
/** Gichtwagen: Breite, Länge, Höhe des Kastens; Anfang und Ende seiner Vorderkante. */
const TW = 0.7, TL = 0.95, BH = 0.42, NEAR = F.x - HOLE - 0.02, AWAY = -4.15;
/** Sandbett mit Masseln: Mitte, halbe Maße, Wanne (Sau) und Masseln (Ferkel). */
const BED = v3(F.x, 0, 2.1), BHX = 0.82, BHZ = 1.04, SAND_Y = 0.4, MELT = 0.375, SOW = { L: 1.84, w: 0.2 }, PIG = { L: 0.42, w: 0.2, n: 5, pitch: 0.36 };
const RUN = [v3(F.x, 0.86, F.z + half(0) - ARCH.T + 0.12), v3(F.x, 0.78, -0.1), v3(F.x, 0.5, 0.72), v3(F.x, 0.4, BED.z - SOW.L / 2 + 0.02)], RW = 0.18;
/** Drehkran: Mast, Ausladung; der Wagen steht genau gegenüber. */
const CRANE = v3((F.x + HX) / 2, 0, BED.z), ARM = F.x - CRANE.x, JIB = 3.05, HOOK = 0.62, HOME = BED.z, INSIDE = -2.35;
/** Wasserrad quer zum Hof: `WAT` dreht das Rad so, dass das Wasser nach rechts läuft. */
const W = v3(4.75, 1.3, 0.75), WR = 1.05, WW = 0.46, BUCKETS = 16, SPIN = 0.78, LEVEL = W.y + 1.2, TH = LEVEL - 0.18, FLUME = -0.07;
/** Bälge: Angel, Länge, Breite, Lage; Nocken: Abstand der Stange von der Welle, Länge. */
const BELL = { x: 2.62, y: 0.52, L: 1.45, W: 0.74 }, BZ = [F.z - 0.43, F.z + 0.43], REACH = 0.36, CAM = 0.6;
const LEAF = 0x3f6f5a, SOOT = new THREE.Color(0x3a2c26);

// ── Ablauf ──────────────────────────────────────────
const T = 64, FLOW = 0.9, RUN_L = wayLength(RUN), OPEN = 1, AT = OPEN + RUN_L / FLOW, STOP = 11.5;
/** Kran: Winkel (0 = Sandbett, −π = Wagen), Höhe des Hakenbalkens. */
const swing = (t: number) => track(cycle(t, T), [[19.5, -Math.PI / 2], [24, 0], [30.5, 0], [38, -Math.PI], [43, -Math.PI], [48, -Math.PI / 2]]);
const DOWN = MELT + 0.02 + HOOK, SET = CART.bed + 0.1 + HOOK;
const hook = (t: number) => track(cycle(t, T), [[24.2, 2.1], [26.4, DOWN], [27.4, DOWN], [30.4, 2.1], [38.2, 2.1], [40.4, SET], [41.2, SET], [43, 2.1]]);
const LIFT = 27.4, DROP = 41;
const cart = (t: number) => track(cycle(t, T), [[42.6, HOME], [48, INSIDE], [55.2, INSIDE], [60.4, HOME]]);
const gate = (t: number) => track(cycle(t, T), [[39.6, 0], [42, 1], [48, 1], [50, 0], [52.8, 0], [55, 1], [60.2, 1], [62.4, 0]]);
/** Gichtwagen, zweimal je Abstich. */
const U = T / 2, ride = (t: number) => track(cycle(t, U), [[2.4, AWAY], [8.6, NEAR], [15.2, NEAR], [21.2, AWAY]]);
const tip = (t: number) => 0.95 * track(cycle(t, U), [[8.8, 0], [10.6, 1], [12.4, 1], [14.6, 0]]);
const upper = (t: number) => track(cycle(t, U), [[0, 0], [2.4, 1], [21.4, 1], [23.8, 0]]);
/** Balg `i`: Höhe der Stange über der Welle (Berührpunkt); die Nocke hebt, dann drückt der Stein ihn zu. */
const PM = Math.acos(REACH / CAM), bar = (t: number, i: number) => {
  const p = ((((t * SPIN + (i * Math.PI) / 2 + PM) % Math.PI) + Math.PI) % Math.PI), hi = REACH * Math.tan(PM);
  return p < 2 * PM ? REACH * Math.tan(p - PM) : lerp(hi, -hi, smoothstep((p - 2 * PM) / ((Math.PI - 2 * PM) * 0.92), 0, 1));
};
const slope = (t: number, i: number) => (W.y + bar(t, i) - 0.11 - BELL.y) / (W.x - REACH - BELL.x);

const dark = () => tone(IRON_DARK), oak = (s: number) => shade(OAK, 17100 + s, 0.09);

// ── Ofen ────────────────────────────────────────────
function buildFurnace(S: Ren, h: Hof) {
  const { M } = h, { b, m } = M, c = TOP - THICK;
  b.within(frame(F), () => {
    blockRing(b, m.stone, half(0) + 0.15, half(0) + 0.15, 0.4, -0.05, 0.24, 0.66, 17010, (s) => pick(QUOIN, s), 0.03);
    tapered(M, { w: half, y0: 0, y1: H, seed: 6, arch: ARCH, tint: 0xfff0dc });
    for (const y of [2.45, 3.5]) ironHoop(M, half(y), y);
    // Krone: Backstein, blauer Fries, innen verrußt; vier Bögen, links kommt der Gichtwagen herein
    blockRing(b, m.stone, TOP + 0.13, TOP + 0.13, 0.5, H - 0.12, H + 0.06, 0.6, 17020, (s) => pick(QUOIN, s), 0.03);
    const q: Box = { x0: -TOP, x1: TOP, z0: -TOP, z1: TOP }, y0 = H + 0.06, h1 = CROWN - 0.06;
    for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, y0, (w) => {
      facade(S, w, h1, [{ x: 0, y: DECK - y0, w: UPPER.w, h: 1.12, kind: 'open', T: THICK }], 1702 + w);
      if (f !== 'left') balustrade(S, v3(-UPPER.w / 2, DECK - y0, -0.13), v3(UPPER.w / 2, DECK - y0, -0.13), 17025, { h: 0.4, ends: [false, false], gap: 0.2 });
      starCornice(S, w, h1 - 0.7, 17024, { corner: f === 'left' || f === 'right' ? 0.226 : 0.23, stars: 0.5 });
    });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx * TOP, sz * TOP, sx, sz, y0, H + CROWN - 0.72, 17026 + sx * 3 + sz, 0.55);
    // Innenwände der Krone
    for (let k = 0; k < 4; k++) b.within(frame(v3(0, 0, 0), (k * Math.PI) / 2), () => {
      const e = UPPER.w / 2 + 0.02, sq = (x0: number, x1: number, y1: number, y2: number) => b.quad(m.brick, v3(x0, y1, -c), v3(x1, y1, -c), v3(x1, y2, -c), v3(x0, y2, -c), tone(0xc08a74), BRICK_TILE, [0, 0], [0.55, 0.85]);
      sq(-c, -e, H, H + CROWN); sq(e, c, H, H + CROWN); sq(-e, e, DECK + 1.1, H + CROWN);
    });
    blockRing(b, m.stone, TOP + 0.24, TOP + 0.24, THICK + 0.26, H + CROWN, H + CROWN + 0.14, 0.5, 17030, (s) => pick(QUOIN, s).lerp(SOOT, 0.12), 0.03);
    // Bühne um den Schlund, Schlund mit glühender Tiefe
    blockRing(b, m.stone, c, c, c - HOLE, H, DECK, 0.4, 17034, (s) => pick(QUOIN, s).lerp(SOOT, 0.35), 0.02);
    for (let k = 0; k < 4; k++) b.within(frame(v3(0, 0, 0), (k * Math.PI) / 2), () => b.quad(m.brick, v3(-HOLE, H - 0.9, -HOLE), v3(HOLE, H - 0.9, -HOLE), v3(HOLE, DECK, -HOLE), v3(-HOLE, DECK, -HOLE), tone(0xd06038), BRICK_TILE, [0, 0], [0.9, 0.5]));
    b.quad(m.stone, v3(-HOLE, H - 0.9, HOLE), v3(HOLE, H - 0.9, HOLE), v3(HOLE, H - 0.9, -HOLE), v3(-HOLE, H - 0.9, -HOLE), tone(0x6a2a14));
    b.within(frame(v3(0, 2.98, half(2.98) + 0.05), 0, -0.13), () => treeShield(M, 0.8, 0x2f6b8c, 6));
    // Stichloch: eiserne Platte mit Lehmkranz
    const z = half(0) - ARCH.T + 0.02;
    b.quad(m.iron, v3(-0.42, 0.6, z), v3(0.42, 0.6, z), v3(0.42, 1.4, z), v3(-0.42, 1.4, z), dark());
    if (!b.far) { b.within(frame(v3(0, 0.92, z)), () => b.tube(m.stone, range(0, Math.PI, 8).map((a) => v3(Math.cos(a) * 0.15, Math.sin(a) * 0.17, 0.03)), [0.06], tone(0xb8785a), 7)); for (const x of [-0.34, 0.34]) for (const y of [0.7, 1.3]) b.blob(m.iron, v3(x, y, z + 0.02), 0.035, 0.035, 0.025, tone(IRONWORK), 1, 1, 0, 7, 4); }
  });
}

// ── Möllerhaus und Gichtbrücke ──────────────────────
function buildHouse(S: Ren, h: Hof) {
  const { b, m } = S, base = 0.4, pane = (x: number, y: number, w = 0.72): Bay => ({ x, y, w, h: 1.05, kind: 'cross', top: 'flat' });
  const gateBay = luke(0, 0, DOOR.w, DOOR.h, 0.3), up = luke(0, DECK, UPPER.w, UPPER.h, 0.24);
  for (const f of ['front', 'back', 'left', 'right'] as const) {
    const bays: Bay[] = f === 'front' ? [gateBay, pane(-0.62, 3.25), pane(0.62, 3.25), pane(-0.62, 5.2, 0.62), pane(0.62, 5.2, 0.62)] : f === 'right' ? [up] : [pane(-0.7, 1.1), pane(0.7, 1.1), pane(0, 3.25), pane(-0.7, 5.2, 0.62), pane(0.7, 5.2, 0.62)];
    onFace(b, HOUSE, f, 0, (w) => {
      facade(S, w, EAVE, bays, 1704 + w);
      for (const [x0, x1] of f === 'front' ? [[-w / 2 - 0.05, -DOOR.w / 2 - 0.3], [DOOR.w / 2 + 0.3, w / 2 + 0.05]] : [[-w / 2 - 0.05, w / 2 + 0.05]]) b.slab(m.stone, x0, x1, 0, base, -0.02, 0.07, tone(0xe2caa0), { bev: b.far ? 0 : 0.02 });
      if (f === 'right') for (const [x0, x1] of [[-w / 2, -BW - 0.12], [BW + 0.12, w / 2]]) b.within(frame(v3((x0 + x1) / 2, 0, 0)), () => stringCourse(S, x1 - x0, DECK - 0.22, 17042)); else for (const y of [2.72, DECK - 0.22]) stringCourse(S, w, y, 17040 + y);
      starCornice(S, w, EAVE - 0.68, 17044, { corner: f === 'left' || f === 'right' ? 0.296 : 0.3, stars: 0.55 });
      // Eisenlager im Erdgeschoss: gestapelte Masseln
      if (f === 'front') lukeRoom(S, gateBay, 2.5, 17046, () => { for (const x of [-0.92, 0.92]) for (let j = 0; j < 7; j++) for (let k = 0; k < 6; k++) b.within(frame(v3(x, 0.07 + j * 0.125, -0.42 - k * 0.32), j % 2 ? 0.04 : -0.03), () => steelBar(b, m.iron, 0.4, 0.115, 0.2, 17048 + j * 9 + k, 0x7d858e)); for (let j = 0; j < 5; j++) for (let k = 0; k < 4; k++) b.within(frame(v3(-0.36 + k * 0.24, 0.07 + j * 0.125, -2.24), Math.PI / 2), () => steelBar(b, m.iron, 0.4, 0.115, 0.2, 17090 + j * 7 + k, 0x7d858e)); }, { side: 0.34, up: 0.2, tint: 0xe8c890 });
      // Möllerboden: Kohle und Erz
      if (f === 'right') lukeRoom(S, up, 2.3, 17050, () => { coalHeap(h.t, v3(-0.42, 0, -1.72), 0.44, 0.75, 0.12, 17052); oreHeap(h.t, h.a.bronze, v3(0.42, 0, -1.72), 0.42, 0.62, b.far ? 8 : 60, 17054, ORE); }, { side: 0.42, up: 0.16, tint: 0xe0bc88 });
    });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(S, sx < 0 ? HOUSE.x0 : HOUSE.x1, sz < 0 ? HOUSE.z0 : HOUSE.z1, sx, sz, base + 0.02, EAVE - 0.7, 17056 + sx * 3 + sz, 0.6);
  hipRoof(S, HOUSE, EAVE + 0.06, RISE, 17060, 0.34);
  // Gichtbrücke auf einem hohen Bogen
  const L = SPAN.x1 - SPAN.x0, q: Box = { x0: SPAN.x0, x1: SPAN.x1, z0: F.z - BW, z1: F.z + BW }, arch = (T0: number): Bay => ({ x: -0.18, y: 0, w: 1.72, h: 4.05, kind: 'open', T: T0 });
  onFace(b, q, 'front', 0, (w) => { facade(S, w, DECK - 0.14, [arch(BW * 2)], 17062); stringCourse(S, w, DECK - 0.2, 17063, 0.12, 0.2); });
  onFace(b, q, 'back', 0, (w) => { facade(S, w, DECK - 0.14, [{ ...arch(0.05), x: 0.18 }], 17064); stringCourse(S, w, DECK - 0.2, 17065, 0.12, 0.2); });
  const n = b.far ? 1 : 6; for (let i = 0; i < n; i++) b.slab(m.stone, lerp(SPAN.x0, SPAN.x1 + 0.02, i / n) + 0.005, lerp(SPAN.x0, SPAN.x1 + 0.02, (i + 1) / n) - 0.005, DECK - 0.16, DECK, F.z - BW + 0.02, F.z + BW - 0.02, pick(QUOIN, 17066 + i), { bev: 0.012 });
  for (const s of [-1, 1]) { balustrade(S, v3(SPAN.x0 + 0.14, DECK, F.z + s * (BW + 0.02)), v3(SPAN.x1 - 0.3, DECK, F.z + s * (BW + 0.02)), 17068 + s, { h: 0.62, ends: [false, false], gap: 0.26 }); b.block(m.iron, (AWAY - 0.8 + NEAR - 0.1) / 2, DECK + 0.012, F.z + s * (TW / 2 + 0.05), NEAR - 0.1 - AWAY + 0.8, 0.024, 0.07, dark(), 'x', 0); }
  void L;
}
const ORE = [0xa85a3a, 0x8e4a32, 0xc0714a, 0x7a4636];

// ── Gebläse und Wasser ──────────────────────────────
/** Quersystem des Wasserrads: +Z zeigt nach rechts, +X nach hinten. */
const WAT = () => frame(v3(W.x, 0, W.z), Math.PI / 2);
const TANK: Box = { x0: -0.62, x1: 0.62, z0: -2.92, z1: -1.72 }, SPRING = v3(0, 0, -2.7), RACE = [v3(0, 0.15, -0.6), v3(0, 0.13, 1.35), v3(0, 0.115, 1.98)], GW = 0.46;
function buildWater(h: Hof) {
  const { M, a } = h, { b, m } = M, q = TANK, E = 0.18, rubble = { bev: 0, tile: RUBBLE_TILE }, white = tone(0xffffff);
  b.within(WAT(), () => {
    for (const f of ['back', 'left', 'right', 'front'] as const) onFace(b, q, f, 0, (w) => wall(M, w, TH, [], 1710 + w));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, TH, 17112 + sx * 3 + sz, 0.5);
    b.quad(m.stone, v3(q.x0, TH, q.z1), v3(q.x1, TH, q.z1), v3(q.x1, TH, q.z0), v3(q.x0, TH, q.z0), tone(0x7d9088));
    for (const [i, [x0, x1, z0, z1]] of [[q.x0 + E, -0.27, q.z1 - E, q.z1], [0.27, q.x1 - E, q.z1 - E, q.z1], [q.x0, q.x1, q.z0, q.z0 + E], [q.x0, q.x0 + E, q.z0 + E, q.z1], [q.x1 - E, q.x1, q.z0 + E, q.z1]].entries()) { b.slab(m.stone, x0, x1, TH, TH + 0.27, z0, z1, pick(QUOIN, 17116 + i), { bev: 0 }); b.slab(m.stone, x0 - 0.03, x1 + 0.03, TH + 0.27, TH + 0.34, z0 - 0.03, z1 + 0.03, pick(QUOIN, 17121 + i), { bev: 0.02, under: true }); }
    b.slab(m.stone, -0.25, 0.25, TH + 0.2, TH + 0.86, SPRING.z - 0.2, SPRING.z, pick(QUOIN, 17128), { bev: 0.03 }); b.slab(m.stone, -0.31, 0.31, TH + 0.86, TH + 0.95, SPRING.z - 0.23, SPRING.z + 0.05, pick(QUOIN, 17129), { bev: 0.025, under: true });
    b.beam(m.iron, v3(0, TH + 0.63, SPRING.z - 0.04), v3(0, TH + 0.615, SPRING.z + 0.14), 0.1, 0.09, dark(), { bevel: 0.28 });
    // Gerinne auf einem Joch
    b.slab(m.wood, -0.27, 0.27, LEVEL - 0.13, LEVEL - 0.07, q.z1 - 0.06, FLUME, oak(1), { bev: 0, under: true }); for (const s of [-1, 1]) b.slab(m.wood, s * 0.27 - 0.03, s * 0.27 + 0.03, LEVEL - 0.15, LEVEL + 0.11, q.z1 - 0.02, FLUME, oak(3 + s), { bev: 0.008, under: true });
    b.block(m.wood, 0, LEVEL - 0.2, -1.22, 0.9, 0.11, 0.13, oak(6), 'x', 0.1); for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.46, 0, -1.22), v3(s * 0.36, LEVEL - 0.23, -1.22), 0.12, 0.12, shade(OAK_DARK, 17132 + s), { bevel: 0.12 });
    // Radgraben, Lager, Ablauf
    for (const s of [-1, 1]) { const x = s * 0.44; b.slab(m.rubble, x - 0.1, x + 0.1, 0, 0.56, -1.06, 1.06, white, rubble); b.slab(m.stone, x - 0.13, x + 0.13, 0.56, 0.64, -1.09, 1.09, pick(QUOIN, 17136 + s), { bev: 0.02 }); b.slab(m.stone, x - 0.1, x + 0.1, 0.64, W.y - 0.1, -0.2, 0.2, pick(QUOIN, 17139 + s), { bev: 0.03 }); b.block(m.iron, x, W.y - 0.01, 0, 0.17, 0.26, 0.3, dark(), 'y', 0.15); }
    b.slab(m.rubble, -0.34, 0.34, 0, 0.56, -1.06, -0.88, white, rubble); b.slab(m.stone, -0.31, 0.31, 0.56, 0.639, -1.09, -0.85, pick(QUOIN, 17142), { bev: 0.02 });
    channelBed(h, RACE.map((p) => p.clone().setY(p.y - 0.05)), GW + 0.02, 17144); drainChannel(b, a.m, RACE.map((p, i) => (i ? p : p.clone().setZ(1.06))), GW, 17145, true);
    // Böcke der Nockenwelle
    for (const x of [1.72, 3.78]) { for (const s of [-1, 1]) { b.beam(m.wood, v3(x, 0, s * 0.42), v3(x, W.y - 0.06, s * 0.07), 0.14, 0.14, shade(OAK_DARK, 17150 + x + s), { up: v3(1, 0, 0), bevel: 0.12 }); b.block(m.stone, x, 0.05, s * 0.42, 0.32, 0.16, 0.32, pick(QUOIN, 17152 + x + s), 'y', 0.1); } b.block(m.iron, x, W.y, 0, 0.14, 0.26, 0.28, dark(), 'y', 0.15); b.block(m.wood, x, 0.55, 0, 0.1, 0.12, 0.62, oak(x), 'z', 0.1); }
  });
}
const wheelShaft = (S: Ren, h: Hof) => {
  const { b, m } = S, axis = (x: number, fn: () => void) => b.within(frame(v3(x, 0, 0), 0, 0, -Math.PI / 2), fn);
  bucketWheel(b, h.a.m, WR, WW, BUCKETS, 17160);
  axis(0, () => b.lathe(m.wood, [[WR * 0.765, -WW / 2], [WR * 0.79, -WW / 2], [WR * 0.79, WW / 2], [WR * 0.765, WW / 2], [WR * 0.765, -WW / 2]], b.far ? 14 : 32, (e) => shade(OAK_DARK, 17162 + Math.floor((e / TAU) * 16 + 7), 0.08)));
  axis(0, () => b.lathe(m.wood, [[0.001, -0.58], [0.1, -0.58], [0.1, 3.94], [0.001, 3.94]], b.far ? 8 : 14, (e) => shade(OAK, 17165 + Math.floor(e * 2), 0.09)));
  BZ.forEach((z, i) => { for (const f of [0, 1]) { const e = -Math.PI / 2 + (i * Math.PI) / 2 + f * Math.PI, P = (r: number) => v3(W.z - z, Math.cos(e) * r, Math.sin(e) * r); b.beam(m.wood, P(0.05), P(CAM - 0.03), 0.13, 0.15, shade(OAK_LIGHT, 17170 + i * 2 + f), { up: v3(1, 0, 0), w1: 0.13, h1: 0.09, bevel: 0.14 }); b.beam(m.iron, P(CAM - 0.12), P(CAM), 0.15, 0.1, dark(), { up: v3(1, 0, 0), bevel: 0.2 }); } b.within(frame(v3(W.z - z, 0, 0), 0, 0, -Math.PI / 2), () => b.lathe(m.iron, [[0.1, -0.12], [0.125, -0.12], [0.125, 0.12], [0.1, 0.12]], 14, () => dark())); });
};
function buildBellows(h: Hof) {
  const { b, m } = h.M, B = BELL;
  BZ.forEach((z, i) => {
    b.slab(m.wood, B.x - 0.12, B.x + B.L, B.y - 0.09, B.y, z - B.W / 2, z + B.W / 2, oak(20 + i), { bev: 0.012, under: true });
    for (const x of [B.x + 0.08, B.x + B.L - 0.14]) b.slab(m.stone, x - 0.1, x + 0.1, 0, B.y - 0.09, z - 0.3, z + 0.3, pick(QUOIN, 17180 + i + x * 3), { bev: 0.02 });
    // Düse in den Ofen, mit Steinkranz
    b.tube(m.iron, [v3(B.x - 0.02, B.y + 0.06, z), v3(B.x - 0.18, B.y + 0.1, lerp(z, F.z, 0.25)), v3(F.x + half(0.75) - 0.15, 0.75, lerp(z, F.z, 0.62))], [0.12, 0.09, 0.06], tone(0xc98d4c), 10);
  });
  b.within(frame(v3(F.x + half(0.75) + 0.02, 0.75, F.z), Math.PI / 2, -0.15), () => { for (const [x0, x1, y0, y1] of [[-0.46, 0.46, -0.32, -0.16], [-0.46, 0.46, 0.16, 0.34], [-0.46, -0.28, -0.16, 0.16], [0.28, 0.46, -0.16, 0.16]]) b.slab(m.stone, x0, x1, y0, y1, -0.1, 0.09, pick(QUOIN, 17190 + x0 * 9 + y0 * 5), { bev: 0.02, under: true }); b.quad(m.iron, v3(-0.29, -0.17, 0.03), v3(0.29, -0.17, 0.03), v3(0.29, 0.17, 0.03), v3(-0.29, 0.17, 0.03), dark()); });
}
/** Stange auf dem Balg mit Druckstein, dreht um die Angel. */
const presser = (h: Hof, i: number) => {
  const { b, m } = h.M;
  b.block(m.wood, 1.02, 0.17, 0, 2.0, 0.12, 0.14, shade(OAK_DARK, 17200 + i), 'x', 0.12); b.block(m.iron, 1.88, 0.105, 0, 0.3, 0.02, 0.15, dark(), 'x', 0);
  b.block(m.stone, 1.14, 0.38, 0, 0.44, 0.3, 0.4, pick(QUOIN, 17203 + i), 'x', 0.1); for (const x of [0.98, 1.3]) { b.block(m.iron, x, 0.38, 0, 0.05, 0.32, 0.425, dark(), 'y', 0); }
  b.block(m.iron, 0.02, 0.15, 0, 0.12, 0.2, 0.3, dark(), 'z', 0.12);
};

// ── Sandbett, Kran, Wagen ───────────────────────────
/** Umriss des Kamms (Sau mit Ferkeln) um die Bettmitte; der Einguss liegt bei −Z. */
const pigZ = (k: number) => (k - (PIG.n - 1) / 2) * PIG.pitch;
const comb = (): Array<[number, number]> => {
  const w = SOW.w / 2, e = w + PIG.L, L = SOW.L / 2, right = range(0, PIG.n - 1, PIG.n - 1).flatMap((k): Array<[number, number]> => { const z = pigZ(k), p = PIG.w / 2; return [[w, z - p], [e, z - p], [e, z + p], [w, z + p]]; });
  return [[-w, -L], [w, -L], ...right, [w, L], [-w, L], ...right.slice().reverse().map(([x, z]): [number, number] => [-x, z])];
};
function buildBed(h: Hof) {
  const { M } = h, { b, m } = M, sand = (s: number) => shade(0xc8a26a, 17210 + s, 0.07), P = (x0: number, x1: number, z0: number, z1: number, s: number) => b.slab(m.stone, x0, x1, 0.22, SAND_Y + 0.008 * (hash01(s) - 0.5), z0, z1, sand(s), { bev: 0.018 });
  runner(M, RUN, RW, 17205);
  b.within(frame(v3(BED.x, 0, BED.z)), () => {
    const w = SOW.w / 2, e = w + PIG.L, L = SOW.L / 2, p = PIG.w / 2;
    // Einfassung aus Quadern, vorn am Einlauf offen für die Rinne
    for (const s of [-1, 1]) { const n = b.far ? 1 : 4; for (let i = 0; i < n; i++) b.slab(m.stone, s * (BHX + 0.09) - 0.09, s * (BHX + 0.09) + 0.09, 0, SAND_Y + 0.07, lerp(-BHZ - 0.18, BHZ + 0.18, i / n) + 0.005, lerp(-BHZ - 0.18, BHZ + 0.18, (i + 1) / n) - 0.005, pick(QUOIN, 17220 + i + s * 5), { bev: 0.025 }); b.slab(m.stone, s > 0 ? RW / 2 + 0.02 : -BHX, s > 0 ? BHX : -RW / 2 - 0.02, 0, SAND_Y + 0.068, -BHZ - 0.18, -BHZ, pick(QUOIN, 17230 + s), { bev: 0.025 }); }
    b.slab(m.stone, -BHX, BHX, 0, SAND_Y + 0.068, BHZ, BHZ + 0.18, pick(QUOIN, 17234), { bev: 0.025 });
    b.quad(m.stone, v3(-BHX, 0.27, BHZ), v3(BHX, 0.27, BHZ), v3(BHX, 0.27, -BHZ), v3(-BHX, 0.27, -BHZ), tone(0x6a5038));
    for (const s of [-1, 1]) {
      const X = (a: number, c: number): [number, number] => (s > 0 ? [a, c] : [-c, -a]);
      P(...X(e, BHX), -BHZ, BHZ, 1 + s);
      for (let k = 0; k <= PIG.n; k++) { const z0 = k ? pigZ(k - 1) + p : -BHZ, z1 = k < PIG.n ? pigZ(k) - p : BHZ; P(...X(w, e), z0, z1, 5 + k + s * 9); }
    }
    P(-w, w, L, BHZ, 3);
  });
}
/** Gegossener Kamm als Körper; Ursprung = Mitte der Oberseite. */
const combBar = (b: Hof['M']['b'], mat: THREE.Material) => { const c = tone(0x7f8790), d = 0.1; b.block(mat, 0, -d / 2, 0, SOW.w, d, SOW.L, c, 'z', 0.18); for (let k = 0; k < PIG.n; k++) for (const s of [-1, 1]) b.block(mat, s * (SOW.w / 2 + PIG.L / 2 - 0.02), -d / 2 - 0.002, pigZ(k), PIG.L + 0.04, d - 0.006, PIG.w, shade(0x7f8790, k + s, 0.06), 'x', 0.18); };
function buildCrane(h: Hof) {
  const { b, m } = h.M;
  b.within(frame(CRANE), () => { b.lathe(m.stone, [[0.5, 0], [0.5, 0.2], [0.42, 0.24], [0.42, 0.42], [0.001, 0.44]], b.far ? 10 : 20, (e) => pick(QUOIN, 17240 + Math.floor((e / TAU) * 8))); b.lathe(m.iron, [[0.17, 0.43], [0.17, 0.5], [0.001, 0.5]], 14, () => dark()); });
}
/** Drehender Teil des Krans; Ursprung am Mastfuß, Ausleger nach +X. */
const craneArm = (h: Hof) => {
  const { M } = h, { b, m } = M, y = JIB;
  b.block(m.wood, 0, (y + 0.5) / 2 + 0.2, 0, 0.26, y - 0.1, 0.26, shade(OAK, 17250), 'y', 0.12);
  for (const s of [-1, 1]) { b.block(m.wood, ARM / 2 - 0.05, y, s * 0.13, ARM + 0.65, 0.17, 0.1, oak(30 + s), 'x', 0.1); b.beam(m.wood, v3(0.1, 1.45, s * 0.12), v3(ARM * 0.66, y - 0.06, s * 0.12), 0.1, 0.14, oak(34 + s), { bevel: 0.1 }); }
  for (const yy of [0.75, 1.4, y - 0.18]) b.block(m.iron, 0, yy, 0, 0.29, 0.07, 0.29, dark(), 'y', 0);
  b.block(m.iron, ARM, y, 0, 0.05, 0.05, 0.42, dark(), 'z', 0); b.block(m.iron, 0.02, y + 0.22, 0, 0.05, 0.05, 0.36, dark(), 'z', 0); for (const s of [-1, 1]) b.block(m.wood, 0.02, y + 0.16, s * 0.14, 0.12, 0.26, 0.05, oak(38 + s), 'y', 0);
  // Winde am Mast mit Zahnrad und Kurbel
  for (const s of [-1, 1]) b.block(m.wood, -0.24, 0.98, s * 0.27, 0.46, 0.12, 0.07, oak(40 + s), 'x', 0.1);
  for (const s of [-1, 1]) b.block(m.wood, 0, 0.98, s * 0.17, 0.12, 0.12, 0.24, oak(43 + s), 'z', 0.1);
};
const winch = (h: Hof) => { ropeDrum(h.M, 0.13, 0.46, 17260); const { b, m } = h.M; b.block(m.iron, 0, 0, 0, 0.05, 0.05, 0.86, dark(), 'z', 0); for (const s of [-1, 1]) { b.beam(m.iron, v3(0, 0, s * 0.42), v3(0, s * 0.3, s * 0.42), 0.04, 0.04, dark(), { bevel: 0 }); b.block(m.wood, 0, s * 0.3, s * 0.53, 0.05, 0.05, 0.22, shade(OAK_LIGHT, s), 'z', 0.2); } };
/** Hakenbalken mit vier Ketten und Haken; Ursprung = Kranachse, Balken bei x = ARM, Haken `HOOK` darunter. */
const spreader = (h: Hof) => {
  const { b, m } = h.M;
  b.within(frame(v3(ARM, 0, 0)), () => {
    b.block(m.wood, 0, 0, 0, 0.12, 0.13, 1.5, shade(OAK, 17270), 'z', 0.12); b.block(m.iron, 0, 0.09, 0, 0.16, 0.06, 0.16, dark(), 'y', 0);
    if (!b.far) b.tube(m.iron, range(0, Math.PI, 6).map((e) => v3(0, 0.11 + Math.sin(e) * 0.1, Math.cos(e) * 0.07)), [0.02], dark(), 6);
    for (const z of [-0.54, 0.54]) { b.block(m.iron, 0, 0, z, 0.14, 0.15, 0.06, dark(), 'y', 0); if (b.far) { b.block(m.iron, 0, -0.3, z, 0.03, 0.5, 0.03, dark(), 'y', 0); continue; }
      for (let i = 0; i < 9; i++) b.within(frame(v3(0, -0.1 - i * 0.042, z), i % 2 ? Math.PI / 2 : 0), () => b.tube(m.iron, range(0, TAU, 8).map((e) => v3(Math.cos(e) * 0.018, Math.sin(e) * 0.03, 0)), [0.008], dark(), 5));
      // Zange greift links und rechts um die Sau
      for (const s of [-1, 1]) b.tube(m.iron, [v3(0, -0.46, z), v3(s * 0.13, -0.53, z), v3(s * 0.14, -0.66, z), v3(s * 0.075, -0.735, z)], [0.018], dark(), 6);
    }
  });
};
const spec = (kit: BauKit): AntikYard => {
  const S = (t: Hof['t'], a: Hof['a']) => { hofOf(kit, t, a); return renaissance(kit, a); }, hof = (t: Hof['t'], a: Hof['a']) => hofOf(kit, t, a), TRUCK0 = ride(0);
  return {
    key: 'hochofen', distance: 66,
    fires: [{ at: v3(F.x, H - 0.35, F.z), r: 0.42, h: 3.3, light: 9 }, { at: v3(F.x + 0.14, H - 0.35, F.z - 0.16), r: 0.36, h: 2.0 }, torchFlame(v3(2.55, 0, 3.9)), torchFlame(v3(-2.9, 0, 0.35))],
    moving: [
      { name: 'rad', at: W, ry: Math.PI / 2, build: (t, a) => wheelShaft(S(t, a), hof(t, a)), move: (o, t) => { o.rotation.x = t * SPIN; } },
      ...BZ.flatMap((z, i) => [
        { name: `balg${i}`, at: v3(BELL.x, BELL.y, z), ry: Math.PI / 2, build: (_t: Hof['t'], a: Hof['a']) => wedgeBellows(a.b, a.m, BELL.L, BELL.W, 17300 + i), move: (o: THREE.Object3D, t: number) => { o.scale.y = slope(t, i) * BELL.L; } },
        { name: `druckstange${i}`, at: v3(BELL.x, BELL.y, z), build: (t: Hof['t'], a: Hof['a']) => presser(hof(t, a), i), move: (o: THREE.Object3D, t: number) => { o.rotation.z = Math.atan(slope(t, i)); } },
      ]),
      { name: 'kran', at: CRANE, build: (t, a) => craneArm(hof(t, a)), move: (o, t) => { o.rotation.y = swing(t); } },
      { name: 'winde', at: v3(CRANE.x, 1.12, CRANE.z), build: (t, a) => a.b.within(frame(v3(-0.42, 0, 0)), () => winch(hof(t, a))), move: (o, t) => { o.rotation.y = swing(t); } },
      { name: 'hakenbalken', at: v3(CRANE.x, hook(0), CRANE.z), build: (t, a) => spreader(hof(t, a)), move: (o, t) => { o.rotation.y = swing(t); o.position.y = hook(t) - hook(0); } },
      ...[0, 1].map((k) => ({ name: `seilscheibe${k}`, at: CRANE, build: (t: Hof['t'], a: Hof['a']) => a.b.within(frame(k ? v3(0.02, JIB + 0.22, 0) : v3(ARM, JIB, 0), Math.PI / 2), () => sheave(hof(t, a).M, 0.13, 0.08, 17310 + k)), move: (o: THREE.Object3D, t: number) => { o.rotation.y = swing(t); } })),
      { name: 'wagen', at: v3(HX, 0, HOME), build: (t, a) => flatCart(hof(t, a).M, 17320), move: (o, t) => { o.position.z = cart(t) - HOME; } },
      ...CART_WHEELS.map((w, i) => ({ name: `rad${i}`, at: w.clone().add(v3(HX, 0, HOME)), build: (t: Hof['t'], a: Hof['a']) => cartWheel(hof(t, a).M, i), move: (o: THREE.Object3D, t: number) => { o.position.z = cart(t) - HOME; o.rotation.x = (cart(t) - HOME) / CART.r; } })),
      { name: 'gichtwagen', at: v3(TRUCK0 - TL / 2, DECK + 0.024, F.z), ry: Math.PI / 2, build: (t, a) => truck(hof(t, a).M, TW, TL, 17330), move: (o, t) => { o.position.z = ride(t) - TRUCK0; } },
      ...truckWheels(TW).map((w, i) => ({ name: `gichtrad${i}`, at: v3(TRUCK0 - TL / 2 + w.z, DECK + 0.024 + w.y, F.z - w.x), ry: Math.PI / 2, build: (t: Hof['t'], a: Hof['a']) => truckWheel(hof(t, a).M, 17335 + i), move: (o: THREE.Object3D, t: number) => { o.position.z = ride(t) - TRUCK0; o.rotation.x = (ride(t) - TRUCK0) / TRUCK.r; } })),
      { name: 'gichtkasten', at: v3(TRUCK0, DECK + 0.024 + TRUCK.bed + 0.01, F.z), ry: Math.PI / 2, build: (t, a) => tipBox(hof(t, a).M, TW, TL - 0.12, BH, 17280), move: (o, t) => { o.position.z = ride(t) - TRUCK0; o.rotation.x = tip(t); } },
      ...([-1, 1] as const).map((s) => ({ name: `tor${s}`, at: v3(HX + s * (DOOR.w / 2 + 0.01), 0.03, HOUSE.z1 + 0.1), build: (t: Hof['t'], a: Hof['a']) => lukeLeaf(S(t, a), -s as 1 | -1, DOOR.w / 2, DOOR.h - 0.03, true, 17340 + s, LEAF), move: (o: THREE.Object3D, t: number) => { o.rotation.y = s * 2.3 * gate(t); } })),
      ...([-1, 1] as const).map((s) => ({ name: `gichttor${s}`, at: v3(HOUSE.x1 + 0.1, DECK + 0.03, F.z - s * (UPPER.w / 2 + 0.01)), ry: Math.PI / 2, build: (t: Hof['t'], a: Hof['a']) => lukeLeaf(S(t, a), -s as 1 | -1, UPPER.w / 2, UPPER.h - 0.03, true, 17345 + s, LEAF), move: (o: THREE.Object3D, t: number) => { o.rotation.y = s * 1.62 * upper(t); } })),
    ],
    fill: (t, a) => {
      a.b.lean = true;
      const h = hof(t, a), P = renaissance(kit, a), px0 = HOUSE.x0 + 0.02, px1 = BED.x + BHX + 0.18;
      yard(t, R, rim, (x, z, c) => { c.lerp(tone(0x6a5442), 0.42 * Math.max(spot(x, z, 1.4, -5.6, 1.9), spot(x, z, -1.6, -5.5, 1.8))); return 0.93; }, 0.95);
      const bx = BED.x - BHX - 0.18, z0 = HOUSE.z1 + 0.08, z1 = 3.85, zf = -0.3;
      for (const [i, [x0, x1, a0, a1]] of [[px0, F.x - half(0) - 0.18, z0, zf], [px0, bx, zf, z1], [bx, px1, BED.z + BHZ + 0.18, z1], [bx, F.x - RW / 2 - 0.13, zf, BED.z - BHZ - 0.18], [F.x + RW / 2 + 0.13, px1, zf, BED.z - BHZ - 0.18]].entries()) paving(a.b, a.m, x0, x1, a0, a1, 0.62, 0.09, 17350 + i * 40);
      kerbs(h, px0 - 0.05, px1 + 0.05, HOUSE.z1 + 0.08, 3.89, 0.13, 17351, 'lf'); kerbs(h, px0, px1 + 0.05, 3.3, 3.89, 0.13, 17352, 'r');
      buildFurnace(P, h); buildHouse(P, h); buildWater(h); buildBellows(h); buildBed(h); buildCrane(h);
      coalHeap(t, v3(-1.7, 0, -5.5), 1.25, 0.85, 0.15, 17360); oreHeap(t, a.bronze, v3(1.0, 0, -5.55), 1.15, 0.8, a.b.far ? 24 : 170, 17365, ORE); slagHeap(t, a.bronze, v3(3.5, 0, -5.0), 0.95, 0.6, a.b.far ? 20 : 120, 17370);
      torchPost(h, v3(2.55, 0, 3.9), 17375); torchPost(h, v3(-2.9, 0, 0.35), 17376);
      boxTree(a.b, P.r, -6.25, 0.1, 0, 17380);
      // Fertige Masseln zum Abholen
      a.b.within(frame(v3(3.6, 0, 3.6), 0.35), () => { for (const z of [-0.3, 0.3]) h.M.b.block(h.M.m.wood, 0, 0.05, z, 1.25, 0.1, 0.12, oak(z), 'x', 0.1); for (let j = 0; j < 4; j++) for (let k = 0; k < 5; k++) a.b.within(frame(v3((k - 2) * 0.24, 0.16 + j * 0.12, 0), Math.PI / 2 + (hash01(j * 7 + k) - 0.5) * 0.06), () => steelBar(a.b, h.M.m.iron, 0.72, 0.11, 0.21, 17390 + j * 5 + k, 0x7d858e)); });
      dressYard(t, R, rim, 60, 110, (x, z) => Math.hypot(x, z) < R - 0.35 && !(x > px0 - 0.3 && x < px1 + 0.3 && z > -0.9 && z < 4.15) && !(x > 1.6 && z > -3.4 && z < 1.7) && !(x < -3 && z < -0.6) && !(Math.abs(x + 0.4) < 3.4 && z < -0.4 && z > -6.9) && Math.hypot(x - 3.5, z + 5) > 1.2 && Math.hypot(x - 3.6, z - 3.6) > 1 && !(Math.abs(x + 0.95) < 0.7 && z > 3) && !(Math.abs(x + 4.4) < 0.8 && z > 3));
    },
  };
};
export const hochofenModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const HOCHOFEN_WORK: WorkSpot[] = [
  { at: [-0.72, 0.55], face: 1.2, job: 'sticht den Ofen an und leitet das Eisen in die Formen', path: [[-0.72, 7.1], [-0.72, 0.55]] },
  { at: [-2.02, 1.05], face: 0, job: 'dreht die Winde des Krans', path: [[-0.72, 7.1], [-0.72, 1.05], [-2.02, 1.05]] },
  { at: [HX, 3.7], face: Math.PI, job: 'schiebt den Wagen mit den Masseln ins Eisenlager', path: [[-4.4, 5.6], [HX, 3.7]] },
];

/** Wasser am Rad (im Quersystem). */
function water(g: THREE.Group, anims: Anim[]) {
  const o = new THREE.Group(), run = waterMaterial(anims, 1.3), fall = waterMaterial(anims, 2.4), q = TANK, i = 0.17, C = v3(0, LEVEL, SPRING.z + 0.38);
  o.position.set(W.x, 0, W.z); o.rotation.y = Math.PI / 2; g.add(o);
  o.add(ribbon(spout(v3(0, TH + 0.62, SPRING.z + 0.14), v3(0, 0, 1), 0.24, TH + 0.63 - LEVEL, 8), 0.095, fall));
  const top = sheet([[q.x0 + i - C.x, q.z0 + i - C.z], [q.x1 - i - C.x, q.z0 + i - C.z], [q.x1 - i - C.x, q.z1 - i - C.z], [0.26, q.z1 - i - C.z], [-0.26, q.z1 - i - C.z], [q.x0 + i - C.x, q.z1 - i - C.z]], poolMaterial(anims)); top.position.copy(C); o.add(top);
  o.add(ribbon([v3(0, LEVEL, q.z1 - i), v3(0, LEVEL - 0.012, -0.8), v3(0, LEVEL - 0.03, FLUME - 0.04)], 0.48, run), stream([v3(0, LEVEL - 0.05, FLUME - 0.05), v3(0, LEVEL - 0.08, FLUME + 0.06), v3(0, W.y + 1.08, 0.16), v3(0, W.y + 0.92, 0.26)], WW - 0.1, fall, 0.05));
  const wheel = new THREE.Group(); wheel.position.y = W.y; o.add(wheel);
  bucketWater(wheel, anims, { at: v3(0, 0, 0), R: WR, w: WW - 0.06, n: BUCKETS, spin: SPIN, fill: [0.18, 0.56], full: 0.5, floor: 0.14 - W.y }, waterMaterial(anims, 0.12), fall, 2.2);
  const still = poolMaterial(anims), back = sheet([[-0.23, 0], [0.23, 0], [0.23, 0.98], [-0.23, 0.98]].map(([x, z]): [number, number] => [x, z + 2]), still); back.position.set(0, 0.154, -0.88 - 2); o.add(back);
  o.add(drainWater(toRim([v3(0, 0.156, 0.08), ...RACE.slice(1)], GW).map((p) => p.clone().setY(p.y + 0.005)), GW, run), sink(RACE[2], GW, run));
  const foam = ribbon([v3(0, 0.162, 0.4), v3(0, 0.158, 0.95), v3(0, 0.152, 1.5)], 0.4, foamMaterial(anims, 1.4, 1.1, 0.4, 0.9)); foam.renderOrder = 2; foam.castShadow = false; o.add(foam);
  drops(o, anims, 30, 0.012, 0.45, (k, _s, s) => { const p = v3((hash01(k + 7) - 0.5) * WW * 0.8, 0.16 + (0.5 + 0.9 * hash01(k * 3 + 1)) * s - 4.9 * s * s, lerp(0.72, 1.0, hash01(k * 5 + 2)) + (hash01(k * 9) - 0.3) * 0.7 * s); return p.y > 0.155 ? p : null; });
}
/** Eisen, Gicht, Kran. */
function work(g: THREE.Group, kit: BauKit, anims: Anim[]) {
  void kit;
  const run = moltenMaterial(anims, 0x8a8f96), pig = moltenMaterial(anims, 0x7f8790, [0, -SOW.L / 2]);
  g.add(ribbon(RUN.map((p) => p.clone().add(v3(0, 0.004, 0))), RW, run.mat));
  const s = sheet(comb(), pig.mat); s.position.set(BED.x, MELT, BED.z); g.add(s);
  const iron = hotMetal(), cast = piece(g, (b) => combBar(b, iron.mat)); iron.set(0);
  // Füllung des Gichtwagens: Kohle und Erz
  const coalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), box = new THREE.Group(), load = piece(box, (b) => {
    b.slab(coalMat, -TW / 2 + 0.03, TW / 2 - 0.03, 0.05, 0.3, -TL + 0.16, -0.03, tone(0x2c2a2c), { bev: 0 });
    for (let i = 0; i < 60; i++) { const x = (hash01(i * 3) - 0.5) * (TW - 0.14), z = -0.1 - hash01(i * 3 + 1) * (TL - 0.34); b.blob(coalMat, v3(x, 0.31 + 0.12 * (1 - Math.abs(x) * 2.4) * Math.sin((-z / TL) * Math.PI) + hash01(i) * 0.03, z), 0.075, 0.055, 0.065, shade(i % 3 ? 0x3a373a : ORE[i % ORE.length], i, 0.2), i, 0.6, 0.15, 6, 4); }
  });
  const carrier = new THREE.Group(); carrier.rotation.y = Math.PI / 2; carrier.add(box); g.add(carrier);
  const hemp = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), rope = [0, 1, 2].map(() => cord(g, hemp, 0.018));
  const step = (t: number) => {
    const c = cycle(t, T), head = (c - OPEN) * FLOW, tail = Math.max(-1, (c - STOP) * FLOW);
    run.set(Math.max(0, head), tail, 1);
    pig.set(Math.max(0, c - AT) * 0.28, -1, c < AT ? 0 : track(c, [[12.5, 1], [23, 0.28], [24.4, 0]])); pig.empty(c < AT + 8 || c >= LIFT ? 1 : 0);
    // Kamm: hebt aus dem Sand, schwenkt, liegt auf dem Wagen, fährt ins Lager
    cast.visible = c >= LIFT && c < 51.4;
    if (cast.visible) {
      const a = swing(t), held = c < DROP;
      cast.rotation.y = held ? a : -Math.PI;
      if (held) cast.position.set(CRANE.x + Math.cos(a) * ARM, hook(t) - HOOK, CRANE.z - Math.sin(a) * ARM); else cast.position.set(HX, CART.bed + 0.1, cart(t));
    }
    const u = cycle(t, U), full = u < 10.2 ? 1 : u < 11.8 ? 1 - (u - 10.2) / 1.6 : u < 24 ? 0 : 1;
    carrier.position.set(ride(t), DECK + 0.024 + TRUCK.bed + 0.01, F.z); box.rotation.x = tip(t); load.visible = full > 0.02; load.scale.set(1, 1, 1); load.position.set(0, -0.3 * (1 - full), 0.02 * (1 - full)); load.scale.y = Math.max(0.05, full); load.position.y = 0.05 * (1 - load.scale.y);
    // Seil: Winde – Umlenkscheibe – Auslegerspitze – Hakenbalken
    const a = swing(t), P = (r: number, y: number) => v3(CRANE.x + Math.cos(a) * r, y, CRANE.z - Math.sin(a) * r);
    stretch(rope[0], P(-0.42 - 0.13, 1.14), P(-0.11, JIB + 0.24)); stretch(rope[1], P(0.03, JIB + 0.355), P(ARM - 0.02, JIB + 0.13)); stretch(rope[2], P(ARM, JIB - 0.02), P(ARM, hook(t) + 0.2));
  };
  step(0); anims.push(step);
}

/** Hochofen fürs Spiel. */
export function buildHochofen(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  water(g, anims); work(g, kit, anims);
  pour(g, anims, [v3(NEAR - 0.05, DECK + 0.42, F.z), v3(NEAR + 0.22, DECK + 0.32, F.z), v3(F.x + 0.05, H - 0.7, F.z)], { n: 70, size: 0.075, tones: [0x3a373a, 0x4a4648, ...ORE.slice(0, 2)], time: 0.6, during: 1.7, width: 0.5, seed: 17400, age: (t) => cycle(t, U) - 10.0 });
  embers(g, anims, v3(F.x, H - 0.86, F.z), HOLE * 1.96, HOLE * 1.96, 17405);
  sparks(g, anims, { n: 110, at: v3(F.x, H + 0.1, F.z), dir: v3(0, 1, 0), spread: 0.28, speed: 7.6, life: 1.7, seed: 17410, size: 0.022, age: (t, q) => cycle(t, U) - 10.5 - q * 2.4 });
  // Stich: Glut im Loch, Funken, solange Eisen läuft
  embers(g, anims, v3(F.x, 0.85, RUN[0].z + 0.02), 0.22, 0.2, 17415);
  sparks(g, anims, { n: 46, at: v3(F.x, 0.92, RUN[0].z + 0.2), dir: v3(0, 0.8, 1), spread: 0.8, speed: 1.9, life: 0.7, seed: 17420, age: (t, q) => { const c = cycle(t, T); return c < OPEN || c > STOP ? -1 : cycle(c + q * 1.3, 1.3) - 0.1; } });
  addSoftSmoke(g, daylight, anims, v3(F.x, H + CROWN + 0.7, F.z), { opacity: 0.4, size: 1.3, height: 5, tone: 0.55 });
  return g;
}
