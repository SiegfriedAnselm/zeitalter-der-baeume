// Plattenwerk (Epoche 3, s_platemill): links das Brettlager, rechts das Plattenlager, dahinter die Halle mit Ziegeldach. Dazwischen läuft die
// Leimstrecke, immer im Kreis: Aus dem linken Haus rollt ein Brett unter der Leimwalze durch, ein zweites rutscht über die Schräge
// darauf, der Hebelbaum mit den Steingewichten presst beide zusammen, Leim quillt aus der Fuge, und die fertige Platte rollt ins rechte Haus.
// Der Leim steht warm auf dem Herd und fließt nur, solange ein Brett unter der Walze ist. Alles in Metern (Platz 6 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { beamEnds, BLUE, BRONZE, LIMESTONE, OCHRE, onSide, orthostats, parapet, plasterWall, RED, STONE_TONES, stripe, wing, WOOD, WOOD_DARK, WOOD_LIGHT, type Body, type BronzeMaterials, type Hole } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { addSoftSmoke } from './effekte';
import { crucible } from './erz';
import { cycle, ribbon, sheet, streamMaterial, track, wayLength } from './fliessen';
import { stoneBlock } from './fels';
import { board, boardRow, boardStack, shavings } from './holz';
import { log, POLE, pot, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, SUN } from './krieger';
import { fireMouth, kilnFire } from './ofen';
import { swarm } from './pfeilbogen';
import { frame, pick, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, firewood, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';
import { openShed } from './weide';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const Z = v3(0, 0, 1);

const R = 5.9;
const rim = (a: number) => 5.6 + 0.12 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 1061) - 0.5) * 0.45;
const HALL: Body = { x0: -2.85, x1: 2.85, z0: -4.5, z1: -1.45, top: 2.9 };
const LEFT: Body = { x0: -5.15, x1: -2.9, z0: -1.75, z1: 2.5, top: 2.85 }, RIGHT: Body = { x0: 2.9, x1: 5.15, z0: -1.75, z1: 2.5, top: 2.85 }, HZ = (LEFT.z0 + LEFT.z1) / 2;
/** Strecke entlang X: Höhe der Rollbahn, Lage der Leimwalze und der Presse; Maße eines Bretts. */
const LINE_Z = 1.35, DECK = 0.9, LEN = 1.5, WIDE = 0.52, TH = 0.065, GLUE_X = -1.6, GLUE_R = 0.15, PRESS = 0.4;
/** Schräge für das zweite Brett. */
const CHUTE0 = v3(-2.95, 2.2, LINE_Z), CHUTE1 = v3(-0.5, 1.2, LINE_Z), PITCH = Math.atan2(CHUTE0.y - CHUTE1.y, CHUTE1.x - CHUTE0.x);
/** Hebelbaum: Drehpunkt, Lage der Gewichte und des Hubseils (Abstand vom Drehpunkt), größter Hub der Pressplatte. */
const PIVOT = v3(PRESS, 1.66, -1.0), ARM = LINE_Z - PIVOT.z, WEIGHT = 4.35, TIP = 4.85, LIFT = 0.56;
const GALLOWS = { z: PIVOT.z + TIP, y: 3.45 }, DRUM = v3(PRESS + 1.95, 0.72, PIVOT.z + TIP), DRUM_R = 0.14;
const HEARTH = v3(GLUE_X, 0, -0.15), HEARTH_H = 1.12;
const SIGN = v3(-4.35, 0, 3.35), GLUE = 0xd98a2c;

// ── Ablauf ──────────────────────────────────────────

