// Stahllager (Epoche 5, s_steelstore): runder Kranturm nach dem Vorbild des Alten Krans von Andernach, dazu eine lange, vorn offene Halle mit
// Schieferdach, in der die Stahlgebinde auf drei Stufen liegen. Ablauf: Der Wagen rollt mit einem Gebinde aus dem Packhaus, die drehbare
// Haube des Kranturms schwenkt herum, hebt das Gebinde vom Wagen und lässt es durch die Luke in den gemauerten Keller hinab; dort rutscht es
// auf zwei Balken zu den Stapeln, der leere Wagen rollt zurück. Füllstand: Gebinde auf den Stufen, im Keller und vor der Halle. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { FillStage } from '../../data/map';
import { landHole } from '../boden';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { AntikBin, antikMaterials, type AntikMaterials } from './antike';
import { antikModel, buildAntikYard, paving, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { DetailModel, keepOnly } from './detail';
import { spot } from './erz';
import { cord, IRON_DARK, piece, stretch } from './esse';
import { cycle, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones } from './kultur';
import { kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { stocked } from './lager';
import { BEAM, coneRoof, corbelRing, cornice, drum, gableRoof, IRONWORK, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, timberGable, timberWall, treeShield, wall, type Box } from './mittelalter';
import { bundle, CART, CART_WHEELS, cartWheel, flatCart, hofOf, room, SLATE } from './stahl';
import { barrel, frame, pick, pol, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 5.4, rim = (a: number) => 5.05 + 0.12 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 10101) - 0.5) * 0.4;
const HALL: Box = { x0: -4.75, x1: 1.75, z0: -4.1, z1: -2.35 }, EAVE = 3.15, RISE = 1.2, BAYS = 4, STEPS = [[-2.72, 0.16], [-3.2, 0.5], [-3.68, 0.86]];
const TW = v3(3.35, 0, -1.15), TR = (y: number) => 1.5 - 0.05 * y, TH = 3.75, REACH = 2.9, TOP = 5.95;
/** Winkel der Haube über dem Wagen und über der Luke. */
const A1 = -Math.PI / 4, A2 = 0.17, P1 = pol(A1, REACH, 0).add(TW), P2 = pol(A2, REACH, 0).add(TW);
const PACK: Box = { x0: -5.1, x1: -3.1, z0: P1.z - 1.0, z1: P1.z + 1.0 }, IN = -4.15, L = 1.5, BH = 0.345;
const LUKE = { hx: 0.98, hz: 0.55, h: 0.34, e: 0.28 };
/** Keller unter der Luke (gleiche Achsen wie die Luke): Raum, Boden, Balkenrutsche unter dem Kran. */
const ROOM = { x: 1.2, z0: -0.95, z1: 1.9, y: -1.6 }, SKID = (z: number) => ROOM.y + 0.34 - 0.12 * z, SLIDE = 1.5;
/** Rahmen der Luke. */
const DOWN = frame(P2.clone().setY(0), A2);
/** Punkt der Karte in Metern vor der Mitte der Luke (x längs, z nach vorn). */
const atLuke = (x: number, z: number): [number, number] => { const c = Math.cos(A2), n = Math.sin(A2), dx = x - P2.x, dz = z - P2.z; return [dx * c - dz * n, dx * n + dz * c]; };

// ── Ablauf ──────────────────────────────────────────
const T = 38;
const roll = (t: number) => track(cycle(t, T), [[2, IN], [8, P1.x], [16.5, P1.x], [22.5, IN]]);
const yaw = (t: number) => track(cycle(t, T), [[2.5, A2], [7.5, A1], [15, A1], [19.5, A2], [T, A2]]);
/** Unterkante des Gebindes am Haken. */
const low = (t: number) => track(cycle(t, T), [[7, 3.0], [10.3, CART.bed], [11.6, CART.bed], [15, 2.2], [19.5, 2.2], [25.2, SKID(0)], [26.4, SKID(0)], [31.5, 3.0]]);
const hung = (t: number) => { const c = cycle(t, T); return c > 11.2 && c < 25.6; };

// ── Teile ───────────────────────────────────────────
function buildHall(h: Hof) {
  const { M, a } = h, { b, m } = M, q = HALL, cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, W = q.x1 - q.x0, D = q.z1 - q.z0;
  onFace(b, q, 'back', 0, (w) => { wall(M, w, EAVE, range(-1, 1, 3).map((k) => ({ x: k * (w / 2 - 0.85), y: 1.9, w: 0.5, h: 0.75, kind: 'window' as const, arch: 'round' as const })), 61); cornice(M, w, EAVE - 0.16, 62); });
  for (const f of ['left', 'right'] as const) onFace(b, q, f, 0, (w) => { wall(M, w, EAVE, [], 63 + w); cornice(M, w, EAVE - 0.16, 64); b.within(frame(v3(0, EAVE, 0.02)), () => timberGable(M, w / 2, RISE, 65, false)); });
  // Innenseiten der Mauern
  const inn = (x0: number, z0: number, x1: number, z1: number) => b.quad(m.rubble, v3(x0, 0, z0), v3(x1, 0, z1), v3(x1, EAVE, z1), v3(x0, EAVE, z0), new THREE.Color(0xe6d8c0), 2.7);
  inn(q.x0 + 0.3, q.z0 + 0.3, q.x1 - 0.3, q.z0 + 0.3); inn(q.x0 + 0.3, q.z1, q.x0 + 0.3, q.z0 + 0.3); inn(q.x1 - 0.3, q.z0 + 0.3, q.x1 - 0.3, q.z1);
  for (const [x, s] of [[q.x0, -1], [q.x1, 1]]) { for (const sz of [-1, 1]) quoins(M, x, sz < 0 ? q.z0 : q.z1, s, sz, 0, EAVE - 0.16, 66 + s * 3 + sz); const xs = [x, x - s * 0.3].sort((p, r) => p - r); b.quad(m.stone, v3(xs[0], 0, q.z1), v3(xs[1], 0, q.z1), v3(xs[1], EAVE, q.z1), v3(xs[0], EAVE, q.z1), pick(QUOIN, 67 + s), 1.2); }
  // Ständer mit Kopfbändern auf Sockelsteinen
  for (let i = 1; i < BAYS; i++) { const x = lerp(q.x0 + 0.15, q.x1 - 0.15, i / BAYS); b.block(m.wood, x, EAVE / 2 + 0.1, q.z1 - 0.12, 0.22, EAVE - 0.2, 0.22, shade(BEAM, 68 + i), 'y', 0.12); b.block(m.stone, x, 0.12, q.z1 - 0.12, 0.4, 0.26, 0.4, pick(QUOIN, 69 + i), 'y', 0.1); for (const s of [-1, 1]) b.beam(m.wood, v3(x, EAVE - 0.75, q.z1 - 0.12), v3(x + s * 0.6, EAVE - 0.12, q.z1 - 0.12), 0.12, 0.13, shade(BEAM, 70 + i * 3 + s), { bevel: 0.1 }); if (!b.far) b.block(m.wood, x, EAVE - 0.05, cz, 0.16, 0.18, D - 0.3, shade(OAK, 72 + i), 'z', 0.1); }
  b.block(m.wood, cx, EAVE - 0.06, q.z1 - 0.12, W, 0.24, 0.24, shade(BEAM, 80), 'x', 0.1);
  // Stufen aus Eichenbohlen auf Steinsockeln
  for (const [i, [z, y]] of STEPS.entries()) { b.slab(m.stone, q.x0 + 0.3, q.x1 - 0.3, 0, y - 0.07, z - 0.26, z + 0.22, pick(QUOIN, 81 + i), { bev: 0.015, tile: 1.4 }); for (let k = 0; k < (b.far ? 1 : 3); k++) { const n = b.far ? 1 : 3; b.slab(m.wood, q.x0 + 0.3, q.x1 - 0.3, y - 0.07, y, z - 0.26 + (k / n) * 0.5 + 0.004, z - 0.26 + ((k + 1) / n) * 0.5 - 0.004, shade(OAK, 84 + k + i * 3, 0.09), { bev: 0.01 }); } }
  // Trennpfosten zwischen den Feldern
  for (let i = 0; i <= BAYS; i++) { const x = lerp(q.x0 + 0.34, q.x1 - 0.34, i / BAYS); for (const [z, y] of STEPS) b.block(m.iron, x, y + 0.36, z - 0.24, 0.06, 0.74, 0.06, new THREE.Color(IRONWORK), 'y', 0.1); }
  b.within(frame(v3(cx, 0, cz)), () => gableRoof(M, { L: W / 2 + 0.34, d: D / 2 + 0.06, y: EAVE, rise: RISE, over: 0.34, seed: 90, tones: SLATE, boards: [-1, 1], w: 0.24, e: 0.24 }));
  void a;
}
/** Runder Kranturm: steht fest, nur die Haube dreht sich. */
function buildTower(h: Hof) {
  const { M } = h, { b, m } = M;
  b.within(frame(TW), () => {
    arcStones(b, m.stone, { r0: 1.35, r1: 1.66, y0: -0.05, y1: 0.3, a0: 0, a1: TAU }, 0.62, (s) => pick(QUOIN, s), 100, { outer: true, bev: 0.04 });
    drum(M, TR, 0, TH, [{ a: 0.75, y: 1.5, w: 0.42, h: 0.8 }, { a: -1.9, y: 1.4, w: 0.42, h: 0.8 }, { a: 2.6, y: 2.3, w: 0.2, h: 0.7 }, { a: 1.7, y: 2.5, w: 0.2, h: 0.7 }], 7);
    corbelRing(M, TR(TH), 0.22, TH - 0.32, 0.3, 101);
    // Tür mit Eisenbändern
    b.within(frame(pol(-0.32, TR(1) + 0.11, 0.05), -0.32), () => { wall(M, 1.25, 2.3, [{ x: 0, y: 0, w: 0.86, h: 1.85, kind: 'door', arch: 'round', T: 0.2, color: 0x3a7a4a }], 102, { dry: true }); for (const s of [-1, 1]) b.quad(m.rubble, v3(s * 0.625, 0, s > 0 ? 0 : -0.5), v3(s * 0.625, 0, s > 0 ? -0.5 : 0), v3(s * 0.625, 2.3, s > 0 ? -0.5 : 0), v3(s * 0.625, 2.3, s > 0 ? 0 : -0.5), new THREE.Color(0xffffff), 2.7); b.slab(m.stone, -0.72, 0.72, 2.3, 2.42, -0.5, 0.08, pick(QUOIN, 103), { bev: 0.03, under: true }); });
    b.within(frame(pol(-0.78, TR(2.2) + 0.02, 2.55), -0.78), () => treeShield(M, 0.66, 0x2d5f9e, 104));
    b.lathe(m.stone, [[TR(TH) + 0.2, TH + 0.1], [0.001, TH + 0.12]], b.far ? 10 : 28, () => pick(QUOIN, 105));
  });
}
/** Haube mit Ausleger, Ursprung = Turmmitte am Boden, Ausleger nach +Z. */
const cap = (h: Hof) => {
  const { M } = h, { b, m } = M, y0 = TH + 0.14, y1 = 4.62, r = 1.34, n = b.far ? 10 : 30, wd = (s: number) => shade(OAK, 110 + s, 0.09);
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; b.within(frame(pol(a, r, 0), a), () => b.slab(m.wood, (-Math.PI * r) / n + 0.004, (Math.PI * r) / n - 0.004, y0, y1, -0.05, 0.02, wd(i), { bev: 0.01, tile: 0.9 })); }
  for (const y of [y0 + 0.06, y1 - 0.08]) for (let i = 0; i < n; i++) b.beam(m.wood, pol((i / n) * TAU, r + 0.05, y), pol(((i + 1) / n) * TAU, r + 0.05, y), 0.09, 0.12, shade(OAK_DARK, 112 + i), { bevel: 0, ends: false });
  b.within(frame(v3(0, y1, 0)), () => coneRoof(M, 1.56, 2.35, 115, SLATE));
  b.beam(m.iron, v3(0, y1 + 2.3, 0), v3(0, y1 + 2.95, 0), 0.05, 0.05, new THREE.Color(IRON_DARK), { bevel: 0 }); b.blob(b.far ? m.wood : m.gold, v3(0, y1 + 2.42, 0), 0.12, 0.12, 0.12, new THREE.Color(0xf0c050), 1, 1, 0, b.far ? 6 : 14, b.far ? 4 : 9);
  // Ausleger: Doppelbalken, Streben, Rolle, Zugband zur Dachspitze
  const p = v3(0, 4.05, -0.4), q = v3(0, TOP + 0.02, REACH + 0.05);
  for (const s of [-1, 1]) { b.beam(m.wood, p.clone().setX(s * 0.17), q.clone().setX(s * 0.1), 0.13, 0.2, shade(OAK_DARK, 120 + s), { bevel: 0.1 }); b.beam(m.wood, v3(s * 0.4, 4.0, 1.3), v3(s * 0.12, 5.2, 1.95), 0.11, 0.13, wd(40 + s), { bevel: 0.1 }); }
  for (const k of [0.45, 0.65, 0.84]) b.block(m.wood, 0, lerp(p.y, q.y, k), lerp(p.z, q.z, k), 0.36, 0.09, 0.12, wd(43 + k * 10), 'x', 0.1);
  b.within(frame(v3(0, TOP, REACH - 0.1), 0, 0, Math.PI / 2), () => b.lathe(m.iron, [[0.001, -0.05], [0.2, -0.05], [0.15, 0], [0.2, 0.05], [0.001, 0.05]], b.far ? 8 : 20, () => new THREE.Color(IRON_DARK)));
  b.beam(m.iron, v3(0, y1 + 1.5, 0.5), v3(0, TOP + 0.14, REACH - 0.2), 0.045, 0.045, new THREE.Color(IRONWORK), { bevel: 0 });
  // kleine Gaube, aus der der Ausleger kommt
  b.within(frame(v3(0, 4.62, 0.95), Math.PI / 2), () => gableRoof(M, { L: 0.55, d: 0.42, y: 0.42, rise: 0.4, over: 0.1, seed: 125, tones: SLATE, w: 0.2, e: 0.2 }));
  for (const s of [-1, 1]) b.block(m.wood, s * 0.4, 4.85, 1.42, 0.1, 0.5, 0.1, shade(OAK_DARK, 126 + s), 'y', 0.1);
};
/** Kellerluke: Steinkranz mit zwei offenen Klappen, darunter der gemauerte Keller mit Regalbalken, Balkenrutsche und Lampe. */
function buildHatch(h: Hof) {
  const { M } = h, { b, m } = M, { hx, hz, h: H, e } = LUKE, { x: X, z0, z1, y: Y } = ROOM, D = 0.3;
  b.within(DOWN, () => {
    for (const [i, [x0, x1, za, zb]] of [[-hx - e, hx + e, hz, hz + e], [-hx - e, hx + e, -hz - e, -hz], [-hx - e, -hx, -hz, hz], [hx, hx + e, -hz, hz]].entries()) b.slab(m.stone, x0, x1, -0.04, H, za, zb, pick(QUOIN, 130 + i), { bev: 0.035 });
    // Schacht durch die Decke, dann der Raum; nach unten dunkler
    const face = (p: [number, number], q: [number, number], y0: number, y1: number, k: [number, number]) => b.quad(m.rubble, v3(p[0], y0, p[1]), v3(q[0], y0, q[1]), v3(q[0], y1, q[1]), v3(p[0], y1, p[1]), new THREE.Color(0xf2dfbe), 1.6, [0, 0], k);
    const box = (x0: number, x1: number, za: number, zb: number, y0: number, y1: number, k: [number, number]) => { face([x0, za], [x1, za], y0, y1, k); face([x1, za], [x1, zb], y0, y1, k); face([x1, zb], [x0, zb], y0, y1, k); face([x0, zb], [x0, za], y0, y1, k); };
    box(-hx, hx, -hz, hz, -D, -0.03, [0.78, 0.95]); box(-X, X, z0, z1, Y, -D, [0.62, 0.8]);
    b.quad(m.stone, v3(-X, Y, z1), v3(X, Y, z1), v3(X, Y, z0), v3(-X, Y, z0), new THREE.Color(0xa08a6c), 1.2);
    if (!b.far) paving(b, h.a.m, -X + 0.03, X - 0.03, z0 + 0.03, z1 - 0.03, 0.5, Y + 0.05, 180);
    // Lagerbalken unter den Stapeln, Rutsche unter dem Kran
    for (const x of [-0.45, 0.45]) { b.block(m.wood, x, Y + 0.09, z0 + 0.32, 0.12, 0.1, 0.56, shade(OAK_DARK, 181 + x), 'z', 0.1); b.beam(m.wood, v3(x, SKID(-0.3) - 0.06, -0.3), v3(x, SKID(z1 - 0.1) - 0.06, z1 - 0.1), 0.1, 0.12, shade(OAK, 183 + x), { bevel: 0.1 }); for (const z of [-0.22, 1.2]) b.block(m.wood, x, (Y + SKID(z)) / 2 - 0.05, z, 0.11, SKID(z) - Y - 0.1, 0.11, shade(OAK_DARK, 185 + z), 'y', 0.08); }
    for (const s of [-1, 1]) b.within(frame(v3(0, H + 0.02, s * (hz + e * 0.6)), s > 0 ? 0 : Math.PI, 0.3), () => { for (let i = 0; i < (b.far ? 1 : 5); i++) { const n = b.far ? 1 : 5; b.slab(m.wood, lerp(-hx, hx, i / n) + 0.006, lerp(-hx, hx, (i + 1) / n) - 0.006, 0, 0.06, 0.02, 0.56, shade(OAK, 134 + i + s, 0.1), { bev: 0.01, under: true }); } if (!b.far) for (const x of [-hx * 0.6, hx * 0.6]) b.block(m.iron, x, 0.07, 0.28, 0.08, 0.02, 0.5, new THREE.Color(IRON_DARK), 'z', 0); });
  });
}
function buildPack(h: Hof) {
  const { M } = h, { b } = M, q = PACK, cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, W = q.x1 - q.x0, D = q.z1 - q.z0, S = 1.95, E = 2.75;
  onFace(b, q, 'right', 0, (w) => { wall(M, w, S, [{ x: 0, y: 0, w: 1.42, h: 1.7, kind: 'open', arch: 'round', T: 0.35 }], 141); room(M, 1.42, 1.7, W - 0.12, 142); b.within(frame(v3(0, S, 0.06)), () => { timberWall(M, w, E - S, [], 143, { mid: 0.4 }); b.within(frame(v3(0, E - S, 0)), () => timberGable(M, w / 2, 1.25, 144, true)); }); });
  for (const f of ['left', 'front', 'back'] as const) onFace(b, q, f, 0, (w) => { wall(M, w, S, f === 'left' ? [] : [{ x: 0, y: 0.8, w: 0.55, h: 0.75, kind: 'window', arch: 'round' }], 145 + w); b.within(frame(v3(0, S, 0.06)), () => { timberWall(M, w, E - S, [], 146 + w, { mid: 0.4 }); if (f === 'left') b.within(frame(v3(0, E - S, 0)), () => timberGable(M, w / 2, 1.25, 147, false)); }); });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, S, 148 + sx * 3 + sz);
  b.within(frame(v3(cx, 0, cz)), () => gableRoof(M, { L: W / 2 + 0.28, d: D / 2 + 0.05, y: E, rise: 1.25, over: 0.28, seed: 150, tones: SLATE, boards: [-1, 1], w: 0.24, e: 0.24 }));
}

