// Pumpwerk (Epoche 6, s_pumpworks): Turm mit Kupferkuppel und Maschinenhaus, davor die Pumpen, wie sie Agricola für nasse Gruben zeichnete.
// Das Wasserrad dreht eine Kurbel, die Schubstange wippt den Balancier, und der hebt im Wechsel zwei Kolben: Die erste Pumpe holt trübes
// Grubenwasser aus dem Schacht in den Kasten, von dort läuft es durch den Bock zur zweiten, die es hinauf in die hohe Rinne drückt. Es fällt
// ins Absetzbecken, klärt sich und läuft durch die Bodenrinne zum Radgraben und ab. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, drainChannel, drainWater, paving, pool, sink, spout, toRim, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { chute, crate, tub } from './baustoff';
import { paddleWheel } from './druck';
import { IRON, IRON_DARK, piece, stretch } from './esse';
import { cycle, foamMaterial, poolMaterial, ribbon, settleMaterial, sheet, stream, streamMaterial, waterMaterial, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { gear } from './kultur';
import { channelBed, kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { BEAM, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, RUBBLE_TILE, treeShield, wall, type Box } from './mittelalter';
import { BLUE, boxTree, dome, domeLantern, facade, GOLD, hipRoof, renaissance, renMaterials, rustica, star, starCornice, stringCourse, tone, turned, type Bay, type Ren } from './renaissance';
import { hofOf } from './stahl';
import { frame, pick, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard } from './urzeit';
import { drops } from './wasserbau';

const { lerp } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 5, rim = (a: number) => 4.75 + 0.1 * Math.sin(a * 3 + 2.6) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 17001) - 0.5) * 0.3;
const TOWER: Box = { x0: -1.5, x1: 1.5, z0: -4.1, z1: -1.1 }, TZ = (TOWER.z0 + TOWER.z1) / 2, FLOOR = 2.5, TTOP = 4.3;
const HALL: Box = { x0: 1.2, x1: 4.2, z0: -3.6, z1: -1.55 }, HCX = (HALL.x0 + HALL.x1) / 2, EAVE = 2.45;
/** Wasserrad mit Kurbel, Balancier, Pumpen: alles in der Ebene z = Z. */
const Z = -0.4, WX = -3.3, AY = 1.55, WR = 1.3, WW = 0.62, CX = -2.47, CRANK = 0.3, BEAM_Y = 3.3, SPAN = -CX, ROD = BEAM_Y - AY;
const P1 = v3(1.9, 0, Z), P2 = v3(-1.15, 0, Z), TOP1 = 1.95, TOP2 = 2.62;
/** Schacht, Kasten, Rinne durch den Bock, Bottich, hohe Rinne, Absetzbecken. */
const CURB = 0.62, MINE = 0.36, BOX = { x: 1.12, y0: 1.05, h: 0.4, w: 0.5, d: 0.46, level: 1.32 }, TUB = { r: 0.5, h: 0.66, level: 0.56 };
const LAUNDER = [v3(BOX.x - 0.24, 1.25, Z), v3(P2.x + 0.4, 1.12, Z)], HIGH = [v3(P2.x, 2.36, Z + 0.3), v3(P2.x, 2.24, 1.34)], BASIN = v3(P2.x, 0, 2.02), BR = 0.74, BH = 0.6, STILL = 0.5;
/** Wasserkasten, Schussrinne, Graben, Ablauf des Beckens. */
const TANK: Box = { x0: -4.05, x1: -2.55, z0: -3.5, z1: -2.15 }, TH = 1.45, LEVEL = 1.63, SPRING = v3(WX, 0, -3.24);
const SHOOT = [v3(WX, LEVEL - 0.03, -2.2), v3(WX, 1.44, -2.0), v3(WX, 0.95, -1.68), v3(WX, 0.6, -1.38), v3(WX, 0.45, -1.04), v3(WX, 0.42, Z), v3(WX, 0.4, 0.72), v3(WX, 0.36, 0.98), v3(WX, 0.17, 1.24), v3(WX, 0.14, 1.42)];
const RACE = [v3(WX, 0.14, 1.4), v3(WX, 0.133, 1.81), v3(WX, 0.125, 2.23), v3(WX - 0.06, 0.11, 2.66)], OVERFLOW = [v3(BASIN.x - BR - 0.12, 0.15, 2.02), v3(WX + 0.22, 0.142, 2.02)];

// ── Ablauf ──────────────────────────────────────────
const SPIN = 1.1, PERIOD = TAU / SPIN;
/** Neigung des Balanciers aus der Stellung der Kurbel (Schubstange fester Länge). */
const pin = (t: number) => { const f = -t * SPIN; return v3(CX, AY + Math.cos(f) * CRANK, Z + Math.sin(f) * CRANK); };
const tilt = (t: number) => { const p = pin(t), y = p.y + Math.sqrt(ROD * ROD - (p.z - Z) ** 2); return -Math.asin((y - BEAM_Y) / SPAN); };

const dark = () => new THREE.Color(IRON_DARK);

