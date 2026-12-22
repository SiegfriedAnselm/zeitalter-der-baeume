// Bildhauer (Epoche 4, s_artists): links die offene Werkstatt mit Büsten, Farbtöpfen und Modellen, dahinter rechts wächst eine Götterfigur von über
// drei Metern aus dem rohen Block, noch im Gerüst. Vorn rechts sägt Wasserkraft: Aus dem Löwenkopf fällt das Wasser aufs Rad, die Kurbel
// schiebt über eine Stange das Sägegatter hin und her, und die Blätter sinken langsam in den Marmor, bis der Schnitt fertig ist und das Gatter
// hochgeht. Das Wasser läuft durch Trog und Rinne in einen Gully. Vorn links hängt ein Block im Dreibein und schwingt leicht am Seil.
// Alles in Metern (Platz 4,5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { BLUE, blockRing, BRONZE, column, figure, GOLD, marble, OAK, RED, type FigureOpts } from './antike';
import { antikModel, axes, buildAntikYard, crown, drainChannel, drainWater, lionHead, paving, spout, stoneWall, type Antik, type AntikYard } from './antikhof';
import { cycle, poolMaterial, ribbon, track, waterMaterial } from './fliessen';
import { hash01, type BauKit } from './kit';
import { bucketWheel, horse, owl } from './kultur';
import { frame, pol, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, yard } from './urzeit';

const { smoothstep } = THREE.MathUtils;

const R = 4.4;
const rim = (a: number) => 4.1 + 0.11 * Math.sin(a * 3 + 0.4) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 2501) - 0.5) * 0.4;
const SHED = { x: -1.5, z: -2.15, hx: 1.9, hz: 1.05, H: 2.3, P: 0.22 };
/** Göttin im Gerüst. */
const G = v3(1.85, 0, -1.75), GH = 3.1, GY = 0.34;
/** Wasserrad, Kurbel, Säge. */
const W = v3(3.05, 0.74, 0.35), WR = 0.52, MOUTH = v3(W.x, 1.55, W.z - 0.42), CX = 2.42, CR = 0.17, ROD = 0.86, SAW_X = 2.1, CUT_Z = 2.25, SPIN = 2.1;
const BLOCK = { hx: 0.36, hz: 0.42, y0: 0.2, y1: 0.98 };
const TROUGH = { x0: W.x - 0.3, x1: W.x + 0.3, z0: W.z - 0.42, z1: W.z + 0.86, h: 0.2 };
const DRAIN = [v3(W.x, 0.13, TROUGH.z1 + 0.02), v3(W.x - 0.02, 0.1, TROUGH.z1 + 0.5), v3(W.x - 0.25, 0.08, TROUGH.z1 + 0.95)];
/** Dreibein mit hängendem Block. */
const T = v3(-2.0, 0, 1.85), TOP = 2.55, HANG = 1.72;

const ROUND = 26;
/** Unterkante der Sägeblätter: sinkt im Schnitt, hebt sich, neuer Schnitt. */
const blade = (t: number) => track(cycle(t, ROUND), [[0, BLOCK.y1 + 0.16], [1.2, BLOCK.y1 + 0.01], [21, 0.36], [22, 0.36], [24.6, BLOCK.y1 + 0.16], [26, BLOCK.y1 + 0.16]]);
const EDGE = 0.13;
/** Stand der Säge: Kurbelzapfen, Lager am Gatter, Neigung der Stange. */
function saw(t: number) {
  const q = t * SPIN, py = W.y + Math.cos(q) * CR, pz = W.z + Math.sin(q) * CR, y = blade(t) + EDGE, dy = y - py, z = pz + Math.sqrt(ROD * ROD - dy * dy);
  return { py, pz, y, z, tilt: -Math.atan2(dy, z - pz) };
}
const FRAME = 2.05;

const stoneOpts = (m: Antik['m'], painted: number): FigureOpts => painted
  ? { skin: new THREE.Color(0xf2d2ac), robe: new THREE.Color(painted), cloak: new THREE.Color(GOLD), hair: new THREE.Color(0x9a5a30), skinMat: m.marble, robeMat: m.marble, pose: 'bowl' }
  : { skin: new THREE.Color(0xfbf5e9), robe: new THREE.Color(0xf6eee0), cloak: new THREE.Color(0xf1e7d5), hair: new THREE.Color(0xefe3ce), skinMat: m.marble, robeMat: m.marble, pose: 'staff' };

