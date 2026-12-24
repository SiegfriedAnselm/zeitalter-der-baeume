// Vorratsgrube (Epoche 1, s_granary): runde Grube in einem Erdwall, mit Feldsteinen eingefasst und mit Weide ausgeflochten.
// Ein halbes Kegeldach aus Stroh schützt sie von hinten, vorn schaut man hinein: vier Fächer mit Beeren, Nüssen, Wurzeln und Äpfeln,
// darüber hängen Fleisch und Fisch zum Trocknen. Alle Vorräte wachsen mit dem Füllstand. Zeichen: ein großer Fisch.
// Alles in Metern (Fußabdruck 3,9 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { FillStage } from '../../data/map';
import type { Anim } from '../models';
import { hash01, type BauKit } from './kit';
import { PAINT_WHITE } from './krieger';
import { buildStore, dryWall, forkPost, pole, rafters, sheaf, stocked, storeModel, wattle, type StoreSpec } from './lager';
import { frame, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { bark, basket, basketFill, fish, flatStone, OCHRE, peeled, pouch, ROPE, thatch, type RoofSurface, type UrzeitBuilder } from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

/** Mitte der Grube, Halbmesser innen, Mauer, Höhe der Flechtwand. */
const PIT = v3(0, 0, 0.25), IN = 1.8, WALL = 2.04, LINER = 0.66;
/** Dach: offen über ±`OPEN` nach vorn, Traufe und Spitze als [Halbmesser, Höhe]. */
const OPEN = 1.42, EAVE = [2.95, 1.62] as const, TOP = [0.12, 3.95] as const, AXIS = v3(0, 0, -0.1);
const ROOF: RoofSurface = (u, k, lift = 0) => {
  const a = lerp(OPEN, TAU - OPEN, u), dr = EAVE[0] - TOP[0], dy = TOP[1] - EAVE[1], l = Math.hypot(dr, dy);
  return pol(a, lerp(EAVE[0], TOP[0], k) + (lift * dy) / l, lerp(EAVE[1], TOP[1], k) + (lift * dr) / l).add(AXIS);
};

/** Aushub als Wall um die Grube, bewachsen, vorn flach getreten. */
function buildBank(t: UrzeitBuilder) {
  const { b, m, hi } = t, earth = new THREE.Color(0xb98f60), pale = new THREE.Color(0xdcbd8c), grass = new THREE.Color(0x86a04c);
  const high = (a: number, k: number) => (0.5 * (1 - smoothstep(k, 0.05, 1)) + (hi ? 0.07 * (soft(Math.sin(a) * 5 + 20, Math.cos(a) * 5 + k * 3 + 20, 321) - 0.5) : 0)) * (1 - 0.85 * smoothstep(Math.cos(a), 0.86, 0.97)) - 0.02 * k;
  const at = (a: number, k: number) => pol(a, lerp(WALL + 0.1, 3.02 + 0.12 * Math.sin(a * 4), k), high(a, k)).add(PIT);
  b.grid(m.parts.mound, range(0, TAU, hi ? 72 : 16), range(0, 1, hi ? 9 : 2), (a, k) => {
    const n = soft(Math.sin(a) * 7 + 20, Math.cos(a) * 7 + k * 4 + 20, 322);
    return { p: at(a, k), uv: [a * 2.4, k], c: earth.clone().lerp(pale, n * 0.7).lerp(grass, smoothstep(n + 0.45 * Math.sin(k * Math.PI), 0.72, 0.98) * (1 - smoothstep(Math.cos(a), 0.6, 0.9)) * 0.9) };
  }, { closed: true, flip: true });
  for (let i = 0; i < 46; i += hi ? 1 : 6) {
    const a = 0.6 + hash01(i * 3 + 5) * (TAU - 1.2), p = at(a, 0.2 + hash01(i * 3 + 6) * 0.7), f = hash01(i + 40);
    b.within(frame(v3(0, p.y - 0.01, 0)), () => tuft(b, m.parts, p.x, p.z, 0.13 + hash01(i) * 0.12, i * 7, f > 0.86 ? 0xfaf4e4 : f > 0.74 ? 0xe0503a : undefined));
  }
}

function buildPit(t: UrzeitBuilder) {
  const { b, m, hi } = t, ring = (r: number) => (k: number) => pol(k * TAU, r, 0), out = (k: number) => pol(k * TAU, 1, 0);
  b.within(frame(PIT), () => {
    dryWall(t, ring(WALL), out, TAU * WALL, (k) => 0.8 - 0.2 * smoothstep(Math.cos(k * TAU), 0.75, 0.95), 0.4, 13000);
    b.grid(m.stone, range(0, TAU, hi ? 32 : 10), [0.001, 1], (a, k) => ({ p: pol(a, k * (IN + 0.1), 0.045), uv: [Math.sin(a) * k * 2, Math.cos(a) * k * 2], c: shade(0x8a6a48, Math.floor(a * 5), 0.08) }), { closed: true, flip: true });
    wattle(t, ring(IN), out, TAU * IN, LINER, 13300);
    for (const s of [0, 1]) wattle(t, (k) => (s ? v3(0, 0, lerp(-IN, IN, k)) : v3(lerp(-IN, IN, k), 0, 0)), () => (s ? v3(-1, 0, 0) : v3(0, 0, 1)), IN * 2, LINER * 0.9, 13400 + s * 50);
    // Schilfmatte am Boden, sichtbar in leeren Fächern
    if (hi) for (let i = 0; i < 420; i++) {
      const s = 13500 + i * 4, a = hash01(s) * TAU, r = Math.sqrt(hash01(s + 1)) * (IN - 0.15), d = hash01(s + 2) * TAU;
      t.blade(m.straw, pol(a, r, 0.055 + hash01(s + 3) * 0.02), v3(Math.sin(d), 0.02, Math.cos(d)), 0.3, 0.026, v3(0, 1, 0), shade(0xe8bd72, i, 0.2), 0.9, 1);
    }
  });
  // Kerbstamm als Leiter, vorn in die Grube gelehnt
  const p = v3(-0.32, 0.03, 1.12), q = v3(-0.42, 1.2, 2.3), d = q.clone().sub(p).normalize();
  t.log(p, q, 0.1, 0.085, { mat: m.wood, tint: peeled(13600), seed: 13600, seg: 14, rings: 8 });
  for (let i = 0; i < (hi ? 5 : 0); i++) b.within(new THREE.Matrix4().makeBasis(v3(1, 0, 0), d, v3(1, 0, 0).cross(d)).setPosition(p.clone().lerp(q, 0.14 + i * 0.17)), () => {
    b.quad(m.end, v3(-0.085, 0.004, -0.1), v3(-0.085, 0.004, -0.02), v3(0.085, 0.004, -0.02), v3(0.085, 0.004, -0.1), shade(0xffe2b4, i, 0.06), 0.3);
    t.log(v3(-0.13, 0, -0.085), v3(0.13, 0, -0.085), 0.026, 0.024, { mat: m.wood, tint: peeled(13610 + i), seed: 13610 + i, seg: 7, rings: 2 });
  });
  // Trittsteine vor der Grube
  for (const [i, [x, z, r]] of [[0.38, 2.75, 0.3], [0.2, 3.3, 0.26], [0.42, 2.42, 0.24]].entries()) b.within(frame(v3(x, 0, z), i), () => flatStone(t, r * 1.2, 0.12, r, shade(0xe2caa2, i, 0.08), 13620 + i));
}

function buildRoof(t: UrzeitBuilder) {
  const { b, m, hi } = t, posts = range(OPEN + 0.12, TAU - OPEN - 0.12, 5), R = EAVE[0] - 0.3, y = EAVE[1] + 0.06, foot = (a: number, h: number, r = R) => pol(a, r, h).add(AXIS);
  posts.forEach((a, i) => forkPost(t, foot(a, 0), y, 0.1, pol(a, 1, 0), 13700 + i * 5, i % 2 === 0));
  for (let i = 0; i < posts.length - 1; i++) pole(t, foot(posts[i] - 0.05, y), foot(posts[i + 1] + 0.05, y), 0.075, 13740 + i, { peel: i % 2 > 0, ties: [0.05, 0.95] });
  rafters(t, ROOF, 9, 0.24, 13750);
  // Ring auf halber Höhe hält die Sparren
  for (let i = 0; i < 6; i++) pole(t, ROOF(i / 6, 0.5, -0.31), ROOF((i + 1) / 6, 0.5, -0.31), 0.036, 13770 + i, { ties: hi ? [0.04] : [] });
  thatch(t, ROOF, { length: (k) => (TAU - OPEN * 2) * lerp(EAVE[0], TOP[0], k), courses: 11, cols: 40, thick: 0.17, seed: 13 });
  // Zwei starke Randstämme vorn, über der Spitze gekreuzt
  for (const u of [0, 1]) {
    const p = ROOF(u, -0.05, 0.02).add(v3(0, 0, 0.09)), q = ROOF(u, 1, 0.02).add(v3(0, 0.02, 0.09)), d = q.clone().sub(p).normalize();
    t.log(p, q.addScaledVector(d, 0.62), 0.085, 0.062, { mat: m.wood, tint: peeled(13790 + u), seed: 13790 + u, seg: 12, rings: 10, knots: 2 });
    for (const k of [0.12, 0.36, 0.6, 0.84]) t.coil(p.clone().lerp(q, k * 0.84), d, 0.086, 4, 0.017, 13795 + k * 10 + u);
  }
  // Strohhaube und Spitzen der übrigen Sparren
  const tip = v3(AXIS.x, TOP[1], AXIS.z);
  b.within(frame(tip.clone().add(v3(0, -0.34, -0.05))), () => {
    const cone = (k: number) => lerp(0.44, 0.1, k);
    b.grid(m.straw, range(0, TAU, hi ? 20 : 7), range(0, 1, hi ? 4 : 1), (a, k) => ({ p: pol(a, cone(k), k * 0.55), uv: [a * 0.5, k * 0.6], c: shade(0xf0c274, Math.floor(a * 3), 0.1) }), { closed: true });
    if (hi) for (let i = 0; i < 260; i++) { const a = hash01(i + 9) * TAU, k = hash01(i + 300) * 0.8; t.blade(m.straw, pol(a, cone(k) + 0.05, k * 0.55 - 0.14), v3(-Math.sin(a) * 0.45, 1, -Math.cos(a) * 0.45).normalize(), 0.3, 0.036, pol(a, 1, 0.5), shade(0xf6cd80, i, 0.2), 1.1, 0.7); }
    for (let i = 0; i < 5; i++) t.log(pol(i * 1.26 + 1.9, 0.12, 0.4), pol(i * 1.26 + 5, 0.24, 0.98 + hash01(i) * 0.12), 0.04, 0.032, { mat: i % 2 ? m.wood : m.bark, tint: i % 2 ? peeled(i) : bark(i), seed: 13800 + i, seg: 8, rings: 3 });
  });
  t.coil(tip.clone().add(v3(0, 0.23, 0)), v3(0, 1, 0), 0.13, 5, 0.022, 13810);
}

const LINE_Y = 2.12, LINE_Z = -1.12;
/** Trockengestell unter dem Dach, dazu Körbe und Reibstein vor der Grube. */
function buildGear(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  for (const s of [-1, 1]) forkPost(t, v3(s * 1.62, 0, LINE_Z), LINE_Y, 0.062, v3(0, 0, 1), 13820 + s, true);
  pole(t, v3(-1.85, LINE_Y + 0.03, LINE_Z), v3(1.85, LINE_Y + 0.03, LINE_Z), 0.045, 13830, { ties: [0.07, 0.93] });
  for (const [i, k] of BASKETS.entries()) b.within(k.at, () => basket(t, k.r, k.h, 13840 + i, false, 0x8f6638));
  b.within(frame(v3(-1.32, -0.02, 3.08), 0.5), () => {
    flatStone(t, 0.36, 0.22, 0.25, shade(0xdcc09a, 5), 13850);
    b.within(frame(v3(0.06, 0.26, 0), 0.7), () => b.blob(m.stone, v3(0, 0, 0), 0.13, 0.055, 0.065, shade(0xb9b0a4, 5), 13851, 0.95, hi ? 0.02 : 0, 12, 8));
    if (hi) for (let i = 0; i < 40; i++) { const a = hash01(i) * TAU, r = Math.sqrt(hash01(i + 50)) * 0.2; b.blob(m.stone, pol(a, r * 0.6, 0.222).setX(Math.sin(a) * r), 0.012, 0.007, 0.01, shade(0xf6e2b8, i, 0.12), i, 1, 0.1, 5, 3); }
  });
}
const BASKETS = [
  { at: frame(v3(1.3, 0, 3.02)), r: 0.3, h: 0.38, tones: [0xc22f3c, 0xa82448, 0xd9484a, 0x7a2a5c] },
  { at: frame(v3(1.95, 0, 2.62)), r: 0.25, h: 0.3, tones: [0xb57a42, 0xc98f52, 0x9a6234] },
];

export type Kind = 'berry' | 'nut' | 'root' | 'apple';
const KINDS: Record<Kind, { step: number; tones: number[] }> = {
  berry: { step: 0.105, tones: [0xb8323a, 0x9c2c44, 0xcf4a40, 0x74385a] },
  nut: { step: 0.13, tones: [0xb8793f, 0xcf9554, 0x9d6334, 0xd9a566] },
  root: { step: 0.15, tones: [0xe98a3a, 0xd9742c, 0xf0dcb0, 0xf2a04c] },
  apple: { step: 0.142, tones: [0xe2bc52, 0xc94a38, 0xb4b850, 0xdc8a44] },
};
export function morsel(t: UrzeitBuilder, kind: Kind, p: V, seed: number) {
  const { b, m, hi } = t, c = shade(KINDS[kind].tones[Math.floor(hash01(seed) * 4)], seed, 0.12), mat = m.parts.plant, S = hi ? 1 : 2.1;
  if (kind === 'berry') b.blob(mat, p, 0.058 * S, 0.054 * S, 0.058 * S, c, seed, 1, 0.02, 7, 5);
  else if (kind === 'nut') b.within(frame(p, hash01(seed + 1) * TAU, hash01(seed + 2) * 1.4), () => {
    b.blob(m.stone, v3(0, 0, 0), 0.056 * S, 0.068 * S, 0.056 * S, c, seed, 0.96, 0.02, 7, 5);
    if (hi) b.blob(m.stone, v3(0, -0.036, 0), 0.05, 0.036, 0.05, shade(0xeed3a0, seed), seed, 1, 0.05, 7, 3);
  });
  else if (kind === 'apple') {
    b.blob(mat, p, 0.082 * S, 0.074 * S, 0.082 * S, c, seed, 1, 0.02, 9, 6);
    if (hi) t.tube(m.wood, [p.clone().add(v3(0, 0.066, 0)), p.clone().add(v3(0.012, 0.11, 0.008))], 0.007, v3(1, 0, 0), shade(0x7a5434, seed), { sides: 3 });
  } else {
    const a = hash01(seed + 1) * TAU, d = v3(Math.sin(a), (hash01(seed + 2) - 0.5) * 0.4, Math.cos(a)).normalize(), at = (l: number) => p.clone().addScaledVector(d, l);
    if (!hi) { b.blob(mat, p, 0.13, 0.09, 0.13, c, seed); return; }
    t.tube(mat, [-0.13, -0.125, -0.06, 0.04, 0.14, 0.19].map(at), (k) => 0.05 * [0.05, 0.75, 1, 0.8, 0.42, 0.05][Math.round(k * 5)], v3(0, 1, 0.1), c, { sides: 8 });
    if (seed % 3 === 0) for (let i = 0; i < 5; i++) t.blade(mat, at(-0.12), d.clone().negate().add(v3(hash01(seed + i) - 0.5, 0.5 * hash01(seed + i + 5), hash01(seed + i + 9) - 0.5)).normalize(), 0.17, 0.03, v3(0, 1, 0), shade(0x7da046, i, 0.2));
  }
}

/** Ein Viertel der Grube, `q` = Vorzeichen von x und z; der Haufen wächst in Höhe und Breite. `loose` > 1 = lockerer gelegt (spart Dreiecke). */
export function bay(t: UrzeitBuilder, kind: Kind, qx: number, qz: number, fill: number, seed: number, loose = 1) {
  const { b, m, hi } = t, C = v3(qx * 0.76, 0, qz * 0.76), D = lerp(0.62, 1.32, fill), H = lerp(0.2, 0.86, fill), edge = lerp(0, 0.62, fill), { step, tones } = KINDS[kind];
  const surf = (x: number, z: number) => { const d = Math.hypot(x - C.x, z - C.z) / D; return d < 1 ? H * (edge + (1 - edge) * (1 - d * d)) : -1; };
  const core = new THREE.Color(tones[0]).lerp(new THREE.Color(tones[1]), 0.5).multiplyScalar(hi ? 0.6 : 0.95);
  const inside = (x: number, z: number, gap: number) => x * qx > gap && z * qz > gap && Math.hypot(x, z) < IN - gap;
  b.grid(m.stone, range(0, TAU, hi ? 32 : 8), hi ? range(0.001, 1, 7) : [0.001, 0.6, 1], (a, k) => {
    // Rand auf die Wände des Fachs geschoben
    const p = v3(C.x + Math.sin(a) * D * k * 0.99, 0, C.z + Math.cos(a) * D * k * 0.99);
    p.x = qx * Math.max(0.04, p.x * qx); p.z = qz * Math.max(0.04, p.z * qz);
    const r = Math.hypot(p.x, p.z);
    if (r > IN - 0.04) p.multiplyScalar((IN - 0.04) / r);
    return { p: p.setY(Math.max(0.05, surf(p.x, p.z) - (hi ? 0.035 : 0))), uv: [p.x, p.z], c: core };
  }, { closed: true, flip: true });
  const s = (hi ? step : step * 2.6) * loose, n = Math.ceil(IN / s);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const k = seed + j * 61 + i, x = qx * (i + (j % 2) * 0.5 + 0.55 + (hash01(k) - 0.5) * 0.4) * s, z = qz * (j * 0.88 + 0.6 + (hash01(k + 7) - 0.5) * 0.4) * s, y = surf(x, z);
    if (y > 0 && inside(x, z, step * 0.42)) morsel(t, kind, v3(x, y + (hash01(k + 3) - 0.3) * step * 0.35 + 0.02, z), k);
  }
}

