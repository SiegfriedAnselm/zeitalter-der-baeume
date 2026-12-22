// Gemeinsame Teile der Weiden (Bronzezeit, Gruppe 3.2): Grasnarbe mit Blumen und Trittstellen, Feldsteinmauer, Riegelzaun, Weidetor,
// offener Stall, Tränke im Boden, Scheibenrad, Ochsenjoch und Hakenpflug. Alles in Metern, Boden bei y = 0.
import * as THREE from 'three';
import {
  BLUE, BRONZE, CREAM, gableField, innerWall, latticeWindow, LIMESTONE, OCHRE, onSide, orthostats, PLASTER, plasterWall, post, RED, STONE_TONES, stripe, tileRoof, WOOD, WOOD_DARK, WOOD_LIGHT,
  type Body, type BronzeMaterials,
} from './bronze';
import { ridgeRoll, thatch, type Ctx } from './jungstein';
import { hash01 } from './kit';
import { litter, still, WATER } from './landbau';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { paint, yard, type MOTIFS, type UrzeitBuilder } from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

/** Umriss einer Weide: Viereck mit runden Ecken, von Hand abgesteckt; `a` = Winkel ab der Vorderseite. */
export const pastureRim = (R: number, turn: number) => (a: number) => R * (0.955 - 0.05 * Math.cos(a * 4 + turn) + 0.012 * Math.sin(a * 3 + turn * 5));
/** Weg am Umriss entlang von Winkel `a0` bis `a1`. */
export const along = (rim: (a: number) => number, a0: number, a1: number) => (k: number) => { const a = lerp(a0, a1, k); return pol(a, rim(a), 0); };

// ── Boden und Gras ──────────────────────────────────

const GRASS = [0x86a944, 0x6f9838, 0x9db852, 0x7ba03e], BLOOM = [0xfaf4e4, 0xf2c83c, 0xe9663e, 0x9a86e0, 0xf6f0dc];
/** Dichte der kahlen Erde (0 = Wiese, 1 = festgetreten) an einer Stelle der Weide. */
export type Bare = (x: number, z: number) => number;
/** Kahle Stelle: Ellipse um (x, z) mit weichem Rand. */
export const worn = (x: number, z: number, cx: number, cz: number, rx: number, rz: number) => 1 - smoothstep(Math.hypot((x - cx) / rx, (z - cz) / rz), 0.55, 1.25);
/** Trittweg von (x0, z0) nach (x1, z1), halbe Breite `w`. */
export const trail = (x: number, z: number, x0: number, z0: number, x1: number, z1: number, w: number) => {
  const dx = x1 - x0, dz = z1 - z0, k = clamp(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz), 0, 1);
  return 1 - smoothstep(Math.hypot(x - x0 - dx * k, z - z0 - dz * k) + (soft(x * 1.3 + 20, z * 1.3 + 20, 701) - 0.5) * 0.5, w * 0.6, w * 1.7);
};

/**
 * Weide: Die Wiese der Karte bleibt sichtbar, nur `bare` ist kahl getreten. Darauf von nahem dichtes, abgefressenes Gras mit Blumen,
 * am Zaun höher. `blades` = Halme der Nahfassung.
 */
