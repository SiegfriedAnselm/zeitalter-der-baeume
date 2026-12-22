// Werkzeuglager (Epoche 1, s_toolstore): offener Unterstand mit Strohdach, innen eine Wand für Steinbeile und Hämmer.
// Davor Werkbank, Gestell mit fertigem Werkzeug, Schlagplatz mit Feuersteinen und ein Schleifstein. Zeichen: ein riesiges Steinbeil.
// Beile, Hämmer, Klingen und Stiele werden mit dem Füllstand mehr oder weniger; leer hängen an der Wand nur noch die Schlaufen.
// Alles in Metern (Fußabdruck 3,24 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { FillStage } from '../../data/map';
import type { Anim } from '../models';
import { hash01, type BauKit } from './kit';
import { club, EARTH, PAINT_WHITE, pelt, rackArms, weaponRack } from './krieger';
import { buildStore, forkPost, planeRoof, pole, rafters, ridge, stocked, storeModel, type StoreSpec } from './lager';
import { frame, pol, range, shade, v3, type V } from './teile';
import { basket, FRESH, OCHRE, peeled, skull, thatch, type UrzeitBuilder } from './urzeit';

const { lerp } = THREE.MathUtils;

const X = 2.0, RIDGE = v3(0, 3.25, -0.35), WALL_Z = -1.75, BENCH = frame(v3(-0.55, 0, -0.62), 0.04), BENCH_Y = 0.72, RACK = frame(v3(1.62, 0, 1.72), 0.12);
const FRONT = planeRoof(v3(-2.5, 2.52, 0.8), v3(2.5, 2.52, 0.8), v3(-2.5, RIDGE.y, RIDGE.z), v3(2.5, RIDGE.y, RIDGE.z));
const BACK = planeRoof(v3(2.5, 1.35, -2.85), v3(-2.5, 1.35, -2.85), v3(2.5, RIDGE.y, RIDGE.z), v3(-2.5, RIDGE.y, RIDGE.z));

/** Feuerstein: dunkler, kantiger Kern mit heller Kreiderinde (`fresh` = nur Klinge). */
function flint(t: UrzeitBuilder, p: V, s: number, seed: number) {
  t.b.within(frame(p, seed), () => {
    t.b.blob(t.m.stone, v3(0, 0, 0), s, s * 0.7, s * 0.8, shade(0x82766c, seed, 0.18), seed, 0.8, 0.16, 7, 4);
    if (t.hi && seed % 2) t.b.blob(t.m.stone, v3(-s * 0.3, s * 0.12, 0), s * 0.8, s * 0.62, s * 0.72, shade(0xf0e6d0, seed, 0.06), seed, 0.9, 0.06, 8, 5);
  });
}
/** Lange Klinge, liegt flach. */
function blade(t: UrzeitBuilder, p: V, ry: number, L: number, seed: number) {
  if (!t.hi) return;
  const d = v3(Math.sin(ry), 0, Math.cos(ry)), c = p.clone().addScaledVector(d, L * 0.55);
  t.b.beam(t.m.stone, p, c, 0.036, 0.02, shade(0x94887c, seed, 0.2), { w1: 0.055, h1: 0.022, bevel: 0.3 });
  t.b.beam(t.m.stone, c, p.clone().addScaledVector(d, L), 0.055, 0.022, shade(0xa89c8e, seed + 1, 0.2), { w1: 0.004, h1: 0.004, bevel: 0.3 });
}