const ROUND = 14;
/** Zeit des Bretts `i` (0/1): Zwei Durchgänge überlappen sich, während die fertige Platte abrollt. */
const age = (t: number, i: number) => cycle(t, ROUND * 2, i * ROUND);
const OUT: Array<[number, number]> = [[13, PRESS], [17.2, 4.25]];
const lowerX = (a: number) => (a < 6 ? lerp(-3.95, PRESS, clamp((a - 0.3) / 4.1, 0, 1)) : track(a, OUT));
/** Hub der Pressplatte über dem fertigen Paar: senkt sich, federt kurz nach, hält, hebt sich. */
const lift = (time: number) => { const t = cycle(time, ROUND); return LIFT * track(t, [[7.1, 1], [8.3, 0], [11.7, 0], [12.9, 1]]) + (t > 8.3 && t < 9.2 ? 0.012 * Math.sin((t - 8.3) * 14) * (9.2 - t) : 0); };
const tilt = (time: number) => Math.atan(lift(time) / ARM);
function upper(a: number): { x: number; y: number; pitch: number } {
  const base = DECK + TH * 1.5;
  if (a > 6.9) return { x: a < 12 ? PRESS : track(a, OUT), y: base + 0.014 * (1 - smoothstep(a, 7.9, 8.6)), pitch: 0 };
  const k = clamp((a - 4.4) / 1.8, 0, 1), land = smoothstep(a, 6.2, 6.9), x0 = lerp(-3.9, -0.72, k * k * 0.6 + k * 0.4), pitch = PITCH * (1 - land), onRail = CHUTE0.y - (x0 - CHUTE0.x) * Math.tan(PITCH) + 0.07;
  return { x: lerp(x0, PRESS, land), y: a < 6.2 ? onRail : lerp(onRail, base + 0.014, land) + Math.sin(pitch) * LEN * 0.12 * land, pitch };
}

// ── Bauteile ────────────────────────────────────────

/** Platte aus zwei verleimten Brettern, dazwischen die dunkle Leimfuge; Mitte = Ursprung, entlang X. */
function plate(t: UrzeitBuilder, local: THREE.Matrix4, seed: number, len = LEN) {
  t.b.within(local, () => {
    if (!t.hi) { t.b.block(t.m.wood, 0, 0, 0, len, TH * 2, WIDE, shade(WOOD_LIGHT, seed), 'x', 0); return; }
    for (const s of [-1, 1]) board(t, frame(v3(0, s * TH * 0.52, 0)), len, WIDE, TH * 0.96, seed + s);
    t.b.block(t.m.wood, 0, 0, 0, len + 0.012, 0.014, WIDE + 0.012, new THREE.Color(0xb0681f), 'x', 0);
  });
}
/** Stapel aus fertigen Platten, Lagen über Kreuz. */
function plateStack(t: UrzeitBuilder, at: THREE.Vector3, ry: number, rows: number, seed: number) {
  t.b.within(frame(at, ry), () => {
    for (const s of [-1, 1]) t.b.block(t.m.wood, s * 0.5, 0.05, 0, 0.13, 0.1, 1.55, shade(WOOD_DARK, seed + s), 'z', 0.12);
    for (let j = 0; j < rows; j++) for (let i = 0; i < 3; i++) { const o = (i - 1) * (WIDE - 0.015), q = seed + j * 9 + i, turn = j % 2 ? Math.PI / 2 : 0; plate(t, frame(v3(j % 2 ? o : 0, 0.17 + j * 0.138, j % 2 ? 0 : o), turn + (hash01(q) - 0.5) * 0.03), q * 7); }
  });
}

