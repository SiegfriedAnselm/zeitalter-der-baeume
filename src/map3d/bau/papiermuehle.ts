// Papiermühle (Epoche 6, s_papermill): Haus aus Quadern und Backstein, oben ein offener Trockenboden mit Bögen. Das Wasser schießt aus dem
// Kasten unter das Rad, das Rad dreht die Nockenwelle, die Nocken heben vier Stampfer: Aus den Lumpen, die aus der Luke in den Trog rutschen,
// wird Papierbrei, der in die Bütte läuft. Die Schöpfform am Schwenkarm (mit Gegengewicht, wie sie für große Bogen üblich war) taucht ein,
// tropft ab, schwenkt zum Filzstapel und legt den Bogen ab; die Klemmleiste zieht ihn auf den Trockenboden, dort wandert er trocknend über
// die Leine ins Papierlager. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, drainChannel, drainWater, paving, pool, sink, spout, toRim, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { chute, crate, tub } from './baustoff';
import { book, hanging, luke, lukeLeaf, lukeRoom, paddleWheel, paperSheet, PULP, PAPER_WET, ream, shelf, table } from './druck';
import { spot } from './erz';
import { cord, IRON, IRON_DARK, piece, stretch, swarm } from './esse';
import { cycle, foamMaterial, mixMaterial, poolMaterial, ribbon, sheet, stream, streamMaterial, track, waterMaterial, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { channelBed, kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { BEAM, chamber, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, RUBBLE_TILE, wall, type Box } from './mittelalter';
import { facade, hipRoof, renaissance, rustica, stringCourse, tone, type Bay, type Ren } from './renaissance';
import { hofOf } from './stahl';
import { frame, pick, range, shade, soft, TAU, v3, type V } from './teile';
import { basket, dressYard, yard } from './urzeit';
import { drops } from './wasserbau';
import { clothLine } from './weben';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 5.5, rim = (a: number) => 5.2 + 0.1 * Math.sin(a * 3 + 0.7) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 12001) - 0.5) * 0.3;
const HOUSE: Box = { x0: -4.1, x1: 1.7, z0: -4.0, z1: -1.6 }, HCX = (HOUSE.x0 + HOUSE.x1) / 2, LOFT = 2.8, EAVE = 4.46, RISE = 1.3, WALL = 0.3;
const ARCH = [-3.3, -1.9, -0.5], AW = 0.9, AH = 1.3, ROOM = 0.2;
/** Rad und Welle. */
const AX = { y: 1.55, z: -0.85 }, WX = 2.95, WR = 1.3, WW = 0.62;
/** Stampfer: Drehpunkt, Lage der Köpfe. */
const XS = [0.32, 0.66, 1.0, 1.34], PIVOT = v3(0, 1.55, 1.35), HEAD = 1.05, TIP = 1.95, CAM = 0.6;
const BEAT = 1.5, SPIN = TAU / 3 / BEAT, LET = (58 / 180) * Math.PI;
const TROUGH = { x0: -0.55, x1: 1.6, z0: -0.02, z1: 0.62, floor: 0.6, top: 1.12 }, TX = (TROUGH.x0 + TROUGH.x1) / 2, TZ = (TROUGH.z0 + TROUGH.z1) / 2;
const HATCH = v3(-0.3, 2.0, HOUSE.z1), HW = 0.56, HH = 0.66, SLIP = [v3(HATCH.x, 2.0, HOUSE.z1 + 0.05), v3(HATCH.x, 1.18, TROUGH.z0 + 0.1)];
/** Bütte, Schwenkarm, Filztisch. */
const POST = v3(-2.3, 1.02, 0.95), ARM = 1.05, VAT = v3(POST.x + 0.95, 0, POST.z), VR = 0.64, VH = 0.62, BATH = 0.55, FELT = v3(POST.x - 1.03, 0.8, POST.z);
const SW = 0.66, SL = 0.46;
/** Klemmleiste: von der Hinterkante des Filztischs hinauf zur Trockenleine. */
const LOW = v3(FELT.x, FELT.y + 0.03, FELT.z - SL / 2), LINE = v3(FELT.x, 3.93, -2.02), PITCH = 0.8, HUNG = 6;
/** Wasserkasten, Schussrinne, Graben. */
const TANK: Box = { x0: 2.15, x1: 3.75, z0: -4.0, z1: -2.6 }, TH = 1.45, LEVEL = 1.63, SPRING = v3(2.95, 0, -3.72);
const SHOOT = [v3(WX, LEVEL, -2.95), v3(WX, LEVEL - 0.03, -2.66), v3(WX, 1.44, -2.46), v3(WX, 0.95, -2.14), v3(WX, 0.6, -1.84), v3(WX, 0.45, -1.5), v3(WX, 0.42, -0.85), v3(WX, 0.4, 0.3), v3(WX, 0.36, 0.56), v3(WX, 0.17, 0.82), v3(WX, 0.14, 1.0)];
const RACE = [v3(WX, 0.14, 0.98), v3(WX, 0.125, 2.2), v3(WX - 0.12, 0.11, 3.5)];
const FRESH = [v3(2.18, 1.5, -2.82), v3(1.95, 1.4, -2.56), v3(1.95, 1.27, 0.2), v3(TROUGH.x1 - 0.06, 1.2, 0.3)];
const SPILL = [v3(TROUGH.x0 - 0.02, 0.7, 0.34), v3(-0.86, 0.665, 0.66)];

