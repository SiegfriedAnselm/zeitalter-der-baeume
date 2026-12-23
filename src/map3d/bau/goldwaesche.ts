// Goldwäsche (Epoche 4, r_goldpan): Ein Bergbach läuft über den Platz. Er entspringt hinten im Fels, füllt eine gemauerte Quellfassung, fällt in sein
// Kiesbett, sammelt sich in einem Teich (echtes Loch im Gelände) und verschwindet vorn in einem gemauerten Durchlass. Zwei Holzrinnen zweigen ab:
// Die eine treibt ein liegendes Löffelrad, dessen Kurbel eine große hölzerne Waschpfanne an Seilen kreisen lässt. Die andere spült Goldsand in die
// Pfanne. Was überläuft, füllt einen Eimer; ist er voll, sinkt er, zieht am Seil und kippt die Pfanne in den Goldkasten. Dort bleibt das Gold
// hinter Leisten liegen, das Wasser läuft in den Teich. Alles in Metern (Platz 6 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import { landHole } from '../boden';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { amphora, BRONZE, GOLD, marble, OAK, RED } from './antike';
import { antikModel, buildAntikYard, type Antik, type AntikYard } from './antikhof';
import { massif, onMassif, peak, type Massif } from './bergwerk';
import { noise3 } from './erz';
import { cord, stretch, tool } from './esse';
import { chips } from './fels';
import { cycle, foamMaterial, poolMaterial, pour, ribbon, track, waterMaterial } from './fliessen';
import { log, ridgeRoll, thatch } from './jungstein';
import { hash01, type BauKit } from './kit';
import { bush, fern, leafTree, reeds } from './natur';
import { frame, pick, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { dressYard, seat, yard, type UrzeitBuilder } from './urzeit';
import { STONE } from './wasserbau';

const { lerp, smoothstep, clamp } = THREE.MathUtils;

const R = 5.85;
const rim = (a: number) => 5.35 + 0.14 * Math.sin(a * 3 + 1.7) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 6001) - 0.5) * 0.5;
const SPARK = 0xffd45e, GRAVEL = [0xd9c49c, 0xb9a582, 0xe9dcc0, 0xc2a070, 0xa89a86], WOODS = 0xbb8a58;

/** Teich: Mitte, Radius des Lochs, Wasserspiegel. */
const POOL = v3(-0.1, 0, 1.95), HOLE = 1.72, PY = -0.27;
/** Mitte des Bachs, von der Quellfassung zum Teich. */
const BROOK = new THREE.CatmullRomCurve3([v3(0.1, 0, -2.0), v3(0.5, 0, -1.35), v3(0.85, 0, -0.6), v3(0.55, 0, 0.05), v3(0.15, 0, 0.62), v3(0.05, 0, 1.1)]), BP = BROOK.getPoints(40);
const brookDist = (x: number, z: number) => { let d = 9; for (const p of BP) d = Math.min(d, Math.hypot(p.x - x, p.z - z)); return d; };
const slope = (x: number, z: number) => 0.78 * smoothstep(-z, -0.5, 2.1) * Math.exp(-Math.pow(Math.abs(x - 0.35) / 2.5, 4)) * smoothstep(5.5 - Math.hypot(x, z), 0, 1.3);
/** Höhe des Hangs mit Bachbett und Teich. */
function land(x: number, z: number): number {
  const d = Math.hypot(x - POOL.x, z - POOL.z), s = slope(x, z), bed = 0.17 * Math.exp(-Math.pow(brookDist(x, z) / 0.36, 4)) * smoothstep(d, 1.3, 1.9), shore = 0.03 + 0.05 * soft(x * 1.7 + 20, z * 1.7 + 20, 6010);
  // Rinne im Ufer zum Durchlass
  const dx = x - POOL.x, dz = z - POOL.z, gate = d < 1.72 && dx * Math.sin(OUT) + dz * Math.cos(OUT) > 0 && Math.abs(dx * Math.cos(OUT) - dz * Math.sin(OUT)) < 0.42;
  if (gate) return -0.75;
  return lerp(s + (d < 2.4 ? shore * (1 - smoothstep(d, 2.0, 2.4)) : 0) - bed, -0.75, 1 - smoothstep(d, 0.85, 1.7));
}

/** Quellfassung, Löffelrad, Waschpfanne, Eimer, Goldkasten. */
const C = { x0: -1.2, x1: 0.42, z0: -3.05, z1: -2.1, y: 1.92, w: 1.8 };
const WH = v3(-3.75, 0, -0.75), WR = 0.62, WY = 0.5, CRANK = 0.11, RODY = 1.12;
const PAN = v3(-2.05, 1.12, 0.62), PR = 0.64, BEAM = 2.75, BX = -0.98, SPIN = 2.6;
const F1 = [v3(C.x0 + 0.1, C.w - 0.02, -2.62), v3(-3.05, 1.5, -1.95), v3(-3.42, 0.62, -1.2)], F2 = [v3(-0.75, C.w - 0.02, C.z1 - 0.1), v3(-1.98, 1.58, 0.26)];
const BOX = { x0: -2.75, x1: -1.35, z: 1.58, w: 0.52, y0: 0.52, y1: 0.36 };
/** Ablauf aus dem Teich: Durchlass am vorderen rechten Rand. */
const OUT = 0.72, GATE = pol(OUT, 1.52, 0).add(POOL);
/** Hütte. */
const HUT = v3(3.55, 0, -0.15), HRY = -0.55;

const T = 19;
/** Eimer: Füllung 0–1, Absenkung in Metern, Kippen; Pfanne: Neigung. */
const fill = (t: number) => track(cycle(t, T), [[0, 0.04], [11.2, 1], [13.2, 1], [15, 0.02], [19, 0.04]]), sink = (t: number) => track(cycle(t, T), [[0, 0], [11, 0.06], [12.6, 0.62], [15.6, 0.62], [17.6, 0]]), dump = (t: number) => track(cycle(t, T), [[12.7, 0], [13.5, 1.75], [15, 1.75], [16.2, 0]]);
const tip = (t: number) => 1.18 * clamp((sink(t) - 0.06) / 0.56, 0, 1);
const orbit = (t: number) => { const k = 1 - 0.75 * clamp(tip(t) / 0.4, 0, 1), q = t * SPIN; return v3(Math.sin(q) * CRANK * k, 0, Math.cos(q) * CRANK * k); };
const bucketAt = (t: number) => v3(BX, 1.0 - sink(t), PAN.z);

