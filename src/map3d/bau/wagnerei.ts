// Wagnerei (Epoche 4, s_cartwright): Römisches Fachwerkhaus mit dem großen Rad als Zeichen. Gezeigt wird das Aufziehen eines Radreifens, wie es
// die Wagner bis in unsere Zeit gemacht haben: Der Eisenreifen rollt aus der linken Tür auf den Feuerring und glüht. Das Holzrad rollt aus der rechten
// Tür auf den Rost über dem Becken. Der Kran hebt den glühenden Reifen darüber und lässt ihn auf das Rad hinab, der Rost taucht ins Wasser, es zischt,
// der Reifen schrumpft fest. Danach stellt sich das fertige Rad auf und rollt in den Schuppen. Das Becken hat Zulauf und Überlauf.
// Alles in Metern (Platz 4,5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikMaterials, BRONZE, GOLD, IVORY, lampStand, marble, OAK, RED, type AntikMaterials } from './antike';
import { antikModel, buildAntikYard, drainChannel, drainWater, pool, stoneWall, type Antik, type AntikYard, type Hole } from './antikhof';
import type { WorkSpot } from './arbeit';
import { tileRoof } from './bronze';
import { spot } from './erz';
import { cord, embers, hotMetal, IRON, IRON_DARK, piece, steam, stretch } from './esse';
import { cycle, poolMaterial, ribbon, track, waterMaterial } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones, letters } from './kultur';
import { coalPiece } from './ofen';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';
import { STONE } from './wasserbau';

const { clamp, lerp } = THREE.MathUtils;

const R = 4.4;
const rim = (a: number) => 4.05 + 0.12 * Math.sin(a * 3 + 0.6) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 9701) - 0.5) * 0.4;
const RAW = 0xd9b27c, LIME = 0xf3e3c0, OCHRE = 0xe9b04e;

/** Haus, Schuppen, Feuerring, Becken und Kran. */
const H = { x0: -3.0, x1: 1.3, z0: -3.1, z1: -1.35, eave: 2.5, ridge: 3.45 }, HUT = { x0: 2.72, x1: 3.92, z0: -0.42, z1: 0.86, eave: 1.62, ridge: 2.1 };
const F = v3(-1.75, 0, 0.95), P = v3(1.15, 0, 0.95), C = v3(-0.3, 0, -0.55), REACH = Math.hypot(P.x - C.x, P.z - C.z), SWING = Math.atan2(P.x - C.x, P.z - C.z);
/** Rad ohne und mit Reifen, Reifenbreite; Abstand der Laufbohlen von der Mitte. */
const RW = 0.6, RT = 0.64, WIDE = 0.11, OFF = RT + 0.07, BED = 0.46, GRATE = 0.62, SINK = 0.42, WATER = 0.42, JIB = 2.72;
const DOOR_T = F.x - OFF, DOOR_W = P.x - OFF, DRAIN = [v3(P.x, 0.3, P.z + 0.98), v3(P.x - 0.04, 0.12, P.z + 1.18), v3(P.x - 0.12, 0.085, P.z + 1.55)];

// ── Ablauf ──────────────────────────────────────────

const T = 31;
const heatAt = (t: number) => track(t, [[3.2, 0], [10.6, 0.8], [15.6, 0.68], [19.6, 0.6], [20.6, 0]]);
const jibAt = (t: number) => track(t, [[12.4, -SWING], [15.6, SWING], [19.3, SWING], [22.6, -SWING]]);
const FIT = GRATE + 0.07, hookAt = (t: number) => track(t, [[8.8, 1.9], [10.5, BED + 0.06], [11.1, BED + 0.06], [12.4, 1.62], [15.6, 1.62], [17.3, FIT], [17.9, FIT], [19.1, 1.9]]);
const openAt = (t: number) => track(t, [[10.5, 1], [11, 0], [17.4, 0], [17.9, 1]]);
const sinkAt = (t: number) => -SINK * track(t, [[19.2, 0], [20.4, 1], [23, 1], [24.2, 0]]);

