// Lyzeum (Epoche 4, k_university): die Schule der Gelehrten. Links und rechts Wandelhallen, in denen man im Gehen lehrte, hinten in der Mitte
// ein runder Büchertempel mit Kegeldach, dazwischen ein offener Hof. Darin steht das Himmelsmodell, wie es Archimedes gebaut haben soll:
// Wasser aus dem Löwenkopf dreht ein Schaufelrad, Welle und Zahnräder führen die Kraft in den Sockel, und über ihm ziehen Mond, Sonne und
// Planeten um die Erde, jeder in seinem Takt. Das Wasser läuft durch Becken und Rinne in einen Gully.
// Alles in Metern (Platz 7 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { amphora, BAND, bench, blockRing, BLUE, BRONZE, column, cypress, figure, GOLD, IVORY, lampStand, marble, oliveTree, palmette, PAVING, RED } from './antike';
import { antikModel, axes, buildAntikYard, crown, drainChannel, drainWater, lionHead, paving, pool, spout, stoneBasin, stoneWall, type Antik, type AntikYard } from './antikhof';
import { poolMaterial, ribbon, waterMaterial } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones, bucketWheel, coneRoof, gear, letters, openScroll, owl, ringBand, ringEntablature, scrollRack } from './kultur';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, stroke, yard, type UrzeitBuilder } from './urzeit';

const { smoothstep } = THREE.MathUtils;

const R = 6.9, P = 0.4;
const rim = (a: number) => 6.45 + 0.15 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 2101) - 0.5) * 0.5;
const WING = { x: 4.35, hx: 0.98, z: -0.3, hz: 3.55, H: 2.65, k: 0.5 };
const THOLOS = v3(0, 0, -3.35), TR = 1.95, TH = 3.35;
/** Himmelsmodell und sein Antrieb. */
const SKY = v3(0, 2.35, 1.15), SKY_R = 1.12, TILT = 0.41, PED = 1.0;
const WHEEL = v3(1.75, 0.8, 1.15), WR = 0.52, MOUTH = v3(1.75, 1.62, 0.72), BASIN = v3(1.75, 0, 1.2), BR = 0.66, BH = 0.3;
const DRAIN = [v3(1.75, 0.13, 1.98), v3(1.75, 0.11, 2.7), v3(1.95, 0.09, 3.4)];
const SPIN = 0.75;
/** Himmelskörper: Bahnradius, Umläufe je Umdrehung des Rads, Größe, Farbe. */
const PLANETS: Array<{ r: number; w: number; size: number; color: number; sun?: boolean; ring?: boolean }> = [
  { r: 0.29, w: 1.0, size: 0.055, color: 0xf2f0ea }, { r: 0.41, w: 0.72, size: 0.045, color: 0xb9a58c }, { r: 0.53, w: 0.55, size: 0.06, color: 0xf6d79a },
  { r: 0.67, w: 0.4, size: 0.12, color: GOLD, sun: true }, { r: 0.8, w: 0.29, size: 0.055, color: 0xc8492e }, { r: 0.91, w: 0.2, size: 0.085, color: 0xd9a066 }, { r: 1.02, w: 0.13, size: 0.075, color: 0x8fa8b8, ring: true },
];

function buildBase(a: Antik) {
  const { b, m } = a;
  // Zwei lange Sockel unter den Hallen, runder Stufenbau unter dem Büchertempel
  for (const s of [-1, 1]) b.within(frame(v3(s * WING.x, 0, WING.z)), () => {
    blockRing(b, m.marble, WING.hx + 0.14, WING.hz + 0.14, 0.4, -0.05, P, 0.9, 40 + s * 9, marble); b.slab(m.marble, -WING.hx, WING.hx, 0, P - 0.02, -WING.hz, WING.hz, new THREE.Color(0xc9b998), { bev: 0 });
    paving(b, m, -WING.hx + 0.1, WING.hx - 0.1, -WING.hz + 0.1, WING.hz - 0.1, 0.5, P + 0.008, 60 + s * 20);
  });
  b.within(frame(THOLOS), () => {
    arcStones(b, m.marble, { r0: 0.1, r1: TR + 0.62, y0: -0.05, y1: 0.2, a0: 0, a1: TAU }, 0.9, marble, 100, { outer: true, inner: false });
    arcStones(b, m.marble, { r0: 0.1, r1: TR + 0.34, y0: 0.2, y1: P, a0: 0, a1: TAU }, 0.8, marble, 130, { outer: true, inner: false });
  });
  paving(b, m, -3.1, 3.1, -1.0, 3.4, 0.56, 0.1, 200, (x, z) => Math.hypot(x, z - THOLOS.z) > TR + 0.75 && Math.hypot(x - WHEEL.x, z - WHEEL.z) > 0.5);
  paving(b, m, -1.05, 1.05, 3.4, 6.3, 0.56, 0.1, 260);
}

