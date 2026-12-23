// Gestüt (Epoche 5, r_stud): langer Stall aus Bruchstein und Fachwerk, gekreuzte Pferdeköpfe an den Giebeln, in der Mitte die Durchfahrt
// unter dem Heuboden. Links der Longierzirkel mit weißem Zaun und Sand, rechts der Beschlagschuppen mit Esse und Amboss, davor die Tränke
// mit Zulauf und Ablauf. Ablauf: Das Tor geht auf, der beladene Heuwagen rollt unter den Aufzug, drei Bündel Heu wandern auf den Heuboden,
// der leere Wagen rollt zurück, das Tor geht zu; drinnen wird neu geladen. Pferde kommen in Phase 6.8. Meter, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, drainChannel, drainWater, paving, spout, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { addSoftSmoke } from './effekte';
import { anvil, coalBed, cord, embers, stack, stretch, tool } from './esse';
import { cycle, poolMaterial, ribbon, sheet, track, waterMaterial } from './fliessen';
import { hash01, type BauKit } from './kit';
import { WATER } from './landbau';
import { cutout, smooth } from './kultur';
import { bucket, climber, dungHeap, halfDoor, hayBundle, hayWagon, kerbs, lane, saddle, stall, stoneTrough, timberShed, WAGON, wagonWheel, WHEELS, type Hof } from './landgut';
import { BEAM, cornice, cresset, gableRoof, IRONWORK, joists, mittel, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, railing, timberGable, timberWall, wall, type Box, type Gap } from './mittelalter';
import type { P2 } from './antike';
import { leafTree } from './natur';
import { barrel, frame, GREEN, pick, plankLeaf, pol, range, sack, shade, TAU, v3, WHITE } from './teile';
import { dressYard } from './urzeit';
import { pasture, worn } from './weide';

const { lerp } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 8.9;
const S: Box = { x0: -6.6, x1: 6.6, z0: -5.9, z1: -1.9 }, STONE = 2.75, EAVE = 4.1, RISE = 3.1;
const BAY: Box = { x0: -2.2, x1: 2.2, z0: -2.4, z1: -1.55 }, BAY_H = 3.75, BAY_EAVE = 4.75, BAY_RISE = 2.35;
const PASS = { w: 2.9, h: 3.3 };
const PEN = v3(-5.05, 0, 3.5), PEN_R = 2.85, PEN_GATE = 1.25;
const SHED: Box = { x0: 3.4, x1: 7.3, z0: 0.5, z1: 3.5 }, HEARTH = v3(4.15, 0, 1.25);
const DRINK = v3(4.35, 0, 6.15), DRINK_L = 2.5, POOL = 0.5;
const DRAIN = [v3(5.72, 0.08, 6.15), v3(6.15, 0.07, 6.05), v3(6.62, 0.06, 5.72)];
const HOOK_Z = 0.55, BOOM = 6.02, SILL = 4.05;

// ── Ablauf des Heuwagens ────────────────────────────
const T = 37, HOME = -3.95, REL = [0.8, 0, -0.8], STOPS = REL.map((r) => HOOK_Z - r - HOME), LIFTS = [6.5, 14, 21.5];
const BUNDLE_H = 0.62, TOP_Y = 5.3, LOAD_Y = WAGON.bed + BUNDLE_H + 0.12;
/** Weg des Wagens ab dem Platz in der Durchfahrt. */
const roll = (t: number) => track(cycle(t, T), [[2.5, 0], [6.5, STOPS[0]], [11.3, STOPS[0]], [12.9, STOPS[1]], [18.8, STOPS[1]], [20.4, STOPS[2]], [26.6, STOPS[2]], [31.6, 0]]);
const gate = (t: number) => track(cycle(t, T), [[0.4, 0], [2.4, 1], [31.8, 1], [33.8, 0]]);
/** Haken: Höhe und Abstand zur Wand; dazu das Bündel, das gerade daran hängt (−1 = keins). */
function hook(t: number): { y: number; z: number; load: number } {
  const c = cycle(t, T);
  let i = LIFTS.length - 1;
  while (i >= 0 && c < LIFTS[i]) i--;
  if (i < 0) return { y: TOP_Y, z: HOOK_Z, load: -1 };
  const s = c - LIFTS[i];
  return { y: track(s, [[0, TOP_Y], [1.7, LOAD_Y], [2.1, LOAD_Y], [4.6, TOP_Y], [5.7, TOP_Y - 0.12], [6.0, TOP_Y]]), z: track(s, [[4.5, HOOK_Z], [5.7, -2.6], [6.0, -2.6], [7.2, HOOK_Z]]), load: s > 1.9 && s < 5.8 ? i : -1 };
}
const moveBundle = (i: number) => (o: THREE.Object3D, t: number) => {
  const c = cycle(t, T), h = hook(t), on = h.load === i, gone = !on && c > LIFTS[i] + 1.9 && c < 34.6;
  o.visible = !gone;
  // Ursprung = Platz auf dem Wagen in der Durchfahrt
  o.position.set(0, on ? h.y - 0.12 - BUNDLE_H - WAGON.bed : 0, on ? h.z - HOME - REL[i] : roll(t));
  o.rotation.z = on ? 0.05 * Math.sin(t * 2.1) : 0;
};

