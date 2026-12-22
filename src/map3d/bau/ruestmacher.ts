// Rüstmacher (Epoche 2, s_armorer): bemaltes Lehmhaus mit tiefem Strohvordach, darunter die Nähbank. Vorn stehen drei fertige Rüstungen auf
// Ständern: Knochenplättchen mit Eberzahnhelm, bemaltes Leder mit Geweihhelm, Fellweste mit Federkamm. Links spannt eine Haut im Rahmen,
// Häute trocknen über der Stange; rechts wird Leder im heißen Wasser gehärtet. Alles in Metern (Fußabdruck 4 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { addSoftSmoke } from './effekte';
import { daubDots, daubSpiral, daubStripe, daubWall, doorFrame, flatWall, lashing, log, OCHRE as RED, POLE, pot, ridgeRoll, SPLIT, thatch, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { shield } from './krieger';
import { armorStand, cuirass, helmet, hideRoll, hungHide, LEATHER, stretchFrame } from './leder';
import { frame, pol, range, shade, soft, v3 } from './teile';
import { basket, BONE, dressYard, fireEffects, fireplace, peeled, ROPE, seat, yard, type UrzeitBuilder } from './urzeit';
import { buildWorkYard, yardModel, type WorkYard } from './werkhof';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 3.9;
const rim = (a: number) => 3.64 + 0.11 * Math.sin(a * 5 + 3) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 881) - 0.5) * 0.32;
const X = v3(1, 0, 0), Z = v3(0, 0, 1);
/** Haus: Wände, First, Traufen; das Dach reicht vorn als Vordach bis `eaveF`. */
const H = { x0: -1.6, x1: 1.75, z0: -2.95, z1: -1.05, ridge: -2.0, top: 3.45, eaveF: 0.25, yF: 1.86, eaveB: -3.3, yB: 1.8 }, CX = (H.x0 + H.x1) / 2;
/** Unterkante des Dachs an der Tiefe `z`. */
const under = (z: number) => (z > H.ridge ? lerp(H.top, H.yF, (z - H.ridge) / (H.eaveF - H.ridge)) : lerp(H.top, H.yB, (H.ridge - z) / (H.ridge - H.eaveB)));
const FIRE = v3(2.75, 0, 0.15), FIRE_R = 0.33, LINE = { a: v3(-3.3, 0, 0.85), b: v3(-2.0, 0, 2.75), h: 1.72 }, LINE_RY = Math.atan2(-(LINE.b.z - LINE.a.z), LINE.b.x - LINE.a.x);

