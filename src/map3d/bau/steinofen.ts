// Steinofen (Epoche 2, s_oven): Backofen aus Feldsteinen und Lehm auf einem gemauerten Sockel, Ofenmund aus Ziegeln in Arbeitshöhe, darunter
// das Fach fürs Brennholz. Daneben unter dem Strohdach der Backtisch mit Teig, Mehl und Reibstein; vorn die Bank mit fertigen Fladenbroten,
// ein Brotschieber, Körbe voller Getreide und Wasserkrüge. Alles in Metern (Fußabdruck 3 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { addSoftSmoke } from './effekte';
import { stoneBlock } from './fels';
import { jung, lashing, log, OCHRE as RED, POLE, pot, SPLIT, thatch, tube, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, torch } from './krieger';
import { sheaf } from './lager';
import { CLAY, CLAY_HOT, fireMouth, flatbread, kilnHouse, kilnModel, SOOT, type Fire } from './ofen';
import { frame, pol, range, shade, soft, TAU, v3 } from './teile';
import { bark, basket, basketFill, dressYard, flatStone, peeled, seat, STONE, yard, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 2.95;
const rim = (a: number) => 2.74 + 0.09 * Math.sin(a * 5 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 831) - 0.5) * 0.26;
/** Ofen: Lage, Sockel (Radius, Höhe), Kuppel (Radius, Höhe). */
const O = { at: v3(-0.95, 0, -0.75), ry: 0.16, R: 1.22, base: 0.74, r: 1.08, h: 1.05 }, MOUTH = { w: 0.27, h: 0.4, z1: 1.14 };
const SHED = { x0: 0.6, x1: 2.45, z0: -1.95, z1: -0.35 };
const SIGN = v3(-2.1, 0, 1.35), TORCHES = [v3(2.35, 0, 0.75)];
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function buildOven(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, daub = x.m.daub, clay = new THREE.Color(CLAY), hot = new THREE.Color(CLAY_HOT), soot = new THREE.Color(SOOT), tones = [0xd6bf9c, 0xc8b494, 0xe4cca0, 0xbfae94, 0xd8b88c];
  b.within(frame(O.at, O.ry), () => {
    // Sockel: Feldsteine in Lagen, vorn das Holzfach
    const niche = (a: number, y: number) => Math.abs(turn(a)) < 0.34 && y < 0.5;
    b.grid(daub, range(-Math.PI, Math.PI, hi ? 40 : 16), range(0, O.base, hi ? 6 : 2), (a, y) => ({ p: pol(a, O.R - 0.05, y), uv: [a, y], c: new THREE.Color(hi ? 0xb89a72 : 0xcdb48e) }), { closed: true, skip: hi ? niche : undefined });
    for (let j = 0; j < (hi ? 4 : 2); j++) { const h = O.base / (hi ? 4 : 2), n = hi ? 24 : 11; for (let i = 0; i < n; i++) { const s = 92000 + j * 40 + i, a = ((i + (j % 2) * 0.5 + (hash01(s) - 0.5) * 0.3) / n) * TAU, y = (j + 0.5) * h; if (Math.abs(turn(a)) > 0.42 || y > 0.56) b.within(frame(pol(a, O.R - 0.04, y), a, 0, (hash01(s + 1) - 0.5) * 0.14), () => b.blob(m.stone, v3(0, 0, 0), ((TAU * O.R) / n) * 0.55, h * 0.58, 0.15, shade(tones[Math.floor(hash01(s + 2) * 5)], s, 0.09), s, 0.7, hi ? 0.05 : 0, 11, 7)); } }
    if (!hi) b.block(m.wood, 0, 0.26, O.R - 0.0, 0.76, 0.48, 0.12, new THREE.Color(0x5a4232), 'x', 0);
    else {
      b.grid(daub, range(-0.42, 0.42, 4), [0, 0.52], (px, y) => ({ p: v3(px, y, 0.45), uv: [px, y], c: soot, s: 0.55 }));
      for (const s of [-1, 1]) b.grid(daub, s > 0 ? [1.2, 0.45] : [0.45, 1.2], [0, 0.52], (z, y) => ({ p: v3(s * 0.42, y, z), uv: [z, y], c: new THREE.Color(0x8a7052), s: z > 1 ? 0.95 : 0.6 }));
      for (let i = 0; i < 12; i++) { const s = 92200 + i, row = Math.floor(i / 5), px = -0.3 + (i % 5) * 0.15 + (row % 2) * 0.07; t.log(v3(px, 0.075 + row * 0.13, 0.5), v3(px + (hash01(s) - 0.5) * 0.03, 0.075 + row * 0.13, 1.18 + hash01(s + 1) * 0.16), 0.066, 0.06, { mat: i % 3 ? m.bark : m.wood, tint: i % 3 ? bark(s) : peeled(s), seed: s, seg: 8, rings: 2 }); }
    }
    stoneBlock(t, frame(v3(0, 0.6, O.R - 0.1)), 1.15, 0.15, 0.34, new THREE.Color(0xe0ceaa), 92230, { rough: 0.025, round: 0.05 });
    // Herdplatte, steht vor dem Mund über
    b.within(frame(v3(0, O.base, 0)), () => { flatStone(t, O.R + 0.05, 0.1, O.R + 0.05, new THREE.Color(0xdac6a0), 92240); });
    stoneBlock(t, frame(v3(0, O.base + 0.04, O.R + 0.04)), 1.05, 0.12, 0.42, new THREE.Color(0xeadbb8), 92241, { rough: 0.02, round: 0.045 });
    // Kuppel: Lehm mit eingesetzten Feldsteinen
    const Y0 = O.base + 0.08, dome = (a: number, k: number, lift = 0) => { const f = (k * Math.PI) / 2; return pol(a, O.r * Math.pow(Math.max(0, Math.cos(f)), 0.72) + lift * Math.cos(f), Y0 + O.h * Math.sin(f) + lift * Math.sin(f)); };
    const mouth = (a: number, k: number) => Math.abs(turn(a)) < 0.27 && dome(a, k).y < Y0 + MOUTH.h * 0.95;
    b.grid(daub, range(-Math.PI, Math.PI, hi ? 60 : 16), range(0, 1, hi ? 20 : 5), (a, k) => {
      const p = dome(a, k), n = soft(p.x * 2.4 + 20, p.z * 2.4 + p.y * 2 + 20, 832), up = Math.exp(-Math.pow(turn(a) / 0.36, 2)) * smoothstep(k, 0.3, 0.42) * (1 - smoothstep(k, 0.6, 0.85));
      return { p: dome(a, k, hi ? (n - 0.5) * 0.07 : 0.03), uv: [(a * O.r) / 1.3, k * 1.2], c: clay.clone().lerp(new THREE.Color(0xf6dcb4), smoothstep(n, 0.5, 0.8) * 0.6).lerp(hot, 0.35 * (1 - k) * n).lerp(soot, up * 0.8), s: 0.86 + 0.14 * smoothstep(k, 0, 0.2) };
    }, { closed: true, skip: mouth });
    b.grid(daub, range(-Math.PI, Math.PI, hi ? 20 : 8), range(0, 1, 4), (a, k) => { const p = dome(a, k, -0.16); return { p, uv: [a, k], c: hot.clone().lerp(soot, 0.55 + k * 0.4), s: 0.6 }; }, { closed: true, flip: true });
    for (const [j, k] of [0.1, 0.27, 0.44, 0.61, 0.77].entries()) {
      const q = dome(0, k), n = Math.round((TAU * q.z) / (hi ? 0.31 : 0.52)), f = (k * Math.PI) / 2;
      for (let i = 0; i < n; i++) { const s = 92300 + j * 40 + i, a = ((i + (j % 2) * 0.5 + (hash01(s) - 0.5) * 0.25) / n) * TAU, size = 0.115 + hash01(s + 1) * 0.03; if (Math.abs(turn(a)) > (k < 0.5 ? 0.42 : 0)) b.within(frame(dome(a, k, 0.0), a, -f, (hash01(s + 2) - 0.5) * 0.3), () => b.blob(m.stone, v3(0, 0, 0), size * (hi ? 1.12 : 1.7), size * (hi ? 0.85 : 1), 0.1, shade(tones[Math.floor(hash01(s + 3) * 5)], s, 0.09).lerp(soot, 0.55 * Math.exp(-Math.pow(turn(a) / 0.3, 2)) * (k > 0.4 ? 1 : 0)), s, 0.8, hi ? 0.05 : 0, 11, 7)); }
    }
    // Abzug hinten auf der Kuppel
    b.within(frame(v3(0, Y0 + O.h - 0.08, -0.12)), () => {
      b.lathe(daub, [[0.3, 0], [0.22, 0.12], [0.19, 0.36], [0.23, 0.42], [0.2, 0.46], [0.13, 0.42], [0.12, 0.2], [0.001, 0.2]], hi ? 22 : 18, (_, k) => new THREE.Color(k > 4 ? 0x2c2420 : k > 2 ? 0x9c7c62 : CLAY));
      if (hi) for (let i = 0; i < 9; i++) b.within(frame(pol((i / 9) * TAU, 0.27, 0.06), (i / 9) * TAU), () => t.pebble(v3(0, 0, 0), 0.1, 0.075, 0.08, 92600 + i));
    });
    b.within(frame(v3(0, Y0 + 0.01, 0)), () => fireMouth(t, x, { w: MOUTH.w, h: MOUTH.h, z0: 0.8, z1: MOUTH.z1, wall: 0.15, bricks: true }, 92700));
    // zwei Fladen kühlen am Rand der Platte, einer lehnt am Bogen
    flatbread(t, frame(v3(0.37, O.base + 0.1, O.R + 0.08), 1), 0.14, 92750); flatbread(t, frame(v3(-0.4, O.base + 0.1, O.R + 0.06), 2), 0.13, 92751);
    // Verschlussplatte aus Holz lehnt am Sockel
    b.within(frame(v3(0.82, 0.31, 1.14), 0.62, -0.18), () => { for (let i = 0; i < 3; i++) b.block(m.wood, (i - 1) * 0.17, 0, 0, 0.165, 0.58, 0.05, shade(SPLIT, 92760 + i, 0.12), 'y', 0.12); b.block(m.wood, 0, 0.05, 0.045, 0.44, 0.07, 0.04, shade(POLE, 92764, 0.1), 'x', 0.12); });
  });
}

