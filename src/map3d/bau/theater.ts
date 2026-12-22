// Theater (Epoche 4, s_theater): ein halbrunder Zuschauerraum aus Marmorstufen, in der Mitte der runde Tanzplatz, hinten das Bühnenhaus.
// Gespielt wird von selbst, so wie es Heron von Alexandria für sein Automatentheater beschrieb. Ein Durchgang hat drei Bilder:
// Das Meer (gemalte Wellen, springende Delfine, ein Schiff fährt vorbei), der Sonnenaufgang (der Bühnenkran hebt den Sonnenwagen über das Dach
// und lässt ihn vor den Zuschauern herab) und der Schluss (die lachende und die weinende Maske steigen aus dem Boden und verneigen sich).
// Zwischen den Bildern drehen sich links und rechts die dreiseitigen Kulissen. Alles in Metern (Platz 7,5 m Radius), Vorderseite +Z:
// Man kommt durch das Tor mitten durch die Sitzreihen und schaut auf die Bühne.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { BAND, BLUE, bowl, BRONZE, column, garland, GOLD, IVORY, marble, OAK, palmette, PAVING, RED } from './antike';
import { antikModel, axes, buildAntikYard, crown, paving, stoneWall, type Antik, type AntikYard } from './antikhof';
import { cycle, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcSlab, arcStones, cutout, DOLPHIN, horse, letters, mask, ringBand, roundPaving, smooth } from './kultur';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';

const { lerp } = THREE.MathUtils;

const R = 7.4;
const rim = (a: number) => 7.15 + 0.1 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 2201) - 0.5) * 0.4;
/** Mitte des Tanzplatzes, Reihen, Bogen des Zuschauerraums, Durchgang. */
const C = v3(0, 0, 0.55), R0 = 3.0, ROWS = 6, DEPTH = 0.5, RISE = 0.34, Y0 = 0.42, ARC = 1.78, WAY = 0.82;
const yRow = (i: number) => Y0 + i * RISE, R1 = R0 + ROWS * DEPTH, TOP = yRow(ROWS - 1) + 0.3, RW = R1 + 0.42, RO = RW + 0.24, WALL = 3.05;
const AISLES = [0.93, 1.7];
/** Bühne und Bühnenhaus. */
const ST = { x: 3.45, z0: -4.35, z1: -2.65, y: 0.95 }, SK = { x: 4.0, z0: -5.75, z1: -4.35, H: 2.75 };
const PERI = v3(2.75, ST.y, -3.3), PR = 0.66, PHT = 2.1;
const CRANE = v3(3.2, 6.25, -6.0), BOOM = 3.95;

// ── Ablauf ──────────────────────────────────────────
const SHOW = 46;
/** Drehung der Kulissen in Dritteln. */
const scene = (t: number) => track(t, [[16.5, 0], [18.6, 1], [35, 1], [37.1, 2], [43.6, 2], [45.7, 3]]);
/** Meer aus dem Bühnenboden: 0 = versenkt. */
const sea = (t: number) => track(t, [[0.4, 0], [2.4, 1], [14.8, 1], [16.8, 0]]);
const sail = (t: number) => track(t, [[3, -1], [14, 1]]);
const swing = (t: number) => track(t, [[17.5, 0], [22, 1], [31, 1], [35.2, 0]]);
const drop = (t: number) => track(t, [[21.6, 0], [24.4, 1], [28.6, 1], [31.2, 0]]);
const masks = (t: number) => track(t, [[36.4, 0], [38.4, 1], [43, 1], [44.8, 0]]);
const boomAngle = (t: number) => lerp(Math.PI + 0.02, Math.PI + 0.623, swing(t));
const ropeLen = (t: number) => lerp(0.42, 2.75, drop(t));

// ── Zuschauerraum ───────────────────────────────────

