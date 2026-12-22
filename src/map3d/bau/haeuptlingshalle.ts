// Hauptgebäude Stufe 1 (Epoche 1, k_hall): die Halle des Häuptlings. Ein großes Rundhaus aus Stämmen mit zweistufigem Strohdach,
// gebaut um den Ahnenbaum, dessen Krone über dem First grünt. Vorhalle nach Süden, Fellvorhänge an allen vier Straßen.
// Davor das Ratsfeuer zwischen zwei Ahnenpfählen; bunte Wimpelschnüre laufen vom Baum zu vier Masten, an den Ecken bemalte Findlinge.
// Alles in echten Metern (Platz 12 m Radius), Vorderseite +Z = Süden. Feuer, Rauch, Banner und Fackeln bewegen sich.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { addSoftSmoke } from './effekte';
import { hash01, type BauKit } from './kit';
import { banner, EARTH, flicker, PAINT_WHITE, shield, SUN, TEAL, torch, torchFlames, tuskArch } from './krieger';
import { planeRoof, rafters, ridge, torchGlow } from './lager';
import { foliage, LEAF, type Lobe } from './natur';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import {
  antlers, bark, basket, basketFill, BONE, boulder, dressYard, drum, fireEffects, fireplace, firewood, flatStone, hide, OCHRE, paint, peeled, pouch, ROPE, seat, skull,
  STONE, stroke, thatch, UrzeitBuilder, urzeitMaterials, yard, type RoofSurface,
} from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 10.7;
const C = v3(0, 0, -1.3); // Mitte des Rundhauses
const P = 0.42; // Höhe des Sockels
const WALL_R = 4.35;
const LOW = { r0: 5.5, y0: 2.5, r1: 2.45, y1: 4.75 };
const UP = { r0: 3.2, y0: 5.05, r1: 0.6, y1: 6.95 };
const PORCH = { x: 1.85, eave: 2.55, top: 4.3, z0: 3.3, z1: 7.0 };
const FIRE = v3(0, 0, 8.15), FIRE_R = 0.6;
const MASTS = [0.86, 2.2, -2.2, -0.86].map((a) => pol(a, 8.9, 0));
const FLAGS = [v3(-3.55, 0, 6.6), v3(3.55, 0, 6.6)];
const TORCHES = [v3(-1.95, 0, 6.75), v3(1.95, 0, 6.75), v3(-7.1, 0, 0.3), v3(7.1, 0, 0.3)];
const rim = (a: number) => 9.75 + 0.3 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 501) - 0.5) * 1.1;

// ── Dach ────────────────────────────────────────────

/** Rundes Dach zwischen zwei Ringen, leicht durchhängend; `u` läuft einmal herum. */
const cone = (d: typeof LOW): RoofSurface => {
  const l = Math.hypot(d.r0 - d.r1, d.y1 - d.y0), nr = (d.y1 - d.y0) / l, ny = (d.r0 - d.r1) / l;
  return (u, k, lift = 0) => { const a = u * TAU + Math.PI, kk = clamp(k, 0, 1), off = lift - 0.13 * Math.sin(kk * Math.PI), r = lerp(d.r0, d.r1, kk) + nr * off; return v3(Math.sin(a) * r, lerp(d.y0, d.y1, kk) + ny * off, Math.cos(a) * r); };
};
const low = cone(LOW), high = cone(UP);
const underLow = (r: number) => lerp(LOW.y0, LOW.y1, (LOW.r0 - r) / (LOW.r0 - LOW.r1)) - 0.42;

