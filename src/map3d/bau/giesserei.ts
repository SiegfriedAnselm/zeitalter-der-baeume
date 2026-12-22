// Gießerei (Epoche 3, s_foundry): breite, offene Halle mit Ziegeldach und Rauchabzug auf dem First, davor der Gießplatz. In der gemauerten
// Glutgrube steht der große Tiegel; ein Schwenkkran schöpft daraus, schwenkt über das Sandbett
// und gießt eine Form nach der anderen aus: Speerspitzen, Sichel, Axt und Meißel, die langsam erkalten.
// Rechts glänzt die fertige Ware am Gestell, vorn die frisch gegossene Doppelaxt. Glut, Rauch und flüssige Bronze sind Effekte.
// Alles in Metern (Fußabdruck 5,5 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { BLUE, BRONZE, doubleAxe, GOLD, LIMESTONE, OCHRE, RED, STONE_TONES, tileRoof, WOOD, WOOD_LIGHT, type Body, type BronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { addSoftSmoke } from './effekte';
import { bar, bellowsPot, bellowsSkin, COPPER, crucible, disc, oxhide, spot, tongs } from './erz';
import { cycle, jet, moltenMaterial, sheet, track } from './fliessen';
import { chips, maul, rope, stoneBlock } from './fels';
import { log, POLE, pot, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, SUN } from './krieger';
import { coalFill } from './ofen';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { basket, dressYard, fireEffects, fireplace, flatStone, yard, type UrzeitBuilder } from './urzeit';
import { openShed } from './weide';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

const R = 5.4;
const rim = (a: number) => 5.08 + 0.1 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 991) - 0.5) * 0.4;
const H: Body = { x0: -4.0, x1: 4.0, z0: -3.6, z1: -0.75, top: 2.75 }, ZC = (H.z0 + H.z1) / 2, RIDGE = 4.25;
const PIT = v3(0.35, 0, 1.15), PIT_R = 1.0;
/** Kran: Fuß, Länge des Arms, Höhe des Arms, Höhe des Tiegelrands in Ruhe, Radius des Tiegels. */
const CRANE = v3(-1.45, 0, 0.85), ARM = 1.75, ARM_Y = 2.6, CUP_Y = 1.36, CUP = 0.26;
/** Sandbett als Bogen um den Kran: So erreicht der Tiegel jede Form. Mittlerer Radius, Rand innen und außen, Winkel. */
const BED = { r: ARM + 0.2, r0: 1.52, r1: 2.4, a0: -1.2, a1: 0.13 };
const GLEAM = 0xffc868;

/** Umrisse der Gussformen: Sichel, Axt, Speerspitze, Meißel; Länge rund 1. */
const SHAPES: Array<Array<[number, number]>> = [
  [...range(-1.9, 1.3, 9).map((a): [number, number] => [Math.sin(a) * 0.34, Math.cos(a) * 0.34]), ...range(1.3, -1.6, 9).map((a): [number, number] => [Math.sin(a) * 0.23 - 0.02, Math.cos(a) * 0.23 - 0.03])].reverse(),
  [[-0.08, 0.4], [0.08, 0.4], [0.1, -0.05], [0.3, -0.3], [0, -0.4], [-0.3, -0.3], [-0.1, -0.05]],
  [[-0.05, 0.42], [0.05, 0.42], [0.05, 0.12], [0.14, 0.02], [0, -0.44], [-0.14, 0.02], [-0.05, 0.12]],
  [[-0.06, 0.4], [0.06, 0.4], [0.05, -0.1], [0.12, -0.4], [-0.12, -0.4], [-0.05, -0.1]],
];
/** Einguss je Form (liegt genau unter dem Ausguss des Tiegels). */
const GATES: Array<[number, number]> = [[-0.08, 0.27], [0, -0.22], [0, -0.05], [0, -0.2]];
/** Formen in der Reihenfolge des Gießens, von der Glutgrube weg. */
const MOULDS = [2, 0, 1, 3, 2].map((k, i) => ({ k, a: -0.05 - i * 0.24 }));
const onArc = (a: number, r: number, y = 0) => pol(a, r, y).add(CRANE);