function buildSeats(a: Antik) {
  const { b, m } = a;
  b.within(frame(C), () => {
    for (let i = 0; i < ROWS; i++) {
      const r = R0 + i * DEPTH, y = yRow(i), gap = Math.asin(WAY / r);
      for (const s of [-1, 1]) {
        const [a0, a1] = s > 0 ? [gap, ARC] : [-ARC, -gap];
        arcStones(b, m.marble, { r0: r, r1: r + DEPTH + 0.05, y0: i ? y - RISE - 0.05 : 0, y1: y, a0, a1 }, 0.85, (q) => pick(PAVING, q), 100 + i * 40 + s, { ends: false, bev: 0.03 });
        // Treppen zwischen den Blöcken: je Reihe eine halbe Stufe
        for (const q of AISLES) { const w = 0.27 / r; if (i) arcSlab(b, m.marble, { r0: r - 0.24, r1: r + 0.01, y0: y - RISE - 0.02, y1: y - RISE / 2, a0: s * q - w, a1: s * q + w }, marble(i + q), { bev: 0.012 }); else arcSlab(b, m.marble, { r0: r - 0.22, r1: r + 0.01, y0: 0, y1: y / 2 + 0.05, a0: s * q - w, a1: s * q + w }, marble(q), { bev: 0.012 }); }
        // Sitzkissen
        if (!b.far) { const n = Math.floor(((a1 - a0) * r) / 0.5); for (let k = 0; k < n; k++) { const id = i * 60 + k * 3 + s * 700, q = lerp(a0, a1, (k + 0.5) / n); if (hash01(id) > 0.36 || AISLES.some((e) => Math.abs(Math.abs(q) - e) < 0.45 / r)) continue; b.within(frame(pol(q, r + 0.18, y + 0.035), q + (hash01(id + 1) - 0.5) * 0.3), () => b.blob(m.marble, v3(0, 0, 0), 0.19, 0.05, 0.15, pick([RED, 0x3f78b0, 0xe2a63c, 0x7f9a4a], id + 2), id, 0.55, 0.02, 12, 6)); } }
        // Wangen am Durchgang und an den Enden, stufig wie die Reihen
        b.slab(m.marble, s > 0 ? WAY - 0.16 : -WAY - 0.02, s > 0 ? WAY + 0.02 : -WAY + 0.16, 0, y + 0.1, r, r + DEPTH + (i === ROWS - 1 ? 0.68 : 0), marble(150 + i + s), { bev: 0.014 });
        b.within(frame(v3(0, 0, 0), s * ARC), () => b.slab(m.marble, -0.13, 0.13, 0, y + 0.1, r, r + DEPTH + (i === ROWS - 1 ? 0.68 : 0), marble(170 + i + s), { bev: 0.014 }));
      }
    }
    const gap = Math.asin(WAY / RW);
    for (const s of [-1, 1]) {
      const [a0, a1] = s > 0 ? [gap, ARC] : [-ARC, -gap];
      // Umgang oben und Außenmauer mit Wandpfeilern
      arcStones(b, m.marble, { r0: R1, r1: RW + 0.02, y0: TOP - 0.36, y1: TOP, a0, a1 }, 0.7, marble, 400 + s, { ends: false });
      const n = b.far ? 9 : 34;
      b.grid(m.ashlar, range(a0, a1, n), [0, WALL], (q, y) => ({ p: pol(q, RO, y), uv: [(q * RO) / 1.72, y / 1.72], c: new THREE.Color(0xffffff), s: y ? 1 : 0.86 }));
      b.grid(m.ashlar, range(a0, a1, n), [TOP - 0.1, WALL], (q, y) => ({ p: pol(q, RW, y), uv: [(q * RW) / 1.72, y / 1.72], c: new THREE.Color(0xffffff) }), { flip: true });
      arcStones(b, m.marble, { r0: RW - 0.07, r1: RO + 0.09, y0: WALL, y1: WALL + 0.13, a0: a0 - 0.012, a1: a1 + 0.02 }, 1.1, marble, 430 + s, { outer: true, bev: 0.016 });
      arcSlab(b, m.marble, { r0: RO - 0.1, r1: RO + 0.06, y0: 0, y1: 0.36, a0, a1 }, new THREE.Color(RED), { outer: true, inner: false });
      ringBand(b, m, RO + 0.006, WALL - 0.3, WALL - 0.04, BAND.palmette, 26, a0, a1);
      const N = 7;
      for (let k = 0; k <= N; k++) {
        const q = lerp(a0 + 0.03, a1 - 0.03, k / N);
        b.within(frame(pol(q, RO, 0), q), () => { b.slab(m.marble, -0.17, 0.17, 0, WALL - 0.17, -0.03, 0.1, marble(450 + k), { bev: 0.014 }); b.slab(m.marble, -0.23, 0.23, WALL - 0.17, WALL, -0.03, 0.13, marble(451 + k), { bev: 0.014, under: true }); });
        b.within(frame(pol(q, (RW + RO) / 2, WALL + 0.13), q).multiply(new THREE.Matrix4().makeScale(0.4, 0.4, 0.4)), () => palmette(b, k % 2 ? m.marble : m.gold, new THREE.Matrix4(), new THREE.Color(k % 2 ? IVORY : GOLD), 7, true));
        // zwischen den Pfeilern abwechselnd Masken und Kränze
        if (k === N) continue;
        const u = lerp(a0 + 0.03, a1 - 0.03, (k + 0.5) / N);
        b.within(frame(pol(u, RO, 0), u), () => { if (k % 2 === 0) mask(b, m, frame(v3(0, 1.75, 0.03)), 0.72, (k / 2 + (s > 0 ? 0 : 1)) % 2 < 1, k % 4 ? 0xf0c896 : IVORY, k % 4 ? 0x5a3a2a : 0xb8602e); else garland(b, m, v3(-0.62, 2.3, 0.06), v3(0.62, 2.3, 0.06), 0.42, v3(0, 0, 1), 460 + k * 9 + s); });
      }
      // Ehrensessel am Tanzplatz
      for (const q of [0.52, 0.78, 1.12, 1.38]) b.within(frame(pol(s * q, 2.72, 0), s * q + Math.PI), () => {
        const c = marble(480 + q * 9);
        b.slab(m.marble, -0.27, 0.27, 0, 0.42, -0.2, 0.24, c, { bev: 0.02 }); b.slab(m.marble, -0.27, 0.27, 0.42, 0.98, -0.24, -0.13, c, { bev: 0.03 });
        for (const e of [-1, 1]) { b.slab(m.marble, e * 0.27 - 0.05, e * 0.27 + 0.05, 0, 0.64, -0.2, 0.22, c, { bev: 0.025 }); b.blob(m.gold, v3(e * 0.27, 0.65, 0.2), 0.05, 0.04, 0.05, new THREE.Color(GOLD), 1, 1, 0, 8, 5); }
        b.blob(m.marble, v3(0, 0.45, 0.03), 0.21, 0.05, 0.18, new THREE.Color(RED), 3, 0.5, 0, 12, 6);
      });
    }
    // Tanzplatz: Kreis aus Platten mit blauem und rotem Ring, in der Mitte der Altar
    roundPaving(b, m, 0.02, 2.42, 0.1, 0.4, 500, (r, s) => (r > 2.0 && r < 2.3 ? shade(0x5c93bd, s, 0.08) : r > 0.8 && r < 1.2 ? shade(0xcf6a4c, s, 0.08) : pick(PAVING, s)));
    b.lathe(m.marble, [[0.4, 0.05], [0.4, 0.2], [0.3, 0.22], [0.26, 0.28], [0.25, 0.68], [0.34, 0.74], [0.34, 0.84], [0.001, 0.84]], 28, () => marble(510));
    ringBand(b, m, 0.262, 0.36, 0.52, BAND.meander, 12);
    bowl(b, m.bronze, v3(0, 0.84, 0), 0.26, new THREE.Color(BRONZE));
  });
}

