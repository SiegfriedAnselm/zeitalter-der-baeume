// Schießhaus (Epoche 1, k_range): Übungsplatz für Bogen, Speer und Schleuder. Rechts ein offener Unterstand mit Strohdach,
// Bögen und Köchern, links drei Zielscheiben vor einem Erdwall; vorn und hinten ein Mammut und ein Hirsch aus Stroh,
// ein pendelndes Ziel und Kürbisse für die Schleuderer. Der Platz ist bis an den Rand bespielt.
// Alles in Metern (Platz 5,5 m Radius), Vorderseite +Z, geschossen wird nach -X. Pendel, Banner, Fackeln und Feuer bewegen sich.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { hash01, type BauKit } from './kit';
import { arrow, banner, bow, crisp, EARTH, flicker, PAINT_WHITE, quiver, standingTarget, strawBeast, target, torch, torchFlames } from './krieger';
import { frame, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import {
  bark, basket, dressYard, fireEffects, fireplace, OCHRE, peeled, pouch, ROPE, seat, skull, spear, stroke, thatch, UrzeitBuilder, urzeitMaterials, yard, type RoofSurface,
} from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const ROOF = { z0: -2.7, z1: 1.7, ridgeX: 2.55, ridgeY: 3.3, laneX: 1.2, laneY: 2.32, rearX: 4.3, rearY: 1.2 };
const POST_Z = [-2.35, -0.5, 1.35];
const WEST = Math.PI * 1.5; // Schussrichtung
const TARGET_R = 3.0;
const AIMS = [-0.64, 0, 0.64];
const WALL = { r: 4.62, half: 0.72, a0: WEST - 0.98, a1: WEST + 0.98, h: 1.35 };
const FIRE = v3(3.3, 0, 2.8);
const SWING = v3(0.55, 2.1, -3.75);
const FLAG = v3(-0.75, 0, -4.7);
const FLAG_H = 3.9;
const TORCHES = [v3(0.85, 0, -2.6), v3(2.35, 0, 2.15)];
const rim = (a: number) => 5.25 + 0.08 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 231) - 0.5) * 0.4;

// ── Unterstand ──────────────────────────────────────

/** Dachseiten: `s` = -1 zur Schießbahn (kurz, hoch), +1 nach hinten (lang, tief). */
const slope = (s: number): RoofSurface => (u, k, lift = 0) => {
  const z = s < 0 ? lerp(ROOF.z0, ROOF.z1, u) : lerp(ROOF.z1, ROOF.z0, u), ex = s < 0 ? ROOF.laneX : ROOF.rearX, ey = s < 0 ? ROOF.laneY : ROOF.rearY;
  const dx = ROOF.ridgeX - ex, dy = ROOF.ridgeY - ey, len = Math.hypot(dx, dy), bow = -0.07 * Math.sin(k * Math.PI) + lift, end = 0.1 * Math.pow(Math.abs(u - 0.5) * 2, 3) * k;
  return v3(lerp(ex, ROOF.ridgeX, k) + (s * Math.abs(dy) / len) * bow, lerp(ey, ROOF.ridgeY, k) + (Math.abs(dx) / len) * bow + end, z);
};

