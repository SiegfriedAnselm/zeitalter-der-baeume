// Marmorbruch (Epoche 4, r_marble): ein graugrüner Berg, in den die Steinbrecher weiße, rechtwinklige Stufen geschnitten haben. Davor geht eine
// echte Grube in die Tiefe, unten steht türkises Wasser. Aus einem Stollen in der Grubenwand rollt ein Block. Der Schwenkkran hebt ihn ohne Muskelkraft:
// Von einem Aquädukt läuft Wasser in einen Eimer am anderen Seilende, er sinkt und zieht den Block hoch. Der Ausleger schwenkt, über dem
// Becken läuft der Eimer leer, der Block setzt auf die Rollenbahn auf und fährt in die Werkhalle.
// Im Fels liegt ein unfertiger Kouros wie auf Naxos. Alles in Metern (Platz 10 m Radius), Vorderseite +Z, Grubensohle bei y = −3,3.
import * as THREE from 'three';
import { landHole } from '../boden';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { antikMaterials, BLUE, BRONZE, column, cypress, figure, GOLD, marble, OAK, RED } from './antike';
import { antikModel, axes, buildAntikYard, crown, drainChannel, drainWater, pool, stoneBasin, type Antik, type AntikYard } from './antikhof';
import { massif, onMassif, peak, terrace, type Massif } from './bergwerk';
import { noise3, spot, tunnel } from './erz';
import { cord, IRON_DARK, piece, stretch, tool } from './esse';
import { chips, ladder, rubble } from './fels';
import { cycle, poolMaterial, ribbon, sheet, streamMaterial, track, waterMaterial } from './fliessen';
import { hash01, type BauKit } from './kit';
import { bush, fir } from './natur';
import { frame, pick, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep, clamp } = THREE.MathUtils;

const R = 9.9;
const rim = (a: number) => 9.3 + 0.2 * Math.sin(a * 4 + 1.1) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 5001) - 0.5) * 0.7;
const WHITE = [0xf4f0e8, 0xe9e4da, 0xfaf7f0, 0xdedbd4, 0xefe8dc], FACE = [0xf0ebe0, 0xe2dccf, 0xd5d3cd, 0xe9dcc4, 0xc9c8c4, 0xf4f0e8, 0xdccdb0], FLOOR = [0xb3a58c, 0xa6987f, 0xbfb197, 0x9c8f7a];

/** Grube: Rechteck, Sohle, Wasser, Sims vor dem Stollen; `HOLE` = Loch im Gelände. */
const PX0 = -2.8, PX1 = 2.6, PZ0 = -2.2, PZ1 = 2.4, DEEP = -3.3, WATER = -2.55, LEDGE = -1.75, LEDGE_Z = -0.35, HOLE = v3(-0.1, 0, 0.1), HOLE_R = 3.62, FLOOR_R = 4.35, FY = 0.07;
/** Geschnittene Stufen: Höhe je Feld von 1,5 m, erste Zeile vorn; null = gewachsener Fels. */
const CELL = 1.5, GX = -7.5, GZ = -2.4, STEP: Array<Array<number | null>> = [
  [4.5, 3.0, 1.5, 0, 0, 0, 0, 1.5],
  [6.0, 4.5, 4.5, 3.0, 1.5, 1.5, 1.5, 3.0],
  [null, 7.5, 6.0, 4.5, 4.5, 3.0, 3.0, 4.5],
  [null, null, null, 7.5, 6.0, 4.5, 4.5, null],
];
const cellAt = (x: number, z: number): number | null => { const i = Math.floor((x - GX) / CELL), j = Math.floor((GZ - z) / CELL); return STEP[j]?.[i] ?? null; };

/** Kran: Mastfuß, Ausleger, hinterer Arm; Aufnehmen über dem Sims, Absetzen auf der Bahn. */
const K = v3(3.9, 0, 1.0), JIB = 4.0, BACK = 1.9, ARM = 6.35, PICK = v3(0.5, 0, -1.1), DOWN = v3(1.8, 0, 4.4), A_PICK = Math.atan2(PICK.x - K.x, PICK.z - K.z), A_DOWN = Math.atan2(DOWN.x - K.x, DOWN.z - K.z);
const reach = (a: number, r: number, y: number) => v3(K.x + Math.sin(a) * r, y, K.z + Math.cos(a) * r);
const FILL = reach(A_PICK, -BACK, 0), EMPTY = reach(A_DOWN, -BACK, 0);
/** Block: Breite, Höhe, Länge; Halle und Rollenbahn. */
const BW = 1.0, BH = 0.85, BL = 1.3, HALL = v3(-6.25, 0, 3.95), DOOR = v3(HALL.x + 1.25, 0, HALL.z), WAY = v3(DOOR.x - DOWN.x, 0, DOOR.z - DOWN.z), WAY_L = WAY.length(), WAY_RY = Math.atan2(WAY.x, WAY.z), RAIL = 0.42;
WAY.normalize();
/** Aquädukt: Wasserweg vom Berg bis über den Eimer. */
const DUCT = [v3(8.15, 5.62, -3.3), v3(7.35, 5.56, -0.9), v3(6.6, 5.5, 1.35), v3(FILL.x + 0.42, 5.46, FILL.z - 0.02)];
const WASTE = v3(7.55, 0, 3.1), BR = 0.72;

// ── Ablauf ──────────────────────────────────────────

const T = 32, LOWB = LEDGE + 0.14 + BH / 2, HIGHB = 2.0, SETB = RAIL + 0.07 + BH / 2, ROPE = 3.35;
/** Höhe der Zangenmitte, Winkel des Auslegers, Zange offen 0–1, Eimer voll 0–1. */
const hook = (u: number) => track(u, [[0, 0.3], [4.2, 0.3], [5.6, LOWB], [9.8, LOWB], [14, HIGHB], [18.6, HIGHB], [22.2, SETB], [23.4, SETB], [24.6, SETB + 0.75], [30, SETB + 0.75], [32, 0.3]]);
const swing = (u: number) => track(u, [[14, A_PICK], [18.6, A_DOWN], [24.6, A_DOWN], [29.6, A_PICK]]);
const open = (u: number) => track(u, [[5.6, 1], [6.2, 0], [22.6, 0], [23.4, 1]]);
const full = (u: number) => track(u, [[6.2, 0], [9.8, 1], [18.8, 1], [22.4, 0]]);
/** Block: Weg im Stollen, dann am Haken, dann auf der Bahn. */
function blockAt(u: number): { p: V; ry: number } {
  if (u < 6) return { p: v3(PICK.x, LOWB, lerp(-4.6, PICK.z, smoothstep(u, 0, 4.4))), ry: 0 };
  if (u < 22.6) { const a = swing(u); return { p: reach(a, JIB, hook(u)), ry: lerp(0, WAY_RY + Math.PI, clamp((a - A_PICK) / (A_DOWN - A_PICK), 0, 1)) }; }
  const s = track(u, [[23.4, 0], [31.6, WAY_L + 1.35]]);
  return { p: v3(DOWN.x, SETB, DOWN.z).addScaledVector(WAY, s), ry: WAY_RY + Math.PI };
}

