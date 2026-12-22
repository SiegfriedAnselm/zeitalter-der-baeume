// Priesterhaus (Epoche 4, k_priests): ein verputztes Wohnhaus der Priester mit Ziegeldach, davor die Kapelle mit Säulen und Giebel.
// Ihre Türen öffnen sich wie von Geisterhand, so wie es Heron von Alexandria beschrieb: Das Feuer auf dem Altar erwärmt die Luft, sie drückt
// Wasser aus der Bronzekugel durch ein Rohr in einen Eimer. Der wird schwer, sinkt und zieht über Rollen an den Türwellen. Erlischt das Feuer,
// saugt die Kugel das Wasser zurück, das Gegengewicht zieht die Türen wieder zu. Links Weinlaube und Schreibtisch, rechts Vorräte.
// Alles in Metern (Platz 5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { amphora, BAND, bench, blockRing, bowl, BRONZE, column, cypress, figure, garland, GOLD, IVORY, lampStand, marble, OAK, offering, PAVING, RED } from './antike';
import { antikModel, axes, buildAntikYard, crown, doorLeaf, paving, stoneWall, type Antik, type AntikYard } from './antikhof';
import { scroll } from './bronze';
import { addCampfireFlames, addSoftSmoke } from './effekte';
import { cycle, ribbon, streamMaterial, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, stroke, yard, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 4.9, P = 0.5;
const rim = (a: number) => 4.6 + 0.12 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 1401) - 0.5) * 0.4;
/** Wohnhaus quer (First entlang X), Kapelle davor (First entlang Z). */
const HOUSE = { x: 3.75, z0: -3.05, z1: -0.35, wall: 2.75 }, CHAPEL = { x: 1.5, z0: -0.75, z1: 1.55, wall: 3.05, door: 0.0 };
const DOOR = { w: 1.5, h: 2.35 }, AXLE = P + DOOR.h + 0.42, DRUM = 0.13;
const ALTAR = v3(0, 0, 3.2), ALTAR_TOP = 0.98;
/** Getriebe rechts neben der Kapelle: Kugel, Rohr, Eimer unter der Rolle; links das Gegengewicht. */
const GLOBE = v3(2.95, 0.92, 1.35), PULLEY = v3(2.2, AXLE, 0.14), PAIL_TOP = 1.72, SINK = 0.62, WEIGHT = v3(-2.2, AXLE, 0.14);
const NOZZLE = v3(2.3, 2.12, 0.62);

// ── Ablauf ──────────────────────────────────────────

const ROUND = 26;
/** Stärke des Altarfeuers 0 … 1. */
const heat = (t: number) => track(t, [[0, 0.12], [1.2, 0.12], [3, 1], [13.5, 1], [15.5, 0.12], [ROUND, 0.12]]);
/** Wasser im Eimer 0 … 1. */
const water = (t: number) => track(t, [[3.4, 0], [8, 1], [16.4, 1], [21, 0]]);
/** Türen 0 = zu, 1 = offen; der Eimer sinkt genauso weit. */
const opened = (t: number) => track(t, [[5.4, 0], [9.6, 1], [17.6, 1], [22, 0]]);
const SWING = 1.75;

// ── Haus ────────────────────────────────────────────

