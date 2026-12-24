// Förster, Ausbaustufen 2–5 (r_forest). Immer dasselbe Bild: hinten links das Forsthaus mit den Pflanztischen, hinten rechts die alte Eiche, links vorn die Beete mit Setzlingen,
// rechts die Reihen der Jungbäume, nach hinten immer größer, am Rand der ausgewachsene Wald.
// Zwei geschlossene Abläufe: Der Schöpfbaum hebt Wasser aus der Zisterne in den Trog, von dort läuft es an den Beeten entlang. Aus dem Winterhaus fahren die Bäume im Kübel in die Sonne
// und wieder hinein, das Tor geht vorher auf. Mit jeder Stufe wachsen der Platz, die Zahl der Bäume und ihre Höhe: 2 Bronzezeit, 3 Marmor, 4 Fachwerkzeit aus Stein, 5 Renaissance. Meter, Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import * as B from './bronze';
import { FLOOR, house, light, lightFire, pier, roundPlaza, tower, way, type House } from './haus-stufen';
import { put, youngTree } from './forsthaus';
import { hash01 } from './kit';
import { stoneOf } from './krieger-stufen';
import { arcStones } from './kultur';
import { ringWall, shuttleHouse, shuttleParts, style, sweepParts, sweepStone, sweepWater, type Shuttle, type Sweep } from './land-stufen';
import { dressYard, yard } from './urzeit';
import { fern, fir, forestFloor, HAZEL_LEAF, LEAF, leafTree, mushrooms, stump } from './natur';
import { BLUE as REN_BLUE } from './renaissance';
import { edge } from './sammelplatz-stufen';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, pol, range, shade, soft, TAU, v3 } from './teile';

const { lerp, smoothstep } = THREE.MathUtils;

/** Halbmesser des Hofs, Höhe der Eiche; der Platz auf der Karte wächst mit (`grow` in `src/data/map.ts`). */
const Q = [{ R: 9.9, oak: 9.0 }, { R: 10.9, oak: 9.8 }, { R: 11.9, oak: 10.6 }, { R: 12.9, oak: 11.4 }];
const q = (T: number) => Q[T - 2];
const MID = v3(0, 0, 0.9), LANE = 1.0;
interface Place { x: number; z: number; ry: number; o: House }
const LODGE: Place[] = [
  { x: -4.5, z: -5.3, ry: 0.42, o: { w: 6.0, d: 3.4, H: 3.4, up: 2.0, bays: 4, porch: 1.6, seed: 7100 } },
  { x: -5.0, z: -5.9, ry: 0.42, o: { w: 7.0, d: 3.7, H: 4.4, rise: 1.1, bays: 5, porch: 1.7, seed: 7200 } },
  { x: -5.5, z: -6.5, ry: 0.42, o: { w: 7.8, d: 3.9, H: 3.4, up: 2.4, bays: 5, porch: 1.7, seed: 7300 } },
  { x: -6.0, z: -7.1, ry: 0.42, o: { w: 8.6, d: 4.1, H: 3.4, up: 2.8, bays: 5, porch: 1.8, seed: 7400 } },
];
const TOWER = (T: number) => ({ at: pol(-1.75, q(T).R - 2.3, 0), r: [1.1, 1.15, 1.2, 1.2][T - 2], H: [6.4, 7.4, 8.8, 9.4][T - 2] });
const OAK = (T: number) => { const { R } = q(T); return v3(0.55 * R, 0, -0.5 * R); };
/** Winterhaus hinten in der Mitte: Die Kübel stehen nachts drinnen. */
const winter = (T: number): Shuttle => {
  const n = style(T), { R } = q(T), d = 3.5, z = -Math.sqrt(R * R - 9) + d / 2 + 0.6, run = -2.55 - z;
  return { n, at: v3(LANE, 0, z), ry: 0, o: { w: 3.2, d, H: [3.95, 4.0, 3.4, 3.3][T - 2], bays: 1, up: [0, 0, 0.9, 1.2][T - 2] || undefined, seed: 7500 + T * 40 }, T: 48, stops: [[3, 0.1], [11, run], [35, run], [43, 0.1]], gate: [[0.4, 2.8, 8, 10.4], [32.5, 35, 43.2, 46]], load: (k) => tubs(k, n) };
};
const basin = (T: number): Sweep => {
  const { R } = q(T), foot = MID.clone().add(v3(-1.35, 0, -1.8)), s: Sweep = { n: style(T), well: MID, r: 0.95, foot, turn: -1.4, path: [] }, L = 2.25, x = foot.x + Math.sin(s.turn) * L - 0.95;
  s.path = [v3(x + 0.1, 0, foot.z + Math.cos(s.turn) * L), v3(x - 0.35, 0, foot.z + Math.cos(s.turn) * L), v3(x - 0.35, 0, beds(R).at(-1)!.z + 0.3)];
  return s;
};
const PIERS = (T: number) => [-1, 1].map((s) => v3(s * 1.95, 0, q(T).R - 1.1)), LAMPS = (T: number) => [-1, 1].map((s) => v3(s * 1.6, 0, q(T).R - 2.9));

