// Marmorlager (Epoche 4, s_marblestore): Steinhof nach dem Vorbild der „Statio Marmorum“ von Ostia, wo Roms bunter Marmor lag. Hinten steigen im
// Halbrund drei Stufen an, geteilt in fünf Felder, je Sorte eins: gelber Giallo, grüner Cipollino, weißer Marmor, roter Porphyr, blaugrauer Bardiglio.
// Vorn steht die Steinwaage, eine riesige römische Schnellwaage: Ein Block rollt aus dem linken Torhaus, die Zange greift ihn, das Laufgewicht
// gleitet nach außen, bis sich der Balken neigt und den Block hebt. Er schwenkt hinüber, setzt auf und rollt ins rechte Torhaus.
// Füllstand: Blöcke, Platten, Säulen und Trommeln auf den Stufen. Alles in Metern (Platz 5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { FillStage } from '../../data/map';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { AntikBin, antikMaterials, BAND, BLUE, BRONZE, cypress, GOLD, lampStand, marble, OAK, RED, type AntikMaterials } from './antike';
import { antikModel, axes, buildAntikYard, crown, paving, type Antik, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { DetailModel, keepOnly } from './detail';
import { spot } from './erz';
import { cord, IRON, IRON_DARK, piece, stretch } from './esse';
import { cycle, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones, letters, ringBand } from './kultur';
import { stocked } from './lager';
import { frame, pick, pol, shade, soft, v3, type V } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';
import { STONE } from './wasserbau';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

const R = 4.85;
const rim = (a: number) => 4.5 + 0.12 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 9001) - 0.5) * 0.4;

/** Halbrund: Mitte, Winkel, Stufen [innen, außen, Höhe], Rückwand. */
const C = v3(0, 0, 0.1), A0 = Math.PI * 0.555, A1 = Math.PI * 1.445, BAYS = 5, STEPS: Array<[number, number, number]> = [[1.75, 2.72, 0.14], [2.72, 3.52, 0.56], [3.52, 4.3, 0.98]], BACK = { r0: 4.28, r1: 4.6, h: 2.35 };
const bayAt = (i: number) => lerp(A0, A1, (i + 0.5) / BAYS);
/** Marmorsorten von links nach rechts (Blick von vorn). */
const SORTS: number[][] = [[0x9fb2c6, 0x8ea3ba, 0xb0c0d0], [0xb25a4e, 0xa24a42, 0xbf6a5a], [0xfbf5e8, 0xf4ecdb, 0xfffaf0], [0x86ad8a, 0x77a07e, 0x9bbd9a], [0xecbb58, 0xe2ab48, 0xf2c870]];

/** Steinwaage: Drehpunkt, Lastarm, Block (Breite, Höhe, Länge), Rollenbahn, Torhäuser. */
const M = v3(0, 3.15, 1.55), ARM = 1.95, BW = 0.8, BH = 0.6, BL = 0.72, RAIL = 0.34, SEAT = RAIL + 0.05 + BH / 2, HOUSE = 3.52, CHAIN = 0.62;

// ── Ablauf ──────────────────────────────────────────

const T = 32, L = -Math.PI / 2, RR = -Math.PI * 1.5;
/** Richtung des Lastarms (dreht hinten herum), Neigung (+ = Last unten), Ort des Laufgewichts, Zange offen 0–1. */
const turn = (t: number) => track(t, [[9.6, L], [15.2, RR], [23.2, RR], [28.6, L]]);
const DOWN = Math.asin((M.y - (SEAT + BH / 2 + CHAIN)) / ARM), UP = DOWN - 0.3;
const lean = (t: number) => track(t, [[0, UP], [1.6, DOWN], [6.4, DOWN], [8.8, UP], [15.8, UP], [18.2, DOWN], [20.0, DOWN], [22.4, UP]]);
const slideAt = (t: number) => track(t, [[0, 1.75], [1.2, 0.75], [3.2, 0.75], [8.4, 2.3], [15.4, 2.3], [17.6, 0.95], [20.4, 0.95], [22, 1.75]]);
const open = (t: number) => track(t, [[2.0, 1], [2.9, 0], [18.8, 0], [19.6, 1]]);
const hookAt = (t: number, out = v3(0, 0, 0)) => { const a = turn(t), q = lean(t); return out.set(M.x + Math.sin(a) * Math.cos(q) * ARM, M.y - Math.sin(q) * ARM, M.z + Math.cos(a) * Math.cos(q) * ARM); };
/** Block: rollt ab Sekunde 25,5 aus dem linken Tor, hängt an der Zange, rollt ins rechte Tor. */
function blockAt(t: number): { p: V; ry: number; on: boolean } {
  if (t < 3) return { p: v3(-ARM * Math.cos(DOWN), SEAT, M.z), ry: 0, on: true };
  if (t < 18.4) return { p: hookAt(t).add(v3(0, -CHAIN - BH / 2, 0)), ry: turn(t) - L, on: true };
  const s = track(t, [[20.2, 0], [24.6, 1.75]]);
  if (t < 24.7) return { p: v3(ARM * Math.cos(DOWN) + s, SEAT, M.z), ry: -Math.PI, on: true };
  return { p: v3(lerp(-ARM * Math.cos(DOWN) - 1.75, -ARM * Math.cos(DOWN), smoothstep(t, 25.8, 31)), SEAT, M.z), ry: 0, on: t > 25.6 };
}

