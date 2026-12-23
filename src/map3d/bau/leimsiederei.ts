// Leimsiederei (Epoche 5, s_glue): Im großen Kupferkessel kochen Knochen zu Leim. Ein Drehkran senkt den Korb mit Knochen in den Kessel, hebt ihn
// ausgekocht heraus, schüttet ihn auf den Haufen und holt an der Rutsche neue. Der bernsteinfarbene Leim läuft durch den Hahn und die Rinne in die
// Form auf dem Wagen, erstarrt und rollt ins Trockenhaus; oben hängen die fertigen Leimtafeln im Wind. Meter, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import type { AntikBin } from './antike';
import { antikModel, buildAntikYard, paving, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { addSoftSmoke } from './effekte';
import { spot } from './erz';
import { cord, embers, IRON, IRON_DARK, piece, stack, steam, stretch, swarm } from './esse';
import { cycle, jet, poolMaterial, ribbon, streamMaterial, track, waterMaterial, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { bucket, kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { BEAM, cornice, gableRoof, IRONWORK, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, timberGable, timberWall, treeShield, wall, type Box } from './mittelalter';
import { hofOf, room } from './stahl';
import { barrel, frame, pick, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, firewood, urzeitMaterials, yard } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 4, rim = (a: number) => 3.75 + 0.1 * Math.sin(a * 3 + 0.6) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 10201) - 0.5) * 0.35;
const HOUSE: Box = { x0: -0.75, x1: 3.0, z0: -2.95, z1: -0.95 }, H0 = 2.0, LOFT = H0 + 0.2, H1 = 1.55, EAVE = LOFT + H1, RISE = 1.75;
/** Kessel auf dem Ziegelherd, Kran dahinter. */
const K = v3(-1.55, 0, 0.8), KR = 0.76, TOP = 1.42, FLOOR = 0.78, MAST = v3(-1.55, 0, -0.72), JIB = K.z - MAST.z, BOOM = 3.35;
const TX = 0.6, TAP = v3(K.x + KR + 0.16, 0.86, K.z), TRAY = { w: 0.86, d: 1.08, y: 0.42, h: 0.1 }, OUT = v3(TX, 0.72, K.z);
const HEAP = v3(MAST.x - JIB, 0, MAST.z), LOAD_A = (-138 * Math.PI) / 180, LOAD = v3(MAST.x + Math.sin(LOAD_A) * JIB, 0, MAST.z + Math.cos(LOAD_A) * JIB);
const TANK = v3(-3.12, 0, 1.0), GLUE = 0xd28a2e;

// ── Ablauf ──────────────────────────────────────────
const T = 42, DUMP = 25.4, FILL = 29.6, DRAIN = 22.8, SHUT = 32.2;
const slew = (t: number) => track(cycle(t, T), [[22.6, 0], [25.0, -Math.PI / 2], [26.8, -Math.PI / 2], [28.6, LOAD_A], [32.4, LOAD_A], [37.4, 0]]);
/** Höhe des Korbs (Unterkante). */
const hang = (t: number) => { const c = cycle(t, T); return track(c < 12 ? c + T : c, [[19.6, FLOOR + 0.06], [22.2, 1.78], [24.0, 1.78], [25.1, 1.05], [26.7, 1.05], [27.6, 1.5], [28.7, 0.92], [32.2, 0.92], [33.4, 1.8], [38.4, 1.8], [T + 0.2, FLOOR + 0.06]]); };
/** Leim im Kessel: sinkt beim Ablassen, steigt mit dem frischen Wasser und dem Korb. */
const level = (t: number) => { const c = cycle(t, T); return track(c, [[19.6, 1.24], [21.4, 1.17], [DRAIN + 0.4, 1.17], [SHUT, 0.96], [33.4, 0.96], [39.0, 1.17], [40.2, 1.17], [T, 1.24]]); };
const boil = (t: number) => { const c = cycle(t, T); return c < 3 ? smoothstep(c, 0, 3) : 1 - 0.75 * smoothstep(c, 21, 24); };
/** Wagen: 0 = unter der Rinne, sonst Weg nach hinten ins Haus. */
const cart = (t: number) => { const c = cycle(t, T); return track(c < 12 ? c + T : c, [[37.6, 0], [42.4, 3.0], [T + 4.6, 3.0], [T + 9.4, 0]]); };

// ── Teile ───────────────────────────────────────────
function buildHouse(h: Hof) {
  const { M } = h, { b, m } = M, q = HOUSE, W = q.x1 - q.x0, D = q.z1 - q.z0, cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, wood = (s: number) => shade(BEAM, 10210 + s, 0.09), gate = TX - cx;
  onFace(b, q, 'front', 0, (w) => { wall(M, w, H0, [{ x: gate, y: 0, w: 1.16, h: 1.42, kind: 'open', arch: 'round', T: 0.3 }, { x: 0.86, y: 0.08, w: 0.74, h: 1.7, kind: 'door', arch: 'round', color: 0x7a3f2c }], 10211); b.within(frame(v3(gate, 0, 0)), () => { room(M, 1.16, 1.45, 1.6, 10212); for (const e of [-1, 1]) b.slab(m.stone, e < 0 ? -0.72 : 0.575, e < 0 ? -0.575 : 0.72, 0, 0.9, -0.46, 0.02, pick(QUOIN, 10209 + e).multiplyScalar(0.92), { bev: 0.02 }); }); });
  onFace(b, q, 'back', 0, (w) => wall(M, w, H0, [{ x: -0.7, y: 1.0, w: 0.5, h: 0.72, kind: 'window', arch: 'round' }, { x: 0.8, y: 1.0, w: 0.5, h: 0.72, kind: 'window', arch: 'round' }], 10213));
  onFace(b, q, 'left', 0, (w) => wall(M, w, H0, [], 10214)); onFace(b, q, 'right', 0, (w) => wall(M, w, H0, [{ x: 0, y: 1.0, w: 0.5, h: 0.72, kind: 'window', arch: 'round' }], 10215));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, H0, 10216 + sx * 3 + sz);
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, 0, (w) => cornice(M, w, H0 - 0.06, 10218));
  // Trockenboden: Ständer, dazwischen schräge Lamellen; vorn sind die mittleren Läden offen
  b.slab(m.wood, q.x0 + 0.04, q.x1 - 0.04, H0 + 0.02, LOFT, q.z0 + 0.04, q.z1 - 0.04, wood(1), { bev: 0.02, under: true });
  onFace(b, q, 'back', LOFT, (w) => timberWall(M, w, H1, [], 10220));
  const louvre = (w: number, seed: number) => { const n = b.far ? 4 : 9; for (let i = 0; i < n; i++) b.within(frame(v3(0, 0.12 + ((i + 0.5) / n) * (H1 - 0.24), -0.06), 0, 0.75), () => b.block(m.wood, 0, 0, 0, w, 0.025, ((H1 - 0.2) / n) * 1.15, shade(OAK_LIGHT, seed + i, 0.08), 'x', 0)); };
  const posts = [q.x0 + 0.1, q.x0 + 0.98, cx, q.x1 - 0.98, q.x1 - 0.1];
  for (const [i, x] of posts.entries()) b.block(m.wood, x, LOFT + H1 / 2, q.z1 - 0.1, 0.16, H1, 0.16, wood(5 + i), 'y', 0.12);
  for (const s of [-1, 1]) { const x = s < 0 ? (posts[0] + posts[1]) / 2 : (posts[3] + posts[4]) / 2; b.within(frame(v3(x, LOFT, q.z1 - 0.06)), () => louvre(0.74, 10222 + s)); b.within(frame(v3(s < 0 ? q.x0 + 0.06 : q.x1 - 0.06, LOFT, cz), (s * Math.PI) / 2), () => { for (const e of [-1, 0, 1]) b.block(m.wood, e * (D / 2 - 0.12), H1 / 2, -0.04, 0.15, H1, 0.15, wood(12 + e + s), 'y', 0.12); for (const e of [-1, 1]) b.within(frame(v3((e * (D / 2 - 0.12)) / 2, 0, 0)), () => louvre(D / 2 - 0.27, 10226 + e)); }); }
  const back = q.z0 + 0.5; b.quad(m.wood, v3(posts[1], LOFT, back), v3(posts[3], LOFT, back), v3(posts[3], EAVE, back), v3(posts[1], EAVE, back), shade(OAK, 10230), 0.9, [0, 0], [0.8, 0.6]); for (const s of [-1, 1]) { const x = s < 0 ? posts[1] : posts[3], e = [v3(x, LOFT, q.z1 - 0.1), v3(x, LOFT, back), v3(x, EAVE, back), v3(x, EAVE, q.z1 - 0.1)]; b.quad(m.wood, ...(s < 0 ? e : [e[1], e[0], e[3], e[2]]) as [V, V, V, V], shade(OAK, 10231 + s), 0.9, [0, 0], [0.8, 0.6]); }
  // aufgeklappte Läden vor der offenen Mitte
  for (const s of [-1, 1]) b.within(frame(v3(s < 0 ? posts[1] : posts[3], LOFT, q.z1 + 0.02), s * 1.15), () => b.within(frame(v3(s * 0.32, 0, 0)), () => { louvre(0.56, 10235 + s); for (const e of [-1, 1]) b.block(m.wood, e * 0.29, H1 / 2, -0.06, 0.06, H1 - 0.1, 0.06, shade(0x5b8a6a, e + s), 'y', 0.1); for (const y of [0.08, H1 - 0.08]) b.block(m.wood, 0, y, -0.06, 0.62, 0.07, 0.06, shade(0x5b8a6a, y), 'x', 0.1); }));
  for (const y of [LOFT + 0.03, EAVE - 0.08]) b.block(m.wood, cx, y, q.z1 - 0.1, W, 0.18, 0.18, wood(18 + y), 'x', 0.1);
  for (const z of ROWS) b.block(m.wood, cx, EAVE - 0.2, z, posts[3] - posts[1], 0.06, 0.06, wood(20 + z), 'x', 0.15);
  // Dach mit Lüftungshaube auf dem First
  for (const s of [-1, 1]) b.within(frame(v3(s < 0 ? q.x0 : q.x1, EAVE, cz), (s * Math.PI) / 2), () => timberGable(M, D / 2, RISE, 10240 + s, false));
  const tones = [0xc98a4a, 0xb97a3e, 0xd69a5a, 0xa86c38, 0xc28050]; b.within(frame(v3(cx, 0, cz)), () => gableRoof(M, { L: W / 2 + 0.3, d: D / 2, y: EAVE + 0.05, rise: RISE, over: 0.34, seed: 10245, tones, boards: [-1, 1] }));
  b.within(frame(v3(cx, EAVE + RISE - 0.12, cz)), () => { for (const s of [-1, 1]) { for (const e of [-1, 0, 1]) b.block(m.wood, e * 0.6, 0.3, s * 0.2, 0.1, 0.62, 0.1, wood(30 + e + s), 'y', 0.1); if (!b.far) for (let i = 0; i < 4; i++) b.within(frame(v3(0, 0.2 + i * 0.1, s * 0.2), 0, s * 0.7), () => b.block(m.wood, 0, 0, 0, 1.2, 0.02, 0.11, shade(OAK_LIGHT, i + s), 'x', 0)); } b.slab(m.wood, -0.6, 0.6, 0.1, 0.55, -0.12, 0.12, new THREE.Color(0x4a3526), { bev: 0 }); gableRoof(M, { L: 0.82, d: 0.3, y: 0.62, rise: 0.36, over: 0.14, seed: 10248, tones, w: 0.2, e: 0.2, boards: [-1, 1] }); });
  b.within(frame(v3(q.x1 + 0.03, EAVE + 0.5, cz), Math.PI / 2), () => treeShield(M, 0.56, 0x9a5a24, 10250));
}
/** Reihen der Leimtafeln im Trockenboden. */
const ROWS = [HOUSE.z1 - 0.24, HOUSE.z1 - 0.86];

