// Sammelplatz, Ausbaustufen 2–6 (r_bushes). Immer dasselbe Bild: hinten die offene Fruchthalle mit Körben, rechts Apfelbäume mit Leiter und Seilzug, links die Bienen,
// in der Mitte der Knackstein oder Brunnen, davor Kräuter- und Beerenbeete, Trockenmatten, ringsum Beerenbüsche.
// Der Garten wächst mit: aus zwei Beeten vor einem Schuppen wird ein Fruchtgarten mit sechs Beeten, Laubengang und Turm. 2 Lehmhalle und Zaun, 3 bemalte Halle mit
// Laubengang und Mauer, 4 Säulenhalle mit Brunnen, 5 Klostergarten, 6 Lustgarten der Renaissance mit Buchshecken. Meter, Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { pool, spout } from './antikhof';
import * as B from './bronze';
import { poolMaterial, stream, waterMaterial } from './fliessen';
import { FLOOR, house, light, lightFire, pier, roundPlaza, tower, way, type House } from './haus-stufen';
import { hash01 } from './kit';
import { stoneOf } from './krieger-stufen';
import { arcStones } from './kultur';
import { pole } from './lager';
import { BLUE_LEAF, bush, fern, foliage, forestFloor, HAZEL_LEAF, leaf, LEAF, leafTree, mushroom, mushrooms, stump, type Lobe } from './natur';
import { BLUE as REN_BLUE, GOLD as REN_GOLD } from './renaissance';
import { bees, BLACK, BLUE, CAP, NUT, RED } from './sammelplatz';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { bark, dressYard, flatStone, peeled, ROPE, seat, STRAW, yard } from './urzeit';
import { morsel } from './vorratsgrube';

const { lerp, smoothstep } = THREE.MathUtils;

/** Radius des Gartens je Stufe; der Platz auf der Karte wächst mit (`grow` in `src/data/map.ts`). */
const RADIUS = [0, 0, 8.4, 8.9, 9.4, 9.9, 10.4];
/** Mitte des Gartens: bis Stufe 3 der Knackstein, danach der Brunnen; der Knackstein steht dann vor der Halle. */
const MID = v3(0, 0, 1.2), CRACK = (n: number) => (n < 4 ? MID : v3(2.0, 0, -2.2));
const APPLE = [0xc8372e, 0xe0563a, 0xd98f34, 0xb02a2c], GRAPE = [0x5a2f6e, 0x76418a, 0x472458], HONEY = [0xf0b43c, 0xe09a2a, 0xf7cc62];
interface Hall { z: number; o: House }
const HALL: Hall[] = [
  { z: -4.7, o: { w: 5.4, d: 3.0, H: 2.4, bays: 3, porch: 1.9, seed: 3100, blind: true } },
  { z: -5.1, o: { w: 6.8, d: 3.1, H: 3.3, up: 2.0, bays: 4, porch: 2.0, seed: 3200, blind: true } },
  { z: -5.6, o: { w: 8.0, d: 3.3, H: 4.1, rise: 0.95, bays: 5, porch: 2.1, seed: 3300, blind: true } },
  { z: -5.9, o: { w: 9.0, d: 3.4, H: 3.2, up: 2.2, bays: 5, porch: 2.1, seed: 3400, blind: true } },
  { z: -6.2, o: { w: 10.0, d: 3.5, H: 3.3, up: 2.5, bays: 6, porch: 2.2, seed: 3500, blind: true } },
];
const TOWER = [null, null, { at: v3(5.5, 0, -6.1), r: 1.05, H: 5.0 }, { at: v3(5.7, 0, -6.4), r: 1.2, H: 6.6 }, { at: v3(6.4, 0, -6.5), r: 1.1, H: 7.4 }];
/** Apfelbäume rechts, der erste mit Leiter und Seilzug; danach Nussbäume hinten links. */
const APPLES = (n: number): V[] => { const R = RADIUS[n]; return [v3(R - 3.0, 0, -2.6), v3(R - 2.0, 0, 0.7), v3(R - 2.6, 0, 4.0), v3(R - 4.6, 0, 6.4)].slice(0, n < 3 ? 2 : n < 5 ? 3 : 4); };
const PULLEY = (n: number) => APPLES(n)[0].clone().add(v3(-1.0, 2.75, 1.25));
const BEES = (n: number) => frame(v3(-RADIUS[n] + 2.1, 0, -3.1), 1.15);
const PIERS = (n: number) => [-1, 1].map((s) => v3(s * 1.95, 0, RADIUS[n] - 1.2)), LAMPS = (n: number) => [-1, 1].map((s) => v3(s * 1.55, 0, RADIUS[n] - 2.7));
/** Beete: [x, z, Breite, Tiefe, Sorte]. */
const BEDS = (n: number): Array<[number, number, number, number, number]> => {
  const w = 1.9 + (n - 2) * 0.12, d = 1.9 + (n - 2) * 0.1, x = 2.35 + w / 2, all: Array<[number, number, number, number, number]> = [[x, 4.05, w, d, 0], [-x, 4.05, w, d, 1], [-x, -0.95, w, d, 2], [x, -0.75, w, 1.7, 3], [-x - w / 2 - 1.55, 3.95, 1.7, d, 4], [x + 0.2, 6.75, 1.9, 1.3, 1]];
  return all.slice(0, [2, 4, 4, 5, 6][n - 2]);
};

// ── Früchte, Körbe, Pflanzen ────────────────────────

