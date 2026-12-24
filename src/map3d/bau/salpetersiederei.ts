// Salpetersiederei (Epoche 6, s_saltpeter): Rechts oben auf der Terrasse stehen zwei Bottiche mit Erde, aus den Löwenköpfen läuft Wasser
// darüber. Die braune Lauge fließt durch eine Rinne in den Kupferkessel, der unter einer hohen Dunsthaube siedet und heller wird. Danach läuft
// sie in die flache Kristallpfanne; dort wachsen weiße Nadeln, das restliche Wasser läuft in den Gully, ein Räumer schiebt die Kristalle über
// die Rutsche auf den kleinen Wagen, der sie ins Lagerhaus fährt. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, drainChannel, lionHead, paving, pool, sink, toRim, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { chute, crate, TRUCK, truck, truckWheel, truckWheels, tub } from './baustoff';
import { luke, lukeLeaf, lukeRoom } from './druck';
import { addSoftSmoke } from './effekte';
import { embers, IRON_DARK, swarm } from './esse';
import { cycle, pour, ribbon, sheet, stream, streamMaterial, track, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones } from './kultur';
import { channelBed, kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, type Box } from './mittelalter';
import { boxTree, facade, GOLD, hipRoof, PATINA_TONES, renaissance, slimColumn, starCornice, stringCourse, tone, type Bay, type Ren } from './renaissance';
import { hofOf } from './stahl';
import { barrel, frame, pick, pol, range, sack, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard } from './urzeit';

const { lerp, clamp } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 4.85, rim = (a: number) => 4.55 + 0.1 * Math.sin(a * 3 + 2.2) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 20001) - 0.5) * 0.3;
const HOUSE: Box = { x0: -3.75, x1: -1.05, z0: -2.95, z1: -0.9 }, HCX = (HOUSE.x0 + HOUSE.x1) / 2, EAVE = 3.35, TRACK = -2.05, DOOR = { w: 1.12, h: 1.55 };
/** Kessel: Mitte, Radius, Rand; Feuerloch vorn; Säulen und Haube. */
const K = v3(0.5, 0, -1.6), KR = 0.72, KTOP = 1.45, KBOT = 0.72, RING = 0.95, MOUTH = 0.34, POST = 0.98, HEAD = 2.45, HOOD = { y: 3.15, h: 1.35, w: 1.16, top: 0.24 };
/** Terrasse mit Bottichen und Löwenwand. */
const DECK: Box = { x0: 1.85, x1: 3.9, z0: -2.85, z1: -1.0 }, DY = 1.6, TUBS = [2.36, 3.36], TZ = -1.92, TUB = { r: 0.44, h: 0.72, y: DY + 0.13 }, WALL = 3.85, NICHE = { x: 2.38, w: 0.86, h: 1.12 }, STEP = { x0: 3.02, x1: 3.82, n: 7 };
const GUT = [v3(3.62, 1.8, -1.24), v3(1.75, 1.69, -1.24), v3(K.x + KR - 0.13, KTOP + 0.09, -1.42)];
/** Kristallpfanne: Kasten, Boden, Wasserstand; schräges Ende links, Rutsche zum Wagen. */
const PAN = { x0: -0.72, x1: 1.72, z0: 0.72, z1: 1.62, y: 0.62, top: 0.82 }, PZ = (PAN.z0 + PAN.z1) / 2, LEVEL = 0.725, LIP = v3(PAN.x0 - 0.22, 0.76, PZ), END = v3(-1.62, 0.64, PZ);
const TAP = [v3(K.x - 0.42, 0.99, K.z + 0.86), v3(K.x - 0.62, 0.95, K.z + 1.22), v3(-0.2, 0.87, PAN.z0 + 0.16)];
const DRAIN = [v3(PAN.x1 + 0.34, 0.1, PZ), v3(2.75, 0.085, PZ + 0.12), v3(3.3, 0.075, PZ + 0.3)], TW = 0.76, TL = 0.92, BH = 0.24;

// ── Ablauf ──────────────────────────────────────────
const T = 74, HOME = PZ, INSIDE = -2.0;
const lye = [0.6, 9], boil = (t: number) => track(cycle(t, T), [[7, 0], [12, 1], [28, 1], [31, 0]]);
const kettle = (t: number) => track(cycle(t, T), [[1.6, 1.04], [9.6, 1.34], [27, 1.27], [28.6, 1.27], [35.6, 1.04]]);
const water = (t: number) => track(cycle(t, T), [[29.4, PAN.y - 0.012], [36.6, LEVEL], [48, LEVEL - 0.012], [54, PAN.y - 0.012]]);
const grown = (t: number) => track(cycle(t, T), [[37, 0], [50, 1]]);
/** Räumer: Platz seines Bretts, angehoben auf dem Rückweg. */
const RX0 = PAN.x1 - 0.12, RX1 = PAN.x0 - 0.2, rake = (t: number) => track(cycle(t, T), [[55, RX0], [62.4, RX1], [64, RX1], [68, RX0]]), lifted = (t: number) => track(cycle(t, T), [[62.8, 0], [63.8, 1], [68, 1], [69, 0]]);
const cart = (t: number) => track(cycle(t, T), [[47.6, INSIDE], [52.6, HOME], [64.2, HOME], [69.2, INSIDE]]);
const gate = (t: number) => track(cycle(t, T), [[45.2, 0], [47.4, 1], [52, 1], [54, 0], [61.8, 0], [64, 1], [69.2, 1], [71.4, 0]]);
const SHUT = 62;
const LYE = 0x9a6c38, CLEAR = 0xd9cda0, SALT = 0xf7f3e6, COPPER = 0xe08a58, LEAF = 0x3f72bb;
const dark = () => tone(IRON_DARK), oak = (s: number) => shade(OAK, 20010 + s, 0.09);