function buildHouse(t: UrzeitBuilder, x: Ctx) {
  const { b, hi } = t, front = flatWall(v3(H.x0, 0, H.z1), v3(H.x1, 0, H.z1)), W = H.x1 - H.x0, D = H.z1 - H.z0, door = { s: 2.4, y: 0.05, w: 0.92, h: 1.7, door: true }, win = { s: 0.72, y: 0.98, w: 0.5, h: 0.44 };
  const off = (s: number) => [door, win].some((q) => Math.abs(s - q.s) < q.w / 2 + 0.16), tint = 0xf6d5a2;
  daubWall(x, front, { s0: 0, s1: W, top: under(H.z1) - 0.03, seed: 97000, tint, holes: [door, win], dado: [0.34, RED], cell: 0.3 });
  doorFrame(x, front, door, 97010, 0.095);
  daubStripe(x, front, 0.1, W - 0.1, 0.56, 0.05, 0x5a3626, off, 0.07, 0.26); daubStripe(x, front, 0.1, W - 0.1, 1.95, 0.05, RED); daubDots(x, front, 0.15, W - 0.15, 2.07, 0.03, 0.17, 0x5a3626);
  const back = flatWall(v3(H.x1, 0, H.z0), v3(H.x0, 0, H.z0)), right = flatWall(v3(H.x1, 0, H.z1), v3(H.x1, 0, H.z0)), left = flatWall(v3(H.x0, 0, H.z0), v3(H.x0, 0, H.z1));
  daubWall(x, back, { s0: 0, s1: W, top: under(H.z0) - 0.03, seed: 97020, tint, dado: [0.34, RED], posts: 1.1, cell: 0.34, bare: [{ s: 2.5, y: 0.8, rs: 0.36, ry: 0.34 }] });
  daubWall(x, right, { s0: 0, s1: D, top: (s) => under(H.z1 - s) - 0.05, seed: 97030, tint, dado: [0.34, RED], cell: 0.3, holes: [{ s: D * 0.5, y: 1.0, w: 0.44, h: 0.44 }] });
  daubWall(x, left, { s0: 0, s1: D, top: (s) => under(H.z0 + s) - 0.05, seed: 97040, tint, dado: [0.34, RED], cell: 0.3 });
  daubSpiral(x, left, D * 0.5, 1.15, 0.42, RED); daubSpiral(x, left, D * 0.5, 2.3, 0.22, 0x5a3626, { dir: -1 }); daubStripe(x, right, 0.1, D - 0.1, 1.75, 0.05, RED, undefined, 0.07, 0.26);
  for (const px of [H.x0, H.x1]) for (const z of [H.z0, H.z1]) log(x, v3(px, -0.05, z), v3(px, under(z) - 0.05, z), 0.13, 0.11, POLE, 97050 + px * 3 + z, 0.01, 'none');
  // Vordach auf vier Pfosten
  const pz = 0.0;
  for (const [i, px] of [H.x0, -0.45, 0.62, H.x1].entries()) {
    log(x, v3(px, -0.05, pz), v3(px, under(pz) - 0.12, pz), 0.1, 0.085, POLE, 97060 + i, 0.012); lashing(x, v3(px, under(pz) - 0.16, pz), X, 0.115, 97070 + i, 5);
    for (let k = 0; k < (hi ? 5 : 2); k++) t.pebble(pol(k * 1.26, 0.16, 0.05).add(v3(px, 0, pz)), 0.11, 0.08, 0.1, 97080 + k + i * 6);
  }
  const L = W + 0.7, xa = CX - L / 2, sag = (s: number) => -0.06 * Math.sin((s / L) * Math.PI);
  log(x, v3(xa + 0.08, under(pz) - 0.1, pz), v3(xa + L - 0.08, under(pz) - 0.08, pz), 0.08, 0.075, POLE, 97090, 0.008, 'both');
  for (let i = 0; i < (hi ? 8 : 0); i++) { const px = lerp(xa + 0.15, xa + L - 0.15, i / 7); log(x, v3(px, under(H.eaveF + 0.03) - 0.05, H.eaveF + 0.03), v3(px, H.top - 0.05, H.ridge), 0.045, 0.04, POLE, 97100 + i, 0.006, 'both'); }
  const o = { S: L, closed: false, density: 0.5, cell: 0.24, thick: 0.18 };
  thatch(x, (s, k) => v3(xa + s, lerp(H.yF, H.top, k) + sag(s), lerp(H.eaveF, H.ridge, k)), { ...o, courses: 6, run: 2.75, seed: 97200 });
  thatch(x, (s, k) => v3(xa + L - s, lerp(H.yB, H.top, k) + sag(s), lerp(H.eaveB, H.ridge, k)), { ...o, courses: 5, run: 2.1, seed: 97300 });
  ridgeRoll(x, (k) => v3(lerp(xa - 0.1, xa + L + 0.1, k), H.top + 0.2 - 0.06 * Math.sin(k * Math.PI), H.ridge), Z, 0.15, 4, 97400);
  // Schilde an der Wand zwischen Fenster und Tür, einer am Pfosten
  b.within(frame(front(1.52, 1.42, 0.1), 0, -0.05), () => shield(t, 0.31, 1, 97410, false));
  b.within(frame(front(1.52, 0.72, 0.1), 0, -0.05), () => shield(t, 0.25, 3, 97411, false));
}

