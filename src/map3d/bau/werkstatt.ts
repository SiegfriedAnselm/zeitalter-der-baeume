// Werkstatt (Epoche 4, k_workshop): hier wird Kriegsgerät gebaut und gleich ausprobiert. Hinten eine hohe Halle aus roten Holzsäulen mit einem halb
// fertigen Rammbock, vorn der Schießstand: Ein Wassereimer füllt sich, sinkt und spannt dabei das Katapult; unten kippt er aus, das Katapult
// schießt, die Steinkugel trifft die Zielwand, fällt in den Trichter und rollt durch die Rinne zurück in den Löffel.
// Alles in Metern (Platz 5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikMaterials, BLUE, GOLD, IVORY, marble, OAK, RED, type AntikBin, type AntikMaterials } from './antike';
import { antikModel, axes, buildAntikYard, crown, drainChannel, drainWater, lionHead, paving, pool, stoneBasin, type Antik, type AntikYard } from './antikhof';
import { aspis, HEARTH, IRON, IRON_DARK, LEATHER, piece, steam, stretch, tool } from './esse';
import { cycle, jet, poolMaterial, track, waterMaterial } from './fliessen';
import { boardStack } from './holz';
import type { BauKit } from './kit';
import { gear } from './kultur';
import { frame, pick, range, shade, soft, v3, type V } from './teile';
import { dressYard, yard } from './urzeit';
import { discWheel } from './weide';

const { lerp, smoothstep, clamp } = THREE.MathUtils;
const RAD = Math.PI / 180;

const R = 4.9;
const rim = (a: number) => 4.6 + 0.1 * Math.sin(a * 3 + 2.4) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 3301) - 0.5) * 0.4;
/** Katapult: Drehpunkt, Armlänge, Spannwinkel und Anschlag (gemessen von +X). */
const B = v3(-1.75, 0.72, 1.55), ARM = 1.55, DRAWN = 171 * RAD, REST = 76 * RAD, BALL = 0.17;
/** Zielwand, Trichter, Rücklauf hinter dem Katapult. */
const WALL = 3.75, HIT = v3(WALL - 0.32, 1.72, 1.55), LANE = 0.55, C0 = 1.28, C1 = 1.02;
/** Eimer: Lauf, oben und unten; Winde. */
const E = v3(-3.75, 0, 3.0), TOPY = 2.25, LOWY = 0.62, POST = 3.35, DRUM = v3(-2.95, 0.5, 1.55), BIG = 0.42;
const ROUND = 15, FLY0 = 0.2, FLY1 = 0.85, SINK0 = 5.6, SINK1 = 9.0, TIP0 = 11.2, TIP1 = 14.4;

/** Spannung des Arms: 1 = unten, 0 = am Anschlag. */
const draw = (t: number) => (t < 0.24 ? 1 - Math.pow(t / 0.24, 2) : t < 1.3 ? 0.06 * Math.exp(-(t - 0.24) * 4) * Math.abs(Math.sin((t - 0.24) * 14)) : smoothstep(t, SINK0, SINK1));
const arm = (t: number) => lerp(REST, DRAWN, draw(t));
const bucketY = (t: number) => lerp(TOPY, LOWY, draw(t));
const tilt = (t: number) => track(t, [[TIP0, 0], [TIP0 + 0.7, 1.9], [TIP1 - 0.7, 1.9], [TIP1, 0]]);
const inBucket = (t: number) => track(t, [[0.9, 0], [SINK0 - 0.1, 1], [TIP0 + 0.2, 1], [TIP0 + 1.4, 0]]);

/** Rücklauf: Trichterboden, um die Ecke, hinter dem Katapult entlang, vor zum Löffel. */
const DROP = v3(HIT.x - 0.28, C0 + BALL, B.z), LOAD = v3(B.x + Math.cos(DRAWN) * ARM, 0, B.z);
const WAY: V[] = [DROP, v3(DROP.x, C0 - 0.02 + BALL, LANE + 0.45), v3(DROP.x - 0.4, C0 - 0.03 + BALL, LANE), v3(LOAD.x + 0.4, C1 + 0.03 + BALL, LANE), v3(LOAD.x, C1 + 0.015 + BALL, LANE + 0.4), v3(LOAD.x, C1 + BALL, B.z - 0.3)];
const CURVE = new THREE.CatmullRomCurve3(WAY, false, 'centripetal');

