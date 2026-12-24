// Holzfällerplatz (Epoche 1, r_lumber): Lichtung am Waldrand. Hinten eine mächtige Eiche mit frischer Kerbe, an Zugseilen gesichert,
// davor ein gefällter Stamm, der gerade geschält wird; am Dreibein hängt ein Stamm, ein Knüppelweg führt zur Stadt.
// Rechts der Holzstapel, links ein Rindendach mit Feuer, dazwischen Spaltplatz, Hackklotz und viele Stümpfe.
// Alles in Metern (Platz 10 m Radius), Vorderseite +Z. Der Stamm am Dreibein pendelt, ein Specht klopft; Feuer und Rauch sind Effekte.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { hash01, type BauKit } from './kit';
import { banner, club, EARTH, flicker, pelt, torch, torchFlames } from './krieger';
import { barkRoof, forkPost, planeRoof, pole, rafters, ropeCoil, sled, split, torchGlow } from './lager';
import { bush, fern, fir, foliage, forestFloor, HAZEL_LEAF, LEAF, leafTree, mushrooms, stump, twig, type Lobe } from './natur';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { bark, basket, basketFill, boulder, dressYard, fireEffects, fireplace, FRESH, OCHRE, peeled, ROPE, seat, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 9.9, rim = (a: number) => 9.0 + 0.25 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 551) - 0.5) * 1.1;
const OAK = v3(-0.6, 0, -4.3), FIRE = v3(-4.0, 0, 1.1), FIRE_R = 0.36, HOIST = v3(1.9, 0, 2.7), HOIST_H = 4.1, FLAG = v3(-2.6, 0, 7.4);
const TORCHES = [v3(-1.6, 0, 7.9), v3(3.3, 0, 7.7)];
const PECK = { at: v3(0, 3.35, 0), a: 0.12 };

/** Späne, frisch und hell, rund um eine Stelle. */
export function chips(t: UrzeitBuilder, at: V, r: number, n: number, seed: number) {
  const { b, m, hi } = t;
  for (let i = 0; i < n; i += hi ? 1 : 9) {
    const s = seed + i * 4, a = hash01(s) * TAU, q = r * Math.pow(hash01(s + 1), 0.7), L = (0.06 + hash01(s + 2) * 0.12) * (hi ? 1 : 2.2);
    b.within(frame(pol(a, q, 0.03 + 0.05 * (1 - q / r) * hash01(s + 5)).add(at), hash01(s + 3) * TAU, (hash01(s + 4) - 0.5) * 0.7), () => b.block(m.wood, 0, 0, 0, L * 0.5, 0.014 * (hi ? 1 : 2), L, shade(FRESH, s, 0.14), 'z', 0.2));
  }
}