function buildStores(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t, wall = 0xf6dcae;
  for (const [i, H] of [LEFT, RIGHT].entries()) {
    const inner = i ? 'left' : 'right', outer = i ? 'right' : 'left', lz = (LINE_Z - HZ) * (i ? 1 : -1), c = i ? BLUE : RED, w = H.z1 - H.z0;
    wing(b, m, H, 0, 0.34, 161000 + i * 100, {
      front: { doors: [{ x: 0, y: 0.05, w: 1.15, h: 1.9, leaf: i ? RED : BLUE, open: 0 }] },
      [outer]: { windows: [{ x: -1.1, y: 1.15, w: 0.7, h: 0.75 }, { x: 1.1, y: 1.15, w: 0.7, h: 0.75 }] }, back: {},
    }, wall, c);
    // Innenseite zur Strecke: Luken für Bretter und Platten
    const hatches: Hole[] = [{ x: lz, y: DECK - 0.14, w: 0.86, h: 0.5 }, ...(i ? [] : [{ x: lz, y: CHUTE0.y - 0.12, w: 0.86, h: 0.5 }])];
    onSide(b, H, inner, () => {
      plasterWall(b, m, w, H.top + 0.34, hi ? hatches : [], 161050 + i, wall);
      orthostats(b, m, w, 0.6, 161060 + i); stripe(b, m, w, 0.72, 0.1, c); beamEnds(b, m, w, H.top - 0.04, 161070 + i, 0.26, 0.5);
      for (const o of hatches) {
        b.quad(m.wood, v3(o.x - o.w / 2, o.y, hi ? -0.33 : 0.012), v3(o.x + o.w / 2, o.y, hi ? -0.33 : 0.012), v3(o.x + o.w / 2, o.y + o.h, hi ? -0.33 : 0.012), v3(o.x - o.w / 2, o.y + o.h, hi ? -0.33 : 0.012), new THREE.Color(0x2e2018));
        for (const s of [-1, 1]) b.block(m.wood, o.x + s * (o.w / 2 + 0.05), o.y + o.h / 2, 0.03, 0.13, o.h + 0.1, 0.13, shade(i ? BLUE : RED, s), 'y', 0.1);
        b.block(m.wood, o.x, o.y + o.h + 0.07, 0.04, o.w + 0.36, 0.14, 0.17, shade(WOOD_DARK, o.y), 'x', 0.1);
      }
    }, 0);
    parapet(b, m, H, 0.34, 161080 + i, [inner]);
  }
  // Links trocknen Bretter auf dem Dach, rechts liegen Platten
  boardStack(t, x, v3(-4.03, LEFT.top + 0.02, -0.55), Math.PI / 2, 1.9, 5, 5, 161200, 2);
  boardStack(t, x, v3(-4.03, LEFT.top + 0.02, 1.5), Math.PI / 2, 1.5, 5, 3, 161300, 2);
  plateStack(t, v3(4.03, RIGHT.top + 0.02, 0.55), 0.04, 4, 161400);
}

function buildLine(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b } = t;
  // Rollbahn links und rechts der Presse: Holme und Beine (die Rollen drehen sich eigens)
  for (const [x0, x1] of [[-2.88, PRESS - 0.86], [PRESS + 0.86, 2.88]]) {
    for (const s of [-1, 1]) {
      b.block(m.wood, (x0 + x1) / 2, DECK - 0.07, LINE_Z + s * 0.37, x1 - x0, 0.15, 0.09, shade(WOOD, s + x0), 'x', 0.12);
      for (const k of [0.12, 0.88]) { const px = lerp(x0, x1, k); b.block(m.wood, px, (DECK - 0.14) / 2, LINE_Z + s * 0.37, 0.11, DECK - 0.14, 0.1, shade(BLUE, k + s, 0.05), 'y', 0.12); }
    }
    for (const k of [0.12, 0.88]) b.block(m.wood, lerp(x0, x1, k), 0.28, LINE_Z, 0.07, 0.09, 0.7, shade(WOOD, k), 'z', 0.12);
  }
  // Schräge für das obere Brett
  for (const s of [-1, 1]) {
    b.beam(m.wood, CHUTE0.clone().add(v3(0, -0.03, s * 0.2)), CHUTE1.clone().add(v3(0, -0.03, s * 0.2)), 0.09, 0.08, shade(WOOD_LIGHT, s + 3), { bevel: 0.12 });
    b.beam(m.wood, CHUTE0.clone().add(v3(0, 0.04, s * 0.33)), CHUTE1.clone().add(v3(0, 0.04, s * 0.33)), 0.05, 0.17, shade(RED, s, 0.05), { bevel: 0.12 });
    const c = CHUTE0.clone().lerp(CHUTE1, 0.86); b.block(m.wood, c.x, (c.y - 0.05 + DECK) / 2, LINE_Z + s * 0.37, 0.08, c.y - DECK - 0.02, 0.08, shade(WOOD, s + 8), 'y', 0.12);
  }
  for (const k of [0.1, 0.86]) { const c = CHUTE0.clone().lerp(CHUTE1, k); b.block(m.wood, c.x, c.y - 0.09, LINE_Z, 0.08, 0.06, 0.78, shade(WOOD, k), 'z', 0.12); }
  // Lagerböcke der Leimwalze
  for (const s of [-1, 1]) b.block(m.wood, GLUE_X, DECK + 0.2, LINE_Z + s * 0.4, 0.15, 0.4, 0.09, shade(OCHRE, s, 0.05), 'y', 0.12);
  // Pressbett auf Quadern
  const bed = 1.68;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) stoneBlock(t, frame(v3(PRESS + (i - 1) * (bed / 3), 0.19 + j * 0.37, LINE_Z)), bed / 3 - 0.006, 0.37, 0.86, pick(STONE_TONES, i + j * 5), 161500 + i + j * 5, { rough: 0.02, round: 0.04 });
  b.block(m.wood, PRESS, DECK - 0.075, LINE_Z, bed, 0.15, 0.78, shade(WOOD_LIGHT, 5), 'x', 0.06);
  // Vier Führungspfosten mit Rahmen, darin gleitet die Pressplatte
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) { b.block(m.wood, PRESS + s * 0.72, 1.5, LINE_Z + f * 0.48, 0.15, 3.0, 0.15, shade(RED, s + f * 2, 0.05), 'y', 0.12); b.block(m.stone, PRESS + s * 0.72, 0.09, LINE_Z + f * 0.48, 0.34, 0.22, 0.34, shade(LIMESTONE, s + f), 'y', 0.12); b.block(m.bronze, PRESS + s * 0.72, 2.6, LINE_Z + f * 0.48, 0.17, 0.09, 0.17, new THREE.Color(BRONZE), 'y', 0.08); }
    b.block(m.wood, PRESS + s * 0.72, 2.95, LINE_Z, 0.17, 0.17, 1.3, shade(BLUE, s, 0.05), 'z', 0.1);
  }
  for (const f of [-1, 1]) b.block(m.wood, PRESS, 3.1, LINE_Z + f * 0.48, 1.85, 0.15, 0.16, shade(WOOD, f), 'x', 0.1);
}