/** Schlichter Korb mit einem Berg Früchte; `fruit` = Halbmesser einer Frucht. */
function heap(k: Kits, at: V, r: number, h: number, tones: number[], fruit: number, seed: number) {
  const { b, x, far } = k;
  b.within(frame(at, hash01(seed) * TAU), () => {
    if (far) { b.lathe(x.m.straw, [[r * 0.78, 0], [r, h], [0.001, h + r * 0.35]], 6, (_q, i) => new THREE.Color(i > 1 ? tones[0] : 0xd6a560)); return; }
    const rows = 6; b.lathe(x.m.straw, [[0.001, 0.01], [r * 0.76, 0.01], ...range(0, 1, rows * 2).map((q, i): [number, number] => [r * (0.76 + 0.24 * Math.sin(q * 1.6)) + (i % 2 ? 0.014 : 0), h * q]), [r * 1.05, h + 0.02], [r * 1.02, h + 0.05], [r * 0.92, h + 0.03], [r * 0.88, h * 0.72], [0.001, h * 0.7]], 12, (q, i) => shade(STRAW[(i + Math.round(q * 2)) % 3], seed + i, 0.1).multiplyScalar(i % 2 ? 0.86 : 1.04), 2.4);
    const n = Math.min(26, Math.max(9, Math.round((r * r * 2.6) / (fruit * fruit)))); for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.4) / n) * (r * 0.9 - fruit * 0.6); b.blob(x.m.plant, pol(a, q, h * 0.9 + fruit * 0.4 + (1 - (q / r) * (q / r)) * r * 0.42), fruit, fruit * 0.92, fruit, shade(tones[i % tones.length], seed + i, 0.12), seed + i, 1, 0.03, 6, 4); }
  });
}
const SORTS: Array<[number[], number]> = [[APPLE, 0.085], [RED, 0.055], [BLUE, 0.055], [NUT, 0.06], [BLACK, 0.055], [CAP, 0.07], [HONEY, 0.075]];
/** Kante eines Beets je Stufe: Feldsteine, Steinplatten, Marmor, Bruchstein, Buchshecke. */
export function edge(k: Kits, n: number, w: number, d: number, seed: number) {
  const { b, t, x, far } = k, { mat, c } = stoneOf(k, n), sides: Array<[number, number, number, number]> = [[-w / 2, d / 2, w / 2, d / 2], [w / 2, d / 2, w / 2, -d / 2], [w / 2, -d / 2, -w / 2, -d / 2], [-w / 2, -d / 2, -w / 2, d / 2]];
  for (const [i, [x0, z0, x1, z1]] of sides.entries()) {
    const L = Math.hypot(x1 - x0, z1 - z0), e = far ? 1 : Math.max(2, Math.round(L / (n === 2 ? 0.26 : 0.62))), h = [0, 0, 0, 0.22, 0.26, 0.3, 0.16][n];
    b.within(frame(v3((x0 + x1) / 2, 0, (z0 + z1) / 2), Math.atan2(-(z1 - z0), x1 - x0)), () => {
      if (n === 2) { if (far) b.block(x.m.stone, 0, 0.06, 0, L, 0.14, 0.18, new THREE.Color(0xcbb692), 'x', 0); else for (let q = 0; q < e; q++) t.pebble(v3(-L / 2 + ((q + 0.5) * L) / e, 0.06, 0), 0.14 + hash01(seed + q + i * 9) * 0.05, 0.11, 0.11, seed + q + i * 20); return; }
      for (let q = 0; q < e; q++) b.slab(mat, -L / 2 - 0.08 + (q * (L + 0.16)) / e + 0.004, -L / 2 - 0.08 + ((q + 1) * (L + 0.16)) / e - 0.004, -0.02, h, -0.09, 0.09 - i * 0.004, n === 3 && q % 2 ? shade(B.RED, seed + q, 0.05) : c(seed + q + i * 5), { bev: 0.02 });
      if (n < 6) return;
      // Buchshecke auf der Kante
      const W = 0.13, y1 = 0.44; b.slab(x.m.plant, -L / 2 - W, L / 2 + W, h - 0.02, y1, -W, W, new THREE.Color(0x4c7a34), { bev: 0.04, low: 0.62 });
      if (!far) for (let q = 0; q < L * 34; q++) { const s = seed + q * 5 + i * 700, up = hash01(s) < 0.45, side = hash01(s + 1) < 0.5 ? -1 : 1, p = up ? v3(lerp(-L / 2, L / 2, hash01(s + 2)), y1, lerp(-W, W, hash01(s + 3))) : v3(lerp(-L / 2, L / 2, hash01(s + 2)), lerp(h, y1, hash01(s + 3)), side * W), nn = up ? v3(0, 1, 0) : v3(0, 0.4, side).normalize(); leaf(t, p, v3(hash01(s + 4) - 0.5, 0.5, up ? hash01(s + 5) - 0.5 : side * 0.5).normalize(), 0.085, 0.055, nn, shade(0x639544, s, 0.25)); }
    });
  }
  if (n > 3) for (const [i, [x0, z0]] of sides.entries()) b.within(frame(v3(x0, 0, z0)), () => { if (n === 6) { b.slab(mat, -0.17, 0.17, 0, 0.5, -0.17, 0.17, c(seed + i), { bev: 0.02 }); b.blob(x.m.plant, v3(0, 0.72, 0), 0.24, 0.24, 0.24, new THREE.Color(0x558238), seed + i, 1, 0.1, far ? 6 : 12, far ? 4 : 8); } else b.slab(mat, -0.14, 0.14, 0, 0.4, -0.14, 0.14, c(seed + i), { bev: 0.03 }); });
}
/** Ein Beet mit Reihen: 0 Erdbeeren, 1 Lavendel, 2 Ringelblumen und Salbei, 3 Heidelbeeren, 4 Kamille und Klatschmohn. */
export function bed(k: Kits, n: number, [cx, cz, w, d, kind]: [number, number, number, number, number], seed: number) {
  const { b, t, x, far } = k, y = n === 2 ? 0.07 : 0.13;
  b.within(frame(v3(cx, 0, cz)), () => {
    b.grid(k.t.m.soil, range(-w / 2, w / 2, far ? 1 : 14), range(-d / 2, d / 2, far ? 1 : 16), (px, pz) => ({ p: v3(px, y + (far ? 0 : 0.045 * Math.cos((px / 0.5) * TAU)), pz), uv: [px * 0.6, pz * 0.6], c: shade(0x8a6240, Math.round(pz * 7), 0.08) }), { flip: true });
    edge(k, n, w, d, seed);
    const cols = Math.round(w / 0.5), rows = Math.round(d / (kind === 3 ? 0.62 : 0.4));
    if (far) { for (let i = 0; i < cols; i++) b.block(x.m.plant, -w / 2 + ((i + 0.5) * w) / cols, y + 0.14, 0, 0.3, 0.26, d * 0.86, new THREE.Color([0x7d9a45, 0xa58ac0, i % 2 ? 0xe2ae46 : 0x9db585, 0x6a8a58, i % 2 ? 0xe9e0c4 : 0xcf5a3c][kind]), 'z', 0.3); return; }
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const s = seed + 60 + i * 41 + j * 7, px = -w / 2 + ((i + 0.5) * w) / cols + (hash01(s) - 0.5) * 0.08, pz = -d / 2 + ((j + 0.5) * d) / rows + (hash01(s + 1) - 0.5) * 0.1;
      if (kind === 0) {
        for (let q = 0; q < 9; q++) { const a = hash01(s + q) * TAU, dir = pol(a, 1, 0.75 + hash01(s + q + 9) * 0.6).normalize(); leaf(t, v3(px, y, pz).addScaledVector(dir, 0.08), dir, 0.17, 0.13, v3(-dir.x * 0.5, 1, -dir.z * 0.5).normalize(), shade(LEAF[q % 4], s + q, 0.14)); }
        for (let q = 0; q < 4; q++) b.blob(x.m.plant, v3(px, y + 0.045 + (q % 2) * 0.05, pz).add(pol(hash01(s + q + 30) * TAU, 0.13 + hash01(s + q + 40) * 0.06, 0)), 0.034, 0.042, 0.034, shade(RED[q % 3], s + q, 0.1), s + q, 1, 0, 5, 4);
      } else if (kind === 3) bush(t, v3(px, y, pz), 0.23, 0.44, s, { tones: BLUE_LEAF, fruit: BLUE, fruits: 5, leaves: 46, leaf: 0.13, size: 0.034 });
      else b.within(new THREE.Matrix4().makeTranslation(0, y - 0.01, 0), () => { for (let q = 0; q < 2; q++) tuft(b, t.m.parts, px + (q - 0.5) * 0.16, pz + (hash01(s + q) - 0.5) * 0.16, 0.34 + hash01(s + 3) * 0.12, s + q * 17, [0, 0xa87fd0, i % 2 ? 0xf6b23a : 0xdfe6c8, 0, i % 2 ? 0xfaf3e2 : 0xe0452e][kind]); });
    }
  });
}

