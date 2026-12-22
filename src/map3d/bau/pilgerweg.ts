// Pilgerweg (Epoche 4, k_pilgrims): der gepflasterte Weg zum Tempel führt durch ein kleines Marmortor. Links steht die heilige Eiche, an die
// jeder Pilger ein Band knüpft; die Bänder wehen im Wind. Rechts das klingende Erz von Dodona: Auf einer Säule steht ein Knabe mit einer
// Kettenpeitsche. Der Wind schwingt die Ketten gegen den Bronzekessel, und der Kessel zittert nach. Eine Herme mit Steinhaufen zeigt den Weg
// (jeder Wanderer legt einen Stein dazu), an der Mauer stehen Weihegaben. Alles in Metern (Platz 3,5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { amphora, BAND, bench, blockRing, BLUE, BRONZE, column, cypress, figure, garland, GOLD, IVORY, lampStand, leaf, marble, OAK, offering, palmette, PAVING, RED } from './antike';
import { antikModel, buildAntikYard, crown, paving, stoneWall, type Antik, type AntikYard } from './antikhof';
import { cycle, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { foliage, type Lobe } from './natur';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { bark, dressYard, pouch, STRAW, yard, type UrzeitBuilder } from './urzeit';
import { clothLine, type Sheet } from './weben';

const { smoothstep } = THREE.MathUtils;

const R = 3.42, WAY = 0.74;
const rim = (a: number) => 3.22 + 0.1 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 1701) - 0.5) * 0.3;
const GATE = { z: -1.2, hx: 1.28, hz: 0.6, step: 0.16, col: 2.35 };
const TREE = v3(-1.98, 0, 0.62), KETTLE = v3(1.72, 1.3, 1.15), KETTLE_R = 0.31, BOY = v3(2.6, 0, 1.12), BOY_Y = 1.3, WHIP = v3(2.2, 1.96, 1.2);
const LAMPS = [v3(-1.62, 0, -0.25), v3(1.62, 0, -0.25)], LAMP_H = 1.15;

// ── Eiche ───────────────────────────────────────────
const FORK = v3(0.06, 1.75, 0.02);
const LOBES: Lobe[] = [{ p: v3(0, 3.75, 0), r: 0.62 }];
for (let i = 0; i < 6; i++) LOBES.push({ p: pol((i / 6) * TAU + 0.35, 0.66 + hash01(i + 40) * 0.12, 2.72 + hash01(i + 50) * 0.7), r: 0.45 + hash01(i + 60) * 0.1 });

/** Weihebänder: hängen von den unteren Zweigen. */
const RIBBONS: Sheet[] = range(0, 1, 27).map((_, i) => {
  const L = LOBES[1 + (i % 6)], a = hash01(i + 700) * TAU, q = L.p.clone().add(pol(a, L.r * (0.35 + hash01(i + 710) * 0.55), -L.r * (0.72 - hash01(i + 720) * 0.2))).add(TREE);
  return { at: q, ry: hash01(i + 730) * TAU, w: 0.075, h: 0.42 + hash01(i + 740) * 0.42, color: [RED, IVORY, BLUE, 0xf0b83e][i % 4], trim: [GOLD, RED, IVORY, IVORY][i % 4], seed: i * 7 + 3, wind: 2.6 };
});

