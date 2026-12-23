// Pechsiederei (Epoche 5, s_pitch): Im hohen, geschlossenen Pechofen schwelt harziges Kiefernholz. Der Teer läuft unten heraus, durch eine steinerne
// Rinne in den Eisenkessel und kocht dort zu Pech ein. Eine Winde kippt den Kessel, das schwarze Pech läuft ins Fass; die Fässer rücken auf ihrer
// Bahn aus dem Fassschuppen um den Ofen herum, bekommen am Schwenkarm den Deckel und verschwinden im Lager. Meter, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import type { AntikBin } from './antike';
import { antikModel, buildAntikYard, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { addSoftSmoke } from './effekte';
import { spot } from './erz';
import { cord, embers, IRON, IRON_DARK, steam, stretch, swarm } from './esse';
import { cycle, ribbon, streamMaterial, track, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones } from './kultur';
import { torchFlame, torchPost, type Hof } from './landgut';
import { BEAM, gableRoof, IRONWORK, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, RUBBLE_TILE, SHINGLE, tiles, timberGable, timberWall, treeShield, wall, type Box } from './mittelalter';
import { fir } from './natur';
import { hofOf, room, runner, SLATE } from './stahl';
import { frame, pick, pol, range, sack, shade, soft, TAU, v3, WHITE, type V } from './teile';
import { bark, dressYard, urzeitMaterials, yard } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 4, rim = (a: number) => 3.78 + 0.08 * Math.sin(a * 3 + 1.1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 10501) - 0.5) * 0.3;
/** Pechofen auf seinem Sockel. */
const P = v3(0, 0, -1.4), PH = 1.3, PR = 1.72, KILN: Array<[number, number]> = [[1.28, 0], [1.36, 0.35], [1.33, 0.85], [1.18, 1.4], [0.93, 1.95], [0.62, 2.4], [0.4, 2.72], [0.33, 3.0]];
const HUT: Box = { x0: -3.25, x1: -1.95, z0: -2.15, z1: -0.25 }, STORE: Box = { x0: 1.95, x1: 3.3, z0: -2.1, z1: -0.35 };
/** Kessel: Halbkugel, kippt um die vordere Lippe. */
const LIP = v3(0, 1.08, 1.4), KR = 0.5, MID = v3(0, LIP.y, LIP.z - KR), BEAMY = 2.42, POST = 0.86, GANTRY = 0.42;
const RUN = [v3(0, 1.43, -0.12), v3(0, 1.39, 0.2)], CHUTE = v3(0, 1.37, 0.2), CHUTE_L = 0.45, FALLS = 0.22;
/** Bahn der Fässer: aus dem Schuppen, vorn herum, ins Lager. */
const LX = 2.62, LZ = 1.72, CR = 1.1, BR = 0.24, BH = 0.6, DECK = 0.19, STEP = 0.94, N = 12;
const S1 = LZ - CR + 1.3, S2 = S1 + (CR * Math.PI) / 2, S3 = S2 + 2 * (LX - CR), S4 = S3 + (CR * Math.PI) / 2, MIDWAY = (S2 + S3) / 2;
/** Ort auf der Bahn nach `s` Metern ab der Mitte vorn (negativ = links). */
function lane(d: number): V {
  const s = d + MIDWAY, a = -1.3;
  if (s < S1) return v3(-LX, 0, a + s);
  if (s < S2) { const q = (s - S1) / CR; return v3(-LX + CR - Math.cos(q) * CR, 0, LZ - CR + Math.sin(q) * CR); }
  if (s < S3) return v3(-LX + CR + (s - S2), 0, LZ);
  if (s < S4) { const q = (s - S3) / CR; return v3(LX - CR + Math.sin(q) * CR, 0, LZ - CR + Math.cos(q) * CR); }
  return v3(LX, 0, LZ - CR - (s - S4));
}
const ARM = v3(lane(STEP).x, 0, LZ + 0.62), ARM_R = 0.62, STACK_A = 1.9, TREE = v3(3.1, 0, 1.62);

// ── Ablauf ──────────────────────────────────────────
const T = 21, POUR = 4.2, STOP = 10.6, OPEN = 13.6, CLOSE = 20.0;
const advance = (t: number) => smoothstep(cycle(t, T), 0.2, 2.4);
/** Tiefe des Spiegels unter dem Kesselrand (aufrecht) und Kippwinkel. */
const depth = (c: number) => (c < STOP ? 0.09 : lerp(0.4, 0.09, smoothstep(c, OPEN + 1, T - 0.2)));
const tilt = (t: number) => { const c = cycle(t, T), q0 = Math.asin(0.09 / KR); return c < POUR ? q0 * smoothstep(c, 3.0, POUR) : c < STOP ? lerp(q0, 1.24, Math.pow((c - POUR) / (STOP - POUR), 0.75)) : 1.24 * (1 - smoothstep(c, STOP + 0.2, STOP + 1.9)); };
/** Klapprinne: liegt in der Luft, solange der Kessel kippt. */
const flap = (t: number) => { const c = cycle(t, T); return 1.35 * (smoothstep(c, 1.9, 2.9) - smoothstep(c, 12.5, 13.5)); };
const arm = (t: number) => STACK_A * (1 - smoothstep(cycle(t, T), 4.4, 6.2) + smoothstep(cycle(t, T), 8.4, 10.4));
const press = (t: number) => track(cycle(t, T), [[2.6, 0], [3.8, 0.26], [6.3, 0.26], [6.9, 0.075], [7.6, 0.075], [8.3, 0.26], [10.5, 0.26], [11.4, 0]]);

