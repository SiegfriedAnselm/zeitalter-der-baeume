// Brennofen (Epoche 2, s_brickkiln): großer runder Ofen aus Lehmziegeln mit Lehmkuppel und Abzug. Unten brennt das Feuer im Schürkanal,
// hinter der zugesetzten Tür darüber glühen die Ziegel. Rechts hinten der Trockenschuppen mit Regalen voller Rohlinge, vorn Streichtisch,
// ausgelegte Ziegel und Stapel mit fertiger, roter Ware auf dem Schlitten und am Boden.
// Alles in Metern (Fußabdruck 4,5 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { addSoftSmoke } from './effekte';
import { ladder, stoneBlock } from './fels';
import { jung, lashing, log, OCHRE as RED, POLE, pot, ridgeRoll, SPLIT, thatch, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, torch } from './krieger';
import { sled } from './lager';
import { litter } from './landbau';
import { brick, brickField, brickStack, CLAY, CLAY_HOT, coalFill, FIRED, fireMouth, kilnHouse, kilnModel, RAW_BRICK, SOOT, type Fire } from './ofen';
import { frame, pol, range, shade, soft, TAU, v3, withEdges, type V } from './teile';
import { basket, dressYard, firewood, yard, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 4.4;
const rim = (a: number) => 4.12 + 0.13 * Math.sin(a * 5 + 3) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 821) - 0.5) * 0.36;
/** Ofen: Lage, Drehung (Schürloch), Höhe des Ziegelmantels. */
const K = { at: v3(-1.35, 0, -0.95), ry: 0.3, top: 2.15 }, STOKE = { w: 0.3, h: 0.55, out: 0.5 }, DOOR = { a: 1.05, half: 0.27, y0: 0.92, y1: 2.0 };
const SHED = { x0: 1.35, x1: 3.75, z0: -3.05, z1: -1.0 };
const SIGN = v3(-3.6, 0, 1.45), TORCHES = [v3(0.55, 0, 3.75), v3(3.85, 0, 0.1)];
const wallR = (y: number) => 1.78 - 0.11 * y - 0.05 * Math.sin((y / K.top) * Math.PI);
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function buildKiln(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, body = new THREE.Color(CLAY), hot = new THREE.Color(CLAY_HOT), soot = new THREE.Color(SOOT), pale = new THREE.Color(0xf6d8ac), daub = x.m.daub;
  const inStoke = (a: number, y: number) => Math.hypot(turn(a) / 0.235, y / (STOKE.h + 0.11)) < 1, inDoor = (a: number, y: number) => Math.abs(turn(a - DOOR.a)) < DOOR.half && y > DOOR.y0 && y < DOOR.y1, hole = (a: number, y: number) => inStoke(a, y) || inDoor(a, y);
  const warmth = (a: number, y: number) => Math.max(Math.exp(-Math.pow(turn(a) / 0.5, 2)) * (1 - smoothstep(y, 0.7, 1.7)), 0.8 * Math.exp(-Math.pow(turn(a - DOOR.a) / 0.42, 2) - Math.pow((y - 1.5) / 0.8, 2)));
  b.within(frame(K.at, K.ry), () => {
    const as = withEdges(range(-Math.PI, Math.PI, hi ? 60 : 18), [-0.22, -0.15, 0.15, 0.22, DOOR.a - DOOR.half, DOOR.a + DOOR.half]), ys = withEdges(range(0, K.top, hi ? 16 : 5), [STOKE.h + 0.12, DOOR.y0, DOOR.y1]);
    // Lehmbett zwischen den Ziegeln und rußiger Innenraum
    b.grid(daub, as, ys, (a, y) => ({ p: pol(a, wallR(y) - (hi ? 0.045 : -0.02), y), uv: [a * 1.3, y / 1.3], c: hi ? new THREE.Color(0xcfa878) : new THREE.Color(0xd9a678).lerp(hot, warmth(a, y) * 0.8).multiplyScalar(0.92 + 0.12 * hash01(Math.round(y * 9))), s: 0.8 + 0.2 * smoothstep(y, 0, 0.5) }), { closed: true, skip: hole });
    b.grid(daub, range(-Math.PI, Math.PI, hi ? 24 : 10), [0, K.top], (a, y) => ({ p: pol(a, wallR(y) - 0.42, y), uv: [a, y], c: soot, s: 0.6 }), { closed: true, flip: true });
    // Mantel aus einzelnen Lehmziegeln: unten hart gebrannt und rot, nach hinten blass
    if (hi) for (let j = 0; j < 17; j++) {
      const h = K.top / 17, y = (j + 0.5) * h, r = wallR(y) - 0.09, n = Math.round((TAU * r) / 0.35);
      for (let i = 0; i < n; i++) {
        const s = 87000 + j * 60 + i, a = ((i + (j % 2) * 0.5) / n) * TAU, w = (TAU * (r + 0.08)) / n;
        if (hole(a, y) || hole(a + 0.05, y) || hole(a - 0.05, y) || inDoor(a + 0.09, y) || inDoor(a - 0.09, y)) continue;
        const k = warmth(a, y), c = shade(RAW_BRICK[Math.floor(hash01(s) * 3)], s, 0.09).lerp(shade(FIRED[Math.floor(hash01(s + 1) * 4)], s, 0.08), Math.min(1, 0.3 + k * 0.9 + (hash01(s + 2) - 0.5) * 0.4)).lerp(soot, 0.55 * Math.exp(-Math.pow(turn(a) / 0.3, 2)) * smoothstep(y, 0.65, 0.85) * (1 - smoothstep(y, 1.1, 1.7)));
        b.within(frame(pol(a, r, y), a + (hash01(s + 3) - 0.5) * 0.05), () => b.block(m.stone, 0, 0, (hash01(s + 4) - 0.5) * 0.03, w * 0.95, h * 0.88, 0.2, c, 'x', 0.1));
      }
    }
    // Feldsteine am Fuß
    const S = hi ? 34 : 14;
    for (let i = 0; i < S; i++) { const a = ((i + hash01(i) * 0.3) / S) * TAU, s = (0.15 + hash01(i + 87) * 0.06) * (hi ? 1 : 1.3); if (Math.abs(turn(a)) > 0.36) b.within(frame(pol(a, 1.86, s * 0.45), a), () => t.pebble(v3(0, 0, 0), s * 1.2, s * 0.95, s * 0.8, 87900 + i)); }
    // Kuppel aus Lehm, läuft unregelmäßig über die oberen Ziegel; Abzug mit Wulst
    const dome: Array<[number, number]> = [[wallR(K.top) + 0.05, K.top - 0.16], [wallR(K.top) + 0.1, K.top + 0.02], [1.5, K.top + 0.24], [1.3, K.top + 0.5], [1.0, K.top + 0.74], [0.68, K.top + 0.91], [0.44, K.top + 1.02], [0.37, K.top + 1.16], [0.36, K.top + 1.3]];
    const curve = new THREE.CatmullRomCurve3(dome.map(([r, y]) => v3(r, y, 0)));
    b.grid(daub, range(0, TAU, hi ? 48 : 12), range(0, 1, hi ? 22 : 5), (a, k) => {
      const q = curve.getPoint(k), n = soft(Math.sin(a) * 2.2 + 10, q.y * 2 + Math.cos(a) * 2.2 + 10, 822), n2 = soft(Math.sin(a) * 6 + 30, q.y * 6 + Math.cos(a) * 6 + 30, 823);
      return { p: pol(a, q.x + (hi ? (n - 0.5) * 0.11 + (n2 - 0.5) * 0.04 : 0), q.y - (hi && k < 0.03 ? n2 * 0.22 : 0)), uv: [(a * 1.5) / 1.3, (k * 2.1) / 1.3], c: body.clone().lerp(pale, smoothstep(n, 0.5, 0.85) * 0.7).lerp(hot, (n2 - 0.35) * 0.5 * (1 - k)).lerp(soot, smoothstep(k, 0.62, 1) * (0.55 + 0.3 * n)), s: k < 0.05 ? 0.85 : 1 };
    }, { closed: true });
    b.within(frame(v3(0, K.top + 1.3, 0)), () => b.lathe(daub, [[0.34, -0.03], [0.41, 0.0], [0.42, 0.06], [0.35, 0.1], [0.26, 0.07], [0.24, -0.2], [0.001, -0.2]], hi ? 24 : 18, (_, k) => new THREE.Color(k > 3 ? 0x2c2420 : 0x9c7c62)));
    // kleine Zuglöcher in der Kuppel
    if (hi) for (let i = 0; i < 7; i++) b.within(frame(pol((i / 7) * TAU + 0.4, 1.28, K.top + 0.56), (i / 7) * TAU + 0.4, 0.75), () => b.lathe(daub, [[0.001, -0.02], [0.07, -0.02], [0.075, 0.03], [0.11, 0.035], [0.13, -0.03]].map(([r, y]) => [r, y]), 12, (_, k) => new THREE.Color(k < 2 ? 0x2c2420 : 0xb08a68)));
    // Stützen gegen den Druck beim Brennen, dazwischen ein Weidenseil
    for (const [i, a] of [1.75, 2.45, 3.15, 3.85, 4.55, 5.2].entries()) log(x, pol(a, 2.4, -0.05), pol(a, wallR(1.75) + 0.05, 1.8), 0.085, 0.07, POLE, 88000 + i, 0.01, 'both');
    // Schürkanal
    b.within(frame(v3(0, 0, 0)), () => fireMouth(t, x, { w: STOKE.w, h: STOKE.h, z0: 1.4, z1: 1.76 + STOKE.out, wall: 0.2, bricks: true }, 88100));
    // Tür: Laibung, Sturz, lose zugesetzt mit glühenden Fugen dahinter
    b.within(frame(pol(DOOR.a, wallR(1.45), 0), DOOR.a), () => {
      const W = 0.44, y0 = DOOR.y0, H = DOOR.y1 - y0;
      for (const s of [-1, 1]) { b.block(m.stone, s * (W + 0.03), y0 + H / 2, -0.12, 0.12, H, 0.36, new THREE.Color(0xc98a5e), 'y', 0.08); }
      stoneBlock(t, frame(v3(0, DOOR.y1 + 0.06, -0.03)), 1.2, 0.2, 0.36, new THREE.Color(0xe0ceaa), 88200, { rough: 0.03, round: 0.05 });
      stoneBlock(t, frame(v3(0, y0 - 0.06, 0.04)), 1.15, 0.16, 0.46, new THREE.Color(0xd8c49c), 88201, { rough: 0.03, round: 0.05 });
      const rows = 8, h = H / rows;
      for (let j = 0; j < (hi ? rows : 1); j++) for (let i = 0; i < (hi ? 3 : 1); i++) {
        const s = 88210 + j * 5 + i, w = (W * 2) / 2.5, px = (i - 1) * w + (j % 2 ? w * 0.25 : -w * 0.25);
        if (!hi) { b.block(m.stone, 0, y0 + H / 2, -0.12, W * 1.8, H * 0.93, 0.1, new THREE.Color(FIRED[2]), 'x', 0); continue; }
        const l = Math.max(px - w / 2, -W), r = Math.min(px + w / 2, W);
        if (r - l > 0.06) brick(t, frame(v3((l + r) / 2, y0 + (j + 0.5) * h, -0.1 + (hash01(s) - 0.5) * 0.04), (hash01(s + 1) - 0.5) * 0.07), r - l - 0.028, h * 0.8, 0.17, FIRED, s, 0.95);
      }
      // drei Stufen zur Tür
      for (const [i, [z, hh]] of ([[0.42, 0.66], [0.78, 0.42], [1.12, 0.2]] as const).entries()) stoneBlock(t, frame(v3(0.02 * i, hh / 2, z), (i - 1) * 0.05), 1.05 + i * 0.05, hh, 0.38, shade(0xdcc8a2, i + 88, 0.06), 88300 + i, { rough: 0.05, round: 0.06 });
    });
  });
}

