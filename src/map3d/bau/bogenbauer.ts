// Bogenbauer (Epoche 3, s_bowyer): Haus mit Ziegeldach, der Giebel zeigt nach vorn und trägt einen riesigen bemalten Bogen. Rechts das offene
// Holzlager mit trocknenden Bogenstäben. Vorn der Spannbaum: Die Winde zieht die Sehne Kerbe für Kerbe herunter, der Bogen biegt sich und
// federt am Ende zurück. Links macht Dampf über dem Feuer die Stäbe biegsam. Alles in Metern (Platz 4 m Radius), Vorderseite +Z.
// Gemeinsame Teile: `pfeilbogen.ts`.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { BLUE, BRONZE, doorway, gableField, latticeWindow, LIMESTONE, OCHRE, onSide, orthostats, plasterWall, post, RED, stripe, tileRoof, WOOD, WOOD_LIGHT, type Body, type BronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { addSoftSmoke } from './effekte';
import { crucible } from './erz';
import { cycle, track } from './fliessen';
import { shavings } from './holz';
import { lashing, log, POLE, ridgeRoll, thatch, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, bow, SUN } from './krieger';
import { bendingBow, drawn, stave } from './pfeilbogen';
import { frame, range, shade, soft, v3 } from './teile';
import { dressYard, fireEffects, fireplace, yard, type UrzeitBuilder } from './urzeit';

const { lerp } = THREE.MathUtils;
const X = v3(1, 0, 0), Z = v3(0, 0, 1);

const R = 3.9;
const rim = (a: number) => 3.68 + 0.1 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 1041) - 0.5) * 0.35;
const H: Body = { x0: -3.25, x1: 0.25, z0: -3.4, z1: -0.65, top: 2.45 }, CX = (H.x0 + H.x1) / 2, CZ = (H.z0 + H.z1) / 2, RIDGE = 4.05;
/** Offenes Holzlager rechts am Haus. */
const SHED = { x0: 0.3, x1: 3.5, zb: -3.15, zf: -0.95, yb: 3.0, yf: 2.15 };
/** Spannbaum: Pfosten, Höhe des Griffs, halbe Bogenlänge; Rolle unten, Winde rechts daneben. */
const TREE = v3(1.35, 0, 1.25), GRIP = 2.62, HALF = 1.15, BOW_Z = 0.2, PULLEY = 0.34;
const DRUM = v3(3.0, 0.62, 1.25 + BOW_Z), DRUM_R = 0.13;
const FIRE = v3(-2.15, 0, 1.75), BOX_Y = 1.12, SIGN = v3(-3.45, 0, 0.35);

/** Ein Durchgang: in drei Stufen spannen, prüfen, loslassen und ausfedern. */
const ROUND = 15;
const PULL: Array<[number, number]> = [[0.8, 0], [2.9, 0.36], [4.0, 0.36], [6.1, 0.7], [7.2, 0.7], [9.3, 1], [11.4, 1]];
function pull(time: number): number {
  const t = cycle(time, ROUND), s = t - 11.4;
  return s > 0 ? Math.exp(-s * 3.2) * Math.cos(s * 17) * (s < 0.09 ? 1 : 0.42) : track(t, PULL);
}
/** Höhe des Hakens an der Sehne. */
const hookY = (time: number) => GRIP + drawn(HALF, Math.max(-0.12, pull(time))).hook;

