// Färberei (Epoche 5, s_dyeworks): langes Haus mit offenem Trockenboden, davor drei Bottiche: Waid (blau), Krapp (rot) und Wau (gelb). Je
// Bottich ein Durchgang: Wasser läuft aus der Holzrinne ein, Farbpflanzen rutschen nach, die Brühe färbt sich; das helle Tuch läuft aus der
// Truhe über die Walze ins Bad und kommt farbig wieder heraus, hinauf über die Haspel auf den Trockenboden. Waidtuch ist erst grün und wird
// an der Luft blau. Danach läuft die blasse Brühe durch den Hahn in die Steinrinne und den Gully. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, drainChannel, drainWater, paving, pool, sink, toRim, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { chute, crate, tub } from './baustoff';
import { addSoftSmoke } from './effekte';
import { spot } from './erz';
import { IRON_DARK, stack } from './esse';
import { cycle, mixMaterial, pour, ribbon, stream, streamMaterial, track, waterMaterial, wayLength } from './fliessen';
import type { BauKit } from './kit';
import { arcStones } from './kultur';
import { channelBed, kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { hash01 } from './kit';
import { chamber, BEAM, cornice, gableRoof, joists, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, timberGable, timberWall, treeShield, wall, type Box } from './mittelalter';
import { kilnFire } from './ofen';
import { hofOf } from './stahl';
import { barrel, frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { clothRun, FULLED, roller } from './tuch';
import { dressYard, yard } from './urzeit';
import { bolt, clothLine, foldedStack, hank, type Sheet } from './weben';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 5, rim = (a: number) => 4.74 + 0.1 * Math.sin(a * 3 + 0.6) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 10701) - 0.5) * 0.3;
const HOUSE: Box = { x0: -3.75, x1: 3.75, z0: -3.45, z1: -0.55 }, STONE = 2.0, FLOOR = 2.16, PAR = 0.82, EAVE = 4.2, RISE = 1.85;
const VZ = 1.0, RI = 0.86, RO = 1.08, TOP = 1.02, LOW = 0.4;
interface Vat { x: number; /** Brühe, Tuch, Tuch frisch aus dem Bad, Pflanzen. */ bath: number; cloth: number; via?: number; plants: number[]; fire: boolean }
const VATS: Vat[] = [
  { x: -2.6, bath: 0x2c6088, cloth: 0x2f62b8, via: 0x8fb04a, plants: [0x5f8f3a, 0x7aa64a, 0x3f6f6a], fire: false },
  { x: 0, bath: 0xa82a20, cloth: 0xcc3a2a, plants: [0xb0482c, 0x8f3420, 0xc9683a], fire: true },
  { x: 2.6, bath: 0xd8a01c, cloth: 0xf0bc2c, plants: [0xc8c040, 0xe0d050, 0x9aa83a], fire: true },
];
const FEED = { y: 1.8, z: -0.3, x0: -3.95, x1: 4.02 }, DRAIN = { y: 0.12, z: 2.34 }, TAP = 0.6, MOUTH = -0.85;
const CLOTH = 0.94, REEL = { y: 3.42, z: 0.12, r: 0.2 }, FRONT = { y: 1.24, z: 2.0, r: 0.07 }, CHEST = 3.18;

// ── Ablauf je Bottich ───────────────────────────────
const T = 45, V0 = 0.7, IN = 10;
/** Weg des Tuchs: Truhe, Walze, Bad, Haspel, über die Brüstung auf den Trockenboden. */
const WAY = [v3(0, 0.36, CHEST), v3(0, 1.0, 2.24), v3(0, FRONT.y + 0.05, 2.07), v3(0, FRONT.y + 0.085, 2.0), v3(0, FRONT.y + 0.04, 1.92), v3(0, 0.96, 1.72), v3(0, 0.62, 1.45), v3(0, 0.5, 1.15), v3(0, 0.62, 0.92), v3(0, 0.96, 0.8),
  v3(0, REEL.y - 0.05, REEL.z + REEL.r + 0.02), ...range(0.3, Math.PI * 0.72, 5).map((a) => v3(0, REEL.y + Math.sin(a) * (REEL.r + 0.02), REEL.z + Math.cos(a) * (REEL.r + 0.02))), v3(0, FLOOR + PAR + 0.07, HOUSE.z1 - 0.02), v3(0, FLOOR + PAR + 0.02, HOUSE.z1 - 0.2), v3(0, FLOOR + 0.06, HOUSE.z1 - 0.3)];
const WAYL = wayLength(WAY), DIP = wayLength(WAY.slice(0, 7)), STEP = (REEL.r * TAU) / 6, PASS = Math.round((WAYL + 7.4) / STEP) * STEP, LONG = PASS - WAYL, OUT = IN + PASS / V0;
const at = (i: number, t: number) => cycle(t, T, (i * T) / 3 + 14);
const level = (c: number) => track(c, [[0.8, 0], [6.5, 1], [OUT + 0.6, 1], [OUT + 6, 0]]);
/** Klappen der Pflanzenluken: offen, solange Farbpflanzen nachrutschen. */
const flap = (c: number) => track(c, [[2.1, 0], [2.95, 1], [6.9, 1], [7.8, 0]]);