export function pasture(t: UrzeitBuilder, R: number, rim: (a: number) => number, bare: Bare, blades: number, seed: number) {
  const { b, m, hi } = t, up = v3(0, 1, 0), n = hi ? blades : Math.round(blades / 26);
  yard(t, R, () => R + 4, (x, z, c) => { c.lerp(new THREE.Color(0xe2c794), 0.35 * smoothstep(bare(x, z), 0.75, 1)); }, 0.8, (x, z) => clamp(bare(x, z), 0, 1));
  for (let i = 0; i < n; i++) {
    const s = seed + i * 5, a = hash01(s) * TAU, r = Math.sqrt(hash01(s + 1)) * (rim(a) + 0.25), x = Math.sin(a) * r, z = Math.cos(a) * r, d = bare(x, z);
    if (r > R - 0.15 || hash01(s + 2) < d * 1.6 - 0.1) continue;
    const edge = smoothstep(r, rim(a) - 0.7, rim(a) - 0.1), clump = soft(x * 0.8 + 40, z * 0.8 + 40, 702), h = (0.09 + 0.13 * clump * clump + hash01(s + 3) * 0.07 + edge * 0.16) * (1 - d * 0.5) * (hi ? 1 : 1.2);
    const q = hash01(s + 4) * TAU, dir = v3(Math.sin(q) * 0.45, 1, Math.cos(q) * 0.45).normalize(), c = shade(GRASS[Math.floor(hash01(s + 6) * 4)], s, 0.14).multiplyScalar(0.86 + 0.24 * clump);
    t.blade(m.plant, v3(x, 0.005, z), dir, h, hi ? 0.042 : 0.24, v3(Math.sin(q + 1.6), 0.2, Math.cos(q + 1.6)), c, 0.62, 1.12, up);
    if (i % (hi ? 34 : 5) || d > 0.2) continue;
    const f = shade(BLOOM[Math.floor(soft(x * 0.5 + 60, z * 0.5 + 60, 703) * 4.99)], s, 0.08), p = v3(x, h + 0.05, z);
    if (!hi) { b.blob(m.plant, p, 0.075, 0.045, 0.075, f, s, 1, 0, 5, 3); continue; }
    for (let k = 0; k < 5; k++) { const e = (k / 5) * TAU + s; t.blade(m.plant, p, v3(Math.sin(e), 0.25, Math.cos(e)).normalize(), 0.042, 0.04, up, f, 0.95, 1.08); }
  }
}

/** Ruhige Wasserstelle im Boden mit einem Kranz aus Steinen; `rx`, `rz` = halbe Achsen. */
export function pond(t: UrzeitBuilder, at: V, rx: number, rz: number, seed: number) {
  const { b, m, hi } = t, w = (a: number) => 1 + 0.09 * Math.sin(a * 3 + seed) + 0.05 * Math.sin(a * 5 + seed * 2), deep = new THREE.Color(0x4c7476), rimC = new THREE.Color(0x8d9c86);
  b.within(frame(at), () => {
    b.grid(m.parts.mound, range(0, TAU, hi ? 40 : 14), [0.96, 1.08, 1.3], (a, k) => ({ p: v3(Math.sin(a) * rx * w(a) * k, k < 1 ? 0.03 : k < 1.2 ? 0.1 : -0.02, Math.cos(a) * rz * w(a) * k), uv: [a * 2, k], c: shade(0x9c7c56, Math.floor(a * 4), 0.08) }), { closed: true, flip: true });
    b.grid(still(t), range(0, TAU, hi ? 40 : 14), [0.001, 0.5, 0.85, 1.02], (a, k) => ({ p: v3(Math.sin(a) * rx * w(a) * k, 0.055, Math.cos(a) * rz * w(a) * k), uv: [a, k], c: deep.clone().lerp(k > 0.9 ? rimC : new THREE.Color(WATER), smoothstep(k, 0.2, 1)) }), { closed: true, flip: true });
    const n = Math.round((Math.PI * (rx + rz)) / (hi ? 0.4 : 0.75));
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (hash01(seed + i) - 0.5) * 0.08, k = 1.06 + hash01(seed + i + 40) * 0.07, s = (hi ? 0.2 : 0.34) + hash01(seed + i + 80) * 0.08; if (Math.abs(a - 0.4) > 0.42) t.pebble(v3(Math.sin(a) * rx * w(a) * k, 0.07, Math.cos(a) * rz * w(a) * k), s, s * 0.62, s * 0.8, seed + i); }
  });
}

// ── Zäune und Tore ──────────────────────────────────

