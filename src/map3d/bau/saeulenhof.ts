// Hauptgebäude Stufe 4 (Epoche 4, k_hall): der Säulenhof um den Ahnenbaum. Aus dem Palast ist eine kleine Akropolis aus bemaltem Marmor geworden,
// gebaut wie der Tempel nebenan: auf einem Unterbau aus Quadern stehen vorn eine offene Torhalle, links und rechts lange Säulengänge und hinten
// der höhere Ratssaal. Sie fassen einen Hof ein, in dem der Baum wächst. Er ist jetzt 24 m hoch, trägt fünf Metallringe und einen neuen
// purpurnen Farbring, und man sieht seinen Stamm von vorn durch die Torhalle. Ratsfeuer und Spiralsteine der älteren Stufen stehen noch im Hof.
// Aus zwei Löwenköpfen im Unterbau läuft Wasser durch Becken und Rinne in einen Gully. Türen zu allen vier Straßen.
// Alles in echten Metern (Platz 12 m Radius), Vorderseite +Z = Süden.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { ancestorTree, fallingLeaves } from './ahnenbaum';
import { amphora, BAND, bench, blockRing, BLUE, column, cypress, figure, garland, GOLD, IVORY, lampStand, marble, offering, PAVING, RED } from './antike';
import { antikModel, axes, buildAntikYard, crown, drainChannel, drainWater, lionHead, paving, pool, spout, stoneBasin, stoneWall, type Antik, type AntikYard } from './antikhof';
import { addCirclingDoves } from './effekte';
import { poolMaterial, ribbon, waterMaterial } from './fliessen';
import { type BauKit } from './kit';
import { menhir } from './langhaus';
import { frame, pick, pol, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, fireEffects, fireplace, yard, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 11.3, P = 1.3; // Hofradius, Oberkante Unterbau
const C = v3(0, 0, -1.3); // Hausmitte = Baum
const X = 7.6, ZF = 5.75, ZB = -8.05; // Unterbau
const CX = 4.0, CZ0 = -4.85, CZ1 = 2.3; // offener Hof
const WING = { x: 5.7, hx: 1.7, z: -1.25, hz: 6.35, H: 3.5, k: 0.6 };
const GATE = { hx: 3.95, z: 3.95, hz: 1.68, H: 4.5, k: 0.75 };
const HALL = { hx: 3.95, z: -6.35, hz: 1.5, H: 6.0, k: 0.75 };
const STAIR = 3.15, TREADS = 5, CHEEK = v3(3.62, 0, 6.72);
const FIRE = v3(0, 0, 9.75), FIRE_R = 0.62;
const LAMPS = [v3(-CHEEK.x, P, 7.25), v3(CHEEK.x, P, 7.25)], LAMP_H = 1.25;
const MOUTH = v3(5.7, 0.98, ZF + 0.42), BASIN = v3(5.7, 0, 6.75), BASIN_R = 0.5, BASIN_H = 0.5;
const DRAIN = [v3(5.72, 0.12, 7.42), v3(5.5, 0.1, 7.95), v3(4.95, 0.08, 8.45)];
const rim = (a: number) => 10.7 + 0.3 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 501) - 0.5) * 0.9;

