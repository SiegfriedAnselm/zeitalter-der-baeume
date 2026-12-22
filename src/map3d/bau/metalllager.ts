// Metalllager (Epoche 3, s_metalstore): das Schatzhaus der Stadt. Eine Kuppel aus vorkragenden Steinringen mit Bronzenägeln, davor eine
// breite Schauwand mit roten Säulen und Spiralfries und ein kleiner Vorhof zwischen Quadermauern. Die Torflügel stehen offen.
// Füllstand: in der Kuppel wachsen auf Steinbänken die Stapel aus Bronze, Kupfer und Zinn, im Vorhof lehnen Kupferbarren an der Mauer,
// gegenüber stehen Bronzebarren und Erzkörbe. Zeichen: ein Kupferbarren. Alles in Metern (Fußabdruck 4,2 m), Vorderseite +Z.
import * as THREE from 'three';
import type { FillStage } from '../../data/map';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { BLUE, BRONZE, bronzeMaterials, column, entablature, GOLD, LIMESTONE, OCHRE, plankDoor, RED, STONE_TONES, WOOD, type BronzeMaterials } from './bronze';
import { bar, COPPER, MALACHITE, oreFill, oxhide, SLAG, TIN, TIN_ORE } from './erz';
import { stoneBlock } from './fels';
import { hash01, type BauKit } from './kit';
import { buildStore, stocked, storeModel, type StoreSpec } from './lager';
import { frame, pick, pol, range, shade, TAU, v3, type V } from './teile';
import { basket, type UrzeitBuilder } from './urzeit';

const { lerp, clamp } = THREE.MathUtils;

const R = 4.2, FLOOR = 0.14;
/** Kuppel: Mitte, Radius am Fuß, Höhe. */
const C = v3(0, 0, -1.05), RD = 3.0, TOP = 4.75;
/** Schauwand: Vorderseite, halbe Breite, Tor. */
const F = { z: 1.5, w: 2.55, door: 1.5, h: 2.55 };
/** Vorhof: Mauern links und rechts. */
const COURT = { x: 2.3, z1: 3.25, h: 1.25 };
const dome = (y: number) => RD * Math.pow(Math.max(0, 1 - Math.pow(clamp((y - 0.8) / (TOP - 0.8), 0, 1), 2.1)), 0.62);
const BRONZE_BAR = 0xffcb68;

