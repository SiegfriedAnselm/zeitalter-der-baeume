// Jagdgrund (Epoche 1, r_hunt): Lichtung am Waldrand, die den ganzen Platz füllt. Hinten lenken zwei Reisigzäune das Wild in eine Fallgrube,
// ein Hochsitz mit Zweigen als Tarnung überblickt sie. Davor Jagdzelt, Feuer, Gerbrahmen, Trockengestell, bemalter Stein und eine Zielscheibe zum Üben.
// Alles in Metern (Fußabdruck 9,9 m), Vorderseite +Z. Feuer, Fackeln, Banner und die Haut im Rahmen bewegen sich, ein Busch raschelt ab und zu.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { hash01, type BauKit } from './kit';
import { banner, bow, EARTH, flicker, PAINT_WHITE, pelt, quiver, standingTarget, torch, torchFlames, weaponRack } from './krieger';
import { barkRoof, forkPost, hideRoof, planeRoof, pole, rafters, ropeCoil, sled, torchGlow } from './lager';
import { BLUE_LEAF, brushFence, bush, fern, fir, forestFloor, leafTree, mushrooms, stump, tracks, twig, LEAF } from './natur';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { antlers, bark, basket, boulder, dressYard, fireEffects, fireplace, firewood, hide, OCHRE, paint, peeled, ROPE, seat, skull, spear, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';
import { jerky } from './vorratsgrube';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 9.9, rim = (a: number) => 9.5 + 0.2 * Math.sin(a * 5 + 1) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 371) - 0.5) * 0.9;
const FIRE = v3(0.5, 0, 3.1), FIRE_R = 0.62, PIT = v3(-0.7, 0, -3.7), STAND = v3(4.1, 0, -3.6), FLAG = v3(-3.7, 0, 7.0), TORCHES = [v3(-1.7, 0, 8.6), v3(1.9, 0, 8.6), v3(-7.3, 0, 1.9)];
const TENT = frame(v3(-5.1, 0, -0.5), 0.75), TAN = frame(v3(6.6, 0, 0.7), -0.95), RACK = frame(v3(5.5, 0, 3.6), -0.7), RUSTLE = v3(7.9, 0, -2.4);
/** Die beiden Treibzäune: vom Waldrand zur Grube. */
const fenceL = (k: number) => v3(lerp(-2.25, -5.6, k) - 0.35 * Math.sin(k * 3), 0, lerp(-4.0, -7.3, k)), fenceR = (k: number) => v3(lerp(0.85, 2.1, k) + 0.3 * Math.sin(k * 3), 0, lerp(-4.3, -9.0, k));
const trail = (k: number) => v3(lerp(-1.7, -0.8, k) + 0.35 * Math.sin(k * 5), 0, lerp(-9.1, -5.1, k));