// ── Teile ───────────────────────────────────────────
/** Pferdekopf als Giebelzier, Blick nach +X, Hals unten im Ursprung, etwa 1 hoch. */
const HEAD: P2[] = [[-0.2, 0], [0.18, 0], [0.2, 0.3], [0.3, 0.42], [0.52, 0.38], [0.66, 0.42], [0.68, 0.55], [0.55, 0.68], [0.36, 0.86], [0.27, 0.93], [0.22, 1.08], [0.12, 0.94], [-0.02, 0.82], [-0.13, 0.55], [-0.2, 0.3]];
const GALLOP: P2[] = [[1.0, 0.42], [0.9, 0.6], [0.8, 0.7], [0.76, 0.8], [0.68, 0.68], [0.45, 0.5], [0.3, 0.36], [0.0, 0.31], [-0.35, 0.36], [-0.52, 0.3], [-0.74, 0.44], [-1.0, 0.3], [-0.8, 0.26], [-0.6, 0.12], [-0.72, -0.1], [-0.98, -0.34], [-0.9, -0.42], [-0.6, -0.2], [-0.38, -0.05], [-0.1, -0.02], [0.24, -0.02], [0.44, -0.08], [0.72, -0.26], [0.64, -0.42], [0.74, -0.46], [0.88, -0.24], [0.62, 0.06], [0.6, 0.2], [0.74, 0.4], [0.86, 0.34]];
function crossedHeads({ M }: Hof, at: THREE.Vector3, ry: number, k: number, seed: number) {
  const { b, m } = M, c = shade(OAK_LIGHT, seed, 0.05), shape = b.far ? HEAD : smooth(HEAD, 44);
  b.within(frame(at, ry), () => { for (const s of [-1, 1]) b.within(new THREE.Matrix4().makeScale(k, k, k).multiply(frame(v3(0, -0.2, s * 0.04), s < 0 ? Math.PI : 0, 0, -0.32)), () => { cutout(b, m.wood, shape, 0.09, c); if (!b.far) for (const f of [-1, 1]) b.blob(m.iron, v3(0.36, 0.7, f * 0.05), 0.035, 0.035, 0.02, new THREE.Color(0x3a2c22), 1, 1, 0, 7, 5); }); });
}
/** Hufeisen, Öffnung nach unten, Blick nach +Z. */
function shoe({ M }: Hof, at: THREE.Vector3, r: number) {
  const { b, m } = M;
  b.within(frame(at), () => b.tube(m.iron, range(-2.5, 2.5, b.far ? 4 : 14).map((q) => v3(Math.sin(q) * r * 0.86, Math.cos(q) * r, 0)), [0.028], new THREE.Color(IRONWORK), 5));
}