// ── Garten ──────────────────────────────────────────

function ground(k: Kits, n: number) {
  const { t, b, x, far } = k, R = RADIUS[n], rim = (a: number) => R - 0.3 + 0.12 * Math.sin(a * 4 + 2) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 381) - 0.5) * 0.5, { mat, c } = stoneOf(k, n), z1 = HALL[n - 2].z + HALL[n - 2].o.d / 2 + 0.45;
  yard(t, R, rim, (px, pz, col) => { const worn = Math.min(1, Math.exp(-Math.pow(px / 1.2, 2)) * (pz > z1 ? 1 : 0) + Math.exp(-Math.pow((pz - MID.z) / 0.9, 2)) * (Math.abs(px) < R - 2.4 ? 1 : 0) + 1 - smoothstep(Math.hypot(px, pz - MID.z), 1.8, 3)); forestFloor(px, pz, col, 0.8 * (1 - worn)); }, 0.55);
  dressYard(t, R, rim, 60, 90, (px, pz) => Math.hypot(px, pz) > R * 0.72 && Math.abs(px) > 1.6 && pz > -3);
  if (n > 2) { const r = 2.15; roundPlaza(k, n, MID, n < 4 ? 0.55 : 1.2, r, 3010 + n); way(k, n, -0.95, 0.95, MID.z + r * 0.97, R - 0.9, 3020); way(k, n, -0.95, 0.95, z1, MID.z - r * 0.97, 3040); for (const s of [-1, 1]) way(k, n, s > 0 ? r * 0.97 : -R + 2.6, s > 0 ? R - 3.0 : -r * 0.97, MID.z - 0.7, MID.z + 0.7, 3060 + s); }
  else if (!far) for (let i = 0; i < 9; i++) b.within(frame(v3(0.2 * Math.sin(i * 2), 0, lerp(3.4, R - 1, i / 8)), i), () => flatStone(t, 0.33, 0.07, 0.25, shade(0xd6bf9c, i, 0.08), 3030 + i));
  // Einfassung: Zaun aus Stangen, ab Stufe 3 Mauer aus dem Stein der Zeit; vorn und hinter der Halle offen
  const a0 = 0.62, a1 = 2.45, rr = R - 0.32;
  for (const s of [-1, 1]) {
    if (n === 2) { const m = 9, P = (i: number, y: number) => pol(s * lerp(a0, a1, i / m), rr, y); for (let i = 0; i <= m; i++) { t.log(P(i, -0.05), P(i, 0.86), 0.055, 0.05, { mat: t.m.wood, tint: peeled(3080 + i), seed: 3080 + i, seg: 8, point: 0.12 }); if (i < m) for (const y of [0.36, 0.68]) t.log(P(i, y), P(i + 1, y), 0.036, 0.032, { mat: t.m.wood, tint: bark(3090 + i + y * 9), seed: 3090 + i, seg: 6, rings: 2 }); } continue; }
    const h = 0.55 + n * 0.05, A0 = s > 0 ? a0 : TAU - a1, A1 = s > 0 ? a1 : TAU - a0, m2 = n === 3 ? x.m.daub : mat;
    arcStones(b, m2, { r0: rr - 0.15, r1: rr + 0.15, y0: -0.05, y1: h, a0: A0, a1: A1 }, n === 3 ? 1.6 : 0.95, (i) => (n === 3 ? shade(0xf6e2bc, i, 0.04) : c(i)), 3100 + s, { outer: true, inner: true, bev: 0.02 });
    arcStones(b, mat, { r0: rr - 0.21, r1: rr + 0.21, y0: h, y1: h + 0.13, a0: A0, a1: A1 }, 1.1, (i) => (n === 3 ? shade(B.RED, i, 0.05) : c(i + 3)), 3130 + s, { outer: true, inner: true, bev: 0.03 });
    for (const e of [a0, (a0 + a1) / 2, a1]) b.within(frame(pol(s * e, rr, 0), s * e), () => { b.slab(mat, -0.27, 0.27, 0, h + 0.3, -0.27, 0.27, c(e * 9), { bev: 0.03 }); b.slab(mat, -0.33, 0.33, h + 0.3, h + 0.42, -0.33, 0.33, c(e * 9 + 1), { bev: 0.03, under: true }); if (n > 3) b.blob(mat, v3(0, h + 0.6, 0), 0.2, 0.2, 0.2, c(e), 1, 1, 0, far ? 6 : 14, far ? 4 : 9); });
  }
  // Büsche mit Beeren und Nüssen davor
  const spots = [0.82, 1.24, 1.66, 2.08, -0.8, -1.22, -1.95, -2.3];
  const stand = v3(0, 0, 0).applyMatrix4(BEES(n)); spots.forEach((a, i) => { if (pol(a, R - 1.18, 0).distanceTo(stand) < 2.4) return; const kind = [1, 3, 0, 2, 0, 2, 1, 3][i]; bush(t, pol(a, R - 1.18, 0), 0.72, 1.0 + hash01(i) * 0.25, 31000 + i * 700, { tones: kind === 1 ? BLUE_LEAF : kind === 3 ? HAZEL_LEAF : LEAF, fruit: [RED, BLUE, BLACK, NUT][kind], fruits: 11, size: kind === 3 ? 0.048 : 0.044, nuts: kind === 3, leaf: 0.22, leaves: 270 }); });
  BEDS(n).forEach((q, i) => bed(k, n, q, 3200 + i * 900));
}

