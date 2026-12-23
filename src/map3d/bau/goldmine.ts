// Goldmine (Epoche 4, r_goldmine) nach dem Vorbild von Las Médulas: Die Römer ließen Berge mit Wasser einstürzen. Zwischen schlanken, orangeroten
// Erdtürmen steht eine Klippe mit einem Stausee. Eine Quelle füllt ihn; hebt sich das Schütz, stürzt das Wasser in einen Schacht, schießt als
// schlammige Flut unten aus der Höhle und reißt Kies mit. In der Stufenrinne bleibt das Gold in Leisten und Schaffellen hängen, am Ende läuft
// das Wasser in ein Becken und durch einen Gully ab. Alles in Metern (Platz 9 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { amphora, BRONZE, GOLD, marble, OAK, oliveTree, RED } from './antike';
import { antikModel, buildAntikYard, drainChannel, drainWater, pool, stoneBasin, type Antik, type AntikYard } from './antikhof';
import { crag, noise3, oreHeap, spot, tunnel } from './erz';
import { steam, tool } from './esse';
import { chips, ladder, rubble } from './fels';
import { cycle, poolMaterial, pour, ribbon, streamMaterial, track, waterMaterial, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones } from './kultur';
import { bush } from './natur';
import { frame, pick, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep, clamp } = THREE.MathUtils;

const R = 8.9;
const rim = (a: number) => 8.3 + 0.2 * Math.sin(a * 3 + 0.8) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 4001) - 0.5) * 0.7;
const EARTH = [0xd9743a, 0xe39250, 0xcb6a36, 0xe8a868, 0xd27a42], GRAVEL = [0xd8a066, 0xb8703e, 0xf2e6d0, 0xc98a52], SPARK = 0xffd45e;

/** Klippe: Mitte, Halbmesser, Höhe. */
const C = v3(0.1, 0, -5.0), RX = 3.35, RZ = 2.65, TOP = 6.3;
/** Höhle in der Klippe (Mitte der Sohle), Stausee und Schacht oben. */
const CAVE = v3(-1.35, 2.75, -2.75), LAKE = v3(0.2, 0, -5.55), LX = 1.85, LZ = 1.25, FULL = 6.12, LOW = 5.62, SHAFT = v3(-0.75, 0, -3.62), GATE = v3(-0.35, 0, -4.36);
/** Rinne: Anfang, Ende, Richtung. */
const S0 = v3(-0.85, 1.62, -0.55), S1 = v3(3.05, 0.62, 4.6), RUN = v3(S1.x - S0.x, 0, S1.z - S0.z), LEN = RUN.length(), RY = Math.atan2(RUN.x, RUN.z), STEPS = 5, CW = 1.05;
RUN.normalize();
const CROSS = v3(RUN.z, 0, -RUN.x), DROP = 0.13;
/** Punkt auf dem Rinnenboden: `s` Meter ab dem Anfang; jede Stufe fällt am Ende um `DROP`. */
const bed = (s: number, up = 0, side = 0) => { const i = clamp(Math.floor((s / LEN) * STEPS), 0, STEPS - 1), rise = S0.y - S1.y, k = s / LEN; return v3(S0.x, S0.y - (k * (rise - DROP * STEPS) + i * DROP) + up, S0.z).addScaledVector(RUN, s).addScaledVector(CROSS, side); };
const BASIN = S1.clone().addScaledVector(RUN, 0.95).setY(0), BR = 0.95, DRAIN = [v3(BASIN.x - 0.55, 0.3, BASIN.z + 0.82), v3(BASIN.x - 0.85, 0.12, BASIN.z + 1.2), v3(BASIN.x - 1.6, 0.1, BASIN.z + 1.95)];

/** Ablauf: Schütz auf, Flut durch den Berg, Schütz zu, See füllt sich. */
const T = 15, gateUp = (t: number) => track(cycle(t, T), [[0.4, 0], [1.4, 1], [5.6, 1], [6.6, 0]]), level = (t: number) => track(cycle(t, T), [[0, 1], [1, 1], [6.4, 0], [14.6, 1]]);

const soil = (p: V, up: number, mid: V, seed: number) => {
  const s = (p.y + (noise3(p, 0.5, seed) - 0.5) * 1.2) / 0.8, i = Math.floor(s), k = ((i % 5) + 5) % 5, c = new THREE.Color(EARTH[k]).lerp(new THREE.Color(EARTH[(k + 1) % 5]), smoothstep(s - i, 0.6, 1));
  c.multiplyScalar(0.9 + 0.24 * hash01(Math.round(mid.x * 29) + Math.round(mid.y * 17) * 7 + Math.round(mid.z * 23) * 3));
  return c.lerp(new THREE.Color(hash01(Math.round(mid.x * 5)) > 0.5 ? 0x7d9a48 : 0x9cab50), 0.85 * smoothstep(up, 0.72, 0.9) * smoothstep(noise3(p, 0.7, seed + 6), 0.42, 0.56));
};