function buildShelter(t: UrzeitBuilder) {
  const { b, m, hi } = t, W = ROOF.z1 - ROOF.z0, ochre = new THREE.Color(OCHRE), white = new THREE.Color(PAINT_WHITE);
  thatch(t, slope(-1), { length: () => W, courses: 5, cols: 26, thick: 0.17, seed: 21, density: 0.85 });
  thatch(t, slope(1), { length: () => W, courses: 8, cols: 26, thick: 0.17, seed: 22, density: 0.85 });
  // Firstwulst mit Klemmhölzern
  const crest = (k: number) => slope(-1)(k, 1, 0.06);
  b.grid(m.straw, range(0, TAU, hi ? 14 : 5), range(-0.02, 1.02, hi ? 22 : 3), (a, k) => { const c = crest(clamp(k, 0, 1)), r = 0.19 * (hi ? 1 + 0.06 * Math.sin(k * 90) : 1); return { p: v3(c.x + Math.sin(a) * r * 1.15, c.y + Math.cos(a) * r * 0.8, lerp(ROOF.z0, ROOF.z1, k)), uv: [k * 5, a * 0.5], c: shade(0xf3cd80, Math.floor(k * 22), 0.08) }; }, { closed: true });
  for (let i = 0; i < (hi ? 5 : 3); i++) {
    const c = crest((i + 0.5) / (hi ? 5 : 3));
    for (const s of [-1, 1]) t.log(v3(c.x + s * 0.55, c.y - 0.5, c.z + s * 0.04), v3(c.x - s * 0.24, c.y + 0.46, c.z + s * 0.04), 0.034, 0.028, { mat: s > 0 ? m.wood : m.bark, tint: s > 0 ? peeled(3000 + i) : bark(3000 + i), seed: 3000 + i + s, seg: 8 });
    if (hi) t.lash(v3(c.x, c.y + 0.17, c.z), v3(-0.79, 0.96, 0), 0.032, v3(0.79, 0.96, 0), 0.032, v3(0, 0, 1), 3010 + i, 3, 0.014, true);
  }
  // Pfosten: vorn bemalt und hoch, in der Mitte bis zum First, hinten niedrig
  POST_Z.forEach((z, i) => {
    const seed = 3030 + i * 9, under = (x: number) => (x < ROOF.ridgeX ? lerp(ROOF.laneY, ROOF.ridgeY, (x - ROOF.laneX) / (ROOF.ridgeX - ROOF.laneX)) : lerp(ROOF.rearY, ROOF.ridgeY, (ROOF.rearX - x) / (ROOF.rearX - ROOF.ridgeX))) - 0.27;
    for (const [j, x] of [1.45, ROOF.ridgeX, 4.05].entries()) {
      if (i === 1 && j === 1) continue;
      const r = [0.125, 0.12, 0.1][j];
      t.log(v3(x, -0.05, z), v3(x, under(x) - 0.06, z), r, r * 0.88, { mat: j < 2 ? m.wood : m.bark, tint: j < 2 ? peeled(seed + j) : bark(seed + j), seed: seed + j, seg: 14, rings: 9, ground: true, knots: 2, stops: hi && !j ? [0.9, 0.91, 1.08, 1.09, 1.26, 1.27] : [], paint: j ? undefined : (y) => (y > 0.905 && y < 1.085 ? ochre : y > 1.085 && y < 1.265 ? white : null) });
      if (hi) for (let q = 0; q < 6; q++) t.pebble(pol(q * 1.05, r + 0.08, 0.05).add(v3(x, 0, z)), 0.1, 0.075, 0.085, seed + j * 7 + q);
    }
    // Sparren
    for (const s of [-1, 1]) { const f = slope(s), u = s < 0 ? (z - ROOF.z0) / W : (ROOF.z1 - z) / W, lo = f(u, 0, -0.23), up = f(u, 0.98, -0.23), d = up.clone().sub(lo).normalize(); t.log(lo.addScaledVector(d, -0.22), up, 0.058, 0.048, { tint: bark(seed + 4 + s), seed: seed + 4 + s, seg: 9, rings: 5 }); }
  });
  // Pfetten entlang Z
  for (const [i, [x, y]] of ([[1.45, 2.14], [ROOF.ridgeX, 2.98], [4.05, 1.05]] as Array<[number, number]>).entries()) t.log(v3(x, y, ROOF.z0 - 0.12), v3(x, y, ROOF.z1 + 0.14), 0.075, 0.07, { mat: i === 1 ? m.bark : m.wood, tint: i === 1 ? bark(3070) : peeled(3070 + i), seed: 3070 + i, seg: 11, rings: 9, knots: 2 });
  if (hi) for (const z of [POST_Z[0], POST_Z[2]]) t.coil(v3(1.45, 1.96, z), v3(0, 1, 0), 0.115, 5, 0.018, 3080 + z);
  // Flechtwand hinten
  const rows = hi ? 11 : 3, zs = range(POST_Z[0], POST_Z[2], 12);
  if (hi) for (const [i, z] of zs.entries()) t.log(v3(4.05, 0, z), v3(4.05, 1.1, z), 0.026, 0.022, { tint: bark(3090 + i), seed: 3090 + i, seg: 6, rings: 2 });
  for (let j = 0; j < rows; j++) t.tube(j % 3 ? m.wood : m.bark, hi ? range(0, 24, 24).map((q) => v3(4.05 + 0.034 * Math.sin((q / 2 + j) * Math.PI), 0.08 + (j / rows) * 1.0, lerp(POST_Z[0] - 0.08, POST_Z[2] + 0.08, q / 24))) : [v3(4.05, 0.18 + j * 0.34, POST_Z[0]), v3(4.05, 0.18 + j * 0.34, POST_Z[2])], hi ? 0.044 : 0.18, v3(0, 1, 0), j % 3 ? peeled(3110 + j) : bark(3110 + j), { sides: hi ? 6 : 4, vScale: 1.1 });

  // Giebel zur Stadt: rotes Leder mit großem Bogen und Pfeil, das Zeichen der Schützen
  const gz = ROOF.z1 - 0.12, A = v3(1.72, 2.36, gz), B = v3(3.42, 2.2, gz), C = v3(ROOF.ridgeX, 3.0, gz);
  t.log(v3(1.2, 2.24, gz - 0.04), v3(3.72, 2.12, gz - 0.04), 0.06, 0.055, { mat: m.wood, tint: peeled(3130), seed: 3130, seg: 10, rings: 7, knots: 2 });
  b.grid(m.hide, crisp(range(0, 1, hi ? 16 : 1), hi ? [0.05, 0.95] : []), crisp(range(0, 1, hi ? 8 : 1), hi ? [0.09] : []), (q, k) => { const p = A.clone().lerp(B, q).lerp(C, k * 0.98); p.z += 0.02 * Math.sin(q * 9) * (1 - k); return { p, uv: [p.x, p.y], c: new THREE.Color(hi && (k < 0.09 || Math.min(q, 1 - q) < 0.05) ? PAINT_WHITE : OCHRE) }; });
  b.within(frame(v3(ROOF.ridgeX + 0.1, 2.14, gz + 0.16), 0, 0, Math.PI / 2 - 0.0), () => b.within(frame(v3(0.18, 0, 0), Math.PI / 2), () => bow(t, 2.2, 3140)));
  arrow(t, v3(ROOF.ridgeX + 0.03, 3.32, gz + 0.17), v3(0, 1, 0), 1.35, 3141, true);
  b.within(frame(v3(ROOF.ridgeX, 1.92, gz + 0.12), 0, 0.1), () => skull(t, 0.9));
}

