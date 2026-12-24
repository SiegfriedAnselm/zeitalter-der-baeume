// Sammelplatz (Epoche 1, r_bushes): ein Garten aus wilden Beeren, der den ganzen Platz füllt. Ringsum Büsche mit roten, blauen und schwarzen Beeren und Haselnüssen,
// ein Wildapfelbaum mit Leiter, ein Bienenstamm, Kräuter und Pilze. In der Mitte sortieren die Sammler unter einem Rindendach: volle Körbe, Trockenmatten, Knackstein.
// Alles in Metern (Fußabdruck 7,9 m), Vorderseite +Z. Banner, Fackeln, Kräuterbündel und ein Korb am Ast bewegen sich, Bienen schwirren.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { hash01, type BauKit } from './kit';
import { banner, flicker, torch, torchFlames } from './krieger';
import { barkRoof, forkPost, planeRoof, pole, rafters, ropeCoil, torchGlow, wattle } from './lager';
import { BLUE_LEAF, bush, fern, forestFloor, HAZEL_LEAF, leaf, LEAF, leafTree, mushroom, mushrooms, stump } from './natur';
import { frame, PartBin, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { bark, basket, basketFill, boulder, dressYard, flatStone, peeled, pouch, ROPE, seat, STRAW, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';
import { morsel } from './vorratsgrube';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 7.9, rim = (a: number) => 7.55 + 0.15 * Math.sin(a * 4 + 2) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 381) - 0.5) * 0.7;
export const RED = [0xd0303a, 0xe04a3c, 0xb8243c], BLUE = [0x3f4a9c, 0x5560b4, 0x343a80], BLACK = [0x4a2348, 0x6a2c56, 0x8c2f4c], NUT = [0xb8793f, 0xcf9554, 0x9d6334], CAP = [0xa8693a, 0xc48246, 0xf0ac3a];
const FLAG = v3(-3.1, 0, 5.4), TORCHES = [v3(-1.5, 0, 6.75), v3(1.6, 0, 6.75)], TREE = v3(4.0, 0, -3.5), BEES = v3(-5.0, 0, -3.9), HUT = frame(v3(-0.9, 0, -2.5), 0.12), SWING = v3(3.05, 2.32, -1.9);

function buildBushes(t: UrzeitBuilder) {
  // [Winkel, Abstand, Breite, Höhe, Sorte]
  const all: Array<[number, number, number, number, number]> = [
    [1.02, 6.7, 0.95, 1.15, 1], [1.32, 6.75, 1.0, 1.25, 3], [1.62, 6.7, 1.0, 1.05, 2], [1.9, 6.7, 0.95, 1.1, 0],
    [2.75, 6.75, 1.0, 1.3, 3], [3.05, 6.7, 1.0, 1.1, 1], [3.36, 6.75, 1.0, 1.2, 0], [3.66, 6.7, 1.0, 1.35, 3], [4.5, 6.75, 1.0, 1.15, 2], [4.8, 6.7, 1.0, 1.25, 0], [5.1, 6.7, 0.95, 1.05, 1], [5.4, 6.65, 0.95, 1.1, 2],
    [1.18, 5.1, 0.72, 0.75, 1], [1.72, 5.0, 0.75, 0.8, 0], [4.72, 5.0, 0.75, 0.8, 1], [3.25, 5.2, 0.7, 0.75, 2], [5.05, 5.05, 0.7, 0.75, 0],
  ];
  all.forEach(([a, r, w, h, kind], i) => bush(t, pol(a, r, 0), w, h, 31000 + i * 700, {
    tones: kind === 1 ? BLUE_LEAF : kind === 3 ? HAZEL_LEAF : LEAF, fruit: [RED, BLUE, BLACK, NUT][kind], fruits: kind === 3 ? 14 : 19, size: kind === 3 ? 0.045 : 0.038, nuts: kind === 3, leaf: kind === 3 ? 0.235 : 0.185,
  }));
  for (let i = 0; i < 14; i++) { const s = 44000 + i * 3, a = lerp(1.9, 4.6, hash01(s)), p = pol(a, 5.4 + hash01(s + 1) * 1.7, 0); if (p.distanceTo(TREE) > 1.2 && p.distanceTo(BEES) > 1.2) fern(t, p, 0.5, s); }
}

