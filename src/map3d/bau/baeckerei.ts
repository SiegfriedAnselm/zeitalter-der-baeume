// Bäckerei (Epoche 4, s_bakery): römische Bäckerei nach Pompeji und dem Grabmal des Bäckers Eurysaces (Knetmaschine, runde Steinröhren in der
// Fassade, Brote mit acht Kerben). Links knetet ein Rührwerk im Steintrog den Teig; ein liegendes Wasserrad darunter dreht es (Vorbild: die
// Turbinenmühlen von Chemtou), das Wasser läuft durch die Rinne in den Gully. Vier Teigkugeln rollen auf das Blech, es fährt in den großen
// Ziegelofen, die Klappe schließt, und vier braune Brote kommen heraus, kippen und rutschen in den Korb. Rechts der Laden mit Markise.
// Alles in Metern (Platz 4,5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { amphora, antikMaterials, ASHLAR_TILE, BAND, BRONZE, GOLD, IVORY, lampStand, marble, OAK, RED, type AntikBin } from './antike';
import { antikModel, buildAntikYard, drainChannel, drainWater, paving, stoneWall, type Antik, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { tileRoof } from './bronze';
import { addSoftSmoke } from './effekte';
import { spot } from './erz';
import { IRON, IRON_DARK, stack, steam, swarm } from './esse';
import { cycle, foamMaterial, poolMaterial, ribbon, track, waterMaterial } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones, letters } from './kultur';
import { coalHeap, fireMouth, kilnFire } from './ofen';
import { BRICK_TILE, BRICK_TONES, frame, pick, pol, range, sack, shade, soft, TAU, v3, type V } from './teile';
import { basket, dressYard, yard, type UrzeitBuilder } from './urzeit';
import { drops, STONE } from './wasserbau';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

const R = 4.4;
const rim = (a: number) => 4.1 + 0.1 * Math.sin(a * 3 + 2.1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 8001) - 0.5) * 0.4;
const OCHRE = 0xf0bd58, WINE = 0xa93a2c, DOUGH = 0xfaecd0;
/** Haus: Wände, Traufe, First. */
const H = { x0: -3.15, x1: 3.15, z0: -3.15, z1: -1.45, eave: 2.95, ridge: 3.75 };
/** Ziegelofen: Tonnengewölbe mit Radius r über dem Kämpfer; Backloch (halbe Breite, Unterkante, Höhe). */
const O = { z0: -1.9, z1: 0.1, spring: 1.45, r: 1.28 }, M = { w: 0.86, y: 0.98, h: 0.5, z0: -1.35 };
/** Knetwerk: Mitte, Trog, liegendes Wasserrad. */
const K = v3(-2.55, 0, 1.5), TUB = { y: 1.3, r: 0.72, h: 0.52 }, WHEEL = { y: 0.42, r: 0.6 }, SPIN = 1.15;
const PILLAR = v3(-3.02, 0, -0.55), CHUTE = [v3(-3.02, 1.62, -0.2), v3(-3.02, 1.5, 0.05), v3(-3.02, 0.62, 1.12)], DRAIN = [v3(-2.62, 0.1, 2.1), v3(-2.55, 0.09, 2.7), v3(-2.3, 0.075, 3.45)];
/** Blech auf Schienen: Höhe, Länge, Ladestelle und Platz im Ofen. */
const B = { y: 1.0, hx: 0.78, hz: 0.24, z: K.z, in: -0.72 }, LR = 0.17, SLOT = (i: number) => (1.5 - i) * 0.375;
const IN_FROM = v3(-1.72, 1.36, B.z), BASKET = v3(2.02, 0, B.z), OUT = [v3(0.8, 0.98, B.z), v3(1.62, 0.76, B.z)];

// ── Ablauf ──────────────────────────────────────────

const T = 30, SLIDE_IN = 7.2, SHUT = 9.8, OPEN = 18.2, SLIDE_OUT = 19.2, TIP = 22.2;
const boardZ = (t: number) => track(t, [[SLIDE_IN, B.z], [SLIDE_IN + 2.3, B.in], [SLIDE_OUT, B.in], [SLIDE_OUT + 2.3, B.z]]);
const door = (t: number) => track(t, [[SLIDE_IN - 1.1, 0], [SLIDE_IN - 0.2, 1], [SHUT, 1], [SHUT + 0.8, 0], [OPEN, 0], [OPEN + 0.9, 1], [SLIDE_OUT + 2.4, 1], [SLIDE_OUT + 3.3, 0]]);
const tilt = (t: number) => track(t, [[TIP, 0], [TIP + 1.1, 0.33], [26, 0.33], [27.2, 0]]);
const flap = (t: number) => track(t, [[TIP - 0.6, 0], [TIP, 1], [27, 1], [27.6, 0]]);

// ── Brot ────────────────────────────────────────────

/** Rundbrot mit acht Kerben, wie es in Pompeji verkohlt gefunden wurde; Ursprung = Unterseite. */
export function romanLoaf(b: AntikBin, mat: THREE.Material, r: number, seed: number, tint = 0xcf8a42) {
  const crust = shade(tint, seed, 0.09), pale = crust.clone().lerp(new THREE.Color(0xf6dca4), 0.55), n = b.far ? 8 : 24;
  const prof: Array<[number, number]> = b.far ? [[0.9, 0], [1, 0.3], [0.55, 0.62], [0.001, 0.66]] : [[0.86, 0], [1, 0.12], [1, 0.26], [0.94, 0.33], [0.97, 0.4], [0.84, 0.56], [0.5, 0.66], [0.12, 0.64], [0.001, 0.6]];
  b.grid(mat, range(0, TAU, n), prof.map((_, i) => i), (a, k) => {
    const [pr, py] = prof[k], cut = b.far || k < 4 ? 0 : Math.pow(Math.max(0, Math.cos(a * 8)), 6) * (k > 6 ? 0.6 : 1);
    return { p: pol(a, pr * r * (1 - cut * 0.03), (py - cut * 0.13) * r), uv: [Math.sin(a) * pr * r * 2 + seed, Math.cos(a) * pr * r * 2], c: crust.clone().lerp(pale, cut * 0.9 + (k === 3 ? 0.7 : 0)), s: k === 0 ? 0.7 : 1 };
  }, { closed: true });
}

