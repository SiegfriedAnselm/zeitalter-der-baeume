// Heilerhütte (Epoche 2, k_hospital): runde Lehmhütte in hellem Kalk mit grünen Blättern und roten Händen, das Strohdach zieht sich
// vorn tief über eine offene Liegehalle mit zwei Krankenlagern. Davor kocht der Kräutersud, rechts wachsen Heilpflanzen in geflochtenen
// Beeten, links trocknen Kräuterbündel; an der Seite stehen Bienenkörbe für den Honig. Zeichen: weißes Banner mit grünem Blatt.
// Alles in Metern (Fußabdruck 4,6 m), Vorderseite +Z. Flammen, Dampf, Banner und Fackeln bewegen sich.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { addCampfireFlames, addSoftSmoke } from './effekte';
import {
  daubDots, daubLine, daubStripe, daubWall, doorFrame, hurdle, jung, lashing, log, Outline, POLE, pot, ridgeRoll, SPLIT, thatch, wattle, type Ctx, type WallSurface,
} from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, flicker, PAINT_WHITE, torch, torchFlames } from './krieger';
import { signPole, torchGlow } from './lager';
import { bush, leaf } from './natur';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { basket, dressYard, fireplace, OCHRE, peeled, pouch, seat, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

const R = 4.6;
const LIME = 0xfbe2b4, GREEN = 0x4f7f3c;
const HUT = v3(-0.35, 0, -1.55), PLAN = new Outline(2.55, 1.65, 1.2), EAVE = new Outline(3.05, 2.15, 1.55), WALL_H = 2.05, RIDGE_X = 1.05, RIDGE_Y = 4.35;
const HALL = { x0: -2.55, x1: 1.75, z: 1.95, y: 1.78 };
const FIRE = v3(0.35, 0, 3.05), FIRE_R = 0.42;
const SIGN = v3(2.55, 0, 2.95), SIGN_H = 3.0;
const TORCHES = [v3(-2.35, 0, 3.45), v3(3.35, 0, 2.15)];
const rim = (a: number) => R - 0.22 + 0.08 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 421) - 0.5) * 0.35;
const wall: WallSurface = (s, y, off = 0) => { const o = PLAN.at(s), d = off - 0.03 * y; return v3(HUT.x + o.x + o.nx * d, HUT.y + y, HUT.z + o.z + o.nz * d); };

/** Walmdach über dem Umriss; `s` läuft um die Traufe. */
const roof = (s: number, k: number): V => {
  const o = EAVE.at(s), rx = clamp(o.x, -RIDGE_X, RIDGE_X), sag = 0.16 * Math.sin(clamp(k, 0, 1) * Math.PI);
  return v3(HUT.x + lerp(o.x, rx + (o.x - rx) * 0.05, k) - o.nx * sag * 0.6, lerp(1.88, RIDGE_Y, k) - sag * 0.7, HUT.z + lerp(o.z, o.z * 0.03, k) - o.nz * sag * 0.6);
};
/** Vordach der Liegehalle, von der Hütte flach nach vorn. */
const canopy = (s: number, k: number): V => { const S = HALL.x1 - HALL.x0; return v3(HALL.x0 + s + (s / S - 0.5) * 0.3 * (1 - k), lerp(HALL.y, 2.72, k) - 0.1 * Math.sin(clamp(k, 0, 1) * Math.PI), lerp(HALL.z + 0.32, -0.05, k)); };

/** Gemaltes Heilkraut: Stiel mit Blattpaaren. */
function daubPlant(x: Ctx, at: WallSurface, s: number, y: number, h: number, color: number) {
  daubLine(x, at, range(0, 1, 6).map((k) => [s + 0.03 * Math.sin(k * 4), y + k * h]), h * 0.055, color, s * 5);
  for (let i = 0; i < 4; i++) for (const d of [-1, 1]) {
    const y0 = y + h * (0.22 + i * 0.19), l = h * (0.34 - i * 0.05);
    for (const f of [0, 1]) daubLine(x, at, range(0, 1, 5).map((k) => [s + d * k * l, y0 + k * l * 0.6 + (f ? 1 : -1) * Math.sin(k * Math.PI) * h * 0.035]), h * 0.075, color, i + s * 3);
  }
}

