// Gemeinsame Teile im ägyptischen Stil (zuerst Pyramide, Epoche 4): Verkleidung einer Pyramide aus einzelnen Steinen, geböschte Mauern mit
// Hohlkehle, Papyrussäulen, Obelisk, Sphinx, Dattelpalme, eingemeißelte Zeichen, Falke, geflügelte Sonne und Sonnenbarke.
// Materialien kommen aus `antike.ts`, der Rahmen aus `antikhof.ts`.
import * as THREE from 'three';
import { BLUE, GOLD, IVORY, leaf, RED, type AntikBin, type AntikMaterials, type P2 } from './antike';
import type { Antik } from './antikhof';
import { cutout } from './kultur';
import { hash01 } from './kit';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { stroke, type UrzeitBuilder } from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

/** Tura-Kalkstein, Sandstein, Rosengranit, Lehmputz; Malfarben der Tempel. */
export const TURA = [0xf4e9d0, 0xeee1c4, 0xf8f0dc, 0xe9dabb, 0xf1e4c8];
export const SAND = [0xd9ba88, 0xcfae7b, 0xe2c696, 0xc6a372, 0xdcbf90];
export const GRANITE = [0xb87660, 0xa96a56, 0xc48570, 0xb06f5e];
export const MUD = [0xd6ad7c, 0xcaa06e, 0xdfb98a];
export const TURQUOISE = 0x3f9c94;
export const LEAFGREEN = 0x5f8f4a;

// ── Pyramide ────────────────────────────────────────

export interface Casing {
  /** Mitte am Boden, halbe Kantenlänge, Höhe bis zur gedachten Spitze. */
  c: V; H: number; h: number;
  /** Höhe, bis zu der verkleidet wird; darüber sitzt die Spitze. */
  top: number;
  /** Höhe einer Steinlage unten und oben. */
  course: [number, number];
  /** Länge der Steine. */
  len: number;
  tone: (y: number, seed: number) => THREE.Color;
  mat: (y: number) => THREE.Material;
  seed: number;
}
/** Verkleidung aus einzelnen Steinen mit feinen Fugen; die Kanten der Pyramide bleiben messerscharf. */
export function casing(b: AntikBin, m: AntikMaterials, o: Casing) {
  const { H, h, top, seed } = o, L = Math.hypot(H, h), N = v3(0, H / L, h / L), rows: number[] = [0];
  while (rows[rows.length - 1] < top - 0.01) { const y = rows[rows.length - 1], q = lerp(o.course[0], o.course[1], y / top) * (0.88 + 0.24 * hash01(seed + rows.length)) * (b.far ? 3 : 1); rows.push(top - y - q < q * 0.45 ? top : y + q); }
  const joint = new THREE.Color(0x9d8a68), D = 0.028;
  for (let f = 0; f < 4; f++) b.within(frame(o.c, (f * Math.PI) / 2), () => {
    const P = (x: number, y: number, d = 0) => v3(x, y, H * (1 - y / h)).addScaledVector(N, d), half = (y: number) => H * (1 - y / h);
    if (!b.far) b.quad(m.marble, P(-H + D, 0, -D), P(H - D, 0, -D), P(half(top), top, -D), P(-half(top), top, -D), joint, 2.2);
    for (let i = 0; i < rows.length - 1; i++) {
      const y0 = rows[i], y1 = rows[i + 1], w0 = half(y0), w1 = half(y1), n = Math.max(1, Math.round((w0 + w1) / (o.len * (b.far ? 2.6 : 1)))), mat = o.mat((y0 + y1) / 2);
      const cut = (k: number) => clamp((((k + (i % 2 ? 0.5 : 0) + (hash01(seed + i * 31 + k * 7 + f * 131) - 0.5) * 0.4) / n) * 2 - 1) * w1, -w1 + 0.15, w1 - 0.15);
      const xs = [NaN, ...range(1, n - 1, Math.max(0, n - 2)).filter((k) => n > 1 && Number.isFinite(k)).map(cut), NaN];
      for (let k = 0; k < xs.length - 1; k++) {
        const l = k === 0, r = k === xs.length - 2, s = seed + f * 977 + i * 53 + k * 11, c = o.tone((y0 + y1) / 2, s), e = b.far ? 0 : 0.011, d = b.far ? 0 : hash01(s + 2) * 0.007;
        const xl0 = l ? -w0 : xs[k], xl1 = l ? -w1 : xs[k], xr0 = r ? w0 : xs[k + 1], xr1 = r ? w1 : xs[k + 1], uv = [hash01(s + 3), hash01(s + 4)];
        const A = P(xl0 + (l ? 0 : e), y0 + e, l ? 0 : d), B = P(xr0 - (r ? 0 : e), y0 + e, r ? 0 : d), C = P(xr1 - (r ? 0 : e), y1 - e, r ? 0 : d), E = P(xl1 + (l ? 0 : e), y1 - e, l ? 0 : d);
        b.quad(mat, A, B, C, E, c, 2.2, uv, [0.97, 1.02]);
        if (b.far) continue;
        const a0 = P(xl0, y0, -D), b0 = P(xr0, y0, -D), c0 = P(xr1, y1, -D), e0 = P(xl1, y1, -D);
        b.quad(mat, a0, b0, B, A, c, 2.2, uv, [0.55, 0.85]); b.quad(mat, E, C, c0, e0, c, 2.2, uv, [1, 0.7]);
        if (!l) b.quad(mat, e0, a0, A, E, c, 2.2, uv, [0.65, 0.95]);
        if (!r) b.quad(mat, b0, c0, C, B, c, 2.2, uv, [0.65, 0.95]);
      }
    }
  });
}
/** Spitze aus Gold, ein wenig breiter als die Verkleidung darunter. */
export function pyramidion(b: AntikBin, mat: THREE.Material, at: V, H: number, h: number, tint: number) {
  const n = b.far ? 1 : 3;
  for (let f = 0; f < 4; f++) b.within(frame(at, (f * Math.PI) / 2), () => {
    b.quad(mat, v3(-H, -0.09, H), v3(H, -0.09, H), v3(H, 0, H), v3(-H, 0, H), shade(tint, f, 0.04));
    b.quad(mat, v3(-H * 0.94, -0.09, H * 0.94), v3(-H, -0.09, H), v3(H, -0.09, H), v3(H * 0.94, -0.09, H * 0.94), shade(0x9a6a34, f, 0.04));
    for (let k = 0; k < n; k++) { const y0 = k / n, y1 = (k + 1) / n, w0 = H * (1 - y0), w1 = H * (1 - y1); b.quad(mat, v3(-w0, y0 * h, w0), v3(w0, y0 * h, w0), v3(w1, y1 * h, w1), v3(-w1, y1 * h, w1), shade(tint, f + k * 7, 0.05)); }
  });
}

