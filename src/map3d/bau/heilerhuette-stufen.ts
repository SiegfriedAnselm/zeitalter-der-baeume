// Heilerhütte, Ausbaustufen 2–5 (k_hospital). Immer dasselbe Bild: hinten der offene Krankensaal mit den Betten, in der Mitte der grüne Kräutersud über dem Feuer,
// rechts die Beete mit Heilpflanzen, links das Trockengestell und die Bienenkörbe, das Zeichen ist die Schale mit dem Heilkraut.
// Mit jeder Stufe mehr Betten, mehr Kessel, mehr Beete: 2 bemalter Saal mit roten Säulen, 3 Säulenhalle mit Heilgöttern (Vorbild Epidauros),
// 4 Spital mit Spitzbögen und Kräuterturm, 5 Bogenhalle mit blauen Rundbildern und Kuppelturm (Vorbild Findelhaus in Florenz). Meter, Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import * as B from './bronze';
import { addSoftSmoke } from './effekte';
import { statue } from './gotik';
import { FLOOR, house, light, lightFire, pier, roundPlaza, tower, way, type House } from './haus-stufen';
import { bundle, skep } from './heilerhuette';
import { pot } from './jungstein';
import { hash01 } from './kit';
import { stoneOf } from './krieger-stufen';
import { arcStones } from './kultur';
import { bush, forestFloor, leaf } from './natur';
import { BLUE as REN_BLUE, GOLD as REN_GOLD, tone } from './renaissance';
import { bed as herbBed } from './sammelplatz-stufen';
import { openFire, type Kits, type Stages, type StageSpec } from './stufen';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { basket, dressYard, fireplace, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

/** Bauweise der Stufe (Epoche): Stufe 2 dieses Gebäudes kommt in der Bronzezeit. */
const style = (tier: number) => tier + 1;
const GREEN = 0x4f8a3e, CREAM = 0xf6ecd2;
type Bed = [number, number, number, number, number];
interface Plan { R: number; z: number; o: House; /** Kessel. */ pots: number; rack: number; hives: [number, number]; beds: Bed[]; tower?: { at: V; r: number; H: number } }
/** Maße je Stufe 2–5; der Platz auf der Karte wächst mit (`grow` in `src/data/map.ts`). Beete: [x, z, Breite, Tiefe, Sorte]. */
const Q: Plan[] = [
  { R: 5.55, z: -2.15, o: { w: 6.7, d: 3.3, H: 3.35, up: 1.7, bays: 5, porch: 2.3, seed: 41100, blind: true }, pots: 1, rack: 2.0, hives: [3, 1], beds: [[3.2, 1.35, 1.9, 1.5, 2], [2.95, 3.25, 1.7, 1.4, 4]] },
  { R: 6.15, z: -2.45, o: { w: 7.6, d: 3.5, H: 3.95, rise: 0.95, bays: 5, porch: 2.4, seed: 41200, blind: true }, pots: 1, rack: 2.3, hives: [4, 1], beds: [[3.45, 1.3, 2.1, 1.6, 2], [3.25, 3.4, 1.9, 1.5, 4], [-3.2, 3.5, 1.9, 1.5, 1]] },
  { R: 6.8, z: -2.55, o: { w: 8.4, d: 3.7, H: 3.3, up: 2.1, bays: 7, porch: 2.5, seed: 41300, blind: true }, pots: 2, rack: 2.4, hives: [4, 2], beds: [[3.75, 1.5, 2.1, 1.7, 2], [3.6, 3.65, 1.9, 1.5, 4], [-3.6, 3.75, 1.9, 1.5, 1], [5.55, 1.5, 1.1, 1.7, 1]], tower: { at: v3(4.85, 0, -3.1), r: 0.95, H: 6.1 } },
  { R: 7.42, z: -2.75, o: { w: 9.2, d: 3.9, H: 3.4, up: 2.5, bays: 7, porch: 2.6, seed: 41400, blind: true }, pots: 3, rack: 2.7, hives: [5, 2], beds: [[4.1, 1.55, 2.1, 1.8, 2], [4.04, 3.9, 2.0, 1.6, 4], [-3.95, 4.0, 2.0, 1.6, 1], [6.0, 1.55, 1.1, 1.8, 1], [5.75, 3.55, 1.0, 1.0, 0]], tower: { at: v3(5.45, 0, -3.2), r: 0.98, H: 7.0 } },
];
const q = (tier: number) => Q[tier - 2];
const PLACE = [2.15, 2.35, 2.45, 2.6], MID = (tier: number) => v3(0, 0, PLACE[tier - 2]);
/** Kessel: Mitte am Boden, Halbmesser, Höhe des Rands. */
const KETTLES = (tier: number): V[] => [[v3(0, 0, 0)], [v3(-0.88, 0, 0), v3(0.88, 0, 0)], [v3(-1.45, 0, 0.12), v3(0, 0, -0.35), v3(1.45, 0, 0.12)]][q(tier).pots - 1].map((p) => p.add(MID(tier)));
const KR = (tier: number) => [0.46, 0.54, 0.47, 0.5][tier - 2], RIM = 1.12;
const LAMPS = (tier: number) => [-1, 1].map((s) => v3(s * (1.45 + tier * 0.12), 0, q(tier).z + q(tier).o.d / 2 + 0.72));

// ── Krankensaal ─────────────────────────────────────

const WEAVE: Array<[number, number, number]> = [[0xf6ead0, 0x5f8f48, 0xc4512c], [0x7fae9c, 0xf6ead0, 0xe6a63c], [0xc65a3c, 0xf6ead0, 0x3f78b0], [0x5f86b8, 0xf6ead0, 0xe6b04a]];
/** Bett: gedrechselte Pfosten, Strohsack im Leinen, Kissen, gewebte Decke; Kopfende bei -Z. */
function couch(k: Kits, n: number, at: V, W: number, seed: number) {
  const { b, x, far } = k, h = W / 2, wood = [0, 0, 0, 0xb5482c, 0xb98452, 0x9a6a44, 0x84523a][n], w = (s: number) => shade(wood, seed + s, 0.06), col = WEAVE[seed % 4];
  b.within(frame(at), () => {
    for (const s of [-1, 1]) for (const z of [-0.95, 0.95]) { const H = z < 0 ? 1.0 : 0.62; b.block(x.m.wood, s * h, H / 2, z, 0.085, H, 0.085, w(z), 'y', 0.15); if (!far) b.blob(x.m.wood, v3(s * h, H + 0.045, z), 0.06, 0.06, 0.06, new THREE.Color(0xe8b84c), 1, 1, 0, 8, 6); }
    b.block(x.m.wood, 0, 0.72, -0.95, W, 0.46, 0.05, w(3), 'x', 0.04); b.block(x.m.wood, 0, 0.42, 0.95, W, 0.3, 0.05, w(4), 'x', 0.04); for (const s of [-1, 1]) b.block(x.m.wood, s * h, 0.34, 0, 0.06, 0.16, 1.84, w(5), 'z', 0.04);
    b.block(x.m.straw, 0, 0.44, 0, W - 0.06, 0.18, 1.82, new THREE.Color(0xfaf1dc), 'z', 0.2);
    b.blob(k.t.m.hide, v3(0, 0.59, -0.66), W * 0.38, 0.1, 0.19, new THREE.Color(0xfffaf0), seed, 0.6, 0.02, far ? 6 : 14, far ? 4 : 8);
    // Decke: liegt gewölbt auf und hängt seitlich über
    const N = far ? 1 : 9, sheet = (z: number) => { const i = Math.floor((z + 0.42) / 0.148); return new THREE.Color(i % 4 === 1 ? col[1] : i % 4 === 3 ? col[2] : col[0]); };
    for (let i = 0; i < N; i++) { const z0 = lerp(-0.42, 0.91, i / N), z1 = lerp(-0.42, 0.91, (i + 1) / N); b.grid(k.t.m.hide, [-1.18, -1.02, -0.5, 0, 0.5, 1.02, 1.18], [z1, z0], (u, z) => { const e = Math.abs(u) > 1 ? (Math.abs(u) - 1) * 1.3 : 0; return { p: v3(Math.sign(u) * Math.min(Math.abs(u), 1.05) * (h + 0.012), 0.545 + 0.07 * (1 - u * u) * (Math.abs(u) < 1 ? 1 : 0) - e, z), uv: [u, z], c: sheet((z0 + z1) / 2) }; }); }
  });
}
/** Rundschild der Stufe `n` mit goldenem Rand, das Bild darauf zeichnet `draw`; Ursprung = Mitte, Blick nach +Z. */
export function roundel(k: Kits, n: number, r: number, color: number, draw: (gold: THREE.Color, rim: THREE.Material) => void) {
  const { b, a, S, M, far } = k, rim = n === 6 ? S.r.brass : n > 3 ? M.m.gold : a.m.bronze, gold = new THREE.Color(n === 3 ? B.BRONZE : n === 6 ? REN_GOLD : 0xe8b545), seg = far ? 12 : 32, plate = n > 3 ? stoneOf(k, n).mat : a.bronze.plaster;
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(plate, [[r, -0.03], [r, 0.05], [0.001, 0.055]], seg, () => (n === 6 ? tone(REN_BLUE) : new THREE.Color(color))); b.lathe(rim, [[r * 0.97, 0.04], [r * 1.13, 0.0], [r * 1.15, 0.06], [r * 1.06, 0.1], [r * 0.95, 0.06]], seg, () => gold); });
  draw(gold, rim);
}
/** Zeichen des Hauses: Schale mit Heilkraut. */
const emblem = (k: Kits, n: number, r: number) => roundel(k, n, r, GREEN, (gold, rim) => {
  const { b, t, far } = k, N = far ? 3 : 7;
  b.within(frame(v3(0, -r * 0.62, 0.07)), () => { b.lathe(rim, [[r * 0.2, 0], [r * 0.08, r * 0.08], [r * 0.08, r * 0.18], [r * 0.42, r * 0.44], [r * 0.45, r * 0.5], [0.001, r * 0.46]], far ? 7 : 18, () => gold); });
  for (let i = 0; i < N; i++) { const w = lerp(-0.95, 0.95, i / (N - 1)), d = v3(Math.sin(w), Math.cos(w), 0.12).normalize(); leaf(t, v3(0, -r * 0.16, 0.09), d, r * (0.92 - Math.abs(w) * 0.24), r * 0.34, v3(0, 0, 1), shade(0xf4f0d4, i, 0.05)); }
});
/** Apothekergefäß: Holzbüchse, Tonkrug, blau-weiße Majolika. */
function drugJar(k: Kits, n: number, at: V, h: number, seed: number) {
  const { b, x, far } = k, c = (i: number) => (n === 6 ? tone(i % 3 === 1 ? REN_BLUE : 0xf8f4ea) : new THREE.Color([0xc8643c, 0xe6c690, 0x7fae9c, 0xf0dfb8][(seed + (i === 2 ? 1 : 0)) % 4]));
  b.within(frame(at), () => b.lathe(x.m.stone, far ? [[h * 0.3, 0], [h * 0.3, h], [0.001, h]] : [[h * 0.27, 0], [h * 0.33, h * 0.12], [h * 0.27, h * 0.3], [h * 0.27, h * 0.62], [h * 0.33, h * 0.8], [h * 0.22, h * 0.88], [h * 0.27, h * 0.97], [0.001, h]], far ? 5 : 11, (_a, i) => c(i)));
}
/** Haus mit offenem Krankensaal: je Achse ein Bett, darüber Kräuter und Gefäße, in der Mitte der Weg zur Tür. */
function ward(k: Kits, tier: number) {
  const { z, o, tower: T } = q(tier), n = style(tier), { b, t, x, far, S } = k, y = FLOOR[n], bw = o.w / o.bays, zb = o.d / 2 - o.porch!, door = Math.floor(o.bays / 2), W = Math.min(0.92, bw * 0.72);
  b.within(frame(v3(0, 0, z)), () => {
    house(k, n, o);
    for (let i = 0; i < o.bays; i++) {
      const cx = -o.w / 2 + (i + 0.5) * bw; if (i === door) continue;
      const px = cx + (i === 0 ? 0.1 : i === o.bays - 1 ? -0.1 : 0); couch(k, n, v3(px, y, zb + 1.06), W, 41500 + i);
      b.block(x.m.wood, px, y + 1.52, zb + 0.13, bw * 0.78, 0.05, 0.24, shade(0xb98d5e, i), 'x', 0.05);
      for (let j = 0; j < (far ? 1 : 4); j++) drugJar(k, n, v3(px + (far ? 0 : (j - 1.5) * bw * 0.18), y + 1.545, zb + 0.14), 0.27 + hash01(i * 7 + j) * 0.06, i * 3 + j);
      if (n < 5) { const by = n === 3 ? o.H - 1.02 : o.H - 0.12; for (let j = 0; j < (far ? 1 : 2); j++) bundle(t, v3(cx + (far ? 0 : (j - 0.5) * bw * 0.42), by, o.d / 2 - (n === 3 ? 0.42 : 0.5)), 0.42 + hash01(i + j) * 0.1, 41600 + i * 9 + j, i * 2 + j); }
    }
    // Zeichen über dem Eingang
    const sy = [0, 0, 0, o.H - 0.32, o.H + 0.92, o.H + 0.78, o.H + 1.3][n], sz = [0, 0, 0, o.d / 2 + 0.17, o.d / 2 + 0.62, o.d / 2 + 0.05, o.d / 2 + 0.1][n], r = [0, 0, 0, 0.5, 0.52, 0.56, 0.52][n];
    if (n === 4) { const { mat, c } = stoneOf(k, 4); b.slab(mat, -0.34, 0.34, o.H + 0.2, o.H + 0.62, sz - 0.42, sz - 0.02, c(5), { bev: 0.02 }); }
    b.within(frame(v3(0, sy, sz)), () => emblem(k, n, r));
    // Blaue Rundbilder mit weißem Blatt in den Zwickeln der Bögen
    if (n === 6) for (let i = 1; i < o.bays; i++) b.within(frame(v3(-o.w / 2 + i * bw, o.H - 0.42, o.d / 2 + 0.05), 0, Math.PI / 2), () => { b.lathe(S.m.stone, [[0.25, -0.02], [0.25, 0.04], [0.001, 0.045]], far ? 9 : 24, () => tone(REN_BLUE)); b.lathe(S.m.stone, [[0.24, 0.03], [0.3, 0.02], [0.3, 0.07], [0.24, 0.07]], far ? 9 : 24, () => tone(0xfaf4e4)); if (!far) for (const w of [-0.6, 0, 0.6]) b.within(frame(v3(0, 0.06, 0.11)), () => leaf(t, v3(0, 0, 0), v3(Math.sin(w), 0.05, -Math.cos(w)).normalize(), 0.24, 0.1, v3(0, 1, 0), new THREE.Color(0xfffaf0))); });
  });
  if (T) b.within(frame(T.at), () => tower(k, n, { r: T.r, H: T.H, seed: 41700 }));
}