function buildHouse(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t, D = (H.x1 - H.x0) / 2, L = (H.z1 - H.z0) / 2, wall = 0xf6dcae;
  for (const side of ['front', 'back', 'left', 'right'] as const) onSide(b, H, side, (w) => {
    const door = { x: 0.55, y: 0.06, w: 1.15, h: 1.9 }, holes = side === 'front' ? [{ x: -0.95, y: 1.0, w: 0.75, h: 0.8 }] : side === 'right' ? [] : [{ x: 0, y: 1.1, w: 0.75, h: 0.8 }], doors = side === 'front' ? [door] : [], gaps = doors.map((d): [number, number] => [d.x - d.w / 2 - 0.15, d.x + d.w / 2 + 0.15]);
    plasterWall(b, m, w, H.top, [...holes, ...doors], 141000 + w, wall);
    orthostats(b, m, w, 0.55, 141010 + w, gaps); stripe(b, m, w, 0.68, 0.14, RED, gaps);
    holes.forEach((q, i) => latticeWindow(b, m, q, 141020 + i, BLUE, side === 'left' ? 1 : 0));
    doors.forEach((d) => doorway(b, m, d, 141030, 0x8a5a36, 1.2));
  }, 0);
  // Dach mit First nach vorn; im gedrehten System läuft er entlang X
  b.within(frame(v3(CX, 0, CZ), Math.PI / 2), () => {
    for (const s of [-1, 1]) gableField(b, m, s * L, 0, D, H.top, RIDGE - H.top - 0.05, s, wall);
    b.quad(m.wood, v3(L, H.top + 0.02, D), v3(-L, H.top + 0.02, D), v3(-L, H.top + 0.02, -D), v3(L, H.top + 0.02, -D), shade(WOOD, 4).multiplyScalar(0.7), 0.9);
    tileRoof(b, m, -L - 0.42, L + 0.25, 0, D, H.top + 0.12, RIDGE, 0.3, 7, 141040, 0.27);
  });
  for (const s of [-1, 1]) b.beam(m.wood, v3(CX + s * (D + 0.3), H.top - 0.12, H.z1 + 0.42), v3(CX - s * 0.05, RIDGE + 0.16, H.z1 + 0.42), 0.07, 0.2, shade(RED, s, 0.04), { up: v3(1, 1, 0), bevel: 0.1 });
  // Der große Bogen: Zeichen des Hauses, von weitem zu sehen
  const zb = H.z1 + 0.6, W = 2.05, limb = (k: number) => v3(CX + k * W, RIDGE + 0.5 - 1.55 * k * k + (Math.abs(k) > 0.86 ? (Math.abs(k) - 0.86) * 3.6 : 0), zb), limbInk = new THREE.Color(0xf3c552);
  t.tube(m.wood, range(-1, 1, hi ? 48 : 14).map(limb), (q) => { const e = Math.abs(q * 2 - 1); return 0.125 - 0.075 * e; }, Z, (q) => { const e = Math.abs(q * 2 - 1); return e < 0.13 ? new THREE.Color(BLUE) : e > 0.93 ? new THREE.Color(BLUE) : Math.abs(e - 0.5) < 0.05 || Math.abs(e - 0.17) < 0.03 ? new THREE.Color(RED) : limbInk; }, { sides: hi ? 10 : 5, vScale: 0.6 });
  const s0 = limb(-0.94), s1 = limb(0.94);
  t.tube(t.m.rope, [s0, s1], hi ? 0.022 : 0.035, Z, new THREE.Color(0xfff0d2), { sides: hi ? 5 : 3 });
  if (hi) { for (const k of [-0.08, 0.08]) t.coil(limb(k), X, 0.12, 4, 0.02, k * 90); for (const k of [-0.94, 0.94]) t.coil(limb(k), X, 0.055, 4, 0.014, k * 90); }
  for (const s of [-1, 1]) b.beam(m.wood, v3(CX + s * 0.75, RIDGE - 0.75, H.z1 + 0.05), limb(s * 0.37).add(v3(0, -0.08, 0)), 0.08, 0.08, shade(WOOD, s), { bevel: 0.2 });
}