// ── Ofen ────────────────────────────────────────────

function buildOven(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, far = b.far, brick = far ? m.clay : t.m.parts.brick, c = new THREE.Color(far ? 0xb9664a : 0xffffff), tile = far ? 1 : BRICK_TILE, r = O.r;
  const F = { w: 0.34, h: 0.46 };
  // Stirnseite mit Backloch und Schürloch
  const us = [...new Set([...range(-r, r, far ? 4 : 10), -M.w, M.w, -F.w, F.w])].sort((p, q) => p - q), vs = [0, F.h, M.y, O.spring, M.y + M.h].filter((y, i, l) => l.indexOf(y) === i).sort((p, q) => p - q);
  const low = vs.filter((y) => y <= O.spring);
  const hole = (x: number, y: number) => (Math.abs(x) < M.w && y > M.y && y < M.y + M.h) || (Math.abs(x) < F.w && y < F.h);
  b.grid(brick, us, low, (x, y) => ({ p: v3(x, y, O.z1), uv: [x / tile, y / tile], c }), { skip: hole });
  const lid = (x: number) => Math.sqrt(Math.max(0, r * r - x * x));
  b.grid(brick, us, far ? [0, 1] : [0, 0.04, 0.35, 0.7, 1], (x, k) => { const y = O.spring + (k <= 0.04 ? k / 0.04 * (M.y + M.h - O.spring) : lerp(M.y + M.h - O.spring, Math.max(lid(x), M.y + M.h - O.spring), (k - 0.04) / 0.96)) * (lid(x) > 0.05 ? 1 : 0); return { p: v3(x, y, O.z1), uv: [x / tile, y / tile], c }; }, { skip: (x, k) => !far && Math.abs(x) < M.w && k < 0.04 });
  // Seiten und Tonnengewölbe, verputzt mit hellem Lehm
  for (const s of [-1, 1]) { const q = [v3(s * r, 0, O.z1), v3(s * r, 0, O.z0), v3(s * r, O.spring, O.z0), v3(s * r, O.spring, O.z1)]; b.quad(brick, ...(s > 0 ? q : [q[1], q[0], q[3], q[2]]) as [V, V, V, V], c, tile); }
  b.grid(brick, range(0, Math.PI, far ? 8 : 26), [O.z0, O.z1], (q, z) => ({ p: v3(-Math.cos(q) * r, O.spring + Math.sin(q) * r, z), uv: [(q * r) / tile, z / tile], c }), { flip: true });
  // Bogen aus stehenden Ziegeln, vorn und als Gurt weiter hinten
  for (const [z, w, n] of [[O.z1 - 0.14, 0.26, far ? 9 : 33], [-0.95, 0.2, far ? 7 : 25]] as const) for (let k = 0; k < n; k++) {
    const q = ((k + 0.5) / n) * Math.PI, L = ((Math.PI * r) / n) * 0.94, key = k === (n - 1) / 2 && z > -0.5;
    b.within(frame(v3(-Math.cos(q) * (r + 0.03), O.spring + Math.sin(q) * (r + 0.03), z), 0, 0, Math.PI / 2 - q), () => b.slab(key ? m.marble : m.clay, -L / 2, L / 2, -0.12, key ? 0.17 : 0.09, 0, w + (key ? 0.05 : 0), key ? marble(3) : pick(BRICK_TONES, 8010 + k), { bev: 0.012, under: true }));
  }
  // Sockelleiste und Kämpfergesims aus Kalkstein
  for (const s of [-1, 1]) { b.slab(m.marble, s * r - 0.07, s * r + 0.09 * s + 0.07, O.spring - 0.1, O.spring, O.z0, O.z1 + 0.1, marble(s + 5), { bev: 0.014, under: true }); b.slab(m.marble, Math.min(s * F.w * 1.7, s * (r + 0.1)), Math.max(s * F.w * 1.7, s * (r + 0.1)), -0.03, 0.16, O.z1 - 0.2, O.z1 + 0.1, pick(STONE, s + 8), { bev: 0.02 }); }
  // Backloch: innen heiß, darüber ein gerader Sturz aus Keilsteinen
  const hot = new THREE.Color(0x8a4028), W = M.w, y0 = M.y, y1 = M.y + M.h;
  for (const s of [-1, 1]) { const q = [v3(s * W, y0, O.z1), v3(s * W, y0, M.z0), v3(s * W, y1, M.z0), v3(s * W, y1, O.z1)]; b.quad(m.clay, ...(s < 0 ? q : [q[1], q[0], q[3], q[2]]) as [V, V, V, V], hot); }
  b.quad(m.clay, v3(-W, y0, O.z1), v3(W, y0, O.z1), v3(W, y0, M.z0), v3(-W, y0, M.z0), hot); b.quad(m.clay, v3(-W, y1, M.z0), v3(W, y1, M.z0), v3(W, y1, O.z1), v3(-W, y1, O.z1), hot);
  b.quad(m.clay, v3(-W, y0, M.z0), v3(W, y0, M.z0), v3(W, y1, M.z0), v3(-W, y1, M.z0), new THREE.Color(0x5a2416));
  const n = far ? 1 : 9;
  for (let k = 0; k < n; k++) { const e = (i: number, up: number) => lerp(-1, 1, i / n) * (W + 0.08 + up * 0.14), z = O.z1 + 0.045, p = [v3(e(k, 0) + 0.004, y1, z), v3(e(k + 1, 0) - 0.004, y1, z), v3(e(k + 1, 1) - 0.004, y1 + 0.2, z), v3(e(k, 1) + 0.004, y1 + 0.2, z)], tone = pick(STONE, 8060 + k); b.quad(m.marble, p[0], p[1], p[2], p[3], tone); b.quad(m.marble, p[3], p[2], p[2].clone().setZ(O.z1), p[3].clone().setZ(O.z1), tone); b.quad(m.marble, p[1], p[0], p[0].clone().setZ(O.z1), p[1].clone().setZ(O.z1), tone, 1, [0, 0], [0.7, 0.7]); }
  b.slab(m.marble, -W - 0.14, W + 0.14, y0 - 0.12, y0 - 0.005, O.z1 - 0.12, O.z1 + 0.14, marble(12), { bev: 0.015, under: true });
  for (const s of [-1, 1]) b.block(m.bronze, s * (W + 0.055), y0 + 0.62, O.z1 + 0.09, 0.05, 1.22, 0.09, new THREE.Color(BRONZE), 'y', 0.15);
  // Rolle für die Klappe und ein goldenes Brot als Zeichen
  b.within(frame(v3(0, 2.3, O.z1 + 0.03), 0, Math.PI / 2), () => { b.lathe(m.gold, [[0.33, 0], [0.33, 0.03], [0.29, 0.05], [0.29, 0.03], [0.001, 0.03]], 30, (_q, k) => new THREE.Color(k > 2 ? WINE : GOLD)); b.within(frame(v3(0, 0.03, 0)), () => romanLoaf(b, m.gold, 0.23, 4, 0xf2b84a)); });
  // Feuerloch darunter
  b.within(frame(v3(0, 0.04, O.z1 - 0.02)), () => fireMouth(t, a.x, { w: F.w * 0.86, h: 0.36, z0: -0.7, z1: 0.14, wall: 0.1, bricks: true }, 8070));
  // Schlot durch das Dach
  stack(b, m, v3(0, 2.3, -2.3), 0.42, 0.34, 2.75, 8080, { tones: BRICK_TONES, soot: 0.55 });
}