/** Die Eiche: tief eingekerbter Stamm, darin ein Beil; Zugseile nach vorn. */
export function oak(t: UrzeitBuilder, pegs: V[] = [v3(-4.5, 0.12, 1.9), v3(4.0, 0.12, 1.1)]) {
  const { b, m, hi } = t, r0 = 0.72, cutY = 0.98, H = 4.3, front = 0.35;
  // Fällkerbe: vorn tief, hinten flach, die Schnittflächen hell
  const depth = (y: number, a: number) => { const k = Math.max(0, 1 - Math.abs(y - cutY) / (y > cutY ? 0.42 : 0.3)); return k * (0.16 + 0.44 * smoothstep(Math.cos(a - front), -0.35, 0.8)); };
  const tint = shade(0xc6a07a, 2), fresh = new THREE.Color(FRESH), heart = new THREE.Color(0xe9b071);
  const ys = hi ? [0, 0.12, 0.28, 0.45, 0.6, 0.68, 0.7, 0.78, 0.86, 0.94, 0.98, 1.04, 1.12, 1.22, 1.32, 1.4, 1.42, 1.6, 1.95, 2.4, 2.9, 3.4, 3.9, H] : [0, 0.68, cutY, 1.4, H];
  const grid = (mat: THREE.Material, cut: boolean, vs: number[]) => b.grid(mat, range(0, TAU, hi ? 40 : 8), vs, (a, y) => {
    const d = depth(y, a), root = 0.42 * Math.exp(-y / 0.24) * (0.6 + 0.4 * Math.cos(a * 5 + 1)), r = (lerp(r0, 0.5, y / H) + root) * (1 + (hi ? 0.04 * Math.sin(a * 3 + y * 2) + 0.035 * Math.sin(a * 7) : 0)) * (1 - d) + (cut && hi ? (hash01(Math.round(a * 14) + Math.round(y * 30) * 9) - 0.5) * 0.045 : 0);
    return { p: pol(a, r, y).add(v3(0.12 * Math.pow(y / H, 2), 0, 0)), uv: [(a / TAU) * 5, y / 0.9], c: cut ? fresh.clone().lerp(heart, smoothstep(d, 0.2, 0.55) * 0.7).multiplyScalar(0.9 + 0.2 * hash01(Math.round(a * 14) + Math.round(y * 30))) : tint, s: 0.7 + 0.3 * smoothstep(y, 0, 0.6) };
  }, { closed: true });
  grid(m.bark, false, ys.filter((y) => y <= 0.69)); grid(m.wood, true, ys.filter((y) => y >= 0.68 && y <= 1.4)); grid(m.bark, false, ys.filter((y) => y >= 1.4));
  // Krone
  const lobes: Lobe[] = [{ p: v3(0.2, 7.1, 0), r: 1.35 }];
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.2; lobes.push({ p: pol(a, 1.95 + hash01(i + 60) * 0.3, 5.9 + (hash01(i + 70) - 0.4) * 1.0), r: 1.02 + hash01(i + 80) * 0.25 }); }
  for (let i = 0; i < lobes.length; i++) t.log(v3(0.12, H - 0.3, 0), lobes[i].p.clone().add(v3(0, 0.1, 0)), i ? 0.23 : 0.34, 0.08, { tint: bark(50 + i), seed: 50 + i, seg: 9, rings: 7, bend: 0.12 });
  foliage(t, lobes, 4600, 0.27, LEAF, 90);
  // Beil steckt in der Kerbe
  const o = pol(front, 1, 0), side = v3(o.z, 0, -o.x);
  club(t, o.clone().multiplyScalar(1.12).addScaledVector(side, 0.55).setY(1.16), o.clone().multiplyScalar(0.44).addScaledVector(side, 0.04).setY(1.02), 1, 120);
  // Zugseile mit Pflöcken
  t.coil(v3(0.1, 3.75, 0), v3(0, 1, 0), 0.55, 5, 0.026, 130);
  for (const [i, q] of pegs.entries()) {
    const p = v3(0.1 + Math.sign(q.x) * 0.35, 3.75, 0.4), n = hi ? 14 : 3;
    t.tube(m.rope, range(0, 1, n).map((k) => p.clone().lerp(q, k).add(v3(0, -0.22 * Math.sin(k * Math.PI), 0))), hi ? 0.024 : 0.032, v3(1, 0, 0), shade(ROPE, i), { sides: hi ? 5 : 3 });
    t.log(q.clone().add(v3(-0.05, -0.2, -0.1)), q.clone().add(v3(0.12 * Math.sign(q.x), 0.34, 0.16)), 0.07, 0.062, { mat: m.wood, tint: peeled(135 + i), seed: 135 + i, seg: 9 });
    t.coil(q.clone().add(v3(0, 0.02, 0)), v3(0.1, 1, 0.3), 0.072, 4, 0.022, 138 + i);
  }
  chips(t, pol(front, 0.95, 0), 1.35, 130, 140);
}

/** Der Specht; Ursprung = Kralle am Stamm, Schnabel nach -Z. */
export function woodpecker(t: UrzeitBuilder) {
  const { b, m, hi } = t, black = new THREE.Color(0x3a3536), white = new THREE.Color(0xf8f0e0), red = new THREE.Color(0xd83a28);
  if (!hi) return;
  b.blob(m.stone, v3(0, 0.06, 0.09), 0.05, 0.105, 0.055, white, 1, 1, 0, 12, 8);
  b.blob(m.stone, v3(0, 0.065, 0.112), 0.047, 0.1, 0.045, black, 1, 1, 0, 12, 8);
  for (const s of [-1, 1]) { t.blade(m.plant, v3(s * 0.034, 0.13, 0.135), v3(-s * 0.12, -1, 0.04).normalize(), 0.18, 0.05, v3(s * 0.4, 0, 1), black); t.blade(m.plant, v3(s * 0.03, 0.11, 0.157), v3(-s * 0.05, -1, 0).normalize(), 0.09, 0.022, v3(0, 0, 1), white); }
  b.blob(m.stone, v3(0, 0.19, 0.055), 0.036, 0.038, 0.045, black, 2, 1, 0, 12, 8);
  b.blob(m.stone, v3(0, 0.212, 0.075), 0.028, 0.026, 0.034, red, 3, 1, 0, 10, 6);
  t.tube(m.stone, [v3(0, 0.187, 0.02), v3(0, 0.18, -0.055)], (k) => 0.013 - k * 0.011, v3(1, 0, 0), new THREE.Color(0x5a5048), { sides: 6 });
  t.blade(m.plant, v3(0, -0.01, 0.1), v3(0, -1, -0.5).normalize(), 0.12, 0.05, v3(0, 0, 1), black);
}