/** Dörrfleisch: flacher Streifen mit hellem Fettrand, hängt an einer Schnur. */
export function jerky(t: UrzeitBuilder, L: number, w: number, seed: number) {
  const { b, m, hi } = t, red = shade(0xb5493a, seed, 0.14), fat = new THREE.Color(0xf3d9b4);
  for (const flip of [false, true]) b.grid(m.hide, range(-1, 1, hi ? 8 : 2), range(0, 1, hi ? 9 : 2), (q, k) => {
    const ww = w * (0.55 + 0.45 * Math.sin(clamp(k * 1.15 + 0.12, 0, 1) * Math.PI)) * (1 + (hi ? 0.12 * Math.sin(k * 11 + seed + q) : 0));
    return { p: v3(q * ww, -L * k, 0.03 * Math.sin(k * 6 + seed) * q + (flip ? -1 : 1) * 0.022 * (1 - q * q)), uv: [q * w * 3, k * L * 2], c: red.clone().lerp(fat, 0.85 * smoothstep(q + 0.25 * soft(k * 9 + seed, 4, 331), 0.7, 0.95) + 0.3 * smoothstep(soft(q * 4 + seed + 9, k * 3 + 9, 332), 0.6, 0.8)).multiplyScalar(0.9) };
  }, { flip: !flip });
}

