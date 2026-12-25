// Steinsammler, Ausbaustufen 2–6 (r_stones). Immer dasselbe Bild: hinten der Steinberg mit den runden Findlingen und dem bemalten Stein, links sortierte Haufen, rechts das Fundhaus,
// vorn links der Steinmann. Neu ab Stufe 2: Der Berg ist eingefasst und wächst mit jeder Stufe, und die Steine kommen auf einer schrägen Bahn herunter.
// Der Ablauf ist geschlossen: Das Schütz am Steinkasten geht auf, Steine rutschen in den Wagen, die Winde lässt ihn die Bahn hinab, unten kippt er in den Kasten, leer geht es zurück.
// Ab Stufe 4 fahren zwei Wagen gegengleich. Steine bleiben in jeder Stufe Natursteine; wertvoller werden Mauern, Bahn und Haus. Meter, Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import * as B from './bronze';
import { cycle, pour, track } from './fliessen';
import { besidePier, house, light, lightFire, pier, roundPlaza, tower, way, FLOOR, type House } from './haus-stufen';
import { hash01 } from './kit';
import { stoneOf } from './krieger-stufen';
import { arcStones } from './kultur';
import { heap } from './lager';
import { bush, fern, fir, leafTree } from './natur';
import { BLUE as REN_BLUE, GOLD as REN_GOLD } from './renaissance';
import { slab } from './steinlager';
import { buildLever } from './steinsammler';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { bark, boulder, dressYard, OCHRE, paint, peeled, ROPE, STONE, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

/** Maße je Stufe: Hof, Steinberg (Radius, Höhe, Höhe der oberen Terrasse), Zahl der sortierten Haufen. Der Platz auf der Karte wächst mit (`grow` in `src/data/map.ts`). */
const Q = [
  { R: 6.4, r: 2.75, h: 1.35, up: 0, bins: 3 }, { R: 6.9, r: 2.95, h: 1.55, up: 0, bins: 4 }, { R: 7.4, r: 3.25, h: 1.7, up: 1.2, bins: 4 }, { R: 7.9, r: 3.5, h: 1.9, up: 1.4, bins: 5 }, { R: 8.3, r: 3.75, h: 2.1, up: 1.6, bins: 5 },
];
const q = (n: number) => Q[n - 2], C = (n: number) => v3(-1.15, 0, -q(n).R + q(n).r + 0.4);
/** Bahn: Mitte X, Neigung, Ende. `lanes` = Wagen nebeneinander. */
const X0 = -0.75, SLOPE = 0.42, END = 0.2, TILT = Math.atan(SLOPE), lanes = (n: number) => (n < 4 ? [0] : [-0.72, 0.72]), HW = (n: number) => (n < 4 ? 0.74 : 1.46);
const zf = (n: number) => { const c = C(n); return c.z + Math.sqrt(q(n).r ** 2 - (X0 - c.x) ** 2); }, ze = (n: number) => zf(n) + (q(n).h - END) / SLOPE, rail = (n: number, z: number) => q(n).h - (z - zf(n)) * SLOPE + 0.05;
const BIN = (n: number) => ({ w: HW(n) + 0.1, d: 1.35 + (n > 3 ? 0.3 : 0) }), START = (n: number) => zf(n) + 0.42, STOP = (n: number) => ze(n) - 0.62;
/** Wagen: Kasten und Höhe des Bodens über der Schiene. */
const BOX = { w: 1.0, L: 1.04, h: 0.46, y: 0.52, wheel: 0.2, axle: 0.34 };
const LEVER = (n: number) => v3(C(n).x - q(n).r * 0.52, q(n).h, C(n).z + q(n).r * (n < 4 ? 0.2 : 0.42));
/** Fundhaus rechts, Turm hinten rechts (ab Stufe 4). */
const HOUSES: House[] = [
  { w: 4.2, d: 2.5, H: 2.3, bays: 3, seed: 8100 }, { w: 4.8, d: 2.7, H: 3.2, up: 1.5, bays: 3, seed: 8200 }, { w: 5.6, d: 2.9, H: 3.7, rise: 0.8, bays: 4, seed: 8300 }, { w: 6.2, d: 3.0, H: 2.9, up: 1.9, bays: 4, seed: 8400 }, { w: 6.8, d: 3.1, H: 3.0, up: 2.4, bays: 4, seed: 8500 },
];
const HOME = (n: number) => { const o = HOUSES[n - 2], { R } = q(n), z = [1.0, 1.0, 1.15, 1.25, 1.3][n - 2]; return { o: { ...o, porch: o.d - 0.16, blind: true, doors: [] }, z, x: Math.sqrt(R * R - (o.w / 2 + z) ** 2) - 0.4 - o.d / 2 }; };
const TOWER: Array<{ r: number; H: number } | null> = [null, null, { r: 0.95, H: 5.0 }, { r: 1.05, H: 6.2 }, { r: 1.1, H: 7.0 }], TOWER_AT = (n: number) => pol(2.42, q(n).R - TOWER[n - 2]!.r - 0.5, 0);
/** Rückt die Fahnenmasten je Stufe (2–6) frei neben Steinmann, Haus und Seile: [links, rechts]; auf den Stufen 2–4 steht der rechte am Torpfeiler, neben dem Haus ist kein Platz. */
const MAST = [[v3(-0.14, 0, -0.14), v3(0, 0, 0)], [v3(0.07, 0, -0.07), v3(0, 0, 0)], [v3(-0.35, 0, -0.35), v3(0, 0, 0)], [v3(-0.28, 0, -0.28), v3(0, 0, 0.1)], [v3(-0.07, 0, -0.07), v3(0, 0, 0.1)]];
const LANE = 1.75, CAIRN = (n: number) => pol(-0.5, q(n).R - 1.15, 0), PIERS = (n: number) => [-1, 1].map((s) => v3(LANE + s * 1.15, 0, Math.sqrt(q(n).R ** 2 - (LANE + s * 1.15) ** 2) - 0.75)), LAMPS = (n: number) => { const o = HOME(n); return [-1, 1].map((s) => v3(o.x - o.o.d / 2 - 0.4, 0, o.z + s * (o.o.w / 2 - 0.3))); };

// ── Steine ──────────────────────────────────────────

/** Sorten: helle Lesesteine, Feuerstein mit Kreiderinde, roter Sandstein, Platten, weißer Quarz. */
type Sort = 'round' | 'flint' | 'red' | 'slab' | 'quartz';
const SORTS: Sort[] = ['round', 'flint', 'red', 'slab', 'quartz'], CORE: Record<Sort, number> = { round: 0xa89880, flint: 0x6e6a68, red: 0xa0604a, slab: 0xb09070, quartz: 0xc9c6d2 };
const TONES: Record<Sort, number[]> = { round: [...STONE, 0xd6c8b2, 0xf0e2c8], flint: [0x85796f, 0x7d7167, 0xf2e9d6], red: [0xc9755a, 0xd98a68, 0xb9634c, 0xe0a07c], slab: [0xeec48c, 0xe2ac74, 0xf4d6a4], quartz: [0xf6f2f4, 0xe6e2f0, 0xfbf4ea, 0xdcd8ec] };
function rock(k: Kits, sort: Sort, r: number, s: number) {
  const { b, t, far } = k, m = t.m.stone, tone = shade(TONES[sort][s % TONES[sort].length], s, 0.09);
  if (sort === 'slab') { slab(t, r * 1.15, r * 0.5, s); return; }
  if (sort === 'quartz' && !far) { for (let i = 0; i < 3; i++) b.within(frame(v3((i - 1) * r * 0.4, 0, (hash01(s + i) - 0.5) * r * 0.5), i * 2, 0.25 * (i - 1), (hash01(s + i * 3) - 0.5) * 0.8), () => b.lathe(m, [[r * 0.4, -r * 0.7], [r * 0.42, r * 0.5], [0.001, r * (1.0 + hash01(s + i) * 0.4)]], 6, (a) => shade(TONES.quartz[(s + i) % 4], Math.floor(a * 2) + s, 0.08))); return; }
  b.blob(m, v3(0, 0, 0), r * 1.2, r * (sort === 'round' ? 0.84 : 0.92), r, tone, s, 0.94, far ? 0 : sort === 'round' ? 0.03 : 0.07, far ? 7 : 10, far ? 5 : 7);
}
/** Haufen einer Sorte. */
const pileOf = (k: Kits, sort: Sort, at: V, R: number, H: number, size: number, seed: number) => heap(k.t, at, R, H, size * 1.9, CORE[sort], seed, (p, i, f) => k.b.within(frame(p, hash01(seed + i) * TAU, 0, (hash01(seed + i + 40) - 0.5) * 0.5), () => rock(k, sort, size * (k.far ? 1.6 : 1.1) * (1.08 - f * 0.22) * (0.86 + hash01(i + seed) * 0.3), seed + i)));

// ── Ablauf ──────────────────────────────────────────

const T = 26, phase = (t: number, i: number) => cycle(t, T, -i * (T / 2));
const downAt = (t: number) => track(t, [[0, 0], [6, 0], [12, 1], [18.6, 1], [24.6, 0]]), tipAt = (t: number) => track(t, [[12.4, 0], [14, 1], [16.2, 1], [17.8, 0]]);
const gateAt = (t: number) => track(t, [[0, 0], [0.7, 1], [3.9, 1], [4.7, 0]]), loadAt = (t: number) => track(t, [[1.3, 0], [5, 1], [13.1, 1], [15.4, 0]]);
const cartZ = (n: number, t: number) => lerp(START(n), STOP(n), downAt(t));
/** Winde auf der Terrasse, zwischen Steinkasten und Bahn. */
const HOOK = v3(0, 0.45, -BOX.L / 2 + 0.02), DR = 0.13, DRUM = (n: number) => v3(X0, rail(n, START(n)) + HOOK.y + DR, zf(n) - 0.56);
/** Steinkasten hinter der Winde, davor die Schurre bis über den Wagen. */
const CHUTE = (n: number) => { const { h } = q(n), z = zf(n); return { gate: v3(0, h + 1.44, z - 1.2), lip: v3(0, h + 0.97, z - 0.02), back: z - 2.2, top: h + 2.05 }; };
const SORT_OF = (i: number): Sort => (i ? 'red' : 'round');
type Part = NonNullable<StageSpec['moving']>[number];
function moving(n: number): Part[] {
  const parts: Part[] = [], D = DRUM(n), REST = START(n) + HOOK.z - D.z;
  // In Ruhe hängt das Seil waagrecht zwischen Trommel und Wagen, beim Fahren dreht und streckt es sich
  lanes(n).forEach((dx, i) => {
    const x = X0 + dx, z0 = START(n), base = v3(x, rail(n, z0), z0), go = (t: number) => { const z = cartZ(n, phase(t, i)); return v3(0, rail(n, z) - rail(n, z0), z - z0); }, pivot = v3(0, BOX.y, BOX.L / 2), tipped = (o: THREE.Object3D, t: number) => { o.position.copy(go(t)); o.rotation.x = 0.95 * tipAt(phase(t, i)); };
    parts.push(
      { name: `wagen${i}`, at: base, move: (o, t) => { o.position.copy(go(t)); }, build: (k) => chassis(k, n, 8600 + i) },
      { name: `kasten${i}`, at: base.clone().add(pivot), move: tipped, build: (k) => k.b.within(frame(v3(0, 0, -BOX.L / 2)), () => box(k, n, 8620 + i)) },
      { name: `ladung${i}`, at: base.clone().add(pivot), move: (o, t) => { tipped(o, t); const f = loadAt(phase(t, i)); o.visible = f > 0.03; o.scale.y = Math.max(0.03, f); }, build: (k) => load(k, SORT_OF(i), 8640 + i * 70) },
      { name: `schuetz${i}`, at: v3(x, 0, 0).add(CHUTE(n).gate), move: (o, t) => { o.position.y = 0.44 * gateAt(phase(t, i)); }, build: (k) => { for (let j = 0; j < (k.far ? 1 : 3); j++) k.b.block(k.x.m.wood, 0, k.far ? 0.21 : 0.07 + j * 0.142, 0, 0.62, k.far ? 0.42 : 0.135, 0.05, shade(0xc79a62, i + j), 'x', 0.1); k.b.block(k.x.m.wood, 0, 0.5, 0, 0.1, 0.5, 0.06, shade(0x8a6340, i), 'y', 0.1); k.b.block(k.x.m.wood, 0, 0.74, 0, 0.36, 0.07, 0.07, shade(0x8a6340, i + 2), 'x', 0.1); } },
      { name: `seil${i}`, at: v3(x, D.y - DR, D.z), move: (o, t) => { const g = go(t), l = REST + g.z; o.rotation.x = Math.atan2(-g.y, l); o.scale.z = Math.hypot(g.y, l) / REST; }, build: (k) => k.b.tube(k.t.m.rope, [v3(0, 0, 0), v3(0, 0, REST)], [k.far ? 0.035 : 0.024], new THREE.Color(ROPE), 6) },
      { name: `trommel${i}`, at: v3(x, D.y, D.z), move: (o, t) => { o.rotation.x = (cartZ(n, phase(t, i)) - z0) / DR / 2; }, build: (k) => winch(k, n, i, dx) },
    );
    for (const [j, s] of [-1, 1].entries()) parts.push({ name: `rad${i}${j}`, at: base.clone().add(v3(0, BOX.wheel - s * BOX.axle * SLOPE, s * BOX.axle)), move: (o, t) => { const g = go(t); o.position.copy(g); o.rotation.x = g.z / Math.cos(TILT) / BOX.wheel; }, build: (k) => { for (const e of [-1, 1]) k.b.within(frame(v3(e * 0.43, 0, 0), 0, 0, Math.PI / 2), () => discWheel(k, n)); k.b.block(k.x.m.wood, 0, 0, 0, 0.84, 0.06, 0.06, shade(0x7a5636, j), 'x', 0.1); } });
  });
  parts.push({ name: 'hebel', at: LEVER(n).add(v3(0, 0, -0.6)), ry: -0.5, build: (k) => buildLever(k.t), move: (o, t) => { const s = Math.max(0, Math.sin(t * 1.9)) * (Math.sin(t * 0.475) > -0.2 ? 1 : 0); o.rotation.x = -0.075 * s * s; } });
  return parts;
}

// ── Wagen, Winde, Steinkasten ───────────────────────

const metalOf = (k: Kits, n: number): [THREE.Material, THREE.Color] => (n < 3 ? [k.t.m.wood, new THREE.Color(0x8a6340)] : n === 3 ? [k.a.bronze.bronze, new THREE.Color(B.BRONZE)] : n === 6 ? [k.S.r.brass, new THREE.Color(REN_GOLD)] : [k.M.m.iron, new THREE.Color(0x6a6f75)]);
const HULL = [0, 0, 0xc79a62, B.RED, A.BLUE, 0x8f4a34, 0x3f6a9e];
/** Scheibenrad, Achse Y. */
function discWheel(k: Kits, n: number) {
  const r = BOX.wheel, [mm, mc] = metalOf(k, n); if (k.far) { k.b.lathe(k.x.m.wood, [[0.001, -0.04], [r, -0.04], [r, 0.04], [0.001, 0.04]], 9, () => new THREE.Color(B.WOOD)); return; }
  k.b.lathe(k.x.m.wood, [[0.001, -0.045], [r, -0.04], [r, 0.04], [0.001, 0.045]], 20, (a) => shade(B.WOOD, Math.floor(a), 0.05)); k.b.lathe(mm, [[0.001, -0.07], [0.055, -0.07], [0.055, 0.07], [0.001, 0.07]], 10, () => mc);
  if (n > 3) k.b.lathe(mm, [[r - 0.01, -0.043], [r + 0.012, -0.043], [r + 0.012, 0.043], [r - 0.01, 0.043]], 20, () => mc);
}
/** Untergestell als Keil: Der Kasten steht auch auf der schrägen Bahn waagrecht. */
function chassis(k: Kits, n: number, seed: number) {
  const { b, x } = k, top = BOX.y - 0.03; for (const s of [-1, 1]) {
    b.block(x.m.wood, s * 0.3, top - 0.045, 0, 0.1, 0.09, BOX.L - 0.04, shade(0x9a6f48, seed + s), 'z', 0.1);
    for (const e of [-1, 1]) { const y = BOX.wheel - e * BOX.axle * SLOPE - 0.06; b.block(x.m.wood, s * 0.3, (y + top - 0.09) / 2, e * BOX.axle, 0.09, top - 0.09 - y, 0.12, shade(0x8a6340, seed + s + e), 'y', 0.08); }
    if (!k.far) b.beam(x.m.wood, v3(s * 0.3, BOX.wheel + BOX.axle * SLOPE - 0.02, -BOX.axle), v3(s * 0.3, BOX.wheel - BOX.axle * SLOPE + 0.02, BOX.axle), 0.06, 0.07, shade(0x9a6f48, seed + s + 5), { bevel: 0.1 });
  }
  const [mm, mc] = metalOf(k, n); b.block(mm, 0, HOOK.y, HOOK.z + 0.03, 0.7, 0.06, 0.06, mc, 'x', 0.1);
}
/** Kasten: Boden, vier Bohlenwände, vorn niedriger; Ursprung = Mitte des Bodens. */
function box(k: Kits, n: number, seed: number) {
  const { b, x, far } = k, { w, L, h } = BOX, c = (s: number) => shade(HULL[n], seed + s, 0.07), wood = n === 3 ? k.a.bronze.wood ?? x.m.wood : x.m.wood; b.block(x.m.wood, 0, 0.025, 0, w, 0.05, L, shade(0xb98452, seed), 'z', 0.05);
  const rows = far ? 1 : 3; for (let j = 0; j < rows; j++) { const y = 0.05 + ((j + 0.5) * h) / rows, d = h / rows - (far ? 0 : 0.012); for (const s of [-1, 1]) b.block(wood, s * (w / 2 - 0.025), y, 0, 0.05, d, L, c(j + s), 'z', 0.08); b.block(wood, 0, y, -L / 2 + 0.025, w - 0.1, d, 0.05, c(j + 7), 'x', 0.08); if (j < 2) b.block(wood, 0, y, L / 2 - 0.025, w - 0.1, d, 0.05, c(j + 9), 'x', 0.08); }
  if (far) return; const [mm, mc] = metalOf(k, n); for (const s of [-1, 1]) for (const z of [-0.36, 0.36]) b.block(mm, s * (w / 2 + 0.008), 0.05 + h / 2, z, 0.02, h + 0.02, 0.07, mc, 'y', 0.1);
}
/** Ladung, Ursprung = Kippkante; wird beim Füllen und Kippen in der Höhe gestaucht. */
function load(k: Kits, sort: Sort, seed: number) {
  const { b, t, far } = k, W = BOX.w / 2 - 0.17, l = BOX.L / 2 - 0.17; b.within(frame(v3(0, 0.05, -BOX.L / 2)), () => {
    b.block(t.m.stone, 0, 0.13, 0, BOX.w - 0.12, 0.26, BOX.L - 0.12, new THREE.Color(CORE[sort]), 'x', 0.05); const N = far ? 5 : 17;
    for (let i = 0; i < N; i++) { const a = i * 2.4, f = Math.sqrt(i / N), r = far ? 0.24 : 0.15; b.within(frame(v3(Math.sin(a) * f * W, 0.3 + (1 - f) * 0.2, Math.cos(a) * f * l), i * 1.7), () => rock(k, sort, r * (0.85 + hash01(seed + i) * 0.35), seed + i)); }
  });
}
/** Trommel einer Bahn: Seil in Lagen, zwei Haspelkreuze. */
function winch(k: Kits, n: number, i: number, dx: number) {
  const { b, x, t, far } = k, [mm, mc] = metalOf(k, n), out = dx ? Math.sign(dx) : 1;
  b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => { b.lathe(x.m.wood, [[0.001, -0.5], [0.09, -0.5], [0.09, 0.5], [0.001, 0.5]], far ? 7 : 14, () => new THREE.Color(0xb98452)); b.lathe(t.m.rope, far ? [[DR, -0.2], [DR, 0.2]] : range(-0.2, 0.2, 24).map((y, j) => [DR - (j % 2 ? 0.02 : 0), y] as [number, number]), far ? 7 : 16, () => new THREE.Color(ROPE)); for (const s of [-1, 1]) b.lathe(mm, [[0.001, s * 0.23 - 0.02], [0.19, s * 0.23 - 0.02], [0.19, s * 0.23 + 0.02], [0.001, s * 0.23 + 0.02]], far ? 8 : 18, () => mc); });
  for (const s of dx ? [out] : [-1, 1]) for (let j = 0; j < 4; j++) { const a = (j * Math.PI) / 2 + i; b.beam(x.m.wood, v3(s * 0.46, 0, 0), v3(s * 0.46, Math.cos(a) * 0.36, Math.sin(a) * 0.36), 0.045, 0.045, shade(0xcfa06c, j), { bevel: 0.15 }); if (!far) b.block(x.m.wood, s * 0.52, Math.cos(a) * 0.33, Math.sin(a) * 0.33, 0.16, 0.04, 0.04, shade(0x8a6340, j), 'x', 0.2); }
}
/** Böcke der Winde, Steinkasten mit Schurre. */
function hopper(k: Kits, n: number) {
  const { b, t, x, far } = k, { mat, c } = stoneOf(k, n), { h } = q(n), D = DRUM(n), Z = CHUTE(n), W = n < 4 ? 0.72 : 1.42, wood = (s: number) => shade(n === 3 ? B.RED : 0x9a6f48, s, 0.06);
  for (const s of n < 4 ? [-0.56, 0.56] : [-1.3, 0, 1.3]) for (const e of [-1, 1]) b.beam(x.m.wood, v3(X0 + s, h, D.z + e * 0.24), v3(X0 + s, D.y + 0.06, D.z + e * 0.03), 0.08, 0.09, wood(s * 9 + e), { bevel: 0.1 });
  // Kasten: hinten und seitlich Mauer, vorn Bohlen mit einer Luke je Bahn
  const z1 = Z.gate.z - 0.06, z0 = Z.back, solid = (a: number, e: number, y0: number, y1: number, u: number, v: number, s: number) => (n === 2 ? b.block(x.m.wood, (a + e) / 2, (y0 + y1) / 2, (u + v) / 2, e - a, y1 - y0 - 0.01, v - u, shade(0xb98452, s, 0.09), e - a > v - u ? 'x' : 'z', 0.06) : b.slab(mat, a, e, y0, y1 - 0.006, u, v, c(s), { bev: 0.025, under: y0 > h }));
  const rows = far ? 1 : 5, dh = (Z.top - h) / rows; for (let j = 0; j < rows; j++) { const y = h + j * dh; for (const s of [-1, 1]) { const a = s > 0 ? W - 0.16 : -W; solid(X0 + a, X0 + a + 0.16, y, y + dh, z0, z1, 8700 + j * 3 + s); } solid(X0 - W + 0.165, X0 + W - 0.165, y, y + dh, z0, z0 + 0.16, 8720 + j); }
  const fy = Z.gate.y - 0.02, m = n < 4 ? 1 : 2; solid(X0 - W + 0.165, X0 + W - 0.165, h, fy, z1 - 0.12, z1, 8740);
  const cuts = [-W + 0.165, ...lanes(n).flatMap((d) => [d - 0.32, d + 0.32]), W - 0.165]; for (let i = 0; i < cuts.length; i += 2) if (cuts[i + 1] - cuts[i] > 0.02) solid(X0 + cuts[i], X0 + cuts[i + 1], fy, Z.top, z1 - 0.12, z1, 8750 + i);
  b.block(t.m.stone, X0, (h + Z.top) / 2 - 0.08, (z0 + z1) / 2, W * 2 - 0.34, Z.top - h - 0.16, z1 - z0 - 0.3, new THREE.Color(0xa58c70), 'x', 0);
  for (let i = 0; i < m; i++) { const dx = n < 4 ? 0 : i ? 0.66 : -0.66, sort = SORT_OF(i), N = far ? 7 : 26; for (let j = 0; j < N; j++) { const s = 8760 + i * 60 + j, u = hash01(s) - 0.5, v = hash01(s + 9) - 0.5, r = (far ? 0.26 : 0.17) * (0.8 + hash01(s + 3) * 0.4); b.within(frame(v3(X0 + dx + u * (n < 4 ? 0.95 : 1.15), Z.top - 0.02 + (0.25 - u * u - v * v) * 0.7, (z0 + z1) / 2 + v * 0.62), j), () => rock(k, sort, r, s)); }
    // Steine hinter dem Schütz und die Schurre bis über den Wagen
    const X = X0 + (n < 4 ? 0 : lanes(n)[i]), p = v3(X, fy - 0.03, z1 - 0.1), e = v3(X, Z.lip.y - 0.06, Z.lip.z); for (let j = 0; j < (far ? 2 : 6); j++) b.within(frame(v3(X + ((j % 3) - 1) * 0.18, fy + 0.1 + Math.floor(j / 3) * 0.17, z1 - 0.14), j), () => rock(k, sort, far ? 0.18 : 0.12, 8860 + j + i * 9));
    b.beam(x.m.wood, p, e, 0.66, 0.07, shade(0xcfa06c, i), { bevel: 0.05 }); for (const s of [-1, 1]) { b.beam(x.m.wood, p.clone().add(v3(s * 0.34, 0.1, 0)), e.clone().add(v3(s * 0.34, 0.1, 0)), 0.06, 0.26, shade(HULL[n], i * 3 + s, 0.05), { bevel: 0.08 }); b.beam(x.m.wood, v3(X + s * 0.34, Z.gate.y - 0.04, z1 + 0.09), v3(X + s * 0.34, Z.top + 0.62, z1 + 0.09), 0.08, 0.1, wood(s + i * 3), { bevel: 0.08 }); }
    b.block(x.m.wood, X, Z.top + 0.6, z1 + 0.09, 0.92, 0.1, 0.12, wood(i + 20), 'x', 0.1);
  }
}