function buildHouse(a: Antik) {
  const { b, m } = a, H = HOUSE, W = H.x * 2, D = H.z1 - H.z0, zc = (H.z0 + H.z1) / 2, top = P + H.wall, wall = 0xfbeed6;
  b.within(frame(v3(0, 0, zc)), () => { blockRing(b, m.marble, H.x + 0.14, D / 2 + 0.14, 0.4, -0.05, P, 0.8, 40, marble); b.slab(m.marble, -H.x, H.x, 0, P, -D / 2, D / 2, new THREE.Color(0xc9b998), { bev: 0 }); });
  const win = (x: number, w = 0.75) => ({ x, y: 1.15, w, h: 0.95 }), band = (w: number) => {
    // roter Sockelstreifen und Zierband unter der Traufe
    b.band(m.paint, v3(-w / 2, H.wall - 0.32, 0.006), v3(w / 2, H.wall - 0.32, 0.006), v3(w / 2, H.wall - 0.1, 0.006), v3(-w / 2, H.wall - 0.1, 0.006), BAND.olive, w / 0.5);
    b.slab(m.marble, -w / 2, w / 2, 0, 0.09, -0.02, 0.05, marble(w), { bev: 0.02 });
  };
  const side = (p: V, ry: number, w: number, holes: Parameters<typeof stoneWall>[3], red: Array<[number, number]>, seed: number) => b.within(frame(p, ry), () => {
    stoneWall(a, w, H.wall, holes, seed, { plaster: wall }); band(w);
    for (const [x0, x1] of red) b.quad(a.bronze.plaster, v3(x0, 0.09, 0.005), v3(x1, 0.09, 0.005), v3(x1, 0.72, 0.005), v3(x0, 0.72, 0.005), new THREE.Color(0xc2503a), 2.4);
  });
  // Vorderwand nur neben der Kapelle: dazwischen geht der Blick durch die Tempeltür in den Kultraum
  const gap = CHAPEL.x - 0.1, wf = H.x - gap;
  for (const s of [-1, 1]) side(v3(s * (gap + wf / 2), P, H.z1), 0, wf, [win(s * (2.62 - gap - wf / 2))], [[-wf / 2, wf / 2]], 3 + s);
  side(v3(0, P, H.z0), Math.PI, W, [win(-2.4), { x: 0, y: 0.02, w: 1.0, h: 2.05, door: true }, win(2.4)], [[-W / 2, -0.66], [0.66, W / 2]], 5);
  for (const s of [-1, 1]) side(v3(s * H.x, P, zc), (s * Math.PI) / 2, D, [win(0, 0.95)], [[-D / 2, D / 2]], 7 + s);
  for (const x of [-1, 1]) for (const z of [H.z0, H.z1]) b.slab(m.marble, x * H.x - 0.15, x * H.x + 0.15, P, top, z - 0.15, z + 0.15, marble(x + z), { bev: 0.015 });
  // Dach quer: First entlang X
  b.within(frame(v3(0, 0, zc), Math.PI / 2), () => crown(b, m, { x: 0, z: 0, hx: D / 2 + 0.05, hz: H.x + 0.05, y: top, k: 0.5, axesX: axes(D / 2 - 0.1, 4), axesZ: axes(H.x - 0.1, 9), slope: 0.42, seed: 31, tile: 0.5, relief: () => {
    // Giebelfeld mit goldener Sonne
    b.within(frame(v3(0, 0.42, 0.02), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.24, 0], [0.24, 0.03], [0.16, 0.06], [0.001, 0.08]], 20, () => new THREE.Color(GOLD)));
    for (let k = 0; k < 12; k++) { const q = (k / 12) * TAU, d = v3(Math.sin(q), Math.cos(q), 0); b.beam(m.gold, d.clone().multiplyScalar(0.28).add(v3(0, 0.42, 0.04)), d.clone().multiplyScalar(k % 2 ? 0.4 : 0.36).add(v3(0, 0.42, 0.04)), 0.05, 0.03, new THREE.Color(GOLD), { up: v3(0, 0, 1), w1: 0.015, bevel: 0 }); }
  } }));
}

