// Gemeinsame Teile der Kriegergebäude in den Ausbaustufen 2–6 (Kaserne, Schießhaus, Lager der Krieger): dasselbe Übungsgerät im Stil jeder Epoche.
// Übungsfiguren (Strohmann, Pfahl mit Rüstung, Drehpuppe der Ritter), Waffengestelle, Feuerstellen, Zielscheiben, Schilde, Trommeln.
// Die Stufe `n` ist zugleich die Epoche. Meter, Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import * as B from './bronze';
import { halberd } from './buechsenmacherei';
import { aspis, IRON, STEEL, sword } from './esse';
import { cycle } from './fliessen';
import { hash01 } from './kit';
import { musket } from './kanone';
import { OCHRE as EARTH_RED, POLE } from './jungstein';
import { corinthian } from './kriegsschmiede';
import { crisp, PAINT_WHITE, strawMan, weaponRack } from './krieger';
import { OAK, OAK_DARK, OAK_LIGHT, QUOIN, treeShield } from './mittelalter';
import { armour, helmet as plateHelmet } from './plattnerei';
import { ASHLAR_TONES, BLUE as REN_BLUE, GOLD as REN_GOLD, tone } from './renaissance';
import { corner, polySlab, type Kits } from './stufen';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { bark, drum, fireplace, peeled } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

/** Baustein der Stufe: Stein der Epoche und sein Farbton. */
export const stoneOf = (k: Kits, n: number): { mat: THREE.Material; c: (s: number) => THREE.Color } =>
  n < 4 ? { mat: k.x.m.stone, c: (s) => pick(B.STONE_TONES, s) } : n === 4 ? { mat: k.a.m.marble, c: A.marble } : n === 5 ? { mat: k.M.m.stone, c: (s) => pick(QUOIN, s) } : { mat: k.S.m.stone, c: (s) => pick(ASHLAR_TONES, s) };
/** Gestufter Sockel der Breite `w`, Oberkante bei `h`. */
export function plinth(k: Kits, n: number, w: number, h: number, seed: number) {
  const { mat, c } = stoneOf(k, n), q = (d: number, y0: number, y1: number, s: number) => k.b.slab(mat, -d / 2, d / 2, y0, y1, -d / 2, d / 2, c(seed + s), { bev: 0.025, under: y0 > 0 });
  q(w, 0, 0.18, 1); if (h > 0.6) { q(w * 0.8, 0.18, h - 0.13, 2); q(w * 0.94, h - 0.13, h, 3); } else q(w * 0.86, 0.18, h, 2);
}

// ── Feuer ───────────────────────────────────────────

