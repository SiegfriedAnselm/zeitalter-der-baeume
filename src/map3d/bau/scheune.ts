// Scheune (Epoche 3, s_barn): Lager für Wolle, Stoff, Leder, Federn und Flachs. Großer Bau mit steilem, rundum gewalmtem Strohdach über
// verputzten Mauern; vorn drei offene Buchten zwischen roten Pfosten. Über der Mitte ragt ein Erker mit Heuluke und Kranbalken vor, an dem
// ein Wollsack hängt. Füllstand: links stapeln sich die Wollsäcke, in der Mitte die bunten Stoffrollen, rechts Lederrollen, Federkörbe und
// Flachs, draußen füllt sich die Wäscheleine. Zeichen: ein Widder. Alles in Metern (Fußabdruck 5 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { FillStage } from '../../data/map';
import type { Anim } from '../models';
import {
  BLUE, BRONZE, bronzeMaterials, CREAM, hungCloth, innerWall, jar, ladder, latticeWindow, LIMESTONE, OCHRE, onSide, orthostats, PLASTER, plankDoor, plasterWall, post, RED, STONE_TONES, stripe, WOOD, WOOD_DARK, WOOD_LIGHT,
  type Body, type BronzeMaterials,
} from './bronze';
import { jung, ridgeRoll, thatch } from './jungstein';
import { hash01, type BauKit } from './kit';
import { PAINT_WHITE, SUN } from './krieger';
import { buildStore, sheaf, stocked, storeModel, type StoreSpec } from './lager';
import { litter } from './landbau';
import { hideRoll } from './leder';
import { frame, pick, range, shade, TAU, v3, type V } from './teile';
import { basket, paint, type UrzeitBuilder } from './urzeit';

const { lerp, clamp } = THREE.MathUtils;

const R = 4.95;
const H: Body = { x0: -3.95, x1: 3.95, z0: -3.6, z1: 0.55, top: 2.85 };
const POSTS = [-3.8, -1.32, 1.32, 3.8], ZC = (H.z0 + H.z1) / 2, FLOOR = 0.16;
const ROOF = { x: 4.5, z: 2.72, eave: 2.62, ridge: 6.0, half: 2.5 };
const LOFT = { x: 0.95, z: 1.15, y: 3.0, eave: 4.15, ridge: 5.15 };
const LINE = [v3(-4.25, 0, 1.75), v3(-1.5, 0, 3.55)];
const HOOK = v3(0, 4.45, 2.05);
const WOOL = [0xf8efdc, 0xefe2c8, 0xfdf6e6, 0xe2cfae, 0xc9a884];
const CLOTHS = [0xc4452e, 0x4a86a0, 0xe6ac42, 0xf4e6c8, 0x8a4a6e, 0x6f9a6c];

/** Umriss der Traufe gegen den Uhrzeigersinn, `s` = 0…1 rundum; vorn beginnend, mit gerundeten Ecken. */
function outline(q: number): [number, number] {
  const c = 0.75, a = ROOF.x - c, d = ROOF.z - c, arc = (c * Math.PI) / 2, L = 4 * (a + d) + 4 * arc;
  let s = (((q % 1) + 1) % 1) * L;
  for (const [cx, cz, dx, dz, len, ph] of [[-a, d, 1, 0, 2 * a, 0], [a, d, 0, -1, 2 * d, Math.PI / 2], [a, -d, -1, 0, 2 * a, Math.PI], [-a, -d, 0, 1, 2 * d, Math.PI * 1.5]] as const) {
    // gerade Seite, danach die Rundung zur nächsten
    if (s < len) return [cx + dx * s + Math.sin(ph) * c, cz + dz * s + Math.cos(ph) * c];
    s -= len;
    if (s < arc) { const w = ph + s / c; return [cx + dx * len + Math.sin(w) * c, cz + dz * len + Math.cos(w) * c]; }
    s -= arc;
  }
  return [-a, d + c];
}
const PERIM = 4 * (ROOF.x - 0.75 + ROOF.z - 0.75) + 1.5 * Math.PI;

