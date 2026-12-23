// Schwefelgrube (Epoche 6, r_sulfur), nach dem Schwefelofen bei Agricola: Aus der hellen Tonwand mit gelben Adern rutscht das Erz in einen
// Karren, der auf der Hochbahn von Tonkrug zu Tonkrug rollt und kippt. Im Ofen darunter schmilzt der Schwefel heraus, läuft bernsteinfarben
// aus den Vorlagen in die Rinne und in den Gießkasten. Auf dem Drehtisch füllt er eine Form nach der anderen, wird beim Weiterdrehen fest und
// gelb, und die fertigen Brote rutschen in den Karren zum Lager. Alles in Metern (Platz 8 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, paving, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { chute, crate, tipBox, TRUCK, truck, truckWheel, truckWheels } from './baustoff';
import { massif, onMassif, peak, terrace, type Massif } from './bergwerk';
import { luke, lukeLeaf, lukeRoom } from './druck';
import { addSoftSmoke } from './effekte';
import { noise3, oreHeap, spot } from './erz';
import { coalBed, embers, IRON_DARK, piece, steam } from './esse';
import { cycle, pour, sheet, stream, streamMaterial, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, type Box } from './mittelalter';
import { bush, fir } from './natur';
import { boxTree, facade, hipRoof, renaissance, starCornice, stringCourse, tone, type Bay, type Ren } from './renaissance';
import { hofOf } from './stahl';
import { frame, pick, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 7.9, rim = (a: number) => 7.45 + 0.14 * Math.sin(a * 3 + 2.2) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 19001) - 0.5) * 0.5;
/** Ofen, Krüge darauf, Vorlagen davor. */
const OVEN: Box = { x0: -3.75, x1: -0.15, z0: -2.3, z1: -0.95 }, OY = 1.15, POTS = [-3.1, -1.95, -0.8], PZ = -1.7, POT = { r: 0.44, h: 0.92 }, REC = { z: -0.68, y: 0.98, r: 0.2 };
/** Hochbahn: Höhe der Schiene, Lage; Ladeplatz an der Wand. */
const RAIL = 2.42, RZ = -3.0, LOADX = -4.35, TW = 0.72, TL = 0.92, BH = 0.38, LIP = RZ + 0.42, FUNNEL = OY + POT.h + 0.34;
/** Rinne zum Gießkasten, Drehtisch, Karren, Lager. */
const GUT = [v3(-3.35, 0.83, -0.42), v3(0.3, 0.7, -0.42), v3(0.66, 0.67, 0.12)], VAT: Box = { x0: 0.38, x1: 0.96, z0: 0.05, z1: 0.65 }, VY = 0.78, M = v3(2.15, 0, 0.35), MR = 1.16, TOP = 0.42, N = 8, MOLD = { L: 0.42, w: 0.36, h: 0.13 }, CAKE = { L: 0.34, w: 0.28, h: 0.105 };
const CX = 4.12, HOME = M.z, INSIDE = -3.75, STORE: Box = { x0: 3.0, x1: 5.24, z0: -5.05, z1: -2.45 }, DOOR = { w: 1.4, h: 1.85 }, EAVE = 3.15;
const PLAZA = { x0: -3.95, x1: 5.05, z0: -0.72, z1: 2.35 }, LANE = { x0: -0.55, x1: 1.05, z1: 7.1 };
const CLAY = [0xd9c8a4, 0xcbb68e, 0xe4d6b6, 0xc2ab84], SULFUR = 0xdcc24a, VEIN = [0xd8bd48, 0xe4cd66, 0xc9a83c], MELT = 0xb8691c, LEAF = 0x3f6f5a;

// ── Ablauf ──────────────────────────────────────────
/** Hochbahn: jede Fahrt beschickt den nächsten Krug. */
const U = 26, which = (t: number) => ((Math.floor(t / U) % 3) + 3) % 3;
const ride = (t: number) => { const x = POTS[which(t)]; return track(cycle(t, U), [[5.6, LOADX], [11.4, x], [16.6, x], [22.4, LOADX]]); };
const tip = (t: number) => 0.95 * track(cycle(t, U), [[11.8, 0], [13.2, 1], [14.6, 1], [16.2, 0]]);
const loaded = (t: number) => { const c = cycle(t, U); return c < 13 ? smoothstep(c, 1.0, 4.4) : clamp(1 - (c - 13) / 1.2, 0, 1); };
const lid = (t: number, i: number) => (which(t) === i ? track(cycle(t, U), [[9.4, 0], [11, 1], [16.4, 1], [18, 0]]) : 0);
/** Drehtisch: acht Takte, dann Pause, bis der Karren zurück ist. */
const T = 72, BEAT = 6.4, beat = (t: number) => { const c = cycle(t, T); return c < BEAT * N ? { k: Math.floor(c / BEAT), s: c % BEAT } : { k: N, s: 0 }; };
const turn = (t: number) => { const { k, s } = beat(t); return N * Math.floor(t / T) + k + track(s, [[3.9, 0], [5.4, 1]]); };
/** Station der Form `i` (0 = Einguss links, 2 = vorn, 4 = Auswurf rechts), stetig in 0…8. */
const station = (t: number, i: number) => (((turn(t) - i) % N) + N) % N;
const POUR = [0.5, 3.0], tilt = (t: number) => { const { k, s } = beat(t); return k === N ? 0 : 1.12 * track(s, [[0.3, 0], [1.2, 1], [2.3, 1], [3.3, 0]]); };
const SLIP = 1.15, LAND = 1.2;
const cart = (t: number) => track(cycle(t, T), [[51, HOME], [55.6, INSIDE], [64, INSIDE], [68.6, HOME]]);
const gate = (t: number) => track(cycle(t, T), [[48.6, 0], [51, 1], [55.8, 1], [57.6, 0], [61.6, 0], [64, 1], [68.4, 1], [70.6, 0]]);

const dark = () => tone(IRON_DARK), oak = (s: number) => shade(OAK, 19100 + s, 0.09);