/** Niedrige Feldsteinmauer in großen, runden Steinen, obenauf eine Reihe hochkant; sparsam gebaut für lange Strecken. */
export function fieldWall(t: UrzeitBuilder, path: (k: number) => V, len: number, h: number, seed: number, thick = 0.46) {
  const { b, m, hi } = t, course = hi ? 0.24 : h / 2, step = hi ? 0.44 : 0.95, rows = Math.max(1, Math.round(h / course)), TONES = [0xe2cba4, 0xd2bc98, 0xeed8ae, 0xc6b498, 0xdcc096];
  const side = (k: number) => { const d = path(Math.min(1, k + 0.01)).sub(path(Math.max(0, k - 0.01))).normalize(); return v3(-d.z, 0, d.x); };
  for (const s of [-1, 1]) b.grid(m.stone, range(0, 1, Math.ceil(len / (hi ? 0.6 : 1.6))), [0, h * 0.9], (k, y) => ({ p: path(k).addScaledVector(side(k), s * thick * 0.3).setY(y), uv: [k * len, y], c: new THREE.Color(0x9c8464) }), { flip: s < 0 });
  for (let j = 0; j <= (hi ? rows : rows - 1); j++) for (let q = hash01(seed + j) * -0.25, i = 0; q < len - step * 0.3; i++) {
    const s = seed + j * 211 + i * 3, cap = j === rows, W = step * (cap ? 0.62 : 0.75 + hash01(s) * 0.6), k = clamp((q + W / 2) / len, 0, 1), d = side(k);
    q += W;
    if (cap && hash01(s + 8) < 0.1) continue;
    b.within(frame(path(k).setY((j + (cap ? 0.42 : 0.5)) * course), Math.atan2(d.x, d.z) + (hash01(s + 5) - 0.5) * 0.25, 0, (hash01(s + 6) - 0.5) * (cap ? 0.5 : 0.14)), () =>
      b.blob(m.stone, v3(0, 0, (hash01(s + 7) - 0.5) * 0.06), (W / 2) * 1.2, course * (cap ? 0.74 : 0.7), (thick / 2) * (cap ? 0.8 : 1 - j * 0.03), shade(TONES[Math.floor(hash01(s + 2) * 5)], s, 0.1), s, 0.8, hi ? 0.05 : 0, hi ? 8 : 5, hi ? 5 : 3));
  }
}

export interface RailStyle { post: number; cap?: number; rails: number[]; rail: number; h: number; gap: number; rough?: boolean }
/** Riegelzaun entlang `path(0…1)`: Pfosten mit Kappe, dazwischen Riegel in den Höhen `rails`; `rough` = krumm gespaltenes Holz. */
export function railFence(t: UrzeitBuilder, m: BronzeMaterials, path: (k: number) => V, len: number, st: RailStyle, seed: number) {
  const { b } = t, n = Math.max(1, Math.round(len / st.gap)), at = (i: number) => path(i / n), w = st.rough ? 0.17 : 0.15;
  for (let i = 0; i <= n; i++) {
    const p = at(i), lean = st.rough ? (hash01(seed + i) - 0.5) * 0.08 : 0, h = st.h * (st.rough ? 0.95 + hash01(seed + i + 9) * 0.14 : 1), d = path(Math.min(1, (i + 0.1) / n)).sub(path(Math.max(0, (i - 0.1) / n))), ry = Math.atan2(d.x, d.z);
    b.within(frame(p, ry), () => {
      b.beam(m.wood, v3(0, -0.05, 0), v3(lean, h, 0), w, w, shade(st.post, seed + i, 0.08), { up: v3(0, 0, 1), bevel: 0.22, w1: w * 0.86, h1: w * 0.86 });
      if (st.cap !== undefined) b.block(m.wood, lean, h + 0.04, 0, w * 1.35, 0.1, w * 1.35, new THREE.Color(st.cap), 'y', 0.2);
    });
    if (i === n) continue;
    const q = at(i + 1), e = q.clone().sub(p).normalize();
    for (const [j, y] of st.rails.entries()) { const s = seed + i * 7 + j * 3, jit = st.rough ? 0.09 : 0; b.beam(m.wood, p.clone().addScaledVector(e, -0.12).setY(y + (hash01(s) - 0.5) * jit), q.clone().addScaledVector(e, 0.12).setY(y + (hash01(s + 1) - 0.5) * jit), 0.065, 0.13, shade(st.rail, s, 0.16), { bevel: 0.24, w1: st.rough ? 0.05 : 0.065, h1: st.rough ? 0.1 : 0.13 }); }
  }
}

