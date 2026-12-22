// Lagerhaus (Epoche 2, s_warehouse): großer Pfahlspeicher mit offenem Giebel, damit man auf einen Blick sieht, wie voll er ist.
// Der Boden liegt auf Pfosten mit flachen Mäusesteinen, darüber drei Buchten (Holz, Krüge und Getreide, Stein und Ziegel) und unter dem
// steilen Strohdach der Speicherboden mit Garben. Vorn Rampe, Kerbholz und ein Kran-Balken mit schwebendem Korb. Zeichen: ein bemalter Krug.
// Füllstand: Die Ware liegt in den Buchten und wird von unten nach oben mehr. Alles in Metern (Fußabdruck 5 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { FillStage } from '../../data/map';
import type { Anim } from '../models';
import {
  daubSpiral, daubStripe, flatWall, jung, lashing, log, POLE, pot, ridgeRoll, SPLIT, thatch, tube, type Ctx, type Ware,
} from './jungstein';
import { hash01, type BauKit } from './kit';
import { EARTH, PAINT_WHITE } from './krieger';
import { buildStore, sheaf, stocked, storeModel, type StoreSpec } from './lager';
import { frame, range, shade, TAU, v3, type V } from './teile';
import { bark, basket, basketFill, flatStone, OCHRE, paint, peeled, type UrzeitBuilder } from './urzeit';

const { lerp, clamp } = THREE.MathUtils;

const R = 4.95;
/** Speicher: halbe Breite, vorn/hinten, Boden, Speicherboden, Traufe und First. */
const H = { x: 3.0, z0: -3.35, z1: 0.75, floor: 0.72, loft: 2.72, eave: 2.35, ridge: 5.75, over: 3.62 };
const BAYS = [-H.x + 0.12, -1.0, 1.0, H.x - 0.12];
const PADS = [-H.x + 0.08, -1.0, 1.0, H.x - 0.08];
const TORCHES = [v3(-1.55, 0, 3.3), v3(1.55, 0, 3.3)];
const HOOK = v3(2.02, 0, 1.95);

const ridgeY = (q: number) => H.ridge + 0.35 * q * q;
const roof = (e: number) => (s: number, k: number): V => {
  const L = H.z1 + 0.55 - (H.z0 - 0.4), q = e > 0 ? 1 - s / L : s / L, sag = 0.2 * Math.sin(clamp(k, 0, 1) * Math.PI);
  return v3(e * (lerp(H.over, 0.02, k) - sag * 0.65), lerp(H.eave - 0.35, ridgeY(q), k) - sag * 0.65, H.z0 - 0.4 + q * (L + 0.75 * clamp(k, 0, 1)));
};

/** Wand aus senkrechten, gespaltenen Bohlen von `a` nach `b` (von außen gesehen nach rechts); `top(k)` = Oberkante. */
function planks(t: UrzeitBuilder, a: V, b: V, top: (k: number) => number, w: number, seed: number) {
  const L = a.distanceTo(b), n = Math.round(L / (t.hi ? w : w * 2.6)), ry = Math.atan2(-(b.z - a.z), b.x - a.x);
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n, p = a.clone().lerp(b, k), h = top(k) - a.y - hash01(seed + i) * 0.04;
    t.b.within(frame(p, ry), () => t.b.block(t.m.wood, 0, h / 2, (hash01(seed + i * 3) - 0.5) * 0.03, (L / n) * 0.985, h, 0.085, shade(SPLIT, seed + i, 0.15), 'y', 0.16));
  }
}