function buildWood(t: UrzeitBuilder) {
  for (const [i, [x, z, H, r]] of ([[-7.85, -2.9, 5.9, 1.7], [-7.0, -5.3, 6.6, 1.75], [-3.9, -7.6, 5.4, 1.45], [4.0, -7.7, 6.8, 1.75], [6.6, -5.4, 5.7, 1.6], [0.2, -8.55, 4.3, 1.1]] as const).entries()) fir(t, v3(x, 0, z), H, r, 24000 + i * 900);
  leafTree(t, v3(7.85, 0, -0.3), 5.6, 1.75, 24900, { leaves: 1900 });
  leafTree(t, v3(-8.05, 0, 3.6), 4.6, 1.5, 25900, { leaves: 1500, tones: BLUE_LEAF });
  const B: Array<[number, number, number, number]> = [[-8.7, 0.9, 0.95, 1.0], [-6.3, 6.4, 0.95, 0.9], [-5.6, -3.7, 0.9, 1.0], [6.2, -7.3, 0.85, 0.8], [8.4, 3.0, 0.95, 1.0], [6.9, 6.3, 0.9, 0.85], [2.3, -6.6, 0.8, 0.75], [4.8, 7.7, 0.7, 0.6], [-7.7, 5.1, 0.75, 0.7]];
  B.forEach(([x, z, r, h], i) => bush(t, v3(x, 0, z), r, h, 26000 + i * 700, { tones: i % 3 === 1 ? BLUE_LEAF : LEAF, fruit: i % 3 === 0 ? [0xc22f3c, 0xd9484a] : undefined, fruits: 16 }));
  for (let i = 0; i < 18; i++) { const s = 27500 + i * 3, a = lerp(1.5, 4.8, hash01(s)), r = lerp(6.2, 8.9, Math.sqrt(hash01(s + 1))), p = pol(a, r, 0); if (Math.hypot(p.x - STAND.x, p.z - STAND.z) > 1.7 && (p.x < -4.5 || p.x > 2.3 || r > 8.4)) fern(t, p, 0.5 + hash01(s + 2) * 0.3, s); }
  // Umgestürzter Stamm mit Pilzen, Stümpfe
  t.log(v3(-4.4, 0.24, 5.3), v3(-7.0, 0.2, 4.3), 0.27, 0.2, { tint: bark(27600), seed: 27600, seg: 16, rings: 9, knots: 4, bend: 0.05 });
  t.b.within(frame(v3(-5.5, 0.46, 4.74)), () => mushrooms(t, v3(0, 0, 0), 0.2, 5, 2, 27610, 0.15));
  stump(t, v3(6.4, 0, -2.0), 0.32, 0.42, 27620);
  stump(t, v3(2.9, 0, 6.1), 0.3, 0.36, 27630);
  mushrooms(t, v3(6.0, 0, -1.4), 0.42, 7, 1, 27640, 0.2);
  mushrooms(t, v3(-7.0, 0, -1.9), 0.4, 6, 0, 27660, 0.2);
}

/** Fallgrube: Erdwall um ein dunkles Loch mit Spitzpfählen; die Decke aus Ästen und Laub ist zur Hälfte eingebrochen. */
export function fallPit(t: UrzeitBuilder) {
  const { b, m, hi } = t, W = 1.32, D = 1.02, H = 0.4, dark = new THREE.Color(0x2f2118), earth = new THREE.Color(0xb98d5c), clod = new THREE.Color(0xd3ab78);
  // Profil von innen nach außen: Boden, Wand, Kamm, Hang
  const prof = [[0.001, 0.09], [0.86, 0.09], [0.93, 0.24], [1, H * 0.9], [1.1, H], [1.28, H * 0.55], [1.52, 0.0]];
  b.grid(m.parts.mound, range(0, TAU, hi ? 48 : 12), prof.map((_, i) => i), (a, i) => {
    const [k, y] = prof[i], n = soft(Math.sin(a) * 3 + 20, Math.cos(a) * 3 + i + 20, 372), kk = i > 2 ? k + (n - 0.5) * 0.12 : k;
    return { p: v3(Math.sin(a) * W * kk, y * (i > 2 ? 0.8 + n * 0.45 : 1), Math.cos(a) * D * kk), uv: [a * 1.2, k * 1.5], c: i < 2 ? dark : i === 2 ? dark.clone().lerp(earth, 0.4) : earth.clone().lerp(clod, n) };
  }, { closed: true, flip: true });
  for (let i = 0; i < (hi ? 24 : 8); i++) { const a = hash01(i + 27700) * TAU, k = 1.1 + hash01(i + 27750) * 0.4; t.pebble(v3(Math.sin(a) * W * k, H * (1.45 - k) * 0.9 + 0.05, Math.cos(a) * D * k), 0.05 + hash01(i) * 0.09, 0.05, 0.06, 27700 + i); }
  for (let i = 0; i < 9; i++) { const x = -0.95 + (i % 5) * 0.42 + (i > 4 ? 0.2 : 0), z = i > 4 ? 0.32 : -0.28; t.log(v3(x, 0.0, z), v3(x + (hash01(i) - 0.5) * 0.12, 0.5 + hash01(i + 4) * 0.12, z), 0.05, 0.042, { mat: m.wood, tint: peeled(27800 + i), seed: 27800 + i, seg: 7, rings: 2, point: 0.2 }); }
  // Decke: Stangen quer, links noch ganz, rechts geknickt
  for (let i = 0; i < 11; i++) {
    const x = -1.2 + i * 0.235, s = 27820 + i, w = D * 1.2 * Math.sqrt(Math.max(0.2, 1 - Math.pow(x / (W * 1.25), 2))), y = H + 0.05, o = { mat: i % 2 ? m.bark : m.wood, tint: i % 2 ? bark(s) : peeled(s), seed: s, seg: 7, rings: 4 };
    if (i < 6) t.log(v3(x, y, -w), v3(x + 0.05, y, w), 0.034, 0.028, { ...o, bend: 0.03 });
    else { t.log(v3(x, y, -w), v3(x - 0.1, 0.14, -0.12), 0.034, 0.03, o); if (i % 2) t.log(v3(x, y, w), v3(x + 0.08, 0.16, 0.2), 0.034, 0.03, o); }
  }
  for (const z of [-0.45, 0.05, 0.5]) t.log(v3(-1.4, H + 0.1, z), v3(0.12, H + 0.1, z + 0.06), 0.026, 0.02, { tint: bark(27840 + z), seed: 27840 + z, seg: 6, rings: 4, bend: 0.03 });
  for (let i = 0; i < (hi ? 26 : 9); i++) { const s = 27850 + i * 4, x = lerp(-1.3, 0.05, hash01(s)), z = lerp(-0.85, 0.85, hash01(s + 1)), a = hash01(s + 2) * TAU; twig(t, v3(x, H + 0.13, z), v3(Math.sin(a), 0.12, Math.cos(a)).normalize(), 0.46, s, i % 4 ? LEAF : [0xb98a44, 0xa8703a]); }
}
function buildPit(t: UrzeitBuilder) {
  t.b.within(frame(PIT), () => fallPit(t));
  brushFence(t, fenceL, 4.9, 0.95, 28000);
  brushFence(t, fenceR, 4.9, 0.95, 29000);
  tracks(t, trail, 26, 28900);
}