function buildStable(h: Hof) {
  const { M } = h, { b } = M, DOORS = [-0.97, 1.15], cx = (S.x0 + S.x1) / 2, cz = (S.z0 + S.z1) / 2;
  // Vorn links und rechts der Durchfahrt je zwei Boxen
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? S.x0 : BAY.x1, x1 = s < 0 ? BAY.x0 : S.x1, w = x1 - x0, xs = s < 0 ? DOORS : DOORS.map((q) => -q).reverse();
    b.within(frame(v3((x0 + x1) / 2, 0, S.z1)), () => {
      wall(M, w, STONE, xs.map((x) => ({ x, y: 0.02, w: 1.15, h: 2.2, kind: 'open' as const, arch: 'round' as const, brick: true, T: 0.4 })), 3 + s);
      xs.forEach((x, i) => b.within(frame(v3(x, 0.02, 0)), () => { stall(h, 1.15, 2.15, 1.9, 20 + i + s * 5); halfDoor(h, 1.13, 1.95, i ? 1 : -1, 30 + i + s * 3); b.within(frame(v3(0, 2.52, 0.07)), () => shoe(h, v3(0, 0, 0), 0.13)); }));
      cornice(M, w, STONE - 0.1, 40 + s);
      b.within(frame(v3(0, STONE + 0.06, 0.1)), () => timberWall(M, w, EAVE - STONE - 0.06, [{ x: 0, y: 0.42, w: 0.8, h: 0.68, flowers: 0xe05a5a }], 50 + s, { mid: 0.62 }));
      joists(M, w, STONE + 0.02, 0.1, 60 + s);
    });
  }
  onFace(b, S, 'back', 0, (w) => { wall(M, w, STONE, [{ x: 0, y: 0.02, w: 2.6, h: 2.5, kind: 'door', arch: 'round' }, ...[-4.6, -2.3, 2.3, 4.6].map((x): Gap => ({ x, y: 1.35, w: 0.7, h: 0.75, kind: 'window', arch: 'flat' }))], 7); cornice(M, w, STONE - 0.1, 44); b.within(frame(v3(0, STONE + 0.06, 0.1)), () => timberWall(M, w, EAVE - STONE - 0.06, [-4.4, 0, 4.4].map((x) => ({ x, y: 0.42, w: 0.8, h: 0.68 })), 56, { mid: 0.62 })); });
  for (const f of ['left', 'right'] as const) onFace(b, S, f, 0, (w) => {
    wall(M, w, STONE, [{ x: 0, y: 1.2, w: 0.9, h: 1.0, kind: 'window', arch: 'round' }], f === 'left' ? 8 : 9);
    cornice(M, w, STONE - 0.1, 46);
    b.within(frame(v3(0, STONE + 0.06, 0.1)), () => { timberWall(M, w, EAVE - STONE - 0.06, [], 58, { mid: 0.62 }); b.within(frame(v3(0, EAVE - STONE - 0.06, 0)), () => timberGable(M, w / 2, RISE, 62)); });
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? S.x0 : S.x1, sz < 0 ? S.z0 : S.z1, sx, sz, 0, STONE - 0.1, 70 + sx * 3 + sz);
  b.within(frame(v3(cx, 0, cz)), () => gableRoof(M, { L: (S.x1 - S.x0) / 2 + 0.42, d: (S.z1 - S.z0) / 2 + 0.1, y: EAVE, rise: RISE, over: 0.45, seed: 80, boards: [-1, 1] }));
  for (const s of [-1, 1]) crossedHeads(h, v3(cx + s * ((S.x1 - S.x0) / 2 + 0.46), EAVE + RISE + 0.1, cz), Math.PI / 2, 0.9, 90 + s);
}
/** Mittelbau mit Durchfahrt, Ladeluke und Ausleger. */
function buildBay(h: Hof) {
  const { M, t } = h, { b, m } = M, W = BAY.x1 - BAY.x0;
  onFace(b, BAY, 'front', 0, () => {
    wall(M, W, BAY_H, [{ x: 0, y: 0.0, w: PASS.w, h: PASS.h, kind: 'open', arch: 'round', T: 0.55 }], 11);
    stall(h, PASS.w, PASS.h, 4.1, 100);
    cornice(M, W, BAY_H - 0.1, 101);
    joists(M, W, BAY_H + 0.02, 0.14, 102);
    b.within(frame(v3(0, BAY_H + 0.06, 0.14)), () => {
      timberWall(M, W, BAY_EAVE - BAY_H - 0.06, [], 103, { field: 0.75, mid: 0.5 });
      b.within(frame(v3(0, BAY_EAVE - BAY_H - 0.06, 0)), () => timberGable(M, W / 2, BAY_RISE, 104, false));
      // Ladeluke: dunkle Öffnung zum Heuboden mit Rahmen, Heu auf der Schwelle, offene Läden
      const y = SILL - BAY_H - 0.06, w = 1.5, hh = 1.65;
      b.quad(m.wood, v3(-w / 2, y, 0.09), v3(w / 2, y, 0.09), v3(w / 2, y + hh, 0.09), v3(-w / 2, y + hh, 0.09), new THREE.Color(0x3a2a1c), 0.9, [0, 0], [0.9, 0.55]);
      for (const s of [-1, 1]) b.block(m.wood, (s * (w + 0.12)) / 2, y + hh / 2, 0.13, 0.14, hh + 0.2, 0.14, shade(BEAM, 105 + s), 'y', 0.08);
      for (const q of [0, hh]) b.block(m.wood, 0, y + q, 0.14, w + 0.4, 0.14, 0.18, shade(BEAM, 107 + q), 'x', 0.08);
      for (const s of [-1, 1]) b.within(frame(v3(s * (w / 2 + 0.14), y + 0.08, 0.16), s * -0.5), () => { const n = b.far ? 1 : 4; for (let i = 0; i < n; i++) b.slab(m.wood, s * ((i + 0.5) / n) * 0.7 - 0.35 / n + 0.004, s * ((i + 0.5) / n) * 0.7 + 0.35 / n - 0.004, 0, hh - 0.18, -0.025, 0.025, shade(GREEN, 110 + i, 0.07), { bev: 0, tile: 0.9 }); if (!b.far) for (const q of [0.2, hh - 0.4]) b.block(m.wood, s * 0.35, q, 0.045, 0.64, 0.09, 0.03, new THREE.Color(WHITE), 'x', 0); });
      if (t.hi) for (let i = 0; i < 90; i++) { const x = (hash01(i * 3) - 0.5) * w * 0.9; t.blade(t.m.straw, v3(x, y + 0.06, 0.14), v3((hash01(i * 3 + 1) - 0.5) * 1.4, -0.35 - hash01(i) * 0.7, 0.9).normalize(), 0.16 + hash01(i * 3 + 2) * 0.16, 0.014, v3(0, 1, 0.3), shade(0xe2cc7c, i, 0.14), 0.8, 1.1); }
    });
  });
  for (const f of ['left', 'right'] as const) onFace(b, BAY, f, 0, (w) => { wall(M, w, BAY_H, [], 12); b.within(frame(v3(0, BAY_H + 0.06, 0.05)), () => timberWall(M, w, BAY_EAVE - BAY_H - 0.06, [], 113, { mid: 0.5 })); });
  for (const s of [-1, 1]) quoins(M, s < 0 ? BAY.x0 : BAY.x1, BAY.z1, s, 1, 0, BAY_H - 0.1, 114 + s);
  const z0 = -4.0, z1 = BAY.z1 + 0.55;
  b.within(frame(v3(0, 0, (z0 + z1) / 2), Math.PI / 2), () => gableRoof(M, { L: (z1 - z0) / 2, d: W / 2 + 0.05, y: BAY_EAVE, rise: BAY_RISE, over: 0.4, seed: 120, boards: [-1] }));
  crossedHeads(h, v3(0, BAY_EAVE + BAY_RISE + 0.12, z1 + 0.05), 0, 0.85, 121);
  // Ausleger mit Streben
  b.beam(m.wood, v3(0, BOOM + 0.13, -2.4), v3(0, BOOM + 0.13, HOOK_Z + 0.4), 0.17, 0.2, shade(OAK_DARK, 122), { bevel: 0.1 });
  for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.95, BOOM - 0.95, BAY.z1 + 0.2), v3(0, BOOM + 0.06, HOOK_Z - 0.4), 0.09, 0.1, shade(OAK, 123 + s), { bevel: 0.1 });
  for (const s of [-1, 1]) b.within(frame(v3(s * 1.83, 2.35, BAY.z1)), () => cresset(M));
}
/** Longierzirkel: Sandbahn mit niedriger Bande und weißem Geländer, in der Mitte der Pfosten mit Longe. */
function buildPen(h: Hof) {
  const { M, t } = h, { b, m } = M, g = 0.62, n = b.far ? 14 : 17, a = (k: number) => PEN_GATE + g / 2 + k * (TAU - g);
  b.within(frame(PEN), () => {
    b.grid(m.stone, range(0, TAU, b.far ? 18 : 48), b.far ? [0.001, 1] : [0.001, 0.3, 0.6, 0.8, 1], (q, k) => ({ p: pol(q, k * PEN_R, 0.07 + (b.far || k < 0.1 ? 0 : 0.025 * hash01(Math.floor(q * 9) + k * 77))), uv: [Math.sin(q) * k * 3, Math.cos(q) * k * 3], c: shade(0xe9d3a2, Math.floor(q * 6) + Math.floor(k * 9) * 31, 0.05).multiplyScalar(k > 0.7 && k < 0.9 ? 0.9 : 1) }), { closed: true, flip: true });
    const step = b.far ? 14 : 34;
    for (let i = 0; i < step; i++) { const p = pol(a(i / step), PEN_R, 0), q = pol(a((i + 1) / step), PEN_R, 0); b.beam(m.wood, p.clone().setY(0.13), q.clone().setY(0.13), 0.08, 0.26, shade(OAK, 130 + i, 0.12), { bevel: 0 }); }
    railing(M, range(0, 1, n).map((k) => pol(a(k), PEN_R, 0.02)), 140, 1.25);
    // Gatter, halb offen
    const e = pol(a(1), PEN_R, 0);
    b.within(frame(e, PEN_GATE + 0.75), () => { for (const y of [0.35, 0.75, 1.15]) b.block(m.wood, 0.78, y, 0, 1.5, 0.09, 0.05, new THREE.Color(WHITE), 'x', 0); for (const x of [0.06, 1.5]) b.block(m.wood, x, 0.72, 0, 0.09, 1.2, 0.08, shade(GREEN, 150 + x), 'y', 0); b.beam(m.wood, v3(0.08, 0.35, 0.04), v3(1.46, 1.15, 0.04), 0.03, 0.08, new THREE.Color(WHITE), { up: v3(0, 0, 1), bevel: 0 }); });
    b.block(m.wood, 0, 0.75, 0, 0.17, 1.5, 0.17, shade(OAK_DARK, 151), 'y', 0.15); b.blob(m.gold, v3(0, 1.58, 0), 0.1, 0.1, 0.1, new THREE.Color(0xe8b545), 1, 1, 0, 9, 6);
    t.coil(v3(0, 1.1, 0), v3(0, 1, 0), 0.13, 5, 0.022, 152);
    if (t.hi) t.tube(t.m.rope, range(0, 1, 16).map((k) => v3(0.12 + 1.5 * k, 0.07 + 0.95 * Math.pow(1 - k, 3), 0.5 * Math.sin(k * 4))), 0.018, v3(0, 1, 0), shade(0xd8b070, 153), { sides: 5 });
  });
}
function buildFarrier(h: Hof) {
  const { M, a } = h, { b, m } = M;
  timberShed(h, SHED, 2.2, { bays: 2, rise: 1.45, seed: 160, roof: 'shingle' });
  // Boden aus Platten, Esse mit Schlot, Amboss, Werkzeug, Hufeisen am Balken
  paving(b, a.m, SHED.x0 + 0.15, SHED.x1 - 0.15, SHED.z0 + 0.2, SHED.z1 + 0.1, 0.62, 0.15, 170);
  b.within(frame(HEARTH), () => {
    b.slab(m.brick, -0.55, 0.55, 0, 0.72, -0.5, 0.5, new THREE.Color(0xffffff), { bev: 0.02, tile: 2.1 });
    b.slab(m.stone, -0.6, 0.6, 0.72, 0.8, -0.54, 0.54, pick(QUOIN, 171), { bev: 0.02 });
    coalBed(b, a.m, v3(0, 0.81, 0.06), 0.62, 0.6, 172);
    // Haube auf zwei Eisenstützen
    for (const s of [-1, 1]) b.beam(m.iron, v3(s * 0.5, 0.8, 0.46), v3(s * 0.5, 1.7, 0.46), 0.05, 0.05, new THREE.Color(IRONWORK), { bevel: 0 });
  });
  stack(b, a.m, v3(HEARTH.x, 1.68, HEARTH.z - 0.03), 0.6, 0.3, 2.7, 175, { d0: 0.55, d1: 0.3, tones: [0xc4704e, 0xb8624a, 0xce8260], soot: 0.3 });
  anvil(b, a.m, frame(v3(5.55, 0.15, 2.5), 0.5), 0.86, 0.95, 176);
  barrel(b, m.parts, v3(6.75, 0.15, 1.2), 0.85, 177);
  if (!b.far) { b.block(m.wood, 5.9, 1.72, SHED.z0 + 0.2, 1.7, 0.09, 0.07, shade(OAK, 178), 'x', 0.1); (['hammer', 'tongs', 'hammer', 'tongs'] as const).forEach((k, i) => tool(b, a.m, frame(v3(5.25 + i * 0.42, 1.7, SHED.z0 + 0.25)), k, 0.6, 179 + i)); }
  for (const i of range(0, b.far ? 3 : 7, b.far ? 3 : 7)) shoe(h, v3(lerp(3.85, 6.9, i / (b.far ? 3 : 7)), 2.18, SHED.z1 + 0.04), 0.115);
  // Anbindebalken davor
  for (const x of [4.5, 6.4]) b.block(m.wood, x, 0.55, 4.45, 0.14, 1.1, 0.14, shade(OAK, 185 + x), 'y', 0.12);
  b.beam(m.wood, v3(4.3, 1.02, 4.45), v3(6.6, 1.02, 4.45), 0.11, 0.11, shade(OAK_LIGHT, 187), { bevel: 0.25 });
}
/** Tränke: Steinsäule mit Bronzerohr, langer Trog, Überlauf in die Rinne. */
function buildDrink(h: Hof) {
  const { M, a } = h, { b, m } = M, x0 = DRINK.x - DRINK_L / 2;
  paving(b, a.m, x0 - 0.85, DRINK.x + DRINK_L / 2 + 0.15, DRINK.z - 0.85, DRINK.z + 0.85, 0.55, 0.1, 190);
  kerbs(h, x0 - 0.9, DRINK.x + DRINK_L / 2 + 0.2, DRINK.z - 0.9, DRINK.z + 0.9, 0.13, 191, 'lfb');
  stoneTrough(h, frame(v3(DRINK.x, 0.05, DRINK.z)), DRINK_L, 0.86, 0.56, 192);
  b.within(frame(v3(x0 - 0.38, 0.05, DRINK.z)), () => {
    b.slab(m.stone, -0.3, 0.3, 0, 0.22, -0.34, 0.34, pick(QUOIN, 193), { bev: 0.03 }); b.slab(m.stone, -0.2, 0.2, 0.22, 1.3, -0.24, 0.24, pick(QUOIN, 194), { bev: 0.03 }); b.slab(m.stone, -0.28, 0.28, 1.3, 1.42, -0.32, 0.32, pick(QUOIN, 195), { bev: 0.04, under: true });
    b.within(frame(v3(0, 1.4, 0), 0), () => b.within(new THREE.Matrix4().makeScale(0.55, 0.55, 0.55), () => cutout(b, m.stone, b.far ? HEAD : smooth(HEAD, 44), 0.34, pick(QUOIN, 196))));
    b.beam(m.iron, v3(0.18, 1.0, 0), v3(0.46, 0.98, 0), 0.08, 0.08, new THREE.Color(0xc98d4c), { bevel: 0.25 });
  });
  b.beam(m.iron, v3(DRINK.x + DRINK_L / 2 - 0.05, 0.5, DRINK.z), v3(DRINK.x + DRINK_L / 2 + 0.17, 0.47, DRINK.z), 0.1, 0.05, new THREE.Color(0xc98d4c), { bevel: 0.2 });
  drainChannel(b, a.m, DRAIN, 0.2, 197);
}