/** Gefällter Stamm, halb geschält; Rindenstreifen hängen herab, am Ende die abgetrennte Krone. */
export function felled(t: UrzeitBuilder, p: V, q: V, r = 0.4, L = 5.6) {
  const { b, m, hi } = t, d = q.clone().sub(p).normalize(), at = (k: number) => p.clone().addScaledVector(d, k * L), side = v3(d.z, 0, -d.x);
  for (const k of [0.12, 0.5, 0.88]) t.log(at(k).addScaledVector(side, -0.6).setY(0.07), at(k).addScaledVector(side, 0.6).setY(0.07), 0.085, 0.08, { tint: bark(200 + k * 9), seed: 200 + k * 9, seg: 9 });
  t.log(p, at(0.46), r * 1.06, r, { tint: bark(210), seed: 210, seg: 20, rings: 9, knots: 3, bend: 0.02 });
  t.log(at(0.455), at(1), r * 0.95, r * 0.84, { mat: m.wood, tint: peeled(211), seed: 210, seg: 20, rings: 9, knots: 2, bend: 0.02 });
  for (let i = 0; i < (hi ? 9 : 3); i++) {
    // gelöste Rinde rollt sich nach außen
    const s = 220 + i * 5, k = 0.42 + hash01(s) * 0.1, a0 = (i / 9) * 2.9 - 1.45, w = 0.13 + hash01(s + 1) * 0.08, len = 0.5 + hash01(s + 2) * 0.45, o = v3(0, 1, 0).multiplyScalar(Math.cos(a0)).addScaledVector(side, Math.sin(a0)), c = shade(0xc79a70, s, 0.12);
    for (const flip of [false, true]) b.grid(flip ? m.wood : m.bark, [-1, 1], range(0, 1, hi ? 7 : 2), (x, v) => { const e = at(k).addScaledVector(d, v * len * 0.8).addScaledVector(o, r * 1.03 + Math.pow(v, 1.7) * 0.35).add(v3(0, -v * v * 0.2, 0)).addScaledVector(d.clone().cross(o), x * w * 0.5); return { p: e, uv: [x * 0.1, v * len], c: flip ? new THREE.Color(0xf0c08a) : c }; }, { flip });
  }
  // Abgeschälte Rinde und Zweige am Boden
  for (let i = 0; i < (hi ? 16 : 4); i++) { const s = 280 + i * 5, e = at(0.35 + hash01(s) * 0.6).addScaledVector(side, (i % 2 ? 1 : -1) * (0.55 + hash01(s + 1) * 0.45)).setY(0.035); b.within(frame(e, hash01(s + 2) * TAU, 0, (hash01(s + 3) - 0.5) * 0.2), () => b.grid(m.bark, range(-0.5, 0.5, hi ? 4 : 1), [-0.5, 0.5], (x, z) => ({ p: v3(x * 0.2, 0.05 * (1 - 4 * x * x) , z * (0.5 + hash01(s) * 0.5)), uv: [x * 0.3, z], c: shade(0xb98a62, s, 0.14) }), { flip: true })); }
  const top = at(1.12).addScaledVector(side, 0.2);
  for (let i = 0; i < (hi ? 26 : 9); i++) { const s = 330 + i * 4, a = hash01(s) * TAU, e = pol(a, 0.15 + hash01(s + 1) * 0.4, 0.05 + hash01(s + 2) * 0.35).add(v3(top.x, 0, top.z)); twig(t, e, pol(a + (hash01(s + 3) - 0.5), 1, 0.25 + hash01(s + 3) * 0.6).normalize(), 0.75, s, i % 3 ? LEAF : HAZEL_LEAF); }
  club(t, at(0.62).add(v3(0, r + 0.42, 0)).addScaledVector(d, 0.36), at(0.6).add(v3(0, r * 0.95, 0)), 1, 390);
  chips(t, at(0.6).setY(0), 1.3, 70, 400);
}