/** Höhe, in der die Flamme je Stufe beginnt. */
export const HEARTH_Y = [0, 0, 0.18, 0.36, 0.62, 0.62, 0.66];
/** Feuerstelle der Stufe `n`, `r` = Radius des Feuers: Lehmrand, bemalter Herd, Marmorschale, Eisenkorb auf Stein, Kupferschale. */
export function hearth(k: Kits, n: number, at: V, r: number, seed: number) {
  const { b, t, a, x, M, far } = k, s = r / 0.52, seg = far ? 14 : 34, P = (p: Array<[number, number]>): Array<[number, number]> => p.map(([q, y]) => [q * s, y]), { mat, c } = stoneOf(k, n);
  b.within(frame(at), () => {
    if (n === 2) b.lathe(x.m.daub, P([[0.8, 0], [0.81, 0.12], [0.74, 0.22], [0.62, 0.22], [0.57, 0.14], [0.001, 0.13]]), seg, (q, i) => shade(i > 3 ? 0xb9a48e : 0xeab888, Math.floor(q * 3) + seed, 0.06));
    if (n === 3) {
      b.lathe(a.bronze.plaster, P([[0.86, 0], [0.86, 0.18], [0.76, 0.24], [0.76, 0.34], [0.64, 0.36], [0.56, 0.28], [0.001, 0.28]]), seg, (_q, i) => new THREE.Color(i > 4 ? 0xb9a48e : i === 2 || i === 3 ? B.RED : B.CREAM));
      if (!far) for (let i = 0; i < 18; i++) b.within(frame(pol((i / 18) * TAU, 0.862 * s, 0.1), (i / 18) * TAU, Math.PI / 2), () => b.lathe(x.m.wood, [[0.05, 0], [0.045, 0.012], [0.001, 0.016]], 9, () => new THREE.Color([B.RED, B.BLUE][i % 2])));
    }
    if (n === 4) b.lathe(mat, P([[0.86, 0], [0.86, 0.13], [0.7, 0.17], [0.56, 0.24], [0.56, 0.46], [0.76, 0.55], [0.8, 0.64], [0.66, 0.64], [0.58, 0.56], [0.001, 0.54]]), seg, (_q, i) => (i > 7 ? new THREE.Color(0xb9a894) : c(seed)));
    if (n === 5) {
      polySlab(b, mat, 0.9 * s, 0.02, 0.2, (i) => c(seed + i)); polySlab(b, mat, 0.74 * s, 0.2, 0.42, (i) => c(seed + 9 + i));
      for (let i = 0; i < 8; i++) { const q = new THREE.Color(0x6f6a68); b.beam(M.m.iron, corner(0.54 * s, i, 0.41), corner(0.62 * s, i, 0.9), 0.045, 0.045, q, { bevel: 0 }); for (const y of [0.62, 0.88]) b.beam(M.m.iron, corner(0.585 * s, i, y), corner(0.585 * s, i + 1, y), 0.03, 0.045, q, { bevel: 0 }); }
    }
    if (n === 6) { b.lathe(mat, P([[0.86, 0.02], [0.86, 0.14], [0.66, 0.18], [0.4, 0.28], [0.34, 0.42]]), seg, (_q, i) => c(seed + i)); b.lathe(k.S.r.patina, P([[0.34, 0.42], [0.58, 0.48], [0.78, 0.6], [0.85, 0.74], [0.77, 0.74], [0.69, 0.62], [0.001, 0.58]]), seg, () => tone(0xb8e0d0)); }
  });
  fireplace(t, at.clone().setY([0, 0, 0.1, 0.26, 0.54, 0.4, 0.58][n]), r * (n > 3 ? 0.88 : 1), seed, 70);
}

// ── Schilde ─────────────────────────────────────────