const X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1), turn = (axis: V, a: number) => new THREE.Quaternion().setFromAxisAngle(axis, a);
interface Pose { p: V; q: THREE.Quaternion; on: boolean }
/** Aus der Tür rollen (nach +Z auf der Bohle) und zur Mitte hin flach umkippen. */
function arrive(t: number, t0: number, cx: number, top: number, zEnd: number, r: number): Pose {
  const k = clamp((t - t0) / 2.4, 0, 1), s = k * k * (3 - 2 * k), z = lerp(H.z1 - 0.8, zEnd, s), y = 0.13 + (top - 0.13) * clamp((z - H.z1 - 0.1) / (zEnd - 0.7 - H.z1), 0, 1), f = clamp((t - t0 - 2.5) / 0.75, 0, 1), a = (f * f * Math.PI) / 2;
  return { p: v3(cx + Math.sin(a) * OFF, y + Math.cos(a) * r + (Math.sin(a) * WIDE) / 2, z), q: turn(Z, -Math.PI / 2 - a).multiply(turn(Y, (z - H.z1) / r)), on: t >= t0 };
}
function wheelAt(t: number): Pose {
  if (t < 24.4) { const a = arrive(t, 5, DOOR_W, GRATE, P.z, RW); a.p.y += sinkAt(t); return a; }
  // hinten hochkant stellen, dann nach +X in den Schuppen
  const f = clamp((t - 24.5) / 0.9, 0, 1), a = (f * f * (3 - 2 * f) * Math.PI) / 2, k = clamp((t - 25.4) / 3.2, 0, 1), x = lerp(P.x, 3.36, k * k * (3 - 2 * k)), y = lerp(GRATE, 0.12, clamp((x - P.x - 0.15) / 1.35, 0, 1)), zp = P.z - OFF;
  const q = arrive(23, 5, DOOR_W, GRATE, P.z, RW).q;
  return { p: v3(x, y + Math.sin(a) * RT + (Math.cos(a) * WIDE) / 2, zp + Math.cos(a) * OFF), q: turn(Z, -(x - P.x) / RT).multiply(turn(X, -a)).multiply(q), on: t < 28.6 };
}
function tyreAt(t: number): Pose {
  if (t < 11) return arrive(t, 0, DOOR_T, BED, F.z, RT);
  if (t < 17.3) { const q = arrive(11, 0, DOOR_T, BED, F.z, RT).q, a = jibAt(t); return { p: C.clone().add(pol(a, REACH, 0)).setY(hookAt(t)), q: turn(Y, a + SWING).multiply(q), on: true }; }
  return wheelAt(t);
}

// ── Räder ───────────────────────────────────────────

/** Speichenrad, liegend (Achse Y): Nabe, Speichen, Felgen. */
function wood(b: Antik['b'], m: AntikMaterials, r: number, seed: number, o: { tone?: number; hub?: number; tyre?: boolean; rimless?: boolean } = {}) {
  const c = (s: number) => shade(o.tone ?? RAW, seed + s, 0.07), n = 10, h = WIDE / 2, k = r / RW;
  b.lathe(m.wood, [[0.03, -0.16 * k], [0.075 * k, -0.16 * k], [0.095 * k, -0.06], [0.095 * k, 0.06], [0.075 * k, 0.16 * k], [0.03, 0.16 * k]], 14, () => new THREE.Color(o.hub ?? RED));
  for (const s of [-1, 1]) b.lathe(m.bronze, [[0.078 * k, s * 0.12 * k - 0.014], [0.094 * k, s * 0.12 * k - 0.014], [0.094 * k, s * 0.12 * k + 0.014], [0.078 * k, s * 0.12 * k + 0.014]], 14, () => new THREE.Color(BRONZE));
  for (let i = 0; i < n; i++) b.beam(m.wood, pol((i / n) * TAU, 0.08 * k, 0), pol((i / n) * TAU, r * 0.88, 0), 0.05 * k, 0.045 * k, c(i), { bevel: 0.25, ends: o.rimless });
  if (!o.rimless) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, e = TAU / 5 - 0.025, qs = range(a, a + e, b.far ? 3 : 7); for (const [r0, r1, y, f] of [[r * 0.84, r, h, false], [r * 0.84, r, -h, true]] as const) b.grid(m.wood, qs, [r0, r1], (q, x) => ({ p: pol(q, x, y), uv: [q * r, x], c: c(i + 20) }), { flip: !f }); for (const [x, f] of [[r, false], [r * 0.84, true]] as const) b.grid(m.wood, qs, [-h, h], (q, y) => ({ p: pol(q, x, y), uv: [q * r, y], c: c(i + 20), s: f ? 0.8 : 1 }), { flip: f }); }
  if (o.tyre) hoop(b, m.bronze, new THREE.Color(IRON), r, r + 0.035, b.far ? 18 : 40);
}
const hoop = (b: Antik['b'], mat: THREE.Material, c: THREE.Color, r0: number, r1: number, n: number) => { const h = WIDE / 2 + 0.012; b.lathe(mat, [[r0, -h], [r1, -h], [r1, h], [r0, h], [r0, -h]], n, () => c); };

// ── Haus ────────────────────────────────────────────