function buildShed(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, { x0, x1, z0, z1 } = SHED, S = x1 - x0 + 0.6, cx = (x0 + x1) / 2, front = 2.2, back = 1.62;
  for (const px of [x0, x1]) for (const [z, h] of [[z1, front], [z0, back]] as const) { log(x, v3(px, -0.05, z), v3(px, h, z), 0.09, 0.075, POLE, 93000 + px * 3 + z, 0.012); lashing(x, v3(px, h - 0.02, z), v3(1, 0, 0), 0.1, 93010 + px + z, 5); if (hi) for (let i = 0; i < 4; i++) t.pebble(v3(px + Math.sin(i * 1.57) * 0.14, 0.04, z + Math.cos(i * 1.57) * 0.14), 0.09, 0.07, 0.08, 93020 + i + z); }
  for (const [y, z] of [[front, z1], [back, z0]] as const) log(x, v3(cx - S / 2 + 0.06, y + 0.03, z), v3(cx + S / 2 - 0.06, y + 0.05, z), 0.065, 0.06, POLE, 93030 + z, 0.008, 'both');
  const roof = (s: number, k: number) => v3(cx + S / 2 - s, lerp(back - 0.1, front + 0.22, k) - 0.04 * Math.sin((s / S) * Math.PI), lerp(z0 - 0.35, z1 + 0.36, k));
  for (let i = 0; i < (hi ? 6 : 0); i++) log(x, roof(lerp(0.12, S - 0.12, i / 5), 0.02).add(v3(0, -0.04, 0)), roof(lerp(0.12, S - 0.12, i / 5), 1.02).add(v3(0, -0.04, 0)), 0.032, 0.028, POLE, 93040 + i, 0.008, 'both');
  thatch(x, roof, { S, closed: false, courses: 5, run: 2.4, thick: 0.14, seed: 93100, density: 0.8 });
  tube(x, x.m.straw, range(0, S, hi ? 12 : 2).map((s) => roof(s, 0.995).add(v3(0, 0.09, 0.02))), (k) => 0.115 * (1 + (hash01(k + 5) - 0.5) * 0.14), hi ? 12 : 5, new THREE.Color(0xfcd890), { tile: 0.7, dark: 0.3 });
  for (let i = 0; i < 5; i++) lashing(x, roof(lerp(0.2, S - 0.2, i / 4), 0.995).add(v3(0, 0.09, 0.02)), v3(1, 0, 0), 0.125, 93200 + i, 3);
  // Backtisch: Teigballen, ausgezogene Fladen, Mehl, Schüssel
  b.within(frame(v3(cx + 0.02, 0, -1.0), 0.03), () => {
    for (const s of [-1, 1]) for (const f of [-1, 1]) log(x, v3(s * 0.62, 0, f * 0.24), v3(s * 0.56, 0.7, f * 0.18), 0.048, 0.042, POLE, 93300 + s * 3 + f, 0.005, 'none');
    for (const s of [-1, 0, 1]) b.block(m.wood, 0, 0.74, s * 0.195, 1.5, 0.055, 0.188, shade(SPLIT, 93310 + s, 0.1), 'x', 0.12);
    const Y = 0.77, dough = new THREE.Color(0xfbe2b4);
    b.within(frame(v3(-0.15, Y, 0.02)), () => b.lathe(m.plant, [[0.001, 0.012], [0.2, 0.007], [0.26, 0.0]], 20, () => new THREE.Color(0xffe0ae)));
    for (const [i, [px, z, r]] of ([[-0.62, -0.12, 0.085], [-0.6, 0.1, 0.08], [-0.44, -0.02, 0.085], [-0.52, -0.02, 0.08]] as const).entries()) b.blob(m.plant, v3(px, Y + (i === 3 ? 0.14 : 0.055), z), r, r * 0.72, r, dough, i, 0.95, 0.02, 14, 8);
    flatbread(t, frame(v3(-0.12, Y + 0.01, 0.06), 0.4), 0.17, 93320, true); flatbread(t, frame(v3(0.2, Y + 0.01, -0.06), 1.4), 0.16, 93321, true);
    pot(x, 'bowl', 'cream', v3(0.5, Y, 0.02), 0.17, 93330); b.within(frame(v3(0.5, Y + 0.12, 0.02)), () => b.lathe(m.plant, [[0.19, 0], [0.1, 0.05], [0.001, 0.07]], 16, () => new THREE.Color(0xffe0ae)));
  });
  // Bord mit Gefäßen an der Rückwand, Ähren zum Trocknen unter dem Dach
  b.block(m.wood, cx, 1.12, z0 + 0.08, x1 - x0, 0.045, 0.28, shade(SPLIT, 93400, 0.1), 'x', 0.12);
  ([['jar', 'wave', -0.65, 0.3], ['jug', 'red', -0.28, 0.28], ['kumpf', 'band', 0.1, 0.22], ['beaker', 'cream', 0.4, 0.22], ['jar', 'red', 0.7, 0.29]] as const).forEach(([sh, w, px, h], i) => pot(x, sh, w, v3(cx + px, 1.145, z0 + 0.09), h, 93410 + i, { handles: i % 2 ? 1 : 2 }));
  for (const [i, px] of [-0.6, -0.15, 0.55].entries()) b.within(frame(v3(cx + px, front - 0.02, z1 + 0.06), i, Math.PI), () => sheaf(t, 0.5, 0.06, 93450 + i * 20, { gold: true, ties: [0.18], blades: hi ? 90 : 0 }));
  // Reibstein: Mulde mit Körnern, Läufer
  b.within(frame(v3(x0 + 0.42, 0, 0.02), 0.5), () => { flatStone(t, 0.22, 0.17, 0.35, new THREE.Color(0xcbb99c), 93500); b.blob(m.stone, v3(0, 0.215, -0.04), 0.18, 0.055, 0.07, new THREE.Color(0xe4d4b4), 93501, 0.9, 0.02, 12, 6); if (hi) for (let i = 0; i < 40; i++) b.blob(m.stone, v3((hash01(i) - 0.5) * 0.22, 0.178, 0.06 + hash01(i + 3) * 0.2), 0.011, 0.007, 0.008, shade(0xf0c060, i), i, 1, 0, 5, 3); });
}