/** Gegossenes Stück als flacher Körper in der Form `k`, liegt in XZ. */
function cast(t: UrzeitBuilder, m: BronzeMaterials, local: THREE.Matrix4, k: number, size: number, tone: number, seed: number) {
  const { b } = t, c = shade(tone, seed, 0.06), P = SHAPES[k].map(([x, z]) => v3(x * size, 0, z * size)), h = 0.045, up = v3(0, 1, 0), tris = THREE.ShapeUtils.triangulateShape(P.map((p) => new THREE.Vector2(p.x, p.z)), []);
  b.within(local, () => {
    for (const tri of tris) {
      const [p, q, r] = tri.map((i) => P[i]), turn = (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x) > 0;
      for (const [y, n, o] of [[h, up, turn ? [p, r, q] : [p, q, r]], [0, up.clone().negate(), turn ? [p, q, r] : [p, r, q]]] as const) for (const e of o) b.vertex(m.bronze, e.clone().setY(y), n, e.x, e.z, c);
    }
    const area = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p.x * q.z - q.x * p.z; }, 0);
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], [e, f] = area > 0 ? [q, p] : [p, q]; b.quad(m.bronze, e.clone(), f.clone(), f.clone().setY(h), e.clone().setY(h), c, 1, [0, 0], [0.75, 0.95]); });
  });
}
/** Speer mit gegossener Bronzespitze. */
function bronzeSpear(t: UrzeitBuilder, m: BronzeMaterials, p: V, q: V, seed: number) {
  t.log(p, q, 0.024, 0.021, { mat: t.m.wood, tint: shade(WOOD_LIGHT, seed), seed, seg: 7, rings: 3, bend: 0.006 });
  const d = q.clone().sub(p).normalize();
  t.tube(m.bronze, [0, 0.09, 0.15, 0.27, 0.46].map((k) => q.clone().addScaledVector(d, k - 0.05)), (k) => [0.028, 0.03, 0.075, 0.05, 0.003][Math.round(k * 4)], v3(1, 0, 0), new THREE.Color(GLEAM), { sides: t.hi ? 6 : 4 });
}

function buildHall(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b } = t;
  openShed(t, m, x, H, { ridge: RIDGE, roof: 'tile', earth: true, seed: 101000, bays: 4, windows: [-2.4, 0, 2.4], wall: 0xf3d9ae, band: RED, motif: 'crucible', ink: 0x9c3f2c });
  // Rauchabzug: kleines Dach auf dem First
  for (const s of [-1, 1]) for (const f of [-1, 1]) b.block(m.wood, s * 1.05, RIDGE + 0.25, ZC + f * 0.42, 0.14, 0.95, 0.14, shade(RED, s + f, 0.05), 'y', 0.12);
  for (const f of [-1, 1]) { b.block(m.wood, 0, RIDGE + 0.02, ZC + f * 0.42, 2.3, 0.2, 0.1, shade(BLUE, f, 0.05), 'x', 0.1); b.block(m.wood, 0, RIDGE + 0.72, ZC + f * 0.42, 2.4, 0.12, 0.14, shade(WOOD, f), 'x', 0.1); }
  b.quad(m.wood, v3(-1.05, RIDGE + 0.1, ZC + 0.4), v3(1.05, RIDGE + 0.1, ZC + 0.4), v3(1.05, RIDGE + 0.1, ZC - 0.4), v3(-1.05, RIDGE + 0.1, ZC - 0.4), new THREE.Color(0x2c1c16));
  tileRoof(b, m, -1.35, 1.35, ZC, 0.5, RIDGE + 0.78, RIDGE + 1.25, 0.26, 3, 101100, 0.24);
  // Drinnen: Werkbänke, Barren, Formhälften an der Wand
  for (const [i, px] of [-2.6, 0.2, 2.9].entries()) {
    b.block(m.wood, px, 0.8, -2.55, 1.9, 0.1, 0.8, shade(WOOD_LIGHT, i, 0.06), 'x', 0.06); for (const s of [-1, 1]) b.block(m.wood, px + s * 0.78, 0.42, -2.55, 0.13, 0.7, 0.6, shade(WOOD, i + s), 'y', 0.1);
    for (let j = 0; j < 4; j++) cast(t, m, frame(v3(px - 0.7 + j * 0.45, 0.86, -2.45), 0.2 * j), (i + j) % 4, 0.62, GLEAM, 101200 + i * 5 + j);
  }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - j; i++) bar(t, m, frame(v3(-3.3, 0.14 + j * 0.115, -1.35 + (i - (3 - j) / 2) * 0.18)), 0.62, 0.11, 0.17, 0xffcb68, 101250 + j * 5 + i);
  for (let i = 0; i < 6; i++) oxhide(t, m, frame(v3(3.25, 0.14 + i * 0.085, -1.4), 0.1 * (i % 2)), 0.6, 0.85, 0.075, COPPER, 101280 + i);
}