function buildHut(t: UrzeitBuilder, x: Ctx) {
  const L = PLAN.L, door = { s: -0.15, y: 0.06, w: 1.05, h: 1.72, door: true }, win = (s: number) => ({ s, y: 0.95, w: 0.44, h: 0.44 });
  const holes = [door, win(1.35), win(L * 0.27), win(-L * 0.27), win(L * 0.5 - 0.75)];
  daubWall(x, wall, { s0: -L / 2, s1: L / 2, top: WALL_H, seed: 2500, tint: LIME, holes, closed: true, posts: 1.3, dado: [0.36, GREEN], cell: 0.3, bare: [{ s: L * 0.4, y: 0.75, rs: 0.36, ry: 0.36 }] });
  doorFrame(x, wall, door, 2510, 0.1);
  const off = (s: number) => holes.some((q) => Math.abs(s - q.s) < q.w / 2 + 0.16);
  for (let i = 0; i < 15; i++) { const s = -L / 2 + ((i + 0.5) / 15) * L; if (!off(s - 0.12) && !off(s + 0.12)) daubPlant(x, wall, s, 0.58, 0.72, i % 3 === 1 ? OCHRE : GREEN); }
  daubStripe(x, wall, -L / 2, L / 2, 1.62, 0.05, OCHRE, off);
  daubDots(x, wall, -L / 2, L / 2, 1.5, 0.032, 0.17, GREEN, off);
  thatch(x, roof, { S: EAVE.L, closed: true, courses: 7, run: 3.2, thick: 0.2, seed: 26, weight: (k) => 1 - k * 0.55, density: 0.42, cell: 0.24 });
  ridgeRoll(x, (k) => v3(HUT.x + lerp(-RIDGE_X - 0.35, RIDGE_X + 0.35, k), RIDGE_Y + 0.14 + 0.12 * Math.pow(k * 2 - 1, 2), HUT.z), v3(0, 0, 1), 0.17, 4, 2520);
  // Heilpflanzen wachsen auf dem Dach
  if (t.hi) for (let i = 0; i < 26; i++) { const s = hash01(i + 2530) * EAVE.L, p = roof(s, 0.12 + hash01(i + 2531) * 0.6), o = EAVE.at(s); leaf(t, p.add(v3(o.nx * 0.2, 0.24, o.nz * 0.2)), v3(o.nx * 0.6 + hash01(i) - 0.5, 1, o.nz * 0.6).normalize(), 0.22, 0.08, v3(o.nx, 0.6, o.nz).normalize(), shade(0x8fae52, i, 0.15)); }
}

/** Krankenlager: niedriger Rahmen mit Strohmatte, Fell und Kissen; Kopfende bei -Z. */
function bed(t: UrzeitBuilder, x: Ctx, at: V, ry: number, seed: number, tones: [number, number, number]) {
  const { b, m, hi } = t;
  b.within(frame(at, ry), () => {
    for (const s of [-1, 1]) { log(x, v3(s * 0.42, 0.34, -0.95), v3(s * 0.42, 0.34, 0.95), 0.05, 0.045, POLE, seed + s, 0.006, 'both'); for (const z of [-0.85, 0.85]) log(x, v3(s * 0.42, -0.03, z), v3(s * 0.42, z < 0 ? 0.72 : 0.42, z), 0.048, 0.042, POLE, seed + z * 9 + s, 0.01); }
    log(x, v3(-0.5, 0.62, -0.87), v3(0.5, 0.62, -0.87), 0.04, 0.038, POLE, seed + 5, 0.008, 'both');
    b.block(m.straw, 0, 0.4, 0, 0.78, 0.13, 1.78, new THREE.Color(0xf4d28a), 'z', 0.2);
    // Gewebte Decke, hängt an den Seiten über
    const stripe = (z: number) => { const k = Math.floor((z + 0.4) / 0.13); return new THREE.Color(k % 4 === 1 ? tones[1] : k % 4 === 3 ? tones[2] : tones[0]); }, rows = hi ? range(-0.4, 0.9, 10).flatMap((z) => [z + 0.002, z + 0.128]).slice(0, 20) : [-0.4, 0.9];
    b.grid(m.hide, hi ? range(-0.62, 0.62, 14) : [-0.6, -0.4, 0.4, 0.6], rows.reverse(), (px, z) => { const e = Math.max(0, Math.abs(px) - 0.41); return { p: v3(Math.sign(px) * Math.min(Math.abs(px), 0.43 + e * 0.1), 0.485 - e * 0.95 + (hi ? 0.05 * Math.exp(-Math.pow(px / 0.22, 2)) + 0.018 * soft(px * 6 + 20, z * 5 + 20, seed) : 0.03), z), uv: [px, z], c: stripe(z) }; });
    b.blob(m.hide, v3(0, 0.53, -0.66), 0.3, 0.09, 0.17, new THREE.Color(0xfbf0d8), seed, 0.7, 0.04, hi ? 14 : 6, hi ? 8 : 4);
    if (hi) for (const z of [-0.55, 0.75]) lashing(x, v3(0.42, 0.34, z), v3(0, 0, 1), 0.056, seed + z * 5, 4);
  });
}