// ── Haus mit Laden ──────────────────────────────────

function buildHouse(t: UrzeitBuilder, a: Antik) {
  const { b, m, bronze } = a, W = H.x1 - H.x0, D = H.z1 - H.z0, zc = (H.z0 + H.z1) / 2;
  b.slab(m.marble, H.x0 - 0.09, H.x1 + 0.09, -0.05, 0.08, H.z0 - 0.09, H.z1 + 0.12, pick(STONE, 1), { bev: 0.02 });
  const shop = { x: 2.2, y: 0.95, w: 1.5, h: 1.12, open: true }, entry = { x: -2.25, y: 0.04, w: 0.92, h: 1.95, door: true };
  b.within(frame(v3(0, 0, H.z1)), () => stoneWall(a, W, H.eave, [entry, shop], 8100, { plaster: OCHRE, T: 0.24 }));
  b.within(frame(v3(0, 0, H.z0), Math.PI), () => stoneWall(a, W, H.eave, [{ x: -1.6, y: 1.35, w: 0.7, h: 0.8 }, { x: 1.6, y: 1.35, w: 0.7, h: 0.8 }], 8110, { plaster: OCHRE, T: 0.24 }));
  for (const s of [-1, 1]) {
    const x = s < 0 ? H.x0 : H.x1, e = H.eave - 0.01, c = new THREE.Color(OCHRE);
    b.within(frame(v3(x, 0, zc), (s * Math.PI) / 2), () => stoneWall(a, D, H.eave, [{ x: 0, y: 1.3, w: 0.66, h: 0.8 }], 8120 + s, { plaster: OCHRE, T: 0.24 }));
    if (s > 0) b.tri(bronze.plaster, v3(x, e, H.z1), v3(x, e, H.z0), v3(x, H.ridge, zc), c); else b.tri(bronze.plaster, v3(x, e, H.z0), v3(x, e, H.z1), v3(x, H.ridge, zc), c);
  }
  // weinroter Sockelanstrich und Zierband, an den Öffnungen unterbrochen
  const wall = (p: V, q: V, y0: number, y1: number, c: number) => b.quad(m.marble, p.clone().setY(y0), q.clone().setY(y0), q.clone().setY(y1), p.clone().setY(y1), new THREE.Color(c), 1.6);
  const e = 0.008, front = H.z1 + e;
  for (const [p, q] of [[H.x0, -2.84], [-1.66, -O.r], [O.r, H.x1]]) { wall(v3(p, 0, front), v3(q, 0, front), 0.08, 0.8, WINE); wall(v3(p, 0, front + 0.002), v3(q, 0, front + 0.002), 0.8, 0.85, IVORY); }
  for (const s of [-1, 1]) { const x = s < 0 ? H.x0 - e : H.x1 + e, z = s < 0 ? [H.z0, H.z1] : [H.z1, H.z0]; wall(v3(x, 0, z[0]), v3(x, 0, z[1]), 0.08, 0.8, WINE); }
  wall(v3(H.x1, 0, H.z0 - e), v3(H.x0, 0, H.z0 - e), 0.08, 0.8, WINE);
  // runde Steinröhren unter der Traufe, wie am Grabmal des Bäckers
  for (const x of [-2.85, -2.25, -1.65, 1.6, 2.2, 2.8]) b.within(frame(v3(x, 2.6, H.z1), 0, Math.PI / 2), () => b.lathe(m.marble, [[0.24, 0], [0.24, 0.08], [0.21, 0.1], [0.16, 0.1], [0.145, 0.06], [0.145, 0.004], [0.001, 0.003]], 24, (_q, k) => (k > 4 ? new THREE.Color(0x4a3428) : marble(x * 5))));
  b.slab(m.marble, H.x0 - 0.05, H.x1 + 0.05, H.eave - 0.1, H.eave, H.z1 - 0.05, H.z1 + 0.1, marble(21), { bev: 0.012, under: true });
  tileRoof(b, bronze, H.x0 - 0.2, H.x1 + 0.2, zc, D / 2, H.eave, H.ridge, 0.24, 5, 8130, 0.25);
  // Laden: Rückwand, Bretter voller Brote, Theke aus buntem Stein
  const sx = shop.x, z = H.z1 - 0.62, wood = (k: number) => shade(0xc08a56, 8140 + k, 0.08);
  b.quad(bronze.plaster, v3(sx - 0.8, 0.9, z - 0.1), v3(sx + 0.8, 0.9, z - 0.1), v3(sx + 0.8, 2.15, z - 0.1), v3(sx - 0.8, 2.15, z - 0.1), new THREE.Color(0xd9a45a));
  if (!b.far) { for (const s of [-1, 1]) { const q = [v3(sx + s * 0.78, 0.9, z - 0.1), v3(sx + s * 0.78, 0.9, H.z1 - 0.24), v3(sx + s * 0.78, 2.15, H.z1 - 0.24), v3(sx + s * 0.78, 2.15, z - 0.1)]; b.quad(bronze.plaster, ...(s < 0 ? [q[1], q[0], q[3], q[2]] : q) as [V, V, V, V], new THREE.Color(0xc9934c)); } b.quad(m.wood, v3(sx - 0.78, 0.94, H.z1 - 0.2), v3(sx + 0.78, 0.94, H.z1 - 0.2), v3(sx + 0.78, 0.94, z - 0.1), v3(sx - 0.78, 0.94, z - 0.1), wood(1)); }
  for (const [j, y] of [1.12, 1.48, 1.8].entries()) { b.slab(m.wood, sx - 0.74, sx + 0.74, y - 0.03, y, z - 0.08, z + 0.24, wood(j), { bev: 0.006, under: true }); for (let i = 0; i < (b.far ? 2 : 4); i++) b.within(frame(v3(sx + lerp(-0.55, 0.55, i / (b.far ? 1 : 3)), y, z + 0.08), i), () => romanLoaf(b, m.clay, j === 1 ? 0.15 : 0.165, 8150 + j * 5 + i, [0xcf8a42, 0xdca055, 0xb87434][j])); }
  b.slab(m.marble, sx - 0.95, sx + 0.95, 0.86, 0.97, H.z1 - 0.24, H.z1 + 0.34, marble(23), { bev: 0.02, under: true });
  for (const s of [-1, 1]) b.slab(m.marble, sx + s * 0.78 - 0.08, sx + s * 0.78 + 0.08, 0, 0.86, H.z1 + 0.02, H.z1 + 0.28, pick(STONE, s + 30), { bev: 0.015 });
  for (const [i, x] of [1.6, 1.98, 2.36, 2.76].entries()) b.within(frame(v3(x, 0.97, H.z1 + 0.14), i * 2), () => romanLoaf(b, m.clay, 0.155, 8170 + i, i % 2 ? 0xdca055 : 0xc67e3a));
  // Markise: gestreiftes Tuch auf Stangen
  const y1 = 2.32, y0 = 1.98, z1 = H.z1 + 1.05, stripes = b.far ? 6 : 10, x0 = 1.42, x1 = 3.2;
  for (let i = 0; i < stripes; i++) {
    const p = lerp(x0, x1, i / stripes), q = lerp(x0, x1, (i + 1) / stripes), c = new THREE.Color(i % 2 ? IVORY : 0xc23c2c), sag = (k: number) => lerp(y1, y0, k) - 0.05 * Math.sin(k * Math.PI);
    for (const flip of [false, true]) b.grid(bronze.cloth, [p, q], b.far ? [0, 1] : range(0, 1, 6), (x, k) => ({ p: v3(x, sag(k), lerp(H.z1 + 0.02, z1, k)), uv: [x, k], c, s: flip ? 0.75 : 1 }), { flip });
    // Zacken am Saum
    const mid = (p + q) / 2, l = [v3(p, y0, z1), v3(p, y0 - 0.12, z1 + 0.01), v3(mid, y0 - 0.19, z1 + 0.01), v3(q, y0 - 0.12, z1 + 0.01), v3(q, y0, z1)];
    for (const [f, g, h] of [[0, 1, 2], [0, 2, 4], [2, 3, 4]]) { b.tri(bronze.cloth, l[f], l[g], l[h], c); if (!b.far) b.tri(bronze.cloth, l[f], l[h], l[g], c); }
  }
  for (const x of [x0 + 0.03, x1 - 0.03]) b.beam(m.wood, v3(x, 1.72, H.z1), v3(x, y0 + 0.0, z1 - 0.02), 0.045, 0.045, shade(OAK, x), { bevel: 0.2 });
  b.beam(m.wood, v3(x0 - 0.03, y0 - 0.02, z1 - 0.02), v3(x1 + 0.03, y0 - 0.02, z1 - 0.02), 0.045, 0.045, shade(OAK, 5), { bevel: 0.2 });
  // Schild „Brot“ über der Tür
  b.slab(m.wood, -2.75, -1.75, 2.14, 2.42, H.z1, H.z1 + 0.05, new THREE.Color(0x35599a), { bev: 0.01, under: true });
  if (!b.far) letters(t, 'ΑΡΤΟΣ', 0.17, (x, y) => v3(-2.6 + x, 2.195 + y, H.z1 + 0.056), () => v3(0, 0, 1), GOLD, { gap: 0.18 });
}