/** Großer Stapel aus Stämmen, von Pflöcken gehalten; die Schnittflächen zeigen nach vorn. */
function buildStack(t: UrzeitBuilder) {
  const { m, b } = t, r = 0.3, L = 4.3;
  b.within(frame(v3(5.5, 0, -0.9), -0.12), () => {
    for (const z of [-1.4, 1.4]) t.log(v3(-1.75, 0.1, z), v3(1.75, 0.1, z), 0.11, 0.1, { tint: bark(450 + z), seed: 450 + z, seg: 10 });
    [5, 4, 3, 2].forEach((n, j) => { for (let i = 0; i < n; i++) { const s = 460 + j * 20 + i * 3, x = (i - (n - 1) / 2) * r * 2.03, y = 0.2 + r + j * r * 1.74, off = (hash01(s) - 0.5) * 0.34, rr = r * (0.93 + hash01(s + 1) * 0.1), clean = hash01(s + 2) > 0.66; t.log(v3(x, y, -L / 2 + off), v3(x, y, L / 2 + off), rr, rr * 0.95, { mat: clean ? m.wood : m.bark, tint: clean ? peeled(s) : bark(s), seed: s, seg: 16, rings: 7, knots: 2, bend: 0.012 }); } });
    for (const s of [-1, 1]) for (const z of [-1.35, 1.35]) { t.log(v3(s * 1.62, -0.05, z), v3(s * 1.74, 1.55, z), 0.085, 0.07, { mat: m.wood, tint: peeled(560 + s + z), seed: 560 + s * 3 + z, seg: 10, rings: 5, point: 0.18 }); }
    for (const z of [-1.35, 1.35]) t.tube(m.rope, range(-1, 1, 12).map((k) => v3(k * 1.7, 1.42 + 1.12 * (1 - Math.pow(Math.abs(k), 1.6)), z)), 0.024, v3(0, 0, 1), shade(ROPE, z), { sides: 5 });
  });
}

/** Dreibein mit Seil; der hängende Stamm ist ein eigenes, bewegtes Teil. */
function buildHoist(t: UrzeitBuilder) {
  const { m, hi } = t, top = HOIST.clone().setY(HOIST_H);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + Math.PI, f = pol(a, 1.75, -0.05).add(HOIST), d = top.clone().sub(f).normalize(), e = v3(d.z, 0, -d.x).multiplyScalar(0.09); t.log(f.clone().add(e), top.clone().add(e).addScaledVector(d, 0.55 + i * 0.08), 0.13, 0.085, { mat: i ? m.wood : m.bark, tint: i ? peeled(600 + i) : bark(600), seed: 600 + i, seg: 12, rings: 11, knots: 3, ground: true, stops: hi ? [2.59, 2.6, 2.85, 2.86] : [], paint: (y) => (y > 2.6 && y < 2.85 ? new THREE.Color(OCHRE) : null) }); for (let k = 0; k < (hi ? 6 : 2); k++) t.pebble(pol(k * 1.05, 0.24, 0.06).add(f.clone().setY(0)), 0.14, 0.1, 0.12, 610 + k + i * 7); }
  t.coil(top.clone().add(v3(0, 0.04, 0)), v3(0, 1, 0), 0.19, 8, 0.028, 630);
  // Zugseil läuft über die Gabel zu einem Pflock
  const peg = v3(4.35, 0.25, 4.4), n = hi ? 12 : 3;
  t.tube(m.rope, range(0, 1, n).map((k) => top.clone().add(v3(0.1, -0.1, 0.1)).lerp(peg, k).add(v3(0, -0.12 * Math.sin(k * Math.PI), 0))), hi ? 0.024 : 0.03, v3(1, 0, 0), shade(ROPE, 3), { sides: hi ? 5 : 3 });
  t.log(peg.clone().add(v3(-0.08, -0.32, -0.08)), peg.clone().add(v3(0.12, 0.35, 0.12)), 0.08, 0.07, { mat: m.wood, tint: peeled(635), seed: 635, seg: 10 });
  t.coil(peg, v3(0.3, 1, 0.3), 0.08, 5, 0.024, 636);
  sled(t, frame(HOIST.clone().add(v3(0, 0, 0.15)), 0.2));
}
function buildHanging(t: UrzeitBuilder) {
  const { m } = t, y = -2.45;
  t.log(v3(-1.35, y, 0.2), v3(1.35, y, -0.2), 0.24, 0.22, { tint: bark(640), seed: 640, seg: 16, rings: 7, knots: 2 });
  for (const s of [-1, 1]) { t.tube(m.rope, [v3(0, -0.15, 0), v3(s * 0.62, y + 0.24, -s * 0.09)], 0.024, v3(0, 0, 1), shade(ROPE, s), { sides: 5 }); t.coil(v3(s * 0.62, y, -s * 0.09), v3(1, 0, -0.15), 0.24, 3, 0.026, 645 + s); }
}

