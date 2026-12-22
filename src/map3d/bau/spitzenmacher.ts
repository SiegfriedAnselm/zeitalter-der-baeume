// Spitzenmacher (Epoche 2, s_tipmaker): runde, vorn offene Werkhütte mit Kegeldach. Davor schlägt man auf dem Amboss aus Steinen Spitzen;
// der Boden ist voller Splitter. Links der Auslagetisch mit fertigen Spitzen, rechts ein Gestell mit den großen Stücken, vorn das Pechfeuer.
// Schon von weitem erkennt man ihn an der riesigen Steinspitze auf dem Pfahl. Unter der Traufe klingen Windspiele aus Feuerstein.
// Alles in Metern (Fußabdruck 3,5 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antlerPick, chips, FLINT, flintPoint, LIME, nodule, POINT_TONES, rubble, stoneBlock, type PointKind } from './fels';
import { daubSpiral, daubStripe, daubWall, lashing, log, OCHRE as RED, POLE, pot, roundWall, SPLIT, thatch, tube, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { pelt } from './krieger';
import { frame, pol, range, shade, soft, TAU, v3 } from './teile';
import { basket, dressYard, fireEffects, fireplace, flatStone, peeled, ROPE, STONE, yard, type UrzeitBuilder } from './urzeit';
import { buildWorkYard, yardModel, type WorkYard } from './werkhof';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 3.4;
const rim = (a: number) => 3.16 + 0.1 * Math.sin(a * 5 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 861) - 0.5) * 0.3;
const X = v3(1, 0, 0), Y = v3(0, 1, 0);
/** Hütte: Mitte, Wand, Traufe, First; die Wand steht hinten, vorn ist sie zwischen ±`open` offen. */
const HUT = { c: v3(0.1, 0, -1.05), r: 1.58, h: 1.92, open: 1.12, eave: 2.12, y0: 1.86, y1: 3.75 };
const FIRE = v3(1.0, 0, 2.35), FIRE_R = 0.27, ANVIL = v3(0.1, 0, 0.95), SIGN = v3(-2.6, 0, 1.75), SIGN_H = 2.7;
const KINDS: PointKind[] = ['tanged', 'leaf', 'hollow'];
const tone = (i: number) => POINT_TONES[Math.floor(hash01(i * 3.7 + 1) * POINT_TONES.length)];

