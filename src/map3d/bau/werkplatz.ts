// Werkplatz (Epoche 1, s_workbench): kleiner Handwerksplatz unter einem Sonnendach aus Häuten.
// In der Mitte ein großer Amboss-Stein mit Feuerstein und Abschlägen, links ein Bogenbohrer, der ein Steinbeil durchbohrt,
// rechts ein kleines Feuer, an dem Speerspitzen gehärtet werden; hinten die Werkbank mit fertigen Stücken und ein aufgespanntes Fell.
// Alles in Metern (Fußabdruck 2,95 m), Vorderseite +Z. Bohrer und Bogen bewegen sich, Feuer und Rauch sind Effekte.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { hash01, type BauKit } from './kit';
import { club, pelt } from './krieger';
import { forkPost, hideRoof, planeRoof, pole, rafters, ropeCoil } from './lager';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { bark, basket, boulder, BONE, dressYard, fireEffects, fireplace, flatStone, FRESH, hide, OCHRE, peeled, ROPE, seat, spear, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';

const { lerp } = THREE.MathUtils;

const R = 2.93, rim = (a: number) => 2.72 + 0.08 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 341) - 0.5) * 0.35;
const X = 1.55, ROOF = planeRoof(v3(1.95, 1.0, -2.5), v3(-1.95, 1.0, -2.5), v3(1.95, 2.62, 0.12), v3(-1.95, 2.62, 0.12), 0.08, 4);
export const ANVIL = v3(0.1, 0, 0.95), DRILL = v3(-1.62, 0, 0.98), DRILL_RY = 0.5, FIRE = v3(1.62, 0, 1.2), FIRE_R = 0.27;
/** Bohrspindel: Fuß auf dem Werkstück, Länge, Höhe des Bogens. */
export const SPIN = { y: 0.56, h: 0.72, bow: 0.34, r: 0.02 };

function buildCanopy(t: UrzeitBuilder) {
  for (const s of [-1, 1]) {
    // vorn gekreuzte Stangen als Bock, hinten kurze Gabelpfosten
    for (const [i, dz] of [-1, 1].entries()) t.log(v3(s * X + i * s * 0.1, -0.05, -0.12 + dz * 0.42), v3(s * X + i * s * 0.1, 2.86, -0.12 - dz * 0.13), 0.075, 0.055, { mat: i ? t.m.wood : t.m.bark, tint: i ? peeled(20000 + s) : bark(20000 + s), seed: 20000 + s * 3 + i, seg: 11, rings: 8, knots: 2, ground: true });
    t.coil(v3(s * (X + 0.05), 2.38, -0.12), v3(0, 1, 0), 0.13, 5, 0.018, 20010 + s);
    forkPost(t, v3(s * X, 0, -2.12), 1.1, 0.08, v3(0, 0, 1), 20020 + s);
  }
  pole(t, v3(-1.98, 2.46, -0.02), v3(1.98, 2.46, -0.02), 0.065, 20030, { ties: [0.09, 0.91], bend: 0.02 });
  pole(t, v3(-1.9, 1.06, -2.12), v3(1.9, 1.06, -2.12), 0.06, 20031, { peel: false });
  rafters(t, ROOF, 4, 0.09, 20040);
  hideRoof(t, ROOF, 3.9, 3.08, 20060, [
    [0.26, 0.5, 0.86, 1.1, 0.14, [0xc78552, 0xf7e6c8, 0x8a5230]], [0.73, 0.47, 0.8, 1.05, -0.12, [0xb9a68e, 0xf3e8d2, 0x7d6852]],
  ], 2400);
  for (const k of [0.09, 0.9]) pole(t, ROOF(-0.02, k, 0.09), ROOF(1.02, k, 0.09), 0.034, 20080 + k * 10, { ties: [0.05, 0.35, 0.66, 0.95] });
  // Knochen und Muscheln als Windspiel an der vorderen Stange
  if (t.hi) for (let i = 0; i < 9; i++) {
    const x = lerp(-1.2, 1.2, i / 8), L = 0.14 + hash01(i + 3) * 0.16, c = i % 3 === 1 ? shade(OCHRE, i, 0.1) : shade(BONE, i, 0.08);
    t.tube(t.m.rope, [v3(x, 2.4, 0.03), v3(x, 2.4 - L, 0.04)], 0.007, v3(1, 0, 0), shade(ROPE, i), { sides: 3 });
    t.b.blob(t.m.stone, v3(x, 2.36 - L, 0.04), 0.02, i % 2 ? 0.075 : 0.034, 0.02, c, i, 0.8, 0.06, 8, 6);
  }
}

