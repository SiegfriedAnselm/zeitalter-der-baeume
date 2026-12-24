// Bogner (Epoche 5, s_longbow): schmales Handwerkerhaus mit steinernem Erdgeschoss und auskragendem Fachwerk, oben die offene Trockenlaube, in der die
// Langbögen hängen. Rechts die Schießbahn: Eine Winde spannt die Armbrust, aus dem Kasten fällt ein Bolzen in die Rinne, der Schuss trifft
// die Strohscheibe, ein Stößel drückt den Bolzen wieder heraus und er rutscht in der Holzrinne zurück in den Korb. Meter, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import type { AntikBin } from './antike';
import { antikModel, buildAntikYard, paving, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { addSoftSmoke } from './effekte';
import { spot } from './erz';
import { cord, IRON, IRON_DARK, piece, stack, stretch } from './esse';
import { cycle, track } from './fliessen';
import { shavings } from './holz';
import { hash01, type BauKit } from './kit';
import { cutout } from './kultur';
import { target } from './krieger';
import { kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { BEAM, gableRoof, IRONWORK, OAK, OAK_DARK, OAK_LIGHT, onFace, quoins, railing, SHINGLE, timberGable, timberWall, wall, type Box } from './mittelalter';
import { bendingBow, drawn, stave, YEW } from './pfeilbogen';
import { hofOf, room } from './stahl';
import { barrel, frame, range, RED, shade, soft, TAU, v3, type V } from './teile';
import { basket, dressYard, ROPE, STRAW, urzeitMaterials, yard } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 4, rim = (a: number) => 3.75 + 0.1 * Math.sin(a * 3 + 2.2) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 10001) - 0.5) * 0.35;
const LOW: Box = { x0: -3.05, x1: 0.75, z0: -2.95, z1: -0.75 }, H0 = 2.25, UP: Box = { x0: -3.2, x1: 0.9, z0: -3.05, z1: -0.32 }, H1 = 1.95, EAVE = H0 + 0.24 + H1, RISE = 1.95;
/** Schießbahn: Armbrust auf dem Bock, Scheibe hinten, dazwischen die Rücklaufrinne. */
const LX = 2.2, AIM = 1.22, STAND = 1.75, BUTT = -2.55, PROD = STAND - 0.62, HALF = 0.62;
const GUTTER = [v3(LX, 0.78, BUTT + 0.24), v3(LX, 0.34, 0.75)], CROP = v3(LX, 0, 1.02);

// ── Ablauf ──────────────────────────────────────────
const T = 17, SHOT = 9.2, HIT = SHOT + 0.2, PUSH = 11.2, FULL = 0.62;
/** Auszug der Sehne: gekurbelt in Zügen, beim Schuss schlagartig los und kurz nachschwingend. */
const pull = (t: number) => { const c = cycle(t, T); if (c < 6.6) { const k = clamp((c - 0.8) / 5.6, 0, 1) * 7, n = Math.floor(k); return (FULL * (n + smoothstep(k - n, 0, 0.75))) / 7; } if (c < SHOT) return FULL; const a = c - SHOT; return a < 0.05 ? FULL * (1 - a / 0.05) : 0.1 * Math.exp(-(a - 0.05) * 5) * Math.sin((a - 0.05) * 60); };
const crank = (t: number) => { const c = cycle(t, T); return c < SHOT + 0.8 ? (pull(Math.min(c, SHOT - 0.01) + 0) / FULL) * 7 * TAU * 0.5 : track(c, [[SHOT + 0.8, 7 * TAU * 0.5], [SHOT + 3.2, 0]]); };
const hookZ = (q: number) => PROD - drawn(HALF, q).hook;