// ── Tonwand ─────────────────────────────────────────
const vein = (p: V) => { const a = Math.abs(p.y - 0.95 - 0.2 * p.x * 0.5 - 0.3 * Math.sin(p.x * 1.3)), c = Math.abs(p.y - 2.3 + 0.12 * p.x - 0.25 * Math.sin(p.x * 1.7 + 1)), n = noise3(p, 0.8, 19030); return Math.max(1 - smoothstep(a, 0.1 + n * 0.12, 0.2 + n * 0.14), 1 - smoothstep(c, 0.07 + n * 0.1, 0.16 + n * 0.12)); };
const LEDGE = v3(LOADX, 3.78, -5.1);
const WALL: Massif = {
  c: v3(-2.4, 0, -5.1), R, seed: 19020, rough: 0.3, sharp: 0.7, mesh: [130, 44],
  // oben über der Rutsche ein ebener Abbauplatz
  height: (x, z) => lerp(terrace(Math.max(peak(x, z, -4.7, -5.0, 1.65, 4.0, 4.5), peak(x, z, -2.5, -5.4, 2.1, 4.3, 3.6), peak(x, z, 0.1, -5.7, 1.9, 2.5, 3), 0) * smoothstep(R - 0.15 - Math.hypot(x, z), 0, 1.3), 1.05, 0.5), LEDGE.y, 1 - smoothstep(Math.hypot((x - LEDGE.x) * 0.95, z - LEDGE.z), 0.6, 1.55)),
  color: (p, up, mid) => {
    const i = Math.floor((p.y + noise3(p, 0.7, 19032) * 0.6) / 0.42), c = shade(CLAY[((i % 4) + 4) % 4], Math.round(mid.x * 7) + Math.round(mid.z * 9), 0.1);
    c.lerp(tone(VEIN[Math.abs(Math.round(mid.x * 11 + mid.z * 5)) % 3]), 0.85 * vein(p) * (1 - smoothstep(up, 0.75, 0.92)));
    return c.lerp(tone(noise3(p, 0.8, 19034) > 0.5 ? 0x7e9646 : 0x94a552), smoothstep(up, 0.72, 0.9) * smoothstep(noise3(p, 0.8, 19036), 0.36, 0.5));
  },
};
const VENTS = [v3(-2.9, 1.5, -3.9), v3(-0.6, 1.0, -4.1), v3(-6.0, 1.2, -4.0)];
function buildWall(t: UrzeitBuilder, a: Hof['a']) {
  massif(t, WALL);
  const on = (x: number, z: number, d = 0.1) => onMassif(WALL, x, z).add(v3(0, -d, 0));
  for (const [i, [x, z, h]] of ([[-3.0, -6.2, 1.25], [-1.35, -6.0, 1.45], [0.4, -6.2, 1.9]] as const).entries()) fir(t, on(x, z), h, h * 0.35, 19040 + i * 9);
  bush(t, on(-3.4, -5.8), 0.42, 0.55, 19050);
  if (!t.hi) return;
  // Schwefelkristalle an den Adern
  let n = 0;
  for (let i = 0; i < 900 && n < 90; i++) {
    const p = onMassif(WALL, -6.4 + hash01(i * 3 + 19060) * 8.2, -6.6 + hash01(i * 3 + 19061) * 3.6), q = onMassif(WALL, p.x, p.z + 0.25);
    if (p.y < 0.3 || p.y - q.y < 0.12 || vein(p) < 0.6) continue;
    n++; for (let k = 0; k < 3; k++) { const s = 0.05 + hash01(i * 7 + k) * 0.06; a.b.blob(t.m.stone, p.clone().add(v3((hash01(i + k * 3) - 0.5) * 0.2, (hash01(i + k * 5) - 0.5) * 0.14, 0.03 + hash01(i + k) * 0.05)), s, s * 0.8, s * 0.7, shade(VEIN[(i + k) % 3], i + k, 0.12), i + k, 0.45, 0.2, 5, 3); }
  }
  for (let i = 0; i < 70; i++) { const p = onMassif(WALL, -6.4 + hash01(i * 3 + 19090) * 8, -6.8 + hash01(i * 3 + 19091) * 3.4), q = onMassif(WALL, p.x + 0.3, p.z); if (p.y < 1 || Math.abs(p.y - q.y) > 0.22 || Math.hypot(p.x, p.z) > R - 0.5) continue; a.b.within(frame(v3(0, p.y - 0.04, 0)), () => tuft(t.b, t.m.parts, p.x, p.z, 0.18 + hash01(i) * 0.12, i * 7, i % 9 === 0 ? 0xf2c33e : undefined)); }
}