function buildStore(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t, S = SHED, W = S.x1 - S.x0;
  for (const px of [S.x0 + 1.55, S.x1 - 0.12]) { post(b, m, px, S.zf, 0, S.yf + 0.02, 0.17, 141100 + px); post(b, m, px, S.zb + 0.15, 0, S.yb - 0.1, 0.17, 141104 + px); }
  b.block(m.wood, (S.x0 + S.x1) / 2, S.yf + 0.07, S.zf, W, 0.15, 0.17, shade(WOOD, 2), 'x', 0.1); b.block(m.wood, (S.x0 + S.x1) / 2, S.yb - 0.02, S.zb + 0.15, W, 0.15, 0.17, shade(WOOD, 3), 'x', 0.1);
  thatch(x, (s, k) => v3(S.x0 + s - 0.02, lerp(S.yf - 0.02, S.yb + 0.22, k) - 0.05 * Math.sin(k * Math.PI), lerp(S.zf + 0.42, S.zb - 0.12, k)), { S: W + 0.36, closed: false, courses: 4, run: 2.9, thick: 0.17, seed: 141110, density: 0.34, cell: 0.28 });
  ridgeRoll(x, (k) => v3(lerp(S.x0, S.x1 + 0.38, k), S.yb + 0.33, S.zb - 0.1), Z, 0.12, 4, 141120);
  // Trockenregal: Stäbe liegen quer in Lagen
  for (const px of [S.x0 + 0.4, S.x1 - 0.55]) { for (const z of [-2.75, -1.75]) b.block(m.wood, px, 0.95, z, 0.09, 1.9, 0.09, shade(WOOD, px + z), 'y', 0.15); for (const y of [0.35, 0.85, 1.35]) b.block(m.wood, px, y, -2.25, 0.07, 0.07, 1.15, shade(WOOD_LIGHT, px + y), 'z', 0.15); }
  for (const [j, y] of [0.35, 0.85, 1.35].entries()) for (let i = 0; i < (hi ? 11 : 4); i++) { const z = lerp(-2.72, -1.8, i / (hi ? 10 : 3)), up = hi && i % 3 === 1 ? 0.075 : 0; stave(t, v3(S.x0 + 0.12, y + 0.075 + up, z), v3(S.x1 - 0.22 + (hash01(i + j * 11) - 0.5) * 0.2, y + 0.075 + up, z + (hash01(i * 3 + j) - 0.5) * 0.05), hi ? 0.036 : 0.06, 141130 + i + j * 13, 0.02); }
  // Stäbe lehnen am vorderen Balken
  for (let i = 0; i < (hi ? 6 : 3); i++) { const px = lerp(2.25, 3.2, i / (hi ? 5 : 2)); stave(t, v3(px, 0.02, S.zf + 0.55), v3(px + 0.05, 1.95 + hash01(i) * 0.12, S.zf + 0.14), hi ? 0.036 : 0.05, 141180 + i); }
}

function buildTree(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t, { x: px, z } = TREE, zb = z + BOW_Z;
  b.block(m.stone, px, 0.08, z, 0.62, 0.2, 0.55, shade(LIMESTONE, 3), 'y', 0.1);
  b.block(m.wood, px, GRIP / 2 + 0.16, z, 0.24, GRIP + 0.18, 0.17, shade(WOOD_LIGHT, 5), 'y', 0.1);
  b.blob(m.bronze, v3(px, GRIP + 0.32, z), 0.11, 0.13, 0.11, new THREE.Color(BRONZE), 1, 1, 0, 12, 7);
  // Lager für den Griff und Messkerben, bis wohin gespannt wird
  b.block(m.wood, px, GRIP - 0.11, zb - 0.02, 0.17, 0.12, 0.3, shade(RED, 3), 'z', 0.1);
  for (let i = 0; i < 7; i++) b.block(m.wood, px, 0.95 + i * 0.17, z + 0.09, i % 3 === 0 ? 0.24 : 0.15, 0.03, 0.02, new THREE.Color(i % 3 === 0 ? RED : BLUE), 'x', 0);
  for (const s of [-1, 1]) b.beam(m.wood, v3(px + s * 0.75, 0.02, z - 0.3), v3(px + s * 0.08, 1.35, z - 0.04), 0.1, 0.1, shade(WOOD, s + 6), { bevel: 0.2 });
  // Rolle unten, Winde mit Bock
  for (const s of [-1, 1]) b.block(m.wood, px, PULLEY - 0.03, zb + s * 0.075, 0.13, 0.42, 0.04, shade(WOOD, s + 2), 'y', 0.15);
  b.within(frame(v3(px + 0.07, PULLEY, zb), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.1, -0.045], [0.075, 0], [0.1, 0.045], [0.001, 0.05]], 15, () => shade(RED, 1)));
  const x0 = px + 0.1, y0 = PULLEY - 0.09, end = v3(DRUM.x, DRUM.y - DRUM_R - 0.01, zb);
  t.tube(t.m.rope, [v3(x0, y0, zb), end], hi ? 0.016 : 0.022, Z, new THREE.Color(0xe8c896), { sides: hi ? 5 : 3 });
  for (const s of [-1, 1]) { for (const f of [-1, 1]) b.beam(m.wood, v3(DRUM.x + f * 0.34, 0, DRUM.z + s * 0.4), v3(DRUM.x, DRUM.y + 0.1, DRUM.z + s * 0.36), 0.09, 0.09, shade(WOOD, s + f * 2), { bevel: 0.2 }); if (hi) lashing(x, v3(DRUM.x, DRUM.y + 0.06, DRUM.z + s * 0.36), Z, 0.09, 141200 + s, 4); }
  b.block(m.wood, DRUM.x + 0.3, 0.1, DRUM.z, 0.08, 0.08, 0.85, shade(WOOD, 9), 'z', 0.2);
}