// ── Ablauf ──────────────────────────────────────────
const T = 48, TS = 16;
function lift(i: number, t: number): number {
  const p = cycle(t + (i * BEAT) / 4, BEAT), f = p * SPIN, up = Math.atan2(CAM * Math.sin(LET), PIVOT.z - AX.z - CAM * Math.cos(LET));
  if (f < LET) return Math.atan2(CAM * Math.sin(f), PIVOT.z - AX.z - CAM * Math.cos(f));
  const s = p - LET / SPIN, fall = 0.3;
  return s < fall ? up * (1 - (s / fall) ** 2) : 0.02 * Math.max(0, Math.sin(((s - fall) / 0.12) * Math.PI)) * (s < fall + 0.12 ? 1 : 0);
}
const level = (c: number) => track(c, [[2, 0], [8, 1], [35, 1], [42.5, 0]]);
/** Laden der Lumpenluke: geht auf, bevor die Lumpen kommen, und danach wieder zu. */
const hatch = (t: number) => track(cycle(t, T), [[0.2, 0], [1.5, 1], [5.6, 1], [7, 0]]);
const valve = (t: number) => track(cycle(t, T), [[34.2, 0], [35, 1], [42.6, 1], [43.4, 0]]);
/** Schwenkarm: Drehung (0 = über der Bütte), Neigung, Wenden der Form. */
const yaw = (c: number) => Math.PI * track(c, [[5.0, 0], [7.2, 1], [10.4, 1], [12.6, 0]]);
const DIP = -Math.asin((POST.y - 0.49) / ARM), PRESS = -Math.asin((POST.y - FELT.y - 0.045) / ARM), HIGH = 0.24;
const pitch = (c: number) => track(c, [[0.2, HIGH], [1.8, DIP], [3.1, DIP], [4.7, HIGH], [8.0, HIGH], [8.9, PRESS], [9.3, PRESS], [10.2, HIGH]]);
const flip = (c: number) => Math.PI * track(c, [[7.0, 0], [8.0, 1], [10.0, 1], [11.0, 0]]);
/** Klemmleiste: 0 = unten am Filztisch, 1 = oben an der Leine. */
const hoist = (c: number) => track(c, [[1.2, 1], [6.6, 0], [10.6, 0], [14.6, 1]]);
const shift = (c: number) => track(c, [[14.8, 0], [15.9, 1]]);