function buildKettle(h: Hof) {
  const { M, a } = h, { b, m } = M, brick = { bev: 0.02, tile: 2.1 }, white = new THREE.Color(0xffffff), copper = (y: number) => new THREE.Color(0xe08a5c).lerp(new THREE.Color(0x7a5440), y), n = b.far ? 12 : 36;
  b.within(frame(K), () => {
    // runder Ziegelherd, vorn das Schürloch
    const r = KR + 0.24, H = 1.02, gap = 0.42, seg = b.far ? 9 : 26;
    b.grid(m.brick, range(gap, TAU - gap, seg), range(0, H, b.far ? 1 : 3), (q, y) => ({ p: v3(Math.sin(q) * r, y, Math.cos(q) * r), uv: [(q * r) / 2.1, y / 2.1], c: white, s: 0.8 + (0.2 * y) / H }));
    b.grid(m.brick, range(-gap, gap, b.far ? 1 : 6), [0.62, H], (q, y) => ({ p: v3(Math.sin(q) * r, y, Math.cos(q) * r), uv: [(q * r) / 2.1, y / 2.1], c: white }));
    for (const s of [-1, 1]) { const x = Math.sin(gap) * r * s, z = Math.cos(gap) * r; b.slab(m.stone, x - 0.09, x + 0.09, 0, 0.62, z - 0.26, z + 0.06, pick(QUOIN, 10260 + s), { bev: 0.03 }); }
    b.slab(m.stone, -Math.sin(gap) * r - 0.14, Math.sin(gap) * r + 0.14, 0.6, 0.76, Math.cos(gap) * r - 0.2, r + 0.05, pick(QUOIN, 10263), { bev: 0.03, under: true });
    b.quad(m.brick, v3(-0.5, 0.02, 0.2), v3(0.5, 0.02, 0.2), v3(0.5, 0.7, 0.1), v3(-0.5, 0.7, 0.1), new THREE.Color(0x5a4034), 2.1); b.quad(m.stone, v3(-0.5, 0.03, r), v3(0.5, 0.03, r), v3(0.5, 0.03, 0), v3(-0.5, 0.03, 0), new THREE.Color(0x6a5548));
    b.lathe(m.stone, [[r, H - 0.03], [r + 0.05, H - 0.02], [r + 0.05, H + 0.07], [KR + 0.02, H + 0.09]], n, (q) => pick(QUOIN, 10265 + Math.floor(q * 3)));
    // Kupferkessel mit breitem Rand und Nieten
    b.lathe(b.far ? m.wood : a.m.bronze, [[KR + 0.02, H], [KR + 0.03, TOP - 0.05], [KR + 0.1, TOP], [KR + 0.1, TOP + 0.035], [KR, TOP + 0.04], [KR - 0.03, TOP - 0.06], [KR - 0.04, 0.95], [KR - 0.2, FLOOR], [0.001, FLOOR - 0.06]], n, (_q, k) => copper(k < 5 ? 0.05 : 0.35 + (k - 5) * 0.15));
    if (!b.far) for (let i = 0; i < 20; i++) { const q = (i / 20) * TAU; b.blob(a.m.bronze, v3(Math.sin(q) * (KR + 0.035), TOP - 0.14, Math.cos(q) * (KR + 0.035)), 0.02, 0.02, 0.02, new THREE.Color(0xf0a878), i, 1, 0, 6, 4); }
    for (const s of [-1, 1]) if (!b.far) b.tube(a.m.bronze, range(0, Math.PI, 8).map((q) => v3(Math.cos(q) * 0.13, TOP - 0.2 - Math.sin(q) * 0.12, s * (KR + 0.06))), [0.02], copper(0.2), 6);
  });
  stack(b, a.m, v3(K.x - 0.62, 0.6, K.z - 1.0), 0.34, 0.27, 2.35, 10270, { tones: [0xc4704e, 0xb8624a, 0xce8260], soot: 0.4 }); b.slab(m.brick, K.x - 0.82, K.x - 0.42, 0, 0.75, K.z - 1.2, K.z - 0.7, white, brick);
  // Hahn und Rinne zum Wagen
  b.within(frame(TAP), () => { const c = copper(0.1), mat = b.far ? m.wood : a.m.bronze; b.beam(mat, v3(-0.26, 0, 0), v3(0.16, -0.03, 0), 0.11, 0.11, c, { bevel: 0.28 }); });
  const p = v3(TAP.x + 0.1, 0.72, K.z), q = OUT; b.beam(m.wood, p, q.clone().add(v3(0.02, -0.03, 0)), 0.2, 0.03, shade(OAK, 10275), { bevel: 0 }); for (const s of [-1, 1]) b.beam(m.wood, p.clone().add(v3(0, 0.04, s * 0.1)), q.clone().add(v3(0.02, 0.01, s * 0.1)), 0.03, 0.11, shade(OAK, 10276 + s), { bevel: 0.05 });
  for (const s of [-1, 1]) b.beam(m.wood, v3(TAP.x + 0.36, 0, K.z + s * 0.2), v3(TAP.x + 0.36, 0.68, K.z + s * 0.06), 0.06, 0.06, shade(OAK_DARK, 10278 + s), { bevel: 0.1 });
}
/** Schienen des Wagens, Wasserfass auf dem Bock, Knochenkasten mit Rutsche, Haufen ausgekochter Knochen, Tisch mit fertigen Tafeln. */
function buildYard(h: Hof) {
  const { M, t } = h, { b, m } = M, c = (s: number) => shade(OAK, 10280 + s, 0.08), d = (s: number) => shade(OAK_DARK, 10290 + s, 0.08);
  for (const s of [-1, 1]) b.block(m.iron, TX + s * 0.34, 0.12, -0.55, 0.055, 0.06, 4.0, new THREE.Color(IRONWORK), 'z', 0); for (const z of range(-1.2, 1.35, b.far ? 3 : 7)) b.block(m.wood, TX, 0.055, z, 1.0, 0.09, 0.15, d(z), 'x', 0.1);
  for (const s of [-1, 1]) b.block(m.wood, TX + s * 0.34, 0.2, 1.5, 0.1, 0.34, 0.12, d(s), 'y', 0.12); b.block(m.wood, TX, 0.3, 1.46, 0.85, 0.12, 0.1, c(3), 'x', 0.1);
  // Wasserfass auf dem Bock
  b.within(frame(TANK), () => { for (const x of [-0.27, 0.27]) for (const z of [-0.27, 0.27]) b.beam(m.wood, v3(x * 1.25, 0, z * 1.25), v3(x, 1.5, z), 0.1, 0.1, d(x * 9 + z), { bevel: 0.12 }); b.slab(m.wood, -0.38, 0.38, 1.46, 1.54, -0.38, 0.38, c(5), { bev: 0.015, under: true }); if (!b.far) for (const s of [-1, 1]) { b.beam(m.wood, v3(-0.32, 0.4, s * 0.31), v3(0.3, 1.2, s * 0.28), 0.06, 0.07, c(6 + s), { bevel: 0.1 }); } barrel(b, m.parts, v3(0, 1.54, 0), 0.72, 10295); });
  const w0 = v3(TANK.x + 0.3, 1.74, TANK.z), w1 = v3(K.x - KR + 0.12, 1.6, K.z + 0.06); b.beam(m.wood, w0, w1, 0.15, 0.03, c(8), { bevel: 0 }); for (const s of [-1, 1]) b.beam(m.wood, w0.clone().add(v3(0, 0.04, s * 0.075)), w1.clone().add(v3(0, 0.04, s * 0.075)), 0.025, 0.09, c(9 + s), { bevel: 0 });
  // Knochenkasten mit Rutsche
  b.within(frame(LOAD, LOAD_A), () => {
    const y = 1.5; for (const x of [-0.36, 0.36]) for (const z of [0.5, 1.0]) b.block(m.wood, x, y / 2, z, 0.1, y, 0.1, d(x * 7 + z), 'y', 0.12);
    b.beam(m.wood, v3(0, y - 0.04, 1.02), v3(0, y - 0.34, 0.24), 0.62, 0.05, c(12), { bevel: 0 }); for (const s of [-1, 1]) { b.beam(m.wood, v3(s * 0.33, y + 0.02, 1.02), v3(s * 0.24, y - 0.24, 0.24), 0.04, 0.2, c(13 + s), { bevel: 0 }); b.slab(m.wood, s * 0.36 - 0.03, s * 0.36 + 0.03, y - 0.1, y + 0.36, 0.48, 1.06, c(15 + s), { bev: 0.01 }); } b.slab(m.wood, -0.36, 0.36, y - 0.1, y + 0.36, 1.0, 1.06, c(17), { bev: 0.01 });
    if (b.far) b.blob(m.wood, v3(0, y + 0.18, 0.76), 0.3, 0.2, 0.24, new THREE.Color(0xdcc8a0), 3, 1, 0.1, 6, 4); else for (let i = 0; i < 46; i++) b.within(frame(v3((hash01(i) - 0.5) * 0.52, y + 0.12 + hash01(i + 7) * 0.22 * (0.4 + (0.6 * (i % 9)) / 9), 0.56 + hash01(i + 3) * 0.4), hash01(i + 1) * TAU, (hash01(i + 2) - 0.5) * 0.9), () => bone(b, m.stone, 0xd8bc8c, i));
  });
  b.within(frame(HEAP), () => { b.lathe(m.stone, [[0.52, 0], [0.34, 0.12], [0.001, 0.22]], b.far ? 7 : 14, () => new THREE.Color(0xc4b496)); const n = b.far ? 0 : 74; for (let i = 0; i < n; i++) { const q = hash01(i * 3) * TAU, r = Math.sqrt(hash01(i * 3 + 1)) * 0.52; b.within(frame(v3(Math.sin(q) * r, 0.05 + 0.24 * (1 - r / 0.52) + 0.03 * hash01(i), Math.cos(q) * r), hash01(i + 1) * TAU, (hash01(i + 2) - 0.5) * 0.8), () => bone(b, m.stone, 0xfaf2e0, i)); } });
  // Tisch mit fertigen Tafeln, Eimer, Brennholz
  b.within(frame(v3(2.55, 0, 1.0), -0.3), () => {
    for (const x of [-0.62, 0.62]) for (const z of [-0.24, 0.24]) b.block(m.wood, x, 0.34, z, 0.08, 0.68, 0.08, d(x + z), 'y', 0.12); b.slab(m.wood, -0.75, 0.75, 0.66, 0.73, -0.33, 0.33, shade(OAK_LIGHT, 10300), { bev: 0.015, under: true });
    for (let k = 0; k < 3; k++) for (let i = 0; i < (b.far ? 1 : 5 - k); i++) b.within(frame(v3(-0.46 + k * 0.45, 0.745 + (b.far ? 0.04 : i * 0.026), (hash01(i + k) - 0.5) * 0.04), (hash01(i * 3 + k) - 0.5) * 0.25), () => b.block(b.far ? m.wood : AMBER, 0, 0, 0, 0.36, b.far ? 0.1 : 0.02, 0.46, shade(0xd88a2c, i + k * 5, 0.12), 'z', 0));
  });
  bucket(h, v3(-0.55, 0, 2.2), 10305); firewood(t, v3(-3.0, 0, 2.05), 0.75, 6, 4, 0.62, 10306);
  b.within(frame(v3(-0.72, 0, 2.55), 0.4), () => { b.beam(m.wood, v3(0, 0.03, -0.5), v3(0, 0.03, 0.5), 0.04, 0.04, c(20), { bevel: 0.2 }); });
}
/** Knochen entlang Z, 24 cm lang. */
function bone(b: AntikBin, mat: THREE.Material, tint: number, seed: number) {
  const c = shade(tint, seed, 0.08), L = 0.1; b.tube(mat, [v3(0, 0, -L), v3(0, 0, 0), v3(0, 0, L)], [0.024, 0.017, 0.024], c, 5);
  for (const s of [-1, 1]) for (const e of [-1, 1]) b.blob(mat, v3(e * 0.018, 0, s * L), 0.025, 0.022, 0.024, c, seed, 1, 0, 5, 3);
}