function buildHut(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, wall = roundWall(HUT.c, HUT.r), s0 = HUT.open * HUT.r, s1 = (TAU - HUT.open) * HUT.r, mid = (s0 + s1) / 2;
  daubWall(x, wall, { s0, s1, top: HUT.h, seed: 95000, tint: 0xf6d09a, posts: 0.95, cell: 0.3, dado: [0.3, RED], holes: [{ s: mid - 1.25, y: 0.95, w: 0.4, h: 0.4 }, { s: mid + 1.25, y: 0.95, w: 0.4, h: 0.4 }], bare: [{ s: s1 - 0.62, y: 0.95, rs: 0.3, ry: 0.36 }] });
  daubStripe(x, wall, s0, s1, 1.62, 0.05, RED, undefined, 0.07, 0.3);
  daubSpiral(x, wall, mid, 1.0, 0.33, RED); daubSpiral(x, wall, mid - 2.0, 1.0, 0.27, 0xfaf0dc, { dir: -1 });
  const inside = (a: number, y: number, d = 0.2) => pol(a, HUT.r - d, y).add(HUT.c);
  b.grid(x.m.daub, range(HUT.open, TAU - HUT.open, hi ? 22 : 8), [0, 0.9, HUT.h], (a, y) => ({ p: inside(a, y), uv: [a * 1.2, y / 1.3], c: new THREE.Color(0xf0c48c), s: 0.92 }), { flip: true });
  // Pfosten, Ringbalken, Kegeldach
  for (const [i, a] of [-HUT.open, -0.4, 0.4, HUT.open].entries()) {
    const p = pol(a, HUT.r + 0.08, 0).add(HUT.c);
    log(x, p.clone().setY(-0.05), p.clone().setY(HUT.h + 0.06), 0.11, 0.09, POLE, 95100 + i, 0.012); lashing(x, p.clone().setY(HUT.h - 0.02), pol(a + Math.PI / 2, 1, 0), 0.12, 95110 + i, 5);
    for (let k = 0; k < (hi ? 5 : 2); k++) t.pebble(pol(k * 1.26, 0.18, 0.05).add(p), 0.11, 0.08, 0.1, 95120 + k + i * 6);
  }
  tube(x, m.wood, range(0, TAU, hi ? 24 : 9).map((a) => pol(a, HUT.r + 0.07, HUT.h + 0.02).add(HUT.c)), 0.065, hi ? 7 : 4, shade(POLE, 95130), { loop: true, up: Y });
  const S = TAU * HUT.eave, cone = (s: number, k: number) => pol(s / HUT.eave, lerp(HUT.eave, 0.05, k), lerp(HUT.y0, HUT.y1, k) - 0.16 * Math.sin(k * Math.PI)).add(HUT.c);
  if (hi) for (let i = 0; i < 14; i++) log(x, cone((i / 14) * S, 0.0).add(v3(0, -0.05, 0)), cone((i / 14) * S, 0.97).add(v3(0, -0.05, 0)), 0.035, 0.028, POLE, 95140 + i, 0.006, 'both');
  thatch(x, cone, { S, closed: true, courses: 6, run: 2.7, thick: 0.17, seed: 95200, weight: (k) => 1 - k * 0.85, density: 0.7, cell: 0.2 });
  // Schopf: gebundenes Stroh, darin eine helle Spitze
  const top = HUT.c.clone().setY(HUT.y1);
  tube(x, x.m.straw, [0, 0.12, 0.26, 0.4, 0.5].map((h) => top.clone().add(v3(0, h, 0))), (k) => [0.24, 0.2, 0.11, 0.15, 0.19][k], hi ? 14 : 6, new THREE.Color(0xf6cf88), { tile: 0.7, dark: 0.2 });
  for (const h of [0.2, 0.28]) lashing(x, top.clone().add(v3(0, h, 0)), Y, 0.14, 95300 + h * 9, 4);
  flintPoint(t, frame(top.clone().add(v3(0, 0.42, 0))), 0.42, 0.24, 'leaf', 0xd9a865, 95310, true);
  // Borde rundum an der Wand, darauf Spitzen, Schalen, Körbe
  for (const y of [0.92, 1.36]) for (let i = 0; i < (hi ? 11 : 5); i++) { const n = hi ? 11 : 5, a = lerp(HUT.open + 0.22, TAU - HUT.open - 0.22, (i + 0.5) / n), w = ((TAU - 2 * HUT.open - 0.44) / n) * (HUT.r - 0.34) * 1.04; if (y > 1 || Math.abs(a - Math.PI) < 1.4) b.within(frame(inside(a, y, 0.34), a), () => b.block(m.wood, 0, 0, 0, w, 0.045, 0.27, shade(SPLIT, i + y * 9, 0.1), 'x', 0.1)); }
  if (hi) for (let i = 0; i < 26; i++) { const a = lerp(HUT.open + 0.35, TAU - HUT.open - 0.35, i / 25), L = 0.13 + hash01(i + 95) * 0.1; if (i % 7 !== 3) flintPoint(t, frame(inside(a, 1.385, 0.31), a + Math.PI, -0.24), L, L * 0.55, KINDS[i % 3], tone(i), 95320 + i); }
  for (const [i, a] of [2.1, 2.65, 3.2, 3.75, 4.25].entries()) if (i % 2) pot(x, 'bowl', i > 2 ? 'cream' : 'red', inside(a, 0.945, 0.34), 0.12, 95350 + i); else b.within(frame(inside(a, 0.945, 0.34)), () => { basket(t, 0.12, 0.13, 95360 + i, false, 0x7c8088, false); if (hi) for (let k = 0; k < 6; k++) flintPoint(t, frame(v3(Math.sin(k * 2.4) * 0.05, 0.08, Math.cos(k * 2.4) * 0.05), k, (hash01(k) - 0.5) * 0.8), 0.12, 0.06, KINDS[k % 3], tone(k + i), k); });
  // Fell zum Sitzen und Schlafen
  pelt(t, HUT.c.clone().add(v3(-0.35, 0.05, -0.55)), 0.5, 0.75, 0.95, [0xc78552, 0xf5e3c4, 0x8f5732], 95400, 1200);
}