const spec = (kit: BauKit): AntikYard => ({
  key: 'gestuet', distance: 78,
  fires: [-1, 1].map((s) => ({ at: v3(s * 1.83, 2.47, BAY.z1 + 0.42), r: 0.1, h: 0.4, light: 4 })),
  moving: [
    { name: 'wagen', at: v3(0, 0, HOME), build: (t, a) => hayWagon({ t, a, M: mittel(kit, a), x: a.x }, 201, 0.85), move: (o, t) => { o.position.z = roll(t); } },
    ...WHEELS.map((w, i) => ({ name: `rad${i}`, at: w.clone().add(v3(0, 0, HOME)), build: (t: Hof['t'], a: Hof['a']) => wagonWheel({ t, a, M: mittel(kit, a), x: a.x }, 1), move: (o: THREE.Object3D, t: number) => { o.position.z = roll(t); o.rotation.x = roll(t) / WAGON.r; } })),
    ...REL.map((r, i) => ({ name: `heu${i}`, at: v3(0, WAGON.bed, HOME + r), build: (t: Hof['t'], a: Hof['a']) => hayBundle({ t, a, M: mittel(kit, a), x: a.x }, 0.6, BUNDLE_H, 0.38, 210 + i * 7), move: moveBundle(i) })),
    ...[-1, 1].map((s) => ({ name: `tor${s}`, at: v3(s * 1.44, 0.03, BAY.z1 - 0.06), build: (_t: Hof['t'], a: Hof['a']) => { const M = mittel(kit, a); a.b.within(frame(v3(-s * 1.44, 0, 0)), () => { plankLeaf(a.b, M.m.parts, s < 0 ? -1.44 : 0.01, s < 0 ? -0.01 : 1.44, 1.44, 1.82, a.b.far ? 1 : 6, 0, GREEN, 220 + s); if (!a.b.far) for (const y of [0.35, 1.6]) a.b.block(M.m.iron, s * 0.85, y, 0.05, 1.1, 0.07, 0.03, new THREE.Color(IRONWORK), 'x', 0); }); }, move: (o: THREE.Object3D, t: number) => { o.rotation.y = s * 2.05 * gate(t); } })),
    { name: 'fahne', at: v3(4.6, EAVE + RISE + 0.15, (S.z0 + S.z1) / 2), ry: 0.5, build: (_t, a) => { const M = mittel(kit, a); a.b.within(new THREE.Matrix4().makeTranslation(0, 1.12, 0).multiply(new THREE.Matrix4().makeScale(0.62, 0.62, 0.62)), () => cutout(a.b, a.b.far ? M.m.wood : M.m.gold, a.b.far ? GALLOP : smooth(GALLOP, 70), 0.05, new THREE.Color(0xf0bf52))); a.b.beam(M.m.iron, v3(0, 0, 0), v3(0, 1.12, 0), 0.05, 0.05, new THREE.Color(IRONWORK), { bevel: 0 }); }, move: (o, t) => { o.rotation.y = 0.55 * Math.sin(t * 0.31) + 0.22 * Math.sin(t * 0.83 + 1); } },
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const M = mittel(kit, a), h: Hof = { t, a, M, x: a.x }, { b } = a, rim = () => R - 0.05;
    const bare = (x: number, z: number) => Math.max(Math.abs(x) < 1.5 && z > -1.6 ? 1 : 0, lane(x, z, [[-5.6, -1.2], [5.8, -1.2]], 0.85), lane(x, z, [[1.6, 4.6], [6.6, 4.7]], 0.7), lane(x, z, [[1.6, 5.9], [2.6, 5.9]], 0.6), lane(x, z, [[-2.4, 4.35], [-1.5, 4.4]], 0.7), worn(x, z, PEN.x, PEN.z, PEN_R * 0.9, PEN_R * 0.9), worn(x, z, -7.5, -0.75, 1.3, 1.2), worn(x, z, 5.4, 2.4, 2.4, 2.2), Math.abs(x - 4.1) < 2.1 && Math.abs(z - DRINK.z) < 1 ? 1 : 0);
    pasture(t, R, rim, bare, 8200, 1);
    // Weg vom Tor zur Durchfahrt, beidseits mit Bordsteinen
    paving(b, a.m, -1.5, 1.5, BAY.z1 - 0.5, 8.55, 0.7, 0.11, 230);
    kerbs(h, -1.6, 1.6, BAY.z1 + 0.05, 8.6, 0.19, 231, 'lrf');
    buildStable(h); buildBay(h); buildPen(h); buildFarrier(h); buildDrink(h);
    dungHeap(h, v3(-7.5, 0, -0.75), 0.95, 0.85, 240);
    leafTree(t, v3(-2.8, 0, 6.95), 5.6, 1.45, 250, { leaves: 2200, farLeaves: 170 });
    // Kletterrose am Giebel, Sättel auf dem Geländer, Eimer an den Boxen
    b.within(frame(v3(S.x0 - 0.02, 0, -3.1), -Math.PI / 2), () => climber(h, 2.3, 4.6, 1500, 260, 0xe05a72)); b.within(frame(v3(S.x1 + 0.02, 0, -4.9), Math.PI / 2), () => climber(h, 1.7, 3.6, 900, 270));
    for (const [i, k] of [2.95, 3.5].entries()) { const p = pol(k, PEN_R, 1.31).add(PEN); saddle(h, frame(p, k), i ? 0x7a3c26 : 0xa85a2e, 280 + i); }
    for (const [i, [x, z]] of ([[-1.95, -1.15], [-4.25, -1.5], [3.1, 5.0], [7.75, 4.35]] as const).entries()) bucket(h, v3(x, 0.04, z), 290 + i, i % 2 ? 0xe2cc7c : WATER);
    sack(b, M.m.parts, v3(2.55, 0, -1.05), 0.72, 251); sack(b, M.m.parts, v3(3.0, 0, -1.35), 0.68, 252);
    dressYard(t, R, rim, 46, 60, (x, z) => Math.hypot(x, z) < R - 0.4 && Math.abs(x) > 1.8 && z > 0 && Math.hypot(x - PEN.x, z - PEN.z) > PEN_R + 0.4 && !(x > 2.4 && z > 0.3 && z < 7.3));
  },
});