/** Roher Bruchstein mit gebrochenen Kanten. */
function rough(a: Antik, x: number, z: number, y0: number, y1: number, hx: number, hz: number, seed: number, ry = 0, n = a.b.far ? 1 : 3) {
  const { b, m } = a;
  b.within(frame(v3(x, 0, z), ry), () => {
    for (let j = 0; j < n; j++) for (const s of b.far ? [0] : [-1, 1]) {
      const h = (y1 - y0) / n, k = hash01(seed + j * 3 + s) * 0.06, w = b.far ? hx : hx / 2;
      b.slab(m.marble, s * w - w + (s < 0 ? -k : 0), s * w + w + (s > 0 ? k : 0), y0 + j * h, y0 + (j + 1) * h + 0.004, -hz - hash01(seed + j + s * 5) * 0.06, hz + hash01(seed + j * 2 + s) * 0.07, marble(seed + j * 2 + s), { bev: 0.035 });
    }
  });
}

/** Büste auf kleinem Fuß, `h` hoch. */
function bust(a: Antik, h: number, hair: number, skin = 0xfbf5e9) {
  const { b, m } = a, c = new THREE.Color(skin), q = new THREE.Color(hair);
  b.lathe(m.marble, [[h * 0.2, 0], [h * 0.2, h * 0.06], [h * 0.1, h * 0.12], [h * 0.12, h * 0.2]], b.far ? 6 : 14, () => marble(5));
  b.blob(m.marble, v3(0, h * 0.31, 0), h * 0.3, h * 0.16, h * 0.17, c, 1, 1, 0, 14, 8);
  b.tube(m.marble, [v3(0, h * 0.36, 0), v3(0, h * 0.58, h * 0.015)], [h * 0.125, h * 0.095], c, 10);
  b.blob(m.marble, v3(0, h * 0.7, h * 0.02), h * 0.145, h * 0.195, h * 0.165, c, 2, 1, 0, 16, 11);
  b.blob(m.marble, v3(0, h * 0.755, -h * 0.045), h * 0.17, h * 0.175, h * 0.17, q, 3, 1, 0, 14, 9);
  if (b.far) return;
  b.beam(m.marble, v3(0, h * 0.75, h * 0.175), v3(0, h * 0.665, h * 0.215), h * 0.028, h * 0.03, c, { w1: h * 0.05, bevel: 0.2 });
  for (let k = 0; k < 11; k++) { const w = -1.45 + (k / 10) * 2.9; b.blob(m.marble, v3(Math.sin(w) * h * 0.152, h * (0.84 - 0.05 * Math.abs(w)), Math.cos(w) * h * 0.145), h * 0.04, h * 0.04, h * 0.04, q, k, 1, 0, 7, 5); }
  for (const s of [-1, 1]) b.blob(m.marble, v3(s * h * 0.058, h * 0.72, h * 0.168), h * 0.02, h * 0.013, h * 0.01, new THREE.Color(0x5a4a3c), 1, 1, 0, 6, 4);
  b.beam(m.marble, v3(-h * 0.035, h * 0.615, h * 0.168), v3(h * 0.035, h * 0.615, h * 0.168), h * 0.014, h * 0.012, new THREE.Color(0xd99a86), { bevel: 0.2 });
}

