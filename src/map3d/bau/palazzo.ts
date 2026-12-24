// Hauptgebäude Stufe 6 (Epoche 6, k_hall): der Palazzo um den Ahnenbaum. Die Burg ist noch da und umgebaut: Unten stehen ihr Bruchstein,
// die beiden Tortürme, der Bergfried und die Hofmauer, darüber hat die Renaissance neu gebaut. Der Bergfried ist jetzt Uhrturm mit
// Glockenstube und Kuppel, die Tortürme tragen Kupferkuppeln, das Torhaus hat Säulen, Balkon und Giebel, aus Saal und Fachwerkhaus sind
// Flügel mit Backstein, Kreuzfenstern und Pfannendächern geworden, aus dem Wehrgang Terrassen über einem Arkadenhof.
// Der Baum ist 36 m hoch. Wendeltreppe und Plattform sind geblieben, das Baumhaus ist ein Pavillon, in den Ästen hängen Laternen. Statt des
// Tretrads trägt ein großes Rad zwei Körbe an einem Seil: Fährt der eine hoch, kommt der andere herunter (Hebezeuge mit Gegengewicht und
// Zahnrädern baute Brunelleschi für den Dom von Florenz). Ratsfeuer und Spiralsteine stehen noch. Türen zu allen vier Straßen.
// Alles in echten Metern (Platz 12 m Radius), Vorderseite +Z = Süden. Gemeinsame Teile der Epoche: `renaissance.ts`.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { ancestorTree, fallingLeaves, trunkAt } from './ahnenbaum';
import { antikModel, buildAntikYard, paving, type Antik, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { spiralStair, treeDeck, trunkPoint } from './baumwerk';
import { addCirclingDoves, addLampGlow, addSoftSmoke } from './effekte';
import { cord, stack, stretch, swarm } from './esse';
import { cycle, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcSlab, gear } from './kultur';
import { menhir } from './langhaus';
import { BEAM, cresset, drum, onFace, quoins, treeShield, wall, type Box, type Gap } from './mittelalter';
import {
  arcade, atOpening, ball, balustrade, BLUE, boxTree, BRASS, buildClockFace, CORNICE_H, dome, domeLantern, facade, GOLD, hedge, hipRidge, hipRoof, NIGHT, opening, pantiles, PAVE_TONES, pilaster, renaissance, renMaterials,
  ring, roundWall, rustica, SANDSTONE, SLATE_TONES, slimColumn, star, starCornice, stringCourse, tone, turned, type Bay, type Ren, type RenMaterials,
} from './renaissance';
import { barrel, BRICK_TILE, frame, OAK, OAK_DARK, OAK_LIGHT, PartBin, pick, pol, range, sack, shade, soft, TAU, tuft, v3, type Opening, type V } from './teile';
import { fireEffects, fireplace, type UrzeitBuilder } from './urzeit';
import { clothLine, type Sheet } from './weben';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const P = 0.5, G = 4.2, U = 7.9, E = U + CORNICE_H; // Hof, Decke des Erdgeschosses, Unterkante Hauptgesims, Traufe
const C = v3(0, 0, -1.3); // Baum
const HALL: Box = { x0: -5.2, x1: 6.3, z0: -9.7, z1: -5.6 }, HOUSE: Box = { x0: 5.4, x1: 9.2, z0: -5.6, z1: 3.4 };
const LOGGIA = 1.7; // Tiefe der Arkadengänge
const KEEP = { x: -7.0, z: -5.4, h: 1.8, top: 8.1, s: 1.62, clock: 11.9, bell: 1.3 };
const GT = { x: 3.4, z: 8.0, r: 1.62, up: 1.56 }; // Tortürme
const GATE = { hx: 1.95, z0: 6.2, z1: 8.7, w: 2.2, h: 3.3, out: 9.75 };
const WT = 0.8, WALK = 1.9; // Hofmauer, Abstand der Arkaden von der Mauermitte
const WEST: V[] = [v3(-8.4, 0, -3.6), v3(-9.85, 0, 0.9), v3(-7.5, 0, 5.5), v3(-4.6, 0, 7.8)], EAST: V[] = [v3(4.6, 0, 7.8), v3(7.5, 0, 5.6), v3(8.7, 0, 3.4)];
const FIRE = v3(3.1, P, 3.95), FIRE_R = 0.55;
const DECK = 11.6, DECK_R = 4.6, GAP: [number, number] = [2.5, 4.2]; // Plattform und Lücke für die Treppe
const HUT = { a: 0.8, r: 3.72, R: 1.02, h: 2.25 };
const LIFT = { a: -0.9, r: 5.3, half: 0.5, wheel: 0.82, y: 15.3 };
const liftAt = pol(LIFT.a, LIFT.r, 0).add(C), along = v3(Math.cos(LIFT.a), 0, -Math.sin(LIFT.a));
const CLOCK = { y: 10.3, k: 1.22 };
const torch = (s: number) => v3(s * 2.02, 3.0, GT.z + 1.0);
const COURT: Array<[number, number]> = [[-8.4, -3.6], [-9.85, 0.9], [-7.5, 5.5], [-4.6, 7.6], [4.6, 7.6], [7.5, 5.6], [8.7, 3.4], [5.4, 3.4], [5.4, -5.6], [-5.2, -5.6], [-5.2, -3.6]];
const inside = (x: number, z: number) => { let k = false; COURT.forEach(([x0, z0], i) => { const [x1, z1] = COURT[(i + 1) % COURT.length]; if (z0 > z !== z1 > z && x < x0 + ((z - z0) / (z1 - z0)) * (x1 - x0)) k = !k; }); return k; };
const inBox = (q: Box, x: number, z: number, e = 0) => x > q.x0 - e && x < q.x1 + e && z > q.z0 - e && z < q.z1 + e;
const built = (x: number, z: number) => inside(x, z) || inBox(HALL, x, z) || inBox(HOUSE, x, z) || (Math.abs(x - KEEP.x) < KEEP.h && Math.abs(z - KEEP.z) < KEEP.h) || (Math.abs(x) < GATE.hx && z > 5 && z < GATE.out) || [-1, 1].some((s) => Math.hypot(x - s * GT.x, z - GT.z) < GT.r);

// ── Abläufe ─────────────────────────────────────────
const LIFT_T = 92, TOP = DECK - P - 0.06;
/** Höhe des ersten Korbs über dem Hof; der zweite hängt am selben Seil und fährt genau gegengleich. */
const liftY = (t: number) => track(cycle(t, LIFT_T, 24), [[0, 0], [10, 0], [46, TOP], [56, TOP], [LIFT_T, 0]]);
/** Der große Zeiger läuft in zwei Minuten einmal herum, zur vollen Stunde läutet die Glocke. */
const HOUR = 120, minute = (t: number) => (-t / HOUR) * TAU, hour = (t: number) => (-t / HOUR / 12) * TAU - TAU / 6;
const bellAngle = (t: number) => { const c = cycle(t, HOUR); return c > 20 ? 0 : 0.62 * smoothstep(c, 0, 3) * (1 - smoothstep(c, 11, 20)) * Math.sin(c * 3.6); };

// ── Flügel ──────────────────────────────────────────
const xs = (w: number, n: number, off = 0) => range(-w / 2, w / 2, n * 2).filter((_, i) => i % 2).map((x) => x + off);
/** Obergeschoss einer Seite: Backstein, Kreuzfenster mit wechselnder Verdachung, Pilaster dazwischen, Sternenfries. */
function noble(M: Ren, w: number, at: number[], seed: number, o: { pil?: number[]; plain?: boolean } = {}) {
  M.b.within(frame(v3(0, G, 0)), () => {
    facade(M, w, U - G, at.map((x, i): Bay => ({ x, y: 0.95, w: 1.0, h: 1.75, kind: 'cross', top: o.plain ? 'flat' : i % 2 ? 'seg' : 'tri' })), seed);
    stringCourse(M, w, 0.62, seed + 3, 0.1, 0.13);
    for (const [i, x] of (o.pil ?? []).entries()) pilaster(M, x, 0.02, U - G, 0.4, seed + i);
  });
  stringCourse(M, w, G - 0.2, seed + 1);
  starCornice(M, w, U, seed + 2, { corner: 0.3 });
}
/** Zwischen den Fenstern und an den Enden. */
const between = (w: number, at: number[]) => [-w / 2 + 0.24, ...at.slice(1).map((x, i) => (x + at[i]) / 2), w / 2 - 0.24];
/** Arkadenreihe zum Hof, Ursprung am Hofboden; Säulen zwischen den Bögen, blaue Medaillons in den Zwickeln. */
function court(M: Ren, w: number, at: number[], r: number, seed: number) {
  const { b, r: m } = M, h = G - P - 0.2, spring = 2.35, T = 0.26;
  arcade(b, m, 0.015 - w / 2, w / 2 - 0.015, h, T, at.map((x) => ({ x, r })), spring, seed);
  at.slice(1).forEach((x, i) => {
    const c = (x + at[i]) / 2;
    slimColumn(M, v3(c, 0, -T / 2), spring, 0.12, seed + i);
    b.within(frame(v3(c, spring + 0.68, 0.008)), () => { ring(b, m.stone, 0.001, 0.17, 0.006, 16, () => tone(BLUE)); if (!b.far) ring(b, m.brass, 0.165, 0.2, 0.012, 16, () => tone(GOLD)); star(b, m.brass, 0.13, 8, tone(GOLD), 0.42, 0.2, 0.01); });
  });
  stringCourse(M, w, h, seed + 5, 0.12, 0.2);
}
/** Gang hinter den Arkaden: Decke mit Balken, Laternen. */
function vault({ b, m }: Ren, x0: number, x1: number, z0: number, z1: number, y: number, seed: number) {
  b.quad(m.wood, v3(x0, y, z0), v3(x1, y, z0), v3(x1, y, z1), v3(x0, y, z1), shade(OAK_LIGHT, seed), 0.9, [0, 0], [0.8, 0.8]);
  const long = x1 - x0 > z1 - z0, n = b.far ? 0 : Math.round((long ? x1 - x0 : z1 - z0) / 0.9);
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; b.block(m.wood, long ? lerp(x0, x1, k) : (x0 + x1) / 2, y - 0.08, long ? (z0 + z1) / 2 : lerp(z0, z1, k), long ? 0.14 : x1 - x0, 0.16, long ? z1 - z0 : 0.14, shade(BEAM, seed + i), long ? 'z' : 'x', 0); }
}

