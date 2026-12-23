// Druckerei (Epoche 6, s_printer): Haus mit Seitenflügel und Treppenturm unter Kupferkuppel, davor die Presse nach Gutenberg.
// Ablauf in Schleife: Aus der Luke im Turm rutscht ein Bogen auf den Pressdeckel, die Druckerballen färben den Satz ein, der Deckel klappt
// zu, der Karren fährt unter den Tiegel, der Bengel zieht die Spindel fest, der Karren kommt zurück, und auf dem Deckel steht die Seite.
// Die Leiste hebt sie an die Leine, dort trocknet sie und wandert in die Buchbinderei im Seitenflügel. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, paving, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { chute } from './baustoff';
import { book, bookRow, hanging, luke, lukeLeaf, lukeRoom, paperSheet, ream, shelf, table } from './druck';
import { cord, IRON, IRON_DARK, piece, stretch, swarm } from './esse';
import { cycle, track, wayLength } from './fliessen';
import type { BauKit } from './kit';
import { kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { BEAM, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, treeShield, type Box } from './mittelalter';
import { BLUE, boxTree, dome, domeLantern, facade, GOLD, hipRoof, renaissance, rustica, star, starCornice, stringCourse, tone, turned, type Bay, type Ren } from './renaissance';
import { hofOf } from './stahl';
import { frame, pick, range, shade, soft, v3, type V } from './teile';
import { dressYard, yard } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 5, rim = (a: number) => 4.75 + 0.1 * Math.sin(a * 3 + 2.1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 13001) - 0.5) * 0.3;
const MAIN: Box = { x0: -4.36, x1: 3.9, z0: -3.7, z1: -0.95 }, MCX = (MAIN.x0 + MAIN.x1) / 2, FLOOR = 2.5, EAVE = 4.85;
const WING: Box = { x0: -4.5, x1: -2.4, z0: -1.4, z1: 1.0 }, WCZ = (WING.z0 + WING.z1) / 2, WFLOOR = 2.1, WEAVE = 3.5;
const TOWER: Box = { x0: 2.5, x1: 4.5, z0: -1.1, z1: 0.95 }, TCZ = (TOWER.z0 + TOWER.z1) / 2, TTOP = 4.55;
/** Presse: Mitte der Spindel, Ruhelage des Karrens, Achse in Z. */
const PX = -1.2, CX = -0.1, Z = 0.1, HINGE = v3(CX + 0.3, 0.97, Z), OPEN = (150 / 180) * Math.PI;
const SW = 0.36, SL = 0.46, R0 = 0.04;
const PIVOT = v3(-0.28, 1.25, -0.55), ARM = Math.hypot(CX - PIVOT.x, Z - PIVOT.z), ON = Math.atan2(Z - PIVOT.z, CX - PIVOT.x);
/** Luke im Turm, Rutsche, Trockenleine. */
const HATCH = { y: 2.0, w: 0.52, h: 0.56 }, onDeck = (r: number) => v3(HINGE.x + 0.866 * r, HINGE.y + 0.5 * r + 0.012, Z);
const SLIDE = [v3(3.4, 2.4, Z), v3(2.5, 2.035, Z), v3(0.74, 1.3, Z), onDeck(R0 + SL), onDeck(R0)];
const LY = 2.96, LX = onDeck(R0 + SL).x, PITCH = 0.55, TURN = -3.25, HUNG = 9;

// ── Ablauf ──────────────────────────────────────────
const T = 16;
const hatch = (t: number) => track(cycle(t, T), [[0, 0], [0.8, 1], [2.5, 1], [3.4, 0]]);
const cart = (t: number) => -(CX - PX) * track(cycle(t, T), [[5.2, 0], [6.6, 1], [8.9, 1], [10.2, 0]]);
const deck = (t: number) => OPEN * (1 - track(cycle(t, T), [[4.0, 0], [5.2, 1], [10.3, 1], [11.4, 0]]));
const pull = (t: number) => track(cycle(t, T), [[6.8, 0], [7.6, 1], [8.1, 1], [8.8, 0]]);
const swing = (t: number) => { const c = cycle(t, T); return ON * track(c, [[0.4, 0], [1.1, 1], [3.1, 1], [3.9, 0]]) + (c > 1.1 && c < 3.1 ? 0.13 * Math.sin((c - 1.1) * Math.PI) : 0); };
const dab = (t: number) => { const c = cycle(t, T), up = 0.24, hop = (a: number, e: number, n: number) => up * Math.abs(Math.cos(((c - a) / (e - a)) * Math.PI * n)); return c < 0.4 ? track(c, [[0, 0], [0.4, up]]) : c < 1.1 ? up : c < 3.1 ? hop(1.1, 3.1, 4) : c < 3.9 ? up : track(c, [[3.9, up], [4.5, 0], [6, 0], [6.4, 0.1], [6.8, 0], [7.2, 0.1], [7.6, 0]]); };
const hoist = (c: number) => track(c, [[10.9, 1], [12.0, 0], [12.3, 0], [14.0, 1]]);
const turn = (c: number) => (Math.PI / 2) * track(c, [[14.0, 0], [14.8, 1], [15.95, 1], [16, 1]]);
const shift = (c: number) => track(c, [[14.9, 0], [15.9, 1]]);

