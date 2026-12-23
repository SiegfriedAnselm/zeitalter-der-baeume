// Schmiede (Epoche 4, s_forge, im Spiel „Grobschmiede“): Roheisen wird zu Barren, ganz mit Wasserkraft. Aus dem Wasserturm fällt das Wasser aufs
// Rad, die Welle hebt mit vier Nocken den schweren Schwanzhammer und tritt über eine Kurbel die beiden Blasebälge der Esse. Ein Klumpen
// rutscht in die Glut, wird weißglühend, rollt unter den Hammer, wird Schlag für Schlag zum Barren gestreckt, zischt durch den Wasservorhang
// und fällt in den Barrenkasten. Rad- und Löschwasser laufen in Gullys ab. Alles in Metern (Platz 4,5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { amphora, antikMaterials, blockRing, BLUE, BRONZE, column, GOLD, marble, OAK, RED, type AntikMaterials } from './antike';
import { antikModel, axes, buildAntikYard, crown, drainChannel, drainWater, lionHead, paving, spout, stoneWall, type Antik, type AntikYard } from './antikhof';
import { addSoftSmoke } from './effekte';
import { anvil, coalBed, embers, HEARTH, hotMetal, IRON, IRON_DARK, piece, sparks, stack, steam, tool, wedgeBellows } from './esse';
import { cycle, poolMaterial, ribbon, track, waterMaterial } from './fliessen';
import { hash01, type BauKit } from './kit';
import { bucketWheel } from './kultur';
import { frame, pick, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, yard } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

const R = 4.4;
const rim = (a: number) => 4.12 + 0.1 * Math.sin(a * 3 + 2.1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 2701) - 0.5) * 0.4;
/** Halle, Werkbahn (z), Oberkante der Rollen. */
const HALL = { x: 0, z: -2.2, hx: 2.0, hz: 1.3, H: 2.4, P: 0.12 }, ZL = 1.15, TOP = 0.88;
/** Welle, Rad, Nocken, Hammer. */
const AX = { y: 1.15, z: -1.45 }, WX = 3.12, WR = 0.92, XH = 0.7, PIVOT = v3(XH, 1.45, -0.25), ARM = 1.4, TAIL = 0.86, BEAT = 1.25, SPIN = TAU / 4 / BEAT, HIT = 0.7;
const ESSE = v3(-3.0, 0, ZL), EW = 0.74;
/** Kurbel und Wippe der Bälge. */
const CRANK = { x: -2.32, r: 0.32, rod: 0.86 }, SEESAW = v3(-3.0, 2.02, AX.z), HINGE_Z = -0.22, BELLOWS = 1.2, BY = 0.52;
const TOWER = v3(WX, 0, -3.35), GUTTER = 2.24, TROUGH = { x0: WX - 0.32, x1: WX + 0.32, z0: AX.z - 0.95, z1: AX.z + 1.0, h: 0.22 };
const OUT = [v3(WX, 0.14, TROUGH.z1 + 0.02), v3(WX, 0.11, TROUGH.z1 + 0.28), v3(WX - 0.06, 0.09, TROUGH.z1 + 0.56)];
/** Wasservorhang: Löwenkopf, Becken, Ablauf. */
const VEIL = 1.95, MOUTH = v3(VEIL, 1.85, 0.58), SINK = { x0: VEIL - 0.34, x1: VEIL + 0.34, z0: 0.78, z1: 1.56, h: 0.3 };
const OUT2 = [v3(VEIL, 0.17, SINK.z1 + 0.1), v3(VEIL + 0.04, 0.12, SINK.z1 + 0.5), v3(VEIL + 0.2, 0.09, SINK.z1 + 0.95)];
const BOX = { x: 3.42, z: ZL, hx: 0.46, hz: 0.36, h: 0.62 };

/** Ein Klumpen braucht 16 Schläge von der Glut bis in den Kasten. */
const ROUND = 16 * BEAT, FIRST = 7.125, LAST = FIRST + 5 * BEAT, COOL = 15.0;
/** Hammer: Nocke hebt, lässt los, Schlag, kleines Nachfedern. */
function lift(t: number) {
  const p = cycle(t, BEAT) / BEAT;
  if (p < 0.58) return 0.5 * Math.sin((p / 0.58) * Math.PI * 0.5);
  if (p < HIT) return 0.5 * (1 - Math.pow((p - 0.58) / (HIT - 0.58), 2));
  return 0.035 * Math.max(0, Math.sin(((p - HIT) / 0.11) * Math.PI)) * (p < HIT + 0.11 ? 1 : 0);
}
const blows = (t: number) => { let n = 0; for (let i = 0; i < 6; i++) n += smoothstep(t, FIRST + i * BEAT - 0.02, FIRST + i * BEAT + 0.05); return n / 6; };
const lever = (t: number) => Math.asin((CRANK.r * Math.cos(t * SPIN)) / (SEESAW.x * -1 + CRANK.x));

/** Rutsche für Roheisen: Weg von oben in die Glut, k = 0 im Trichter, 1 in der Glut. */
const chute = (k: number) => v3(ESSE.x, lerp(1.62, 1.0, k), lerp(2.95, ZL + 0.05, k));