const CHIMNEY = [0xe8b088, 0xdc9c74, 0xf0c49c, 0xd48e68];
function buildHall(M: Ren, a: Antik) {
  const { b, m } = M, q = HALL, cx = (q.x0 + q.x1) / 2, low = (x: number): Bay => ({ x, y: 1.5, w: 0.8, h: 1.0, kind: 'grille' }), door = (x: number): Bay => ({ x, y: P, w: 1.4, h: 2.6, kind: 'leaf' });
  // Rückseite zur Nordstraße
  onFace(b, q, 'back', 0, (w) => {
    const up = xs(w, 5), bays = [door(cx), ...[-4.55, -2.6, 2.45, 4.45].map(low)];
    facade(M, w, G, bays, 1, { mat: 'stone', tint: 0xd9c096 }); rustica(M, w, 0.35, G - 0.2, bays, 100); b.slab(m.stone, -w / 2 - 0.05, w / 2 + 0.05, 0, 0.36, -0.02, 0.13, tone(0xe0c898), { bev: b.far ? 0 : 0.03 });
    noble(M, w, up, 2, { pil: between(w, up) });
  });
  for (const f of ['left', 'right'] as const) onFace(b, q, f, 0, (w) => {
    const bays = f === 'right' ? [low(-0.95), low(0.95)] : [low(1.3)];
    facade(M, w, G, bays, 3, { mat: 'stone', tint: 0xd9c096 }); rustica(M, w, 0.35, G - 0.2, bays, 130 + w);
    noble(M, w, f === 'right' ? [-0.95, 0.95] : [1.25], 5, { pil: f === 'right' ? [-w / 2 + 0.24, w / 2 - 0.24] : [w / 2 - 0.24] });
  });
  // Hofseite: Arkaden, dahinter die alte Saalwand
  const w = HOUSE.x0 - q.x0, mid = (HOUSE.x0 + q.x0) / 2, axes = xs(7 * 1.45, 7);
  b.within(frame(v3(mid, P, q.z1)), () => court(M, w, axes, 0.57, 30));
  b.within(frame(v3(mid, 0, q.z1 - LOGGIA)), () => facade(M, w, G, [{ ...door(-mid), y: P }, ...[-3.0, 1.45 * 2, -1.45 * 2].slice(1).map((x): Bay => ({ x, y: 1.35, w: 1.0, h: 1.6, kind: 'cross' }))], 6, { mat: 'plaster', tint: 0xf9e4bc }));
  for (const [x, s] of [[q.x0 + 0.01, 1], [HOUSE.x0 + 0.9, -1]]) b.within(frame(v3(x, 0, q.z1 - LOGGIA / 2), (s * Math.PI) / 2), () => facade(M, LOGGIA, G, [], 7, { mat: 'plaster', tint: 0xf3dcb0 }));
  vault(M, q.x0, HOUSE.x0 + 0.9, q.z1 - LOGGIA, q.z1 - 0.26, G - 0.12, 40);
  paving(b, a.m, q.x0, HOUSE.x0 + 1.6, q.z1 - LOGGIA, q.z1, 0.8, P + 0.012, 44);
  onFace(b, { ...q, x1: HOUSE.x0 }, 'front', 0, (wf) => { const up = xs(wf, 5); noble(M, wf, up, 8, { pil: between(wf, up) }); });
  hipRoof(M, q, E, 1.75, 200);
  for (const x of [-3.2, 4.3]) stack(b, { ...a.m, marble: m.stone }, v3(cx - 0.5 + x, E + 0.55, (q.z0 + q.z1) / 2 - 1.05), 0.36, 0.33, 2.9, 190 + x, { tones: CHIMNEY, soot: 0.25 });
  steps(M, v3(0, 0, q.z0), Math.PI, 2.3, 60);
}
/** Freitreppe vom Platz zu einer Tür in Hofhöhe. */
function steps({ b, m }: Ren, at: V, ry: number, w: number, seed: number) {
  b.within(frame(at, ry), () => { for (let i = 0; i < 3; i++) { const n = b.far ? 1 : 3, W = w / 2 + i * 0.16; for (let k = 0; k < n; k++) b.slab(m.stone, lerp(-W, W, k / n) + 0.004, lerp(-W, W, (k + 1) / n) - 0.004, 0, P - i * 0.15 - 0.01, i ? 0.1 : 0.0, 0.42 + i * 0.3, shade(SANDSTONE, seed + i * 3 + k, 0.06), { bev: 0.025 }); } });
}

function buildHouse(M: Ren, a: Antik) {
  const { b, m } = M, q = HOUSE, zc = (q.z0 + q.z1) / 2, dz = C.z - zc, low = (x: number): Bay => ({ x, y: 1.5, w: 0.8, h: 1.0, kind: 'grille' });
  onFace(b, q, 'right', 0, (w) => {
    const up = xs(w, 5), bays: Bay[] = [{ x: -dz, y: P, w: 1.4, h: 2.6, kind: 'leaf' }, ...[-3.5, -1.75, 1.95, 3.6].map(low)];
    facade(M, w, G, bays, 11, { mat: 'stone', tint: 0xd9c096 }); rustica(M, w, 0.35, G - 0.2, bays, 300); b.slab(m.stone, -w / 2 - 0.05, w / 2 + 0.05, 0, 0.36, -0.02, 0.13, tone(0xe0c898), { bev: b.far ? 0 : 0.03 });
    noble(M, w, up, 12, { pil: between(w, up) });
  });
  onFace(b, q, 'front', 0, (w) => {
    const bays = [low(1.0)];
    facade(M, w, G, bays, 13, { mat: 'stone', tint: 0xd9c096 }); rustica(M, w, 0.35, G - 0.2, bays, 340); noble(M, w, [-0.9, 0.9], 14, { pil: [-w / 2 + 0.24, w / 2 - 0.24] });
  });
  onFace(b, { ...q, x0: HALL.x1 }, 'back', 0, (w) => { facade(M, w, G, [low(0)], 15, { mat: 'stone', tint: 0xd9c096 }); rustica(M, w, 0.35, G - 0.2, [low(0)], 360); noble(M, w, [0], 16); });
  // Hofseite
  onFace(b, q, 'left', P, (w) => court(M, w, xs(6 * 1.45, 6), 0.57, 50));
  const back: Box = { ...q, x0: q.x0 + LOGGIA };
  onFace(b, back, 'left', 0, (w) => facade(M, w, G, [{ x: dz, y: P, w: 1.3, h: 2.5, kind: 'leaf' }, ...[-2.9, 2.9].map((x): Bay => ({ x, y: 1.35, w: 1.0, h: 1.6, kind: 'cross' }))], 17, { mat: 'plaster', tint: 0xf9e4bc }));
  b.within(frame(v3(q.x0 + LOGGIA / 2, 0, q.z1 - 0.02), Math.PI), () => facade(M, LOGGIA, G, [], 18, { mat: 'plaster', tint: 0xf3dcb0 }));
  vault(M, q.x0 + 0.26, back.x0, q.z0, q.z1, G - 0.12, 70);
  paving(b, a.m, q.x0, back.x0, q.z0, q.z1, 0.8, P + 0.022, 74);
  onFace(b, q, 'left', 0, (w) => { const up = xs(w, 5); noble(M, w, up, 19, { pil: between(w, up) }); });
  hipRoof(M, q, E, 1.7, 1200);
  steps(M, v3(q.x1, 0, C.z), Math.PI / 2, 2.2, 80);
}