function buildHall(a: Antik) {
  const { b, m } = a, Z = -2.55, W = 2.55, D = 1.7, F = 0.2, H = 3.0;
  b.within(frame(v3(0, 0, Z)), () => {
    b.slab(m.marble, -W - 0.15, W + 0.15, -0.05, F, -D - 0.12, D + 0.15, marble(1), { bev: 0.03 });
    if (!b.far) paving(b, m, -W, W, -D, D + 0.1, 0.7, F + 0.012, 5);
    // Rote Holzsäulen, nach unten schlanker, mit goldenem Polster
    const post = (x: number, z: number, s: number) => b.within(frame(v3(x, F, z)), () => {
      b.slab(m.marble, -0.2, 0.2, 0, 0.12, -0.2, 0.2, marble(s), { bev: 0.018 });
      b.lathe(m.marble, [[0.105, 0.12], [0.15, H - 0.34]], b.far ? 8 : 16, () => shade(RED, s, 0.06));
      b.lathe(m.gold, [[0.15, H - 0.34], [0.17, H - 0.31], [0.23, H - 0.2], [0.21, H - 0.12], [0.001, H - 0.11]], b.far ? 8 : 18, () => new THREE.Color(GOLD));
      b.slab(m.marble, -0.23, 0.23, H - 0.12, H, -0.23, 0.23, new THREE.Color(BLUE), { bev: 0.014, under: true });
      b.lathe(m.marble, [[0.115, 0.3], [0.118, 0.5]], b.far ? 8 : 16, () => new THREE.Color(IVORY));
    });
    for (const x of axes(W - 0.25, 4)) post(x, D - 0.2, 10 + x);
    for (const s of [-1, 1]) for (const z of [-D / 3 + 0.1]) post(s * (W - 0.25), z, 20 + s + z);
    // Rückwand aus Quadern, oben Fachwerk
    const n = b.far ? 3 : 8, rows = b.far ? 2 : 6;
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) b.slab(m.marble, lerp(-W, W, i / n) + (i && j % 2 ? 0.24 : 0), lerp(-W, W, (i + 1) / n) + (i < n - 1 && j % 2 ? 0.24 : 0), F + (j * H) / rows, F + ((j + 1) * H) / rows, -D, -D + 0.24, marble(30 + j * 9 + i), { bev: 0.012 });
    b.quad(m.marble, v3(-W, F, -D + 0.245), v3(W, F, -D + 0.245), v3(W, F + H, -D + 0.245), v3(-W, F + H, -D + 0.245), new THREE.Color(0xecd09a));
    crown(b, m, { x: 0, z: 0, hx: W, hz: D, y: F + H, k: 0.5, axesX: axes(W - 0.25, 5), axesZ: axes(D - 0.2, 4), slope: 0.42, seed: 90, tile: 0.52, relief: () => b.within(frame(v3(0, 0.6, 0.05), 0, Math.PI / 2), () => gear(b, m.gold, 0.42, 0.1, 14, new THREE.Color(GOLD))) });
    // Werkzeug an der Rückwand
    b.beam(m.wood, v3(-W + 0.3, 2.35, -D + 0.3), v3(W - 0.3, 2.35, -D + 0.3), 0.08, 0.1, shade(OAK, 100), { bevel: 0.15 });
    (['saw', 'hammer', 'axe', 'saw', 'pick', 'tongs', 'hammer'] as const).forEach((k, i) => tool(b, m, frame(v3(-1.95 + i * 0.65, 2.32, -D + 0.38)), k, 1.05, 110 + i));
    ram(a, F);
    // Werkbank links
    b.within(frame(v3(-1.72, F, -0.1), 0.06), () => {
      b.slab(m.wood, -0.42, 0.42, 0.76, 0.86, -0.85, 0.85, shade(OAK, 130), { bev: 0.016, under: true });
      for (const z of [-0.65, 0.65]) b.slab(m.wood, -0.34, 0.34, 0, 0.76, z - 0.07, z + 0.07, shade(OAK, 132 + z), { bev: 0.012 });
      b.within(frame(v3(0, 0.93, 0.35), 0, 0), () => gear(b, m.bronze, 0.26, 0.09, 12, new THREE.Color(0xc98d4c)));
      if (!b.far) { b.within(frame(v3(0.05, 0.89, -0.35), 0.5, 0, Math.PI / 2), () => tool(b, m, frame(v3(0, 0.3, 0)), 'hammer', 0.55, 135)); for (let k = 0; k < 4; k++) b.tube(m.wood, [v3(-0.3 + k * 0.05, 0.89, -0.75), v3(-0.3 + k * 0.05, 0.89, -0.05)], [0.02], shade(0xe0b078, k), 6); }
    });
  });
}