// ── Einzelteile ─────────────────────────────────────
/** Langbogen, steht entlang Y, Griff im Ursprung, Rücken nach +Z. */
export function longbow(b: AntikBin, mats: { wood: THREE.Material; rope: THREE.Material }, L: number, seed: number, strung = true) {
  const h = L / 2, n = b.far ? 4 : 18, at = (k: number) => v3(0, k * h * 0.985, -0.1 * L * k * k * (strung ? 1 : 0.25)), pts = range(-1, 1, n).map(at), radii = range(-1, 1, n).map((k) => L * (0.006 + 0.0105 * Math.sqrt(1 - Math.min(1, k * k) * 0.94)) * (b.far ? 1.6 : 1));
  b.tube(mats.wood, pts, radii, shade(YEW[seed % 3], seed, 0.08), 7);
  if (b.far) return;
  for (const e of [-1, 1]) b.tube(mats.wood, [at(e * 0.95), at(e * 1.01)], [L * 0.0085, L * 0.004], new THREE.Color(0xf6ead0), 6);
  b.tube(mats.rope, [at(-0.07), at(0.07)], [L * 0.0195], new THREE.Color([0xa8442c, 0x3f7a6a, 0x3d5f94][seed % 3]), 8);
  if (strung) b.tube(mats.rope, [at(-0.97), at(0.97)], [0.006], new THREE.Color(0xfff6e2), 4);
}
/** Säule der Armbrust samt Schaft: Schaft entlang Z, Bug bei z = 0 zeigt nach -Z. */
function crossbowStock(b: AntikBin, m: { wood: THREE.Material; iron: THREE.Material }, L: number, seed: number) {
  const c = shade(0x9c5f38, seed, 0.06), iron = new THREE.Color(IRON);
  b.beam(m.wood, v3(0, -0.035, -0.04), v3(0, -0.035, L * 0.62), 0.08, 0.1, c, { bevel: 0.15 }); b.beam(m.wood, v3(0, -0.04, L * 0.6), v3(0, -0.11, L), 0.07, 0.1, c, { h1: 0.15, bevel: 0.15 });
  if (b.far) return;
  for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.022, 0.018, 0), v3(s * 0.022, 0.018, L * 0.5), 0.016, 0.014, new THREE.Color(0xf4e4c4), { bevel: 0 });
  b.tube(m.iron, range(0, Math.PI, 8).map((a) => v3(Math.cos(a) * 0.075, -0.04, -0.05 - Math.sin(a) * 0.17)), [0.013], iron, 5);
  b.tube(m.iron, [v3(0, -0.09, L * 0.5), v3(0, -0.17, L * 0.62), v3(0, -0.16, L * 0.86)], [0.012], iron, 5);
}
/** Ruhende Armbrust zum Aushängen. */
export function crossbow(b: AntikBin, m: { wood: THREE.Material; iron: THREE.Material; rope: THREE.Material }, L: number, seed: number) {
  const d = drawn(L * 0.42, 0); crossbowStock(b, m, L, seed);
  for (const s of [-1, 1]) { b.tube(m.iron, range(0, 1, b.far ? 2 : 8).map((k) => { const p = d.at(k); return v3(p.x * s, 0, -p.y); }), range(0.024, 0.012, b.far ? 2 : 8), new THREE.Color(0xc4ccd4), 6); if (!b.far) b.tube(m.rope, [v3(d.tip.x * s, 0.0, -d.tip.y), v3(0, 0.02, -d.hook)], [0.006], new THREE.Color(0xfff6e2), 4); }
}
/** Bolzen entlang Z, Spitze nach -Z, Länge 0,42 m. */
function bolt(b: AntikBin, m: { wood: THREE.Material; iron: THREE.Material; plant: THREE.Material }, seed: number) {
  const c = new THREE.Color([RED, 0xfff6e6][seed % 2]);
  b.tube(m.wood, [v3(0, 0, -0.16), v3(0, 0, 0.21)], [0.0145], shade(0xf0c890, seed, 0.07), 6);
  b.within(frame(v3(0, 0, -0.16), 0, -Math.PI / 2), () => b.lathe(m.iron, [[0.017, -0.03], [0.026, 0.015], [0.001, 0.09]], 4, () => new THREE.Color(IRON)));
  for (const s of [-1, 1]) for (const f of [-1, 1]) { const q = [v3(s * 0.012, 0.004, 0.06), v3(s * 0.012, 0.004, 0.2), v3(s * 0.052, 0.012, 0.2), v3(s * 0.045, 0.012, 0.12)]; b.quad(m.plant, ...(f * s > 0 ? q : [q[1], q[0], q[3], q[2]]) as [V, V, V, V], c); }
}

