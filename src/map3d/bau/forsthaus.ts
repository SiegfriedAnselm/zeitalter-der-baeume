// Förster (Epoche 2, r_forest): eine Baumschule, in der man den Wald wachsen sieht. Links vorn keimen Eicheln und Tannen in geflochtenen Beeten,
// rechts stehen die Jungbäume in Reihen und werden nach hinten immer größer, am Rand wachsen schon richtige Bäume. Hinten rechts trägt die alte Eiche,
// von der die Eicheln stammen, einen Ausguck mit Leiter; hinten links steht das runde Lehmhaus mit gemalten Tannen und einem Pflanzdach.
// Dazwischen Wassertrog, Tragjoch, Laubkompost und ein Schlitten voller Setzlinge. Alles in Metern (Fußabdruck 8,9 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { addSoftSmoke } from './effekte';
import { daubDots, daubLine, daubStripe, daubWall, doorFrame, hurdle, jung, lashing, log, POLE, pot, roundWall, SPLIT, thatch, wattle, type Ctx, type WallSurface } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, flicker, torch, torchFlames } from './krieger';
import { planeRoof, sled, torchGlow } from './lager';
import { furrows, litter, ridges, trough, WATER, waterYoke } from './landbau';
import { fern, fir, FIR, foliage, forestFloor, HAZEL_LEAF, LEAF, leaf, leafTree, mushrooms, stump } from './natur';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { bark, basket, boulder, dressYard, OCHRE, pouch, STRAW, thatch as strawRoof, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';
import { morsel } from './vorratsgrube';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 8.9, PINE = 0x4f7f3c;
/** Umriss des Wildzauns, leicht unregelmäßig. */
const fence = (a: number) => 8.2 + 0.22 * Math.sin(a * 3 + 0.5) + 0.12 * Math.sin(a * 5 + 2);
const rim = (a: number) => fence(a) + 0.2 + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 571) - 0.5) * 0.5;
const HOUSE = v3(-3.75, 0, -3.35), HR = 2.15, EAVE = 2.75, WALL_H = 2.0, OAK = v3(3.75, 0, -4.0), DECK = 2.75;
const FLAG = v3(-1.35, 0, 6.9), TORCHES = [v3(-1.05, 0, 7.75), v3(1.35, 0, 7.7)];
const path = (x: number, z: number) => Math.abs(x - 0.25 - 0.35 * Math.sin(z * 0.5)) - 0.85;

// ── Setzlinge ───────────────────────────────────────

/** Setzling von 0,1 bis 0,8 m: `kind` 0 = Tanne, 1 = Eiche, 2 = Hasel. */
export function sapling(t: UrzeitBuilder, at: V, h: number, kind: 0 | 1 | 2, seed: number) {
  const { b, m, hi } = t, tones = kind === 0 ? FIR : kind === 1 ? LEAF : HAZEL_LEAF;
  if (!hi) {
    if (kind === 0) b.lathe(m.plant, [[h * 0.34, h * 0.1], [0.001, h]], 12, () => shade(tones[seed % 4], seed, 0.1));
    else b.blob(m.plant, at.clone().add(v3(0, h * 0.62, 0)), h * 0.36, h * 0.4, h * 0.36, shade(tones[seed % 4], seed, 0.1), seed, 1, 0, 5, 3);
    return;
  }
  t.tube(m.bark, [at.clone().setY(at.y - 0.02), at.clone().add(v3((hash01(seed) - 0.5) * h * 0.1, h * 0.9, 0))], (k) => 0.006 + h * 0.014 * (1 - k * 0.7), v3(1, 0, 0.2), bark(seed), { sides: 4 });
  if (kind === 0) {
    const tiers = h > 0.3 ? 5 : 3;
    for (let j = 0; j < tiers; j++) for (let i = 0; i < 7; i++) {
      const k = j / tiers, a = (i / 7) * TAU + j * 0.9 + seed, l = h * 0.4 * (1 - k * 0.72), d = pol(a, 1, -0.12 + k * 0.5).normalize();
      t.blade(m.plant, at.clone().setY(at.y + h * (0.2 + k * 0.62)), d, l, l * 0.36, v3(0, 1, 0), shade(tones[(i + j) % 4], seed + i, 0.12), 0.7, 1.2);
    }
    for (let i = 0; i < 4; i++) t.blade(m.plant, at.clone().setY(at.y + h * 0.78), pol(i * 1.57, 0.3, 1).normalize(), h * 0.26, h * 0.06, pol(i * 1.57, 1, 0.2), shade(tones[2], i, 0.1), 0.85, 1.25);
    return;
  }
  const n = Math.round(8 + h * 26);
  for (let i = 0; i < n; i++) {
    const s = seed + i * 3, a = i * 2.4 + seed, k = 0.35 + 0.65 * (i / n), out = h * 0.2 * Math.sin(k * 2.6), p = at.clone().add(pol(a, out, h * k)), l = 0.07 + h * 0.16;
    leaf(t, p, pol(a, 1, 0.35 + hash01(s) * 0.5).normalize(), l * (0.8 + hash01(s + 1) * 0.5), l * (kind === 1 ? 0.5 : 0.72), pol(a, 0.35, 1).normalize(), shade(tones[Math.floor(hash01(s + 2) * 4)], s, 0.14));
  }
}

