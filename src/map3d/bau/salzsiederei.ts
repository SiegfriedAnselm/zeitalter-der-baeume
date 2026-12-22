// Salzsiederei (Epoche 3, s_saltworks): Links hebt ein Schöpfbaum mit Gegengewicht Sole aus dem Solebrunnen in eine Rinne. Sie fließt in die
// flache Bronzepfanne über dem Feuer, dampft ein, weißes Salz wächst zur Kruste. Dann öffnet sich der Ablass: Die restliche Sole läuft durch die
// untere Rinne zurück in den Brunnen, ein Rechen auf Schienen schiebt das Salz über die Kante in den Trog. Danach beginnt es von vorn.
// Dahinter das Salzhaus mit Ziegeldach. Alles in Metern (Platz 5 m Radius), Vorderseite +Z. Gemeinsame Teile: `salz.ts`, `fliessen.ts`.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { BLUE, BRONZE, GOLD, LIMESTONE, OCHRE, RED, STONE_TONES, tileRoof, WOOD, WOOD_DARK, WOOD_LIGHT, type Body, type BronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { addSoftSmoke } from './effekte';
import { disc } from './erz';
import { crustMaterial, cycle, jet, ribbon, sheet, streamMaterial, track, wayLength } from './fliessen';
import { stoneBlock } from './fels';
import { log, POLE, pot, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, SUN } from './krieger';
import { still } from './landbau';
import { coalFill, fireMouth, kilnFire } from './ofen';
import { swarm } from './pfeilbogen';
import { saltBasket, saltHeap, SALT } from './salz';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { basket, dressYard, firewood, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';
import { openShed } from './weide';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const Z = v3(0, 0, 1);

const R = 4.9;
const rim = (a: number) => 4.62 + 0.1 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 1071) - 0.5) * 0.4;
const HOUSE: Body = { x0: -2.5, x1: 3.0, z0: -3.8, z1: -1.35, top: 2.55 }, RIDGE = 4.1;
/** Pfanne: Mitte, halbe Maße, Boden, Rand. */
const PAN = v3(0.95, 0, 1.15), PW = 1.5, PD = 0.82, FLOOR = 0.99, LIP = 1.2, FULL_Y = 0.14;
/** Brunnen und Schöpfbaum: Fuß, Höhe des Drehpunkts, Länge vorn, Seil bis zum Henkel. */
const WELL = v3(-3.35, 0, 1.75), WELL_R = 0.6, WELL_TOP = 0.72, POST = v3(-3.25, 0, -0.75), HUB = 2.55, REACH = 2.55, ROPE = 1.25;
const HEAD = v3(-2.05, 1.5, 1.35), PAIL = 0.42, BRINE = 0x9fc4c0;
/** Obere Rinne (Zulauf) und untere Rinne (Ablauf zurück in den Brunnen). */
const FEED = [v3(HEAD.x + 0.12, 1.4, HEAD.z), v3(-0.75, 1.3, 1.1), v3(PAN.x - PW + 0.1, 1.27, 1.05)];
const DRAIN = [v3(PAN.x - PW + 0.06, FLOOR + 0.02, 1.78), v3(PAN.x - PW - 0.12, FLOOR - 0.01, 1.8), v3(PAN.x - PW - 0.2, 0.9, 1.82), v3(WELL.x + 0.42, 0.78, 1.95), v3(WELL.x + 0.3, 0.74, 1.94), v3(WELL.x + 0.22, 0.32, 1.92)];
const CHUTE = [v3(PAN.x + PW - 0.05, LIP + 0.02, PAN.z), v3(PAN.x + PW + 0.75, 0.55, PAN.z)], TROUGH = v3(PAN.x + PW + 1.05, 0, PAN.z);
const SIGN = v3(3.95, 0, -0.75);

// ── Ablauf ──────────────────────────────────────────

