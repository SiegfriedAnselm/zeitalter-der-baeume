// Mühle (Epoche 4, s_mill): römische Treppenmühle nach dem Vorbild von Barbegal. Der Platz liegt weit weg vom Fluss, darum kommt das Wasser in einer
// Bleileitung vom Berg: Sie steigt am Wasserturm hoch und füllt oben das Becken. Von dort läuft es über einen Bogen auf das obere Rad, über eine Rinne
// auf das untere, durch die Steinrinne nach vorn und in den Gully. Jedes Rad dreht seine Welle ins offene Haus: stehendes Zahnrad auf liegendes
// Zahnrad, Spindel, Läuferstein. Aus dem Trichter rieselt Korn ins Auge des Steins, vorn fällt Mehl in den Kasten. Alles in Metern
// (Platz 6 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { amphora, ASHLAR_TILE, BAND, BRONZE, column, cypress, garland, GOLD, lampStand, marble, OAK, oliveTree, RED } from './antike';
import { antikModel, buildAntikYard, drainChannel, drainWater, paving, stoneWall, type Antik, type AntikYard } from './antikhof';
import { tileRoof } from './bronze';
import { addSoftSmoke } from './effekte';
import { cycle, foamMaterial, poolMaterial, pour, ribbon, waterMaterial } from './fliessen';
import { hash01, type BauKit } from './kit';
import { bucketWheel, gear } from './kultur';
import { sheaf } from './lager';
import { frame, millstone, pick, pol, range, sack, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';
import { aqueduct, AQUEDUCT_WATER, drops, STONE } from './wasserbau';

const { lerp } = THREE.MathUtils;

const R = 5.85;
const rim = (a: number) => 5.4 + 0.13 * Math.sin(a * 3 + 0.9) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 6401) - 0.5) * 0.45;
const FLOUR = 0xfffaf0, GRAIN = [0xe2b04a, 0xd49a38, 0xf0c664];

/** Räder: Ebene x, Radius, Breite; Mitte unten, Versatz zum oberen Rad. */
const WX = -2.02, WR = 0.9, WW = 0.54, LOW = v3(WX, 0.98, 0.75), UP = v3(0, 2.04, -2.3), SPIN = 0.85;
/** Zahnräder: stehendes auf der Welle, liegendes unter dem Stein. */
const GX = -0.86, GR = 0.48, HR = 0.58, AX = GX + 0.6, TABLE = 0.86, STONE_R = 0.45;
const MILLS = [v3(0, 0, 0), UP];
/** Haus: Wände, Rückwand, Stufe zwischen den Geschossen, Vorderkante, Höhen. */
const H = { x0: -1.42, x1: 3.05, z0: -3.05, zm: -0.5, z1: 1.95, floor: 2.04, eave: 4.12, ridge: 4.95, T: 0.26 };
/** Wasserturm und Zulauf. */
const TW = { x0: WX - 0.55, x1: WX + 0.55, z0: -5.12, z1: -4.05, y: 3.86, top: 4.62, w: 4.44 }, AQ = 3.96, AQ_END = -1.84;
const PIPE = [v3(-4.75, 0.3, -2.75), v3(-3.95, 0.3, -3.55), v3(-3.05, 0.3, -4.45), v3(-2.84, 0.42, -4.6), v3(-2.8, 0.75, -4.62), v3(-2.8, 2.6, -4.62), v3(-2.8, 4.7, -4.62), v3(-2.72, 4.93, -4.62), v3(-2.5, 5.0, -4.62), v3(-2.3, 4.93, -4.62), v3(-2.25, 4.8, -4.62)];
/** Rinne vom oberen auf das untere Rad, Ablauf zum Gully. */
const CH_Y = 2.0, TAIL = [v3(WX, 0.1, -0.35), v3(WX, 0.1, 2.0), v3(WX, 0.085, 4.05)];
const STAIR = { x0: 3.05, x1: 3.85, z0: 1.75, n: 10 }, OVEN = v3(4.15, 0, 3.05), LAMP = v3(-0.75, 0, 4.0);

/** Punkt auf dem Rad: Winkel 0 = oben, wächst mit der Drehung nach +Z. */
const onWheel = (c: V, a: number, r: number, x = 0) => v3(c.x + x, c.y + Math.cos(a) * r, c.z + Math.sin(a) * r);