const ROCK: Massif = {
  c: v3(-0.4, 0, -4.1), R, seed: 6020, rough: 0.34, sharp: 0.75, mesh: [104, 34],
  // zum Platzrand hin fällt der Fels rasch ab, damit er hinten geschlossen im Boden steht
  height: (x, z) => Math.min(Math.max(peak(x, z, -1.35, -4.0, 1.75, 3.7, 2.4), peak(x, z, 0.35, -4.2, 1.45, 3.0, 2.4), peak(x, z, 1.75, -4.0, 1.3, 1.9, 2.2), peak(x, z, -2.85, -3.6, 1.25, 1.75, 2.2), -0.5), (5.6 - Math.hypot(x, z)) * 5),
  color: (p, up, mid) => {
    const s = p.y * 1.7 + noise3(p, 0.8, 6021) * 1.5, c = new THREE.Color([0xcbb491, 0xb79d7c, 0xdac7a4][((Math.floor(s) % 3) + 3) % 3]).multiplyScalar(0.9 + 0.22 * hash01(Math.round(mid.x * 23) + Math.round(mid.y * 31)));
    // Quarzadern, oben Moos
    if (Math.abs(Math.sin(p.x * 2.1 + p.y * 1.3 + noise3(p, 1.4, 6022) * 2)) < 0.09) c.lerp(new THREE.Color(0xfff6e4), 0.8);
    return c.lerp(new THREE.Color(0x86a046), 0.8 * smoothstep(up, 0.6, 0.9) * smoothstep(noise3(p, 0.9, 6023), 0.36, 0.55));
  },
};

/** Boden: Hang, Bachbett, Teich und Ufer als eine Fläche um die Teichmitte. */
function buildLand(t: UrzeitBuilder) {
  const { b, m, hi } = t, grass = new THREE.Color(0x7c9a45), sand = new THREE.Color(0xd9bd8a), deep = new THREE.Color(0x6f6a50), earth = new THREE.Color(0xb8935f);
  const reach = (a: number) => { const dx = Math.sin(a), dz = Math.cos(a), q = POOL.x * dx + POOL.z * dz, max = R - 0.45; return -q + Math.sqrt(q * q + max * max - POOL.x * POOL.x - POOL.z * POOL.z); };
  const near = hi ? range(0.02, 2.5, 20) : [0.02, 0.9, 1.3, 1.7, 1.85, 2.45], rows = [...near.map((r) => [r, 0]), ...range(0, 1, hi ? 24 : 5).slice(1).map((k) => [2.5, k])];
  b.grid(m.parts.mound, range(0, TAU, hi ? 110 : 26), range(0, rows.length - 1, rows.length - 1), (a, i) => {
    const [r0, k] = rows[i], r = k ? lerp(2.5, reach(a), k) : r0, x = POOL.x + Math.sin(a) * r, z = POOL.z + Math.cos(a) * r, h = land(x, z), s = slope(x, z), n = soft(x * 2.1 + 30, z * 2.1 + 30, 6031), f = soft(x * 7 + 30, z * 7 + 30, 6032);
    const lift = Math.max(smoothstep(s, 0.01, 0.07), 1 - smoothstep(r, 2.05, 2.4)), d = brookDist(x, z);
    const c = earth.clone().lerp(grass, smoothstep(s + (n - 0.5) * 0.25, 0.08, 0.3) * 0.9).lerp(sand, Math.max(1 - smoothstep(d + (n - 0.5) * 0.3, 0.34, 0.62), (1 - smoothstep(r + (n - 0.5) * 0.5, 1.7, 2.3)) * 0.85)).lerp(deep, 1 - smoothstep(r, 0.9, 1.55));
    return { p: v3(x, h + lerp(-0.14, 0.012, lift) + (hi ? (f - 0.5) * 0.03 : 0), z), uv: [x * 0.8, z * 0.8], c, s: 0.92 + f * 0.14 };
  }, { closed: true, flip: true });
  // Kies im Bett und am Teich, dazwischen Goldflitter
  for (let i = 0; i < (hi ? 150 : 22); i++) {
    const s = 6040 + i * 5, inBed = i % 5 < 3, q = BP[Math.floor(hash01(s) * 40)], a = hash01(s) * TAU, e = (hash01(s + 1) - 0.5) * 2, x = inBed ? q.x + e * 0.5 : POOL.x + Math.sin(a) * (1.62 + e * 0.3), z = inBed ? q.z + (hash01(s + 2) - 0.5) * 0.2 : POOL.z + Math.cos(a) * (1.62 + e * 0.3), r = (hi ? 0.035 : 0.09) + Math.pow(hash01(s + 3), 3) * 0.13;
    if (Math.hypot(x - GATE.x, z - GATE.z) < 0.75) continue;
    b.blob(m.stone, v3(x, land(x, z) + r * 0.3, z), r * 1.3, r * 0.75, r, pick(GRAVEL, s), i, 0.9, 0.06, hi ? 8 : 5, 5);
  }
}

/** Offene Holzrinne von p nach q auf Böcken. */
function flume(a: Antik, path: V[], w: number, seed: number, props: number[]) {
  const { b, m } = a;
  for (let i = 0; i < path.length - 1; i++) {
    const p = path[i], q = path[i + 1], d = q.clone().sub(p), side = v3(d.z, 0, -d.x).normalize(), up = d.clone().normalize().cross(side).normalize();
    b.beam(m.wood, p.clone().addScaledVector(up, -0.085), q.clone().addScaledVector(up, -0.085), w + 0.08, 0.05, shade(WOODS, seed + i, 0.1), { up, bevel: 0.1 });
    for (const s of [-1, 1]) b.beam(m.wood, p.clone().addScaledVector(side, s * (w / 2 + 0.025)).addScaledVector(up, 0.02), q.clone().addScaledVector(side, s * (w / 2 + 0.025)).addScaledVector(up, 0.02), 0.05, 0.2, shade(WOODS, seed + i * 3 + s, 0.12), { up, bevel: 0.12 });
  }
  const p = path[0], q = path[1], side = v3(q.z - p.z, 0, p.x - q.x).normalize();
  for (const [i, k] of props.entries()) {
    const c = p.clone().lerp(q, k), y = c.y - 0.13;
    for (const s of [-1, 1]) { const f = c.clone().addScaledVector(side, s * (w / 2 + 0.05 + y * 0.12)); b.beam(m.wood, f.setY(land(f.x, f.z) - 0.05), c.clone().addScaledVector(side, s * w * 0.4).setY(y), 0.08, 0.08, shade(OAK, seed + i * 5 + s), { bevel: 0.2 }); }
    b.beam(m.wood, c.clone().addScaledVector(side, -w / 2 - 0.12).setY(y), c.clone().addScaledVector(side, w / 2 + 0.12).setY(y), 0.08, 0.08, shade(OAK, seed + i + 20), { bevel: 0.2 });
  }
}