/** Spaltplatz: ein Stamm mit Holzkeilen, daneben fertige Bohlen. */
export function cleaving(t: UrzeitBuilder, at: THREE.Matrix4) {
  const { b, m, hi } = t;
  b.within(at, () => {
    const L = 2.7, r = 0.33;
    for (const z of [-0.9, 0.9]) t.log(v3(-0.55, 0.07, z), v3(0.55, 0.07, z), 0.075, 0.07, { tint: bark(700 + z), seed: 700 + z, seg: 8 });
    // Zwei Hälften klaffen nach vorn auseinander
    for (const s of [-1, 1]) {
      const open = (z: number) => 0.015 + 0.13 * smoothstep(z, -L / 2, L / 2), arc = range(0, Math.PI, hi ? 12 : 4);
      b.grid(m.bark, arc, range(-L / 2, L / 2, hi ? 7 : 1), (a, z) => ({ p: v3(s * (open(z) + Math.sin(a) * r), 0.14 + r - Math.cos(a) * r, z), uv: [a * 0.6, z], c: bark(705 + s) }), { flip: s > 0 });
      b.grid(m.wood, [-1, 1], range(-L / 2, L / 2, hi ? 9 : 1), (y, z) => ({ p: v3(s * (open(z) + (hi ? 0.012 * Math.sin(z * 11 + y) : 0)), 0.14 + r + y * r, z), uv: [y * 0.3, z], c: shade(FRESH, Math.round(z * 4) + s, 0.08) }), { flip: s > 0 });
      for (const z of [-1, 1]) b.grid(m.end, arc, [0.001, 1], (a, k) => ({ p: v3(s * (open((z * L) / 2) + Math.sin(a) * r * k), 0.14 + r - Math.cos(a) * r * k, (z * L) / 2), uv: [0.5 + s * Math.sin(a) * k * 0.48, 0.5 - Math.cos(a) * k * 0.48], c: shade(FRESH, s + z) }), { flip: s * z < 0 });
    }
    for (const [i, z] of [1.05, 0.45, -0.1].entries()) b.beam(m.wood, v3(0, 0.95 - i * 0.02, z), v3(0, 0.5, z), 0.16 - i * 0.02, 0.1, peeled(720 + i), { up: v3(0, 0, 1), w1: 0.02, bevel: 0.15 });
    club(t, v3(0.95, 0.06, 0.5), v3(0.6, 0.12, -0.35), 2, 730);
    for (let i = 0; i < 6; i++) b.beam(m.wood, v3(1.15 + (i % 2) * 0.36, 0.08 + Math.floor(i / 2) * 0.09, -1.5), v3(1.17 + (i % 2) * 0.36, 0.08 + Math.floor(i / 2) * 0.09, 1.0), 0.33, 0.07, shade(FRESH, i, 0.1), { bevel: 0.25, seed: i * 3 });
  });
}
/** Hackklotz mit Beil bei `B`, links daneben ein Haufen Scheite. */
export function chopping(t: UrzeitBuilder, B: V) {
  const { b, hi } = t;
  t.log(B.clone().setY(-0.04), B.clone().setY(0.56), 0.4, 0.37, { tint: bark(760), seed: 760, seg: 22, rings: 6, ground: true, bend: 0 });
  club(t, B.clone().add(v3(0.62, 1.12, 0.28)), B.clone().add(v3(0.02, 0.62, 0.02)), 1, 765);
  chips(t, B, 1.25, 80, 770);
  // Haufen aus gespaltenen Scheiten
  for (let i = 0; i < (hi ? 26 : 9); i++) { const s = 780 + i * 5, a = hash01(s) * TAU, q = Math.sqrt(hash01(s + 1)) * 0.75, y = 0.02 + 0.42 * (1 - q / 0.8) * hash01(s + 2); b.within(frame(v3(B.x - 1.05 + Math.sin(a) * q, y, B.z - 0.85 + Math.cos(a) * q * 0.8), hash01(s + 3) * TAU, (hash01(s + 4) - 0.5) * 0.5), () => split(t, 0, 0, -0.27, 0.27, hi ? 0.15 : 0.2, hash01(s + 5) * 2, s)); }
}

