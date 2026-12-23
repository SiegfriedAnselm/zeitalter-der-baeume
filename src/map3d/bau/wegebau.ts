// Wegebau (Epoche 4, s_roads): Bauhof der Straßenbauer. Aus der Luke des Steinhauses rutscht Schlacke in das Pochwerk, das Wasserrad dreht die
// Daumenwelle, und deren Daumen heben die eisernen Stempel, die zu Schotter pochen. Der Schotter rutscht vorn in eine Kippmulde, die sich über dem
// Haufen leert. Davor liegt ein Stück Römerstraße mit offenen Schichten: Grube, große Steine, Schotter, Feinkies, Pflaster aus Vielecken mit
// Randsteinen. Dazu Meilenstein, Groma zum Fluchten, rot-weiße Stäbe. Das Wasser läuft aus der Radgrube durch den Graben in den Gully.
// Alles in Metern (Platz 4 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { BRONZE, IVORY, lampStand, marble, OAK, RED } from './antike';
import { antikModel, buildAntikYard, drainChannel, drainWater, stoneWall, type Antik, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { tileRoof } from './bronze';
import { spot } from './erz';
import { IRON_DARK, piece } from './esse';
import { cycle, foamMaterial, poolMaterial, pour, ribbon, sheet, slide, track, waterMaterial } from './fliessen';
import { hash01, type BauKit } from './kit';
import { bucketWheel, letters } from './kultur';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';
import { drops, STONE } from './wasserbau';

const R = 3.9;
const rim = (a: number) => 3.6 + 0.1 * Math.sin(a * 4 + 0.4) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 9501) - 0.5) * 0.35;
/** Schlacke, Schotter, Feinkies, Basaltpflaster. */
const CINDER = [0x4e4a58, 0x5d5566, 0x463f49, 0x6f5a55], GRAVEL = [0x8b8590, 0xa09890, 0x777480, 0xb0a79a], FINE = [0xc9b38c, 0xb9a27c, 0xd6c29c], BASALT = [0x7d8894, 0x8e979f, 0x6f7a88, 0x9a9c9e, 0x87908e];

const H = { x0: -1.25, x1: 2.35, z0: -3.05, z1: -1.4, eave: 2.55, ridge: 3.4 };
/** Pochwerk: Mitte, Welle, Stempel; Wasserrad. */
const MX = 0.3, AX = v3(MX, 1.35, 0.15), STAMPS = [-0.66, -0.22, 0.22, 0.66], SZ = -0.21, BED = 0.52, ARM = 0.36, LOW = 0.35, WH = v3(-2.05, AX.y, AX.z), WR = 0.95, WW = 0.46;
const FLUME = [v3(WH.x, 2.5, -1.75), v3(WH.x, 2.42, 0)], DRAIN = [v3(WH.x, 0.12, 1.0), v3(WH.x - 0.3, 0.1, 1.28), v3(WH.x - 0.85, 0.085, 1.4)];
const HATCH = { y: 1.55, w: 0.62, h: 0.62 }, TUB = v3(MX, 0.5, 1.02), HEAP = v3(MX, 0, 1.42);
/** Straße: Länge, Ränder, Schichtgrenzen (von links offen nach rechts fertig). */
const ROAD = { x0: -2.55, x1: 2.55, z0: 1.92, z1: 3.02 }, CUT = [-1.95, -1.15, -0.45, 0.15];

// ── Ablauf ──────────────────────────────────────────

const SPIN = 1.15, T = 14, STEP = Math.PI / 2;
/** Hub des Stempels `i`: Der Daumen hebt, lässt los, der Stempel fällt. */
const lift = (i: number, t: number) => { const f = cycle((SPIN * t) / STEP + i / 4, 1); if (f < 0.62) return ARM * (Math.sin(f * STEP - LOW) + Math.sin(LOW)); const k = (f - 0.62) / 0.12; return Math.max(0, ARM * (Math.sin(0.62 * STEP - LOW) + Math.sin(LOW)) * (1 - k * k)); };
const tipAt = (t: number) => track(t, [[9.8, 0], [10.7, 1], [12, 1], [13.2, 0]]), full = (t: number) => track(t, [[0.9, 0], [9.4, 1], [10.3, 1], [11.4, 0]]);

// ── Haus und Pochwerk ───────────────────────────────