function buildRoof(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  thatch(t, low, { length: (k) => TAU * lerp(LOW.r0, LOW.r1, k), courses: 7, cols: 72, thick: 0.26, seed: 5, density: 0.48 });
  thatch(t, high, { length: (k) => TAU * lerp(UP.r0, UP.r1, k), courses: 6, cols: 48, thick: 0.24, seed: 9, density: 0.5, tint: new THREE.Color(1.04, 1.0, 0.96) });
  const n = hi ? 32 : 12;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, lo = low(u, 0, -0.33), up = low(u, 1, -0.33), d = up.clone().sub(lo).normalize();
    t.log(lo.addScaledVector(d, -0.24), up, 0.066, 0.05, { tint: bark(100 + i), seed: 100 + i, seg: 6, rings: 1 });
  }
  for (let i = 0; i < (hi ? 18 : 8); i++) { const u = (i + 0.5) / (hi ? 18 : 8), lo = high(u, 0, -0.3), up = high(u, 0.97, -0.3), d = up.clone().sub(lo).normalize(); t.log(lo.addScaledVector(d, -0.22), up, 0.055, 0.042, { mat: m.wood, tint: peeled(150 + i), seed: 150 + i, seg: 6, rings: 1 }); }
  // Rauchring: zwischen den Dächern steht das Haus offen, innen glimmt das Herdfeuer
  b.lathe(m.ember, [[2.05, 4.45], [2.05, 5.5]], 24, (a) => new THREE.Color(0xa8521e).multiplyScalar(0.72 + 0.3 * hash01(Math.floor(a * 7))));
  for (let i = 0; i < (hi ? 22 : 11); i++) { const a = ((i + 0.5) / (hi ? 22 : 11)) * TAU; t.log(pol(a, 2.36, 4.5), pol(a, 2.36, 5.62), 0.085, 0.078, { mat: i % 3 ? m.wood : m.bark, tint: i % 3 ? peeled(180 + i) : bark(180 + i), seed: 180 + i, seg: 7, rings: 1, caps: [false, false] }); }
  // Weidenruten halten das Stroh
  if (hi) for (const [f, k] of [[low, 0.2], [low, 0.62], [high, 0.3]] as const) t.tube(m.wood, range(0, 47, 47).map((i) => f(i / 48, k, 0.085 + 0.006 * Math.sin(i * 1.7))), 0.026, v3(0, 1, 0), shade(0xc29256, k * 10, 0.05), { sides: 6, closed: true, vScale: 1.1 });
  // Kranz am Baum: dicker Strohring, mit Seil gebunden
  b.grid(m.straw, range(0, TAU, hi ? 40 : 10), range(0, TAU, hi ? 10 : 5), (a, q) => { const rr = 0.24 * (hi ? 1 + 0.06 * Math.sin(a * 22) : 1), r = 0.74 + Math.sin(q) * rr; return { p: pol(a, r, UP.y1 + 0.02 + Math.cos(q) * rr), uv: [q * 0.5, a * 1.4], c: shade(0xf3cd80, Math.floor(a * 6), 0.08) }; }, { closed: true });
  if (hi) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; t.coil(pol(a, 0.74, UP.y1 + 0.02), v3(Math.cos(a), 0, -Math.sin(a)), 0.25, 3, 0.02, 200 + i); }
}

/** Der Ahnenbaum: alter Stamm mitten im Haus, darüber die Krone. */
function buildTree(t: UrzeitBuilder) {
  const { m, hi } = t, fork = v3(0.1, 8.05, -0.05);
  t.log(v3(0, P, 0), fork, 0.66, 0.44, { tint: shade(0xc8a07a, 3), seed: 310, seg: 16, rings: 14, bend: 0.06, knots: 3, stops: hi ? [6.86, 6.87, 7.0, 7.01, 7.14, 7.15] : [], paint: (y) => (y > 6.865 && y < 7.005 ? new THREE.Color(OCHRE) : y > 7.005 && y < 7.145 ? new THREE.Color(PAINT_WHITE) : null) });
  const lobes: Lobe[] = [{ p: v3(0, 10.35, 0), r: 1.32 }];
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.4, r = 0.98 + hash01(i + 320) * 0.3; lobes.push({ p: pol(a, 1.95 + hash01(i + 330) * 0.35, 9.35 + (hash01(i + 340) - 0.4) * 0.9), r }); }
  for (let i = 1; i < lobes.length; i++) t.log(fork.clone().add(v3(0, -0.25, 0)), lobes[i].p.clone().add(v3(0, 0.1, 0)), 0.2, 0.07, { tint: bark(350 + i), seed: 350 + i, seg: 8, rings: 4, bend: 0.12 });
  t.log(fork.clone().add(v3(0, -0.2, 0)), v3(0, 10.4, 0), 0.24, 0.08, { tint: bark(360), seed: 360, seg: 8, rings: 4, bend: 0.1 });
  foliage(t, lobes, 3300, 0.33, LEAF, 370);
  if (!hi) return;
  // Gaben an den Ästen: Knochen, Muscheln und Stoffstreifen
  for (let i = 0; i < 16; i++) {
    const L = lobes[1 + (i % 7)], a = Math.atan2(L.p.x, L.p.z) + (hash01(i + 380) - 0.5) * 0.7, p = pol(a, 1.5 + hash01(i + 390) * 0.9, L.p.y - L.r * 0.72), len = 0.3 + hash01(i + 400) * 0.45;
    t.tube(m.rope, [p, p.clone().add(v3(0, -len, 0))], 0.009, v3(1, 0, 0), shade(ROPE, i), { sides: 3 });
    if (i % 2) t.b.blob(m.stone, p.clone().add(v3(0, -len - 0.05, 0)), 0.045, 0.06, 0.045, shade(i % 3 ? BONE : SUN, i, 0.08), i, 1, 0.05, 8, 6);
    else for (const s of [-1, 1]) t.blade(m.hide, p.clone().add(v3(0, -len, 0)), v3(s * 0.12, -1, 0).normalize(), 0.42, 0.07, v3(0.4, 0.2, 1), new THREE.Color([OCHRE, PAINT_WHITE, TEAL][i % 3]), 1, 1);
  }
}