function buildTower(a: Antik) {
  const { b, m } = a, { x0, x1, z0, z1, y, top } = TW, rows = b.far ? 1 : 9, dy = y / rows;
  for (let j = 0; j < rows; j++) {
    const s = lerp(x0, x1, j % 2 ? 0.38 : 0.62), e = 0.08 * (1 - j / rows);
    if (b.far) b.slab(m.ashlar, x0 - 0.04, x1 + 0.04, 0, y, z0 - 0.04, z1 + 0.04, new THREE.Color(0xecdcbc), { tile: ASHLAR_TILE });
    else for (const [i, [p, q]] of [[x0 - e, s - 0.004], [s + 0.004, x1 + e]].entries()) b.slab(m.marble, p, q, j * dy, (j + 1) * dy - 0.005, z0 - e, z1 + e, pick(STONE, 6410 + j * 5 + i), { bev: 0.02 });
  }
  b.slab(m.marble, x0 - 0.07, x1 + 0.07, y, y + 0.12, z0 - 0.07, z1 + 0.07, marble(1), { bev: 0.02, under: true });
  const T = 0.17, wall = (p: number, q: number, r: number, s: number, i: number, h = top) => b.slab(m.marble, p, q, y + 0.12, h, r, s, pick(STONE, 6440 + i), { bev: 0.018 });
  wall(x0, x1, z0, z0 + T, 1); wall(x0, x0 + T, z0 + T, z1, 2); wall(x1 - T, x1, z0 + T, z1, 3); wall(x0 + T, WX - 0.18, z1 - T, z1, 4); wall(WX + 0.18, x1 - T, z1 - T, z1, 5); wall(WX - 0.18, WX + 0.18, z1 - T, z1, 6, AQ + 0.2);
  for (const [i, [p, q, r, s]] of [[x0 - 0.05, x1 + 0.05, z0 - 0.05, z0 + T + 0.03], [x0 - 0.05, x0 + T + 0.03, z0 + T + 0.03, z1 + 0.05], [x1 - T - 0.03, x1 + 0.05, z0 + T + 0.03, z1 + 0.05]].entries()) b.slab(m.marble, p, q, top, top + 0.08, r, s, marble(i + 4), { bev: 0.015, under: true });
  // blaues Wellenband rundum
  for (const [p, q] of [[v3(x0, 0, z1 + 0.004), v3(WX - 0.18, 0, z1 + 0.004)], [v3(WX + 0.18, 0, z1 + 0.004), v3(x1, 0, z1 + 0.004)], [v3(x1 + 0.004, 0, z1), v3(x1 + 0.004, 0, z0)], [v3(x0 - 0.004, 0, z0), v3(x0 - 0.004, 0, z1)], [v3(x1, 0, z0 - 0.004), v3(x0, 0, z0 - 0.004)]]) b.band(m.paint, p.clone().setY(y + 0.2), q.clone().setY(y + 0.2), q.clone().setY(y + 0.42), p.clone().setY(y + 0.42), BAND.meander, p.distanceTo(q) / 0.22);
  // Bleileitung: kommt aus einem Steinkasten im Boden, liegt auf Schwellen, steigt am Turm hoch und bläst ins Becken
  const lead = new THREE.Color(0x9ba4ae), ring = new THREE.Color(BRONZE);
  b.tube(m.bronze, b.far ? PIPE.filter((_, i) => i % 2 === 0) : PIPE, [0.1], lead, 12);
  if (!b.far) for (const [p, q] of [[PIPE[0], PIPE[1]], [PIPE[1], PIPE[2]], [PIPE[4], PIPE[5]], [PIPE[5], PIPE[6]]]) for (const k of [0.25, 0.75]) { const c = p.clone().lerp(q, k), d = q.clone().sub(p).normalize(); b.tube(m.bronze, [c.clone().addScaledVector(d, -0.05), c.clone().addScaledVector(d, 0.05)], [0.135], ring, 12); if (d.y > 0.5) b.block(m.bronze, -2.72, c.y, c.z, 0.2, 0.07, 0.34, ring, 'x', 0.1); }
  for (const k of [0.42, 0.98]) for (const [p, q] of [[PIPE[0], PIPE[1]], [PIPE[1], PIPE[2]]]) { const c = p.clone().lerp(q, k); b.within(frame(c.setY(0), Math.PI / 4), () => b.slab(m.marble, -0.12, 0.12, -0.03, 0.22, -0.2, 0.2, pick(STONE, k * 50 + p.x), { bev: 0.02 })); }
  b.within(frame(PIPE[0].clone().setY(0), Math.PI / 4), () => { b.slab(m.marble, -0.4, 0.34, -0.04, 0.55, -0.36, 0.36, pick(STONE, 3), { bev: 0.03 }); b.slab(m.marble, -0.46, 0.4, 0.55, 0.65, -0.42, 0.42, marble(9), { bev: 0.02, under: true }); });
  // Bogen zum oberen Rad
  b.within(frame(v3(WX, 0, 0), -Math.PI / 2), () => aqueduct(a, { piers: [[z1 - 0.06, z1 + 0.02, 0], [-3.02, -2.68, 0]], top: AQ, T: 0.66, w: 0.4, from: z1 - 0.02, to: AQ_END, seed: 6460 }));
}