// ── Kräutersud ──────────────────────────────────────

function kettle(k: Kits, tier: number, at: V, seed: number) {
  const { b, t, a, M, S, far } = k, n = style(tier), { mat, c } = stoneOf(k, n), r = KR(tier), met = n < 5 ? a.m.bronze : n === 5 ? M.m.iron : S.r.brass, mc = new THREE.Color(n < 5 ? 0xc98a48 : n === 5 ? 0x77726e : 0xd08a50);
  b.within(frame(at), () => {
    arcStones(b, mat, { r0: r + 0.02, r1: r + 0.24, y0: -0.03, y1: 0.3, a0: 0, a1: TAU }, 0.4, c, seed, { inner: true, bev: 0.03 }); fireplace(t, v3(0, 0.06, 0), r * 0.62, seed + 20, 40);
    const y = RIM - r * 1.05; b.lathe(met, [[0.001, y], [r * 0.55, y + 0.04], [r * 0.94, y + r * 0.34], [r * 1.0, y + r * 0.62], [r * 0.9, RIM - 0.05], [r * 0.98, RIM], [r * 0.94, RIM + 0.025], [r * 0.84, RIM - 0.03], [r * 0.9, y + r * 0.6], [0.001, y + r * 0.3]], far ? 12 : 30, (_q, i) => (i > 6 ? mc.clone().multiplyScalar(0.8) : mc));
    for (let i = 0; i < 3; i++) { const w = (i / 3) * TAU + Math.PI / 3, p = pol(w, r * 0.93, RIM - 0.08), e = pol(w, r + 0.32, 0); b.beam(met, e, p, 0.05, 0.05, mc, { bevel: 0.2 }); b.block(met, e.x, 0.025, e.z, 0.13, 0.05, 0.13, mc, 'y', 0.2); if (!far) b.within(frame(pol(w, r * 0.99, RIM + 0.0), w), () => b.tube(met, range(0, Math.PI, 8).map((u) => v3(Math.cos(u) * 0.09, Math.sin(u) * 0.11, 0)), [0.016], mc, 6)); }
  });
}
type Part = NonNullable<StageSpec['moving']>[number];
/** Der Sud dreht sich mit dem Löffel; der Löffel lehnt am Kesselrand. */
const brew = (tier: number): Part[] => KETTLES(tier).flatMap((at, i): Part[] => {
  const r = KR(tier), spin = (t: number) => t * 1.15 + i * 2, tones = [0x9fbe48, 0xc9a84a, 0x7fb06a][i];
  return [
    { name: `sud${i}`, at: at.clone().setY(RIM - 0.07), move: (o, t) => { o.rotation.y = spin(t) * 0.8; }, build: ({ b, x, far }) => b.grid(x.m.stone, range(0, TAU, far ? 12 : 48), range(0.001, r * 0.86, far ? 2 : 7), (w, s) => ({ p: pol(w, s, 0.012 * Math.sin(w * 2 + s * 12) - 0.03 * (1 - s / r)), uv: [w, s], c: shade(tones, Math.floor(((w + s * 5) / TAU) * 4 + 8) % 4, 0.24) }), { closed: true, flip: true }) },
    { name: `loeffel${i}`, at: at.clone().setY(RIM), move: (o, t) => { o.rotation.y = spin(t); }, build: ({ b, x }) => { const p = v3(0, -0.34, r * 0.42), e = v3(0, 0.026, r * 0.84), d = e.clone().sub(p).normalize(); b.beam(x.m.wood, p, p.clone().addScaledVector(d, 1.15), 0.042, 0.042, shade(0xd0a06a, i), { bevel: 0.3 }); b.beam(x.m.wood, p.clone().addScaledVector(d, -0.1), p.clone().addScaledVector(d, 0.14), 0.15, 0.03, shade(0xb98452, i), { bevel: 0.3 }); } },
  ];
});

