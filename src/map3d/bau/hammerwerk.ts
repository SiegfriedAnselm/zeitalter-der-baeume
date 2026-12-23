// Hammerwerk (Epoche 5, s_hammer): lange, vorn offene Fachwerkhalle am Hammerteich. Aus dem Quellhaus läuft das Wasser in den gemauerten Teich, durch
// das Gerinne aufs große Wasserrad und unten in einem gepflasterten Graben wieder ab. Die Nockenwelle hebt im Wechsel zwei schwere
// Schwanzhämmer. An der Laufkatze hängt die Zange: Sie holt den glühenden Stahl aus der Esse, hält ihn erst unter den einen, dann unter den
// anderen Hammer, bis er zur langen Stange gestreckt ist, taucht ihn ins Wasser und legt ihn auf die Rutsche. Meter, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, drainChannel, drainWater, paving, spout, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { addSoftSmoke } from './effekte';
import { spot } from './erz';
import { coalBed, cord, embers, hotMetal, IRON, IRON_DARK, piece, sparks, stack, steam, stretch, tool } from './esse';
import { cycle, foamMaterial, poolMaterial, ribbon, sheet, track, waterMaterial } from './fliessen';
import { hash01, type BauKit } from './kit';
import { bucketWheel } from './kultur';
import { channelBed, kerbs, timberShed, type Hof } from './landgut';
import { BEAM, cornice, IRONWORK, OAK, OAK_DARK, OAK_LIGHT, onFace, pyramidRoof, QUOIN, quoins, RUBBLE_TILE, treeShield, wall, type Box } from './mittelalter';
import { HAMMER_HIT, hammerLift, hofOf, STEEL_BAR, steelBar } from './stahl';
import { barrel, frame, pick, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard } from './urzeit';
import { drops } from './wasserbau';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 5.5, rim = (a: number) => 5.2 + 0.12 * Math.sin(a * 3 + 0.4) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 9301) - 0.5) * 0.4;
const HALL: Box = { x0: -3.75, x1: 2.55, z0: -2.75, z1: 0.12 }, EAVE = 2.5, RISE = 1.75, TOP = 0.95;
/** Welle, Rad, Hämmer. */
const AX = { y: 1.24, z: -1.3 }, WX = 3.42, WR = 1.12, WW = 0.62, XS = [-1.35, 0.4], PIVOT = v3(0, 1.54, -0.1), ARM = 1.35, TAIL = 0.86, BEAT = 1.3, SPIN = TAU / 4 / BEAT;
const HEARTH = v3(-3.1, 0, 1.25), HY = 0.92, ZB = 1.62;
const RAIL = { y: 3.05, z: 2.0, x0: -4.0, x1: 2.92 }, TUB = { x: 1.62, w: 0.56, z0: 0.3, z1: 1.86, h: 0.62 }, OUT_X = 2.4;
/** Teich, Gerinne, Graben. */
const LEVEL = 2.63, FLUME = { y: 2.52, z0: -3.12, z1: AX.z - 0.12 }, TAILRACE = [v3(WX, 0.12, AX.z - 0.3), v3(WX, 0.12, 1.2), v3(WX - 0.05, 0.1, 3.75)];
const TANK: Box = { x0: 2.05, x1: 4.12, z0: -4.35, z1: -2.92 }, TH = 2.44, SPRING = v3(2.72, 0, -4.02);

// ── Ablauf ──────────────────────────────────────────
const T = 20 * BEAT, HITS = [...[6, 7, 8, 9].map((n) => ({ i: 0, t: (n + HAMMER_HIT) * BEAT })), ...[11, 12, 13, 14].map((n) => ({ i: 1, t: (n + HAMMER_HIT - 0.5) * BEAT }))];
const lifts = (i: number, t: number) => hammerLift(t + i * BEAT * 0.5, BEAT);
const struck = (c: number) => HITS.reduce((s, q) => s + smoothstep(c, q.t - 0.02, q.t + 0.05), 0) / HITS.length;
const DIP = 20.3;
/** Laufkatze: Ort und Höhe der Zange (0 = Ambossbahn). */
const trolley = (t: number) => { const c = cycle(t, T); return track(c < 6 ? c + T : c, [[6.1, HEARTH.x], [8.1, XS[0]], [12.75, XS[0]], [14.15, XS[1]], [18.65, XS[1]], [19.7, TUB.x], [22.0, TUB.x], [22.9, OUT_X], [23.9, OUT_X], [T + 5.0, HEARTH.x]]); };
const drop = (t: number) => { const c = cycle(t, T); return track(c < 6 ? c + T : c, [[6.0, 0], [6.4, 0.12], [7.6, 0.02], [12.75, 0], [13.2, 0.03], [18.6, 0], [18.9, 0.14], [19.7, 0.14], [DIP, -0.48], [21.4, -0.48], [22.0, 0.14], [22.9, 0.1], [23.4, 0.0], [24.0, 0.3], [T + 4.9, 0.3], [T + 5.7, 0]]); };