/** Geflochtenes Anzuchtbeet, Reihen entlang X. */
function seedBed(t: UrzeitBuilder, x: Ctx, at: V, ry: number, w: number, d: number, seed: number, plant: (t: UrzeitBuilder, p: V, row: number, k: number, s: number) => void, rows: number, cols: number, cover = 0) {
  const { b, m, hi } = t;
  b.within(frame(at, ry), () => {
    const c = [v3(-w / 2, 0, -d / 2), v3(-w / 2, 0, d / 2), v3(w / 2, 0, d / 2), v3(w / 2, 0, -d / 2)];
    for (let i = 0; i < 4; i++) {
      const p = c[i], q = c[(i + 1) % 4], l = p.distanceTo(q), n = v3(-(q.z - p.z) / l, 0, (q.x - p.x) / l);
      if (hi) wattle(x, (s, y, off) => p.clone().lerp(q, s / l).addScaledVector(n, off).setY(y), 0, l, 0.01, 0.3, 0.33, 0.023, seed + i * 7, 2.1);
      else hurdle(x, (k) => p.clone().lerp(q, k), l, 0.3, seed + i * 7);
    }
    b.grid(m.parts.mound, range(-w / 2, w / 2, hi ? 16 : 2), range(d / 2, -d / 2, hi ? 7 : 1), (px, z) => ({ p: v3(px, 0.24 + (hi ? 0.05 * soft(px * 5 + 20, z * 5 + 20, seed) : 0.02), z), uv: [px, z], c: shade(0xa27a50, Math.floor(px * 4) + 9, 0.1) }));
    if (cover) litter(t, x, Math.round(w * cover), (i) => v3((hash01(seed + i * 3) - 0.5) * w * 0.86, 0.25, (hash01(seed + i * 3 + 1) - 0.5) * d * 0.7), seed, 0.26);
    const n = hi ? cols : Math.ceil(cols / 2);
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) plant(t, v3(lerp(-w * 0.45, w * 0.45, (i + 0.5) / n), 0.27, lerp(-d * 0.32, d * 0.32, rows > 1 ? r / (rows - 1) : 0.5)), r, i / n, seed + r * 90 + i * 5);
  });
}
/** Setzling an lokaler Stelle (die Fernfassung baut um den Ursprung). */
export const put = (t: UrzeitBuilder, p: V, h: number, kind: 0 | 1 | 2, s: number) => { if (t.hi || kind) sapling(t, p, h, kind, s); else t.b.within(frame(p), () => sapling(t, v3(0, 0, 0), h, kind, s)); };

