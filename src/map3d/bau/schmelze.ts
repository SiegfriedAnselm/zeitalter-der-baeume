// Schmelze (Epoche 3, s_smelter): zwei hohe Schachtöfen aus Stein und Lehm, dazwischen und dahinter eine Bühne mit Ziegeldach, von der aus
// Erz und Holzkohle eingefüllt werden. An den Seiten pumpen Topfgebläse mit Lederhäuten. Vorn läuft das flüssige Metall durch eine Rinne in
// Formen für Barren. Dazu Holzkohle, Schlacke, Tiegel und Körbe mit Kupfer- und Zinnerz. Glut, Flammen, Rauch und Metallfluss sind Effekte.
// Alles in Metern (Fußabdruck 5 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { BLUE, ladder, LIMESTONE, OCHRE, post, RED, STONE_TONES, tileRoof, WOOD, WOOD_LIGHT, type BronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { addFireSparks, addSoftSmoke } from './effekte';
import { bellowsPot, bellowsSkin, COPPER, crucible, MALACHITE, oreFill, oxhide, slagHeap, spot, TIN_ORE, tongs } from './erz';
import { cycle, moltenMaterial, ribbon, sheet, wayLength } from './fliessen';
import { chips, stoneBlock } from './fels';
import { log, POLE, pot, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, SUN } from './krieger';
import { coalFill, coalHeap, fireMouth, kilnFire, rake } from './ofen';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { basket, dressYard, yard, type UrzeitBuilder } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

const R = 4.9;
const rim = (a: number) => 4.6 + 0.1 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 981) - 0.5) * 0.4;
/** Öfen: Mitten, Höhe, Ofenmund. */
const OX = 1.3, OZ = -0.55, TOP = 4.1, MOUTH = { w: 0.34, h: 0.62, z: 1.12 };
const shaft = (y: number) => lerp(1.06, 0.52, Math.pow(smoothstep(y, 0, 3.3), 0.8)) + 0.07 * smoothstep(y, 3.6, 4.0);
const PUMPS = [v3(-2.9, 0, -0.95), v3(-2.9, 0, 0.05), v3(2.9, 0, -0.95), v3(2.9, 0, 0.05)];
const DECK = { y: 2.35, x: 2.35, z0: -3.5, z1: -1.75 };