// ── Haus ────────────────────────────────────────────
const cross = (x: number, y: number, w: number, h: number, top?: 'flat' | 'tri' | 'seg'): Bay => ({ x, y, w, h, kind: 'cross', top });
function buildHouse(S: Ren) {
  const { b, m } = S, GROUND = 0xe2caa0, plinth = (w: number) => b.slab(m.stone, -w / 2 - 0.04, w / 2 + 0.04, 0, 0.28, -0.02, 0.09, tone(0xe0c898), { bev: b.far ? 0 : 0.02 });
  for (const f of ['front', 'back', 'left', 'right'] as const) {
    const low: Bay[] = f === 'front' ? [-0.72, 0.72].map((x) => cross(x, 0.85, 0.66, 1.0, 'flat')) : f === 'right' ? [] : [cross(0, 0.85, 0.7, 1.0, 'flat')], high: Bay[] = f === 'front' ? [-0.72, 0.72].map((x) => cross(x, 0.3, 0.66, 1.0)) : [cross(0, 0.3, 0.7, 1.0)];
    onFace(b, TOWER, f, 0, (w) => { facade(S, w, FLOOR, low, 1701 + w, { mat: 'stone', tint: GROUND }); rustica(S, w, 0.28, FLOOR - 0.02, low, 17010 + w, 0.05); plinth(w); stringCourse(S, w, FLOOR - 0.02, 17020, 0.13, 0.16); });
    onFace(b, TOWER, f, FLOOR + 0.14, (w) => { facade(S, w, TTOP - FLOOR + 0.3, high, 1706 + w); starCornice(S, w, TTOP - FLOOR - 0.14, 17030, { corner: f === 'left' || f === 'right' ? 0.296 : 0.3, stars: 0.5 }); if (f === 'front') b.within(frame(v3(0, 0.82, 0.06)), () => treeShield(S, 0.28, BLUE, 17035)); });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(S, sx < 0 ? TOWER.x0 : TOWER.x1, sz < 0 ? TOWER.z0 : TOWER.z1, sx, sz, FLOOR + 0.16, TTOP - 0.02, 17040 + sx * 3 + sz, 0.55);
  const y = TTOP + 0.7; b.slab(m.stone, TOWER.x0 - 0.1, TOWER.x1 + 0.1, y - 0.01, y + 0.1, TOWER.z0 - 0.1, TOWER.z1 + 0.1, tone(0xf0dcb0), { bev: b.far ? 0 : 0.02 });
  b.within(frame(v3(0, y + 0.22, TZ)), () => { dome(S, 1.4, 1.2, 12, 17050); b.within(frame(v3(0, 1.19, 0)), () => domeLantern(S, 0.28, 0.5, 17055)); });
  // Maschinenhaus: niedriger Anbau mit Tür
  const L = (x: number) => x - HCX, door: Bay = { x: L(3.4), y: 0, w: 0.84, h: 1.85, kind: 'leaf' };
  for (const f of ['front', 'back', 'right'] as const) { const bays: Bay[] = f === 'front' ? [door, cross(L(2.2), 0.85, 0.66, 0.95, 'flat')] : f === 'back' ? [cross(L(2.2), 0.85, 0.66, 0.95, 'flat'), cross(L(3.4), 0.85, 0.66, 0.95, 'flat')].map((q) => ({ ...q, x: -q.x })) : [cross(0, 0.85, 0.66, 0.95, 'flat')]; onFace(b, HALL, f, 0, (w) => { facade(S, w, EAVE, bays, 1712 + w, { mat: 'stone', tint: GROUND }); rustica(S, w, 0.28, EAVE - 0.14, bays, 17060 + w, 0.05); plinth(w); stringCourse(S, w + 0.16, EAVE - 0.15, 17065, 0.14, 0.15); }); }
  hipRoof(S, HALL, EAVE, 0.95, 17070, 0.28);
}

// ── Wasser zum Rad ──────────────────────────────────
function buildWater(h: Hof) {
  const { M, a } = h, { b, m } = M, q = TANK, E = 0.2, white = new THREE.Color(0xffffff), rubble = { bev: 0, tile: RUBBLE_TILE }, side = 0.42;
  for (const f of ['back', 'left', 'right', 'front'] as const) onFace(b, q, f, 0, (w) => wall(M, w, TH, [], 17100 + w));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, TH, 17102 + sx * 3 + sz);
  b.quad(m.stone, v3(q.x0, TH, q.z1), v3(q.x1, TH, q.z1), v3(q.x1, TH, q.z0), v3(q.x0, TH, q.z0), new THREE.Color(0x7d9088));
  for (const [i, [x0, x1, z0, z1]] of [[q.x0 + E, WX - side, q.z1 - E, q.z1], [WX + side, q.x1 - E, q.z1 - E, q.z1], [q.x0, q.x1, q.z0, q.z0 + E], [q.x0, q.x0 + E, q.z0 + E, q.z1], [q.x1 - E, q.x1, q.z0 + E, q.z1]].entries()) { b.slab(m.stone, x0, x1, TH, TH + 0.26, z0, z1, pick(QUOIN, 17106 + i), { bev: 0 }); b.slab(m.stone, x0 - 0.03, x1 + 0.03, TH + 0.26, TH + 0.34, z0 - 0.03, z1 + 0.03, pick(QUOIN, 17111 + i), { bev: 0.02, under: true }); }
  // Quellstein mit Rohr, Schütz mit hochgezogenem Brett
  b.slab(m.stone, SPRING.x - 0.3, SPRING.x + 0.3, TH + 0.2, TH + 1.0, SPRING.z - 0.24, SPRING.z, pick(QUOIN, 17118), { bev: 0.03 }); b.slab(m.stone, SPRING.x - 0.37, SPRING.x + 0.37, TH + 1.0, TH + 1.1, SPRING.z - 0.26, SPRING.z + 0.06, pick(QUOIN, 17119), { bev: 0.025, under: true });
  b.beam(m.iron, v3(SPRING.x, TH + 0.72, SPRING.z - 0.04), v3(SPRING.x, TH + 0.7, SPRING.z + 0.16), 0.11, 0.09, dark(), { bevel: 0.28 });
  for (const s of [-1, 1]) b.block(m.wood, WX + s * 0.44, TH + 0.62, q.z1 + 0.02, 0.1, 1.24, 0.14, shade(BEAM, 17122 + s), 'y', 0.1);
  b.block(m.wood, WX, TH + 1.27, q.z1 + 0.02, 1.1, 0.12, 0.16, shade(BEAM, 17125), 'x', 0.1); b.block(m.wood, WX, TH + 0.62, q.z1 + 0.02, 0.77, 0.42, 0.05, shade(OAK_LIGHT, 17126), 'x', 0); b.block(m.wood, WX, TH + 1.02, q.z1 + 0.02, 0.07, 0.44, 0.05, shade(OAK, 17127), 'y', 0.1); b.block(m.iron, WX, TH + 0.47, q.z1 + 0.048, 0.72, 0.05, 0.012, dark(), 'x', 0);
  // Gerinne: gemauerte Wangen, Boden aus Bohlen
  for (const s of [-1, 1]) { const x = WX + s * 0.5; b.slab(m.rubble, x - 0.09, x + 0.09, 0, 0.66, q.z1 - 0.02, 1.28, white, rubble); b.slab(m.stone, x - 0.12, x + 0.12, 0.66, 0.74, q.z1, 1.32, pick(QUOIN, 17130 + s), { bev: 0.02 }); b.beam(m.wood, v3(WX + s * 0.38, 1.62, q.z1 + 0.05), v3(WX + s * 0.38, 0.62, -1.32), 0.06, 0.42, shade(OAK, 17133 + s), { up: v3(0, 1, 0), bevel: 0.05 }); }
  for (let i = 0; i + 1 < SHOOT.length; i++) b.beam(m.wood, SHOOT[i].clone().add(v3(0, -0.07, 0)), SHOOT[i + 1].clone().add(v3(0, -0.07, 0)), 0.84, 0.06, shade(OAK_DARK, 17136 + i, 0.09), { up: v3(0, 1, 0.01), bevel: 0, ends: false });
  channelBed(h, RACE.map((p) => p.clone().setY(p.y - 0.05)), 0.5, 17140); drainChannel(b, a.m, RACE.map((p, i) => (i ? p : p.clone().setZ(1.34))), 0.48, 17141, true, (i, s) => i === 1 && s === 1);
  // Lager der Radwelle
  for (const x of [WX - 0.5, WX + 0.5]) { b.slab(m.stone, x - 0.11, x + 0.11, 0.7, AY - 0.1, Z - 0.2, Z + 0.2, pick(QUOIN, x * 3), { bev: 0.03 }); b.block(m.iron, x, AY - 0.02, Z, 0.16, 0.28, 0.32, dark(), 'y', 0.15); }
}

