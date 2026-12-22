// Waffenkammer (Epoche 1, s_armorystore): festes Blockhaus aus dicken Stämmen auf Steinsockel, Dach aus Häuten und Fellen.
// Bemalte Schilde rundum, Schädel und gekreuzte Speere am Giebel, vorn Waffengestelle hinter Spitzpfählen. Zeichen: Schild mit Speeren.
// Schilde, Bögen, Köcher und die Waffen in den Gestellen werden mit dem Füllstand mehr oder weniger; leer bleiben Haken und Gestelle.
// Alles in Metern (Fußabdruck 3,6 m), Eingang +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { FillStage } from '../../data/map';
import type { Anim } from '../models';
import { hash01, type BauKit } from './kit';
import { bow, club, EARTH, PAINT_WHITE, quiver, rackArms, shield, stakes, weaponRack } from './krieger';
import { buildStore, dryWall, forkPost, hideRoof, planeRoof, pole, rafters, stocked, storeModel, type StoreSpec } from './lager';
import { frame, PartBin, pol, range, v3 } from './teile';
import { bark, OCHRE, peeled, skull, spear, stroke, urzeitMaterials, type UrzeitBuilder } from './urzeit';

const { lerp } = THREE.MathUtils;

const HX = 1.72, ZB = -2.75, ZF = 0.1, R = 0.125, BASE = 0.32, ROWS = 8, DOOR = 0.52;
const EAVE_Y = 2.02, TOP = 3.85, EX = 2.42, RZ0 = -3.15, RZ1 = 1.0;
const WALL_H = BASE + ROWS * R * 1.86;
const LEFT = planeRoof(v3(-EX, EAVE_Y, RZ0), v3(-EX, EAVE_Y, RZ1), v3(0, TOP, RZ0), v3(0, TOP, RZ1 + 0.15), 0.05, 5);
const RIGHT = planeRoof(v3(EX, EAVE_Y, RZ1), v3(EX, EAVE_Y, RZ0), v3(0, TOP, RZ1 + 0.15), v3(0, TOP, RZ0), 0.05, 5);

