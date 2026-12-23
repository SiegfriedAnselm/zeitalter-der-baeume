// Siederei (Epoche 4, s_potash): Pottasche aus Holzasche. Auf einer gemauerten Terrasse stehen drei Bottiche voll Asche. Aus der Zisterne läuft
// Wasser durch ein Bleirohr darüber, unten rinnt braune Lauge heraus und durch eine Rinne in die eiserne Pfanne über dem Feuer. Die Lauge kocht
// ein, weiße Pottasche bleibt zurück. Dann hebt die Winde die Pfanne hinten an: Sie kippt über ihre vordere Kante, die Brocken rutschen über
// eine Rutsche in den Kasten. Die leere Pfanne senkt sich und es beginnt von vorn. Alles in Metern (Platz 4,5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { amphora, antikMaterials, BLUE, BRONZE, lampStand, marble, OAK } from './antike';
import { antikModel, buildAntikYard, paving, stoneWall, type Antik, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { tileRoof } from './bronze';
import { addSoftSmoke } from './effekte';
import { spot } from './erz';
import { coalBed, cord, embers, IRON, IRON_DARK, steam, stretch, swarm } from './esse';
import { crustMaterial, cycle, jet, poolMaterial, ribbon, sheet, streamMaterial, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones } from './kultur';
import { saltHeap } from './salz';
import { frame, pick, range, shade, soft, TAU, v3, type V } from './teile';
import { basket, dressYard, firewood, yard, type UrzeitBuilder } from './urzeit';
import { STONE } from './wasserbau';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

const R = 4.4;
const rim = (a: number) => 4.08 + 0.1 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 9001) - 0.5) * 0.4;
const ROSE = 0xf3c9a4, ASH = 0xbdb8b2, ASH_WET = 0x77706a, LEAD = 0x9aa4ae, LYE = 0xb06a1c, TIMBER = 0x8f5a36;
/** Terrasse mit den Bottichen: Mitte der Bottiche, Radius, Höhe. */
const TER = { x0: -2.75, x1: 0.55, z0: -2.75, z1: -1.2, h: 1.5 }, VATS = [-2.2, -1.1, 0], VZ = -1.92, VR = 0.47, VH = 0.86, FLOOR = TER.h + 0.12;
const TANK = v3(1.08, 0, -2.25), PIPE_Y = 2.92;
/** Pfanne: Drehpunkt ist die vordere Kante. Halbmesser, Tiefe, Kugelradius. */
const LIP = v3(0.95, 1.15, 1.0), PR = 0.78, PD = 0.38, SR = (PR * PR + PD * PD) / (2 * PD), bowl = (r: number) => -PD + SR - Math.sqrt(Math.max(0, SR * SR - r * r));
const FIRE = v3(LIP.x, 0, LIP.z - PR), BEAM = v3(LIP.x, 3.3, LIP.z - 0.62), POST = 1.1, DRUM = v3(LIP.x + POST + 0.2, 1.25, BEAM.z), DRUM_R = 0.13;
const CHUTE = [v3(LIP.x, LIP.y - 0.06, LIP.z + 0.06), v3(LIP.x, 0.56, LIP.z + 0.9)], BOX = v3(LIP.x, 0, LIP.z + 1.22);
/** Rinne: an der Terrasse entlang, dann nach vorn bis kurz vor den Pfannenrand. */
const GUTTER = [v3(-2.45, 1.53, -0.95), v3(0.62, 1.44, -0.95), v3(0.62, 1.42, -0.62)];
const HOUSE = { x0: 1.75, x1: 3.5, z0: -2.75, z1: -0.75, h: 2.6, ridge: 3.35 };

// ── Ablauf ──────────────────────────────────────────

const T = 32;
const tilt = (t: number) => track(t, [[23, 0], [25.6, 1], [27.4, 1], [30.2, 0]]) * 1.5;
/** Lauge in der Pfanne (Höhe über dem Boden), Pottasche, Nässe der Asche. */
const level = (t: number) => track(t, [[4.6, 0], [12.5, 0.29], [14, 0.29], [21.5, 0.02], [22, 0]]);
const crust = (t: number) => track(t, [[14.5, 0], [21.8, 1]]);
const wet = (t: number) => track(t, [[0.5, 0], [4, 1], [13, 1], [26, 0]]);

// ── Terrasse, Bottiche, Zisterne ────────────────────