function buildHall(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, S = HALL.x1 - HALL.x0;
  thatch(x, canopy, { S, closed: false, courses: 4, run: 2.3, thick: 0.15, seed: 41, density: 0.5, cell: 0.24 });
  for (const [i, px] of [HALL.x0 + 0.12, -1.1, 0.45, HALL.x1 - 0.12].entries()) {
    t.log(v3(px, -0.03, HALL.z), v3(px, HALL.y - 0.02, HALL.z), 0.1, 0.085, { mat: m.wood, tint: peeled(2560 + i), seed: 2560 + i, seg: 13, rings: 5, ground: true, stops: hi ? [1.0, 1.01, 1.12, 1.13, 1.24, 1.25] : [], paint: (y) => (y > 1.005 && y < 1.125 ? new THREE.Color(GREEN) : y > 1.125 && y < 1.245 ? new THREE.Color(PAINT_WHITE) : null) });
    if (hi) for (let k = 0; k < 6; k++) t.pebble(pol(k * 1.05, 0.15, 0.04).add(v3(px, 0, HALL.z)), 0.1, 0.075, 0.09, 2570 + k + i * 7);
    log(x, v3(px, HALL.y + 0.02, HALL.z + 0.2), v3(px, 2.55, 0.05), 0.055, 0.05, POLE, 2590 + i, 0.008);
  }
  log(x, v3(HALL.x0 - 0.1, HALL.y, HALL.z), v3(HALL.x1 + 0.1, HALL.y, HALL.z), 0.085, 0.08, POLE, 2600, 0.008, 'both');
  bed(t, x, v3(-1.85, 0, 0.95), 0.0, 2610, [0xf6ead0, 0x5f8f48, 0xc4512c]);
  bed(t, x, v3(1.05, 0, 0.95), 0.0, 2630, [0x7fae9c, 0xf6ead0, 0xe6a63c]);
  // Kräuterbündel am Balken, dazwischen Beutel
  for (let i = 0; i < (hi ? 9 : 4); i++) { const px = lerp(-2.2, 1.4, (i + 0.5) / (hi ? 9 : 4)); bundle(t, v3(px, HALL.y - 0.08, HALL.z + 0.04), 0.42 + hash01(i) * 0.12, 2650 + i * 5, i); }
  // Hocker mit Schale am Bett
  t.log(v3(-1.05, -0.02, 0.75), v3(-1.05, 0.36, 0.75), 0.17, 0.16, { tint: peeled(2670), mat: m.wood, seed: 2670, seg: 14, rings: 3 });
  pot(x, 'bowl', 'cream', v3(-1.05, 0.37, 0.75), 0.1, 2671);
  // Schwelle aus gespaltenen Hölzern
  for (let i = 0; i < 5; i++) b.block(m.wood, -1.0 + i * 0.26, 0.05, 1.5, 0.24, 0.07, 1.3, shade(SPLIT, i, 0.12), 'z', 0.12);
}