function buildWalls(t: UrzeitBuilder) {
  const { b, m, hi } = t, ZM = (ZB + ZF) / 2, long = ZF - ZB;
  // Sockel aus Feldsteinen
  for (const s of [-1, 1]) dryWall(t, (k) => v3(s * HX, 0, lerp(ZB - 0.2, ZF + 0.2, k)), () => v3(1, 0, 0), long + 0.4, () => BASE, 0.46, 13000 + s * 40);
  for (const [i, [a, c, z]] of ([[-HX, HX, ZB], [-HX, -DOOR, ZF], [DOOR, HX, ZF]] as const).entries()) dryWall(t, (k) => v3(lerp(a, c, k), 0, z), () => v3(0, 0, 1), c - a, () => BASE, 0.46, 13100 + i * 50);
  // Blockwände: an den Ecken überkreuzt, abwechselnd mit und ohne Rinde
  const wall = (y: number, p: THREE.Vector3, q: THREE.Vector3, s: number) => { const peel = hash01(s) > 0.6; t.log(p.setY(y), q.setY(y), R * 1.03, R * 0.98, { mat: peel ? m.wood : m.bark, tint: peel ? peeled(s) : bark(s), seed: s, seg: 13, rings: 7, bend: 0.008, knots: hash01(s + 1) > 0.6 ? 1 : 0 }); };
  for (let j = 0; j < ROWS; j++) {
    const y = BASE + R + j * R * 1.86, s = 13300 + j * 9, e = () => 0.26 + hash01(s + 5) * 0.1;
    for (const x of [-1, 1]) wall(y + R * 0.5, v3(x * HX, 0, ZB - e()), v3(x * HX, 0, ZF + e()), s + x);
    wall(y, v3(-HX - e(), 0, ZB), v3(HX + e(), 0, ZB), s + 3);
    if (j < 7) { wall(y, v3(-HX - e(), 0, ZF), v3(-DOOR, 0, ZF), s + 4); wall(y, v3(DOOR, 0, ZF), v3(HX + e(), 0, ZF), s + 5); } else wall(y, v3(-HX - e(), 0, ZF), v3(HX + e(), 0, ZF), s + 6);
  }
  // Giebel: immer kürzere Stämme bis unter den First
  for (const z of [ZB, ZF]) for (let j = 0; ; j++) {
    const y = WALL_H + R + j * R * 1.86, half = (EX * (TOP - 0.2 - y)) / (TOP - EAVE_Y) + 0.0;
    if (half < 0.12) break;
    wall(y, v3(-half, 0, z), v3(half, 0, z), 13500 + j * 3 + (z > ZM ? 1 : 0));
  }
  // Türrahmen, Boden, Innenraum
  for (const s of [-1, 1]) t.log(v3(s * (DOOR + 0.02), -0.03, ZF + 0.05), v3(s * (DOOR - 0.03), BASE + 7 * R * 1.86, ZF + 0.05), 0.115, 0.105, { mat: m.wood, tint: peeled(13600 + s), seed: 13600 + s, seg: 13, rings: 6, ground: true, stops: hi ? [0.9, 0.91, 1.05, 1.06] : [], paint: (y) => (y > 0.905 && y < 1.055 ? new THREE.Color(OCHRE) : null) });
  b.grid(m.stone, range(-HX, HX, 4), range(ZB, ZF + 0.2, 4), (x, z) => ({ p: v3(x, 0.03, z), uv: [x, z], c: new THREE.Color(0xcfa878) }), { flip: true });
  // Hochgerollter Fellvorhang
  t.tube(m.hide, [v3(-DOOR - 0.1, 1.86, ZF + 0.22), v3(-DOOR - 0.095, 1.86, ZF + 0.22), v3(0, 1.84, ZF + 0.22), v3(DOOR + 0.095, 1.86, ZF + 0.22), v3(DOOR + 0.1, 1.86, ZF + 0.22)], (k) => (k < 0.01 || k > 0.99 ? 0.02 : 0.115), v3(0, 1, 0), new THREE.Color(0xe2b27c), { sides: hi ? 14 : 5, vScale: 1.5 });
  for (const x of [-0.36, 0, 0.36]) t.coil(v3(x, 1.85, ZF + 0.22), v3(1, 0, 0), 0.12, 3, 0.014, 13620 + x);
}

function buildRoof(t: UrzeitBuilder) {
  const { b } = t;
  for (const s of [-1, 1]) {
    forkPost(t, v3(s * 1.95, 0, 0.8), EAVE_Y + 0.05, 0.11, v3(1, 0, 0), 13700 + s, true);
    pole(t, v3(s * 1.95, EAVE_Y + 0.09, RZ0 + 0.1), v3(s * 1.95, EAVE_Y + 0.09, RZ1 + 0.05), 0.085, 13710 + s, { ties: [0.93] });
    pole(t, v3(s * 1.95, 1.55, 0.8), v3(s * 1.4, 2.42, 0.8), 0.05, 13715 + s, { ties: [0.08, 0.92] });
  }
  pole(t, v3(-2.1, 2.42, 0.84), v3(2.1, 2.42, 0.84), 0.065, 13720);
  pole(t, v3(0, TOP - 0.12, RZ0 - 0.1), v3(0, TOP - 0.12, RZ1 + 0.3), 0.085, 13730);
  rafters(t, LEFT, 5, 0.08, 13740);
  rafters(t, RIGHT, 5, 0.08, 13750);
  const slope = Math.hypot(EX, TOP - EAVE_Y);
  hideRoof(t, LEFT, RZ1 - RZ0, slope, 13800, [[0.2, 0.5, 0.86, 1.05, 0.1, [0x8f6242, 0xe8cfa6, 0x5e3c28]], [0.53, 0.5, 0.84, 1.08, -0.08, [0xd0874f, 0xf7e6c8, 0x8a4f2c]], [0.83, 0.5, 0.8, 1.04, 0.12, [0xb79a78, 0xf4ead4, 0x7a614a]]], 2300);
  hideRoof(t, RIGHT, RZ1 - RZ0, slope, 13900, [[0.17, 0.5, 0.82, 1.05, -0.1, [0xd0874f, 0xf7e6c8, 0x8a4f2c]], [0.48, 0.5, 0.84, 1.08, 0.1, [0xb79a78, 0xf4ead4, 0x7a614a]], [0.8, 0.5, 0.86, 1.05, -0.06, [0x8f6242, 0xe8cfa6, 0x5e3c28]]], 2300);
  // Stangen halten die Häute, vorn und hinten gekreuzte Giebelhölzer
  for (const r of [LEFT, RIGHT]) for (const k of [0.09, 0.9]) pole(t, r(-0.02, k, 0.1), r(1.02, k, 0.1), 0.04, 13950 + k * 10, { ties: [0.05, 0.35, 0.65, 0.95] });
  for (const z of [RZ0 + 0.05, RZ1 + 0.1]) for (const s of [-1, 1]) pole(t, v3(s * (EX + 0.05), EAVE_Y + 0.05, z + s * 0.05), v3(-s * 0.36, TOP + 0.42, z + s * 0.05 + (z > 0 ? 0.1 : 0)), 0.062, 13960 + s + z, { ties: [0.86] });
  t.coil(v3(0, TOP + 0.13, RZ1 + 0.18), v3(0, 0, 1), 0.11, 6, 0.022, 13970);
  // Giebelschmuck: gekreuzte Speere hinter dem Auerochsenschädel
  for (const s of [-1, 1]) spear(t, v3(s * 1.15, 2.3, RZ1 - 0.1 + s * 0.025), v3(-s * 0.78, 3.42, RZ1 + 0.0 + s * 0.025), 13980 + s, false);
  b.within(frame(v3(0, 2.92, RZ1 + 0.08), 0, 0.08), () => skull(t, 1.45));
}