/** Schlagplatz: Amboss aus Granit, Sitzklotz mit Fell, Schlagsteine, Geweih, halbfertige Stücke. */
function buildKnapping(t: UrzeitBuilder) {
  const { b, m } = t;
  b.within(frame(ANVIL), () => {
    b.within(frame(v3(0, 0, 0), 0.4), () => flatStone(t, 0.4, 0.36, 0.33, new THREE.Color(0xcdbb9e), 95500));
    b.blob(m.stone, v3(0.2, 0.41, 0.08), 0.075, 0.065, 0.07, new THREE.Color(0xa9b0a6), 95501, 1, 0.03, 12, 8);
    flintPoint(t, frame(v3(-0.16, 0.385, 0.1), 0.6, -Math.PI / 2 + 0.1), 0.26, 0.13, 'leaf', FLINT, 95502, true);
    nodule(t, frame(v3(-0.05, 0.44, -0.1), 0.5, -0.5), 0.12, 95503);
    antlerPick(t, v3(0.55, 0.05, 0.25), v3(0.3, 0.34, 0.12), X, 95504);
    t.log(v3(0.1, -0.03, -0.75), v3(0.1, 0.36, -0.75), 0.22, 0.21, { mat: m.wood, tint: peeled(95505), seed: 95505, seg: 16, rings: 3, bend: 0 });
    b.blob(m.hide, v3(0.1, 0.415, -0.75), 0.2, 0.05, 0.19, new THREE.Color(0xd9a066), 95506, 0.9, 0.03, 16, 8); // Lederkissen
    for (const [i, [px, z, r]] of ([[0.75, -0.2, 0.17], [0.95, 0.12, 0.13], [-0.7, -0.25, 0.16], [0.62, 0.55, 0.11]] as const).entries()) nodule(t, frame(v3(px, r * 0.6, z), (i - 1.5) * 0.4, -0.35), r, 95510 + i);
  });
  // Splitterteppich
  chips(t, 230, (i) => { const a = hash01(i + 955) * TAU, r = Math.pow(hash01(i + 956), 0.7) * 1.35; return v3(ANVIL.x + Math.sin(a) * r, 0.012, ANVIL.z + Math.cos(a) * r * 0.85); }, 95530, 0.036, [...POINT_TONES, ...LIME]);
}

/** Auslagetisch: helles Leder, darauf Spitzen in Reihen nach Form und Farbe. */
function buildTable(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  b.within(frame(v3(-1.62, 0, 1.2), 0.42), () => {
    for (const s of [-1, 1]) t.log(v3(s * 0.5, -0.03, 0), v3(s * 0.5, 0.58, 0), 0.19, 0.17, { mat: m.wood, tint: peeled(95600 + s), seed: 95600 + s, seg: 16, rings: 4, bend: 0 });
    for (const z of [-1, 0, 1]) b.block(m.wood, 0, 0.61, z * 0.245, 1.55, 0.065, 0.235, shade(SPLIT, 95610 + z, 0.1), 'x', 0.12);
    b.grid(m.hide, hi ? range(-0.7, 0.7, 10) : [-0.7, 0.7], hi ? [0.46, 0.4, 0.34, 0, -0.34] : [0.46, 0.34, -0.34], (px, z) => ({ p: v3(px * (1 + 0.02 * Math.sin(z * 20)), z > 0.36 ? 0.652 - (z - 0.36) * 1.9 : 0.652, Math.min(z, 0.37) + (z > 0.36 ? 0.012 : 0)), uv: [px, z], c: new THREE.Color(z > 0.38 ? 0xe0a868 : 0xfbeccb) }));
    const rows = hi ? 4 : 2, cols = hi ? 9 : 5;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const s = 95620 + j * 20 + i, L = (0.105 + j * 0.018) * (hi ? 1 : 1.7);
      if (hash01(s + 5) < 0.94) flintPoint(t, frame(v3(lerp(-0.6, 0.6, i / (cols - 1)), 0.67, lerp(-0.22, 0.32, j / (rows - 1))), (hash01(s) - 0.5) * 0.3, -Math.PI / 2), L, L * 0.56, KINDS[j % 3], POINT_TONES[(j * 2 + (i > cols / 2 ? 1 : 0)) % 6], s);
    }
  });
  b.within(frame(v3(-1.0, 0, 2.2)), () => { basket(t, 0.22, 0.26, 95700, true); });
  pot(x, 'jug', 'wave', v3(-2.35, 0, 0.75), 0.38, 95701, { handles: 1 });
}