/** Pfeilspitze aus Feuerstein, liegt flach, Spitze nach -Z. */
function point(t: UrzeitBuilder, p: V, ry: number, L: number, seed: number) {
  const { b, m, hi } = t, c = [0x9a8f86, 0xc9b48e, 0xa86a4a, 0xe6dac2][seed % 4];
  if (hi) b.within(frame(p, ry), () => {
    const o: Array<[number, number]> = [[0, -0.6], [0.2, -0.1], [0.3, 0.3], [0.1, 0.26], [0.09, 0.45], [-0.09, 0.45], [-0.1, 0.26], [-0.3, 0.3], [-0.2, -0.1]];
    o.forEach(([x, z], i) => { const [x1, z1] = o[(i + 1) % o.length], n = v3(x + x1, 1.1, z + z1).normalize(), k = shade(c, seed + i, 0.22); for (const q of [v3(0, 0.12 * L, 0.05 * L), v3(x1 * L, 0, z1 * L), v3(x * L, 0, z * L)]) b.vertex(m.stone, q, n, q.x * 3, q.z * 3, k); });
  });
}

/** Werkbank unter dem Dach: gespaltener Stamm auf zwei Findlingen, darauf fertige Stücke. */
export function buildBench(t: UrzeitBuilder) {
  const { b, m, hi } = t, y = 0.62, W = 1.18;
  b.within(frame(v3(-0.1, 0, -1.28), -0.03), () => {
    for (const s of [-1, 1]) boulder(t, v3(s * 0.78, 0.2, 0), 0.27, 0.32, 0.27, 20100 + s, { ry: s });
    b.grid(m.bark, range(-Math.PI / 2, Math.PI / 2, hi ? 12 : 4), [-W, W], (a, x) => ({ p: v3(x, y - Math.cos(a) * 0.16, Math.sin(a) * 0.3), uv: [a, x], c: shade(0xc79c74, 3) }));
    b.grid(m.wood, range(-0.3, 0.3, hi ? 4 : 1), range(-W, W, hi ? 10 : 1), (z, x) => ({ p: v3(x, y + (hi ? 0.008 * Math.sin(x * 5 + z * 9) : 0), z), uv: [z * 1.2, x], c: shade(0xf4bd80, Math.round(z * 20), 0.05) }));
    for (const s of [-1, 1]) b.grid(m.end, range(-Math.PI / 2, Math.PI / 2, hi ? 12 : 4), [0.001, 1], (a, k) => ({ p: v3(s * W, y - Math.cos(a) * 0.16 * k, Math.sin(a) * 0.3 * k), uv: [0.5 + Math.sin(a) * k * 0.48, 0.5 - Math.cos(a) * k * 0.48], c: shade(FRESH, s) }), { flip: s > 0 });
    club(t, v3(-0.98, y + 0.05, 0.16), v3(-0.5, y + 0.06, -0.08), 1, 20120);
    club(t, v3(-0.62, y + 0.05, 0.2), v3(-0.14, y + 0.07, -0.02), 2, 20125);
    for (let i = 0; i < 10; i++) point(t, v3(0.12 + (i % 5) * 0.13, y + 0.012, i < 5 ? -0.12 : 0.08), (hash01(i) - 0.5) * 0.5, 0.13, i);
    b.within(frame(v3(0.95, y, -0.05)), () => basket(t, 0.15, 0.18, 20130, true));
  });
  // Bündel frischer Schäfte lehnt am hinteren Pfosten
  for (let i = 0; i < (hi ? 9 : 3); i++) { const a = i * 2.4, q = Math.sqrt(i / 9) * 0.12; t.log(pol(a, q * 1.5, -0.02).add(v3(1.42, 0, -1.0)), pol(a, q * 1.2, 1.5 + hash01(i) * 0.2).add(v3(1.42, 0, -1.42)), hi ? 0.024 : 0.055, hi ? 0.02 : 0.045, { mat: m.wood, tint: shade(FRESH, i, 0.1), seed: 20140 + i, seg: 7, rings: 3 }); }
  t.coil(v3(1.42, 0.72, -1.2), v3(0, 1.5, -0.42), 0.15, 4, 0.016, 20150);
}