/** Öllampe an der Rückwand des Kellers. */
const LAMP = { at: v3(1.0, -0.8, ROOM.z0 + 0.14).applyMatrix4(DOWN) };
const cartAt = v3(IN, 0, P1.z);
const spec = (kit: BauKit): AntikYard => ({
  key: 'stahllager', distance: 60,
  fires: [torchFlame(v3(-2.55, 0, 3.3)), torchFlame(v3(1.75, 0, -1.55)), { ...LAMP, r: 0.06, h: 0.22, light: 2.5, halo: false }],
  moving: [
    { name: 'haube', at: TW, build: (t, a) => cap(hofOf(kit, t, a)), move: (o, t) => { o.rotation.y = yaw(t); } },
    { name: 'wagen', at: cartAt, ry: Math.PI / 2, build: (t, a) => flatCart(hofOf(kit, t, a).M, 160), move: (o, t) => { o.position.z = roll(t) - IN; } },
    ...CART_WHEELS.map((w, i) => ({ name: `rad${i}`, at: v3(w.z, w.y, -w.x).add(cartAt), ry: Math.PI / 2, build: (t: Hof['t'], a: Hof['a']) => cartWheel(hofOf(kit, t, a).M, i), move: (o: THREE.Object3D, t: number) => { o.position.z = roll(t) - IN; o.rotation.x = (roll(t) - IN) / CART.r; } })),
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a), { b } = a, z = P1.z;
    yard(t, R, rim, (x, zz, c) => { c.lerp(new THREE.Color(0xa58f70), 0.35 * spot(x, zz, 0, 0, 4)); return 0.93; }, 0.95, (x, zz) => { const [u, w] = atLuke(x, zz), k = b.far ? 0.75 : 0.35; return Math.abs(u) < LUKE.hx + k && Math.abs(w) < LUKE.hz + k ? 0 : 1; });
    paving(b, a.m, PACK.x1, P1.x + 1.15, z - 0.72, z + 0.72, 0.55, 0.08, 170); kerbs(h, PACK.x1 + 0.06, P1.x + 1.2, z - 0.78, z + 0.78, 0.12, 171, 'rfb');
    paving(b, a.m, HALL.x0 + 0.1, HALL.x1 - 0.1, HALL.z1 - 0.1, HALL.z1 + 0.75, 0.55, 0.08, 172); kerbs(h, HALL.x0 + 0.04, HALL.x1 - 0.04, HALL.z1, HALL.z1 + 0.8, 0.12, 173, 'lrf');
    buildHall(h); buildTower(h); buildHatch(h); buildPack(h);
    torchPost(h, v3(-2.55, 0, 3.3), 174); torchPost(h, v3(1.75, 0, -1.55), 175);
    // Schreibpult mit Lagerbuch, Fässchen mit Nägeln
    b.within(frame(v3(-0.75, 0, 3.05), -0.35), () => { const { m } = h.M; for (const x of [-0.3, 0.3]) b.block(m.wood, x, 0.5, 0, 0.09, 1.0, 0.4, shade(OAK, x * 7), 'y', 0.1); b.within(frame(v3(0, 1.02, 0), 0, 0.32), () => { b.slab(m.wood, -0.42, 0.42, 0, 0.05, -0.28, 0.28, shade(OAK_LIGHT, 3), { bev: 0.012, under: true }); if (!b.far) for (const s of [-1, 1]) b.slab(m.plaster, s * 0.15 - 0.145, s * 0.15 + 0.145, 0.05, 0.085, -0.19, 0.19, new THREE.Color(0xfff4d8), { bev: 0.02 }); }); });
    barrel(b, h.M.m.parts, v3(-4.35, 0, 2.95), 0.8, 176); barrel(b, h.M.m.parts, v3(-3.75, 0, 3.2), 0.7, 177);
    dressYard(t, R, rim, 46, 70, (x, zz) => Math.hypot(x, zz) < R - 0.3 && zz > 2.4 && Math.hypot(x - P2.x, zz - P2.z) > 1.5 && Math.hypot(x + 0.75, zz - 3.05) > 0.8 && Math.hypot(x + 4, zz - 3) > 0.9);
  },
});