function buildFrame(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, white = new THREE.Color(PAINT_WHITE), ochre = new THREE.Color(OCHRE);
  // Pfahlreihen mit Mäusesteinen, darauf die Bodenbalken
  for (const [i, px] of PADS.entries()) for (const [j, z] of (hi ? [H.z1 - 0.1, -1.3, H.z0 + 0.1] : [H.z1 - 0.1, H.z0 + 0.1]).entries()) {
    const seed = 3000 + i * 7 + j * 31;
    t.log(v3(px, -0.04, z), v3(px, 0.44, z), 0.17, 0.15, { tint: bark(seed), seed, seg: 13, rings: 3, ground: true });
    b.within(frame(v3(px, 0.43, z), i), () => flatStone(t, 0.31, 0.1, 0.28, shade(0xdccab0, seed), seed));
  }
  for (const z of [H.z1 - 0.1, -1.3, H.z0 + 0.1]) log(x, v3(-H.x - 0.2, 0.6, z), v3(H.x + 0.2, 0.6, z), 0.085, 0.08, POLE, 3060 + z, 0.004, 'both');
  const n = hi ? 24 : 6;
  for (let i = 0; i < n; i++) b.block(m.wood, lerp(-H.x, H.x, (i + 0.5) / n), H.floor - 0.03, (H.z0 + H.z1) / 2 + 0.05 + (hash01(i) - 0.5) * 0.1, ((H.x * 2) / n) * 0.97, 0.075, H.z1 - H.z0 + 0.15, shade(SPLIT, i + 3070, 0.13), 'z', 0.12);
  // Pfosten vorn: bemalt; sie tragen den Querbalken und den Speicherboden
  for (const [i, px] of PADS.entries()) {
    t.log(v3(px, H.floor, H.z1 - 0.08), v3(px, H.loft - 0.05, H.z1 - 0.08), 0.135, 0.12, { mat: m.wood, tint: peeled(3100 + i), seed: 3100 + i, seg: 15, rings: 5, stops: hi ? [0.7, 0.71, 0.84, 0.85, 1.16, 1.17, 1.3, 1.31] : [], paint: (y) => ((y > 0.705 && y < 0.845) || (y > 1.165 && y < 1.305) ? ochre : y > 0.845 && y < 1.165 ? white : null) });
    log(x, v3(px, H.floor, H.z0 + 0.12), v3(px, H.loft, H.z0 + 0.12), 0.11, 0.1, POLE, 3110 + i, 0.005, 'none');
    log(x, v3(px, H.loft - 0.08, H.z0), v3(px, H.loft - 0.08, H.z1 + 0.22), 0.09, 0.085, POLE, 3120 + i, 0.004, 'both');
  }
  t.log(v3(-H.x - 0.42, H.loft - 0.2, H.z1 - 0.02), v3(H.x + 0.42, H.loft - 0.2, H.z1 - 0.02), 0.14, 0.13, { mat: m.wood, tint: peeled(3130), seed: 3130, seg: 14, rings: 8, knots: 3 });
  for (const px of PADS) t.square(v3(px, H.loft - 0.2, H.z1 - 0.06), v3(0, 1, 0), 0.12, v3(1, 0, 0), 0.135, v3(0, 0, 1), 3140 + px, 4, 0.022);
  for (let i = 0; i < (hi ? 13 : 4); i++) { const c = hi ? 13 : 4; b.block(m.wood, 0, H.loft + 0.01, lerp(H.z0 + 0.1, H.z1 - 0.1, (i + 0.5) / c), H.x * 2 - 0.1, 0.06, ((H.z1 - H.z0 - 0.2) / c) * 0.95, shade(SPLIT, i + 3160, 0.14), 'x', 0.12); }
  // Trennwände der Buchten, Seiten und Rückwand aus gespaltenen Bohlen
  for (const px of [-1, 1]) planks(t, v3(px, H.floor, H.z0 + 0.15), v3(px, H.floor, H.z1 - 0.35), () => H.floor + 1.15, 0.34, 3180 + px * 9);
  planks(t, v3(-H.x, 0.5, H.z0), v3(-H.x, 0.5, H.z1 - 0.12), () => H.loft + 0.1, 0.3, 3200);
  planks(t, v3(H.x, 0.5, H.z1 - 0.12), v3(H.x, 0.5, H.z0), () => H.loft + 0.1, 0.3, 3230);
  const slope = (k: number) => lerp(H.ridge - 0.25, 2.75, Math.pow(Math.abs(k * 2 - 1), 0.95));
  planks(t, v3(H.x, 0.5, H.z0), v3(-H.x, 0.5, H.z0), slope, 0.29, 3260);
  // geschlossene Fläche hinter den Bohlen, damit unter dem First kein Licht durchscheint
  for (const flip of [false, true]) b.grid(m.wood, [-1, 0, 1], [0, 1], (u, k) => ({ p: v3(u * (H.x + 0.1), k ? lerp(2.75, H.ridge + 0.05, 1 - Math.abs(u)) : 2.6, H.z0 + 0.05), uv: [u * 3, k * 2], c: new THREE.Color(0xc79c68) }), { flip });
  // Riegel außen, hinten Malerei
  for (const e of [-1, 1]) for (const y of [1.0, 2.05]) log(x, v3(e * (H.x + 0.09), y, H.z0 - 0.1), v3(e * (H.x + 0.09), y, H.z1), 0.05, 0.045, POLE, 3290 + y + e, 0.005, 'both');
  for (const y of [1.0, 2.55]) log(x, v3(-H.x - 0.1, y, H.z0 - 0.09), v3(H.x + 0.1, y, H.z0 - 0.09), 0.05, 0.045, POLE, 3300 + y, 0.005, 'both');
  const back = flatWall(v3(H.x, 0, H.z0 - 0.015), v3(-H.x, 0, H.z0 - 0.015));
  for (const s of [1.25, 3, 4.75]) daubSpiral(x, back, s, 1.78, 0.42, s === 3 ? EARTH : OCHRE, { turns: 2.6, dir: s === 3 ? -1 : 1 });
  daubStripe(x, back, 0.3, 5.7, 2.8, 0.07, OCHRE, undefined, 0.09, 0.4);
}