function buildPit(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  // Glutgrube mit Ring aus Quadern; darauf der große Tiegel
  fireplace(t, PIT, PIT_R * 0.82, 101300, 260);
  const n = hi ? 13 : 8;
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; stoneBlock(t, frame(pol(a, PIT_R + 0.12, 0.2).add(PIT), a), ((TAU * (PIT_R + 0.28)) / n) * 0.97, 0.46, 0.38, pick(STONE_TONES, i + 101), 101600 + i, { rough: 0.025, round: 0.05, cell: 0.3 }); }
  crucible(t, PIT.clone().setY(0.42), 0.46, 101650, 0xb87a56);
  for (let i = 0; i < 3; i++) stoneBlock(t, frame(pol(i * 2.1, 0.34, 0.24).add(PIT), i * 2.1), 0.2, 0.4, 0.2, shade(0x8a6a58, i), 101660 + i, { rough: 0.02 });
  // Kran: Mast mit Streben (der Arm schwenkt eigens)
  b.block(m.stone, CRANE.x, 0.16, CRANE.z, 0.66, 0.34, 0.66, shade(LIMESTONE, 3), 'y', 0.1);
  log(x, CRANE.clone().setY(0.1), CRANE.clone().setY(3.0), 0.13, 0.11, WOOD, 101700, 0.004);
  b.lathe(m.bronze, [[0.13, 2.98], [0.15, 3.02], [0.12, 3.12], [0.001, 3.2]].map(([r, y]) => [r, y]) as Array<[number, number]>, 12, () => new THREE.Color(GOLD));
  // Sandbett mit Gussformen, im Bogen um den Kran
  const as = range(BED.a0, BED.a1, hi ? 20 : 7);
  b.grid(t.m.stone, as, [0, 1, 2, 3], (a, k) => ({ p: onArc(a, [BED.r0, BED.r0, BED.r1, BED.r1][k], [0, 0.26, 0.26, 0][k]), uv: [a * 2, k * 0.6], c: shade(0xc9a878, Math.round(a * 9), 0.04) }), { flip: true });
  for (const r of [BED.r0, BED.r1]) for (let i = 0; i < 7; i++) { const p = onArc(lerp(BED.a0, BED.a1, i / 7), r, 0.17), q = onArc(lerp(BED.a0, BED.a1, (i + 1) / 7), r, 0.17); b.beam(m.wood, p, q, 0.1, 0.34, shade(WOOD, i + r, 0.08), { bevel: 0.1 }); }
  for (const a of [BED.a0, BED.a1]) b.beam(m.wood, onArc(a, BED.r0 - 0.05, 0.17), onArc(a, BED.r1 + 0.05, 0.17), 0.1, 0.34, shade(WOOD, a, 0.06), { bevel: 0.1 });
  for (const [i, q] of MOULDS.entries()) b.within(frame(onArc(q.a, (BED.r0 + BED.r1) / 2, 0.27), q.a), () => b.block(t.m.stone, 0, 0, 0, 0.43, 0.1, 0.7, shade(0xd99a70, i, 0.07), 'x', 0.1));
  // Gebläse
  PUMPS.forEach((p, i) => b.within(frame(p, Math.atan2(PIT.x - p.x, PIT.z - p.z)), () => bellowsPot(t, 0.36, 0.34, 0.4, 101800 + i)));
}
const PUMPS = [v3(2.2, 0, 0.75), v3(2.15, 0, 1.75)];