function buildSplitting(t: UrzeitBuilder) { cleaving(t, frame(v3(1.7, 0, -1.7), 0.42)); chips(t, v3(1.7, 0, -1.2), 1.4, 80, 740); chopping(t, v3(-0.7, 0, 1.0)); }

/** Rindendach mit Schlafplatz und Beilen, davor das Feuer. */
function buildShelter(t: UrzeitBuilder) {
  const { b } = t;
  b.within(frame(v3(-6.1, 0, -1.6), 0.72), () => {
    const X = 1.65, roof = planeRoof(v3(X + 0.35, 0.75, -1.75), v3(-X - 0.35, 0.75, -1.75), v3(X + 0.35, 2.75, 1.15), v3(-X - 0.35, 2.75, 1.15));
    for (const s of [-1, 1]) { forkPost(t, v3(s * X, 0, 0.75), 2.4, 0.1, v3(0, 0, 1), 820 + s); forkPost(t, v3(s * X, 0, -1.35), 0.95, 0.085, v3(0, 0, 1), 823 + s, true); }
    pole(t, v3(-X - 0.4, 2.42, 0.75), v3(X + 0.4, 2.42, 0.75), 0.08, 830, { ties: [0.1, 0.9] });
    pole(t, v3(-X - 0.4, 0.97, -1.35), v3(X + 0.4, 0.97, -1.35), 0.07, 831, { peel: false });
    rafters(t, roof, 5, 0.08, 835);
    barkRoof(t, roof, 2 * X + 0.7, 3.5, 5, 6, 850);
    for (const k of [0.16, 0.86]) pole(t, roof(-0.01, k, 0.13), roof(1.01, k, 0.13), 0.036, 870 + k * 9, { ties: [0.06, 0.5, 0.94] });
    pelt(t, v3(-0.65, 0.06, -0.45), 0.1, 0.85, 1.1, [0xc78552, 0xf5e3c4, 0x8f5732], 880, 1500);
    pelt(t, v3(0.75, 0.06, -0.35), -0.15, 0.75, 1.0, [0xb7a590, 0xefe3cc, 0x84705e], 890, 1300);
    // Beile lehnen an einer Stange zwischen den vorderen Pfosten
    pole(t, v3(-X, 0.95, 0.92), v3(-0.35, 0.95, 0.92), 0.04, 895, { ties: [0.06, 0.95] });
    for (let i = 0; i < 4; i++) club(t, v3(-1.5 + i * 0.33, 0.02, 1.32), v3(-1.5 + i * 0.33, 1.02, 0.98), i % 3 === 2 ? 2 : 1, 900 + i * 7);
    b.within(frame(v3(1.25, 0, 1.15)), () => { basket(t, 0.28, 0.36, 930, false); basketFill(t, 0.28, 0.36, 930, [0xa8682f, 0xc4853f, 0x8a5226], 0.032); });
    ropeCoil(t, v3(0.35, 0.02, 1.35), 0.26, 5, 940);
  });
  fireplace(t, FIRE, FIRE_R, 950, 60);
  for (const [a, len] of [[0.5, 1.2], [2.3, 1.1]] as const) seat(t, pol(a, 1.25, 0).add(FIRE), a, len, 0.18, 960 + a * 9, a < 1 ? [0xc78552, 0xf5e3c4, 0x8f5732] : undefined);
}

/** Knüppelweg vom Dreibein nach vorn und die Kante des Waldes hinten. */
function buildWay(t: UrzeitBuilder) {
  const { m, hi } = t;
  for (let i = 0; i < 14; i++) { const z = 4.35 + i * 0.36, x = 1.55 - i * 0.055; t.log(v3(x - 0.95 - hash01(i) * 0.12, 0.03, z), v3(x + 0.95 + hash01(i + 4) * 0.12, 0.03, z + (hash01(i + 8) - 0.5) * 0.08), 0.1, 0.092, { mat: i % 3 ? m.bark : m.wood, tint: i % 3 ? bark(1000 + i) : peeled(1000 + i), seed: 1000 + i, seg: 9, rings: 4 }); }
  // Stamm liegt abfahrbereit auf dem Weg, mit Zugseilen
  t.log(v3(1.5, 0.4, 5.1), v3(1.12, 0.4, 7.9), 0.27, 0.24, { tint: bark(1030), seed: 1030, seg: 18, rings: 8, knots: 3 });
  for (const s of [-1, 1]) t.tube(m.rope, range(0, 1, hi ? 9 : 2).map((k) => v3(1.15 + s * (0.18 + k * 0.32), 0.42 * Math.pow(1 - k, 2) + 0.13, 7.6 + k * 1.35)), 0.022, v3(0, 1, 0), shade(ROPE, s), { sides: hi ? 5 : 3 });
  t.coil(v3(1.16, 0.4, 7.55), v3(-0.13, 0, 1), 0.26, 4, 0.024, 1036);
}