// ── Uhrturm ─────────────────────────────────────────
const FACES = [0, 1, 2, 3].map((k) => (k * Math.PI) / 2);
const clockAt = (f: number) => v3(KEEP.x, CLOCK.y, KEEP.z).add(pol(f, KEEP.s + 0.07, 0));
function buildKeep(M: Ren) {
  const { b, m, r } = M, { h, top, s, clock, bell } = KEEP, q: Box = { x0: -h, x1: h, z0: -h, z1: h }, slit = (x: number, y: number): Gap => ({ x, y, w: 0.18, h: 1.0, kind: 'slit' }), twin: Gap = { x: 0, y: 5.4, w: 1.0, h: 1.9, arch: 'round', kind: 'twin' };
  b.within(frame(v3(KEEP.x, 0, KEEP.z)), () => {
    // Alter Schaft der Burg
    onFace(b, q, 'front', 0, (w) => wall(M, w, top, [{ ...twin, y: 5.7, h: 1.7 }, { x: 0.3, y: P, w: 0.95, h: 2.05, arch: 'round', kind: 'door', color: BLUE }], 31));
    onFace(b, q, 'left', 0, (w) => wall(M, w, top, [twin, slit(0.4, 2.6)], 32));
    onFace(b, q, 'back', 0, (w) => wall(M, w, top, [twin, slit(-0.3, 2.9)], 33));
    onFace(b, q, 'right', 0, (w) => wall(M, w, top, [], 34));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (sx < 0 || sz > 0) quoins(M, sx * h, sz * h, sx, sz, 0, top, 350 + sx * 7 + sz * 13);
    for (const f of FACES) b.within(frame(pol(f, h, 0), f), () => stringCourse(M, h * 2 + 0.24, top, 360, 0.2, 0.22));
    b.slab(m.stone, -h - 0.1, h + 0.1, top + 0.18, top + 0.26, -h - 0.1, h + 0.1, shade(SANDSTONE, 3), { bev: b.far ? 0 : 0.03 });
    // Uhrgeschoss
    const y0 = top + 0.24;
    for (const [i, f] of FACES.entries()) b.within(frame(pol(f, s, 0), f), () => {
      b.within(frame(v3(0, y0, 0)), () => facade(M, s * 2, clock - y0, [], 36 + i));
      for (const x of [-1, 1]) pilaster(M, x * (s - 0.2), y0, clock, 0.36, 370 + i);
      starCornice(M, s * 2, clock, 380 + i, { corner: 0.3 });
      b.within(frame(v3(0, CLOCK.y, 0.05)).multiply(new THREE.Matrix4().makeScale(CLOCK.k, CLOCK.k, 1)), () => buildClockFace(b, r));
    });
    // Umgang mit Balustrade, Glockenstube, Kuppel
    const d = clock + CORNICE_H, e = s + 0.08;
    b.slab(m.stone, -s - 0.25, s + 0.25, d - 0.04, d + 0.03, -s - 0.25, s + 0.25, tone(PAVE_TONES[1]), { bev: 0 });
    for (const k of range(0, 3, 3)) { const c = (i: number) => pol((i * Math.PI) / 2 + Math.PI / 4, e * Math.SQRT2, d); balustrade(M, c(k), c(k + 1), 390 + k * 20, { h: 0.7, ends: [true, false], gap: 0.3 }); }
    for (const [i, f] of FACES.entries()) b.within(frame(pol(f, bell, d), f), () => { arcade(b, r, -bell, bell, 2.55, 0.28, [{ x: 0, r: 0.78 }], 1.5, 400 + i); for (const x of [-1, 1]) b.block(m.stone, x * (bell - 0.24), 1.47, 0.02, 0.54, 0.1, 0.1, shade(SANDSTONE, 410 + i), 'x', 0); });
    for (const [i, f] of FACES.entries()) b.within(frame(pol(f, bell, d + 2.5), f), () => { stringCourse(M, bell * 2 + 0.3, 0, 420 + i, 0.15, 0.14); stringCourse(M, bell * 2 + 0.6, 0.14, 424 + i, 0.3, 0.16); });
    b.slab(m.stone, 0.02 - bell, bell - 0.02, d + 2.45, d + 2.82, 0.02 - bell, bell - 0.02, tone(0xf8e8c4), { bev: 0, under: true });
    b.block(m.wood, 0, d + 2.2, 0, bell * 2 - 0.4, 0.2, 0.2, shade(OAK_DARK, 4), 'x', 0);
    b.within(frame(v3(0, d + 2.95, 0)), () => { dome(M, 1.34, 1.5, 8, 430); b.within(frame(v3(0, 1.5, 0)), () => { const y = domeLantern(M, 0.42, 0.85, 440); vane(M, y); }); });
  });
}
/** Wetterfahne mit Stern. */
function vane({ b, r }: Ren, y: number) {
  b.block(r.brass, 0, y + 0.45, 0, 0.05, 0.95, 0.05, tone(GOLD), 'y', 0);
  for (const f of [0, Math.PI]) b.within(frame(v3(0, y + 1.05, f ? -0.01 : 0.01), f), () => star(b, r.brass, 0.3, 8, tone(GOLD), 0.42, 0.18));
}