function buildHouse(t: UrzeitBuilder, a: Antik) {
  const { b, m, bronze } = a, W = H.x1 - H.x0, D = H.z1 - H.z0, xc = (H.x0 + H.x1) / 2, zc = (H.z0 + H.z1) / 2, wall = { T: 0.22 };
  b.slab(m.marble, H.x0 - 0.1, H.x1 + 0.1, -0.05, 0.14, H.z0 - 0.08, H.z1 + 0.1, pick(BASALT, 2), { bev: 0.03 });
  b.within(frame(v3(xc, 0, H.z1)), () => stoneWall(a, W, H.eave, [{ x: MX - xc, y: HATCH.y, w: HATCH.w, h: HATCH.h, open: true }, { x: 1.2, y: 0.12, w: 0.75, h: 1.62, door: true }, { x: -1.3, y: 1.25, w: 0.5, h: 0.72 }], 9510, wall));
  b.within(frame(v3(xc, 0, H.z0), Math.PI), () => stoneWall(a, W, H.eave, [{ x: -0.9, y: 1.25, w: 0.55, h: 0.75 }, { x: 0.9, y: 1.25, w: 0.55, h: 0.75 }], 9520, wall));
  for (const s of [-1, 1]) {
    const x = s < 0 ? H.x0 : H.x1, e = H.eave - 0.01, c = new THREE.Color(0xf0dfbd);
    b.within(frame(v3(x, 0, zc), (s * Math.PI) / 2), () => stoneWall(a, D, H.eave, [{ x: 0, y: 1.25, w: 0.55, h: 0.75 }], 9530 + s, wall));
    if (s > 0) b.tri(bronze.plaster, v3(x, e, H.z1), v3(x, e, H.z0), v3(x, H.ridge, zc), c); else b.tri(bronze.plaster, v3(x, e, H.z0), v3(x, e, H.z1), v3(x, H.ridge, zc), c);
  }
  b.quad(m.marble, v3(H.x0 + 0.2, 0.14, H.z1 - 0.8), v3(H.x1 - 0.2, 0.14, H.z1 - 0.8), v3(H.x1 - 0.2, H.eave, H.z1 - 0.8), v3(H.x0 + 0.2, H.eave, H.z1 - 0.8), new THREE.Color(0x2b221d));
  // Ecksteine und Sockel aus Basalt, gelbes Wandband
  for (const x of [H.x0, H.x1]) for (let j = 0; j < 6; j++) { const w = j % 2 ? 0.16 : 0.26; for (const z of [H.z0, H.z1]) b.slab(m.marble, x - (x < 0 ? 0.04 : w), x + (x < 0 ? w : 0.04), 0.14 + j * 0.395, 0.52 + j * 0.395, z - (z === H.z1 ? w : 0.04), z + (z === H.z1 ? 0.04 : w), pick(BASALT, j + x * 3 + z), { bev: 0.02 }); }
  tileRoof(b, bronze, H.x0 - 0.18, H.x1 + 0.18, zc, D / 2, H.eave, H.ridge, 0.24, 6, 9540, 0.25);
  b.slab(m.wood, 0.95, 1.95, 2.02, 2.28, H.z1 + 0.03, H.z1 + 0.09, new THREE.Color(RED), { bev: 0.012, under: true });
  if (!b.far) b.within(frame(v3(1.45, 2.15, H.z1 + 0.095)), () => letters(t, 'ΟΔΟΣ', 0.15, (x, y) => v3(x, y - 0.075, 0), () => v3(0, 0, 1), IVORY, { gap: 0.35 }));
}

/** Offene Rinne aus drei Brettern von `p` nach `q`. */
function trough(a: Antik, p: V, q: V, w: number, h: number, seed: number) {
  const { b, m } = a; b.beam(m.wood, p, q, w, 0.045, shade(0xb98654, seed, 0.08), { bevel: 0.05 });
  for (const s of [-1, 1]) b.beam(m.wood, p.clone().add(v3((s * w) / 2, h / 2, 0)), q.clone().add(v3((s * w) / 2, h / 2, 0)), 0.045, h, shade(0xc79560, seed + s, 0.08), { bevel: 0.08 });
}
const SLAG_WAY = [v3(MX, 1.68, H.z1 - 0.25), v3(MX, 1.6, H.z1 + 0.1), v3(MX, 0.92, -0.52), v3(MX, 0.6, -0.36)], GRAVEL_WAY = [v3(MX, 0.62, 0.02), v3(MX, 0.58, 0.12), v3(MX, 0.47 + 0.2, 0.55), v3(MX, 0.6, 0.85), v3(MX, 0.42, 0.98)];