const STUMPS: Array<[number, number, number, number]> = [[3.6, -4.4, 0.42, 0.5], [-3.2, -2.6, 0.36, 0.42], [6.9, 3.4, 0.4, 0.45], [4.9, 5.7, 0.33, 0.36], [-7.9, 0.9, 0.34, 0.4], [-5.2, 6.4, 0.38, 0.42], [-3.1, -6.6, 0.4, 0.5], [7.9, -4.0, 0.36, 0.4], [-0.9, 5.6, 0.3, 0.3]];
function buildForest(t: UrzeitBuilder) {
  fir(t, v3(-6.6, 0, -5.6), 6.6, 1.75, 1100); fir(t, v3(-4.3, 0, -7.7), 7.4, 1.8, 1110); fir(t, v3(6.6, 0, -6.4), 6.8, 1.75, 1120);
  leafTree(t, v3(3.5, 0, -7.15), 6.2, 1.8, 1130, { tones: HAZEL_LEAF, leaves: 1900 });
  for (const [x, z, r, h, s] of [[-8.1, -3.4, 0.85, 1.0, 1], [0.7, -8.3, 0.95, 1.1, 2], [8.4, -1.9, 0.75, 0.9, 3], [-7.9, 5.0, 0.7, 0.8, 4]] as const) bush(t, v3(x, 0, z), r, h, 1140 + s * 9, { leaves: 420, tones: s % 2 ? LEAF : HAZEL_LEAF, fruit: s === 2 ? [0xc22f3c, 0xdb4c46] : undefined });
  for (const [x, z, k] of [[-2.6, -5.5, 0.7], [1.6, -6.3, 0.75], [5.2, -5.4, 0.65], [-7.6, -7.0 + 1.6, 0.6], [7.4, -5.2, 0.6], [8.3, 1.4, 0.55], [-8.6, 2.4, 0.55]] as const) fern(t, v3(x, 0, z), k, 1200 + x * 7);
  STUMPS.forEach(([x, z, r, h], i) => { stump(t, v3(x, 0, z), r, h, 1250 + i * 9); if (i % 2 === 0) mushrooms(t, v3(x + r * 1.5, 0, z + 0.25), 0.35, 6, i % 4 ? 2 : 0, 1330 + i * 9, 0.17); if (i % 3 === 1) chips(t, v3(x, 0, z), 0.85, 26, 1400 + i * 30); });
  // Junge Tannen: Der Wald wächst nach
  fir(t, v3(7.7, 0, 4.7), 1.5, 0.5, 1500); fir(t, v3(-6.3, 0, 7.0), 1.2, 0.42, 1505); fir(t, v3(8.5, 0, 3.0), 1.0, 0.36, 1510);
  boulder(t, v3(4.2, 0.3, 7.5), 0.6, 0.5, 0.5, 1520, { moss: 0.8, tint: 0xd6bf9c }); boulder(t, v3(-8.5, 0.35, -0.9), 0.65, 0.6, 0.55, 1525, { moss: 0.9, tint: 0xcbb692 });
}