function buildHouse(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t, x = jung(t);
  for (const side of ['back', 'left', 'right'] as const) onSide(b, H, side, (w) => {
    const holes = (side === 'back' ? [-2.5, 0, 2.5] : [-0.95, 0.95]).map((q) => ({ x: q, y: 1.7, w: 0.75, h: 0.55 }));
    plasterWall(b, m, w, H.top, holes, 1300 + w, 0xf5d7a4);
    orthostats(b, m, w, 0.85, 1310 + w);
    stripe(b, m, w, 0.98, 0.16, 0x9c5a34);
    holes.forEach((q, i) => latticeWindow(b, m, q, 1320 + i, OCHRE));
    if (side !== 'back') paint(t, 'ram', 0.66, (px, y) => v3(px, 1.95 + y, 0.012), () => v3(0, 0, 1), 0x8c4a2c);
  }, 0);
  for (const side of ['back', 'left', 'right'] as const) innerWall(b, m, H, side, 0, H.top + 0.1, 0xf4dcb0);
  // Boden aus Bohlen auf einer Schwelle aus Quadern
  const n = b.far ? 4 : 10;
  for (let i = 0; i < n; i++) b.block(m.stone, lerp(H.x0, H.x1, (i + 0.5) / n), 0.06, H.z1 + 0.02, (H.x1 - H.x0) / n - 0.014, 0.2, 0.5, pick(STONE_TONES, i + 1330), 'x', 0.12);
  const k = b.far ? 4 : 20;
  for (let i = 0; i < k; i++) b.block(m.wood, lerp(H.x0 + 0.3, H.x1 - 0.3, (i + 0.5) / k), FLOOR - 0.04, ZC, (H.x1 - H.x0 - 0.6) / k - 0.01, 0.08, H.z1 - H.z0 - 0.5, shade(WOOD_LIGHT, i + 1340, 0.12), 'z', 0.08);
  // Rote Pfosten, Rähm, Kopfbänder
  POSTS.forEach((px, i) => {
    post(b, m, px, H.z1 - 0.02, 0, H.top, 0.27, 1350 + i);
    for (const s of [-1, 1]) if (Math.abs(px + s * 0.6) < 3.9) b.beam(m.wood, v3(px + s * 0.1, H.top - 0.72, H.z1 - 0.02), v3(px + s * 0.62, H.top + 0.02, H.z1 - 0.02), 0.12, 0.12, shade(WOOD, i + s), { bevel: 0.2 });
  });
  b.block(m.wood, 0, H.top + 0.1, H.z1, H.x1 - H.x0 + 0.3, 0.24, 0.32, shade(WOOD, 3), 'x', 0.07);
  b.quad(m.wood, v3(H.x1, H.top + 0.04, H.z1), v3(H.x0, H.top + 0.04, H.z1), v3(H.x0, H.top + 0.04, H.z0), v3(H.x1, H.top + 0.04, H.z0), shade(WOOD_DARK, 4).multiplyScalar(0.8), 0.9);
  // Trennwände der Buchten
  for (const px of [-1.32, 1.32]) { const c = hi ? 6 : 2; for (let i = 0; i < c; i++) b.block(m.wood, px, FLOOR + ((i + 0.5) / c) * 1.7, ZC - 0.15, 0.08, 1.7 / c - 0.012, 3.3, shade(WOOD_LIGHT, i + px * 9 + 1360, 0.12), 'z', 0.1); b.block(m.wood, px, FLOOR + 1.76, ZC - 0.15, 0.14, 0.1, 3.35, shade(RED, px, 0.05), 'z', 0.15); }
  // Regal in der Mitte und rechts
  for (const [cx, w] of [[0, 2.5], [2.5, 2.0]] as const) { b.block(m.wood, cx, FLOOR + 1.28, -0.95, w, 0.07, 1.3, shade(WOOD, cx + 6), 'x', 0.1); for (const s of [-1, 1]) b.block(m.wood, cx + s * (w / 2 - 0.08), FLOOR + 0.63, -0.38, 0.1, 1.26, 0.1, shade(WOOD, s + cx), 'y', 0.12); }
  // Torflügel stehen offen
  for (const s of [-1, 1]) { plankDoor(b, m, v3(s * 1.36, 0.12, H.z1 + 0.16), s > 0 ? -1.2 : Math.PI + 1.2, 1.12, 2.35, BLUE, 1370 + s * 5); plankDoor(b, m, v3(s * 3.86, 0.12, H.z1 + 0.16), -Math.PI / 2 + s * 0.12, 1.12, 2.35, BLUE, 1380 + s * 5); }
  litter(t, x, 70, (i) => v3(lerp(-1.2, 1.2, hash01(i + 1390)), i % 2 ? FLOOR : 0.01, i % 2 ? lerp(-1, 0.4, hash01(i + 1391)) : lerp(0.9, 2.6, hash01(i + 1391))), 1395, 0.3);
}