// ── Ofen ────────────────────────────────────────────
function buildKiln(h: Hof) {
  const { M } = h, { b, m } = M, n = b.far ? 14 : 40, white = new THREE.Color(0xffffff), base = PH, lean = b.lean;
  b.within(frame(P), () => {
    // Sockel aus Bruchstein mit Deckplatten
    b.grid(m.rubble, range(0, TAU, n), range(0, PH - 0.12, b.far ? 1 : 3), (q, y) => ({ p: pol(q, PR + 0.06 * (1 - y / PH), y), uv: [(q * PR) / RUBBLE_TILE, y / RUBBLE_TILE], c: new THREE.Color(0xffffff).lerp(new THREE.Color(0x9db07a), 0.3 * (1 - y)), s: 0.84 + (0.16 * y) / PH }), { closed: true });
    arcStones(b, m.stone, { r0: PR - 0.42, r1: PR + 0.07, y0: PH - 0.12, y1: PH, a0: 0, a1: TAU }, 0.62, (i) => pick(QUOIN, i), 10510, { outer: true });
    b.within(frame(v3(0, PH - 0.02, 0)), () => b.lathe(m.stone, [[PR - 0.4, 0], [0.001, 0.0]], n, (q) => pick(QUOIN, 10511 + Math.floor(q * 2)).multiplyScalar(0.85)));
    // Ofenmantel: Ziegel, unten Lehmputz, oben berußt
    const soot = new THREE.Color(0x4c423c), prof = b.far ? KILN.filter((_, i) => i % 2 === 0 || i === 7) : range(0, KILN.length - 1, 28).map((k) => { const i = Math.min(KILN.length - 2, Math.floor(k)), f = k - i; return [lerp(KILN[i][0], KILN[i + 1][0], f), lerp(KILN[i][1], KILN[i + 1][1], f)] as [number, number]; });
    b.grid(m.brick, range(0, TAU, n), range(0, prof.length - 1, prof.length - 1), (q, k) => { const [r, y] = prof[k], u = soft(q * 3 + 20, y * 2 + 9, 88); return { p: pol(q, r, base + y), uv: [(q * 1.3) / 2.1, y / 2.1], c: white.clone().lerp(soot, clamp(smoothstep(y, 1.9, 3.0) * 0.8 + (u - 0.5) * 0.25, 0, 1)) }; }, { closed: true });
    b.grid(m.plaster, range(0, TAU, n), b.far ? [0, 2] : range(0, 9, 9), (q, k) => { const f = k / (b.far ? 2 : 9), y = f * (0.95 + 0.1 * Math.sin(q * 5) + 0.07 * Math.sin(q * 11)), i = y < 0.35 ? 0 : 1, r = lerp(KILN[i][0], KILN[i + 1][0], (y - KILN[i][1]) / (KILN[i + 1][1] - KILN[i][1])); return { p: pol(q, r + 0.045 * (1 - f * f * 0.8), base + y), uv: [(q * 1.3) / 2.4, y / 2.4], c: new THREE.Color(0xf0dfbc), s: 0.9 + 0.1 * f }; }, { closed: true });
    for (const y of b.far ? [1.25] : [1.18, 1.72, 2.3]) { let i = 0; while (KILN[i + 1][1] < y) i++; const r = lerp(KILN[i][0], KILN[i + 1][0], (y - KILN[i][1]) / (KILN[i + 1][1] - KILN[i][1])); b.lathe(m.iron, [[r + 0.02, base + y - 0.035], [r + 0.035, base + y - 0.03], [r + 0.025, base + y + 0.035], [r, base + y + 0.04]], n, () => new THREE.Color(IRON_DARK)); }
    b.lathe(m.stone, [[0.33, base + 2.94], [0.43, base + 2.96], [0.44, base + 3.08], [0.36, base + 3.1], [0.26, base + 3.09], [0.24, base + 2.8]], n, (q) => pick(QUOIN, 10513 + Math.floor(q * 2)).multiplyScalar(0.8)); b.lathe(m.stone, [[0.26, base + 2.98], [0.001, base + 2.97]], 12, () => new THREE.Color(0x2c2420));
    // Schürloch rechts am Ofen, Eisentür zum Beschicken links oben
    b.within(frame(pol(FIRE_A, 1.3, base), FIRE_A), () => { for (const s of [-1, 1]) b.slab(m.stone, s * 0.34 - 0.11, s * 0.34 + 0.11, 0, 0.5, -0.2, 0.2, pick(QUOIN, 10515 + s), { bev: 0.03 }); b.slab(m.stone, -0.5, 0.5, 0.48, 0.68, -0.25, 0.23, pick(QUOIN, 10517), { bev: 0.03, under: true }); b.quad(m.brick, v3(-0.26, 0, 0.07), v3(0.26, 0, 0.07), v3(0.26, 0.5, 0.07), v3(-0.26, 0.5, 0.07), new THREE.Color(0x4a3026), 2.1); b.slab(m.stone, -0.46, 0.46, 0, 0.05, 0.02, 0.38, pick(QUOIN, 10518), { bev: 0.02 }); });
    b.within(frame(pol(-0.75, 1.17, base + 1.3), -0.75, -0.42), () => { b.slab(m.iron, -0.27, 0.27, -0.27, 0.27, 0, 0.07, new THREE.Color(IRON_DARK), { bev: 0.02 }); b.slab(m.iron, -0.21, 0.21, -0.21, 0.21, 0.07, 0.1, new THREE.Color(IRONWORK), { bev: 0.015 }); if (!b.far) { for (const s of [-1, 1]) b.block(m.iron, -0.27, s * 0.13, 0.08, 0.1, 0.05, 0.05, new THREE.Color(IRON), 'x', 0.1); b.tube(m.iron, range(0, TAU, 10).map((q) => v3(0.12 + Math.sin(q) * 0.05, Math.cos(q) * 0.05, 0.12)), [0.012], new THREE.Color(IRON), 5); } });
    // Treppe auf den Sockel
    b.within(frame(v3(0, 0, 0), STAIR_A), () => { const k = 5; for (let i = 0; i < k; i++) { const y = ((i + 1) * PH) / (k + 1), z = PR + 0.05 + (k - 1 - i) * 0.17; b.slab(m.stone, -0.32, 0.32, b.far ? 0 : y - 0.215, y, PR - 0.1, z + 0.17, pick(QUOIN, 10520 + i), { bev: 0.025 }); } });
  });
  // Auslauf und Teerrinne
  b.slab(m.stone, -0.24, 0.24, PH, PH + 0.42, -0.22, 0.0, pick(QUOIN, 10525), { bev: 0.03 }); b.slab(m.stone, -0.08, 0.08, PH + 0.08, PH + 0.26, -0.01, 0.006, new THREE.Color(0x241c18), { bev: 0 });
  runner(M, RUN, 0.15, 10526, PH - 0.5);
  b.lean = lean;
}
const FIRE_A = 1.02, STAIR_A = -0.86, FIRE = pol(FIRE_A, 1.42, PH + 0.03).add(P);

