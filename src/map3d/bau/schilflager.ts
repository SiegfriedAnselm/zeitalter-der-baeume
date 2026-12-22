// Schilflager (Epoche 1, s_reedstore): steiles Schilfdach auf Stelzen, voll bis unter den First voller gebundener Garben.
// Daneben trocknen weitere Garben; alle Garben werden mit dem Füllstand mehr oder weniger. Davor ein Webrahmen mit halb fertiger Matte. Zeichen: eine Garbe mit Rohrkolben.
// Alles in Metern (Fußabdruck 3,24 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { FillStage } from '../../data/map';
import type { Anim } from '../models';
import { hash01, type BauKit } from './kit';
import { buildStore, forkPost, planeRoof, pole, rafters, REED, ridge, ropeCoil, sheaf, stocked, storeModel, type StoreSpec } from './lager';
import { frame, pol, range, shade, v3, type V } from './teile';
import { basket, OCHRE, peeled, ROPE, thatch, type UrzeitBuilder } from './urzeit';

const { lerp } = THREE.MathUtils;

const TOP = 4.0, EAVE = v3(2.2, 0.98, 0), FLOOR = 0.62, Z0 = -2.75, Z1 = 0.75;
const GREEN = new THREE.Color(0xf4f4c6);
const LEFT = planeRoof(v3(-EAVE.x, EAVE.y, Z0), v3(-EAVE.x, EAVE.y, Z1), v3(0, TOP, Z0 + 0.1), v3(0, TOP, Z1 + 0.25));
const RIGHT = planeRoof(v3(EAVE.x, EAVE.y, Z1), v3(EAVE.x, EAVE.y, Z0), v3(0, TOP, Z1 + 0.25), v3(0, TOP, Z0 + 0.1));

function buildHouse(t: UrzeitBuilder) {
  const { m, hi } = t;
  // Stelzen mit Steinplatte als Mäuseschutz, Boden aus Stangen
  for (const z of [-2.3, -0.95, 0.4]) for (const x of [-1.6, 0, 1.6]) {
    forkPost(t, v3(x, 0, z), FLOOR - 0.12, 0.1, v3(0, 0, 1), 12000 + z * 10 + x, true);
  }
  for (const x of [-1.6, 0, 1.6]) pole(t, v3(x, FLOOR - 0.1, -2.6), v3(x, FLOOR - 0.1, 0.72), 0.075, 12030 + x, { ties: [0.09, 0.9] });
  const n = hi ? 27 : 7;
  for (let i = 0; i < n; i++) { const z = lerp(-2.55, 0.68, i / (n - 1)), s = 12050 + i; t.log(v3(-1.98 - hash01(s) * 0.06, FLOOR, z), v3(1.98 + hash01(s + 1) * 0.06, FLOOR, z), hi ? 0.058 : 0.2, hi ? 0.053 : 0.19, { mat: i % 3 ? m.wood : m.bark, tint: peeled(s), seed: s, seg: 8, rings: 5, bend: 0.01 }); }
  // Giebel aus gekreuzten Stangen, oben ragen sie über den First
  for (const z of [Z0 + 0.22, Z1 - 0.05]) for (const s of [-1, 1]) {
    const foot = v3(s * 1.98, FLOOR - 0.1, z + s * 0.045), top = v3(-s * 0.3, TOP + 0.42, z + s * 0.045 + (z > 0 ? 0.12 : 0));
    pole(t, foot, top, 0.075, 12090 + s + z, { ties: [0.03, 0.88] });
  }
  for (const s of [-1, 1]) pole(t, v3(s * 1.55, 1.5, Z0 + 0.1), v3(s * 1.55, 1.5, Z1 + 0.05), 0.05, 12110 + s);
  rafters(t, LEFT, 5, 0.26, 12120);
  rafters(t, RIGHT, 5, 0.26, 12130);
  thatch(t, LEFT, { length: () => 3.5, courses: 12, cols: 18, thick: 0.2, seed: 21, tint: GREEN });
  thatch(t, RIGHT, { length: () => 3.5, courses: 12, cols: 18, thick: 0.2, seed: 9021, tint: GREEN });
  ridge(t, v3(0, TOP + 0.07, Z0 - 0.02), v3(0, TOP + 0.07, Z1 + 0.34), 0.16, 4, v3(1, 0, 0), 12150, GREEN);
  // Haltestangen auf dem Dach
  for (const [i, k] of [0.2, 0.52].entries()) for (const r of [LEFT, RIGHT]) pole(t, r(-0.01, k, 0.12), r(1.01, k, 0.12), 0.034, 12170 + i, { ties: [0.1, 0.5, 0.9] });
}