// ── Steinberg und Bahn ──────────────────────────────

/** Runde Stützmauer mit Erdreich und Wiese oben. */
function terrace(k: Kits, n: number, at: V, r: number, y0: number, h: number, seed: number) {
  const { b, t, far } = k, { mat, c } = stoneOf(k, n), rows = far ? 2 : Math.round(h / (n === 2 ? 0.3 : 0.38)), dh = h / rows;
  b.within(frame(at.clone().setY(y0)), () => {
    if (n === 2) {
      b.lathe(t.m.stone, [[r - 0.12, 0], [r - 0.14, h]], far ? 14 : 30, () => new THREE.Color(0x9a8468));
      for (let j = 0; j < rows; j++) { const N = Math.round((TAU * r) / (far ? 0.95 : 0.52)); for (let i = 0; i < N; i++) { const a = ((i + (j % 2) * 0.5) / N) * TAU, s = seed + j * 60 + i; b.within(frame(pol(a, r - 0.1, (j + 0.5) * dh), a), () => b.blob(t.m.stone, v3(0, 0, 0), (Math.PI * r) / N * 1.06, dh * 0.6, 0.2, shade(STONE[s % 4], s, 0.09), s, 0.88, far ? 0 : 0.03, far ? 6 : 10, far ? 4 : 6)); } }
    } else {
      for (let j = 0; j < rows; j++) arcStones(b, mat, { r0: r - 0.4, r1: r - j * 0.012, y0: j * dh, y1: (j + 1) * dh - (far ? 0 : 0.006), a0: j * 0.13, a1: j * 0.13 + TAU }, 0.78, (i) => c(i + j * 5), seed + j * 31, { outer: true, bev: 0.025 });
      arcStones(b, mat, { r0: r - 0.42, r1: r + 0.07, y0: h - 0.13, y1: h + 0.012, a0: 0, a1: TAU }, 0.95, (i) => c(i + 90), seed + 400, { outer: true, inner: true, bev: 0.03 });
    }
    const e = n === 2 ? r - 0.06 : r - 0.4; b.grid(t.m.parts.mound, range(0, TAU, far ? 18 : 60), far ? [0.001, 0.6, 1] : range(0.001, 1, 12), (a, f) => { const x = Math.sin(a) * e * f, z = Math.cos(a) * e * f, g = soft(x * 1.6 + 30, z * 1.6 + 30 + seed, 353), w = soft(x * 5 + 30, z * 5 + 30, 354); return { p: v3(x, h - 0.02 + (far ? 0 : (w - 0.4) * 0.05 * (1 - f * f)), z), uv: [x * 0.8, z * 0.8], c: new THREE.Color(0xc79f70).lerp(new THREE.Color(0xdfc194), w * 0.7).lerp(new THREE.Color(0x86a04c), smoothstep(g + (z < 0 ? 0.25 : -0.1), 0.45, 0.7) * 0.9) }; }, { closed: true, flip: true });
    for (let i = 0; i < 40; i += far ? 5 : 1) { const s = seed + 500 + i * 3, a = lerp(1.2, TAU - 1.2, hash01(s)), f = hash01(s + 2); tuftAt(k, pol(a, e * (0.55 + hash01(s + 1) * 0.42), h - 0.02), 0.16 + f * 0.16, i * 9, f > 0.82 ? 0xfaf4e4 : f > 0.7 ? 0x8a8ce8 : undefined); }
  });
}
const tuftAt = (k: Kits, p: V, s: number, seed: number, flower?: number) => k.b.within(frame(v3(0, p.y, 0)), () => tuft(k.b, k.t.m.parts, p.x, p.z, s, seed, flower));
/** Findlinge auf dem Berg, einer bemalt; mit jeder Stufe mehr und größer. */
function hill(k: Kits, n: number) {
  const { t } = k, { r, h, up } = q(n), c = C(n), g = 1 + (n - 2) * 0.07, top = h + up; terrace(k, n, c, r, 0, h, 8900);
  const U = v3(c.x - 0.1, 0, c.z - r * 0.36), ur = r * 0.6; if (up) terrace(k, n, U, ur, h, up, 9000);
  const P = up ? U.clone().add(v3(-0.35, top, -0.35)) : c.clone().add(v3(-r * 0.4, h, -r * 0.42)), S = [1.0 * g, 1.3 * g, 0.8 * g], on = boulder(t, P.clone().add(v3(0, S[1] * 0.62, 0)), S[0], S[1], S[2], 21050, { moss: 0.7, tint: 0xead3aa, ry: 0.1 });
  const mark = (m: Parameters<typeof paint>[1], size: number, cx: number, cy: number, color: number) => paint(t, m, size, (x, y) => on(v3((cx + x) / S[0], (cy + y) / S[1], S[2]), 0.014), () => v3(0, 0.1, 1), color); mark('spiral', 1.1 * g, 0.02, 0.42 * g, OCHRE); mark('hand', 0.42 * g, -0.48 * g, -0.12, 0x7a2e1e); mark('hand', 0.4 * g, 0.48 * g, -0.06, OCHRE);
  const M: Array<[number, number, number]> = up ? [[2.2, 0.8, 0.72], [-2.1, 0.78, 0.62], [1.5, 0.82, 0.55], [-2.7, 0.84, 0.5], [2.75, 0.8, 0.6], [-1.45, 0.8, 0.5], [3.3, 0.86, 0.45]] : [[2.4, 0.62, 0.85], [3.05, 0.72, 0.6], [1.55, 0.72, 0.55], [-2.0, 0.8, 0.45], [1.95, 0.74, 0.5]];
  M.forEach(([a, f, s], i) => boulder(t, pol(a, r * f, h + s * 0.3 * g).add(c), s * 1.15 * g, s * 0.95 * g, s * g, 21000 + i, { ry: i * 1.3, moss: i % 3 === 2 ? 0.5 : 0.85, tint: [0xdcc6a4, 0xcbbda6, 0xe4cda2, 0xc6b8a4][i % 4] }));
  if (up) for (const [i, a] of [2.3, -2.2].entries()) boulder(t, pol(a, ur * 0.68, top + 0.2).add(U), 0.55 * g, 0.5 * g, 0.5 * g, 21020 + i, { ry: i, moss: 0.8 });
  // Mulde und Kiesel unter dem Hebelstein
  const L = LEVER(n); for (let i = 0; i < (k.far ? 3 : 12); i++) t.pebble(pol((i / 12) * TAU * (k.far ? 4 : 1), 0.75 + hash01(i) * 0.15, h + 0.03).add(v3(L.x, 0, L.z)), 0.13, 0.09, 0.11, 21900 + i);
}
/** Schräge Bahn vom Berg herab, mit Schienen, Treppe und Kasten am Fuß. */
function ramp(k: Kits, n: number) {
  const { b, t, x, far } = k, { mat, c } = stoneOf(k, n), { h } = q(n), W = HW(n), a = zf(n) - 0.25, e = ze(n), y = (z: number) => rail(n, z) - 0.05, core = n === 2 ? x.m.daub : mat, tone = n === 2 ? new THREE.Color(0xd9b07c) : c(3);
  // Kern
  for (const s of [-1, 1]) { const X = X0 + s * (W - 0.05), p = [v3(X, 0, a), v3(X, 0, e - 0.02), v3(X, y(e) - 0.05, e - 0.02), v3(X, Math.min(h, y(a)) - 0.05, a)]; if (s < 0) p.reverse(); b.quad(core, p[0], p[1], p[2], p[3], tone, 1.4); }
  const Y = y; b.quad(core, v3(X0 - W + 0.05, Y(e) - 0.02, e), v3(X0 + W - 0.05, Y(e) - 0.02, e), v3(X0 + W - 0.05, h - 0.02, zf(n)), v3(X0 - W + 0.05, h - 0.02, zf(n)), tone, 1.4);
  const at = (z: number) => v3(X0, y(z), z), z0 = zf(n) - 0.02;
  if (n === 2) { const rows = 4, dh = h / rows; for (let j = 0; j < rows; j++) for (const s of [-1, 1]) { const Z = Math.min(e, zf(n) + (h - (j + 1) * dh) / SLOPE + 0.1); if (Z - a > 0.4) t.log(v3(X0 + s * W, (j + 0.5) * dh, a), v3(X0 + s * W, (j + 0.5) * dh, Z), dh * 0.52, dh * 0.49, { tint: bark(9100 + j + s), seed: 9100 + j + s, seg: 10, rings: 4 }); } }
  else { const dh = 0.36, rows = Math.ceil(h / dh); for (let j = 0; j < rows; j++) { const lim = zf(n) + (h - Math.min(h, (j + 1) * dh)) / SLOPE, N = Math.max(1, Math.round((lim - a) / (far ? 1.8 : 0.72))); if (lim - a < 0.4) continue; for (let i = 0; i < N; i++) for (const s of [-1, 1]) b.slab(mat, X0 + (s > 0 ? W - 0.2 : -W), X0 + (s > 0 ? W : -W + 0.2), j * dh, (j + 1) * dh - 0.008, lerp(a, lim, i / N) + 0.005, lerp(a, lim, (i + 1) / N) - 0.005, c(9100 + j * 9 + i + s), { bev: 0.025 }); } }
  // Wangen, Bohlen und Schienen; die Schienen liegen auf der Höhe der Räder
  const up = v3(0, 1, SLOPE).normalize(), beam = (mm: THREE.Material, dx: number, off: number, w: number, d: number, col: THREE.Color, s = z0, f = e) => b.beam(mm, at(s).add(v3(dx, 0, 0)).addScaledVector(up, off), at(f).add(v3(dx, 0, 0)).addScaledVector(up, off), w, d, col, { up, bevel: 0.06 });
  for (const s of [-1, 1]) beam(n === 2 ? x.m.wood : mat, s * (W - 0.03), 0.0, 0.2, 0.2, n === 2 ? shade(0xb98452, s) : c(9200 + s)); if (n > 3) beam(mat, 0, -0.02, 0.24, 0.12, c(9210));
  if (!far) for (const dx of lanes(n)) { const N = Math.round((e - z0) / 0.34); for (let i = 0; i < N; i++) { const p = at(lerp(z0, e, (i + 0.5) / N)).add(v3(dx, 0, 0)).addScaledVector(up, 0.0); b.beam(x.m.wood, p.clone().add(v3(-0.56, 0, 0)), p.clone().add(v3(0.56, 0, 0)), 0.15, 0.05, shade(0xb98d5e, i + dx, 0.1), { up, bevel: 0.05 }); } }
  const [rm, rc] = n < 5 ? [x.m.wood, new THREE.Color(0xd9b07c)] : metalOf(k, n); for (const dx of lanes(n)) for (const s of [-1, 1]) beam(rm, dx + s * 0.43, 0.025, 0.09, 0.045, rc);
  // Stirnmauer am Fuß, dahinter die Kästen, in die gekippt wird
  const { w, d } = BIN(n), yE = y(e); b.slab(mat, X0 - w, X0 + w, 0, yE + 0.03, e - 0.04, e + 0.14, c(9220), { bev: 0.03 });
  const H = 0.34 + n * 0.03, wall = (u0: number, u1: number, v0: number, v1: number, s: number) => { if (n === 2) { const alongX = u1 - u0 > v1 - v0, m = 2; for (let j = 0; j < m; j++) { const yy = ((j + 0.5) * H) / m, r = H / m * 0.54; if (alongX) t.log(v3(u0 - 0.1, yy, (v0 + v1) / 2), v3(u1 + 0.1, yy, (v0 + v1) / 2), r, r, { tint: bark(9230 + s + j), seed: 9230 + s + j, seg: 9, rings: 3 }); else t.log(v3((u0 + u1) / 2, yy, v0), v3((u0 + u1) / 2, yy, v1), r, r, { tint: bark(9240 + s + j), seed: 9240 + s + j, seg: 9, rings: 3 }); } } else b.slab(mat, X0 + 0 + u0 - X0, u1, 0, H, v0, v1, c(9230 + s), { bev: 0.03 }); };
  for (const s of [-1, 1]) wall(X0 + s * w - (s > 0 ? 0 : 0.18), X0 + s * w + (s > 0 ? 0.18 : 0), e + 0.15, e + 0.15 + d, 1 + s); wall(X0 - w - 0.18, X0 + w + 0.18, e + 0.155 + d, e + 0.335 + d, 5); if (n > 3) wall(X0 - 0.09, X0 + 0.09, e + 0.15, e + 0.15 + d, 7);
  lanes(n).forEach((dx, i) => pileOf(k, SORT_OF(i), v3(X0 + dx, 0, e + 0.17 + d / 2), n < 4 ? 0.68 : 0.62, 0.5 + n * 0.03, 0.17, 9300 + i * 200));
  // Treppe hinauf, rechts an der Bahn
  const x0 = X0 + W + (n === 2 ? 0.16 : 0.04), x1 = x0 + 0.72, zc = C(n).z + Math.sqrt(q(n).r ** 2 - (x1 - C(n).x) ** 2) - 0.25, m = Math.round(h / 0.225), step = 0.27; for (let i = 0; i < m; i++) { const top = h - ((i + 1) * h) / (m + 0) + h / m - h / m; if (top < 0.05) break; b.slab(n === 2 ? x.m.daub : mat, x0, x1, 0, top, i ? zc + i * step + 0.003 : zc - 0.1, zc + (i + 1) * step, n === 2 ? shade(0xd9b07c, i) : c(9250 + i), { bev: 0.02 }); if (n === 2) t.log(v3(x0 - 0.02, top - 0.05, zc + (i + 1) * step), v3(x1 + 0.04, top - 0.05, zc + (i + 1) * step), 0.06, 0.055, { mat: t.m.wood, tint: peeled(9250 + i), seed: 9250 + i, seg: 8, rings: 2 }); }
}

