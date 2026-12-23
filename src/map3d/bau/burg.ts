// Hauptgebäude Stufe 5 (Epoche 5, k_hall): die Burg um den Ahnenbaum. Aus dem Säulenhof ist eine kleine Pfalz geworden, gebaut wie die
// Windmühle derselben Epoche: vorn ein Torhaus zwischen zwei Rundtürmen, hinten der Saalbau mit Treppengiebeln und Spitzbogenfenstern, rechts
// das Fachwerkhaus der Familie, links hinten der Bergfried, dazwischen Mauern mit Zinnen. Sie fassen den Burghof ein, in dem der Baum wächst.
// Er ist jetzt 30 m hoch: Um den Stamm steigt eine Wendeltreppe zur Plattform mit dem Baumhaus des Wächters und seiner Glocke. Ein Tretrad
// zieht den Aufzug vom Hof zur Plattform und lässt ihn wieder hinunter (gab es so an Klöstern und Domen). Ratsfeuer und Spiralsteine der
// älteren Stufen stehen noch. Türen zu allen vier Straßen. Alles in echten Metern (Platz 12 m Radius), Vorderseite +Z = Süden.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { ancestorTree, fallingLeaves, trunkAt } from './ahnenbaum';
import { antikModel, buildAntikYard, paving, type Antik, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { addCirclingDoves, addSoftSmoke } from './effekte';
import { cord, stack, stretch } from './esse';
import { cycle, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { menhir } from './langhaus';
import { BEAM, battlement, coneRoof, corbelRing, cornice, cresset, drum, gableRoof, IRONWORK, joists, mittel, OAK, OAK_DARK, OAK_LIGHT, onFace, pyramidRoof, QUOIN, quoins, railing, SHINGLE, steppedGable, timberGable, timberWall, treeShield, wall, type Box, type Gap, type Mittel } from './mittelalter';
import { barrel, BRICK_TONES, frame, GREEN, pick, pol, range, sack, shade, soft, TAU, tuft, v3, WHITE, type V } from './teile';
import { dressYard, fireEffects, fireplace, yard, type UrzeitBuilder } from './urzeit';
import { clothLine, type Sheet } from './weben';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 11.7, P = 0.5; // Hofradius, Höhe des Burghofs
const C = v3(0, 0, -1.3); // Baum
const HALL: Box & { eave: number; rise: number } = { x0: -5.2, x1: 6.3, z0: -9.7, z1: -5.6, eave: 7.4, rise: 3.9 };
const HOUSE: Box & { floor: number; eave: number; rise: number } = { x0: 5.4, x1: 9.2, z0: -5.55, z1: 3.4, floor: 3.5, eave: 6.3, rise: 3.7 };
const KEEP = { x: -7.0, z: -5.4, h: 1.8, top: 11.3 };
const GT = { x: 3.4, z: 8.0, r: 1.62, top: 6.3 }; // Tortürme
const GATE = { hx: 1.95, z0: 6.2, z1: 8.7, w: 2.5, h: 3.5, floor: 4.5, eave: 6.7, rise: 2.6 };
const WALK = 3.9, WT = 0.8; // Wehrgang: Höhe und Mauerdicke
const WEST: V[] = [v3(-8.4, 0, -3.6), v3(-9.85, 0, 0.9), v3(-7.5, 0, 5.5), v3(-4.6, 0, 7.8)], EAST: V[] = [v3(4.6, 0, 7.8), v3(7.5, 0, 5.6), v3(8.7, 0, 3.4)];
const FIRE = v3(3.55, P, 4.3), FIRE_R = 0.55;
const DECK = 11.6, DECK_R = 4.15, GAP: [number, number] = [2.5, 4.2]; // Plattform und Lücke für die Treppe
const HUT = { a: 0.8, r: 3.35, w: 2.1, d: 1.7, h: 2.05 };
const LIFT = { a: -0.86, r: 5.0, half: 0.52, jib: 14.75 };
const liftAt = pol(LIFT.a, LIFT.r, 0).add(C);
const WHEEL = v3(-6.75, P + 1.62, 2.55), WHEEL_R = 1.4, DRUM_R = 0.3;
const torch = (s: number) => v3(s * 1.98, 3.2, GT.z + 1.02);
const rim = (a: number) => 11.1 + 0.3 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 501) - 0.5) * 0.9;
const COURT: Array<[number, number]> = [[-8.4, -3.6], [-9.85, 0.9], [-7.5, 5.5], [-4.6, 7.6], [4.6, 7.6], [7.5, 5.6], [8.7, 3.4], [5.4, 3.4], [5.4, -5.6], [-5.2, -5.6], [-5.2, -3.6]];
const inside = (x: number, z: number) => { let k = false; COURT.forEach(([x0, z0], i) => { const [x1, z1] = COURT[(i + 1) % COURT.length]; if (z0 > z !== z1 > z && x < x0 + ((z - z0) / (z1 - z0)) * (x1 - x0)) k = !k; }); return k; };

// ── Aufzug ──────────────────────────────────────────
const LIFT_T = 104;
/** Höhe des Korbs über dem Hof: warten, hoch, oben warten, wieder hinunter. */
const liftY = (t: number) => track(cycle(t, LIFT_T, 30), [[0, 0], [8, 0], [48, DECK - P - 0.06], [60, DECK - P - 0.06], [98, 0], [LIFT_T, 0]]);
/** Ausschlag der Glocke: schwingt an, läutet und pendelt aus. */
const bellAngle = (t: number) => { const c = cycle(t, 46, 20); return c > 18 ? 0 : 0.62 * smoothstep(c, 0, 3) * (1 - smoothstep(c, 9, 18)) * Math.sin(c * 3.6); };
const reach = v3(liftAt.x - WHEEL.x, 0, liftAt.z - WHEEL.z).normalize(), wheelTurn = Math.atan2(reach.x, reach.z);
const ropeSide = v3(Math.cos(wheelTurn), 0, -Math.sin(wheelTurn)).multiplyScalar(-0.82);