// ── Knetwerk ────────────────────────────────────────

function buildKneader(a: Antik) {
  const { b, m } = a, tone = (s: number) => pick(STONE, 8200 + s);
  b.within(frame(K), () => {
    // Becken unter dem Rad, drei Pfeiler, runde Platte, Trog
    arcStones(b, m.marble, { r0: 0.72, r1: 0.9, y0: -0.03, y1: 0.24, a0: 0.42, a1: TAU - 0.5 }, 0.34, tone, 8210, { outer: true, bev: 0.02 });
    b.grid(m.marble, range(0, TAU, b.far ? 8 : 24), [0.001, 0.74], (q, r) => ({ p: pol(q, r, 0.03), uv: [q, r], c: new THREE.Color(0x88a5a2) }), { closed: true, flip: true });
    for (const q of [0.95, 2.55, 3.9]) b.within(frame(pol(q, 0.79, 0), q), () => { for (let j = 0; j < (b.far ? 1 : 3); j++) { const h = 0.9 / (b.far ? 1 : 3); b.slab(m.marble, -0.12, 0.12, 0.2 + j * h, 0.2 + (j + 1) * h - 0.004, -0.11, 0.11, tone(j + q * 9), { bev: 0.014 }); } });
    b.lathe(m.marble, [[0.05, TUB.y - 0.2], [0.93, TUB.y - 0.2], [0.95, TUB.y - 0.17], [0.95, TUB.y - 0.04], [0.92, TUB.y], [0.05, TUB.y]], 34, () => marble(8220));
    b.lathe(m.marble, [[0.62, TUB.y], [0.75, TUB.y + 0.16], [0.79, TUB.y + TUB.h - 0.06], [0.79, TUB.y + TUB.h], [0.68, TUB.y + TUB.h], [0.66, TUB.y + 0.12], [0.07, TUB.y + 0.08]], 34, (_q, k) => (k > 4 ? new THREE.Color(0xd8ccb4) : marble(8221)));
    for (let i = 0; i < (b.far ? 0 : 22); i++) { const p = (i / 22) * TAU, q = ((i + 1) / 22) * TAU, r = 0.795; b.band(m.paint, pol(p, r, TUB.y + 0.26), pol(q, r, TUB.y + 0.26), pol(q, r + 0.001, TUB.y + 0.42), pol(p, r + 0.001, TUB.y + 0.42), BAND.leaf, 1.5); }
    // Joch über dem Trog hält die Welle
    for (const s of [-1, 1]) { b.beam(m.wood, v3(0, TUB.y - 0.02, s * 0.88), v3(0, 2.62, s * 0.88), 0.12, 0.12, shade(OAK, s + 8230), { bevel: 0.15 }); b.beam(m.wood, v3(0, 2.2, s * 0.86), v3(0, 2.56, s * 0.5), 0.07, 0.07, shade(OAK, s + 8233), { bevel: 0.15 }); }
    b.beam(m.wood, v3(0, 2.62, -1.06), v3(0, 2.62, 1.06), 0.16, 0.15, new THREE.Color(WINE), { bevel: 0.12 });
    b.lathe(m.gold, [[0.05, 2.5], [0.12, 2.5], [0.12, 2.76], [0.05, 2.78], [0.001, 2.78]], 16, () => new THREE.Color(GOLD));
    // Auslauf nach rechts
    b.beam(m.marble, v3(0.68, TUB.y + 0.1, 0), v3(0.86, TUB.y + 0.07, 0), 0.42, 0.06, marble(8240), { bevel: 0.1 });
    b.quad(m.marble, v3(0.8, TUB.y + 0.12, 0.17), v3(0.8, TUB.y + 0.12, -0.17), v3(0.805, TUB.y + 0.4, -0.17), v3(0.805, TUB.y + 0.4, 0.17), new THREE.Color(0x4c3a2c));
  });
  // Rutsche für die Teigkugeln, mit Mehl bestäubt
  const slide = (p: V, q: V, w: number, s: number, floor: number) => { b.beam(m.wood, p.clone().add(v3(0, -0.03, 0)), q.clone().add(v3(0, -0.03, 0)), w, 0.045, new THREE.Color(floor), { bevel: 0.08 }); for (const f of [-1, 1]) b.beam(m.wood, p.clone().add(v3(0, 0.04, f * w / 2)), q.clone().add(v3(0, 0.04, f * w / 2)), 0.04, 0.17, shade(0xc28c54, s + f, 0.06), { bevel: 0.1 }); };
  slide(IN_FROM, v3(-B.hx - 0.05, B.y + 0.05, B.z), 0.44, 8250, 0xe9cfa0);
  slide(OUT[0].clone().add(v3(0.03, -0.02, 0)), OUT[1], 0.46, 8255, 0xd2a266);
  for (const [x, y] of [[-1.02, 1.05], [1.42, 0.76]]) for (const f of [-1, 1]) b.beam(m.wood, v3(x, 0, B.z + f * 0.26), v3(x, y, B.z + f * 0.17), 0.06, 0.06, shade(OAK, x + f), { bevel: 0.15 });
  // Brunnenpfeiler mit Löwenbraun-Bronze-Rohr: speist das Rad
  b.within(frame(PILLAR), () => {
    for (let j = 0; j < (b.far ? 1 : 5); j++) { const h = 1.5 / (b.far ? 1 : 5); b.slab(b.far ? m.ashlar : m.marble, -0.34, 0.34, j * h, (j + 1) * h - 0.004, -0.3, 0.3, tone(j + 40), { bev: 0.02, tile: ASHLAR_TILE }); }
    b.slab(m.marble, -0.42, 0.42, 1.5, 1.58, -0.38, 0.38, marble(8260), { bev: 0.015, under: true });
    for (const [x0, x1, z0, z1, y] of [[-0.38, -0.27, -0.34, 0.34, 1.86], [0.27, 0.38, -0.34, 0.34, 1.86], [-0.27, 0.27, -0.34, -0.23, 1.86], [-0.27, -0.15, 0.23, 0.34, 1.86], [0.15, 0.27, 0.23, 0.34, 1.86]]) b.slab(m.marble, x0, x1, 1.58, y, z0, z1, marble(x0 * 30 + z0), { bev: 0.012 });
    b.tube(m.bronze, [v3(0.0, 0.1, -0.42), v3(0, 1.9, -0.42), v3(0, 2.05, -0.36), v3(0, 2.08, -0.22), v3(0, 2.0, -0.12)], [0.055], new THREE.Color(0x9ba4ae), 10);
  });
  for (let i = 0; i < 2; i++) { const p = CHUTE[i + (i ? 0 : 0)], q = CHUTE[i + 1]; b.beam(m.wood, p.clone().add(v3(0, -0.05, 0)), q.clone().add(v3(0, -0.05, 0)), 0.3, 0.04, shade(0xb07c4a, i), { bevel: 0.05 }); for (const f of [-1, 1]) b.beam(m.wood, p.clone().add(v3(f * 0.15, 0.04, 0)), q.clone().add(v3(f * 0.15, 0.04, 0)), 0.04, 0.2, shade(0xc08d5a, i + f), { bevel: 0.1 }); }
  drainChannel(b, m, DRAIN, 0.36, 8270);
}