// ── Mauern, Hohlkehle, Säulen ───────────────────────

/** Geböschter Block (Pylon, Mauer): unten x0–x1/z0–z1, nach oben um `lean` je Seite eingezogen. */
export function batter(b: AntikBin, mat: THREE.Material, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, lean: number, tint: THREE.Color, tile = 1.72) {
  const R = (i: number, y: number) => [v3(x0 + i, y, z1 - i), v3(x1 - i, y, z1 - i), v3(x1 - i, y, z0 + i), v3(x0 + i, y, z0 + i)], A = R(0, y0), B = R(lean, y1);
  for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; b.quad(mat, A[k], A[n], B[n], B[k], tint, tile, [k * 0.25, y0 / tile], [0.82, 1.02]); }
  b.quad(mat, B[0], B[1], B[2], B[3], tint, tile);
}
/** Rundstab und bemalte Hohlkehle rund um ein Rechteck; `k` = Höhe in Metern. */
export function cavetto(b: AntikBin, m: AntikMaterials, x0: number, x1: number, z0: number, z1: number, y: number, k: number, seed: number, tint = SAND[2]) {
  const prof: P2[] = b.far ? [[0, 0], [0.06, 0.2], [0.38, 0.85], [0.38, 1]] : [[0, 0], [0.09, 0.04], [0.11, 0.1], [0.08, 0.17], [0, 0.2], [0.03, 0.42], [0.12, 0.62], [0.26, 0.77], [0.38, 0.84], [0.38, 1]];
  const paints = [BLUE, IVORY, RED, IVORY, LEAFGREEN, IVORY], stone = new THREE.Color(tint), first = b.far ? 1 : 4, last = b.far ? 2 : 8;
  const R = (i: number) => { const [o, h] = prof[i], q = o * k; return [v3(x0 - q, y + h * k, z1 + q), v3(x1 + q, y + h * k, z1 + q), v3(x1 + q, y + h * k, z0 - q), v3(x0 - q, y + h * k, z0 - q)]; };
  for (let i = 0; i < prof.length - 1; i++) {
    const A = R(i), B = R(i + 1), painted = i >= first && i < last;
    for (let s = 0; s < 4; s++) {
      const e = (s + 1) % 4, n = painted ? Math.max(3, Math.round(A[s].distanceTo(A[e]) / (b.far ? 0.5 : 0.13))) : 1;
      for (let j = 0; j < n; j++) { const L = (P: V[], q: number) => P[s].clone().lerp(P[e], q / n); b.quad(m.marble, L(A, j), L(A, j + 1), L(B, j + 1), L(B, j), painted ? shade(paints[j % 6], seed + j, 0.06) : i < first ? shade(RED, seed + i, 0.04) : stone, 1.6); }
    }
  }
  const T = R(prof.length - 1); b.quad(m.marble, T[0], T[1], T[2], T[3], stone, 1.6);
}
/** Säule als Papyrusbündel: bemalter Schaft, Bänder, offene Dolde als Kapitell. */
export function papyrusColumn(b: AntikBin, m: AntikMaterials, x: number, z: number, y0: number, H: number, R: number, seed: number) {
  const prof: P2[] = [[1.35, 0], [1.35, 0.045], [0.82, 0.05], [0.98, 0.12], [1.0, 0.25], [0.92, 0.5], [0.84, 0.7], [0.86, 0.705], [0.86, 0.75], [0.82, 0.755], [0.9, 0.8], [1.2, 0.87], [1.75, 0.925], [1.72, 0.94], [0.9, 0.94]];
  const stone = shade(0xeed9ae, seed, 0.05), green = new THREE.Color(TURQUOISE), red = new THREE.Color(RED), blue = new THREE.Color(BLUE), gold = new THREE.Color(0xe8b04a), idx = b.far ? [0, 1, 4, 9, 12, 14] : prof.map((_, i) => i), seg = b.far ? 15 : 24;
  b.within(frame(v3(x, y0, z)), () => {
    b.grid(m.marble, range(0, TAU, b.far ? 6 : seg), idx, (a, k) => {
      const [r, y] = prof[k], petal = Math.round((a / TAU) * seg) % 3, rib = k > 1 && k < 7 && !b.far ? 1 + 0.05 * Math.abs(Math.sin(a * 4)) : 1;
      const c = k < 2 ? stone : k < 4 ? (petal ? green : gold) : k < 7 ? stone : k < 9 ? red : k < 10 ? gold : k < 13 ? [green, blue, gold][petal] : red;
      return { p: pol(a, r * R * rib, y * H), uv: [a * R, y * H], c, s: k > 3 && k < 7 ? 0.9 + 0.1 * Math.abs(Math.sin(a * 4)) : 1 };
    }, { closed: true });
    b.slab(m.marble, -R * 0.95, R * 0.95, H * 0.94, H, -R * 0.95, R * 0.95, stone, { bev: 0.01, under: true });
  });
}

