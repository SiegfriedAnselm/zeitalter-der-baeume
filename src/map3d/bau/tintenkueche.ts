// Tintenküche (Epoche 6, s_ink): Hier entsteht die Farbe für die Druckerei. Im Kupferkessel siedet Leinöl zu Firnis, der heiße Rauch dreht
// auf dem Schornstein einen Flügel (Rauchdreher, wie ihn Leonardo zeichnete), der über Welle und Kammrad den Läuferstein der Reibschale
// antreibt. Firnis fließt aus dem Kessel in die Schale, Ruß rutscht aus der Luke dazu, der Läufer reibt beides schwarz, und die Farbe
// läuft in Gläser auf einer Drehlade, die die vollen in den Lagerraum dreht und leere bringt. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, paving, pool, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { chute } from './baustoff';
import { luke, lukeLeaf, lukeRoom, shelf, table } from './druck';
import { addSoftSmoke } from './effekte';
import { IRON, IRON_DARK, stack, steam, swarm } from './esse';
import { cycle, mixMaterial, stream, streamMaterial, track, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { gear } from './kultur';
import { kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { BEAM, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, treeShield, type Box } from './mittelalter';
import { kilnFire } from './ofen';
import { BLUE, boxTree, facade, hipRoof, renaissance, rustica, starCornice, tone, turned, type Bay, type Ren } from './renaissance';
import { hofOf } from './stahl';
import { frame, pick, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard } from './urzeit';

const { clamp } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 3.5, rim = (a: number) => 3.28 + 0.08 * Math.sin(a * 3 + 1.4) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 14001) - 0.5) * 0.24;
const HOUSE: Box = { x0: -2.7, x1: 0.5, z0: -2.85, z1: -0.9 }, HCX = (HOUSE.x0 + HOUSE.x1) / 2, EAVE = 2.95;
/** Herd mit Kessel, Schornstein mit Flügel. */
const HEARTH: Box = { x0: 1.0, x1: 2.1, z0: -1.95, z1: -0.6 }, HTOP = 0.85, K = v3(1.55, 0, -1.12), KR = 0.42, FLUE = v3(1.55, 0, -2.32), FTOP = 3.05;
/** Reibschale, Läufer, Kammrad. */
const M = v3(-0.42, 0, 0.12), BED = 0.86, DISH = 0.54, RUN = 0.3, CROWN = v3(M.x, 2.02, M.z), CR = 0.34, PR = 0.16, SHAFT_Y = CROWN.y - 0.06 - PR;
/** Drehlade im Bogen der Hauswand. */
const TRAY = v3(-1.72, 0.52, HOUSE.z1 - 0.02), TR = 0.42, JAR = { r: 0.085, h: 0.2 };
const SOOT = { x: 0.1, y: 1.36, w: 0.38, h: 0.42 };
const FRONT = TRAY.clone().add(v3(0, 0, TR));
/** Wege: Firnis vom Kessel zur Schale, Farbe zur Drehlade, Leinöl vom Fass. */
const VARNISH = [v3(1.24, 1.06, -0.88), v3(1.08, 1.03, -0.74), v3(0.16, 0.965, 0.0)], INK = [v3(M.x - 0.5, 0.875, M.z - 0.04), v3(-1.0, 0.85, 0.04), v3(-1.62, 0.8, -0.4)];
const CASK = v3(2.72, 1.52, K.z);

// ── Ablauf ──────────────────────────────────────────
const T = 24, SPIN = 0.9;
const POUR = [[10, 12.4], [14, 16.4], [18, 20.4]] as const;
const level = (c: number) => track(c, [[0.6, 0.12], [3.2, 0.86], [4, 0.86], [6, 1], [10.2, 1], [12.5, 0.7], [14.2, 0.7], [16.5, 0.41], [18.2, 0.41], [20.6, 0.12], [24, 0.12]]);
const turns = (t: number) => 3 * Math.floor(t / T) + track(cycle(t, T), [[12.9, 0], [13.8, 1]]) + track(cycle(t, T), [[16.9, 0], [17.8, 1]]) + track(cycle(t, T), [[20.9, 0], [21.8, 1]]);
const flap = (t: number) => track(cycle(t, T), [[2.4, 0], [3.2, 1], [5.4, 1], [6.3, 0]]);
const boil = (c: number) => track(c, [[0, 1], [0.5, 0.95], [4, 0.75], [7.4, 0], [9, 0], [22, 1], [24, 1]]);