// ── Teile ───────────────────────────────────────────
/** Gemauerter Hammerteich auf hohem Sockel, hinten das Quellhaus, aus dem das Wasser kommt. */
function buildPond(h: Hof) {
  const { M } = h, { b, m } = M, q = TANK, T = 0.24, rubble = { bev: 0, tile: RUBBLE_TILE }, white = new THREE.Color(0xffffff);
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, 0, (w) => { wall(M, w, TH, [], 9310 + w); cornice(M, w, TH - 0.12, 9312); });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, TH - 0.12, 9314 + sx * 3 + sz);
  b.quad(m.stone, v3(q.x0, TH, q.z1), v3(q.x1, TH, q.z1), v3(q.x1, TH, q.z0), v3(q.x0, TH, q.z0), new THREE.Color(0x7d9088));
  // Brüstung um den Wasserspiegel, vorn offen fürs Gerinne
  for (const [i, [x0, x1, z0, z1]] of [[q.x0, WX - 0.36, q.z1 - T, q.z1], [WX + 0.36, q.x1, q.z1 - T, q.z1], [q.x0, q.x1, q.z0, q.z0 + T], [q.x0, q.x0 + T, q.z0 + T, q.z1 - T], [q.x1 - T, q.x1, q.z0 + T, q.z1 - T]].entries()) { b.slab(m.rubble, x0, x1, TH, TH + 0.3, z0, z1, white, rubble); b.slab(m.stone, x0 - 0.04, x1 + 0.04, TH + 0.3, TH + 0.38, z0 - 0.04, z1 + 0.04, pick(QUOIN, 9320 + i), { bev: 0.02, under: true }); }
  // Quellhaus: kleiner Steinbau mit Bogen und Pyramidendach
  b.within(frame(v3(SPRING.x, TH, SPRING.z)), () => {
    const s = 0.52, y = 1.0;
    onFace(b, { x0: -s, x1: s, z0: -s * 0.6, z1: s * 0.6 }, 'front', 0, (w) => wall(M, w, y, [{ x: 0, y: 0.2, w: 0.5, h: 0.62, kind: 'open', arch: 'round', T: 0.3 }], 9330, { dry: true }));
    for (const f of ['back', 'left', 'right'] as const) onFace(b, { x0: -s, x1: s, z0: -s * 0.6, z1: s * 0.6 }, f, 0, (w) => wall(M, w, y, [], 9331 + w, { dry: true }));
    b.quad(m.stone, v3(-0.4, 0.05, -0.05), v3(0.4, 0.05, -0.05), v3(0.4, 0.95, -0.05), v3(-0.4, 0.95, -0.05), new THREE.Color(0x2c2622));
    b.slab(m.stone, -0.24, 0.24, 0.3, 0.38, -0.05, s * 0.6 + 0.16, pick(QUOIN, 9335), { bev: 0.02, under: true });
    b.within(new THREE.Matrix4().makeTranslation(0, y, 0).multiply(new THREE.Matrix4().makeScale(1, 1, 0.68)), () => pyramidRoof(M, s + 0.12, 0.85, 9336, { w: 0.22, e: 0.2 }));
    b.blob(b.far ? m.wood : m.gold, v3(0, y + 0.95, 0), 0.08, 0.1, 0.08, new THREE.Color(0xf0c050), 1, 1, 0, 9, 6);
  });
}
/** Gerinne vom Teich zum Rad, Radgraben, Ablauf. */
function buildWater(h: Hof) {
  const { M, a } = h, { b, m } = M, F = FLUME, wd = (s: number) => shade(OAK, 9340 + s, 0.09);
  b.slab(m.wood, WX - 0.36, WX + 0.36, F.y - 0.16, F.y - 0.09, F.z0, F.z1, wd(1), { bev: 0, under: true });
  for (const s of [-1, 1]) for (const k of b.far ? [0] : [0, 1]) b.slab(m.wood, WX + s * 0.36 - 0.03, WX + s * 0.36 + 0.03, F.y - 0.16 + k * 0.17, F.y - 0.16 + (b.far ? 0.34 : (k + 1) * 0.17 - 0.006), F.z0, F.z1, wd(3 + s + k * 4), { bev: 0.008 });
  for (const z of [-2.55, F.z1 - 0.12]) b.block(m.wood, WX, F.y - 0.21, z, 0.98, 0.12, 0.13, wd(z), 'x', 0.1);
  for (const s of [-1, 1]) b.beam(m.wood, v3(WX + s * 0.5, 0, -2.55), v3(WX + s * 0.4, F.y - 0.2, -2.55), 0.15, 0.15, shade(OAK_DARK, 9350 + s), { bevel: 0.12 });
  // Schütz mit Aufzug
  for (const s of [-1, 1]) b.block(m.wood, WX + s * 0.42, F.y + 0.25, -2.98, 0.11, 0.9, 0.11, shade(OAK_DARK, 9353 + s), 'y', 0.12);
  b.block(m.wood, WX, F.y + 0.68, -2.98, 1.08, 0.11, 0.13, shade(OAK_DARK, 9356), 'x', 0.12); b.slab(m.wood, WX - 0.34, WX + 0.34, F.y + 0.1, F.y + 0.44, -3.0, -2.96, wd(20), { bev: 0.01, under: true }); b.block(m.iron, WX, F.y + 0.6, -2.98, 0.05, 0.5, 0.03, new THREE.Color(IRONWORK), 'y', 0);
  // Radgraben
  const x0 = WX - 0.42, x1 = WX + 0.42, z0 = AX.z - 1.05;
  paving(b, a.m, x0, x1, z0, 0.1, 0.42, 0.06, 9360);
  kerbs(h, x0 - 0.05, x1 + 0.05, z0, 0.1, 0.34, 9361, 'lrb');
  channelBed(h, TAILRACE.map((p) => p.clone().setY(p.y - 0.05)), 0.46, 9362); drainChannel(b, a.m, TAILRACE.slice(0).map((p, i) => (i ? p : p.clone().setZ(0.12))), 0.44, 9363);
  // Lagerböcke der Welle
  for (const x of [WX - 0.52, WX + 0.52]) { b.slab(m.stone, x - 0.13, x + 0.13, 0, AX.y - 0.08, AX.z - 0.24, AX.z + 0.24, pick(QUOIN, x * 3), { bev: 0.03 }); b.block(m.iron, x, AX.y, AX.z, 0.18, 0.3, 0.34, new THREE.Color(IRON_DARK), 'y', 0.15); }
}
function buildHammers(h: Hof) {
  const { M } = h, { b, m } = M, dark = new THREE.Color(IRON_DARK);
  for (const [i, X] of XS.entries()) {
    const z = PIVOT.z + ARM;
    b.slab(m.stone, X - 0.46, X + 0.46, -0.03, 0.46, z - 0.46, z + 0.42, pick(QUOIN, 9400 + i), { bev: 0.04 });
    b.block(m.iron, X, 0.3, z - 0.02, 0.96, 0.07, 0.92, dark, 'y', 0);
    b.slab(m.iron, X - 0.27, X + 0.27, 0.46, 0.68, z - 0.25, z + 0.23, dark, { bev: 0.03 }); b.slab(m.iron, X - 0.33, X + 0.33, 0.66, TOP, z - 0.22, z + 0.2, new THREE.Color(IRON), { bev: 0.02, under: true });
    // Hammerstuhl aus schweren Säulen
    for (const s of [-1, 1]) { const x = X + s * 0.33; b.block(m.stone, x, 0.1, PIVOT.z, 0.34, 0.26, 0.9, pick(QUOIN, 9404 + s + i * 3), 'y', 0.06); b.block(m.wood, x, 1.05, PIVOT.z, 0.2, 1.8, 0.24, shade(BEAM, 9410 + s + i), 'y', 0.12); for (const f of [-1, 1]) b.beam(m.wood, v3(x, 0.2, PIVOT.z + f * 0.5), v3(x, PIVOT.y - 0.3, PIVOT.z + f * 0.08), 0.11, 0.11, shade(OAK, 9414 + s + f), { bevel: 0.15 }); b.block(m.iron, x, PIVOT.y, PIVOT.z, 0.24, 0.2, 0.28, dark, 'y', 0.15); }
    b.block(m.wood, X, 1.98, PIVOT.z, 1.0, 0.18, 0.26, shade(BEAM, 9420 + i), 'x', 0.12);
  }
}
/** Esse mit hohem Backsteinschlot, links die schräge Ablage mit Rohstahl. */
function buildHearth(h: Hof) {
  const { M, a } = h, { b, m } = M, q = HEARTH;
  b.within(frame(q), () => {
    b.slab(m.brick, -0.56, 0.56, 0, HY - 0.12, -0.6, 0.62, new THREE.Color(0xffffff), { bev: 0.02, tile: 2.1 });
    for (const [x0, x1, z0, z1] of [[-0.62, 0.62, 0.5, 0.68], [-0.62, -0.46, -0.6, 0.5], [0.46, 0.62, -0.6, 0.5]]) b.slab(m.stone, x0, x1, HY - 0.12, HY - 0.02, z0, z1, pick(QUOIN, x0 * 7 + z1), { bev: 0.02, under: true });
    coalBed(b, a.m, v3(0, HY - 0.08, 0), 0.94, 1.0, 9430);
    // Feuermauer und Schlot
    b.slab(m.brick, -0.62, 0.62, 0, 1.75, -1.02, -0.58, new THREE.Color(0xffffff), { bev: 0.02, tile: 2.1 });
    for (const s of [-1, 1]) b.beam(m.stone, v3(s * 0.52, 1.5, -0.62), v3(s * 0.52, 1.95, -0.2), 0.2, 0.2, pick(QUOIN, 9432 + s), { bevel: 0.05 });
    b.slab(m.stone, -0.66, 0.66, 1.9, 2.02, -1.0, -0.08, pick(QUOIN, 9435), { bev: 0.03, under: true });
  });
  const top = stack(b, a.m, v3(q.x, 2.02, q.z - 0.55), 0.6, 0.34, 0.95, 9440, { d0: 0.44, d1: 0.32, cap: false, soot: 0, tones: [0xc4704e, 0xb8624a, 0xce8260] });
  stack(b, a.m, v3(q.x, top - 0.31, q.z - 0.55), 0.33, 0.27, 2.0, 9460, { tones: [0xc4704e, 0xb8624a, 0xce8260], soot: 0.35 });
  // Ablage: zwei Schienen, oben ein Kasten, aus dem der Rohstahl nachrutscht
  for (const s of [-1, 1]) { b.beam(m.iron, v3(-4.95, 1.42, q.z + s * 0.24), v3(-3.62, HY + 0.02, q.z + s * 0.24), 0.07, 0.07, new THREE.Color(IRONWORK), { bevel: 0 }); for (const x of [-4.75, -3.85]) b.block(m.wood, x, (1.36 - (x + 4.95) * 0.36) / 2, q.z + s * 0.24, 0.11, 1.36 - (x + 4.95) * 0.36, 0.11, shade(OAK, x + s), 'y', 0.12); }
  b.within(frame(v3(-4.98, 1.3, q.z)), () => { for (const s of [-1, 1]) b.slab(m.wood, -0.3, 0.3, 0, 0.5, s * 0.5 - 0.03, s * 0.5 + 0.03, shade(OAK_LIGHT, 9470 + s), { bev: 0.01, under: true }); b.slab(m.wood, -0.33, -0.27, 0, 0.5, -0.5, 0.5, shade(OAK_LIGHT, 9473), { bev: 0.01, under: true }); b.slab(m.wood, -0.36, 0.34, 0.5, 0.56, -0.56, 0.56, shade(OAK, 9474), { bev: 0.015, under: true }); b.quad(m.wood, v3(0.2, 0.3, 0.48), v3(0.2, 0.3, -0.48), v3(0.2, 0.5, -0.48), v3(0.2, 0.5, 0.48), new THREE.Color(0x3a2a1c)); });
}
/** Laufbahn der Zange, Löschtrog, Rutsche und Kasten mit fertigen Stangen. */
function buildLine(h: Hof) {
  const { M } = h, { b, m } = M, r = RAIL, wd = (s: number) => shade(OAK_DARK, 9500 + s, 0.07);
  for (const [i, x] of [r.x0, r.x1].entries()) { const s = i ? -1 : 1; b.block(m.wood, x, r.y / 2, r.z, 0.2, r.y, 0.2, wd(i), 'y', 0.12); b.block(m.stone, x, 0.09, r.z, 0.4, 0.22, 0.4, pick(QUOIN, 9503 + i), 'y', 0.1); b.beam(m.wood, v3(x, r.y - 0.95, r.z), v3(x + s * 0.95, r.y - 0.06, r.z), 0.13, 0.13, wd(4 + i), { bevel: 0.12 }); b.beam(m.wood, v3(x, 0.15, r.z + 0.75), v3(x, 1.5, r.z + 0.05), 0.12, 0.12, wd(6 + i), { bevel: 0.12 }); b.block(m.wood, x, 0.08, r.z + 0.4, 0.17, 0.13, 1.1, wd(8 + i), 'z', 0.1); }
  b.block(m.wood, (r.x0 + r.x1) / 2, r.y + 0.06, r.z, r.x1 - r.x0 + 0.5, 0.26, 0.19, wd(10), 'x', 0.1); b.block(m.iron, (r.x0 + r.x1) / 2, r.y + 0.205, r.z, r.x1 - r.x0, 0.03, 0.08, new THREE.Color(IRONWORK), 'x', 0);
  if (!b.far) for (const x of range(r.x0 + 0.6, r.x1 - 0.6, 5)) b.block(m.iron, x, r.y + 0.06, r.z, 0.07, 0.28, 0.21, new THREE.Color(IRON_DARK), 'y', 0);
  // Löschtrog aus Eiche
  const q = TUB; for (const s of [-1, 1]) { b.slab(m.wood, q.x + s * q.w / 2 - 0.035, q.x + s * q.w / 2 + 0.035, 0.02, q.h, q.z0, q.z1, shade(OAK, 9520 + s), { bev: 0.012 }); const z = s < 0 ? q.z0 : q.z1; b.slab(m.wood, q.x - q.w / 2, q.x + q.w / 2, 0.02, q.h, z - 0.035, z + 0.035, shade(OAK, 9523 + s), { bev: 0.012 }); }
  for (const z of [q.z0 + 0.22, q.z1 - 0.22]) for (const s of [-1, 1]) b.block(m.iron, q.x + s * (q.w / 2 + 0.04), q.h / 2, z, 0.025, q.h, 0.08, new THREE.Color(IRON_DARK), 'y', 0);
  b.slab(m.wood, q.x - q.w / 2, q.x + q.w / 2, 0.02, 0.1, q.z0, q.z1, new THREE.Color(0x4a5a5c), { bev: 0 });
  // Rutsche nach vorn in den Kasten
  for (const s of [-1, 1]) { const x = OUT_X + s * 0.16; b.beam(m.iron, v3(x, TOP - 0.1, 0.35), v3(x, TOP - 0.12, 1.75), 0.06, 0.06, new THREE.Color(IRONWORK), { bevel: 0 }); b.beam(m.iron, v3(x, TOP - 0.12, 1.75), v3(x, 0.62, 2.55), 0.06, 0.06, new THREE.Color(IRONWORK), { bevel: 0 }); for (const z of [0.45, 1.6]) b.block(m.wood, x, (TOP - 0.14) / 2, z, 0.1, TOP - 0.14, 0.1, shade(OAK, 9530 + s + z), 'y', 0.12); }
  b.within(frame(v3(OUT_X, 0, 3.3)), () => { const W = 0.38, D = 0.72, H = 0.5; for (const s of [-1, 1]) { b.slab(m.wood, s * W - 0.035, s * W + 0.035, 0.04, H, -D, D, shade(OAK, 9540 + s), { bev: 0.012 }); b.slab(m.wood, -W, W, 0.04, s < 0 ? H : H + 0.18, s * D - 0.035, s * D + 0.035, shade(OAK, 9543 + s), { bev: 0.012 }); for (const z of [-0.45, 0.45]) b.block(m.iron, s * (W + 0.042), H / 2 + 0.02, z, 0.025, H, 0.08, new THREE.Color(IRON_DARK), 'y', 0); } b.slab(m.wood, -W, W, 0, 0.1, -D, D, shade(OAK, 9546), { bev: 0 }); for (let k = 0; k < (b.far ? 3 : 9); k++) b.within(frame(v3((k % 3 - 1) * 0.2 + (hash01(k) - 0.5) * 0.05, 0.16 + Math.floor(k / 3) * 0.09, (hash01(k + 5) - 0.5) * 0.06), Math.PI / 2 + (hash01(k + 9) - 0.5) * 0.1), () => steelBar(b, m.iron, 1.22, 0.085, 0.1, k)); });
}

