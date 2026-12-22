// Steinmetz (Epoche 2, s_mason): offene Werkhalle mit Strohdach, davor die große Arbeit im Freien. Links steht ein T-Pfeiler mit
// herausgehauenem Fuchs im Gerüst, rechts ein Schwellenstein mit Spiralen. In der Mitte läuft der Steinbohrer: Der Bogen geht hin und her
// und dreht den Bohrstab. Unter dem Dach: Werktisch, Regal mit polierten Beilen, Schleifstein und Mühlen.
// Alles in Metern (Fußabdruck 4,5 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { blockStack, carvedSpiral, chips, ladder, LIME, maul, relief, stoneBlock } from './fels';
import { jung, lashing, log, OCHRE as RED, POLE, pot, ridgeRoll, SPLIT, thatch, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, flicker, torch, torchFlames } from './krieger';
import { ropeCoil, torchGlow } from './lager';
import { frame, range, shade, soft, TAU, v3, type V } from './teile';
import { basket, dressYard, flatStone, peeled, seat, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 4.4;
const rim = (a: number) => 4.15 + 0.12 * Math.sin(a * 5 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 751) - 0.5) * 0.35;
const Z = v3(0, 0, 1), Y = v3(0, 1, 0);
/** Halle: halbe Breite, Tiefe vorn/hinten, Traufen, First. */
const H = { w: 2.15, z0: -3.15, z1: -0.65, ridge: -1.95, back: 1.75, front: 2.05, top: 3.35 };
const DRILL = v3(0.35, 0, 1.75), SIGN = v3(-3.3, 0, 2.15), TORCHES = [v3(-1.6, 0, 3.55), v3(3.3, 0, -0.35)];