// ── Haus ────────────────────────────────────────────
function buildHouse(h: Hof, S: Ren) {
  const { b, m } = S, q = HOUSE, low = LOFT - 0.16, L = (x: number) => x - HCX;
  onFace(b, q, 'front', 0, (w) => {
    const hole = luke(L(HATCH.x), HATCH.y, HW, HH, 0.2), bays: Bay[] = [{ x: L(-1.9), y: 0, w: 0.86, h: 1.85, kind: 'leaf' }, { x: L(-3.3), y: 0.95, w: 0.72, h: 0.98, kind: 'cross', top: 'flat' }, hole, { x: L(1.0), y: 0.95, w: 0.66, h: 0.98, kind: 'cross', top: 'flat' }];
    facade(S, w, low, bays, 1201, { mat: 'stone', tint: 0xe2caa0 }); rustica(S, w, 0.3, low - 0.02, bays, 12010, 0.05); b.slab(m.stone, -w / 2 - 0.04, w / 2 + 0.04, 0, 0.3, -0.02, 0.09, tone(0xe0c898), { bev: b.far ? 0 : 0.02 });
    lukeRoom(S, hole, 1.1, 12020, () => rags(h, 1.1));
    stringCourse(S, w, low, 12030, 0.13, 0.16);
  });
  onFace(b, q, 'front', LOFT, (w) => {
    facade(S, w, EAVE - LOFT, [...ARCH.map((x): Bay => ({ x: L(x), y: 0.08, w: AW, h: AH, kind: 'open', T: WALL })), { x: L(0.72), y: 0.34, w: 0.6, h: 0.86, kind: 'cross' }], 1204);
    stringCourse(S, w + 0.2, EAVE - LOFT - 0.16, 12040, 0.16, 0.16);
    for (const x of ARCH) { b.slab(m.stone, L(x) - AW / 2 - 0.08, L(x) + AW / 2 + 0.08, 0.0, 0.08, -WALL - 0.01, 0.1, tone(0xf0d8a8), { bev: b.far ? 0 : 0.012, under: true }); if (!b.far) { b.block(m.wood, L(x), 0.34, -0.12, AW, 0.05, 0.06, shade(OAK_LIGHT, x * 7), 'x', 0.15); for (const k of [-0.27, -0.09, 0.09, 0.27]) b.block(m.wood, L(x) + k, 0.2, -0.12, 0.04, 0.26, 0.04, shade(OAK, x * 5 + k), 'y', 0.1); } }
  });
  for (const f of ['back', 'left', 'right'] as const) {
    onFace(b, q, f, 0, (w) => { const bays: Bay[] = (f === 'back' ? [-1.7, 0, 1.7] : [0]).map((x) => ({ x, y: 0.95, w: 0.66, h: 0.9, kind: 'cross', top: 'flat' })); facade(S, w, low, bays, 1207 + w, { mat: 'stone', tint: 0xe2caa0 }); rustica(S, w, 0.3, low - 0.02, bays, 12050 + w, 0.05); b.slab(m.stone, -w / 2 - 0.04, w / 2 + 0.04, 0, 0.3, -0.02, 0.09, tone(0xe0c898), { bev: b.far ? 0 : 0.02 }); stringCourse(S, w, low, 12060, 0.13, 0.16); });
    onFace(b, q, f, LOFT, (w) => { facade(S, w, EAVE - LOFT, (f === 'back' ? [-1.7, 0, 1.7] : [0]).map((x): Bay => ({ x, y: 0.3, w: 0.7, h: 0.9, kind: 'cross' })), 1212 + w); stringCourse(S, w + 0.2, EAVE - LOFT - 0.16, 12070, 0.16, 0.16); });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (sx > 0 || sz < 0) quoins(S, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, LOFT + 0.01, EAVE - 0.17, 12080 + sx * 3 + sz);
  hipRoof(S, q, EAVE, RISE, 12100, 0.32);
  // Trockenboden: heller Raum, rechts hinter der Leine das Papierlager
  const zf = q.z1 - WALL, zb = q.z0 + 0.15, y0 = LOFT + 0.07;
  chamber(S, q.x0 + 0.12, q.x1 - 0.12, y0, EAVE - 0.07, zf, zf - zb, 12110, { tint: 0xb98258 });
  const zp = LINE.z - 0.34; for (const s of [-1, 1]) { const e = [v3(ROOM + s * 0.05, y0, zp), v3(ROOM + s * 0.05, y0, zb), v3(ROOM + s * 0.05, EAVE - 0.03, zb), v3(ROOM + s * 0.05, EAVE - 0.03, zp)]; b.quad(m.plaster, ...(s > 0 ? e : [e[1], e[0], e[3], e[2]]) as [V, V, V, V], tone(0xb98258), 2.4, [0, 0], [0.86, 0.72]); }
  b.block(m.wood, ROOM, (y0 + EAVE) / 2, zp + 0.03, 0.13, EAVE - y0, 0.07, shade(OAK, 12112), 'y', 0.05);
  if (b.far) return;
  for (const [i, y] of [y0 + 0.35, y0 + 0.75, y0 + 1.12].entries()) { shelf(S, ROOM + 0.08, q.x1 - 0.14, y, zb + 0.44, 0.42, 12115 + i); for (let k = 0; k < 3; k++) b.within(frame(v3(0.52 + k * 0.42, y, zb + 0.22)), () => ream(S, 0.34, 0.32, 0.16 + 0.1 * hash01(i * 3 + k), 12120 + i * 9 + k, true)); }
  for (const x of [-3.5, -2.6]) b.within(frame(v3(x, y0, zb + 0.3)), () => ream(S, 0.7, 0.5, 0.2, 12150 + x));
}
/** Lumpenkammer hinter der Luke: Körbe und Haufen bunter Lumpen. */
const RAGS = [0x5f86b8, 0xc9614a, 0xf0e2c0, 0xd8a24a, 0x7a9a5a];
function rags(h: Hof, d: number) {
  const { M } = h, { b, m } = M;
  for (let k = 0; k < 34; k++) { const q = hash01(12200 + k), r = 0.07 + 0.05 * hash01(k + 3), z = -0.42 - q * (d - 0.55), x = (hash01(k * 7 + 1) - 0.5) * 0.74; b.blob(m.plant, v3(x, 0.04 + (0.34 * q + 0.06) * hash01(k * 5), z), r, r * 0.55, r * 1.1, shade(RAGS[k % 5], k, 0.1), k, 0.8, 0.28, 7, 4); }
}

// ── Wasser und Triebwerk ────────────────────────────
function buildWater(h: Hof) {
  const { M, a } = h, { b, m } = M, q = TANK, E = 0.2, white = new THREE.Color(0xffffff), rubble = { bev: 0, tile: RUBBLE_TILE }, dark = new THREE.Color(IRON_DARK), side = 0.42;
  for (const f of ['back', 'left', 'right', 'front'] as const) onFace(b, q, f, 0, (w) => wall(M, w, TH, [], 12300 + w));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, TH, 12302 + sx * 3 + sz);
  b.quad(m.stone, v3(q.x0, TH, q.z1), v3(q.x1, TH, q.z1), v3(q.x1, TH, q.z0), v3(q.x0, TH, q.z0), new THREE.Color(0x7d9088));
  for (const [i, [x0, x1, z0, z1]] of [[q.x0 + E, WX - side, q.z1 - E, q.z1], [WX + side, q.x1 - E, q.z1 - E, q.z1], [q.x0, q.x1, q.z0, q.z0 + E], [q.x0, q.x0 + E, q.z0 + E, q.z1], [q.x1 - E, q.x1, q.z0 + E, q.z1]].entries()) { b.slab(m.stone, x0, x1, TH, TH + 0.26, z0, z1, pick(QUOIN, 12306 + i), { bev: 0 }); b.slab(m.stone, x0 - 0.03, x1 + 0.03, TH + 0.26, TH + 0.34, z0 - 0.03, z1 + 0.03, pick(QUOIN, 12311 + i), { bev: 0.02, under: true }); }
  // Quellstein mit Giebel und Rohr
  b.slab(m.stone, SPRING.x - 0.3, SPRING.x + 0.3, TH + 0.2, TH + 1.05, SPRING.z - 0.26, SPRING.z, pick(QUOIN, 12318), { bev: 0.03 }); b.slab(m.stone, SPRING.x - 0.37, SPRING.x + 0.37, TH + 1.05, TH + 1.15, SPRING.z - 0.28, SPRING.z + 0.06, pick(QUOIN, 12319), { bev: 0.025, under: true });
  b.beam(m.iron, v3(SPRING.x, TH + 0.72, SPRING.z - 0.04), v3(SPRING.x, TH + 0.7, SPRING.z + 0.16), 0.11, 0.09, dark, { bevel: 0.28 });
  // Schütz: Rahmen mit hochgezogenem Brett und Winde
  for (const s of [-1, 1]) b.block(m.wood, WX + s * 0.44, TH + 0.62, q.z1 + 0.02, 0.1, 1.24, 0.14, shade(BEAM, 12322 + s), 'y', 0.1);
  b.block(m.wood, WX, TH + 1.27, q.z1 + 0.02, 1.1, 0.12, 0.16, shade(BEAM, 12325), 'x', 0.1); b.block(m.wood, WX, TH + 0.62, q.z1 + 0.02, 0.77, 0.42, 0.05, shade(OAK_LIGHT, 12326), 'x', 0); b.block(m.wood, WX, TH + 1.02, q.z1 + 0.02, 0.07, 0.44, 0.05, shade(OAK, 12327), 'y', 0.1); b.block(m.iron, WX, TH + 0.47, q.z1 + 0.048, 0.72, 0.05, 0.012, dark, 'x', 0);
  // Gerinne: gemauerte Wangen, geschwungener Boden aus Bohlen
  for (const s of [-1, 1]) { const x = WX + s * 0.5; b.slab(m.rubble, x - 0.09, x + 0.09, 0, 0.66, q.z1 - 0.02, 0.86, white, rubble); b.slab(m.stone, x - 0.12, x + 0.12, 0.66, 0.74, q.z1, 0.9, pick(QUOIN, 12330 + s), { bev: 0.02 }); b.beam(m.wood, v3(WX + s * 0.38, 1.62, q.z1 + 0.05), v3(WX + s * 0.38, 0.62, -1.78), 0.06, 0.42, shade(OAK, 12333 + s), { up: v3(0, 1, 0), bevel: 0.05 }); }
  for (let i = 1; i + 1 < SHOOT.length; i++) b.beam(m.wood, SHOOT[i].clone().add(v3(0, -0.07, 0)), SHOOT[i + 1].clone().add(v3(0, -0.07, 0)), 0.84, 0.06, shade(OAK_DARK, 12336 + i, 0.09), { up: v3(0, 1, 0.01), bevel: 0, ends: false });
  channelBed(h, RACE.map((p) => p.clone().setY(p.y - 0.05)), 0.5, 12340); drainChannel(b, a.m, RACE.map((p, i) => (i ? p : p.clone().setZ(0.92))), 0.48, 12341, true);
  // Lager der Welle
  for (const x of [WX - 0.5, WX + 0.5]) { b.slab(m.stone, x - 0.11, x + 0.11, 0.7, AX.y - 0.1, AX.z - 0.2, AX.z + 0.2, pick(QUOIN, x * 3), { bev: 0.03 }); b.block(m.iron, x, AX.y - 0.02, AX.z, 0.16, 0.28, 0.32, dark, 'y', 0.15); }
  b.slab(m.stone, -0.06, 0.14, 0, AX.y - 0.1, AX.z - 0.2, AX.z + 0.2, pick(QUOIN, 12345), { bev: 0.03 }); b.block(m.iron, 0.04, AX.y - 0.02, AX.z, 0.16, 0.28, 0.32, dark, 'y', 0.15);
  // Rinne mit frischem Wasser zum Trog
  for (let i = 0; i < 3; i++) chute(M, FRESH[i].clone().add(v3(0, -0.02 - i * 0.012, 0)), FRESH[i + 1].clone().add(v3(0, -0.02 - i * 0.012, 0)), 0.15, 12350 + i * 3, 0.1);
  for (const z of [-2.2, 0.12]) { const y = lerp(FRESH[1].y, FRESH[2].y, (z - FRESH[1].z) / (FRESH[2].z - FRESH[1].z)) - 0.07; b.block(m.wood, FRESH[1].x, y / 2, z, 0.1, y, 0.1, shade(OAK_DARK, 12360 + z), 'y', 0.12); b.block(m.stone, FRESH[1].x, 0.04, z, 0.24, 0.16, 0.24, pick(QUOIN, 12362 + z), 'y', 0.1); }
}
/** Trog, Bock der Stampfer. */
function buildStamps(h: Hof) {
  const { M } = h, { b, m } = M, q = TROUGH, dark = new THREE.Color(IRON_DARK);
  b.within(frame(v3(TX, 0, TZ)), () => { crate(M, q.x1 - q.x0, q.z1 - q.z0, q.floor - 0.05, q.top - q.floor + 0.05, 12400, true); if (!b.far) for (const x of [-0.7, 0.1, 0.8]) for (const s of [-1, 1]) b.block(m.iron, x, (q.floor + q.top) / 2, s * ((q.z1 - q.z0) / 2 + 0.028), 0.06, q.top - q.floor + 0.08, 0.014, dark, 'y', 0); });
  for (const [i, x] of [0.06, 1.62].entries()) {
    b.block(m.stone, x, 0.08, PIVOT.z, 0.32, 0.24, 0.36, pick(QUOIN, 12410 + i), 'y', 0.1); b.block(m.wood, x, 1.24, PIVOT.z, 0.17, 2.1, 0.2, shade(BEAM, 12412 + i), 'y', 0.12); b.block(m.iron, x, PIVOT.y, PIVOT.z, 0.2, 0.2, 0.24, dark, 'y', 0.15);
    b.beam(m.wood, v3(x, 0.95, PIVOT.z + 0.05), v3(x, 0.05, PIVOT.z + 0.5), 0.1, 0.11, shade(OAK, 12414 + i), { bevel: 0.1 });
  }
  b.block(m.wood, 0.84, PIVOT.y, PIVOT.z, 1.62, 0.11, 0.11, shade(OAK_DARK, 12417), 'x', 0.25); b.block(m.wood, 0.84, 2.27, PIVOT.z, 1.95, 0.18, 0.24, shade(BEAM, 12418), 'x', 0.1);
  // Auslauf und Schieber-Führung
  chute(M, SPILL[0].clone().add(v3(0.03, -0.02, 0)), SPILL[1].clone().add(v3(0, -0.02, 0)), 0.17, 12420, 0.11); for (const s of [-1, 1]) b.block(m.wood, q.x0 - 0.045, 0.98, SPILL[0].z + s * 0.12, 0.05, 0.6, 0.05, shade(OAK_DARK, 12422 + s), 'y', 0);
}
const shaft = (h: Hof) => {
  const { b, m } = h.M, x0 = -0.14, x1 = WX + 0.68, dark = new THREE.Color(IRON_DARK);
  b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => {
    b.lathe(m.wood, [[0.001, x0], [0.12, x0], [0.12, x1], [0.001, x1]], b.far ? 24 : 14, (q) => shade(OAK, 12500 + Math.floor(q * 2), 0.09));
    if (!b.far) for (const y of [0.18, 1.55, 2.25]) b.lathe(m.iron, [[0.12, y - 0.04], [0.133, y - 0.03], [0.133, y + 0.03], [0.12, y + 0.04]], 14, () => dark);
    for (const X of XS) b.lathe(m.wood, [[0.11, X - 0.13], [0.2, X - 0.11], [0.2, X + 0.11], [0.11, X + 0.13]], b.far ? 18 : 16, (q) => shade(OAK_DARK, 12510 + Math.floor(q * 3), 0.09));
  });
  for (const [i, X] of XS.entries()) for (let k = 0; k < 3; k++) { const f = (k / 3) * TAU + (i * TAU) / 12, p = (r: number) => v3(X, Math.sin(f) * r, Math.cos(f) * r); b.beam(m.wood, p(0.15), p(CAM - 0.02), 0.15, 0.11, shade(OAK_LIGHT, 12520 + k + i * 3), { up: v3(1, 0, 0), h1: 0.075, bevel: 0.12 }); b.beam(m.iron, p(CAM - 0.1), p(CAM), 0.16, 0.09, new THREE.Color(IRON), { up: v3(1, 0, 0), h1: 0.065, bevel: 0.1 }); }
  b.within(frame(v3(WX, 0, 0)), () => paddleWheel(h.M, WR, WW, 16, 12530));
};
/** Stampfer in Ruhelage, Ursprung = Drehpunkt; der Hebel läuft nach −Z. */
const stamp = (h: Hof, i: number) => {
  const { b, m } = h.M, bottom = TROUGH.floor + 0.05 - PIVOT.y;
  b.beam(m.wood, v3(0, 0.07, 0.16), v3(0, 0.07, -TIP), 0.13, 0.14, shade(OAK, 12540 + i), { bevel: 0.12 }); b.beam(m.iron, v3(0, 0.004, -TIP + 0.4), v3(0, 0.004, -TIP), 0.135, 0.016, new THREE.Color(IRON), { bevel: 0 });
  b.block(m.wood, 0, (bottom + 0.26) / 2 + 0.04, -HEAD, 0.2, 0.26 - bottom - 0.08, 0.2, shade(0xb98a58, 12544 + i), 'y', 0.1); b.block(m.wood, 0, bottom + 0.15, -HEAD, 0.27, 0.22, 0.32, shade(OAK_LIGHT, 12548 + i), 'y', 0.08); b.block(m.iron, 0, bottom + 0.03, -HEAD, 0.28, 0.06, 0.33, new THREE.Color(IRON_DARK), 'y', 0);
  if (!b.far) b.block(m.wood, 0, 0.07, -HEAD - 0.13, 0.05, 0.05, 0.34, shade(OAK_DARK, 12550 + i), 'x', 0);
  b.block(m.iron, 0, 0.02, 0, 0.2, 0.2, 0.2, new THREE.Color(IRON_DARK), 'x', 0.2);
};