/** Achtförmiger Schild aus Rinderhaut (Mykene, Knossos); Ursprung = Mitte, Höhe `h`, Blick nach +Z. */
export function figureEight({ b, x, a, far }: Kits, h: number, seed: number, hide = 0x8a4a2c) {
  const wide = (y: number) => { const q = Math.abs(y); return h * 0.31 * Math.max(0.6 * smoothstep(0.5 - q, 0, 0.3), Math.sqrt(Math.max(0, 1 - Math.pow((q - 0.47) / 0.53, 2)))); };
  const cream = new THREE.Color(0xfaf0da), spot = new THREE.Color(hide), at = (q: number, y: number, up = 0) => v3(q * wide(y), (y * h) / 2, h * (0.03 + 0.15 * (1 - q * q) * Math.sqrt(Math.max(0, 1 - y * y))) + up);
  b.grid(a.bronze.plaster, range(-1, 1, far ? 4 : 18), range(-1, 1, far ? 8 : 40), (q, y) => ({ p: at(q, y), uv: [q * 0.3, y * 0.5], c: cream.clone().lerp(spot, smoothstep(soft(q * 2.2 + seed * 3 + 9, y * 3.4 + 9, 301), 0.45, 0.6)) }));
  if (far) return;
  const edge = [...range(-1, 1, 22).map((y) => at(1, y, 0.004)), ...range(1, -1, 22).slice(1).map((y) => at(-1, y, 0.004))];
  b.tube(x.m.wood, edge, [h * 0.02], shade(0xc4824a, seed), 6);
  b.tube(x.m.wood, range(-0.86, 0.86, 14).map((y) => at(0, y, 0.004)), [h * 0.014], new THREE.Color(B.OCHRE), 6);
}
/** Hoher Ritterschild mit dem Baum: Ursprung = Mitte. */
export const heater = (k: Kits, s: number, field: number, seed: number) => k.b.within(new THREE.Matrix4().makeScale(0.82, 1.1, 1), () => treeShield(k.M, s, field, seed));
/** Der Schild der Stufe, etwa `R` im Radius; Ursprung = Mitte, Blick nach +Z. */
export function epochShield(k: Kits, n: number, R: number, i: number, seed: number) {
  const { b, a } = k;
  if (n === 3) figureEight(k, R * 2.5, seed, [0x8a4a2c, 0x4a3a34, 0xa8623a][i % 3]);
  else if (n === 4) aspis(b, a.m, new THREE.Matrix4(), R, [A.RED, A.BLUE, 0xe6b24a, 0x3f7a6a][i % 4], (['tree', 'star', 'lambda', 'ring'] as const)[i % 4], i % 4 === 2 ? 0x8a3a28 : 0xffe6a8, seed);
  else if (n === 5) heater(k, R * 1.75, [0xb5392f, 0x2f5f9e, 0x3f7a4a][i % 3], seed);
  else b.within(new THREE.Matrix4(), () => { b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(far6(k), [[R, 0], [R, R * 0.08], [R * 0.86, R * 0.13], [R * 0.84, R * 0.08], [R * 0.4, R * 0.18], [0.001, R * 0.2]], b.far ? 14 : 28, (_q, j) => tone(j < 3 ? REN_GOLD : [REN_BLUE, 0xc4442e][i % 2]))); b.within(frame(v3(0, 0, R * 0.17)), () => treeShield(k.S, R * 0.72, [0x365ca6, 0xa63a30][i % 2], seed)); });
}
const far6 = (k: Kits) => k.S.m.stone;

// ── Waffen ──────────────────────────────────────────

