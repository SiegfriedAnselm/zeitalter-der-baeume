// Lagerhaus, Ausbaustufen 2–5 (s_warehouse). Immer dasselbe Bild: ein breiter, vorn offener Speicher, in dem man auf einen Blick sieht, wie voll er ist
// (links Holz, dann Krüge, in der Mitte Säcke, dann Ziegel, rechts Steinblöcke), davor der Kran, links die große Waage, das Zeichen ist der bemalte Krug.
// Der Ablauf ist geschlossen: Der Kran hebt eine Trage mit Krügen vom Wagen auf die Laderampe, sie gleitet auf Schienen in die Halle; danach geht sie denselben Weg hinaus.
// 2 Magazin mit roten Säulen (Vorbild Knossos), 3 Säulenspeicher aus Marmor (Vorbild Piräus), 4 Kornhaus mit Spitzbögen, 5 Handelshaus mit Bogenhalle. Meter, Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import * as B from './bronze';
import { cycle, track } from './fliessen';
import { FLOOR, house, light, lightFire, pier, roundPlaza, tower, way, type House } from './haus-stufen';
import { roundel } from './heilerhuette-stufen';
import { hash01 } from './kit';
import { stoneOf } from './krieger-stufen';
import { stocked } from './lager';
import { bedOf, dray, logRack } from './lager-stufen';
import { BLUE as REN_BLUE, GOLD as REN_GOLD, tone } from './renaissance';
import { craneFoot, craneHook, craneParts, placed, type CraneMove } from './steinlager-stufen';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, ROPE, yard } from './urzeit';

const { lerp } = THREE.MathUtils;

/** Bauweise der Stufe (Epoche): Stufe 2 dieses Gebäudes kommt in der Bronzezeit. */
const style = (tier: number) => tier + 1;
interface Plan { R: number; z: number; o: House; /** Oberkante der Ware über dem Boden der Halle. */ top: number; crane: number; tower?: { at: V; r: number; H: number } }
/** Maße je Stufe 2–5; der Platz auf der Karte wächst mit (`grow` in `src/data/map.ts`). */
const Q: Plan[] = [
  { R: 6.2, z: -1.35, o: { w: 9.0, d: 4.5, H: 3.75, up: 2.5, bays: 5, porch: 3.1, seed: 43100, blind: true, doors: [] }, top: 2.0, crane: 1.1 },
  { R: 6.5, z: -1.5, o: { w: 9.3, d: 4.6, H: 4.5, rise: 1.3, bays: 5, porch: 3.2, seed: 43200, blind: true, doors: [] }, top: 2.9, crane: 1.14 },
  { R: 6.8, z: -1.45, o: { w: 9.1, d: 4.9, H: 3.6, up: 2.2, bays: 5, porch: 3.3, arch: 0.84, seed: 43300, blind: true, doors: [] }, top: 2.75, crane: 1.18, tower: { at: v3(4.75, 0, -3.0), r: 1.1, H: 6.9 } },
  { R: 7.1, z: -1.55, o: { w: 9.6, d: 5.1, H: 3.7, up: 2.6, bays: 5, porch: 3.4, arch: 0.84, seed: 43400, blind: true, doors: [] }, top: 2.85, crane: 1.22, tower: { at: v3(5.0, 0, -3.15), r: 1.1, H: 7.8 } },
];
const q = (tier: number) => Q[tier - 2];
const FRONT = (tier: number) => q(tier).z + q(tier).o.d / 2;

// ── Ablauf ──────────────────────────────────────────