// ── Schöpfen ────────────────────────────────────────
function buildVat(h: Hof, S: Ren) {
  const { M, a } = h, { b, m } = M, dark = new THREE.Color(IRON_DARK);
  b.within(frame(VAT), () => tub(M, VR, VH, 12600, 0.12));
  // Pfosten des Schwenkarms
  b.block(m.stone, POST.x, 0.07, POST.z, 0.44, 0.22, 0.44, pick(QUOIN, 12605), 'y', 0.1); b.block(m.wood, POST.x, 0.5, POST.z, 0.18, 0.82, 0.18, shade(BEAM, 12606), 'y', 0.14); b.block(m.iron, POST.x, 0.9, POST.z, 0.21, 0.05, 0.21, dark, 'y', 0.15);
  // Filztisch
  b.within(frame(v3(FELT.x, 0, FELT.z)), () => {
    table(M, 0.86, 0.66, 0.5, 12610); const n = b.far ? 1 : 9; for (let i = 0; i < n; i++) { const H = FELT.y - 0.5, j = (hash01(i + 12615) - 0.5) * 0.02; b.slab(a.bronze.plaster, -0.4 + j, 0.4 + j, 0.5 + (i * H) / n, 0.5 + ((i + 1) * H) / n - 0.002, -0.27 + j, 0.27 + j, shade([0xc96a50, 0xe6cfa6, 0x7f97b4][i % 3], i, 0.06), { bev: 0.006 }); }
  });
  // Aufzug der Klemmleiste: Rollen unten am Tisch, oben im Bogen
  const lo = v3(LOW.x, LOW.y - 0.28, LOW.z + 0.02);
  for (const s of [-1, 1]) { b.block(m.wood, LOW.x + s * 0.46, lo.y / 2 + 0.06, lo.z, 0.08, lo.y + 0.12, 0.1, shade(OAK_DARK, 12620 + s), 'y', 0.12); b.block(m.wood, LOW.x + s * 0.46, LINE.y + 0.14, LINE.z + 0.02, 0.08, 0.3, 0.1, shade(OAK_DARK, 12622 + s), 'y', 0.12); }
  for (const p of [lo, LINE.clone().add(v3(0, 0.12, 0.02))]) b.within(frame(p, 0, 0, -Math.PI / 2), () => { b.lathe(m.wood, [[0.001, -0.5], [0.045, -0.5], [0.045, 0.5], [0.001, 0.5]], b.far ? 12 : 10, () => shade(OAK, 12625)); for (const s of [-1, 1]) if (!b.far) b.lathe(m.iron, [[0.045, s * 0.3 - 0.03], [0.07, s * 0.3 - 0.02], [0.055, s * 0.3], [0.07, s * 0.3 + 0.02], [0.045, s * 0.3 + 0.03]], 12, () => dark); });
  b.block(m.wood, LINE.x, LINE.y + 0.3, LINE.z + 0.02, 1.05, 0.08, 0.1, shade(OAK, 12628), 'x', 0.1);
  // Trockenleinen
  if (!b.far) for (const [z, y] of [[LINE.z, LINE.y + 0.012], [-2.62, 4.0], [-3.2, 4.0]]) b.tube(m.wood, [v3(HOUSE.x0 + 0.12, y, z), v3(z === LINE.z ? HOUSE.x1 - 0.14 : ROOM, y, z)], [0.012], new THREE.Color(0xd8b880), 5);
  // Bank mit fertigen Paketen
  b.within(frame(v3(0.75, 0, 3.35), -0.12), () => { table(M, 1.5, 0.62, 0.62, 12640); for (const [i, [x, z, H]] of [[-0.45, 0, 0.2], [0.05, 0.02, 0.13], [0.5, -0.02, 0.24]].entries()) b.within(frame(v3(x, 0.62, z), hash01(i) * 0.2 - 0.1), () => ream(M, 0.42, 0.34, H, 12645 + i * 9, true)); b.within(frame(v3(0.05, 0.752, 0.02), 0.5), () => book(S, 0.2, 0.28, 0.05, 12670)); });
}
/** Schwenkarm mit Gabel und Gegengewicht, Ursprung = Kopf des Pfostens, Arm nach +X. */
function armBody(b: Hof['M']['b'], m: Hof['M']['m']) {
  const dark = new THREE.Color(0x6a5a4c);
  b.beam(m.wood, v3(-0.56, 0, 0), v3(0.62, 0, 0), 0.09, 0.1, shade(OAK_LIGHT, 12650), { bevel: 0.12 }); b.block(m.wood, 0.61, 0, 0, 0.07, 0.08, 0.68, shade(OAK_DARK, 12651), 'z', 0.1);
  for (const s of [-1, 1]) { b.beam(m.wood, v3(0.6, 0, s * 0.31), v3(ARM + 0.05, 0, s * 0.31), 0.045, 0.06, shade(OAK, 12652 + s), { bevel: 0.1 }); b.block(m.iron, ARM, 0, s * 0.3, 0.05, 0.05, 0.09, dark, 'z', 0.2); }
  b.block(m.stone, -0.5, 0, 0, 0.2, 0.24, 0.24, pick(QUOIN, 12655), 'y', 0.12); b.block(m.iron, -0.5, 0, 0, 0.05, 0.26, 0.26, dark, 'y', 0); b.block(m.iron, 0, 0, 0, 0.14, 0.15, 0.14, dark, 'y', 0.2);
}
/** Schöpfform: Rahmen mit Sieb aus Messingdraht, Mitte im Ursprung, Oberseite +Y. */
function mould(b: Hof['M']['b'], m: Hof['M']['m'], brass: THREE.Material) {
  const W = 0.72, D = 0.52;
  for (const s of [-1, 1]) { b.block(m.wood, 0, 0, (s * D) / 2, W, 0.05, 0.035, shade(0xa86a3c, 12660 + s), 'x', 0.1); b.block(m.wood, (s * W) / 2, 0, 0, 0.035, 0.05, D, shade(0xa86a3c, 12662 + s), 'z', 0.1); }
  for (let i = 1; i < 8; i++) b.block(m.wood, -W / 2 + (i * W) / 8, -0.012, 0, 0.012, 0.018, D, shade(OAK, i), 'z', 0);
  for (let i = 1; i < 26; i++) b.block(brass, 0, 0.004, -D / 2 + (i * D) / 26, W, 0.005, 0.008, tone(0xe8c070), 'x', 0);
}