/** Gatterflügel aus Riegeln mit Schrägstrebe; Angel bei `at`, läuft im gedrehten System nach +X. */
export function gateLeaf(t: UrzeitBuilder, m: BronzeMaterials, at: V, ry: number, w: number, h: number, seed: number, color = WOOD_LIGHT) {
  const { b } = t;
  b.within(frame(at, ry), () => {
    for (const x of [0.08, w - 0.06]) b.block(m.wood, x, h / 2 + 0.12, 0, 0.1, h, 0.09, shade(WOOD, seed + x, 0.08), 'y', 0.2);
    for (let i = 0; i < 4; i++) b.block(m.wood, w / 2, 0.24 + (i / 3) * (h - 0.24), 0, w, 0.1, 0.055, shade(color, seed + i, 0.12), 'x', 0.2);
    b.beam(m.wood, v3(0.08, 0.24, 0.045), v3(w - 0.08, h, 0.045), 0.035, 0.1, shade(WOOD, seed + 7), { bevel: 0.2 });
    if (!b.far) for (const y of [0.24, h]) b.block(m.bronze, 0.22, y, 0.035, 0.42, 0.05, 0.014, new THREE.Color(BRONZE), 'x', 0);
  });
}

/** Weidetor zwischen den Punkten `p` und `q`: rote Pfosten, Querbalken mit Spiralband, ein offener Flügel. Rückgabe: Mitte des Balkens. */
export function pastureGate(t: UrzeitBuilder, m: BronzeMaterials, p: V, q: V, h: number, seed: number): THREE.Matrix4 {
  const { b } = t, d = q.clone().sub(p), W = d.length(), ry = Math.atan2(-d.z, d.x), mid = p.clone().lerp(q, 0.5);
  b.within(frame(mid, ry), () => {
    for (const s of [-1, 1]) post(b, m, (s * W) / 2, 0, 0, h, 0.24, seed + s);
    b.block(m.wood, 0, h + 0.12, 0, W + 1.0, 0.26, 0.26, shade(WOOD, seed, 0.05), 'x', 0.1);
    for (const f of [-1, 1]) b.quad(m.spiral, ...([v3(f * -W * 0.42, h + 0.02, f * 0.134), v3(f * W * 0.42, h + 0.02, f * 0.134), v3(f * W * 0.42, h + 0.22, f * 0.134), v3(f * -W * 0.42, h + 0.22, f * 0.134)] as [V, V, V, V]), new THREE.Color(0xffffff), 1, [0, 0]);
    for (const s of [-1, 1]) b.block(m.wood, s * (W / 2 + 0.5), h + 0.12, 0, 0.1, 0.34, 0.34, new THREE.Color(OCHRE), 'y', 0.12);
  });
  gateLeaf(t, m, p.clone().addScaledVector(d, 0.14 / W), ry + 1.15, W - 0.34, 1.12, seed + 5);
  return frame(mid.setY(h + 0.24), ry);
}

// ── Offener Stall ───────────────────────────────────