function buildRoof(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t, x = jung(t);
  thatch(x, (s, k) => {
    const [px, pz] = outline(s / PERIM), q = clamp(k, -0.1, 1), rx = clamp(px, -ROOF.half, ROOF.half) * 0.98 + px * 0.02, sag = 0.16 * Math.sin(clamp(q, 0, 1) * Math.PI);
    return v3(lerp(px, rx, q) * (1 - sag * 0.1), lerp(ROOF.eave, ROOF.ridge, q) - sag, ZC + lerp(pz, pz * 0.02, q) * (1 - sag * 0.25));
  }, { S: PERIM, closed: true, courses: 9, run: 4.4, thick: 0.24, seed: 1400, density: 0.3, cell: 0.3 });
  ridgeRoll(x, (k) => v3(lerp(-ROOF.half - 0.3, ROOF.half + 0.3, k), ROOF.ridge + 0.17 + 0.1 * Math.pow(k * 2 - 1, 2), ZC), v3(0, 0, 1), 0.22, 7, 1410);
  // Widderhörner aus Holz an den Firstenden
  for (const s of [-1, 1]) for (const f of [-1, 1]) t.tube(m.wood, range(0, 1, hi ? 14 : 5).map((k) => { const a = k * 4.6, r = 0.3 * (1 - k * 0.62); return v3(s * (ROOF.half + 0.38 + 0.12 * k), ROOF.ridge + 0.42 + Math.sin(a + 0.6) * r, ZC + f * (0.32 - Math.cos(a + 0.6) * r)); }), (k) => 0.085 * (1 - k * 0.7), v3(1, 0, 0), shade(CREAM, s, 0.03), { sides: hi ? 8 : 4 });
  // Erker mit Heuluke
  const L = LOFT, face = (px: number) => lerp(L.ridge - 0.12, L.eave, Math.abs(px) / L.x);
  b.grid(m.plaster, [-L.x, -0.5, 0, 0.5, L.x], [0, 0.25, 0.8, 1], (px, k) => ({ p: v3(px, k < 0.9 ? L.y + (k / 0.8) * (L.eave - L.y) : face(px), L.z), uv: [px / 2.4, k * 0.8], c: new THREE.Color(PLASTER) }), { skip: (px, k) => Math.abs(px) < 0.5 && k < 0.8 && k > 0.25 });
  for (const s of [-1, 1]) { const q = [v3(s * L.x, L.y, L.z), v3(s * L.x, L.y, -0.4), v3(s * L.x, L.eave, -0.4), v3(s * L.x, L.eave, L.z)]; b.quad(m.plaster, ...(s > 0 ? q : [q[1], q[0], q[3], q[2]]) as [V, V, V, V], new THREE.Color(PLASTER), 2.4); }
  b.quad(m.wood, v3(-0.8, L.y, 0.2), v3(0.8, L.y, 0.2), v3(0.8, L.eave, 0.2), v3(-0.8, L.eave, 0.2), new THREE.Color(0x5a4030));
  b.quad(m.wood, v3(-0.8, L.y + 0.24, L.z), v3(0.8, L.y + 0.24, L.z), v3(0.8, L.y + 0.24, 0.2), v3(-0.8, L.y + 0.24, 0.2), shade(WOOD, 3), 0.9);
  for (const s of [-1, 1]) { b.block(m.wood, s * 0.55, L.y + 0.72, L.z + 0.02, 0.13, 1.0, 0.13, shade(RED, s, 0.05), 'y', 0.1); plankDoor(b, m, v3(s * 0.6, L.y + 0.28, L.z + 0.09), s > 0 ? -0.5 : Math.PI + 0.5, 0.5, 0.86, BLUE, 1420 + s); b.block(m.wood, s * (L.x - 0.04), L.y - 0.14, L.z - 0.3, 0.14, 0.18, 0.9, shade(WOOD, s), 'z', 0.12); }
  for (const y of [L.y + 0.02, L.eave + 0.03]) b.block(m.wood, 0, y, L.z + 0.03, L.x * 2 + 0.25, 0.16, 0.2, shade(RED, y, 0.04), 'x', 0.08);
  if (!b.far) paint(t, 'spiral', 0.42, (px, y) => v3(px, L.eave + 0.38 + y, L.z + 0.012), () => v3(0, 0, 1), 0x3f7389);
  for (const e of [-1, 1]) thatch(x, (s, k) => { const S = 2.6, z = e > 0 ? L.z + 0.42 - s : L.z + 0.42 - S + s; return v3(e * lerp(L.x + 0.32, 0.02, k), lerp(L.eave - 0.32, L.ridge, k), z); }, { S: 2.6, closed: false, courses: 4, run: 1.85, thick: 0.16, seed: 1430 + e, density: 0.35, cell: 0.26 });
  ridgeRoll(x, (k) => v3(0, L.ridge + 0.17, lerp(L.z + 0.46, L.z - 1.5, k)), v3(1, 0, 0), 0.14, 3, 1440);
  b.beam(m.wood, v3(0, HOOK.y + 0.12, 0.4), v3(0, HOOK.y + 0.12, HOOK.z + 0.18), 0.15, 0.17, shade(WOOD, 8), { bevel: 0.2 });
  b.block(m.bronze, 0, HOOK.y + 0.12, HOOK.z, 0.19, 0.22, 0.09, new THREE.Color(BRONZE), 'y', 0.1);
}