// ── Halbrund ────────────────────────────────────────

function buildTerrace(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, tone = (s: number) => pick(STONE, 9100 + s);
  b.within(frame(C), () => {
    for (const [i, [r0, r1, y]] of STEPS.entries()) {
      arcStones(b, m.marble, { r0, r1: r0 + 0.3, y0: i ? STEPS[i - 1][2] - 0.02 : -0.04, y1: y, a0: A0, a1: A1 }, 0.62, tone, 9110 + i * 40, { bev: 0.02 });
      arcStones(b, m.marble, { r0: r0 + 0.3, r1, y0: 0, y1: y - 0.012, a0: A0, a1: A1 }, 0.8, (s) => pick([0xd8c6a2, 0xcdb992, 0xe0d0ae], s), 9120 + i * 40, { bev: 0.01, inner: false, ends: false });
    }
    // Rückwand aus Quadern mit Gesims und Mäander, in der Mitte höher
    const rows = b.far ? 1 : 4;
    for (let j = 0; j < rows; j++) arcStones(b, m.marble, { r0: BACK.r0, r1: BACK.r1 - (j % 2) * 0.012, y0: (j * BACK.h) / rows - (j ? 0 : 0.04), y1: ((j + 1) * BACK.h) / rows, a0: A0, a1: A1 }, 0.72, tone, 9200 + j * 60, { outer: true, bev: 0.014 });
    arcStones(b, m.marble, { r0: BACK.r0 - 0.07, r1: BACK.r1 + 0.07, y0: BACK.h, y1: BACK.h + 0.12, a0: A0 - 0.015, a1: A1 + 0.015 }, 0.8, (s) => marble(s), 9400, { outer: true, bev: 0.02 });
    if (!b.far) { const n = 46; for (let i = 0; i < n; i++) { const p = lerp(A0, A1, i / n), q = lerp(A0, A1, (i + 1) / n), r = BACK.r0 - 0.006; b.band(m.paint, pol(q, r, BACK.h - 0.26), pol(p, r, BACK.h - 0.26), pol(p, r, BACK.h - 0.06), pol(q, r, BACK.h - 0.06), BAND.meander, 1.4); } ringBand(b, m, BACK.r1 + 0.006, BACK.h - 0.3, BACK.h - 0.08, BAND.meander, 46, A0, A1); }
    else for (let i = 0; i < 10; i++) { const p = lerp(A0, A1, i / 10), q = lerp(A0, A1, (i + 1) / 10), r = BACK.r0 - 0.03; b.quad(m.marble, pol(q, r, BACK.h - 0.24), pol(p, r, BACK.h - 0.24), pol(p, r, BACK.h - 0.06), pol(q, r, BACK.h - 0.06), new THREE.Color(BLUE)); }
    // Trennmauern, gestuft; am Ende je ein Pfeiler mit einer Kugel aus der Sorte
    for (let i = 0; i <= BAYS; i++) {
      const q = lerp(A0, A1, i / BAYS) + (i === 0 ? 0.03 : i === BAYS ? -0.03 : 0), w = 0.11;
      b.within(frame(v3(0, 0, 0), q), () => {
        for (const [k, [r0, r1, y]] of STEPS.entries()) { b.slab(m.marble, -w, w, k ? 0.1 : -0.04, y + 0.42, r0 + (k ? 0 : 0.12), r1, tone(i * 7 + k + 300), { bev: 0.02 }); b.slab(m.marble, -w - 0.03, w + 0.03, y + 0.42, y + 0.49, r0 + (k ? -0.03 : 0.09), r1 + (k < 2 ? 0 : 0), marble(i * 5 + k), { bev: 0.015, under: true }); }
        b.slab(m.marble, -0.17, 0.17, 0, BACK.h + 0.36, BACK.r0 - 0.12, BACK.r1 + 0.05, marble(i + 330), { bev: 0.025 }); b.slab(m.marble, -0.23, 0.23, BACK.h + 0.36, BACK.h + 0.45, BACK.r0 - 0.18, BACK.r1 + 0.11, marble(i + 340), { bev: 0.02, under: true });
        const c = SORTS[clamp(BAYS - i - (i === BAYS ? 0 : 1), 0, 4)][0];
        b.within(frame(v3(0, BACK.h + 0.45, (BACK.r0 + BACK.r1) / 2 - 0.03)), () => { b.lathe(m.gold, [[0.13, 0], [0.13, 0.03], [0.06, 0.06], [0.06, 0.09], [0.1, 0.12]], 14, () => new THREE.Color(GOLD)); b.blob(m.marble, v3(0, 0.29, 0), 0.19, 0.19, 0.19, new THREE.Color(i % 2 ? c : 0xfaf4e6), i, 1, 0, 20, 12); });
      });
    }
    // Tafel über dem weißen Marmor: hier steht, was man bekommt
    b.within(frame(v3(0, 0, -(BACK.r0 + BACK.r1) / 2)), () => {
      b.slab(m.marble, -0.98, 0.98, BACK.h + 0.12, BACK.h + 0.62, -0.13, 0.13, marble(350), { bev: 0.02 }); b.slab(m.marble, -1.06, 1.06, BACK.h + 0.62, BACK.h + 0.7, -0.2, 0.2, marble(351), { bev: 0.015, under: true });
      for (const f of [1, -1]) { const z = f * 0.137; if (f > 0) b.quad(m.marble, v3(-0.9, BACK.h + 0.19, z), v3(0.9, BACK.h + 0.19, z), v3(0.9, BACK.h + 0.55, z), v3(-0.9, BACK.h + 0.55, z), new THREE.Color(BLUE)); }
      const y = BACK.h + 0.7; for (const f of [1, -1]) { const q = [v3(-1.02, y, f * 0.15), v3(1.02, y, f * 0.15), v3(0, y + 0.36, f * 0.15)]; b.tri(m.marble, q[f > 0 ? 0 : 1], q[f > 0 ? 1 : 0], q[2], marble(352)); }
      for (const s of [-1, 1]) b.beam(m.marble, v3(s * 1.1, y + 0.01, 0), v3(0, y + 0.4, 0), 0.42, 0.07, marble(353 + s), { bevel: 0.15 });
      letters(t, 'ΜΑΡΜΑΡΟΝ', 0.22, (x, yy) => v3(x, BACK.h + 0.26 + yy, 0.146), () => v3(0, 0, 1), GOLD, { gap: 0.2 });
    });
  });
}