// ── Pumpen ──────────────────────────────────────────
/** Eisenrohr mit Flanschen von y0 bis y1, Achse Y im Ursprung. */
function flanged({ b, m }: Ren, r: number, y0: number, y1: number, joints: number[]) {
  const n = b.far ? 10 : 20; b.lathe(m.iron, [[r, y0], [r, y1]], n, () => tone(0x8a949c));
  for (const y of joints) { b.lathe(m.iron, [[r, y - 0.035], [r + 0.055, y - 0.03], [r + 0.055, y + 0.03], [r, y + 0.035]], n, () => tone(0x747e86)); if (!b.far) for (let i = 0; i < 6; i++) { const e = (i / 6) * TAU; b.block(m.iron, Math.cos(e) * (r + 0.032), y, Math.sin(e) * (r + 0.032), 0.022, 0.09, 0.022, tone(IRON), 'y', 0.2); } }
}
/** Offener Pumpenkopf aus Messing mit Ausguss nach `out`; Ursprung = Oberkante des Rohrs. */
function head({ b, r }: Ren, R0: number, out: V) {
  turned(b, r.brass, [[R0 * 0.6, -0.34], [R0, -0.24], [R0, 0], [R0 + 0.025, 0.01], [R0 + 0.025, 0.04], [R0 - 0.02, 0.04], [R0 - 0.025, -0.1], [0.001, -0.11]], b.far ? 12 : 26, () => tone(0xe2ac4e));
  b.beam(r.brass, out.clone().multiplyScalar(R0 - 0.03).setY(-0.17), out.clone().multiplyScalar(R0 + 0.17).setY(-0.2), 0.13, 0.1, tone(0xe2ac4e), { bevel: 0.28 });
}
function buildPumps(S: Ren, h: Hof) {
  const { b, m, r } = S, M = h.M, n = b.far ? 12 : 26;
  // Schacht mit gemauertem Kranz, darin steht das Grubenwasser
  b.within(frame(P1), () => {
    for (let k = 0; k < 2; k++) b.lathe(m.stone, [[CURB, 0.04 + k * 0.23], [CURB + 0.05, 0.055 + k * 0.23], [CURB + 0.05, 0.25 + k * 0.23], [CURB, 0.265 + k * 0.23]], n, (e) => pick(QUOIN, 17200 + k * 11 + Math.floor((e / TAU) * 9 + 5 + k * 0.5)));
    b.lathe(m.stone, [[CURB + 0.06, 0.5], [CURB + 0.09, 0.515], [CURB + 0.09, 0.58], [CURB + 0.06, 0.595], [CURB - 0.12, 0.595], [CURB - 0.13, 0.12], [0.001, 0.12]], n, (e, k) => (k > 5 ? tone(0x6a5c48) : pick(QUOIN, 17215 + Math.floor((e / TAU) * 7 + 4))));
    // Pumpenrohr aus gebohrtem Stamm mit Eisenringen, zwischen zwei Bohlen gehalten
    b.lathe(m.wood, [[0.13, 0.13], [0.125, TOP1 - 0.24]], b.far ? 10 : 18, (e) => shade(OAK_LIGHT, 17220 + Math.floor((e / TAU) * 5), 0.08)); for (const y of [0.75, 1.15, 1.55]) b.lathe(m.iron, [[0.128, y - 0.03], [0.146, y - 0.028], [0.146, y + 0.028], [0.128, y + 0.03]], b.far ? 10 : 18, dark);
    for (const s of [-1, 1]) b.block(m.wood, 0, 0.645, s * 0.19, 2 * CURB + 0.1, 0.1, 0.12, shade(BEAM, 17225 + s), 'x', 0.1); for (const s of [-1, 1]) b.block(m.wood, s * 0.19, 0.68, 0, 0.1, 0.12, 0.5, shade(OAK_DARK, 17227 + s), 'z', 0.1);
    b.within(frame(v3(0, TOP1, 0)), () => head(S, 0.21, v3(-1, 0, 0)));
  });
  // Kasten und Rinne durch den Bock zum Bottich
  b.within(frame(v3(BOX.x, 0, Z)), () => { crate(M, BOX.w, BOX.d, BOX.y0, BOX.h, 17230); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam(m.wood, v3(sx * 0.2, BOX.y0 + 0.02, sz * 0.18), v3(sx * 0.27, 0.08, sz * 0.26), 0.08, 0.08, shade(OAK_DARK, 17235 + sx + sz * 3), { bevel: 0.12 }); });
  chute(M, LAUNDER[0].clone().add(v3(0.03, -0.015, 0)), LAUNDER[1].clone().add(v3(0, -0.015, 0)), 0.2, 17240, 0.13); b.block(m.wood, P2.x + 0.6, 0.6, Z, 0.09, 1.02, 0.09, shade(OAK_DARK, 17243), 'y', 0.12);
  b.within(frame(P2), () => { tub(M, TUB.r, TUB.h, 17250, 0.1); flanged(S, 0.1, 0.12, TOP2 - 0.24, [0.95, 1.65]); b.within(frame(v3(0, TOP2, 0)), () => head(S, 0.18, v3(0, 0, 1))); });
  // Bock des Balanciers: zwei Säulen mit Streben auf Steinsockeln, das hintere Joch im Turm verankert
  for (const s of [-1, 1]) { const z = Z + s * 0.36; b.block(m.stone, 0, 0.17, z, 0.5, 0.26, 0.36, pick(QUOIN, 17260 + s), 'y', 0.1); b.block(m.wood, 0, 1.72, z, 0.2, 2.86, 0.2, shade(BEAM, 17262 + s), 'y', 0.1); for (const e of [-1, 1]) b.beam(m.wood, v3(e * 0.62, 0.12, z), v3(e * 0.08, 0.98, z), 0.11, 0.11, shade(OAK, 17264 + s + e * 3), { bevel: 0.12 }); b.block(m.iron, 0, BEAM_Y, z, 0.24, 0.24, 0.2, dark(), 'y', 0.15); b.block(m.stone, 0, 0.1, z, 1.5, 0.12, 0.3, pick(QUOIN, 17270 + s), 'x', 0.1); }
  b.block(m.wood, 0, 2.72, Z, 0.16, 0.16, 0.9, shade(OAK_DARK, 17272), 'z', 0.1); b.block(m.wood, 0, 0.72, Z, 0.14, 0.14, 0.9, shade(OAK_DARK, 17273), 'z', 0.1); b.block(m.wood, 0, 2.72, (TOWER.z1 + Z - 0.36) / 2, 0.14, 0.14, Z - 0.3 - TOWER.z1, shade(OAK_DARK, 17274), 'z', 0.1);
  b.within(frame(v3(0, 2.72, Z + 0.47)), () => star(b, r.brass, 0.11, 8, tone(GOLD), 0.42, 0.2));
  // Hohe Rinne auf zwei Jochen
  chute(M, HIGH[0].clone().add(v3(0, -0.015, -0.06)), HIGH[1].clone().add(v3(0, -0.015, 0)), 0.24, 17280, 0.15);
  for (const [i, z] of [0.42, 1.14].entries()) { const y = lerp(HIGH[0].y, HIGH[1].y, (z - HIGH[0].z) / (HIGH[1].z - HIGH[0].z)) - 0.1; b.block(m.wood, P2.x, y, z, 0.62, 0.1, 0.12, shade(BEAM, 17283 + i), 'x', 0.1); for (const s of [-1, 1]) { b.beam(m.wood, v3(P2.x + s * 0.24, y - 0.03, z), v3(P2.x + s * 0.42, 0.14, z), 0.1, 0.1, shade(OAK_DARK, 17285 + i * 3 + s), { bevel: 0.12 }); b.block(m.stone, P2.x + s * 0.42, 0.13, z, 0.22, 0.12, 0.22, pick(QUOIN, 17290 + i * 3 + s), 'y', 0.1); } if (!b.far) b.block(m.wood, P2.x, 1.1, z, 0.66, 0.08, 0.07, shade(OAK, 17296 + i), 'x', 0.1); }
  // Absetzbecken mit Überlauf
  b.within(frame(BASIN), () => { b.lathe(m.stone, [[BR + 0.1, 0.05], [BR + 0.1, 0.16], [BR + 0.03, 0.2], [BR + 0.02, BH - 0.12], [BR + 0.09, BH - 0.08], [BR + 0.09, BH - 0.01], [BR + 0.06, BH], [BR - 0.1, BH], [BR - 0.12, 0.2], [0.001, 0.16]], b.far ? 20 : 36, (e, k) => (k > 7 ? tone(0xa89470) : pick(QUOIN, 17300 + Math.floor((e / TAU) * 10 + 5)))); turned(b, m.stone, [[BR + 0.022, 0.3], [BR + 0.036, 0.305], [BR + 0.036, 0.375], [BR + 0.022, 0.38]], b.far ? 20 : 36, () => tone(BLUE)); });
  b.slab(m.stone, BASIN.x - BR - 0.2, BASIN.x - BR + 0.12, STILL - 0.09, STILL - 0.02, BASIN.z - 0.13, BASIN.z + 0.13, tone(0xf0d8a8), { bev: 0.015, under: true }); for (const s of [-1, 1]) b.slab(m.stone, BASIN.x - BR - 0.18, BASIN.x - BR + 0.1, STILL - 0.02, BH + 0.03, BASIN.z + s * 0.11 - 0.035, BASIN.z + s * 0.11 + 0.035, tone(0xf0d8a8), { bev: 0.012 });
  channelBed(h, OVERFLOW.map((p) => p.clone().setY(p.y - 0.05)), 0.24, 17310); for (const s of [-1, 1]) b.beam(h.a.m.marble, v3(OVERFLOW[0].x + 0.04, 0.14, BASIN.z + s * 0.16), v3(WX + 0.25, 0.13, BASIN.z + s * 0.16), 0.09, 0.12, pick(QUOIN, 17312 + s), { bevel: 0.15 });
}