// ── Eingemeißelte Zeichen ───────────────────────────

const ring = (cx: number, cy: number, rx: number, ry: number, n = 9): P2[] => range(0, TAU, n).map((a): P2 => [cx + Math.sin(a) * rx, cy + Math.cos(a) * ry]);
/** Bildzeichen als Linienzüge, Höhe 1, Mitte bei x = 0: Anch, Auge, Schilfblatt, Wasser, Sonne, Pfeiler, Lotos, Käfer, Schlange, Vogel, Brot. */
const SIGNS: P2[][][] = [
  [ring(0, 0.74, 0.17, 0.24), [[0, 0.5], [0, 0]], [[-0.28, 0.44], [0.28, 0.44]]],
  [[[-0.42, 0.5], [-0.2, 0.68], [0.1, 0.68], [0.42, 0.5], [0.1, 0.38], [-0.2, 0.4], [-0.42, 0.5]], ring(0, 0.53, 0.09, 0.09, 6), [[-0.45, 0.78], [-0.1, 0.88], [0.42, 0.74]], [[0.02, 0.38], [0.08, 0.1]], [[-0.1, 0.38], [-0.3, 0.12], [-0.42, 0.2]]],
  [[[0, 0], [0.02, 0.5], [0.12, 0.95], [-0.08, 0.85], [-0.12, 0.45], [0, 0.35]]],
  [0.25, 0.5, 0.75].map((y): P2[] => range(-0.42, 0.42, 7).map((x, i): P2 => [x, y + (i % 2 ? 0.07 : -0.05)])),
  [ring(0, 0.5, 0.3, 0.3), ring(0, 0.5, 0.05, 0.05, 5)],
  [[[-0.1, 0], [-0.07, 0.6]], [[0.1, 0], [0.07, 0.6]], ...[0.62, 0.72, 0.82, 0.92].map((y): P2[] => [[-0.24, y], [0.24, y]]), [[-0.2, 0], [0.2, 0]]],
  [[[0, 0], [0, 0.5]], [[0, 0.5], [-0.3, 0.92], [-0.12, 0.8], [0, 1], [0.12, 0.8], [0.3, 0.92], [0, 0.5]]],
  [ring(0, 0.4, 0.2, 0.28), ring(0, 0.76, 0.12, 0.09, 6), [[-0.18, 0.55], [-0.38, 0.8]], [[0.18, 0.55], [0.38, 0.8]], [[-0.2, 0.3], [-0.38, 0.08]], [[0.2, 0.3], [0.38, 0.08]], [[0, 0.12], [0, 0.66]]],
  [[[-0.42, 0.3], [-0.25, 0.45], [-0.05, 0.3], [0.15, 0.45], [0.3, 0.4], [0.34, 0.65], [0.46, 0.68]]],
  [[[0.34, 0.8], [0.18, 0.92], [0.06, 0.8], [0.12, 0.55], [0.02, 0.32], [-0.4, 0.2], [-0.22, 0.45], [-0.04, 0.66], [0.06, 0.8]], [[0.0, 0.32], [0.0, 0], [0.12, 0]]],
  [[[-0.3, 0.3], [-0.2, 0.55], [0, 0.65], [0.2, 0.55], [0.3, 0.3], [-0.3, 0.3]]],
];
/** Spalten von Zeichen auf einer Fläche: `map` legt (x nach rechts, y nach oben, in Metern) auf die Fläche. Nur in der Nahfassung. */
export function signs(t: UrzeitBuilder, cols: number, rows: number, size: number, map: (x: number, y: number) => V, nrm: V, seed: number, colors: number[], lines = true) {
  if (!t.hi) return;
  const cw = size * 1.12, ch = size * 1.16;
  for (let i = 0; i < cols; i++) {
    const cx = (i - (cols - 1) / 2) * cw;
    for (let j = 0; j < rows; j++) { const s = seed + i * 17 + j * 5, k = Math.floor(hash01(s) * SIGNS.length); for (const line of SIGNS[k]) stroke(t, line.map(([x, y]) => map(cx + x * size, (j + 0.08 + y * 0.84) * ch)), () => nrm, size * 0.085, colors[Math.floor(hash01(s + 1) * colors.length)]); }
  }
  if (lines) for (let i = 0; i <= cols; i++) { const x = (i - cols / 2) * cw; stroke(t, [map(x, 0), map(x, rows * ch * 0.5), map(x, rows * ch)], () => nrm, size * 0.045, colors[0]); }
}

