// Gemeinsame Teile für Bildung und Kultur der Antike (zuerst Lyzeum, Theater, Volksbildung, Festplatz, Bildhauer): runde Bauglieder
// (Stufen im Bogen, Ringgebälk, Kegeldach), Getriebe und Schöpfrad, bemalte Ausschneidefiguren der Bühne, griechische Schrift,
// Regale voller Schriftrollen, Theatermasken, Eule und Pferd. Materialien und Säulen: `antike.ts`, Rahmen: `antikhof.ts`.
import * as THREE from 'three';
import { AntikBin, BAND, BLUE, GOLD, IVORY, marble, OAK, PURE, RED, TILES, type AntikMaterials, type P2 } from './antike';
import type { Antik } from './antikhof';
import { scroll, type BronzeMaterials } from './bronze';
import { hash01 } from './kit';
import { frame, pick, pol, range, shade, TAU, v3, type V } from './teile';
import { stroke, type UrzeitBuilder } from './urzeit';

const { lerp } = THREE.MathUtils;

// ── Runde Bauglieder ────────────────────────────────

export interface Arc { r0: number; r1: number; y0: number; y1: number; a0: number; a1: number }
/** Stein im Bogen um den Ursprung (Winkel wie `pol`: 0 = +Z). Oben, innen und an den Enden geschlossen, außen mit `outer`. */
export function arcSlab(b: AntikBin, mat: THREE.Material, q: Arc, tint: THREE.Color, o: { outer?: boolean; inner?: boolean; bev?: number; ends?: boolean; tile?: number; seg?: number } = {}) {
  const { r0, r1, y0, y1, a0, a1 } = q, n = o.seg ?? Math.max(1, Math.round(((a1 - a0) * r1) / (b.far ? 1.6 : 0.42))), e = b.far ? 0 : o.bev ?? 0.015, T = o.tile ?? 1.6, uv = [hash01(a0 * 9 + r0), hash01(a1 * 7 + y1)];
  for (let i = 0; i < n; i++) {
    const p = lerp(a0, a1, i / n), s = lerp(a0, a1, (i + 1) / n), u = [uv[0] + (i * (s - p) * r1) / T, uv[1]];
    b.quad(mat, pol(p, r1, y1), pol(s, r1, y1), pol(s, r0 + e, y1), pol(p, r0 + e, y1), tint, T, u);
    if (o.inner !== false) b.quad(mat, pol(s, r0, y0), pol(p, r0, y0), pol(p, r0, y1 - e), pol(s, r0, y1 - e), tint, T, u, [0.74, 0.97]);
    if (e && o.inner !== false) b.quad(mat, pol(s, r0, y1 - e), pol(p, r0, y1 - e), pol(p, r0 + e, y1), pol(s, r0 + e, y1), tint, T, u, [1.06, 1.06]);
    if (o.outer) b.quad(mat, pol(p, r1, y0), pol(s, r1, y0), pol(s, r1, y1), pol(p, r1, y1), tint, T, u, [0.84, 1]);
  }
  if (o.ends === false) return;
  b.quad(mat, pol(a0, r0, y0), pol(a0, r1, y0), pol(a0, r1, y1), pol(a0, r0, y1), tint, T, uv, [0.8, 1]);
  b.quad(mat, pol(a1, r1, y0), pol(a1, r0, y0), pol(a1, r0, y1), pol(a1, r1, y1), tint, T, uv, [0.8, 1]);
}
/** Ein Ring oder Bogen aus einzelnen Steinen mit Fugen. */
export function arcStones(b: AntikBin, mat: THREE.Material, q: Arc, len: number, tone: (s: number) => THREE.Color, seed: number, o: Parameters<typeof arcSlab>[4] = {}) {
  const n = Math.max(1, Math.round(((q.a1 - q.a0) * (q.r0 + q.r1)) / 2 / (b.far ? len * 3 : len))), gap = b.far ? 0 : 0.005 / q.r1;
  for (let i = 0; i < n; i++) arcSlab(b, mat, { ...q, y1: q.y1 - (b.far ? 0 : hash01(seed + i) * 0.008), a0: lerp(q.a0, q.a1, i / n) + gap, a1: lerp(q.a0, q.a1, (i + 1) / n) - gap }, tone(seed + i * 7), { ends: !b.far, ...o });
}
/** Rundes Pflaster: Kreis aus Platten in Ringen um den Ursprung. */
export function roundPaving(b: AntikBin, m: AntikMaterials, r0: number, r1: number, y: number, size: number, seed: number, tone: (r: number, s: number) => THREE.Color) {
  const n = Math.max(1, Math.round((r1 - r0) / (b.far ? size * 2 : size)));
  for (let i = 0; i < n; i++) { const p = lerp(r0, r1, i / n), q = lerp(r0, r1, (i + 1) / n), off = hash01(seed + i) * TAU; arcStones(b, m.marble, { r0: p + 0.006, r1: q - 0.006, y0: y - 0.06, y1: y, a0: off, a1: off + TAU }, size * 1.3, (s) => tone((p + q) / 2, s), seed + i * 50, { bev: 0.008, ends: false, inner: !b.far }); }
}
/** Zierband rund um den Ursprung. */
export function ringBand(b: AntikBin, m: AntikMaterials, r: number, y0: number, y1: number, band: number, n: number, a0 = 0, a1 = TAU, mat = m.paint) {
  if (b.far) n = Math.min(n, 14);
  for (let i = 0; i < n; i++) { const p = lerp(a0, a1, i / n), q = lerp(a0, a1, (i + 1) / n); b.band(mat, pol(p, r, y0), pol(q, r, y0), pol(q, r, y1), pol(p, r, y1), band, Math.max(1, ((q - p) * r) / (y1 - y0))); }
}
/** Gebälk im Kreis: Architrav mit Mäander, roter Fries mit blauen Triglyphen und Goldscheiben, Kranzgesims. Rückgabe: Oberkante. */
export function ringEntablature(b: AntikBin, m: AntikMaterials, R: number, y: number, k: number, axes: number, seed: number, seg = 48): number {
  const D = 0.5 * k, a = y + 0.34 * k, f = a + 0.4 * k, g = f + 0.15 * k, white = marble(seed), red = new THREE.Color(RED);
  b.lathe(m.marble, [[R - D, y], [R, y], [R, a - 0.05 * k], [R + 0.03 * k, a - 0.05 * k], [R + 0.03 * k, a], [R - 0.04 * k, a]], seg, (_q, i) => (i > 2 ? red : white), 1.6);
  b.lathe(m.marble, [[R - 0.05 * k, a], [R - 0.05 * k, f]], seg, () => red);
  b.lathe(m.marble, [[R - 0.05 * k, f], [R + 0.3 * k, f], [R + 0.3 * k, g], [R - D - 0.06 * k, g], [R - D - 0.06 * k, f], [R - D, f], [R - D, y]], seg, () => white, 1.6);
  ringBand(b, m, R + 0.004, y + 0.08 * k, a - 0.07 * k, BAND.meander, seg);
  ringBand(b, m, R + 0.304 * k, f + 0.02 * k, g - 0.015 * k, BAND.leaf, seg);
  const n = axes * 2;
  for (let i = 0; i < n; i++) {
    const q = (i / n) * TAU;
    b.within(frame(pol(q, R, 0), q), () => {
      if (b.far) { b.quad(m.marble, v3(-0.12 * k, a, 0), v3(0.12 * k, a, 0), v3(0.12 * k, f, 0), v3(-0.12 * k, f, 0), new THREE.Color(BLUE)); return; }
      for (let j = -1; j <= 1; j++) b.block(m.marble, j * 0.083 * k, (a + f) / 2, -0.012 * k, 0.068 * k, f - a, 0.05 * k, shade(BLUE, seed + i * 3 + j, 0.06), 'y', 0.2);
    });
    if (!b.far) b.within(frame(pol(q + Math.PI / n, R - 0.05 * k, (a + f) / 2), q + Math.PI / n, Math.PI / 2), () => b.lathe(m.gold, [[0.13 * k, 0], [0.13 * k, 0.02], [0.08 * k, 0.03], [0.04 * k, 0.02], [0.001, 0.045]], 12, () => shade(GOLD, seed + i, 0.08)));
  }
  return g;
}
/** Kegeldach aus Tonziegeln mit Deckziegeln und Stirnziegeln, oben ein goldener Pinienzapfen. */
export function coneRoof(b: AntikBin, m: AntikMaterials, R: number, y: number, rise: number, n: number, rows: number, seed: number) {
  if (b.far) { n = Math.round(n / 2); rows = 2; }
  const at = (a: number, k: number, lift = 0) => pol(a, Math.max(0.03, R * (1 - k)) + lift * 0.3, y + rise * Math.pow(Math.max(0, k), 0.93) + lift);
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, k0 = r / rows, k1 = (r + 1) / rows, id = seed + r * 37 + i * 5, lift = 0.05 + hash01(id) * 0.014;
    b.quad(m.clay, at(a0, k0, lift), at(a1, k0, lift), at(a1, k1, 0.012), at(a0, k1, 0.012), pick(TILES, id), 0.8, [hash01(id), 0], [1.04, 0.82]);
    if (!b.far) b.quad(m.clay, at(a0, k0, 0), at(a1, k0, 0), at(a1, k0, lift), at(a0, k0, lift), pick(TILES, id), 0.8, [0, 0], [0.55, 0.85]);
    if (r < rows - 1 || i % 2 === 0) b.beam(m.clay, at(a0, k0 - 0.01, 0.05), at(a0, k1, 0.03), 0.13 * (1 - k0 * 0.5), 0.08, pick(TILES, id + 3), { w1: 0.1 * (1 - k1 * 0.6), up: v3(0, 1, 0), bevel: 0.3, ends: r === 0 });
  }
  if (!b.far) for (let i = 0; i < n; i++) b.within(frame(at((i / n) * TAU, 0, 0.05), (i / n) * TAU), () => { for (const f of [-1, 0, 1]) b.within(frame(v3(0, 0.02, 0.05), 0, 0, -f * 0.7), () => b.blob(m.marble, v3(0, 0.08, 0), 0.03, 0.085, 0.02, new THREE.Color(i % 2 ? IVORY : 0xe9a13e), i + f, 1, 0, 5, 3)); });
  b.within(frame(v3(0, y + rise, 0)), () => {
    b.lathe(m.gold, [[0.2, -0.06], [0.2, 0], [0.1, 0.05], [0.07, 0.12], [0.15, 0.2], [0.17, 0.3], [0.12, 0.44], [0.001, 0.58]], 18, () => new THREE.Color(GOLD));
    if (!b.far) for (let k = 0; k < 40; k++) { const t = k / 40, q = 0.155 * Math.sin(Math.PI * (0.3 + 0.65 * t)) + 0.015; b.blob(m.gold, pol(k * 2.4, q, 0.18 + t * 0.36), 0.035, 0.03, 0.022, shade(GOLD, k, 0.14), k, 1, 0, 5, 3); }
  });
}

