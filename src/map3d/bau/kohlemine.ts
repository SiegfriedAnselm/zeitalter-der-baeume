// Kohlemine (Epoche 6, r_coal): ein echter, ausgemauerter Schacht unter einem Förderturm aus Backstein. In der runden Halle daneben dreht der
// Göpel eine Seiltrommel: Der eine Kübel kommt voll herauf, während der andere leer hinabfährt. Oben kippt der Kübel aus, die Steinkohle
// rutscht über den Rost in den Karren. Ist er voll, öffnet sich das Tor, und er rollt ins Kohlenlager. Dahinter ein Hang mit schwarzen
// Flözen. Alles in Metern (Platz 10 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { landHole } from '../boden';
import { antikModel, buildAntikYard, paving, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { barrow, crate, tub } from './baustoff';
import { massif, onMassif, peak, terrace, type Massif } from './bergwerk';
import { luke, lukeLeaf, lukeRoom } from './druck';
import { noise3, oreHeap, spot } from './erz';
import { cord, IRON_DARK, LEATHER, piece, stretch } from './esse';
import { ladder } from './fels';
import { cycle, pour, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, treeShield, type Box } from './mittelalter';
import { bush, fir } from './natur';
import { coalHeap } from './ofen';
import { BLUE, boxTree, facade, GOLD, hipRidge, hipRoof, pantiles, renaissance, slimColumn, star, starCornice, tone, type Bay, type Ren } from './renaissance';
import { CART, CART_WHEELS, cartWheel, flatCart, hofOf, sheave } from './stahl';
import { frame, pick, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 9.9, rim = (a: number) => 9.3 + 0.2 * Math.sin(a * 3 + 0.4) + (soft(Math.cos(a) * 6 + 10, Math.sin(a) * 6 + 10, 18001) - 0.5) * 0.7;
/** Förderturm über dem Schacht: Mitte, halbe Breite, Mauerdicke, Bogen; Schacht: Halbmesser, Tiefe. */
const S = v3(0.6, 0, -1.0), HALF = 1.95, WALL = 0.45, GATE = { w: 2.45, h: 4.9 }, EAVE = 6.05, CEIL = 5.12, SR = 1.28, DEEP = 3.2;
/** Göpelhalle: Mitte, Halbmesser, Säulenhöhe; Trommel. */
const G = v3(-5.3, 0, S.z), GR = 2.75, GH = 4.15, DRUM = 0.6, ROPE_Y = [3.62, 3.24];
/** Kübel: Abstand von der Mitte, Radius, Höhe; Drehzapfen unten und oben. */
const OFF = DRUM, TUB = { r: 0.41, h: 0.8 }, LOW = -DEEP + 0.55, HIGH = 2.78, SHEAVE = { x: S.x - 0.32, y: 4.45, r: 0.32 };
/** Rutsche und Karren, Kohlenlager. */
const C0 = v3(S.x + 0.52, 2.06, S.z), C1 = v3(3.16, 1.22, S.z), CW = 2.0, CX = 3.76, BOX = { w: 1.0, L: 1.74, h: 0.5 };
const STORE: Box = { x0: CX - 1.45, x1: CX + 1.45, z0: -7.75, z1: -4.35 }, DOOR = { w: 1.72, h: 2.15 }, SE = 3.5, INSIDE = -6.0;
const PLAZA = { x0: -1.95, x1: 5.0, z0: -3.15, z1: 2.5 }, LANE = { x0: -0.25, x1: 1.45, z1: 9.1 };
const SEAM = [0x2f2c30, 0x3b383c, 0x28262a], SHALE = [0xb39b78, 0xc6ad86, 0xa58c6c, 0xd2ba94], LEAF = 0x3f6f5a;

// ── Ablauf ──────────────────────────────────────────
const T = 48, WAY = HIGH - LOW;
/** Kübel 0 (vorn) oben = 1; Kübel 1 hängt am selben Seil und läuft entgegen. */
const up = (t: number) => track(cycle(t, T), [[0, 0], [11.5, 1], [18.5, 1], [30, 0]]);
const high = (t: number, i: number) => lerp(LOW, HIGH, i ? 1 - up(t) : up(t));
const AT = [12, 30.6], tip = (t: number, i: number) => 2.1 * track(cycle(t, T, -AT[i]), [[0, 0], [1.6, 1], [3.6, 1], [5.4, 0]]);
const gone = (t: number, i: number) => cycle(t, T, -AT[i] - 1.0);
/** voll, bis er auskippt; unten wird er neu gefüllt. */
const load = (t: number, i: number) => { const a = gone(t, i); return a < 1.5 ? 1 - a / 1.5 : a < (i ? 30 : 18) ? 0 : 1; };
const cart = (t: number) => track(cycle(t, T), [[4.6, S.z], [38, S.z], [43.2, INSIDE], [47.2, INSIDE], [48, INSIDE]]);
const cartAt = (t: number) => { const c = cycle(t, T); return c < 5 ? track(c, [[0, INSIDE + 0.001], [5, S.z]]) : cart(t); };
const gate = (t: number) => { const c = cycle(t, T); return c < 9 ? track(c, [[0, 1], [5.2, 1], [7.4, 0]]) : track(c, [[35.6, 0], [38, 1], [43.2, 1], [44.8, 0], [46.0, 0], [47.6, 1]]); };
const heap = (t: number) => { const c = cycle(t, T); return c > 45.4 || c < 6 ? 0 : 0.52 * smoothstep(c, 13.2, 16) + 0.48 * smoothstep(c, 31.8, 34.6); };

const dark = () => tone(IRON_DARK), oak = (s: number) => shade(OAK, 18100 + s, 0.09);

// ── Hang mit Flözen ─────────────────────────────────
const seamAt = (p: V) => { const y = p.y - 0.14 * (p.x + 3) + 0.12 * Math.sin(p.x * 1.1), a = Math.abs(y - 0.85), c = Math.abs(y - 1.95); return Math.max(1 - smoothstep(a, 0.2, 0.26), 1 - smoothstep(c, 0.13, 0.19)); };
const HILL: Massif = {
  c: v3(-2.4, 0, -6.6), R, seed: 18020, rough: 0.34, sharp: 0.75, mesh: [120, 40],
  height: (x, z) => terrace(Math.max(peak(x, z, -5.0, -6.9, 2.8, 2.6, 2.4), peak(x, z, -1.9, -6.7, 2.9, 3.3, 2.6), peak(x, z, 0.4, -7.2, 1.9, 1.9, 2.2), 0) * smoothstep(R - 0.2 - Math.hypot(x, z), 0, 1.9), 0.95, 0.5),
  color: (p, upw, mid) => {
    const i = Math.floor((p.y + noise3(p, 0.6, 18030) * 0.8) / 0.5), c = shade(SHALE[((i % 4) + 4) % 4], Math.round(mid.x * 7) + Math.round(mid.z * 9), 0.14);
    c.lerp(tone(SEAM[Math.abs(Math.round(mid.x * 13 + mid.z * 7)) % 3]), 0.96 * seamAt(p) * (1 - smoothstep(upw, 0.72, 0.9)));
    return c.lerp(tone(noise3(p, 0.8, 18032) > 0.5 ? 0x74903f : 0x8aa04a), smoothstep(upw, 0.66, 0.86) * smoothstep(noise3(p, 0.9, 18034), 0.26, 0.42));
  },
};
function buildHill(t: UrzeitBuilder, a: Hof['a']) {
  massif(t, HILL);
  const on = (x: number, z: number, d = 0.12) => onMassif(HILL, x, z).add(v3(0, -d, 0));
  for (const [i, [x, z, h]] of ([[-4.9, -6.9, 2.8], [-2.4, -7.0, 3.4], [-1.2, -6.6, 2.4], [-3.6, -7.6, 2.0], [0.4, -7.3, 2.0]] as const).entries()) fir(t, on(x, z), h, h * 0.34, 18040 + i * 9);
  for (const [i, [x, z]] of ([[-5.8, -6.6], [-1.9, -5.9], [-0.4, -7.0]] as const).entries()) bush(t, on(x, z), 0.5, 0.65, 18060 + i * 7);
  if (t.hi) for (let i = 0; i < 90; i++) { const x = -8 + hash01(i * 3 + 18070) * 10, z = -9.6 + hash01(i * 3 + 18071) * 5, p = onMassif(HILL, x, z), q = onMassif(HILL, x + 0.3, z); if (p.y < 0.6 || Math.abs(p.y - q.y) > 0.25 || Math.hypot(p.x, p.z) > R - 0.4) continue; a.b.within(frame(v3(0, p.y - 0.04, 0)), () => tuft(t.b, t.m.parts, p.x, p.z, 0.2 + hash01(i) * 0.14, i * 7, i % 8 === 0 ? 0xf2c33e : undefined)); }
}

// ── Förderturm und Schacht ──────────────────────────
function buildTower(P: Ren, h: Hof) {
  const { b, m } = P, q: Box = { x0: S.x - HALF, x1: S.x + HALF, z0: S.z - HALF, z1: S.z + HALF }, base = 0.42, open = (T0: number): Bay => ({ x: 0, y: 0, w: GATE.w, h: GATE.h, kind: 'open', T: T0 });
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, 0, (w) => {
    facade(P, w, EAVE, [open(WALL)], 1810 + w);
    for (const s of [-1, 1]) b.slab(m.stone, s > 0 ? GATE.w / 2 + 0.3 : -w / 2 - 0.05, s > 0 ? w / 2 + 0.05 : -GATE.w / 2 - 0.3, 0, base, -0.02, 0.07, tone(0xe2caa0), { bev: b.far ? 0 : 0.02 });
    starCornice(P, w, EAVE - 0.68, 18110, { corner: f === 'left' || f === 'right' ? 0.296 : 0.3, stars: 0.56 });
    if (f === 'front') b.within(frame(v3(0, EAVE - 0.66, 0.34), 0, 0.08), () => treeShield(h.M, 0.62, 0xb23a2c, 18112));
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(P, S.x + sx * HALF, S.z + sz * HALF, sx, sz, base + 0.02, EAVE - 0.7, 18114 + sx * 3 + sz, 0.6);
  hipRoof(P, q, EAVE + 0.06, 1.55, 18120, 0.34);
  // Innenseite, Balkendecke mit den Lagern der Seilscheiben
  const e = HALF - WALL;
  for (let k = 0; k < 4; k++) b.within(frame(S, (k * Math.PI) / 2), () => b.within(frame(v3(0, 0, -e)), () => { if (!b.far) facade(P, e * 2, CEIL, [open(0.01)], 1814 + k); }));
  b.quad(m.wood, v3(S.x - e, CEIL, S.z - e), v3(S.x + e, CEIL, S.z - e), v3(S.x + e, CEIL, S.z + e), v3(S.x - e, CEIL, S.z + e), shade(OAK, 18122), 0.9, [0, 0], [0.6, 0.6]);
  for (const s of [-1, 1]) {
    b.block(m.wood, S.x, CEIL - 0.11, S.z + s * OFF, e * 2, 0.2, 0.34, shade(OAK_DARK, 18124 + s), 'x', 0.08);
    for (const d of [-1, 1]) b.block(m.iron, SHEAVE.x, (CEIL - 0.2 + SHEAVE.y - 0.07) / 2, S.z + s * OFF + d * 0.12, 0.09, CEIL - 0.13 - SHEAVE.y, 0.035, dark(), 'y', 0);
    b.block(m.iron, SHEAVE.x, SHEAVE.y, S.z + s * OFF, 0.05, 0.05, 0.3, dark(), 'z', 0);
  }
  // Schacht: Brunnenkranz, ausgemauerte Wand, Zimmerung, unten Kohle im Lampenlicht
  b.within(frame(S), () => {
    const seg = b.far ? 16 : 40, st = (k0: number) => (a: number) => pick(QUOIN, k0 + Math.floor(((a % TAU) / TAU) * 14));
    b.lathe(m.stone, [[SR + 0.62, 0.0], [SR + 0.6, 0.13], [SR + 0.33, 0.14]], seg, st(18130)); b.lathe(m.stone, [[SR + 0.33, 0.1], [SR + 0.33, 0.62]], seg, st(18135)); b.lathe(m.stone, [[SR + 0.33, 0.62], [SR + 0.4, 0.64], [SR + 0.4, 0.78], [SR - 0.03, 0.78], [SR - 0.03, 0.66], [SR, 0.64]], seg, st(18140));
    const rows = b.far ? 2 : 11; b.grid(m.rubble, range(0, TAU, seg), range(0.64, -DEEP, rows), (a, y) => ({ p: pol(a, SR, y), uv: [(a * SR) / 2.7, y / 2.7], c: tone(0xfff0d8).lerp(tone(0x5a4c44), 0.75 * smoothstep(-y, DEEP - 1.4, DEEP - 0.5)), s: 0.92 - 0.34 * smoothstep(-y, -0.6, 1.4) + 0.2 * smoothstep(-y, 1.4, DEEP) }), { closed: true });
    b.lathe(m.stone, [[SR, -DEEP + 0.02], [SR * 0.5, -DEEP + 0.1], [0.001, -DEEP + 0.16]], b.far ? 10 : 24, (a, k) => shade(0x3c383c, 18145 + k + Math.floor(a * 4), 0.2));
    if (b.far) return;
    for (const y of [-0.55, -1.5, -2.45]) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, r = SR - 0.04; b.beam(m.wood, pol(a, r, y), pol(a + TAU / 8, r, y), 0.1, 0.15, shade(OAK, 18150 + i + y * 3, 0.1), { up: v3(0, 1, 0), bevel: 0.1 }); if (i % 2 === 0 && y > -2.4) b.beam(m.wood, pol(a, r, y - 0.08), pol(a, r, y - 0.87), 0.1, 0.1, shade(OAK_DARK, 18160 + i), { bevel: 0.1 }); }
    ladder(h.t, h.x, v3(-SR + 0.22, -DEEP + 0.1, 0), v3(-SR + 0.13, 0.95, 0), v3(0, 0, 1), 18165);
    for (let i = 0; i < 46; i++) { const p = pol(hash01(i + 18170) * TAU, Math.sqrt(hash01(i + 18200)) * (SR - 0.12), -DEEP + 0.13); b.blob(m.stone, p, 0.11, 0.08, 0.1, shade(SEAM[i % 3], i, 0.2), i, 0.6, 0.15, 6, 4); }
    // Grubenlampen an der Wand
    for (const [a, y] of [[2.4, -1.95], [-0.75, -2.1], [0.9, -0.95]]) { b.within(frame(pol(a, SR - 0.12, y), a), () => { b.block(m.iron, 0, 0.13, 0.05, 0.03, 0.03, 0.18, dark(), 'z', 0); b.blob(m.glow, v3(0, 0, -0.02), 0.055, 0.085, 0.055, tone(0xffffff), 1, 1, 0, 9, 6); b.block(m.iron, 0, 0.095, -0.02, 0.1, 0.03, 0.1, dark(), 'y', 0.2); b.block(m.iron, 0, -0.09, -0.02, 0.1, 0.025, 0.1, dark(), 'y', 0.2); }); }
  });
}
/** Breite Rutsche mit Rost, darunter Böcke; Kipphaken über den Kübeln. */
function buildChute(h: Hof) {
  const { b, m } = h.M, d = C1.clone().sub(C0).normalize(), nrm = v3(-d.y, d.x, 0), n = b.far ? 3 : 9, w = CW / 2;
  for (let i = 0; i < n; i++) { const z = S.z + lerp(-w, w, (i + 0.5) / n); b.beam(m.wood, C0.clone().setZ(z), C1.clone().setZ(z), (CW / n) - 0.014, 0.05, shade(OAK, 18210 + i, 0.09), { up: nrm, bevel: 0 }); }
  if (!b.far) for (let i = 0; i <= 14; i++) { const z = S.z + lerp(-w + 0.05, w - 0.05, i / 14); b.beam(m.iron, C0.clone().setZ(z).addScaledVector(nrm, 0.05), C1.clone().setZ(z).addScaledVector(nrm, 0.05), 0.03, 0.04, dark(), { up: nrm, bevel: 0 }); }
  for (const s of [-1, 1]) {
    b.beam(m.wood, C0.clone().setZ(S.z + s * w).addScaledVector(nrm, 0.13), C1.clone().setZ(S.z + s * w * 0.86).addScaledVector(nrm, 0.13), 0.06, 0.36, shade(OAK_LIGHT, 18220 + s), { up: nrm, bevel: 0.05 });
    for (const k of [0.1, 0.86]) { const p = C0.clone().lerp(C1, k); b.block(m.wood, p.x, (p.y - 0.06) / 2, S.z + s * (w - 0.08), 0.14, p.y - 0.06, 0.14, shade(OAK_DARK, 18224 + s + k), 'y', 0.12); b.block(m.stone, p.x, 0.12, S.z + s * (w - 0.08), 0.3, 0.16, 0.3, pick(QUOIN, 18228 + s), 'y', 0.1); }
  }
  for (const k of [0.1, 0.86]) { const p = C0.clone().lerp(C1, k).addScaledVector(nrm, -0.09); b.block(m.wood, p.x, p.y, S.z, 0.14, 0.12, CW, shade(OAK_DARK, 18232 + k * 5), 'z', 0.1); }
  // Kipphaken: eiserne Bügel, an denen der Kübelrand hängen bleibt
  for (const s of [-1, 1]) for (const e of [-1, 1]) b.tube(m.iron, [v3(S.x + HALF - 0.4, 3.5, S.z + s * OFF + e * 0.3), v3(S.x + 0.72, 3.36, S.z + s * OFF + e * 0.3), v3(S.x + 0.54, 3.2, S.z + s * OFF + e * 0.3)], [0.026], dark(), 6);
  b.block(m.wood, S.x + HALF - 0.42, 3.5, S.z, 0.16, 0.18, GATE.w, oak(8), 'z', 0.1);
}

// ── Göpelhalle ──────────────────────────────────────
function buildWhim(P: Ren, h: Hof) {
  const { b, m, r } = P, n = 10, seg = b.far ? 20 : 60;
  b.within(frame(G), () => {
    // Stufe, Umgang aus Sand, Mitte gepflastert
    b.lathe(m.stone, [[GR + 0.42, 0], [GR + 0.42, 0.15], [GR - 0.2, 0.16], [GR - 0.2, 0.1]], seg, (a) => pick(QUOIN, 18300 + Math.floor((a / TAU) * 22)));
    b.lathe(m.stone, [[GR - 0.2, 0.105], [GR * 0.5, 0.115], [0.95, 0.105]], seg, (a, k) => shade(0xcaa870, 18310 + k * 5 + Math.floor(a * 3), 0.06));
    b.lathe(m.stone, [[0.96, 0.1], [0.96, 0.22], [0.5, 0.24], [0.001, 0.25]], b.far ? 14 : 28, (a) => pick(QUOIN, 18320 + Math.floor((a / TAU) * 9)));
    for (let i = 0; i < n; i++) slimColumn(P, pol(((i + 0.5) / n) * TAU + Math.PI / 2, GR, 0.16), GH - 0.16, 0.15, 18330 + i);
    // Gebälk mit blauem Sternenfries
    const ring = (mat: THREE.Material, prof: Array<[number, number]>, c: () => THREE.Color) => b.lathe(mat, prof, seg, c);
    ring(m.stone, [[GR - 0.2, GH + 0.7], [GR - 0.2, GH], [GR + 0.18, GH], [GR + 0.18, GH + 0.15], [GR + 0.13, GH + 0.15]], () => tone(0xfaeac8)); ring(m.stone, [[GR + 0.13, GH + 0.14], [GR + 0.13, GH + 0.5]], () => tone(BLUE)); ring(m.stone, [[GR + 0.13, GH + 0.48], [GR + 0.38, GH + 0.52], [GR + 0.38, GH + 0.7], [GR + 0.2, GH + 0.72]], () => tone(0xfaeac8));
    if (!b.far) for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; b.within(frame(pol(a, GR + 0.135, GH + 0.32), a), () => star(b, r.brass, i % 3 ? 0.075 : 0.12, i % 3 ? 5 : 8, tone(GOLD), 0.42, 0.2)); }
    b.lathe(m.wood, [[0.001, GH + 0.62], [GR - 0.1, GH + 0.62]], b.far ? 12 : 30, (a) => shade(OAK, 18340 + Math.floor(a * 3), 0.1));
    if (!b.far) for (let i = 0; i < 4; i++) b.within(frame(v3(0, GH + 0.52, 0), (i / 4) * Math.PI), () => b.block(m.wood, 0, 0, 0, GR * 2 - 0.3, 0.18 - i * 0.004, 0.17, shade(OAK_DARK, 18345 + i), 'x', 0.06));
    // Zehneckiges Zeltdach aus Pfannen
    const D = (GR + 0.56) * Math.cos(Math.PI / n), W = D * Math.tan(Math.PI / n), rise = 1.95, run = Math.hypot(rise, D), y = GH + 0.74;
    for (let k = 0; k < n; k++) b.within(frame(v3(0, y, 0), (k / n) * TAU), () => {
      b.within(frame(v3(0, 0, D), 0, Math.atan2(rise, D) - Math.PI / 2), () => pantiles(P, W * 2, run, 18350 + k * 90, (e) => { const s = (1 - e / run) * W; return [-s, s]; }));
      b.beam(m.stone, v3(-W, -0.03, D - 0.03), v3(W, -0.03, D - 0.03), 0.1, 0.1, tone(0xfaeac8), { bevel: 0 }); hipRidge(P, v3(W, 0.05, D), v3(0, rise + 0.06, 0), 18355 + k * 7);
    });
    b.lathe(m.wood, [[GR + 0.3, y - 0.03], [GR + 0.54, y - 0.05]], seg, () => shade(OAK, 18358)); b.blob(r.brass, v3(0, GH + 2.98, 0), 0.16, 0.16, 0.16, tone(GOLD), 1, 1, 0, 12, 7);
    b.block(r.brass, 0, GH + 2.75, 0, 0.06, 0.2, 0.06, tone(GOLD), 'y', 0);
    void h;
  });
}
/** Drehender Göpel: Welle, Seiltrommel, vier Zugbäume mit Geschirr. */
const whim = (h: Hof) => {
  const { b, m } = h.M, st = (s: number) => (a: number) => shade(OAK, 18360 + s + Math.floor((a / TAU) * 14 + 0.01), 0.11), n = b.far ? 12 : 28;
  b.lathe(m.wood, [[0.001, 0.2], [0.17, 0.2], [0.17, GH + 0.44], [0.001, GH + 0.44]], b.far ? 8 : 14, (a) => shade(OAK_DARK, 18362 + Math.floor(a * 2), 0.07));
  const y0 = 3.05, y1 = 3.43, y2 = 3.82; for (const y of [y0, y1, y2]) b.lathe(m.wood, [[0.001, y - 0.04], [DRUM + 0.13, y - 0.04], [DRUM + 0.13, y + 0.04], [0.001, y + 0.04]], n, st(y * 3)); b.lathe(m.wood, [[DRUM - 0.03, y0], [DRUM - 0.03, y2]], n, st(4));
  if (!b.far) for (const [i, y] of [y1 + 0.075, y0 + 0.075].entries()) for (let k = 0; k < 6; k++) b.lathe(m.wood, [[DRUM - 0.03, y + k * 0.05 - 0.024], [DRUM + 0.01, y + k * 0.05], [DRUM - 0.03, y + k * 0.05 + 0.024]], 24, () => shade(0xe0c08a, i + k, 0.05));
  for (let i = 0; i < 4; i++) b.within(frame(v3(0, 0, 0), (i / 4) * TAU), () => {
    b.beam(m.wood, v3(0.1, 1.55, 0), v3(2.15, 1.3, 0), 0.13, 0.15, shade(OAK_LIGHT, 18370 + i), { bevel: 0.12 }); b.beam(m.wood, v3(0.12, 2.75, 0), v3(1.5, 1.42, 0), 0.08, 0.1, shade(OAK, 18374 + i), { bevel: 0.1 });
    if (i % 2) return;
    // Ortscheit mit Lederzeug für das Zugpferd
    b.block(m.iron, 2.05, 1.16, 0, 0.04, 0.22, 0.04, dark(), 'y', 0); b.block(m.wood, 2.05, 1.02, 0, 0.72, 0.07, 0.07, shade(OAK_LIGHT, 18378 + i), 'x', 0.2); if (!b.far) for (const s of [-1, 1]) b.tube(m.wood, [v3(2.05 + s * 0.32, 1.0, 0), v3(2.05 + s * 0.3, 0.72, 0.03), v3(2.05 + s * 0.2, 0.6, 0.02), v3(2.05 + s * 0.12, 0.72, -0.02), v3(2.05 + s * 0.24, 0.98, 0)], [0.018], tone(LEATHER), 6);
  });
};

// ── Kübel und Karren ────────────────────────────────
const bucket = (h: Hof, i: number) => { const { b, m } = h.M; b.within(frame(v3(0, -TUB.h / 2, 0)), () => tub(h.M, TUB.r, TUB.h, 18400 + i, 0.05)); for (const s of [-1, 1]) b.block(m.iron, 0, 0, s * (TUB.r + 0.02), 0.13, 0.13, 0.09, dark(), 'z', 0.2); };
const bail = (h: Hof) => { const { b, m } = h.M, z = TUB.r + 0.075; for (const s of [-1, 1]) b.beam(m.iron, v3(0, -0.05, s * z), v3(0, 0.72, s * z * 0.94), 0.05, 0.03, dark(), { bevel: 0 }); b.block(m.iron, 0, 0.72, 0, 0.055, 0.05, z * 1.93, dark(), 'z', 0.1); if (!b.far) b.tube(m.iron, range(0, TAU, 10).map((a) => v3(0, 0.82 + Math.sin(a) * 0.075, Math.cos(a) * 0.055)), [0.016], dark(), 6); };

function buildStore(P: Ren, h: Hof) {
  const { b, m } = P, base = 0.4, gateBay = luke(0, 0, DOOR.w, DOOR.h, 0.3), pane = (x: number, w = 0.72): Bay => ({ x, y: 1.05, w, h: 1.0, kind: 'cross', top: 'flat' });
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, STORE, f, 0, (w) => {
    facade(P, w, SE, f === 'front' ? [gateBay] : f === 'back' ? [pane(-0.7), pane(0.7)] : [pane(-0.95), pane(0.95)], 1840 + w);
    for (const [x0, x1] of f === 'front' ? [[-w / 2 - 0.05, -DOOR.w / 2 - 0.3], [DOOR.w / 2 + 0.3, w / 2 + 0.05]] : [[-w / 2 - 0.05, w / 2 + 0.05]]) b.slab(m.stone, x0, x1, 0, base, -0.02, 0.07, tone(0xe2caa0), { bev: b.far ? 0 : 0.02 });
    starCornice(P, w, SE - 0.68, 18410, { corner: f === 'left' || f === 'right' ? 0.296 : 0.3, stars: 0.56 });
    if (f === 'front') lukeRoom(P, gateBay, 3.0, 18412, () => { coalHeap(h.t, v3(0, 0, -2.15), 0.86, 1.3, 0.17, 18414); for (const s of [-1, 1]) coalHeap(h.t, v3(s * 0.95, 0, -1.7), 0.4, 0.7, 0.14, 18416 + s); }, { side: 0.4, up: 0.22, tint: 0xe8c890 });
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(P, sx < 0 ? STORE.x0 : STORE.x1, sz < 0 ? STORE.z0 : STORE.z1, sx, sz, base + 0.02, SE - 0.7, 18420 + sx * 3 + sz, 0.55);
  hipRoof(P, STORE, SE + 0.06, 1.35, 18425, 0.34);
}

const spec = (kit: BauKit): AntikYard => {
  const P = (t: Hof['t'], a: Hof['a']) => { hofOf(kit, t, a); return renaissance(kit, a); }, hof = (t: Hof['t'], a: Hof['a']) => hofOf(kit, t, a), Z0 = cartAt(0), H0 = [0, 1].map((i) => high(0, i));
  return {
    key: 'kohlemine', distance: 74,
    fires: [torchFlame(v3(-0.75, 0, 3.4)), torchFlame(v3(5.6, 0, 1.6)), torchFlame(v3(1.75, 0, -4.0))],
    moving: [
      { name: 'goepel', at: G, build: (t, a) => whim(hof(t, a)), move: (o, t) => { o.rotation.y = (-up(t) * WAY) / DRUM; } },
      ...[0, 1].flatMap((i) => { const z = S.z + (i ? -OFF : OFF), at = v3(S.x, H0[i], z); return [
        { name: `kuebel${i}`, at, build: (t: Hof['t'], a: Hof['a']) => bucket(hof(t, a), i), move: (o: THREE.Object3D, t: number) => { o.position.y = high(t, i) - H0[i]; o.rotation.z = -tip(t, i); } },
        { name: `buegel${i}`, at, build: (t: Hof['t'], a: Hof['a']) => bail(hof(t, a)), move: (o: THREE.Object3D, t: number) => { o.position.y = high(t, i) - H0[i]; } },
        { name: `seilscheibe${i}`, at: v3(SHEAVE.x, SHEAVE.y, z), ry: Math.PI / 2, build: (t: Hof['t'], a: Hof['a']) => sheave(hof(t, a).M, SHEAVE.r, 0.11, 18430 + i), move: (o: THREE.Object3D, t: number) => { o.rotation.x = -(high(t, i) - LOW) / SHEAVE.r; } },
      ]; }),
      { name: 'karren', at: v3(CX, 0, Z0), build: (t, a) => { const M = hof(t, a).M; flatCart(M, 18440); crate(M, BOX.w, BOX.L, CART.bed, BOX.h, 18445); }, move: (o, t) => { o.position.z = cartAt(t) - Z0; } },
      ...CART_WHEELS.map((w, i) => ({ name: `rad${i}`, at: w.clone().add(v3(CX, 0, Z0)), build: (t: Hof['t'], a: Hof['a']) => cartWheel(hof(t, a).M, i), move: (o: THREE.Object3D, t: number) => { o.position.z = cartAt(t) - Z0; o.rotation.x = (cartAt(t) - Z0) / CART.r; } })),
      ...([-1, 1] as const).map((s) => ({ name: `tor${s}`, at: v3(CX + s * (DOOR.w / 2 + 0.01), 0.03, STORE.z1 + 0.1), build: (t: Hof['t'], a: Hof['a']) => lukeLeaf(P(t, a), -s as 1 | -1, DOOR.w / 2, DOOR.h - 0.03, true, 18450 + s, LEAF), move: (o: THREE.Object3D, t: number) => { o.rotation.y = s * 2.2 * gate(t); } })),
    ],
    fill: (t, a) => {
      a.b.lean = true;
      const h = hof(t, a), p = renaissance(kit, a), q = PLAZA, far = a.b.far;
      yard(t, R, rim, (x, z, c) => { c.lerp(tone(0x5e5048), 0.55 * Math.max(spot(x, z, 7.0, 2.6, 2.8), spot(x, z, 7.4, -2.6, 2.2), spot(x, z, CX, -1, 1.8), spot(x, z, -2.4, -4.8, 2.2))); return 0.93; }, 0.8, (x, z) => smoothstep(Math.hypot(x - S.x, z - S.z), SR + 0.12, SR + 0.5));
      buildHill(t, a); buildTower(p, h); buildChute(h); buildWhim(p, h); buildStore(p, h);
      const clear = (x: number, z: number) => Math.hypot(x - S.x, z - S.z) > SR + 0.5;
      paving(a.b, a.m, q.x0, q.x1, q.z0, q.z1, 0.66, 0.09, 18460, clear); paving(a.b, a.m, STORE.x0 + 0.05, STORE.x1 - 0.05, STORE.z1 + 0.08, q.z0, 0.6, 0.09, 18470); paving(a.b, a.m, LANE.x0, LANE.x1, q.z1, LANE.z1, 0.6, 0.09, 18480);
      kerbs(h, q.x0 - 0.05, q.x1 + 0.05, q.z0, q.z1 + 0.04, 0.13, 18490, 'r'); kerbs(h, q.x0 - 0.05, STORE.x0, q.z0 - 0.05, q.z1, 0.13, 18491, 'b'); kerbs(h, q.x0 - 0.05, LANE.x0 - 0.1, q.z0, q.z1 + 0.05, 0.13, 18492, 'f'); kerbs(h, LANE.x1 + 0.1, q.x1 + 0.05, q.z0, q.z1 + 0.05, 0.13, 18493, 'f'); kerbs(h, LANE.x0 - 0.05, LANE.x1 + 0.05, q.z1 + 0.1, LANE.z1 + 0.04, 0.13, 18494, 'lrf');
      // Halden: Steinkohle und taubes Gestein
      coalHeap(t, v3(7.05, 0, 2.7), 1.95, 1.45, 0.2, 18500); oreHeap(t, a.bronze, v3(7.35, 0, -2.7), 1.7, 1.15, far ? 30 : 230, 18505, SHALE);
      // Grubenholz, Schubkarren, Lampentisch
      a.b.within(frame(v3(-4.6, 0, 4.3), 0.12), () => { for (const z of [-0.7, 0.7]) h.M.b.block(h.M.m.wood, 0, 0.06, z, 1.7, 0.12, 0.14, oak(z), 'x', 0.1); for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) a.b.within(frame(v3((i - (5 - j) / 2) * 0.25, 0.24 + j * 0.215, 0), 0, Math.PI / 2), () => h.M.b.lathe(h.M.m.wood, [[0.001, -1.1], [0.118, -1.1], [0.125, 0], [0.118, 1.1], [0.001, 1.1]], far ? 6 : 12, (_e, k) => (k === 0 || k === 3 ? shade(0xd8ae78, i + j * 7, 0.08) : shade(OAK, 18510 + i + j * 7, 0.12)))); });
      barrow(h.M, frame(v3(5.0, 0, 3.6), -1.1), 18520); if (!far) a.b.within(frame(v3(5.0, 0, 3.6), -1.1), () => { for (let i = 0; i < 30; i++) h.M.b.blob(h.M.m.stone, v3((hash01(i) - 0.5) * 0.4, 0.55 + hash01(i + 9) * 0.1, (hash01(i + 40) - 0.5) * 0.55), 0.09, 0.07, 0.08, shade(SEAM[i % 3], i, 0.2), i, 0.6, 0.15, 6, 4); });
      for (const [i, v] of [v3(-0.75, 0, 3.4), v3(5.6, 0, 1.6), v3(1.75, 0, -4.0)].entries()) torchPost(h, v, 18530 + i);
      for (const [i, [x, z]] of ([[-0.75, 8.2], [1.95, 8.2], [-2.3, 1.7]] as const).entries()) boxTree(a.b, p.r, x, z, i === 2 ? 0 : 0, 18540 + i);
      for (const [i, [x, z]] of ([[8.6, 0.2], [-7.6, 3.6], [-8.7, 1.6], [6.4, -5.6]] as const).entries()) bush(t, v3(x, 0, z), 0.55, 0.75, 18550 + i * 7);
      dressYard(t, R, rim, 90, 170, (x, z) => Math.hypot(x, z) < R - 0.4 && !(x > q.x0 - 0.3 && x < q.x1 + 0.3 && z > q.z0 - 0.3 && z < q.z1 + 0.35) && !(x > LANE.x0 - 0.35 && x < LANE.x1 + 0.35 && z > 0) && Math.hypot(x - G.x, z - G.z) > GR + 0.6 && !(x > STORE.x0 - 0.3 && x < STORE.x1 + 0.3 && z < 0) && HILL.height(x, z) < 0.02 && Math.hypot(x - 7.05, z - 2.7) > 2.1 && Math.hypot(x - 7.35, z + 2.7) > 1.9 && Math.hypot(x + 4.6, z - 4.3) > 1.5 && Math.hypot(x - CX, z - 5) > 1.4 && Math.abs(x + 5.3) > 0.5);
    },
  };
};
export const kohlemineModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const KOHLEMINE_WORK: WorkSpot[] = [
  { at: [S.x, 1.75], face: Math.PI, job: 'lenkt die Kübel und kippt sie auf die Rutsche', path: [[S.x, 9.2], [S.x, 1.75]] },
  { at: [G.x, 2.55], face: Math.PI, job: 'führt das Pferd am Göpel', path: [[-3.0, 8.6], [-3.0, 3.0], [G.x, 2.55]] },
  { at: [CX, 1.0], face: Math.PI, job: 'schiebt den Kohlenkarren ins Lager', path: [[3.2, 8.8], [3.5, 3.0], [CX, 1.0]] },
];

/** Seile, Kohle in Kübeln und Karren, Schüttung. */
function work(g: THREE.Group, anims: Anim[]) {
  const hemp = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), coal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.1 });
  const lumps = (o: THREE.Object3D, n: number, size: number, at: (i: number) => V, under: (b: Parameters<Parameters<typeof piece>[1]>[0]) => void) => piece(o, (b) => { under(b); for (let i = 0; i < n; i++) b.blob(coal, at(i), size, size * 0.72, size * 0.88, shade(SEAM[i % 3], i, 0.28), i, 0.55, 0.16, 6, 4); });
  [0, 1].forEach((i) => {
    const z = S.z + (i ? -OFF : OFF), a = cord(g, hemp, 0.024), b = cord(g, hemp, 0.024);
    stretch(a, v3(G.x, ROPE_Y[i], z), v3(SHEAVE.x - 0.05, SHEAVE.y + SHEAVE.r * 0.9, z));
    const o = new THREE.Group(); o.position.set(S.x, 0, z); g.add(o);
    const fill = lumps(o, 34, 0.085, (k) => { const p = pol(k * 2.4, Math.sqrt(k / 34) * (TUB.r - 0.1), TUB.h / 2 - 0.02); return p.setY(p.y + 0.12 * (1 - k / 34)); }, (q) => q.lathe(coal, [[TUB.r - 0.06, TUB.h / 2 - 0.05], [0.001, TUB.h / 2 + 0.02]], 16, () => tone(0x2a282b)));
    const step = (t: number) => { const y = high(t, i); stretch(b, v3(S.x, y + 0.86, z), v3(S.x, SHEAVE.y, z)); o.position.y = y; o.rotation.z = -tip(t, i); const k = load(t, i); fill.visible = k > 0.03; fill.position.y = -0.62 * (1 - k); };
    step(0); anims.push(step);
    pour(g, anims, [v3(S.x + 0.4, HIGH - 0.1, z), v3(S.x + 0.8, C0.y + 0.03, z), v3(C1.x, C1.y + 0.1, lerp(z, S.z, 0.25)), v3(CX - 0.1, 0.82, lerp(z, S.z, 0.35))], { n: 95, size: 0.075, tones: SEAM, time: 1.5, during: 1.9, width: 0.72, seed: 18600 + i * 300, age: (t) => { const c = gone(t, i); return c > 20 ? -1 : c; } });
  });
  const w = BOX.w / 2 - 0.05, l = BOX.L / 2 - 0.05, bed = lumps(g, 90, 0.1, (i) => { const x = (hash01(i * 3) - 0.5) * 2 * (w - 0.05), z = (hash01(i * 3 + 1) - 0.5) * 2 * (l - 0.05); return v3(x, 0.36 + 0.14 * (1 - Math.pow(x / w, 2)) * (1 - Math.pow(z / l, 2)), z); }, (q) => q.slab(coal, -w, w, 0, 0.36, -l, l, tone(0x29272a), { bev: 0 }));
  const step = (t: number) => { const k = heap(t); bed.visible = k > 0.02; bed.scale.y = Math.max(0.05, k * 1.05); bed.position.set(CX, CART.bed + 0.04, cartAt(t)); };
  step(0); anims.push(step);
}

/** Kohlemine fürs Spiel. */
export function buildKohlemine(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit)), hole = landHole(S, SR + 0.2);
  live(hole); g.add(hole);
  work(g, anims);
  return g;
}