/** Halbe Breite der Pflanzenluken. */
const BIN = 0.15;
/** Brett der Brüstung von `a` bis `e`, an den Luken geteilt: über der Luke läuft es weiter (dritter Wert). */
function boards(a: number, e: number): Array<readonly [number, number, boolean]> {
  const cuts = VATS.flatMap((v) => [slipOf(v)[0].x - BIN - 0.02, slipOf(v)[0].x + BIN + 0.02]).filter((x) => x > a + 0.004 && x < e - 0.004), xs = [a, ...cuts, e];
  return xs.slice(1).map((x, i) => [xs[i], x, VATS.some((v) => Math.abs((xs[i] + x) / 2 - slipOf(v)[0].x) < BIN + 0.02)] as const);
}

// ── Haus ────────────────────────────────────────────
function buildHouse(h: Hof) {
  const { M } = h, { b, m } = M, q = HOUSE, D = q.z1 - q.z0, up = EAVE - STONE - 0.06, cz = (q.z0 + q.z1) / 2, wood = (s: number) => shade(BEAM, 10710 + s, 0.1);
  onFace(b, q, 'front', 0, (w) => { wall(M, w, STONE, [-1.3, 1.3].map((x) => ({ x, y: 0.72, w: 0.62, h: 0.82, kind: 'window' as const, arch: 'round' as const })), 10711); joists(M, w, STONE + 0.02, 0.12, 10712); });
  for (const f of ['back', 'left', 'right'] as const) onFace(b, q, f, 0, (w) => {
    wall(M, w, STONE, f === 'right' ? [{ x: 0.35, y: 0, w: 0.98, h: 1.72, kind: 'door', arch: 'round', color: 0x35588c }] : (f === 'back' ? [-2.4, 0, 2.4] : [0]).map((x) => ({ x, y: 0.75, w: 0.55, h: 0.75, kind: 'window' as const, arch: 'round' as const })), 10713 + w);
    cornice(M, w, STONE - 0.1, 10714);
    b.within(frame(v3(0, STONE + 0.06, 0.06)), () => { timberWall(M, w, up, f === 'back' ? [-2.4, 0, 2.4].map((x) => ({ x, y: 0.8, w: 0.6, h: 0.72, shutters: true, flowers: x ? undefined : 0xd8483a })) : [{ x: 0, y: 0.8, w: 0.6, h: 0.72, shutters: true, flowers: 0xf0b23a }], 10716 + w); if (f !== 'back') b.within(frame(v3(0, up, 0)), () => timberGable(M, w / 2, RISE, 10717, true)); });
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, STONE - 0.1, 10720 + sx * 3 + sz);
  // Trockenboden: Dielen, helle Rückwand, Ständer mit Kopfbändern, Brüstung aus Brettern
  b.slab(m.wood, q.x0 + 0.05, q.x1 - 0.05, FLOOR - 0.12, FLOOR, q.z0 + 0.1, q.z1 + 0.12, shade(OAK_LIGHT, 10725), { bev: 0.01, under: true });
  b.quad(m.plaster, v3(q.x0 + 0.1, FLOOR, q.z0 + 0.12), v3(q.x1 - 0.1, FLOOR, q.z0 + 0.12), v3(q.x1 - 0.1, EAVE + 0.3, q.z0 + 0.12), v3(q.x0 + 0.1, EAVE + 0.3, q.z0 + 0.12), new THREE.Color(0xe6d2a6), 2.4, [0, 0], [0.85, 0.7]);
  for (const s of [-1, 1]) { const X = s * (q.x1 - 0.08), e = [v3(X, FLOOR, q.z1), v3(X, FLOOR, q.z0), v3(X, EAVE, q.z0), v3(X, EAVE, q.z1)]; b.quad(m.plaster, ...(s < 0 ? e : [e[1], e[0], e[3], e[2]]) as [V, V, V, V], new THREE.Color(0xe6d2a6), 2.4, [0, 0], [0.85, 0.7]); }
  b.quad(m.wood, v3(q.x0, EAVE + 0.02, q.z0), v3(q.x1, EAVE + 0.02, q.z0), v3(q.x1, EAVE + 0.02, q.z1), v3(q.x0, EAVE + 0.02, q.z1), shade(OAK_DARK, 10727), 0.9, [0, 0], [0.6, 0.6]);
  const posts = [q.x0 + 0.1, -1.3, 1.3, q.x1 - 0.1];
  for (const [i, x] of posts.entries()) { b.block(m.wood, x, (FLOOR + EAVE) / 2, q.z1, 0.19, EAVE - FLOOR, 0.19, wood(i), 'y', 0.12); for (const s of [-1, 1]) if (Math.abs(x + s * 0.5) < q.x1 && !b.far) b.beam(m.wood, v3(x, EAVE - 0.55, q.z1), v3(x + s * 0.5, EAVE - 0.04, q.z1), 0.1, 0.11, wood(5 + i + s), { bevel: 0.1 }); }
  b.block(m.wood, 0, EAVE - 0.02, q.z1, q.x1 - q.x0 + 0.1, 0.2, 0.2, wood(12), 'x', 0.1); b.block(m.wood, 0, FLOOR - 0.03, q.z1 + 0.1, q.x1 - q.x0 + 0.1, 0.18, 0.12, wood(13), 'x', 0.1);
  const n = b.far ? 9 : 40, L = q.x1 - q.x0 - 0.3;
  for (let i = 0; i < n; i++) { const x = lerp(-L / 2, L / 2, (i + 0.5) / n), w = (L / n) * 0.42; for (const [x0, x1, cut] of b.far ? [[x - w, x + w, false] as const] : boards(x - w, x + w)) b.slab(m.wood, x0, x1, FLOOR + (cut ? 0.45 : 0.05), FLOOR + PAR - 0.06, q.z1 - 0.02, q.z1 + 0.03, shade(0x3f7a5a, 10730 + i, 0.08), { bev: 0.008, under: true }); }
  b.block(m.wood, 0, FLOOR + PAR - 0.02, q.z1, L + 0.1, 0.09, 0.15, shade(0xf0e2c4, 10731), 'x', 0.12);
  // Dach mit Zwerchgiebel in der Mitte
  b.within(frame(v3(0, 0, cz)), () => gableRoof(M, { L: (q.x1 - q.x0) / 2 + 0.3, d: D / 2 + 0.08, y: EAVE, rise: RISE, over: 0.3, seed: 10740, boards: [-1, 1], w: 0.23, e: 0.24 }));
  const gz = q.z1 + 0.62, gw = 1.12, gy = EAVE + 0.08, gr = 1.32;
  b.within(frame(v3(0, gy, gz)), () => { timberGable(M, gw, gr, 10745, false); b.within(frame(v3(0, 0.36, 0.09)), () => treeShield(M, 0.5, 0xb8322a, 10746)); });
  b.within(frame(v3(0, 0, gz - 1.12), Math.PI / 2), () => gableRoof(M, { L: 1.32, d: gw + 0.04, y: gy, rise: gr, over: 0.2, seed: 10750, boards: [-1], w: 0.23, e: 0.24 }));
  b.quad(m.wood, v3(-gw, gy, gz - 0.9), v3(gw, gy, gz - 0.9), v3(gw, gy, gz), v3(-gw, gy, gz), shade(OAK, 10751), 0.9, [0, 0], [0.6, 0.6]);
  for (const s of [-1, 1]) { b.block(m.wood, s * (gw - 0.08), gy - 0.06, gz - 0.42, 0.16, 0.16, 0.9, wood(20 + s), 'z', 0.1); b.beam(m.wood, v3(s * (gw - 0.08), EAVE - 0.85, q.z1 + 0.06), v3(s * (gw - 0.08), gy - 0.1, gz - 0.1), 0.13, 0.13, wood(23 + s), { bevel: 0.1 }); }
  // Schlot der beiden Kessel
  stack(b, h.a.m, v3(1.95, EAVE + 0.35, cz - 0.35), 0.34, 0.29, 2.35, 10755, { tones: [0xc4704e, 0xb8624a, 0xce8260], soot: 0.3 });
}
/** Haspeln vor dem Trockenboden, unter dem Boden gefärbte Garnstränge. */
function buildReels(h: Hof) {
  const { M, t } = h, { b, m } = M;
  for (const [i, v] of VATS.entries()) for (const s of [-1, 1]) { const x = v.x + s * (CLOTH / 2 + 0.16); b.beam(m.wood, v3(x, REEL.y - 0.06, HOUSE.z1 - 0.05), v3(x, REEL.y - 0.06, REEL.z + 0.12), 0.1, 0.12, shade(OAK, 10760 + i * 3 + s), { bevel: 0.1 }); b.beam(m.wood, v3(x, FLOOR + 0.05, HOUSE.z1 + 0.16), v3(x, REEL.y - 0.12, REEL.z - 0.02), 0.09, 0.09, shade(OAK_DARK, 10765 + i * 3 + s), { bevel: 0.1 }); b.block(m.wood, x, FLOOR + PAR * 0.7, HOUSE.z1 + 0.04, 0.1, PAR * 1.6, 0.08, shade(OAK, 10768 + i + s), 'y', 0.1); b.block(m.iron, x, REEL.y, REEL.z, 0.12, 0.13, 0.13, new THREE.Color(IRON_DARK), 'y', 0.2); }
  for (const s of [-1, 1]) { const y = 1.58, X = s * 1.3; b.block(m.wood, X, y, 0.0, 0.86, 0.05, 0.05, shade(OAK_DARK, 10770 + s), 'x', 0.25); for (const e of [-1, 1]) b.beam(m.wood, v3(X + e * 0.4, y, 0), v3(X + e * 0.4, FLOOR - 0.14, HOUSE.z1 + 0.1), 0.04, 0.04, shade(OAK, 10772 + e), { bevel: 0 }); [0x2f62b8, 0xcc3a2a, 0xf0bc2c, 0x4f9a4a].forEach((c, k) => b.within(frame(v3(X - 0.3 + k * 0.2, y, 0), 0), () => hank(t, 0.62, 0.075, s > 0 ? c : [0x8a4a9a, 0xe88a34, 0x2f62b8, 0xcc3a2a][k], 10775 + k * 5 + s))); }
}
function buildVats(h: Hof) {
  const { M, t, a } = h, { b, m } = M, half = 0.32 / RO, dark = new THREE.Color(IRON_DARK);
  for (const [i, v] of VATS.entries()) b.within(frame(v3(v.x, 0, VZ)), () => {
    const S = 10800 + i * 40;
    if (!v.fire) { arcStones(b, m.stone, { r0: 0.3, r1: RO + 0.1, y0: -0.03, y1: 0.13, a0: 0, a1: TAU }, 0.5, (s) => pick(QUOIN, s), S, { outer: true, inner: false }); b.within(frame(v3(0, 0.1, 0)), () => tub(M, RI + 0.075, TOP - 0.06, S, LOW - 0.12)); } else {
      // Kupferkessel in gemauertem Ofen, vorn links das Feuerloch
      const from = MOUTH + half, to = MOUTH + TAU - half;
      b.grid(m.brick, range(from, to, b.far ? 12 : 44), [0, 0.45, TOP - 0.12], (q, y) => ({ p: pol(q, RO, y), uv: [(q * RO) / 2.1, y / 2.1], c: new THREE.Color(0xffffff), s: 0.86 + 0.16 * y }));
      b.grid(m.brick, range(MOUTH - half, MOUTH + half, b.far ? 1 : 4), [0.62, TOP - 0.12], (q, y) => ({ p: pol(q, RO, y), uv: [(q * RO) / 2.1, y / 2.1], c: new THREE.Color(0xffffff) }));
      b.within(frame(v3(0, 0, 0), MOUTH), () => { for (const s of [-1, 1]) b.slab(m.stone, s * 0.34 - 0.09, s * 0.34 + 0.09, 0, 0.62, RO - 0.5, RO + 0.09, pick(QUOIN, S + s), { bev: 0.02 }); b.slab(m.stone, -0.46, 0.46, 0.62, 0.78, RO - 0.3, RO + 0.1, pick(QUOIN, S + 3), { bev: 0.025, under: true }); b.quad(m.stone, v3(-0.26, 0, 0.42), v3(0.26, 0, 0.42), v3(0.26, 0.62, 0.42), v3(-0.26, 0.62, 0.42), new THREE.Color(0x2c1c14)); b.slab(m.stone, -0.4, 0.4, -0.03, 0.035, RO - 0.5, RO + 0.42, pick(QUOIN, S + 5), { bev: 0.015 }); });
      arcStones(b, m.stone, { r0: RI + 0.03, r1: RO + 0.07, y0: TOP - 0.13, y1: TOP - 0.02, a0: 0, a1: TAU }, 0.46, (s) => pick(QUOIN, s), S + 6, { outer: true, inner: true, bev: 0.02 });
      b.lathe(m.gold, [[RI + 0.09, TOP - 0.02], [RI + 0.09, TOP + 0.03], [RI - 0.01, TOP + 0.04], [RI - 0.02, LOW + 0.1], [RI - 0.2, LOW - 0.04], [0.001, LOW - 0.08]], b.far ? 14 : 40, (q, k) => shade(k < 3 ? 0xd98a56 : 0xb06a42, Math.floor(q * 5), 0.05));
      // Rauchkanal zum Haus
      b.slab(m.brick, -0.24, 0.24, 0, 0.72, HOUSE.z1 - VZ - 0.02, -RO + 0.12, new THREE.Color(0xffffff), { bev: 0.02, tile: 2.1 }); b.slab(m.stone, -0.29, 0.29, 0.72, 0.8, HOUSE.z1 - VZ - 0.02, -RO + 0.1, pick(QUOIN, S + 9), { bev: 0.02, under: true });
    }
    // Hahn mit Rinne
    b.within(frame(v3(0, 0, 0), TAP), () => { b.beam(m.wood, v3(0, LOW + 0.03, RO - 0.2), v3(0, LOW + 0.0, RO + 0.2), 0.12, 0.12, shade(OAK_DARK, S + 10), { bevel: 0.25 }); b.block(m.wood, 0, LOW + 0.12, RO + 0.09, 0.05, 0.2, 0.05, shade(OAK_LIGHT, S + 11), 'y', 0.1); b.block(m.wood, 0, LOW + 0.22, RO + 0.09, 0.2, 0.045, 0.05, shade(OAK_LIGHT, S + 12), 'x', 0.1); });
    // Walze vorn, Bretterschurz fürs tropfende Tuch, Truhe mit halbem Deckel
    b.within(frame(v3(0, FRONT.y, FRONT.z - VZ)), () => roller(M, CLOTH + 0.12, FRONT.r, S + 14));
    for (const s of [-1, 1]) { const x = s * (CLOTH / 2 + 0.14); b.block(m.wood, x, (FRONT.y + 0.12) / 2, FRONT.z - VZ + 0.02, 0.1, FRONT.y + 0.12, 0.13, shade(OAK, S + 15 + s), 'y', 0.12); b.block(m.stone, x, 0.04, FRONT.z - VZ + 0.02, 0.24, 0.15, 0.26, pick(QUOIN, S + 17 + s), 'y', 0.1); }
    b.within(frame(v3(0, 0, CHEST - VZ)), () => {
      crate(M, 1.16, 0.82, 0.04, 0.44, S + 20); foldedStack(t, a.bronze, frame(v3(0, 0.09, 0.02)), 1.02, 0.66, [FULLED, 0xf0dcb0, FULLED], S + 25, 0.085);
      b.slab(m.wood, -0.62, 0.62, 0.5, 0.545, 0.06, 0.47, shade(OAK, S + 26), { bev: 0.012, under: true }); for (const s of [-1, 1]) b.block(m.iron, s * 0.4, 0.552, 0.265, 0.06, 0.02, 0.4, dark, 'z', 0);
    });
  });
}
/** Pflanzenkasten hinter der Klappe: offener Holzkasten auf dem Trockenboden, darin liegen die Farbpflanzen. */
function buildBin(h: Hof, v: Vat, i: number) {
  const { M } = h, { b, m } = M, x = slipOf(v)[0].x, z = HOUSE.z1 + 0.06, y = FLOOR + 0.09;
  if (b.far) { b.block(m.wood, x, y + 0.17, z - 0.01, 0.34, 0.34, 0.06, new THREE.Color(0x3f7a5a), 'y', 0); return; }
  chamber(M, x - BIN, x + BIN, y, y + 0.34, z, 0.5, 10620 + i * 3, { mat: m.wood, tint: 0xc09a68 });
  for (const s of [-1, 1]) b.block(m.wood, x + s * (BIN + 0.02), y + 0.17, z, 0.04, 0.38, 0.05, shade(OAK, 10630 + i + s), 'y', 0);
  // außen herum Bretter, damit der Kasten auch vom Trockenboden aus einer ist
  b.slab(m.wood, x - BIN - 0.03, x + BIN + 0.03, y + 0.345, y + 0.37, z - 0.53, z - 0.03, shade(OAK, 10635 + i), { bev: 0 }); b.slab(m.wood, x - BIN - 0.03, x + BIN + 0.03, y - 0.03, y + 0.36, z - 0.53, z - 0.505, shade(OAK, 10636 + i), { bev: 0 });
  for (const s of [-1, 1]) b.slab(m.wood, x + s * (BIN + 0.016) - 0.012, x + s * (BIN + 0.016) + 0.012, y - 0.03, y + 0.36, z - 0.53, z - 0.03, shade(OAK, 10638 + i + s), { bev: 0 });
  for (let k = 0; k < 16; k++) { const q = hash01(10640 + i * 20 + k), r = 0.05 + 0.02 * q; b.blob(m.plant, v3(x + (hash01(k * 7 + i) - 0.5) * (BIN * 2 - 0.12), y + 0.05 + (k > 9 ? 0.08 : 0), z - (k > 9 ? 0.28 : 0.12) - q * (k > 9 ? 0.16 : 0.3)), r, r * 0.8, r, shade(v.plants[k % 3], k, 0.12), k, 0.9, 0.2, 6, 4); }
}
/** Holzrinne unter dem Trockenboden mit je einem Auslauf, Rutschen für die Farbpflanzen, Steinrinne. */
const spoutOf = (v: Vat): V[] => [v3(v.x - 0.42, FEED.y - 0.02, FEED.z + 0.1), v3(v.x - 0.36, FEED.y - 0.2, 0.42)];
const slipOf = (v: Vat): V[] => [v3(v.x + 0.86, FLOOR + 0.12, HOUSE.z1 + 0.18), v3(v.x + 0.42, 1.32, 0.5)];
function buildLines(h: Hof) {
  const { M, a } = h, { b, m } = M, F = FEED, L = F.x1 - F.x0, cx = (F.x0 + F.x1) / 2;
  b.block(m.wood, cx, F.y - 0.06, F.z, L, 0.05, 0.26, shade(OAK, 10900), 'x', 0); for (const s of [-1, 1]) b.block(m.wood, cx, F.y + 0.01, F.z + s * 0.13, L, 0.18, 0.045, shade(OAK_LIGHT, 10901 + s), 'x', 0.08);
  for (const x of [-3.5, -1.3, 1.3, 3.5]) b.beam(m.iron, v3(x, F.y - 0.09, F.z + 0.16), v3(x, F.y - 0.09, HOUSE.z1), 0.05, 0.05, new THREE.Color(IRON_DARK), { bevel: 0 });
  // Zulauf: Brunnenstube links, Wasser fällt aus dem Rohr in die Rinne
  b.slab(m.stone, F.x0 - 0.42, F.x0 + 0.02, 0, F.y + 0.42, F.z - 0.3, F.z + 0.3, pick(QUOIN, 10905), { bev: 0.04 }); b.slab(m.stone, F.x0 - 0.5, F.x0 + 0.1, F.y + 0.42, F.y + 0.53, F.z - 0.38, F.z + 0.38, pick(QUOIN, 10906), { bev: 0.03, under: true });
  b.beam(m.iron, v3(F.x0, F.y + 0.22, F.z), v3(F.x0 + 0.2, F.y + 0.21, F.z), 0.1, 0.09, new THREE.Color(IRON_DARK), { bevel: 0.28 });
  for (const [i, v] of VATS.entries()) { const s = spoutOf(v), p = slipOf(v); chute(M, s[0], s[1], 0.14, 10910 + i * 5, 0.09); chute(M, p[0], p[1], 0.3, 10912 + i * 5, 0.13); buildBin(h, v, i); b.block(m.wood, p[0].x, FLOOR + 0.47, HOUSE.z1 + 0.09, 0.42, 0.07, 0.14, shade(OAK, 10913 + i), 'x', 0.1); }
  const d = [v3(3.3, DRAIN.y, DRAIN.z), v3(-3.72, DRAIN.y - 0.02, DRAIN.z)]; channelBed(h, d.map((p) => p.clone().setY(p.y - 0.05)), 0.3, 10930); drainChannel(b, a.m, d, 0.28, 10931, true); b.block(m.stone, 3.36, 0.08, DRAIN.z, 0.12, 0.14, 0.44, pick(QUOIN, 10932), 'z', 0.1);
  const o = [v3(F.x1 + 0.12, 0.12, F.z - 0.2), v3(F.x1 + 0.12, 0.1, 0.85)]; channelBed(h, o.map((p) => p.clone().setY(p.y - 0.05)), 0.28, 10935); drainChannel(b, a.m, o, 0.26, 10936, true);
  for (const v of VATS) { const p = pol(TAP, RO + 0.22, 0).add(v3(v.x, 0, VZ)), q = v3(p.x + 0.06, 0.2, DRAIN.z - 0.12); chute(M, p.setY(LOW - 0.08), q, 0.17, 10940 + v.x, 0.1); }
}
/** Haspel mit sechs Latten, dreht sich um X. */
const reel = (h: Hof) => {
  const { b, m } = h.M;
  for (const x of [-CLOTH / 2 - 0.05, CLOTH / 2 + 0.05]) for (let k = 0; k < 3; k++) { const p = (s: number) => v3(x, Math.cos((k / 3) * Math.PI) * REEL.r * s, Math.sin((k / 3) * Math.PI) * REEL.r * s); b.beam(m.wood, p(-1), p(1), 0.045, 0.06, shade(OAK, 10950 + k), { bevel: 0.1 }); }
  for (let k = 0; k < 6; k++) { const q = (k / 6) * TAU; b.block(m.wood, 0, Math.cos(q) * REEL.r, Math.sin(q) * REEL.r, CLOTH + 0.14, 0.045, 0.045, shade(OAK_LIGHT, 10955 + k), 'x', 0.2); }
  b.block(m.iron, 0, 0, 0, CLOTH + 0.44, 0.05, 0.05, new THREE.Color(IRON_DARK), 'x', 0.2);
};

const spec = (kit: BauKit): AntikYard => ({
  key: 'faerberei', distance: 60,
  fires: [torchFlame(v3(4.1, 0, 1.85))],
  moving: [...VATS.map((v, i) => ({ name: `klappe${i}`, at: v3(slipOf(v)[0].x, FLOOR + 0.435, HOUSE.z1 + 0.11), build: (t: Hof['t'], a: Hof['a']) => { const { b, m } = hofOf(kit, t, a).M; for (const [k, x] of [-0.095, 0, 0.095].entries()) b.slab(m.wood, x - 0.046, x + 0.046, -0.285, 0, -0.012, 0.012, shade(0x3f7a5a, 10990 + i * 3 + k), { bev: 0.004, under: true }); for (const y of [-0.05, -0.22]) b.block(m.iron, 0, y, 0.016, 0.26, 0.03, 0.012, new THREE.Color(IRON_DARK), 'x', 0); }, move: (o: THREE.Object3D, t: number) => { o.rotation.x = -1.4 * flap(at(i, t)); } })), ...VATS.map((v, i) => ({ name: `haspel${i}`, at: v3(v.x, REEL.y, REEL.z), build: (t: Hof['t'], a: Hof['a']) => reel(hofOf(kit, t, a)), move: (o: THREE.Object3D, t: number) => { const c = at(i, t); o.rotation.x = -(Math.min(Math.max(c - IN, 0), OUT - IN) * V0) / REEL.r; } }))],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a), { b } = a, { M } = h, { m } = M;
    yard(t, R, rim, (x, z, c) => { for (const v of VATS) c.lerp(new THREE.Color(v.cloth).lerp(new THREE.Color(0x9a7a58), 0.72), 0.45 * spot(x, z, v.x, 2.9, 1.2)); return 0.94; }, 0.95);
    buildHouse(h); buildReels(h);
    paving(b, a.m, -3.9, 3.78, HOUSE.z1 + 0.04, DRAIN.z - 0.2, 0.58, 0.08, 10960, (x, z) => VATS.every((v) => Math.hypot(x - v.x, z - VZ) > 0.55)); kerbs(h, -3.95, 3.83, HOUSE.z1 + 0.04, DRAIN.z - 0.18, 0.12, 10961, 'lr');
    buildVats(h); buildLines(h);
    torchPost(h, v3(4.1, 0, 1.85), 10970);
    // Fertige Ballen und ein Fass Pottasche an der Seite
    barrel(b, m.parts, v3(-4.25, 0, 1.75), 0.72, 10978);
    b.within(frame(v3(-4.3, 0, 0.95), Math.PI / 2), () => { b.slab(m.wood, -0.46, 0.46, 0.34, 0.41, -0.26, 0.26, shade(OAK_LIGHT, 10980), { bev: 0.012, under: true }); for (const x of [-0.36, 0.36]) b.block(m.wood, x, 0.17, 0, 0.09, 0.34, 0.42, shade(OAK, 10981 + x), 'y', 0.1); [[-0.13, 0.41, 0x2f62b8], [0.13, 0.41, 0xf0bc2c], [0, 0.62, 0xcc3a2a]].forEach(([z, y, c], k) => bolt(t, a.bronze, frame(v3(0, y, z)), 0.8, 0.12, c, 10983 + k)); });
    dressYard(t, R, rim, 46, 66, (x, z) => Math.hypot(x, z) < R - 0.25 && !(Math.abs(x) < 4.05 && z < 2.7 && z > -3.6) && VATS.every((v) => Math.hypot(x - v.x, (z - CHEST) * 1.2) > 0.85) && !(x < -3.8 && z > -0.8 && z < 2.8) && !(x > 3.7 && z > -0.8 && z < 1.4));
  },
});