const FALCON: P2[] = [[0.31, 0.85], [0.24, 0.81], [0.21, 0.75], [0.27, 0.62], [0.25, 0.45], [0.15, 0.27], [0.15, 0.09], [0.27, 0.05], [0.27, 0], [-0.03, 0], [0.02, 0.09], [-0.02, 0.22], [-0.17, 0.06], [-0.3, -0.02], [-0.33, 0.04], [-0.21, 0.35], [-0.15, 0.6], [-0.06, 0.78], [-0.01, 0.92], [0.09, 1], [0.2, 0.98], [0.27, 0.91]];
const WING: P2[] = [[0.12, 0.62], [0.12, 0.42], [-0.04, 0.2], [-0.3, 0.03], [-0.18, 0.36], [-0.12, 0.58], [0, 0.7]];
/** Bemalter Falke mit Sonnenscheibe (Höhe `h` ohne Scheibe) auf der Fläche z = 0, blickt nach `dir` (±1). */
export function falcon(b: AntikBin, m: AntikMaterials, local: THREE.Matrix4, h: number, dir: number) {
  const S = (p: P2[]): P2[] => p.map(([x, y]) => [x * h * dir, y * h]), at = (q: number) => S([[0.17, 0.89], [0.19 + q, 0.89]])[0];
  b.within(local, () => {
    cutout(b, m.marble, S(FALCON), 0.03, shade(0xc98f3a, 1), 0.01); cutout(b, m.marble, S(WING), 0.03, shade(BLUE, 2), 0.022);
    // Sonnenscheibe über dem Kopf
    const disc = (r: number): P2[] => range(0, TAU, b.far ? 8 : 24).slice(0, -1).map((q): P2 => [0.1 + Math.sin(q) * r, 1.15 + Math.cos(q) * r]);
    cutout(b, m.marble, S(disc(0.17)), 0.03, new THREE.Color(GOLD), 0.012); cutout(b, m.marble, S(disc(0.135)), 0.03, shade(RED, 3), 0.024);
    if (b.far) return;
    for (let k = 0; k < 4; k++) b.beam(m.marble, v3((0.09 - k * 0.05) * h * dir, (0.46 - k * 0.07) * h, 0.04), v3((-0.13 - k * 0.045) * h * dir, (0.42 - k * 0.1) * h, 0.04), 0.02 * h, 0.012, new THREE.Color(k % 2 ? GOLD : TURQUOISE), { bevel: 0 });
    const [x, y] = at(0); b.blob(m.marble, v3(x, y, 0.028), 0.028 * h, 0.022 * h, 0.012, new THREE.Color(0x2d2620), 1, 1, 0, 8, 4);
  });
}
/** Geflügelte Sonnenscheibe, Spannweite `w`, auf der Fläche z = 0. */
export function wingedSun(b: AntikBin, m: AntikMaterials, local: THREE.Matrix4, w: number) {
  b.within(local, () => {
    b.blob(m.gold, v3(0, 0, 0), w * 0.085, w * 0.085, 0.05, new THREE.Color(0xf6b83c), 1, 1, 0, 16, 8);
    const n = b.far ? 2 : 9;
    for (const s of [-1, 1]) {
      for (let k = 0; k < n; k++) { const f = k / Math.max(1, n - 1); b.beam(m.marble, v3(s * w * (0.09 + f * 0.05), w * (0.05 - f * 0.085), 0.012), v3(s * w * (0.5 - f * 0.27), w * (0.075 - f * 0.17), 0.012), w * (b.far ? 0.08 : 0.018), 0.022, new THREE.Color(k < 2 ? BLUE : k < 5 ? RED : TURQUOISE), { up: v3(0, 0, 1), bevel: 0 }); }
      if (!b.far) b.tube(m.gold, [v3(s * w * 0.05, -w * 0.07, 0.03), v3(s * w * 0.1, -w * 0.115, 0.03), v3(s * w * 0.115, -w * 0.06, 0.04), v3(s * w * 0.105, -w * 0.03, 0.05)], [0.01, 0.014, 0.018, 0.012], new THREE.Color(GOLD), 6);
    }
  });
}
/** Obelisk aus Rosengranit mit vergoldeter Spitze und einer Zeichenspalte je Seite. */
export function obelisk(t: UrzeitBuilder, a: Antik, at: V, h: number, seed: number) {
  const { b, m } = a, w = h * 0.052, tip = h * 0.09;
  b.within(frame(at), () => {
    b.slab(m.marble, -w * 1.9, w * 1.9, 0, h * 0.05, -w * 1.9, w * 1.9, pick(SAND, seed), { bev: 0.02 }); b.slab(m.marble, -w * 1.4, w * 1.4, h * 0.05, h * 0.12, -w * 1.4, w * 1.4, pick(GRANITE, seed), { bev: 0.02 });
    const y0 = h * 0.12, y1 = h - tip, w1 = w * 0.68;
    batter(b, m.clay, -w, w, -w, w, y0, y1, w - w1, new THREE.Color(0xb97a66), 1.1);
    for (let f = 0; f < 4; f++) b.within(frame(v3(0, 0, 0), (f * Math.PI) / 2), () => {
      b.tri(m.gold, v3(-w1, y1, w1), v3(w1, y1, w1), v3(0, h, 0), shade(GOLD, f, 0.05));
      signs(t, 1, 12, (y1 - y0) / 15, (x, y) => { const q = y0 + 0.12 + y; return v3(x, q, lerp(w, w1, (q - y0) / (y1 - y0)) + 0.005); }, v3(0, 0, 1), seed + f * 40, [0xf0c878, 0xe6b45c], false);
    });
  });
}