// ── Torhaus und Tortürme ────────────────────────────
function buildGate(M: Ren, a: Antik) {
  const { b, m, r } = M, g = GATE, q: Box = { x0: -g.hx, x1: g.hx, z0: g.z0, z1: g.z1 }, T = g.z1 - g.z0;
  for (const s of [-1, 1]) b.within(frame(v3(s * GT.x, 0, GT.z)), () => {
    const flare = (y: number) => GT.r + 0.32 * Math.pow(1 - Math.min(1, y / 1.6), 2), O = GT.up;
    drum(M, flare, 0, G - 0.2, [{ a: s * 0.95, y: 1.7, w: 0.44, h: 0.95 }], 41 + s);
    const cap = (y: number, e: number, h: number, k: number) => b.lathe(m.stone, [[O - 0.05, y], [O + e * 0.6, y + 0.01], [O + e, y + h * 0.5], [O + e, y + h], [O - 0.2, y + h + 0.01]], 32, (q0) => shade(SANDSTONE, k + Math.floor(q0 * 2), 0.05));
    cap(G - 0.22, 0.22, 0.265, 450);
    const holes = [0.32, 1.42, 2.55].map((k): Opening => ({ a: s * k, y: G + 0.95, w: 0.66, h: 1.75, kind: 'window' }));
    roundWall(b, m.brick, O, G, U, holes, BRICK_TILE, (_a, y) => ({ c: tone(0xffffff), s: 1 - 0.1 * smoothstep(y, U - 0.5, U) }));
    for (const [i, w] of holes.entries()) atOpening(b, O + (b.far ? 0.05 : 0), w, () => opening(b, r, w, 460 + i * 9 + s));
    cap(G + 0.62, 0.09, 0.12, 455);
    // Sternenfries und Kranz
    b.lathe(m.stone, [[O + 0.02, U], [O + 0.09, U + 0.01], [O + 0.09, U + 0.14], [O + 0.04, U + 0.145]], 32, () => tone(0xfaeac8));
    b.lathe(m.stone, [[O + 0.05, U + 0.14], [O + 0.05, U + 0.5]], 32, () => tone(BLUE));
    if (!b.far) for (let i = 0; i < 16; i++) { const k = (i / 16) * TAU; b.within(frame(pol(k, O + 0.055, U + 0.31), k), () => star(b, r.brass, i % 2 ? 0.075 : 0.12, i % 2 ? 5 : 8, tone(GOLD), 0.42, 0.2)); }
    cap(U + 0.48, 0.3, 0.22, 470);
    b.within(frame(v3(0, E + 0.12, 0)), () => { dome(M, GT.up, 1.85, 10, 480 + s * 40); b.within(frame(v3(0, 1.84, 0)), () => domeLantern(M, 0.46, 0.95, 490 + s)); });
  });
  // Durchfahrt mit Tonnengewölbe und offenen Torflügeln
  const way: Bay = { x: 0, y: P, w: g.w, h: g.h, kind: 'open' };
  onFace(b, q, 'front', 0, (w) => { facade(M, w, G, [{ ...way, T }], 51, { mat: 'stone' }); rustica(M, w, P + 0.02, G - 0.2, [way], 520, 0.05); });
  onFace(b, q, 'back', 0, (w) => facade(M, w, G, [{ ...way, T: 0.1 }], 52, { mat: 'stone' }));
  for (const s of [-1, 1]) b.within(frame(v3(s * (g.w / 2 - 0.05), P + 0.02, g.z1 - 0.5), s * 1.5), () => {
    const L = 1.02, x = (k: number) => -s * k * L;
    for (let i = 0; i < (b.far ? 1 : 4); i++) { const n = b.far ? 1 : 4, u = [x(i / n), x((i + 1) / n)].sort((p, e) => p - e); b.slab(m.wood, u[0] + 0.004, u[1] - 0.004, 0, 2.1 + 0.95 * Math.sqrt(1 - Math.pow(1 - (i + 0.5) / n, 2)), -0.035, 0.035, shade(BLUE, 530 + i, 0.08), { bev: 0, tile: 0.9 }); }
    if (!b.far) for (const z of [-1, 1]) for (const y of [0.7, 1.75]) { b.block(m.wood, x(0.5), y, z * 0.045, L * 0.7, 0.8, 0.03, shade(NIGHT, y), 'y', 0); b.within(frame(v3(x(0.5), y, z * 0.062), z > 0 ? 0 : Math.PI), () => star(b, r.brass, 0.2, 8, tone(GOLD), 0.42)); }
  });
  paving(b, a.m, -g.w / 2, g.w / 2, g.z0 - 0.4, g.z1 - 0.1, 0.7, P + 0.008, 600);
  // Podest und Treppe, vier Säulen tragen den Balkon
  b.slab(m.stone, -1.95, 1.95, 0, P, g.z1 - 0.1, g.out, tone(0xf0dcae), { bev: b.far ? 0 : 0.03 });
  for (let i = 0; i < 2; i++) b.slab(m.stone, -1.95 - 0.2 * i, 1.95 + 0.2 * i, 0, P - 0.14 * (i + 1), g.out - 0.1, g.out + 0.36 * (i + 1), shade(SANDSTONE, 540 + i), { bev: b.far ? 0 : 0.03 });
  const zc = 9.42;
  for (const s of [-1, 1]) for (const x of [1.36, 1.74]) slimColumn(M, v3(s * x, P, zc), G - 0.36 - P, 0.14, 550 + x);
  b.slab(m.stone, -1.98, 1.98, G - 0.36, G - 0.14, g.z1 - 0.05, zc + 0.22, tone(0xfaeac8), { bev: 0, under: true });
  b.slab(m.stone, -2.08, 2.08, G - 0.14, G + 0.04, g.z1 - 0.05, zc + 0.36, shade(SANDSTONE, 560), { bev: b.far ? 0 : 0.03, under: true });
  b.within(frame(v3(0, G - 0.36, zc + 0.225)), () => { b.quad(m.stone, v3(-1.9, 0.02, 0), v3(1.9, 0.02, 0), v3(1.9, 0.2, 0), v3(-1.9, 0.2, 0), tone(BLUE)); if (!b.far) for (let i = 0; i < 7; i++) b.within(frame(v3((i - 3) * 0.55, 0.11, 0.003)), () => star(b, r.brass, 0.08, i % 2 ? 5 : 8, tone(GOLD), 0.42)); });
  const bz = zc + 0.14, y = G + 0.04;
  balustrade(M, v3(-1.86, y, bz), v3(1.86, y, bz), 570, { h: 0.86 });
  // Obergeschoss: Balkontür zwischen zwei Fenstern, darüber der Giebel mit dem Ahnenbaum
  onFace(b, q, 'front', G, (w) => {
    facade(M, w, U - G, [{ x: 0, y: 0.05, w: 1.06, h: 2.65, kind: 'leaf' }, ...[-1.13, 1.13].map((x): Bay => ({ x, y: 0.95, w: 0.5, h: 1.45, kind: 'cross' }))], 54);
    for (const x of [-1.72, 1.72]) pilaster(M, x, 0.02, U - G, 0.32, 580 + x);
  });
  onFace(b, q, 'front', 0, (w) => starCornice(M, w, U, 584, { corner: 0.3, stars: 0.5 }));
  onFace(b, q, 'back', 0, (w) => noble(M, w, [-0.85, 0.85], 56));
  for (const f of ['left', 'right'] as const) onFace(b, q, f, G, (w) => facade(M, w, U - G + 0.7, [], 58));
  const X = g.hx + 0.3, rise = 1.2, slope = Math.atan2(rise, X), run = Math.hypot(rise, X);
  for (const [z, f] of [[g.z1 + 0.06, 0], [g.z0 - 0.06, Math.PI]]) b.within(frame(v3(0, E, z), f), () => {
    b.tri(m.stone, v3(-X, 0, 0), v3(X, 0, 0), v3(0, rise, 0), tone(0xf8e8c4), 1.6);
    for (const s of [-1, 1]) b.beam(m.stone, v3(s * (X + 0.04), 0.03, 0.12), v3(0, rise + 0.05, 0.12), 0.17, 0.34, shade(SANDSTONE, 590 + s, 0.03), { up: v3(0, 0, 1), bevel: b.far ? 0 : 0.1 });
    if (!f) b.within(frame(v3(0, 0.5, 0.02)), () => treeShield(M, 0.66, BLUE, 3));
  });
  for (const x of [-X, 0, X]) b.within(frame(v3(x, E + (x ? 0.1 : rise + 0.14), g.z1 + 0.14)), () => { b.block(m.stone, 0, 0.1, 0, 0.24, 0.24, 0.24, tone(0xf8e8c4), 'y', 0); ball(b, r.brass, v3(0, 0.36, 0), 0.16, tone(GOLD), 12, 7); });
  for (const s of [-1, 1]) {
    const n = new THREE.Matrix4().makeBasis(v3(0, 0, -s), v3(-s * Math.cos(slope), Math.sin(slope), 0), v3(s * Math.sin(slope), Math.cos(slope), 0)).setPosition(v3(s * X, E + 0.02, (g.z0 + g.z1) / 2));
    b.within(n, () => pantiles(M, T - 0.1, run, 1900 + s * 300));
  }
  hipRidge(M, v3(0, E + rise + 0.05, g.z0), v3(0, E + rise + 0.05, g.z1 - 0.1), 620);
  for (const s of [-1, 1]) { const p = torch(s); b.within(frame(v3(p.x, p.y, p.z - 0.4)), () => cresset(M)); }
}