function buildChapel(a: Antik) {
  const { b, m } = a, C = CHAPEL, zc = (C.z0 + C.z1) / 2, hz = (C.z1 - C.z0) / 2, H = C.wall, zf = C.door, T = 0.24;
  b.within(frame(v3(0, 0, zc)), () => {
    for (const [k, grow] of [[0, 0.44], [1, 0.16]] as const) { blockRing(b, m.marble, C.x + grow, hz + grow, 0.44, k ? 0.24 : -0.05, k ? P : 0.25, 0.7, 60 + k * 20, marble); b.slab(m.marble, -C.x, C.x, 0, k ? P - 0.01 : 0.22, -hz, hz, new THREE.Color(0xc9b998), { bev: 0 }); }
    for (const [y0, y1, z] of [[0, 0.125, hz + 0.44], [0.24, 0.375, hz + 0.16]] as const) b.slab(m.marble, -0.7, 0.7, y0, y1, z - 0.02, z + 0.15, marble(z), { bev: 0.012 });
  });
  paving(b, m, -C.x + 0.1, C.x - 0.1, zf - 0.7, C.z1 - 0.05, 0.42, P + 0.006, 90);
  for (const x of [-1, 1]) column(b, m, x * (C.x - 0.2), C.z1 - 0.2, P, H, 0.19, 21 + x, 20);
  // Torwand
  const w = C.x * 2;
  b.within(frame(v3(0, P, zf)), () => {
    stoneWall(a, w, H, [{ x: 0, y: 0, w: DOOR.w, h: DOOR.h, door: true, open: true }], 11, { T });
    for (const s of [-1, 1]) {
      b.slab(m.marble, s * (C.x - 0.13) - 0.13, s * (C.x - 0.13) + 0.13, 0, H, -0.05, 0.1, marble(12 + s), { bev: 0.015 });
      b.slab(m.marble, s * (C.x - 0.13) - 0.17, s * (C.x - 0.13) + 0.17, H - 0.2, H - 0.02, -0.05, 0.15, marble(14 + s), { bev: 0.015, under: true });
    }
  });
  for (const s of [-1, 1]) b.within(frame(v3(s * C.x, P, (C.z0 + zf) / 2), (s * Math.PI) / 2), () => stoneWall(a, zf - C.z0, H, [], 15 + s));
  // Kultraum dahinter: rote Wände, goldene Priesterin mit Strahlenkranz
  const z1 = zf - T, z0 = HOUSE.z0 + 1.15, xi = C.x - 0.25, y0 = P + 0.01, y1 = P + H - 0.3, red = new THREE.Color(0xc2503a), q = (p: V, r: V, lo: number, hi: number, c: THREE.Color) => b.quad(m.inner, p.clone().setY(lo), r.clone().setY(lo), r.clone().setY(hi), p.clone().setY(hi), c, 1.6, [0, 0], [0.8, 1]);
  if (b.far) q(v3(-DOOR.w / 2, 0, z1 - 0.12), v3(DOOR.w / 2, 0, z1 - 0.12), P, P + DOOR.h, new THREE.Color(0xa0603a));
  else {
    const k = [v3(-xi, 0, z1), v3(-xi, 0, z0), v3(xi, 0, z0), v3(xi, 0, z1)];
    for (let i = 0; i < 3; i++) { q(k[i], k[i + 1], y0, y0 + 1.1, red); q(k[i], k[i + 1], y0 + 1.1, y1, new THREE.Color(i === 1 ? 0x3a7dbd : 0xf6e3bd)); }
    b.quad(m.inner, v3(-xi, y0, z1), v3(xi, y0, z1), v3(xi, y0, z0), v3(-xi, y0, z0), new THREE.Color(0xe8d9ba)); b.quad(m.inner, v3(-xi, y1, z0), v3(xi, y1, z0), v3(xi, y1, z1), v3(-xi, y1, z1), new THREE.Color(0x2c66a4));
    b.band(m.innerPaint, v3(-xi, y0 + 1.1, z0 + 0.005), v3(xi, y0 + 1.1, z0 + 0.005), v3(xi, y0 + 1.32, z0 + 0.005), v3(-xi, y0 + 1.32, z0 + 0.005), BAND.palmette, 10);
    const S = v3(0, y0, z0 + 0.5), gold = new THREE.Color(GOLD), h = 1.45, by = y0 + 0.42;
    b.slab(m.inner, -0.42, 0.42, y0, y0 + 0.34, S.z - 0.34, S.z + 0.34, red, { bev: 0.015 }); b.slab(m.inner, -0.48, 0.48, y0 + 0.34, y0 + 0.42, S.z - 0.4, S.z + 0.4, marble(24), { bev: 0.015, under: true });
    figure(b, frame(S.clone().setY(by)), h, 5, { skin: new THREE.Color(0xf7e6cc), robe: gold, cloak: new THREE.Color(0x4d8fc4), hair: new THREE.Color(0xd99a3c), skinMat: m.ivory, robeMat: m.innerGold, pose: 'bless' });
    for (let i = 0; i < 13; i++) { const e = lerp(-1.8, 1.8, i / 12), p = v3(0, by + h * 0.945, S.z - 0.02), d = v3(Math.sin(e), Math.cos(e), 0); b.beam(m.innerGold, p.clone().addScaledVector(d, 0.17), p.clone().addScaledVector(d, i % 2 ? 0.36 : 0.44), 0.035, 0.015, gold, { up: v3(0, 0, 1), w1: 0.008, bevel: 0 }); }
    for (const s of [-1, 1]) lampStand(b, m, v3(s * 0.85, y0, S.z + 0.25), 0.95);
  }
  crown(b, m, { x: 0, z: zc, hx: C.x + 0.02, hz: hz + 0.02, y: P + H, k: 0.6, axesX: [-C.x + 0.2, 0, C.x - 0.2], axesZ: axes(hz - 0.2, 3), slope: 0.38, seed: 41, sides: ['front', 'left', 'right'], gables: [1], tile: 0.42, relief: () => relief(a) });
}

function relief(a: Antik) {
  // Flammenschale zwischen zwei Mohnzweigen
  const { b, m } = a, gold = new THREE.Color(GOLD);
  bowl(b, m.gold, v3(0, 0.16, 0.08), 0.26, gold); b.beam(m.gold, v3(0, 0, 0.08), v3(0, 0.17, 0.08), 0.1, 0.06, gold, { bevel: 0.2 });
  for (const [x, h, c] of [[-0.1, 0.24, 0xe8622a], [0.1, 0.26, 0xe8622a], [0, 0.4, 0xffb53a]] as const) b.blob(m.marble, v3(x, 0.3 + h / 2, 0.06), 0.08, h * 0.6, 0.04, new THREE.Color(c), 1, 1, 0, 8, 6);
  for (const s of [-1, 1]) { b.tube(m.gold, range(0, 1, 8).map((k) => v3(s * (0.4 + k * 1.15), 0.1 + 0.22 * Math.sin(k * 2.6), 0.05)), [0.03, 0.028, 0.026, 0.022, 0.02, 0.016, 0.012, 0.01, 0.006], gold, 5); if (!b.far) for (let k = 0; k < 9; k++) { const q = k / 9; b.within(frame(v3(s * (0.5 + q * 1.0), 0.12 + 0.22 * Math.sin(q * 2.6), 0.06), 0, 0, -s * (k % 2 ? 0.5 : 2.2)), () => b.blob(m.marble, v3(0, 0.09, 0), 0.035, 0.09, 0.02, shade(IVORY, k, 0.05), k, 1, 0, 6, 4)); } }
}