function buildHall(a: Antik) {
  const { b, m, bronze } = a, S = HALL, y = S.P;
  b.within(frame(v3(S.x, 0, S.z)), () => {
    blockRing(b, m.marble, S.hx + 0.14, S.hz + 0.14, 0.36, -0.05, y, 0.7, 10, marble); b.slab(m.marble, -S.hx, S.hx, 0, y - 0.01, -S.hz, S.hz, new THREE.Color(0xb9a888), { bev: 0 });
    paving(b, m, -S.hx + 0.1, S.hx - 0.1, -S.hz + 0.2, S.hz - 0.05, 0.5, y + 0.008, 30);
    b.within(frame(v3(0, y, -S.hz + 0.05), Math.PI), () => { stoneWall(a, S.hx * 2, S.H, [-1.1, 1.1].map((x) => ({ x, y: 1.3, w: 0.6, h: 0.66 })), 3, { back: true }); });
    b.quad(bronze.plaster, v3(-S.hx + 0.1, y, -S.hz + 0.38), v3(S.hx - 0.1, y, -S.hz + 0.38), v3(S.hx - 0.1, y + 0.75, -S.hz + 0.38), v3(-S.hx + 0.1, y + 0.75, -S.hz + 0.38), new THREE.Color(0xb0523a), 2.4);
    for (const x of [-S.hx + 0.17, -0.5, S.hx - 0.17]) column(b, m, x, S.hz - 0.17, y, S.H, 0.14, 50 + x * 3, 16);
    for (const x of [-S.hx + 0.17, S.hx - 0.17]) column(b, m, x, -S.hz + 0.3, y, S.H, 0.14, 60 + x, 16);
    b.within(frame(v3(0, 0, 0), Math.PI / 2), () => crown(b, m, { x: 0, z: 0, hx: S.hz, hz: S.hx, y: y + S.H, k: 0.44, axesX: [-S.hz + 0.17, 0, S.hz - 0.17], axesZ: axes(S.hx - 0.17, 6), slope: 0.44, seed: 71, tile: 0.48, relief: () => { if (!b.far) for (const s of [-1, 1]) b.within(frame(v3(0, 0.3, 0.05), 0, 0, s * 0.75), () => tool(b, m, frame(v3(0, 0.27, s * 0.02)), s > 0 ? 'hammer' : 'tongs', 0.56, 3)); } }));
    // Werkzeug an der Rückwand, darunter Barren
    b.within(frame(v3(0, y, -S.hz + 0.42)), () => {
      b.beam(m.wood, v3(-0.62, 1.78, 0), v3(0.62, 1.78, 0), 0.07, 0.07, shade(OAK, 3), { bevel: 0.2 });
      for (let k = 0; k < 5; k++) tool(b, m, frame(v3(-0.5 + k * 0.25, 1.74, 0.05)), (['tongs', 'hammer', 'tongs', 'pick', 'hammer'] as const)[k], 0.62, k);
    });
    for (let j = 0; j < 3; j++) for (let k = 0; k < 4 - j; k++) b.slab(m.bronze, -1.7, -0.9, y + j * 0.105, y + 0.095 + j * 0.105, -0.75 + (k + j / 2) * 0.17, -0.6 + (k + j / 2) * 0.17, shade(IRON, k + j * 4, 0.1), { bev: 0.02 });
  });
}