function buildShed(a: Antik) {
  const { b, m, bronze } = a, S = SHED, w = S.hx * 2, d = S.hz * 2, y = S.P;
  b.within(frame(v3(S.x, 0, S.z)), () => {
    blockRing(b, m.marble, S.hx + 0.12, S.hz + 0.14, 0.36, -0.05, y, 0.7, 10, marble); b.slab(m.marble, -S.hx, S.hx, 0, y - 0.01, -S.hz, S.hz, new THREE.Color(0xc9b998), { bev: 0 });
    paving(b, m, -S.hx + 0.1, S.hx - 0.1, -S.hz + 0.2, S.hz - 0.05, 0.42, y + 0.008, 30);
    b.within(frame(v3(0, y, -S.hz + 0.05), Math.PI), () => { stoneWall(a, w, S.H, [-0.95, 0.95].map((x) => ({ x, y: 1.25, w: 0.66, h: 0.7 })), 3, { plaster: 0xf4d9a6, back: true }); b.quad(bronze.plaster, v3(-S.hx, 0, 0.006), v3(S.hx, 0, 0.006), v3(S.hx, 0.5, 0.006), v3(-S.hx, 0.5, 0.006), new THREE.Color(0xb8583c), 2.4); });
    b.within(frame(v3(-S.hx + 0.05, y, 0), -Math.PI / 2), () => { stoneWall(a, d - 0.1, S.H, [], 5, { plaster: 0xf4d9a6, back: true }); b.quad(bronze.plaster, v3(-S.hz, 0, 0.006), v3(S.hz, 0, 0.006), v3(S.hz, 0.5, 0.006), v3(-S.hz, 0.5, 0.006), new THREE.Color(0xb8583c), 2.4); });
    for (const x of axes(S.hx - 0.16, 4)) column(b, m, x, S.hz - 0.16, y, S.H, 0.13, 50 + x * 3, 16);
    column(b, m, S.hx - 0.16, -S.hz + 0.3, y, S.H, 0.13, 61, 16);
    b.within(frame(v3(0, 0, 0), Math.PI / 2), () => crown(b, m, { x: 0, z: 0, hx: S.hz, hz: S.hx, y: y + S.H, k: 0.44, axesX: [-S.hz + 0.16, 0, S.hz - 0.16], axesZ: axes(S.hx - 0.16, 6), slope: 0.42, seed: 71, gables: [1, -1], tile: 0.48, relief: () => { if (!b.far) b.within(frame(v3(0, 0.02, 0.06)), () => owl(b, m, 0.4, new THREE.Color(GOLD))); } }));
    // Werkbank mit Modellen, Farbtöpfen und Meißeln
    b.within(frame(v3(0.45, y, -0.35)), () => {
      b.slab(m.wood, -0.95, 0.95, 0.68, 0.76, -0.3, 0.3, shade(OAK, 3), { bev: 0.014, under: true });
      for (const x of [-0.82, 0.82]) for (const z of [-0.22, 0.22]) b.beam(m.wood, v3(x, 0, z), v3(x * 0.96, 0.69, z), 0.08, 0.08, shade(OAK, x * 9 + z), { bevel: 0.15 });
      b.within(frame(v3(-0.62, 0.76, 0), 0.2), () => bust(a, 0.52, 0xc98a3c, 0xf6dcc0));
      b.within(frame(v3(0.55, 1.03, 0), 1.2), () => horse(b, m, 0.42, new THREE.Color(0xf4ead6), new THREE.Color(GOLD), BLUE, m.marble, 4)); b.slab(m.marble, 0.42, 0.68, 0.76, 0.82, -0.12, 0.12, marble(80), { bev: 0.01 }); b.beam(m.bronze, v3(0.55, 0.82, 0), v3(0.55, 0.98, 0), 0.025, 0.025, new THREE.Color(BRONZE), { bevel: 0 });
      if (b.far) return;
      for (let k = 0; k < 5; k++) b.within(frame(v3(-0.25 + k * 0.12, 0.76, 0.12 - (k % 2) * 0.13)), () => { b.lathe(m.clay, [[0.035, 0], [0.05, 0.03], [0.046, 0.085], [0.038, 0.085], [0.04, 0.066]], 12, () => new THREE.Color(0xd98a5c)); b.lathe(m.marble, [[0.041, 0.068], [0.001, 0.07]], 12, () => new THREE.Color([RED, BLUE, 0xe8b23c, 0x5f9a50, 0xf6efe0][k])); });
      for (let k = 0; k < 4; k++) b.beam(k % 2 ? m.bronze : m.wood, v3(0.05 + k * 0.08, 0.775, 0.24), v3(0.1 + k * 0.08, 0.775, -0.04), 0.022, 0.022, new THREE.Color(k % 2 ? BRONZE : OAK), { bevel: 0.2 });
    });
    // Wandbord links mit Büsten und Köpfen
    b.within(frame(v3(-S.hx + 0.34, y, -0.1), Math.PI / 2), () => {
      for (const [j, yy] of [0.55, 1.3].entries()) { b.slab(m.wood, -0.72, 0.72, yy, yy + 0.05, -0.16, 0.16, shade(OAK, 9 + j), { bev: 0.01, under: true }); for (let k = 0; k < (b.far ? 2 : 3); k++) b.within(frame(v3(-0.48 + k * 0.48, yy + 0.05, 0), (k - 1) * 0.25), () => bust(a, 0.46 + hash01(k + j * 4) * 0.1, [0xf0e6d4, 0x8f5a34, 0xe8b23c, 0xf0e6d4][(k + j) % 4], j && k === 1 ? 0xf2cfa6 : 0xfbf5e9)); }
      for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.7, 0, -0.1), v3(s * 0.7, 1.36, -0.1), 0.06, 0.08, shade(OAK, 14 + s), { bevel: 0.15 });
    });
  });
}