/** Halb fertiger Rammbock: Fahrgestell, Gerüst, hängender Balken mit Widderkopf; ein Rad liegt noch daneben. */
function ram(a: Antik, F: number) {
  const { b, m } = a;
  b.within(frame(v3(0, F, 0.45), 0), () => {
    for (const s of [-1, 1]) { b.beam(m.wood, v3(s * 0.5, 0.42, -1.2), v3(s * 0.5, 0.42, 1.1), 0.13, 0.15, shade(OAK, 150 + s), { bevel: 0.12 }); for (const z of [-0.85, 0.75]) { b.beam(m.wood, v3(s * 0.5, 0.48, z), v3(s * 0.14, 2.0, z), 0.1, 0.1, shade(OAK, 152 + z + s), { bevel: 0.15 }); if (!(s > 0 && z > 0)) b.within(frame(v3(s * 0.66, 0.34, z), Math.PI / 2), () => wheelDisc(b, m, 0.34, 155 + z)); } }
    for (const z of [-0.85, 0.75]) b.beam(m.wood, v3(-0.72, 0.34, z), v3(0.72, 0.34, z), 0.09, 0.09, shade(OAK, 160), { bevel: 0.2 });
    b.block(m.wood, 0.6, 0, 0.75, 0.24, 0.28, 0.26, shade(OAK, 161), 'x', 0.1);
    b.beam(m.wood, v3(0, 2.03, -1.1), v3(0, 2.03, 1.0), 0.13, 0.15, new THREE.Color(RED), { bevel: 0.12 });
    b.within(frame(v3(0, 1.05, 0), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -1.25], [0.15, -1.25], [0.16, 1.15], [0.001, 1.15]], 14, (q) => shade(OAK, 165 + Math.floor(q * 2))));
    for (const z of [-0.7, 0.6]) for (const s of [-1, 1]) b.tube(m.wood, [v3(s * 0.03, 2.0, z), v3(s * 0.17, 1.05, z)], [0.022], new THREE.Color(0xe8c890), 5);
    // Widderkopf aus Bronze
    b.blob(m.gold, v3(0, 1.05, 1.3), 0.2, 0.21, 0.28, new THREE.Color(0xd8a050), 1, 0.9, 0.04, 14, 10); b.blob(m.gold, v3(0, 0.97, 1.53), 0.12, 0.12, 0.15, new THREE.Color(0xd8a050), 2, 0.9, 0.03, 12, 8);
    for (const s of [-1, 1]) b.tube(m.gold, range(0, 1, b.far ? 4 : 14).map((k) => { const q = 0.6 + k * 6.6, r = 0.18 - k * 0.12; return v3(s * (0.16 + k * 0.12), 1.12 + Math.cos(q) * r, 1.24 - Math.sin(q) * r); }), range(0, 1, b.far ? 4 : 14).map((k) => 0.055 - k * 0.035), new THREE.Color(0xe8c060), 7);
  });
}
function wheelDisc(b: AntikBin, m: AntikMaterials, r: number, seed: number) {
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(m.wood, [[0.001, -0.05], [r, -0.05], [r, 0.05], [0.001, 0.05]], b.far ? 12 : 22, (q) => shade(OAK, seed + Math.floor(q), 0.1)); b.lathe(m.bronze, [[r, -0.052], [r + 0.02, -0.045], [r + 0.02, 0.045], [r, 0.052]], b.far ? 12 : 22, () => new THREE.Color(IRON_DARK)); b.lathe(m.bronze, [[0.08, -0.09], [0.08, 0.09], [0.001, 0.1]], 10, () => new THREE.Color(IRON)); });
}