/** Unterbau aus drei Lagen Quadern mit Deckplatten, Treppen zu allen vier Straßen, Pflaster auf allen Böden. */
function buildPodium(a: Antik) {
  const { b, m } = a, zc = (ZF + ZB) / 2, hz = (ZF - ZB) / 2;
  b.within(frame(v3(0, 0, zc)), () => {
    for (const [i, [y0, y1, grow]] of ([[-0.05, 0.4, 0.24], [0.4, 0.8, 0.12], [0.8, P - 0.16, 0.06], [P - 0.16, P, 0.14]] as const).entries()) blockRing(b, m.marble, X + grow, hz + grow, 0.5, y0, y1 - 0.004, i === 3 ? 1.9 : 1.45, 40 + i * 60, i === 3 ? marble : (s) => pick(PAVING, s), 0.018);
    b.slab(m.marble, -X + 0.2, X - 0.2, 0, P - 0.03, -hz + 0.2, hz - 0.2, new THREE.Color(0xc9b998), { bev: 0 });
  });
  const floor = (x0: number, x1: number, z0: number, z1: number, seed: number, keep?: (x: number, z: number) => boolean) => paving(b, m, x0, x1, z0, z1, 0.72, P + 0.012, seed, keep);
  floor(-GATE.hx, GATE.hx, CZ1, ZF - 0.35, 300);
  floor(-CX, CX, CZ0, CZ1, 340, (x, z) => Math.hypot(x, z - C.z) > 2.75);
  for (const s of [-1, 1]) { const q = s < 0 ? [-X + 0.35, -CX] : [CX, X - 0.35]; floor(q[0], q[1], -4.9, ZF - 0.35, 400 + s * 30); }
  // Freitreppe zwischen zwei Wangen
  const run = 0.36, rise = P / (TREADS + 1);
  for (let i = 0; i < TREADS; i++) {
    const y = P - (i + 1) * rise, z0 = ZF + 0.1 + i * run, n = b.far ? 1 : 4;
    for (let k = 0; k < n; k++) b.slab(m.marble, lerp(-STAIR, STAIR, k / n) + 0.003, lerp(-STAIR, STAIR, (k + 1) / n) - 0.003, 0, y, z0 - 0.06, z0 + run, marble(80 + i * 7 + k), { bev: 0.014, low: 0.85 });
  }
  for (const s of [-1, 1]) {
    const x = s * CHEEK.x;
    b.slab(m.marble, x - 0.42, x + 0.42, 0, P - 0.14, ZF + 0.08, 7.68, marble(90 + s), { bev: 0.02 });
    b.slab(m.marble, x - 0.48, x + 0.48, P - 0.14, P, ZF + 0.08, 7.75, marble(93 + s), { bev: 0.02, under: true });
    b.band(m.paint, v3(x - 0.4, P - 0.36, 7.685), v3(x + 0.4, P - 0.36, 7.685), v3(x + 0.4, P - 0.18, 7.685), v3(x - 0.4, P - 0.18, 7.685), BAND.meander, 4);
  }
  for (const [p, ry] of [[v3(X, 0, C.z), Math.PI / 2], [v3(-X, 0, C.z), -Math.PI / 2], [v3(0, 0, ZB), Math.PI]] as const) b.within(frame(p, ry), () => {
    for (let i = 0; i < TREADS; i++) for (let k = 0; k < (b.far ? 1 : 2); k++) { const n = b.far ? 1 : 2; b.slab(m.marble, lerp(-1.1, 1.1, k / n) + 0.003, lerp(-1.1, 1.1, (k + 1) / n) - 0.003, 0, P - (i + 1) * rise, 0.1 + i * 0.3, 0.4 + i * 0.3, marble(110 + i * 5 + k + ry), { bev: 0.014, low: 0.85 }); }
    for (const s of [-1, 1]) b.slab(m.marble, s * 1.3 - 0.18, s * 1.3 + 0.18, 0, P * 0.62, 0.1, 1.35, marble(130 + s + ry), { bev: 0.02 });
  });
}