/** Erdturm: vom Regen zerfurchte Nadel mit runder Spitze. */
function spire(t: UrzeitBuilder, x: number, z: number, r: number, h: number, seed: number) {
  const { hi } = t, lx = (hash01(seed) - 0.5) * r * 0.7, lz = (hash01(seed + 1) - 0.5) * r * 0.7, n = 5 + Math.floor(hash01(seed + 2) * 3);
  crag(t, range(0, TAU, hi ? (h > 6.7 ? 44 : 30) : 11), range(0, 1, hi ? (h > 6.7 ? 32 : 18) : h > 6.7 ? 7 : 5), (a, v) => {
    // unten ausladend, dann schlank; Furchen laufen senkrecht und werden nach oben flacher
    const slim = Math.sqrt(1 - Math.pow(v, 3.2)) * (0.36 + 0.24 * (1 - v)) + 0.4 * Math.pow(1 - v, 3.4), rib = Math.sin(a * n + seed + Math.sin(v * 4 + seed) * 0.5) * 0.13 + Math.sin(a * (n * 2 + 1) + seed * 2) * 0.05, step = 0.05 * Math.sin(v * h * 3.1 + seed);
    const q = Math.max(0.001, r * slim * (1 + rib * (1 - v * 0.5) + (hi ? step : 0) + (soft(Math.cos(a) * 2 + v * h * 0.7 + 20, Math.sin(a) * 2 + 20, seed) - 0.5) * 0.75)), p = v3(x + lx * v + Math.sin(a) * q, v * h - 0.1 * (1 - v), z + lz * v + Math.cos(a) * q), flat = Math.hypot(p.x, p.z);
    if (flat > R - 0.12) { p.x *= (R - 0.12) / flat; p.z *= (R - 0.12) / flat; }
    return p;
  }, { closed: true, sharp: 0.55, color: (p, up, mid) => { const a = Math.atan2(p.x - x - lx * (p.y / h), p.z - z - lz * (p.y / h)); return soil(p, up, mid, seed).multiplyScalar(0.9 + 0.17 * Math.sin(a * n + seed + Math.sin((p.y / h) * 4 + seed) * 0.5)); } });
}
/** Türme: x, z, Halbmesser, Höhe. Kleine stehen an die großen gelehnt. */
const SPIRES: Array<[number, number, number, number]> = [[-5.0, -2.6, 1.0, 5.3], [-7.2, -3.6, 0.9, 6.0], [-3.1, -7.1, 1.1, 7.6], [-5.5, -5.9, 1.0, 6.6], [5.7, -4.6, 1.1, 7.4], [3.7, -6.7, 1.0, 6.6], [7.4, -3.2, 0.8, 5.0], [5.6, -1.7, 0.9, 4.6], [-6.3, 1.2, 0.75, 3.4], [6.3, 1.4, 0.65, 2.7], [1.7, -7.3, 1.0, 6.9], [-6.1, -3.0, 1.95, 8.2], [-4.1, -6.1, 1.9, 9.7], [-6.9, 0.3, 1.35, 5.4], [4.6, -5.7, 2.0, 9.1], [6.5, -2.6, 1.75, 7.0], [6.9, 0.6, 1.2, 4.3], [0.6, -7.45, 1.35, 8.4], [-7.0, 2.9, 0.95, 3.0], [3.9, -2.6, 1.15, 4.9]];