/** Trage: Halbmaß, Höhe der Bohlen; `HANG` = Haken über der Unterseite. Rampe: Tiefe vor der Halle. */
const TRAY = { e: 0.5, h: 0.1 }, HANG = 1.5, RAIL = 0.06, DOCK = 1.5;
const T = 46, TO_DOCK = -1.9, TO_CART = TO_DOCK + Math.PI / 2;
const cartY = (tier: number) => bedOf(style(tier)) + 0.07, dockY = (tier: number) => FLOOR[style(tier)] + RAIL;
const turnAt = (t: number) => track(cycle(t, T), [[5.4, TO_CART], [11, TO_DOCK], [35, TO_DOCK], [40.6, TO_CART]]);
/** 0 = Trage steht auf dem Wagen, 1 = auf den Schienen der Halle. */
const slideAt = (t: number) => track(cycle(t, T), [[18, 0], [21.6, 1], [24.8, 1], [28.4, 0]]);
interface Crane { mv: CraneMove; K: V; cart: V; dock: V }
const cranes: Record<number, Crane> = {};
/** Kran samt Wegen: Wo der Haken unten ist, stehen Wagen und Rampe; der Fuß folgt daraus. */
function crane(tier: number): Crane {
  if (cranes[tier]) return cranes[tier];
  const n = style(tier), s = q(tier).crane, low = (Math.min(cartY(tier), dockY(tier)) + HANG) / s, mv: CraneMove = { lift: () => 0, turn: turnAt, low, load: sling(tier) };
  // Hub, bei dem der Haken in der Höhe `y` hängt
  const liftFor = (y: number) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (craneHook(n, { ...mv, lift: () => m }, 0).y * s < y) a = m; else b = m; } return (a + b) / 2; };
  const atCart = liftFor(cartY(tier) + HANG), atDock = liftFor(dockY(tier) + HANG), away = Math.min(1, atDock + 0.5);
  mv.lift = (t) => track(cycle(t, T), [[1.5, atCart], [5.8, 1], [10.6, 1], [15, atDock], [16, atDock], [18, away], [28.4, away], [30.4, atDock], [31.4, atDock], [35.4, 1], [40.2, 1], [44.6, atCart]]);
  const d = craneHook(n, mv, 15.5).multiplyScalar(s), c = craneHook(n, mv, 0).multiplyScalar(s), dock = v3(0, dockY(tier), FRONT(tier) + DOCK - 0.68), K = v3(-d.x, 0, dock.z - d.z);
  return (cranes[tier] = { mv, K, dock, cart: v3(K.x + c.x, cartY(tier), K.z + c.z) });
}
/** Vier Seile am Haken tragen einen Rahmen, der die Trage an den Ecken fasst. */
const sling = (tier: number) => ({ b, t, a, M, S, x, far }: Kits) => {
  const n = style(tier), s = 1 / q(tier).crane, met = n < 5 ? a.m.bronze : n === 5 ? M.m.iron : S.r.brass, c = new THREE.Color(n < 5 ? B.BRONZE : n === 5 ? 0x7a7f85 : REN_GOLD), e = TRAY.e + 0.035, y = -HANG + 0.34;
  b.within(new THREE.Matrix4().makeScale(s, s, s), () => {
    b.blob(met, v3(0, 0, 0), 0.075, 0.075, 0.075, c, 1, 1, 0, far ? 6 : 10, far ? 4 : 7);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.tube(t.m.rope, [v3(0, 0, 0), v3(sx * e, y, sz * e)], [far ? 0.03 : 0.018], new THREE.Color(ROPE), 5); b.block(met, sx * e, y - 0.14, sz * e, 0.05, 0.34, 0.05, c, 'y', 0.1); }
    for (const f of [-1, 1]) { b.block(x.m.wood, f * e, y, 0, 0.06, 0.07, e * 2 - 0.05, shade(0xa87a4c, f), 'z', 0.1); b.block(x.m.wood, 0, y, f * e, e * 2 - 0.05, 0.07, 0.06, shade(0xa87a4c, f + 3), 'x', 0.1); }
  });
};
const inside = (tier: number) => q(tier).z + q(tier).o.d / 2 - q(tier).o.porch! + 1.75;
function trayPose(tier: number, time: number): { p: V; yaw: number } {
  const t = cycle(time, T), { mv, K, dock, cart } = crane(tier);
  if (t < 1.5 || t >= 44.6) return { p: cart.clone(), yaw: Math.PI / 2 };
  if (t > 15 && t < 31.4) return { p: dock.clone().setZ(lerp(dock.z, inside(tier), slideAt(t))), yaw: 0 };
  const h = craneHook(style(tier), mv, t).multiplyScalar(q(tier).crane).add(K); return { p: h.setY(h.y - HANG), yaw: turnAt(t) - TO_DOCK };
}
/** Krug des Lagers, Muster je Epoche. */
function jar(k: Kits, n: number, at: V, h: number, seed: number) {
  const { b, x, far } = k, ground = n === 6 ? tone(0xf8f2e4) : new THREE.Color([0xf0dcb0, 0xd08850, 0xe6bc84][seed % 3]), band = n === 6 ? tone(REN_BLUE) : new THREE.Color([B.RED, 0x3a2c28, B.BLUE][seed % 3]);
  const P: Array<[number, number]> = far ? [[0.16, 0], [0.33, 0.52], [0.18, 1], [0.001, 0.96]] : [[0.001, 0], [0.17, 0], [0.26, 0.2], [0.325, 0.42], [0.335, 0.56], [0.3, 0.72], [0.18, 0.86], [0.17, 0.93], [0.22, 0.98], [0.2, 1], [0.14, 0.97], [0.001, 0.9]];
  b.within(frame(at, seed), () => { b.lathe(x.m.stone, P.map(([r, y]) => [r * h, y * h]), far ? 6 : 14, (_a, i) => ((far ? i === 1 : i === 3 || i === 5) ? band : i > 9 ? new THREE.Color(0x6a4a34) : ground)); if (!far) for (const s of [-1, 1]) b.tube(x.m.stone, [v3(s * 0.2 * h, 0.9 * h, 0), v3(s * 0.33 * h, 0.86 * h, 0), v3(s * 0.31 * h, 0.7 * h, 0)], [0.028 * h], ground, 5); });
}
type Part = NonNullable<StageSpec['moving']>[number];
function moving(tier: number): Part[] {
  const n = style(tier), { mv, K, cart } = crane(tier), W = SCALE(tier), swing = (t: number) => 0.13 * Math.sin(t * 0.55) + 0.03 * Math.sin(t * 1.7), arm = 0.98;
  return [
    ...placed(craneParts(n, mv), K, q(tier).crane),
    { name: 'trage', at: cart, move: (o, t) => { const g = trayPose(tier, t); o.position.copy(g.p).sub(cart); o.rotation.y = g.yaw; }, build: (k) => {
      const { b, x, t, far } = k, e = TRAY.e, N = far ? 1 : 5; for (let i = 0; i < N; i++) b.block(x.m.wood, lerp(-e, e, (i + 0.5) / N), TRAY.h / 2, 0, (e * 2) / N - 0.012, TRAY.h, e * 2, shade(0xc79a62, i), 'z', 0.08);
      for (const s of [-1, 1]) for (const [y, h] of [[0.3, 0.08]]) { b.block(x.m.wood, s * (e - 0.03), y, 0, 0.05, h, e * 2, shade(0xa87a4c, s), 'z', 0.1); b.block(x.m.wood, 0, y, s * (e - 0.03), e * 2 - 0.12, h, 0.05, shade(0xa87a4c, s + 3), 'x', 0.1); for (const f of [-1, 1]) b.block(x.m.wood, s * (e - 0.03), 0.21, f * (e - 0.03), 0.07, 0.26, 0.07, shade(0x8a6340, s + f), 'y', 0.1); }
      for (const [i, [sx, sz]] of [[-1, -1], [1, -1], [-1, 1], [1, 1]].entries()) jar(k, n, v3(sx * 0.215, TRAY.h, sz * 0.215), 0.6 + (i % 2) * 0.05, i + 1); if (!far) t.tube(t.m.rope, range(0, TAU, 20).slice(0, -1).map((a) => pol(a, 0.435, 0.42)), 0.013, v3(0, 1, 0), new THREE.Color(ROPE), { sides: 4, closed: true });
    } },
    // Waage: Balken wippt, die Schalen hängen senkrecht daran
    { name: 'waage', at: W.clone().setY(2.3), move: (o, t) => { o.rotation.z = swing(t); }, build: ({ b, x, a, M, S }) => { const met = n < 5 ? a.m.bronze : n === 5 ? M.m.iron : S.r.brass, c = new THREE.Color(n < 5 ? B.BRONZE : n === 5 ? 0x7a7f85 : REN_GOLD); for (const s of [-1, 1]) { b.beam(x.m.wood, v3(0, 0.03, 0.09), v3(s * arm, 0, 0.09), 0.08, 0.14, shade(0xa06a40, s), { bevel: 0.15, h1: 0.08 }); b.block(met, s * arm, 0, 0.09, 0.06, 0.13, 0.12, c, 'y', 0.1); } b.block(met, 0, 0.03, 0.06, 0.16, 0.22, 0.2, c, 'y', 0.15); b.beam(met, v3(0, 0.12, 0.09), v3(0, 0.42, 0.09), 0.05, 0.03, c, { bevel: 0, w1: 0.01 }); } },
    ...[-1, 1].map((s, i): Part => ({ name: `schale${i}`, at: W.clone().add(v3(s * arm, 2.3, 0.09)), move: (o, t) => { const a = swing(t); o.position.set(s * arm * (Math.cos(a) - 1), s * arm * Math.sin(a), 0); }, build: (k) => {
      const { b, a, S, M, x, far } = k, met = n < 5 ? a.m.bronze : n === 5 ? M.m.iron : S.r.brass, c = new THREE.Color(n < 5 ? 0xd09a50 : n === 5 ? 0x8d9298 : REN_GOLD), y = -1.42; for (let j = 0; j < 3; j++) b.beam(met, v3(0, 0, 0), pol((j / 3) * TAU + 0.5, 0.37, y + 0.06), far ? 0.024 : 0.014, far ? 0.024 : 0.014, c, { bevel: 0 });
      b.lathe(met, [[0.001, y - 0.06], [0.25, y - 0.03], [0.39, y + 0.07], [0.37, y + 0.08], [0.24, y], [0.001, y - 0.02]], far ? 10 : 24, () => c); if (s < 0) sack(k, v3(0, y + 0.17, 0), 0.29, 0.2, 0.21, 5); else for (const [r, yy] of [[0.17, 0], [0.13, 0.14], [0.09, 0.26]] as const) b.lathe(stoneOf(k, n).mat, [[r, y + yy], [r, y + yy + 0.13], [0.001, y + yy + 0.13]], far ? 7 : 14, () => shade(0xb9b0a4, r * 50, 0.08));
      b.blob(x.m.wood, v3(0, 0, 0), 0.03, 0.03, 0.03, c, 1, 1, 0, 6, 4);
    } })),
  ];
}
const SCALE = (tier: number) => v3(-2.75 - (tier - 2) * 0.12, 0, FRONT(tier) + 1.75);

