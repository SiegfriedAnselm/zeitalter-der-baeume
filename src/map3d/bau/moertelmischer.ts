// Mörtelmischer (Epoche 5, s_mortar): rundes, gemauertes Mischbecken mit drehendem Rührbalken, wie man sie von frühmittelalterlichen
// Kirchenbaustellen kennt. Ein Tretrad treibt über Stockgetriebe und Kammrad die Welle. Sand, Kalkbrei und Wasser laufen ins Becken, die
// Schaufeln rühren, bis aus den Schlieren ein gleichmäßiger Mörtel wird; dann öffnet der Schieber, der Mörtel fließt in den Bottich und
// der Karren bringt ihn ins Haus. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, pool, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { cartHut, chute, crate, MORTEL, plankway, SAND, SAND_GRAINS, sandHeap, sandStream, shelter, shovel, treadWheel, trestle, truck, TRUCK, truckWheel, truckWheels, tub } from './baustoff';
import { spot } from './erz';
import { IRON_DARK, piece } from './esse';
import { cycle, mixMaterial, pour, ribbon, streamMaterial, track, wayLength } from './fliessen';
import type { BauKit } from './kit';
import { arcStones, gear } from './kultur';
import { climber, torchFlame, torchPost, type Hof } from './landgut';
import { OAK, OAK_DARK, OAK_LIGHT, QUOIN, ROOF, treeShield } from './mittelalter';
import { hofOf } from './stahl';
import { barrel, frame, pick, pol, range, sack, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard } from './urzeit';

// ── Maße ────────────────────────────────────────────
const R = 3.9, rim = (a: number) => 3.7 + 0.1 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 9901) - 0.5) * 0.3;
/** Becken: Mitte, innen, außen, Boden, Rand. */
const B = v3(0.05, 0, 0.62), RI = 1.34, RO = 1.62, FLOOR = 0.56, TOP = 1.02;
/** Getriebe: Kammrad auf der Welle, Stockrad auf der Antriebswelle. */
const CROWN = { y: 2.34, r: 0.62, n: 24 }, PIN = { r: 0.21, n: 8, y: 1.92 }, WHEEL = v3(B.x, PIN.y, -2.62), WR = 1.55, BEAM_Y = 3.02;
/** Auslauf vorn links, Karren, Haus. */
const GA = -1.12, OUT = pol(GA, 1, 0), at = (r: number, y: number, s = 0) => B.clone().addScaledVector(OUT, r).add(v3(OUT.z * s, y, -OUT.x * s));
const CX = -2.52, FILL = at(2.72, 0).z, INSIDE = -1.3, DOOR = -0.5, TUBR = 0.36, TUBH = 0.36;
/** Sandkasten, Kalkbottich, Wasserfass. */
const SANDBOX = v3(2.72, 0, -0.42), VAT = v3(2.72, 1.16, 0.95), CASK = v3(1.72, 0, 2.75);

// ── Ablauf ──────────────────────────────────────────
const T = 48, TURN = 0.42;
const turn = (t: number) => (t * TURN) % (TAU * 48);
const level = (t: number) => track(cycle(t, T), [[1.5, 0], [13.5, 1], [32, 1], [41, 0]]);
const mixed = (t: number) => track(cycle(t, T), [[9, 0], [30, 1]]);
const gate = (t: number) => track(cycle(t, T), [[31, 0], [31.8, 1], [41.5, 1], [42.4, 0]]);
/** Karren: steht ab Sekunde 30 bereit, fährt voll ins Haus und kommt leer zurück. */
const cart = (t: number) => track(cycle(t, T, 10), [[3.5, FILL], [8, INSIDE], [12, INSIDE], [16.5, FILL]]);
const inTub = (t: number) => { const c = cycle(t, T, 10); return c < 10 ? 1 : track(c, [[42.4, 0], [47.6, 0.96], [48, 1]]); };