// ── Trockengestell und Bienen ───────────────────────

const RACK = (tier: number) => ({ at: v3(-q(tier).R * 0.5, 0, [1.05, 1.15, 1.35, 1.45][tier - 2]), L: q(tier).rack, H: 1.95 });
function rack(k: Kits, tier: number) {
  const { b, t, x, far } = k, n = style(tier), { at, L, H } = RACK(tier), c = (s: number) => shade([0, 0, 0, B.RED, 0xb98452, 0x9a6a44, 0x84523a][n], s, 0.05);
  b.within(frame(at), () => {
    for (const s of [-1, 1]) { pier(k, n, v3(s * (L / 2 + 0.05), 0, 0), H + 0.12, 0.28, 41800 + s * 7); b.block(x.m.wood, s * (L / 2 + 0.05), H - 0.62, 0, 0.12, 0.09, 0.72, c(s), 'z', 0.1); }
    b.block(x.m.wood, 0, H - 0.14, 0, L, 0.1, 0.1, c(3), 'x', 0.1); for (const z of [-0.32, 0.32]) b.block(x.m.wood, 0, H - 0.62, z, L + 0.2, 0.07, 0.07, c(z), 'x', 0.1);
    for (const [i, s] of [-1, 1].entries()) b.within(frame(v3(s * L * 0.24, 0.0, 0.1), i), () => { basket(t, 0.24, 0.3, 41820 + i, false, 0x7f9f48, false); for (let j = 0; j < (far ? 2 : 24); j++) { const w = j * 2.4, e = Math.sqrt(j / 24); leaf(t, pol(w, e * 0.17, 0.27), v3(Math.sin(w) * e, 0.8, Math.cos(w) * e).normalize(), far ? 0.3 : 0.18, far ? 0.2 : 0.06, v3(0, 1, 0.3).normalize(), shade(0x86a84c, j, 0.2)); } });
  });
}
const herbs = (tier: number): Part => { const { at, L, H } = RACK(tier); return { name: 'kraeuter', at: at.clone().setY(H - 0.19), move: (o, t) => { o.rotation.x = 0.05 * Math.sin(t * 1.3) + 0.02 * Math.sin(t * 2.9); }, build: ({ t, far }) => { const N = far ? 4 : Math.round(L / 0.27); for (let i = 0; i < N; i++) bundle(t, v3(lerp(-L / 2 + 0.24, L / 2 - 0.24, i / (N - 1)), -0.02, 0), 0.5 + hash01(i + 7) * 0.12, 41850 + i * 7, i + 2); } }; };
/** Bienenstand: Bank, ab der Burgzeit eine Mauer mit zwei Reihen und Dach. */
function hives(k: Kits, tier: number) {
  const { b, t, x } = k, n = style(tier), { mat, c } = stoneOf(k, n), [m, rows] = q(tier).hives, W = m * 0.56, y0 = 0.42;
  b.within(frame(v3(-q(tier).R + 0.72, 0, [0.9, 0.95, 1.1, 1.15][tier - 2]), Math.PI / 2), () => {
    for (const s of [-1, 1]) b.slab(mat, s * (W / 2 - 0.12) - 0.13, s * (W / 2 - 0.12) + 0.13, 0, y0, -0.24, 0.24, c(s), { bev: 0.02 });
    if (rows > 1) b.slab(mat, -W / 2 - 0.05, W / 2 + 0.05, 0, y0 + 1.5, -0.4, -0.26, c(3), { bev: 0.02 });
    for (let j = 0; j < rows; j++) {
      const y = y0 + j * 0.74; b.slab(mat, -W / 2 - 0.05, W / 2 + 0.05, y, y + 0.08, -0.27, 0.3, c(4 + j), { bev: 0.02, under: true });
      for (let i = 0; i < m; i++) b.within(frame(v3((i - (m - 1) / 2) * 0.56, y + 0.08, 0)), () => skep(t, v3(0, 0, 0), 0.5, 41900 + j * 50 + i * 11));
      if (rows > 1) for (const s of [-1, 1]) b.slab(mat, s * (W / 2 + 0.05) - 0.08, s * (W / 2 + 0.05) + 0.08, y, y + 0.74, -0.27, 0.26, c(8 + j * 2 + s), { bev: 0.02 });
    }
    if (rows > 1) { b.slab(mat, -W / 2 - 0.2, W / 2 + 0.2, y0 + rows * 0.74, y0 + rows * 0.74 + 0.1, -0.46, 0.4, c(12), { bev: 0.03, under: true }); b.beam(n === 6 ? x.m.wood : mat, v3(-W / 2 - 0.2, y0 + rows * 0.74 + 0.2, -0.03), v3(W / 2 + 0.2, y0 + rows * 0.74 + 0.2, -0.03), 0.5, 0.2, n === 6 ? new THREE.Color(0xc8663c) : new THREE.Color(0x76879b), { bevel: 0.35 }); }
  });
}