// ── Bewegte Teile ───────────────────────────────────
const crane = (h: Hof) => {
  const { b, m } = h.M, c = (s: number) => shade(BEAM, 10310 + s, 0.08), iron = new THREE.Color(IRON_DARK);
  b.beam(m.wood, v3(0, 0.12, 0), v3(0, BOOM + 0.3, 0), 0.2, 0.2, c(1), { up: v3(0, 0, 1), bevel: 0.15 }); b.beam(m.wood, v3(0, BOOM, -0.55), v3(0, BOOM, JIB + 0.16), 0.15, 0.19, c(2), { bevel: 0.1 }); b.beam(m.wood, v3(0, BOOM - 1.0, 0.06), v3(0, BOOM - 0.08, JIB * 0.68), 0.12, 0.14, c(3), { bevel: 0.1 });
  b.slab(m.stone, -0.17, 0.17, BOOM - 0.32, BOOM + 0.02, -0.72, -0.42, pick(QUOIN, 10312), { bev: 0.03, under: true });
  b.within(frame(v3(0, BOOM + 0.05, JIB), 0, 0, Math.PI / 2), () => b.lathe(m.iron, [[0.001, -0.05], [0.13, -0.05], [0.1, 0], [0.13, 0.05], [0.001, 0.05]], b.far ? 7 : 16, () => iron)); for (const y of [0.4, 1.7, BOOM - 0.2]) if (!b.far) b.block(m.iron, 0, y, 0, 0.225, 0.07, 0.225, iron, 'y', 0);
};
/** Seiltrommel am Mast, Achse X. */
const drum = (h: Hof) => { const { b, m } = h.M; b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.24], [0.13, -0.24], [0.13, -0.2], [0.085, -0.19], [0.085, 0.19], [0.13, 0.2], [0.13, 0.24], [0.001, 0.24]], b.far ? 7 : 16, () => shade(OAK_LIGHT, 10315))); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const q = (k / 4) * TAU; b.beam(m.wood, v3(s * 0.28, 0, 0), v3(s * 0.28, Math.sin(q) * 0.3, Math.cos(q) * 0.3), 0.04, 0.04, shade(OAK, k + s), { up: v3(1, 0, 0), bevel: 0.2 }); } };
const wagon = (h: Hof) => {
  const { b, m } = h.M, q = TRAY, iron = new THREE.Color(IRON_DARK);
  for (const s of [-1, 1]) for (const e of [-1, 1]) b.within(frame(v3(s * 0.34, 0.24, e * 0.34), 0, 0, Math.PI / 2), () => b.lathe(m.iron, [[0.001, -0.025], [0.09, -0.025], [0.09, 0.025], [0.001, 0.025]], b.far ? 6 : 14, () => iron));
  for (const e of [-1, 1]) b.block(m.iron, 0, 0.24, e * 0.34, 0.66, 0.035, 0.035, iron, 'x', 0.2); for (const s of [-1, 1]) b.block(m.wood, s * 0.24, 0.31, 0, 0.09, 0.1, q.d - 0.06, shade(OAK, 10320 + s), 'z', 0.1);
  b.slab(m.wood, -q.w / 2, q.w / 2, q.y - 0.05, q.y, -q.d / 2, q.d / 2, shade(OAK_LIGHT, 10322), { bev: 0.01, under: true });
  for (const s of [-1, 1]) { b.slab(m.wood, s * (q.w / 2 - 0.02) - 0.025, s * (q.w / 2 - 0.02) + 0.025, q.y - 0.05, q.y + q.h, -q.d / 2, q.d / 2, shade(OAK, 10324 + s), { bev: 0.01 }); b.slab(m.wood, -q.w / 2, q.w / 2, q.y - 0.05, q.y + q.h, s * (q.d / 2 - 0.02) - 0.025, s * (q.d / 2 - 0.02) + 0.025, shade(OAK, 10326 + s), { bev: 0.01 }); }
};
/** Hebel am Hahn. */
const cock = (h: Hof) => { const { b, m } = h.M, c = new THREE.Color(IRON); b.block(m.iron, 0, 0.05, 0, 0.05, 0.16, 0.05, c, 'y', 0.2); b.block(m.iron, 0.0, 0.13, 0.1, 0.035, 0.03, 0.3, c, 'z', 0.2); };
/** Eine Reihe Leimtafeln an Schnüren, Ursprung = Stange. */
const panes = (h: Hof, seed: number) => {
  const { b, m } = h.M, x0 = HOUSE.x0 + 1.12, x1 = HOUSE.x1 - 1.12, n = b.far ? 3 : 5;
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + (seed % 40 ? 0.5 : 0)) / (n - 0.5)) + (hash01(seed + i) - 0.5) * 0.04, H = b.far ? 0.85 : 0.36; for (let j = 0; j < (b.far ? 1 : 2); j++) { const y = -0.1 - j * 0.42 - H, t = pick([0xe8a03a, 0xc87a22, 0xf0b450, 0xb0641c], seed + i * 3 + j); if (b.far) { b.quad(m.wood, v3(x - 0.13, y, 0), v3(x + 0.13, y, 0), v3(x + 0.13, y + H, 0), v3(x - 0.13, y + H, 0), t); continue; } b.block(AMBER, x, y + H / 2, 0, 0.21, H, 0.012, t, 'y', 0); for (const s of [-1, 1]) b.beam(m.wood, v3(x + s * 0.07, y + H - 0.02, 0), v3(x + s * 0.05, y + H + 0.1, 0), 0.007, 0.007, new THREE.Color(0xf0dcae), { bevel: 0 }); } }
};
/** Erstarrter Leim: bernsteinfarben, lässt Licht durch. */
const AMBER = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0, emissive: 0x9a4c08, emissiveIntensity: 0.4, transparent: true, opacity: 0.9 });
const TORCH = v3(2.72, 0, -0.4);