function buildWings(a: Antik, t: UrzeitBuilder) {
  const { b, m } = a, { hx, hz, z, H, k } = WING, zs = axes(hz - 0.18, 7);
  for (const s of [-1, 1]) {
    const x = s * WING.x, xo = s * (WING.x + hx - 0.06), xi = s * (WING.x - hx + 0.18), L = hz * 2 - 0.12;
    b.within(frame(v3(xo, P, z), (s * Math.PI) / 2), () => {
      stoneWall(a, L, H, [-2.35, 0, 2.35].map((q) => ({ x: q, y: 1.25, w: 0.8, h: 0.95 })), 11 + s, { back: true });
      for (const q of [-L / 2 + 0.15, -1.18, 1.18, L / 2 - 0.15]) { b.slab(m.marble, q - 0.14, q + 0.14, 0, H - 0.14, -0.02, 0.07, marble(50 + q * 9), { bev: 0.012 }); b.slab(m.marble, q - 0.19, q + 0.19, H - 0.14, H, -0.02, 0.1, marble(51 + q * 9), { bev: 0.012, under: true }); }
      b.slab(m.marble, -L / 2, L / 2, 0, 0.28, -0.02, 0.055, new THREE.Color(BLUE), { bev: 0.01 });
    });
    b.within(frame(v3(x, P, z - hz + 0.06), Math.PI), () => stoneWall(a, hx * 2 - 0.12, H, [], 21 + s, { back: true }));
    for (const q of zs) column(b, m, xi, z + q, P, H, 0.155, 70 + q * 3 + s, 14);
    column(b, m, xo - s * 0.12, z + zs[6], P, H, 0.155, 95 + s, 14);
    // Innen: roter Streifen, darüber Regale zwischen den Fenstern, davor Bänke
    const xw = xo - s * 0.33;
    if (!b.far) {
      const [z0, z1] = s > 0 ? [z - hz + 0.4, z + hz - 0.1] : [z + hz - 0.1, z - hz + 0.4];
      b.band(m.innerPaint, v3(xw, P + 2.28, z0), v3(xw, P + 2.28, z1), v3(xw, P + 2.55, z1), v3(xw, P + 2.55, z0), BAND.palmette, 24);
      for (const q of [-1.18, 1.18]) b.within(frame(v3(xw, P + 0.02, z + q), (-s * Math.PI) / 2), () => scrollRack(a, 1.35, 2.05, 0.3, 5, 6, 300 + s * 40 + q * 9));
      for (const q of [-2.45, 0, 2.45]) bench(b, m, frame(v3(xw - s * 0.3, P, z + q), Math.PI / 2).multiply(new THREE.Matrix4().makeScale(0.6, 0.85, 0.8)), 120 + q);
    }
    crown(b, m, { x, z, hx, hz, y: P + H, k, axesX: [-hx + 0.18, 0, hx - 0.18], axesZ: zs, slope: 0.38, seed: 130 + s * 20, tile: 0.52, relief: (front) => {
      if (!front || b.far) return;
      // Giebel: links Zirkel und Winkel, rechts die Leier
      const gold = new THREE.Color(GOLD);
      if (s < 0) { for (const q of [-1, 1]) b.beam(m.gold, v3(0, 0.62, 0.06), v3(q * 0.34, 0.08, 0.06), 0.07, 0.05, gold, { w1: 0.02, bevel: 0.2 }); b.blob(m.gold, v3(0, 0.64, 0.07), 0.07, 0.07, 0.05, gold, 1, 1, 0, 10, 6); b.tube(m.gold, range(-0.9, 0.9, 10).map((q) => v3(Math.sin(q) * 0.4, 0.62 - Math.cos(q) * 0.42, 0.05)), [0.018], gold, 5); }
      else { for (const q of [-1, 1]) b.tube(m.gold, [v3(q * 0.08, 0.1, 0.06), v3(q * 0.24, 0.18, 0.07), v3(q * 0.18, 0.4, 0.07), v3(q * 0.27, 0.58, 0.07)], [0.045, 0.045, 0.03, 0.025], gold, 7); b.beam(m.gold, v3(-0.27, 0.5, 0.07), v3(0.27, 0.5, 0.07), 0.045, 0.045, gold); for (let i = 0; i < 5; i++) b.tube(m.gold, [v3(-0.11 + i * 0.055, 0.12, 0.08), v3(-0.12 + i * 0.06, 0.5, 0.09)], [0.009], new THREE.Color(IVORY), 4); }
    } });
  }
  void t;
}

