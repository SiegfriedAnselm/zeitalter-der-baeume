// Köhlerei (Epoche 2, s_charcoal): ein großer Erdmeiler schwelt unter Grassoden, gehalten von einem Kranz aus Stangen und Gabelhölzern; aus der
// Haube und den Luftlöchern steigt Rauch. Vorn rechts entsteht der nächste Meiler: aufrecht gestellte Scheite um einen Pfahl, hinten schon mit
// Reisig und Soden gedeckt. Dahinter die Kegelhütte des Köhlers, vorn ein Haufen fertiger Holzkohle, Körbe, Rechen und Teertöpfe.
// Alles in Metern (Fußabdruck 4,5 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { addSoftSmoke } from './effekte';
import { ladder } from './fels';
import { jung, lashing, log, OCHRE as RED, POLE, pot, SPLIT, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, pelt, torch } from './krieger';
import { barkRoof, sled } from './lager';
import { FIR, twig } from './natur';
import { coalFill, coalHeap, coalPiece, kilnHouse, kilnModel, rake, type Fire } from './ofen';
import { frame, pol, range, shade, soft, TAU, tuft, v3 } from './teile';
import { bark, basket, dressYard, firewood, peeled, seat, yard, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 4.4;
const rim = (a: number) => 4.1 + 0.14 * Math.sin(a * 5 + 2) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 811) - 0.5) * 0.4;
const Y = v3(0, 1, 0);
/** Großer Meiler, neuer Meiler, Hütte, Kohlehaufen. */
const M = { at: v3(-1.45, 0, -1.2), R: 2.2, H: 2.5 }, N = { at: v3(2.55, 0, 1.3), R: 1.3 }, HUT = { at: v3(2.4, 0, -2.05), ry: -0.7, R: 1.2, H: 2.75 }, HEAP = v3(-1.75, 0, 2.55);
const SIGN = v3(-3.6, 0, 1.45), TORCHES = [v3(0.2, 0, 3.95), v3(1.05, 0, -0.15)];
/** Zündloch vorn am Fuß des Meilers. */
const MOUTH = { a: 0.42, w: 0.26, h: 0.42 };

/** Oberfläche des Meilers: `k` 0 = Fuß … 1 = Haube. */
const hill = (r: number, h: number, a: number, k: number, lift = 0) => {
  const f = (k * Math.PI) / 2, n = v3(Math.sin(a) * Math.cos(f) * 0.9, Math.sin(f), Math.cos(a) * Math.cos(f) * 0.9).normalize();
  return pol(a, r * Math.pow(Math.max(0, Math.cos(f)), 0.9), h * Math.pow(Math.sin(f), 0.96)).addScaledVector(n, lift + (soft(Math.sin(a) * 2.4 + 20 + r, Math.cos(a) * 2.4 + k * 5 + 20, 812) - 0.5) * 0.12 * r / 2);
};
/** Neigung der Oberfläche gegen die Senkrechte. */
const tilt = (r: number, h: number, a: number, k: number) => { const p = hill(r, h, a, k), q = hill(r, h, a, Math.min(1, k + 0.04)); return Math.atan2(Math.hypot(p.x, p.z) - Math.hypot(q.x, q.z), q.y - p.y); };

const EARTHY = new THREE.Color(0xb48e62), CHAR = new THREE.Color(0x86705c), MOSS = new THREE.Color(0xa2b25a);
/** Lage aus Grassoden: `a0`…`a1` rundum, `k` = Höhe auf dem Hügel. */
function sods(t: UrzeitBuilder, r: number, h: number, a0: number, a1: number, k: number, seed: number, green: number, free: (a: number, k: number) => boolean = () => true) {
  const { b, m, hi } = t, ring = hill(r, h, 0, k), n = Math.max(2, Math.round(((a1 - a0) * Math.hypot(ring.x, ring.z)) / (hi ? 0.36 : 0.95)));
  for (let i = 0; i < n; i++) {
    const s = seed + i * 3, a = lerp(a0, a1, (i + 0.5 + (hash01(s) - 0.5) * 0.7 + ((seed / 100) % 2 ? 0.25 : 0)) / n), q = k + (hash01(s + 6) - 0.5) * 0.035;
    if (!free(a, k)) continue;
    const c = EARTHY.clone().lerp(CHAR, hash01(s + 1) * 0.7).lerp(MOSS, hash01(s + 2) < green ? 0.75 : 0.12);
    b.within(frame(hill(r, h, a, q, 0.02 + hash01(s + 7) * 0.035), a, -tilt(r, h, a, q) + 0.1, (hash01(s + 1) - 0.5) * 0.42), () => {
      b.blob(m.parts.mound, v3(0, 0, 0), hi ? 0.2 + hash01(s + 8) * 0.07 : 0.55, hi ? 0.17 + hash01(s + 9) * 0.05 : 0.24, 0.08, c, s, 0.68, hi ? 0.12 : 0, 10, 6);
      if (hi && hash01(s + 2) < green * 0.75) b.within(frame(v3(0, 0.02, 0.05), 0, 0.9), () => tuft(b, m.parts, (hash01(s) - 0.5) * 0.15, 0, 0.1 + hash01(s + 4) * 0.08, s, hash01(s + 5) > 0.93 ? 0xfaf4e4 : undefined));
    });
  }
}

