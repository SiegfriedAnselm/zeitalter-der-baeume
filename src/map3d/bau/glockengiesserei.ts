// Glockengießerei (Epoche 5, s_bellfoundry): auf der Steinterrasse der gemauerte Schmelzofen mit Kuppel und hohem Schlot. Ablauf: Der Ofen
// wird angestochen, die Bronze läuft durch die Rinne und die schwenkbare Tülle oben in die Glockenform. Ist sie gefüllt und erstarrt,
// schwenkt die Tülle weg, der Aufzug hebt den Lehmmantel ab und darunter steht die goldene Glocke. Ihr Wagen rollt in die Halle, kommt mit
// einem neuen Lehmkern zurück, der Mantel senkt sich wieder. Im Glockenstuhl läutet derweil eine fertige Glocke, vorn dreht die Schablone
// den nächsten Kern rund. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import type { P2 } from './antike';
import { antikModel, buildAntikYard, paving, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { addSoftSmoke } from './effekte';
import { spot } from './erz';
import { cord, embers, hotMetal, IRON_DARK, piece, stack, stretch } from './esse';
import { cycle, moltenMaterial, ribbon, track, wayLength } from './fliessen';
import type { BauKit } from './kit';
import { arcStones, cutout } from './kultur';
import { climber, kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { BEAM, cornice, gableRoof, IRONWORK, joists, OAK, OAK_DARK, OAK_LIGHT, onFace, pyramidRoof, QUOIN, quoins, railing, timberGable, timberWall, treeShield, wall, type Box } from './mittelalter';
import { CART, cartWheel, flatCart, hofOf, room, sheave } from './stahl';
import { frame, pick, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 5.4, rim = (a: number) => 5.05 + 0.12 * Math.sin(a * 3 + 2.6) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 10501) - 0.5) * 0.4;
const TER: Box = { x0: -5.15, x1: -1.45, z0: -3.95, z1: -0.1 }, TY = 1.55, OVEN = v3(-3.25, TY, -1.95), OR = 1.32;
const P = v3(0.35, 0, 0.75), WAG = 1.3, BED = CART.bed, IN = 3.75, HALL: Box = { x0: 2.55, x1: 5.0, z0: -0.7, z1: 2.2 }, STONE = 2.45, EAVE = 3.3, RISE = 1.75;
const BEAM_Y = 4.75, POST = 1.02, LEG = 1.16;
/** Rinne vom Stichloch bis zum Drehpunkt der Tülle; Tülle bis über den Einguss. */
const RUN = [v3(OVEN.x + 1.0, 2.62, OVEN.z + 0.62), v3(-1.72, 2.57, -0.98), v3(-1.12, 2.51, -0.74)], PIN = v3(-1.12, 0, -0.74), TIP = v3(P.x - 0.03, 2.4, P.z - 0.03), RW = 0.17;
const BELFRY = v3(1.45, 0, -3.1), LOAM = v3(-2.4, 0, 2.9);
/** Halber Umriss der Glocke: Radius, Höhe. */
const BELL: P2[] = [[0.6, 0], [0.605, 0.04], [0.55, 0.14], [0.475, 0.3], [0.42, 0.52], [0.385, 0.76], [0.365, 0.92], [0.31, 1.03], [0.2, 1.09], [0.001, 1.1]];
const BRONZE_GOLD = 0xf0b45c, CLAY = [0xb98a64, 0xab7d58, 0xc69a72];

// ── Ablauf ──────────────────────────────────────────
const T = 54, FLOW = 0.95, LEN = wayLength(RUN), SPOUT = Math.hypot(TIP.x - PIN.x, TIP.z - PIN.z), START = 2, AT = START + (LEN + SPOUT) / FLOW, STOP = 13;
const swing = (t: number) => track(cycle(t, T), [[17, 0], [19, 1], [T - 2, 1], [T, 0]]);
const lift = (t: number) => track(cycle(t, T), [[25, 0], [30, 1], [44.5, 1], [50, 0]]) * 1.85;
const cart = (t: number) => track(cycle(t, T), [[30.5, P.x], [36, IN], [39, IN], [44.3, P.x]]);
const ring = (t: number) => { const c = cycle(t, T), k = smoothstep(c, 29.5, 32) * (1 - smoothstep(c, 41, 47)); return 0.62 * k * Math.sin(c * 2.9); };

// ── Teile ───────────────────────────────────────────
function buildTerrace(h: Hof) {
  const { M, a } = h, { b, m } = M, q = TER, cz = (q.z0 + q.z1) / 2;
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, 0, (w) => { wall(M, w, TY, f === 'front' ? [{ x: 0.95, y: 0, w: 0.95, h: 1.15, kind: 'door', arch: 'round', color: 0x7a5432 }] : [], 201 + w); cornice(M, w, TY - 0.14, 202); });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, TY - 0.14, 203 + sx * 3 + sz);
  b.quad(m.stone, v3(q.x0, TY - 0.01, q.z1), v3(q.x1, TY - 0.01, q.z1), v3(q.x1, TY - 0.01, q.z0), v3(q.x0, TY - 0.01, q.z0), new THREE.Color(0xb8a688)); paving(b, a.m, q.x0 + 0.04, q.x1 - 0.04, q.z0 + 0.04, q.z1 - 0.04, 0.62, TY + 0.03, 204);
  // Treppe an der Front
  const n = 7; for (let i = 0; i < n; i++) b.slab(m.stone, q.x0 + 0.15, q.x0 + 1.25, 0, TY * (1 - (i + 1) / (n + 1)), q.z1 + i * 0.26, q.z1 + (i + 1) * 0.26, pick(QUOIN, 205 + i), { bev: 0.025 });
  for (const s of [0, 1]) b.beam(m.rubble, v3(q.x0 + (s ? 1.36 : 0.05), TY - 0.35, q.z1 + 0.1), v3(q.x0 + (s ? 1.36 : 0.05), 0.12, q.z1 + n * 0.26 + 0.05), 0.2, 0.75, new THREE.Color(0xf0e2c8), { bevel: 0 });
  railing(M, [v3(q.x0 + 1.4, TY, q.z1 - 0.1), v3(q.x0 + 2.2, TY, q.z1 - 0.1), v3(q.x0 + 2.95, TY, q.z1 - 0.1)], 212, 0.92); railing(M, [v3(q.x0 + 0.1, TY, q.z1 - 0.12), v3(q.x0 + 0.1, TY, cz + 0.4), v3(q.x0 + 0.1, TY, q.z0 + 0.12)], 213, 0.92);
}
/** Kuppelofen aus Backstein mit Eisenbändern, Feuermaul vorn, Schlot hinten. */
function buildOven(h: Hof) {
  const { M, a } = h, { b, m } = M, white = new THREE.Color(0xffffff), n = b.far ? 10 : 36, dome = (e: number, k = 1): P2 => [Math.cos(e) * OR * k, 0.62 + Math.sin(e) * 1.12 * k];
  b.within(frame(OVEN), () => {
    b.lathe(m.stone, [[OR + 0.16, 0], [OR + 0.16, 0.2], [OR + 0.06, 0.24]], n, (q) => pick(QUOIN, 220 + Math.floor(q * 3)));
    const prof: P2[] = [[OR + 0.02, 0.22], [OR, 0.62], ...range(0.12, Math.PI / 2 - 0.01, b.far ? 3 : 10).map((e) => dome(e))], len = [0]; prof.forEach((p, i) => { if (i) len.push(len[i - 1] + Math.hypot(p[0] - prof[i - 1][0], p[1] - prof[i - 1][1])); });
    b.grid(m.brick, range(0, TAU, n), range(0, prof.length - 1, prof.length - 1), (q, i) => ({ p: v3(Math.sin(q) * prof[i][0], prof[i][1], Math.cos(q) * prof[i][0]), uv: [(q / TAU) * 4, len[i] / 2.1], c: white.clone().lerp(new THREE.Color(0x5a4038), 0.35 * smoothstep(prof[i][1], 1.2, 1.8)), s: 0.92 + 0.08 * Math.sin(q * 3) }), { closed: true });
    if (!b.far) for (let k = 0; k < 4; k++) b.within(frame(v3(0, 0, 0), (k * Math.PI) / 4 + 0.35), () => b.tube(m.iron, range(0.06, Math.PI - 0.06, 16).map((e) => v3(Math.cos(e) * (OR + 0.02), 0.62 + Math.sin(e) * 1.14, 0)), [0.03], new THREE.Color(IRON_DARK), 5));
    b.lathe(m.iron, [[OR + 0.015, 0.55], [OR + 0.05, 0.56], [OR + 0.05, 0.68], [OR + 0.01, 0.7]], n, () => new THREE.Color(IRON_DARK));
    // Feuermaul
    b.within(frame(v3(-0.15, 0, OR + 0.16)), () => { wall(M, 1.2, 1.25, [{ x: 0, y: 0.32, w: 0.66, h: 0.68, kind: 'open', arch: 'round', brick: true, T: 0.35 }], 221, { mat: 'brick', dry: true }); for (const s of [-1, 1]) b.quad(m.brick, v3(s * 0.6, 0, s > 0 ? 0 : -0.7), v3(s * 0.6, 0, s > 0 ? -0.7 : 0), v3(s * 0.6, 1.25, s > 0 ? -0.7 : 0), v3(s * 0.6, 1.25, s > 0 ? 0 : -0.7), white, 2.1); b.slab(m.stone, -0.68, 0.68, 1.25, 1.36, -0.8, 0.07, pick(QUOIN, 222), { bev: 0.03, under: true }); b.quad(m.brick, v3(-0.4, 0.3, -0.42), v3(0.4, 0.3, -0.42), v3(0.4, 1.1, -0.42), v3(-0.4, 1.1, -0.42), new THREE.Color(0x4a2014), 2.1); b.quad(m.stone, v3(-0.34, 0.33, 0), v3(0.34, 0.33, 0), v3(0.34, 0.33, -0.42), v3(-0.34, 0.33, -0.42), new THREE.Color(0x3a2a22)); });
    // Fuchs zum Schlot
    b.slab(m.brick, -1.35, -0.35, 0, 1.15, -1.75, -0.8, white, { bev: 0.03, tile: 2.1 });
  });
  stack(b, a.m, v3(OVEN.x - 0.95, TY, OVEN.z - 1.45), 0.5, 0.32, 5.0, 230, { tones: [0xc4704e, 0xb8624a, 0xce8260], soot: 0.4 });
  // Holzstapel für den Ofen
  for (let j = 0; j < 4; j++) for (let k = 0; k < 6 - j; k++) b.beam(m.wood, v3(-2.05 + 0.0, TY + 0.13 + j * 0.15, -3.75 + (k + j / 2) * 0.17), v3(-1.55, TY + 0.13 + j * 0.15, -3.75 + (k + j / 2) * 0.17), 0.16, 0.15, shade(OAK, 235 + j * 7 + k, 0.14), { bevel: 0.3 });
}
/** Rinne auf Eisenböcken; `len` entlang +Z ab dem Ursprung, Oberfläche des Metalls bei y = 0. */
function gutter(h: Hof, L: number, seed: number, end = false) {
  const { b, m } = h.M, w = RW, c = (s: number) => shade(0x9a7f68, seed + s, 0.09);
  b.slab(m.stone, -w / 2 - 0.06, w / 2 + 0.06, -0.13, -0.035, 0, L, c(1), { bev: 0, under: true });
  for (const s of [-1, 1]) { const n = b.far ? 1 : Math.max(1, Math.round(L / 0.35)); for (let k = 0; k < n; k++) b.slab(m.stone, s * (w / 2 + 0.045) - 0.045, s * (w / 2 + 0.045) + 0.045, -0.12, 0.06, (k / n) * L + 0.004, ((k + 1) / n) * L - 0.004, c(k * 3 + s), { bev: 0.018 }); b.block(m.iron, s * (w / 2 + 0.1), -0.03, L / 2, 0.02, 0.09, L - 0.05, new THREE.Color(IRON_DARK), 'z', 0); }
  if (end) b.slab(m.stone, -w / 2 - 0.09, w / 2 + 0.09, -0.12, 0.06, L, L + 0.07, c(40), { bev: 0.02, under: true });
}
function buildRun(h: Hof) {
  const { b, m } = h.M;
  for (let i = 0; i + 1 < RUN.length; i++) { const p = RUN[i], d = RUN[i + 1].clone().sub(p); b.within(frame(p, Math.atan2(d.x, d.z), Math.atan2(-d.y, Math.hypot(d.x, d.z))), () => gutter(h, d.length() + (i ? 0.02 : 0.04), 240 + i * 50)); }
  // Stütze auf der Terrasse, Säule am Drehpunkt
  b.slab(m.stone, -1.88, -1.56, TY, 2.43, -1.14, -0.82, pick(QUOIN, 246), { bev: 0.03 });
  b.within(frame(v3(PIN.x, 0, PIN.z)), () => { b.lathe(m.stone, [[0.34, -0.03], [0.34, 0.2], [0.24, 0.28], [0.2, 0.4], [0.19, 2.05], [0.26, 2.16], [0.28, 2.27], [0.001, 2.28]], b.far ? 9 : 22, (q, k) => pick(QUOIN, 247 + k + Math.floor(q))); });
}
/** Aufzug über dem Gussplatz: links und rechts je ein Bock, der breitbeinig über der Wagenbahn steht, Balken entlang X, Haspel am linken Bock. */
function buildHoist(h: Hof) {
  const { b, m } = h.M, wd = (s: number) => shade(OAK_DARK, 260 + s, 0.07), at = (y: number) => lerp(LEG, 0.12, y / BEAM_Y);
  for (const s of [-1, 1]) {
    const x = P.x + s * POST;
    for (const f of [-1, 1]) { b.beam(m.wood, v3(x, 0.08, P.z + f * LEG), v3(x, BEAM_Y, P.z + f * 0.12), 0.19, 0.19, wd(s + f), { bevel: 0.12 }); b.block(m.stone, x, 0.09, P.z + f * LEG, 0.42, 0.24, 0.42, pick(QUOIN, 261 + s + f), 'y', 0.1); }
    for (const y of [2.75, 3.7]) b.block(m.wood, x, y, P.z, 0.12, 0.13, at(y) * 2 + 0.2, wd(5 + y), 'z', 0.1);
    b.beam(m.wood, v3(x, BEAM_Y - 0.75, P.z), v3(x - s * 0.7, BEAM_Y + 0.02, P.z), 0.13, 0.13, wd(8 + s), { bevel: 0.1 });
  }
  for (const s of [-1, 1]) b.block(m.wood, P.x, BEAM_Y + 0.1, P.z + s * 0.17, POST * 2 + 0.8, 0.26, 0.14, wd(10 + s), 'x', 0.1);
  b.block(m.iron, P.x, BEAM_Y + 0.02, P.z, 0.06, 0.06, 0.5, new THREE.Color(IRON_DARK), 'z', 0.2);
}
function buildHall(h: Hof) {
  const { M } = h, { b, m } = M, q = HALL, cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, W = q.x1 - q.x0, D = q.z1 - q.z0, dz = P.z - cz;
  onFace(b, q, 'left', 0, (w) => {
    wall(M, w, STONE, [{ x: dz, y: 0, w: 1.72, h: 2.15, kind: 'open', arch: 'round', T: 0.4 }], 281); b.within(frame(v3(dz, 0, 0)), () => room(M, 1.72, 2.15, W - 0.12, 282)); joists(M, w, STONE + 0.02, 0.12, 283);
    b.within(frame(v3(0, STONE + 0.06, 0.12)), () => { timberWall(M, w, EAVE - STONE - 0.06, [{ x: 0, y: 0.18, w: 0.75, h: 0.55, shutters: true }], 284, { mid: 0.42 }); b.within(frame(v3(0, EAVE - STONE - 0.06, 0)), () => timberGable(M, w / 2, RISE, 285, false)); });
    b.within(frame(v3(0, EAVE + 0.62, 0.23)), () => treeShield(M, 0.6, 0x7a3f8a, 286));
  });
  for (const f of ['front', 'back', 'right'] as const) onFace(b, q, f, 0, (w) => { wall(M, w, STONE, [{ x: 0, y: 0.95, w: 0.75, h: 1.05, kind: 'window', arch: 'round' }], 287 + w); cornice(M, w, STONE - 0.1, 288); b.within(frame(v3(0, STONE + 0.06, 0.08)), () => { timberWall(M, w, EAVE - STONE - 0.06, f === 'right' ? [] : [{ x: 0, y: 0.18, w: 0.75, h: 0.55, flowers: 0xf0c04a }], 289 + w, { mid: 0.42 }); if (f === 'right') b.within(frame(v3(0, EAVE - STONE - 0.06, 0)), () => timberGable(M, w / 2, RISE, 291, true)); }); });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, STONE - 0.1, 292 + sx * 3 + sz);
  b.within(frame(v3(cx, 0, cz)), () => gableRoof(M, { L: W / 2 + 0.36, d: D / 2 + 0.06, y: EAVE, rise: RISE, over: 0.34, seed: 295, boards: [-1, 1] }));
  // Dachreiter mit Glöckchen
  b.within(frame(v3(cx + 0.1, EAVE + RISE - 0.28, cz)), () => { for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) b.block(m.wood, x, 0.55, z, 0.09, 1.1, 0.09, shade(BEAM, x * 7 + z), 'y', 0.1); b.slab(m.wood, -0.38, 0.38, 0.32, 0.4, -0.38, 0.38, shade(OAK, 1), { bev: 0.01, under: true }); for (let k = 0; k < 4; k++) b.within(frame(v3(0, 0, 0), (k * Math.PI) / 2), () => b.slab(m.wood, -0.34, 0.34, -0.2, 0.34, 0.28, 0.33, shade(OAK_LIGHT, k), { bev: 0 })); b.within(frame(v3(0, 1.1, 0)), () => pyramidRoof(M, 0.46, 0.85, 296, { w: 0.2, e: 0.2 })); b.blob(b.far ? m.wood : m.gold, v3(0, 2.02, 0), 0.07, 0.09, 0.07, new THREE.Color(0xf0c050), 1, 1, 0, 9, 6); b.within(new THREE.Matrix4().makeTranslation(0, 0.56, 0).multiply(new THREE.Matrix4().makeScale(0.36, 0.36, 0.36)), () => bell(h)); });
  b.within(frame(v3(q.x1 - 0.55, 0, q.z1 + 0.02)), () => climber(h, 0.7, 2.7, 420, 297, 0xf0f0ff));
}
/** Glocke mit Krone, Zierbändern und Schlagring; Unterkante bei y = 0. */
function bell(h: Hof, tone = BRONZE_GOLD, mat?: THREE.Material) {
  const { b, m } = h.M, c = new THREE.Color(tone), g = mat ?? (b.far ? m.iron : m.gold), n = b.far ? 9 : 34;
  b.lathe(g, [[0.52, 0.03], ...BELL], n, (_a, k) => (k === 0 ? c.clone().multiplyScalar(0.5) : c));
  if (b.far) return;
  b.lathe(g, [[0.001, 0.8], [0.3, 0.75], [0.42, 0.3], [0.52, 0.03]], 22, () => c.clone().multiplyScalar(0.4));
  for (const [y, r] of [[0.16, 0.544], [0.2, 0.523], [0.84, 0.38], [0.9, 0.374]]) b.lathe(g, [[r - 0.01, y - 0.014], [r + 0.013, y], [r - 0.012, y + 0.014]], 30, () => c.clone().multiplyScalar(1.12));
  for (let k = 0; k < 3; k++) b.within(frame(v3(0, 1.08, 0), (k * Math.PI) / 3), () => b.tube(g, range(0, Math.PI, 8).map((a) => v3(Math.cos(a) * 0.13, Math.sin(a) * 0.17, 0)), [0.032], c, 6));
}
/** Glockenstuhl: Eichengerüst mit Satteldach, darin die große und zwei kleine Glocken. */
function buildBelfry(h: Hof) {
  const { M } = h, { b, m } = M, W = 1.5, D = 0.62, H = 2.75, wd = (s: number) => shade(BEAM, 300 + s, 0.08);
  b.within(frame(BELFRY), () => {
    b.slab(m.stone, -W - 0.3, W + 0.3, -0.03, 0.2, -D - 0.3, D + 0.3, pick(QUOIN, 301), { bev: 0.03, tile: 1.3 });
    for (const x of [-W, 0.42, W]) for (const s of [-1, 1]) { b.beam(m.wood, v3(x, 0.2, s * D), v3(x, H, s * D * 0.8), 0.18, 0.18, wd(x * 3 + s), { bevel: 0.12 }); }
    for (const s of [-1, 1]) { b.block(m.wood, 0, H, s * D * 0.8, W * 2 + 0.4, 0.2, 0.18, wd(8 + s), 'x', 0.1); b.block(m.wood, 0, 0.42, s * D, W * 2, 0.15, 0.14, wd(10 + s), 'x', 0.1); for (const [x0, x1] of [[-W, 0.42], [W, 0.42]]) b.beam(m.wood, v3(x0, 0.5, s * D), v3(lerp(x0, x1, 0.45), H - 0.7, s * D * 0.86), 0.11, 0.11, wd(12 + x0 + s), { bevel: 0.1 }); }
    for (const x of [-W, 0.42, W]) b.block(m.wood, x, H - 0.55, 0, 0.16, 0.16, D * 1.8, wd(16 + x), 'z', 0.1);
    b.within(frame(v3(0, 0, 0)), () => gableRoof(M, { L: W + 0.4, d: D + 0.1, y: H + 0.08, rise: 0.8, over: 0.28, seed: 305, boards: [-1, 1], w: 0.24, e: 0.24 }));
    // zwei kleine fertige Glocken
    for (const [i, [y, k]] of [[1.42, 0.6], [0.62, 0.46]].entries()) { b.within(new THREE.Matrix4().makeTranslation(0.96, y, 0).multiply(new THREE.Matrix4().makeScale(k, k, k)), () => bell(h, i ? 0xd89a3c : BRONZE_GOLD)); b.block(m.wood, 0.96, y + k * 1.32, 0, 1.0, 0.13, 0.13, wd(20 + i), 'x', 0.1); }
  });
}
/** Lehmkern, den die Schablone rund zieht: Platte, Kern, Spindel. */
function buildLoam(h: Hof) {
  const { b, m } = h.M;
  b.within(frame(LOAM), () => {
    arcStones(b, m.stone, { r0: 0.5, r1: 0.88, y0: -0.03, y1: 0.25, a0: 0, a1: TAU }, 0.55, (s) => pick(QUOIN, s), 310, { outer: true, bev: 0.03 });
    b.within(frame(v3(0, 0.25, 0)), () => b.lathe(m.stone, BELL.map(([r, y]): P2 => [Math.max(0.001, r - 0.02), y]), b.far ? 9 : 30, (q, k) => shade(CLAY[(k + 1) % 3], Math.floor(q * 3) + k, 0.05)));
    b.block(m.iron, 0, 1.05, 0, 0.06, 1.7, 0.06, new THREE.Color(IRON_DARK), 'y', 0.25);
  });
}
const template = (h: Hof) => {
  const { b, m } = h.M, y0 = 0.02, inner = BELL.slice(0, 8).map(([r, y]): P2 => [r + 0.02, y + y0]), shape: P2[] = [...inner, [0.36, 1.32], [0.92, 1.32], [0.92, y0]];
  cutout(b, m.wood, shape, 0.05, shade(OAK_LIGHT, 320));
  b.block(m.wood, 0.42, 1.4, 0, 1.1, 0.1, 0.1, shade(OAK, 321), 'x', 0.12); b.block(m.iron, 0, 1.4, 0, 0.16, 0.16, 0.16, new THREE.Color(IRON_DARK), 'y', 0.2); b.beam(m.wood, v3(0.92, 0.8, 0), v3(1.22, 0.8, 0), 0.06, 0.06, shade(OAK, 322), { bevel: 0.25 });
};
/** Lehmmantel der Form mit Eisenreifen, Einguss und zwei Steigern; Unterkante bei y = 0. */
const MH = 1.62;
const mantle = (h: Hof) => {
  const { b, m } = h.M, n = b.far ? 10 : 34, clay = (q: number, k: number) => shade(CLAY[(k + Math.floor(q * 1.3)) % 3], k * 7 + Math.floor(q * 4), 0.05);
  b.lathe(m.stone, [[0.66, 0.02], [0.79, 0], [0.8, 0.12], [0.74, 0.35], [0.67, 0.7], [0.62, 1.05], [0.54, 1.27], [0.4, 1.38], [0.24, 1.42], [0.22, MH - 0.06], [0.24, MH], [0.13, MH], [0.1, MH - 0.08], [0.001, MH - 0.09]], n, (q, k) => (k > 10 ? new THREE.Color(0x3a2a20) : clay(q, k)));
  for (const [y, r] of [[0.2, 0.775], [0.62, 0.69], [1.02, 0.63]]) b.lathe(m.iron, [[r - 0.02, y - 0.045], [r + 0.022, y - 0.045], [r + 0.012, y + 0.045], [r - 0.03, y + 0.045]], n, () => new THREE.Color(IRON_DARK));
  for (const s of [-1, 1]) { b.within(frame(v3(s * 0.36, 1.36, 0)), () => b.lathe(m.stone, [[0.085, 0], [0.075, 0.13], [0.045, 0.13], [0.04, 0.09], [0.001, 0.09]], b.far ? 6 : 12, (_q, k) => (k > 1 ? new THREE.Color(0x3a2a20) : clay(0, k)))); }
  // Bügel zum Heben, quer über dem Einguss
  for (const s of [-1, 1]) { b.beam(m.iron, v3(0, 1.0, s * 0.62), v3(0, 1.62, s * 0.5), 0.05, 0.07, new THREE.Color(IRONWORK), { up: v3(1, 0, 0), bevel: 0.1 }); b.beam(m.iron, v3(0, 1.62, s * 0.5), v3(0, 2.05, s * 0.03), 0.05, 0.05, new THREE.Color(IRONWORK), { up: v3(1, 0, 0), bevel: 0.1 }); }
};
const winch = (h: Hof) => {
  // Haspel, Achse Z (Mitte im Ursprung), vorn das Handkreuz
  const { b, m } = h.M; b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.5], [0.13, -0.5], [0.13, 0.5], [0.001, 0.5]], b.far ? 7 : 16, (q) => shade(OAK, 330 + Math.floor(q * 2), 0.1))); b.block(m.iron, 0, 0, 0.14, 0.05, 0.05, 2.3, new THREE.Color(IRON_DARK), 'z', 0.2);
  for (let k = 0; k < 4; k++) { const q = (k / 4) * TAU; b.beam(m.wood, v3(0, 0, 1.24), v3(Math.cos(q) * 0.5, Math.sin(q) * 0.5, 1.24), 0.06, 0.06, shade(OAK_LIGHT, 333 + k), { bevel: 0.2 }); }
};