// ── Sphinx ──────────────────────────────────────────

/** Liegender Sphinx, Blick nach +Z: Länge etwa 3,3, Kopf 1,5 hoch (Maßstab 1). `old` = großer, aus dem Fels gehauener mit Schichten im Stein. */
export function sphinx(b: AntikBin, m: AntikMaterials, local: THREE.Matrix4, seed: number, o: { stone: number; old?: boolean; plinth?: number }) {
  const far = b.far, fine = !!o.old && !far, base = new THREE.Color(o.stone), P = o.plinth ?? 0.24;
  const tone = (p: V) => { const c = base.clone(); if (o.old) c.multiplyScalar(0.86 + 0.2 * smoothstep(Math.sin(p.y * 26 + 1.4 * soft(p.x * 3 + 9, p.z * 2 + 9, 6200)), -0.6, 0.5)).lerp(new THREE.Color(0xb98a58), 0.3 * soft(p.z * 2 + 30, p.y * 4 + 30, 6201)); return c; };
  const blue = new THREE.Color(o.old ? 0x6f8ea0 : BLUE), gold = new THREE.Color(o.old ? 0xe0b468 : 0xf0bd52);
  const blob = (x: number, y: number, z: number, sx: number, sy: number, sz: number, sq = 1, c = tone(v3(x, y, z)), n = fine ? 18 : 10) => b.blob(m.clay, v3(x, y, z), sx, sy, sz, c, seed, sq, 0, n, Math.round(n * 0.6));
  /** Körper als Schlauch entlang Z: [z, halbe Breite, Unterkante, Oberkante]. */
  const loft = (rows: Array<[number, number, number, number]>, x0 = 0, pw = 0.8) => {
    const at = (k: number) => { const i = Math.min(rows.length - 2, Math.floor(k)), f = k - i; return rows[i].map((v, j) => lerp(v, rows[i + 1][j], j ? smoothstep(f, 0, 1) : f)); }, pwr = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), pw);
    b.grid(m.clay, range(0, TAU, far ? 6 : fine ? 28 : 16), range(0, rows.length - 1, far ? rows.length - 1 : (rows.length - 1) * (fine ? 5 : 3)), (q, k) => { const [z, w, lo, hi] = at(k), p = v3(x0 + pwr(Math.sin(q)) * w, (lo + hi) / 2 + (pwr(Math.cos(q)) * (hi - lo)) / 2, z); return { p, uv: [q * 0.3, z * 0.6], c: tone(p), s: 0.78 + 0.22 * smoothstep(p.y, 0, 0.5) }; }, { closed: true, flip: true });
  };
  b.within(local, () => {
    if (P > 0) { b.slab(m.marble, -0.66, 0.66, 0, P, -1.62, 1.82, base.clone().multiplyScalar(0.94), { bev: 0.03 }); if (!far) b.slab(m.marble, -0.6, 0.6, P * 0.35, P * 0.65, 1.815, 1.825, blue, { bev: 0 }); }
    b.within(frame(v3(0, P, 0)), () => {
      loft([[-1.5, 0.02, 0.2, 0.36], [-1.42, 0.3, 0.02, 0.62], [-1.1, 0.41, 0, 0.78], [-0.55, 0.35, 0, 0.7], [0.05, 0.37, 0, 0.8], [0.45, 0.41, 0, 0.98], [0.72, 0.34, 0.05, 1.0], [0.86, 0.02, 0.35, 0.75]]);
      for (const s of [-1, 1]) {
        blob(s * 0.38, 0.34, -0.98, 0.17, 0.36, 0.46); loft([[-1.0, 0.03, 0.02, 0.12], [-0.9, 0.1, 0, 0.2], [-0.5, 0.1, 0, 0.17], [-0.36, 0.03, 0.02, 0.1]], s * 0.5);
        loft([[0.35, 0.1, 0, 0.42], [0.75, 0.14, 0, 0.32], [1.3, 0.125, 0, 0.25], [1.62, 0.15, 0, 0.22], [1.76, 0.05, 0.03, 0.14]], s * 0.29);
        if (!far) for (let k = 0; k < 4; k++) blob(s * 0.29 + (k - 1.5) * 0.066, 0.07, 1.71, 0.034, 0.055, 0.075, 1, tone(v3(k, 0.1, 1)), fine ? 10 : 6);
      }
      if (!far) b.tube(m.clay, [v3(0.1, 0.18, -1.44), v3(0.42, 0.07, -1.36), v3(0.58, 0.07, -1.05), v3(0.57, 0.14, -0.8), v3(0.5, 0.3, -0.72)], [0.045, 0.045, 0.045, 0.045, 0.06], base, 8);
      // Königstuch mit Streifen, vorn zwei Bahnen
      const cloth: Array<[number, number, number]> = [[1.54, 0.03, 0.03], [1.52, 0.13, 0.13], [1.45, 0.2, 0.19], [1.34, 0.235, 0.21], [1.22, 0.3, 0.2], [1.06, 0.36, 0.2], [0.9, 0.4, 0.22], [0.78, 0.34, 0.2]], N = far ? 7 : fine ? 42 : 21;
      b.grid(m.clay, range(0, TAU, far ? 6 : fine ? 30 : 16), range(0, 1, N), (q, k) => { const f = (1 - k) * (cloth.length - 1), i = Math.min(cloth.length - 2, Math.floor(f)), [y, w, d] = [0, 1, 2].map((j) => lerp(cloth[i][j], cloth[i + 1][j], f - i)), stripe = Math.round((1 - k) * N) % (fine ? 4 : 2) < (fine ? 2 : 1); return { p: v3(Math.sin(q) * w, y, 0.47 + Math.cos(q) * d), uv: [q, y], c: y > 1.44 ? gold : stripe ? blue : gold, s: 0.9 }; }, { closed: true });
      for (const s of [-1, 1]) for (let k = 0; k < (far ? 1 : 7); k++) { const n = far ? 1 : 7; b.slab(m.clay, s * 0.25 - 0.085, s * 0.25 + 0.085, 0.62 + (k * 0.38) / n, 0.62 + ((k + 1) * 0.38) / n, 0.66, 0.79 - k * 0.012, k % 2 ? gold : blue, { bev: 0 }); }
      // Gesicht
      const skin = o.old ? base.clone().multiplyScalar(1.04) : new THREE.Color(0xd99a62), dark = new THREE.Color(o.old ? 0x8a6a48 : 0x32271f), n = fine ? 26 : 14;
      blob(0, 1.2, 0.58, 0.18, 0.23, 0.19, 0.95, skin, n);
      if (far) return;
      blob(0, 1.19, 0.775, 0.03, 0.06, 0.035, 1, skin, 9); blob(0, 1.095, 0.745, 0.06, 0.014, 0.025, 1, shade(0xb0603e, 1), 9); blob(0, 1.075, 0.742, 0.048, 0.013, 0.024, 1, shade(0xb0603e, 2), 9);
      for (const s of [-1, 1]) {
        blob(s * 0.075, 1.235, 0.735, 0.04, 0.02, 0.022, 1, new THREE.Color(0xf6ecd6), 10); blob(s * 0.075, 1.235, 0.752, 0.016, 0.017, 0.01, 1, dark, 8);
        b.tube(m.clay, range(0, 1, 5).map((k) => v3(s * (0.03 + k * 0.12), 1.275 + 0.02 * Math.sin(k * Math.PI), 0.755 - k * k * 0.07)), [0.006, 0.01, 0.01, 0.006], dark, 5);
        blob(s * 0.19, 1.2, 0.55, 0.025, 0.055, 0.035, 1, skin, 8);
      }
      b.tube(m.clay, [v3(0, 1.0, 0.74), v3(0, 0.88, 0.77), v3(0, 0.76, 0.79)], [0.035, 0.042, 0.05], blue, 9);
      b.tube(m.gold, [v3(0, 1.36, 0.69), v3(0, 1.42, 0.75), v3(0, 1.49, 0.73), v3(0, 1.52, 0.78)], [0.02, 0.03, 0.026, 0.012], new THREE.Color(GOLD), 7);
    });
  });
}

