// Pulvermagazin (Epoche 6, s_magazine): niedriges Lagerhaus mit dicken Mauern und Strebepfeilern, vorn drei tiefe Bögen, dahinter gewölbte
// Kammern. Links liegen Papier, Bücher und Tinte, in der Mitte Pulverfässer unter der Kupferkuppel, rechts Schwefel und Salpeter. Der
// Füllstand ist die Ware selbst: leer sieht man nur Regale und Böden. Statt Fackeln brennen Laternen hinter Glas. Auf dem Platz pendelt eine
// Balkenwaage, zwei Banner wehen. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { FillStage } from '../../data/map';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { antikModel, buildAntikYard, paving, type Antik, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { tub } from './baustoff';
import { DetailModel, keepOnly } from './detail';
import { book, bookRow, ream } from './druck';
import { hash01, type BauKit } from './kit';
import { stocked } from './lager';
import { kerbs, type Hof } from './landgut';
import { OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, type Box } from './mittelalter';
import { boxTree, dome, domeLantern, facade, GOLD, hipRoof, lantern, renaissance, rustica, starCornice, stringCourse, tone, type Bay, type Ren } from './renaissance';
import { hofOf } from './stahl';
import { barrel, frame, pick, sack, shade, soft, TAU, v3 } from './teile';
import { dressYard, yard } from './urzeit';
import { clothLine } from './weben';

const { lerp } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 4.85, rim = (a: number) => 4.55 + 0.1 * Math.sin(a * 3 + 0.9) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 21001) - 0.5) * 0.3;
const BOX: Box = { x0: -3.5, x1: 3.5, z0: -2.35, z1: 0.55 }, EAVE = 3.55, WALL = 0.5, BAYS = [-2.2, 0, 2.2], ARCH = { w: 1.62, h: 2.55 };
/** Kammern: halbe Breite, Ansatz des Gewölbes, Rückwand, Boden. */
const CELL = { w: 0.98, spring: 1.72, z0: -1.95, z1: BOX.z1 - WALL, y: 0.09 };
/** Regalböden links, Lagerbalken in der Mitte, Podest rechts. */
const SHELVES = [0.12, 0.74, 1.3, 1.82], RACK = [0.14, 0.68, 1.22, 1.76], STAGE = [[-0.62, 0.12], [-1.18, 0.52], [-1.66, 0.92]];
const PORTAL = { w: 1.36, z: 0.24, top: 3.62 }, SCALE = v3(1.55, 0, 2.6), ARM = 0.72, BEAM = 1.72;
const SULFUR = 0xffcc42, SALT = 0xf7f3e6;