/** Speer aufrecht ab dem Ursprung: Bronzeblatt (3), Eisenblatt (4, 5). */
export function pike({ b, a, x }: Kits, n: number, L: number, seed: number) {
  const mat = a.m.bronze, c = new THREE.Color(n === 3 ? 0xf0b860 : n === 4 ? 0xc3ccd4 : IRON);
  b.beam(x.m.wood, v3(0, 0, 0), v3(0, L, 0), 0.036, 0.036, shade(0xc08a56, seed, 0.1), { bevel: 0.25 });
  b.lathe(mat, [[0.024, L - 0.09], [0.026, L], [0.048, L + 0.07], [0.034, L + 0.17], [0.001, L + 0.32]], b.far ? 4 : 8, () => c);
  if (!b.far) b.lathe(mat, [[0.001, -0.02], [0.024, 0.0], [0.026, 0.09], [0.018, 0.1]], 7, () => c);
}
/** Waffengestell der Stufe, halbe Breite `W`: 2 Holzböcke, 3 rot bemalt mit Bronzespeeren, 4 Marmorfüße mit Rundschilden, 5 Hellebarden und Schwerter, 6 Musketen. */
export function arms(k: Kits, n: number, W: number, seed: number) {
  const { b, t, x, a, far } = k;
  if (n === 2) { weaponRack(t, W, seed, 'sascahs'); return; }
  const paint = [0, 0, 0, B.RED, 0x9c6a42, 0x4a7a5c, 0x6d4a34][n], wood = (s: number) => shade(paint, seed + s, 0.06), { mat, c } = stoneOf(k, n), H = 1.2;
  for (const s of [-1, 1]) {
    b.slab(mat, s * W - 0.13, s * W + 0.13, 0, 0.16, -0.4, 0.4, c(seed + s), { bev: 0.03 }); b.block(x.m.wood, s * W, 0.16 + (H + 0.1) / 2, 0, 0.1, H + 0.1, 0.12, wood(s), 'y', 0.15);
    b.blob(n > 3 && !far ? a.m.gold : x.m.wood, v3(s * W, H + 0.33, 0), 0.075, 0.075, 0.075, new THREE.Color(0xf0c050), 1, 1, 0, 10, 6);
  }
  b.block(x.m.wood, 0, H, 0, W * 2, 0.08, 0.09, wood(3), 'x', 0.12); b.block(x.m.wood, 0, 0.3, 0.24, W * 2, 0.07, 0.09, wood(4), 'x', 0.12); for (const s of [-1, 1]) b.block(x.m.wood, s * W, 0.3, 0.12, 0.07, 0.07, 0.26, wood(5 + s), 'z', 0.1);
  const N = 6;
  for (let i = 0; i < N; i++) {
    const X = lerp(-W + 0.2, W - 0.2, i / (N - 1)), lean = frame(v3(X, 0.02, 0.36), 0, -0.24), q = seed + 20 + i;
    if (n === 3 || n === 4) { if (i % 3 === 1) b.within(frame(v3(X, H - 0.02, 0.1), 0, 0.12, Math.PI), () => sword(b, a.m, new THREE.Matrix4(), 0.62, 0.13, q)); else b.within(lean, () => pike(k, n, 1.95 + hash01(q) * 0.2, q)); }
    if (n === 5) b.within(lean, () => (i % 2 ? halberd(k.S, 1.75, q) : pike(k, 5, 1.95, q)));
    if (n === 6) b.within(i % 3 === 2 ? lean : frame(v3(X, 0.02, 0.33), Math.PI / 2 - 0.2, 0, 0.2), () => (i % 3 === 2 ? halberd(k.S, 1.85, q) : musket(k.S, 1.42, q)));
  }
  if (n === 4) for (const s of [-1, 1]) b.within(frame(v3(s * 0.46, 0.46, 0.46), 0, -0.18), () => epochShield(k, 4, 0.4, s > 0 ? 0 : 1, seed + 30 + s));
  if (n === 5) b.within(frame(v3(0, 0.62, 0.36), 0, -0.2), () => epochShield(k, 5, 0.32, 1, seed + 33));
}

// ── Übungsfiguren ───────────────────────────────────