// ── Bewegtes ────────────────────────────────────────
const wheelShaft = (h: Hof) => {
  const { b, m } = h.M; b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => { b.lathe(m.wood, [[0.001, -0.7], [0.12, -0.7], [0.12, 0.62], [0.001, 0.62]], b.far ? 14 : 16, (q) => shade(OAK, 17400 + Math.floor(q * 2), 0.09)); b.lathe(m.iron, [[0.001, 0.62], [0.06, 0.62], [0.06, CX - WX - 0.12], [0.001, CX - WX - 0.12]], 12, dark); });
  paddleWheel(h.M, WR, WW, 16, 17410);
  // Kurbel mit Gegengewicht
  const x = CX - WX - 0.13; b.beam(m.iron, v3(x, -0.2, 0), v3(x, CRANK + 0.06, 0), 0.07, 0.13, tone(0x7c868e), { up: v3(1, 0, 0), bevel: 0.12 }); b.block(m.iron, x, -0.24, 0, 0.1, 0.16, 0.3, dark(), 'y', 0.2); b.beam(m.iron, v3(x - 0.02, CRANK, 0), v3(x + 0.21, CRANK, 0), 0.06, 0.06, tone(IRON), { bevel: 0.28 });
};
/** Balancier, Ursprung = Drehzapfen: schwerer Balken mit eisernem Sprengwerk. */
const walkingBeam = (S: Ren) => {
  const { b, m, r } = S, x0 = -SPAN - 0.14, x1 = P1.x + 0.14, y = 0.62;
  for (const x of [x0, x1]) b.beam(m.wood, v3(0, 0, 0), v3(x, 0, 0), 0.2, 0.3, shade(BEAM, 17420), { w1: 0.15, h1: 0.19, bevel: 0.1 });
  b.block(m.iron, 0, 0, 0, 0.34, 0.33, 0.23, dark(), 'x', 0.08); b.beam(m.iron, v3(0, 0, -0.4), v3(0, 0, 0.42), 0.09, 0.09, tone(IRON), { bevel: 0.28 }); b.within(frame(v3(0, 0, 0.12)), () => star(b, r.brass, 0.12, 8, tone(GOLD), 0.42, 0.2));
  b.block(m.wood, 0, 0.36, 0, 0.14, 0.5, 0.14, shade(OAK_DARK, 17423), 'y', 0.12); b.blob(r.brass, v3(0, y + 0.06, 0), 0.07, 0.07, 0.07, tone(GOLD), 1, 1, 0, 10, 6); for (const x of [x0 + 0.12, x1 - 0.12]) b.beam(m.iron, v3(0, y - 0.05, 0), v3(x, 0.09, 0), 0.035, 0.035, tone(IRON), { bevel: 0.25 });
  for (const x of [CX, P2.x, P1.x]) { b.block(m.iron, x, 0, 0, 0.12, x === P2.x ? 0.28 : 0.24, 0.2, dark(), 'x', 0.08); b.beam(m.iron, v3(x, 0, -0.13), v3(x, 0, 0.13), 0.05, 0.05, tone(IRON), { bevel: 0.28 }); }
};

