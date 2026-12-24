// Werkplatz, Ausbaustufen 2–6 (s_workbench). Immer dasselbe Bild: hinten das Dach mit der Werkbank, davor in der Mitte der Amboss, links wird gebohrt
// oder gedreht, rechts brennt das Feuer. Die Maschine links wird jede Stufe besser: 2 Bogenbohrer und Polierstein, 3 Bohrgestell für Steingefäße,
// 4 Drehbank mit Fiedelbogen, 5 Wippdrehbank mit federnder Stange, 6 Tretdrehbank mit Schwungrad (nach Leonardo). Meter (Platz 2,95 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { axes, crown, stoneWall } from './antikhof';
import * as B from './bronze';
import { anvil, coalBed, stack, tool, wedgeBellows, type Tool } from './esse';
import { shavings } from './holz';
import { clayOven, daubDots, daubStripe, daubWall, flatWall, OCHRE as EARTH_RED, pot, ridgeRoll, thatch } from './jungstein';
import { hash01 } from './kit';
import { club } from './krieger';
import { chamber, cornice, gableRoof, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, steppedGable, wall, type Box } from './mittelalter';
import { ASHLAR_TONES, arcade, facade, hipRoof, PAVE_TONES, slimColumn, stringCourse, tone } from './renaissance';
import { openFire, type Kits, type Stages, type StageSpec } from './stufen';
import { barrel, frame, pick, shade, soft, TAU, v3, type V } from './teile';
import { boulder, dressYard, flatStone, seat, spear, yard } from './urzeit';
import { ANVIL, buildBench, buildDrillBow, buildDrillStand, buildHardening, buildSpindle, DRILL, DRILL_RY, FIRE, SPIN } from './werkplatz';

const { lerp, smoothstep, clamp } = THREE.MathUtils;

const R = 2.93, rim = (a: number) => 2.72 + 0.08 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 341) - 0.5) * 0.35;
const ground = ({ t }: Kits, tufts = 44) => {
  yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xe9d6b0), 0.5 * Math.exp(-Math.pow(Math.hypot(x - ANVIL.x, z - ANVIL.z) / 0.8, 2))).lerp(new THREE.Color(0xa89a8a), 0.6 * Math.exp(-Math.pow(Math.hypot(x - FIRE.x, z - FIRE.z) / 0.6, 2))); });
  dressYard(t, R, rim, 50, tufts, (x, z) => Math.hypot(x, z) > 2.4 && !(Math.abs(x) < 1.9 && z > 0));
};
/** Arbeitstakt: kräftige Züge, dazwischen kurze Pausen. */
const busy = (t: number) => smoothstep(Math.sin(t * 0.5) + 0.75, 0, 0.4);
/** Punkt im gedrehten System der Maschine links. */
const local = (at: V, ry: number, p: V) => p.clone().applyMatrix4(frame(at, ry));