/** Tor im Durchgang: zwei Pfeiler, Sturz mit Schrift, darauf die beiden Masken. */
function buildGate(a: Antik, t: UrzeitBuilder) {
  const { b, m } = a, z = C.z + RO - 0.12, H = 2.85, X = WAY + 0.24;
  for (const s of [-1, 1]) {
    b.slab(m.marble, s * X - 0.25, s * X + 0.25, 0, 0.22, z - 0.27, z + 0.27, marble(520 + s), { bev: 0.018 });
    b.slab(m.marble, s * X - 0.2, s * X + 0.2, 0.22, H - 0.16, z - 0.21, z + 0.21, marble(522 + s), { bev: 0.014 });
    b.slab(m.marble, s * X - 0.27, s * X + 0.27, H - 0.16, H, z - 0.27, z + 0.27, marble(524 + s), { bev: 0.016, under: true });
    b.band(m.paint, v3(s * X - 0.2, H - 0.42, z + 0.214), v3(s * X + 0.2, H - 0.42, z + 0.214), v3(s * X + 0.2, H - 0.2, z + 0.214), v3(s * X - 0.2, H - 0.2, z + 0.214), BAND.olive, 2);
  }
  b.slab(m.marble, -X - 0.24, X + 0.24, H, H + 0.44, z - 0.22, z + 0.22, new THREE.Color(0x2f6fae), { bev: 0.012, under: true });
  b.slab(m.marble, -X - 0.36, X + 0.36, H + 0.44, H + 0.56, z - 0.33, z + 0.33, marble(530), { bev: 0.018, under: true });
  b.band(m.paint, v3(-X - 0.35, H + 0.455, z + 0.334), v3(X + 0.35, H + 0.455, z + 0.334), v3(X + 0.35, H + 0.55, z + 0.334), v3(-X - 0.35, H + 0.55, z + 0.334), BAND.leaf, 28);
  letters(t, 'ΘΕΑΤΡΟΝ', 0.24, (x, y) => v3(x, H + 0.1 + y, z + 0.226), () => v3(0, 0, 1), GOLD);
  for (const s of [-1, 1]) mask(b, m, frame(v3(s * 0.42, H + 0.98, z), s * 0.18, -0.06), 0.86, s < 0, s < 0 ? IVORY : 0xf3cfa0, s < 0 ? 0xb8602e : 0x6a4632);
}

// ── Bühnenhaus ──────────────────────────────────────