function buildCliff(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, { hi } = t, inCave = (p: V) => Math.abs(p.x - CAVE.x) < 0.82 && p.y > CAVE.y + 0.05 && p.y < CAVE.y + 1.45 && p.z > -4.4;
  // Wand rundum mit Rippen und Buchten, oben flach bis zur Mauer des Sees
  const wall = (q: number, v: number) => {
    const rib = 0.11 * Math.sin(q * 5 + 0.6 + Math.sin(v * 3) * 0.4) + 0.05 * Math.sin(q * 13 + v * 2), k = 0.98 + 0.2 * Math.pow(1 - v, 2) + rib * (1.1 - v * 0.5) + (soft(Math.cos(q) * 3 + v * 5 + 20, Math.sin(q) * 3 + 20, 4011) - 0.5) * 0.34;
    return v3(C.x + Math.sin(q) * RX * k, v * TOP - 0.08, C.z + Math.cos(q) * RZ * k);
  };
  crag(t, range(0, TAU, hi ? 104 : 22), [...range(0, 1, hi ? 34 : 7), ...range(1.03, 1.35, hi ? 7 : 2)], (q, v) => {
    if (v <= 1) return wall(q, v);
    const k = (v - 1) / 0.35, p = wall(q, 1), d = Math.atan2((p.x - LAKE.x) / LX, (p.z - LAKE.z) / LZ);
    return p.lerp(v3(LAKE.x + Math.sin(d) * (LX + 0.12), 0, LAKE.z + Math.cos(d) * (LZ + 0.08)), Math.min(1, k)).setY(TOP + 0.06 * Math.sin(q * 5) * Math.sin(k * Math.PI));
  }, { closed: true, sharp: 0.6, skip: (p) => inCave(p) || (Math.hypot(p.x - SHAFT.x, p.z - SHAFT.z) < 0.42 && p.y > TOP - 0.4), color: (p, up, mid) => soil(p, up, mid, 4020) });
  // Quarzadern mit Gold: Schnüre aus Kristallen, die schräg durch die Wand ziehen
  if (hi) for (const [j, [q0, v0, q1, v1]] of ([[0.05, 0.1, 0.35, 0.93], [0.75, 0.2, 1.1, 0.8], [-1.35, 0.25, -0.95, 0.9], [0.3, 0.35, 0.62, 0.62]] as const).entries()) for (let i = 0; i < 70; i++) {
    const k = i / 69, s = 4070 + j * 90 + i, p = wall(lerp(q0, q1, k) + 0.05 * Math.sin(k * 11 + j) + (hash01(s) - 0.5) * 0.06, lerp(v0, v1, k) + (hash01(s + 1) - 0.5) * 0.025), au = i % 5 === 2, z = au ? 0.045 + hash01(s) * 0.03 : 0.035 + hash01(s) * 0.055;
    if (inCave(p) || Math.hypot(p.x - CAVE.x, p.y - CAVE.y - 0.6) < 1.35) continue;
    b.within(frame(p, hash01(s) * 6, hash01(s + 3) * 3), () => b.blob(au ? m.gold : m.marble, v3(0, 0, 0), z * 1.3, z, z, au ? new THREE.Color(GOLD) : shade(0xfaf0dc, s, 0.08), s, 0.5, 0.2, 6, 4));
  }
  // Höhlenrand: eine runde, ausgewaschene Lippe
  b.within(frame(CAVE), () => {
    crag(t, range(0, 1, hi ? 26 : 8), range(0, 1, hi ? 7 : 2), (u, v) => { const q = Math.PI * (1.12 - u * 1.24), w = 0.76 + v * 0.66 + (hi ? 0.1 * Math.sin(u * 17) * v + 0.05 * Math.sin(u * 31 + v * 4) : 0), y = 0.55 + Math.sin(q) * w * 1.0; return v3(Math.cos(q) * w, Math.max(-0.45, q > Math.PI || q < 0 ? y - 0.6 : y), 0.36 * Math.sin(v * Math.PI * 0.85 + 0.25) - v * 0.45 + 0.12); }, { sharp: 0.6, color: (p, up, mid) => soil(p.clone().add(CAVE), up * 0.5, mid, 4020).multiplyScalar(0.94) });
    tunnel(t, 0.84, 1.5, 0.12, -1.9, 0xd08a55, a.x, 4060);
    // ausgewaschene Schwelle aus Stein, über die das Wasser schießt
    b.slab(m.marble, -0.8, 0.8, -0.16, 0.03, -0.6, 0.55, new THREE.Color(0xc99a6c), { bev: 0.05, under: true });
  });
  // See: gemauerter Rand, Sohle
  b.within(frame(v3(LAKE.x, 0, LAKE.z)).multiply(new THREE.Matrix4().makeScale(1, 1, LZ / LX)), () => {
    b.lathe(m.marble, [[LX, TOP + 0.02], [LX, LOW - 0.12], [0.001, LOW - 0.12]], hi ? 40 : 12, (_q, k) => new THREE.Color(k ? 0x8aa39a : 0xb09c80), 1.5);
    arcStones(b, m.marble, { r0: LX, r1: LX + 0.34, y0: TOP - 0.12, y1: TOP + 0.14, a0: 0.0, a1: TAU }, 0.62, (s) => pick([0xe6d3ae, 0xd8c096, 0xc9ae86], s), 4080, { outer: true, bev: 0.025 });
  });
  // Schacht: viereckig gemauert, innen schwarz
  b.within(frame(v3(SHAFT.x, TOP - 0.1, SHAFT.z)), () => {
    for (const s of [-1, 1]) { b.slab(m.marble, s * 0.52 - 0.14, s * 0.52 + 0.14, 0, 0.26, -0.5, 0.52, pick([0xe6d3ae, 0xd8c096], s + 4090), { bev: 0.02 }); }
    b.slab(m.marble, -0.38, 0.38, 0, 0.26, 0.28, 0.52, pick([0xe6d3ae], 4093), { bev: 0.02 });
    b.quad(m.bronze, v3(-0.38, 0.13, 0.28), v3(0.38, 0.13, 0.28), v3(0.38, 0.13, -0.4), v3(-0.38, 0.13, -0.4), new THREE.Color(0x120d0a));
  });
  // Rahmen des Schützes
  b.within(frame(v3(GATE.x, TOP, GATE.z)), () => { for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.46, -0.3, 0), v3(s * 0.46, 1.75, 0), 0.13, 0.15, shade(OAK, s + 4100), { bevel: 0.15 }); b.beam(m.wood, v3(-0.68, 1.68, 0), v3(0.68, 1.68, 0), 0.15, 0.16, new THREE.Color(RED), { bevel: 0.15 }); b.beam(m.wood, v3(-0.5, 0.0, 0), v3(0.5, 0.0, 0), 0.12, 0.1, shade(OAK, 4103), { bevel: 0.15 }); });
  ladder(t, a.x, v3(2.75, 0, -1.35), v3(1.75, TOP + 0.35, -2.75), v3(0.9, 0, 0.3).normalize(), 4110, 0.3);
}