function buildGoods(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b } = t;
  // Gestell mit fertiger Ware: Speere, darunter Sicheln und Äxte
  b.within(frame(v3(3.65, 0, 2.45), -0.75), () => {
    for (const s of [-1, 1]) { b.block(m.wood, s * 1.05, 0.95, 0, 0.13, 1.95, 0.13, shade(RED, s, 0.05), 'y', 0.12); b.block(m.stone, s * 1.05, 0.08, 0, 0.32, 0.2, 0.4, shade(LIMESTONE, s), 'y', 0.12); }
    for (const [y, c] of [[1.75, BLUE], [0.72, OCHRE]] as const) b.block(m.wood, 0, y, 0, 2.3, 0.11, 0.12, shade(c, y, 0.04), 'x', 0.1);
    for (let i = 0; i < 7; i++) bronzeSpear(t, m, v3(-0.84 + i * 0.28, 0.02, 0.42), v3(-0.84 + i * 0.28, 2.05, 0.02), 101900 + i);
    for (let i = 0; i < 4; i++) cast(t, m, frame(v3(-0.72 + i * 0.48, 0.98, -0.1), 0, Math.PI / 2), i % 2 ? 1 : 0, 0.66, GLEAM, 101920 + i);
  });
  // Die große Doppelaxt auf einem Steinsockel
  b.block(m.stone, AXE.x, 0.14, AXE.z, 0.95, 0.3, 0.8, shade(LIMESTONE, 5), 'x', 0.1); b.block(m.stone, AXE.x, 0.36, AXE.z, 0.68, 0.18, 0.56, shade(0xf4e6c4, 5), 'x', 0.1);
  doubleAxe(b, m, v3(AXE.x, 0.44, AXE.z), 1.0, 1.35, 0.15);
  // Amboss, Hammer, Zangen, Kohle, Krug
  b.within(frame(v3(-0.05, 0, 3.35)), () => { b.lathe(t.m.end, [[0.34, 0], [0.32, 0.42], [0.001, 0.421]], 16, () => shade(WOOD_LIGHT, 2)); b.within(frame(v3(0, 0.42, 0)), () => flatStone(t, 0.32, 0.2, 0.26, new THREE.Color(0xa59c8e), 101950)); });
  maul(t, v3(0.35, 0.66, 3.5), v3(-0.1, 0.72, 3.35), v3(0.3, 0, 1), 0.13, 101955);
  tongs(t, m, v3(0.65, 0.04, 3.75), v3(-0.35, 0.05, 4.15), v3(0.4, 0, 1).normalize(), 101960);
  b.within(frame(v3(1.55, 0.01, -0.1)), () => { basket(t, 0.32, 0.38, 101970, false, 0x39363a, false); coalFill(t, 0.32, 0.38, 101971); });
  for (const [i, [px, z, r]] of ([[-3.9, 1.3, 0.22], [-3.5, 1.0, 0.18], [-3.95, 0.85, 0.15]] as const).entries()) crucible(t, v3(px, 0.02, z), r, 101980 + i);
  pot(x, 'amphora', 'band', v3(4.25, 0.01, 0.35), 0.8, 101990, { handles: 2 });
  chips(t, 80, (i) => v3((hash01(i + 981) - 0.5) * 6, 0.01, 0.2 + hash01(i + 982) * 4), 102000, 0.04, [0x4a474a, 0x8a7464, BRONZE]);
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(3.0), 0.075, 0.056, POLE, 102010, 0.01);
  for (let i = 0; i < 6; i++) t.pebble(pol(i * 1.05, 0.2, 0.05).add(SIGN), 0.14, 0.1, 0.12, 102015 + i);
}
const AXE = v3(1.55, 0, 3.75), SIGN = v3(-4.2, 0, 2.2);

// ── Ablauf des Gießens ──────────────────────────────

/** Ein Durchgang: schöpfen, schwenken, fünf Formen füllen, zurück. Je Form `STEP` Sekunden, gegossen wird davon `POUR`. */
const ROUND = 31, FIRST = 7.2, STEP = 3.5, POUR = 1.7, DIP = 0.5;
const PIT_A = Math.atan2(PIT.x - CRANE.x, PIT.z - CRANE.z);
const YAW: Array<[number, number]> = [[3.6, PIT_A], [FIRST - 0.2, MOULDS[0].a], ...MOULDS.slice(1).flatMap((q, i): Array<[number, number]> => [[FIRST + i * STEP + STEP - 0.8, MOULDS[i].a], [FIRST + (i + 1) * STEP - 0.1, q.a]]), [FIRST + 5 * STEP, MOULDS[4].a], [FIRST + 5 * STEP + 4.2, PIT_A]];
const TILT: Array<[number, number]> = MOULDS.flatMap((_, i): Array<[number, number]> => { const s = FIRST + i * STEP; return [[s, 0], [s + 0.7, 0.62 + i * 0.09], [s + 0.7 + POUR, 0.78 + i * 0.09], [s + STEP - 0.7, 0]]; });
interface Pose { yaw: number; tilt: number; y: number; level: number; pour: number }
/** Stellung von Arm und Tiegel; `pour` = Sekunden seit Beginn des laufenden Gusses, sonst −1. */
function pose(time: number): Pose {
  const t = cycle(time, ROUND), i = Math.floor((t - FIRST) / STEP), s = t - FIRST - i * STEP - 0.6;
  return {
    yaw: track(t, YAW), tilt: track(t, TILT), y: CUP_Y - track(t, [[0.4, 0], [1.6, DIP], [2.4, DIP], [3.5, 0]]),
    level: t < 1.6 ? 0 : t < 2.4 ? (t - 1.6) / 0.8 : 1 - clamp((t - FIRST - 0.6) / (STEP * 5 - 1.2), 0, 1), pour: i >= 0 && i < 5 && s >= 0 && s < POUR + 0.25 ? s : -1,
  };
}
/** Setzt ein Teil an den Haken: `y` = Höhe, `tilt` = Neigung des Tiegels. */
function hang(o: THREE.Object3D, p: Pose, y: number, tilt = 0) { o.position.set(Math.sin(p.yaw) * ARM, y, Math.cos(p.yaw) * ARM); o.rotation.set(tilt, p.yaw, 0, 'YXZ'); }