// ── Dattelpalme ─────────────────────────────────────

export function palm(a: Antik, at: V, H: number, tilt: number, seed: number) {
  const { b, m } = a, far = b.far, dir = pol(hash01(seed) * TAU, 1, 0), spine = (k: number) => dir.clone().multiplyScalar(tilt * k * k).setY(k * H), n = far ? 3 : Math.round(H * 9);
  b.within(frame(at), () => {
    b.grid(m.clay, range(0, TAU, far ? 5 : 10), range(0, n, n), (q, i) => { const k = i / n, r = lerp(0.16, 0.1, k) * (1 + 0.5 * Math.pow(1 - k, 14)) * (far ? 1 : i % 2 ? 1.1 : 0.94), p = spine(k); return { p: p.add(v3(Math.sin(q) * r, 0, Math.cos(q) * r)), uv: [q * 0.3, k * H], c: shade(i % 2 ? 0xb39470 : 0x937553, seed + i, 0.08) }; }, { closed: true });
    const top = spine(1), fronds = far ? 9 : 18;
    for (let f = 0; f < fronds; f++) {
      const s = seed + f * 13, q = (f / fronds) * TAU * (far ? 1 : 2.02) + hash01(s) * 0.3, up = far ? 0.55 + (f % 3) * 0.28 : lerp(0.05, 1.25, f / fronds) + hash01(s + 1) * 0.15, L = H * 0.17 + 1.0 + hash01(s + 2) * 0.35, d = pol(q, 1, 0), side = v3(d.z, 0, -d.x);
      const P = (k: number) => top.clone().addScaledVector(d, Math.cos(up) * L * k * (1 - 0.1 * k)).add(v3(0, Math.sin(up) * L * k - (0.75 + 0.35 * Math.cos(up)) * L * k * k * 0.72, 0)), c = shade([0x7f9f4c, 0x6f9446, 0x93ad58][f % 3], s, 0.08);
      if (far) { for (let j = 0; j < 3; j++) { const p0 = P(j / 3), p1 = P((j + 1) / 3), w = [0.1, 0.34, 0.26, 0.02]; for (const e of [-1, 1]) { const u0 = p0.clone().addScaledVector(side, e * w[j]).add(v3(0, -w[j] * 0.5, 0)), u1 = p1.clone().addScaledVector(side, e * w[j + 1]).add(v3(0, -w[j + 1] * 0.5, 0)); b.quad(m.plant, p0, u0, u1, p1, c); } } continue; }
      b.tube(m.plant, range(0, 1, 6).map(P), [0.022, 0.018, 0.014, 0.01, 0.006], shade(0xb0b064, s), 4);
      for (let j = 0; j < 15; j++) { const k = 0.14 + (j / 15) * 0.86, p = P(k), fw = P(Math.min(1, k + 0.05)).sub(P(k - 0.05)).normalize(), l = 0.5 * Math.pow(Math.sin(Math.PI * (0.12 + k * 0.8)), 0.7); for (const e of [-1, 1]) leaf(b, m.plant, p, side.clone().multiplyScalar(e).addScaledVector(fw, 0.75).add(v3(0, -0.28 + hash01(s + j) * 0.2, 0)).normalize(), l, 0.03, v3(0, 1, 0).addScaledVector(side, e * 0.35).normalize(), shade([0x7f9f4c, 0x6f9446, 0x93ad58][(f + j) % 3], s + j, 0.1), 0.95); }
    }
    for (let k = 0; k < (far ? 0 : 3); k++) { const q = k * 2.1 + seed, p = top.clone().add(pol(q, 0.2, -0.3)); b.tube(m.plant, [top.clone().add(v3(0, -0.05, 0)), p.clone().add(v3(0, 0.12, 0)), p], [0.015], new THREE.Color(0xd9a040), 4); for (let i = 0; i < 13; i++) b.blob(m.clay, p.clone().add(v3((hash01(i + k * 20) - 0.5) * 0.18, -hash01(i + k * 20 + 5) * 0.3, (hash01(i + k * 20 + 9) - 0.5) * 0.18)), 0.03, 0.042, 0.03, shade(i % 3 ? 0xb8642e : 0xd98a3a, i, 0.1), i, 1, 0, 5, 3); }
  });
}