function buildTree(a: Antik, t: UrzeitBuilder) {
  const { b, m } = a;
  b.within(frame(TREE), () => {
    t.log(v3(0, -0.05, 0), FORK, 0.27, 0.19, { tint: shade(0xb48e68, 2), seed: 801, seg: 18, rings: 9, bend: 0.05, knots: 2 });
    for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU + 0.2; t.tube(t.m.bark, [pol(q, 0.12, 0.32), pol(q, 0.28, 0.1), pol(q + 0.15, 0.5, 0.0), pol(q + 0.2, 0.62, -0.05)], (k) => 0.1 * (1 - 0.7 * k), v3(0, 1, 0), bark(810 + i), { sides: t.hi ? 8 : 4 }); }
    for (let i = 1; i < 7; i++) t.log(FORK.clone().add(v3(0, -0.12, 0)), LOBES[i].p, 0.1, 0.035, { tint: bark(820 + i), seed: 820 + i, seg: 8, rings: 5, bend: 0.14 });
    t.log(FORK.clone().add(v3(0, -0.1, 0)), LOBES[0].p, 0.12, 0.04, { tint: bark(830), seed: 830, seg: 8, rings: 4, bend: 0.1 });
    foliage(t, LOBES, 2600, 0.17, [0x86a545, 0x6f9440, 0xa1b552, 0x5f863c], 840);
    if (t.hi) for (let i = 0; i < 46; i++) { const L = LOBES[i % 7], q = hash01(i + 850) * TAU, y = hash01(i + 860) * 1.5 - 0.75, h = Math.sqrt(1 - y * y), p = L.p.clone().add(v3(Math.sin(q) * h, y, Math.cos(q) * h).multiplyScalar(L.r * 1.05)); b.blob(m.clay, p, 0.026, 0.038, 0.026, new THREE.Color(0xc99a4c), i, 1, 0, 6, 4); b.blob(m.clay, p.clone().add(v3(0, 0.026, 0)), 0.029, 0.018, 0.029, new THREE.Color(0x8a6a42), i, 1, 0, 6, 3); }
    // Goldenes Band und Tafel am Stamm
    b.within(frame(v3(0.045, 1.18, 0.015)), () => b.lathe(m.gold, [[0.21, -0.06], [0.245, -0.055], [0.235, 0], [0.245, 0.055], [0.21, 0.06]], 22, () => new THREE.Color(GOLD)));
  });
  // Weiße Steine fassen die Eiche ein
  for (let k = 0; k < 15; k++) { const p = pol((k / 15) * TAU, 0.82, 0.03).add(TREE); if (Math.hypot(p.x, p.z) < 3.2) b.blob(m.marble, p, 0.13, 0.085, 0.11, pick(PAVING, k), k, 0.8, 0.05, 9, 6); }
}

// ── Tor und Mauer ───────────────────────────────────
function relief(a: Antik) {
  const { b, m } = a, gold = new THREE.Color(GOLD);
  // Sonne über dem Weg, zu beiden Seiten Zweige
  b.blob(m.gold, v3(0, 0.3, 0.05), 0.15, 0.15, 0.06, gold, 1, 1, 0, 14, 8);
  if (b.far) return;
  for (let k = 0; k < 14; k++) { const q = (k / 14) * TAU; b.within(frame(v3(Math.sin(q) * 0.22, 0.3 + Math.cos(q) * 0.22, 0.05), 0, 0, -q), () => b.blob(m.gold, v3(0, 0, 0), 0.025, 0.06, 0.025, gold, k, 1, 0, 6, 4)); }
  for (const s of [-1, 1]) for (let k = 0; k < 11; k++) { const x = 0.45 + k * 0.085; for (const f of [-1, 1]) leaf(b, m.plant, v3(s * x, 0.13 + f * 0.01, 0.06), v3(s * 0.8, f * 0.7 + 0.1, 0.1).normalize(), 0.15 * (1 - k * 0.055), 0.035, v3(0, 0, 1), shade(0x7ba352, k, 0.1), 1); }
}

function buildGate(a: Antik) {
  const { b, m } = a, { z, hx, hz, step, col } = GATE;
  b.within(frame(v3(0, 0, z)), () => blockRing(b, m.marble, hx + 0.12, hz + 0.12, 0.4, -0.05, step, 0.6, 40, marble, 0.014));
  paving(b, m, -hx + 0.2, hx - 0.2, z - hz + 0.2, z + hz - 0.2, 0.4, step + 0.006, 60);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) column(b, m, sx * (hx - 0.16), z + sz * (hz - 0.16), step, col, 0.145, 20 + sx * 3 + sz, 18);
  crown(b, m, { x: 0, z, hx, hz, y: step + col, k: 0.5, axesX: [-hx + 0.16, 0, hx - 0.16], axesZ: [-hz + 0.16, hz - 0.16], slope: 0.4, seed: 31, relief: () => relief(a), tile: 0.42 });
  for (const s of [-1, 1]) garland(b, m, v3(s * (hx - 0.3), step + col - 0.12, z + hz - 0.1), v3(0, step + col - 0.1, z + hz - 0.1), 0.24, v3(0, 0, 1), 300 + s * 9);
}

