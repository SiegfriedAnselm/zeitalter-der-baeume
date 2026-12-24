// Plattnerei (Epoche 5, s_plater): schmales Backsteinhaus mit Treppengiebel, unten zwei offene Bögen zur Werkstatt, davor der Werkhof.
// Ablauf: Die Welle mit dem Schwungrad zieht Draht durch den Ziehstein und wickelt ihn auf den Dorn, am Ende fallen fertige Ringe in den
// Korb. Auf dem Drehständer wächst daraus Reihe um Reihe ein Kettenhemd; ist es fertig, hebt der Aufzug es in die Luke. Am Schleifstein auf
// derselben Welle wird ein Brustpanzer blank geschliffen, rechts stehen fertige Rüstungen. Meter, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { antikModel, buildAntikYard, paving, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { addSoftSmoke } from './effekte';
import { spot } from './erz';
import { anvil, coalBed, cord, embers, grindstone, IRON, IRON_DARK, LEATHER, piece, sparks, stack, STEEL, stretch, tool } from './esse';
import { cycle, poolMaterial, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones } from './kultur';
import { kerbs, type Hof } from './landgut';
import { cornice, gableRoof, IRONWORK, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, steppedGable, timberWall, treeShield, wall, type Box } from './mittelalter';
import { hofOf, room } from './stahl';
import { barrel, frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 4.5, rim = (a: number) => 4.2 + 0.1 * Math.sin(a * 3 + 0.8) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 9801) - 0.5) * 0.35;
const S: Box = { x0: -1.95, x1: 1.95, z0: -3.75, z1: -0.6 }, FLOOR = 2.45, EAVE = 4.4, RISE = 2.5, LUKE = { y: 2.85, w: 1.15, h: 1.4 };
/** Drehständer, Aufzug. */
const ST = v3(0, 0.3, 0.8), BOOM = 4.78, HOOK0 = 2.24;
/** Welle: Schwungrad, Schleifstein, Dorn; davor Ziehstein und Haspel. */
const AX = { y: 0.98, z: 1.55, x0: -3.95, x1: -1.0 }, FLY = -3.72, GRIND = -3.0, DORN = [-2.05, -1.12], SPIN = TAU / 2.6, PLATE = v3(-1.98, 0, 2.6), REEL = v3(-1.98, 0, 3.55), CRATE = v3(-1.08, 0, AX.z);
const FORGE = v3(3.0, 0, -1.05);

// ── Ablauf ──────────────────────────────────────────
const T = 60, ROWS = 28, TURN = 44 / (ROWS / 2), DONE = 44;
/** Fortschritt des Kettenhemds (0…1), Drehung des Ständers, Höhe und Tiefe des Hakens. */
const knit = (t: number) => clamp((cycle(t, T) - 1) / (DONE - 1), 0, 1);
const hook = (t: number) => { const c = cycle(t, T); return { y: track(c, [[43.5, BOOM - 0.35], [45.5, HOOK0], [46.3, HOOK0], [51, BOOM - 0.42], [54.2, BOOM - 0.42], [55.5, BOOM - 0.35]]), z: track(c, [[51, ST.z], [53, -1.35], [53.8, -1.35], [55.5, ST.z]]), on: c > 45.9 && c < 53.6 }; };