/** Lager, Mahltisch, Bodenstein, Trichter und Mehlkasten eines Mahlgangs. */
function buildMill(a: Antik, o: V, i: number) {
  const { b, m } = a, wood = (s: number) => shade(OAK, 6500 + i * 60 + s, 0.09), cz = LOW.z, cy = LOW.y;
  b.within(frame(o), () => {
    // Außenlager: schlanker Steinpfeiler; innen ein Holzbock
    const px = WX - 0.52, foot = -o.y - 0.04, rows = b.far ? 1 : i ? 7 : 2;
    for (let j = 0; j < rows; j++) { const y0 = lerp(foot, cy - 0.1, j / rows), y1 = lerp(foot, cy - 0.1, (j + 1) / rows); b.slab(m.marble, px - 0.16, px + 0.14, y0, y1 - 0.004, cz - 0.24, cz + 0.24, pick(STONE, 6510 + i * 20 + j), { bev: 0.018 }); }
    for (const x of [px, GX - 0.2]) { b.slab(m.gold, x - 0.09, x + 0.09, cy - 0.12, cy + 0.12, cz - 0.13, cz + 0.13, new THREE.Color(GOLD), { bev: 0.03, under: true }); }
    // Tisch über dem liegenden Zahnrad
    const x0 = AX - 0.56, x1 = AX + 0.62, z0 = cz - 0.58, z1 = cz + 0.56;
    for (const x of [x0 + 0.09, x1 - 0.06]) for (const z of [z0 + 0.03, z1 - 0.06]) if (x > AX || z < cz) b.slab(m.wood, x - 0.055, x + 0.055, 0.03, TABLE - 0.08, z - 0.055, z + 0.055, wood(x * 5 + z), { bev: 0.01 });
    b.slab(m.wood, x0 + 0.03, x0 + 0.14, 0.03, TABLE - 0.08, z1 - 0.11, z1, wood(4), { bev: 0.01 });
    for (let k = 0; k < (b.far ? 1 : 5); k++) { const n = b.far ? 1 : 5; b.slab(m.wood, x0, x1, TABLE - 0.08, TABLE, lerp(z0, z1, k / n) + 0.004, lerp(z0, z1, (k + 1) / n) - 0.004, wood(k + 8), { bev: 0.008, under: true }); }
    b.within(frame(v3(AX, TABLE, cz)), () => {
      b.lathe(m.marble, [[STONE_R + 0.09, 0], [STONE_R + 0.09, 0.1], [STONE_R + 0.06, 0.12], [STONE_R + 0.02, 0.1], [0.001, 0.1]], 28, (_q, k) => new THREE.Color(k > 2 ? 0xf6ecd8 : 0xcabfa8));
      b.lathe(m.clay, [[STONE_R + 0.075, 0.112], [STONE_R + 0.03, 0.135], [STONE_R - 0.02, 0.13]], 28, () => new THREE.Color(FLOUR));
      // Auslauf nach vorn, darunter der Mehlkasten
      b.beam(m.wood, v3(0.12, 0.07, STONE_R), v3(0.12, -0.12, STONE_R + 0.3), 0.2, 0.03, wood(20), { bevel: 0.05 }); for (const s of [-1, 1]) b.beam(m.wood, v3(0.12 + s * 0.1, 0.11, STONE_R), v3(0.12 + s * 0.1, -0.08, STONE_R + 0.3), 0.025, 0.08, wood(21 + s), { bevel: 0.05 });
    });
    const bx = AX + 0.12, bz = cz + STONE_R + 0.36, bw = 0.3, bd = 0.17;
    b.slab(m.wood, bx - bw, bx + bw, 0.04, 0.08, bz - bd, bz + bd, wood(24), { bev: 0 });
    for (const s of [-1, 1]) { b.slab(m.wood, bx + s * bw - 0.02, bx + s * bw + 0.02, 0.03, 0.42, bz - bd, bz + bd, wood(25 + s), { bev: 0.006 }); b.slab(m.wood, bx - bw, bx + bw, 0.03, 0.42, bz + s * bd - 0.02, bz + s * bd + 0.02, wood(28 + s), { bev: 0.006 }); }
    b.grid(m.clay, range(-bw, bw, b.far ? 3 : 14), range(-bd, bd, b.far ? 2 : 8), (x, nz) => ({ p: v3(bx + x, 0.32 + 0.17 * Math.exp(-(x * x + nz * nz) * 26), bz - nz), uv: [x, nz], c: new THREE.Color(FLOUR) }));
    // Korntrichter auf vier Beinen
    const w1 = 0.36, w0 = 0.06, y1 = 1.86, y0 = 1.44, c = (y: number, w: number) => [v3(AX - w, y, cz + w), v3(AX + w, y, cz + w), v3(AX + w, y, cz - w), v3(AX - w, y, cz - w)], lo = c(y0, w0), hi = c(y1, w1), inn = c(y1, w1 - 0.03), low = c(y0 + 0.05, w0);
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; b.quad(m.wood, lo[k], lo[n], hi[n], hi[k], wood(k + 31), 0.7); b.quad(m.wood, low[n], low[k], inn[k], inn[n], wood(k + 35), 0.7, [0, 0], [0.6, 0.8]); b.quad(m.wood, hi[k], hi[n], inn[n], inn[k], wood(k + 39)); const s = v3(k === 0 || k === 3 ? -1 : 1, 0, k < 2 ? 1 : -1), f = v3(AX + s.x * 0.5, TABLE, cz + s.z * 0.5); b.beam(m.wood, f, v3(AX + s.x * 0.33, y1 - 0.06, cz + s.z * 0.33), 0.045, 0.045, wood(k + 43), { bevel: 0.15 }); }
    b.grid(m.clay, range(0, TAU, b.far ? 6 : 20), [0.001, 0.16, 0.33], (q, r) => { const k = r / Math.max(Math.abs(Math.sin(q)), Math.abs(Math.cos(q))); return { p: v3(AX + Math.sin(q) * Math.min(k, r * 1.35), y1 + 0.12 - r * 0.42, cz + Math.cos(q) * Math.min(k, r * 1.35)), uv: [q, r], c: shade(GRAIN[0], Math.floor(q * 4), 0.08) }; }, { closed: true, flip: true });
    if (!b.far) for (let k = 0; k < 70; k++) { const e = Math.sqrt(k / 70) * 0.3; b.blob(m.clay, v3(AX, 0, cz).add(pol(k * 2.4, e, y1 + 0.125 - e * 0.42)), 0.02, 0.012, 0.012, pick(GRAIN, k), k, 1, 0, 5, 3); }
  });
}

