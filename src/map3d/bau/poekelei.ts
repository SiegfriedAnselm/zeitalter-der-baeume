// Pökelei (Epoche 3, s_pickling): weiß-blaues, kühles Steinhaus mit Windturm. Aus der linken Luke fährt eine Hängebahn mit frischen Schinken in
// den Hof und durch die rechte wieder hinein: Unter dem Trichter rieselt Salz auf das Fleisch, über dem großen Tongefäß sinkt es in die Lake,
// zieht durch, tropft ab und kommt dunkel und haltbar heraus. Ein Gegengewicht hebt und senkt. Vorn verschlossene Pökeltöpfe und Salz.
// Alles in Metern (Platz 4 m Radius), Vorderseite +Z. Gemeinsame Teile: `salz.ts`.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { beamEnds, BLUE, BRONZE, clayRoof, doorway, LIMESTONE, OCHRE, onSide, orthostats, parapet, plasterWall, RED, stripe, wing, WOOD, WOOD_DARK, WOOD_LIGHT, type Body, type BronzeMaterials, type Hole } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { disc } from './erz';
import { cycle, sheet, streamMaterial, track } from './fliessen';
import { stoneBlock } from './fels';
import { log, POLE, pot, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner } from './krieger';
import { swarm } from './pfeilbogen';
import { ham, SALT, saltBasket, saltHeap, saltJet, sealedJar, type Cure } from './salz';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const Y = v3(0, 1, 0), Z = v3(0, 0, 1);

const R = 3.9;
const rim = (a: number) => 3.68 + 0.1 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 1081) - 0.5) * 0.35;
const HOUSE: Body = { x0: -2.65, x1: 2.65, z0: -2.8, z1: -0.55, top: 2.8 }, TOWER: Body = { x0: -0.75, x1: 0.75, z0: -2.35, z1: -1.2, top: 4.15 };
/** Hängebahn: Abstand der beiden Luken von der Mitte, vorderste Stelle, Höhe der Schiene, Eckradius. */
const SIDE = 1.75, FRONT = 1.55, RAIL = 2.35, BEND = 0.6, BACK = -1.25, HAM = 0.62, HANG = 0.12;
const LEGS = [FRONT - BEND - BACK, (Math.PI / 2) * BEND, (SIDE - BEND) * 2, (Math.PI / 2) * BEND, FRONT - BEND - BACK], WAY = LEGS.reduce((s, l) => s + l, 0);
/** Punkt der Bahn nach `s` Metern, mit Laufrichtung. */
function along(s: number): { p: V; yaw: number } {
  const [a, c, w] = LEGS;
  if (s < a) return { p: v3(-SIDE, RAIL, BACK + s), yaw: 0 };
  if (s < a + c) { const q = (s - a) / BEND; return { p: v3(-SIDE + BEND - Math.cos(q) * BEND, RAIL, FRONT - BEND + Math.sin(q) * BEND), yaw: q }; }
  if (s < a + c + w) return { p: v3(-SIDE + BEND + s - a - c, RAIL, FRONT), yaw: Math.PI / 2 };
  if (s < a + c * 2 + w) { const q = (s - a - c - w) / BEND; return { p: v3(SIDE - BEND + Math.sin(q) * BEND, RAIL, FRONT - BEND + Math.cos(q) * BEND), yaw: Math.PI / 2 + q }; }
  return { p: v3(SIDE, RAIL, FRONT - BEND - (s - a - c * 2 - w)), yaw: Math.PI };
}
const SALT_X = -0.75, VAT_X = 0.75, PITCH = 0.75, FIRST = LEGS[0] + LEGS[1] + (SALT_X + SIDE - BEND) - 4 * PITCH, COUNT = Math.ceil((WAY - FIRST) / PITCH), AT_SALT = 4, AT_VAT = 6;
const VAT_H = 1.08, BRINE = 0.93, SINK = 1.2, SIGN = v3(-3.3, 0, 0.55);

// ── Ablauf ──────────────────────────────────────────

