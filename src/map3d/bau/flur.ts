// Flur: Äcker und Koppeln, die mit den Epochen zu Feld und Pferch dazukommen (Tabelle `mapPlots` in src/data/map.ts). Sie sind Landschaft
// wie der Wald, keine Bauplätze. Bronzezeit: reifer Kornacker mit Hocken und Vogelscheuche, grüner Acker, frisch gepflügter Acker mit
// Hakenpflug, dazu zwei Ziegenkoppeln (leer bis Phase 6.8). Alles in Metern, Vorderseite +Z zeigt zur Stadt.
import * as THREE from 'three';
import type { MapPlot } from '../../data/map';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { BLUE, jar, RED, WOOD, WOOD_LIGHT, type Body, type BronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import type { Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { blowWind, crop, furrows, hayRack, haystack, stook, trough, WATER } from './landbau';
import { leafTree } from './natur';
import { frame, range, shade, soft, TAU, v3 } from './teile';
import { boulder, type UrzeitBuilder } from './urzeit';
import { along, ard, CAPS, gateLeaf, openShed, pasture, railFence, trail, worn } from './weide';

const { smoothstep } = THREE.MathUtils;

const GOLD = [0xf2c04e, 0xe8ae3e, 0xf8d06a, 0xdca03a], EAR = [0xffd468, 0xf6bf4c, 0xffe08a, 0xeeb046], GREEN = [0x8fb048, 0x7ba23e, 0xa3bf58];

/** Abstand zum Rand eines Ackers: Rechteck mit runden Ecken, von Hand gezogen. */
const field = (w: number, d: number, seed: number) => (x: number, z: number) => {
  const r = 1.6, qx = Math.max(0, Math.abs(x) - w / 2 + r), qz = Math.max(0, Math.abs(z) - d / 2 + r);
  return Math.min(r - Math.hypot(qx, qz), w / 2 - Math.abs(x), d / 2 - Math.abs(z)) - 0.15 - soft(x * 0.7 + 50, z * 0.7 + 50, seed) * 0.5;
};

/** Ackererde, die am Rand unregelmäßig ins Gras ausläuft. */
function soil(t: UrzeitBuilder, w: number, d: number, inside: (x: number, z: number) => number, color: number) {
  const { b, m, hi } = t, step = hi ? 0.4 : 2, base = new THREE.Color(color);
  b.grid(m.soil, range(-w / 2, w / 2, Math.round(w / step)), range(-d / 2, d / 2, Math.round(d / step)), (x, nz) => {
    const z = -nz, e = Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z));
    return { p: v3(x, 0.02, z), uv: [x * 0.7, z * 0.7], c: base.clone().multiplyScalar(0.9 + 0.2 * soft(x * 1.2 + 20, z * 1.2 + 20, 82)), a: smoothstep(inside(x, z), -0.35, 0.5) * smoothstep(e, 0, 0.3) };
  });
}

/** Mohn, Kornblumen und Kamille am Ackerrand. */
function flowers(t: UrzeitBuilder, w: number, d: number, inside: (x: number, z: number) => number, n: number, h: number, seed: number) {
  const { b, m, hi } = t;
  for (let i = 0; i < n; i += hi ? 1 : 4) {
    const s = seed + i * 4, x = (hash01(s) - 0.5) * w, z = (hash01(s + 1) - 0.5) * d, e = inside(x, z);
    if (e < 0.05 || (e > 1.1 && i % 5)) continue;
    const c = [0xe23a26, 0xe8432c, 0x4a62d4, 0xfaf3e2][i % 4], p = v3(x, h * (0.98 + hash01(s + 2) * 0.2), z);
    if (!hi) { b.blob(m.plant, p, 0.13, 0.07, 0.13, new THREE.Color(c), i, 1, 0, 5, 3); continue; }
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + i; t.blade(m.plant, p, v3(Math.sin(a), 0.4, Math.cos(a)).normalize(), 0.08, 0.08, v3(0, 1, 0), shade(c, s + k, 0.12), 0.95, 1.1); }
  }
}