function buildDome(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t;
  // von weitem genügt eine glatte Kuppel mit Streifen im Ton der Steinringe
  if (!hi) b.within(frame(C), () => b.grid(m.stone, range(0, TAU, 24), [0, 0.9, 1.6, 2.3, 2.9, 3.4, 3.8, 4.15, 4.45, TOP - 0.05], (a, y) => ({ p: pol(a, dome(y) + 0.02, y), uv: [a * 2, y], c: shade(STONE_TONES[Math.round(y * 3) % 5], Math.round(a * 4) + Math.round(y * 9), 0.05) }), { closed: true, skip: (a, y) => Math.cos(a) * dome(y) > F.z - C.z - 0.3 && y < 3.4 }));
  const rows = hi ? 15 : 0, h = TOP / 15;
  for (let j = 0; j < rows; j++) {
    const y = (j + 0.5) * h, r = dome(y - h * 0.2), n = Math.max(5, Math.round((TAU * r) / (j < 2 ? 0.95 : 0.66))), slope = Math.atan2(dome(y - h / 2) - dome(y + h / 2), h);
    for (let i = 0; i < n; i++) {
      const a = ((i + (j % 2) * 0.5) / n) * TAU, s = 96000 + j * 60 + i, p = pol(a, r - 0.16, y).add(C);
      if (p.z > F.z - 0.35 && y < 3.4) continue;
      b.within(frame(p, a, -Math.min(slope, 1.25)), () => b.block(m.stone, 0, 0, 0.02 * hash01(s), ((TAU * (r + 0.02)) / n) * 0.985, h * (slope > 0.9 ? 1.5 : 1.02), 0.36, pick(STONE_TONES, s).multiplyScalar(j < 2 ? 0.94 : 1.04), 'x', 0.05));
    }
  }
  b.within(frame(C), () => {
    // Innenseite, warm getüncht, und Schlussstein
    b.grid(m.plaster, range(0, TAU, hi ? 40 : 12), range(0, TOP - 0.1, hi ? 10 : 4), (a, y) => ({ p: pol(a, Math.max(0.05, dome(y) - 0.4), y), uv: [a, y * 0.4], c: new THREE.Color(0xffe2b0), s: 0.95 }), { closed: true, flip: true, skip: (a, y) => Math.cos(a) * dome(y) > F.z - C.z - 0.3 });
    b.lathe(m.stone, [[0.62, TOP - 0.3], [0.66, TOP - 0.12], [0.5, TOP + 0.02], [0.3, TOP + 0.06], [0.001, TOP + 0.08]], 16, (_a, k) => shade(k < 2 ? RED : LIMESTONE, k, 0.04));
    // Bronzeband und Nägel rund um die Kuppel
    for (const [y, w] of [[1.42, 0.1], [3.05, 0.08]] as const) b.grid(m.bronze, range(0, TAU, hi ? 60 : 16), [0, 1], (a, k) => ({ p: pol(a, dome(y + k * w * 2) + 0.1, y + k * w * 2), uv: [a, k], c: new THREE.Color(BRONZE) }), { closed: true, skip: (a) => Math.cos(a) * dome(y) > F.z - C.z - 0.35 });
    for (let i = 0; i < (hi ? 26 : 0); i++) for (const y of [2.05, 2.62]) { const a = ((i + (y > 2.3 ? 0.5 : 0)) / 26) * TAU, r = dome(y) + 0.07; if (Math.cos(a) * r < F.z - C.z - 0.35) b.blob(m.bronze, pol(a, r, y), 0.065, 0.065, 0.065, new THREE.Color(GOLD), 1, 1, 0, 8, 5); }
  });
  // Kupferbarren als Krone
  b.within(frame(C.clone().setY(TOP + 0.05)), () => { b.lathe(m.bronze, [[0.12, 0], [0.05, 0.12], [0.05, 0.3]], 12, () => new THREE.Color(BRONZE)); oxhide(t, m, frame(v3(0, 0.62, -0.05), 0, Math.PI / 2), 0.62, 0.72, 0.1, COPPER, 96900); });
}

