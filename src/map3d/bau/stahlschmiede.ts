// Stahlschmiede (Epoche 5, s_steelworks): hoher Schmelzturm (Stückofen) aus Bruchstein. Ein Tretrad zieht den Kübel mit Holzkohle und Erz die
// schräge Gichtbrücke hinauf, oben kippt er in den Schlund und die Flammen schlagen hoch. Unten sticht der Ofen: Der Stahl fließt durch die
// gemauerte Rinne in vier Formen, erkaltet, der Formtisch kippt und die Barren rutschen auf den Wagen, der ins Stahlhaus rollt. Zwei große
// Bälge blasen dazu im Wechsel. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { blockRing } from './antike';
import { antikModel, buildAntikYard, paving, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { addSoftSmoke } from './effekte';
import { slagHeap, spot, SLAG } from './erz';
import { cord, embers, hotMetal, IRON_DARK, piece, sparks, stretch, tool, wedgeBellows } from './esse';
import { cycle, moltenMaterial, pour, ribbon, sheet, track, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { climber, kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { cornice, gableRoof, IRONWORK, joists, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, SHINGLE, timberGable, timberWall, treeShield, wall, type Box } from './mittelalter';
import { coalHeap } from './ofen';
import { CART, CART_WHEELS, cartWheel, flatCart, hofOf, ironHoop, room, runner, sheave, steelBar, STEEL_BAR, tapered } from './stahl';
import { barrel, frame, pick, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, yard } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 5.5, rim = (a: number) => 5.2 + 0.12 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 8301) - 0.5) * 0.4;
const TW = v3(1.0, 0, -1.5), H = 4.3, half = (y: number) => lerp(1.5, 0.9, Math.pow(clamp(y / H, 0, 1), 0.8));
const ARCH = { w: 1.25, h: 1.65, T: 0.6 };
/** Gichtbrücke: Fuß und Kopf der Bahn. */
const FOOT = v3(-4.15, 0.42, TW.z), HEAD = v3(-0.02, 4.42, TW.z), SLOPE = Math.atan2(HEAD.y - FOOT.y, HEAD.x - FOOT.x), WAY = FOOT.distanceTo(HEAD), on = (k: number) => FOOT.clone().lerp(HEAD, k);
const BOX = { L: 0.78, w: 0.66, h: 0.46, y: 0.4 }, SHEAVE = v3(0.12, 5.95, TW.z), WHEEL = v3(-3.35, 1.28, 0.75), WR = 1.12, DRUM = 0.27;
/** Rinne, Formtisch, Wagen, Haus. */
const RUN = [v3(TW.x, 1.17, -0.52), v3(TW.x, 1.13, 0.4), v3(0.5, 1.09, 0.92), v3(0.5, 1.03, 2.6)], RW = 0.2;
const HINGE = v3(1.88, 0.85, 1.72), FORM = { x: -0.62, L: 0.9, w: 0.25, y: 0.12 }, ZS = [-0.63, -0.21, 0.21, 0.63], TILT = 0.95;
const CX = 3.72, HOME = HINGE.z, INSIDE = -1.35, HOUSE: Box = { x0: 2.68, x1: 4.86, z0: -2.95, z1: 0.18 }, DOOR = { x: CX - 3.77, w: 1.5, h: 1.75 }, STONE = 2.05, EAVE = 3.05, RISE = 1.6;
const BIN: Box = { x0: -4.68, x1: -3.62, z0: -3.55, z1: -2.62 };

// ── Ablauf ──────────────────────────────────────────
const T = 46, FLOW = 0.95, LEN = wayLength(RUN), GATE = ZS.map((z) => LEN - (RUN[3].z - (HINGE.z + z)));
/** Kübel auf der Brücke (0 unten, 1 oben), Kippwinkel, Füllung. */
const ride = (t: number) => track(cycle(t, T), [[5, 0], [15.5, 1], [20.5, 1], [30, 0]]);
const tip = (t: number) => track(cycle(t, T), [[15.7, 0], [17.4, 1], [18.9, 1], [20.3, 0]]);
const load = (t: number) => { const c = cycle(t, T); return c < 17 ? track(c, [[0, 0.7], [1.5, 1], [16.4, 1], [17, 0]]) : track(c, [[36, 0], [46, 0.7]]); };
/** Formtisch und Wagen. */
const tilt = (t: number) => track(cycle(t, T), [[25, 0], [27, 1], [29.6, 1], [31.6, 0]]);
const cart = (t: number) => track(cycle(t, T), [[30, HOME], [35, INSIDE], [38.5, INSIDE], [43.5, HOME]]);
const BEAT = 2.6;
const blow = (s: number, t: number) => 0.42 + s * 0.3 * Math.sin((t * TAU) / BEAT);

// ── Teile ───────────────────────────────────────────
function buildTower(h: Hof) {
  const { M } = h, { b, m } = M;
  b.within(frame(TW), () => {
    blockRing(b, m.stone, half(0) + 0.14, half(0) + 0.14, 0.4, -0.05, 0.22, 0.62, 8310, (s) => pick(QUOIN, s), 0.03);
    tapered(M, { w: half, y0: 0.0, y1: H, seed: 3, arch: ARCH });
    for (const y of [2.05, 3.15]) ironHoop(M, half(y), y);
    // Kranz um den Schlund, innen dunkel
    const w = half(H);
    if (!b.far) for (let k = 0; k < 4; k++) b.within(frame(v3(0, 0, 0), (k * Math.PI) / 2), () => { for (const x of range(-w + 0.1, w - 0.1, 4)) b.slab(m.stone, x - 0.09, x + 0.09, H - 0.2, H, w - 0.1, w + 0.14, pick(QUOIN, x * 7 + k), { bev: 0, under: true }); });
    blockRing(b, m.stone, w + 0.18, w + 0.18, 0.5, H, H + 0.2, 0.5, 8330, (s) => pick(QUOIN, s), 0.03);
    blockRing(b, m.stone, w - 0.12, w - 0.12, 0.26, H + 0.2, H + 0.5, 0.4, 8350, (s) => pick(QUOIN, s).lerp(new THREE.Color(0x4a3c34), 0.55), 0.025);
    const deck = (r: number, y: number, c: THREE.Color) => b.quad(m.stone, v3(-r, y, r), v3(r, y, r), v3(r, y, -r), v3(-r, y, -r), c);
    deck(w, H + 0.19, pick(QUOIN, 8340)); deck(w - 0.36, H + 0.24, new THREE.Color(0x2a1a12));
    b.within(frame(v3(0, 2.62, half(2.62) + 0.05), 0, -0.13), () => treeShield(M, 0.72, 0x2f6b3c, 4));
    // Stichloch in der Nische
    b.quad(m.stone, v3(-0.3, 0.95, half(0) - ARCH.T + 0.02), v3(0.3, 0.95, half(0) - ARCH.T + 0.02), v3(0.2, 1.5, half(0) - ARCH.T + 0.02), v3(-0.2, 1.5, half(0) - ARCH.T + 0.02), new THREE.Color(0x6a4a38));
  });
}
/** Gichtbrücke auf Holzböcken mit Schienen, Seilgerüst auf dem Turm, Tretradbock. */
function buildLift(h: Hof) {
  const { M } = h, { b, m } = M, wood = (s: number) => shade(OAK, 8400 + s, 0.1), dir = HEAD.clone().sub(FOOT).normalize(), nrm = v3(-dir.y, dir.x, 0), rail = 0.29;
  const p = FOOT.clone().addScaledVector(dir, -0.45), q = HEAD.clone().addScaledVector(dir, 0.02);
  for (const s of [-1, 1]) { b.beam(m.wood, p.clone().add(v3(0, 0, s * rail)).addScaledVector(nrm, -0.17), q.clone().add(v3(0, 0, s * rail)).addScaledVector(nrm, -0.17), 0.14, 0.17, wood(s), { bevel: 0.1 }); b.beam(m.iron, p.clone().add(v3(0, 0, s * rail)).addScaledVector(nrm, -0.075), q.clone().add(v3(0, 0, s * rail)).addScaledVector(nrm, -0.075), 0.05, 0.035, new THREE.Color(IRONWORK), { bevel: 0 }); }
  const n = b.far ? 7 : 15;
  for (let i = 0; i < n; i++) { const c = p.clone().lerp(q, (i + 0.5) / n).addScaledVector(nrm, -0.09); b.beam(m.wood, c.clone().add(v3(0, 0, -0.46)), c.clone().add(v3(0, 0, 0.46)), 0.17, 0.05, wood(i + 9), { up: nrm, bevel: 0.1 }); }
  // Böcke
  for (const [i, k] of [0.2, 0.47, 0.74].entries()) {
    const c = on(k).addScaledVector(nrm, -0.27), top = c.y;
    for (const s of [-1, 1]) { b.beam(m.wood, v3(c.x, 0, c.z + s * 0.62), v3(c.x, top, c.z + s * 0.36), 0.16, 0.16, wood(30 + i + s), { bevel: 0.12 }); b.block(m.stone, c.x, 0.05, c.z + s * 0.62, 0.32, 0.16, 0.32, pick(QUOIN, i + s), 'y', 0.1); }
    b.block(m.wood, c.x, top - 0.02, c.z, 0.17, 0.17, 1.0, wood(36 + i), 'z', 0.1);
    if (i) for (const s of b.far ? [1] : [-1, 1]) { const e = (y: number, f: number) => v3(c.x + 0.02, y, c.z + f * lerp(0.62, 0.36, y / top)); b.beam(m.wood, e(0.45, s), e(top - 0.4, -s), 0.08, 0.1, wood(40 + i + s), { up: v3(1, 0, 0), bevel: 0.1 }); }
  }
  // Prellbock am Fuß
  b.block(m.wood, FOOT.x - 0.36, 0.32, FOOT.z, 0.2, 0.64, 0.95, wood(50), 'z', 0.1);
  // Seilgerüst über dem Schlund
  for (const s of [-1, 1]) { const z = TW.z + s * 0.66; b.beam(m.wood, v3(0.12, H + 0.2, z), v3(0.12, SHEAVE.y + 0.12, z), 0.14, 0.14, shade(OAK_DARK, 60 + s), { bevel: 0.12 }); b.beam(m.wood, v3(0.5, H + 0.22, z + s * 0.05), v3(0.14, SHEAVE.y - 0.35, z), 0.1, 0.1, shade(OAK_DARK, 63 + s), { bevel: 0.12 }); }
  b.block(m.wood, 0.12, SHEAVE.y + 0.2, TW.z, 0.17, 0.17, 1.75, shade(OAK_DARK, 66), 'z', 0.12);
  b.block(m.iron, 0.12, SHEAVE.y, TW.z, 0.06, 0.06, 1.4, new THREE.Color(IRON_DARK), 'z', 0.1);
  // Bock des Tretrads
  for (const z of [WHEEL.z - 0.62, WHEEL.z + 0.42]) {
    for (const s of [-1, 1]) b.beam(m.wood, v3(WHEEL.x + s * 0.72, 0, z), v3(WHEEL.x + s * 0.07, WHEEL.y + 0.02, z), 0.13, 0.13, wood(70 + s + z), { up: v3(0, 0, 1), bevel: 0.12 });
    b.block(m.wood, WHEEL.x, 0.12, z, 1.7, 0.14, 0.17, wood(74 + z), 'x', 0.1); b.block(m.iron, WHEEL.x, WHEEL.y, z, 0.26, 0.24, 0.12, new THREE.Color(IRON_DARK), 'y', 0.15);
  }
}
/** Kohlenbunker auf Pfosten mit Rutsche in den Kübel. */
function buildBin(h: Hof) {
  const { M, t } = h, { b, m } = M, q = BIN, y0 = 1.45, y1 = 2.25, cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2;
  for (const x of [q.x0 + 0.08, q.x1 - 0.08]) for (const z of [q.z0 + 0.08, q.z1 - 0.08]) { b.block(m.wood, x, y1 / 2, z, 0.15, y1 + 0.02, 0.15, shade(OAK_DARK, x * 3 + z), 'y', 0.12); b.block(m.stone, x, 0.05, z, 0.3, 0.16, 0.3, pick(QUOIN, x + z), 'y', 0.1); }
  const n = b.far ? 1 : 4, dy = (y1 - y0) / n;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { b.slab(m.wood, q.x0, q.x1, y0 + i * dy + 0.004, y0 + (i + 1) * dy - 0.004, cz + s * (q.z1 - q.z0) / 2 - 0.03, cz + s * (q.z1 - q.z0) / 2 + 0.03, shade(OAK_LIGHT, i + s * 4, 0.1), { bev: 0.008 }); b.slab(m.wood, cx + s * (q.x1 - q.x0) / 2 - 0.03, cx + s * (q.x1 - q.x0) / 2 + 0.03, y0 + i * dy + 0.004, y0 + (i + 1) * dy - 0.004, q.z0, q.z1, shade(OAK_LIGHT, i + s * 7, 0.1), { bev: 0.008 }); }
  b.slab(m.wood, q.x0, q.x1, y0 - 0.05, y0, q.z0, q.z1, shade(OAK, 3), { bev: 0, under: true });
  b.within(frame(v3(0, y1 - 0.12, 0)), () => coalHeap(t, v3(cx, 0, cz), 0.44, 0.36, 0.09, 8450));
  // Rutsche
  for (const s of [-1, 1]) b.beam(m.wood, v3(FOOT.x + s * 0.2, 1.62, q.z1 - 0.02), v3(FOOT.x + s * 0.17, 1.4, TW.z - 0.42), 0.04, 0.17, shade(OAK, s + 8), { bevel: 0 });
  b.beam(m.wood, v3(FOOT.x, 1.55, q.z1 - 0.02), v3(FOOT.x, 1.33, TW.z - 0.42), 0.4, 0.04, shade(OAK, 11), { bevel: 0 });
}
function buildCasting(h: Hof) {
  const { M } = h, { b, m } = M, iron = new THREE.Color(IRON_DARK);
  runner(M, RUN, RW, 8500, 0, (i, s) => i === 2 && s > 0);
  // Endstein der Rinne
  b.slab(m.stone, RUN[3].x - 0.24, RUN[3].x + 0.24, 0, RUN[3].y + 0.09, RUN[3].z + 0.02, RUN[3].z + 0.28, pick(QUOIN, 8520), { bev: 0.03 });
  // Lager des Formtischs: Steinpfeiler an der Kippkante, Auflage links
  for (const s of [-1, 1]) { b.slab(m.stone, HINGE.x - 0.16, HINGE.x + 0.14, 0, HINGE.y - 0.1, HINGE.z + s * 0.99 - 0.13, HINGE.z + s * 0.99 + 0.13, pick(QUOIN, 8524 + s), { bev: 0.03 }); b.block(m.iron, HINGE.x, HINGE.y - 0.03, HINGE.z + s * 0.99, 0.2, 0.2, 0.16, iron, 'y', 0.15); b.block(m.wood, HINGE.x - 1.02, (HINGE.y - 0.09) / 2, HINGE.z + s * 0.72, 0.15, HINGE.y - 0.09, 0.15, shade(OAK, s + 20), 'y', 0.12); }
  b.block(m.wood, HINGE.x - 1.02, HINGE.y - 0.14, HINGE.z, 0.16, 0.12, 1.75, shade(OAK, 25), 'z', 0.12);
  // Rutsche zum Wagen
  const x0 = HINGE.x + 0.1, x1 = CX - CART.w / 2 - 0.04, y0 = HINGE.y - 0.06, y1 = CART.bed + 0.07;
  const n = b.far ? 1 : 6;
  for (let i = 0; i < n; i++) { const z = HINGE.z + ((i + 0.5) / n - 0.5) * 1.66; b.beam(m.wood, v3(x0, y0 - 0.01, z), v3(x1, y1 - 0.01, z), 1.66 / n - 0.012, 0.045, shade(OAK_LIGHT, 36 + i, 0.09), { bevel: 0.06 }); }
  for (const z of ZS) for (const s of [-0.07, 0.07]) b.beam(m.iron, v3(x0, y0 + 0.015, HINGE.z + z + s), v3(x1, y1 + 0.015, HINGE.z + z + s), 0.045, 0.02, new THREE.Color(IRONWORK), { bevel: 0 });
  for (const s of [-1, 1]) { b.beam(m.wood, v3(x0, y0 + 0.03, HINGE.z + s * 0.86), v3(x1, y1 + 0.03, HINGE.z + s * 0.86), 0.08, 0.17, shade(OAK, 30 + s), { bevel: 0.1 }); b.block(m.wood, x1 - 0.12, y1 / 2 - 0.04, HINGE.z + s * 0.8, 0.12, y1 - 0.06, 0.12, shade(OAK, 33 + s), 'y', 0.12); }
}
function buildHouse(h: Hof) {
  const { M, t } = h, { b, m } = M, q = HOUSE, cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, D = q.z1 - q.z0;
  onFace(b, q, 'front', 0, (w) => {
    wall(M, w, STONE, [{ x: DOOR.x, y: 0, w: DOOR.w, h: DOOR.h, kind: 'open', arch: 'round', T: 0.4 }], 21);
    b.within(frame(v3(DOOR.x, 0, 0)), () => room(M, DOOR.w, DOOR.h, D - 0.15, 22));
    joists(M, w, STONE + 0.02, 0.12, 23);
    b.within(frame(v3(0, STONE + 0.06, 0.12)), () => { timberWall(M, w, EAVE - STONE - 0.06, [{ x: 0, y: 0.2, w: 0.7, h: 0.6, shutters: true }], 24, { mid: 0.5 }); b.within(frame(v3(0, EAVE - STONE - 0.06, 0)), () => timberGable(M, w / 2, RISE, 25, false)); });
    if (!b.far) b.within(frame(v3(0, EAVE + 0.55, 0.2)), () => { for (const s of [-1, 1]) b.within(frame(v3(0, 0, 0.02), 0, 0, s * 0.72), () => tool(b, h.a.m, frame(v3(0, 0.32, s * 0.02)), s > 0 ? 'hammer' : 'tongs', 0.62, 26)); });
  });
  for (const f of ['left', 'right', 'back'] as const) onFace(b, q, f, 0, (w) => {
    wall(M, w, STONE, f === 'left' ? [] : [{ x: 0, y: 0.95, w: 0.6, h: 0.75, kind: 'window', arch: 'round' }], 27 + w); cornice(M, w, STONE - 0.1, 28);
    b.within(frame(v3(0, STONE + 0.06, 0.08)), () => { timberWall(M, w, EAVE - STONE - 0.06, f === 'back' ? [{ x: 0, y: 0.2, w: 0.7, h: 0.6 }] : [], 29 + w, { mid: 0.5 }); if (f === 'back') b.within(frame(v3(0, EAVE - STONE - 0.06, 0)), () => timberGable(M, w / 2, RISE, 31, false)); });
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, STONE - 0.1, 8600 + sx * 3 + sz);
  b.within(frame(v3(cx, 0, cz), Math.PI / 2), () => gableRoof(M, { L: D / 2 + 0.38, d: (q.x1 - q.x0) / 2 + 0.06, y: EAVE, rise: RISE, over: 0.34, seed: 8620, boards: [-1, 1], tones: SHINGLE, mat: m.wood, w: 0.2, e: 0.28 }));
  b.within(frame(v3(q.x1 + 0.02, 0, 0.0), Math.PI / 2), () => climber(h, 0.8, 2.6, 420, 8640));
  // Fertige Barren vor dem Haus gestapelt, kreuzweise
  b.within(frame(v3(4.55, 0, 3.25), 0.25), () => { for (const z of [-0.3, 0.3]) b.block(m.wood, 0, 0.05, z, 1.0, 0.1, 0.12, shade(OAK, z), 'x', 0.1); for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) b.within(frame(v3(0, 0.155 + j * 0.105, 0), j % 2 ? Math.PI / 2 : 0), () => b.within(frame(v3(0, 0, (k - 1.5) * 0.24)), () => steelBar(b, m.iron, 0.94, 0.1, 0.19, j * 5 + k))); });
  void t;
}
/** Bälge mit Düse in den Turm. */
const BELLOWS = { x: -0.78, y: 0.5, L: 1.45, W: 0.68 };
function buildBellows(h: Hof) {
  const { M, a } = h, { b, m } = M, B = BELLOWS;
  for (const s of [-1, 1]) {
    const z = TW.z + s * 0.4;
    b.slab(m.wood, B.x - B.L, B.x + 0.05, B.y - 0.09, B.y, z - B.W / 2, z + B.W / 2, shade(OAK, 80 + s), { bev: 0.012, under: true });
    for (const x of [B.x - B.L + 0.14, B.x - 0.12]) b.slab(m.wood, x - 0.06, x + 0.06, 0, B.y - 0.09, z - 0.28, z + 0.28, shade(OAK_DARK, 84 + s + x), { bev: 0.01 });
    b.tube(m.iron, [v3(B.x - 0.05, B.y + 0.05, z), v3(B.x + 0.2, B.y + 0.12, z - s * 0.1), v3(TW.x - half(0.7) + 0.1, 0.72, TW.z + s * 0.16)], [0.11, 0.08, 0.055], new THREE.Color(0xc98d4c), 10);
  }
  void a;
}

const skipBox = (h: Hof) => {
  // Kübel; Ursprung = Kippkante (vorn unten), Kübel liegt nach -X
  const { b, m } = h.M, { L, w, h: hh } = BOX, n = b.far ? 1 : 3;
  b.slab(m.wood, -L, 0, 0, 0.05, -w / 2, w / 2, shade(OAK, 90), { bev: 0, under: true });
  for (let i = 0; i < n; i++) { const y0 = (i / n) * hh + 0.003, y1 = ((i + 1) / n) * hh - 0.003; for (const s of [-1, 1]) b.slab(m.wood, -L, 0, y0, y1, s * w / 2 - 0.025, s * w / 2 + 0.025, shade(OAK_LIGHT, 92 + i + s, 0.1), { bev: 0.006 }); for (const x of [-L, 0]) b.slab(m.wood, x - 0.025, x + 0.025, y0, y1, -w / 2, w / 2, shade(OAK_LIGHT, 96 + i + x, 0.1), { bev: 0.006 }); }
  for (const x of [-L + 0.14, -0.14]) for (const s of [-1, 1]) b.block(m.iron, x, hh / 2, s * (w / 2 + 0.032), 0.07, hh + 0.02, 0.02, new THREE.Color(IRON_DARK), 'y', 0);
};
const skipFrame = (h: Hof) => {
  // Fahrgestell entlang der Schräge (gedreht), Ursprung = Bahnpunkt
  const { b, m } = h.M, wd = (s: number) => shade(OAK_DARK, 100 + s);
  b.within(frame(v3(0, 0, 0), 0, 0, SLOPE), () => { for (const s of [-1, 1]) { b.block(m.wood, 0, 0.12, s * 0.29, 0.95, 0.1, 0.1, wd(s), 'x', 0.1); for (const x of [-0.34, 0.34]) b.within(frame(v3(x, 0.05, s * 0.29), Math.PI / 2, 0, Math.PI / 2), () => { void 0; }); } for (const x of [-0.34, 0.34]) for (const s of [-1, 1]) b.within(frame(v3(x, 0.045, s * 0.29), 0, Math.PI / 2), () => b.lathe(m.iron, [[0.001, -0.05], [0.11, -0.05], [0.11, 0.05], [0.001, 0.05]], b.far ? 8 : 16, () => new THREE.Color(IRON_DARK))); });
  for (const s of [-1, 1]) { b.beam(m.wood, v3(-0.36, -0.14, s * 0.29), v3(-0.36, BOX.y, s * 0.29), 0.09, 0.09, wd(5 + s), { bevel: 0.1 }); b.block(m.wood, 0, BOX.y - 0.05, s * 0.29, 0.8, 0.08, 0.09, wd(7 + s), 'x', 0.1); }
};
/** Tretrad, Achse Z. */
const treadWheel = (h: Hof) => {
  const { b, m } = h.M, n = b.far ? 10 : 20, W = 0.62, P = (a: number, r: number, z: number) => v3(Math.sin(a) * r, Math.cos(a) * r, z), c = (s: number) => shade(OAK, 110 + s, 0.09);
  for (const s of [-1, 1]) { for (let i = 0; i < n; i++) b.beam(m.wood, P((i / n) * TAU, WR, (s * W) / 2), P(((i + 1) / n) * TAU, WR, (s * W) / 2), 0.06, 0.15, c(i + s), { up: P(((i + 0.5) / n) * TAU, 1, 0), bevel: 0.08, ends: false }); for (let k = 0; k < 6; k++) b.beam(m.wood, P((k / 6) * TAU, 0.05, (s * W) / 2), P((k / 6) * TAU, WR, (s * W) / 2), 0.06, 0.09, c(k + 40), { up: v3(0, 0, 1), bevel: 0.12 }); }
  for (let i = 0; i < n * (b.far ? 1 : 1.5); i++) { const a = (i / (n * (b.far ? 1 : 1.5))) * TAU; b.beam(m.wood, P(a, WR + 0.02, -W / 2), P(a, WR + 0.02, W / 2), b.far ? 0.6 : 0.15, 0.035, c(i + 60), { up: P(a, 1, 0), bevel: 0.05 }); }
  b.beam(m.wood, v3(0, 0, -0.98), v3(0, 0, 0.6), 0.2, 0.2, shade(OAK_DARK, 120), { bevel: 0.28 });
  b.within(frame(v3(0, 0, -0.72), 0, Math.PI / 2), () => { b.lathe(m.wood, [[0.001, -0.24], [DRUM + 0.1, -0.24], [DRUM + 0.1, -0.19], [DRUM, -0.18], [DRUM, 0.18], [DRUM + 0.1, 0.19], [DRUM + 0.1, 0.24], [0.001, 0.24]], b.far ? 9 : 20, (q) => shade(OAK, 122 + Math.floor(q * 2), 0.1)); if (!b.far) for (let i = 0; i < 7; i++) b.within(frame(v3(0, -0.13 + i * 0.036, 0)), () => b.lathe(m.wood, [[DRUM, -0.018], [DRUM + 0.025, 0], [DRUM, 0.018]], 18, () => new THREE.Color(0xe0c08a))); });
};
/** Formtisch; Ursprung = Kippachse, liegt nach -X. */
const formTable = (h: Hof) => {
  const { b, m } = h.M, F = FORM, x0 = F.x - F.L / 2, x1 = F.x + F.L / 2, c = (s: number) => shade(0x5c5f66, s, 0.07), zz = [-0.86, ...ZS.flatMap((z) => [z - F.w / 2, z + F.w / 2]), 0.86];
  b.slab(m.iron, x0 - 0.1, x1 + 0.1, -0.05, 0.03, -0.86, 0.86, c(1), { bev: 0, under: true });
  for (let i = 0; i < zz.length; i += 2) b.slab(m.iron, x0 - 0.1, x1 + 0.1, 0.03, F.y + 0.025, zz[i], zz[i + 1], c(i + 2), { bev: 0.015 });
  for (const z of ZS) { b.slab(m.iron, x0 - 0.1, x0, 0.03, F.y - 0.015, z - F.w / 2, z + F.w / 2, c(z * 9), { bev: 0 }); b.slab(m.iron, x1, x1 + 0.1, 0.03, F.y + 0.01, z - F.w / 2, z + F.w / 2, c(z * 11), { bev: 0.01 }); }
  b.block(m.iron, 0, 0, 0, 0.09, 0.09, 1.95, new THREE.Color(IRON_DARK), 'z', 0.2);
  for (const s of [-1, 1]) b.block(m.iron, -0.55, -0.02, s * 0.88, 1.2, 0.1, 0.05, new THREE.Color(IRON_DARK), 'x', 0.1);
  // Hebel zum Kippen
  b.beam(m.wood, v3(-0.7, 0.05, 0.93), v3(-1.75, 0.3, 0.93), 0.08, 0.08, shade(OAK_LIGHT, 7), { w1: 0.05, h1: 0.05, bevel: 0.2 });
};

const spec = (kit: BauKit): AntikYard => ({
  key: 'stahlschmiede', distance: 62,
  fires: [{ at: v3(TW.x, H + 0.28, TW.z), r: 0.5, h: 1.7, light: 8 }, { at: v3(TW.x + 0.12, H + 0.28, TW.z - 0.22), r: 0.4, h: 1.25 }, torchFlame(v3(-1.35, 0, 3.3))],
  moving: [
    { name: 'gestell', at: v3(0, 0, 0), build: (t, a) => a.b.within(frame(FOOT), () => skipFrame(hofOf(kit, t, a))), move: (o, t) => { o.position.copy(on(ride(t)).sub(FOOT)); } },
    { name: 'kuebel', at: FOOT.clone().add(v3(BOX.L / 2, BOX.y, 0)), build: (t, a) => skipBox(hofOf(kit, t, a)), move: (o, t) => { o.position.copy(on(ride(t)).sub(FOOT)); o.rotation.z = -1.95 * tip(t); } },
    { name: 'tretrad', at: WHEEL, build: (t, a) => treadWheel(hofOf(kit, t, a)), move: (o, t) => { o.rotation.z = (ride(t) * WAY) / DRUM; } },
    { name: 'scheibe', at: SHEAVE, ry: Math.PI / 2, build: (t, a) => sheave(hofOf(kit, t, a).M, 0.24, 0.12, 130), move: (o, t) => { o.rotation.x = -(ride(t) * WAY) / 0.24; } },
    { name: 'formtisch', at: HINGE, build: (t, a) => formTable(hofOf(kit, t, a)), move: (o, t) => { o.rotation.z = -TILT * tilt(t); } },
    { name: 'wagen', at: v3(CX, 0, HOME), build: (t, a) => flatCart(hofOf(kit, t, a).M, 140), move: (o, t) => { o.position.z = cart(t) - HOME; } },
    ...CART_WHEELS.map((w, i) => ({ name: `rad${i}`, at: w.clone().add(v3(CX, 0, HOME)), build: (t: Hof['t'], a: Hof['a']) => cartWheel(hofOf(kit, t, a).M, i), move: (o: THREE.Object3D, t: number) => { o.position.z = cart(t) - HOME; o.rotation.x = (cart(t) - HOME) / CART.r; } })),
    ...[-1, 1].map((s) => ({ name: `balg${s}`, at: v3(BELLOWS.x, BELLOWS.y, TW.z + s * 0.4), ry: -Math.PI / 2, build: (_t: Hof['t'], a: Hof['a']) => wedgeBellows(a.b, a.m, BELLOWS.L, BELLOWS.W, 150 + s), move: (o: THREE.Object3D, t: number) => { o.scale.y = blow(s, t); } })),
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a), { b } = a;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x5a4a40), 0.5 * Math.max(spot(x, z, TW.x, TW.z, 2.6), spot(x, z, -4.1, -2.4, 1.5), spot(x, z, -3.2, 3.1, 1.6))); return 0.9; }, 0.95);
    // Pflaster der Wagenbahn, sauber eingefasst
    paving(b, a.m, 2.98, 4.46, 0.1, 2.85, 0.55, 0.08, 8700); kerbs(h, 2.92, 4.52, 0.22, 2.9, 0.12, 8701, 'lrf');
    buildTower(h); buildLift(h); buildBin(h); buildBellows(h); buildCasting(h); buildHouse(h);
    slagHeap(t, a.bronze, v3(-3.15, 0, 3.15), 1.0, 0.62, 130, 8720);
    coalHeap(t, v3(-2.5, 0, -3.3), 0.8, 0.55, 0.11, 8730);
    torchPost(h, v3(-1.35, 0, 3.3), 8740);
    barrel(b, h.M.m.parts, v3(1.9, 0, 3.55), 0.85, 8750);
    if (!b.far) for (const [i, x] of [2.3, 2.42].entries()) b.within(frame(v3(x, 0, 3.35 + i * 0.1), 0.3, 0.28), () => b.beam(h.M.m.wood, v3(0, 0, 0), v3(0, 1.75, 0), 0.05, 0.05, shade(OAK_LIGHT, i), { bevel: 0.25 }));
    dressYard(t, R, rim, 46, 70, (x, z) => Math.hypot(x, z) < R - 0.3 && !(z > 3 && Math.abs(x + 0.2) < 0.85) && (z > 3.1 && x > -1.9 && x < 1.2 || Math.hypot(x, z) > 4.6 && (z > 0.5 || z < -3.4)) && Math.hypot(x + 3.15, z - 3.15) > 1.2 && Math.hypot(x - 4.5, z - 3.2) > 0.9);
  },
});