/** Grenzsteine an den Ecken, nach altem Brauch weiß getüncht. */
const corners = (t: UrzeitBuilder, w: number, d: number, seed: number) => { for (const s of [-1, 1]) for (const f of [-1, 1]) boulder(t, v3(s * (w / 2 - 0.5), 0.16, f * (d / 2 - 0.5)), 0.34, 0.42, 0.3, seed + s + f * 3, { moss: 0.3 }); };

function scarecrow(t: UrzeitBuilder, m: BronzeMaterials, at: THREE.Vector3) {
  const { b, hi } = t;
  b.within(frame(at, 0.5), () => {
    b.beam(m.wood, v3(0, 0, 0), v3(0, 2.1, 0), 0.09, 0.09, shade(WOOD, 1), { bevel: 0.25 });
    b.beam(m.wood, v3(-0.85, 1.62, 0), v3(0.85, 1.66, 0), 0.07, 0.07, shade(WOOD, 2), { bevel: 0.25 });
    b.lathe(m.cloth, [[0.42, 0.85], [0.34, 1.2], [0.27, 1.62], [0.1, 1.78]], hi ? 16 : 6, (a) => shade(Math.floor(a * 2.55) % 2 ? RED : 0xe9d3a0, a, 0.05));
    for (const s of [-1, 1]) t.tube(m.cloth, [v3(s * 0.2, 1.6, 0), v3(s * 0.7, 1.62, 0)], (k) => 0.13 + k * 0.03, v3(0, 1, 0), shade(RED, s), { sides: hi ? 9 : 4 });
    b.blob(t.m.straw, v3(0, 2.02, 0), 0.2, 0.23, 0.2, shade(0xf0d494, 3), 4, 1, 0.05, hi ? 12 : 6, hi ? 8 : 4);
    b.lathe(t.m.straw, [[0.44, 2.1], [0.2, 2.2], [0.17, 2.38], [0.001, 2.44]], hi ? 16 : 6, (a) => shade(0xe0b860, Math.floor(a * 4), 0.12));
  });
}

type Fill = (t: UrzeitBuilder, m: BronzeMaterials, x: Ctx, w: number, d: number) => void;