// ── Sockel und Wand ─────────────────────────────────

const DOORS = [{ a: 0, w: 0.98, h: 2.25 }, { a: Math.PI / 2, w: 0.72, h: 1.95 }, { a: Math.PI, w: 0.72, h: 1.95 }, { a: -Math.PI / 2, w: 0.72, h: 1.95 }];
const away = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

function buildBase(t: UrzeitBuilder) {
  const { b, m, hi } = t, r = 5.25;
  // Trockenmauer mit Lücken an den vier Eingängen, oben gestampfte Erde
  for (let q = 0; q < 4; q++) {
    const g0 = q === 0 ? 0.36 : 0.2, g1 = q === 3 ? 0.36 : 0.2, a0 = (q * Math.PI) / 2 + g0, a1 = ((q + 1) * Math.PI) / 2 - g1, at = (k: number) => lerp(a0, a1, k);
    // Feldsteine in anderthalb Reihen: große unten, kleine füllen die Lücken
    const n = hi ? 13 : 6, w = ((a1 - a0) * r) / n;
    b.grid(m.stone, [0, 1], range(0, 1, hi ? 8 : 2), (y, k) => ({ p: pol(at(k), r - 0.02, y * (P - 0.03)), uv: [y * 0.4, k * 7], c: new THREE.Color(0xa8947a) }), { flip: true });
    for (let i = 0; i < n * (hi ? 2 : 1); i++) {
      const low = i < n, s = 500 + q * 90 + i * 3, k = low ? (i + 0.5) / n : (i - n + 1) / n, sz = (low ? 0.52 : 0.4) * (hi ? 0.9 + hash01(s) * 0.25 : 1);
      if (k < 1) b.within(frame(pol(at(k), r + (low ? 0.02 : 0), low ? 0.13 : 0.33), at(k)), () => b.blob(m.stone, v3(0, 0, 0), w * sz * 1.08, low ? 0.19 : 0.13, 0.22, shade(STONE[Math.floor(hash01(s + 1) * STONE.length)], s, 0.1), s, 0.78, hi ? 0.04 : 0, hi ? 8 : 5, hi ? 5 : 3));
    }
  }
  b.grid(m.parts.mound, range(0, TAU, hi ? 80 : 16), hi ? [3.9, 4.4, 4.9, 5.2, 5.3] : [3.9, 5.25], (a, q) => ({ p: pol(a, q, P + (hi && q < 5.25 ? 0.012 * soft(q * 5, a * 9, 502) : -0.03)), uv: [Math.sin(a) * q, Math.cos(a) * q], c: new THREE.Color(0xc9a878).multiplyScalar(0.9 + 0.2 * soft(a * 5 + 9, q * 3, 503)) }), { closed: true, flip: true });
  for (const [i, d] of DOORS.entries()) if (i) b.within(frame(v3(0, 0, 0), d.a), () => {
    for (const [z, h] of [[5.42, 0.3], [5.95, 0.15]] as const) b.within(frame(v3(0, 0, z), z), () => flatStone(t, 0.86, h, 0.42, shade(0xdcc7a2, i + z), 540 + i * 5));
  });
  // Vorn Stufen aus halben Stämmen
  for (const [i, [z, y]] of [[5.55, 0.3], [6.2, 0.16]].entries()) for (let k = 0; k < 4; k++) t.log(v3(-1.45, y - 0.09, z + 0.16 * k - 0.24), v3(1.45, y - 0.09, z + 0.16 * k - 0.24), 0.105, 0.1, { mat: m.wood, tint: peeled(560 + i * 9 + k), seed: 560 + i * 9 + k, seg: 9, rings: 5 });
}