/** Fachwerk auf der Wand: Schwelle, Riegel, Ständer und Streben, an den Öffnungen ausgespart. */
function timber(a: Antik, w: number, h: number, holes: Hole[], n: number, seed: number, mid = h * 0.55) {
  const { b, m } = a, c = (s: number) => shade(0x9a5f38, seed + s, 0.08), z = 0.03, W = 0.11, bar = (x0: number, y0: number, x1: number, y1: number, s: number, k = W) => b.beam(m.wood, v3(x0, y0, z), v3(x1, y1, z), k, 0.07, c(s), { bevel: 0.1, up: v3(0, 0, 1), ends: false });
  const inside = (x: number, y: number) => holes.some((o) => Math.abs(x - o.x) < o.w / 2 + 0.02 && y > o.y - 0.02 && y < o.y + o.h + 0.02);
  const level = (y: number, s: number) => { let x = -w / 2; for (const o of [...holes].sort((p, q) => p.x - q.x)) if (y > o.y && y < o.y + o.h) { bar(x, y, o.x - o.w / 2 - 0.05, y, s); x = o.x + o.w / 2 + 0.05; } bar(x, y, w / 2, y, s + 1); };
  level(0.36, 1); level(mid, 3); level(h - 0.07, 5);
  const xs = range(-w / 2 + 0.05, w / 2 - 0.05, n).filter((x) => !holes.some((o) => Math.abs(x - o.x) < o.w / 2 + 0.1)), all = [...xs, ...holes.flatMap((o) => [o.x - o.w / 2 - 0.05, o.x + o.w / 2 + 0.05])];
  for (const [i, x] of all.entries()) bar(x, 0.3, x, h - 0.05, i + 10);
  if (!b.far) for (let i = 0; i < n; i++) { const x0 = -w / 2 + 0.05 + (i * (w - 0.1)) / n, x1 = x0 + (w - 0.1) / n, up = (i + seed) % 2 === 0; if (!inside((x0 + x1) / 2, mid + 0.2) && !inside((x0 + x1) / 2, h - 0.3)) bar(x0 + 0.06, up ? mid : h - 0.1, x1 - 0.06, up ? h - 0.1 : mid, i + 40, 0.08); }
}

function buildHouse(t: UrzeitBuilder, a: Antik) {
  const { b, m, bronze } = a, W = H.x1 - H.x0, D = H.z1 - H.z0, xc = (H.x0 + H.x1) / 2, zc = (H.z0 + H.z1) / 2, T0 = 0.2;
  const side = (x: number, z: number, ry: number, w: number, h: number, holes: Hole[], n: number, seed: number, plaster = LIME, mid?: number) => b.within(frame(v3(x, 0, z), ry), () => { stoneWall(a, w, h, holes, seed, { plaster, T: T0 }); timber(a, w, h, holes, n, seed, mid); });
  b.slab(m.marble, H.x0 - 0.1, H.x1 + 0.1, -0.05, 0.12, H.z0 - 0.08, H.z1 + 0.1, pick(STONE, 3), { bev: 0.025 });
  const doors: Hole[] = [DOOR_T, DOOR_W].map((x) => ({ x: x - xc, y: 0.12, w: 0.56, h: 1.5, open: true }));
  side(xc, H.z1, 0, W, H.eave, [...doors, { x: -0.55, y: 1.02, w: 0.62, h: 0.62 }], 7, 9710, OCHRE, 1.75);
  side(xc, H.z0, Math.PI, W, H.eave, [{ x: -1.2, y: 1.3, w: 0.6, h: 0.7 }, { x: 0.9, y: 1.3, w: 0.6, h: 0.7 }], 6, 9720);
  for (const s of [-1, 1]) {
    const x = s < 0 ? H.x0 : H.x1, e = H.eave - 0.01, c = new THREE.Color(LIME);
    side(x, zc, (s * Math.PI) / 2, D, H.eave, [{ x: 0, y: 1.25, w: 0.55, h: 0.72 }], 2, 9730 + s);
    if (s > 0) b.tri(bronze.plaster, v3(x, e, H.z1), v3(x, e, H.z0), v3(x, H.ridge, zc), c); else b.tri(bronze.plaster, v3(x, e, H.z0), v3(x, e, H.z1), v3(x, H.ridge, zc), c);
    b.beam(m.wood, v3(x + s * 0.02, e, zc), v3(x + s * 0.02, H.ridge - 0.05, zc), 0.1, 0.06, shade(0x9a5f38, s), { bevel: 0.1 }); for (const f of [-1, 1]) b.beam(m.wood, v3(x + s * 0.03, e + 0.02, zc + f * D * 0.46), v3(x + s * 0.03, H.ridge - 0.06, zc), 0.1, 0.06, shade(0x9a5f38, s + f), { bevel: 0.1 });
  }
  const dark = new THREE.Color(0x2b221d); { const x0 = H.x0 + 0.2, x1 = H.x1 - 0.2, z = H.z1 - 1.5; b.quad(m.marble, v3(x0, 0.12, z), v3(x1, 0.12, z), v3(x1, H.eave, z), v3(x0, H.eave, z), dark); for (const [x, za, zb] of [[x0, H.z1 - 0.25, z], [x1, z, H.z1 - 0.25]]) b.quad(m.marble, v3(x, 0.12, za), v3(x, 0.12, zb), v3(x, H.eave, zb), v3(x, H.eave, za), dark); }
  for (const x of [DOOR_T, DOOR_W]) { b.slab(m.wood, x - 0.42, x + 0.42, 1.62, 1.78, H.z1 - 0.02, H.z1 + 0.12, new THREE.Color(RED), { bev: 0.02, under: true }); if (!b.far) for (const s of [-1, 1]) b.within(frame(v3(x + s * 0.3, 0.14, H.z1 + 0.05), s * 1.15), () => { for (let i = 0; i < 3; i++) b.slab(m.wood, s * 0.02 + (s < 0 ? -0.3 : 0) + i * 0.093, s * 0.02 + (s < 0 ? -0.3 : 0) + i * 0.093 + 0.088, 0, 1.44, -0.02, 0.02, shade(0x3f7fb5, x + s + i, 0.08), { bev: 0.006 }); for (const y of [0.3, 1.12]) b.slab(m.bronze, s < 0 ? -0.32 : 0.02, s < 0 ? -0.02 : 0.32, y, y + 0.05, 0.02, 0.034, new THREE.Color(IRON_DARK), { bev: 0.003 }); }); }
  tileRoof(b, bronze, H.x0 - 0.18, H.x1 + 0.18, zc, D / 2, H.eave, H.ridge, 0.26, 6, 9740, 0.25);
  // Zeichen: großes Rad vor dem Dach
  const sx = -0.98; for (const s of [-1, 1]) b.beam(m.wood, v3(sx + s * 0.34, 2.2, H.z1 + 0.02), v3(sx + s * 0.34, 2.62, H.z1 + 0.42), 0.09, 0.09, shade(OAK, s), { bevel: 0.15 });
  b.beam(m.wood, v3(sx - 0.5, 2.58, H.z1 + 0.4), v3(sx + 0.5, 2.58, H.z1 + 0.4), 0.09, 0.1, shade(OAK, 4), { bevel: 0.15 });
  b.within(frame(v3(sx, 3.24, H.z1 + 0.4), 0, Math.PI / 2), () => wood(b, m, 0.6, 9745, { tone: 0xd8432c, hub: GOLD, tyre: true }));
  b.slab(m.wood, sx - 0.62, sx + 0.62, 1.8, 2.06, H.z1 + 0.05, H.z1 + 0.11, new THREE.Color(0x2f6ea8), { bev: 0.012, under: true });
  if (!b.far) b.within(frame(v3(sx, 1.93, H.z1 + 0.115)), () => letters(t, 'ΤΡΟΧΟΣ', 0.14, (x, y) => v3(x, y - 0.07, 0), () => v3(0, 0, 1), IVORY, { gap: 0.3 }));
}