/** Schlagplatz: Amboss-Stein, Knolle in Arbeit, Klopfstein, Knochenwerkzeug, viele Abschläge. */
function buildKnapping(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  pelt(t, ANVIL.clone().add(v3(0, 0.035, 0.1)), 0.35, 0.82, 0.98, [0xb7a590, 0xefe3cc, 0x84705e], 20200, 2200);
  b.within(frame(ANVIL, -0.15), () => {
    flatStone(t, 0.54, 0.36, 0.4, shade(0xe2caa2, 4), 20210);
    if (hi) for (let i = 0; i < 9; i++) t.tube(m.stone, [v3(-0.2 + hash01(i) * 0.4, 0.368, -0.12 + hash01(i + 20) * 0.24), v3(-0.2 + hash01(i + 5) * 0.4, 0.368, -0.12 + hash01(i + 25) * 0.24)], 0.004, v3(0, 1, 0), new THREE.Color(0xfaf0da), { sides: 3 });
    // Knolle: weiße Kreiderinde, dunkler, glänzender Kern mit Muschelbrüchen
    b.within(frame(v3(0.03, 0.47, 0), 0.5, 0.15), () => {
      b.blob(m.stone, v3(0, 0, 0), 0.15, 0.13, 0.12, shade(0x7f746c, 1), 20220, 0.82, hi ? 0.13 : 0, 11, 7);
      b.blob(m.stone, v3(-0.035, -0.02, -0.02), 0.145, 0.122, 0.12, shade(0xf5ecd8, 1), 20221, 0.9, hi ? 0.05 : 0, 12, 8);
    });
    b.within(frame(v3(0.32, 0.41, 0.1), 0.9), () => b.blob(m.stone, v3(0, 0, 0), 0.085, 0.06, 0.06, shade(0xc3a184, 5), 20230, 0.95, hi ? 0.02 : 0, 12, 8));
    if (hi) t.tube(m.stone, range(0, 1, 8).map((k) => v3(-0.4 + k * 0.26, 0.385 + 0.03 * Math.sin(k * 3), 0.16 - k * 0.07)), (k) => 0.024 - k * 0.013, v3(0, 1, 0), (k) => new THREE.Color(k < 0.15 ? 0xb99468 : BONE), { sides: 8, vScale: 2 });
  });
  if (hi) for (let i = 0; i < 130; i++) {
    const a = hash01(i * 2) * TAU, r = 0.42 + Math.pow(hash01(i * 2 + 1), 1.6) * 0.75, s = 0.012 + hash01(i + 9) * 0.03;
    b.within(frame(pol(a, r, 0.06 + 0.03 * Math.exp(-r)).add(v3(ANVIL.x, 0, ANVIL.z + 0.05)), i, (hash01(i + 4) - 0.5) * 0.5), () => b.blob(m.stone, v3(0, 0, 0), s * 1.5, s * 0.3, s, shade(i % 3 ? 0x8c8074 : 0xf0e6d0, i, 0.22), i, 0.75, 0.22, 5, 3));
  }
  seat(t, v3(0.02, 0, 0.02), 0.05, 0.86, 0.17, 20240, [0xc78552, 0xf5e3c4, 0x8f5732]);
  for (let i = 0; i < 5; i++) b.within(frame(v3(-0.72 + (i % 3) * 0.17, 0.1 + Math.floor(i / 3) * 0.12, 0.42 + (i % 2) * 0.13), i), () => { b.blob(m.stone, v3(0, 0, 0), 0.11, 0.08, 0.09, shade(i % 2 ? 0x82766c : 0xf0e6d0, i, 0.12), 20250 + i, 0.85, hi ? 0.1 : 0, 9, 6); });
}