/** Ein Sud: zwei Eimer Sole, einkochen, ablassen, Salz abziehen. */
const ROUND = 34, STROKE = 5.4, POURS = [3.0, 3.0 + STROKE], BOIL = [10.5, 22], OPEN = [22.4, 25.2], RAKE = [26, 30.6];
const A_WELL = Math.atan2(WELL.x - POST.x, WELL.z - POST.z), A_HEAD = Math.atan2(HEAD.x - POST.x, HEAD.z - POST.z);
interface Pail { yaw: number; lean: number; y: number; tip: number; full: number; at: V }
/** Stellung des Schöpfbaums. Zwei Hübe je Sud, danach ruht der Eimer über dem Brunnen. */
function pail(time: number): Pail {
  const t = cycle(time, ROUND), n = t < STROKE ? 0 : t < STROKE * 2 ? 1 : 2, s = t - n * STROKE, idle = n === 2;
  const yaw = idle ? A_WELL : track(s, [[1.9, A_WELL], [2.8, A_HEAD], [4.1, A_HEAD], [5.0, A_WELL]]), y = idle ? 1.15 + 0.02 * Math.sin(time * 1.3) : track(s, [[0, 1.15], [0.7, 0.12], [1.0, 0.12], [1.9, 1.62], [4.2, 1.62], [5.4, 1.15]]);
  const lean = Math.asin(clamp((y + PAIL + ROPE - HUB) / REACH, -1, 1)), h = Math.cos(lean) * REACH;
  return { yaw, lean, y, tip: idle ? 0 : track(s, [[2.8, 0], [3.3, 1.75], [3.9, 1.75], [4.3, 0]]), full: idle || s < 0.8 ? 0 : 1 - smoothstep(s, 3.0, 3.8), at: v3(POST.x + Math.sin(yaw) * h, y, POST.z + Math.cos(yaw) * h) };
}
/** Sole in der Pfanne, 0 leer … 1 voll. */
const level = (t: number) => track(t, [[4.0, 0], [6.4, 0.5], [9.4, 0.5], [11.8, 1], [BOIL[1], 0.42], [OPEN[1], 0]]);
const crust = (t: number) => (t > RAKE[1] ? 0 : track(t, [[12, 0.1], [21.5, 0.7], [25, 0.84]]));
/** Lage des Rechens entlang der Pfanne und seine Höhe. */
const rakeX = (t: number) => PAN.x + track(t, [[RAKE[0], -PW + 0.14], [RAKE[1], PW - 0.06], [31.2, PW - 0.06], [33.6, -PW + 0.14]]);
const rakeUp = (t: number) => track(t, [[25.4, 1], [26, 0], [RAKE[1], 0], [31.2, 1]]) * 0.42;

// ── Bauteile ────────────────────────────────────────

/** Offene Holzrinne auf Stützen entlang des Wegs. */
function gutter(t: UrzeitBuilder, m: BronzeMaterials, p: V, q: V, w: number, seed: number, stands: number[]) {
  const { b } = t, side = v3(q.z - p.z, 0, p.x - q.x).normalize(), at = (e: V, k: number, y: number) => e.clone().addScaledVector(side, k).add(v3(0, y, 0));
  b.beam(m.wood, at(p, 0, -0.055), at(q, 0, -0.055), w, 0.05, shade(WOOD_DARK, seed), { bevel: 0.08 });
  for (const s of [-1, 1]) b.beam(m.wood, at(p, s * w * 0.5, 0.01), at(q, s * w * 0.5, 0.01), 0.045, 0.18, shade(WOOD_LIGHT, seed + s), { bevel: 0.12 });
  for (const k of stands) { const c = p.clone().lerp(q, k); for (const s of [-1, 1]) b.beam(m.wood, at(c, s * (w * 0.5 + 0.13), -c.y), at(c, s * w * 0.42, -0.08), 0.075, 0.075, shade(WOOD, seed + k + s), { bevel: 0.2 }); b.beam(m.wood, at(c, -w * 0.62, -0.11), at(c, w * 0.62, -0.11), 0.07, 0.07, shade(WOOD, seed + k), { bevel: 0.2 }); }
}

function buildWell(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  b.within(frame(WELL), () => {
    const out = WELL_R + 0.24, n = hi ? 15 : 8;
    b.lathe(m.stone, [[out - 0.04, 0], [out - 0.05, WELL_TOP - 0.04], [WELL_R, WELL_TOP - 0.04], [WELL_R, 0.02]], hi ? 28 : 18, (_a, k) => new THREE.Color(k > 1 ? 0x8a7c66 : 0xb09c78));
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * TAU; stoneBlock(t, frame(pol(a, out - 0.1, 0.12 + j * 0.235), a), ((TAU * out) / n) * 0.97, 0.235, 0.26, pick(STONE_TONES, i + j * 17), 171000 + i + j * 20, { rough: 0.03, round: 0.05, cell: 0.3 }); }
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.1; b.within(frame(pol(a, WELL_R + 0.12, WELL_TOP - 0.01), a), () => b.blob(m.stone, v3(0, 0, 0), ((TAU * (WELL_R + 0.12)) / n) * 0.53, 0.055, 0.2, shade(LIMESTONE, i, 0.06), 171100 + i, 0.6, 0.03, 9, 5)); }
    // Solespiegel und Salzränder am Stein
    b.grid(still(t), range(0, TAU, hi ? 26 : 8), [0.001, WELL_R + 0.01], (a, r) => ({ p: pol(a, r, 0.3), uv: [Math.sin(a) * r, Math.cos(a) * r], c: new THREE.Color(0x5f8f90) }), { closed: true, flip: true });
    b.lathe(m.stone, [[WELL_R - 0.004, 0.3], [WELL_R - 0.012, 0.36], [WELL_R - 0.002, 0.43]], hi ? 24 : 12, (a) => shade(SALT, Math.floor(a * 5), 0.04));
  });
  // Mast des Schöpfbaums mit Gabel
  b.block(m.stone, POST.x, 0.12, POST.z, 0.7, 0.28, 0.7, shade(LIMESTONE, 3), 'y', 0.12);
  log(x, POST.clone().setY(0), POST.clone().setY(HUB - 0.18), 0.14, 0.12, WOOD, 171200, 0.006);
  for (const s of [-1, 1]) b.beam(m.wood, v3(POST.x + s * 0.72, 0.02, POST.z - 0.25), v3(POST.x + s * 0.1, 1.35, POST.z), 0.1, 0.1, shade(WOOD_DARK, s), { bevel: 0.2 });
}