/** Lange Säulengänge links und rechts: außen Quaderwand mit Fenstern und Tür zur Straße, zum Hof offen, vorn eine kleine Vorhalle. */
function buildWings(a: Antik) {
  const { b, m } = a, { hx, hz, z, H, k } = WING, zs = axes(hz - 0.2, 8).map((q) => q + z), zw = 3.95, zb = z - hz + 0.06;
  for (const s of [-1, 1]) {
    const x = s * WING.x, xo = s * (WING.x + hx - 0.08), xi = s * (WING.x - hx + 0.2), L = zw - zb, mid = (zw + zb) / 2, d = s * (mid - C.z), u = (q: number) => q * 1;
    b.within(frame(v3(xo, P, mid), (s * Math.PI) / 2), () => {
      stoneWall(a, L, H, [{ x: u(d), y: 0.02, w: 1.4, h: 2.35, door: true }, ...[-3.5, -1.75, 1.75, 3.5].map((q) => ({ x: d + q * 1.02, y: 1.35, w: 0.72, h: 1.25 }))], 11 + s, { back: true });
      // Flache Wandpfeiler gliedern die lange Wand
      for (const q of [-L / 2 + 0.2, d - 4.45, d - 2.65, d - 0.98, d + 0.98, d + 2.65, d + 4.45, L / 2 - 0.2]) if (Math.abs(q) < L / 2) { b.slab(m.marble, q - 0.15, q + 0.15, 0, H - 0.16, -0.02, 0.07, marble(150 + q * 9), { bev: 0.012 }); b.slab(m.marble, q - 0.2, q + 0.2, H - 0.16, H, -0.02, 0.1, marble(151 + q * 9), { bev: 0.012, under: true }); }
      b.slab(m.marble, -L / 2, d - 0.86, 0, 0.3, -0.02, 0.06, new THREE.Color(RED), { bev: 0.01 }); b.slab(m.marble, d + 0.86, L / 2, 0, 0.3, -0.02, 0.06, new THREE.Color(RED), { bev: 0.01 });
    });
    b.within(frame(v3(x, P, zb), Math.PI), () => stoneWall(a, hx * 2 - 0.16, H, [{ x: 0, y: 1.35, w: 0.8, h: 1.25 }], 21 + s, { back: true }));
    // Vorhalle: Tür zwischen zwei goldenen Schilden, davor vier Säulen
    b.within(frame(v3(x, P, zw)), () => {
      stoneWall(a, hx * 2 - 0.16, H, [{ x: 0, y: 0.02, w: 1.2, h: 2.2, door: true }], 31 + s, { back: true });
      for (const q of [-1, 1]) shield(a, v3(q * 1.12, 1.75, 0.03), 0.3, 160 + q + s * 5, q > 0 ? RED : BLUE);
    });
    b.within(frame(v3(xi - s * 0.12, P, (CZ1 + zw) / 2), (-s * Math.PI) / 2), () => stoneWall(a, zw - CZ1, H, [], 41 + s));
    for (const q of [-1.5, -0.5, 0.5, 1.5]) column(b, m, x + q, zs[7], P, H, 0.2, 170 + q * 2 + s, 12);
    for (const q of [2, 3, 4, 5]) column(b, m, xi, zs[q], P, H, 0.2, 180 + q + s * 9, 12);
    // Rückwand des Gangs: rot über blauem Band, dazu Bänke und Figuren
    if (!b.far) {
      const xw = xo - s * 0.33, y0 = P + 2.55, [z0, z1] = s > 0 ? [CZ0 + 0.1, zw - 0.35] : [zw - 0.35, CZ0 + 0.1];
      b.band(m.innerPaint, v3(xw, y0, z0), v3(xw, y0, z1), v3(xw, y0 + 0.34, z1), v3(xw, y0 + 0.34, z0), BAND.palmette, 22);
      for (const q of [-1, 1]) bench(b, m, frame(v3(xo - s * 0.72, P, C.z + q * 1.9), Math.PI / 2), 190 + q + s * 4);
    }
    crown(b, m, { x, z, hx, hz, y: P + H, k, axesX: axes(hx - 0.2, 4), axesZ: axes(hz - 0.2, 8), seed: 200 + s * 20, slope: 0.36, tile: 1.0, sparse: [s > 0 ? 'left' : 'right'], relief: (front) => { if (front) wingRelief(a, s); } });
  }
}

/** Goldener Rundschild mit farbigem Feld, Blick nach +Z. */
function shield(a: Antik, at: THREE.Vector3, r: number, seed: number, color: number) {
  const { b, m } = a;
  if (b.far) { b.block(m.gold, at.x, at.y, at.z + r * 0.15, r * 1.6, r * 1.6, r * 0.3, new THREE.Color(color).lerp(new THREE.Color(GOLD), 0.4)); return; }
  b.within(frame(at, 0, Math.PI / 2), () => {
    b.lathe(m.gold, [[r, 0], [r * 0.99, r * 0.12], [r * 0.82, r * 0.17], [r * 0.8, r * 0.14]], 20, () => shade(GOLD, seed, 0.06));
    b.lathe(m.marble, [[r * 0.81, r * 0.15], [r * 0.42, r * 0.27], [r * 0.4, r * 0.27]], 20, () => new THREE.Color(color));
    b.lathe(m.gold, [[r * 0.41, r * 0.26], [r * 0.36, r * 0.33], [0.001, r * 0.38]], 14, () => shade(GOLD, seed + 1, 0.06));
  });
}