function buildStage(a: Antik) {
  const { b, m } = a, S = ST, K = SK, y1 = S.y + K.H, zc = (K.z0 + K.z1) / 2, hz = (K.z1 - K.z0) / 2;
  // Bühne aus Bohlen, vorn kleine Säulen und bemalte Tafeln
  const n = b.far ? 5 : 16;
  for (let i = 0; i < n; i++) { const z0 = lerp(S.z0, S.z1 + 0.06, i / n), z1 = lerp(S.z0, S.z1 + 0.06, (i + 1) / n); b.slab(m.wood, -S.x, S.x, S.y - 0.09, S.y - hash01(i) * 0.006, z0 + 0.005, z1 - 0.005, shade(0xc79862, i, 0.1), { bev: 0.008, tile: 0.9, under: i === n - 1 }); }
  b.slab(m.marble, -S.x + 0.04, S.x - 0.04, 0, S.y - 0.1, S.z0, S.z1 - 0.06, new THREE.Color(0xb8a98a), { bev: 0 });
  // Schlitze im Boden, aus denen die Wellen steigen
  for (const z of WAVES) b.slab(m.wood, -2.02, 2.02, S.y - 0.02, S.y + 0.004, z - 0.05, z + 0.05, new THREE.Color(0x3a2a20), { bev: 0 });
  for (let i = 0; i <= 8; i++) { const x = lerp(-S.x + 0.12, S.x - 0.12, i / 8); column(b, m, x, S.z1 - 0.02, 0, S.y - 0.09, 0.075, 540 + i, 10); }
  for (let i = 0; i < 8; i++) { const x0 = lerp(-S.x + 0.12, S.x - 0.12, i / 8) + 0.12, x1 = x0 + 0.56, z = S.z1 - 0.055; b.quad(m.marble, v3(x0, 0.08, z), v3(x1, 0.08, z), v3(x1, 0.8, z), v3(x0, 0.8, z), new THREE.Color([0xb8402e, 0x2f72b4][i % 2]), 1.6); if (!b.far) b.within(frame(v3((x0 + x1) / 2, 0.44, z + 0.005), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.17, 0], [0.17, 0.02], [0.1, 0.035], [0.05, 0.02], [0.001, 0.05]], 16, () => shade(GOLD, i, 0.07))); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.slab(m.marble, s * (S.x + 0.02 + (2 - i) * 0.26) + (s > 0 ? 0 : -0.27), s * (S.x + 0.02 + (2 - i) * 0.26) + (s > 0 ? 0.27 : 0), 0, (S.y * (i + 1)) / 4, S.z0 + 0.15, S.z0 + 1.0, marble(560 + i), { bev: 0.014 });
  // Haus: Quaderwände, Schauwand mit drei Türen und Säulen
  b.within(frame(v3(0, 0, K.z1)), () => {
    stoneWall(a, K.x * 2, y1, [{ x: 0, y: S.y, w: 1.25, h: 2.0, door: true }, ...[-1, 1].map((s) => ({ x: s * 1.85, y: S.y, w: 0.8, h: 1.7, door: true }))], 31);
    for (const [x0, x1] of [[-1.32, -0.76], [0.76, 1.32]]) { b.quad(m.marble, v3(x0, S.y + 0.1, 0.006), v3(x1, S.y + 0.1, 0.006), v3(x1, S.y + 2.1, 0.006), v3(x0, S.y + 2.1, 0.006), new THREE.Color(0xb8402e), 1.6); }
    b.band(m.paint, v3(-K.x, y1 - 0.36, 0.01), v3(K.x, y1 - 0.36, 0.01), v3(K.x, y1 - 0.08, 0.01), v3(-K.x, y1 - 0.08, 0.01), BAND.olive, 16);
  });
  for (const x of [-2.55, -1.04, 1.04, 2.55]) { b.slab(m.marble, x - 0.2, x + 0.2, S.y, S.y + 0.16, K.z1 + 0.02, K.z1 + 0.42, marble(570 + x), { bev: 0.014 }); column(b, m, x, K.z1 + 0.22, S.y + 0.16, 2.12, 0.13, 571 + x, 14); }
  b.slab(m.marble, -2.8, 2.8, S.y + 2.28, S.y + 2.44, K.z1, K.z1 + 0.44, marble(580), { bev: 0.014, under: true });
  b.band(m.paint, v3(-2.8, S.y + 2.29, K.z1 + 0.445), v3(2.8, S.y + 2.29, K.z1 + 0.445), v3(2.8, S.y + 2.425, K.z1 + 0.445), v3(-2.8, S.y + 2.425, K.z1 + 0.445), BAND.meander, 40);
  b.within(frame(v3(0, 0, K.z0), Math.PI), () => {
    stoneWall(a, K.x * 2, y1, [{ x: 0, y: 0.02, w: 1.1, h: 2.1, door: true }, ...[-1, 1].map((s) => ({ x: s * 2.3, y: 1.7, w: 0.8, h: 1.1 }))], 33);
    b.slab(m.marble, -K.x, -0.75, 0, 0.36, -0.02, 0.06, new THREE.Color(RED), { bev: 0.01 }); b.slab(m.marble, 0.75, K.x, 0, 0.36, -0.02, 0.06, new THREE.Color(RED), { bev: 0.01 });
    for (const x of [-3.85, -1.15, 1.15, 3.85]) { b.slab(m.marble, x - 0.15, x + 0.15, 0, y1 - 0.16, -0.02, 0.08, marble(590 + x), { bev: 0.014 }); b.slab(m.marble, x - 0.2, x + 0.2, y1 - 0.16, y1, -0.02, 0.11, marble(591 + x), { bev: 0.014, under: true }); }
  });
  for (const s of [-1, 1]) b.within(frame(v3(s * K.x, 0, zc), (s * Math.PI) / 2), () => stoneWall(a, hz * 2, y1, [{ x: 0, y: 1.8, w: 0.6, h: 0.9 }], 35 + s));
  b.within(frame(v3(0, 0, zc), Math.PI / 2), () => crown(b, m, { x: 0, z: 0, hx: hz + 0.04, hz: K.x + 0.04, y: y1, k: 0.46, axesX: axes(hz - 0.1, 3), axesZ: axes(K.x - 0.12, 9), slope: 0.42, seed: 41, tile: 0.55, relief: () => mask(b, m, frame(v3(0, 0.34, 0.06)), 0.5, true) }));
}
const WAVES = [-2.93, -3.33, -3.73];

/** Mast und Gegenlager des Krans hinter dem Haus. */
function buildCrane(a: Antik) {
  const { b, m } = a, c = CRANE, foot = (x: number, z: number) => b.beam(m.wood, v3(c.x + x, 0, c.z + z), v3(c.x, 2.7, c.z), 0.12, 0.12, shade(OAK, x + z, 0.06), { bevel: 0.15 });
  b.slab(m.marble, c.x - 0.35, c.x + 0.35, 0, 0.2, c.z - 0.32, c.z + 0.32, marble(600), { bev: 0.02 });
  b.block(m.wood, c.x, c.y / 2 + 0.05, c.z, 0.2, c.y - 0.1, 0.2, shade(OAK, 3, 0.05), 'y', 0.14);
  foot(-0.95, -0.1); foot(0.75, -0.1); foot(-0.1, -0.62);
  for (const y of [1.2, 3.4, 5.4]) b.block(m.bronze, c.x, y, c.z, 0.23, 0.1, 0.23, new THREE.Color(BRONZE), 'y', 0.12);
}