// ── Schuppen und Lager ──────────────────────────────
function buildHuts(h: Hof) {
  const { M } = h, { b, m } = M, q = HUT, cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, W = q.x1 - q.x0, D = q.z1 - q.z0, eave = 1.75, rise = 1.15;
  // Fassschuppen: Fachwerk mit Schindeldach, Giebel nach vorn
  for (const f of ['back', 'left', 'right'] as const) onFace(b, q, f, 0, (w) => { wall(M, w, 0.4, [], 10530 + w); b.within(frame(v3(0, 0.4, 0.01)), () => timberWall(M, w, eave - 0.4, f === 'left' && !b.far ? [{ x: 0, y: 0.35, w: 0.5, h: 0.6, shutters: true }] : [], 10532 + w, { mid: 0.6 })); });
  b.within(frame(v3(cx, 0, q.z1)), () => { room(M, 0.86, 1.3, 1.6, 10535); for (const s of [-1, 1]) { b.slab(m.stone, s * 0.54 - 0.11, s * 0.54 + 0.11, 0, 0.4, -0.2, 0.03, pick(QUOIN, 10536 + s), { bev: 0.02 }); b.block(m.wood, s * 0.54, 0.4 + (eave - 0.4) / 2, -0.08, 0.2, eave - 0.4, 0.2, shade(BEAM, 10537 + s), 'y', 0.1); } b.block(m.wood, 0, 1.42, -0.06, 1.1, 0.2, 0.18, shade(BEAM, 10539), 'x', 0.1); b.quad(m.plaster, v3(-0.44, 1.5, 0), v3(0.44, 1.5, 0), v3(0.44, eave, 0), v3(-0.44, eave, 0), new THREE.Color(0xf2e6cc), 2.4); });
  for (const s of [-1, 1]) b.within(frame(v3(cx, eave, s < 0 ? q.z0 : q.z1), s < 0 ? Math.PI : 0), () => timberGable(M, W / 2, rise, 10540 + s, false));
  b.within(frame(v3(cx, 0, cz), Math.PI / 2), () => gableRoof(M, { L: D / 2 + 0.24, d: W / 2, y: eave + 0.05, rise, over: 0.3, seed: 10543, tones: SHINGLE, mat: m.wood, w: 0.19, e: 0.26, boards: [-1, 1] }));
  // Lager: Bruchstein, Schieferdach als Pult, fällt nach außen
  const u = STORE, ux = (u.x0 + u.x1) / 2, UW = u.x1 - u.x0, y0 = 2.55, y1 = 1.8;
  onFace(b, u, 'front', 0, (w) => { wall(M, w, y1, [{ x: LX - ux, y: 0, w: 0.86, h: 1.35, kind: 'open', arch: 'round', T: 0.3 }], 10550); b.within(frame(v3(LX - ux, 0, 0)), () => room(M, 0.86, 1.35, 1.55, 10551)); }); onFace(b, u, 'back', 0, (w) => wall(M, w, y1, [], 10552)); onFace(b, u, 'right', 0, (w) => wall(M, w, y1, [], 10553)); onFace(b, u, 'left', 0, (w) => wall(M, w, y0, [], 10554));
  for (const s of [-1, 1]) b.within(frame(v3(ux, y1, s < 0 ? u.z0 : u.z1), s < 0 ? Math.PI : 0), () => { b.tri(m.plaster, v3(-UW / 2, 0, 0), v3(UW / 2, 0, 0), v3((-s * UW) / 2, y0 - y1, 0), new THREE.Color(0xf2e6cc), 2.4); });
  quoins(M, u.x1, u.z1, 1, 1, 0, y1, 10556); quoins(M, u.x1, u.z0, 1, -1, 0, y1, 10557);
  const slope = Math.atan2(y0 - y1, UW), run = UW / Math.cos(slope) + 0.5, f = new THREE.Matrix4().makeBasis(v3(0, 0, -1), v3(-Math.cos(slope), Math.sin(slope), 0), v3(Math.sin(slope), Math.cos(slope), 0)); f.setPosition(v3(u.x1 + 0.3 * Math.cos(slope), y1 - 0.3 * Math.sin(slope) + 0.08, (u.z0 + u.z1) / 2));
  const DD = u.z1 - u.z0 + 0.5; b.within(f, () => { tiles(M, DD, run, 10560, { tones: SLATE, w: 0.24, e: 0.22 }); b.quad(m.wood, v3(DD / 2, 0, -0.07), v3(-DD / 2, 0, -0.07), v3(-DD / 2, run, -0.07), v3(DD / 2, run, -0.07), shade(OAK, 10562), 0.9, [0, 0], [0.75, 0.6]); for (const e of [-1, 1]) b.beam(m.wood, v3((e * DD) / 2, -0.04, -0.05), v3((e * DD) / 2, run, -0.05), 0.07, 0.2, shade(WHITE, e, 0.04), { up: v3(0, 0, 1), bevel: 0 }); });
  b.within(frame(v3(u.x1 + 0.04, 1.2, -1.2), Math.PI / 2), () => treeShield(M, 0.5, 0x3a3a44, 10565));
}
/** Herd und Kippgerüst des Kessels, Fassbahn, Deckelstapel, Kiefer, Holz und Kohle. */
function buildFront(h: Hof) {
  const { M, t } = h, { b, m } = M, c = (s: number) => shade(BEAM, 10570 + s, 0.08), o = (s: number) => shade(OAK, 10580 + s, 0.08), iron = new THREE.Color(IRON_DARK);
  for (const s of [-1, 1]) { b.slab(m.brick, s * 0.62 - 0.12, s * 0.62 + 0.12, 0, 0.72, 0.42, 1.24, new THREE.Color(0xffffff), { bev: 0.02, tile: 2.1 }); b.slab(m.stone, s * 0.62 - 0.15, s * 0.62 + 0.15, 0.72, 0.8, 0.4, 1.28, pick(QUOIN, 10571 + s), { bev: 0.02, under: true }); b.slab(m.stone, s * 0.62 - 0.1, s * 0.62 + 0.1, 0.8, LIP.y - 0.04, LIP.z - 0.24, LIP.z - 0.04, pick(QUOIN, 10573 + s), { bev: 0.02 }); b.block(m.iron, s * 0.62, LIP.y - 0.01, LIP.z - 0.09, 0.14, 0.12, 0.16, iron, 'y', 0.1); }
  b.slab(m.brick, -0.5, 0.5, 0, 0.6, 0.36, 0.46, new THREE.Color(0x6a4a3c), { bev: 0 }); b.slab(m.stone, -0.5, 0.5, 0, 0.06, 0.44, 1.26, new THREE.Color(0x6e5c50), { bev: 0 });
  if (!b.far) for (let i = 0; i < 6; i++) t.log(v3(-0.4, 0.12 + (i % 2) * 0.09, 0.62 + i * 0.08), v3(0.4, 0.13 + (i % 2) * 0.09, 0.66 + i * 0.07), 0.05, 0.045, { tint: shade(0x5a4030, i, 0.2), seed: 10575 + i, seg: 7, rings: 2 });
  // Kippgerüst mit Winde
  for (const s of [-1, 1]) { b.block(m.wood, s * POST, BEAMY / 2, GANTRY, 0.15, BEAMY, 0.15, c(s), 'y', 0.12); b.block(m.stone, s * POST, 0.06, GANTRY, 0.32, 0.14, 0.32, pick(QUOIN, 10577 + s), 'y', 0.1); if (!b.far) b.beam(m.wood, v3(s * POST, BEAMY - 0.5, GANTRY), v3(s * (POST - 0.42), BEAMY - 0.06, GANTRY), 0.1, 0.1, c(3 + s), { bevel: 0.1 }); }
  b.block(m.wood, 0, BEAMY + 0.04, GANTRY, POST * 2 + 0.5, 0.17, 0.18, c(5), 'x', 0.1); for (const x of [-EYE.x, EYE.x, POST + 0.17]) b.within(frame(v3(x, BEAMY - 0.12, GANTRY), 0, Math.PI / 2), () => b.lathe(m.iron, [[0.001, -0.035], [0.1, -0.035], [0.075, 0], [0.1, 0.035], [0.001, 0.035]], b.far ? 6 : 14, () => iron));
  for (const s of [-1, 1]) b.block(m.iron, POST + 0.17 + s * 0.13, WINCH.y, GANTRY, 0.03, 0.12, 0.12, iron, 'y', 0.1);
  // Fassbahn: zwei Bohlen auf Schwellen
  const L = S4 + 1.3, n = b.far ? 14 : 44, pts = range(-MIDWAY, L - MIDWAY, n).map(lane), side = (i: number, e: number) => { const d = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(); return pts[i].clone().add(v3(-d.z * e, 0, d.x * e)); };
  for (const e of [-0.15, 0.15]) for (let i = 0; i < n; i++) b.beam(m.wood, side(i, e).setY(DECK - 0.04), side(i + 1, e).setY(DECK - 0.04), 0.09, 0.08, o(i % 7), { bevel: 0 }); for (let i = 0; i <= n; i += b.far ? 4 : 3) b.beam(m.wood, side(i, -0.3).setY(0.075), side(i, 0.3).setY(0.075), 0.12, 0.13, shade(OAK_DARK, i, 0.08), { bevel: 0.1 });
  // Säule des Schwenkarms, Deckelstapel
  b.block(m.stone, ARM.x, 0.07, ARM.z, 0.4, 0.16, 0.4, pick(QUOIN, 10590), 'y', 0.1); b.block(m.wood, ARM.x, 0.62, ARM.z, 0.13, 1.1, 0.13, c(8), 'y', 0.12);
  const st = pol(Math.PI + STACK_A, ARM_R, 0).add(ARM); b.block(m.wood, st.x, 0.31, st.z, 0.44, 0.5, 0.44, o(9), 'y', 0.04); for (let i = 0; i < 6; i++) b.within(frame(v3(st.x, 0.56 + i * 0.038, st.z), i), () => lid(b, m, i));
  // Harzkiefer: angeritzte Rinde mit Tropfschale
  t.log(TREE.clone().setY(-0.05), TREE.clone().setY(1.75), 0.13, 0.085, { tint: bark(10591), seed: 10591, seg: 10, rings: 5, bend: 0.01, ground: true, knots: 2 }); fir(t, TREE.clone().setY(1.2), 2.9, 0.68, 10592);
  const up = v3(0, 1, 0), face = pol(-0.35, 1, 0), sx = up.clone().cross(face), at = (x: number, y: number, z = 0.128) => TREE.clone().addScaledVector(face, z).addScaledVector(sx, x).setY(y);
  if (!b.far) { for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.beam(m.wood, at(0, 0.72 + i * 0.11, 0.135), at(s * 0.085, 0.82 + i * 0.11, 0.105), 0.022, 0.03, new THREE.Color(0xf4c078), { up: face, bevel: 0 }); b.beam(m.wood, at(0, 0.62, 0.137), at(0, 1.06, 0.137), 0.02, 0.02, new THREE.Color(0xf0a840), { up: face, bevel: 0 }); }
  b.within(frame(at(0, 0.5, 0.2)), () => b.lathe(m.stone, [[0.001, 0], [0.06, 0], [0.085, 0.11], [0.07, 0.1], [0.001, 0.08]], b.far ? 5 : 12, (_q, k) => new THREE.Color(k > 2 ? 0xf0a840 : 0xb8653c)));
  // Kiefernscheite, Kohlensäcke
  b.within(frame(v3(-2.75, 0, 2.15), 0.9), () => { for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) if (b.far) { if (j === 0 && i === 0) b.block(m.wood, 0, 0.2, 0, 0.8, 0.42, 1.2, bark(1), 'z', 0); } else t.log(v3((i - (3 - j) / 2) * 0.22, 0.11 + j * 0.19, -0.6), v3((i - (3 - j) / 2) * 0.22, 0.11 + j * 0.19, 0.6), 0.11, 0.105, { tint: bark(10595 + i + j * 5), seed: 10595 + i + j * 5, seg: 10, rings: 3 }); });
  sack(b, m.parts, v3(-1.65, 0, 2.75), 0.55, 10600); sack(b, m.parts, v3(-1.35, 0, 3.05), 0.5, 10601);
}
const EYE = { x: 0.34, z: -KR - 0.45 };
const WINCH = v3(POST + 0.17, 0.98, GANTRY);
/** Fassdeckel, Ursprung = Unterseite. */
const lid = (b: AntikBin, m: { wood: THREE.Material }, seed: number) => { b.lathe(m.wood, [[BR * 0.84, 0], [BR * 0.84, 0.03], [0.001, 0.03]], b.far ? 7 : 18, () => shade(OAK_LIGHT, 10610 + seed, 0.08)); if (!b.far) b.block(m.wood, 0, 0.038, 0, BR * 1.4, 0.02, 0.06, shade(OAK, seed), 'x', 0); };
/** Offenes Fass aus Dauben mit Eisenreifen, Ursprung = Boden. */
function cask(b: AntikBin, m: { wood: THREE.Material; iron: THREE.Material }) {
  const r = (y: number) => BR * (0.84 + 0.16 * Math.sin((y / BH) * Math.PI)), n = 20;
  for (let i = 0; i < n; i++) { const a0 = (i / n) * TAU + 0.012, a1 = ((i + 1) / n) * TAU - 0.012, c = shade(OAK, 10620 + i, 0.12); for (let k = 0; k < 4; k++) { const y0 = (k / 4) * BH, y1 = ((k + 1) / 4) * BH; b.quad(m.wood, pol(a0, r(y0), y0), pol(a1, r(y0), y0), pol(a1, r(y1), y1), pol(a0, r(y1), y1), c, 0.9, [i * 0.13, k * 0.17]); } }
  b.lathe(m.wood, [[BR * 0.84, BH], [BR * 0.75, BH], [BR * 0.78, 0.2], [0.001, 0.1]], n, (_q, k) => new THREE.Color(k < 2 ? 0xc49a68 : 0x5a402c));
  for (const y of [0.07, 0.19, BH - 0.19, BH - 0.07]) b.lathe(m.iron, [[r(y) + 0.004, y - 0.022], [r(y) + 0.012, y - 0.02], [r(y) + 0.012, y + 0.02], [r(y) + 0.004, y + 0.022]], n, () => new THREE.Color(IRON_DARK));
}

