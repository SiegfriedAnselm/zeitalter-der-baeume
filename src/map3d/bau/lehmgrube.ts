// Lehmgrube (Epoche 2, r_clay): eine weiche, in Stufen gestochene Grube mit farbigen Schichten – dunkler Humus, Ocker, rotbrauner und unten
// nasser, graublauer Lehm mit Pfützen und Schilf. Ein Bohlensteg führt hinunter, ein Schwingbaum mit Steingewicht hebt den Lehmkorb.
// Oben: Tretkuhle mit Stroh, Ziegel in Reihen in der Sonne, Trockenschuppen, Krüge am Tragjoch und ein Brett mit Lehmfiguren.
// Alles in Metern (Fußabdruck 9,4 m), Vorderseite +Z, Grubensohle bei y = −2,3.
import * as THREE from 'three';
import { landHole } from '../boden';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { ladder, rope } from './fels';
import { jung, lashing, log, OCHRE as RED, POLE, pot, SPLIT, thatch, WET_CLAY, wattle, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, flicker, torch, torchFlames } from './krieger';
import { torchGlow } from './lager';
import { litter, still, waterYoke } from './landbau';
import { bush, fir, reeds } from './natur';
import { frame, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { basket, boulder, dressYard, OCHRE, paint, peeled, seat, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

const R = 9.4;
const rim = (a: number) => 9.05 + 0.2 * Math.sin(a * 4 + 2) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 701) - 0.5) * 0.6;
/** Mitte der Grube, Sohle, Radius des Lochs im Gelände. */
const C = v3(0.2, 0, -0.9), FLOOR = -2.3, HOLE = 6.15;
const at = (a: number, r: number, y = 0) => pol(a, r, y).add(C);
const turn = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
/** Ausbuchtungen der Grube: überall dort, wo zuletzt gestochen wurde. */
const bay = (a: number) => 0.34 * Math.sin(a * 2 + 0.7) + 0.24 * Math.sin(a * 5 + 1.9) + 0.12 * Math.sin(a * 9);

// Steg: gerade Rampe von vorn links
const RA = -0.3, RD = pol(RA, 1, 0), RS = v3(RD.z, 0, -RD.x), R0 = 1.9, R1 = 6.1, RW = 0.62;
const ramp = (x: number, z: number): [number, number] => { const p = v3(x - C.x, 0, z - C.z); return [p.dot(RD), p.dot(RS)]; };
const rampY = (s: number) => FLOOR * (1 - clamp((s - R0) / (R1 - R0), 0, 1));
const onRamp = (s: number, q: number, up = 0) => C.clone().addScaledVector(RD, s).addScaledVector(RS, q).setY(rampY(s) + up);

/** Kanten der Stufen: Radius und Höhe davor/dahinter. */
const STEPS: Array<[r: number, low: number, high: number]> = [[2.75, FLOOR, -1.52], [3.95, -1.52, -0.78], [5.05, -0.78, 0]];
/** Höhe der Grube bei Winkel `a`, Abstand `r` (ohne Rampe). */
function pitY(a: number, r: number): number {
  let y = FLOOR;
  STEPS.forEach(([r0, low, high], i) => { const w = r0 + bay(a + i * 0.5) * (0.75 + i * 0.12); y += (high - low) * smoothstep(r, w - 0.02, w + 0.22); });
  return y;
}
/** Oberkante der Grube bei Winkel `a`. */
const lip = (a: number) => STEPS[2][0] + bay(a + 1) * 0.99 + 0.24;
/** Aushub: flacher, bewachsener Wall hinter der Grube. */
const bank = (a: number, r: number) => { const g = turn(a), p = at(a, r); return (1.15 + 0.35 * Math.sin(a * 5)) * smoothstep(g, 1.75, 2.35) * smoothstep(r, 5.7, 6.7) * (1 - smoothstep(r, 6.9, 8.5)) * smoothstep(R - 0.3 - Math.hypot(p.x, p.z), 0, 1); };

const HUMUS = new THREE.Color(0x8a6844), YELLOW = new THREE.Color(0xe2b064), RUST = new THREE.Color(0xc58a5c), GREY = new THREE.Color(0xb3a895), PALE = new THREE.Color(0xf0cd92);
function layer(y: number, n: number): THREE.Color {
  const q = y + (n - 0.5) * 0.16;
  return HUMUS.clone().lerp(YELLOW, smoothstep(-q, 0.2, 0.27)).lerp(PALE, smoothstep(-q, 0.66, 0.7) * (1 - smoothstep(-q, 0.8, 0.84))).lerp(RUST, smoothstep(-q, 0.94, 1.06)).lerp(GREY, smoothstep(-q, 1.55, 1.68));
}

