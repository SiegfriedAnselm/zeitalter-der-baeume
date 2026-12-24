// Fischer (Epoche 2, r_fish): Pfahlhaus am echten Fluss der Karte. Es steht halb über dem Wasser, ein Steg führt hinaus, daran liegt der Einbaum
// mit Netz und Fang. Im Fluss leitet ein Flechtzaun die Fische in eine Reuse. An Land trocknen Netze und Fische an Gestellen, am Feuer
// garen Fische am Stock. Die Lage des Flusses kommt aus `ufer.ts`; das Modell hat kein eigenes Wasser. Ab und zu springt ein Fisch.
// Alles in Metern, an Land 4,5 m Radius, Steg und Boot ragen gut 3 m weiter hinaus. Vorderseite +Z zur Stadt.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { fishTrap, net } from './fasern';
import { board } from './holz';
import { daubDots, daubLine, daubStripe, daubWall, flatWall, lashing, log, OCHRE as RED, POLE, pot, ridgeRoll, thatch, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { ropeCoil, wattle } from './lager';
import { reeds } from './natur';
import { frame, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { basket, BONE, dressYard, fireEffects, fireplace, fish, peeled, ROPE, seat, type UrzeitBuilder } from './urzeit';
import { bankOf, dugout, riverBank, rootDepth, shoreOf, WATER_Y } from './ufer';
import { buildWorkYard, yardModel, type Moving, type WorkYard } from './werkhof';

const { lerp, smoothstep } = THREE.MathUtils;

/** Der Platz liegt 1,7 m dichter am Wasser als der Schilfsammler. */
const SHIFT = 1.7, S = shoreOf('r_fish'), R = 4.45, HEAD = Math.atan2(S.toRiver.x, S.toRiver.z), { bank } = bankOf(S, SHIFT);
const rim = (a: number) => 4.2 + 0.1 * Math.sin(a * 4 + 2) + (soft(Math.cos(a) * 3.4 + 10, Math.sin(a) * 3.4 + 10, 921) - 0.5) * 0.36;
const X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);
/** System des Ufers: Ursprung an der Wasserkante, +Z hinaus auf den Fluss, +X von der Stadt aus gesehen nach links. */
const RIVER = frame(S.at(S.edge, 0), HEAD), inRiver = (x: number, y: number, z: number) => v3(x, y, z).applyMatrix4(RIVER);
const ground = (x: number, z: number) => { const p = inRiver(x, 0, z); return bank(p.x, p.z); };
/** Wie weit etwas an der Stelle `p` unter die Böschung reichen muss, damit es neben dem Platz nicht in der Luft endet. */
const depth = (p: V) => rootDepth(S, R, p, 0.74, SHIFT);
const onBank = (p: V, up = 0) => p.setY(bank(p.x, p.z) + up);

/** Plattform und Haus im System des Ufers; `y` = Oberkante der Dielen. */
const D = { y: 0.62, x0: -3.15, x1: 0.05, z0: -1.25, z1: 2.35 }, H = { x0: -2.8, x1: -0.55, z0: -0.85, z1: 1.45, wall: 1.62, top: 2.85 }, CX = (H.x0 + H.x1) / 2;
const JETTY = { x: 0.95, w: 0.55, z0: -1.75, z1: 3.75 }, BOAT = inRiver(2.25, WATER_Y, 2.35);
const NET = { a: v3(-3.75, 0, 0.75), b: v3(-2.0, 0, 3.35), h: 1.95 }, FIRE = v3(0.35, 0, 1.95), FIRE_R = 0.36;
export const TROUT: [number, number, number] = [0x7f8f7c, 0xf4e3c4, 0xe08a5c], PERCH: [number, number, number] = [0x8a8a58, 0xf2dfae, 0xd9763c], SILVER: [number, number, number] = [0x8fa3a6, 0xf6f0e0, 0xbfc7c0], KINDS = [TROUT, SILVER, PERCH];

function buildGround(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  riverBank(t, S, R, rim, SHIFT);
  for (let i = 0; i < (hi ? 110 : 22); i++) {
    const s = 121000 + i * 4, q = lerp(-3.9, 3.9, hash01(s)), d = S.edge - 0.25 + Math.pow(hash01(s + 1), 1.6) * 1.7, p = S.at(d, q), r = (hi ? 0.05 : 0.12) + Math.pow(hash01(s + 2), 3) * 0.19;
    if (Math.hypot(p.x, p.z) < 5.0 && !depth(p) && Math.abs(q + JETTY.x) > 0.7) t.pebble(onBank(p, r * 0.25), r * 1.3, r * 0.75, r, s);
  }
  for (let i = 0; i < 46; i += hi ? 1 : 5) { const s = 121600 + i * 3, a = hash01(s) * TAU, r = 3.4 + hash01(s + 1) * 0.9, x = Math.sin(a) * r, z = Math.cos(a) * r, d = S.dist(x, z); if (d > 6.2 && d < 9.5) b.within(frame(v3(0, bank(x, z) - 0.05, 0)), () => tuft(b, m.parts, x, z, 0.2 + hash01(s + 2) * 0.18, s)); }
  // Schilfbüschel links und rechts am Ufer
  reeds(t, 170, (i) => { const s = 121800 + i * 3, side = i % 2 ? 1 : -1, p = inRiver(side > 0 ? lerp(3.1, 3.9, hash01(s)) : lerp(-3.95, -3.35, hash01(s)), 0, lerp(-0.2, 1.7, hash01(s + 1))); return Math.abs(p.x) < 4.15 ? onBank(p, -0.04) : null; }, 1.5, 121700, depth);
}

/** Pfähle, Dielen und Aufgang; danach der Steg. */
function buildDeck(t: UrzeitBuilder, x: Ctx) {
  const { hi } = t, post = (px: number, z: number, top: number, s: number, r = 0.1) => { log(x, v3(px, Math.min(ground(px, z), WATER_Y - 0.3) - 0.45 - depth(inRiver(px, 0, z)), z), v3(px, top, z), r, r * 0.88, POLE, 122000 + s, 0.012); };
  let n = 0;
  for (const px of [D.x0 + 0.12, CX, D.x1 - 0.12]) for (const z of [D.z0 + 0.12, 0.35, D.z1 - 0.12]) { post(px, z, D.y - 0.05, n++, 0.115); lashing(x, v3(px, D.y - 0.16, z), Z, 0.125, 122050 + n, 5); }
  for (const z of [D.z0 + 0.12, 0.35, D.z1 - 0.12]) log(x, v3(D.x0 - 0.12, D.y - 0.14, z), v3(D.x1 + 0.12, D.y - 0.14, z), 0.075, 0.07, POLE, 122070 + z, 0.008, 'both');
  // Kreuzstreben unter dem Haus
  for (const px of [D.x0 + 0.12, D.x1 - 0.12]) log(x, v3(px, ground(px, D.z1) - 0.1, D.z1 - 0.15), v3(px, D.y - 0.2, 0.4), 0.05, 0.045, POLE, 122080 + px, 0.008, 'none');
  const rows = hi ? 17 : 6, w = (D.z1 - D.z0) / rows;
  for (let i = 0; i < rows; i++) board(t, frame(v3((D.x0 + D.x1) / 2 + (hash01(i) - 0.5) * 0.1, D.y - 0.03, D.z0 + (i + 0.5) * w)), D.x1 - D.x0 + 0.1 + hash01(i + 3) * 0.12, w * 0.93, 0.06, 122100 + i);
  // Knüppeltreppe von der Stadtseite zur Tür
  const base = ground(CX, D.z0 - 0.75);
  for (const s of [-1, 1]) log(x, v3(CX + s * 0.42, base - 0.05, D.z0 - 0.85), v3(CX + s * 0.42, D.y - 0.02, D.z0 + 0.02), 0.06, 0.055, POLE, 122150 + s, 0.006, 'both');
  for (let i = 0; i < 4; i++) { const k = (i + 0.7) / 4; log(x, v3(CX - 0.56, lerp(base, D.y, k) + 0.04, D.z0 - 0.85 * (1 - k)), v3(CX + 0.56, lerp(base, D.y, k) + 0.04, D.z0 - 0.85 * (1 - k)), 0.055, 0.05, 0xdab583, 122160 + i, 0.004, 'both'); }
  // Steg: steigt an Land auf, liegt draußen auf Höhe der Plattform
  const { x: jx, w: jw } = JETTY, y = (z: number) => lerp(ground(jx, JETTY.z0) + 0.05, D.y - 0.12, smoothstep(z, JETTY.z0, -0.4));
  for (const [i, z] of [-0.3, 1.1, 2.45, JETTY.z1 - 0.12].entries()) { for (const s of [-1, 1]) { const tall = (s > 0 && i > 0) || i === 3; post(jx + s * (jw + 0.03), z, tall ? D.y + 0.6 + hash01(i + s) * 0.14 : D.y - 0.06, 200 + i * 2 + s, 0.085); if (tall) t.coil(v3(jx + s * (jw + 0.03), D.y + 0.36, z), Y, 0.085, 4, 0.017, i); } log(x, v3(jx - jw - 0.18, D.y - 0.23, z + 0.08), v3(jx + jw + 0.18, D.y - 0.23, z + 0.08), 0.055, 0.05, POLE, 122220 + i, 0.006, 'both'); }
  const m = hi ? 25 : 9, L = JETTY.z1 - JETTY.z0;
  for (let i = 0; i < m; i++) { const z = JETTY.z0 + (i + 0.5) * (L / m), slope = Math.atan2(y(z + 0.05) - y(z - 0.05), 0.1); board(t, frame(v3(jx + (hash01(i + 40) - 0.5) * 0.06, y(z) - 0.03, z), (hash01(i + 9) - 0.5) * 0.03, -slope), jw * 2 + 0.12 + hash01(i + 5) * 0.1, (L / m) * 0.92, 0.055, 122250 + i); }
  board(t, frame(v3((D.x1 + jx - jw) / 2, D.y - 0.1, 0.9), 0), jx - jw - D.x1 + 0.4, 0.62, 0.05, 122290);
  // Seil als Geländer zwischen den hohen Pfählen
  for (const [a, b] of [[1.1, 2.45], [2.45, JETTY.z1 - 0.12]]) t.tube(t.m.rope, range(0, 1, hi ? 9 : 2).map((k) => v3(jx + jw + 0.03, D.y + 0.42 - 0.13 * Math.sin(k * Math.PI), lerp(a, b, k))), hi ? 0.021 : 0.03, X, shade(ROPE, a), { sides: hi ? 5 : 3 });
}

/** Pfahlhaus: Lehmwände mit Wellen und Fischen, steiles Schilfdach, First zeigt zum Fluss, vorn gekreuzte Giebelbretter. */
function buildHouse(t: UrzeitBuilder, x: Ctx) {
  const { b, m } = t, W = H.x1 - H.x0, L = H.z1 - H.z0, y0 = D.y, tint = 0xf7dcae, blue = 0x4f8a8c, under = (px: number) => lerp(H.top, H.wall, Math.abs(px - CX) / (W / 2));
  const door = { s: W * 0.5, y: 0.03, w: 0.78, h: 1.48, door: true }, o = { tint, dado: [0.3, blue] as [number, number], cell: 0.26, footless: true };
  const front = flatWall(v3(H.x1, y0, H.z0), v3(H.x0, y0, H.z0)), back = flatWall(v3(H.x0, y0, H.z1), v3(H.x1, y0, H.z1)), sideA = flatWall(v3(H.x1, y0, H.z1), v3(H.x1, y0, H.z0)), sideB = flatWall(v3(H.x0, y0, H.z0), v3(H.x0, y0, H.z1));
  daubWall(x, front, { ...o, s0: 0, s1: W, top: (s) => under(H.x1 - s) - 0.05, seed: 123000, holes: [door] }); daubWall(x, back, { ...o, s0: 0, s1: W, top: (s) => under(H.x0 + s) - 0.05, seed: 123010, holes: [{ ...door, s: W * 0.5 }] });
  for (const [i, f] of [front, back].entries()) log(x, f(door.s - 0.62, door.h + 0.1, 0.1), f(door.s + 0.62, door.h + 0.12, 0.1), 0.075, 0.07, POLE, 123020 + i, 0.008, 'both');
  for (const f of [front, back]) for (const s of [-1, 1]) log(x, f(door.s + s * 0.44, 0, 0.05), f(door.s + s * 0.44, door.h + 0.18, 0.05), 0.07, 0.062, POLE, 123030 + s, 0.008);
  daubWall(x, sideA, { ...o, s0: 0, s1: L, top: H.wall, seed: 123040, holes: [{ s: L * 0.5, y: 0.75, w: 0.46, h: 0.42 }] }); daubWall(x, sideB, { ...o, s0: 0, s1: L, top: H.wall, seed: 123050, holes: [{ s: L * 0.5, y: 0.75, w: 0.46, h: 0.42 }] });
  // Wellenbänder rundum, Fische im Giebel
  for (const [f, w, gap] of [[front, W, door], [back, W, door], [sideA, L, null], [sideB, L, null]] as const) { const off = (s: number) => !!gap && Math.abs(s - gap.s) < 0.62; daubStripe(x, f, 0.1, w - 0.1, 0.46, 0.05, blue, off, 0.05, 0.22); daubStripe(x, f, 0.1, w - 0.1, 0.6, 0.04, RED, off, 0.05, 0.22); if (!gap) { daubStripe(x, f, 0.1, w - 0.1, 1.42, 0.045, blue, undefined, 0.05, 0.22); daubDots(x, f, 0.14, w - 0.14, 1.3, 0.024, 0.14, RED); } }
  for (const f of [front, back]) { const cy = 1.98, fishLine: Array<[number, number]> = [[-0.34, 0], [-0.12, 0.13], [0.12, 0.14], [0.32, 0.03], [0.44, 0.12], [0.44, -0.12], [0.32, -0.03], [0.12, -0.14], [-0.12, -0.13], [-0.34, 0]]; daubLine(x, f, fishLine.map(([s, y]): [number, number] => [W / 2 + s, cy + y]), 0.045, RED, 3); daubDots(x, f, W / 2 - 0.2, W / 2 - 0.19, cy + 0.03, 0.028, 0.01, RED); }
  for (const px of [H.x0, H.x1]) for (const z of [H.z0, H.z1]) log(x, v3(px, y0 - 0.02, z), v3(px, y0 + H.wall, z), 0.1, 0.085, POLE, 123060 + px * 3 + z, 0.01, 'none');
  // Dach: zwei Flächen, First entlang des Flusswegs
  const e = 0.42, slope = (H.top - H.wall) / (W / 2), yE = y0 + H.wall - slope * e, yT = y0 + H.top, zA = H.z0 - 0.5, zB = H.z1 + 0.42, LEN = zB - zA, sag = (k: number) => -0.05 * Math.sin(k * Math.PI), run = Math.hypot(W / 2 + e, yT - yE), oo = { S: LEN, closed: false, density: 0.55, cell: 0.24, thick: 0.17, courses: 6, run };
  thatch(x, (s, k) => v3(lerp(H.x1 + e, CX, k), lerp(yE, yT, k) + sag(s / LEN), zB - s), { ...oo, seed: 123100 }); thatch(x, (s, k) => v3(lerp(H.x0 - e, CX, k), lerp(yE, yT, k) + sag(s / LEN), zA + s), { ...oo, seed: 123200 });
  ridgeRoll(x, (k) => v3(CX, yT + 0.19 - 0.05 * Math.sin(k * Math.PI), lerp(zA - 0.08, zB + 0.08, k)), X, 0.14, 4, 123300);
  for (const s of [-1, 1]) { log(x, v3(CX + s * W / 2, y0 + H.wall - 0.03, zA + 0.08), v3(CX + s * W / 2, y0 + H.wall - 0.03, zB - 0.08), 0.065, 0.06, POLE, 123310 + s, 0.006, 'both'); for (const z of [zA - 0.03, zB + 0.03]) b.beam(m.wood, v3(CX + s * (W / 2 + e + 0.06), yE - 0.04, z), v3(CX - s * 0.34, yT + 0.52, z + s * 0.03), 0.05, 0.13, shade(0xd9a066, 123320 + s + z, 0.06), { up: Z, bevel: 0.15 }); }
  // Spitzen der Giebelbretter blau bemalt
  for (const s of [-1, 1]) for (const z of [zA - 0.03, zB + 0.03]) { const p = v3(CX + s * (W / 2 + e + 0.06), yE - 0.04, z), q = v3(CX - s * 0.34, yT + 0.52, z + s * 0.03); b.beam(m.wood, p.clone().lerp(q, 0.9), p.clone().lerp(q, 1.004), 0.062, 0.142, shade(blue, s, 0.05), { up: Z, bevel: 0.15 }); }
  // Reusen an der Wand zum Steg, Netz über dem Geländer der Plattform
  fishTrap(t, frame(v3(H.x1 + 0.28, y0 + 0.24, 1.25), Math.PI - 0.12), 0.95, 0.24, 123400);
  fishTrap(t, frame(v3(H.x1 + 0.3, y0 + 0.7, 1.05), Math.PI + 0.1), 0.85, 0.21, 123420);
  for (const [px, z] of [[D.x0 + 0.05, D.z1 - 0.06], [CX, D.z1 - 0.06], [D.x1 - 0.05, D.z1 - 0.06], [D.x0 + 0.05, H.z1 + 0.1]] as const) log(x, v3(px, y0 - 0.1, z), v3(px, y0 + 0.78, z), 0.05, 0.045, POLE, 123440 + px * 2 + z, 0.006);
  log(x, v3(D.x0 - 0.1, y0 + 0.7, D.z1 - 0.06), v3(D.x1 + 0.1, y0 + 0.7, D.z1 - 0.06), 0.036, 0.033, POLE, 123450, 0.006, 'both'); log(x, v3(D.x0 + 0.05, y0 + 0.7, H.z1), v3(D.x0 + 0.05, y0 + 0.7, D.z1 + 0.08), 0.036, 0.033, POLE, 123451, 0.006, 'both');
  net(t, (u, v) => v3(lerp(D.x0 + 0.25, CX + 0.2, u), y0 + 0.75 - v * 0.85 - 0.05 * Math.sin(u * 9), D.z1 + 0.02 + 0.07 * Math.sin(u * 13) * v + 0.04), 1.6, 0.85, 0.09, 0xb9763f, 123460, { sinkers: 7 });
  catchBasket(t, v3(CX + 0.85, y0, D.z1 - 0.42), 0.22, 0.26, 123480);
}

/** Korb voller Fische, Schwänze und Köpfe schauen heraus. */
export function catchBasket(t: UrzeitBuilder, at: V, r: number, h: number, seed: number) {
  t.b.within(frame(at), () => { basket(t, r, h, seed, false, 0xa9b0a4); for (let i = 0; i < (t.hi ? 9 : 2); i++) t.b.within(frame(pol(i * 2.4, r * 0.55 * Math.sqrt((i + 0.3) / 9), h * 0.92 + (i % 3) * 0.02), i * 1.9, 0.5 + hash01(seed + i) * 0.7, 0.2), () => fish(t, 0.34 + hash01(seed + i + 4) * 0.08, seed + i, KINDS[i % 3])); });
}

/** Flechtzaun im Fluss, der die Fische in die Reuse leitet. */
function buildWeir(t: UrzeitBuilder) {
  const mouth = v3(-1.55, 0, 3.55);
  for (const s of [-1, 1]) {
    const from = v3(mouth.x + s * 1.75, 0, 2.75), to = v3(mouth.x + s * 0.24, 0, 3.6), len = from.distanceTo(to), d = to.clone().sub(from).normalize();
    if (t.hi) wattle(t, (k) => from.clone().lerp(to, k).setY(WATER_Y - 0.32), () => v3(-d.z, 0, d.x), len, 0.52, 124000 + s * 40);
    else for (const f of [-1, 1]) t.b.grid(t.m.wood, [0, 1], [0, 1], (k, y) => ({ p: from.clone().lerp(to, k).setY(WATER_Y - 0.32 + y * 0.54), uv: [k, y], c: new THREE.Color(0xb98548) }), { flip: f > 0 });
  }
  fishTrap(t, frame(v3(mouth.x, WATER_Y + 0.03, 3.45), 0), 0.95, 0.27, 124100);
  for (const s of [-1, 1]) t.log(v3(mouth.x + s * 0.32, WATER_Y - 1.2, 3.62), v3(mouth.x + s * 0.32, WATER_Y + 0.75, 3.62), 0.045, 0.038, { mat: t.m.wood, tint: peeled(124110 + s), seed: 124110 + s, seg: 8, rings: 4 });
}

/** Trockengestell voller Fische: zwei Böcke, drei Stangen übereinander gestaffelt. */
function buildFishRack(t: UrzeitBuilder, x: Ctx, at: V, ry: number, W: number, n: number, seed: number) {
  const { hi } = t;
  t.b.within(frame(at, ry), () => {
    for (const s of [-1, 1]) { for (const f of [-1, 1]) log(x, v3((s * W) / 2, -0.05, f * 0.52), v3((s * W) / 2, 2.05, -f * 0.07), 0.055, 0.045, POLE, seed + s * 3 + f, 0.01); lashing(x, v3((s * W) / 2, 1.86, 0), X, 0.08, seed + 8 + s, 5); for (const y of [0.92, 1.4]) log(x, v3((s * W) / 2, y, -0.4 + y * 0.12), v3((s * W) / 2, y, 0.4 - y * 0.12), 0.034, 0.03, POLE, seed + 11 + s + y, 0.005, 'both'); }
    for (const [j, [y, z]] of [[1.88, 0], [1.43, 0.24], [1.43, -0.24]].entries()) {
      log(x, v3(-W / 2 - 0.2, y, z), v3(W / 2 + 0.2, y, z), 0.034, 0.03, POLE, seed + 20 + j, 0.006, 'both');
      const k = hi ? n : Math.ceil(n / 2);
      for (let i = 0; i < k; i++) { const q = seed + 30 + j * 40 + i * 3, l = 0.36 + hash01(q) * 0.1, px = lerp(-W / 2 + 0.14, W / 2 - 0.14, i / (k - 1)); if (hi) t.tube(t.m.rope, [v3(px, y + 0.03, z), v3(px, y - 0.07, z + 0.02)], 0.008, Z, shade(ROPE, i), { sides: 3 }); t.b.within(frame(v3(px, y - 0.09 - l * 0.68, z), (hash01(q + 1) - 0.5) * 0.7 + Math.PI / 2, 0, Math.PI), () => fish(t, l, q, KINDS[(i + j) % 3])); }
    }
  });
}

function buildShore(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  // Pfosten des Netzes, das Netz selbst ist ein bewegtes Teil
  for (const [i, k] of [0, 0.5, 1].entries()) { const p = NET.a.clone().lerp(NET.b, k), d = NET.b.clone().sub(NET.a).normalize(); log(x, p.clone().setY(-0.05), p.clone().setY(NET.h + 0.22), 0.06, 0.048, POLE, 125000 + i, 0.012); lashing(x, p.clone().setY(NET.h), d, 0.07, 125010 + i, 4); for (let q = 0; q < 4; q++) t.pebble(pol(q * 1.57, 0.14, 0.04).add(p), 0.1, 0.075, 0.09, 125020 + q + i * 5); }
  log(x, NET.a.clone().setY(NET.h).lerp(NET.b.clone().setY(NET.h), -0.06), NET.b.clone().setY(NET.h).lerp(NET.a.clone().setY(NET.h), -0.06), 0.04, 0.036, POLE, 125040, 0.004, 'both');
  buildFishRack(t, x, v3(2.75, 0, 1.75), -0.75, 1.9, 7, 125100);
  // Feuer, darum Fische am Stock
  fireplace(t, FIRE, FIRE_R, 125300, 60);
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.4, p = pol(a, FIRE_R + 0.3, 0).add(FIRE), q = pol(a, FIRE_R + 0.02, 0.78).add(FIRE), c = p.clone().lerp(q, 0.72); t.log(p.clone().setY(-0.03), q, 0.015, 0.011, { mat: m.wood, tint: peeled(125320 + i), seed: i, seg: 6, rings: 2 }); b.within(frame(c, a, -0.36), () => fish(t, 0.34, 125330 + i, [0xb5783e, 0xe8b468, 0xc4562f])); }
  seat(t, v3(-0.75, 0, 2.55), 0.95, 0.85, 0.16, 125350); seat(t, v3(0.75, 0, 3.15), -0.25, 0.8, 0.15, 125360);
  catchBasket(t, v3(1.6, 0, 0.75), 0.27, 0.32, 125400); catchBasket(t, v3(2.1, 0, 0.35), 0.22, 0.26, 125420);
  b.within(frame(v3(0, D.y - 0.1, 0)).premultiply(RIVER), () => { catchBasket(t, v3(JETTY.x - 0.28, 0, 3.2), 0.22, 0.26, 125440); ropeCoil(t, v3(JETTY.x + 0.2, 0.01, 1.7), 0.17, 4, 125450); });
  // Fischspeere mit Widerhaken aus Knochen lehnen an einem Gestell
  b.within(frame(v3(3.7, 0, 0.15), -1.2), () => {
    for (const s of [-1, 1]) log(x, v3(s * 0.42, -0.05, 0), v3(s * 0.42, 1.15, 0), 0.045, 0.04, POLE, 125500 + s, 0.006); log(x, v3(-0.55, 1.02, 0), v3(0.55, 1.02, 0), 0.034, 0.03, POLE, 125503, 0.006, 'both');
    for (let i = 0; i < 4; i++) { const px = -0.3 + i * 0.2, p = v3(px, 0, 0.42), q = v3(px + 0.03, 1.95 + hash01(i) * 0.15, -0.3), d = q.clone().sub(p).normalize(); t.log(p, q, 0.02, 0.016, { mat: m.wood, tint: peeled(125510 + i), seed: i, seg: 7, rings: 4 }); if (hi) { t.coil(q, d, 0.019, 5, 0.009, i); for (const s of [-1, 0, 1]) { const e = q.clone().addScaledVector(d, 0.3).add(v3(s * 0.06, 0, 0)); t.tube(m.stone, [q.clone().addScaledVector(d, -0.05), q.clone().addScaledVector(d, 0.06).add(v3(s * 0.055, 0, 0)), e], (k) => 0.012 * (1 - k * 0.8), Z, new THREE.Color(BONE), { sides: 5 }); } } }
  });
  // Netznadeln, Krüge, Wanne
  pot(x, 'amphora', 'wave', v3(-1.15, 0, 0.25), 0.66, 125600, { handles: 2 }); pot(x, 'bowl', 'cream', v3(1.05, 0, 2.65), 0.15, 125601);
  t.log(v3(1.65, -0.03, 2.95), v3(1.65, 0.42, 2.95), 0.2, 0.19, { mat: m.wood, tint: peeled(125610), seed: 125610, seg: 14, rings: 3, bend: 0 }); b.within(frame(v3(1.65, 0.46, 2.95), 0.6, Math.PI / 2, 0), () => fish(t, 0.42, 125620, TROUT));
}