/** Strohleib im Rock der Stufe; Ursprung = Boden, Hals bei 1,46. */
function trunk({ b, x, a, far }: Kits, coat: number, trim: number, seed: number) {
  b.within(new THREE.Matrix4().makeScale(1, 1, 0.74), () => b.lathe(a.bronze.plaster, [[0.27, 0.56], [0.29, 0.6], [0.24, 0.82], [0.2, 0.94], [0.21, 1.0], [0.26, 1.2], [0.265, 1.34], [0.16, 1.44], [0.07, 1.48], [0.001, 1.49]], far ? 8 : 26, (q, i) => shade(i < 1 || (i > 2 && i < 5) ? trim : coat, seed + (far ? 0 : Math.floor(q * 4)), 0.05)));
  if (!far) for (let i = 0; i < 60; i++) { const q = hash01(seed + i) * TAU; b.beam(x.m.straw, v3(Math.sin(q) * 0.25, 0.58, Math.cos(q) * 0.18), v3(Math.sin(q) * (0.27 + hash01(i) * 0.05), 0.38 + hash01(i + 9) * 0.1, Math.cos(q) * 0.21), 0.013, 0.006, shade(0xf0cc7c, i, 0.14), { bevel: 0, ends: false }); }
}
const arm = ({ b, a, far }: Kits, s: number, coat: number) => b.tube(a.bronze.plaster, [v3(s * 0.2, 1.34, 0), v3(s * 0.38, 1.28, 0.05), v3(s * 0.54, 1.2, 0.12)], [0.09, 0.085, 0.07], new THREE.Color(coat), far ? 5 : 10);
/** Feste Übungsfigur der Stufe; Ursprung = Boden, Blick nach +Z. Ab Stufe 5 ein ganzer Harnisch auf dem Ständer. */
export function figure(k: Kits, n: number, seed: number, i = 0) {
  const { b, t, x, a, far } = k;
  if (n === 2) { strawMan(t, seed, { style: [0, 1, 5][i % 3], horns: i === 0 }); return; }
  if (n > 4) { armour(k.H, new THREE.Matrix4(), n === 5 ? STEEL : [0xc8d2dc, 0xd8b878, 0x9aa8b8][i % 3], [0xc23a34, 0x2f62b0, 0xe0b040][i % 3], seed, 0.5); return; }
  const { mat, c } = stoneOf(k, n);
  b.lathe(mat, [[0.34, 0], [0.34, 0.12], [0.28, 0.17], [0.001, 0.18]], far ? 9 : 22, (q) => c(seed + Math.floor(q * 2)));
  b.block(x.m.wood, 0, 0.85, 0, 0.11, 1.5, 0.11, shade(n === 3 ? B.RED : 0xa9764a, seed), 'y', 0.2);
  trunk(k, n === 3 ? [B.CREAM, 0xdca24a, 0x7fa6b0][i % 3] : [0xf6ecd8, 0xb8482f, 0x3f72a8][i % 3], n === 3 ? B.RED : A.GOLD, seed); for (const s of [-1, 1]) arm(k, s, n === 3 ? 0xe8c890 : 0xe6c094);
  b.within(frame(v3(-0.5, 1.02, 0.24), -0.2), () => epochShield(k, n, n === 3 ? 0.4 : 0.42, i, seed + 3));
  b.within(frame(v3(0.56, 0.02, 0.16)), () => pike(k, n, 2.0, seed + 4));
  if (n === 4) { b.within(frame(v3(0, 1.45, 0.01)), () => corinthian(b, a.m, 0.13, 0.155, 0.32, [[A.RED], [A.IVORY, A.BLUE], [A.BLUE]][i % 3], 0.34)); return; }
  // Kopf mit Eberzahnhelm (Mykene): Reihen heller Zähne, roter Schweif
  b.blob(a.bronze.plaster, v3(0, 1.58, 0), 0.12, 0.14, 0.12, new THREE.Color(0xe6bf8e), seed, 1, 0, far ? 6 : 12, far ? 4 : 8);
  for (let j = 0; j < (far ? 1 : 4); j++) { const r = [0.15, 0.142, 0.115, 0.075][j], y = 1.6 + j * 0.055, m = far ? 1 : 14; for (let q = 0; q < m; q++) b.within(frame(pol((q / m) * TAU, r, y), (q / m) * TAU + (j % 2 ? 0.2 : -0.2)), () => b.blob(x.m.stone, v3(0, 0, 0), 0.03, 0.036, 0.012, new THREE.Color(0xfff2d8), q, 0.9, 0, 5, 3)); }
  b.lathe(a.bronze.plaster, [[0.158, 1.57], [0.15, 1.66], [0.1, 1.77], [0.001, 1.84]], far ? 7 : 18, () => new THREE.Color(0xd8b682));
  b.tube(x.m.wood, [v3(0, 1.82, 0), v3(0, 2.0, -0.05), v3(0, 1.96, -0.2), v3(0, 1.74, -0.3)], [0.02, 0.05, 0.05, 0.012], new THREE.Color(B.RED), far ? 4 : 8);
}