/** Altar mit Luftkammer: Von hier führt ein Bronzerohr zur Wasserkugel. */
function buildAltar(a: Antik) {
  const { b, m } = a, w = 0.62, d = 0.44;
  b.within(frame(ALTAR), () => {
    b.slab(m.marble, -w - 0.22, w + 0.22, 0, 0.14, -d - 0.22, d + 0.22, marble(71), { bev: 0.02 });
    b.slab(m.marble, -w, w, 0.14, 0.78, -d, d, marble(72), { bev: 0 });
    b.slab(m.marble, -w - 0.09, w + 0.09, 0.78, 0.9, -d - 0.09, d + 0.09, marble(73), { bev: 0.018, under: true });
    for (let r = 0; r < 4; r++) b.within(frame(v3(0, 0, 0), (r * Math.PI) / 2), () => { const hw = r % 2 ? d : w, hd = (r % 2 ? w : d) + 0.004; b.band(m.paint, v3(-hw, 0.64, hd), v3(hw, 0.64, hd), v3(hw, 0.76, hd), v3(-hw, 0.76, hd), BAND.meander, (hw * 2) / 0.12); b.band(m.paint, v3(-hw - 0.08, 0.79, hd + 0.09), v3(hw + 0.08, 0.79, hd + 0.09), v3(hw + 0.08, 0.885, hd + 0.09), v3(-hw - 0.08, 0.885, hd + 0.09), BAND.leaf, (hw * 2) / 0.13); });
    for (const s of [-1, 0]) garland(b, m, v3(s * w + 0.04, 0.6, d + 0.04), v3((s + 1) * w - 0.04, 0.6, d + 0.04), 0.14, v3(0, 0, 1), 60 + s * 70);
    b.slab(m.bronze, -0.42, 0.42, 0.9, 0.95, -0.3, 0.3, new THREE.Color(BRONZE), { bev: 0.015 });
    b.blob(m.clay, v3(0, 0.95, 0), 0.36, 0.05, 0.25, new THREE.Color(0x6c625a), 3, 0.9, 0.08, 14, 6);
    for (let k = 0; k < 6; k++) { const q = k * 1.05; b.beam(m.wood, pol(q, 0.25, 0.99), pol(q + 2.7, 0.08, 1.07), 0.055, 0.055, shade(0x7a543a, k, 0.15), { bevel: 0.26 }); }
  });
}