function fleece(t: UrzeitBuilder, a: Antik, local: THREE.Matrix4, w: number, l: number, seed: number, golden = 0.35) {
  const { b, m } = a, far = b.far;
  b.within(local, () => {
    // Umriss eines Fells: Rumpf mit vier Beinen; Locken als kleine Kissen, dazwischen Goldflitter
    const inside = (x: number, z: number) => Math.abs(x) < 0.36 + 0.04 * Math.sin(z * 9) && Math.abs(z) < 0.44 ? true : Math.abs(z) < 0.5 && Math.abs(z) > 0.26 && Math.abs(x) < 0.5 && Math.abs(x) > 0.3;
    const wool = golden > 0.8 ? [0xf0bc48, 0xffd76a, 0xdca336] : [0xf6ead0, 0xfff6e2, 0xe8d8b4];
    b.block(t.m.parts.cloth, 0, 0.0, 0, w * 0.74, 0.03, l * 0.86, new THREE.Color(wool[0]), 'y', 0.1);
    for (let i = 0; i < (far ? 0 : golden > 0.8 ? 230 : 130); i++) { const x = hash01(seed + i * 3) - 0.5, z = hash01(seed + i * 3 + 1) - 0.5; if (!inside(x, z)) continue; const s = (golden > 0.8 ? 0.034 : 0.045) + hash01(seed + i) * 0.022, g = hash01(seed + i * 5) < golden; b.blob(golden > 0.8 && i % 3 === 0 ? m.gold : t.m.parts.cloth, v3(x * w, 0.03, z * l), s, s * 0.8, s, shade(wool[i % 3], seed + i, 0.08), i, 1, 0.05, 6, 3); if (g && golden < 0.8) b.blob(m.gold, v3(x * w + s * 0.5, 0.035 + s * 0.75, z * l), 0.016, 0.013, 0.016, new THREE.Color(SPARK), i, 0.7, 0.1, 4, 3); }
  });
}