function buildFrame(t: UrzeitBuilder) {
  const across = v3(0, 0, 1);
  for (const s of [-1, 1]) {
    forkPost(t, v3(s * X, 0, 0.42), 2.3, 0.1, across, 7000 + s, true);
    forkPost(t, v3(s * X, 0, RIDGE.z), RIDGE.y - 0.45, 0.11, across, 7010 + s);
    forkPost(t, v3(s * X, 0, -2.4), 1.25, 0.095, across, 7020 + s);
    // Kopfbänder und Seitenriegel
    pole(t, v3(s * X, 1.62, 0.42), v3(s * (X - 0.6), 2.3, 0.42), 0.045, 7030 + s, { ties: [0.06] });
    pole(t, v3(s * (X + 0.09), 1.2, 0.6), v3(s * (X + 0.09), 1.05, -2.6), 0.05, 7040 + s, { ties: [0.06, 0.32, 0.94] });
  }
  for (const [y, z, r] of [[2.33, 0.42, 0.085], [RIDGE.y - 0.4, RIDGE.z, 0.09], [1.28, -2.4, 0.08]] as const) pole(t, v3(-2.42, y, z), v3(2.42, y, z), r, 7050 + y * 10, { ties: [0.09, 0.91], bend: 0.02 });
  rafters(t, FRONT, 6, 0.24, 7070);
  rafters(t, BACK, 6, 0.24, 7080);
  thatch(t, FRONT, { length: () => 5, courses: 6, cols: 26, thick: 0.17, seed: 11 });
  thatch(t, BACK, { length: () => 5, courses: 10, cols: 26, thick: 0.17, seed: 5011 });
  ridge(t, v3(-2.56, RIDGE.y + 0.06, RIDGE.z), v3(2.56, RIDGE.y + 0.06, RIDGE.z), 0.15, 6, v3(0, 0, 1), 7100);
  t.b.within(frame(v3(0, 2.52, 0.94), 0, 0.05), () => skull(t, 1.0));
}

/** Rückwand aus Querstangen mit Seilschlaufen für das Werkzeug. */
function buildToolWall(t: UrzeitBuilder) {
  const { m, hi } = t;
  for (let i = 0; i < (hi ? 21 : 7); i++) { const x = lerp(-1.9, 1.9, i / (hi ? 20 : 6)), s = 7200 + i; t.log(v3(x, -0.03, WALL_Z - 0.14), v3(x, 1.72, WALL_Z - 0.14), hi ? 0.1 : 0.29, hi ? 0.095 : 0.27, { mat: i % 3 ? m.bark : m.wood, tint: i % 3 ? shade(0xcfa37a, s, 0.12) : peeled(s), seed: s, seg: 8, rings: 3 }); }
  for (const y of [0.62, 1.58]) pole(t, v3(-1.98, y, WALL_Z), v3(1.98, y, WALL_Z), 0.042, 7230 + y * 10, { ties: [0.03, 0.35, 0.65, 0.97] });
  for (let i = 0; i < (hi ? 8 : 0); i++) {
    const x = lerp(-1.75, 1.75, i / 7);
    t.tube(m.rope, [v3(x - 0.05, 0.99, WALL_Z - 0.03), v3(x, 0.93, WALL_Z + 0.13), v3(x + 0.05, 0.99, WALL_Z - 0.03)], 0.009, v3(0, 1, 0), shade(0xf0cb94, i), { sides: 4 });
  }
}

/** Werkbank: gespaltener Stamm auf Böcken. */
function buildBench(t: UrzeitBuilder) {
  const { b, m, hi } = t, y = BENCH_Y;
  b.within(BENCH, () => {
    for (const s of [-1, 1]) for (const z of [-1, 1]) t.log(v3(s * 0.98, -0.04, z * 0.3), v3(s * 0.84, y - 0.08, z * 0.12), 0.05, 0.045, { tint: peeled(7300 + s + z), mat: m.wood, seed: 7300 + s * 2 + z, seg: 8 });
    // Halbstamm mit glatter Oberseite
    b.grid(m.bark, range(-Math.PI / 2, Math.PI / 2, hi ? 12 : 4), [-1.22, 1.22], (a, x) => ({ p: v3(x, y - Math.cos(a) * 0.17, Math.sin(a) * 0.29), uv: [a, x], c: shade(0xc79c74, 3) }), { flip: false });
    b.grid(m.wood, range(-0.29, 0.29, hi ? 4 : 1), range(-1.22, 1.22, hi ? 10 : 1), (z, x) => ({ p: v3(x, y + (hi ? 0.008 * Math.sin(x * 5 + z * 9) : 0), z), uv: [z * 1.2, x], c: shade(0xf4bd80, Math.round(z * 20), 0.05) }));
    for (const s of [-1, 1]) b.grid(m.end, range(-Math.PI / 2, Math.PI / 2, hi ? 12 : 4), [0.001, 1], (a, k) => ({ p: v3(s * 1.22, y - Math.cos(a) * 0.17 * k, Math.sin(a) * 0.29 * k), uv: [0.5 + Math.sin(a) * k * 0.48, 0.5 - Math.cos(a) * k * 0.48], c: shade(FRESH, s) }), { flip: s > 0 });
  });
}