function buildFurnace(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx, s: number) {
  const { b, hi } = t, clay = new THREE.Color(0xe2a878), hot = new THREE.Color(0xc4683e), soot = new THREE.Color(0x4c3c36), white = new THREE.Color(0xf4e2c0);
  b.within(frame(v3(s * OX, 0, OZ)), () => {
    // Fuß aus Bruchsteinen, darüber der Schacht aus Lehm mit weißen und roten Bändern
    const rows = hi ? 4 : 2, h = 1.12 / rows;
    for (let j = 0; j < rows; j++) { const n = hi ? 13 : 8, r = shaft(j * h) + 0.08; for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * TAU; if (Math.abs(Math.sin(a)) * r < MOUTH.w + 0.16 && Math.cos(a) > 0 && j * h < MOUTH.h + 0.1) continue; stoneBlock(t, frame(pol(a, r - 0.12, (j + 0.5) * h), a), ((TAU * r) / n) * 0.99, h * 1.01, 0.36, pick(STONE_TONES, s * 50 + j * 20 + i), 99000 + s * 200 + j * 20 + i, { rough: 0.035, round: 0.05, open: true, cell: 0.3 }); } }
    b.grid(x.m.daub, range(0, TAU, hi ? 40 : 14), (hi ? [...range(0.2, TOP, 24), 1.9, 1.901, 2.12, 2.121, 2.26, 2.261] : [0.2, 0.8, 1.5, 1.9, 1.901, 2.12, 2.121, 2.26, 2.261, 3.4, TOP]).sort((p, q) => p - q), (a, y) => {
      const r = shaft(y) + (hi ? (soft(a * 4 + 20, y * 3 + 20 + s, 982) - 0.5) * 0.05 : 0), c = clay.clone().lerp(hot, 0.5 * soft(a * 3 + 20, y * 1.4 + 20, 983));
      if (y > 1.9005 && y < 2.1205) c.set(RED); else if (y > 2.1205 && y < 2.2605) c.copy(white);
      return { p: pol(a, r, y), uv: [a * 0.5, y * 0.5], c: c.lerp(soot, 0.85 * smoothstep(y + soft(a * 3 + 20, 5, 984) * 0.9, 3.4, 4.3)), s: 0.95 };
    }, { closed: true, skip: (a, y) => Math.cos(a) > 0 && Math.abs(Math.sin(a)) * shaft(y) < MOUTH.w + 0.06 && y < MOUTH.h + 0.12 });
    b.lathe(x.m.daub, [[shaft(TOP), TOP], [shaft(TOP) + 0.07, TOP + 0.06], [shaft(TOP) - 0.02, TOP + 0.14], [shaft(TOP) - 0.18, TOP + 0.1], [shaft(TOP) - 0.2, TOP - 0.7], [0.001, TOP - 0.75]], 24, (_a, k) => (k < 3 ? soot.clone().lerp(clay, 0.35) : new THREE.Color(0x1c1412)));
    for (const y of [1.5, 2.95]) b.lathe(m.bronze, [[shaft(y) + 0.02, y], [shaft(y) + 0.06, y + 0.02], [shaft(y) + 0.05, y + 0.1], [shaft(y) + 0.01, y + 0.12]], 30, () => new THREE.Color(0xe0a860));
    b.within(frame(v3(0, 0.02, 0)), () => fireMouth(t, x, { w: MOUTH.w, h: MOUTH.h, z0: 0.6, z1: MOUTH.z + 0.05, wall: 0.18, bricks: true }, 99300 + s));
    // Winddüse
    t.tube(t.m.stone, [v3(s * 0.75, 0.42, 0.1), v3(s * 1.12, 0.46, 0.1)], (k) => lerp(0.17, 0.12, k), v3(0, 1, 0), hot, { sides: hi ? 10 : 5, vScale: 1 });
  });
}