/** Bronzekugel, Rohre, Rollen und Führung des Eimers. */
function buildEngine(a: Antik, t: UrzeitBuilder) {
  const { b, m } = a, c = new THREE.Color(BRONZE), gold = new THREE.Color(GOLD), G = GLOBE, r = 0.4;
  // Sockel und Kugel mit Reifen
  b.slab(m.marble, G.x - 0.36, G.x + 0.36, 0, 0.3, G.z - 0.36, G.z + 0.36, marble(81), { bev: 0.025 });
  b.within(frame(G), () => {
    b.lathe(m.bronze, [[0.24, -0.62], [0.2, -0.5], [0.17, -0.38]], 18, () => c);
    b.lathe(m.bronze, range(-1.5, 1.5, 12).map((k) => [Math.max(0.001, Math.cos(k) * r), Math.sin(k) * r] as [number, number]), 28, () => c);
    b.lathe(m.gold, [[r, -0.045], [r + 0.02, -0.035], [r + 0.02, 0.035], [r, 0.045]], 28, () => gold);
    if (!b.far) for (let k = 0; k < 12; k++) b.blob(m.gold, pol((k / 12) * TAU, r + 0.02, 0), 0.02, 0.02, 0.02, gold, k, 1, 0, 6, 4);
  });
  const pipe = (pts: V[], q: number) => { const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2).getPoints(b.far ? 6 : 22); b.tube(m.bronze, curve, [q], c, 9); };
  // Luftrohr vom Altar, Wasserrohr hinauf zum Eimer
  pipe([v3(ALTAR.x + 0.6, 0.35, ALTAR.z - 0.1), v3(1.1, 0.33, 3.05), v3(1.3, 0.09, 2.95), v3(2.6, 0.08, 2.1), v3(2.92, 0.12, 1.85), v3(2.95, 0.72, 1.74)], 0.045);
  pipe([v3(G.x, G.y + r - 0.02, G.z), v3(G.x, 1.95, G.z), v3(G.x - 0.1, 2.24, G.z - 0.1), v3(NOZZLE.x + 0.1, 2.26, NOZZLE.z + 0.1), v3(NOZZLE.x, NOZZLE.y, NOZZLE.z)], 0.035);
  for (const [px, pz] of [[1.75, 2.63], [2.4, 2.22]]) b.slab(m.marble, px - 0.09, px + 0.09, 0, 0.05, pz - 0.09, pz + 0.09, marble(px), { bev: 0.01 });
  // Masten mit Rolle: rechts Eimer, links Gegengewicht
  for (const [q, s] of [[PULLEY, 1], [WEIGHT, -1]] as const) {
    const x = q.x + s * 0.0, z = q.z - 0.24;
    b.slab(m.marble, x - 0.17, x + 0.17, 0, 0.16, z - 0.17, z + 0.17, marble(83 + s), { bev: 0.02 });
    b.block(m.wood, x, (q.y + 0.35) / 2, z, 0.13, q.y + 0.35, 0.13, shade(OAK, s + 4, 0.05), 'y', 0.14);
    b.block(m.wood, x, q.y + 0.24, z + 0.19, 0.11, 0.11, 0.62, shade(OAK, s + 7, 0.05), 'z', 0.14);
    b.beam(m.wood, v3(x, q.y - 0.25, z), v3(x, q.y + 0.2, z + 0.34), 0.07, 0.07, shade(OAK, s + 9, 0.05), { bevel: 0.2 });
    b.blob(m.gold, v3(x, q.y + 0.4, z), 0.08, 0.09, 0.08, gold, 1, 1, 0, 10, 7);
    for (const f of [-1, 1]) b.block(m.bronze, x + s * 0.09, q.y + 0.1, q.z + f * 0.05, 0.03, 0.26, 0.014, c, 'y', 0);
  }
  // Seile über der Tür: von den Türwellen zu den Rollen
  if (t.hi) for (const s of [-1, 1]) t.tube(t.m.rope, [v3(s * (DOOR.w / 2), AXLE, 0.14 + DRUM), v3(s * PULLEY.x, AXLE + DRUM * 0.95, 0.14)], 0.013, v3(0, 1, 0), new THREE.Color(0xe8c896), { sides: 5 });
  for (const s of [-1, 1]) for (const y of [AXLE - 0.16, AXLE + 0.16]) b.block(m.bronze, s * DOOR.w / 2, y, 0.08, 0.1, 0.05, 0.2, c, 'z', 0.1);
  // Seil quer: rechte und linke Welle drehen gegenläufig zusammen
  if (t.hi) t.tube(t.m.rope, [v3(-DOOR.w / 2 + DRUM, AXLE + 0.05, 0.14), v3(DOOR.w / 2 - DRUM, AXLE - 0.05, 0.14)], 0.011, v3(0, 0, 1), new THREE.Color(0xe8c896), { sides: 5 });
}