/** Knackstein mit Nüssen, zwei Sitze; ab Stufe 4 ein Tisch aus Stein. */
function crackStone(k: Kits, n: number) {
  const { b, t, x, far } = k, { mat, c } = stoneOf(k, n), y = n < 4 ? 0.32 : 0.8;
  b.within(frame(CRACK(n), n < 4 ? 0.4 : 0), () => {
    if (n < 4) { flatStone(t, 0.5, y, 0.42, shade(0xdcc09a, 3), 47400); for (const s of [-1, 1]) seat(t, v3(s * 1.05, 0, 0.1), Math.PI / 2, 1.1, 0.18, 47600 + s); }
    else { b.slab(mat, -0.3, 0.3, 0, y - 0.12, -0.24, 0.24, c(1), { bev: 0.03 }); b.slab(mat, -0.7, 0.7, y - 0.12, y, -0.42, 0.42, c(2), { bev: 0.03, under: true }); b.slab(mat, 0.95, 1.35, 0, 0.42, -0.4, 0.4, c(4), { bev: 0.03 }); }
    b.blob(x.m.stone, v3(0.14, y + 0.07, -0.02), 0.12, 0.085, 0.09, shade(0xb9b0a4, 5), 47401, 0.95, 0.02, far ? 6 : 12, far ? 4 : 8);
    for (let i = 0; i < (far ? 3 : 14); i++) { const s = 47410 + i * 3, a = hash01(s) * TAU, r = 0.12 + hash01(s + 1) * 0.24; morsel(t, 'nut', v3(Math.sin(a) * r, y + 0.03, Math.cos(a) * r * 0.8), s); }
  });
}
/** Brunnen ab Stufe 4: Becken, Säule, Schale; mit jeder Stufe größer. Wasserspiegel und Halbmesser für `water`. */
const WELL = (n: number) => ({ r: 0.86 + (n - 4) * 0.1, rim: 0.55, level: 0.44, top: 1.35 + (n - 4) * 0.25, bowl: 0.42 + (n - 4) * 0.07 });
function fountain(k: Kits, n: number) {
  if (n < 4) return;
  const { b, far, a, S } = k, { mat, c } = stoneOf(k, n), q = WELL(n), seg = far ? 8 : 26, wet = new THREE.Color(0x86a6a6);
  b.within(frame(MID), () => {
    arcStones(b, mat, { r0: q.r, r1: q.r + 0.24, y0: 0, y1: q.rim, a0: 0, a1: TAU }, 0.55, (i) => c(i), 3700, { outer: true, inner: true, bev: 0.03 });
    b.lathe(mat, [[q.r + 0.02, 0.1], [0.001, 0.1]], seg, () => wet); b.lathe(mat, [[0.24, 0.1], [0.24, 0.5], [0.14, 0.62], [0.12, q.top - 0.34], [0.2, q.top - 0.24], [q.bowl, q.top - 0.06], [q.bowl + 0.05, q.top], [q.bowl, q.top + 0.02], [q.bowl - 0.04, q.top - 0.05], [0.001, q.top - 0.12]], seg, (_a, i) => (i > 7 ? wet : c(i)));
    b.lathe(mat, [[0.07, q.top - 0.12], [0.06, q.top + 0.18], [0.1, q.top + 0.24]], far ? 5 : 12, () => c(2));
    // obenauf eine Frucht aus Gold: Traube, Pinienzapfen, Apfel
    b.blob(far ? k.x.m.wood : n === 6 ? S.r.brass : a.m.gold, v3(0, q.top + 0.36, 0), 0.13 + (n - 4) * 0.02, 0.16, 0.13 + (n - 4) * 0.02, new THREE.Color(n === 6 ? REN_GOLD : A.GOLD), 1, 1, 0, far ? 6 : 14, far ? 4 : 10);
  });
}
const water = (n: number): StageSpec['effects'] => (n < 4 ? undefined : (g, _d, anims) => {
  const q = WELL(n), jet = waterMaterial(anims, 1.6), calm = poolMaterial(anims, 0x7fb3b8, 0.12);
  g.add(pool(q.r - 0.005, q.level, MID, calm, 0.3), pool(q.bowl - 0.02, q.top - 0.015, MID, calm, 0.04));
  for (let i = 0; i < n; i++) { const d = pol(((i + 0.5) / n) * TAU, 1, 0); g.add(stream(spout(MID.clone().addScaledVector(d, q.bowl - 0.02).setY(q.top + 0.012), d, 0.22, q.top - q.level + 0.03, 9), 0.07, jet, 0.045)); }
  for (let i = 0; i < 3; i++) { const d = pol((i / 3) * TAU, 1, 0); g.add(stream(range(0, 1, 7).map((t) => MID.clone().addScaledVector(d, 0.1 + t * 0.2).setY(q.top + 0.24 + 0.4 * t * (1 - t) - 0.25 * t * t)), 0.03, jet, 0.026, 6)); }
});