// ── Becken und Rührwerk ─────────────────────────────
function buildBasin(h: Hof) {
  const { M } = h, { b, m } = M, half = 0.17 / RO, open = (a: number) => Math.abs(Math.atan2(Math.sin(a - GA), Math.cos(a - GA))) < half + 0.02;
  b.within(frame(v3(B.x, 0, B.z)), () => {
    const from = GA + half, to = GA + TAU - half, n = b.far ? 14 : 48;
    b.grid(m.rubble, range(from, to, n), b.far ? [0, TOP - 0.1] : [0, 0.45, TOP - 0.1], (a, y) => ({ p: pol(a, RO, y), uv: [((a + Math.PI) * RO) / 2.55, y / 2.7], c: new THREE.Color(0xf6ead2), s: 0.88 + 0.2 * y }));
    arcStones(b, m.stone, { r0: RI, r1: RO + 0.07, y0: TOP - 0.13, y1: TOP, a0: from, a1: to }, 0.46, (s) => pick(QUOIN, s), 9910, { outer: true, inner: true, bev: 0.02 });
    // Innen glatt verputzt, vom Mörtel hell verkrustet
    b.lathe(m.stone, [[RI + 0.005, TOP - 0.1], [RI, FLOOR + 0.12], [RI - 0.12, FLOOR], [0.001, FLOOR]], b.far ? 14 : 48, (a, i) => (open(a) && i < 1 ? new THREE.Color(0xb8a68a) : shade(i < 2 ? 0xc4b292 : 0xbcaa88, Math.floor(a * 5) + i, 0.05)));
    if (!b.far) arcStones(b, m.stone, { r0: RO, r1: RO + 0.34, y0: -0.04, y1: 0.14, a0: from, a1: to }, 0.5, (s) => pick(QUOIN, s).multiplyScalar(0.92), 9930, { outer: true, inner: false, bev: 0.015 });
    else arcStones(b, m.stone, { r0: RO, r1: RO + 0.34, y0: -0.04, y1: 0.14, a0: from, a1: to }, 0.5, (s) => pick(QUOIN, s), 9930, { outer: true, inner: false });
  });
  // Auslauf: Wangen, Boden, Holzrinne
  b.within(frame(v3(B.x, 0, B.z), GA), () => { b.slab(m.stone, -0.16, 0.16, 0, FLOOR - 0.02, RI - 0.06, RO + 0.1, pick(QUOIN, 9940), { bev: 0 }); for (const s of [-1, 1]) b.slab(m.stone, s * 0.23 - 0.09, s * 0.23 + 0.09, 0, TOP + 0.05, RI - 0.01, RO + 0.12, pick(QUOIN, 9941 + s), { bev: 0.02 }); });
}
/** Tragwerk über dem Becken, Lager der Antriebswelle, Tretradbock. */
function buildFrame(h: Hof) {
  const { M } = h, { b, m } = M, w = (s: number) => shade(OAK, 9950 + s, 0.1), X = 1.92;
  for (const s of [-1, 1]) {
    const x = B.x + s * X;
    b.block(m.stone, x, 0.08, B.z, 0.36, 0.24, 0.36, pick(QUOIN, 9950 + s), 'y', 0.1);
    b.block(m.wood, x, BEAM_Y / 2 + 0.1, B.z, 0.19, BEAM_Y - 0.2, 0.19, w(s), 'y', 0.12);
    b.beam(m.wood, v3(x, 1.85, B.z), v3(x - s * 0.75, BEAM_Y - 0.05, B.z), 0.13, 0.13, w(3 + s), { bevel: 0.1 });
    for (const f of [-1, 1]) b.beam(m.wood, v3(x, 1.25, B.z), v3(x + s * 0.02, 0.06, B.z + f * 0.62), 0.11, 0.11, w(5 + s + f * 3), { bevel: 0.1 });
  }
  b.block(m.wood, B.x, BEAM_Y, B.z, X * 2 + 0.55, 0.22, 0.22, w(12), 'x', 0.1);
  b.block(m.iron, B.x, BEAM_Y - 0.02, B.z, 0.3, 0.27, 0.27, new THREE.Color(IRON_DARK), 'y', 0.1);
  b.within(frame(v3(B.x, BEAM_Y + 0.02, B.z + 0.13)), () => treeShield(M, 0.42, 0x35588c, 9955));
  // Lager hinter dem Becken
  trestle(M, v3(B.x, 0, -1.22), WHEEL.y, 0.6, 9960); trestle(M, v3(B.x, 0, -3.14), WHEEL.y, 0.66, 9965);
}
/** Rührwerk: Welle, Kammrad mit Zapfen nach unten, Rührbalken mit Schaufeln; Ursprung = Beckenmitte am Boden. */
const stirrer = (h: Hof) => {
  const { b, m } = h.M, w = (s: number) => shade(OAK, 9970 + s, 0.1), iron = new THREE.Color(IRON_DARK);
  b.block(m.wood, 0, (FLOOR + BEAM_Y) / 2, 0, 0.21, BEAM_Y - FLOOR - 0.04, 0.21, shade(OAK_DARK, 1), 'y', 0.25);
  b.within(frame(v3(0, CROWN.y, 0), 0, Math.PI), () => gear(b, m.wood, CROWN.r, 0.1, CROWN.n, shade(OAK_LIGHT, 9971), true));
  for (const y of [CROWN.y - 0.14, FLOOR + 0.96, FLOOR + 0.68]) b.block(m.iron, 0, y, 0, 0.235, 0.05, 0.235, iron, 'y', 0.25);
  const L = RI - 0.09;
  for (const [k, y] of [[0, FLOOR + 0.82], [Math.PI / 2, FLOOR + 0.76]] as const) b.within(frame(v3(0, 0, 0), k), () => {
    b.block(m.wood, 0, y, 0, 0.12, 0.13, L * 2, w(k * 3), 'z', 0.1);
    for (const s of [-1, 1]) {
      b.beam(m.wood, v3(0, FLOOR + 1.25, s * 0.1), v3(0, y + 0.05, s * 0.82), 0.06, 0.07, w(5 + s), { bevel: 0.1 });
      for (const [i, r] of (k ? [0.5, 0.92] : [0.32, 0.72, 1.14]).entries()) { const q = s > 0 ? r : r + 0.1 > L - 0.1 ? r - 0.05 : r + 0.1; b.block(m.wood, 0, (y + FLOOR + 0.2) / 2 + 0.05, s * q, 0.055, y - FLOOR - 0.12, 0.06, w(9 + i), 'y', 0.12); b.within(frame(v3(0, FLOOR + 0.18, s * q), 0.5 * s), () => b.slab(m.wood, -0.022, 0.022, -0.16, 0.13, -0.13, 0.13, shade(0xc2ad8a, i + s * 3, 0.08), { bev: b.far ? 0 : 0.008, under: true })); }
    }
  });
};
/** Antriebswelle mit Stockrad (vorn) und Tretrad; Ursprung = Mitte des Tretrads. */
const drive = (h: Hof) => {
  const { M } = h, { b, m } = M, z = B.z - CROWN.r * 0.9 - WHEEL.z, c = shade(OAK_LIGHT, 9980);
  treadWheel(M, WR, 0.56, -0.62, z + 0.2, 9981);
  b.within(frame(v3(0, 0, z), 0, Math.PI / 2), () => { for (const y of [-0.13, 0.13]) b.lathe(m.wood, [[0.001, y - 0.035], [PIN.r + 0.05, y - 0.035], [PIN.r + 0.05, y + 0.035], [0.001, y + 0.035]], b.far ? 9 : 20, () => c); for (let k = 0; k < (b.far ? 0 : PIN.n); k++) b.beam(m.wood, pol((k / PIN.n) * TAU, PIN.r, -0.13), pol((k / PIN.n) * TAU, PIN.r, 0.13), 0.05, 0.05, shade(OAK, k), { bevel: 0.28, ends: false }); });
};