function buildSpring(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, W = 0.2;
  massif(t, ROCK);
  // Spalt im Fels, aus dem die Quelle kommt
  b.blob(t.m.stone, v3(-0.42, 2.47, -3.38), 0.25, 0.2, 0.2, new THREE.Color(0x2c241c), 1, 0.9, 0.1, 12, 8);
  b.blob(t.m.stone, v3(-0.42, 2.2, -3.3), 0.4, 0.13, 0.32, new THREE.Color(0xb79d7c), 2, 0.6, 0.16, 11, 7);
  for (const [i, [x, y, z, rx, ry, rz]] of ([[-0.4, 2.78, -3.4, 0.62, 0.2, 0.36], [-0.86, 2.42, -3.42, 0.3, 0.3, 0.34], [0.06, 2.4, -3.44, 0.32, 0.27, 0.34], [-0.1, 3.0, -3.55, 0.36, 0.17, 0.3]] as const).entries()) b.blob(t.m.stone, v3(x, y, z), rx, ry, rz, pick([0xcbb491, 0xb79d7c, 0xdac7a4], 6046 + i), i + 9, 0.5, 0.2, 12, 8);
  // Quellfassung aus Quadern mit drei Auslässen
  const rows = b.far ? 1 : 5, lo = -0.05, top = C.w - 0.14, dy = (top - lo) / rows;
  for (let j = 0; j < rows; j++) for (const [k, [x0, x1, z0, z1]] of ([[C.x0, lerp(C.x0, C.x1, j % 2 ? 0.36 : 0.6), C.z0, C.z1], [lerp(C.x0, C.x1, j % 2 ? 0.36 : 0.6) + 0.006, C.x1, C.z0, C.z1]] as const).entries()) b.slab(m.marble, x0, x1, lo + j * dy, lo + (j + 1) * dy - 0.004, z0, z1 + hash01(j * 3 + k) * 0.02, pick(STONE, 6050 + j * 7 + k), { bev: 0.018 });
  const wall = (x0: number, x1: number, z0: number, z1: number, s: number, y1 = C.y) => b.slab(m.marble, x0, x1, top, y1, z0, z1, marble(6070 + s), { bev: 0.018 });
  wall(C.x0, C.x1, C.z0, C.z0 + W, 1); wall(C.x1 - W, C.x1, C.z0, C.z1, 2); wall(C.x0, C.x0 + W, C.z0, -2.78, 3); wall(C.x0, C.x0 + W, -2.46, C.z1, 4);
  wall(C.x0, -0.93, C.z1 - W, C.z1, 5); wall(-0.57, -0.12, C.z1 - W, C.z1, 6); wall(0.28, C.x1, C.z1 - W, C.z1, 7);
  b.slab(m.marble, -0.16, 0.32, top - 0.06, C.w - 0.05, C.z1 - W, C.z1 + 0.09, marble(6079), { bev: 0.02, under: true });
  // Rückhalt aus Findlingen am Fuß
  for (const [i, [x, z, r]] of ([[0.75, -2.6, 0.42], [1.35, -2.95, 0.55], [-1.6, -2.75, 0.45], [-0.45, -1.82, 0.26], [0.62, -1.9, 0.24], [2.35, -3.1, 0.4]] as const).entries()) b.blob(t.m.stone, v3(x, slope(x, z) + r * 0.3, z), r * 1.15, r * 0.8, r, pick([0xcbb491, 0xb79d7c, 0xdac7a4], 6080 + i), i + 3, 0.8, 0.1, 13, 8);
}