// ── Haufen, Fundhaus, Hof ───────────────────────────

/** Sortierte Haufen in niedrigen Kästen am linken Rand; mit jeder Stufe mehr Sorten, größer und höher. */
const BINS = (n: number) => { const { R, bins } = q(n), r = 0.86 + n * 0.03, st = (r * 2 + 0.26) / (R - r - 0.45); return range(0, bins - 1, bins - 1).map((i) => ({ a: -1.02 - i * st, p: pol(-1.02 - i * st, R - r - 0.45, 0), r, sort: SORTS[(i + 1) % 5] })); };
function sorted(k: Kits, n: number) {
  const { b, t, far } = k, { mat, c } = stoneOf(k, n), H = 0.3 + n * 0.06; BINS(n).forEach(({ a, p, r, sort }, i) => b.within(frame(p, a + Math.PI), () => {
    // Bogenmauer, zum Hof hin offen
    if (n === 2) for (let j = 0; j < (far ? 8 : 15); j++) { const f = lerp(1.0, TAU - 1.0, j / (far ? 7 : 14)); t.pebble(pol(f, r - 0.06, H * 0.4), far ? 0.36 : 0.23, H * 0.62, 0.17, 9500 + i * 20 + j); }
    else for (let j = 0; j < (far ? 1 : 2); j++) arcStones(b, mat, { r0: r - 0.2, r1: r, y0: far ? 0 : (j * H) / 2, y1: far ? H : ((j + 1) * H) / 2, a0: 0.95, a1: TAU - 0.95 }, 0.5, (s) => c(s + i), 9500 + i * 20 + j * 7, { outer: true, inner: true, bev: 0.025 });
    pileOf(k, sort, v3(0, 0, 0), r - 0.24, 0.62 + n * 0.09, 0.15 + (i % 2) * 0.02, 9600 + i * 150);
  }));
}
/** Ammonit: Spirale mit Rippen, liegt am Ursprung, Blick nach +Z. */
function ammonite({ b, t, far }: Kits, r: number, seed: number) { const N = far ? 8 : 26; b.tube(t.m.stone, range(0, 1, N).map((k) => { const a = k * TAU * 2.2 + seed, q0 = r * (0.95 - k * 0.8); return v3(Math.sin(a) * q0, r + Math.cos(a) * q0, 0); }), range(0, 1, N).map((k, i) => r * 0.27 * (1 - k * 0.72) * (i % 2 ? 0.86 : 1.08)), shade(0xd9a66a, seed, 0.1), far ? 5 : 8); }
/** Druse: graue Schale, innen Kristalle. */
function geode({ b, t, far }: Kits, r: number, tone: number, seed: number) {
  b.within(frame(v3(0, r * 0.9, 0), 0, -0.35), () => { b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(t.m.stone, [[0.001, -r], [r * 0.62, -r * 0.78], [r * 0.95, -r * 0.35], [r, 0], [r * 0.84, 0.01], [r * 0.62, -r * 0.4], [0.001, -r * 0.6]], far ? 8 : 16, (a, i) => (i > 3 ? new THREE.Color(tone).multiplyScalar(0.8) : shade(0xb9ab98, Math.floor(a * 3) + seed, 0.1))));
    if (!far) for (let i = 0; i < 13; i++) { const a = i * 2.4, f = Math.sqrt(i / 13) * 0.68; b.within(frame(v3(Math.sin(a) * f * r, Math.cos(a) * f * r, -r * (0.55 - f * 0.4)), 0, 0, 0), () => b.within(frame(v3(0, 0, 0), Math.sin(a) * -f * 0.7, Math.PI / 2 + Math.cos(a) * f * 0.7), () => b.lathe(t.m.stone, [[r * 0.13, 0], [r * 0.13, r * 0.3], [0.001, r * 0.5]], 5, (q0) => shade(tone, i + Math.floor(q0 * 2), 0.14)))); } });
}
/** Fundhaus: offene Bögen, in jeder Achse ein Regal mit Kristallen, Ammoniten und Steinen. */
function finds(k: Kits, n: number) {
  const { o, x, z } = HOME(n), { b, far } = k, wood = k.x.m.wood, y = FLOOR[n], zb = -o.d / 2 + 0.24, bw = o.w / o.bays, top = [0, 0, 1.9, 2.0, 2.4, 2.1, 2.1][n];
  b.within(frame(v3(x, 0, z), -Math.PI / 2), () => {
    house(k, n, o);
    for (let i = 0; i < o.bays; i++) {
      const cx = -o.w / 2 + (i + 0.5) * bw, W = bw * 0.8, D = 0.62; for (const s of [-1, 1]) b.block(wood, cx + s * (W / 2 - 0.03), y + (top - y) / 2, zb + D / 2, 0.06, top - y, D, shade(0x9a6f48, i + s), 'y', 0.05);
      const rows = 3; for (let j = 0; j < rows; j++) { const Y = y + 0.1 + (j * (top - y - 0.12)) / rows, m = far ? 1 : Math.max(2, Math.round(W / 0.42)); b.block(wood, cx, Y, zb + D / 2, W - 0.1, 0.05, D, shade(0xcfa06c, i * 3 + j), 'x', 0.05); for (let e = 0; e < m; e++) { const s = 9800 + i * 31 + j * 7 + e, px = cx + ((e + 0.5) / m - 0.5) * (W - 0.22), kind = (i * 2 + j + e) % 4, r = 0.13 + hash01(s) * 0.03; b.within(frame(v3(px, Y + 0.025, zb + D * 0.58)), () => { if (kind === 0) geode(k, r * 1.15, [0x9a6fc8, 0x6fa8d8, 0xe89ab0][(i + j) % 3], s); else if (kind === 1) ammonite(k, r * 1.05, s); else b.within(frame(v3(0, r * 0.75, 0), e), () => rock(k, kind === 2 ? 'quartz' : (['flint', 'red'] as Sort[])[(i + j) % 2], r, s)); }); } }
    }
    // Schaustück vor dem Haus: große Druse, je Stufe größer
    if (n > 2) { const g = 0.3 + n * 0.06; b.within(frame(v3(-o.w / 2 + 0.2, 0, o.d / 2 + 0.75), 0.25), () => { const { mat, c } = stoneOf(k, n); b.slab(mat, -0.42, 0.42, 0, 0.42, -0.34, 0.34, c(5), { bev: 0.03 }); b.slab(mat, -0.48, 0.48, 0.42, 0.52, -0.4, 0.4, c(6), { bev: 0.03, under: true }); b.within(frame(v3(0, 0.52, 0)), () => geode(k, g, 0x9a6fc8, 9900)); }); }
  });
}
/** Steinmann, wächst mit jeder Stufe. */
function cairn(k: Kits, n: number) {
  const { b, t, far } = k, { mat, c } = stoneOf(k, n), s = [1.05, 1.2, 1.3, 1.42, 1.55][n - 2], base = n > 2 ? 0.3 : 0, rows = far ? 4 : 8;
  b.within(frame(CAIRN(n)), () => {
    if (n > 2) arcStones(b, mat, { r0: 0.001, r1: 0.78 * s, y0: 0, y1: base, a0: 0, a1: TAU }, 0.6, (i) => c(i), 9950, { outer: true, bev: 0.03 });
    for (let j = 0; j < rows; j++) { const f = j / rows, r = 0.6 * s * (1 - f * 0.88), N = Math.max(3, Math.round(8 * (1 - f * 0.7))); for (let i = 0; i < N; i++) { const e = 22910 + j * 20 + i, u = (far ? 0.34 : 0.23) * s * (1 - f * 0.35); b.within(frame(pol(((i + (j % 2) * 0.5) / N) * TAU, r * 0.8, base + (0.1 + f * 1.5) * s), hash01(e) * 6), () => b.blob(t.m.stone, v3(0, 0, 0), u * 1.2, u * 0.66, u, shade(STONE[e % 4], e, 0.1), e, 0.9, far ? 0 : 0.03, far ? 7 : 13, far ? 5 : 8)); } }
    let y = base + 1.5 * s; for (const [i, r] of [0.27, 0.2, 0.13].entries()) { const h = r * 0.66 * s; b.blob(t.m.stone, v3(0.02 * i, y + h, 0), r * 1.12 * s, h, r * s, shade([0xe6d0a8, 0xb9b4ae, 0xf4ead8][i], i, 0.05), 22980 + i, 0.92, far ? 0 : 0.03, far ? 8 : 16, far ? 5 : 9); y += h * 1.88; }
  });
}
function court(k: Kits, n: number) {
  const { t } = k, { R } = q(n), rim = (a: number) => R - 0.3 + 0.12 * Math.sin(a * 4 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 351) - 0.5) * 0.4, B0 = ze(n) + BIN(n).d + 0.5;
  yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xe4cda4), 0.5 * Math.exp(-Math.pow((x - LANE) / 0.9, 2)) * smoothstep(z, -1, 1)); }, 0.5);
  dressYard(t, R, rim, 260, 90, (x, z) => (Math.hypot(x, z) > R * 0.86 && !(Math.abs(x - LANE) < 1.4 && z > 0)));
  for (let i = 0; i < (k.far ? 16 : 90); i++) { const s = 23000 + i * 5, a = lerp(-2.6, 0.25, hash01(s)), r = Math.sqrt(hash01(s + 1)) * R * 0.94, x = Math.sin(a) * r, z = Math.cos(a) * r, u = (k.far ? 0.13 : 0.05) + Math.pow(hash01(s + 2), 3) * 0.1; if (z < zf(n) - 0.6 || (Math.abs(x - X0) < HW(n) + 0.4 && z < B0) || x > 0.6) continue; t.pebble(v3(x, u * 0.4, z), u * 1.25, u * 0.8, u, s); }
  if (n > 2) { const z = HOME(n).z; way(k, n, LANE - 0.65, LANE + 0.65, z + 1.55, Math.sqrt(R * R - 6) - 0.7, 9970); roundPlaza(k, n, v3(LANE, 0, z), 0.3, 1.5, 9980); }
  for (const [i, p] of LAMPS(n).entries()) light(k, n, p, 9985 + i); for (const [i, p] of PIERS(n).entries()) { pier(k, n, p, 1.7 + n * 0.18, 0.4 + n * 0.03, 9990 + i * 7, true); k.b.within(frame(p.clone().setY(1.7 + n * 0.18)), () => { if (n < 4) k.b.within(frame(v3(0, 0.2, 0)), () => rock(k, 'round', 0.24, 9995 + i)); else geode(k, 0.2 + n * 0.02, i ? 0x6fa8d8 : 0x9a6fc8, 9996 + i); }); }
  const W = TOWER[n - 2]; if (W) k.b.within(frame(TOWER_AT(n), TOWER_AT(n).x > 0 ? -0.7 : 0), () => tower(k, n, { ...W, seed: 9700 }));
  fir(t, pol(-2.62, R - 0.95, 0), 4.6 + n * 0.5, 0.95, 24000); fir(t, pol(-2.36, R - 0.85, 0), 3.8 + n * 0.4, 0.8, 24100); if (n < 4) fir(t, pol(2.5, R - 1.1, 0), 5.2 + n * 0.4, 1.0, 24200);
  leafTree(t, pol(0.62, R - 1.2, 0), 3.4 + n * 0.3, 0.95, 24300, { leaves: 620 }); for (const [i, a] of [-0.82, 0.74, 2.75, 2.05].entries()) bush(t, pol(a, R - 0.62, 0), 0.5, 0.6, 24400 + i * 300, { leaves: 150, fruit: i % 2 ? [0xc22f3c, 0xdb4c46] : undefined }); for (let i = 0; i < 4; i++) fern(t, pol(2.9 + i * 0.13, R - 0.5, 0), 0.45, 24900 + i * 5);
}