/** Alle Schinken rücken im selben Takt eine Stelle weiter; dazwischen wird gesalzen und getaucht. */
const STEP = 8, MOVE = 1.1;
const beat = (t: number) => cycle(t, STEP);
const dip = (t: number) => track(beat(t), [[1.4, 0], [2.6, 1], [5.6, 1], [6.8, 0]]);
interface Piece { p: V; yaw: number; drop: number; n: number; t: number; swing: number }
function piece(i: number, time: number): Piece {
  const age = cycle(time, STEP * COUNT, i * STEP), n = Math.floor(age / STEP), t = age - n * STEP, k = track(t, [[0, 0], [MOVE, 1]]), { p, yaw } = along(clamp(FIRST + (n - 1 + k) * PITCH, 0, WAY));
  // nach dem Anhalten pendelt das Fleisch aus
  const swing = (t < MOVE ? -0.1 * Math.sin((t / MOVE) * Math.PI) : 0.09 * Math.exp(-(t - MOVE) * 1.6) * Math.sin((t - MOVE) * 5)) * (n === AT_VAT && t > 1.4 ? 0.3 : 1);
  return { p, yaw, drop: n === AT_VAT ? dip(time) * SINK : 0, n, t, swing };
}
const cureOf = (q: Piece, c: Cure): number => {
  const salted = q.n > AT_SALT ? 1 : q.n < AT_SALT ? 0 : smoothstep(q.t, 1.9, 4.6), cured = q.n > AT_VAT || (q.n === AT_VAT && q.t > 4.2) ? 1 : 0;
  return c === 'cured' ? cured : cured ? 0 : c === 'raw' ? (salted < 1 ? 1 : 0) : salted > 0.01 ? lerp(0.9, 1.02, salted) : 0;
};

// ── Bauteile ────────────────────────────────────────

function buildHouse(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t, H = HOUSE, wall = 0xf2f1e4, w = H.x1 - H.x0;
  wing(b, m, H, 0, 0.34, 181000, { left: { windows: [{ x: 0, y: 1.5, w: 0.7, h: 0.55 }] }, right: { windows: [{ x: 0, y: 1.5, w: 0.7, h: 0.55 }] }, back: { windows: [{ x: -1.3, y: 1.5, w: 0.7, h: 0.55 }, { x: 1.3, y: 1.5, w: 0.7, h: 0.55 }] } }, wall, BLUE);
  const door = { x: 0, y: 0.05, w: 1.1, h: 1.85 }, hatches: Hole[] = [-1, 1].map((s) => ({ x: s * SIDE, y: RAIL - HAM - HANG - 0.16, w: 0.72, h: HAM + 0.46 })), gaps: Array<[number, number]> = [[-0.7, 0.7]];
  onSide(b, H, 'front', () => {
    plasterWall(b, m, w, H.top + 0.34, hi ? [...hatches, door] : [door], 181050, wall); orthostats(b, m, w, 0.75, 181060, gaps); stripe(b, m, w, 0.87, 0.14, BLUE, gaps); beamEnds(b, m, w, H.top + 0.02, 181070, 0.26, 0.5);
    doorway(b, m, door, 181080, 0x5f97a8, 0);
    for (const o of hatches) {
      const z = hi ? -0.33 : 0.012;
      b.quad(m.wood, v3(o.x - o.w / 2, o.y, z), v3(o.x + o.w / 2, o.y, z), v3(o.x + o.w / 2, o.y + o.h, z), v3(o.x - o.w / 2, o.y + o.h, z), new THREE.Color(0x2b2622));
      for (const s of [-1, 1]) b.block(m.wood, o.x + s * (o.w / 2 + 0.05), o.y + o.h / 2, 0.03, 0.13, o.h + 0.1, 0.13, shade(RED, s, 0.05), 'y', 0.1);
      b.block(m.wood, o.x, o.y - 0.05, 0.05, o.w + 0.34, 0.1, 0.2, shade(WOOD_LIGHT, o.x), 'x', 0.1); b.block(m.wood, o.x, o.y + o.h + 0.07, 0.04, o.w + 0.36, 0.14, 0.17, shade(BLUE, o.x, 0.05), 'x', 0.1);
    }
  }, 0);
  parapet(b, m, H, 0.34, 181090, ['front']);
  // Windturm: fängt den kühlen Wind und leitet ihn hinunter
  const T = TOWER, h = T.top - H.top + 0.24;
  for (const side of ['front', 'back', 'left', 'right'] as const) onSide(b, T, side, (tw) => {
    const slot = { x: 0, y: 0.5, w: tw - 0.5, h: 0.62 };
    plasterWall(b, m, tw, h, hi ? [slot] : [], 181100 + tw, wall); stripe(b, m, tw, 0.28, 0.12, BLUE);
    b.quad(m.wood, v3(-slot.w / 2, slot.y, hi ? -0.3 : 0.012), v3(slot.w / 2, slot.y, hi ? -0.3 : 0.012), v3(slot.w / 2, slot.y + slot.h, hi ? -0.3 : 0.012), v3(-slot.w / 2, slot.y + slot.h, hi ? -0.3 : 0.012), new THREE.Color(0x3a322c));
    for (let i = 0; i < 4; i++) b.beam(m.wood, v3(-slot.w / 2 - 0.05, slot.y + 0.08 + i * 0.155, 0.0), v3(slot.w / 2 + 0.05, slot.y + 0.08 + i * 0.155, 0.0), 0.15, 0.035, shade(i % 2 ? BLUE : WOOD_LIGHT, i, 0.06), { up: v3(0, 1, 0.7), bevel: 0.1 });
  }, H.top);
  clayRoof(b, m, T, T.top, 181200); parapet(b, m, T, 0.24, 181210);
  // Auf dem Dach: Töpfe und Körbe
  const x = { px: [-2.1, -1.5, 1.45, 2.1], z: [-1.3, -2.1, -1.4, -2.0] };
  x.px.forEach((px, i) => saltBasket(t, v3(px, H.top + 0.03, x.z[i]), 0.27, 0.32, 181220 + i * 5));
}