function buildNursery(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  seedBed(t, x, v3(-3.35, 0, 5.55), 0.1, 2.9, 0.95, 71000, (q, p, r, _k, s) => put(q, p, 0.12 + hash01(s) * 0.05, 1, s + r), 3, 13, 26);
  seedBed(t, x, v3(-4.2, 0, 3.75), 0.05, 4.1, 0.95, 71300, (q, p, r, _k, s) => put(q, p, 0.2 + hash01(s) * 0.07, 0, s + r), 3, 15);
  seedBed(t, x, v3(-4.45, 0, 1.9), 0, 4.7, 1.0, 71600, (q, p, r, k, s) => put(q, p, 0.32 + hash01(s) * 0.12, r ? (k > 0.5 ? 2 : 1) : 0, s), 2, 12);
  // Kleine Schilder: bemalte Scheiben zeigen, was im Beet wächst
  for (const [i, [px, z]] of ([[-1.75, 5.75], [-2.0, 3.95], [-1.95, 2.05]] as const).entries()) {
    log(x, v3(px, -0.03, z), v3(px, 0.62, z), 0.03, 0.026, POLE, 71900 + i, 0.01);
    t.log(v3(px, 0.62, z + 0.02), v3(px, 0.62, z + 0.075), 0.15, 0.15, { mat: m.bark, tint: bark(71910 + i), seed: 71910 + i, seg: 14, rings: 1 });
    if (hi) for (const d of i === 1 ? [-0.05, 0.01] : [0]) for (const s of [-1, 1]) t.blade(m.stone, v3(px, 0.68 + d, z + 0.085), v3(s * 0.8, i === 1 ? -0.7 : 0.25, 0).normalize(), 0.1, i === 1 ? 0.045 : 0.09, v3(0, 0, 1), new THREE.Color(PINE), 1, 1);
  }
  // Reihen der Jungbäume, von vorn nach hinten älter
  const inside = (px: number, z: number) => Math.min(fence(Math.atan2(px, z)) - 0.4 - Math.hypot(px, z), path(px, z) - 0.25, z + 0.95, 6.1 - z);
  furrows(t, [1.2, -1.0, 8.1, 6.2], inside, 1.44, 0.2, 572, 0xb58c5e);
  for (const [j, z] of ridges(-1.0, 6.2, 1.44).entries()) {
    const age = 1 - j / 4, x0 = [1.9, 1.85, 1.6, 1.55, 1.75][j], n = [5, 6, 7, 7, 6][j], x1 = Math.min(7.5, Math.sqrt(Math.max(0, 7.35 * 7.35 - z * z)));
    for (let i = 0; i < n; i++) {
      const s = 72000 + j * 100 + i * 7, px = lerp(x0, x1, n > 1 ? i / (n - 1) : 0), kind = ((i + j) % 3) as 0 | 1 | 2, h = lerp(0.55, 2.15, age * age) * (0.88 + hash01(s) * 0.24), p = v3(px, 0.2, z + (hash01(s + 1) - 0.5) * 0.12);
      if (h < 0.95) put(t, p, h, kind, s);
      else if (kind === 0) fir(t, p, h * 1.08, h * 0.36, s);
      else youngTree(t, p, h, s, kind === 1 ? LEAF : HAZEL_LEAF);
      // Stützpfahl mit Bast
      if (h > 0.9 && hi) { log(x, p.clone().add(v3(0.16, -0.1, 0.05)), p.clone().add(v3(0.12, h * 0.62, 0.04)), 0.022, 0.02, POLE, s + 3, 0.01, 'both'); t.coil(p.clone().add(v3(0.06, h * 0.5, 0.02)), v3(0, 1, 0), 0.075, 2, 0.01, s); }
      // Gießrand
      if (hi) b.grid(m.parts.mound, range(0, TAU, 12), [0, 1, 2], (a, k) => ({ p: pol(a, [0.34, 0.24, 0.13][k], [-0.06, 0.05, -0.01][k]).add(p), uv: [a * 0.3, k * 0.1], c: new THREE.Color(k === 2 ? 0x8f6c48 : 0xc09a68) }), { closed: true });
    }
  }
  // Ausgewachsen: der Waldrand
  for (const [i, [a, r, h, w]] of ([[1.72, 7.35, 3.4, 1.05], [2.02, 7.5, 3.9, 1.1], [3.02, 7.35, 4.6, 1.3], [3.36, 7.5, 3.8, 1.15], [4.55, 7.55, 3.6, 1.05]] as const).entries()) fir(t, pol(a, r, 0), h, w, 73000 + i * 90);
  leafTree(t, pol(4.95, 7.35, 0), 3.7, 1.15, 73600, { leaves: 900, farLeaves: 90, tones: HAZEL_LEAF });
}