function buildFront(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t;
  // Pfeiler aus großen Quadern, Sturz, Fries
  for (const s of [-1, 1]) for (let j = 0; j < 4; j++) stoneBlock(t, frame(v3(s * (F.door + 0.52), 0.33 + j * 0.64, F.z - 0.35)), 1.05 + (j % 2) * 0.04, 0.63, 0.75, shade(STONE_TONES[(j + s + 1) % 4], j * 3 + s, 0.05), 97000 + j * 3 + s, { rough: 0.015, round: 0.035 });
  stoneBlock(t, frame(v3(0, F.h + 0.24, F.z - 0.33)), F.w * 2 + 0.1, 0.48, 0.82, new THREE.Color(0xf0dfb8), 97020, { rough: 0.012, round: 0.05 });
  for (const s of [-1, 1]) column(b, m, s * (F.door + 0.2), F.z + 0.32, FLOOR - 0.04, F.h + 0.05, 0.92, 97030 + s);
  let top = 0;
  b.within(frame(v3(0, F.h + 0.46, F.z + 0.04)), () => { top = entablature(b, m, F.w * 2 + 0.1, 97040); });
  // Entlastungsdreieck mit Barren aus Kupfer
  const y0 = F.h + 0.46 + top, H = 0.85;
  b.block(m.stone, 0, y0 - 0.03, F.z - 0.3, F.w * 2 + 0.2, 0.1, 0.8, shade(LIMESTONE, 3), 'x', 0.05);
  for (const f of [1, -1]) b.grid(m.plaster, range(-1, 1, hi ? 8 : 2), [0, 1], (u, k) => ({ p: v3(u * 1.75, y0 + k * H * (1 - Math.abs(u)), F.z - 0.2 + f * 0.2), uv: [u, k * 0.4], c: new THREE.Color(0xc9553a) }), { flip: f < 0 });
  for (const s of [-1, 1]) b.beam(m.stone, v3(s * 1.95, y0 + 0.02, F.z - 0.2), v3(0, y0 + H + 0.06, F.z - 0.2), 0.56, 0.15, shade(0xf4e4c0, s, 0.03), { bevel: 0.1 });
  oxhide(t, m, frame(v3(0, y0 + 0.36, F.z + 0.02), 0, Math.PI / 2), 0.42, 0.46, 0.06, BRONZE_BAR, 97050);
  // Torflügel mit Bronzebändern, offen an die Hofmauern geschlagen
  for (const s of [-1, 1]) plankDoor(b, m, v3(s * (COURT.x - 0.2), FLOOR, F.z + 0.62), -Math.PI / 2, 1.42, 1.75, BLUE, 97060 + s * 5);
  // Vorhof: Boden, Mauern aus Quadern, Pfosten mit Bronzekugeln
  const nx = hi ? 6 : 2, nz = hi ? 4 : 1;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.block(m.stone, lerp(-COURT.x, COURT.x, (i + 0.5) / nx), FLOOR - 0.06, lerp(F.z - 0.4, COURT.z1, (j + 0.5) / nz), (COURT.x * 2) / nx - 0.012, 0.13, (COURT.z1 - F.z + 0.4) / nz - 0.012, pick(STONE_TONES, i * 7 + j + 97), 'x', 0.05);
  b.within(frame(C), () => b.grid(m.stone, range(0, TAU, hi ? 28 : 9), [0.001, RD - 0.3], (a, r) => ({ p: pol(a, r, FLOOR), uv: [Math.sin(a) * r, Math.cos(a) * r], c: new THREE.Color(0xe8cf9c) }), { closed: true, flip: true }));
  for (const s of [-1, 1]) {
    const L = COURT.z1 - F.z, n = hi ? 3 : 1;
    for (let j = 0; j < 2; j++) for (let i = 0; i < n + (hi ? j : 0); i++) { const w = L / (n + (hi ? j : 0)); stoneBlock(t, frame(v3(s * (COURT.x + 0.12), 0.3 + j * 0.56, F.z + (i + 0.5) * w), Math.PI / 2), w, 0.57, 0.42, shade(STONE_TONES[(i + j * 2) % 5], i + j * 5 + s, 0.05), 97100 + i + j * 5 + s * 20, { rough: 0.015, round: 0.03 }); }
    b.block(m.stone, s * (COURT.x + 0.12), COURT.h - 0.03, F.z + L / 2, 0.54, 0.12, L + 0.1, shade(LIMESTONE, s, 0.04), 'z', 0.1);
    stoneBlock(t, frame(v3(s * (COURT.x + 0.1), 0.78, COURT.z1 + 0.05)), 0.56, 1.55, 0.5, shade(LIMESTONE, s + 3, 0.04), 97150 + s, { rough: 0.015, round: 0.04 });
    b.block(m.wood, s * (COURT.x + 0.1), 1.6, COURT.z1 + 0.05, 0.66, 0.1, 0.6, new THREE.Color(RED), 'x', 0.1);
    b.blob(m.bronze, v3(s * (COURT.x + 0.1), 1.85, COURT.z1 + 0.05), 0.21, 0.21, 0.21, new THREE.Color(GOLD), 1, 1, 0, 14, 9);
  }
  // Steinbänke in der Kuppel, nach hinten höher
  for (const [y, r0, r1] of [[0.42, 1.35, 2.55], [0.85, 1.95, 2.55]] as const) b.within(frame(C), () => {
    b.grid(m.stone, range(Math.PI * 0.42, Math.PI * 1.58, hi ? 22 : 8), [0, 1, 2], (a, k) => ({ p: pol(a, k < 2 ? r0 : r1, k ? FLOOR + y : FLOOR), uv: [a * r0, k * 0.4], c: shade(k ? 0xf0dcae : 0xd8b988, Math.floor(a * 3), 0.05) }));
  });
  // Waage auf einem Pfosten im Hof
  b.within(frame(v3(0.05, FLOOR, 2.35)), () => {
    b.block(m.wood, 0, 0.35, 0, 0.9, 0.08, 0.5, shade(WOOD, 2), 'x', 0.08); for (const s of [-1, 1]) b.block(m.wood, s * 0.36, 0.16, 0, 0.09, 0.32, 0.4, shade(OCHRE, s), 'y', 0.1);
    b.lathe(m.bronze, [[0.12, 0.39], [0.03, 0.44], [0.025, 1.0], [0.001, 1.02]], 10, () => new THREE.Color(BRONZE));
    b.beam(m.bronze, v3(-0.36, 0.98, 0), v3(0.36, 0.98, 0), 0.035, 0.045, new THREE.Color(BRONZE));
    for (const s of [-1, 1]) { b.within(frame(v3(s * 0.34, 0, 0)), () => { b.lathe(m.bronze, [[0.02, 0.6], [0.14, 0.64], [0.16, 0.69], [0.13, 0.65], [0.001, 0.62]], 14, () => new THREE.Color(BRONZE)); if (hi) for (let i = 0; i < 3; i++) t.tube(m.bronze, [pol(i * 2.1, 0.15, 0.68), v3(0, 0.97, 0)], 0.006, v3(1, 0, 0.2), new THREE.Color(BRONZE), { sides: 3 }); }); }
  });
}