function buildWalls(t: UrzeitBuilder) {
  const { b, m, hi } = t, N = hi ? 104 : 36, top = underLow(WALL_R) + 0.16, ochre = new THREE.Color(OCHRE), white = new THREE.Color(PAINT_WHITE);
  const doorAt = (a: number, extra = 0) => DOORS.find((d) => away(a, d.a) * WALL_R < d.w + extra);
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * TAU, d = doorAt(a), seed = 600 + i, plain = hash01(seed) > 0.38, r = ((TAU * WALL_R) / N) * (hi ? 0.5 : 0.56);
    t.log(pol(a, WALL_R, d ? P + d.h : P - 0.02), pol(a, WALL_R, top), r, r * 0.95, { mat: plain ? m.wood : m.bark, tint: plain ? peeled(seed) : bark(seed), seed, seg: 7, rings: 2, bend: 0.01, caps: [Boolean(d), false] });
  }
  // Dunkler Innenraum mit warmem Schein
  b.lathe(m.wood, [[WALL_R - 0.42, P], [WALL_R - 0.42, top]], 40, () => new THREE.Color(hi ? 0x8a5632 : 0x5f3f2a));
  // Geflochtene Seile, dazwischen ein gemaltes Band
  if (hi) for (let q = 0; q < 4; q++) {
    const e0 = (DOORS[q].w + 0.18) / WALL_R, e1 = (DOORS[(q + 1) % 4].w + 0.18) / WALL_R, a0 = (q * Math.PI) / 2 + e0, a1 = ((q + 1) * Math.PI) / 2 - e1, K = Math.round(((a1 - a0) / TAU) * N) * 3;
    for (const y of [P + 1.5]) for (const ph of [0, Math.PI]) t.tube(m.rope, range(0, K, K).map((k) => pol(lerp(a0, a1, k / K), WALL_R + Math.sin((k / 3) * Math.PI + ph) * 0.142, y + (ph ? 0.022 : -0.022))), 0.021, v3(0, 1, 0), shade(ROPE, q + y + ph, 0.1), { sides: 4 });
  }
  for (const [i, d] of DOORS.entries()) b.within(frame(v3(0, 0, 0), d.a), () => {
    const z = WALL_R + 0.12, H = P + d.h, seed = 760 + i * 20;
    for (const s of [-1, 1]) t.log(v3(s * (d.w + 0.05), P - 0.05, z), v3(s * (d.w + 0.02), H + 0.16, z), 0.14, 0.12, { mat: m.wood, tint: peeled(seed + s), seed: seed + s, seg: 12, rings: 5, bend: 0.01, stops: hi ? [0.7, 0.71, 0.86, 0.87, 1.35, 1.36, 1.5, 1.51] : [], paint: (y) => ((y > 0.705 && y < 0.865) || (y > 1.355 && y < 1.505) ? ochre : y > 0.865 && y < 1.355 ? white : null) });
    t.log(v3(-d.w - 0.45, H + 0.06, z + 0.2), v3(d.w + 0.45, H + 0.09, z + 0.2), 0.125, 0.115, { tint: bark(seed + 5), seed: seed + 5, seg: 13, rings: 7, knots: 2 });
    if (!i) for (const s of [-1, 1]) t.square(v3(s * (d.w + 0.03), H + 0.07, z + 0.1), v3(0, 1, 0), 0.12, v3(1, 0, 0), 0.12, v3(0, 0, 1), seed + 7 + s, 4, 0.02);
    // Geraffte Fellvorhänge
    for (const s of [-1, 1]) b.grid(m.hide, range(0, 1, hi ? (i ? 14 : 24) : 2), range(0, 1, hi ? 8 : 3), (q, v) => {
      const w = d.w * (0.3 + 0.56 * Math.pow(Math.abs(v - 0.42) / 0.58, 1.6)), x = s * (d.w - 0.06 - q * w);
      return { p: v3(x, lerp(P + 0.05, H - 0.04, v), WALL_R - 0.03 + (hi ? 0.05 * Math.sin(q * 20) : 0)), uv: [q * 0.9, v * 2], c: new THREE.Color(i ? 0xcf9560 : 0xdba468).lerp(new THREE.Color(0xf5deb6), q * 0.6), s: hi ? 0.82 + 0.18 * Math.sin(q * 20) : 0.92 };
    }, { flip: s > 0 });
    if (hi) for (const s of [-1, 1]) t.tube(m.rope, range(0, 1, 8).map((q) => v3(s * (d.w - q * d.w * 0.36), P + d.h * 0.42, WALL_R + 0.06)), 0.018, v3(0, 1, 0), shade(ROPE, s + i));
    if (i % 2) b.within(frame(v3(0, H + 0.2, z + 0.34), 0, 0.12), () => skull(t, 1.05));
  });
  // Schilde und Felle an der Wand zwischen den Türen
  for (let q = 0; q < 4; q++) for (const [k, da] of (q === 1 || q === 2 ? [-9, 0] : [-0.4, 0, 0.4]).entries()) {
    if (da < -1) continue; // hinten hängen nur Felle
    const a = (q + 0.5) * (Math.PI / 2) + da;
    b.within(frame(pol(a, WALL_R + 0.18, P + (k === 1 ? 1.12 : 1.2)), a), () => {
      if (k === 1) hide(t, 0.72, 0.6, q % 2 ? [0xb7a590, 0xefe3cc, 0x84705e] : [0xc78552, 0xf5e3c4, 0x8f5732], 820 + q * 7, { hairs: 700 });
      else shield(t, 0.38, (q + k) % 3, 850 + q * 9 + k);
    });
  }
}

// ── Vorhalle ────────────────────────────────────────