/** Gestell des Bogenbohrers mit dem Werkstück; Spindel und Bogen sind eigene, bewegte Teile. */
export function buildDrillStand(t: UrzeitBuilder) {
  const { b, m, hi } = t, top = SPIN.y + SPIN.h + 0.04;
  b.within(frame(DRILL, DRILL_RY), () => {
    for (const s of [-1, 1]) forkPost(t, v3(s * 0.76, 0, 0), top, 0.052, v3(0, 0, 1), 20300 + s, s > 0);
    pole(t, v3(-0.92, top + 0.02, 0), v3(0.92, top + 0.02, 0), 0.05, 20310, { ties: [0.12, 0.88], bend: 0 });
    // Gewichtsstein drückt die Querstange nieder
    b.within(frame(v3(0.44, top - 0.24, 0)), () => { b.blob(m.stone, v3(0, 0, 0), 0.12, 0.13, 0.11, shade(0xcdb898, 2), 20320, 0.92, hi ? 0.03 : 0, 14, 9); if (hi) for (const a of [0, Math.PI / 2]) t.tube(m.rope, range(0, TAU, 18).slice(0, 18).map((q) => v3(Math.sin(q) * 0.128 * Math.cos(a), Math.cos(q) * 0.138, Math.sin(q) * 0.118 * Math.sin(a + 0.001))), 0.009, v3(Math.sin(a), 0, -Math.cos(a)), shade(ROPE, a), { closed: true }); });
    if (hi) t.tube(m.rope, [v3(0.44, top - 0.12, 0), v3(0.44, top + 0.02, 0.0)], 0.014, v3(1, 0, 0), shade(ROPE, 4));
    // Hackklotz mit eingespanntem Beilkopf
    t.log(v3(0, -0.02, 0), v3(0, SPIN.y - 0.1, 0), 0.25, 0.235, { tint: bark(20330), seed: 20330, seg: 18, rings: 5, bend: 0 });
    b.within(frame(v3(0, SPIN.y - 0.045, 0), 0.35), () => b.blob(m.stone, v3(0.02, 0, 0), 0.2, 0.05, 0.085, shade(0x8fa3a4, 3), 20340, 0.85, hi ? 0.03 : 0, 16, 8));
    if (hi) {
      for (const s of [-1, 1]) t.log(v3(s * 0.13 - 0.02, SPIN.y - 0.075, -0.17), v3(s * 0.13 + 0.04, SPIN.y - 0.07, 0.17), 0.022, 0.02, { mat: m.wood, tint: peeled(20350 + s), seed: 20350 + s, seg: 7 });
      for (let i = 0; i < 60; i++) { const a = hash01(i) * TAU, r = 0.03 + hash01(i + 70) * 0.18; b.blob(m.stone, pol(a, r, SPIN.y - 0.096), 0.007, 0.004, 0.007, shade(0xd9d4c6, i, 0.1), i, 1, 0.1, 5, 3); }
    }
  });
}
export function buildSpindle(t: UrzeitBuilder) {
  const { b, m } = t;
  t.log(v3(0, 0, 0), v3(0, SPIN.h, 0), 0.02, 0.02, { mat: m.wood, tint: peeled(20360), seed: 20360, seg: 9, bend: 0 });
  b.within(frame(v3(0, 0.15, 0)), () => b.lathe(m.stone, [[0.001, -0.04], [0.09, -0.035], [0.115, 0], [0.09, 0.035], [0.001, 0.04]], 20, (a) => shade(Math.floor(a / 0.7) % 2 ? 0xe9dcc2 : OCHRE, 1, 0.04)));
  t.coil(v3(0, SPIN.bow, 0), v3(0, 1, 0), 0.02, 3, 0.009, 20370);
}
/** Bogen des Bohrers, liegt waagrecht, Sehne läuft durch den Ursprung entlang X. */
export function buildDrillBow(t: UrzeitBuilder) {
  const { m, hi } = t, L = 0.44;
  t.tube(m.wood, range(-1, 1, hi ? 14 : 4).map((k) => v3(k * L, 0, 0.022 + 0.2 * (1 - k * k))), (k) => 0.012 + 0.008 * Math.sin(k * Math.PI), v3(0, 1, 0), peeled(20380), { sides: hi ? 8 : 4, vScale: 1 });
  t.tube(m.rope, [v3(-L, 0, 0.022), v3(L, 0, 0.022)], 0.007, v3(0, 1, 0), shade(0xfbe6c0, 2), { sides: 4 });
  for (const s of [-1, 1]) t.coil(v3(s * L * 0.97, 0, 0.03), v3(1, 0, s * -0.7), 0.014, 5, 0.006, 20390 + s);
}