/** Fruchthalle: je Achse ein Stufenregal voller Körbe, oben hängen Kräuter (bewegt). */
function hall(k: Kits, n: number) {
  const { z, o } = HALL[n - 2], { b, x } = k, { mat, c } = stoneOf(k, n), y = FLOOR[n], bw = o.w / o.bays, zb = o.d / 2 - o.porch!, door = Math.floor(o.bays / 2);
  b.within(frame(v3(0, 0, z)), () => {
    house(k, n, o);
    for (let i = 0; i < o.bays; i++) {
      if (i === door) continue;
      const cx = -o.w / 2 + (i + 0.5) * bw, W = bw * 0.84, s = 3300 + i * 37;
      for (const [e, h] of [[0, 0.78], [1, 0.36]] as const) {
        const z0 = zb + 0.1 + e * 0.52; if (n < 4) { b.block(x.m.wood, cx, y + h - 0.03, z0 + 0.25, W, 0.06, 0.5, shade(0xdab583, s + e), 'x', 0.04); for (const q of [-1, 1]) b.block(x.m.wood, cx + q * (W / 2 - 0.08), y + (h - 0.06) / 2, z0 + 0.25, 0.09, h - 0.06, 0.42, shade(0xb88a5c, s + q), 'y', 0.05); } else b.slab(mat, cx - W / 2, cx + W / 2, y, y + h, z0, z0 + 0.5, c(s + e), { bev: 0.02 });
        for (const q of [-1, 1]) { const [tones, size] = SORTS[(i * 2 + e * 3 + (q > 0 ? 1 : 0) + n) % 7]; heap(k, v3(cx + q * W * 0.25, y + h, z0 + 0.25), Math.min(0.24, W * 0.21), 0.24, tones, size, s + e * 5 + q); }
      }
    }
  });
}
/** Kräuterbündel und Pilzschnüre in der Halle; Ursprung = Stange, hängen nach -Y. */
function herbs(k: Kits, n: number) {
  const { b, t, x, far } = k, { o } = HALL[n - 2], m = o.bays * 2;
  pole(t, v3(-o.w / 2 + 0.2, 0, 0), v3(o.w / 2 - 0.2, 0, 0), 0.03, 3400, { bend: 0 });
  for (let i = 0; i < m; i++) {
    const px = lerp(-o.w / 2 + 0.45, o.w / 2 - 0.45, i / (m - 1)), s = 3410 + i * 9, L = 0.42 + hash01(s) * 0.14, tone = [[0x8fae4e, 0xb58ad0], [0xa9b45a, 0xf0c848], [0x7c9c52, 0xf4ecdc]][i % 3];
    b.within(frame(v3(px, 0, 0)), () => {
      if (i % 4 === 3) { if (!far) { t.tube(t.m.rope, [v3(0, 0, 0), v3(0, -L, 0)], 0.007, v3(1, 0, 0), shade(ROPE, i), { sides: 3 }); for (let q = 0; q < 4; q++) b.within(frame(v3(0, -0.14 - q * 0.09, 0), q * 2, 1.3), () => mushroom(t, v3(0, -0.05, 0), 0.12, q % 2 ? 0 : 2, s + q)); } return; }
      b.lathe(x.m.plant, [[0.001, -L], [0.12, -L * 0.78], [0.03, -0.08], [0.02, 0]], far ? 5 : 8, (_a, q) => shade(q ? tone[0] : tone[1], s, 0.1));
      if (!far) for (let q = 0; q < 22; q++) { const a = hash01(s + q) * TAU, r = 0.05 + hash01(s + q + 50) * 0.08, yy = -L * (0.6 + hash01(s + q + 90) * 0.4); if (q < 8) b.blob(x.m.plant, pol(a, r, yy), 0.02, 0.026, 0.02, shade(tone[1], q, 0.14), q, 1, 0, 5, 3); else leaf(t, pol(a, r * 0.7, yy + 0.12), pol(a, 0.5, -1).normalize(), 0.13, 0.045, pol(a, 1, 0.3), shade(tone[0], q, 0.18)); }
    });
  }
}

/** Apfelbäume; am ersten Leiter, Ast mit Rolle und Körbe. */
function orchard(k: Kits, n: number) {
  const { t, b, x, far } = k, S = 46000, P = PULLEY(n);
  APPLES(n).forEach((p, i) => { const H = 5.5 + n * 0.25 - i * 0.25; if (far) b.blob(x.m.plant, p.clone().setY(H + 0.08), 0.34, 0.25, 0.34, new THREE.Color(LEAF[2]), i, 1, 0.1, 5, 4); leafTree(t, p, H, 1.6 - (i ? 0.12 : 0), S + i * 400, { leaves: i ? 900 : 1200, tones: LEAF, fruits: i ? 16 : 24, fruit: (q, j) => { if (far && j % 2) return; b.blob(x.m.plant, q.setY(q.y - 0.05), far ? 0.13 : 0.085, far ? 0.13 : 0.08, far ? 0.13 : 0.085, shade(APPLE[j % 4], S + j, 0.1), j, 1, 0.02, far ? 4 : 8, far ? 3 : 6); } }); if (!far) for (let j = 0; j < 5; j++) morsel(t, 'apple', pol(hash01(S + i * 9 + j) * TAU, 0.6 + hash01(S + j) * 0.8, 0.075).add(p), S + 60 + j); });
  const T = APPLES(n)[0], foot = T.clone().add(v3(0.35, -0.04, 1.75)), top = T.clone().add(v3(0.16, 3.2, 0.42)), side = v3(1, 0, -0.1);
  for (const s of [-1, 1]) t.log(foot.clone().addScaledVector(side, s * 0.26), top.clone().addScaledVector(side, s * 0.2), 0.042, 0.034, { mat: t.m.wood, tint: peeled(S + s), seed: S + s, seg: 8, rings: 4 });
  for (let i = 0; i < (far ? 4 : 9); i++) { const q = (i + 0.7) / (far ? 4.4 : 9.6), m = foot.clone().lerp(top, q), w = lerp(0.33, 0.26, q); t.log(m.clone().addScaledVector(side, -w), m.clone().addScaledVector(side, w), 0.026, 0.026, { mat: t.m.wood, tint: peeled(S + 20 + i), seed: S + 20 + i, seg: 6, rings: 2 }); }
  t.log(T.clone().add(v3(0, 2.3, 0)), P.clone().add(v3(-0.16, 0.2, 0.2)), 0.075, 0.045, { tint: bark(S + 7), seed: S + 7, seg: 8, rings: 5 });
  t.coil(P.clone().add(v3(0, 0.16, 0)), v3(-1, 0.2, 1.25).normalize(), 0.055, 3, 0.012, S + 8);
  for (const [i, d] of [v3(-1.55, 0, 0.75), v3(-1.9, 0, 1.35), v3(-2.0, 0, 0.6)].slice(0, n < 4 ? 1 : n < 5 ? 2 : 3).entries()) heap(k, d.add(T), 0.32, 0.4, APPLE, 0.085, S + 90 + i);
}
/** Korb am Seil: wird voll herabgelassen, unten geleert und leer hinaufgezogen. Die Äpfel sinken unten in den Korb und füllen ihn oben wieder. */
const HOIST = 13, UP = 0.75;
const lowered = (t: number) => { const q = ((t % HOIST) + HOIST) % HOIST; return q < 2.5 ? 0 : q < 6 ? smoothstep(q, 2.5, 6) : q < 8.5 ? 1 : 1 - smoothstep(q, 8.5, 12); };
const full = (t: number) => { const q = ((t % HOIST) + HOIST) % HOIST; return q < 2.2 ? smoothstep(q, 0.2, 2.2) : q < 6.4 ? 1 : 1 - smoothstep(q, 6.4, 8.2); };
const hoist = (n: number): StageSpec['moving'] => {
  const P = PULLEY(n), len = (t: number) => lerp(UP, P.y - 0.62, lowered(t));
  return [
    { name: 'seil', at: P, build: ({ t, far }) => t.tube(t.m.rope, [v3(0, 0.1, 0), v3(0, -1, 0)], 0.014, v3(0, 0, 1), shade(ROPE, 1), { sides: far ? 3 : 5 }), move: (o, t) => o.scale.set(1, len(t), 1) },
    { name: 'korb', at: P, build: (k) => { for (const s of [-1, 1]) k.t.tube(k.t.m.rope, [v3(0, 0, 0), v3(s * 0.26, -0.3, 0)], 0.011, v3(0, 0, 1), shade(ROPE, s), { sides: k.far ? 3 : 4 }); k.b.lathe(k.x.m.straw, [[0.001, -0.59], [0.2, -0.59], [0.27, -0.44], [0.29, -0.28], [0.26, -0.28], [0.19, -0.55], [0.001, -0.55]], k.far ? 7 : 16, (q, i) => shade(STRAW[(i + Math.round(q * 3)) % 3], i, 0.12), 2.4); }, move: (o, t) => { o.position.y = -len(t); o.rotation.y = 0.5 * Math.sin(t * 0.5); } },
    { name: 'aepfel', at: P, build: ({ b, x, far }) => { for (let i = 0; i < (far ? 4 : 11); i++) b.blob(x.m.plant, pol(i * 2.4, Math.sqrt(i / 11) * 0.17, -0.3 + (i < 4 ? 0.05 : 0)), 0.075, 0.07, 0.075, shade(APPLE[i % 4], i, 0.1), i, 1, 0.02, far ? 4 : 8, far ? 3 : 6); }, move: (o, t) => { const f = full(t); o.position.y = -len(t) - 0.2 * (1 - f); o.scale.setScalar(lerp(0.3, 1, f)); o.rotation.y = 0.5 * Math.sin(t * 0.5); } },
  ];
};

