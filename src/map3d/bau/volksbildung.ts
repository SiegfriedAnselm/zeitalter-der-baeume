// Volksbildung (Epoche 4, s_schools): die Schule für alle. Links der Schulsaal mit Vorhalle und goldener Eule im Giebel, rechts eine offene
// Lesehalle, davor der Schulhof mit dem Alphabet als Bodenmosaik und Bänken unter der Platane. Am Brunnen spielt das Vogelwerk des Heron von
// Alexandria: Auf einem Bronzebaum singen vier Vögel. Dreht sich die Eule auf ihrer Säule zu ihnen um, ducken sie sich und schweigen; schaut
// sie wieder weg, fängt einer nach dem anderen von vorn an. Das Wasser läuft durch Becken und Rinne in einen Gully.
// Alles in Metern (Platz 5,5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { amphora, BAND, bench, blockRing, BLUE, BRONZE, column, GOLD, IVORY, marble, OAK, RED } from './antike';
import { antikModel, axes, buildAntikYard, crown, drainChannel, drainWater, lionHead, paving, pool, spout, stoneBasin, stoneWall, type Antik, type AntikYard } from './antikhof';
import { cycle, poolMaterial, ribbon, track, waterMaterial } from './fliessen';
import { hash01, type BauKit } from './kit';
import { letters, openScroll, owl, scrollRack } from './kultur';
import { leafTree } from './natur';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { basket, dressYard, yard, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 5.4, P = 0.36;
const rim = (a: number) => 5.05 + 0.13 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 2301) - 0.5) * 0.45;
const HALL = { x: -2.35, hx: 1.5, z0: -3.2, z1: 0.55, wall: -0.55, H: 3.0 }, STOA = { x0: -0.85, x1: 3.75, z0: -3.15, z1: -1.2, H: 2.35 };
/** Brunnen mit Bronzebaum, Säule der Eule. */
const F = v3(3.22, 0, 2.3), FR = 0.86, FH = 0.42, ROCK = 0.95, OWL = v3(1.62, 1.62, 2.75);
const DRAIN = [v3(3.22, 0.12, 3.25), v3(3.05, 0.1, 3.7), v3(2.5, 0.08, 4.2)];
const BIRDS: Array<{ a: number; r: number; y: number; c: number }> = [{ a: 0.5, r: 0.6, y: 2.02, c: 0x3f86c4 }, { a: 2.0, r: 0.56, y: 2.32, c: 0xd8552e }, { a: 3.6, r: 0.62, y: 2.08, c: 0xe8b23c }, { a: 5.1, r: 0.54, y: 2.42, c: 0x6fa84a }];
const LETTERS = ['ΑΒΓΔΕΖ', 'ΗΘΙΚΛΜ', 'ΝΞΟΠΡΣ', 'ΤΥΦΧΨΩ'], TILE = 0.46, FLOOR = v3(0.8, 0.1, 0.35);

// ── Ablauf ──────────────────────────────────────────
const ROUND = 13;
/** 0 = Eule schaut weg, 1 = sie schaut zu den Vögeln. */
const watch = (t: number) => track(t, [[6.6, 0], [7.5, 1], [10.6, 1], [11.6, 0]]);
/** Wie munter Vogel `i` ist. */
const lively = (t: number, i: number) => 1 - track(t, [[6.9 + i * 0.06, 0], [7.3 + i * 0.06, 1], [11.5 + i * 0.32, 1], [11.8 + i * 0.32, 0]]);

// ── Haus ────────────────────────────────────────────