// ── Schienen, Korb, Vorräte ─────────────────────────

function buildFront(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, iron = new THREE.Color(IRON);
  for (const s of [-1, 1]) {
    b.beam(m.bronze, v3(s * 0.52, B.y - 0.07, M.z0 + 0.1), v3(s * 0.52, B.y - 0.07, B.z + 0.32), 0.045, 0.06, iron, { bevel: 0.15 });
    for (const z of [0.62, B.z + 0.22]) { b.beam(m.wood, v3(s * 0.62, 0, z), v3(s * 0.52, B.y - 0.1, z), 0.075, 0.075, shade(OAK, s + z), { bevel: 0.15 }); b.slab(m.marble, s * 0.62 - 0.1, s * 0.62 + 0.1, -0.03, 0.05, z - 0.1, z + 0.1, pick(STONE, s + z), { bev: 0.015 }); }
  }
  for (const z of [0.62, B.z + 0.22]) b.beam(m.wood, v3(-0.58, 0.55, z), v3(0.58, 0.55, z), 0.06, 0.07, shade(OAK, z + 4), { bevel: 0.15 });
  // Korb mit fertigem Brot
  b.within(frame(BASKET), () => { basket(t, 0.44, 0.44, 8300, false, 0xcf8a42, false); for (const [i, [x, z, y, q]] of PILE.entries()) if (!b.far || i % 3 === 0) b.within(frame(v3(x, y, z), i, q, q * 0.6), () => romanLoaf(b, m.clay, LR, 8310 + i, [0xcf8a42, 0xdca055, 0xbd7836][i % 3])); });
  // Brotregal rechts
  b.within(frame(v3(3.45, 0, 0.05), -1.05), () => {
    for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) b.beam(m.wood, v3(s * 0.62, 0, z), v3(s * 0.62, 1.62, z), 0.06, 0.06, shade(OAK, s + z), { bevel: 0.15 });
    for (const [j, y] of [0.42, 0.88, 1.34].entries()) { b.beam(m.wood, v3(-0.66, y, 0), v3(0.66, y, 0), 0.44, 0.04, shade(0xc8935a, j), { bevel: 0.05 }); for (let i = 0; i < (b.far ? 2 : 3); i++) b.within(frame(v3(lerp(-0.41, 0.41, i / (b.far ? 1 : 2)), y + 0.02, 0.02), i + j), () => romanLoaf(b, m.clay, 0.18, 8340 + j * 4 + i, [0xc67e3a, 0xdca055, 0xcf8a42][(i + j) % 3])); }
  });
  // Mehlsäcke, Krug, Kohle, Lampe
  for (const [i, [x, z, h]] of ([[-1.75, -0.75, 0.66], [-1.62, -0.2, 0.6], [-2.12, -0.98, 0.7]] as const).entries()) sack(b, t.m.parts, v3(x, 0, z), h, 8360 + i * 5);
  amphora(b, m, v3(3.5, 0, 1.35), 0.66, 8371); amphora(b, m, v3(3.75, 0, 0.95), 0.54, 8374);
  coalHeap(t, v3(1.0, 0, 0.62), 0.34, 0.26, 0.075, 8380);
  lampStand(b, m, LAMP, 1.15);
  paving(b, m, 1.25, 3.2, -1.3, 0.1, 0.55, 0.1, 8390, (x, z) => z < -0.3 || hash01(Math.round(x * 9 + z * 31)) > 0.35);
}
const LAMP = v3(2.55, 0, 3.0);
const PILE = range(0, 11, 11).map((i): [number, number, number, number] => { const up = i > 6, r = up ? 0.13 : i ? 0.24 : 0; return [Math.sin(i * 1.05) * r, Math.cos(i * 1.05) * r, up ? 0.4 : 0.31, (hash01(i + 3) - 0.5) * 0.5]; });
/** Hier landen die vier frischen Brote. */
const LAND = [v3(-0.15, 0.5, 0.12), v3(0.16, 0.51, 0.13), v3(0.15, 0.5, -0.15), v3(-0.13, 0.55, -0.13)];