/** Offene Esse: Sockel mit Glutbett, vier Pfeiler, Rauchfang und hoher Schlot; vorn die Rutsche mit Roheisen, hinten die Bälge. */
function buildHearth(a: Antik) {
  const { b, m } = a, e = ESSE;
  b.within(frame(e), () => {
    for (let j = 0; j < 3; j++) blockRing(b, m.marble, EW, EW, 0.3, j * 0.27 - 0.03, (j + 1) * 0.27 - 0.03, 0.46, 100 + j * 30, (s) => pick(HEARTH, s), 0.025);
    b.slab(m.marble, -EW + 0.2, EW - 0.2, 0, 0.74, -EW + 0.2, EW - 0.2, new THREE.Color(0x6a5a4c), { bev: 0 });
    coalBed(b, m, v3(0, 0.76, 0), EW * 2 - 0.44, EW * 2 - 0.44, 7);
    for (const x of [-1, 1]) for (const z of [-1, 1]) for (let j = 0; j < 4; j++) b.slab(m.marble, x * (EW - 0.14) - 0.14, x * (EW - 0.14) + 0.14, 0.78 + j * 0.27, 1.05 + j * 0.27, z * (EW - 0.14) - 0.14, z * (EW - 0.14) + 0.14, pick(HEARTH, 200 + x + z * 3 + j * 7), { bev: 0.022 });
    blockRing(b, m.marble, EW + 0.09, EW + 0.09, 0.36, 1.85, 2.03, 0.6, 240, marble, 0.02);
    blockRing(b, m.marble, EW + 0.095, EW + 0.095, 0.05, 1.9, 1.98, 9, 241, () => new THREE.Color(RED), 0);
    b.quad(m.marble, v3(-EW, 1.87, -EW), v3(EW, 1.87, -EW), v3(EW, 1.87, EW), v3(-EW, 1.87, EW), new THREE.Color(0x4a2a1c));
  });
  stack(b, m, e.clone().setY(2.02), EW, 0.37, 1.0, 300, { cap: false, soot: 0 });
  stack(b, m, e.clone().setY(3.01), 0.36, 0.3, 1.95, 340);
  // Rutsche mit Trichter
  const p = chute(0.0), q = chute(0.86);
  b.beam(m.wood, p.clone().addScaledVector(v3(0, 1, 0), -0.14), q.clone().addScaledVector(v3(0, 1, 0), -0.14), 0.46, 0.05, shade(OAK, 5), { bevel: 0.1 });
  for (const s of [-1, 1]) b.beam(m.wood, p.clone().add(v3(s * 0.23, -0.08, 0)), q.clone().add(v3(s * 0.23, -0.08, 0)), 0.05, 0.18, shade(OAK, 8 + s), { bevel: 0.15 });
  for (const s of [-1, 1]) b.beam(m.wood, v3(p.x + s * 0.26, 0, p.z + 0.06), v3(p.x + s * 0.22, p.y + 0.02, p.z - 0.12), 0.09, 0.09, shade(OAK, 11 + s), { bevel: 0.15 });
  b.within(frame(p.clone().add(v3(0, 0.05, -0.02))), () => { for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.27, -0.24, 0), v3(s * 0.34, 0.36, 0), 0.05, 0.56, shade(OAK, 14 + s), { up: v3(0, 0, 1), bevel: 0.1 }); b.beam(m.wood, v3(0, -0.24, 0.24), v3(0, 0.36, 0.3), 0.62, 0.05, shade(OAK, 17), { up: v3(0, 0, 1), bevel: 0.1 }); b.beam(m.wood, v3(0, 0.12, -0.24), v3(0, 0.36, -0.29), 0.62, 0.05, shade(OAK, 18), { up: v3(0, 0, 1), bevel: 0.1 }); for (let k = 0; k < (b.far ? 1 : 8); k++) b.blob(m.marble, v3((hash01(k) - 0.5) * 0.36, 0.3 + hash01(k + 9) * 0.08, (hash01(k + 4) - 0.5) * 0.36), 0.13, 0.1, 0.12, shade(0x8a7468, k, 0.12), k, 0.6, 0.15, 7, 5); });
  // Bälge: Unterteil, Böcke, Düsen; darüber der Bock der Wippe
  for (const s of [-1, 1]) {
    const x = SEESAW.x + s * 0.36;
    b.slab(m.wood, x - 0.31, x + 0.31, BY - 0.09, BY, HINGE_Z - BELLOWS, HINGE_Z + 0.05, shade(OAK, 20 + s), { bev: 0.012, under: true });
    for (const z of [HINGE_Z - BELLOWS + 0.12, HINGE_Z - 0.1]) b.slab(m.wood, x - 0.26, x + 0.26, 0, BY - 0.09, z - 0.05, z + 0.05, shade(OAK, 24 + s + z), { bev: 0.01 });
    b.tube(m.bronze, [v3(x, BY + 0.05, HINGE_Z - 0.05), v3(x - s * 0.06, BY + 0.12, HINGE_Z + 0.25), v3(x - s * 0.2, 0.84, ESSE.z - EW + 0.16)], [0.1, 0.075, 0.05], new THREE.Color(BRONZE), 10);
  }
  for (const s of [-1, 1]) b.beam(m.wood, v3(SEESAW.x, 0, SEESAW.z + s * 0.34), v3(SEESAW.x, SEESAW.y + 0.06, SEESAW.z + s * 0.07), 0.1, 0.1, shade(OAK, 30 + s), { bevel: 0.15 });
}