function vat(a: Antik, x: number, seed: number) {
  const { b, m } = a;
  for (const s of [-1, 1]) b.block(m.wood, x + s * 0.24, TER.h + 0.06, VZ, 0.12, 0.12, 0.86, shade(OAK, seed + s), 'z', 0.1);
  b.within(frame(v3(x, FLOOR, VZ)), () => {
    const n = 16;
    if (b.far) b.lathe(m.wood, [[VR - 0.05, 0], [VR, VH], [VR - 0.05, VH], [VR - 0.06, VH - 0.16]], 10, () => new THREE.Color(TIMBER));
    else for (let i = 0; i < n; i++) { const w = ((TAU * VR) / n) * 0.99; b.within(frame(v3(0, 0, 0), (i / n) * TAU), () => b.beam(m.wood, v3(0, 0, VR - 0.07), v3(0, VH + hash01(seed + i) * 0.02, VR - 0.02), w, 0.05, shade(TIMBER, seed + i, 0.14), { up: v3(0, 0, 1), bevel: 0.08 })); }
    for (const y of [0.13, 0.62]) { const r = lerp(VR - 0.045, VR + 0.005, y / VH); b.lathe(m.bronze, [[r, y], [r + 0.018, y + 0.005], [r + 0.02, y + 0.065], [r + 0.003, y + 0.07]], b.far ? 10 : 26, () => new THREE.Color(IRON_DARK)); }
    b.lathe(m.clay, [[VR - 0.05, 0.05], [0.001, 0.04]], 10, () => new THREE.Color(ASH));
  });
  // Auslauf bis über die Rinne
  b.beam(m.wood, v3(x, FLOOR + 0.13, VZ + VR - 0.08), v3(x, FLOOR + 0.07, -0.97), 0.1, 0.08, shade(OAK, seed + 9), { bevel: 0.25 });
}

function buildTerrace(a: Antik) {
  const { b, m, bronze } = a, L = TER.x1 - TER.x0, xc = (TER.x0 + TER.x1) / 2, D = TER.z1 - TER.z0, zc = (TER.z0 + TER.z1) / 2, wall = { plaster: 0xf0dcb8, T: 0.24 };
  // Vorn drei Nischen mit Vorrat, seitlich und hinten geschlossen
  b.within(frame(v3(xc, 0, TER.z1)), () => stoneWall(a, L, TER.h, VATS.map((x) => ({ x: x - xc, y: 0.1, w: 0.72, h: 0.95, open: true })), 9010, wall));
  b.within(frame(v3(xc, 0, TER.z0), Math.PI), () => stoneWall(a, L, TER.h, [], 9014, wall));
  for (const s of [-1, 1]) b.within(frame(v3(s < 0 ? TER.x0 : TER.x1, 0, zc), (s * Math.PI) / 2), () => stoneWall(a, D, TER.h, [], 9016 + s, wall));
  for (const [i, x] of VATS.entries()) {
    const z = TER.z1 - 0.7, q = (p: V, u: V, v: V, w: V, c: number) => b.quad(bronze.plaster, p, u, v, w, new THREE.Color(c));
    q(v3(x - 0.4, 0, z), v3(x + 0.4, 0, z), v3(x + 0.4, 1.15, z), v3(x - 0.4, 1.15, z), 0x8d6f50);
    for (const s of [-1, 1]) { const e = [v3(x + s * 0.4, 0, z), v3(x + s * 0.4, 0, TER.z1 - 0.2), v3(x + s * 0.4, 1.15, TER.z1 - 0.2), v3(x + s * 0.4, 1.15, z)]; if (s < 0) q(e[0], e[1], e[2], e[3], 0x9c7c5a); else q(e[1], e[0], e[3], e[2], 0x9c7c5a); }
    b.slab(m.marble, x - 0.4, x + 0.4, 0, 0.12, z, TER.z1 - 0.1, pick(STONE, i), { bev: 0 });
    // Scheite, dahinter dunkel
    if (i !== 1) for (let j = 0; j < 3; j++) for (let k = 0; k < 3 - (j === 2 ? 1 : 0); k++) b.within(frame(v3(x - 0.22 + k * 0.21 + (j % 2) * 0.05, 0.22 + j * 0.18, z + 0.24), 0, Math.PI / 2, k), () => b.lathe(m.wood, [[0.001, -0.22], [0.09, -0.22], [0.1, -0.2], [0.1, 0.2], [0.09, 0.22], [0.001, 0.22]], b.far ? 5 : 10, (_q, u) => shade(u < 2 || u > 3 ? 0xe6c08a : 0x9a7452, u + j * 3 + k)));
    else for (const s of [-1, 1]) amphora(b, m, v3(x + s * 0.17, 0.12, z + 0.26), 0.62, 9020 + s);
  }
  b.slab(m.marble, TER.x0 - 0.08, TER.x1 + 0.08, TER.h - 0.06, TER.h + 0.03, TER.z0 - 0.08, TER.z1 + 0.1, marble(9022), { bev: 0.02, under: true });
  paving(b, m, TER.x0, TER.x1, TER.z0, TER.z1, 0.5, TER.h + 0.045, 9023);
  // Treppe zu den Bottichen
  const n = 6; for (let i = 0; i < n; i++) b.slab(m.marble, TER.x0 - (n - i) * 0.19, TER.x0 + 0.02 - (n - i - 1) * 0.19, -0.04, ((i + 1) / (n + 0.6)) * TER.h, -2.35, -1.5, pick(STONE, i + 9025), { bev: 0.015 });
  for (const [i, x] of VATS.entries()) vat(a, x, 9030 + i * 20);
}