function buildPorch(t: UrzeitBuilder) {
  const { b, m, hi } = t, { x: X, eave, top, z0, z1 } = PORCH, ochre = new THREE.Color(OCHRE), white = new THREE.Color(PAINT_WHITE), earth = new THREE.Color(EARTH);
  const sides = [planeRoof(v3(X, eave, z1), v3(X, eave, z0), v3(0, top, z1), v3(0, top, z0)), planeRoof(v3(-X, eave, z0), v3(-X, eave, z1), v3(0, top, z0), v3(0, top, z1))];
  sides.forEach((f, i) => { thatch(t, f, { length: () => z1 - z0, courses: 6, cols: 26, thick: 0.2, seed: 60 + i * 7, density: 0.6 }); rafters(t, f, 5, 0.26, 900 + i * 10); });
  ridge(t, v3(0, top + 0.1, z0 + 0.3), v3(0, top + 0.1, z1 + 0.08), 0.15, 4, v3(1, 0, 0), 920);
  // Gekreuzte Giebelsparren mit Farbbändern
  for (const s of [-1, 1]) {
    const lo = v3(s * (X + 0.22), eave - 0.24, z1 + 0.06), d = v3(-s * X, top - eave, 0).normalize(), L = Math.hypot(X, top - eave) + 1.25;
    t.log(lo, lo.clone().addScaledVector(d, L).add(v3(0, 0, s > 0 ? 0.14 : 0)), 0.115, 0.075, { mat: m.wood, tint: peeled(930 + s), seed: 930 + s, seg: 12, rings: 8, bend: -0.05, point: 0.22, knots: 2, stops: hi ? [L - 0.9, L - 0.89, L - 0.7, L - 0.69, L - 0.5, L - 0.49] : [], paint: (y) => (y > L - 0.895 && y < L - 0.695 ? ochre : y > L - 0.695 && y < L - 0.495 ? white : null) });
  }
  t.coil(v3(0, top + 0.1, z1 + 0.14), v3(0, 1, 0), 0.17, 7, 0.024, 935);
  // Vier geschnitzte Pfosten, vorn und an der Wand; Querbalken
  for (const s of [-1, 1]) for (const [j, z] of [6.62, 5.05].entries()) {
    const seed = 940 + s * 5 + j * 11, r = 0.19;
    t.log(v3(s * 1.5, -0.03, z), v3(s * 1.5, eave - 0.02, z), r, r * 0.88, {
      mat: m.wood, tint: peeled(seed), seed, seg: 16, rings: 7, bend: 0.01, ground: true, stops: hi ? [0.55, 0.56, 0.68, 0.69, 1.28, 1.29, 1.42, 1.43, 1.9, 1.91] : [],
      paint: (y) => ((y > 0.555 && y < 0.685) || (y > 1.285 && y < 1.425) ? ochre : y > 0.685 && y < 1.285 ? white : y > 1.425 && y < 1.905 ? earth : null),
    });
    if (hi) for (let k = 0; k < 7; k++) for (const f of [-1, 1]) stroke(t, range(0, 1, 3).map((q) => pol(((k + q) / 7) * TAU, r * 0.98 + 0.005, 0.985 + f * 0.2 * Math.sin(q * Math.PI)).add(v3(s * 1.5, 0, z))), (p) => v3(p.x - s * 1.5, 0, p.z - z).normalize(), 0.03, OCHRE);
    for (let k = 0; k < (hi ? 8 : 2); k++) t.pebble(v3(s * 1.5 + Math.sin(k * 0.8) * 0.26, 0.06, z + Math.cos(k * 0.8) * 0.26), 0.118, 0.095, 0.11, seed + k);
  }
  for (const s of [-1, 1]) t.log(v3(s * 1.5, eave + 0.08, 4.2), v3(s * 1.5, eave + 0.08, z1 + 0.1), 0.115, 0.105, { tint: bark(960 + s), seed: 960 + s, seg: 12, rings: 7 });
  t.log(v3(-2.05, eave + 0.02, 6.86), v3(2.05, eave + 0.06, 6.86), 0.13, 0.12, { tint: bark(965), seed: 965, seg: 14, rings: 10, knots: 3 });
  for (const s of [-1, 1]) t.square(v3(s * 1.5, eave + 0.03, 6.77), v3(0, 1, 0), 0.17, v3(1, 0, 0), 0.125, v3(0, 0, 1), 970 + s, 5, 0.022);
  // Giebel: Flechtwerk aus Stämmen mit Schädel und mächtigem Geweih
  const n = hi ? 17 : 7;
  for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * 2.9, h = lerp(top, eave, Math.abs(x) / X) - 0.24; if (h > eave + 0.24) t.log(v3(x, eave + 0.1, 6.72), v3(x, h, 6.72), (1.45 / n) * (hi ? 0.98 : 1.1), (1.45 / n) * 0.94, { mat: i % 3 ? m.wood : m.bark, tint: i % 3 ? peeled(975 + i) : bark(975 + i), seed: 975 + i, seg: 8, rings: 3, caps: [false, false] }); }
  b.within(frame(v3(0, eave + 0.72, 6.98), 0, 0.08), () => skull(t, 2.0));
  b.within(frame(v3(0, eave + 0.98, 6.9), 0, 0.12), () => antlers(t, 1.25));
  if (!hi) return;
  for (let i = 0; i < 11; i++) {
    // Behang aus Federn und Knochen unter dem Querbalken
    const x = -1.2 + i * 0.24, p = v3(x, eave - 0.1, 6.93), len = 0.1 + hash01(i + 990) * 0.15;
    t.tube(m.rope, [p, p.clone().add(v3(0, -len, 0))], 0.007, v3(1, 0, 0), shade(ROPE, i), { sides: 3 });
    b.blob(m.stone, p.clone().add(v3(0, -len, 0)), 0.026, 0.026, 0.026, shade([OCHRE, BONE, TEAL][i % 3], i, 0.06), i, 1, 0.04, 8, 6);
    for (let k = 0; k < 3; k++) { const d = v3((k - 1) * 0.28, -1, 0.05).normalize(); t.blade(m.plant, p.clone().add(v3(0, -len - 0.02, 0)).addScaledVector(d, 0.22), d.clone().negate(), 0.22, 0.045, v3(0, 0.1, 1), new THREE.Color([0xf6eedc, OCHRE, 0x5a5058][(i + k) % 3]), 1.05, 0.85); }
  }
}