/** Alles, was die Pfanne trägt und füllt. */
function buildWash(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a;
  flume(a, F1, 0.26, 6100, [0.45, 0.95]); flume(a, F2, 0.26, 6120, [0.3, 0.72]);
  // Becken des Löffelrads: Ring aus Feldsteinen, daraus eine Steinrinne zum Teich
  for (let i = 0; i < (b.far ? 9 : 20); i++) { const q = (i / (b.far ? 9 : 20)) * TAU, p = pol(q, WR + 0.2, 0.1).add(WH); if (Math.abs(q - 1.0) < 0.22) continue; b.blob(t.m.stone, p, b.far ? 0.26 : 0.15, 0.17, 0.13, pick(STONE, 6130 + i), i, 0.75, 0.08, 9, 6); }
  b.within(frame(WH), () => { b.grid(m.marble, range(0, TAU, b.far ? 8 : 24), [0.01, WR + 0.12], (q, r) => ({ p: pol(q, r, 0.035), uv: [Math.sin(q) * r, Math.cos(q) * r], c: new THREE.Color(0x8d9c90) }), { closed: true, flip: true }); b.lathe(m.marble, [[0.16, 0.03], [0.13, 0.16], [0.001, 0.17]], 12, () => marble(6139)); });
  for (let i = 0; i < TAIL.length - 1; i++) for (const s of [-1, 1]) { const p = TAIL[i], q = TAIL[i + 1], d = q.clone().sub(p).setY(0).normalize(); b.beam(m.marble, p.clone().add(v3(d.z * s * 0.17, 0.01, -d.x * s * 0.17)), q.clone().add(v3(d.z * s * 0.17, 0.01, -d.x * s * 0.17)), 0.1, 0.16, pick(STONE, 6145 + i * 2 + s), { bevel: 0.15 }); }
  // Lager der Radwelle oben: Galgen
  for (const s of [-1, 1]) b.beam(m.wood, v3(WH.x + s * 0.95, 0, WH.z - 0.1), v3(WH.x + s * 0.9, 1.5, WH.z - 0.06), 0.11, 0.11, shade(OAK, 6150 + s), { bevel: 0.15 });
  b.beam(m.wood, v3(WH.x - 1.02, 0.86, WH.z), v3(WH.x + 1.02, 0.86, WH.z), 0.1, 0.12, shade(OAK, 6153), { bevel: 0.15 });
  // Gerüst über Pfanne und Eimer
  const X = [-3.0, -0.62], red = new THREE.Color(RED);
  for (const x of X) { for (const s of [-1, 1]) { const f = v3(x + (x < -2 ? -0.12 : 0.06), 0, PAN.z + s * 0.92); b.beam(m.wood, f.setY(land(f.x, f.z) - 0.12), v3(x, BEAM + 0.12, PAN.z - s * 0.05), 0.12, 0.12, shade(OAK, 6160 + x * 3 + s), { bevel: 0.18 }); } b.beam(m.wood, v3(x, 1.5, PAN.z - 0.55), v3(x, 1.5, PAN.z + 0.55), 0.08, 0.09, shade(OAK, 6166 + x), { bevel: 0.2 }); }
  b.beam(m.wood, v3(X[0] - 0.3, BEAM, PAN.z), v3(X[1] + 0.32, BEAM, PAN.z), 0.15, 0.17, shade(0xc8935a, 6170), { bevel: 0.15 });
  for (const x of [X[0] - 0.26, X[1] + 0.26]) b.block(m.wood, x, BEAM, PAN.z, 0.1, 0.2, 0.18, red, 'x', 0.15);
  for (const x of [PAN.x, BX]) { b.within(frame(v3(x, BEAM - 0.17, PAN.z - 0.04), 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.001, -0.03], [0.1, -0.03], [0.075, 0], [0.1, 0.03], [0.001, 0.03]], 18, () => new THREE.Color(BRONZE))); for (const s of [-1, 1]) b.beam(m.wood, v3(x + s * 0.02, BEAM - 0.05, PAN.z - 0.04 + s * 0.05), v3(x + s * 0.02, BEAM - 0.25, PAN.z - 0.04 + s * 0.05), 0.05, 0.03, shade(OAK, 6172 + s), { bevel: 0.1 }); }
  // Goldkasten: schräge Rinne mit Leisten, dahinter Gold; läuft in den Teich
  const len = BOX.x1 - BOX.x0, th = Math.atan((BOX.y0 - BOX.y1) / len);
  b.within(frame(v3((BOX.x0 + BOX.x1) / 2, (BOX.y0 + BOX.y1) / 2, BOX.z), 0, 0, -th), () => {
    const h = len / 2, w = BOX.w / 2;
    b.slab(m.wood, -h, h, -0.05, 0, -w, w, shade(0xd0a068, 6180), { bev: 0.006, under: true });
    for (const s of [-1, 1]) b.slab(m.wood, -h, h + 0.06, -0.08, 0.2, s > 0 ? w : -w - 0.05, s > 0 ? w + 0.05 : -w, shade(WOODS, 6181 + s, 0.1), { bev: 0.01, under: true });
    b.slab(m.wood, -h - 0.05, -h, -0.08, 0.24, -w - 0.05, w + 0.05, red, { bev: 0.01, under: true });
    for (let k = 0; k < (b.far ? 0 : 6); k++) { const x = -h + 0.18 + k * 0.21; b.beam(m.wood, v3(x, 0.025, -w), v3(x, 0.025, w), 0.045, 0.055, shade(OAK, 6190 + k), { bevel: 0.15 }); for (let j = 0; j < 22; j++) b.blob(m.gold, v3(x - 0.035 - Math.pow(hash01(k * 40 + j), 2) * 0.11, 0.014 + hash01(j) * 0.02, (hash01(k * 40 + j + 7) - 0.5) * BOX.w * 0.92), 0.017, 0.013, 0.016, new THREE.Color(j % 3 ? SPARK : GOLD), j, 0.7, 0.1, 5, 3); }
  });
  for (const x of [BOX.x0 + 0.2, BOX.x1 - 0.35]) for (const s of [-1, 1]) b.beam(m.wood, v3(x, land(x, BOX.z + s * 0.26) - 0.1, BOX.z + s * 0.28), v3(x, 0.38, BOX.z + s * 0.22), 0.08, 0.08, shade(OAK, 6200 + x + s), { bevel: 0.2 });
  // Stein, an dem der sinkende Eimer kippt
  b.blob(t.m.stone, v3(BX - 0.3, -0.05, PAN.z + 0.02), 0.17, 0.36, 0.2, pick(STONE, 6210), 3, 0.7, 0.08, 11, 8);
}
const TAIL = [pol(1.0, WR + 0.15, 0.08).add(WH), v3(-2.45, 0.07, 0.25), v3(-1.72, 0.05, 0.98), v3(-1.42, -0.02, 1.22)];

/** Gemauerter Durchlass: Bogen am Teichrand, dahinter dunkle Röhre. */
function buildCulvert(a: Antik) {
  const { b, m } = a, w = 0.38, s0 = -0.34;
  b.within(frame(GATE, OUT + Math.PI), () => {
    for (const s of [-1, 1]) b.slab(m.marble, s > 0 ? w : -w - 0.34, s > 0 ? w + 0.34 : -w, -0.8, 0.32, -0.75, 0, pick(STONE, 6220 + s), { bev: 0.025 });
    const n = b.far ? 3 : 7;
    for (let i = 0; i < n; i++) { const q0 = (i / n) * Math.PI + 0.012, q1 = ((i + 1) / n) * Math.PI - 0.012, P = (q: number, r: number, z: number) => v3(Math.cos(q) * r, s0 + Math.sin(q) * r, z), c = pick(STONE, 6225 + i), o = w + 0.2; b.quad(m.marble, P(q0, w, 0.05), P(q0, o, 0.05), P(q1, o, 0.05), P(q1, w, 0.05), c, 1.4); b.quad(m.marble, P(q0, w, -0.7), P(q0, w, 0.05), P(q1, w, 0.05), P(q1, w, -0.7), c, 1.4, [0, 0], [0.6, 0.6]); b.quad(m.marble, P(q0, o, 0.05), P(q0, o, -0.7), P(q1, o, -0.7), P(q1, o, 0.05), c, 1.4); }
    b.slab(m.marble, -w - 0.4, w + 0.4, 0.26, 0.42, -0.8, 0.08, marble(6235), { bev: 0.025, under: true });
    b.quad(m.bronze, v3(-w, -0.8, -0.3), v3(w, -0.8, -0.3), v3(w, 0.1, -0.3), v3(-w, 0.1, -0.3), new THREE.Color(0x14100d));
    b.within(frame(v3(0, 0.42, -0.36)), () => { if (!b.far) for (let k = 0; k < 9; k++) b.blob(m.gold, pol(k * 2.4, Math.sqrt(k / 9) * 0.12, 0.09), 0.04, 0.03, 0.035, new THREE.Color(k % 2 ? GOLD : SPARK), k, 0.7, 0.15, 7, 5); b.lathe(m.clay, [[0.09, 0], [0.2, 0.08], [0.22, 0.1], [0.19, 0.1], [0.08, 0.05], [0.001, 0.05]], 20, () => new THREE.Color(0xc96f45)); });
  });
}