// ── Bäume ───────────────────────────────────────────

/** Baum im Kübel, Ursprung = Boden des Kübels: 0 Tanne, 1 Kugelbaum, 2 junge Eiche. */
function tubTree(k: Kits, n: number, r: number, h: number, kind: number, seed: number) {
  const { b, t, x, a, far } = k, H = r * 1.35, clay = n > 3 && n < 6;
  if (n === 3) b.lathe(a.m.clay, [[0.001, 0], [r * 0.72, 0], [r, H * 0.8], [r * 1.12, H * 0.84], [r * 1.12, H], [r * 0.95, H], [r * 0.92, H * 0.9], [0.001, H * 0.9]], far ? 7 : 18, (_a, i) => new THREE.Color(i > 6 ? 0x7a5638 : i > 2 && i < 6 ? B.CREAM : 0xc4703f));
  else if (clay) b.lathe(n === 4 ? a.m.clay : x.m.wood, [[0.001, 0], [r * 0.78, 0], [r * 0.95, H * 0.5], [r, H * 0.86], [r * 1.1, H * 0.9], [r * 1.1, H], [r * 0.95, H], [r * 0.92, H * 0.9], [0.001, H * 0.9]], far ? 7 : 18, (q, i) => new THREE.Color(i > 7 ? 0x7a5638 : n === 4 ? (i === 2 ? A.BLUE : 0xc9784a) : 0xb5834f).multiplyScalar(n === 5 && !far && Math.floor(q * 3) % 2 ? 0.88 : 1));
  else { b.slab(x.m.wood, -r, r, 0.06, H, -r, r, new THREE.Color(0xf2ead8), { bev: 0.02 }); b.quad(t.m.soil, v3(-r + 0.03, H + 0.006, r - 0.03), v3(r - 0.03, H + 0.006, r - 0.03), v3(r - 0.03, H + 0.006, -r + 0.03), v3(-r + 0.03, H + 0.006, -r + 0.03), new THREE.Color(0x7a5638), 1); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.block(x.m.wood, sx * r, H / 2 + 0.04, sz * r, 0.07, H + 0.08, 0.07, new THREE.Color(REN_BLUE), 'y', 0.1); if (!far) b.blob(a.m.gold, v3(sx * r, H + 0.12, sz * r), 0.045, 0.045, 0.045, new THREE.Color(A.GOLD), 1, 1, 0, 8, 5); } }
  const at = v3(0, H * 0.86, 0); if (kind === 0) fir(t, at, h, h * 0.34, seed); else if (kind === 1) { t.log(at, at.clone().setY(at.y + h * 0.6), 0.03, 0.025, { tint: shade(0xb58a64, seed), seed, seg: 7, rings: 3 }); b.blob(x.m.plant, at.clone().setY(at.y + h * 0.74), h * 0.26, h * 0.26, h * 0.26, new THREE.Color(0x4f7f38), seed, 1, 0.08, far ? 6 : 14, far ? 4 : 9); if (!far) for (let i = 0; i < 320; i++) { const y = 1 - (2 * (i + 0.5)) / 320, e = Math.sqrt(1 - y * y), d = v3(Math.sin(i * 2.4) * e, y, Math.cos(i * 2.4) * e); t.blade(x.m.plant, at.clone().setY(at.y + h * 0.74).addScaledVector(d, h * 0.25), d.clone().multiplyScalar(0.3).add(v3(hash01(i) - 0.5, hash01(i + 9) - 0.3, hash01(i + 5) - 0.5)).normalize(), 0.085, 0.07, d, shade(0x6d9c46, seed + i, 0.22), 0.8, 1.15); } } else youngTree(t, at, h, seed, LEAF);
}
/** Ladung des Wagens: zwei Kübel hintereinander. */
function tubs(k: Kits, n: number) { for (const [i, z] of [-0.47, 0.47].entries()) k.b.within(frame(v3(0, 0, z)), () => tubTree(k, n, 0.3, 1.18 + i * 0.12, i ? 1 : 0, 7600 + i * 40)); }