// ── Berg und Stufen ─────────────────────────────────

const HILL: Massif = {
  c: v3(-0.6, 0, -5.6), R, seed: 5010, rough: 0.55, sharp: 0.8, mesh: [156, 54],
  height: (x, z) => {
    let h = Math.max(peak(x, z, -5.6, -5.4, 4.7, 8.6, 2.4), peak(x, z, -1.6, -8.4, 3.6, 8.2, 2.4), peak(x, z, 3.4, -8.2, 3.4, 6.4, 2.4), peak(x, z, 7.7, -4.2, 2.7, 5.9, 2.6), peak(x, z, -8.0, -1.0, 2.2, 3.8, 2.2), peak(x, z, 6.0, -6.4, 2.6, 5.2, 2.2), -1);
    h = terrace(h + (soft(x * 0.9 + 30, z * 0.9 + 30, 5005) - 0.5) * 0.9, 1.2, 0.45);
    const c = cellAt(x, z);
    if (c !== null) h = -1;
    else if (z > GZ && x > GX && x < GX + CELL * 8) h = Math.min(h, x < -6 ? h : -1);
    return h * smoothstep(R - 0.15 - Math.hypot(x, z), 0, 0.6);
  },
  color: (p, up, mid) => {
    const c = new THREE.Color([0x9aa097, 0xa9aca2, 0x8b9288, 0xb6b6ab][Math.floor(hash01(Math.round(mid.x * 29) + Math.round(mid.y * 17) * 7 + Math.round(mid.z * 23) * 3) * 4)]).multiplyScalar(0.92 + 0.2 * noise3(p, 0.8, 5014));
    return c.lerp(new THREE.Color(hash01(Math.round(mid.x * 5)) > 0.5 ? 0x7f9a4e : 0x93a75a), 0.92 * smoothstep(up, 0.62, 0.86) * smoothstep(noise3(p, 0.7, 5024), 0.36, 0.5));
  },
};

/** Ein Marmorfeld: sichtbare Lagen als einzelne Blöcke, mit Fugen, grauen Adern und Bohrrillen. */
function buildSteps(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, h = (i: number, j: number) => (j < 0 ? 0 : STEP[j]?.[i] ?? Math.max(0, HILL.height(GX + (i + 0.5) * CELL, GZ - (j + 0.5) * CELL) - 1.5));
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
    const top = STEP[j][i];
    if (!top) continue;
    const near = Math.min(...[h(i, j - 1), h(i, j + 1), h(i - 1, j), h(i + 1, j)]), x0 = GX + i * CELL, z1 = GZ - j * CELL, layers = Math.round(top / CELL), first = Math.min(layers - 1, Math.max(0, Math.floor(near / CELL + 0.01)));
    for (let k = first; k < layers; k++) {
      const s = 5100 + i * 31 + j * 7 + k * 101, g = b.far ? 0 : 0.012, fx = b.far ? 0 : hash01(s) * 0.2, y0 = k * CELL, y1 = y0 + CELL, tint = pick(FACE, s).multiplyScalar(0.94 + 0.1 * hash01(s + 11));
      // obere Lage: Staub und Tritte machen die Trittfläche matter
      b.slab(m.marble, x0 + g, x0 + CELL - g, y0 + (k ? g : -0.05), y1, z1 - CELL, z1 - fx, tint, { bev: 0.035, tile: 2.2 });
      if (k === layers - 1) b.quad(m.marble, v3(x0 + 0.05, y1 + 0.008, z1 - fx - 0.05), v3(x0 + CELL - 0.05, y1 + 0.008, z1 - fx - 0.05), v3(x0 + CELL - 0.05, y1 + 0.008, z1 - CELL), v3(x0 + 0.05, y1 + 0.008, z1 - CELL), pick([0xc9c0ae, 0xbdb4a2, 0xd2c9b7], s + 3), 2.2);
      if (b.far) continue;
      // Bohrrillen vorn, eine schräge Ader
      if (hash01(s + 5) > 0.35) for (let q = 0; q < 6; q++) b.beam(m.marble, v3(x0 + 0.16 + q * 0.235, y1 - 0.06, z1 - fx + 0.002), v3(x0 + 0.16 + q * 0.235, y1 - 0.45 - hash01(s + q) * 0.75, z1 - fx + 0.002), 0.026, 0.012, new THREE.Color(0xa9a59c), { bevel: 0 });
      const v0 = hash01(s + 7), v1 = hash01(s + 8), pts = range(0, 1, 6).map((q) => v3(x0 + 0.02 + q * (CELL - 0.04), y0 + 0.1 + lerp(v0, v1, q) * 1.2 + 0.08 * Math.sin(q * 9 + s), z1 - fx));
      b.tube(m.marble, pts, [0.004, 0.016, 0.01, 0.018, 0.012, 0.014, 0.004], new THREE.Color(0x9aa0a4), 4);
    }
  }
  // Lose Blöcke auf den Stufen, Keile in einer angefangenen Fuge
  for (const [i, [x, y, z, w, hh, q]] of ([[-0.6, 1.5, -4.6, 1.0, 0.7, 0.2], [2.3, 1.5, -4.7, 0.9, 0.55, -0.3], [-2.2, 3.0, -4.7, 0.8, 0.6, 0.5], [0.8, 3.0, -6.2, 1.0, 0.75, -0.2], [-5.2, 4.5, -4.7, 0.9, 0.6, 0.3]] as const).entries()) b.within(frame(v3(x, y, z), q), () => b.slab(m.marble, -w / 2, w / 2, 0.01, hh, -0.4, 0.4, pick(WHITE, i + 5300), { bev: 0.03 }));
  for (let k = 0; k < (b.far ? 0 : 5); k++) b.beam(m.bronze, v3(-3.0 + 0.2 + k * 0.28, 3.0, -3.98), v3(-3.0 + 0.2 + k * 0.28, 3.22, -3.98), 0.05, 0.09, new THREE.Color(IRON_DARK), { w1: 0.08, h1: 0.12, bevel: 0.15 });
  ladder(t, a.x, v3(-1.0, 0.05, -2.9), v3(-1.0, 1.75, -3.82), v3(1, 0, 0), 5310, 0.26);
  ladder(t, a.x, v3(-2.55, 1.5, -4.55), v3(-3.02, 3.25, -4.55), v3(0, 0, 1), 5320, 0.26);
  ladder(t, a.x, v3(1.6, 1.5, -4.75), v3(1.6, 3.3, -5.38), v3(1, 0, 0), 5330, 0.26);
}

