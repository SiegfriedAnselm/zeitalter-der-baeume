// Gemeinsame Teile für Stein und Gruben (zuerst Steinbruch, Lehmgrube, Steinmetz und Brunnen der Jungsteinzeit): gebrochene und behauene
// Blöcke, Stapel, Bruchsteinhalden, Leitern, Steinhämmer, Keile und das Ammonshorn im Fels. Echte Tiefe: `landHole` in `boden.ts`
// schneidet das Gelände auf, das Modell liefert Wände und Boden der Grube unter y = 0.
import * as THREE from 'three';
import { lashing, log, POLE, type Ctx } from './jungstein';
import { hash01 } from './kit';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { MOTIFS, peeled, ROPE, type UrzeitBuilder } from './urzeit';

const { clamp, lerp } = THREE.MathUtils;

/** Kalkstein: Creme, Ocker, Grau. */
export const LIME = [0xe9d8b4, 0xdcc698, 0xf2e6cc, 0xcfc0a4];
export const FLINT = 0x4a4c56;

export interface BlockOptions {
  /** Unruhe der Flächen in Metern: 0,02 = behauen, 0,08 = gebrochen. */
  rough?: number;
  /** Rundung der Kanten in Metern. */
  round?: number;
  /** Rückseite weglassen (steckt im Fels). */
  open?: boolean;
  /** Weitere Zeichnung der Fläche, z. B. Schichten. */
  paint?: (p: V, c: THREE.Color) => void;
  /** Rasterweite in Metern. */
  cell?: number;
}
/** Steinblock um die Mitte des lokalen Systems, Kanten gebrochen, Flächen leicht uneben. Vorderseite = +Z; die Unterseite fehlt. */
export function stoneBlock(t: UrzeitBuilder, local: THREE.Matrix4, w: number, h: number, d: number, tint: THREE.Color, seed: number, o: BlockOptions = {}) {
  const { b, m, hi } = t, half = v3(w / 2, h / 2, d / 2), r = Math.min(o.round ?? 0.05, w / 3, h / 3, d / 3), rough = hi ? o.rough ?? 0.03 : 0, cell = o.cell ?? 0.4, k = seed % 97;
  const point = (p: V) => {
    if (!hi) return p;
    const q = v3(clamp(p.x, r - half.x, half.x - r), clamp(p.y, r - half.y, half.y - r), clamp(p.z, r - half.z, half.z - r)), n = p.clone().sub(q).normalize();
    const f = (soft(p.x * 1.9 + p.z * 1.3 + 30 + k, p.y * 2.1 - p.z * 0.9 + 30, 401) - 0.5) * 1.5 + (soft(p.x * 5.5 - p.z * 4.1 + 40, p.y * 5.9 + p.z * 3.3 + 40 + k, 402) - 0.5) * 0.7;
    return q.addScaledVector(n, r + f * rough);
  };
  const steps = (l: number) => (hi ? [-1, -1 + (2 * r) / l, ...range(-1 + (2 * r) / l, 1 - (2 * r) / l, Math.max(1, Math.min(6, Math.round(l / cell)))).slice(1, -1), 1 - (2 * r) / l, 1] : [-1, 1]);
  const face = (X: V, Y: V, Z: V, lx: number, ly: number, s: number) => b.grid(m.stone, steps(lx), steps(ly), (u, v) => {
    const p = v3(0, 0, 0).addScaledVector(X, u).addScaledVector(Y, v).add(Z).multiply(half), c = tint.clone();
    if (hi) c.multiplyScalar(0.9 + 0.2 * soft(p.x * 1.4 + p.z + 50 + k, p.y * 2.4 + 50, 403));
    o.paint?.(p, c);
    return { p: point(p), uv: [u * lx * 0.45 + k * 0.13, v * ly * 0.45 + k * 0.31], c, s };
  });
  const x = v3(1, 0, 0), y = v3(0, 1, 0), z = v3(0, 0, 1), neg = (q: V) => q.clone().negate();
  b.within(local, () => {
    face(x, y, z, w, h, 0.96);
    face(x, neg(z), y, w, d, 1.06);
    face(neg(z), y, x, d, h, 0.9);
    face(z, y, neg(x), d, h, 0.9);
    if (!o.open) face(neg(x), y, neg(z), w, h, 0.86);
  });
}