function buildYard(h: Hof, S: Ren) {
  const { b, m, r } = S;
  // Stapel eiserner Flanschrohre zwischen Pflöcken, daneben ein Ersatzrad und eine Kiste
  for (const x of [2.75, 3.85]) b.block(m.wood, x, 0.14, 1.72, 0.1, 0.1, 0.95, shade(OAK, 17500 + x), 'z', 0.1);
  for (let k = 0; k < 6; k++) { const row = k < 3 ? 0 : k < 5 ? 1 : 2, i = row === 0 ? k : row === 1 ? k - 3 : 0; b.within(frame(v3(3.3 + (hash01(k) - 0.5) * 0.08, 0.35 + row * 0.27, 1.42 + i * 0.31 + row * 0.155), 0, 0, Math.PI / 2), () => { const n = b.far ? 9 : 18; for (const s of [-1, 1]) b.lathe(m.iron, s < 0 ? [[0.07, -0.72], [0.155, -0.72], [0.155, -0.67], [0.1, -0.665]] : [[0.1, 0.665], [0.155, 0.67], [0.155, 0.72], [0.07, 0.72]], n, () => tone(0x747e86)); b.lathe(m.iron, [[0.1, -0.67], [0.1, 0.67]], n, () => tone(0x8a949c)); if (!b.far) { b.lathe(m.iron, [[0.07, 0.72], [0.07, -0.72]], n, () => tone(0x5a5650)); } }); }
  b.within(frame(v3(1.05, 0.44, -0.98), 0, 1.35), () => gear(b, m.wood, 0.32, 0.09, 16, shade(OAK_LIGHT, 17510)));
  boxTree(b, r, 4.25, -1.15, 0.09, 17520); torchPost(h, v3(4.05, 0, 0.35), 17525);
}