// ── Haus ────────────────────────────────────────────
function buildHouse(h: Hof) {
  const { M, a } = h, { b, m } = M, q = LOW, u = UP, y1 = H0 + 0.24, wood = (s: number) => shade(BEAM, 10010 + s, 0.09), cx = (u.x0 + u.x1) / 2, cz = (u.z0 + u.z1) / 2, W = u.x1 - u.x0;
  onFace(b, q, 'front', 0, (w) => { wall(M, w, H0, [{ x: -0.86, y: 0.08, w: 0.8, h: 1.82, kind: 'door', arch: 'round', color: 0x3f7a6a }, { x: 0.48, y: 0.82, w: 1.5, h: 1.12, kind: 'open', arch: 'flat', T: 0.3 }], 10020); b.within(frame(v3(0.48, 0.7, 0)), () => room(M, 1.5, 1.2, 1.5, 10021)); });
  onFace(b, q, 'back', 0, (w) => wall(M, w, H0, [{ x: 0.7, y: 1.1, w: 0.5, h: 0.75, kind: 'window', arch: 'round' }], 10022));
  onFace(b, q, 'left', 0, (w) => wall(M, w, H0, [{ x: 0, y: 1.1, w: 0.5, h: 0.75, kind: 'window', arch: 'round' }], 10023)); onFace(b, q, 'right', 0, (w) => wall(M, w, H0, [], 10024));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, H0, 10025 + sx * 3 + sz);
  // Ladentisch: heruntergeklappter Laden, darüber ein zweiter als Vordach
  const sx = (q.x0 + q.x1) / 2 + 0.48; b.slab(m.wood, sx - 0.8, sx + 0.8, 0.76, 0.83, q.z1 - 0.05, q.z1 + 0.42, shade(OAK_LIGHT, 10030), { bev: 0.015, under: true });
  for (const s of [-1, 1]) b.beam(m.wood, v3(sx + s * 0.68, 0.38, q.z1 + 0.02), v3(sx + s * 0.68, 0.76, q.z1 + 0.36), 0.07, 0.07, wood(s), { bevel: 0.1 });
  b.within(frame(v3(sx - 0.42, 0.9, q.z1 + 0.32), 0.5), () => crossbow(b, { ...m, rope: h.t.m.rope }, 0.62, 10032)); b.within(frame(v3(sx + 0.42, 0.9, q.z1 + 0.32), -0.35), () => crossbow(b, { ...m, rope: h.t.m.rope }, 0.62, 10033));
  // Auskragung mit Balkenköpfen
  b.slab(m.wood, u.x0, u.x1, H0, y1, u.z0, u.z1, wood(5), { bev: 0.02, under: true });
  for (const x of range(u.x0 + 0.15, u.x1 - 0.15, b.far ? 3 : 8)) b.beam(m.wood, v3(x, H0 + 0.02, q.z1 - 0.1), v3(x, H0 + 0.02, u.z1 + 0.09), 0.15, 0.17, wood(x * 5), { bevel: 0.12 });
  for (const x of [q.x0 + 0.14, -1.45, q.x1 - 0.14]) b.beam(m.wood, v3(x, H0 - 0.62, q.z1 + 0.06), v3(x, H0 - 0.04, u.z1 - 0.06), 0.14, 0.15, wood(x * 7), { bevel: 0.12 });
  // Obergeschoss: links Kammer mit Fenster, rechts die offene Laube
  const split = -1.75, half = split - u.x0;
  onFace(b, u, 'back', y1, (w) => timberWall(M, w, H1, [{ x: 0.9, y: 0.7, w: 0.7, h: 0.8, shutters: true }], 10040));
  onFace(b, u, 'left', y1, (w) => timberWall(M, w, H1, [{ x: 0, y: 0.7, w: 0.75, h: 0.85, shutters: true, flowers: 0xe0503a }], 10041)); onFace(b, u, 'right', y1, (w) => timberWall(M, w, H1, [], 10042));
  b.within(frame(v3(u.x0 + half / 2, y1, u.z1)), () => timberWall(M, half, H1, [{ x: 0, y: 0.7, w: 0.75, h: 0.85, shutters: true, flowers: 0xe0503a }], 10043));
  const back = u.z0 + 0.9; b.quad(m.plaster, v3(split, y1, back), v3(u.x1 - 0.1, y1, back), v3(u.x1 - 0.1, EAVE, back), v3(split, EAVE, back), new THREE.Color(0xe8d4aa), 2.4, [0, 0], [0.86, 0.7]);
  b.quad(m.wood, v3(split, y1, u.z1), v3(split, y1, back), v3(split, EAVE, back), v3(split, EAVE, u.z1), shade(OAK, 10044), 0.9, [0, 0], [0.8, 0.6]); b.quad(m.wood, v3(u.x1 - 0.1, y1, back), v3(u.x1 - 0.1, y1, u.z1), v3(u.x1 - 0.1, EAVE, u.z1), v3(u.x1 - 0.1, EAVE, back), shade(OAK, 10045), 0.9, [0, 0], [0.8, 0.6]);
  for (const [i, x] of [split + 0.08, (split + u.x1) / 2, u.x1 - 0.09].entries()) { b.block(m.wood, x, y1 + H1 / 2, u.z1 - 0.06, 0.17, H1, 0.17, wood(20 + i), 'y', 0.12); if (!b.far) for (const s of [-1, 1]) if (x + s * 0.4 > split && x + s * 0.4 < u.x1) b.beam(m.wood, v3(x, EAVE - 0.5, u.z1 - 0.06), v3(x + s * 0.42, EAVE - 0.06, u.z1 - 0.06), 0.1, 0.11, wood(24 + i + s), { bevel: 0.1 }); }
  b.block(m.wood, (split + u.x1) / 2, EAVE - 0.05, u.z1 - 0.06, u.x1 - split, 0.2, 0.2, wood(28), 'x', 0.1); b.block(m.wood, (split + u.x1) / 2, EAVE - 0.16, u.z1 - 0.42, u.x1 - split, 0.07, 0.07, wood(29), 'x', 0.15);
  railing(M, [v3(split + 0.1, y1, u.z1 - 0.06), v3((split + u.x1) / 2, y1, u.z1 - 0.06), v3(u.x1 - 0.1, y1, u.z1 - 0.06)], 10050, 0.5);
  // Dach mit Giebeln, Schornstein
  for (const s of [-1, 1]) b.within(frame(v3(s < 0 ? u.x0 : u.x1, EAVE, cz), (s * Math.PI) / 2), () => timberGable(M, (u.z1 - u.z0) / 2, RISE, 10055 + s, false));
  b.within(frame(v3(cx, 0, cz)), () => gableRoof(M, { L: W / 2 + 0.32, d: (u.z1 - u.z0) / 2, y: EAVE + 0.05, rise: RISE, over: 0.36, seed: 10060, boards: [-1, 1] }));
  stack(b, a.m, v3(-2.55, EAVE + 0.35, -2.35), 0.34, 0.3, 2.1, 10065, { tones: [0xc4704e, 0xb8624a, 0xce8260], soot: 0.3 });
}
const SIGN = v3(UP.x1 + 0.62, EAVE - 0.5, UP.z1 - 0.2);
/** Goldene Armbrust am Ausleger. */
const sign = (h: Hof) => {
  const { b, m } = h.M, g = b.far ? m.wood : m.gold, gold = new THREE.Color(0xffcf5a), d = drawn(0.36, 0.1);
  for (const s of [-1, 1]) b.block(m.iron, s * 0.26, -0.09, 0, 0.018, 0.18, 0.018, new THREE.Color(IRONWORK), 'y', 0);
  b.within(frame(v3(0, -0.52, 0)), () => { cutout(b, m.wood, range(0, TAU * 0.96, 24).map((q) => [Math.sin(q) * 0.42, Math.cos(q) * 0.42] as [number, number]), 0.05, new THREE.Color(0x2d5f9e)); for (const f of [1, -1]) { b.beam(g, v3(0, -0.3, f * 0.045), v3(0, 0.26, f * 0.045), 0.07, 0.03, gold, { up: v3(0, 0, 1), bevel: 0.1 }); for (const s of [-1, 1]) { b.tube(g, range(0, 1, 7).map((k) => { const p = d.at(k); return v3(p.x * s, p.y + 0.2, f * 0.05); }), range(0.032, 0.016, 7), gold, 6); b.tube(g, [v3(d.tip.x * s, d.tip.y + 0.2, f * 0.05), v3(0, d.hook + 0.2, f * 0.05)], [0.012], gold, 4); } } });
};