// ── Kessel und Haube ────────────────────────────────
function buildKettle(S: Ren) {
  const { b, m, r } = S, n = b.far ? 16 : 40;
  b.within(frame(K), () => {
    // Ofenring aus hellem Stein und Backstein, vorn das Feuerloch
    for (const [y0, y1, out, gap] of [[0, 0.26, 0.05, MOUTH], [0.26, 0.52, 0, MOUTH], [0.52, 0.78, 0, MOUTH * 0.72], [0.78, 1.04, 0, 0], [1.04, 1.28, 0, 0]] as const) arcStones(b, m.stone, { r0: RING - 0.17, r1: RING + out, y0, y1, a0: gap, a1: TAU - gap }, 0.42, (s) => pick(QUOIN, s), 20020 + y0 * 90, { outer: true, bev: 0 });
    b.lathe(m.stone, [[RING + 0.05, 1.28], [RING + 0.07, 1.31], [RING + 0.05, 1.36], [KR + 0.02, 1.36]], n, () => tone(0xf0dcb0));
    if (!b.far) for (const s of [-1, 1]) b.within(frame(pol(s * (MOUTH * 0.86), RING - 0.02, 0), s * MOUTH * 0.86), () => b.slab(m.stone, -0.07, 0.07, 0, 0.78, -0.12, 0.08, pick(QUOIN, 20030 + s), { bev: 0.02 }));
    b.within(frame(v3(0, 0, RING - 0.05)), () => b.slab(m.stone, -0.42, 0.42, 0.72, 0.9, -0.14, 0.11, pick(QUOIN, 20032), { bev: 0.025, under: true }));
    b.lathe(m.stone, [[RING - 0.17, 0.06], [0.001, 0.06]], n, () => tone(0x8a7058)); b.lathe(r.brass, [[0.001, 0.86], [KR * 0.7, 0.87], [KR * 0.92, 0.95]], n, () => tone(0x8a5a3c));
    // Kupferkessel mit breitem Rand und Nieten
    b.lathe(r.brass, [[KR - 0.01, 1.3], [KR + 0.02, KTOP], [KR + 0.1, KTOP + 0.015], [KR + 0.1, KTOP - 0.02], [KR + 0.03, KTOP - 0.03], [KR + 0.01, 1.34]].reverse() as Array<[number, number]>, n, () => tone(COPPER)); b.lathe(r.brass, [[KR + 0.1, KTOP + 0.015], [KR + 0.0, KTOP + 0.01], [KR - 0.03, 1.2], [KR * 0.85, 0.92], [0.001, KBOT + 0.14]], n, (_a, k) => tone(k > 1 ? 0xc87a4c : COPPER));
    if (!b.far) for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; b.blob(r.brass, pol(a, KR + 0.066, KTOP + 0.012), 0.018, 0.012, 0.018, tone(0xf2a878), 1, 1, 0, 7, 4); }
    // Vier Säulen tragen Gebälk und Haube
    for (const x of [-1, 1]) for (const z of [-1, 1]) slimColumn(S, v3(x * POST, 0.05, z * POST), HEAD - 0.05, 0.115, 20040 + x * 2 + z);
    const e = POST + 0.13, q: Box = { x0: -e, x1: e, z0: -e, z1: e }, cream = (s: number) => shade(0xf6e8c8, s, 0.03);
    for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, HEAD, (w) => { b.slab(m.stone, -w / 2, w / 2, 0, 0.72, -0.26, 0, cream(20045 + w), { bev: 0, under: true }); starCornice(S, w, 0, 20046, { corner: f === 'left' || f === 'right' ? 0.236 : 0.24, stars: 0.5 }); });
    // Dunsthaube aus Kupferblech: geschwungen, mit vergoldeten Graten, innen warmes Kupfer
    const rows = b.far ? 3 : 7, W = (k: number) => lerp(HOOD.w, HOOD.top, Math.pow(k, 0.72)), Y = (k: number) => HOOD.y + HOOD.h * k, cols = b.far ? 1 : 4;
    for (let f = 0; f < 4; f++) b.within(frame(v3(0, 0, 0), (f * Math.PI) / 2), () => {
      for (let j = 0; j < rows; j++) { const a = j / rows, c = (j + 1) / rows; for (let i = 0; i < cols; i++) { const u0 = (i / cols) * 2 - 1, u1 = ((i + 1) / cols) * 2 - 1; b.quad(r.patina, v3(u0 * W(a), Y(a), W(a)), v3(u1 * W(a), Y(a), W(a)), v3(u1 * W(c), Y(c), W(c)), v3(u0 * W(c), Y(c), W(c)), pick(PATINA_TONES, 20050 + f * 40 + j * 7 + i), 1.2, [f, 0], [0.92, 1.02]); } b.quad(r.brass, v3(W(a) - 0.03, Y(a), W(a) - 0.03), v3(-W(a) + 0.03, Y(a), W(a) - 0.03), v3(-W(c) + 0.03, Y(c), W(c) - 0.03), v3(W(c) - 0.03, Y(c), W(c) - 0.03), tone(0xb06a44), 1.2, [0, 0], [0.8, 0.6]); b.beam(r.brass, v3(W(a), Y(a), W(a)), v3(W(c), Y(c), W(c)), 0.07, 0.05, tone(GOLD), { up: v3(1, 1, 1), bevel: 0, ends: false }); }
    });
    b.slab(m.stone, -HOOD.w + 0.03, HOOD.w - 0.03, HOOD.y - 0.03, HOOD.y + 0.01, HOOD.w - 0.32, HOOD.w - 0.02, cream(1), { bev: 0 }); b.slab(m.stone, -HOOD.w + 0.03, HOOD.w - 0.03, HOOD.y - 0.03, HOOD.y + 0.01, -HOOD.w + 0.02, -HOOD.w + 0.32, cream(2), { bev: 0 });
    // offene Laterne, aus der der Dampf zieht
    const t = HOOD.top + 0.03, y = HOOD.y + HOOD.h; b.slab(r.patina, -t - 0.05, t + 0.05, y - 0.02, y + 0.04, t - 0.06, t + 0.05, tone(PATINA_TONES[0]), { bev: 0, under: true }); b.slab(r.patina, -t - 0.05, t + 0.05, y - 0.02, y + 0.04, -t - 0.05, -t + 0.06, tone(PATINA_TONES[1]), { bev: 0, under: true }); for (const s of [-1, 1]) b.slab(r.patina, s * t - 0.055, s * t + 0.055, y - 0.02, y + 0.04, -t + 0.06, t - 0.06, tone(PATINA_TONES[2]), { bev: 0, under: true });
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.block(r.brass, x * (t - 0.02), y + 0.22, z * (t - 0.02), 0.05, 0.38, 0.05, tone(GOLD), 'y', 0.1);
    b.within(frame(v3(0, y + 0.42, 0), Math.PI / 4), () => { b.lathe(r.patina, [[(t + 0.12) * Math.SQRT2, 0], [(t + 0.02) * Math.SQRT2, 0.08], [0.05, 0.42], [0.001, 0.43]], 4, (_a, k) => tone(PATINA_TONES[k % 5])); b.lathe(r.brass, [[0.001, 0], [(t + 0.12) * Math.SQRT2, 0]], 4, () => tone(0xb06a44)); }); b.blob(r.brass, v3(0, y + 0.92, 0), 0.085, 0.085, 0.085, tone(GOLD), 1, 1, 0, 12, 7);
  });
}
/** Zapfhahn am Kessel, Rinne zur Pfanne, Rinne von den Bottichen. */
function buildGutters(S: Ren, h: Hof) {
  const { b, m, r } = S, cu = tone(COPPER), M = h.M;
  b.beam(r.brass, v3(K.x - 0.3, 1.02, K.z + 0.62), v3(TAP[0].x, TAP[0].y + 0.045, TAP[0].z), 0.09, 0.09, cu, { bevel: 0.28 });
  const open = (p: V, q: V, w: number, s: number, low = 0.03) => chute(M, p.clone().add(v3(0, -low, 0)), q.clone().add(v3(0, -low, 0)), w, s, 0.11);
  open(TAP[0].clone().add(v3(0.03, -0.02, -0.05)), TAP[1], 0.17, 20060); open(TAP[1].clone().add(v3(0, -0.012, 0)), TAP[2], 0.17, 20063); b.block(m.wood, TAP[1].x, 0.45, TAP[1].z, 0.09, 0.86, 0.09, shade(OAK_DARK, 20066), 'y', 0.12);
  open(GUT[0], GUT[1], 0.18, 20070); open(GUT[1].clone().add(v3(0.03, -0.012, 0)), GUT[2], 0.18, 20073); for (const x of [2.86, 2.0]) b.block(m.wood, x, DY + 0.03, GUT[0].z, 0.12, 0.12, 0.26, oak(x), 'z', 0.1);
  for (const x of TUBS) b.beam(r.brass, v3(x, TUB.y + 0.16, TZ + TUB.r - 0.07), v3(x, TUB.y + 0.13, GUT[0].z - 0.04), 0.07, 0.07, cu, { bevel: 0.28 });
}