function buildYardWork(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  b.within(RACK, () => weaponRack(t, 0.92, 7400, ''));
  // Schlagplatz: Fell, Amboss-Stein, Knollen und Abschläge
  pelt(t, v3(-1.45, 0.05, 1.75), 0.5, 0.72, 0.82, [0xc07a48, 0xf5e3c4, 0x84502f], 7420, 1800);
  t.log(v3(-2.15, 0.17, 1.15), v3(-1.35, 0.17, 0.95), 0.17, 0.16, { tint: shade(0xc79c74, 4), seed: 7430, seg: 14, rings: 5 });
  b.within(frame(v3(-1.5, 0.12, 1.75), 0.4), () => t.pebble(v3(0, 0, 0), 0.22, 0.13, 0.19, 7440));
  for (let i = 0; i < 6; i++) flint(t, v3(-1.95 + (i % 3) * 0.17, 0.12 + Math.floor(i / 3) * 0.1, 2.05 + (i % 2) * 0.12), 0.1, 7450 + i);
  if (hi) for (let i = 0; i < 46; i++) { const a = hash01(i) * 6.28, r = 0.15 + hash01(i + 60) * 0.55, s = 0.012 + hash01(i + 9) * 0.02; b.blob(m.stone, pol(a, r, 0.085).add(v3(-1.42, 0, 1.78)), s * 1.5, s * 0.35, s, shade(i % 4 ? 0x8c8074 : 0xe9dfca, i, 0.2), i, 0.8, 0.2, 5, 3); }
  for (let i = 0; i < 5; i++) blade(t, v3(-1.2 + i * 0.08, 0.1, 1.35 + i * 0.04), 0.9, 0.2, 20 + i);
  // Schleifstein mit Mulde, daneben das Beil in Arbeit
  b.within(frame(v3(0.12, 0.1, 1.55), 0.5), () => {
    b.blob(m.stone, v3(0, 0, 0), 0.4, 0.15, 0.25, shade(0xdcc09a, 5), 7470, 0.7, 0.03, 16, 9);
    if (hi) b.grid(m.stone, range(0, 6.2832, 18), [0.001, 0.6, 1], (a, k) => ({ p: v3(Math.sin(a) * k * 0.26, 0.153 - 0.012 * (1 - k * k), Math.cos(a) * k * 0.14), uv: [Math.sin(a) * k, Math.cos(a) * k], c: new THREE.Color(k < 0.7 ? 0xf3e2c0 : 0xe6d0aa) }), { closed: true, flip: true });
  });
  club(t, v3(0.42, 0.28, 1.92), v3(-0.02, 0.32, 1.52), 1, 7480);
  b.within(frame(v3(0.95, 0, -0.55)), () => basket(t, 0.3, 0.38, 7500, false));
}