// ── Teile ───────────────────────────────────────────
function buildHouse(h: Hof) {
  const { M } = h, { b, m } = M, cx = 0, cz = (S.z0 + S.z1) / 2, D = S.z1 - S.z0, W = S.x1 - S.x0;
  onFace(b, S, 'front', 0, (w) => {
    wall(M, w, FLOOR, [-0.95, 0.95].map((x) => ({ x, y: 0, w: 1.45, h: 1.98, kind: 'open' as const, arch: 'round' as const, T: 0.42 })), 41);
    for (const x of [-0.95, 0.95]) b.within(frame(v3(x, 0, 0)), () => { room(M, 1.45, 1.98, 1.7, 42 + x); });
    cornice(M, w, FLOOR - 0.12, 43, true);
    b.within(frame(v3(0, FLOOR, 0)), () => {
      wall(M, w, EAVE - FLOOR, [{ x: 0, y: LUKE.y - FLOOR, w: LUKE.w, h: LUKE.h, kind: 'open', arch: 'round', brick: true, T: 0.35 }, ...[-1.35, 1.35].map((x) => ({ x, y: 0.5, w: 0.62, h: 1.0, kind: 'window' as const, arch: 'round' as const, brick: true }))], 44, { mat: 'brick', dry: true });
      b.within(frame(v3(0, LUKE.y - FLOOR, 0)), () => { room(M, LUKE.w, LUKE.h, 1.5, 45); const z = b.far ? -0.09 : -1.48, x = LUKE.w / 2 - 0.06; b.quad(M.m.glow, v3(-x, 0.1, z), v3(x, 0.1, z), v3(x, LUKE.h - 0.1, z), v3(-x, LUKE.h - 0.1, z), new THREE.Color(0xffffff)); });
      b.within(frame(v3(0, EAVE - FLOOR, 0)), () => { steppedGable(M, w / 2, RISE, 4, 46, 0.45, false); b.within(frame(v3(0, 1.74, 0.03)), () => treeShield(M, 0.74, 0x2d5f9e, 48)); });
    });
    // Schwelle der Luke, Läden
    b.slab(m.stone, -LUKE.w / 2 - 0.12, LUKE.w / 2 + 0.12, LUKE.y - 0.12, LUKE.y, -0.05, 0.16, pick(QUOIN, 47), { bev: 0.02, under: true });
  });
  for (const f of ['left', 'right', 'back'] as const) onFace(b, S, f, 0, (w) => {
    wall(M, w, FLOOR, f === 'right' ? [] : [{ x: 0, y: 1.0, w: 0.7, h: 0.95, kind: 'window', arch: 'round' }], 48 + w); cornice(M, w, FLOOR - 0.12, 49);
    b.within(frame(v3(0, FLOOR + 0.04, 0.06)), () => timberWall(M, w, EAVE - FLOOR - 0.04, f === 'back' ? [-0.9, 0.9].map((x) => ({ x, y: 0.55, w: 0.75, h: 0.85, shutters: false })) : [{ x: 0, y: 0.55, w: 0.8, h: 0.85, shutters: true, flowers: 0xe05a5a }], 51 + w, { mid: 0.95 }));
    if (f === 'back') b.within(frame(v3(0, EAVE, 0.02)), () => steppedGable(M, w / 2, RISE, 4, 52));
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? S.x0 : S.x1, sz < 0 ? S.z0 : S.z1, sx, sz, 0, FLOOR - 0.12, 53 + sx * 3 + sz);
  b.within(frame(v3(cx, 0, cz), Math.PI / 2), () => gableRoof(M, { L: D / 2 - 0.42, d: W / 2 + 0.04, y: EAVE, rise: RISE, over: 0.32, seed: 9820 }));
  // Ausleger des Aufzugs
  b.block(m.wood, 0, BOOM + 0.1, (S.z1 + ST.z + 0.35) / 2 - 0.2, 0.18, 0.2, ST.z - S.z1 + 0.75, shade(OAK_DARK, 1), 'z', 0.1); for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.5, BOOM - 0.42, S.z1 + 0.05), v3(0, BOOM + 0.05, ST.z - 0.35), 0.09, 0.1, shade(OAK, 3 + s), { bevel: 0.1 });
  // kleines Schutzdach über der Rolle
  b.within(frame(v3(0, BOOM + 0.42, (S.z1 + ST.z) / 2 + 0.1), Math.PI / 2), () => gableRoof(M, { L: (ST.z - S.z1) / 2 + 0.28, d: 0.36, y: 0, rise: 0.42, over: 0.14, seed: 9826, w: 0.2, e: 0.2, boards: [-1] }));
  for (const z of [S.z1 + 0.25, ST.z + 0.1]) for (const s of [-1, 1]) b.block(m.wood, s * 0.3, BOOM + 0.3, z, 0.08, 0.32, 0.08, shade(OAK_DARK, 6 + s), 'y', 0.1); for (const z of [S.z1 + 0.25, ST.z + 0.1]) b.block(m.wood, 0, BOOM + 0.17, z, 0.7, 0.1, 0.1, shade(OAK_DARK, 8 + z), 'x', 0.1);
  // Goldener Helm als Zunftzeichen am rechten Eck
  b.within(frame(v3(S.x1 - 0.05, 3.5, S.z1)), () => { b.beam(m.iron, v3(0.05, 0.55, 0), v3(0.05, 0.55, 0.95), 0.05, 0.05, new THREE.Color(IRON_DARK), { bevel: 0 }); b.tube(m.iron, range(0, 1, 8).map((k) => v3(0.05, 0.05 + 0.5 * k, 0.06 + 0.5 * k * k)), [0.02], new THREE.Color(IRON_DARK), 5); if (!b.far) b.block(m.iron, 0.05, 0.44, 0.74, 0.02, 0.2, 0.02, new THREE.Color(IRON_DARK), 'y', 0); b.within(new THREE.Matrix4().makeTranslation(0.05, -0.1, 0.74).multiply(new THREE.Matrix4().makeScale(1.45, 1.45, 1.45)), () => helmet(h, 0xffcf5e, true)); });
  b.within(frame(v3(-S.x1 * 0.0, FLOOR - 0.42, S.z1 + 0.03)), () => treeShield(M, 0.5, 0xb5392f, 5));
}
/** Topfhelm mit Visier; Ursprung = Unterkante Mitte, Blick nach +Z, etwa 0,34 hoch. */
export function helmet({ M }: Hof, tone = STEEL, gold = false, plume?: number) {
  const { b, m } = M, c = new THREE.Color(tone), mat = gold && !b.far ? m.gold : m.iron, n = b.far ? 7 : 20;
  b.within(new THREE.Matrix4().makeScale(0.86, 1, 1), () => {
    b.lathe(mat, [[0.125, 0], [0.135, 0.03], [0.128, 0.1], [0.14, 0.2], [0.125, 0.27], [0.085, 0.325], [0.03, 0.35], [0.001, 0.352]], n, () => c);
    if (b.far) return;
    b.beam(mat, v3(0, 0.36, -0.1), v3(0, 0.345, 0.1), 0.02, 0.05, c, { bevel: 0.2 });
    // Visier: spitz vorgezogen, darüber der Sehschlitz
    for (const s of [-1, 1]) { b.tri(mat, v3(0, 0.06, 0.225), v3(s * 0.142, 0.03, 0.02), v3(s * 0.142, 0.19, 0.03), c.clone().multiplyScalar(0.96)); b.tri(mat, v3(s * 0.142, 0.03, 0.02), v3(0, 0.06, 0.225), v3(s * 0.142, 0.19, 0.03), c); b.tri(mat, v3(0, 0.185, 0.165), v3(0, 0.06, 0.225), v3(s * 0.142, 0.19, 0.03), c.clone().multiplyScalar(1.04)); b.tri(mat, v3(0, 0.06, 0.225), v3(0, 0.185, 0.165), v3(s * 0.142, 0.19, 0.03), c.clone().multiplyScalar(1.04)); }
    b.within(frame(v3(0, 0.2, 0)), () => b.grid(m.iron, range(-0.95, 0.95, 8), [0, 1], (a, k) => ({ p: pol(a, 0.146, k * 0.018), uv: [a, k], c: new THREE.Color(0x16181c) })));
    for (const s of [-1, 1]) b.within(frame(v3(s * 0.138, 0.19, 0.02), 0, 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, -0.016], [0.028, -0.012], [0.028, 0.012], [0.001, 0.016]], 9, () => new THREE.Color(0xf0c050)));
  });
  if (plume !== undefined) for (let i = 0; i < (b.far ? 1 : 7); i++) { const q = i / 6; b.blob(m.stone, b.far ? v3(0, 0.42, -0.06) : v3(0, 0.38 + 0.12 * Math.sin(q * 2.2), 0.05 - q * 0.26), b.far ? 0.06 : 0.035 + 0.02 * Math.sin(q * 3), b.far ? 0.1 : 0.06, b.far ? 0.12 : 0.05, shade(plume, i, 0.12), i, 1, 0.15, 7, 5); }
}
/** Brust und Rücken eines Harnischs; Ursprung = Taille, etwa 0,55 hoch. */
export function cuirass({ M }: Hof, tone = STEEL) {
  const { b, m } = M, c = new THREE.Color(tone), prof: Array<[number, number]> = [[0.215, -0.1], [0.165, 0], [0.17, 0.03], [0.215, 0.16], [0.225, 0.28], [0.2, 0.4], [0.12, 0.47], [0.085, 0.49]];
  const n = b.far ? 7 : 24;
  b.grid(m.iron, range(0, TAU, n), b.far ? [0, 1, 4, 7] : range(0, 7, 21), (a, i) => { const k = Math.min(6, Math.floor(i)), f = i - k, r = lerp(prof[k][0], prof[Math.min(7, k + 1)][0], f), y = lerp(prof[k][1], prof[Math.min(7, k + 1)][1], f), front = Math.max(0, Math.cos(a)), ridge = 1 + 0.16 * Math.pow(front, 12) * smoothstep(y, 0.02, 0.2) * (1 - smoothstep(y, 0.34, 0.47)); return { p: v3(Math.sin(a) * r, y, Math.cos(a) * r * 0.76 * ridge * (1 + 0.12 * front)), uv: [0.2, 0.2], c: c.clone().multiplyScalar(0.96 + 0.08 * front) }; }, { closed: true });
  if (b.far) return;
  // Schulterriemen, Bauchreifen
  for (const s of [-1, 1]) b.tube(m.stone, [v3(s * 0.11, 0.42, 0.12), v3(s * 0.13, 0.485, 0), v3(s * 0.11, 0.42, -0.13)], [0.02], new THREE.Color(LEATHER), 5);
  b.within(new THREE.Matrix4().makeScale(1, 1, 0.8), () => { for (const [r, y] of [[0.17, 0.0], [0.222, -0.1]]) b.lathe(m.gold, [[r, y - 0.012], [r + 0.014, y], [r, y + 0.012]], 22, () => new THREE.Color(0xf0c050)); });
}
/** Ganzer Harnisch auf einem Holzständer; Ursprung = Fuß, Blick nach +Z. */
export function armour(h: Hof, local: THREE.Matrix4, tone: number, plume: number, seed: number, arms = 0.35) {
  const { b, m } = h.M, c = new THREE.Color(tone), dark = c.clone().multiplyScalar(0.8), limb = (p: V, q: V, r0: number, r1: number) => b.tube(m.iron, [p, p.clone().lerp(q, 0.5), q], [r0, (r0 + r1) / 2 * 1.08, r1], c, b.far ? 5 : 12), joint = (p: V, r: number) => b.blob(m.iron, p, r, r, r, dark, 1, 1, 0, b.far ? 5 : 12, b.far ? 3 : 8);
  b.within(local, () => {
    b.slab(m.stone, -0.42, 0.42, 0, 0.16, -0.36, 0.36, pick(QUOIN, seed), { bev: 0.03 });
    b.within(frame(v3(0, 0.16, 0)), () => {
      for (const s of [-1, 1]) {
        limb(v3(s * 0.12, 0.92, 0), v3(s * 0.15, 0.54, 0.02), 0.1, 0.07); joint(v3(s * 0.15, 0.52, 0.04), 0.082); limb(v3(s * 0.15, 0.5, 0.02), v3(s * 0.16, 0.08, 0), 0.075, 0.05); b.beam(m.iron, v3(s * 0.16, 0.045, -0.07), v3(s * 0.19, 0.04, 0.2), 0.1, 0.09, c, { w1: 0.05, h1: 0.05, bevel: 0.25 });
        // Arm: Schulterkachel, Ellenbogen, Handschuh
        const sh = v3(s * 0.26, 1.42, 0), el = v3(s * 0.38, 1.16, 0.04), ha = v3(s * (0.38 - arms * 0.4), 0.98 + arms * 0.25, 0.26);
        b.blob(m.iron, sh, 0.115, 0.1, 0.115, c, 1, 1, 0, b.far ? 6 : 14, b.far ? 3 : 9); if (!b.far) for (const k of [1, 2]) b.blob(m.iron, sh.clone().lerp(el, k * 0.22), 0.095 - k * 0.008, 0.05, 0.1, k % 2 ? dark : c, 1, 1, 0, 12, 6);
        limb(sh, el, 0.07, 0.055); joint(el, 0.068); limb(el, ha, 0.06, 0.045); b.blob(m.iron, ha, 0.055, 0.05, 0.065, dark, 1, 1, 0, b.far ? 5 : 9, b.far ? 3 : 6);
      }
      // Beintaschen, Harnisch, Helm
      for (const s of [-1, 1]) for (let k = 0; k < (b.far ? 1 : 4); k++) b.within(frame(v3(s * 0.12, 0.98 - k * 0.055, 0.02), 0, -0.12), () => b.grid(m.iron, range(-1.3, 1.3, b.far ? 3 : 7), [0, 1], (a, q) => ({ p: v3(Math.sin(a) * 0.115, -q * (b.far ? 0.24 : 0.075), Math.cos(a) * (0.115 + q * 0.012)), uv: [0.2, 0.2], c: k % 2 ? dark : c }), { flip: true }));
      b.within(frame(v3(0, 1.03, 0)), () => cuirass(h, tone));
      b.within(frame(v3(0, 1.52, 0.01)), () => helmet(h, tone, false, plume));
    });
  });
}
const shield = (h: Hof, field: number, seed: number) => { const { b, m } = h.M; b.within(new THREE.Matrix4().makeScale(0.8, 1.12, 1), () => treeShield(h.M, 0.62, field, seed)); b.quad(m.wood, v3(0.24, -0.3, 0.0), v3(-0.24, -0.3, 0.0), v3(-0.24, 0.33, 0.0), v3(0.24, 0.33, 0.0), shade(OAK, seed)); };
/** Plinthe und Ständer des Kettenhemds, Zangenpfosten. */
function buildStand(h: Hof) {
  const { M } = h, { b, m } = M;
  b.within(frame(v3(ST.x, 0, ST.z)), () => { arcStones(b, m.stone, { r0: 0.4, r1: 0.74, y0: -0.03, y1: 0.2, a0: 0, a1: TAU }, 0.5, (s) => pick(QUOIN, s), 9840, { outer: true, bev: 0.03 }); });
  // Pfosten, an dem der Zangenarm Reihe um Reihe tiefer gleitet
  b.block(m.wood, 0.78, 1.18, ST.z + 0.62, 0.11, 2.36, 0.11, shade(OAK_DARK, 9842), 'y', 0.12); b.block(m.stone, 0.78, 0.06, ST.z + 0.62, 0.32, 0.16, 0.32, pick(QUOIN, 9843), 'y', 0.1);
}
/** Lagerböcke der Welle, Schleiftrog, Ziehstein, Haspelfuß, Ringkorb. */
function buildLine(h: Hof) {
  const { M } = h, { b, m } = M, dark = new THREE.Color(IRON_DARK), wd = (s: number) => shade(OAK, 9850 + s, 0.08);
  for (const x of [-3.42, -2.32]) { for (const s of [-1, 1]) b.beam(m.wood, v3(x, 0, AX.z + s * 0.42), v3(x, AX.y - 0.02, AX.z + s * 0.06), 0.12, 0.13, wd(x + s), { bevel: 0.12 }); b.block(m.wood, x, 0.16, AX.z, 0.12, 0.12, 0.86, wd(x * 2), 'z', 0.1); b.block(m.iron, x, AX.y, AX.z, 0.13, 0.2, 0.2, dark, 'y', 0.15); }
  // Wassertrog unter dem Schleifstein
  b.within(frame(v3(GRIND, 0, AX.z)), () => { for (const s of [-1, 1]) { b.slab(m.stone, s * 0.26 - 0.05, s * 0.26 + 0.05, 0, 0.52, -0.62, 0.62, pick(QUOIN, 9860 + s), { bev: 0.02 }); b.slab(m.stone, -0.21, 0.21, 0, 0.52, s * 0.57 - 0.05, s * 0.57 + 0.05, pick(QUOIN, 9863 + s), { bev: 0.02 }); } b.slab(m.stone, -0.21, 0.21, 0, 0.1, -0.52, 0.52, pick(QUOIN, 9866), { bev: 0 }); });
  // Hebelgestell, das den Brustpanzer an den Stein drückt
  for (const s of [-1, 1]) b.block(m.wood, GRIND + s * 0.38, 0.72, AX.z + 0.98, 0.09, 1.44, 0.09, shade(OAK_DARK, 9868 + s), 'y', 0.12);
  b.block(m.iron, GRIND, 1.36, AX.z + 0.98, 0.86, 0.05, 0.05, dark, 'x', 0.2);
  // Ziehstein: eiserne Platte mit Löchern in einem Bock
  b.within(frame(PLATE), () => { b.block(m.stone, 0, 0.12, 0, 0.5, 0.26, 0.4, pick(QUOIN, 9870), 'y', 0.05); for (const s of [-1, 1]) b.block(m.wood, s * 0.17, 0.68, 0, 0.1, 0.95, 0.14, wd(20 + s), 'y', 0.12); b.block(m.wood, 0, 1.18, 0, 0.5, 0.1, 0.16, wd(23), 'x', 0.12); b.block(m.iron, 0, 0.93, 0, 0.26, 0.3, 0.05, new THREE.Color(IRON), 'y', 0.05); if (!b.far) for (let i = 0; i < 9; i++) b.blob(m.iron, v3(-0.07 + (i % 3) * 0.07, 0.84 + Math.floor(i / 3) * 0.08, 0.026), 0.012, 0.012, 0.004, new THREE.Color(0x15171a), 1, 1, 0, 6, 3); });
  b.within(frame(REEL), () => { for (const q of range(0, TAU, 3).slice(0, 3)) b.beam(m.wood, v3(0, 0.34, 0), pol(q + 0.5, 0.36, 0.02), 0.07, 0.07, wd(q * 5), { bevel: 0.15 }); b.block(m.iron, 0, 0.55, 0, 0.04, 0.5, 0.04, dark, 'y', 0.2); });
  // Korb voller Ringe unter dem Dornende
  b.within(frame(CRATE), () => { b.lathe(m.wood, [[0.2, 0], [0.27, 0.34], [0.29, 0.36], [0.24, 0.36], [0.22, 0.26], [0.001, 0.26]], b.far ? 8 : 18, (a, k) => shade(k > 3 ? 0x99a3ac : OAK_LIGHT, 9880 + Math.floor(a * 5) + k, 0.14)); if (!b.far) for (let i = 0; i < 46; i++) { const q = hash01(i) * TAU, r = Math.sqrt(hash01(i + 60)) * 0.2; b.within(frame(v3(Math.sin(q) * r, 0.275 + hash01(i + 9) * 0.03, Math.cos(q) * r), hash01(i + 3) * 3, hash01(i + 4) * 1.2, hash01(i + 5) * 1.2), () => b.tube(m.iron, range(0, TAU, 7).map((a) => v3(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03)), [0.007], shade(STEEL, i, 0.12), 3)); } });
}
function buildForge(h: Hof) {
  const { M, a } = h, { b, m } = M;
  b.within(frame(FORGE), () => {
    b.slab(m.brick, -0.5, 0.5, 0, 0.74, -0.45, 0.5, new THREE.Color(0xffffff), { bev: 0.02, tile: 2.1 }); for (const [x0, x1, z0, z1] of [[-0.55, 0.55, 0.4, 0.55], [-0.55, -0.42, -0.45, 0.4], [0.42, 0.55, -0.45, 0.4]]) b.slab(m.stone, x0, x1, 0.74, 0.86, z0, z1, pick(QUOIN, x0 * 7 + z1), { bev: 0.02, under: true });
    coalBed(b, a.m, v3(0, 0.78, 0), 0.84, 0.8, 9900);
    b.slab(m.brick, -0.55, 0.55, 0, 1.6, -0.9, -0.44, new THREE.Color(0xffffff), { bev: 0.02, tile: 2.1 }); for (const s of [-1, 1]) b.beam(m.stone, v3(s * 0.45, 1.35, -0.48), v3(s * 0.45, 1.78, -0.1), 0.17, 0.17, pick(QUOIN, 9902 + s), { bevel: 0.05 });
  });
  const y = stack(b, a.m, FORGE.clone().add(v3(0, 1.72, -0.42)), 0.56, 0.3, 0.85, 9905, { d0: 0.46, d1: 0.28, cap: false, soot: 0, tones: [0xc4704e, 0xb8624a, 0xce8260] });
  stack(b, a.m, FORGE.clone().add(v3(0, y - 1.72 + 1.42, -0.42)), 0.29, 0.24, 1.9, 9920, { tones: [0xc4704e, 0xb8624a, 0xce8260], soot: 0.35 });
}