/** Offene Hütte mit Rindendach; darunter eine Bank aus Stangen mit Körben. */
function buildHut(t: UrzeitBuilder) {
  const { b, m, hi } = t, roof = planeRoof(v3(2.5, 1.15, -1.35), v3(-2.5, 1.15, -1.35), v3(2.5, 2.75, 1.15), v3(-2.5, 2.75, 1.15));
  b.within(HUT, () => {
    for (const x of [-2.1, 0, 2.1]) { forkPost(t, v3(x, 0, 0.85), 2.36, 0.085, v3(0, 0, 1), 45000 + x, x !== 0); forkPost(t, v3(x, 0, -1.05), 1.16, 0.08, v3(0, 0, 1), 45010 + x); }
    pole(t, v3(-2.55, 2.4, 0.85), v3(2.55, 2.4, 0.85), 0.07, 45020, { ties: [0.09, 0.5, 0.91] });
    pole(t, v3(-2.5, 1.19, -1.05), v3(2.5, 1.19, -1.05), 0.065, 45021, { ties: [0.09, 0.5, 0.91] });
    rafters(t, roof, 6, 0.075, 45030);
    barkRoof(t, roof, 5.0, 2.97, 5, 8, 45040);
    for (const k of [0.18, 0.52, 0.86]) pole(t, roof(-0.015, k, 0.135), roof(1.015, k, 0.135), 0.036, 45050 + k * 9, { ties: [0.06, 0.94] });
    // Rückwand aus Flechtwerk
    wattle(t, (k) => v3(lerp(-2.1, 2.1, k), 0, -1.13), () => v3(0, 0, 1), 4.2, 0.55, 45060);
    // Bank
    for (const x of [-1.8, 1.6]) for (const z of [-0.72, -0.05]) forkPost(t, v3(x, 0, z), 0.6, 0.06, v3(0, 0, 1), 45070 + x + z, true, false);
    const n = hi ? 7 : 3;
    for (let i = 0; i < n; i++) { const z = lerp(-0.78, 0.0, i / (n - 1)); t.log(v3(-2.02, 0.68, z), v3(1.84, 0.68, z), hi ? 0.046 : 0.12, hi ? 0.042 : 0.11, { mat: i % 2 ? m.wood : m.bark, tint: i % 2 ? peeled(45080 + i) : bark(45080 + i), seed: 45080 + i, seg: 7, rings: 5 }); }
    for (const [i, [x, r, h, tones, size]] of ([[-1.62, 0.27, 0.3, RED, 0.036], [-1.02, 0.25, 0.26, BLUE, 0.034], [-0.42, 0.27, 0.32, NUT, 0.042], [0.2, 0.25, 0.27, BLACK, 0.034]] as const).entries()) b.within(frame(v3(x, 0.72, -0.4), i), () => { basket(t, r, h, 45100 + i, false, tones[0], false); basketFill(t, r, h, 45110 + i * 60, [...tones], size * 1.15, 24); });
    pouch(t, v3(0.86, 0.72, -0.42), 0.36, 45130, 0xe2b57c);
    pouch(t, v3(1.36, 0.72, -0.35), 0.3, 45131, 0xc88d5a);
    for (const [i, x] of [-1.4, 0.75].entries()) b.within(frame(v3(x, 0, -0.45), i), () => { basket(t, 0.24, 0.34, 45140 + i, false, i ? undefined : NUT[0], false); if (!i) basketFill(t, 0.24, 0.34, 45145, NUT, 0.045, 24); });
  });
}