/** Katapultgestell, Winde, Zielwand mit Trichter, Rinne. */
function buildRange(a: Antik) {
  const { b, m } = a;
  for (const s of [-1, 1]) {
    const z = B.z + s * 0.52;
    b.beam(m.wood, v3(DRUM.x - 0.3, 0.5, z), v3(B.x + 1.0, 0.5, z), 0.17, 0.24, shade(OAK, 200 + s), { bevel: 0.1 });
    for (const x of [DRUM.x + 0.3, B.x + 0.75]) b.slab(m.marble, x - 0.19, x + 0.19, 0, 0.4, z - 0.16, z + 0.16, marble(202 + x + s), { bev: 0.02 });
    // Anschlag: Ständer mit Streben
    b.beam(m.wood, v3(B.x + 0.42, 0.55, z), v3(B.x + 0.42, 1.78, z), 0.15, 0.15, shade(OAK, 205 + s), { bevel: 0.12 }); b.beam(m.wood, v3(B.x + 0.95, 0.6, z), v3(B.x + 0.48, 1.5, z), 0.11, 0.11, shade(OAK, 207 + s), { bevel: 0.15 });
    // Spannbündel
    b.within(frame(v3(B.x, B.y, B.z + s * 0.52), 0, s * Math.PI / 2), () => { b.lathe(m.bronze, [[0.001, 0.08], [0.21, 0.08], [0.21, 0.16], [0.13, 0.2], [0.001, 0.2]], 18, () => new THREE.Color(0xc98d4c)); });
    b.within(frame(v3(B.x, B.y, B.z), 0, s * Math.PI / 2), () => b.lathe(m.wood, [[0.13, 0.08], [0.15, 0.3], [0.14, 0.45]], 14, (_q, i) => shade(0xe8c890, i, 0.1)));
  }
  b.beam(m.wood, v3(B.x + 0.42, 1.84, B.z - 0.68), v3(B.x + 0.42, 1.84, B.z + 0.68), 0.17, 0.17, new THREE.Color(RED), { bevel: 0.12 });
  b.within(frame(v3(B.x + 0.3, 1.84, B.z), 0, Math.PI / 2), () => b.lathe(m.clay, [[0.001, -0.24], [0.1, -0.24], [0.12, 0], [0.1, 0.24], [0.001, 0.24]], 14, () => new THREE.Color(LEATHER)));
  b.beam(m.wood, v3(B.x + 0.95, 0.5, B.z - 0.6), v3(B.x + 0.95, 0.5, B.z + 0.6), 0.14, 0.18, shade(OAK, 212), { bevel: 0.12 });
  // Zielwand: Balken, Strohpolster unter Leder, Schild als Ziel
  for (const s of [-1, 1]) { const z = B.z + s * 0.72; b.beam(m.wood, v3(WALL, 0.02, z), v3(WALL, 2.75, z), 0.18, 0.18, shade(OAK, 220 + s), { bevel: 0.12 }); b.beam(m.wood, v3(WALL + 0.72, 0.05, z), v3(WALL + 0.04, 1.95, z), 0.13, 0.13, shade(OAK, 222 + s), { bevel: 0.15 }); b.within(frame(v3(WALL, 2.75, z)), () => b.lathe(m.gold, [[0.11, 0], [0.13, 0.06], [0.06, 0.16], [0.001, 0.22]], 10, () => new THREE.Color(GOLD))); }
  for (let k = 0; k < 6; k++) b.slab(m.wood, WALL - 0.12, WALL - 0.03, 0.85 + k * 0.29, 1.13 + k * 0.29, B.z - 0.82, B.z + 0.82, shade(OAK, 230 + k), { bev: 0.012 });
  b.slab(m.clay, WALL - 0.24, WALL - 0.12, 1.02, 2.42, B.z - 0.66, B.z + 0.66, new THREE.Color(LEATHER), { bev: 0.05, under: true });
  b.within(frame(v3(WALL - 0.25, HIT.y, B.z), -Math.PI / 2), () => aspis(b, m, frame(v3(0, 0, 0)), 0.55, 0xf4ead2, 'ring', RED, 3));
  // Trichter und Rinne (Bretter), Stützen
  const w = 0.23, plank = (p: V, q: V, s: number) => {
    const d = q.clone().sub(p).setY(0).normalize(), n = v3(d.z, 0, -d.x), dn = v3(0, -BALL, 0);
    b.beam(m.wood, p.clone().add(dn).add(v3(0, -0.035, 0)), q.clone().add(dn).add(v3(0, -0.035, 0)), w * 2, 0.05, shade(0xc89a62, s), { bevel: 0 });
    for (const e of [-1, 1]) b.beam(m.wood, p.clone().add(dn).addScaledVector(n, e * w).add(v3(0, 0.05, 0)), q.clone().add(dn).addScaledVector(n, e * w).add(v3(0, 0.05, 0)), 0.045, 0.2, shade(e > 0 ? RED : 0xb88a56, s + e), { bevel: 0 });
  };
  const c = CURVE.getSpacedPoints(b.far ? 12 : 26); for (let i = 1; i < c.length - 1; i++) plank(c[i], c[i + 1], 240 + i);
  for (const s of [-1, 1]) b.beam(m.wood, v3(DROP.x + s * 0.24, C0 - 0.02, B.z + 0.3), v3(DROP.x + s * 0.24, C0 - 0.02, B.z - 0.35), 0.05, 0.42, shade(RED, 250 + s), { bevel: 0 });
  b.beam(m.wood, v3(DROP.x - 0.24, C0, B.z + 0.3), v3(DROP.x + 0.24, C0, B.z + 0.3), 0.05, 0.42, shade(RED, 252), { bevel: 0 });
  b.beam(m.wood, v3(DROP.x, C0 - 0.04, B.z + 0.3), v3(DROP.x, C0 - 0.04, B.z - 0.4), 0.46, 0.05, shade(0xc89a62, 253), { bevel: 0 });
  for (const [x, z] of [[DROP.x, B.z + 0.1], [2.1, LANE], [0.6, LANE], [-0.9, LANE], [-2.4, LANE]]) { const y = lerp(C1, C0, clamp((x + 3.2) / 6.4, 0, 1)) - 0.07; for (const s of [-1, 1]) b.beam(m.wood, v3(x + (z > 1 ? s * 0.3 : 0), 0.02, z + (z > 1 ? 0 : s * 0.3)), v3(x + (z > 1 ? s * 0.12 : 0), y, z + (z > 1 ? 0 : s * 0.12)), 0.09, 0.09, shade(OAK, 260 + x + s), { bevel: 0.15 }); }
  // Winde: Lager, vorn der Mast mit Rolle für den Eimer
  for (const z of [B.z + 0.52, E.z - 0.45]) b.slab(m.wood, DRUM.x - 0.14, DRUM.x + 0.14, z > 2.3 ? 0 : 0.6, DRUM.y + 0.17, z - 0.09, z + 0.09, shade(OAK, 270 + z), { bev: 0.014, under: true });
  b.beam(m.wood, v3(DRUM.x + 0.12, 0, E.z + 0.42), v3(DRUM.x + 0.12, POST + 0.12, E.z + 0.42), 0.17, 0.17, shade(OAK, 275), { bevel: 0.12 }); b.slab(m.marble, DRUM.x - 0.1, DRUM.x + 0.34, 0, 0.18, E.z + 0.2, E.z + 0.64, marble(276), { bev: 0.02 });
  b.beam(m.wood, v3(DRUM.x + 0.12, POST, E.z + 0.42), v3(DRUM.x + 0.12, POST, E.z - 0.14), 0.13, 0.15, shade(OAK, 277), { bevel: 0.12 }); b.beam(m.wood, v3(DRUM.x + 0.3, POST - 0.02, E.z), v3(E.x - 0.12, POST - 0.02, E.z), 0.13, 0.15, new THREE.Color(RED), { bevel: 0.12 });
  for (const x of [E.x, DRUM.x - BIG]) b.within(frame(v3(x + (x < -3.5 ? 0.13 : -0.02), POST - 0.17, E.z), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, -0.05], [0.13, -0.05], [0.1, 0], [0.13, 0.05], [0.001, 0.05]], 16, () => new THREE.Color(GOLD)));
  b.within(frame(v3(E.x - 0.42, 0, E.z)), () => { b.slab(m.marble, -0.17, 0.17, 0, 3.2, -0.24, 0.24, marble(280), { bev: 0.025 }); b.slab(m.marble, -0.24, 0.24, 3.2, 3.34, -0.31, 0.31, marble(281), { bev: 0.02, under: true }); b.slab(m.marble, -0.24, 0.24, 0, 0.22, -0.31, 0.31, marble(282), { bev: 0.025 }); b.within(frame(v3(0.17, 2.98, 0), Math.PI / 2), () => lionHead(b, m.gold, v3(0, 0, 0), 0.17)); });
  b.tube(m.gold, [v3(E.x - 0.3, 2.99, E.z), v3(E.x - 0.08, 2.98, E.z), v3(E.x - 0.02, 2.9, E.z)], [0.06, 0.055, 0.06], new THREE.Color(GOLD), 9);
  stoneBasin(b, m, v3(E.x + 0.02, 0, E.z), 0.4, 0.36, 285);
  drainChannel(b, m, GULLY, 0.15, 290);
  // Kugelpyramide
  for (let y = 0; y < 3; y++) for (let i = 0; i < 3 - y; i++) for (let j = 0; j < 3 - y; j++) b.blob(m.marble, v3(0.9 + (i + y / 2) * 0.36, BALL + y * 0.26, 3.2 + (j + y / 2) * 0.36), BALL + 0.01, BALL + 0.01, BALL + 0.01, pick(HEARTH, 300 + i + j * 3 + y * 9), i + j, 0.7, 0.02, b.far ? 6 : 12, b.far ? 4 : 8);
}
const GULLY = [v3(E.x + 0.45, 0.11, E.z + 0.15), v3(E.x + 0.8, 0.1, E.z + 0.75), v3(E.x + 1.45, 0.09, E.z + 1.0)];