/** Bogengestell an der Rückwand, Köcher, Speere, Pfeilkörbe, Schnitzbank. */
function buildGear(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  for (const y of [0.42, 1.0]) t.log(v3(3.82, y, -2.2), v3(3.82, y, 1.2), 0.032, 0.03, { mat: m.wood, tint: peeled(3200 + y), seed: 3200 + y * 9, seg: 8, rings: 7 });
  const n = hi ? 7 : 3;
  for (let i = 0; i < n; i++) b.within(frame(v3(3.62, 0.76, lerp(-2.0, 1.0, i / (n - 1))), -Math.PI / 2 + 0.12, -0.1, (hash01(i) - 0.5) * 0.08), () => bow(t, 1.28 + hash01(i + 3) * 0.16, 3210 + i));
  [[1.72, -2.1], [1.7, -0.2], [1.72, 1.02]].forEach(([x, z], i) => quiver(t, v3(x, 0.01, z), 0.4 + i, 0.72, 3230 + i * 12));
  for (let i = 0; i < 5; i++) spear(t, v3(3.05 + i * 0.13, 0.01, -2.25 + (i % 2) * 0.1), v3(2.72 + i * 0.09, 2.0 + hash01(i) * 0.1, -2.42), 3270 + i, i % 2 === 0);
  // Schnitzbank mit Pfeilschäften
  seat(t, v3(2.75, 0, -0.55), Math.PI / 2, 1.3, 0.19, 3290);
  for (let i = 0; i < (hi ? 7 : 0); i++) { const x = 2.66 + (i % 4) * 0.05, y = 0.385 + Math.floor(i / 4) * 0.02; arrow(t, v3(x, y, -0.95 + hash01(i) * 0.1), v3((hash01(i + 2) - 0.5) * 0.12, 0, -1).normalize(), 0.62, 3300 + i, true); }
  basketOf(t, v3(2.2, 0.01, 0.75), 0.21, 0.42, 3310, true);
  basketOf(t, v3(2.85, 0.01, 0.95), 0.24, 0.28, 3320, false);
}
/** Korb voll Pfeile (`arrows`) oder Schleudersteine. */
function basketOf(t: UrzeitBuilder, at: V, R: number, h: number, seed: number, arrows: boolean) {
  t.b.within(frame(at, seed), () => {
    basket(t, R, h, seed, !arrows);
    if (arrows) for (let i = 0; i < (t.hi ? 14 : 4); i++) { const a = i * 2.4, r = Math.sqrt(i / 14) * R * 0.75, d = v3(-Math.sin(a) * 0.16, -1, -Math.cos(a) * 0.16).normalize(); arrow(t, pol(a, r * 0.6, h * 0.4), d, 0.6 + hash01(seed + i) * 0.1, seed + i); }
  });
}