// ── Saalbau ─────────────────────────────────────────
function buildHall(M: Mittel, a: Antik) {
  const { b, m } = M, q = HALL, cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, d = (q.z1 - q.z0) / 2, L = (q.x1 - q.x0) / 2;
  const big = (x: number): Gap => ({ x, y: 4.0, w: 1.15, h: 2.35, arch: 'point', kind: 'twin' }), small = (x: number): Gap => ({ x, y: 1.5, w: 0.66, h: 1.2, arch: 'round', brick: true });
  onFace(b, q, 'front', 0, (w) => { wall(M, w, q.eave, [...[-4.3, -2.2, -0.1, 2.0, 4.1].map(big), { x: -cx, y: P, w: 1.5, h: 2.5, arch: 'round', kind: 'door', brick: true }, ...[-4.3, -2.6, 1.5, 3.4].map(small)], 11); cornice(M, w, 3.45, 20); cornice(M, w, q.eave - 0.2, 40, true); });
  onFace(b, q, 'back', 0, (w) => {
    wall(M, w, q.eave, [...[-4.1, -2.0, 0.1, 2.2, 4.3].map(big), { x: cx, y: P, w: 1.4, h: 2.4, arch: 'round', kind: 'door', brick: true }, ...[-4.1, -2.0, 2.3, 4.3].map(small)], 12); cornice(M, w, 3.45, 60); cornice(M, w, q.eave - 0.2, 80, true);
    for (const x of [-5.15, -3.05, 3.25, 5.35]) { b.slab(m.rubble, x - 0.28, x + 0.28, 0, 3.4, -0.02, 0.42, new THREE.Color(0xffffff), { bev: 0, tile: 2.7 }); b.slab(m.rubble, x - 0.24, x + 0.24, 3.4, 5.9, -0.02, 0.24, new THREE.Color(0xffffff), { bev: 0, tile: 2.7 }); for (const [y, z, w1] of [[3.4, 0.48, 0.34], [5.9, 0.3, 0.3]] as const) b.slab(m.stone, x - w1, x + w1, y, y + 0.14, -0.02, z, pick(QUOIN, x * 7 + y), { bev: 0.04, under: true }); }
  });
  for (const f of ['left', 'right'] as const) onFace(b, q, f, 0, (w) => {
    wall(M, w, q.eave, f === 'right' ? [{ x: -0.9, y: 4.0, w: 0.9, h: 2.1, arch: 'point', kind: 'twin' }, { x: 0.9, y: 4.0, w: 0.9, h: 2.1, arch: 'point', kind: 'twin' }, { x: 0.8, y: 1.4, w: 0.66, h: 1.2, arch: 'round', brick: true }] : [{ x: -1.0, y: 4.0, w: 0.8, h: 2.1, arch: 'point', kind: 'twin' }], 13);
    b.within(frame(v3(0, q.eave, 0)), () => steppedGable(M, d, q.rise, 5, 100));
  });
  for (const [x, sx] of [[q.x0, -1], [q.x1, 1]] as const) for (const [z, sz] of [[q.z0, -1], [q.z1, 1]] as const) if (x > 0 ? sz < 0 : sz < 0) quoins(M, x, z, sx, sz, 0, q.eave, 120 + x + z);
  b.within(frame(v3(cx, 0, cz)), () => {
    gableRoof(M, { L: L - 0.42, d, y: q.eave, rise: q.rise, seed: 140, over: 0.32 });
    // Gauben mit Fachwerk auf der Hofseite
    for (const [i, x] of [-3.4, 0.2, 3.6].entries()) b.within(frame(v3(x, q.eave + 0.78, d - 0.42)), () => {
      timberWall(M, 1.15, 0.95, [{ x: 0, y: 0.2, w: 0.5, h: 0.58 }], 160 + i * 9);
      for (const s of [-1, 1]) { const e = [v3(s * 0.57, 0, 0), v3(s * 0.57, 0.95, -0.55), v3(s * 0.57, 0.95, 0)]; b.tri(m.plaster, ...(s > 0 ? e : [e[0], e[2], e[1]]) as [V, V, V], new THREE.Color(0xf3dfba)); }
      b.within(frame(v3(0, 0.95, 0)), () => timberGable(M, 0.57, 0.72, 170 + i, false));
      b.within(frame(v3(0, 0.95, -0.55), Math.PI / 2), () => gableRoof(M, { L: 0.75, d: 0.57, y: 0, rise: 0.72, seed: 180 + i * 20, over: 0.16, boards: [-1], e: 0.24, w: 0.26 }));
    });
  });
  // Kamine am First
  for (const x of [-3.0, 4.4]) stack(b, { ...a.m, marble: m.stone }, v3(x, q.eave + 1.6, cz - 1.0), 0.36, 0.33, 3.5, 190 + x, { tones: BRICK_TONES, soot: 0.35 });
  steps(M, v3(0, 0, q.z0), Math.PI, 1.9, 200);
}
/** Kleine Treppe vom Boden zu einer Tür in Hofhöhe. */
function steps({ b, m }: Mittel, at: V, ry: number, w: number, seed: number) {
  b.within(frame(at, ry), () => { for (let i = 0; i < 3; i++) for (let k = 0; k < (b.far ? 1 : 3); k++) { const n = b.far ? 1 : 3; b.slab(m.stone, lerp(-w / 2, w / 2, k / n) + 0.004, lerp(-w / 2, w / 2, (k + 1) / n) - 0.004, 0, P - i * 0.165 - 0.01, 0.0 + i * 0.3, 0.32 + i * 0.3, pick(QUOIN, seed + i * 3 + k), { bev: 0.025 }); } });
}

// ── Fachwerkhaus ────────────────────────────────────
function buildHouse(M: Mittel) {
  const { b, m } = M, q = HOUSE, J = 0.24, U: Box = { x0: q.x0 - J, x1: q.x1 + J, z0: q.z0, z1: q.z1 + J }, cx = (q.x0 + q.x1) / 2, H = q.eave - q.floor, d = (U.x1 - U.x0) / 2;
  const low = (x: number): Gap => ({ x, y: 1.25, w: 0.7, h: 1.25, arch: 'round', brick: true }), zc = (q.z0 + q.z1) / 2, door = C.z - zc;
  onFace(b, q, 'right', 0, (w) => wall(M, w, q.floor, [{ x: -door, y: P, w: 1.35, h: 2.35, arch: 'round', kind: 'door', brick: true }, ...[-3.4, -1.75, 1.95, 3.5].map(low)], 21));
  onFace(b, q, 'left', 0, (w) => wall(M, w, q.floor, [{ x: door, y: P, w: 1.2, h: 2.2, arch: 'round', kind: 'door', brick: true }, ...[-1.9, 1.7, 3.4].map(low)], 22));
  onFace(b, q, 'front', 0, (w) => wall(M, w, q.floor, [low(0.95)], 23));
  onFace(b, q, 'back', 0, (w) => wall(M, w, q.floor, [low(-0.6)], 24));
  for (const [sx, sz] of [[1, 1], [1, -1]] as const) quoins(M, q.x1, sz > 0 ? q.z1 : q.z0, sx, sz, 0, q.floor - 0.2, 220 + sz);
  for (const f of ['left', 'right', 'front'] as const) onFace(b, q, f, 0, (w) => joists(M, w, q.floor - 0.09, J, 230));
  b.slab(m.wood, U.x0, U.x1, q.floor - 0.02, q.floor + 0.1, U.z0, U.z1, shade(BEAM, 3), { bev: 0, under: true });
  const win = (x: number, flowers?: number) => ({ x, y: 1.0, w: 0.8, h: 1.15, shutters: true, flowers });
  onFace(b, U, 'right', q.floor + 0.1, (w) => timberWall(M, w, H - 0.1, [win(-3.1, 0xe0503a), win(-1.05), win(1.05, 0xf2b8c8), win(3.1, 0xe0503a)], 240));
  onFace(b, U, 'left', q.floor + 0.1, (w) => timberWall(M, w, H - 0.1, [win(-2.9), win(-0.4, 0xe0503a), win(2.2, 0xf2b8c8)], 260));
  onFace(b, U, 'front', q.floor + 0.1, (w) => timberWall(M, w, H - 0.1, [win(-0.95, 0xe0503a), win(0.95, 0xe0503a)], 280));
  onFace(b, U, 'back', q.floor + 0.1, (w) => timberWall(M, w, H - 0.1, [win(-0.7)], 290));
  for (const f of ['front', 'back'] as const) onFace(b, U, f, q.eave, () => timberGable(M, d, q.rise, 300));
  b.within(frame(v3(cx, 0, (U.z0 + U.z1) / 2), Math.PI / 2), () => gableRoof(M, { L: (U.z1 - U.z0) / 2 + 0.26, d, y: q.eave, rise: q.rise, seed: 320, over: 0.34, boards: [-1, 1] }));
  steps(M, v3(q.x1, 0, C.z), Math.PI / 2, 1.8, 340);
  hood(M, v3(q.x1, 3.0, C.z), Math.PI / 2, 1.9, 345);
}
/** Vordach aus Schindeln auf zwei Streben über einer Tür. */
function hood(M: Mittel, at: V, ry: number, w: number, seed: number) {
  const { b, m } = M;
  b.within(frame(at, ry), () => {
    b.within(frame(v3(0, 0, 0.45), Math.PI / 2), () => gableRoof(M, { L: 0.5, d: w / 2, y: 0, rise: 0.62, seed, over: 0.12, tones: SHINGLE, mat: m.wood, boards: [-1], ridge: false, e: 0.2, w: 0.16 }));
    for (const s of [-1, 1]) { b.beam(m.wood, v3((s * w) / 2 - s * 0.1, 0.02, 0), v3((s * w) / 2 - s * 0.1, 0.02, 0.92), 0.1, 0.1, shade(BEAM, seed + s)); b.beam(m.wood, v3((s * w) / 2 - s * 0.1, -0.62, 0.02), v3((s * w) / 2 - s * 0.1, -0.02, 0.72), 0.09, 0.09, shade(BEAM, seed + s + 5)); }
  });
}