function buildRail(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  t.tube(m.wood, range(0.45, WAY - 0.45, hi ? 46 : 16).map((s) => along(s).p), 0.042, Y, shade(WOOD_LIGHT, 4), { sides: hi ? 7 : 4 });
  // Portal hinter der Bahn, Arme halten die Schiene von oben
  const zp = FRONT - 0.62, top = 3.55;
  for (const s of [-1, 1]) {
    b.block(m.stone, s * 1.32, 0.1, zp, 0.42, 0.24, 0.42, shade(LIMESTONE, s), 'y', 0.12); b.block(m.wood, s * 1.32, top / 2 + 0.1, zp, 0.17, top - 0.1, 0.17, shade(RED, s, 0.05), 'y', 0.12);
    b.beam(m.wood, v3(s * 1.32, top - 0.7, zp), v3(s * 0.8, top - 0.06, zp), 0.1, 0.1, shade(WOOD, s), { bevel: 0.2 });
    // Eckpfosten außen
    const c = v3(s * (SIDE + 0.12), 0, FRONT + 0.12), e = along(s < 0 ? LEGS[0] + LEGS[1] / 2 : WAY - LEGS[0] - LEGS[1] / 2).p;
    log(x, c.clone().setY(-0.05), c.clone().setY(RAIL + 0.35), 0.075, 0.062, POLE, 181300 + s, 0.008); b.beam(m.wood, c.clone().setY(RAIL + 0.24), e.clone().setY(RAIL + 0.2), 0.08, 0.08, shade(WOOD, s + 3), { bevel: 0.2 }); b.block(m.bronze, e.x, RAIL + 0.1, e.z, 0.04, 0.24, 0.04, new THREE.Color(BRONZE), 'y', 0.1);
  }
  b.block(m.wood, 0, top + 0.06, zp, 3.2, 0.17, 0.19, shade(BLUE, 3, 0.05), 'x', 0.1);
  for (const px of [SALT_X - 0.36, SALT_X + 0.36, VAT_X - 0.36, VAT_X + 0.36]) { b.block(m.wood, px, top + 0.02, FRONT - 0.24, 0.09, 0.1, 1.0, shade(WOOD, px), 'z', 0.12); b.block(m.bronze, px, (top + RAIL) / 2, FRONT, 0.032, top - RAIL, 0.032, new THREE.Color(BRONZE), 'y', 0.1); }
  // Salztrichter
  b.within(frame(v3(SALT_X, 2.72, FRONT)), () => {
    for (const s of [-1, 1]) { b.quad(m.wood, v3(-0.1, 0, s * 0.14), v3(0.1, 0, s * 0.14), v3(0.3, 0.5, s * 0.32), v3(-0.3, 0.5, s * 0.32), shade(WOOD_LIGHT, s)); b.quad(m.wood, v3(0.1, 0, s * 0.14), v3(-0.1, 0, s * 0.14), v3(-0.3, 0.5, s * 0.32), v3(0.3, 0.5, s * 0.32), shade(WOOD_LIGHT, s)); b.quad(m.wood, v3(s * 0.1, 0, -0.14), v3(s * 0.1, 0, 0.14), v3(s * 0.3, 0.5, 0.32), v3(s * 0.3, 0.5, -0.32), shade(WOOD, s)); b.quad(m.wood, v3(s * 0.1, 0, 0.14), v3(s * 0.1, 0, -0.14), v3(s * 0.3, 0.5, -0.32), v3(s * 0.3, 0.5, 0.32), shade(WOOD, s)); }
    for (const s of [-1, 1]) { b.block(m.wood, s * 0.31, 0.53, 0, 0.06, 0.12, 0.72, shade(BLUE, s, 0.05), 'z', 0.1); b.block(m.wood, 0, 0.53, s * 0.33, 0.68, 0.12, 0.06, shade(BLUE, s + 3, 0.05), 'x', 0.1); }
    saltHeap(t, v3(0, 0.42, 0), 0.28, 0.26, 181400);
  });
  // Auffangkasten: Was am Fleisch vorbeirieselt, wird wieder verwendet
  b.within(frame(v3(SALT_X, 0, FRONT)), () => {
    for (const s of [-1, 1]) { for (const f of [-1, 1]) b.block(m.wood, s * 0.4, 0.29, f * 0.3, 0.09, 0.58, 0.09, shade(WOOD, s + f * 2), 'y', 0.15); b.block(m.wood, s * 0.46, 0.7, 0, 0.05, 0.26, 0.78, shade(WOOD_LIGHT, s), 'z', 0.1); b.block(m.wood, 0, 0.7, s * 0.37, 0.92, 0.26, 0.05, shade(WOOD_LIGHT, s + 3), 'x', 0.1); }
    b.block(m.wood, 0, 0.6, 0, 0.9, 0.06, 0.74, shade(WOOD_DARK, 3), 'x', 0.05);
    b.within(frame(v3(0, 0.62, 0)).scale(v3(1.2, 1, 1)), () => saltHeap(t, v3(0, 0, 0), 0.34, 0.24, 181420));
  });
}