/** Hochsitz: vier schräge Stämme, Plattform mit Zweigen als Tarnung, Rindendach und Leiter. */
function buildStand(t: UrzeitBuilder) {
  const { b, m, hi } = t, Y = 2.75, W = 0.98, foot = 1.24, top = 4.45, corner = (sx: number, sz: number, y: number) => { const k = y / top, w = lerp(foot, W * 0.84, k); return v3(sx * w, y, sz * w); };
  b.within(frame(STAND, 0.42), () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) t.log(corner(sx, sz, -0.06), corner(sx, sz, sz > 0 ? top + 0.12 : top - 0.4), 0.115, 0.08, { tint: bark(28500 + sx * 3 + sz), seed: 28500 + sx * 3 + sz, seg: 12, rings: 12, knots: 3, ground: true });
    // Kreuzstreben auf drei Seiten, vorn steht die Leiter
    for (const [ax, az, bx, bz, n] of [[-1, -1, 1, -1, v3(0, 0, -1)], [-1, -1, -1, 1, v3(-1, 0, 0)], [1, -1, 1, 1, v3(1, 0, 0)]] as const) for (const f of [0, 1]) {
      const p = corner(f ? bx : ax, f ? bz : az, 0.35), q = corner(f ? ax : bx, f ? az : bz, 2.3);
      t.log(p.addScaledVector(n, 0.09 + f * 0.09), q.addScaledVector(n, 0.09 + f * 0.09), 0.05, 0.043, { mat: m.wood, tint: peeled(28520 + f), seed: 28520 + f + ax, seg: 8, rings: 6 });
    }
    for (const s of [-1, 1]) pole(t, v3(-W - 0.42, Y - 0.12, s * 0.92), v3(W + 0.42, Y - 0.12, s * 0.92), 0.07, 28530 + s, { ties: [0.17, 0.83] });
    const n = hi ? 14 : 5;
    for (let i = 0; i < n; i++) { const x = lerp(-W - 0.26, W + 0.26, i / (n - 1)); t.log(v3(x, Y, -1.2 - hash01(i) * 0.08), v3(x, Y, 1.2 + hash01(i + 3) * 0.08), hi ? 0.064 : 0.17, hi ? 0.058 : 0.16, { mat: i % 3 ? m.wood : m.bark, tint: i % 3 ? peeled(28540 + i) : bark(28540 + i), seed: 28540 + i, seg: 8, rings: 4 }); }
    // Brüstung mit Zweigen, vorn links offen für die Leiter
    for (const y of [Y + 0.42, Y + 0.82]) {
      for (const s of [-1, 1]) pole(t, v3(s * (W + 0.1), y, -1.12), v3(s * (W + 0.1), y, 1.12), 0.038, 28560 + s + y, { ties: y > 3.3 ? [0.14, 0.86] : [] });
      pole(t, v3(-W - 0.2, y, -0.98), v3(W + 0.2, y, -0.98), 0.038, 28570 + y, { ties: [0.12, 0.88] });
      pole(t, v3(-0.1, y, 0.98), v3(W + 0.2, y, 0.98), 0.038, 28580 + y, { ties: [0.8] });
    }
    for (let i = 0; i < (hi ? 40 : 22); i++) {
      const s = 28600 + i * 4, e = i % 4, q = lerp(-1.05, 1.05, hash01(s)), y = Y + 0.12 + hash01(s + 1) * 0.55, p = e === 0 ? v3(-W - 0.16, y, q) : e === 1 ? v3(W + 0.16, y, q) : e === 2 ? v3(q, y, -1.05) : v3(0.5 + q * 0.5, y, 1.05);
      twig(t, p, v3((hash01(s + 2) - 0.5) * 0.9 + (e < 2 ? (e ? 0.35 : -0.35) : 0), 0.85, (hash01(s + 3) - 0.5) * 0.9).normalize(), 0.52, s);
    }
    const roof = planeRoof(v3(W + 0.45, top - 0.62, -1.4), v3(-W - 0.45, top - 0.62, -1.4), v3(W + 0.45, top + 0.22, 1.35), v3(-W - 0.45, top + 0.22, 1.35));
    rafters(t, roof, 4, 0.07, 28640);
    barkRoof(t, roof, 2.86, 2.9, 5, 6, 28650);
    for (const k of [0.25, 0.7]) pole(t, roof(-0.02, k, 0.13), roof(1.02, k, 0.13), 0.034, 28660 + k * 9, { ties: [0.1, 0.5, 0.9] });
    // Leiter
    for (const s of [-1, 1]) t.log(v3(-0.55 + s * 0.24, -0.04, 2.15), v3(-0.55 + s * 0.2, Y + 0.72, 1.16), 0.042, 0.036, { mat: m.wood, tint: peeled(28670 + s), seed: 28670 + s, seg: 9, rings: 7 });
    for (let i = 0; i < (hi ? 9 : 4); i++) { const k = (i + 0.7) / (hi ? 9.6 : 4.4), y = k * (Y + 0.1), z = lerp(2.15, 1.36, k); pole(t, v3(-0.87, y, z), v3(-0.23, y, z), 0.03, 28680 + i, { ties: i % 2 ? [0.14] : [0.86] }); }
    // Oben: Fell, Köcher, Speer; vorn am Dach ein Geweih
    if (hi) { pelt(t, v3(0.2, Y + 0.09, -0.1), 0.3, 0.55, 0.7, [0xb7a590, 0xf0e5d0, 0x84705e], 28700, 500); quiver(t, v3(0.72, Y + 0.07, -0.7), 0.6, 0.62, 28710); spear(t, v3(0.62, Y + 0.08, 0.6), v3(0.95, Y + 1.5, 1.05), 28720); }
    b.within(frame(v3(0.1, top + 0.18, 1.46), 0, 0.2), () => antlers(t, 0.72));
    t.coil(v3(0.1, top + 0.2, 1.42), v3(1, 0, 0), 0.07, 5, 0.014, 28730);
  });
}