function buildRoof(t: UrzeitBuilder, x: Ctx) {
  const { m, hi } = t, S = H.z1 + 0.95 - H.z0;
  for (const e of [-1, 1]) {
    thatch(x, roof(e), { S, closed: false, courses: 8, run: 5.0, thick: 0.2, seed: 41 + e * 25, density: 0.33, cell: 0.26 });
    for (let i = 0; i < (hi ? 6 : 0); i++) { const s = ((i + 0.5) / 6) * S, g = roof(e); log(x, g(s, 0.98).add(v3(0, -0.1, 0)), g(s, 0.0).add(v3(0, -0.1, 0)), 0.05, 0.055, POLE, 3320 + i + e * 9, 0.006); }
    // Giebelhölzer, oben gekreuzt und als Vogelköpfe rot bemalt
    const f = roof(e), at = (k: number, z: number) => { const p = f(e > 0 ? 0 : S, k); return p.add(v3(0, 0.03, z)); };
    log(x, at(-0.03, 0.1), at(1, 0.1 + (e > 0 ? 0.1 : 0)), 0.115, 0.1, POLE, 3340 + e, 0.005, 'none');
    const tip = at(1, 0.1 + (e > 0 ? 0.1 : 0)), d = tip.clone().sub(at(0.8, 0.1)).normalize();
    tube(x, m.wood, range(0, 1, hi ? 7 : 2).map((k) => tip.clone().addScaledVector(d, k * 0.95).add(v3(-e * 0.2 * k * k, 0.05 * k, 0))), (k) => 0.1 * (1 - (k / (hi ? 7 : 2)) * 0.7), hi ? 9 : 5, new THREE.Color(OCHRE), { seed: 3350 });
    log(x, f(e > 0 ? S : 0, -0.02).add(v3(0, 0, -0.06)), f(e > 0 ? S : 0, 1).add(v3(0, 0, -0.06)), 0.09, 0.08, POLE, 3360 + e, 0.005, 'none');
  }
  lashing(x, v3(0, ridgeY(1) + 0.02, H.z1 + 1.36), v3(1, 0, 0), 0.17, 3370, 7);
  ridgeRoll(x, (k) => v3(0, ridgeY(k) + 0.2, lerp(H.z0 - 0.35, H.z1 + 1.2, k)), v3(1, 0, 0), 0.2, 5, 3380);
  // Kranbalken unter dem First
  t.log(v3(1.45, 3.5, H.z0 + 1.2), v3(HOOK.x, 3.62, HOOK.z + 0.18), 0.1, 0.085, { mat: m.wood, tint: peeled(3390), seed: 3390, seg: 12, rings: 7, knots: 2 });
  t.log(v3(1.62, H.loft + 0.05, H.z1 - 0.2), v3(1.72, 3.5, H.z1 - 0.15), 0.08, 0.075, { mat: m.wood, tint: peeled(3391), seed: 3391, seg: 10, rings: 3 });
  t.coil(v3(1.72, 3.55, H.z1 - 0.12), v3(0.25, 0, 1), 0.1, 6, 0.018, 3392);
  t.coil(v3(HOOK.x, 3.6, HOOK.z), v3(0.25, 0, 1), 0.092, 5, 0.02, 3393);
}