const spec = (kit: BauKit): AntikYard => {
  const S = (t: Hof['t'], a: Hof['a']) => { hofOf(kit, t, a); return renaissance(kit, a); };
  return {
    key: 'pumpwerk', distance: 60, fires: [torchFlame(v3(4.05, 0, 0.35))],
    moving: [
      { name: 'rad', at: v3(WX, AY, Z), build: (t, a) => wheelShaft(hofOf(kit, t, a)), move: (o, t) => { o.rotation.x = -t * SPIN; } },
      { name: 'balancier', at: v3(0, BEAM_Y, Z), build: (t, a) => walkingBeam(S(t, a)), move: (o, t) => { o.rotation.z = tilt(t); } },
    ],
    fill: (t, a) => {
      a.b.lean = true;
      const h = hofOf(kit, t, a), P = renaissance(kit, a);
      yard(t, R, rim, () => 0.93, 0.95);
      buildHouse(P); buildWater(h); buildPumps(P, h); buildYard(h, P);
      for (const [x0, z0, z1, n] of [[-2.62, TOWER.z1 + 0.08, BASIN.z - 0.23, 0], [BASIN.x, BASIN.z - 0.23, BASIN.z + 0.23, 7], [-2.62, BASIN.z + 0.23, 2.95, 9]]) paving(a.b, a.m, x0, 1.18, z0, z1, 0.6, 0.09, 17530 + n); paving(a.b, a.m, 1.2, 4.0, HALL.z1 + 0.08, 2.4, 0.6, 0.09, 17531); kerbs(h, -2.67, 1.2, TOWER.z1 + 0.08, 2.99, 0.13, 17532, 'f'); kerbs(h, 1.24, 4.05, HALL.z1 + 0.08, 2.44, 0.13, 17533, 'rf');
      dressYard(t, R, rim, 44, 70, (x, z) => Math.hypot(x, z) < R - 0.4 && !(x > -2.8 && x < 4.3 && z < 3.15) && !(x < -2.4 && z < -2) && Math.abs(x - WX) > 0.8 && !(Math.abs(x + 3.2) < 0.8 && z > 1));
    },
  };
};
export const pumpwerkModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const PUMPWERK_WORK: WorkSpot[] = [
  { at: [1.9, 0.85], face: Math.PI, job: 'schmiert den Kolben und sieht nach dem Wasser im Schacht', path: [[1.9, 4.2], [1.9, 0.85]] },
  { at: [0.15, 2.0], face: -Math.PI / 2, job: 'schöpft den Schlamm aus dem Absetzbecken', path: [[0.35, 4.4], [0.15, 2.0]] },
];