export const stahlschmiedeModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const STAHLSCHMIEDE_WORK: WorkSpot[] = [
  { at: [-0.45, 1.5], face: 1.2, job: 'sticht den Ofen an und leitet den Stahl in die Formen', path: [[-0.4, 5.3], [-0.4, 3.2], [-0.45, 1.5]] },
  { at: [-3.35, 1.8], face: Math.PI, job: 'dreht das Tretrad der Gichtbrücke', path: [[-1.0, 5.2], [-0.75, 2.6], [-1.6, 1.8], [-3.35, 1.8]] },
  { at: [3.72, 3.25], face: Math.PI, job: 'schiebt den Wagen mit den Barren ins Stahlhaus', path: [[3.3, 5.2], [3.5, 4.2], [3.72, 3.25]] },
];

/** Alles, was fließt, glüht und rutscht. */
function work(g: THREE.Group, anims: Anim[]) {
  // Rinne und Formen
  const run = moltenMaterial(anims, 0x8a8f96), top = RUN.map((p) => p.clone().add(v3(0, 0.005, 0)));
  g.add(ribbon(top, RW, run.mat));
  const plate = new THREE.Group(); plate.position.copy(HINGE); g.add(plate);
  const F = FORM, x0 = F.x - F.L / 2, moulds = ZS.map((z) => {
    const m = moltenMaterial(anims, STEEL_BAR, [x0, z]), s = sheet([[x0, z - F.w / 2], [x0 + F.L, z - F.w / 2], [x0 + F.L, z + F.w / 2], [x0, z + F.w / 2]], m.mat), side = moltenMaterial(anims, 0x8a8f96);
    s.position.y = F.y - 0.01; plate.add(s);
    // Abzweig von der Rinne über den niedrigen Rand in die Form
    const br = ribbon([v3(RUN[3].x + 0.02, 0, 0), v3(RUN[3].x + 0.17, -0.004, 0), v3(HINGE.x + x0 - 0.06, HINGE.y + F.y + 0.03 - 1.06, 0), v3(HINGE.x + x0 + 0.05, HINGE.y + F.y - 1.06, 0)].map((p) => p.add(v3(0, 1.06, HINGE.z + z))), 0.13, side.mat);
    g.add(br);
    return { m, side, s };
  });
  const bars = ZS.map((_, i) => { const hot = hotMetal(), o = piece(g, (b) => steelBar(b, hot.mat, F.L, 0.1, F.w - 0.02, 160 + i)); return { hot, o }; });
  const step = (time: number) => {
    const c = cycle(time, T), head = c * FLOW, tail = Math.max(-1, (c - 11.5) * FLOW * 1.2), cool = track(c, [[12, 1], [23, 0.0]]);
    run.set(head, tail, 1);
    plate.rotation.z = -TILT * tilt(time);
    const out = c > 24.6;
    moulds.forEach(({ m, side }, i) => {
      const into = c - GATE[i] / FLOW;
      side.set(into * 0.8, Math.max(-1, (c - 10.5 - i * 0.2) * 0.9), 1);
      m.set(Math.max(0, into - 0.35) * 0.32, -1, into > 0 && !out ? cool : 0); m.empty(out || into < 3.5 ? 1 : 0);
      const { hot, o } = bars[i];
      o.visible = out && c < 37;
      if (!o.visible) return;
      hot.set(0);
      const an = -TILT * tilt(time), k = Math.pow(clamp((c - 26.3 - i * 0.16) / 1.7, 0, 1), 1.7);
      // Lage in der Form (mitgekippt) → Kippkante → Wagen
      const p0 = v3(Math.cos(an) * F.x - Math.sin(an) * (F.y - 0.03), Math.sin(an) * F.x + Math.cos(an) * (F.y - 0.03), ZS[i]).add(HINGE), p1 = v3(HINGE.x + 0.62, HINGE.y + 0.0, HINGE.z + ZS[i]), p2 = v3(CX, CART.bed + 0.05, HINGE.z + ZS[i]);
      const e = k < 0.5 ? k * 2 : 2 - (1 - k) * 2;
      o.position.copy(e < 1 ? p0.lerp(p1, e) : p1.lerp(p2, e - 1));
      const mid = -0.27;
      o.rotation.z = e < 1 ? lerp(an, mid, e) : mid * (1 - smoothstep(e, 1.55, 1.95));
      o.position.z += cart(time) - HOME;
    });
  };
  step(0); anims.push(step);
}