/** Drei bis vier Garben, oben aneinander gelehnt. */
function stook(t: UrzeitBuilder, at: V, n: number, h: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed, p = pol(a, 0.29, 0.01).add(at);
    t.b.within(frame(p, a, -0.17), () => sheaf(t, h * (0.95 + hash01(seed + i) * 0.1), 0.2, seed * 10 + i * 17, { plume: true, heads: 5, blades: 70 }));
  }
  t.coil(at.clone().setY(h * 0.62), v3(0, 1, 0), 0.31, 3, 0.02, seed);
}

/** Die Ware: Garben im Haus (Schnittflächen nach vorn, von unten nach oben) und die trocknenden Garben im Hof. */
function buildSheaves(t: UrzeitBuilder, fill: number) {
  const { b, hi } = t, spots: V[] = [];
  const r = hi ? 0.215 : 0.235, step = r * 1.78;
  for (let j = 0; ; j++) {
    const y = FLOOR + 0.06 + r + j * step, half = (EAVE.x * (TOP - y)) / (TOP - EAVE.y) - 0.42 - r * 1.05;
    if (half < -0.08) break;
    const c = Math.max(1, Math.floor((Math.max(0, half) * 2) / (r * 1.98)) + 1);
    for (let i = 0; i < c; i++) spots.push(v3(c === 1 ? 0 : lerp(-half, half, i / (c - 1)), y, 0.42));
  }
  spots.slice(0, stocked(spots.length, fill)).forEach((p, k) => {
    const s = 12200 + k * 13;
    b.within(frame(p.add(v3(0, 0, hash01(s) * 0.14)), (hash01(s + 1) - 0.5) * 0.05, -Math.PI / 2), () => sheaf(t, 2.75, r * (0.98 + hash01(s + 2) * 0.08), s, { cut: true, plume: true, blades: 26, ties: [0.09, 0.42] }));
  });
  const stooks: Array<[V, number, number, number]> = [[v3(-2.05, 0, 1.75), 4, 1.75, 5], [v3(2.58, 0, -0.1), 3, 1.6, 9], [v3(-2.56, 0, -0.75), 3, 1.65, 7]];
  for (const q of stooks.slice(0, stocked(3, fill))) stook(t, ...q);
  if (!fill) return;
  // Frische Garbe quer, Rohrkolben im Korb
  b.within(frame(v3(-0.95, 0.2, 1.72), 0.35, 0, -Math.PI / 2), () => sheaf(t, 1.7, 0.2, 12700, { plume: true, cut: true, heads: 4 }));
  b.within(frame(v3(0.72, 0.06, 2.05), 0, 0.12), () => sheaf(t, 0.75, 0.13, 12730, { heads: 9, blades: 30, ties: [0.7] }));
}