function buildHall(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, S = H.w * 2 + 0.9, half = S / 2;
  for (const s of [-1, 0, 1]) {
    log(x, v3(s * H.w, -0.05, H.z1), v3(s * H.w, H.front, H.z1), 0.12, 0.1, POLE, 75000 + s, 0.012); log(x, v3(s * H.w, -0.05, H.z0), v3(s * H.w, H.back, H.z0), 0.11, 0.09, POLE, 75004 + s, 0.012);
    if (s) log(x, v3(s * H.w, -0.05, H.ridge), v3(s * H.w, H.top - 0.12, H.ridge), 0.12, 0.09, POLE, 75008 + s, 0.012);
    for (const [z, y] of [[H.z1, H.front], [H.z0, H.back]] as const) lashing(x, v3(s * H.w, y - 0.03, z), v3(1, 0, 0), 0.13, 75012 + s + z, 5);
    log(x, v3(s * H.w, H.front - 0.42, H.z1 + 0.45), v3(s * H.w, H.top + 0.02, H.ridge), 0.06, 0.05, POLE, 75020 + s, 0.008, 'both'); log(x, v3(s * H.w, H.back - 0.36, H.z0 - 0.35), v3(s * H.w, H.top + 0.02, H.ridge), 0.06, 0.05, POLE, 75024 + s, 0.008, 'both');
    if (s) for (const z of [H.z1, H.z0]) for (let i = 0; i < 4; i++) t.pebble(v3(s * H.w + Math.sin(i * 1.57) * 0.19, 0.05, z + Math.cos(i * 1.57) * 0.19), 0.12, 0.09, 0.11, 75030 + i + z * 3);
  }
  for (const [y, z] of [[H.front, H.z1], [H.back, H.z0], [H.top - 0.14, H.ridge]] as const) log(x, v3(-half + 0.1, y, z), v3(half - 0.1, y + 0.02, z), 0.09, 0.08, POLE, 75040 + z, 0.008, 'both');
  const sag = (s: number) => -0.07 * Math.sin((s / S) * Math.PI), o = { S, closed: false, courses: 5, run: 2.1, thick: 0.18, density: 0.45, cell: 0.24 };
  thatch(x, (s, k) => v3(-half + s, lerp(H.front - 0.36, H.top + 0.1, k) + sag(s), lerp(H.z1 + 0.62, H.ridge, k)), { ...o, seed: 75100 });
  thatch(x, (s, k) => v3(half - s, lerp(H.back - 0.3, H.top + 0.1, k) + sag(s), lerp(H.z0 - 0.5, H.ridge, k)), { ...o, seed: 75200 });
  ridgeRoll(x, (k) => v3(lerp(-half - 0.12, half + 0.12, k), H.top + 0.27 - 0.07 * Math.sin(k * Math.PI), H.ridge), Z, 0.15, 4, 75300);
  // Rückwand: niedrige Bruchsteinmauer aus Blöcken
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) stoneBlock(t, frame(v3(-1.83 + i * 0.61 + (j ? 0.08 : 0), 0.24 + j * 0.42, H.z0 + 0.05), (hash01(i + j * 9) - 0.5) * 0.12), 0.6, 0.43, 0.36, shade(LIME[(i + j * 2) % 4], i + j * 9, 0.08), 75400 + i + j * 9, { rough: 0.045, round: 0.05, cell: 0.3 });
  // Regal mit polierten Beilen und Schalen
  for (const y of [1.12, 1.48]) b.block(m.wood, 0, y, H.z0 + 0.12, H.w * 2, 0.05, 0.34, shade(SPLIT, y * 9, 0.1), 'x', 0.12);
  const JADE = [0x7fa088, 0x9aa88c, 0x6f8f86, 0xb4b096];
  for (let i = 0; i < 8; i++) b.within(frame(v3(-1.8 + i * 0.27, 1.15, H.z0 + 0.13), 0, 0.1), () => b.lathe(m.stone, [[0.03, 0], [0.055, 0.02], [0.07, 0.13], [0.05, 0.22], [0.012, 0.26]].map(([r, y]) => [r, y]), 12, () => shade(JADE[i % 4], i, 0.08)));
  pot(x, 'bowl', 'red', v3(0.7, 1.145, H.z0 + 0.14), 0.13, 75450); pot(x, 'jug', 'wave', v3(1.15, 1.145, H.z0 + 0.14), 0.3, 75451, { handles: 1 }); pot(x, 'kumpf', 'cream', v3(1.62, 1.145, H.z0 + 0.14), 0.26, 75452);
  for (let i = 0; i < 4; i++) maul(t, v3(-1.7 + i * 0.5, 1.51, H.z0 + 0.0), v3(-1.45 + i * 0.5, 1.58, H.z0 + 0.22), v3(1, 0, -1), 0.14, 75460 + i);
  // Werktisch: Steinplatte auf Böcken, darauf eine Schale in Arbeit und ein Tierkopf
  b.within(frame(v3(-0.75, 0, -1.75), 0.05), () => {
    for (const s of [-1, 1]) stoneBlock(t, frame(v3(s * 0.62, 0.34, 0)), 0.26, 0.68, 0.6, shade(LIME[3], s, 0.05), 75500 + s, { rough: 0.03 });
    stoneBlock(t, frame(v3(0, 0.76, 0)), 1.85, 0.16, 0.85, new THREE.Color(0xe6d6b8), 75503, { rough: 0.02, round: 0.04 });
    b.within(frame(v3(-0.45, 0.84, 0.05)), () => { b.lathe(m.stone, [[0.12, 0], [0.2, 0.04], [0.25, 0.14], [0.26, 0.2], [0.2, 0.2], [0.17, 0.09], [0.001, 0.07]], hi ? 22 : 18, () => new THREE.Color(0xf4ead2)); });
    maul(t, v3(0.0, 0.87, 0.3), v3(0.3, 0.9, 0.12), v3(0.3, 0, 1), 0.12, 75510);
    b.within(frame(v3(0.55, 0.84, -0.05), 0.4), () => { b.blob(m.stone, v3(0, 0.17, 0), 0.13, 0.17, 0.15, new THREE.Color(0xeadcc0), 7, 0.85, 0.02, 12, 8); b.blob(m.stone, v3(0, 0.12, 0.15), 0.08, 0.08, 0.13, new THREE.Color(0xeadcc0), 8, 0.85, 0.02, 10, 6); for (const s of [-1, 1]) t.tube(m.stone, range(0, 1, hi ? 7 : 2).map((k) => v3(s * (0.08 + 0.17 * Math.sin(k * 2.2)), 0.27 + k * 0.17, 0.02 - k * 0.04)), (k) => 0.04 * (1 - k * 0.8), Z, new THREE.Color(0xdcc9a4), { sides: 6 }); });
    chips(t, 26, (i) => v3(-0.7 + hash01(i + 755) * 1.5, 0.85, -0.3 + hash01(i + 855) * 0.6), 75520, 0.025);
  });
  // Schleifstein mit Rillen, Wasserschale, Handmühlen
  b.within(frame(v3(1.2, 0, -1.55), -0.2), () => {
    stoneBlock(t, frame(v3(0, 0.27, 0), 0, 0.08), 0.95, 0.52, 0.8, new THREE.Color(0xd4c4a4), 75530, { rough: 0.05, round: 0.1 });
    if (hi) for (let i = 0; i < 4; i++) t.tube(m.stone, range(0, 1, 6).map((k) => v3(-0.27 + i * 0.18, 0.535 - 0.03 * Math.sin(k * Math.PI) - (k - 0.5) * 0.06, lerp(-0.28, 0.28, k))), (k) => 0.012 + 0.028 * Math.sin(k * Math.PI), Y, new THREE.Color(0x9c8c6e), { sides: 6 });
    pot(x, 'bowl', 'plain', v3(0.7, 0.0, 0.3), 0.15, 75535);
  });
  b.within(frame(v3(1.75, 0, -0.85), 0.5), () => { b.within(frame(v3(0, 0, 0)), () => flatStone(t, 0.26, 0.17, 0.4, new THREE.Color(0xc8b69a), 75540)); b.blob(m.stone, v3(0, 0.22, -0.02), 0.2, 0.06, 0.075, new THREE.Color(0xe0d0b0), 75541, 0.9, 0.03, 12, 6); });
}