/** Junger Laubbaum mit dünnem Stamm. */
export function youngTree(t: UrzeitBuilder, at: V, h: number, seed: number, tones: number[]) {
  t.b.within(frame(at, seed), () => {
    t.log(v3(0, -0.05, 0), v3(0.02, h * 0.8, 0), 0.02 + h * 0.012, 0.014, { tint: bark(seed), seed, seg: 7, rings: 4, bend: 0.03 });
    const r = h * 0.21, lobes = [{ p: v3(0, h * 0.8, 0), r }, ...[0, 1, 2].map((i) => ({ p: pol(i * 2.1, h * 0.13, h * (0.56 + i * 0.05)), r: r * 0.88 }))];
    foliage(t, lobes, Math.round(190 * h), 0.17, tones, seed);
  });
}

// ── Haus mit Pflanzdach ─────────────────────────────

/** Gemalte Tanne auf der Lehmwand. */
function daubFir(x: Ctx, at: WallSurface, s: number, y: number, h: number, color: number) {
  daubLine(x, at, [[s, y], [s + 0.01, y + h]], h * 0.06, color, s);
  for (let i = 0; i < 4; i++) { const w = h * (0.36 - i * 0.075), yy = y + h * (0.2 + i * 0.2); daubLine(x, at, [[s - w, yy - h * 0.1], [s, yy + h * 0.1], [s + w, yy - h * 0.1]], h * 0.08, color, s + i); }
}