function wingRelief(a: Antik, s: number) {
  const { b, m } = a;
  if (b.far) return;
  // links Schild und Speere, rechts Leier und Zweig: Rat und Künste
  if (s < 0) { for (const q of [-1, 1]) b.beam(m.gold, v3(-0.85 * q, 0.12, 0.05), v3(0.85 * q, 0.5, 0.05), 0.045, 0.045, new THREE.Color(GOLD), { bevel: 0.3 }); shield(a, v3(0, 0.34, 0.06), 0.27, 5, RED); return; }
  for (const q of [-1, 1]) b.tube(m.gold, [v3(q * 0.1, 0.12, 0.06), v3(q * 0.27, 0.2, 0.07), v3(q * 0.22, 0.4, 0.07), v3(q * 0.3, 0.58, 0.07)], [0.05, 0.05, 0.035, 0.03], new THREE.Color(GOLD), 7);
  b.beam(m.gold, v3(-0.3, 0.5, 0.07), v3(0.3, 0.5, 0.07), 0.05, 0.05, new THREE.Color(GOLD), { bevel: 0.3 });
  for (let i = 0; i < 5; i++) b.tube(m.gold, [v3(-0.12 + i * 0.06, 0.14, 0.08), v3(-0.14 + i * 0.07, 0.5, 0.09)], [0.009], new THREE.Color(IVORY), 4);
}

/** Giebel der Torhalle: der Ahnenbaum in Gold, zu beiden Seiten das Volk der Stadt. */
function gateRelief(a: Antik) {
  const { b, m } = a, gold = new THREE.Color(GOLD), n = b.far ? 7 : 34;
  b.tube(m.gold, [v3(0, 0, 0.08), v3(0.02, 0.3, 0.1), v3(0, 0.75, 0.09)], [0.17, 0.1, 0.07], shade(0xd9a050, 1), 8);
  for (let k = 0; k < n; k++) { const q = k * 2.4, r = 0.44 * Math.sqrt((k + 0.5) / n), g = b.far ? 0.22 : 0.105; b.blob(k % 3 ? m.gold : m.plant, v3(Math.sin(q) * r * 1.35, 0.98 + Math.cos(q) * r * 0.85, 0.1), g, g * 0.85, 0.06, k % 3 ? shade(GOLD, k, 0.12) : new THREE.Color(0x8fb35a), k, 1, 0, 7, 4); }
  const folk: Array<[number, number, 'bowl' | 'staff' | 'bless', number, number]> = [[1.05, 1.02, 'bless', 0xf3ead6, RED], [1.75, 0.88, 'staff', BLUE, 0xf3ead6], [2.45, 0.7, 'bowl', 0xc8503a, GOLD], [3.1, 0.52, 'bless', 0xf3ead6, BLUE]];
  for (const s of [-1, 1]) {
    for (const [i, [x, h, pose, robe, cloak]] of folk.entries()) figure(b, frame(v3(s * x, 0, 0.09), -s * 0.5), h, 30 + i + s, { skin: new THREE.Color(0xf0d6b4), robe: new THREE.Color(robe), cloak: new THREE.Color(cloak), hair: gold, skinMat: m.marble, robeMat: m.marble, pose, flat: 0.55, small: true });
    amphora(b, m, v3(s * 3.75, 0, 0.1), 0.36, 40 + s);
  }
}