export interface ShedStyle {
  /** Lehmboden statt Einstreu, für Werkstätten mit Feuer. */
  earth?: boolean;
  ridge: number; roof: 'tile' | 'straw'; seed: number;
  /** Zahl der offenen Buchten vorn. */
  bays: number;
  wall?: number; band?: number; motif?: keyof typeof MOTIFS; ink?: number; windows?: number[];
}
/** Langer Stall mit First entlang X: drei verputzte Wände auf Quadern, vorn offen zwischen roten Pfosten, innen dicke Einstreu. */
export function openShed(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx, H: Body, st: ShedStyle) {
  const { b, hi } = t, W = H.x1 - H.x0, D = (H.z1 - H.z0) / 2, zc = (H.z0 + H.z1) / 2, cx = (H.x0 + H.x1) / 2, wall = st.wall ?? PLASTER, band = st.band ?? RED;
  for (const side of ['back', 'left', 'right'] as const) onSide(b, H, side, (w) => {
    const holes = side === 'back' ? (st.windows ?? []).map((q) => ({ x: q, y: H.top * 0.56, w: 0.7, h: 0.5 })) : [];
    plasterWall(b, m, w, H.top, holes, st.seed + w, wall);
    orthostats(b, m, w, 0.55, st.seed + 10 + w);
    stripe(b, m, w, 0.68, 0.14, band);
    holes.forEach((q, i) => latticeWindow(b, m, q, st.seed + 20 + i, i % 2 ? BLUE : RED));
    if (side !== 'back' && st.motif) paint(t, st.motif, Math.min(1.25, H.top * 0.56), (px, y) => v3((side === 'left' ? 1 : -1) * 0 + px, H.top * 0.62 + y, 0.012), () => v3(0, 0, 1), st.ink ?? RED);
  }, 0);
  for (const side of ['back', 'left', 'right'] as const) innerWall(b, m, H, side, 0, H.top + 0.1, 0xf4deb2, 0.34);
  // Rückwand innen: roter Streifen, darüber in jeder Bucht das Tier des Hauses
  b.block(m.wood, cx, H.top * 0.5, H.z0 + 0.36, W - 0.7, 0.09, 0.02, shade(band, 2, 0.04), 'x', 0);
  if (st.motif) for (let i = 0; i < st.bays; i++) paint(t, st.motif, Math.min(1.05, H.top * 0.46), (px, y) => v3(lerp(H.x0 + 0.14, H.x1 - 0.14, (i + 0.5) / st.bays) + px, H.top * 0.75 + y, H.z0 + 0.365), () => v3(0, 0, 1), st.ink ?? RED);
  const P = range(H.x0 + 0.14, H.x1 - 0.14, st.bays);
  P.forEach((px, i) => { post(b, m, px, H.z1 - 0.08, 0, H.top, 0.22, st.seed + 30 + i); if (hi) for (const s of [-1, 1]) if (px + s * 0.55 > H.x0 && px + s * 0.55 < H.x1) b.beam(m.wood, v3(px + s * 0.09, H.top - 0.6, H.z1 - 0.08), v3(px + s * 0.55, H.top + 0.02, H.z1 - 0.08), 0.1, 0.1, shade(WOOD, i + s), { bevel: 0.2 }); });
  b.block(m.wood, cx, H.top + 0.1, H.z1 - 0.08, W + 0.2, 0.22, 0.28, shade(WOOD, 3), 'x', 0.08);
  const n = b.far ? 5 : Math.round(W / 0.75);
  for (let i = 0; i < n; i++) b.block(m.stone, lerp(H.x0, H.x1, (i + 0.5) / n), 0.04, H.z1 + 0.04, W / n - 0.014, 0.12, 0.4, pick(STONE_TONES, i + st.seed), 'x', 0.12);
  // Einstreu oder gestampfter Lehm
  if (st.earth) b.quad(m.stone, v3(H.x0 + 0.1, 0.09, H.z1), v3(H.x1 - 0.1, 0.09, H.z1), v3(H.x1 - 0.1, 0.09, H.z0 + 0.1), v3(H.x0 + 0.1, 0.09, H.z0 + 0.1), shade(0xc79f74, st.seed, 0.04));
  else {
  b.grid(t.m.straw, range(H.x0 + 0.1, H.x1 - 0.1, hi ? Math.round(W * 4) : 5), range(-H.z1 + 0.1, -H.z0 - 0.1, hi ? 9 : 1), (px, nz) => ({ p: v3(px, 0.06 + 0.13 * soft(px * 2 + 30, nz * 2 + 30, 711) * smoothstep(nz, -H.z1 + 0.1, -H.z1 + 0.7), -nz), uv: [px, nz], c: shade(0xe6c27a, Math.floor(px * 4) + Math.floor(nz * 3) * 7, 0.1) }));
  litter(t, x, Math.round(W * 26), (i) => v3(lerp(H.x0 + 0.25, H.x1 - 0.25, hash01(st.seed + i * 3)), 0.12, lerp(H.z0 + 0.35, H.z1 - 0.1, hash01(st.seed + i * 3 + 1))), st.seed + 50, 0.36);
  }
  // Dach
  b.quad(m.wood, v3(H.x1, H.top + 0.06, H.z1), v3(H.x0, H.top + 0.06, H.z1), v3(H.x0, H.top + 0.06, H.z0), v3(H.x1, H.top + 0.06, H.z0), shade(WOOD_DARK, 4).multiplyScalar(0.75), 0.9);
  const eave = H.top + 0.2;
  for (const s of [-1, 1]) gableField(b, m, s > 0 ? H.x1 : H.x0, zc, D, H.top, st.ridge - H.top - 0.05, s, wall);
  if (st.roof === 'tile') tileRoof(b, m, H.x0 - 0.3, H.x1 + 0.3, zc, D + 0.1, eave, st.ridge, 0.36, 7, st.seed + 60, 0.27);
  else {
    const L = W + 0.7, o = 0.42, k0 = o / (D + o);
    for (const e of [-1, 1]) thatch(x, (s, k) => v3(cx + e * (s - L / 2), lerp(eave - (o * (st.ridge - eave)) / D, st.ridge, k) - 0.08 * Math.sin(clamp(k, 0, 1) * Math.PI), zc + e * lerp(D + o, 0.01, k)), { S: L, closed: false, courses: 5, run: Math.hypot(D + o, st.ridge - eave) * (1 + k0 * 0.1), thick: 0.2, seed: st.seed + 70 + e, density: 0.34, cell: 0.28 });
    ridgeRoll(x, (k) => v3(lerp(cx - L / 2 - 0.05, cx + L / 2 + 0.05, k), st.ridge + 0.13, zc), v3(0, 0, 1), 0.18, Math.round(W / 1.1), st.seed + 80);
  }
}