function buildHouse(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, wall = roundWall(HOUSE, HR), L = TAU * HR, S = TAU * EAVE, dir = 0.62, door = { s: dir * HR, y: 0.05, w: 1.0, h: 1.62, door: true }, win = (a: number) => ({ s: a * HR, y: 0.95, w: 0.46, h: 0.44 });
  const holes = [door, win(-0.35), win(-1.5), win(2.3)], off = (s: number) => holes.some((q) => Math.abs(s - q.s) < q.w / 2 + 0.16);
  daubWall(x, wall, { s0: -L / 2, s1: L / 2, top: WALL_H, seed: 74000, closed: true, holes, posts: 1.5, cell: 0.28, dado: [0.34, PINE], bare: hi ? [{ s: -0.9 * HR, y: 0.8, rs: 0.32, ry: 0.32 }] : [] });
  doorFrame(x, wall, door, 74010, 0.095);
  for (let i = 0; i < 13; i++) { const s = -L / 2 + ((i + 0.5) / 13) * L; if (!off(s - 0.2) && !off(s + 0.2) && Math.abs(s + 0.9 * HR) > 0.6) daubFir(x, wall, s, 0.5, i % 2 ? 0.95 : 0.72, i % 2 ? PINE : OCHRE); }
  daubStripe(x, wall, -L / 2, L / 2, 1.6, 0.05, OCHRE, off);
  daubDots(x, wall, -L / 2, L / 2, 1.72, 0.03, 0.2, PINE, off);
  const roof = (s: number, k: number): V => { const a = (s / S) * TAU, r = lerp(EAVE, 0.09, k); return pol(a, r, lerp(1.86, 4.75, k) - 0.14 * Math.sin(Math.min(1, Math.max(0, k)) * Math.PI)).add(HOUSE); };
  thatch(x, roof, { S, closed: true, courses: 6, run: 3.9, thick: 0.2, seed: 74020, density: 0.4, cell: 0.26, weight: (k) => 1 - k * 0.82 });
  // First: Strohknoten, in dem ein Bäumchen wächst
  b.within(frame(HOUSE.clone().setY(4.6)), () => {
    b.lathe(m.straw, [[0.34, 0], [0.26, 0.2], [0.13, 0.34], [0.2, 0.52], [0.001, 0.58]], hi ? 14 : 18, (a) => pick(STRAW, Math.floor(a * 3)));
    t.coil(v3(0, 0.33, 0), v3(0, 1, 0), 0.14, 5, 0.02, 3);
    fir(t, v3(0, 0.5, 0), 0.95, 0.34, 74030);
  });
  // Moos und Hauswurz auf dem Dach
  if (hi) for (let i = 0; i < 46; i++) { const s = hash01(i + 7404) * S, k = 0.06 + hash01(i + 7405) * 0.55, a = (s / S) * TAU, p = roof(s, k).add(pol(a, 0.17, 0.2)); for (let e = 0; e < 3; e++) leaf(t, p, pol(a + e * 2 - 2, 0.8, 0.9).normalize(), 0.16, 0.075, pol(a, 0.7, 0.8).normalize(), shade(0x9bb452, i + e, 0.16)); }
  // Pflanztisch mit eigenem Dach, rechts neben der Tür
  b.within(frame(v3(-0.85, 0, -3.65), 0.12), () => {
    for (const s of [-1, 1]) { log(x, v3(s * 1.05, -0.05, 0.75), v3(s * 1.05, 2.12, 0.75), 0.075, 0.066, POLE, 74100 + s, 0.012); log(x, v3(s * 1.05, -0.05, -0.65), v3(s * 1.05, 1.62, -0.65), 0.075, 0.066, POLE, 74103 + s, 0.012); lashing(x, v3(s * 1.05, 2.06, 0.75), v3(1, 0, 0), 0.1, 74106 + s, 5); }
    log(x, v3(-1.3, 2.14, 0.75), v3(1.3, 2.16, 0.75), 0.066, 0.06, POLE, 74110, 0.012, 'both'); log(x, v3(-1.3, 1.64, -0.65), v3(1.3, 1.62, -0.65), 0.062, 0.058, POLE, 74111, 0.012, 'both');
    strawRoof(t, planeRoof(v3(1.35, 1.5, -1.0), v3(-1.35, 1.5, -1.0), v3(1.35, 2.35, 1.15), v3(-1.35, 2.35, 1.15)), { length: () => 2.7, courses: 4, cols: 11, thick: 0.14, seed: 74120, density: 0.55 });
    // Tisch mit Töpfen, Werkzeug und Eicheln
    for (const s of [-1, 1]) for (const z of [-0.3, 0.35]) log(x, v3(s * 0.82, -0.03, z), v3(s * 0.82, 0.76, z), 0.05, 0.046, POLE, 74130 + s + z * 4, 0.01);
    for (let i = 0; i < 4; i++) b.block(m.wood, 0, 0.8, -0.33 + i * 0.235, 1.95, 0.06, 0.225, shade(SPLIT, i + 3, 0.12), 'x', 0.12);
    for (let i = 0; i < 5; i++) { const px = -0.8 + i * 0.36, z = i % 2 ? 0.18 : -0.12; pot(x, 'beaker', i % 2 ? 'plain' : 'raw', v3(px, 0.83, z), 0.26, 74140 + i); put(t, v3(px, 1.06, z), 0.3 + hash01(i) * 0.12, (i % 3) as 0 | 1 | 2, 74150 + i * 9); }
    b.within(frame(v3(0.72, 0.83, 0.18)), () => { basket(t, 0.2, 0.16, 74160, false, 0xb8793f, false); for (let i = 0; i < (hi ? 18 : 3); i++) morsel(t, 'nut', pol(i * 2.4, Math.sqrt(i / 18) * 0.15, 0.14 + (i < 5 ? 0.04 : 0)), 74161 + i); });
    for (let i = 0; i < 6; i++) pot(x, 'beaker', (['raw', 'plain', 'red'] as const)[i % 3], v3(-0.72 + i * 0.29, 0.01, 0.02 + (i % 2) * 0.18), 0.25, 74170 + i, { lying: i === 4 });
  });
  // Grabstöcke und Geweihhacke lehnen an der Wand
  for (const [i, a] of [1.3, 1.45, 1.6].entries()) { const foot = pol(a, HR + 0.6, 0).add(HOUSE), top = pol(a + 0.04, HR + 0.12, 1.55).add(HOUSE); log(x, foot, top, 0.03, 0.034, POLE, 74200 + i, 0.012, 'both'); if (i === 1) for (const s of [-1, 1]) t.tube(m.stone, range(0, 1, hi ? 7 : 2).map((k) => top.clone().add(v3(s * k * 0.26, 0.02 - k * k * 0.14, 0.04))), (k) => 0.036 * (1 - k * 0.85), v3(0, 0, 1), new THREE.Color(0xe6d2a8), { sides: 6 }); }
}