function buildFood(t: UrzeitBuilder, fill: number) {
  if (!fill) return;
  const { b, m, hi } = t;
  b.within(frame(PIT), () => {
    bay(t, 'berry', -1, 1, fill, 14000);
    bay(t, 'apple', 1, 1, fill, 15000);
    bay(t, 'root', -1, -1, fill, 16000);
    bay(t, 'nut', 1, -1, fill, 17000);
  });
  const n = 12;
  for (let i = 0; i < stocked(n, fill); i++) {
    // Reihenfolge springt, damit auch wenige Stücke über die ganze Stange verteilt sind
    const x = lerp(-1.42, 1.42, ((i * 5) % n) / (n - 1)), s = 18000 + i * 7, meat = i % 3 !== 1, drop = 0.1 + hash01(s) * 0.05;
    if (hi) t.tube(m.rope, [v3(x, LINE_Y + 0.08, LINE_Z), v3(x + 0.012, LINE_Y + 0.03, LINE_Z + 0.055), v3(x, LINE_Y - drop, LINE_Z)], 0.009, v3(1, 0, 0), shade(ROPE, i), { sides: 4 });
    b.within(frame(v3(x, LINE_Y - drop + 0.02, LINE_Z), (hash01(s + 1) - 0.5) * 0.9), () => {
      if (meat) jerky(t, 0.52 + hash01(s + 2) * 0.16, 0.1, s);
      else b.within(new THREE.Matrix4().makeTranslation(0, -0.32, 0), () => fish(t, 0.6, s));
    });
  }
  for (const [i, k] of BASKETS.entries()) if (fill > 0.2 + i * 0.4) b.within(k.at, () => basketFill(t, k.r, k.h, 18200 + i * 60, k.tones, 0.042));
  if (fill > 0.6) pouch(t, v3(2.42, 0.01, 2.5), 0.42, 18300, 0xe2b57c);
  if (fill > 0.8) {
    pouch(t, v3(-1.95, 0.01, 2.72), 0.42, 18301, 0xc88d5a);
    b.within(frame(v3(-2.35, 0, 2.3), 0.3, 0, 0.1), () => sheaf(t, 0.85, 0.14, 18310, { plume: true, blades: 40 }));
  }
}

export const VORRATSGRUBE: StoreSpec = {
  key: 'vorratsgrube', R: 3.88, sign: v3(-3.0, 0, 1.6), signH: 4.1, torches: [v3(2.98, 0, 1.95)],
  style: { ground: 0x7f9a4e, motif: 'fish', ink: PAINT_WHITE, trim: OCHRE },
  free: (x, z) => Math.hypot(x, z - PIT.z) > 3.0 && !(z > 2 && Math.abs(x) < 2.6),
  parts: (t) => { for (const f of [buildBank, buildPit, buildRoof, buildGear]) f(t); },
  stock: buildFood,
  emblem: (t) => t.b.within(frame(v3(-0.05, 0.13, 0), 0, 0, -1.45), () => fish(t, 1.15, 18400)),
};
export const vorratsgrubeModel = (kit: BauKit, far = false, fill?: FillStage) => storeModel(kit, far, VORRATSGRUBE, fill);
export const buildVorratsgrube = (kit: BauKit, daylight: DaylightState, anims: Anim[], _tier?: number, _age?: number, fill?: FillStage) => buildStore(kit, daylight, anims, VORRATSGRUBE, fill);