// ── Gerät für Ochsen ────────────────────────────────

/** Scheibenrad aus drei Bohlen mit Bronzereifen; Achse entlang X, Mitte bei `at`. */
export function discWheel(t: UrzeitBuilder, m: BronzeMaterials, at: V, r: number, turn: number) {
  const { b } = t;
  b.within(frame(at, 0, turn, 0), () => b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => {
    b.lathe(m.wood, [[0.001, -0.05], [r - 0.02, -0.05], [r - 0.02, 0.05], [0.001, 0.05]], 28, () => shade(WOOD_LIGHT, 3));
    b.lathe(m.bronze, [[r - 0.03, -0.055], [r, -0.055], [r, 0.055], [r - 0.03, 0.055]], 28, () => new THREE.Color(BRONZE));
    b.lathe(m.wood, [[0.001, -0.16], [0.09, -0.16], [0.13, -0.03], [0.13, 0.03], [0.09, 0.16], [0.001, 0.16]], 14, () => shade(RED, 2));
    if (!b.far) for (const f of [-1, 1]) { for (const z of [-r * 0.36, r * 0.36]) b.block(m.wood, 0, f * 0.055, z, 0.012, 0.012, r * 0.1, shade(WOOD_DARK, 1), 'z', 0); for (const px of [-r * 0.45, r * 0.45]) b.block(m.wood, px, f * 0.062, 0, 0.09, 0.03, r * 1.45, shade(WOOD, px), 'z', 0.15); }
  }));
}