function buildHut(a: Antik) {
  const { b, m, bronze } = a, q = HUT, W = q.x1 - q.x0, D = q.z1 - q.z0, xc = (q.x0 + q.x1) / 2, zc = (q.z0 + q.z1) / 2;
  b.slab(m.marble, q.x0 - 0.06, q.x1 + 0.06, -0.05, 0.1, q.z0 - 0.06, q.z1 + 0.06, pick(STONE, 12), { bev: 0.02 });
  for (const [x, z, ry, w, s] of [[xc, q.z1, 0, W, 1], [xc, q.z0, Math.PI, W, 2], [q.x1, zc, Math.PI / 2, D, 3]] as const) b.within(frame(v3(x, 0, z), ry), () => { stoneWall(a, w, q.eave, [], 9750 + s * 10, { plaster: LIME, T: 0.14 }); timber(a, w, q.eave, [], 2, 9750 + s); });
  const e = q.eave - 0.01, c = new THREE.Color(LIME); b.tri(bronze.plaster, v3(q.x1, e, q.z1), v3(q.x1, e, q.z0), v3(q.x1, q.ridge, zc), c); b.tri(bronze.plaster, v3(q.x0, e, q.z0), v3(q.x0, e, q.z1), v3(q.x0, q.ridge, zc), c);
  b.beam(m.wood, v3(q.x0, q.eave, q.z0), v3(q.x0, q.eave, q.z1), 0.12, 0.14, shade(0x9a5f38, 3), { bevel: 0.1 });
  b.quad(m.marble, v3(q.x1 - 0.15, 0.1, q.z0), v3(q.x1 - 0.15, 0.1, q.z1), v3(q.x1 - 0.15, q.eave, q.z1), v3(q.x1 - 0.15, q.eave, q.z0), new THREE.Color(0x3a2d25));
  tileRoof(b, bronze, q.x0 - 0.16, q.x1 + 0.14, zc, D / 2, q.eave, q.ridge, 0.2, 4, 9760, 0.25);
  // fertige Räder lehnen an der Wand
  for (const [i, x] of [3.02, 3.5].entries()) b.within(frame(v3(x, 0.63, q.z1 + 0.26 + i * 0.06), i * 0.12, Math.PI / 2 - 0.26), () => wood(b, m, 0.56, 9770 + i, { tone: [0xd8b078, 0xc4553a][i], tyre: true }));
}