/** Die große Göttin: oben fertig, unten noch im rohen Block; Gerüst mit Bohlen und Leiter. */
function buildGoddess(a: Antik) {
  const { b, m } = a;
  rough(a, G.x, G.z, 0, GY, 0.78, 0.72, 100);
  b.within(frame(G), () => {
    figure(b, frame(v3(0, GY, 0), 0.1), GH, 41, stoneOpts(m, 0));
    // Stehen gebliebener Stein: hinten hoch, seitlich und vorn niedriger
    const chunks: Array<[number, number, number, number, number, number]> = [[-0.02, -0.42, 0.5, 0.2, 1.75, 1], [-0.45, -0.05, 0.16, 0.36, 1.25, 2], [0.46, -0.08, 0.15, 0.33, 0.95, 3], [-0.12, 0.42, 0.42, 0.13, 0.42, 4], [0.3, 0.38, 0.2, 0.14, 0.64, 5]];
    for (const [x, z, hx, hz, h, s] of chunks) rough(a, x, z, GY, GY + h, hx, hz, 110 + s * 9, 0, 1);
    // Gerüst: vier Stangen, zwei Böden hinten und seitlich, Kreuzstreben
    const X = 0.92, Z = 0.82, tall = GY + GH + 0.25, pole = (x: number, z: number, s: number) => b.tube(m.wood, [v3(x, 0, z), v3(x * 0.985, tall, z * 0.985)], [0.05, 0.042], shade(0xd0a068, s, 0.1), b.far ? 5 : 9);
    pole(-X, -Z, 1); pole(X, -Z, 2); pole(-X, Z, 3); pole(X, Z, 4);
    for (const [j, y] of [1.25, 2.45].entries()) {
      for (const s of [-1, 1]) { b.beam(m.wood, v3(-X - 0.14, y, s * Z), v3(X + 0.14, y, s * Z), 0.07, 0.07, shade(OAK, j * 5 + s), { bevel: 0.2 }); b.beam(m.wood, v3(s * X, y + 0.06, -Z - 0.14), v3(s * X, y + 0.06, Z + 0.14), 0.07, 0.07, shade(OAK, j * 5 + s + 9), { bevel: 0.2 }); }
      const boards = b.far ? 1 : 3, bw = 0.42 / boards;
      for (let k = 0; k < boards; k++) { const z = -Z - 0.02 + (k + 0.5) * bw - 0.05; b.slab(m.wood, -X - 0.18, X + 0.18, y + 0.1, y + 0.14, z - bw / 2 + 0.006, z + bw / 2 - 0.006, shade(0xd8a870, j * 7 + k, 0.1), { bev: 0.006, under: true }); }
      if (j) for (let k = 0; k < boards; k++) { const x = X + 0.12 - (k + 0.5) * bw * 0.85; b.slab(m.wood, x - bw * 0.42, x + bw * 0.42, y + 0.141, y + 0.18, -Z - 0.1, Z + 0.16, shade(0xd8a870, j * 9 + k, 0.1), { bev: 0.006, under: true }); }
    }
    b.beam(m.wood, v3(-X, 0.2, -Z - 0.06), v3(X, 2.4, -Z - 0.06), 0.05, 0.04, shade(OAK, 30), { bevel: 0.2 }); b.beam(m.wood, v3(X + 0.06, 0.2, Z), v3(X + 0.06, 2.4, -Z), 0.05, 0.04, shade(OAK, 31), { bevel: 0.2 });
    for (const s of [-1, 1]) b.beam(m.wood, v3(X + 0.2 + 0.32, 0, 0.55 + s * 0.17), v3(X + 0.12, 2.95, 0.55 + s * 0.17), 0.05, 0.05, shade(OAK, 34 + s), { bevel: 0.2 });
    if (!b.far) for (let k = 0; k < 10; k++) { const q = (k + 0.7) / 10.4, x = X + 0.52 - q * 0.4; b.beam(m.wood, v3(x, q * 2.95, 0.36), v3(x, q * 2.95, 0.74), 0.034, 0.034, shade(OAK, 40 + k), { bevel: 0.25 }); }
    if (b.far) return;
    // Hammer und Meißel auf den Bohlen, Eimer am Gerüst
    b.within(frame(v3(-0.45, 1.41, -Z + 0.12), 0.7), () => { b.beam(m.wood, v3(0, 0, 0), v3(0.26, 0, 0), 0.03, 0.03, shade(OAK, 60), { bevel: 0.2 }); b.block(m.wood, 0.27, 0.03, 0, 0.1, 0.12, 0.09, shade(0x8f623e, 61), 'x', 0.2); });
    b.within(frame(v3(X - 0.1, 2.63, 0.2)), () => b.lathe(m.wood, [[0.09, 0], [0.12, 0.2], [0.105, 0.2], [0.09, 0.05], [0.001, 0.05]], 14, (_q, i) => shade(i > 2 ? 0xf0e8d8 : 0xb98550, i)));
  });
}