function buildFront(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b } = t;
  // Rampe
  b.quad(m.stone, v3(-1.1, 0.02, 1.75), v3(1.1, 0.02, 1.75), v3(1.1, FLOOR, H.z1 + 0.2), v3(-1.1, FLOOR, H.z1 + 0.2), shade(0xdcc49c, 3), 1);
  // Wäscheleine zwischen zwei Pfosten
  const [p, q] = LINE;
  for (const [i, a] of LINE.entries()) { b.block(m.wood, a.x, 0.95, a.z, 0.12, 1.95, 0.12, shade(RED, i, 0.05), 'y', 0.12); b.block(m.stone, a.x, 0.08, a.z, 0.34, 0.2, 0.34, shade(LIMESTONE, i), 'y', 0.12); }
  t.tube(m.wood, range(0, 1, t.hi ? 10 : 3).map((k) => p.clone().lerp(q, k).setY(1.86 - 0.12 * Math.sin(k * Math.PI))), 0.018, v3(0, 1, 0), new THREE.Color(0xe2bc84), { sides: 4 });
  // Spinnplatz: Bank, Krug, Leiter an der Wand
  b.block(m.wood, 2.55, 0.42, 2.95, 1.3, 0.09, 0.36, shade(WOOD_LIGHT, 5), 'x', 0.12); for (const s of [-1, 1]) b.block(m.wood, 2.55 + s * 0.48, 0.19, 2.95, 0.1, 0.4, 0.3, shade(RED, s), 'y', 0.1);
  jar(b, m, v3(4.15, 0, 1.75), 0.8, 1450, { band: BLUE });
  ladder(b, m, v3(H.x1 + 0.75, 0, -1.6), v3(H.x1 + 0.12, 2.5, -1.6), v3(0, 0, 1), 0.42, 1460);
}