export const faerbereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const FAERBEREI_WORK: WorkSpot[] = [
  { at: [-1.3, 1.95], face: -2.2, job: 'stößt das Tuch mit der Stange ins Waidbad', path: [[-1.3, 4.6], [-1.3, 2.9], [-1.3, 1.95]] },
  { at: [1.3, 1.95], face: -2.2, job: 'schürt den Kessel und rührt das Krappbad', path: [[1.3, 4.6], [1.3, 2.9], [1.3, 1.95]] },
];

/** Alles, was fließt, rutscht und gefärbt wird. */
function work(g: THREE.Group, kit: BauKit, anims: Anim[]) {
  const F = FEED, y = F.y + 0.035;
  // Rinne: läuft immer durch, was übrig bleibt, fällt am Ende in den Ablauf
  g.add(ribbon([v3(F.x0 + 0.21, y + 0.18, F.z), v3(F.x0 + 0.3, y + 0.12, F.z), v3(F.x0 + 0.34, y, F.z)], 0.08, waterMaterial(anims, 1.6)), ribbon([v3(F.x0 + 0.02, y, F.z), v3(0, y - 0.01, F.z), v3(F.x1, y - 0.02, F.z), v3(F.x1 + 0.08, y - 0.08, F.z), v3(F.x1 + 0.12, 0.16, F.z)], 0.2, waterMaterial(anims, 1.1)));
  g.add(drainWater(toRim([v3(F.x1 + 0.12, 0.14, F.z - 0.18), v3(F.x1 + 0.12, 0.12, 0.85)], 0.26), 0.28, waterMaterial(anims, 1)), sink(v3(F.x1 + 0.12, 0.1, 0.85), 0.26, waterMaterial(anims, 1)));
  const WATER = 0x7a9ea4;
  VATS.forEach((v, i) => {
    const bath = mixMaterial(WATER, v.plants[0], v.bath, 0.15), top = pool(v.fire ? RI - 0.02 : RI - 0.03, 0, v3(0, 0, 0), bath.mat, 0.3), std = bath.mat as THREE.MeshStandardMaterial; std.roughness = 0.35; g.add(top);
    const fill = streamMaterial(anims, WATER, 1.6), s = spoutOf(v), pf = [s[0], s[1], s[1].clone().add(v3(0.01, -0.05, 0.05)), s[1].clone().add(v3(0.02, -1.0, 0.12))].map((p) => p.add(v3(0, 0.025, 0))); g.add(stream(pf, 0.1, fill.mat, 0.06));
    const e = pol(TAP, RO + 0.17, 0).add(v3(v.x, 0, VZ)), pale = new THREE.Color(v.bath).lerp(new THREE.Color(WATER), 0.45).getHex(), tap = streamMaterial(anims, pale, 1.2, { streak: 0xf4ead2, amount: 0.45 }), foot = v3(e.x + 0.1, DRAIN.y + 0.03, DRAIN.z), pt = [e.clone().setY(LOW), e.clone().setY(LOW - 0.06).add(v3(0.01, 0, 0.05)), v3(e.x + 0.07, 0.22, DRAIN.z - 0.12), v3(foot.x - 0.01, 0.17, DRAIN.z - 0.03)];
    const pd = [v3(foot.x + 0.06, DRAIN.y + 0.025, DRAIN.z), v3(-3.49, DRAIN.y + 0.005, DRAIN.z), v3(-3.49, DRAIN.y - 0.02, DRAIN.z)], gutter = streamMaterial(anims, pale, 1.2, { streak: 0xf4ead2, amount: 0.45 });
    g.add(stream(pt, 0.11, tap.mat, 0.09), ribbon(pd, 0.27, gutter.mat)); const pit = sink(v3(-3.72, DRAIN.y - 0.017 + i * 0.001, DRAIN.z), 0.28, gutter.mat, wayLength(pd)); g.add(pit);
    const sl = slipOf(v); pour(g, anims, [sl[0].clone().add(v3(0, 0.07, -0.34)), sl[0], sl[1], sl[1].clone().add(v3(-0.03, -0.06, 0.08)), sl[1].clone().add(v3(-0.04, -0.42, 0.16))], { n: 46, size: 0.042, tones: v.plants, time: 1.1, during: 3.6, width: 0.24, seed: 11000 + i * 60, age: (t) => at(i, t) - 3, ease: 1.4 });
    const cloth = clothRun(g, WAY.map((p) => p.clone().setX(v.x)), CLOTH, { from: FULLED, to: v.cloth, dip: DIP, via: v.via, air: v.via ? 1.9 : undefined });
    const LT = wayLength(pt), LD = wayLength(pd), run = (q: { set: (h: number, t?: number) => void }, c: number, from: number, to: number, w: number) => (c < from ? q.set(-1) : q.set((c - from) * w, (c - to) * w)), D0 = OUT + 0.7, D1 = OUT + 5.8;
    const step = (t: number) => {
      const c = at(i, t), l = level(c);
      top.visible = l > 0.01; top.position.set(v.x, lerp(LOW + 0.05, 0.9, l), VZ); bath.set(track(c, [[4, 0], [9.4, 1]]), t * 0.35);
      std.color.setScalar(1 + 0.45 * smoothstep(c, IN + 6, OUT));
      run(fill, c, 0.5, 6.2, 1.6); run(tap, c, D0, D1, 1.2); run(gutter, c, D0 + LT / 1.2, D1 + LT / 1.2, 1.2); if (c > D1 + (LT + LD + 0.4) / 1.2) { tap.set(-1); gutter.set(-1); }
      cloth.set((c - IN) * V0, (c - IN) * V0 - LONG);
    };
    step(0); anims.push(step);
  });
  // Trockenboden: fertige Tücher im Wind
  const dry: Sheet[] = [[-3.25, 0x2f62b8, 0.5], [-1.62, 0xcc3a2a, 0.52], [-0.98, 0x4f9a4a, 0.52], [0.98, 0xf0bc2c, 0.52], [1.62, 0x2f62b8, 0.52], [3.25, 0xe88a34, 0.5]].map(([x, c, w], k) => ({ at: v3(x, EAVE - 0.16, HOUSE.z1 - 0.12), ry: 0, w, h: 1.02, color: c, seed: 11200 + k * 3, wind: 0.75 }));
  for (const [k, c] of [0x8a4a9a, 0xf0bc2c, 0x2f62b8, 0xcc3a2a, 0x4f9a4a, 0xf0dcb0].entries()) dry.push({ at: v3(-3.1 + k * 1.24, EAVE - 0.1, HOUSE.z1 - 1.05), ry: 0, w: 1.05, h: 1.5, color: c, seed: 11220 + k * 3, wind: 0.55 });
  clothLine(g, kit, anims, dry);
}

/** Färberei fürs Spiel. */
export function buildFaerberei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  work(g, kit, anims);
  kilnFire(g, kit, daylight, anims, VATS.filter((v) => v.fire).map((v) => ({ at: pol(MOUTH, RO - 0.12, 0.04).add(v3(v.x, 0, VZ)), ry: MOUTH, w: 0.22, h: 0.44, deep: 0.5, flame: 0.4 })));
  for (const v of VATS.filter((q) => q.fire)) addSoftSmoke(g, daylight, anims, v3(v.x, TOP, VZ), { opacity: 0.3, size: 0.7, height: 1.5, tone: 0.95 });
  addSoftSmoke(g, daylight, anims, v3(1.95, EAVE + 2.75, (HOUSE.z0 + HOUSE.z1) / 2 - 0.35), { opacity: 0.42, size: 0.75, height: 3, tone: 0.66 });
  return g;
}