/** Eine Fassung des Platzes; Banner, hängender Stamm (`last`) und Specht sind eigene, bewegte Gruppen. */
export function holzfaellerplatzModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far), near = (x: number, z: number, p: V, r: number) => Math.exp(-Math.pow(Math.hypot(x - p.x, z - p.z) / r, 2));
  yard(t, R, rim, (x, z, c) => {
    const worn = Math.min(1, Math.exp(-Math.pow((x - 1.3) / 1.4, 2)) * smoothstep(z, 2, 4) + near(x, z, HOIST, 2.6) + near(x, z, FIRE, 2.2) + near(x, z, v3(0.5, 0, 0), 2.6) + near(x, z, v3(5.5, 0, -0.9), 2.4) + near(x, z, OAK, 1.9) + near(x, z, v3(-5, 0, 4), 2) * 0.8);
    forestFloor(x, z, c, 0.8 * (1 - worn));
    c.lerp(new THREE.Color(0xe6c48e), 0.4 * near(x, z, v3(-0.7, 0, 1.0), 1.3)).lerp(new THREE.Color(0xb9aa98), 0.6 * Math.exp(-Math.pow((Math.hypot(x - FIRE.x, z - FIRE.z) - 0.5) / 0.35, 2)));
  });
  t.b.within(frame(OAK), () => oak(t)); felled(t, v3(-7.3, 0.52, 3.0), v3(-2.3, 0.52, 5.0));
  for (const f of [buildForest, buildStack, buildHoist, buildSplitting, buildShelter, buildWay]) f(t);
  t.log(FLAG.clone().setY(-0.05), FLAG.clone().setY(4.0), 0.12, 0.08, { mat: m.wood, tint: peeled(1600), seed: 1600, seg: 14, rings: 11, knots: 2, ground: true, point: 0.35 });
  t.coil(FLAG.clone().setY(3.4), v3(0, 1, 0), 0.09, 6, 0.018, 1605);
  for (let i = 0; i < (far ? 3 : 9); i++) t.pebble(pol(i * (far ? 2.1 : 0.7), 0.25, 0.06).add(FLAG), 0.16, 0.12, 0.13, 1610 + i);
  TORCHES.forEach((p, i) => torch(t, p, 1620 + i * 5));
  const busy = [[OAK, 1.6], [FIRE, 1.7], [HOIST, 2.1], [v3(5.5, 0, -0.9), 2.7], [v3(-6.1, 0, -1.6), 2.4], [v3(0.8, 0, -0.6), 2.9], [v3(-4.8, 0, 4), 1.5]] as const;
  dressYard(t, R, rim, 90, 80, (x, z) => busy.every(([p, r]) => Math.hypot(x - p.x, z - p.z) > r) && !(Math.abs(x - 1.2) < 1.3 && z > 4));
  for (const k of [0.6, 0.8]) t.b.within(frame(v3(0, 0, 0), k * 9), () => dressYard(t, R, () => R * k, 0, 32, (x, z) => { const p = v3(x, 0, z).applyAxisAngle(v3(0, 1, 0), k * 9); return busy.every(([q, r]) => Math.hypot(p.x - q.x, p.z - q.z) > r) && !(Math.abs(p.x - 1.2) < 1.4 && p.z > 3); }));
  const g = t.b.build([m.soil, m.ember]);
  const part = (name: string, at: V, ry: number, build: (q: UrzeitBuilder) => void) => {
    const q = new UrzeitBuilder(m, !far, far), o = new THREE.Group();
    build(q);
    const inner = q.b.build();
    inner.name = name;
    o.position.copy(at); o.rotation.y = ry;
    g.add(o.add(inner));
  };
  part('banner', FLAG.clone().add(v3(0, 3.42, 0.17)), 0, (q) => banner(q, 0.95, 1.4, { ground: 0xf0dcb4, motif: 'axe', ink: OCHRE, trim: EARTH }, 1650));
  part('last', HOIST.clone().setY(HOIST_H), 0, buildHanging);
  part('specht', PECK.at.clone().add(OAK).add(pol(PECK.a, 0.6, 0)).add(v3(0.06, 0, 0)), PECK.a, woodpecker);
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

/** Holzfällerplatz fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. */
export function buildHolzfaellerplatz(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'holzfaeller-1', (far) => holzfaellerplatzModel(kit, far), 72);
  live(model);
  g.add(model);
  anims.push((t) => {
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    for (const f of model.parts('last')) f.rotation.set(0.035 * Math.sin(t * 1.25), 0.1 * Math.sin(t * 0.45), 0.02 * Math.sin(t * 1.1));
    // Kurzer Trommelwirbel, dann schaut sich der Specht um
    const k = smoothstep(Math.sin(t * 0.9), 0.35, 0.5);
    for (const f of model.parts('specht')) f.rotation.set(-0.16 * k * Math.abs(Math.sin(t * 28)) + 0.1, 0.22 * (1 - k) * Math.sin(t * 1.7), 0);
    TORCHES.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  fireEffects(g, daylight, anims, FIRE, FIRE_R, 950, { intensity: 9, range: 10 });
  torchGlow(g, kit, daylight, TORCHES);
  return g;
}