// ── Bahn, Wall und Ziele ────────────────────────────

/** Erdwall als Kugelfang, zur Bahn mit liegenden Stämmen abgestützt, oben Gras und verirrte Pfeile. */
function buildBank(t: UrzeitBuilder) {
  const { b, m, hi } = t, { r, half, a0, a1, h } = WALL;
  const surf = (k: number, v: number) => {
    const a = lerp(a0, a1, k), end = Math.pow(Math.sin(clamp(k, 0.001, 0.999) * Math.PI), 0.45), n = soft(a * 5, v * 2 + 5, 233) - 0.5;
    return pol(a, r + v * half * (0.55 + 0.45 * end) + n * 0.1, h * end * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 2.6)), 0.8) * (1 + n * 0.35) - 0.02);
  };
  b.grid(m.parts.mound, range(0, 1, hi ? 40 : 10), hi ? range(-1, 1, 12) : [-1, -0.75, 0, 0.75, 1], (k, v) => {
    const p = surf(k, v), n = soft(p.x * 3 + 20, p.z * 3 + 20, 234), green = smoothstep(p.y + n * 0.5, 0.75, 1.25) + 0.6 * smoothstep(v, 0.3, 0.9);
    return { p, uv: [k * 9, v * 1.4], c: new THREE.Color(0xd2ae7c).lerp(new THREE.Color(0xb08c5e), n * 0.8).lerp(new THREE.Color(0x9cbc58), clamp(green, 0, 0.9) * smoothstep(Math.min(k, 1 - k), 0.03, 0.14)) };
  }, { flip: true });
  // Stützwand aus liegenden Stämmen zwischen Pfählen
  const S = 5, inner = r - half - 0.02, at = (i: number) => lerp(a0 + 0.2, a1 - 0.2, i / S);
  for (let i = 0; i <= S; i++) t.log(pol(at(i), inner - 0.13, -0.05), pol(at(i), inner - 0.07, 1.12), 0.075, 0.066, { mat: m.wood, tint: peeled(3400 + i), seed: 3400 + i, seg: 10, rings: 4, point: 0.2, ground: true });
  for (let i = 0; i < S; i++) for (let j = 0; j < 4; j++) { const s = 3410 + i * 5 + j, y = 0.12 + j * 0.215; t.log(pol(at(i) - 0.015, inner + 0.02, y), pol(at(i + 1) + 0.015, inner + 0.02, y + (hash01(s) - 0.5) * 0.02), 0.112, 0.105, { mat: hash01(s) > 0.4 ? m.bark : m.wood, tint: hash01(s) > 0.4 ? bark(s) : peeled(s), seed: s, seg: 9, rings: 4, knots: hash01(s + 2) > 0.6 ? 1 : 0 }); }
  if (!hi) return;
  for (let i = 0; i < 46; i++) { const p = surf(0.06 + hash01(i) * 0.88, -0.35 + hash01(i + 50) * 1.2); b.within(frame(v3(0, p.y - 0.03, 0)), () => tuft(b, m.parts, p.x, p.z, 0.15 + hash01(i + 9) * 0.14, 3450 + i * 7, i % 7 === 0 ? 0xfaf4e4 : i % 11 === 0 ? 0xe0503a : undefined)); }
  for (let i = 0; i < 8; i++) { const p = surf(0.2 + hash01(i + 70) * 0.6, -0.45 - hash01(i + 80) * 0.15); arrow(t, p, v3(-0.95, -0.35 + hash01(i) * 0.2, (hash01(i + 5) - 0.5) * 0.4).normalize(), 0.62, 3480 + i); }
}

