// Viehweide (Epoche 3, r_cattle): große Rinderweide hinter einem Zaun aus gespaltenen Riegeln. Hinten der lange Kuhstall mit Ziegeldach und
// Krippen, rechts ein Heuschober, dessen Dach an vier Stangen mit dem Heu wandert, links die Tränke im Boden unter einem Schattenbaum.
// Vorn rechts der Melkplatz: Am Dreibein schwingt ein Ledersack, in dem Butter entsteht. Rinder kommen mit Phase 6.8.
// Alles in Metern (Fußabdruck 9,8 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { BLUE, brazier, CREAM, jar, LIMESTONE, OCHRE, RED, WOOD, WOOD_DARK, WOOD_LIGHT, type Body, type BronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { log, POLE, stalk, thatch, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner } from './krieger';
import { hayRack, litter, trough } from './landbau';
import { leafTree } from './natur';
import { frame, pick, pol, range, shade, soft, TAU, v3 } from './teile';
import { boulder, skull, type UrzeitBuilder } from './urzeit';
import { along, CAPS, openShed, pasture, pastureGate, pastureRim, pond, railFence, trail, worn } from './weide';

const { lerp } = THREE.MathUtils;

const R = 9.8, rim = pastureRim(9.65, 0.1), GATE = -0.02, GW = 0.16;
const SHED: Body = { x0: -5.3, x1: 5.3, z0: -7.1, z1: -4.4, top: 2.3 };
const HAY = v3(6.4, 0, -0.9), POND = v3(-5.2, 0, 1.2), CHURN = v3(4.2, 0, 5.2), BOWL = v3(2.1, 0, 6.6), FLAG = v3(-2.55, 0, 7.6), TREE = v3(-6.2, 0, 4.6);
// Unter dem Wasser bleibt der Boden durchsichtig, sonst schimmert er von weitem durch
const bare = (x: number, z: number) => (Math.hypot((x - POND.x) / 2.2, (z - POND.z) / 1.65) < 1 ? 0 : Math.max(
  trail(x, z, -0.2, 9.4, 0.2, 2, 0.75), trail(x, z, 0.2, 2, 0, -4, 0.8), worn(x, z, 0, -3.6, 5.8, 1.9), trail(x, z, 0.2, 2.6, POND.x + 1.6, POND.z + 0.2, 0.5), worn(x, z, POND.x, POND.z, 2.9, 2.4) * 0.9,
  worn(x, z, HAY.x, HAY.z, 2.4, 2.4) * 0.9, worn(x, z, CHURN.x, CHURN.z, 2.2, 1.7), worn(x, z, 1.9, 1.3, 2.3, 1.7) * 0.85,
));