// ── Hochbahn ────────────────────────────────────────
function buildTrack(h: Hof) {
  const { b, m } = h.M, x0 = LOADX - 0.62, x1 = POTS[2] + 0.62, y = RAIL - 0.04;
  for (const s of [-1, 1]) { b.block(m.wood, (x0 + x1) / 2, y - 0.12, RZ + s * 0.33, x1 - x0, 0.16, 0.13, oak(s), 'x', 0.1); b.block(m.iron, (x0 + x1) / 2, y + 0.02, RZ + s * (TW / 2 + 0.05), x1 - x0, 0.04, 0.06, dark(), 'x', 0); }
  const n = b.far ? 6 : 17; for (let i = 0; i < n; i++) b.slab(m.wood, lerp(x0, x1, i / n) + 0.012, lerp(x0, x1, (i + 1) / n) - 0.012, y - 0.04, y, RZ - 0.6, RZ + 0.5, shade(OAK_LIGHT, 19110 + i, 0.11), { bev: 0.01, under: true });
  for (const [i, x] of [x0 + 0.2, -3.72, -2.5, -1.35, x1 - 0.12].entries()) for (const s of [-1, 1]) { b.beam(m.wood, v3(x, 0, RZ + s * 0.46), v3(x, y - 0.2, RZ + s * 0.33), 0.14, 0.14, shade(OAK_DARK, 19130 + i * 3 + s), { bevel: 0.12 }); b.block(m.stone, x, 0.05, RZ + s * 0.46, 0.3, 0.16, 0.3, pick(QUOIN, 19140 + i + s), 'y', 0.1); if (!b.far && s > 0) b.beam(m.wood, v3(x, 0.35, RZ - 0.43), v3(x, y - 0.45, RZ + 0.36), 0.07, 0.1, oak(20 + i), { up: v3(1, 0, 0), bevel: 0.1 }); }
  // Prellböcke, Geländer hinten
  for (const x of [x0 + 0.05, x1 - 0.05]) b.block(m.wood, x, y + 0.14, RZ, 0.12, 0.28, 0.9, shade(OAK_DARK, 19150 + x), 'z', 0.1);
  for (const x of range(LOADX + 0.75, x1 - 0.06, b.far ? 1 : 5)) b.block(m.wood, x, y + 0.36, RZ - 0.56, 0.08, 0.76, 0.08, shade(OAK, 19155 + x), 'y', 0.12); b.block(m.wood, (LOADX + 0.75 + x1) / 2, y + 0.72, RZ - 0.56, x1 - LOADX - 0.7, 0.07, 0.09, shade(OAK, 19160), 'x', 0.12);
  // Rutsche von der Wand in den Karren
  chute(h.M, v3(LOADX, 3.92, -4.6), v3(LOADX, RAIL + TRUCK.bed + BH + 0.24, RZ - 0.46), 0.5, 19165, 0.2);
  for (const s of [-1, 1]) b.block(m.wood, LOADX + s * 0.34, (y + 3.15) / 2, RZ - 0.55, 0.09, 3.15 - y, 0.09, shade(OAK_DARK, 19168 + s), 'y', 0.12); b.block(m.wood, LOADX, 3.1, RZ - 0.55, 0.78, 0.1, 0.1, shade(OAK_DARK, 19170), 'x', 0.1);
}

// ── Ofen mit Krügen ─────────────────────────────────
function buildOven(P: Ren, h: Hof) {
  const { b, m } = P, mouths = [-0.58, 0.58].map((x) => luke(x, 0.14, 0.62, 0.66, 0.24)), clay = (s: number) => shade(0xc98a5e, 19200 + s, 0.05), seg = b.far ? 12 : 30;
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, OVEN, f, 0, (w) => {
    facade(P, w, OY, f === 'front' ? mouths : [], 1920 + w); stringCourse(P, w + 0.16, OY - 0.14, 19204, 0.08, 0.15);
    if (f !== 'front') return;
    for (const [i, q] of mouths.entries()) lukeRoom(P, q, 0.85, 19206 + i, () => coalBed(b, h.a.m, v3(0, 0.02, -0.42), 0.6, 0.62, 19208 + i), { side: 0.06, up: 0.02, tint: 0xb86a48 });
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(P, sx < 0 ? OVEN.x0 : OVEN.x1, sz < 0 ? OVEN.z0 : OVEN.z1, sx, sz, 0, OY - 0.15, 19210 + sx * 3 + sz, 0.45);
  b.slab(m.stone, OVEN.x0, OVEN.x1, OY - 0.02, OY + 0.012, OVEN.z0, OVEN.z1, tone(0xd9a27c), { bev: 0 });
  for (const [i, x] of POTS.entries()) {
    // Großer Tonkrug, bis zur Schulter eingemauert, mit Trichter
    b.within(frame(v3(x, OY, PZ)), () => {
      b.lathe(m.stone, [[POT.r + 0.16, 0], [POT.r + 0.13, 0.16], [POT.r - 0.02, 0.2]], seg, (a) => pick(QUOIN, 19220 + i * 9 + Math.floor((a / TAU) * 9)));
      b.lathe(m.stone, [[POT.r - 0.05, 0.1], [POT.r, 0.34], [POT.r - 0.05, 0.6], [0.24, POT.h - 0.1], [0.19, POT.h], [0.23, POT.h + 0.05]], seg, (_a, k) => clay(i + (k === 2 ? 3 : 0)));
      b.lathe(m.wood, [[0.17, POT.h], [0.4, FUNNEL - OY], [0.36, FUNNEL - OY + 0.004], [0.15, POT.h + 0.04]], b.far ? 8 : 16, (a) => shade(OAK_LIGHT, 19230 + i + Math.floor((a / TAU) * 16 + 0.01), 0.1)); b.lathe(m.stone, [[0.16, POT.h + 0.05], [0.001, POT.h + 0.04]], 12, () => tone(0x6a4a30));
      if (!b.far) b.lathe(m.iron, [[0.395, FUNNEL - OY - 0.09], [0.412, FUNNEL - OY - 0.08], [0.415, FUNNEL - OY - 0.03], [0.4, FUNNEL - OY - 0.02]], 16, () => dark());
      // Rohr zur Vorlage
      b.tube(m.stone, [v3(0, 0.62, POT.r - 0.16), v3(0, 0.6, POT.r + 0.1), v3(0, 0.42, REC.z - PZ - 0.2), v3(0, REC.y - OY + 0.24, REC.z - PZ)], [0.09, 0.08, 0.07, 0.065], clay(i + 4), b.far ? 5 : 12);
    });
    // Vorlage auf einem Pfeiler, unten mit Ausguss
    b.block(m.stone, x, (REC.y - 0.24) / 2, REC.z, 0.32, REC.y - 0.24, 0.32, pick(QUOIN, 19240 + i), 'y', 0.06);
    b.within(frame(v3(x, REC.y - 0.24, REC.z)), () => b.lathe(m.stone, [[0.001, 0], [REC.r * 0.75, 0], [REC.r, 0.14], [REC.r * 0.92, 0.27], [0.1, 0.4], [0.105, 0.45], [0.001, 0.46]], b.far ? 9 : 22, (_a, k) => clay(i + 8 + k)));
    b.tube(m.stone, [v3(x, REC.y - 0.12, REC.z + REC.r - 0.05), v3(x, REC.y - 0.14, REC.z + REC.r + 0.05)], [0.04, 0.032], clay(i + 5), 8);
  }
  // Schlot am rechten Ende
  const s: Box = { x0: OVEN.x1 - 0.02, x1: OVEN.x1 + 0.62, z0: PZ - 0.36, z1: PZ + 0.36 };
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, s, f, 0, (w) => { facade(P, w, 3.5, [], 1930 + w); stringCourse(P, w + 0.14, 3.0, 19250, 0.07, 0.12); stringCourse(P, w + 0.22, 3.4, 19252, 0.11, 0.16); stringCourse(P, w + 0.14, 0, 19254, 0.07, 0.3); });
  b.quad(m.stone, v3(s.x0, 3.5, s.z1), v3(s.x1, 3.5, s.z1), v3(s.x1, 3.5, s.z0), v3(s.x0, 3.5, s.z0), tone(0x5a4438));
  for (const [x0, x1, z0, z1] of [[s.x0, s.x1, s.z1 - 0.13, s.z1], [s.x0, s.x1, s.z0, s.z0 + 0.13], [s.x0, s.x0 + 0.13, s.z0 + 0.13, s.z1 - 0.13], [s.x1 - 0.13, s.x1, s.z0 + 0.13, s.z1 - 0.13]]) b.slab(m.stone, x0, x1, 3.5, 3.68, z0, z1, pick(QUOIN, 19256 + x0 * 5 + z0), { bev: 0.02 });
}
/** Deckel eines Trichters; Ursprung = Angel hinten. */
const cover = (h: Hof, i: number) => { const { b, m } = h.M; b.within(frame(v3(0, 0, 0.42)), () => b.lathe(m.wood, [[0.43, 0], [0.43, 0.035], [0.001, 0.04]], b.far ? 8 : 20, () => shade(OAK, 19260 + i, 0.06))); b.within(frame(v3(0, 0, 0.42)), () => b.lathe(m.wood, [[0.001, -0.001], [0.43, -0.001]], b.far ? 8 : 20, () => shade(OAK_DARK, 19262))); b.block(m.iron, 0, 0.05, 0.36, 0.05, 0.02, 0.74, dark(), 'z', 0); b.block(m.iron, 0, 0.0, 0, 0.2, 0.05, 0.05, dark(), 'x', 0.2); };