/** Offene Torhalle: vorn und hinten sechs Säulen, dazwischen geht der Blick auf den Stamm. */
function buildGate(a: Antik) {
  const { b, m } = a, { hx, z, hz, H, k } = GATE, xs = axes(hx - 0.31, 6);
  for (const e of [-1, 1]) for (const [i, x] of xs.entries()) column(b, m, x, z + e * (hz - 0.31), P, H, 0.3, 210 + i + e * 8, 16);
  crown(b, m, { x: 0, z, hx, hz, y: P + H, k, axesX: xs, axesZ: axes(hz - 0.31, 3), seed: 230, tile: 1.0, relief: (front) => { if (front) gateRelief(a); } });
  for (let i = 0; i < 5; i++) {
    const x = (xs[i] + xs[i + 1]) / 2;
    shield(a, v3(x, P + H + 0.155, z + hz + 0.02), 0.13, 240 + i, i % 2 ? BLUE : RED);
    if (i !== 2) garland(b, m, v3(xs[i] + 0.2, P + H - 0.3, z + hz - 0.05), v3(xs[i + 1] - 0.2, P + H - 0.3, z + hz - 0.05), 0.34, v3(0, 0, 1), 250 + i * 70);
  }
}

/** Ratssaal: der höchste Bau, hinten am Hof. */
function buildHall(a: Antik) {
  const { b, m } = a, { hx, z, hz, H, k } = HALL, xs = axes(hx - 0.3, 6), zf = z + hz - 0.3, zw = z + 0.42, zb = z - hz + 0.06, D = zw - zb;
  for (const [i, x] of xs.entries()) column(b, m, x, zf, P, H, 0.31, 260 + i, 16);
  b.within(frame(v3(0, P, zw)), () => stoneWall(a, hx * 2 - 0.12, H, [{ x: 0, y: 0.02, w: 1.9, h: 3.3, door: true }, ...[-2.35, 2.35].map((x) => ({ x, y: 1.5, w: 1.0, h: 1.7 }))], 51));
  b.within(frame(v3(0, P, zb), Math.PI), () => {
    stoneWall(a, hx * 2 - 0.12, H, [{ x: 0, y: 0.02, w: 1.5, h: 2.7, door: true }, ...[-2.4, 2.4].flatMap((x) => [{ x, y: 1.5, w: 0.9, h: 1.4 }]), ...[-2.4, 0, 2.4].map((x) => ({ x, y: 4.05, w: 0.8, h: 1.1 }))], 52);
    for (const q of [-3.65, -1.25, 1.25, 3.65]) { b.slab(m.marble, q - 0.18, q + 0.18, 0, H - 0.2, -0.02, 0.09, marble(270 + q * 3), { bev: 0.014 }); b.slab(m.marble, q - 0.24, q + 0.24, H - 0.2, H, -0.02, 0.12, marble(271 + q * 3), { bev: 0.014, under: true }); }
  });
  for (const s of [-1, 1]) b.within(frame(v3(s * (hx - 0.06), P, (zw + zb) / 2), (s * Math.PI) / 2), () => stoneWall(a, D, H, [{ x: 0, y: 4.9, w: 0.7, h: 0.75 }], 53 + s));
  crown(b, m, { x: 0, z, hx, hz, y: P + H, k, axesX: xs, axesZ: axes(hz - 0.3, 3), seed: 280, tile: 1.0, relief: (front) => {
    // Sonne mit Strahlen
    b.blob(m.gold, v3(0, 0.72, 0.09), 0.38, 0.38, 0.12, new THREE.Color(GOLD), 1, 1, 0, 18, 9);
    if (front && !b.far) for (let i = 0; i < 20; i++) { const q = (i / 20) * TAU; b.within(frame(v3(Math.sin(q) * 0.6, 0.72 + Math.cos(q) * 0.6, 0.08), 0, 0, -q), () => b.blob(m.gold, v3(0, 0, 0), 0.05, i % 2 ? 0.12 : 0.17, 0.04, shade(GOLD, i, 0.1), i, 1, 0, 6, 4)); }
  } });
}