const build = (n: number) => (k: Kits) => { court(k, n); hill(k, n); ramp(k, n); hopper(k, n); sorted(k, n); finds(k, n); cairn(k, n); };
/** Schüttungen: aus dem Steinkasten in den Wagen, unten aus dem Wagen in den Kasten. */
const pours = (n: number): StageSpec['effects'] => (g, _d, anims) => lanes(n).forEach((dx, i) => {
  const x = X0 + dx, Z = CHUTE(n), z0 = START(n), zs = STOP(n), y0 = rail(n, z0) + BOX.y, y1 = rail(n, zs) + BOX.y, e = ze(n), o = { n: 22, size: 0.11, tones: TONES[SORT_OF(i)], width: 0.5, seed: 9400 + i * 200 };
  pour(g, anims, [v3(x, Z.gate.y + 0.02, Z.gate.z - 0.1), v3(x, Z.lip.y + 0.02, Z.lip.z), v3(x, y0 + 0.55, z0 - 0.12), v3(x, y0 + 0.16, z0 + 0.08)], { ...o, time: 1.1, during: 3.2, ease: 1.3, age: (t) => phase(t, i) - 0.5 });
  pour(g, anims, [v3(x, y1 + 0.3, zs + 0.1), v3(x, y1 + 0.02, zs + BOX.L / 2 + 0.1), v3(x, 0.62, e + 0.62), v3(x, 0.42, e + 0.95)], { ...o, time: 0.95, during: 2.0, ease: 1.4, age: (t) => phase(t, i) - 13.0 });
});
const spots = (n: number): StageSpec['work'] => { const { R } = q(n), h = HOME(n), start: [number, number] = [LANE, Math.sqrt(R * R - LANE * LANE) - 0.3], bx = X0 + BIN(n).w + 0.8, bz = ze(n) + 0.2 + BIN(n).d / 2; return [
  { at: [bx, bz], face: -Math.PI / 2, job: 'liest die Steine aus dem Kasten aus', path: [start, [LANE, bz], [bx, bz]] },
  { at: [LANE - 0.05, h.z], face: Math.PI / 2, job: 'ordnet die Funde ins Regal', path: [start, [LANE - 0.05, h.z]] },
]; };
const stage = (n: number, colors: [number, number]): StageSpec => ({
  key: `steinsammler-${n}`, distance: 62 + n * 4, build: build(n), moving: moving(n), work: spots(n), effects: pours(n), fires: LAMPS(n).map((p) => lightFire(n, p)),
  flags: [{ at: CAIRN(n).add(pol(-0.5, -0.95 - n * 0.06, 0)).add(MAST[n - 2][0]), top: 3.4 + n * 0.4, len: 1.1, h: 0.55, dir: -1, color: colors[0] }, { at: n < 5 ? besidePier(PIERS(n)[0], 0.4 + n * 0.03, -1) : v3(HOME(n).x - HOME(n).o.d / 2 - 0.4, 0, HOME(n).z + HOME(n).o.w / 2 + 0.25).add(MAST[n - 2][1]), top: 3.4 + n * 0.4, len: 1.1, h: 0.55, dir: 1, color: colors[1] }],
});
export const STEINSAMMLER_STUFEN: Stages = { 2: stage(2, [0x6f8f4a, 0xc4512c]), 3: stage(3, [B.RED, B.BLUE]), 4: stage(4, [A.RED, 0x4f7f46]), 5: stage(5, [0x3f7a45, 0xb5392f]), 6: stage(6, [0x3f7a45, REN_BLUE]) };