/** Kopfüber hängendes Kräuterbündel. */
export function bundle(t: UrzeitBuilder, at: V, h: number, seed: number, kind: number) {
  const { b, m, hi } = t, tone = [0x7f9f48, 0xa9b45a, 0x8d7fc0, 0xd9a04a, 0x6f8f56][kind % 5];
  t.tube(m.rope, [at.clone().add(v3(0, 0.1, 0)), at], 0.012, v3(1, 0, 0), new THREE.Color(0xd8b684), { sides: 3 });
  if (!hi) { b.within(frame(at), () => b.blob(m.plant, v3(0, -h * 0.6, 0), 0.13, h * 0.45, 0.13, new THREE.Color(tone), seed, 1, 0, 6, 4)); return; }
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, q = Math.sqrt(i / 26), d = v3(Math.sin(a) * q * 0.34, -1, Math.cos(a) * q * 0.34).normalize(), l = h * (0.6 + hash01(seed + i) * 0.4);
    t.blade(m.plant, at, d, l * 0.75, 0.014, v3(Math.sin(a), 0, Math.cos(a)), shade(0x9aa860, seed + i, 0.15));
    leaf(t, at.clone().addScaledVector(d, l * 0.5), d.clone().add(v3(Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3)).normalize(), l * 0.5, 0.055, v3(Math.sin(a), 0.2, Math.cos(a)).normalize(), shade(tone, seed + i, 0.18));
  }
  t.coil(at.clone().add(v3(0, -0.04, 0)), v3(0, 1, 0), 0.028, 4, 0.01, seed);
}

/** Geflochtenes Beet mit Heilpflanzen in Reihen. */
function herbBed(t: UrzeitBuilder, x: Ctx, at: V, ry: number, w: number, d: number, seed: number, kinds: number[]) {
  const { b, m, hi } = t;
  b.within(frame(at, ry), () => {
    const c = [v3(-w / 2, 0, -d / 2), v3(-w / 2, 0, d / 2), v3(w / 2, 0, d / 2), v3(w / 2, 0, -d / 2)];
    for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; const l = p.distanceTo(q), n = v3(-(q.z - p.z) / l, 0, (q.x - p.x) / l);
      if (hi) wattle(x, (s, y, off) => p.clone().lerp(q, s / l).addScaledVector(n, off).setY(y), 0, l, 0.01, 0.29, 0.3, 0.021, seed + i * 7, 2.1); else hurdle(x, (k) => p.clone().lerp(q, k), l, 0.3, seed + i * 7); }
    b.grid(m.parts.mound, range(-w / 2, w / 2, hi ? 10 : 2), range(d / 2, -d / 2, hi ? 6 : 2), (px, z) => ({ p: v3(px, 0.24 + (hi ? 0.05 * soft(px * 5 + 20, z * 5 + 20, seed) : 0.02), z), uv: [px, z], c: shade(0x8a6440, Math.floor(px * 4) + 9, 0.1) }));
    const n = hi ? 5 : 3;
    kinds.forEach((kind, row) => { for (let i = 0; i < n; i++) herb(t, v3(lerp(-w * 0.4, w * 0.4, i / (n - 1)), 0.26, lerp(-d * 0.3, d * 0.3, kinds.length > 1 ? row / (kinds.length - 1) : 0.5)), kind, seed + row * 40 + i * 6); });
  });
}
/** Heilpflanze: 0 Ringelblume, 1 Salbei, 2 Kamille, 3 Mohn, 4 Lavendel. */
function herb(t: UrzeitBuilder, at: V, kind: number, seed: number) {
  const { b, m, hi } = t, h = [0.26, 0.3, 0.3, 0.46, 0.4][kind], green = [0x7d9f3f, 0x9db48a, 0x86ab48, 0x7f9c62, 0x8ba57c][kind], bloom = [0xf09a28, 0x9a7ccc, 0xfdf6e2, 0xe0442e, 0x8a72d0][kind];
  if (!hi) { b.blob(m.plant, at.clone().add(v3(0, h * 0.4, 0)), 0.12, h * 0.5, 0.12, new THREE.Color(green), seed, 1, 0, 5, 4); b.blob(m.plant, at.clone().add(v3(0, h * 0.85, 0)), 0.09, 0.05, 0.09, new THREE.Color(bloom), seed, 1, 0, 5, 3); return; }
  for (let i = 0; i < 11; i++) { const a = i * 2.4, d = v3(Math.sin(a), 0.8 + hash01(seed + i) * 1.3, Math.cos(a)).normalize(); leaf(t, at, d, h * (0.6 + hash01(seed + i + 3) * 0.35), 0.06, v3(Math.sin(a) * -0.4, 1, Math.cos(a) * -0.4).normalize(), shade(green, seed + i, 0.14)); }
  for (let i = 0; i < 3; i++) {
    const a = seed + i * 2.1, p = at.clone().add(v3(Math.sin(a) * 0.08, h * (0.92 + hash01(seed + i) * 0.25), Math.cos(a) * 0.08));
    t.tube(m.plant, [at, p], 0.006, v3(1, 0, 0), new THREE.Color(green), { sides: 3 });
    if (kind === 1 || kind === 4) for (let k = 0; k < 4; k++) b.blob(m.plant, p.clone().add(v3(0, -k * 0.035, 0)), 0.02 + k * 0.004, 0.022, 0.02 + k * 0.004, shade(bloom, seed + k, 0.12), k, 1, 0.05, 5, 3);
    else { for (let k = 0; k < 6; k++) { const q = (k / 6) * TAU; t.blade(m.plant, p, v3(Math.sin(q), 0.25, Math.cos(q)).normalize(), 0.07, 0.05, v3(0, 1, 0), shade(bloom, seed + k, 0.08), 1, 1); } b.blob(m.plant, p.clone().add(v3(0, 0.006, 0)), 0.018, 0.013, 0.018, new THREE.Color(kind === 3 ? 0x3a2630 : 0xf3c23c), i, 1, 0, 6, 4); }
  }
}