function buildLever(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  // Drehlager hinten
  b.block(m.stone, PIVOT.x, 0.14, PIVOT.z, 1.0, 0.3, 0.62, shade(LIMESTONE, 3), 'x', 0.1);
  for (const s of [-1, 1]) { b.block(m.wood, PIVOT.x + s * 0.27, 1.12, PIVOT.z, 0.17, 1.8, 0.24, shade(WOOD, s + 2), 'y', 0.1); b.beam(m.wood, v3(PIVOT.x + s * 0.95, 0.03, PIVOT.z), v3(PIVOT.x + s * 0.34, 1.3, PIVOT.z), 0.12, 0.12, shade(WOOD_DARK, s), { bevel: 0.2 }); }
  b.within(frame(PIVOT, 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.001, -0.42], [0.06, -0.42], [0.06, 0.42], [0.001, 0.42]], 12, () => new THREE.Color(BRONZE)));
  // Galgen mit Rolle und Winde
  for (const s of [-1, 1]) { log(x, v3(PRESS + s * 1.12, -0.05, GALLOWS.z), v3(PRESS + s * 0.98, GALLOWS.y + 0.12, GALLOWS.z), 0.095, 0.08, POLE, 161600 + s, 0.008); b.beam(m.wood, v3(PRESS + s * 1.1, 0.02, GALLOWS.z + 0.75), v3(PRESS + s * 1.04, 1.75, GALLOWS.z + 0.06), 0.1, 0.1, shade(WOOD, s + 4), { bevel: 0.2 }); }
  b.block(m.wood, PRESS, GALLOWS.y + 0.05, GALLOWS.z, 2.5, 0.19, 0.19, shade(RED, 3, 0.05), 'x', 0.1);
  b.within(frame(v3(PRESS + 0.12, GALLOWS.y - 0.14, GALLOWS.z), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.06], [0.13, -0.06], [0.09, 0], [0.13, 0.06], [0.001, 0.06]], 15, () => shade(OCHRE, 1)));
  b.block(m.wood, PRESS + 0.12, GALLOWS.y - 0.09, GALLOWS.z + 0.09, 0.1, 0.22, 0.04, shade(WOOD, 7), 'y', 0.1);
  t.tube(t.m.rope, [v3(PRESS + 0.24, GALLOWS.y - 0.1, GALLOWS.z), v3(DRUM.x - DRUM_R * 0.4, DRUM.y + DRUM_R, DRUM.z)], hi ? 0.02 : 0.03, Z, new THREE.Color(0xe8c896), { sides: hi ? 5 : 3 });
  for (const s of [-1, 1]) { for (const f of [-1, 1]) b.beam(m.wood, v3(DRUM.x + f * 0.36, 0, DRUM.z + s * 0.42), v3(DRUM.x, DRUM.y + 0.1, DRUM.z + s * 0.38), 0.1, 0.1, shade(WOOD, s + f * 2), { bevel: 0.2 }); }
}