// ── Hof ─────────────────────────────────────────────
function buildLane(h: Hof) {
  const { M, t } = h, { b, m } = M, c = (s: number) => shade(OAK_DARK, 10070 + s, 0.08), o = (s: number) => shade(OAK, 10090 + s, 0.08), iron = new THREE.Color(IRON_DARK);
  // Bock der Armbrust
  b.block(m.wood, LX, 0.56, STAND, 0.15, 1.12, 0.15, c(1), 'y', 0.12); for (const [x, z] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { b.beam(m.wood, v3(LX + x * 0.46, 0.05, STAND + z * 0.46), v3(LX + x * 0.06, 0.62, STAND + z * 0.06), 0.09, 0.09, c(3 + x + z * 2), { bevel: 0.1 }); b.beam(m.wood, v3(LX, 0.05, STAND), v3(LX + x * 0.56, 0.05, STAND + z * 0.56), 0.12, 0.1, c(8 + x + z), { bevel: 0.1 }); }
  b.block(m.iron, LX, 1.12, STAND, 0.2, 0.1, 0.2, iron, 'y', 0.1);
  b.within(frame(v3(LX, AIM, PROD)), () => crossbowStock(b, m, 1.3, 10075));
  // Bolzenkasten über der Rinne: schräger Schacht
  const mz = PROD + 0.33; for (const s of [-1, 1]) { b.slab(m.wood, LX + s * 0.052 - 0.01, LX + s * 0.052 + 0.01, AIM + 0.06, AIM + 0.4, mz - 0.22, mz + 0.24, shade(OAK_LIGHT, 10076 + s), { bev: 0.004 }); b.block(m.wood, LX + s * 0.052, AIM + 0.02, mz + 0.2, 0.02, 0.14, 0.05, c(12 + s), 'y', 0); }
  if (!b.far) for (let i = 0; i < 4; i++) b.within(frame(v3(LX, AIM + 0.13 + i * 0.065, mz + 0.0)), () => bolt(b, m, i + 1));
  // Rinne und Korb
  const [p, r] = GUTTER; b.beam(m.wood, p.clone().add(v3(0, -0.03, 0)), r.clone().add(v3(0, -0.03, 0)), 0.2, 0.03, o(1), { bevel: 0 }); for (const s of [-1, 1]) b.beam(m.wood, p.clone().add(v3(s * 0.1, 0.02, 0)), r.clone().add(v3(s * 0.1, 0.02, 0)), 0.03, 0.12, o(3 + s), { bevel: 0.05 });
  for (const k of [0.12, 0.5, 0.92]) { const e = p.clone().lerp(r, k); for (const s of [-1, 1]) b.beam(m.wood, v3(LX + s * 0.17, 0, e.z), v3(LX + s * 0.05, e.y - 0.03, e.z), 0.06, 0.06, c(16 + k * 9 + s), { bevel: 0.1 }); }
  b.within(frame(CROP), () => { basket(t, 0.2, 0.26, 10080, false); if (!b.far) for (let i = 0; i < 5; i++) b.within(frame(v3((i - 2) * 0.05, 0.27, 0.02), i * 0.5, 1.0 + hash01(i) * 0.4), () => bolt(b, m, i)); });
  // Kugelfang: Bretterwand, Strohballen, Dächlein
  const Z = BUTT; for (const s of [-1, 1]) { b.block(m.wood, LX + s * 0.86, 1.2, Z - 0.1, 0.16, 2.4, 0.16, c(20 + s), 'y', 0.12); b.beam(m.wood, v3(LX + s * 0.86, 0.1, Z - 0.75), v3(LX + s * 0.86, 1.6, Z - 0.14), 0.11, 0.11, c(22 + s), { bevel: 0.1 }); }
  for (let j = 0; j < (b.far ? 1 : 6); j++) b.slab(m.wood, LX - 0.8, LX + 0.8, 0.3 + j * 0.3, b.far ? 2.1 : 0.59 + j * 0.3, Z - 0.17, Z - 0.12, o(10 + j), { bev: 0.012 });
  b.within(frame(v3(LX, 2.34, Z + 0.06), 0, 0.0), () => gableRoof(M, { L: 1.06, d: 0.5, y: 0, rise: 0.42, over: 0.12, seed: 10085, tones: SHINGLE, mat: m.wood, w: 0.17, e: 0.2, boards: [-1, 1] }));
  for (const s of [-1, 1]) b.within(frame(v3(LX + s * 0.98, 2.34, Z + 0.06), (s * Math.PI) / 2), () => b.tri(m.wood, v3(-0.5, 0, 0), v3(0.5, 0, 0), v3(0, 0.42, 0), o(30)));
  // niedriges Geländer zur rechten Seite
  if (!b.far) for (const z of [-1.6, -0.5, 0.6]) b.block(m.wood, LX + 0.62, 0.3, z, 0.08, 0.6, 0.08, c(34 + z), 'y', 0.12); b.beam(m.wood, v3(LX + 0.62, 0.55, -1.75), v3(LX + 0.62, 0.55, 0.75), 0.07, 0.08, o(36), { bevel: 0.15 });
}
const BUTT_R = 0.62;
const butt = (h: Hof) => {
  if (!h.M.b.far) { target(h.t, BUTT_R, 10100); return; }
  // von weitem: Scheibe aus farbigen Ringen
  h.M.b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => h.M.b.lathe(h.M.m.wood, [[BUTT_R, -0.06], [BUTT_R, 0.08], [0.45, 0.081], [0.449, 0.081], [0.3, 0.082], [0.299, 0.082], [0.15, 0.083], [0.149, 0.083], [0.001, 0.084]], 12, (_a, k) => new THREE.Color(k < 3 ? STRAW[1] : k < 5 ? 0xb8422c : k < 7 ? 0xf6ead0 : 0xb8422c)));
};
/** Werkbank mit Leimform und Ständer mit fertigen Langbögen. */
function buildBench(h: Hof) {
  const { M, t } = h, { b, m } = M, c = (s: number) => shade(OAK, 10110 + s, 0.08), mats = { ...m, rope: t.m.rope }, iron = new THREE.Color(IRON_DARK);
  b.within(frame(v3(-0.5, 0, 1.75), 0.12), () => {
    for (const s of [-1, 1]) for (const e of [-1, 1]) b.beam(m.wood, v3(s * 0.88, 0, e * 0.3), v3(s * 0.8, 0.7, e * 0.22), 0.1, 0.1, c(s + e * 2), { bevel: 0.12 });
    b.slab(m.wood, -1.08, 1.08, 0.68, 0.78, -0.32, 0.32, shade(OAK_LIGHT, 10112), { bev: 0.015, under: true }); b.block(m.wood, 0, 0.25, 0, 1.5, 0.07, 0.4, c(7), 'x', 0.05);
    // Leimform: gebogener Klotz, darauf der Bogen aus Schichten mit Zwingen
    const y = (x: number) => 0.8 + 0.17 * Math.cos((x / 0.95) * 1.35), xs = range(-0.95, 0.95, b.far ? 4 : 12);
    b.within(frame(v3(0, 0, -0.08)), () => cutout(b, m.wood, [...xs.map((x) => [x, y(x)] as [number, number]), [0.95, 0.78], [-0.95, 0.78]], 0.1, shade(OAK_DARK, 10114)));
    for (const [i, tone] of [0xf6e0b0, 0xb06a3c, 0xf0d29a].entries()) b.tube(m.wood, xs.map((x) => v3(x, y(x) + 0.018 + i * 0.026, -0.08)), [0.024], new THREE.Color(tone), 6);
    if (!b.far) for (const x of [-0.78, -0.4, 0, 0.4, 0.78]) b.within(frame(v3(x, y(x) + 0.02, -0.08), 0, 0, -Math.sin((x / 0.95) * 1.35) * 0.24), () => { b.block(m.iron, 0, 0.09, 0, 0.05, 0.035, 0.17, iron, 'z', 0.1); for (const s of [-1, 1]) b.block(m.iron, 0, 0, s * 0.075, 0.035, 0.2, 0.02, iron, 'y', 0); b.block(m.iron, 0, 0.14, 0, 0.022, 0.1, 0.022, iron, 'y', 0.2); b.block(m.wood, 0, 0.195, 0, 0.025, 0.025, 0.15, shade(OAK_LIGHT, x), 'z', 0.2); });
    // Leimtopf und Ziehmesser
    b.within(frame(v3(0.72, 0.78, 0.18)), () => b.lathe(m.iron, [[0.001, 0], [0.08, 0.0], [0.1, 0.07], [0.085, 0.14], [0.075, 0.13], [0.001, 0.12]], b.far ? 6 : 14, (_a, k) => new THREE.Color(k > 0.85 ? 0xd89a3c : 0x8a6a50)));
    if (!b.far) b.beam(m.iron, v3(-0.45, 0.8, 0.18), v3(-0.05, 0.8, 0.22), 0.05, 0.012, new THREE.Color(0xdfe6ec), { bevel: 0 });
  });
  shavings(t, v3(-0.6, 0, 2.3), 0.75, 70, 10120, 0.5);
  // Ständer: zwei Holme, sechs Langbögen
  b.within(frame(v3(-2.72, 0, 1.45), 0.62), () => {
    for (const s of [-1, 1]) { b.beam(m.wood, v3(s * 0.72, 0, -0.2), v3(s * 0.72, 1.35, -0.05), 0.09, 0.09, c(20 + s), { bevel: 0.12 }); b.beam(m.wood, v3(s * 0.72, 0.05, -0.32), v3(s * 0.72, 0.05, 0.36), 0.1, 0.1, c(22 + s), { bevel: 0.12 }); }
    b.block(m.wood, 0, 1.28, -0.04, 1.62, 0.09, 0.1, c(24), 'x', 0.1); b.block(m.wood, 0, 0.12, 0.2, 1.5, 0.08, 0.16, c(25), 'x', 0.1);
    for (let i = 0; i < 6; i++) b.within(frame(v3(-0.55 + i * 0.22, 1.04, 0.05), Math.PI + (hash01(i) - 0.5) * 0.3, 0.09), () => longbow(b, mats, 1.78, 10130 + i));
  });
  // rohe Eibenstäbe an der Hauswand, Fass mit Bolzen
  for (let i = 0; i < (b.far ? 2 : 6); i++) stave(t, v3(-3.04 + i * 0.035, 0.02, LOW.z1 + 0.36 + (i % 2) * 0.07), v3(-3.02 + i * 0.03, 1.85 + hash01(i) * 0.12, LOW.z1 + 0.08), 0.032, 10140 + i);
  barrel(b, m.parts, v3(3.15, 0, 1.75), 0.55, 10150); if (!b.far) for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + 0.011 * i; b.within(frame(v3(3.15 + Math.sin(a) * r, 0.62, 1.75 + Math.cos(a) * r), a, Math.PI / 2 + 0.12), () => bolt(b, m, i)); }
}
/** Haspel am Schaftende: Achse X mit zwei Kurbeln. */
const windlass = (h: Hof) => {
  const { b, m } = h.M, iron = new THREE.Color(IRON);
  b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.1], [0.045, -0.1], [0.035, -0.08], [0.035, 0.08], [0.045, 0.1], [0.001, 0.1]], b.far ? 6 : 12, () => shade(OAK_LIGHT, 10160))); b.block(m.iron, 0, 0, 0, 0.36, 0.028, 0.028, iron, 'x', 0.2);
  for (const s of [-1, 1]) { b.block(m.iron, s * 0.17, s * 0.09, 0, 0.025, 0.2, 0.032, iron, 'y', 0.1); b.block(m.wood, s * 0.235, s * 0.18, 0, 0.13, 0.04, 0.04, shade(OAK, 10162 + s), 'x', 0.25); }
};
const WIND = v3(LX, AIM - 0.03, PROD + 1.34);
const HANG = [-1.42, -1.12, -0.82, -0.12, 0.18, 0.48];