// ── Hofmauer mit Arkaden und Terrasse ───────────────
function buildCurtain(M: Ren, pts: V[], seed: number, door = -1) {
  const { b, m, r } = M, dir = (i: number) => pts[i + 1].clone().sub(pts[i]).normalize(), n = pts.length - 1;
  // Punkt im Abstand `s` von der Mauermitte (außen positiv), mit Gehrung an den Knicken
  const off = (i: number, s: number) => { const e = dir(Math.max(0, i - 1)), f = dir(Math.min(n - 1, i)), nr = (d: V) => { const q = v3(-d.z, 0, d.x); return q.dot(v3(pts[1].x, 0, pts[1].z)) < 0 ? q.negate() : q; }, u = nr(e).add(nr(f)).normalize(); return pts[i].clone().addScaledVector(u, s / u.dot(nr(f))); };
  const side = (p: V, q: V, fn: (w: number) => void) => { const d = q.clone().sub(p); b.within(frame(p.clone().lerp(q, 0.5), Math.atan2(-d.z, d.x)), () => fn(d.length())); };
  for (let i = 0; i < n; i++) {
    const ccw = off(i, 1).cross(off(i + 1, 1)).y > 0, pair = (s: number, out: boolean) => (ccw === out ? [off(i, s), off(i + 1, s)] : [off(i + 1, s), off(i, s)]), gate = i === door;
    const [a, c] = pair(WT / 2, true), [e, f] = pair(-WT / 2, false), [g, h] = pair(-WALK, false);
    side(a, c, (w) => {
      const k = Math.max(1, Math.round(w / 2.1)), win = (x: number): Gap => ({ x, y: 1.75, w: 0.74, h: 1.45, arch: 'round', brick: true });
      wall(M, w, G - 0.2, gate ? [{ x: 0, y: P, w: 1.5, h: 2.5, arch: 'round', kind: 'door', color: BLUE }, win(-1.65), win(1.65)] : xs(w, k).map(win), seed + i);
      stringCourse(M, w, G - 0.2, seed + i * 9, 0.16, 0.2);
    });
    side(e, f, (w) => facade(M, w, G - 0.1, gate ? [{ x: 0, y: P, w: 1.4, h: 2.5, kind: 'leaf' }] : [], seed + i + 4, { mat: 'plaster', tint: 0xf9e4bc }));
    side(g, h, (w) => b.within(frame(v3(0, P, 0)), () => { const k = Math.max(1, Math.floor((w - 0.25) / 1.4)), kk = gate && k % 2 === 0 ? k - 1 : k; court(M, w, xs(kk * 1.42, kk), 0.56, seed + i * 40); }));
    // Terrasse: Platten oben, Holzdecke unten
    const K = b.far ? 1 : Math.max(2, Math.round(a.distanceTo(c) / 0.95)), o0 = off(i, WT / 2), o1 = off(i + 1, WT / 2), i0 = off(i, -WALK), i1 = off(i + 1, -WALK), J = b.far ? 1 : 3;
    for (let k = 0; k < K; k++) for (let j = 0; j < J; j++) {
      const at = (u: number, v: number) => o0.clone().lerp(o1, u).lerp(i0.clone().lerp(i1, u), v).setY(G + 0.02), q = [at(k / K, j / J), at((k + 1) / K, j / J), at((k + 1) / K, (j + 1) / J), at(k / K, (j + 1) / J)], t = b.far ? tone(0xe6d4ae) : (k + j) % 2 ? shade(0xb4c0cc, k * 3 + j, 0.05) : shade(0xf2e6cc, k * 3 + j, 0.04);
      const up = q[1].clone().sub(q[0]).cross(q[3].clone().sub(q[0])).y > 0 ? q : [q[1], q[0], q[3], q[2]];
      b.quad(m.stone, up[0], up[1], up[2], up[3], t, 1.2, [k, j]);
    }
    const u = [off(i, -WT / 2), off(i + 1, -WT / 2), i1, i0].map((p) => p.clone().setY(G - 0.14)), dn = u[1].clone().sub(u[0]).cross(u[3].clone().sub(u[0])).y < 0 ? u : [u[1], u[0], u[3], u[2]];
    b.quad(m.wood, dn[0], dn[1], dn[2], dn[3], shade(OAK_LIGHT, seed), 0.9, [0, 0], [0.8, 0.8]);
    for (const [s, k] of [[0.26, 0], [-WALK + 0.14, 30]]) balustrade(M, off(i, s).setY(G + 0.02), off(i + 1, s).setY(G + 0.02), seed + i * 11 + k, { ends: [i > 0, false] });
    if (i > 0) { const p = off(i, -WALK + 0.13); b.within(frame(p.clone().setY(P), Math.atan2(p.x, p.z)), () => b.block(m.stone, 0, (G - P - 0.2) / 2, 0, 0.42, G - P - 0.2, 0.42, tone(0xfbe8c0), 'y', b.far ? 0 : 0.06)); }
  }
  // Kübel mit Buchsbaum auf der Terrasse
  if (!b.far) for (let i = 1; i < n; i++) { const p = off(i, -0.7); boxTree(b, r, p.x, p.z, G + 0.02, seed + 60); }
}