/** Bienenkorb aus Strohwülsten auf einem Brett. */
export function skep(t: UrzeitBuilder, at: V, h: number, seed: number) {
  const { b, m, hi } = t, r = h * 0.44, n = 8;
  b.within(frame(at, 0), () => {
    const prof = hi ? range(0, n * 3, n * 3).map((i): [number, number] => { const k = i / (n * 3); return [Math.max(0.001, r * Math.pow(Math.cos(k * Math.PI * 0.5), 0.62)) + (k < 0.98 ? 0.014 * Math.abs(Math.sin((i / 3) * Math.PI)) : 0), k * h]; }) : [[r, 0], [r * 0.93, h * 0.45], [r * 0.6, h * 0.85], [0.001, h]] as Array<[number, number]>;
    b.grid(m.straw, range(0, TAU, hi ? 20 : 7), range(0, prof.length - 1, prof.length - 1), (a, k) => ({ p: pol(a, prof[k][0], prof[k][1]), uv: [prof[k][1] * 2.2, a * 0.35], c: shade(0xf0c878, seed, 0.06), s: hi && k % 3 === 0 ? 0.68 : 1 }), { closed: true });
    b.blob(m.stone, v3(0, h * 0.13, r * 0.98), 0.06, 0.045, 0.03, new THREE.Color(0x3a2616), 3, 1, 0, 8, 5);
    if (hi) for (let i = 0; i < 6; i++) b.blob(m.stone, v3((hash01(seed + i) - 0.5) * 0.6, h * (0.2 + hash01(seed + i + 9) * 0.8), r + 0.08 + hash01(seed + i + 4) * 0.3), 0.018, 0.013, 0.013, new THREE.Color(i % 2 ? 0xe8a822 : 0x4a3018), i, 1, 0, 6, 4);
  });
}

