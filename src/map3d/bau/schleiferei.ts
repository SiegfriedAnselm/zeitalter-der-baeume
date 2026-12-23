// Schleiferei (Epoche 6, s_lens): Hier werden aus Glas Linsen für Brillen und Fernrohre. Ein kleines oberschlächtiges Wasserrad treibt über
// ein Seil die Welle unter der Schleifbank an, zwei Kammräder drehen darauf die Schalen: links wird mit Sand und Wasser rau geschliffen,
// rechts mit rotem Polierrot blank poliert. Ein Drehkreuz mit vier Armen trägt die Linsen von der Rutsche über beide Schalen zum
// Kipptablett, das die fertige Linse in die Werkstatt rutschen lässt. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, drainChannel, drainWater, paving, pool, sink, spout, toRim, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { chute } from './baustoff';
import { luke, lukeLeaf, lukeRoom, shelf, table } from './druck';
import { cord, IRON, IRON_DARK, LEATHER, piece, stretch } from './esse';
import { cycle, foamMaterial, mixMaterial, poolMaterial, ribbon, sheet, stream, streamMaterial, track, waterMaterial, wayLength } from './fliessen';
import { glassMaterial } from './glas';
import { hash01, type BauKit } from './kit';
import { bucketWheel, gear } from './kultur';
import { channelBed, kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { BEAM, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, RUBBLE_TILE, wall, type Box } from './mittelalter';
import { boxTree, dome, domeLantern, facade, GOLD, hipRoof, renaissance, renMaterials, rod, starCornice, tone, turned, type Bay, type Ren } from './renaissance';
import { hofOf } from './stahl';
import { frame, pick, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard } from './urzeit';
import { bucketWater, drops } from './wasserbau';

const { lerp } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 4, rim = (a: number) => 3.75 + 0.08 * Math.sin(a * 3 + 0.6) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 16001) - 0.5) * 0.24;
const HOUSE: Box = { x0: -2.75, x1: 1.5, z0: -3.05, z1: -0.85 }, HCX = (HOUSE.x0 + HOUSE.x1) / 2, HCZ = (HOUSE.z0 + HOUSE.z1) / 2, EAVE = 3.1, RISE = 1.1;
/** Drehkreuz: Mitte, Abstand der Linsen; vier Stationen hinten links, vorn links, vorn rechts, hinten rechts. */
const Q = v3(-0.5, 0, 0.4), OFF = 0.58, ARM = OFF * Math.SQRT2;
const A = v3(Q.x - OFF, 0, Q.z - OFF), B = v3(Q.x - OFF, 0, Q.z + OFF), C = v3(Q.x + OFF, 0, Q.z + OFF), D = v3(Q.x + OFF, 0, Q.z - OFF);
/** Höhen: Linse in der Schale, Arme, Bank. */
const LY = 0.945, HUB = 1.5, UP = 0.22, BENCH = 0.8, DISH = 0.27, LENS = 0.14, OVER = 2.25;
/** Wasserrad, Seilscheiben, Welle unter der Bank. */
const W = v3(2.72, 1.1, 0.3), WR = 0.85, WW = 0.42, BUCKETS = 14, PX = 2.12, PR = 0.36, SR = 0.15, SY = 0.42, PIN = 0.12, CROWN = 0.17;
/** Luken: rohes Glas heraus, fertige Linsen hinein. */
const IN = { y: 1.2, w: 0.46, h: 0.5 }, OUT = { y: 0.6, w: 0.46, h: 0.5 }, TIP = v3(D.x, 0.9, D.z - 0.19);
/** Wasserkasten, Gerinne, Graben, Ablauf der Bank. */
const TANK: Box = { x0: 2.1, x1: 3.34, z0: -2.78, z1: -1.5 }, TH = 1.92, LEVEL = 2.1, SPRING = v3(W.x, 0, -2.52), FLUME = W.z - 0.06;
const RACE = [v3(W.x, 0.14, -0.35), v3(W.x, 0.125, 1.5), v3(W.x - 0.04, 0.11, 2.36)];
const GUTTER = [v3(0.58, 0.8, 1.2), v3(1.6, 0.6, 1.28), v3(2.5, 0.42, 1.34)], PIPE = { y: 2.02, z: 1.18 };

// ── Ablauf ──────────────────────────────────────────
const T = 14, SPIN = 0.85, LOW = (SPIN * PR) / SR, TURN = (LOW * PIN) / CROWN;
/** Wie viele Vierteldrehungen, Hub, Luken, Kipptablett. */
const quarter = (t: number) => Math.floor(t / T) + track(cycle(t, T), [[8.0, 0], [9.6, 1]]);
const lift = (t: number) => UP * track(cycle(t, T), [[7.0, 0], [7.9, 1], [12.0, 1], [13.0, 0]]);
const hatchIn = (t: number) => track(cycle(t, T), [[6.6, 0], [7.8, 1], [11.4, 1], [12.8, 0]]);
const hatchOut = (t: number) => track(cycle(t, T), [[6.4, 0], [7.6, 1], [10.4, 1], [11.8, 0]]);
const tipping = (t: number) => 0.44 * track(cycle(t, T), [[7.9, 0], [8.6, 1], [10.6, 1], [11.6, 0]]);