// ── Bergfried ───────────────────────────────────────
function buildKeep(M: Mittel) {
  const { b, m } = M, { h, top } = KEEP, q: Box = { x0: -h, x1: h, z0: -h, z1: h }, O = h + 0.26, twin = (y: number): Gap => ({ x: 0, y, w: 1.0, h: 1.9, arch: 'round', kind: 'twin' }), slit = (x: number, y: number): Gap => ({ x, y, w: 0.18, h: 1.0, kind: 'slit' });
  b.within(frame(v3(KEEP.x, 0, KEEP.z)), () => {
    onFace(b, q, 'front', 0, (w) => wall(M, w, top + 0.44, [twin(8.6), { x: 0.3, y: P, w: 0.95, h: 2.05, arch: 'round', kind: 'door', brick: true }, slit(-0.5, 4.6), slit(0.5, 6.6)], 31));
    onFace(b, q, 'left', 0, (w) => wall(M, w, top + 0.44, [twin(8.6), slit(0.4, 2.6), slit(-0.4, 4.8), slit(0.4, 6.8)], 32));
    onFace(b, q, 'back', 0, (w) => wall(M, w, top + 0.44, [twin(8.6), slit(0.2, 3.2), slit(0.2, 6.2)], 33));
    onFace(b, q, 'right', 0, (w) => wall(M, w, top + 0.44, [twin(8.6)], 34));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (sx < 0 || sz > 0) quoins(M, sx * h, sz * h, sx, sz, 0, top, 350 + sx * 7 + sz * 13);
    for (const f of ['front', 'left', 'back', 'right'] as const) onFace(b, q, f, 0, (w) => {
      cornice(M, w, 8.0, 370, true);
      for (let i = 0; i < (b.far ? 0 : 7); i++) { const x = lerp(-w / 2 + 0.12, w / 2 - 0.12, i / 6); b.slab(m.stone, x - 0.11, x + 0.11, top + 0.02, top + 0.42, -0.02, 0.28, pick(QUOIN, 380 + i), { bev: 0, under: true }); b.slab(m.stone, x - 0.11, x + 0.11, top - 0.32, top + 0.02, -0.02, 0.15, pick(QUOIN, 390 + i), { bev: 0, under: true }); }
    });
    b.slab(m.stone, -O - 0.06, O + 0.06, top + 0.4, top + 0.58, -O - 0.06, O + 0.06, new THREE.Color(QUOIN[1]), { bev: 0.04, under: true });
    const y = top + 0.58, e = O - 0.17;
    for (const [p, r] of [[v3(-O, y, e), v3(O, y, e)], [v3(O, y, -e), v3(-O, y, -e)]]) battlement(M, p, r, 400 + p.z);
    for (const [p, r] of [[v3(e, y, e - 0.17), v3(e, y, -e + 0.17)], [v3(-e, y, -e + 0.17), v3(-e, y, e - 0.17)]]) battlement(M, p, r, 420 + p.x);
    // Türmerstube
    const S = 1.18, s: Box = { x0: -S, x1: S, z0: -S, z1: S };
    for (const f of ['front', 'left', 'back', 'right'] as const) onFace(b, s, f, y, (w) => timberWall(M, w, 1.95, [{ x: 0, y: 1.02, w: 0.7, h: 0.66 }], 430 + f.length, { field: 0.8 }));
    b.within(frame(v3(0, y + 1.95, 0)), () => pyramidRoof(M, S + 0.36, 3.3, 450));
  });
}