// ── Haus ────────────────────────────────────────────
function buildHouse(S: Ren) {
  const { b, m } = S, L = (x: number) => x - HCX, base = 0.42, GROUND = 0xe2caa0;
  const arch = luke(L(TRAY.x), 0.46, 1.14, 1.02, 0.2), slot = luke(L(SOOT.x), SOOT.y, SOOT.w, SOOT.h, 0.2);
  for (const f of ['front', 'back', 'left', 'right'] as const) {
    const bays: Bay[] = f === 'front' ? [arch, slot] : f === 'left' ? [{ x: 0, y: 0, w: 0.8, h: 1.85, kind: 'leaf' }] : f === 'back' ? [-0.8, 0.8].map((x): Bay => ({ x, y: 0.85, w: 0.62, h: 0.95, kind: 'cross', top: 'flat' })) : [];
    onFace(b, HOUSE, f, 0, (w) => {
      facade(S, w, EAVE, bays, 1401 + w); b.slab(m.stone, -w / 2 - 0.05, f === 'left' ? -0.56 : w / 2 + 0.05, 0, base, -0.02, 0.07, tone(GROUND), { bev: b.far ? 0 : 0.02 }); if (f === 'left') b.slab(m.stone, 0.56, w / 2 + 0.05, 0, base, -0.02, 0.07, tone(GROUND), { bev: b.far ? 0 : 0.02 });
      starCornice(S, w, EAVE - 0.68, 14010, { corner: 0.3, stars: 0.5 });
      if (f !== 'front') return;
      lukeRoom(S, arch, 1.35, 14020, () => store(S), { side: 0.1, up: 0.2, tint: 0xd8a878 }); lukeRoom(S, slot, 0.7, 14030, () => { for (let k = 0; k < 12; k++) b.blob(m.plant, v3((hash01(14040 + k) - 0.5) * 0.3, 0.0, -0.12 - 0.22 * hash01(k * 7)), 0.08, 0.05, 0.08, shade(0x34323a, k, 0.1), k, 0.8, 0.2, 7, 4); for (const x of [-0.13, 0.13]) b.within(frame(v3(x, 0, -0.52)), () => { b.lathe(m.wood, [[0.001, 0], [0.1, 0], [0.12, 0.2], [0.1, 0.2], [0.095, 0.15]], 12, () => shade(0xb9683c, 14045 + x)); b.blob(m.plant, v3(0, 0.15, 0), 0.095, 0.07, 0.095, shade(0x34323a, x), 5, 0.8, 0.15, 9, 5); }); }, { side: 0.1, up: 0.1, tint: 0xe8c890 });
      b.within(frame(v3(L(-0.75), 1.78, 0.07)), () => treeShield(S, 0.3, BLUE, 14050));
    });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(S, sx < 0 ? HOUSE.x0 : HOUSE.x1, sz < 0 ? HOUSE.z0 : HOUSE.z1, sx, sz, base + 0.02, EAVE - 0.7, 14060 + sx * 3 + sz, 0.55);
  hipRoof(S, HOUSE, EAVE + 0.06, 1.05, 14070, 0.3);
  // Wellenlager über der Reibschale: Kragbalken aus der Wand
  { const y = CROWN.y + 0.2; b.block(m.wood, M.x, y, (HOUSE.z1 + M.z) / 2 + 0.06, 0.14, 0.13, M.z - HOUSE.z1 + 0.24, shade(BEAM, 14080), 'z', 0.1); b.beam(m.wood, v3(M.x, y - 0.04, M.z - 0.5), v3(M.x, y - 0.52, HOUSE.z1 + 0.02), 0.09, 0.09, shade(OAK, 14081), { bevel: 0.1 }); b.block(m.iron, M.x, y, M.z, 0.18, 0.16, 0.16, new THREE.Color(IRON_DARK), 'y', 0.15); }
  b.block(m.stone, M.x, SHAFT_Y, HOUSE.z1 + 0.05, 0.3, 0.3, 0.14, pick(QUOIN, 14083), 'x', 0.1);
}
/** Glasierter Krug, mit Leinen zugebunden; Ursprung = Mitte unten. */
function jug(b: Ren['b'], mat: THREE.Material, c: THREE.Color) {
  b.lathe(mat, [[0.001, 0], [0.07, 0], [0.082, 0.03], [0.082, 0.14], [0.052, 0.172]], 12, () => c); b.lathe(mat, [[0.05, 0.168], [0.064, 0.172], [0.058, 0.2], [0.03, 0.218], [0.001, 0.222]], 12, () => tone(0xf2dcae));
}
/** Lagerraum hinter der Drehlade (System der Luke): Regale mit vollen Gläsern und Krügen. */
function store({ b, m }: Ren) {
  b.block(m.wood, 0, -0.2, 0.04, 0.12, 0.42, 0.12, shade(OAK_DARK, 14100), 'y', 0.1);
  for (const [i, y] of [0.18, 0.56, 0.92].entries()) { shelf({ b, m }, -0.66, 0.66, y, -0.98, 0.26, 14102 + i); for (let k = 0; k < 7; k++) { const c = shade([0x1d1b22, 0x9a3a2c, 0xc99848, 0x35527c][Math.floor(hash01(i * 7 + k + 3) * 4)], k, 0.08); b.within(frame(v3(-0.57 + k * 0.19, y, -1.12)), () => jug(b, m.wood, c)); } }
}

// ── Herd, Schornstein ───────────────────────────────
function buildHearth(S: Ren, am: Hof['a']['m']) {
  const { b, m, r } = S, q = HEARTH, copper = tone(0xe08a58), dark = new THREE.Color(IRON_DARK);
  for (const f of ['front', 'left', 'right', 'back'] as const) onFace(b, q, f, 0, (W) => { const bays: Bay[] = f === 'front' ? [{ x: 0, y: 0.1, w: 0.44, h: 0.5, kind: 'open', T: 0.5 }] : []; facade(S, W, HTOP - 0.1, bays, 1410 + W, { mat: 'stone', tint: 0xe0c49a }); if (f !== 'back') rustica(S, W, 0.06, HTOP - 0.12, bays, 14110 + W, 0.03); });
  b.slab(m.stone, q.x0 - 0.07, q.x1 + 0.07, HTOP - 0.1, HTOP, q.z0, q.z1 + 0.07, tone(0xf0d8a8), { bev: b.far ? 0 : 0.02, under: true });
  // Kessel
  b.within(frame(v3(K.x, 0, K.z)), () => {
    turned(b, r.brass, [[KR * 0.9, HTOP - 0.01], [KR + 0.03, HTOP + 0.12], [KR + 0.02, 1.27], [KR + 0.06, 1.3], [KR + 0.06, 1.33], [KR - 0.02, 1.33], [KR - 0.03, 1.27], [KR - 0.03, 0.98], [0.001, 0.96]], b.far ? 20 : 34, () => copper);
    if (!b.far) { for (let i = 0; i < 18; i++) { const e = (i / 18) * TAU; b.blob(r.brass, v3(Math.cos(e) * (KR + 0.028), 1.2, Math.sin(e) * (KR + 0.028)), 0.017, 0.017, 0.017, tone(0xf0b080), i, 1, 0, 6, 4); } for (const s of [-1, 1]) b.tube(m.iron, range(0, Math.PI, 8).map((e) => v3(Math.cos(e) * 0.1, 1.22 - Math.sin(e) * 0.09, s * (KR + 0.05))), [0.016], dark, 6); }
  });
  // Rinne vom Kessel zur Schale
  gutter(S, VARNISH.slice(1), 0.09, copper); b.beam(r.brass, v3(1.3, 1.06, -0.93), v3(1.1, 1.05, -0.755), 0.07, 0.07, copper, { bevel: 0.28 }); b.block(r.brass, 1.17, 1.13, -0.815, 0.03, 0.12, 0.03, copper, 'y', 0.2);
  for (const k of [0.12, 0.62]) { const p = VARNISH[1].clone().lerp(VARNISH[2], k); b.block(m.iron, p.x, p.y / 2 - 0.03, p.z, 0.035, p.y - 0.05, 0.035, dark, 'y', 0.2); b.block(m.stone, p.x, 0.11, p.z, 0.18, 0.12, 0.18, pick(QUOIN, 14133 + k), 'y', 0.1); }
  // Ölfass auf Bock
  b.within(frame(CASK.clone().add(v3(0.36, 0, 0)), 0, 0, Math.PI / 2), () => { b.lathe(m.wood, range(0, 1, b.far ? 4 : 8).map((k): [number, number] => [0.22 + 0.055 * Math.sin(k * Math.PI), k * 0.74]), b.far ? 18 : 22, (e) => shade(OAK_LIGHT, 14140 + Math.floor((e / TAU) * 14 + 7), 0.1)); for (const y of [0, 0.74]) b.lathe(m.wood, y ? [[0.215, y - 0.03], [0.001, y - 0.03]] : [[0.001, 0.03], [0.215, 0.03]], 16, () => shade(OAK, 14141)); for (const y of [0.08, 0.24, 0.5, 0.66]) { const e = 0.224 + 0.055 * Math.sin((y / 0.74) * Math.PI); b.lathe(m.iron, [[e, y - 0.025], [e + 0.012, y - 0.02], [e + 0.012, y + 0.02], [e, y + 0.025]], b.far ? 14 : 22, () => dark); } });
  for (const x of [2.5, 2.92]) { for (const s of [-1, 1]) b.beam(m.wood, v3(x, 1.3, K.z + s * 0.16), v3(x, 0, K.z + s * 0.34), 0.08, 0.08, shade(OAK_DARK, 14145 + x + s), { bevel: 0.1 }); b.block(m.wood, x, 1.24, K.z, 0.09, 0.1, 0.5, shade(BEAM, 14147 + x), 'z', 0.1); b.block(m.wood, x, 0.45, K.z, 0.06, 0.07, 0.56, shade(OAK, 14149 + x), 'z', 0.1); }
  b.beam(r.brass, v3(2.4, 1.42, K.z), v3(1.98, 1.4, K.z), 0.05, 0.05, tone(0xf2c14e), { bevel: 0.28 }); b.block(r.brass, 2.2, 1.47, K.z, 0.035, 0.11, 0.035, tone(0xf2c14e), 'y', 0.2);
  // Schornstein mit offener Laterne und Kupferhaube
  stack(b, am, v3(FLUE.x, 0, FLUE.z), 0.86, 0.62, FTOP, 14150, { cap: false, soot: 0.12, tones: [0xf0dcb0, 0xe6cfa0, 0xf6e6c4, 0xeac8a0] });
  b.slab(m.stone, FLUE.x - 0.4, FLUE.x + 0.4, FTOP - 0.02, FTOP + 0.09, FLUE.z - 0.4, FLUE.z + 0.4, tone(0xf0dcb0), { bev: b.far ? 0 : 0.02, under: true });
  b.within(frame(v3(FLUE.x, FTOP + 0.09, FLUE.z)), () => { b.lathe(m.stone, [[0.3, 0], [0.29, 0.06], [0.24, 0.06], [0.22, 0.01]], b.far ? 14 : 24, () => tone(0xe6cfa0)); b.lathe(m.stone, [[0.23, 0.012], [0.001, 0.008]], 16, () => new THREE.Color(0x6a5648)); });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.block(m.stone, FLUE.x + x * 0.32, FTOP + 0.36, FLUE.z + z * 0.32, 0.1, 0.56, 0.1, tone(0xf0dcb0), 'y', 0.1);
  b.slab(m.stone, FLUE.x - 0.42, FLUE.x + 0.42, FTOP + 0.63, FTOP + 0.72, FLUE.z - 0.42, FLUE.z + 0.42, tone(0xf0dcb0), { bev: b.far ? 0 : 0.02, under: true });
  b.within(frame(v3(FLUE.x, FTOP + 0.72, FLUE.z)), () => turned(b, r.patina, [[0.4, 0], [0.38, 0.1], [0.26, 0.24], [0.08, 0.34], [0.05, 0.42], [0.001, 0.46]], b.far ? 16 : 24, () => tone(0xd8f0e4)));
  b.block(m.stone, 0.56, SHAFT_Y, FLUE.z, 0.14, 0.28, 0.28, pick(QUOIN, 14155), 'x', 0.1); b.block(m.stone, 1.16, SHAFT_Y, FLUE.z, 0.14, 0.28, 0.28, pick(QUOIN, 14156), 'x', 0.1);
}
/** Kupferrinne mit rundem Boden entlang eines Weges (Oberkante des Bodens). */
function gutter({ b, r }: Ren, path: V[], w: number, c: THREE.Color) {
  for (let i = 0; i + 1 < path.length; i++) { const p = path[i], q = path[i + 1], s = v3(q.z - p.z, 0, p.x - q.x).normalize(), up = v3(0, 1, 0); b.beam(r.brass, p.clone().addScaledVector(up, -0.012), q.clone().addScaledVector(up, -0.012), w, 0.02, c, { up, bevel: 0 }); for (const e of [-1, 1]) b.beam(r.brass, p.clone().addScaledVector(s, (e * w) / 2).addScaledVector(up, 0.022), q.clone().addScaledVector(s, (e * w) / 2).addScaledVector(up, 0.022), 0.016, 0.07, c, { up, bevel: 0 }); }
}

// ── Reibschale ──────────────────────────────────────
function buildMill(S: Ren) {
  const { b, m, r } = S, n = b.far ? 24 : 32;
  b.within(frame(M), () => {
    for (let k = 0; k < 3; k++) b.lathe(m.stone, [[0.42, 0.06 + k * 0.2], [0.47, 0.075 + k * 0.2], [0.47, 0.245 + k * 0.2], [0.42, 0.26 + k * 0.2]], n, (e) => pick(QUOIN, 14200 + k * 11 + Math.floor((e / TAU) * 8 + 4 + k * 0.5)));
    b.lathe(m.stone, [[0.42, 0.66], [DISH + 0.09, 0.7], [DISH + 0.1, 0.93], [DISH + 0.08, 0.96], [DISH + 0.01, 0.96], [DISH - 0.02, BED - 0.03], [0.001, BED - 0.03]], n, () => shade(0xece0c4, 14210));
    b.lathe(m.iron, [[DISH + 0.1, 0.78], [DISH + 0.115, 0.785], [DISH + 0.115, 0.835], [DISH + 0.1, 0.84]], n, () => new THREE.Color(IRON_DARK));
  });
  gutter(S, INK, 0.085, tone(0xe08a58)); const p = INK[2]; b.block(m.iron, p.x + 0.1, p.y / 2 - 0.02, p.z + 0.06, 0.03, p.y - 0.06, 0.03, new THREE.Color(IRON_DARK), 'y', 0.2); b.block(m.stone, p.x + 0.1, 0.11, p.z + 0.06, 0.18, 0.12, 0.18, pick(QUOIN, 14216), 'y', 0.1);
  b.block(r.brass, INK[0].x - 0.12, 0.92, INK[0].z, 0.03, 0.12, 0.1, tone(0xe08a58), 'y', 0.1);
}
/** Spindel mit Kammrad, Läuferstein und Schaber; Ursprung = Mitte der Schale am Boden. */
const spindle = ({ b, m }: Ren) => {
  b.lathe(m.wood, [[0.001, BED - 0.02], [0.05, BED - 0.02], [0.05, CROWN.y + 0.16], [0.001, CROWN.y + 0.16]], 14, (e) => shade(OAK, 14230 + Math.floor(e * 2), 0.08));
  b.within(frame(v3(0, CROWN.y, 0)), () => { gear(b, m.wood, CR, 0.06, 17, shade(OAK_LIGHT, 14232)); for (let i = 0; i < 17; i++) { const e = (i / 17) * TAU; if (!b.far) b.block(m.wood, Math.cos(e) * (CR - 0.05), -0.055, Math.sin(e) * (CR - 0.05), 0.035, 0.07, 0.035, shade(0xb98a58, i), 'y', 0.1); } for (const e of [0, Math.PI / 2]) b.block(m.wood, 0, 0, 0, e ? 0.06 : CR * 1.6, 0.05, e ? CR * 1.6 : 0.06, shade(OAK_DARK, 14234), e ? 'z' : 'x', 0.1); });
  b.block(m.iron, 0, BED + 0.31, 0, 0.13, 0.12, 0.13, new THREE.Color(IRON_DARK), 'y', 0.2); b.beam(m.iron, v3(0, BED + 0.31, 0), v3(RUN + 0.16, BED + 0.31, 0), 0.04, 0.04, new THREE.Color(IRON), { bevel: 0.25 });
  // Schaber gegenüber
  b.beam(m.wood, v3(0, BED + 0.31, 0), v3(-0.36, BED + 0.28, 0), 0.05, 0.05, shade(OAK, 14236), { bevel: 0.15 }); b.block(m.wood, -0.36, BED + 0.14, 0, 0.05, 0.3, 0.05, shade(OAK_DARK, 14237), 'y', 0.1); b.within(frame(v3(-0.34, BED + 0.03, 0), 0.5), () => b.block(m.iron, 0, 0, 0, 0.26, 0.07, 0.02, new THREE.Color(IRON), 'x', 0));
};
/** Läuferstein, Achse X, rollt um sich selbst. */
const runner = ({ b, m }: Ren) => b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => { b.lathe(m.stone, [[0.03, -0.085], [0.27, -0.085], [0.3, -0.065], [0.3, 0.065], [0.27, 0.085], [0.03, 0.085]], b.far ? 24 : 28, (e) => shade(0xd8ccb4, Math.floor((e / TAU) * 6 + 3), 0.12)); for (const y of [-0.088, 0.088]) if (!b.far) for (let i = 0; i < 6; i++) { const e = (i / 6) * TAU; b.block(m.stone, Math.cos(e) * 0.17, y, Math.sin(e) * 0.17, 0.05, 0.008, 0.05, shade(0x9a8c74, i), 'y', 0.2); } });
const frontShaft = ({ b, m }: Ren) => b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { const z1 = M.z - CR + 0.05 - HOUSE.z1 + 0.05; b.lathe(m.wood, [[0.001, -0.1], [0.04, -0.1], [0.04, z1], [0.001, z1]], 12, () => shade(OAK, 14250)); b.within(frame(v3(0, z1 - 0.05, 0)), () => gear(b, m.wood, PR, 0.09, 8, shade(OAK_LIGHT, 14251))); if (!b.far) b.lathe(m.iron, [[0.04, 0.16], [0.052, 0.165], [0.052, 0.2], [0.04, 0.205]], 12, () => new THREE.Color(IRON_DARK)); });
/** Flügel im heißen Rauch, Achse Y. */
const fan = ({ b, m }: Ren) => { b.lathe(m.iron, [[0.001, -0.3], [0.025, -0.3], [0.025, 0.28], [0.001, 0.28]], 8, () => new THREE.Color(IRON_DARK)); b.lathe(m.iron, [[0.001, -0.06], [0.06, -0.06], [0.06, 0.06], [0.001, 0.06]], 12, () => new THREE.Color(IRON)); for (let i = 0; i < 8; i++) { const e = (i / 8) * TAU, d = v3(Math.cos(e), 0, Math.sin(e)); b.beam(m.iron, d.clone().multiplyScalar(0.05), d.clone().multiplyScalar(0.27), 0.13, 0.012, new THREE.Color(0xc98a5a), { up: v3(-Math.sin(e) * 0.7, 0.72, Math.cos(e) * 0.7), bevel: 0 }); } };
/** Drehlade: Teller mit Rand, sechs Mulden. */
const tray = ({ b, m }: Ren) => { b.lathe(m.wood, [[0.001, -0.04], [0.53, -0.04], [0.54, -0.03], [0.54, 0.03], [0.52, 0.03], [0.515, 0], [0.001, 0]], b.far ? 30 : 40, (e) => shade(OAK_LIGHT, 14260 + Math.floor((e / TAU) * 8 + 4), 0.09)); b.lathe(m.wood, [[0.001, 0], [0.07, 0], [0.06, 0.1], [0.03, 0.13], [0.05, 0.18], [0.001, 0.22]], 14, () => shade(OAK_DARK, 14262)); };