// ── Stufe 2: Hütte mit Flechtwand ───────────────────
const POLISH = v3(0.2, 0.47, 1.0);
function hut(k: Kits) {
  const { t, x, b, far } = k, X = 1.95, z0 = -1.9, z1 = -0.4, ridge = 3.0, zr = -0.92, eaveF = 1.78, eaveB = 1.32, F = 0.32, K = -2.18, m = x.m;
  ground(k);
  const top = (z: number) => (z > zr ? lerp(ridge, eaveF, (z - zr) / (F - zr)) : lerp(ridge, eaveB, (zr - z) / (zr - K))) - 0.14;
  const back = flatWall(v3(X, 0, z0), v3(-X, 0, z0));
  daubWall(x, back, { s0: 0, s1: X * 2, top: top(z0), seed: 420, dado: [0.3, EARTH_RED], posts: 1.3, cell: 0.4 });
  daubWall(x, flatWall(v3(-X, 0, z0 + 0.14), v3(X, 0, z0 + 0.14)), { s0: 0, s1: X * 2, top: top(z0) + 0.1, seed: 421, footless: true, tint: 0xf8dcae, cell: 0.5 });
  for (const s of [-1, 1]) {
    const out = s > 0 ? flatWall(v3(X, 0, z1), v3(X, 0, z0)) : flatWall(v3(-X, 0, z0), v3(-X, 0, z1)), z = (q: number) => (s > 0 ? z1 - q : z0 + q);
    daubWall(x, out, { s0: 0, s1: z1 - z0, top: (q) => top(z(q)), seed: 425 + s, dado: [0.3, EARTH_RED], cell: 0.34, bare: s > 0 ? [{ s: 0.5, y: 0.8, rs: 0.28, ry: 0.24 }] : [] });
    daubWall(x, s > 0 ? flatWall(v3(X - 0.16, 0, z0), v3(X - 0.16, 0, z1)) : flatWall(v3(-X + 0.16, 0, z1), v3(-X + 0.16, 0, z0)), { s0: 0, s1: z1 - z0, top: (q) => top(s > 0 ? z0 + q : z1 - q), seed: 430 + s, footless: true, tint: 0xf8dcae, cell: 0.5 });
    b.block(m.daub, s * (X - 0.08), top(z1) / 2, z1, 0.22, top(z1), 0.2, shade(0xf4c98e, s, 0.05), 'y', 0.3);
    if (!far) { daubStripe(x, out, 0.12, z1 - z0 - 0.12, 1.12, 0.045, 0x9c4a2c, () => false, 0.05, 0.28); daubDots(x, out, 0.2, z1 - z0 - 0.2, 0.55, 0.035, 0.2, 0x7a4a2e); }
    t.log(v3(s * 1.72, -0.04, 0.08), v3(s * 1.7, 1.92, 0.08), 0.095, 0.08, { mat: t.m.wood, tint: shade(0xe6b67c, 435 + s), seed: 435 + s, seg: 14, rings: 9, ground: true, bend: 0.01, stops: far ? [] : [0.7, 0.71, 0.86, 0.87, 1.2, 1.21], paint: (y) => (y > 0.705 && y < 0.865 ? new THREE.Color(EARTH_RED) : y > 0.865 && y < 1.205 ? new THREE.Color(0xf6ead0) : null) });
  }
  t.log(v3(-2.0, 1.95, 0.08), v3(2.0, 1.95, 0.08), 0.08, 0.075, { mat: t.m.wood, tint: shade(0xc49a6a, 440), seed: 440, seg: 12, rings: 8 });
  const E = 2.12, L = E * 2;
  thatch(x, (s, q) => v3(E - L + s, lerp(eaveF, ridge, q) - 0.07 * Math.sin(Math.min(1, q) * Math.PI), lerp(F, zr, q)), { S: L, closed: false, courses: 5, run: 1.75, thick: 0.17, seed: 441, density: 0.55, cell: 0.24 });
  thatch(x, (s, q) => v3(E - s, lerp(eaveB, ridge, q) - 0.07 * Math.sin(Math.min(1, q) * Math.PI), lerp(K, zr, q)), { S: L, closed: false, courses: 6, run: 2.1, thick: 0.17, seed: 442, density: 0.4, cell: 0.3 });
  ridgeRoll(x, (q) => v3(lerp(-E - 0.1, E + 0.1, q), ridge + 0.12 + 0.08 * Math.pow(q * 2 - 1, 2), zr), v3(0, 0, 1), 0.16, 4, 443);
  buildBench(t); buildDrillStand(t); buildHardening(t);
  // Beile an der Rückwand
  for (let i = 0; i < 5; i++) club(t, v3(-1.35 + i * 0.62, 1.42, z0 + 0.2), v3(-1.0 + i * 0.62, 1.12, z0 + 0.2), i % 2 ? 1 : 2, 445 + i * 5);
  // Polierstein mit Schleifrillen, Wasserschale, Sitz
  boulder(t, v3(POLISH.x, 0.16, POLISH.z), 0.46, 0.3, 0.4, 450, { tint: 0xe0c49c }); b.within(frame(v3(POLISH.x, 0.1, POLISH.z), 0.06), () => flatStone(t, 0.42, 0.34, 0.36, shade(0xecd4a8, 4), 451));
  if (!far) for (let i = -2; i <= 2; i++) if (i) b.beam(m.stone, v3(POLISH.x + i * 0.12, 0.443, POLISH.z - 0.2), v3(POLISH.x + i * 0.12, 0.443, POLISH.z + 0.2), 0.045, 0.008, new THREE.Color(0xb99a74), { bevel: 0 });
  pot(x, 'bowl', 'cream', v3(0.86, 0.01, 0.78), 0.15, 452); seat(t, v3(0.2, 0, 0.12), 0, 0.8, 0.17, 453, [0xc78552, 0xf5e3c4, 0x8f5732]);
  for (let i = 0; i < 5; i++) spear(t, v3(-2.28 + i * 0.03, 0, -0.1 - i * 0.2), v3(-2.02, 1.55 + hash01(i) * 0.14, -0.3 - i * 0.16), 455 + i * 7);
}
const axe: NonNullable<StageSpec['moving']>[number] = {
  name: 'beil', at: POLISH, build: ({ b, x }) => { b.blob(x.m.stone, v3(0, 0, 0), 0.055, 0.032, 0.14, shade(0x7f9f98, 3), 4, 0.9, 0.01, 14, 8); b.blob(x.m.stone, v3(0, 0, 0.12), 0.06, 0.012, 0.04, shade(0xa8c4ba, 3), 5, 0.8, 0, 10, 5); },
  move: (o, t) => { o.position.z = 0.15 * Math.sin(t * 2.6) * busy(t + 5); },
};
const drill = (stone = false): NonNullable<StageSpec['moving']> => [
  { name: 'bohrer', at: local(DRILL, DRILL_RY, v3(0, SPIN.y, 0)), ry: DRILL_RY, build: ({ t, a, b }) => { buildSpindle(t); if (stone) b.lathe(b.far ? a.m.wood : a.m.bronze, [[0.028, -0.06], [0.034, 0.08], [0.02, 0.1]], 12, () => new THREE.Color(A.BRONZE)); }, move: (o, t) => { o.rotation.y = (0.22 * Math.sin(t * 4.2) * busy(t)) / SPIN.r; } },
  { name: 'bogen', at: local(DRILL, DRILL_RY, v3(0, SPIN.y + SPIN.bow, 0)), ry: DRILL_RY, build: ({ t }) => buildDrillBow(t), move: (o, t) => { o.position.x = 0.22 * Math.sin(t * 4.2) * busy(t); } },
];