function buildWater(a: Antik) {
  const { b, m } = a, w = 0.42, lead = new THREE.Color(LEAD), n = b.far ? 1 : 6;
  // Zisterne auf einem Pfeiler
  for (let j = 0; j < n; j++) b.slab(m.marble, TANK.x - 0.34, TANK.x + 0.34, lerp(-0.04, 2.55, j / n), lerp(-0.04, 2.55, (j + 1) / n) - 0.004, TANK.z - 0.34, TANK.z + 0.34, pick(STONE, j + 9100), { bev: 0.02 });
  b.slab(m.marble, TANK.x - w - 0.06, TANK.x + w + 0.06, 2.55, 2.68, TANK.z - w - 0.06, TANK.z + w + 0.06, marble(9107), { bev: 0.02, under: true });
  for (const s of [-1, 1]) { b.slab(m.marble, TANK.x + s * (w - 0.05) - 0.06, TANK.x + s * (w - 0.05) + 0.06, 2.68, 3.2, TANK.z - w, TANK.z + w, marble(s + 9110), { bev: 0.015 }); b.slab(m.marble, TANK.x - w + 0.1, TANK.x + w - 0.1, 2.68, 3.19, TANK.z + s * (w - 0.05) - 0.055, TANK.z + s * (w - 0.05) + 0.055, marble(s + 9113), { bev: 0.015 }); }
  // Bleirohr auf Gabeln, über jedem Bottich ein Hahn
  b.tube(m.bronze, [v3(TANK.x - w + 0.04, PIPE_Y, VZ), v3(0.4, PIPE_Y, VZ), v3(-1.1, PIPE_Y - 0.02, VZ), v3(-2.42, PIPE_Y - 0.04, VZ)], [0.055], lead, 10);
  for (const x of [0.36, -0.55, -1.65, -2.6]) b.beam(m.wood, v3(x, TER.h, VZ + 0.02), v3(x, PIPE_Y - 0.03, VZ + 0.02), 0.08, 0.08, shade(OAK, x + 9120), { bevel: 0.15 });
  for (const x of VATS) { b.tube(m.bronze, [v3(x, PIPE_Y - 0.02, VZ), v3(x, PIPE_Y - 0.02, VZ + 0.09), v3(x, PIPE_Y - 0.14, VZ + 0.12)], [0.03], new THREE.Color(BRONZE), 8); b.block(m.bronze, x, PIPE_Y + 0.09, VZ, 0.14, 0.025, 0.03, new THREE.Color(BRONZE), 'x', 0.1); b.block(m.bronze, x, PIPE_Y + 0.05, VZ, 0.025, 0.09, 0.025, new THREE.Color(BRONZE), 'y', 0.1); }
  // Rinne
  for (let i = 1; i < GUTTER.length; i++) {
    const p = GUTTER[i - 1], q = GUTTER[i], side = v3(q.z - p.z, 0, p.x - q.x).normalize(), at = (e: V, k: number, y: number) => e.clone().addScaledVector(side, k).add(v3(0, y, 0));
    b.beam(m.wood, at(p, 0, -0.05), at(q, 0, -0.05), 0.22, 0.045, shade(TIMBER, i + 9130), { bevel: 0.08 });
    for (const s of [-1, 1]) { const e = i === 1 && s === -1 ? q.clone().add(v3(-0.1, 0, 0)) : q; b.beam(m.wood, at(p, s * 0.11, 0.01), at(e, s * 0.11, 0.01), 0.035, 0.15, shade(OAK, i + s + 9133), { bevel: 0.12 }); }
  }
  for (const x of [-2.3, -1.65, -0.55, 0.42]) b.beam(m.wood, v3(x, 1.12, TER.z1 + 0.01), v3(x, 1.4 + (x < 0 ? 0.03 : 0), -0.92), 0.07, 0.07, shade(OAK, x + 9140), { bevel: 0.15 });
}

// ── Feuer, Pfannenlager, Winde, Rutsche ─────────────