/** Kleine Weihefigur aus Ton oder Bronze. */
function votive(a: Antik, at: V, h: number, seed: number) {
  const { b, m } = a, mat = seed % 3 ? m.clay : m.gold, c = seed % 3 ? shade([0xd98a5c, 0xe6c496, 0xc87850][seed % 3], seed, 0.08) : new THREE.Color(GOLD);
  b.within(frame(at, (hash01(seed) - 0.5) * 0.6), () => {
    b.lathe(mat, [[h * 0.2, 0], [h * 0.19, h * 0.08], [h * 0.14, h * 0.3], [h * 0.12, h * 0.52], [h * 0.17, h * 0.7], [h * 0.06, h * 0.78], [0.001, h * 0.79]], b.far ? 8 : 12, () => c);
    b.blob(mat, v3(0, h * 0.88, 0), h * 0.09, h * 0.115, h * 0.09, c, seed, 1, 0, 9, 6);
    for (const s of [-1, 1]) b.tube(mat, [v3(s * h * 0.15, h * 0.68, 0), v3(s * h * 0.25, h * 0.76, h * 0.06), v3(s * h * 0.22, h * 0.95, h * 0.1)], [h * 0.04, h * 0.03, h * 0.025], c, 5);
  });
}

function buildWalls(a: Antik) {
  const { b, m } = a, z = GATE.z, x0 = GATE.hx + 0.14, x1 = 2.86, h = 1.12, T = 0.26, w = x1 - x0;
  for (const s of [-1, 1]) {
    const xc = (s * (x0 + x1)) / 2;
    b.within(frame(v3(xc, 0, z + T / 2)), () => stoneWall(a, w, h, [], 9 + s));
    b.within(frame(v3(xc, 0, z - T / 2), Math.PI), () => stoneWall(a, w, h, [], 12 + s));
    b.within(frame(v3(s * x1, 0, z), (s * Math.PI) / 2), () => stoneWall(a, T, h, [], 15 + s));
    b.slab(m.marble, xc - w / 2 - 0.03, xc + w / 2 + 0.05, h, h + 0.09, z - T / 2 - 0.07, z + T / 2 + 0.07, marble(70 + s), { bev: 0.018, under: true });
    b.band(m.paint, v3(xc - w / 2, h - 0.15, z + T / 2 + 0.004), v3(xc + w / 2, h - 0.15, z + T / 2 + 0.004), v3(xc + w / 2, h - 0.02, z + T / 2 + 0.004), v3(xc - w / 2, h - 0.02, z + T / 2 + 0.004), BAND.olive, 7);
    palmette(b, m.gold, frame(v3(s * (x1 - 0.08), h + 0.09, z)).multiply(new THREE.Matrix4().makeScale(0.3, 0.3, 0.3)), new THREE.Color(GOLD), 7, true);
    // Steinbord mit Weihegaben
    const y = 0.5, zs = z + T / 2;
    b.slab(m.marble, xc - w / 2 + 0.06, xc + w / 2 - 0.04, y - 0.07, y, zs - 0.02, zs + 0.26, marble(75 + s), { bev: 0.015, under: true });
    for (const q of [-1, 1]) b.slab(m.marble, xc + q * 0.5 - 0.05, xc + q * 0.5 + 0.05, 0, y - 0.07, zs - 0.02, zs + 0.19, marble(78 + q), { bev: 0.01 });
    for (let k = 0; k < 7; k++) {
      const p = v3(xc - w / 2 + 0.18 + k * 0.185, y, zs + 0.13), id = k * 5 + (s > 0 ? 2 : 90);
      if (k % 4 === 3) amphora(b, m, p, 0.26, id); else votive(a, p, 0.2 + hash01(id) * 0.09, id);
    }
  }
  amphora(b, m, v3(2.45, 0, z + 0.62), 0.55, 91); offering(b, m, v3(2.05, 0, z + 0.62), 0.17, 4);
}