/** Flüssige Bronze: im großen Tiegel, im Tiegel am Kran, als Strahl und in den Formen, wo sie sich ausbreitet und erkaltet. */
function pourBronze(g: THREE.Group, anims: Anim[]) {
  const full = moltenMaterial(anims, 0x3a2018, [0, 0]), jetMat = moltenMaterial(anims, 0x3a2018), pool = sheet(disc(0.36), full.mat), cup = new THREE.Group(), inCup = sheet(disc(0.215), full.mat), beam = jet(0.026, jetMat.mat);
  full.set(9);
  pool.position.copy(PIT).setY(0.82);
  live(cup);
  cup.add(inCup);
  const crane = new THREE.Group();
  crane.position.copy(CRANE); live(crane); crane.add(cup, beam);
  g.add(pool, crane);
  const casts = MOULDS.map((q) => {
    const [gx, gz] = GATES[q.k], metal = moltenMaterial(anims, 0xe0a850, [0, 0]), o = sheet(SHAPES[q.k].map(([x, z]) => [(x - gx) * 0.6, (z - gz) * 0.6]), metal.mat);
    o.position.copy(onArc(q.a, BED.r, 0.326)); o.rotation.y = q.a;
    g.add(o);
    return metal;
  });
  const lip = v3(0, 0, 0), foot = v3(0, 0, 0), down = v3(0, -1, 0);
  anims.push((time) => {
    const p = pose(time), t = cycle(time, ROUND);
    hang(cup, p, p.y, p.tilt);
    inCup.visible = p.level > 0.02;
    inCup.position.y = -0.17 + 0.13 * p.level; inCup.scale.setScalar(0.72 + 0.28 * p.level);
    beam.visible = p.pour >= 0;
    if (beam.visible) {
      // vom Ausguss senkrecht in die Form
      lip.set(0, 0.0, CUP * 1.27).applyEuler(cup.rotation).add(cup.position);
      foot.copy(pol(p.yaw, BED.r, 0.33));
      beam.position.copy(lip); beam.quaternion.setFromUnitVectors(down, foot.clone().sub(lip).normalize()); beam.scale.set(1, lip.distanceTo(foot), 1);
      jetMat.set(p.pour / 0.22 * 1.1, p.pour > POUR ? ((p.pour - POUR) / 0.22) * 1.1 : -1);
    }
    casts.forEach((c, i) => {
      const s = cycle(t - (FIRST + i * STEP + 0.75), ROUND);
      c.set(s < 13 ? (s / POUR) * 0.42 : -1, -1, 1 - smoothstep(s, POUR + 0.4, 13));
      c.empty(s < POUR ? 1 : smoothstep(s, ROUND - 4, ROUND - 2.5));
    });
  });
}