/** Bienenstand: Körbe aus Stroh, einer mehr je Stufe; Bank und Rückwand aus dem Stoff der Zeit. */
const SKEPS = (n: number): V[] => { const per = Math.ceil((n + 1) / 2); return range(0, n, n).map((i) => { const row = i < per ? 0 : 1, m = row ? n + 1 - per : per; return v3(((row ? i - per : i) - (m - 1) / 2) * 0.82, row ? 1.36 : 0.5, row ? -0.32 : 0.16); }); };
function apiary(k: Kits, n: number) {
  const { b, t, x, far } = k, { mat, c } = stoneOf(k, n), per = Math.ceil((n + 1) / 2), W = per * 0.82 + 0.24, wood = shade(0xdab583, 4);
  b.within(BEES(n), () => {
    if (n < 4) { for (const [y, z] of [[0.5, 0.16], [1.36, -0.32]]) { b.block(x.m.wood, 0, y - 0.04, z, W, 0.08, 0.62, wood, 'x', 0.03); for (const s of [-1, 1]) for (const e of [-0.2, 0.2]) t.log(v3(s * (W / 2 - 0.12), -0.04, z + e), v3(s * (W / 2 - 0.12), y - 0.06, z + e), 0.055, 0.05, { mat: t.m.wood, tint: peeled(3500 + s + e), seed: 3500 + s, seg: 8 }); } }
    else { b.slab(mat, -W / 2, W / 2, 0, 0.5, -0.02, 0.5, c(1), { bev: 0.03 }); b.slab(mat, -W / 2, W / 2, 0, 1.36, -0.62, -0.02, c(2), { bev: 0.03 }); }
    // Dach auf vier Pfosten schützt vor Regen
    const H = 2.2; for (const s of [-1, 1]) for (const e of [-1, 1]) if (n < 4) t.log(v3(s * W / 2, -0.04, e * 0.62), v3(s * W / 2, H, e * 0.62), 0.07, 0.06, { mat: t.m.wood, tint: n === 3 ? new THREE.Color(B.RED) : peeled(3520 + s + e), seed: 3520 + s, seg: 9 }); else b.within(frame(v3(s * (W / 2 + 0.05), 0, e * 0.66)), () => b.lathe(mat, [[0.15, 0], [0.15, 0.14], [0.1, 0.18], [0.085, H - 0.18], [0.15, H - 0.02]], far ? 5 : 12, () => c(s + e), 1));
    const X = W / 2 + 0.34, Z = 0.95, R = 0.62, col = [0, 0, 0xe2bd72, 0xc96a44, 0xc4603c, 0x4d5f7c, 0xc4603c][n], mats = n === 2 ? x.m.straw : k.M.m.tile;
    for (const s of [-1, 1]) { const rows = far ? 1 : 5, cols = far ? 1 : Math.round(X * 2 / 0.3); for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const q0 = i / rows, q1 = (i + 1) / rows, lift = far ? 0 : 0.03, x0 = lerp(-X, X, j / cols), x1 = lerp(-X, X, (j + 1) / cols), P = (px: number, q: number, l: number) => v3(px, H + R * q + l + 0.02, s * Z * (1 - q)), cc = shade(col, 3540 + i * 9 + j + s, 0.14), quad = s > 0 ? [P(x0, q0, lift), P(x1, q0, lift), P(x1, q1, 0), P(x0, q1, 0)] : [P(x1, q0, lift), P(x0, q0, lift), P(x0, q1, 0), P(x1, q1, 0)]; b.quad(mats, ...(quad as [V, V, V, V]), cc, 1.2); if (!far) { const e0 = P(x0, q0, lift), e1 = P(x1, q0, lift), low = v3(0, -0.07, 0), d0 = e0.clone().add(low), d1 = e1.clone().add(low); b.quad(mats, ...((s > 0 ? [d0, d1, e1, e0] : [d1, d0, e0, e1]) as [V, V, V, V]), cc.clone().multiplyScalar(0.8), 1.2); } } for (const e of [-1, 1]) b.beam(x.m.wood, v3(e * X, H, s * Z), v3(e * X, H + R + 0.02, 0), 0.07, 0.13, wood, { bevel: 0 }); const u = s > 0 ? [v3(X, H, Z), v3(-X, H, Z), v3(-X, H + R, 0), v3(X, H + R, 0)] : [v3(-X, H, -Z), v3(X, H, -Z), v3(X, H + R, 0), v3(-X, H + R, 0)]; b.quad(x.m.wood, ...(u as [V, V, V, V]), shade(0xb88a5c, 2), 1); b.block(x.m.wood, 0, H - 0.03, s * 0.66, X * 2 - 0.2, 0.1, 0.1, wood, 'x', 0.04); for (const e of [-1, 1]) b.tri(x.m.wood, ...((e > 0 ? [v3(X - 0.1, H, 0.9), v3(X - 0.1, H, -0.9), v3(X - 0.1, H + R - 0.06, 0)] : [v3(-X + 0.1, H, -0.9), v3(-X + 0.1, H, 0.9), v3(-X + 0.1, H + R - 0.06, 0)]) as [V, V, V]), shade(0xcfa06c, 5), 1); }
    b.block(mats, 0, H + R + 0.04, 0, X * 2 + 0.06, 0.12, 0.2, shade(col, 9).multiplyScalar(0.9), 'x', 0.2);
    for (const [i, p] of SKEPS(n).entries()) b.within(frame(p), () => {
      const rows = far ? 3 : 8; b.lathe(x.m.straw, [...range(0, 1, far ? rows : rows * 2).map((q, j): [number, number] => [0.31 * Math.cos(Math.pow(q, 1.35) * 1.5) + (far || j % 2 ? 0 : 0.016), 0.52 * Math.sin(q * 1.5)]), [0.001, 0.53]], far ? 6 : 14, (q, j) => shade(STRAW[(Math.floor(j / 2) + i) % 3], i * 9 + j + Math.round(q), 0.1).multiplyScalar(j % 2 ? 0.82 : 1.06), 2.2);
      if (!far) { b.within(frame(v3(0, 0.1, 0.302), 0, -0.14), () => b.lathe(x.m.wood, [[0.001, 0], [0.07, 0]], 9, () => new THREE.Color(0x4a2c16))); b.blob(x.m.plant, v3(0.02, 0.03, 0.31), 0.02, 0.05, 0.02, shade(HONEY[0], i), 1, 1, 0, 6, 5); }
    });
    // Honigtöpfe neben dem Stand
    for (let i = 0; i < n - 1; i++) b.within(frame(v3(W / 2 + 0.62 + (i % 2) * 0.36, 0, 0.3 - Math.floor(i / 2) * 0.42)), () => b.lathe(k.a.m.clay, [[0.001, 0], [0.11, 0], [0.17, 0.14], [0.15, 0.28], [0.09, 0.34], [0.12, 0.38], [0.09, 0.37], [0.001, 0.36]], far ? 6 : 14, (_q, j) => (j > 5 ? new THREE.Color(HONEY[0]) : shade(0xc4703f, i, 0.08))));
  });
}