const S: AntikYard = {
  key: 'baeckerei-1', distance: 55,
  fires: [{ at: LAMP.clone().setY(1.2), r: 0.16, h: 0.45, light: 4 }],
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x8a6a50), 0.35 * spot(x, z, 0.5, 0.7, 1.1)); c.lerp(new THREE.Color(0xe6d3ac), 0.4 * spot(x, z, -1.7, -0.5, 1.0)); }, 0.95);
    buildOven(t, a); buildHouse(t, a); buildKneader(a); buildFront(t, a);
    dressYard(t, R, rim, 50, 80, (x, z) => (z > 3.2 && Math.abs(x) > 0.6 && Math.hypot(x + 2.3, z - 3.4) > 0.6) || z < -3.5 || (x < -3.5 && z > 0) || (x > 3.2 && z > 1.9));
  },
  moving: [
    {
      name: 'ruehrwerk', at: K,
      build: (_t, a) => {
        const { b, m } = a, iron = new THREE.Color(IRON_DARK), n = 12;
        b.tube(m.bronze, [v3(0, 0.12, 0), v3(0, 2.6, 0)], [0.05], iron, 10);
        // liegendes Rad mit schrägen Löffeln
        b.lathe(m.wood, [[0.001, WHEEL.y - 0.1], [0.15, WHEEL.y - 0.1], [0.15, WHEEL.y + 0.1], [0.001, WHEEL.y + 0.1]], 14, () => new THREE.Color(OAK));
        for (let k = 0; k < n; k++) b.within(frame(v3(0, WHEEL.y, 0), (k / n) * TAU), () => { b.beam(m.wood, v3(0, 0, 0.12), v3(0, 0, WHEEL.r * 0.62), 0.05, 0.05, shade(OAK, k), { bevel: 0.15 }); b.beam(m.wood, v3(0, 0, WHEEL.r * 0.55), v3(0, 0, WHEEL.r), 0.03, 0.22, shade(k % 3 ? 0xc08d5a : WINE, k), { bevel: 0.1, up: v3(0.45, 1, 0) }); });
        // Knetarme
        for (let k = 0; k < 4; k++) { const q = (k / 4) * TAU, y = TUB.y + 0.4 + (k % 2) * 0.09; b.beam(m.wood, pol(q, 0.02, y), pol(q, 0.56, y), 0.08, 0.075, shade(0xc99a62, k), { bevel: 0.2 }); b.beam(m.wood, pol(q, 0.5, y + 0.08), pol(q, 0.5, TUB.y + 0.18), 0.07, 0.05, shade(0xc99a62, k + 5), { bevel: 0.2 }); }
      },
      move: (o, t) => { o.rotation.y = t * SPIN; },
    },
    {
      name: 'teig', at: K,
      build: (_t, a) => {
        const { b, m } = a;
        // zäher Teig, der in Wülsten mit den Armen wandert
        b.grid(m.clay, range(0, TAU, b.far ? 10 : 48), b.far ? [0.001, 0.4, 0.68] : range(0.001, 0.68, 9), (q, r) => { const e = r / 0.68, w = Math.pow(0.5 + 0.5 * Math.cos(q * 4 - e * 1.6), 2); return { p: pol(q, r, TUB.y + 0.26 + 0.13 * w * Math.sin(e * Math.PI) + 0.05 * (1 - e) + 0.02 * Math.sin(q * 7 + e * 9)), uv: [Math.sin(q) * r, Math.cos(q) * r], c: new THREE.Color(DOUGH), s: 0.9 + 0.14 * w }; }, { closed: true, flip: true });
      },
      move: (o, t) => { o.rotation.y = t * SPIN - 0.35; },
    },
    {
      name: 'klappe', at: v3(0, M.y, O.z1 + 0.085),
      build: (_t, a) => { const { b, m } = a, c = new THREE.Color(IRON_DARK); b.slab(m.bronze, -M.w - 0.02, M.w + 0.02, 0, M.h + 0.02, -0.02, 0.02, c, { bev: 0.008, under: true }); for (const y of [0.09, M.h - 0.09]) b.slab(m.bronze, -M.w - 0.02, M.w + 0.02, y - 0.03, y + 0.03, 0.02, 0.035, new THREE.Color(BRONZE), { bev: 0.004 }); for (let k = 0; k < (b.far ? 0 : 7); k++) for (const y of [0.09, M.h - 0.09]) b.blob(m.gold, v3(lerp(-0.78, 0.78, k / 6), y, 0.036), 0.02, 0.02, 0.014, new THREE.Color(GOLD), k, 1, 0, 6, 3); b.slab(m.bronze, -0.16, 0.16, 0.22, 0.26, 0.02, 0.08, new THREE.Color(BRONZE), { bev: 0.01, under: true }); },
      move: (o, t) => { o.position.y = door(cycle(t, T)) * (M.h + 0.06); },
    },
    {
      name: 'blech', at: v3(B.hx, B.y, 0),
      build: (_t, a) => { const { b, m } = a, c = new THREE.Color(0x7c838a); b.slab(m.bronze, -B.hx * 2, 0, -0.035, 0, -B.hz, B.hz, c, { bev: 0.006, under: true }); for (const s of [-1, 1]) b.slab(m.bronze, -B.hx * 2, 0, 0, 0.05, s * B.hz - 0.012, s * B.hz + 0.012, new THREE.Color(BRONZE), { bev: 0.004 }); },
      move: (o, t) => { const q = cycle(t, T); o.position.z = boardZ(q); o.rotation.z = -tilt(q); },
    },
    {
      // Wagen unter dem Blech
      name: 'wagen', at: v3(0, B.y - 0.04, 0),
      build: (_t, a) => { const { b, m } = a, c = new THREE.Color(IRON_DARK); for (const s of [-1, 1]) for (const z of [-0.17, 0.17]) b.within(frame(v3(s * 0.52, 0.005, z), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.001, -0.03], [0.045, -0.03], [0.045, 0.03], [0.001, 0.03]], 12, () => new THREE.Color(BRONZE))); for (const z of [-0.17, 0.17]) b.beam(m.bronze, v3(-0.6, 0.005, z), v3(0.76, 0.005, z), 0.03, 0.03, c, { bevel: 0 }); },
      move: (o, t) => { o.position.z = boardZ(cycle(t, T)); },
    },
    {
      // Anschlag rechts am Blech: hält die Kugeln auf, klappt zum Ausschütten herunter
      name: 'anschlag', at: v3(B.hx + 0.01, B.y, 0),
      build: (_t, a) => { a.b.slab(a.m.bronze, -0.012, 0.012, 0, 0.12, -B.hz + 0.02, B.hz - 0.02, new THREE.Color(RED), { bev: 0.004 }); },
      move: (o, t) => { const q = cycle(t, T); o.position.z = boardZ(q); o.rotation.z = -flap(q) * 1.85; },
    },
  ],
};