export const gestuetModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const GESTUET_WORK: WorkSpot[] = [
  { at: [1.9, 1.3], face: -1.6, job: 'hängt die Heubündel an den Aufzug', path: [[2.0, 7.9], [2.0, 4.0], [1.9, 1.3]] },
  { at: [5.4, 3.95], face: Math.PI, job: 'beschlägt Hufe am Amboss', path: [[7.1, 5.8], [7.0, 4.6], [6.85, 3.95], [5.4, 3.95]] },
  { at: [-3.6, 2.9], face: -1.9, job: 'führt ein Pferd an der Longe', path: [[0, 8.2], [0, 4.6], [-2.2, 4.5], [-2.95, 3.75], [-3.6, 2.9]] },
];

/** Gestüt fürs Spiel: Seile des Aufzugs, Wasser der Tränke, Glut, Rauch und Dampf kommen als Effekte dazu. */
export function buildGestuet(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  const rope = cord(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), 0.024), iron = cord(g, new THREE.MeshStandardMaterial({ color: 0x8d8a88, roughness: 0.5, metalness: 0.6 }), 0.05);
  const hang = (t: number) => { const h = hook(t); stretch(rope, v3(0, h.y, h.z), v3(0, BOOM + 0.05, h.z)); stretch(iron, v3(0, h.y - 0.16, h.z), v3(0, h.y + 0.04, h.z)); };
  hang(0); anims.push(hang);
  // Wasser: Rohr, Spiegel, Überlauf, Rinne
  const x0 = DRINK.x - DRINK_L / 2, x1 = DRINK.x + DRINK_L / 2, flow = waterMaterial(anims, 1.2), T0 = 0.13, w = 0.43 - T0;
  g.add(ribbon(spout(v3(x0 + 0.08, 1.0, DRINK.z), v3(1, 0, 0), 0.34, 1.0 - POOL), 0.07, flow));
  const top = sheet([[-0.42, -w], [DRINK_L - 0.42 - T0 * 2, -w], [DRINK_L - 0.42 - T0 * 2, w], [-0.42, w]], poolMaterial(anims));
  top.position.set(x0 + T0 + 0.42, POOL, DRINK.z); g.add(top);
  g.add(ribbon(spout(v3(x1 + 0.12, 0.5, DRINK.z), v3(1, 0, 0), 0.14, 0.42), 0.08, flow), drainWater(DRAIN, 0.2, flow));
  embers(g, anims, v3(HEARTH.x, 0.84, HEARTH.z + 0.06), 0.55, 0.52, 260);
  addSoftSmoke(g, daylight, anims, v3(HEARTH.x, 4.7, HEARTH.z), { opacity: 0.42, size: 0.75, height: 3.2, tone: 0.72 });
  addSoftSmoke(g, daylight, anims, v3(-7.5, 0.8, -0.75), { opacity: 0.16, size: 0.6, height: 1.3 });
  return g;
}