function buildPit(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, clay = hi ? x.m.daub : m.stone;
  const height = (a: number, r: number) => {
    const p = at(a, r), [s, q] = ramp(p.x, p.z), y = pitY(a, r), k = s > 0 ? 1 - smoothstep(Math.abs(q), RW + 0.1, RW + 0.45) : 0;
    return lerp(y, Math.min(rampY(s) - 0.03, 0), k);
  };
  const rs = hi ? [0.001, 0.8, 1.6, ...range(2.1, 5.9, 38), 6.2] : [0.001, 1.8, 2.4, 2.95, 3.6, 4.15, 4.8, 5.4, 6.2];
  b.grid(clay, range(0, TAU, hi ? 132 : 32), rs, (a, r) => {
    const p = at(a, r), y = height(a, r), n = soft(p.x * 1.3 + 40, p.z * 1.3 + 40, 702), f = soft(p.x * 5 + 40, p.z * 5 + y * 4 + 40, 703), wall = hi ? clamp((height(a, r + 0.09) - height(a, r - 0.09)) * 2.2, 0, 1) : 0;
    // Spatenstiche: senkrechte Rillen in den Wänden
    const cut = wall * Math.abs(Math.sin(a * r * 8 + Math.floor(y * 3) * 1.7)), c = layer(y - (wall > 0.2 ? 0 : 0.12), n);
    c.multiplyScalar(0.92 + 0.2 * f - 0.16 * cut);
    if (y > -0.03) c.lerp(new THREE.Color(0xb58a5a), 0.75);
    const q = at(a, r - cut * 0.07 * (hi ? 1 : 0));
    return { p: q.setY(y - 0.02 * smoothstep(y, -0.2, 0) - 0.09 * smoothstep(r, lip(a) + 0.05, lip(a) + 0.2) + (hi ? (f - 0.5) * 0.09 * smoothstep(-y, 0, 0.2) : 0) + 0.012), uv: [p.x * 0.7, p.z * 0.7 + y * 0.8], c };
  }, { closed: true, flip: true });
  // Rand und Wall
  const grass = new THREE.Color(0x86a04c), lush = new THREE.Color(0x9ab356), earth = new THREE.Color(0xbd945f);
  b.grid(m.parts.mound, range(0, TAU, hi ? 96 : 32), hi ? [5.75, 5.8, 5.95, 6.1, ...range(6.25, 9.0, 12)] : [5.75, 5.8, 6.7, 7.4, 9.0], (a, r1) => {
    const r = r1 < 5.76 ? lip(a) + 0.03 : lerp(lip(a) - 0.02, r1, smoothstep(r1, 5.8, 6.7)), dir = pol(a, 1, 0), dot = dir.dot(C), max = R - 0.06, reach = -dot + Math.sqrt(dot * dot + max * max - C.lengthSq()), rr = Math.min(r, reach), p = at(a, rr), h = bank(a, rr), n = soft(p.x * 1.4 + 40, p.z * 1.4 + 40, 704), f = soft(p.x * 4 + 40, p.z * 4 + 40, 705), [s, q] = ramp(p.x, p.z);
    const cut = s > 0 && s < R1 ? 1 - smoothstep(Math.abs(q), RW + 0.1, RW + 0.5) : 0;
    const flat = r1 < 5.76 ? -0.3 : (h > 0.02 ? h + (f - 0.5) * 0.14 * smoothstep(h, 0, 0.3) : 0.013 - 0.09 * smoothstep(rr, 6.3, 7.3));
    return { p: p.setY(lerp(flat, Math.min(flat, rampY(s) - 0.05), cut)), uv: [p.x * 0.7, p.z * 0.7], c: earth.clone().lerp(YELLOW, 0.35 * f).lerp(n > 0.5 ? lush : grass, smoothstep(h, 0.15, 0.6) * (0.45 + 0.55 * smoothstep(rr + n, 6.6, 7.4))) };
  }, { closed: true, flip: true });
  // Nasse Stellen: glänzender Lehm, darin Wasser und Schilf
  const pool = (cx: number, cz: number, rx: number, rz: number, y: number, mat: THREE.Material, c: number, seed: number) => b.grid(mat, range(0, TAU, hi ? 28 : 8), [0.001, 1], (a, k) => ({ p: v3(cx + Math.sin(a) * k * rx * (1 + 0.16 * Math.sin(a * 3 + seed)), y, cz + Math.cos(a) * k * rz * (1 + 0.14 * Math.sin(a * 2 + seed))), uv: [cx + Math.sin(a) * k, Math.cos(a) * k], c: new THREE.Color(c) }), { closed: true, flip: true });
  pool(1.35, -2.05, 1.15, 0.9, FLOOR + 0.055, hi ? x.m.wet : m.stone, 0x8c8474, 1); pool(1.4, -2.1, 0.92, 0.68, FLOOR + 0.075, still(t), 0x74867c, 1);
  pool(-1.2, -0.7, 0.62, 0.42, FLOOR + 0.06, hi ? x.m.wet : m.stone, 0x90887a, 3);
  reeds(t, 34, (i) => { const a = 0.4 + hash01(i + 706) * 2.6, k = 0.85 + hash01(i + 806) * 0.3; return v3(1.4 + Math.sin(a) * k * 1.0, FLOOR + 0.03, -2.1 + Math.cos(a) * k * 0.78); }, 1.25, 70600);
  // Gestochene Lehmbrocken auf den Stufen und unten
  const lump = (p: V, r: number, c: THREE.Color, s: number) => b.within(frame(p, hash01(s) * TAU), () => b.blob(clay, v3(0, r * 0.55, 0), r * 1.15, r * 0.72, r * 0.9, c.clone().multiplyScalar(0.95 + 0.2 * hash01(s + 1)), s, 0.62, hi ? 0.1 : 0, hi ? 11 : 6, hi ? 7 : 4));
  for (let i = 0; i < 26; i++) { const s = 70700 + i * 4, j = i % 3, a = 0.7 + hash01(s) * (TAU - 1.7), p = at(a, [2.0, 3.3, 4.5][j] + (j ? bay(a + (j - 1) * 0.5) * (0.63 + j * 0.12) + bay(a + j * 0.5) * (0.75 + j * 0.12) : 2 * bay(a) * 0.75) * 0.5 + (hash01(s + 1) - 0.5) * 0.16), y = height(a, Math.hypot(p.x - C.x, p.z - C.z)); lump(p.setY(y - 0.03), 0.13 + hash01(s + 2) * 0.12, layer(y - 0.1, 0.5), s); }
  for (let i = 0; i < 15; i++) { const k = i / 15, a = i * 2.4; lump(v3(-0.75 + Math.sin(a) * Math.sqrt(k) * 0.62, FLOOR + 0.02 + (1 - k) * 0.42, 1.05 + Math.cos(a) * Math.sqrt(k) * 0.55), 0.2, i % 3 ? GREY : RUST, 70850 + i); }
  // Steg aus Bohlen mit Trittleisten, auf Querhölzern
  for (const s of [2.2, 3.4, 4.6, 5.8]) log(x, onRamp(s, -0.85, 0.05), onRamp(s, 0.85, 0.05), 0.07, 0.065, POLE, 70900 + s, 0.01, 'both');
  for (let i = 0; i < 4; i++) b.beam(m.wood, onRamp(R0 - 0.1 - hash01(i) * 0.15, -0.45 + i * 0.3, 0.13), onRamp(R1 + 0.25 + hash01(i + 5) * 0.2, -0.45 + i * 0.3, 0.13), 0.26, 0.055, shade(SPLIT, i + 71, 0.14), { bevel: 0.12 });
  for (let s = R0 + 0.3; s < R1; s += hi ? 0.36 : 0.72) b.beam(m.wood, onRamp(s, -0.6, 0.18), onRamp(s, 0.6, 0.18), 0.055, 0.04, shade(POLE, Math.round(s * 10), 0.12), { bevel: 0.15 });
  // Spaten, Körbe, Leiter zur oberen Stufe
  const spade = (p: V, q: V, n: V, s: number) => { const d = q.clone().sub(p).normalize(); t.log(p, q, 0.024, 0.022, { mat: m.wood, tint: peeled(s), seed: s, seg: 8, rings: 4 }); b.beam(m.wood, q.clone().addScaledVector(d, -0.05), q.clone().addScaledVector(d, 0.4), 0.2, 0.035, peeled(s + 1), { up: n, w1: 0.15, h1: 0.014, bevel: 0.1 }); const e = v3(0, 0, 0).crossVectors(d, n).normalize(); t.log(p.clone().addScaledVector(e, -0.11), p.clone().addScaledVector(e, 0.11), 0.022, 0.022, { mat: m.wood, tint: peeled(s + 2), seed: s + 2, seg: 7, rings: 2 }); };
  spade(v3(0.35, FLOOR + 1.25, 0.9), v3(0.55, FLOOR + 0.2, 0.75), v3(0, 0, 1), 71000);
  { const a = 2.2, r = 3.35 + bay(a) * 0.6; spade(at(a, r, -0.42), at(a, r + 0.25, -1.28), v3(-Math.sin(a), 0, -Math.cos(a)), 71010); }
  { const a = -2.0; spade(at(a, 4.45, 0.42), at(a, 4.5, -0.6), v3(-Math.sin(a), 0, -Math.cos(a)), 71020); }
  for (const [i, [px, py, pz]] of ([[0.05, FLOOR, 1.55], [2.55, FLOOR, -0.4], [-3.1, -1.52, -1.3]] as const).entries()) b.within(frame(v3(px, py + 0.02, pz), i), () => { basket(t, 0.3, 0.34, 71030 + i, false, 0xb3a895, false); if (hi) for (let e = 0; e < 7; e++) b.blob(clay, pol(e * 2.4, Math.sqrt(e / 7) * 0.19, 0.34 + (e < 2 ? 0.07 : 0)), 0.11, 0.08, 0.1, (i === 2 ? RUST : GREY).clone().multiplyScalar(1 + hash01(e) * 0.12), e, 0.75, 0.08, 8, 5); });
  const L = 1.75; ladder(t, x, at(L, 1.95, FLOOR), at(L, 2.95 + bay(L) * 0.7, -0.95), v3(Math.cos(L), 0, -Math.sin(L)), 71050);
  // Handabdrücke in der hellen Schicht, ein Gruß der Lehmstecher
  if (hi) for (let i = 0; i < 5; i++) { const a = Math.PI - 0.5 + i * 0.13, q = at(a, 4.96 + bay(a + 1) * 0.99); paint(t, 'hand', 0.36, (px, y) => q.clone().add(v3(-Math.cos(a) * px, -0.34 + y * 0.95 + (i % 2) * 0.05, Math.sin(a) * px)).addScaledVector(pol(a, 1, 0), 0.05 + y * 0.26), () => pol(a, -1, 0.3).normalize(), i % 2 ? 0xf6ead0 : OCHRE); }
}