// ── Vorplatz ────────────────────────────────────────

/** Ahnenpfahl: zwei geschnitzte, bemalte Gesichter übereinander, oben Geweih (0) oder Federkranz (1). Blick nach +Z. */
function ancestor(t: UrzeitBuilder, at: V, ry: number, kind: 0 | 1) {
  const { b, m, hi } = t, H = 3.1, r = 0.31, ochre = new THREE.Color(OCHRE), white = new THREE.Color(PAINT_WHITE), earth = new THREE.Color(EARTH), sun = new THREE.Color(SUN), seed = 1000 + kind * 40;
  b.within(frame(at, ry), () => {
    t.log(v3(0, -0.05, 0), v3(0, H, 0), r, r * 0.84, {
      mat: m.wood, tint: peeled(seed), seed, seg: 20, rings: 8, bend: 0.01, ground: true, knots: 1,
      stops: hi ? [0.32, 0.33, 0.46, 0.47, 1.6, 1.61, 1.74, 1.75, 2.86, 2.87] : [0.325, 0.465, 1.605, 1.745, 2.865],
      paint: (y) => (y > 0.325 && y < 0.465 ? ochre : y > 1.605 && y < 1.745 ? (kind ? ochre : white) : y > 2.865 ? ochre : null),
    });
    for (const [j, y] of [1.05, 2.3].entries()) {
      const z = 0.27 - j * 0.02, tone = j === kind ? white : sun, k = 1 - j * 0.06;
      // Gesichtsfeld, Braue, Nase, Augen, Mund mit Zähnen
      b.blob(m.wood, v3(0, y, z - 0.12), 0.3 * k, 0.5 * k, 0.19, tone, seed + j, 0.8, 0.01, 22, 14);
      for (const s of [-1, 1]) {
        b.beam(m.wood, v3(s * 0.02, y + 0.17, z + 0.09), v3(s * 0.33, y + 0.29, z - 0.06), 0.1, 0.1, earth, { w1: 0.06, h1: 0.06, bevel: 0.25 });
        b.blob(m.wood, v3(s * 0.13, y + 0.09, z + 0.05), 0.085, 0.055, 0.035, white, 3, 1, 0, 14, 7);
        b.blob(m.wood, v3(s * 0.125, y + 0.09, z + 0.075), 0.038, 0.042, 0.022, new THREE.Color(0x2e211a), 3, 1, 0, 10, 6);
        for (const [i, c] of [OCHRE, EARTH].entries()) if (hi) stroke(t, range(0, 1, 5).map((q) => v3(s * (0.12 + q * 0.13), y - 0.03 - i * 0.07 - q * 0.03, z + 0.076 - q * q * 0.075)), () => v3(s * 0.4, 0, 1).normalize(), 0.034, c);
      }
      b.beam(m.wood, v3(0, y + 0.2, z + 0.06), v3(0, y - 0.08, z + 0.15), 0.08, 0.08, ochre, { w1: 0.13, h1: 0.12, bevel: 0.25 });
      b.blob(m.wood, v3(0, y - 0.25, z + 0.045), 0.17, 0.075, 0.045, earth, 4, 0.8, 0, 16, 8);
      if (hi) for (let i = 0; i < 6; i++) b.block(m.stone, -0.11 + i * 0.044, y - 0.25 + (i % 2 ? 0.026 : -0.026), z + 0.088, 0.034, 0.045, 0.02, new THREE.Color(BONE));
    }
    if (kind === 0) b.within(frame(v3(0, H - 0.04, 0)), () => antlers(t, 0.95));
    else for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.24; b.beam(m.wood, v3(Math.sin(a) * 0.14, H - 0.06, -0.02), v3(Math.sin(a) * 0.72, H + 0.02 + Math.cos(a) * 0.68, -0.08), 0.1, 0.035, [ochre, white, new THREE.Color(TEAL)][i % 3], { up: v3(0, 0, 1), w1: 0.06 }); }
    for (let i = 0; i < (hi ? 10 : 5); i++) t.pebble(pol((i / (hi ? 10 : 5)) * TAU, 0.45, 0.08), 0.18, 0.13, 0.15, seed + i);
  });
}