/** Weidenkorb, bis über den Rand voll Korn. */
function grainBasket(a: Antik, at: V, r: number, seed: number) {
  const { b, m } = a, h = r * 1.2;
  b.within(frame(at), () => {
    b.lathe(m.wood, b.far ? [[r * 0.7, 0], [r, h]] : range(0, 1, 9).flatMap((k): Array<[number, number]> => [[r * lerp(0.7, 1, k) + 0.012, k * h], [r * lerp(0.7, 1, k + 0.05), (k + 0.05) * h]]), 18, (q, k) => shade((k + Math.floor(q * 4)) % 2 ? 0xc99a56 : 0xa87840, seed + k, 0.08));
    b.lathe(m.clay, [[r * 0.98, h], [r * 0.6, h + r * 0.3], [0.001, h + r * 0.46]], 16, (q) => pick(GRAIN, seed + Math.floor(q * 3)));
    if (!b.far) for (let k = 0; k < 40; k++) { const e = Math.sqrt(k / 40) * r * 0.9; b.blob(m.clay, pol(k * 2.4, e, h + r * 0.47 * (1 - e / r) + 0.004), 0.02, 0.012, 0.012, pick(GRAIN, k), k, 1, 0, 5, 3); }
  });
}

function buildHouse(t: UrzeitBuilder, a: Antik) {
  const { b, m, bronze } = a, W = H.x1 - H.x0, xm = (H.x0 + H.x1) / 2, D = H.z1 - H.z0, plaster = 0xfbeed2, F = H.floor, T = H.T;
  // Sockel und Fußböden
  b.slab(m.marble, H.x0 - 0.08, H.x1 + 0.08, -0.05, 0.07, H.z0 - 0.08, H.z1 + 0.2, pick(STONE, 1), { bev: 0.02 });
  b.slab(m.marble, H.x0 - 0.05, H.x1 + 0.05, F - 0.13, F, H.zm - 0.05, H.z1 + 0.06, marble(2), { bev: 0.02, under: true });
  b.quad(m.wood, v3(H.x0, F + 0.004, H.zm - 0.05), v3(H.x1, F + 0.004, H.zm - 0.05), v3(H.x1, F + 0.004, H.z0), v3(H.x0, F + 0.004, H.z0), shade(0xd0a068, 3), 1);
  if (!b.far) paving(b, m, H.x0 + 0.02, H.x1 - 0.02, H.zm, H.z1 + 0.02, 0.55, F - 0.03, 6600);
  // Rückwand der offenen Mahlstube unten, Seitenwände, Rückwand
  b.within(frame(v3(xm, 0.03, H.zm)), () => stoneWall(a, W, F - 0.16, [{ x: 1.35, y: 0, w: 0.8, h: 1.5, door: true }], 6610, { plaster }));
  const side = (s: number) => frame(v3(s < 0 ? H.x0 : H.x1, 0, 0), (s * Math.PI) / 2);
  for (const s of [-1, 1]) {
    b.within(side(s).multiply(frame(v3(-s * ((H.z0 + H.z1) / 2), 0, 0))), () => stoneWall(a, D, F - 0.13, [], 6620 + s, { T, back: true }));
    b.within(side(s).multiply(frame(v3(-s * ((H.z0 + H.zm) / 2), F - 0.13, 0))), () => stoneWall(a, H.zm - H.z0, H.eave - F + 0.13, s > 0 ? [{ x: 0, y: 0.95, w: 0.62, h: 0.72 }] : [], 6630 + s, { plaster, T, back: true }));
    // Giebel
    const x = s < 0 ? H.x0 : H.x1, zc = (H.z0 + H.zm) / 2, e = H.eave - 0.01, p = [v3(x, e, H.z0), v3(x, e, H.zm), v3(x, H.ridge, zc)];
    if (s > 0) b.tri(bronze.plaster, p[1], p[0], p[2], new THREE.Color(plaster)); else b.tri(bronze.plaster, p[0], p[1], p[2], new THREE.Color(plaster));
    // Stirnseiten der Mauern
    b.slab(m.marble, s < 0 ? H.x0 - 0.03 : H.x1 - T, s < 0 ? H.x0 + T : H.x1 + 0.03, 0.03, F - 0.13, H.z1 - 0.2, H.z1 + 0.03, pick(STONE, 6640 + s), { bev: 0.02 });
    b.slab(m.marble, s < 0 ? H.x0 - 0.03 : H.x1 - T, s < 0 ? H.x0 + T : H.x1 + 0.03, F, H.eave - 0.2, H.zm - 0.22, H.zm + 0.03, marble(s + 11), { bev: 0.02 });
  }
  b.within(frame(v3(xm, 0, H.z0), Math.PI), () => stoneWall(a, W, F - 0.02, [], 6650));
  b.within(frame(v3(xm, F - 0.02, H.z0), Math.PI), () => stoneWall(a, W, H.eave - F + 0.02, [{ x: -1.1, y: 0.9, w: 0.7, h: 0.75 }, { x: 1.1, y: 0.9, w: 0.7, h: 0.75 }], 6660, { plaster, T, back: true }));
  // Unten vorn: Marmorpfeiler und Balken mit Zierband
  b.slab(m.marble, 0.86, 1.14, 0.03, F - 0.42, H.z1 - 0.24, H.z1 + 0.02, marble(14), { bev: 0.025 }); b.slab(m.marble, 0.8, 1.2, F - 0.42, F - 0.33, H.z1 - 0.28, H.z1 + 0.05, marble(15), { bev: 0.015, under: true });
  b.slab(m.marble, H.x0 - 0.02, H.x1 + 0.02, F - 0.33, F - 0.13, H.z1 - 0.24, H.z1 + 0.03, marble(16), { bev: 0.01, under: true });
  b.band(m.paint, v3(H.x0, F - 0.31, H.z1 + 0.034), v3(H.x1, F - 0.31, H.z1 + 0.034), v3(H.x1, F - 0.15, H.z1 + 0.034), v3(H.x0, F - 0.15, H.z1 + 0.034), BAND.leaf, W / 0.16);
  if (!b.far) for (let k = 0; k < 7; k++) b.beam(m.wood, v3(lerp(H.x0 + 0.5, H.x1 - 0.5, k / 6), F - 0.2, H.zm), v3(lerp(H.x0 + 0.5, H.x1 - 0.5, k / 6), F - 0.2, H.z1 - 0.2), 0.1, 0.13, shade(OAK, k), { bevel: 0.1 });
  // Oben vorn: Säulen, bemalter Balken, Ziegeldach
  for (const x of [0.95, H.x1 - 0.14]) column(b, m, x, H.zm - 0.1, F, H.eave - F - 0.2, 0.13, x * 7, 14);
  b.slab(m.wood, H.x0 - 0.04, H.x1 + 0.04, H.eave - 0.2, H.eave, H.zm - 0.22, H.zm + 0.04, new THREE.Color(RED), { bev: 0.015, under: true });
  b.band(m.paint, v3(H.x0, H.eave - 0.18, H.zm + 0.044), v3(H.x1, H.eave - 0.18, H.zm + 0.044), v3(H.x1, H.eave - 0.03, H.zm + 0.044), v3(H.x0, H.eave - 0.03, H.zm + 0.044), BAND.meander, W / 0.15);
  tileRoof(b, bronze, H.x0 - 0.14, H.x1 + 0.3, (H.z0 + H.zm) / 2, (H.zm - H.z0) / 2, H.eave, H.ridge, 0.3, 6, 6670, 0.27);
  if (!b.far) garland(b, m, v3(1.05, H.eave - 0.24, H.zm + 0.05), v3(H.x1 - 0.2, H.eave - 0.24, H.zm + 0.05), 0.22, v3(0, 0, 1), 6680);
  // Geländer der Terrasse
  const post = new THREE.Color(BRONZE), posts = [H.x0 + 0.08, 0.02, 1.0, 2.0, H.x1 - 0.06];
  for (const x of posts) b.beam(m.bronze, v3(x, F, H.z1 - 0.06), v3(x, F + 0.62, H.z1 - 0.06), 0.045, 0.045, post, { bevel: 0.2 });
  for (const y of [0.32, 0.62]) b.beam(m.bronze, v3(posts[0], F + y, H.z1 - 0.06), v3(posts[4], F + y, H.z1 - 0.06), 0.035, 0.035, post, { bevel: 0.2 });
  for (const y of [0.32, 0.62]) b.beam(m.bronze, v3(posts[0], F + y, H.z1 - 0.06), v3(posts[0], F + y, H.zm + 0.05), 0.035, 0.035, post, { bevel: 0.2 });
  // Treppe zur Terrasse
  for (let k = 0; k < STAIR.n; k++) { const z = STAIR.z0 - k * 0.2, h = ((k + 1) * F) / STAIR.n; if (b.far && k % 2 === 0) continue; b.slab(m.marble, STAIR.x0, STAIR.x1, 0, h, z - (k === STAIR.n - 1 ? 0.62 : 0.2), z + (b.far ? 0.2 : 0), pick(STONE, 6690 + k), { bev: 0.018 }); }
  // Vorräte: Säcke auf der Terrasse und unten, Körbe mit Korn
  for (const [i, [x, y, z, h, lie]] of ([[1.45, F, 1.35, 0.62, 0], [1.9, F, 1.45, 0.58, 0], [2.35, F, 1.25, 0.64, 0], [1.68, F, 0.85, 0.6, 0], [1.75, 0.04, 0.35, 0.68, 0], [2.2, 0.04, 0.2, 0.7, 0], [2.62, 0.04, 0.5, 0.66, 0], [1.95, 0.04, 0.95, 0.66, 0], [2.45, 0.04, 1.1, 0.62, 0], [0.75, F + 0.01, -2.4, 0.66, 0], [1.2, F + 0.01, -2.55, 0.62, 0]] as const).entries()) sack(b, t.m.parts, v3(x, y, z), h, 6700 + i * 7, !!lie);
  for (const [i, [x, y, z]] of ([[2.2, F, -1.3], [2.65, F, -1.9], [0.62, F, 0.2]] as const).entries()) grainBasket(a, v3(x, y, z), 0.24, 6750 + i);
}