/** Nähbank unter dem Vordach: zugeschnittenes Leder, Nadeln, Garn, Knochenplättchen; daneben Lederrollen. */
function buildBench(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  b.within(frame(v3(-0.98, 0, -0.42), 0.0), () => {
    for (const s of [-1, 1]) for (const f of [-1, 1]) log(x, v3(s * 0.46, 0, f * 0.22), v3(s * 0.42, 0.68, f * 0.17), 0.045, 0.04, POLE, 97500 + s * 3 + f, 0.005, 'none');
    for (const z of [-1, 1]) b.block(m.wood, 0, 0.71, z * 0.14, 1.12, 0.06, 0.27, shade(SPLIT, 97505 + z, 0.1), 'x', 0.12);
    b.grid(m.hide, range(-0.3, 0.3, hi ? 9 : 1), hi ? [0.36, 0.3, 0.27, 0, -0.2] : [0.3, -0.2], (px, z) => ({ p: v3(px - 0.12 + (hi ? 0.03 * Math.sin(z * 14) : 0), z > 0.28 ? 0.745 - (z - 0.28) * 2.6 : 0.747 + (hi ? 0.006 * Math.sin(px * 16) : 0), Math.min(z, 0.295)), uv: [px, z], c: shade(0xd8924e, 1) }));
    if (hi) for (let i = 0; i < 10; i++) t.tube(m.rope, [v3(-0.36 + i * 0.05, 0.752, 0.2), v3(-0.345 + i * 0.05, 0.76, 0.17), v3(-0.33 + i * 0.05, 0.752, 0.14)], 0.005, X, new THREE.Color(0xfff0d2), { sides: 3 });
    for (let i = 0; i < 2; i++) { b.blob(m.rope, v3(0.27 + i * 0.14, 0.785, -0.14 + i * 0.05), 0.055, 0.045, 0.055, shade(i ? RED : ROPE, i), i, 1, 0.02, 12, 8); }
    pot(x, 'bowl', 'cream', v3(0.42, 0.74, 0.15), 0.1, 97510);
    if (hi) { for (let i = 0; i < 12; i++) b.within(frame(v3(0.42 + Math.sin(i * 2.4) * 0.05, 0.815 + (i % 3) * 0.008, 0.15 + Math.cos(i * 2.4) * 0.05), i, 0.3), () => b.block(m.stone, 0, 0, 0, 0.034, 0.008, 0.05, shade(BONE, i, 0.1), 'z', 0.2)); for (let i = 0; i < 3; i++) t.tube(m.stone, [v3(0.18 + i * 0.03, 0.75, 0.2), v3(0.2 + i * 0.035, 0.755, 0.06)], (k) => 0.007 * (1 - k * 0.8), X, new THREE.Color(BONE), { sides: 5 }); }
  });
  t.log(v3(-0.98, -0.03, 0.42), v3(-0.98, 0.4, 0.42), 0.17, 0.16, { mat: m.wood, tint: peeled(97520), seed: 97520, seg: 14, rings: 3, bend: 0 });
  for (const [i, [px, y, z]] of ([[0.1, 0, -0.62], [0.1, 0, -0.34], [0.1, 0.23, -0.48]] as const).entries()) hideRoll(t, frame(v3(px, y, z), (hash01(i) - 0.5) * 0.1), 0.82, 0.14, LEATHER[i % 4], 97530 + i);
}