/** Säge: Löwenstele, Radlager, Trog, Führungen, Block mit fertigen Schnitten. */
function buildSaw(a: Antik) {
  const { b, m } = a, S = TROUGH;
  // Stele
  b.within(frame(v3(MOUTH.x, 0, MOUTH.z - 0.2)), () => { b.slab(m.marble, -0.36, 0.36, 0, 0.16, -0.24, 0.2, marble(200), { bev: 0.02 }); b.slab(m.marble, -0.28, 0.28, 0.16, 1.82, -0.15, 0.13, marble(201), { bev: 0.016 }); b.slab(m.marble, -0.35, 0.35, 1.82, 1.92, -0.21, 0.19, marble(202), { bev: 0.02, under: true }); b.slab(m.marble, -0.25, 0.25, 1.24, 1.8, 0.125, 0.134, new THREE.Color(BLUE), { bev: 0 }); });
  lionHead(b, m.gold, MOUTH.clone().add(v3(0, 0, -0.05)), 0.16);
  // Trog unter dem Rad
  b.slab(m.marble, S.x0, S.x1, 0, 0.07, S.z0, S.z1, marble(210), { bev: 0 });
  for (const s of [-1, 1]) b.slab(m.marble, s < 0 ? S.x0 - 0.1 : S.x1, s < 0 ? S.x0 : S.x1 + 0.1, 0, S.h, S.z0 - 0.1, S.z1 + 0.1, marble(212 + s), { bev: 0.014 });
  b.slab(m.marble, S.x0, S.x1, 0, S.h, S.z0 - 0.1, S.z0, marble(214), { bev: 0.014 }); for (const s of [-1, 1]) b.slab(m.marble, s < 0 ? S.x0 : W.x + 0.09, s < 0 ? W.x - 0.09 : S.x1, 0, S.h, S.z1, S.z1 + 0.1, marble(216 + s), { bev: 0.014 });
  b.slab(m.marble, W.x - 0.09, W.x + 0.09, 0, S.h - 0.07, S.z1, S.z1 + 0.1, marble(218), { bev: 0 });
  for (const x of [W.x + 0.35, W.x - 0.35]) { b.slab(m.marble, x - 0.06, x + 0.06, 0, W.y - 0.05, W.z - 0.12, W.z + 0.12, marble(220 + x), { bev: 0.014 }); b.within(frame(v3(x, W.y, W.z), 0, 0, Math.PI / 2), () => b.lathe(m.gold, [[0.085, -0.07], [0.085, 0.07], [0.03, 0.07]], 12, () => new THREE.Color(GOLD))); }
  drainChannel(b, m, DRAIN, 0.17, 230);
  // Block auf Balken, darin die schon gesägten Fugen; davor fertige Platten
  for (const s of [-1, 1]) b.beam(m.wood, v3(SAW_X - 0.52, 0.1, CUT_Z + s * 0.28), v3(SAW_X + 0.52, 0.1, CUT_Z + s * 0.28), 0.16, 0.18, shade(OAK, 70 + s), { bevel: 0.15 });
  const cuts = b.far ? [-BLOCK.hx, BLOCK.hx] : [-BLOCK.hx, -0.12, 0.12, BLOCK.hx];
  for (let i = 0; i < cuts.length - 1; i++) b.slab(m.marble, SAW_X + cuts[i] + (i ? 0.011 : 0), SAW_X + cuts[i + 1] - (i < cuts.length - 2 ? 0.011 : 0), BLOCK.y0, BLOCK.y1, CUT_Z - BLOCK.hz, CUT_Z + BLOCK.hz, marble(240), { bev: 0.008 });
  if (!b.far) b.slab(m.marble, SAW_X - 0.13, SAW_X + 0.13, BLOCK.y0, 0.35, CUT_Z - BLOCK.hz + 0.002, CUT_Z + BLOCK.hz - 0.002, marble(240), { bev: 0 });
  // Zwei Portale führen das Gatter
  for (const z of [CUT_Z - 0.68, CUT_Z + 0.68]) {
    for (const s of [-1, 1]) { b.beam(m.wood, v3(SAW_X + s * 0.3, 0, z), v3(SAW_X + s * 0.3, 1.95, z), 0.1, 0.1, shade(OAK, z * 7 + s), { bevel: 0.15 }); if (!b.far) b.beam(m.wood, v3(SAW_X + s * 0.62, 0.02, z), v3(SAW_X + s * 0.33, 0.75, z), 0.06, 0.06, shade(OAK, z * 5 + s), { bevel: 0.15 }); }
    b.beam(m.wood, v3(SAW_X - 0.44, 1.95, z), v3(SAW_X + 0.44, 1.95, z), 0.12, 0.12, shade(OAK, z * 3), { bevel: 0.15 });
  }
  b.beam(m.wood, v3(SAW_X, 2.05, CUT_Z - 0.85), v3(SAW_X, 2.05, CUT_Z + 0.85), 0.11, 0.11, shade(OAK, 82), { bevel: 0.15 });
  for (let k = 0; k < (b.far ? 1 : 4); k++) b.within(frame(v3(SAW_X - 0.72 - k * 0.075, 0, CUT_Z + 0.5), 0, 0, -0.16), () => b.slab(m.marble, -0.028, 0.028, 0, 0.72, -0.4, 0.4, marble(250 + k), { bev: 0.006 }));
}