/** Hof: Baumscheibe mit Erde und Moos in einem runden Marmorbrunnenrand, der als Bank dient. */
function buildCourt(a: Antik, t: UrzeitBuilder) {
  const { b, m, bronze } = a;
  b.grid(bronze.stone, range(0, TAU, b.far ? 14 : 40), [0.001, 0.6, 1], (q, k) => ({ p: pol(q, k * 2.7, P + 0.02 + 0.12 * (1 - k)).add(C), uv: [q * 2, k * 3], c: shade(0x9a7850, Math.floor(q * 5), 0.1).lerp(new THREE.Color(0x7f9a4e), 0.4 * soft(q * 4 + 9, k * 6 + 9, 44)) }), { closed: true, flip: true });
  b.within(frame(C.clone().setY(P)), () => {
    b.lathe(m.marble, [[3.0, 0], [3.0, 0.1], [2.93, 0.13], [2.93, 0.4], [3.05, 0.42], [3.05, 0.5], [2.62, 0.5], [2.62, 0.42], [2.7, 0.4], [2.7, 0]], b.far ? 24 : 56, (q) => marble(Math.floor(q * 2.2)), 1.4);
    if (!b.far) for (let i = 0; i < 40; i++) { const q0 = (i / 40) * TAU, q1 = ((i + 1) / 40) * TAU; b.band(m.paint, pol(q0, 2.937, 0.17), pol(q1, 2.937, 0.17), pol(q1, 2.937, 0.36), pol(q0, 2.937, 0.36), BAND.leaf, 2); }
  });
  t.b.within(frame(C), () => ancestorTree(t, 4, m.gold));
}

function buildFront(a: Antik) {
  const { b, m } = a, gold = new THREE.Color(GOLD);
  for (const s of [-1, 1]) {
    // Wangen: Feuerschale vorn, dahinter eine Figur auf Sockel
    lampStand(b, m, LAMPS[s < 0 ? 0 : 1], LAMP_H);
    const x = s * CHEEK.x;
    b.slab(m.marble, x - 0.3, x + 0.3, P, P + 0.4, 6.03, 6.63, marble(300 + s), { bev: 0.018 });
    b.band(m.paint, v3(x - 0.3, P + 0.1, 6.635), v3(x + 0.3, P + 0.1, 6.635), v3(x + 0.3, P + 0.3, 6.635), v3(x - 0.3, P + 0.3, 6.635), BAND.olive, 3);
    figure(b, frame(v3(x, P + 0.4, 6.33)), 1.75, 50 + s, { skin: new THREE.Color(0xf6e2c4), robe: new THREE.Color(s < 0 ? 0xf7efdf : 0xf2e4c8), cloak: new THREE.Color(s < 0 ? BLUE : RED), hair: gold, skinMat: m.ivory, robeMat: m.marble, pose: s < 0 ? 'staff' : 'bless' });
    if (s < 0) b.beam(m.gold, v3(x - 0.33, P + 0.4, 6.5), v3(x - 0.33, P + 2.5, 6.5), 0.04, 0.04, gold, { bevel: 0.3 });
    // Löwenkopf im Unterbau, darunter Becken und Rinne
    b.slab(m.marble, s * MOUTH.x - 0.36, s * MOUTH.x + 0.36, 0, P - 0.17, ZF + 0.1, ZF + 0.3, marble(310 + s), { bev: 0.02 });
    lionHead(b, m.gold, v3(s * MOUTH.x, MOUTH.y, MOUTH.z - 0.07), 0.2);
    stoneBasin(b, m, v3(s * BASIN.x, 0, BASIN.z), BASIN_R, BASIN_H, 320 + s);
    b.block(m.marble, s * (BASIN.x + 0.0), BASIN_H - 0.03, BASIN.z + BASIN_R + 0.06, 0.24, 0.07, 0.22, marble(323), 'z', 0.1);
    drainChannel(b, m, DRAIN.map((p) => v3(p.x * s, p.y, p.z)), 0.18, 326);
    // Zypressen und Krüge an den Ecken
    cypress(b, m, v3(s * 8.75, 0, 3.0), 5.2, 3 + s); cypress(b, m, v3(s * 8.75, 0, -5.4), 5.6, 7 + s);
    for (const [i, [px, z, h]] of ([[6.95, 6.35, 1.15], [7.45, 6.7, 0.85], [8.7, -3.3, 1.2]] as const).entries()) amphora(b, m, v3(s * px, 0, z), h, 330 + i + s);
    // Gebogene Bänke am Ratsfeuer
    for (const q of [0.95, 1.75]) bench(b, m, frame(pol(s * q, 2.05, 0).add(FIRE), s * q), 340 + q * 4);
  }
  offering(b, m, v3(-2.5, 0, 7.95), 0.3, 5);
}