function buildSluice(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, L = LEN / STEPS, tilt = (S0.y - S1.y - DROP * STEPS) / LEN, W = CW / 2;
  for (let i = 0; i < STEPS; i++) {
    const p = bed(i * L + 0.001), q = bed((i + 1) * L - 0.001), c = p.clone().lerp(q, 0.5);
    b.within(frame(c, RY, Math.atan(tilt)), () => {
      for (let k = 0; k < (b.far ? 1 : 4); k++) { const n = b.far ? 1 : 4; b.slab(m.wood, -W + (k * CW) / n, -W + ((k + 1) * CW) / n - (b.far ? 0 : 0.008), -0.08, 0, -L / 2, L / 2 + 0.1, shade(OAK, i * 5 + k + 4120, 0.14), { bev: 0.006, under: true }); }
      for (const s of [-1, 1]) { b.slab(m.wood, s > 0 ? W : -W - 0.08, s > 0 ? W + 0.08 : -W, -0.12, 0.34, -L / 2, L / 2, shade(OAK, i * 3 + s + 4140, 0.12), { bev: 0.012, under: true }); b.beam(m.wood, v3(s * (W + 0.04), 0.36, -L / 2), v3(s * (W + 0.04), 0.36, L / 2), 0.14, 0.06, i % 2 ? shade(OAK, i + 4150) : new THREE.Color(RED), { bevel: 0.15 }); }
      // Leisten quer: dahinter setzt sich das Gold ab
      if (!b.far) for (let k = 0; k < 3; k++) { const z = -L / 2 + 0.22 + k * 0.4; b.beam(m.wood, v3(-W, 0.03, z), v3(W, 0.03, z), 0.06, 0.08, shade(0xc8935a, k + i * 3), { bevel: 0.15 }); for (let j = 0; j < 14; j++) b.blob(m.gold, v3((hash01(i * 60 + k * 20 + j) - 0.5) * CW * 0.94, 0.125, z - 0.05 - hash01(j + k) * 0.08), 0.024, 0.018, 0.022, new THREE.Color(SPARK), j, 0.7, 0.1, 5, 3); }
    });
    // Bock unter jeder Stufe
    const f = q.clone().addScaledVector(RUN, -0.12), y = f.y - 0.14;
    for (const s of [-1, 1]) b.beam(m.wood, f.clone().addScaledVector(CROSS, s * (W + 0.02 + y * 0.18)).setY(0), f.clone().addScaledVector(CROSS, s * (W - 0.04)).setY(y), 0.12, 0.12, shade(OAK, i + s + 4160), { bevel: 0.15 });
    b.beam(m.wood, f.clone().addScaledVector(CROSS, -W - 0.16).setY(y), f.clone().addScaledVector(CROSS, W + 0.16).setY(y), 0.12, 0.12, shade(OAK, i + 4170), { bevel: 0.15 });
  }
  // Felle hängen seitlich über der Rinne in das Wasser
  for (const [i, s] of [[1, 1], [2, -1], [3, 1], [4, -1]].entries()) fleece(t, a, frame(bed((s[0] + 0.55) * L, 0.14, s[1] * W * 0.62), RY, 0, s[1] * 0.32), 0.62, 0.85, 4200 + i * 150, 0.4);
  // Fangkasten aus Quadern unter der Höhle
  b.within(frame(v3(S0.x, 0, S0.z).addScaledVector(RUN, -0.52), RY), () => {
    b.slab(m.ashlar, -0.86, 0.86, -0.05, 1.5, -0.62, 0.5, new THREE.Color(0xd9be94), { bev: 0, tile: 1.72 });
    for (const [x0, x1, z0, z1] of [[-0.94, -0.56, -0.68, 0.55], [0.56, 0.94, -0.68, 0.55]] as const) b.slab(m.marble, x0, x1, 1.48, 2.02, z0, z1, pick([0xe6d3ae, 0xd8c096], x0 * 9 + 4180), { bev: 0.03 });
    b.slab(m.marble, -0.56, 0.56, 1.48, 1.84, -0.68, -0.42, pick([0xe6d3ae], 4183), { bev: 0.03 });
  });
  stoneBasin(b, m, BASIN, BR, 0.46, 4190);
  drainChannel(b, m, DRAIN, 0.24, 4195);
}