/** Rollenbahn, Amboss, Hammerstuhl, Lager der Welle. */
function buildLine(a: Antik) {
  const { b, m } = a;
  for (const [x0, x1] of [[ESSE.x + EW - 0.05, XH - 0.36], [XH + 0.36, 2.86]]) for (const s of [-1, 1]) {
    b.beam(m.wood, v3(x0, TOP - 0.1, ZL + s * 0.27), v3(x1, TOP - 0.1, ZL + s * 0.27), 0.08, 0.16, shade(OAK, x0 + s), { bevel: 0.12 });
    for (const x of x1 - x0 > 2 ? [x0 + 0.14, (x0 + x1) / 2, x1 - 0.12] : [x0 + 0.12, x1 - 0.14]) if (Math.abs(x - VEIL) > 0.3) b.beam(m.wood, v3(x, 0, ZL + s * 0.3), v3(x, TOP - 0.16, ZL + s * 0.27), 0.1, 0.1, shade(OAK, x * 5 + s), { bevel: 0.15 });
  }
  // Großer Amboss auf Steinblock
  b.slab(m.marble, XH - 0.42, XH + 0.42, -0.03, 0.42, ZL - 0.42, ZL + 0.42, pick(HEARTH, 400), { bev: 0.03 });
  for (const s of [-1, 1]) b.slab(m.bronze, XH - 0.43, XH + 0.43, 0.2 + s * 0.12 - 0.03, 0.2 + s * 0.12 + 0.03, ZL - 0.43, ZL + 0.43, new THREE.Color(IRON_DARK), { bev: 0 });
  b.slab(m.bronze, XH - 0.26, XH + 0.26, 0.42, 0.62, ZL - 0.24, ZL + 0.24, new THREE.Color(IRON_DARK), { bev: 0.03 });
  b.slab(m.bronze, XH - 0.33, XH + 0.33, 0.6, TOP, ZL - 0.22, ZL + 0.22, new THREE.Color(IRON), { bev: 0.02, under: true });
  // Hammerstuhl
  for (const s of [-1, 1]) {
    const x = XH + s * 0.3;
    b.slab(m.marble, x - 0.14, x + 0.14, -0.03, 0.2, PIVOT.z - 0.5, PIVOT.z + 0.5, marble(410 + s), { bev: 0.02 });
    b.beam(m.wood, v3(x, 0.15, PIVOT.z), v3(x, PIVOT.y + 0.26, PIVOT.z), 0.16, 0.2, shade(OAK, 412 + s), { bevel: 0.12 });
    for (const f of [-1, 1]) b.beam(m.wood, v3(x, 0.2, PIVOT.z + f * 0.44), v3(x, PIVOT.y - 0.25, PIVOT.z + f * 0.06), 0.1, 0.1, shade(OAK, 415 + s + f), { bevel: 0.15 });
    b.within(frame(v3(x + s * 0.08, PIVOT.y, PIVOT.z), 0, 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, -0.03], [0.09, -0.03], [0.09, 0.03], [0.001, 0.03]], 14, () => new THREE.Color(GOLD)));
  }
  b.beam(m.wood, v3(XH - 0.42, PIVOT.y + 0.32, PIVOT.z), v3(XH + 0.42, PIVOT.y + 0.32, PIVOT.z), 0.22, 0.12, shade(OAK, 420), { bevel: 0.15 });
  // Lagerböcke der Welle
  for (const x of [-1.75, 1.55, WX - 0.46, WX + 0.46]) { b.slab(m.marble, x - 0.09, x + 0.09, 0, AX.y - 0.06, AX.z - 0.16, AX.z + 0.16, marble(430 + x * 3), { bev: 0.016 }); b.within(frame(v3(x, AX.y, AX.z), 0, 0, Math.PI / 2), () => b.lathe(m.gold, [[0.13, -0.1], [0.13, 0.1], [0.07, 0.1], [0.07, -0.1], [0.13, -0.1]], 14, () => new THREE.Color(GOLD))); }
}