/** Jagdzelt: Satteldach aus Häuten über einem Firstbaum, innen Felle. */
function buildTent(t: UrzeitBuilder) {
  const { b, m, hi } = t, H = 2.45, X = 1.75, Z = 1.75;
  b.within(TENT, () => {
    const L = planeRoof(v3(-X, 0.08, -Z), v3(-X, 0.08, Z), v3(0, H, -Z - 0.05), v3(0, H, Z + 0.3), 0.07, 3), Q = planeRoof(v3(X, 0.08, Z), v3(X, 0.08, -Z), v3(0, H, Z + 0.3), v3(0, H, -Z - 0.05), 0.07, 3);
    for (const z of [-Z + 0.08, Z + 0.12]) for (const s of [-1, 1]) t.log(v3(s * X * 0.98, -0.05, z + s * 0.05), v3(-s * 0.36, H + 0.5, z + s * 0.05 + (z > 0 ? 0.12 : 0)), 0.065, 0.045, { mat: s > 0 ? m.wood : m.bark, tint: s > 0 ? peeled(29500 + z) : bark(29500 + z), seed: 29500 + z + s, seg: 10, rings: 7, knots: 1 });
    pole(t, v3(0, H - 0.04, -Z - 0.3), v3(0, H - 0.02, Z + 0.62), 0.06, 29510, { peel: false, ties: [0.07, 0.85] });
    for (const [i, r] of [L, Q].entries()) rafters(t, r, 3, 0.07, 29520 + i * 9);
    hideRoof(t, L, 3.6, 2.9, 29540, [[0.3, 0.45, 0.75, 1.0, 0.1, [0xc78552, 0xf7e6c8, 0x8a5230]], [0.78, 0.5, 0.6, 0.85, -0.12, [0xb7a590, 0xf0e5d0, 0x84705e]]], 700);
    hideRoof(t, Q, 3.6, 2.9, 29640, [[0.62, 0.5, 0.8, 1.05, 0.08, [0xb06c3e, 0xf3dcb6, 0x74401f]]], 800);
    // Rückwand und innen Felle
    b.grid(m.hide, [-1, 0, 1], [0, 1], (x, k) => ({ p: v3(x * X * 0.95 * (1 - k) , 0.03 + k * (H - 0.1), -Z + 0.18), uv: [x, k * 2], c: new THREE.Color(0xd9ac78) }));
    b.grid(m.hide, [1, 0, -1], [0, 1], (x, k) => ({ p: v3(x * X * 0.95 * (1 - k), 0.03 + k * (H - 0.1), -Z + 0.16), uv: [x, k * 2], c: new THREE.Color(0xefcc98) }));
    pelt(t, v3(-0.65, 0.06, 0.1), 0.1, 0.62, 0.95, [0xcdb596, 0xf4ead4, 0x9a7c5c], 29700, 700);
    pelt(t, v3(0.68, 0.06, -0.1), -0.1, 0.6, 0.95, [0xc0713c, 0xf3dcb6, 0x7e4526], 29720, 700);
    b.within(frame(v3(0.06, H + 0.02, Z + 0.62), 0, 0.12), () => skull(t, 1.15));
    for (const s of [-1, 1]) for (let i = 0; i < (hi ? 7 : 3); i++) t.pebble(v3(s * (X + 0.08), 0.08, lerp(-Z, Z, i / (hi ? 6 : 2))), 0.19 + hash01(i) * 0.05, 0.12, 0.15, 29730 + i + s);
    b.within(frame(v3(-1.75, 0.95, Z + 0.32), -0.35, -0.2, 0.12), () => bow(t, 1.5, 29750));
    quiver(t, v3(1.72, 0, Z + 0.35), 0.3, 0.72, 29760);
  });
}