function buildMeiler(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, near = (a: number, w = 0.2) => Math.abs(Math.atan2(Math.sin(a - MOUTH.a), Math.cos(a - MOUTH.a))) < w;
  b.within(frame(M.at), () => {
    const point = (a: number, k: number) => hill(M.R, M.H, a, k), hole = (a: number, k: number) => near(a, 0.16) && point(a, k).y < MOUTH.h * 0.95;
    b.grid(m.parts.mound, range(MOUTH.a - Math.PI, MOUTH.a + Math.PI, hi ? 80 : 20), hi ? [...range(0, 0.3, 9), ...range(0.34, 0.93, 13)] : range(0, 0.93, 5), (a, k) => {
      const p = point(a, k), n = soft(p.x * 2.2 + 30, p.z * 2.2 + p.y * 2 + 30, 813);
      return { p, uv: [a * 1.6, k * 2.4], c: EARTHY.clone().lerp(CHAR, 0.35 + 0.6 * smoothstep(k, 0.35, 0.95) * (0.5 + n)).lerp(MOSS, 0.4 * smoothstep(n, 0.55, 0.8) * (1 - k)), s: 0.8 + 0.2 * smoothstep(p.y, 0, 0.4) };
    }, { closed: true, skip: hole });
    // Soden decken ihn bis zur Schulter, oben liegt festgeklopfte, rußige Erde
    for (const [j, k] of [0.05, 0.135, 0.22, 0.305, 0.39, 0.475, 0.56].entries()) sods(t, M.R, M.H, MOUTH.a, MOUTH.a + TAU, k, 81000 + j * 300, 0.7 - j * 0.07, (a) => k > 0.2 || !near(a, 0.27));
    // Haube: Loch mit Steinen, daneben der Deckel aus Holz
    b.lathe(m.stone, [[0.24, M.H * 0.985], [0.2, M.H * 0.93], [0.001, M.H * 0.92]], 14, () => new THREE.Color(0x2a2321));
    for (let i = 0; i < 9; i++) b.within(frame(pol((i / 9) * TAU, 0.3, M.H * 1.005), (i / 9) * TAU), () => t.pebble(v3(0, 0, 0), 0.12, 0.085, 0.1, 82500 + i));
    // Luftlöcher mit rußigem Rand
    if (hi) for (const [i, [a, k]] of VENTS.entries()) b.within(frame(hill(M.R, M.H, a, k, 0.075), a, -tilt(M.R, M.H, a, k)), () => { b.blob(m.stone, v3(0, 0, 0.02), 0.075, 0.075, 0.035, new THREE.Color(0x261f1e), i, 1, 0, 12, 6); t.tube(m.parts.mound, range(0, TAU, 14).slice(0, 14).map((q) => v3(Math.cos(q) * 0.105, Math.sin(q) * 0.105, 0.02)), 0.045, v3(0, 0, 1), CHAR.clone().multiplyScalar(0.62), { sides: 7, closed: true }); });
    // Kranz: Gabelhölzer halten waagerechte Stangen, damit die Soden nicht rutschen
    const F = 11, foot = (i: number) => { const a = MOUTH.a + ((i + 0.5) / F) * TAU, e = hill(M.R, M.H, a, 0.33, 0.13); return { a, e, p: pol(a, M.R + 0.3, -0.04) }; };
    for (let i = 0; i < F; i++) {
      const { a, e, p } = foot(i), d = e.clone().sub(p).normalize(), side = v3(Math.cos(a), 0, -Math.sin(a));
      t.log(p, e, 0.055, 0.046, { tint: bark(82600 + i), seed: 82600 + i, seg: 8, rings: 4, knots: 1 });
      for (const s of [-1, 1]) t.log(e.clone().addScaledVector(d, -0.05), e.clone().addScaledVector(d, 0.17).addScaledVector(side, s * 0.1), 0.036, 0.025, { tint: bark(82620 + i), seed: 82620 + i + s, seg: 7, rings: 1 });
      if (i < F - 1) { const q = foot(i + 1).e; t.log(e.clone().addScaledVector(side, -0.16).add(v3(0, 0.03, 0)), q.addScaledVector(side, 0.12).add(v3(0, 0.03 + (i % 2) * 0.06, 0)), 0.05, 0.044, { mat: i % 3 ? m.bark : m.wood, tint: i % 3 ? bark(82640 + i) : peeled(82640 + i), seed: 82640 + i, seg: 8, rings: 5, bend: 0.03 }); lashing(x, e.clone().add(v3(0, 0.02, 0)), side, 0.068, 82660 + i, 3); }
    }
    // Steine am Fuß, größere um das Zündloch
    const S = hi ? 40 : 14;
    for (let i = 0; i < S; i++) { const a = MOUTH.a + 0.2 + ((i + hash01(i) * 0.4) / S) * (TAU - 0.4), s = (0.1 + hash01(i + 83) * 0.06) * (hi ? 1 : 1.6); b.within(frame(pol(a, M.R + 0.04, s * 0.4), a), () => t.pebble(v3(0, 0, 0), s * 1.25, s * 0.85, s, 82700 + i)); }
    b.within(frame(pol(MOUTH.a, M.R - 0.1, 0), MOUTH.a), () => {
      for (const [px, y, s] of [[-0.36, 0.13, 0.17], [0.36, 0.13, 0.17], [-0.33, 0.36, 0.14], [0.33, 0.36, 0.14]] as const) t.pebble(v3(px, y, 0.08), s, s * 0.85, 0.2, 82760 + px * 9 + y * 20);
      b.within(frame(v3(0, 0.51, 0.08), 0, 0, 0.05), () => b.blob(m.stone, v3(0, 0, 0), 0.5, 0.085, 0.22, shade(0xc8b494, 3), 82770, 0.6, hi ? 0.05 : 0, 16, 7));
      for (const s of [-1, 1]) b.quad(m.stone, v3(s * 0.27, 0, s > 0 ? 0.1 : -0.55), v3(s * 0.27, 0, s > 0 ? -0.55 : 0.1), v3(s * 0.27, 0.46, s > 0 ? -0.55 : 0.1), v3(s * 0.27, 0.46, s > 0 ? 0.1 : -0.55), new THREE.Color(0x4a3830));
    });
    // Leiter zur Haube
    const la = 1.35, top = hill(M.R, M.H, la, 0.72, 0.1), side = v3(Math.cos(la), 0, -Math.sin(la));
    ladder(t, x, pol(la, M.R + 0.35, 0), top.addScaledVector(v3(0, 1, 0), 0.12), side, 82800, 0.19);
  });
}
const VENTS: Array<[number, number]> = [[-0.35, 0.5], [0.45, 0.64], [1.05, 0.47], [-1.15, 0.6], [2.2, 0.52], [3.2, 0.62], [-2.1, 0.5]];