function buildLane(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  AIMS.forEach((d, i) => {
    const a = WEST + d;
    b.within(frame(pol(a, TARGET_R, 0), a + Math.PI), () => standingTarget(t, [0.52, 0.6, 0.52][i], [1.02, 1.14, 1.0][i], 3500 + i * 40, [[[0.1, 0.2], [-0.35, -0.1], [0.3, -0.5]], [[0.05, -0.02], [0.18, 0.25], [-0.5, 0.35], [-0.12, -0.4]], [[-0.15, 0.1], [0.45, 0.3]]][i] as Array<[number, number]>));
  });
  // Schusslinie aus Steinen und Abstandspfosten
  for (let i = 0; i < (hi ? 15 : 7); i++) { const s = 0.085 + hash01(i + 3600) * 0.035; t.pebble(v3(0.86, s * 0.35, lerp(-1.95, 1.6, i / (hi ? 14 : 6))), s, s * 0.65, s * 1.15, 3600 + i); }
  for (const [i, x] of [-0.15, -1.25].entries()) for (const z of [-2.15, 1.95]) t.log(v3(x, -0.04, z), v3(x, 0.62, z), 0.055, 0.05, { mat: m.wood, tint: peeled(3620 + i), seed: 3620 + i + z, seg: 10, rings: 4, stops: hi ? [0.42, 0.43] : [], ground: true, paint: (y) => (y > 0.425 ? new THREE.Color(i ? OCHRE : PAINT_WHITE) : null) });
  if (hi) for (let i = 0; i < 7; i++) arrow(t, v3(-1.0 - hash01(i) * 1.5, 0.0, -1.5 + hash01(i + 8) * 3), v3(-0.8, -0.62, (hash01(i + 3) - 0.5) * 0.3).normalize(), 0.62, 3640 + i);
}

/** Pendelziel: Galgen, daran schwingt eine Scheibe (eigenes Teil `pendel`). */
function buildGallows(t: UrzeitBuilder) {
  const { m, hi } = t, y = SWING.y;
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) t.log(v3(SWING.x + s * 0.95, -0.05, SWING.z + z * 0.42), v3(SWING.x + s * 0.88, y + 0.24, SWING.z - z * 0.07), 0.055, 0.042, { mat: z > 0 ? m.wood : m.bark, tint: z > 0 ? peeled(3700 + s) : bark(3700 + s), seed: 3700 + s + z * 3, seg: 10, rings: 6 });
    if (hi) t.lash(v3(SWING.x + s * 0.885, y + 0.05, SWING.z), v3(0, 1, -0.22), 0.045, v3(0, 1, 0.22), 0.045, v3(1, 0, 0), 3710 + s, 4, 0.016, true);
  }
  t.log(v3(SWING.x - 1.15, y, SWING.z), v3(SWING.x + 1.15, y, SWING.z), 0.058, 0.054, { tint: bark(3720), seed: 3720, seg: 11, rings: 8, knots: 2 });
}