function buildHall(a: Antik) {
  const { b, m } = a, H = HALL, zc = (H.z0 + H.z1) / 2, hz = (H.z1 - H.z0) / 2, wall = 0xf7dca0, W = H.hx * 2;
  b.within(frame(v3(H.x, 0, zc)), () => { blockRing(b, m.marble, H.hx + 0.16, hz + 0.16, 0.4, -0.05, P, 0.8, 40, marble); b.slab(m.marble, -H.hx, H.hx, 0, P - 0.01, -hz, hz, new THREE.Color(0xc9b998), { bev: 0 }); });
  paving(b, m, H.x - H.hx + 0.1, H.x + H.hx - 0.1, H.wall - 0.05, H.z1 - 0.05, 0.42, P + 0.008, 60);
  for (const [i, y] of [0.12, 0.24].entries()) b.slab(m.marble, H.x - 0.75, H.x + 0.75, 0, y, H.z1 + 0.1, H.z1 + 0.66 - i * 0.24, marble(50 + i), { bev: 0.014 });
  const base = (w: number, gaps: Array<[number, number]>) => { for (const [x0, x1] of gaps) b.quad(a.bronze.plaster, v3(x0, 0, 0.006), v3(x1, 0, 0.006), v3(x1, 0.7, 0.006), v3(x0, 0.7, 0.006), new THREE.Color(0x3f7fb4), 2.4); b.band(m.paint, v3(-w / 2, H.H - 0.34, 0.006), v3(w / 2, H.H - 0.34, 0.006), v3(w / 2, H.H - 0.1, 0.006), v3(-w / 2, H.H - 0.1, 0.006), BAND.palmette, w / 0.24); };
  // Stirnwand mit Tür, Seiten und Rückwand mit Fenstern
  b.within(frame(v3(H.x, P, H.wall)), () => { stoneWall(a, W - 0.1, H.H, [{ x: 0, y: 0.01, w: 1.15, h: 2.2, door: true }], 3, { plaster: wall }); base(W - 0.1, [[-W / 2 + 0.05, -0.7], [0.7, W / 2 - 0.05]]); });
  const D = H.wall - H.z0 - 0.05;
  for (const s of [-1, 1]) b.within(frame(v3(H.x + s * (H.hx - 0.05), P, (H.wall + H.z0 + 0.05) / 2), (s * Math.PI) / 2), () => { stoneWall(a, D, H.H, s < 0 ? [-0.62, 0.62].map((x) => ({ x, y: 1.2, w: 0.7, h: 1.0 })) : [], 5 + s, { plaster: wall }); base(D, [[-D / 2, D / 2]]); });
  b.within(frame(v3(H.x, P, H.z0 + 0.05), Math.PI), () => { stoneWall(a, W - 0.1, H.H, [-0.7, 0.7].map((x) => ({ x, y: 1.2, w: 0.7, h: 1.0 })), 8, { plaster: wall }); base(W - 0.1, [[-W / 2 + 0.05, W / 2 - 0.05]]); });
  for (const s of [-1, 1]) for (const z of [H.z0 + 0.05, H.wall]) b.slab(m.marble, H.x + s * (H.hx - 0.05) - 0.14, H.x + s * (H.hx - 0.05) + 0.14, P, P + H.H, z - 0.14, z + 0.1, marble(z + s), { bev: 0.014 });
  for (const x of axes(H.hx - 0.17, 4)) column(b, m, H.x + x, H.z1 - 0.17, P, H.H, 0.165, 70 + x * 3, 18);
  crown(b, m, { x: H.x, z: zc, hx: H.hx, hz, y: P + H.H, k: 0.56, axesX: axes(H.hx - 0.17, 4), axesZ: axes(hz - 0.17, 5), slope: 0.44, seed: 31, tile: 0.5, relief: (front) => {
    if (front) b.within(frame(v3(0, 0.02, 0.1)), () => owl(b, m, 0.92, new THREE.Color(GOLD)));
    if (b.far) return;
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) b.within(frame(v3(s * (0.5 + k * 0.14), 0.13 + (k % 2) * 0.1, 0.05), 0, 0, -s * (k % 2 ? 0.9 : 1.9)), () => b.blob(m.gold, v3(0, 0.08, 0), 0.035, 0.09, 0.02, shade(k % 3 ? 0xa9c268 : GOLD, k, 0.1), k, 1, 0, 6, 4));
  } });
}