const cams = (h: Hof) => {
  // Welle entlang X mit Rad und zwei Nockenkränzen
  const { b, m } = h.M, x0 = -2.2, x1 = WX + 0.62;
  b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => {
    b.lathe(m.wood, [[0.001, x0], [0.13, x0], [0.13, x1], [0.001, x1]], b.far ? 8 : 12, (q) => shade(OAK, 9600 + Math.floor(q * 2), 0.09));
    if (!b.far) for (const y of [x0 + 0.05, -0.5, 1.4, 2.7]) b.lathe(m.iron, [[0.13, y - 0.04], [0.142, y - 0.03], [0.142, y + 0.03], [0.13, y + 0.04]], 14, () => new THREE.Color(IRON_DARK));
    for (const X of XS) b.lathe(m.wood, [[0.12, X - 0.22], [0.23, X - 0.2], [0.23, X + 0.2], [0.12, X + 0.22]], b.far ? 8 : 18, (q) => shade(OAK_DARK, 9610 + Math.floor(q * 3), 0.09));
  });
  for (const [i, X] of XS.entries()) for (let k = 0; k < 4; k++) { const q = (k / 4) * TAU + 1.08 + (i * TAU) / 8, p = (r: number) => v3(X, Math.cos(q) * r, Math.sin(q) * r); b.beam(m.iron, p(0.18), p(0.47), 0.15, 0.1, new THREE.Color(IRON), { up: v3(1, 0, 0), h1: 0.07, bevel: 0.12 }); }
  b.within(frame(v3(WX, 0, 0)), () => bucketWheel(b, h.a.m, WR, WW, 18, 9620));
};
const hammer = (h: Hof) => {
  const { b, m } = h.M, dark = new THREE.Color(IRON_DARK);
  b.beam(m.wood, v3(0, 0, -TAIL), v3(0, 0, ARM + 0.22), 0.24, 0.23, shade(OAK, 9630), { w1: 0.2, h1: 0.2, bevel: 0.14 });
  b.beam(m.iron, v3(0, -0.07, -TAIL - 0.01), v3(0, -0.07, -TAIL + 0.22), 0.27, 0.13, dark, { bevel: 0.1 }); b.block(m.iron, 0, 0, 0, 0.62, 0.12, 0.12, new THREE.Color(IRON), 'x', 0.25);
  if (!b.far) for (const z of [-0.5, -0.3, 0.4, 0.75, 1.05]) b.beam(m.iron, v3(0, 0, z - 0.03), v3(0, 0, z + 0.03), 0.255, 0.245, dark, { bevel: 0.14 });
  b.slab(m.iron, -0.2, 0.2, -0.33, 0.2, ARM - 0.22, ARM + 0.2, dark, { bev: 0.035, under: true }); b.slab(m.iron, -0.15, 0.15, -(PIVOT.y - TOP) + 0.1, -0.3, ARM - 0.16, ARM + 0.14, new THREE.Color(IRON), { bev: 0, under: true });
  b.beam(m.wood, v3(0, 0.12, ARM), v3(0, 0.29, ARM), 0.1, 0.14, shade(OAK_LIGHT, 3), { bevel: 0.1 });
};
const trolleyPart = (h: Hof) => { const { b, m } = h.M, dark = new THREE.Color(IRON_DARK); for (const x of [-0.16, 0.16]) b.within(frame(v3(x, 0.32, 0), 0, Math.PI / 2), () => b.lathe(m.iron, [[0.001, -0.09], [0.12, -0.09], [0.1, -0.04], [0.1, 0.04], [0.12, 0.09], [0.001, 0.09]], b.far ? 8 : 16, () => dark)); for (const s of [-1, 1]) { b.block(m.iron, 0, 0.08, s * 0.14, 0.44, 0.09, 0.03, dark, 'x', 0); for (const x of [-0.16, 0.16]) b.block(m.iron, x, 0.2, s * 0.14, 0.06, 0.34, 0.03, dark, 'y', 0); b.beam(m.iron, v3(0, 0.08, s * 0.14), v3(0, -0.24, 0), 0.05, 0.03, dark, { up: v3(1, 0, 0), bevel: 0 }); } };
/** Zange mit langem Schwengel; Ursprung = Backen (bei z = ZB), der Schwengel zeigt nach +Z. */
const porter = (h: Hof) => {
  const { b, m } = h.M, iron = new THREE.Color(IRONWORK).multiplyScalar(0.85), dark = new THREE.Color(IRON_DARK);
  for (const s of [-1, 1]) { b.tube(m.iron, [v3(s * 0.05, 0, -0.16), v3(s * 0.105, 0, -0.08), v3(s * 0.09, 0, 0.06), v3(0, 0, 0.2), v3(-s * 0.05, 0, 0.36), v3(-s * 0.035, 0, 0.62)], [0.032], iron, 6); }
  b.block(m.iron, 0, 0, 0.66, 0.16, 0.13, 0.12, dark, 'y', 0.15);
  b.beam(m.wood, v3(0, 0, 0.68), v3(0, 0, 1.5), 0.085, 0.085, shade(OAK_LIGHT, 5), { bevel: 0.28 }); b.block(m.wood, 0, 0, 1.36, 0.46, 0.06, 0.06, shade(OAK_LIGHT, 6), 'x', 0.28);
  b.tube(m.iron, range(0, TAU, 10).map((q) => v3(Math.sin(q) * 0.1, Math.cos(q) * 0.1 + 0.06, RAIL.z - ZB)), [0.02], dark, 5);
};