// ── Getriebe ────────────────────────────────────────

/** Zahnrad, Achse Y, Mitte im Ursprung. `up` = Zähne stehen nach oben (Kammrad). */
export function gear(b: AntikBin, mat: THREE.Material, r: number, th: number, teeth: number, tint: THREE.Color, up = false) {
  const h = th / 2;
  b.lathe(mat, [[r * 0.72, -h], [r, -h], [r, h], [r * 0.72, h], [r * 0.72, -h]], Math.max(16, teeth), () => tint);
  b.lathe(mat, [[0.001, -h * 1.5], [r * 0.2, -h * 1.5], [r * 0.2, h * 1.5], [0.001, h * 1.5]], 12, () => tint);
  for (let k = 0; k < 4; k++) b.beam(mat, pol((k / 4) * TAU, r * 0.15, 0), pol((k / 4) * TAU, r * 0.76, 0), r * 0.13, th * 0.8, tint, { bevel: 0.15 });
  if (b.far) return;
  const w = (TAU * r) / teeth / 2;
  for (let k = 0; k < teeth; k++) { const a = (k / teeth) * TAU; if (up) b.beam(mat, pol(a, r * 0.9, h), pol(a, r * 0.9, h + w * 1.6), w, w, tint, { bevel: 0.2 }); else b.beam(mat, pol(a, r * 0.98, 0), pol(a, r + w * 1.3, 0), w * 1.1, th * 0.9, tint, { w1: w * 0.6, bevel: 0 }); }
}
/** Oberschlächtiges Wasserrad, Achse X, Mitte im Ursprung: zwei Kränze, Speichen und schräge Schaufelkästen. */
export function bucketWheel(b: AntikBin, m: AntikMaterials, R: number, w: number, n: number, seed: number) {
  const c = (s: number) => shade(OAK, seed + s, 0.09), P = (a: number, r: number, x: number) => v3(x, Math.cos(a) * r, Math.sin(a) * r), N = b.far ? 10 : n * 2;
  for (const s of [-1, 1]) {
    for (let i = 0; i < N; i++) { const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU; b.beam(m.wood, P(a0, R * 0.9, (s * w) / 2), P(a1, R * 0.9, (s * w) / 2), 0.05, R * 0.2, c(i + s), { up: P((a0 + a1) / 2, 1, 0), bevel: 0.08, ends: false }); }
    // durchgehender Ring in den Felgen: schließt die Fugen zwischen den Stücken
    if (!b.far) b.within(frame(v3((s * w) / 2, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m.wood, [[R * 0.81, -0.018], [R * 0.982, -0.018], [R * 0.982, 0.018], [R * 0.81, 0.018], [R * 0.81, -0.018]], N, () => c(29)));
    for (let k = 0; k < 6; k++) b.beam(m.wood, P((k / 6) * TAU, 0.05, (s * w) / 2), P((k / 6) * TAU, R * 0.84, (s * w) / 2), 0.05, 0.06, c(k + 30), { bevel: 0.15 });
  }
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; b.beam(m.wood, P(a, R * 0.8, 0), P(a - 0.2, R * 0.99, 0), w - 0.04, 0.025, c(i + 50), { up: P(a + Math.PI / 2, 1, 0), bevel: 0, ends: false }); }
  b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.001, -w / 2 - 0.06], [0.1, -w / 2 - 0.05], [0.1, w / 2 + 0.05], [0.001, w / 2 + 0.06]], 14, () => new THREE.Color(0xc98d4c)));
}