/** Offene Lesehalle: Säulen vorn, an der Wand Regale, Tafeln und Bänke. */
function buildStoa(a: Antik, t: UrzeitBuilder) {
  const { b, m, bronze } = a, S = STOA, xc = (S.x0 + S.x1) / 2, zc = (S.z0 + S.z1) / 2, W = S.x1 - S.x0, hz = (S.z1 - S.z0) / 2, zi = S.z0 + 0.34;
  b.within(frame(v3(xc, 0, zc)), () => { blockRing(b, m.marble, W / 2 + 0.12, hz + 0.14, 0.4, -0.05, P * 0.7, 0.8, 90, marble); b.slab(m.marble, -W / 2, W / 2, 0, P * 0.7 - 0.01, -hz, hz, new THREE.Color(0xc9b998), { bev: 0 }); });
  const y = P * 0.7, H = S.H;
  paving(b, m, S.x0 + 0.1, S.x1 - 0.1, S.z0 + 0.2, S.z1 - 0.05, 0.46, y + 0.008, 110);
  b.within(frame(v3(xc, y, S.z0 + 0.05), Math.PI), () => { stoneWall(a, W, H, [-1.3, 0.1, 1.5].map((x) => ({ x, y: 1.15, w: 0.7, h: 0.8 })), 13, { plaster: 0xf7dca0, back: true }); b.quad(bronze.plaster, v3(-W / 2, 0, 0.006), v3(W / 2, 0, 0.006), v3(W / 2, 0.6, 0.006), v3(-W / 2, 0.6, 0.006), new THREE.Color(0x3f7fb4), 2.4); });
  b.within(frame(v3(S.x1 - 0.05, y, zc), Math.PI / 2), () => stoneWall(a, hz * 2 - 0.1, H, [], 15, { plaster: 0xf7dca0, back: true }));
  for (const x of range(S.x0 + 0.35, S.x1 - 0.16, 5)) column(b, m, x, S.z1 - 0.16, y, H, 0.135, 120 + x * 3, 16);
  for (const [i, x] of [-0.15, 1.35, 2.75].entries()) b.within(frame(v3(x, y + 0.02, zi)), () => scrollRack(a, 0.95, 1.7, 0.28, 4, 5, 500 + i * 30));
  for (const x of [0.6, 2.4]) { bench(b, m, frame(v3(x, y, zi + 0.85)).multiply(new THREE.Matrix4().makeScale(0.75, 0.8, 0.8)), 140 + x); if (t.hi) b.within(frame(v3(x - 0.2, y + 0.41, zi + 0.85), 0.2), () => openScroll(t, a, 0.4, 0.24, 7 + x)); }
  b.within(frame(v3(xc, 0, zc), Math.PI / 2), () => crown(b, m, { x: 0, z: 0, hx: hz, hz: W / 2, y: y + H, k: 0.46, axesX: [-hz + 0.16, 0, hz - 0.16], axesZ: axes(W / 2 - 0.16, 7), slope: 0.4, seed: 51, sides: ['front', 'left', 'right'], gables: [1], tile: 0.5 }));
}

// ── Schulhof ────────────────────────────────────────

/** Schreibtafel aus Holz mit Wachs: zwei Flügel, Mitte im Ursprung, liegt flach. */
function waxTablet(a: Antik, t: UrzeitBuilder, at: V, ry: number, seed: number) {
  const { b, m } = a;
  b.within(frame(at, ry), () => { for (const s of [-1, 1]) b.within(frame(v3(s * 0.08, 0, 0), 0, 0, s * 0.12), () => { b.slab(m.wood, -0.075, 0.075, 0, 0.018, -0.11, 0.11, shade(OAK, seed + s), { bev: 0.004 }); b.quad(m.wood, v3(-0.06, 0.0195, 0.095), v3(0.06, 0.0195, 0.095), v3(0.06, 0.0195, -0.095), v3(-0.06, 0.0195, -0.095), new THREE.Color(0x8a3a2a)); }); });
  void t;
}