/** Stahlschmiede fürs Spiel. */
export function buildStahlschmiede(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  work(g, anims);
  // Seile: Kübel – Seilscheibe – Tretrad
  const hemp = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), r1 = cord(g, hemp, 0.026), r2 = cord(g, hemp, 0.026), tension = (t: number) => { stretch(r1, on(ride(t)).add(v3(0.34, 0.5, 0)), SHEAVE.clone().add(v3(ride(t) > 0.8 ? 0.0 : -0.17, ride(t) > 0.8 ? -0.24 : 0.17, 0))); };
  stretch(r2, SHEAVE.clone().add(v3(-0.1, 0.22, 0.0)), WHEEL.clone().add(v3(-0.05, DRUM, -0.72)));
  tension(0); anims.push(tension);
  // Kohle im Kübel, Nachschub aus dem Bunker, Schüttung in den Schlund
  const heap = piece(g, (b) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }); b.slab(m, -0.35, 0.35, -0.3, -0.02, -0.29, 0.29, new THREE.Color(0x2c2a2c), { bev: 0 }); for (let i = 0; i < 34; i++) b.blob(m, v3((hash01(i) - 0.5) * 0.62, hash01(i + 9) * 0.07, (hash01(i + 40) - 0.5) * 0.5), 0.09, 0.07, 0.08, shade(i % 4 ? 0x3a373a : SLAG[i % SLAG.length], i, 0.2), i, 0.6, 0.15, 6, 4); });
  const fill = (t: number) => {
    const k = load(t), a = -1.95 * tip(t), e = on(ride(t)).add(v3(BOX.L / 2, BOX.y, 0)), y = 0.06 + 0.34 * k, x = -BOX.L / 2;
    heap.visible = k > 0.03; heap.scale.set(1, Math.max(0.05, k), 1);
    heap.position.set(e.x + Math.cos(a) * x - Math.sin(a) * y, e.y + Math.sin(a) * x + Math.cos(a) * y, e.z); heap.rotation.z = a;
  };
  fill(0); anims.push(fill);
  pour(g, anims, [v3(FOOT.x, 1.72, BIN.z1 - 0.1), v3(FOOT.x, 1.45, TW.z - 0.4), v3(FOOT.x, 0.98, TW.z - 0.05)], { n: 40, size: 0.075, tones: [0x3a373a, 0x4a4648, 0x7a5a48], time: 0.9, during: 10, width: 0.34, seed: 8800, age: (t) => { const c = cycle(t, T); return c > 30 ? c - 36 : c + 10; } });
  pour(g, anims, [v3(0.25, 5.35, TW.z), v3(0.62, 5.2, TW.z), v3(0.95, 4.55, TW.z)], { n: 46, size: 0.09, tones: [0x3a373a, 0x4a4648, 0x7a5a48], time: 0.55, during: 1.6, width: 0.5, seed: 8820, age: (t) => cycle(t, T) - 16.5 });
  sparks(g, anims, { n: 90, at: v3(TW.x, H + 0.5, TW.z), dir: v3(0, 1, 0), spread: 0.45, speed: 5.4, life: 1.5, seed: 8840, size: 0.02, age: (t, q) => cycle(t, T) - 16.9 - q * 2.6 });
  // Stich: glühendes Loch, Funken am Einlauf
  embers(g, anims, v3(TW.x, 1.155, TW.z + half(0) - ARCH.T + 0.14), 0.3, 0.24, 8850);
  sparks(g, anims, { n: 40, at: v3(TW.x, 1.22, 0.05), dir: v3(0, 0.8, 1), spread: 0.8, speed: 1.9, life: 0.7, seed: 8860, age: (t, q) => { const c = cycle(t, T); return c > 11.5 ? -1 : cycle(c + q * 1.3, 1.3) - 0.1; } });
  addSoftSmoke(g, daylight, anims, v3(TW.x, H + 1.5, TW.z), { opacity: 0.4, size: 1.05, height: 4, tone: 0.6 });
  return g;
}