/** Stapel aus Barren entlang X, unten breit; `rows` = Barren in der untersten Lage. */
function pile(t: UrzeitBuilder, m: BronzeMaterials, at: V, ry: number, rows: number, layers: number, fill: number, size: [number, number, number], tone: number, seed: number) {
  const slots: Array<[number, number]> = [], [w, h, d] = size;
  for (let j = 0; j < layers; j++) for (let i = 0; i < rows - (j % 2); i++) slots.push([i - (rows - 1 - (j % 2)) / 2, j]);
  t.b.within(frame(at, ry), () => { for (let i = 0; i < stocked(slots.length, fill); i++) bar(t, m, frame(v3((hash01(seed + i) - 0.5) * 0.05, slots[i][1] * h, slots[i][0] * d * 1.04), (hash01(seed + i + 50) - 0.5) * 0.06), w, h * 0.97, d, tone, seed + i); });
}

function buildStock(t: UrzeitBuilder, m: BronzeMaterials, fill: number) {
  const { hi } = t, y = FLOOR, size: [number, number, number] = hi ? [0.66, 0.115, 0.17] : [0.66, 0.23, 0.34], k = hi ? 1 : 0.5;
  const on = (a: number, r: number, h: number) => pol(a, r, y + h).add(C);
  // Hinten in der Mitte: Bronze, der ganze Stolz des Lagers
  for (const [i, [a, l]] of ([[Math.PI, 10], [Math.PI - 0.42, 8], [Math.PI + 0.42, 8]] as const).entries()) pile(t, m, on(a, 1.95, 0.85), a, 4 * k + 1, Math.round(l * k), fill, size, BRONZE_BAR, 98000 + i * 60);
  // Vorn in der Mitte ein breiter Stapel: Ihn sieht man auch schräg von oben durch das Tor
  pile(t, m, v3(0, y, 0.25), Math.PI / 2, 8 * k + 1, Math.round(10 * k), fill, size, BRONZE_BAR, 98130); pile(t, m, v3(0, y, 0.95), Math.PI / 2, 8 * k + 1, Math.round(6 * k), fill, size, BRONZE_BAR, 98800);
  // Links Kupfer als Ochsenhäute, rechts Zinn
  const hides = (at: V, ry: number, n: number, f: number, s: number) => { const c = stocked(hi ? n : Math.ceil(n / 3), f), h = hi ? 0.075 : 0.225; for (let i = 0; i < c; i++) oxhide(t, m, frame(at.clone().add(v3(0, i * h, 0)), ry + (hash01(s + i) - 0.5) * 0.12), 0.62, 0.92, h * 0.93, COPPER, s + i); };
  hides(on(-Math.PI * 0.68, 1.75, 0.42), -Math.PI * 0.68, 16, fill, 98200); hides(on(-Math.PI * 0.5, 1.75, 0), 0.05, 20, fill, 98230); hides(on(-Math.PI * 0.4, 1.75, 0), 0.1, 14, Math.max(0, fill * 1.4 - 0.4), 98260);
  for (const [i, [a, l, h]] of ([[Math.PI * 0.68, 9, 0.42], [Math.PI * 0.5, 11, 0], [Math.PI * 0.38, 8, 0]] as const).entries()) pile(t, m, on(a, 1.75, h), a + Math.PI / 2, 4 * k + 1, Math.round(l * k), i === 2 ? Math.max(0, fill * 1.4 - 0.4) : fill, size, TIN, 98300 + i * 60);
  // Vorhof links: Kupferbarren lehnen an der Mauer, davor ein Stapel; rechts Körbe
  const lean = stocked(hi ? 7 : 3, fill), L = hi ? 0.1 : 0.22;
  for (let i = 0; i < lean; i++) oxhide(t, m, frame(v3(-1.42 + i * L * 0.35, y + 0.42, 2.0 + i * L * 1.1), Math.PI / 2 - 0.12, Math.PI / 2 - 0.28), 0.62, 0.86, hi ? 0.075 : 0.16, COPPER, 98500 + i);
  hides(v3(-1.35, y, 2.85), 1.5, 12, fill, 98520);
  pile(t, m, v3(1.45, y, 2.05), 0, 4 * k + 1, Math.round(10 * k), fill, size, BRONZE_BAR, 98560);
  const tubs = [v3(1.68, y, 2.8), v3(1.08, y, 3.0), v3(1.62, y, 3.32)], n = stocked(tubs.length, fill);
  for (let i = 0; i < n; i++) t.b.within(frame(tubs[i], i), () => {
    const tones = [MALACHITE, TIN_ORE, SLAG][i];
    basket(t, 0.27, 0.36, 98600 + i, false, tones[0], false); oreFill(t, 0.27, 0.36, 98610 + i, tones);
  });
}