/** Gestell mit gespanntem Leder, darauf die großen Speerspitzen. */
function buildRack(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, W = 1.15, H = 1.5;
  b.within(frame(v3(2.3, 0, 0.75), -0.32), () => {
    b.within(frame(v3(0, 0, 0), 0, -0.2), () => {
      for (const s of [-1, 1]) log(x, v3((s * W) / 2, -0.05, 0), v3((s * W) / 2, H + 0.12, 0), 0.05, 0.042, POLE, 95800 + s, 0.008);
      for (const y of [0.42, H]) { log(x, v3(-W / 2 - 0.14, y, 0.03), v3(W / 2 + 0.14, y, 0.03), 0.04, 0.036, POLE, 95804 + y * 3, 0.006, 'both'); for (const s of [-1, 1]) lashing(x, v3((s * W) / 2, y, 0.015), X, 0.07, 95810 + y + s, 4); }
      b.grid(m.hide, hi ? range(-0.5, 0.5, 8) : [-0.5, 0.5], hi ? range(0.52, H - 0.1, 8) : [0.52, H - 0.1], (px, y) => ({ p: v3(px * (1 - 0.07 * Math.sin(((y - 0.52) / 0.88) * Math.PI)), y, 0.035 + 0.02 * Math.sin(px * 5)), uv: [px, y], c: new THREE.Color(0xf6dfb4).multiplyScalar(hi ? 0.93 + 0.12 * soft(px * 4 + 9, y * 4, 862) : 1) }));
      if (hi) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const y = lerp(0.58, H - 0.16, i / 5); t.tube(m.rope, [v3(s * 0.47, y, 0.045), v3(s * (W / 2 + 0.045), y + 0.03, 0.03)], 0.009, Y, shade(ROPE, i), { sides: 3 }); }
      for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const px = -0.34 + i * 0.227, y = 0.6 + j * 0.43, s = 95820 + j * 9 + i, L = 0.29 + hash01(s) * 0.04; flintPoint(t, frame(v3(px, y, 0.075), 0, 0, (hash01(s + 1) - 0.5) * 0.1), L, 0.14, KINDS[(i + j) % 3], POINT_TONES[(i * 2 + j) % 6], s, true); t.tube(m.rope, [v3(px - 0.075, y + 0.075, 0.05), v3(px, y + 0.075, 0.108), v3(px + 0.075, y + 0.075, 0.05)], 0.009, Y, new THREE.Color(RED), { sides: 4 }); }
    });
    log(x, v3(0, -0.05, -0.85), v3(0, H - 0.05, -0.28), 0.042, 0.036, POLE, 95840, 0.008);
  });
  // Schleifstein mit Rillen, Wasserschale
  b.within(frame(v3(2.35, 0, 1.85), 0.5), () => { stoneBlock(t, frame(v3(0, 0.19, 0), 0, 0.07), 0.68, 0.36, 0.5, new THREE.Color(0xd9c7a2), 95850, { rough: 0.04, round: 0.08 }); if (hi) for (let i = 0; i < 3; i++) t.tube(m.stone, range(0, 1, 6).map((k) => v3(-0.18 + i * 0.18, 0.375 - 0.02 * Math.sin(k * Math.PI) - (k - 0.5) * 0.04, lerp(-0.18, 0.18, k))), (k) => 0.01 + 0.022 * Math.sin(k * Math.PI), Y, new THREE.Color(0x9c8c6e), { sides: 6 }); pot(x, 'bowl', 'plain', v3(-0.5, 0, 0.12), 0.12, 95855); });
}

/** Pechfeuer mit dem Topf für den Birkenteer. */
function buildFire(t: UrzeitBuilder, x: Ctx) {
  const { b, m } = t;
  fireplace(t, FIRE, FIRE_R, 95900, 50);
  b.within(frame(v3(FIRE.x + 0.48, 0, FIRE.z - 0.2), 0.3), () => { flatStone(t, 0.2, 0.09, 0.17, new THREE.Color(STONE[1]), 95910); pot(x, 'kumpf', 'brown', v3(0, 0.09, 0), 0.24, 95911); b.within(frame(v3(0, 0.29, 0)), () => b.lathe(m.stone, [[0.085, 0], [0.001, 0.004]], 14, () => new THREE.Color(0x2b2426))); t.log(v3(0.02, 0.2, 0), v3(0.16, 0.52, 0.05), 0.014, 0.012, { mat: m.wood, tint: peeled(95912), seed: 95912, seg: 7, rings: 2 }); });
}