// ── Bewegte Teile ───────────────────────────────────
/** Eisenkessel, Ursprung = vordere Lippe. */
const cauldron = (h: Hof) => {
  const { b, m } = h.M, c = new THREE.Color(0x565c64), k = b.far ? 4 : 10, r = KR + 0.03;
  b.within(frame(v3(0, 0, -KR)), () => {
    b.lathe(m.iron, [...range(-Math.PI / 2 + 0.001, 0, k).map((q) => [Math.cos(q) * r, Math.sin(q) * r] as [number, number]), [r + 0.05, 0.0], [r + 0.05, 0.05], [KR - 0.01, 0.05], ...range(0, -Math.PI / 2 + 0.001, k).map((q) => [Math.cos(q) * (KR - 0.015), Math.sin(q) * (KR - 0.015)] as [number, number])], b.far ? 10 : 30, (_q, i) => (i <= k + 2 ? c : new THREE.Color(0x3a3634)));
    for (const s of [-1, 1]) { b.beam(m.iron, v3(s * KR * 0.75, 0, KR * 0.72), v3(s * 0.72, 0.0, KR - 0.09), 0.09, 0.09, c, { bevel: 0.2 }); }
    b.beam(m.iron, v3(0, 0.02, KR - 0.02), v3(0, 0.03, KR + 0.13), 0.17, 0.035, c, { w1: 0.1, bevel: 0.1 });
    for (const s of [-1, 1]) b.tube(m.iron, range(0, TAU, b.far ? 5 : 10).map((q) => v3(s * EYE.x + Math.sin(q) * 0.05, 0.06 + Math.cos(q) * 0.05, EYE.z + KR)), [b.far ? 0.03 : 0.016], new THREE.Color(IRON), 6);
  });
};
/** Eiserne Klapprinne vom Ofen in den Kessel, Ursprung = Gelenk. */
const chute = (h: Hof) => { const { b, m } = h.M, c = new THREE.Color(0x6a6258), L = CHUTE_L; b.block(m.iron, 0, -0.005, L / 2, 0.18, 0.02, L, c, 'z', 0); for (const s of [-1, 1]) b.block(m.iron, s * 0.09, 0.035, L / 2, 0.018, 0.09, L, c, 'z', 0); b.block(m.iron, 0, -0.015, 0, 0.3, 0.035, 0.035, new THREE.Color(IRON), 'x', 0.2); };
const swing = (h: Hof) => { const { b, m } = h.M; b.block(m.wood, 0, 0, 0, 0.17, 0.2, 0.17, shade(OAK_DARK, 10630), 'y', 0.12); b.beam(m.wood, v3(0, 0.06, 0.28), v3(0, 0.06, -ARM_R - 0.05), 0.09, 0.1, shade(OAK_LIGHT, 10631), { bevel: 0.1 }); b.block(m.stone, 0, 0.0, 0.3, 0.2, 0.2, 0.16, pick(QUOIN, 10632), 'y', 0.1); b.block(m.iron, 0, -0.09, -ARM_R, 0.045, 0.24, 0.045, new THREE.Color(IRON), 'y', 0.2); b.within(frame(v3(0, -0.23, -ARM_R)), () => b.lathe(m.iron, [[0.001, 0], [0.14, 0], [0.14, 0.03], [0.001, 0.035]], b.far ? 6 : 16, () => new THREE.Color(IRON_DARK))); };
const ARM_Y = DECK + BH + 0.03 + 0.23 - 0.075;
const drum = (h: Hof) => { const { b, m } = h.M; b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.11], [0.09, -0.11], [0.06, -0.09], [0.06, 0.09], [0.09, 0.11], [0.001, 0.11]], b.far ? 6 : 14, () => shade(OAK_LIGHT, 10635))); for (let k = 0; k < 4; k++) { const q = (k / 4) * TAU; b.beam(m.wood, v3(0.2, 0, 0), v3(0.2, Math.sin(q) * 0.27, Math.cos(q) * 0.27), 0.035, 0.035, shade(OAK, k), { up: v3(1, 0, 0), bevel: 0.2 }); } b.block(m.iron, 0.1, 0, 0, 0.26, 0.04, 0.04, new THREE.Color(IRON), 'x', 0.2); };
/** Die zwei Ösen hinten am Kesselrand, dazwischen liegt die Klapprinne. */
const eye = (q: number, side: number) => { const z = EYE.z, y = 0.1; return v3(side * EYE.x, LIP.y + y * Math.cos(q) - z * Math.sin(q), LIP.z + y * Math.sin(q) + z * Math.cos(q)); };
const TORCH = v3(-3.42, 0, 0.3);