/** Offene Schilfhütte mit Tisch, Waage und Waschpfannen. */
function buildHut(a: Antik) {
  const { b, m, x } = a;
  b.within(frame(HUT, HRY), () => {
    const W = 1.35, D = 1.0, hf = 2.25, hb = 1.6;
    for (const s of [-1, 1]) { log(x, v3(s * W, -0.05, D), v3(s * W, hf, D), 0.075, 0.065, 0xc49a6a, 6240 + s); log(x, v3(s * W, -0.05, -D), v3(s * W, hb, -D), 0.075, 0.065, 0xc49a6a, 6243 + s); log(x, v3(s * W, hb, -D - 0.1), v3(s * W, hf, D + 0.1), 0.06, 0.055, 0xc49a6a, 6246 + s, 0.01, 'both'); }
    log(x, v3(-W - 0.2, hf, D), v3(W + 0.2, hf, D), 0.06, 0.055, 0xc49a6a, 6250, 0.01, 'both'); log(x, v3(-W - 0.2, hb, -D), v3(W + 0.2, hb, -D), 0.06, 0.055, 0xc49a6a, 6251, 0.01, 'both');
    const S = W * 2 + 0.6, L = 2.6, sag = (s: number) => -0.04 * Math.sin((s / S) * Math.PI);
    thatch(x, (s, k) => v3(S / 2 - s, lerp(hb - 0.1, hf + 0.14, k) + sag(s), lerp(-D - 0.42, D + 0.3, k)), { S, closed: false, courses: 6, run: L, thick: 0.15, density: 0.55, cell: 0.22, seed: 6260 });
    ridgeRoll(x, (k) => v3(lerp(-S / 2 - 0.05, S / 2 + 0.05, k), hf + 0.27 - 0.04 * Math.sin(k * Math.PI), D + 0.3), v3(0, 0, 1), 0.09, 3, 6270);
    // Schilfwand hinten
    for (let i = 0; i < (b.far ? 1 : 26); i++) { const n = b.far ? 1 : 26, w = (W * 2) / n; b.beam(m.wood, v3(-W + (i + 0.5) * w, 0, -D + 0.02), v3(-W + (i + 0.5) * w, hb - 0.05 - (b.far ? 0 : hash01(i) * 0.1), -D + 0.02), w * 0.96, 0.05, shade(0xdcb878, 6280 + i, 0.14), { bevel: 0.25 }); }
    for (const y of [0.45, 1.1]) b.beam(m.wood, v3(-W, y, -D + 0.07), v3(W, y, -D + 0.07), 0.05, 0.05, shade(OAK, y * 9), { bevel: 0.2 });
    // Tisch: Goldschale, Waage, Barren
    b.slab(m.wood, -0.95, 0.95, 0.74, 0.81, -0.32, 0.36, shade(0xc8935a, 6310), { bev: 0.012, under: true }); for (const s of [-1, 1]) b.slab(m.wood, s * 0.75 - 0.05, s * 0.75 + 0.05, 0, 0.75, -0.26, 0.3, shade(OAK, 6311 + s), { bev: 0.01 });
    b.within(frame(v3(-0.5, 0.81, 0.02)), () => { b.lathe(m.bronze, [[0.08, 0], [0.24, 0.09], [0.26, 0.12], [0.23, 0.11], [0.001, 0.03]], 22, () => new THREE.Color(BRONZE)); for (let k = 0; k < (b.far ? 2 : 34); k++) b.blob(m.gold, pol(k * 2.4, Math.sqrt(k / 34) * 0.18, 0.12 + 0.05 * (1 - k / 34)), 0.035, 0.026, 0.03, new THREE.Color(k % 3 ? GOLD : SPARK), k, 0.7, 0.15, 6, 4); });
    b.tube(m.bronze, [v3(0.35, 0.81, 0), v3(0.35, 1.42, 0)], [0.03, 0.018], new THREE.Color(BRONZE), 8); b.beam(m.bronze, v3(0.02, 1.4, 0), v3(0.68, 1.36, 0), 0.022, 0.035, new THREE.Color(BRONZE), { bevel: 0.2 });
    if (!b.far) for (const [q, y] of [[0.02, 1.4], [0.68, 1.36]] as const) { for (const k of [0, 2.1, 4.2]) b.beam(m.bronze, v3(q, y, 0), v3(q + Math.sin(k) * 0.1, y - 0.3, Math.cos(k) * 0.1), 0.008, 0.008, new THREE.Color(BRONZE), { bevel: 0 }); b.within(frame(v3(q, y - 0.32, 0)), () => b.lathe(m.gold, [[0.03, -0.03], [0.115, 0.02], [0.11, 0.03], [0.001, -0.01]], 16, () => new THREE.Color(BRONZE))); }
    // Pfannen und Sieb an der Wand
    for (const [i, [px, py, r]] of ([[-0.85, 1.05, 0.27], [0.95, 1.0, 0.24]] as const).entries()) b.within(frame(v3(px, py, -D + 0.14), 0, Math.PI / 2 - 0.08), () => bowlPan(a, r, 6320 + i, 0.3));
    for (const s of [-1, 1]) if (!b.far) tool(b, m, frame(v3(s * 0.25, 1.38, -D + 0.12)), s < 0 ? 'pick' : 'hammer', 0.8, 6330 + s);
  });
}
/** Hölzerne Waschpfanne (Batea): flacher Kegel, Ursprung in der Mitte am Boden. */
function bowlPan(a: Antik, r: number, seed: number, deep = 0.27) {
  const { b, m } = a, h = r * deep, c = shade(0xc99058, seed, 0.06);
  b.lathe(m.wood, [[0.001, -0.02], [r * 0.3, 0], [r * 0.99, h - 0.01], [r, h + 0.015], [r * 0.95, h + 0.02], [r * 0.28, 0.045], [0.001, 0.02]], 36, (_q, i) => c.clone().multiplyScalar(i > 4 ? 0.86 : 1));
}