/** Beete links, von vorn nach hinten: `x0`…`x1`, Mitte `z`. */
const beds = (R: number) => { const m = R < 10.5 ? 4 : 5, x1 = -4.75; return range(0, m - 1, m - 1).map((i) => { const z = 1.05 + i * 1.72, x0 = -Math.sqrt((R - 1.0) ** 2 - (z + 0.65) ** 2) + 0.1; return { x0: Math.min(x0, x1 - 1.2), x1, z, i }; }).filter((e) => e.x1 - e.x0 > 1.1 && Math.hypot(e.x0, e.z + 0.6) < R - 0.6); };
function nursery(k: Kits, T: number) {
  const n = style(T), { b, t, far } = k, { R } = q(T), { mat, c } = stoneOf(k, n);
  for (const { x0, x1, z, i } of beds(R)) {
    const w = x1 - x0, d = 1.05, y = 0.13;
    b.within(frame(v3((x0 + x1) / 2, 0, z)), () => {
      b.grid(t.m.soil, range(-w / 2, w / 2, far ? 1 : 16), range(-d / 2, d / 2, far ? 1 : 10), (px, pz) => ({ p: v3(px, y + (far ? 0 : 0.03 * soft(px * 5 + 20, pz * 5 + 20, i)), pz), uv: [px * 0.6, pz * 0.6], c: shade(0x8a6240, Math.round(pz * 7), 0.08) }), { flip: true });
      edge(k, n < 6 ? n : 5, w, d, 7700 + i * 40);
      // hinten die Keimlinge, nach vorn schon kniehoch
      const kind = ([1, 0, 2, 0, 1] as const)[i], h = 0.16 + i * 0.1, rows = i < 3 ? 3 : 2, cols = Math.round(w / (0.24 + i * 0.05)); for (let r = 0; r < rows; r++) for (let j = 0; j < cols; j += far ? 2 : 1) { const s = 7800 + i * 900 + r * 130 + j * 7, p = v3(lerp(-w / 2 + 0.16, w / 2 - 0.16, (j + 0.5) / cols), y + 0.01, lerp(-d * 0.32, d * 0.32, r / (rows - 1))); put(t, p, h * (0.85 + hash01(s) * 0.35), kind, s); }
    });
    // Tafel zeigt, was hier wächst
    b.within(frame(v3(x1 - 0.12, 0, z + d / 2 + 0.2), 0.5), () => { b.slab(mat, -0.2, 0.2, 0, 0.5, -0.05, 0.05, c(i), { bev: 0.02 }); if (!far) for (const e of i % 2 ? [0.2, 0.28] : [0.22]) for (const s of [-1, 1]) t.blade(t.m.stone, v3(0, e, 0.056), v3(s * 0.8, i % 2 ? -0.6 : 0.4, 0).normalize(), 0.13, i % 2 ? 0.05 : 0.1, v3(0, 0, 1), new THREE.Color(0x4f7f3c), 1, 1); });
  }
}
/** Reihen der Jungbäume rechts, hinten die größten; jeder in einem Ring aus Stein. */
function rows(k: Kits, T: number) {
  const n = style(T), { t, b, far } = k, { R } = q(T), { mat, c } = stoneOf(k, n), m = [4, 5, 5, 5][T - 2];
  for (let j = 0; j < m; j++) {
    const z = lerp(-0.9, R - 5.0, j / (m - 1)), x0 = 3.85, x1 = Math.sqrt((R - 1.5) ** 2 - z * z), N = Math.max(3, Math.round((x1 - x0) / 1.42) + 1), age = 1 - j / (m - 1);
    for (let i = 0; i < N; i++) {
      const s = 8000 + j * 100 + i * 7, h = lerp(0.8, 2.3 + T * 0.24, Math.pow(age, 1.3)) * (0.9 + hash01(s) * 0.2), kind = (i + j) % 3, p = v3(lerp(x0, x1, i / (N - 1)), 0.02, z + (hash01(s + 1) - 0.5) * 0.12);
      if (h < 1) put(t, p, h, kind as 0 | 1 | 2, s); else if (kind === 0) fir(t, p, h * 1.08, h * 0.32, s); else youngTree(t, p, h, s, kind === 1 ? LEAF : HAZEL_LEAF);
      if (!far) b.within(frame(p), () => { arcStones(b, mat, { r0: 0.36, r1: 0.47, y0: -0.02, y1: 0.11, a0: 0, a1: TAU }, 0.3, (e) => (n === 3 ? shade(e % 2 ? 0xd8bd92 : 0xc6a67c, e, 0.05) : c(e)), s, { outer: true, inner: true, bev: 0.02 }); b.lathe(t.m.soil, [[0.37, 0.05], [0.001, 0.07]], 12, () => new THREE.Color(0x8a6240)); });
    }
  }
}
/** Ausgewachsener Wald am Rand, hinter Häusern und Reihen; höher und dichter mit jeder Stufe. */
function forest(k: Kits, T: number) {
  const { t } = k, { R, oak } = q(T);
  const all: Array<[number, number]> = [[1.62, 0], [1.86, 1], [2.62, 0], [2.9, 0], [4.86, 0], [1.42, 0], [5.02, 1], [2.1, 0], [2.38, 1], [3.36, 0], [4.7, 0]], L = LODGE[T - 2], inv = frame(v3(L.x, 0, L.z), L.ry).invert(), W = winter(T).at, Q0 = TOWER(T).at;
  // Kein Baum steht im Haus, im Turm oder vor dem Tor
  const free = (p: THREE.Vector3, w: number) => { const e = p.clone().applyMatrix4(inv); return (Math.abs(e.x) > L.o.w / 2 + w || Math.abs(e.z) > L.o.d / 2 + w) && (Math.abs(p.x - W.x) > 1.7 + w || p.z > W.z + 4) && p.distanceTo(Q0) > 1.4 + w; };
  for (const [i, [a, kind]] of all.slice(0, 7 + T).entries()) {
    const h = 4.4 + T * 0.45 + hash01(i * 7) * 1.1, w = kind ? 1.3 : 1.18, p = pol(a, R - w - 0.15, 0); if (!free(p, w * 0.75)) continue;
    if (kind) leafTree(t, p, h - 0.4, w, 8600 + i * 90, { leaves: 800, farLeaves: 90, tones: i % 4 === 1 ? HAZEL_LEAF : LEAF }); else fir(t, p, h, w * 0.9, 8600 + i * 90);
  }
  const O = OAK(T); leafTree(t, O, oak, 2.75 + T * 0.12, 75000, { leaves: 3600 + T * 200, farLeaves: 420, tones: LEAF });
  mushrooms(t, O.clone().add(v3(1.5, 0, 1.1)), 0.45, 6, 0, 75200); for (let i = 0; i < 12; i++) { const a = lerp(1.9, 4.4, hash01(i * 3 + 76)), p = pol(a, R - 1.0, 0); if (free(p, 0.4)) fern(t, p, 0.55, 76400 + i * 5); }
}