/** Drei fertige Rüstungen im Halbkreis vor dem Haus, Schilde lehnen daran. */
function buildStands(t: UrzeitBuilder, x: Ctx) {
  const { b } = t;
  armorStand(t, x, v3(0.35, 0, 1.75), 0.0, 'bone', 'tusk', 97600);
  armorStand(t, x, v3(1.55, 0, 1.45), 0.3, 'painted', 'horned', 97700);
  armorStand(t, x, v3(-0.85, 0, 1.55), -0.25, 'fur', 'crest', 97800);
  b.within(frame(v3(0.95, 0.34, 2.05), 0.2, -0.32), () => shield(t, 0.35, 0, 97610)); log(x, v3(0.95, 0, 1.6), v3(0.95, 0.5, 1.95), 0.025, 0.022, POLE, 97611, 0);
  b.within(frame(v3(-0.25, 0.32, 2.05), -0.15, -0.32), () => shield(t, 0.33, 2, 97612)); log(x, v3(-0.25, 0, 1.6), v3(-0.25, 0.46, 1.95), 0.025, 0.022, POLE, 97613, 0);
  // Werkbock vorn links: roher Panzer in Arbeit, zwei Helme
  b.within(frame(v3(-0.55, 0, 3.0), 0.12), () => {
    for (const s of [-1, 1]) for (const f of [-1, 1]) log(x, v3(s * 0.4, 0, f * 0.16), v3(s * 0.36, 0.42, f * 0.1), 0.036, 0.032, POLE, 97650 + s * 3 + f, 0.005, 'none');
    b.block(t.m.wood, 0, 0.45, 0, 1.02, 0.06, 0.34, shade(SPLIT, 97655, 0.1), 'x', 0.12);
    b.within(frame(v3(-0.28, 0.485, 0), 0.3), () => helmet(t, 'cap', 97656)); b.within(frame(v3(0.22, 0.485, 0), -0.2), () => helmet(t, 'tusk', 97657));
  });
}

function buildHides(t: UrzeitBuilder, x: Ctx) {
  stretchFrame(t, x, v3(-2.55, 0, -0.95), -0.5, 1.35, 1.85, [0xe2b078, 0xd29a60, 0xf2cf9c], 97850);
  // Stange auf zwei Gabeln, die Häute darüber sind bewegte Teile
  const dir = LINE.b.clone().sub(LINE.a).normalize();
  for (const [i, p] of [LINE.a, LINE.b].entries()) { log(x, p.clone().setY(-0.05), p.clone().setY(LINE.h - 0.06), 0.06, 0.05, POLE, 97870 + i, 0.01, 'none'); for (const s of [-1, 1]) log(x, p.clone().setY(LINE.h - 0.12), p.clone().setY(LINE.h + 0.12).add(v3(-dir.z * s * 0.11, 0, dir.x * s * 0.11)), 0.035, 0.028, POLE, 97874 + i * 2 + s, 0.004); for (let k = 0; k < 4; k++) t.pebble(pol(k * 1.57, 0.13, 0.04).add(p), 0.09, 0.07, 0.08, 97880 + k + i * 5); }
  log(x, LINE.a.clone().setY(LINE.h).addScaledVector(dir, -0.22), LINE.b.clone().setY(LINE.h).addScaledVector(dir, 0.22), 0.042, 0.038, POLE, 97890, 0.006, 'both');
}
const HIDES: Array<[number, [number, number, number]]> = [[0.2, [0xc78552, 0xf5e3c4, 0x8f5732]], [0.5, [0xb7a590, 0xefe3cc, 0x84705e]], [0.8, [0xd9a066, 0xb97a48, 0xf0cf9c]]];