/** T-Pfeiler mit Reliefs (Vorbild Göbekli Tepe) in einem leichten Gerüst. */
function buildPillar(t: UrzeitBuilder, x: Ctx) {
  const { b, m } = t, c = new THREE.Color(0xecdcb8), hc = new THREE.Color(0xf4e8cc), dark = new THREE.Color(0xa48c66), rubbed = new THREE.Color(0xc98350);
  b.within(frame(v3(-2.35, 0, 1.0), 0.28), () => {
    stoneBlock(t, frame(v3(0, 0.14, 0)), 1.25, 0.3, 0.95, new THREE.Color(0xcfbd98), 75600, { rough: 0.05, round: 0.07 });
    stoneBlock(t, frame(v3(0, 1.35, 0)), 0.72, 2.2, 0.42, c, 75601, { rough: 0.018, round: 0.05 });
    stoneBlock(t, frame(v3(0, 2.72, 0.02)), 1.5, 0.62, 0.5, c.clone().multiplyScalar(1.03), 75602, { rough: 0.018, round: 0.07 });
    // Fuchs, Zickzack und Sonnenscheibe
    b.within(frame(v3(0, 1.72, 0.212)), () => relief(t, 'fox', 0.64, (px, y) => v3(px, y, 0), Z, rubbed, 0.66));
    b.within(frame(v3(0, 1.1, 0.212)), () => { relief(t, 'zigzag', 0.5, (px, y) => v3(px, y, 0), Z, rubbed, 0.9); relief(t, 'zigzag', 0.5, (px, y) => v3(px, y - 0.12, 0), Z, rubbed, 0.9); });
    b.within(frame(v3(-0.4, 2.72, 0.272)), () => carvedSpiral(t, 0.2, 2.6, (px, y) => v3(px, y, 0), Z, hc, dark)); b.within(frame(v3(0.4, 2.72, 0.272)), () => carvedSpiral(t, 0.2, 2.6, (px, y) => v3(-px, y, 0), Z, hc, dark));
    // Gerüst rechts neben dem Pfeiler, Leiter davor
    for (const [i, [px, z]] of ([[0.62, -0.5], [1.4, -0.5], [0.62, 0.42], [1.4, 0.42]] as const).entries()) log(x, v3(px, -0.05, z), v3(px, 2.15 + (i % 2) * 0.12, z), 0.06, 0.05, POLE, 75610 + i, 0.012);
    for (const z of [-0.5, 0.42]) { log(x, v3(0.48, 1.42, z), v3(1.56, 1.42, z), 0.045, 0.042, POLE, 75620 + z, 0.008, 'both'); for (const px of [0.62, 1.4]) lashing(x, v3(px, 1.42, z), v3(1, 0, 0), 0.07, 75622 + px + z, 4); }
    for (let i = 0; i < 4; i++) b.block(m.wood, 1.0, 1.49, -0.45 + i * 0.27, 1.05, 0.045, 0.24, shade(SPLIT, i + 75, 0.12), 'x', 0.12);
    log(x, v3(1.4, 1.9, -0.6), v3(1.4, 1.9, 0.55), 0.036, 0.034, POLE, 75630, 0.01, 'both');
    ladder(t, x, v3(1.05, 0, 1.0), v3(1.02, 1.85, 0.5), v3(1, 0, 0), 75640, 0.2);
    b.within(frame(v3(1.15, 1.52, -0.25)), () => basket(t, 0.15, 0.17, 75650, false, 0xd8c7a2, false)); maul(t, v3(0.75, 1.54, 0.1), v3(1.05, 1.58, 0.0), v3(0, 0, 1), 0.11, 75651);
    chips(t, 70, (i) => v3((hash01(i + 757) - 0.4) * 2.2, 0.01, 0.4 + hash01(i + 857) * 1.0), 75660, 0.04);
  });
}