const spec = (kit: BauKit): AntikYard => ({
  key: 'leimsiederei', distance: 52,
  fires: [{ at: v3(K.x, 0.06, K.z + 0.55), r: 0.34, h: 0.6, light: 5 }, torchFlame(TORCH)],
  moving: [
    { name: 'kran', at: MAST, build: (t, a) => crane(hofOf(kit, t, a)), move: (o, t) => { o.rotation.y = slew(t); } },
    { name: 'trommel', at: MAST.clone().setY(1.18), build: (t, a) => drum(hofOf(kit, t, a)), move: (o, t) => { o.rotation.set(-hang(t) / 0.085, slew(t), 0, 'YXZ'); } },
    { name: 'wagen', at: v3(TX, 0, K.z), build: (t, a) => wagon(hofOf(kit, t, a)), move: (o, t) => { o.position.z = -cart(t); } },
    { name: 'hahn', at: TAP, build: (t, a) => cock(hofOf(kit, t, a)), move: (o, t) => { const c = cycle(t, T); o.rotation.y = (Math.PI / 2) * (smoothstep(c, DRAIN - 0.5, DRAIN) - smoothstep(c, SHUT - 0.5, SHUT)); } },
    ...ROWS.map((z, k) => ({ name: `tafeln${k}`, at: v3(0, EAVE - 0.22, z), build: (t: Hof['t'], a: Hof['a']) => panes(hofOf(kit, t, a), 10320 + k * 20), move: (o: THREE.Object3D, t: number) => { o.rotation.x = Math.sin(t * (1.2 + k * 0.2) + k * 1.7) * 0.07; } })),
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a), { b } = a, { m } = h.M;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x6a5442), 0.4 * spot(x, z, K.x, K.z + 1.1, 1.2)); return 0.94; }, 1);
    buildHouse(h); buildKettle(h); buildYard(h);
    paving(b, a.m, K.x - 0.9, K.x + 0.9, K.z + 0.85, K.z + 1.55, 0.42, 0.07, 10350); kerbs(h, K.x - 0.95, K.x + 0.95, K.z + 0.95, K.z + 1.6, 0.1, 10351, 'lrf');
    b.slab(m.stone, MAST.x - 0.32, MAST.x + 0.32, 0, 0.16, MAST.z - 0.32, MAST.z + 0.32, pick(QUOIN, 10352), { bev: 0.03 }); torchPost(h, TORCH, 10353);
    dressYard(t, R, rim, 40, 62, (x, z) => Math.hypot(x, z) < R - 0.25 && !(x > -0.8 && z < 1.7) && Math.hypot(x - K.x, z - K.z) > 1.3 && !(Math.abs(x + 1.15) < 0.6 && z > 2) && !(Math.abs(x - 1.2) < 0.55 && z > 1.5) && !(Math.abs(x - K.x) < 1.05 && z > 1 && z < 2.6) && Math.hypot(x - HEAP.x, z - HEAP.z) > 0.65 && Math.hypot(x - TANK.x, z - TANK.z) > 0.6 && Math.hypot(x + 3, z - 2.05) > 0.7 && Math.hypot(x - LOAD.x, z - LOAD.z) > 1.2);
  },
});