function buildDeck(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t, D = DECK, zc = (D.z0 + D.z1) / 2;
  // Unterbau aus Quadern, Bohlenbühne, Ziegeldach auf roten Pfosten
  for (let j = 0; j < 3; j++) for (let i = 0; i < (hi ? 5 : 2); i++) { const w = (D.x * 2) / (hi ? 5 : 2); stoneBlock(t, frame(v3(-D.x + (i + 0.5) * w, 0.36 + j * 0.72, D.z1 - 0.3)), w, 0.73, 0.55, pick(STONE_TONES, i + j * 7), 99400 + i + j * 7, { rough: 0.02, round: 0.03 }); }
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) stoneBlock(t, frame(v3(s * (D.x - 0.25), 0.36 + j * 0.72, zc), Math.PI / 2), 1.75, 0.73, 0.5, pick(STONE_TONES, s + j * 5), 99430 + s + j * 5, { rough: 0.02, round: 0.03 });
  for (let j = 0; j < 3; j++) for (let i = 0; i < (hi ? 5 : 2); i++) { const w = (D.x * 2) / (hi ? 5 : 2); stoneBlock(t, frame(v3(-D.x + (i + 0.5) * w, 0.36 + j * 0.72, D.z0 + 0.25), Math.PI), w, 0.73, 0.5, pick(STONE_TONES, i * 3 + j * 7), 99450 + i + j * 7, { rough: 0.02, round: 0.03 }); }
  const n = hi ? 17 : 5;
  for (let i = 0; i < n; i++) b.block(m.wood, lerp(-D.x, D.x, (i + 0.5) / n), D.y - 0.1, zc + 0.12, (D.x * 2) / n - 0.012, 0.1, D.z1 - D.z0 + 0.45, shade(i % 3 ? WOOD_LIGHT : WOOD, i, 0.12), 'z', 0.08);
  for (const s of [-1, 0, 1]) for (const z of [D.z0 + 0.15, D.z1 - 0.1]) if (s || z < -3) post(b, m, s * (D.x - 0.15), z, D.y - 0.05, 4.35, 0.17, 99480 + s + z);
  for (const z of [D.z0 + 0.15, D.z1 - 0.1]) b.block(m.wood, 0, 4.43, z, D.x * 2 + 0.2, 0.18, 0.2, shade(WOOD, z), 'x', 0.1);
  tileRoof(b, m, -D.x - 0.3, D.x + 0.3, zc, 0.95, 4.5, 5.25, 0.36, 6, 99500, 0.24);
  for (const s of [-1, 1]) for (const q of s > 0 ? [v3(D.x + 0.1, 4.48, zc + 0.9), v3(D.x + 0.1, 4.48, zc - 0.9), v3(D.x + 0.1, 5.2, zc)] : [v3(-D.x - 0.1, 4.48, zc - 0.9), v3(-D.x - 0.1, 4.48, zc + 0.9), v3(-D.x - 0.1, 5.2, zc)]) b.vertex(m.wood, q, v3(s, 0, 0), q.z, q.y, shade(BLUE, s, 0.05));
  for (const z of [D.z0 + 0.15]) for (const y of [0.45, 0.85]) b.block(m.wood, 0, D.y + y, z, D.x * 2 - 0.3, 0.08, 0.06, shade(OCHRE, y), 'x', 0.1);
  for (const [i, px] of [-1.75, -0.95, 0.5, 1.3, 1.85].entries()) b.within(frame(v3(px, D.y - 0.04, zc - 0.15 + (i % 2) * 0.3), i), () => { const T = [MALACHITE, TIN_ORE, MALACHITE][i % 3]; basket(t, 0.27, 0.34, 99520 + i, false, i === 2 ? 0x39363a : T[0], false); if (i === 2) coalFill(t, 0.27, 0.34, 99530); else oreFill(t, 0.27, 0.34, 99540 + i, T); });
  ladder(b, m, v3(D.x + 0.95, 0, -2.65), v3(D.x + 0.08, 2.75, -2.65), v3(0, 0, 1), 0.5, 99550);
}