export const baeckereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Arbeitsplätze: am Ofen, am Brotkorb, am Trog. */
export const BAECKEREI_WORK: WorkSpot[] = [
  { at: [0, 2.5], face: Math.PI, job: 'schiebt Teiglinge in den Ofen und holt Brote heraus', path: [[0, 4.1], [0, 2.5]] },
  { at: [2.85, 1.98], face: -Math.PI / 2, job: 'holt fertige Brote aus dem Korb', path: [[1.2, 3.75], [2.15, 2.45], [2.85, 1.98]] },
  { at: [-1.35, 2.4], face: Math.atan2(-1.2, -0.9), job: 'sticht Teig aus dem Trog ab', path: [[-1.05, 4], [-1.35, 2.4]] },
];

// ── Fürs Spiel ──────────────────────────────────────

/** Vier Brote je Ofengang: Kugeln rollen aufs Blech, gehen im Ofen auf, kommen braun heraus und rutschen in den Korb. */
function bake(g: THREE.Group, kit: BauKit, daylight: DaylightState, anims: Anim[]) {
  const m = antikMaterials(kit, daylight), n = 4, balls = swarm(g, n, (b) => b.blob(m.clay, v3(0, 0, 0), LR * 0.82, LR * 0.8, LR * 0.82, new THREE.Color(DOUGH), 3, 1, 0.03, 16, 10)), loaves = swarm(g, n, (b) => romanLoaf(b, m.clay, LR, 8500));
  const e = new THREE.Euler(), p = v3(0, 0, 0), rad = LR * 0.8;
  const step = (time: number) => {
    const t = cycle(time, T), z = boardZ(t), q = tilt(t);
    for (let i = 0; i < n; i++) {
      balls.hide(i); loaves.hide(i);
      const x = SLOT(i), s = t - 0.3 - i * 1.45;
      if (t < SHUT + 1.2) {
        if (s < 0) continue;
        // rollt aus dem Trog die Rutsche hinunter und bleibt an der nächsten freien Stelle liegen
        const a = v3(IN_FROM.x + 0.02, IN_FROM.y + rad, B.z), b = v3(-B.hx, B.y + rad, B.z), L1 = a.distanceTo(b), L = L1 + x + B.hx, d = L * (s >= 1.9 ? 1 : 1 - Math.pow(1 - s / 1.9, 1.7));
        if (d < L1) p.copy(a).lerp(b, d / L1); else p.set(-B.hx + d - L1, B.y + rad, z);
        e.set(0, 0, -d / rad); balls.put(i, p, e, smoothstep(s, 0, 0.25)); continue;
      }
      // Reihenfolge im Korb: das rechte Brot rutscht zuerst
      const go = TIP + 0.75 + i * 0.55, k = t - go;
      if (k < 0) {
        const d = B.hx - x; p.set(B.hx - Math.cos(q) * d + Math.sin(q) * 0.005, B.y + Math.sin(q) * d + 0.005, z); e.set(0, i, -q, 'ZYX');
      } else {
        const way = [v3(B.hx - Math.cos(q) * (B.hx - x), B.y + Math.sin(q) * (B.hx - x), B.z), OUT[0].clone().add(v3(0, 0.03, 0)), OUT[1].clone().add(v3(0.02, 0.02, 0)), BASKET.clone().add(LAND[i])], len = [0]; for (let j = 1; j < 4; j++) len.push(len[j - 1] + way[j].distanceTo(way[j - 1]));
        const d = Math.min(len[3], 0.5 * k + 0.95 * k * k), j = clamp(len.findIndex((l) => l >= d - 1e-6), 1, 3), f = (d - len[j - 1]) / (len[j] - len[j - 1]);
        p.copy(way[j - 1]).lerp(way[j], f); e.set(0, i, j === 1 ? -q : j === 2 ? -0.26 : lerp(-0.26, (hash01(i) - 0.5) * 0.5, f), 'ZYX');
      }
      loaves.put(i, p, e);
    }
    // die letzten vier liegen noch obenauf und sacken langsam zwischen die anderen
    if (t < SHUT) for (let i = 0; i < n; i++) { p.copy(BASKET).add(LAND[i]); p.y -= 0.17 * smoothstep(t, 1, 8.5); e.set(0, i, (hash01(i) - 0.5) * 0.5, 'ZYX'); loaves.put(i, p, e); }
    balls.done(); loaves.done();
  };
  step(0); anims.push(step);
  steam(g, daylight, anims, v3(0, B.y + 0.15, B.z - 0.3), (t) => cycle(t, T) - SLIDE_OUT - 1.4, { n: 18, size: 0.55, height: 1.0, during: 2.2, life: 1.6 });
}