const FILL: Record<MapPlot['kind'], Fill> = {
  grain(t, m, _x, w, d) {
    // Der vordere Streifen ist schon geschnitten, dort trocknen die Garben
    const all = field(w, d, 1101), cut = d / 2 - 4.2, ripe = (x: number, z: number) => Math.min(all(x, z), cut - z + (soft(x * 0.9 + 30, 5, 1102) - 0.5) * 0.35), stub = (x: number, z: number) => Math.min(all(x, z), z - cut - 0.1);
    soil(t, w, d, all, 0xb08c58);
    crop(t, [-w / 2, -d / 2, w / 2, cut + 0.6], ripe, { h: 1.1, density: 45, stem: GOLD, ear: EAR, seed: 110000, row: 0.26, striped: true });
    flowers(t, w, d, ripe, 420, 1.1, 111000);
    furrows(t, [-w / 2, cut, w / 2, d / 2 - 0.3], stub, 0.5, 0.05, 1103, 0xc4a068);
    for (let i = 0; i < (t.hi ? 2600 : 130); i++) { const s = 112000 + i * 4, x = (hash01(s) - 0.5) * w, z = cut + hash01(s + 1) * 4, a = hash01(s + 2) * TAU; if (stub(x, z) > 0.1) t.blade(t.m.straw, v3(x, 0.04, z), v3(Math.sin(a) * 0.2, 1, Math.cos(a) * 0.2).normalize(), 0.13 + hash01(s + 3) * 0.09, t.hi ? 0.02 : 0.2, v3(Math.cos(a), 0.2, -Math.sin(a)), shade(GOLD[i % 4], s, 0.12), 0.7, 1.1); }
    for (let i = 0; i < 9; i++) stook(t, v3((i - 4) * (w / 10), 0.05, cut + 1.5 + (i % 2) * 1.1), i, 5, 1130 + i * 37);
    scarecrow(t, m, v3(-w * 0.2, 0, -d * 0.12));
    corners(t, w, d, 1190);
  },
  green(t, m, _x, w, d) {
    // Junges Getreide mit einem Pfad in der Mitte
    const all = field(w, d, 1201), path = (x: number, z: number) => Math.abs(x - 1.5 - Math.sin(z * 0.3) * 0.7) - 0.5, inside = (x: number, z: number) => Math.min(all(x, z), path(x, z));
    soil(t, w, d, all, 0xa67c50);
    crop(t, [-w / 2, -d / 2, w / 2, d / 2], inside, { h: 0.66, density: 54, stem: GREEN, ear: GREEN, seed: 120000, ears: false, row: 0.28, striped: true });
    flowers(t, w, d, inside, 260, 0.66, 121000);
    haystack(t, _x, v3(w / 2 - 1.9, 0, d / 2 - 1.8), 0.9, 1.9, 1230);
    jar(t.b, m, v3(1.4, 0, d / 2 - 0.8), 0.7, 1231, { band: BLUE });
    corners(t, w, d, 1290);
  },
  plough(t, m, _x, w, d) {
    const all = field(w, d, 1301), done = (x: number, z: number) => Math.min(all(x, z), z + d / 2 - 2.6);
    soil(t, w, d, all, 0xb69060);
    furrows(t, [-w / 2, -d / 2, w / 2, d / 2], done, 0.62, 0.17, 1302, 0x9c7048);
    ard(t, m, v3(-w * 0.12, 0.05, -d / 2 + 2.5), Math.PI / 2, 1303);
    for (let i = 0; i < 7; i++) boulder(t, v3(w / 2 - 1.6 + (hash01(i * 3 + 1301) - 0.5) * 1.3, 0.1 + (i > 4 ? 0.22 : 0), d / 2 - 1.5 + (hash01(i * 3 + 1302) - 0.5) * 1.1), 0.3, 0.22, 0.27, 1310 + i);
    corners(t, w, d, 1390);
  },
  paddock: (t, m, x, w, d) => paddock(t, m, x, w, d, false),
  paddock2: (t, m, x, w, d) => paddock(t, m, x, w, d, true),
};