function buildPit(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, dim = (y: number) => lerp(0.9, 0.55, clamp(-y / 3.2, 0, 1)), n = b.far ? 2 : 6;
  // Wände aus gesägten Lagen; der Stollen in der Rückwand bleibt frei
  const wall = (p: V, q: V, y0: number, y1: number, s: number) => { for (let i = 0; i < n; i++) { const c0 = p.clone().lerp(q, i / n), c1 = p.clone().lerp(q, (i + 1) / n), rows = b.far ? 1 : Math.max(1, Math.round((y1 - y0) / 0.8)); for (let j = 0; j < rows; j++) { const l = lerp(y0, y1, j / rows), h = lerp(y0, y1, (j + 1) / rows); b.quad(m.marble, c0.clone().setY(l), c1.clone().setY(l), c1.clone().setY(h), c0.clone().setY(h), pick(WHITE, s + i * 7 + j * 13).multiplyScalar(dim((l + h) / 2)), 2.2); if (!b.far && j) b.beam(m.marble, c0.clone().setY(l), c1.clone().setY(l), 0.02, 0.018, new THREE.Color(0x8b8a84), { bevel: 0 }); } } };
  const G0 = PICK.x - 0.78, G1 = PICK.x + 0.78, GH = LEDGE + 1.45;
  wall(v3(PX0, 0, PZ1), v3(PX0, 0, PZ0), DEEP, FY, 5400); wall(v3(PX1, 0, PZ0), v3(PX1, 0, PZ1), DEEP, FY, 5440); wall(v3(PX1, 0, PZ1), v3(PX0, 0, PZ1), DEEP, FY, 5480);
  wall(v3(PX0, 0, PZ0), v3(G0, 0, PZ0), DEEP, FY, 5520); wall(v3(G1, 0, PZ0), v3(PX1, 0, PZ0), DEEP, FY, 5560); wall(v3(G0, 0, PZ0), v3(G1, 0, PZ0), GH, FY, 5600);
  b.quad(m.marble, v3(PX0, DEEP, PZ1), v3(PX1, DEEP, PZ1), v3(PX1, DEEP, PZ0), v3(PX0, DEEP, PZ0), new THREE.Color(0x7fa8a2), 2.2);
  // Sims vor dem Stollen und Stufen an der linken Wand
  b.slab(m.marble, PX0, PX1, DEEP, LEDGE, PZ0, LEDGE_Z, new THREE.Color(0xb5ab99), { bev: 0.04, tile: 2.2 });
  b.slab(m.marble, PX0, PX0 + 0.85, DEEP, LEDGE + 0.8, LEDGE_Z - 0.2, PZ1 - 1.2, new THREE.Color(0xb0a794), { bev: 0.04, tile: 2.2 });
  b.slab(m.marble, PX0, PX0 + 1.3, DEEP, WATER + 0.25, PZ1 - 1.2, PZ1, new THREE.Color(0xb9b8ae), { bev: 0.04, tile: 2.2 });
  b.within(frame(v3(PICK.x, LEDGE, PZ0)), () => {
    tunnel(t, 0.78, 1.45, 0, -3.1, 0xd8d2c6, a.x, 5610);
    for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.88, 0, 0.06), v3(s * 0.88, 1.5, 0.06), 0.18, 0.18, shade(OAK, s + 5620), { bevel: 0.15 }); b.beam(m.wood, v3(-1.08, 1.56, 0.06), v3(1.08, 1.56, 0.06), 0.2, 0.2, shade(OAK, 5623), { bevel: 0.15 });
    for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.36, 0.035, -2.8), v3(s * 0.36, 0.035, 1.7), 0.1, 0.07, shade(OAK, s + 5624), { bevel: 0.1 });
    for (let k = 0; k < (b.far ? 3 : 8); k++) b.within(frame(v3(0, 0.1, -1.4 + k * 0.42), 0, 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.55], [0.045, -0.55], [0.045, 0.55], [0.001, 0.55]], b.far ? 4 : 9, (_q, i) => shade(0xc8935a, k + i, 0.08)));
  });
  ladder(t, a.x, v3(PX0 + 1.15, LEDGE, -1.4), v3(PX0 + 0.12, 0.45, -1.4), v3(0, 0, 1), 5630, 0.27);
  // Arbeitsboden zwischen Grube und Gelände: schließt das Loch ganz
  const corner = (x: number, z: number) => Math.atan2(x - HOLE.x, z - HOLE.z), as = [...range(0, TAU, b.far ? 16 : 56), ...[corner(PX0, PZ0), corner(PX1, PZ0), corner(PX0, PZ1), corner(PX1, PZ1)].map((q) => (q + TAU) % TAU)].sort((p, q) => p - q);
  const edge = (q: number) => { const s = Math.sin(q), c = Math.cos(q); return Math.min(s > 1e-6 ? (PX1 - HOLE.x) / s : s < -1e-6 ? (PX0 - HOLE.x) / s : 99, c > 1e-6 ? (PZ1 - HOLE.z) / c : c < -1e-6 ? (PZ0 - HOLE.z) / c : 99); };
  b.grid(m.marble, as, b.far ? [0, 1, 2] : [0, 0.25, 0.5, 0.75, 1, 2], (q, k) => { const r = k > 1 ? FLOOR_R + 0.12 : lerp(edge(q), FLOOR_R, k), p = v3(HOLE.x + Math.sin(q) * r, k > 1 ? -0.06 : FY, HOLE.z + Math.cos(q) * r); return { p, uv: [p.x / 2.2, p.z / 2.2], c: new THREE.Color(FLOOR[0]).lerp(new THREE.Color(FLOOR[3]), soft(p.x * 1.3 + 20, p.z * 1.3 + 20, 5640)) }; }, { closed: true, flip: true });
  // Kante aus Balken, damit nichts in die Grube rollt
  for (const [p, q] of [[v3(PX0 - 0.1, 0.14, PZ0 + 1.3), v3(PX0 - 0.1, 0.14, PZ1 + 0.15)], [v3(PX0 - 0.15, 0.14, PZ1 + 0.1), v3(PX1 + 0.15, 0.14, PZ1 + 0.1)], [v3(PX1 + 0.1, 0.14, PZ1 + 0.15), v3(PX1 + 0.1, 0.14, PZ0 - 0.1)]] as const) b.beam(m.wood, p, q, 0.17, 0.16, shade(OAK, p.x + 5650), { bevel: 0.15 });
}