function buildGutters(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b } = t;
  // Aufnehmekasten am Kopf der Zulaufrinne
  b.block(m.wood, HEAD.x - 0.1, HEAD.y - 0.17, HEAD.z, 0.56, 0.06, 0.62, shade(WOOD_DARK, 3), 'x', 0.08);
  for (const s of [-1, 1]) b.block(m.wood, HEAD.x - 0.1, HEAD.y - 0.05, HEAD.z + s * 0.3, 0.6, 0.27, 0.05, shade(BLUE, s, 0.05), 'x', 0.1);
  b.block(m.wood, HEAD.x - 0.38, HEAD.y - 0.05, HEAD.z, 0.05, 0.27, 0.6, shade(BLUE, 5, 0.05), 'z', 0.1);
  for (const s of [-1, 1]) { b.block(m.wood, HEAD.x + 0.17, HEAD.y - 0.05, HEAD.z + s * 0.21, 0.05, 0.27, 0.18, shade(BLUE, s + 7, 0.05), 'z', 0.1); for (const f of [-1, 1]) b.block(m.wood, HEAD.x - 0.1 + f * 0.24, (HEAD.y - 0.2) / 2, HEAD.z + s * 0.25, 0.08, HEAD.y - 0.2, 0.08, shade(WOOD, s + f * 2), 'y', 0.15); }
  gutter(t, m, FEED[0], FEED[2], 0.26, 171300, [0.62]);
  gutter(t, m, DRAIN[2], DRAIN[3], 0.24, 171320, [0.12, 0.72]);
}