// ── Torhaus und Türme ───────────────────────────────
function buildGate(M: Mittel, a: Antik) {
  const { b, m } = M, g = GATE, q: Box = { x0: -g.hx, x1: g.hx, z0: g.z0, z1: g.z1 }, T = g.z1 - g.z0;
  for (const s of [-1, 1]) b.within(frame(v3(s * GT.x, 0, GT.z)), () => {
    const flare = (y: number) => GT.r + 0.34 * Math.pow(1 - Math.min(1, y / 1.6), 2), O = GT.r + 0.24, y = GT.top;
    drum(M, flare, 0, y, [{ a: s * 0.5, y: 2.2, w: 0.18, h: 1.05 }, { a: s * 1.5, y: 3.4, w: 0.18, h: 1.05 }, { a: -s * 0.25, y: 4.5, w: 0.18, h: 1.0 }], 41 + s);
    corbelRing(M, GT.r, 0.2, y - 0.5, 0.5, 460 + s);
    drum(M, () => O, y + 0.1, y + 1.55, range(0, 1, 7).slice(0, 7).map((k) => ({ a: (k - 0.5) * TAU + 0.45, y: y + 0.5, w: 0.4, h: 0.72 })), 43 + s);
    b.lathe(m.stone, [[O - 0.02, y + 1.42], [O + 0.09, y + 1.46], [O + 0.11, y + 1.6], [O - 0.05, y + 1.62]], 28, (q0) => pick(QUOIN, 470 + Math.floor(q0 * 2)));
    b.within(frame(v3(0, y + 1.56, 0)), () => coneRoof(M, O + 0.24, 3.9, 480 + s * 40));
  });
  // Tordurchfahrt mit offenen Flügeln und hochgezogenem Fallgatter
  const gate: Gap = { x: 0, y: P, w: g.w, h: g.h, arch: 'round', kind: 'open' };
  onFace(b, q, 'front', 0, (w) => wall(M, w, g.floor, [{ ...gate, T }], 51));
  onFace(b, q, 'back', 0, (w) => wall(M, w, g.floor, [{ ...gate, T: 0.2, brick: true }], 52));
  for (const s of [-1, 1]) {
    b.within(frame(v3(s * (g.w / 2 - 0.06), P + 0.04, g.z1 - 0.75), s * 1.5), () => {
      for (let i = 0; i < (b.far ? 1 : 5); i++) { const n = b.far ? 1 : 5, x0 = (i * 1.15) / n, x1 = ((i + 1) * 1.15) / n, u = s > 0 ? [x0, x1] : [-x1, -x0]; b.slab(m.wood, u[0] + 0.004, u[1] - 0.004, 0, 2.15 + 0.95 * Math.sqrt(1 - Math.pow(1 - (x0 + x1) / 2.3, 2)), -0.035, 0.035, shade(GREEN, 500 + i, 0.1), { bev: 0, tile: 0.9 }); }
      if (!b.far) for (const y of [0.5, 1.7]) for (const z of [-0.045, 0.045]) b.block(m.iron, s * 0.57, y, z, 1.1, 0.1, 0.02, new THREE.Color(IRONWORK), 'x', 0);
    });
  }
  const iron = new THREE.Color(0x77716c), pz = g.z1 - 0.42;
  for (let i = -3; i <= 3; i++) { const x = i * 0.36, y0 = P + 2.95; b.beam(m.iron, v3(x, y0 - 0.2, pz), v3(x, y0 + 0.05, pz), 0.012, 0.012, iron, { w1: 0.07, h1: 0.07, bevel: 0 }); b.block(m.iron, x, y0 + 0.42, pz, 0.07, 0.76, 0.07, iron, 'y', 0); }
  for (const y of [3.12]) b.block(m.iron, 0, P + y, pz, 2.4, 0.07, 0.05, iron, 'x', 0);
  // Torstube aus Fachwerk, vorn auf Kragsteinen, darunter das Wappen
  const J = 0.42, U: Box = { x0: -g.hx + 0.1, x1: g.hx - 0.1, z0: g.z0 - 0.1, z1: g.z1 + J }, H = g.eave - g.floor, d = (U.x1 - U.x0) / 2;
  onFace(b, q, 'front', 0, () => { for (const x of [-1.6, -0.95, 0.95, 1.6]) { b.slab(m.stone, x - 0.13, x + 0.13, g.floor - 0.34, g.floor, -0.02, J, pick(QUOIN, 520 + x), { bev: 0.03, under: true }); b.slab(m.stone, x - 0.13, x + 0.13, g.floor - 0.66, g.floor - 0.34, -0.02, J * 0.5, pick(QUOIN, 525 + x), { bev: 0.03, under: true }); } });
  b.slab(m.wood, U.x0, U.x1, g.floor, g.floor + 0.14, U.z0, U.z1, shade(BEAM, 5), { bev: 0, under: true });
  onFace(b, U, 'front', g.floor + 0.14, (w) => timberWall(M, w, H - 0.14, [-1.1, 0, 1.1].map((x) => ({ x, y: 0.85, w: 0.66, h: 0.86, flowers: 0xe0503a })), 530, { field: 0.8 }));
  onFace(b, U, 'back', g.floor + 0.14, (w) => timberWall(M, w, H - 0.14, [-0.8, 0.8].map((x) => ({ x, y: 0.8, w: 0.7, h: 0.95, shutters: true })), 540));
  for (const f of ['left', 'right'] as const) onFace(b, U, f, g.floor + 0.14, (w) => timberWall(M, w, H - 0.14, [], 550, { field: 1.4 }));
  for (const f of ['front', 'back'] as const) onFace(b, U, f, g.eave, () => timberGable(M, d, g.rise, 560, f === 'back'));
  b.within(frame(v3(0, 0, (U.z0 + U.z1) / 2), Math.PI / 2), () => gableRoof(M, { L: (U.z1 - U.z0) / 2 + 0.26, d, y: g.eave, rise: g.rise, seed: 570, over: 0.2, boards: [-1, 1] }));
  b.within(frame(v3(0, g.eave + 0.98, U.z1 + 0.09)), () => treeShield(M, 1.1, 0x2f7a4a, 3));
  for (const s of [-1, 1]) { const p = torch(s); b.within(frame(v3(p.x, p.y, p.z - 0.42 + 0.02)), () => cresset(M)); }
  // Rampe vom Weg in den Hof
  const z0 = g.z1 - 0.02, z1 = 11.35, n = b.far ? 3 : 7;
  for (let i = 0; i < n; i++) for (let k = 0; k < (b.far ? 1 : 4); k++) {
    const K = b.far ? 1 : 4, za = lerp(z0, z1, i / n), zb = lerp(z0, z1, (i + 1) / n) - 0.012, W = 1.28, y = (z: number) => lerp(P, 0.03, (z - z0) / (z1 - z0)), cut = (j: number) => (j === 0 || j === K ? lerp(-W, W, j / K) : lerp(-W, W, j / K) + (hash01(i * 9 + j) - 0.5) * 0.3), xa = cut(k) + 0.006, xb = cut(k + 1) - 0.006, c = pick([0xe0cda8, 0xd2bd96, 0xe8d8b6, 0xc8b48e], i * 7 + k);
    b.quad(a.m.marble, v3(xa, y(zb), zb), v3(xb, y(zb), zb), v3(xb, y(za), za), v3(xa, y(za), za), c, 1.6, [i, k]);
    b.quad(a.m.marble, v3(xa, y(zb) - 0.1, zb), v3(xb, y(zb) - 0.1, zb), v3(xb, y(zb), zb), v3(xa, y(zb), zb), c.clone().multiplyScalar(0.8), 1.6);
  }
  for (const s of [-1, 1]) for (let i = 0; i < (b.far ? 1 : 4); i++) { const K = b.far ? 1 : 4, y = (k: number) => lerp(P + 0.16, 0.12, k); b.beam(m.stone, v3(s * 1.42, y(i / K) - 0.12, lerp(9.5, z1, i / K)), v3(s * 1.42, y((i + 1) / K) - 0.12, lerp(9.5, z1, (i + 1) / K) - 0.01), 0.26, 0.4, pick(QUOIN, 590 + i + s), { bevel: 0.14 }); }
  paving(b, { ...a.m }, -1.24, 1.24, g.z0 - 0.4, g.z1, 0.7, P + 0.008, 600);
}