function buildFront(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  // Breite Rampe mit Trittleisten
  const p0 = v3(0, 0.06, 2.75), p1 = v3(0, H.floor + 0.0, H.z1 + 0.05), tilt = Math.atan2(p1.y - p0.y, p0.z - p1.z), len = p0.distanceTo(p1);
  b.within(frame(p0.clone().lerp(p1, 0.5), 0, tilt), () => {
    const n = hi ? 6 : 2;
    for (let i = 0; i < n; i++) b.block(m.wood, lerp(-0.78, 0.78, (i + 0.5) / n), 0, (hash01(i) - 0.5) * 0.1, (1.56 / n) * 0.96, 0.09, len, shade(SPLIT, i + 3400, 0.12), 'z', 0.14);
    for (let i = 0; i < (hi ? 6 : 3); i++) log(x, v3(-0.8, 0.07, lerp(-len * 0.42, len * 0.42, i / (hi ? 5 : 2))), v3(0.8, 0.07, lerp(-len * 0.42, len * 0.42, i / (hi ? 5 : 2))), 0.032, 0.03, POLE, 3410 + i, 0.006, 'both');
  });
  for (const s of [-1, 1]) log(x, v3(s * 0.62, -0.04, 1.5), v3(s * 0.62, 0.4, 1.5), 0.11, 0.1, POLE, 3420 + s, 0.01);
  // Zähltafel mit Kerben und Zeichen für die drei Buchten
  b.within(frame(v3(-2.85, 0, 2.5), 0.3), () => {
    for (const s of [-1, 1]) log(x, v3(s * 0.62, -0.05, 0), v3(s * 0.62, 1.75, 0), 0.065, 0.055, POLE, 3430 + s, 0.01);
    for (let i = 0; i < 3; i++) b.block(m.wood, 0, 0.82 + i * 0.33, 0.06, 1.42, 0.31, 0.06, shade(0xf0d3a4, i + 3440, 0.08), 'x', 0.12);
    for (const [i, k] of (['logs', 'jar', 'stones'] as const).entries()) {
      paint(t, k, 0.26, (px, y) => v3(-0.5 + px, 0.82 + (2 - i) * 0.33 + y, 0.097), () => v3(0, 0, 1), i === 1 ? OCHRE : EARTH);
      if (hi) for (let q = 0; q < 9 - i * 2; q++) b.block(m.wood, -0.22 + q * 0.095 + Math.floor(q / 5) * 0.05, 0.82 + (2 - i) * 0.33, 0.096, 0.02, 0.17, 0.012, new THREE.Color(0x6a3a22), 'y', 0);
    }
    for (const s of [-1, 1]) lashing(x, v3(s * 0.62, 1.48, 0.03), v3(1, 0, 0), 0.085, 3450 + s, 4);
  });
  // Podest mit Leiter zum Speicherboden
  for (const s of [-1, 1]) log(x, v3(-2.05 + s * 0.2, H.floor, 1.35), v3(-2.05 + s * 0.17, 3.15, 0.72), 0.045, 0.038, POLE, 3460 + s, 0.006);
  for (let i = 0; i < 7; i++) { const k = (i + 0.7) / 7.6; log(x, v3(-2.3, lerp(H.floor, 3.15, k), lerp(1.35, 0.72, k) + 0.03), v3(-1.8, lerp(H.floor, 3.15, k), lerp(1.35, 0.72, k) + 0.03), 0.025, 0.023, POLE, 3470 + i, 0.006, 'both'); }
  b.block(m.wood, -2.05, 0.66, 1.2, 1.6, 0.08, 0.8, shade(SPLIT, 3480), 'x', 0.12);
  for (const s of [-1, 1]) log(x, v3(-2.05 + s * 0.65, -0.04, 1.45), v3(-2.05 + s * 0.65, 0.64, 1.45), 0.075, 0.07, POLE, 3482 + s, 0.01);
}

/** Waagerechte Hölzer, von unten nach oben zum Anteil `fill` gestapelt. */
function logs(t: UrzeitBuilder, x0: number, x1: number, y: number, r: number, rows: number, z0: number, z1: number, seed: number, fill: number) {
  const { m, hi } = t, n = Math.floor((x1 - x0) / (r * 2)), dx = (x1 - x0) / n;
  let left = stocked(rows * n - Math.floor(rows / 2), fill);
  for (let j = 0; j < rows; j++) for (let i = 0; i < n - (j % 2) && left > 0; i++, left--) {
    const s = seed + j * 23 + i * 5, px = x0 + dx * (i + 0.5 + (j % 2) * 0.5), py = y + r + j * r * 1.76, e = hash01(s + 2) * 0.18, rind = hash01(s + 1) < 0.6;
    t.log(v3(px, py, z0), v3(px, py, z1 - e), r * 0.98, r * 0.95, { mat: rind ? m.bark : m.wood, tint: rind ? bark(s) : peeled(s), seed: s, seg: 13, rings: hi ? 3 : 1, bend: 0.008, caps: [false, true] });
  }
}