const spec = (kit: BauKit): AntikYard => ({
  key: 'hammerwerk', distance: 62,
  fires: [{ at: HEARTH.clone().add(v3(-0.1, HY - 0.04, -0.2)), r: 0.34, h: 0.75, light: 6 }, { at: HEARTH.clone().add(v3(0.18, HY - 0.04, 0.2)), r: 0.26, h: 0.5 }],
  moving: [
    { name: 'welle', at: v3(0, AX.y, AX.z), build: (t, a) => cams(hofOf(kit, t, a)), move: (o, t) => { o.rotation.x = t * SPIN; } },
    ...XS.map((X, i) => ({ name: `hammer${i}`, at: PIVOT.clone().setX(X), build: (t: Hof['t'], a: Hof['a']) => hammer(hofOf(kit, t, a)), move: (o: THREE.Object3D, t: number) => { o.rotation.x = -lifts(i, t); } })),
    { name: 'katze', at: v3(0, RAIL.y, RAIL.z), build: (t, a) => a.b.within(frame(v3(HEARTH.x, 0, 0)), () => trolleyPart(hofOf(kit, t, a))), move: (o, t) => { o.position.x = trolley(t) - HEARTH.x; } },
    { name: 'zange', at: v3(0, TOP + 0.06, ZB), build: (t, a) => a.b.within(frame(v3(HEARTH.x, 0, 0)), () => porter(hofOf(kit, t, a))), move: (o, t) => { o.position.set(trolley(t) - HEARTH.x, drop(t), 0); } },
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a), { b } = a, { m } = h.M;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x5a4a40), 0.45 * Math.max(spot(x, z, -3.3, 1.6, 2), spot(x, z, -0.5, 1.4, 2.4))); return 0.92; }, 0.95);
    buildPond(h);
    timberShed(h, HALL, EAVE, { bays: 4, rise: RISE, seed: 9650, roof: 'tile' });
    paving(b, a.m, HALL.x0 + 0.12, HALL.x1 - 0.12, HALL.z0 + 0.14, HALL.z1 + 0.05, 0.62, 0.17, 9660);
    paving(b, a.m, -2.3, 1.2, HALL.z1 + 0.15, 2.45, 0.6, 0.09, 9661); kerbs(h, -2.36, 1.26, HALL.z1 + 0.2, 2.5, 0.13, 9662, 'lrf');
    buildWater(h); buildHammers(h); buildHearth(h); buildLine(h);
    // Durchtritt der Welle im Giebel, Wappen und Werkzeug
    b.within(frame(v3(HALL.x1 + 0.09, AX.y, AX.z), Math.PI / 2), () => { b.slab(m.stone, -0.32, 0.32, -0.32, 0.32, 0, 0.09, pick(QUOIN, 9670), { bev: 0.03 }); });
    b.within(frame(v3(HALL.x0 - 0.1, EAVE + 0.62, (HALL.z0 + HALL.z1) / 2), -Math.PI / 2), () => treeShield(h.M, 0.62, 0x2d5f9e, 9671));
    if (!b.far) { b.block(m.wood, -2.6, 1.9, HALL.z0 + 0.24, 1.6, 0.1, 0.07, shade(OAK, 9672), 'x', 0.1); (['tongs', 'hammer', 'tongs', 'hammer', 'tongs'] as const).forEach((k, i) => tool(b, a.m, frame(v3(-3.2 + i * 0.3, 1.88, HALL.z0 + 0.29)), k, 0.72, 9674 + i)); }
    barrel(b, m.parts, v3(-2.0, 0, 3.5), 0.85, 9680); barrel(b, m.parts, v3(-1.45, 0, 3.75), 0.75, 9681);
    b.within(frame(v3(-3.6, 0, 3.55), 0.35), () => { for (const z of [-0.4, 0.4]) b.block(m.wood, 0, 0.06, z, 0.8, 0.12, 0.12, shade(OAK, z), 'x', 0.1); for (let j = 0; j < 3; j++) for (let k = 0; k < 4 - j; k++) b.within(frame(v3((k - (3 - j) / 2) * 0.2, 0.2 + j * 0.17, 0), Math.PI / 2), () => steelBar(b, m.iron, 1.15, 0.16, 0.17, j * 5 + k, 0x8a7a70)); });
    dressYard(t, R, rim, 46, 70, (x, z) => Math.hypot(x, z) < R - 0.3 && !(z > 3 && Math.abs(x + 0.2) < 0.85) && (z > 2.7 || x < -4.2 && z < 0.6) && Math.abs(x - WX) > 0.6 && Math.hypot(x - OUT_X, z - 3.3) > 1 && Math.hypot(x + 3.6, z - 3.55) > 0.9 && Math.hypot(x + 1.7, z - 3.6) > 0.7);
  },
});