/** Punkte des Kettenhemds: Ring i sitzt bei `p`, Blick entlang `n`; der Reihe nach vom Hals bis zum Saum, Ärmel mit den Schulterreihen. */
interface Link { p: V; n: V; k: number }
const LINKS: Link[] = (() => {
  const prof: Array<[number, number]> = [[0.1, 1.72], [0.21, 1.69], [0.29, 1.63], [0.3, 1.5], [0.285, 1.36], [0.25, 1.2], [0.27, 1.05], [0.33, 0.85], [0.37, 0.66]], len = [0], all: Link[] = [];
  for (let i = 1; i < prof.length; i++) len.push(len[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const L = len[len.length - 1], at = (s: number) => { let i = 1; while (i < prof.length - 1 && len[i] < s) i++; const f = (s - len[i - 1]) / (len[i] - len[i - 1]); return [lerp(prof[i - 1][0], prof[i][0], f), lerp(prof[i - 1][1], prof[i][1], f), prof[i][1] - prof[i - 1][1], prof[i][0] - prof[i - 1][0]]; };
  for (let j = 0; j < ROWS; j++) {
    const [r, y, dy, dr] = at((j / (ROWS - 1)) * L), n = Math.round((TAU * r * 0.83) / 0.047);
    for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * TAU; all.push({ p: v3(Math.sin(a) * r, y, Math.cos(a) * r * 0.68), n: v3(Math.sin(a) * -dy, dr, (Math.cos(a) * -dy) / 0.68).normalize(), k: (j + a / TAU) / ROWS }); }
  }
  for (const s of [-1, 1]) for (let j = 0; j < 8; j++) { const c = v3(s * (0.27 + j * 0.032), 1.57 - j * 0.036, 0), d = v3(s * 0.66, -0.75, 0).normalize(), u = v3(-d.y, d.x, 0), r = 0.105 + j * 0.003, n = 15; for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * TAU, o = u.clone().multiplyScalar(Math.cos(a)).add(v3(0, 0, Math.sin(a))); all.push({ p: c.clone().addScaledVector(o, r), n: o, k: (3 + j + (s > 0 ? 0.25 : 0.75)) / ROWS }); } }
  return all.sort((p, q) => p.k - q.k);
})();