const TORCH = v3(1.2, 0, 0.55);

const spec = (kit: BauKit): AntikYard => ({
  key: 'bogner', distance: 52,
  fires: [torchFlame(TORCH)],
  moving: [
    { name: 'schild', at: SIGN, build: (t, a) => sign(hofOf(kit, t, a)), move: (o, t) => { o.rotation.x = Math.sin(t * 1.3) * 0.07; } },
    { name: 'scheibe', at: v3(LX, AIM, BUTT + 0.1), build: (t, a) => butt(hofOf(kit, t, a)), move: (o, t) => { const e = cycle(t, T) - HIT; o.rotation.x = e > 0 && e < 2 ? -0.09 * Math.exp(-e * 4) * Math.cos(e * 26) : 0; } },
    { name: 'haspel', at: WIND, build: (t, a) => windlass(hofOf(kit, t, a)), move: (o, t) => { o.rotation.x = crank(t); } },
    ...[0, 1].map((k) => ({ name: `boegen${k}`, at: v3(0, EAVE - 0.18, UP.z1 - 0.42), build: (t: Hof['t'], a: Hof['a']) => { const h = hofOf(kit, t, a), y = -0.94; HANG.forEach((x, i) => { if (i % 2 === k) a.b.within(frame(v3(x, y, 0), Math.PI / 2 + 0.35 * (i % 3 - 1)), () => longbow(a.b, { wood: h.M.m.wood, rope: t.m.rope }, 1.62, 10170 + i)); if (i % 2 === k && !a.b.far) a.b.tube(t.m.rope, [v3(x, -0.12, -0.09), v3(x, 0.03, 0)], [0.008], new THREE.Color(ROPE), 4); }); }, move: (o: THREE.Object3D, t: number) => { o.rotation.x = Math.sin(t * (1.1 + k * 0.25) + k * 2) * 0.05; } })),
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a), { b } = a, { m } = h.M;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xe8c890), 0.5 * spot(x, z, -0.6, 2.1, 1.3)); return 0.95; }, 1);
    buildHouse(h); buildLane(h); buildBench(h);
    paving(b, a.m, -3.05, 0.9, LOW.z1 + 0.05, 0.45, 0.5, 0.09, 10180); kerbs(h, -3.1, 0.95, LOW.z1 + 0.05, 0.5, 0.12, 10181, 'lrf');
    torchPost(h, TORCH, 10185);
    // Ausleger des Schilds
    const ink = new THREE.Color(IRONWORK); b.beam(m.iron, v3(UP.x1, SIGN.y + 0.02, SIGN.z), v3(SIGN.x + 0.5, SIGN.y + 0.02, SIGN.z), 0.045, 0.045, ink, { bevel: 0.15 }); b.tube(m.iron, range(0, 1, 7).map((k) => v3(UP.x1 + 0.02 + k * 0.62, SIGN.y + 0.62 - 0.6 * k * k, SIGN.z)), [0.02], ink, 5);
    dressYard(t, R, rim, 40, 60, (x, z) => Math.hypot(x, z) < R - 0.25 && !(x < 1.3 && z < 0.8) && !(Math.abs(x - LX) < 0.95 && z < 3.9) && !(Math.abs(x + 0.55) < 0.5 && z > 2) && Math.hypot(x + 0.5, z - 1.75) > 1.35 && Math.hypot(x + 2.72, z - 1.45) > 0.95 && !(Math.abs(x + 2.0) < 0.4 && z > 0));
  },
});