/** Heuschober: Heublock zwischen vier hohen Stangen, darüber ein Strohdach, das sich höher stecken lässt. */
function buildBarrack(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t, w = 1.32, top = 2.35, HAYS = [0xe2c27a, 0xcfae66, 0xf0d48e, 0xb9a45e];
  b.within(frame(HAY, 0.25), () => {
    for (const s of [-1, 1]) for (const f of [-1, 1]) {
      log(x, v3(s * w, -0.05, f * w), v3(s * w, 4.45, f * w), 0.095, 0.07, POLE, 9200 + s + f * 3, 0.012, 'both');
      if (hi) for (let i = 0; i < 6; i++) b.beam(m.wood, v3(s * w - 0.13, 2.3 + i * 0.34, f * w), v3(s * w + 0.13, 2.3 + i * 0.34, f * w), 0.035, 0.035, shade(WOOD_LIGHT, i), { bevel: 0.2 });
    }
    const n = hi ? 8 : 3;
    for (let i = 0; i < n; i++) b.block(m.wood, lerp(-w, w, (i + 0.5) / n), 0.3, 0, (w * 2) / n - 0.02, 0.1, w * 2.05, shade(WOOD, i, 0.12), 'z', 0.12);
    for (const s of [-1, 1]) for (const f of [-1, 1]) b.block(m.stone, s * w * 0.8, 0.12, f * w * 0.8, 0.36, 0.26, 0.36, shade(LIMESTONE, s + f), 'y', 0.14);
    // Heu, unten von den Kühen angezupft
    const rad = (a: number, k: number) => { const q = Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))); return (w * 0.93 / Math.pow(q, 0.78)) * (1 - 0.13 * Math.exp(-Math.pow((k - 0.28) / 0.16, 2)) - 0.12 * k * k) * (hi ? 1 + (soft(Math.sin(a) * 2 + 20, Math.cos(a) * 2 + 20 + k * 4, 921) - 0.5) * 0.12 : 1); };
    b.grid(t.m.straw, range(0, TAU, hi ? 36 : 8), range(0, 1, hi ? 14 : 3), (a, k) => ({ p: pol(a, rad(a, k), 0.35 + k * (top - 0.35)), uv: [a * 0.8, k * 1.4], c: pick(HAYS, Math.floor(a * 4) + Math.floor(k * 8) * 7), s: 0.78 + 0.25 * k }), { closed: true });
    b.grid(t.m.straw, range(0, TAU, hi ? 20 : 8), [0.001, 1], (a, k) => ({ p: pol(a, rad(a, 1) * k, top + 0.35 * (1 - k)), uv: [k, a], c: pick(HAYS, Math.floor(a * 4)) }), { closed: true, flip: true });
    if (hi) for (let i = 0; i < 1500; i++) { const s = 9300 + i * 5, a = hash01(s) * TAU, k = hash01(s + 1), o = pol(a, 1, 0.3).normalize(), p = pol(a, rad(a, k), 0.35 + k * (top - 0.35)), d = v3(Math.sin(a) * 0.6 + (hash01(s + 2) - 0.5), -0.8, Math.cos(a) * 0.6 + (hash01(s + 3) - 0.5)).normalize(), e = p.clone().addScaledVector(d, 0.2 + hash01(s + 4) * 0.2); stalk(x, p, e.setY(Math.max(0.02, e.y)), v3(o.z, 0, -o.x), o, 0.016, pick(HAYS, s), 0.85, 1.15); }
    // Viereckiges Dach auf einem Rahmen
    const E = 1.78, y0 = 2.95, S = E * 8, side = (s: number): [number, number] => { const q = (((s / S) % 1) + 1) % 1 * 4, i = Math.floor(q), f = (q - i) * 2 - 1, c = 0.12, g = f * (1 - c * f * f * f * f); return [[g, 1], [1, -g], [-g, -1], [-1, g]][i].map((v) => v * E) as [number, number]; };
    for (const f of [-1, 1]) { b.beam(m.wood, v3(-1.7, y0 + 0.04, f * (w + 0.13)), v3(1.7, y0 + 0.04, f * (w + 0.13)), 0.11, 0.11, shade(RED, f), { bevel: 0.25 }); b.beam(m.wood, v3(f * (w + 0.13), y0 + 0.13, -1.7), v3(f * (w + 0.13), y0 + 0.13, 1.7), 0.11, 0.11, shade(RED, f + 3), { bevel: 0.25 }); }
    thatch(x, (s, k) => { const [px, pz] = side(s), q = lerp(1, 0.03, k); return v3(px * q, lerp(y0 - 0.05, y0 + 1.5, k) - 0.1 * Math.sin(k * Math.PI), pz * q); }, { S, closed: true, courses: 5, run: 2.3, thick: 0.17, seed: 9240, density: 0.36, cell: 0.27, weight: (k) => 1 - k * 0.8 });
    b.within(frame(v3(0, y0 + 1.4, 0)), () => { b.lathe(t.m.straw, [[0.24, 0], [0.17, 0.2], [0.08, 0.3], [0.12, 0.44], [0.001, 0.6]], 14, (a) => pick(HAYS, Math.floor(a * 3))); t.coil(v3(0, 0.28, 0), v3(0, 1, 0), 0.09, 4, 0.018, 3); });
  });
}