/** Plätze der Schilde, erst neben der Tür, dann an den Seitenwänden: Ort, Drehung, Neigung, Größe, Muster, Startwert. */
const SHIELDS: Array<[THREE.Vector3, number, number, number, number, number]> = [
  ...[-1, 1].map((s): [THREE.Vector3, number, number, number, number, number] => [v3(s * 1.2, 1.42, ZF + 0.2), 0, 0.04, 0.38, s > 0 ? 0 : 3, 14040 + s]),
  ...[2, 1, 0].flatMap((i) => [1, -1].map((s): [THREE.Vector3, number, number, number, number, number] => [v3(s * (HX + 0.22), 1.28, -2.2 + i * 0.88), (s * Math.PI) / 2, 0.06, 0.4, i * 2 + (s > 0 ? 1 : 0), 14000 + i * 7 + s])),
];
const RACKS = [-1, 1].map((s) => frame(v3(s * 1.72, 0, 1.75), -s * 0.22));

/** Die Ware: Schilde und Bögen an den Wänden, Speere und Keulen in den Gestellen, Köcher, drinnen weitere Speere. */
function buildArms(t: UrzeitBuilder, fill: number) {
  if (!fill) return;
  const { b, hi } = t;
  for (const [p, ry, rx, r, motif, seed] of SHIELDS.slice(0, stocked(SHIELDS.length, fill))) b.within(frame(p, ry, rx), () => shield(t, r, motif, seed));
  for (const s of [-1, 1].slice(0, stocked(2, fill))) {
    b.within(frame(v3(s * 0.82, 0.88, ZF + 0.2), 0, 0, s * 0.2), () => bow(t, 1.15, 14050 + s));
    quiver(t, v3(s < 0 ? -1.25 : 1.3, 0, s < 0 ? 0.62 : 0.6), -s * 0.3, 0.72, s < 0 ? 14300 : 14310);
  }
  b.within(RACKS[0], () => rackArms(t, 0.92, 14100, 'ssashsas', stocked(8, fill)));
  b.within(RACKS[1], () => rackArms(t, 0.92, 14200, 'skskahs', stocked(7, fill)));
  if (fill > 0.4) club(t, v3(0.8, 0.47, 1.3), v3(1.14, 0.48, 0.92), 0, 14330);
  for (let i = 0; i < (hi ? stocked(7, fill) : 0); i++) spear(t, v3(-0.9 + i * 0.3, 0.04, ZB + 0.55), v3(-0.9 + i * 0.3 + (hash01(i) - 0.5) * 0.08, 1.75, ZB + 0.2), 13650 + i, i % 2 === 0);
  if (hi && fill > 0.7) b.within(frame(v3(0, 0.62, ZB + 0.72), 0, -0.25), () => shield(t, 0.42, 1, 13680, false));
}