/** Schwingender Sandsack am bemalten Galgen (Stufen 2–4; griechisch „korykos“): fester Teil. Der Sack selbst ist `sackPart`. */
export const SACK_Y = 2.28;
export function sackFrame(k: Kits, n: number, seed: number) {
  const { b, t, x } = k, W = 0.72;
  if (n === 2) {
    for (const s of [-1, 1]) { for (const z of [-1, 1]) t.log(v3(s * (W + 0.05), -0.05, z * 0.5), v3(s * W, SACK_Y + 0.26, -z * 0.06), 0.065, 0.052, { mat: z > 0 ? t.m.wood : t.m.bark, tint: z > 0 ? peeled(seed + s) : bark(seed + s), seed: seed + s * 3 + z, seg: 10, rings: 6 }); t.coil(v3(s * W, SACK_Y, 0), v3(1, 0, 0), 0.085, 4, 0.02, seed + s); }
    t.log(v3(-W - 0.28, SACK_Y, 0), v3(W + 0.28, SACK_Y, 0), 0.066, 0.06, { mat: t.m.wood, tint: shade(POLE, seed), seed: seed + 9, seg: 11, rings: 8 }); return;
  }
  const { mat, c } = stoneOf(k, n), w = (s: number) => shade(n === 3 ? B.RED : 0xa9764a, seed + s, 0.05);
  for (const s of [-1, 1]) { b.slab(mat, s * W - 0.2, s * W + 0.2, 0, 0.24, -0.45, 0.45, c(seed + s), { bev: 0.03 }); b.block(x.m.wood, s * W, 0.24 + (SACK_Y - 0.3) / 2, 0, 0.16, SACK_Y - 0.3, 0.18, w(s), 'y', 0.14); b.block(x.m.wood, s * W, SACK_Y - 0.12, 0, 0.3, 0.12, 0.26, new THREE.Color(n === 3 ? B.BLUE : 0xe0b868), 'x', 0.1); }
  b.block(x.m.wood, 0, SACK_Y + 0.03, 0, W * 2 + 0.55, 0.17, 0.2, w(5), 'x', 0.1);
  for (const s of [-1, 1]) if (n === 3) B.horns(b, a3(k), v3(s * W, SACK_Y + 0.11, 0), 0.34); else b.blob(k.a.m.gold, v3(s * (W + 0.28), SACK_Y + 0.03, 0), 0.07, 0.1, 0.1, new THREE.Color(A.GOLD), 1, 1, 0, 10, 6);
}
const a3 = (k: Kits) => k.a.bronze;
/** Der Sack am Seil: wird getroffen, pendelt aus, hängt kurz still. */
export const sackPart = (n: number, at: V, ry: number, seed: number) => ({
  name: 'sack', at: at.clone().setY(SACK_Y - 0.05), ry,
  build: ({ b, t, x, a, far }: Kits) => {
    const hide = [0, 0, 0xcf9258, 0xb8482f, 0xc07a48][n], band = [0, 0, EARTH_RED, B.CREAM, 0xe0b868][n];
    t.tube(t.m.rope, [v3(0, 0.12, 0), v3(0, -0.3, 0), v3(0, -0.62, 0)], 0.022, v3(1, 0, 0), new THREE.Color(0xf0cb94), { sides: far ? 3 : 7 });
    for (const s of far ? [] : [-1, 1]) t.tube(t.m.rope, [v3(0, -0.4, 0), v3(s * 0.12, -0.62, 0)], 0.014, v3(0, 0, 1), new THREE.Color(0xf0cb94), { sides: 5 });
    b.lathe(n === 2 ? x.m.wood : a.bronze.plaster, [[0.001, -0.58], [0.13, -0.6], [0.2, -0.72], [0.23, -0.95], [0.232, -1.0], [0.24, -1.1], [0.238, -1.16], [0.22, -1.36], [0.13, -1.47], [0.001, -1.48]], far ? 9 : 24, (q, i) => shade(i > 3 && i < 6 ? band : hide, seed + Math.floor(q * 2.5), 0.07));
  },
  move: (o: THREE.Object3D, t: number) => { const c = cycle(t, 9), d = Math.exp(-c / 3.4) * smoothstep(c, 0, 0.12); o.rotation.x = -0.52 * d * Math.sin(c * 2.6); o.rotation.z = 0.12 * d * Math.sin(c * 2.2); },
});