function buildNew(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  b.within(frame(N.at), () => {
    log(x, v3(0, -0.05, 0), v3(0.02, 2.35, 0), 0.06, 0.05, POLE, 83000, 0.008);
    b.lathe(m.stone, [[N.R * 0.86, 0], [N.R * 0.62, 0.85], [N.R * 0.4, 1.0], [0.1, 1.75]], 18, () => new THREE.Color(0x5e4632));
    // zwei Stockwerke aufrecht gestellter Scheite
    for (const [y0, len, r0, r1, rows] of [[0, 0.98, N.R, N.R * 0.7, 2], [0.93, 0.85, N.R * 0.66, 0.24, 2]] as const) for (let j = 0; j < rows; j++) {
      const rr = r0 - j * 0.19, n = Math.round((TAU * rr) / (hi ? 0.165 : 0.36));
      for (let i = 0; i < n; i++) {
        const s = 83100 + y0 * 500 + j * 100 + i, a = ((i + (hash01(s) - 0.5) * 0.3 + j * 0.5) / n) * TAU, r = (0.078 + hash01(s + 1) * 0.018) * (hi ? 1 : 2), cut = hash01(s + 2) > 0.45, l = len * (0.95 + hash01(s + 3) * 0.12);
        t.log(pol(a, rr - r * 0.4, y0), pol(a + (hash01(s + 4) - 0.5) * 0.1, r1 - j * 0.17 + r * 0.3, y0 + l), r, r * 0.86, { mat: cut ? m.wood : m.bark, tint: cut ? peeled(s) : bark(s), seed: s, seg: 7, rings: 2, bend: 0.006 });
      }
    }
    // hinten schon gedeckt: Reisig, darüber Soden
    const A0 = 1.75, A1 = 4.7, h = 1.72;
    b.grid(m.parts.mound, range(A0, A1, hi ? 30 : 8), range(0, 0.62, hi ? 10 : 3), (a, k) => { const e = smoothstep(Math.min(a - A0, A1 - a), 0, 0.25); return { p: hill(N.R + 0.06, h, a, k * (0.8 + 0.2 * e), 0.1 * e - 0.06), uv: [a, k * 1.6], c: EARTHY.clone().lerp(CHAR, 0.2) }; });
    for (const [j, k] of [0.06, 0.2, 0.34, 0.48].entries()) sods(t, N.R + 0.08, h, A0 + 0.22 + j * 0.14, A1 - 0.22 - j * 0.14, k, 83600 + j * 100, 0.8);
    if (hi) for (let i = 0; i < 46; i++) { const e = i % 2, a = (e ? A1 : A0) + (hash01(i) - 0.5) * 0.3, k = 0.04 + hash01(i + 5) * 0.62; twig(t, hill(N.R + 0.06, h, a, k, 0.02), v3(Math.cos(a) * (e ? 1 : -1), 0.35, -Math.sin(a) * (e ? 1 : -1)).normalize(), 0.3 + hash01(i + 9) * 0.16, 83800 + i, FIR); }
    // herausgestochene Soden warten daneben
    for (let i = 0; i < 6; i++) b.within(frame(v3(-1.5 + (i % 2) * 0.05, 0.07 + i * 0.1, 0.75), 0.3 + (hash01(i) - 0.5) * 0.4), () => b.blob(m.parts.mound, v3(0, 0, 0), 0.24, 0.06, 0.18, EARTHY.clone().lerp(MOSS, i % 2 ? 0.7 : 0.2), 83900 + i, 0.5, hi ? 0.05 : 0, 9, 5));
  });
}