/** Runder Büchertempel: zwölf Säulen, dahinter die Rundwand mit Tür; innen Regale bis zur Decke und eine Lampe. */
function buildTholos(a: Antik, t: UrzeitBuilder) {
  const { b, m } = a, r = 1.42, y1 = P + TH, door = 0.36, dh = 2.35;
  b.within(frame(THOLOS), () => {
    const n = 12;
    for (let i = 0; i < n; i++) { const p = pol(((i + 0.5) / n) * TAU, TR, 0); column(b, m, p.x, p.z, P, TH, 0.15, 140 + i, 14); }
    // Rundwand außen und innen, Türöffnung nach vorn
    const as = [...range(door, TAU - door, b.far ? 14 : 40)], wall = (rr: number, mat: THREE.Material, c: THREE.Color, flip: boolean, lo: number, hi: number, s0 = 0.82) => b.grid(mat, as, [lo, hi], (q, y) => ({ p: pol(q, rr, y), uv: [(q * rr) / 1.72, y / 1.72], c, s: y === lo ? s0 : 1 }), { flip });
    wall(r, m.ashlar, new THREE.Color(0xffffff), false, P, y1);
    wall(r + 0.03, m.marble, new THREE.Color(RED), false, P, P + 0.32);
    const lintel = range(-door, door, 6);
    b.grid(m.marble, lintel, [P + dh, y1], (q, y) => ({ p: pol(q, r, y), uv: [q, y], c: marble(3) }));
    for (const s of [-1, 1]) { const p = pol(s * door, r + 0.02, 0); b.within(frame(p, s * door), () => { b.slab(m.marble, -0.07, 0.07, P, P + dh, -0.24, 0.06, marble(6 + s), { bev: 0.012 }); }); }
    b.grid(m.marble, range(-door - 0.1, door + 0.1, 6), [P + dh, P + dh + 0.1, P + dh + 0.101, P + dh + 0.18], (q, y) => ({ p: pol(q, r + (y > P + dh + 0.1005 ? 0.13 : 0.06), y), uv: [q, y], c: y > P + dh + 0.1005 ? marble(8) : new THREE.Color(BLUE) }));
    if (b.far) b.quad(m.inner, pol(-door, r - 0.1, P), pol(door, r - 0.1, P), pol(door, r - 0.1, P + dh), pol(-door, r - 0.1, P + dh), new THREE.Color(0x9a6a3e));
    else {
      wall(r - 0.2, m.inner, new THREE.Color(0xc2503a), true, P, y1);
      b.lathe(m.inner, [[r, P + 0.012], [0.001, P + 0.012]], 24, (_q, k) => new THREE.Color(k ? 0xe8d9ba : 0xdcccab));
      for (let i = 0; i < 7; i++) { const q = Math.PI + (i - 3) * 0.62; b.within(frame(pol(q, r - 0.22, P + 0.02), q + Math.PI), () => scrollRack(a, 0.72, 2.5, 0.24, 3, 7, 400 + i * 30)); }
      // Lesepult in der Mitte
      b.lathe(m.marble, [[0.16, P], [0.16, P + 0.06], [0.08, P + 0.12], [0.07, P + 0.8], [0.13, P + 0.88]], 16, () => marble(9));
      b.within(frame(v3(0, P + 0.93, 0.02), 0, 0.5), () => { b.slab(m.wood, -0.3, 0.3, -0.02, 0.02, -0.2, 0.2, new THREE.Color(0xa9764a), { bev: 0.008, under: true }); b.within(frame(v3(0, 0.024, 0)), () => openScroll(t, a, 0.42, 0.28, 5)); });
      for (const s of [-1, 1]) lampStand(b, m, v3(s * 0.62, P + 0.01, 0.35), 1.0);
      b.lathe(m.marble, [[0.001, y1 - 0.02], [TR + 0.1, y1 - 0.02]], 24, () => new THREE.Color(0x3b7fc0));
    }
    const top = ringEntablature(b, m, TR + 0.16, y1, 0.62, n, 150, 48);
    coneRoof(b, m, TR + 0.4, top, 1.35, 26, 6, 170);
    letters(t, 'ΛΥΚΕΙΟΝ', 0.17, (x, y) => pol(x / (r + 0.012), r + 0.012, P + dh + 0.3 + y), (p) => v3(p.x, 0, p.z).normalize(), 0xb07a1e);
    // Stufen vor der Tür
    for (const [y, z] of [[0.1, TR + 0.76], [0.3, TR + 0.5]] as const) b.slab(m.marble, -0.55, 0.55, 0, y, TR, z + 0.12, marble(z), { bev: 0.014 });
    ringBand(b, m, r + 0.005, y1 - 0.34, y1 - 0.08, BAND.olive, 22);
  });
  // Mauern zu den Hallen
  for (const s of [-1, 1]) {
    const x0 = 1.95, x1 = WING.x - WING.hx, w = x1 - x0, xc = (s * (x0 + x1)) / 2;
    for (const [z, ry] of [[-3.1, 0], [-3.4, Math.PI]] as const) b.within(frame(v3(xc, 0, z), ry), () => stoneWall(a, w + 0.1, 1.7, [], 31 + s + ry));
    b.slab(m.marble, xc - w / 2 - 0.05, xc + w / 2 + 0.05, 1.7, 1.8, -3.47, -3.03, marble(35 + s), { bev: 0.018, under: true });
  }
}