// ── Haus ────────────────────────────────────────────
function buildHouse(S: Ren) {
  const { b, m } = S, L = (x: number) => x - HCX, base = 0.36, GROUND = 0xe2caa0;
  const raw = luke(L(A.x), IN.y, IN.w, IN.h, 0.2), done = luke(L(D.x), OUT.y, OUT.w, OUT.h, 0.2), pane = (x: number, w = 0.62): Bay => ({ x, y: 0.85, w, h: 0.95, kind: 'cross', top: 'flat' });
  for (const f of ['front', 'back', 'left', 'right'] as const) {
    const bays: Bay[] = f === 'front' ? [raw, done, pane(L(-1.94), 0.5), pane(L(0.88), 0.58)] : f === 'left' ? [{ x: 0, y: 0, w: 0.8, h: 1.85, kind: 'leaf' }] : f === 'back' ? [-1.3, 0, 1.3].map((x) => pane(x)) : [];
    onFace(b, HOUSE, f, 0, (w) => {
      facade(S, w, EAVE, bays, 1601 + w);
      for (const [x0, x1] of f === 'left' ? [[-w / 2 - 0.05, -0.56], [0.56, w / 2 + 0.05]] : [[-w / 2 - 0.05, w / 2 + 0.05]]) b.slab(m.stone, x0, x1, 0, base, -0.02, 0.07, tone(GROUND), { bev: b.far ? 0 : 0.02 });
      starCornice(S, w, EAVE - 0.68, 16020, { corner: f === 'left' || f === 'right' ? 0.296 : 0.3, stars: 0.5 });
      if (f !== 'front') return;
      lukeRoom(S, raw, 1.2, 16030, () => { for (const [i, y] of [0.0, 0.42].entries()) { if (i) shelf(S, -0.36, 0.36, y, -0.95, 0.24, 16032); for (let k = 0; k < 4; k++) for (let n = 0; n < 2 + ((k + i) % 3); n++) b.within(frame(v3(-0.27 + k * 0.18, y + 0.004 + n * 0.036, -1.06)), () => b.lathe(m.stone, [[0.075, 0], [0.08, 0.016], [0.075, 0.032], [0.001, 0.034]], 12, () => tone(0xb8dccc))); } }, { side: 0.14, up: 0.12, tint: 0xe8c890 });
      lukeRoom(S, done, 1.25, 16040, () => { shelf(S, -0.38, 0.38, 0.34, -0.98, 0.26, 16042); for (let k = 0; k < 4; k++) b.within(frame(v3(-0.28 + k * 0.19, 0.42, -1.1), 0, Math.PI / 2), () => lens(S, 0.075)); for (const x of [-0.2, 0.2]) b.within(frame(v3(x, 0.1, -1.04)), () => spyglass(S, 0.36, 0.05, 16044)); }, { side: 0.14, up: 0.1, tint: 0xd8a878 });
      // Ladenschild: vergoldete Brille am schmiedeeisernen Arm
      b.beam(m.iron, v3(L(0.88), 2.28, 0), v3(L(0.88), 2.28, 0.6), 0.03, 0.03, dark(), { bevel: 0.2 }); b.beam(m.iron, v3(L(0.88), 2.05, 0), v3(L(0.88), 2.26, 0.36), 0.022, 0.022, dark(), { bevel: 0.2 });
      for (const z of [0.18, 0.5]) b.block(m.iron, L(0.88), 2.22, z, 0.012, 0.12, 0.012, dark(), 'y', 0); b.within(frame(v3(L(0.88), 2.04, 0.34), Math.PI / 2), () => spectacles(S, 0.115, 0.018));
    });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(S, sx < 0 ? HOUSE.x0 : HOUSE.x1, sz < 0 ? HOUSE.z0 : HOUSE.z1, sx, sz, base + 0.02, EAVE - 0.7, 16050 + sx * 3 + sz, 0.5);
  hipRoof(S, HOUSE, EAVE + 0.06, RISE, 16060, 0.3);
  // Dachlaterne mit Kupferkuppel: Licht für die feine Arbeit
  const y = EAVE + RISE - 0.36, box: Box = { x0: HCX - 0.46, x1: HCX + 0.46, z0: HCZ - 0.46, z1: HCZ + 0.46 };
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, box, f, y, (w) => { facade(S, w, 1.02, [{ x: 0, y: 0.38, w: 0.42, h: 0.5, kind: 'grille' }], 1620, { mat: 'stone', tint: 0xf0d8a8 }); b.slab(m.stone, -w / 2 - 0.08, w / 2 + 0.08, 0.98, 1.1, -0.02, 0.08, tone(0xfaeac8), { bev: b.far ? 0 : 0.015, under: true }); });
  b.within(frame(v3(HCX, y + 1.18, HCZ)), () => { dome(S, 0.44, 0.46, 8, 16070); b.within(frame(v3(0, 0.45, 0)), () => domeLantern(S, 0.12, 0.2, 16075)); });
  b.slab(m.stone, box.x0, box.x1, y + 1.08, y + 1.14, box.z0, box.z1, tone(0xf0dcb0), { bev: 0 });
  // Kragbalken über dem Drehkreuz, vorn auf der Säule
  b.block(m.wood, Q.x, OVER, (HOUSE.z1 + PIPE.z) / 2 + 0.02, 0.14, 0.15, PIPE.z - HOUSE.z1 + 0.26, shade(BEAM, 16080), 'z', 0.1); b.beam(m.wood, v3(Q.x, OVER - 0.05, HOUSE.z1 + 0.42), v3(Q.x, OVER - 0.5, HOUSE.z1 + 0.02), 0.09, 0.09, shade(OAK, 16081), { bevel: 0.1 });
  for (const z of [Q.z, HOUSE.z1 + 0.36]) b.block(m.iron, Q.x, OVER, z, 0.16, 0.17, 0.1, dark(), 'y', 0);
}
const dark = () => new THREE.Color(IRON_DARK);

// ── Linsen, Brillen, Fernrohre ──────────────────────
/** Umriss einer Linse mit Radius `r`, Mitte im Ursprung, Achse Y. */
const lensShape = (r: number): Array<[number, number]> => { const h = r * 0.24, e = r * 0.05, n = 5, up = range(0, 1, n).map((k): [number, number] => [Math.max(0.0005, r * k), e + h * (1 - k * k)]); return [...up.map(([x, y]): [number, number] => [x, -y]), ...up.reverse()]; };
/** Fertige Linse aus hellem Glas im Regal (undurchsichtig, weil klein und weit hinten). */
const lens = ({ b, m }: Ren, r: number) => b.lathe(m.stone, lensShape(r), 16, () => tone(0xbfe6e2));
/** Brille ohne Bügel, wie man sie damals auf die Nase klemmte; Ebene XY, Mitte des Stegs im Ursprung. */
function spectacles({ b, r }: Ren, R0: number, th: number) {
  const c = tone(GOLD), n = b.far ? 10 : 22; for (const s of [-1, 1]) b.tube(r.brass, range(0, TAU, n).map((a) => v3(s * R0 * 1.42 + Math.cos(a) * R0, Math.sin(a) * R0, 0)), [th], c, 6);
  b.tube(r.brass, range(0, Math.PI, 6).map((a) => v3(Math.cos(a) * R0 * 0.44, R0 * 0.24 + Math.sin(a) * R0 * 0.34, 0)), [th], c, 6);
}
/** Fernrohr, Achse Y, Mitte im Ursprung: lederbezogenes Rohr mit Messingringen und Auszug. */
function spyglass({ b, m, r }: Ren, L: number, R0: number, seed: number) {
  const n = b.far ? 10 : R0 > 0.07 ? 30 : 18, brass = () => tone(GOLD);
  b.lathe(m.wood, [[R0, -L * 0.18], [R0, L * 0.46]], n, () => shade(LEATHER, seed, 0.05)); turned(b, r.brass, [[R0 * 0.98, L * 0.44], [R0 * 1.14, L * 0.45], [R0 * 1.14, L * 0.5], [R0 * 0.94, L * 0.5], [R0 * 0.9, L * 0.485]], n, brass);
  b.lathe(m.stone, [[R0 * 0.9, L * 0.485], [0.001, L * 0.495]], n, () => tone(0xaed8e4)); turned(b, r.brass, [[R0 * 0.72, -L * 0.2], [R0 * 1.08, -L * 0.2], [R0 * 1.08, -L * 0.16], [R0 * 0.98, -L * 0.15]], n, brass);
  turned(b, r.brass, [[0.001, -L * 0.5], [R0 * 0.52, -L * 0.5], [R0 * 0.52, -L * 0.45], [R0 * 0.68, -L * 0.44], [R0 * 0.68, -L * 0.19]], n, brass);
}