function buildYard(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  // Dampfkasten über dem Feuer: Holzkasten mit Bronzebändern, Stäbe ragen heraus
  fireplace(t, FIRE, 0.42, 141300, 120);
  crucible(t, FIRE.clone().setY(0.36), 0.24, 141310, 0xb87a56);
  for (const s of [-1, 1]) { for (const f of [-1, 1]) log(x, v3(FIRE.x + s * 0.88, -0.05, FIRE.z + f * 0.42), v3(FIRE.x + s * 0.82, BOX_Y + 0.02, FIRE.z - f * 0.05), 0.045, 0.04, POLE, 141320 + s * 3 + f, 0.006); if (hi) lashing(x, v3(FIRE.x + s * 0.82, BOX_Y - 0.06, FIRE.z), X, 0.08, 141330 + s, 4); }
  b.block(m.wood, FIRE.x, BOX_Y + 0.17, FIRE.z, 2.0, 0.32, 0.34, shade(0xb07c50, 2), 'x', 0.08);
  b.block(m.wood, FIRE.x, BOX_Y - 0.08, FIRE.z, 0.13, 0.36, 0.13, shade(0x8a5a3a, 2), 'y', 0.15);
  for (const px of [-0.8, 0, 0.8]) b.block(m.bronze, FIRE.x + px, BOX_Y + 0.17, FIRE.z, 0.07, 0.34, 0.36, new THREE.Color(BRONZE), 'x', 0.05);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) stave(t, v3(FIRE.x + s * 0.9, BOX_Y + 0.12 + (i % 2) * 0.1, FIRE.z - 0.08 + i * 0.08), v3(FIRE.x + s * (1.2 + i * 0.05), BOX_Y + 0.11 + (i % 2) * 0.1, FIRE.z - 0.08 + i * 0.08), 0.035, 141340 + i, 0);
  // Ständer mit fertigen Bögen
  b.within(frame(v3(2.85, 0, 2.95), -0.62), () => {
    for (const s of [-1, 1]) { b.block(m.wood, s * 0.82, 0.88, 0, 0.11, 1.75, 0.11, shade(RED, s, 0.05), 'y', 0.12); b.block(m.stone, s * 0.82, 0.07, 0, 0.3, 0.18, 0.38, shade(LIMESTONE, s), 'y', 0.12); }
    for (const [y, c] of [[1.62, BLUE], [0.42, OCHRE]] as const) b.block(m.wood, 0, y, 0, 1.85, 0.1, 0.1, shade(c, y, 0.04), 'x', 0.1);
    for (let i = 0; i < 5; i++) b.within(frame(v3(-0.6 + i * 0.3, 1.0, 0.1), Math.PI / 2 + 0.15, 0), () => bow(t, 1.55, 141400 + i));
  });
  // Ziehbank mit halbfertigem Stab, Späne rundum
  b.within(frame(v3(-0.1, 0, 2.95), 0.28), () => {
    b.block(m.wood, 0, 0.5, 0, 1.55, 0.11, 0.3, shade(WOOD_LIGHT, 8), 'x', 0.12);
    for (const s of [-1, 1]) for (const f of [-1, 1]) b.beam(m.wood, v3(s * 0.68, 0, f * 0.24), v3(s * 0.58, 0.46, f * 0.09), 0.075, 0.075, shade(WOOD, s + f * 2), { bevel: 0.2 });
    b.beam(m.wood, v3(0.35, 0.54, 0), v3(0.2, 0.86, 0), 0.16, 0.1, shade(RED, 4), { bevel: 0.15 });
    stave(t, v3(-0.75, 0.62, 0), v3(0.75, 0.72, 0), 0.045, 141430, 0);
    t.tube(m.bronze, [v3(-0.28, 0.69, -0.17), v3(-0.25, 0.69, 0), v3(-0.28, 0.69, 0.17)], 0.018, v3(0, 1, 0), new THREE.Color(BRONZE), { sides: 5 });
    for (const s of [-1, 1]) b.block(m.wood, -0.28, 0.69, s * 0.23, 0.045, 0.045, 0.13, shade(RED, s), 'z', 0.2);
  });
  shavings(t, v3(-0.15, 0.01, 2.95), 0.75, 90, 141440, 0.6);
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(2.75), 0.07, 0.052, POLE, 141450, 0.01);
  for (let i = 0; i < 6; i++) t.pebble(v3(Math.sin(i * 1.05) * 0.19, 0.05, Math.cos(i * 1.05) * 0.19).add(SIGN), 0.13, 0.09, 0.11, 141460 + i);
}