// ── Ware ────────────────────────────────────────────

/** Getreidesack, liegt quer; Ursprung = Mitte. */
function sack(k: Kits, at: V, rx: number, ry: number, rz: number, seed: number) {
  const { b, t, far } = k, c = shade([0xf0dcae, 0xe2c48c, 0xf6e8c8, 0xd8b67c][seed % 4], seed, 0.06); b.blob(t.m.hide, at, rx, ry, rz, c, seed, 0.55, far ? 0 : 0.03, far ? 6 : 14, far ? 4 : 9);
  if (!far) { b.blob(t.m.hide, at.clone().add(v3(0.0, ry * 0.15, rz * 0.98)), rx * 0.2, ry * 0.32, 0.06, c, seed, 1, 0.05, 7, 5); b.blob(t.m.rope, at.clone().add(v3(0, ry * 0.15, rz * 0.95)), rx * 0.17, ry * 0.24, 0.025, new THREE.Color(0x9a6a40), seed, 1, 0, 7, 4); }
}
/** Kammer i (0–4): Breite, Boden, vorn und hinten im Hof. */
function bay(tier: number, i: number) {
  const { o, z } = q(tier), n = style(tier), bw = o.w / o.bays, zf = z + o.d / 2, x0 = -o.w / 2 + i * bw + (i === 0 ? 0.4 : 0.16), x1 = -o.w / 2 + (i + 1) * bw - (i === 4 ? 0.4 : 0.16);
  return { x0, x1, y: FLOOR[n] + 0.012, z0: zf - o.porch! + 0.08, z1: zf - (n === 3 ? 0.62 : 0.68) };
}
const stock = (tier: number) => (k: Kits, fill: number) => {
  if (!fill) return;
  const { b, x, far } = k, n = style(tier), H = q(tier).top, { mat, c } = stoneOf(k, n);
  // Holz
  const w = bay(tier, 0); logRack(k, { ...w, h: H }, far ? 0.24 : 0.15, 43500, 0.45, fill);
  // Krüge auf drei Etagen
  const j = bay(tier, 1), L = levels(tier), cols = far ? 2 : 3, per = far ? 1 : 2; let left = stocked(L.length * cols * per, fill), s = 0;
  for (const [y, h] of L) for (let d = 0; d < per; d++) for (let i = 0; i < cols && left > 0; i++, left--) { s++; jar(k, n, v3(lerp(j.x0, j.x1, (i + 0.5) / cols), j.y + y, j.z1 - 0.32 - d * 0.6), h * (0.9 + hash01(s) * 0.1), s); }
  // Säcke hinten in der Mitte, davor bleibt Platz für die Trage
  const m = bay(tier, 2), rows = Math.floor(H / 0.27), sc = far ? 2 : 3; let bags = stocked(rows * sc, fill); for (let r = 0; r < rows; r++) for (let i = 0; i < sc && bags > 0; i++, bags--) sack(k, v3(lerp(m.x0, m.x1, (i + 0.5) / sc) + (r % 2 ? 0.05 : -0.05), m.y + 0.15 + r * 0.265, m.z0 + 0.42 + (hash01(r * 5 + i) - 0.5) * 0.1), (m.x1 - m.x0) / sc / 2 + 0.03, 0.155, 0.4, 43600 + r * 7 + i);
  // Ziegel im Verband, dahinter der volle Stapel
  const z = bay(tier, 3), bh = far ? 0.3 : 0.15, br = Math.floor(H / bh), full = (br * fill), W = z.x1 - z.x0, bn = far ? 2 : 5; for (let r = 0; r < Math.ceil(full - 0.01); r++) { const cut = r + 1 > full ? full - r : 1, off = r % 2 ? 0.5 : 0; for (let i = 0; i < bn; i++) if ((i + 1) / bn <= cut + 0.01) { const w0 = W / (bn + 0.5), px = z.x0 + (i + 0.5 + off) * w0; b.block(x.m.stone, px, z.y + (r + 0.5) * bh, z.z1 - 0.2, w0 - 0.014, bh - 0.012, 0.4, shade([0xc8643c, 0xd9794a, 0xb8542f][(r + i * 2) % 3], r * 9 + i, 0.08), 'x', 0.06); } }
  const solid = Math.floor(full) * bh; if (solid > 0.05) b.block(x.m.stone, (z.x0 + z.x1) / 2, z.y + solid / 2, (z.z0 + z.z1 - 0.42) / 2, W - 0.08, solid - 0.02, z.z1 - 0.42 - z.z0, new THREE.Color(0xb8593a), 'x', 0);
  // Steinblöcke, nach oben schmaler
  const g = bay(tier, 4), sh = far ? 0.62 : 0.42, sr = Math.floor((H - 0.1) / sh), sn = 2; let blocks = stocked(sr * sn, fill); for (let r = 0; r < sr; r++) for (let i = 0; i < sn && blocks > 0; i++, blocks--) { const w0 = (g.x1 - g.x0) / sn, px = g.x0 + (i + 0.5) * w0 + (r % 2 ? 0.02 : -0.02); b.block(mat, px, g.y + (r + 0.5) * sh, (g.z0 + g.z1) / 2 + (r % 2) * -0.06, w0 - 0.05, sh - 0.02, g.z1 - g.z0 - 0.1, n === 3 ? pick(B.STONE_TONES, r * 3 + i) : n === 4 ? c(r * 3 + i + 7) : shade([0xa9a49a, 0xc4b089, 0xb7b2a8][(r + i) % 3], r * 3 + i, 0.06), 'x', 0.05); }
};
/** Etagen des Krugregals: Höhe und Größe der Krüge. */
const levels = (tier: number): Array<[number, number]> => { const H = q(tier).top; return tier === 2 ? [[0, 0.92], [1.05, 0.84]] : [[0, 0.98], [1.1, 0.8], [2.02, H - 2.08]]; };