/** Kegelhütte aus Stangen, unten mit Soden, oben mit Rindenplatten gedeckt; Eingang nach +Z. */
function buildHut(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, { R: r, H: h } = HUT, door = 0.42, off = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  const cone = (a: number, k: number, lift = 0) => pol(a, lerp(r, 0.05, k) + lift, k * h);
  b.within(frame(HUT.at, HUT.ry), () => {
    const n = hi ? 34 : 14;
    if (hi) b.lathe(m.stone, [[r * 0.98, 0.0], [r * 0.8, 0.035], [0.001, 0.045]], 24, () => new THREE.Color(0x8a6a4a));
    b.grid(m.hide, range(door, TAU - door, hi ? 24 : 9), [0, 0.5, 0.95], (a, k) => ({ p: cone(a, k, -0.06), uv: [a, k * 2], c: new THREE.Color(0x4a3527) }), { flip: true });
    b.grid(m.hide, range(-door, door, 2), [0.5, 0.95], (a, k) => ({ p: cone(a, k, -0.04), uv: [a, k * 2], c: new THREE.Color(0x4a3527) }));
    for (let i = 0; i < n; i++) {
      const s = 84000 + i, a = ((i + 0.5) / n) * TAU, q = a + (hash01(s) - 0.5) * 0.12, lintel = off(a) < door, e = 0.05 + hash01(s + 1) * 0.12;
      t.log(cone(a, lintel ? 0.5 : -0.02), v3(-Math.sin(q) * e * 1.4, h * (1.02 + hash01(s + 2) * 0.1), -Math.cos(q) * e * 1.4), hi ? 0.075 : 0.14, 0.032, { mat: i % 3 ? m.bark : m.wood, tint: i % 3 ? bark(s) : peeled(s), seed: s, seg: 7, rings: 4, bend: 0.015 });
    }
    // Rindenplatten in Lagen, Soden am Fuß
    const roof = (a0: number, a1: number, k0: number, k1: number) => (u: number, k: number, lift = 0) => cone(lerp(a0, a1, u), lerp(k0, k1, k), 0.06 + lift);
    for (const [i, [a0, a1]] of ([[door + 0.05, 1.95], [1.95, 3.45], [3.45, 4.7], [4.7, TAU - door - 0.05]] as const).entries()) barkRoof(t, roof(a0, a1, 0.24, 0.84), (a1 - a0) * r * 0.75, 1.6, 4, 4, 84100 + i * 60);
    for (const [j, k] of [0.05, 0.14, 0.23].entries()) {
      const c = cone(0, k), q = Math.round((TAU * c.z) / (hi ? 0.36 : 0.9));
      for (let i = 0; i < q; i++) { const s = 84400 + j * 60 + i, a = ((i + 0.5 * (j % 2)) / q) * TAU; if (off(a) > door + 0.12) b.within(frame(cone(a, k, 0.1), a, -0.4), () => { b.blob(m.parts.mound, v3(0, 0, 0), hi ? 0.2 : 0.46, 0.15, 0.09, EARTHY.clone().lerp(MOSS, hash01(s) > 0.4 ? 0.75 : 0.15), s, 0.55, hi ? 0.06 : 0, 9, 5); if (hi && hash01(s) > 0.6) b.within(frame(v3(0, 0.1, 0.05), 0, 0.4), () => tuft(b, m.parts, 0, 0, 0.13, s)); }); }
    }
    t.coil(v3(0, h * 0.965, 0), Y, 0.13, 6, 0.02, 84600);
    // Sturz, zurückgeschlagenes Fell, Lager aus Fell im Eingang
    log(x, cone(-door - 0.12, 0.48, 0.1), cone(door + 0.12, 0.48, 0.1), 0.055, 0.05, POLE, 84610, 0.01, 'both');
    b.grid(m.hide, range(0, 1, hi ? 8 : 2), range(0, 1, hi ? 8 : 2), (u, k) => ({ p: cone(-door - 0.05 + u * 0.3 * (0.4 + 0.6 * (1 - k)), 0.47 - k * 0.42, 0.12 + 0.035 * Math.sin(u * 9 + k * 2)), uv: [u, k], c: shade(0xd8a870, Math.floor(u * 5), 0.06), s: 0.9 + 0.12 * Math.sin(u * 9) }), { flip: true });
    pelt(t, v3(0, 0.05, 0.45), 0.2, 0.34, 0.5, [0xb98c5e, 0x8e6843, 0xe4cba0], 84620, 700);
  });
}