/** Sockel des Himmelsmodells mit Fenster auf die Zahnräder, Brunnenstele, Lager der Welle, Ringe der Himmelskugel. */
function buildSky(a: Antik) {
  const { b, m } = a, c = new THREE.Color(BRONZE), gold = new THREE.Color(GOLD), S = SKY;
  b.within(frame(v3(S.x, 0, S.z)), () => {
    arcStones(b, m.marble, { r0: 0.05, r1: 0.98, y0: 0, y1: 0.2, a0: 0, a1: TAU }, 0.7, marble, 500, { outer: true, inner: false });
    // Vier Pfeiler tragen die Deckplatte: Dazwischen sieht man das Getriebe
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.slab(m.marble, x * 0.5 - 0.1, x * 0.5 + 0.1, 0.2, PED, z * 0.5 - 0.1, z * 0.5 + 0.1, marble(510 + x + z * 3), { bev: 0.014 });
    b.slab(m.marble, -0.7, 0.7, PED, PED + 0.12, -0.7, 0.7, marble(515), { bev: 0.02, under: true });
    for (let k = 0; k < 4; k++) b.within(frame(v3(0, 0, 0), (k * Math.PI) / 2), () => b.band(m.paint, v3(-0.69, PED + 0.015, 0.703), v3(0.69, PED + 0.015, 0.703), v3(0.69, PED + 0.1, 0.703), v3(-0.69, PED + 0.1, 0.703), BAND.meander, 16));
    // Vier geschwungene Stützen zum Horizontring
    for (let k = 0; k < 4; k++) { const q = (k + 0.5) * (TAU / 4); b.tube(m.bronze, [pol(q, 0.6, PED + 0.12), pol(q, 0.95, PED + 0.45), pol(q, SKY_R + 0.12, S.y - 0.45), pol(q, SKY_R + 0.04, S.y - 0.02)], [0.05, 0.035, 0.03, 0.035], c, 8); b.blob(m.gold, pol(q, 0.6, PED + 0.15), 0.09, 0.06, 0.09, gold, k, 1, 0, 10, 6); }
  });
  b.within(frame(S), () => {
    const hoop = (r: number, w: number, mat: THREE.Material, tint: THREE.Color, M: THREE.Matrix4) => b.within(M, () => b.lathe(mat, [[r - 0.03, -w / 2], [r + 0.02, -w / 2], [r + 0.02, w / 2], [r - 0.03, w / 2], [r - 0.03, -w / 2]], b.far ? 72 : 64, () => tint));
    hoop(SKY_R, 0.09, m.gold, gold, frame(v3(0, 0, 0)));
    hoop(SKY_R - 0.05, 0.045, m.bronze, c, frame(v3(0, 0, 0), 0, Math.PI / 2));
    hoop(SKY_R - 0.05, 0.045, m.bronze, c, frame(v3(0, 0, 0), Math.PI / 2, Math.PI / 2));
    // Tierkreis: schräges blaues Band mit goldenen Sternen
    b.within(frame(v3(0, 0, 0), 0, 0, TILT), () => {
      b.lathe(m.marble, [[SKY_R - 0.1, -0.09], [SKY_R - 0.065, -0.09], [SKY_R - 0.065, 0.09], [SKY_R - 0.1, 0.09], [SKY_R - 0.1, -0.09]], b.far ? 72 : 64, () => new THREE.Color(BLUE));
      if (!b.far) for (let k = 0; k < 36; k++) { const q = (k / 36) * TAU, y = ((k * 7) % 5) * 0.03 - 0.06; for (const r of [SKY_R - 0.062, SKY_R - 0.104]) b.blob(m.gold, pol(q, r, y), k % 3 ? 0.013 : 0.024, k % 3 ? 0.013 : 0.024, 0.01, gold, k, 1, 0, 6, 4); }
    });
    // Erde in der Mitte
    b.blob(m.marble, v3(0, 0, 0), 0.17, 0.17, 0.17, new THREE.Color(0x3f86b4), 1, 1, 0, 18, 12);
    if (!b.far) for (const [q, y, sx, sy] of [[0.2, 0.05, 0.075, 0.05], [1.3, 0.02, 0.06, 0.07], [2.6, 0.06, 0.09, 0.045], [4.1, -0.03, 0.06, 0.06], [5.2, 0.05, 0.07, 0.05]]) { const h = Math.sqrt(0.166 ** 2 - y * y); b.within(frame(pol(q, h, y), q), () => b.blob(m.plant, v3(0, 0, -0.012), sx, sy, 0.02, new THREE.Color(0x86ad55), q, 1, 0.08, 9, 5)); }
    b.lathe(m.bronze, [[0.035, -S.y + PED + 0.12], [0.03, -0.16]], 10, () => c);
    b.lathe(m.bronze, [[0.03, 0.16], [0.02, SKY_R + 0.05]], 8, () => c);
  });
  b.within(frame(v3(S.x, S.y + SKY_R + 0.02, S.z)), () => palmette(b, m.gold, new THREE.Matrix4().makeScale(0.3, 0.3, 0.3), gold, 7, true));
  // Brunnenstele, Becken, Lager der Welle
  const x = MOUTH.x, z = MOUTH.z - 0.1;
  b.slab(m.marble, x - 0.42, x + 0.42, 0, 0.16, z - 0.4, z + 0.05, marble(521), { bev: 0.02 });
  b.slab(m.marble, x - 0.32, x + 0.32, 0.16, 1.92, z - 0.32, z, marble(522), { bev: 0.014 });
  b.band(m.paint, v3(x - 0.32, 1.76, z + 0.004), v3(x + 0.32, 1.76, z + 0.004), v3(x + 0.32, 1.9, z + 0.004), v3(x - 0.32, 1.9, z + 0.004), BAND.leaf, 5);
  b.slab(m.marble, x - 0.4, x + 0.4, 1.92, 2.03, z - 0.38, z + 0.08, marble(523), { bev: 0.016, under: true });
  b.within(frame(v3(x, 2.03, z - 0.15)), () => owl(b, m, 0.42, gold));
  lionHead(b, m.gold, MOUTH.clone().add(v3(0, 0, -0.05)), 0.16);
  stoneBasin(b, m, BASIN, BR, BH, 524);
  for (const s of [-1, 1]) { const px = WHEEL.x + s * 0.36; b.slab(m.marble, px - 0.07, px + 0.07, 0, WHEEL.y - 0.06, WHEEL.z - 0.13, WHEEL.z + 0.13, marble(526 + s), { bev: 0.014 }); b.within(frame(v3(px, WHEEL.y, WHEEL.z), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.05, -0.08], [0.1, -0.08], [0.1, 0.08], [0.05, 0.08]], 14, () => c)); }
  drainChannel(b, m, DRAIN, 0.18, 530);
}