// ── Haus und Hof ────────────────────────────────────

function hall(k: Kits, tier: number) {
  const { z, o, tower: tw } = q(tier), n = style(tier), { b, x, far } = k, { mat, c } = stoneOf(k, n), zf = FRONT(tier), y = FLOOR[n], bw = o.w / o.bays;
  b.within(frame(v3(0, 0, z)), () => {
    house(k, n, o);
    const sy = [0, 0, 0, o.H - 0.32, o.H + 0.92, o.H + 1.12, o.H + 1.3][n], sz = [0, 0, 0, o.d / 2 + 0.17, o.d / 2 + 0.62, o.d / 2 + 0.05, o.d / 2 + 0.1][n], r = 0.56;
    if (n === 4) b.slab(mat, -0.34, 0.34, o.H + 0.2, o.H + 0.62, sz - 0.42, sz - 0.02, c(5), { bev: 0.02 });
    b.within(frame(v3(0, sy, sz)), () => roundel(k, n, r, n === 5 ? 0xb5392f : B.OCHRE, () => { k.b.within(frame(v3(0, -r * 0.62, 0.03)).multiply(new THREE.Matrix4().makeScale(1, 1, 0.55)), () => jar(k, 6, v3(0, 0, 0), r * 1.24, 1)); }));
  });
  // Regal der Krüge und halbhohe Trennwände stehen auch leer da
  const j = bay(tier, 1); for (const [i, [h]] of levels(tier).entries()) if (i) { b.block(x.m.wood, (j.x0 + j.x1) / 2, j.y + h - 0.035, j.z1 - 0.62, j.x1 - j.x0 + 0.02, 0.06, 1.25, shade(0xc79a62, i), 'x', 0.04); }
  for (const s of [j.x0 - 0.02, j.x1 + 0.02]) for (const zz of [j.z1 - 0.06, j.z1 - 1.2]) b.block(x.m.wood, s, j.y + q(tier).top / 2, zz, 0.07, q(tier).top, 0.09, shade(0xa87a4c, s + zz), 'y', 0.1);
  for (const i of [3, 4]) { const px = -o.w / 2 + i * bw; b.slab(mat, px - 0.09, px + 0.09, y, y + q(tier).top * 0.5, zf - o.porch! + 0.06, zf - 0.72, c(i), { bev: 0.02 }); }
  if (tw) b.within(frame(tw.at), () => tower(k, n, { r: tw.r, H: tw.H, seed: 43700 }));
  // Laderampe mit Schienen bis in die Halle, Stufen an der linken Seite
  const W = 1.05, z1 = zf + DOCK, e = inside(tier) - TRAY.e - 0.12, sides = far ? 1 : 3; for (let i = 0; i < sides; i++) b.slab(mat, lerp(-W, W, i / sides) + 0.004, lerp(-W, W, (i + 1) / sides) - 0.004, -0.02, y + 0.014, zf - 0.06, z1, c(20 + i), { bev: 0.03 });
  for (const s of [-1, 1]) b.block(x.m.wood, s * 0.33, y + 0.036, (e + z1 - 0.1) / 2, 0.1, 0.048, z1 - 0.1 - e, shade(0x9a6f48, s), 'z', 0.1); b.block(x.m.wood, 0, y + 0.09, z1 - 0.07, 0.96, 0.15, 0.09, shade(0x8a6340, 4), 'x', 0.1);
  b.slab(mat, -W - 0.42, -W, -0.02, y * 0.55, zf + 0.35, z1 - 0.1, c(26), { bev: 0.03 });
}
/** Fass mit Reifen (ab der Burgzeit) oder großer Vorratskrug. */
function cask(k: Kits, n: number, at: V, h: number, seed: number) {
  const { b, x, M, S, far } = k; if (n < 5) { jar(k, n, at, h * 1.25, seed); return; }
  const r = h * 0.36, P = (e: number): [number, number] => [r * (0.8 + 0.2 * Math.sin(e * Math.PI)), h * e], met = n === 6 ? S.r.brass : M.m.iron, mc = new THREE.Color(n === 6 ? REN_GOLD : 0x77726e);
  b.within(frame(at, seed), () => { b.lathe(x.m.wood, [[r * 0.74, 0], ...range(0, 1, far ? 2 : 6).map(P), [r * 0.72, h], [r * 0.7, h * 0.95], [0.001, h * 0.95]], far ? 8 : 18, (a) => shade(0xb98452, Math.floor(a * 3), 0.12)); if (!far) for (const e of [0.1, 0.3, 0.7, 0.9]) { const [q0] = P(e); b.lathe(met, [[q0 - 0.01, h * e - 0.03], [q0 + 0.012, h * e - 0.028], [q0 + 0.012, h * e + 0.028], [q0 - 0.01, h * e + 0.03]], 18, () => mc); } });
}
function court(k: Kits, tier: number) {
  const { t, b, x, a, M, S, far } = k, n = style(tier), { R } = q(tier), { mat, c } = stoneOf(k, n), { K, cart } = crane(tier), zf = FRONT(tier), rim = (p: number) => R - 0.1 + 0.06 * Math.sin(p * 3 + 1) + (soft(Math.cos(p) * 3 + 10, Math.sin(p) * 3 + 10, 311) - 0.5) * 0.12, C = v3(0, 0, zf + 2.7), r = Math.min(2.75, R - C.z - 0.35);
  yard(t, R, rim); dressYard(t, R, rim, 40, 60, (px, pz) => Math.hypot(px, pz) > R - 0.5 && pz > 0.5 && Math.abs(px - 0.6) > 1.6);
  roundPlaza(k, n, C, 0.9, r, 44000 + tier); way(k, n, -0.9, 0.9, C.z + r * 0.97, R - 0.35, 44020);
  b.within(frame(K).multiply(new THREE.Matrix4().makeScale(q(tier).crane, q(tier).crane, q(tier).crane)), () => craneFoot(k, n));
  b.within(frame(v3(cart.x, 0.05, cart.z), Math.PI / 2), () => dray(k, n, 44030));
  // Ständer der Waage
  const W = SCALE(tier), met = n < 5 ? a.m.bronze : n === 5 ? M.m.iron : S.r.brass, mc = new THREE.Color(n < 5 ? B.BRONZE : n === 5 ? 0x7a7f85 : REN_GOLD), post = new THREE.Color([0, 0, 0, B.RED, 0xb98452, 0x8f6440, 0x7a4a34][n]);
  b.within(frame(W), () => { b.slab(mat, -0.42, 0.42, 0, 0.14, -0.42, 0.42, c(31), { bev: 0.03 }); b.slab(mat, -0.27, 0.27, 0.14, 0.34, -0.27, 0.27, c(32), { bev: 0.03 }); b.block(x.m.wood, 0, 1.4, 0, 0.15, 2.14, 0.13, post, 'y', 0.15); b.block(met, 0, 2.3, 0.05, 0.07, 0.07, 0.26, mc, 'z', 0.1); b.blob(met, v3(0, 2.6, 0), 0.09, 0.12, 0.09, mc, 1, 1, 0, far ? 6 : 12, far ? 4 : 8); });
  // Zähltisch mit Rollen und Rechensteinen
  b.within(frame(v3(W.x - 1.35, 0, W.z + 0.1), 0.5), () => { for (const s of [-1, 1]) b.slab(mat, s * 0.4 - 0.08, s * 0.4 + 0.08, 0, 0.7, -0.24, 0.24, c(35 + s), { bev: 0.02 }); b.block(x.m.wood, 0, 0.74, 0, 1.15, 0.08, 0.62, shade(0xb98d5e, 3), 'x', 0.08); if (far) return; b.block(x.m.stone, -0.22, 0.79, 0.04, 0.42, 0.02, 0.32, new THREE.Color(0xf6e8c4), 'x', 0); for (let i = 0; i < 4; i++) b.block(x.m.stone, -0.22, 0.802, -0.06 + i * 0.065, 0.3 - (i % 2) * 0.08, 0.005, 0.014, new THREE.Color(0x6a4a34), 'x', 0); for (let i = 0; i < 9; i++) b.blob(x.m.stone, v3(0.18 + (i % 3) * 0.1, 0.8, -0.1 + Math.floor(i / 3) * 0.1), 0.032, 0.02, 0.032, new THREE.Color([0xc8503c, 0xf4ead6, 0x3f78b0][Math.floor(i / 3)]), i, 1, 0, 8, 5); });
  // Fässer und große Krüge neben dem Kran
  const J = v3(K.x + 1.75, 0, zf + 0.95); for (const [i, [dx, dz, h]] of ([[0, 0, 0.95], [0.66, 0.12, 0.85], [0.3, 0.62, 0.8], [0.98, 0.72, 0.72]] as const).slice(0, tier).entries()) cask(k, n, J.clone().add(v3(dx, 0, dz)), h, i + 1);
  LAMPS(tier).forEach((p, i) => light(k, n, p, 44060 + i * 5));
  const P = v3(-2.25, 0, R - 1.05), h = 1.5 + tier * 0.12; pier(k, n, P, h, 0.5, 44070, true); jar(k, n, P.setY(h), 0.8, 1);
}
const LAMPS = (tier: number) => [v3(-1.75, 0, FRONT(tier) + 0.85), v3(crane(tier).K.x + 0.75, 0, q(tier).R - 1.75)];