// ── Bühnenbilder ────────────────────────────────────

/** Aus Holz gesägte, bemalte Figur: Umriss in der XY-Ebene, Dicke `th` um z = 0. */
export function cutout(b: AntikBin, mat: THREE.Material, shape: P2[], th: number, tint: THREE.Color | ((x: number, y: number) => THREE.Color), z = 0) {
  const s = shape.map(([x, y]) => new THREE.Vector2(x, y));
  if (THREE.ShapeUtils.isClockWise(s)) s.reverse();
  const c = typeof tint === 'function' ? tint : () => tint, put = (p: THREE.Vector2, zz: number, n: V, k = 1) => b.vertex(mat, v3(p.x, p.y, z + zz), n, p.x, p.y, c(p.x, p.y), k);
  for (const t of THREE.ShapeUtils.triangulateShape(s, [])) {
    for (const i of t) put(s[i], th / 2, v3(0, 0, 1));
    for (const i of [t[0], t[2], t[1]]) put(s[i], -th / 2, v3(0, 0, -1));
  }
  if (b.far) return;
  s.forEach((p, i) => { const q = s[(i + 1) % s.length], n = v3(q.y - p.y, p.x - q.x, 0).normalize(); for (const [e, zz] of [[p, th / 2], [p, -th / 2], [q, -th / 2], [p, th / 2], [q, -th / 2], [q, th / 2]] as const) put(e, zz, n, 0.7); });
}
/** Weiche geschlossene Kurve durch die Punkte. */
export const smooth = (pts: P2[], n: number): P2[] => new THREE.CatmullRomCurve3(pts.map(([x, y]) => v3(x, y, 0)), true, 'catmullrom', 0.5).getPoints(n).slice(0, -1).map((p): P2 => [p.x, p.y]);
export const DOLPHIN: P2[] = [[-0.5, 0.0], [-0.42, 0.16], [-0.18, 0.25], [-0.04, 0.27], [-0.1, 0.4], [0.1, 0.27], [0.3, 0.14], [0.42, -0.02], [0.56, -0.02], [0.5, -0.12], [0.52, -0.24], [0.4, -0.14], [0.2, 0.0], [0.0, 0.07], [-0.12, -0.02], [-0.16, 0.06], [-0.32, 0.02], [-0.4, -0.05], [-0.62, -0.08]];