function buildHearth(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t, w = PW * 2 + 0.36, d = PD * 2 + 0.34, mouths = [-0.72, 0.72];
  // Herd aus Quadern, vorn zwei Feuerlöcher; ein dunkler Kern schließt die Fugen
  b.within(frame(PAN), () => {
    for (let j = 0; j < 3; j++) {
      const h = 0.31, y = 0.155 + j * h, n = hi ? 6 : 3;
      for (let i = 0; i < n; i++) { const px = -w / 2 + ((i + 0.5) * w) / n; if (!(j < 2 && mouths.some((q) => Math.abs(q - px) < 0.42))) stoneBlock(t, frame(v3(px, y, d / 2 - 0.16)), w / n - 0.005, h, 0.34, pick(STONE_TONES, i + j * 9), 171400 + i + j * 9, { rough: 0.025, round: 0.05 }); stoneBlock(t, frame(v3(px, y, -d / 2 + 0.16), Math.PI), w / n - 0.005, h, 0.34, pick(STONE_TONES, i * 3 + j * 9), 171430 + i + j * 9, { rough: 0.025, round: 0.05 }); }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stoneBlock(t, frame(v3(s * (w / 2 - 0.16), y, (i - 1) * (d / 3)), (s * Math.PI) / 2), d / 3 - 0.005, h, 0.34, pick(STONE_TONES, i + s + j * 5), 171460 + i + s * 4 + j * 9, { rough: 0.025, round: 0.05 });
    }
    for (const q of mouths) b.within(frame(v3(q, 0.01, 0)), () => fireMouth(t, x, { w: 0.27, h: 0.42, z0: 0.15, z1: d / 2 + 0.02, wall: 0.12, bricks: true }, 171500 + q));
    // Pfanne aus Bronzeblech: Boden, schräger Rand, Nieten; links unten ein Ablass, rechts eine flache Kante für das Salz
    const metal = new THREE.Color(0xd8995a), dark = new THREE.Color(0xa8744a);
    b.grid(m.bronze, range(-PW, PW, hi ? 10 : 1), range(-PD, PD, hi ? 6 : 1), (px, nz) => ({ p: v3(px, FLOOR, -nz), uv: [px, nz], c: dark.clone().lerp(metal, soft(px * 3 + 20, nz * 3 + 20, 881)) }));
    b.block(m.wood, 0, FLOOR - 0.05, 0, PW * 2 + 0.1, 0.06, PD * 2 + 0.1, new THREE.Color(0x6a5444), 'x', 0);
    const wall = (p: V, q: V, h: number) => { const n = v3(p.z - q.z, 0, q.x - p.x).normalize(), o = n.clone().multiplyScalar(0.09); b.beam(m.bronze, p.clone().addScaledVector(n, 0.045).add(v3(0, h / 2, 0)), q.clone().addScaledVector(n, 0.045).add(v3(0, h / 2, 0)), 0.035, h, metal, { bevel: 0.1 }); b.beam(m.bronze, p.clone().add(o).add(v3(0, h, 0)), q.clone().add(o).add(v3(0, h, 0)), 0.13, 0.035, new THREE.Color(BRONZE), { bevel: 0.2 }); if (hi) { const L = p.distanceTo(q), k = Math.max(1, Math.round(L / 0.2)); for (let i = 0; i <= k; i++) b.blob(m.bronze, p.clone().lerp(q, i / k).add(o).add(v3(0, h + 0.022, 0)), 0.02, 0.014, 0.02, new THREE.Color(GOLD), 1, 1, 0, 6, 3); } };
    const H = LIP - FLOOR, c = (sx: number, sz: number) => v3(sx * PW, FLOOR, sz * PD);
    wall(c(-1, 1), c(1, 1), H); wall(c(1, -1), c(-1, -1), H);
    // linke Seite mit Lücke für den Ablass
    wall(c(-1, -1), v3(-PW, FLOOR, 0.5), H); wall(v3(-PW, FLOOR, 0.76), c(-1, 1), H);
    wall(c(1, 1), c(1, -1), 0.07);
    // Schienen für den Rechen
    for (const s of [-1, 1]) { b.block(m.wood, 0.02, 1.62, s * (PD + 0.24), PW * 2 + 0.5, 0.09, 0.09, shade(WOOD_LIGHT, s), 'x', 0.12); for (const px of [-PW - 0.12, PW + 0.12]) b.block(m.wood, px, 0.82, s * (PD + 0.24), 0.11, 1.62, 0.11, shade(RED, s + px, 0.05), 'y', 0.12); }
  });
  // Salzrutsche und Trog
  const [p, q] = CHUTE, s0 = q.clone().sub(p);
  b.quad(m.wood, p.clone().add(v3(0, -0.02, 0.5)), q.clone().add(v3(0, -0.02, 0.36)), q.clone().add(v3(0, -0.02, -0.36)), p.clone().add(v3(0, -0.02, -0.5)), shade(WOOD_LIGHT, 4));
  b.quad(m.wood, p.clone().add(v3(0, -0.06, -0.5)), q.clone().add(v3(0, -0.06, -0.36)), q.clone().add(v3(0, -0.06, 0.36)), p.clone().add(v3(0, -0.06, 0.5)), shade(WOOD_DARK, 4));
  for (const s of [-1, 1]) { b.beam(m.wood, p.clone().add(v3(0, 0.03, s * 0.51)), q.clone().add(v3(0, 0.03, s * 0.37)), 0.05, 0.17, shade(BLUE, s, 0.05), { bevel: 0.12 }); const c = p.clone().addScaledVector(s0, 0.72); b.block(m.wood, c.x, (c.y - 0.06) / 2, c.z + s * 0.36, 0.08, c.y - 0.06, 0.08, shade(WOOD, s + 5), 'y', 0.15); }
  const T = TROUGH, tw = 0.8, td = 1.15;
  b.block(m.wood, T.x, 0.07, T.z, tw, 0.06, td, shade(WOOD_DARK, 5), 'z', 0);
  for (const s of [-1, 1]) { b.block(m.wood, T.x, 0.22, T.z + (s * td) / 2, tw + 0.06, 0.38, 0.06, shade(WOOD_LIGHT, s + 2), 'x', 0.08); b.block(m.wood, T.x + (s * tw) / 2, 0.22, T.z, 0.06, 0.38, td, shade(WOOD_LIGHT, s + 5), 'z', 0.08); }
  b.within(frame(v3(T.x, 0.1, T.z)).scale(v3(1, 1, 1.45)), () => saltHeap(t, v3(0, 0, 0), 0.37, 0.42, 171600));
}