/** Doppeljoch für zwei Ochsen entlang X; Ursprung = Mitte des Balkens. */
export function yoke(t: UrzeitBuilder, m: BronzeMaterials, at: THREE.Matrix4, seed: number) {
  const { b, hi } = t;
  b.within(at, () => {
    t.tube(m.wood, range(-1, 1, hi ? 22 : 6).map((k) => v3(k * 0.95, 0.09 * Math.cos(k * TAU), 0)), (k) => 0.062 - 0.02 * Math.abs(k * 2 - 1), v3(0, 0, 1), shade(RED, seed, 0.05), { sides: hi ? 9 : 4 });
    for (const s of [-1, 1]) {
      if (hi) t.tube(m.wood, range(0, 1, 14).map((k) => v3(s * 0.48 + Math.cos(k * Math.PI) * 0.19, -0.02 - Math.sin(k * Math.PI) * 0.46, 0)), 0.024, v3(0, 0, 1), shade(WOOD_LIGHT, seed + s), { sides: 6 });
      b.blob(m.bronze, v3(s * 0.96, 0.09, 0), 0.055, 0.055, 0.055, new THREE.Color(BRONZE), 1, 1, 0, 9, 6);
    }
    b.lathe(m.bronze, [[0.085, 0.02], [0.095, 0.06], [0.095, 0.12], [0.085, 0.15]], 12, () => new THREE.Color(BRONZE));
  });
}

/** Hakenpflug (Arl) mit Bronzeschar, Deichsel nach +Z; Schar steckt im Boden. */
export function ard(t: UrzeitBuilder, m: BronzeMaterials, at: V, ry: number, seed: number) {
  const { hi } = t, sides = hi ? 8 : 4;
  t.b.within(frame(at, ry), () => {
    t.tube(m.wood, [v3(0, 1.05, -0.95), v3(0, 0.7, -0.72), v3(0, 0.3, -0.42), v3(0, 0.02, 0.05)], (k) => 0.045 + 0.025 * k, v3(1, 0, 0), shade(WOOD, seed), { sides });
    t.b.beam(m.wood, v3(-0.26, 1.03, -0.94), v3(0.26, 1.03, -0.94), 0.05, 0.05, shade(WOOD_LIGHT, seed), { bevel: 0.25 });
    t.tube(m.wood, range(0, 1, hi ? 10 : 3).map((k) => v3(0, 0.3 + 0.62 * Math.sin(k * 1.9), -0.42 + k * 3.0)), (k) => 0.065 - 0.022 * k, v3(1, 0, 0), shade(WOOD_LIGHT, seed + 2), { sides });
    t.b.beam(m.bronze, v3(0, 0.12, -0.1), v3(0, -0.06, 0.34), 0.17, 0.05, new THREE.Color(BRONZE), { w1: 0.02, h1: 0.02, bevel: 0.2 });
  });
  const f = v3(Math.sin(ry), 0, Math.cos(ry));
  yoke(t, m, frame(at.clone().addScaledVector(f, 2.52).setY(at.y + 0.98), ry), seed + 5);
}

/** Heller Steinsockel als Pfeiler mit Deckplatte. */
export function pillar(t: UrzeitBuilder, m: BronzeMaterials, at: V, w: number, h: number, seed: number) {
  const { b } = t, n = b.far ? 1 : Math.round(h / 0.42);
  for (let i = 0; i < n; i++) b.block(m.stone, at.x, at.y + ((i + 0.5) / n) * h, at.z, w * (1 - 0.02 * (i % 2)), h / n - 0.012, w, pick(STONE_TONES, seed + i), 'y', 0.06);
  b.block(m.stone, at.x, at.y + h + 0.06, at.z, w * 1.28, 0.14, w * 1.28, shade(LIMESTONE, seed, 0.04), 'y', 0.08);
  b.block(m.wood, at.x, at.y + h - 0.12, at.z, w * 1.05, 0.12, w * 1.05, new THREE.Color(BLUE), 'y', 0.02);
}
export const CAPS = { red: { post: RED, cap: CREAM, rails: [0.45, 0.8, 1.12], rail: WOOD_LIGHT, h: 1.25, gap: 1.9 }, rough: { post: 0xa9825a, rails: [0.4, 0.74, 1.08], rail: 0xd2ab7a, h: 1.32, gap: 2.1, rough: true } } satisfies Record<string, RailStyle>;