function buildYard(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  coalHeap(t, HEAP, 0.95, 0.68, 0.17, 85000);
  rake(t, HEAP.clone().add(v3(1.25, 0.9, 0.35)), HEAP.clone().add(v3(0.55, 0.36, 0.1)), v3(0.2, 0, 1).normalize(), 85100, 0.24);
  if (hi) for (let i = 0; i < 70; i++) { const a = hash01(i + 851) * TAU, r = 0.9 + Math.pow(hash01(i + 852), 2) * 1.1; coalPiece(t, pol(a, r, 0.03).add(HEAP), 0.03 + hash01(i) * 0.035, 85200 + i * 5); }
  // volle Körbe, zwei davon auf dem Schlitten
  for (const [i, [px, z, r]] of ([[-0.45, 3.4, 0.3], [-0.3, 2.65, 0.26], [-2.95, 2.5, 0.27]] as const).entries()) b.within(frame(v3(px, 0, z), i), () => { basket(t, r, r * 1.25, 85600 + i, false, 0x4a474a); coalFill(t, r, r * 1.25, 85610 + i * 200); });
  sled(t, frame(v3(0.7, 0, 2.6), 0.18).multiply(new THREE.Matrix4().makeScale(0.82, 0.82, 0.82)));
  for (const [i, z] of [-0.36, 0.24].entries()) b.within(frame(v3(0.7, 0.3, 2.6), 0.18).multiply(frame(v3(0, 0, z))), () => { basket(t, 0.24, 0.32, 85700 + i, false, 0x4a474a); coalFill(t, 0.24, 0.32, 85710 + i * 200); });
  // Holz für den nächsten Meiler, Hackklotz
  firewood(t, v3(0.42, 0, -3.35), 0.06, 11, 7, 0.8, 86000);
  b.within(frame(v3(0.75, 0, -0.75)), () => { log(x, v3(0, -0.02, 0), v3(0, 0.42, 0), 0.23, 0.21, SPLIT, 86400, 0, 'end'); t.log(v3(0.42, 0.85, 0.1), v3(0.03, 0.47, 0), 0.022, 0.024, { mat: m.wood, tint: peeled(86401), seed: 86401, seg: 8 }); b.within(frame(v3(0.03, 0.47, 0), 0.2, 0, 0.8), () => b.blob(m.stone, v3(0, 0, 0), 0.055, 0.15, 0.04, new THREE.Color(0x8fa08c), 5, 0.8, 0.02, 12, 8)); });
  // Teertöpfe, Wasser zum Löschen, Sitzstamm
  pot(x, 'jar', 'brown', v3(-3.2, 0, 2.05), 0.46, 86500); pot(x, 'kumpf', 'brown', v3(-3.55, 0, 2.4), 0.3, 86501); pot(x, 'amphora', 'plain', v3(0.75, 0, 0.55), 0.72, 86502, { handles: 2 }); pot(x, 'jug', 'wave', v3(0.42, 0, 0.75), 0.36, 86503, { handles: 1 });
  if (hi) for (const [p, r] of [[v3(-3.2, 0.44, 2.05), 0.13], [v3(-3.55, 0.27, 2.4), 0.14]] as const) b.within(frame(p), () => b.lathe(m.stone, [[r, 0], [0.001, 0.005]], 14, () => new THREE.Color(0x2b2426)));
  seat(t, v3(1.9, 0, 3.4), -0.35, 0.85, 0.16, 86510);
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(2.75), 0.07, 0.055, POLE, 86600, 0.01);
  for (let i = 0; i < 5; i++) t.pebble(pol(i * 1.26, 0.17, 0.05).add(SIGN), 0.12, 0.09, 0.11, 86601 + i);
  TORCHES.forEach((p, i) => torch(t, p, 86700 + i * 5));
}