// ── Kran, Aquädukt, Bahn, Halle ─────────────────────

function buildCrane(a: Antik) {
  const { b, m } = a;
  b.within(frame(v3(0, 0, 0)), () => {
    b.lathe(m.wood, [[0.001, 0.32], [0.2, 0.32], [0.16, ARM + 0.9], [0.001, ARM + 0.95]], b.far ? 7 : 16, (q) => shade(OAK, 5700 + Math.floor(q * 2), 0.08));
    for (const y of [0.55, 2.4, 4.2, ARM - 0.3, ARM + 0.45]) b.lathe(m.bronze, [[0.17, y - 0.06], [0.215, y - 0.05], [0.215, y + 0.05], [0.17, y + 0.06]], b.far ? 7 : 16, () => new THREE.Color(BRONZE));
    b.lathe(m.gold, [[0.14, ARM + 0.92], [0.1, ARM + 1.0], [0.15, ARM + 1.12], [0.001, ARM + 1.28]], 12, () => new THREE.Color(GOLD));
    // Ausleger aus zwei Balken, Streben, Zugstangen
    for (const s of [-1, 1]) {
      b.beam(m.wood, v3(s * 0.2, ARM, -BACK - 0.25), v3(s * 0.2, ARM, JIB + 0.25), 0.14, 0.24, s > 0 ? shade(OAK, 5710) : shade(OAK, 5713), { bevel: 0.12 });
      b.beam(m.wood, v3(s * 0.12, 4.15, 0.1), v3(s * 0.18, ARM - 0.08, 2.5), 0.13, 0.16, shade(OAK, s + 5715), { bevel: 0.15 });
      b.beam(m.wood, v3(s * 0.12, 4.9, -0.1), v3(s * 0.18, ARM - 0.08, -1.3), 0.12, 0.14, shade(OAK, s + 5718), { bevel: 0.15 });
      b.beam(m.bronze, v3(s * 0.06, ARM + 0.86, 0), v3(s * 0.2, ARM + 0.1, JIB), 0.035, 0.035, new THREE.Color(IRON_DARK), { bevel: 0 }); b.beam(m.bronze, v3(s * 0.06, ARM + 0.86, 0), v3(s * 0.2, ARM + 0.1, -BACK), 0.035, 0.035, new THREE.Color(IRON_DARK), { bevel: 0 });
    }
    for (const z of [-BACK - 0.2, -0.7, 1.3, 2.6, JIB + 0.2]) b.beam(m.wood, v3(-0.32, ARM, z), v3(0.32, ARM, z), 0.12, 0.14, z > JIB || z < -BACK ? new THREE.Color(RED) : shade(OAK, z + 5720), { bevel: 0.15 });
    b.beam(m.wood, v3(0, ARM + 0.21, -BACK + 0.12), v3(0, ARM + 0.21, JIB - 0.12), 0.05, 0.03, new THREE.Color(0xe8c890), { bevel: 0.1 });
    for (const z of [-BACK, JIB]) b.within(frame(v3(0, ARM + 0.02, z), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.001, -0.07], [0.21, -0.07], [0.17, 0], [0.21, 0.07], [0.001, 0.07]], b.far ? 8 : 20, (_q, k) => new THREE.Color(k === 2 ? 0x8a5c30 : BRONZE)));
  });
}
function buildFoot(a: Antik) {
  const { b, m } = a;
  b.within(frame(K), () => { for (const [r, y0, y1] of [[1.0, 0, 0.2], [0.72, 0.2, 0.4]] as const) b.lathe(m.marble, [[r, y0], [r, y1 - 0.03], [r - 0.03, y1], [0.001, y1]], b.far ? 9 : 24, (q) => marble(Math.floor(q * 1.6) + y0 * 9), 1.4); b.lathe(m.bronze, [[0.34, 0.4], [0.34, 0.5], [0.24, 0.52], [0.2, 0.5]], 20, () => new THREE.Color(BRONZE)); });
}