// ── Schrift ─────────────────────────────────────────

const circle = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = TAU): P2[] => range(a0, a1, 12).map((a) => [cx + Math.sin(a) * rx, cy + Math.cos(a) * ry]);
const GLYPHS: Record<string, P2[][]> = {
  Α: [[[0, 0], [0.35, 1], [0.7, 0]], [[0.13, 0.36], [0.57, 0.36]]], Β: [[[0, 0], [0, 1], [0.35, 1], [0.5, 0.88], [0.5, 0.66], [0.35, 0.54], [0, 0.54]], [[0.35, 0.54], [0.56, 0.42], [0.56, 0.12], [0.38, 0], [0, 0]]],
  Γ: [[[0, 0], [0, 1], [0.55, 1]]], Δ: [[[0, 0], [0.38, 1], [0.76, 0], [0, 0]]], Ε: [[[0.52, 1], [0, 1], [0, 0], [0.52, 0]], [[0, 0.52], [0.42, 0.52]]], Ζ: [[[0, 1], [0.55, 1], [0, 0], [0.58, 0]]],
  Η: [[[0, 0], [0, 1]], [[0.6, 0], [0.6, 1]], [[0, 0.5], [0.6, 0.5]]], Θ: [circle(0.38, 0.5, 0.38, 0.5), [[0.2, 0.5], [0.56, 0.5]]], Ι: [[[0.06, 0], [0.06, 1]]], Κ: [[[0, 0], [0, 1]], [[0.55, 1], [0, 0.45]], [[0.18, 0.62], [0.58, 0]]],
  Λ: [[[0, 0], [0.35, 1], [0.7, 0]]], Μ: [[[0, 0], [0.08, 1], [0.4, 0.3], [0.72, 1], [0.8, 0]]], Ν: [[[0, 0], [0, 1], [0.6, 0], [0.6, 1]]], Ξ: [[[0, 1], [0.55, 1]], [[0.08, 0.5], [0.47, 0.5]], [[0, 0], [0.55, 0]]],
  Ο: [circle(0.38, 0.5, 0.38, 0.5)], Π: [[[0, 0], [0, 1], [0.6, 1], [0.6, 0]]], Ρ: [[[0, 0], [0, 1], [0.36, 1], [0.54, 0.86], [0.54, 0.6], [0.36, 0.46], [0, 0.46]]], Σ: [[[0.55, 1], [0, 1], [0.34, 0.5], [0, 0], [0.58, 0]]],
  Τ: [[[0, 1], [0.64, 1]], [[0.32, 1], [0.32, 0]]], Υ: [[[0, 1], [0.32, 0.45], [0.64, 1]], [[0.32, 0.45], [0.32, 0]]], Φ: [circle(0.36, 0.5, 0.36, 0.3), [[0.36, 1], [0.36, 0]]], Χ: [[[0, 1], [0.6, 0]], [[0.6, 1], [0, 0]]],
  Ψ: [[[0, 1], [0.03, 0.6], [0.36, 0.38], [0.69, 0.6], [0.72, 1]], [[0.36, 1], [0.36, 0]]], Ω: [[[0, 0], [0.24, 0], [0.24, 0.14], [0.06, 0.36], [0.04, 0.68], [0.2, 0.94], [0.38, 1], [0.56, 0.94], [0.72, 0.68], [0.7, 0.36], [0.52, 0.14], [0.52, 0], [0.76, 0]]],
};
const widthOf = (ch: string) => (GLYPHS[ch] ? Math.max(...GLYPHS[ch].flat().map((p) => p[0])) : 0.3);
/** Länge einer Zeile bei Schrifthöhe 1. */
export const textWidth = (s: string, gap = 0.28) => [...s].reduce((w, c) => w + widthOf(c) + gap, -gap);
/** Schreibt griechische Großbuchstaben, mittig um x = 0; Unterkante bei y = 0. `map` legt die Schrift auf eine Fläche. */
export function letters(t: UrzeitBuilder, s: string, h: number, map: (x: number, y: number) => V, nrm: (p: V) => V, color: number, o: { gap?: number; w?: number } = {}) {
  if (!t.hi) return;
  let x = -textWidth(s, o.gap) / 2;
  for (const c of s) {
    for (const line of GLYPHS[c] ?? []) stroke(t, line.map(([u, v]) => map((x + u) * h, v * h)), nrm, h * (o.w ?? 0.13), color);
    x += widthOf(c) + (o.gap ?? 0.28);
  }
}