function buildCourt(a: Antik, t: UrzeitBuilder) {
  const { b, m } = a, up = () => v3(0, 1, 0);
  // Alphabet als Bodenmosaik: eine Platte je Buchstabe
  const nx = 6, nz = 4, x0 = FLOOR.x - (nx * TILE) / 2, z0 = FLOOR.z - (nz * TILE) / 2, tone = [0x3f7fb4, 0xf3e6c8, 0xc8583a, 0xf3e6c8];
  b.slab(m.marble, x0 - 0.16, x0 + nx * TILE + 0.16, 0, FLOOR.y - 0.012, z0 - 0.16, z0 + nz * TILE + 0.16, marble(160), { bev: 0.02 });
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const c = tone[(i + j * 2 + (j % 2)) % 4], x = x0 + i * TILE, z = z0 + j * TILE;
    b.slab(m.marble, x + 0.012, x + TILE - 0.012, FLOOR.y - 0.05, FLOOR.y + 0.012, z + 0.012, z + TILE - 0.012, shade(c, i + j * 9, 0.06), { bev: 0.008 });
    letters(t, LETTERS[j][i], 0.28, (u, v) => v3(x + TILE / 2 + u, FLOOR.y + 0.0155, z + TILE / 2 + 0.14 - v), up, c === 0xf3e6c8 ? 0x2c5f94 : 0xfaf1da, { w: 0.14 });
  }
  // Weg zum Tor und zur Lesehalle
  paving(b, m, -0.55, 0.65, 2.1, 5.0, 0.46, 0.1, 200, (x, z) => Math.hypot(x, z) < 5.0);
  // Unterricht unter der Platane: zwei Bankreihen im Bogen, davor Tafel und Lehrstuhl
  const T = v3(-3.35, 0, 1.55);
  leafTree(t, v3(-4.0, 0, 1.75), 4.1, 1.15, 31, { tones: [0x8fb04a, 0x779c40, 0xa8bf58, 0x688e3c], leaves: 1500 });
  for (const [k, [ang, r]] of ([[0.55, 1.75], [1.15, 1.75], [0.35, 2.55], [0.8, 2.6]] as const).entries()) {
    const p = pol(ang, r, 0).add(T);
    b.within(frame(p, ang), () => {
      bench(b, m, new THREE.Matrix4().makeScale(0.56, 0.78, 0.8), 210 + k);
      waxTablet(a, t, v3(-0.2, 0.4, 0), 0.3, 220 + k); if (k % 2) waxTablet(a, t, v3(0.22, 0.4, 0.02), -0.4, 230 + k);
    });
  }
  b.within(frame(v3(T.x + 0.05, 0, T.z + 0.02), 0.85), () => {
    // Tafel auf der Staffelei: Dreieck, Kreis und Quadrat
    for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.42, 0, 0.1), v3(s * 0.3, 1.75, -0.08), 0.05, 0.05, shade(OAK, s + 4), { bevel: 0.15 });
    b.beam(m.wood, v3(0, 0, -0.55), v3(0, 1.7, -0.1), 0.05, 0.05, shade(OAK, 6), { bevel: 0.15 });
    b.within(frame(v3(0, 0.72, 0.08), 0, -0.1), () => {
      b.slab(m.wood, -0.58, 0.58, 0, 0.86, -0.02, 0.025, shade(OAK, 7), { bev: 0.01, under: true }); b.quad(m.wood, v3(-0.52, 0.06, 0.028), v3(0.52, 0.06, 0.028), v3(0.52, 0.8, 0.028), v3(-0.52, 0.8, 0.028), new THREE.Color(0xf6ead0));
      if (b.far) return;
      const line = (p: Array<[number, number]>, c: number) => p.slice(1).forEach(([x, y], i) => b.beam(m.wood, v3(p[i][0], p[i][1], 0.031), v3(x, y, 0.031), 0.018, 0.006, new THREE.Color(c), { up: v3(0, 0, 1), bevel: 0 }));
      line([[-0.44, 0.44], [-0.28, 0.74], [-0.12, 0.44], [-0.44, 0.44]], 0xb8402e); line(range(0, TAU, 18).map((q): [number, number] => [0.1 + Math.sin(q) * 0.15, 0.59 + Math.cos(q) * 0.15]), 0x2f6fae); line([[0.29, 0.48], [0.29, 0.69], [0.5, 0.69], [0.5, 0.48], [0.29, 0.48]], 0x5f8a3a);
      letters(t, 'ΑΒΓ', 0.2, (x, y) => v3(x, 0.14 + y, 0.031), () => v3(0, 0, 1), 0x3a2c24);
    });
  });
  // Rechenbrett mit bunten Kugeln, Körbe voller Rollen, Ball und Reifen
  b.within(frame(v3(-1.1, 0, 1.85), 0.7), () => {
    b.slab(m.marble, -0.36, 0.36, 0.44, 0.5, -0.26, 0.26, marble(240), { bev: 0.014, under: true }); for (const s of [-1, 1]) b.slab(m.marble, s * 0.24 - 0.04, s * 0.24 + 0.04, 0, 0.44, -0.18, 0.18, marble(241), { bev: 0 });
    if (!b.far) for (let r = 0; r < 5; r++) { b.block(m.bronze, 0, 0.53, -0.18 + r * 0.09, 0.62, 0.012, 0.012, new THREE.Color(BRONZE), 'x', 0); for (let k = 0; k < 8; k++) b.blob(m.marble, v3(-0.27 + k * 0.05 + (k > r + 2 ? 0.17 : 0), 0.535, -0.18 + r * 0.09), 0.024, 0.03, 0.03, shade([0xc8452e, 0x3f7fb4, 0xe8b23c, 0x6fa04a, 0xf4ecdc][r], k, 0.08), k, 1, 0, 8, 5); }
  });
  for (const [k, [x, z]] of ([[2.75, -0.7], [4.1, -0.65]] as const).entries()) b.within(frame(v3(x, 0, z)), () => { basket(t, 0.2, 0.32, 250 + k, false); if (t.hi) for (let i = 0; i < 7; i++) b.within(frame(pol(i * 0.9, i ? 0.1 : 0, 0.1), i, 0.12 * Math.cos(i), 0.12 * Math.sin(i)), () => b.lathe(a.bronze.cloth, [[0.032, 0], [0.032, 0.42 + hash01(i + k) * 0.1], [0.012, 0.42 + hash01(i + k) * 0.1]], 9, (_q, j) => shade(j === 2 ? 0x8a6a48 : 0xf2dfb4, i, 0.08))); });
  b.blob(m.clay, v3(1.35, 0.15, 3.55), 0.15, 0.15, 0.15, new THREE.Color(RED), 1, 1, 0, 14, 10);
  if (t.hi) b.within(frame(v3(-0.92, 0.36, 3.6), 0.6, 0, 0.12), () => t.tube(m.wood, range(0, TAU, 28).slice(0, 28).map((q) => v3(Math.sin(q) * 0.36, Math.cos(q) * 0.36, 0)), 0.018, v3(0, 0, 1), shade(0xe0a860, 2), { sides: 6, closed: true }));
  amphora(b, m, v3(4.05, 0, 0.35), 0.72, 260); amphora(b, m, v3(4.3, 0, 0.82), 0.5, 261);
}

