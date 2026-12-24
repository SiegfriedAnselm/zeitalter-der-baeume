// Wohnhaus, Aussehen je Epoche 2–6 (k_house1). Im Spiel hat das Wohnhaus keine Ausbaustufen; deshalb wechselt sein Aussehen mit der Epoche.
// Immer dieselbe Familie: hinten das Haus mit der Tür in der Mitte, links die Bank mit dem geschnitzten Mammut, rechts die Schaukel der Kinder, dazwischen der Weg.
// 2 rundes Lehmhaus, 3 Haus mit Dachterrasse (Knossos, Thera), 4 verputztes Haus mit Säulenvorbau und Weinlaube,
// 5 steinernes Haus mit Treppengiebel und Erker, 6 Stadthaus mit Loggia. Meter (Platz 4 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { crown, stoneWall } from './antikhof';
import * as B from './bronze';
import { addSoftSmoke } from './effekte';
import { stack } from './esse';
import { daubDots, daubSpiral, daubStripe, daubWall, doorFrame, log, OCHRE as EARTH_RED, POLE, pot, roundWall, thatch } from './jungstein';
import { hash01 } from './kit';
import { chamber, cornice, gableRoof, OAK, OAK_DARK, onFace, QUOIN, quoins, ROOF, steppedGable, wall, type Box } from './mittelalter';
import { ASHLAR_TONES, arcade, balustrade, boxTree, CORNICE_H, facade, hipRoof, slimColumn, starCornice, stringCourse, type Bay } from './renaissance';
import type { Kits, StageSpec, Stages } from './stufen';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, seat, STRAW, yard } from './urzeit';
import { clothLine, LINEN, WOOL, type Sheet } from './weben';
import { toyMammoth } from './wohnhaus';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Garten der Familie ──────────────────────────────
const rim = (a: number) => 3.6 + 0.12 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 151) - 0.5) * 0.5;
const SEAT = { at: v3(-2.45, 0, 1.75), ry: 0.62 }, SWING = { at: v3(2.45, 0, 1.75), ry: -0.55, y: 1.86, w: 0.24 };
const ground = ({ t }: Kits, grass = 110) => {
  yard(t, 3.94, rim, (x, z, c) => { c.lerp(new THREE.Color(0xe8d2a6), Math.exp(-Math.pow(x / 0.6, 2)) * smoothstep(z, 0.4, 1.4) * 0.65); });
  dressYard(t, 3.92, rim, 70, grass, (x, z) => Math.hypot(x, z) > 3.0 && !(Math.abs(x) < 0.75 && z > 0));
};
/** Weg aus Trittplatten vom Hofrand zur Tür. */
function walk({ b }: Kits, mat: THREE.Material, tones: number[], z0: number, seed: number) {
  const n = b.far ? 5 : 8;
  for (let i = 0; i < n; i++) { const d = (3.45 - z0) / n, z = z0 + (i + 0.5) * d; for (const s of b.far ? [0] : [-1, 1]) b.slab(mat, s ? (s < 0 ? -0.5 : 0.02 + (i % 2) * 0.16) : -0.5, s ? (s < 0 ? -0.02 + (i % 2) * 0.16 : 0.5) : 0.5, 0, 0.045, z - d / 2 + 0.02, z + d / 2 - 0.02, pick(tones, seed + i * 3 + s), { bev: 0.015 }); }
}
/** Gestell der Schaukel: zwei Böcke und ein Balken. */
function swingFrame(k: Kits, mat: THREE.Material, color: number, head: number, thick: number) {
  k.b.within(frame(SWING.at, SWING.ry), () => {
    for (const s of [-1, 1]) for (const e of [-1, 1]) k.b.beam(mat, v3(s * 0.62, -0.03, e * 0.42), v3(s * 0.56, SWING.y + 0.05, e * 0.03), thick, thick, shade(color, s + e * 3 + 7, 0.08), { bevel: 0.25 });
    k.b.beam(mat, v3(-0.76, SWING.y + 0.05, 0), v3(0.76, SWING.y + 0.05, 0), thick * 1.15, thick * 1.15, shade(color, 5, 0.08), { bevel: 0.25 });
    for (const s of [-1, 1]) k.b.blob(mat, v3(s * 0.79, SWING.y + 0.05, 0), thick * 0.8, thick * 0.8, thick * 0.8, new THREE.Color(head), 1, 1, 0, k.far ? 5 : 12, k.far ? 3 : 8);
  });
}
/** Die Schaukel selbst: schwingt leise im Wind, immer wieder etwas höher. */
const swing = (color: number) => ({
  name: 'schaukel', at: SWING.at.clone().setY(SWING.y), ry: SWING.ry,
  build: ({ b, a }: Kits) => { for (const s of [-1, 1]) b.beam(a.bronze.wood, v3(s * SWING.w, 0, 0), v3(s * SWING.w, -1.34, 0), 0.022, 0.022, new THREE.Color(0xd8b684), { bevel: 0 }); b.block(a.bronze.wood, 0, -1.36, 0, 0.62, 0.05, 0.24, shade(color, 3, 0.05), 'x', 0.2); },
  move: (o: THREE.Object3D, t: number) => { o.rotation.x = (0.2 + 0.09 * Math.sin(t * 0.37)) * Math.sin(t * 2.6); },
});
/** Bank aus Platte und zwei Füßen, darauf das Mammut der Kinder. */
function bench(k: Kits, mat: THREE.Material, tint: (s: number) => THREE.Color, h = 0.42) {
  k.b.within(frame(SEAT.at, SEAT.ry), () => { for (const s of [-1, 1]) k.b.slab(mat, s * 0.42 - 0.09, s * 0.42 + 0.09, 0, h - 0.08, -0.15, 0.15, tint(s + 2), { bev: 0.01 }); k.b.slab(mat, -0.65, 0.65, h - 0.08, h, -0.2, 0.2, tint(5), { bev: 0.025, under: true }); });
  toy(k, h);
}
const toy = (k: Kits, h: number) => { if (!k.far) k.b.within(frame(SEAT.at.clone().add(v3(0.2, h, -0.1)), 0.9), () => toyMammoth(k.t)); };
/** Beet mit Kohl und Blumen, eingefasst; Ursprung = Mitte. */
function bed(k: Kits, at: V, ry: number, w: number, d: number, edge: THREE.Material, tint: (s: number) => THREE.Color, seed: number) {
  const { b, a } = k;
  b.within(frame(at, ry), () => {
    for (const s of [-1, 1]) { b.slab(edge, -w / 2 - 0.05, w / 2 + 0.05, 0, 0.13, s * d / 2 - 0.05, s * d / 2 + 0.05, tint(seed + s), { bev: 0.015 }); b.slab(edge, s * w / 2 - 0.05, s * w / 2 + 0.05, 0, 0.13, -d / 2 + 0.05, d / 2 - 0.05, tint(seed + 5 + s), { bev: 0.015 }); }
    b.quad(k.t.m.soil, v3(-w / 2, 0.08, d / 2), v3(w / 2, 0.08, d / 2), v3(w / 2, 0.08, -d / 2), v3(-w / 2, 0.08, -d / 2), new THREE.Color(0xa87e52), 1);
    const n = Math.round(w / 0.27);
    for (let i = 0; i < n; i++) { const px = lerp(-w / 2, w / 2, (i + 0.5) / n); if (i % 2) for (const e of [-1, 1]) B.tuft(b, a.bronze, px, e * d * 0.22, 0.26, seed + i * 3 + e, [0xe8503c, 0xf0b040, 0xfaf0e0][(i + e + 1) % 3]); else b.blob(k.t.m.plant, v3(px, 0.16, 0), 0.13, 0.11, 0.13, shade(0x86ad52, seed + i, 0.15), seed + i, 0.8, 0.12, k.far ? 5 : 12, k.far ? 3 : 7); }
  });
}
/** Ranken an einer Wand: Stamm und Blätter, dazwischen Blüten oder Trauben. `at(u, v)` liefert den Punkt, `out` die Richtung nach außen. */
function creeper(k: Kits, stem: V[], spots: (i: number) => V, n: number, out: V, bloom: number, seed: number) {
  const { b, a, far } = k, N = far ? Math.round(n / 9) : n;
  b.tube(a.m.wood, stem, [0.035, 0.028, 0.02], new THREE.Color(0x8a6848), far ? 4 : 6);
  for (let i = 0; i < N; i++) {
    const p = spots(i), s = (far ? 0.26 : 0.1) * (0.7 + hash01(seed + i) * 0.6), q = hash01(seed + i * 3) * TAU, side = v3(out.z, 0, -out.x), up = v3(0, 1, 0), u = side.clone().multiplyScalar(Math.cos(q) * s).addScaledVector(up, Math.sin(q) * s), w = side.clone().multiplyScalar(-Math.sin(q) * s * 0.7).addScaledVector(up, Math.cos(q) * s * 0.7).addScaledVector(out, s * 0.35);
    b.quad(a.m.plant, p.clone().sub(u), p.clone().sub(w), p.clone().add(u), p.clone().add(w), i % 9 === 4 ? shade(bloom, seed + i, 0.1) : shade(i % 4 ? 0x7da548 : 0xa4b850, seed + i, 0.18));
  }
}
const SMOKE = { opacity: 0.28, size: 0.6, height: 2 };
/** Rauch und wehende Wäsche. */
const alive = (smoke: V, sheets: Sheet[]): StageSpec['effects'] => (g, daylight, anims, kit) => { addSoftSmoke(g, daylight, anims, smoke, SMOKE); clothLine(g, kit, anims, sheets); };