/** Vorhof: Weltkarte, Sandtisch mit Geometrie, Statue des Lehrers, Ölbaum, Bänke. */
function buildCourt(a: Antik, t: UrzeitBuilder) {
  const { b, m, bronze } = a;
  // Weltkarte des Anaximander: runde Erdscheibe im Weltmeer
  b.within(frame(v3(-2.05, 0, -0.45), 0.45), () => {
    b.slab(m.marble, -0.55, 0.55, 0, 0.34, -0.18, 0.18, marble(601), { bev: 0.02 });
    b.within(frame(v3(0, 1.18, 0.02), 0, Math.PI / 2 - 0.08), () => {
      b.lathe(m.marble, [[0.84, -0.08], [0.88, -0.03], [0.88, 0.03], [0.8, 0.05], [0.79, 0.03]], 40, () => marble(602));
      b.lathe(m.marble, [[0.79, 0.032], [0.001, 0.034]], 40, () => new THREE.Color(0x3f86b4)); b.lathe(m.marble, [[0.001, -0.08], [0.84, -0.08]], 24, () => marble(603));
      if (b.far) { b.lathe(m.marble, [[0.6, 0.05], [0.001, 0.05]], 24, () => new THREE.Color(0xd9b676)); return; }
      const land = (q0: number, q1: number, c: number) => b.grid(m.marble, range(q0, q1, 14), range(0.16, 1, 5), (q, k) => { const e = 0.63 + 0.05 * Math.sin(q * 5 + c) + 0.03 * Math.sin(q * 11); return { p: pol(q, k * e, 0.052 - (k > 0.95 ? 0.016 : 0)), uv: [q, k], c: new THREE.Color(c), s: 0.95 + 0.1 * hash01(q * 9 + k * 5) }; }, { flip: true });
      // drei Erdteile, dazwischen Mittelmeer, Nil und Don
      land(1.72, 4.5, 0x9dbb62); land(4.68, 6.28 + 0.75, 0xe2b768); land(0.95, 1.58, 0xcf9a5a);
      for (let k = 0; k < 12; k++) { const p = pol(2.1 + k * 0.36, 0.3 + hash01(k) * 0.26, 0.06); b.blob(m.clay, p, 0.03, 0.022, 0.03, shade(0x9a7a50, k, 0.1), k, 1, 0, 6, 4); }
    });
  });
  // Sandtisch: Satz des Pythagoras in den Sand gezeichnet
  b.within(frame(v3(-1.95, 0, 1.75), 0.35), () => {
    for (const x of [-1, 1]) b.slab(m.marble, x * 0.38 - 0.06, x * 0.38 + 0.06, 0, 0.56, -0.26, 0.26, marble(611 + x), { bev: 0 });
    b.slab(m.wood, -0.62, 0.62, 0.56, 0.62, -0.46, 0.46, shade(0xa9764a, 1), { bev: 0.01, under: true, tile: 0.9 });
    for (const s of [-1, 1]) { b.slab(m.wood, -0.62, 0.62, 0.62, 0.69, s * 0.43 - 0.03, s * 0.43 + 0.03, shade(0xb98556, s + 3), { bev: 0.008 }); b.slab(m.wood, s * 0.59 - 0.03, s * 0.59 + 0.03, 0.62, 0.69, -0.4, 0.4, shade(0xb98556, s + 6), { bev: 0.008 }); }
    b.quad(m.clay, v3(-0.56, 0.655, 0.4), v3(0.56, 0.655, 0.4), v3(0.56, 0.655, -0.4), v3(-0.56, 0.655, -0.4), new THREE.Color(0xf3dcaa));
    const y = 0.659, line = (p: Array<[number, number]>) => t.hi && stroke(t, p.flatMap(([x, z], i) => (i < p.length - 1 ? range(0, 1, 6).slice(0, 6).map((k) => v3(x + (p[i + 1][0] - x) * k, y, z + (p[i + 1][1] - z) * k)) : [v3(x, y, z)])), () => v3(0, 1, 0), 0.014, 0x9a7040);
    const A: [number, number] = [-0.02, 0.06], B: [number, number] = [0.18, 0.06], C: [number, number] = [-0.02, -0.1];
    line([A, B, C, A]); line([A, [-0.02, 0.26], [0.18, 0.26], B]); line([A, [-0.18, 0.06], [-0.18, -0.1], C]); line([B, [0.34, -0.14], [0.14, -0.3], C]);
    t.tube(t.m.wood, [v3(0.3, 0.67, 0.12), v3(0.5, 0.7, 0.24)], 0.011, v3(0, 1, 0), new THREE.Color(0x7a5230), { sides: 5 });
  });
  bench(b, m, frame(v3(-1.6, 0.1, 2.85), 0.35).multiply(new THREE.Matrix4().makeScale(0.75, 0.9, 0.9)), 620);
  // Statue des Lehrers mit Stab
  b.within(frame(v3(2.35, 0, 4.35), -0.35), () => {
    b.slab(m.marble, -0.44, 0.44, 0, 0.14, -0.4, 0.4, marble(631), { bev: 0.02 }); b.slab(m.marble, -0.34, 0.34, 0.14, 0.72, -0.3, 0.3, marble(632), { bev: 0.012 }); b.slab(m.marble, -0.4, 0.4, 0.72, 0.82, -0.36, 0.36, marble(633), { bev: 0.016, under: true });
    b.band(m.paint, v3(-0.34, 0.56, 0.304), v3(0.34, 0.56, 0.304), v3(0.34, 0.7, 0.304), v3(-0.34, 0.7, 0.304), BAND.olive, 3);
    figure(b, frame(v3(0, 0.82, 0)), 1.75, 13, { skin: new THREE.Color(0xf0d2ac), robe: new THREE.Color(IVORY), cloak: new THREE.Color(0x3f78b0), hair: new THREE.Color(0xcfc6b6), skinMat: m.marble, robeMat: m.marble, pose: 'bless' });
    b.blob(m.marble, v3(0, 0.82 + 1.75 * 0.9, 0.075), 0.055, 0.1, 0.05, new THREE.Color(0xcfc6b6), 2, 1, 0.08, 10, 7);
    b.within(frame(v3(-0.2, 0.82 + 0.9, 0.1), 0.3, 0.5), () => a.b.lathe(bronze.cloth, [[0.035, -0.18], [0.035, 0.18], [0.001, 0.18]], 10, () => new THREE.Color(0xf2dfb4)));
  });
  oliveTree(b, m, v3(-2.75, 0, 4.4), 3.5, 5);
  for (let k = 0; k < 13; k++) b.blob(m.marble, pol((k / 13) * TAU, 0.72, 0.03).add(v3(-2.75, 0, 4.4)), 0.13, 0.085, 0.11, pick(PAVING, k), k, 0.8, 0.05, 9, 6);
  for (const s of [-1, 1]) { lampStand(b, m, LAMPS[s < 0 ? 0 : 1], 1.25); cypress(b, m, v3(s * 2.75, 0, -4.7), 4.6, 3 + s); }
  amphora(b, m, v3(2.75, 0.1, -0.5), 0.7, 641); amphora(b, m, v3(3.0, 0.1, -0.05), 0.55, 642); amphora(b, m, v3(2.6, 0.1, 0.05), 0.42, 643);
}
const LAMPS: [V, V] = [v3(-1.3, 0, 4.6), v3(1.3, 0, 4.6)];