/** Rahmen, in den die Haut gespannt ist (die Haut selbst ist ein bewegtes Teil), und das Gestell mit Fleisch. */
function buildRacks(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  b.within(TAN, () => {
    for (const s of [-1, 1]) { t.log(v3(s * 1.12, -0.05, 0), v3(s * 1.08, 2.65, 0), 0.07, 0.055, { mat: m.wood, tint: peeled(29800 + s), seed: 29800 + s, seg: 11, rings: 8, knots: 1, ground: true }); t.log(v3(s * 1.1, 1.7, -0.06), v3(s * 1.2, 0, -0.95), 0.045, 0.04, { tint: bark(29806 + s), seed: 29806 + s, seg: 8, rings: 4 }); }
    for (const y of [0.32, 2.45]) pole(t, v3(-1.4, y, 0.08), v3(1.4, y, 0.08), 0.05, 29810 + y, { ties: [0.11, 0.89] });
    if (hi) for (let i = 0; i < 24; i++) {
      // Schnüre von der Haut zum Rahmen
      const a = (i / 24) * TAU + 0.1, k = Math.min(1.06 / Math.max(0.001, Math.abs(Math.sin(a))), 1.05 / Math.max(0.001, Math.abs(Math.cos(a)))), q = v3(Math.sin(a) * k, 1.4 + Math.cos(a) * k, 0.06), p = v3(Math.sin(a) * 0.72, 1.4 + Math.cos(a) * 0.78, 0.09);
      t.tube(m.rope, [p, q], 0.008, v3(0, 0, 1), shade(ROPE, i), { sides: 3 });
    }
    // Schaber und Schale am Fuß
    t.pebble(v3(0.5, 0.05, 0.7), 0.1, 0.03, 0.07, 29830);
    b.within(frame(v3(-0.6, 0, 0.75)), () => basket(t, 0.24, 0.26, 29840, false, undefined, false));
  });
  b.within(RACK, () => {
    for (const s of [-1, 1]) forkPost(t, v3(s * 1.15, 0, 0), 1.75, 0.065, v3(0, 0, 1), 29850 + s, true);
    pole(t, v3(-1.45, 1.78, 0), v3(1.45, 1.78, 0), 0.045, 29860, { ties: [0.1, 0.9] });
    for (let i = 0; i < 9; i++) { const x = -0.98 + i * 0.245; b.within(frame(v3(x, 1.74, (hash01(i) - 0.5) * 0.05), (hash01(i + 4) - 0.5) * 0.6), () => jerky(t, 0.62 + hash01(i + 8) * 0.3, 0.095, 29870 + i * 5)); }
    // Glut zum Räuchern
    for (let i = 0; i < (hi ? 10 : 5); i++) t.pebble(pol((i / (hi ? 10 : 5)) * TAU, 0.42, 0.06), 0.12, 0.09, 0.11, 29930 + i);
    b.lathe(m.stone, [[0.4, 0.03], [0.2, 0.09], [0.001, 0.11]], 14, () => new THREE.Color(0xb3a698));
  });
}