// ── Terrasse ────────────────────────────────────────
function buildDeck(S: Ren, h: Hof) {
  const { b, m, r } = S, q = DECK, cx = (q.x0 + q.x1) / 2, niche = luke(NICHE.x - cx, 0, NICHE.w, NICHE.h, 0.26);
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, 0, (w) => {
    facade(S, w, DY - 0.1, f === 'front' ? [niche] : [], 2010 + w); stringCourse(S, w, DY - 0.14, 20080, 0.1, 0.14);
    if (f === 'front') lukeRoom(S, niche, 0.85, 20082, () => { for (let j = 0; j < 5; j++) for (let i = 0; i < 6 - (j % 2); i++) b.beam(m.wood, v3(-0.45 + i * 0.18 + (j % 2) * 0.09, 0.08 + j * 0.15, -0.55), v3(-0.45 + i * 0.18 + (j % 2) * 0.09, 0.08 + j * 0.15, -0.06), 0.15, 0.14, shade(i % 2 ? OAK_LIGHT : OAK, 20084 + i + j * 7, 0.12), { bevel: 0.25 }); }, { side: 0.12, up: 0.12, tint: 0xe0bc88 });
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(S, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, DY - 0.16, 20086 + sx * 3 + sz, 0.5);
  b.slab(m.stone, q.x0, q.x1, DY - 0.1, DY - 0.05, q.z0, q.z1, tone(0xc8b48c), { bev: 0 }); paving(b, h.a.m, q.x0 - 0.02, q.x1 + 0.02, q.z0 + 0.3, q.z1 + 0.02, 0.46, DY, 20090);
  // Rückwand mit zwei Löwenköpfen
  const T = 0.3, W: Box = { x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z0 + T }; for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, W, f, DY - 0.05, (w) => { facade(S, w, WALL - DY + 0.05, [], 2020 + w, { mat: f === 'front' ? 'stone' : 'brick', tint: f === 'front' ? 0xf0d8a8 : undefined }); starCornice(S, w, WALL - DY - 0.65, 20088, { corner: 0.12, stars: 0.42 }); });
  b.slab(m.stone, q.x0 - 0.08, q.x1 + 0.08, WALL, WALL + 0.1, q.z0 - 0.08, q.z0 + T + 0.08, tone(0xfaeac8), { bev: 0.02, under: true }); for (const x of [q.x0 + 0.05, q.x1 - 0.05]) { b.blob(m.stone, v3(x, WALL + 0.27, q.z0 + T / 2), 0.15, 0.16, 0.15, tone(0xf4e2ba), 1, 1, 0, 14, 9); }
  for (const x of TUBS) lionHead(b, r.brass, v3(x, 2.94, q.z0 + T + 0.04), 0.15);
  // Bottiche auf Lagerhölzern, innen Erde
  for (const x of TUBS) { for (const s of [-1, 1]) b.block(m.wood, x + s * 0.22, DY + 0.06, TZ, 0.12, 0.13, 0.8, shade(OAK_DARK, 20094 + x + s), 'z', 0.1); b.within(frame(v3(x, TUB.y, TZ)), () => { tub(h.M, TUB.r, TUB.h, 20096 + x); b.lathe(m.stone, [[TUB.r * 0.88, TUB.h - 0.24], [TUB.r * 0.5, TUB.h - 0.2], [0.001, TUB.h - 0.21]], b.far ? 10 : 22, (_a, k) => shade(0x8a6442, 20098 + k, 0.08)); }); }
  // Treppe vorn rechts
  for (let i = 0; i < STEP.n; i++) b.slab(m.stone, STEP.x0, STEP.x1, 0, DY - ((i + 1) * DY) / (STEP.n + 1), q.z1 + 0.04 + i * 0.24, q.z1 + 0.04 + (i + 1) * 0.24 + (i === STEP.n - 1 ? 0 : 0.02), pick(QUOIN, 20100 + i), { bev: 0.02 });
}