function buildDecor(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a;
  // Pfannen am Ufer, Körbe voll Kies, Krüge, Sitzstamm
  for (const [i, [x, z, q]] of ([[1.75, 3.35, 0.25], [-1.2, 3.95, -0.2]] as const).entries()) b.within(frame(v3(x, 0.06, z), i * 2, q), () => { bowlPan(a, 0.34, 6340 + i); if (!b.far) for (let k = 0; k < 20; k++) b.blob(k % 3 ? t.m.stone : m.gold, pol(k * 2.4, Math.sqrt(k / 20) * 0.17, 0.06), 0.026, 0.018, 0.024, new THREE.Color(k % 3 ? 0xcbb084 : SPARK), k, 0.7, 0.1, 5, 3); });
  amphora(b, m, v3(2.0, 0, 1.55), 0.68, 6350); amphora(b, m, v3(2.4, 0, 1.75), 0.54, 6353);
  seat(t, v3(-0.45, 0, 4.4), 0.15, 1.15, 0.17, 6360);
  // Kieshaufen mit Schaufel: heller Flusssand, der auf die Pfanne wartet
  b.within(frame(v3(-4.15, 0, 1.6)), () => { b.lathe(t.m.stone, [[0.72, -0.02], [0.5, 0.24], [0.2, 0.42], [0.001, 0.47]], 22, (q) => shade(0xd9c08e, Math.floor(q * 5), 0.06)); for (let k = 0; k < (b.far ? 7 : 90); k++) { const e = Math.sqrt(k / 90) * 0.74, r = b.far ? 0.11 : 0.05; b.blob(k % 9 === 4 ? m.gold : t.m.stone, pol(k * 2.4, e, 0.46 - e * 0.62), r, r * 0.7, r * 0.9, k % 9 === 4 ? new THREE.Color(SPARK) : pick(GRAVEL, k), k, 0.8, 0.1, 6, 4); } });
  t.log(v3(-3.75, 0.25, 1.75), v3(-3.3, 1.25, 1.95), 0.022, 0.02, { mat: m.wood, tint: shade(WOODS, 6371), seed: 6371, seg: 7, rings: 3 }); b.beam(m.bronze, v3(-3.72, 0.32, 1.76), v3(-3.9, -0.02, 1.68), 0.2, 0.02, new THREE.Color(BRONZE), { bevel: 0, w1: 0.13 });
  chips(t, 110, (i) => { const q = hash01(i + 6381) * TAU, r = 1.9 + Math.sqrt(hash01(i + 6382)) * 1.5, x = POOL.x + Math.sin(q) * r, z = POOL.z + Math.cos(q) * r; return v3(x, Math.max(0.01, land(x, z) + 0.02), z); }, 6380, 0.045, GRAVEL);
  // Grün: Weide am Fels, Büsche, Farn am Bach, Schilf am Teich
  leafTree(t, v3(3.25, 0, -3.2), 4.1, 1.35, 6390, { leaves: 900, tones: [0x93b05a, 0x7d9c48, 0xaac46c] });
  for (const [i, [x, z, s]] of ([[-4.3, -2.6, 0.62], [-2.3, -2.7, 0.42], [2.1, -2.0, 0.5], [1.75, -0.6, 0.36]] as const).entries()) bush(t, v3(x, slope(x, z) - 0.04, z), s, s * 1.15, 6420 + i * 40, { leaves: t.hi ? 240 : 0, fruit: [0xffd45e, 0xfaf0d0], fruits: 26 });
  for (const [i, [x, z]] of ([[1.25, -1.25], [0.0, -1.35], [1.35, 0.05], [-0.35, -0.2], [-1.75, -1.7]] as const).entries()) fern(t, v3(x, slope(x, z), z), 0.36, 6600 + i * 7);
  reeds(t, 110, (i) => { const s = 6640 + i * 3, q = i % 2 ? lerp(1.5, 2.5, hash01(s)) : lerp(-0.75, 0.15, hash01(s)), r = lerp(1.35, 1.85, hash01(s + 1)), x = POOL.x + Math.sin(q) * r, z = POOL.z + Math.cos(q) * r; return v3(x, land(x, z) - 0.03, z); }, 1.0, 6630);
  for (let i = 0; i < 40; i += t.hi ? 1 : 6) { const s = 6700 + i * 3, x = lerp(-1.6, 2.4, hash01(s)), z = lerp(-2.0, 0.3, hash01(s + 1)); if (slope(x, z) > 0.1 && brookDist(x, z) > 0.55 && x > -1.3) b.within(frame(v3(0, slope(x, z), 0)), () => tuft(b, t.m.parts, x, z, 0.2 + hash01(s + 2) * 0.14, s, hash01(s + 3) > 0.7 ? 0xfaf4e4 : undefined)); }
  for (const [i, [x, y, z]] of ([[-1.6, 2.9, -3.6], [0.5, 2.3, -3.75], [-2.7, 1.3, -3.2]] as const).entries()) { const p = onMassif(ROCK, x, z); fern(t, p.setY(Math.min(p.y, y + 0.8) - 0.03), 0.34, 6720 + i * 5); }
}