/** Praller Wollsack mit zugebundenem Hals; Ursprung = Mitte unten, liegt mit `turn` auf der Seite. */
export function woolSack(t: UrzeitBuilder, r: number, h: number, seed: number) {
  const { b, m, hi } = t, c = shade(WOOL[Math.floor(hash01(seed) * 4)], seed, 0.04);
  b.blob(m.hide, v3(0, h * 0.42, 0), r, h * 0.44, r, c, seed, 0.78, 0.05, hi ? 14 : 5, hi ? 9 : 2);
  if (!hi) return;
  b.lathe(m.hide, [[r * 0.36, h * 0.78], [r * 0.16, h * 0.86], [r * 0.3, h], [r * 0.1, h * 0.97], [0.001, h * 0.96]], 12, (_a, k) => (k > 2 ? new THREE.Color(0xfffaf0) : c));
  t.coil(v3(0, h * 0.86, 0), v3(0, 1, 0), r * 0.18, 2, 0.013, seed);
}
/** Stoffrolle entlang Z, vorn sieht man die Wicklung. */
function clothRoll(t: UrzeitBuilder, at: V, r: number, len: number, seed: number) {
  const { b, m, hi } = t, c = shade(CLOTHS[Math.floor(hash01(seed) * CLOTHS.length)], seed, 0.06), c2 = c.clone().lerp(new THREE.Color(0xffffff), 0.45);
  b.within(frame(at, 0, Math.PI / 2), () => {
    b.lathe(m.hide, [[r, -len], [r, 0], [r * 0.9, 0.012], [0.001, 0.005]], hi ? 14 : 18, (_a, k) => (k > 2 ? c.clone().multiplyScalar(0.7) : c), 0.4);
    if (!hi) return;
    b.lathe(m.hide, [[r + 0.004, -0.16], [r + 0.004, -0.1]], 14, () => c2);
    t.tube(m.hide, range(0, 1, 22).map((k) => v3(Math.cos(k * 15) * r * (0.12 + k * 0.76), 0.012, Math.sin(k * 15) * r * (0.12 + k * 0.76))), 0.007, v3(0, 1, 0), c2, { sides: 3 });
  });
}