// ── Mauern ──────────────────────────────────────────
function buildCurtain(M: Mittel, pts: V[], seed: number, door = -1) {
  const { b, m } = M, dir = (i: number) => pts[i + 1].clone().sub(pts[i]).normalize(), n = pts.length - 1;
  // Außen- und Innenkante mit Gehrung an den Knicken; außen liegt links der Laufrichtung bzw. weg vom Hof
  const off = (i: number, s: number) => { const e = dir(Math.max(0, i - 1)), f = dir(Math.min(n - 1, i)), nr = (d: V) => { const q = v3(-d.z, 0, d.x); return q.dot(v3(pts[1].x, 0, pts[1].z)) < 0 ? q.negate() : q; }, u = nr(e).add(nr(f)).normalize(); return pts[i].clone().addScaledVector(u, (s * WT) / 2 / u.dot(nr(f))); };
  for (let i = 0; i < n; i++) {
    const o0 = off(i, 1), o1 = off(i + 1, 1), i0 = off(i, -1), i1 = off(i + 1, -1);
    const side = (p: V, q: V, fn: (w: number) => void) => { const mid = p.clone().lerp(q, 0.5), d = q.clone().sub(p); b.within(frame(mid, Math.atan2(-d.z, d.x)), () => fn(d.length())); };
    // Blick nach außen: von rechts nach links gegen den Uhrzeigersinn (von oben)
    const ccw = o0.clone().cross(o1).y > 0, [a, c] = ccw ? [o0, o1] : [o1, o0], [e, f] = ccw ? [i1, i0] : [i0, i1], gate = i === door;
    side(a, c, (w) => { wall(M, w, WALK, gate ? [{ x: 0, y: P, w: 1.5, h: 2.5, arch: 'round', kind: 'door', brick: true }] : [{ x: 0, y: 1.9, w: 0.18, h: 1.0, kind: 'slit' }], seed + i); cornice(M, w, WALK - 0.12, seed + i * 9, true); });
    side(e, f, (w) => wall(M, w, WALK, gate ? [{ x: 0, y: P, w: 1.5, h: 2.5, arch: 'round', kind: 'door', brick: true }] : [], seed + i + 4));
    // Wehrgang: Platten auf der Mauer, innen Bohlen auf Kragbalken
    b.quad(m.stone, ...(ccw ? [i1, i0, o0, o1] : [i0, i1, o1, o0]).map((p) => p.clone().setY(WALK + 0.02)) as [V, V, V, V], new THREE.Color(0xd8c6a0), 1.2);
    const d = i1.clone().sub(i0), L = d.length(), inw = i0.clone().sub(o0).projectOnVector(v3(-d.z, 0, d.x)).normalize(), k = b.far ? 1 : Math.round(L / 0.95);
    const deck = [i0, i1, i1.clone().addScaledVector(inw, 0.62), i0.clone().addScaledVector(inw, 0.62)].map((p) => p.clone().setY(WALK + 0.03));
    b.beam(m.wood, deck[0].clone().lerp(deck[3], 0.5), deck[1].clone().lerp(deck[2], 0.5), 0.62, 0.07, shade(OAK_LIGHT, seed + i), { bevel: 0, up: v3(0, 1, 0) });
    if (!b.far) for (let j = 0; j <= k; j++) { const p = i0.clone().lerp(i1, (j + 0.02) / (k + 0.04)); b.beam(m.wood, p.clone().setY(WALK - 0.08), p.clone().addScaledVector(inw, 0.66).setY(WALK - 0.08), 0.12, 0.13, shade(BEAM, seed + j), { bevel: 0 }); b.beam(m.wood, p.clone().setY(WALK - 0.7), p.clone().addScaledVector(inw, 0.55).setY(WALK - 0.12), 0.1, 0.1, shade(BEAM, seed + j + 9), { bevel: 0 }); }
    railing(M, range(0, 1, Math.max(1, Math.round(L / 1.15))).map((q) => deck[3].clone().lerp(deck[2], q)), seed + i * 7, 0.92);
    const inset = (p: V, q: V) => p.clone().lerp(q, 0.17 / WT).setY(WALK + 0.02);
    battlement(M, inset(o0, i0), inset(o1, i1), seed + i * 11, 0.32);
  }
}
/** Holztreppe auf den Wehrgang, an der Mauer entlang. */
function wallStair({ b, m }: Mittel, p: V, q: V, w: number, seed: number) {
  const n = b.far ? 7 : 17, d = q.clone().sub(p).setY(0).normalize(), side = v3(d.z, 0, -d.x);
  for (let i = 0; i < n; i++) { const e = p.clone().lerp(q, (i + 0.5) / n); b.beam(m.wood, e.clone().addScaledVector(side, -w / 2), e.clone().addScaledVector(side, w / 2), 0.29, 0.05, shade(OAK_LIGHT, seed + i), { bevel: 0, up: v3(0, 1, 0) }); }
  for (const s of [-1, 1]) b.beam(m.wood, p.clone().addScaledVector(side, (s * w) / 2).add(v3(0, -0.08, 0)), q.clone().addScaledVector(side, (s * w) / 2).add(v3(0, -0.08, 0)), 0.07, 0.24, shade(OAK, seed + s), { bevel: 0 });
}