// ── Wasser ──────────────────────────────────────────
function buildWater(h: Hof) {
  const { M, a } = h, { b, m } = M, q = TANK, E = 0.18, white = new THREE.Color(0xffffff), rubble = { bev: 0, tile: RUBBLE_TILE }, wd = (s: number) => shade(OAK, 16100 + s, 0.09);
  for (const f of ['back', 'left', 'right', 'front'] as const) onFace(b, q, f, 0, (w) => wall(M, w, TH, [], 16110 + w));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, TH, 16112 + sx * 3 + sz, 0.5);
  b.quad(m.stone, v3(q.x0, TH, q.z1), v3(q.x1, TH, q.z1), v3(q.x1, TH, q.z0), v3(q.x0, TH, q.z0), new THREE.Color(0x7d9088));
  for (const [i, [x0, x1, z0, z1]] of [[q.x0 + E, W.x - 0.24, q.z1 - E, q.z1], [W.x + 0.24, q.x1 - E, q.z1 - E, q.z1], [q.x0, q.x1, q.z0, q.z0 + E], [q.x0, q.x0 + E, q.z0 + E, q.z1], [q.x1 - E, q.x1, q.z0 + E, q.z1]].entries()) { b.slab(m.stone, x0, x1, TH, TH + 0.26, z0, z1, pick(QUOIN, 16116 + i), { bev: 0 }); b.slab(m.stone, x0 - 0.03, x1 + 0.03, TH + 0.26, TH + 0.33, z0 - 0.03, z1 + 0.03, pick(QUOIN, 16121 + i), { bev: 0.02, under: true }); }
  // Quellstein mit Rohr
  b.slab(m.stone, SPRING.x - 0.24, SPRING.x + 0.24, TH + 0.2, TH + 0.82, SPRING.z - 0.2, SPRING.z, pick(QUOIN, 16128), { bev: 0.03 }); b.slab(m.stone, SPRING.x - 0.3, SPRING.x + 0.3, TH + 0.82, TH + 0.91, SPRING.z - 0.23, SPRING.z + 0.05, pick(QUOIN, 16129), { bev: 0.025, under: true });
  b.beam(m.iron, v3(SPRING.x, TH + 0.6, SPRING.z - 0.04), v3(SPRING.x, TH + 0.585, SPRING.z + 0.13), 0.09, 0.08, dark(), { bevel: 0.28 });
  // Gerinne zum Rad auf zwei Jochen
  b.slab(m.wood, W.x - 0.24, W.x + 0.24, LEVEL - 0.13, LEVEL - 0.07, q.z1 - 0.06, FLUME, wd(1), { bev: 0, under: true }); for (const s of [-1, 1]) b.slab(m.wood, W.x + s * 0.24 - 0.025, W.x + s * 0.24 + 0.025, LEVEL - 0.15, LEVEL + 0.1, q.z1 - 0.02, FLUME, wd(3 + s), { bev: 0.008, under: true });
  for (const z of [-0.78]) { b.block(m.wood, W.x, LEVEL - 0.19, z, 0.8, 0.1, 0.12, wd(6), 'x', 0.1); for (const s of [-1, 1]) b.beam(m.wood, v3(W.x + s * 0.42, 0, z), v3(W.x + s * 0.33, LEVEL - 0.22, z), 0.11, 0.11, shade(OAK_DARK, 16132 + s), { bevel: 0.12 }); }
  // Radgraben aus Mauerwerk, unten der gepflasterte Ablauf
  for (const s of [-1, 1]) { const x = W.x + s * 0.4; b.slab(m.rubble, x - 0.1, x + 0.1, 0, 0.5, W.z - 0.86, W.z + 0.86, white, rubble); b.slab(m.stone, x - 0.13, x + 0.13, 0.5, 0.58, W.z - 0.89, W.z + 0.89, pick(QUOIN, 16136 + s), { bev: 0.02 }); b.slab(m.stone, x - 0.1, x + 0.1, 0.58, W.y - 0.08, W.z - 0.17, W.z + 0.17, pick(QUOIN, 16139 + s), { bev: 0.03 }); b.block(m.iron, x, W.y - 0.01, W.z, 0.15, 0.22, 0.26, dark(), 'y', 0.15); }
  b.slab(m.rubble, W.x - 0.3, W.x + 0.3, 0, 0.5, W.z - 0.86, W.z - 0.7, white, rubble); b.slab(m.stone, W.x - 0.27, W.x + 0.27, 0.5, 0.579, W.z - 0.89, W.z - 0.67, pick(QUOIN, 16142), { bev: 0.02 });
  channelBed(h, RACE.map((p) => p.clone().setY(p.y - 0.05)), 0.44, 16144); drainChannel(b, a.m, RACE.map((p, i) => (i ? p : p.clone().setZ(W.z + 0.86))), 0.42, 16145, true);
}