function buildStock(t: Parameters<AntikYard['fill']>[0], a: Antik) {
  const { b, m } = a;
  boardStack(t, a.x, v3(-3.75, 0, -1.6), Math.PI / 2, 2.6, 3, 4, 320);
  for (let k = 0; k < 3; k++) b.within(frame(v3(3.15 + k * 0.16, 0.56, -1.5 + k * 0.22), Math.PI / 2 - 0.25, 0, 0), () => b.within(frame(v3(0, 0, 0), 0, 0.22), () => discWheel(t, a.bronze, v3(0, 0, 0), 0.55, k * 0.7)));
  for (let k = 0; k < 5; k++) b.within(frame(v3(3.9 + (k % 3 - 1) * 0.27 + (k > 2 ? 0.13 : 0), 0.14 + (k > 2 ? 0.23 : 0), -3.0), 0.02 * k, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.9], [0.13, -0.9], [0.125, 0.9], [0.001, 0.9]], b.far ? 7 : 12, (q) => shade(k % 2 ? 0xb98a58 : 0xa4744a, k * 7 + Math.floor(q * 2), 0.1)));
}

const S: AntikYard = {
  key: 'werkstatt-1', distance: 55,
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z) => 0.86 + 0.14 * smoothstep(Math.hypot(x - E.x, z - E.z), 0.4, 1.1), 0.95);
    buildHall(a); buildRange(a); buildStock(t, a);
    paving(a.b, a.m, -3.2, 4.3, 0.95, 2.25, 0.6, 0.1, 340); paving(a.b, a.m, -1.0, 1.0, -0.7, 0.9, 0.6, 0.1, 360); paving(a.b, a.m, -0.7, 0.5, 2.25, 4.3, 0.55, 0.1, 380);
    dressYard(t, R, rim, 60, 90, (x, z) => (z > 2.5 && Math.abs(x - 1.2) > 0.9 && !(x < -1.6 && z < 4.4)) || (Math.abs(x) > 3.1 && z < -3.9) || (x > 2.9 && z < 0.4 && z > -0.8));
  },
  flags: [{ at: v3(4.1, 0, 0.1), top: 3.9, len: 0.75, h: 0.5, dir: -1 as const, color: RED }],
  moving: [
    {
      // Wurfarm: zeigt nach +X, wird um die Z-Achse gedreht; Löffelmulde nach „oben“
      name: 'arm', at: B,
      build: (_t, a) => {
        const { b, m } = a;
        b.beam(m.wood, v3(-0.12, 0, 0), v3(ARM - 0.12, 0, 0), 0.15, 0.17, shade(OAK, 400), { w1: 0.12, h1: 0.11, bevel: 0.12 });
        for (const x of [0.35, 0.7, 1.05]) b.slab(m.bronze, x - 0.035, x + 0.035, -0.095, 0.095, -0.085, 0.085, new THREE.Color(IRON_DARK), { bev: 0.01, under: true });
        b.within(frame(v3(ARM, 0, 0), 0, Math.PI), () => b.lathe(m.wood, [[0.001, 0.07], [0.14, 0.06], [0.24, -0.06], [0.215, -0.07], [0.12, 0.02], [0.001, 0.03]], 18, () => shade(0xc08a52, 402)));
      },
      move: (o, t) => { o.rotation.z = arm(cycle(t, ROUND)); },
    },
    {
      name: 'winde', at: DRUM,
      build: (_t, a) => {
        const { b, m } = a, z1 = E.z - B.z;
        b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => {
          b.lathe(m.wood, [[0.001, -0.62], [0.1, -0.62], [0.1, z1 - 0.12], [0.001, z1 - 0.12]], 14, (q) => shade(OAK, 410 + Math.floor(q * 2)));
          b.lathe(m.wood, [[0.12, -0.2], [0.13, -0.14], [0.125, 0.14], [0.12, 0.2]], 14, () => new THREE.Color(0xe8c890));
          b.within(frame(v3(0, z1, 0)), () => { gear(b, m.wood, BIG, 0.14, 0, shade(OAK, 412)); b.lathe(m.gold, [[BIG + 0.01, -0.03], [BIG + 0.015, 0.03]], 24, () => new THREE.Color(0xe8c890)); b.lathe(m.wood, [[0.1, -0.15], [0.1, 0.12], [0.001, 0.13]], 12, () => shade(OAK, 413)); });
        });
      },
      move: (o, t) => { o.rotation.z = (bucketY(cycle(t, ROUND)) - TOPY) / BIG; },
    },
  ],
};