// ── Baum: Treppe, Plattform, Pavillon, Aufzug ───────
function buildTreeWorks(M: Ren) {
  const { b, m, r } = M, at = trunkPoint(6), a0 = GAP[1], r0 = trunkAt(6, DECK).r * 0.94, white = tone(0xfaf0d8);
  /** Geländer der Treppe: blaue Pfosten mit Goldknauf, weißer Handlauf. */
  const rail = (pts: V[], h: number, seed: number) => pts.forEach((p, i) => {
    if (!b.far || i % 2 === 0) { b.beam(m.wood, p, p.clone().setY(p.y + h), 0.08, 0.08, shade(BLUE, seed + i, 0.06), { up: v3(0, 0, 1), bevel: 0 }); if (!b.far) b.blob(r.brass, p.clone().setY(p.y + h + 0.07), 0.055, 0.055, 0.055, tone(GOLD), 1, 1, 0, 5, 2); }
    const q = pts[i + 1];
    if (q) for (const [y, t] of b.far ? [[h - 0.04, 0.1]] : [[h - 0.04, 0.1], [h * 0.5, 0.045]]) b.beam(m.wood, p.clone().setY(p.y + y), q.clone().setY(q.y + y), t, t * 0.7, white, { bevel: 0, ends: false });
  });
  spiralStair(M, { stage: 6, from: P, to: DECK, end: a0, turns: 1.5, out: 3.86, steps: { far: 21, near: 78 }, seed: 700, rail: (pts) => rail(pts, 0.95, 760) });
  treeDeck(M, { stage: 6, y: DECK, r: DECK_R, gap: GAP, planks: { far: 14, near: 66 }, seed: 780 });
  // Balustrade mit Öffnungen an Aufzug und Pavillon
  const wrap = (a: number) => ((a % TAU) + TAU) % TAU, L = wrap(LIFT.a), H = wrap(HUT.a), rr = DECK_R - 0.14, lw = 0.315, hw = 0.23;
  const span = (p: number, q: number) => { const n = Math.max(1, Math.round((q - p) / (b.far ? 0.55 : 0.34))), g = range(p, q, n).map((a) => at(a, rr, DECK)); for (let i = 0; i < n; i++) balustrade(M, g[i], g[i + 1], 820 + i * 9 + p * 7, { mat: m.wood, h: 0.95, gap: 0.3, ends: [i === 0 || i % 3 === 0, i === n - 1] }); };
  span(a0 + 0.1, L - lw); span(L + lw, H - hw + TAU); span(H + hw + TAU, GAP[0] + TAU);
  balustrade(M, at(GAP[0], rr, DECK), at(GAP[0], r0 + 0.35, DECK), 850, { mat: m.wood, ends: [false, true] });
  // Pavillon: achteckige Stube mit Bogenfenstern und Kupferhaube, wo in der Burg das Baumhaus stand
  b.within(frame(at(HUT.a, HUT.r, DECK), HUT.a), () => {
    const K = HUT.R, half = K * Math.tan(Math.PI / 8), h = HUT.h;
    b.lathe(m.wood, [[K * 1.12, -0.1], [K * 1.12, 0.05], [0.001, 0.05]], 24, () => shade(OAK, 5));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.within(frame(pol(a, K, 0), a), () => {
      if (i === 4) { b.quad(m.wood, v3(-half, 0, 0), v3(half, 0, 0), v3(half, h, 0), v3(-half, h, 0), white, 0.9); b.slab(m.wood, -0.33, 0.33, 0.06, 1.85, -0.02, 0.04, shade(BLUE, 3), { bev: 0 }); return; }
      b.quad(m.wood, v3(-half, 0, 0), v3(half, 0, 0), v3(half, 0.8, 0), v3(-half, 0.8, 0), white, 0.9); b.quad(m.wood, v3(-half, 1.95, 0), v3(half, 1.95, 0), v3(half, h, 0), v3(-half, h, 0), white, 0.9);
      b.slab(m.wood, -half * 0.68, half * 0.68, 0.18, 0.68, -0.02, 0.025, shade(BLUE, i, 0.05), { bev: 0 });
      if (!b.far) b.within(frame(v3(0, 0.43, 0.028)), () => star(b, r.brass, 0.13, 8, tone(GOLD), 0.42));
      b.quad(m.glow, v3(-half, 0.8, -0.05), v3(half, 0.8, -0.05), v3(half, 1.95, -0.05), v3(-half, 1.95, -0.05), tone(0xffffff));
      b.block(m.wood, 0, 0.8, 0.03, half * 2, 0.07, 0.12, white, 'x', 0);
      if (!b.far) { b.block(m.wood, 0, 1.37, -0.02, 0.04, 1.15, 0.05, white, 'y', 0); for (const y of [1.18, 1.56]) b.block(m.wood, 0, y, -0.02, half * 2, 0.035, 0.05, white, 'x', 0); }
    }); b.beam(m.wood, pol(a + Math.PI / 8, K * 1.075, 0), pol(a + Math.PI / 8, K * 1.075, h), 0.11, 0.11, shade(0xfaf0d8, i, 0.03), { bevel: 0 }); }
    b.within(frame(v3(0, h + 0.1, 0)), () => { dome(M, K * 1.14, 1.05, 8, 900); b.within(frame(v3(0, 1.04, 0)), () => domeLantern(M, 0.24, 0.42, 910)); });
    for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.55, -0.1, K * 0.7), v3(s * 0.45, -1.9, -K - 0.2), 0.15, 0.15, shade(BEAM, 880 + s));
  });
  // Gerüst des Aufzugs: Träger über den Rand, Achse, Kupferdach
  b.within(frame(at(LIFT.a, 0, DECK).setY(0), LIFT.a), () => {
    const y = LIFT.y, z = LIFT.r, pz = DECK_R - 0.4, W = 1.5;
    for (const s of [-1, 1]) {
      b.beam(m.wood, v3(s * W, DECK - 0.35, pz), v3(s * W, y + 0.1, pz), 0.18, 0.18, shade(BLUE, 960 + s, 0.05));
      b.beam(m.wood, v3(s * W, y + 0.12, pz - 1.1), v3(s * W, y + 0.12, z + 0.75), 0.17, 0.2, shade(OAK, 962 + s));
      b.beam(m.wood, v3(s * W, y - 1.25, pz), v3(s * W, y + 0.05, z + 0.4), 0.13, 0.13, shade(BLUE, 964 + s, 0.05));
      b.beam(m.wood, v3(s * W, y, pz - 1.0), v3(s * W, DECK, pz - 1.35), 0.14, 0.14, shade(BLUE, 966 + s, 0.05));
    }
    for (const q of [z - 0.42, z + 0.42]) { b.beam(m.wood, v3(-W - 0.1, y - 0.02, q), v3(W + 0.1, y - 0.02, q), 0.13, 0.16, shade(OAK_DARK, 970 + q), { bevel: 0 }); b.block(r.brass, 0, y, q, 0.22, 0.26, 0.17, tone(BRASS), 'y', 0.1); }
    b.beam(m.wood, v3(-W - 0.1, y - 0.02, pz - 0.25), v3(W + 0.1, y - 0.02, pz - 0.25), 0.13, 0.16, shade(OAK_DARK, 975), { bevel: 0 });
    // Dach mit zwei Schieferflächen
    const zc = (pz + z) / 2 + 0.05, half = 1.25, rise = 0.85, X = W + 0.35, sl = Math.atan2(rise, X), run = Math.hypot(rise, X), Y = y + 1.02;
    for (const s of [-1, 1]) {
      b.within(new THREE.Matrix4().makeBasis(v3(0, 0, -s), v3(-s * Math.cos(sl), Math.sin(sl), 0), v3(s * Math.sin(sl), Math.cos(sl), 0)).setPosition(v3(s * X, Y, zc)), () => pantiles(M, half * 2, run, 980 + s * 60, undefined, SLATE_TONES));
      for (const q of [-1, 1]) { b.beam(m.wood, v3(s * W, y + 0.15, zc + q * 1.05), v3(s * W, Y + 0.14, zc + q * 1.05), 0.12, 0.12, shade(BLUE, 990 + s, 0.05), { bevel: 0 }); b.beam(m.wood, v3(s * (X + 0.03), Y - 0.02, zc + q * (half + 0.03)), v3(0, Y + rise + 0.03, zc + q * (half + 0.03)), 0.06, 0.18, white, { bevel: 0, up: v3(0, 0, 1) }); }
    }
    hipRidge(M, v3(0, Y + rise + 0.03, zc - half), v3(0, Y + rise + 0.03, zc + half), 995, 0.1, SLATE_TONES);
  });
}
/** Das große Rad mit Nut, Achse und Zahnrad; Achse Z. */
function buildWheel(M: Ren, a: Antik) {
  const { b, m, r } = M, W = LIFT.wheel;
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => {
    turned(b, m.wood, [[W - 0.14, -0.09], [W + 0.05, -0.09], [W + 0.05, -0.05], [W - 0.02, -0.02], [W - 0.02, 0.02], [W + 0.05, 0.05], [W + 0.05, 0.09], [W - 0.14, 0.09], [W - 0.14, -0.09]], 30, () => shade(OAK, 5));
    for (let k = 0; k < 4; k++) b.beam(m.wood, pol((k / 4) * Math.PI, -W + 0.1, 0), pol((k / 4) * Math.PI, W - 0.1, 0), 0.1, 0.09, shade(BLUE, k, 0.05), { bevel: 0 });
    b.lathe(r.brass, [[0.001, -0.13], [0.16, -0.12], [0.18, 0], [0.16, 0.12], [0.001, 0.13]], 14, () => tone(BRASS));
  });
  b.block(m.iron, 0, 0, -0.55, 0.11, 0.11, 2.1, tone(0xa8a29c), 'z', 0.25);
  b.within(frame(v3(0, 0, -1.45), 0, Math.PI / 2), () => gear(a.b, r.brass, 0.62, 0.1, 28, tone(BRASS)));
}
/** Ritzel mit Handrad: greift in das Zahnrad der Achse. */
const PINION = 0.19;
function buildPinion(M: Ren, a: Antik) {
  const { b, m, r } = M;
  if (b.far) return;
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => gear(a.b, r.brass, PINION, 0.12, 9, tone(GOLD)));
  b.block(m.iron, 0, 0, -0.22, 0.06, 0.06, 0.5, tone(0xa8a29c), 'z', 0);
  b.within(frame(v3(0, 0, -0.42), 0, Math.PI / 2), () => { turned(b, m.wood, [[0.36, -0.025], [0.42, -0.025], [0.42, 0.025], [0.36, 0.025], [0.36, -0.025]], 20, () => shade(OAK, 7)); for (let k = 0; k < 3; k++) b.beam(m.wood, pol((k / 3) * Math.PI, -0.39, 0), pol((k / 3) * Math.PI, 0.39, 0), 0.05, 0.05, shade(OAK_LIGHT, k), { bevel: 0 }); });
}
function buildCage(M: Ren, seed: number) {
  const { b, m, r } = M, h = LIFT.half, white = tone(0xfaf0d8);
  for (let i = 0; i < (b.far ? 1 : 5); i++) { const n = b.far ? 1 : 5; b.slab(m.wood, lerp(-h, h, i / n) + 0.004, lerp(-h, h, (i + 1) / n) - 0.004, 0, 0.06, -h, h, shade(OAK_LIGHT, 80 + i + seed, 0.12), { bev: 0, under: true, tile: 0.9 }); }
  for (const x of [-h, h]) for (const z of [-h, h]) { b.block(m.wood, x, 0.55, z, 0.075, 1.1, 0.075, shade(seed ? 0xb93a2a : BLUE, x + z, 0.06), 'y', 0); if (!b.far) ball(b, r.brass, v3(x, 1.14, z), 0.06, tone(GOLD), 7, 4); b.beam(m.stone, v3(x, 1.08, z), v3(0, 2.05, 0), 0.03, 0.03, tone(0xe8c890), { bevel: 0 }); }
  for (const y of [0.5, 1.04]) { b.block(m.wood, 0, y, h, h * 2, 0.07, 0.06, white, 'x', 0); for (const s of [-1, 1]) b.block(m.wood, s * h, y, 0, 0.06, 0.07, h * 2, white, 'z', 0); }
  if (!b.far) for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.23; b.block(m.wood, x, 0.77, h, 0.03, 0.5, 0.03, white, 'y', 0); }
  b.within(frame(v3(0, 2.05, 0), 0, Math.PI / 2), () => b.lathe(m.iron, [[0.05, -0.02], [0.09, -0.02], [0.09, 0.02], [0.05, 0.02]], 10, () => tone(0xa8a29c)));
}
export function buildBell({ b, m, r }: Ren) {
  b.lathe(r.brass, [[0.001, -0.1], [0.16, -0.13], [0.27, -0.25], [0.32, -0.66], [0.42, -0.92], [0.52, -1.06], [0.47, -1.06], [0.28, -0.6], [0.001, -0.45]], 24, (_a, k) => tone(k === 3 ? 0xc98a34 : 0xe0a848));
  b.block(m.wood, 0, 0, 0, 0.7, 0.2, 0.2, shade(OAK_DARK, 2), 'x', 0.1);
  b.beam(m.iron, v3(0, -0.4, 0), v3(0, -1.14, 0), 0.035, 0.035, tone(0x8d8a88), { bevel: 0 }); b.blob(m.iron, v3(0, -1.14, 0), 0.08, 0.08, 0.08, tone(0x8d8a88), 1, 1, 0, 8, 5);
}
export function buildHand({ b, r }: Ren, long: boolean) {
  const g = tone(0xffd460), L = long ? 0.9 : 0.6, z = long ? 0.16 : 0.13;
  b.beam(r.brass, v3(0, -0.2, z), v3(0, L, z), long ? 0.06 : 0.085, 0.02, g, { up: v3(0, 0, 1), w1: 0.02, bevel: 0 });
  b.within(frame(v3(0, L * 0.68, z)), () => (long ? star(b, r.brass, 0.12, 8, g, 0.5) : ring(b, r.brass, 0.05, 0.11, 0.012, 14, () => g)));
  ball(b, r.brass, v3(0, 0, z), 0.075, g, 10, 6);
}