// ── Hof ─────────────────────────────────────────────

function ground(k: Kits, T: number) {
  const n = style(T), { t } = k, { R } = q(T), rim = (a: number) => R - 0.3 + 0.12 * Math.sin(a * 4 + 2) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 571) - 0.5) * 0.5, W = winter(T), z0 = W.at.z + W.o.d / 2 + 1.6;
  yard(t, R, rim, (px, pz, c) => forestFloor(px, pz, c, 0.9 * smoothstep(Math.min(Math.hypot(px, pz - MID.z) - 2, Math.abs(px) + (pz > 0 ? 0 : 3)), 0.6, 2.2)), 0.6);
  dressYard(t, R, rim, 70, 110, (px, pz) => Math.hypot(px, pz) > R * 0.66 && Math.abs(px) > 1.6 && (px > 0 || pz < 0));
  const r = 2.35; roundPlaza(k, n, MID, 1.2, r, 7010 + n); way(k, n, -0.95, 0.95, MID.z + r * 0.97, R - 0.7, 7020); way(k, n, LANE - 0.95, LANE + 0.95, z0, MID.z - r * 0.9, 7040);
  ringWall(k, n, R - 0.34, 0.24, 1.36, 3, 7080); ringWall(k, n, R - 0.34, TAU - 1.36, TAU - 0.24, 3, 7120);
}
/** Forsthaus: in jeder Achse der Halle ein Pflanztisch mit jungen Bäumen in Töpfen, darunter Säcke voll Erde und Samen. */
function lodge(k: Kits, T: number) {
  const n = style(T), { x: px, z, ry, o } = LODGE[T - 2], { b, t, x, a, far } = k, { mat, c } = stoneOf(k, n), y = FLOOR[n], bw = o.w / o.bays, zb = o.d / 2 - o.porch!, door = Math.floor(o.bays / 2);
  b.within(frame(v3(px, 0, z), ry), () => {
    house(k, n, o);
    for (let i = 0; i < o.bays; i++) {
      if (i === door) continue;
      const cx = -o.w / 2 + (i + 0.5) * bw, W = bw * 0.8, s = 7900 + i * 37; b.slab(n === 3 ? x.m.wood : mat, cx - W / 2, cx + W / 2, y + 0.72, y + 0.8, zb + 0.12, zb + 0.72, n === 3 ? shade(0xdab583, s) : c(s), { bev: 0.02, under: true });
      for (const e of [-1, 1]) b.slab(n === 3 ? x.m.wood : mat, cx + e * (W / 2 - 0.12) - 0.06, cx + e * (W / 2 - 0.12) + 0.06, y, y + 0.72, zb + 0.2, zb + 0.64, n === 3 ? paint(s) : c(s + 1), { bev: 0.01 });
      for (let j = 0; j < 3; j++) { const p = v3(cx + (j - 1) * W * 0.3, y + 0.8, zb + 0.42); b.within(frame(p), () => { b.lathe(a.m.clay, [[0.07, 0], [0.105, 0.17], [0.115, 0.2], [0.09, 0.19], [0.001, 0.18]], far ? 5 : 12, (_a, q) => (q > 3 ? new THREE.Color(0x7a5638) : shade([0xc4703f, 0xd08a55, 0xb8623a][(i + j) % 3], s + j, 0.08))); }); put(t, p.clone().setY(p.y + 0.18), 0.4 + hash01(s + j) * 0.18, ((i + j) % 3) as 0 | 1 | 2, s + j * 9); }
    }
  });
}
const paint = (s: number) => shade(B.RED, s, 0.05);