// ── Schleifbank ─────────────────────────────────────
function buildBench(S: Ren, h: Hof) {
  const { b, m, r } = S, x0 = -1.52, x1 = 0.56, z0 = B.z - 0.36, z1 = B.z + 0.36, lead = tone(0xb4bcc0);
  // Beine mit den Lagern der Welle, Platte mit Bleiwanne
  for (const x of [x0 + 0.09, x1 - 0.09]) { for (const z of [z0 + 0.07, z1 - 0.07]) b.block(m.wood, x, 0.4, z, 0.12, 0.66, 0.12, shade(BEAM, 16200 + x + z), 'y', 0.1); b.block(m.wood, x, SY - 0.1, B.z, 0.1, 0.12, z1 - z0 - 0.1, shade(OAK, 16203 + x), 'z', 0.1); b.block(m.iron, x, SY, B.z, 0.13, 0.12, 0.13, dark(), 'x', 0.2); }
  b.slab(m.wood, x0, x1, BENCH - 0.07, BENCH, z0, z1, shade(OAK_LIGHT, 16206), { bev: 0.012, under: true });
  for (const z of [z0 + 0.02, z1 - 0.02]) b.block(m.iron, (x0 + x1) / 2, BENCH + 0.035, z, x1 - x0, 0.075, 0.035, lead, 'x', 0.15); b.block(m.iron, x0 + 0.02, BENCH + 0.035, B.z, 0.035, 0.075, z1 - z0 - 0.04, lead, 'z', 0.15); for (const s of [-1, 1]) { const e = s < 0 ? [z0 + 0.03, GUTTER[0].z - 0.07] : [GUTTER[0].z + 0.07, z1 - 0.03]; b.block(m.iron, x1 - 0.02, BENCH + 0.035, (e[0] + e[1]) / 2, 0.035, 0.075, e[1] - e[0], lead, 'z', 0.15); }
  b.quad(m.iron, v3(x0 + 0.03, BENCH + 0.004, z1 - 0.03), v3(x1 - 0.03, BENCH + 0.004, z1 - 0.03), v3(x1 - 0.03, BENCH + 0.004, z0 + 0.03), v3(x0 + 0.03, BENCH + 0.004, z0 + 0.03), lead, 1);
  for (const p of [B, C]) b.block(m.iron, p.x, BENCH - 0.1, p.z, 0.14, 0.07, 0.14, dark(), 'y', 0.15);
  // Rinne zum Graben
  for (let i = 0; i < 2; i++) chute(h.M, GUTTER[i].clone().add(v3(0, -0.01 - i * 0.012, 0)), GUTTER[i + 1].clone().add(v3(0, -0.01 - i * 0.012, 0)), 0.13, 16210 + i * 3, 0.09); b.block(m.wood, GUTTER[1].x, GUTTER[1].y / 2 - 0.03, GUTTER[1].z, 0.08, GUTTER[1].y - 0.06, 0.08, shade(OAK_DARK, 16216), 'y', 0.12);
  // Säule des Drehkreuzes, Rolle und Umlenkung des Gegengewichts
  b.within(frame(v3(Q.x, 0, Q.z)), () => { b.lathe(m.stone, [[0.2, 0.06], [0.2, 0.2], [0.13, 0.26], [0.12, 0.62], [0.17, 0.68], [0.17, 0.75], [0.001, 0.76]], b.far ? 14 : 24, (e) => shade(0xeedcb8, 16220 + Math.floor((e / TAU) * 4), 0.05)); b.lathe(m.iron, [[0.05, 0.75], [0.05, OVER - 0.06]], b.far ? 10 : 14, () => tone(IRON)); });
  for (const z of [Q.z - 0.14, HOUSE.z1 + 0.3]) b.within(frame(v3(Q.x + 0.1, OVER + 0.0, z), 0, 0, -Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.02], [0.07, -0.02], [0.055, 0], [0.07, 0.02], [0.001, 0.02]], 16, () => shade(OAK_LIGHT, 16224)));
  // Kipptablett und Stein für das rohe Glas
  for (const [i, p] of [A, D].entries()) { const z = i ? p.z - 0.16 : p.z; b.block(m.stone, p.x, 0.16, z, 0.3, 0.2, i ? 0.24 : 0.3, pick(QUOIN, 16230 + i), 'y', 0.1); b.block(m.stone, p.x, (i ? 0.84 : 0.9) / 2 + 0.1, z, 0.2, (i ? 0.84 : 0.9) - 0.26, i ? 0.14 : 0.2, pick(QUOIN, 16232 + i), 'y', 0.12); }
  b.within(frame(v3(A.x, 0, A.z)), () => { b.lathe(m.wood, [[0.001, 0.86], [0.18, 0.86], [0.19, 0.9], [0.001, 0.905]], b.far ? 12 : 24, () => shade(OAK, 16235)); b.lathe(m.plant, [[0.165, 0.9], [0.16, 0.913], [0.001, 0.914]], b.far ? 12 : 24, () => tone(0x7a9a68)); if (!b.far) b.tube(m.wood, range(-1.1, 1.1, 8).map((e) => v3(Math.sin(e) * 0.168, 0.93, Math.cos(e) * 0.168)), [0.014], shade(OAK_DARK, 16236), 6); });
  chute(h.M, v3(A.x, IN.y + 0.01, HOUSE.z1 - 0.12), v3(A.x, 0.905, A.z - 0.15), 0.34, 16240, 0.1);
  chute(h.M, v3(D.x, 0.85, TIP.z - 0.02), v3(D.x, OUT.y + 0.02, HOUSE.z1 - 0.12), 0.34, 16244, 0.1);
  // Kupferrohr vom Gerinne mit zwei Hähnen über den Schalen
  const cu = tone(0xe08a58), way = [v3(W.x - 0.25, LEVEL - 0.03, -0.3), v3(2.3, PIPE.y + 0.035, -0.28), v3(2.12, PIPE.y + 0.03, -0.1), v3(2.02, PIPE.y + 0.025, PIPE.z - 0.24), v3(1.86, PIPE.y + 0.02, PIPE.z - 0.04), v3(1.7, PIPE.y + 0.02, PIPE.z), v3(B.x, PIPE.y - 0.01, PIPE.z)]; b.tube(r.brass, way, [0.028], cu, b.far ? 5 : 10);
  for (const p of [B, C]) { b.tube(r.brass, [v3(p.x, PIPE.y, PIPE.z), v3(p.x, PIPE.y - 0.17, PIPE.z)], [0.02], tone(GOLD), 8); if (!b.far) { b.block(r.brass, p.x, PIPE.y - 0.07, PIPE.z, 0.055, 0.055, 0.055, tone(GOLD), 'y', 0.25); b.block(r.brass, p.x, PIPE.y - 0.07, PIPE.z + 0.055, 0.1, 0.02, 0.02, tone(GOLD), 'x', 0.2); } }
  b.block(m.iron, Q.x, (OVER + PIPE.y) / 2 - 0.03, PIPE.z, 0.035, OVER - PIPE.y + 0.02, 0.05, dark(), 'y', 0); b.beam(m.iron, v3(x1 - 0.06, BENCH, z1 - 0.06), v3(x1 - 0.06, PIPE.y - 0.02, PIPE.z), 0.035, 0.035, dark(), { bevel: 0.25 });
  // Lager der Welle neben der Seilscheibe
  b.block(m.stone, 1.82, 0.2, B.z, 0.24, 0.3, 0.3, pick(QUOIN, 16250), 'y', 0.1); b.block(m.iron, 1.82, SY, B.z, 0.14, 0.16, 0.16, dark(), 'x', 0.2);
  // Endloses Seil über beide Scheiben: Tangenten und Bögen in der YZ-Ebene
  { const dy = SY - W.y, dz = B.z - W.z, L = Math.hypot(dy, dz), base = Math.atan2(dz, dy), k = Math.acos((PR - SR) / L), P = (c: [number, number], R0: number, e: number) => v3(PX, c[0] + Math.cos(e) * R0, c[1] + Math.sin(e) * R0), big: [number, number] = [W.y, W.z], small: [number, number] = [SY, B.z], g0 = PR + 0.004, g1 = SR + 0.004;
    b.tube(m.wood, [...range(base + k, base - k + TAU, b.far ? 6 : 18).map((e) => P(big, g0, e)), ...range(base - k, base + k, b.far ? 4 : 10).map((e) => P(small, g1, e)), P(big, g0, base + k)], [0.02], tone(0xd8b880), 6); }
}
const pulley = ({ b, m }: Ren, r0: number, seed: number) => { b.lathe(m.wood, [[0.001, -0.05], [r0 + 0.03, -0.05], [r0 + 0.03, -0.034], [r0 - 0.02, 0], [r0 + 0.03, 0.034], [r0 + 0.03, 0.05], [0.001, 0.05]], b.far ? 14 : 30, (e) => shade(OAK_LIGHT, seed + Math.floor((e / TAU) * 8 + 4), 0.1)); if (!b.far && r0 > 0.3) for (let i = 0; i < 5; i++) { const e = (i / 5) * TAU; for (const y of [-0.054, 0.054]) b.within(frame(v3(Math.cos(e) * r0 * 0.6, y, Math.sin(e) * r0 * 0.6)), () => b.block(m.iron, 0, 0, 0, 0.09, 0.008, 0.09, dark(), 'y', 0.25)); } };
/** Teile entlang X: Lathe-Achse Y wird zu X. */
const alongX = (S: Ren, x: number, fn: () => void) => S.b.within(frame(v3(x, 0, 0), 0, 0, -Math.PI / 2), fn);
const wheelShaft = (S: Ren, h: Hof) => {
  bucketWheel(S.b, h.a.m, WR, WW, BUCKETS, 16300);
  // Radboden hinter den Schaufeln: hält das Wasser in den Zellen
  alongX(S, 0, () => S.b.lathe(S.m.wood, [[WR * 0.765, -WW / 2], [WR * 0.79, -WW / 2], [WR * 0.79, WW / 2], [WR * 0.765, WW / 2], [WR * 0.765, -WW / 2]], S.b.far ? 14 : 28, (e) => shade(OAK_DARK, 16302 + Math.floor((e / TAU) * 14 + 7), 0.08)));
  alongX(S, 0, () => S.b.lathe(S.m.wood, [[0.001, PX - W.x - 0.12], [0.075, PX - W.x - 0.12], [0.075, 0.54], [0.001, 0.54]], 12, (e) => shade(OAK, 16305 + Math.floor(e * 2), 0.09))); alongX(S, PX - W.x, () => pulley(S, PR, 16310));
};
const lowShaft = (S: Ren) => {
  const { b, m } = S; alongX(S, 0, () => b.lathe(m.iron, [[0.001, -1.56], [0.035, -1.56], [0.035, PX + 0.09], [0.001, PX + 0.09]], 10, (e) => shade(IRON, 16320 + Math.floor(e * 3), 0.06))); alongX(S, PX, () => pulley(S, SR, 16325));
  for (const x of [B.x - CROWN, C.x + CROWN]) alongX(S, x, () => { b.lathe(m.wood, [[0.001, -0.07], [PIN, -0.07], [PIN, -0.05], [0.04, -0.05]], 14, () => shade(OAK_LIGHT, 16330)); b.lathe(m.wood, [[0.04, 0.05], [PIN, 0.05], [PIN, 0.07], [0.001, 0.07]], 14, () => shade(OAK_LIGHT, 16331)); for (let i = 0; i < 8; i++) { const e = (i / 8) * TAU; b.block(m.wood, Math.cos(e) * (PIN - 0.022), 0, Math.sin(e) * (PIN - 0.022), 0.026, 0.12, 0.026, shade(OAK_DARK, i), 'y', 0.2); } });
};
/** Spindel mit Kammrad unten und Schale oben; Ursprung am Boden. */
const spindle = (S: Ren, red: boolean) => {
  const { b, m, r } = S, y = SY + PIN + 0.035, n = b.far ? 14 : 32;
  b.lathe(m.iron, [[0.001, y - 0.06], [0.03, y - 0.06], [0.03, 0.87], [0.001, 0.87]], 10, () => tone(IRON)); b.within(frame(v3(0, y, 0)), () => { gear(b, m.wood, CROWN + 0.025, 0.045, 16, shade(OAK_LIGHT, 16340)); if (!b.far) for (let i = 0; i < 14; i++) { const e = (i / 14) * TAU; b.block(m.wood, Math.cos(e) * CROWN, -0.045, Math.sin(e) * CROWN, 0.028, 0.06, 0.028, shade(0xb98a58, i), 'y', 0.1); } });
  turned(b, red ? r.brass : m.iron, [[0.05, 0.835], [0.11, 0.85], [DISH - 0.01, 0.9], [DISH, 0.965], [DISH - 0.02, 0.968], [DISH - 0.05, 0.925], [0.12, 0.9], [0.001, 0.895]], n, (_a, k) => tone(red ? 0xe0a850 : k > 3 ? 0xb8c0c4 : 0x9aa4aa));
  if (!b.far) for (let i = 0; i < 4; i++) { const e = (i / 4) * TAU; b.within(frame(v3(Math.sin(e) * (DISH + 0.004), 0.935, Math.cos(e) * (DISH + 0.004)), e), () => b.block(red ? r.brass : m.iron, 0, 0, 0, 0.05, 0.05, 0.014, tone(red ? 0xf2c14e : IRON_DARK), 'x', 0.1)); }
};
/** Drehkreuz: Nabe, vier Arme, an jedem Ende eine Stange mit Kittteller und Druckgewicht; Ursprung = Nabe bei gesenktem Kreuz. */
const cross = (S: Ren) => {
  const { b, m, r } = S;
  b.lathe(m.wood, [[0.056, -0.1], [0.13, -0.09], [0.14, 0], [0.13, 0.09], [0.056, 0.1]], b.far ? 12 : 20, (e) => shade(OAK_DARK, 16350 + Math.floor((e / TAU) * 4), 0.06)); b.lathe(r.brass, [[0.056, 0.1], [0.1, 0.1], [0.1, 0.13], [0.056, 0.135]], b.far ? 12 : 20, () => tone(GOLD));
  for (let i = 0; i < 4; i++) b.within(frame(v3(0, 0, 0), (i * Math.PI) / 2), () => {
    b.beam(m.wood, v3(0.1, 0, 0), v3(ARM + 0.07, 0, 0), 0.075, 0.085, shade(OAK, 16355 + i), { bevel: 0.12 }); b.beam(m.iron, v3(0.12, -0.075, 0), v3(ARM * 0.6, -0.045, 0), 0.03, 0.02, dark(), { bevel: 0 });
    b.within(frame(v3(ARM, 0, 0)), () => { rod(b, m.iron, v3(0, LY - HUB + 0.04, 0), v3(0, 0.16, 0), 0.017, tone(IRON)); b.lathe(m.iron, [[0.001, 0.045], [0.075, 0.045], [0.08, 0.06], [0.08, 0.12], [0.07, 0.135], [0.001, 0.136]], b.far ? 10 : 18, () => tone(0x8a949a)); b.blob(r.brass, v3(0, 0.18, 0), 0.028, 0.028, 0.028, tone(GOLD), 1, 1, 0, 8, 5); b.lathe(m.wood, [[0.001, LY - HUB + 0.03], [0.062, LY - HUB + 0.034], [0.06, LY - HUB + 0.06], [0.03, LY - HUB + 0.085], [0.02, LY - HUB + 0.13]], b.far ? 10 : 18, () => shade(OAK_DARK, 16360 + i)); });
  });
};