function buildCamp(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  fireplace(t, FIRE, FIRE_R, 30000, 60);
  for (const [a, len, s] of [[-1.25, 1.5, 1], [0.35, 1.4, 2], [2.5, 1.3, 3]] as const) seat(t, pol(a, 1.72, 0).add(FIRE), a, len, 0.19, 30020 + s * 7, s === 1 ? [0xc78552, 0xf5e3c4, 0x8f5732] : undefined);
  firewood(t, v3(2.75, 0.01, 1.7), 0.7, 7, 5, 0.7, 30060);
  b.within(frame(v3(-2.6, 0, 1.4), 0.45), () => weaponRack(t, 0.95, 30100, 'sas'));
  // Bemalter Findling: die große Jagd
  const on = boulder(t, v3(-5.6, 0.62, 2.75), 1.45, 1.15, 0.85, 30207, { moss: 0.95, tint: 0xdcc096, ry: 0.55 });
  const mark = (motif: Parameters<typeof paint>[1], size: number, cx: number, cy: number, color: number) => paint(t, motif, size, (x, y) => on(v3((cx + x) / 1.45, (cy + y) / 1.15, 0.95), 0.014), () => v3(0.5, 0.1, 0.86), color);
  mark('stag', 1.0, 0.3, 0.12, OCHRE); mark('hunter', 0.62, -0.68, 0.14, EARTH); mark('hunter', 0.46, -0.62, -0.5, EARTH); mark('hand', 0.34, -0.12, 0.58, OCHRE);
  boulder(t, v3(-6.75, 0.32, 3.1), 0.62, 0.5, 0.55, 30210, { moss: 0.9, tint: 0xcbb692 });
  boulder(t, v3(-4.55, 0.2, 3.5), 0.42, 0.34, 0.38, 30211, { moss: 0.7, tint: 0xd6bf9c });
  // Schlitten mit Fellrollen und Geweihen
  const S = frame(v3(4.3, 0, 6.1), 0.55);
  sled(t, S);
  b.within(S, () => {
    for (const [i, [y, z]] of [[0.5, -0.38], [0.5, 0.06], [0.8, -0.16]].entries()) {
      const c = [0xc78552, 0xb7a590, 0xa05f38][i];
      b.within(frame(v3(0, y, z)), () => {
        t.log(v3(-0.42, 0, 0), v3(0.42, 0, 0), 0.19, 0.185, { mat: m.hide, tint: shade(c, i), seed: 30300 + i, seg: 14, rings: 4 });
        if (hi) for (let e = 0; e < 200; e++) { const s = 30320 + e * 3 + i * 1300, a = hash01(s) * TAU, n = v3(0, Math.cos(a), Math.sin(a)); t.blade(m.plant, n.clone().multiplyScalar(0.186).setX(lerp(-0.42, 0.42, hash01(s + 1))), v3((hash01(s + 2) - 0.5) * 0.7, -Math.sin(a) + 0.3 * n.y, Math.cos(a) + 0.3 * n.z).normalize(), 0.07, 0.013, n, shade(c, s, 0.22), 0.8, 1.15); }
        for (const x of [-0.24, 0.24]) t.coil(v3(x, 0, 0), v3(1, 0, 0), 0.2, 2, 0.014, i);
      });
    }
    b.within(frame(v3(0, 0.42, 0.62), 0, -0.5), () => antlers(t, 0.62));
  });
  b.within(frame(v3(6.2, 0, 5.3), -1.9), () => standingTarget(t, 0.62, 1.15, 30400, [[0.1, 0.12], [-0.35, 0.2], [0.3, -0.4]]));
  ropeCoil(t, v3(3.2, 0.01, 4.9), 0.24, 4, 30500);
  // Bannerpfahl mit Geweih
  t.log(FLAG.clone().setY(-0.05), FLAG.clone().setY(4.1), 0.12, 0.08, { mat: m.wood, tint: peeled(30600), seed: 30600, seg: 14, rings: 12, knots: 2, ground: true });
  b.within(frame(FLAG.clone().setY(4.05), 0, 0.1), () => antlers(t, 0.85));
  for (const y of [3.42, 4.0]) t.coil(FLAG.clone().setY(y), v3(0, 1, 0), 0.09, 6, 0.018, 30610 + y);
  for (let i = 0; i < (hi ? 9 : 4); i++) t.pebble(pol(i * (hi ? 0.7 : 1.57), 0.25, 0.06).add(FLAG), 0.16, 0.12, 0.13, 30620 + i);
}