// ── Haus ────────────────────────────────────────────
function buildHouse(S: Ren) {
  const { b, m, r } = S, arches: Bay[] = BAYS.map((x) => ({ x, y: 0, ...ARCH, kind: 'open', T: WALL })), slit = (x: number): Bay => ({ x, y: 1.5, w: 0.34, h: 0.62, kind: 'grille' });
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, BOX, f, 0, (w) => {
    const bays = f === 'front' ? arches : f === 'back' ? BAYS.map(slit) : [slit(0)];
    facade(S, w, EAVE, bays, 2101 + w, { mat: 'stone', tint: 0xf0d8a8 }); rustica(S, w, 0, EAVE - 0.72, bays, 21012 + w, 0.075); starCornice(S, w, EAVE - 0.68, 21014, { corner: f === 'left' || f === 'right' ? 0.316 : 0.32, stars: 0.6 });
    // Strebepfeiler mit schrägen Abdeckungen an Seiten und Rückwand
    if (f !== 'front') for (const x of f === 'back' ? [-3.1, -1.1, 1.1, 3.1] : [-1.05, 1.05]) { b.slab(m.stone, x - 0.24, x + 0.24, 0, 1.55, 0, 0.46, pick(QUOIN, 21016 + x * 3 + w), { bev: 0.03, tile: 1.3 }); b.slab(m.stone, x - 0.29, x + 0.29, 0, 0.3, 0, 0.53, pick(QUOIN, 21018 + x * 3 + w), { bev: 0.03 }); b.beam(m.stone, v3(x, 1.5, 0.27), v3(x, 2.12, 0.06), 0.52, 0.34, pick(QUOIN, 21019 + x * 5), { up: v3(0, 0.3, 1), bevel: 0.06 }); }
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(S, sx < 0 ? BOX.x0 : BOX.x1, sz < 0 ? BOX.z0 : BOX.z1, sx, sz, 0, EAVE - 0.7, 21020 + sx * 3 + sz, 0.6);
  hipRoof(S, BOX, EAVE + 0.06, 1.15, 21030, 0.34);
  // Kammern mit Tonnengewölbe
  const { w: W, spring, z0, z1, y } = CELL, warm = tone(0xf0deb8), n = b.far ? 4 : 12;
  for (const X of BAYS) b.within(frame(v3(X, 0, 0)), () => {
    b.quad(m.stone, v3(-W, y - 0.03, z1), v3(W, y - 0.03, z1), v3(W, y - 0.03, z0), v3(-W, y - 0.03, z0), tone(0xd8c6a0), 1.2, [X, 0], [1, 0.8]);
    b.quad(m.plaster, v3(-W, 0, z0), v3(W, 0, z0), v3(W, spring + W, z0), v3(-W, spring + W, z0), warm, 2.4, [0, 0], [0.92, 0.78]);
    b.quad(m.plaster, v3(-W, 0, z1), v3(-W, 0, z0), v3(-W, spring, z0), v3(-W, spring, z1), warm, 2.4, [0, 0], [0.95, 0.85]); b.quad(m.plaster, v3(W, 0, z0), v3(W, 0, z1), v3(W, spring, z1), v3(W, spring, z0), warm, 2.4, [0, 0], [0.95, 0.85]);
    for (let i = 0; i < n; i++) { const P = (k: number, z: number) => { const a = Math.PI * (k / n); return v3(-Math.cos(a) * W, spring + Math.sin(a) * W, z); }; b.quad(m.plaster, P(i, z1), P(i, z0), P(i + 1, z0), P(i + 1, z1), warm, 2.4, [i * 0.1, 0], [0.86, 0.86]); }
    // Innenseite der Vorderwand neben dem Bogen
    for (const s of [-1, 1]) { const q = [v3(s * ARCH.w / 2, 0, z1 - 0.004), v3(s * W, 0, z1 - 0.004), v3(s * W, spring, z1 - 0.004), v3(s * ARCH.w / 2, spring, z1 - 0.004)]; b.quad(m.plaster, ...(s < 0 ? q : [q[1], q[0], q[3], q[2]]) as [typeof q[0], typeof q[0], typeof q[0], typeof q[0]], warm, 2.4, [0, 0], [0.8, 0.8]); }
  });
  // Portal in der Mitte: Pfeiler, Giebel mit Sternen, darüber Tambour und Kuppel
  const Z = BOX.z1, H = PORTAL.top, pw = PORTAL.w;
  for (const s of [-1, 1]) { b.slab(m.stone, s * (pw - 0.2) - 0.14, s * (pw - 0.2) + 0.14, 0, H - 0.32, Z - 0.02, Z + 0.2, tone(0xf6e8c8), { bev: 0.02 }); b.slab(m.stone, s * (pw - 0.2) - 0.2, s * (pw - 0.2) + 0.2, 0, 0.42, Z - 0.02, Z + 0.27, pick(QUOIN, 21040 + s), { bev: 0.025 }); b.slab(m.stone, s * (pw - 0.2) - 0.19, s * (pw - 0.2) + 0.19, H - 0.36, H - 0.2, Z - 0.02, Z + 0.26, tone(0xfaeac8), { bev: 0.02, under: true }); }
  b.slab(m.stone, -pw, pw, H - 0.2, H + 0.16, Z - 0.3, Z + 0.22, tone(0xf4e4c0), { bev: 0.02, under: true }); b.slab(m.stone, -pw - 0.12, pw + 0.12, H + 0.16, H + 0.28, Z - 0.4, Z + 0.42, tone(0xfaeac8), { bev: 0.025, under: true });
  { const y0 = H + 0.28, rise = 0.72, e = pw + 0.1, f = Z + 0.24; b.tri(m.stone, v3(-e, y0, f), v3(e, y0, f), v3(0, y0 + rise, f), tone(0x4a7ecb)); for (const s of [-1, 1]) { b.beam(m.stone, v3(s * (e + 0.06), y0 + 0.02, Z - 0.05), v3(0, y0 + rise + 0.06, Z - 0.05), 0.92, 0.13, tone(0xfaeac8), { up: v3(s * rise, e, 0), bevel: 0.08 }); }
    b.within(frame(v3(0, y0 + 0.28, f + 0.02)), () => flameBomb(S, 0.15)); }
  const q: Box = { x0: -0.98, x1: 0.98, z0: -1.88, z1: 0.08 }, ty = EAVE + 0.45; for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, ty, (w) => { facade(S, w, 1.28, f === 'front' ? [] : [{ x: 0, y: 0.62, w: 0.5, h: 0.42, kind: 'grille' }], 2150, { mat: 'stone', tint: 0xf4e2ba }); stringCourse(S, w, 1.2, 21050, 0.13, 0.15); });
  b.slab(m.stone, q.x0, q.x1, ty + 1.26, ty + 1.34, q.z0, q.z1, tone(0xf0dcb0), { bev: 0 }); b.within(frame(v3(0, ty + 1.42, (q.z0 + q.z1) / 2)), () => { dome(S, 0.92, 0.82, 8, 21055); b.within(frame(v3(0, 0.81, 0)), () => domeLantern(S, 0.17, 0.32, 21058)); });
  // Laternen an den Pfeilern zwischen den Bögen
  for (const x of [-3.24, 3.24]) b.within(frame(v3(x, 2.15, Z + 0.09)), () => lantern(b, r));
}
/** Vergoldete Kugel mit Flamme, das Zeichen des Hauses. */
function flameBomb({ b, r }: Ren, R0: number) {
  const c = tone(GOLD); b.blob(r.brass, v3(0, 0, 0), R0, R0, R0 * 0.55, c, 1, 1, 0, 14, 9); b.block(r.brass, 0, R0 * 1.02, 0, R0 * 0.55, R0 * 0.3, R0 * 0.4, c, 'y', 0.15);
  for (const [x, h, a] of [[0, 1.5, 0], [-0.42, 1.0, 0.45], [0.42, 1.0, -0.45]]) b.within(frame(v3(x * R0 * 0.6, R0 * 1.15, 0), 0, 0, a), () => b.blob(r.brass, v3(0, h * R0 * 0.42, 0), R0 * 0.2, h * R0 * 0.55, R0 * 0.14, c, 2, 1, 0, 9, 7));
}
/** Leere Regale, Lagerbalken und Stufen. */
function buildRacks(S: Ren) {
  const { b, m } = S, W = CELL.w - 0.05, board = (x0: number, x1: number, y: number, za: number, zb: number, s: number) => { const n = b.far ? 1 : 3; for (let i = 0; i < n; i++) b.slab(m.wood, x0, x1, y - 0.045, y, lerp(za, zb, i / n) + 0.004, lerp(za, zb, (i + 1) / n) - 0.004, shade(i % 2 ? OAK_LIGHT : OAK, s + i, 0.09), { bev: 0.006, under: true }); };
  // links: Regal für Papier, Bücher, Tinte
  b.within(frame(v3(BAYS[0], 0, 0)), () => { SHELVES.forEach((y, i) => { const w = i === 3 ? W - 0.08 : W; board(-w, w, y, -1.32, -0.7, 21060 + i * 5); }); for (const x of [-W + 0.02, 0, W - 0.02]) for (const z of [-1.28, -0.74]) b.block(m.wood, x, 1.0, z, 0.07, 2.0, 0.07, shade(OAK_DARK, 21080 + x + z), 'y', 0.1); });
  // Mitte: Balken mit Mulden für liegende Fässer
  b.within(frame(v3(BAYS[1], 0, 0)), () => { for (const [i, y] of RACK.entries()) for (const z of [-1.2, -0.72]) b.block(m.wood, 0, y - 0.05, z, W * 2 - (i === 3 ? 0.18 : 0), 0.09, 0.1, shade(OAK, 21090 + i * 2 + z), 'x', 0.1); for (const x of [-W + 0.02, W - 0.02]) for (const z of [-1.2, -0.72]) b.block(m.wood, x, 0.95, z, 0.08, 1.9, 0.09, shade(OAK_DARK, 21095 + x + z), 'y', 0.1); });
  // rechts: drei Stufen
  b.within(frame(v3(BAYS[2], 0, 0)), () => { for (const [i, [z, y]] of STAGE.entries()) { b.slab(m.stone, -CELL.w + 0.01, CELL.w - 0.01, 0, y - 0.045, z - 0.29, z + 0.27, pick(QUOIN, 21100 + i), { bev: 0.015, tile: 1.4 }); board(-CELL.w + 0.02, CELL.w - 0.02, y, z - 0.28, z + 0.27, 21104 + i * 5); } });
}
/** Standsäule der Waage. */
function buildScale(S: Ren) {
  const { b, m, r } = S;
  b.within(frame(SCALE), () => { b.slab(m.stone, -0.3, 0.3, 0, 0.16, -0.3, 0.3, pick(QUOIN, 21120), { bev: 0.03 }); b.lathe(r.brass, [[0.12, 0.16], [0.13, 0.22], [0.05, 0.3], [0.042, 1.1], [0.06, 1.14], [0.042, 1.18], [0.036, BEAM + 0.02], [0.001, BEAM + 0.03]], b.far ? 8 : 16, () => tone(GOLD)); b.block(r.brass, 0, BEAM + 0.08, 0, 0.05, 0.22, 0.09, tone(GOLD), 'y', 0.1); b.blob(r.brass, v3(0, BEAM + 0.24, 0), 0.055, 0.055, 0.055, tone(GOLD), 1, 1, 0, 12, 7); });
  // Gewichte und Schreibtisch mit Lagerbuch
  b.within(frame(v3(-1.5, 0, 2.75), 0.35), () => { b.slab(m.wood, -0.45, 0.45, 0.76, 0.81, -0.26, 0.26, shade(OAK_LIGHT, 21124), { bev: 0.012, under: true }); for (const x of [-0.38, 0.38]) for (const z of [-0.2, 0.2]) b.block(m.wood, x, 0.38, z, 0.07, 0.76, 0.07, shade(OAK_DARK, 21126 + x + z), 'y', 0.1); b.within(frame(v3(-0.12, 0.81, 0)), () => { for (const s of [-1, 1]) b.slab(m.plaster, s * 0.13 - 0.125, s * 0.13 + 0.125, 0, 0.03, -0.16, 0.16, tone(0xfff4d8), { bev: 0.012 }); }); b.lathe(m.iron, [[0.05, 0.81], [0.055, 0.86], [0.03, 0.9], [0.035, 0.92], [0.001, 0.915]], 10, () => tone(0x34406a)); b.within(frame(v3(0.3, 0.81, -0.08), 0.3), () => { book(S, 0.17, 0.24, 0.05, 21130); }); });
}
/** Waagebalken mit Zunge; Ursprung = Drehpunkt. */
const beamPart = ({ b, r }: Ren) => { const c = tone(GOLD); for (const s of [-1, 1]) { b.beam(r.brass, v3(0, 0, 0.02), v3(s * ARM, 0, 0.02), 0.035, 0.085, c, { h1: 0.04, bevel: 0.15 }); b.blob(r.brass, v3(s * ARM, 0, 0.02), 0.035, 0.035, 0.035, c, 1, 1, 0, 9, 6); } b.beam(r.brass, v3(0, 0, 0.03), v3(0, 0.26, 0.03), 0.03, 0.02, c, { w1: 0.006, bevel: 0 }); };
/** Schale an drei Ketten; Ursprung = Ende des Balkens. `keg` = Fässchen, sonst Gewichte. */
const pan = ({ b, m, r }: Ren, keg: boolean) => {
  const c = tone(GOLD), n = b.far ? 10 : 22; for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; b.beam(r.brass, v3(0, -0.03, 0.02), v3(Math.sin(a) * 0.24, -0.92, Math.cos(a) * 0.24 + 0.02), 0.012, 0.012, c, { bevel: 0 }); }
  b.lathe(r.brass, [[0.001, -0.97], [0.18, -0.96], [0.27, -0.91], [0.255, -0.91], [0.17, -0.945], [0.001, -0.95]], n, () => c);
  if (keg) barrel(b, m.parts, v3(0, -0.948, 0.02), 0.4, 21140); else for (const [x, z, s] of [[-0.08, 0.03, 1], [0.09, -0.02, 0.8], [0.02, 0.13, 0.6]]) b.within(frame(v3(x, 0, z + 0.02)), () => b.lathe(m.iron, [[0.07 * s, -0.948], [0.075 * s, -0.94 + 0.1 * s], [0.025 * s, -0.94 + 0.12 * s], [0.035 * s, -0.94 + 0.17 * s], [0.001, -0.94 + 0.18 * s]], 10, () => shade(0x8a9299, 21142 + x * 50 + z)));
};
/** Waage pendelt langsam aus und bekommt immer wieder einen kleinen Stoß. */
const tilt = (t: number) => { const c = ((t % 14) + 14) % 14; return 0.03 + 0.11 * Math.sin(c * 1.7952) * (0.25 + 0.75 * Math.exp(-c * 0.28)) * Math.min(1, (14 - c) / 2 + 0.25); };