// ── Stufe 3: Lehmziegelhaus mit Vordach ─────────────
const AD: B.Body = { x0: -2.0, x1: 2.0, z0: -1.98, z1: -0.42, top: 2.45 }, LOFT: B.Body = { x0: -0.35, x1: 1.85, z0: -1.9, z1: -0.72, top: 3.85 }, P3 = 0.14, OVEN = v3(1.68, 0, 0.88);
function adobe(k: Kits) {
  const { a, b, t, x, far } = k, m = a.bronze, h = (px: number, y = 1.0, w = 0.55): B.Hole => ({ x: px, y, w, h: 0.6 });
  ground(k);
  b.slab(m.stone, AD.x0 - 0.06, AD.x1 + 0.06, 0, P3, AD.z0 - 0.05, 0.12, shade(B.LIMESTONE, 1), { bev: 0.03 });
  B.wing(b, m, AD, P3, 0.26, 460, { back: { windows: [h(-1.1), h(1.1)] }, left: { windows: [h(0)] }, right: { windows: [h(0)] } });
  for (const s of ['back', 'left', 'right'] as const) B.innerWall(b, m, AD, s, P3, AD.top, 0xf6dcae, 0.3);
  b.quad(m.wood, v3(AD.x0, AD.top - 0.02, AD.z0), v3(AD.x1, AD.top - 0.02, AD.z0), v3(AD.x1, AD.top - 0.02, 0.08), v3(AD.x0, AD.top - 0.02, 0.08), new THREE.Color(0xd9b57c), 0.9);
  // Vorderer Balken auf roten Pfosten, bemaltes Band, flaches Dach
  const zf = -0.02; for (const [i, px] of [-1.86, 0, 1.86].entries()) B.post(b, m, px, zf, P3, AD.top - 0.2, 0.17, 465 + i);
  b.block(m.wood, 0, AD.top - 0.1, zf, 4.0, 0.2, 0.22, shade(B.WOOD, 3), 'x', 0.06);
  if (!far) for (let i = 0; i < 10; i++) b.beam(m.wood, v3(-1.8 + i * 0.4, AD.top + 0.04, -0.5), v3(-1.8 + i * 0.4, AD.top + 0.04, 0.24), 0.1, 0.1, shade(B.WOOD, 470 + i, 0.14), { bevel: 0.29 });
  b.block(m.plaster, 0, AD.top + 0.2, 0.05, 4.0, 0.26, 0.14, new THREE.Color(B.BLUE), 'x', 0.04); if (!far) for (let i = 0; i < 13; i++) b.within(frame(v3(-1.8 + i * 0.3, AD.top + 0.2, 0.12), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.075, 0], [0.07, 0.018], [0.035, 0.022], [0.001, 0.024]], 12, (_q, i2) => new THREE.Color(i2 > 1 ? B.OCHRE : B.CREAM)));
  for (const s of [-1, 1]) b.block(m.plaster, s * 1.94, AD.top + 0.2, (AD.z1 + 0.05) / 2, 0.12, 0.26, 0.1 - AD.z1, new THREE.Color(B.PLASTER), 'z', 0.04);
  B.clayRoof(b, m, { ...AD, z0: AD.z1 - 0.1, z1: 0.0 }, AD.top + 0.13, 475);
  B.wing(b, m, LOFT, AD.top, 0.22, 480, { front: { windows: [{ x: -0.5, y: 0.45, w: 0.55, h: 0.6 }, { x: 0.45, y: 0.45, w: 0.55, h: 0.6 }], plain: true }, left: { plain: true }, right: { windows: [{ x: 0, y: 0.45, w: 0.5, h: 0.55 }], plain: true }, back: { plain: true } }, B.OCHRE, B.BLUE);
  B.horns(b, m, v3(0.75, LOFT.top + 0.24, LOFT.z1 - 0.08), 0.6); B.flowerPot(b, m, v3(-1.45, AD.top + 0.03, -0.95), 0.16, 482, 0xd8402c);
  B.ladder(b, m, v3(-0.95, AD.top, -0.95), v3(-0.45, LOFT.top + 0.4, -1.25), v3(0.5, 0, 0.85), 0.36, 483);
  // Regal mit Gefäßen, Werkbank mit Doppelaxt
  for (const [j, y] of [0.72, 1.28].entries()) { b.block(m.wood, 0, y, AD.z0 + 0.5, 3.1, 0.07, 0.36, shade(B.WOOD_LIGHT, j), 'x', 0.04); for (let i = 0; i < (far ? 3 : 6); i++) B.jar(b, m, v3(-1.3 + i * (far ? 1.2 : 0.5) + j * 0.1, y + 0.035, AD.z0 + 0.5), 0.34 + 0.08 * hash01(i + j * 7), 485 + i + j * 7, { tone: i % 3 === 1 ? 0xf3ead8 : undefined }); }
  for (const s of [-1, 1]) b.block(m.plaster, s * 1.45, 0.66, AD.z0 + 0.5, 0.14, 1.14, 0.34, new THREE.Color(0xf0cf9c), 'y', 0.04);
  B.doubleAxe(b, m, v3(-2.2, 0, 0.12), 2.0, 0.5, 0.5);
  // Bohrgestell: Rahmen aus Kantholz, darin das Steingefäß; Gewichte an der Achse
  b.within(frame(DRILL, DRILL_RY), () => {
    const top = SPIN.y + SPIN.h + 0.06;
    for (const s of [-1, 1]) { b.block(m.wood, s * 0.66, top / 2 + 0.05, 0, 0.13, top + 0.1, 0.13, shade(B.RED, 490 + s, 0.05), 'y', 0.1); b.block(m.wood, s * 0.66, 0.07, 0, 0.16, 0.14, 0.66, shade(B.WOOD_DARK, 492 + s), 'z', 0.1); b.beam(m.wood, v3(s * 0.66, 0.12, 0.28), v3(s * 0.66, 0.55, 0.05), 0.08, 0.08, shade(B.WOOD, 494 + s), { bevel: 0.1 }); }
    b.block(m.wood, 0, top + 0.02, 0, 1.56, 0.14, 0.16, shade(B.BLUE, 496, 0.05), 'x', 0.1); b.block(m.wood, 0, 0.16, 0, 1.3, 0.1, 0.3, shade(B.WOOD, 497), 'x', 0.1);
    for (const s of [-1, 1]) { if (!far) b.beam(t.m.rope, v3(s * 0.36, top, 0), v3(s * 0.36, top - 0.2, 0), 0.02, 0.02, new THREE.Color(0xe8c890), { bevel: 0 }); b.blob(m.stone, v3(s * 0.36, top - 0.3, 0), 0.1, 0.12, 0.1, shade(0xc8b090, s), 498 + s, 0.95, 0.02, 12, 8); }
    b.lathe(a.m.marble, [[0.12, 0.2], [0.15, 0.24], [0.24, 0.38], [0.23, 0.48], [0.16, 0.53], [0.19, 0.57], [0.17, 0.575], [0.13, 0.53], [0.001, 0.5]], far ? 8 : 26, (_q, i) => shade(i > 6 ? 0xd9c4a0 : [0xf4e6cc, 0xe8d0a8][i % 2], 499, 0.03));
  });
  // Amboss aus Kalkstein mit Steinmetzarbeit; Ofen rechts
  b.within(frame(ANVIL, 0.1), () => { b.block(m.stone, 0, 0.25, 0, 0.74, 0.5, 0.6, shade(B.LIMESTONE, 501), 'y', 0.06); b.lathe(a.m.marble, [[0.18, 0.5], [0.2, 0.56], [0.12, 0.6], [0.13, 0.64], [0.21, 0.78], [0.19, 0.78], [0.001, 0.68]], far ? 8 : 22, () => shade(0xf4ead4, 5)); if (!far) { b.beam(m.wood, v3(0.27, 0.53, -0.1), v3(0.27, 0.53, 0.2), 0.035, 0.035, shade(B.WOOD, 5), { bevel: 0.2 }); b.block(m.bronze, 0.27, 0.54, -0.1, 0.16, 0.08, 0.08, new THREE.Color(B.BRONZE), 'x', 0.1); b.beam(m.bronze, v3(-0.29, 0.515, -0.12), v3(-0.25, 0.515, 0.14), 0.025, 0.02, new THREE.Color(B.BRONZE), { bevel: 0 }); } });
  b.within(frame(OVEN, -0.35), () => clayOven(x, 0.5, 505));
  for (let i = 0; i < 3; i++) B.jar(b, m, v3(2.28 - i * 0.02, 0, 0.12 - i * 0.02 + (i ? 0 : 0)).setZ(0.18 - i * 0.42).setX(2.32 - i * 0.05), 0.5 - i * 0.05, 507 + i);
}