/** Torhaus: der Block verschwindet im Schatten; Front nach lokal +Z. */
function buildGate(a: Antik, x: number, ry: number, seed: number) {
  const { b, m } = a, X = 0.92, Z = 0.62, H = 1.75, D = 0.58, DH = 1.28, T0 = 0.17, stone = new THREE.Color(0xf0e2c4), o = { bev: 0, tile: 1.72 };
  b.within(frame(v3(x, 0, M.z), ry), () => {
    b.slab(m.marble, -X - 0.1, X + 0.1, -0.04, 0.12, -Z - 0.1, Z + 0.1, marble(seed), { bev: 0.025 });
    for (const s of [-1, 1]) { b.slab(m.ashlar, s > 0 ? X - T0 : -X, s > 0 ? X : -X + T0, 0.1, H, -Z, Z, stone, o); b.slab(m.ashlar, s > 0 ? D : -X, s > 0 ? X : -D, 0.1, H, Z - T0, Z, stone, o); }
    b.slab(m.ashlar, -X, X, 0.1, H, -Z, -Z + T0, stone, o); b.slab(m.ashlar, -D, D, DH, H, Z - T0, Z, stone, { ...o, under: true });
    b.quad(m.marble, v3(-X + T0, 0.13, -Z + 0.2), v3(X - T0, 0.13, -Z + 0.2), v3(X - T0, H, -Z + 0.2), v3(-X + T0, H, -Z + 0.2), new THREE.Color(0x2a211b));
    for (const s of [-1, 1]) { const q = [v3(s * D, 0.12, Z - T0), v3(s * D, 0.12, Z), v3(s * D, DH, Z), v3(s * D, DH, Z - T0)]; if (s > 0) q.reverse(); b.quad(m.marble, q[0], q[1], q[2], q[3], marble(seed + 4)); }
    b.slab(m.marble, -D - 0.14, D + 0.14, DH - 0.01, DH + 0.15, Z - 0.05, Z + 0.06, new THREE.Color(seed % 2 ? BLUE : RED), { bev: 0.015, under: true });
    for (const s of [-1, 1]) b.slab(m.marble, s * (D + 0.07) - 0.07, s * (D + 0.07) + 0.07, 0.12, DH, Z - 0.02, Z + 0.05, marble(seed + s), { bev: 0.012 });
    crown(b, m, { x: 0, z: 0, hx: X + 0.05, hz: Z + 0.05, y: H, k: 0.32, axesX: axes(X - 0.05, 4), axesZ: axes(Z - 0.05, 3), slope: 0.46, seed: seed + 9, tile: 0.55 });
  });
}