/** Wasserturm mit Rinne, Radtrog, Löwenstele mit Becken, Barrenkasten. */
function buildWater(a: Antik) {
  const { b, m } = a, T = TROUGH, S = SINK, tw = 0.5;
  b.within(frame(TOWER), () => {
    for (let j = 0; j < 4; j++) blockRing(b, m.marble, tw + 0.05 - j * 0.012, tw + 0.05 - j * 0.012, 0.25, j * 0.52, (j + 1) * 0.52, 0.5, 500 + j * 20, marble, 0.02);
    blockRing(b, m.marble, tw + 0.12, tw + 0.12, 0.26, 2.08, 2.2, 0.6, 590, marble, 0.02);
    blockRing(b, m.marble, tw + 0.06, tw + 0.06, 0.12, 2.2, 2.52, 0.6, 600, () => shade(BLUE, 1, 0.05), 0.016);
    blockRing(b, m.marble, tw + 0.1, tw + 0.1, 0.16, 2.52, 2.6, 0.6, 610, marble, 0.016);
    b.slab(m.marble, -tw + 0.05, tw - 0.05, 2.0, 2.2, -tw + 0.05, tw - 0.05, new THREE.Color(0x7d9ea2), { bev: 0 });
  });
  const z0 = TOWER.z + tw - 0.02, z1 = AX.z - 0.02;
  b.slab(m.marble, WX - 0.24, WX + 0.24, GUTTER - 0.1, GUTTER - 0.03, z0, z1, marble(620), { bev: 0, under: true });
  for (const s of [-1, 1]) b.slab(m.marble, WX + s * 0.24 - 0.05, WX + s * 0.24 + 0.05, GUTTER - 0.1, GUTTER + 0.13, z0, z1, marble(622 + s), { bev: 0.012, under: true });
  b.slab(m.marble, T.x0, T.x1, 0, 0.07, T.z0, T.z1, marble(630), { bev: 0 });
  for (const s of [-1, 1]) b.slab(m.marble, s < 0 ? T.x0 - 0.1 : T.x1, s < 0 ? T.x0 : T.x1 + 0.1, 0, T.h, T.z0 - 0.1, T.z1 + 0.1, marble(632 + s), { bev: 0.014 });
  b.slab(m.marble, T.x0, T.x1, 0, T.h, T.z0 - 0.1, T.z0, marble(634), { bev: 0.014 }); for (const s of [-1, 1]) b.slab(m.marble, s < 0 ? T.x0 : WX + 0.09, s < 0 ? WX - 0.09 : T.x1, 0, T.h, T.z1, T.z1 + 0.1, marble(636 + s), { bev: 0.014 });
  drainChannel(b, m, OUT, 0.17, 640);
  // Stele mit Löwenkopf, darunter das Löschbecken
  b.within(frame(v3(VEIL, 0, MOUTH.z - 0.2)), () => { b.slab(m.marble, -0.34, 0.34, 0, 0.16, -0.2, 0.16, marble(650), { bev: 0.02 }); b.slab(m.marble, -0.26, 0.26, 0.16, 2.12, -0.13, 0.12, marble(651), { bev: 0.016 }); b.slab(m.marble, -0.34, 0.34, 2.12, 2.24, -0.2, 0.19, marble(652), { bev: 0.02, under: true }); b.slab(m.marble, -0.22, 0.22, 1.5, 2.08, 0.115, 0.126, new THREE.Color(BLUE), { bev: 0 }); });
  lionHead(b, m.gold, MOUTH.clone().add(v3(0, 0, -0.05)), 0.17);
  b.slab(m.marble, S.x0, S.x1, 0, 0.08, S.z0, S.z1, marble(660), { bev: 0 });
  for (const s of [-1, 1]) b.slab(m.marble, s < 0 ? S.x0 - 0.09 : S.x1, s < 0 ? S.x0 : S.x1 + 0.09, 0, S.h, S.z0 - 0.09, S.z1 + 0.09, marble(662 + s), { bev: 0.014 });
  b.slab(m.marble, S.x0, S.x1, 0, S.h, S.z0 - 0.09, S.z0, marble(664), { bev: 0.014 }); for (const s of [-1, 1]) b.slab(m.marble, s < 0 ? S.x0 : VEIL + 0.09, s < 0 ? VEIL - 0.09 : S.x1, 0, S.h, S.z1, S.z1 + 0.09, marble(666 + s), { bev: 0.014 });
  drainChannel(b, m, OUT2, 0.17, 670);
  // Barrenkasten aus Eiche mit Eisenbändern
  b.within(frame(v3(BOX.x, 0, BOX.z)), () => {
    for (const s of [-1, 1]) { b.slab(m.wood, -BOX.hx, BOX.hx, 0.04, BOX.h, s * BOX.hz - 0.035, s * BOX.hz + 0.035, shade(OAK, 700 + s), { bev: 0.012 }); b.slab(m.wood, s * BOX.hx - 0.035, s * BOX.hx + 0.035, 0.04, BOX.h, -BOX.hz, BOX.hz, shade(OAK, 703 + s), { bev: 0.012 }); for (const x of [-0.26, 0.26]) b.slab(m.bronze, x - 0.035, x + 0.035, 0.04, BOX.h + 0.01, s * BOX.hz - 0.05, s * BOX.hz + 0.05, new THREE.Color(IRON_DARK), { bev: 0 }); }
    b.slab(m.wood, -BOX.hx, BOX.hx, 0, 0.08, -BOX.hz, BOX.hz, shade(OAK, 710), { bev: 0 });
    for (let k = 0; k < (b.far ? 1 : 7); k++) b.within(frame(v3(0, 0.36 + (k % 2) * 0.06, (k - 3) * 0.095), (hash01(k) - 0.5) * 0.2, 0, (hash01(k + 5) - 0.5) * 0.1), () => b.slab(m.bronze, -0.39, 0.39, 0, 0.075, b.far ? -0.05 : -0.07, b.far ? 0.62 : 0.07, shade(IRON, k, 0.1), { bev: 0.018 }));
  });
}

function buildGoods(a: Antik) {
  const { b, m } = a;
  // Handamboss, Nagelfässchen, Bleirohre, Krug
  anvil(b, m, frame(v3(-0.75, 0, 2.75), 0.35), 0.72, 0.95, 4);
  if (!b.far) tool(b, m, frame(v3(-0.55, 0.76, 2.72), 0.5, 0, Math.PI / 2 + 0.05), 'hammer', 0.5, 5);
  for (const [k, [x, z]] of ([[0.55, 3.1], [1.0, 3.3], [0.9, 2.78]] as const).entries()) b.within(frame(v3(x, 0, z)), () => {
    b.lathe(m.wood, [[0.17, 0], [0.205, 0.2], [0.18, 0.42], [0.155, 0.42], [0.155, 0.36], [0.001, 0.37]], 18, (q, i) => (i > 3 ? shade(IRON_DARK, k) : shade(OAK, 720 + k * 9 + Math.floor(q * 2.6), 0.12)));
    if (b.far) return;
    for (const y of [0.09, 0.33]) b.lathe(m.bronze, [[0.196, y - 0.02], [0.206, y], [0.196, y + 0.02]], 18, () => new THREE.Color(IRON_DARK));
    for (let i = 0; i < 26; i++) { const q = hash01(i + k * 40) * TAU, r = hash01(i + 90) * 0.12; b.beam(m.bronze, v3(Math.sin(q) * r, 0.36, Math.cos(q) * r), v3(Math.sin(q) * r + (hash01(i + 3) - 0.5) * 0.12, 0.45, Math.cos(q) * r + (hash01(i + 6) - 0.5) * 0.12), 0.012, 0.012, shade(IRON, i, 0.15), { bevel: 0 }); }
  });
  b.within(frame(v3(3.35, 0, 2.35), 0.5), () => { for (let j = 0; j < 3; j++) for (let k = 0; k < 4 - j; k++) b.within(frame(v3(0, 0.08 + j * 0.13, (k - (3 - j) / 2) * 0.155), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.045, -0.55], [0.075, -0.55], [0.075, 0.55], [0.045, 0.55], [0.04, 0.3]], b.far ? 9 : 14, (_q, i) => shade(i > 2 ? 0x4c5058 : 0x8f98a4, k + j * 5, 0.06))); });
  amphora(b, m, v3(-2.35, 0, 2.75), 0.62, 73);
  // Roheisen neben der Rutsche
  for (let k = 0; k < (b.far ? 4 : 16); k++) { const q = hash01(k * 3) * TAU, r = Math.sqrt(hash01(k * 3 + 1)) * 0.42; b.blob(m.marble, v3(-1.75 + Math.sin(q) * r, 0.1 + (1 - r / 0.42) * 0.17, 2.55 + Math.cos(q) * r), 0.15, 0.11, 0.13, shade(k % 3 ? 0x8a7468 : 0x75706e, k, 0.12), k, 0.6, 0.16, 8, 5); }
}