// ── Epoche 2: rundes Lehmhaus ───────────────────────
const RH = v3(0, 0, -1.05), HR = 2.12, EAVE = 2.72;
function roundhouse(k: Kits) {
  const { t, x, b, far } = k, at = roundWall(RH, HR), L = TAU * HR, S = TAU * EAVE, door = { s: 0, y: 0.05, w: 0.95, h: 1.62, door: true }, win = (q: number) => ({ s: q * HR, y: 0.9, w: 0.46, h: 0.46 });
  ground(k);
  const holes = [door, win(0.72), win(-0.72), win(2.2), win(-2.2)], off = (s: number) => holes.some((q) => Math.abs(s - q.s) < q.w / 2 + 0.16);
  daubWall(x, at, { s0: -L / 2, s1: L / 2, top: 1.95, seed: 4000, tint: 0xfbdfae, closed: true, holes, posts: 1.4, cell: 0.28, dado: [0.36, EARTH_RED], bare: far ? [] : [{ s: 1.3 * HR, y: 0.8, rs: 0.32, ry: 0.32 }] });
  doorFrame(x, at, door, 4010, 0.1);
  daubStripe(x, at, -L / 2, L / 2, 1.62, 0.055, EARTH_RED, off, 0.05, 0.3); daubDots(x, at, -L / 2, L / 2, 1.45, 0.032, 0.2, 0x7a4a2e, off);
  for (const s of [-1, 1]) for (const q of [1.18, 1.62]) daubSpiral(x, at, s * q * HR, 0.95, 0.2, q > 1.4 ? 0x7a4a2e : 0x9c4a2c, { dir: s as 1 | -1 });
  thatch(x, (s, q) => { const a = (s / S) * TAU, r = lerp(EAVE, 0.1, q); return pol(a, r, lerp(1.72, 4.7, q) - 0.14 * Math.sin(Math.min(1, Math.max(0, q)) * Math.PI)).add(RH); }, { S, closed: true, courses: 7, run: 3.95, thick: 0.2, seed: 4020, density: 0.4, cell: 0.26, weight: (q) => 1 - q * 0.8 });
  b.within(frame(RH.clone().setY(4.55)), () => { b.lathe(x.m.straw, [[0.36, 0], [0.28, 0.2], [0.14, 0.36], [0.21, 0.56], [0.12, 0.72], [0.001, 0.78]], far ? 10 : 18, (q) => pick(STRAW, Math.floor(q * 3))); t.coil(v3(0, 0.35, 0), v3(0, 1, 0), 0.15, 5, 0.02, 4030); });
  // Gewebter Vorhang, halb zur Seite gezogen
  B.hungCloth(b, k.a.bronze, v3(-0.21, 1.66, RH.z + HR - 0.07), 0.5, 1.42, WOOL.ochre, 4035, WOOL.madder);
  // Garten: Sitzstamm, Schaukel, Beet, Töpfe
  seat(t, SEAT.at, SEAT.ry, 1.1, 0.17, 4040, [0xc78552, 0xf5e3c4, 0x8f5732]); toy(k, 0.36);
  swingFrame(k, t.m.wood, POLE, 0xc4512c, 0.075);
  for (const [i, [px, pz, h]] of ([[-0.95, 1.4, 0.5], [-1.35, 1.2, 0.36], [0.98, 1.42, 0.42]] as const).entries()) pot(x, i === 1 ? 'kumpf' : 'jar', 'cream', v3(px, 0.01, pz), h, 4050 + i);
  for (const [i, e] of LINE2.entries()) log(x, v3(e.x, -0.05, e.z), v3(e.x, 1.62, e.z), 0.045, 0.036, POLE, 4060 + i, 0.012);
  t.tube(t.m.rope, [LINE2[0].clone().setY(1.52), LINE2[1].clone().setY(1.52)], 0.009, v3(0, 1, 0), new THREE.Color(0xd8b684), { sides: 4 });
}
const LINE2 = [v3(-3.45, 0, 0.1), v3(-3.15, 0, 1.45)];
const between = (p: V, q: V, y: number, sheets: Array<[k: number, w: number, h: number, color: number, trim?: number]>, seed: number): Sheet[] => { const ry = Math.atan2(-(q.z - p.z), q.x - p.x); return sheets.map(([k, w, h, color, trim], i) => ({ at: p.clone().lerp(q, k).setY(y), ry, w, h, color, trim, seed: seed + i * 7, wind: 0.7 })); };