function buildMill(a: Antik) {
  const { b, m } = a, c = (s: number) => shade(OAK, 9550 + s, 0.09), x0 = MX - 1.05, x1 = MX + 1.05;
  // Pochtrog aus Stein mit Eisenboden
  b.slab(m.marble, x0, x1, -0.05, BED - 0.04, SZ - 0.3, SZ + 0.3, pick(BASALT, 1), { bev: 0.03 }); b.slab(m.bronze, x0 + 0.1, x1 - 0.1, BED - 0.05, BED - 0.02, SZ - 0.2, SZ + 0.2, new THREE.Color(IRON_DARK), { bev: 0.004 });
  for (const s of [-1, 1]) { const x = s < 0 ? x0 : x1; b.slab(m.marble, x - 0.06, x + 0.06, 0, BED + 0.2, SZ - 0.3, SZ + 0.3, pick(BASALT, s + 5), { bev: 0.02 }); for (const f of [-1, 1]) b.slab(m.marble, f < 0 ? x0 + 0.04 : MX + 0.3, f < 0 ? MX - 0.3 : x1 - 0.04, BED - 0.06, BED + (s < 0 ? 0.18 : 0.12), SZ + s * 0.25 - 0.05, SZ + s * 0.25 + 0.05, pick(BASALT, s + f * 3 + 9), { bev: 0.015 }); }
  if (!b.far) for (let i = 0; i < 44; i++) { const r = 0.03 + 0.04 * hash01(i + 40); b.blob(m.marble, v3(x0 + 0.14 + hash01(i) * 1.82, BED + r * 0.3, SZ + (hash01(i + 9) - 0.5) * 0.36), r, r * 0.7, r, pick(i % 2 ? CINDER : GRAVEL, i), i, 0.6, 0.25, 6, 4); }
  // Gerüst: Ständer, zwei Führungsriegel, Kopfbalken
  for (const s of [-1, 1]) {
    const x = MX + s * 0.98; b.beam(m.wood, v3(x, 0, SZ - 0.02), v3(x, 2.72, SZ - 0.02), 0.15, 0.17, c(s), { bevel: 0.12 });
    b.beam(m.wood, v3(x, 1.02, AX.z + 0.35), v3(x, 2.3, SZ + 0.05), 0.09, 0.1, c(s + 3), { bevel: 0.15 }); b.beam(m.wood, v3(x, 0, AX.z), v3(x, AX.y - 0.12, AX.z), 0.16, 0.14, c(s + 5), { bevel: 0.12 }); b.beam(m.wood, v3(x, 1.03, SZ), v3(x, 1.03, AX.z + 0.4), 0.09, 0.1, c(s + 6), { bevel: 0.12 });
    b.within(frame(v3(x, AX.y, AX.z), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.08, -0.09], [0.15, -0.09], [0.15, 0.09], [0.08, 0.09]], 16, () => new THREE.Color(BRONZE)));
  }
  for (const y of [1.86, 2.5]) for (const f of [-1, 1]) b.beam(m.wood, v3(x0 - 0.06, y, SZ + f * 0.1), v3(x1 + 0.06, y, SZ + f * 0.1), 0.07, 0.13, new THREE.Color(0xc23c2c), { bevel: 0.12 });
  b.slab(m.wood, x0 - 0.1, x1 + 0.1, 2.7, 2.78, SZ - 0.18, SZ + 0.16, c(8), { bev: 0.015, under: true });
  // Rutschen: Schlacke hinein, Schotter hinaus
  trough(a, v3(MX, 1.55, H.z1 - 0.1), v3(MX, 0.86, -0.5), 0.5, 0.2, 9560); for (const s of [-1, 1]) b.beam(m.wood, v3(MX + s * 0.22, 0, -0.95), v3(MX + s * 0.22, 1.1, -0.95), 0.08, 0.08, c(s + 12), { bevel: 0.15 });
  trough(a, v3(MX, 0.55, SZ + 0.24), v3(MX, 0.61, 0.62).setY(0.44), 0.46, 0.16, 9563);
  // Böcke der Kippmulde
  for (const s of [-1, 1]) { b.beam(m.wood, v3(MX + s * 0.46, 0, TUB.z - 0.14), v3(MX + s * 0.46, TUB.y, TUB.z), 0.07, 0.07, c(s + 15), { bevel: 0.15 }); b.beam(m.wood, v3(MX + s * 0.46, 0, TUB.z + 0.14), v3(MX + s * 0.46, TUB.y, TUB.z), 0.07, 0.07, c(s + 17), { bevel: 0.15 }); }
}