// ── Kulissen und Figuren ────────────────────────────

/** Gemälde auf einer Kulissenseite, Mitte unten im Ursprung, Blick nach +Z: Meer, Himmel, Hain mit Tempel. */
function painting(a: Antik, kind: number, w: number, h: number) {
  const { b, m } = a, W = w / 2, rect = (x0: number, x1: number, y0: number, y1: number, z: number, c: number) => b.quad(m.wood, v3(x0, y0, z), v3(x1, y0, z), v3(x1, y1, z), v3(x0, y1, z), new THREE.Color(c), 0.9);
  const shape = (p: Array<[number, number]>, z: number, c: number) => { if (!b.far) cutout(b, m.wood, p, 0.004, new THREE.Color(c), z); };
  const hill = (y: number, am: number, f: number, z: number, c: number) => shape([[-W, 0], [W, 0], ...range(W, -W, 14).map((x): [number, number] => [x, y + Math.sin(x * f + c) * am])], z, c);
  if (kind === 0) {
    rect(-W, W, 0, h, 0, 0x8fc6de); rect(-W, W, 0, h * 0.46, 0.002, 0x2f7fb0);
    shape(smooth([[-0.34, 0.92], [-0.18, 1.2], [0.02, 1.1], [0.16, 1.34], [0.32, 0.92]], 24), 0.004, 0x9a8f6a);
    for (let k = 0; k < 4; k++) hill(0.2 + (3 - k) * 0.17, 0.035, 14, 0.006 + k * 0.004, [0x3a8fbe, 0x2873a6, 0x4aa3c8, 0x1f6496][k]);
    shape(smooth([[-0.3, 1.62], [-0.12, 1.74], [0.08, 1.68], [0.24, 1.6], [0, 1.54]], 20), 0.004, 0xf6f4ea);
  } else if (kind === 1) {
    rect(-W, W, 0, h, 0, 0xf6c66a); rect(-W, W, h * 0.6, h, 0.002, 0x5fa6d6);
    if (!b.far) for (let k = 0; k < 14; k++) { const q = (k / 14) * TAU, d = (r: number, e: number): [number, number] => [Math.sin(q + e) * r, 1.05 + Math.cos(q + e) * r]; shape([d(0.24, -0.1), d(0.24, 0.1), d(k % 2 ? 0.44 : 0.52, 0)], 0.006, 0xe8762e); }
    shape(range(0, TAU, 20).slice(0, 20).map((q): [number, number] => [Math.sin(q) * 0.22, 1.05 + Math.cos(q) * 0.22]), 0.01, 0xfff0a8);
    for (const [x, y] of [[-0.25, 1.75], [0.24, 1.62], [0.1, 0.42], [-0.22, 0.3]]) shape(smooth([[x - 0.24, y], [x - 0.1, y + 0.1], [x + 0.06, y + 0.07], [x + 0.22, y], [x, y - 0.05]], 18), 0.012, 0xfbf6ea);
  } else {
    rect(-W, W, 0, h, 0, 0xbfe0e6); hill(0.75, 0.08, 5, 0.003, 0x8bb06a); hill(0.42, 0.05, 7, 0.006, 0x6d9a4e);
    rect(-0.2, 0.2, 0.62, 1.0, 0.009, 0xf6efe0); shape([[-0.26, 1.0], [0.26, 1.0], [0, 1.18]], 0.012, 0xc8553a);
    if (!b.far) for (const x of [-0.14, -0.045, 0.045, 0.14]) rect(x - 0.018, x + 0.018, 0.64, 0.98, 0.012, 0xb09a78);
    for (const [x, y, s] of [[-0.38, 0.3, 1], [0.38, 0.24, 1.1], [-0.3, 0.06, 0.8]]) shape(smooth([[x, y], [x + 0.1 * s, y + 0.3 * s], [x, y + 0.95 * s], [x - 0.1 * s, y + 0.3 * s]], 18), 0.015, 0x3f7440);
  }
}
/** Dreiseitige Kulisse auf ihrem Zapfen. */
function periaktos(a: Antik) {
  const { b, m } = a, r = PR, side = r * Math.sqrt(3), d = r / 2, y0 = 0.16, gold = new THREE.Color(GOLD);
  b.lathe(m.wood, [[r * 0.92, 0.02], [r * 0.92, 0.1], [0.001, 0.1]], 24, () => shade(OAK, 1)); b.lathe(m.bronze, [[0.09, 0.1], [0.09, y0]], 10, () => new THREE.Color(BRONZE));
  for (let k = 0; k < 3; k++) b.within(frame(v3(0, y0, 0), -(k * TAU) / 3), () => {
    b.within(frame(v3(0, 0, d)), () => painting(a, k, side, PHT));
    for (const y of [0.03, PHT - 0.03]) b.block(m.wood, 0, y, d + 0.02, side, 0.07, 0.05, shade(RED, k + y, 0.05), 'x', 0.1);
    b.within(frame(v3(0, 0, 0), Math.PI / 3), () => b.block(m.gold, 0, PHT / 2, r - 0.01, 0.07, PHT + 0.04, 0.07, gold, 'y', 0.2));
  });
  const at = (k: number) => pol((k * TAU) / 3 + Math.PI / 3, r, y0 + PHT); b.tri(m.wood, at(0), at(1), at(2), shade(OAK, 5));
  b.lathe(m.gold, [[0.1, y0 + PHT], [0.06, y0 + PHT + 0.06], [0.1, y0 + PHT + 0.14], [0.001, y0 + PHT + 0.26]], 14, () => gold);
}
/** Reihe gemalter Wellen als Brett. */
function waveBoard(a: Antik, k: number) {
  const { b, m } = a, n = b.far ? 20 : 60, tone = [0x4ba6cc, 0x2f86b8, 0x226a9c][k], W = 1.98, top = (x: number) => 0.4 + k * 0.07 + 0.075 * Math.pow(Math.abs(Math.sin(x * 4.4 + k * 1.3)), 0.7) * 1.6 - 0.05;
  cutout(b, m.wood, [[-W, -0.45], [W, -0.45], ...range(W, -W, n).map((x): [number, number] => [x, top(x)])], 0.035, new THREE.Color(tone));
  if (b.far) return;
  // Schaumkrone als helles Band
  for (let i = 0; i < n; i++) { const x0 = lerp(-W, W, i / n), x1 = lerp(-W, W, (i + 1) / n); b.quad(m.wood, v3(x0, top(x0) - 0.06, 0.02), v3(x1, top(x1) - 0.06, 0.02), v3(x1, top(x1), 0.02), v3(x0, top(x0), 0.02), new THREE.Color(0xf4f8f4), 0.9); b.quad(m.wood, v3(x0, top(x0) - 0.2, 0.02), v3(x1, top(x1) - 0.2, 0.02), v3(x1, top(x1) - 0.17, 0.02), v3(x0, top(x0) - 0.17, 0.02), new THREE.Color(0x9fd4e4), 0.9); }
}
function dolphin(a: Antik) {
  const { b, m } = a, s = 0.8, p = (b.far ? DOLPHIN.filter((_, i) => i % 2 === 0) : smooth(DOLPHIN, 46)).map(([x, y]): [number, number] => [x * s, y * s]);
  cutout(b, m.wood, p, 0.045, (x, y) => new THREE.Color(y > 0.05 + x * -0.16 ? 0x35689a : 0xdfeaf0));
  if (!b.far) for (const f of [-1, 1]) b.blob(m.gold, v3(-0.35, 0.08, f * 0.026), 0.02, 0.02, 0.008, new THREE.Color(0x201a18), 1, 1, 0, 8, 4);
}
function ship(a: Antik) {
  const { b, m } = a, hull: Array<[number, number]> = [[-0.62, 0.34], [-0.5, 0.08], [-0.3, -0.06], [0.36, -0.06], [0.5, 0.06], [0.7, 0.08], [0.56, 0.18], [0.5, 0.3], [0.2, 0.2], [-0.3, 0.2], [-0.48, 0.32], [-0.54, 0.56], [-0.7, 0.62]];
  cutout(b, m.wood, b.far ? hull : smooth(hull, 44), 0.07, (_x, y) => new THREE.Color(y > 0.13 ? 0xb8402e : 0x7a4a30));
  b.beam(m.wood, v3(0, 0.1, 0), v3(0, 1.02, 0), 0.035, 0.035, shade(OAK, 2), { bevel: 0.2 });
  b.grid(m.wood, range(-0.42, 0.42, b.far ? 2 : 10), range(0, 1, b.far ? 1 : 6), (x, k) => ({ p: v3(x * (1 - k * 0.1), 0.36 + k * 0.58, 0.03 + 0.09 * Math.sin(k * Math.PI) * (1 - (x / 0.42) ** 2)), uv: [x, k], c: new THREE.Color(Math.abs(Math.round(x / 0.168)) % 2 ? RED : IVORY) }));
  b.grid(m.wood, range(-0.42, 0.42, b.far ? 2 : 10), range(0, 1, b.far ? 1 : 6), (x, k) => ({ p: v3(x * (1 - k * 0.1), 0.36 + k * 0.58, 0.026 + 0.09 * Math.sin(k * Math.PI) * (1 - (x / 0.42) ** 2)), uv: [x, k], c: new THREE.Color(IVORY) }), { flip: true });
  b.block(m.wood, 0, 0.95, 0.02, 0.9, 0.035, 0.035, shade(OAK, 4), 'x', 0.2);
  if (b.far) return;
  b.blob(m.marble, v3(0.5, 0.17, 0.04), 0.05, 0.035, 0.012, new THREE.Color(IVORY), 1, 1, 0, 10, 5); b.blob(m.marble, v3(0.5, 0.17, 0.052), 0.018, 0.02, 0.008, new THREE.Color(0x221a18), 1, 1, 0, 8, 4);
  for (let k = 0; k < 6; k++) b.beam(m.wood, v3(-0.32 + k * 0.12, 0.1, 0.04), v3(-0.42 + k * 0.12, -0.2, 0.12), 0.018, 0.018, shade(0xe0b878, k), { bevel: 0.2 });
}
/** Sonnenwagen: zwei weiße Pferde, goldener Wagenkorb, dahinter die Sonnenscheibe; hängt am Ursprung. */
function sunChariot(a: Antik) {
  const { b, m } = a, gold = new THREE.Color(GOLD);
  for (const s of [-1, 1]) {
    b.within(frame(v3(s * 0.24, -1.05, 0.42), s * 0.1), () => horse(b, m, 0.6, new THREE.Color(0xfaf4ea), new THREE.Color(0xe8b04a), RED, m.marble, 3 + s));
    b.beam(m.gold, v3(s * 0.12, -1.05, 0.2), v3(s * 0.08, -1.05, -0.3), 0.03, 0.03, gold);
    b.within(frame(v3(s * 0.3, -1.22, -0.42), 0, 0, Math.PI / 2), () => { b.lathe(m.gold, [[0.17, -0.02], [0.21, -0.02], [0.21, 0.02], [0.17, 0.02], [0.17, -0.02]], 20, () => gold); for (let k = 0; k < 6; k++) b.beam(m.gold, v3(0, 0, 0), pol((k / 6) * TAU, 0.18, 0), 0.025, 0.02, gold, { bevel: 0 }); });
  }
  b.grid(m.gold, range(-2.2, 2.2, b.far ? 6 : 18), [0, 0.8, 1], (q, k) => ({ p: v3(Math.sin(q) * 0.25, -1.16 + k * (0.34 + 0.1 * Math.cos(q)), -0.42 + Math.cos(q) * 0.2), uv: [q, k], c: k > 0.7 ? gold : new THREE.Color(BLUE) }));
  b.grid(m.gold, range(-2.2, 2.2, b.far ? 6 : 18), [0, 1], (q, k) => ({ p: v3(Math.sin(q) * 0.24, -1.16 + k * (0.34 + 0.1 * Math.cos(q)), -0.42 + Math.cos(q) * 0.19), uv: [q, k], c: gold }), { flip: true });
  // Aufhängung
  for (const s of [-1, 1]) { b.beam(m.bronze, v3(0, 0, 0), v3(s * 0.24, -0.82, 0.42), 0.016, 0.016, new THREE.Color(BRONZE), { bevel: 0 }); b.beam(m.bronze, v3(0, 0, 0), v3(s * 0.22, -0.8, -0.45), 0.016, 0.016, new THREE.Color(BRONZE), { bevel: 0 }); }
}
function sunDisc(a: Antik) {
  const { b, m } = a, gold = new THREE.Color(GOLD);
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.innerGold, [[0.001, -0.03], [0.36, -0.03], [0.36, 0.02], [0.3, 0.05], [0.27, 0.03], [0.001, 0.07]], 32, () => gold));
  for (let k = 0; k < 16; k++) { const q = (k / 16) * TAU, d = v3(Math.sin(q), Math.cos(q), 0); b.beam(m.innerGold, d.clone().multiplyScalar(0.34), d.clone().multiplyScalar(k % 2 ? 0.52 : 0.64), 0.09, 0.03, k % 2 ? new THREE.Color(0xf08a3a) : gold, { up: v3(0, 0, 1), w1: 0.008, bevel: 0 }); }
}