// ── Oben am Rand ────────────────────────────────────

const SA = 1.3, POST = at(SA, 6.75), ARM_IN = 5.1, ARM_OUT = 1.75, ARM_Y = 3.05;
/** Richtung vom Pfosten zur Grube. */
const ARM = pol(SA, -1, 0), SWING = Math.atan2(-ARM.z, ARM.x);
const KUHLE = v3(4.6, 0, 6.1), SIGN = v3(1.9, 0, 8.1), TORCHES = [at(RA - 0.21, 7.3), at(RA + 0.2, 7.3)], SHED = frame(v3(-6.3, 0, 3.6), 1.05);

function brick(t: UrzeitBuilder, x: Ctx, px: number, y: number, z: number, s: number, dry = 0.5, ry = 0) {
  t.b.within(frame(v3(px, y, z), ry + (hash01(s) - 0.5) * 0.12), () => t.b.block(t.hi ? x.m.daub : t.m.stone, 0, 0.07, 0, 0.34, 0.14, 0.18, new THREE.Color(0xb98a60).lerp(new THREE.Color(0xf0c890), dry).multiplyScalar(0.92 + hash01(s + 1) * 0.16), 'x', 0.09));
}

function buildRim(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, clay = hi ? x.m.daub : m.stone, side = v3(ARM.z, 0, -ARM.x);
  // Schwingbaum: gegabelter Pfosten mit Streben
  for (const s of [-1, 1]) {
    log(x, POST.clone().addScaledVector(side, s * 0.42).setY(-0.05), POST.clone().addScaledVector(side, s * 0.14).setY(ARM_Y + 0.35), 0.12, 0.09, POLE, 71100 + s, 0.012);
    log(x, POST.clone().addScaledVector(side, s * 0.5).addScaledVector(ARM, -1.1).setY(-0.05), POST.clone().addScaledVector(side, s * 0.2).setY(ARM_Y * 0.72), 0.075, 0.065, POLE, 71103 + s, 0.012);
    for (let i = 0; i < 4; i++) t.pebble(pol(i * 1.57 + s, 0.2, 0.05).add(POST).addScaledVector(side, s * 0.42), 0.14, 0.11, 0.13, 71110 + i + s * 4);
  }
  log(x, POST.clone().addScaledVector(side, -0.36).setY(ARM_Y), POST.clone().addScaledVector(side, 0.36).setY(ARM_Y), 0.05, 0.05, SPLIT, 71120, 0, 'both');
  log(x, POST.clone().addScaledVector(side, -0.45).setY(1.2), POST.clone().addScaledVector(side, 0.45).setY(1.2), 0.045, 0.04, POLE, 71121, 0, 'both');
  for (const s of [-1, 1]) lashing(x, POST.clone().addScaledVector(side, s * 0.17).setY(ARM_Y - 0.02), side, 0.11, 71122 + s, 4);
  // Tretkuhle: nasser Lehm mit Stroh und Fußspuren hinter niedrigem Flechtrand
  b.within(frame(KUHLE), () => {
    b.grid(hi ? x.m.wet : m.stone, range(0, TAU, hi ? 48 : 10), hi ? range(0.001, 1.22, 12) : [0.001, 1.22], (a, r) => { const p = pol(a, r, 0), n = soft(p.x * 4 + 20, p.z * 4 + 20, 706), step = Math.max(...range(0, 6, 6).map((i) => 1 - smoothstep(Math.hypot((p.x - Math.sin(i * 0.95) * 0.65) * 1.6, p.z - Math.cos(i * 0.95) * 0.65), 0.08, 0.2))); return { p: p.setY(0.16 + (n - 0.5) * 0.1 - step * 0.07), uv: [p.x, p.z], c: new THREE.Color(WET_CLAY).lerp(RUST, 0.45 * n).multiplyScalar(1.12 - step * 0.2) }; }, { closed: true, flip: true });
    const ring = (s: number, y: number, off: number) => pol(s / 1.28, 1.28 + off, y);
    if (hi) wattle(x, ring, 0, 1.28 * TAU, 0, 0.3, 0.26, 0.022, 71200); else b.lathe(m.wood, [[1.32, 0], [1.32, 0.32], [1.24, 0.32], [1.24, 0.1]], 18, () => new THREE.Color(0xb58a58));
    litter(t, x, 70, (i) => pol(i * 2.4, Math.sqrt(hash01(i + 707)) * 1.1, 0.17), 71250, 0.22);
  });
  b.within(frame(v3(6.35, 0, 4.7)), () => { for (let i = 0; i < 14; i++) { const k = i / 14; b.within(frame(pol(i * 2.4, Math.sqrt(k) * 0.55, (1 - k) * 0.36), i), () => b.blob(clay, v3(0, 0.12, 0), 0.24, 0.15, 0.19, (i % 3 ? YELLOW : RUST).clone().multiplyScalar(0.92 + hash01(i) * 0.2), i, 0.62, hi ? 0.09 : 0, hi ? 11 : 6, hi ? 7 : 4)); } });
  // Ziegel trocknen in der Sonne, daneben die Holzform
  const box = (ry: number, p: V, nx: number, nz: number, dry: number, seed: number) => b.within(frame(p, ry), () => { for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) if (hash01(seed + i * 7 + k) > 0.06) brick(t, x, (i - (nx - 1) / 2) * 0.44, 0.02, (k - (nz - 1) / 2) * 0.29, seed + i * 7 + k, dry + (i / nx) * 0.35); });
  box(0.22, v3(-0.35, 0, 7.45), 5, 4, 0.35, 71300);
  b.within(frame(v3(1.05, 0.02, 6.55), 0.4), () => {
    for (const s of [-1, 1]) b.block(m.wood, 0, 0.09, s * 0.14, 0.72, 0.16, 0.035, peeled(71340 + s), 'x', 0.1);
    for (const px of [-0.2, 0.2]) b.block(m.wood, px, 0.09, 0, 0.035, 0.15, 0.27, peeled(71343 + px), 'z', 0.1);
    b.block(clay, 0, 0.07, 0, 0.36, 0.12, 0.24, new THREE.Color(0xa87c54), 'x', 0);
  });
  // Trockenschuppen: Pultdach aus Stroh, darunter Regale voller Ziegel und Krüge
  b.within(SHED, () => {
    const W = 1.75;
    for (const s of [-1, 0, 1]) { log(x, v3(s * W, -0.05, 0.8), v3(s * W, 2.35, 0.8), 0.095, 0.08, POLE, 71400 + s, 0.012); log(x, v3(s * W, -0.05, -0.85), v3(s * W, 1.55, -0.85), 0.09, 0.08, POLE, 71404 + s, 0.012); lashing(x, v3(s * W, 2.3, 0.8), v3(1, 0, 0), 0.12, 71408 + s, 5); log(x, v3(s * W, 1.42, -1.15), v3(s * W, 2.62, 1.2), 0.055, 0.05, POLE, 71412 + s, 0.01, 'both'); }
    log(x, v3(-W - 0.3, 2.36, 0.8), v3(W + 0.3, 2.38, 0.8), 0.08, 0.074, POLE, 71420, 0.012, 'both'); log(x, v3(-W - 0.3, 1.55, -0.85), v3(W + 0.3, 1.53, -0.85), 0.075, 0.07, POLE, 71421, 0.012, 'both');
    thatch(x, (s, k) => v3(2.2 - s, lerp(1.36, 2.72, k) + 0.05 * Math.sin((s / 4.4) * Math.PI) * -1, lerp(-1.4, 1.3, k)), { S: 4.4, closed: false, courses: 6, run: 3.0, thick: 0.17, seed: 71430, density: 0.42, cell: 0.25 });
    for (const [y, z0, z1] of [[0.42, -0.7, 0.35], [0.98, -0.7, 0.15]] as const) {
      for (const s of [-1, 0, 1]) log(x, v3(s * W * 0.98, y - 0.06, z0 - 0.1), v3(s * W * 0.98, y - 0.06, 0.85), 0.045, 0.042, POLE, 71440 + s + y * 10, 0.008, 'both');
      for (let i = 0; i < 4; i++) b.block(m.wood, 0, y, lerp(z0, z1, i / 3), W * 2.1, 0.045, 0.2, shade(SPLIT, i + y * 20, 0.14), 'x', 0.12);
    }
    for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) for (let j = 0; j < (i < 4 ? 2 : 1); j++) brick(t, x, -1.5 + i * 0.385, 0.45 + j * 0.15, -0.45 + k * 0.45, 71460 + i * 5 + k + j * 60, 0.85, Math.PI / 2);
    for (let i = 0; i < 4; i++) pot(x, (['jar', 'kumpf', 'jug', 'beaker'] as const)[i], (['raw', 'raw', 'plain', 'raw'] as const)[i], v3(-1.3 + i * 0.5, 1.01, -0.3), [0.4, 0.3, 0.38, 0.28][i], 71520 + i, { handles: i % 2 ? 0 : 2 });
    for (let i = 0; i < 4; i++) brick(t, x, 0.75 + (i % 2) * 0.4, 1.01 + Math.floor(i / 2) * 0.15, -0.3, 71530 + i, 0.95);
    // Krug und Schale am Boden
    pot(x, 'amphora', 'band', v3(-1.15, 0, 1.25), 0.85, 71540, { handles: 2 });
  });
  // Brett mit Lehmfiguren: Ziege, Rind, Frau, Schälchen
  b.within(frame(v3(-3.6, 0, 6.6), -0.35), () => {
    for (const s of [-1, 1]) log(x, v3(s * 0.55, 0, 0), v3(s * 0.55, 0.42, 0), 0.13, 0.12, POLE, 71600 + s, 0, 'end');
    b.block(m.wood, 0, 0.46, 0, 1.6, 0.07, 0.4, shade(SPLIT, 73, 0.1), 'x', 0.12);
    const c = new THREE.Color(0xd2925c);
    for (const [px, k] of [[-0.55, 1], [-0.12, 1.2]] as const) { const y = 0.5, B = (dx: number, dy: number, dz: number, sx: number, sy: number, sz: number) => b.blob(clay, v3(px + dx * k, y + dy * k, dz * k), sx * k, sy * k, sz * k, c, px * 99, 1, 0.02, 10, 7); B(0, 0.13, 0, 0.12, 0.065, 0.06); B(0.12, 0.2, 0, 0.06, 0.045, 0.04); if (hi) { for (const lx of [-0.07, 0.07]) for (const lz of [-0.035, 0.035]) b.beam(clay, v3(px + lx * k, y, lz * k), v3(px + lx * k, y + 0.12 * k, lz * k), 0.03, 0.03, c); for (const s of [-1, 1]) t.tube(clay, range(0, 1, 5).map((q) => v3(px + (0.11 - q * 0.08) * k, y + (0.24 + 0.1 * Math.sin(q * 2.4)) * k, s * (0.02 + q * 0.05) * k)), (q) => 0.012 * k * (1 - q * 0.7), v3(1, 0, 0), c, { sides: 5 }); } }
    b.within(frame(v3(0.28, 0.5, 0)), () => { b.lathe(clay, [[0.05, 0], [0.085, 0.06], [0.09, 0.12], [0.05, 0.2], [0.075, 0.26], [0.03, 0.33], [0.042, 0.37], [0.045, 0.41], [0.001, 0.45]], 16, () => c); });
    pot(x, 'bowl', 'raw', v3(0.6, 0.5, 0.02), 0.09, 71620);
  });
  waterYoke(t, x, v3(3.0, 0, 7.5), 0.3, 71700);
  seat(t, v3(6.7, 0, 2.9), 1.9, 1.3, 0.19, 71710);
  // Grün: Büsche und Tannen auf dem Wall
  fir(t, at(Math.PI - 0.42, 7.1, bank(Math.PI - 0.42, 7.1) - 0.1), 3.3, 1.1, 71800); fir(t, at(Math.PI + 0.62, 7.3, bank(Math.PI + 0.62, 7.3) - 0.1), 2.6, 0.9, 71850);
  for (const [i, [a, r, w, h]] of ([[2.15, 7.4, 0.7, 0.85], [-2.05, 7.2, 0.65, 0.8], [3.0, 7.0, 0.6, 0.7], [-2.85, 7.3, 0.5, 0.6]] as const).entries()) bush(t, at(a, r, bank(a, r) - 0.08), w, h, 71900 + i * 40, { leaves: hi ? 300 : 0, fruit: i === 1 ? [0xd0303a] : undefined, fruits: 10 });
  for (let i = 0; i < 120; i += hi ? 1 : 6) { const s = 72000 + i * 3, a = 1.8 + hash01(s) * (TAU - 3.6), r = 6.2 + hash01(s + 1) * 2.0, p = at(a, r, bank(a, r) - 0.03), f = hash01(s + 2); if (Math.hypot(p.x, p.z) < R - 0.25) b.within(frame(v3(0, p.y, 0)), () => tuft(b, m.parts, p.x, p.z, 0.18 + hash01(s) * 0.16, i * 7, f > 0.9 ? 0xf2c33c : f > 0.8 ? 0xfaf4e4 : undefined)); }
  boulder(t, v3(-7.7, 0.2, 0.6), 0.55, 0.42, 0.5, 72400, { moss: 0.8 }); boulder(t, v3(-1.9, 0.15, 8.4), 0.4, 0.3, 0.36, 72401, { moss: 0.5 });
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(3.3), 0.08, 0.06, POLE, 72410, 0.01);
  for (let i = 0; i < 6; i++) t.pebble(pol(i * 1.05, 0.2, 0.06).add(SIGN), 0.15, 0.11, 0.13, 72420 + i);
  TORCHES.forEach((p, i) => torch(t, p, 72430 + i * 5));
}