const LAMP = v3(1.55, 0, 3.75);
const S: AntikYard = {
  key: 'goldwaesche-1', distance: 58,
  fires: [{ at: LAMP.clone().setY(1.28), r: 0.18, h: 0.5, light: 4 }],
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (_x, _z, c) => { c.lerp(new THREE.Color(0xd2b27c), 0.25); }, 0.95, (x, z) => smoothstep(Math.hypot(x - POOL.x, z - POOL.z), 1.95, 2.2));
    buildLand(t); buildSpring(t, a); buildWash(t, a); buildCulvert(a); buildHut(a); buildDecor(t, a);
    a.b.within(frame(LAMP), () => { const { b, m } = a; b.slab(m.marble, -0.2, 0.2, 0, 0.12, -0.2, 0.2, marble(7), { bev: 0.015 }); b.tube(m.bronze, [v3(0, 0.1, 0), v3(0, 1.1, 0)], [0.05, 0.035], new THREE.Color(BRONZE), 9); b.lathe(m.bronze, [[0.04, 1.08], [0.18, 1.16], [0.25, 1.27], [0.23, 1.28], [0.001, 1.2]], 18, () => new THREE.Color(BRONZE)); });
    dressYard(t, R, rim, 60, 90, (x, z) => slope(x, z) < 0.02 && Math.hypot(x - POOL.x, z - POOL.z) > 2.2 && Math.hypot(x, z) < R - 0.1 && !(x < -1 && z < 2.2) && Math.hypot(x - HUT.x, z - HUT.z) > 1.6);
  },
  moving: [
    {
      // Liegendes Löffelrad mit stehender Welle und Kurbel
      name: 'rad', at: WH,
      build: (_t, a) => {
        const { b, m } = a, n = b.far ? 5 : 10;
        b.tube(m.wood, [v3(0, 0.15, 0), v3(0, RODY - 0.12, 0)], [0.075, 0.065], shade(OAK, 1), 10); b.lathe(m.bronze, [[0.12, WY - 0.09], [0.15, WY - 0.06], [0.15, WY + 0.06], [0.12, WY + 0.09]], 16, () => new THREE.Color(BRONZE));
        for (let k = 0; k < n; k++) b.within(frame(v3(0, WY, 0), (k / n) * TAU), () => { b.beam(m.wood, v3(0, 0, 0.1), v3(0, 0, WR * 0.62), 0.05, 0.05, shade(WOODS, k), { bevel: 0.2 }); b.within(frame(v3(0, 0, WR * 0.78), 0, 0, 0.75), () => b.blob(m.wood, v3(0, 0, 0), 0.14, 0.035, 0.17, shade(0xd8a468, k, 0.1), k, 1, 0, 10, 6)); });
        b.beam(m.wood, v3(0, RODY - 0.09, -0.08), v3(0, RODY - 0.09, CRANK + 0.07), 0.12, 0.07, new THREE.Color(RED), { bevel: 0.15 }); b.tube(m.bronze, [v3(0, RODY - 0.08, CRANK), v3(0, RODY + 0.1, CRANK)], [0.022], new THREE.Color(BRONZE), 8);
      },
      move: (o, t) => { o.rotation.y = t * SPIN; },
    },
    {
      // Stange zwischen Kurbel und Pfannenrand: läuft mit, ohne sich zu drehen
      name: 'stange', at: WH,
      build: (_t, a) => { const { b, m } = a, d = PAN.clone().sub(WH).setY(0), e = d.clone().multiplyScalar(1 - (PR + 0.02) / d.length()).setY(RODY + 0.14); b.beam(m.wood, v3(0, RODY + 0.03, 0).addScaledVector(d, -0.04), e, 0.06, 0.05, shade(WOODS, 3), { bevel: 0.2 }); b.within(frame(v3(0, RODY + 0.03, 0)), () => b.lathe(m.bronze, [[0.03, -0.035], [0.06, -0.035], [0.06, 0.035], [0.03, 0.035]], 12, () => new THREE.Color(BRONZE))); },
      move: (o, t) => { o.position.copy(orbit(t)); },
    },
    {
      name: 'pfanne', at: PAN,
      build: (t, a) => {
        const { b, m } = a;
        bowlPan(a, PR, 6500); b.lathe(m.bronze, [[PR * 0.985, 0.15], [PR + 0.012, 0.175], [PR + 0.012, 0.2], [PR * 0.985, 0.2]], 36, () => new THREE.Color(BRONZE));
        // Schnauze, über die das Wasser in den Eimer läuft
        b.slab(m.wood, PR - 0.06, PR + 0.4, 0.1, 0.13, -0.08, 0.08, shade(0xc99058, 2), { bev: 0.004, under: true }); for (const s of [-1, 1]) b.slab(m.wood, PR - 0.04, PR + 0.4, 0.1, 0.19, s * 0.09 - 0.012, s * 0.09 + 0.012, shade(0xc99058, 3 + s), { bev: 0.004, under: true });
        // Goldsand als Sichel am Boden
        if (!b.far) for (let k = 0; k < 120; k++) { const q = hash01(k + 1) * 2.6 - 1.3, r = PR * lerp(0.32, 0.66, hash01(k + 2)), au = k % 4 === 0; b.blob(au ? m.gold : t.m.stone, pol(q, r, 0.045 + (r - PR * 0.3) * 0.32), au ? 0.013 : 0.02, 0.01, au ? 0.013 : 0.018, new THREE.Color(au ? SPARK : k % 2 ? 0x4c4540 : 0xc9ad80), k, 0.7, 0.1, 5, 3); }
      },
      move: (o, t) => { o.position.copy(orbit(t)); o.rotation.set(tip(t) + 0.035 * Math.cos(t * SPIN) * (1 - tip(t)), 0, 0.035 * Math.sin(t * SPIN) * (1 - tip(t) / 1.2)); },
    },
    {
      name: 'eimer', at: v3(BX, 1.0, PAN.z),
      build: (_t, a) => { const { b, m } = a; b.lathe(m.wood, [[0.001, -0.17], [0.13, -0.17], [0.17, 0.17], [0.15, 0.17], [0.115, -0.13], [0.001, -0.13]], 18, (q, i) => shade(i > 2 ? 0x8a6340 : 0xc08a56, Math.floor(q * 2.6), 0.12)); for (const [y, r] of [[-0.1, 0.143], [0.1, 0.166]]) b.lathe(m.bronze, [[r - 0.006, y - 0.018], [r + 0.006, y - 0.016], [r + 0.006, y + 0.016], [r - 0.006, y + 0.018]], 18, () => new THREE.Color(BRONZE)); if (!b.far) b.tube(m.bronze, range(-1.5, 1.5, 10).map((q) => v3(0, 0.15 + Math.cos(q) * 0.17, Math.sin(q) * 0.165)), [0.01], new THREE.Color(BRONZE), 5); },
      move: (o, t) => { o.position.y = -sink(t); o.rotation.z = -dump(t); },
    },
  ],
};