// ── Drehbank (Stufen 4–6) ───────────────────────────
const LATHES: Record<number, { at: V; ry: number }> = { 4: { at: v3(-1.6, 0, 0.98), ry: 0.45 }, 5: { at: v3(-1.5, 0, 0.92), ry: 0 }, 6: { at: v3(-1.42, 0, 0.92), ry: 0 } }, AXIS = 0.98, CORD = 0.27;
/** Gedrechseltes Tischbein entlang Y, Länge `L`, Mitte im Ursprung. */
function leg(b: Kits['b'], mat: THREE.Material, L: number, seed: number) {
  const c = shade(0xf0c088, seed, 0.08), h = L / 2, P: Array<[number, number]> = [[0.034, -h * 0.62], [0.055, -h * 0.56], [0.034, -h * 0.5], [0.062, -h * 0.28], [0.06, -h * 0.1], [0.036, h * 0.12], [0.03, h * 0.3], [0.052, h * 0.38], [0.03, h * 0.46], [0.04, h * 0.6]];
  b.block(mat, 0, -h * 0.8, 0, 0.09, h * 0.4, 0.09, c, 'y', 0.06); b.block(mat, 0, h * 0.8, 0, 0.09, h * 0.4, 0.09, c, 'y', 0.06); b.lathe(mat, P, b.far ? 6 : 16, () => c);
}
function lathe(k: Kits, n: number) {
  const { M, b, t, a, far } = k, { m } = M, { at, ry } = LATHES[n], wood = (s: number) => shade(n === 4 ? 0xb98a58 : n === 5 ? OAK_DARK : 0xa8683c, 520 + s, 0.08), iron = new THREE.Color(0x9a9ea4);
  b.within(frame(at, ry), () => {
    for (const z of [-0.12, 0.12]) b.block(m.wood, 0, 0.72, z, 1.34, 0.12, 0.09, wood(z * 9), 'x', 0.08);
    for (const s of [-1, 1]) {
      for (const z of [-1, 1]) b.beam(m.wood, v3(s * 0.58, 0, z * 0.24), v3(s * 0.54, 0.7, z * 0.12), 0.1, 0.09, wood(s + z * 3), { bevel: 0.1 }); b.block(m.wood, s * 0.565, 0.22, 0, 0.07, 0.08, 0.42, wood(s + 7), 'z', 0.05);
      b.block(m.wood, s * 0.5, 0.94, 0, 0.13, 0.42, 0.18, wood(s + 9), 'y', 0.1); b.beam(m.iron, v3(s * 0.45, AXIS, 0), v3(s * 0.385, AXIS, 0), 0.05, 0.05, iron, { w1: 0.012, h1: 0.012, bevel: 0.2 });
    }
    // Handauflage mit Röhre (Drehmeißel)
    b.block(m.wood, 0.05, 0.92, 0.17, 0.86, 0.05, 0.05, wood(12), 'x', 0.1); for (const x of [-0.32, 0.42]) b.block(m.wood, x, 0.84, 0.17, 0.05, 0.16, 0.05, wood(13), 'y', 0);
    if (!far) { b.beam(m.wood, v3(0.12, 0.97, 0.26), v3(0.14, 0.92, 0.52), 0.035, 0.035, shade(OAK_LIGHT, 5), { bevel: 0.25 }); b.beam(m.iron, v3(0.12, 0.985, 0.06), v3(0.12, 0.97, 0.27), 0.022, 0.014, iron, { bevel: 0 }); }
  });
  shavings(t, at.clone().add(v3(0.05, 0.02, 0.08)), 0.5, far ? 0 : 46, 530, 0.7);
  // Fertige Beine lehnen am Haus
  for (let i = 0; i < 3 + n; i++) b.within(frame(v3(2.3 - (i % 2) * 0.05, 0.4, -0.45 - i * 0.14), 0.0, 0, 0.16), () => leg(b, m.wood, 0.8, 540 + i));
  // Amboss auf dem Eichenklotz, Werkstück und Hammer darauf
  anvil(b, a.m, frame(ANVIL, 0.15), 0.68, n === 4 ? 0.85 : 1, 545); if (!far) b.within(frame(ANVIL.clone().add(v3(-0.05, 0.71, 0.02)), 0.9, 0, Math.PI / 2), () => tool(b, a.m, frame(v3(0, 0, 0)), 'hammer', 0.36, 546));
}
const workpiece = (n: number, move: (o: THREE.Object3D, t: number) => void) => ({ name: 'werkstueck', at: local(LATHES[n].at, LATHES[n].ry, v3(0, AXIS, 0)), ry: LATHES[n].ry, build: ({ b, M }: Kits) => b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => leg(b, M.m.wood, 0.78, 550)), move });
/** Werkzeug an der Wand (Haken entlang X); `list` wächst mit der Stufe. */
function tools({ b, a }: Kits, x0: number, x1: number, y: number, z: number, list: Tool[]) {
  b.block(a.m.wood, (x0 + x1) / 2, y + 0.03, z, x1 - x0 + 0.2, 0.08, 0.04, shade(OAK_DARK, 560), 'x', 0.05);
  list.forEach((q, i) => tool(b, a.m, frame(v3(lerp(x0, x1, list.length > 1 ? i / (list.length - 1) : 0.5), y, z + 0.06)), q, 0.52, 561 + i));
}
function bench({ b, M }: Kits, at: V, w: number, seed: number) {
  const { m } = M, c = (s: number) => shade(OAK, seed + s, 0.08);
  b.within(frame(at), () => { b.slab(m.wood, -w / 2, w / 2, 0.76, 0.86, -0.28, 0.28, c(1), { bev: 0.015, under: true }); for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) b.block(m.wood, s * (w / 2 - 0.12), 0.38, z, 0.1, 0.76, 0.1, c(s + z * 9), 'y', 0.08); b.block(m.wood, 0, 0.24, 0, w - 0.3, 0.06, 0.4, c(8), 'x', 0); for (let i = 0; i < 4; i++) b.within(frame(v3(-w / 2 + 0.35 + i * 0.3, 0.9, 0.02), 0, Math.PI / 2, 0.1 * (i % 2)), () => leg(b, m.wood, 0.42, seed + 10 + i)); barrel(b, m.parts, v3(w / 2 - 0.4, 0.27, 0), 0.36, seed + 15); });
}
/** Gemauerte Esse mit offener Glut; Oberkante 0,7 m. */
const HEARTH = v3(1.68, 0, 0.98);
function hearth({ b, a, M, far }: Kits, mat: THREE.Material, tint: (s: number) => THREE.Color) {
  b.within(frame(HEARTH), () => {
    b.slab(mat, -0.42, 0.42, 0, 0.6, -0.38, 0.38, tint(1), { bev: 0.02 }); b.slab(M.m.stone, -0.48, 0.48, 0.6, 0.68, -0.44, 0.44, tint(2), { bev: 0.02, under: true });
    for (const s of [-1, 1]) { b.slab(M.m.stone, s * 0.4 - 0.07, s * 0.4 + 0.07, 0.68, 0.8, -0.42, 0.42, tint(4 + s), { bev: 0.02 }); } b.slab(M.m.stone, -0.33, 0.33, 0.68, 0.8, -0.42, -0.3, tint(6), { bev: 0.02 });
    coalBed(b, a.m, v3(0, 0.69, 0.02), 0.62, 0.56, 570); if (!far) b.beam(M.m.iron, v3(0.1, 0.8, 0.06), v3(0.2, 0.84, 0.66), 0.022, 0.022, new THREE.Color(0x8a8e94), { bevel: 0 });
  });
}
const glow = openFire(HEARTH.clone().add(v3(0, 0.74, 0)), 0.2, 0.55, { light: 6, seed: 41 });

