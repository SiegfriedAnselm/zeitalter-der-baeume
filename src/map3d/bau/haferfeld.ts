// Haferfeld (Epoche 5, r_oats): ein Schlag Hafer, halb geschnitten, daneben die Dreschscheune, der Rutenberg mit Garben unter dem
// verstellbaren Dach, Räderpflug und Egge, ein runder Taubenturm (Taubenmist war der beste Dünger). Ablauf: Der Schwingbrunnen taucht den
// Eimer ein, hebt ihn, schwenkt zum Trog und kippt ihn aus; das Wasser läuft durch die Holzrinne am Feld entlang und versickert in den Furchen.
// Im Hafer dreht sich ein Klapperrad gegen die Vögel. Meter, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, paving, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { addCirclingDoves } from './effekte';
import { cycle, ribbon, streamMaterial, track, wayLength } from './fliessen';
import { sheaf } from './lager';
import { hash01, type BauKit } from './kit';
import { blowWind, crop, furrows, still, stook, WATER } from './landbau';
import { bucket, climber, dungHeap, harrow, hayWagon, kerbs, lane, plankDoor, torchFlame, torchPost, wagonWheel, WAGON, wheelPlough, WHEELS, type Hof } from './landgut';
import { OAT, OAT_EAR } from './mittelflur';
import { BEAM, coneRoof, cornice, drum, gableRoof, joists, mittel, OAK, OAK_DARK, OAK_LIGHT, onFace, pyramidRoof, QUOIN, quoins, SHINGLE, timberGable, timberWall, wall, type Box } from './mittelalter';
import { frame, pick, pol, range, shade, soft, TAU, v3, WHITE, type V } from './teile';
import { dressYard } from './urzeit';
import { pasture, worn } from './weide';

const { lerp } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 9.9;
const BARN: Box = { x0: 3.4, x1: 7.9, z0: -5.3, z1: 0.5 }, STONE = 1.0, EAVE = 3.3, RISE = 3.2, DOOR = 4.9;
const LANE = { x0: 4.05, x1: 5.75, z1: 8.05 };
const TORCHES = [v3(LANE.x0 - 0.35, 0, 2.7), v3(LANE.x1 + 0.35, 0, 2.7)];
const DOVE = v3(7.35, 0, 4.3), DOVE_R = 0.95, DOVE_H = 3.5;
const RICK = v3(-5.5, 0, 6.0), RICK_H = 1.25;
const PIVOT = v3(1.0, 2.72, 5.35), ARM = 2.55, ROD = 2.0, WELL = v3(PIVOT.x - 2.5, 0, PIVOT.z), WELL_R = 0.78, TURN = -0.78;
const TROUGH = v3(PIVOT.x - 2.42 * Math.cos(TURN) - 0.15, 0, PIVOT.z + 2.42 * Math.sin(TURN));
const FLUME: V[] = [v3(TROUGH.x - 0.62, 0.42, TROUGH.z), v3(TROUGH.x - 1.5, 0.2, TROUGH.z - 0.03), v3(-4.6, 0.15, 3.42), v3(-7.0, 0.11, 3.2), v3(-7.75, 0.07, 2.7)];
const CUT = -0.3;

/** Rand des Schlags: links und hinten bis an den Platzrand, vorn die Rinne, rechts die Scheune. */
const plot = (x: number, z: number) => Math.min(R - 0.6 - Math.hypot(x, z), 2.9 - x, 2.75 - z) - soft(x * 0.7 + 50, z * 0.7 + 50, 61) * 0.45;
const ripe = (x: number, z: number) => Math.min(plot(x, z), CUT - x + 0.5 * Math.sin(z * 0.5));
const stub = (x: number, z: number) => Math.min(plot(x, z), x - CUT - 0.15 - 0.5 * Math.sin(z * 0.5));