const tipAt = (t: number): V => { const q = boomAngle(t); return v3(CRANE.x + Math.cos(q) * BOOM, CRANE.y - 0.05, CRANE.z - Math.sin(q) * BOOM); };
const sway = (t: number) => 0.06 * Math.sin(t * 1.7);
const S: AntikYard = {
  key: 'theater-1', distance: 65,
  fires: [{ at: C.clone().setY(0.92), r: 0.15, h: 0.45, light: 5 }],
  flags: [0.62, 1.42].flatMap((q, i) => [-1, 1].map((s) => ({ at: pol(s * q, RW - 0.12, TOP).add(C), top: 2.35, len: 1.15, h: 0.42, dir: s as 1 | -1, color: i ? 0x2f72b4 : RED }))),
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, () => 0.86, 0.8);
    paving(a.b, a.m, -WAY + 0.17, WAY - 0.17, 2.95, 7.25, 0.5, 0.1, 300);
    buildSeats(a); buildGate(a, t); buildStage(a); buildCrane(a);
    dressYard(t, R, rim, 60, 100, (x, z) => Math.hypot(x, z - C.z) > RO + 0.15 && Math.abs(x) > 1 || (z < -0.6 && Math.abs(x) > 4.6));
  },
  moving: [
    ...[-1, 1].map((s) => ({ name: `kulisse${s}`, at: v3(s * PERI.x, PERI.y, PERI.z), ry: -s * 0.35, build: (_t: UrzeitBuilder, a: Antik) => periaktos(a), move: (o: THREE.Object3D, t: number) => { o.rotation.y = (scene(cycle(t, SHOW)) * TAU) / 3; } })),
    ...WAVES.map((z, k) => ({ name: `welle${k}`, at: v3(0, ST.y, z), build: (_t: UrzeitBuilder, a: Antik) => waveBoard(a, k), move: (o: THREE.Object3D, t: number) => { const e = sea(cycle(t, SHOW)); o.position.set(0.16 * Math.sin(t * 1.5 + k * 2.1), -0.68 * (1 - e) + 0.05 * Math.sin(t * 2.1 + k * 1.7) * e, 0); } })),
    ...[0, 1, 2].map((k) => ({
      name: `delfin${k}`, at: v3([-1.0, 0.75, 0.0][k], ST.y, [-3.13, -3.13, -3.53][k]),
      build: (_t: UrzeitBuilder, a: Antik) => dolphin(a),
      move: (o: THREE.Object3D, t: number) => {
        // Sprung im Bogen nach links, dann unter Wasser zurück
        const T = 3.4, on = sea(cycle(t, SHOW)), q = cycle(t, T, k * 1.27) / T, j = Math.min(1, q / 0.42);
        o.position.set(lerp(0.62, -0.62, j), q < 0.42 ? -0.35 + 4 * 1.4 * j * (1 - j) - 0.85 * (1 - on) : -0.75, 0);
        o.visible = on > 0.6 && q < 0.42;
        o.rotation.z = lerp(-0.95, 0.95, j);
      },
    })),
    { name: 'schiff', at: v3(0, ST.y + 0.52, -4.02), build: (_t, a) => a.b.within(new THREE.Matrix4().makeScale(1.25, 1.25, 1), () => ship(a)), move: (o, t) => { const c = cycle(t, SHOW), e = sea(c); o.position.set(sail(c) * 2.85, -1.85 * (1 - e) + 0.05 * Math.sin(t * 2.3), 0); o.rotation.z = 0.06 * Math.sin(t * 1.9); o.visible = e > 0.03; } },
    {
      name: 'kranarm', at: CRANE,
      build: (_t, a) => {
        const { b, m } = a;
        b.beam(m.wood, v3(-1.25, 0.02, 0), v3(BOOM + 0.12, 0.02, 0), 0.15, 0.2, shade(OAK, 8, 0.04), { w1: 0.1, h1: 0.12, bevel: 0.14 });
        b.lathe(m.bronze, [[0.16, -0.2], [0.17, -0.1], [0.1, -0.08], [0.1, 0.2], [0.001, 0.24]], 16, () => new THREE.Color(BRONZE));
        b.beam(m.wood, v3(0, 0.1, 0), v3(0, 0.72, 0), 0.1, 0.1, shade(OAK, 9)); for (const x of [-1.2, BOOM - 0.1]) b.beam(m.bronze, v3(0, 0.7, 0), v3(x, 0.1, 0), 0.025, 0.025, new THREE.Color(BRONZE), { bevel: 0 });
        b.slab(m.marble, -1.52, -1.02, -0.42, 0.0, -0.22, 0.22, marble(610), { bev: 0.03, under: true });
        b.within(frame(v3(BOOM, -0.05, 0), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.04], [0.12, -0.04], [0.09, 0], [0.12, 0.04], [0.001, 0.04]], 16, () => shade(RED, 1)));
      },
      move: (o, t) => { o.rotation.y = boomAngle(cycle(t, SHOW)); },
    },
    { name: 'kranseil', at: v3(0, 0, 0), build: (t) => t.tube(t.m.rope, [v3(0, 0, 0), v3(0, -1, 0)], t.hi ? 0.016 : 0.028, v3(0, 0, 1), new THREE.Color(0xe8c896), { sides: t.hi ? 5 : 3 }), move: (o, t) => { const c = cycle(t, SHOW); o.position.copy(tipAt(c)); o.scale.y = ropeLen(c); o.rotation.x = sway(t); } },
    { name: 'sonnenwagen', at: v3(0, 0, 0), build: (_t, a) => sunChariot(a), move: (o, t) => { const c = cycle(t, SHOW), L = ropeLen(c), q = sway(t); o.position.copy(tipAt(c)).add(v3(0, -L * Math.cos(q), -L * Math.sin(q))); o.rotation.set(q * 1.4, 0.12 * Math.sin(t * 0.8), 0); } },
    { name: 'sonne', at: v3(0, 0, 0), build: (_t, a) => sunDisc(a), move: (o, t) => { const c = cycle(t, SHOW), L = ropeLen(c), q = sway(t); o.position.copy(tipAt(c)).add(v3(0, -L * Math.cos(q) - 0.62, -L * Math.sin(q) - 0.72)); o.rotation.z = t * 0.5; } },
    ...[-1, 1].map((s) => ({ name: `maske${s}`, at: v3(s * 0.62, ST.y, -3.53), build: (_t: UrzeitBuilder, a: Antik) => { mask(a.b, a.m, frame(v3(0, 0.98, 0)), 1.0, s < 0, s < 0 ? IVORY : 0xf3cfa0, s < 0 ? 0xc8752e : 0x5a3c2c); a.b.beam(a.m.wood, v3(0, -0.4, -0.1), v3(0, 0.7, -0.1), 0.09, 0.09, shade(OAK, s + 3)); }, move: (o: THREE.Object3D, t: number) => { const e = masks(cycle(t, SHOW)); o.position.y = -1.75 * (1 - e); o.visible = e > 0.02; o.rotation.set(0.16 * Math.max(0, Math.sin(t * 2.2)) * e, 0.22 * Math.sin(t * 1.1 + s) * e, 0.1 * Math.sin(t * 2.2 + s) * e); } })),
  ],
};

export const theaterModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);
/** Theater fürs Spiel: Altarfeuer und Fahnen; die Aufführung läuft in den bewegten Teilen. */
export const buildTheater = (kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group => buildAntikYard(kit, daylight, anims, S);