// ── Ware ────────────────────────────────────────────

/** Plätze der Gebinde (vierter Wert 1 = im Keller, Maße ab der Luke), die vorderen Stufen zuerst, reihum durch alle Felder. */
const LOTS: Array<[number, number, number, number?]> = (() => {
  const bay = (i: number) => lerp(HALL.x0 + 0.34, HALL.x1 - 0.34, (i + 0.5) / BAYS), out: Array<[number, number, number, number?]> = [], order = [1, 2, 0, 3], row = (s: number, layer: number) => order.forEach((i) => out.push([bay(i), STEPS[s][1] + layer * 0.24, STEPS[s][0] - 0.02]));
  const cellar = (layer: number, x: number) => out.push([x, ROOM.y + 0.14 + layer * 0.24, ROOM.z0 + 0.32, 1]);
  cellar(0, -0.08); row(0, 0); cellar(1, 0.06); row(1, 0); row(0, 1); cellar(2, -0.04); row(2, 0); row(1, 1); cellar(3, 0.03); row(2, 1); row(0, 2);
  // erst wenn die Halle voll ist: Stapel auf dem Pflaster davor
  for (const layer of [0, 1]) for (const x of [bay(0), bay(3)]) for (const z of layer ? [-1.98] : [-2.16, -1.8]) out.push([x, 0.16 + layer * 0.24, z]);
  return out;
})();
function stockModel(kit: BauKit, far: boolean, fill: FillStage, day?: DaylightState): THREE.Group {
  const b = new AntikBin(far), m = antikMaterials(kit, day, far);
  for (let k = 0; k < stocked(LOTS.length, fill / 100); k++) { const [x, y, z, down] = LOTS[k], put = () => b.within(frame(v3(x + (hash01(k) - 0.5) * 0.05, y, z), (hash01(k + 40) - 0.5) * 0.04), () => bundle(b, m.bronze, down ? 1.6 : 1.36, k, down ? 4 : 3)); if (down) b.within(DOWN, put); else put(); }
  return b.build();
}
export const stahllagerModel = (kit: BauKit, far = false, fill: FillStage = 100): THREE.Group => new THREE.Group().add(antikModel(kit, far, spec(kit)), stockModel(kit, far, fill));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const STAHLLAGER_WORK: WorkSpot[] = [
  { at: [P1.x + 0.1, P1.z + 1.25], face: Math.PI, job: 'schlägt das Gebinde am Kranhaken an', path: [[0.9, 5.2], [0.9, 3.4], [P1.x + 0.1, P1.z + 1.25]] },
  { at: [-0.95, 3.65], face: 2.8, job: 'trägt jedes Gebinde ins Lagerbuch ein', path: [[-0.9, 5.1], [-0.95, 3.65]] },
];