// ── Hof und Platz ───────────────────────────────────
function buildCourt(M: Ren, a: Antik, t: UrzeitBuilder) {
  const { b, m } = M;
  COURT.forEach((p, i) => { const q = COURT[(i + 1) % COURT.length]; for (const e of [[C.x, C.z], p, q]) b.vertex(m.stone, v3(e[0], P - 0.03, e[1]), v3(0, 1, 0), e[0], e[1], tone(0xb7a07c)); });
  paving(b, a.m, -9.7, 7.9, -5.6, 6.0, 0.95, P, 640, (x, z) => inside(x, z) && Math.hypot(x - C.x, z - C.z) > 3.85 && Math.hypot(x - FIRE.x, z - FIRE.z) > 0.75);
  // Baumscheibe mit Einfassung aus Sandstein
  b.grid(b.far ? m.stone : a.bronze.stone, range(0, TAU, b.far ? 14 : 40), [0.001, 0.6, 1], (q, k) => ({ p: pol(q, k * 3.95, P + 0.02 + 0.16 * (1 - k)).add(C), uv: [q * 2, k * 3], c: shade(0x9a7850, Math.floor(q * 5), 0.1).lerp(tone(0x7f9a4e), 0.55 * soft(q * 4 + 9, k * 6 + 9, 44)) }), { closed: true, flip: true });
  for (let i = 0, n = b.far ? 14 : 36; i < n; i++) { const q = (i / n) * TAU; b.within(frame(pol(q, 3.95, P).add(C), q), () => b.slab(m.stone, (-Math.PI * 3.9) / n, (Math.PI * 3.9) / n, -0.1, 0.16, -0.14, 0.14, shade(SANDSTONE, 660 + i, 0.06), { bev: 0.03 })); }
  if (!b.far) for (let i = 0; i < 26; i++) { const p = pol(hash01(i) * TAU, 3.15 + hash01(i + 5) * 0.6, 0).add(C); b.within(frame(v3(0, P + 0.03, 0)), () => tuft(b, m.parts, p.x, p.z, 0.2 + hash01(i + 9) * 0.14, i * 7, [undefined, 0xf2b8c8, 0xfaf4e4, 0x8a8ce8][i % 4])); }
  t.b.within(frame(C), () => ancestorTree(t, 6, a.m.gold));
  if (b.far) return;
  for (const [i, [x, z, h]] of ([[-6.2, -2.55, 0.95], [-6.95, -2.0, 0.9]] as const).entries()) barrel(b, m.parts, v3(x, P, z), h, 690 + i);
  sack(b, m.parts, v3(-7.3, P, -1.1), 0.72, 694); sack(b, m.parts, v3(-7.65, P, 1.15), 0.66, 695);
  for (const q of [2.75, 4.1, 5.3]) b.within(frame(pol(q, 1.2, 0).add(FIRE), q), () => { b.slab(m.stone, -0.55, 0.55, 0.36, 0.46, -0.17, 0.17, shade(0xf8e8c4, q * 9, 0.03), { bev: 0.02, under: true }); for (const s of [-1, 1]) b.slab(m.stone, s * 0.36 - 0.07, s * 0.36 + 0.07, 0, 0.36, -0.13, 0.13, shade(SANDSTONE, q + s), { bev: 0 }); });
}
/** Breite der vier Straßen am Rand des Platzes (halber Winkel). */
const ROAD = 0.15, road = (a: number) => Math.abs(Math.sin(a * 2)) < Math.sin(ROAD * 2);
const BED = { x: 6.75, z: 8.0, r: 0.98 };
function buildPlaza(M: Ren, a: Antik, t: UrzeitBuilder) {
  const { b, m, r } = M, bed = (x: number, z: number) => Math.hypot(Math.abs(x) - BED.x, z - BED.z) < BED.r - 0.1;
  // Fugenbett, dann Platten in Ringen bis zum Bordstein; ein blaugrauer Streifen läuft rundum
  b.grid(m.stone, range(0, TAU, b.far ? 24 : 64), [6.2, 11.4], (q, k) => ({ p: pol(q, k, 0.055), uv: [Math.sin(q) * k, Math.cos(q) * k], c: tone(0xb39a72) }), { closed: true, flip: true });
  const rings = b.far ? [[8.0, 9.9], [9.9, 11.4]] : [[7.0, 7.75], [7.75, 8.5], [8.5, 9.25], [9.25, 9.95], [9.95, 10.65], [10.65, 11.0], [11.0, 11.4]];
  rings.forEach(([r0, r1], j) => {
    const n = b.far ? 24 : Math.round((TAU * r1) / (j === 5 ? 0.8 : 1.3));
    for (let i = 0; i < n; i++) {
      const jit = (k: number) => (j === 5 || b.far ? 0 : (hash01((k % n) + j * 70) - 0.5) * 0.3), a0 = ((i + jit(i)) / n) * TAU, a1 = ((i + 1 + jit(i + 1)) / n) * TAU, am = (a0 + a1) / 2, id = i + j * 90;
      const hid = [a0, am, a1].every((q) => [r0, r1].every((k) => { const p = pol(q, k, 0); return built(p.x, p.z); })), c = pol(am, (r0 + r1) / 2, 0);
      if (hid || bed(c.x, c.z)) continue;
      const blue = j === 5 && !b.far;
      arcSlab(b, m.stone, { r0: r0 + (b.far ? 0 : 0.012), r1: r1 - (b.far ? 0 : 0.012), y0: 0.04, y1: 0.1 + (b.far ? 0 : hash01(id) * 0.01), a0: a0 + (b.far ? 0 : 0.0013), a1: a1 - (b.far ? 0 : 0.0013) }, blue ? shade(i % 2 ? 0x9fb0c6 : 0xf0e4cc, id, 0.04) : pick(PAVE_TONES, id), { bev: 0.01, inner: false, ends: false, seg: 1 });
    }
  });
  // Bordstein: rundum, an den vier Straßen abgesenkt
  const N = b.far ? 24 : 72;
  for (let i = 0; i < N; i++) { const a0 = (i / N) * TAU + 0.001, a1 = ((i + 1) / N) * TAU - 0.001, low = road((a0 + a1) / 2); arcSlab(b, m.stone, { r0: 11.4, r1: 11.68, y0: 0, y1: low ? 0.11 : 0.2, a0, a1 }, shade(low ? 0xd8c49c : SANDSTONE, i, 0.06), { outer: true, bev: 0.02, ends: !b.far, seg: 1 }); }
  // Spiralsteine der Vorfahren in runden Beeten
  for (const s of [-1, 1]) {
    const at = v3(s * BED.x, 0, BED.z);
    b.within(frame(at), () => {
      b.lathe(m.stone, [[BED.r, 0], [BED.r, 0.24], [BED.r - 0.05, 0.27], [BED.r - 0.17, 0.27], [BED.r - 0.18, 0.16]], b.far ? 24 : 28, (q) => shade(SANDSTONE, Math.floor(q * 3) + s, 0.07));
      b.grid(b.far ? m.stone : a.bronze.stone, range(0, TAU, 16), [0.001, BED.r - 0.16], (q, k) => ({ p: pol(q, k, 0.18), uv: [q, k], c: tone(0x8f7248) }), { closed: true, flip: true });
      if (!b.far) for (let i = 0; i < 22; i++) { const p = pol((i / 22) * TAU, 0.72 + hash01(i) * 0.06, 0); b.within(frame(v3(0, 0.17, 0)), () => tuft(b, m.parts, p.x, p.z, 0.2 + hash01(i + 3) * 0.08, i * 5 + 3, [0xe0587a, 0xf6f0e0, 0xf0b840, undefined][i % 4])); }
    });
    menhir(t, a.x, at.clone().setY(0.12), s < 0 ? 2.4 : 2.2, 0.6, s < 0 ? 1450 : 1463, s * -0.4);
    boxTree(b, r, s * 2.75, 10.25, 0.1, 21 + s);
    for (const [z, x] of [[C.z - 1.75, 9.75], [C.z + 1.75, 9.75]]) if (s > 0) boxTree(b, r, x, z, 0.1, 31 + z);
  }
  // Hecken an den Rändern neben den Straßen
  const hedges: Array<[number, number]> = [[1.0, 1.36], [1.95, 2.2], [-1.36, -1.02], [-2.1, -1.86]];
  hedges.forEach(([p, q], i) => { if (!b.far) b.within(frame(v3(0, 0.1, 0)), () => hedge(b, r, p, q, 11.0, 5000 * i + 11)); else b.within(frame(v3(0, 0.1, 0)), () => arcSlab(b, m.plant, { r0: 10.85, r1: 11.15, y0: 0, y1: 0.4, a0: p, a1: q }, tone(0x5c8c3c), { outer: true })); });
}