// ── Bücher ──────────────────────────────────────────

/** Schriftrolle im Fach: nur das vordere Stück mit dem aufgerollten Ende (wenige Flächen, weil ein Regal hunderte zeigt). */
function roll(b: AntikBin, m: BronzeMaterials, x: number, y: number, r: number, z: number, seed: number) {
  const c = pick([0xf0dfb8, 0xe6cf9f, 0xf6ead0, 0xd9bd8a], seed), n = 6, dark = c.clone().multiplyScalar(0.5), at = (k: number, q: number, zz: number) => v3(x + Math.sin((k / n) * TAU) * q, y + Math.cos((k / n) * TAU) * q, zz), f = v3(0, 0, 1);
  for (let k = 0; k < n; k++) {
    // im Uhrzeigersinn gezählt, deshalb hier rückwärts verbunden
    if (k < 2 || k > 3) b.quad(m.cloth, at(k + 1, r, z - 0.12), at(k, r, z - 0.12), at(k, r, z), at(k + 1, r, z), c, 0.5, [0, 0], [0.7, 1]);
    for (const [q, w, s] of [[0, 0, 0.55], [k + 1, 1, 1], [k, 1, 1]] as const) b.vertex(m.cloth, at(q, w * r, z), f, 0, 0, w ? c : dark, s);
  }
}
/** Regal voller Schriftrollen: Rautenfächer aus Holz, Rücken an z = 0, Blick nach +Z. */
export function scrollRack(a: Antik, w: number, h: number, d: number, nx: number, ny: number, seed: number) {
  const { b, m, bronze } = a, cw = w / nx, ch = h / ny;
  b.quad(m.wood, v3(-w / 2, 0, 0.012), v3(w / 2, 0, 0.012), v3(w / 2, h, 0.012), v3(-w / 2, h, 0.012), shade(0x7a5638, seed), 0.9);
  if (b.far) { b.quad(m.wood, v3(-w / 2 + 0.05, 0.05, d * 0.8), v3(w / 2 - 0.05, 0.05, d * 0.8), v3(w / 2 - 0.05, h - 0.05, d * 0.8), v3(-w / 2 + 0.05, h - 0.05, d * 0.8), new THREE.Color(0xd9bd8a)); }
  for (let i = 0; i <= nx; i++) if (!b.far || i % nx === 0) b.block(m.wood, -w / 2 + i * cw, h / 2, d / 2, 0.035, h, d, shade(OAK, seed + i, 0.08), 'y', 0.05);
  for (let j = 0; j <= ny; j++) if (!b.far || j % ny === 0) b.block(m.wood, 0, j * ch, d / 2, w + 0.04, 0.035, d + 0.01, shade(OAK, seed + j + 20, 0.08), 'x', 0.05);
  if (b.far) return;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const id = seed + i * 13 + j * 71, r = Math.min(cw, ch) * 0.15, n = 3 + Math.floor(hash01(id) * 4), x0 = -w / 2 + (i + 0.5) * cw, y0 = j * ch + 0.02;
    for (let k = 0; k < n; k++) { const row = k < 3 ? 0 : k < 5 ? 1 : 2, col = row === 0 ? k - 1 : row === 1 ? k - 3.5 : 0; roll(b, bronze, x0 + col * r * 2.05, y0 + r + row * r * 1.75, r, d - 0.03 + hash01(id + k) * 0.06, id + k); }
  }
}
/** Liegende, offene Schriftrolle mit Zeilen, Mitte im Ursprung, Länge entlang X. */
export function openScroll(t: UrzeitBuilder, a: Antik, w: number, d: number, seed: number) {
  const { b, bronze } = a, paper = shade(0xf6e6c0, seed, 0.05);
  if (b.far) { b.quad(bronze.cloth, v3(-w / 2, 0.01, d / 2), v3(w / 2, 0.01, d / 2), v3(w / 2, 0.01, -d / 2), v3(-w / 2, 0.01, -d / 2), paper); return; }
  b.grid(bronze.cloth, range(-w / 2, w / 2, 10), [-d / 2, d / 2], (x, z) => ({ p: v3(x, 0.004 + 0.02 * Math.pow(Math.abs(x) / (w / 2), 6), z), uv: [x, z], c: paper }), { flip: true });
  for (const s of [-1, 1]) scroll(b, bronze, (s * w) / 2, 0.026, -d / 2 - 0.02, 0.026, d + 0.04, seed + s);
  for (let k = 0; k < 6; k++) stroke(t, range(-w * 0.4, w * (0.38 - (k % 3) * 0.1), 14).map((x) => v3(x, 0.008, d * (-0.36 + k * 0.14) + 0.004 * Math.sin(x * 160))), () => v3(0, 1, 0), 0.007, 0x4a3428);
}