// ── Epoche 3: Haus mit Dachterrasse ─────────────────
const F3 = 0.26, LOW: B.Body = { x0: -2.4, x1: 2.4, z0: -3.15, z1: 0.05, top: 2.72 }, UP: B.Body = { x0: -2.4, x1: 0.35, z0: -3.15, z1: -0.95, top: 4.85 };
function terraceHouse(k: Kits) {
  const { b, a, far, t } = k, m = a.bronze, h = (x: number, y = 0.98, w = 0.62, hh = 0.86): B.Hole => ({ x, y, w, h: hh }), y0 = LOW.top;
  ground(k); walk(k, m.stone, B.STONE_TONES, 0.98, 4100);
  b.slab(m.stone, LOW.x0 - 0.1, LOW.x1 + 0.1, 0, F3, LOW.z0 - 0.1, 0.72, pick(B.STONE_TONES, 4101), { bev: 0.03 }); b.within(frame(v3(0, 0, 0.72)), () => B.steps(b, m, 1.5, F3, 1, 4102, 0.26));
  B.wing(b, m, LOW, F3, 0.3, 4110, { front: { windows: [h(-1.55), h(1.55)], doors: [{ x: 0, y: 0.02, w: 0.95, h: 1.8, open: 0 }] }, left: { windows: [h(0.4)] }, right: { windows: [h(-0.5)], shutters: true }, back: { windows: [h(-1.2), h(1.2)] } });
  B.wing(b, m, UP, y0, 0.26, 4130, { front: { windows: [h(-0.62, 0.7, 0.6, 0.8)], doors: [{ x: 0.62, y: 0.05, w: 0.72, h: 1.6, open: 0 }], plain: true }, left: { windows: [h(0, 0.65)], plain: true }, right: { windows: [h(0, 0.65)], plain: true }, back: { windows: [h(0, 0.65)], plain: true } }, 0xf0c37a, B.BLUE);
  B.onSide(b, UP, 'front', (w) => B.stripe(b, m, w, 1.78, 0.12, B.BLUE), y0);
  // Vordach auf zwei roten Säulen
  for (const s of [-1, 1]) B.column(b, m, s * 0.95, 0.56, F3, 2.2, 0.62, 4140 + s);
  b.block(m.wood, 0, 2.27, 0.56, 2.4, 0.14, 0.24, shade(B.WOOD, 4141), 'x', 0.06); for (let i = 0; i < (far ? 3 : 8); i++) b.block(m.wood, lerp(-1.1, 1.1, i / (far ? 2 : 7)), 2.39, 0.36, 0.1, 0.1, 0.78, shade(B.WOOD_LIGHT, 4142 + i), 'z', 0.1); b.slab(m.plaster, -1.26, 1.26, 2.44, 2.54, 0.04, 0.8, new THREE.Color(0xf0dcb4), { bev: 0.02, under: true });
  B.horns(b, m, v3(0, 2.54, 0.6), 0.5);
  // Terrasse: Sonnensegel, Töpfe, Kissen, Leiter aufs obere Dach
  for (const x of [0.72, 2.16]) for (const z of [-2.85, -1.05]) b.block(m.wood, x, (y0 + 4.5) / 2, z, 0.08, 4.5 - y0, 0.08, shade(B.RED, x + z), 'y', 0.12);
  for (const z of [-2.85, -1.05]) b.beam(m.wood, v3(0.6, 4.52, z), v3(2.28, 4.52, z), 0.07, 0.07, shade(B.WOOD, z + 9));
  for (const flip of [false, true]) b.grid(m.cloth, range(0.62, 2.26, far ? 6 : 24), range(-3.0, -0.75, far ? 3 : 12), (x, z) => ({ p: v3(x, 4.6 - 0.17 * Math.sin(((z + 2.85) / 1.8) * Math.PI) * (z > -2.85 && z < -1.05 ? 1 : 0.6) - (flip ? 0.012 : 0), z), uv: [x, z], c: new THREE.Color(Math.floor(((x - 0.62) / 1.64) * 6 - 1e-4) % 2 ? B.CREAM : 0xc4472e) }), { flip });
  B.ladder(b, m, v3(-0.35, y0 + 0.02, -0.28), v3(-0.35, UP.top + 0.55, -0.88), v3(1, 0, 0), 0.36, 4150);
  B.flowerPot(b, m, v3(2.08, y0 + 0.02, -0.3), 0.19, 4151, 0xd8402c); B.flowerPot(b, m, v3(-2.08, y0 + 0.02, -0.3), 0.19, 4152, 0xf0b040); B.jar(b, m, v3(1.55, y0 + 0.02, -2.75), 0.62, 4153); B.jar(b, m, v3(2.05, y0 + 0.02, -2.45), 0.45, 4154);
  for (const [i, c] of [0x4a869e, 0xe0a53c].entries()) b.blob(m.cloth, v3(1.05 + i * 0.6, y0 + 0.12, -1.55), 0.27, 0.1, 0.23, new THREE.Color(c), i, 0.7, 0.03, far ? 6 : 16, far ? 3 : 8);
  // Hof: Lehmbank, Schaukel, Krüge am Eingang
  bench(k, m.plaster, (s) => shade(s === 5 ? 0xf6e6c4 : B.RED, s, 0.04)); swingFrame(k, m.wood, B.RED, B.BLUE, 0.085);
  B.jar(b, m, v3(-1.75, F3, 0.4), 0.85, 4160); B.jar(b, m, v3(-2.15, F3, 0.42), 0.55, 4161); B.jar(b, m, v3(1.95, F3, 0.42), 0.68, 4162);
  for (const [i, p] of LINE3.entries()) b.block(m.wood, p.x, (y0 + 4.3) / 2 - 0.1, p.z, 0.06, 4.4 - y0, 0.06, shade(B.WOOD, 4170 + i), 'y', 0.1);
  t.tube(t.m.rope, [LINE3[0].clone().setY(4.12), LINE3[1].clone().setY(4.12)], 0.009, v3(0, 1, 0), new THREE.Color(0xd8b684), { sides: 4 });
}
const LINE3 = [v3(0.62, 0, -0.2), v3(1.8, 0, -0.2)];