function buildShed(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, { x0, x1, z0, z1 } = SHED, cx = (x0 + x1) / 2, zm = (z0 + z1) / 2, S = x1 - x0 + 0.7, front = 1.95, back = 1.75, top = 2.9;
  for (const px of [x0, x1]) { log(x, v3(px, -0.05, z1), v3(px, front, z1), 0.105, 0.09, POLE, 89000 + px, 0.012); log(x, v3(px, -0.05, z0), v3(px, back, z0), 0.1, 0.085, POLE, 89010 + px, 0.012); log(x, v3(px, -0.05, zm), v3(px, top - 0.12, zm), 0.1, 0.08, POLE, 89020 + px, 0.012); for (const [y, z] of [[front, z1], [back, z0]] as const) lashing(x, v3(px, y - 0.03, z), v3(1, 0, 0), 0.115, 89030 + px + z, 5); for (const z of [z0, z1]) for (let i = 0; i < 4; i++) t.pebble(v3(px + Math.sin(i * 1.57) * 0.17, 0.05, z + Math.cos(i * 1.57) * 0.17), 0.11, 0.08, 0.1, 89040 + i + z); }
  for (const [y, z] of [[front, z1], [back, z0], [top - 0.14, zm]] as const) log(x, v3(cx - S / 2 + 0.08, y, z), v3(cx + S / 2 - 0.08, y + 0.02, z), 0.08, 0.07, POLE, 89050 + z, 0.008, 'both');
  const sag = (s: number) => -0.06 * Math.sin((s / S) * Math.PI), o = { S, closed: false, courses: 5, run: 1.75, thick: 0.17, density: 0.55, cell: 0.22 };
  thatch(x, (s, k) => v3(cx - S / 2 + s, lerp(front - 0.32, top + 0.08, k) + sag(s), lerp(z1 + 0.5, zm, k)), { ...o, seed: 89100 });
  thatch(x, (s, k) => v3(cx + S / 2 - s, lerp(back - 0.24, top + 0.08, k) + sag(s), lerp(z0 - 0.38, zm, k)), { ...o, seed: 89200 });
  ridgeRoll(x, (k) => v3(lerp(cx - S / 2 - 0.08, cx + S / 2 + 0.08, k), top + 0.24 - 0.06 * Math.sin(k * Math.PI), zm), v3(0, 0, 1), 0.135, 3, 89300);
  // zwei Regale mit Rohlingen, hochkant und luftig gestellt
  for (const [q, z] of [[0, z1 - 0.28], [1, zm - 0.45]] as const) for (const [j, y] of [0.22, 0.68, 1.14].entries()) {
    for (const px of [x0 + 0.12, cx, x1 - 0.12]) log(x, v3(px, y - 0.05, z - 0.24), v3(px, y - 0.05, z + 0.24), 0.035, 0.035, POLE, 89400 + q * 9 + j + px, 0.005, 'both');
    for (const s of [-1, 1]) b.block(m.wood, cx, y, z + s * 0.11, x1 - x0 - 0.12, 0.04, 0.2, shade(SPLIT, 89410 + q * 5 + j + s, 0.12), 'x', 0.12);
    const n = hi ? 13 : 4;
    for (let i = 0; i < n; i++) { const s = 89500 + q * 60 + j * 20 + i; if (hi && hash01(s) > 0.92) continue; brick(t, frame(v3(lerp(x0 + 0.24, x1 - 0.24, i / (n - 1)), y + 0.11, z), Math.PI / 2 + 0.22 + (hash01(s + 1) - 0.5) * 0.1), 0.34, 0.17, hi ? 0.1 : 0.38, RAW_BRICK, s); }
  }
  for (const px of [x0 + 0.12, cx, x1 - 0.12]) for (const z of [z1 - 0.5, z1 - 0.06, zm - 0.67, zm - 0.23]) log(x, v3(px, 0, z), v3(px, 1.4, z), 0.036, 0.032, POLE, 89700 + px * 3 + z, 0.006, 'none');
}