const build = (tier: number) => (k: Kits) => { court(k, tier); hall(k, tier); };
const spots = (tier: number): StageSpec['work'] => {
  const { R } = q(tier), { cart } = crane(tier), W = SCALE(tier), z = cart.z + 0.98, wz = W.z + 0.95;
  return [
    { at: [cart.x, z], face: Math.PI, job: 'schlägt die Krüge am Kran an', path: [[cart.x, R + 0.1], [cart.x, z]] },
    { at: [W.x, wz], face: Math.PI, job: 'wiegt das Getreide', path: [[-0.4, R + 0.1], [-0.6, wz + 0.75], [W.x, wz]] },
  ];
};
const stage = (tier: number): StageSpec => {
  const { z, o } = q(tier), n = style(tier);
  return { key: `lagerhaus-${tier}`, distance: 60 + tier * 4, build: build(tier), stock: stock(tier), moving: moving(tier), work: spots(tier), fires: LAMPS(tier).map((p) => lightFire(n, p)),
    flags: [-1, 1].map((s) => ({ at: v3(s * (o.w / 2 - 0.05), 0, z + o.d / 2 + 0.55), top: 4.3 + tier * 0.45, len: 1.35, h: 0.62, dir: s as 1 | -1, color: s < 0 ? [0, 0, B.OCHRE, A.BLUE, 0xb5392f, REN_BLUE][tier] : 0xf0d9a0 })) };
};
export const LAGERHAUS_STUFEN: Stages = { 2: stage(2), 3: stage(3), 4: stage(4), 5: stage(5) };