// ── Hof ─────────────────────────────────────────────

/** Laufbohle mit Eisenschiene von `p` nach `q`. */
function plank(a: Antik, p: V, q: V, seed: number) {
  const { b, m } = a, d = q.clone().sub(p).setY(0).normalize(), side = v3(d.z, 0, -d.x);
  b.beam(m.wood, p.clone().add(v3(0, -0.05, 0)), q.clone().add(v3(0, -0.05, 0)), 0.16, 0.07, shade(0xc08a55, seed, 0.08), { bevel: 0.12 });
  for (const s of [-1, 1]) b.beam(m.wood, p.clone().addScaledVector(side, s * 0.095).add(v3(0, -0.01, 0)), q.clone().addScaledVector(side, s * 0.095).add(v3(0, -0.01, 0)), 0.035, 0.09, shade(OAK, seed + s, 0.08), { bevel: 0.1 });
}

function buildCourt(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, tone = (s: number) => pick(STONE, 9780 + s), ring = (at: V, r0: number, r1: number, y0: number, y1: number, s: number) => b.within(frame(at), () => arcStones(b, m.marble, { r0, r1, y0, y1, a0: 0, a1: TAU }, 0.36, tone, 9790 + s, { outer: true, inner: true, bev: 0.018, ends: false }));
  // Feuerring: gemauerter Rand, Glut in einer Rinne, drei Eisen zum Auflegen
  ring(F, 0.8, 0.98, -0.04, 0.32, 1); b.within(frame(F), () => { b.lathe(m.marble, [[0.4, -0.04], [0.4, 0.34], [0.001, 0.42]], 20, () => new THREE.Color(0x9c8c7c)); b.lathe(m.marble, [[0.8, 0.16], [0.4, 0.16]], 24, () => new THREE.Color(0x4a3a34)); if (!b.far) for (let i = 0; i < 46; i++) { const q = hash01(i + 3) * TAU; coalPiece(t, pol(q, 0.46 + hash01(i + 90) * 0.28, 0.2 + hash01(i + 50) * 0.07), 0.055 + 0.03 * hash01(i + 7), 9800 + i); } for (let k = 0; k < 4; k++) b.beam(m.bronze, pol(k * 1.571 + 0.78, 0.34, BED - 0.03), pol(k * 1.571 + 0.78, 0.92, BED - 0.03), 0.045, 0.04, new THREE.Color(IRON_DARK), { bevel: 0.15 }); for (let k = 0; k < 4; k++) b.beam(m.bronze, pol(k * 1.571 + 0.78, 0.89, 0.3), pol(k * 1.571 + 0.78, 0.89, BED - 0.02), 0.045, 0.045, new THREE.Color(IRON_DARK), { bevel: 0.15 }); });
  // Becken mit blauem Innenputz
  ring(P, 0.84, 1.02, -0.04, 0.5, 2); b.within(frame(P), () => b.lathe(m.marble, [[0.845, 0.5], [0.845, 0.04], [0.001, 0.03]], 30, () => new THREE.Color(0x5f94a8)));
  for (const s of [-1, 1]) b.slab(m.marble, P.x + s * 0.17 - 0.05, P.x + s * 0.17 + 0.05, 0.3, 0.56, P.z + 0.8, P.z + 1.08, marble(s + 4), { bev: 0.015 });
  drainChannel(b, m, DRAIN, 0.3, 9820);
  // Zulauf: Bronzerohr mit Löwenmaul-Farbe
  b.tube(m.bronze, [v3(2.35, 0, 1.55), v3(2.35, 0.78, 1.55), v3(2.27, 0.92, 1.5), v3(2.1, 0.94, 1.4), v3(1.92, 0.88, 1.31)], [0.042], new THREE.Color(BRONZE), 9);
  // Bohlen
  for (const [x, top] of [[DOOR_T, BED], [DOOR_W, GRATE]] as const) { plank(a, v3(x, 0.13, H.z1 - 0.1), v3(x, top, F.z - 0.65), 9830 + x); plank(a, v3(x, top, F.z - 0.68), v3(x, top, F.z + 0.12), 9833 + x); for (const [z, k] of [[-0.45, 0.5], [0.28, 1], [1.0, 1]] as const) { const y = lerp(0.13, top, k); b.beam(m.wood, v3(x, 0, z), v3(x, y - 0.08, z), 0.1, 0.1, shade(OAK, x + z), { bevel: 0.15 }); } }
  const zp = P.z - OFF; plank(a, v3(P.x - 0.02, GRATE, zp), v3(P.x + 0.2, GRATE, zp), 9840); plank(a, v3(P.x + 0.2, GRATE, zp), v3(P.x + 1.55, 0.12, zp), 9841); b.beam(m.wood, v3(P.x + 0.72, 0, zp), v3(P.x + 0.72, 0.36, zp), 0.1, 0.1, shade(OAK, 5), { bevel: 0.15 });
  // Kranfuß
  b.within(frame(C), () => { b.lathe(m.marble, [[0.42, -0.04], [0.42, 0.14], [0.36, 0.17], [0.3, 0.17], [0.3, 0.3], [0.001, 0.31]], 8, (_q, k) => tone(k)); b.lathe(m.bronze, [[0.17, 0.3], [0.17, 0.37], [0.1, 0.38]], 18, () => new THREE.Color(BRONZE)); });
  buildCart(a); buildBock(a);
  // Eschenholz und Reifen am Haus
  b.within(frame(v3(-3.5, 0, -0.9), 0.25), () => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - (j > 2 ? 1 : 0); i++) b.beam(m.wood, v3(-0.3 + i * 0.19 + (j % 2) * 0.03, 0.09 + j * 0.14, -0.75), v3(-0.3 + i * 0.19 + (j % 2) * 0.03, 0.09 + j * 0.14, 0.75), 0.17, 0.12, shade([RAW, 0xc69a62][(i + j) % 2], i + j * 5, 0.08), { bevel: 0.1 }); });
  for (let i = 0; i < 3; i++) b.within(frame(v3(-1.0 + i * 0.05, 0.74, H.z1 + 0.42 - i * 0.07), 0, Math.PI / 2 - 0.2), () => hoop(b, m.bronze, shade(IRON, i, 0.1), RT - 0.035, RT, b.far ? 14 : 34));
  lampStand(b, m, LAMP, 1.05);
}
const LAMP = v3(-1.1, 0, 3.5), CART = v3(2.62, 0, 2.2), BOCK = v3(-2.75, 0, 2.35);