/** Trockenmatten auf Beinen: Pilze, Apfelscheiben, Beeren; eine mehr je zwei Stufen. */
function trays(k: Kits, n: number) {
  const { b, t, x, far } = k, R = RADIUS[n], at: Array<[number, number, number]> = [[-R + 2.4, -0.55, 1.4], [-R + 3.4, 6.0 - (R - 8.4), 0.65], [-R + 4.6, 7.1 - (R - 8.4) * 0.6, 0.55]];
  at.slice(0, n < 3 ? 2 : n < 5 ? 2 : 3).forEach(([px, pz, ry], i) => b.within(frame(v3(px, 0, pz), ry), () => {
    const W = 0.95, D = 0.5, Y = 0.68; for (const sx of [-1, 1]) for (const sz of [-1, 1]) t.log(v3(sx * (W - 0.08), -0.04, sz * (D - 0.06)), v3(sx * (W - 0.08), Y, sz * (D - 0.06)), 0.042, 0.036, { mat: t.m.wood, tint: peeled(3600 + i + sx), seed: 3600 + i, seg: 7 });
    for (const sz of [-1, 1]) t.log(v3(-W - 0.1, Y, sz * (D - 0.06)), v3(W + 0.1, Y, sz * (D - 0.06)), 0.036, 0.034, { mat: t.m.wood, tint: peeled(3610 + i + sz), seed: 3610 + i, seg: 7, rings: 3 });
    for (const flip of [false, true]) b.grid(x.m.straw, range(-W, W, far ? 1 : 12), range(-D, D, far ? 1 : 6), (q, w) => { const o = (Math.round((q + W) * 6.3) + Math.round((w + D) * 6)) % 2; return { p: v3(q, Y + 0.045 + (far ? 0 : o * 0.012), w), uv: [q * 2, w * 2], c: shade(STRAW[Math.abs(Math.round(w * 6)) % 3], Math.round(w * 6), 0.08), s: 0.86 + o * 0.16 }; }, { flip: !flip });
    for (let j = 0; j < (far ? 6 : 24); j++) { const s = 3620 + i * 300 + j * 4, p = v3(lerp(-W + 0.1, W - 0.1, ((j * 7) % 24) / 23), Y + 0.06, lerp(-D + 0.09, D - 0.09, hash01(s))); if (i % 3 === 1) b.within(frame(p, hash01(s) * 6, 1.4), () => mushroom(t, v3(0, 0, 0), far ? 0.2 : 0.13, j % 3 ? 0 : 2, s)); else b.within(frame(p, 0, (hash01(s + 1) - 0.5) * 0.3), () => b.lathe(x.m.plant, [[0.08, 0], [0.082, 0.014], [0.068, 0.016], [0.001, 0.016]], far ? 5 : 9, (_a, q) => new THREE.Color(q < 2 ? 0xc8432e : i ? 0xe9b04a : 0xf7e8b8))); }
  }));
}