function buildGlue(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t, H = HEARTH;
  // Herd aus Quadern mit Feuerloch nach vorn, darauf der Leimkessel
  for (let j = 0; j < 3; j++) for (const s of [-1, 1]) stoneBlock(t, frame(v3(H.x + s * 0.42, 0.18 + j * 0.36, H.z)), 0.32, 0.36, 1.0, pick(STONE_TONES, s + j * 3), 161700 + s + j * 3, { rough: 0.03, round: 0.05 });
  for (let j = 0; j < 3; j++) stoneBlock(t, frame(v3(H.x, 0.18 + j * 0.36, H.z - 0.36)), 0.56, 0.36, 0.3, pick(STONE_TONES, j * 3), 161720 + j, { rough: 0.03 });
  stoneBlock(t, frame(v3(H.x, HEARTH_H - 0.12, H.z)), 1.18, 0.24, 1.06, shade(LIMESTONE, 2), 161730, { rough: 0.02, round: 0.05 });
  b.within(frame(v3(H.x, 0, H.z)), () => fireMouth(t, x, { w: 0.25, h: 0.5, z0: -0.1, z1: 0.52, wall: 0.1, bricks: true }, 161740));
  crucible(t, v3(H.x, HEARTH_H, H.z), 0.34, 161750, 0xb87a56);
  b.within(frame(v3(H.x, HEARTH_H + 0.34, H.z)), () => b.lathe(m.stone, [[0.29, 0], [0.001, 0.012]], 18, () => new THREE.Color(GLUE)));
  // Rinne zur Walze
  const [p, q] = [CHANNEL[0], CHANNEL[1]], a = p.clone().add(v3(0, -0.05, 0)), c = q.clone().add(v3(0, -0.05, 0));
  b.beam(m.wood, a, c, 0.17, 0.05, shade(WOOD, 3), { bevel: 0.1 });
  for (const s of [-1, 1]) b.beam(m.wood, a.clone().add(v3(s * 0.08, 0.05, 0)), c.clone().add(v3(s * 0.08, 0.05, 0)), 0.035, 0.12, shade(WOOD_LIGHT, s), { bevel: 0.1 });
  for (const s of [-1, 1]) b.block(m.wood, GLUE_X + s * 0.11, 0.7, 0.72, 0.06, 1.42, 0.06, shade(WOOD, s + 5), 'y', 0.12);
  // Leimtöpfe, Holz, Pinsel
  pot(x, 'jar', 'brown', v3(H.x - 0.95, 0.01, 0.25), 0.5, 161760, { handles: 2 }); pot(x, 'kumpf', 'plain', v3(H.x + 0.85, 0.01, 0.35), 0.3, 161770);
  if (hi) for (let i = 0; i < 3; i++) t.log(v3(H.x + 0.8 + i * 0.04, 0.1, 0.35), v3(H.x + 0.98 + i * 0.1, 0.55, 0.28 + i * 0.07), 0.016, 0.014, { mat: m.wood, tint: shade(WOOD_LIGHT, i), seed: i, seg: 6, rings: 1 });
  firewood(t, v3(H.x - 0.98, 0, -0.75), 0, 5, 4, 0.75, 161780);
}
/** Weg des Leims: aus dem Kessel durch die Rinne auf die Walze. */
const CHANNEL = [v3(GLUE_X, HEARTH_H + 0.36, HEARTH.z + 0.3), v3(GLUE_X, DECK + TH + GLUE_R * 2 + 0.17, LINE_Z - 0.05)];