function buildYardWork(t: UrzeitBuilder) {
  const { hi } = t;
  // Haken für die Schilde, leere Gestelle
  if (hi) for (const [p, ry, , , , seed] of SHIELDS) t.b.within(frame(p, ry), () => t.log(v3(0, 0.1, -0.2), v3(0, 0.17, 0.03), 0.024, 0.02, { mat: t.m.wood, tint: peeled(seed), seed, seg: 7, rings: 2 }));
  t.b.within(RACKS[0], () => weaponRack(t, 0.92, 14100, ''));
  t.b.within(RACKS[1], () => weaponRack(t, 0.92, 14200, ''));
  // Holzblock zur Ausgabe
  t.log(v3(0.98, -0.03, 1.15), v3(0.98, 0.4, 1.15), 0.24, 0.22, { tint: bark(14320), seed: 14320, seg: 18, rings: 4, ground: true });
  // Spitzpfähle links und rechts, nach außen geneigt
  for (const s of [-1, 1]) stakes(t, (k) => pol(s * lerp(0.82, 1.52, k), 3.28, 0), (k) => pol(s * lerp(0.82, 1.52, k), -1, 0), 17, () => 1.02, 0.085, 14400 + s * 60, true);
  if (hi) stroke(t, range(0, 1, 24).map((k) => v3(lerp(-HX, HX, k), BASE + 7.5 * R * 1.86 + (Math.round(k * 24) % 2 ? 0.05 : -0.05), ZF + R + 0.012)), () => v3(0, 0, 1), 0.035, PAINT_WHITE);
}

export const WAFFENKAMMER: StoreSpec = {
  key: 'waffenkammer', R: 3.6, sign: v3(-2.75, 0, 0.55), signH: 4.4, torches: [v3(-0.95, 0, 2.75), v3(0.95, 0, 2.75)],
  style: { ground: OCHRE, motif: 'spears', ink: PAINT_WHITE, trim: EARTH },
  free: (x, z) => !(Math.abs(x) < 2.6 && z < 2.6 && z > -3.0) && Math.abs(Math.hypot(x, z) - 3.28) > 0.18,
  parts: (t) => { for (const f of [buildWalls, buildRoof, buildYardWork]) f(t); },
  stock: buildArms,
  emblem: (t) => {
    for (const s of [-1, 1]) spear(t, v3(s * 0.42, -0.42, s * 0.03), v3(-s * 0.36, 0.72, s * 0.03), 14500 + s, false);
    t.b.within(frame(v3(0, 0.12, 0.1)), () => shield(t, 0.42, 0, 14510, false));
    if (t.hi) t.b.within(frame(v3(0, 0.12, -0.1), Math.PI), () => shield(t, 0.42, 0, 14520, false));
  },
};
export const waffenkammerModel = (kit: BauKit, far = false, fill?: FillStage) => storeModel(kit, far, WAFFENKAMMER, fill);

/** Waffenkammer fürs Spiel; nachts scheint zusätzlich warmes Licht aus der Tür. */
export function buildWaffenkammer(kit: BauKit, daylight: DaylightState, anims: Anim[], _tier?: number, _age?: number, fill?: FillStage): THREE.Group {
  const g = buildStore(kit, daylight, anims, WAFFENKAMMER, fill), glow = daylight.nightGlow;
  if (glow > 0.12) {
    const m = urzeitMaterials(kit, false), b = new PartBin();
    b.grid(m.flame, range(-DOOR, DOOR, 6), range(0.05, 1.75, 8), (x, y) => ({ p: v3(x, y, ZF - 0.3), uv: [0, 0], c: new THREE.Color(0xff9a3c), a: 0.42 * glow * Math.exp(-Math.pow(x / 0.5, 2) - Math.pow((y - 0.6) / 0.9, 2)) }));
    const halo = b.build([m.flame]);
    halo.userData.live = true;
    g.add(halo);
  }
  return g;
}