/** Drehpuppe der Ritter (Quintana, Foligno): fester Pfahl … */
export function quintainPost(k: Kits, n: number, seed: number) {
  const { b, x, M } = k; b.within(new THREE.Matrix4(), () => plinth(k, n, 0.95, 0.34, seed));
  b.block(x.m.wood, 0, 0.72, 0, 0.18, 0.8, 0.18, shade(OAK_DARK, seed), 'y', 0.14); b.lathe(M.m.iron, [[0.12, 1.08], [0.15, 1.09], [0.15, 1.16], [0.001, 1.17]], 14, () => new THREE.Color(0x8d8a88));
}
/** … und darauf der Oberkörper mit Schild links und Sandsack rechts. Ein Stoß auf den Schild dreht ihn zweimal herum. */
export const quintainPart = (n: number, at: V, seed: number) => ({
  name: 'drehpuppe', at: at.clone().setY(1.17),
  build: (k: Kits) => {
    const { b, x, a, M, far } = k, coat = n === 5 ? 0xb5392f : 0x3f72bb, trim = n === 5 ? 0xe6b24a : 0xf6ecd6, y = 0.62;
    b.block(x.m.wood, 0, 0.2, 0, 0.13, 0.42, 0.13, shade(OAK, seed), 'y', 0.15);
    b.within(frame(v3(0, -0.5, 0)), () => b.within(new THREE.Matrix4().makeScale(1.12, 1, 0.8), () => b.lathe(a.bronze.plaster, [[0.27, 0.72], [0.28, 0.76], [0.22, 0.94], [0.2, 1.02], [0.25, 1.2], [0.275, 1.36], [0.17, 1.46], [0.07, 1.5], [0.001, 1.51]], far ? 8 : 26, (q, i) => (i < 1 || (i > 2 && i < 4) ? new THREE.Color(trim) : shade(!far && Math.floor((q / TAU) * 8) % 2 ? coat : n === 5 ? 0xf0e2c0 : coat, seed, 0.04)))));
    b.within(frame(v3(0, 1.0, 0)), () => plateHelmet(k.H, n === 5 ? STEEL : 0xe0c080, n === 6, n === 5 ? 0xe6b24a : 0xc4442e));
    b.beam(x.m.wood, v3(-0.98, y + 0.18, 0), v3(1.0, y + 0.18, 0), 0.1, 0.11, shade(OAK_LIGHT, seed + 2), { bevel: 0.2 });
    b.within(frame(v3(-0.82, y + 0.1, 0.08)), () => epochShield(k, n, n === 5 ? 0.42 : 0.4, 0, seed + 4));
    // Sandsack an der Kette
    b.beam(M.m.iron, v3(0.92, y + 0.13, 0), v3(0.92, y - 0.16, 0), 0.03, 0.03, new THREE.Color(0x77726e), { bevel: 0 });
    b.lathe(a.bronze.plaster, [[0.001, y - 0.14], [0.06, y - 0.16], [0.14, y - 0.3], [0.15, y - 0.44], [0.1, y - 0.55], [0.001, y - 0.57]], far ? 7 : 18, (q) => shade(0xc99a62, seed + Math.floor(q * 2), 0.08));
  },
  move: (o: THREE.Object3D, t: number) => { const c = cycle(t, 14); o.rotation.y = -TAU * 2 * (1 - Math.pow(1 - Math.min(1, c / 8), 2.4)); },
});

// ── Zielscheiben ────────────────────────────────────

const RINGS: Record<number, number[]> = { 3: [B.CREAM, B.RED, B.CREAM, B.BLUE, B.OCHRE], 4: [0xf6ecd8, A.BLUE, 0xf6ecd8, A.RED, A.GOLD], 5: [0xf6ead0, 0xb5392f, 0xf6ead0, 0xb5392f, 0xe6b24a], 6: [0xf6ecd4, 0x3f72bb, 0xf6ecd4, 0xc4442e, 0xf2c14e] };
/** Gemalte Scheibe auf Strohbund; Ursprung = Mitte, Blick nach +Z. */
export function face({ b, x, a, far }: Kits, n: number, R: number, seed: number) {
  const q = range(0, TAU, far ? 14 : 36), rs = [0.94, 0.75, 0.54, 0.34, 0.15, 0.001];
  b.grid(a.bronze.plaster, q, crisp(range(0.001, 0.94, 5), rs.slice(1, 5)), (e, r) => ({ p: v3(Math.sin(e) * r * R, Math.cos(e) * r * R, 0.1 + 0.03 * (1 - r * r)), uv: [Math.sin(e) * r, Math.cos(e) * r], c: new THREE.Color(RINGS[n][Math.max(0, rs.findIndex((g) => r > g) - 1)]) }), { closed: true });
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(x.m.straw, [[0.001, -0.1], [0.9 * R, -0.1], [R * 1.02, -0.04], [R * 1.04, 0.04], [R * 1.0, 0.1], [0.92 * R, 0.112]], far ? 14 : 32, (e, i) => shade(0xe8bc66, seed + Math.floor(e * 4) + i * 7, 0.13)));
}