function buildStock(t: UrzeitBuilder, m: BronzeMaterials, fill: number) {
  const { b, hi } = t, y = FLOOR;
  // Links: Wollsäcke, vier Lagen hoch
  const cols = 3, deep = hi ? 3 : 2, layers = 4, sacks = stocked(cols * deep * layers, fill);
  for (let i = 0; i < sacks; i++) {
    const per = cols * deep, j = Math.floor(i / per), q = i % per, c = q % cols, d = Math.floor(q / cols), s = 1500 + i * 7;
    b.within(frame(v3(-3.28 + c * 0.74 + (j % 2) * 0.06, y + j * 0.5, 0.0 - d * 0.85 - (hash01(s + 1) * 0.1)), hash01(s) * 3), () => woolSack(t, 0.4, 0.68, s));
  }
  // Mitte unten: Stoffrollen als Stapel, darüber auf dem Bord kleinere, vorn hängende Bahnen
  const r = hi ? 0.135 : 0.2, n0 = Math.floor(2.3 / (r * 2)), rolls: Array<[number, number]> = [];
  for (let j = 0; j < (hi ? 4 : 3); j++) for (let i = 0; i < n0 - (j % 2); i++) rolls.push([-1.15 + r + i * (2.3 - r * 2) / (n0 - 1) + (j % 2) * r, y + r + j * r * 1.76]);
  for (let i = 0; i < stocked(rolls.length, Math.min(1, fill * 1.4)); i++) clothRoll(t, v3(rolls[i][0], rolls[i][1], -0.12 - hash01(i + 1600) * 0.12), r * 0.97, 1.3, 1600 + i * 3);
  const up = stocked(hi ? 15 : 7, Math.max(0, fill * 1.7 - 0.7)), un = hi ? 8 : 4;
  for (let i = 0; i < up; i++) { const j = i >= un ? 1 : 0, ur = hi ? 0.13 : 0.26; clothRoll(t, v3(-1.02 + (i - j * un + j * 0.5) * (2.04 / (un - 1)), y + 1.32 + ur + j * ur * 1.75, -0.36), ur * 0.96, 1.0, 1700 + i * 3); }
  // Rechts: Lederrollen, darauf Flachs, auf dem Bord Federkörbe
  const hides = stocked(hi ? 15 : 6, Math.min(1, fill * 1.3)), hn = hi ? 5 : 3, hr = hi ? 0.17 : 0.28;
  for (let i = 0; i < hides; i++) { const j = Math.floor(i / hn); hideRoll(t, frame(v3(2.5 + (hash01(i + 1800) - 0.5) * 0.08, y + j * hr * 1.8, 0.1 - (i % hn) * hr * 2.02 - (j % 2) * hr)), 1.75, hr, [0xcf9258, 0xa8643a, 0xe0b078, 0x8a4c2c][i % 4], 1800 + i); }
  const tubs = stocked(hi ? 6 : 4, Math.max(0, fill * 1.5 - 0.5));
  for (let i = 0; i < tubs; i++) b.within(frame(v3(1.82 + (i % 3) * 0.66, y + 1.32, -0.6 - Math.floor(i / 3) * 0.62), i), () => {
    basket(t, 0.27, 0.4, 1850 + i, false, 0xf6efe0, false);
    b.blob(t.m.hide, v3(0, 0.4, 0), 0.24, 0.14, 0.24, new THREE.Color(0xfbf5e6), i, 0.9, 0.12, 10, 6);
    if (hi) for (let k = 0; k < 34; k++) { const a = hash01(k + i * 40) * TAU, q = Math.sqrt(hash01(k + i * 40 + 0.5)) * 0.22; t.blade(t.m.hide, v3(Math.sin(a) * q, 0.45, Math.cos(a) * q), v3(Math.sin(a) * q * 3, 1, Math.cos(a) * q * 3).normalize(), 0.16 + hash01(k) * 0.12, 0.05, v3(Math.sin(a), 0.3, Math.cos(a)), shade([0xffffff, 0xf0e4cc, 0xc9a884, 0x8fa8b0][k % 4], k, 0.06), 0.9, 1.05); }
  });
  // Flachsbündel stehen vorn an den Pfosten, erst wenn die Buchten sich füllen
  const flax = [v3(1.75, y, 0.3), v3(3.35, y, 0.3), v3(-3.5, y, 0.42), v3(-1.7, y, 0.42), v3(2.1, y, 0.42), v3(3.0, y, 0.42)];
  for (let i = 0; i < stocked(flax.length, Math.max(0, fill * 1.5 - 0.5)); i++) b.within(frame(flax[i], i, 0.06), () => sheaf(t, 1.15, 0.13, 1900 + i * 7, { plume: true, blades: 26, ties: [0.45] }));
  // Heuluke: Garben und ein Sack
  for (let i = 0; i < stocked(4, Math.max(0, fill * 2 - 1)); i++) b.within(frame(v3(-0.36 + i * 0.24, LOFT.y + 0.36 + (i % 2) * 0.2, LOFT.z - 0.05), 0, Math.PI / 2), () => t.b.within(frame(v3(0, -0.7, 0)), () => sheaf(t, 0.75, 0.12, 1950 + i * 7, { cut: true, blades: 16, ties: [0.8] })));
  // Leine im Hof: gefärbte Bahnen
  const [p, q] = LINE, ry = Math.atan2(-(q.z - p.z), q.x - p.x), hung = stocked(4, fill);
  for (let i = 0; i < hung; i++) { const k = (i + 0.72) / 4.45; b.within(frame(p.clone().lerp(q, k).setY(1.86 - 0.12 * Math.sin(k * Math.PI)), ry), () => hungCloth(b, m, v3(0, 0, 0.02), 0.62, 1.15 + (i % 2) * 0.15, CLOTHS[(i * 2 + 1) % 6], 1980 + i)); }
}