// ── Baum: Treppe, Plattform, Baumhaus ───────────────
function buildTreeWorks(M: Mittel) {
  const { b, m } = M, up = v3(0, 1, 0), at = (a: number, r: number, y: number) => { const t = trunkAt(5, y); return v3(t.x + Math.sin(a) * r, y, t.z + Math.cos(a) * r); }, skin = (y: number) => trunkAt(5, y).r;
  // Wendeltreppe: anderthalb Umläufe vom Hof bis zur Plattform
  const N = b.far ? 27 : 74, A0 = GAP[1] - 1.5 * TAU, out = 3.42, foot = (k: number) => ({ a: lerp(A0, GAP[1], k), y: lerp(P, DECK, k) }), rail: V[] = [];
  for (let i = 0; i < N; i++) {
    const { a, y } = foot((i + 1) / N), w = (1.5 * TAU * out) / N;
    b.beam(m.wood, at(a - (0.75 * TAU) / N, skin(y) * 0.9, y - 0.035), at(a - (0.75 * TAU) / N, out, y - 0.035), w * 0.68, 0.07, shade(OAK_LIGHT, 700 + i, 0.14), { w1: w * 1.12, up, bevel: 0 });
    if (i % (b.far ? 6 : 4) === 2 && y > 1.6) b.beam(m.wood, at(a, skin(y - 1.1) * 0.95, y - 1.15), at(a, out - 0.25, y - 0.16), 0.12, 0.13, shade(BEAM, 720 + i), { bevel: b.far ? 0 : 0.12 });
    if (!b.far || i % 3 === 0) { const e = at(a, out - 0.03, y); if (i % 2 === 0 || b.far) rail.push(e); }
    if (i) { const p = foot(i / N), q = foot((i + 1) / N); b.beam(m.wood, at(p.a, out, p.y - 0.12), at(q.a, out, q.y - 0.12), 0.07, 0.24, shade(OAK, 740 + i), { bevel: 0, ends: false }); }
  }
  railing(M, rail, 760, 0.95);
  // Plattform wie die Galerie der Mühle: Bohlen auf Balken, Streben zum Stamm
  const arc = TAU - (GAP[1] - GAP[0]), a0 = GAP[1], n = b.far ? 14 : 62, r0 = skin(DECK) * 0.94;
  for (let i = 0; i < n; i++) {
    const p = a0 + (arc * i) / n + 0.003, q = a0 + (arc * (i + 1)) / n - 0.003, E = DECK_R + (b.far ? 0 : (hash01(i) - 0.5) * 0.07), c = shade([OAK_LIGHT, OAK, 0xc9b08c][i % 3], i, 0.12), v = [at(p, r0, DECK), at(p, E, DECK), at(q, E, DECK), at(q, r0, DECK)], w = v.map((e) => e.clone().setY(DECK - 0.08)), uv = [hash01(i) * 3, hash01(i + 1)];
    b.quad(m.wood, v[1], v[2], v[3], v[0], c, 0.9, uv); b.quad(m.wood, w[2], w[1], w[0], w[3], c, 0.9, uv, [0.65, 0.55]); b.quad(m.wood, w[1], w[2], v[2], v[1], c, 0.9, uv);
  }
  const K = b.far ? 8 : 12;
  for (let i = 0; i <= K; i++) {
    const a = a0 + (arc * i) / K, y = DECK - 2.0;
    b.beam(m.wood, at(a, r0, DECK - 0.19), at(a, DECK_R + 0.1, DECK - 0.19), 0.17, 0.22, shade(OAK_DARK, 780 + i));
    b.beam(m.wood, at(a, skin(y) * 0.96, y), at(a, DECK_R - 0.4, DECK - 0.3), 0.16, 0.18, shade(OAK, 790 + i));
    if (i < K) { const q = a0 + (arc * (i + 1)) / K; b.beam(m.wood, at(a, DECK_R - 0.45, DECK - 0.38), at(q, DECK_R - 0.45, DECK - 0.38), 0.16, 0.18, shade(OAK_DARK, 800 + i), { bevel: 0 }); }
  }
  // Geländer mit Öffnung am Aufzug, vor dem Baumhaus endet es
  const wrap = (a: number) => ((a % TAU) + TAU) % TAU, L = wrap(LIFT.a), H = wrap(HUT.a), hw = 0.32, lw = 0.17, rr = DECK_R - 0.08, span = (p: number, q: number) => railing(M, range(p, q, Math.max(1, Math.round((q - p) / (b.far ? 0.5 : 0.25)))).map((a) => at(a, rr, DECK)), 820 + p * 9);
  span(a0 + 0.12, L - lw); span(L + lw, H - hw + TAU); span(H + hw + TAU, GAP[0] + TAU);
  railing(M, [at(GAP[0], rr, DECK), at(GAP[0], (rr + r0) / 2, DECK), at(GAP[0], r0 + 0.25, DECK)], 850);
  // Baumhaus: Stube des Wächters mit Fachwerk, Schindeldach und Glockentürmchen
  const f = at(HUT.a, HUT.r, DECK), q: Box = { x0: -HUT.w / 2, x1: HUT.w / 2, z0: -HUT.d / 2, z1: HUT.d / 2 };
  b.within(frame(f, HUT.a), () => {
    onFace(b, q, 'front', 0, (w) => timberWall(M, w, HUT.h, [{ x: 0, y: 0.92, w: 0.86, h: 0.8, shutters: true, flowers: 0xe0503a }], 860, { field: 0.7 }));
    onFace(b, q, 'left', 0, (w) => timberWall(M, w, HUT.h, [{ x: 0.1, y: 0.95, w: 0.55, h: 0.75 }], 864));
    onFace(b, q, 'right', 0, (w) => timberWall(M, w, HUT.h, [{ x: -0.1, y: 0.95, w: 0.55, h: 0.75 }], 868));
    onFace(b, q, 'back', 0, (w) => { timberWall(M, w, HUT.h, [], 872); b.slab(m.wood, -0.36, 0.36, 0.05, 1.75, 0, 0.09, shade(GREEN, 4), { bev: 0 }); });
    b.slab(m.wood, q.x0, q.x1, -0.1, 0.02, q.z0, q.z1 + 0.05, shade(OAK, 7), { bev: 0, under: true });
    for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.8, -0.1, HUT.d / 2 - 0.1), v3(s * 0.62, -1.75, -HUT.d / 2 - 0.35), 0.15, 0.15, shade(BEAM, 880 + s));
    b.within(frame(v3(0, HUT.h, 0)), () => pyramidRoof(M, HUT.w / 2 + 0.2, 1.6, 890, { mat: m.wood, tones: SHINGLE, e: 0.2, w: 0.17 }));
    // Glockentürmchen auf der Spitze
    b.within(frame(v3(0, HUT.h + 1.36, 0)), () => {
      for (const x of [-0.36, 0.36]) for (const z of [-0.36, 0.36]) b.beam(m.wood, v3(x, 0, z), v3(x, 1.12, z), 0.1, 0.1, shade(BEAM, x * 9 + z * 5), { bevel: 0 });
      b.slab(m.wood, -0.44, 0.44, 0, 0.1, -0.44, 0.44, shade(OAK, 2), { bev: 0, under: true });
      b.block(m.wood, 0, 1.06, 0, 0.8, 0.12, 0.12, shade(OAK_DARK, 3), 'x', 0);
      for (const s of [-1, 1]) b.block(m.wood, 0, 1.08, s * 0.36, 0.82, 0.1, 0.1, shade(BEAM, s), 'x', 0);
      b.within(frame(v3(0, 1.12, 0)), () => pyramidRoof(M, 0.56, 0.95, 940, { mat: m.wood, tones: SHINGLE, e: 0.17, w: 0.15 }));
      b.beam(m.iron, v3(0, 2.0, 0), v3(0, 2.75, 0), 0.05, 0.05, new THREE.Color(IRONWORK), { bevel: 0 });
      b.blob(m.gold, v3(0, 2.32, 0), 0.1, 0.1, 0.1, new THREE.Color(0xe8b545), 1, 1, 0, 10, 6);
      if (!b.far) for (const [p, r, h1] of [[-0.3, 0.12, 0.05], [0.12, 0.42, 0.24]] as const) b.beam(m.gold, v3(p, 2.6, 0), v3(r, 2.6, 0), 0.02, 0.06, new THREE.Color(0xe8b545), { h1, bevel: 0 });
    });
  });
  // Galgen des Aufzugs mit kleinem Dach über der Rolle
  b.within(frame(at(LIFT.a, 0, DECK).setY(0), LIFT.a), () => {
    const y = LIFT.jib, post = DECK_R - 0.25;
    for (const s of [-1, 1]) {
      const x = s * (LIFT.half + 0.2);
      b.beam(m.wood, v3(x, DECK - 0.4, post), v3(x, y, post), 0.16, 0.16, shade(BEAM, 960 + s));
      b.beam(m.wood, v3(x, y + 0.06, post - 0.9), v3(x, y + 0.06, LIFT.r + 0.62), 0.15, 0.17, shade(OAK, 962 + s));
      b.beam(m.wood, v3(x, y - 0.95, post), v3(x, y, post + 0.95), 0.12, 0.12, shade(BEAM, 964 + s));
      b.beam(m.wood, v3(x, y, post - 0.8), v3(x, DECK, post - 1.45), 0.13, 0.13, shade(BEAM, 966 + s));
    }
    b.beam(m.wood, v3(-0.78, y + 0.06, LIFT.r), v3(0.78, y + 0.06, LIFT.r), 0.1, 0.12, shade(OAK_DARK, 970), { bevel: 0 });
    b.within(frame(v3(0, y + 0.2, (post + LIFT.r) / 2 + 0.1), Math.PI / 2), () => gableRoof(M, { L: 1.15, d: 0.8, y: 0, rise: 0.62, seed: 975, over: 0.16, tones: SHINGLE, mat: m.wood, boards: [-1, 1], ridge: false, e: 0.2, w: 0.17 }));
  });
}