/** Weinlaube links: vier Pfosten, Latten, Weinblätter und Trauben, darunter Schreibtisch und Bank. */
function buildArbour(a: Antik, t: UrzeitBuilder) {
  const { b, m, bronze } = a, x0 = -3.95, x1 = -2.35, z0 = 0.35, z1 = 2.05, H = 2.25;
  for (const x of [x0, x1]) for (const z of [z0, z1]) column(b, m, x, z, 0.06, H - 0.1, 0.11, 60 + x + z, 12);
  for (const x of [x0, x1]) b.block(m.wood, x, H + 0.03, (z0 + z1) / 2, 0.13, 0.14, z1 - z0 + 0.5, shade(OAK, x), 'z', 0.12);
  for (let k = 0; k < (b.far ? 4 : 8); k++) b.block(m.wood, (x0 + x1) / 2, H + 0.14, lerp(z0 - 0.15, z1 + 0.15, k / (b.far ? 3 : 7)), x1 - x0 + 0.5, 0.08, 0.07, shade(OAK, k + 20), 'x', 0.12);
  paving(b, m, x0 - 0.15, x1 + 0.15, z0 - 0.15, z1 + 0.15, 0.4, 0.06, 300);
  // Reben am Pfosten, Blätter obenauf
  for (const [x, z] of [[x0, z1], [x1, z0]]) b.tube(m.wood, range(0, 1, 14).map((k) => v3(x + Math.sin(k * 11) * 0.14, k * (H + 0.18), z + Math.cos(k * 11) * 0.14)), [0.035, 0.03, 0.026], new THREE.Color(0x8a6848), 6);
  const n = b.far ? 60 : 620;
  for (let i = 0; i < n; i++) {
    const x = lerp(x0 - 0.3, x1 + 0.3, hash01(i * 3 + 1)), z = lerp(z0 - 0.3, z1 + 0.3, hash01(i * 3 + 2)), y = H + 0.16 + hash01(i * 3) * 0.2 - (i % 5 === 0 ? 0.35 * hash01(i) : 0), s = (b.far ? 0.3 : 0.12) * (0.7 + hash01(i + 9) * 0.6), q = hash01(i + 4) * TAU, u = pol(q, s, (hash01(i + 5) - 0.6) * s * 0.7), w = pol(q + 1.4, s * 0.8, (hash01(i + 6) - 0.5) * s * 0.6), p = v3(x, y, z);
    b.quad(m.plant, p.clone().sub(u), p.clone().add(w), p.clone().add(u), p.clone().sub(w), shade(i % 4 ? 0x7da548 : 0xa4b850, i, 0.18));
  }
  for (let k = 0; k < (b.far ? 0 : 11); k++) { const p = v3(lerp(x0, x1, hash01(k + 70)), H - 0.02, lerp(z0, z1, hash01(k + 90))); for (let j = 0; j < 13; j++) { const y = j / 13, r = 0.06 * (1 - y); b.blob(m.marble, p.clone().add(pol(j * 2.4, r, -y * 0.22)), 0.027, 0.027, 0.027, shade(k % 3 ? 0x6a3a78 : 0x9ab84a, j + k, 0.15), j, 1, 0, 6, 4); } }
  // Schreibtisch mit Schriftrollen
  b.within(frame(v3(-3.2, 0.06, 1.1), 0.12), () => {
    b.slab(m.marble, -0.55, 0.55, 0.66, 0.74, -0.32, 0.32, marble(91), { bev: 0.02, under: true });
    for (const s of [-1, 1]) b.slab(m.marble, s * 0.38 - 0.06, s * 0.38 + 0.06, 0, 0.66, -0.23, 0.23, marble(92 + s), { bev: 0 });
    if (b.far) return;
    b.grid(bronze.cloth, range(-0.2, 0.2, 10), [-0.13, 0.13], (x, z) => ({ p: v3(x, 0.745 + 0.02 * Math.pow(Math.abs(x) / 0.2, 6), z), uv: [x, z], c: new THREE.Color(0xf6e6c0) }), { flip: true });
    for (const s of [-1, 1]) scroll(b, bronze, s * 0.22, 0.77, 0, 0.03, 0.3, 3 + s);
    for (let k = 0; k < 6; k++) stroke(t, range(-0.17, 0.15 - (k % 3) * 0.04, 12).map((x) => v3(x, 0.748, -0.1 + k * 0.038 + 0.004 * Math.sin(x * 160))), () => v3(0, 1, 0), 0.007, 0x4a3428);
    for (let k = 0; k < 4; k++) b.within(frame(v3(0.42, 0.775 + (k === 3 ? 0.05 : 0), -0.15 + (k % 3) * 0.075 + (k === 3 ? 0.04 : 0)), Math.PI / 2), () => b.lathe(bronze.cloth, [[0.001, 0], [0.03, 0], [0.03, 0.02], [0.001, 0.02]], 8, () => new THREE.Color(0xf2dfb4)));
    amphora(b, m, v3(-0.42, 0.74, -0.12), 0.24, 95);
  });
  bench(b, m, frame(v3(-3.2, 0.06, 0.5)), 97);
}

function buildGoods(a: Antik) {
  const { b, m } = a;
  // Speisung der Priester: Krüge, Fruchtkörbe, eine Schale Münzen
  for (const [i, [x, z, h]] of ([[3.75, 0.25, 1.0], [4.15, 0.7, 0.8], [3.3, 0.12, 0.85], [-1.95, 1.9, 0.62], [4.05, 0.05, 0.7]] as const).entries()) amphora(b, m, v3(x, 0, z), h, 101 + i);
  offering(b, m, v3(-0.98, 0, 3.55), 0.24, 5); offering(b, m, v3(1.2, 0, 3.62), 0.27, 6); offering(b, m, v3(-1.42, 0, 3.15), 0.2, 8);
  b.within(frame(v3(-1.15, 0, 2.65)), () => {
    b.lathe(m.marble, [[0.2, 0], [0.2, 0.06], [0.11, 0.1], [0.1, 0.62], [0.17, 0.68], [0.17, 0.72], [0.001, 0.72]], 20, () => marble(111));
    bowl(b, m.gold, v3(0, 0.72, 0), 0.22, new THREE.Color(GOLD));
    if (!b.far) for (let k = 0; k < 26; k++) { const q = k * 2.4, r = 0.15 * Math.sqrt(k / 26); b.within(frame(pol(q, r, 0.79 + (0.15 - r) * 0.3), q, 0.3 * hash01(k), 0.3 * hash01(k + 4)), () => b.lathe(m.gold, [[0.001, 0], [0.032, 0], [0.032, 0.009], [0.001, 0.009]], 10, () => shade(k % 4 ? GOLD : 0xe2e2da, k, 0.1))); }
  });
  cypress(b, m, v3(4.15, 0, -1.6), 4.3, 3); cypress(b, m, v3(-4.15, 0, -1.6), 4.0, 5);
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) b.blob(m.marble, pol(k * 0.7, 0.33, 0.02).add(v3(s * 4.15, 0, -1.6)), 0.12, 0.08, 0.1, pick(PAVING, k), k, 0.8, 0.05, 8, 5);
}