/** Fertiger zweirädriger Wagen: blauer Kasten, rote Räder, Deichsel nach vorn. */
function buildCart(a: Antik) {
  const { b, m } = a;
  b.within(frame(CART, -0.35), () => {
    const y = 0.6, blue = 0x2f6ea8;
    for (const s of [-1, 1]) b.within(frame(v3(s * 0.58, y, 0), 0, 0, Math.PI / 2), () => wood(b, m, 0.56, 9850 + s, { tone: 0xd8432c, hub: GOLD, tyre: true }));
    b.within(frame(v3(0, y, 0), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.001, -0.72], [0.035, -0.72], [0.035, 0.72], [0.001, 0.72]], 10, () => new THREE.Color(IRON_DARK)));
    for (let i = 0; i < 6; i++) b.slab(m.wood, -0.44 + i * 0.147, -0.3 + i * 0.147, y + 0.07, y + 0.12, -0.72, 0.62, shade(RAW, i + 60, 0.08), { bev: 0.008, under: true });
    for (const s of [-1, 1]) for (const k of [0, 1]) b.slab(m.wood, s * 0.44 - 0.02, s * 0.44 + 0.02, y + 0.13 + k * 0.17, y + 0.285 + k * 0.17, -0.72, 0.62, shade(blue, s + k, 0.07), { bev: 0.01, under: true });
    for (const z of [-0.72, 0.6]) for (const k of [0, 1]) b.slab(m.wood, -0.44, 0.44, y + 0.13 + k * 0.17, y + 0.285 + k * 0.17, z, z + 0.035, shade(blue, z + k + 5, 0.07), { bev: 0.01, under: true });
    for (const s of [-1, 1]) for (const z of [-0.7, 0.61]) b.beam(m.wood, v3(s * 0.45, y + 0.05, z), v3(s * 0.45, y + 0.56, z), 0.06, 0.06, new THREE.Color(GOLD), { bevel: 0.2 });
    for (const s of [-1, 1]) b.slab(m.gold, s * 0.462 - 0.004, s * 0.462 + 0.004, y + 0.24, y + 0.3, -0.66, 0.56, new THREE.Color(GOLD), { bev: 0 });
    b.beam(m.wood, v3(0, y + 0.02, 0.5), v3(0, 0.1, 1.62), 0.08, 0.08, shade(OAK, 8), { bevel: 0.2 }); b.beam(m.wood, v3(-0.28, 0.13, 1.56), v3(0.28, 0.13, 1.56), 0.07, 0.07, shade(OAK, 9), { bevel: 0.2 });
  });
}