function buildYard(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  openShed(t, m, x, HALL, { ridge: 4.75, roof: 'tile', earth: true, seed: 162000, bays: 4, windows: [-1.9, 0, 1.9], wall: 0xf6dcae, band: BLUE, motif: 'plates', ink: 0x9c3f2c });
  for (const [i, px] of [-2.0, 2.05].entries()) boardStack(t, x, v3(px, 0.08, -3.1), 0, 1.35, 6, 9 - i * 2, 162100 + i * 60, 2);
  plateStack(t, v3(0.05, 0.08, -3.2), 0, 7, 162300);
  // Vorn: Bretter zum Trocknen angelehnt, fertige Platten
  boardRow(t, x, v3(-2.35, 0, 3.55), 0.12, 2.1, t.hi ? 9 : 5, 1.55, 162400);
  plateStack(t, v3(3.45, 0, 3.55), -0.5, 6, 162500);
  shavings(t, v3(-1.0, 0.01, 2.6), 0.8, 60, 162600, 0.5);
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(3.0), 0.075, 0.056, POLE, 162650, 0.01);
  for (let i = 0; i < 6; i++) t.pebble(v3(Math.sin(i * 1.05) * 0.2, 0.05, Math.cos(i * 1.05) * 0.2).add(SIGN), 0.14, 0.1, 0.12, 162655 + i);
}

const S: BronzeYard = {
  key: 'plattenwerk-1', distance: 62, flags: [{ at: v3(-2.7, 4.5, -2.97), top: 1.5, len: 1.1, h: 0.42, dir: 1, color: RED }, { at: v3(2.6, 4.5, -2.97), top: 1.5, len: 1.1, h: 0.42, dir: 1, color: OCHRE }], flames: [],
  fill: (t, m, x) => {
    yard(t, R, rim, undefined, 0.9);
    buildStores(t, m, x); buildLine(t, m); buildLever(t, m, x); buildGlue(t, m, x); buildYard(t, m, x);
    dressYard(t, R, rim, 60, 80, (px, z) => z > 2.7 && Math.hypot(px, z) > 4.3 && Math.hypot(px - SIGN.x, z - SIGN.z) > 0.4 && Math.hypot(px - 3.45, z - 3.55) > 1.2);
  },
  moving: [
    { name: 'banner', at: SIGN.clone().add(v3(0, 2.75, 0.13)), build: (t) => banner(t, 0.8, 1.15, { ground: 0x2f6070, motif: 'plates', ink: 0xf8dfa0, trim: SUN }, 162700), move: (o, t) => { o.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0); } },
    {
      name: 'hebelbaum', at: PIVOT,
      build: (t, m) => {
        const { b } = t;
        b.beam(m.wood, v3(0, 0, -0.35), v3(0, 0, TIP + 0.22), 0.3, 0.3, shade(WOOD_LIGHT, 4), { w1: 0.22, h1: 0.22, bevel: 0.16 });
        for (const z of [-0.2, ARM - 0.24, ARM + 0.24, WEIGHT - 0.2, WEIGHT + 0.2]) b.block(m.bronze, 0, 0, z, lerp(0.32, 0.25, z / TIP), lerp(0.32, 0.25, z / TIP), 0.07, new THREE.Color(BRONZE), 'z', 0.16);
      },
      move: (o, t) => { o.rotation.x = -tilt(t); },
    },
    {
      // Pressplatte mit Sattel, auf dem der Baum aufliegt
      name: 'pressplatte', at: v3(PRESS, DECK + TH * 2, LINE_Z),
      build: (t, m) => { const { b } = t; b.block(m.wood, 0, 0.09, 0, 1.6, 0.18, 0.62, shade(WOOD, 6), 'x', 0.08); for (const s of [-1, 1]) { b.block(m.bronze, s * 0.72, 0.09, 0, 0.09, 0.2, 0.66, new THREE.Color(BRONZE), 'z', 0.06); b.block(m.wood, s * 0.72, 0.09, 0, 0.14, 0.14, 0.8, shade(RED, s), 'z', 0.1); } b.block(m.wood, 0, 0.295, 0, 0.62, 0.23, 0.42, shade(WOOD_DARK, 3), 'x', 0.1); b.block(m.wood, 0, 0.42, 0, 0.36, 0.05, 0.28, shade(OCHRE, 3), 'x', 0.1); },
      move: (o, t) => { o.position.y = lift(t); },
    },
    {
      name: 'gewichte', at: PIVOT,
      build: (t) => {
        for (const [i, dz] of [-0.17, 0.17].entries()) {
          t.tube(t.m.rope, [v3(0, 0.12, dz), v3(0.14, -0.05, dz), v3(0.05, -0.36, dz), v3(-0.05, -0.36, dz), v3(-0.14, -0.05, dz), v3(0, 0.12, dz)], t.hi ? 0.02 : 0.03, Z, new THREE.Color(0xe8c896), { sides: t.hi ? 5 : 3 });
          stoneBlock(t, frame(v3(0, -0.66, dz)), 0.52, 0.66, 0.28, shade([0xd8c6a4, 0xc6b498][i], i, 0.05), 162800 + i, { rough: 0.05, round: 0.12 });
        }
      },
      move: (o, t) => { const a = tilt(t), v = (tilt(t + 0.05) - tilt(t - 0.05)) * 10; o.position.set(0, Math.sin(a) * WEIGHT, Math.cos(a) * WEIGHT); o.rotation.x = -v * 0.22 + 0.012 * Math.sin(t * 2.1); },
    },
    {
      name: 'hubseil', at: v3(PRESS, GALLOWS.y - 0.12, GALLOWS.z),
      build: (t) => t.tube(t.m.rope, [v3(0, 0, 0), v3(0, -1, 0)], t.hi ? 0.02 : 0.03, Z, new THREE.Color(0xe8c896), { sides: t.hi ? 5 : 3 }),
      move: (o, t) => { o.scale.y = GALLOWS.y - 0.12 - (PIVOT.y + Math.sin(tilt(t)) * TIP) - 0.1; },
    },
    {
      name: 'winde', at: DRUM,
      build: (t, m) => {
        const { b, hi } = t;
        b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.52], [0.055, -0.52], [0.055, -0.29], [DRUM_R - 0.02, -0.29], [DRUM_R - 0.02, 0.29], [0.055, 0.29], [0.055, 0.66], [0.001, 0.66]], 15, () => shade(WOOD_LIGHT, 2)));
        if (hi) t.coil(v3(0, 0, 0), Z, DRUM_R - 0.02, 8, 0.02, 3);
        for (let i = 0; i < 2; i++) b.within(frame(v3(0, 0, 0.58), 0, 0, (i * Math.PI) / 2), () => b.block(m.wood, 0, 0, 0, 0.07, 1.05, 0.07, shade(RED, i), 'y', 0.2));
      },
      move: (o, t) => { o.rotation.z = (Math.sin(tilt(t)) * TIP) / DRUM_R; },
    },
    {
      name: 'leimwalze', at: v3(GLUE_X, DECK + TH + GLUE_R, LINE_Z),
      build: (t, m) => { const { b } = t, c = [new THREE.Color(GLUE), new THREE.Color(0xc0741e)]; b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(m.wood, [[GLUE_R - 0.03, -0.3], [GLUE_R, -0.28], [GLUE_R, 0.28], [GLUE_R - 0.03, 0.3], [0.001, 0.3]], 18, (a) => c[Math.floor((a / TAU) * 6) % 2]); b.lathe(m.wood, [[0.045, -0.48], [0.045, 0.48], [0.001, 0.48]], 12, () => shade(WOOD_DARK, 3)); }); },
      move: (o, t) => { o.rotation.z = -lowerX(cycle(t, ROUND)) / GLUE_R * (cycle(t, ROUND) < 6 ? 1 : 0); },
    },
  ],
};