function buildYard(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  // Kochstelle: Dreibein, darin hängt der große Topf mit grünem Sud
  fireplace(t, FIRE, FIRE_R, 2700, 60);
  const top = FIRE.clone().setY(1.62);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.55, foot = pol(a, 0.78, -0.03).add(FIRE), d = top.clone().sub(foot).normalize(); log(x, foot, top.clone().addScaledVector(d, 0.2), 0.038, 0.028, POLE, 2710 + i, 0.012); }
  lashing(x, top, v3(0, 1, 0), 0.07, 2715, 6);
  pot(x, 'kumpf', 'band', FIRE.clone().setY(0.56), 0.5, 2716, { ry: 0.4 });
  b.within(frame(FIRE.clone().setY(0.56 + 0.42)), () => b.lathe(m.stone, [[0.27, 0], [0.001, 0.012]], hi ? 20 : 7, () => new THREE.Color(0x9fb648)));
  for (let i = 0; i < 3; i++) t.tube(m.rope, [pol((i / 3) * TAU + 1.6, 0.27, 1.04).add(FIRE), top.clone().add(v3(0, -0.04, 0))], 0.012, v3(1, 0, 0), new THREE.Color(0xd8b684), { sides: 4 });
  seat(t, v3(1.42, 0, 3.55), -0.9, 0.9, 0.16, 2720);
  // Rechts: Kräuterbeete, hinten Büsche
  herbBed(t, x, v3(2.98, 0, 0.95), 0.12, 1.5, 0.85, 2740, [0, 1]);
  herbBed(t, x, v3(3.15, 0, -0.35), -0.08, 1.4, 0.8, 2780, [3, 2]);
  herbBed(t, x, v3(3.0, 0, -1.6), -0.25, 1.3, 0.75, 2820, [4]);
  bush(t, v3(2.55, 0, -2.95), 0.55, 0.8, 2850, { leaves: hi ? 420 : 0, fruit: [0xc83a3a] });
  // Links: Trockengestell mit Bündeln, darunter Körbe
  b.within(frame(v3(-3.35, 0, 1.55), 1.1), () => {
    for (const s of [-1, 1]) { for (const z of [-1, 1]) log(x, v3(s * 0.92, -0.04, z * 0.32), v3(s * 0.92, 1.72, -z * 0.07), 0.042, 0.035, POLE, 2870 + s + z * 3, 0.01); lashing(x, v3(s * 0.92, 1.56, 0), v3(1, 0, 0), 0.075, 2876 + s, 5); }
    for (const [i, y] of [1.56, 0.95].entries()) log(x, v3(-1.12, y, i ? 0.13 : 0), v3(1.12, y, i ? 0.13 : 0), 0.036, 0.033, POLE, 2880 + i, 0.01, 'both');
    for (let i = 0; i < (hi ? 8 : 4); i++) bundle(t, v3(lerp(-0.78, 0.78, i / (hi ? 7 : 3)), 1.48, 0.02), 0.4 + hash01(i + 7) * 0.12, 2890 + i * 7, i + 2);
  });
  b.within(frame(v3(-3.0, 0.01, 0.55), 0.4), () => { basket(t, 0.22, 0.3, 2900, false, 0x7f9f48, false); if (hi) for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26); leaf(t, pol(a, q * 0.16, 0.27), v3(Math.sin(a) * q, 0.8, Math.cos(a) * q).normalize(), 0.17, 0.06, v3(0, 1, 0.3).normalize(), shade(0x86a84c, i, 0.2)); } });
  // Bienenkörbe an der linken Seite
  b.block(m.wood, -3.72, 0.36, -0.95, 0.5, 0.07, 1.62, shade(SPLIT, 3), 'z', 0.1);
  for (const z of [-1.6, -0.3]) log(x, v3(-3.72, -0.04, z), v3(-3.72, 0.33, z), 0.09, 0.085, POLE, 2920 + z, 0.01);
  for (const [i, z] of [-1.42, -0.92, -0.42].entries()) b.within(frame(v3(-3.72, 0.4, z), -Math.PI / 2), () => skep(t, v3(0, 0, 0), 0.5, 2930 + i * 11));
  // Mörser, Krüge, Beutel
  b.within(frame(v3(-0.75, 0, 2.95)), () => { b.lathe(m.stone, [[0.16, 0], [0.12, 0.1], [0.2, 0.22], [0.22, 0.34], [0.17, 0.34], [0.12, 0.22], [0.001, 0.2]], hi ? 22 : 7, (a) => shade(0xd8c8ae, Math.floor(a * 3), 0.05)); log(x, v3(0.02, 0.2, 0), v3(0.13, 0.66, 0.05), 0.035, 0.045, POLE, 2960, 0.005, 'both'); });
  pot(x, 'amphora', 'cream', v3(2.12, 0.01, 1.92), 0.82, 2970, { handles: 2 }); pot(x, 'jar', 'wave', v3(-2.2, 0.01, 2.65), 0.56, 2971); pot(x, 'jug', 'red', v3(-1.68, 0.01, 2.8), 0.42, 2972, { handles: 1 }); pot(x, 'jar', 'band', v3(2.6, 0.01, 1.95), 0.5, 2973);
  pouch(t, v3(-1.3, 0.01, 2.35), 0.3, 2975, 0xe2b57c);
  signPole(t, SIGN, SIGN_H, 2980, () => { pot(x, 'bowl', 'cream', v3(0, 0.02, 0), 0.2, 2981); if (hi) for (let i = 0; i < 24; i++) { const a = i * 2.4; leaf(t, v3(0, 0.16, 0), v3(Math.sin(a) * 0.7, 1.1, Math.cos(a) * 0.7).normalize(), 0.42, 0.13, v3(Math.sin(a) * -0.4, 0.6, Math.cos(a) * -0.4).normalize(), shade(0x7fa545, i, 0.18)); } else b.blob(m.plant, v3(0, 0.36, 0), 0.24, 0.2, 0.24, new THREE.Color(0x7fa545), 3, 1, 0, 7, 5); });
  TORCHES.forEach((p, i) => torch(t, p, 2990 + i * 5));
}