/** Feuer zum Härten: drei Speere liegen auf einer Astgabel, die Spitzen über der Glut. */
export function buildHardening(t: UrzeitBuilder) {
  const { b, m, hi } = t, out = v3(0.62, 0, 0.42).normalize(), side = v3(-out.z, 0, out.x), rest = FIRE.clone().addScaledVector(out, 0.5);
  fireplace(t, FIRE, FIRE_R, 20400, 60);
  for (const s of [-1, 1]) t.log(rest.clone().addScaledVector(side, s * 0.3).setY(-0.04), rest.clone().addScaledVector(side, -s * 0.06 + s * 0.3).setY(0.52), 0.026, 0.02, { tint: bark(20410 + s), seed: 20410 + s, seg: 8 });
  pole(t, rest.clone().addScaledVector(side, -0.38).setY(0.44), rest.clone().addScaledVector(side, 0.38).setY(0.44), 0.02, 20415, { ties: [0.18, 0.82] });
  // Schäfte zeigen zum Feuer; das hintere Ende bleibt auf dem Platz
  for (let i = -1; i <= 1; i++) t.log(FIRE.clone().addScaledVector(out, 0.88).addScaledVector(side, i * 0.2).setY(0.4), FIRE.clone().addScaledVector(out, -0.12).addScaledVector(side, i * 0.09).setY(0.58), 0.019, 0.016, { mat: m.wood, tint: peeled(20420 + i), seed: 20420 + i, seg: 8, rings: 8, point: 0.12, bend: 0, paint: (y) => (y > 0.7 ? new THREE.Color(0x5a4334) : null) });
  // Gefäß aus Birkenrinde mit Pech, Rührstab
  b.within(frame(v3(1.02, 0.012, 1.72), 0.4), () => {
    b.lathe(m.bark, [[0.12, 0], [0.13, 0.17], [0.118, 0.17], [0.11, 0.11], [0.001, 0.11]], hi ? 20 : 6, (_a, k) => new THREE.Color(k > 2 ? 0x3e2c22 : 0xf3e6d0));
    t.coil(v3(0, 0.13, 0), v3(0, 1, 0), 0.128, 2, 0.009, 20430);
    t.log(v3(0.02, 0.05, 0), v3(0.13, 0.36, 0.05), 0.011, 0.009, { mat: m.wood, tint: peeled(20431), seed: 20431, seg: 6 });
  });
}

/** Aufgespanntes Fell zum Gerben an der rechten Seite. */
function buildStretcher(t: UrzeitBuilder) {
  const { m, hi } = t, W = 0.62, H = 1.62;
  t.b.within(frame(v3(2.12, 0, -0.35), -0.95, -0.12), () => {
    for (const s of [-1, 1]) t.log(v3(s * W, -0.04, 0), v3(s * W * 0.97, H + 0.16, 0), 0.042, 0.034, { mat: m.wood, tint: peeled(20500 + s), seed: 20500 + s, seg: 9, rings: 5 });
    for (const y of [0.24, H]) pole(t, v3(-W - 0.13, y, 0.05), v3(W + 0.13, y, 0.05), 0.034, 20510 + y, { ties: [0.09, 0.91] });
    t.b.within(frame(v3(0, 0.95, 0.03)), () => hide(t, 0.5, 0.58, [0xd99a62, 0xfaebd0, 0x9a5c36], 20520, { hairs: 2200 }));
    if (hi) for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + 0.26, p = v3(Math.sin(a) * 0.36, 0.95 + Math.cos(a) * 0.42, 0.055), k = Math.min((W - 0.02) / Math.abs(Math.sin(a) + 1e-6), (Math.cos(a) > 0 ? H - 0.95 : 0.71) / Math.abs(Math.cos(a) + 1e-6));
      t.tube(m.rope, [p, v3(Math.sin(a) * k, 0.95 + Math.cos(a) * k, 0.04)], 0.008, v3(0, 0, 1), shade(ROPE, i), { sides: 4 });
    }
    t.log(v3(0, 1.45, -0.03), v3(0.1, 0.03, -0.62), 0.032, 0.03, { tint: bark(20530), seed: 20530, seg: 8 });
  });
}