const TREE = v3(-3.5, 0, 3.7), TABLE = v3(-0.7, 0, 6.35);
function buildYard(t: UrzeitBuilder, a: Antik) {
  const { b, m, bronze } = a;
  // Das Goldene Vlies am Ölbaum
  oliveTree(b, m, TREE, 3.1, 4300);
  b.within(frame(v3(TREE.x + 0.25, 1.5, TREE.z + 0.75), 0.25, Math.PI / 2 - 0.06), () => fleece(t, a, frame(v3(0, 0, 0)), 1.15, 1.5, 4310, 0.92));
  b.beam(m.wood, v3(TREE.x - 0.55, 2.22, TREE.z + 0.85), v3(TREE.x + 1.05, 2.22, TREE.z + 0.5), 0.07, 0.07, shade(OAK, 4311), { bevel: 0.2 });
  for (const [x, z] of [[-0.5, 0.84], [1.0, 0.51]] as const) b.beam(m.wood, v3(TREE.x + x, 0, TREE.z + z), v3(TREE.x + x, 2.4, TREE.z + z), 0.09, 0.09, shade(OAK, x + 4313), { bevel: 0.2 });
  // Tisch mit Waage, Goldklumpen und Schalen
  b.within(frame(TABLE, 0.2), () => {
    for (const s of [-1, 1]) b.slab(m.marble, s * 0.62 - 0.1, s * 0.62 + 0.1, 0, 0.78, -0.34, 0.34, marble(s + 4320), { bev: 0.02 });
    b.slab(m.marble, -0.95, 0.95, 0.78, 0.9, -0.46, 0.46, marble(4323), { bev: 0.02, under: true });
    for (let i = 0; i < (b.far ? 3 : 24); i++) { const s = (b.far ? 0.14 : 0.06) + hash01(i + 4330) * 0.05, q = Math.sqrt(i / 24) * 0.26; b.blob(m.gold, v3(0.55 + Math.sin(i * 2.4) * q, 0.92 + (0.26 - q) * 0.5, Math.cos(i * 2.4) * q), s * 1.2, s * 0.85, s, new THREE.Color(GOLD), i, 0.6, 0.2, 7, 5); }
    b.tube(m.bronze, [v3(-0.35, 0.9, 0), v3(-0.35, 1.72, 0)], [0.035, 0.022], new THREE.Color(BRONZE), 9); b.beam(m.bronze, v3(-0.8, 1.68, 0), v3(0.1, 1.6, 0), 0.03, 0.045, new THREE.Color(BRONZE), { bevel: 0.2 });
    for (const [x, y] of [[-0.8, 1.68], [0.1, 1.6]] as const) { if (!b.far) for (const q of [0, 2.1, 4.2]) b.beam(m.bronze, v3(x, y, 0), v3(x + Math.sin(q) * 0.15, y - 0.4, Math.cos(q) * 0.15), 0.01, 0.01, new THREE.Color(BRONZE), { bevel: 0 }); b.within(frame(v3(x, y - 0.42, 0)), () => b.lathe(m.gold, [[0.05, -0.04], [0.17, 0.03], [0.16, 0.04], [0.001, -0.02]], 16, () => new THREE.Color(BRONZE))); }
  });
  // Goldkies, Waschpfannen, Werkzeug
  oreHeap(t, bronze, v3(-3.6, 0, 0.5), 1.35, 0.95, 110, 4340, GRAVEL, SPARK);
  for (const [i, [x, z, q]] of ([[1.05, 6.6, 0.4], [1.6, 6.9, 0.2], [-2.35, 6.2, 0.5]] as const).entries()) b.within(frame(v3(x, 0.12, z), i, q), () => { b.lathe(m.bronze, [[0.12, -0.08], [0.36, 0.06], [0.38, 0.08], [0.34, 0.07], [0.001, -0.05]], b.far ? 9 : 24, () => new THREE.Color(BRONZE)); if (!b.far) for (let k = 0; k < 14; k++) b.blob(m.gold, pol(k * 2.4, Math.sqrt(k / 14) * 0.2, 0), 0.025, 0.02, 0.025, new THREE.Color(SPARK), k, 0.7, 0.1, 5, 3); });
  b.within(frame(v3(5.7, 0, 3.1), -1.0), () => { for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.8, 0, 0), v3(s * 0.8, 1.35, 0), 0.11, 0.11, shade(OAK, s + 4350), { bevel: 0.15 }); b.beam(m.wood, v3(-0.95, 1.25, 0), v3(0.95, 1.25, 0), 0.09, 0.09, shade(OAK, 4353), { bevel: 0.15 }); for (let k = 0; k < 5; k++) tool(b, m, frame(v3(-0.62 + k * 0.31, 1.22, 0.07)), (['pick', 'hammer'] as const)[k % 2], 0.95, 4360 + k); });
  amphora(b, m, v3(-5.3, 0, 4.7), 0.85, 4370); amphora(b, m, v3(-5.0, 0, 5.3), 0.7, 4373);
  for (const [i, [x, z, r, h]] of ([[-5.4, 1.6, 0.8, 0.5], [5.4, 1.2, 0.75, 0.45], [2.3, -1.6, 0.7, 0.4], [-3.2, -2.2, 0.8, 0.55]] as const).entries()) rubble(t, v3(x, 0, z), r, h, 34, 4400 + i * 40, [0xd9743a, 0xe8a05a, 0xc4602f]);
  chips(t, 130, (i) => { const q = hash01(i + 4451) * TAU, r = Math.sqrt(hash01(i + 4452)) * 6; return v3(Math.sin(q) * r, 0.01, 2.5 + Math.cos(q) * r * 0.75); }, 4450, 0.05, GRAVEL);
  // Kastanien und Büsche zwischen den Türmen
  for (const [i, [x, z, s]] of ([[-4.9, -0.7, 0.85], [-7.6, -1.6, 0.7], [5.4, -0.9, 0.85], [7.9, -1.0, 0.6], [-6.0, 1.7, 0.6], [6.0, 1.9, 0.6], [-2.8, -7.4, 0.8], [2.7, -7.7, 0.75], [-5.9, -5.4, 0.8], [6.3, -4.9, 0.7], [-7.8, 1.6, 0.5]] as const).entries()) bush(t, v3(x, -0.05, z), s, s * 1.15, 4500 + i * 40, { leaves: t.hi ? 250 : 0 });
  for (let i = 0; i < 26; i += t.hi ? 1 : 5) { const q = hash01(i + 4481) * TAU, r = 0.75 + hash01(i + 4482) * 0.2; const x = C.x + Math.sin(q) * RX * r, z = C.z + Math.cos(q) * RZ * r; if (Math.hypot((x - LAKE.x) / (LX + 0.35), (z - LAKE.z) / (LZ + 0.3)) < 1 || Math.hypot(x - SHAFT.x, z - SHAFT.z) < 0.9) continue; b.within(frame(v3(0, TOP - 0.03, 0)), () => tuft(t.b, t.m.parts, x, z, 0.25, i)); }
}