const camAxle = (a: Antik) => {
  const { b, m } = a, x0 = CRANK.x, x1 = WX + 0.4;
  b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => {
    b.lathe(m.wood, [[0.001, x0 + 0.1], [0.085, x0 + 0.1], [0.085, x1], [0.001, x1]], 14, (q) => shade(OAK, 800 + Math.floor(q * 2), 0.08));
    b.lathe(m.wood, [[0.085, XH - 0.24], [0.21, XH - 0.22], [0.21, XH + 0.22], [0.085, XH + 0.24]], 20, (q) => shade(OAK, 810 + Math.floor(q * 3), 0.1));
    for (const y of [XH - 0.17, XH + 0.17]) b.lathe(m.bronze, [[0.212, y - 0.03], [0.222, y - 0.02], [0.222, y + 0.02], [0.212, y + 0.03]], 20, () => new THREE.Color(IRON_DARK));
    b.lathe(m.bronze, [[0.001, x0 - 0.03], [CRANK.r + 0.08, x0 - 0.03], [CRANK.r + 0.08, x0 + 0.03], [0.001, x0 + 0.03]], 26, () => new THREE.Color(BRONZE));
  });
  for (let k = 0; k < 4; k++) { const q = (k / 4) * TAU + 1.08, p = (r: number) => v3(XH, Math.cos(q) * r, Math.sin(q) * r); b.beam(m.bronze, p(0.17), p(0.46), 0.13, 0.1, new THREE.Color(IRON), { up: v3(1, 0, 0), h1: 0.07, bevel: 0.12 }); }
  b.within(frame(v3(WX, 0, 0)), () => bucketWheel(b, m, WR, 0.46, 16, 5));
  b.within(frame(v3(x0 - 0.06, CRANK.r, 0), 0, 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, -0.06], [0.035, -0.06], [0.035, 0.06], [0.001, 0.06]], 10, () => new THREE.Color(GOLD)));
};

const bellowsPart = (s: number): NonNullable<AntikYard['moving']>[number] => ({
  name: `balg${s}`, at: v3(SEESAW.x + s * 0.36, BY, HINGE_Z), ry: Math.PI,
  build: (_t, a) => wedgeBellows(a.b, a.m, BELLOWS, 0.6, 5 + s),
  move: (o, t) => { o.scale.y = 0.43 + s * 0.36 * Math.sin(lever(t)); },
});
const cordPart = (s: number): NonNullable<AntikYard['moving']>[number] => ({
  name: `seil${s}`, at: v3(SEESAW.x + s * 0.36, 0, SEESAW.z + 0.06),
  build: (_t, a) => a.b.tube(a.m.wood, [v3(0, BY + 0.5, 0), v3(0, SEESAW.y, 0)], [0.018], new THREE.Color(0xe8c890), 6),
  move: (o, t) => { o.position.y = s * 0.36 * Math.sin(lever(t)); },
});