// ── Hof ─────────────────────────────────────────────

function court(k: Kits, tier: number) {
  const { t, b, x, far } = k, n = style(tier), { R, z, o, beds } = q(tier), C = MID(tier), r = [1.35, 1.5, 2.05, 2.55][tier - 2], rim = (a: number) => R - 0.1 + 0.06 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 421) - 0.5) * 0.12, front = z + o.d / 2 + 0.3;
  yard(t, R, rim, (px, pz, c) => { const worn = Math.min(1, Math.exp(-Math.pow(px / 1.4, 2)) + 1 - smoothstep(Math.hypot(px, pz - C.z), 2.4, 3.6)); forestFloor(px, pz, c, 0.55 * (1 - worn)); });
  dressYard(t, R, rim, 40, 80, (px, pz) => Math.hypot(px, pz) > R - 0.6 && Math.abs(px) > 1.4 && pz > -1);
  roundPlaza(k, n, C, 0.7, r, 42000 + tier); if (C.z - r * 0.96 > front) way(k, n, -0.85, 0.85, front, C.z - r * 0.96, 42020); way(k, n, -0.85, 0.85, C.z + r * 0.96, R - 0.45, 42040);
  beds.forEach((bed, i) => herbBed(k, n, bed, 42100 + i * 900));
  bush(t, v3(-R * 0.72, 0, R * 0.42).multiplyScalar(tier === 2 ? 0.95 : 1.02), 0.5, 0.8, 42900, { leaves: 260, fruit: [0xc83a3a] });
  // Mörser aus Stein, Krüge
  const { mat, c } = stoneOf(k, n), at = v3(-1.55 - (tier > 3 ? 0.9 : 0) - (tier > 4 ? 0.35 : 0), 0, C.z + 1.15); b.within(frame(at), () => { b.lathe(mat, [[0.2, 0], [0.15, 0.12], [0.24, 0.26], [0.27, 0.42], [0.21, 0.42], [0.15, 0.27], [0.001, 0.25]], far ? 8 : 22, () => c(3)); b.beam(x.m.wood, v3(0.02, 0.26, 0), v3(0.17, 0.82, 0.06), 0.06, 0.06, shade(0xb98d5e, 1), { bevel: 0.3 }); });
  for (const [i, [dx, dz, h]] of ([[-0.5, 0.15, 0.62], [-0.32, -0.38, 0.46]] as const).entries()) if (n === 3) pot(x, i ? 'jug' : 'amphora', i ? 'red' : 'cream', at.clone().add(v3(dx, 0.01, dz)), h, 42950 + i, { handles: i ? 1 : 2 }); else A.amphora(b, k.a.m, at.clone().add(v3(dx, 0.01, dz)), h, 42950 + i);
  LAMPS(tier).forEach((p, i) => light(k, n, p, 42960 + i * 5));
  // Heilgötter und Heilige auf Pfeilern am Eingang
  for (const [i, s] of [-1, 1].entries()) {
    const p = v3(s * (tier === 2 ? 1.75 : 1.95), 0, R - 1.15), h = [1.7, 1.0, 1.25, 1.35][tier - 2]; pier(k, n, p, h, 0.5 + tier * 0.03, 42970 + i, tier > 2);
    if (tier === 2) b.within(frame(p.clone().add(v3(0, 1.12, 0.34))), () => emblem(k, n, 0.22));
    if (tier === 3 || tier === 5) b.within(frame(p.clone().setY(h)), () => A.figure(b, new THREE.Matrix4(), 1.75, 42980 + i, { skin: new THREE.Color(0xeccba2), robe: new THREE.Color(tier === 5 ? 0xfaf0dc : A.IVORY), cloak: new THREE.Color(i ? 0x3f78b0 : GREEN), hair: new THREE.Color(i ? 0x7a4a2c : 0xcfc6b6), skinMat: k.a.m.marble, robeMat: k.a.m.marble, pose: i ? 'bowl' : 'staff' }));
    if (tier === 4) b.within(frame(p.clone().setY(h)), () => statue(k.G, new THREE.Matrix4(), 1.7, 42980 + i, i === 0, new THREE.Color(i ? 0x6f93c0 : 0x7fa060)));
  }
}