/** Rinne vom oberen zum unteren Rad und die Wanne unter dem unteren. */
function buildFlumes(a: Antik) {
  const { b, m } = a, z0 = LOW.z + UP.z - 0.72, z1 = LOW.z - 0.12, w = WW / 2 + 0.08, c = (s: number) => shade(0xc08d5a, 6800 + s, 0.1), y = (z: number) => lerp(CH_Y + 0.04, CH_Y - 0.03, (z - z0) / (z1 - z0));
  b.beam(m.wood, v3(WX, y(z0) - 0.04, z0), v3(WX, y(z1) - 0.04, z1), w * 2, 0.04, c(1), { bevel: 0.05 });
  for (const s of [-1, 1]) b.beam(m.wood, v3(WX + s * w, y(z0) + 0.06, z0), v3(WX + s * w, y(z1) + 0.04, z1), 0.05, 0.24, c(2 + s), { bevel: 0.1 });
  b.slab(m.wood, WX - w, WX + w, CH_Y - 0.06, CH_Y + 0.24, z0 - 0.04, z0, c(5), { bev: 0.005, under: true });
  // Stützen: Balken aus der Hauswand und ein Bock außen
  for (const z of [-1.0, -0.3]) { b.beam(m.wood, v3(H.x0 + 0.05, CH_Y - 0.13, z), v3(WX - w - 0.12, CH_Y - 0.13, z), 0.09, 0.1, shade(OAK, z * 9), { bevel: 0.12 }); b.beam(m.wood, v3(H.x0, CH_Y - 0.72, z), v3(WX + 0.05, CH_Y - 0.17, z), 0.07, 0.08, shade(OAK, z * 11), { bevel: 0.12 }); }
  drainChannel(b, m, TAIL, 0.62, 6820);
  b.quad(m.marble, v3(WX - 0.32, 0.025, TAIL[2].z), v3(WX + 0.32, 0.025, TAIL[2].z), v3(WX + 0.32, 0.025, TAIL[0].z), v3(WX - 0.32, 0.025, TAIL[0].z), new THREE.Color(0x8fa9a4));
  b.slab(m.marble, WX - 0.46, WX + 0.46, -0.03, 0.2, TAIL[0].z - 0.14, TAIL[0].z, pick(STONE, 4), { bev: 0.02 });
}