// ── Zutaten, Karren, Haus ───────────────────────────
const SCH = { s0: v3(2.28, 1.46, -0.2), s1: v3(B.x + 1.2, 1.17, 0.28), l0: v3(2.36, 1.3, 0.92), l1: v3(B.x + 1.24, 1.14, 0.86), w0: v3(1.52, 1.36, 2.42), w1: v3(0.86, 1.13, 1.62) };
function buildStores(h: Hof) {
  const { M } = h, { b, m } = M;
  // Schutzdach über Sand und Kalk
  b.within(frame(v3(2.72, 0, 0.3), Math.PI / 2), () => shelter(M, { x0: -1.22, x1: 1.22, z0: -0.52, z1: 0.52 }, 0, 2.42, 0.7, 9990, ROOF, m.tile));
  b.within(frame(SANDBOX), () => { crate(M, 0.82, 0.88, 1.32, 0.42, 10000, true); sandHeap(M, v3(0, 1.58, 0), 0.4, 0.34, 10004, SAND); });
  // Kalkbottich auf gemauertem Sockel
  b.slab(m.rubble, VAT.x - 0.42, VAT.x + 0.42, 0, VAT.y - 0.08, VAT.z - 0.42, VAT.z + 0.42, new THREE.Color(0xf6ead2), { bev: 0, tile: 2.7 }); b.slab(m.stone, VAT.x - 0.47, VAT.x + 0.47, VAT.y - 0.09, VAT.y, VAT.z - 0.47, VAT.z + 0.47, pick(QUOIN, 10006), { bev: 0.02 });
  b.within(frame(VAT), () => { tub(M, 0.42, 0.5, 10010); b.grid(m.stone, range(0, TAU, b.far ? 8 : 22), [0.001, 0.38], (a, r) => ({ p: pol(a, r, 0.4 + 0.02 * Math.sin(a * 3) * r), uv: [Math.sin(a) * r, Math.cos(a) * r], c: new THREE.Color(0xd6c49c) }), { closed: true, flip: true }); });
  chute(M, SCH.s0, SCH.s1, 0.36, 10020, 0.14); chute(M, SCH.l0, SCH.l1, 0.24, 10024, 0.13); chute(M, SCH.w0, SCH.w1, 0.15, 10028, 0.1);
  b.block(m.wood, VAT.x - 0.41, VAT.y + 0.14, VAT.z - 0.02, 0.16, 0.13, 0.2, shade(OAK_DARK, 10030), 'x', 0.1);
  // Wasserfass auf dem Bock
  b.within(frame(CASK), () => { for (const x of [-0.24, 0.24]) for (const z of [-0.24, 0.24]) b.block(m.wood, x, 0.59, z, 0.11, 1.18, 0.11, shade(OAK_DARK, 10032 + x * 9 + z), 'y', 0.12); for (const z of [-0.24, 0.24]) { b.block(m.wood, 0, 1.16, z, 0.7, 0.1, 0.11, shade(OAK, 10036 + z), 'x', 0.1); if (!b.far) b.beam(m.wood, v3(-0.24, 0.14, z), v3(0.24, 1.08, z), 0.06, 0.06, shade(OAK, 10038 + z), { bevel: 0 }); } });
  barrel(b, m.parts, v3(CASK.x, 1.21, CASK.z), 0.88, 10040);
  b.beam(m.wood, v3(CASK.x - 0.1, 1.47, CASK.z - 0.16), v3(CASK.x - 0.22, 1.46, CASK.z - 0.36), 0.05, 0.05, shade(OAK_DARK, 1), { bevel: 0.2 }); b.block(m.wood, CASK.x - 0.18, 1.53, CASK.z - 0.29, 0.03, 0.12, 0.03, shade(OAK, 2), 'y', 0.1);
}
const moveCart = (o: THREE.Object3D, t: number) => { o.position.z = cart(t) - FILL; };