function buildFront(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  // Streichtisch: Lehmballen, Holzform mit zwei Fächern, Wasserschale
  b.within(frame(v3(1.75, 0, 0.45), -0.15), () => {
    for (const s of [-1, 1]) for (const f of [-1, 1]) log(x, v3(s * 0.66, -0.02, f * 0.3), v3(s * 0.58, 0.66, f * 0.22), 0.05, 0.045, POLE, 90000 + s * 3 + f, 0.005, 'none');
    for (const s of [-1, 0, 1]) b.block(m.wood, 0, 0.7, s * 0.225, 1.6, 0.06, 0.215, shade(SPLIT, 90010 + s, 0.1), 'x', 0.12);
    b.blob(x.m.wet, v3(-0.5, 0.85, -0.05), 0.24, 0.17, 0.2, shade(0xbd9c78, 3), 90020, 0.85, hi ? 0.07 : 0, 16, 9);
    b.within(frame(v3(0.16, 0.76, 0.06), 0.1), () => { for (const z of [-0.12, 0.12]) b.block(m.wood, 0, 0.03, z, 0.8, 0.11, 0.035, shade(POLE, 90030 + z * 9, 0.08), 'x', 0.1); for (const px of [-0.36, 0, 0.36]) b.block(m.wood, px, 0.03, 0, 0.035, 0.11, 0.22, shade(POLE, 90035 + px * 9, 0.08), 'z', 0.1); b.block(x.m.wet, -0.18, 0.025, 0, 0.31, 0.09, 0.2, new THREE.Color(0xb8a084), 'x', 0.05); });
    pot(x, 'bowl', 'plain', v3(0.62, 0.73, -0.1), 0.12, 90040);
  });
  // feuchter Lehmhaufen
  b.within(frame(v3(3.05, 0, 0.75)), () => { b.blob(x.m.wet, v3(0, 0.1, 0), 0.55, 0.36, 0.45, shade(0xbd9c78, 5), 90050, 0.95, hi ? 0.05 : 0, 22, 10); log(x, v3(0.2, 0.3, 0.1), v3(0.48, 1.25, -0.12), 0.026, 0.024, POLE, 90051, 0.006, 'both'); });
  // zum Trocknen ausgelegt, auf Stroh
  brickField(t, v3(-2.15, 0, 2.95), 0.32, 4, 5, RAW_BRICK, 90100);
  litter(t, x, 90, (i) => v3(-2.15 + (hash01(i + 901) - 0.5) * 2.2, 0.02, 2.95 + (hash01(i + 902) - 0.5) * 1.6), 90150, 0.22);
  // fertige Ware: großer Stapel, kleiner Stapel, Schlitten
  brickStack(t, v3(2.7, 0, 2.2), -0.42, 4, 2, 9, FIRED, 90200, 5);
  brickStack(t, v3(1.55, 0, 3.05), -0.2, 2, 2, 5, FIRED, 90900, 3);
  b.within(frame(v3(0.45, 0, 1.75), 0.35).multiply(new THREE.Matrix4().makeScale(0.8, 0.8, 0.8)), () => sled(t, frame(v3(0, 0, 0))));
  b.within(frame(v3(0.45, 0, 1.75), 0.35), () => brickStack(t, v3(0, 0.3, -0.04), 0, 1, 2, 4, FIRED, 91300, 1));
  // Brennstoff neben dem Schürloch
  for (const [i, [px, z, r]] of ([[-1.75, 1.75, 0.27], [-2.35, 1.5, 0.24]] as const).entries()) b.within(frame(v3(px, 0, z), i), () => { basket(t, r, r * 1.25, 91500 + i, false, 0x4a474a); coalFill(t, r, r * 1.25, 91510 + i * 200); });
  firewood(t, v3(-3.62, 0, 0.1), 1.35, 7, 5, 0.6, 91600);
  pot(x, 'amphora', 'band', v3(0.72, 0, -0.35), 0.78, 91700, { handles: 2 }); pot(x, 'jar', 'plain', v3(1.05, 0, -0.62), 0.5, 91701, { handles: 2 });
  ladder(t, x, v3(0.55, 0, -2.75), v3(-0.38, 2.35, -1.95), v3(0.65, 0, 0.76), 91800, 0.19);
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(2.75), 0.07, 0.055, POLE, 91900, 0.01);
  for (let i = 0; i < 5; i++) t.pebble(pol(i * 1.26, 0.17, 0.05).add(SIGN), 0.12, 0.09, 0.11, 91901 + i);
  TORCHES.forEach((p, i) => torch(t, p, 91950 + i * 5));
}