function buildWater(a: Antik) {
  const { b, m } = a, tone = (s: number) => pick(STONE, 9570 + s), g = WW / 2 + 0.12;
  // Pfeiler mit Becken aus Stein, Rohr, Rinne auf Böcken
  for (let j = 0; j < (b.far ? 1 : 6); j++) { const h = b.far ? 2.3 : 0.383; b.slab(m.marble, WH.x - 0.34, WH.x + 0.34, j * h - (j ? 0 : 0.05), (j + 1) * h, -2.35, -1.68, tone(j), { bev: 0.025 }); }
  b.slab(m.marble, WH.x - 0.44, WH.x + 0.44, 2.28, 2.4, -2.45, -1.58, marble(3), { bev: 0.02, under: true });
  for (const [xa, xb, za, zb] of [[-0.44, -0.32, -2.45, -1.58], [0.32, 0.44, -2.45, -1.58], [-0.32, 0.32, -2.45, -2.33], [-0.32, -0.2, -1.7, -1.58], [0.2, 0.32, -1.7, -1.58]]) b.slab(m.marble, WH.x + xa, WH.x + xb, 2.4, 2.66, za, zb, marble(xa * 9 + za), { bev: 0.015 });
  b.tube(m.bronze, [v3(WH.x - 0.6, 0, -2.0), v3(WH.x - 0.6, 2.75, -2.0), v3(WH.x - 0.5, 2.9, -2.0), v3(WH.x - 0.28, 2.9, -2.0), v3(WH.x - 0.16, 2.78, -2.0)], [0.05], new THREE.Color(0x9ba4ae), 9);
  trough(a, v3(WH.x, 2.42, -1.62), v3(WH.x, 2.35, 0.02), 0.36, 0.18, 9580); for (const s of [-1, 1]) b.beam(m.wood, v3(WH.x + s * 0.36, 0, -0.95), v3(WH.x + s * 0.17, 2.36, -0.95), 0.08, 0.08, shade(OAK, s + 30), { bevel: 0.15 }); b.beam(m.wood, v3(WH.x - 0.26, 1.5, -0.95), v3(WH.x + 0.26, 1.5, -0.95), 0.07, 0.07, shade(OAK, 33), { bevel: 0.15 });
  // Radgrube, Lagerbock außen, Ablauf
  for (const s of [-1, 1]) b.slab(m.marble, WH.x + s * g - 0.07, WH.x + s * g + 0.07, -0.04, 0.28, WH.z - 0.95, WH.z + 0.85, tone(s + 20), { bev: 0.02 }); b.slab(m.marble, WH.x - g - 0.07, WH.x + g + 0.07, -0.04, 0.28, WH.z - 1.08, WH.z - 0.95, tone(23), { bev: 0.02 });
  b.quad(m.marble, v3(WH.x - g, 0.03, WH.z + 0.85), v3(WH.x + g, 0.03, WH.z + 0.85), v3(WH.x + g, 0.03, WH.z - 0.95), v3(WH.x - g, 0.03, WH.z - 0.95), new THREE.Color(0x7d958f));
  b.slab(m.marble, WH.x - g - 0.32, WH.x - g - 0.1, -0.04, AX.y - 0.08, AX.z - 0.15, AX.z + 0.15, pick(BASALT, 8), { bev: 0.025 });
  drainChannel(b, m, DRAIN, 0.36, 9590);
}

// ── Straße ──────────────────────────────────────────

/** Vieleckiger Pflasterstein mit leicht gewölbter Oberseite. */
function flag(a: Antik, pts: Array<[number, number]>, y0: number, y1: number, c: THREE.Color) {
  const { b, m } = a, n = pts.length, cx = pts.reduce((s, p) => s + p[0], 0) / n, cz = pts.reduce((s, p) => s + p[1], 0) / n, at = (p: [number, number], k: number, y: number) => v3(cx + (p[0] - cx) * k, y, cz + (p[1] - cz) * k);
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; b.tri(m.marble, v3(cx, y1, cz), at(p, 0.86, y1), at(q, 0.86, y1), c); b.quad(m.marble, at(p, 0.86, y1), at(p, 0.96, y1 - 0.025), at(q, 0.96, y1 - 0.025), at(q, 0.86, y1), c.clone().multiplyScalar(0.9)); if (!b.far) b.quad(m.marble, at(p, 0.96, y1 - 0.025), at(p, 0.97, y0), at(q, 0.97, y0), at(q, 0.96, y1 - 0.025), c.clone().multiplyScalar(0.7)); }
}