const spec = (kit: BauKit): AntikYard => ({
  key: 'moertelmischer', distance: 54,
  fires: [torchFlame(v3(-1.35, 0, 2.85))],
  moving: [
    { name: 'ruehrwerk', at: v3(B.x, 0, B.z), build: (t, a) => stirrer(hofOf(kit, t, a)), move: (o, t) => { o.rotation.y = turn(t); } },
    { name: 'antrieb', at: WHEEL, build: (t, a) => drive(hofOf(kit, t, a)), move: (o, t) => { o.rotation.z = -turn(t) * (CROWN.n / PIN.n) + 0.2; } },
    { name: 'schieber', at: at(RO - 0.02, 0), ry: GA, build: (t, a) => { const M = hofOf(kit, t, a).M; M.b.slab(M.m.wood, -0.135, 0.135, FLOOR - 0.02, TOP + 0.03, -0.025, 0.025, shade(OAK, 10050), { bev: 0.01, under: true }); M.b.block(M.m.wood, 0, TOP + 0.12, 0, 0.05, 0.2, 0.045, shade(OAK_DARK, 10051), 'y', 0.1); M.b.block(M.m.wood, 0, TOP + 0.22, 0, 0.22, 0.05, 0.05, shade(OAK_DARK, 10052), 'x', 0.1); }, move: (o, t) => { o.position.y = 0.36 * gate(t); } },
    { name: 'karren', at: v3(CX, 0, FILL), build: (t, a) => { const M = hofOf(kit, t, a).M; truck(M, 0.7, 1.04, 10060); M.b.within(frame(v3(0, TRUCK.bed - 0.14, 0)), () => tub(M, TUBR, TUBH, 10065)); }, move: moveCart },
    ...truckWheels(0.7).map((w, i) => ({ name: `rad${i}`, at: w.clone().add(v3(CX, 0, FILL)), build: (t: Hof['t'], a: Hof['a']) => truckWheel(hofOf(kit, t, a).M, i), move: (o: THREE.Object3D, t: number) => { moveCart(o, t); o.rotation.x = (cart(t) - FILL) / TRUCK.r; } })),
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a), { b } = a, { M } = h;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xcfba94), 0.35 * Math.max(spot(x, z, B.x, B.z, 2.4), spot(x, z, CX, FILL, 1.0))); return 0.9; }, 0.95);
    buildBasin(h); buildFrame(h); buildStores(h);
    chute(M, at(RO + 0.06, FLOOR - 0.01), at(2.5, FLOOR - 0.05), 0.26, 10070, 0.16);
    plankway(M, CX, DOOR - 1.3, FILL + 0.62, 0.8, 10075);
    b.within(frame(v3(CX, 0, DOOR)), () => cartHut(h, { w: 1.62, d: 1.55, stone: 1.35, eave: 2.3, rise: 1.0, door: [1.08, 1.16], seed: 10080, tones: ROOF }));
    b.within(frame(v3(CX - 0.83, 0, DOOR - 0.75), -Math.PI / 2), () => climber(h, 0.55, 2.0, 380, 10090));
    torchPost(h, v3(-1.35, 0, 2.85), 10100);
    for (const [i, [x, z]] of ([[2.75, 2.1], [3.05, 1.82]] as const).entries()) sack(b, M.m.parts, v3(x, 0, z), 0.42, 10105 + i);
    shovel(M, v3(1.98, 1.25, -1.12), v3(1.86, 0.05, -0.92), 10110);
    dressYard(t, R, rim, 40, 58, (x, z) => Math.hypot(x, z) < R - 0.2 && Math.hypot(x - B.x, z - B.z) > RO + 0.5 && !(x < -1.6 && z < FILL + 0.8 && z > -2.3) && !(x > 1.9 && z > -1.2 && z < 2.4) && !(Math.abs(x) < 1.6 && z < -1) && Math.hypot(x - CASK.x, z - CASK.z) > 0.6 && !(Math.abs(x - 0.1) < 0.7 && z > 2.4) && !(x > 1.5 && z < -2));
  },
});