export const hammerwerkModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const HAMMERWERK_WORK: WorkSpot[] = [
  { at: [-0.5, 3.0], face: Math.PI, job: 'führt den glühenden Stahl am Schwengel unter die Hämmer', path: [[-0.4, 5.3], [-0.5, 4.2], [-0.5, 3.0]] },
  { at: [-4.65, 2.35], face: 2.6, job: 'schürt die Esse und legt Rohstahl nach', path: [[-4.85, 2.5], [-4.65, 2.35]] },
];

/** Punkt auf dem Rad: Winkel 0 = oben, wächst mit der Drehung nach +Z. */
const onWheel = (q: number, r: number, x = 0): V => v3(WX + x, AX.y + Math.cos(q) * r, AX.z + Math.sin(q) * r);

function water(g: THREE.Group, anims: Anim[]) {
  const run = waterMaterial(anims, 1.3), fall = waterMaterial(anims, 2.4), F = FLUME;
  g.add(ribbon([v3(SPRING.x, TH + 0.4, SPRING.z + 0.0), v3(SPRING.x, TH + 0.395, SPRING.z + 0.4), ...spout(v3(SPRING.x, TH + 0.39, SPRING.z + 0.46), v3(0, 0, 1), 0.14, 0.22, 5)], 0.4, fall));
  const S = v3(SPRING.x, LEVEL, SPRING.z + 0.6), q = TANK, i = 0.23, top = sheet([[q.x0 + i - S.x, q.z0 + i - S.z], [q.x1 - i - S.x, q.z0 + i - S.z], [q.x1 - i - S.x, q.z1 - i - S.z], [q.x0 + i - S.x, q.z1 - i - S.z]], poolMaterial(anims)); top.position.copy(S); g.add(top);
  g.add(ribbon([v3(WX, LEVEL + 0.004, F.z0 - 0.08), v3(WX, LEVEL - 0.01, F.z0 + 0.12), v3(WX, F.y + 0.02, F.z0 + 0.32), v3(WX, F.y, -2.6), v3(WX, F.y - 0.015, F.z1), v3(WX, F.y - 0.07, F.z1 + 0.12), ...range(0.1, 1.95, 14).map((q) => onWheel(q, WR + 0.012))], (k) => (k > 0.3 ? WW * 0.9 : 0.6), fall));
  const e = onWheel(1.95, WR); g.add(ribbon([e, v3(e.x, lerp(e.y, 0.14, 0.3), e.z + 0.06), v3(e.x, 0.14, e.z + 0.09)], WW * 0.85, fall));
  g.add(drainWater(TAILRACE.map((p) => p.clone().setY(p.y + 0.02)), 0.46, run));
  const foam = ribbon([v3(WX, 0.155, -0.25), v3(WX, 0.15, 0.8), v3(WX - 0.02, 0.14, 2.2)], 0.42, foamMaterial(anims, 1.5, 2.5, 0.42, 0.9)); foam.renderOrder = 2; foam.castShadow = false; g.add(foam);
  drops(g, anims, 40, 0.022, 0.8, (i, _s, s) => { const q = lerp(1.2, 2.9, hash01(i * 3 + 1)), p = onWheel(q, WR + 0.02, (hash01(i + 7) - 0.5) * WW).add(v3(0, -Math.sin(q) * SPIN * s, Math.cos(q) * SPIN * s)); p.y -= 4.9 * s * s; return p.y > 0.14 ? p : null; });
  const tub = new THREE.Mesh(new THREE.PlaneGeometry(TUB.w - 0.06, TUB.z1 - TUB.z0 - 0.06).rotateX(-Math.PI / 2), poolMaterial(anims)); tub.position.set(TUB.x, TUB.h - 0.1, (TUB.z0 + TUB.z1) / 2); tub.userData.live = true; g.add(tub);
}
/** Rohstahl auf der Ablage, das Werkstück, Zangenkette. */
function work(g: THREE.Group, daylight: DaylightState, anims: Anim[]) {
  const raw = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.35 }), lie = (k: number) => v3(lerp(-5.0, -3.72, k), lerp(1.42, HY + 0.02, k) + 0.12, HEARTH.z), L0 = 0.78, S0 = 0.17;
  const queue = [0, 1, 2].map((i) => piece(g, (b) => b.within(frame(v3(0, 0, 0), Math.PI / 2), () => steelBar(b, raw, L0, S0, S0, 9700 + i, 0x8a7a70))));
  const hot = hotMetal(), bar = piece(g, (b) => b.block(hot.mat, 0, 0, -0.5, 1, 1, 1, new THREE.Color(STEEL_BAR), 'z', 0.12));
  const chain = cord(g, new THREE.MeshStandardMaterial({ color: 0x8d8a88, roughness: 0.5, metalness: 0.6 }), 0.026);
  const step = (time: number) => {
    const c = cycle(time, T), k = struck(c), X = trolley(time), y = TOP + 0.06 + drop(time);
    stretch(chain, v3(X, y + 0.14, RAIL.z), v3(X, RAIL.y - 0.2, RAIL.z));
    const s = lerp(S0, 0.095, k), L = lerp(L0, 1.24, k), held = c > 5.7 && c < 23.5;
    hot.set(track(c, [[0.2, 0], [5.6, 1], [8.7, 0.95], [18.5, 0.62], [DIP, 0.5], [DIP + 0.8, 0]]));
    bar.scale.set(s, s, L);
    // Nach jedem Schlag eine Vierteldrehung
    const turn = HITS.reduce((q, e, i) => q + (i % 4 < 3 ? smoothstep(c, e.t + 0.18, e.t + 0.55) : 0), 0) * Math.PI * 0.5;
    bar.rotation.set(0, 0, 0);
    if (held) { const lay = c < 6.4 || Math.abs(X - XS[0]) < 0.3 || Math.abs(X - XS[1]) < 0.3; bar.position.set(X, y + (lay ? s / 2 - 0.06 + 0.005 : 0), ZB); bar.rotation.z = turn; }
    else if (c >= 23.5) {
      // Rutsche hinunter in den Kasten, dort sinkt die Stange in den Stapel
      const q = Math.pow(clamp((c - 23.6) / 1.2, 0, 1), 1.6), sink = track(c, [[25.1, 0], [T, 0.17]]), z = lerp(ZB, 3.92, q), f = smoothstep(z, 2.3, 2.9) * (1 - smoothstep(z, 3.5, 3.9)); bar.position.set(OUT_X, lerp(TOP - 0.02, 0.5, smoothstep(z, 1.9, 3.9)) - sink, z); bar.rotation.x = 0.3 * f;
    } else { const q = track(c, [[0, 0], [1.1, 1]]); bar.position.set(lerp(lie(1).x, HEARTH.x, q), lerp(lie(1).y, HY + 0.07 + 0.05, q), HEARTH.z + L0 / 2 - lerp(0, 0, q)); }
    // im Feuer liegt der Rohling mit dem Ende schon in Reichweite der Zange
    if (c < 5.7) bar.position.z = lerp(HEARTH.z + L0 / 2, ZB, smoothstep(c, 0.6, 1.4));
    const adv = track(c, [[T - 1.3, 0], [T - 0.1, 1]]);
    queue.forEach((o, i) => { const p = lie((2 - i + adv) / 3); o.position.copy(p); o.rotation.z = -0.32; o.visible = !(i === 2 && adv < 0.05); });
  };
  step(0); anims.push(step);
  for (const [i, X] of XS.entries()) sparks(g, anims, { n: 90, at: v3(X, TOP + 0.08, PIVOT.z + ARM), dir: v3(0, 0.5, 0.7), spread: 1.5, speed: 3.2, life: 0.75, seed: 9720 + i * 100, size: 0.02, age: (t, q) => { const c = cycle(t, T), e = HITS.filter((u) => u.i === i && c >= u.t).pop(); return e ? c - e.t - q * 0.05 : -1; } });
  steam(g, daylight, anims, v3(TUB.x, TUB.h, 1.1), (t) => cycle(t, T) - DIP + 0.15, { n: 32, size: 0.95, height: 1.9 });
}

/** Hammerwerk fürs Spiel. */
export function buildHammerwerk(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  water(g, anims); work(g, daylight, anims);
  embers(g, anims, HEARTH.clone().setY(HY - 0.05), 0.84, 0.9, 9740);
  addSoftSmoke(g, daylight, anims, v3(HEARTH.x, 5.25, HEARTH.z - 0.55), { opacity: 0.46, size: 0.8, height: 3.4, tone: 0.6 });
  return g;
}