function buildRoad(a: Antik) {
  const { b, m } = a, { x0, x1, z0, z1 } = ROAD, W = z1 - z0, zc = (z0 + z1) / 2;
  const bed = (xa: number, xb: number, y: number, c: number) => b.slab(m.soil, xa, xb, -0.05, y, z0 + 0.02, z1 - 0.02, new THREE.Color(c), { bev: 0.01, tile: 0.6 });
  bed(x0 + 0.05, CUT[0], 0.022, 0x6f5238); bed(CUT[0], CUT[1], 0.045, 0x86725c); bed(CUT[1], CUT[2], 0.11, 0x8d8784); bed(CUT[2], CUT[3], 0.155, 0xcbb68f); bed(CUT[3], x1, 0.165, 0xb9a47e);
  const strew = (xa: number, xb: number, y: number, n: number, r: number, tones: number[], s: number, flat = 0.6) => { for (let i = 0; i < (b.far ? n * 0.3 : n); i++) { const k = r * (0.7 + 0.6 * hash01(s + i * 3)); b.blob(m.marble, v3(xa + hash01(s + i * 5) * (xb - xa), y + k * 0.15, z0 + 0.08 + hash01(s + i * 7) * (W - 0.16)), k, k * flat, k * 0.85, pick(tones, s + i), s + i, 0.6, 0.2, r > 0.06 ? 8 : 5, r > 0.06 ? 5 : 3); } };
  // große Steine dicht an dicht, dann Schotter, dann Feinkies
  for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const k = 0.085 + 0.025 * hash01(i * 7 + j); b.blob(m.marble, v3(CUT[0] + 0.1 + i * 0.165 + (j % 2) * 0.05, 0.06, z0 + 0.1 + j * 0.15), k, k * 0.62, k * 0.92, pick(STONE, i * 9 + j), i * 9 + j, 0.6, 0.14, b.far ? 6 : 10, b.far ? 3 : 6); }
  strew(CUT[1] + 0.02, CUT[2] + 0.04, 0.115, 150, 0.036, GRAVEL, 9600); strew(CUT[2] + 0.03, CUT[3] + 0.05, 0.155, 90, 0.02, FINE, 9700);
  // Pflaster: versetztes Sechseckgitter mit verschobenen Ecken
  const sx = 0.36, sz = 0.3, J = (i: number, j: number): [number, number] => { const x = CUT[3] + 0.04 + i * (sx / 2), z = z0 + 0.03 + j * sz + ((i + j) % 2 ? -0.05 : 0.05), edge = j <= 0 || j * sz >= W - 0.2; return [Math.min(x1 - 0.01, x + (hash01(i * 31 + j * 7 + 5) - 0.5) * 0.09), edge ? THREE.MathUtils.clamp(z, z0 + 0.02, z1 - 0.02) : z + (hash01(i * 13 + j * 17) - 0.5) * 0.08]; };
  const ni = Math.floor((x1 - CUT[3]) / (sx / 2)) - 1, nj = Math.round((W - 0.05) / sz);
  for (let j = 0; j < nj; j++) for (let i = j % 2; i < ni + 2; i += 2) { const p: Array<[number, number]> = [J(i, j), J(i, j + 1), J(i + 1, j + 1), J(i + 2, j + 1), J(i + 2, j), J(i + 1, j)]; if ((i < 2 && hash01(j + 3) > 0.6) || p[0][0] > x1 - 0.12) continue; flag(a, p, 0.15, 0.225 + 0.012 * hash01(i + j * 9), pick(BASALT, i * 5 + j)); }
  // Randsteine, links noch nicht gesetzt
  for (const [z, s] of [[z0 - 0.07, 1], [z1 + 0.07, 2]] as const) { const from = s === 1 ? CUT[2] : CUT[2] + 0.35, n = Math.round((x1 - from) / 0.42), w = (x1 - from) / n; for (let i = 0; i < n; i++) b.slab(m.marble, from + i * w + 0.008, from + (i + 1) * w - 0.008, -0.05, 0.235 + 0.012 * hash01(i + s), z - 0.075, z + 0.075, pick(STONE, i * 3 + s + 40), { bev: 0.02 }); }
  for (const s of [-1, 1]) b.beam(m.wood, v3(x0, 0.03, zc + s * (W / 2 + 0.02)), v3(s < 0 ? CUT[2] - 0.04 : CUT[2] + 0.3, 0.03, zc + s * (W / 2 + 0.02)), 0.04, 0.11, shade(OAK, s + 50), { bevel: 0.08 });
}