/** Formen im Sandbett: Mitte, dahinter die Rinnen der beiden Öfen. */
const BED = v3(0, 0, 2.55), MOULDS = [-0.92, 0, 0.92];
const bone = (w: number, d: number): Array<[number, number]> => [[-0.56, 0.57], [0, 0.44], [0.56, 0.57], [0.42, 0], [0.56, -0.57], [0, -0.44], [-0.56, -0.57], [-0.42, 0]].map(([u, v]) => [u * w, v * d]);
function buildFront(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  b.within(frame(BED), () => {
    b.block(t.m.stone, 0, 0.1, 0, 3.0, 0.24, 1.35, new THREE.Color(0xd8b884), 'x', 0.04);
    for (const s of [-1, 1]) { b.block(m.stone, s * 1.57, 0.15, 0, 0.16, 0.3, 1.4, shade(LIMESTONE, s + 3, 0.05), 'z', 0.12); }
    // vorn durchgehend, hinten Lücken für die beiden Rinnen
    for (const [px, z, w] of [[0, 0.74, 3.3], [-1.39, -0.74, 0.52], [0, -0.74, 1.42], [1.39, -0.74, 0.52]] as const) b.block(m.stone, px, 0.15, z, w, 0.3, 0.16, shade(LIMESTONE, px + z, 0.05), 'x', 0.12);
    oxhide(t, m, frame(v3(MOULDS[1], 0.29, 0.05)), 0.6, 0.8, 0.05, 0xf0a868, 99590);
    for (const [i, px] of MOULDS.entries()) { b.block(t.m.stone, px, 0.24, 0.05, 0.8, 0.1, 1.02, shade(0xb98a68, i, 0.05), 'x', 0.1); }
  });
  // Rinnen aus Lehm vom Ofenmund bis in die Form
  for (const s of [-1, 1]) {
    const [, p, q] = runway(s), side = v3(q.z - p.z, 0, p.x - q.x).normalize(), low = (e: V, y: number, k = 0) => e.clone().addScaledVector(side, k).add(v3(0, y, 0));
    for (const f of [-1, 1]) b.beam(t.m.stone, low(p, 0, f * 0.16), low(q, 0, f * 0.16), 0.1, 0.2, shade(0xc98a62, f, 0.06), { bevel: 0.2 });
    b.beam(t.m.stone, low(p, -0.1), low(q, -0.1), 0.26, 0.16, new THREE.Color(0x7a5644), { bevel: 0 });
    for (const k of [0.2, 0.55]) { const c = p.clone().lerp(q, k); b.block(m.stone, c.x, c.y / 2 - 0.09, c.z, 0.34, c.y - 0.16, 0.24, shade(LIMESTONE, k * 9 + s, 0.06), 'x', 0.1); }
  }
  // Fertige Barren, Zange, Tiegel, Rechen
  for (let i = 0; i < 5; i++) oxhide(t, m, frame(v3(2.35, 0.05 + i * 0.085, 3.15), 0.35 + (hash01(i) - 0.5) * 0.2), 0.6, 0.86, 0.075, i % 2 ? 0xffc868 : COPPER, 99600 + i);
  tongs(t, m, v3(-1.25, 0.05, 3.95), v3(-0.2, 0.12, 3.7), v3(0.2, 0, 1).normalize(), 99610);
  for (const [i, [px, z, r]] of ([[-2.0, 3.35, 0.2], [-2.4, 3.05, 0.17], [-2.05, 2.85, 0.15], [0.55, 3.8, 0.19]] as const).entries()) crucible(t, v3(px, 0.02, z), r, 99620 + i);
  coalHeap(t, v3(3.35, 0, 1.75), 0.98, 0.85, 0.13, 99650);
  slagHeap(t, m, v3(-3.45, 0, 1.75), 0.9, 0.62, 56, 99800);
  rake(t, v3(3.9, 1.45, 0.75), v3(3.4, 0.62, 1.55), v3(0.7, 0, 0.6).normalize(), 99900, 0.2);
  pot(x, 'amphora', 'wave', v3(-0.02, 0.01, 0.75), 0.75, 99910, { handles: 2 });
  chips(t, 90, (i) => v3((hash01(i + 971) - 0.5) * 6.4, 0.01, 1.2 + hash01(i + 972) * 2.6), 99920, 0.045, [0x4a474a, 0x7a6a60, MALACHITE[0]]);
  // Gebläse
  PUMPS.forEach((p, i) => b.within(frame(p, p.x > 0 ? -Math.PI / 2 : Math.PI / 2, 0), () => { bellowsPot(t, 0.4, 0.36, 0.26, 99930 + i); }));
  for (const s of [-1, 1]) t.tube(t.m.stone, [v3(s * 2.28, 0.14, -0.95), v3(s * 2.4, 0.28, -0.5), v3(s * 2.42, 0.45, -0.45)], 0.09, v3(0, 1, 0), shade(0xe0a878, s), { sides: hi ? 8 : 4, vScale: 1 });
  for (const s of [-1, 1]) t.tube(t.m.stone, [v3(s * 2.3, 0.14, 0.05), v3(s * 2.42, 0.45, -0.45)], 0.09, v3(0, 1, 0), shade(0xe0a878, s), { sides: hi ? 8 : 4, vScale: 1 });
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(3.0), 0.075, 0.056, POLE, 99950, 0.01);
  for (let i = 0; i < 6; i++) t.pebble(pol(i * 1.05, 0.2, 0.05).add(SIGN), 0.14, 0.1, 0.12, 99955 + i);
}
/** Weg des Metalls: aus der Glut, über die Schwelle, bis an den Rand der Form. */
const runway = (s: number) => [v3(s * OX, 0.43, OZ + MOUTH.z - 0.45), v3(s * OX, 0.41, OZ + MOUTH.z + 0.02), v3(s * MOULDS[2], 0.315, BED.z - 0.32)];
/** Ein Abstich: Das Metall läuft vor, füllt die Form, die Rinne läuft leer, der Barren erkaltet. Die Öfen wechseln sich ab. */
const TAP = 17;
function pourIngots(g: THREE.Group, anims: Anim[]) {
  for (const [i, s] of [-1, 1].entries()) {
    const path = runway(s), L = wayLength(path), run = moltenMaterial(anims, 0x3a2018), ingot = moltenMaterial(anims, 0xd98a4c, [0, -0.36]), form = sheet(bone(0.64, 0.84), ingot.mat);
    form.position.copy(BED).add(v3(s * MOULDS[2], 0.3, 0.05));
    g.add(ribbon(path, 0.22, run.mat), form);
    anims.push((t) => {
      const p = cycle(t, TAP, i * TAP * 0.5);
      run.set(clamp(p / 2, 0, 1) * (L + 0.05), p < 7 ? -1 : ((p - 7) / 1.8) * (L + 0.1), 1);
      ingot.set(p < 1.9 ? -1 : ((p - 1.9) / 5.2) * 1.05, -1, 1 - smoothstep(p, 7.6, TAP - 3.5));
      // erkaltet, wird herausgenommen; die leere Form wartet auf den nächsten Abstich
      ingot.empty(p < 1.9 + 5.2 ? 1 : smoothstep(p, TAP - 1.8, TAP - 0.8));
    });
  }
}
const SIGN = v3(-3.55, 0, 2.95);