const spec = (kit: BauKit): AntikYard => ({
  key: 'papiermuehle', distance: 60,
  fires: [torchFlame(v3(2.05, 0, 1.75))],
  flags: [{ at: v3(HOUSE.x0 + 0.95, EAVE + RISE - 0.1, (HOUSE.z0 + HOUSE.z1) / 2), top: 1.15, len: 0.95, h: 0.42, dir: 1, color: 0x2f62b8 }],
  moving: [
    { name: 'welle', at: v3(0, AX.y, AX.z), build: (t, a) => shaft(hofOf(kit, t, a)), move: (o, t) => { o.rotation.x = -t * SPIN; } },
    ...XS.map((X, i) => ({ name: `stampfer${i}`, at: PIVOT.clone().setX(X), build: (t: Hof['t'], a: Hof['a']) => stamp(hofOf(kit, t, a), i), move: (o: THREE.Object3D, t: number) => { o.rotation.x = lift(i, t); } })),
    ...([-1, 1] as const).map((s) => ({ name: `laden${s}`, at: v3(HATCH.x + s * (HW / 2 + 0.01), HATCH.y + 0.01, HOUSE.z1 + 0.09), build: (t: Hof['t'], a: Hof['a']) => lukeLeaf(hofOf(kit, t, a).M, -s as 1 | -1, HW / 2, HH - 0.02, true, 12680 + s), move: (o: THREE.Object3D, t: number) => { o.rotation.y = s * 2.5 * hatch(t); } })),
    { name: 'schieber', at: v3(TROUGH.x0 - 0.045, 0.62, SPILL[0].z), build: (t, a) => { const { b, m } = hofOf(kit, t, a).M; b.block(m.wood, 0, 0.13, 0, 0.026, 0.26, 0.19, shade(0xc46a40, 12690), 'y', 0); b.block(m.wood, 0, 0.42, 0, 0.026, 0.34, 0.05, shade(OAK, 12691), 'y', 0); b.block(m.wood, 0, 0.6, 0, 0.04, 0.04, 0.18, shade(OAK_LIGHT, 12692), 'z', 0.2); }, move: (o, t) => { o.position.y = 0.2 * valve(t); } },
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a), S = renaissance(kit, a), { b } = a, { M } = h;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x7a6248), 0.4 * Math.max(spot(x, z, VAT.x, VAT.z, 1.3), spot(x, z, WX, 1.2, 1.2))); return 0.93; }, 0.95);
    buildHouse(h, S); buildWater(h); buildStamps(h); buildVat(h, S);
    paving(b, a.m, -4.05, 1.82, HOUSE.z1 + 0.05, 2.62, 0.62, 0.09, 12700); kerbs(h, -4.1, 1.88, HOUSE.z1 + 0.05, 2.66, 0.13, 12701, 'lrf');
    chute(M, SLIP[0], SLIP[1], 0.42, 12710, 0.16); if (!b.far) chute(M, v3(SLIP[0].x, 2.3, HOUSE.z1 - 0.75), v3(SLIP[0].x, 2.03, HOUSE.z1 + 0.02), 0.42, 12711, 0.1);
    b.within(frame(v3(-0.55, 0, -1.05)), () => basket(t, 0.24, 0.32, 12720, false));
    torchPost(h, v3(2.05, 0, 1.75), 12730);
    dressYard(t, R, rim, 46, 74, (x, z) => Math.hypot(x, z) < R - 0.45 && !(x > -4.35 && x < 2.1 && z < 2.9) && !(x > 1.8 && z < -2.2) && Math.abs(x - WX) > 0.72 && !(Math.abs(x - 0.75) < 1.0 && Math.abs(z - 3.35) < 0.6));
  },
});