export const bognerModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const BOGNER_WORK: WorkSpot[] = [
  { at: [2.2, 3.05], face: Math.PI, job: 'spannt die Armbrust und zielt auf die Scheibe', path: [[1.9, 3.75], [2.2, 3.05]] },
  { at: [-0.65, 2.6], face: Math.PI, job: 'leimt einen Bogen in der Form', path: [[-0.4, 3.9], [-0.65, 2.6]] },
];

/** Armbrust, Bolzen, Windenseile, Stößel. */
function work(g: THREE.Group, kit: BauKit, anims: Anim[]) {
  const u = urzeitMaterials(kit, false), iron = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.45, metalness: 0.4 }), m = { wood: u.wood, iron, plant: u.plant };
  const prod = new THREE.Group(); prod.position.set(LX, AIM + 0.012, PROD); prod.rotation.x = -Math.PI / 2; g.add(prod);
  bendingBow(prod, anims, HALF, 0.034, pull, 0xb8c2cc);
  const claw = piece(g, (b) => { b.block(iron, 0, 0.025, 0.05, 0.05, 0.035, 0.1, new THREE.Color(IRON_DARK), 'z', 0.1); for (const s of [-1, 1]) b.beam(iron, v3(s * 0.018, 0.03, 0.01), v3(s * 0.018, -0.02, -0.02), 0.012, 0.02, new THREE.Color(IRON), { bevel: 0 }); }), ropes = [-1, 1].map(() => cord(g, u.rope, 0.008));
  const one = piece(g, (b) => bolt(b, m, 0)), pin = piece(g, (b) => b.block(u.wood, 0, 0, -0.35, 0.045, 0.045, 0.7, shade(OAK_LIGHT, 3), 'z', 0.2));
  const Y = AIM + 0.045, face = BUTT + 0.17, seat = face - 0.05, [p, r] = GUTTER;
  const step = (time: number) => {
    const c = cycle(time, T), q = pull(time), nut = hookZ(FULL), z = c < 7.1 ? track(c, [[0.3, hookZ(0) + 0.02], [6.6, nut]]) : hookZ(FULL);
    // Kralle holt die Sehne, fährt nach dem Einrasten kurz vor und wieder zurück
    const cz = c < 6.6 ? Math.max(hookZ(q), hookZ(0)) : c < SHOT ? z : track(c, [[SHOT + 0.8, nut], [SHOT + 3.2, hookZ(0)]]);
    claw.position.set(LX, AIM + 0.02, cz); ropes.forEach((o, i) => stretch(o, v3(LX + (i ? 0.02 : -0.02), AIM + 0.045, cz + 0.09), v3(LX + (i ? 0.05 : -0.05), AIM + 0.0, WIND.z)));
    // Bolzen: fällt in die Rinne, fliegt, steckt, wird herausgedrückt, rutscht zurück
    const bz = nut - 0.22;
    pin.position.set(LX, AIM - 0.02, BUTT - 0.08 + 0.3 * Math.max(0, smoothstep(c, PUSH, PUSH + 0.7) - smoothstep(c, PUSH + 1.1, PUSH + 2)));
    one.visible = c > 7.2 && c < 15.6; one.rotation.set(0, 0, 0);
    if (c < 7.6) one.position.set(LX, Y + 0.085 * (1 - Math.pow(clamp((c - 7.3) / 0.16, 0, 1), 2)), bz);
    else if (c < SHOT + 0.03) one.position.set(LX, Y, bz);
    else if (c < HIT) one.position.set(LX, Y - 0.03 * smoothstep(c, SHOT, HIT), lerp(bz, seat, (c - SHOT - 0.03) / (HIT - SHOT - 0.03)));
    else if (c < PUSH + 0.72) { const k = smoothstep(c, PUSH, PUSH + 0.7), e = c - HIT; one.position.set(LX, Y - 0.03, seat + k * 0.3); one.rotation.x = 0.05 * Math.exp(-e * 5) * Math.sin(e * 70); }
    else if (c < PUSH + 1.05) { const k = (c - PUSH - 0.72) / 0.33, to = p.clone().lerp(r, 0.1); one.position.set(LX, lerp(Y - 0.03, to.y + 0.02, k * k), lerp(seat + 0.3, to.z, k)); one.rotation.x = 0.13 * k; }
    else { const s = c - PUSH - 1.05, L = p.distanceTo(r), d = Math.min(L * 0.9, 0.35 * s + 0.36 * s * s), e = p.clone().lerp(r, 0.1 + d / L), o = Math.max(0, 0.35 * s + 0.36 * s * s - L * 0.9); one.position.set(LX, e.y + 0.02 - Math.min(0.16, o * 0.8), Math.min(CROP.z, e.z + o)); one.rotation.x = 0.13 + Math.min(0.5, o * 1.5); }
  };
  step(0); anims.push(step);
}

/** Bogner fürs Spiel. */
export function buildBogner(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  work(g, kit, anims);
  addSoftSmoke(g, daylight, anims, v3(-2.55, EAVE + 2.6, -2.35), { opacity: 0.3, size: 0.6, height: 2.6, tone: 0.75 });
  return g;
}