function buildExtras(t: UrzeitBuilder) {
  // Fertige Speere lehnen links am Dach, Seil und Bast
  for (let i = 0; i < 4; i++) spear(t, v3(-2.12 + i * 0.03, 0.0, 0.18 - i * 0.2), v3(-1.72, 2.05 + hash01(i) * 0.16, -0.12 - i * 0.12), 20600 + i * 7);
  ropeCoil(t, v3(-2.05, 0.01, -0.85), 0.2, 4, 20640);
  ropeCoil(t, v3(0.86, 0.01, 2.22), 0.15, 3, 20645);
  t.b.within(frame(v3(-2.0, 0, -1.42)), () => basket(t, 0.24, 0.32, 20650, true));
}

/** Eine Fassung des Werkplatzes; Spindel (`bohrer`) und Bogen (`bogen`) sind eigene Gruppen. */
export function werkplatzModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far);
  yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xe9d6b0), 0.5 * Math.exp(-Math.pow(Math.hypot(x - ANVIL.x, z - ANVIL.z) / 0.8, 2))).lerp(new THREE.Color(0xa89a8a), 0.7 * Math.exp(-Math.pow(Math.hypot(x - FIRE.x, z - FIRE.z) / 0.5, 2))); });
  for (const f of [buildCanopy, buildBench, buildKnapping, buildDrillStand, buildHardening, buildStretcher, buildExtras]) f(t);
  dressYard(t, R, rim, 80, 56, (x, z) => Math.hypot(x - FIRE.x, z - FIRE.z) > 1.0 && ((Math.hypot(x, z) > 2.35 && !(Math.abs(x) < 0.9 && z > 0)) || (Math.hypot(x, z) < 2.3 && z > 1.7)));
  const g = t.b.build([m.soil, m.ember]), turn = frame(DRILL, DRILL_RY);
  const part = (name: string, y: number, build: (q: UrzeitBuilder) => void) => {
    const hinge = new THREE.Group(), q = new UrzeitBuilder(m, !far, far);
    build(q);
    const o = q.b.build();
    o.name = name;
    hinge.applyMatrix4(turn.clone().multiply(frame(v3(0, y, 0))));
    hinge.add(o);
    g.add(hinge);
  };
  part('bohrer', SPIN.y, buildSpindle);
  part('bogen', SPIN.y + SPIN.bow, buildDrillBow);
  return g;
}

/** Werkplatz fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle; der Bohrer arbeitet, das Feuer brennt. */
export function buildWerkplatz(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'werkplatz-1', (far) => werkplatzModel(kit, far), 50);
  live(model);
  g.add(model);
  anims.push((t) => {
    // Bogen hin und her, die umschlungene Spindel dreht sich passend dazu; dazwischen kurze Pausen
    const work = THREE.MathUtils.smoothstep(Math.sin(t * 0.5) + 0.75, 0, 0.4), x = 0.22 * Math.sin(t * 4.2) * work;
    for (const o of model.parts('bogen')) o.position.x = x;
    for (const o of model.parts('bohrer')) o.rotation.y = x / SPIN.r;
  });
  fireEffects(g, daylight, anims, FIRE, FIRE_R, 20400, { intensity: 6, range: 7 });
  return g;
}