/** Laubengang links ab Stufe 3: Säulen, Balken, Weinlaub mit Trauben; darunter stehen die großen Körbe. Auf Stufe 2 stehen sie im Freien. */
function arbor(k: Kits, n: number) {
  const { b, t, a, x, far } = k, { mat, c } = stoneOf(k, n), R = RADIUS[n], cx = -R + 2.35, z0 = 1.25, z1 = z0 + [1.6, 2.7, 3.2, 3.5, 3.8][n - 2], H = 2.5, m = n < 4 ? 2 : 3;
  if (n > 2) {
    for (let i = 0; i <= m; i++) for (const s of [-1, 1]) {
      const p = v3(cx + s * 0.78, 0, lerp(z0, z1, i / m));
      if (n === 3) B.column(b, a.bronze, p.x, p.z, 0.02, H, 0.6, 3800 + i * 3 + s); else if (n === 4) A.column(b, a.m, p.x, p.z, 0.02, H, 0.15, 3800 + i * 3 + s, 10); else { b.slab(mat, p.x - 0.18, p.x + 0.18, 0, 0.5, p.z - 0.18, p.z + 0.18, c(i), { bev: 0.03 }); b.slab(mat, p.x - 0.13, p.x + 0.13, 0.5, H - 0.12, p.z - 0.13, p.z + 0.13, c(i + 4), { bev: 0.03 }); b.slab(mat, p.x - 0.19, p.x + 0.19, H - 0.12, H + 0.02, p.z - 0.19, p.z + 0.19, c(i + 8), { bev: 0.03, under: true }); }
    }
    for (const s of [-1, 1]) b.block(x.m.wood, cx + s * 0.78, H + 0.1, (z0 + z1) / 2, 0.14, 0.18, z1 - z0 + 0.6, shade(0xc89560, s), 'z', 0.05);
    const q = far ? 3 : 7; for (let i = 0; i < q; i++) b.block(x.m.wood, cx, H + 0.24, lerp(z0 - 0.15, z1 + 0.15, i / (q - 1)), 2.1, 0.11, 0.1, shade(0xdab583, i), 'x', 0.05);
    const lobes: Lobe[] = range(0, 1, 4).flatMap((q) => [-0.5, 0.5].map((e, j) => ({ p: v3(cx + e + 0.2 * Math.sin(q * 9), H + 0.42, lerp(z0, z1, q)), r: 0.46 + 0.08 * hash01(j + q * 9) })));
    foliage(t, lobes, Math.round((z1 - z0) * 170), 0.24, HAZEL_LEAF, 3850);
    // Trauben hängen zwischen den Balken
    for (let i = 0; i < (far ? 6 : 12); i++) { const s = 3870 + i * 5, p = v3(cx + (hash01(s) - 0.5) * 1.4, H + 0.12, lerp(z0 + 0.1, z1 - 0.1, (i + 0.5) / (far ? 6 : 12))); if (far) { b.blob(x.m.plant, p.setY(H - 0.06), 0.1, 0.2, 0.1, new THREE.Color(GRAPE[1]), 1, 1, 0, 5, 3); continue; } for (let j = 0; j < 14; j++) { const q = j / 13; b.blob(x.m.plant, p.clone().add(pol(j * 2.4, 0.085 * (1 - q * 0.8), -q * 0.3)), 0.042, 0.042, 0.042, shade(GRAPE[j % 3], s + j, 0.12), j, 1, 0, 5, 4); } }
  }
  const big = n < 3 ? 4 : m * 2; for (let i = 0; i < big; i++) { const [tones, size] = SORTS[(i + n) % 6], s = i % 2 ? 1 : -1; heap(k, v3(cx + s * (n < 3 ? 0.45 : 0.36) + 0.05, 0, n < 3 ? z0 + 0.4 + Math.floor(i / 2) * 1.0 : lerp(z0, z1, (Math.floor(i / 2) + 0.5) / m) + s * 0.12), 0.34, 0.42, tones, size * 1.1, 3900 + i * 7); }
}

function entrance(k: Kits, n: number) {
  for (const [i, p] of LAMPS(n).entries()) light(k, n, p, 3950 + i * 5);
  const h = [0, 0, 2.2, 2.3, 2.5, 2.7, 2.8][n];
  for (const [i, p] of PIERS(n).entries()) {
    pier(k, n, p, h, 0.5 + n * 0.04, 3960 + i * 9, true);
    // Früchtekorb als Wahrzeichen auf jedem Pfeiler
    k.b.within(frame(p.clone().setY(h - 0.02)), () => heap(k, v3(0, 0, 0), 0.3 + n * 0.03, 0.28, i ? RED : BLUE, 0.075 + n * 0.004, 3970 + i));
  }
}

const build = (n: number) => (k: Kits) => {
  ground(k, n); hall(k, n); crackStone(k, n); fountain(k, n); orchard(k, n); apiary(k, n); trays(k, n); arbor(k, n); entrance(k, n);
  const T = TOWER[n - 2]; if (T) k.b.within(frame(T.at), () => tower(k, n, { r: T.r, H: T.H, seed: 3980 }));
  if (n < 4) { stump(k.t, v3(2.9, 0, 6.6), 0.34, 0.42, 48400); mushrooms(k.t, v3(3.5, 0, 6.3), 0.3, 6, 1, 48430, 0.2); }
  if (n < 5) for (let q = 0; q < 6; q++) fern(k.t, pol(Math.PI + (q - 2.5) * 0.22, RADIUS[n] - 0.9, 0), 0.6, 48450 + q * 9);
};

const flags = (n: number, colors: [number, number]) => [-1, 1].map((s, i) => ({ at: v3(s * (HALL[n - 2].o.w / 2 + 0.55), 0, HALL[n - 2].z + HALL[n - 2].o.d / 2 + 0.25), top: 3.6 + n * 0.35, len: 1.3, h: 0.6, dir: s as 1 | -1, color: colors[i] }));
const spots = (n: number) => { const R = RADIUS[n] - 0.4, [cx, , cz] = CRACK(n).toArray(), T = APPLES(n)[0]; return [
  { at: (n < 4 ? [cx - 0.1, cz + 0.95] : [0.85, cz]) as [number, number], face: n < 4 ? Math.PI : Math.PI / 2, job: 'knackt Nüsse', path: (n < 4 ? [[0, R], [0, 2.9], [cx - 0.1, cz + 0.95]] : [[0, R], [0, 3.6], [1.72, 1.9], [1.72, 0.6], [0.8, -1.0], [0.85, cz]]) as Array<[number, number]> },
  { at: [T.x - 1.0, T.z + 2.15] as [number, number], face: Math.PI - 0.1, job: 'nimmt Äpfel aus dem Korb', path: [[0, R], [0, 3.6], [1.72, 1.9], [2.6, 1.15], [T.x - 1.3, 0.9], [T.x - 1.0, T.z + 2.15]] as Array<[number, number]> },
]; };
const stage = (n: number, colors: [number, number]): StageSpec => {
  const { z, o } = HALL[n - 2], y = [0, 0, o.H - 0.12, o.H - 1.05, o.H - 0.12, o.H - 0.28, o.H - 0.28][n], home = v3(0, 0.6, 0.55).applyMatrix4(BEES(n)), wet = water(n);
  return {
    key: `sammelplatz-${n}`, distance: 68 + n * 4, build: build(n), work: spots(n), flags: flags(n, colors), fires: LAMPS(n).map((p) => lightFire(n, p)),
    moving: [...hoist(n)!, { name: 'kraeuter', at: v3(0, y, z + o.d / 2 - 0.75), build: (k) => herbs(k, n), move: (q, t) => { q.rotation.x = 0.05 * Math.sin(t * 1.2) + 0.02 * Math.sin(t * 2.9); } }],
    effects: (g, daylight, anims, kit) => { bees(g, kit, daylight, anims, home, 6 + n * 2, 1 + n * 0.12); wet?.(g, daylight, anims, kit); },
  };
};
export const SAMMELPLATZ_STUFEN: Stages = { 2: stage(2, [0xc22f3c, 0x6f8f4a]), 3: stage(3, [B.RED, B.BLUE]), 4: stage(4, [A.RED, 0x4f7f46]), 5: stage(5, [0x3f7a45, 0xb5392f]), 6: stage(6, [0xc22f3c, REN_BLUE]) };