/** Eine Fassung der Köhlerei; Banner und Fackelflammen sind eigene, bewegte Gruppen. */
export const koehlereiModel = (kit: BauKit, far = false): THREE.Group => kilnModel(kit, far, (t) => {
  const x = jung(t), black = new THREE.Color(0x6e6058);
  yard(t, R, rim, (px, z, c) => {
    // Kohlenstaub rund um Meiler und Haufen
    const d = Math.max(1 - smoothstep(Math.hypot(px - HEAP.x, z - HEAP.z), 0.8, 1.9), 0.75 * (1 - smoothstep(Math.hypot(px - M.at.x, z - M.at.z), 2.1, 3.0)));
    c.lerp(black, 0.7 * d);
    return 1.1;
  });
  buildMeiler(t, x); buildNew(t, x); buildHut(t, x); buildYard(t, x);
  dressYard(t, R, rim, 60, 60, (px, z) => Math.hypot(px, z) < R - 0.1 && Math.hypot(px - M.at.x, z - M.at.z) > 2.4 && Math.hypot(px - N.at.x, z - N.at.z) > 1.45 && Math.hypot(px - HUT.at.x, z - HUT.at.z) > 1.35);
}, SIGN.clone().add(v3(0, 2.52, 0.1)), (q) => banner(q, 0.7, 1.0, { ground: 0xe9d3a4, motif: 'flame', ink: 0x3f322c, trim: RED }, 86900), TORCHES);

const FIRES: Fire[] = [{ at: pol(MOUTH.a, M.R - 0.02, 0.02).add(M.at), ry: MOUTH.a, w: MOUTH.w, h: MOUTH.h, deep: 0.5, flame: 0.2 }];

/** Köhlerei fürs Spiel: beide Fassungen, Glut im Zündloch, dichter Rauch aus der Haube und dünne Fäden aus den Luftlöchern. */
export function buildKoehlerei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = kilnHouse(kit, daylight, anims, 'koehlerei-1', koehlereiModel, 40, TORCHES, FIRES);
  addSoftSmoke(g, daylight, anims, M.at.clone().setY(M.H + 0.05), { opacity: 0.75, size: 2.1, height: 4.2 });
  for (const i of [0, 2, 3]) addSoftSmoke(g, daylight, anims, hill(M.R, M.H, VENTS[i][0], VENTS[i][1], 0.1).add(M.at), { opacity: 0.42, size: 0.6, height: 1.6 });
  return g;
}