// ── Epoche 4: verputztes Haus mit Säulenvorbau ──────
const P4 = 0.36, H4: Box = { x0: -2.4, x1: 2.4, z0: -3.2, z1: -0.25 }, E4 = 4.35, R4 = 5.7;
function villa(k: Kits) {
  const { a, b, far, t } = k, { m, bronze } = a, W = H4.x1, zc = (H4.z0 + H4.z1) / 2, d = (H4.z1 - H4.z0) / 2, H = E4 - P4, wallTint = 0xf8e4bc, red = 0xb4492f;
  ground(k); walk(k, m.marble, A.PAVING, 1.62, 4200);
  b.slab(m.marble, -W - 0.12, W + 0.12, 0, P4 / 2, H4.z0 - 0.12, H4.z1 + 0.14, A.marble(4201), { bev: 0.02 }); b.slab(m.marble, -W - 0.05, W + 0.05, P4 / 2, P4, H4.z0 - 0.05, H4.z1 + 0.06, A.marble(4202), { bev: 0.02 });
  for (let i = 0; i < 2; i++) b.slab(m.marble, -1.35 - i * 0.14, 1.35 + i * 0.14, 0, P4 - i * 0.18, H4.z1 + 0.05, 0.98 + i * 0.3, A.marble(4203 + i), { bev: 0.02 });
  const win = (x: number, y: number, w = 0.6, h = 0.95) => ({ x, y, w, h }), sides = { front: [{ x: 0, y: 0.01, w: 0.95, h: 1.95, door: true }, win(-1.6, 0.85), win(1.6, 0.85), win(-1.6, 2.7), win(1.6, 2.7)], back: [win(-1.3, 2.7), win(1.3, 2.7), win(0, 0.95)], left: [win(0, 2.7), win(0.2, 0.95)], right: [win(0, 2.7), win(0, 0.95)] };
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, H4, f, P4, (w) => {
    stoneWall(a, w, H, sides[f], 4210, { plaster: wallTint });
    // Roter Sockel, Gurt aus Marmor zwischen den Geschossen, Kranz unter dem Dach
    const cut = f === 'front' ? 0.62 : 0; for (const [x0, x1] of cut ? [[-w / 2, -cut], [cut, w / 2]] : [[-w / 2, w / 2]]) { b.slab(bronze.plaster, x0, x1, 0, 0.62, -0.02, 0.022, new THREE.Color(red), { bev: 0 }); b.slab(m.marble, x0, x1, 0.62, 0.7, -0.02, 0.05, A.marble(4212), { bev: 0.01, under: true }); }
    b.slab(m.marble, -w / 2 - 0.06, w / 2 + 0.06, 2.3, 2.42, -0.02, 0.075, A.marble(4213), { bev: 0.015, under: true }); b.band(m.paint, v3(-w / 2, H - 0.27, 0.012), v3(w / 2, H - 0.27, 0.012), v3(w / 2, H - 0.1, 0.012), v3(-w / 2, H - 0.1, 0.012), A.BAND.meander, w / 0.17); b.slab(m.marble, -w / 2 - 0.1, w / 2 + 0.1, H - 0.1, H + 0.02, -0.02, 0.12, A.marble(4214), { bev: 0.02, under: true });
  });
  for (const s of [-1, 1]) B.gableField(b, bronze, s * W, zc, d, E4, R4 - E4 - 0.05, s, wallTint);
  B.tileRoof(b, bronze, -W - 0.28, W + 0.28, zc, d, E4 + 0.04, R4, 0.3, 7, 4220, 0.24);
  for (const s of [-1, 1]) A.palmette(b, m.gold, frame(v3(s * (W + 0.22), R4 + 0.1, zc)).multiply(new THREE.Matrix4().makeScale(0.45, 0.5, 0.45)), new THREE.Color(A.GOLD), 7, !far);
  // Säulenvorbau mit kleinem Giebel
  const cz = 0.68, hz = (cz - H4.z1) / 2 + 0.1, eave = 2.55;
  for (const s of [-1, 1]) A.column(b, m, s * 0.98, cz, P4, eave - P4, 0.15, 4230 + s, 16);
  crown(b, m, { x: 0, z: (cz + H4.z1) / 2 + 0.1, hx: 1.16, hz, y: eave, k: 0.36, axesX: [-0.98, 0, 0.98], axesZ: [0], seed: 4231, sides: ['front', 'left', 'right'], slope: 0.42 });
  stack(b, m, v3(-1.45, R4 - 0.95, zc - 0.35), 0.24, 0.2, 1.25, 4235, { tones: A.TILES, soot: 0.25 });
  // Weinlaube über der Bank
  const x0 = -3.35, x1 = -1.72, z0 = 0.35, z1 = 1.85, top = 2.15;
  for (const [x, z] of [[x0, z0], [x1, z0], [x0 + 0.1, z1], [x1, z1]]) A.column(b, m, x, z, 0.03, top - 0.05, 0.075, 4240 + x + z, 10);
  for (const z of [z0, z1]) b.block(m.wood, (x0 + x1) / 2, top + 0.03, z, x1 - x0 + 0.35, 0.1, 0.1, shade(A.OAK, z), 'x', 0.12); for (let i = 0; i < 6; i++) b.block(m.wood, lerp(x0, x1, i / 5), top + 0.11, (z0 + z1) / 2, 0.06, 0.07, z1 - z0 + 0.4, shade(A.OAK, i + 20), 'z', 0.12);
  creeper(k, range(0, 1, 14).map((q) => v3(x0 + Math.sin(q * 11) * 0.1, q * (top + 0.15), z0 + Math.cos(q * 11) * 0.1)), (i) => v3(lerp(x0 - 0.15, x1 + 0.15, hash01(i * 3 + 1)), top + 0.14 + hash01(i * 3) * 0.16 - (i % 5 ? 0 : 0.3 * hash01(i)), lerp(z0 - 0.15, z1 + 0.15, hash01(i * 3 + 2))), 520, v3(0.6, 0.6, 0.5), 0xb0c860, 4250);
  for (let g = 0; g < (far ? 0 : 9); g++) { const p = v3(lerp(x0 + 0.1, x1 - 0.1, hash01(g + 70)), top - 0.02, lerp(z0 + 0.1, z1 - 0.1, hash01(g + 90))); for (let j = 0; j < 12; j++) b.blob(m.marble, p.clone().add(pol(j * 2.4, 0.055 * (1 - j / 12), (-j / 12) * 0.2)), 0.026, 0.026, 0.026, shade(g % 3 ? 0x6a3a78 : 0x9ab84a, j + g, 0.15), 1, 1, 0, 6, 4); }
  bench(k, m.marble, (s) => A.marble(s + 4260)); swingFrame(k, m.wood, A.OAK, A.GOLD, 0.085);
  A.cypress(b, m, v3(3.12, 0, -1.7), 3.9, 3); A.cypress(b, m, v3(-3.12, 0, -1.7), 3.6, 5);
  A.amphora(b, m, v3(1.75, 0, 0.35), 0.85, 4270); A.amphora(b, m, v3(2.18, 0, 0.2), 0.62, 4271);
  for (const [i, p] of LINE4.entries()) b.block(m.wood, p.x, 0.92, p.z, 0.07, 1.9, 0.07, shade(A.OAK, i + 40), 'y', 0.12);
  t.tube(t.m.rope, [LINE4[0].clone().setY(1.78), LINE4[1].clone().setY(1.78)], 0.009, v3(0, 1, 0), new THREE.Color(0xd8b684), { sides: 4 });
}
const LINE4 = [v3(3.4, 0, -0.75), v3(3.25, 0, 0.75)];