/** Stapel aus behauenen Quadern auf Lagerhölzern: `rows` = Anzahl je Lage von unten nach oben, Blöcke liegen entlang X. */
export function blockStack(t: UrzeitBuilder, x: Ctx, at: V, ry: number, rows: number[], size: [number, number, number], seed: number) {
  const [w, h, d] = size, W = Math.max(...rows) * (w + 0.05);
  t.b.within(frame(at, ry), () => {
    for (const s of [-1, 1]) log(x, v3(-W / 2 - 0.1, 0.06, s * d * 0.3), v3(W / 2 + 0.1, 0.06, s * d * 0.3), 0.065, 0.06, POLE, seed + s, 0.008, 'both');
    rows.forEach((n, j) => { for (let i = 0; i < n; i++) {
      const s = seed + 10 + j * 17 + i * 3;
      stoneBlock(t, frame(v3((i - (n - 1) / 2) * (w + 0.05) + (hash01(s) - 0.5) * 0.06, 0.12 + h * (j + 0.5), (hash01(s + 1) - 0.5) * 0.1), (hash01(s + 2) - 0.5) * 0.09), w, h, d, shade(LIME[Math.floor(hash01(s + 3) * 4)], s, 0.07), s, { rough: 0.018, round: 0.035 });
    } });
  });
}

/** Gespaltener Block: zwei Hälften, im Riss dazwischen eine Reihe Holzkeile, obenauf ein Steinhammer. */
export function wedgeRow(t: UrzeitBuilder, w: number, h: number, d: number, seed: number) {
  const n = t.hi ? Math.round(d / 0.24) : 3;
  for (const s of [-1, 1]) stoneBlock(t, frame(v3(s * (w / 2 + 0.03), h / 2, 0), 0, 0, -s * 0.02), w, h, d, new THREE.Color(0xf0e2c2), seed + s, { rough: 0.03, cell: 0.55 });
  for (let i = 0; i < n; i++) { const z = lerp(-d / 2 + 0.16, d / 2 - 0.16, i / (n - 1)); t.b.beam(t.m.wood, v3(0, h - 0.12, z), v3(0, h + 0.2 + hash01(i) * 0.06, z), 0.035, 0.1, peeled(seed + 10 + i), { w1: 0.1, h1: 0.11, up: v3(0, 0, 1) }); }
  maul(t, v3(w * 0.85, h + 0.07, 0.45), v3(0.35, h + 0.1, 0.15), v3(0.4, 0, 1), 0.17, seed + 20);
}

/** Halde aus Bruchstein: eckige und runde Brocken, zum Rand hin kleiner. */
export function rubble(t: UrzeitBuilder, at: V, R: number, H: number, n: number, seed: number, tones = LIME) {
  const { b, m, hi } = t;
  b.within(frame(at), () => {
    b.lathe(m.stone, [[R * 0.95, 0], [R * 0.6, H * 0.5], [R * 0.25, H * 0.84], [0.001, H * 0.9]], 18, () => new THREE.Color(0xb8a582));
    for (let i = 0; i < n; i += hi ? 1 : 4) {
      const s = seed + i * 5, q = Math.sqrt((i + 0.5) / n), a = i * 2.4 + hash01(s) * 0.5, size = lerp(0.26, 0.12, q) * (0.75 + hash01(s + 1) * 0.7) * (hi ? 1 : 1.5);
      b.within(frame(pol(a, q * R, H * (1 - Math.pow(q, 1.25)) * 0.92 + size * 0.2), hash01(s + 2) * TAU, (hash01(s + 3) - 0.5) * 0.9, (hash01(s + 4) - 0.5) * 0.9), () => b.blob(m.stone, v3(0, 0, 0), size * 1.15, size * 0.72, size * 0.9, shade(tones[i % tones.length], s, 0.12), s, 0.55, hi ? 0.1 : 0, 9, 6));
    }
  });
}