/** Speichenbock: Nabe mit halb eingeschlagenen Speichen auf dem Block, daneben Felgenstücke. */
function buildBock(a: Antik) {
  const { b, m } = a;
  b.within(frame(BOCK, 0.4), () => {
    b.lathe(m.wood, [[0.28, -0.03], [0.26, 0.4], [0.24, 0.42], [0.001, 0.42]], 14, () => shade(0xb0804e, 3)); b.within(frame(v3(0, 0.56, 0)), () => wood(b, m, 0.6, 9860, { rimless: true, hub: 0xd9b27c }));
    for (let i = 0; i < 4; i++) { const at = v3(-0.62 + i * 0.05, 0.04 + i * 0.075, 0.5 - i * 0.02), qs = range(-0.62 + i * 0.1, 0.62 + i * 0.1, b.far ? 3 : 7); b.within(frame(at), () => { b.grid(m.wood, qs, [0.44, 0.56], (q, r) => ({ p: pol(q, r, 0.035).add(v3(0, 0, -0.5)), uv: [q, r], c: shade(RAW, i + 70, 0.1) })); b.grid(m.wood, qs, [-0.035, 0.035], (q, y) => ({ p: pol(q, 0.56, y).add(v3(0, 0, -0.5)), uv: [q, y], c: shade(RAW, i + 70, 0.1), s: 0.85 })); }); }
    b.beam(m.wood, v3(0.05, 0.75, 0.12), v3(0.42, 0.72, 0.3), 0.04, 0.04, shade(OAK, 6), { bevel: 0.2 }); b.beam(m.wood, v3(-0.02, 0.76, 0.02), v3(0.12, 0.76, 0.21), 0.13, 0.13, shade(0xb98350, 7), { bevel: 0.2 });
  });
}

const BLAZE = range(0, TAU, 6).slice(0, 6).map((q) => F.clone().add(pol(q + 0.3, 0.58, 0.24)));
const S: AntikYard = {
  key: 'wagnerei-1', distance: 55,
  fires: [...BLAZE.map((at, i) => ({ at, r: 0.13, h: 0.34, light: i ? 0 : 5, halo: false })), { at: LAMP.clone().setY(1.1), r: 0.15, h: 0.42, light: 4 }],
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x6a5344), 0.55 * spot(x, z, F.x, F.z, 1.6)); c.lerp(new THREE.Color(0xd0a870), 0.4 * spot(x, z, BOCK.x, BOCK.z, 1.2)); }, 0.95);
    buildHouse(t, a); buildHut(a); buildCourt(t, a);
    dressYard(t, R, rim, 50, 90, (x, z) => (z > 3.2 && Math.abs(x + 0.2) > 0.6 && Math.abs(x + 2) > 0.75 && x < 1.6) || z < -3.3 || x < -3.75 || (x > 3.4 && z < -0.6) || (x > 1.6 && z < -1.2));
  },
  moving: [
    {
      name: 'kran', at: C.clone().setY(0.36),
      build: (_t, a) => {
        const { b, m } = a, y = JIB - 0.36, red = 0xc23c2c;
        b.lathe(m.wood, [[0.001, 0], [0.13, 0], [0.12, 0.3], [0.105, y + 0.2], [0.001, y + 0.2]], 12, (q) => shade(OAK, Math.floor(q * 2), 0.09)); b.lathe(m.gold, [[0.12, y + 0.19], [0.12, y + 0.24], [0.05, y + 0.34], [0.001, y + 0.36]], 12, () => new THREE.Color(GOLD));
        for (const s of [-1, 1]) { b.beam(m.wood, v3(s * 0.1, y, -0.62), v3(s * 0.05, y, REACH + 0.1), 0.07, 0.13, shade(red, s, 0.06), { bevel: 0.12 }); b.beam(m.wood, v3(s * 0.1, y - 1.05, 0.05), v3(s * 0.07, y - 0.05, 1.15), 0.07, 0.09, shade(red, s + 3, 0.06), { bevel: 0.12 }); }
        b.within(frame(v3(0, y + 0.02, REACH), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.001, -0.05], [0.11, -0.05], [0.08, 0], [0.11, 0.05], [0.001, 0.05]], 16, () => new THREE.Color(BRONZE)));
        // Gegengewicht und Winde
        b.slab(m.marble, -0.2, 0.2, y - 0.42, y - 0.02, -0.8, -0.48, marble(7), { bev: 0.03, under: true });
        for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.2, 0.36, -0.05), v3(s * 0.2, 0.92, -0.3), 0.06, 0.1, shade(OAK, s + 20), { bevel: 0.15 });
        b.within(frame(v3(0, 0.82, -0.27), 0, 0, Math.PI / 2), () => { b.lathe(m.wood, [[0.001, -0.28], [0.05, -0.28], [0.05, -0.14], [0.09, -0.13], [0.09, 0.13], [0.05, 0.14], [0.05, 0.28], [0.001, 0.28]], 12, (_q, k) => new THREE.Color(k > 2 && k < 5 ? 0xe0c084 : OAK)); });
        b.tube(m.wood, [v3(0, 0.88, -0.32), v3(0, y + 0.13, -0.3)], [0.016], new THREE.Color(0xe8c890), 6); b.tube(m.wood, [v3(0, y + 0.13, -0.3), v3(0, y + 0.13, REACH)], [0.016], new THREE.Color(0xe8c890), 6);
      },
      move: (o, t) => { o.rotation.y = jibAt(cycle(t, T)); },
    },
    {
      // Rost: Eisenkreuz mit Stange in der Beckenmitte
      name: 'rost', at: P.clone().setY(GRATE),
      build: (_t, a) => { const { b, m } = a, c = new THREE.Color(IRON_DARK); for (const q of [0.78, 2.35]) b.beam(m.bronze, pol(q, -0.56, -0.03), pol(q, 0.56, -0.03), 0.06, 0.045, c, { bevel: 0.15 }); b.within(frame(v3(0, -0.03, 0)), () => b.lathe(m.bronze, [[0.36, -0.02], [0.41, -0.02], [0.41, 0.02], [0.36, 0.02], [0.36, -0.02]], 24, () => c)); b.beam(m.bronze, v3(0, -0.6, 0), v3(0, -0.04, 0), 0.09, 0.09, c, { bevel: 0.25 }); },
      move: (o, t) => { o.position.y = sinkAt(cycle(t, T)); },
    },
  ],
};