/** Eine Fassung der Heilerhütte; Banner und Flammen sind eigene, bewegte Gruppen. */
export function heilerhuetteModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far), x = jung(t);
  t.stones = [9, 6];
  yard(t, R, rim, (px, z, c) => { c.lerp(new THREE.Color(0xe2c794), 0.4 * Math.exp(-Math.pow((px + 0.2) / 0.7, 2)) * smoothstep(z, 1.5, 3)).lerp(new THREE.Color(0xb9aa98), 0.6 * Math.exp(-Math.pow((Math.hypot(px - FIRE.x, z - FIRE.z) - 0.45) / 0.35, 2))); });
  buildHut(t, x);
  buildHall(t, x);
  buildYard(t, x);
  dressYard(t, R, rim, 70, 90, (px, z) => Math.hypot(px - HUT.x, z - HUT.z) > 3.1 && !(px > 2.1 && z < 1.6 && z > -2.2) && z < 3.6 && !(px < -3.3 && z < 0));
  const g = t.b.build([m.soil, m.ember, x.m.ember]), q = new UrzeitBuilder(m, !far, far);
  banner(q, 0.8, 1.15, { ground: 0xf4e8cc, motif: 'leaf', ink: GREEN, trim: GREEN }, 2995);
  const o = q.b.build();
  o.name = 'banner';
  o.position.copy(SIGN).add(v3(0, SIGN_H - 0.5, 0.15));
  g.add(o);
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

/** Heilerhütte fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. */
export function buildHeilerhuette(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'heilerhuette-1', (far) => heilerhuetteModel(kit, far), 58);
  live(model);
  g.add(model);
  anims.push((t) => {
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    TORCHES.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  addCampfireFlames(g, daylight, anims, { x: FIRE.x, y: 0.09, z: FIRE.z, radius: FIRE_R * 0.7, height: 0.55, dayOpacity: 1, nightOpacity: 1, seed: 2700, light: true, lightIntensity: 7, lightRange: 8, lightDecay: 1.6, halo: true, haloScale: 0.8, haloOpacity: 0.32 });
  addSoftSmoke(g, daylight, anims, FIRE.clone().setY(1.12), { opacity: 0.26, size: 0.5 });
  addSoftSmoke(g, daylight, anims, HUT.clone().add(v3(0.3, RIDGE_Y, 0)), { opacity: 0.12, size: 0.6 });
  torchGlow(g, kit, daylight, TORCHES);
  return g;
}