function buildTools(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a;
  // Schotterhaufen unter der Mulde
  b.within(frame(HEAP), () => { b.lathe(m.marble, [[0.4, -0.02], [0.32, 0.09], [0.16, 0.19], [0.001, 0.23]], 14, (_q, k) => shade(0x8b8488, k)); for (let i = 0; i < (b.far ? 18 : 130); i++) { const q = hash01(i) * TAU, r = Math.sqrt(hash01(i + 300)) * 0.44, k = 0.028 + 0.022 * hash01(i + 70); b.blob(m.marble, pol(q, r, Math.max(0.01, 0.235 * (1 - r / 0.44))), k, k * 0.75, k, pick(GRAVEL, i), i, 0.6, 0.25, 5, 3); } });
  // Meilenstein
  b.within(frame(v3(2.95, 0, 1.62), 0.25), () => { b.slab(m.marble, -0.2, 0.2, -0.04, 0.2, -0.2, 0.2, pick(STONE, 1), { bev: 0.02 }); b.lathe(m.marble, [[0.155, 0.2], [0.14, 1.28], [0.15, 1.3], [0.12, 1.36], [0.001, 1.4]], 22, () => new THREE.Color(0xe6dac2)); if (!b.far) for (const [y, w] of [[1.06, 'ΜΙ'], [0.84, 'ΧΙΙ']] as const) letters(t, w, 0.14, (x, u) => { const q = x / 0.15; return pol(q, 0.149, y + u - 0.07); }, (q) => v3(q.x, 0, q.z).normalize(), 0xb8402e, { gap: 0.4 }); });
  // Groma: Stab mit drehbarem Kreuz und vier Loten
  b.within(frame(v3(-3.05, 0, 2.15), 0.4), () => { b.beam(m.wood, v3(0, 0, 0), v3(0, 1.45, 0), 0.045, 0.045, shade(OAK, 60), { bevel: 0.25 }); b.beam(m.bronze, v3(0, 1.45, 0), v3(0.16, 1.5, 0), 0.03, 0.03, new THREE.Color(BRONZE), { bevel: 0.2 }); for (const q of [0.785, 2.356]) b.beam(m.wood, pol(q, -0.34, 1.53).add(v3(0.16, 0, 0)), pol(q, 0.34, 1.53).add(v3(0.16, 0, 0)), 0.035, 0.03, new THREE.Color(0xd8432c), { bevel: 0.15 }); for (let k = 0; k < 4; k++) { const p = pol(0.785 + k * 1.571, 0.32, 0).add(v3(0.16, 0, 0)); b.tube(m.wood, [p.clone().setY(1.52), p.clone().setY(0.95)], [0.006], new THREE.Color(0xe8d8b0), 4); b.within(frame(p.clone().setY(0.87)), () => b.lathe(m.bronze, [[0.001, 0], [0.028, 0.05], [0.02, 0.085], [0.001, 0.09]], 8, () => new THREE.Color(BRONZE))); } });
  // Fluchtstäbe
  for (const [i, [x, z]] of ([[-2.75, 1.7], [-2.75, 3.0], [2.72, 3.0]] as const).entries()) for (let j = 0; j < 5; j++) b.beam(m.wood, v3(x, j * 0.29, z), v3(x, (j + 1) * 0.29, z), 0.04, 0.04, new THREE.Color((i + j) % 2 ? IVORY : 0xd8432c), { bevel: 0.2 });
  // Vorrat an Pflastersteinen, Randsteine
  b.within(frame(v3(2.75, 0, 0.1), 0.15), () => { for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { if (j === 3 && i) continue; const n = 6, qs = range(0, TAU, n).slice(0, n); flag(a, qs.map((q): [number, number] => { const r = 0.235 * (0.85 + 0.25 * hash01(j * 9 + i * 31 + q)); return [Math.sin(q) * r + (hash01(i + j * 3) - 0.5) * 0.05, Math.cos(q) * r + (i - 0.5) * 0.5]; }), j * 0.12, (j + 1) * 0.12 - 0.005, pick(BASALT, i * 3 + j * 5)); } });
  b.within(frame(v3(3.0, 0, -1.15), 0.2), () => { for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - j; i++) b.slab(m.marble, -0.42, 0.42, j * 0.17, (j + 1) * 0.17 - 0.006, -0.3 + i * 0.2 + j * 0.1, -0.115 + i * 0.2 + j * 0.1, pick(STONE, i + j * 4 + 60), { bev: 0.02, under: true }); });
  // Hacke, Schaufel, Ramme an der Hauswand
  for (const [i, x] of [-0.98, -0.8].entries()) { b.beam(m.wood, v3(x, 0.14, H.z1 + 0.3), v3(x + 0.05, 1.5, H.z1 + 0.05), 0.035, 0.035, shade(OAK, i + 80), { bevel: 0.2 }); if (i) b.beam(m.bronze, v3(x - 0.14, 1.42, H.z1 + 0.09), v3(x + 0.24, 1.38, H.z1 + 0.09), 0.05, 0.035, new THREE.Color(IRON_DARK), { bevel: 0.2 }); else b.slab(m.bronze, x - 0.07, x + 0.15, 1.36, 1.62, H.z1 + 0.05, H.z1 + 0.07, new THREE.Color(IRON_DARK), { bev: 0.004 }); }
  b.within(frame(v3(-0.72, 0.13, 2.18), 0.2), () => { b.lathe(m.wood, [[0.12, 0], [0.12, 0.05], [0.09, 0.3], [0.045, 0.36], [0.03, 0.8], [0.001, 0.82]], 12, (_q, k) => new THREE.Color(k < 2 ? IRON_DARK : 0xb98654)); b.beam(m.wood, v3(-0.2, 0.7, 0), v3(0.2, 0.7, 0), 0.04, 0.04, shade(OAK, 88), { bevel: 0.2 }); });
  lampStand(b, m, LAMP, 1.05);
}
const LAMP = v3(1.75, 0, -0.75);