/** Brunnen mit Felsen, Löwenköpfen und Bronzebaum, daneben die Säule der Eule. */
function buildFountain(a: Antik) {
  const { b, m } = a, c = new THREE.Color(BRONZE);
  b.within(frame(F), () => {
    b.lathe(m.marble, [[FR + 0.24, 0], [FR + 0.24, 0.1], [FR * 0.8, 0.11]], 32, () => marble(270));
    stoneBasin(b, m, v3(0, 0, 0), FR, FH, 271);
    b.lathe(m.marble, [[0.3, 0.1], [0.27, 0.5], [0.25, ROCK - 0.12], [0.34, ROCK - 0.06], [0.34, ROCK], [0.001, ROCK]], 22, () => marble(272), 1.4);
    b.lathe(m.marble, [[0.262, ROCK - 0.17], [0.272, ROCK - 0.13], [0.3, ROCK - 0.09]], 22, () => new THREE.Color(BLUE));
    for (let k = 0; k < 3; k++) { const q = (k / 3) * TAU + 0.45; b.within(frame(pol(q, 0.3, 0.7), q), () => lionHead(b, m.gold, v3(0, 0, 0), 0.1)); }
    // Baum: Stamm, Äste, Blätter
    b.tube(m.bronze, [v3(0, ROCK - 0.05, 0), v3(0.03, 1.3, 0.01), v3(-0.02, 1.62, 0), v3(0.01, 1.95, 0.02), v3(0, 2.35, 0)], [0.1, 0.06, 0.05, 0.035, 0.012], c, 9);
    BIRDS.forEach((q, i) => {
      const e = pol(q.a, q.r, q.y - 0.02), s = v3(0, q.y - 0.62, 0), mid = s.clone().lerp(e, 0.55).add(v3(0, -0.03, 0)), tip = e.clone().add(pol(q.a, 0.14, 0.09));
      b.tube(m.bronze, [s, mid, e, tip], [0.034, 0.026, 0.02, 0.006], c, 7);
      for (let k = 0; k < (b.far ? 4 : 13); k++) { const f = 0.3 + (k / 13) * 0.8, p = f < 1 ? mid.clone().lerp(e, (f - 0.3) / 0.7) : tip, d = v3(hash01(k + i * 20) - 0.5, hash01(k + i * 20 + 5) * 0.4 - 0.55, hash01(k + i * 20 + 9) - 0.5).normalize(); if (p.distanceTo(e) < 0.07) continue; b.within(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d)).setPosition(p), () => b.blob(m.gold, v3(0, b.far ? 0.1 : 0.07, 0), b.far ? 0.06 : 0.034, b.far ? 0.1 : 0.075, 0.012, shade(k % 3 ? 0x9fbf62 : GOLD, k + i, 0.12), k, 1, 0, 6, 4)); }
    });
    for (let k = 0; k < (b.far ? 3 : 14); k++) { const q = k * 2.4; b.within(frame(pol(q, 0.05, 2.0 + k * 0.026), q, 0.9), () => b.blob(m.gold, v3(0, 0.08, 0), 0.035, 0.085, 0.012, shade(k % 3 ? 0x9fbf62 : GOLD, k, 0.12), k, 1, 0, 6, 4)); }
  });
  b.within(frame(v3(OWL.x, 0, OWL.z)), () => { b.slab(m.marble, -0.24, 0.24, 0, 0.13, -0.24, 0.24, marble(280), { bev: 0.018 }); column(b, m, 0, 0, 0.13, OWL.y - 0.2, 0.15, 281, 16); b.lathe(m.bronze, [[0.13, OWL.y - 0.07], [0.13, OWL.y - 0.02], [0.001, OWL.y - 0.02]], 18, () => c); });
  drainChannel(b, m, DRAIN, 0.16, 285);
}