const netAt = (u: number, v: number) => { const w = NET.a.distanceTo(NET.b), belly = Math.abs(Math.sin(u * TAU)); return v3((u - 0.5) * w * 0.97, -0.05 - 0.13 * belly * (1 - v * 0.5) - v * (1.45 - 0.12 * belly), 0.09 * Math.sin(u * 17) * v + 0.16 * Math.sin(v * 2.6) * belly * 0.6); };
const JUMP = inRiver(3.2, WATER_Y, 3.2), PERIOD = 9;

const MOVING: Moving[] = [
  { name: 'netz', at: NET.a.clone().lerp(NET.b, 0.5).setY(NET.h), ry: Math.atan2(-(NET.b.z - NET.a.z), NET.b.x - NET.a.x), build: (t) => net(t, netAt, 3.1, 1.5, 0.1, 0xb9763f, 126000, { floats: 13, sinkers: 15 }), move: (o, t) => { o.rotation.x = 0.05 * Math.sin(t * 1.1) + 0.02 * Math.sin(t * 2.9); } },
  {
    name: 'boot', at: BOAT, ry: HEAD + 0.06,
    build: (t) => {
      const { b, m, hi } = t, c = new THREE.Color(0xb9763f);
      dugout(t, 1.72, 0.44);
      // Netz als loser Haufen, davor der Fang, quer das Paddel
      b.blob(m.hide, v3(0, 0.2, -0.72), 0.27, 0.13, 0.42, c.clone().multiplyScalar(0.75), 4, 0.8, hi ? 0.08 : 0, hi ? 16 : 6, hi ? 8 : 4);
      if (hi) for (let i = 0; i < 26; i++) t.tube(m.rope, range(0, 1, 9).map((k) => { const a = k * 4.6 + i * 1.3, r = 0.55 + 0.4 * hash01(i); return v3(Math.sin(a) * 0.26 * r, 0.225 + 0.125 * Math.sqrt(Math.max(0, 1 - r * r * 0.9)) + 0.012 * Math.sin(k * 9 + i), -0.72 + Math.cos(a) * 0.4 * r); }), 0.012, Y, shade(0xb9763f, i, 0.2), { sides: 3 });
      if (hi) for (let i = 0; i < 5; i++) b.blob(m.wood, v3(-0.16 + i * 0.08, 0.34, -0.5 - i * 0.11), 0.06, 0.03, 0.035, shade(i % 2 ? 0xd9a066 : 0xc4562f, i, 0.1), i, 0.8, 0.02, 9, 5);
      for (let i = 0; i < (hi ? 8 : 3); i++) b.within(frame(v3((hash01(i) - 0.5) * 0.3, 0.16 + (i % 3) * 0.04, 0.42 + hash01(i + 3) * 0.4), hash01(i + 7) * 2.4, Math.PI / 2, 0), () => fish(t, 0.36, 126100 + i, KINDS[i % 3]));
      t.log(v3(0.3, 0.42, -1.3), v3(0.34, 0.43, 0.15), 0.022, 0.02, { mat: m.wood, tint: peeled(126200), seed: 126200, seg: 8, rings: 5 }); b.blob(m.wood, v3(0.345, 0.43, 0.38), 0.09, 0.016, 0.27, shade(0xe6b67c, 3), 2, 0.8, 0, 12, 8);
      for (const s of [-1, 1]) t.coil(v3(0, 0.33, s * 1.6), v3(0, 0.2, 1), 0.13, 3, 0.016, 126210 + s);
    },
    move: (o, t) => { o.position.y = 0.022 * Math.sin(t * 1.3 + 2); o.rotation.set(0.016 * Math.sin(t * 1.1 + 1), 0.025 * Math.sin(t * 0.5), 0.045 * Math.sin(t * 1.6)); },
  },
  {
    // Springender Fisch: ruht unter Wasser, alle paar Sekunden ein Bogen
    name: 'sprung', at: JUMP, ry: HEAD + 1.2,
    build: (t) => t.b.within(frame(v3(0, -0.45, 0), 0, 0, 0), () => fish(t, 0.42, 126300, SILVER)),
    move: (o, t) => { const k = (t % PERIOD) / 0.95; o.visible = k < 1; if (k < 1) { o.position.set(0, 0.25 + 3.0 * k * (1 - k), lerp(-0.45, 0.45, k)); o.rotation.x = lerp(0.6, 2.5, k); } },
  },
];

const YARD: WorkYard = {
  key: 'fischer-1', distance: 50, seed: 126900, motif: 'fish', sign: v3(-2.6, 0, -0.35), signH: 2.85, torches: [v3(1.55, 0, 3.85), inRiver(JETTY.x - 0.42, D.y - 0.1, JETTY.z1 - 0.2)],
  fill: (t, x) => {
    buildGround(t);
    t.b.within(RIVER, () => { buildDeck(t, x); buildHouse(t, x); buildWeir(t); });
    buildShore(t, x);
    dressYard(t, R, rim, 80, 44, (px, z) => S.dist(px, z) > 9.4 && !(Math.abs(px + 0.1) < 0.9 && z > 3));
  },
  moving: MOVING,
};

export const fischerModel = (kit: BauKit, far = false): THREE.Group => yardModel(kit, far, YARD);
/** Fischer fürs Spiel: Boot schaukelt, Netz weht, das Feuer brennt. */
export function buildFischer(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildWorkYard(kit, daylight, anims, YARD);
  fireEffects(g, daylight, anims, FIRE, FIRE_R, 125300, { intensity: 6, range: 7 });
  return g;
}