function buildDuct(a: Antik) {
  const { b, m } = a, W = 0.36;
  // Rinne auf Bogenpfeilern aus Marmor
  for (let i = 0; i < 2; i++) {
    const p = DUCT[i], q = DUCT[i + 1], L = p.distanceTo(q), c = p.clone().lerp(q, 0.5);
    b.within(frame(v3(c.x, 0, c.z), Math.atan2(q.x - p.x, q.z - p.z)), () => {
      const y = c.y, r = L / 2 - 0.34, spring = y - 0.45 - r, n = b.far ? 5 : 13;
      b.slab(m.marble, -W, W, y - 0.22, y - 0.09, -L / 2 - 0.02, L / 2 + 0.02, marble(i + 5740), { bev: 0.015, under: true });
      for (const s of [-1, 1]) { b.slab(m.marble, s * W - 0.07, s * W + 0.07, y - 0.09, y + 0.16, -L / 2, L / 2, marble(i + s + 5742), { bev: 0.015 }); }
      // Bogenscheibe: Keilsteine und Zwickel, vorn und hinten
      for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const q0 = (k / n) * Math.PI, q1 = ((k + 1) / n) * Math.PI, P = (e: number, rr: number) => v3(s * W * 0.86, spring + Math.sin(e) * rr, -Math.cos(e) * rr), O = (e: number) => v3(s * W * 0.86, y - 0.22, -Math.cos(e) * (L / 2)), A = [P(q0, r), P(q1, r), O(q1), O(q0)]; if (s < 0) A.reverse(); b.quad(m.marble, A[1], A[0], A[3], A[2], pick([0xf1e8d6, 0xe6dcc8, 0xf6efe0], k + i * 7 + 5750), 1.4); if (s > 0) b.quad(m.marble, v3(-W * 0.86, P(q0, r).y, P(q0, r).z), v3(-W * 0.86, P(q1, r).y, P(q1, r).z), P(q1, r), P(q0, r), marble(k), 1.4, [0, 0], [0.7, 0.7]); }
    });
  }
  for (const [i, p] of [DUCT[1], DUCT[2]].entries()) b.within(frame(v3(p.x, 0, p.z), 0.32), () => { const h = 3.9, k = b.far ? 1 : 7; b.slab(m.marble, -0.5, 0.5, 0, 0.3, -0.5, 0.5, marble(i + 5770), { bev: 0.03 }); for (let j = 0; j < k; j++) b.slab(m.marble, -0.35, 0.35, 0.3 + (j * (h + 0.95)) / k, 0.3 + ((j + 1) * (h + 0.95)) / k - (b.far ? 0 : 0.01), -0.35, 0.35, pick([0xf1e8d6, 0xe2d8c4, 0xf6efe0], i * 9 + j + 5772), { bev: 0.02 }); });
  // Holzschnauze über dem Eimer und Überlauf an der anderen Seite
  const spoutBox = (p: V, q: V, w: number) => { const d = q.clone().sub(p).setY(0).normalize(), s = v3(d.z, 0, -d.x); b.beam(m.wood, p.clone().add(v3(0, -0.12, 0)), q.clone().add(v3(0, -0.12, 0)), w + 0.1, 0.05, shade(OAK, p.x), { bevel: 0.05 }); for (const f of [-1, 1]) b.beam(m.wood, p.clone().addScaledVector(s, f * (w / 2 + 0.02)).add(v3(0, 0.0, 0)), q.clone().addScaledVector(s, f * (w / 2 + 0.02)).add(v3(0, 0.0, 0)), 0.05, 0.22, shade(OAK, f + p.z), { bevel: 0.1 }); };
  spoutBox(DUCT[2].clone().add(v3(-0.3, 0, 0.08)), DUCT[3], 0.34); spoutBox(DUCT[2].clone().add(v3(0.12, 0, 0.3)), v3(WASTE.x - 0.3, 5.4, WASTE.z - 0.65), 0.26);
  stoneBasin(b, m, v3(WASTE.x, 0, WASTE.z), BR, 0.46, 5790); stoneBasin(b, m, v3(EMPTY.x, 0, EMPTY.z), 0.8, 0.5, 5793);
  drainChannel(b, m, DRAIN_A, 0.22, 5795); drainChannel(b, m, DRAIN_B, 0.22, 5798);
}
const DRAIN_A = [v3(WASTE.x - 0.35, 0.3, WASTE.z + 0.66), v3(WASTE.x - 0.5, 0.12, WASTE.z + 0.95), v3(WASTE.x - 1.05, 0.1, WASTE.z + 1.95)];
const DRAIN_B = [v3(EMPTY.x + 0.65, 0.32, EMPTY.z - 0.5), v3(EMPTY.x + 0.92, 0.12, EMPTY.z - 0.7), v3(EMPTY.x + 1.75, 0.1, EMPTY.z - 1.3)];

const ROLLS = 15, rollAt = (i: number) => v3(DOWN.x, RAIL, DOWN.z).addScaledVector(WAY, -0.5 + (i / (ROLLS - 1)) * (WAY_L + 0.4));
function buildTrack(a: Antik) {
  const { b, m } = a, side = v3(WAY.z, 0, -WAY.x), p = v3(DOWN.x, 0, DOWN.z).addScaledVector(WAY, -0.85), q = v3(DOWN.x, 0, DOWN.z).addScaledVector(WAY, WAY_L + 0.1);
  for (const s of [-1, 1]) { b.beam(m.wood, p.clone().addScaledVector(side, s * 0.62).setY(RAIL - 0.04), q.clone().addScaledVector(side, s * 0.62).setY(RAIL - 0.04), 0.15, 0.2, shade(OAK, s + 5800), { bevel: 0.12 }); for (let i = 0; i < (b.far ? 4 : 8); i++) { const c = p.clone().lerp(q, (i + 0.4) / (b.far ? 4 : 8)).addScaledVector(side, s * 0.62); b.slab(m.marble, c.x - 0.17, c.x + 0.17, 0, RAIL - 0.14, c.z - 0.15, c.z + 0.15, marble(i + s + 5803), { bev: 0.02 }); } }
  b.beam(m.wood, p.clone().addScaledVector(side, -0.75).setY(RAIL + 0.1), p.clone().addScaledVector(side, 0.75).setY(RAIL + 0.1), 0.16, 0.22, new THREE.Color(RED), { bevel: 0.15 });
}

function buildHall(a: Antik) {
  const { b, m } = a, X = 1.22, Z = 1.28, H = 2.5, stone = new THREE.Color(0xe6dac2), D = 0.85, DH = 1.95;
  b.within(frame(HALL), () => {
    b.slab(m.marble, -X - 0.16, X + 0.16, -0.05, 0.14, -Z - 0.16, Z + 0.16, marble(5820), { bev: 0.03 });
    for (const s of [-1, 1]) b.slab(m.ashlar, -X, X, 0.1, H, s > 0 ? Z - 0.2 : -Z, s > 0 ? Z : -Z + 0.2, stone, { bev: 0, tile: 1.72 });
    b.slab(m.ashlar, -X, -X + 0.2, 0.1, H, -Z, Z, stone, { bev: 0, tile: 1.72 });
    for (const s of [-1, 1]) b.slab(m.ashlar, X - 0.2, X, 0.1, H, s > 0 ? D : -Z, s > 0 ? Z : -D, stone, { bev: 0, tile: 1.72 });
    b.slab(m.ashlar, X - 0.2, X, DH, H, -D, D, stone, { bev: 0, tile: 1.72, under: true });
    b.slab(m.marble, X - 0.24, X + 0.08, DH - 0.02, DH + 0.2, -D - 0.2, D + 0.2, new THREE.Color(BLUE), { bev: 0.02, under: true });
    // Innen dunkel: Der Block verschwindet im Schatten
    b.quad(m.marble, v3(0.1, 0.14, D + 0.3), v3(0.1, 0.14, -D - 0.3), v3(0.1, H, -D - 0.3), v3(0.1, H, D + 0.3), new THREE.Color(0x0d0b0a));
    for (const s of [-1, 1]) { const q = [v3(0.1, 0.14, s * (D + 0.02)), v3(X, 0.14, s * (D + 0.02)), v3(X, H, s * (D + 0.02)), v3(0.1, H, s * (D + 0.02))]; if (s > 0) q.reverse(); b.quad(m.marble, q[0], q[1], q[2], q[3], new THREE.Color(0x3a332c)); }
    b.quad(m.marble, v3(0.1, DH + 0.1, D), v3(0.1, DH + 0.1, -D), v3(X, DH + 0.1, -D), v3(X, DH + 0.1, D), new THREE.Color(0x201b17));
    for (const s of [-1, 1]) column(b, m, X + 0.34, s * (Z - 0.12), 0.0, H, 0.15, 5830 + s, 16);
    b.within(frame(v3(0.2, 0, 0), Math.PI / 2), () => crown(b, m, { x: 0, z: 0, hx: Z + 0.06, hz: X + 0.3, y: H, k: 0.4, axesX: axes(Z - 0.12, 5), axesZ: axes(X, 5), slope: 0.44, seed: 86, tile: 0.46, relief: () => { if (!b.far) b.within(frame(v3(0, 0.45, 0.06)), () => { for (const s of [-1, 1]) tool(b, m, frame(v3(s * 0.36, 0.4, s * 0.02), 0, 0, -s * 0.8), 'hammer', 1.0, 5840 + s); }); } }));
  });
}