function buildStock(t: UrzeitBuilder, fill: number) {
  const { b, m, hi } = t, x = jung(t), y = H.floor + 0.02, zf = H.z1 - 0.28;
  // Linke Bucht: Stämme, obenauf Schilf
  logs(t, BAYS[0] + 0.02, BAYS[1] - 0.06, y, hi ? 0.145 : 0.21, hi ? 5 : 4, H.z0 + 0.3, zf, 3500, Math.min(1, fill * 1.2));
  for (let i = 0; i < stocked(5, Math.max(0, fill * 5 - 4)); i++) b.within(frame(v3(BAYS[0] + 0.22 + i * 0.33, y + 1.42, zf - 0.02), 0, -Math.PI / 2), () => sheaf(t, 1.7, 0.15, 3540 + i * 7, { cut: true, blades: 20 }));
  // Mittlere Bucht: Krüge in Reihen, darüber ein Bord mit kleinen Gefäßen und Körben
  const wares: Ware[] = ['cream', 'red', 'band', 'wave', 'plain'], jars = stocked(hi ? 11 : 6, Math.min(1, fill * 1.35)), cols = hi ? 4 : 3;
  for (let i = 0; i < jars; i++) {
    const row = Math.floor(i / cols), s = 3600 + i * 3;
    pot(x, i % 3 ? 'jar' : 'amphora', wares[(i * 2 + row) % 5], v3(lerp(-0.72, 0.72, (i % cols) / (cols - 1)) + (row % 2) * 0.09 - 0.045, y, zf - 0.12 - row * 0.5), (i % 3 ? 0.5 : 0.72) * (0.95 + hash01(s) * 0.1), s, { handles: i % 3 || !hi ? 0 : 2 });
  }
  const small = stocked(hi ? 10 : 6, Math.max(0, fill * 1.6 - 0.6));
  for (let i = 0; i < small; i++) {
    const n = hi ? 5 : 3, row = Math.floor(i / n), px = lerp(-0.76, 0.76, (i % n) / (n - 1)), z = -0.12 - row * 0.42;
    if (i % 3 === 1) b.within(frame(v3(px, y + 1.26, z), i), () => { basket(t, 0.17, 0.24, 3650 + i, false, 0xf0c468, false); basketFill(t, 0.17, 0.24, 3650 + i, [0xf0c468, 0xe4b050, 0xf6d488], 0.026, 26); });
    else pot(x, i % 3 ? 'kumpf' : 'jug', wares[(i + 1) % 5], v3(px, y + 1.26, z), i % 3 ? 0.26 : 0.36, 3680 + i);
  }
  // Rechte Bucht: Quader aus Stein, darüber Lehmziegel
  const bw = 0.43, bh = 0.27, nx = 4, rows = 4, blocks = stocked(nx * rows * 2, Math.min(1, fill * 1.3));
  for (let i = 0; i < blocks; i++) {
    const j = Math.floor(i / (nx * 2)), q = i % (nx * 2), c = q % nx, d = Math.floor(q / nx), s = 3700 + i * 3;
    b.within(frame(v3(BAYS[2] + 0.25 + c * bw + (j % 2) * 0.03, y + (j + 0.5) * bh, zf - 0.32 - d * 0.75 + (hash01(s) - 0.5) * 0.08), (hash01(s + 1) - 0.5) * 0.07), () => b.block(m.stone, 0, 0, 0, bw * 0.95, bh * 0.96, 0.7, shade([0xdccab0, 0xc9b89c, 0xe6d2ac][i % 3], s, 0.1), 'x', 0.1));
  }
  const bricks = stocked(hi ? 42 : 12, Math.max(0, fill * 1.9 - 0.9)), bn = hi ? 7 : 4;
  for (let i = 0; i < bricks; i++) {
    const per = bn * (hi ? 2 : 1), j = Math.floor(i / per), q = i % per, s = 3800 + i * 3, w = 1.66 / bn, h = 0.115;
    b.within(frame(v3(BAYS[2] + 0.2 + ((q % bn) + 0.5) * w * 0.97 - 0.06, y + rows * bh + (j + 0.5) * h, zf - 0.22 - Math.floor(q / bn) * 0.42), (hash01(s) - 0.5) * 0.12), () => b.block(m.stone, 0, 0, 0, w * 0.88, h * 0.94, 0.38, shade([0xd98f58, 0xc97a48, 0xe6a468][i % 3], s, 0.1), 'x', hi ? 0.12 : 0));
  }
  // Speicherboden: liegende Garben, zu den Seiten niedriger
  const spots: Array<[number, number]> = [];
  for (const [j, w] of [[0, 1.75], [1, 1.35], [2, 0.95], [3, 0.5]] as const) for (let px = -w; px <= w + 0.01; px += 0.44) spots.push([px + (j === 3 ? 0.05 : 0), j]);
  const sheaves = stocked(spots.length, fill);
  for (let i = 0; i < sheaves; i++) { const [px, j] = spots[i], s = 3900 + i * 7; b.within(frame(v3(px * 0.96 - 0.15, H.loft + 0.25 + j * 0.4, H.z1 - 1.95 - hash01(s) * 0.14), (hash01(s + 1) - 0.5) * 0.1, Math.PI / 2), () => sheaf(t, 1.9, 0.2, s, { plume: true, gold: true, blades: 24, ties: [0.55] })); }
}