function buildFront(t: UrzeitBuilder, x: Ctx) {
  const { b, m } = t, light = new THREE.Color(0xf6ead0), dark = new THREE.Color(0x9c845e);
  // Schwellenstein mit Dreifachspirale, auf Rollhölzern
  b.within(frame(v3(2.55, 0, 1.25), 0.5), () => {
    for (let i = 0; i < 3; i++) log(x, v3(-0.65 + i * 0.65, 0.09, -0.55), v3(-0.65 + i * 0.65, 0.09, 0.55), 0.09, 0.085, i % 2 ? POLE : SPLIT, 75700 + i, 0.005, 'both');
    stoneBlock(t, frame(v3(0, 0.6, 0)), 1.9, 0.86, 0.56, new THREE.Color(0xd8caae), 75703, { rough: 0.05, round: 0.17, cell: 0.25 });
    const face = (cx: number, cy: number) => (px: number, y: number) => v3(cx + px, cy + y, 0.285 - Math.pow(Math.abs(cx + px) / 0.95, 6) * 0.04);
    carvedSpiral(t, 0.27, 3.2, face(-0.52, 0.62), Z, light, dark); carvedSpiral(t, 0.27, 3.2, face(0.05, 0.62), Z, light, dark, -1); carvedSpiral(t, 0.19, 2.4, face(0.56, 0.72), Z, light, dark);
    relief(t, 'zigzag', 0.36, (px, y) => face(0.58, 0.4)(px, y), Z, light, 0.6);
    chips(t, 50, (i) => v3((hash01(i + 758) - 0.5) * 2.2, 0.01, 0.35 + hash01(i + 858) * 0.7), 75710, 0.04);
  });
  // Gestell des Steinbohrers: zwei Pfosten, Querholz, Werkstück auf dem Klotz
  b.within(frame(DRILL), () => {
    for (const s of [-1, 1]) { log(x, v3(s * 0.55, -0.05, 0), v3(s * 0.55, 1.5, 0), 0.075, 0.065, POLE, 75800 + s, 0.01); for (let i = 0; i < 4; i++) t.pebble(v3(s * 0.55 + Math.sin(i * 1.57) * 0.13, 0.04, Math.cos(i * 1.57) * 0.13), 0.09, 0.07, 0.08, 75804 + i + s); lashing(x, v3(s * 0.55, 1.4, 0), v3(1, 0, 0), 0.085, 75810 + s, 5); }
    log(x, v3(-0.75, 1.4, 0.0), v3(0.75, 1.4, 0.0), 0.06, 0.055, POLE, 75812, 0.006, 'both');
    log(x, v3(0, -0.02, 0), v3(0, 0.46, 0), 0.27, 0.25, SPLIT, 75813, 0, 'end');
    // Hammerkopf mit angefangenem Loch, Sand als Schleifmittel
    b.blob(m.stone, v3(0, 0.53, 0), 0.23, 0.08, 0.12, new THREE.Color(0x8ea08e), 75814, 0.8, 0.02, 14, 8);
    b.lathe(m.stone, [[0.24, 0.462], [0.12, 0.49], [0.001, 0.5]], 16, () => new THREE.Color(0xe8d4a4));
    pot(x, 'bowl', 'cream', v3(0.42, 0.0, 0.5), 0.12, 75815);
  });
  seat(t, v3(0.35, 0, 2.75), 0.08, 0.75, 0.16, 75820);
  blockStack(t, x, v3(3.2, 0, -1.55), 1.5, [2, 2, 1], [0.6, 0.36, 0.46], 75830);
  // Rohlinge auf dem Boden, Seil, Krug
  b.within(frame(v3(-0.9, 0, 3.2), 0.3), () => { stoneBlock(t, frame(v3(0, 0.2, 0)), 0.62, 0.4, 0.5, new THREE.Color(0xeadbb8), 75840, { rough: 0.05, round: 0.07 }); });
  ropeCoil(t, v3(-1.35, 0.02, 2.55), 0.2, 4, 75841); pot(x, 'amphora', 'band', v3(1.5, 0, 3.15), 0.7, 75842, { handles: 2 });
  chips(t, 150, (i) => { const a = hash01(i + 759) * TAU, r = Math.sqrt(hash01(i + 859)) * 1.9; return v3(0.2 + Math.sin(a) * r, 0.01, 1.6 + Math.cos(a) * r); }, 75850, 0.032);
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(2.75), 0.07, 0.055, POLE, 75860, 0.01);
  for (let i = 0; i < 5; i++) t.pebble(v3(Math.sin(i * 1.26) * 0.17, 0.05, Math.cos(i * 1.26) * 0.17).add(SIGN), 0.12, 0.09, 0.11, 75861 + i);
  TORCHES.forEach((p, i) => torch(t, p, 75870 + i * 5));
}