export const plattenwerkModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, S);
/** Plattenwerk fürs Spiel: dazu Bretter, Leim, Rollen, Feuer und Dampf. */
export function buildPlattenwerk(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildBronzeYard(kit, daylight, anims, S), um = urzeitMaterials(kit, false);
  const part = (fn: (t: UrzeitBuilder) => void) => { const t = new UrzeitBuilder(um, true); fn(t); return t.b.build(); };
  // Rollen der Bahn drehen sich, solange etwas darüber läuft
  const at = [...range(-2.72, PRESS - 1.0, 5), ...range(PRESS + 1.0, 2.72, 4)];
  swarm(g, anims, part((t) => t.b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => t.b.lathe(um.wood, [[0.001, -0.33], [0.055, -0.33], [0.055, 0.33], [0.001, 0.33]], 8, (a) => shade(a < 0.9 ? WOOD_DARK : WOOD_LIGHT, 3)))), at.length, (i, t, o) => {
    const k = cycle(t, ROUND);
    o.position.set(at[i], DECK - 0.055, LINE_Z);
    o.rotation.z = -(at[i] < PRESS ? lowerX(Math.min(k, 5)) : track(k < 5 ? k + ROUND : k, OUT)) / 0.055;
  });
  // Brettpaare: unten das geleimte, oben das aufgelegte
  swarm(g, anims, part((t) => board(t, frame(v3(0, 0, 0)), LEN, WIDE, TH, 5)), 2, (i, t, o) => o.position.set(lowerX(age(t, i)), DECK + TH / 2, LINE_Z));
  swarm(g, anims, part((t) => board(t, frame(v3(0, 0, 0)), LEN, WIDE, TH, 12)), 2, (i, t, o) => { const u = upper(age(t, i)); o.position.set(u.x, u.y, LINE_Z); o.rotation.z = -u.pitch; });
  // Leimschicht: wächst hinter der Walze, wird beim Pressen zur Fuge
  const film = streamMaterial(anims, 0xe39a34, 0, { streak: 0xffd68a, amount: 0.5, rough: 0.12 });
  film.set(99);
  for (const i of [0, 1]) {
    const o = sheet([[-1, -WIDE / 2 + 0.02], [0, -WIDE / 2 + 0.02], [0, WIDE / 2 - 0.02], [-1, WIDE / 2 - 0.02]], film.mat);
    g.add(o);
    anims.push((t) => { const a = age(t, i), x = lowerX(a), front = x + LEN / 2, k = clamp(front - GLUE_X, 0, LEN); o.visible = k > 0.01 && a < 7.5; o.position.set(front, DECK + TH + 0.004, LINE_Z); o.scale.x = Math.max(0.001, k); });
  }
  const amber = new THREE.MeshStandardMaterial({ color: 0xd98a2c, roughness: 0.15, envMapIntensity: 0.9 });
  const seam = new THREE.Group(); seam.add(new THREE.Mesh(new THREE.BoxGeometry(LEN + 0.014, 0.016, WIDE + 0.016), amber));
  swarm(g, anims, seam, 2, (i, t, o) => { const a = age(t, i); o.position.set(lowerX(a), DECK + TH, LINE_Z); o.scale.setScalar(a > 7.9 && a < 18 ? 1 : 0.0001); });
  // Leim quillt aus der Fuge und läuft ein Stück hinunter
  const bead = new THREE.Group(); bead.add(new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), amber));
  const B = 15;
  swarm(g, anims, bead, B * 2, (i, t, o) => {
    const a = age(t, i % 2), j = Math.floor(i / 2), k = smoothstep(a, 7.9 + hash01(j) * 0.5, 9.3 + hash01(j + 5) * 1.5), r = 0.006 + hash01(j + 9) ** 2 * 0.019;
    o.position.set(lowerX(a) + ((j + 0.5 + (hash01(j + 3) - 0.5) * 1.7) / B - 0.5) * LEN, DECK + TH - k * r * 1.5, LINE_Z + WIDE / 2 + 0.006);
    o.scale.set(r * k, r * k * (1 + 1.6 * k * hash01(j + 7)), r * k * 0.8).max(v3(0.0001, 0.0001, 0.0001));
    if (a > 18) o.scale.setScalar(0.0001);
  });
  // Leim fließt vom Kessel auf die Walze, solange ein Brett darunter läuft
  const glue = streamMaterial(anims, GLUE, 0.45, { streak: 0xffd080, amount: 0.75, fine: 0.8, rough: 0.12 }), way = [CHANNEL[0], CHANNEL[1], CHANNEL[1].clone().add(v3(0, -0.06, 0.05)), v3(GLUE_X, DECK + TH + GLUE_R * 2 - 0.005, LINE_Z + 0.01)], L = wayLength(way);
  g.add(ribbon(way, 0.12, glue.mat));
  const [on, off] = [0.6, 4.1];
  anims.push((t) => { const k = cycle(t, ROUND); glue.set(k < on ? -1 : ((k - on) / 0.9) * L, k > off - 0.7 ? ((k - off + 0.7) / 0.9) * (L + 0.1) : -1); });
  kilnFire(g, kit, daylight, anims, [{ at: v3(HEARTH.x, 0.03, HEARTH.z + 0.5), ry: 0, w: 0.22, h: 0.48, deep: 0.5, flame: 0.5 }]);
  addSoftSmoke(g, daylight, anims, v3(HEARTH.x, HEARTH_H + 0.42, HEARTH.z), { opacity: 0.55, size: 0.5, height: 1.7 });
  return g;
}