function buildFront(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  // Auslage: Bank mit Fladen, einzeln und gestapelt
  b.within(frame(v3(1.2, 0, 1.55), -0.28), () => {
    for (const s of [-1, 1]) for (const f of [-1, 1]) log(x, v3(s * 0.62, 0, f * 0.2), v3(s * 0.55, 0.5, f * 0.14), 0.045, 0.04, POLE, 94000 + s * 3 + f, 0.005, 'none');
    for (const s of [-1, 1]) b.block(m.wood, 0, 0.535, s * 0.135, 1.62, 0.06, 0.255, shade(SPLIT, 94010 + s, 0.1), 'x', 0.12);
    for (let i = 0; i < 7; i++) flatbread(t, frame(v3(-0.56 + (hash01(i) - 0.5) * 0.03, 0.566 + i * 0.043, (hash01(i + 4) - 0.5) * 0.03), i * 1.7, (hash01(i + 6) - 0.5) * 0.1), 0.18, 94020 + i);
    for (let i = 0; i < 4; i++) flatbread(t, frame(v3(-0.17 + (hash01(i + 9) - 0.5) * 0.03, 0.566 + i * 0.043, -0.03), i * 1.3), 0.17, 94040 + i);
    for (const [i, [px, z]] of ([[0.2, -0.1], [0.24, 0.16], [0.56, 0.12]] as const).entries()) flatbread(t, frame(v3(px, 0.566, z), i), 0.15 + (i % 2) * 0.02, 94050 + i);
    pot(x, 'jug', 'cream', v3(0.6, 0.565, -0.14), 0.3, 94060, { handles: 1 });
  });
  // Brotschieber lehnt am Dachpfosten, ein Fladen liegt noch darauf
  b.within(frame(v3(0.36, 0.0, 0.42), 0.1, -0.2), () => { t.log(v3(0, 0, 0), v3(0, 1.35, 0), 0.024, 0.022, { mat: m.wood, tint: peeled(94100), seed: 94100, seg: 8, rings: 5 }); b.block(m.wood, 0, 1.55, 0, 0.29, 0.36, 0.028, shade(SPLIT, 94101), 'y', 0.12); });
  // Getreide, Wasser, Korb mit Broten
  for (const [i, [px, z, r]] of ([[2.05, 0.2, 0.27], [-0.35, 1.95, 0.25]] as const).entries()) b.within(frame(v3(px, 0, z), i), () => { basket(t, r, r * 1.15, 94200 + i, false, 0xf0c060); basketFill(t, r, r * 1.15, 94210 + i, [0xf0c060, 0xe0a848, 0xf8d684], 0.0135, 230); if (hi) b.lathe(m.stone, [[r * 0.95, r * 1.05], [0.001, r * 1.1]], 18, () => new THREE.Color(0xd8a044)); });
  b.within(frame(v3(0.2, 0, 2.3), 1), () => { basket(t, 0.27, 0.22, 94230, false, 0xc98440); for (let i = 0; i < (hi ? 6 : 0); i++) flatbread(t, frame(pol(i * 1.05, 0.12, 0.2 + (i % 2) * 0.03), i, 0.5 * Math.cos(i), 0.5 * Math.sin(i)), 0.13, 94240 + i); });
  pot(x, 'amphora', 'wave', v3(-2.3, 0, 0.45), 0.72, 94300, { handles: 2 }); pot(x, 'jar', 'plain', v3(-2.5, 0, 0.0), 0.44, 94301, { handles: 2 }); pot(x, 'kumpf', 'brown', v3(-1.95, 0, 0.72), 0.24, 94302);
  seat(t, v3(-1.15, 0, 1.75), 0.35, 0.8, 0.15, 94310);
  for (const [i, [px, z]] of ([[-0.62, 0.95], [-0.45, 1.4], [0.1, 1.2]] as const).entries()) b.within(frame(v3(px, 0, z), i * 2), () => flatStone(t, 0.27, 0.05, 0.22, shade(STONE[i], i, 0.08), 94320 + i));
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(2.4), 0.06, 0.045, POLE, 94400, 0.01);
  for (let i = 0; i < 5; i++) t.pebble(pol(i * 1.26, 0.15, 0.05).add(SIGN), 0.11, 0.08, 0.1, 94401 + i);
  TORCHES.forEach((p, i) => torch(t, p, 94450 + i * 5));
}