/** Gesteppter Unterzug auf dem Drehständer; Ursprung = Drehachse am Boden der Platte. */
const dummy = (h: Hof) => {
  const { b, m } = h.M, n = b.far ? 8 : 26, cloth = (a: number, i: number) => shade(i % 2 ? 0xa63a30 : 0xb8473a, 9930 + Math.floor((a / TAU) * 13), 0.05);
  b.lathe(m.wood, [[0.5, -0.09], [0.5, -0.02], [0.001, -0.01]], b.far ? 9 : 24, (a) => shade(OAK, Math.floor(a * 2), 0.1)); b.block(m.wood, 0, 0.35, 0, 0.09, 0.75, 0.09, shade(OAK_DARK, 2), 'y', 0.2);
  b.within(new THREE.Matrix4().makeScale(1, 1, 0.68), () => { b.lathe(m.stone, [[0.33, 0.7], [0.3, 0.86], [0.24, 1.05], [0.22, 1.2], [0.255, 1.36], [0.27, 1.5], [0.255, 1.61], [0.18, 1.67], [0.08, 1.7], [0.001, 1.71]], n, cloth); });
  for (const s of [-1, 1]) b.tube(m.stone, [v3(s * 0.2, 1.58, 0), v3(s * 0.36, 1.48, 0), v3(s * 0.52, 1.3, 0)], [0.09, 0.085, 0.07], new THREE.Color(0xb0412f), b.far ? 5 : 12);
  b.blob(m.wood, v3(0, 1.8, 0), 0.07, 0.09, 0.07, shade(OAK_LIGHT, 4), 1, 1, 0, b.far ? 5 : 12, b.far ? 3 : 8);
};
const shaft = (h: Hof) => {
  const { b, m } = h.M, dark = new THREE.Color(IRON_DARK), n = b.far ? 9 : 22, P = (a: number, r: number, x: number) => v3(x, Math.cos(a) * r, Math.sin(a) * r), FR = 0.72;
  b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => { b.lathe(m.wood, [[0.001, AX.x0], [0.065, AX.x0], [0.065, DORN[0] - 0.1], [0.001, DORN[0] - 0.1]], b.far ? 6 : 10, (q) => shade(OAK, Math.floor(q * 2), 0.09)); b.lathe(m.iron, [[0.024, DORN[0] - 0.12], [0.024, DORN[1]], [0.001, DORN[1]]], b.far ? 5 : 12, () => new THREE.Color(IRON)); });
  for (let i = 0; i < n; i++) b.beam(m.wood, P((i / n) * TAU, FR, FLY), P(((i + 1) / n) * TAU, FR, FLY), 0.12, 0.13, shade(OAK, 40 + i, 0.09), { up: P(((i + 0.5) / n) * TAU, 1, 0), bevel: 0.1, ends: false });
  for (let k = 0; k < 6; k++) b.beam(m.wood, P((k / 6) * TAU, 0.05, FLY), P((k / 6) * TAU, FR, FLY), 0.07, 0.08, shade(OAK, 60 + k, 0.09), { bevel: 0.15 });
  if (!b.far) for (let i = 0; i < n; i += 2) b.blob(m.iron, P((i / n) * TAU, FR + 0.066, FLY), 0.02, 0.02, 0.02, dark, 1, 1, 0, 5, 3);
  b.block(m.wood, FLY - 0.16, 0.5, 0, 0.28, 0.06, 0.06, shade(OAK_LIGHT, 3), 'x', 0.28);
  b.within(frame(v3(GRIND, 0, 0)), () => grindstone(b, h.a.m, 0.62, 0.22, 9950));
  // Drahtwendel auf dem Dorn
  const coil = b.far ? 6 : 24; b.tube(m.iron, range(0, coil * TAU, b.far ? 24 : coil * 9).map((a) => { const x = lerp(DORN[0], DORN[1] - 0.04, a / (coil * TAU)); return P(-a, 0.036, x); }), [0.009], new THREE.Color(STEEL), 4);
};