export const moertelmischerModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const MOERTELMISCHER_WORK: WorkSpot[] = [
  { at: [0.1, 2.85], face: Math.PI, job: 'gibt Kalk zu und prüft den Mörtel', path: [[0.1, 3.75], [0.1, 2.85]] },
  { at: [2.02, -2.55], face: -Math.PI / 2, job: 'geht im Tretrad', path: [[2.9, -2.4], [2.02, -2.55]] },
];

/** Alles, was fließt, rutscht und gerührt wird. */
function work(g: THREE.Group, anims: Anim[]) {
  const mix = mixMaterial(SAND, 0xe6d8b8, MORTEL, 1), top = pool(RI - 0.005, 0, v3(0, 0, 0), mix.mat); g.add(top);
  const lift = (p: V, y = 0.025) => p.clone().add(v3(0, y, 0)), into = (p: V, q: V, drop = 0.42): V[] => { const d = q.clone().sub(p).setY(0).normalize(); return [lift(p), lift(q), lift(q, -0.03).addScaledVector(d, 0.07), lift(q, -drop).addScaledVector(d, 0.12)]; };
  // Zutaten nacheinander
  const sand = sandStream(anims, 1.5), lime = streamMaterial(anims, 0xe2d6bc, 0.7, { streak: 0xf8f0de, amount: 0.6, rough: 0.85 }), water = streamMaterial(anims, 0x7a9ea4, 1.7), out = streamMaterial(anims, MORTEL, 0.8, { streak: 0xdccaa6, amount: 0.7, fine: 0.8, rough: 0.65 });
  const ps = into(SCH.s0, SCH.s1), pl = [v3(VAT.x - 0.46, VAT.y + 0.16, VAT.z - 0.02), ...into(SCH.l0, SCH.l1)], pw = [v3(CASK.x - 0.22, 1.45, CASK.z - 0.36), ...into(SCH.w0, SCH.w1)];
  g.add(ribbon(ps, 0.27, sand.mat), ribbon(pl, 0.15, lime.mat), ribbon(pw, 0.09, water.mat));
  pour(g, anims, ps, { n: 60, size: 0.03, tones: SAND_GRAINS, time: 0.9, during: 5.2, width: 0.26, seed: 10200, age: (t) => cycle(t, T) - 0.8, ease: 1.3 });
  // Fertiger Mörtel läuft durch den Schieber in den Bottich
  const po = [at(RI - 0.12, FLOOR + 0.05), at(RO + 0.08, FLOOR + 0.05), at(2.5, FLOOR - 0.01), at(2.57, FLOOR - 0.05), at(2.62, TRUCK.bed + 0.02)], OL = wayLength(po);
  g.add(ribbon(po, 0.2, out.mat));
  const mass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 }), heap = piece(g, (b) => b.grid(mass, range(0, TAU, 24), range(0.001, 1, 7), (a, k) => { const r = k * (TUBR - 0.05), n = soft(Math.sin(a) * r * 9 + 20, Math.cos(a) * r * 9 + 20, 10210); return { p: pol(a, r, 0.05 * (1 - k * k) + 0.02 * n), uv: [a, k], c: new THREE.Color(MORTEL).multiplyScalar(0.93 + 0.14 * n) }; }, { closed: true, flip: true }));
  const step = (t: number) => {
    const c = cycle(t, T), l = level(t), end = (s: { set: (h: number, q?: number) => void }, from: number, to: number, v: number, L: number) => (c < from || c > to + L / v ? s.set(-1) : s.set((c - from) * v, (c - to) * v));
    top.visible = l > 0.004; top.position.set(B.x, FLOOR - 0.01 + 0.31 * l, B.z); mix.set(mixed(t), turn(t));
    end(sand, 0.6, 6.4, 1.9, wayLength(ps)); end(lime, 4, 10.5, 0.8, wayLength(pl)); end(water, 7, 13, 1.7, wayLength(pw)); end(out, 31.4, 41, 0.7, OL);
    const f = inTub(t); heap.visible = f > 0.02 && !(cart(t) < INSIDE + 0.05); heap.position.set(CX, TRUCK.bed - 0.08 + (TUBH - 0.12) * f, cart(t)); heap.scale.setScalar(0.92 + 0.08 * f);
  };
  step(0); anims.push(step);
}

/** Mörtelmischer fürs Spiel. */
export function buildMoertelmischer(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  work(g, anims);
  return g;
}