function buildHouse(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t, H = HOUSE, zc = (H.z0 + H.z1) / 2;
  openShed(t, m, x, H, { ridge: RIDGE, roof: 'tile', earth: true, seed: 172000, bays: 3, windows: [-1.6, 0, 1.6], wall: 0xf8ecd6, band: BLUE, motif: 'saltpan', ink: 0x3f7488 });
  // Dampfluke auf dem First
  const cx = 0.25;
  for (const s of [-1, 1]) for (const f of [-1, 1]) b.block(m.wood, cx + s * 0.75, RIDGE + 0.2, zc + f * 0.36, 0.12, 0.85, 0.12, shade(RED, s + f, 0.05), 'y', 0.12);
  for (const f of [-1, 1]) b.block(m.wood, cx, RIDGE + 0.6, zc + f * 0.36, 1.8, 0.11, 0.13, shade(BLUE, f, 0.05), 'x', 0.1);
  tileRoof(b, m, cx - 1.02, cx + 1.02, zc, 0.44, RIDGE + 0.66, RIDGE + 1.06, 0.24, 3, 172100, 0.24);
  // Drinnen trocknet das Salz: Kegel auf Borden, Körbe davor
  for (const [i, y] of [0.75, 1.35].entries()) { b.block(m.wood, 0.25, y, -3.15, 4.7, 0.07, 0.6, shade(WOOD_LIGHT, i), 'x', 0.08); if (!i) for (const px of [-2.0, 0.25, 2.5]) b.block(m.wood, px, 0.7, -2.95, 0.09, 1.35, 0.09, shade(WOOD, px), 'y', 0.12); for (let k = 0; k < (hi ? 9 : 4); k++) saltHeap(t, v3(lerp(-1.8, 2.3, k / (hi ? 8 : 3)), y + 0.035, -3.1), 0.19, 0.34, 172200 + k + i * 20); }
  for (const [i, px] of [-1.75, -0.9, 0.95, 1.75].entries()) saltBasket(t, v3(px, 0.1, -2.15 + (i % 2) * 0.15), 0.29, 0.36, 172300 + i * 5);
}

function buildGoods(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  // Volle Körbe, große Salzkegel auf einer Matte, Krüge, Brennholz und Kohle
  t.b.block(m.wood, 3.2, 0.05, 2.95, 1.7, 0.07, 1.05, shade(WOOD, 4), 'x', 0.1);
  saltHeap(t, v3(2.8, 0.08, 2.95), 0.4, 0.66, 172400); saltHeap(t, v3(3.6, 0.08, 2.9), 0.38, 0.58, 172410);
  for (const [i, [px, z]] of ([[1.75, 3.7], [2.35, 3.85], [3.95, 1.95]] as const).entries()) saltBasket(t, v3(px, 0.01, z), 0.28, 0.35, 172500 + i * 5);
  firewood(t, v3(-0.15, 0, 3.35), 0.2, 8, 5, 0.8, 172600);
  t.b.within(frame(v3(0.85, 0.01, 3.4)), () => { basket(t, 0.3, 0.36, 172610, false, 0x39363a, false); coalFill(t, 0.3, 0.36, 172611); });
  for (const [i, [px, z, h]] of ([[-2.55, 2.95, 0.62], [-2.05, 3.05, 0.5], [-3.85, 0.4, 0.55]] as const).entries()) pot(x, 'amphora', i % 2 ? 'wave' : 'band', v3(px, 0.01, z), h, 172620 + i, { handles: 2 });
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(2.8), 0.075, 0.056, POLE, 172650, 0.01);
  for (let i = 0; i < 6; i++) t.pebble(pol(i * 1.05, 0.2, 0.05).add(SIGN), 0.14, 0.1, 0.12, 172655 + i);
}