// ── Laternen in den Ästen ───────────────────────────
const LAMP_ROPE = 2.3;
/** Aufhängepunkte unter dem Laub: am Kranz der großen Äste und näher am Stamm. */
const LAMPS: V[] = range(0, 20, 20).map((i) => { const a = (i / 7) * TAU + 0.4 + (Math.floor(i / 7) - 1) * 0.28, near = Math.floor(i / 7); return pol(a, [7.4, 5.6, 3.9][near] + hash01(i + 60) * 0.8, [23.4, 22.7, 22.2][near] + hash01(i + 70) * 0.8).add(C); });
function buildLamp(b: PartBin, r: RenMaterials) {
  const c = tone(BRASS), y = -LAMP_ROPE;
  b.beam(r.wood, v3(0, 0.8, 0), v3(0, y + 0.36, 0), 0.025, 0.025, tone(0xc8a878), { bevel: 0, ends: false });
  b.lathe(r.glass, [[0.13, y - 0.22], [0.17, y], [0.13, y + 0.2]], 6, () => tone(0xffffff));
  b.lathe(r.brass, [[0.001, y - 0.27], [0.15, y - 0.25], [0.15, y - 0.2]], 6, () => c); b.lathe(r.brass, [[0.19, y + 0.18], [0.1, y + 0.3], [0.03, y + 0.4]], 6, () => c);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.beam(r.brass, pol(a, 0.14, y - 0.22), pol(a, 0.18, y), 0.018, 0.018, c, { bevel: 0, ends: false }); b.beam(r.brass, pol(a, 0.18, y), pol(a, 0.14, y + 0.2), 0.018, 0.018, c, { bevel: 0, ends: false }); }
}

const bellAt = v3(KEEP.x, KEEP.clock + CORNICE_H + 2.12, KEEP.z), trunkTop = trunkAt(6, DECK);
const wheelAt = liftAt.clone().add(v3(trunkTop.x, LIFT.y, trunkTop.z)), outward = pol(LIFT.a, 1, 0), cageAt = (s: number) => wheelAt.clone().addScaledVector(along, s * LIFT.wheel).setY(P + 0.12);
const pinionAt = wheelAt.clone().addScaledVector(outward, -1.45).add(v3(0, -0.62 - PINION - 0.05, 0));
const spec = (kit: BauKit): AntikYard => ({
  key: 'halle-6', distance: 110,
  fires: [-1, 1].map((s) => ({ at: torch(s), r: 0.13, h: 0.5, light: 5 })),
  flags: [-1, 1].map((s) => ({ at: v3(s * GT.x, E + 3.3, GT.z), top: 2.65, len: 1.7, h: 0.62, dir: s as 1 | -1, color: s < 0 ? BLUE : 0xc8452c })),
  moving: [
    { name: 'rad', at: wheelAt, ry: LIFT.a, build: (_t, a) => buildWheel(renaissance(kit, a), a), move: (o, t) => { o.rotation.z = liftY(t) / LIFT.wheel; } },
    { name: 'ritzel', at: pinionAt, ry: LIFT.a, build: (_t, a) => buildPinion(renaissance(kit, a), a), move: (o, t) => { o.rotation.z = (-liftY(t) / LIFT.wheel) * (28 / 9); } },
    ...[1, -1].map((s) => ({ name: s > 0 ? 'korb1' : 'korb2', at: cageAt(s), ry: LIFT.a, build: (_t: UrzeitBuilder, a: Antik) => buildCage(renaissance(kit, a), s > 0 ? 0 : 5), move: (o: THREE.Object3D, t: number) => { o.position.y = s > 0 ? liftY(t) : TOP - liftY(t); } })),
    { name: 'glocke', at: bellAt, build: (_t, a) => buildBell(renaissance(kit, a)), move: (o, t) => { o.rotation.x = bellAngle(t); } },
    ...FACES.flatMap((f, i) => [true, false].map((long) => ({ name: `zeiger${i}${long ? 'g' : 'k'}`, at: clockAt(f), ry: f, build: (_t: UrzeitBuilder, a: Antik) => buildHand(renaissance(kit, a), long), move: (o: THREE.Object3D, t: number) => { o.rotation.z = long ? minute(t) : hour(t); } }))),
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const M = renaissance(kit, a);
    buildPlaza(M, a, t); buildCourt(M, a, t); buildHall(M, a); buildHouse(M, a); buildKeep(M); buildGate(M, a);
    buildCurtain(M, WEST, 61, 0); buildCurtain(M, EAST, 71);
    t.b.within(frame(C), () => buildTreeWorks(M));
    const w = WEST[0].clone().lerp(WEST[1], 0.5), wd = WEST[1].clone().sub(WEST[0]), wa = Math.atan2(-wd.z, wd.x) + Math.PI, wo = v3(Math.sin(wa), 0, Math.cos(wa)).multiplyScalar(WT / 2);
    steps(M, w.clone().add(wo), wa, 2.0, 350);
    t.b.within(frame(v3(0, P, 0)), () => fireplace(t, v3(FIRE.x, 0, FIRE.z), FIRE_R, 1200, 20));
  },
});

export const palazzoModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9); Höhe = Hof. */
export const PALAZZO_WORK: WorkSpot[] = [
  { at: [-3.2, 4.4], y: P, face: 3.7, job: 'belädt die Körbe des Aufzugs zur Plattform am Baum', path: [[0, 11.2], [0, 5.3], [-3.2, 4.4]] },
  { at: [1.6, 10.9], y: 0.1, face: 0, job: 'hält Wache vor dem Portal', path: [[1.9, 11.5], [1.6, 10.9]] },
  { at: [2.9, 5.6], y: P, face: 3.0, job: 'hütet das Ratsfeuer', path: [[0, 11.2], [0, 5.6], [2.9, 5.6]] },
];

/** Palazzo fürs Spiel: Ratsfeuer, Feuerkörbe, Banner, Seile, schaukelnde Laternen, Rauch, Tauben und fallende Blätter kommen als Effekte dazu. */
export function buildPalazzo(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  fireEffects(g, daylight, anims, FIRE, FIRE_R, 1200, { intensity: 8, range: 11 });
  // Ein Seil läuft über das Rad, an jedem Ende hängt ein Korb
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), ropes = [1, -1].map((s) => ({ s, o: cord(g, mat, 0.03) }));
  const hang = (t: number) => { for (const { s, o } of ropes) { const c = cageAt(s); stretch(o, c.clone().setY(c.y + 2.05 + (s > 0 ? liftY(t) : TOP - liftY(t))), c.clone().setY(LIFT.y)); } };
  hang(0); anims.push(hang);
  // Laternen in den Ästen schaukeln leicht
  const lamps = swarm(g, LAMPS.length, (b) => buildLamp(b, renMaterials(kit))), e = new THREE.Euler();
  const sway = (t: number) => { LAMPS.forEach((p, i) => lamps.put(i, p, e.set(0.07 * Math.sin(t * 0.9 + i * 1.7), i, 0.07 * Math.sin(t * 0.7 + i * 2.3)))); lamps.done(); };
  sway(0); anims.push(sway);
  addLampGlow(g, daylight, LAMPS.map((p) => p.clone().add(v3(0, -LAMP_ROPE, 0))), 2.6);
  const sheets: Sheet[] = [-1, 1].map((s) => ({ at: v3(s * GT.x, 3.75, GT.z + GT.r + 0.12), ry: 0, w: 0.9, h: 2.3, color: s < 0 ? BLUE : 0xc8452c, trim: 0xf2d27a, seed: 5 + s, wind: 0.6, tree: 0xf2d27a }));
  clothLine(g, kit, anims, sheets);
  for (const x of [-3.2, 4.3]) addSoftSmoke(g, daylight, anims, v3((HALL.x0 + HALL.x1) / 2 - 0.5 + x, E + 3.7, (HALL.z0 + HALL.z1) / 2 - 1.05), { opacity: 0.4, size: 0.8, height: 3.6, tone: 0.8 });
  addCirclingDoves(g, daylight, anims, { centerX: 0, centerY: 18.5, centerZ: C.z, radiusX: 10, radiusZ: 10, count: 7, seed: 4 });
  const leaves = new THREE.Group();
  leaves.position.copy(C); g.add(leaves);
  fallingLeaves(leaves, anims, { r: 8.5, from: 22.5, to: P + 0.1, n: 20, size: 0.24 });
  return g;
}