/** Bach und Rad. */
function water(g: THREE.Group, anims: Anim[]) {
  const run = waterMaterial(anims, 1.3), fall = waterMaterial(anims, 2.6), q = TANK, i = 0.19;
  g.add(ribbon(spout(v3(SPRING.x, TH + 0.72, SPRING.z + 0.17), v3(0, 0, 1), 0.26, 0.54, 8), 0.1, fall));
  const S = v3(SPRING.x, LEVEL, SPRING.z + 0.43), top = sheet([[q.x0 + i - S.x, q.z0 + i - S.z], [q.x1 - i - S.x, q.z0 + i - S.z], [q.x1 - i - S.x, q.z1 - i - S.z], [WX + 0.41 - S.x, q.z1 - i - S.z], [WX + 0.41 - S.x, q.z1 - 0.06 - S.z], [WX - 0.41 - S.x, q.z1 - 0.06 - S.z], [WX - 0.41 - S.x, q.z1 - i - S.z], [q.x0 + i - S.x, q.z1 - i - S.z]], poolMaterial(anims)); top.position.copy(S); g.add(top);
  g.add(ribbon(new THREE.CatmullRomCurve3(SHOOT).getPoints(40), 0.74, fall), drainWater(toRim(RACE, 0.48).map((p) => p.clone().setY(p.y + 0.005)), 0.5, run), sink(RACE[3], 0.48, run));
  const foam = ribbon([v3(WX, 0.455, -1.05), v3(WX, 0.44, -0.1), v3(WX, 0.425, 0.8)], 0.7, foamMaterial(anims, 2.4, 1.9, 0.7, 0.95)); foam.renderOrder = 2; foam.castShadow = false; g.add(foam);
  drops(g, anims, 30, 0.02, 0.7, (k, _s, s) => { const e = lerp(1.7, 2.9, hash01(k * 3 + 1)), v = SPIN * WR, p = v3(WX + (hash01(k + 7) - 0.5) * WW, AY + Math.cos(e) * WR, Z + Math.sin(e) * WR).add(v3(0, Math.sin(e) * v * 0.7 * s, -Math.cos(e) * v * 0.7 * s)); p.y -= 4.9 * s * s; return p.y > 0.42 ? p : null; });
}