/** Kürbisse auf einem Balken: Ziele für die Schleuder. */
export function buildGourds(t: UrzeitBuilder, bench = true) {
  const { b, m, hi } = t;
  b.within(frame(v3(0.45, 0, 4.45), 0.1), () => {
    if (bench) for (const s of [-1, 1]) t.log(v3(s * 0.62, -0.03, 0), v3(s * 0.62, 0.52, 0), 0.11, 0.1, { tint: bark(3750 + s), seed: 3750 + s, seg: 12, ground: true });
    if (bench) t.log(v3(-0.95, 0.6, 0), v3(0.95, 0.6, 0), 0.095, 0.09, { mat: m.wood, tint: peeled(3755), seed: 3755, seg: 13, rings: 7 });
    for (let i = 0; i < 5; i++) {
      if (i === 3) continue;
      const x = -0.72 + i * 0.36, r = 0.12 + hash01(i + 5) * 0.035, col = [0xe08a2e, 0xd9b04a, 0xe57a28, 0, 0xcf6a2c][i];
      b.within(frame(v3(x, 0.68, 0), i), () => {
        b.grid(m.stone, range(0, TAU, hi ? 30 : 7), range(-Math.PI / 2, Math.PI / 2, hi ? 9 : 2), (a, v) => { const rr = r * Math.cos(v) * (hi ? 1 + 0.07 * Math.cos(a * 9) : 1); return { p: v3(Math.sin(a) * rr, r * 0.8 + Math.sin(v) * r * 0.82, Math.cos(a) * rr), uv: [a * 0.1, v * 0.1], c: shade(col, i, 0.05), s: hi ? 0.86 + 0.14 * Math.cos(a * 9) : 1 }; }, { closed: true });
        if (hi) t.tube(m.wood, [v3(0, r * 1.55, 0), v3(0.01, r * 1.8, 0), v3(0.04, r * 2.05, 0.01)], 0.018, v3(0, 0, 1), new THREE.Color(0x9aa04e), { sides: 6 });
      });
    }
    // einer ist getroffen: Scherben am Boden
    if (hi) for (let i = 0; i < 7; i++) b.within(frame(v3(0.36 + (hash01(i) - 0.5) * 0.7, 0.035, 0.3 + hash01(i + 4) * 0.35), i, (hash01(i + 7) - 0.5) * 0.7), () => b.blob(m.stone, v3(0, 0, 0), 0.055, 0.018, 0.045, shade(i % 2 ? 0xe57a28 : 0xf6d08a, i, 0.08), i, 0.8, 0.15, 7, 4));
  });
}

function buildYard(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  yard(t, 5.44, rim, (x, z, c) => {
    // drei helle Schussbahnen, gefegter Boden im Unterstand
    for (const d of AIMS) { const p = pol(WEST + d, TARGET_R, 0), q = clamp((0.9 - x) / (0.9 - p.x), 0, 1), w = Math.abs(z - lerp(d * -2.2 * 0, p.z, q) - (1 - q) * p.z * 0.85); if (x < 1 && x > p.x) c.lerp(new THREE.Color(0xf0dbae), 0.6 * Math.exp(-Math.pow(w / 0.42, 2))); }
    c.lerp(new THREE.Color(0xb9aa98), 0.7 * Math.exp(-Math.pow((Math.hypot(x - FIRE.x, z - FIRE.z) - 0.4) / 0.32, 2)));
    return x > 1.4 && x < 4.2 && z > -2.6 && z < 1.6 ? 0.88 : 1;
  });
  buildBank(t);
  buildLane(t);
  buildGallows(t);
  buildGourds(t);
  b.within(frame(v3(-2.05, 0, 3.55), 0.12), () => strawBeast(t, 'mammoth', 3800, 4));
  b.within(frame(v3(-1.85, 0, -3.75), 0.25), () => strawBeast(t, 'deer', 3850, 3));
  for (const [i, p] of TORCHES.entries()) torch(t, p, 3900 + i * 5);
  // Fahnenpfahl der Schützen
  t.log(FLAG.clone().setY(-0.05), FLAG.clone().setY(FLAG_H), 0.115, 0.085, { mat: m.wood, tint: peeled(3920), seed: 3920, seg: 15, rings: 14, ground: true, point: 0.3, knots: 2, bend: 0.015, stops: hi ? [0.6, 0.61, 0.8, 0.81] : [], paint: (y) => (y > 0.605 && y < 0.805 ? new THREE.Color(OCHRE) : null) });
  t.coil(FLAG.clone().setY(FLAG_H - 0.55), v3(0, 1, 0), 0.093, 6, 0.018, 3921);
  if (hi) for (let j = 0; j < 9; j++) t.pebble(pol(j * 0.7, 0.21, 0.06).add(FLAG), 0.12, 0.09, 0.1, 3925 + j);
  // Schleuderplatz vorn rechts und Feuer zum Geradebiegen der Schäfte
  fireplace(t, FIRE, 0.36, 3950, 40);
  seat(t, FIRE.clone().add(pol(0.4, 0.98, 0)), 0.4, 0.9, 0.16, 3960, [0xc78552, 0xf5e3c4, 0x8f5732]);
  for (let i = 0; i < (hi ? 26 : 7); i++) { const l = hi ? (i < 15 ? 0 : i < 23 ? 1 : 2) : i < 5 ? 0 : 1, a = i * 2.4, r = [0.34, 0.2, 0.08][l] * Math.sqrt(hash01(i) * 0.7 + 0.3), s = hi ? 0.075 : 0.13; t.pebble(v3(2.0 + Math.sin(a) * r, 0.055 + l * 0.095, 3.95 + Math.cos(a) * r), s, s * 0.82, s * 0.94, 3970 + i); }
  pouch(t, v3(1.45, 0.01, 3.55), 0.34, 4000);
  // Findlinge rechts und hinten
  for (let i = 0; i < 8; i++) { const a = 0.98 + (i / 7) * 1.75, s = 0.17 + hash01(i + 4010) * 0.12; b.within(frame(pol(a, 5.0, s * 0.4), a), () => t.pebble(v3(0, 0, 0), s * 1.3, s * 0.85, s, 4010 + i)); }
}