/** Kräuterbündel und Pilzschnüre am vorderen Balken; hängen von y = 0 nach unten. */
function buildHerbs(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  for (let i = 0; i < 8; i++) {
    const x = -1.86 + i * 0.53, s = 45200 + i * 9, L = 0.52 + hash01(s) * 0.16;
    if (i % 3 === 2) {
      // Pilze auf der Schnur
      t.tube(m.rope, [v3(x, 0, 0), v3(x, -L - 0.12, 0)], 0.007, v3(1, 0, 0), shade(ROPE, i), { sides: 3 });
      for (let k = 0; k < 6; k++) b.within(frame(v3(x, -0.17 - k * 0.085, 0), k * 2, 1.3), () => mushroom(t, v3(0, -0.05, 0), 0.12, k % 2 ? 0 : 2, s + k));
      continue;
    }
    const tone = [[0x8fae4e, 0xb58ad0], [0xa9b45a, 0xf0c848], [0x7c9c52, 0xf4ecdc]][i % 3 === 0 ? (i / 3) % 3 : (i % 2) + 1];
    b.within(frame(v3(x, 0, 0)), () => {
      if (!hi) { b.lathe(m.plant, [[0.001, -L], [0.11, -L * 0.75], [0.03, -0.08]], 12, (_a, k) => new THREE.Color(k ? tone[0] : tone[1])); return; }
      b.lathe(m.plant, [[0.001, -L], [0.07, -L * 0.75], [0.026, -0.1], [0.02, 0]], 8, () => shade(tone[0], s, 0.1).multiplyScalar(0.7));
      t.coil(v3(0, -0.09, 0), v3(0, 1, 0), 0.03, 4, 0.009, s);
      for (let k = 0; k < 60; k++) { const a = hash01(s + k) * TAU, q = Math.sqrt(hash01(s + k + 100)), d = v3(Math.sin(a) * q * 0.24, -1, Math.cos(a) * q * 0.24).normalize(), e = v3(0, -0.06, 0).addScaledVector(d, L * (0.35 + hash01(s + k + 200) * 0.6)); if (k < 26) b.blob(m.plant, e, 0.017, 0.022, 0.017, shade(tone[1], k, 0.14), k, 1, 0.1, 5, 3); else leaf(t, e, d.clone().add(v3(Math.sin(a), 0, Math.cos(a)).multiplyScalar(0.7)).normalize(), 0.1, 0.035, pol(a, 1, 0.3), shade(tone[0], k, 0.18)); }
    });
  }
}

/** Wildapfelbaum mit Leiter und Fallobst. */
function buildTree(t: UrzeitBuilder) {
  const { m, hi } = t, S = 46000;
  leafTree(t, TREE, 5.2, 2.05, S, { leaves: 2700, tones: LEAF, fruits: 44, fruit: (p, i) => morsel(t, 'apple', p.setY(p.y - 0.06), S + i * 3) });
  const foot = TREE.clone().add(v3(-1.35, -0.04, 1.35)), top = TREE.clone().add(v3(-0.42, 3.1, 0.45)), side = v3(0.7, 0, 0.7);
  for (const s of [-1, 1]) t.log(foot.clone().addScaledVector(side, s * 0.27), top.clone().addScaledVector(side, s * 0.2), 0.042, 0.034, { mat: m.wood, tint: peeled(S + s), seed: S + s, seg: 9, rings: 7 });
  for (let i = 0; i < (hi ? 9 : 4); i++) { const k = (i + 0.7) / (hi ? 9.6 : 4.4), c = foot.clone().lerp(top, k), w = lerp(0.35, 0.29, k); pole(t, c.clone().addScaledVector(side, -w), c.clone().addScaledVector(side, w), 0.028, S + 20 + i, { ties: [0.13, 0.87] }); }
  for (let i = 0; i < (hi ? 16 : 5); i++) { const a = hash01(S + i * 3) * TAU, r = 0.7 + hash01(S + i * 3 + 1) * 1.2; morsel(t, 'apple', pol(a, r, 0.075).add(TREE), S + 60 + i); }
  t.b.within(frame(v3(2.35, 0, -2.95), 1), () => { basket(t, 0.34, 0.42, S + 90, false, 0xc94a38, false); for (let i = 0; i < (hi ? 13 : 4); i++) morsel(t, 'apple', pol(i * 2.4, Math.sqrt(i / 13) * 0.25, 0.43 + (i < 4 ? 0.08 : 0)), S + 95 + i); });
  // Ast, an dem der Korb hängt
  t.log(TREE.clone().add(v3(0, 2.35, 0)), SWING.clone().add(v3(-0.12, 0.28, 0.16)), 0.065, 0.035, { tint: bark(S + 7), seed: S + 7, seg: 8, rings: 6, bend: 0.06 });
}
/** Korb am Ast, Ursprung = Aufhängung. */
function buildSwing(t: UrzeitBuilder) {
  for (const s of [-1, 1]) t.tube(t.m.rope, [v3(0, 0.26, 0), v3(0, 0, 0), v3(s * 0.22, -0.72, 0)], 0.011, v3(0, 0, 1), shade(ROPE, s), { sides: 4 });
  t.b.within(frame(v3(0, -1.02, 0)), () => { basket(t, 0.24, 0.3, 46200, false, 0xd0303a, false); basketFill(t, 0.24, 0.3, 46210, RED, 0.036, 34); });
}