const S: AntikYard = {
  key: 'halle-4', distance: 95,
  fires: LAMPS.map((p) => ({ at: p.clone().setY(P + LAMP_H - 0.02), r: 0.16, h: 0.62, light: 5 })),
  flags: [{ at: v3(-4.55, 0, 7.75), top: 9.2, len: 2.5, h: 0.8, dir: -1, color: BLUE }, { at: v3(4.55, 0, 7.75), top: 9.2, len: 2.5, h: 0.8, dir: 1, color: 0xc8452c }],
  fill: (t, a) => {
    const { b, m, x } = a;
    b.lean = true;
    yard(t, R, rim, (px, z, c) => {
      c.lerp(new THREE.Color(0xb9aa98), 0.65 * Math.exp(-Math.pow((Math.hypot(px - FIRE.x, z - FIRE.z) - 0.6) / 0.45, 2)));
      return 0.78 + 0.22 * smoothstep(Math.max(Math.abs(px) - X, Math.abs(z - (ZF + ZB) / 2) - 7), 0, 0.9);
    }, 0.7);
    paving(b, m, -2.6, 2.6, 7.6, 11, 0.62, 0.1, 500, (px, z) => Math.hypot(px, z) < 10.6 && Math.hypot(px, z - FIRE.z) > 0.95);
    for (const s of [-1, 1]) paving(b, m, s < 0 ? -10.5 : 9.3, s < 0 ? -9.3 : 10.5, C.z - 1.0, C.z + 1.0, 0.55, 0.1, 540 + s, () => true);
    paving(b, m, -1.0, 1.0, -10.6, -9.7, 0.5, 0.1, 560);
    buildPodium(a); buildWings(a); buildGate(a); buildHall(a); buildCourt(a, t); buildFront(a);
    fireplace(t, FIRE, FIRE_R, 1200, 24);
    menhir(t, x, v3(-7.6, 0, 7.75), 2.4, 0.76, 1450, 0.45); menhir(t, x, v3(7.6, 0, 7.75), 2.2, 0.8, 1463, -0.45);
    dressYard(t, R, rim, 70, 90, (px, z) => !(Math.abs(px) < X + 0.5 && z > ZB - 0.4 && z < ZF + 0.5) && !(Math.abs(px) < 6.4 && z > 5) && Math.abs(px) > 1.3 && Math.abs(z - C.z) > 1.4);
  },
};

export const saeulenhofModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Säulenhof fürs Spiel: Ratsfeuer, Feuerschalen, Wasser, Tauben und fallende Blätter kommen als Effekte dazu. */
export function buildSaeulenhof(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S);
  fireEffects(g, daylight, anims, FIRE, FIRE_R, 1200, { intensity: 11, range: 14 });
  const run = waterMaterial(anims, 1.3), calm = poolMaterial(anims), fwd = v3(0, 0, 1);
  for (const s of [-1, 1]) {
    const at = (p: THREE.Vector3) => v3(p.x * s, p.y, p.z), B = at(BASIN), rest = v3(B.x, BASIN_H - 0.02, B.z + BASIN_R - 0.06), way = DRAIN.map(at);
    g.add(ribbon(spout(at(MOUTH), fwd, 0.55, MOUTH.y - BASIN_H + 0.06), 0.075, run), pool(BASIN_R * 0.88, BASIN_H - 0.06, B, calm), drainWater(way, 0.18, run));
    g.add(ribbon([rest, rest.clone().add(v3(0, 0.026, 0.14)), rest.clone().add(v3(0, 0.014, 0.25)), v3(B.x, 0.27, way[0].z - 0.02), v3(B.x, 0.12, way[0].z + 0.02)], 0.14, run));
  }
  addCirclingDoves(g, daylight, anims, { centerX: 0, centerY: 13.5, centerZ: C.z, radiusX: 9, radiusZ: 9.5, count: 7, seed: 4 });
  const leaves = new THREE.Group();
  leaves.position.copy(C); g.add(leaves);
  fallingLeaves(leaves, anims, { r: 6.5, from: 17, to: P + 0.1, n: 16, size: 0.2 });
  return g;
}