const FIRES = [v3(-1.95, 0, 4.6), v3(5.0, 0, 5.1)];
const S: AntikYard = {
  key: 'goldmine-1', distance: 66,
  fires: FIRES.map((p) => ({ at: p.clone().setY(1.28), r: 0.2, h: 0.6, light: 4 })),
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xc07a48), 0.5 * spot(x, z, 0, -1, 8.5)).lerp(new THREE.Color(0x9a5c36), 0.4 * spot(x, z, 1.1, 2, 3)); }, 0.75, (x, z) => 1 + 0.8 * spot(x, z, 0.8, 2.4, 4.5));
    for (const [i, [x, z, r, h]] of SPIRES.entries()) spire(t, x, z, r, h, 4600 + i * 13);
    buildCliff(t, a); buildSluice(t, a); buildYard(t, a);
    for (const f of FIRES) a.b.within(frame(f), () => { const { b, m } = a; b.slab(m.marble, -0.2, 0.2, 0, 0.12, -0.2, 0.2, marble(7), { bev: 0.015 }); b.tube(m.bronze, [v3(0, 0.1, 0), v3(0, 1.1, 0)], [0.05, 0.035], new THREE.Color(BRONZE), 9); b.lathe(m.bronze, [[0.04, 1.08], [0.18, 1.16], [0.25, 1.27], [0.23, 1.28], [0.001, 1.2]], 18, () => new THREE.Color(BRONZE)); });
    dressYard(t, R, rim, 120, 130, (x, z) => z > -0.5 && Math.hypot(x, z) < R - 0.1 && Math.abs((x - S0.x) * CROSS.x + (z - S0.z) * CROSS.z) > 1.0 && Math.hypot(x - BASIN.x, z - BASIN.z) > 1.3 && Math.hypot(x + 3.6, z - 0.5) > 1.6);
  },
  moving: [{
    name: 'schuetz', at: v3(GATE.x, TOP - 0.28, GATE.z),
    build: (_t, a) => { const { b, m } = a; for (let i = 0; i < (b.far ? 1 : 4); i++) { const n = b.far ? 1 : 4; b.slab(m.wood, -0.4 + (i * 0.8) / n, -0.4 + ((i + 1) * 0.8) / n - 0.008, 0, 0.56, -0.035, 0.035, shade(0xc8935a, i + 4104, 0.12), { bev: 0.006, under: true }); } b.beam(m.wood, v3(-0.4, 0.42, 0.05), v3(0.4, 0.42, 0.05), 0.06, 0.08, new THREE.Color(RED), { bevel: 0.15 }); b.beam(m.wood, v3(0, 0.4, 0), v3(0, 1.42, 0), 0.07, 0.07, shade(OAK, 4109), { bevel: 0.15 }); },
    move: (o, t) => { o.position.y = 0.62 * gateUp(t); },
  }],
};