const S: AntikYard = {
  key: 'wegebau-1', distance: 55,
  fires: [{ at: LAMP.clone().setY(1.1), r: 0.15, h: 0.42, light: 4 }],
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x8a7f78), 0.5 * spot(x, z, MX, 0.9, 1.5)); }, 0.95);
    buildHouse(t, a); buildMill(a); buildWater(a); buildRoad(a); buildTools(t, a);
    dressYard(t, R, rim, 45, 80, (x, z) => (z > 3.25 && Math.abs(x - 0.1) > 0.65) || z < -3.25 || (x < -2.8 && z < 1) || (x > 3.4 && z > -2 && z < 0.7));
  },
  moving: [
    {
      // Wasserrad und Daumenwelle
      name: 'welle', at: AX,
      build: (_t, a) => {
        const { b, m } = a, L = 0.04 + 1.05, x = WH.x - AX.x; b.within(frame(v3(x, 0, 0)), () => bucketWheel(b, m, WR, WW, 12, 9650));
        b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => b.lathe(m.wood, [[0.001, x - WW / 2 - 0.35], [0.085, x - WW / 2 - 0.35], [0.085, L], [0.001, L]], 12, (q) => shade(OAK, Math.floor(q * 2), 0.1)));
        for (const [i, sx] of STAMPS.entries()) { b.within(frame(v3(sx, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.088, -0.05], [0.105, -0.05], [0.105, 0.05], [0.088, 0.05]], 14, () => new THREE.Color(IRON_DARK))); for (let k = 0; k < 4; k++) { const q = -LOW + (i / 4 + k) * STEP; b.beam(m.wood, v3(sx, Math.sin(q) * 0.07, -Math.cos(q) * 0.07), v3(sx, Math.sin(q) * ARM, -Math.cos(q) * ARM), 0.08, 0.07, shade(0xd0a060, i * 4 + k, 0.08), { w1: 0.07, bevel: 0.15 }); } }
      },
      move: (o, t) => { o.rotation.x = t * SPIN; },
    },
    ...STAMPS.map((sx, i) => ({
      name: `stempel${i}`, at: v3(MX + sx, BED, SZ),
      build: (_t: UrzeitBuilder, a: Antik) => { const { b, m } = a, y = AX.y - ARM * Math.sin(LOW) - BED; b.beam(m.wood, v3(0, 0.26, 0), v3(0, 2.28, 0), 0.12, 0.12, shade(0xc79560, i, 0.08), { bevel: 0.1 }); b.slab(m.bronze, -0.095, 0.095, 0, 0.28, -0.095, 0.095, new THREE.Color(IRON_DARK), { bev: 0.015, under: true }); b.beam(m.wood, v3(0, y + 0.05, 0.04), v3(0, y + 0.05, 0.17), 0.09, 0.07, shade(0xd0a060, i + 5), { bevel: 0.1 }); b.slab(m.bronze, -0.07, 0.07, y + 0.1, y + 0.13, -0.07, 0.07, new THREE.Color(BRONZE), { bev: 0.004, under: true }); },
      move: (o: THREE.Object3D, t: number) => { o.position.y = lift(i, t); },
    })),
    {
      // Kippmulde
      name: 'mulde', at: TUB,
      build: (_t, a) => { const { b, m } = a, w = 0.36, c = (s: number) => shade(0x3f7fb5, s, 0.07), P = (x: number, y: number, z: number) => v3(x, y, z); b.slab(m.wood, -w, w, -0.2, -0.16, -0.16, 0.16, c(1), { bev: 0.008, under: true }); for (const s of [-1, 1]) { b.beam(m.wood, P(0, -0.18, s * 0.17), P(0, 0.12, s * 0.27), w * 2, 0.035, c(s + 3), { up: v3(0, 0, 1), bevel: 0.03 }); b.beam(m.wood, P(s * w, -0.03, -0.23), P(s * w, -0.03, 0.23), 0.035, 0.3, c(s + 5), { bevel: 0.05 }); b.beam(m.bronze, P(s * w, 0, 0), P(s * 0.5, 0, 0), 0.045, 0.045, new THREE.Color(IRON_DARK), { bevel: 0.2 }); } },
      move: (o, t) => { o.rotation.x = 1.9 * tipAt(cycle(t, T)); },
    },
  ],
};