function buildMilking(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t;
  // Dreibein fürs Butterfass aus Leder
  for (let i = 0; i < 3; i++) { const p = pol(i * 2.094 + 0.5, 0.95, 0).add(CHURN); b.beam(m.wood, p, CHURN.clone().add(pol(i * 2.094 + 3.6, 0.1, 2.3)), 0.09, 0.09, shade(WOOD, i), { bevel: 0.25, w1: 0.06, h1: 0.06 }); }
  t.coil(CHURN.clone().setY(2.12), v3(0, 1, 0), 0.12, 5, 0.022, 9400);
  // Melkschemel, Eimer, Milchkrüge
  b.within(frame(v3(5.45, 0, 4.1), 0.4), () => { for (let i = 0; i < 3; i++) b.beam(m.wood, pol(i * 2.1, 0.19, 0), pol(i * 2.1, 0.12, 0.33), 0.05, 0.05, shade(WOOD, i), { bevel: 0.2 }); b.lathe(m.wood, [[0.21, 0.32], [0.22, 0.35], [0.21, 0.39], [0.001, 0.39]], 15, () => shade(WOOD_LIGHT, 3)); });
  b.within(frame(v3(5.95, 0, 4.5)), () => { b.lathe(m.wood, [[0.17, 0], [0.22, 0.34], [0.19, 0.34], [0.18, 0.27], [0.001, 0.27]], hi ? 14 : 15, (a, k) => (k > 2 ? new THREE.Color(0xfffaf0) : shade(WOOD_LIGHT, Math.floor(a * 2.2), 0.12))); b.lathe(m.bronze, [[0.205, 0.22], [0.215, 0.22], [0.218, 0.26], [0.205, 0.26]], 14, () => new THREE.Color(0xe0a860)); });
  for (const [i, [px, pz, h]] of ([[3.0, 6.3, 0.85], [3.65, 6.65, 0.7], [5.6, 6.0, 0.95], [6.2, 5.5, 0.65]] as const).entries()) jar(b, m, v3(px, 0, pz), h, 9410 + i, { band: i % 2 ? RED : BLUE });
}

function buildField(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  openShed(t, m, x, SHED, { ridge: 4.35, roof: 'tile', seed: 9000, bays: 5, motif: 'bull', windows: [-3.6, -1.2, 1.2, 3.6] });
  // Krippe hinten durch, Schädel an den Pfosten
  for (const s of [-1, 1]) b.within(frame(v3(s * 2.45, 0.1, SHED.z0 + 0.85)), () => trough(t, 4.5, 0.32, 9050 + s, s > 0 ? 0xe6c06a : 0xc9b060, 0.85));
  for (const [i, px] of range(SHED.x0 + 0.14, SHED.x1 - 0.14, 5).entries()) if (hi || i % 2 === 0) b.within(frame(v3(px, SHED.top - 0.22, SHED.z1 + 0.1)), () => skull(t, 0.8));
  for (const px of [-3.2, -1.06, 1.06, 3.2]) { b.block(m.wood, px, 0.72, (SHED.z0 + SHED.z1) / 2 - 0.1, 0.08, 1.1, 1.9, shade(WOOD_LIGHT, px, 0.1), 'z', 0.08); b.block(m.wood, px, 1.32, (SHED.z0 + SHED.z1) / 2 - 0.1, 0.15, 0.1, 2.0, shade(RED, px, 0.05), 'z', 0.15); }
  buildBarrack(t, m, x);
  buildMilking(t, m);
  pond(t, POND, 2.2, 1.65, 9500);
  leafTree(t, TREE, hi ? 6.4 : 6.15, 2.3, 9520, { leaves: 2400, farLeaves: 300 });
  for (let i = 0; i < 6; i++) boulder(t, pol(i * 1.05 + 0.3, 0.85, 0.1).add(TREE), 0.28, 0.2, 0.24, 9530 + i, { moss: 0.4 });
  hayRack(t, x, frame(v3(1.9, 0, 1.3), -0.35), 2.6, 9550);
  litter(t, x, 260, (i) => v3(1.9 + (hash01(i * 3) - 0.5) * 4, 0, 1.3 + (hash01(i * 3 + 1) - 0.5) * 3), 9580, 0.32);
  // Salzstein auf einem Klotz, von vielen Zungen ausgehöhlt
  b.within(frame(v3(-1.6, 0, 4.3), 0.4), () => { t.log(v3(0, -0.05, 0), v3(0, 0.5, 0), 0.36, 0.33, { tint: shade(0xb98a62, 5), seed: 9600, seg: 16, rings: 3 }); b.lathe(m.stone, [[0.24, 0.5], [0.27, 0.62], [0.23, 0.78], [0.13, 0.76], [0.001, 0.68]], 16, (a) => shade(0xffece2, Math.floor(a * 3), 0.05)); });
  // Kratzpfahl, mittendrin blank gerieben
  t.log(v3(-3.0, -0.05, -1.4), v3(-2.95, 1.75, -1.42), 0.17, 0.14, { tint: shade(0xb98a62, 8), seed: 9610, seg: 12, rings: 7, paint: (y) => (y > 0.7 && y < 1.4 ? new THREE.Color(0xefc898) : null) });
  railFence(t, m, along(rim, GATE + GW, GATE - GW + TAU), (TAU - GW * 2) * 9.2, CAPS.rough, 9700);
  const beam = pastureGate(t, m, pol(GATE - GW, rim(GATE - GW), 0), pol(GATE + GW, rim(GATE + GW), 0), 2.5, 9800);
  b.within(beam.multiply(frame(v3(0, 0.12, 0.18))), () => skull(t, 1.7));
  b.beam(m.wood, FLAG.clone().setY(-0.05), FLAG.clone().setY(3.3), 0.13, 0.13, shade(RED, 3), { bevel: 0.25 });
  brazier(b, m, BOWL);
}