function buildYard(h: Hof, S: Ren) {
  const { b, m, r } = S;
  // Tisch mit Linsen, Brillen und einem Handfernrohr
  b.within(frame(v3(-2.52, 0.0, 0.45), Math.PI / 2 - 0.08), () => { table(S, 0.95, 0.46, 0.7, 16400); b.within(frame(v3(-0.3, 0.722, 0.03), 0.3, Math.PI / 2), () => spectacles(S, 0.062, 0.008)); b.within(frame(v3(-0.05, 0.722, 0.12), -0.4, Math.PI / 2), () => spectacles(S, 0.062, 0.008)); b.within(frame(v3(0.24, 0.735, -0.1), 0.4, 0, Math.PI / 2), () => spyglass(S, 0.34, 0.035, 16405)); if (!b.far) b.slab(m.plant, -0.42, 0.06, 0.7, 0.708, -0.15, 0.19, tone(0x6f8fbf), { bev: 0 }); });
  // Großes Fernrohr auf dem Dreibein, Blick in den Himmel
  b.within(frame(v3(1.12, 0.09, 1.92), -0.5), () => {
    for (let i = 0; i < 3; i++) { const e = (i / 3) * TAU + 0.5; b.beam(m.wood, v3(Math.sin(e) * 0.05, 1.05, Math.cos(e) * 0.05), v3(Math.sin(e) * 0.36, 0, Math.cos(e) * 0.36), 0.05, 0.05, shade(OAK, 16410 + i), { bevel: 0.15 }); if (!b.far) { const f = e + TAU / 3; b.beam(m.wood, v3(Math.sin(e) * 0.24, 0.42, Math.cos(e) * 0.24), v3(Math.sin(f) * 0.24, 0.42, Math.cos(f) * 0.24), 0.03, 0.03, shade(OAK_LIGHT, 16413 + i), { bevel: 0.1 }); } }
    turned(b, r.brass, [[0.001, 1.0], [0.08, 1.02], [0.08, 1.08], [0.035, 1.1], [0.035, 1.17], [0.001, 1.17]], b.far ? 10 : 16, () => tone(GOLD)); b.within(frame(v3(0, 1.24, 0), 0, 0.95), () => { spyglass(S, 1.35, 0.085, 16416); b.block(r.brass, 0, -0.02, 0, 0.19, 0.08, 0.19, tone(GOLD), 'y', 0.2); });
  });
  boxTree(b, r, -2.45, -0.5, 0.09, 16420); torchPost(h, v3(1.85, 0, 2.15), 16425);
}