function buildYard(h: Hof, S: Ren) {
  const { b, m, r } = S;
  // Packtisch mit verschlossenen Krügen
  b.within(frame(v3(-1.75, 0, 1.62), 0.25), () => { table(S, 1.05, 0.52, 0.66, 14300); for (let k = 0; k < 7; k++) b.within(frame(v3(-0.4 + (k % 4) * 0.2 + (k > 3 ? 0.1 : 0), 0.66, k > 3 ? 0.11 : -0.1)), () => { const c = shade([0x1d1b22, 0x1d1b22, 0x9a3a2c, 0x35527c][k % 4], k, 0.06); jug(b, m.wood, c); if (!b.far) b.block(m.wood, 0, 0.09, 0.082, 0.07, 0.06, 0.004, tone(0xfff1d0), 'x', 0); }); });
  boxTree(b, r, -2.35, 0.45, 0.09, 14320); torchPost(h, v3(2.12, 0, 1.6), 14325);
  // Brennholz am Herd
  for (let k = 0; k < 9; k++) { const row = k < 4 ? 0 : k < 7 ? 1 : 2, i = row === 0 ? k : row === 1 ? k - 4 : k - 7; b.beam(m.wood, v3(2.5 + i * 0.13 + row * 0.065, 0.15 + row * 0.115, -0.55), v3(2.5 + i * 0.13 + row * 0.065, 0.15 + row * 0.115, 0.0), 0.12, 0.12, shade(k % 2 ? OAK : 0xb98a58, k + 14330), { bevel: 0.25 }); }
}