const WHEELS = [-1, 1].flatMap((s) => [-1, 1].map((f) => v3(f * CART.axle, CART.r, s * ((CART.w * WAG) / 2 + 0.06))));
const yawTo = Math.atan2(TIP.x - PIN.x, TIP.z - PIN.z), dropTo = Math.atan2(RUN[2].y - TIP.y, SPOUT);
const spec = (kit: BauKit): AntikYard => ({
  key: 'glockengiesserei', distance: 62,
  fires: [{ at: OVEN.clone().add(v3(-0.15, 0.36, OR + 0.0)), r: 0.2, h: 0.55, light: 6 }, torchFlame(v3(2.1, 0, 3.35))],
  moving: [
    { name: 'mantel', at: v3(P.x, BED, P.z), build: (t, a) => mantle(hofOf(kit, t, a)), move: (o, t) => { o.position.y = lift(t); } },
    { name: 'wagen', at: P, ry: Math.PI / 2, build: (t, a) => a.b.within(new THREE.Matrix4().makeScale(WAG, 1, 0.9), () => flatCart(hofOf(kit, t, a).M, 340)), move: (o, t) => { o.position.z = cart(t) - P.x; } },
    ...WHEELS.map((w, i) => ({ name: `rad${i}`, at: w.clone().add(P), ry: Math.PI / 2, build: (t: Hof['t'], a: Hof['a']) => cartWheel(hofOf(kit, t, a).M, i), move: (o: THREE.Object3D, t: number) => { o.position.z = cart(t) - P.x; o.rotation.x = (cart(t) - P.x) / CART.r; } })),
    { name: 'tuelle', at: v3(PIN.x, RUN[2].y, PIN.z), build: (t, a) => { const h = hofOf(kit, t, a); a.b.within(frame(v3(0, 0, 0), yawTo, dropTo), () => gutter(h, SPOUT - 0.05, 350)); a.b.block(h.M.m.iron, 0, -0.17, 0, 0.24, 0.1, 0.24, new THREE.Color(IRON_DARK), 'y', 0.1); }, move: (o, t) => { o.rotation.y = 1.25 * swing(t); } },
    { name: 'schablone', at: LOAM.clone().setY(0.25), build: (t, a) => template(hofOf(kit, t, a)), move: (o, t) => { o.rotation.y = t * 0.55; } },
    { name: 'gelaeut', at: BELFRY.clone().add(v3(-0.55, 2.18, 0)), build: (t, a) => { const h = hofOf(kit, t, a), { b, m } = h.M; b.block(m.wood, 0, 0.02, 0, 1.75, 0.2, 0.2, shade(OAK_DARK, 360), 'x', 0.12); b.within(new THREE.Matrix4().makeTranslation(0, -1.42, 0).multiply(new THREE.Matrix4().makeScale(1.05, 1.05, 1.05)), () => bell(h)); }, move: (o, t) => { o.rotation.x = ring(t); } },
    { name: 'kloeppel', at: BELFRY.clone().add(v3(-0.55, 1.75, 0)), build: (t, a) => { const { b, m } = hofOf(kit, t, a).M; b.beam(m.iron, v3(0, 0, 0), v3(0, -0.98, 0), 0.05, 0.05, new THREE.Color(IRON_DARK), { bevel: 0.2 }); b.blob(m.iron, v3(0, -0.98, 0), 0.085, 0.1, 0.085, new THREE.Color(IRON_DARK), 1, 1, 0, b.far ? 5 : 10, b.far ? 3 : 7); }, move: (o, t) => { const q = ring(t); o.position.set(0, 0.43 - 0.43 * Math.cos(q), -0.43 * Math.sin(q)); o.rotation.x = ring(t - 0.28) * 1.12; } },
    { name: 'haspel', at: v3(P.x - POST, 1.15, P.z), build: (t, a) => winch(hofOf(kit, t, a)), move: (o, t) => { o.rotation.z = lift(t) / 0.13; } },
    { name: 'rolle', at: v3(P.x, BEAM_Y + 0.02, P.z), ry: Math.PI, build: (t, a) => a.b.within(frame(v3(0, 0, 0), Math.PI / 2), () => sheave(hofOf(kit, t, a).M, 0.19, 0.1, 365)), move: (o, t) => { o.rotation.z = lift(t) / 0.19; } },
    { name: 'rolle2', at: v3(P.x - POST - 0.15, BEAM_Y + 0.02, P.z), ry: Math.PI, build: (t, a) => a.b.within(frame(v3(0, 0, 0), Math.PI / 2), () => sheave(hofOf(kit, t, a).M, 0.15, 0.1, 366)), move: (o, t) => { o.rotation.z = lift(t) / 0.15; } },
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a), { b } = a;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x8a5c40), 0.4 * Math.max(spot(x, z, LOAM.x, LOAM.z, 1.7), spot(x, z, P.x, P.z, 2))); return 0.93; }, 0.95);
    const x0 = P.x - 1.15, z0 = P.z - 0.92, z1 = P.z + 0.92; paving(b, a.m, x0, HALL.x0 + 0.02, z0, z1, 0.6, 0.08, 370); kerbs(h, x0 - 0.05, HALL.x0 - 0.05, z0 - 0.05, z1 + 0.05, 0.12, 371, 'lfb');
    buildTerrace(h); buildOven(h); buildRun(h); buildHoist(h); buildHall(h); buildBelfry(h); buildLoam(h);
    torchPost(h, v3(2.1, 0, 3.35), 372);
    // Lehmgrube im Kasten neben der Schablone
    b.within(frame(v3(-3.55, 0, 3.05), 0.35), () => { const { m } = h.M; for (const s of [-1, 1]) { b.slab(m.wood, -0.6, 0.6, 0, 0.42, s * 0.42 - 0.03, s * 0.42 + 0.03, shade(OAK, 373 + s), { bev: 0.01 }); b.slab(m.wood, s * 0.6 - 0.03, s * 0.6 + 0.03, 0, 0.42, -0.42, 0.42, shade(OAK, 376 + s), { bev: 0.01 }); } b.grid(m.stone, range(-0.57, 0.57, b.far ? 2 : 9), range(0.39, -0.39, b.far ? 2 : 7), (x, z) => ({ p: v3(x, 0.3 + 0.16 * soft(x * 3 + 10, z * 3 + 10, 374), z), uv: [x, z], c: shade(CLAY[1], Math.round(x * 9) + Math.round(z * 9) * 11, 0.08) })); });
    dressYard(t, R, rim, 46, 70, (x, z) => Math.hypot(x, z) < R - 0.3 && !(z > 3 && Math.abs(x + 0.2) < 0.85) && (z > 2.6 && Math.hypot(x - LOAM.x, z - LOAM.z) > 1.4 && Math.hypot(x + 3.55, z - 3.05) > 0.9 && Math.abs(x - 2.1) > 0.4 || z < -3.6 && x > 3.4));
  },
});