// ── Stufe 4: Werkhalle mit Säulen ───────────────────
const ST = { x: 1.95, z0: -1.95, z1: 0.0, P: 0.18, H: 2.7 };
function stoa(k: Kits) {
  const { a, b, M, far } = k, m = a.m, { x: X, z0, z1, P, H } = ST, zc = (z0 + z1) / 2, D = z1 - z0;
  ground(k);
  b.slab(m.marble, -X - 0.14, X + 0.14, 0, P, z0 - 0.12, z1 + 0.16, A.marble(1), { bev: 0.03 }); b.slab(m.marble, -0.8, 0.8, 0, 0.09, z1 + 0.16, z1 + 0.4, A.marble(2), { bev: 0.02 });
  const win = { x: 0, y: 1.05, w: 0.55, h: 0.7 };
  b.within(frame(v3(0, P, z0), Math.PI), () => stoneWall(a, X * 2, H, [{ ...win, x: -1.1 }, { ...win, x: 1.1 }], 601));
  for (const s of [-1, 1]) b.within(frame(v3(s * X, P, zc - 0.2), (s * Math.PI) / 2), () => stoneWall(a, D - 0.4, H, [win], 603 + s));
  chamber(M, -X + 0.36, X - 0.36, P + 0.01, P + H, z1 - 0.4, D - 0.76, 605, { tint: 0xf6e0b4 });
  for (const s of [-1, 1]) b.slab(m.marble, s > 0 ? X - 0.38 : -X - 0.03, s > 0 ? X + 0.03 : -X + 0.38, P, P + H, z1 - 0.52, z1 - 0.38, A.marble(606 + s), { bev: 0.015 });
  for (const [i, x] of axes(X - 0.14, 4).entries()) A.column(b, m, x, z1 - 0.12, P, H, 0.14, 610 + i, 14);
  b.within(frame(v3(0, 0, zc), Math.PI / 2), () => crown(b, m, { x: 0, z: 0, hx: D / 2, hz: X, y: P + H, k: 0.5, axesX: axes(D / 2 - 0.06, 6), axesZ: axes(X - 0.06, 11), sparse: ['right'], slope: 0.6, seed: 620, tile: 0.45, relief: () => b.within(frame(v3(0, 0.6, 0.02), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.36, 0], [0.36, 0.05], [0.24, 0.1], [0.001, 0.13]], 18, () => new THREE.Color(A.GOLD))) }));
  bench(k, v3(0.15, P, -1.28), 2.5, 625); tools(k, -1.1, 1.1, 2.1, z0 + 0.4, ['hammer', 'saw', 'axe', 'tongs']);
  lathe(k, 4); hearth(k, M.m.stone, (s) => pick(QUOIN, 630 + s)); A.amphora(b, m, v3(-2.3, 0, -0.35), 0.75, 635); if (!far) A.amphora(b, m, v3(-2.22, 0, -0.85), 0.62, 636);
}