/** Fertiges und Material vorn: bemalte Göttin, goldenes Pferd, Säulentrommeln, Dreibein. */
function buildYardGoods(a: Antik) {
  const { b, m } = a;
  b.within(frame(v3(-3.25, 0, 0.15), 0.35), () => { b.slab(m.marble, -0.34, 0.34, 0, 0.12, -0.34, 0.34, marble(300), { bev: 0.02 }); b.slab(m.marble, -0.27, 0.27, 0.12, 0.5, -0.27, 0.27, marble(301), { bev: 0.016 }); figure(b, frame(v3(0, 0.5, 0)), 1.55, 43, stoneOpts(m, 0x3f7fc0)); });
  b.within(frame(v3(-0.05, 0, 0.35), 0.55), () => { b.slab(m.marble, -0.3, 0.3, 0, 0.12, -0.52, 0.52, marble(304), { bev: 0.02 }); b.slab(m.marble, -0.23, 0.23, 0.12, 0.56, -0.44, 0.44, marble(305), { bev: 0.016 }); b.within(frame(v3(0, 1.1, -0.06), 0, -0.34), () => horse(b, m, 0.9, new THREE.Color(0xc58a4a), new THREE.Color(GOLD), RED, m.bronze, 7)); b.tube(m.gold, [v3(0, 0.55, -0.05), v3(0, 1.0, -0.05)], [0.045, 0.035], new THREE.Color(GOLD), 8); });
  // Säulentrommeln und ein Kapitell, das noch auf dem Kopf steht
  for (const [k, [x, z, r, h]] of ([[-3.35, 1.45, 0.26, 0.42], [-3.35, 1.45, 0.25, 0.4], [-3.05, 2.05, 0.24, 0.36]] as const).entries()) b.within(frame(v3(x, k === 1 ? 0.42 : 0, z), k), () => b.lathe(m.marble, [[r * 0.98, 0], [r, 0.02], [r, h - 0.02], [r * 0.97, h], [0.001, h]], b.far ? 10 : 28, () => marble(310 + k)));
  b.within(frame(v3(0.95, 0, 3.15), 0.5), () => { b.slab(m.marble, -0.3, 0.3, 0, 0.13, -0.3, 0.3, marble(320), { bev: 0.018 }); b.lathe(m.marble, [[0.3, 0.13], [0.29, 0.19], [0.21, 0.28], [0.2, 0.3], [0.205, 0.32], [0.195, 0.4], [0.001, 0.4]], b.far ? 10 : 26, (_q, i) => (i === 3 ? new THREE.Color(RED) : marble(321))); });
  // Dreibein: Block auf Schlitten darunter
  b.within(frame(T), () => {
    for (let k = 0; k < 3; k++) b.beam(m.wood, pol((k / 3) * TAU + 0.5, 1.02, 0), pol((k / 3) * TAU + 0.5 + Math.PI, 0.06, TOP + 0.08), 0.1, 0.1, shade(0xc8935a, k, 0.1), { bevel: 0.2 });
    b.lathe(m.bronze, [[0.12, TOP - 0.14], [0.13, TOP - 0.1], [0.12, TOP - 0.04]], 14, () => new THREE.Color(BRONZE)); b.tube(m.bronze, [v3(0, TOP - 0.02, 0), v3(0, TOP - 0.2, 0)], [0.02], new THREE.Color(BRONZE), 7);
    for (const s of [-1, 1]) b.beam(m.wood, v3(-0.55, 0.07, s * 0.24), v3(0.6, 0.07, s * 0.24), 0.1, 0.14, shade(OAK, 90 + s), { bevel: 0.15 }); for (let k = 0; k < 3; k++) b.beam(m.wood, v3(-0.4 + k * 0.4, 0.17, -0.34), v3(-0.4 + k * 0.4, 0.17, 0.34), 0.12, 0.06, shade(OAK, 95 + k), { bevel: 0.15 });
  });
  rough(a, -0.75, 3.35, 0, 0.42, 0.36, 0.26, 330, 0.3);
  if (b.far) return;
  // Marmorsplitter um Göttin, Säge und Trommeln
  for (let k = 0; k < 130; k++) { const c = [G, v3(SAW_X, 0, CUT_Z), v3(-3.1, 0, 1.6), v3(0.95, 0, 3.0)][k % 4], q = hash01(k) * TAU, r = 0.55 + hash01(k + 200) * 0.85, x = c.x + Math.sin(q) * r, z = c.z + Math.cos(q) * r, s = 0.018 + hash01(k + 400) * 0.034; if (Math.hypot(x, z) > 4 || (x > S0X && z < S0Z)) continue; b.within(frame(v3(x, s * 0.4, z), q, hash01(k + 9) - 0.5, hash01(k + 7) - 0.5), () => b.block(m.marble, 0, 0, 0, s * 2, s, s * 1.5, marble(k), 'x', 0.3)); }
}
const S0X = TROUGH.x0 - 0.15, S0Z = TROUGH.z1 + 1.1;