/** Eine Fassung des Jagdgrunds; Banner, gespannte Haut und der raschelnde Busch sind eigene, bewegte Gruppen. */
export function jagdgrundModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far);
  const near = (x: number, z: number, p: V, r: number) => Math.exp(-Math.pow(Math.hypot(x - p.x, z - p.z) / r, 2));
  yard(t, R, rim, (x, z, c) => {
    const way = Math.exp(-Math.pow((x - 0.15 * Math.sin(z)) / 1.1, 2)) * smoothstep(z, 3.5, 5), run = z < -4.6 ? Math.exp(-Math.pow((x + 1.3) / 1.0, 2)) : 0;
    const worn = Math.min(1, way + run * 0.8 + near(x, z, FIRE, 2.7) * 1.2 + near(x, z, v3(-4.6, 0, 0.6), 1.8) + near(x, z, STAND, 1.2) * 0.8 + near(x, z, v3(5.6, 0, 2.6), 1.7) + near(x, z, PIT, 1.9));
    forestFloor(x, z, c, 0.85 * (1 - worn));
    c.lerp(new THREE.Color(0xb9aa98), 0.6 * Math.exp(-Math.pow((Math.hypot(x - FIRE.x, z - FIRE.z) - 0.65) / 0.4, 2)));
  });
  for (const f of [buildWood, buildPit, buildStand, buildTent, buildRacks, buildCamp]) f(t);
  TORCHES.forEach((p, i) => torch(t, p, 30700 + i * 5));
  const busy = [[FIRE, 2.2], [PIT, 2.2], [STAND, 1.9], [v3(-5.1, 0, -0.5), 2.6], [v3(6.6, 0, 0.7), 1.3], [v3(5.5, 0, 3.6), 1.2]] as const;
  dressYard(t, R, rim, 100, 80, (x, z) => busy.every(([p, r]) => Math.hypot(x - p.x, z - p.z) > r) && !(Math.abs(x) < 1.3 && z > 4));
  // Gras auch auf der Lichtung, nicht nur am Rand
  for (const k of [0.62, 0.8]) t.b.within(frame(v3(0, 0, 0), k * 9), () => dressYard(t, R, () => R * k, 0, 27, (x, z) => { const p = v3(x, 0, z).applyAxisAngle(v3(0, 1, 0), k * 9); return busy.every(([q, r]) => Math.hypot(p.x - q.x, p.z - q.z) > r) && !(Math.abs(p.x) < 1.4 && p.z > 3); }));
  const g = t.b.build([m.soil, m.ember]);
  const part = (name: string, at: V, build: (q: UrzeitBuilder) => void, ry = 0) => {
    const q = new UrzeitBuilder(m, !far, far), o = new THREE.Group();
    build(q);
    const inner = q.b.build();
    inner.name = name;
    o.position.copy(at); o.rotation.y = ry;
    g.add(o.add(inner));
  };
  part('banner', FLAG.clone().add(v3(0, 3.42, 0.17)), (q) => banner(q, 0.95, 1.35, { ground: 0x6f8f4a, motif: 'stag', ink: PAINT_WHITE, trim: OCHRE }, 30800));
  part('haut', v3(0, 1.4, 0.09).applyMatrix4(TAN), (q) => hide(q, 0.86, 0.88, [0xd98f58, 0xf6e2c0, 0x9a5b34], 30850, { hairs: 1700 }), -0.95);
  part('busch', RUSTLE, (q) => bush(q, v3(0, 0, 0), 0.95, 1.05, 30900, { fruit: [0x4a4a8c, 0x5d5aa6], fruits: 20 }));
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

/** Jagdgrund fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. */
export function buildJagdgrund(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'jagdgrund-1', (far) => jagdgrundModel(kit, far), 72);
  live(model);
  g.add(model);
  anims.push((t) => {
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    for (const f of model.parts('haut')) f.rotation.set(0.018 * Math.sin(t * 1.9), 0.03 * Math.sin(t * 1.3), 0);
    // Kurzes Rascheln, dann lange Ruhe
    const k = Math.pow(Math.max(0, Math.sin(t * 0.55)), 12);
    for (const f of model.parts('busch')) f.rotation.set(0.05 * k * Math.sin(t * 17), 0, 0.07 * k * Math.sin(t * 21));
    TORCHES.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  fireEffects(g, daylight, anims, FIRE, FIRE_R, 30000, { intensity: 10, range: 11 });
  torchGlow(g, kit, daylight, TORCHES);
  return g;
}