const S: BronzeYard = {
  key: 'schmelze-1', distance: 60, flags: [], flames: [],
  fill: (t, m, x) => {
    yard(t, R, rim, (px, z, c) => { c.lerp(new THREE.Color(0x7c6654), 0.55 * spot(px, z, 0, 1.6, 4)); }, 1, (px, z) => 1 + 0.6 * spot(px, z, 0, 2.5, 3.5));
    for (const s of [-1, 1]) buildFurnace(t, m, x, s);
    buildDeck(t, m);
    buildFront(t, m, x);
    dressYard(t, R, rim, 80, 70, (px, z) => Math.hypot(px, z) < R - 0.1 && !(Math.abs(px) < 2.6 && z < 3.4) && z > -3);
  },
  moving: [
    { name: 'banner', at: SIGN.clone().add(v3(0, 2.75, 0.13)), build: (t) => banner(t, 0.8, 1.15, { ground: 0xe08a3a, motif: 'crucible', ink: 0x5a2e22, trim: SUN }, 99960), move: (o, t) => { o.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0); } },
    // Links und rechts wird abwechselnd getreten
    ...PUMPS.map((p, i) => ({ name: `balg${i}`, at: p.clone().setY(0.38), build: (t: UrzeitBuilder) => bellowsSkin(t, 0.4, 99970 + i), move: (o: THREE.Object3D, t: number) => { o.scale.y = 0.62 + 0.38 * Math.sin(t * 2.6 + (i % 2) * Math.PI); } })),
  ],
};

export const schmelzeModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, S);
/** Schmelze fürs Spiel: dazu Feuer in den Öfen, Rauch aus den Schächten, flüssiges Metall in Rinnen und Formen. */
export function buildSchmelze(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildBronzeYard(kit, daylight, anims, S);
  kilnFire(g, kit, daylight, anims, [-1, 1].map((s) => ({ at: v3(s * OX, 0.04, OZ + MOUTH.z - 0.02), ry: 0, w: MOUTH.w * 0.9, h: MOUTH.h, deep: 0.6, flame: 0.7 })));
  pourIngots(g, anims);
  for (const s of [-1, 1]) addFireSparks(g, daylight, anims, { x: s * OX, y: 0.45, z: OZ + MOUTH.z + 0.12, radius: 0.22, height: 1.1, count: 10, seed: 985 + s, size: 0.4 });
  for (const s of [-1, 1]) addSoftSmoke(g, daylight, anims, v3(s * OX, TOP + 0.1, OZ), { opacity: 0.34, size: 0.85, height: 4.5 });
  return g;
}