// ── Ablauf des Schwingbrunnens ──────────────────────
const T = 19;
/** Neigung des Baums, Schwenk, Kippwinkel des Eimers. */
const swing = (t: number) => { const c = cycle(t, T); return { lift: track(c, [[0, 0.35], [2.6, -0.17], [4.2, -0.17], [7.2, 0.35]]), yaw: track(c, [[7.2, 0], [9.2, TURN], [12.6, TURN], [14.8, 0]]), tip: track(c, [[9.4, 0], [10.4, 1.95], [11.6, 1.95], [12.4, 0]]), full: c > 3 && c < 9.9 }; };
const tipOf = (t: number) => { const { lift, yaw } = swing(t), r = ARM * Math.cos(lift); return v3(PIVOT.x - r * Math.cos(yaw), PIVOT.y + ARM * Math.sin(lift), PIVOT.z + r * Math.sin(yaw)); };
const TIP0 = tipOf(0), BUCKET = 0.62; // Größe des Eimers gegenüber `bucket` (0,3 m) = 1 / BUCKET
const BAIL = 0.46 / BUCKET, EARS = 0.29 / BUCKET; // Höhe des Henkels und seiner Ösen über dem Boden des Eimers

// ── Teile ───────────────────────────────────────────
function buildField(h: Hof) {
  const { t } = h, box: [number, number, number, number] = [-9.4, -9.4, 0.6, 3.0];
  furrows(t, [-9.4, -9.2, 3.0, 2.9], plot, 0.5, 0.05, 71, 0xb48c5a);
  crop(t, box, ripe, { h: 1.0, density: 42, stem: OAT, ear: OAT_EAR, seed: 72000, row: 0.25 });
  for (let i = 0; i < (t.hi ? 1500 : 80); i++) { const s = 73000 + i * 4, x = lerp(CUT - 0.5, 3, hash01(s)), z = lerp(-9.2, 2.8, hash01(s + 1)), a = hash01(s + 2) * TAU; if (stub(x, z) > 0.1) t.blade(t.m.straw, v3(x, 0.05, z), v3(Math.sin(a) * 0.2, 1, Math.cos(a) * 0.2).normalize(), 0.13 + hash01(s + 3) * 0.09, t.hi ? 0.02 : 0.2, v3(Math.cos(a), 0.2, -Math.sin(a)), shade(OAT[i % 4], s, 0.12), 0.7, 1.1); }
  for (const [i, [x, z]] of ([[1.5, -2.6], [0.8, -4.3], [2.2, -5.9], [1.0, -7.3], [2.3, -4.2]] as const).entries()) stook(t, v3(x, 0.05, z), i, 5, 74 + i * 31);
}
function buildBarn(h: Hof) {
  const { M, t } = h, { b, m } = M, cx = (BARN.x0 + BARN.x1) / 2, cz = (BARN.z0 + BARN.z1) / 2, D = (BARN.x1 - BARN.x0) / 2, L = (BARN.z1 - BARN.z0) / 2, dx = DOOR - cx, dw = 2.3, dh = 2.75;
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, BARN, f, 0, (w) => {
    const parts = f === 'front' ? [[-w / 2, dx - dw / 2], [dx + dw / 2, w / 2]] : [[-w / 2, w / 2]];
    for (const [i, [x0, x1]] of parts.entries()) b.within(frame(v3((x0 + x1) / 2, 0, 0)), () => { wall(M, x1 - x0, STONE, [], 80 + i + w); cornice(M, x1 - x0, STONE - 0.02, 82 + i, false, 0.07); b.within(frame(v3(0, STONE + 0.14, 0.02)), () => timberWall(M, x1 - x0, EAVE - STONE - 0.14, f === 'left' ? [-1.7, 1.7].map((q) => ({ x: q, y: 0.9, w: 0.55, h: 0.6 })) : [], 84 + i * 3 + w, { mid: 1.05 })); });
    if (f !== 'front') return;
    b.within(frame(v3(dx, 0, 0)), () => {
      for (const s of [-1, 1]) b.block(m.wood, s * (dw / 2 + 0.02), dh / 2, 0.03, 0.22, dh, 0.26, shade(BEAM, 90 + s), 'y', 0.08);
      b.block(m.wood, 0, dh + 0.08, 0.03, dw + 0.3, 0.26, 0.28, shade(BEAM, 92), 'x', 0.08);
      b.within(frame(v3(0, dh + 0.2, 0.02)), () => timberWall(M, dw + 0.1, EAVE - dh - 0.2, [], 93, { mid: 0.12 }));
      // Tenne: Bohlen, hinten der Garbenstapel, vorn Dreschflegel
      const back = -2.6, W = dw / 2 + 0.6;
      b.quad(m.wood, v3(-W, 0, back), v3(W, 0, back), v3(W, dh + 0.3, back), v3(-W, dh + 0.3, back), shade(OAK_DARK, 94), 0.9, [0, 0], [0.6, 0.4]);
      for (const s of [-1, 1]) { const q = [v3(s * W, 0, back), v3(s * W, 0, -0.1), v3(s * W, dh + 0.3, -0.1), v3(s * W, dh + 0.3, back)]; b.quad(m.wood, ...(s < 0 ? [q[1], q[0], q[3], q[2]] : q) as [V, V, V, V], shade(OAK_DARK, 95 + s), 0.9, [0, 0], [0.6, 0.4]); }
      b.quad(m.wood, v3(-W, 0.09, 0.1), v3(W, 0.09, 0.1), v3(W, 0.09, back), v3(-W, 0.09, back), shade(OAK_LIGHT, 97), 0.9);
      if (!b.far) {
        for (let i = 0; i < 15; i++) { const row = Math.floor(i / 5), z = back + 0.65; b.within(frame(v3(-1.3 + (i % 5) * 0.62 + (row % 2) * 0.2, 0.28 + row * 0.33, z), 0, Math.PI / 2), () => sheaf(t, 1.15, 0.19, 600 + i * 11, { gold: true, plume: true, blades: 14, ties: [0.45] })); }
        for (const s of [-1, 1]) { const p = v3(s * 0.95, 0.1, -0.35), q = v3(s * 1.12, 1.75, -0.6); b.beam(m.wood, p, q, 0.04, 0.04, shade(OAK_LIGHT, 98 + s), { bevel: 0.25 }); b.beam(m.wood, q, q.clone().add(v3(-s * 0.12, -0.75, 0.12)), 0.06, 0.06, shade(OAK, 99 + s), { bevel: 0.25 }); }
        for (let i = 0; i < 90; i++) { const s = 620 + i * 3, x = (hash01(s) - 0.5) * 1.9, z = -0.2 - hash01(s + 1) * 1.6, a = hash01(s + 2) * TAU; t.blade(t.m.straw, v3(x, 0.11, z), v3(Math.sin(a), 0.12, Math.cos(a)).normalize(), 0.28, 0.02, v3(0, 1, 0), shade(OAT[i % 4], s, 0.12), 0.85, 1.1); }
      }
      b.within(frame(v3(-dw / 2 + 0.06, 0.08, 0.14), -2.45), () => plankDoor(h, 0, dw / 2 - 0.08, dh - 0.12, 0x9c3b2a, 100)); b.within(frame(v3(dw / 2 - 0.06, 0.08, 0.14), 2.3), () => plankDoor(h, -dw / 2 + 0.08, 0, dh - 0.12, 0x9c3b2a, 105));
      b.slab(m.stone, -dw / 2 - 0.1, dw / 2 + 0.1, -0.05, 0.1, -0.1, 0.3, pick(QUOIN, 107), { bev: 0.03 });
    });
  });
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) quoins(M, sx < 0 ? BARN.x0 : BARN.x1, sz < 0 ? BARN.z0 : BARN.z1, sx, sz, 0, STONE, 110 + sx + sz * 3);
  for (const s of [-1, 1]) b.within(frame(v3(cx, EAVE, s > 0 ? BARN.z1 + 0.14 : BARN.z0 - 0.02), s > 0 ? 0 : Math.PI), () => {
    timberGable(M, D, RISE, 120 + s, false);
    if (s < 0) return;
    joists(M, D * 2, 0, 0.02, 122);
    // Eulenloch und Luke
    b.within(frame(v3(0, 0.62, 0.09)), () => { b.quad(m.wood, v3(-0.42, 0, 0), v3(0.42, 0, 0), v3(0.42, 0.95, 0), v3(-0.42, 0.95, 0), new THREE.Color(0x3a2a1c), 0.9); for (const q of [-1, 1]) b.block(m.wood, q * 0.47, 0.48, 0.02, 0.11, 1.12, 0.1, shade(BEAM, 124 + q), 'y', 0.05); for (const y of [-0.03, 0.99]) b.block(m.wood, 0, y, 0.02, 1.05, 0.11, 0.12, shade(BEAM, 126 + y), 'x', 0.05); b.within(frame(v3(0.52, 0.02, 0.05), 0.45), () => plankDoor(h, 0, 0.42, 0.92, 0x9c3b2a, 127)); });
  });
  b.within(frame(v3(cx, 0, cz + 0.05), Math.PI / 2), () => gableRoof(M, { L: L + 0.42, d: D + 0.05, y: EAVE + 0.02, rise: RISE, over: 0.42, seed: 130, boards: [-1, 1], tones: SHINGLE, mat: m.wood, w: 0.21, e: 0.3 }));
  b.within(frame(v3(BARN.x1 + 0.05, 0, -2.4), Math.PI / 2), () => climber(h, 1.9, 3.1, 900, 135));
}
/** Taubenturm: runder Schaft aus Bruchstein, Kegeldach, zwei Reihen Fluglöcher mit Sitzstangen. */
function buildDovecote({ M }: Hof) {
  const { b, m } = M, r = (y: number) => DOVE_R * (1 - 0.03 * y);
  b.within(frame(DOVE), () => {
    drum(M, r, 0, DOVE_H, [], 140);
    b.lathe(m.stone, [[r(DOVE_H) - 0.05, DOVE_H - 0.12], [r(DOVE_H) + 0.14, DOVE_H - 0.04], [r(DOVE_H) + 0.14, DOVE_H + 0.06], [r(DOVE_H) - 0.05, DOVE_H + 0.06]], 24, () => pick(QUOIN, 141));
    b.within(frame(v3(0, DOVE_H + 0.05, 0)), () => coneRoof(M, DOVE_R + 0.24, 1.75, 142));
    b.blob(m.gold, v3(0, DOVE_H + 1.9, 0), 0.09, 0.12, 0.09, new THREE.Color(0xe8b545), 1, 1, 0, 9, 6);
    b.within(frame(pol(-0.55, r(0.9) * 0.985, 0), -0.55), () => { b.block(m.stone, 0, 0.72, 0.0, 0.82, 1.5, 0.12, pick(QUOIN, 143), 'y', 0.06); b.within(frame(v3(0, 0.02, 0.1)), () => plankDoor({ M } as Hof, -0.29, 0.29, 1.3, 0x9c3b2a, 144)); });
    for (const [j, y] of [2.35, 2.92].entries()) for (let i = 0; i < 9; i++) b.within(frame(pol((i + j * 0.5) * (TAU / 9), r(y) * 0.99, y), (i + j * 0.5) * (TAU / 9)), () => { b.quad(m.wood, v3(-0.08, 0, 0.02), v3(0.08, 0, 0.02), v3(0.08, 0.2, 0.02), v3(-0.08, 0.2, 0.02), new THREE.Color(0x2c2018)); if (!b.far) { b.block(m.stone, 0, -0.04, 0.05, 0.3, 0.06, 0.18, pick(QUOIN, 145 + i), 'x', 0.1); b.block(m.stone, 0, 0.24, 0.03, 0.26, 0.07, 0.08, pick(QUOIN, 150 + i), 'x', 0.1); } });
    // ein paar Tauben sitzen auf den Simsen
    if (!b.far) for (const [i, k] of [0.35, 1.7, 5.4].entries()) b.within(frame(pol(k, r(3.5) + 0.05, DOVE_H + 0.06), k + 0.6), () => { const c = new THREE.Color(i % 2 ? 0xc8ccd4 : 0xfaf6ee); b.blob(m.stone, v3(0, 0.08, 0), 0.055, 0.06, 0.1, c, i, 1, 0, 9, 6); b.blob(m.stone, v3(0, 0.16, 0.07), 0.035, 0.038, 0.038, c, i, 1, 0, 8, 5); b.beam(m.stone, v3(0, 0.07, -0.07), v3(0, 0.05, -0.18), 0.05, 0.015, c, { bevel: 0 }); });
  });
}
/** Rutenberg: vier Pfosten mit Löchern, das Schindeldach sitzt auf Stiften und wandert mit dem Stapel; darunter Garben. */
function buildRick({ M, t }: Hof) {
  const { b, m } = M, H = 3.0, r = 1.02;
  b.within(frame(RICK, 0.35), () => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) { b.block(m.wood, x * RICK_H, 2.15, z * RICK_H, 0.15, 4.4, 0.15, shade(OAK, 160 + x + z * 3), 'y', 0.14); if (!b.far) for (let i = 0; i < 9; i++) b.block(m.wood, x * RICK_H, 1.4 + i * 0.33, z * (RICK_H + 0.076), 0.05, 0.05, 0.012, new THREE.Color(0x3a2a1c), 'y', 0); }
    for (let i = 0; i < (b.far ? 1 : 6); i++) { const n = b.far ? 1 : 6; b.slab(m.wood, lerp(-1.2, 1.2, i / n) + 0.01, lerp(-1.2, 1.2, (i + 1) / n) - 0.01, 0.22, 0.29, -1.2, 1.2, shade(OAK_LIGHT, 165 + i), { bev: 0, under: true }); }
    for (const z of [-0.9, 0.9]) b.block(m.wood, 0, 0.13, z, 2.5, 0.2, 0.2, shade(OAK_DARK, 171 + z), 'x', 0.1);
    // Garben Lage für Lage, die Halmenden nach außen: jede Lage wölbt sich ein wenig vor
    const layers = b.far ? [[r - 0.05, 0.29], [r + 0.03, 1.0], [r * 0.98, 1.95], [r * 0.7, 2.5], [0.05, 2.9]] : [...range(0, 1, 7).slice(0, 7).flatMap((k) => { const y = 0.29 + k * 1.75; return [[r - 0.07, y], [r + 0.03, y + 0.07], [r + 0.03, y + 0.18], [r - 0.07, y + 0.25]]; }), [r * 0.72, 2.45], [r * 0.4, 2.75], [0.02, 2.95]];
    b.lathe(t.m.straw, layers as [number, number][], b.far ? 9 : 34, (q, k) => shade([0xeccb72, 0xdfb95e, 0xf4d98a][(Math.floor(q * 2.7) + k) % 3], Math.floor(q * 5.4) + k * 7, 0.08));
    if (!b.far) for (let i = 0; i < 3400; i++) { const s = 180 + i * 5, q = hash01(s) * TAU, y = 0.33 + hash01(s + 1) * 2.5, n = pol(q, 1, 0), at = y < 2.05 ? r - 0.02 : y < 2.45 ? lerp(r, r * 0.72, (y - 2.05) / 0.4) : lerp(r * 0.72, r * 0.35, (y - 2.45) / 0.38); t.blade(t.m.straw, pol(q, at, y), n.add(v3((hash01(s + 2) - 0.5) * 0.8, (hash01(s + 3) - 0.62) * 0.9, (hash01(s + 4) - 0.5) * 0.8)).normalize(), 0.13 + hash01(s) * 0.1, 0.02, v3(0, 1, 0), shade(OAT_EAR[i % 4], s, 0.12), 0.8, 1.15); }
    b.within(frame(v3(0, H, 0)), () => { for (const s of [-1, 1]) { b.block(m.wood, 0, 0, s * RICK_H, RICK_H * 2 + 0.5, 0.14, 0.14, shade(OAK, 175 + s), 'x', 0.1); b.block(m.wood, s * RICK_H, 0.02, 0, 0.14, 0.14, RICK_H * 2 + 0.5, shade(OAK, 177 + s), 'z', 0.1); } b.within(frame(v3(0, 0.05, 0)), () => pyramidRoof(M, RICK_H + 0.3, 1.15, 178, { tones: SHINGLE, mat: m.wood, w: 0.2, e: 0.28 })); });
  });
}
/** Brunnenring, Pfosten des Schwingbaums, Trog auf Böcken und die Holzrinne am Feld entlang. */
function buildWell(h: Hof) {
  const { M, t } = h, { b, m } = M;
  b.within(frame(WELL), () => {
    const n = b.far ? 9 : 14;
    for (let j = 0; j < (b.far ? 1 : 2); j++) for (let i = 0; i < n; i++) { const a = ((i + j * 0.5) / n) * TAU, w = (Math.PI * (WELL_R + 0.2)) / n; b.within(frame(pol(a, WELL_R + 0.1, 0), a), () => b.slab(m.stone, -w + 0.006, w - 0.006, b.far ? 0 : j * 0.34, b.far ? 0.68 : (j + 1) * 0.34 - 0.006, -0.13, 0.13, pick(QUOIN, 190 + i + j * 20), { bev: 0.025 })); }
    b.lathe(m.stone, [[WELL_R + 0.02, 0.66], [WELL_R, 0.05]], 20, () => shade(0x9c927c, 1));
    b.lathe(still(t), [[WELL_R + 0.01, 0.26], [0.001, 0.26]], 20, () => new THREE.Color(0x3f6266));
    b.lathe(m.stone, [[WELL_R + 0.75, 0.0], [WELL_R + 0.72, 0.07], [WELL_R + 0.15, 0.08]], b.far ? 12 : 26, (a) => pick(QUOIN, 215 + Math.floor(a * 2.4)));
  });
  // Gabelpfosten
  b.within(frame(PIVOT.clone().setY(0)), () => {
    for (const s of [-1, 1]) { b.beam(m.wood, v3(0, 0, s * 0.34), v3(0, PIVOT.y + 0.22, s * 0.15), 0.17, 0.17, shade(OAK, 220 + s), { up: v3(1, 0, 0), bevel: 0.14, w1: 0.13, h1: 0.13 }); b.beam(m.wood, v3(0.9, 0, s * 0.3), v3(0.05, 1.7, s * 0.22), 0.1, 0.1, shade(OAK_DARK, 222 + s), { bevel: 0.14 }); }
    b.beam(m.wood, v3(0, PIVOT.y, -0.27), v3(0, PIVOT.y, 0.27), 0.09, 0.09, shade(OAK_DARK, 224), { bevel: 0.25 });
    for (const [i, a] of range(0, 5, 5).entries()) if (i < 5) b.blob(m.stone, pol(a * 1.25, 0.5, 0.08), 0.2, 0.15, 0.17, pick(QUOIN, 225 + i), i, 0.8, 0.06, b.far ? 6 : 10, b.far ? 3 : 6);
  });
  // Trog
  b.within(frame(TROUGH), () => {
    const L = 0.62, w = 0.36, y = 0.42, c = (i: number) => shade(OAK_LIGHT, 230 + i, 0.12);
    b.slab(m.wood, -L, L, y, y + 0.06, -w, w, c(0), { bev: 0, under: true });
    for (const s of [-1, 1]) b.slab(m.wood, -L, L, y + 0.05, y + 0.36, s > 0 ? w - 0.05 : -w, s > 0 ? w : -w + 0.05, c(1 + s), { bev: 0.01 });
    b.slab(m.wood, L - 0.05, L, y + 0.05, y + 0.36, -w, w, c(4), { bev: 0.01 });
    for (const s of [-1, 1]) for (const f of [-1, 1]) b.beam(m.wood, v3(s * 0.45, 0, f * 0.36), v3(s * 0.42, y, f * 0.26), 0.08, 0.08, shade(OAK, 236 + s + f), { bevel: 0.1 });
    for (const s of [-1, 1]) b.slab(m.wood, -L, -L + 0.05, y + 0.05, y + 0.36, s > 0 ? 0.14 : -w, s > 0 ? w : -0.14, c(6 + s), { bev: 0.01 });
  });
  // Rinne aus Bohlen auf Steinen
  for (let i = 0; i + 1 < FLUME.length; i++) {
    const p = FLUME[i], q = FLUME[i + 1], d = q.clone().sub(p), L = d.length(), e = d.clone().setY(0).normalize(), s = v3(e.z, 0, -e.x), n = b.far ? 1 : Math.max(1, Math.round(L / 1.3));
    for (let k = 0; k < n; k++) { const A = p.clone().lerp(q, k / n), B = p.clone().lerp(q, (k + 1) / n), c = shade(OAK_LIGHT, 250 + i * 7 + k, 0.12); b.quad(m.wood, A.clone().addScaledVector(s, 0.17), B.clone().addScaledVector(s, 0.17), B.clone().addScaledVector(s, -0.17), A.clone().addScaledVector(s, -0.17), c, 0.9, [0, 0], [0.75, 0.75]); for (const f of [-1, 1]) b.beam(m.wood, A.clone().addScaledVector(s, f * 0.18), B.clone().addScaledVector(s, f * 0.18), 0.045, 0.2, shade(OAK, 260 + i * 7 + k + f, 0.1), { bevel: 0.1 }); if (!b.far && i) b.blob(m.stone, A.clone().setY(0.0), 0.17, 0.12, 0.3, pick(QUOIN, 270 + i + k), k, 0.8, 0.05, 8, 5); }
  }
}