/** Gebinde am Haken oder auf dem Wagen, Seil und Anschlagkette. */
function hoist(g: THREE.Group, m: AntikMaterials, anims: Anim[]) {
  const load = piece(g, (b) => bundle(b, m.bronze, L, 5, 4, 3)), hook = piece(g, (b) => { const c = new THREE.Color(IRON_DARK); b.block(m.bronze, 0, 0.1, 0, 0.12, 0.2, 0.12, c, 'y', 0.2); b.tube(m.bronze, range(-0.4, 3.6, 9).map((a) => v3(Math.cos(a) * 0.075, -0.07 - Math.sin(a) * 0.075, 0)), [0.022], c, 6); });
  const iron = new THREE.MeshStandardMaterial({ color: 0x8d8a88, roughness: 0.5, metalness: 0.6 }), rope = cord(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), 0.03), sling = [-1, 1].map(() => cord(g, iron, 0.017));
  const step = (t: number) => {
    const c = cycle(t, T), y = low(t), a = yaw(t), at = pol(a, REACH - 0.1, 0).add(TW), on = hung(t), sway = on ? 0.02 * Math.sin(t * 1.7) : 0, k = smoothstep(c, 15, 19.5), hy = y + BH + 0.62;
    load.visible = !(c > 29.4 && c < 37); const slip = smoothstep(c, 26.6, 29) * SLIDE;
    if (c > 25.6 && c < 37) { load.position.copy(v3(0, SKID(slip), slip).applyMatrix4(DOWN)); load.rotation.y = A2; } else if (on) { load.position.set(at.x + sway, y, at.z); load.rotation.y = lerp(0, A2, k); } else { load.position.set(roll(t), CART.bed, P1.z); load.rotation.y = 0; }
    hook.position.set(at.x + sway, hy, at.z); stretch(rope, v3(at.x + sway, hy + 0.18, at.z), v3(at.x, TOP - 0.05, at.z));
    const u = v3(Math.cos(load.rotation.y), 0, -Math.sin(load.rotation.y));
    sling.forEach((o, i) => { const s = i ? 1 : -1; o.visible = c > 10.6 && c < 25.8; stretch(o, v3(at.x + sway, hy - 0.12, at.z), v3(at.x + sway, y + BH, at.z).addScaledVector(u, s * L * 0.32)); });
  };
  step(0); anims.push(step);
}

/** Stahllager fürs Spiel; `fill` = Füllstand des Lagers (leer, 25, 50, 75, 100 %). */
export function buildStahllager(kit: BauKit, daylight: DaylightState, anims: Anim[], _tier?: number, _age?: number, fill: FillStage = 100): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit)), key = 'stahllager-ware-', stock = new DetailModel(kit, key + fill, (far) => stockModel(kit, far, fill, daylight), 60);
  keepOnly(kit, key, key + fill);
  const holes = [-0.5, 0.5].map((x) => landHole(v3(x, 0, 0).applyMatrix4(DOWN), 0.75));
  live(stock, ...holes); g.add(stock, ...holes);
  hoist(g, antikMaterials(kit, daylight), anims);
  return g;
}