export const papiermuehleModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const PAPIERMUEHLE_WORK: WorkSpot[] = [
  { at: [-1.3, 2.05], face: Math.PI, job: 'schöpft mit der Form das Papier aus der Bütte', path: [[-1.2, 5.0], [-1.3, 3.2], [-1.3, 2.05]] },
  { at: [-3.4, 1.85], face: Math.PI, job: 'legt die Bogen auf den Filz und hängt sie an die Leiste', path: [[-3.0, 4.2], [-3.4, 2.8], [-3.4, 1.85]] },
  { at: [0.82, 2.2], face: Math.PI, job: 'rührt die Lumpen im Stampftrog', path: [[-0.6, 5.0], [-0.55, 2.4], [0.82, 2.2]] },
];

function water(g: THREE.Group, anims: Anim[]) {
  const run = waterMaterial(anims, 1.3), fall = waterMaterial(anims, 2.6), q = TANK, i = 0.19;
  g.add(ribbon(spout(v3(SPRING.x, TH + 0.72, SPRING.z + 0.17), v3(0, 0, 1), 0.26, 0.54, 8), 0.1, fall));
  const S = v3(SPRING.x, LEVEL, SPRING.z + 0.43), top = sheet([[q.x0 + i - S.x, q.z0 + i - S.z], [q.x1 - i - S.x, q.z0 + i - S.z], [q.x1 - i - S.x, q.z1 - i - S.z], [WX + 0.41 - S.x, q.z1 - i - S.z], [WX + 0.41 - S.x, q.z1 - 0.06 - S.z], [WX - 0.41 - S.x, q.z1 - 0.06 - S.z], [WX - 0.41 - S.x, q.z1 - i - S.z], [q.x0 + i - S.x, q.z1 - i - S.z]], poolMaterial(anims)); top.position.copy(S); g.add(top);
  const curve = new THREE.CatmullRomCurve3(SHOOT.slice(1)).getPoints(40);
  g.add(ribbon(curve, 0.74, fall)); g.add(drainWater(toRim(RACE, 0.48).map((p) => p.clone().setY(p.y + 0.005)), 0.5, run), sink(RACE[2], 0.48, run));
  const foam = ribbon([v3(WX, 0.455, -1.5), v3(WX, 0.44, -0.5), v3(WX, 0.425, 0.4)], 0.7, foamMaterial(anims, 2.4, 1.9, 0.7, 0.95)); foam.renderOrder = 2; foam.castShadow = false; g.add(foam);
  // Tropfen fallen vorn von den Schaufeln, die aus dem Wasser kommen
  drops(g, anims, 30, 0.02, 0.7, (k, _s, s) => { const e = lerp(1.7, 2.9, hash01(k * 3 + 1)), v = SPIN * WR, p = v3(WX + (hash01(k + 7) - 0.5) * WW, AX.y + Math.cos(e) * WR, AX.z + Math.sin(e) * WR).add(v3(0, Math.sin(e) * v * 0.7 * s, -Math.cos(e) * v * 0.7 * s)); p.y -= 4.9 * s * s; return p.y > 0.42 ? p : null; });
  g.add(stream(FRESH.slice(0, 3).map((p) => p.clone().setY(p.y + 0.012)), 0.1, run, 0.05));
}