const EIMER = TIP0.clone().add(v3(0, EARS - BAIL - ROD, 0)); // kippt um die Ösen, der Henkel bleibt an der Stange
const spec = (kit: BauKit): AntikYard => ({
  key: 'haferfeld', distance: 78,
  fires: TORCHES.map(torchFlame),
  moving: [
    { name: 'baum', at: PIVOT, build: (_t, a) => { const { b, m } = mittel(kit, a); b.beam(m.wood, v3(1.75, -0.02, 0), v3(-ARM - 0.12, 0.02, 0), 0.17, 0.17, shade(OAK_LIGHT, 300), { bevel: 0.22, w1: 0.09, h1: 0.09 }); b.blob(m.stone, v3(1.62, -0.24, 0), 0.32, 0.27, 0.29, pick(QUOIN, 301), 3, 0.8, 0.07, b.far ? 7 : 14, b.far ? 4 : 9); }, move: (o, t) => { const s = swing(t); o.rotation.set(0, s.yaw, -s.lift); } },
    { name: 'stange', at: TIP0.clone(), build: (_t, a) => { const { b, m } = mittel(kit, a); b.beam(m.wood, v3(0, 0.03, 0), v3(0, -ROD + 0.02, 0), 0.05, 0.05, shade(OAK, 303), { bevel: 0.25 }); b.tube(m.iron, range(-1.57, 1.57, b.far ? 4 : 12).map((q) => v3(0, EARS - BAIL - ROD + (Math.cos(q) * 0.17) / BUCKET, (Math.sin(q) * 0.168) / BUCKET)), [0.016], new THREE.Color(0x4a4a50), 6); }, move: (o, t) => { o.position.copy(tipOf(t)).sub(TIP0); } },
    { name: 'eimer', at: EIMER, build: (t, a) => { const k = 1 / BUCKET; a.b.within(new THREE.Matrix4().makeScale(k, k, k).setPosition(0, -EARS, 0), () => bucket({ t, a, M: mittel(kit, a), x: a.x }, v3(0, 0, 0), 305, undefined, false)); }, move: (o, t) => { o.position.copy(tipOf(t)).sub(TIP0); o.rotation.z = swing(t).tip; } },
    { name: 'eimerwasser', at: EIMER, build: (t, a) => { a.b.lathe(still(t), [[0.225, -EARS + 0.4], [0.001, -EARS + 0.405]], 14, () => new THREE.Color(WATER)); }, move: (o, t) => { const s = swing(t); o.visible = s.full; o.position.copy(tipOf(t)).sub(TIP0); o.rotation.z = s.tip; } },
    { name: 'klapper', at: v3(-4.6, 2.75, -2.9), ry: 0.5, build: (_t, a) => { const { b, m } = mittel(kit, a); for (let i = 0; i < 4; i++) b.within(frame(v3(0, 0, 0), 0, 0, (i * Math.PI) / 2), () => { b.beam(m.wood, v3(0, 0, 0), v3(0, 0.8, 0), 0.04, 0.03, shade(OAK, 310 + i), { bevel: 0 }); b.within(frame(v3(0, 0.55, 0), 0.45), () => b.slab(m.wood, -0.13, 0.13, -0.25, 0.27, -0.012, 0.012, new THREE.Color(i % 2 ? 0xc8452c : WHITE), { bev: 0, under: true })); }); b.beam(m.wood, v3(0, 0, -0.5), v3(0, 0, 0.08), 0.06, 0.06, shade(OAK_DARK, 315), { bevel: 0.25 }); }, move: (o, t) => { o.rotation.z = -(t * 1.7 + 0.5 * Math.sin(t * 0.7)); } },
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const M = mittel(kit, a), h: Hof = { t, a, M, x: a.x }, { b } = a, { m } = M, rim = () => R - 0.05;
    const bare = (x: number, z: number) => Math.max(x > LANE.x0 && x < LANE.x1 && z > 0 && z < LANE.z1 ? 1 : 0, lane(x, z, [[4.0, 4.7], [2.9, 5.9], [-1.4, 6.9], [-4.0, 6.3]], 0.75), worn(x, z, WELL.x, WELL.z, 1.9, 1.7), worn(x, z, TROUGH.x, TROUGH.z, 1.3, 0.8), worn(x, z, RICK.x, RICK.z, 2.0, 2.0) * 0.8, worn(x, z, 8.2, 1.75, 1.2, 1.0), lane(x, z, [[3.9, 1.6], [2.2, 2.4]], 0.9), plot(x, z) > 0 ? 1 : 0, lane(x, z, FLUME.map((p): [number, number] => [p.x, p.z]), 0.35));
    pasture(t, R, rim, bare, 7000, 1);
    paving(b, a.m, LANE.x0, LANE.x1, BARN.z1 + 0.3, LANE.z1, 0.66, 0.11, 320);
    kerbs(h, LANE.x0 - 0.1, LANE.x1 + 0.1, BARN.z1 + 0.3, LANE.z1 + 0.06, 0.19, 321, 'lrf');
    buildField(h); buildBarn(h); buildDovecote(h); buildRick(h); buildWell(h);
    wheelPlough(h, v3(-1.0, 0.02, 8.1), -Math.PI / 2, 330); harrow(h, frame(v3(1.75, 0.02, 7.6), 0.3), 335);
    TORCHES.forEach((p, i) => torchPost(h, p, 380 + i));
    dungHeap(h, v3(8.25, 0, 1.75), 0.85, 0.75, 340);
    // Leiterwagen mit Hafergarben, bereit für die Scheune
    b.within(frame(v3(2.05, 0, 1.0), 0.25), () => { hayWagon(h, 350, 0.9); WHEELS.forEach((w, i) => b.within(frame(w, 0, i * 0.4), () => wagonWheel(h, 0))); for (let i = 0; i < (t.hi ? 9 : 5); i++) b.within(frame(v3(-0.36 + (i % 3) * 0.36, WAGON.bed + 0.18 + Math.floor(i / 3) * 0.28, -0.75 - (i % 2) * 0.1), 0, Math.PI / 2), () => sheaf(t, 1.6, 0.19, 360 + i * 9, { gold: true, plume: true, blades: 22, ties: [0.4] })); });
    b.beam(m.wood, v3(-4.6, 0, -2.9), v3(-4.6, 2.8, -2.9), 0.09, 0.09, shade(OAK, 370), { bevel: 0.2 });
    dressYard(t, R, rim, 46, 60, (x, z) => Math.hypot(x, z) < R - 0.4 && plot(x, z) < -0.4 && z > 4.2 && !(x > LANE.x0 - 0.3 && x < LANE.x1 + 0.3) && Math.hypot(x - WELL.x, z - WELL.z) > 1.7 && Math.hypot(x - RICK.x, z - RICK.z) > 1.9);
  },
});