/** Steinsplitter, flach verstreut. */
export function chips(t: UrzeitBuilder, n: number, spot: (i: number) => V | null, seed: number, size = 0.05, tones = LIME) {
  if (!t.hi) return;
  for (let i = 0; i < n; i++) {
    const p = spot(i), s = seed + i * 4;
    if (p) t.b.within(frame(p.add(v3(0, size * 0.3, 0)), hash01(s) * TAU, (hash01(s + 1) - 0.5) * 0.6), () => t.b.blob(t.m.stone, v3(0, 0, 0), size * (0.6 + hash01(s + 2) * 1.1), size * 0.38, size * (0.5 + hash01(s + 3) * 0.6), shade(tones[i % tones.length], s, 0.12), s, 0.6, 0.12, 5, 3));
  }
}

/** Leiter aus zwei Holmen und gebundenen Sprossen; `side` = Querrichtung. */
export function ladder(t: UrzeitBuilder, x: Ctx, foot: V, top: V, side: V, seed: number, w = 0.27) {
  const len = foot.distanceTo(top), n = Math.max(3, Math.round(len / 0.34));
  for (const s of [-1, 1]) log(x, foot.clone().addScaledVector(side, s * w * 1.1), top.clone().addScaledVector(side, s * w * 0.95), 0.045, 0.036, POLE, seed + s, 0.01, 'both');
  for (let i = 0; i < n; i += t.hi ? 1 : 2) {
    const c = foot.clone().lerp(top, (i + 0.6) / n);
    log(x, c.clone().addScaledVector(side, -w * 1.35), c.clone().addScaledVector(side, w * 1.35), 0.027, 0.025, POLE, seed + 5 + i, 0.01, 'both');
    for (const s of [-1, 1]) lashing(x, c.clone().addScaledVector(side, s * w), side, 0.045, seed + 40 + i * 2 + s, 2);
  }
}

/** Steinhammer mit gebohrtem Kopf: Stiel von `p` (Griff) nach `q` (Kopf). */
export function maul(t: UrzeitBuilder, p: V, q: V, across: V, size: number, seed: number) {
  const d = q.clone().sub(p).normalize(), z = across.clone().addScaledVector(d, -across.dot(d)).normalize();
  t.log(p, q.clone().addScaledVector(d, size * 0.5), 0.022, 0.026, { mat: t.m.wood, tint: peeled(seed), seed, seg: 8, rings: 4, bend: 0.008 });
  t.b.within(new THREE.Matrix4().makeBasis(v3(0, 0, 0).crossVectors(d, z), d, z).setPosition(q), () => t.b.blob(t.m.stone, v3(0, 0, 0), size * 0.42, size * 0.42, size, shade([0x8f9a8c, 0xa39684, 0x7f8894][seed % 3], seed, 0.08), seed, 0.8, t.hi ? 0.02 : 0, 14, 9));
  t.coil(q.clone().addScaledVector(d, -size * 0.45), d, 0.028, 4, 0.01, seed);
}
/** Hacke aus einer Geweihstange. */
export function antlerPick(t: UrzeitBuilder, p: V, q: V, side: V, seed: number) {
  const c = shade(0xe2cda2, seed, 0.06), d = q.clone().sub(p);
  t.tube(t.m.stone, range(0, 1, t.hi ? 8 : 2).map((k) => p.clone().addScaledVector(d, k).addScaledVector(side, 0.05 * Math.sin(k * 3))), (k) => 0.021 + 0.012 * k, side, c, { sides: 7, vScale: 2 });
  t.tube(t.m.stone, range(0, 1, t.hi ? 7 : 2).map((k) => q.clone().addScaledVector(side, k * 0.34).addScaledVector(d, -k * k * 0.2)), (k) => 0.032 * (1 - k * 0.86), v3(0, 1, 0.2), c, { sides: 7, vScale: 2 });
}

/** Seil von `p` nach `q`, in der Mitte um `sag` durchhängend. */
export function rope(t: UrzeitBuilder, p: V, q: V, sag: number, r: number, seed: number) {
  t.tube(t.m.rope, range(0, 1, t.hi ? 12 : 3).map((k) => p.clone().lerp(q, k).add(v3(0, -sag * Math.sin(k * Math.PI), 0))), t.hi ? r : r * 1.5, v3(0.2, 1, 0.1), shade(ROPE, seed), { sides: t.hi ? 5 : 3 });
}