const spec = (kit: BauKit): AntikYard => {
  const S = (t: Hof['t'], a: Hof['a']) => { hofOf(kit, t, a); return renaissance(kit, a); };
  return {
    key: 'pulvermagazin', distance: 56, fires: [],
    moving: [
      { name: 'waagebalken', at: v3(SCALE.x, BEAM, SCALE.z + 0.05), build: (t, a) => beamPart(S(t, a)), move: (o, t) => { o.rotation.z = tilt(t); } },
      ...([-1, 1] as const).map((s) => ({ name: `schale${s}`, at: v3(SCALE.x + s * ARM, BEAM, SCALE.z + 0.05), build: (t: Hof['t'], a: Hof['a']) => pan(S(t, a), s < 0), move: (o: THREE.Object3D, t: number) => { const e = tilt(t); o.position.set(s * ARM * (Math.cos(e) - 1), s * ARM * Math.sin(e), 0); o.rotation.z = -0.25 * (tilt(t) - tilt(t - 0.25)); } })),
    ],
    fill: (t, a) => {
      a.b.lean = true;
      const h = hofOf(kit, t, a), p = renaissance(kit, a), { b } = h.M;
      yard(t, R, rim, () => 0.93, 0.95);
      buildHouse(p); buildRacks(p); buildScale(p);
      for (const x of BAYS) paving(b, a.m, x - ARCH.w / 2 + 0.01, x + ARCH.w / 2 - 0.01, CELL.z1, BOX.z1 + 0.02, 0.5, CELL.y, 21150 + x * 9);
      paving(b, a.m, BOX.x0 + 0.05, BOX.x1 - 0.05, BOX.z1 + 0.1, 1.95, 0.58, 0.07, 21160); paving(b, a.m, -2.3, 2.45, 1.95, 3.35, 0.58, 0.07, 21170);
      kerbs(h, BOX.x0, BOX.x1, BOX.z1 + 0.1, 1.95, 0.11, 21171, 'lr'); kerbs(h, -2.35, 2.5, 1.95, 3.4, 0.11, 21172, 'lrf'); kerbs(h, BOX.x0, -2.4, 1.9, 1.99, 0.11, 21173, 'f'); kerbs(h, 2.55, BOX.x1, 1.9, 1.99, 0.11, 21174, 'f');
      for (const s of [-1, 1]) boxTree(b, p.r, s * 3.22, 1.5, 0.07, 21180 + s);
      dressYard(t, R, rim, 46, 82, (x, z) => Math.hypot(x, z) < R - 0.35 && !(Math.abs(x) < 3.75 && z < 2.25 && z > -0.2) && !(Math.abs(x) < 4.15 && z < 0.6 && z > -2.95) && !(Math.abs(x) < 2.75 && z > 1.5 && z < 3.7));
    },
  };
};