const spec = (kit: BauKit): AntikYard => {
  const S = (t: Hof['t'], a: Hof['a']) => { hofOf(kit, t, a); return renaissance(kit, a); };
  return {
    key: 'tintenkueche', distance: 50, fires: [torchFlame(v3(2.12, 0, 1.6))],
    moving: [
      { name: 'spindel', at: M, build: (t, a) => spindle(S(t, a)), move: (o, t) => { o.rotation.y = -t * SPIN; } },
      { name: 'laeufer', at: M.clone().setY(BED + 0.31), build: (t, a) => runner(S(t, a)), move: (o, t) => { const e = t * SPIN; o.rotation.set((e * RUN) / 0.3, -e, 0, 'YXZ'); o.position.set(Math.cos(e) * RUN, 0, Math.sin(e) * RUN); } },
      { name: 'welle', at: v3(M.x, SHAFT_Y, HOUSE.z1), build: (t, a) => frontShaft(S(t, a)), move: (o, t) => { o.rotation.z = t * SPIN * (17 / 8); } },
      { name: 'fluegel', at: v3(FLUE.x, FTOP + 0.36, FLUE.z), build: (t, a) => fan(S(t, a)), move: (o, t) => { o.rotation.y = -t * 2.6; } },
      { name: 'querwelle', at: v3(0.86, SHAFT_Y, FLUE.z), build: (t, a) => { const { b, m } = S(t, a); b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => { b.lathe(m.wood, [[0.001, -0.36], [0.045, -0.36], [0.045, 0.36], [0.001, 0.36]], 10, (e) => shade(e > 0 ? OAK : OAK_DARK, 14340)); }); }, move: (o, t) => { o.rotation.x = t * SPIN * (17 / 8); } },
      { name: 'drehlade', at: TRAY, build: (t, a) => tray(S(t, a)), move: (o, t) => { o.rotation.y = (turns(t) * TAU) / 6; } },
      { name: 'klappe', at: v3(SOOT.x - SOOT.w / 2 - 0.03, SOOT.y + 0.005, HOUSE.z1 + 0.09), build: (t, a) => lukeLeaf(S(t, a), 1, SOOT.w + 0.06, SOOT.h + 0.03, false, 14345), move: (o, t) => { o.rotation.y = -2.3 * flap(t); } },
    ],
    fill: (t, a) => {
      a.b.lean = true;
      const h = hofOf(kit, t, a), Q = renaissance(kit, a);
      yard(t, R, rim, () => 0.93, 0.95);
      buildHouse(Q); buildHearth(Q, a.m); buildMill(Q); buildYard(h, Q);
      chute(Q, v3(SOOT.x, SOOT.y - 0.02, HOUSE.z1 - 0.1), v3(-0.14, 0.98, -0.22), 0.26, 14350, 0.09);
      paving(a.b, a.m, HOUSE.x0 + 0.02, 2.35, HOUSE.z1 + 0.08, 2.0, 0.5, 0.09, 14360, (x, z) => !(x > HEARTH.x0 - 0.2 && z < HEARTH.z1 - 0.1)); paving(a.b, a.m, HOUSE.x1 + 0.06, HEARTH.x0 - 0.04, HEARTH.z0, HOUSE.z1 + 0.06, 0.5, 0.09, 14362); kerbs(h, HOUSE.x0 - 0.03, 2.4, HOUSE.z1 + 0.08, 2.04, 0.13, 14361, 'lrf');
      dressYard(t, R, rim, 32, 54, (x, z) => Math.hypot(x, z) < R - 0.3 && !(x > -2.95 && x < 3.1 && z < 0.1) && !(x > -2.95 && x < 2.6 && z < 2.25) && Math.abs(x + 0.4) > 0.65 && Math.abs(x - 1.35) > 0.65);
    },
  };
};