/** Vogel aus bunter Bronze, Füße im Ursprung, Blick nach +Z. */
function bird(a: Antik, color: number) {
  const { b, m } = a, c = new THREE.Color(color), light = new THREE.Color(IVORY);
  b.blob(m.gold, v3(0, 0.085, 0), 0.058, 0.06, 0.1, c, 1, 1, 0, 12, 8); b.blob(m.gold, v3(0, 0.07, 0.035), 0.046, 0.045, 0.07, light, 2, 1, 0, 10, 6);
  b.blob(m.gold, v3(0, 0.165, 0.075), 0.046, 0.046, 0.048, c, 3, 1, 0, 12, 8);
  b.tube(m.gold, [v3(0, 0.165, 0.112), v3(0, 0.16, 0.165)], [0.017, 0.002], new THREE.Color(0xf0a030), 6);
  b.beam(m.gold, v3(0, 0.09, -0.07), v3(0, 0.12, -0.24), 0.05, 0.014, c.clone().multiplyScalar(0.7), { w1: 0.075, bevel: 0 });
  if (!b.far) for (const s of [-1, 1]) { b.blob(m.marble, v3(s * 0.034, 0.178, 0.1), 0.01, 0.01, 0.01, new THREE.Color(0x1c1614), 1, 1, 0, 6, 4); b.beam(m.bronze, v3(s * 0.02, 0.04, 0), v3(s * 0.02, -0.005, 0.01), 0.009, 0.009, new THREE.Color(0xb07a3a), { bevel: 0 }); }
}