const SPEC: BronzeYard = {
  key: 'viehweide', distance: 56,
  fill: (t, m, x) => { pasture(t, R, rim, bare, 12500, 9850); buildField(t, m, x); },
  flags: [{ at: v3(8.0, 0, 3.0), top: 4.5, len: 1.5, h: 0.5, dir: -1, color: 0xc8452c }],
  flames: [{ at: BOWL.clone().add(v3(0, 0.86, 0)), size: 1.15 }],
  moving: [
    { name: 'banner', at: FLAG.clone().add(v3(0, 3.1, 0.14)), build: (t) => banner(t, 1.05, 1.35, { ground: 0xf4e0b0, motif: 'bull', ink: 0x8c3a22, trim: OCHRE }, 9900), move: (o, t) => { o.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0); } },
    { // Buttersack: wird hin und her gestoßen
      name: 'buttersack', at: CHURN.clone().setY(2.1), ry: 0.5,
      build: (t, m) => {
        for (const s of [-1, 1]) t.tube(t.m.rope, [v3(0, 0, 0), v3(s * 0.52, -0.95, 0)], 0.018, v3(0, 0, 1), new THREE.Color(0xe2bc84), { sides: 4 });
        t.tube(t.m.hide, range(0, 1, t.hi ? 14 : 5).map((k) => v3(lerp(-0.66, 0.66, k), -1.02 - 0.13 * Math.sin(k * Math.PI), 0)), (k) => 0.035 + 0.24 * Math.pow(Math.sin(Math.min(1, Math.max(0, k)) * Math.PI), 0.55), v3(0, 0, 1), new THREE.Color(0xc98a56), { sides: t.hi ? 14 : 6, vScale: 1.2 });
        for (const s of [-1, 1]) t.b.blob(m.wood, v3(s * 0.68, -1.02, 0), 0.05, 0.05, 0.05, new THREE.Color(s > 0 ? CREAM : WOOD_DARK), 1, 1, 0, 8, 5);
      },
      move: (o, t) => { o.rotation.z = 0.3 * Math.sin(t * 2.1) * (0.55 + 0.45 * Math.sin(t * 0.23)); },
    },
  ],
};

export const viehweideModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, SPEC);
export const buildViehweide = (kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group => buildBronzeYard(kit, daylight, anims, SPEC);