const S: BronzeYard = {
  key: 'giesserei-1', distance: 62, flags: [{ at: v3(-3.75, 4.0, ZC), top: 1.7, len: 1.1, h: 0.42, dir: 1, color: 0xd9682e }, { at: v3(3.75, 4.0, ZC), top: 1.7, len: 1.1, h: 0.42, dir: 1, color: OCHRE }], flames: [],
  fill: (t, m, x) => {
    yard(t, R, rim, (px, z, c) => { c.lerp(new THREE.Color(0x846a54), 0.5 * spot(px, z, PIT.x, PIT.z, 3.4)); }, 1, (px, z) => 1 + 0.6 * spot(px, z, 0, 2, 4));
    buildHall(t, m, x);
    buildPit(t, m, x);
    buildGoods(t, m, x);
    dressYard(t, R, rim, 80, 80, (px, z) => Math.hypot(px, z) < R - 0.1 && z > -3.3 && !(Math.abs(px) < 4.4 && z < 0) && Math.hypot(px, z) > 3.4 && Math.abs(px) > 0.8);
  },
  moving: [
    { name: 'banner', at: SIGN.clone().add(v3(0, 2.75, 0.13)), build: (t) => banner(t, 0.8, 1.15, { ground: 0x9c3f2c, motif: 'axe', ink: 0xf6cf88, trim: SUN }, 102100), move: (o, t) => { o.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0); } },
    ...PUMPS.map((p, i) => ({ name: `balg${i}`, at: p.clone().setY(0.36), build: (t: UrzeitBuilder) => bellowsSkin(t, 0.36, 102110 + i), move: (o: THREE.Object3D, t: number) => { o.scale.y = 0.62 + 0.38 * Math.sin(t * 2.4 + i * Math.PI); } })),
    {
      name: 'kran', at: CRANE,
      build: (t, _m, x) => {
        log(x, v3(0, ARM_Y, -0.5), v3(0, ARM_Y + 0.08, ARM + 0.2), 0.095, 0.08, WOOD_LIGHT, 102130, 0.006, 'both');
        log(x, v3(0, 1.75, 0.1), v3(0, ARM_Y, ARM * 0.6), 0.065, 0.06, POLE, 102131, 0.006);
        t.coil(v3(0, ARM_Y, 0), v3(0, 1, 0), 0.13, 6, 0.024, 102132); t.coil(v3(0, ARM_Y + 0.07, ARM), v3(0, 0, 1), 0.085, 4, 0.024, 102133);
      },
      move: (o, t) => { o.rotation.y = pose(t).yaw; },
    },
    { name: 'kranseil', at: CRANE, build: (t) => rope(t, v3(0, 0, 0), v3(0, -1, 0), 0, 0.024, 102134), move: (o, t) => { const p = pose(t); hang(o, p, ARM_Y); o.scale.y = ARM_Y - p.y - 0.5; } },
    {
      // Bügel: hält den Tiegel an zwei Zapfen, damit er kippen kann
      name: 'buegel', at: CRANE,
      build: (t, m) => t.tube(m.bronze, [v3(-CUP - 0.05, -0.04, 0), v3(-CUP - 0.05, 0.2, 0), v3(-0.15, 0.42, 0), v3(0, 0.52, 0), v3(0.15, 0.42, 0), v3(CUP + 0.05, 0.2, 0), v3(CUP + 0.05, -0.04, 0)], 0.02, v3(0, 0, 1), new THREE.Color(BRONZE), { sides: t.hi ? 7 : 4 }),
      move: (o, t) => { const p = pose(t); hang(o, p, p.y); },
    },
    {
      // Tiegel: Drehpunkt = Mitte des Rands, der Ausguss zeigt vom Kran weg
      name: 'tiegel', at: CRANE,
      build: (t, m) => {
        t.b.within(frame(v3(0, 0, 0), -hash01(102140) * TAU), () => crucible(t, v3(0, -CUP * 1.05, 0), CUP, 102140, 0xa86a4a));
        t.b.lathe(m.bronze, [[CUP + 0.002, -0.1], [CUP + 0.022, -0.07], [CUP + 0.002, -0.04]], 16, () => new THREE.Color(BRONZE));
        for (const s of [-1, 1]) t.b.block(m.bronze, s * (CUP + 0.04), -0.03, 0, 0.12, 0.05, 0.05, new THREE.Color(BRONZE), 'x', 0.1);
      },
      move: (o, t) => { const p = pose(t); hang(o, p, p.y, p.tilt); },
    },
  ],
};

export const giessereiModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, S);
/** Gießerei fürs Spiel: dazu Glut und Flammen in der Grube, flüssige Bronze in Tiegeln und Formen, Rauch über Grube und First. */
export function buildGiesserei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildBronzeYard(kit, daylight, anims, S);
  fireEffects(g, daylight, anims, PIT.clone().setY(0.1), PIT_R * 0.72, 991, { intensity: 6, range: 10 });
  pourBronze(g, anims);
  addSoftSmoke(g, daylight, anims, v3(0, RIDGE + 0.7, ZC), { opacity: 0.26, size: 0.9, height: 4 });
  return g;
}