// ── Alte Eiche mit Ausguck ──────────────────────────

function buildOak(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, H = hi ? 8.3 : 8.1, r = 1.55, N = 7;
  leafTree(t, OAK, H, 2.95, 75000, { leaves: 4600, farLeaves: 420, tones: LEAF });
  b.within(frame(OAK, 0.35), () => {
    for (let i = 0; i < 9; i++) t.log(pol(i * 0.7, 0.3, 0.45), pol(i * 0.7 + 0.15, 1.05 + hash01(i) * 0.35, -0.04), 0.2, 0.06, { tint: bark(75010 + i), seed: 75010 + i, seg: 8, rings: 4 });
    // Streben und Boden
    for (let i = 0; i < N; i++) { const a = (i / N) * TAU; log(x, pol(a, 0.3, DECK - 1.25), pol(a, r * 0.86, DECK - 0.06), 0.065, 0.055, POLE, 75030 + i, 0.01); const q = pol(a, r, DECK), w = pol(((i + 1) / N) * TAU, r, DECK); log(x, q, w, 0.06, 0.055, POLE, 75040 + i, 0.01, 'both'); }
    const cut = r * Math.cos(Math.PI / N), P = hi ? 17 : 5;
    for (let i = 0; i < P; i++) { const px = lerp(-cut, cut, (i + 0.5) / P), l = Math.sqrt(Math.max(0.15, r * r * 0.93 - px * px)), wide = (2 * cut) / P - 0.012; for (const s of Math.abs(px) < 0.36 ? [-1, 1] : [0]) b.beam(m.wood, v3(px, DECK + 0.07, s ? s * 0.34 : -l), v3(px, DECK + 0.07, s ? s * l : l), wide, 0.06, shade(SPLIT, i + s, 0.13)); }
    // Geländer, vorn offen für die Leiter
    for (let i = 0; i < N; i++) { const a = (i / N) * TAU + 0.0, p = pol(a, r * 0.97, DECK); log(x, p, p.clone().setY(DECK + 0.92), 0.045, 0.04, POLE, 75060 + i, 0.012); if (i === 0) continue; const e = pol(((i + 1) / N) * TAU, r * 0.97, DECK); for (const y of [0.42, 0.86]) log(x, p.clone().setY(DECK + y), e.clone().setY(DECK + y), 0.032, 0.03, POLE, 75070 + i * 3 + y, 0.015); lashing(x, p.clone().setY(DECK + 0.86), v3(0, 1, 0), 0.062, 75090 + i, 3); }
    // Leiter
    const mid = pol(Math.PI / N, 1, 0), side = v3(mid.z, 0, -mid.x), foot = mid.clone().multiplyScalar(2.45).setY(-0.03), top = mid.clone().multiplyScalar(cut + 0.04).setY(DECK + 0.75);
    for (const s of [-1, 1]) log(x, foot.clone().addScaledVector(side, s * 0.3), top.clone().addScaledVector(side, s * 0.24), 0.045, 0.036, POLE, 75100 + s, 0.012, 'both');
    for (let i = 0; i < 9; i++) { const c = foot.clone().lerp(top, (i + 0.8) / 10.6); log(x, c.clone().addScaledVector(side, -0.37), c.clone().addScaledVector(side, 0.37), 0.028, 0.026, POLE, 75110 + i, 0.01, 'both'); if (hi) for (const s of [-1, 1]) lashing(x, c.clone().addScaledVector(side, s * 0.27), side, 0.045, 75120 + i + s, 2); }
    // Signalhorn und Korb am Ausguck
    t.tube(m.stone, range(0, 1, hi ? 10 : 3).map((k) => v3(-1.35 + 0.34 * Math.sin(k * 2.2), DECK + 0.6 - 0.42 * k, 0.72 + 0.08 * k)), (k) => 0.02 + k * 0.055, v3(0, 0, 1), new THREE.Color(0xd9bd8e), { sides: 8 });
    b.within(frame(v3(0.95, DECK + 0.1, -0.35)), () => basket(t, 0.2, 0.26, 75140, false, 0xb8793f, false));
  });
  // Eicheln und Pilze unter dem Baum
  for (let i = 0; i < (hi ? 26 : 0); i++) morsel(t, 'nut', pol(hash01(i + 75) * TAU, 1.2 + hash01(i + 76) * 1.5, 0.05).add(OAK), 75150 + i);
  mushrooms(t, OAK.clone().add(v3(1.9, 0, 0.5)), 0.45, 6, 0, 75200);
  b.within(frame(OAK.clone().add(v3(-1.75, 0, 1.15)), 1), () => { basket(t, 0.33, 0.38, 75210, false, 0xb8793f, false); for (let i = 0; i < (hi ? 30 : 5); i++) morsel(t, 'nut', pol(i * 2.4, Math.sqrt(i / 30) * 0.26, 0.36 + (i < 8 ? 0.06 : 0)), 75211 + i); });
}