const spec = (kit: BauKit): AntikYard => ({
  key: 'pechsiederei', distance: 52,
  fires: [{ at: v3(0, 0.12, 0.92), r: 0.3, h: 0.5, light: 5 }, { at: FIRE, r: 0.17, h: 0.42, light: 3 }, torchFlame(TORCH)],
  moving: [
    { name: 'kessel', at: LIP, build: (t, a) => cauldron(hofOf(kit, t, a)), move: (o, t) => { o.rotation.x = tilt(t); } },
    { name: 'rinne', at: CHUTE, build: (t, a) => chute(hofOf(kit, t, a)), move: (o, t) => { o.rotation.x = FALLS - flap(t); } },
    { name: 'winde', at: WINCH, build: (t, a) => drum(hofOf(kit, t, a)), move: (o, t) => { o.rotation.x = eye(tilt(t), 1).distanceTo(v3(EYE.x, BEAMY - 0.12, GANTRY)) / 0.06; } },
    { name: 'arm', at: ARM.clone().setY(ARM_Y), build: (t, a) => swing(hofOf(kit, t, a)), move: (o, t) => { o.rotation.y = arm(t); o.position.y = press(t); } },
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a);
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x4a3c34), 0.5 * Math.max(spot(x, z, 0, 1.5, 1.7), spot(x, z, -1, 2.8, 0.8))); return 0.94; }, 1);
    buildKiln(h); buildHuts(h); buildFront(h); torchPost(h, TORCH, 10640);
    dressYard(t, R, rim, 40, 62, (x, z) => Math.hypot(x, z) < R - 0.25 && z > -0.2 && Math.hypot(x, z - P.z) > PR + 0.9 && !(Math.abs(x) < 2.1 && z < LZ + 1.1) && !(Math.abs(x + 0.45) < 0.5 && z > 2) && !(Math.abs(x - 2.1) < 0.5 && z > 1.5) && !(Math.hypot(x, z) < 3.25 && z < LZ + 0.4) && Math.hypot(x + 2.75, z - 2.15) > 0.8 || (z < -0.3 && Math.hypot(x, z) > 3.4 && Math.abs(x) < 1.5));
  },
});