function buildFire(a: Antik, t: UrzeitBuilder) {
  const { b, m } = a, wood = (s: number) => shade(TIMBER, 9200 + s, 0.1), iron = new THREE.Color(IRON_DARK);
  b.within(frame(FIRE), () => {
    // Herdring, vorn unter der Rutsche und seitlich offen fürs Schüren
    const tone = (s: number) => pick(STONE, s).lerp(new THREE.Color(0x4a3c34), 0.25);
    arcStones(b, m.marble, { r0: 0.66, r1: 0.92, y0: -0.03, y1: 0.24, a0: 0.9, a1: TAU - 0.9 }, 0.36, tone, 9210, { outer: true, bev: 0.025, ends: true });
    arcStones(b, m.marble, { r0: 0.68, r1: 0.9, y0: 0.24, y1: 0.46, a0: 1.9, a1: TAU - 1.9 }, 0.34, tone, 9230, { outer: true, bev: 0.025, ends: true });
    // zwei Steine tragen die Pfanne hinten
    for (const s of [-1, 1]) b.slab(m.marble, s * 0.42 - 0.12, s * 0.42 + 0.12, 0, LIP.y + bowl(0.54) - 0.05, -0.68, -0.46, tone(s), { bev: 0.02 });
  });
  coalBed(b, m, FIRE.clone().setY(0.08), 0.95, 0.9, 9240);
  // Lagersteine der Kippachse
  for (const s of [-1, 1]) { const x = LIP.x + s * 0.98; b.slab(m.marble, x - 0.2, x + 0.2, -0.04, 0.14, LIP.z - 0.24, LIP.z + 0.24, marble(s + 9250), { bev: 0.02 }); b.slab(m.marble, x - 0.13, x + 0.13, 0.14, LIP.y + 0.1, LIP.z - 0.16, LIP.z + 0.16, pick(STONE, s + 9252), { bev: 0.025 }); b.beam(m.bronze, v3(x - 0.15, LIP.y, LIP.z), v3(x + 0.15, LIP.y, LIP.z), 0.09, 0.09, iron, { bevel: 0.35 }); }
  // Galgen
  for (const s of [-1, 1]) {
    const x = LIP.x + s * POST; b.slab(m.marble, x - 0.17, x + 0.17, -0.04, 0.2, BEAM.z - 0.17, BEAM.z + 0.17, pick(STONE, s + 9255), { bev: 0.025 });
    b.beam(m.wood, v3(x, 0.18, BEAM.z), v3(x, BEAM.y + 0.1, BEAM.z), 0.17, 0.17, wood(s), { bevel: 0.12 }); b.beam(m.wood, v3(x, BEAM.y - 0.5, BEAM.z), v3(x - s * 0.5, BEAM.y + 0.06, BEAM.z), 0.09, 0.1, wood(s + 3), { bevel: 0.15 });
  }
  b.beam(m.wood, v3(LIP.x - POST - 0.25, BEAM.y + 0.14, BEAM.z), v3(LIP.x + POST + 0.4, BEAM.y + 0.14, BEAM.z), 0.18, 0.18, new THREE.Color(BLUE), { bevel: 0.12 });
  for (const x of [LIP.x, DRUM.x]) b.within(frame(v3(x + (x === LIP.x ? 0.09 : -0.09), BEAM.y - 0.06, BEAM.z), 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.001, -0.04], [0.1, -0.04], [0.075, 0], [0.1, 0.04], [0.001, 0.04]], 16, () => new THREE.Color(BRONZE)));
  b.beam(m.wood, v3(LIP.x + 0.05, BEAM.y + 0.02, BEAM.z), v3(DRUM.x - 0.05, BEAM.y + 0.02, BEAM.z), 0.028, 0.028, new THREE.Color(0xe0c08a), { bevel: 0.2 });
  b.beam(m.bronze, v3(LIP.x + POST, DRUM.y, DRUM.z), v3(DRUM.x + 0.2, DRUM.y, DRUM.z), 0.06, 0.06, iron, { bevel: 0.35 });
  // Rutsche und Kasten
  const [p, q] = CHUTE, d = q.clone().sub(p).normalize(), up = v3(0, d.z, -d.y);
  b.beam(m.bronze, p.clone().addScaledVector(up, -0.03), q.clone().addScaledVector(up, -0.03), 1.0, 0.03, new THREE.Color(IRON), { up, bevel: 0 });
  for (const s of [-1, 1]) { const o = v3(s * 0.52, 0, 0); b.beam(m.wood, p.clone().add(o).addScaledVector(up, 0.02), q.clone().add(o).addScaledVector(up, 0.02), 0.05, 0.17, wood(s + 8), { up, bevel: 0.12 }); b.beam(m.wood, v3(LIP.x + s * 0.5, 0, q.z - 0.22), v3(LIP.x + s * 0.5, lerp(p.y, q.y, 0.7) - 0.05, q.z - 0.22), 0.07, 0.07, wood(s + 10), { bevel: 0.15 }); }
  b.within(frame(BOX), () => {
    const w = 0.56, z = 0.36, h = 0.44;
    b.slab(m.wood, -w, w, 0.02, 0.08, -z, z, wood(12), { bev: 0.01 });
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { b.slab(m.wood, -w - 0.03, w + 0.03, 0.05 + k * 0.2, 0.245 + k * 0.2, s * z - 0.025, s * z + 0.025, wood(14 + k + s), { bev: 0.008 }); b.slab(m.wood, s * w - 0.025, s * w + 0.025, 0.05 + k * 0.2, 0.245 + k * 0.2, -z, z, wood(18 + k + s), { bev: 0.008 }); }
    for (const s of [-1, 1]) for (const f of [-1, 1]) b.block(m.bronze, s * w, 0.25, f * (z + 0.028), 0.09, h - 0.02, 0.014, iron, 'y', 0);
  });
  b.within(new THREE.Matrix4().makeScale(1.5, 1, 1).setPosition(BOX.x, 0.2, BOX.z), () => saltHeap(t, v3(0, 0, 0), 0.32, 0.27, 9260));
}

// ── Haus und Hof ────────────────────────────────────