/** Ammonshorn: versteinerte Schnecke mit Rippen, liegt halb in einer Fläche (Ebene XY, +Z nach außen). */
export function ammonite(t: UrzeitBuilder, R: number, seed: number) {
  const { m, hi } = t, turns = 3.1, n = hi ? 150 : 16, rad = (k: number) => R * Math.pow(0.12, k), c0 = new THREE.Color(0xb06f38), c1 = new THREE.Color(0xe8b974);
  t.tube(m.stone, range(0, 1, n).map((k) => { const a = 0.4 + k * turns * TAU, r = rad(k) * 0.8; return v3(Math.cos(a) * r, Math.sin(a) * r, 0.02 + 0.05 * k * R); }), (k) => rad(k) * 0.27 * (1 + (hi && k < 0.75 ? 0.09 * Math.sin(k * turns * 26 * Math.PI) : 0)), v3(0, 0, 1), (k) => c0.clone().lerp(c1, hi ? 0.5 + 0.5 * Math.sin(k * turns * 26 * Math.PI) : 0.5).multiplyScalar(0.95 + 0.1 * hash01(seed + Math.round(k * n))), { sides: hi ? 9 : 5, vScale: 2 });
}

/** Halbrelief: ein Motiv der Malerei, als Wulst aus der Fläche gehauen. */
export function relief(t: UrzeitBuilder, motif: keyof typeof MOTIFS, size: number, map: (x: number, y: number) => V, up: V, tint: THREE.Color, thick = 0.5) {
  for (const { w, p } of MOTIFS[motif]) {
    const fine: V[] = [];
    for (let i = 0; i < p.length - 1; i++) { const n = t.hi ? Math.max(1, Math.ceil((Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) * size) / 0.05)) : 1; for (let k = i ? 1 : 0; k <= n; k++) fine.push(map(lerp(p[i][0], p[i + 1][0], k / n) * size, lerp(p[i][1], p[i + 1][1], k / n) * size)); }
    if (fine.length > 1) t.tube(t.m.stone, fine, w * size * thick, up, tint, { sides: t.hi ? 7 : 3, vScale: 1.5 });
  }
}
/** Eingehauene Spirale auf einer Fläche: heller Wulst mit dunkler Rille daneben. */
export function carvedSpiral(t: UrzeitBuilder, R: number, turns: number, map: (x: number, y: number) => V, up: V, light: THREE.Color, dark: THREE.Color, dir = 1) {
  const line = (off: number) => range(0, 1, t.hi ? Math.round(turns * 18) : Math.round(turns * 7)).map((k) => { const a = dir * k * turns * TAU, r = R * (0.06 + 0.94 * k) + off; return map(Math.cos(a) * r, Math.sin(a) * r); });
  t.tube(t.m.stone, line(0), (R / turns) * 0.26, up, light, { sides: t.hi ? 6 : 3, vScale: 1.5 });
  if (t.hi) t.tube(t.m.stone, line((R / turns) * 0.5), (R / turns) * 0.15, up, dark, { sides: 4, vScale: 1.5 });
}

// ── Geschlagener Stein ──────────────────────────────