/** Rollenbahn vom Torhaus bis unter die Waage. */
function buildTrack(a: Antik, s: number) {
  const { b, m } = a, x0 = 1.45, x1 = HOUSE + 0.2, n = b.far ? 4 : 10;
  for (const f of [-1, 1]) { const z = M.z + f * 0.42; b.beam(m.wood, v3(s * x0, RAIL - 0.05, z), v3(s * x1, RAIL - 0.05, z), 0.1, 0.16, shade(OAK, 9500 + f + s), { bevel: 0.14 }); for (const x of [1.6, 2.35]) { b.slab(m.marble, s * x - 0.13, s * x + 0.13, -0.03, RAIL - 0.13, z - 0.12, z + 0.12, pick(STONE, x * 9 + f), { bev: 0.02 }); } }
  for (let i = 0; i < n; i++) b.within(frame(v3(s * lerp(x0 + 0.08, x1 - 0.05, i / (n - 1)), RAIL, M.z), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.4], [0.05, -0.4], [0.05, 0.4], [0.001, 0.4]], 9, (_q, k) => shade(0xd39c62, i + k, 0.08)));
  b.beam(m.wood, v3(s * (x0 - 0.05), RAIL + 0.03, M.z - 0.48), v3(s * (x0 - 0.05), RAIL + 0.03, M.z + 0.48), 0.12, 0.2, new THREE.Color(RED), { bevel: 0.15 });
}

function buildScale(a: Antik) {
  const { b, m } = a;
  b.within(frame(v3(M.x, 0, M.z)), () => {
    for (const [r, y0, y1] of [[0.72, -0.04, 0.2], [0.5, 0.2, 0.42]] as const) b.lathe(m.marble, [[r, y0], [r, y1 - 0.03], [r - 0.03, y1], [0.001, y1]], 27, (q) => marble(Math.floor(q * 1.6) + y0 * 9), 1.4);
    b.lathe(m.wood, [[0.2, 0.42], [0.17, 1.5], [0.15, M.y - 0.42], [0.001, M.y - 0.42]], 16, (q) => shade(OAK, 9600 + Math.floor(q * 2), 0.07));
    for (const y of [0.5, 1.15, 1.85, M.y - 0.5]) b.lathe(m.bronze, [[0.15, y - 0.06], [0.225, y - 0.05], [0.225, y + 0.05], [0.15, y + 0.06]], 16, () => new THREE.Color(BRONZE));
    for (let k = 0; k < 4; k++) { const q = (k + 0.5) * (Math.PI / 2); b.beam(m.wood, pol(q, 0.42, 0.36), pol(q, 0.12, 1.6), 0.1, 0.12, shade(OAK, k + 9610), { bevel: 0.15 }); }
  });
}