// ── Figuren ─────────────────────────────────────────

/** Theatermaske, Blick nach +Z, Höhe etwa `s`; lachend oder weinend. */
export function mask(b: AntikBin, m: AntikMaterials, local: THREE.Matrix4, s: number, laugh: boolean, face = IVORY, hair = 0xa8552e) {
  const c = new THREE.Color(face), dark = new THREE.Color(0x3a2620), e = laugh ? 1 : -1;
  b.within(local.clone().multiply(new THREE.Matrix4().makeScale(s, s, s)), () => {
    b.blob(m.marble, v3(0, 0, 0), 0.36, 0.48, 0.24, c, 1, 0.95, 0, 22, 14);
    if (b.far) { b.block(m.marble, 0, -0.2, 0.22, 0.3, 0.16, 0.06, dark); for (const q of [-1, 1]) b.block(m.marble, q * 0.14, 0.08, 0.2, 0.12, 0.09, 0.06, dark); b.block(m.clay, 0, 0.4, 0.02, 0.66, 0.26, 0.4, new THREE.Color(hair)); return; }
    b.blob(m.marble, v3(0, -0.01, 0.24), 0.05, 0.11, 0.06, c, 2, 1, 0, 9, 6);
    for (const q of [-1, 1]) {
      b.blob(m.marble, v3(q * 0.14, 0.08, 0.185), 0.075, 0.055, 0.035, dark, 3, 1, 0, 12, 6);
      const brow = (k: number) => { const x = 0.05 + k * 0.19, y = laugh ? 0.2 + Math.sin(k * Math.PI) * 0.07 : 0.25 - k * 0.1; return v3(q * x, y, 0.24 * Math.sqrt(1 - (x / 0.36) ** 2 - (y / 0.48) ** 2)); };
      b.tube(m.clay, range(0, 1, 6).map(brow), [0.012, 0.022, 0.026, 0.024, 0.02, 0.014, 0.006], new THREE.Color(hair), 6);
      b.blob(m.marble, v3(q * 0.2, -0.08, 0.13), 0.09, 0.08, 0.07, shade(0xf0b89a, 1), 4, 1, 0, 10, 6);
    }
    // Mund: offen, Mundwinkel nach oben oder unten
    const lip = (k: number, y: number) => v3(k * 0.19, -0.22 + e * k * k * 0.1 + y, 0.215 - Math.abs(k) * 0.07);
    b.grid(m.marble, range(-1, 1, 12), [0, 1], (k, q) => ({ p: lip(k, (q - 0.5) * 0.16 * Math.sqrt(1 - k * k * 0.96)).add(v3(0, 0, 0.012)), uv: [k, q], c: dark }));
    for (const q of [-1, 1]) b.tube(m.marble, range(-1, 1, 12).map((k) => lip(k, q * 0.08 * Math.sqrt(1 - k * k * 0.96)).add(v3(0, 0, 0.012))), [0.018], new THREE.Color(0xb8452e), 6);
    for (let k = 0; k < 24; k++) { const q = lerp(-1.75, 1.75, k / 23); for (let j = 0; j < 2; j++) b.blob(m.clay, v3(Math.sin(q) * (0.35 + j * 0.03), Math.cos(q) * (0.44 + j * 0.03) + 0.02, 0.08 - j * 0.12), 0.055, 0.055, 0.07, shade(hair, k + j * 30, 0.12), k, 1, 0, 7, 5); }
  });
}