/** Gepumptes Wasser: trübe aus dem Schacht, stoßweise aus den Pumpen, klar aus dem Becken; dazu Schubstange und Kolbenstangen. */
function pumps(g: THREE.Group, kit: BauKit, anims: Anim[]) {
  const m = renMaterials(kit), MUD = 0x8c8468, streak = 0xe4e8dc, mine = poolMaterial(anims, 0x7c6a48, 0.25), shaft = pool(CURB - 0.13, 0, v3(0, 0, 0), mine); shaft.position.copy(P1); g.add(shaft);
  // Kasten, Rinne durch den Bock, Bottich
  const box = sheet([[-0.21, -0.19], [0.21, -0.19], [0.21, 0.19], [-0.21, 0.19]], poolMaterial(anims, 0x85754f, 0.25)); box.position.set(BOX.x, BOX.level, Z); g.add(box);
  const steady = waterMaterial(anims, 1.0, 0x8f8160), end = LAUNDER[1]; g.add(stream([v3(BOX.x - 0.15, BOX.level - 0.015, Z), LAUNDER[0].clone().add(v3(0, 0.03, 0)), end.clone().add(v3(0, 0.02, 0)), end.clone().add(v3(-0.09, -0.02, 0)), end.clone().add(v3(-0.15, -0.16, 0)), v3(end.x - 0.2, TUB.level - 0.05, Z)], 0.16, steady, 0.07));
  const tubWater = pool(TUB.r - 0.06, 0, v3(0, 0, 0), poolMaterial(anims, 0x85754f, 0.25)); tubWater.position.copy(P2); g.add(tubWater);
  // Stöße aus den Pumpenköpfen
  const flow = [streamMaterial(anims, MUD, 1.6, { streak, amount: 0.7 }), streamMaterial(anims, MUD, 1.6, { streak, amount: 0.7 })], y1 = TOP1 - 0.17, y2 = TOP2 - 0.17;
  const ways = [[v3(P1.x - 0.16, y1 + 0.01, Z), v3(P1.x - 0.38, y1 - 0.035, Z), v3(P1.x - 0.5, y1 - 0.11, Z), v3(P1.x - 0.6, y1 - 0.25, Z), v3(P1.x - 0.66, BOX.level - 0.04, Z)], [v3(P2.x, y2 + 0.01, Z + 0.12), v3(P2.x, y2 - 0.035, Z + 0.34), HIGH[0].clone().add(v3(0, 0.03, 0.12)), HIGH[1].clone().add(v3(0, 0.025, 0)), ...range(1, 7, 6).map((k) => v3(P2.x, HIGH[1].y + 0.025 - 1.75 * (k / 7) ** 2, HIGH[1].z + 0.46 * (k / 7)))]];
  ways.forEach((w, i) => g.add(stream(w, 0.115, flow[i].mat, 0.085)));
  // Pumpenköpfe randvoll, solange der Kolben hebt
  const full = [P1, P2].map((p, i) => { const o = pool(i ? 0.155 : 0.185, 0, v3(0, 0, 0), poolMaterial(anims, 0x85754f, 0.25)); o.position.copy(p); g.add(o); return o; });
  // Absetzbecken: trüb, zum Überlauf hin klar
  const still = pool(BR - 0.11, 0, v3(0, 0, 0), settleMaterial(anims, 0x85754f, 0x6f9ca6, [0, HIGH[1].z + 0.46 - BASIN.z], 0.8)); still.position.copy(BASIN).setY(STILL); g.add(still);
  const clear = waterMaterial(anims, 0.9), x = BASIN.x - BR; g.add(stream([v3(x + 0.12, STILL - 0.005, BASIN.z), v3(x - 0.19, STILL - 0.012, BASIN.z), v3(x - 0.26, STILL - 0.05, BASIN.z), v3(x - 0.31, STILL - 0.17, BASIN.z), v3(x - 0.34, 0.15, BASIN.z)], 0.13, clear, 0.05), ribbon([v3(x - 0.07, 0.153, BASIN.z), v3(WX + 0.2, 0.139, BASIN.z)], 0.225, clear));
  drops(g, anims, 12, 0.016, 0.5, (k, st, s) => { if (cycle(st - 1.6, PERIOD) > PERIOD / 2) return null; const e = hash01(k * 7 + Math.floor(st * 5)) * TAU, y = STILL + (0.9 + 0.7 * hash01(k)) * s - 4.9 * s * s; return y > STILL ? v3(BASIN.x + Math.cos(e) * 0.7 * s, y, HIGH[1].z + 0.44 + Math.sin(e) * 0.7 * s) : null; });
  // Schubstange und Kolbenstangen
  const rod = piece(g, (b) => { b.beam(m.wood, v3(0, 0.05, 0), v3(0, 0.95, 0), 0.085, 0.085, shade(OAK, 17600), { bevel: 0.15 }); }), ends = [0, 1].map(() => piece(g, (b) => { b.lathe(m.iron, [[0.045, -0.045], [0.085, -0.045], [0.085, 0.045], [0.045, 0.045], [0.045, -0.045]], 16, dark); })), bars = [P1, P2].map(() => piece(g, (b) => { b.lathe(m.iron, [[0.022, 0], [0.022, 1]], 8, () => tone(IRON)); }));
  const step = (t: number) => {
    const a = tilt(t), on = (q: number) => v3(q * Math.cos(a), BEAM_Y + q * Math.sin(a), Z), p = pin(t), q = on(CX); stretch(rod, p, q); ends[0].position.copy(p); ends[1].position.copy(q); for (const e of ends) e.rotation.z = Math.PI / 2;
    // Kolben: heben, wenn ihre Seite des Balanciers steigt
    [P1, P2].forEach((P, i) => {
      const tip = on(P.x), low = (i ? TOP2 : TOP1) - 0.3 + (tip.y - BEAM_Y) * 0.9; stretch(bars[i], v3(P.x, low, Z), tip);
      const L = wayLength(ways[i]), v = 1.7, from = 0.35, to = PERIOD / 2 - 0.1;
      // Kurbel oben bei t = 0: danach sinkt die linke Seite, die rechte (Pumpe 1) steigt
      const k = i ? cycle(t - PERIOD / 2, PERIOD) : cycle(t, PERIOD); if (k > from && k < to + L / v) flow[i].set((k - from) * v, (k - to) * v); else flow[i].set(-1);
      const s = k < PERIOD / 2 ? Math.sin((k / PERIOD) * TAU) : 0; full[i].position.y = (i ? TOP2 : TOP1) - 0.1 + 0.075 * Math.sqrt(s);
    });
    const w = Math.cos(t * SPIN); shaft.position.y = MINE + 0.02 * w; box.position.y = BOX.level + 0.012 * Math.sin(t * SPIN - 0.8); tubWater.position.y = TUB.level + 0.025 * Math.sin(t * SPIN - 1);
  };
  step(0); anims.push(step);
}

export function buildPumpwerk(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  water(g, anims); pumps(g, kit, anims);
  return g;
}