/** Hohler Stamm mit Waben, in dem wilde Bienen wohnen. */
function buildHive(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  b.within(frame(BEES, 0.75), () => {
    t.log(v3(0, -0.05, 0), v3(0.06, 2.3, -0.06), 0.52, 0.42, { tint: bark(46300), seed: 46300, seg: 22, rings: 13, knots: 5, ground: true, bend: 0.04 });
    for (let i = 0; i < 5; i++) t.log(pol(i * 1.26, 0.36, 0.3), pol(i * 1.26 + 0.2, 1.0, -0.03), 0.2, 0.07, { tint: bark(46310 + i), seed: 46310 + i, seg: 9, rings: 4 });
    t.log(v3(0.12, 1.75, 0), v3(0.95, 2.5, 0.12), 0.15, 0.09, { tint: bark(46320), seed: 46320, seg: 10, rings: 5 });
    // Flugloch mit Waben und Honig
    const at = (a: number, k: number, z: number) => v3(0.03 + Math.sin(a) * 0.19 * k, 1.32 + Math.cos(a) * 0.34 * k, 0.47 + z);
    b.grid(m.stone, range(0, TAU, hi ? 24 : 8), [0.001, 0.8, 1, 1.16], (a, k) => ({ p: at(a, k, k > 0.9 ? 0.05 - (k - 1) * 0.35 : 0.012), uv: [a, k], c: new THREE.Color(k < 0.9 ? 0x4a2c16 : 0xd9a066) }), { closed: true, flip: true });
    for (let j = 0; j < (hi ? 4 : 2); j++) b.within(frame(v3(-0.08 + j * (hi ? 0.075 : 0.15), 1.34, 0.5), 0.2), () => b.blob(m.plant, v3(0, 0, 0), 0.03, 0.22 - Math.abs(j - 1.5) * 0.03, 0.06, shade(0xf0b43c, j, 0.1), j, 0.9, 0.04, 9, 8));
    if (hi) for (const [x, L] of [[-0.06, 0.3], [0.05, 0.2], [0.11, 0.38]]) t.tube(m.plant, [v3(x, 1.06, 0.52), v3(x, 1.06 - L * 0.6, 0.53), v3(x, 1.06 - L, 0.52), v3(x, 1.05 - L, 0.52)], (k) => (k > 0.95 ? 0.004 : 0.013 + k * 0.012), v3(0, 0, 1), new THREE.Color(0xf4a82a), { sides: 6 });
    b.within(frame(v3(-0.42, 0, 1.0)), () => { basket(t, 0.22, 0.24, 46340, false, 0xf0b43c, false); if (hi) for (let i = 0; i < 7; i++) b.within(frame(pol(i * 2.4, i * 0.022, 0.25), i, 0.6), () => b.block(m.parts.plant, 0, 0, 0, 0.14, 0.05, 0.1, shade(0xf0b43c, i, 0.14), 'z', 0.1)); });
    mushrooms(t, v3(0.75, 0, 0.55), 0.3, 6, 0, 46350, 0.2);
  });
}