const spec = (kit: BauKit): StoreSpec => ({
  key: 'metalllager', R, sign: v3(3.3, 0, 1.75), signH: 2.9, style: { ground: 0x9c3f2c, motif: 'ingot', ink: 0xf3cf96, trim: 0xe6a63c }, torches: [v3(-3.2, 0, 2.2), v3(3.25, 0, 2.55)],
  free: (x, z) => Math.hypot(x - C.x, z - C.z) > RD + 0.2 && !(Math.abs(x) < COURT.x + 0.5 && z > 0),
  parts: (t) => { const m = bronzeMaterials(kit, !t.hi); buildDome(t, m); buildFront(t, m); },
  stock: (t, fill) => buildStock(t, bronzeMaterials(kit, !t.hi), fill),
  emblem: (t) => { const m = bronzeMaterials(kit, !t.hi); oxhide(t, m, frame(v3(0, 0.36, -0.04), 0, Math.PI / 2), 0.5, 0.62, 0.08, COPPER, 98700); },
});

const specs = new WeakMap<BauKit, StoreSpec>();
const specOf = (kit: BauKit) => { let s = specs.get(kit); if (!s) specs.set(kit, (s = spec(kit))); return s; };

export const metalllagerModel = (kit: BauKit, far = false, fill: FillStage = 100): THREE.Group => storeModel(kit, far, specOf(kit), fill);
/** Metalllager fürs Spiel; `fill` = Füllstand in Prozent. */
export const buildMetalllager = (kit: BauKit, daylight: DaylightState, anims: Anim[], _tier?: number, _age?: number, fill?: FillStage): THREE.Group => buildStore(kit, daylight, anims, specOf(kit), fill);