/** Eine Fassung des Schießhauses, Ursprung = Platzmitte am Boden. Bewegte Teile: `pendel`, `banner`, `flamme0/1`. */
export function schiesshausModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far);
  for (const part of [buildYard, buildShelter, buildGear]) part(t);
  dressYard(t, 5.42, rim, 100, 90, (x, z) => { const a = Math.atan2(x, z), w = Math.abs(Math.atan2(Math.sin(a - WEST), Math.cos(a - WEST))); return !(w < 1.1 && Math.hypot(x, z) > 3.4) && !(x > 1.1 && x < 4.5 && z > -2.8 && z < 1.8) && Math.hypot(x - FIRE.x, z - FIRE.z) > 0.6; });
  const g = t.b.build([m.soil, m.ember]);
  const p = new UrzeitBuilder(m, !far, far);
  for (const s of [-1, 1]) p.tube(m.rope, [v3(s * 0.22, 0.05, 0), v3(s * 0.2, -0.5, 0)], 0.017, v3(0, 0, 1), shade(ROPE, s), { sides: far ? 3 : 6 });
  p.b.within(frame(v3(0, -0.88, 0)), () => target(p, 0.42, 4100, [[0.1, 0.15], [-0.4, -0.2]]));
  if (!far) p.b.within(frame(v3(0, -0.88, 0)), () => stroke(p, range(0, TAU, 24).map((a) => v3(Math.sin(a) * 0.425, Math.cos(a) * 0.425, 0.03)), (q) => v3(q.x, q.y, 0).normalize(), 0.05, EARTH));
  const swing = p.b.build();
  swing.name = 'pendel';
  swing.position.copy(SWING);
  const f = new UrzeitBuilder(m, !far, far);
  banner(f, 0.8, 1.35, { ground: 0xf3e0b8, motif: 'hunter', ink: OCHRE, trim: OCHRE }, 4150);
  const cloth = f.b.build();
  cloth.name = 'banner';
  cloth.position.set(FLAG.x, FLAG_H - 0.55, FLAG.z + 0.15);
  g.add(swing, cloth);
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

/** Schießhaus fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle; dazu schwingendes Ziel, Banner, Feuer und Fackeln. */
export function buildSchiesshaus(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'schiesshaus-1', (far) => schiesshausModel(kit, far), 60);
  live(model);
  g.add(model);
  anims.push((t) => {
    for (const s of model.parts('pendel')) s.rotation.set(0.36 * Math.sin(t * 2.05), 0, 0.03 * Math.sin(t * 2.6));
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    for (const i of [0, 1]) for (const f of model.parts(`flamme${i}`)) flicker(f, t, i);
  });
  fireEffects(g, daylight, anims, FIRE, 0.36, 53, { intensity: 7, range: 8 });
  const glow = daylight.nightGlow;
  if (glow > 0.12) {
    const light = new THREE.PointLight(0xff9438, 13 * glow, 10, 1.6);
    light.position.set(0.7, 2.0, 0.4);
    g.add(light);
    anims.push((t) => { light.intensity = 13 * glow * (0.9 + 0.07 * Math.sin(t * 6.3) + 0.04 * Math.sin(t * 15.1)); });
  }
  return g;
}