/** Drei Trockenmatten auf Beinen: Pilze, Apfelscheiben, Beeren. */
function buildTrays(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  for (const [i, [x, z, ry]] of ([[3.35, 1.15, -0.35], [4.0, 2.75, -0.6]] as const).entries()) b.within(frame(v3(x, 0, z), ry), () => {
    const W = 0.95, D = 0.52, Y = 0.66;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) forkPost(t, v3(sx * (W - 0.08), 0, sz * (D - 0.06)), Y - 0.06, 0.042, v3(1, 0, 0), 46400 + i * 9 + sx + sz * 2, true, false);
    for (const sz of [-1, 1]) pole(t, v3(-W - 0.1, Y, sz * (D - 0.06)), v3(W + 0.1, Y, sz * (D - 0.06)), 0.036, 46420 + i * 3 + sz, { ties: [0.09, 0.91] });
    const cols = hi ? 22 : 2, rows = hi ? 10 : 1;
    for (const flip of [false, true]) b.grid(m.straw, range(-W, W, cols), range(-D, D, rows), (q, w) => { const o = (Math.round((q + W) * 11.58) + Math.round((w + D) * 9.62)) % 2; return { p: v3(q, Y + 0.05 + (hi ? o * 0.012 : 0) - 0.03 * Math.cos((q / W) * 1.5), w), uv: [q * 2, w * 2], c: shade(STRAW[Math.abs(Math.round(w * 13)) % 3], Math.round(w * 13), 0.08), s: hi ? 0.8 + o * 0.22 : 1 }; }, { flip: !flip });
    for (let j = 0; j < (hi ? 34 : 12); j++) {
      const s = 46500 + i * 300 + j * 4, p = v3(lerp(-W + 0.1, W - 0.1, ((j * 7) % 34) / 33), Y + 0.045, lerp(-D + 0.09, D - 0.09, hash01(s)));
      if (i === 0) b.within(frame(p, hash01(s + 1) * 6, hash01(s + 2) > 0.5 ? 0.2 : 1.4), () => mushroom(t, v3(0, 0, 0), hi ? 0.13 : 0.2, j % 3 ? 0 : 2, s));
      else {
        // Apfelscheiben mit rotem Rand
        const r = hi ? 0.075 : 0.13;
        b.within(frame(p.setY(p.y + 0.012), 0, (hash01(s + 1) - 0.5) * 0.3, (hash01(s + 2) - 0.5) * 0.3), () => b.lathe(m.plant, [[r * 0.98, 0], [r, 0.014], [r * 0.86, 0.016], [0.001, 0.016]], hi ? 11 : 15, (_a, k) => new THREE.Color(k < 2 ? 0xc8432e : 0xf7e8b8)));
        if (hi) for (const f of [-1, 1]) b.blob(m.stone, p.clone().add(v3(f * 0.012, 0.014, 0)), 0.006, 0.005, 0.012, new THREE.Color(0x6a3a20), 1, 1, 0, 5, 3);
      }
    }
  });
}

/** Sortierplatz vor der Hütte: große Körbe, Knackstein mit Nüssen, Sitzstämme. */
function buildSorting(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  const B: Array<[number, number, number, number, number[], number]> = [[-3.55, 1.35, 0.44, 0.5, RED, 0.05], [-2.75, 2.05, 0.4, 0.44, BLUE, 0.046], [-3.75, 2.55, 0.42, 0.46, NUT, 0.055], [-2.85, 3.1, 0.34, 0.38, CAP, 0.05], [-1.95, 1.3, 0.34, 0.4, BLACK, 0.044]];
  B.forEach(([x, z, r, h, tones, size], i) => b.within(frame(v3(x, 0, z), i), () => {
    basket(t, r, h, 47000 + i, false, tones[0], false);
    basketFill(t, r, h, 47010 + i * 60, tones, size, 30);
    // Tragriemen
    if (hi) for (const s of [-1, 1]) t.tube(m.rope, range(0, 1, 9).map((k) => v3(s * r * 0.4, h * 0.95 - k * h * 0.75, r * (0.98 + 0.06 * (1 - k)) + Math.sin(k * Math.PI) * 0.13)), 0.016, v3(1, 0, 0), shade(ROPE, i + s), { sides: 5 });
  }));
  // Knackstein
  const C = v3(0.75, 0, 1.6);
  b.within(frame(C, 0.4), () => {
    flatStone(t, 0.5, 0.26, 0.38, shade(0xdcc09a, 3), 47400);
    b.within(frame(v3(0.12, 0.33, -0.02), 0.5), () => b.blob(m.stone, v3(0, 0, 0), 0.12, 0.085, 0.09, shade(0xb9b0a4, 5), 47401, 0.95, hi ? 0.02 : 0, 14, 9));
    for (let i = 0; i < (hi ? 26 : 5); i++) { const s = 47410 + i * 3, a = hash01(s) * TAU, r = 0.12 + hash01(s + 1) * 0.62, on = r < 0.32; morsel(t, 'nut', v3(Math.sin(a) * r, on ? 0.3 : 0.05, Math.cos(a) * r * (on ? 0.8 : 1)), s); }
    if (hi) for (let i = 0; i < 18; i++) { const s = 47500 + i * 3, a = hash01(s) * TAU, r = 0.45 + hash01(s + 1) * 0.4; b.within(frame(pol(a, r, 0.03), s, hash01(s + 2) * 3), () => b.lathe(m.stone, [[0.03, 0.02], [0.026, 0], [0.001, -0.008]], 6, () => shade(0xb8793f, i, 0.2))); }
  });
  seat(t, v3(0.75, 0, 2.75), 0.05, 1.5, 0.2, 47600, [0xb7a590, 0xe9dcc4, 0x84705e]);
  seat(t, v3(1.95, 0, 1.75), 1.35, 1.2, 0.18, 47610);
  ropeCoil(t, v3(-0.75, 0.01, 1.25), 0.2, 3, 47620);
  // Bannerpfahl
  t.log(FLAG.clone().setY(-0.05), FLAG.clone().setY(3.75), 0.1, 0.072, { mat: m.wood, tint: peeled(47700), seed: 47700, seg: 13, rings: 10, knots: 2, ground: true });
  t.coil(FLAG.clone().setY(3.25), v3(0, 1, 0), 0.084, 6, 0.018, 47701);
  b.within(frame(FLAG.clone().setY(3.66)), () => { basket(t, 0.24, 0.26, 47710, false, 0xd0303a, false); basketFill(t, 0.24, 0.26, 47711, RED, 0.044, 34); });
  for (let i = 0; i < (hi ? 8 : 4); i++) t.pebble(pol(i * (hi ? 0.78 : 1.57), 0.22, 0.05).add(FLAG), 0.14, 0.1, 0.12, 47720 + i);
}