/** Ziegenkoppel: Riegelzaun ums Rechteck, Unterstand, Heuraufe, Tränke, Kletterfelsen und Schattenbaum. */
function paddock(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx, w: number, d: number, mirror: boolean) {
  const hw = w / 2 - 0.35, hd = d / 2 - 0.35, p = 7, rim = (a: number) => Math.pow(Math.pow(Math.abs(Math.sin(a)) / hw, p) + Math.pow(Math.abs(Math.cos(a)) / hd, p), -1 / p), R = Math.hypot(hw, hd), s = mirror ? -1 : 1, seed = mirror ? 1500 : 1400;
  const shed: Body = { x0: s > 0 ? -hw + 1.2 : hw - 7.4, x1: s > 0 ? -hw + 7.4 : hw - 1.2, z0: -hd + 0.5, z1: -hd + 2.9, top: 1.9 }, sx = (shed.x0 + shed.x1) / 2, gate = s * 0.18, gw = 1.25 / hd;
  const G = v3(Math.tan(gate) * hd, 0, hd), rock = v3(s * hw * 0.34, 0, -hd * 0.12), rack = v3(-s * hw * 0.34, 0, 0.6), drink = v3(s * (hw - 1.7), 0, hd * 0.25);
  const bare = (px: number, pz: number) => Math.max(trail(px, pz, G.x, G.z + 0.6, rack.x + 1.6 * s, rack.z, 0.6), trail(px, pz, rack.x, rack.z, sx, shed.z1 + 0.8, 0.6), worn(px, pz, sx, shed.z1 + 0.7, 3.8, 1.5), worn(px, pz, rack.x, rack.z, 2.3, 1.6) * 0.9, worn(px, pz, drink.x, drink.z, 1.3, 1.9) * 0.9, worn(px, pz, rock.x, rock.z, 2.3, 1.8) * 0.7, trail(px, pz, rack.x, rack.z, drink.x, drink.z, 0.35) * 0.8);
  pasture(t, R, rim, (px, pz) => bare(px, pz) * (Math.max(Math.abs(px) - w / 2, Math.abs(pz) - d / 2) > -0.1 ? 0 : 1), 11000, seed);
  openShed(t, m, x, shed, { ridge: 3.5, roof: 'straw', seed: seed + 10, bays: 3, wall: 0xf3d6a4, band: 0x9c5a34, motif: 'goat', ink: 0x8c4a2c });
  hayRack(t, x, frame(rack, s * 0.3), 2.2, seed + 20);
  t.b.within(frame(drink, Math.PI / 2 + 0.1), () => trough(t, 2.4, 0.3, seed + 30, WATER, 0.7));
  // Kletterfelsen mit Brett: Ziegen stehen gern oben
  t.b.within(frame(rock, 0.5 * s), () => {
    boulder(t, v3(0, 0.5, 0), 1.25, 0.78, 1.0, seed + 40, { moss: 0.3 }); boulder(t, v3(1.3, 0.26, 0.35), 0.75, 0.45, 0.65, seed + 41, { moss: 0.5, ry: 1 }); boulder(t, v3(-0.35, 1.1, -0.15), 0.62, 0.36, 0.55, seed + 42, { ry: 2 });
    t.b.beam(m.wood, v3(-2.6, 0.03, 0.5), v3(-0.75, 1.0, 0.25), 0.4, 0.07, shade(WOOD_LIGHT, 3), { bevel: 0.1 });
    if (t.hi) for (let i = 1; i < 7; i++) t.b.beam(m.wood, v3(-2.6 + i * 0.27, 0.08 + i * 0.139, 0.28), v3(-2.6 + i * 0.27, 0.08 + i * 0.139, 0.66), 0.04, 0.04, shade(WOOD, i), { bevel: 0 });
  });
  leafTree(t, v3(s * (hw - 2.6), 0, -hd + 2.8), 5.6, 2.1, seed + 50, { leaves: 2000, farLeaves: 190 });
  railFence(t, m, along(rim, gate + gw / 2, gate - gw / 2 + TAU), (hw + hd) * 4 - 2.5, CAPS.rough, seed + 60);
  gateLeaf(t, m, v3(rim(gate - gw / 2) * Math.sin(gate - gw / 2) + 0.1, 0, rim(gate - gw / 2) * Math.cos(gate - gw / 2)), 0.9, 2.2, 1.1, seed + 70);
}

/** Grenzt die Flächen, auf denen Kornacker, Koppel usw. gebaut sind, als Bauplan für beide Fassungen ab. */
const spec = (kind: MapPlot['kind'], w: number, d: number): BronzeYard => ({ key: `flur-${kind}-${w}x${d}`, distance: 46, fill: (t, m, x) => FILL[kind](t, m, x, w, d), flags: [], flames: [] });

export const plotModel = (kit: BauKit, kind: MapPlot['kind'], w: number, d: number, far = false): THREE.Group => bronzeModel(kit, far, spec(kind, w, d));
export function buildPlot(kit: BauKit, daylight: DaylightState, anims: Anim[], p: MapPlot): THREE.Group {
  if (p.kind === 'grain' || p.kind === 'green') blowWind(anims);
  return buildBronzeYard(kit, daylight, anims, spec(p.kind, p.w, p.d));
}