const S: BronzeYard = {
  key: 'salzsiederei-1', distance: 60, flags: [], flames: [],
  fill: (t, m, x) => {
    yard(t, R, rim, undefined, 0.9);
    buildWell(t, m, x); buildGutters(t, m); buildHearth(t, m, x); buildHouse(t, m, x); buildGoods(t, m, x);
    dressYard(t, R, rim, 55, 70, (px, z) => z > 0 && Math.hypot(px, z) > 4.1 && Math.hypot(px - WELL.x, z - WELL.z) > 1 && Math.hypot(px - SIGN.x, z - SIGN.z) > 0.4);
  },
  moving: [
    { name: 'banner', at: SIGN.clone().add(v3(0, 2.55, 0.13)), build: (t) => banner(t, 0.75, 1.08, { ground: 0x2f6f86, motif: 'saltpan', ink: 0xffffff, trim: SUN }, 172700), move: (o, t) => { o.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0); } },
    {
      name: 'schoepfbaum', at: POST.clone().setY(HUB),
      build: (t, m) => {
        const { b, hi } = t;
        t.log(v3(0, 0, -1.35), v3(0, 0, REACH), 0.095, 0.05, { mat: m.wood, tint: shade(WOOD_LIGHT, 5), seed: 5, seg: 10, rings: 6, bend: 0.02 });
        b.block(m.wood, 0, -0.12, 0, 0.3, 0.13, 0.22, shade(RED, 3), 'x', 0.12); b.block(m.bronze, 0, 0, 0, 0.24, 0.24, 0.09, new THREE.Color(BRONZE), 'z', 0.25);
        stoneBlock(t, frame(v3(0, -0.12, -1.18)), 0.5, 0.5, 0.42, shade(0xcdbb98, 3), 172710, { rough: 0.05, round: 0.1 });
        if (hi) for (const z of [-1.3, -1.06]) t.coil(v3(0, -0.06, z), Z, 0.27, 2, 0.02, z * 30);
        t.coil(v3(0, 0, REACH - 0.05), Z, 0.055, 4, 0.014, 3);
      },
      move: (o, t) => { const p = pail(t); o.rotation.set(-p.lean, p.yaw, 0, 'YXZ'); },
    },
    {
      name: 'schoepfseil', at: v3(0, 0, 0),
      build: (t) => t.tube(t.m.rope, [v3(0, 0, 0), v3(0, ROPE, 0)], t.hi ? 0.014 : 0.025, Z, new THREE.Color(0xe8c896), { sides: t.hi ? 5 : 3 }),
      move: (o, t) => { const p = pail(t); o.position.copy(p.at).setY(p.y + PAIL); },
    },
    {
      // Ledereimer mit Bronzereif; Ursprung = Henkel, dort hängt und kippt er
      name: 'eimer', at: v3(0, 0, 0),
      build: (t, m) => {
        const { b } = t, leather = new THREE.Color(0xb8713c);
        b.lathe(t.m.stone, [[0.001, -PAIL], [0.14, -PAIL], [0.2, -0.1], [0.185, -0.1], [0.13, -PAIL + 0.03], [0.001, -PAIL + 0.03]], 18, (_a, k) => (k > 3 ? leather.clone().multiplyScalar(0.6) : leather));
        b.lathe(m.bronze, [[0.19, -0.13], [0.212, -0.12], [0.212, -0.09], [0.185, -0.085]], 18, () => new THREE.Color(BRONZE));
        t.tube(m.bronze, range(-1, 1, t.hi ? 10 : 4).map((k) => v3(k * 0.2, -0.1 * k * k, 0)), 0.011, Z, new THREE.Color(BRONZE), { sides: t.hi ? 5 : 3 });
      },
      move: (o, t) => { const p = pail(t); o.position.copy(p.at).setY(p.y + PAIL); o.rotation.set(0, p.yaw + Math.PI / 2, 0); o.rotateX(p.tip); },
    },
    {
      // Rechen: Wagen auf den Schienen, daran das Schiebebrett
      name: 'rechen', at: v3(0, 0, PAN.z),
      build: (t, m) => {
        const { b } = t;
        b.block(m.wood, 0, 1.73, 0, 0.13, 0.12, PD * 2 + 0.75, shade(OCHRE, 3, 0.05), 'z', 0.12);
        for (const s of [-1, 1]) b.within(frame(v3(0, 1.71, s * (PD + 0.24)), 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.001, -0.07], [0.1, -0.07], [0.1, 0.07], [0.001, 0.07]], 15, () => new THREE.Color(BRONZE)));
      },
      move: (o, t) => { o.position.x = rakeX(cycle(t, ROUND)); },
    },
    {
      name: 'schieber', at: v3(0, FLOOR, PAN.z),
      build: (t, m) => { const { b } = t; b.block(m.wood, 0, 0.1, 0, 0.05, 0.19, PD * 2 - 0.08, shade(WOOD_LIGHT, 3), 'z', 0.1); for (const s of [-1, 1]) b.block(m.wood, 0, 0.56, s * 0.45, 0.06, 0.95, 0.06, shade(RED, s), 'y', 0.15); },
      move: (o, t) => { const k = cycle(t, ROUND); o.position.set(rakeX(k), rakeUp(k) + 0.004, 0); },
    },
    {
      // Schütz am Ablass
      name: 'schuetz', at: v3(PAN.x - PW - 0.045, FLOOR, 1.78),
      build: (t, m) => { t.b.block(m.wood, 0, 0.14, 0, 0.04, 0.27, 0.25, shade(RED, 3), 'z', 0.08); t.b.block(m.wood, 0, 0.36, 0, 0.05, 0.24, 0.05, shade(WOOD_LIGHT, 3), 'y', 0.15); },
      move: (o, t) => { o.position.y = 0.17 * track(cycle(t, ROUND), [[OPEN[0] - 0.4, 0], [OPEN[0], 1], [31, 1], [31.6, 0]]); },
    },
  ],
};