export const leimsiedereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const LEIMSIEDEREI_WORK: WorkSpot[] = [
  { at: [-1.35, 2.75], face: Math.PI, job: 'schürt das Feuer unter dem Leimkessel', path: [[-1.0, 3.8], [-1.35, 2.75]] },
  { at: [1.42, 0.85], face: -Math.PI / 2, job: 'öffnet den Hahn und streicht den Leim in der Form glatt', path: [[1.1, 3.8], [1.3, 2.2], [1.42, 0.85]] },
];

/** Leim, Blasen, Korb mit Knochen, Wasser. */
function work(g: THREE.Group, kit: BauKit, daylight: DaylightState, anims: Anim[]) {
  const u = urzeitMaterials(kit, false), iron = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.4 });
  // Spiegel im Kessel und Blasen
  const soup = new THREE.Mesh(new THREE.CircleGeometry(KR - 0.045, 40).rotateX(-Math.PI / 2), poolMaterial(anims, 0xb87a34, 0.2)), uv = soup.geometry.getAttribute('uv') as THREE.BufferAttribute, p = soup.geometry.getAttribute('position'); for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) + 2, p.getZ(i) + 2); soup.position.set(K.x, 1.2, K.z); soup.receiveShadow = true; soup.userData.live = true; g.add(soup);
  const N = 46, foam = swarm(g, N, (b) => b.blob(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2 }), v3(0, 0, 0), 1, 0.6, 1, new THREE.Color(0xe8b468), 10400, 1, 0, 9, 5)), at = v3(0, 0, 0);
  // Korb aus Eisenbändern an drei Ketten, darin rohe oder ausgekochte Knochen
  const pail = piece(g, (b) => { const c = new THREE.Color(IRON_DARK), r = 0.4, H = 0.42; for (const [y, q] of [[0.02, 0.32], [0.21, 0.37], [H, r]] as const) b.tube(iron, range(0, TAU, 22).map((e) => v3(Math.sin(e) * q, y, Math.cos(e) * q)), [0.02], c, 5); for (let i = 0; i < 16; i++) { const e = (i / 16) * TAU; b.beam(iron, v3(Math.sin(e) * 0.32, 0.02, Math.cos(e) * 0.32), v3(Math.sin(e) * r, H, Math.cos(e) * r), 0.025, 0.012, c, { bevel: 0 }); } for (let i = 0; i < 3; i++) { const e = (i / 3) * TAU; b.beam(iron, v3(Math.sin(e) * r, H, Math.cos(e) * r), v3(0, 0.98, 0), 0.018, 0.018, c, { bevel: 0 }); } b.tube(iron, range(0, TAU, 10).map((e) => v3(Math.sin(e) * 0.05, 1.02 + Math.cos(e) * 0.05, 0)), [0.014], c, 5); });
  // Boden aus zwei Klappen
  const flaps = [-1, 1].map((s) => { const o = new THREE.Group(); o.position.set(s * 0.3, 0.02, 0); pail.add(o); piece(o, (b) => { for (let i = 0; i < 4; i++) b.beam(iron, v3(-s * (0.03 + i * 0.08), 0, -0.26 + (3 - i) * -0.012), v3(-s * (0.03 + i * 0.08), 0, 0.26 + (3 - i) * 0.012), 0.02, 0.012, new THREE.Color(IRON_DARK), { bevel: 0 }); b.beam(iron, v3(0, 0, 0), v3(-s * 0.29, 0, 0), 0.03, 0.014, new THREE.Color(IRON), { bevel: 0 }); }); return o; });
  const load = (tint: number, seed: number) => { const o = new THREE.Group(); pail.add(o); piece(o, (b) => { for (let i = 0; i < 34; i++) { const e = hash01(seed + i * 3) * TAU, r = Math.sqrt(hash01(seed + i * 3 + 1)) * 0.27; b.within(frame(v3(Math.sin(e) * r, 0.06 + hash01(seed + i) * 0.3, Math.cos(e) * r), hash01(i + 1) * TAU, (hash01(i + 2) - 0.5) * 1.2), () => bone(b, u.stone, tint, seed + i)); } }); return o; };
  const raw = load(0xd8bc8c, 10410), done = load(0xfaf2e0, 10460);
  const M1 = 26, clean = swarm(g, M1, (b) => bone(b, u.stone, 0xfaf2e0, 1)), fresh = swarm(g, M1, (b) => bone(b, u.stone, 0xd8bc8c, 2)), e = new THREE.Euler();
  const chain = cord(g, iron, 0.018, 0x9aa0a6), chain2 = cord(g, iron, 0.018, 0x9aa0a6);
  // Leim: Hahn – Rinne – Form
  const run = streamMaterial(anims, GLUE, 0.5, { streak: 0xffd890, amount: 0.5, fine: 0.7, rough: 0.18 }), way = [v3(TAP.x + 0.14, 0.835, K.z), v3(TAP.x + 0.2, 0.79, K.z), v3(TAP.x + 0.22, 0.755, K.z), v3(OUT.x - 0.02, 0.725, K.z), v3(OUT.x + 0.05, 0.7, K.z), v3(OUT.x + 0.085, 0.6, K.z), v3(OUT.x + 0.095, TRAY.y + 0.03, K.z)], L = wayLength(way);
  const flow = ribbon(way, (k) => (k < 0.3 ? 0.07 : k < 0.7 ? 0.13 : 0.08), run.mat); g.add(flow);
  const glue = new THREE.MeshStandardMaterial({ color: GLUE, roughness: 0.14, emissive: 0x7a3c06, emissiveIntensity: 0.35 }), cake = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), glue), slab = new THREE.Mesh(new THREE.BoxGeometry(TRAY.w - 0.1, 1, TRAY.d - 0.1), glue); for (const o of [cake, slab]) { o.receiveShadow = true; o.userData.live = true; g.add(o); }
  // Wasser aus dem Fass
  const wet = waterMaterial(anims, 1.6), w0 = v3(TANK.x + 0.34, 1.775, TANK.z), w1 = v3(K.x - KR + 0.12, 1.635, K.z + 0.06), water = ribbon([w0, w1], 0.12, wet), pourIn = jet(0.05, wet); g.add(water, pourIn);
  const wetColor = new THREE.Color(GLUE), setColor = new THREE.Color(0xa8641c), c0 = new THREE.Color(0xc4853a), c1 = new THREE.Color(0xa09a80), soupMat = soup.material as THREE.MeshStandardMaterial;
  const step = (time: number) => {
    const c = cycle(time, T), y = level(time), heat = boil(time), a = slew(time), X = MAST.x + Math.sin(a) * JIB, Z = MAST.z + Math.cos(a) * JIB, low = hang(time), open = smoothstep(c, DUMP - 0.3, DUMP) - smoothstep(c, 26.6, 27.4);
    soup.position.y = y; soupMat.color?.copy(c0).lerp(c1, smoothstep(c, 34, 39) - smoothstep(c < 12 ? c + T : c, 41, T + 8));
    for (let i = 0; i < N; i++) { const P = 0.9 + hash01(i) * 0.9, k = cycle(time + hash01(i + 5) * P, P) / P, n = Math.floor((time + hash01(i + 5) * P) / P), q = hash01(i * 7 + (n % 97) * 13) * TAU, r = Math.sqrt(hash01(i * 11 + (n % 89) * 5)) * (KR - 0.12), s = (0.03 + 0.05 * hash01(i + 9)) * Math.sin(Math.min(1, k * 1.15) * Math.PI) * heat; if (s < 0.004) foam.hide(i); else foam.put(i, at.set(K.x + Math.sin(q) * r, y - 0.004, K.z + Math.cos(q) * r), undefined, s); } foam.done();
    pail.position.set(X, low, Z); pail.rotation.y = a; flaps.forEach((o, i) => { o.rotation.z = (i ? 1 : -1) * open * 1.35; });
    stretch(chain, v3(X, low + 1.05, Z), v3(X, BOOM - 0.02, Z)); stretch(chain2, v3(X, BOOM + 0.17, Z), v3(MAST.x + Math.sin(a) * 0.1, BOOM + 0.13, MAST.z + Math.cos(a) * 0.1));
    raw.visible = c > FILL + 0.6 || c < 12; done.visible = c >= 12 && c < DUMP + 0.25;
    // Knochen fallen aus dem Korb, rutschen aus dem Kasten nach
    for (let i = 0; i < M1; i++) {
      const s1 = c - DUMP - hash01(i) * 0.35, q = hash01(i + 3) * TAU, r = Math.sqrt(hash01(i + 4)) * 0.24, h0 = 1.1 + hash01(i + 6) * 0.25, ground = 0.3 - r * 0.3, fall = h0 - 4.9 * s1 * s1, sink = s1 > 2.5 ? (s1 - 2.5) * 0.12 : 0; e.set(s1 < 0.45 ? s1 * 5 + i : 2.2 + i, i * 1.3, i * 0.7);
      if (s1 < 0 || sink > 0.3) clean.hide(i); else clean.put(i, at.set(HEAP.x + Math.sin(q) * r * (1 + Math.min(s1, 0.5)), Math.max(ground, fall) - sink, HEAP.z + Math.cos(q) * r * (1 + Math.min(s1, 0.5))), e);
      const s2 = c - FILL - (i / M1) * 1.5, k = clamp(s2 / 0.7, 0, 1), f = clamp((s2 - 0.7) / 0.28, 0, 1), side = (hash01(i + 8) - 0.5) * 0.34, along = lerp(0.8, 0.22, k * k) - f * 0.22, dx = Math.sin(LOAD_A), dz = Math.cos(LOAD_A), Y = lerp(1.56, 1.24, k * k) - f * f * 0.12; e.set(s2 * 4, LOAD_A + i, i);
      if (s2 < 0 || s2 > 1.1) fresh.hide(i); else fresh.put(i, at.set(LOAD.x + dx * along + dz * side * (1 - f * 0.4), Y, LOAD.z + dz * along - dx * side * (1 - f * 0.4)), e);
    } clean.done(); fresh.done();
    // Leim läuft aus, breitet sich in der Form aus, wird dunkler und fest
    run.set(c >= DRAIN ? (c - DRAIN) * 0.85 : -1, c > SHUT ? (c - SHUT) * 0.7 : -1); flow.visible = c >= DRAIN && c < SHUT + L / 0.6;
    const fillUp = clamp((c - DRAIN - 1.6) / (SHUT - DRAIN), 0, 1), full = c < 12 ? 1 : fillUp, spread = smoothstep(fillUp, 0, 0.32), hz = K.z - cart(time), inTray = c < 4.4 || c > DRAIN + 1.6;
    cake.visible = inTray && spread < 0.999 && c > 12; cake.position.set(TX + 0.08 * (1 - spread), TRAY.y + 0.008, hz); cake.scale.set(0.05 + spread * 0.32, 1, 0.05 + spread * 0.44);
    slab.visible = inTray && full > 0.3; const th = 0.075 * smoothstep(full, 0.28, 1) + 0.006; slab.scale.y = th; slab.position.set(TX, TRAY.y + th / 2 + 0.002, hz);
    const set = c < 12 ? 1 : smoothstep(c, SHUT + 0.6, 37.4); glue.color.copy(wetColor).lerp(setColor, set); glue.roughness = 0.12 + set * 0.2;
    // frisches Wasser
    const on = c > 33.6 && c < 39; water.visible = pourIn.visible = on; pourIn.position.set(w1.x + 0.02, w1.y, w1.z); pourIn.scale.set(1, w1.y - y, 1);
  };
  step(0); anims.push(step);
  steam(g, daylight, anims, v3(K.x, TOP - 0.1, K.z), (t) => cycle(t, 3.2), { n: 26, size: 0.75, height: 1.5, during: 2.6, life: 2.4 });
  embers(g, anims, v3(K.x, 0.07, K.z + 0.5), 0.6, 0.6, 10480);
}
/** Leimsiederei fürs Spiel. */
export function buildLeimsiederei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  work(g, kit, daylight, anims);
  addSoftSmoke(g, daylight, anims, v3(K.x - 0.62, 3.1, K.z - 1.0), { opacity: 0.4, size: 0.65, height: 2.8, tone: 0.7 });
  return g;
}