export const werkstattModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Kugel, Eimer mit Wasser, Seile. */
function shot(g: THREE.Group, m: AntikMaterials, anims: Anim[]) {
  const ball = piece(g, (b) => { b.blob(m.marble, v3(0, 0, 0), BALL, BALL, BALL, new THREE.Color(0xefe2c8), 1, 0.7, 0.02, 18, 12); b.lathe(m.marble, [[BALL + 0.003, -0.03], [BALL + 0.006, 0], [BALL + 0.003, 0.03]], 20, () => new THREE.Color(RED)); });
  const bucket = piece(g, (b) => {
    b.lathe(m.wood, [[0.001, -0.36], [0.19, -0.36], [0.25, 0], [0.22, 0], [0.17, -0.3], [0.001, -0.31]], 20, (q, i) => (i > 2 ? new THREE.Color(0x6a4a2e) : shade(OAK, 420 + Math.floor(q * 2.8), 0.12)));
    for (const [y, r] of [[-0.29, 0.206], [-0.07, 0.242]]) b.lathe(m.bronze, [[r, y - 0.025], [r + 0.012, y], [r + 0.008, y + 0.025]], 20, () => new THREE.Color(IRON_DARK));
  }), bail = piece(g, (b) => b.tube(m.bronze, range(0, Math.PI, 10).map((q) => v3(0, Math.sin(q) * 0.3 - 0.02, Math.cos(q) * 0.25)), [0.014], new THREE.Color(IRON), 6));
  const level = pool(0.2, 0, v3(0, 0, 0), poolMaterial(anims)); bucket.add(level);
  const ropes = range(0, 3, 3).map(() => piece(g, (b) => b.tube(m.wood, [v3(0, 0, 0), v3(0, 1, 0)], [0.017], new THREE.Color(0xe8c890), 6)));
  const water = waterMaterial(anims, 2.4), stream = jet(0.045, water), pour = jet(0.075, water), top = 2.9; g.add(stream, pour);
  stream.position.set(E.x - 0.02, top, E.z);
  const p = v3(0, 0, 0), q = v3(0, 0, 0), length = CURVE.getLength(), ROLL0 = 1.35, ROLL1 = 10.0;
  // Löffelmitte mit Kugel darüber: „oben“ zeigt beim gespannten Arm nach oben
  const seat = (t: number, o: V) => { const f = arm(t); return o.set(B.x + Math.cos(f) * ARM + Math.sin(f) * BALL, B.y + Math.sin(f) * ARM - Math.cos(f) * BALL, B.z); };
  const from = seat(FLY0, v3(0, 0, 0)).clone(), hitAt = v3(HIT.x - 0.17, HIT.y, B.z);
  const step = (time: number) => {
    const t = cycle(time, ROUND), y = bucketY(t), a = tilt(t);
    let spin = 0;
    if (t < FLY0 || t > ROLL1 + 0.55) seat(t, p);
    else if (t < FLY1) { const k = (t - FLY0) / (FLY1 - FLY0); p.copy(from).lerp(hitAt, k); p.y += 1.5 * k * (1 - k); spin = -k * 5; }
    else if (t < ROLL0) { const k = (t - FLY1) / (ROLL0 - FLY1); p.copy(hitAt).lerp(DROP, Math.min(1, k * 1.15)); p.y = lerp(hitAt.y, DROP.y, Math.min(1, Math.pow(k * 1.15, 2))); spin = -5; }
    else if (t < ROLL1) { const k = track(t, [[ROLL0, 0], [ROLL1, 1]]), e = lerp((t - ROLL0) / (ROLL1 - ROLL0), k, 0.35); CURVE.getPointAt(clamp(e, 0, 1), p); spin = (e * length) / BALL; }
    else { const k = (t - ROLL1) / 0.55; p.copy(WAY[WAY.length - 1]).lerp(seat(t, q), k); p.y += 0.06 * Math.sin(k * Math.PI); spin = length / BALL; }
    ball.position.copy(p);
    // Kugel rollt nach −X (in den Ecken quer dazu)
    ball.rotation.set(t > ROLL0 && t < 2.6 ? -(t - ROLL0) * 2 : 0, 0, spin);
    bucket.position.set(E.x, y + 0.02, E.z); bucket.rotation.z = -a * 0.9;
    bail.position.set(E.x, y, E.z);
    const f = inBucket(t); level.visible = f > 0.03 && a < 0.6; level.position.y = lerp(-0.3, -0.05, f); level.scale.setScalar(lerp(0.8, 1.05, f));
    stretch(ropes[0], v3(E.x, y + 0.28, E.z), v3(E.x, POST - 0.18, E.z));
    stretch(ropes[1], v3(DRUM.x - BIG, DRUM.y, E.z), v3(DRUM.x - BIG - 0.14, POST - 0.18, E.z));
    stretch(ropes[2], v3(E.x + 0.13, POST - 0.04, E.z), v3(DRUM.x - BIG - 0.02, POST - 0.04, E.z));
    const h = arm(t); stretch(ropes[3], v3(DRUM.x + 0.02, DRUM.y + 0.12, B.z), v3(B.x + Math.cos(h) * ARM * 0.7, B.y + Math.sin(h) * ARM * 0.7, B.z));
    // Wasserstrahl läuft immer: in den Eimer, sonst ins Becken
    const end = a > 0.6 ? 0.3 : lerp(y - 0.3, y - 0.06, f); stream.scale.set(1, top - end, 1);
    const out = clamp((a - 0.5) * 3, 0, 1) * clamp((TIP0 + 1.9 - t) * 3, 0, 1); pour.visible = out > 0.02; pour.position.set(E.x + 0.24, y - 0.12, E.z); pour.scale.set(out, y - 0.12 - 0.3, out);
  };
  step(0); anims.push(step);
}

/** Werkstatt fürs Spiel: Kugel, Eimer, Wasser und Staub als Effekte. */
export function buildWerkstatt(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S);
  shot(g, antikMaterials(kit, daylight), anims);
  g.add(pool(0.34, 0.29, v3(E.x + 0.02, 0, E.z), poolMaterial(anims)), drainWater(GULLY, 0.15, waterMaterial(anims, 1.4)));
  steam(g, daylight, anims, HIT.clone().add(v3(-0.2, -0.1, 0)), (t) => cycle(t, ROUND) - FLY1, { n: 8, size: 0.55, height: 0.5, life: 0.8, during: 0.12 });
  return g;
}