/** Härten: großer Topf über dem Feuer, darin ein Panzer, ein fertiger trocknet auf dem Klotz. */
function buildHardening(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  fireplace(t, FIRE, FIRE_R, 97900, 50);
  b.within(frame(FIRE), () => {
    for (let i = 0; i < 3; i++) b.within(frame(pol(i * 2.09 + 0.5, 0.21, 0.1)), () => t.pebble(v3(0, 0, 0), 0.1, 0.13, 0.1, 97910 + i));
    pot(x, 'kumpf', 'brown', v3(0, 0.2, 0), 0.52, 97915);
    b.within(frame(v3(0, 0.62, 0)), () => b.lathe(m.stone, [[0.21, 0], [0.001, 0.006]], 18, () => new THREE.Color(0x9c7048)));
    b.within(frame(v3(0.06, 0.64, 0.02), 0.5, 0.2, 0.5), () => b.blob(m.hide, v3(0, 0, 0), 0.13, 0.05, 0.1, new THREE.Color(0xb0703e), 97916, 0.7, hi ? 0.06 : 0, 10, 6));
    t.log(v3(-0.05, 0.4, -0.05), v3(-0.2, 1.05, -0.24), 0.02, 0.018, { mat: m.wood, tint: peeled(97917), seed: 97917, seg: 7, rings: 3 });
  });
  // Trockenklotz mit gehärtetem Panzer
  b.within(frame(v3(3.1, 0, -0.95), 0.5), () => { t.log(v3(0, -0.03, 0), v3(0, 0.42, 0), 0.25, 0.23, { mat: m.wood, tint: peeled(97920), seed: 97920, seg: 16, rings: 3, bend: 0 }); b.within(frame(v3(0, -0.13, 0)), () => cuirass(t, 'plain', 97925)); });
  b.within(frame(v3(3.05, 0, 0.95)), () => { basket(t, 0.2, 0.24, 97930, false, BONE); if (hi) for (let i = 0; i < 26; i++) b.within(frame(v3(Math.sin(i * 2.4) * Math.sqrt(i / 26) * 0.16, 0.2 + (i % 4) * 0.012, Math.cos(i * 2.4) * Math.sqrt(i / 26) * 0.16), i, (hash01(i) - 0.5) * 0.8), () => b.block(m.stone, 0, 0, 0, 0.055, 0.012, 0.08, shade(BONE, i, 0.1), 'z', 0.2)); });
  pot(x, 'amphora', 'band', v3(2.25, 0, -0.55), 0.68, 97940, { handles: 2 });
}

const YARD: WorkYard = {
  key: 'ruestmacher-1', distance: 42, seed: 98000, motif: 'vest', sign: v3(2.55, 0, 2.35), signH: 2.85, torches: [v3(-1.55, 0, 3.2), v3(3.45, 0, 1.55)],
  fill: (t, x) => {
    const worn = new THREE.Color(0xe6cda0);
    yard(t, R, rim, (px, z, c) => { c.lerp(worn, 0.45 * (1 - smoothstep(Math.hypot((px - 0.35) * 0.7, z - 1.7), 0.6, 1.9))); return 1.15; });
    buildHouse(t, x); buildBench(t, x); buildStands(t, x); buildHides(t, x); buildHardening(t, x);
    seat(t, v3(1.95, 0, 3.05), 0.5, 0.8, 0.15, 97990);
    dressYard(t, R, rim, 50, 55, (px, z) => Math.hypot(px, z) < R - 0.1 && !(px > H.x0 - 0.2 && px < H.x1 + 0.2 && z < 0.1 && z > H.z0 - 0.2));
  },
  moving: HIDES.map(([k, tones], i) => ({
    name: `haut${i}`, at: LINE.a.clone().lerp(LINE.b, k).setY(LINE.h), ry: LINE_RY,
    build: (t) => hungHide(t, 0.05, 0.33, 0.78, tones, 97960 + i * 7, 420),
    move: (o, t) => { o.rotation.x = 0.07 * Math.sin(t * 1.3 + i * 1.1) + 0.025 * Math.sin(t * 3.1 + i); },
  })),
};

export const ruestmacherModel = (kit: BauKit, far = false): THREE.Group => yardModel(kit, far, YARD);
/** Rüstmacher fürs Spiel, dazu Feuer und Dampf über dem Härtetopf. */
export function buildRuestmacher(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildWorkYard(kit, daylight, anims, YARD);
  fireEffects(g, daylight, anims, FIRE, FIRE_R, 97900, { intensity: 6, range: 7 });
  addSoftSmoke(g, daylight, anims, FIRE.clone().setY(0.72), { opacity: 0.5, size: 0.75, height: 1.9 });
  return g;
}