// ── Sonnenbarke ─────────────────────────────────────

/** Halbe Länge des Rumpfs. */
export const BARQUE = 1.35;
const sheer = (k: number) => 0.13 + 0.62 * Math.pow(Math.abs(k), 3.6), beam = (k: number) => 0.37 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(k), 2.6)), 0.7) + 0.02;
/** Barke aus Zedernholz, Bug nach +Z, Wasserlinie bei y = 0: hochgezogene Enden als Papyrusdolden, Kajüte, Mast mit Rah, zwei Steuerruder. */
export function barque(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, far = b.far, L = BARQUE, wood = (s: number) => shade(0xc98d52, s, 0.08), gold = new THREE.Color(GOLD), S = range(-1, 1, far ? 8 : 28);
  b.grid(m.wood, S, range(-Math.PI / 2, Math.PI / 2, far ? 4 : 10), (k, q) => { const w = beam(k), d = 0.24 * (1 - Math.pow(Math.abs(k), 3)) + 0.05, y = sheer(k); return { p: v3(Math.sin(q) * w, y - Math.cos(q) * d * 1.0, k * L), uv: [q * 0.3, k * 1.5], c: Math.abs(q) > 1.2 ? new THREE.Color(TURQUOISE) : Math.abs(q) > 0.9 ? gold : wood(Math.round(q * 4)) }; }, { flip: true });
  b.grid(m.wood, S, [-1, 0, 1], (k, e) => ({ p: v3(e * beam(k) * 0.96, sheer(k) - 0.045, k * L), uv: [e * 0.3, k * 1.5], c: wood(Math.round(k * 14)), s: 0.9 }));
  for (const s of [-1, 1]) b.tube(m.wood, S.map((k) => v3(s * beam(k), sheer(k), k * L)), [0.018], new THREE.Color(RED), 5);
  for (const s of [-1, 1]) {
    const e = v3(0, sheer(1), s * L), tip = v3(0, s > 0 ? 1.22 : 1.12, s * (L + (s > 0 ? 0.08 : -0.16)));
    b.tube(m.wood, [v3(0, sheer(0.93) - 0.08, s * L * 0.93), e.clone().add(v3(0, 0.06, s * 0.05)), v3(0, 0.98, s * (L + 0.13)), tip], [0.05, 0.055, 0.045, 0.038], new THREE.Color(TURQUOISE), far ? 5 : 9);
    b.within(frame(tip, 0, s > 0 ? 0.15 : 0.75), () => b.lathe(m.gold, [[0.035, -0.02], [0.05, 0.05], [0.1, 0.13], [0.09, 0.14], [0.001, 0.1]], 14, (_q, k) => (k === 1 ? new THREE.Color(BLUE) : gold)));
  }
  // Kajüte mit Hohlkehle und Sonnenscheibe
  b.within(frame(v3(0, sheer(0) - 0.05, -0.28)), () => {
    b.slab(m.marble, -0.2, 0.2, 0, 0.42, -0.32, 0.32, new THREE.Color(0xf0dfb6), { bev: 0.01 }); cavetto(b, m, -0.2, 0.2, -0.32, 0.32, 0.42, 0.13, 6400, 0xe8b545);
    if (!far) { for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) b.slab(m.marble, Math.min(s * 0.2, s * 0.206), Math.max(s * 0.2, s * 0.206), 0.12, 0.34, k * 0.19 - 0.06, k * 0.19 + 0.06, new THREE.Color(k ? BLUE : RED), { bev: 0 }); b.slab(m.marble, -0.09, 0.09, 0, 0.33, 0.318, 0.327, new THREE.Color(0x54301f), { bev: 0 }); }
    b.within(frame(v3(0, 0.71, 0)), () => { b.blob(m.gold, v3(0, 0, 0), 0.13, 0.13, 0.035, new THREE.Color(0xf6a93a), 2, 1, 0, 18, 8); });
  });
  b.tube(m.wood, [v3(0, 0.08, 0.34), v3(0, 1.9, 0.34)], [0.032, 0.02], wood(3), 8); b.blob(m.gold, v3(0, 1.93, 0.34), 0.035, 0.05, 0.035, gold, 1, 1, 0, 8, 5);
  b.tube(m.wood, [v3(-0.55, 1.74, 0.38), v3(0, 1.77, 0.38), v3(0.55, 1.74, 0.38)], [0.014, 0.02, 0.014], wood(5), 6);
  if (!far) for (const [p, q] of [[v3(0, 1.86, 0.34), v3(0, sheer(0.95), 1.24)], [v3(0, 1.86, 0.34), v3(0, sheer(0.93), -1.2)], [v3(0, 1.8, 0.34), v3(0.36, 0.14, -0.02)], [v3(0, 1.8, 0.34), v3(-0.36, 0.14, -0.02)]] as const) b.tube(t.m.rope, [p, q], [0.006], new THREE.Color(0xe8cf9a), 4);
  for (const s of [-1, 1]) { b.tube(m.wood, [v3(s * 0.2, 0.72, -0.86), v3(s * 0.36, -0.06, -1.2)], [0.016], wood(7 + s), 6); if (!far) b.within(frame(v3(s * 0.37, -0.05, -1.21), 0, -0.4), () => b.slab(m.wood, -0.01, 0.01, -0.16, 0.12, -0.06, 0.06, new THREE.Color(RED), { bev: 0.004 })); b.beam(m.wood, v3(s * 0.2, sheer(-0.62), -0.84), v3(s * 0.2, 0.76, -0.84), 0.03, 0.03, wood(9), { bevel: 0.1 }); }
}
/** Rahsegel mit Streifen, hängt von y = 0 nach unten; Breite 1,04, Höhe 1,1. */
export function barqueSail(a: Antik) {
  const { b } = a, h = 1.1, us = range(-0.52, 0.52, b.far ? 4 : 16), vs = range(0, 1, b.far ? 3 : 14);
  for (const flip of b.far ? [false, true] : [false]) b.grid(a.bronze.cloth, us, vs, (x, k) => ({ p: v3(x * (1 - 0.06 * k), -h * (1 - k), 0.26 * Math.cos((x / 0.52) * 1.35) * Math.sin(Math.PI * (0.12 + 0.76 * k)) - 0.06), uv: [x, k * h], c: new THREE.Color(Math.round(k * 7) % 2 ? 0xc0503a : 0xf8ecd0) }), { flip });
}