/** Kräuterbeet rechts vorn, Pilze am Stumpf links vorn, Findling und Trittsteine auf dem Weg. */
function buildBeds(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  for (let i = 0; i < 60; i += hi ? 1 : 3) { const s = 48000 + i * 3, a = hash01(s) * TAU, r = Math.sqrt(hash01(s + 1)), x = 4.35 + Math.sin(a) * r * 1.35, z = 4.75 + Math.cos(a) * r * 0.95, row = Math.floor((x - 2.9) * 1.15); tuft(b, m.parts, x, z, 0.24 + hash01(s + 2) * 0.16, s, [0xb58ad0, 0xf4ecdc, 0xf0c848, 0xe0503a][((row % 4) + 4) % 4]); }
  for (let i = 0; i < (hi ? 20 : 9); i++) { const a = (i / (hi ? 20 : 9)) * TAU; t.pebble(v3(4.35 + Math.sin(a) * 1.55, 0.05, 4.75 + Math.cos(a) * 1.12), 0.15 + hash01(i) * 0.05, 0.1, 0.13, 48300 + i); }
  stump(t, v3(-5.3, 0, 3.1), 0.42, 0.5, 48400);
  b.within(frame(v3(-5.3, 0.5, 3.1)), () => mushrooms(t, v3(0, 0, 0), 0.26, 6, 2, 48410, 0.16));
  mushrooms(t, v3(-4.75, 0, 3.75), 0.4, 8, 1, 48430, 0.24);
  mushrooms(t, v3(-5.9, 0, 3.8), 0.36, 7, 0, 48450, 0.22);
  boulder(t, v3(5.7, 0.28, 0.1), 0.62, 0.5, 0.52, 48470, { moss: 0.8 });
  boulder(t, v3(-4.6, 0.22, 4.9), 0.48, 0.38, 0.42, 48471, { moss: 0.9 });
  for (let i = 0; i < 6; i++) b.within(frame(v3(0.18 * Math.sin(i * 2), 0, 3.75 + i * 0.6), i), () => flatStone(t, 0.31, 0.07, 0.24, shade(0xd6bf9c, i, 0.08), 48480 + i));
}