/** Bäckerei fürs Spiel: Teig und Brot, Wasser vom Pfeiler bis zum Gully, Feuer und Rauch. */
export function buildBaeckerei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), run = waterMaterial(anims, 1.3), fall = waterMaterial(anims, 2.6);
  kilnFire(g, kit, daylight, anims, [{ at: v3(0, 0.06, O.z1 + 0.05), ry: 0, w: 0.27, h: 0.32, deep: 0.6, flame: 0.34 }, { at: v3(0, M.y + 0.004, O.z1 - 0.45), ry: 0, w: M.w * 0.78, h: M.h * 0.6, deep: 0.92, flame: 0 }]);
  bake(g, kit, daylight, anims);
  // Rohr füllt das Becken, die Rinne schießt auf die Löffel, das Wasser sammelt sich unter dem Rad und läuft ab
  g.add(ribbon([v3(PILLAR.x, 2.0, PILLAR.z - 0.12), v3(PILLAR.x, 1.92, PILLAR.z - 0.09), v3(PILLAR.x, 1.75, PILLAR.z - 0.07)], 0.09, fall));
  const calm = poolMaterial(anims), pan = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.6).rotateX(-Math.PI / 2), calm); pan.position.set(PILLAR.x, 1.74, PILLAR.z); pan.userData.live = true; g.add(pan);
  g.add(ribbon([v3(PILLAR.x, 1.745, PILLAR.z + 0.16), v3(PILLAR.x, 1.72, PILLAR.z + 0.33), CHUTE[0].clone().add(v3(0, 0.05, 0.02)), CHUTE[1].clone().add(v3(0, 0.03, 0)), CHUTE[2].clone().add(v3(0, 0.03, 0)), v3(CHUTE[2].x + 0.02, 0.45, 1.36), v3(CHUTE[2].x + 0.05, 0.2, 1.55)], (k) => (k < 0.2 ? 0.27 : 0.24), fall));
  const basin = new THREE.Mesh(new THREE.CircleGeometry(0.73, 26).rotateX(-Math.PI / 2), calm); basin.position.set(K.x, 0.13, K.z); basin.userData.live = true; g.add(basin);
  g.add(drainWater([v3(K.x, 0.135, K.z + 0.62), ...DRAIN].map((p) => p.clone().setY(p.y + 0.02)), 0.35, run));
  const foam = ribbon([v3(-3.0, 0.145, 1.35), v3(-2.85, 0.145, 1.95), v3(-2.55, 0.145, 2.15)], 0.4, foamMaterial(anims, 1.2, 1.0, 0.4, 0.9)); foam.renderOrder = 2; foam.castShadow = false; g.add(foam);
  drops(g, anims, 26, 0.016, 0.6, (i, _s, s) => { const q = -Math.PI / 2 + hash01(i) * 0.9, p = pol(q, WHEEL.r * (0.8 + hash01(i + 3) * 0.3), WHEEL.y + 0.05).add(K).add(v3(Math.cos(q) * 0.5 * s * (hash01(i + 5) - 0.7), (0.5 + hash01(i + 9)) * s - 4.9 * s * s, 0.9 * s)); return p.y > 0.13 ? p : null; });
  addSoftSmoke(g, daylight, anims, v3(0, 5.35, -2.3), { opacity: 0.42, size: 0.8, height: 2.8, tone: 0.75 });
  return g;
}