// ── Epoche 5: steinernes Haus mit Treppengiebel ─────
const H5: Box = { x0: -2.3, x1: 2.3, z0: -3.25, z1: -0.1 }, E5 = 4.55, RISE5 = 2.3, U5 = 2.4;
function stoneHouse(k: Kits) {
  const { M, a, b, far, t } = k, { m } = M, W = H5.x1, zc = (H5.z0 + H5.z1) / 2, hz = (H5.z1 - H5.z0) / 2, stone = (s: number) => pick(QUOIN, 4300 + s), pt = (x: number, y: number) => ({ x, y, w: 0.72, h: 1.05, arch: 'point' as const, kind: 'twin' as const });
  ground(k); walk(k, m.stone, QUOIN, 0.62, 4301);
  b.slab(m.stone, -0.85, 0.85, 0, 0.1, H5.z1, 0.55, stone(1), { bev: 0.02 });
  onFace(b, H5, 'front', 0, (w) => { wall(M, w, E5, [{ x: 0, y: 0.1, w: 0.95, h: 1.45, arch: 'point', kind: 'door' }, pt(-1.5, 0.95), pt(1.5, 0.95), pt(-1.55, U5 + 0.6), pt(1.55, U5 + 0.6)], 4310); for (const s of [-1, 1]) b.within(frame(v3(s * 1.5, 0, 0)), () => cornice(M, 1.55, U5 - 0.02, 4311 + s)); b.within(frame(v3(0, E5, 0)), () => steppedGable(M, W, RISE5, 5, 4312, 0.4)); });
  onFace(b, H5, 'back', 0, (w) => { wall(M, w, E5, [pt(-1.1, U5 + 0.6), pt(1.1, U5 + 0.6), pt(0, 0.95)], 4315); cornice(M, w, U5 - 0.02, 4316); b.within(frame(v3(0, E5, 0)), () => steppedGable(M, W, RISE5, 5, 4317, 0.4)); });
  for (const f of ['left', 'right'] as const) onFace(b, H5, f, 0, (w) => { wall(M, w, E5, [pt(0, U5 + 0.6), pt(f === 'left' ? 0.6 : -0.6, 0.95)], 4320); cornice(M, w, U5 - 0.02, 4321); cornice(M, w + 0.1, E5 - 0.16, 4322, true); });
  for (const s of [-1, 1]) for (const e of [-1, 1]) quoins(M, s * W, e < 0 ? H5.z0 : H5.z1, s, e, 0, E5, 4325 + s + e * 3, 0.65);
  b.within(frame(v3(0, 0, zc), Math.PI / 2), () => gableRoof(M, { L: hz - 0.36, d: W, y: E5 + 0.02, rise: RISE5, over: 0.24, seed: 4330, w: 0.24, e: 0.24 }));
  // Rundfenster im Giebel mit steinernem Kreuz und Ring
  for (const [z, ry] of [[H5.z1, 0], [H5.z0, Math.PI]]) b.within(frame(v3(0, E5 + ((RISE5 + 0.75) / 6) * 2.7, z), ry), () => {
    for (const [w, h] of [[0.62, 0.06], [0.06, 0.62]]) b.slab(m.stone, -w / 2, w / 2, -h / 2, h / 2, 0.02, 0.075 + w * 0.01, stone(20), { bev: 0.01 });
    b.within(frame(v3(0, 0, 0.02), 0, Math.PI / 2), () => b.lathe(m.stone, [[0.13, 0], [0.13, 0.07], [0.19, 0.07], [0.19, 0]], far ? 8 : 20, () => stone(21)));
  });
  // Erker über der Tür
  const w = 0.78, z1 = H5.z1 + 0.62, y0 = 2.58, y1 = 4.1;
  for (const s of [-0.56, 0, 0.56]) for (const [i, [d, y]] of ([[0.22, 2.16], [0.4, 2.3], [0.58, 2.44]] as const).entries()) b.slab(m.stone, s - 0.11, s + 0.11, y, y + 0.14, H5.z1 - 0.02, H5.z1 + d, stone(10 + i + s * 9), { bev: 0.03, under: true });
  b.slab(m.stone, -w - 0.06, w + 0.06, y0, y0 + 0.12, H5.z1 - 0.02, z1 + 0.06, stone(14), { bev: 0.03, under: true });
  const E: Box = { x0: -w, x1: w, z0: H5.z1, z1 }; onFace(b, E, 'front', y0 + 0.12, (q) => { wall(M, q, y1 - y0 - 0.12, [{ x: 0, y: 0.32, w: 0.98, h: 0.82, arch: 'flat', kind: 'window' }], 4340, { mat: 'plaster', dry: true, tint: 0xf8e6c4 }); });
  for (const f of ['left', 'right'] as const) onFace(b, E, f, y0 + 0.12, (q) => wall(M, q, y1 - y0 - 0.12, [{ x: 0, y: 0.32, w: 0.3, h: 0.82, arch: 'flat', kind: 'window' }], 4342, { mat: 'plaster', dry: true, tint: 0xf8e6c4 }));
  for (const s of [-1, 1]) b.block(m.wood, s * (w - 0.03), (y0 + 0.12 + y1) / 2, z1 - 0.03, 0.12, y1 - y0 - 0.12, 0.12, shade(OAK_DARK, s + 3), 'y', 0.08);
  b.slab(m.stone, -w - 0.08, w + 0.08, y1, y1 + 0.1, H5.z1 - 0.02, z1 + 0.08, stone(15), { bev: 0.02, under: true });
  { const n = far ? 3 : 6, X = w + 0.14, Z = z1 + 0.16, y2 = y1 + 0.52; for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, at = (r: number) => ({ x: X * (1 - r * 0.75), z: lerp(Z, H5.z1 + 0.04, r), y: lerp(y1 + 0.09, y2, r) }), u = at(p), v = at(q), c = pick(ROOF, 4345 + i), lift = 0.035; b.quad(m.tile, v3(-u.x, u.y + lift, u.z), v3(u.x, u.y + lift, u.z), v3(v.x, v.y, v.z), v3(-v.x, v.y, v.z), c, 0.8); b.quad(m.tile, v3(-u.x, u.y, u.z), v3(u.x, u.y, u.z), v3(u.x, u.y + lift, u.z), v3(-u.x, u.y + lift, u.z), c, 0.8); for (const s of [-1, 1]) { const f = [v3(s * u.x, u.y + lift, u.z), v3(s * u.x, u.y + lift, H5.z1), v3(s * v.x, v.y, H5.z1), v3(s * v.x, v.y, v.z)]; b.quad(m.tile, ...(s > 0 ? f : [f[1], f[0], f[3], f[2]]) as [V, V, V, V], c, 0.8); } } }
  // Schornstein, Rosenstock an der Ecke
  stack(b, a.m, v3(1.25, E5 + 0.5, zc - 0.55), 0.3, 0.26, 2.75, 4350, { tones: QUOIN, soot: 0.3 });
  creeper(k, range(0, 1, 10).map((q) => v3(-2.12 + 0.1 * Math.sin(q * 9), q * 3.6, H5.z1 + 0.08)), (i) => { const v = hash01(i * 3 + 1), q = hash01(i * 3 + 2), y = 0.35 + v * 3.6, wide = 0.2 + 0.22 * soft(y * 2.4, 3, 77) + (y > 1.95 && y < 2.75 ? 0.5 * Math.sin(((y - 1.95) / 0.8) * Math.PI) : 0); return v3(-2.24 + q * wide * (1.25 - 0.5 * v), y + 0.1 * Math.sin(q * 9), H5.z1 + 0.09 + hash01(i) * 0.1); }, 330, v3(0, 0, 1), 0xd8405c, 4355);
  bed(k, v3(1.62, 0, 0.42), 0, 1.35, 0.62, m.stone, stone, 4360);
  bench(k, m.stone, (s) => stone(s + 30)); swingFrame(k, m.wood, OAK, 0x2f5f9e, 0.095);
  for (const [i, p] of LINE5.entries()) b.block(m.wood, p.x, 0.92, p.z, 0.08, 1.9, 0.08, shade(OAK, i + 40), 'y', 0.12);
  t.tube(t.m.rope, [LINE5[0].clone().setY(1.78), LINE5[1].clone().setY(1.78)], 0.009, v3(0, 1, 0), new THREE.Color(0xd8b684), { sides: 4 });
}
const LINE5 = [v3(-3.2, 0, -1.6), v3(-3.3, 0, 0.35)];