export const wegebauModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Arbeitsplätze: vor der Straße beim Pflastern, neben der Kippmulde. */
export const WEGEBAU_WORK: WorkSpot[] = [
  { at: [0.1, 3.4], face: Math.PI, job: 'setzt Pflastersteine und klopft sie fest', path: [[0.1, 3.85], [0.1, 3.4]] },
  { at: [1.2, 1.35], face: -Math.PI / 2, job: 'schaufelt Schotter vom Haufen', path: [[3.45, 0.98], [2.2, 1.0], [1.2, 1.35]] },
];

/** Wegebau fürs Spiel: Pochwerk, Schlacke, Schotter, Kippmulde, Wasser. */
export function buildWegebau(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), run = waterMaterial(anims, 1.1), fall = waterMaterial(anims, 2.4), calm = poolMaterial(anims), age = (off: number) => (t: number) => cycle(t, T) - off;
  slide(g, anims, SLAG_WAY, { n: 26, size: 0.06, tones: CINDER, time: 5, loads: 5, width: 0.4, seed: 9660 });
  pour(g, anims, GRAVEL_WAY, { n: 90, size: 0.032, tones: GRAVEL, time: 1.3, during: 8, width: 0.38, seed: 9670, age: age(0), ease: 1.2 });
  pour(g, anims, [v3(MX, 0.55, 1.2), v3(MX, 0.5, 1.36), v3(MX, 0.22, 1.44), v3(MX, 0.04, 1.62)], { n: 70, size: 0.036, tones: GRAVEL, time: 0.8, during: 1.2, width: 0.55, seed: 9680, age: age(10.2), ease: 1.5 });
  // Füllung der Mulde
  const fillUp = new THREE.Group(); fillUp.position.copy(TUB); g.add(fillUp);
  const load = piece(fillUp, (b) => { const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }); for (let i = 0; i < 70; i++) { const x = (hash01(i) - 0.5) * 0.62, z = (hash01(i + 80) - 0.5) * 0.38, k = 0.04 + 0.02 * hash01(i + 9); b.blob(mat, v3(x, 0.05 * (1 - Math.abs(z) * 4), z), k, k * 0.8, k, pick(GRAVEL, i), i, 0.6, 0.25, 6, 4); } });
  const step = (time: number) => { const t = cycle(time, T), f = full(t); fillUp.rotation.x = 1.9 * tipAt(t); load.visible = f > 0.03; load.position.y = -0.15 + 0.2 * f; load.scale.set(1, 1, 0.75 + 0.3 * f); };
  step(0); anims.push(step);
  // Wasser: Rohr, Becken, Rinne, Rad, Grube, Graben
  const [p, q] = FLUME, flat = (x0: number, x1: number, z0: number, z1: number, y: number, mat: THREE.Material) => { const s = sheet([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], mat); s.position.y = y; g.add(s); };
  flat(WH.x - 0.32, WH.x + 0.32, -2.33, -1.6, 2.55, calm); g.add(ribbon([v3(WH.x - 0.165, 2.8, -2), v3(WH.x - 0.14, 2.72, -2), v3(WH.x - 0.13, 2.55, -2)], 0.08, fall));
  g.add(ribbon([p.clone().setZ(-1.62).setY(2.54), p.clone().setZ(-1.5).setY(2.49), q.clone(), v3(WH.x, 2.38, 0.18), v3(WH.x, 2.24, 0.32), v3(WH.x, AX.y + WR * 0.64, AX.z + WR * 0.64)], 0.3, fall));
  const x = WW / 2 + 0.05; flat(WH.x - x, WH.x + x, WH.z - 0.94, WH.z + 0.85, 0.145, calm);
  g.add(drainWater([v3(WH.x, 0.15, WH.z + 0.5), ...DRAIN].map((e) => e.clone().setY(e.y + 0.02)), 0.34, run));
  const foam = ribbon([v3(WH.x, 0.16, WH.z + 0.1), v3(WH.x, 0.16, WH.z + 0.82)], 0.44, foamMaterial(anims, 1.2, 0.8, 0.44, 0.9)); foam.renderOrder = 2; foam.castShadow = false; g.add(foam);
  drops(g, anims, 24, 0.016, 0.55, (i, _s, s) => { const a = 0.7 + hash01(i) * 1.1, e = v3(WH.x + (hash01(i + 2) - 0.5) * WW, AX.y + Math.cos(a) * WR, AX.z + Math.sin(a) * WR + 0.5 * s); e.y -= 0.5 * s + 4.9 * s * s; return e.y > 0.14 ? e : null; });
  return g;
}