// ── Rinne, Gießkasten, Drehtisch ────────────────────
function buildPour(P: Ren, h: Hof) {
  const { b, m } = P;
  for (let i = 0; i < 2; i++) chute(h.M, GUT[i].clone().add(v3(0, -0.02, 0)), GUT[i + 1].clone().add(v3(0, -0.02, 0)), 0.18, 19300 + i * 4, 0.12);
  for (const [i, x] of [-2.52, -1.38, 0.05].entries()) { const y = lerp(GUT[0].y, GUT[1].y, (x - GUT[0].x) / (GUT[1].x - GUT[0].x)) - 0.07; b.block(m.wood, x, y / 2, GUT[0].z, 0.12, y, 0.14, shade(OAK_DARK, 19308 + i), 'y', 0.12); }
  // Gießkasten aus Stein
  const q = VAT, E = 0.09;
  b.slab(m.stone, q.x0, q.x1, 0, 0.5, q.z0, q.z1, pick(QUOIN, 19312), { bev: 0.01 });
  for (const [i, [x0, x1, z0, z1]] of [[q.x0, q.x1, q.z1 - E, q.z1], [q.x0, q.x0 + E, q.z0, q.z1 - E]].entries()) b.slab(m.stone, x0, x1, 0.5, VY, z0, z1, pick(QUOIN, 19314 + i), { bev: 0.015 });
  // hinten niedriger Einlauf, rechts Schlitz für den Schieber
  b.slab(m.stone, q.x0 + E, q.x1, 0.5, 0.625, q.z0, q.z0 + E, pick(QUOIN, 19317), { bev: 0.01 });
  for (const [z0, z1] of [[q.z0 + E, M.z - 0.075], [M.z + 0.075, q.z1 - E]]) b.slab(m.stone, q.x1 - E, q.x1, 0.5, VY, z0, z1, pick(QUOIN, 19319 + z0 * 7), { bev: 0.012 }); b.slab(m.stone, q.x1 - E, q.x1, 0.5, 0.585, M.z - 0.075, M.z + 0.075, pick(QUOIN, 19322), { bev: 0 });
  chute(h.M, v3(q.x1 - 0.02, 0.585, M.z), v3(q.x1 + 0.16, 0.565, M.z), 0.13, 19324, 0.09);
  // Rahmen des Schiebers
  for (const s of [-1, 1]) b.block(m.wood, q.x1 - E / 2, VY + 0.17, M.z + s * 0.12, 0.06, 0.36, 0.05, oak(40 + s), 'y', 0.1); b.block(m.wood, q.x1 - E / 2, VY + 0.36, M.z, 0.07, 0.06, 0.34, oak(42), 'z', 0.1);
  // Fuß des Drehtischs
  b.within(frame(M), () => { b.lathe(m.stone, [[0.62, 0.05], [0.62, 0.2], [0.4, 0.24], [0.36, 0.3], [0.001, 0.31]], b.far ? 14 : 28, (a) => pick(QUOIN, 19330 + Math.floor((a / TAU) * 8))); });
  // Rutsche in den Karren
  chute(h.M, v3(M.x + MR + 0.06, TOP - 0.06, M.z), v3(CX - 0.42, 0.52 - 0.26 + 0.12, M.z), 0.48, 19335, 0.12);
  for (const s of [-1, 1]) b.block(m.wood, CX - 0.5, 0.2, M.z + s * 0.2, 0.08, 0.32, 0.08, shade(OAK_DARK, 19338 + s), 'y', 0.12);
}
/** Drehtisch; Ursprung = Mitte, Oberkante bei `TOP`. */
const tableTop = (P: Ren) => {
  const { b, m, r } = P, n = b.far ? 16 : 48, c = (a: number) => shade(OAK, 19340 + Math.floor((a / TAU) * 16 + 0.01), 0.08), y = TOP - 0.06;
  b.lathe(m.wood, [[0.001, y - 0.07], [MR - 0.46, y - 0.07], [MR - 0.46, y], [0.001, y + 0.002]], n, c);
  for (let i = 0; i < N; i++) b.within(frame(v3(0, 0, 0), (i / N) * TAU), () => { b.block(m.wood, (MR + 0.06) / 2 + 0.2, y - 0.03, 0, MR - 0.34, 0.09, 0.09, shade(OAK_DARK, 19350 + i), 'x', 0.1); });
  b.lathe(m.iron, [[0.001, y], [0.13, y], [0.13, y + 0.1], [0.05, y + 0.14], [0.05, y + 0.62], [0.001, y + 0.62]], b.far ? 8 : 16, () => dark());
  for (let i = 0; i < 4; i++) b.within(frame(v3(0, y + 0.52, 0), (i / 4) * TAU + 0.4), () => { b.beam(m.wood, v3(0.04, 0, 0), v3(0.52, 0.02, 0), 0.05, 0.05, shade(OAK_LIGHT, 19355 + i), { bevel: 0.2 }); });
  b.blob(r.brass, v3(0, y + 0.66, 0), 0.07, 0.07, 0.07, tone(0xf2c14e), 1, 1, 0, 10, 6);
};
/** Kippbare Form: Ursprung = Angel an der Außenkante, liegt nach −X; außen flache Schräge, damit das Brot herausgleitet. */
const mold = (P: Ren, i: number) => {
  const { b, m } = P, { L, w, h } = MOLD, c = (s: number) => shade(0x7d858c, 19360 + i * 5 + s, 0.06), T0 = 0.035;
  b.slab(m.iron, -L, 0, -0.02, 0.012, -w / 2, w / 2, c(0), { bev: 0, under: true });
  for (const s of [-1, 1]) b.slab(m.iron, -L, 0, 0.012, h, s * (w / 2 - T0 / 2) - T0 / 2, s * (w / 2 - T0 / 2) + T0 / 2, c(1 + s), { bev: b.far ? 0 : 0.006 }); b.slab(m.iron, -L, -L + T0, 0.012, h, -w / 2 + T0, w / 2 - T0, c(3), { bev: b.far ? 0 : 0.006 });
  b.beam(m.iron, v3(-0.045, 0.01, 0), v3(0.0, h, 0), w - T0 * 2, 0.02, c(4), { up: v3(1, 0, 0), bevel: 0 });
  b.block(m.iron, 0, -0.03, 0, 0.035, 0.035, w + 0.06, dark(), 'z', 0.2);
};
const moldAt = (t: number, i: number) => { const a = (station(t, i) / N) * TAU; return { d: v3(-Math.cos(a), 0, Math.sin(a)), ry: Math.atan2(-Math.sin(a), -Math.cos(a)) }; };
const moldTilt = (t: number, i: number) => (Math.abs(station(t, i) - 4) < 1e-3 ? tilt(t) : 0);