/** Kübelbäume am Weg, eine Reihe mehr je Stufe, und die Pfeiler am Eingang mit einem Bäumchen obenauf. */
function entrance(k: Kits, T: number) {
  const n = style(T), { R } = q(T), h = [0, 0, 0, 2.3, 2.5, 2.7, 2.9][n];
  for (const [i, p] of LAMPS(T).entries()) light(k, n, p, 8950 + i * 5);
  for (const [i, p] of PIERS(T).entries()) { pier(k, n, p, h, 0.56 + n * 0.04, 8960 + i * 9, true); k.b.within(frame(p.clone().setY(h - 0.01)), () => tubTree(k, n, 0.24, 1.0 + T * 0.08, 0, 8970 + i * 30)); }
  for (let i = 0; i < T - 1; i++) for (const s of [-1, 1]) { const z = MID.z + 3.1 + i * 1.25; if (z < R - 3.6) k.b.within(frame(v3(s * 1.55, 0, z)), () => tubTree(k, n, 0.27, 1.25 + T * 0.1, 1, 8990 + i * 40 + s)); }
}

const build = (T: number) => (k: Kits) => {
  ground(k, T); lodge(k, T); shuttleHouse(k, winter(T)); sweepStone(k, basin(T)); nursery(k, T); rows(k, T); forest(k, T); entrance(k, T);
  const W = TOWER(T); k.b.within(frame(W.at, 0.8), () => tower(k, style(T), { r: W.r, H: W.H, seed: 8900 }));
  if (T < 4) stump(k.t, OAK(T).add(v3(-1.9, 0, 1.5)), 0.34, 0.42, 76200);
};
const spots = (T: number) => { const { R } = q(T), W = winter(T), stop = W.at.z + W.stops[1][1]; return [
  { at: [-1.55, 2.95] as [number, number], face: 2.6, job: 'schöpft Wasser', path: [[0, R - 0.4], [0, 4.0], [-1.55, 2.95]] as Array<[number, number]> },
  { at: [LANE + 1.2, stop] as [number, number], face: -Math.PI / 2, job: 'pflegt die Kübelbäume', path: [[0, R - 0.4], [0, 4.0], [1.75, 2.6], [2.0, 0.8], [LANE + 1.2, stop]] as Array<[number, number]> },
]; };
const stage = (T: number, colors: [number, number]): StageSpec => {
  const { x, z, ry, o } = LODGE[T - 2], at = (s: number) => v3(s * (o.w / 2 + 0.6), 0, o.d / 2 + 0.3).applyMatrix4(frame(v3(x, 0, z), ry));
  return { key: `forsthaus-${T}`, distance: 72 + T * 4, build: build(T), work: spots(T), moving: [...shuttleParts(winter(T), 'kuebel'), ...sweepParts(basin(T))], effects: sweepWater(basin(T)), fires: LAMPS(T).map((p) => lightFire(style(T), p)), flags: [1].map((s, i) => ({ at: at(s), top: 4.4 + T * 0.35, len: 1.3, h: 0.6, dir: 1 as const, color: colors[i] })) };
};
export const FORSTHAUS_STUFEN: Stages = { 2: stage(2, [0x4f7f3c, B.RED]), 3: stage(3, [0x4f7f46, A.BLUE]), 4: stage(4, [0x3f7a45, 0xb5392f]), 5: stage(5, [0x3f7a45, REN_BLUE]) };