/** Die riesige Spitze auf dem Pfahl, mit rotem Seil gebunden. */
function buildEmblem(t: UrzeitBuilder) {
  const { m, hi } = t, at = SIGN.clone().setY(SIGN_H - 0.06);
  flintPoint(t, frame(at.clone().add(v3(0, 0, 0.02)), 0.12), 1.12, 0.66, 'tanged', 0x9a948c, 95950, true);
  if (hi) for (let i = 0; i < 5; i++) t.tube(m.rope, range(0, TAU, 12).slice(0, 12).map((a) => v3(at.x + Math.sin(a) * 0.115, at.y + 0.04 + i * 0.036, at.z + 0.01 + Math.cos(a) * 0.1)), 0.02, Y, new THREE.Color(RED), { sides: 5, closed: true });
}

/** Windspiel: Spitzen an Schnüren unter einem Stock; Ursprung = Aufhängung. */
function chime(t: UrzeitBuilder, seed: number) {
  const { m, hi } = t;
  t.log(v3(-0.2, -0.1, 0), v3(0.2, -0.1, 0), 0.016, 0.014, { mat: m.wood, tint: peeled(seed), seed, seg: 7, rings: 2 });
  for (const s of [-1, 1]) t.tube(m.rope, [v3(0, 0.02, 0), v3(s * 0.15, -0.1, 0)], 0.007, v3(0, 0, 1), shade(ROPE, seed), { sides: 3 });
  for (let i = 0; i < (hi ? 5 : 3); i++) { const px = lerp(-0.16, 0.16, i / (hi ? 4 : 2)), l = 0.13 + hash01(seed + i) * 0.13; t.tube(m.rope, [v3(px, -0.1, 0), v3(px, -0.1 - l, 0)], 0.005, X, shade(ROPE, i), { sides: 3 }); flintPoint(t, frame(v3(px, -0.09 - l, 0), hash01(seed + i) * 2, 0, Math.PI), 0.12, 0.065, KINDS[i % 3], POINT_TONES[(i + seed) % 6], seed + i); }
}
const hung = (a: number) => pol(a, HUT.eave - 0.13, HUT.y0 - 0.02).add(HUT.c);

const YARD: WorkYard = {
  key: 'spitzenmacher-1', distance: 38, seed: 96000, motif: 'point', sign: SIGN, signH: SIGN_H, torches: [v3(-0.35, 0, 3.05), v3(2.75, 0, -1.25)],
  fill: (t, x) => {
    const pale = new THREE.Color(0xe6d6b8);
    yard(t, R, rim, (px, z, c) => { c.lerp(pale, 0.5 * (1 - smoothstep(Math.hypot(px - ANVIL.x, z - ANVIL.z), 0.5, 1.6))); return 1.25; });
    buildHut(t, x); buildKnapping(t); buildTable(t, x); buildRack(t, x); buildFire(t, x); buildEmblem(t);
    rubble(t, v3(-2.35, 0, -0.55), 0.62, 0.5, t.hi ? 46 : 40, 95980, [0xe9d8b4, 0xc58a64, 0xb9b8b0, 0xdcc698, 0x9fa9a2]);
    dressYard(t, R, rim, 45, 50, (px, z) => Math.hypot(px, z) < R - 0.1 && Math.hypot(px - HUT.c.x, z - HUT.c.z) > HUT.r + 0.25);
  },
  moving: [-0.78, 0.78].map((a, i) => ({ name: `spiel${i}`, at: hung(a), ry: a, build: (t) => chime(t, 95970 + i * 9), move: (o, t) => { o.rotation.set(0.12 * Math.sin(t * 1.9 + i), 0.5 * Math.sin(t * 0.8 + i * 2), 0.09 * Math.sin(t * 2.7 + i * 3)); } })),
};

export const spitzenmacherModel = (kit: BauKit, far = false): THREE.Group => yardModel(kit, far, YARD);
/** Spitzenmacher fürs Spiel, dazu das kleine Pechfeuer. */
export function buildSpitzenmacher(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildWorkYard(kit, daylight, anims, YARD);
  fireEffects(g, daylight, anims, FIRE, FIRE_R, 95900, { intensity: 6, range: 7 });
  return g;
}