const S: AntikYard = {
  key: 'schmiede-1', distance: 52,
  fires: [{ at: ESSE.clone().add(v3(0.1, 0.82, 0.22)), r: 0.34, h: 0.85, light: 6 }, { at: ESSE.clone().add(v3(-0.1, 0.82, -0.25)), r: 0.3, h: 0.75 }],
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x6e5a4a), 0.45 * (1 - smoothstep(Math.hypot(x - ESSE.x, z - ESSE.z), 0.8, 1.9))); return 0.84 + 0.16 * smoothstep(Math.max(Math.abs(x - HALL.x) - HALL.hx, z - HALL.z - HALL.hz), 0.1, 0.8); }, 0.95);
    buildHall(a); buildHearth(a); buildLine(a); buildWater(a); buildGoods(a);
    paving(a.b, a.m, -2.1, 2.85, 0.45, 1.95, 0.55, 0.1, 340, (x, z) => Math.abs(x - XH) > 0.6 && !(x > SINK.x0 - 0.3 && z > 0.2 && x < SINK.x1 + 0.3));
    dressYard(t, R, rim, 50, 80, (x, z) => z > 1.9 && Math.hypot(x + 3, z - 2.6) > 0.8 && Math.hypot(x + 1.75, z - 2.55) > 0.7 && Math.hypot(x - 0.8, z - 3.1) > 0.6 && Math.hypot(x - 2.1, z - 2.2) > 0.6 && Math.hypot(x - 3.35, z - 2.35) > 0.7 || (z < -3 && Math.abs(x) > 2.4 && x < 2.4));
  },
  moving: [
    { name: 'welle', at: v3(0, AX.y, AX.z), build: (_t, a) => camAxle(a), move: (o, t) => { o.rotation.x = t * SPIN; } },
    {
      // Schwanzhammer; Ursprung = Drehzapfen
      name: 'hammer', at: PIVOT,
      build: (_t, a) => {
        const { b, m } = a, iron = new THREE.Color(IRON_DARK);
        b.beam(m.wood, v3(0, 0, -TAIL), v3(0, 0, ARM + 0.2), 0.2, 0.19, shade(OAK, 900), { w1: 0.17, h1: 0.17, bevel: 0.14 });
        b.beam(m.bronze, v3(0, -0.06, -TAIL - 0.01), v3(0, -0.06, -TAIL + 0.2), 0.23, 0.13, iron, { bevel: 0.1 });
        b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.001, -0.4], [0.05, -0.4], [0.05, 0.4], [0.001, 0.4]], 12, () => new THREE.Color(IRON)));
        if (!b.far) for (const z of [-0.45, 0.4, 0.95]) b.beam(m.bronze, v3(0, 0, z - 0.03), v3(0, 0, z + 0.03), 0.215, 0.205, iron, { bevel: 0.14 });
        b.slab(m.bronze, -0.17, 0.17, -0.3, 0.17, ARM - 0.19, ARM + 0.19, iron, { bev: 0.03, under: true });
        b.slab(m.bronze, -0.13, 0.13, -(PIVOT.y - TOP) + 0.045, -0.28, ARM - 0.15, ARM + 0.15, new THREE.Color(IRON), { bev: 0, under: true });
        b.beam(m.wood, v3(0, 0.1, ARM), v3(0, 0.24, ARM), 0.09, 0.12, shade(0xe0b070, 3), { bevel: 0.1 });
      },
      move: (o, t) => { o.rotation.x = -lift(t); },
    },
    {
      name: 'wippe', at: SEESAW,
      build: (_t, a) => { const { b, m } = a; b.beam(m.wood, v3(-0.46, 0, 0), v3(CRANK.x - SEESAW.x + 0.08, 0, 0), 0.09, 0.12, shade(OAK, 910), { bevel: 0.15 }); b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, -0.12], [0.045, -0.12], [0.045, 0.12], [0.001, 0.12]], 12, () => new THREE.Color(GOLD))); },
      move: (o, t) => { o.rotation.z = lever(t); },
    },
    {
      name: 'stange', at: v3(CRANK.x - 0.09, AX.y, AX.z),
      build: (_t, a) => { const { b, m } = a; b.beam(m.wood, v3(0, -0.05, 0), v3(0, CRANK.rod + 0.05, 0), 0.05, 0.07, shade(OAK, 915), { bevel: 0.15 }); for (const y of [0, CRANK.rod]) b.within(frame(v3(0, y, 0), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.001, -0.035], [0.055, -0.035], [0.055, 0.035], [0.001, 0.035]], 12, () => new THREE.Color(BRONZE))); },
      move: (o, t) => { const q = t * SPIN; o.position.set(0, Math.cos(q) * CRANK.r, Math.sin(q) * CRANK.r); o.rotation.x = -Math.asin((Math.sin(q) * CRANK.r) / CRANK.rod); },
    },
    bellowsPart(-1), bellowsPart(1), cordPart(-1), cordPart(1),
  ],
};

