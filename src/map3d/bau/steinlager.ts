// Steinlager (Epoche 1, s_stonestore): runde Trockenmauer aus Feldsteinen, darin drei sortierte Haufen, die mit dem Füllstand wachsen: Flusssteine, Feuerstein, Platten.
// Hinten ein Felldach über dem Feuerstein, vorn ein Dreibein, an dem ein Findling hängt, und ein Schlitten auf Rollen. Zeichen: ein Steinmann.
// Alles in Metern (Fußabdruck 3,6 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { FillStage } from '../../data/map';
import type { Anim } from '../models';
import { hash01, type BauKit } from './kit';
import { PAINT_WHITE } from './krieger';
import { buildStore, dryWall, forkPost, heap, hideRoof, planeRoof, pole, rafters, ropeCoil, stocked, storeModel, type StoreSpec } from './lager';
import { frame, pol, range, shade, TAU, v3, type V } from './teile';
import { basket, OCHRE, peeled, ROPE, STONE, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const WALL_R = 3.12, GATE = 0.72;
const ROOF = planeRoof(v3(1.75, 2.0, -3.2), v3(-1.75, 2.0, -3.2), v3(1.75, 2.95, -0.65), v3(-1.75, 2.95, -0.65), 0.07, 3);
const APEX = v3(-1.15, 3.35, 0.95), DROP = 1.95, SLED = frame(v3(1.05, 0, 2.0), 0.42);

function buildWall(t: UrzeitBuilder) {
  const ang = (k: number) => lerp(GATE, TAU - GATE, k), out = (k: number) => pol(ang(k), 1, 0);
  dryWall(t, (k) => pol(ang(k), WALL_R, 0), out, (TAU - GATE * 2) * WALL_R, (k) => 0.86 + 0.42 * smoothstep(Math.sin(k * Math.PI), 0.35, 1), 0.46, 10000);
  // Zwei kurze Mauern trennen die Haufen
  for (const s of [-1, 1]) { const a = Math.PI - s * 0.86; dryWall(t, (k) => pol(a, lerp(2.95, 1.25, k), 0), () => v3(Math.cos(a), 0, -Math.sin(a)), 1.7, (k) => 0.92 - 0.34 * k, 0.36, 10900 + s * 60); }
  // Torsteine
  for (const s of [-1, 1]) t.b.within(frame(pol(s * (GATE - 0.03), WALL_R, 0.5), s * 0.7), () => t.b.blob(t.m.stone, v3(0, 0, 0), 0.27, 0.6, 0.25, shade(0xe2caa2, s), 10990 + s, 0.68, t.hi ? 0.04 : 0, 16, 11));
}

function buildShelter(t: UrzeitBuilder) {
  for (const s of [-1, 1]) {
    forkPost(t, v3(s * 1.55, 0, -0.95), 2.56, 0.1, v3(0, 0, 1), 11000 + s, true);
    forkPost(t, v3(s * 1.55, 0, -2.75), 1.9, 0.095, v3(0, 0, 1), 11010 + s);
    pole(t, v3(s * 1.55, 2.0, -0.95), v3(s * 0.98, 2.6, -0.95), 0.042, 11020 + s, { ties: [0.08] });
  }
  pole(t, v3(-1.78, 2.6, -0.95), v3(1.78, 2.6, -0.95), 0.08, 11030, { ties: [0.07, 0.93] });
  pole(t, v3(-1.78, 1.94, -2.75), v3(1.78, 1.94, -2.75), 0.075, 11031, { peel: false });
  rafters(t, ROOF, 3, 0.09, 11040);
  hideRoof(t, ROOF, 3.5, 2.72, 11060, [
    [0.27, 0.52, 0.78, 1.0, 0.12, [0xb7814f, 0xf3e0bf, 0x7a4b2e]], [0.74, 0.5, 0.8, 1.02, -0.1, [0xd9b27c, 0xfaeed4, 0x9a6a3e]],
  ], 2600);
  for (const k of [0.1, 0.92]) pole(t, ROOF(-0.02, k, 0.09), ROOF(1.02, k, 0.09), 0.036, 11080 + k * 10, { ties: [0.05, 0.35, 0.66, 0.95] });
}

function buildHeaps(t: UrzeitBuilder, fill: number) {
  if (!fill) return;
  const size = Math.sqrt(fill), { b, m, hi } = t, spin = (p: V, s: number, fn: () => void) => b.within(frame(p, hash01(s) * TAU, 0, (hash01(s + 1) - 0.5) * 0.5), fn);
  // Links: glatte, helle Flusssteine
  heap(t, v3(-1.85, 0, -0.45), size, size, 0.36, 0xa89880, 1, (p, i, k) => spin(p, 11100 + i, () => {
    const r = (hi ? 0.2 : 0.31) * (1.1 - k * 0.25) * (0.88 + hash01(i) * 0.26);
    b.blob(m.stone, v3(0, 0, 0), r * 1.2, r * 0.82, r, shade([...STONE, 0xd6c8b2, 0xf0e2c8][i % 6], i, 0.08), i, 0.94, hi ? 0.02 : 0, 14, 9);
  }));
  // Hinten unter dem Dach: dunkler Feuerstein in heller Kreiderinde
  heap(t, v3(0, 0, -1.95), 1.02 * size, 0.95 * size, 0.3, 0x6e6a68, 2, (p, i) => spin(p, 11300 + i, () => {
    const r = (hi ? 0.165 : 0.27) * (0.8 + hash01(i) * 0.4), chalk = i % 3 === 0;
    b.blob(m.stone, v3(0, 0, 0), r * 1.25, r * 0.85, r, shade(chalk ? 0xf2e9d6 : 0x7d726a, i, 0.14), i, 0.8, hi ? 0.13 : 0, 9, 6);
    if (chalk && hi) b.blob(m.stone, v3(r * 0.34, r * 0.12, r * 0.2), r * 0.98, r * 0.7, r * 0.8, shade(0x75695f, i, 0.12), i + 3, 0.75, 0.1, 9, 6);
  }));
  // Rechts: flache Sandsteinplatten, in Stapeln
  const slabs: Array<[number, number, number, number]> = [[1.95, -0.85, 8, 0.4], [2.2, 0.05, 6, 0.36], [1.35, -0.15, 5, 0.35], [1.72, 0.72, 3, 0.33]];
  slabs.forEach(([x, z, n, r], q) => {
    const N = stocked(hi ? n : Math.ceil(n / 2), fill), h = hi ? 0.115 : 0.23;
    for (let i = 0; i < N; i++) { const s = 11500 + q * 20 + i; b.within(frame(v3(x + (hash01(s) - 0.5) * 0.09, h * (i + 0.5) + 0.01, z + (hash01(s + 1) - 0.5) * 0.09), hash01(s + 2) * TAU), () => slab(t, r * (0.92 + hash01(s + 3) * 0.2), h * 0.94, s)); }
  });
  // Findling auf dem Schlitten, Kiesel im Tragekorb
  b.within(SLED, () => {
    b.blob(m.stone, v3(0, 0.66, -0.05), 0.4, 0.33, 0.47, shade(0xd8c4a2, 6), 11730, 0.86, hi ? 0.02 : 0, 20, 12);
    if (hi) for (const z of [-0.26, 0.16]) t.tube(m.rope, range(-0.12, Math.PI + 0.12, 16).map((a) => v3(Math.cos(a) * 0.43, 0.36 + Math.max(0, Math.sin(a)) * 0.64, z + 0.02 * Math.sin(a * 5))), 0.017, v3(0, 0, 1), shade(ROPE, z * 9), { sides: 5 });
  });
  b.within(frame(v3(0.45, 0, 0.35)), () => basket(t, 0.32, 0.4, 11920, true));
}

/** Gebrochene Platte: unregelmäßiges Vieleck mit rauem Rand. */
function slab(t: UrzeitBuilder, r: number, h: number, seed: number) {
  const { b, m, hi } = t, n = hi ? 11 : 6, c = shade([0xeec48c, 0xe2ac74, 0xf4d6a4, 0xd9a878][seed % 4], seed, 0.08);
  const rr = (a: number) => r * (0.86 + 0.24 * hash01(seed + Math.round((a / TAU) * n) % n));
  b.grid(m.stone, range(0, TAU, n), hi ? [0, 1, 2, 3, 4, 5] : [1, 4, 5], (a, k) => {
    const [q, y] = [[0.001, 0], [0.96, 0], [1.02, 0.25], [1.0, 0.8], [0.94, 1], [0.001, 1]][k];
    return { p: v3(Math.sin(a) * rr(a) * q * 1.12, (y - 0.5) * h, Math.cos(a) * rr(a) * q), uv: [Math.sin(a) * q * r + seed, Math.cos(a) * q * r + y * 0.2], c, s: k > 3 ? 1.06 : 0.86 };
  }, { closed: true });
}

/** Schlitten aus zwei Kufen auf Rollen. */
function buildSled(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  b.within(SLED, () => {
    for (const [i, z] of [-0.55, -0.05, 0.5].entries()) t.log(v3(-0.55, 0.085, z), v3(0.55, 0.085, z), 0.085, 0.08, { mat: i % 2 ? m.wood : m.bark, tint: peeled(11700 + i), seed: 11700 + i, seg: 12 });
    for (const s of [-1, 1]) t.tube(m.wood, range(0, 1, hi ? 10 : 3).map((k) => v3(s * 0.33, 0.235 + Math.pow(Math.max(0, k - 0.75) * 4, 2) * 0.24, lerp(-0.75, 0.95, k))), 0.062, v3(1, 0, 0), peeled(11710 + s), { sides: hi ? 9 : 4, vScale: 1.1 });
    for (const [i, z] of [-0.5, -0.05, 0.4].entries()) pole(t, v3(-0.44, 0.325, z), v3(0.44, 0.325, z), 0.042, 11720 + i, { ties: [0.12, 0.88] });
    if (hi) for (const s of [-1, 1]) t.tube(m.rope, range(0, 1, 9).map((k) => v3(s * 0.33 * (1 - k * 0.7), 0.46 * Math.pow(1 - k, 2) + 0.03, 0.93 + k * 0.42)), 0.016, v3(0, 1, 0), shade(ROPE, s), { sides: 5 });
  });
}

function buildTripod(t: UrzeitBuilder) {
  for (const [i, a] of [0.55, 2.65, 4.75].entries()) {
    const foot = pol(a, 1.15, -0.05).add(v3(APEX.x, 0, APEX.z)), d = APEX.clone().sub(foot).normalize();
    t.log(foot, APEX.clone().addScaledVector(d, 0.42).add(pol(a + 1.6, 0.05, 0)), 0.085, 0.06, { mat: i ? t.m.wood : t.m.bark, tint: peeled(11800 + i), seed: 11800 + i, seg: 12, rings: 9, knots: 2, ground: true });
    for (let j = 0; j < (t.hi ? 3 : 0); j++) t.pebble(pol(j * 2.1, 0.13, 0.05).add(foot), 0.11, 0.08, 0.1, 11810 + i * 3 + j);
  }
  t.coil(APEX.clone().add(v3(0, 0.02, 0)), v3(0, 1, 0), 0.115, 7, 0.022, 11830);
}
/** Findling im Seilnetz, hängt vom Dreibein. */
function hangingStone(t: UrzeitBuilder) {
  const { b, m, hi } = t, y = -DROP, R = 0.36;
  t.tube(m.rope, [v3(0, 0, 0), v3(0, y + R + 0.32, 0)], hi ? 0.024 : 0.03, v3(1, 0, 0), shade(ROPE, 1), { sides: hi ? 7 : 4 });
  b.blob(m.stone, v3(0, y, 0), R, R * 0.92, R * 0.95, shade(0xe0ccab, 3), 11850, 0.92, hi ? 0.02 : 0, 20, 13);
  for (let i = 0; i < (hi ? 6 : 0); i++) {
    const a = (i / 6) * TAU;
    t.tube(m.rope, [v3(0, y + R + 0.34, 0), ...range(0.35, Math.PI, 11).map((q) => pol(a + 0.12 * Math.sin(q * 4), Math.sin(q) * (R + 0.022), y + Math.cos(q) * (R * 0.92 + 0.022)))], 0.014, v3(Math.cos(a), 0.01, -Math.sin(a)), shade(ROPE, i), { sides: 5 });
  }
  if (hi) for (const h of [-0.12, 0.14]) t.tube(m.rope, range(0, 23, 23).map((i) => pol((i / 24) * TAU, Math.sqrt(R * R - h * h) + 0.03, y + h)), 0.014, v3(0, 1, 0), shade(ROPE, h * 30), { closed: true, sides: 5 });
  t.coil(v3(0, y + R + 0.3, 0), v3(0, 1, 0), 0.032, 5, 0.014, 11860);
}

function buildTools(t: UrzeitBuilder) {
  // Hebelstangen an der Mauer, Seil
  for (const [i, x] of [2.35, 2.55].entries()) t.log(v3(x, -0.02, 1.35 - i * 0.2), v3(x + 0.32, 1.95 - i * 0.2, 1.45 - i * 0.3), 0.045, 0.036, { mat: t.m.wood, tint: peeled(11900 + i), seed: 11900 + i, seg: 10, rings: 6, point: 0.16 });
  ropeCoil(t, v3(-0.15, 0.01, 1.35), 0.23, 4, 11930);
}

export const STEINLAGER: StoreSpec = {
  key: 'steinlager', R: 3.6, sign: v3(-2.62, 0, 2.22), signH: 4.0, torches: [v3(2.62, 0, 2.2)],
  style: { ground: 0x6f9a8c, motif: 'stones', ink: PAINT_WHITE, trim: OCHRE },
  free: (x, z) => Math.hypot(x, z) > 3.4 || (Math.hypot(x, z) < 1 && z > 0),
  parts: (t) => { for (const f of [buildWall, buildShelter, buildSled, buildTripod, buildTools]) f(t); },
  stock: buildHeaps,
  // Steinmann: fünf Steine übereinander
  emblem: (t) => { let y = 0; for (const [i, r] of [0.3, 0.24, 0.19, 0.14, 0.09].entries()) { const h = r * 0.62; t.b.blob(t.m.stone, v3((hash01(i) - 0.5) * 0.06, y + h, 0), r * 1.1, h, r, shade([0xe6d0a8, 0xb9b4ae, 0xf0e2c8, 0xc9a878, 0xf4ead8][i], i, 0.05), 11950 + i, 0.9, t.hi ? 0.03 : 0, 16, 9); y += h * 1.86; } },
  moving: [{ name: 'findling', at: APEX, build: hangingStone, move: (o, t) => o.rotation.set(0.035 * Math.sin(t * 1.3), 0.2 * Math.sin(t * 0.4), 0.03 * Math.sin(t * 1.05 + 1)) }],
};
export const steinlagerModel = (kit: BauKit, far = false, fill?: FillStage) => storeModel(kit, far, STEINLAGER, fill);
export const buildSteinlager = (kit: BauKit, daylight: DaylightState, anims: Anim[], _tier?: number, _age?: number, fill?: FillStage) => buildStore(kit, daylight, anims, STEINLAGER, fill);