function buildVat(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b } = t;
  // Pökelgefäß in einem Ring aus Quadern
  pot(x, 'kumpf', 'wave', v3(VAT_X, 0, FRONT), VAT_H, 181500);
  for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * TAU; stoneBlock(t, frame(pol(a, 0.68, 0.13).add(v3(VAT_X, 0, FRONT)), a), 0.44, 0.28, 0.24, shade(LIMESTONE, i, 0.08), 181510 + i, { rough: 0.03, round: 0.05 }); }
  // Rolle über dem Gefäß und Rolle des Gegengewichts
  for (const z of [FRONT, FRONT - 0.42]) b.within(frame(v3(VAT_X, 3.44, z), 0, 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.05], [0.12, -0.05], [0.085, 0], [0.12, 0.05], [0.001, 0.05]], 15, () => shade(OCHRE, z)));
  t.tube(t.m.rope, [v3(VAT_X, 3.56, FRONT), v3(VAT_X, 3.56, FRONT - 0.42)], t.hi ? 0.014 : 0.025, v3(1, 0, 0), new THREE.Color(0xe8c896), { sides: t.hi ? 5 : 3 });
}

function buildGoods(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b } = t;
  // Gestell mit fertigen Schinken
  b.within(frame(v3(3.0, 0, 1.25), Math.PI / 2 - 0.35), () => {
    for (const s of [-1, 1]) { b.block(m.wood, s * 0.72, 0.98, 0, 0.1, 1.95, 0.1, shade(RED, s, 0.05), 'y', 0.12); b.block(m.stone, s * 0.72, 0.07, 0, 0.28, 0.18, 0.36, shade(LIMESTONE, s), 'y', 0.12); }
    b.block(m.wood, 0, 1.86, 0, 1.75, 0.1, 0.1, shade(BLUE, 3, 0.05), 'x', 0.1); b.block(m.wood, 0, 0.35, 0, 1.4, 0.08, 0.08, shade(WOOD, 3), 'x', 0.12);
    for (let i = 0; i < 4; i++) b.within(frame(v3(-0.5 + i * 0.335, 1.8, 0), 0.25 * (hash01(i) - 0.5)), () => ham(t, 0.72, 'cured', 181600 + i));
  });
  // Verschlossene Pökeltöpfe, Salz, Lakekrüge
  for (const [i, [px, z, h]] of ([[-2.75, 1.75, 0.66], [-2.3, 2.3, 0.6], [-2.95, 2.3, 0.0], [-1.75, 2.75, 0.64], [2.0, 2.7, 0.62], [2.55, 2.4, 0.56]] as const).entries()) if (h) sealedJar(t, x, v3(px, 0.01, z), h, 181650 + i * 2, [0xf6ecd4, 0xc9d8d4, 0xe9b89a][i % 3]);
  for (const [i, [px, z]] of ([[-0.95, 2.6], [-0.3, 2.85], [-1.75, 0.35]] as const).entries()) saltBasket(t, v3(px, 0.01, z), 0.26, 0.33, 181700 + i * 5);
  for (const [i, [px, z]] of ([[0.62, 2.75], [1.15, 2.95]] as const).entries()) pot(x, 'amphora', i ? 'band' : 'cream', v3(px, 0.01, z), 0.62, 181720 + i, { handles: 2 });
  // Hackklotz mit Messer neben der Tür
  b.within(frame(v3(-0.85, 0, 0.1)), () => { b.lathe(t.m.end, [[0.3, 0], [0.28, 0.55], [0.001, 0.551]], 16, () => shade(WOOD_LIGHT, 2)); b.beam(m.bronze, v3(-0.05, 0.6, 0.02), v3(0.16, 0.57, 0.05), 0.02, 0.09, new THREE.Color(0xf6cf8c), { bevel: 0.1 }); b.beam(m.wood, v3(-0.05, 0.6, 0.02), v3(-0.2, 0.63, 0), 0.03, 0.035, shade(WOOD_DARK, 2)); });
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(2.7), 0.07, 0.052, POLE, 181750, 0.01);
  for (let i = 0; i < 6; i++) t.pebble(pol(i * 1.05, 0.19, 0.05).add(SIGN), 0.13, 0.09, 0.11, 181755 + i);
}