/** Eule aus Bronze oder Gold, sitzt im Ursprung, Höhe `h`, Blick nach +Z. */
export function owl(b: AntikBin, m: AntikMaterials, h: number, tint: THREE.Color, mat = m.gold) {
  const dark = tint.clone().multiplyScalar(0.62), S = (x: number, y: number, z: number) => v3(x * h, y * h, z * h);
  b.blob(mat, S(0, 0.36, 0), 0.23 * h, 0.36 * h, 0.21 * h, tint, 1, 1, 0, 14, 10);
  b.blob(mat, S(0, 0.77, 0.02), 0.22 * h, 0.19 * h, 0.19 * h, tint, 2, 1, 0, 14, 9);
  if (b.far) return;
  for (const s of [-1, 1]) {
    b.blob(mat, S(s * 0.2, 0.4, -0.03), 0.075 * h, 0.3 * h, 0.17 * h, dark, 3, 1, 0, 9, 7);
    b.within(frame(S(s * 0.095, 0.79, 0.175), s * 0.3, Math.PI / 2), () => { b.lathe(m.marble, [[0.085 * h, 0], [0.08 * h, 0.02 * h], [0.045 * h, 0.03 * h], [0.001, 0.045 * h]], 14, (_q, k) => new THREE.Color(k < 2 ? IVORY : 0x2a2220)); });
    b.tube(mat, [S(s * 0.1, 0.91, 0.08), S(s * 0.16, 0.97, 0.06), S(s * 0.2, 1.05, 0.03)], [0.05 * h, 0.035 * h, 0.004 * h], dark, 6);
    for (let k = -1; k <= 1; k++) b.blob(mat, S(s * 0.1 + k * 0.03, 0.015, 0.15), 0.014 * h, 0.018 * h, 0.05 * h, dark, k, 1, 0, 6, 4);
  }
  b.tube(mat, [S(0, 0.77, 0.19), S(0, 0.73, 0.25), S(0, 0.67, 0.24)], [0.035 * h, 0.028 * h, 0.004 * h], new THREE.Color(0xe8a03a), 6);
  for (let r = 0; r < 4; r++) for (let k = -2; k <= 2; k++) { const q = k * 0.3 + (r % 2) * 0.15; b.blob(mat, S(Math.sin(q) * 0.2, 0.24 + r * 0.09, Math.cos(q) * (0.2 - Math.abs(r - 1.2) * 0.012)), 0.035 * h, 0.045 * h, 0.018 * h, r % 2 ? dark : tint, r * 5 + k, 1, 0, 6, 4); }
}