// ── Kristallpfanne, Lagerhaus ───────────────────────
function buildPan(S: Ren, h: Hof) {
  const { b, m } = S, q = PAN, x0 = q.x0;
  for (const x of [x0 + 0.12, (x0 + q.x1) / 2, q.x1 - 0.12]) b.slab(m.stone, x - 0.13, x + 0.13, 0, q.y - 0.07, q.z0 + 0.03, q.z1 - 0.03, pick(QUOIN, 20110 + x), { bev: 0.025 });
  b.slab(m.wood, x0 - 0.02, q.x1 + 0.04, q.y - 0.07, q.y - 0.005, q.z0 - 0.04, q.z1 + 0.04, oak(1), { bev: 0, under: true }); for (let i = 0; i < (b.far ? 1 : 4); i++) { const n = b.far ? 1 : 4, a = lerp(q.z0, q.z1, i / n), e = lerp(q.z0, q.z1, (i + 1) / n); b.quad(m.wood, v3(x0, q.y, e), v3(q.x1, q.y, e), v3(q.x1, q.y, a), v3(x0, q.y, a), shade(0xa67c50, 20112 + i, 0.1), 0.9); }
  for (const z of [q.z0 - 0.03, q.z1 + 0.03]) { b.slab(m.wood, x0 - 0.25, q.x1 + 0.06, q.y - 0.07, q.top, z - 0.03, z + 0.03, shade(OAK_LIGHT, 20114 + z), { bev: 0.01, under: true }); b.block(m.iron, (x0 - 0.25 + q.x1 + 0.06) / 2, q.top + 0.01, z, q.x1 - x0 + 0.31, 0.02, 0.05, dark(), 'x', 0); }
  b.slab(m.wood, q.x1, q.x1 + 0.06, q.y - 0.07, q.top - 0.02, q.z0, q.z1, shade(OAK_LIGHT, 20118), { bev: 0.01 });
  // schräges Ende: darüber schiebt der Räumer die Kristalle hinaus
  b.beam(m.wood, v3(x0 + 0.01, q.y - 0.022, PZ), v3(LIP.x, LIP.y - 0.022, PZ), q.z1 - q.z0, 0.04, shade(OAK_LIGHT, 20120), { up: v3(0.5, 1, 0), bevel: 0 }); chute(h.M, v3(LIP.x + 0.02, LIP.y - 0.03, PZ), END, 0.72, 20122, 0.13);
  // Hahn am rechten Ende, Ablauf in den Gully
  b.beam(S.r.brass, v3(q.x1 - 0.02, q.y + 0.03, PZ), v3(q.x1 + 0.24, q.y + 0.01, PZ), 0.07, 0.07, tone(COPPER), { bevel: 0.28 }); channelBed(h, DRAIN.map((p) => p.clone().setY(p.y - 0.05)), 0.24, 20126); drainChannel(b, h.a.m, DRAIN, 0.22, 20128, true);
}
function buildHouse(S: Ren) {
  const { b, m } = S, L = (x: number) => x - HCX, door = luke(L(TRACK), 0, DOOR.w, DOOR.h, 0.24), base = 0.36, pane = (x: number, y = 1.0, w = 0.62): Bay => ({ x, y, w, h: 0.95, kind: 'cross', top: 'flat' });
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, HOUSE, f, 0, (w) => {
    facade(S, w, EAVE, f === 'front' ? [door, pane(L(-3.2), 1.0, 0.5)] : f === 'back' ? [-0.75, 0.75].map((x) => pane(x)) : f === 'left' ? [pane(0)] : [], 2030 + w);
    for (const [x0, x1] of f === 'front' ? [[-w / 2 - 0.05, door.x - DOOR.w / 2 - 0.24], [door.x + DOOR.w / 2 + 0.24, w / 2 + 0.05]] : [[-w / 2 - 0.05, w / 2 + 0.05]]) b.slab(m.stone, x0, x1, 0, base, -0.02, 0.07, tone(0xe2caa0), { bev: b.far ? 0 : 0.02 });
    starCornice(S, w, EAVE - 0.68, 20130, { corner: f === 'left' || f === 'right' ? 0.246 : 0.25, stars: 0.55 });
    if (f === 'front') lukeRoom(S, door, 1.65, 20132, () => { for (const x of [-0.58, 0.58]) for (const z of [-0.35, -0.85]) barrel(b, m.parts, v3(x * 1.02, 0, z), 0.56, 20134 + x * 7 + z * 3); for (const [i, x] of [-0.5, -0.02, 0.46].entries()) sack(b, m.parts, v3(x, 0, -1.4), 0.7, 20140 + i); }, { side: 0.3, up: 0.14, tint: 0xe8c890 });
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(S, sx < 0 ? HOUSE.x0 : HOUSE.x1, sz < 0 ? HOUSE.z0 : HOUSE.z1, sx, sz, base + 0.02, EAVE - 0.7, 20144 + sx * 3 + sz, 0.5);
  hipRoof(S, HOUSE, EAVE + 0.06, 1.1, 20150, 0.26);
}
/** Räumer: Brett zwischen den Wangen, Rahmen auf vier Rollen; Ursprung = Brett über der Pfannenmitte. */
const raker = (h: Hof) => {
  const { b, m } = h.M, w = PAN.z1 - PAN.z0;
  b.block(m.wood, 0, 0.085, 0, 0.035, 0.17, w - 0.03, shade(OAK_LIGHT, 20160), 'z', 0.1); for (const s of [-1, 1]) { b.block(m.wood, 0.02, 0.2, s * (w / 2 + 0.03), 0.42, 0.06, 0.06, shade(OAK, 20162 + s), 'x', 0.1); b.block(m.iron, 0, 0.19, s * (w / 2 - 0.06), 0.03, 0.12, 0.03, dark(), 'y', 0); }
  for (const x of [-0.14, 0.18]) b.block(m.wood, x, 0.25, 0, 0.06, 0.05, w + 0.14, shade(OAK, 20165 + x), 'z', 0.1); b.beam(m.wood, v3(0.16, 0.26, 0), v3(0.86, 0.62, 0), 0.045, 0.045, shade(OAK_LIGHT, 20168), { bevel: 0.2 }); b.block(m.wood, 0.86, 0.62, 0, 0.05, 0.05, 0.36, shade(OAK, 20169), 'z', 0.2);
};

const spec = (kit: BauKit): AntikYard => {
  const S = (t: Hof['t'], a: Hof['a']) => { hofOf(kit, t, a); return renaissance(kit, a); }, hof = (t: Hof['t'], a: Hof['a']) => hofOf(kit, t, a), Z0 = cart(0), low = 0.05;
  return {
    key: 'salpetersiederei', distance: 54,
    fires: [...[-0.24, 0.2].map((x, i) => ({ at: v3(K.x + x, 0.12, K.z + 0.12 * i), r: 0.19, h: 0.5, light: i ? undefined : 4, halo: false })), torchFlame(v3(-3.75, 0, 0.6))],
    moving: [
      { name: 'raeumer', at: v3(RX0, PAN.y + 0.005, PZ), build: (t, a) => raker(hof(t, a)), move: (o, t) => { const x = rake(t), up = clamp((PAN.x0 + 0.02 - x) / 0.22, 0, 1); o.position.set(x - RX0, 0.14 * Math.max(up, lifted(t)), 0); } },
      { name: 'wagen', at: v3(TRACK, low, Z0), build: (t, a) => { const M = hof(t, a).M; truck(M, TW, TL, 20170); crate(M, TW - 0.08, TL - 0.08, TRUCK.bed, BH, 20174); }, move: (o, t) => { o.position.z = cart(t) - Z0; } },
      ...truckWheels(TW).map((w, i) => ({ name: `rad${i}`, at: w.clone().add(v3(TRACK, low, Z0)), build: (t: Hof['t'], a: Hof['a']) => truckWheel(hof(t, a).M, 20180 + i), move: (o: THREE.Object3D, t: number) => { o.position.z = cart(t) - Z0; o.rotation.x = (cart(t) - Z0) / TRUCK.r; } })),
      ...([-1, 1] as const).map((s) => ({ name: `tor${s}`, at: v3(TRACK + s * (DOOR.w / 2 + 0.01), 0.03, HOUSE.z1 + 0.1), build: (t: Hof['t'], a: Hof['a']) => lukeLeaf(S(t, a), -s as 1 | -1, DOOR.w / 2, DOOR.h - 0.03, true, 20190 + s, LEAF), move: (o: THREE.Object3D, t: number) => { o.rotation.y = s * 2.3 * gate(t); } })),
    ],
    fill: (t, a) => {
      a.b.lean = true;
      const h = hof(t, a), p = renaissance(kit, a), { b } = h.M;
      yard(t, R, rim, () => 0.93, 0.95);
      buildHouse(p); buildKettle(p); buildDeck(p, h); buildGutters(p, h); buildPan(p, h);
      const x0 = -2.85, x1 = DECK.x0 - 0.08, z1 = 2.35;
      paving(b, a.m, x0, HOUSE.x1 + 0.1, HOUSE.z1 + 0.08, z1, 0.54, 0.05, 20200); paving(b, a.m, HOUSE.x1 + 0.1, x1, -2.7, z1, 0.54, 0.05, 20210, (x, z) => Math.hypot(x - K.x, z - K.z) > 0.6);
      kerbs(h, x0 - 0.05, x1 + 0.05, HOUSE.z1 + 0.08, z1 + 0.04, 0.09, 20211, 'lf'); kerbs(h, x0, x1 + 0.05, -0.9, 0.95, 0.09, 20212, 'r'); kerbs(h, x0, x1 + 0.05, 1.42, z1 + 0.04, 0.09, 20213, 'r'); kerbs(h, HOUSE.x1 + 0.2, x1, -2.75, z1, 0.09, 20214, 'b');
      // Fässer und Säcke mit weißem Salz, Erdhaufen für die Bottiche
      for (const [i, [x, z]] of [[-3.45, 1.75], [-3.0, 2.75], [-2.35, 3.0]].entries()) { b.within(frame(v3(x, 0, z)), () => { tub(h.M, 0.29, 0.56, 20220 + i); b.blob(p.m.stone, v3(0, 0.48, 0), 0.25, 0.16, 0.25, tone(SALT), i, 1, 0.12, 12, 7); }); }
      for (const [i, [x, z]] of [[0.3, 3.05], [0.95, 3.2]].entries()) sack(b, p.m.parts, v3(x, 0, z), 0.7, 20230 + i);
      torchPost(h, v3(-3.75, 0, 0.6), 20235); boxTree(b, p.r, 4.15, 0.35, 0, 20236);
      dressYard(t, R, rim, 44, 78, (x, z) => Math.hypot(x, z) < R - 0.35 && !(x > x0 - 0.3 && x < x1 + 0.3 && z < z1 + 0.3) && !(x < HOUSE.x1 && z < HOUSE.z1 + 0.3) && !(x > DECK.x0 - 0.2 && z < 0.95) && !(x > 1.6 && x < 3.8 && z > 0.8 && z < 1.9) && !(z > 2.3 && x < 1.5));
    },
  };
};
export const salpetersiedereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const SALPETERSIEDEREI_WORK: WorkSpot[] = [
  { at: [0.75, 0.05], face: Math.PI, job: 'schürt das Feuer und prüft die Lauge im Kessel', path: [[1.5, 4.5], [1.72, 3.65], [1.95, 2.9], [3.15, 1.85], [3.15, 1.2], [2.76, 0.76], [2.3, 0.3], [0.75, 0.05]] },
  { at: [-1.1, 2.0], face: 2.6, job: 'schiebt die Kristalle mit dem Räumer auf den Wagen', path: [[-0.8, 4.4], [-0.8, 2.6], [-1.1, 2.0]] },
];

/** Lauge, Blasen, Kristalle. */
function flow(g: THREE.Group, anims: Anim[]) {
  const from = [v3(TUBS[1], TUB.y + 0.13, GUT[0].z - 0.05), v3(TUBS[1], GUT[0].y + 0.03, GUT[0].z)], main = [v3(TUBS[1] + 0.12, GUT[0].y - 0.002, GUT[0].z), v3(GUT[1].x, GUT[1].y + 0.002, GUT[1].z), v3(GUT[2].x, GUT[2].y + 0.002, GUT[2].z), v3(GUT[2].x - 0.07, KTOP - 0.03, GUT[2].z - 0.01), v3(GUT[2].x - 0.09, 1.02, GUT[2].z - 0.02)];
  const mk = (c: number, streak: number, s = 1.1) => streamMaterial(anims, c, s, { streak, amount: 0.55 }), a = mk(0x6e4420, 0xa87440), down = mk(0x6e4420, 0xa87440), clear = mk(CLEAR, 0xf6efd2), out = mk(0xbfc9b6, 0xeaf4ee), rest = mk(0xbfc9b6, 0xeaf4ee), lion = [0, 1].map(() => mk(0x8fb8c2, 0xe8f6ff, 2)), SP = 1.1;
  g.add(stream(main, 0.13, a.mat, 0.05)); for (const x of TUBS) g.add(stream(from.map((p) => p.clone().setX(x)), 0.05, down.mat, 0.045));
  const tap = [...TAP.map((p) => p.clone().add(v3(0, 0.002, 0))), v3(TAP[2].x + 0.02, 0.8, TAP[2].z + 0.07), v3(TAP[2].x + 0.02, PAN.y + 0.01, TAP[2].z + 0.09)]; g.add(stream(tap, 0.12, clear.mat, 0.05));
  const gone = [v3(PAN.x1 + 0.24, PAN.y + 0.01, PZ), v3(PAN.x1 + 0.32, PAN.y - 0.06, PZ), v3(PAN.x1 + 0.37, 0.12, PZ)], bed = toRim(DRAIN, 0.22).map((p) => p.clone().setY(p.y + 0.004)); g.add(stream(gone, 0.05, out.mat, 0.045), ribbon(bed, 0.21, rest.mat), sink(DRAIN[2], 0.22, rest.mat, wayLength(bed)));
  TUBS.forEach((x, i) => g.add(stream([v3(x, 2.925, DECK.z0 + 0.4), v3(x, 2.87, DECK.z0 + 0.54), v3(x, 2.7, DECK.z0 + 0.68), v3(x, TUB.y + TUB.h - 0.2, DECK.z0 + 0.8)], 0.055, lion[i].mat, 0.045)));
  // Flüssigkeit im Kessel, in den Bottichen, in der Pfanne
  const still = (c: number) => { const q = streamMaterial(anims, c, 0.05, { streak: 0xffffff, amount: 0.16, fine: 0.5, rough: 0.18 }); q.set(999); return q.mat as THREE.MeshStandardMaterial; };
  const broth = still(LYE), kettlePool = pool(KR - 0.05, 0, v3(0, 0, 0), broth); g.add(kettlePool);
  const wet = still(0xa88a60), wets = TUBS.map((x) => { const o = pool(TUB.r * 0.88, 0, v3(0, 0, 0), wet); o.position.set(x, 0, TZ); g.add(o); return o; });
  const pan = still(CLEAR), W = (PAN.x1 - PAN.x0) / 2, D = (PAN.z1 - PAN.z0) / 2, panPool = sheet([[-W, -D], [W, -D], [W, D], [-W, D]].map(([x, z]): [number, number] => [x, z]), pan); panPool.position.set((PAN.x0 + PAN.x1) / 2, 0, PZ); g.add(panPool);
  const shine = new THREE.MeshStandardMaterial({ color: 0xf2e6c4, roughness: 0.12 }), bubbles = swarm(g, 34, (b) => b.blob(shine, v3(0, 0, 0), 0.045, 0.03, 0.045, tone(0xffffff), 1, 1, 0, 10, 6));
  // Kristallnadeln in Büscheln auf dem Pfannenboden, ein Haufen vor dem Räumer, der Berg auf dem Wagen
  const white = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, envMapIntensity: 0.9 }), needle = (b: Parameters<Parameters<typeof swarm>[2]>[0]) => { for (let k = 0; k < 5; k++) { const e = k * 1.26, l = 0.055 + 0.03 * hash01(k); b.beam(white, v3(0, 0, 0), v3(Math.cos(e) * 0.035 * (k ? 1 : 0), l, Math.sin(e) * 0.035 * (k ? 1 : 0)), 0.02, 0.02, shade(SALT, k, 0.05), { w1: 0.006, h1: 0.006, bevel: 0 }); } };
  const N = 210, spot = range(0, N - 1, N - 1).map((i) => v3(lerp(PAN.x0 + 0.05, PAN.x1 - 0.18, hash01(i * 3 + 5)), PAN.y, lerp(PAN.z0 + 0.05, PAN.z1 - 0.05, hash01(i * 3 + 6)))), field = swarm(g, N, needle), H = 70, heap = swarm(g, H, needle), B = 90, load = swarm(g, B, needle);
  const step = (t: number) => {
    const c = cycle(t, T), run = (q: typeof a, on: number, off: number, L = 99) => q.set(c < on ? -1 : Math.min(L, (c - on) * SP), c < off ? -1 : (c - off) * SP);
    run(down, lye[0] - 0.2, lye[1] - 0.2); run(a, lye[0], lye[1]); run(clear, 28.4, 35.4); run(out, 48, 54); run(rest, 48.6, 54.4); lion.forEach((q, i) => q.set(c < 44 + i * 0.5 ? -1 : (c - 44 - i * 0.5) * 2, c < SHUT + i * 0.5 ? -1 : (c - SHUT - i * 0.5) * 2));
    kettlePool.position.set(K.x, kettle(t), K.z); broth.color.set(LYE).lerp(tone(0xe2bf68), track(c, [[10, 0], [27, 1], [36, 1], [37, 0.15], [44, 0]]));
    wets.forEach((o, i) => { o.position.y = TUB.y + TUB.h - 0.25 + 0.13 * track(c, [[0.6, 1], [9, 0], [45 + i, 0], [61 + i, 1]]); });
    const y = water(t); panPool.position.y = y; panPool.visible = y > PAN.y;
    const v = boil(t); for (let i = 0; i < 34; i++) { const life = 0.6 + hash01(i) * 0.6, q = cycle(t + i * 0.37, life) / life, n = Math.floor((t + i * 0.37) / life), e = hash01(n * 3 + i * 17) * TAU, d = Math.sqrt(hash01(n * 7 + i * 5)) * (KR - 0.13); if (v < 0.02 || hash01(i + 9) > v) bubbles.hide(i); else bubbles.put(i, v3(K.x + Math.cos(e) * d, kettle(t) - 0.006, K.z + Math.sin(e) * d), undefined, Math.sin(q * Math.PI) * (0.5 + 0.9 * hash01(i + 3))); } bubbles.done();
    // Nadeln wachsen nacheinander; was der Räumer erreicht, wandert in den Haufen vor ihm
    const w = grown(t), x = rake(t), sweeping = c >= 55 && c < 64, after = c >= 63; let taken = 0;
    spot.forEach((p, i) => { const s = clamp(w * 1.5 - hash01(i * 7) * 0.5, 0, 1); if (after || (sweeping && p.x > x - 0.02)) { taken++; field.hide(i); } else if (s < 0.02) field.hide(i); else field.put(i, p, new THREE.Euler((hash01(i) - 0.5) * 0.7, i, (hash01(i + 40) - 0.5) * 0.7), s * (0.9 + 0.7 * hash01(i + 80))); }); field.done();
    const pile = sweeping ? clamp((taken / N) * 1.6, 0, 1) * (1 - clamp((c - 60.2) / 2.2, 0, 1)) : 0, ramp = clamp((PAN.x0 - x + 0.1) / 0.24, 0, 1) * 0.12;
    for (let i = 0; i < H; i++) { if (hash01(i * 5) > pile) { heap.hide(i); continue; } const u = hash01(i * 3 + 1), z = (hash01(i * 3 + 2) - 0.5) * (D * 2 - 0.12); heap.put(i, v3(x - 0.05 - u * 0.2, PAN.y + ramp + (1 - u) * 0.1 * hash01(i + 11), PZ + z), new THREE.Euler(i, i * 2, 0.6), 1.35); } heap.done();
    const got = c >= 58.6 && c < 72 ? clamp((c - 58.8) / 3.8, 0, 1) : 0; for (let i = 0; i < B; i++) { if ((i + 0.5) / B > got) { load.hide(i); continue; } const e = hash01(i * 3) * TAU, d = Math.sqrt(hash01(i * 3 + 1)) * 0.3, lay = (i / B) * 0.16; load.put(i, v3(TRACK + Math.cos(e) * d, 0.05 + TRUCK.bed + 0.05 + lay + 0.07 * (1 - d / 0.3) * got, cart(t) + Math.sin(e) * d * 1.15), new THREE.Euler(i, i * 2, i * 0.7), 1.5); } load.done();
  };
  step(0); anims.push(step);
  pour(g, anims, [LIP.clone().add(v3(0.04, 0.03, 0)), END.clone().add(v3(0.02, 0.03, 0)), v3(TRACK + 0.2, 0.05 + TRUCK.bed + 0.2, PZ)], { n: 150, size: 0.03, tones: [SALT, 0xeee8d6, 0xffffff], time: 0.7, during: 3.9, width: 0.62, seed: 20300, age: (t) => { const c = cycle(t, T); return c < 58.4 ? -1 : c - 58.4; }, mat: new THREE.MeshStandardMaterial({ roughness: 0.35, flatShading: true }) });
}

/** Salpetersiederei fürs Spiel. */
export function buildSalpetersiederei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  flow(g, anims);
  embers(g, anims, v3(K.x, 0.08, K.z + 0.1), 0.95, 0.95, 20310);
  addSoftSmoke(g, daylight, anims, v3(K.x, KTOP, K.z), { opacity: 0.45, size: 0.8, height: 1.5, tone: 0.95 });
  addSoftSmoke(g, daylight, anims, v3(K.x, HOOD.y + HOOD.h + 0.2, K.z), { opacity: 0.42, size: 0.8, height: 2.4, tone: 0.95 });
  return g;
}