// ── Stufe 5: Schmiede aus Bruchstein ────────────────
const WS: Box = { x0: -2.12, x1: 2.12, z0: -1.95, z1: -0.12 }, H5 = 3.2, RISE5 = 1.5;
function workshop(k: Kits) {
  const { M, a, b } = k, { m } = M, W = WS.x1, zc = (WS.z0 + WS.z1) / 2, d = (WS.z1 - WS.z0) / 2, stone = (s: number) => pick(QUOIN, 650 + s);
  ground(k);
  b.slab(m.stone, -W - 0.1, W + 0.1, 0, 0.108, WS.z0 - 0.08, WS.z1 + 0.22, stone(1), { bev: 0.03 });
  // Vorn zwei gemauerte Bögen, dahinter die Werkstatt
  onFace(b, WS, 'front', 0.1, (w) => { wall(M, w, H5 - 0.1, [-1, 1].map((s) => ({ x: s, y: 0, w: 1.3, h: 2.45, arch: 'round' as const, kind: 'open' as const, T: 0.42, brick: true })), 651, { dry: true }); cornice(M, w + 0.2, H5 - 0.26, 652, true); });
  chamber(M, -W + 0.4, W - 0.4, 0.122, H5 - 0.1, WS.z1 - 0.42, 1.03, 653, { tint: 0xf6e0b4 });
  onFace(b, WS, 'back', 0, (w) => { wall(M, w, H5, [-1.1, 1.1].map((x) => ({ x, y: 1.2, w: 0.75, h: 1.15, arch: 'round' as const, kind: 'twin' as const })), 654); cornice(M, w + 0.2, H5 - 0.16, 655, true); });
  for (const f of ['left', 'right'] as const) onFace(b, WS, f, 0, (w) => { wall(M, w, H5, [{ x: 0, y: 1.2, w: 0.7, h: 1.1, arch: 'point', kind: 'window' }], 656); b.within(frame(v3(0, H5, 0)), () => steppedGable(M, d, RISE5, 4, 657, 0.42, false)); });
  for (const s of [-1, 1]) {
    quoins(M, s * W, WS.z0, s, -1, 0, H5, 658 + s, 0.6);
    // Strebepfeiler vorn an den Ecken
    const x0 = s > 0 ? W - 0.12 : -W - 0.1, x1 = x0 + 0.22;
    b.slab(m.stone, x0, x1, 0, 1.25, WS.z1 - 0.3, WS.z1 + 0.3, stone(5 + s), { bev: 0.03 }); b.slab(m.stone, x0 - 0.02, x1 + 0.02, 1.25, 1.33, WS.z1 - 0.3, WS.z1 + 0.33, stone(8 + s), { bev: 0.05, under: true }); b.slab(m.stone, x0, x1, 1.33, 2.55, WS.z1 - 0.3, WS.z1 + 0.18, stone(11 + s), { bev: 0.03 }); b.slab(m.stone, x0 - 0.02, x1 + 0.02, 2.55, 2.63, WS.z1 - 0.3, WS.z1 + 0.2, stone(14 + s), { bev: 0.05, under: true });
  }
  b.within(frame(v3(0, 0, zc)), () => gableRoof(M, { L: W - 0.4, d, y: H5 + 0.02, rise: RISE5, over: 0.26, seed: 660, w: 0.24, e: 0.24 }));
  stack(b, a.m, v3(1.2, H5 + 0.3, -1.4), 0.34, 0.28, 2.35, 665, { tones: QUOIN, soot: 0.3 });
  bench(k, v3(0.35, 0.122, -1.2), 2.4, 668); tools(k, -1.35, 1.35, 2.05, WS.z0 + 0.42, ['hammer', 'saw', 'axe', 'tongs', 'sickle', 'hammer', 'saw']);
  lathe(k, 5); hearth(k, m.rubble, (s) => (s === 1 ? new THREE.Color(0xffffff) : pick(QUOIN, 670 + s)));
  barrel(b, m.parts, v3(-2.45, 0, -0.55), 0.75, 672); shield(k, v3(0, 2.0, WS.z1 + 0.07));
  // Lager der federnden Stange, an der Decke der Werkstatt
  const L = LATHES[5].at; b.block(m.wood, L.x + CORD, (POLE.y + H5) / 2, L.z + POLE.z, 0.14, H5 - POLE.y - 0.1, 0.14, shade(OAK_DARK, 674), 'y', 0.06); b.block(m.wood, L.x + CORD, POLE.y - 0.07, L.z + POLE.z, 0.24, 0.06, 0.18, shade(OAK, 675), 'x', 0.05);
}
/** Zunftzeichen: goldenes Zahnrad um einen Hammer. */
function shield({ b, a, M }: Kits, at: V) {
  b.within(frame(at), () => { b.within(frame(v3(0, 0.62, 0), 0, Math.PI / 2), () => b.lathe(M.m.wood, [[0.001, -0.03], [0.3, -0.03], [0.3, 0.03], [0.001, 0.035]], 24, () => tone(0x2f5f9e))); for (let i = 0; i < 12; i++) { const q = (i / 12) * TAU; b.beam(M.m.gold, v3(Math.sin(q) * 0.27, 0.62 + Math.cos(q) * 0.27, 0.035), v3(Math.sin(q) * 0.35, 0.62 + Math.cos(q) * 0.35, 0.035), 0.08, 0.05, tone(0xffcf5a), { up: v3(0, 0, 1), bevel: 0 }); } tool(b, a.m, frame(v3(0, 0.82, 0.05)), 'hammer', 0.4, 675); });
}
// Wippe: Der Tritt zieht die Schnur nach unten, die federnde Stange oben holt sie zurück; die Schnur läuft um das Werkstück
const TREAD = { y: 0.4, back: -0.52 }, POLE = { z: -1.62, y: 2.28, L: 1.66 };
const press = (t: number) => 0.06 + 0.33 * (0.5 - 0.5 * Math.cos(t * 4.4)) * busy(t), dip = (t: number) => -Math.sin(press(t)) * -TREAD.back;
const wippe: NonNullable<StageSpec['moving']> = [
  workpiece(5, (o, t) => { o.rotation.x = dip(t) / 0.034; }),
  { name: 'tritt', at: LATHES[5].at.clone().add(v3(CORD, TREAD.y, TREAD.back)), build: ({ b, M }) => { b.block(M.m.wood, 0, -0.02, 0.45, 0.13, 0.035, 0.94, shade(OAK, 680), 'z', 0.05); b.block(M.m.wood, 0, -0.03, 0, 0.5, 0.05, 0.05, shade(OAK_DARK, 681), 'x', 0.1); }, move: (o, t) => { o.rotation.x = press(t); } },
  { name: 'schnur', at: LATHES[5].at.clone().add(v3(CORD, 0, 0)), build: ({ b, t }) => { b.beam(t.m.rope, v3(0, TREAD.y, 0.034), v3(0, POLE.y, 0.034), 0.016, 0.016, tone(0xf0d8a0), { bevel: 0, ends: false }); }, move: (o, t) => { o.position.y = dip(t); } },
  { name: 'stange', at: LATHES[5].at.clone().add(v3(CORD, POLE.y, POLE.z)), build: ({ b, M }) => { b.beam(M.m.wood, v3(0, 0, -0.35), v3(0, 0, POLE.L + 0.06), 0.075, 0.075, shade(0xd9a86a, 682), { w1: 0.035, h1: 0.035, bevel: 0.28 }); }, move: (o, t) => { o.rotation.x = Math.asin(clamp(-dip(t) / POLE.L, -1, 1)); } },
];