const spec = (kit: BauKit): AntikYard => {
  const S = (t: Hof['t'], a: Hof['a']) => { hofOf(kit, t, a); return renaissance(kit, a); };
  return {
    key: 'schleiferei', distance: 50, fires: [torchFlame(v3(1.85, 0, 2.15))],
    moving: [
      { name: 'rad', at: W, build: (t, a) => wheelShaft(S(t, a), hofOf(kit, t, a)), move: (o, t) => { o.rotation.x = t * SPIN; } },
      { name: 'welle', at: v3(0, SY, B.z), build: (t, a) => lowShaft(S(t, a)), move: (o, t) => { o.rotation.x = t * LOW; } },
      { name: 'schleifschale', at: v3(B.x, 0, B.z), build: (t, a) => spindle(S(t, a), false), move: (o, t) => { o.rotation.y = t * TURN; } },
      { name: 'polierschale', at: v3(C.x, 0, C.z), build: (t, a) => spindle(S(t, a), true), move: (o, t) => { o.rotation.y = -t * TURN; } },
      { name: 'drehkreuz', at: v3(Q.x, HUB, Q.z), build: (t, a) => cross(S(t, a)), move: (o, t) => { o.rotation.y = Math.PI / 4 + (quarter(t) * Math.PI) / 2; o.position.y = lift(t); } },
      { name: 'kippe', at: TIP, build: (t, a) => { const { b, m } = S(t, a); b.slab(m.wood, -0.17, 0.17, -0.025, 0, 0, 0.37, shade(OAK_LIGHT, 16440), { bev: 0.006, under: true }); b.slab(m.plant, -0.15, 0.15, 0, 0.01, 0.005, 0.355, tone(0x7a9a68), { bev: 0 }); for (const s of [-1, 1]) b.block(m.wood, s * 0.17, 0.012, 0.185, 0.025, 0.06, 0.37, shade(OAK, 16441 + s), 'z', 0.1); b.block(m.iron, 0, -0.03, 0.01, 0.38, 0.03, 0.03, dark(), 'x', 0.2); }, move: (o, t) => { o.rotation.x = -tipping(t); } },
      ...([[A.x, IN, hatchIn, 'ein'], [D.x, OUT, hatchOut, 'aus']] as const).flatMap(([x, q, f, name], i) => ([-1, 1] as const).map((s) => ({ name: `laden-${name}${s}`, at: v3(x + s * (q.w / 2 + 0.01), q.y + 0.01, HOUSE.z1 + 0.09), build: (t: Hof['t'], a: Hof['a']) => lukeLeaf(S(t, a), -s as 1 | -1, q.w / 2, q.h - 0.02, true, 16445 + s + i * 5), move: (o: THREE.Object3D, t: number) => { o.rotation.y = s * 2.5 * f(t); } }))),
    ],
    fill: (t, a) => {
      a.b.lean = true;
      const h = hofOf(kit, t, a), P = renaissance(kit, a);
      yard(t, R, rim, () => 0.93, 0.95);
      buildHouse(P); buildWater(h); buildBench(P, h); buildYard(h, P);
      paving(a.b, a.m, HOUSE.x0 + 0.02, 1.98, HOUSE.z1 + 0.08, 2.3, 0.52, 0.09, 16460); kerbs(h, HOUSE.x0 - 0.03, 2.03, HOUSE.z1 + 0.08, 2.34, 0.13, 16461, 'lrf');
      dressYard(t, R, rim, 32, 54, (x, z) => Math.hypot(x, z) < R - 0.3 && !(x > -3 && x < 2.2 && z < 2.55) && !(x > 1.8 && z < -1.3) && Math.abs(x - 2.6) > 0.72 && Math.abs(x + 0.5) > 0.6);
    },
  };
};
export const schleifereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const SCHLEIFEREI_WORK: WorkSpot[] = [
  { at: [-0.5, 1.8], face: Math.PI, job: 'streut Schleifsand nach und prüft die Linse', path: [[-0.5, 3.6], [-0.5, 1.8]] },
  { at: [-1.95, 0.35], face: Math.PI / 2, job: 'legt das rohe Glas an und nimmt Linsen ab', path: [[-1.95, 3.0], [-1.95, 0.35]] },
];