export const goldwaescheModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Goldwäsche fürs Spiel: Quelle, Bach, Teich, Durchlass, Rinnen, Seile und was in Pfanne und Eimer steht. */
export function buildGoldwaesche(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), run = waterMaterial(anims, 1.2), fall = waterMaterial(anims, 2.2), calm = poolMaterial(anims), slow = waterMaterial(anims, 0.55, 0x5f8f90);
  g.add(landHole(POOL, HOLE));
  const flat = (r: number, at: V, mat: THREE.Material, n = 40) => { const o = new THREE.Mesh(new THREE.CircleGeometry(r, n).rotateX(-Math.PI / 2), mat), uv = o.geometry.getAttribute('uv') as THREE.BufferAttribute, p = o.geometry.getAttribute('position'); for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i), p.getZ(i)); o.position.copy(at); o.receiveShadow = true; o.userData.live = true; g.add(o); return o; };
  // Quelle und Fassung
  g.add(ribbon([v3(-0.42, 2.36, -3.36), v3(-0.42, 2.35, -3.1), v3(-0.42, 2.22, -2.93), v3(-0.42, 2.0, -2.85), v3(-0.42, C.w - 0.02, -2.82)], (k) => 0.32 + k * 0.1, fall));
  const tank = new THREE.Mesh(new THREE.PlaneGeometry(C.x1 - C.x0 - 0.36, C.z1 - C.z0 - 0.36).rotateX(-Math.PI / 2), calm); tank.position.set((C.x0 + C.x1) / 2, C.w, (C.z0 + C.z1) / 2); tank.userData.live = true; g.add(tank);
  // Bach: über die Kante, durchs Bett, in den Teich
  const bed = BP.filter((p) => Math.hypot(p.x - POOL.x, p.z - POOL.z) > 1.62).map((p) => v3(p.x, slope(p.x, p.z) - 0.045, p.z)), last = bed[bed.length - 1], first = bed.find((p) => p.z > -1.72)!;
  g.add(ribbon([v3(0.08, C.w - 0.015, C.z1 - 0.22), v3(0.08, C.w - 0.02, C.z1 + 0.08), ...range(0.25, 1, 5).map((k) => v3(lerp(0.08, first.x, k), lerp(C.w - 0.03, first.y + 0.02, k * k), lerp(C.z1 + 0.1, first.z, k)))], 0.38, fall));
  g.add(ribbon([...bed.slice(bed.indexOf(first)), last.clone().add(v3(-0.03, -0.09, 0.14)), v3(last.x - 0.05, PY - 0.02, last.z + 0.22)], (k) => 0.5 + 0.16 * Math.sin(k * 7), run));
  flat(1.62, v3(POOL.x, PY, POOL.z), calm, 48);
  const dir = GATE.clone().sub(POOL).setY(0).normalize(), way = [POOL.clone().addScaledVector(dir, 0.2), GATE.clone().addScaledVector(dir, 0.55)].map((p) => p.setY(PY + 0.012));
  g.add(ribbon([way[0].clone(), way[0].clone().lerp(way[1], 0.5), way[1].clone().setY(PY - 0.03)], (k) => 0.95 - k * 0.3, foamMaterial(anims, 0.8, 1.85, 0.9, 0.85)));
  g.add(ribbon([last.clone().setY(PY + 0.01), v3(POOL.x + 0.1, PY + 0.01, POOL.z - 0.5), v3(POOL.x + 0.15, PY + 0.01, POOL.z + 0.3)], 1.1, foamMaterial(anims, 0.7, 1.5, 1.1, 0.9)));
  g.add(ribbon([POOL.clone().addScaledVector(dir, 1.45).setY(PY + 0.004), GATE.clone().addScaledVector(dir, 0.3).setY(PY + 0.004)], 0.78, run));
  // Rinnen
  g.add(ribbon([F1[0], F1[0].clone().lerp(F1[1], 0.5), F1[1], F1[2], F1[2].clone().add(v3(-0.08, -0.12, 0.14))], 0.24, fall));
  g.add(ribbon([F2[0], F2[0].clone().lerp(F2[1], 0.5), F2[1]], 0.24, run));
  pour(g, anims, [F2[0].clone(), F2[1].clone(), v3(-2.0, 1.45, 0.4), v3(-2.03, 1.26, 0.46)], { n: 34, size: 0.026, tones: [...GRAVEL, SPARK, SPARK], time: 2.6, during: 9, width: 0.2, seed: 6800, age: (t) => cycle(t, T) - 0.3, ease: 1 });
  const jetPan = ribbon(range(0, 1, 6).map((k) => v3(lerp(-1.98, -2.03, k), 1.58 - 0.34 * k * k, 0.26 + 0.2 * k)), 0.2, fall); g.add(jetPan);
  g.add(ribbon([v3(WH.x + 0.35, 0.1, WH.z + 0.2), ...TAIL.map((p) => p.clone().setY(p.y + 0.02)), v3(-1.3, PY, 1.3)], 0.25, run));
  flat(WR + 0.12, WH.clone().setY(0.1), run, 24);
  // Wasser in der Pfanne kreist, trägt Sand; beim Kippen läuft alles in den Goldkasten
  const inPan = flat(PR * 0.8, PAN.clone(), slow, 30), lipFlow = ribbon([v3(PR - 0.12, 0.145, 0), v3(PR + 0.2, 0.135, 0), v3(PR + 0.4, 0.13, 0), v3(PR + 0.43, 0.02, 0), v3(PR + 0.435, -0.18, 0)], 0.13, run); g.add(lipFlow);
  const wash = ribbon([v3(PAN.x, 0.92, 1.05), v3(PAN.x, 0.78, 1.22), v3(PAN.x, 0.6, 1.36), v3(PAN.x, 0.48, 1.44)], (k) => 0.75 - k * 0.3, waterMaterial(anims, 2, 0xc9a45a)); g.add(wash);
  pour(g, anims, [v3(PAN.x, 0.98, 0.95), v3(PAN.x, 0.8, 1.2), v3(PAN.x + 0.02, 0.47, 1.45), v3(PAN.x + 0.35, 0.45, BOX.z)], { n: 60, size: 0.022, tones: [SPARK, SPARK, 0xffe39a, 0xc9ad80], time: 0.9, during: 2.6, width: 0.6, seed: 6900, age: (t) => cycle(t, T) - 11.9, ease: 1.3 });
  g.add(ribbon([v3(BOX.x0 + 0.03, BOX.y0 + 0.045, BOX.z), v3(BOX.x1, BOX.y1 + 0.045, BOX.z), v3(BOX.x1 + 0.1, BOX.y1, BOX.z), v3(BOX.x1 + 0.2, BOX.y1 - 0.2, BOX.z), v3(BOX.x1 + 0.24, PY, BOX.z)], BOX.w * 0.94, waterMaterial(anims, 1, 0x8fb0a8)));
  // Eimer: Füllung, Guss in den Teich
  const inPail = flat(0.145, v3(0, 0, 0), calm, 16), spill = ribbon([v3(0.08, 0, 0), v3(0.2, -0.05, 0), v3(0.26, -0.25, 0), v3(0.28, -0.62, 0)], 0.2, fall); g.add(spill);
  // Seile: vier halten die Pfanne vorn und seitlich, eins läuft vom hinteren Rand über die Rollen zum Eimer
  const rope = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), ropes = Array.from({ length: 6 }, () => cord(g, rope, 0.013)), hang = v3(PAN.x, BEAM - 0.2, PAN.z), pulley = v3(BX, BEAM - 0.18, PAN.z - 0.04), top = v3(PAN.x, BEAM - 0.26, PAN.z - 0.04), q = new THREE.Euler();
  stretch(ropes[5], v3(PAN.x, BEAM - 0.07, PAN.z - 0.04), v3(BX, BEAM - 0.07, PAN.z - 0.04));
  anims.push((t) => {
    const o = orbit(t), k = tip(t), u = cycle(t, T), c = PAN.clone().add(o), on = (x: number, y: number, z: number) => v3(x, y, z).applyEuler(q.set(k, 0, 0)).add(c);
    inPan.visible = k < 0.5; inPan.position.copy(c).add(v3(0, 0.135 - k * 0.1, k * 0.1)); inPan.rotation.y = -t * SPIN * 0.5; inPan.scale.setScalar(Math.max(0.2, 1 - k * 0.8));
    lipFlow.visible = k < 0.12 && u > 0.6; lipFlow.position.copy(c); wash.visible = u > 11.9 && u < 16.4;
    const b = bucketAt(t), f = fill(t), z = dump(t);
    inPail.visible = z < 0.35 && f > 0.03; inPail.position.copy(b).add(v3(0, lerp(-0.12, 0.13, f), 0)); inPail.scale.setScalar(lerp(0.82, 1, f));
    spill.visible = z > 0.7 && f > 0.06; spill.position.copy(b).add(v3(0.12, 0.02, 0));
    const ends = [on(PR * 0.75, 0.18, PR * 0.64), on(-PR * 0.75, 0.18, PR * 0.64), on(-PR * 0.98, 0.18, 0)];
    ends.forEach((e, i) => stretch(ropes[i], e, hang));
    stretch(ropes[3], on(0, 0.18, -PR), top); stretch(ropes[4], b.clone().add(v3(Math.sin(z) * 0.3, 0.3 * Math.cos(z), 0)), pulley);
  });
  return g;
}