/** Unfertiger Kouros: liegt halb im Block, daneben das Bett, aus dem er gehauen wird. */
function buildKouros(a: Antik) {
  const { b, m } = a, stone = new THREE.Color(0xf3eee4);
  b.within(frame(v3(-5.6, 0, 0.55), 0.14), () => {
    b.slab(m.marble, -2.0, 2.0, -0.05, 0.42, -0.85, 0.85, new THREE.Color(0xcdc7ba), { bev: 0.05, tile: 2.2 });
    b.slab(m.marble, -1.8, 1.75, 0.42, 0.66, -0.62, 0.62, new THREE.Color(0xe4dfd4), { bev: 0.05, tile: 2.2 });
    // Kopf nach links; auf dem Rücken, Blick nach oben
    b.within(frame(v3(1.66, 0.76, 0), 0).multiply(frame(v3(0, 0, 0), 0, 0, Math.PI / 2)).multiply(frame(v3(0, 0, 0), Math.PI / 2)), () => figure(b, frame(v3(0, 0, 0)), 3.3, 5850, { skin: stone, robe: stone, cloak: new THREE.Color(0xe6e0d4), hair: new THREE.Color(0xddd6c8), skinMat: m.marble, robeMat: m.marble, pose: 'bowl' }));
    for (const s of [-1, 1]) tool(b, m, frame(v3(s * 0.9, 1.0, 0.72), 0, s * 0.2), 'hammer', 0.6, 5860 + s);
  });
}

function buildYard(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a;
  // Säulentrommeln: fertig, halb gehauen, noch im Block
  const drum = (x: number, z: number, y: number, r: number, h: number, s: number) => b.within(frame(v3(x, y, z), s), () => { b.lathe(m.marble, [[r, 0], [r, h - 0.03], [r - 0.03, h], [0.001, h]], b.far ? 9 : 40, (q, k) => pick(WHITE, 5880 + s).multiplyScalar(k > 1 ? 0.92 : 0.93 + 0.09 * Math.cos(q * 20)), 1.6); b.lathe(m.bronze, [[0.05, h], [0.05, h + 0.02], [0.001, h + 0.02]], 8, () => new THREE.Color(0x6d6a64)); });
  drum(4.7, 5.4, 0, 0.52, 0.72, 1); drum(4.7, 5.4, 0.74, 0.5, 0.7, 2); drum(3.3, 6.5, 0, 0.52, 0.72, 3); drum(5.75, 4.55, 0, 0.5, 0.45, 4);
  b.within(frame(v3(1.75, 0, 6.9), 0.25), () => { b.slab(m.marble, -0.65, 0.65, 0, 0.5, -0.6, 0.6, pick(WHITE, 5890), { bev: 0.04, tile: 2.2 }); b.lathe(m.marble, [[0.52, 0.5], [0.52, 0.95], [0.49, 0.98], [0.001, 0.98]], b.far ? 9 : 32, () => pick(WHITE, 5891), 1.6); });
  // Fertige Quader neben der Halle, mit Zeichen
  b.within(frame(v3(-2.7, 0, 6.6), -0.12), () => { for (const s of [-1, 1]) b.beam(m.wood, v3(-1.5, 0.06, s * 0.3), v3(1.5, 0.06, s * 0.3), 0.12, 0.12, shade(OAK, s + 5900), { bevel: 0.15 }); for (const [j, n] of [3, 2].entries()) for (let k = 0; k < n; k++) b.within(frame(v3((k - (n - 1) / 2) * 0.98, 0.12 + j * 0.62, 0), (hash01(j * 5 + k) - 0.5) * 0.08), () => { b.slab(m.marble, -0.46, 0.46, 0, 0.6, -0.42, 0.42, pick(WHITE, 5903 + j * 3 + k), { bev: 0.025, tile: 2.2 }); if (!b.far) b.slab(m.marble, -0.12, 0.12, 0.2, 0.4, 0.42, 0.426, new THREE.Color(k % 2 ? RED : BLUE), { bev: 0 }); }); });
  b.within(frame(v3(-0.2, 0, 6.1), 0.2), () => { for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.75, 0, 0), v3(s * 0.75, 1.35, 0), 0.11, 0.11, shade(OAK, s + 5910), { bevel: 0.15 }); b.beam(m.wood, v3(-0.9, 1.25, 0), v3(0.9, 1.25, 0), 0.09, 0.09, shade(OAK, 5913), { bevel: 0.15 }); for (let k = 0; k < 5; k++) tool(b, m, frame(v3(-0.6 + k * 0.3, 1.22, 0.07)), (['hammer', 'pick', 'saw'] as const)[k % 3], 0.95, 5915 + k); });
  rubble(t, v3(5.6, 0, 7.0), 0.9, 0.5, 44, 5920, [0xe9e4da, 0xcfcabf, 0xbdb8ac]); rubble(t, v3(4.6, 0, -2.0), 0.7, 0.4, 30, 5960, [0xe9e4da, 0xcfcabf, 0xbdb8ac]);
  chips(t, 190, (i) => { const q = hash01(i + 5031) * TAU, r = 3.4 + hash01(i + 5032) * 4.4, p = v3(Math.sin(q) * r, FY + 0.005, 0.6 + Math.cos(q) * r); return p.z < -2 || Math.hypot(p.x, p.z) > 9 ? null : p.setY(Math.hypot(p.x - HOLE.x, p.z - HOLE.z) < FLOOR_R ? FY + 0.01 : 0.01); }, 5970, 0.05, WHITE);
}