export const goldmineModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Goldmine fürs Spiel: Quelle, Stausee, Flut durch den Berg, Goldrinne, Ablauf. */
export function buildGoldmine(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), run = waterMaterial(anims, 1.3), fall = waterMaterial(anims, 2.6), calm = poolMaterial(anims);
  // Quelle bricht aus dem hinteren Erdturm und füllt den See
  const lake = pool(LX - 0.02, 0, v3(0, 0, 0), calm);
  lake.position.set(LAKE.x, FULL, LAKE.z); lake.scale.z = LZ / LX;
  anims.push((t) => { lake.position.y = lerp(LOW, FULL, level(t)); });
  g.add(lake, ribbon([v3(0.45, 7.5, -6.95), v3(0.43, 7.46, -6.6), v3(0.42, 7.2, -6.42), v3(0.4, 6.7, -6.3), v3(0.38, LOW, -6.2)], (k) => 0.3 + k * 0.2, fall));
  // Dünner Dauerlauf durch die Höhle, damit die Rinne nie trocken liegt
  const cave = [v3(CAVE.x, CAVE.y + 0.07, CAVE.z - 1.5), v3(CAVE.x, CAVE.y + 0.07, CAVE.z + 0.5)], land = v3(S0.x, 1.72, S0.z).addScaledVector(RUN, -0.55);
  const drop = range(0.12, 1, 7).map((k) => v3(lerp(cave[1].x, land.x, k), lerp(cave[1].y, land.y, k * k), lerp(cave[1].z, land.z, k)));
  const channel = (up: number) => range(0, STEPS - 1, STEPS - 1).flatMap((i) => { const L = LEN / STEPS; return [bed(i * L + 0.05, up), bed(i * L + L * 0.5, up), bed((i + 1) * L - 0.01, up)]; });
  const out = (up: number) => [S1.clone().addScaledVector(RUN, 0.14).setY(S1.y + up - 0.02), S1.clone().addScaledVector(RUN, 0.3).setY(S1.y - 0.08), S1.clone().addScaledVector(RUN, 0.4).setY(0.38)];
  g.add(ribbon([...cave, ...drop], 0.42, fall), ribbon([land, ...channel(0.075), ...out(0.075)], CW * 0.97, run));
  g.add(pool(BR * 0.86, 0.39, BASIN, calm), ribbon([v3(BASIN.x - 0.44, 0.4, BASIN.z + 0.66), v3(BASIN.x - 0.54, 0.47, BASIN.z + 0.8), v3(BASIN.x - 0.62, 0.42, BASIN.z + 0.92), DRAIN[1].clone().add(v3(0.04, 0.03, -0.05))], 0.23, run), drainWater(DRAIN.slice(1), 0.24, run));
  // Flut: über die Schwelle in den Schacht, dann unten aus der Höhle und die Rinne hinunter
  const mud = { streak: 0xf6e2c0, amount: 0.8 }, top = streamMaterial(anims, 0x8aa7a4, 3, mud), burst = streamMaterial(anims, 0xb5814c, 4.4, mud);
  const inlet = [v3(GATE.x + 0.12, FULL - 0.05, GATE.z - 0.75), v3(GATE.x, FULL - 0.02, GATE.z - 0.1), v3(GATE.x - 0.12, TOP + 0.14, GATE.z + 0.16), v3(SHAFT.x + 0.08, TOP + 0.16, SHAFT.z - 0.24), v3(SHAFT.x, TOP - 0.02, SHAFT.z + 0.02)];
  const wave = [v3(CAVE.x, CAVE.y + 0.42, CAVE.z - 1.6), v3(CAVE.x, CAVE.y + 0.42, CAVE.z + 0.35), ...range(0.12, 1, 8).map((k) => v3(lerp(CAVE.x, land.x, k), lerp(CAVE.y + 0.42, land.y + 0.12, k * k), lerp(CAVE.z + 0.35, land.z + 0.1, k))), ...channel(0.2), ...out(0.2)];
  const sides = [-1, 1].map((s) => { const at = wave.slice(0, 10).map((p) => p.clone().add(v3(s * 0.52, -0.18, -0.12))); return ribbon(at, 0.4, burst.mat); });
  const L = wayLength(wave), L0 = wayLength(inlet);
  g.add(ribbon(inlet, 0.62, top.mat), ribbon(wave, (k) => (k < 0.3 ? 1.25 : CW * 0.96), burst.mat), ...sides);
  anims.push((t) => { const u = cycle(t, T); top.set(u < 0.9 ? -2 : (u - 0.9) * 2.6, u > 6.2 ? (u - 6.2) * 2.6 : -1); if (u > 6.2 + L0) top.set(-2); burst.set(u < 1.7 ? -2 : (u - 1.7) * 4.2, u > 7 ? (u - 7) * 3.2 : -1); if (u > 7 + L / 3.2 + 0.4) burst.set(-2); });
  const age = (t: number) => cycle(t, T) - 1.75;
  pour(g, anims, wave, { n: 130, size: 0.085, tones: GRAVEL, time: 2.3, during: 5.2, width: 0.95, seed: 4700, age, ease: 1.1 });
  pour(g, anims, [...wave.slice(1, 14)], { n: 46, size: 0.05, tones: [SPARK, 0xffe08a], time: 1.9, during: 5.2, width: 0.9, seed: 4900, age, ease: 1.1 });
  steam(g, daylight, anims, v3(land.x, 1.85, land.z), (t) => cycle(t, T) - 2.1, { n: 9, size: 0.7, height: 1.1, life: 1.3, during: 4.8 });
  return g;
}