/** Eine Fassung des Steinofens; Banner und Fackelflamme sind eigene, bewegte Gruppen. */
export const steinofenModel = (kit: BauKit, far = false): THREE.Group => kilnModel(kit, far, (t) => {
  const x = jung(t), ash = new THREE.Color(0xb0a090);
  yard(t, R, rim, (px, z, c) => { c.lerp(ash, 0.5 * (1 - smoothstep(Math.hypot(px + 0.75, z - 0.75), 0.2, 0.9))); return 1.3; }, 1.2);
  buildOven(t, x); buildShed(t, x); buildFront(t, x);
  dressYard(t, R, rim, 40, 50, (px, z) => Math.hypot(px, z) < R - 0.1 && Math.hypot(px - O.at.x, z - O.at.z) > 1.4 && !(px > SHED.x0 - 0.1 && z < SHED.z1));
}, SIGN.clone().add(v3(0, 2.22, 0.09)), (q) => banner(q, 0.6, 0.85, { ground: 0xe9d3a4, motif: 'bread', ink: 0x9a5a2c, trim: RED }, 94500), TORCHES);

const FIRES: Fire[] = [{ at: v3(0, O.base + 0.1, 0.95).applyMatrix4(frame(O.at, O.ry)), ry: O.ry, w: MOUTH.w * 0.95, h: MOUTH.h, deep: 0.75, flame: 0.3 }];

/** Steinofen fürs Spiel: beide Fassungen, Feuer im Ofenmund, Rauch aus dem Abzug. */
export function buildSteinofen(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = kilnHouse(kit, daylight, anims, 'steinofen-1', steinofenModel, 34, TORCHES, FIRES);
  addSoftSmoke(g, daylight, anims, v3(0, O.base + O.h + 0.5, -0.12).applyMatrix4(frame(O.at, O.ry)), { opacity: 0.48, size: 0.95, height: 2.7 });
  return g;
}