/** Rührtrommel der Söldner mit bunten Zacken; Ursprung = Boden. */
export function drumOf(k: Kits, n: number, at: V, r: number, h: number, seed: number) {
  const { b, x, a, far } = k;
  if (n < 5) { drum(k.t, at, r, h, seed); return; }
  const c = n === 5 ? [0xb5392f, 0xf0e2c0] : [0x3f72bb, 0xf6ecd4];
  b.within(frame(at), () => {
    b.lathe(x.m.wood, [[r * 1.03, 0], [r * 1.05, 0.02], [r * 1.05, 0.09], [r * 0.98, 0.1]], far ? 12 : 28, () => shade(OAK_DARK, seed)); b.lathe(x.m.wood, [[r * 0.98, h - 0.1], [r * 1.05, h - 0.09], [r * 1.05, h - 0.01], [r * 1.01, h]], far ? 12 : 28, () => shade(OAK_DARK, seed + 1));
    const N = 12; for (let i = 0; i < N; i++) { const p = (q: number, y: number) => pol((q / N) * TAU, r, y); b.tri(a.bronze.plaster, p(i, 0.1), p(i + 1, 0.1), p(i + 0.5, h - 0.1), new THREE.Color(c[0])); b.tri(a.bronze.plaster, p(i + 1, 0.1), p(i + 1.5, h - 0.1), p(i + 0.5, h - 0.1), new THREE.Color(c[1])); if (!far) for (const d of [0, 1]) b.beam(k.t.m.rope, p(i + d * 0.5, d ? h - 0.05 : 0.05).multiplyScalar(1).add(pol(((i + d * 0.5) / N) * TAU, 0.03, 0)), p(i + 0.5 + d * 0.5, d ? 0.05 : h - 0.05).add(pol(((i + 0.5 + d * 0.5) / N) * TAU, 0.03, 0)), 0.014, 0.014, new THREE.Color(0xf6e6c4), { bevel: 0, ends: false }); }
    b.lathe(a.bronze.plaster, [[r * 1.0, h - 0.004], [0.001, h + 0.006]], far ? 12 : 28, () => new THREE.Color(PAINT_WHITE));
    if (!far) for (const s of [-1, 1]) b.within(frame(v3(s * r * 0.25, h + 0.02, 0), s * 0.5, Math.PI / 2), () => b.lathe(x.m.wood, [[0.001, -0.2], [0.013, -0.19], [0.012, 0.16], [0.024, 0.19], [0.001, 0.215]], 8, () => shade(OAK_LIGHT, s)));
  });
}
/** Zwei gekreuzte Speere hinter einem Schild: das Zeichen der Krieger über Tor und First. Ursprung = Kreuzung. */
export function crossed(k: Kits, n: number, L: number, i: number, seed: number) {
  const { b } = k;
  for (const s of [-1, 1]) b.within(frame(v3(0, 0, -0.02 * s), 0, 0, s * 0.72), () => b.within(frame(v3(0, -L * 0.5, 0)), () => (n === 6 ? halberd(k.S, L * 0.9, seed + s) : pike(k, n < 3 ? 3 : n, L * 0.88, seed + s))));
  b.within(frame(v3(0, 0, 0.09)), () => epochShield(k, n, L * 0.2, i, seed + 5));
}