function water(g: THREE.Group, anims: Anim[]) {
  const run = waterMaterial(anims, 1.3), fall = waterMaterial(anims, 2.2), q = TANK, i = 0.17, S = v3(SPRING.x, LEVEL, SPRING.z + 0.36);
  g.add(ribbon(spout(v3(SPRING.x, TH + 0.59, SPRING.z + 0.13), v3(0, 0, 1), 0.23, TH + 0.6 - LEVEL, 8), 0.085, fall));
  const top = sheet([[q.x0 + i - S.x, q.z0 + i - S.z], [q.x1 - i - S.x, q.z0 + i - S.z], [q.x1 - i - S.x, q.z1 - i - S.z], [W.x + 0.23 - S.x, q.z1 - i - S.z], [W.x - 0.23 - S.x, q.z1 - i - S.z], [q.x0 + i - S.x, q.z1 - i - S.z]], poolMaterial(anims)); top.position.copy(S); g.add(top);
  // Gerinne, Sturz in die oberste Schaufel; in den Schaufeln sinkt das Wasser mit dem Rad, kippt aus und fällt in den Graben
  g.add(ribbon([v3(W.x, LEVEL, q.z1 - i), v3(W.x, LEVEL - 0.012, -0.6), v3(W.x, LEVEL - 0.03, FLUME - 0.04)], 0.42, run), stream([v3(W.x, LEVEL - 0.05, FLUME - 0.05), v3(W.x, LEVEL - 0.075, FLUME + 0.05), v3(W.x, W.y + 0.88, W.z + 0.13), v3(W.x, W.y + 0.74, W.z + 0.21)], WW - 0.1, fall, 0.045));
  bucketWater(g, anims, { at: W, R: WR, w: WW - 0.06, n: BUCKETS, spin: SPIN, fill: [0.2, 0.62], full: 0.5, floor: 0.13 }, waterMaterial(anims, 0.12), fall, 2.2);
  const still = poolMaterial(anims), back = sheet([[-0.21, 0], [0.21, 0], [0.21, 0.92], [-0.21, 0.92]].map(([x, z]): [number, number] => [x, z + 2]), still); back.position.set(W.x, 0.144, RACE[0].z - 2); g.add(back);
  g.add(drainWater(toRim([v3(W.x, 0.146, W.z + 0.26), ...RACE.slice(1)], 0.42).map((p) => p.clone().setY(p.y + 0.005)), 0.42, run), sink(RACE[2], 0.42, run));
  const foam = ribbon([v3(W.x, 0.152, W.z + 0.35), v3(W.x, 0.148, W.z + 0.9), v3(W.x, 0.144, W.z + 1.3)], 0.36, foamMaterial(anims, 1.4, 1.0, 0.36, 0.9)); foam.renderOrder = 2; foam.castShadow = false; g.add(foam);
  // Spritzer, wo der Schleier aufschlägt
  drops(g, anims, 26, 0.011, 0.42, (k, _s, s) => { const p = v3(W.x + (hash01(k + 7) - 0.5) * WW * 0.8, 0.15 + (0.5 + 0.8 * hash01(k * 3 + 1)) * s - 4.9 * s * s, W.z + lerp(0.62, 0.84, hash01(k * 5 + 2)) + (hash01(k * 9) - 0.3) * 0.7 * s); return p.y > 0.145 ? p : null; });
}