const S: AntikYard = {
  key: 'lyzeum-1', distance: 62,
  fires: LAMPS.map((p) => ({ at: p.clone().setY(1.2), r: 0.14, h: 0.45, light: 4 })),
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z) => 0.8 + 0.2 * smoothstep(Math.max(Math.abs(Math.abs(x) - WING.x) - WING.hx, Math.abs(z - WING.z) - WING.hz), 0.1, 0.8), 0.9);
    buildBase(a); buildWings(a, t); buildTholos(a, t); buildSky(a); buildCourt(a, t);
    dressYard(t, R, rim, 70, 90, (x, z) => !(Math.abs(x) < 5.6 && z < 3.5) && Math.abs(x) > 1.2 && Math.hypot(x - 2.35, z - 4.35) > 0.6 && Math.hypot(x + 2.75, z - 4.4) > 0.85);
  },
  moving: [
    { name: 'rad', at: WHEEL, build: (_t, a) => { bucketWheel(a.b, a.m, WR, 0.42, 14, 5); }, move: (o, t) => { o.rotation.x = t * SPIN; } },
    {
      // Welle vom Rad in den Sockel, am Ende ein kleines Zahnrad
      name: 'welle', at: v3(0, WHEEL.y, WHEEL.z),
      build: (_t, a) => { const { b, m } = a, c = new THREE.Color(BRONZE); b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => { b.lathe(m.bronze, [[0.035, 0.3], [0.035, WHEEL.x]], 10, () => c); }); b.within(frame(v3(0.34, 0, 0), 0, 0, Math.PI / 2), () => gear(b, m.gold, 0.16, 0.06, 14, new THREE.Color(GOLD))); if (!b.far) for (let k = 0; k < 3; k++) b.block(m.gold, 0.9 + k * 0.05, 0.036, 0, 0.02, 0.02, 0.02, new THREE.Color(GOLD)); },
      move: (o, t) => { o.rotation.x = t * SPIN; },
    },
    {
      // Liegendes Kammrad im Sockel, seine Achse trägt das Himmelsmodell
      name: 'kammrad', at: v3(SKY.x, WHEEL.y - 0.24, SKY.z),
      build: (_t, a) => { const { b, m } = a; gear(b, m.gold, 0.38, 0.07, 30, new THREE.Color(0xd9a24e), true); b.lathe(m.bronze, [[0.045, -0.36], [0.045, 0.46]], 12, () => new THREE.Color(BRONZE)); b.within(frame(v3(0, -0.22, 0)), () => gear(b, m.bronze, 0.24, 0.05, 20, new THREE.Color(BRONZE))); },
      move: (o, t) => { o.rotation.y = t * SPIN * 0.42; },
    },
    ...PLANETS.map((p, i) => ({
      name: `planet${i}`, at: SKY,
      build: (_t: UrzeitBuilder, a: Antik) => {
        const { b, m } = a, y = (i - 3) * 0.014, c = new THREE.Color(p.color);
        b.beam(m.bronze, v3(0, y, 0.15), v3(0, y, p.r - p.size * 0.8), 0.018, 0.012, new THREE.Color(BRONZE), { bevel: 0.1 });
        b.beam(m.bronze, v3(0, y, 0), v3(0, y, -0.24), 0.02, 0.012, new THREE.Color(BRONZE), { bevel: 0.1 });
        b.blob(p.sun ? m.gold : m.marble, v3(0, y, p.r), p.size, p.size, p.size, c, i, 1, 0, 16, 11);
        if (p.sun) for (let k = 0; k < (b.far ? 0 : 12); k++) { const q = (k / 12) * TAU, d = v3(Math.sin(q), Math.cos(q), 0); b.beam(m.gold, v3(0, y, p.r).addScaledVector(d, p.size), v3(0, y, p.r).addScaledVector(d, p.size * (k % 2 ? 1.5 : 1.8)), 0.035, 0.02, new THREE.Color(GOLD), { up: v3(0, 0, 1), w1: 0.006, bevel: 0 }); }
        if (p.ring) b.within(frame(v3(0, y, p.r), 0, 0.3), () => b.lathe(m.gold, [[0.1, -0.006], [0.135, -0.006], [0.135, 0.006], [0.1, 0.006]], 24, () => new THREE.Color(GOLD)));
      },
      move: (o: THREE.Object3D, t: number) => { o.rotation.set(0, i * 2.1 + t * SPIN * p.w, TILT, 'ZYX'); },
    })),
  ],
};