function buildGreen(t: UrzeitBuilder, a: Antik) {
  const on = (x: number, z: number) => onMassif(HILL, x, z).add(v3(0, -0.15, 0));
  for (const [i, [x, z, h]] of ([[-7.9, -4.6, 2.2], [-6.6, -5.8, 1.9], [3.6, -8.1, 2.5], [7.0, -5.4, 2.3]] as const).entries()) cypress(a.b, a.m, on(x, z), h, 6000 + i * 9);
  fir(t, on(-8.6, -2.6), 2.5, 0.9, 6050); fir(t, on(5.4, -7.3), 2.5, 0.9, 6070); fir(t, on(-0.6, -8.7), 1.9, 0.8, 6090);
  for (const [i, [x, z, s]] of ([[-8.5, 0.4, 0.6], [-7.7, 1.0, 0.45], [8.9, -2.6, 0.55], [6.0, -4.4, 0.55], [5.6, -3.2, 0.5], [-7.2, -3.0, 0.45]] as const).entries()) bush(t, on(x, z).setY(Math.max(-0.05, on(x, z).y)), s, s, 6100 + i * 40, { leaves: t.hi ? 230 : 0 });
  for (let i = 0; i < 130; i += t.hi ? 1 : 9) { const x = (hash01(i * 3 + 5041) - 0.5) * 18, z = -9 + hash01(i * 3 + 5042) * 9, p = onMassif(HILL, x, z), q = onMassif(HILL, x + 0.3, z + 0.2); if (p.y < 0.5 || cellAt(x, z) !== null || Math.abs(p.y - q.y) > 0.3 || Math.hypot(x, z) > R - 0.4) continue; a.b.within(frame(v3(0, p.y - 0.04, 0)), () => tuft(t.b, t.m.parts, p.x, p.z, 0.2 + hash01(i) * 0.15, i)); }
}

const FIRES = [v3(-4.35, 0, 5.75), v3(3.0, 0, 3.35)];
const S: AntikYard = {
  key: 'marmorbruch-1', distance: 70,
  fires: FIRES.map((p) => ({ at: p.clone().setY(1.28), r: 0.2, h: 0.6, light: 4 })),
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xa8987e), 0.6 * spot(x, z, 0, 1, 8.5)); }, 0.75, (x, z) => smoothstep(Math.hypot(x - HOLE.x, z - HOLE.z), HOLE_R + 0.3, HOLE_R + 0.6) * (1 + 0.5 * spot(x, z, 0, 3, 6)));
    massif(t, HILL); buildSteps(t, a); buildPit(t, a); buildFoot(a); buildDuct(a); buildTrack(a); buildHall(a); buildKouros(a); buildYard(t, a); buildGreen(t, a);
    for (const f of FIRES) a.b.within(frame(f), () => { const { b, m } = a; b.slab(m.marble, -0.2, 0.2, 0, 0.12, -0.2, 0.2, marble(7), { bev: 0.015 }); b.tube(m.bronze, [v3(0, 0.1, 0), v3(0, 1.1, 0)], [0.05, 0.035], new THREE.Color(BRONZE), 9); b.lathe(m.bronze, [[0.04, 1.08], [0.18, 1.16], [0.25, 1.27], [0.23, 1.28], [0.001, 1.2]], 18, () => new THREE.Color(BRONZE)); });
    dressYard(t, R, rim, 130, 130, (x, z) => z > 0 && Math.hypot(x, z) < R - 0.1 && Math.hypot(x - HOLE.x, z - HOLE.z) > FLOOR_R + 0.3 && !(z > 3 && z < 5.2 && x < 2.8) && Math.hypot(x + 5.6, z - 0.5) > 2.2 && Math.hypot(x - 4.8, z - 5.6) > 1.6 && Math.hypot(x + 2.7, z - 6.6) > 1.6);
  },
  moving: [{ name: 'kran', at: K, build: (_t, a) => buildCrane(a), move: (o, t) => { o.rotation.y = swing(cycle(t, T)); } }],
};

export const marmorbruchModel = (kit: BauKit, far = false): THREE.Group => { const g = antikModel(kit, far, S), o = g.getObjectByName('kran'); if (o) o.rotation.y = A_PICK; return g; };