/** Die Ware: Werkzeug an der Wand, auf der Werkbank und im Gestell, Feuerstein im Korb, Bündel aus Stielen. */
function buildTools(t: UrzeitBuilder, fill: number) {
  if (!fill) return;
  const { b, m, hi } = t, n = hi ? 8 : 4, y = BENCH_Y;
  for (let i = 0; i < stocked(n, fill); i++) {
    const x = lerp(-1.75, 1.75, i / (n - 1)), s = 7240 + i * 3, k = i % 4 === 3 ? 2 : i % 5 === 2 ? 0 : 1;
    // jedes zweite Werkzeug zeigt zur anderen Seite
    b.within(frame(v3(x, 0, WALL_Z + 0.09), i % 2 ? Math.PI : 0), () => club(t, v3(0.02, 0.62 - (i % 2) * 0.22, 0), v3(0, 1.5 - (i % 2) * 0.27, 0), k, s));
  }
  b.within(BENCH, () => {
    for (let i = 0; i < stocked(6, fill); i++) blade(t, v3(-1.0 + i * 0.12, y + 0.022, -0.02 + (i % 2) * 0.04), 0.15 + (i % 3) * 0.1, 0.2 + hash01(i) * 0.07, i);
    flint(t, v3(-0.24, y + 0.06, -0.14), 0.085, 7331);
    if (fill > 0.4) club(t, v3(-0.1, y + 0.05, 0.12), v3(0.42, y + 0.06, -0.12), 1, 7320);
    if (fill > 0.7) club(t, v3(0.5, y + 0.06, 0.16), v3(0.98, y + 0.07, -0.08), 2, 7325);
  });
  b.within(RACK, () => rackArms(t, 0.92, 7400, 'ahakha', stocked(6, fill)));
  b.within(frame(v3(0.95, 0, -0.55)), () => { for (let i = 0; i < stocked(9, fill); i++) flint(t, pol(i * 2.4, Math.sqrt(i / 9) * 0.22, 0.36), 0.085, 7510 + i); });
  if (fill < 0.4) return;
  for (let i = 0; i < (hi ? 9 : 3); i++) { const a = i * 2.4, q = Math.sqrt(i / 9) * 0.13; t.log(pol(a, q * 1.4, -0.02).add(v3(1.62, 0, -0.9)), pol(a, q * 1.6, 1.25 + hash01(i) * 0.18).add(v3(1.72, 0, -1.12)), hi ? 0.026 : 0.06, hi ? 0.023 : 0.05, { mat: m.wood, tint: shade(FRESH, i, 0.1), seed: 7530 + i, seg: 7, rings: 3 }); }
  t.coil(v3(1.67, 0.62, -1.0), v3(0.1, 1.25, -0.22), 0.17, 4, 0.016, 7550);
}

export const WERKZEUGLAGER: StoreSpec = {
  key: 'werkzeuglager', R: 3.24, sign: v3(-2.72, 0, 0.75), signH: 4.1, torches: [v3(2.8, 0, 0.75)],
  style: { ground: PAINT_WHITE, motif: 'axe', ink: OCHRE, trim: EARTH },
  free: (x, z) => !(Math.abs(x) < 2.3 && z < 2.5 && z > -2.6),
  parts: (t) => { for (const f of [buildFrame, buildToolWall, buildBench, buildYardWork]) f(t); },
  stock: buildTools,
  emblem: (t) => t.b.within(new THREE.Matrix4().makeScale(2.1, 2.1, 2.1), () => { club(t, v3(-0.13, -0.17, 0), v3(0.2, 0.34, 0), 1, 7600); t.coil(v3(-0.035, -0.02, 0), v3(0.4, 1, 0), 0.04, 5, 0.01, 7610); }),
};
export const werkzeuglagerModel = (kit: BauKit, far = false, fill?: FillStage) => storeModel(kit, far, WERKZEUGLAGER, fill);
export const buildWerkzeuglager = (kit: BauKit, daylight: DaylightState, anims: Anim[], _tier?: number, _age?: number, fill?: FillStage) => buildStore(kit, daylight, anims, WERKZEUGLAGER, fill);