// ── Stufe 6: Werkstatt mit Bögen ────────────────────
const WR: Box = { x0: -2.02, x1: 2.02, z0: -1.98, z1: -0.15 }, G = 2.55, E = 3.95;
function atelier(k: Kits) {
  const { S, a, b, M, far } = k, { m, r } = S, W = WR.x1 - WR.x0, stone = (s: number) => pick(ASHLAR_TONES, 700 + s), P = 0.12;
  ground(k);
  b.slab(m.stone, WR.x0 - 0.12, WR.x1 + 0.12, 0, P, WR.z0 - 0.1, WR.z1 + 0.2, pick(PAVE_TONES, 1), { bev: 0.03 });
  b.within(frame(v3(0, P, WR.z1)), () => { arcade(b, r, -W / 2 + 0.01, W / 2 - 0.01, G - P, 0.3, [{ x: -0.95, r: 0.8 }, { x: 0.95, r: 0.8 }], 1.42, 705); for (const x of [-1.88, 0, 1.88]) slimColumn(S, v3(x, 0, 0.05), 2.2, 0.1, 706 + x); });
  chamber(M, WR.x0 + 0.34, WR.x1 - 0.34, P + 0.01, G, WR.z1 - 0.28, WR.z1 - WR.z0 - 0.66, 708, { tint: 0xf8e0b0 });
  const low = (x: number) => ({ x, y: 1.1, w: 0.6, h: 0.9, kind: 'arch' as const }), up = (x: number) => ({ x, y: G + 0.32, w: 0.6, h: 0.72, kind: 'grille' as const });
  onFace(b, WR, 'back', 0, (w) => { facade(S, w, E, [low(-1.1), low(1.1), up(-1.1), up(0), up(1.1)], 710); stringCourse(S, w, G - 0.02, 711); });
  for (const f of ['left', 'right'] as const) onFace(b, WR, f, 0, (w) => { facade(S, w, E, [low(0), up(0)], 713); stringCourse(S, w, G - 0.02, 714); });
  onFace(b, WR, 'front', G, (w) => { facade(S, w, E - G, [-1.15, 1.15].map((x) => ({ ...up(x), y: 0.32 })), 716); stringCourse(S, w, -0.02, 717); });
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, WR, f, E, (w) => { b.quad(m.stone, v3(-w / 2, 0, 0.03), v3(w / 2, 0, 0.03), v3(w / 2, 0.2, 0.03), v3(-w / 2, 0.2, 0.03), tone(0x4a7ecb), 1.4); b.slab(m.stone, -w / 2 - 0.1, w / 2 + 0.1, 0.2, 0.32, -0.02, 0.14, stone(f.length), { bev: 0.02, under: true }); if (!far) for (let i = 0; i < Math.round(w / 0.34); i++) b.blob(r.brass, v3(-w / 2 + 0.17 + i * 0.34, 0.1, 0.035), 0.035, 0.035, 0.012, tone(0xf2c14e), 1, 1, 0, 8, 4); });
  for (const s of [-1, 1]) for (const e of [-1, 1]) quoins({ b, m }, s * WR.x1, e < 0 ? WR.z0 : WR.z1, s, e, 0, E, 720 + s + e * 3, 0.62);
  hipRoof(S, WR, E + 0.34, 0.95, 725, 0.24); stack(b, a.m, v3(1.35, E + 0.5, -1.45), 0.28, 0.24, 1.7, 726, { tones: [0xe0a888, 0xd89a78, 0xe8b898], soot: 0.25 });
  bench(k, v3(0.15, P, -1.3), 2.6, 730); tools(k, -1.35, 1.35, 2.05, WR.z0 + 0.42, ['hammer', 'saw', 'axe', 'tongs', 'sickle', 'hammer', 'saw', 'pick', 'tongs']);
  lathe(k, 6); hearth(k, m.brick, (s) => (s === 1 ? tone(0xffffff) : stone(s))); shield(k, v3(0, G + 0.1, WR.z1 + 0.06));
  // Lager der Radwelle links an der Drehbank
  b.within(frame(LATHES[6].at), () => { b.block(m.wood, -0.92, 0.52, -0.02, 0.09, 1.04, 0.14, shade(OAK_DARK, 740), 'y', 0.08); b.block(m.wood, -0.92, 0.05, -0.02, 0.12, 0.1, 0.6, shade(OAK_DARK, 741), 'z', 0.08); });
}
// Tretdrehbank: Schwungrad und Kurbel sitzen auf der Achse des Werkstücks, die Schubstange führt zum Tritt
const WHEEL_X = -0.72, PIN = 0.1, ROD = 0.78, HINGE = v3(0, 0.1, -0.5), ARM = 0.52, spin = (t: number) => t * 3.1;
const crank = (t: number) => { const q = spin(t), y = AXIS + PIN * Math.cos(q), z = PIN * Math.sin(q), h = Math.sqrt(ROD * ROD - Math.pow(z - (HINGE.z + ARM), 2)); return { y, z, lean: Math.atan2(z - (HINGE.z + ARM), h), low: y - h }; };
const treadle: NonNullable<StageSpec['moving']> = [
  workpiece(6, (o, t) => { o.rotation.x = spin(t) % TAU; }),
  { name: 'schwungrad', at: LATHES[6].at.clone().add(v3(WHEEL_X, AXIS, 0)), build: ({ b, M, far }) => { const { m } = M, c = shade(0xb0703c, 750), I = new THREE.Color(0x9a9ea4); b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m.wood, [[0.3, -0.045], [0.4, -0.045], [0.4, 0.045], [0.3, 0.045], [0.3, -0.045]], far ? 12 : 30, () => c)); for (let i = 0; i < 6; i++) b.within(frame(v3(0, 0, 0), 0, (i / 6) * TAU), () => b.block(m.wood, 0, 0.17, 0, 0.05, 0.3, 0.06, i ? shade(0xc88a50, 751 + i) : tone(0xb8402e), 'y', 0.1)); b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m.iron, [[0.4, -0.02], [0.412, -0.02], [0.412, 0.02], [0.4, 0.02]], far ? 12 : 30, () => I)); b.block(m.iron, 0.08, 0, 0, 0.4, 0.045, 0.045, I, 'x', 0.2); b.beam(m.iron, v3(-0.09, -0.02, 0), v3(-0.09, PIN + 0.02, 0), 0.05, 0.03, I, { bevel: 0 }); b.block(m.iron, -0.12, PIN, 0, 0.09, 0.03, 0.03, I, 'x', 0.2); }, move: (o, t) => { o.rotation.x = spin(t) % TAU; } },
  { name: 'schubstange', at: LATHES[6].at.clone().add(v3(WHEEL_X - 0.135, 0, 0)), build: ({ b, M }) => { b.block(M.m.wood, 0, -ROD / 2, 0, 0.03, ROD + 0.06, 0.045, shade(OAK_LIGHT, 755), 'y', 0.05); }, move: (o, t) => { const c = crank(t); o.position.set(0, c.y, c.z); o.rotation.x = c.lean; } },
  { name: 'tritt', at: LATHES[6].at.clone().add(HINGE), build: ({ b, M }) => { b.block(M.m.wood, WHEEL_X / 2 - 0.02, 0, ARM, -WHEEL_X + 0.3, 0.035, 0.1, shade(OAK, 756), 'x', 0.05); for (const x of [WHEEL_X - 0.08, 0.05]) b.block(M.m.wood, x, 0, ARM / 2, 0.07, 0.035, ARM, shade(OAK, 757), 'z', 0.05); b.block(M.m.wood, WHEEL_X / 2, 0, 0, -WHEEL_X + 0.3, 0.04, 0.05, shade(OAK_DARK, 758), 'x', 0.1); }, move: (o, t) => { o.rotation.x = -Math.asin(clamp((crank(t).low - HINGE.y) / ARM, -1, 1)); } },
];
/** Keilbalg hinter der Esse: hebt sich langsam und drückt dann Luft in die Glut. */
const breath = (t: number) => { const c = (t % 3.2) / 3.2; return c < 0.6 ? smoothstep(c, 0, 0.6) : 1 - smoothstep(c, 0.6, 1); };
const bellows = { name: 'balg', at: v3(HEARTH.x, 0.52, HEARTH.z - 0.5), ry: Math.PI, build: ({ b, a }: Kits) => wedgeBellows(b, a.m, 0.5, 0.46, 760), move: (o: THREE.Object3D, t: number) => { o.scale.y = 0.1 + 0.24 * breath(t); } };
const bellowsStand = (k: Kits) => { const { b, a, M } = k, z = HEARTH.z - 0.5; b.block(a.m.wood, HEARTH.x, 0.5, z - 0.25, 0.48, 0.05, 0.52, shade(OAK, 761), 'z', 0.03); for (const s of [-1, 1]) b.block(a.m.wood, HEARTH.x + s * 0.18, 0.24, z - 0.42, 0.07, 0.48, 0.07, shade(OAK_DARK, 762 + s), 'y', 0.05); b.beam(M.m.iron, v3(HEARTH.x, 0.55, z - 0.02), v3(HEARTH.x, 0.72, z + 0.24), 0.06, 0.06, new THREE.Color(0x77726e), { bevel: 0.2, w1: 0.04, h1: 0.04 }); };