// ── Klingendes Erz ──────────────────────────────────
function buildBronze(a: Antik, t: UrzeitBuilder) {
  const { b, m } = a, c = new THREE.Color(BRONZE);
  const post = (at: V, h: number, r: number, seed: number) => {
    b.slab(m.marble, at.x - r * 1.7, at.x + r * 1.7, 0, 0.12, at.z - r * 1.7, at.z + r * 1.7, marble(seed), { bev: 0.016 });
    column(b, m, at.x, at.z, 0.12, h - 0.12, r, seed, 16);
  };
  post(v3(KETTLE.x, 0, KETTLE.z), 0.82, 0.18, 101); post(BOY, BOY_Y, 0.14, 105);
  // Dreifuß unter dem Kessel
  for (let k = 0; k < 3; k++) { const q = (k / 3) * TAU + 0.5; b.tube(m.bronze, [pol(q, 0.17, 0.83), pol(q, 0.2, 0.96), pol(q, 0.25, 1.14)].map((p) => p.add(v3(KETTLE.x, 0, KETTLE.z))), [0.02, 0.016, 0.018], c, 7); b.blob(m.gold, pol(q, 0.175, 0.84).add(v3(KETTLE.x, 0, KETTLE.z)), 0.035, 0.022, 0.04, new THREE.Color(GOLD), k, 1, 0, 8, 5); }
  // Knabe mit Peitschenstiel
  figure(b, frame(BOY.clone().setY(BOY_Y), -0.35), 0.78, 9, { skin: c.clone().lerp(new THREE.Color(0xffe0a8), 0.25), robe: shade(0xb8804a, 2), cloak: new THREE.Color(GOLD), hair: new THREE.Color(0x7a5230), skinMat: m.bronze, robeMat: m.bronze, pose: 'staff' });
  t.tube(m.bronze, [v3(2.5, 1.9, 1.17), WHIP.clone()], 0.016, v3(0, 1, 0), new THREE.Color(0x9a6c3a), { sides: t.hi ? 7 : 4 });
  b.blob(m.gold, WHIP, 0.03, 0.03, 0.03, new THREE.Color(GOLD), 1, 1, 0, 8, 6);
}

/** Ein Windstoß: Ketten schwingen weg, kommen zurück, schlagen an, prallen noch zweimal ab. */
const GUST = 3.6, HIT = 2.05;
const chain = (t: number) => track(t, [[0, 0], [1.05, 0.62], [HIT, -0.21], [HIT + 0.35, 0.1], [HIT + 0.68, -0.19], [HIT + 0.95, 0.02], [GUST, 0]]);
const ring = (t: number) => { let s = 0; for (const [at, k] of [[HIT, 1], [HIT + 0.68, 0.45]] as const) for (const q of [t - at, t - at + GUST]) if (q > 0) s += k * Math.exp(-q * 2.6) * Math.sin(q * 34); return s; };

// ── Herme, Rast, Fußspuren ──────────────────────────
function buildHerm(a: Antik, at: V) {
  const { b, m } = a, w = 0.13, H = 1.28, skin = new THREE.Color(0xf6ead2), hair = new THREE.Color(0xb98648);
  b.within(frame(at, -0.35), () => {
    b.slab(m.marble, -0.22, 0.22, 0, 0.12, -0.2, 0.2, marble(121), { bev: 0.018 });
    b.slab(m.marble, -w, w, 0.12, H, -w * 0.85, w * 0.85, marble(122), { bev: 0.014 });
    b.band(m.paint, v3(-w, 0.9, w * 0.85 + 0.004), v3(w, 0.9, w * 0.85 + 0.004), v3(w, 1.0, w * 0.85 + 0.004), v3(-w, 1.0, w * 0.85 + 0.004), BAND.meander, 3);
    for (const s of [-1, 1]) b.block(m.marble, s * (w + 0.05), H - 0.13, 0, 0.12, 0.1, 0.1, marble(123), 'x', 0.1);
    b.lathe(m.marble, [[0.1, H - 0.02], [0.065, H + 0.05], [0.06, H + 0.1]], 14, () => skin);
    b.blob(m.marble, v3(0, H + 0.2, 0.01), 0.088, 0.12, 0.1, skin, 3, 0.95, 0, 14, 10);
    b.blob(m.marble, v3(0, H + 0.2, 0.112), 0.015, 0.032, 0.022, skin, 4, 1, 0, 7, 5);
    b.blob(m.clay, v3(0, H + 0.115, 0.045), 0.066, 0.08, 0.055, hair, 5, 1, 0.12, 12, 8);
    b.blob(m.clay, v3(0, H + 0.23, -0.02), 0.1, 0.11, 0.1, hair, 6, 1, 0.06, 12, 8);
    for (let k = 0; k < 9; k++) { const q = -1.5 + (k / 8) * 3; b.blob(m.clay, v3(Math.sin(q) * 0.09, H + 0.265, 0.02 + Math.cos(q) * 0.075), 0.026, 0.026, 0.026, shade(0xc8964e, k, 0.08), k, 1, 0, 7, 5); }
    for (const s of [-1, 1]) b.blob(m.marble, v3(s * 0.034, H + 0.215, 0.095), 0.016, 0.009, 0.009, new THREE.Color(0x8d8272), 7, 1, 0, 7, 4);
    garland(b, m, v3(-w - 0.09, H - 0.08, 0.08), v3(w + 0.09, H - 0.08, 0.08), 0.24, v3(0, 0, 1), 130);
  });
  // Steinhaufen der Wanderer
  const n = b.far ? 9 : 40;
  for (let i = 0; i < n; i++) { const k = i / n, r = 0.36 * (1 - k * 0.8) * (0.6 + 0.4 * hash01(i + 5)), s = 0.045 + hash01(i + 9) * 0.035 + (b.far ? 0.05 : 0); b.blob(m.marble, pol(i * 2.4, r, 0.03 + k * 0.2).add(v3(at.x + 0.42, 0, at.z - 0.3)), s, s * 0.7, s * 0.85, pick([0xd8ccb4, 0xc4b69c, 0xe6dcc6, 0xb9a88c], i), i, 0.75, 0.08, 8, 5); }
}