const LAMPS = [v3(-2.35, 0, 3.55), v3(2.35, 0, 3.55)];
const S: AntikYard = {
  key: 'marmorlager-1', distance: 60,
  fires: LAMPS.map((p) => ({ at: p.clone().setY(1.15), r: 0.15, h: 0.42, light: 4 })),
  fill: (t, a) => {
    const { b, m } = a;
    b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xa58f70), 0.4 * spot(x, z, 0, 1.2, 3.2)); }, 0.95);
    buildTerrace(t, a); buildScale(a);
    for (const s of [-1, 1]) { buildGate(a, s * (HOUSE + 0.02), (-s * Math.PI) / 2, 9700 + (s > 0 ? 1 : 0)); buildTrack(a, s); cypress(b, m, v3(s * 3.75, 0, 3.0 - 0.02), 2.3, 9720 + s * 7); }
    // Pflaster zwischen Waage und Halbrund, vorn die Einfahrt
    paving(b, m, -1.3, 1.3, -1.45, 4.3, 0.46, 0.1, 9050, (x, z) => Math.hypot(x, z - M.z) > 0.72 && (z < 0 ? Math.hypot(x, z - 0.1) < 1.75 : z < 2.7 + hash01(Math.round(x * 9) + 31) * 1.5));
    // Schlitten mit einem frisch gelieferten Block, Schreibpult mit Wachstafeln
    b.within(frame(v3(-1.95, 0, 3.0 - 0.1), 0.5), () => { for (const s of [-1, 1]) b.beam(m.wood, v3(-0.55, 0.09, s * 0.22), v3(0.6, 0.12, s * 0.22), 0.1, 0.13, shade(OAK, s + 9730), { bevel: 0.2 }); for (const x of [-0.35, 0.3]) b.beam(m.wood, v3(x, 0.18, -0.3), v3(x, 0.18, 0.3), 0.1, 0.06, shade(OAK, x + 9733), { bevel: 0.1 }); b.slab(m.marble, -0.42, 0.4, 0.21, 0.6, -0.25, 0.25, new THREE.Color(0xf6eedd), { bev: 0.03 }); for (const x of [-0.25, 0.22]) b.beam(m.wood, v3(x, 0.61, -0.26), v3(x, 0.61, 0.26), 0.04, 0.025, new THREE.Color(0xd9b076), { bevel: 0.1 }); });
    b.within(frame(v3(2.75, 0, 2.95), -0.5), () => { for (const x of [-0.3, 0.3]) for (const z of [-0.16, 0.16]) b.beam(m.wood, v3(x, 0, z), v3(x, 0.8, z), 0.05, 0.05, shade(OAK, x + z), { bevel: 0.15 }); b.slab(m.wood, -0.4, 0.4, 0.8, 0.85, -0.24, 0.24, shade(OAK, 9741), { bev: 0.01, under: true }); if (!b.far) for (const [x, q] of [[-0.18, 0.15], [0.16, -0.2]]) b.within(frame(v3(x, 0.85, 0), q), () => { b.slab(m.wood, -0.12, 0.12, 0, 0.022, -0.09, 0.09, shade(0x9c5f3a, x), { bev: 0.004 }); b.slab(m.marble, -0.1, 0.1, 0.02, 0.024, -0.07, 0.07, new THREE.Color(0x4c3a30), { bev: 0 }); }); });
    for (const p of LAMPS) lampStand(b, m, p, 1.1);
    dressYard(t, R, rim, 60, 90, (x, z) => (z > 2.7 && Math.abs(x) > 1.5 && Math.hypot(x + 1.95, z - 2.9) > 0.9 && Math.hypot(x - 2.75, z - 2.95) > 0.6) || z < -4.4 || (Math.abs(x) > 4.4 && z < 0.4));
  },
  moving: [
    {
      // Gabel auf dem Mast, dreht sich mit
      name: 'gabel', at: M,
      build: (_t, a) => {
        const { b, m } = a;
        b.lathe(m.bronze, [[0.001, -0.44], [0.24, -0.44], [0.24, -0.34], [0.12, -0.28], [0.001, -0.28]], 18, () => new THREE.Color(BRONZE));
        for (const s of [-1, 1]) { b.slab(m.bronze, s * 0.15 - 0.03, s * 0.15 + 0.03, -0.34, 0.42, -0.09, 0.09, new THREE.Color(BRONZE), { bev: 0.012, under: true }); b.within(frame(v3(s * 0.19, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, -0.03], [0.075, -0.03], [0.075, 0.03], [0.001, 0.03]], 12, () => new THREE.Color(GOLD))); }
        b.slab(m.bronze, -0.19, 0.19, 0.4, 0.48, -0.1, 0.1, new THREE.Color(BRONZE), { bev: 0.015, under: true });
        b.within(frame(v3(0, 0.48, 0)), () => b.lathe(m.gold, [[0.08, 0], [0.05, 0.05], [0.13, 0.15], [0.12, 0.27], [0.001, 0.36]], 16, () => new THREE.Color(GOLD)));
      },
      move: (o, t) => { o.rotation.y = turn(cycle(t, T)); },
    },
    {
      // Balken: kurzer Lastarm nach +Z, langer Arm mit Kerben nach −Z
      name: 'balken', at: M,
      build: (_t, a) => {
        const { b, m } = a, far = 2.62;
        b.beam(m.wood, v3(0, 0, -far), v3(0, 0, ARM + 0.12), 0.15, 0.2, new THREE.Color(0xc48a52), { w1: 0.17, h1: 0.24, bevel: 0.12 });
        for (const z of [ARM - 0.02, 0.55, -0.5]) b.slab(m.bronze, -0.1, 0.1, -0.135, 0.135, z - 0.06, z + 0.06, new THREE.Color(BRONZE), { bev: 0.01, under: true });
        b.slab(m.gold, -0.11, 0.11, -0.15, 0.15, -far - 0.06, -far + 0.05, new THREE.Color(GOLD), { bev: 0.02, under: true });
        for (let k = 0; k < (b.far ? 0 : 17); k++) b.slab(m.gold, -0.06, 0.06, 0.1, 0.118, -0.68 - k * 0.11, -0.665 - k * 0.11, new THREE.Color(k % 4 ? 0xe9cf96 : GOLD), { bev: 0 });
        b.beam(m.gold, v3(0, 0.1, 0), v3(0, 0.38, 0), 0.05, 0.02, new THREE.Color(GOLD), { w1: 0.015, bevel: 0 });
      },
      move: (o, t) => { const q = cycle(t, T); o.rotation.set(lean(q), turn(q), 0, 'YXZ'); },
    },
    {
      // Laufgewicht aus dunklem Stein an einem Bronzebügel
      name: 'gewicht', at: M,
      build: (_t, a) => {
        const { b, m } = a;
        for (const s of [-1, 1]) b.beam(m.bronze, v3(s * 0.12, 0.14, 0), v3(s * 0.12, -0.3, 0), 0.05, 0.035, new THREE.Color(BRONZE), { bevel: 0.1 }); b.slab(m.bronze, -0.145, 0.145, 0.12, 0.17, -0.05, 0.05, new THREE.Color(BRONZE), { bev: 0.01, under: true });
        b.within(frame(v3(0, -0.92, 0)), () => { b.lathe(m.marble, [[0.001, 0], [0.24, 0], [0.32, 0.12], [0.34, 0.3], [0.26, 0.5], [0.12, 0.6], [0.001, 0.62]], 24, () => new THREE.Color(0x5f6f86)); b.lathe(m.gold, [[0.325, 0.18], [0.355, 0.2], [0.355, 0.29], [0.33, 0.31]], 24, () => new THREE.Color(GOLD)); });
      },
      move: (o, t) => { const c = cycle(t, T), a = turn(c), q = lean(c), s = -slideAt(c); o.position.set(Math.sin(a) * Math.cos(q) * s, -Math.sin(q) * s, Math.cos(a) * Math.cos(q) * s); o.rotation.y = a; },
    },
  ],
};