function buildOven(t: UrzeitBuilder, a: Antik) {
  const { b, m, bronze } = a;
  b.within(frame(OVEN, -0.45), () => {
    b.lathe(m.marble, [[0.66, -0.04], [0.66, 0.5], [0.7, 0.52], [0.7, 0.6], [0.001, 0.6]], 26, (q) => pick(STONE, Math.floor(q * 2)));
    b.lathe(bronze.plaster, [[0.6, 0.6], [0.6, 0.75], [0.53, 0.98], [0.38, 1.16], [0.16, 1.25], [0.14, 1.27]], 28, () => new THREE.Color(0xf4dcb4));
    b.lathe(m.clay, [[0.13, 1.2], [0.12, 1.6], [0.16, 1.62], [0.16, 1.68], [0.09, 1.68], [0.08, 1.3]], 16, (_q, k) => new THREE.Color(k > 3 ? 0x4a372a : 0xc96f45));
    // Ofenloch: Bogen aus Ziegeln, davor eine Ablage
    const z = 0.63, w = 0.22, n = b.far ? 4 : 9;
    b.quad(m.clay, v3(-w, 0.6, z), v3(w, 0.6, z), v3(w, 0.87, z), v3(-w, 0.87, z), new THREE.Color(0x2a1a12));
    for (let k = 0; k < n; k++) { const q = ((k + 0.5) / n) * Math.PI; b.within(frame(v3(Math.cos(q) * (w + 0.05), 0.68 + Math.sin(q) * (w - 0.01), z - 0.08), 0, 0, q), () => b.slab(m.clay, -0.06, 0.06, -0.38 * w, 0.38 * w, -0.14, 0.1, shade(0xc56a42, k, 0.12), { bev: 0.008, under: true })); }
    b.slab(m.marble, -0.44, 0.44, 0.5, 0.58, 0.55, 0.98, marble(21), { bev: 0.02, under: true }); for (const s of [-1, 1]) b.slab(m.marble, s * 0.34 - 0.06, s * 0.34 + 0.06, 0, 0.5, 0.6, 0.9, pick(STONE, s + 6), { bev: 0.015 });
  });
  // Tisch mit runden Broten, eingekerbt wie in Pompeji
  b.within(frame(v3(3.05, 0, 4.1), -0.2), () => {
    for (const q of [-1, 1]) b.beam(m.wood, v3(-0.62, 0.5, q * 0.13), v3(0.62, 0.5, q * 0.13), 0.24, 0.05, shade(0xc8935a, q + 5), { bevel: 0.08 });
    for (const x of [-0.45, 0.45]) for (const q of [-1, 1]) b.beam(m.wood, v3(x * 1.1, 0, q * 0.2), v3(x, 0.48, q * 0.1), 0.06, 0.06, shade(OAK, x * 9 + q), { bevel: 0.15 });
    for (const [k, [x, zz, r]] of ([[-0.43, 0.02, 0.15], [-0.1, 0.05, 0.14], [0.22, 0, 0.15], [0.48, -0.04, 0.11]] as const).entries()) b.within(frame(v3(x, 0.525, zz), k), () => { b.lathe(m.clay, [[r * 0.9, 0], [r, 0.03], [r * 0.86, 0.075], [r * 0.4, 0.1], [0.001, 0.1]], 18, () => shade(0xd08a42, k, 0.08)); if (!b.far) for (let j = 0; j < 4; j++) b.beam(m.clay, pol((j / 4) * Math.PI, r * 0.8, 0.085), pol((j / 4) * Math.PI + Math.PI, r * 0.8, 0.085), 0.01, 0.034, new THREE.Color(0xa86a30), { bevel: 0 }); });
  });
  // Brotschieber lehnt am Ofen
  t.log(v3(4.72, 0.0, 2.35), v3(4.45, 1.5, 2.62), 0.022, 0.02, { mat: m.wood, tint: shade(OAK, 9), seed: 6871, seg: 7, rings: 3 }); b.beam(m.wood, v3(4.47, 1.4, 2.6), v3(4.4, 1.78, 2.67), 0.22, 0.025, shade(0xd0a068, 4), { bevel: 0.05 });
}