const S: AntikYard = {
  key: 'bildhauer-1', distance: 52,
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z) => 0.84 + 0.16 * smoothstep(Math.max(Math.abs(x - SHED.x) - SHED.hx, z - SHED.z - SHED.hz), 0.1, 0.8), 0.95);
    buildShed(a); buildGoddess(a); buildSaw(a); buildYardGoods(a);
    paving(a.b, a.m, -0.45, 0.45, 1.45, 3.05, 0.45, 0.1, 340, (x, z) => Math.hypot(x, z) < 3.9);
    dressYard(t, R, rim, 50, 70, (x, z) => !(z < -0.9) && !(x > 1.3) && Math.hypot(x - T.x, z - T.z) > 1 && Math.abs(x) > 0.6 && Math.hypot(x + 3.2, z - 0.2) > 0.6);
  },
  moving: [
    { name: 'rad', at: W, build: (_t, a) => bucketWheel(a.b, a.m, WR, 0.44, 14, 5), move: (o, t) => { o.rotation.x = t * SPIN; } },
    {
      name: 'kurbel', at: v3(CX, W.y, W.z),
      build: (_t, a) => { const { b, m } = a; b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => { b.lathe(m.bronze, [[0.038, 0], [0.038, W.x - CX]], 10, () => new THREE.Color(BRONZE)); b.lathe(m.bronze, [[0.001, -0.01], [CR + 0.07, -0.01], [CR + 0.07, 0.04], [0.001, 0.04]], b.far ? 10 : 24, () => new THREE.Color(0xd9a24e)); b.lathe(m.gold, [[CR + 0.072, 0.0], [CR + 0.08, 0.015], [CR + 0.072, 0.03]], 24, () => new THREE.Color(GOLD)); }); b.block(m.gold, -0.06, CR, 0, 0.12, 0.05, 0.05, new THREE.Color(GOLD), 'x', 0.2); },
      move: (o, t) => { o.rotation.x = t * SPIN; },
    },
    { name: 'pleuel', at: v3(CX - 0.07, W.y, W.z), build: (_t, a) => { const { b, m } = a; b.beam(m.wood, v3(0, 0, -0.05), v3(0, 0, ROD + 0.05), 0.045, 0.08, shade(OAK, 5), { bevel: 0.15 }); for (const z of [0, ROD]) b.within(frame(v3(0, 0, z), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.001, -0.032], [0.055, -0.032], [0.055, 0.032], [0.001, 0.032]], 12, () => new THREE.Color(BRONZE))); }, move: (o, t) => { const k = saw(t); o.position.set(0, k.py - W.y, k.pz - W.z); o.rotation.x = k.tilt; } },
    {
      // Gatter: Rahmen mit zwei gespannten Bronzeblättern; Ursprung am Lager der Stange
      name: 'gatter', at: v3(SAW_X, 0, 0),
      build: (_t, a) => {
        const { b, m } = a, c = new THREE.Color(0xc98d4c);
        for (const z of [0, FRAME]) { b.beam(m.wood, v3(0, -EDGE + 0.0, z), v3(0, 0.62, z), 0.09, 0.09, shade(OAK, z + 3), { bevel: 0.15 }); b.beam(m.wood, v3(-0.19, 0, z), v3(z ? 0.19 : CX - SAW_X - 0.02, 0, z), 0.07, 0.07, shade(OAK, z + 5), { bevel: 0.15 }); }
        b.beam(m.wood, v3(0, 0.56, -0.06), v3(0, 0.56, FRAME + 0.06), 0.08, 0.09, shade(OAK, 8), { bevel: 0.15 });
        for (const s of [-1, 1]) b.slab(m.bronze, s * 0.12 - 0.007, s * 0.12 + 0.007, -EDGE, -EDGE + 0.11, 0.03, FRAME - 0.03, c, { bev: 0 });
        if (!b.far) for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.15, 0.36, 0.06), v3(-s * 0.15, 0.36, FRAME - 0.06), 0.02, 0.02, new THREE.Color(0xe0c08a), { bevel: 0.2 });
      },
      move: (o, t) => { const k = saw(t); o.position.set(0, k.y, k.z); },
    },
    {
      // Block am Seil, schwingt um die Rolle
      name: 'last', at: T.clone().setY(TOP - 0.2),
      build: (_t, a) => {
        const { b, m } = a, y = -HANG, rope = new THREE.Color(0xe8c890);
        b.tube(m.wood, [v3(0, 0, 0), v3(0, y + 0.78, 0)], [0.022], rope, 7); b.within(frame(v3(0, y + 0.76, 0)), () => b.tube(m.bronze, range(0, TAU, 12).map((q) => v3(Math.sin(q) * 0.06, Math.cos(q) * 0.06, 0)), [0.016], new THREE.Color(BRONZE), 6));
        for (const x of [-1, 1]) for (const z of [-1, 1]) b.beam(m.wood, v3(0, y + 0.7, 0), v3(x * 0.3, y + 0.44, z * 0.23), 0.026, 0.026, rope, { bevel: 0.2 });
        b.slab(m.marble, -0.34, 0.34, y, y + 0.42, -0.25, 0.25, marble(400), { bev: 0.024, under: true });
        for (const x of [-0.3, 0.3]) for (const [p, q] of [[v3(x * 1.02, y - 0.012, -0.262), v3(x * 1.02, y - 0.012, 0.262)], [v3(x * 1.02, y - 0.01, 0.262), v3(x * 1.02, y + 0.44, 0.262)], [v3(x * 1.02, y - 0.01, -0.262), v3(x * 1.02, y + 0.44, -0.262)], [v3(x * 1.02, y + 0.432, -0.262), v3(x * 1.02, y + 0.432, 0.262)]]) b.beam(m.wood, p, q, 0.03, 0.022, rope, { bevel: 0.2 });
      },
      move: (o, t) => { o.rotation.set(0.05 * Math.sin(t * 1.9), 0.35 * Math.sin(t * 0.31), 0.07 * Math.sin(t * 1.9 + 1.2)); },
    },
  ],
};