const spec = (kit: BauKit): AntikYard => ({
  key: 'plattnerei', distance: 56,
  fires: [{ at: FORGE.clone().add(v3(0, 0.8, 0)), r: 0.3, h: 0.6, light: 5 }],
  moving: [
    { name: 'welle', at: v3(0, AX.y, AX.z), build: (t, a) => shaft(hofOf(kit, t, a)), move: (o, t) => { o.rotation.x = t * SPIN; } },
    { name: 'haspel', at: REEL.clone().setY(0.62), build: (_t, a) => { const { b, m } = a; for (const y of [-0.1, 0.16]) b.lathe(m.wood, [[0.001, y - 0.02], [0.3, y - 0.02], [0.3, y + 0.02], [0.001, y + 0.02]], b.far ? 7 : 20, (q) => shade(OAK, Math.floor(q * 3), 0.1)); b.lathe(m.bronze, [[0.12, -0.08], [0.22, -0.08], [0.24, 0], [0.22, 0.14], [0.12, 0.14]], b.far ? 7 : 20, (q, k) => shade(STEEL, Math.floor(q * 9) + k, 0.16)); }, move: (o, t) => { o.rotation.y = -t * SPIN * 0.17; } },
    { name: 'staender', at: v3(ST.x, ST.z ? ST.y : 0, ST.z), build: (t, a) => dummy(hofOf(kit, t, a)), move: (o, t) => { o.rotation.y = -turn(t); } },
    { name: 'panzer', at: v3(GRIND, 1.36, AX.z + 0.98), build: (t, a) => { const h = hofOf(kit, t, a), { b, m } = h.M; b.beam(m.wood, v3(0, 0.0, 0.42), v3(0, -0.02, -0.12), 0.07, 0.08, shade(OAK_LIGHT, 7), { bevel: 0.2 }); b.within(frame(v3(0, -0.14, -0.26), Math.PI, -0.5), () => b.within(frame(v3(0, -0.22, 0)), () => cuirass(h, 0xc4ccd4))); }, move: (o, t) => { o.rotation.x = 0.1 * press(t) - 0.12; } },
    { name: 'zange', at: v3(0, 0, 0), build: (t, a) => { const { b, m } = hofOf(kit, t, a).M, y = 0; b.block(m.iron, 0.78, y, ST.z + 0.62, 0.17, 0.14, 0.17, new THREE.Color(IRON_DARK), 'y', 0.1); b.beam(m.wood, v3(0.78, y, ST.z + 0.62), v3(0.13, y, ST.z + 0.58), 0.06, 0.06, shade(OAK_LIGHT, 8), { bevel: 0.2 }); for (const s of [-1, 1]) b.tube(m.iron, [v3(0.1 + s * 0.05, y - 0.02, ST.z + 0.68), v3(0.03, y, ST.z + 0.5), v3(-0.0 - s * 0.022, y, ST.z + 0.42), v3(0, y, ST.z + 0.35)], [0.016], new THREE.Color(IRONWORK), 5); }, move: (o, t) => { const c = cycle(t, T); o.position.set(c > DONE - 0.5 && c < T - 1 ? 0.0 : 0, pliers(t), track(c, [[DONE - 0.4, 0], [DONE + 0.6, 0.3], [T - 1.6, 0.3], [T - 0.4, 0]])); } },
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a), { b } = a, { m } = h.M;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x6a5646), 0.4 * Math.max(spot(x, z, 3.0, 0, 1.6), spot(x, z, -2.6, 1.9, 1.9))); return 0.92; }, 0.95);
    paving(b, a.m, -1.0, 1.0, S.z1 + 0.05, 4.05, 0.55, 0.09, 9960, (x, z) => Math.hypot(x - ST.x, z - ST.z) > 0.6); kerbs(h, -1.06, 1.06, S.z1 + 0.12, 4.1, 0.13, 9961, 'lrf');
    buildHouse(h); buildStand(h); buildLine(h); buildForge(h);
    armour(h, frame(v3(1.85, 0, 0.55), 0.25), STEEL, 0xc23a34, 9970); armour(h, frame(v3(3.05, 0, 1.75), 0.6), 0xc0cad6, 0x2f62b0, 9980, 0.6);
    // In den Bögen: Rüstung und Schilde im Halbdunkel
    armour(h, frame(v3(-0.95, 0.02, -1.55)), 0xaab4be, 0xe0b040, 9985); for (const [i, x] of [0.62, 1.22].entries()) b.within(frame(v3(x, 0.55, -1.5 + i * 0.1), 0, -0.16), () => shield(h, i ? 0x2d5f9e : 0x2f6b3c, 9990 + i));
    // Schildgestell vorn rechts
    b.within(frame(v3(2.15, 0, 2.95), 0.5), () => { for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.72, 0, 0.12), v3(s * 0.72, 1.05, -0.12), 0.09, 0.09, shade(OAK, s), { bevel: 0.15 }); for (const y of [0.3, 0.92]) b.block(m.wood, 0, y, 0.05 - y * 0.2, 1.6, 0.08, 0.08, shade(OAK, y * 5), 'x', 0.15); for (const [i, c] of [0xb5392f, 0x2f6b3c].entries()) b.within(frame(v3(i ? 0.36 : -0.36, 0.7, 0.03), 0, -0.2), () => shield(h, c, 9995 + i)); });
    anvil(b, a.m, frame(v3(2.35, 0, -0.35), 2.7), 0.8, 0.9, 9997);
    if (!b.far) { b.within(frame(v3(2.35, 0.95, -0.35), 1.2, -1.45), () => cuirass(h, 0xb4bcc4)); (['hammer', 'tongs', 'hammer', 'tongs'] as const).forEach((k, i) => tool(b, a.m, frame(v3(S.x1 + 0.13, 1.75, -2.75 + i * 0.32), Math.PI / 2), k, 0.6, 9999 + i)); b.block(m.wood, S.x1 + 0.08, 1.78, -2.27, 1.4, 0.09, 0.07, shade(OAK, 9), 'x', 0.1); }
    barrel(b, m.parts, v3(3.75, 0, -0.15), 0.75, 10004);
    dressYard(t, R, rim, 36, 60, (x, z) => Math.hypot(x, z) < R - 0.3 && Math.abs(x) > 1.2 && z > -0.2 && Math.hypot(x, z) > 3.4 && Math.hypot(x - REEL.x, z - REEL.z) > 0.6 && Math.hypot(x - 2.15, z - 2.95) > 1);
  },
});
/** Der Ständer dreht sich je zwei Reihen einmal, damit die Zange vorn immer an der Naht arbeitet. */
function turn(t: number) { const c = cycle(t, T); return c < DONE ? ((c - 1) / TURN) * TAU : ((DONE - 1) / TURN) * TAU + smoothstep(c, DONE, T) * 0.3; }
const pliers = (t: number) => ST.y + track(cycle(t, T), [[1, 1.66], [DONE - 0.3, 0.7], [DONE + 1.5, 0.7], [T - 0.3, 1.66]]);
const press = (t: number) => Math.max(0, Math.sin(t * 0.9)) ** 0.5;