function buildStore(P: Ren) {
  const { b, m } = P, base = 0.34, g0 = luke(0, 0, DOOR.w, DOOR.h, 0.28), pane = (x: number): Bay => ({ x, y: 0.95, w: 0.62, h: 0.95, kind: 'cross', top: 'flat' });
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, STORE, f, 0, (w) => {
    facade(P, w, EAVE, f === 'front' ? [g0] : f === 'back' ? [pane(0)] : [pane(-0.62), pane(0.62)], 1940 + w);
    for (const [x0, x1] of f === 'front' ? [[-w / 2 - 0.05, -DOOR.w / 2 - 0.28], [DOOR.w / 2 + 0.28, w / 2 + 0.05]] : [[-w / 2 - 0.05, w / 2 + 0.05]]) b.slab(m.stone, x0, x1, 0, base, -0.02, 0.07, tone(0xe2caa0), { bev: b.far ? 0 : 0.02 });
    starCornice(P, w, EAVE - 0.68, 19400, { corner: f === 'left' || f === 'right' ? 0.296 : 0.3, stars: 0.52 });
    // Gestapelte Schwefelbrote auf Bohlen
    if (f === 'front') lukeRoom(P, g0, 2.2, 19402, () => { for (const [x, z, nx, nz] of [[0, -1.88, 5, 1], [-0.72, -1.05, 1, 4], [0.72, -1.05, 1, 4]] as const) for (let j = 0; j < 8; j++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const s = i * 7 + j * 3 + k * 11 + Math.round(x * 9); if (j > 5 && hash01(s) > 0.6) continue; b.block(m.stone, x + (i - (nx - 1) / 2) * 0.33, 0.07 + j * 0.115, z + (k - (nz - 1) / 2) * 0.36 + (hash01(s) - 0.5) * 0.03, 0.29, 0.1, 0.33, shade(SULFUR, 19410 + s, 0.09), 'z', 0.12); } }, { side: 0.26, up: 0.18, tint: 0xe8d0a0 });
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(P, sx < 0 ? STORE.x0 : STORE.x1, sz < 0 ? STORE.z0 : STORE.z1, sx, sz, base + 0.02, EAVE - 0.7, 19420 + sx * 3 + sz, 0.5);
  hipRoof(P, STORE, EAVE + 0.06, 1.15, 19425, 0.32);
}

const spec = (kit: BauKit): AntikYard => {
  const P = (t: Hof['t'], a: Hof['a']) => { hofOf(kit, t, a); return renaissance(kit, a); }, hof = (t: Hof['t'], a: Hof['a']) => hofOf(kit, t, a), X0 = ride(0), Z0 = cart(0), low = RAIL + TRUCK.bed + 0.01;
  return {
    key: 'schwefelgrube', distance: 66,
    fires: [...[-0.58, 0.58].map((x, i) => ({ at: v3((OVEN.x0 + OVEN.x1) / 2 + x, 0.2, OVEN.z1 - 0.62), r: 0.17, h: 0.42, light: i ? undefined : 4, halo: false })), torchFlame(v3(-1.05, 0, 3.0)), torchFlame(v3(5.75, 0, 0.6))],
    moving: [
      { name: 'erzkarren', at: v3(X0, RAIL, RZ), ry: Math.PI / 2, build: (t, a) => truck(hof(t, a).M, TW, TL, 19500), move: (o, t) => { o.position.z = ride(t) - X0; } },
      ...truckWheels(TW).map((w, i) => ({ name: `erzrad${i}`, at: v3(X0 + w.z, RAIL + w.y, RZ - w.x), ry: Math.PI / 2, build: (t: Hof['t'], a: Hof['a']) => truckWheel(hof(t, a).M, 19505 + i), move: (o: THREE.Object3D, t: number) => { o.position.z = ride(t) - X0; o.rotation.x = (ride(t) - X0) / TRUCK.r; } })),
      { name: 'erzkasten', at: v3(X0, low, LIP), build: (t, a) => tipBox(hof(t, a).M, TL - 0.1, 0.8, BH, 19510), move: (o, t) => { o.position.x = ride(t) - X0; o.rotation.x = tip(t); } },
      ...POTS.map((x, i) => ({ name: `deckel${i}`, at: v3(x, FUNNEL + 0.01, PZ - 0.42), build: (t: Hof['t'], a: Hof['a']) => cover(hof(t, a), i), move: (o: THREE.Object3D, t: number) => { o.rotation.y = 1.9 * lid(t, i); o.position.y = 0.02 * Math.min(1, lid(t, i) * 8); } })),
      { name: 'schieber', at: v3(VAT.x1 - 0.045, 0.585, M.z), build: (t, a) => { const { b, m } = hof(t, a).M; b.block(m.iron, 0, 0.12, 0, 0.022, 0.24, 0.15, dark(), 'y', 0); b.block(m.iron, 0, 0.42, 0, 0.03, 0.4, 0.03, dark(), 'y', 0); b.block(m.wood, 0, 0.64, 0, 0.05, 0.05, 0.24, shade(OAK_LIGHT, 19515), 'z', 0.2); }, move: (o, t) => { const { k, s } = beat(t); o.position.y = k === N ? 0 : 0.1 * track(s, [[POUR[0] - 0.3, 0], [POUR[0], 1], [POUR[1] - 0.2, 1], [POUR[1] + 0.1, 0]]); } },
      { name: 'drehtisch', at: M, build: (t, a) => tableTop(P(t, a)), move: (o, t) => { o.rotation.y = (turn(t) / N) * TAU; } },
      ...range(0, N - 1, N - 1).map((i) => ({ name: `form${i}`, at: v3(M.x, TOP, M.z), build: (t: Hof['t'], a: Hof['a']) => mold(P(t, a), i), move: (o: THREE.Object3D, t: number) => { const q = moldAt(t, i); o.position.set(q.d.x * MR, 0, q.d.z * MR); o.rotation.set(0, q.ry, 0); o.rotateZ(-moldTilt(t, i)); } })),
      { name: 'karren', at: v3(CX, 0.05, Z0), build: (t, a) => { const m0 = hof(t, a).M; truck(m0, 0.92, 1.08, 19520); crate(m0, 0.84, 1.0, TRUCK.bed, 0.2, 19525); }, move: (o, t) => { o.position.z = cart(t) - Z0; } },
      ...truckWheels(0.92).map((w, i) => ({ name: `rad${i}`, at: w.clone().add(v3(CX, 0.05, Z0)), build: (t: Hof['t'], a: Hof['a']) => truckWheel(hof(t, a).M, 19530 + i), move: (o: THREE.Object3D, t: number) => { o.position.z = cart(t) - Z0; o.rotation.x = (cart(t) - Z0) / TRUCK.r; } })),
      ...([-1, 1] as const).map((s) => ({ name: `tor${s}`, at: v3(CX + s * (DOOR.w / 2 + 0.01), 0.03, STORE.z1 + 0.1), build: (t: Hof['t'], a: Hof['a']) => lukeLeaf(P(t, a), -s as 1 | -1, DOOR.w / 2, DOOR.h - 0.03, true, 19540 + s, LEAF), move: (o: THREE.Object3D, t: number) => { o.rotation.y = s * 2.2 * gate(t); } })),
    ],
    fill: (t, a) => {
      a.b.lean = true;
      const h = hof(t, a), p = renaissance(kit, a), q = PLAZA, far = a.b.far;
      yard(t, R, rim, (x, z, c) => { c.lerp(tone(0xc9b283), 0.4 * Math.max(spot(x, z, -5.6, 1.2, 2.4), spot(x, z, -2.4, -3.4, 3.4))); return 0.93; }, 0.9);
      buildWall(t, a); buildTrack(h); buildOven(p, h); buildPour(p, h); buildStore(p);
      paving(a.b, a.m, q.x0, q.x1, q.z0, q.z1, 0.6, 0.06, 19550); paving(a.b, a.m, STORE.x0 + 0.04, STORE.x1 - 0.04, STORE.z1 + 0.08, q.z0, 0.56, 0.06, 19560); paving(a.b, a.m, LANE.x0, LANE.x1, q.z1, LANE.z1, 0.56, 0.06, 19570);
      kerbs(h, q.x0 - 0.05, q.x1 + 0.05, STORE.z1 + 0.1, q.z1 + 0.05, 0.1, 19580, 'r'); kerbs(h, q.x0 - 0.05, q.x1, q.z0, q.z1 + 0.05, 0.1, 19581, 'l'); kerbs(h, q.x0 - 0.05, LANE.x0 - 0.1, q.z0, q.z1 + 0.05, 0.1, 19582, 'f'); kerbs(h, LANE.x1 + 0.1, q.x1 + 0.05, q.z0, q.z1 + 0.05, 0.1, 19583, 'f'); kerbs(h, LANE.x0 - 0.05, LANE.x1 + 0.05, q.z1 + 0.1, LANE.z1 + 0.04, 0.1, 19584, 'lrf'); kerbs(h, STORE.x0 - 0.02, q.x1, STORE.z1 + 0.1, q.z0, 0.1, 19585, 'l');
      // Erz auf der Wand vor der Rutsche und als Halde
      oreHeap(t, a.bronze, v3(LOADX, LEDGE.y - 0.06, -5.12), 0.6, 0.5, far ? 10 : 60, 19590, ORE); oreHeap(t, a.bronze, v3(-5.75, 0, 1.2), 1.35, 0.85, far ? 26 : 170, 19595, ORE);
      // Kisten mit fertigen Broten
      for (const [i, [x, z, ry]] of ([[3.6, 3.7, 0.2], [4.75, 3.35, -0.5]] as const).entries()) a.b.within(frame(v3(x, 0, z), ry), () => { crate(h.M, 0.9, 0.7, 0.02, 0.36, 19600 + i * 9); for (let k = 0; k < 6; k++) h.M.b.block(h.M.m.stone, ((k % 3) - 1) * 0.27, 0.36 + (hash01(k + i) - 0.5) * 0.02, (Math.floor(k / 3) - 0.5) * 0.32, 0.24, 0.12, 0.28, shade(SULFUR, 19610 + k + i * 7, 0.08), 'z', 0.12); });
      torchPost(h, v3(-1.05, 0, 3.0), 19620); torchPost(h, v3(5.75, 0, 0.6), 19621);
      for (const [i, [x, z]] of ([[-1.05, 6.3], [1.55, 6.3]] as const).entries()) boxTree(a.b, p.r, x, z, 0, 19625 + i);
      bush(t, v3(-6.6, 0, -1.4), 0.5, 0.65, 19630); bush(t, v3(5.9, 0, 3.6), 0.45, 0.6, 19632);
      dressYard(t, R, rim, 70, 120, (x, z) => Math.hypot(x, z) < R - 0.4 && !(x > q.x0 - 0.25 && x < q.x1 + 0.25 && z > -2.6 && z < q.z1 + 0.3) && !(x > LANE.x0 - 0.3 && x < LANE.x1 + 0.3 && z > 0) && !(x > STORE.x0 - 0.3 && x < STORE.x1 + 0.3 && z < 0) && !(x < 0.7 && z < -0.6 && z > -3.7) && WALL.height(x, z) < 0.02 && Math.hypot(x + 5.75, z - 1.2) > 1.5 && Math.hypot(x - 4.2, z - 3.5) > 1.4);
    },
  };
};
const ORE = [0xd2c096, 0xdcc24a, 0xc2ad84, 0xcfb04a, 0xb9a27a];
export const schwefelgrubeModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const SCHWEFELGRUBE_WORK: WorkSpot[] = [
  { at: [0.95, 1.55], face: -2.6, job: 'zieht den Schieber und dreht den Gießtisch weiter', path: [[0.25, 7.2], [0.25, 2.6], [0.95, 1.55]] },
  { at: [-1.95, 0.35], face: Math.PI, job: 'schürt den Ofen und hält die Rinne frei', path: [[0.25, 7.2], [0.25, 1.4], [-1.95, 0.35]] },
  { at: [CX, 1.6], face: Math.PI, job: 'schiebt den Karren mit den Schwefelbroten ins Lager', path: [[2.4, 6.6], [2.4, 2.3], [CX, 1.6]] },
];

/** Erz, flüssiger Schwefel, Brote. */
function work(g: THREE.Group, anims: Anim[]) {
  // Erz: Rutsche in den Karren, Karren in den Trichter
  const inBox = RAIL + TRUCK.bed + 0.24;
  pour(g, anims, [v3(LOADX, 4.0, -4.62), v3(LOADX, RAIL + TRUCK.bed + BH + 0.32, RZ - 0.44), v3(LOADX, inBox, RZ + 0.02)], { n: 80, size: 0.075, tones: ORE, time: 1.5, during: 2.8, width: 0.4, seed: 19700, age: (t) => cycle(t, U) - 0.6 });
  POTS.forEach((x, i) => pour(g, anims, [v3(x, RAIL + TRUCK.bed + 0.4, LIP - 0.05), v3(x, RAIL + TRUCK.bed + 0.24, LIP + 0.25), v3(x, OY + POT.h + 0.06, PZ)], { n: 60, size: 0.065, tones: ORE, time: 0.5, during: 1.4, width: 0.46, seed: 19750 + i * 90, ease: 1.3, age: (t) => (which(t) === i ? cycle(t, U) - 12.8 : -1) }));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), box = new THREE.Group(), w = (TL - 0.18) / 2, ore = piece(box, (b) => {
    b.slab(mat, -w, w, 0.05, 0.26, -0.76, -0.03, tone(0xb9a478), { bev: 0 });
    for (let i = 0; i < 60; i++) { const x = (hash01(i * 3) - 0.5) * 2 * (w - 0.05), z = -0.09 - hash01(i * 3 + 1) * 0.62; b.blob(mat, v3(x, 0.27 + 0.1 * (1 - Math.pow(x / w, 2)) * Math.sin((-z / 0.8) * Math.PI) + hash01(i) * 0.03, z), 0.07, 0.052, 0.062, shade(ORE[i % ORE.length], i, 0.14), i, 0.6, 0.15, 6, 4); }
  }); g.add(box);
  const oreStep = (t: number) => { const k = loaded(t); box.position.set(ride(t), RAIL + TRUCK.bed + 0.01, LIP); box.rotation.x = tip(t); ore.visible = k > 0.03; ore.scale.y = Math.max(0.05, k); };
  oreStep(0); anims.push(oreStep);
  // Flüssiger Schwefel: aus den Vorlagen, durch die Rinne, in den Gießkasten
  const flow = () => streamMaterial(anims, MELT, 0.7, { streak: 0xeab040, amount: 0.75, rough: 0.25 }), run = flow(), drip = flow(), still = streamMaterial(anims, MELT, 0.12, { streak: 0xd9962e, amount: 0.6, fine: 0.6, rough: 0.2 }), jet = flow(); run.set(99); drip.set(99); still.set(99);
  g.add(stream([...GUT.map((p) => p.clone().add(v3(0, 0.005, 0))), v3(0.68, 0.655, 0.2)], 0.15, run.mat, 0.07));
  for (const x of POTS) { const y = lerp(GUT[0].y, GUT[1].y, (x - GUT[0].x) / (GUT[1].x - GUT[0].x)), z = REC.z + REC.r + 0.04; g.add(stream([v3(x, REC.y - 0.135, z - 0.03), v3(x, REC.y - 0.15, z + 0.02), v3(x, y + 0.02, z + 0.035)], 0.045, drip.mat, 0.04)); }
  const bath = sheet([[VAT.x0 + 0.08, VAT.z0 + 0.08], [VAT.x1 - 0.06, VAT.z0 + 0.08], [VAT.x1 - 0.06, VAT.z1 - 0.08], [VAT.x0 + 0.08, VAT.z1 - 0.08]], still.mat); bath.position.y = 0.645; g.add(bath);
  const FX = M.x - MR + MOLD.L / 2, G0 = VAT.x1 - 0.05;
  g.add(stream([v3(G0, 0.62, M.z), v3(G0 + 0.12, 0.605, M.z), v3(G0 + 0.24, 0.59, M.z), v3(lerp(G0 + 0.24, FX, 0.6), 0.55, M.z), v3(FX, TOP + 0.03, M.z)], 0.075, jet.mat, 0.05));
  // Brote: in der Form flüssig, werden von Station zu Station fest und gelb
  const liquid = new THREE.Color(MELT), solid = new THREE.Color(SULFUR), geo = new THREE.BoxGeometry(CAKE.L, 1, CAKE.w), top = new THREE.BoxGeometry(CAKE.L, CAKE.h, CAKE.w);
  // Brote verjüngen sich nach oben, damit man sie im Karren einzeln sieht
  const pos = top.attributes.position; for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) pos.setXYZ(i, pos.getX(i) * 0.84, pos.getY(i), pos.getZ(i) * 0.8);
  top.computeVertexNormals();
  const add = (q: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(q, m); o.castShadow = o.receiveShadow = true; o.userData.live = true; g.add(o); return o; };
  const cakes = range(0, N - 1, N - 1).map(() => { const m = new THREE.MeshStandardMaterial({ roughness: 0.3 }); return { m, o: add(geo, m) }; });
  const done = range(0, N - 1, N - 1).map((k) => add(top, new THREE.MeshStandardMaterial({ color: shade(SULFUR, 19800 + k, 0.07), roughness: 0.75 })));
  const slot = (k: number) => v3(CX + ((k % 2) - 0.5) * 0.37, 0.05 + TRUCK.bed + 0.11 + Math.floor(k / 4) * 0.11, HOME + ((Math.floor(k / 2) % 2) - 0.5) * 0.42);
  const q = new THREE.Object3D(), inMold = (t: number, i: number, y: number, o: THREE.Object3D) => { const e = moldAt(t, i); q.position.set(M.x + e.d.x * MR, TOP, M.z + e.d.z * MR); q.rotation.set(0, e.ry, 0); q.rotateZ(-moldTilt(t, i)); q.updateMatrix(); o.position.set(-MOLD.L / 2, y, 0).applyMatrix4(q.matrix); o.quaternion.copy(q.quaternion); };
  const step = (t: number) => {
    const { k, s } = beat(t), c = cycle(t, T);
    jet.set(k === N ? 0 : Math.max(0, (s - POUR[0]) * 1.3), k === N ? 9 : Math.max(-1, (s - POUR[1]) * 1.3));
    cakes.forEach(({ m, o }, i) => {
      const st = station(t, i), lvl = st < 0.001 ? (k === N ? 0 : smoothstep(s, POUR[0] + 0.35, POUR[1] + 0.4)) : st > 7.999 ? 0 : 1, out = st > 4.001 || (Math.abs(st - 4) < 1e-3 && k < N && s >= SLIP);
      o.visible = !out && lvl > 0.02; if (!o.visible) return;
      const h = CAKE.h * lvl; o.scale.y = h; inMold(t, i, 0.014 + h / 2, o);
      const set = smoothstep(st, 0.9, 3.1); m.color.copy(liquid).lerp(solid, set); m.roughness = lerp(0.2, 0.75, set);
    });
    done.forEach((o, j) => {
      const a = c - (j * BEAT + SLIP); o.visible = a >= 0 && c < 59.5; if (!o.visible) return;
      if (a < LAND) {
        const i = ((j - 4 + N * 9) % N), e = clamp(a / LAND, 0, 1) ** 1.5, E = slot(j), P0 = v3(M.x + MR + 0.02, TOP + 0.03, M.z), P1 = v3(CX - 0.42, 0.45, M.z);
        inMold(t, i, 0.014 + CAKE.h / 2, o); const A = o.position.clone(), qa = o.quaternion.clone(), flat = new THREE.Quaternion(), way = [A, P0, P1, E], u = e * 3, n = Math.min(2, Math.floor(u));
        o.position.copy(way[n]).lerp(way[n + 1], u - n); const slope = new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), -0.14); o.quaternion.copy(n === 0 ? qa.slerp(slope, u) : n === 1 ? slope : slope.slerp(flat, u - 2));
      } else { o.position.copy(slot(j)); o.position.z += cart(t) - HOME; o.quaternion.identity(); }
    });
  };
  step(0); anims.push(step);
}

/** Schwefelgrube fürs Spiel. */
export function buildSchwefelgrube(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  work(g, anims);
  const cx = (OVEN.x0 + OVEN.x1) / 2;
  for (const [i, x] of [-0.58, 0.58].entries()) embers(g, anims, v3(cx + x, 0.17, OVEN.z1 - 0.62), 0.5, 0.5, 19850 + i);
  // Rauch am Schlot, Dämpfe aus Spalten der Wand, ein Stoß beim Beschicken
  addSoftSmoke(g, daylight, anims, v3(OVEN.x1 + 0.3, 3.75, PZ), { opacity: 0.32, size: 0.7, height: 2.8, tone: 0.72 });
  for (const v of VENTS) addSoftSmoke(g, daylight, anims, v, { opacity: 0.22, size: 0.6, height: 1.7, tone: 0.95 });
  POTS.forEach((x, i) => steam(g, daylight, anims, v3(x, FUNNEL, PZ), (t) => (which(t) === i ? cycle(t, U) - 13.3 : -1), { n: 18, size: 0.55, height: 1.2 }));
  return g;
}