/** Regal der mittleren Bucht steht auch leer da. */
function buildShelf(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  for (let i = 0; i < (hi ? 4 : 1); i++) { const n = hi ? 4 : 1; b.block(m.wood, 0, H.floor + 1.22, -0.36 + ((i + 0.5) / n - 0.5) * 0.95, 1.92, 0.05, (0.95 / n) * 0.95, shade(SPLIT, i + 3480, 0.12), 'x', 0.12); }
  for (const s of [-1, 1]) log(x, v3(s * 0.88, H.floor, 0.02), v3(s * 0.88, H.floor + 1.2, 0.02), 0.05, 0.045, POLE, 3490 + s, 0.006, 'none');
}

const SPEC: StoreSpec = {
  key: 'lagerhaus', R, sign: v3(3.35, 0, 2.75), signH: 3.1, style: { ground: OCHRE, motif: 'jar', ink: PAINT_WHITE, trim: EARTH }, torches: TORCHES,
  free: (x, z) => !(Math.abs(x) < 3.6 && z < 1.4) && Math.abs(x) > 1.0 && !(Math.abs(x + 2.85) < 0.9 && Math.abs(z - 2.5) < 0.4),
  parts: (t) => { const x = jung(t); buildFrame(t, x); buildShelf(t, x); buildRoof(t, x); buildFront(t, x); },
  stock: buildStock,
  emblem: (t) => pot(jung(t), 'jar', 'cream', v3(0, 0.0, 0), 0.62, 3990),
  // Korb am Kran: Ursprung = Seil am Balken
  moving: [{
    name: 'korb', at: v3(HOOK.x, 3.52, HOOK.z),
    build: (t) => {
      const { m } = t, len = 1.55;
      t.tube(m.rope, [v3(0, 0, 0), v3(0, -len + 0.42, 0)], 0.02, v3(1, 0, 0), new THREE.Color(0xe2bc84), { sides: 5 });
      for (let i = 0; i < 3; i++) t.tube(m.rope, [v3(0, -len + 0.42, 0), v3(Math.sin((i / 3) * TAU) * 0.26, -len, Math.cos((i / 3) * TAU) * 0.26)], 0.012, v3(1, 0, 0.2), new THREE.Color(0xe2bc84), { sides: 4 });
      t.b.within(frame(v3(0, -len - 0.36, 0)), () => { basket(t, 0.27, 0.36, 3995, false, 0xe4b050, false); basketFill(t, 0.27, 0.36, 3996, [0xf0c468, 0xe4b050, 0xf6d488], 0.04, 30); });
    },
    move: (o, t) => { o.rotation.set(0.05 * Math.sin(t * 1.15), 0.25 * Math.sin(t * 0.37), 0.06 * Math.sin(t * 1.3 + 1)); },
  }],
};

export const lagerhausModel = (kit: BauKit, far = false, fill: FillStage = 100): THREE.Group => storeModel(kit, far, SPEC, fill);
/** Lagerhaus fürs Spiel; `fill` = Füllstand in Prozent. */
export const buildLagerhaus = (kit: BauKit, daylight: DaylightState, anims: Anim[], _tier?: number, _age?: number, fill?: FillStage): THREE.Group => buildStore(kit, daylight, anims, SPEC, fill);