// ── Haus ────────────────────────────────────────────
const cross = (x: number, y: number, w: number, h: number, top?: 'flat' | 'tri' | 'seg'): Bay => ({ x, y, w, h, kind: 'cross', top });
function plinth({ b, m }: Ren, w: number) { b.slab(m.stone, -w / 2 - 0.04, w / 2 + 0.04, 0, 0.28, -0.02, 0.09, tone(0xe0c898), { bev: b.far ? 0 : 0.02 }); }
function buildHouse(S: Ren) {
  const { b, m } = S, L = (x: number) => x - MCX, GROUND = 0xe2caa0;
  // Hauptbau
  for (const f of ['front', 'back', 'left', 'right'] as const) {
    const sides = f === 'left' || f === 'right', low: Bay[] = f === 'front' ? [{ x: L(-1.78), y: 0, w: 0.82, h: 1.85, kind: 'leaf' }, cross(L(-0.35), 0.85, 0.7, 1.0, 'flat'), cross(L(1.35), 0.85, 0.7, 1.0, 'flat')] : f === 'back' ? [-2.9, -1, 1, 2.9].map((x) => cross(x, 0.85, 0.7, 1.0, 'flat')) : [cross(0, 0.85, 0.7, 1.0, 'flat')];
    const high: Bay[] = f === 'front' ? [-1.55, -0.1, 1.35].map((x) => cross(L(x), 0.42, 0.7, 1.02)) : f === 'back' ? [-2.9, -1, 1, 2.9].map((x) => cross(x, 0.42, 0.7, 1.02)) : [cross(0, 0.42, 0.7, 1.02)];
    onFace(b, MAIN, f, 0, (w) => { facade(S, w, FLOOR, low, 1301 + w, { mat: 'stone', tint: GROUND }); rustica(S, w, 0.28, FLOOR - 0.02, low, 13010 + w, 0.05); plinth(S, w); stringCourse(S, w, FLOOR - 0.02, 13020, 0.13, 0.16); });
    onFace(b, MAIN, f, FLOOR + 0.14, (w) => { facade(S, w, EAVE - FLOOR - 0.14, high, 1306 + w); starCornice(S, w, EAVE - FLOOR - 0.14 - 0.55, 13030 + (sides ? 7 : 0), { corner: 0.3, stars: 0.5 }); });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(S, sx < 0 ? MAIN.x0 : MAIN.x1, sz < 0 ? MAIN.z0 : MAIN.z1, sx, sz, FLOOR + 0.16, EAVE - 0.57, 13040 + sx * 3 + sz);
  hipRoof(S, MAIN, EAVE + 0.15, 1.35, 13050, 0.36);
  onFace(b, MAIN, 'front', FLOOR + 0.14, () => b.within(frame(v3(L(0.62), 0.95, 0.06)), () => treeShield(S, 0.34, BLUE, 13055)));
  // Seitenflügel mit Buchbinderei: Die Leine läuft durch die offene Bogenluke hinein
  const door: Bay = { ...luke(-(Z - WCZ), 0.17, 0.84, 1.12, 0.22) };
  for (const f of ['front', 'left', 'right'] as const) {
    const low = f === 'right' ? [] : [cross(0, 0.75, 0.7, 0.95, 'flat')], high: Bay[] = f === 'right' ? [door] : [cross(0, 0.22, 0.62, 0.72)];
    onFace(b, WING, f, 0, (w) => { facade(S, w, WFLOOR, low, 1310 + w, { mat: 'stone', tint: GROUND }); rustica(S, w, 0.28, WFLOOR - 0.02, low, 13060 + w, 0.05); plinth(S, w); stringCourse(S, w, WFLOOR - 0.02, 13070, 0.12, 0.14); });
    onFace(b, WING, f, WFLOOR + 0.1, (w) => {
      facade(S, w, WEAVE - WFLOOR - 0.1, high, 1314 + w); if (f === 'right') lukeRoom(S, door, 1.5, 13080, () => bindery(S), { side: 0.32, up: 0.06, tint: 0xd8a878 });
      stringCourse(S, w + 0.16, WEAVE - WFLOOR - 0.24, 13075, 0.14, 0.14);
    });
  }
  for (const sx of [-1, 1]) quoins(S, sx < 0 ? WING.x0 : WING.x1, WING.z1, sx, 1, WFLOOR + 0.13, WEAVE - 0.16, 13085 + sx, 0.55);
  hipRoof(S, { ...WING, z0: -2.2 }, WEAVE, 0.95, 13090, 0.3);
  // Treppenturm
  const slot = luke(Z - TCZ, HATCH.y, HATCH.w, HATCH.h, 0.2);
  for (const f of ['front', 'left', 'right', 'back'] as const) {
    const bays: Bay[] = f === 'left' ? [slot] : f === 'front' ? [cross(0, 0.75, 0.6, 1.0, 'flat')] : [];
    onFace(b, TOWER, f, 0, (w) => { facade(S, w, FLOOR + 0.1, bays, 1320 + w, { mat: 'stone', tint: GROUND }); rustica(S, w, 0.28, FLOOR - 0.02, bays, 13100 + w, 0.05); plinth(S, w); stringCourse(S, w, FLOOR + 0.08, 13110, 0.13, 0.16); if (f === 'left') lukeRoom(S, slot, 1.3, 13115, () => { for (const [i, z] of [-0.35, -0.8].entries()) for (const s of [-1, 1]) b.within(frame(v3(s * 0.24, 0, z)), () => ream(S, 0.2, 0.36, 0.3 + 0.08 * i, 13116 + i * 5 + s)); }, { side: 0.14 }); });
    onFace(b, TOWER, f, FLOOR + 0.24, (w) => { facade(S, w, TTOP - FLOOR + 0.2, f === 'back' ? [] : [cross(0, 0.4, 0.62, 1.05, 'flat')], 1326 + w); starCornice(S, w, TTOP - FLOOR - 0.24, 13120, { corner: 0.3, stars: 0.5 }); });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(S, sx < 0 ? TOWER.x0 : TOWER.x1, sz < 0 ? TOWER.z0 : TOWER.z1, sx, sz, FLOOR + 0.26, TTOP - 0.02, 13130 + sx * 3 + sz, 0.55);
  const cx = (TOWER.x0 + TOWER.x1) / 2, y = TTOP + 0.7;
  b.slab(m.stone, TOWER.x0 - 0.1, TOWER.x1 + 0.1, y - 0.01, y + 0.1, TOWER.z0 - 0.1, TOWER.z1 + 0.1, tone(0xf0dcb0), { bev: b.far ? 0 : 0.02 });
  b.within(frame(v3(cx, y + 0.22, TCZ)), () => { dome(S, 0.95, 1.1, 8, 13140); b.within(frame(v3(0, 1.09, 0)), () => domeLantern(S, 0.26, 0.5, 13145)); });
}
/** Buchbinderei hinter der Bogenluke (System der Luke, Tiefe nach −Z): Regal voller Bücher, Tisch mit Buchblock. */
function bindery(S: Ren) {
  const { b } = S;
  for (const [i, y] of [0.06, 0.42, 0.78].entries()) { shelf(S, -0.7, 0.72, y, -1.24, 0.24, 13150 + i); bookRow(S, -0.68, 0.7, y, -1.25, 13160 + i * 40, 0.27); }
  b.within(frame(v3(0.42, 0, -0.45)), () => { table(S, 0.5, 0.6, 0.3, 13155); b.within(frame(v3(0, 0.3, 0)), () => ream(S, 0.3, 0.4, 0.12, 13157)); });
}

// ── Presse ──────────────────────────────────────────
const dark = () => new THREE.Color(IRON_DARK);
function buildPress(S: Ren) {
  const { b, m, r } = S;
  for (const s of [-1, 1]) {
    const z = Z + s * 0.5;
    b.block(m.wood, PX, 0.17, z, 1.05, 0.18, 0.2, shade(BEAM, 13200 + s), 'x', 0.1); b.block(m.wood, PX, 1.25, z, 0.24, 2.1, 0.17, shade(BEAM, 13202 + s), 'y', 0.08);
    for (const e of [-1, 1]) b.beam(m.wood, v3(PX + e * 0.44, 0.26, z), v3(PX + e * 0.11, 0.72, z), 0.09, 0.09, shade(OAK, 13204 + s + e), { bevel: 0.1 });
    b.within(frame(v3(PX, 2.35, z)), () => { turned(b, m.wood, [[0.001, 0], [0.09, 0], [0.09, 0.03], [0.05, 0.05], [0.085, 0.12], [0.05, 0.19], [0.001, 0.2]], 16, () => shade(OAK, 13206)); });
  }
  b.block(m.wood, PX, 2.17, Z, 0.34, 0.32, 1.36, shade(0x3f72bb, 13210), 'z', 0.06); for (const s of [-1, 1]) b.block(m.wood, PX, 2.17 + s * 0.18, Z, 0.4, 0.06, 1.42, shade(OAK_DARK, 13211 + s), 'z', 0.1);
  for (const s of [-1, 1]) b.within(frame(v3(PX + s * 0.172, 2.17, Z), (s * Math.PI) / 2), () => { star(b, r.brass, 0.11, 8, tone(GOLD), 0.42, 0.2); if (!b.far) for (const q of [-0.42, 0.42]) b.within(frame(v3(q, 0, 0)), () => star(b, r.brass, 0.065, 5, tone(GOLD), 0.42, 0.2)); });
  b.block(m.wood, PX, 1.62, Z, 0.26, 0.12, 0.86, shade(OAK, 13214), 'z', 0.1); b.block(m.wood, PX, 0.64, Z, 0.3, 0.22, 0.86, shade(BEAM, 13215), 'z', 0.08);
  // Laufbahn des Karrens mit Kurbel
  for (const s of [-1, 1]) { b.block(m.wood, -0.62, 0.79, Z + s * 0.16, 2.3, 0.08, 0.07, shade(OAK, 13220 + s), 'x', 0.1); b.block(m.wood, 0.42, 0.39, Z + s * 0.16, 0.09, 0.74, 0.09, shade(OAK_DARK, 13222 + s), 'y', 0.1); }
  b.block(m.wood, 0.42, 0.3, Z, 0.07, 0.07, 0.3, shade(OAK, 13224), 'z', 0.1); b.block(m.wood, 0.5, 0.79, Z, 0.06, 0.09, 0.42, shade(OAK_DARK, 13225), 'z', 0.1); b.block(m.iron, -0.45, 0.72, Z + 0.24, 0.1, 0.1, 0.06, dark(), 'x', 0.15);
  // Farbtisch mit Reibstein, Pfosten der Druckerballen
  b.within(frame(v3(PIVOT.x + ARM, 0, PIVOT.z)), () => { table(S, 0.52, 0.42, 0.9, 13230); b.slab(m.stone, -0.2, 0.2, 0.9, 0.945, -0.16, 0.16, shade(0xe8dcc0, 3), { bev: 0.008 }); b.blob(m.iron, v3(0, 0.945, 0), 0.15, 0.012, 0.12, new THREE.Color(0x15151a), 2, 0.7, 0.25, 12, 4); });
  b.block(m.stone, PIVOT.x, 0.08, PIVOT.z, 0.3, 0.2, 0.3, pick(QUOIN, 13235), 'y', 0.1); b.block(m.wood, PIVOT.x, 0.66, PIVOT.z, 0.11, 1.0, 0.11, shade(BEAM, 13236), 'y', 0.14); b.block(m.iron, PIVOT.x, 1.16, PIVOT.z, 0.14, 0.05, 0.14, dark(), 'y', 0.15);
  // Rutsche vom Turm
  chute(S, SLIDE[1].clone().add(v3(0.05, 0, 0)), SLIDE[2].clone().add(v3(0, -0.012, 0)), 0.42, 13240, 0.08); if (!b.far) chute(S, v3(3.3, 2.345, Z), v3(2.52, 2.03, Z), 0.42, 13241, 0.05);
  for (const s of [-1, 1]) { b.block(m.wood, 1.55, 0.8, Z + s * 0.2, 0.07, 1.6, 0.07, shade(OAK_DARK, 13242 + s), 'y', 0.1); b.block(m.wood, 0.86, 0.66, Z + s * 0.2, 0.07, 1.32, 0.07, shade(OAK_DARK, 13245 + s), 'y', 0.1); } b.block(m.wood, 1.2, 0.4, Z - 0.2, 0.7, 0.06, 0.05, shade(OAK, 13248), 'x', 0.1);
  // Ausleger für Hebeleiste und Leine
  const e = 0.42; b.block(m.wood, (e + TOWER.x0) / 2, 3.24, Z, TOWER.x0 - e, 0.12, 0.12, shade(BEAM, 13250), 'x', 0.1); b.beam(m.iron, v3(0.8, 3.3, Z), v3(TOWER.x0, 3.98, Z), 0.035, 0.035, dark(), { bevel: 0.2 }); b.block(m.stone, TOWER.x0 - 0.03, 3.24, Z, 0.12, 0.26, 0.26, pick(QUOIN, 13252), 'x', 0.1);
  for (const [x, q] of [[LX, 3.11], [LX + 0.32, 3.0]]) { b.block(m.iron, x, (q + 3.18) / 2 + 0.02, Z, 0.03, 3.2 - q, 0.1, dark(), 'y', 0); b.within(frame(v3(x, q, Z), 0, Math.PI / 2), () => turned(b, m.wood, [[0.001, -0.03], [0.055, -0.03], [0.04, 0], [0.055, 0.03], [0.001, 0.03]], 14, () => shade(OAK_LIGHT, 13254))); }
  if (!b.far) for (const y of [LY + 0.012, LY + 0.09]) b.tube(m.wood, [v3(LX + 0.32, y, Z), v3(TURN, y, Z), v3(TURN - 0.02, y, Z + 0.72)], [0.009], new THREE.Color(0xe0c08a), 5);
}
/** Karren mit Satz: Ursprung = Mitte des Satzes auf Höhe 0. */
function carriage({ b, m }: Ren) {
  b.slab(m.wood, -0.36, 0.3, 0.83, 0.88, -0.24, 0.24, shade(OAK, 13260), { bev: 0.006, under: true });
  for (const s of [-1, 1]) { b.slab(m.wood, -0.36, 0.3, 0.88, 0.945, s * 0.225 - 0.018, s * 0.225 + 0.018, shade(OAK_DARK, 13261 + s), { bev: 0.004 }); b.slab(m.wood, s < 0 ? -0.36 : 0.264, s < 0 ? -0.324 : 0.3, 0.88, 0.945, -0.207, 0.207, shade(OAK_DARK, 13264 + s), { bev: 0.004 }); b.block(m.iron, 0.3, 0.955, s * 0.17, 0.05, 0.035, 0.07, dark(), 'x', 0.1); }
  b.slab(m.iron, -0.3, 0.245, 0.88, 0.938, -0.19, 0.19, new THREE.Color(0x4a4a50), { bev: 0 });
}
/** Letternreihen des Satzes, werden beim Einfärben schwarz. */
const formeRows = (b: Hof['M']['b'], mat: THREE.Material) => { for (let i = 0; i < 22; i++) for (const s of [-1, 1]) { const x = -0.25 + (i / 21) * 0.44, w = 0.125 + 0.02 * soft(i * 3, s * 7 + 9, 4); if (i < 3 && s > 0) continue; b.block(mat, x, 0.946, i < 3 ? 0 : s * 0.085, 0.013, 0.018, i < 3 ? 0.24 : w, new THREE.Color(0xffffff), 'z', 0); } };
/** Pressdeckel, Ursprung = Scharnier, zugeklappt nach −X. */
const tympan = ({ b, m }: Ren) => {
  for (const s of [-1, 1]) b.block(m.wood, -0.27, 0, s * 0.215, 0.56, 0.028, 0.035, shade(0xa86a3c, 13270 + s), 'x', 0.1);
  for (const x of [-0.005, -0.54]) b.block(m.wood, x, 0, 0, 0.035, 0.028, 0.45, shade(0xa86a3c, 13273 + x), 'z', 0.1);
  b.slab(m.plaster, -0.525, -0.02, -0.004, 0.006, -0.2, 0.2, new THREE.Color(0xd8b98a), { bev: 0, under: true }); b.block(m.iron, 0, 0, 0, 0.04, 0.04, 0.34, dark(), 'z', 0.2);
};
/** Spindel mit Bengel, Ursprung = Achse auf Höhe 0. */
const spindle = ({ b, m }: Ren) => {
  turned(b, m.iron, [[0.001, 1.28], [0.05, 1.28], [0.05, 2.02], [0.001, 2.02]], 14, () => new THREE.Color(IRON)); if (!b.far) b.tube(m.iron, range(0, 40, 40).map((k) => pol3(k * 0.62, 0.052, 1.68 + k * 0.0085)), [0.012], new THREE.Color(0xd8b060), 4);
  b.block(m.wood, 0, 1.4, 0, 0.17, 0.15, 0.17, shade(OAK_DARK, 13280), 'y', 0.18); b.block(m.iron, 0, 1.4, 0, 0.18, 0.04, 0.18, dark(), 'y', 0.18);
  const d = v3(Math.cos(-0.62), 0, Math.sin(-0.62)); b.beam(m.wood, d.clone().multiplyScalar(0.05).setY(1.4), d.clone().multiplyScalar(0.84).setY(1.4), 0.05, 0.05, shade(OAK_LIGHT, 13281), { w1: 0.065, h1: 0.065, bevel: 0.25 }); b.blob(m.wood, d.clone().multiplyScalar(0.86).setY(1.4), 0.045, 0.045, 0.045, shade(OAK, 13282), 1, 1, 0, 10, 6);
};
const pol3 = (a: number, r: number, y: number) => v3(Math.cos(a) * r, y, Math.sin(a) * r);
const platen = ({ b, m }: Ren) => {
  b.block(m.wood, 0, 1.08, 0, 0.5, 0.075, 0.42, shade(OAK, 13285), 'x', 0.05); b.block(m.iron, 0, 1.045, 0, 0.48, 0.012, 0.4, dark(), 'x', 0); b.block(m.wood, 0, 1.2, 0, 0.17, 0.17, 0.17, shade(OAK_LIGHT, 13286), 'y', 0.06);
  if (!b.far) for (const x of [-1, 1]) for (const z of [-1, 1]) b.beam(m.iron, v3(x * 0.2, 1.11, z * 0.17), v3(x * 0.07, 1.26, z * 0.07), 0.016, 0.016, dark(), { bevel: 0 });
};
/** Schwenkarm mit zwei Druckerballen, Ursprung = Pfostenkopf, Arm nach +X. */
const inker = ({ b, m }: Ren) => {
  b.beam(m.wood, v3(-0.14, 0, 0), v3(ARM + 0.02, 0, 0), 0.05, 0.05, shade(OAK_LIGHT, 13290), { bevel: 0.15 }); b.block(m.iron, 0, 0, 0, 0.09, 0.1, 0.09, dark(), 'y', 0.2); b.block(m.wood, ARM, 0, 0, 0.055, 0.05, 0.3, shade(OAK, 13291), 'z', 0.15);
  for (const s of [-1, 1]) b.within(frame(v3(ARM, 0, s * 0.1)), () => { turned(b, m.wood, [[0.001, 0.05], [0.028, 0.04], [0.02, 0], [0.024, -0.12], [0.075, -0.16], [0.088, -0.2], [0.001, -0.2]], 14, () => shade(0xb07a48, 13293)); b.blob(m.wood, v3(0, -0.215, 0), 0.085, 0.07, 0.085, new THREE.Color(0x2a2220), 3, 1, 0.05, 14, 8); });
};

// ── Hof ─────────────────────────────────────────────
function buildYard(h: Hof, S: Ren) {
  const { b, m, r } = S;
  // Setzkasten auf schrägem Pult
  b.within(frame(v3(-2.9, 0, 1.95), 0.12), () => {
    for (const x of [-0.62, 0.62]) { b.block(m.wood, x, 0.4, 0.2, 0.08, 0.78, 0.08, shade(OAK_DARK, 13300 + x), 'y', 0.1); b.block(m.wood, x, 0.52, -0.24, 0.08, 1.02, 0.08, shade(OAK_DARK, 13302 + x), 'y', 0.1); b.block(m.wood, x, 0.25, -0.02, 0.05, 0.07, 0.4, shade(OAK, 13304 + x), 'z', 0.1); } b.block(m.wood, 0, 0.25, -0.02, 1.2, 0.06, 0.05, shade(OAK, 13306), 'x', 0.1);
    b.within(frame(v3(0, 0.93, -0.02), 0, 0.46), () => {
      b.slab(m.wood, -0.72, 0.72, -0.05, 0, -0.32, 0.32, shade(OAK, 13308), { bev: 0.008, under: true });
      const cols = 12, rows = 5; for (let i = 0; i <= cols; i++) if (!b.far || i % cols === 0) b.block(m.wood, -0.7 + (i / cols) * 1.4, 0.024, 0, 0.014, 0.05, 0.62, shade(OAK_LIGHT, 13310 + i), 'z', 0); for (let j = 0; j <= rows; j++) if (!b.far || j % rows === 0) b.block(m.wood, 0, 0.0245, -0.305 + (j / rows) * 0.61, 1.41, 0.051, 0.014, shade(OAK_LIGHT, 13325 + j), 'x', 0);
      if (!b.far) for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) for (let k = 0; k < 4; k++) { const q = soft(i * 9 + k * 3, j * 7 + k, 13330); b.block(m.iron, -0.7 + ((i + 0.25 + 0.5 * soft(k * 5 + i, j * 3, 8)) / cols) * 1.4, 0.012 + 0.008 * (k % 2), -0.305 + ((j + 0.25 + 0.5 * soft(k * 7, i * 3 + j, 9)) / rows) * 0.61, 0.014, 0.014, 0.05, shade(0xb8bcc2, i + j + k, 0.12), q > 0.5 ? 'x' : 'z', 0); }
    });
  });
  // Verkaufstisch mit fertigen Büchern
  b.within(frame(v3(1.85, 0, 2.2), -0.2), () => {
    table(S, 1.5, 0.66, 0.74, 13350);
    for (const [i, [x, z, n]] of [[-0.55, 0.02, 4], [-0.2, -0.12, 2], [0.55, 0, 5]].entries()) for (let k = 0; k < n; k++) b.within(frame(v3(x, 0.74 + k * 0.066, z), (soft(i * 5 + k * 3, k, 6) - 0.5) * 0.6), () => book(S, 0.26, 0.35, 0.062, 13360 + i * 7 + k * 5));
    // aufgeschlagenes Buch auf dem Pult
    b.within(frame(v3(0.18, 0.8, 0.06), 0, 0.35), () => { b.block(m.wood, 0, 0.02, 0, 0.56, 0.03, 0.4, shade(0x9a3a2c, 2), 'x', 0); for (const s of [-1, 1]) { const n = b.far ? 1 : 5; for (let k = 0; k < n; k++) { const q = (i: number) => { const e = i / n; return v3(s * e * 0.26, 0.036 + 0.05 * Math.sin(Math.PI * Math.min(1, 0.15 + e * 0.85)), 0); }, p = q(k), e = q(k + 1), c = tone(0xfff2d4), Q = [p.clone().setZ(0.18), e.clone().setZ(0.18), e.clone().setZ(-0.18), p.clone().setZ(-0.18)]; b.quad(m.wood, ...(s > 0 ? Q : [Q[1], Q[0], Q[3], Q[2]]) as [V, V, V, V], c, 6); } if (!b.far) for (let j = 0; j < 9; j++) b.block(m.iron, s * 0.13, 0.09, -0.13 + j * 0.032, 0.17 - 0.03 * (j % 3), 0.003, 0.007, new THREE.Color(0x3a3230), 'x', 0); } });
  });
  for (const [x, z, n] of [[1.95, -0.45, 0.42], [1.95, -0.1, 0]] as const) if (n) b.within(frame(v3(x, 0.09, z)), () => { b.slab(m.wood, -0.3, 0.3, 0, 0.06, -0.24, 0.24, shade(OAK_DARK, 13380), { bev: 0.01 }); b.within(frame(v3(0, 0.06, 0)), () => ream(S, 0.5, 0.38, n, 13381, true)); });
  for (const x of [-3.7, 3.35]) boxTree(b, r, x, 2.7, 0.09, 13385);
  torchPost(h, v3(3.3, 0, 1.55), 13390);
}

const spec = (kit: BauKit): AntikYard => {
  const S = (t: Hof['t'], a: Hof['a']) => { hofOf(kit, t, a); return renaissance(kit, a); };
  return {
    key: 'druckerei', distance: 60, fires: [torchFlame(v3(3.3, 0, 1.55))],
    flags: [{ at: v3(MAIN.x0 + 1.35, EAVE + 1.45, (MAIN.z0 + MAIN.z1) / 2), top: 1.15, len: 0.95, h: 0.42, dir: 1, color: 0x2f62b8 }],
    moving: [
      { name: 'karren', at: v3(CX, 0, Z), build: (t, a) => carriage(S(t, a)), move: (o, t) => { o.position.x = cart(t); } },
      { name: 'deckel', at: HINGE, build: (t, a) => tympan(S(t, a)), move: (o, t) => { o.position.x = cart(t); o.rotation.z = -deck(t); } },
      { name: 'spindel', at: v3(PX, 0, Z), build: (t, a) => spindle(S(t, a)), move: (o, t) => { o.rotation.y = -1.4 * pull(t); o.position.y = -0.055 * pull(t); } },
      { name: 'tiegel', at: v3(PX, 0, Z), build: (t, a) => platen(S(t, a)), move: (o, t) => { o.position.y = -0.055 * pull(t); } },
      { name: 'ballen', at: PIVOT, build: (t, a) => inker(S(t, a)), move: (o, t) => { o.rotation.set(0, -swing(t), dab(t), 'YXZ'); } },
      { name: 'kurbel', at: v3(-0.45, 0.72, Z + 0.28), build: (t, a) => { const { b, m } = S(t, a); b.block(m.iron, 0, 0, 0, 0.04, 0.04, 0.1, dark(), 'z', 0.2); b.block(m.iron, 0, -0.08, 0.05, 0.03, 0.18, 0.025, dark(), 'y', 0.1); b.block(m.wood, 0, -0.16, 0.12, 0.045, 0.045, 0.13, shade(OAK_LIGHT, 13400), 'z', 0.25); }, move: (o, t) => { o.rotation.z = -cart(t) / 0.09; } },
      ...([-1, 1] as const).map((s) => ({ name: `laden${s}`, at: v3(TOWER.x0 - 0.09, HATCH.y + 0.01, Z + s * (HATCH.w / 2 + 0.01)), ry: -Math.PI / 2, build: (t: Hof['t'], a: Hof['a']) => lukeLeaf(S(t, a), -s as 1 | -1, HATCH.w / 2, HATCH.h - 0.02, true, 13410 + s), move: (o: THREE.Object3D, t: number) => { o.rotation.y = -Math.PI / 2 + s * 2.5 * hatch(t); } })),
    ],
    fill: (t, a) => {
      a.b.lean = true;
      const h = hofOf(kit, t, a), M = renaissance(kit, a);
      yard(t, R, rim, () => 0.93, 0.95);
      buildHouse(M); buildPress(M); buildYard(h, M);
      paving(a.b, a.m, WING.x1 + 0.03, TOWER.x0 - 0.03, MAIN.z1 + 0.05, WING.z1 + 0.12, 0.62, 0.09, 13500); paving(a.b, a.m, -3.95, 3.6, WING.z1 + 0.14, 2.95, 0.62, 0.09, 13501); kerbs(h, -4.0, 3.65, WING.z1 + 0.14, 3.0, 0.13, 13502, 'lrf');
      dressYard(t, R, rim, 40, 70, (x, z) => Math.hypot(x, z) < R - 0.4 && !(x > -4.7 && x < 4.7 && z < 1.15) && !(x > -4.15 && x < 3.8 && z < 3.15) && Math.abs(x + 0.4) > 0.75 && !(Math.abs(x + 2.75) < 0.7 && z > 0));
    },
  };
};

export const druckereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const DRUCKEREI_WORK: WorkSpot[] = [
  { at: [-0.45, 1.05], face: Math.PI, job: 'zieht am Bengel und druckt den Bogen', path: [[-0.4, 4.4], [-0.45, 2.4], [-0.45, 1.05]] },
  { at: [-2.95, 2.75], face: Math.PI, job: 'setzt am Setzkasten die Lettern', path: [[-2.6, 4.0], [-2.95, 2.75]] },
];

/** Papierbogen und Leine. */
function work(g: THREE.Group, anims: Anim[]) {
  const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.7 }), type = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 });
  const rows = piece(g, (b) => formeRows(b, type)), lead = new THREE.Color(0xb8bcc2), ink = new THREE.Color(0x101014);
  const sheet = paperSheet(g, SW, SL), hung = range(0, HUNG - 1, HUNG - 1).map(() => { const s = paperSheet(g, SW, SL); s.look(0, 1); return s; });
  const pegs = swarm(g, HUNG * 2, (b) => b.block(wood, 0, -0.01, 0, 0.018, 0.075, 0.026, shade(OAK, 5), 'y', 0.1));
  const bar = piece(g, (b) => { b.block(wood, 0, 0.012, 0, 0.42, 0.034, 0.03, shade(OAK, 3), 'x', 0.15); for (const s of [-1, 1]) b.beam(wood, v3(s * 0.17, 0.02, 0), v3(0, 0.11, 0), 0.01, 0.01, new THREE.Color(0xe0c08a), { bevel: 0 }); });
  const rope = cord(g, wood, 0.008, 0xe0c08a), len = SLIDE.map((_, i) => wayLength(SLIDE.slice(0, i + 1))), all = len[len.length - 1];
  const onSlide = (d: number) => { const e = clamp(d, 0, all), i = Math.max(1, len.findIndex((l) => l >= e - 1e-6)); return SLIDE[i - 1].clone().lerp(SLIDE[i], (e - len[i - 1]) / (len[i] - len[i - 1])); };
  const zAxis = v3(0, 0, 1), LOW = onDeck(R0 + SL);
  /** Ort und Richtung auf der Leine, `u` Meter hinter der Hebeleiste. */
  const online = (u: number): { p: V; side: V; end: boolean } => {
    const run = LX - TURN, q = 0.16; if (u < run - q) return { p: v3(LX - u, LY, Z), side: v3(1, 0, 0), end: false };
    const a = clamp((u - run + q) / (2 * q), 0, 1) * (Math.PI / 2), rest = Math.max(0, u - run - q); return { p: v3(TURN + q - Math.sin(a) * q, LY, Z + (1 - Math.cos(a)) * q + rest), side: v3(Math.cos(a), 0, -Math.sin(a)), end: rest > 0.5 };
  };
  const step = (t: number) => {
    const c = cycle(t, T), dx = cart(t), al = deck(t), black = track(c, [[1.2, 0.35], [3.0, 1], [7.6, 1], [8, 0.35]]);
    rows.position.set(CX + dx, 0, Z); type.color.copy(lead).lerp(ink, black);
    // Bogen: Rutsche, Deckel, Leiste
    const dir = v3(-Math.cos(al), Math.sin(al), 0), nrm = v3(-Math.sin(al), -Math.cos(al), 0), H = HINGE.clone(); H.x += dx;
    const lying = (s: number) => H.clone().addScaledVector(dir, R0 + SL - s).addScaledVector(nrm, 0.012 + 0.004 * Math.sin((s / SL) * Math.PI));
    const lift = hoist(c), P = v3(LX, lerp(LOW.y, LY, lift), Z), beta = turn(c), side = v3(Math.sin(beta), 0, Math.cos(beta));
    sheet.mesh.visible = c > 0.75;
    if (c < 2.5) { const head = lerp(SL * 0.2, all, clamp((c - 0.75) / 1.6, 0, 1) ** 1.5); sheet.lay((s) => onSlide(head - (SL - s)).add(v3(0, 0.012, 0)), zAxis); } else if (c < 12.3) sheet.lay(lying, zAxis);
    else { const free = smoothstep(P.y - LOW.y, 0, 0.5), hang = hanging(P, v3(1, 0, 0).applyAxisAngle(v3(0, 1, 0), beta), t, 1, free * 0.7), u = shift(c) * PITCH; sheet.lay((s) => { const o = lying(s).lerp(hang(s), free); o.x -= u; return o; }, side); }
    sheet.look(0, c > 7.7 ? 1 : 0);
    bar.position.set(P.x, P.y, P.z); bar.rotation.y = Math.PI / 2 - (c > 15.9 ? 0 : beta); stretch(rope, P.clone().add(v3(0, 0.11, 0)), v3(LX, 3.13, Z)); rope.visible = lift < 0.97;
    const n0 = Math.floor(t / T);
    hung.forEach((o, n) => {
      const u = (n + 1 + shift(c)) * PITCH, q = online(u), across = v3(-q.side.z, 0, q.side.x); o.mesh.visible = !q.end;
      if (!q.end) o.lay(hanging(q.p, across, t, (n - n0) * 1.7, 0.7), q.side);
      for (const [e, s] of [-0.12, 0.12].entries()) if (q.end) pegs.hide(n * 2 + e); else pegs.put(n * 2 + e, q.p.clone().addScaledVector(q.side, s), new THREE.Euler(0, Math.atan2(-q.side.z, q.side.x), 0));
    }); pegs.done();
  };
  step(0); anims.push(step);
}

export function buildDruckerei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  work(g, anims);
  return g;
}