export const wagnereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Arbeitsplätze: vor Feuerring und Becken, am Speichenbock. */
export const WAGNEREI_WORK: WorkSpot[] = [
  { at: [-0.35, 2.75], face: Math.PI, job: 'führt den glühenden Reifen mit der Zange auf das Rad', path: [[-0.2, 4.1], [-0.35, 2.75]] },
  { at: [-2.3, 3.2], face: Math.PI + 0.5, job: 'schlägt Speichen in die Nabe', path: [[-1.95, 3.75], [-2.3, 3.2]] },
];

/** Reifen, Rad und Hebezeug. */
function tyring(g: THREE.Group, kit: BauKit, daylight: DaylightState, anims: Anim[]) {
  const m = antikMaterials(kit, daylight), hot = hotMetal(), rope = cord(g, m.wood, 0.017);
  const tyre = piece(g, (b) => hoop(b, hot.mat, new THREE.Color(IRON), RT - 0.037, RT, 48)), rad = piece(g, (b) => wood(b, m, RW, 9870, { hub: 0xcf5a38 }));
  const hook = piece(g, (b) => { const c = new THREE.Color(IRON_DARK); b.blob(m.bronze, v3(0, 0.52, 0), 0.06, 0.07, 0.06, c, 2, 1, 0, 10, 7); for (let k = 0; k < 3; k++) { const q = (k / 3) * TAU; b.beam(m.bronze, v3(0, 0.5, 0), pol(q, RT + 0.035, 0.24), 0.04, 0.035, c, { bevel: 0.15 }); b.beam(m.bronze, pol(q, RT + 0.035, 0.26), pol(q, RT + 0.035, -0.07), 0.04, 0.03, c, { bevel: 0.15 }); b.beam(m.bronze, pol(q, RT + 0.05, -0.07), pol(q, RT - 0.05, -0.07), 0.04, 0.02, c, { bevel: 0.1 }); } });
  const step = (time: number) => {
    const t = cycle(time, T), w = wheelAt(t), y = tyreAt(t), a = jibAt(t), heat = heatAt(t), tip = C.clone().add(pol(a, REACH, 0)), s = 1 + 0.05 * heat;
    rad.visible = w.on; rad.position.copy(w.p); rad.quaternion.copy(w.q);
    tyre.visible = y.on; tyre.position.copy(y.p); tyre.quaternion.copy(y.q); tyre.scale.set(s, 1, s); hot.set(heat);
    const h = hookAt(t); hook.position.copy(tip).setY(h); hook.rotation.y = a; const o = 1 + 0.12 * openAt(t); hook.scale.set(o, 1, o);
    stretch(rope, v3(tip.x, h + 0.55, tip.z), v3(tip.x, JIB + 0.05, tip.z));
  };
  step(0); anims.push(step);
}

/** Wagnerei fürs Spiel: Reifen aufziehen, Feuer, Becken mit Zu- und Überlauf, Dampf. */
export function buildWagnerei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), run = waterMaterial(anims, 1.1), fall = waterMaterial(anims, 2.2);
  for (const q of [0, 1.571, 3.142, 4.712]) embers(g, anims, F.clone().add(pol(q, 0.58, 0.22)), 0.42, 0.42, 9880 + q);
  tyring(g, kit, daylight, anims);
  g.add(pool(0.84, WATER, P, poolMaterial(anims)));
  g.add(ribbon([v3(1.93, 0.88, 1.315), v3(1.86, 0.84, 1.28), v3(1.78, 0.68, 1.245), v3(1.74, WATER, 1.225)], 0.06, fall));
  g.add(drainWater([v3(P.x, WATER, P.z + 0.72), v3(P.x, WATER - 0.01, P.z + 0.96), ...DRAIN.map((p) => p.clone().setY(p.y + 0.03))], 0.25, run));
  steam(g, daylight, anims, P.clone().setY(0.5), (t) => { const u = cycle(t, T) - 19.6; return u > 6 ? -1 : u; }, { n: 34, size: 0.95, height: 2.1, during: 2.6 });
  return g;
}