const S: AntikYard = {
  key: 'volksbildung-1', distance: 58,
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z) => 0.82 + 0.18 * smoothstep(Math.max(Math.abs(x - HALL.x) - HALL.hx, z - HALL.z1), 0.1, 0.8), 0.9);
    buildHall(a); buildStoa(a, t); buildCourt(a, t); buildFountain(a);
    dressYard(t, R, rim, 60, 80, (x, z) => !(z < 0.7 && Math.abs(x) < 4) && !(x > -0.8 && x < 2.6 && z < 2.4) && Math.abs(x) > 0.75 && Math.hypot(x - F.x, z - F.z) > 1.2 && Math.hypot(x - 2.5, z - 4.1) > 0.5);
  },
  moving: [
    { name: 'eule', at: OWL, build: (_t, a) => owl(a.b, a.m, 0.62, new THREE.Color(0xe9b454)), move: (o, t) => { const c = cycle(t, ROUND), w = watch(c); o.rotation.set(0.12 * w, lerp(-0.75, 1.84, w) + 0.12 * Math.sin(t * 1.3) * (1 - w), 0); } },
    ...BIRDS.flatMap((q, i) => {
      const at = pol(q.a, q.r, q.y).add(F), hop = (t: number) => { const e = lively(cycle(t, ROUND), i); return { e, y: 0.035 * e * Math.abs(Math.sin(t * 5.1 + i * 1.9)), nod: e * 0.34 * Math.sin(t * 7.3 + i * 2.3) - 0.12 * e + 0.32 * (1 - e) }; };
      const pose = (o: THREE.Object3D, t: number) => { const h = hop(t); o.position.y = h.y - 0.02 * (1 - h.e); o.rotation.set(h.nod, 0.35 * Math.sin(t * 1.1 + i * 2) * h.e, 0); };
      return [
        { name: `vogel${i}`, at, ry: q.a, build: (_t: UrzeitBuilder, a: Antik) => bird(a, q.c), move: pose },
        ...[-1, 1].map((s) => ({ name: `fluegel${i}${s}`, at, ry: q.a, build: (_t: UrzeitBuilder, a: Antik) => a.b.within(frame(v3(s * 0.05, 0.115, 0.01)), () => { a.b.blob(a.m.gold, v3(s * 0.075, 0, -0.03), 0.085, 0.012, 0.06, new THREE.Color(q.c).multiplyScalar(0.75), 1, 1, 0, 10, 5); }), move: (o: THREE.Object3D, t: number) => { pose(o, t); const e = lively(cycle(t, ROUND), i); o.rotation.z = s * (-0.28 * (1 - e) + e * (0.1 + 0.6 * Math.sin(t * 19 + i))); o.scale.x = 0.62 + 0.38 * e; } })),
      ];
    }),
  ],
};

export const volksbildungModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Volksbildung fürs Spiel: Das Wasser des Vogelbrunnens kommt als Effekt dazu. */
export function buildVolksbildung(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), run = waterMaterial(anims, 1.2), calm = poolMaterial(anims);
  for (let k = 0; k < 3; k++) { const q = (k / 3) * TAU + 0.45, d = pol(q, 1, 0); g.add(ribbon(spout(pol(q, 0.32, 0.7).add(F), d, 0.3, 0.7 - FH + 0.06), 0.05, run)); }
  g.add(pool(FR * 0.88, FH - 0.05, F, calm), drainWater(DRAIN, 0.16, run));
  const e = v3(F.x, FH - 0.02, F.z + FR - 0.07);
  g.add(ribbon([e, e.clone().add(v3(0, 0.026, 0.1)), e.clone().add(v3(0, 0.012, 0.18)), v3(e.x, 0.25, DRAIN[0].z - 0.02), DRAIN[0].clone().add(v3(0, 0, 0.03))], 0.13, run));
  return g;
}