export const bildhauerModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Bildhauer fürs Spiel: Das Wasser am Rad kommt als Effekt dazu. */
export function buildBildhauer(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), run = waterMaterial(anims, 1.4), calm = poolMaterial(anims), H = TROUGH.h - 0.05;
  g.add(ribbon(spout(MOUTH, v3(0, 0, 1), 0.46, MOUTH.y - W.y - WR + 0.05), 0.13, run));
  g.add(ribbon([...range(0.05, 1.5, 9).map((q) => v3(W.x, W.y + Math.cos(q) * (WR + 0.02), W.z + Math.sin(q) * (WR + 0.02))), v3(W.x, 0.5, W.z + WR + 0.03), v3(W.x, H - 0.02, W.z + WR + 0.035)], 0.32, run));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(TROUGH.x1 - TROUGH.x0, TROUGH.z1 - TROUGH.z0).rotateX(-Math.PI / 2), calm);
  water.position.set((TROUGH.x0 + TROUGH.x1) / 2, H, (TROUGH.z0 + TROUGH.z1) / 2);
  water.receiveShadow = true;
  g.add(water, drainWater(DRAIN, 0.17, run));
  g.add(ribbon([v3(W.x, H + 0.006, TROUGH.z1 - 0.12), v3(W.x, H + 0.004, TROUGH.z1 + 0.06), DRAIN[0].clone().add(v3(0, 0.01, 0.1))], 0.16, run));
  return g;
}