/** Eine Fassung des Steinmetzes; Bohrstab, Bogen, Banner und Flammen sind eigene, bewegte Gruppen. */
export function steinmetzModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far), x = jung(t);
  t.stones = [8, 5];
  yard(t, R, rim, (px, z, c) => { c.lerp(new THREE.Color(0xe2d2ae), 0.6 * (1 - smoothstep(Math.hypot(px, z - 1.4), 1.2, 3.2))); return 1.25; });
  buildHall(t, x);
  buildPillar(t, x);
  buildFront(t, x);
  dressYard(t, R, rim, 60, 60, (px, z) => Math.hypot(px, z) < R - 0.1 && !(Math.abs(px) < H.w + 0.2 && z < H.z1 && z > H.z0 - 0.3));
  const g = t.b.build([m.soil, m.ember]);
  const part = (name: string, p: V, fn: (q: UrzeitBuilder, y: Ctx) => void) => { const q = new UrzeitBuilder(m, !far, far); fn(q, jung(q)); const o = q.b.build(); o.name = name; o.position.copy(p); g.add(o); };
  part('banner', SIGN.clone().add(v3(0, 2.52, 0.1)), (q) => banner(q, 0.7, 1.0, { ground: 0xe9d3a4, motif: 'chisel', ink: 0x5a3626, trim: RED }, 75900));
  part('stab', DRILL.clone().setY(0.6), (q) => { q.log(v3(0, 0, 0), v3(0, 0.92, 0), 0.026, 0.03, { mat: q.m.wood, tint: peeled(75910), seed: 75910, seg: 8, rings: 4 }); flywheel(q, 0.36, 0.14); q.coil(v3(0, 0.62, 0), Y, 0.034, 4, 0.01, 75911); });
  part('bogen', DRILL.clone().setY(1.22), (q) => {
    const arc = range(0, 1, q.hi ? 14 : 4).map((k) => v3(lerp(-0.5, 0.5, k), 0, 0.05 + 0.17 * Math.sin(k * Math.PI)));
    q.tube(q.m.wood, arc, (k) => 0.014 + 0.01 * Math.sin(k * Math.PI), Y, peeled(75920), { sides: q.hi ? 7 : 3 }); q.tube(q.m.rope, [arc[0], v3(0, 0, 0.036), arc[arc.length - 1]], 0.008, Y, new THREE.Color(0xf0cb94), { sides: 4 });
  });
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}
/** Schwungstein am Bohrstab. */
function flywheel(q: UrzeitBuilder, y: number, r: number) { q.b.lathe(q.m.stone, [[0.02, y - 0.045], [r * 0.8, y - 0.045], [r, y], [r * 0.8, y + 0.045], [0.02, y + 0.045]], 18, (a) => shade(0xd6c6a4, Math.floor(a), 0.05)); }

/** Steinmetz fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. */
export function buildSteinmetz(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'steinmetz-1', (far) => steinmetzModel(kit, far), 40);
  live(model);
  g.add(model);
  anims.push((t) => {
    const k = Math.sin(t * 2.6);
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    // Der Bogen zieht, der Stab dreht sich mit
    for (const f of model.parts('stab')) f.rotation.y = k * 7;
    for (const f of model.parts('bogen')) f.position.x = DRILL.x + k * 0.3;
    TORCHES.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  torchGlow(g, kit, daylight, TORCHES);
  return g;
}