/** Marmorbruch fürs Spiel: Block, Zange, Eimer und Seile laufen nach einem Zeitplan; das Gelände bekommt über der Grube ein Loch. */
export function buildMarmorbruch(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), hole = landHole(HOLE, HOLE_R), m = antikMaterials(kit), run = waterMaterial(anims, 1.1), calm = poolMaterial(anims), lagoon = poolMaterial(anims, 0x4fb3a6);
  live(hole);
  const lake = sheet([[PX0, LEDGE_Z], [PX1, LEDGE_Z], [PX1, PZ1], [PX0, PZ1]], lagoon);
  lake.position.y = WATER;
  g.add(hole, lake);
  // Aquädukt: Wasser quillt aus dem Berg, der Überlauf plätschert ständig ins Becken
  const surf = DUCT.map((p) => p.clone().add(v3(0, 0.03, 0))), over = v3(WASTE.x - 0.3, 5.36, WASTE.z - 0.65);
  g.add(ribbon([surf[0].clone().add(v3(0.15, 0.02, -0.45)), ...surf.slice(0, 3), surf[2].clone().add(v3(0.05, -0.02, 0.32)), over, ...range(0.1, 1, 6).map((k) => v3(lerp(over.x, WASTE.x - 0.05, k), lerp(5.36, 0.4, k * k), lerp(over.z, WASTE.z - 0.1, k)))], (k) => (k < 0.42 ? 0.56 : 0.24), run));
  for (const [c, r, y, d] of [[v3(WASTE.x, 0, WASTE.z), BR, 0.39, DRAIN_A], [v3(EMPTY.x, 0, EMPTY.z), 0.8, 0.42, DRAIN_B]] as const) {
    const o = d[0].clone().sub(c).setY(0).normalize();
    g.add(pool(r * 0.86, y, c, calm), ribbon([c.clone().addScaledVector(o, r * 0.82).setY(y + 0.01), c.clone().addScaledVector(o, r * 0.97).setY(y + 0.085), c.clone().addScaledVector(o, r * 1.12).setY(y + 0.02), d[1].clone().add(v3(0, 0.03, 0)).addScaledVector(o, -0.05)], 0.21, run), drainWater(d.slice(1), 0.22, run));
  }
  // Schieber über dem Eimer: Wasser läuft nur, solange der Eimer darunter hängt und sich füllt
  const pourIn = streamMaterial(anims, 0x7a9ea4, 3), pourOut = streamMaterial(anims, 0x7a9ea4, 3), lip = DUCT[3].clone().add(v3(0, 0.0, 0));
  g.add(ribbon([surf[2].clone().add(v3(-0.25, 0.01, 0.1)), lip, v3(FILL.x + 0.2, 5.3, FILL.z), v3(FILL.x + 0.08, 4.85, FILL.z), v3(FILL.x + 0.03, ROPE - LOWB - 0.25, FILL.z)], 0.3, pourIn.mat));
  const jetOut = new THREE.Group(), leak = ribbon([v3(0, 0, 0.02), v3(0, -0.2, 0.05), v3(0, -1, 0.05)], 0.22, pourOut.mat);
  jetOut.add(leak); jetOut.position.set(EMPTY.x, 0, EMPTY.z); live(jetOut); g.add(jetOut);
  // Bewegte Stücke: Block, Zange, Eimer mit Wasserspiegel, Seile, Rollen
  const block = piece(g, (b) => { b.slab(m.marble, -BW / 2, BW / 2, -BH / 2, BH / 2, -BL / 2, BL / 2, new THREE.Color(0xf6f2ea), { bev: 0.035, tile: 2.2, under: true }); for (const z of [-0.3, 0.3]) b.beam(m.wood, v3(-BW / 2 - 0.01, BH / 2 + 0.012, z), v3(BW / 2 + 0.01, BH / 2 + 0.012, z), 0.05, 0.03, new THREE.Color(0xe8c890), { bevel: 0.1 }); b.slab(m.marble, -0.14, 0.14, -0.1, 0.16, BL / 2, BL / 2 + 0.006, new THREE.Color(RED), { bev: 0 }); });
  const tongs = new THREE.Group(), jaws = [-1, 1].map((s) => { const o = piece(tongs, (b) => { b.beam(m.bronze, v3(0, 0, 0), v3(s * (BW / 2 + 0.1), -0.55, 0), 0.07, 0.1, new THREE.Color(IRON_DARK), { bevel: 0.15 }); b.beam(m.bronze, v3(s * (BW / 2 + 0.1), -0.52, 0), v3(s * (BW / 2 + 0.06), -0.98, 0), 0.07, 0.1, new THREE.Color(IRON_DARK), { bevel: 0.15 }); b.beam(m.bronze, v3(s * (BW / 2 + 0.09), -0.95, 0), v3(s * (BW / 2 - 0.01), -0.98, 0), 0.07, 0.12, new THREE.Color(BRONZE), { bevel: 0.15 }); b.beam(m.bronze, v3(0, 0, 0), v3(-s * 0.26, 0.3, 0), 0.06, 0.08, new THREE.Color(IRON_DARK), { bevel: 0.15 }); }); return { o, s }; });
  piece(tongs, (b) => { b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, -0.09], [0.08, -0.09], [0.08, 0.09], [0.001, 0.09]], 12, () => new THREE.Color(BRONZE))); b.beam(m.wood, v3(-0.27, 0.32, 0), v3(0, 0.62, 0), 0.03, 0.03, new THREE.Color(0xe8c890), { bevel: 0 }); b.beam(m.wood, v3(0.27, 0.32, 0), v3(0, 0.62, 0), 0.03, 0.03, new THREE.Color(0xe8c890), { bevel: 0 }); });
  live(tongs); g.add(tongs);
  const bucket = piece(g, (b) => {
    b.lathe(m.wood, [[0.001, -0.42], [0.34, -0.42], [0.43, 0.42], [0.38, 0.42], [0.3, -0.36], [0.001, -0.36]], 20, (q) => shade(OAK, 6300 + Math.floor(q * 3), 0.14));
    for (const [y, r] of [[-0.28, 0.365], [0.25, 0.42]] as const) b.lathe(m.bronze, [[r, y - 0.035], [r + 0.02, y - 0.03], [r + 0.026, y + 0.035], [r + 0.006, y + 0.04]], 20, () => new THREE.Color(BRONZE));
    for (const s of [-1, 1]) b.beam(m.bronze, v3(s * 0.4, 0.38, 0), v3(0, 0.95, 0), 0.03, 0.03, new THREE.Color(IRON_DARK), { bevel: 0 });
  }), brim = pool(0.37, 0, v3(0, 0, 0), calm), ropeA = cord(g, m.wood, 0.03), ropeB = cord(g, m.wood, 0.03);
  bucket.add(brim);
  const rolls = range(0, ROLLS - 1, ROLLS - 1).map((i) => { const o = piece(g, (b) => { b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => { b.lathe(m.wood, [[0.001, -0.6], [0.065, -0.6], [0.065, 0.6], [0.001, 0.6]], 10, (q) => shade(0xc8935a, i + Math.floor(q * 2), 0.12)); for (const s of [-1, 1]) b.lathe(m.bronze, [[0.068, s * 0.5 - 0.04], [0.072, s * 0.5], [0.068, s * 0.5 + 0.04]], 10, () => new THREE.Color(BRONZE)); }); }), p = rollAt(i); o.position.copy(p); o.rotation.order = 'YXZ'; o.rotation.y = WAY_RY; return { o, s: p.sub(DOWN).setY(0).dot(WAY) }; });
  const step = (t: number) => {
    const u = cycle(t, T), a = swing(u), y = hook(u), tip = reach(a, JIB, ARM - 0.17), back = reach(a, -BACK, ARM - 0.17), q = blockAt(u), by = ROPE - y, w = full(u);
    block.position.copy(q.p); block.rotation.y = q.ry;
    const top = y + 0.52;
    tongs.position.set(tip.x, top, tip.z); tongs.rotation.y = u > 5 && u < 23.4 ? q.ry : lerp(0, WAY_RY + Math.PI, clamp((a - A_PICK) / (A_DOWN - A_PICK), 0, 1));
    for (const j of jaws) j.o.rotation.z = j.s * 0.3 * open(u);
    stretch(ropeA, v3(tip.x, top + 0.6, tip.z), tip);
    bucket.position.set(back.x, by, back.z); brim.position.y = lerp(-0.34, 0.33, w); brim.scale.setScalar(lerp(0.82, 1, w)); brim.visible = w > 0.02;
    stretch(ropeB, v3(back.x, by + 0.93, back.z), back);
    pourIn.set(u < 6 ? -2 : (u - 6) * 4, u > 9.4 ? (u - 9.4) * 4 : -1); if (u > 11) pourIn.set(-2);
    const f = Math.max(0.05, by - 0.42 - 0.42);
    jetOut.position.y = by - 0.42; jetOut.scale.y = f; jetOut.visible = u > 18.9 && u < 22.3; pourOut.set(9);
    // Rollen drehen sich, solange der Block darüberfährt
    const s = q.p.clone().sub(DOWN).setY(0).dot(WAY);
    for (const r of rolls) r.o.rotation.x = u > 23.4 ? clamp(s + BL / 2 - r.s, 0, BL) / 0.065 : 0;
  };
  step(0);
  anims.push(step);
  return g;
}