const LAMP = v3(-0.55, 0, 3.05), HEAP = v3(-3.0, 0, 0.35);
function buildHouse(a: Antik) {
  const { b, m, bronze } = a, H = HOUSE, L = H.x1 - H.x0, D = H.z1 - H.z0, xc = (H.x0 + H.x1) / 2, zc = (H.z0 + H.z1) / 2, wall = { plaster: ROSE };
  b.slab(m.marble, H.x0 - 0.07, H.x1 + 0.07, -0.05, 0.16, H.z0 - 0.07, H.z1 + 0.07, pick(STONE, 2), { bev: 0.02 });
  b.within(frame(v3(xc, 0, H.z1)), () => stoneWall(a, L, H.h, [{ x: 0.25, y: 0.16, w: 0.8, h: 1.8, door: true }], 9300, wall));
  b.within(frame(v3(xc, 0, H.z0), Math.PI), () => stoneWall(a, L, H.h, [{ x: 0, y: 1.35, w: 0.6, h: 0.65 }], 9304, wall));
  for (const s of [-1, 1]) b.within(frame(v3(s < 0 ? H.x0 : H.x1, 0, zc), (s * Math.PI) / 2), () => stoneWall(a, D, H.h, [{ x: 0, y: 1.35, w: 0.6, h: 0.65 }], 9306 + s, wall));
  for (const f of [-1, 1]) { const x = f < 0 ? H.x0 : H.x1, p = [v3(x, H.h - 0.01, H.z1), v3(x, H.h - 0.01, H.z0), v3(x, H.ridge, zc)]; if (f > 0) b.tri(bronze.plaster, p[0], p[1], p[2], new THREE.Color(ROSE)); else b.tri(bronze.plaster, p[1], p[0], p[2], new THREE.Color(ROSE)); }
  { const x = H.x1 + 0.008; b.quad(m.marble, v3(x, 0.16, H.z1), v3(x, 0.16, H.z0), v3(x, 0.8, H.z0), v3(x, 0.8, H.z1), new THREE.Color(BLUE), 1.6); }
  for (const [p, q] of [[H.x0, xc - 0.26], [xc + 0.76, H.x1]]) b.quad(m.marble, v3(p, 0.16, H.z1 + 0.008), v3(q, 0.16, H.z1 + 0.008), v3(q, 0.8, H.z1 + 0.008), v3(p, 0.8, H.z1 + 0.008), new THREE.Color(BLUE), 1.6);
  tileRoof(b, bronze, H.x0 - 0.15, H.x1 + 0.15, zc, D / 2, H.h, H.ridge, 0.24, 6, 9320, 0.23);
  // fertige Ware in verschlossenen Töpfen
  for (const [i, [px, pz, h]] of ([[3.55, 0.05, 0.62], [3.75, 0.62, 0.52], [3.3, 0.55, 0.46]] as const).entries()) jarOf(a, v3(px, 0, pz), h, 9330 + i);
}
/** Topf mit weißer Pottasche. */
function jarOf(a: Antik, at: V, h: number, seed: number) {
  const { b, m } = a, c = shade(0xd9784a, seed, 0.08);
  b.within(frame(at), () => { b.lathe(m.clay, ([[0.001, 0], [0.2, 0], [0.33, 0.3], [0.36, 0.55], [0.27, 0.84], [0.24, 0.9], [0.29, 1], [0.24, 1], [0.21, 0.9]] as Array<[number, number]>).map(([r, y]): [number, number] => [r * h, y * h]), b.far ? 8 : 20, (_q, k) => (k === 3 ? new THREE.Color(0xf4e2c0) : c.clone())); });
  b.within(frame(at), () => b.lathe(m.clay, [[0.22 * h, 0.94 * h], [0.12 * h, 1.05 * h], [0.001, 1.1 * h]], b.far ? 6 : 14, (q, k) => shade(0xf6f2ea, Math.floor(q * 4) + k, 0.05)));
}

function buildYard(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a;
  // Aschehaufen mit Schaufel und Körben
  b.within(frame(HEAP), () => {
    b.grid(m.clay, range(0, TAU, b.far ? 9 : 30), range(0, 1, b.far ? 2 : 8), (q, k) => { const r = k * 0.78 * (1 + 0.1 * Math.sin(q * 3)); return { p: v3(Math.sin(q) * r, 0.6 * Math.pow(1 - k, 0.9) * (1 + 0.08 * Math.sin(q * 5 + k * 6)) - 0.02, Math.cos(q) * r), uv: [Math.sin(q) * r * 2, Math.cos(q) * r * 2], c: shade(hash01(Math.floor(q * 3) + Math.floor(k * 7) * 9) > 0.7 ? 0xa8a29c : 0xcfcac4, q + k * 5, 0.06) }; }, { closed: true, flip: true });
    if (!b.far) for (let i = 0; i < 9; i++) { const q = hash01(i + 9400) * TAU, r = 0.2 + hash01(i + 9410) * 0.5; b.blob(m.clay, v3(Math.sin(q) * r, 0.6 * (1 - r / 0.78) + 0.01, Math.cos(q) * r), 0.04, 0.03, 0.05, new THREE.Color(0x4a4644), i, 0.8, 0.1, 7, 5); }
    b.beam(m.wood, v3(0.28, 0.32, 0.12), v3(0.72, 1.25, 0.2), 0.045, 0.045, shade(OAK, 9420), { bevel: 0.25 }); b.beam(m.wood, v3(0.12, 0.02, 0.1), v3(0.29, 0.36, 0.12), 0.2, 0.03, shade(OAK, 9421), { bevel: 0.1 });
  });
  for (const [i, p] of [v3(-3.3, 0, 1.45), v3(-3.72, 0, 1.1)].entries()) { b.within(frame(p), () => basket(t, 0.26, 0.32, 9430 + i, false)); b.within(frame(p.clone().setY(0.28)), () => b.blob(m.clay, v3(0, 0, 0), 0.22, 0.12, 0.22, shade(ASH, i, 0.04), 9440 + i, 0.8, 0.05, b.far ? 7 : 14, b.far ? 4 : 8)); }
  firewood(t, v3(-0.75, 0, 0.2), 0.12, 6, 3, 0.5, 9450);
  lampStand(b, m, LAMP, 1.15);
  paving(b, m, 1.95, 2.6, -0.6, 0.2, 0.42, 0.1, 9460); 
}