/** Webrahmen: senkrechte Schnüre, unten schon eine dichte Matte mit rotem Streifen. */
function buildLoom(t: UrzeitBuilder) {
  const { b, m, hi } = t, W = 0.62, H = 1.35;
  b.within(frame(v3(1.75, 0, 1.6), -0.35, -0.16), () => {
    for (const s of [-1, 1]) pole(t, v3(s * W, -0.05, 0), v3(s * W, H + 0.2, 0), 0.042, 12600 + s, { ties: [0.12, 0.88] });
    for (const y of [0.16, H]) pole(t, v3(-W - 0.14, y, 0.05), v3(W + 0.14, y, 0.05), 0.036, 12610 + y * 9);
    const cols = hi ? 44 : 2, rows = hi ? 34 : 1, top = 0.82;
    for (const flip of [false, true]) b.grid(m.straw, range(-W + 0.05, W - 0.05, cols), range(0.2, top, rows), (x, y) => {
      const i = Math.round(((x + W - 0.05) / (2 * W - 0.1)) * cols), j = Math.round(((y - 0.2) / (top - 0.2)) * rows), over = Math.floor(i / 2 + j) % 2, red = y > 0.5 && y < 0.6;
      return { p: v3(x, y + (hi && y > top - 0.001 ? 0.03 * Math.sin(x * 30) : 0), 0.085 + (hi ? over * 0.012 : 0)), uv: [y * 2, x * 2], c: shade(red ? OCHRE : REED[j % 3], j * 3 + (hi ? over : 0), 0.1), s: hi ? 0.78 + over * 0.26 : 1 };
    }, { flip });
    for (let i = 0; i < (hi ? 16 : 0); i++) { const x = lerp(-W + 0.07, W - 0.07, i / 15); t.tube(m.rope, [v3(x, top - 0.02, 0.09), v3(x, H + 0.02, 0.09)], 0.006, v3(1, 0, 0), shade(ROPE, i), { sides: 3 }); }
    for (const s of [-1, 1]) t.log(v3(s * W, 0.95, -0.02), v3(s * (W + 0.05), 0.0, -0.62), 0.032, 0.03, { mat: m.wood, tint: peeled(12630 + s), seed: 12630 + s, seg: 8 });
  });
}

function buildYardWork(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  buildLoom(t);
  ropeCoil(t, v3(0.62, 0.01, 1.35), 0.22, 4, 12710);
  b.within(frame(v3(0.72, 0, 2.05)), () => basket(t, 0.24, 0.34, 12720, false));
  // Leiter zum Boden des Lagers
  for (const s of [-1, 1]) t.log(v3(0.05 + s * 0.24, -0.03, 1.3), v3(0.05 + s * 0.2, 0.98, 0.72), 0.036, 0.032, { mat: m.wood, tint: peeled(12740 + s), seed: 12740 + s, seg: 8 });
  for (let i = 0; i < (hi ? 4 : 2); i++) { const k = (i + 0.7) / (hi ? 4.6 : 2.4); pole(t, v3(-0.26, k * 0.96, lerp(1.3, 0.74, k)), v3(0.36, k * 0.96, lerp(1.3, 0.74, k)), 0.027, 12750 + i, { ties: [0.12, 0.88] }); }
}

export const SCHILFLAGER: StoreSpec = {
  key: 'schilflager', R: 3.24, sign: v3(-2.7, 0, 0.6), signH: 3.9, torches: [v3(2.62, 0, 1.15)],
  style: { ground: 0xf6ead0, motif: 'reeds', ink: 0x6f7f3a, trim: OCHRE },
  free: (x, z) => !(Math.abs(x) < 2.2 && z < 2.3 && z > -2.8),
  parts: (t) => { for (const f of [buildHouse, buildYardWork]) f(t); },
  stock: buildSheaves,
  emblem: (t) => t.b.within(frame(v3(0, -0.12, 0), 0.4), () => sheaf(t, 0.95, 0.17, 12800, { plume: true, heads: 7 })),
};
export const schilflagerModel = (kit: BauKit, far = false, fill?: FillStage) => storeModel(kit, far, SCHILFLAGER, fill);
export const buildSchilflager = (kit: BauKit, daylight: DaylightState, anims: Anim[], _tier?: number, _age?: number, fill?: FillStage) => buildStore(kit, daylight, anims, SCHILFLAGER, fill);