// ── Ware ────────────────────────────────────────────
type Lot = (S: Ren) => void;
/** Ware je Kammer von unten nach oben, je Kammer füllt sich gleichmäßig. */
const LOTS: Lot[][] = (() => {
  const at = (x: number, y: number, z: number, fn: Lot): Lot => (S) => S.b.within(frame(v3(x, y, z)), () => fn(S)), left: Lot[] = [], mid: Lot[] = [], right: Lot[] = [], xs = [-0.68, -0.24, 0.24, 0.68];
  // Papier: verschnürte Riese unten, Bücher auf den mittleren Böden, Tintenkrüge oben
  const paper = (s: number, n: number): Lot => (S) => { for (let k = 0; k < n; k++) S.b.within(frame(v3((hash01(s + k) - 0.5) * 0.02, k * 0.155, 0), (hash01(s + k + 9) - 0.5) * 0.06), () => ream(S, 0.36, 0.46, 0.145, s + k * 40, true)); };
  const ink = (s: number): Lot => ({ b, m }) => { for (const [x, z] of [[-0.11, 0.12], [0.1, 0.13], [0, -0.06]]) b.within(frame(v3(x, 0, z)), () => { b.lathe(m.iron, [[0.06, 0], [0.09, 0.05], [0.092, 0.15], [0.045, 0.21], [0.05, 0.24], [0.001, 0.245]], b.far ? 7 : 14, () => shade(0x3a5a9e, s, 0.12)); b.lathe(m.wood, [[0.035, 0.24], [0.03, 0.28], [0.001, 0.28]], 8, () => shade(OAK_LIGHT, s + x + z)); }); };
  const z0 = -1.0;
  xs.forEach((x, i) => left.push(at(x, SHELVES[0], z0, paper(21200 + i * 9, 3)))); for (let i = 0; i < 4; i++) left.push(at(xs[i], SHELVES[1], z0, i % 2 ? paper(21240 + i * 9, 2) : (S) => bookRow(S, -0.2, 0.2, 0, 0.16, 21250 + i * 11, 0.34)));
  for (let i = 0; i < 4; i++) left.push(at(xs[i], SHELVES[2], z0, i % 2 ? (S) => bookRow(S, -0.2, 0.2, 0, 0.16, 21280 + i * 11, 0.32) : ink(21290 + i))); for (const x of [-0.5, 0, 0.5]) left.push(at(x, SHELVES[3], z0, x ? ink(21300 + x * 4) : paper(21310, 2)));
  // Pulverfässer liegen in vier Lagen, Boden nach vorn
  RACK.forEach((y, j) => { const row = j === 3 ? [-0.48, 0, 0.48] : [-0.7, -0.235, 0.235, 0.7]; for (const x of row) mid.push(({ b, m }) => b.within(frame(v3(x, y + 0.215, -1.29), 0, Math.PI / 2), () => barrel(b, m.parts, v3(0, 0, 0), 0.65, 21320 + j * 5 + x * 3))); });
  // Schwefelbrote links, weißer Salpeter in Kübeln und Säcken rechts
  const cakes = (s: number): Lot => ({ b, m }) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) b.block(m.stone, ((i % 2) - 0.5) * 0.3 + (j % 2) * 0.02, 0.07 + j * 0.135, (Math.floor(i / 2) - 0.5) * 0.22, 0.28, 0.13, 0.2, shade(SULFUR, s + i + j * 5, 0.09), 'x', 0.14); }, salt = (s: number): Lot => (S) => { tub(S, 0.23, 0.36, s); S.b.blob(S.m.stone, v3(0, 0.31, 0), 0.2, 0.15, 0.2, tone(SALT), s, 1, 0.12, 12, 7); };
  for (const [i, [z, y]] of STAGE.entries()) { right.push(at(-0.64, y, z, cakes(21360 + i * 20)), at(0.68, y, z, salt(21400 + i)), at(0.2, y, z, i === 1 ? (S) => sack(S.b, S.m.parts, v3(0, 0, 0), 0.62, 21410) : salt(21412 + i))); if (i < 2) right.push(at(-0.24 + 0.02 * i, y, z, (S) => S.b.block(S.m.stone, 0.02, 0.07, 0.02, 0.2, 0.13, 0.28, shade(SULFUR, 21420 + i, 0.09), 'z', 0.14))); }
  for (const [i, [z, y]] of STAGE.entries()) right.push(at(-0.64, y + 0.41, z, cakes(21430 + i * 20)));
  return [left, mid, right];
})();
function stockModel(kit: BauKit, far: boolean, fill: FillStage, day?: DaylightState): THREE.Group {
  return antikModel(kit, far, { key: `pulvermagazin-ware-${fill}`, distance: 56, fill: (_t, a: Antik) => { a.b.lean = true; const S = renaissance(kit, a); BAYS.forEach((x, k) => a.b.within(frame(v3(x, 0, 0)), () => { for (const lot of LOTS[k].slice(0, stocked(LOTS[k].length, fill / 100))) lot(S); })); } }, day);
}
export const pulvermagazinModel = (kit: BauKit, far = false, fill: FillStage = 100): THREE.Group => new THREE.Group().add(antikModel(kit, far, spec(kit)), stockModel(kit, far, fill));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const PULVERMAGAZIN_WORK: WorkSpot[] = [
  { at: [SCALE.x, 3.3], face: Math.PI, job: 'wiegt jedes Fass auf der Balkenwaage', path: [[0.5, 4.5], [0.5, 3.4], [SCALE.x, 3.3]] },
  { at: [0, 1.1], face: Math.PI, job: 'stapelt Pulverfässer in der mittleren Kammer', path: [[0.5, 4.5], [0.45, 3.4], [0, 2.7], [0, 1.1]] },
];

/** Pulvermagazin fürs Spiel; `fill` = Füllstand des Lagers (leer, 25, 50, 75, 100 %). */
export function buildPulvermagazin(kit: BauKit, daylight: DaylightState, anims: Anim[], _tier?: number, _age?: number, fill: FillStage = 100): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit)), key = 'pulvermagazin-ware-', stock = new DetailModel(kit, key + fill, (far) => stockModel(kit, far, fill, daylight), 56);
  keepOnly(kit, key, key + fill); live(stock); g.add(stock);
  clothLine(g, kit, anims, [-1.1, 1.1].map((x, i) => ({ at: v3(x, 2.72, BOX.z1 + 0.36), ry: 0, w: 0.42, h: 1.25, color: 0x3a6cc0, trim: 0xf2c14e, seed: 21500 + i, wind: 0.6 })));
  return g;
}