const doorMove = (s: number) => (o: THREE.Object3D, t: number) => { o.rotation.y = s * SWING * opened(cycle(t, ROUND)); };
const S: AntikYard = {
  key: 'priesterhaus-1', distance: 60,
  fill: (t, a) => {
    yard(t, R, rim, (x, z) => 0.8 + 0.2 * smoothstep(Math.max(Math.abs(x) - HOUSE.x, Math.abs(z + 1.7) - 1.4), 0.1, 0.8), 0.9);
    paving(a.b, a.m, -0.95, 0.95, 2.0, 4.6, 0.46, 0.1, 200, (x, z) => Math.hypot(x, z) < 4.5);
    buildHouse(a); buildChapel(a); buildAltar(a); buildEngine(a, t); buildArbour(a, t); buildGoods(a);
    dressYard(t, R, rim, 80, 90, (x, z) => !(Math.abs(x) < 4 && z < -0.1) && Math.abs(x) > 1.05 && !(x < -2 && z < 2.4) && !(x > 1.6 && x < 3.5 && z < 3.2 && z > -0.2));
  },
  moving: [
    ...[-1, 1].map((s) => ({ name: `tuer${s}`, at: v3(s * (DOOR.w / 2 - 0.02), P + 0.02, -0.1), build: (_t: UrzeitBuilder, a: Antik) => doorLeaf(a, -s, DOOR.w / 2 - 0.022, DOOR.h - 0.05, 120 + s), move: doorMove(s) })),
    ...[-1, 1].map((s) => ({
      // Welle über dem Türpfosten mit aufgewickeltem Seil
      name: `welle${s}`, at: v3(s * (DOOR.w / 2), AXLE, 0.14),
      build: (t: UrzeitBuilder, a: Antik) => { a.b.lathe(a.m.wood, [[0.001, -0.2], [0.05, -0.2], [0.05, -0.12], [DRUM, -0.11], [DRUM - 0.02, -0.08], [DRUM - 0.02, 0.08], [DRUM, 0.11], [0.05, 0.12], [0.05, 0.2], [0.001, 0.2]], 18, (_q, k) => shade(k > 2 && k < 7 ? OAK : RED, k, 0.06)); t.coil(v3(0, 0, 0), v3(0, 1, 0), DRUM - 0.02, 4, 0.014, s); for (let k = 0; k < 3; k++) a.b.block(a.m.gold, Math.sin((k / 3) * TAU) * 0.08, 0.125, Math.cos((k / 3) * TAU) * 0.08, 0.03, 0.02, 0.03, new THREE.Color(GOLD)); },
      move: doorMove(s),
    })),
    ...[[PULLEY, 1, 'r'], [WEIGHT, -1, 'l']].map(([q, s, n]) => ({
      name: `rolle-${n}`, at: q as V,
      build: (_t: UrzeitBuilder, a: Antik) => a.b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { a.b.lathe(a.m.wood, [[0.001, -0.035], [0.15, -0.035], [0.125, 0], [0.15, 0.035], [0.001, 0.035]], 22, (_q, k) => shade(k === 2 ? 0x8a6040 : OAK, k, 0.05)); for (let k = 0; k < 4; k++) { const d = pol((k / 4) * TAU, 0.085, 0.038); a.b.blob(a.m.gold, d, 0.022, 0.012, 0.022, new THREE.Color(GOLD), k, 1, 0, 7, 4); } }),
      move: (o: THREE.Object3D, t: number) => { o.rotation.z = -(s as number) * (SINK / 0.13) * opened(cycle(t, ROUND)); },
    })),
    {
      name: 'eimer', at: v3(PULLEY.x + 0.13, PAIL_TOP, PULLEY.z),
      build: (_t, a) => {
        const { b, m } = a, c = new THREE.Color(BRONZE), r = 0.23;
        b.lathe(m.bronze, [[0.001, -0.42], [r * 0.7, -0.42], [r, -0.05], [r * 1.08, -0.03], [r * 1.08, 0], [r * 0.94, 0], [r * 0.64, -0.38], [0.001, -0.38]], 24, (_q, k) => (k === 3 || k === 4 ? new THREE.Color(GOLD) : c));
        b.tube(m.bronze, range(-1, 1, 10).map((k) => v3(k * r, 0.3 * (1 - k * k), 0)), [0.013], c, 5);
      },
      move: (o, t) => { o.position.y = -SINK * opened(cycle(t, ROUND)); },
    },
    {
      name: 'eimerseil', at: v3(PULLEY.x + 0.13, AXLE, PULLEY.z),
      build: (t) => t.tube(t.m.rope, [v3(0, 0, 0), v3(0, -1, 0)], t.hi ? 0.014 : 0.025, v3(0, 0, 1), new THREE.Color(0xe8c896), { sides: t.hi ? 5 : 3 }),
      move: (o, t) => { o.scale.y = AXLE - PAIL_TOP - 0.3 + SINK * opened(cycle(t, ROUND)); },
    },
    {
      name: 'gewicht', at: v3(WEIGHT.x - 0.13, 0.95, WEIGHT.z),
      build: (_t, a) => { const { b, m } = a; b.lathe(m.marble, [[0.001, -0.26], [0.13, -0.26], [0.16, -0.2], [0.14, 0.02], [0.09, 0.07], [0.001, 0.08]], 18, () => marble(131)); b.lathe(m.bronze, [[0.15, -0.14], [0.17, -0.13], [0.168, -0.08], [0.147, -0.07]], 18, () => new THREE.Color(BRONZE)); b.blob(m.bronze, v3(0, 0.1, 0), 0.03, 0.04, 0.03, new THREE.Color(BRONZE), 1, 1, 0, 8, 5); },
      move: (o, t) => { o.position.y = SINK * opened(cycle(t, ROUND)); },
    },
    {
      name: 'gewichtseil', at: v3(WEIGHT.x - 0.13, AXLE, WEIGHT.z),
      build: (t) => t.tube(t.m.rope, [v3(0, 0, 0), v3(0, -1, 0)], t.hi ? 0.014 : 0.025, v3(0, 0, 1), new THREE.Color(0xe8c896), { sides: t.hi ? 5 : 3 }),
      move: (o, t) => { o.scale.y = AXLE - 1.05 - SINK * opened(cycle(t, ROUND)); },
    },
  ],
};