// ── Hof ─────────────────────────────────────────────
function buildCourt(M: Mittel, a: Antik, t: UrzeitBuilder) {
  const { b, m } = M;
  COURT.forEach((p, i) => { const q = COURT[(i + 1) % COURT.length]; for (const e of [[C.x, C.z], q, p]) b.vertex(m.rubble, v3(e[0], P - 0.03, e[1]), v3(0, 1, 0), e[0], e[1], new THREE.Color(0xb7a07c)); });
  const spread = Math.hypot(WHEEL.x, WHEEL.z);
  paving(b, a.m, -9.7, 7.7, -5.6, 6.0, 0.78, P, 640, (x, z) => inside(x, z) && Math.hypot(x - C.x, z - C.z) > 3.35 && spread > 0 && Math.hypot(x - FIRE.x, z - FIRE.z) > 0.75);
  // Baumscheibe: Erde, Moos und eine niedrige Einfassung
  b.grid(b.far ? m.stone : a.bronze.stone, range(0, TAU, b.far ? 14 : 40), [0.001, 0.6, 1], (q, k) => ({ p: pol(q, k * 3.5, P + 0.02 + 0.16 * (1 - k)).add(C), uv: [q * 2, k * 3], c: shade(0x9a7850, Math.floor(q * 5), 0.1).lerp(new THREE.Color(0x7f9a4e), 0.55 * soft(q * 4 + 9, k * 6 + 9, 44)) }), { closed: true, flip: true });
  for (let i = 0, n = b.far ? 14 : 40; i < n; i++) { const q = (i / n) * TAU; b.within(frame(pol(q, 3.5, P).add(C), q), () => b.slab(m.stone, (-Math.PI * 3.42) / n, (Math.PI * 3.42) / n, -0.1, 0.15, -0.14, 0.14, pick(QUOIN, 660 + i), { bev: 0.03 })); }
  if (!b.far) for (let i = 0; i < 26; i++) { const p = pol(hash01(i) * TAU, 2.7 + hash01(i + 5) * 0.6, 0).add(C); b.within(frame(v3(0, P + 0.03, 0)), () => tuft(b, m.parts, p.x, p.z, 0.2 + hash01(i + 9) * 0.14, i * 7, [undefined, 0xf2b8c8, 0xfaf4e4, 0x8a8ce8][i % 4])); }
  t.b.within(frame(C), () => ancestorTree(t, 5, a.m.gold));
  // Gestell des Tretrads
  b.within(frame(v3(WHEEL.x, 0, WHEEL.z), wheelTurn), () => {
    for (const x of [0.66, -0.62, -1.08]) for (const s of x < -1 || x > 0 || x < -0.5 ? [-1, 1] : []) b.beam(m.wood, v3(x, P, s * 0.95), v3(x, WHEEL.y + 0.05, s * 0.06), 0.15, 0.15, shade(BEAM, 670 + x * 9 + s));
    for (const x of [0.66, -1.08]) { b.beam(m.wood, v3(x, P + 0.08, -1.15), v3(x, P + 0.08, 1.15), 0.18, 0.16, shade(OAK_DARK, 680 + x)); b.block(m.wood, x, WHEEL.y - 0.1, 0, 0.2, 0.22, 0.34, shade(OAK, 684), 'y', 0.1); }
  });
  // Vorräte, die mit dem Aufzug nach oben sollen, Bänke am Ratsfeuer
  for (const [i, [x, z, h]] of ([[-6.55, 4.75, 0.95], [-5.75, 5.35, 0.9], [4.75, -4.9, 1.0], [3.95, -5.05, 0.9]] as const).entries()) barrel(b, m.parts, v3(x, P, z), h, 690 + i);
  for (const [i, [x, z]] of ([[-5.05, 5.75], [-4.55, 5.5], [-4.5, -4.75]] as const).entries()) sack(b, m.parts, v3(x, P, z), 0.72, 694 + i);
  for (const q of [0.4, 1.75, 3.1]) b.within(frame(pol(q, 1.32, 0).add(FIRE), q), () => { b.slab(m.wood, -0.62, 0.62, 0.36, 0.44, -0.17, 0.17, shade(OAK, q * 9), { bev: 0.02, under: true, tile: 0.9 }); for (const s of [-1, 1]) b.slab(m.wood, s * 0.44 - 0.05, s * 0.44 + 0.05, 0, 0.36, -0.14, 0.14, shade(OAK_DARK, q + s), { bev: 0, tile: 0.9 }); });
  wallStair(M, v3(-7.55, P, -2.95), v3(-8.35, WALK, 0.55), 0.8, 698);
}

function buildWheel(M: Mittel) {
  const { b, m } = M, n = b.far ? 10 : 24, x0 = -0.42, x1 = 0.42, p = (k: number, r: number, x: number) => v3(x, Math.cos((k / n) * TAU) * r, Math.sin((k / n) * TAU) * r);
  for (let k = 0; k < n; k++) {
    for (const x of [x0, x1]) b.beam(m.wood, p(k - 0.02, WHEEL_R, x), p(k + 1.02, WHEEL_R, x), 0.1, 0.17, shade(OAK, k + x * 9, 0.1), { up: p(k + 0.5, 1, 0), bevel: 0, ends: false });
    b.beam(m.wood, p(k + 0.5, WHEEL_R - 0.03, x0), p(k + 0.5, WHEEL_R - 0.03, x1), b.far ? 0.8 : 0.3, 0.045, shade(OAK_LIGHT, k + 40, 0.12), { up: p(k + 0.5, 1, 0), bevel: 0 });
  }
  for (const x of [x0, x1]) for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const a = (k / 3) * Math.PI, d = v3(0, Math.cos(a), Math.sin(a)), e = v3(0, -d.z, d.y); b.beam(m.wood, d.clone().multiplyScalar(-WHEEL_R + 0.05).addScaledVector(e, s * 0.13).setX(x), d.clone().multiplyScalar(WHEEL_R - 0.05).addScaledVector(e, s * 0.13).setX(x), 0.075, 0.09, shade(OAK, 60 + k + s), { up: v3(1, 0, 0), bevel: 0 }); }
  b.beam(m.wood, v3(-1.2, 0, 0), v3(0.8, 0, 0), 0.2, 0.2, shade(OAK_DARK, 3), { bevel: 0.29 });
  b.within(frame(v3(-0.82, 0, 0), 0, 0, Math.PI / 2), () => {
    b.lathe(m.wood, [[0.1, -0.24], [DRUM_R + 0.13, -0.24], [DRUM_R + 0.13, -0.18], [DRUM_R, -0.18], [DRUM_R, 0.18], [DRUM_R + 0.13, 0.18], [DRUM_R + 0.13, 0.24], [0.1, 0.24]], 18, () => shade(OAK, 5));
    if (!b.far) for (let k = 0; k < 7; k++) b.lathe(m.stone, [[DRUM_R, -0.16 + k * 0.045], [DRUM_R + 0.028, -0.14 + k * 0.045], [DRUM_R, -0.118 + k * 0.045]], 16, () => new THREE.Color(0xe8c890));
  });
}
function buildCage(M: Mittel) {
  const { b, m } = M, h = LIFT.half, c = (i: number) => shade(OAK_LIGHT, 80 + i, 0.12);
  for (let i = 0; i < (b.far ? 1 : 5); i++) { const n = b.far ? 1 : 5; b.slab(m.wood, lerp(-h, h, i / n) + 0.004, lerp(-h, h, (i + 1) / n) - 0.004, 0.0, 0.06, -h, h, c(i), { bev: 0, under: true, tile: 0.9 }); }
  for (const s of [-1, 1]) b.block(m.wood, 0, -0.05, s * h * 0.7, h * 2, 0.1, 0.1, shade(OAK_DARK, s), 'x', 0);
  for (const x of [-h, h]) for (const z of [-h, h]) { b.block(m.wood, x, 0.55, z, 0.075, 1.1, 0.075, shade(GREEN, x + z, 0.08), 'y', 0); b.beam(m.stone, v3(x, 1.08, z), v3(0, 2.25, 0), 0.03, 0.03, new THREE.Color(0xe8c890), { bevel: 0 }); }
  // Brüstung an drei Seiten, zum Baum hin offen
  for (const y of [0.5, 1.04]) { b.block(m.wood, 0, y, h, h * 2, 0.07, 0.06, new THREE.Color(WHITE), 'x', 0); for (const s of [-1, 1]) b.block(m.wood, s * h, y, 0, 0.06, 0.07, h * 2, new THREE.Color(WHITE), 'z', 0); }
  b.within(frame(v3(0, 2.25, 0), 0, Math.PI / 2), () => b.lathe(m.iron, [[0.05, -0.02], [0.09, -0.02], [0.09, 0.02], [0.05, 0.02]], 10, () => new THREE.Color(IRONWORK)));
}
function buildSheave({ b, m }: Mittel) {
  b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.07], [0.27, -0.07], [0.27, -0.045], [0.22, 0], [0.27, 0.045], [0.27, 0.07], [0.001, 0.07]], 20, (q) => shade(OAK, Math.floor(q * 3), 0.16)));
}
function buildBell({ b, m }: Mittel) {
  b.lathe(b.far ? m.wood : m.gold, [[0.001, -0.1], [0.09, -0.12], [0.15, -0.2], [0.18, -0.42], [0.24, -0.58], [0.29, -0.66], [0.26, -0.66], [0.15, -0.4], [0.001, -0.3]], 20, () => new THREE.Color(0xd9a04c));
  b.block(m.wood, 0, -0.03, 0, 0.34, 0.12, 0.12, shade(OAK_DARK, 2), 'x', 0);
  b.beam(m.iron, v3(0, -0.3, 0), v3(0, -0.72, 0), 0.025, 0.025, new THREE.Color(IRONWORK), { bevel: 0 }); b.blob(m.iron, v3(0, -0.72, 0), 0.055, 0.055, 0.055, new THREE.Color(IRONWORK), 1, 1, 0, 8, 5);
}