function buildYard(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  // Wasser: langer Trog, Joch, Krüge
  b.within(frame(v3(-0.35, 0, -0.35), 0.12), () => trough(t, 2.1, 0.3, 76000, WATER));
  waterYoke(t, x, v3(-0.45, 0.01, 0.75), 0.15, 76010);
  pot(x, 'amphora', 'band', v3(-1.7, 0.01, -0.6), 0.85, 76020, { handles: 2 });
  // Schlitten voller Setzlinge steht am Weg bereit
  const S = frame(v3(0.55, 0, 5.3), -0.12);
  sled(t, S);
  b.within(S, () => { for (let i = 0; i < 6; i++) { const px = i % 2 ? 0.2 : -0.2, z = -0.45 + Math.floor(i / 2) * 0.42; b.within(frame(v3(px, 0.36, z)), () => basket(t, 0.17, 0.2, 76040 + i, false, 0x8a6440, false)); put(t, v3(px, 0.54, z), 0.5 + hash01(i) * 0.16, (i % 3) as 0 | 1 | 2, 76050 + i * 9); } });
  // Laubkompost hinter dem Haus
  b.within(frame(v3(0.35, 0, -6.35), 0.1), () => {
    const c = [v3(0.85, 0, 0.7), v3(0.85, 0, -0.7), v3(-0.85, 0, -0.7), v3(-0.85, 0, 0.7)];
    for (let i = 0; i < 3; i++) hurdle(x, (k) => c[i].clone().lerp(c[i + 1], k), c[i].distanceTo(c[i + 1]), 0.75, 76100 + i * 9);
    b.grid(m.parts.mound, range(0, TAU, hi ? 20 : 7), [0, 0.45, 0.8, 1], (a, k) => ({ p: v3(Math.sin(a) * 0.82 * (1 - k * k), 0.62 * Math.sin(k * 1.57), Math.cos(a) * 0.72 * (1 - k * k)), uv: [a * 0.6, k], c: new THREE.Color(0x9a7048) }), { closed: true });
    if (hi) for (let i = 0; i < 170; i++) { const a = hash01(i * 3) * TAU, k = hash01(i * 3 + 1); leaf(t, v3(Math.sin(a) * 0.82 * (1 - k * k), 0.62 * Math.sin(k * 1.57) + 0.02, Math.cos(a) * 0.72 * (1 - k * k)), pol(a + hash01(i) * 4, 1, 0.1).normalize(), 0.15, 0.09, pol(a, 0.4, 1).normalize(), shade([0xc88a3c, 0xa8693a, 0xd9a84a, 0x8a9a48][i % 4], i, 0.15)); }
  });
  stump(t, v3(1.55, 0, -1.9), 0.36, 0.42, 76200);
  pouch(t, v3(1.5, 0.42, -1.9), 0.3, 76210, 0xe2b57c);
  for (const [i, [a, r, s]] of ([[2.55, 7.6, 0.55], [2.75, 7.9, 0.4], [4.2, 7.8, 0.5], [3.7, 7.9, 0.42], [1.5, 7.9, 0.4]] as const).entries()) boulder(t, pol(a, r, s * 0.3), s, s * 0.75, s * 0.85, 76300 + i, { moss: 1 });
  for (let i = 0; i < 15; i++) { const a = lerp(2.2, 5.1, hash01(i * 3 + 76)), p = pol(a, 7.0 + hash01(i * 3 + 77) * 1.1, 0); if (p.distanceTo(OAK) > 1.6 && p.distanceTo(HOUSE) > 3.1) fern(t, p, 0.5, 76400 + i * 5); }
  // Wildzaun, vorn offen
  const a0 = 0.24, a1 = TAU - 0.2;
  hurdle(x, (k) => { const a = lerp(a0, a1, k); return pol(a, fence(a), 0); }, (a1 - a0) * 8.2, 0.92, 77000);
  for (const a of [a0, a1]) { const p = pol(a, fence(a), 0); log(x, p.clone().setY(-0.05), p.clone().setY(1.75), 0.11, 0.09, POLE, 77100 + a, 0.012); if (hi) t.coil(p.clone().setY(1.4), v3(0, 1, 0), 0.1, 5, 0.018, a); b.within(frame(p.clone().setY(1.72)), () => pot(x, 'kumpf', 'red', v3(0, 0, 0), 0.3, 77110 + a)); put(t, p.clone().setY(1.98), 0.5, 0, 77120 + Math.round(a)); }
  log(x, FLAG.clone().setY(-0.05), FLAG.clone().setY(3.2), 0.075, 0.055, POLE, 77200, 0.01);
  TORCHES.forEach((p, i) => torch(t, p, 77210 + i * 5));
}