function buildRest(a: Antik, t: UrzeitBuilder) {
  const { b, m } = a;
  bench(b, m, frame(v3(-1.16, 0, 1.95), Math.PI / 2), 140);
  // Gepäck der Pilger: Hut, Bündel, Kürbisflasche, Wanderstäbe
  b.within(frame(v3(-1.18, 0.5, 2.42), 0.4), () => { b.lathe(m.clay, [[0.09, 0.005], [0.205, 0.0], [0.2, 0.012], [0.105, 0.025], [0.1, 0.07], [0.07, 0.12], [0.001, 0.13]], 24, (_q, k) => shade(k === 3 ? RED : STRAW[1], k, 0.05)); });
  pouch(t, v3(-1.16, 0.5, 1.93), 0.26, 143, 0xb8593c);
  b.within(frame(v3(-1.2, 0.5, 1.56)), () => { b.lathe(m.clay, [[0.001, 0], [0.06, 0.005], [0.085, 0.06], [0.07, 0.115], [0.035, 0.14], [0.05, 0.18], [0.045, 0.215], [0.018, 0.235], [0.018, 0.265], [0.001, 0.265]], 16, (_q, k) => shade(k > 7 ? 0x7a5a3a : 0xd9a850, k, 0.05)); t.coil(v3(0, 0.14, 0), v3(0, 1, 0), 0.04, 3, 0.008, 3); });
  for (const [k, x] of [-1.62, -1.72].entries()) { const p = v3(x, 0, 1.2 + k * 0.12), q = v3(TREE.x + 0.24 - k * 0.06, 1.55 - k * 0.1, TREE.z + 0.2 + k * 0.02); t.tube(m.wood, [p, p.clone().lerp(q, 0.5).add(v3(0.015, 0.01, 0)), q], (f) => 0.018 + 0.006 * f, v3(1, 0, 0), shade(OAK, k, 0.1), { sides: t.hi ? 7 : 4 }); b.blob(m.wood, q, 0.034, 0.034, 0.034, shade(OAK, k + 4, 0.1), k, 1, 0.05, 8, 6); }
  amphora(b, m, v3(-1.3, 0, 2.82), 0.42, 147);
}

/** Fußspuren aus Bronze im Pflaster: Hier gehen die Pilger entlang. */
function footprints(a: Antik) {
  const { b, m } = a, c = shade(0xc08a4a, 3);
  if (b.far) return;
  for (let k = 0; k < 6; k++) {
    const s = k % 2 ? 1 : -1, z = 2.75 - k * 0.52;
    b.within(frame(v3(s * 0.11, 0.053, z), s * -0.12), () => {
      b.blob(m.bronze, v3(0, 0, -0.045), 0.048, 0.006, 0.07, c, 1, 1, 0, 12, 4); b.blob(m.bronze, v3(s * 0.006, 0, 0.055), 0.034, 0.006, 0.05, c, 2, 1, 0, 12, 4);
      for (let i = 0; i < 5; i++) b.blob(m.bronze, v3((i - 2) * 0.02 * s, 0, -0.128 + Math.abs(i - 1.2) * 0.009), 0.0115, 0.006, 0.014, c, i, 1, 0, 7, 3);
    });
  }
}