export const plattnereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const PLATTNEREI_WORK: WorkSpot[] = [
  { at: [-0.1, 2.0], face: Math.PI, job: 'verknüpft mit der Zange Ring um Ring zum Kettenhemd', path: [[0, 4.3], [0, 3.2], [-0.1, 2.0]] },
  { at: [-2.8, 3.42], face: Math.PI, job: 'schleift den Brustpanzer blank', path: [[-2.75, 3.65], [-2.8, 3.42]] },
];

function work(g: THREE.Group, anims: Anim[]) {
  // Kettenhemd aus echten Ringen
  const steel = new THREE.MeshStandardMaterial({ color: 0xc8d2dc, roughness: 0.38, metalness: 0.55, envMapIntensity: 1 }), geo = new THREE.TorusGeometry(0.032, 0.0105, 3, 7), mail = new THREE.InstancedMesh(geo, steel, LINKS.length), o = new THREE.Object3D(), z = v3(0, 0, 1);
  LINKS.forEach((l, i) => { o.position.copy(l.p); o.quaternion.setFromUnitVectors(z, l.n); o.rotateY(i % 2 ? 0.5 : -0.5); o.updateMatrix(); mail.setMatrixAt(i, o.matrix); });
  mail.castShadow = true; mail.frustumCulled = false; live(mail);
  const shirt = new THREE.Group(); shirt.add(mail); g.add(shirt);
  const rope = cord(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), 0.022), hanger = piece(g, (b) => { const w = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }); b.block(w, 0, -0.16, 0, 0.5, 0.05, 0.05, new THREE.Color(OAK_LIGHT), 'x', 0.2); for (const s of [-1, 1]) b.beam(w, v3(0, 0.02, 0), v3(s * 0.22, -0.15, 0), 0.018, 0.018, new THREE.Color(0xe0c08a), { bevel: 0 }); });
  const step = (t: number) => {
    const h = hook(t), c = cycle(t, T);
    mail.count = Math.max(1, Math.round(LINKS.length * knit(t))); shirt.visible = c > 1 && c < 53.6;
    shirt.position.set(ST.x, ST.y + (h.on ? h.y - HOOK0 : 0), h.on ? h.z : ST.z); shirt.rotation.y = h.on ? -turn(T * 0 + 45.9) * (1 - smoothstep(c, 46, 50)) % TAU : -turn(t);
    hanger.position.set(0, h.y, h.z); hanger.rotation.y = h.on ? shirt.rotation.y : 0; stretch(rope, v3(0, h.y, h.z), v3(0, BOOM, h.z)); hanger.visible = rope.visible = h.z > S.z1 - 0.4 || true;
  };
  step(0); anims.push(step);
  // Draht: Haspel – Ziehstein – Dorn
  const wire = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.6 });
  stretch(cord(g, wire, 0.013, 0xb09070), REEL.clone().add(v3(0.2, 0.65, 0)), PLATE.clone().add(v3(0, 0.95, 0.02))); stretch(cord(g, wire, 0.009, STEEL), PLATE.clone().add(v3(0, 0.95, -0.02)), v3(DORN[0] + 0.03, AX.y + 0.034, AX.z));
  // Ringe fallen vom Dornende in den Korb
  const n = 14, fall = new THREE.InstancedMesh(new THREE.TorusGeometry(0.032, 0.009, 3, 8), steel, n); fall.frustumCulled = false; live(fall); g.add(fall);
  const drop = (t: number) => { for (let i = 0; i < n; i++) { const a = cycle(t + (i / n) * 2.6, 2.6), y = AX.y - 0.03 - 4.9 * a * a; o.position.set(DORN[1] + 0.03 + a * 0.12 + (hash01(i) - 0.5) * 0.05, y, AX.z + (hash01(i + 5) - 0.5) * 0.08); o.rotation.set(a * 9, Math.PI / 2 + a * 5, i); o.scale.setScalar(y > 0.3 ? 1 : 0.0001); o.updateMatrix(); fall.setMatrixAt(i, o.matrix); } fall.instanceMatrix.needsUpdate = true; };
  drop(0); anims.push(drop); o.scale.setScalar(1);
  // Schleiffunken, solange der Panzer anliegt; Wasser im Trog
  sparks(g, anims, { n: 60, at: v3(GRIND, AX.y + 0.42, AX.z + 0.5), dir: v3(0, -0.4, 1), spread: 0.5, speed: 3.4, life: 0.5, seed: 10020, size: 0.014, age: (t, q) => (press(t) > 0.35 ? cycle(t + q * 0.6, 0.6) - 0.05 : -1) });
  const tub = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 1.04).rotateX(-Math.PI / 2), poolMaterial(anims)); tub.position.set(GRIND, 0.42, AX.z); tub.userData.live = true; g.add(tub);
}

/** Plattnerei fürs Spiel. */
export function buildPlattnerei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  work(g, anims);
  embers(g, anims, FORGE.clone().setY(0.8), 0.76, 0.72, 10040);
  addSoftSmoke(g, daylight, anims, FORGE.clone().add(v3(0, 4.55, -0.42)), { opacity: 0.4, size: 0.7, height: 3, tone: 0.65 });
  return g;
}