export const salzsiedereiModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, S);

/** Fließende Sole, wachsendes Salz, Blasen und Dampf. */
function brew(g: THREE.Group, kit: BauKit, daylight: DaylightState, anims: Anim[]) {
  const um = urzeitMaterials(kit, false), rect = (w: number, d: number): Array<[number, number]> => [[-w, -d], [w, -d], [w, d], [-w, d]];
  // Sole im Eimer und Schwall beim Kippen
  const calm = new THREE.MeshStandardMaterial({ color: BRINE, roughness: 0.25, envMapIntensity: 0.7 }), inPail = sheet(disc(0.165), calm), gush = streamMaterial(anims, BRINE, 2.2), beam = jet(0.07, gush.mat);
  g.add(inPail, beam);
  const feed = streamMaterial(anims, BRINE, 1.3), way = [v3(HEAD.x - 0.34, HEAD.y - 0.11, HEAD.z), ...FEED.slice(0, 1), FEED[2].clone().add(v3(-0.02, 0, 0)), v3(PAN.x - PW + 0.2, LIP + 0.05, 1.05), v3(PAN.x - PW + 0.26, FLOOR + 0.02, 1.05)], L = wayLength(way);
  g.add(ribbon(way, (k) => (k < 0.2 ? 0.5 : 0.2), feed.mat));
  const drain = streamMaterial(anims, 0x9dbdb4, 1.2), D = wayLength(DRAIN);
  g.add(ribbon(DRAIN, 0.2, drain.mat));
  // Sole und Kruste in der Pfanne; die Kruste sinkt mit und bleibt auf dem Boden liegen
  const pond = streamMaterial(anims, 0x9cc6c0, 0.05, { amount: 0.28, fine: 0.7, rough: 0.2 });
  pond.set(99);
  const brine = sheet(rect(PW, PD), pond.mat), salt = crustMaterial(), cake = sheet(rect(PW, PD).map(([x, z]) => [x, z]), salt.mat);
  g.add(brine, cake);
  anims.push((time) => {
    const t = cycle(time, ROUND), p = pail(time), k = level(t);
    inPail.visible = p.full > 0.05 && p.tip < 0.5; inPail.position.copy(p.at).setY(p.y + PAIL - 0.15);
    const pour = POURS.map((q) => t - q).find((q) => q > 0 && q < 1.5) ?? -1;
    beam.visible = pour >= 0;
    // der Schwall fällt vom gekippten Rand in den Kasten
    beam.position.set(HEAD.x - 0.08, HEAD.y + 0.42, HEAD.z); beam.scale.y = 0.52;
    gush.set(pour / 0.2, pour > 0.85 ? (pour - 0.85) / 0.3 : -1);
    const run = POURS.map((q) => t - q - 0.25).find((q) => q > 0 && q < 4.6) ?? -1;
    feed.set(run < 0 ? -1 : (run / 1.5) * L, run > 2.4 ? ((run - 2.4) / 1.6) * (L + 0.1) : -1);
    const out = t - OPEN[0];
    drain.set(out < 0 || out > 6 ? -1 : (out / 1.6) * D, out > 2.6 ? ((out - 2.6) / 1.9) * (D + 0.1) : -1);
    brine.visible = k > 0.01; brine.position.set(PAN.x, FLOOR + 0.006 + FULL_Y * k, PAN.z);
    cake.position.set(PAN.x, FLOOR + 0.012 + FULL_Y * k, PAN.z);
    salt.set(crust(t), t > RAKE[0] - 0.1 ? rakeX(t) - PAN.x + 0.02 : -99);
  });
  // Blasen steigen auf, solange es siedet
  const bubble = new THREE.Group(); bubble.add(new THREE.Mesh(new THREE.SphereGeometry(1, 7, 4, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe6f6f4, roughness: 0.15 })));
  swarm(g, anims, bubble, 46, (i, time, o) => {
    const t = cycle(time, ROUND), k = cycle(time * (1.1 + hash01(i) * 0.9) + hash01(i + 60) * 5, 1), n = Math.floor(time * (1.1 + hash01(i) * 0.9) + hash01(i + 60) * 5) % 97, on = smoothstep(t, BOIL[0], BOIL[0] + 2) * (1 - smoothstep(t, BOIL[1] - 1.5, BOIL[1])) * (hash01(i + 7) > crust(t) * 0.75 ? 1 : 0);
    o.position.set(PAN.x + (hash01(i * 3 + n) - 0.5) * (PW * 2 - 0.2), FLOOR + 0.008 + FULL_Y * level(t), PAN.z + (hash01(i * 7 + n + 2) - 0.5) * (PD * 2 - 0.2));
    o.scale.setScalar(Math.max(0.0001, on * (0.014 + hash01(i + 9) * 0.022) * Math.min(1, k * 1.6) * (k > 0.92 ? 0 : 1)));
  });
  // Salzwall vor dem Rechen, danach rutscht er über die Kante in den Trog
  const u = new UrzeitBuilder(um, true);
  u.b.grid(um.stone, range(-PD + 0.06, PD - 0.06, 26), range(0, 1, 8), (z, k) => { const n = soft(z * 14 + 30, k * 5 + 30, 883), f = Math.sin(k * Math.PI); return { p: v3(k * 0.3 * (0.75 + n * 0.5), f * (0.12 + n * 0.08), z), uv: [z * 2, k * 0.5], c: shade(SALT, Math.floor(z * 20) + Math.floor(k * 5) * 7, 0.04), s: 1.04 }; });
  swarm(g, anims, u.b.build(), 1, (_i, time, o) => { const t = cycle(time, ROUND), k = clamp((t - RAKE[0]) / (RAKE[1] - RAKE[0]), 0, 1), on = t > RAKE[0] && t < 31.4 ? (1 - smoothstep(t, 29.4, 30.9)) : 0; o.position.set(Math.min(rakeX(t) + 0.02, PAN.x + PW - 0.28), FLOOR, PAN.z); o.scale.set(0.35 + k * 1.05, 0.3 + k * 0.95, 1).multiplyScalar(on ? 1 : 0.0001); o.scale.y *= Math.max(0.01, on); });
  const lump = new THREE.Group(); lump.add(new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: SALT, roughness: 0.9, flatShading: true })));
  const path = [v3(PAN.x + PW - 0.12, LIP - 0.02, 0), CHUTE[0], CHUTE[1], v3(TROUGH.x - 0.02, 0.4, 0)], N = 90;
  swarm(g, anims, lump, N, (i, time, o) => {
    const t = cycle(time, ROUND) - 28.9 - (i / N) * 2.3, k = clamp(t / 1.25, 0, 1), d = (0.35 * k + 0.65 * k * k) * 3, j = Math.min(2, Math.floor(d)), f = d - j, r = 0.02 + hash01(i) * 0.036;
    o.position.copy(path[j]).lerp(path[j + 1], f); o.position.z = PAN.z + (hash01(i + 30) - 0.5) * lerp(0.92, 0.6, k); o.position.y += r * 0.6 + 0.05 * Math.abs(Math.sin(d * 5 + i)) * (1 - k);
    o.rotation.set(d * 3 + i, i, d * 2); o.scale.setScalar(k > 0 && k < 1 ? r : 0.0001);
  });
  // Dampf: dicht beim Sieden, sonst nur ein Hauch
  for (const [i, [x, z]] of ([[-0.8, 0.1], [0.05, -0.25], [0.85, 0.15]] as const).entries()) {
    const o = new THREE.Group(); live(o); g.add(o);
    addSoftSmoke(o, daylight, anims, v3(0, 0, 0), { opacity: 0.85, size: 1.5, height: 3.4 });
    o.position.set(PAN.x + x, LIP, PAN.z + z);
    anims.push((time) => { const t = cycle(time, ROUND); o.scale.setScalar(0.25 + 0.85 * smoothstep(t, 9 + i, 13 + i) * (1 - smoothstep(t, 22 + i * 0.6, 26 + i * 0.6))); });
  }
}

/** Salzsiederei fürs Spiel: dazu Sole, Salz, Feuer und Dampf. */
export function buildSalzsiederei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildBronzeYard(kit, daylight, anims, S);
  kilnFire(g, kit, daylight, anims, [-0.72, 0.72].map((q) => ({ at: v3(PAN.x + q, 0.03, PAN.z + PD + 0.17), ry: 0, w: 0.24, h: 0.42, deep: 0.62, flame: 0.45 })));
  brew(g, kit, daylight, anims);
  return g;
}