// ── Ware ────────────────────────────────────────────

interface Lot { at: [number, number, number]; put: (b: AntikBin, m: AntikMaterials, s: number) => void }
const cube = (w: number, h: number, d: number, tones: number[]): Lot['put'] => (b, m, s) => b.slab(m.marble, -w / 2, w / 2, 0, h, -d / 2, d / 2, pick(tones, s), { bev: 0.025, tile: 1.3 });
const drum = (r: number, h: number, tones: number[]): Lot['put'] => (b, m, s) => { const c = pick(tones, s); b.lathe(m.marble, [[r - 0.02, 0], [r, 0.02], [r, h - 0.03], [r - 0.03, h], [r * 0.2, h], [r * 0.17, h - 0.03], [0.001, h - 0.03]], 22, (_q, k) => (k > 4 ? c.clone().multiplyScalar(0.6) : c), 1.2); };
/** Liegende Säule entlang X. */
const shaft = (r: number, len: number, tones: number[]): Lot['put'] => (b, m, s) => { const c = pick(tones, s); b.within(frame(v3(0, r, 0), 0, 0, Math.PI / 2), () => b.lathe(m.marble, [[0.001, -len / 2], [r * 1.12, -len / 2], [r * 1.12, -len / 2 + 0.07], [r, -len / 2 + 0.1], [r * 0.93, len / 2 - 0.09], [r * 1.04, len / 2 - 0.06], [r * 1.04, len / 2], [0.001, len / 2]], 18, () => c, 1.1)); };
/** Platte, die schräg an der Stufe hinter ihr lehnt. */
const plate = (w: number, h: number, tones: number[]): Lot['put'] => (b, m, s) => b.within(frame(v3(0, 0, 0), 0, 0.22), () => b.slab(m.marble, -w / 2, w / 2, 0, h, -0.035, 0.035, pick(tones, s), { bev: 0.01, tile: 0.9 }));