export const schmiedeModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Klumpen in der Rutsche, das Werkstück und die Rollen der Bahn. */
function work(g: THREE.Group, m: AntikMaterials, anims: Anim[]) {
  const raw = (b: Parameters<Parameters<typeof piece>[1]>[0]) => b.blob(m.marble, v3(0, 0, 0), 0.19, 0.1, 0.11, new THREE.Color(0x8a7468), 3, 0.55, 0.14, 10, 7);
  const queue = [0, 1].map(() => piece(g, raw)), hot = hotMetal(), lump = piece(g, (b) => b.blob(hot.mat, v3(0, 0, 0), 0.19, 0.1, 0.11, new THREE.Color(0x9a8478), 3, 0.55, 0.14, 10, 7)), bar = piece(g, (b) => b.slab(hot.mat, -0.5, 0.5, -0.5, 0.5, -0.5, 0.5, new THREE.Color(IRON), { bev: 0.12, under: true }));
  const geo = new THREE.CylinderGeometry(0.062, 0.062, 0.48, 10).rotateX(Math.PI / 2), tint = new Float32Array(geo.getAttribute('position').count * 3);
  for (let i = 0; i < tint.length / 3; i++) { const c = shade(i % 5 ? IRON : IRON_DARK, i, 0.05); tint.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  const xs = [...range(ESSE.x + EW + 0.02, XH - 0.42, 8), ...range(XH + 0.42, 2.8, 6)], rolls = new THREE.InstancedMesh(geo, m.bronze, xs.length), q = new THREE.Object3D();
  rolls.castShadow = true; live(rolls); g.add(rolls);
  const step = (time: number) => {
    const t = cycle(time, ROUND), k = blows(t), x = track(t, [[4.2, ESSE.x], [6.9, XH - 0.06], [LAST + 0.25, XH + 0.06], [16.5, BOX.x]]), shape = k > 0.02, h = lerp(0.19, 0.075, k), fall = clamp((t - 16.5) / 0.3, 0, 1);
    hot.set(track(t, [[0.3, 0.05], [3.8, 1], [FIRST, 0.95], [LAST, 0.62], [COOL, 0.52], [COOL + 0.7, 0.0]]));
    const y = lerp(TOP + h / 2, 0.52, fall * fall) - track(t, [[17.8, 0], [19.6, 0.16]]), up = Math.abs(x - ESSE.x) < 0.5 ? 0 : 0;
    lump.visible = !shape; bar.visible = shape;
    lump.position.set(x, y + up, ZL); bar.position.copy(lump.position);
    bar.scale.set(lerp(0.36, 0.8, k), h, lerp(0.22, 0.14, k));
    bar.rotation.z = -0.35 * Math.sin(fall * Math.PI);
    // nächster Klumpen rutscht nach
    const s = track(t, [[17.2, 0], [19.8, 1]]);
    queue[0].position.copy(chute(lerp(0.52, 1, s))); queue[1].position.copy(chute(lerp(0.02, 0.52, s)));
    if (s > 0.8) queue[0].position.y = lerp(queue[0].position.y, TOP + 0.095, (s - 0.8) / 0.2);
    for (const o of queue) o.rotation.x = 0.32 * (o === queue[0] ? 1 - smoothstep(s, 0.8, 1) : 1);
    xs.forEach((rx, i) => { q.position.set(rx, TOP - 0.062, ZL); q.rotation.z = -time * 3 + i; q.updateMatrix(); rolls.setMatrixAt(i, q.matrix); });
    rolls.instanceMatrix.needsUpdate = true;
  };
  step(0); anims.push(step);
}

/** Schmiede fürs Spiel: Werkstück, Funken, Dampf, Wasser und Rauch kommen als Effekte dazu. */
export function buildSchmiede(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), run = waterMaterial(anims, 1.4), calm = poolMaterial(anims);
  embers(g, anims, ESSE.clone().setY(0.8), EW * 2 - 0.36, EW * 2 - 0.36, 5);
  work(g, antikMaterials(kit, daylight), anims);
  sparks(g, anims, { n: 60, at: v3(XH, TOP + 0.08, ZL), dir: v3(0, 0.5, 0.15), spread: 1.5, speed: 2.9, life: 0.6, seed: 11, age: (t, h) => { const q = cycle(t, ROUND), n = Math.floor((q - FIRST) / BEAT); return n < 0 || n > 5 ? -1 : q - FIRST - n * BEAT - h * 0.03; } });
  steam(g, daylight, anims, v3(VEIL, TOP + 0.05, ZL), (t) => { const q = cycle(t, ROUND) - COOL; return q; }, { size: 0.9, height: 1.7, during: 0.8 });
  addSoftSmoke(g, daylight, anims, ESSE.clone().setY(5.3), { opacity: 0.45, size: 0.8, height: 3, tone: 0.42 });
  // Rad: Turmbecken, Rinne, Schaufeln, Trog, Gully
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), calm); o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); o.receiveShadow = true; live(o); g.add(o); };
  flat(WX - 0.42, WX + 0.42, TOWER.z - 0.42, TOWER.z + 0.42, 2.42);
  g.add(ribbon([v3(WX, 2.425, TOWER.z + 0.3), v3(WX, 2.42, TOWER.z + 0.58), v3(WX, GUTTER + 0.02, TOWER.z + 0.68), v3(WX, GUTTER, TOWER.z + 1.1), v3(WX, GUTTER, AX.z - 0.02), ...range(0.06, 1.5, 9).map((q) => v3(WX, AX.y + Math.cos(q) * (WR + 0.02), AX.z + Math.sin(q) * (WR + 0.02) + 0.02)), v3(WX, 0.6, AX.z + WR + 0.06), v3(WX, TROUGH.h - 0.06, AX.z + WR + 0.07)], (k) => (k < 0.02 ? 0.3 : 0.36), run));
  flat(TROUGH.x0, TROUGH.x1, TROUGH.z0, TROUGH.z1, TROUGH.h - 0.05);
  g.add(ribbon([v3(WX, TROUGH.h - 0.044, TROUGH.z1 - 0.14), v3(WX, TROUGH.h - 0.046, TROUGH.z1 + 0.06), OUT[0].clone().add(v3(0, 0.01, 0.1))], 0.16, run), drainWater(OUT, 0.17, run));
  // Wasservorhang über der Bahn
  g.add(ribbon(spout(MOUTH, v3(0, 0, 1), ZL - MOUTH.z + 0.06, MOUTH.y - SINK.h + 0.05, 12), (k) => 0.09 + 0.22 * Math.min(1, k * 1.6), run));
  flat(SINK.x0, SINK.x1, SINK.z0, SINK.z1, SINK.h - 0.06);
  g.add(ribbon([v3(VEIL, SINK.h - 0.054, SINK.z1 - 0.14), v3(VEIL, SINK.h - 0.056, SINK.z1 + 0.06), OUT2[0].clone().add(v3(0, 0.01, 0.08))], 0.16, run), drainWater(OUT2, 0.17, run));
  return g;
}