const bellAt = (() => { const t = trunkAt(5, DECK); return pol(HUT.a, HUT.r, DECK + HUT.h + 1.36 + 1.0).add(C).add(v3(t.x, 0, t.z)); })();
const spec = (kit: BauKit): AntikYard => ({
  key: 'halle-5', distance: 100,
  fires: [-1, 1].map((s) => ({ at: torch(s), r: 0.13, h: 0.5, light: 5 })),
  flags: [
    ...[-1, 1].map((s) => ({ at: v3(s * GT.x, GT.top + 4.6, GT.z), top: 2.5, len: 1.7, h: 0.62, dir: s as 1 | -1, color: s < 0 ? 0x2f7a4a : 0xc8452c })),
    { at: v3(KEEP.x, KEEP.top + 4.9, KEEP.z), top: 2.6, len: 2.1, h: 0.8, dir: -1 as const, color: 0x2f7a4a },
  ],
  moving: [
    { name: 'rad', at: WHEEL, ry: wheelTurn, build: (_t, a) => buildWheel(mittel(kit, a)), move: (o, t) => { o.rotation.x = -liftY(t) / DRUM_R; } },
    { name: 'korb', at: v3(liftAt.x, P + 0.12, liftAt.z), ry: LIFT.a, build: (_t, a) => buildCage(mittel(kit, a)), move: (o, t) => { o.position.y = liftY(t); } },
    { name: 'rolle', at: v3(liftAt.x, LIFT.jib + 0.06, liftAt.z), ry: wheelTurn, build: (_t, a) => buildSheave(mittel(kit, a)), move: (o, t) => { o.rotation.x = -liftY(t) / 0.22; } },
    { name: 'glocke', at: bellAt, ry: HUT.a, build: (_t, a) => buildBell(mittel(kit, a)), move: (o, t) => { o.rotation.x = bellAngle(t); } },
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const M = mittel(kit, a);
    yard(t, R, rim, (x, z) => 0.8 + 0.2 * smoothstep(Math.hypot(x, z), 9, 10.6), 0.6);
    buildCourt(M, a, t); buildHall(M, a); buildHouse(M); buildKeep(M); buildGate(M, a);
    buildCurtain(M, WEST, 61, 0); buildCurtain(M, EAST, 71);
    t.b.within(frame(C), () => buildTreeWorks(M));
    const w = WEST[0].clone().lerp(WEST[1], 0.5), wd = WEST[1].clone().sub(WEST[0]), wa = Math.atan2(-wd.z, wd.x) + Math.PI, wo = v3(Math.sin(wa), 0, Math.cos(wa)).multiplyScalar(WT / 2);
    steps(M, w.clone().add(wo), wa, 1.9, 350); hood(M, w.clone().add(wo).setY(3.15), wa, 2.0, 355); hood(M, v3(0, 3.0, HALL.z0), Math.PI, 2.0, 358);
    t.b.within(frame(v3(0, P, 0)), () => fireplace(t, v3(FIRE.x, 0, FIRE.z), FIRE_R, 1200, 20));
    menhir(t, a.x, v3(-6.9, 0, 8.55), 2.4, 0.76, 1450, 0.4); menhir(t, a.x, v3(6.9, 0, 8.55), 2.2, 0.8, 1463, -0.4);
    dressYard(t, R, rim, 60, 110, (x, z) => Math.hypot(x, z) > 9.9 && Math.abs(x) > 1.8 && Math.abs(z - C.z) > 1.4 && !(x < -4.8 && z < -3.4 && Math.hypot(x, z) < 11.7) && !inside(x * 0.94, z * 0.94));
  },
});

export const burgModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9); Höhe = Burghof. */
export const BURG_WORK: WorkSpot[] = [
  { at: [-4.95, 3.7], y: P, face: 2.55, job: 'belädt den Aufzug zur Plattform am Baum', path: [[0, 11.2], [0, 5.3], [-3.6, 4.3], [-4.95, 3.7]] },
  { at: [1.95, 10.55], y: 0.05, face: 0, job: 'hält Wache vor dem Burgtor', path: [[2.2, 11.4], [1.95, 10.55]] },
  { at: [2.3, 3.4], y: P, face: 0.95, job: 'hütet das Ratsfeuer', path: [[0, 11.2], [0, 5.3], [2.3, 3.4]] },
];

/** Burg fürs Spiel: Ratsfeuer, Feuerkörbe, Banner, Seile des Aufzugs, Rauch, Tauben und fallende Blätter kommen als Effekte dazu. */
export function buildBurg(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  fireEffects(g, daylight, anims, FIRE, FIRE_R, 1200, { intensity: 8, range: 11 });
  // Seil: vom Tretrad über die Rolle zum Korb
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), long = cord(g, mat, 0.03), short = cord(g, mat, 0.03), sheave = v3(liftAt.x, LIFT.jib + 0.06, liftAt.z), hub = WHEEL.clone().add(ropeSide), line = sheave.clone().sub(hub).normalize(), lift = reach.clone().multiplyScalar(-line.y).setY(line.clone().dot(reach));
  stretch(long, hub.clone().addScaledVector(lift, DRUM_R + 0.02), sheave.clone().addScaledVector(lift, 0.23));
  const hang = (t: number) => stretch(short, v3(liftAt.x, P + 0.12 + 2.33 + liftY(t), liftAt.z), sheave.clone().add(v3(0, -0.2, 0)));
  hang(0); anims.push(hang);
  const sheets: Sheet[] = [-1, 1].map((s) => ({ at: v3(s * GT.x, 5.55, GT.z + GT.r + 0.1), ry: 0, w: 0.95, h: 2.7, color: s < 0 ? 0x2f7a4a : 0xc8452c, trim: 0xf2d27a, seed: 5 + s, wind: 0.6, tree: 0xf2d27a }));
  clothLine(g, kit, anims, sheets);
  for (const x of [-3.0, 4.4]) addSoftSmoke(g, daylight, anims, v3(x, HALL.eave + 5.4, (HALL.z0 + HALL.z1) / 2 - 1.0), { opacity: 0.4, size: 0.8, height: 3.6, tone: 0.8 });
  addCirclingDoves(g, daylight, anims, { centerX: 0, centerY: 15.5, centerZ: C.z, radiusX: 9.5, radiusZ: 9.5, count: 7, seed: 4 });
  const leaves = new THREE.Group();
  leaves.position.copy(C); g.add(leaves);
  fallingLeaves(leaves, anims, { r: 7.5, from: 21, to: P + 0.1, n: 18, size: 0.22 });
  return g;
}