const spot = (at: [number, number], face: number, job: string, path: Array<[number, number]> = [[0, 2.9]]) => ({ at, face, job, path: [...path, at] });
const at4 = LATHES[4], fiddle = (t: number) => 0.2 * Math.sin(t * 3.6) * busy(t);
export const WERKPLATZ_STUFEN: Stages = {
  2: { key: 'werkplatz-2', distance: 50, build: hut, moving: [...drill(), axe], effects: openFire(FIRE.clone().setY(0.06), 0.24, 0.62, { light: 6, seed: 31 }), work: [spot([0.2, 1.85], Math.PI, 'poliert Beile')] },
  3: { key: 'werkplatz-3', distance: 52, build: adobe, moving: drill(true), effects: openFire(local(OVEN, -0.35, v3(0, 0.1, 0.36)), 0.12, 0.34, { light: 5, seed: 32, sparks: false, smoke: v3(OVEN.x, 1.0, OVEN.z) }), work: [spot([0.1, 1.9], Math.PI, 'schlägt Gefäße aus Stein')] },
  4: { key: 'werkplatz-4', distance: 54, build: stoa, effects: glow, work: [spot([0.1, 1.9], Math.PI, 'schmiedet Beschläge')], moving: [
    workpiece(4, (o, t) => { o.rotation.x = fiddle(t) / 0.034; }),
    { name: 'bogen', at: local(at4.at, at4.ry, v3(-0.26, AXIS + 0.034, 0)), ry: at4.ry + Math.PI / 2, build: ({ t }) => buildDrillBow(t), move: (o, t) => { o.position.x = -fiddle(t); } },
  ] },
  5: { key: 'werkplatz-5', distance: 56, build: (k) => { workshop(k); bellowsStand(k); }, effects: glow, moving: [...wippe, bellows], work: [spot([0.1, 1.9], Math.PI, 'schmiedet Beschläge'), spot([-1.35, 1.85], Math.PI, 'drechselt an der Wippdrehbank')] },
  6: { key: 'werkplatz-6', distance: 58, build: (k) => { atelier(k); bellowsStand(k); }, effects: glow, moving: [...treadle, bellows], work: [spot([0.1, 1.9], Math.PI, 'schmiedet Beschläge'), spot([-1.35, 1.85], Math.PI, 'drechselt an der Tretdrehbank')] },
};