export const glockengiessereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const GLOCKENGIESSEREI_WORK: WorkSpot[] = [
  { at: [-0.8, 3.5], face: -1.9, job: 'führt die Schablone um den Lehmkern', path: [[-0.4, 5.2], [-0.5, 4.4], [-0.8, 3.5]] },
  { at: [P.x - POST, 2.75], face: Math.PI, job: 'kurbelt den Lehmmantel hoch', path: [[0.4, 5.2], [0.3, 3.6], [P.x - POST, 2.75]] },
];

function work(g: THREE.Group, anims: Anim[]) {
  // Bronze in Rinne, Tülle, Einguss und Steigern
  const lay = (p: V[]) => p.map((q) => q.clone().add(v3(0, 0.004, 0))), run = moltenMaterial(anims, 0xb08040), out = moltenMaterial(anims, 0xb08040);
  g.add(ribbon(lay(RUN), RW, run.mat));
  const arm = new THREE.Group(); arm.position.set(PIN.x, RUN[2].y, PIN.z); arm.rotation.y = 0; g.add(arm);
  const tip = v3(TIP.x - PIN.x, TIP.y - RUN[2].y, TIP.z - PIN.z), u = tip.clone().setY(0).normalize(); arm.add(ribbon([v3(0, 0.004, 0).addScaledVector(u, -0.06), tip.clone().addScaledVector(u, -0.05), tip.clone().add(v3(0, -0.05, 0)).addScaledVector(u, 0.02), tip.clone().add(v3(0, -(TIP.y - BED - MH) - 0.09, 0)).addScaledVector(u, 0.045)], (k) => (k < 0.5 ? RW : 0.1), out.mat));
  const glow = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }), cups = [[0, MH - 0.05, 0.125], [-0.36, 1.36 + 0.115, 0.055], [0.36, 1.36 + 0.115, 0.055]].map(([x, y, r]) => { const o = new THREE.Mesh(new THREE.CircleGeometry(r, 14).rotateX(-Math.PI / 2), glow); o.position.set(P.x + x, BED + y, P.z); o.userData.live = true; g.add(o); return { o, y: BED + y }; });
  // Glocke, neuer Kern
  const hot = hotMetal(); hot.mat.metalness = 0.6; hot.mat.roughness = 0.3;
  const cast = piece(g, (b) => bell({ M: { b, m: { gold: hot.mat, iron: hot.mat } } } as unknown as Hof, BRONZE_GOLD, hot.mat)), clay = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), core = piece(g, (b) => { b.lathe(clay, BELL.map(([r, y]): P2 => [Math.max(0.001, r - 0.05), y * 0.97]), 26, (q, k) => shade(CLAY[k % 3], Math.floor(q * 3) + k, 0.05)); });
  const base = piece(g, (b) => b.lathe(clay, [[0.72, 0], [0.7, 0.07], [0.001, 0.075]], 26, (q) => shade(CLAY[1], Math.floor(q * 3), 0.06)));
  const rope = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), r1 = cord(g, rope, 0.027), r2 = cord(g, rope, 0.027), r3 = cord(g, rope, 0.027);
  stretch(r2, v3(P.x, BEAM_Y + 0.21, P.z), v3(P.x - POST - 0.15, BEAM_Y + 0.17, P.z)); stretch(r3, v3(P.x - POST - 0.3, BEAM_Y + 0.02, P.z), v3(P.x - POST - 0.13, 1.15, P.z));
  const step = (t: number) => {
    const c = cycle(t, T), head = (c - START) * FLOW, tail = Math.max(-1, (c - STOP) * FLOW * 1.2);
    run.set(head, tail, 1); out.set(head - LEN, Math.max(-1, tail - LEN), 1); arm.rotation.y = 1.25 * swing(t);
    const heat = track(c, [[AT, 0], [AT + 4.5, 1], [15, 1], [24, 0]]); glow.opacity = Math.min(1, heat * 3); glow.color.setRGB(1, 0.25 + 0.6 * heat, 0.05 + 0.35 * heat); cups.forEach(({ o }) => { o.visible = heat > 0.01; });
    const fresh = c > 24 && c < 37.5; cast.visible = fresh; core.visible = c >= 37.5 && c < 50.2; base.visible = true;
    hot.set(track(c, [[24, 0.5], [33, 0.0]])); for (const o of [cast, core]) o.position.set(cart(t), BED + 0.075, P.z); base.position.set(cart(t), BED, P.z);
    stretch(r1, v3(P.x, BED + 2.03 + lift(t), P.z), v3(P.x, BEAM_Y - 0.16, P.z));
  };
  step(0); anims.push(step);
}

/** Glockengießerei fürs Spiel. */
export function buildGlockengiesserei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  work(g, anims);
  embers(g, anims, OVEN.clone().add(v3(-0.15, 0.345, OR - 0.04)), 0.6, 0.4, 380);
  addSoftSmoke(g, daylight, anims, v3(OVEN.x - 0.95, TY + 5.4, OVEN.z - 1.45), { opacity: 0.48, size: 0.85, height: 3.6, tone: 0.6 });
  // Dampf aus der Form, solange der Guss erstarrt
  addSoftSmoke(g, daylight, anims, v3(P.x, BED + MH + 0.1, P.z), { opacity: 0.14, size: 0.45, height: 1.2 });
  return g;
}