export const tintenkuecheModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const TINTENKUECHE_WORK: WorkSpot[] = [
  { at: [-0.4, 1.15], face: Math.PI, job: 'schabt die Farbe in der Reibschale zusammen', path: [[-0.4, 3.0], [-0.4, 1.15]] },
  { at: [1.5, 0.15], face: Math.PI, job: 'rührt den Firnis und schürt das Feuer', path: [[1.35, 3.0], [1.35, 1.2], [1.5, 0.15]] },
];

/** Öl, Firnis, Ruß, Farbe, Gläser. */
function work(g: THREE.Group, daylight: DaylightState, anims: Anim[]) {
  const brown = new THREE.Color(0x7e3a0e), sootBlack = new THREE.Color(0x18161c), c0 = new THREE.Color(0xe6b23c), c1 = new THREE.Color(0x7a3c12), kettle = mixMaterial(0xe6b23c, 0xc98a2a, 0x7a3c12, 0.15), oil = pool(KR - 0.035, 0, v3(0, 0, 0), kettle.mat, 0.12);
  const bed = mixMaterial(0x9a4c14, 0x18161c, 0x131218, 0.9), mass = pool(DISH - 0.03, 0, v3(0, 0, 0), bed.mat); oil.position.set(K.x, 1.2, K.z); mass.position.copy(M); g.add(oil, mass);
  const fresh = streamMaterial(anims, 0xe6b23c, 1.1, { streak: 0xffe49a, amount: 0.5 }), warm = streamMaterial(anims, 0x9a4c14, 0.9, { streak: 0xd8902e, amount: 0.5 }), ink = streamMaterial(anims, 0x15141a, 0.8, { streak: 0x5a5a6e, amount: 0.4 });
  const pf = [v3(1.99, 1.41, K.z), v3(1.9, 1.38, K.z), v3(1.85, 1.17, K.z)], pw = [VARNISH[1].clone().add(v3(0, 0.014, 0)), VARNISH[2].clone().add(v3(0, 0.014, 0)), VARNISH[2].clone().add(v3(-0.07, -0.02, 0.01)), VARNISH[2].clone().add(v3(-0.1, -0.12, 0.015))];
  const pi = [...INK.map((p) => p.clone().add(v3(0, 0.012, 0))), INK[2].clone().lerp(FRONT, 0.55).setY(0.77), v3(FRONT.x, TRAY.y + 0.02, FRONT.z)];
  g.add(stream(pf, 0.045, fresh.mat, 0.045), stream(pw, 0.07, warm.mat, 0.04), stream(pi, 0.055, ink.mat, 0.04));
  const flow = (s: typeof ink, c: number, from: number, to: number, v: number, L: number) => { if (c < from || c > to + L / v) return false; s.set((c - from) * v, (c - to) * v); return true; };
  // Blasen im Kessel
  const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), shine = new THREE.MeshStandardMaterial({ color: 0xc98a3a, vertexColors: true, roughness: 0.25 });
  const bubbles = swarm(g, 22, (b) => b.blob(shine, v3(0, 0, 0), 0.04, 0.026, 0.04, new THREE.Color(0xffffff), 1, 1, 0, 10, 6));
  const soot = swarm(g, 46, (b) => b.blob(wood, v3(0, 0, 0), 0.034, 0.022, 0.03, new THREE.Color(0x1c1a20), 3, 0.8, 0.3, 6, 4));
  const slide = [v3(SOOT.x + 0.02, SOOT.y + 0.16, HOUSE.z1 - 0.4), v3(SOOT.x, SOOT.y + 0.02, HOUSE.z1 - 0.1), v3(-0.14, 1.02, -0.22), v3(-0.2, BED + 0.03, -0.08)], len = slide.map((_, i) => wayLength(slide.slice(0, i + 1)));
  // Gläser auf der Drehlade
  const lade = new THREE.Group(); lade.position.copy(TRAY); g.add(lade);
  const glass = new THREE.MeshStandardMaterial({ color: 0x9ccab0, transparent: true, opacity: 0.34, roughness: 0.12, envMapIntensity: 0.9, side: THREE.DoubleSide, depthWrite: false }), black = new THREE.MeshStandardMaterial({ color: 0x101016, roughness: 0.22 });
  const jars = range(0, 5, 5).map((i) => {
    const e = (-i * TAU) / 6, at = v3(Math.sin(e) * TR, 0.003, Math.cos(e) * TR), o = new THREE.Group(); o.position.copy(at); lade.add(o);
    const body = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0.004], [JAR.r, 0.004], [JAR.r, JAR.h * 0.8], [JAR.r * 0.86, JAR.h * 0.9], [JAR.r * 0.94, JAR.h]].map(([x, y]) => new THREE.Vector2(x, y)), 20), glass), fill = new THREE.Mesh(new THREE.CylinderGeometry(JAR.r - 0.008, JAR.r - 0.008, 1, 18).translate(0, 0.5, 0), black);
    body.userData.live = fill.userData.live = true; body.renderOrder = 3; fill.castShadow = true; fill.position.y = 0.008; o.add(fill, body); return fill;
  });
  const step = (t: number) => {
    const c = cycle(t, T), l = level(c), mix = c < 4 ? track(c, [[0.6, 1], [3, 0]]) : track(c, [[5.4, 0], [9.6, 1]]);
    mass.position.y = BED - 0.02 + 0.075 * l; bed.set(mix, t * SPIN); bed.second.copy(brown).lerp(sootBlack, track(c, [[4.1, 0], [5.6, 1]]));
    const h = boil(c); kettle.set(h, t * 0.6); shine.color.copy(c0).lerp(c1, h * 0.8); oil.position.y = 1.2 - track(c, [[0.4, 0], [3, 0.075], [4, 0.075], [7, 0]]);
    if (!flow(fresh, c, 4, 7, 1.1, wayLength(pf))) fresh.set(-1); if (!flow(warm, c, 0.4, 3, 0.9, wayLength(pw))) warm.set(-1);
    if (!POUR.some(([a, e]) => flow(ink, c, a - 0.9, e - 1.2, 0.9, wayLength(pi)))) ink.set(-1);
    for (let i = 0; i < 22; i++) { const life = 0.7 + hash01(i) * 0.6, q = cycle(t + i * 0.37, life) / life, n = Math.floor((t + i * 0.37) / life), e = hash01(n * 3 + i * 17) * TAU, d = Math.sqrt(hash01(n * 7 + i * 5)) * (KR - 0.11); bubbles.put(i, v3(K.x + Math.cos(e) * d, oil.position.y - 0.006, K.z + Math.sin(e) * d), undefined, Math.sin(q * Math.PI) * (0.5 + 0.7 * hash01(i + 3))); } bubbles.done();
    for (let i = 0; i < 46; i++) { const d = clamp((c - 3.1 - hash01(i * 3) * 1.6) / 1.1, 0, 1); if (d <= 0 || d >= 1) { soot.hide(i); continue; } const q = d ** 1.4 * len[3], j = Math.max(1, len.findIndex((e) => e >= q - 1e-6)), p = slide[j - 1].clone().lerp(slide[j], (q - len[j - 1]) / (len[j] - len[j - 1])); p.x += (hash01(i) - 0.5) * 0.16; p.y += 0.015 * hash01(i + 5); soot.put(i, p, new THREE.Euler(d * 5 + i, i, d * 3), 0.6 + 0.8 * hash01(i + 8)); } soot.done();
    const s = turns(t), now = Math.round(s), k = ((now % 3) + 3) % 3, pour = POUR[k]; lade.rotation.y = (s * TAU) / 6;
    jars.forEach((o, i) => { const q = (((s - i) % 6) + 6) % 6, front = Math.min(q, 6 - q) < 0.5 && now % 6 === i; const f = front ? track(c, [[pour[0] - 0.05, 0], [pour[1] - 0.05, 1]]) * (Math.abs(s - now) < 1e-3 && s < now + 1e-3 ? 1 : c > pour[1] ? 1 : 0) : q < 3 ? 1 : 0; o.visible = f > 0.02; o.scale.y = Math.max(0.001, f * JAR.h * 0.76); });
  };
  step(0); anims.push(step);
  steam(g, daylight, anims, v3(K.x, 1.25, K.z), (t) => cycle(t, 3.2), { n: 14, size: 0.42, height: 1.1, during: 2.8, life: 2 });
  addSoftSmoke(g, daylight, anims, v3(FLUE.x, FTOP + 0.62, FLUE.z), { opacity: 0.32, size: 0.55, height: 2, tone: 0.72 });
}

export function buildTintenkueche(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  work(g, daylight, anims);
  kilnFire(g, kit, daylight, anims, [{ at: v3((HEARTH.x0 + HEARTH.x1) / 2, 0.1, HEARTH.z1 - 0.06), ry: 0, w: 0.2, h: 0.48, deep: 0.42, flame: 0.5 }]);
  return g;
}