/** Springendes Pferd, Blick nach +Z, Ursprung = Bauchmitte, Schulterhöhe etwa `h`; `trim` = Mähne, Schweif und Decke. */
export function horse(b: AntikBin, m: AntikMaterials, h: number, coat: THREE.Color, mane: THREE.Color, cloth: number, mat = m.marble, seed = 1) {
  const S = (x: number, y: number, z: number) => v3(x * h, y * h, z * h);
  b.within(frame(v3(0, 0, 0), 0, -0.13), () => {
    b.blob(mat, S(0, 0, 0), 0.19 * h, 0.21 * h, 0.44 * h, coat, seed, 0.95, 0, 14, 9);
    b.tube(mat, [S(0, 0.05, 0.28), S(0, 0.26, 0.46), S(0, 0.5, 0.55)], [0.19 * h, 0.13 * h, 0.085 * h], coat, 10);
    b.tube(mat, [S(0, 0.56, 0.5), S(0, 0.5, 0.64), S(0, 0.38, 0.78)], [0.09 * h, 0.085 * h, 0.05 * h], coat, 9);
    // Vorderbeine angezogen, Hinterbeine gestreckt
    for (const s of [-1, 1]) {
      b.tube(mat, [S(s * 0.1, -0.05, 0.32), S(s * 0.11, -0.16, 0.6 + s * 0.05), S(s * 0.11, -0.4, 0.52 + s * 0.05)], [0.08 * h, 0.05 * h, 0.035 * h], coat, 7);
      b.tube(mat, [S(s * 0.1, -0.02, -0.3), S(s * 0.11, -0.3, -0.4 - s * 0.04), S(s * 0.11, -0.52, -0.62 - s * 0.05)], [0.11 * h, 0.055 * h, 0.035 * h], coat, 7);
      if (b.far) continue;
      b.blob(m.bronze, S(s * 0.11, -0.43, 0.52 + s * 0.05), 0.045 * h, 0.04 * h, 0.05 * h, mane, 1, 1, 0, 7, 4); b.blob(m.bronze, S(s * 0.11, -0.55, -0.65 - s * 0.05), 0.045 * h, 0.04 * h, 0.05 * h, mane, 1, 1, 0, 7, 4);
      b.tube(mat, [S(s * 0.05, 0.6, 0.5), S(s * 0.065, 0.71, 0.48)], [0.03 * h, 0.004 * h], coat, 5);
      b.blob(m.marble, S(s * 0.075, 0.54, 0.6), 0.016 * h, 0.018 * h, 0.018 * h, new THREE.Color(0x2a1e18), 1, 1, 0, 6, 4);
    }
    b.tube(m.clay, [S(0, 0.08, -0.4), S(0, 0.06, -0.6), S(0, -0.16, -0.74), S(0, -0.36, -0.72)], [0.045 * h, 0.075 * h, 0.06 * h, 0.01 * h], mane, 7);
    if (b.far) return;
    for (let k = 0; k < 7; k++) b.blob(m.clay, S(0, 0.2 + k * 0.065, 0.3 + k * 0.026), 0.032 * h, 0.075 * h, 0.075 * h, shade(mane.getHex(), k, 0.1), k, 1, 0, 6, 4);
    // Satteldecke mit Goldsaum, Zaumzeug
    b.grid(m.marble, range(-1.5, 1.5, 10), [-0.16, -0.135, 0.135, 0.16], (q, z) => ({ p: S(Math.sin(q) * 0.2, Math.cos(q) * 0.222, z), uv: [q, z], c: new THREE.Color(Math.abs(z) > 0.14 ? GOLD : cloth) }), { flip: true });
    b.tube(m.gold, range(0, TAU, 12).map((q) => S(Math.sin(q) * 0.075, 0.44 + Math.cos(q) * 0.075, 0.71)), [0.011 * h], new THREE.Color(GOLD), 5);
  });
}
export { PURE };