const chain = (t: number) => { const q = tilt(t), y = LIP.y + 2 * PR * Math.sin(q), z = LIP.z - 2 * PR * Math.cos(q); return { at: v3(LIP.x, y, z), len: Math.hypot(BEAM.y - y, BEAM.z - z) }; };
const S: AntikYard = {
  key: 'siederei-1', distance: 54,
  fires: [{ at: LAMP.clone().setY(1.2), r: 0.16, h: 0.45, light: 4 }, { at: FIRE.clone().setY(0.14), r: 0.34, h: 0.55, light: 5, halo: false }],
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x5e5048), 0.5 * spot(x, z, FIRE.x, FIRE.z, 1.4)); c.lerp(new THREE.Color(0xa8a098), 0.55 * spot(x, z, HEAP.x, HEAP.z, 1.2)); }, 0.95);
    buildTerrace(a); buildWater(a); buildFire(a, t); buildHouse(a); buildYard(t, a);
    dressYard(t, R, rim, 55, 80, (x, z) => (z > 2.75 && Math.abs(x + 0.55) > 0.5) || z < -3.0 || x > 3.9);
  },
  moving: [
    {
      name: 'pfanne', at: LIP,
      build: (_t, a) => {
        const { b, m } = a, iron = new THREE.Color(0x565c62), soot = new THREE.Color(0x33302f), rs = [0.001, 0.2, 0.38, 0.54, 0.67, PR];
        const at = (i: number, dy: number, dr = 0): [number, number] => [rs[i] + dr, bowl(rs[i]) + dy];
        b.within(frame(v3(0, 0, -PR)), () => {
          b.lathe(m.bronze, [...rs.map((_, i) => at(i, -0.035, 0.01)), [PR + 0.05, -0.01], [PR + 0.05, 0.025], [PR, 0.025], ...rs.map((_, i) => at(rs.length - 1 - i, 0))] as Array<[number, number]>, b.far ? 14 : 44, (_q, k) => (k < 6 ? soot : iron).clone());
          b.within(frame(v3(0, 0.02, -PR - 0.04)), () => b.tube(m.bronze, range(0, TAU, 10).map((q) => v3(Math.sin(q) * 0.055, Math.cos(q) * 0.055 + 0.03, 0)), [0.015], new THREE.Color(IRON_DARK), 6));
        });
        b.beam(m.bronze, v3(-0.86, 0, 0), v3(0.86, 0, 0), 0.055, 0.055, new THREE.Color(IRON_DARK), { bevel: 0.35 });
      },
      move: (o, t) => { o.rotation.x = tilt(cycle(t, T)); },
    },
    {
      name: 'winde', at: DRUM,
      build: (_t, a) => {
        const { b, m } = a, rot = (x: number) => frame(v3(x, 0, 0), 0, 0, -Math.PI / 2);
        b.within(rot(0), () => b.lathe(m.wood, [[0.001, -0.09], [DRUM_R + 0.05, -0.09], [DRUM_R, -0.06], [DRUM_R, 0.06], [DRUM_R + 0.05, 0.09], [0.001, 0.09]], 16, (_q, k) => shade(k === 2 ? 0xe0c08a : OAK, k + 9500)));
        // Haspelkreuz
        for (let i = 0; i < 4; i++) { const q = (i / 4) * TAU; b.beam(m.wood, v3(0.17, 0, 0), v3(0.17, Math.cos(q) * 0.52, Math.sin(q) * 0.52), 0.05, 0.06, shade(OAK, i + 9510), { bevel: 0.2 }); b.beam(m.wood, v3(0.17, Math.cos(q) * 0.48, Math.sin(q) * 0.48), v3(0.33, Math.cos(q) * 0.48, Math.sin(q) * 0.48), 0.04, 0.04, shade(OAK, i + 9515), { bevel: 0.25 }); }
      },
      move: (o, t) => { o.rotation.x = -(chain(0).len - chain(cycle(t, T)).len) / DRUM_R; },
    },
  ],
};