const S: BronzeYard = {
  key: 'bogenbauer-1', distance: 58, flags: [], flames: [],
  fill: (t, m, x) => {
    yard(t, R, rim, undefined, 0.9);
    buildHouse(t, m); buildStore(t, m, x); buildTree(t, m, x); buildYard(t, m, x);
    dressYard(t, R, rim, 45, 60, (px, z) => z > -0.5 && Math.hypot(px, z) > 3.0 && Math.hypot(px - SIGN.x, z - SIGN.z) > 0.35);
  },
  moving: [
    { name: 'banner', at: SIGN.clone().add(v3(0, 2.5, 0.12)), build: (t) => banner(t, 0.75, 1.05, { ground: 0x2f6070, motif: 'bow', ink: 0xf8dfa0, trim: SUN }, 141500), move: (o, t) => { o.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0); } },
    {
      name: 'zugseil', at: v3(TREE.x, PULLEY, TREE.z + BOW_Z),
      build: (t) => t.tube(t.m.rope, [v3(0, 0, 0), v3(0, 1, 0)], 0.016, Z, new THREE.Color(0xe8c896), { sides: t.hi ? 5 : 3 }),
      move: (o, t) => { o.scale.y = hookY(t) - PULLEY - 0.06; },
    },
    {
      name: 'haken', at: v3(TREE.x, 0, TREE.z + BOW_Z),
      build: (t, m) => t.tube(m.bronze, [v3(0, -0.12, 0), v3(0, -0.03, 0), v3(0.035, 0.0, 0), v3(0.03, 0.035, 0), v3(0, 0.045, 0), v3(-0.03, 0.03, 0)], 0.014, Z, new THREE.Color(BRONZE), { sides: t.hi ? 6 : 3 }),
      move: (o, t) => { o.position.y = hookY(t); },
    },
    {
      name: 'winde', at: DRUM,
      build: (t, m) => {
        const { b, hi } = t;
        b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.5], [0.05, -0.5], [0.05, -0.27], [DRUM_R - 0.02, -0.27], [DRUM_R - 0.02, 0.27], [0.05, 0.27], [0.05, 0.62], [0.001, 0.62]], 15, () => shade(WOOD_LIGHT, 2)));
        if (hi) t.coil(v3(0, 0, 0), Z, DRUM_R - 0.02, 8, 0.016, 3); else b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(t.m.rope, [[DRUM_R, -0.12], [DRUM_R, 0.12]], 15, () => new THREE.Color(0xe8c896)));
        for (let i = 0; i < 2; i++) b.within(frame(v3(0, 0, 0.55), 0, 0, (i * Math.PI) / 2), () => { b.block(m.wood, 0, 0, 0, 0.06, 0.95, 0.06, shade(RED, i), 'y', 0.2); for (const s of [-1, 1]) b.blob(m.bronze, v3(0, s * 0.49, 0), 0.045, 0.045, 0.045, new THREE.Color(BRONZE), 1, 1, 0, 8, 5); });
      },
      move: (o, t) => { o.rotation.z = -(hookY(t) - GRIP) / DRUM_R; },
    },
  ],
};

export const bogenbauerModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, S);
/** Bogenbauer fürs Spiel: dazu der Bogen, der sich am Spannbaum biegt, Feuer und Dampf aus dem Kasten. */
export function buildBogenbauer(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildBronzeYard(kit, daylight, anims, S), o = new THREE.Group();
  o.position.set(TREE.x, GRIP, TREE.z + BOW_Z);
  g.add(o);
  bendingBow(o, anims, HALF, 0.05, (t) => Math.max(-0.12, pull(t)));
  fireEffects(g, daylight, anims, FIRE.clone().setY(0.05), 0.36, 1041, { intensity: 4, range: 8 });
  for (const s of [-1, 1]) addSoftSmoke(g, daylight, anims, v3(FIRE.x + s * 1.02, BOX_Y + 0.25, FIRE.z), { opacity: 0.75, size: 0.8, height: 1.9 });
  return g;
}