const build = (tier: number) => (k: Kits) => { court(k, tier); ward(k, tier); KETTLES(tier).forEach((p, i) => kettle(k, tier, p, 41750 + i * 60)); rack(k, tier); hives(k, tier); };
const spots = (tier: number): StageSpec['work'] => {
  const { R, beds, pots } = q(tier), K = KETTLES(tier)[Math.floor(pots / 2)], z = K.z + KR(tier) + 0.72, g = beds[0], gx = Math.min(...beds.slice(0, 2).map((h) => h[0] - h[2] / 2)) - 0.52;
  return [
    { at: [K.x, z], face: Math.PI, job: 'rührt den Kräutersud', path: [[0, R + 0.1], [0, z + 0.4], [K.x, z]] },
    { at: [gx, g[1] - 0.2], face: Math.PI / 2, job: 'schneidet Heilpflanzen im Beet', path: [[0, R + 0.1], [0, R - 1.2], [gx - 0.05, g[1] + 1.6], [gx, g[1] - 0.2]] },
  ];
};
const stage = (tier: number): StageSpec => {
  const { z, o } = q(tier), n = style(tier), fires = KETTLES(tier).map((p, i) => openFire(p.clone().setY(0.16), KR(tier) * 0.72, 0.62, { light: i ? 3 : 8, seed: 420 + tier * 5 + i, sparks: i === 0, smoke: p.clone().setY(RIM + 0.35) }));
  return {
    key: `heilerhuette-${tier}`, distance: 60 + tier * 4, build: build(tier), moving: [...brew(tier), herbs(tier)], work: spots(tier), fires: LAMPS(tier).map((p) => lightFire(n, p)),
    flags: [-1, 1].map((s) => ({ at: v3(s * (o.w / 2 - 0.05), 0, z + o.d / 2 + 0.55), top: 4.1 + tier * 0.45, len: 1.35, h: 0.62, dir: s as 1 | -1, color: s < 0 ? GREEN : CREAM })),
    effects: (g, d, an) => { fires.forEach((f) => f(g, d, an)); for (const p of KETTLES(tier)) addSoftSmoke(g, d, an, p.clone().setY(RIM + 0.1), { opacity: 0.24, size: 0.55 }); },
  };
};
export const HEILER_STUFEN: Stages = { 2: stage(2), 3: stage(3), 4: stage(4), 5: stage(5) };