const S: BronzeYard = {
  key: 'poekelei-1', distance: 58, flags: [], flames: [],
  fill: (t, m, x) => {
    yard(t, R, rim, undefined, 0.9);
    buildHouse(t, m); buildRail(t, m, x); buildVat(t, m, x); buildGoods(t, m, x);
    dressYard(t, R, rim, 45, 60, (px, z) => z > 0 && Math.hypot(px, z) > 3.1 && Math.hypot(px - SIGN.x, z - SIGN.z) > 0.35);
  },
  moving: [
    { name: 'banner', at: SIGN.clone().add(v3(0, 2.47, 0.12)), build: (t) => banner(t, 0.75, 1.05, { ground: 0xf3ead2, motif: 'ham', ink: 0xb2402e, trim: 0x3f7f98 }, 181800), move: (o, t) => { o.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0); } },
    {
      name: 'gegengewicht', at: v3(VAT_X, 0, FRONT - 0.42),
      build: (t) => { stoneBlock(t, frame(v3(0, 0, 0)), 0.3, 0.42, 0.24, shade(0xcdbb98, 3), 181810, { rough: 0.04, round: 0.08 }); t.coil(v3(0, 0.02, 0), v3(1, 0, 0), 0.2, 2, 0.014, 3); },
      move: (o, t) => { o.position.y = 0.95 + dip(t) * SINK; },
    },
    {
      name: 'gewichtseil', at: v3(VAT_X, 3.44, FRONT - 0.42),
      build: (t) => t.tube(t.m.rope, [v3(0, 0, 0), v3(0, -1, 0)], t.hi ? 0.014 : 0.025, Z, new THREE.Color(0xe8c896), { sides: t.hi ? 5 : 3 }),
      move: (o, t) => { o.scale.y = 3.44 - 0.95 - dip(t) * SINK - 0.18; },
    },
  ],
};