/** Schnur mit bunten Wimpeln vom Baum zu einem Mast. */
function bunting(t: UrzeitBuilder, p: V, q: V, seed: number) {
  const { m, hi } = t, at = (k: number) => p.clone().lerp(q, k).add(v3(0, -Math.sin(k * Math.PI) * 0.75, 0)), n = hi ? 17 : 9, side = q.clone().sub(p).setY(0).normalize(), face = v3(side.z, 0.1, -side.x);
  t.tube(m.rope, range(0, 1, hi ? 24 : 5).map(at), hi ? 0.017 : 0.024, v3(0, 1, 0), shade(ROPE, seed), { sides: hi ? 4 : 3 });
  for (let i = 0; i < n; i++) {
    const c = at((i + 1) / (n + 1)), w = hi ? 0.13 : 0.2, h = 0.4 + hash01(seed + i) * 0.1, sw = (hash01(seed + i + 9) - 0.5) * 0.16, col = new THREE.Color([OCHRE, PAINT_WHITE, TEAL, SUN][i % 4]);
    for (const [u, k] of [[c.clone().addScaledVector(side, -w), 0.95], [c.clone().addScaledVector(side, w), 0.95], [c.clone().add(v3(face.x * sw, -h, face.z * sw)), 1.08]] as const) t.b.vertex(hi ? m.hide : m.parts.plant, u, face, u.x, u.y, col, k);
  }
}

function buildCourt(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  fireplace(t, FIRE, FIRE_R, 1200, 90);
  for (const [a, pelt] of [[1.25, [0xc78552, 0xf5e3c4, 0x8f5732]], [-1.25, [0xb7a590, 0xe9dcc4, 0x84705e]]] as const) seat(t, pol(a, 1.75, 0).add(FIRE), a, 1.3, 0.2, 1230 + a * 9, [...pelt]);
  ancestor(t, v3(-2.75, 0, 8.35), 0.12, 0);
  ancestor(t, v3(2.75, 0, 8.35), -0.12, 1);
  // Bannermasten neben der Vorhalle
  for (const [i, p] of FLAGS.entries()) {
    t.log(p.clone().setY(-0.05), p.clone().setY(5.0), 0.125, 0.08, { mat: m.wood, tint: peeled(1260 + i), seed: 1260 + i, seg: 14, rings: 13, knots: 2, ground: true, point: 0.4 });
    t.coil(p.clone().setY(4.32), v3(0, 1, 0), 0.095, 7, 0.02, 1262 + i);
    for (let k = 0; k < (hi ? 7 : 3); k++) t.pebble(pol(k * (hi ? 0.9 : 2.1), 0.26, 0.06).add(p), 0.16, 0.12, 0.13, 1270 + k + i * 9);
  }
  // Masten der Wimpelschnüre
  for (const [i, p] of MASTS.entries()) {
    t.log(p.clone().setY(-0.05), p.clone().setY(3.35), 0.1, 0.07, { mat: m.wood, tint: peeled(1300 + i), seed: 1300 + i, seg: 12, rings: 9, knots: 2, ground: true, point: 0.25, paint: (y) => (y > 2.5 && y < 2.75 ? new THREE.Color(OCHRE) : null) });
    t.coil(p.clone().setY(3.02), v3(0, 1, 0), 0.08, 5, 0.018, 1304 + i);
    bunting(t, pol(Math.atan2(p.x, p.z - C.z), 0.5, 7.7).add(C), p.clone().setY(3.02), 1310 + i * 20);
  }
  // Stoßzähne eines Mammuts als Tor vor den Seiteneingängen
  for (const s of [-1, 1]) b.within(frame(v3(s * 6.75, 0, C.z), (s * Math.PI) / 2), () => tuskArch(t, 1.15, 2.9, 0.2, 1400 + s));
  // Bemalte Findlinge an den Ecken
  const motifs = [['stag', 'hunter'], ['aurochs', 'hand'], ['sun', 'spiral'], ['hand', 'stag']] as const;
  for (const [i, a] of [0.62, 2.55, -2.55, -0.62].entries()) {
    const p = pol(a, i === 0 || i === 3 ? 9.05 : 8.9, 0.72), ry = i === 0 || i === 3 ? 0 : a, on = boulder(t, p, 1.0, 1.3, 0.62, 1450 + i * 13, { tint: [0xdcc6a2, 0xd0bb98, 0xe0caa6, 0xd6c09c][i], ry, moss: 0.35 });
    const nrm = v3(Math.sin(ry), 0.08, Math.cos(ry));
    for (const [k, mot] of motifs[i].entries()) paint(t, mot, k ? 0.5 : 0.85, (x, y) => on(v3(x / 1.0 + (k ? 0.12 : 0), (y + (k ? -0.42 : 0.32)) / 1.3, 0.95), 0.012), () => nrm, k ? EARTH : OCHRE);
    for (let k = 0; k < (hi ? 4 : 3); k++) t.pebble(pol(0.7 + k * (hi ? 1.57 : 2.1), 1.02, 0.09).multiply(v3(1, 1, 0.75)).applyAxisAngle(v3(0, 1, 0), ry).add(v3(p.x, 0, p.z)), 0.2, 0.14, 0.17, 1500 + k + i * 9);
  }
  // Rund um das Haus: Trommeln, Vorräte, Waffen, Brennholz
  drum(t, v3(-2.55, 0, 5.55), 0.42, 0.8, 1550); drum(t, v3(-3.25, 0, 5.05), 0.27, 0.56, 1553);
  const full = (x: number, z: number, r: number, h: number, seed: number, tones: number[], size?: number) => b.within(frame(v3(x, 0.01, z), seed), () => { basket(t, r, h, seed, false, undefined, false); basketFill(t, r, h, seed, tones, size); });
  full(2.5, 5.45, 0.33, 0.44, 1560, [0xc22f3c, 0xa82448, 0xdb4c46]); full(3.1, 4.95, 0.28, 0.36, 1563, [0xa8682f, 0xc4853f, 0x8a5226], 0.036);
  pouch(t, v3(3.6, 0.01, 5.35), 0.5, 1570);
  firewood(t, v3(3.9, 0.01, -6.0), 2.4, 10, 5, 0.8, 1680);
  TORCHES.forEach((p, i) => torch(t, p, 1900 + i * 5));
}