function buildDecor(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a;
  // ausgediente Mühlsteine, Säcke zum Abholen, Krüge
  for (const [i, [x, z, ry, r]] of ([[1.55, 2.36, 0.15, 0.46], [2.2, 2.34, -0.1, 0.42]] as const).entries()) millstone(b, t.m.parts, frame(v3(x, r * 0.97 - 0.02, z), ry, Math.PI / 2 - 0.2), r, 6880 + i);
  for (const [i, [x, z, h]] of ([[2.85, 2.6, 0.66], [2.6, 3.05, 0.64], [2.2, 3.2, 0.62]] as const).entries()) sack(b, t.m.parts, v3(x, 0, z), h, 6890 + i * 5);
  amphora(b, m, v3(-3.1, 0, 3.0), 0.72, 6910); amphora(b, m, v3(-3.45, 0, 3.35), 0.58, 6913);
  // Kornplatz links: Garben, Körbe
  for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU, c = v3(-4.35, 0, 0.35); b.within(frame(c.add(pol(q, 0.3, 0)), q, -0.24), () => sheaf(t, 1.05, 0.15, 6920 + i * 31, { gold: true, plume: true, blades: t.hi ? 26 : 8, ties: [0.45] })); }
  for (const [i, [x, z, r]] of ([[-3.55, 0.95, 0.27], [-3.4, 0.3, 0.23], [-3.85, 1.45, 0.24]] as const).entries()) grainBasket(a, v3(x, 0, z), r, 6960 + i);
  oliveTree(b, m, v3(-4.35, 0, 2.55), 2.1, 6970);
  cypress(b, m, v3(4.35, 0, -2.5), 4.4, 6980); cypress(b, m, v3(3.75, 0, -3.7), 3.5, 6985); cypress(b, m, v3(-0.4, 0, -4.9), 3.2, 6990);
  lampStand(b, m, LAMP, 1.15);
}

const S: AntikYard = {
  key: 'muehle-1', distance: 58,
  fires: [{ at: LAMP.clone().setY(1.2), r: 0.16, h: 0.45, light: 4 }, { at: OVEN.clone().add(pol(-0.45, 0.67, 0.61)), r: 0.12, h: 0.26, light: 2, halo: false }],
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (_x, _z, c) => { c.lerp(new THREE.Color(0xd8bf92), 0.3); }, 0.95);
    paving(a.b, a.m, -1.5, 3.3, 2.1, 3.7, 0.62, 0.0, 6402, (x, z) => hash01(Math.round(x * 9) + Math.round(z * 17)) > 0.5 * (z - 2.4) / 1.3);
    buildTower(a); buildHouse(t, a); MILLS.forEach((o, i) => buildMill(a, o, i)); buildFlumes(a); buildOven(t, a); buildDecor(t, a);
    dressYard(t, R, rim, 60, 90, (x, z) => Math.hypot(x, z) < R - 0.1 && (z > 3.75 || x < -3.2 || z < -3.4) && Math.abs(x - WX) > 0.75 && Math.hypot(x - OVEN.x, z - OVEN.z) > 1 && Math.hypot(x + 3.7, z - 0.8) > 1.2 && !(x < -2.2 && z < -2.2 && z > x * -1 - 8.2));
  },
  moving: MILLS.flatMap((o, i) => [
    {
      // Rad, Welle und stehendes Zahnrad
      name: `welle${i}`, at: LOW.clone().add(o),
      build: (_t: UrzeitBuilder, a: Antik) => {
        const { b, m } = a;
        bucketWheel(b, m, WR, WW, 16, 7000 + i * 100);
        b.beam(m.wood, v3(-0.62, 0, 0), v3(GX - WX + 0.09, 0, 0), 0.13, 0.13, shade(OAK, 5), { bevel: 0.29 });
        b.within(frame(v3(GX - WX, 0, 0), 0, 0, Math.PI / 2), () => gear(b, m.wood, GR, 0.1, 24, shade(0xc08a50, 7)));
        for (const x of [-0.36, 0.36]) b.within(frame(v3(x, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.07, -0.03], [0.11, -0.03], [0.11, 0.03], [0.07, 0.03]], 14, () => new THREE.Color(BRONZE)));
      },
      move: (g: THREE.Object3D, t: number) => { g.rotation.x = t * SPIN; },
    },
    {
      // liegendes Zahnrad, Spindel, Läuferstein
      name: `stein${i}`, at: v3(AX, 0, LOW.z).add(o),
      build: (t: UrzeitBuilder, a: Antik) => {
        const { b, m } = a, y = LOW.y - GR - 0.16;
        b.within(frame(v3(0, y, 0)), () => gear(b, m.wood, HR, 0.09, 28, shade(0xb47c46, 3), true));
        b.tube(m.bronze, [v3(0, 0.03, 0), v3(0, TABLE + 0.36, 0)], [0.045], new THREE.Color(BRONZE), 9);
        b.within(frame(v3(0, TABLE + 0.14, 0)), () => millstone(b, t.m.parts, frame(v3(0, 0, 0)), STONE_R, 7050 + i));
        b.beam(m.bronze, v3(-0.13, TABLE + 0.325, 0), v3(0.13, TABLE + 0.325, 0), 0.05, 0.025, new THREE.Color(BRONZE), { bevel: 0.1 });
      },
      move: (g: THREE.Object3D, t: number) => { g.rotation.y = (-t * SPIN * GR) / HR; },
    },
  ]),
};