/** Eine Fassung der Försterei; Banner und Flammen sind eigene, bewegte Gruppen. */
export function forsthausModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far), x = jung(t);
  t.stones = [8, 5];
  yard(t, R, rim, (px, z, c) => {
    forestFloor(px, z, c, 0.85 * smoothstep(-z + Math.abs(px) * 0.25, 1.5, 5) * smoothstep(Math.hypot(px - HOUSE.x - 0.8, z - HOUSE.z - 1.6), 2.6, 4));
    c.lerp(new THREE.Color(0xe2c794), 0.5 * smoothstep(-path(px, z), -0.1, 0.6) * smoothstep(z, -2, 0));
  }, 0.75);
  buildNursery(t, x);
  buildHouse(t, x);
  buildOak(t, x);
  buildYard(t, x);
  dressYard(t, R, rim, 90, 120, (px, z) => { const r = Math.hypot(px, z); return (r > fence(Math.atan2(px, z)) + 0.1 && path(px, z) > 0) || (z < -5 && r < 8.2 && Math.hypot(px - HOUSE.x, z - HOUSE.z) > 3) || (path(px, z) < -0.2 && z > 1.4); });
  const g = t.b.build([m.soil, m.ember, x.m.ember]), q = new UrzeitBuilder(m, !far, far);
  banner(q, 0.85, 1.2, { ground: 0xf4e8cc, motif: 'tree', ink: PINE, trim: PINE }, 77300);
  const o = q.b.build();
  o.name = 'banner';
  o.position.copy(FLAG).add(v3(0, 2.95, 0.12));
  g.add(o);
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

/** Försterei fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. */
export function buildForsthaus(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'forsthaus-1', (far) => forsthausModel(kit, far), 60);
  live(model);
  g.add(model);
  anims.push((t) => {
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    TORCHES.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  addSoftSmoke(g, daylight, anims, HOUSE.clone().add(v3(0.35, 4.3, 0.2)), { opacity: 0.14, size: 0.65 });
  torchGlow(g, kit, daylight, TORCHES);
  return g;
}