/** Schleifschlamm, Tropfen, Linsen, Gegengewicht. */
function work(g: THREE.Group, kit: BauKit, anims: Anim[]) {
  const m = renMaterials(kit), grey = mixMaterial(0x8f969a, 0xd6d8d2, 0xb4b8b6, 0.25), red = mixMaterial(0xa83c22, 0xd8704a, 0xc05234, 0.25);
  for (const [p, mat] of [[B, grey.mat], [C, red.mat]] as const) { const o = pool(DISH - 0.028, 0, v3(0, 0, 0), mat); o.position.set(p.x, 0.948, p.z); g.add(o); }
  // Trübes Wasser in der Bleiwanne und in der Rinne
  const mud = streamMaterial(anims, 0xb8aca0, 0.55, { streak: 0xe8dfd2, amount: 0.7 }), slow = streamMaterial(anims, 0xb0a598, 0.16, { streak: 0xe0d6c8, amount: 0.6, fine: 0.7 }); mud.set(99); slow.set(99);
  const pan = ribbon(range(-1.485, 0.5, 6).map((x) => v3(x, BENCH + 0.028, B.z)), 0.65, slow.mat); g.add(pan);
  const up = (p: V, y: number) => p.clone().add(v3(0, y, 0)); g.add(stream([v3(0.42, BENCH + 0.022, GUTTER[0].z), up(GUTTER[0], 0.022), up(GUTTER[1], 0.012), up(GUTTER[2], 0), up(GUTTER[2], -0.03).add(v3(0.05, 0, 0)), v3(GUTTER[2].x + 0.11, 0.16, GUTTER[2].z)], 0.1, mud.mat, 0.045));
  drops(g, anims, 14, 0.009, 0.5, (k, _s, s) => { const p = k % 2 ? B : C, y = PIPE.y - 0.18 - 4.9 * s * s; return y > 0.94 ? v3(p.x, y, PIPE.z) : null; });
  drops(g, anims, 16, 0.008, 0.42, (k, st, s) => { const p = k % 2 ? B : C, e = hash01(k * 5 + Math.floor(st * 9)) * TAU, y = 0.95 - 4.9 * s * s; return y > BENCH + 0.02 ? v3(p.x + Math.sin(e) * (DISH + 0.01 + 0.18 * s), y, p.z + Math.cos(e) * (DISH + 0.01 + 0.18 * s)) : null; });
  // Fünf Linsen: rohes Glas, geschliffen, poliert, fertig
  const geo = new THREE.LatheGeometry(lensShape(LENS).map(([x, y]) => new THREE.Vector2(x, y)), 30), lenses = range(0, 4, 4).map(() => { const q = glassMaterial(0xb4e2dc), o = new THREE.Mesh(geo, q.mat); o.renderOrder = 3; o.castShadow = true; o.userData.live = true; g.add(o); return { o, q }; });
  const wayIn = [v3(A.x, IN.y + 0.25, HOUSE.z1 - 0.75), v3(A.x, IN.y + 0.055, HOUSE.z1 - 0.12), v3(A.x, LY + 0.012, A.z - 0.15), v3(A.x, LY, A.z)], wayOut = [v3(D.x, 0.9, TIP.z), v3(D.x, OUT.y + 0.065, HOUSE.z1 - 0.12), v3(D.x, OUT.y + 0.05, HOUSE.z1 - 0.8)];
  const along = (way: V[], k: number): { p: V; a: number } => { let d = k * wayLength(way); for (let i = 1; i < way.length; i++) { const l = way[i].distanceTo(way[i - 1]); if (d <= l || i === way.length - 1) { const v = way[i].clone().sub(way[i - 1]); return { p: way[i - 1].clone().addScaledVector(v, Math.min(1, d / l)), a: Math.atan2(-v.y, v.z) }; } d -= l; } return { p: way[0], a: 0 }; };
  const rope = [0, 1, 2].map(() => cord(g, m.wood, 0.01, 0xd8b880)), lead = piece(g, (b) => { b.lathe(m.iron, [[0.001, -0.15], [0.055, -0.14], [0.06, 0.06], [0.03, 0.1], [0.001, 0.11]], 14, () => tone(0x8a949a)); }), zb = HOUSE.z1 + 0.3 - 0.06, zf = Q.z - 0.14 + 0.06, rx = Q.x + 0.1;
  const step = (t: number) => {
    const c = cycle(t, T), y = lift(t), held = quarter(t) - Math.floor(t / T);
    grey.set(0.4, t * TURN); red.set(0.4, -t * TURN);
    lenses.forEach(({ o, q }, i) => {
      // i = 0: kommt gerade; 1: liegt an, wandert zur Schleifschale; 2: wird geschliffen; 3: wird poliert; 4: fertig, rutscht hinein
      o.visible = true; o.rotation.set(0, 0, 0); let matt = 0, thick = 1;
      if (i === 0) { const k = track(c, [[8.4, 0], [10.9, 1]]); o.visible = c > 8.4; const w = along(wayIn, k); o.position.copy(w.p); o.rotation.x = k > 0.97 ? 0 : w.a; matt = 0.5; thick = 1.55; }
      else if (i < 4) { const e = Math.PI / 4 + (Math.PI / 2) * (i + held); o.position.set(Q.x + Math.cos(e) * ARM, LY + y, Q.z - Math.sin(e) * ARM); matt = i === 1 ? 0.5 : i === 2 ? track(c, [[0, 0.5], [4, 1]]) : track(c, [[0, 1], [6.5, 0]]); thick = i === 1 ? 1.55 : i === 2 ? track(c, [[0, 1.55], [7, 1]]) : 1; }
      else {
        const k = track(c, [[8.5, 0], [10.2, 1]]), a = tipping(t); o.visible = k < 1;
        // liegt auf dem Kipptablett, gleitet daran herab und über die Rutsche ins Haus
        const s0 = D.z - TIP.z, on = lerp(s0, -wayLength(wayOut), k); if (on > 0) { o.position.set(D.x, TIP.y + 0.045 * Math.cos(a) + on * Math.sin(a), TIP.z + on * Math.cos(a)); o.rotation.x = -a; } else { const w = along(wayOut, -on / wayLength(wayOut)); o.position.copy(w.p); o.position.y += 0.03; o.rotation.x = Math.atan2(wayOut[0].y - wayOut[1].y, wayOut[0].z - wayOut[1].z) * -1 * (w.p.z < HOUSE.z1 - 0.12 ? 0.1 : 1); }
      }
      o.scale.set(1, thick, 1); q.set(0, matt);
    });
    // Seil vom Drehkreuz über zwei Rollen zum Bleigewicht
    const ly = 1.98 - y + UP / 2 - 0.1; stretch(rope[0], v3(rx, HUB + y + 0.12, zf), v3(rx, OVER + 0.02, zf)); stretch(rope[1], v3(rx, OVER + 0.062, Q.z - 0.14), v3(rx, OVER + 0.062, HOUSE.z1 + 0.3)); stretch(rope[2], v3(rx, OVER + 0.02, zb), v3(rx, ly + 0.09, zb)); lead.position.set(rx, ly, zb);
  };
  step(0); anims.push(step);
}

export function buildSchleiferei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  water(g, anims); work(g, kit, anims);
  return g;
}