/** Farben für Spitzen: Feuerstein, Jaspis, Schiefer, Obsidian, Achat. */
export const POINT_TONES = [0x7f7a74, 0xb0583a, 0x8b9a86, 0x4c4846, 0xd9a865, 0xa0968a];
const POINTS = {
  leaf: [[0, 0], [0.26, 0.04], [0.48, 0.3], [0.42, 0.58], [0.22, 0.84], [0, 1]],
  tanged: [[0, 0], [0.13, 0.01], [0.16, 0.24], [0.5, 0.08], [0.4, 0.42], [0.22, 0.73], [0, 1]],
  hollow: [[0, 0.2], [0.26, 0.09], [0.5, 0], [0.42, 0.34], [0.23, 0.7], [0, 1]],
} as const;
export type PointKind = keyof typeof POINTS;
/** Geschlagene Spitze aus lauter kleinen Bruchflächen; liegt in der XY-Ebene, Fuß im Ursprung, Spitze nach +Y. `fine` = mehr Bruchflächen für große Stücke. */
export function flintPoint(t: UrzeitBuilder, local: THREE.Matrix4, L: number, W: number, kind: PointKind, tint: number, seed: number, fine = false) {
  const { b, m, hi } = t, base = POINTS[kind], thick = W * 0.17, big = fine && hi, n = big ? 5 : 1;
  const out: Array<[number, number]> = [];
  for (let i = 0; i < base.length - 1; i++) for (let k = 0; k < n; k++) out.push([lerp(base[i][0], base[i + 1][0], k / n), lerp(base[i][1], base[i + 1][1], k / n)]);
  out.push([0, 1]);
  const rings = big ? [1, 0.7, 0.36, 0] : [1, 0];
  b.within(local, () => {
    for (const s of [-1, 1]) for (const f of [-1, 1]) {
      // Punkt i des Umrisses auf Ring r: außen dünn, zur Mitte hin dick
      const at = (i: number, r: number) => {
        const q = seed + i * 7 + r * 31 + s * 3 + f, [ox, oy] = out[i], k = rings[r], edge = r === 0 && big ? 1 + (hash01(seed + i * 5 + s) - 0.5) * 0.13 : 1, inner = r > 0 && r < rings.length - 1 ? hash01(q) : 0.5;
        // Abschläge laufen schräg vom Rand zur Mitte: innere Punkte rutschen unregelmäßig nach oben
        const slip = big && r > 0 && oy < 0.9 && oy > 0.02 ? (hash01(q + 9) - 0.35) * (r === 1 ? 0.075 : 0.13) : 0;
        return v3(s * ox * W * k * edge, (lerp(clamp(oy, 0.1, 0.96), oy, k) + slip) * L, f * thick * Math.sqrt(1 - k * k) * (0.72 + inner * 0.56) * (oy > 0.95 ? 0.35 : 1));
      };
      for (let i = 0; i < out.length - 1; i++) for (let r = 0; r < rings.length - 1; r++) {
        const p = [at(i, r + 1), at(i, r), at(i + 1, r), at(i + 1, r + 1)], odd = (i + r) % 2, key = seed + i * 11 + r * 5 + s + f * 2;
        if (s * f < 0) p.reverse();
        // zwei Dreiecke mit eigener Neigung und Farbe statt eines Vierecks: muschelige Brüche
        for (const [e, tri] of (odd ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]).entries()) {
          const [A, B, C] = tri.map((q) => p[q]), nrm = B.clone().sub(A).cross(C.clone().sub(A)), c = shade(tint, big ? key * 3 + e : key, big ? 0.13 : 0.18).multiplyScalar(r === 0 && big ? 1.18 : 1.06);
          if (nrm.lengthSq() > 1e-14) { nrm.normalize(); for (const v of [A, B, C]) b.vertex(m.stone, v, nrm, v.x * 0.7 + hash01(key), v.y * 0.7, c); }
        }
      }
    }
  });
}
/** Feuersteinknolle mit heller Kreiderinde; `broken` zeigt nach +Z die dunkle, muschelig gebrochene Fläche. */
export function nodule(t: UrzeitBuilder, local: THREE.Matrix4, r: number, seed: number, broken = true) {
  const { b, m, hi } = t, dark = POINT_TONES[seed % 2 ? 0 : 3];
  b.within(local, () => {
    b.blob(m.stone, v3(0, 0, broken ? -r * 0.12 : 0), r * 1.15, r * 0.8, r * (broken ? 0.6 : 0.95), shade(0xf3ead6, seed, 0.06), seed, 0.85, hi ? 0.09 : 0, 12, 8);
    if (broken) b.grid(m.stone, range(0, Math.PI * 2, hi ? 16 : 6), hi ? [0.001, 0.25, 0.5, 0.75, 1] : [0.001, 1], (a, k) => ({ p: v3(Math.sin(a) * k * r * 0.86 * (0.86 + 0.2 * soft(a * 1.7 + 3, seed, 733)), Math.cos(a) * k * r * 0.58 * (0.8 + 0.3 * soft(a * 1.9 + 8, seed, 734)), r * (0.62 - 0.25 * k * k + (hi ? 0.02 * Math.sin(k * 14) : 0))), uv: [Math.sin(a) * k * 0.3, Math.cos(a) * k * 0.3], c: shade(dark, seed, 0.1).lerp(new THREE.Color(0xe6dac4), hi ? 0.12 + 0.35 * k ** 4 : 0.2) }), { closed: true });
  });
}