/** Alle Stücke eines Feldes, das wichtigste zuerst; x quer, r = Abstand von der Mitte, y über dem Boden. */
function lots(i: number): Lot[] {
  const tones = SORTS[i], [g, u, o] = STEPS.map((s) => s[2]), out: Lot[] = [], add = (put: Lot['put'], ...p: Array<[number, number, number]>) => p.forEach((at) => out.push({ at, put }));
  if (i === 2) {
    // weiße Quader in Pyramiden
    add(cube(0.62, 0.44, 0.5, tones), [-0.34, g, 2.3], [-0.36, u, 3.12], [0.34, u, 3.12], [-0.68, o, 3.88], [0, o, 3.88], [0.36, g, 2.3], [0.68, o, 3.88]);
    add(cube(0.6, 0.42, 0.48, tones), [0, u + 0.44, 3.12], [-0.34, o + 0.44, 3.9], [0.34, o + 0.44, 3.9], [0, g + 0.44, 2.32], [0, o + 0.86, 3.92]);
  } else if (i === 1 || i === 3) {
    if (i === 1) { add(shaft(0.17, 1.0, tones), [0, g, 2.1], [0, u, 3.0], [0, o, 3.76], [0, g, 2.46], [0, u, 3.35], [0, o, 4.11]); add(shaft(0.17, 1.15, tones), [0, u + 0.29, 3.18], [0, o + 0.29, 3.94], [0, g + 0.29, 2.28]); add(cube(0.36, 0.3, 0.3, tones), [0.72, u, 3.2], [-0.72, o, 3.9], [0.75, o, 3.9]); }
    else { for (let k = 0; k < 5; k++) for (const [r, y, w, h, x] of [[2.62, g, 0.9, 0.72, 0], [3.42, u, 1.25, 0.8, 0], [4.14, o, 1.45, 0.95, 0]]) add(plate(w - k * 0.03, h - k * 0.045, tones), [x + (hash01(k * 3 + r) - 0.5) * 0.08, y, r - 0.13 - k * 0.095]); }
  } else if (i === 0) {
    // Säulentrommeln
    add(drum(0.29, 0.36, tones), [0, g, 2.25], [-0.36, u, 3.12], [0.36, u, 3.12], [-0.62, o, 3.88], [0.02, o, 3.88], [0.64, o, 3.88]);
    add(drum(0.28, 0.35, tones), [0, g + 0.36, 2.25], [-0.36, u + 0.36, 3.12], [0.36, u + 0.36, 3.12], [0.02, o + 0.36, 3.88], [-0.62, o + 0.36, 3.88], [0.02, o + 0.71, 3.88]);
  } else {
    // gelbe Blöcke, daneben Kugeln
    add(cube(0.52, 0.36, 0.42, tones), [-0.26, g, 2.28], [-0.4, u, 3.12], [0.2, u, 3.12], [-0.6, o, 3.88], [0, o, 3.88], [0.6, o, 3.88]);
    add(cube(0.5, 0.34, 0.4, tones), [-0.1, u + 0.36, 3.12], [-0.3, o + 0.36, 3.9], [0.3, o + 0.36, 3.9], [0, o + 0.7, 3.9]);
    add((b, m, s) => b.blob(m.marble, v3(0, 0.2, 0), 0.2, 0.2, 0.2, pick(tones, s), s, 1, 0, 18, 11), [0.3, g, 2.3], [0.68, u, 3.12]);
  }
  return out;
}