export const pechsiedereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const PECHSIEDEREI_WORK: WorkSpot[] = [
  { at: [1.6, 0.8], face: -Math.PI / 2, job: 'kippt den Pechkessel mit der Winde', path: [[1.9, 3.4], [1.85, 2.3], [1.6, 0.8]] },
  { at: [-0.5, 2.45], face: Math.PI, job: 'rückt die Fässer weiter und wacht über den Guss', path: [[-0.4, 3.85], [-0.5, 2.45]] },
];

/** Teer, Pech, Fässer, Deckel. */
function work(g: THREE.Group, kit: BauKit, daylight: DaylightState, anims: Anim[]) {
  const u = urzeitMaterials(kit, false), iron = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.4 }), m = { wood: u.wood, iron }, o = { streak: 0x7a6250, amount: 0.75, fine: 0.8, rough: 0.12 };
  // Teer aus dem Ofen
  const tar = streamMaterial(anims, 0x2c1a10, 0.35, o), tip = CHUTE.clone().add(v3(0, -Math.sin(FALLS) * CHUTE_L + 0.012, Math.cos(FALLS) * CHUTE_L)), way = [...RUN, CHUTE.clone().add(v3(0, 0.012, 0.03)), tip, tip.clone().add(v3(0, -0.05, 0.05)), tip.clone().add(v3(0, -0.18, 0.08)), tip.clone().add(v3(0, -0.55, 0.09))], L = wayLength(way), flow = ribbon(way, (k) => (k < 0.4 ? 0.13 : 0.07), tar.mat); g.add(flow);
  // Pech beim Gießen
  const pitch = streamMaterial(anims, 0x17100c, 0.9, o), F = lane(0), spout = [v3(0, LIP.y + 0.035, LIP.z - 0.06), v3(0, LIP.y + 0.035, LIP.z + 0.1), v3(0, LIP.y + 0.0, LIP.z + 0.17), v3(0, LIP.y - 0.1, LIP.z + 0.225), v3(0, 0.75, F.z - 0.05), v3(0, 0.34, F.z - 0.02)], PL = wayLength(spout), fall = ribbon(spout, (k) => (k < 0.3 ? 0.1 : 0.065), pitch.mat); g.add(fall);
  const black = new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.1, metalness: 0.1, envMapIntensity: 1.3 }), pool = new THREE.Mesh(new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2), black); pool.userData.live = true; pool.receiveShadow = true; g.add(pool);
  const B = 22, foam = swarm(g, B, (b) => b.blob(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15 }), v3(0, 0, 0), 1, 0.6, 1, new THREE.Color(0x3c2a20), 10650, 1, 0, 9, 5)), at = v3(0, 0, 0);
  const casks = swarm(g, N, (b) => cask(b, m)), lids = swarm(g, N + 1, (b) => lid(b, m, 1)), fills = swarm(g, N, (b) => b.lathe(black, [[BR * 0.77, 0], [0.001, 0.004]], 18, () => new THREE.Color(0xffffff)));
  const chain = [0, 1, 2, 3].map(() => cord(g, iron, 0.014, 0x9aa0a6)), first = -6;
  const step = (time: number) => {
    const c = cycle(time, T), q = tilt(time), move = advance(time), sinQ = Math.sin(q), pouring = c > POUR && c < STOP + 0.3;
    // Der Spiegel bleibt waagrecht, auch wenn der Kessel kippt: beim Gießen steht er genau an der Lippe
    const d = c < POUR || c > STOP + 0.2 ? depth(c) : KR * sinQ, my = LIP.y + KR * sinQ, mz = LIP.z - KR * Math.cos(q), y = c >= POUR && c <= STOP ? LIP.y + 0.012 : my - (c > STOP ? depth(c) : d), rr = Math.sqrt(Math.max(0.002, (KR - 0.02) ** 2 - (my - y) ** 2));
    pool.position.set(0, y, mz); pool.scale.set(rr, 1, rr);
    for (let i = 0; i < B; i++) { const Q = 1.0 + hash01(i), a = time + hash01(i + 5) * Q, k = cycle(a, Q) / Q, n = Math.floor(a / Q), w = hash01(i * 7 + (n % 97) * 13) * TAU, r = Math.sqrt(hash01(i * 11 + (n % 89) * 5)) * Math.max(0, rr - 0.08), s = (0.025 + 0.035 * hash01(i + 9)) * Math.sin(Math.min(1, k * 1.12) * Math.PI) * (pouring ? 0.35 : 1); if (s < 0.003) foam.hide(i); else foam.put(i, at.set(Math.sin(w) * r, y - 0.003, mz + Math.cos(w) * r), undefined, s); } foam.done();
    for (const [i, s] of [[0, -1], [3, 1]]) stretch(chain[i], eye(q, s), v3(s * EYE.x, BEAMY - 0.12, GANTRY + 0.09)); stretch(chain[1], v3(-EYE.x, BEAMY - 0.03, GANTRY), v3(POST + 0.17, BEAMY - 0.03, GANTRY)); stretch(chain[2], v3(WINCH.x, BEAMY - 0.12, GANTRY + 0.09), v3(WINCH.x, WINCH.y, GANTRY + 0.05));
    tar.set(c >= OPEN ? (c - OPEN) * 0.6 : c < 2 ? 9 : -1, c >= CLOSE ? (c - CLOSE) * 0.62 : c < 2 ? (c + T - CLOSE) * 0.62 : -1); flow.visible = c >= OPEN || c < Math.max(0, L / 0.62 - (T - CLOSE));
    pitch.set(c >= POUR ? (c - POUR) * 1.9 : -1, c > STOP ? (c - STOP) * 2.2 : -1); fall.visible = c >= POUR && c < STOP + PL / 2;
    // Fässer rücken weiter: leer, unter dem Kessel, voll, mit Deckel
    for (let i = 0; i < N; i++) {
      const k = first + i + move, p = lane(k * STEP), full = first + i === -1 ? smoothstep(c, POUR + 0.6, STOP) : first + i >= 0 ? 1 : 0, closed = first + i > 0 || (first + i === 0 && c > 6.95);
      casks.put(i, p.setY(DECK)); if (full > 0.01 && !closed) fills.put(i, p.clone().setY(DECK + 0.12 + full * (BH - 0.2)), undefined, 1); else fills.hide(i);
      if (closed) lids.put(i, p.clone().setY(DECK + BH - 0.022)); else lids.hide(i);
    }
    // Deckel am Schwenkarm
    if (c > 2.7 && c <= 6.95) { const a = arm(time), z = pol(a + Math.PI, ARM_R, 0).add(ARM); lids.put(N, z.setY(ARM_Y - 0.23 + press(time) - 0.05)); } else lids.hide(N);
    casks.done(); fills.done(); lids.done();
  };
  step(0); anims.push(step);
  steam(g, daylight, anims, v3(0, LIP.y, MID.z), (t) => cycle(t, 3.6), { n: 16, size: 0.5, height: 1.2, during: 3, life: 2.2 });
  embers(g, anims, v3(0, 0.1, 0.9), 0.7, 0.6, 10660); embers(g, anims, FIRE.clone().add(v3(0, -0.01, 0)), 0.3, 0.24, 10661);
}

/** Pechsiederei fürs Spiel. */
export function buildPechsiederei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  work(g, kit, daylight, anims);
  addSoftSmoke(g, daylight, anims, v3(P.x, PH + 3.15, P.z), { opacity: 0.6, size: 1.0, height: 4.2, tone: 0.42 });
  return g;
}