export const poekeleiModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, S);
/** Pökelei fürs Spiel: dazu die Schinken auf der Bahn, Salz, Lake, Ringe und Tropfen. */
export function buildPoekelei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildBronzeYard(kit, daylight, anims, S), um = urzeitMaterials(kit, false), part = (fn: (t: UrzeitBuilder) => void) => { const t = new UrzeitBuilder(um, true); fn(t); return t.b.build(); };
  const hide = (o: THREE.Object3D) => o.scale.setScalar(0.0001);
  // Laufrolle mit Haken je Schinken, dazu das Seil, an dem er in die Lake sinkt
  swarm(g, anims, part((t) => { t.b.within(frame(v3(0, 0.06, 0), 0, 0, Math.PI / 2), () => t.b.lathe(um.wood, [[0.001, -0.035], [0.065, -0.035], [0.05, 0], [0.065, 0.035], [0.001, 0.035]], 9, () => new THREE.Color(BRONZE))); t.b.block(um.wood, 0.05, -0.02, 0, 0.014, 0.18, 0.03, new THREE.Color(BRONZE), 'y', 0); t.b.block(um.wood, 0.02, -0.1, 0, 0.07, 0.016, 0.03, new THREE.Color(BRONZE), 'x', 0); }), COUNT, (i, t, o) => { const q = piece(i, t); o.position.copy(q.p); o.rotation.y = q.yaw; });
  swarm(g, anims, part((t) => t.tube(um.rope, [v3(0, 0, 0), v3(0, -1, 0)], 0.012, Z, new THREE.Color(0xe8c896), { sides: 4 })), 1, (_i, t, o) => { o.position.set(VAT_X, RAIL - 0.08, FRONT); o.scale.y = Math.max(0.0001, dip(t) * SINK + 0.04); });
  for (const c of ['raw', 'salted', 'cured'] as const) swarm(g, anims, part((t) => ham(t, HAM, c, 7)), COUNT, (i, t, o) => {
    const q = piece(i, t), k = cureOf(q, c);
    if (!k) { hide(o); return; }
    o.position.copy(q.p); o.position.y -= HANG + q.drop; o.rotation.set(q.swing, q.yaw - Math.PI / 2, 0, 'YXZ'); o.rotation.z = q.swing; o.rotation.x = 0; o.scale.set(k, k > 0.99 ? 1 : k, k);
  });
  // Salz rieselt vor und hinter der Schiene auf das Fleisch und in den Kasten
  const jets = [-0.09, 0, 0.09].map((z, i) => saltJet(g, anims, v3(SALT_X + (i - 1) * 0.05, 2.74, FRONT + z), 1.98, 0.028 + (i % 2) * 0.01));
  anims.push((t) => { const k = beat(t); for (const j of jets) j.set(k < 1.6 ? -1 : (k - 1.6) / 0.35, k > 4.6 ? (k - 4.6) / 0.35 : -1); });
  const grain = new THREE.Group(); grain.add(new THREE.Mesh(new THREE.TetrahedronGeometry(1), new THREE.MeshStandardMaterial({ color: SALT, roughness: 0.9, flatShading: true })));
  swarm(g, anims, grain, 40, (i, t, o) => {
    const k = beat(t), s = cycle(t * 1.7 + hash01(i), 1), a = hash01(i + 5) * TAU, out = 0.05 + hash01(i + 9) * 0.22;
    if (k < 1.9 || k > 4.9) { hide(o); return; }
    o.position.set(SALT_X + Math.sin(a) * out * Math.sqrt(s), 2.2 - 0.25 * hash01(i + 3) - s * s * 1.2, FRONT + Math.cos(a) * out * Math.sqrt(s)); o.rotation.set(i, s * 9, 0); o.scale.setScalar(0.008 + hash01(i + 1) * 0.009);
  });
  // Lake: steigt, wenn das Fleisch eintaucht; Ringe beim Ein- und Auftauchen, danach Tropfen
  const lake = streamMaterial(anims, 0x9fb7a6, 0.04, { amount: 0.18, fine: 1.4, rough: 0.12 }), pool = sheet(disc(0.5, 24), lake.mat);
  lake.set(99); pool.position.set(VAT_X, BRINE, FRONT); g.add(pool);
  const surface = (t: number) => BRINE - 0.05 + 0.06 * smoothstep(dip(t), 0.45, 1);
  anims.push((t) => { pool.position.y = surface(t); });
  const ring = new THREE.Group(); ring.add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 4, 28).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe4f2ea, roughness: 0.2 })));
  swarm(g, anims, ring, 6, (i, t, o) => { const k = beat(t) - (i < 3 ? 2.0 : 6.0) - (i % 3) * 0.35, q = k / 1.3; o.position.set(VAT_X, surface(t) + 0.002, FRONT); if (q <= 0 || q >= 1) hide(o); else o.scale.set(0.14 + q * 0.34, 0.6 * (1 - q), 0.14 + q * 0.34); });
  const drop = new THREE.Group(); drop.add(new THREE.Mesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshStandardMaterial({ color: 0xcfe4dc, roughness: 0.1 })));
  swarm(g, anims, drop, 14, (i, t, o) => {
    const k = beat(t), s = cycle(t * 1.5 + hash01(i + 2), 1), from = RAIL - HANG - HAM - dip(t) * SINK, end = surface(t), y = from - s * s * 1.6;
    if (k < 6.0 || y < end || from < end + 0.05) { hide(o); return; }
    o.position.set(VAT_X + (hash01(i) - 0.5) * 0.18, y, FRONT + (hash01(i + 7) - 0.5) * 0.18); o.scale.set(0.009, 0.016, 0.009);
  });
  return g;
}