/** Eine Fassung der Halle; Banner und Flammen sind eigene, bewegte Gruppen. */
export function hallModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far);
  t.stones = [8, 5];
  yard(t, R, rim, (x, z, c) => {
    const road = Math.max(Math.exp(-Math.pow(x / 1.2, 2)) * smoothstep(z, 5, 7), Math.exp(-Math.pow((z - C.z) / 1.1, 2)) * smoothstep(Math.abs(x), 5, 7), Math.exp(-Math.pow(x / 1.1, 2)) * smoothstep(-z, 6, 8));
    c.lerp(new THREE.Color(0xe2c794), 0.45 * road).lerp(new THREE.Color(0xb9aa98), 0.65 * Math.exp(-Math.pow((Math.hypot(x - FIRE.x, z - FIRE.z) - 0.6) / 0.45, 2)));
    return 0.78 + 0.22 * smoothstep(Math.hypot(x, z - C.z), 5.3, 6.4);
  });
  t.b.within(frame(C), () => { for (const f of [buildBase, buildWalls, buildRoof, buildTree]) f(t); });
  // Die Vorhalle rechnet ab der Hausmitte, reicht aber gleich weit nach vorn
  t.b.within(frame(C.clone().setZ(C.z + 0.9)), () => buildPorch(t));
  buildCourt(t);
  dressYard(t, R, rim, 120, 95, (x, z) => { const r = Math.hypot(x, z - C.z); return r > 6 && Math.abs(x) > 1.5 && Math.abs(z - C.z) > 1.4; });
  const g = t.b.build([m.soil, m.ember]);
  FLAGS.forEach((p, i) => {
    const q = new UrzeitBuilder(m, !far, far);
    banner(q, 1.05, 2.1, { ground: i ? 0xf0dcb4 : OCHRE, motif: i ? 'stag' : 'sun', ink: i ? OCHRE : PAINT_WHITE, trim: i ? OCHRE : EARTH }, 1950 + i);
    const o = q.b.build();
    o.name = `banner${i}`;
    o.position.copy(p).add(v3(0, 4.22, 0.17));
    g.add(o);
  });
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

/** Halle des Häuptlings fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. */
export function buildHaeuptlingshalle(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'halle-1', (far) => hallModel(kit, far), 72);
  live(model);
  g.add(model);
  anims.push((t) => {
    FLAGS.forEach((_, i) => { for (const f of model.parts(`banner${i}`)) f.rotation.set(0.05 * Math.sin(t * 1.3 + i) + 0.025 * Math.sin(t * 3.1), 0.05 * Math.sin(t * 0.9 + i), 0); });
    TORCHES.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  fireEffects(g, daylight, anims, FIRE, FIRE_R, 1200, { intensity: 14, range: 14 });
  addSoftSmoke(g, daylight, anims, C.clone().add(v3(1.9, 5.5, 0.6)), { opacity: 0.16, size: 0.8 });
  torchGlow(g, kit, daylight, TORCHES);
  return g;
}