/** Eine Fassung des Sammelplatzes; Banner, Kräuter und der Korb am Ast sind eigene, bewegte Gruppen. */
export function sammelplatzModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far);
  yard(t, R, rim, (x, z, c) => { const r = Math.hypot(x, z - 0.6), worn = Math.max(1 - smoothstep(r, 3.4, 5.2), Math.exp(-Math.pow(x / 1.1, 2)) * smoothstep(z, 2, 4)); forestFloor(x, z, c, 0.9 * (1 - worn)); });
  for (const f of [buildBushes, buildHut, buildTree, buildHive, buildTrays, buildSorting, buildBeds]) f(t);
  TORCHES.forEach((p, i) => torch(t, p, 48500 + i * 5));
  const free = (x: number, z: number) => !(Math.abs(x) < 1.1 && z > 3) && !(Math.abs(x + 0.9) < 2.6 && z < -1.2 && z > -4) && Math.hypot(x - TREE.x, z - TREE.z) > 0.5 && Math.hypot(x + 3.1, z - 2.1) > 1.6;
  dressYard(t, R, rim, 100, 60, free);
  t.b.within(frame(v3(0, 0, 0)), () => dressYard(t, R, () => 5.9, 0, 36, free));
  const g = t.b.build([m.soil]);
  const part = (name: string, at: V, build: (q: UrzeitBuilder) => void, ry = 0) => {
    const q = new UrzeitBuilder(m, !far, far), o = new THREE.Group();
    build(q);
    const inner = q.b.build();
    inner.name = name;
    o.position.copy(at); o.rotation.y = ry;
    g.add(o.add(inner));
  };
  part('banner', FLAG.clone().add(v3(0, 3.25, 0.15)), (q) => banner(q, 0.85, 1.2, { ground: 0xf6ead0, motif: 'berries', ink: 0xc22f3c, trim: 0x6f8f4a }, 48600));
  part('kraeuter', v3(0, 2.33, 0.85).applyMatrix4(HUT), buildHerbs, 0.12);
  part('korb', SWING, buildSwing);
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

const BEE_COUNT = 9;
/** Tagsüber schwirren `count` Bienen um das Flugloch `home`; `spread` = Reichweite. */
export function bees(g: THREE.Object3D, kit: BauKit, daylight: DaylightState, anims: Anim[], home: V, count: number, spread = 1) {
  if (daylight.nightGlow >= 0.3) return;
  const b = new PartBin(), m = urzeitMaterials(kit, false), swarm: THREE.Object3D[] = [];
  for (const [z, c] of [[-0.022, 0x3a2a1c], [0, 0xf2b632], [0.022, 0x3a2a1c]] as const) b.blob(m.plant, v3(0, 0, z), 0.017, 0.017, 0.016, new THREE.Color(c), 1, 1, 0, 6, 4);
  for (const s of [-1, 1]) b.quad(m.plant, v3(0, 0.014, 0.012), v3(s * 0.045, 0.034, 0.012), v3(s * 0.045, 0.034, -0.02), v3(0, 0.014, -0.012), new THREE.Color(0xfdf6e6));
  const bee = b.build([m.plant]);
  for (let i = 0; i < count; i++) { const o = bee.clone(); live(o); swarm.push(o); g.add(o); }
  anims.push((t) => swarm.forEach((o, i) => {
    const q = t * (0.9 + i * 0.07) + i * 2.1, r = (0.35 + 0.55 * (0.5 + 0.5 * Math.sin(q * 0.37 + i))) * spread;
    const x = home.x + r * Math.sin(q * 1.3), z = home.z + r * Math.cos(q * 1.1) + 0.2, y = home.y + 0.32 * Math.sin(q * 1.9 + i) + 0.02 * Math.sin(t * 30 + i);
    o.rotation.y = Math.atan2(x - o.position.x, z - o.position.z);
    o.position.set(x, y, z);
  }));
}
/** Sammelplatz fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle; tagsüber schwirren Bienen um ihren Stamm. */
export function buildSammelplatz(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'sammelplatz-1', (far) => sammelplatzModel(kit, far), 68);
  live(model);
  g.add(model);
  bees(g, kit, daylight, anims, v3(0.03, 1.32, 0.75).applyMatrix4(frame(BEES, 0.75)), BEE_COUNT);
  anims.push((t) => {
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    for (const f of model.parts('kraeuter')) f.rotation.x = 0.05 * Math.sin(t * 1.2) + 0.02 * Math.sin(t * 2.9);
    for (const f of model.parts('korb')) f.rotation.set(0.07 * Math.sin(t * 1.05), 0.2 * Math.sin(t * 0.4), 0.06 * Math.sin(t * 0.9 + 1));
    TORCHES.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  torchGlow(g, kit, daylight, TORCHES);
  return g;
}