/** Lumpen, Brei, Schöpfform, Bogen. */
function work(g: THREE.Group, kit: BauKit, anims: Anim[]) {
  const q = TROUGH;
  // Trog: Lumpen werden zu Brei, jeder Schlag wirft eine kleine Welle
  const mash = mixMaterial(0x7f9cc0, 0xd89a80, PULP, 0.02), NX = 34, NZ = 7, pos = new Float32Array((NX + 1) * (NZ + 1) * 3), uv: number[] = [], index: number[] = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { uv.push(((i / NX) - 0.5) * 2.1, (j / NZ - 0.5) * 0.6); if (i < NX && j < NZ) { const k = j * (NX + 1) + i; index.push(k, k + NX + 1, k + 1, k + 1, k + NX + 1, k + NX + 2); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(index);
  const pan = new THREE.Mesh(geo, mash.mat); pan.frustumCulled = false; pan.receiveShadow = true; pan.userData.live = true; g.add(pan);
  const up = (p: V, y = 0.02) => p.clone().add(v3(0, y, 0));
  const fresh = streamMaterial(anims, 0x7a9ea4, 1.6), pf = [up(FRESH[1]), up(FRESH[2], 0.0), up(FRESH[2], -0.02).add(v3(-0.06, 0, 0.04)), up(FRESH[3], 0), up(FRESH[3], -0.03).add(v3(-0.09, 0, 0)), up(FRESH[3], -0.52).add(v3(-0.14, 0, 0))];
  const pulp = streamMaterial(anims, PULP, 1.0, { streak: 0xfffaf0, amount: 0.6 }), pp = [up(SPILL[0]).add(v3(0.08, 0, 0)), up(SPILL[1]), up(SPILL[1], 0).add(v3(-0.06, 0, 0.03)), up(SPILL[1], -0.16).add(v3(-0.1, 0, 0.05))];
  g.add(stream(pf, 0.1, fresh.mat, 0.055), stream(pp, 0.13, pulp.mat, 0.08));
  const vat = mixMaterial(PULP, 0xf7f0de, PULP, 0.12), bath = pool(VR - 0.05, 0, v3(0, 0, 0), vat.mat, 0.25); g.add(bath);
  // Lumpen rutschen aus der Luke
  const heaps = RAGS.map((c, k) => swarm(g, 5, (b) => b.blob(kitWood(kit), v3(0, 0, 0), 0.115, 0.03, 0.085, new THREE.Color(c), k, 0.8, 0.35, 8, 5)));
  const way = [v3(HATCH.x, 2.32, HOUSE.z1 - 0.6), v3(HATCH.x, 2.05, HOUSE.z1), v3(SLIP[1].x, SLIP[1].y + 0.05, SLIP[1].z), v3(SLIP[1].x, 0.86, SLIP[1].z + 0.18)], len = way.map((_, i) => wayLength(way.slice(0, i + 1)));
  // Schwenkarm
  const S = armParts(g, kit);
  const wet = paperSheet(g, SW, SL), row = range(0, HUNG - 1, HUNG - 1).map(() => paperSheet(g, SW, SL)), X = v3(1, 0, 0), Z = v3(0, 0, 1);
  const bar = barPiece(g, kit), pegs = swarm(g, (HUNG + 2) * 2, (b) => b.block(kitWood(kit), 0, -0.01, 0, 0.022, 0.09, 0.03, shade(OAK, 5), 'y', 0.1));
  const ropeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), a0 = v3(LOW.x, LOW.y - 0.28, LOW.z + 0.02), a1 = LINE.clone().add(v3(0, 0.12, 0.02)), dir = a1.clone().sub(a0).normalize(), nrm = v3(0, dir.z, -dir.y).normalize();
  for (const s of [-1, 1]) for (const e of [-1, 1]) { const r = cord(g, ropeMat, 0.011, 0xd8b880), off = v3(s * 0.3, 0, 0).addScaledVector(nrm, e * 0.058); stretch(r, a0.clone().add(off), a1.clone().add(off)); }
  const edge = v3(FELT.x, FELT.y + 0.012, FELT.z - 0.27);
  const step = (t: number) => {
    const c = cycle(t, T), l = level(c), k = track(c, [[7, 0], [33, 1]]);
    pan.visible = l > 0.02; mash.set(k, 0);
    if (pan.visible) {
      const hit = XS.map((_, i) => { const p = cycle(t + (i * BEAT) / 4, BEAT) - LET / SPIN - 0.3; return p > 0 && p < 0.7 ? Math.exp(-p * 5) * Math.sin(p * 16) : 0; });
      for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
        const o = (j * (NX + 1) + i) * 3, x = lerp(q.x0 + 0.025, q.x1 - 0.025, i / NX), z = lerp(q.z0 + 0.025, q.z1 - 0.025, j / NZ), wave = XS.reduce((w, X0, n) => w + hit[n] * Math.exp(-((x - X0) ** 2) * 14), 0), lump = (soft(x * 7 + 30, z * 7 + 30, 12750) - 0.5) * lerp(0.12, 0.025, k);
        pos[o] = x; pos[o + 1] = q.floor + 0.02 + 0.36 * l + (wave * 0.05 + lump) * l; pos[o + 2] = z;
      }
      geo.getAttribute('position').needsUpdate = true; geo.computeVertexNormals();
    }
    const flow = (s: typeof fresh, from: number, to: number, v: number, L: number) => (c < from || c > to + L / v ? s.set(-1) : s.set((c - from) * v, (c - to) * v));
    flow(fresh, 1.6, 7.6, 1.6, wayLength(pf)); flow(pulp, 34.6, 42.4, 1.0, wayLength(pp));
    heaps.forEach((h, n) => { for (let i = 0; i < 5; i++) { const s = n * 5 + i, d = clamp((c - 1.5 - (((s * 7) % 25) / 25) * 2.8) / 1.5, 0, 1); if (c < 0.1 || d >= 1) { h.hide(i); continue; } const m = d ** 1.5 * len[3], j = Math.max(1, len.findIndex((e) => e >= m - 1e-6)), p = way[j - 1].clone().lerp(way[j], (m - len[j - 1]) / (len[j] - len[j - 1])); p.x += (hash01(s) - 0.5) * 0.26; p.y += 0.02 + 0.05 * hash01(s + 9); h.put(i, p, new THREE.Euler(d * 4 + s, s, d * 3), 0.8 + 0.5 * hash01(s + 4)); } h.done(); });
    bath.position.set(VAT.x, BATH - track(c, [[0, 0.02], [34.8, 0.07], [42.6, 0.0], [48, 0.02]]), VAT.z); vat.set(0.35 + 0.3 * Math.sin(t * 0.7), t * 0.4);
    // Schwenkarm, Form, nasser Bogen auf dem Sieb
    const w = cycle(t, TS), y = yaw(w), p = pitch(w), f = flip(w), shake = w > 2 && w < 3.2 ? Math.sin(w * 16) * 0.012 : 0;
    S.turn.rotation.y = -y; S.tilt.rotation.z = p; S.form.rotation.z = -p + f + (w < 1.8 ? 0.22 * Math.sin(clamp(w / 1.8, 0, 1) * Math.PI) : 0); S.form.position.set(ARM + shake, 0, 0);
    S.web.visible = w > 2.9 && w < 9.25; (S.web.material as THREE.MeshStandardMaterial).roughness = lerp(0.25, 0.7, smoothstep(w, 3, 9));
    // Bogen auf dem Filz, an der Leiste, auf der Leine
    const lift = hoist(w), P = LOW.clone().lerp(LINE, lift); bar.position.copy(P);
    wet.mesh.visible = w >= 9.2; if (wet.mesh.visible) {
      const d = P.distanceTo(edge), free = smoothstep(d, SL, SL * 2.6), dn = v3(0, -1, 0), slant = edge.clone().sub(P).normalize(), go = slant.lerp(dn, free).normalize(), hang = hanging(P, Z, t, 1, free * 0.8), sx = shift(w) * PITCH;
      wet.lay((s) => { const o = d < SL && s > d ? v3(P.x, edge.y, edge.z + (s - d)) : free > 0.98 ? hang(s) : P.clone().addScaledVector(go, s).lerp(hang(s), free); o.x += sx; return o; }, X); wet.look(lerp(1, 0.86, smoothstep(w, 9, 16)));
      if (lift < 0.001) wet.lay((s) => v3(P.x, edge.y, LOW.z + s), X);
    }
    const sx = shift(w);
    row.forEach((o, n) => { const k = n + 1 + sx, x = LINE.x + k * PITCH; o.mesh.visible = x < 1.25; if (!o.mesh.visible) return; o.lay(hanging(v3(x, LINE.y, LINE.z), Z, t, n * 1.7 - Math.floor(t / TS) * 1.7, 0.8), X); o.look(clamp(0.86 - (k - 1) * 0.2, 0, 1)); });
    for (let n = 0; n < HUNG + 2; n++) for (const [e, s] of [-0.26, 0.26].entries()) { const x = LINE.x + (n - 1 + sx) * PITCH + s; if (x < HOUSE.x0 + 0.16 || x > 1.4) pegs.hide(n * 2 + e); else pegs.put(n * 2 + e, v3(x, LINE.y + 0.02, LINE.z)); } pegs.done();
  };
  step(0); anims.push(step);
  // Wasser tropft durch das Sieb zurück in die Bütte
  drops(g, anims, 26, 0.011, 0.55, (i, start, s) => { const w = cycle(start, TS); if (w < 3.3 || w > 5.6) return null; const y = -yaw(w), p = pitch(w), r = ARM * Math.cos(p) + (hash01(i) - 0.5) * 0.6, e = (hash01(i + 9) - 0.5) * 0.44, o = v3(POST.x + Math.cos(y) * r + Math.sin(y) * e, POST.y + Math.sin(p) * ARM - 0.03 - 4.9 * s * s, POST.z - Math.sin(y) * r + Math.cos(y) * e); return o.y > (Math.hypot(o.x - VAT.x, o.z - VAT.z) < VR ? BATH : 0.06) ? o : null; });
  clothLine(g, kit, anims, [-2.62, -3.2].flatMap((z, r) => [-3.55, -2.75, -1.95, -1.15, -0.35].map((x, k) => ({ at: v3(x + r * 0.2, 4.0, z), ry: 0, w: SW, h: SL, color: 0xfff0cc, seed: 12800 + r * 20 + k, wind: 0.5 }))));
}
const woods = new WeakMap<BauKit, THREE.Material>();
/** Schlichtes Material für kleine bewegte Holz- und Stoffteile. */
function kitWood(kit: BauKit): THREE.Material { let m = woods.get(kit); if (!m) woods.set(kit, (m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.7 }))); return m; }
const barPiece = (g: THREE.Object3D, kit: BauKit) => piece(g, (b) => {
  const w = kitWood(kit); b.block(w, 0, 0.01, 0, SW + 0.1, 0.04, 0.035, shade(OAK, 3), 'x', 0.15); for (const s of [-1, 1]) b.block(w, s * 0.3, 0, 0, 0.04, 0.09, 0.05, shade(OAK_DARK, 4), 'y', 0.1);
});
/** Schwenkarm: `turn` dreht um den Pfosten, `tilt` hebt und senkt, `form` wendet die Schöpfform; `web` = nasser Bogen auf dem Sieb. */
function armParts(g: THREE.Object3D, kit: BauKit) {
  const turn = new THREE.Group(), tilt = new THREE.Group(), form = new THREE.Group(), wood = kitWood(kit), mats = { wood, iron: wood, stone: wood } as unknown as Hof['M']['m'];
  turn.position.copy(POST); turn.rotation.order = 'YXZ'; g.add(turn); turn.add(tilt); tilt.add(form);
  piece(tilt, (b) => armBody(b, mats)); piece(form, (b) => mould(b, mats, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.6 })));
  const web = new THREE.Mesh(new THREE.PlaneGeometry(SW, SL).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: PAPER_WET, roughness: 0.3, side: THREE.DoubleSide })); web.position.y = 0.014; web.receiveShadow = true; web.userData.live = true; form.add(web);
  return { turn, tilt, form, web };
}

export function buildPapiermuehle(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  water(g, anims); work(g, kit, anims);
  return g;
}