export const siedereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Arbeitsplätze: an der Winde, am Kasten, am Aschehaufen. */
export const SIEDEREI_WORK: WorkSpot[] = [
  { at: [2.95, 1.1], face: Math.atan2(-0.6, -0.7), job: 'dreht die Winde und kippt die Pfanne', path: [[3.1, 2.6], [2.95, 1.1]] },
  { at: [-0.1, 2.05], face: Math.PI / 2, job: 'schaufelt die Pottasche aus dem Kasten', path: [[-2.2, 2.7], [-0.1, 2.05]] },
  { at: [-2.1, 1.45], face: Math.atan2(-0.9, -1.1), job: 'füllt Asche in die Körbe', path: [[-2.2, 3.1], [-2.1, 1.45]] },
];

// ── Fürs Spiel ──────────────────────────────────────

/** Wasser aus den Hähnen, Lauge aus den Bottichen, Rinne, Pfanne. */
function brew(g: THREE.Group, daylight: DaylightState, anims: Anim[]) {
  // Zisterne: stiller Spiegel, sinkt beim Wässern
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66).rotateX(-Math.PI / 2), poolMaterial(anims)); live(pool); pool.position.copy(TANK); g.add(pool);
  const water = streamMaterial(anims, 0x9cc4d8, 2.2), ash = new THREE.MeshStandardMaterial({ color: ASH, roughness: 1 }), dry = new THREE.Color(ASH), damp = new THREE.Color(ASH_WET);
  const top = FLOOR + VH - 0.08, tap = PIPE_Y - 0.14, geo = new THREE.SphereGeometry(VR - 0.04, 22, 8, 0, TAU, 0, Math.PI / 2);
  const falls = VATS.map((x) => { const heap = new THREE.Mesh(geo, ash); live(heap); heap.scale.y = 0.16; heap.position.set(x, top - 0.06, VZ); heap.receiveShadow = true; g.add(heap); const s = jet(0.028, water.mat); s.position.set(x, tap, VZ + 0.12); s.scale.y = tap - top; g.add(s); return s; });
  // Lauge: jeder Bottich speist die Rinne, sie läuft über den Pfannenrand hinein
  const lye = streamMaterial(anims, LYE, 0.9, { streak: 0xf0b860, amount: 0.55 }), drip = streamMaterial(anims, LYE, 1.6, { streak: 0xf0b860, amount: 0.5 });
  for (const x of VATS) g.add(ribbon([v3(x, FLOOR + 0.12, -1.36), v3(x, FLOOR + 0.118, -0.98), v3(x, FLOOR + 0.05, -0.945), v3(x, 1.5, -0.94)], 0.06, drip.mat));
  const end = GUTTER[2], way = [...GUTTER.map((p) => p.clone().add(v3(0, -0.015, 0))), end.clone().add(v3(0.01, -0.04, 0.12)), end.clone().add(v3(0.02, -0.2, 0.27)), v3(end.x + 0.04, LIP.y + bowl(0.45), -0.18)];
  g.add(ribbon(way, (k) => (k < 0.45 ? 0.17 : k < 0.7 ? 0.11 : 0.09), lye.mat));
  // Pfanne: Laugenspiegel und wachsende Kruste, kippen mit
  const hinge = new THREE.Group(); hinge.position.copy(LIP); g.add(hinge);
  const round = range(0, TAU, 40).slice(0, -1).map((q): [number, number] => [Math.sin(q), Math.cos(q)]), boil = streamMaterial(anims, 0x9a5a18, 0.12, { streak: 0xe0a050, amount: 0.45 }), soup = sheet(round, boil.mat), skin = crustMaterial(), film = sheet(round, skin.mat); hinge.add(soup, film); boil.set(99, -99);
  // Blasen, solange es siedet
  const foam = swarm(hinge, 16, (b) => b.blob(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 }), v3(0, 0, 0), 1, 0.7, 1, new THREE.Color(0xd08a38), 9660, 1, 0, 10, 6));
  const ware = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  // eingekochter Rest am Boden der Pfanne
  const spread = (h: number) => Math.sqrt(Math.max(0.0001, 2 * SR * h - h * h));
  const n = 84, bits = swarm(g, n, (b) => b.blob(ware, v3(0, 0, 0), 0.5, 0.36, 0.44, new THREE.Color(0xf4f1ea), 9600, 0.8, 0.12, 9, 6)), p = v3(0, 0, 0), e = new THREE.Euler();
  const seat = range(0, n - 1, n - 1).map((i) => { const r = 0.6 * Math.sqrt((i + 0.5) / n), a = i * 2.39996; return { x: Math.sin(a) * r, z: Math.cos(a) * r, size: 0.08 + 0.07 * hash01(i + 9610), go: 25.0 + 1.5 * (0.6 - Math.cos(a) * r) / 1.2 + 0.35 * hash01(i + 9620) }; });
  const [c0, c1] = CHUTE;
  const step = (time: number) => {
    const t = cycle(time, T), q = tilt(t);
    pool.position.y = 3.08 - 0.1 * track(t, [[0.5, 0], [4.4, 1], [24, 0]]);
    const w0 = (t - 0.4) * 2.5, w1 = (t - 4.2) * 2.5; water.set(w0, t < 4.2 ? -1 : w1); for (const s of falls) s.visible = t > 0.4 && t < 4.8;
    ash.color.copy(dry).lerp(damp, wet(t));
    drip.set((t - 2) * 0.5, t < 11 ? -1 : (t - 11) * 0.5); lye.set((t - 2.6) * 1.9, t < 11.6 ? -1 : (t - 11.6) * 1.9);
    const h = level(t), k = crust(t), r = spread(Math.max(h, 0.001)); soup.visible = h > 0.004; film.visible = soup.visible && k > 0.02;
    soup.position.set(0, -PD + h, -PR); soup.scale.set(r, 1, r); film.position.set(0, -PD + h + 0.006, -PR); film.scale.set(r, 1, r); skin.set(clamp(k * 0.8, 0, 0.75));
    hinge.rotation.x = q;
    for (let i = 0; i < 16; i++) {
      const life = 0.7 + 0.5 * hash01(i + 9670), n0 = Math.floor(time / life + hash01(i)), u = time / life + hash01(i) - n0, a = hash01(i * 7 + (n0 % 97) * 3) * TAU, d = r * 0.88 * Math.sqrt(hash01(i * 5 + (n0 % 89) * 11));
      if (t < 8.5 || t > 21 || u > 0.92) foam.hide(i); else foam.put(i, p.set(Math.sin(a) * d, -PD + h, -PR + Math.cos(a) * d), undefined, (0.02 + 0.035 * hash01(i + 9680)) * Math.sin(Math.min(1, u * 1.3) * (Math.PI / 2)));
    }
    foam.done();
    for (const [i, s] of seat.entries()) {
      const grow = smoothstep(t, 15.5 + hash01(i + 9630) * 4, 21.8); if (grow <= 0) { bits.hide(i); continue; }
      const d = t - s.go, slide = clamp(d / 0.7, 0, 1), f = slide * slide, z = lerp(s.z, PR, f), x = s.x * (1 - 0.35 * f), rr = Math.min(PR, Math.hypot(x, z));
      const y = bowl(rr) + s.size * 0.25, lz = z - PR, turn = i * 2.4;
      if (d < 0.7) { p.set(LIP.x + x, LIP.y + y * Math.cos(q) - lz * Math.sin(q), LIP.z + y * Math.sin(q) + lz * Math.cos(q)); e.set(q + f * 2, turn, 0); bits.put(i, p, e, s.size * grow); continue; }
      const u = clamp((d - 0.7) / 0.55, 0, 1), fall = clamp((d - 1.25) / 0.3, 0, 1), gone = smoothstep(d, 1.9, 4.2);
      if (gone >= 1) { bits.hide(i); continue; }
      p.copy(c0).lerp(c1, u); p.x += x; p.y += s.size * 0.3; if (fall > 0) { p.z += 0.12 * fall + (hash01(i + 9640) - 0.2) * 0.42 * fall; p.x += (hash01(i + 9650) - 0.5) * 0.3 * fall; p.y = lerp(p.y, 0.44 - Math.abs(p.x - BOX.x) * 0.25, fall * fall) - gone * 0.14; }
      e.set(q + 2 + u * 3 + fall, turn, u); bits.put(i, p, e, s.size);
    }
    bits.done();
  };
  step(0); anims.push(step);
  // Dampf, solange es kocht
  const over = v3(LIP.x, LIP.y - 0.05, LIP.z - PR); for (const s of [0, 1]) steam(g, daylight, anims, over.clone().add(v3(s * 0.3 - 0.15, 0, s * 0.2 - 0.1)), (t) => cycle(t, T) - 8 - s * 6.5, { n: 40, size: 1.35, height: 2.4, during: 6.5, life: 2.6 });
}

/** Kette vom Pfannenrand zur Rolle und Seil hinab zur Winde. */
function hoist(g: THREE.Group, kit: BauKit, daylight: DaylightState, anims: Anim[]) {
  const m = antikMaterials(kit, daylight), link = cord(g, m.bronze, 0.018, 0x8a9097), rope = cord(g, m.wood, 0.016), top = BEAM.clone().add(v3(0, -0.06, 0));
  stretch(rope, DRUM.clone().add(v3(0, 0, DRUM_R)), v3(DRUM.x, BEAM.y, BEAM.z + 0.09));
  const step = (time: number) => { stretch(link, chain(cycle(time, T)).at.add(v3(0, 0.05, 0)), top); };
  step(0); anims.push(step);
}

/** Siederei fürs Spiel: Wasser, Lauge, Pfanne, Feuer und Dampf. */
export function buildSiederei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S);
  brew(g, daylight, anims); hoist(g, kit, daylight, anims);
  embers(g, anims, FIRE.clone().setY(0.16), 0.9, 0.85, 9700);
  addSoftSmoke(g, daylight, anims, FIRE.clone().add(v3(0, 1.0, -0.85)), { opacity: 0.32, size: 0.5, height: 2.6, tone: 0.8 });
  return g;
}