// ── Epoche 6: Stadthaus mit Loggia ──────────────────
const P6 = 0.3, H6: Box = { x0: -2.45, x1: 2.45, z0: -3.3, z1: -0.1 }, F1 = 2.75, F2 = 5.0, E6 = 7.0;
function townHouse(k: Kits) {
  const { S, a, b, far } = k, { m, r } = S, stone = (s: number) => pick(ASHLAR_TONES, 4400 + s), tint = 0xf4c98c, o = { mat: 'plaster' as const, tint }, cross = (x: number, y = 0.62): Bay => ({ x, y, w: 0.76, h: 1.15, kind: 'cross', top: 'tri' }), low = (x: number): Bay => ({ x, y: 0.72, w: 0.68, h: 0.92, kind: 'arch' });
  ground(k); walk(k, m.stone, ASHLAR_TONES, 0.98, 4401);
  b.slab(m.stone, H6.x0 - 0.12, H6.x1 + 0.12, 0, P6, H6.z0 - 0.12, H6.z1 + 0.14, stone(1), { bev: 0.03 }); for (let i = 0; i < 2; i++) b.slab(m.stone, -0.95 - i * 0.12, 0.95 + i * 0.12, 0, P6 - i * 0.15, H6.z1 + 0.14, 0.48 + i * 0.3, stone(2 + i), { bev: 0.03 });
  onFace(b, H6, 'front', P6, (w) => { facade(S, w, F1 - P6, [low(-1.6), { x: 0, y: 0.01, w: 0.98, h: 1.98, kind: 'leaf' }, low(1.6)], 4410, { mat: 'stone' }); });
  onFace(b, H6, 'front', F1, (w) => { facade(S, w, F2 - F1, [cross(-1.6), cross(0), cross(1.6)], 4412, o); stringCourse(S, w, -0.08, 4413, 0.16); });
  for (const f of ['left', 'right'] as const) { onFace(b, H6, f, P6, (w) => facade(S, w, F1 - P6, [low(0)], 4415, { mat: 'stone' })); onFace(b, H6, f, F1, (w) => { facade(S, w, E6 - F1, [cross(-0.75), cross(0.75), { x: 0, y: F2 - F1 + 0.5, w: 0.7, h: 1.0, kind: 'arch' }], 4417, o); stringCourse(S, w, -0.08, 4418, 0.16); stringCourse(S, w, F2 - F1 - 0.08, 4419); }); }
  onFace(b, H6, 'back', P6, (w) => facade(S, w, F1 - P6, [low(-1.3), low(1.3)], 4420, { mat: 'stone' })); onFace(b, H6, 'back', F1, (w) => { facade(S, w, E6 - F1, [cross(-1.3), cross(1.3), { x: 0, y: F2 - F1 + 0.5, w: 0.7, h: 1.0, kind: 'arch' }], 4421, o); stringCourse(S, w, -0.08, 4422, 0.16); stringCourse(S, w, F2 - F1 - 0.08, 4423); });
  // Loggia: vier Bögen, dahinter ein heller Raum mit Tür
  const W = H6.x1, D = 1.15, H = E6 - F2;
  b.within(frame(v3(0, F2, H6.z1)), () => {
    arcade(b, r, -W + 0.01, W - 0.01, H, 0.3, [-1.74, -0.58, 0.58, 1.74].map((x) => ({ x, r: 0.45 })), 1.28, 4430); stringCourse(S, W * 2, -0.08, 4431, 0.16);
    for (const x of [-1.16, 0, 1.16]) slimColumn(S, v3(x, 0, 0.08), 1.75, 0.08, 4432 + x);
    chamber({ b, m }, -W + 0.1, W - 0.1, 0.02, H - 0.05, -0.31, D, 4434, { tint: 0xf8d9a8 });
    b.within(frame(v3(0, 0.02, -0.31 - D + 0.03)), () => { b.slab(m.wood, -0.36, 0.36, 0, 1.5, -0.01, 0.04, shade(0x4a7ecb, 1), { bev: 0.01 }); for (const s of [-1, 1]) b.slab(m.stone, s * 0.42 - 0.06, s * 0.42 + 0.06, 0, 1.56, -0.01, 0.06, stone(20 + s), { bev: 0.01 }); b.slab(m.stone, -0.52, 0.52, 1.56, 1.68, -0.01, 0.1, stone(23), { bev: 0.02, under: true }); });
    if (!far) for (const x of [-1.74, 1.74]) B.flowerPot(b, a.bronze, v3(x, 0.03, -0.75), 0.17, 4436 + x, 0xe8503c);
    for (const x of [-1.74, -0.58, 0.58, 1.74]) balustrade(S, v3(x - 0.44, 0, -0.15), v3(x + 0.44, 0, -0.15), 4438 + x, { h: 0.5 });
  });
  for (const s of [-1, 1]) for (const e of [-1, 1]) quoins({ b, m }, s * W, e < 0 ? H6.z0 : H6.z1, s, e, F1, E6, 4440 + s + e * 3, 0.7);
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, H6, f, E6, (w) => starCornice(S, w, 0, 4445, { corner: 0.24 }));
  hipRoof(S, H6, E6 + CORNICE_H + 0.02, 1.15, 4450, 0.26);
  stack(b, a.m, v3(1.35, E6 + CORNICE_H + 0.15, -2.35), 0.3, 0.27, 1.55, 4455, { tones: ASHLAR_TONES, soot: 0.25 });
  // Balkon unter dem mittleren Fenster, Buchsbäume neben der Tür
  b.within(frame(v3(0, F1 + 0.12, H6.z1)), () => { b.slab(m.stone, -0.85, 0.85, 0, 0.12, 0, 0.56, stone(30), { bev: 0.03, under: true }); for (const s of [-0.62, 0.62]) b.beam(m.stone, v3(s, -0.32, 0.02), v3(s, 0.0, 0.42), 0.15, 0.16, stone(31 + s), { bevel: 0.1 }); balustrade(S, v3(-0.78, 0.12, 0.48), v3(0.78, 0.12, 0.48), 4460, { h: 0.5 }); for (const s of [-1, 1]) balustrade(S, v3(s * 0.78, 0.12, 0.06), v3(s * 0.78, 0.12, 0.4), 4461 + s, { h: 0.5 }); });
  for (const s of [-1, 1]) boxTree(b, r, s * 1.42, 0.55, 0, 4465 + s);
  bench(k, m.stone, (s) => stone(s + 40)); swingFrame(k, m.wood, 0x4a7ecb, 0xf2c14e, 0.095);
  bed(k, v3(-2.3, 0, 0.72), 0, 1.05, 0.5, m.stone, (s) => stone(s + 50), 4470); bed(k, v3(2.42, 0, 0.66), 0, 0.95, 0.5, m.stone, (s) => stone(s + 60), 4471);
}