export const priesterhausModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Wasser zwischen Kugel und Eimer und das Feuer, das alles antreibt. */
function engineEffects(g: THREE.Group, anims: Anim[]) {
  const jet = streamMaterial(anims, 0x86adb2, 2.2, { amount: 0.8 }), bottom = PAIL_TOP - 0.3 - SINK;
  g.add(ribbon(range(0, 1, 9).map((k) => v3(NOZZLE.x + 0.03 * k, lerp(NOZZLE.y, bottom, k * k), lerp(NOZZLE.z - 0.02, PULLEY.z + 0.06, Math.sqrt(k)))), 0.055, jet.mat));
  const inside = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x7fa9b2, roughness: 0.25, envMapIntensity: 0.8 }));
  inside.userData.live = true; g.add(inside);
  const step = (time: number) => {
    const t = cycle(time, ROUND), w = water(t), y = PAIL_TOP - SINK * opened(t) - 0.38 + 0.31 * w;
    inside.visible = w > 0.02; inside.position.set(PULLEY.x + 0.13, y, PULLEY.z); inside.scale.setScalar(0.15 + 0.06 * w);
    // Strahl endet am Wasserspiegel: Länge bis dorthin
    jet.set(t < 3.2 || t > 9 ? 0 : Math.min((t - 3.2) * 3.5, NOZZLE.y - y + 0.12), t > 8 ? (t - 8) * 3 : -1);
  };
  step(0);
  anims.push(step);
}

/** Priesterhaus fürs Spiel: Altarfeuer lodert auf und sinkt zusammen, dazu Wasser im Eimer und Rauch aus der Küche. */
export function buildPriesterhaus(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S);
  const fire = new THREE.Group();
  fire.position.copy(ALTAR).setY(ALTAR_TOP); g.add(fire);
  addCampfireFlames(fire, daylight, anims, { x: 0, y: 0, z: 0, radius: 0.26, height: 0.85, dayOpacity: 0.9, seed: 3, halo: true, light: true, lightIntensity: 7, lightRange: 12 });
  anims.push((t) => { const h = heat(cycle(t, ROUND)); fire.scale.set(0.55 + 0.45 * h, 0.3 + 0.7 * h, 0.55 + 0.45 * h); });
  addSoftSmoke(g, daylight, anims, ALTAR.clone().setY(1.7), { opacity: 0.12, size: 0.6 });
  engineEffects(g, anims);
  return g;
}