const S: AntikYard = {
  key: 'pilgerweg-1', distance: 55,
  fires: LAMPS.map((p) => ({ at: p.clone().setY(LAMP_H - 0.02), r: 0.1, h: 0.38, light: 3 })),
  fill: (t, a) => {
    const { b, m } = a;
    yard(t, R, rim, (x, z) => 0.82 + 0.18 * smoothstep(Math.max(Math.abs(x) - 2.9, Math.abs(z - GATE.z) - 0.2), 0, 0.4), 1);
    const inYard = (x: number, z: number) => Math.hypot(x, z) < 3.3;
    paving(b, m, -WAY, WAY, GATE.z + GATE.hz + 0.14, 3.25, 0.44, 0.05, 200, inYard); paving(b, m, -WAY, WAY, -3.25, GATE.z - GATE.hz - 0.14, 0.44, 0.05, 260, inYard);
    buildGate(a); buildWalls(a); buildTree(a, t); buildBronze(a, t); buildHerm(a, v3(1.12, 0, 2.66)); buildRest(a, t); footprints(a);
    for (const p of LAMPS) lampStand(b, m, p, LAMP_H);
    cypress(b, m, v3(-2.05, 0, -2.1), 3.4, 3); cypress(b, m, v3(2.05, 0, -2.1), 3.2, 6);
    dressYard(t, R, rim, 60, 90, (x, z) => Math.abs(x) > WAY + 0.1 && !(Math.abs(z - GATE.z) < 0.5) && Math.hypot(x - KETTLE.x, z - KETTLE.z) > 0.4 && Math.hypot(x - TREE.x, z - TREE.z) > 0.35);
  },
  moving: [
    {
      name: 'kettenpeitsche', at: WHIP,
      build: (t, a) => {
        const { b, m } = a, c = new THREE.Color(BRONZE);
        for (let k = 0; k < 3; k++) {
          const z = (k - 1) * 0.045, L = 0.6 + (k % 2) * 0.05;
          if (!t.hi) { t.tube(m.bronze, [v3(0, 0, 0), v3(0, -L, z)], 0.012, v3(1, 0, 0), c, { sides: 3 }); continue; }
          const n = 14;
          for (let i = 0; i < n; i++) b.within(frame(v3(0, (-(i + 0.5) / n) * L, (z * (i + 0.5)) / n), i % 2 ? Math.PI / 2 : 0), () => t.tube(m.bronze, range(0, TAU, 8).slice(0, 8).map((q) => v3(Math.sin(q) * 0.013, Math.cos(q) * 0.028, 0)), 0.0048, v3(0, 0, 1), c, { sides: 4, closed: true }));
          b.blob(m.gold, v3(0, -L - 0.02, z), 0.032, 0.036, 0.032, new THREE.Color(GOLD), k, 1, 0, 9, 6);
        }
      },
      move: (o, t) => { const q = cycle(t, GUST); o.rotation.set(0.06 * Math.sin(t * 2.3), 0, chain(q)); },
    },
    {
      name: 'kessel', at: KETTLE,
      build: (_t, a) => {
        const { b, m } = a, r = KETTLE_R, c = new THREE.Color(BRONZE), gold = new THREE.Color(GOLD);
        b.lathe(m.bronze, [[0.001, -0.24], [r * 0.45, -0.225], [r * 0.85, -0.13], [r, 0.0], [r * 0.93, 0.1], [r * 1.0, 0.125], [r * 1.0, 0.15], [r * 0.86, 0.15], [r * 0.84, 0.05], [r * 0.7, -0.08], [0.001, -0.17]], 34, (_q, k) => (k > 4 && k < 8 ? gold : k > 7 ? shade(0x7c5630, 1) : c));
        for (const s of [-1, 1]) { b.tube(m.bronze, range(0, Math.PI, 9).map((q) => v3(Math.cos(q) * 0.075, 0.14 + Math.sin(q) * 0.085, s * r * 0.95)), [0.012], c, 6); }
        if (!b.far) for (let k = 0; k < 22; k++) b.blob(m.gold, pol((k / 22) * TAU, r * 0.985, 0.05), 0.012, 0.012, 0.012, gold, k, 1, 0, 6, 4);
      },
      move: (o, t) => { const s = ring(cycle(t, GUST)); o.rotation.z = 0.05 * s; o.position.x = -0.008 * s; },
    },
  ],
};

export const pilgerwegModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Pilgerweg fürs Spiel: Feuerschalen am Tor und wehende Weihebänder in der Eiche kommen als Effekte dazu. */
export function buildPilgerweg(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S);
  clothLine(g, kit, anims, RIBBONS);
  return g;
}