export const haferfeldModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const HAFERFELD_WORK: WorkSpot[] = [
  { at: [WELL.x, 6.75], face: Math.PI, job: 'zieht am Schwingbrunnen Wasser fürs Feld', path: [[3.0, 8.4], [2.9, 6.3], [0.2, 6.6], [WELL.x, 6.75]] },
  { at: [DOOR, 1.6], y: 0.11, face: Math.PI, job: 'drischt Hafer auf der Tenne', path: [[4.9, 7.6], [DOOR, 1.6]] },
];

/** Haferfeld fürs Spiel: Wind im Hafer, Wasser aus dem Eimer durch Trog und Rinne, Tauben am Tag. */
export function buildHaferfeld(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  blowWind(anims);
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  const fall = streamMaterial(anims, 0x86aeb4, 2.6, { amount: 0.85 }), run = streamMaterial(anims, 0x7ea6ac, 1.7, { amount: 0.75 });
  // Strahl vom Eimerrand in den Trog, dann Trog und Rinne
  const lip = v3(TROUGH.x + 0.24, 1.08, TROUGH.z), drop = [0, 0.3, 0.6, 0.8, 1].map((k) => v3(lip.x - 0.2 * k, lerp(lip.y, 0.52, k * k), lip.z)), way = [v3(TROUGH.x + 0.5, 0.54, TROUGH.z), v3(TROUGH.x - 0.6, 0.5, TROUGH.z), ...FLUME.map((p) => p.clone().add(v3(0, 0.05, 0)))];
  const a = ribbon(drop, 0.22, fall.mat), c = ribbon(way, (k) => (k < 0.1 ? 0.56 : k < 0.2 ? 0.26 : 0.3), run.mat), L = wayLength(way), D = wayLength(drop);
  g.add(a, c);
  const step = (t: number) => {
    const s = cycle(t, T);
    a.visible = s > 9.7 && s < 11.5; c.visible = s > 9.9;
    fall.set(track(s, [[9.75, 0], [10.05, D + 0.1]]), track(s, [[11.1, -0.2], [11.45, D + 0.2]]));
    run.set(track(s, [[10.0, 0.2], [10.6, 1.0], [15.0, L + 0.2]]), track(s, [[11.6, -0.3], [18.2, L + 0.2]]));
  };
  step(0); anims.push(step);
  addCirclingDoves(g, daylight, anims, { centerX: DOVE.x - 2.5, centerY: 8.2, centerZ: DOVE.z - 2.5, radiusX: 4.6, radiusZ: 4.2, count: 6, seed: 8 });
  return g;
}