// ── Tabelle ─────────────────────────────────────────
const door = (z: number, y: number, job: string) => ({ at: [0, z] as [number, number], y, face: 0, job, path: [[0, 3.8], [0, z]] as Array<[number, number]> });
const push = { at: [1.35, 2.55] as [number, number], y: 0, face: 2.2, job: 'schaukelt die Kinder an', path: [[0.5, 3.8], [0.9, 2.95], [1.35, 2.55]] as Array<[number, number]> };
/** Schlüssel = Epoche, nicht Ausbaustufe. */
export const WOHNHAUS_STUFEN: Stages = {
  2: { key: 'wohnhaus-2', distance: 55, build: roundhouse, moving: [swing(0xd9a05e)], effects: alive(v3(0, 5.1, -1.05), between(LINE2[0], LINE2[1], 1.5, [[0.3, 0.42, 0.62, WOOL.ochre, WOOL.brown], [0.72, 0.46, 0.8, WOOL.cream, WOOL.madder]], 3)), work: [door(1.75, 0, 'fegt vor der Tür'), push] },
  3: { key: 'wohnhaus-3', distance: 58, build: terraceHouse, moving: [swing(B.OCHRE)], effects: alive(v3(-1.6, UP.top + 0.25, -2.4), between(LINE3[0], LINE3[1], 4.1, [[0.28, 0.44, 0.7, WOOL.teal, WOOL.cream], [0.72, 0.42, 0.55, WOOL.madder, WOOL.ochre]], 5)), work: [door(1.6, 0, 'fegt vor der Tür'), push] },
  4: { key: 'wohnhaus-4', distance: 60, build: villa, moving: [swing(A.OAK)], effects: alive(v3(-1.45, R4 + 0.35, -2.07), between(LINE4[0], LINE4[1], 1.76, [[0.28, 0.5, 0.95, LINEN.white, LINEN.blue], [0.72, 0.46, 0.75, LINEN.raw, WOOL.madder]], 7)), work: [door(1.75, 0, 'empfängt die Gäste'), push] },
  5: { key: 'wohnhaus-5', distance: 64, build: stoneHouse, moving: [swing(OAK)], effects: alive(v3(1.25, E5 + 3.3, -2.23), between(LINE5[0], LINE5[1], 1.76, [[0.2, 0.44, 0.7, LINEN.white, LINEN.blue], [0.5, 0.5, 1.0, 0x5d86b8, LINEN.white], [0.8, 0.42, 0.65, LINEN.raw, WOOL.madder]], 9)), work: [door(1.3, 0, 'fegt vor der Tür'), push] },
  6: { key: 'wohnhaus-6', distance: 70, build: townHouse, moving: [swing(0xf0dcb0)], effects: alive(v3(1.35, E6 + CORNICE_H + 1.75, -2.35), [{ at: v3(0, F1 + 0.66, H6.z1 + 0.62), ry: 0, w: 0.95, h: 0.95, color: 0x4a7ecb, trim: 0xf2c14e, seed: 11, wind: 0.5, tree: 0xf2c14e }]), work: [door(1.4, 0, 'empfängt die Gäste'), push] },
};