function buildStock(b: AntikBin, m: AntikMaterials, fill: number) {
  b.within(frame(C), () => {
    for (let i = 0; i < BAYS; i++) {
      const all = lots(i), a = bayAt(BAYS - 1 - i);
      for (let k = 0; k < stocked(all.length, fill); k++) { const { at: [x, y, r], put } = all[k], s = 9800 + i * 40 + k; b.within(frame(pol(a, r, y).add(pol(a + Math.PI / 2, x, 0)), a + Math.PI + (hash01(s) - 0.5) * 0.06), () => put(b, m, s)); }
    }
  });
}
function stockModel(kit: BauKit, far: boolean, fill: FillStage, day?: DaylightState): THREE.Group {
  const b = new AntikBin(far);
  buildStock(b, antikMaterials(kit, day, far), fill / 100);
  return b.build();
}

export const marmorlagerModel = (kit: BauKit, far = false, fill: FillStage = 100): THREE.Group => new THREE.Group().add(antikModel(kit, far, S), stockModel(kit, far, fill));

/** Arbeitsplätze: an der Zange links, am Schreibpult, an der Rollenbahn rechts. */
export const MARMORLAGER_WORK: WorkSpot[] = [
  { at: [-1.15, 2.75], face: Math.atan2(-0.8, -1.2), job: 'setzt die Zange an den Block und führt ihn beim Anheben', path: [[-0.75, 4.2], [-1.15, 2.75]] },
  { at: [2.45, 2.42], face: Math.PI * 0.2, job: 'liest das Gewicht ab und schreibt es auf die Wachstafel', path: [[1.35, 4.1], [1.55, 2.75], [2.45, 2.42]] },
];

// ── Block, Zange, Kette ─────────────────────────────

function weigh(g: THREE.Group, m: AntikMaterials, anims: Anim[]) {
  const block = piece(g, (b) => { b.slab(m.marble, -BW / 2, BW / 2, -BH / 2, BH / 2, -BL / 2, BL / 2, new THREE.Color(0xfdf8ec), { bev: 0.03, tile: 1.4, under: true }); });
  const tongs = new THREE.Group(), dark = new THREE.Color(IRON_DARK);
  const jaws = [-1, 1].map((s) => ({ s, o: piece(tongs, (b) => { b.beam(m.bronze, v3(0, 0, 0), v3(s * (BL / 2 + 0.1), -0.34, 0), 0.06, 0.09, dark, { bevel: 0.15, up: v3(0, 0, 1) }); b.beam(m.bronze, v3(s * (BL / 2 + 0.1), -0.31, 0), v3(s * (BL / 2 + 0.03), -0.62, 0), 0.06, 0.09, new THREE.Color(IRON), { w1: 0.05, h1: 0.05, bevel: 0.15, up: v3(0, 0, 1) }); }) }));
  piece(tongs, (b) => b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, -0.08], [0.07, -0.08], [0.07, 0.08], [0.001, 0.08]], 12, () => new THREE.Color(GOLD))));
  live(tongs); g.add(tongs);
  const chain = cord(g, m.bronze, 0.026, IRON_DARK), h = v3(0, 0, 0);
  const step = (time: number) => {
    const t = cycle(time, T), q = blockAt(t), k = open(t);
    block.visible = q.on; block.position.copy(q.p); block.rotation.y = q.ry;
    hookAt(t, h);
    tongs.position.copy(h).add(v3(0, -CHAIN + 0.34, 0)); tongs.rotation.y = turn(t);
    // Greift von beiden Seiten quer zum Arm
    for (const j of jaws) j.o.rotation.z = j.s * 0.34 * k;
    stretch(chain, tongs.position.clone(), h);
  };
  step(0); anims.push(step);
}

/** Marmorlager fürs Spiel; `fill` = Füllstand des Lagers (leer, 25, 50, 75, 100 %). */
export function buildMarmorlager(kit: BauKit, daylight: DaylightState, anims: Anim[], _tier?: number, _age?: number, fill: FillStage = 100): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), key = 'marmorlager-ware-', stock = new DetailModel(kit, key + fill, (far) => stockModel(kit, far, fill, daylight), 60);
  keepOnly(kit, key, key + fill);
  live(stock); g.add(stock);
  weigh(g, antikMaterials(kit, daylight), anims);
  return g;
}