export const lyzeumModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Lyzeum fürs Spiel: Feuerschalen am Eingang und das Wasser, das Rad und Himmelsmodell antreibt. */
export function buildLyzeum(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), run = waterMaterial(anims, 1.4), calm = poolMaterial(anims);
  g.add(ribbon(spout(MOUTH, v3(0, 0, 1), 0.46, MOUTH.y - WHEEL.y - WR + 0.05), 0.13, run));
  // Wasser in den Schaufeln: läuft vorn am Rad mit hinab und fällt ins Becken
  g.add(ribbon([...range(0.05, 1.5, 9).map((q) => v3(WHEEL.x, WHEEL.y + Math.cos(q) * (WR + 0.02), WHEEL.z + Math.sin(q) * (WR + 0.02))), v3(WHEEL.x, 0.6, WHEEL.z + WR + 0.03), v3(WHEEL.x, BH - 0.06, WHEEL.z + WR + 0.035)], 0.3, run));
  g.add(pool(BR * 0.88, BH - 0.05, BASIN, calm), drainWater(DRAIN, 0.18, run));
  const e = v3(BASIN.x, BH - 0.02, BASIN.z + BR - 0.07);
  g.add(ribbon([e, e.clone().add(v3(0, 0.026, 0.1)), e.clone().add(v3(0, 0.012, 0.18)), v3(e.x, 0.2, DRAIN[0].z - 0.01), DRAIN[0].clone().add(v3(0, 0, 0.03))], 0.15, run));
  return g;
}