/** Beschreibung je Baukasten: Die Bronzezeit-Texturen hängen am Baukasten, der Lager-Rahmen kennt nur die der Urzeit. */
const spec = (kit: BauKit): StoreSpec => ({
  key: 'scheune', R, sign: v3(3.9, 0, 2.55), signH: 3.0, style: { ground: 0x3f7389, motif: 'ram', ink: PAINT_WHITE, trim: SUN }, torches: [v3(-1.15, 0, 4.0), v3(1.35, 0, 4.1)],
  free: (x, z) => !(Math.abs(x) < 4.3 && z < 1.0) && Math.abs(x) > 1.0 && !(x < -1.3 && z > 1.4),
  parts: (t) => { const m = bronzeMaterials(kit, !t.hi); buildHouse(t, m); buildRoof(t, m); buildFront(t, m); },
  stock: (t, fill) => buildStock(t, bronzeMaterials(kit, !t.hi), fill),
  // Wollknäuel mit Widderhörnern
  emblem: (t) => {
    const { b, m, hi } = t;
    b.blob(m.hide, v3(0, 0.3, 0), 0.3, 0.27, 0.28, new THREE.Color(0xfbf3e2), 3, 1, 0.04, 14, 9);
    if (hi) for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - ((i + 0.5) / 26) * 2, f = Math.sqrt(1 - y * y); b.blob(m.hide, v3(Math.sin(a) * f * 0.25, 0.3 + y * 0.22, Math.cos(a) * f * 0.24), 0.085, 0.08, 0.085, shade(0xfbf3e2, i, 0.05), i, 1, 0.05, 7, 5); }
    for (const s of [-1, 1]) t.tube(m.wood, range(0, 1, hi ? 16 : 6).map((k) => { const a = k * 5.4 + 0.9, r = 0.21 * (1 - k * 0.6); return v3(s * (0.36 + 0.1 * k - Math.cos(a) * r * 0.5), 0.36 + Math.sin(a) * r, 0.06 + Math.cos(a) * r * 0.8); }), (k) => 0.062 * (1 - k * 0.72), v3(1, 0, 0), new THREE.Color(0xc98f4c), { sides: hi ? 8 : 4 });
  },
  moving: [{
    name: 'wollsack', at: HOOK,
    build: (t) => {
      t.tube(t.m.rope, [v3(0, 0.05, 0), v3(0, -0.95, 0)], 0.02, v3(1, 0, 0), new THREE.Color(0xe2bc84), { sides: 5 });
      t.b.within(frame(v3(0, -1.75, 0)), () => woolSack(t, 0.4, 0.85, 1990));
    },
    move: (o, t) => { o.rotation.set(0.05 * Math.sin(t * 1.1), 0.3 * Math.sin(t * 0.33), 0.06 * Math.sin(t * 1.25 + 1)); },
  }],
});

const specs = new WeakMap<BauKit, StoreSpec>();
const specOf = (kit: BauKit) => { let s = specs.get(kit); if (!s) specs.set(kit, (s = spec(kit))); return s; };

export const scheuneModel = (kit: BauKit, far = false, fill: FillStage = 100): THREE.Group => storeModel(kit, far, specOf(kit), fill);
/** Scheune fürs Spiel; `fill` = Füllstand in Prozent. */
export const buildScheune = (kit: BauKit, daylight: DaylightState, anims: Anim[], _tier?: number, _age?: number, fill?: FillStage): THREE.Group => buildStore(kit, daylight, anims, specOf(kit), fill);