export const muehleModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Mühle fürs Spiel: Wasser aus der Leitung bis zum Gully, dazu rieselndes Korn und Mehl. */
export function buildMuehle(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), run = waterMaterial(anims, 1.4), fall = waterMaterial(anims, 2.4), calm = poolMaterial(anims), up = LOW.clone().add(UP);
  // Leitung bläst ins Becken, Becken läuft in die Rinne
  g.add(ribbon([v3(-2.25, 4.84, -4.62), v3(-2.235, 4.72, -4.62), v3(-2.2, 4.55, -4.62), v3(-2.16, TW.w, -4.62)], (k) => 0.13 + k * 0.1, fall));
  const tank = new THREE.Mesh(new THREE.PlaneGeometry(TW.x1 - TW.x0 - 0.3, TW.z1 - TW.z0 - 0.3).rotateX(-Math.PI / 2), calm); tank.position.set(WX, TW.w, (TW.z0 + TW.z1) / 2); tank.userData.live = true; g.add(tank);
  const y = AQ + AQUEDUCT_WATER;
  g.add(ribbon([v3(WX, TW.w + 0.004, TW.z1 - 0.3), v3(WX, TW.w - 0.02, TW.z1 - 0.14), v3(WX, y + 0.06, TW.z1 + 0.02), v3(WX, y, TW.z1 + 0.14), v3(WX, y, -2.8), v3(WX, y - 0.01, AQ_END), v3(WX, y - 0.08, AQ_END + 0.13), v3(WX, y - 0.22, AQ_END + 0.22)], 0.38, run));
  // Wasser in den Kästen: läuft mit dem Rad nach vorn unten, dann in die Rinne
  const load = (c: V, from: V[], y1: number) => { g.add(ribbon([...from, ...range(0.12, 1.95, 14).map((q) => onWheel(c, q, WR + 0.012))], WW * 0.9, fall)); const e = onWheel(c, 1.95, WR); g.add(ribbon([e, v3(e.x, lerp(e.y, y1, 0.3), e.z + 0.06), v3(e.x, y1, e.z + 0.09)], WW * 0.85, fall)); };
  load(up, [v3(WX, y - 0.2, AQ_END + 0.2)], CH_Y + 0.05);
  const z0 = up.z - 0.7, z1 = LOW.z - 0.12;
  g.add(ribbon([v3(WX, CH_Y + 0.055, z0), v3(WX, CH_Y + 0.03, (z0 + z1) / 2), v3(WX, CH_Y + 0.005, z1)], WW + 0.08, run));
  load(LOW, [v3(WX, CH_Y + 0.005, z1), v3(WX, CH_Y - 0.03, z1 + 0.07)], 0.13);
  g.add(drainWater(TAIL.map((p) => p.clone().setY(p.y + 0.02)), 0.6, run));
  const foam = ribbon([v3(WX, 0.135, LOW.z + 0.3), v3(WX, 0.13, LOW.z + 1.2), v3(WX, 0.12, LOW.z + 2.6)], 0.56, foamMaterial(anims, 1.5, 2.3, 0.56, 0.9)); foam.renderOrder = 2; foam.castShadow = false; g.add(foam);
  for (const [c, floor, n] of [[up, CH_Y + 0.06, 34], [LOW, 0.13, 34]] as const) drops(g, anims, n, 0.02, 0.8, (i, _s, s) => { const q = lerp(1.2, 2.9, hash01(i * 3 + 1)), p = onWheel(c, q, WR + 0.02, (hash01(i + 7) - 0.5) * WW).add(v3(0, -Math.sin(q) * SPIN * s, Math.cos(q) * SPIN * s)); p.y -= 4.9 * s * s; return p.y > floor ? p : null; });
  // Korn rieselt ins Auge des Läufersteins, Mehl über den Auslauf in den Kasten. Zwei versetzte Schüttungen ergeben einen Strom ohne Pause, darunter liegt je ein feiner Schleier.
  const T = 4;
  for (const [i, o] of MILLS.entries()) for (const k of [0, 1]) {
    const age = (t: number) => cycle(t, T * 2, i * 1.3) - k * T, at = (x: number, py: number, z: number) => v3(AX + x, py, LOW.z + z).add(o);
    pour(g, anims, [at(0, 1.46, 0), at(0.01, 1.32, 0.01), at(0.012, TABLE + 0.24, 0.012)], { n: 60, size: 0.012, tones: GRAIN, time: 0.35, during: T, width: 0.05, seed: 7200 + i * 10 + k, age });
    pour(g, anims, [at(0.12, TABLE + 0.09, STONE_R), at(0.12, TABLE - 0.09, STONE_R + 0.3), at(0.12, TABLE - 0.2, STONE_R + 0.35), at(0.12, 0.46, STONE_R + 0.36)], { n: 110, size: 0.011, tones: [FLOUR, 0xf6ecd8], time: 0.9, during: T, width: 0.15, seed: 7240 + i * 10 + k, age, ease: 1.4 });
  }
  const flour = waterMaterial(anims, 1.1, 0xe8dcc4), corn = waterMaterial(anims, 1.6, 0xc08a30);
  for (const o of MILLS) {
    const at = (x: number, py: number, z: number) => v3(AX + x, py, LOW.z + z).add(o);
    g.add(ribbon([at(0.12, TABLE + 0.1, STONE_R - 0.02), at(0.12, TABLE - 0.085, STONE_R + 0.29), at(0.12, TABLE - 0.12, STONE_R + 0.33), at(0.12, TABLE - 0.2, STONE_R + 0.35), at(0.12, 0.47, STONE_R + 0.36)], 0.12, flour));
    g.add(ribbon([at(0, 1.45, -0.004), at(0, 1.3, 0), at(0, TABLE + 0.25, 0.004)], 0.03, corn));
  }
  addSoftSmoke(g, daylight, anims, OVEN.clone().setY(1.7), { opacity: 0.4, size: 0.5, height: 2.2, tone: 0.95 });
  return g;
}