/** Eine Fassung der Lehmgrube; Schwingbaum, Korb, Banner und Flammen sind eigene, bewegte Gruppen. */
export function lehmgrubeModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far), x = jung(t);
  t.stones = [8, 5];
  yard(t, R, rim, (px, z, c) => { c.lerp(new THREE.Color(0xd8a262), 0.45 * (1 - smoothstep(Math.hypot(px - C.x, z - C.z), 5.8, 8.4))); }, 0.75, (px, z) => { const [s, q] = ramp(px, z); return smoothstep(Math.hypot(px - C.x, z - C.z), HOLE - 0.05, HOLE + 0.4) * (s > 0 && s < R1 ? smoothstep(Math.abs(q), 0.9, 1.25) : 1) * (z > 3 ? 1.6 : 1); });
  buildPit(t, x);
  buildRim(t, x);
  dressYard(t, R, rim, 110, 120, (px, z) => { const [s, q] = ramp(px, z), a = Math.atan2(px - C.x, z - C.z), r = Math.hypot(px - C.x, z - C.z); return r > HOLE + 0.4 && bank(a, r) < 0.02 && !(s > 0 && Math.abs(q) < 1.1) && Math.hypot(px, z) < R - 0.1; });
  const g = t.b.build([m.soil, m.ember]);
  const part = (name: string, p: V, fn: (q: UrzeitBuilder, y: Ctx) => void) => { const q = new UrzeitBuilder(m, !far, far); fn(q, jung(q)); const o = q.b.build(); o.name = name; o.position.copy(p); g.add(o); return o; };
  part('banner', SIGN.clone().add(v3(0, 3.05, 0.12)), (q) => banner(q, 0.9, 1.25, { ground: 0xe9d3a4, motif: 'spade', ink: 0x7a3a22, trim: RED }, 72500));
  // Baum in seiner eigenen Lage: +X zeigt zur Grube
  part('schwinge', POST.clone().setY(ARM_Y), (q, y) => {
    q.b.within(frame(v3(0, 0, 0), SWING), () => {
      log(y, v3(-ARM_OUT, 0.02, 0), v3(ARM_IN, 0.1, 0), 0.12, 0.05, POLE, 72600, 0.006, 'both');
      for (const e of [0, 1]) lashing(y, v3(-ARM_OUT + 0.35 + e * 0.5, 0.02, 0), v3(1, 0, 0), 0.125, 72610 + e, 5);
      boulder(q, v3(-ARM_OUT + 0.55, -0.5, 0), 0.42, 0.36, 0.38, 72620);
      for (const e of [0, 1]) rope(q, v3(-ARM_OUT + 0.35 + e * 0.5, 0.1, 0.05), v3(-ARM_OUT + 0.5 + e * 0.12, -0.85, 0.1), -0.02, 0.022, 72630 + e);
      q.coil(v3(ARM_IN - 0.12, 0.1, 0), v3(1, 0, 0), 0.06, 5, 0.02, 72640);
    });
  });
  part('korb', tip(0), (q) => {
    const L = 2.75;
    rope(q, v3(0, 0, 0), v3(0, -L + 0.75, 0), 0, 0.022, 72650);
    for (const e of range(0, 2, 2)) { const p = pol(e * 2.1, 0.3, -L + 0.34); rope(q, v3(0, -L + 0.77, 0), p, 0, 0.014, 72651 + e); }
    q.b.within(frame(v3(0, -L, 0)), () => { basket(q, 0.32, 0.36, 72660, false, 0xb3a895); if (hi(q)) for (let e = 0; e < 8; e++) q.b.blob(jung(q).m.daub, pol(e * 2.4, Math.sqrt(e / 8) * 0.2, 0.36 + (e < 3 ? 0.08 : 0)), 0.12, 0.08, 0.1, GREY.clone().multiplyScalar(1 + hash01(e) * 0.12), e, 0.75, 0.08, 9, 5); });
  });
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}
const hi = (q: UrzeitBuilder) => q.hi;
/** Spitze des Schwingbaums bei Neigung `k` (Bogenmaß, positiv = Spitze oben). */
const tip = (k: number) => POST.clone().addScaledVector(ARM, (ARM_IN - 0.12) * Math.cos(k)).setY(ARM_Y + 0.02 + (ARM_IN - 0.12) * Math.sin(k));

/** Lehmgrube fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle; das Gelände bekommt ein echtes Loch. */
export function buildLehmgrube(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'lehmgrube-1', (far) => lehmgrubeModel(kit, far), 58), hole = landHole(C, HOLE), axis = v3(0, 0, 0).crossVectors(ARM, v3(0, 1, 0)).normalize();
  live(model, hole);
  g.add(model, hole);
  anims.push((t) => {
    // Der Korb taucht langsam in die Grube und kommt wieder hoch
    const k = -0.02 + 0.13 * Math.sin(t * 0.42), sway = 0.04 * Math.sin(t * 1.3);
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    for (const f of model.parts('schwinge')) f.quaternion.setFromAxisAngle(axis, k);
    for (const f of model.parts('korb')) { f.position.copy(tip(k)); f.rotation.set(sway, 0.3 * Math.sin(t * 0.3), sway * 0.6); }
    TORCHES.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  torchGlow(g, kit, daylight, TORCHES);
  return g;
}