/** Eine Fassung des Brennofens; Banner und Fackelflammen sind eigene, bewegte Gruppen. */
export const brennofenModel = (kit: BauKit, far = false): THREE.Group => kilnModel(kit, far, (t) => {
  const x = jung(t), ash = new THREE.Color(0xa89686), red = new THREE.Color(0xc98a62), mouth = pol(K.ry, 2.6, 0).add(K.at);
  yard(t, R, rim, (px, z, c) => {
    c.lerp(ash, 0.7 * (1 - smoothstep(Math.hypot(px - mouth.x, z - mouth.z), 0.3, 1.0)));
    c.lerp(red, 0.45 * (1 - smoothstep(Math.hypot(px - 2.4, z - 2.4), 0.8, 1.9)));
    return 1.15;
  });
  buildKiln(t, x); buildShed(t, x); buildFront(t, x);
  dressYard(t, R, rim, 60, 60, (px, z) => Math.hypot(px, z) < R - 0.1 && Math.hypot(px - K.at.x, z - K.at.z) > 2.2 && !(px > SHED.x0 - 0.2 && z < SHED.z1));
}, SIGN.clone().add(v3(0, 2.52, 0.1)), (q) => banner(q, 0.7, 1.0, { ground: 0xe9d3a4, motif: 'bricks', ink: 0xa8482c, trim: RED }, 91990), TORCHES);

const onKiln = (a: number, r: number, y: number): V => pol(a, r, y).applyMatrix4(frame(K.at, K.ry));
const FIRES: Fire[] = [
  { at: onKiln(0, 1.76 + STOKE.out - 0.12, 0.01), ry: K.ry, w: STOKE.w, h: STOKE.h, deep: 0.85, flame: 0.42 },
  // Glut hinter der zugesetzten Tür
  { at: onKiln(DOOR.a, wallR(1.45) - 0.2, DOOR.y0), ry: K.ry + DOOR.a, w: 0.34, h: 0.95, deep: 0.03, flame: 0 },
];

/** Brennofen fürs Spiel: beide Fassungen, Feuer im Schürkanal, Glut hinter der Tür, Rauch aus dem Abzug. */
export function buildBrennofen(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = kilnHouse(kit, daylight, anims, 'brennofen-1', brennofenModel, 40, TORCHES, FIRES);
  addSoftSmoke(g, daylight, anims, K.at.clone().setY(K.top + 1.35), { opacity: 0.55, size: 1.5, height: 3.6 });
  return g;
}
