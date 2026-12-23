// Schäferei (Epoche 5, r_sheep): langer Schafstall unter tiefem Reetdach, daneben das Fachwerkhaus des Schäfers. Links der Hürdenpferch mit
// Schäferkarren, vorn rechts die Schafschwemme, in der die Herde vor der Schur gewaschen wird, dahinter wehen Wolltücher an der Leine.
// Ablauf: Frisches Wasser läuft ins Becken, ist es trüb geworden, hebt sich der Schieber, das Wasser schießt durch den Graben in den Gully,
// der Schieber fällt, das Becken läuft wieder voll. Schafe kommen in Phase 6.8. Meter, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, drainChannel, drainWater, paving, spout, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { addSoftSmoke } from './effekte';
import { stack } from './esse';
import { cycle, poolMaterial, ribbon, sheet, streamMaterial, track, waterMaterial, wayLength } from './fliessen';
import { hurdle } from './jungstein';
import { hash01, type BauKit } from './kit';
import { hayRack, WATER } from './landbau';
import { bucket, channelBed, climber, juniper, lane, plankDoor, reedRoof, shepherdCart, stoneTrough, torchFlame, torchPost, type Hof } from './landgut';
import { BEAM, casement, IRONWORK, joists, gableRoof, mittel, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, timberGable, timberWall, wall, type Box } from './mittelalter';
import { woolSack } from './scheune';
import { frame, GREEN, pick, pol, range, shade, TAU, v3 } from './teile';
import { dressYard } from './urzeit';
import { clothLine, woolHeap, type Sheet } from './weben';
import { pasture, worn } from './weide';

const { lerp } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 8.9;
const BARN: Box = { x0: -6.2, x1: 2.6, z0: -6.0, z1: -2.0 }, B_EAVE = 2.55, B_RISE = 3.5, PLINTH = 0.75;
const HOUSE: Box = { x0: 3.5, x1: 7.2, z0: -4.6, z1: -0.9 }, H_STONE = 0.8, H_EAVE = 3.0, H_RISE = 2.7;
const FOLD = v3(-4.9, 0, 3.2), FOLD_R = 2.7, FOLD_GATE = 1.35;
const POOL: Box = { x0: 1.0, x1: 5.9, z0: 2.5, z1: 5.3 }, RIM = 0.62, HIGH = 0.5, LOW = 0.16, WT = 0.26;
const GATE_Z = 3.9, DITCH = [v3(6.15, 0.1, GATE_Z), v3(7.1, 0.08, GATE_Z - 0.1), v3(7.75, 0.06, GATE_Z - 0.5)];
const PILLAR = v3(1.75, 0, 2.02);
const TORCH = v3(0.62, 0, 1.0);
const LINE = { z: 0.75, x0: 2.55, x1: 7.35, y: 2.15 };

// ── Ablauf der Schwemme ─────────────────────────────
const T = 34;
const slider = (t: number) => track(cycle(t, T), [[4, 0], [6, 1], [14.5, 1], [16, 0]]);
const level = (t: number) => { const c = cycle(t, T); return c < 5 ? HIGH : c < 14.5 ? track(c, [[5, HIGH], [14, LOW]]) : lerp(LOW, HIGH, Math.min(1, (c - 15.5) / (T - 16.5)) * (c > 15.5 ? 1 : 0)); };

// ── Teile ───────────────────────────────────────────
function buildBarn(h: Hof) {
  const { M } = h, { b, m } = M, up = B_EAVE - PLINTH;
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, BARN, f, 0, (w) => {
    const door = f === 'front' ? { x: -0.35, w: 2.3 } : null, parts = door ? [[-w / 2, door.x - door.w / 2], [door.x + door.w / 2, w / 2]] : [[-w / 2, w / 2]];
    for (const [i, [x0, x1]] of parts.entries()) b.within(frame(v3((x0 + x1) / 2, 0, 0)), () => {
      const W = x1 - x0, win = f === 'front' ? [{ x: i ? 0.35 : -0.35, y: 0.55, w: 0.8, h: 0.75, shutters: true }] : f === 'back' ? [-2.8, 0, 2.8].map((x) => ({ x, y: 0.65, w: 0.7, h: 0.6 })) : [];
      wall(M, W, PLINTH, [], 11 + i + w);
      b.slab(m.stone, -W / 2 - 0.02, W / 2 + 0.02, PLINTH, PLINTH + 0.1, -0.2, 0.07, pick(QUOIN, 12 + i), { bev: 0.03 });
      b.within(frame(v3(0, PLINTH + 0.1, 0.01)), () => timberWall(M, W, up - 0.1, win, 13 + i * 5 + w, { mid: 0.75 }));
    });
    if (door) b.within(frame(v3(door.x, 0, 0)), () => {
      // Großes Tor, ein Flügel steht offen, dahinter liegt Stroh
      for (const s of [-1, 1]) b.block(m.wood, s * (door.w / 2 - 0.06), 1.2, 0.02, 0.2, 2.4, 0.24, shade(BEAM, 20 + s), 'y', 0.08);
      b.block(m.wood, 0, 2.4, 0.02, door.w + 0.2, 0.24, 0.26, shade(BEAM, 22), 'x', 0.08);
      b.quad(m.wood, v3(-1.1, 0, -0.9), v3(1.1, 0, -0.9), v3(1.1, 2.4, -0.9), v3(-1.1, 2.4, -0.9), new THREE.Color(0x3c2c1e), 0.9, [0, 0], [0.9, 0.5]);
      if (!b.far) b.quad(h.t.m.straw, v3(-1.1, 0.06, 0.1), v3(1.1, 0.06, 0.1), v3(1.1, 0.12, -0.9), v3(-1.1, 0.12, -0.9), shade(0xdcb870, 23), 0.8, [0, 0], [0.9, 0.55]);
      b.within(frame(v3(-1.04, 0.07, 0.05)), () => plankDoor(h, 0, 1.03, 2.2, GREEN, 24)); b.within(frame(v3(1.04, 0.07, 0.1), 2.3), () => plankDoor(h, -1.03, 0, 2.2, GREEN, 30));
      b.slab(m.stone, -1.25, 1.25, -0.05, 0.07, -0.2, 0.45, pick(QUOIN, 26), { bev: 0.03 });
    });
  });
  const cz = (BARN.z0 + BARN.z1) / 2;
  for (const s of [-1, 1]) b.within(frame(v3(s < 0 ? BARN.x0 : BARN.x1, B_EAVE, cz), (s * Math.PI) / 2), () => { timberGable(M, (BARN.z1 - BARN.z0) / 2, B_RISE - 0.1, 30 + s, false); b.within(frame(v3(0, 1.45, 0.06)), () => casement(M, 0.6, 0.7, 32 + s, { shutters: true })); });
  reedRoof(h, BARN, B_EAVE, B_RISE, 40, { density: 0.36 });
}
function buildHouse(h: Hof) {
  const { M, a } = h, { b, m } = M, cx = (HOUSE.x0 + HOUSE.x1) / 2, cz = (HOUSE.z0 + HOUSE.z1) / 2;
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, HOUSE, f, 0, (w) => {
    const door = f === 'front';
    wall(M, w, H_STONE, [], 50 + w + (door ? 1 : 0));
    b.within(frame(v3(0, H_STONE, 0.02)), () => timberWall(M, w, H_EAVE - H_STONE, door ? [{ x: 0.75, y: 0.6, w: 0.95, h: 0.95, shutters: true, flowers: 0xe8b03c }] : [{ x: 0, y: 0.6, w: 0.9, h: 0.9, shutters: f !== 'back' }], 53 + f.length, { mid: 0.85 }));
    if (door) b.within(frame(v3(-0.95, 0.1, 0.09)), () => { b.block(m.wood, 0, 1.02, 0.02, 1.22, 2.16, 0.1, shade(BEAM, 54), 'y', 0.04); b.within(frame(v3(0, 0.02, 0.09)), () => plankDoor(h, -0.48, 0.48, 1.96, 0x9c3b2a, 55)); if (!b.far) b.blob(m.gold, v3(0.34, 1.0, 0.16), 0.045, 0.045, 0.03, new THREE.Color(0xe8b545), 1, 1, 0, 7, 4); b.slab(m.stone, -0.75, 0.75, -0.12, 0.02, 0.02, 0.55, pick(QUOIN, 56), { bev: 0.03 }); });
  });
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) quoins(M, sx < 0 ? HOUSE.x0 : HOUSE.x1, sz < 0 ? HOUSE.z0 : HOUSE.z1, sx, sz, 0, H_STONE, 57 + sx + sz * 3);
  const D = (HOUSE.x1 - HOUSE.x0) / 2, L = (HOUSE.z1 - HOUSE.z0) / 2;
  for (const s of [-1, 1]) b.within(frame(v3(cx, H_EAVE, s > 0 ? HOUSE.z1 + 0.12 : HOUSE.z0 - 0.02), s > 0 ? 0 : Math.PI), () => { timberGable(M, D, H_RISE, 60 + s); if (s > 0) joists(M, D * 2, 0, 0.02, 61); });
  b.within(frame(v3(cx, 0, cz + 0.05), Math.PI / 2), () => gableRoof(M, { L: L + 0.4, d: D + 0.05, y: H_EAVE + 0.02, rise: H_RISE, over: 0.4, seed: 65, boards: [-1, 1] }));
  stack(b, a.m, v3(cx + 0.95, H_EAVE + 0.6, cz - 0.7), 0.34, 0.28, 2.5, 70, { tones: [0xc4704e, 0xb8624a, 0xce8260], soot: 0.35 });
  b.within(frame(v3(HOUSE.x1 + 0.06, 0, cz + 0.9), Math.PI / 2), () => climber(h, 1.5, 3.0, 800, 72, 0xf6e2ea));
}
/** Schafschwemme: gemauertes Becken mit Rampen für die Herde, Zulauf aus der Steinsäule, rechts der Schieber vor dem Graben. */
function buildPool(h: Hof) {
  const { M, a } = h, { b, m } = M;
  paving(b, a.m, POOL.x0 - 0.7, POOL.x1, POOL.z0 - 0.75, POOL.z1 + 0.55, 0.62, 0.1, 80, (x, z) => !(x > POOL.x0 && x < POOL.x1 && z > POOL.z0 && z < POOL.z1));
  b.quad(m.stone, v3(POOL.x0, 0.08, POOL.z1), v3(POOL.x1, 0.08, POOL.z1), v3(POOL.x1, 0.08, POOL.z0), v3(POOL.x0, 0.08, POOL.z0), shade(0x8f9a86, 81), 1.4);
  const run = (x0: number, x1: number, z0: number, z1: number, s: number, along: 'x' | 'z') => { const L = along === 'x' ? x1 - x0 : z1 - z0, n = b.far ? 1 : Math.max(1, Math.round(L / 0.75)); for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, X = along === 'x' ? [lerp(x0, x1, p) + 0.005, lerp(x0, x1, q) - 0.005] : [x0, x1], Z = along === 'z' ? [lerp(z0, z1, p) + 0.005, lerp(z0, z1, q) - 0.005] : [z0, z1]; b.slab(m.stone, X[0], X[1], 0, RIM - 0.02 * hash01(s + i), Z[0], Z[1], pick(QUOIN, s + i * 3), { bev: 0.035 }); } };
  run(POOL.x0, POOL.x1, POOL.z0, POOL.z0 + WT, 100, 'x'); run(POOL.x0, POOL.x1, POOL.z1 - WT, POOL.z1, 130, 'x');
  // links die Rampe: Dort steigt die Herde ein, die Mauer ist offen
  run(POOL.x0, POOL.x0 + WT, POOL.z0 + WT, POOL.z0 + 0.62, 160, 'z'); run(POOL.x0, POOL.x0 + WT, POOL.z1 - 0.62, POOL.z1 - WT, 170, 'z');
  const z0 = POOL.z0 + 0.62, z1 = POOL.z1 - 0.62, ramp = (x0: number, y0: number, x1: number, y1: number, i: number) => { b.quad(m.stone, v3(x0, y0, z1), v3(x1, y1, z1), v3(x1, y1, z0), v3(x0, y0, z0), pick(QUOIN, 180 + i), 1.3); };
  ramp(POOL.x0 - 0.68, 0.1, POOL.x0 + 0.1, RIM - 0.04, 0); ramp(POOL.x0 + 0.1, RIM - 0.04, POOL.x0 + 1.5, 0.09, 1);
  for (const [z, f] of [[z1, 1], [z0, -1]] as const) { const q = [v3(POOL.x0 - 0.68, 0.08, z), v3(POOL.x0 + 0.1, 0.08, z), v3(POOL.x0 + 0.1, RIM - 0.04, z)]; b.tri(m.stone, ...(f > 0 ? q : [q[1], q[0], q[2]]) as [THREE.Vector3, THREE.Vector3, THREE.Vector3], pick(QUOIN, 185), 1.3); }
  if (!b.far) for (let i = 0; i < 6; i++) { const k = (i + 0.5) / 6, x = POOL.x0 - 0.68 + k * 0.78; b.block(m.wood, x, 0.1 + k * (RIM - 0.14) + 0.02, (z0 + z1) / 2, 0.06, 0.05, z1 - z0 - 0.1, shade(OAK, 190 + i), 'z', 0.1); }
  // rechts: Mauer mit Durchlass, Schieber in Eichenführungen
  run(POOL.x1 - WT, POOL.x1, POOL.z0 + WT, GATE_Z - 0.36, 200, 'z'); run(POOL.x1 - WT, POOL.x1, GATE_Z + 0.36, POOL.z1 - WT, 210, 'z');
  b.slab(m.stone, POOL.x1 - WT, POOL.x1 + 0.1, 0, 0.1, GATE_Z - 0.36, GATE_Z + 0.36, pick(QUOIN, 215), { bev: 0 });
  for (const s of [-1, 1]) b.block(m.wood, POOL.x1 - WT / 2, 0.86, GATE_Z + s * 0.4, 0.18, 1.72, 0.14, shade(OAK_DARK, 216 + s), 'y', 0.1);
  b.block(m.wood, POOL.x1 - WT / 2, 1.72, GATE_Z, 0.2, 0.16, 1.2, shade(OAK, 218), 'z', 0.1);
  drainChannel(b, a.m, DITCH, 0.52, 220); channelBed(h, [v3(POOL.x1, 0.095, GATE_Z), ...DITCH.map((p) => p.clone().setY(p.y - 0.01))], 0.52, 221);
  // Zulauf: Säule mit Widderhorn und Rohr
  b.within(frame(PILLAR), () => {
    b.slab(m.stone, -0.32, 0.32, 0, 0.28, -0.3, 0.3, pick(QUOIN, 230), { bev: 0.03 }); b.slab(m.stone, -0.22, 0.22, 0.28, 1.42, -0.2, 0.2, pick(QUOIN, 231), { bev: 0.03 }); b.slab(m.stone, -0.3, 0.3, 1.42, 1.55, -0.28, 0.28, pick(QUOIN, 232), { bev: 0.04, under: true });
    for (const s of [-1, 1]) b.tube(m.stone, range(0, 1, b.far ? 5 : 22).map((k) => { const q = 1.2 - k * 7.2, r = 0.19 * (1 - k * 0.72); return v3(s * (0.17 + Math.cos(q) * r * -1), 1.76 + Math.sin(q) * r, 0.05 + k * 0.07); }), range(0, 1, b.far ? 5 : 22).map((k) => 0.075 * (1 - k * 0.72)), pick(QUOIN, 233), 8);
    b.beam(m.iron, v3(0, 1.08, 0.15), v3(0, 1.05, 0.5), 0.1, 0.1, new THREE.Color(0xc98d4c), { bevel: 0.25 });
  });
}
/** Schurplatz unter der Leine: Tisch mit Wolle und Schere, Korb, gefüllte Wollsäcke am Stalltor. */
function buildShearing(h: Hof) {
  const { M, t } = h, { b, m } = M;
  for (const x of [LINE.x0, LINE.x1]) { b.beam(m.wood, v3(x, 0, LINE.z), v3(x, LINE.y + 0.12, LINE.z), 0.12, 0.12, shade(OAK, 300 + x), { bevel: 0.15 }); b.block(m.wood, x, LINE.y + 0.1, LINE.z, 0.09, 0.09, 0.7, shade(OAK_LIGHT, 301 + x), 'z', 0.15); }
  for (const f of [-1, 1]) t.tube(t.m.rope, range(0, 1, t.hi ? 14 : 4).map((k) => v3(lerp(LINE.x0, LINE.x1, k), LINE.y + 0.14 - 0.12 * Math.sin(k * Math.PI), LINE.z + f * 0.28)), t.hi ? 0.014 : 0.025, v3(0, 0, 1), shade(0xdcc08c, 303), { sides: 4 });
  const X = -0.9, Z = -0.85;
  b.within(frame(v3(X + 2.4, 0, Z)), () => {
    for (const s of [-1, 1]) for (const f of [-1, 1]) b.beam(m.wood, v3(s * 0.62, 0, f * 0.3), v3(s * 0.55, 0.62, f * 0.22), 0.08, 0.08, shade(OAK, 310 + s + f), { bevel: 0.1 });
    for (let i = 0; i < (b.far ? 1 : 3); i++) { const n = b.far ? 1 : 3; b.slab(m.wood, -0.75, 0.75, 0.62, 0.69, lerp(-0.36, 0.36, i / n) + 0.004, lerp(-0.36, 0.36, (i + 1) / n) - 0.004, shade(OAK_LIGHT, 315 + i), { bev: 0.01, under: true }); }
    woolHeap(t, v3(-0.25, 0.68, 0), 0.36, 0.26, 318);
    // Bügelschere
    if (!b.far) { for (const s of [-1, 1]) b.beam(m.iron, v3(0.4, 0.71, s * 0.05), v3(0.68, 0.71, s * 0.012), 0.012, 0.045, new THREE.Color(IRONWORK), { bevel: 0, w1: 0.008, h1: 0.012 }); b.tube(m.iron, range(-1.57, 1.57, 8).map((q) => v3(0.4 - Math.cos(q) * 0.09, 0.71, Math.sin(q) * 0.05)), [0.012], new THREE.Color(IRONWORK), 5); }
  });
  for (const [i, [x, z, hh]] of ([[-4.7, -1.35, 1.15], [-5.5, -1.3, 1.05], [-5.1, -0.75, 0.95], [-3.95, -1.3, 0.85]] as const).entries()) b.within(frame(v3(x, 0, z), i), () => woolSack(t, 0.4, hh, 320 + i * 5));
}

const spec = (kit: BauKit): AntikYard => ({
  key: 'schaeferei', distance: 78,
  fires: [torchFlame(TORCH)],
  moving: [
    { name: 'schieber', at: v3(POOL.x1 - WT / 2, 0.1, GATE_Z), build: (_t, a) => { const { b, m } = mittel(kit, a); b.block(m.wood, 0, 0.29, 0, 0.07, 0.58, 0.68, shade(OAK_LIGHT, 400), 'y', 0.05); b.block(m.wood, 0, 0.95, 0, 0.07, 0.8, 0.12, shade(OAK, 401), 'y', 0.1); b.block(m.wood, 0, 1.3, 0, 0.09, 0.08, 0.4, shade(OAK, 402), 'z', 0.15); }, move: (o, t) => { o.position.y = slider(t) * 0.52; } },
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const M = mittel(kit, a), h: Hof = { t, a, M, x: a.x }, rim = () => R - 0.05, fold = (x: number, z: number) => Math.hypot(x - FOLD.x, z - FOLD.z), g = pol(FOLD_GATE, FOLD_R, 0).add(FOLD);
    const bare = (x: number, z: number) => Math.max(lane(x, z, [[-0.7, 8.8], [-0.7, 3.4], [-1.6, -1.2]], 0.95), lane(x, z, [[-5.6, -1.2], [6.6, -0.25]], 0.75), lane(x, z, [[g.x - 0.4, g.z], [-0.7, 3.7], [0.4, 3.9]], 0.75), fold(x, z) < FOLD_R + 0.2 ? 0.75 : 0, x > POOL.x0 - 0.8 && x < POOL.x1 + 0.4 && z > POOL.z0 - 0.8 && z < POOL.z1 + 0.6 ? 1 : 0, worn(x, z, 1.6, -0.8, 1.6, 0.9), lane(x, z, [[6, GATE_Z], [7.7, GATE_Z - 0.4]], 0.75));
    pasture(t, R, rim, bare, 8600, 1);
    buildBarn(h); buildHouse(h); buildPool(h); buildShearing(h);
    torchPost(h, TORCH, 570);
    // Hürdenpferch mit Raufe und Trog
    const gap = 0.62;
    hurdle(a.x, (k) => pol(FOLD_GATE + gap / 2 + k * (TAU - gap), FOLD_R, 0).add(FOLD), (TAU - gap) * FOLD_R, 1.05, 500);
    const p = pol(FOLD_GATE + gap / 2, FOLD_R, 0).add(FOLD); hurdle(a.x, (k) => p.clone().add(v3(1.3 * k, 0, 0.55 * k)), 1.4, 1.0, 510);
    hayRack(t, a.x, frame(v3(FOLD.x - 0.7, 0, FOLD.z - 0.8), 0.3), 1.9, 520);
    stoneTrough(h, frame(v3(FOLD.x - 0.3, 0.03, FOLD.z + 1.35), 0.15), 1.5, 0.55, 0.4, 530, 0.32);
    shepherdCart(h, frame(v3(-2.75, 0, 7.05), 1.75), 540);
    bucket(h, v3(2.75, 0.03, -1.15), 550, WATER); bucket(h, v3(0.55, 0.1, 2.15), 551);
    juniper(t, v3(-8.05, 0, -0.4), 3.0, 0.55, 560); juniper(t, v3(-7.75, 0, -1.7), 2.2, 0.42, 561); juniper(t, v3(7.9, 0, 0.6), 2.5, 0.48, 562);
    dressYard(t, R, rim, 50, 70, (x, z) => Math.hypot(x, z) < R - 0.4 && z > -1 && fold(x, z) > FOLD_R + 0.3 && !(x > 0 && x < 8 && z > 1.4 && z < 6) && Math.abs(x + 0.7) > 1 && !(x < -1 && z > 6));
  },
});

export const schaefereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const SCHAEFEREI_WORK: WorkSpot[] = [
  { at: [1.5, -0.1], face: Math.PI, job: 'schert ein Schaf am Schurtisch', path: [[0.05, 8.15], [0.1, 5.8], [-0.4, 3.5], [-0.4, 0.4], [1.5, -0.1]] },
  { at: [3.4, 6.35], face: Math.PI, job: 'wäscht die Schafe in der Schwemme', path: [[0.05, 8.15], [0.4, 6.7], [3.4, 6.35]] },
  { at: [-1.4, 2.4], face: -1.2, job: 'lässt die Herde aus dem Pferch', path: [[0.05, 8.15], [0.1, 5.8], [-0.4, 3.5], [-0.7, 2.7], [-1.4, 2.4]] },
];

/** Schäferei fürs Spiel: Wasser der Schwemme, wehende Wolltücher und Rauch kommen als Effekte dazu. */
export function buildSchaeferei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit)), flow = waterMaterial(anims, 1.2);
  // Zulauf fällt je nach Wasserstand verschieden tief: Der Strahl endet unter dem Spiegel
  g.add(ribbon(spout(PILLAR.clone().add(v3(0, 1.05, 0.5)), v3(0, 0, 1), 0.5, 1.05 - LOW), 0.1, flow));
  const x0 = POOL.x0 + WT, x1 = POOL.x1 - WT, z0 = POOL.z0 + WT, z1 = POOL.z1 - WT, S = v3(PILLAR.x, 0, PILLAR.z + 1.0), top = sheet([[x0 - S.x, z0 - S.z], [x1 - S.x, z0 - S.z], [x1 - S.x, z1 - S.z], [x0 - S.x, z1 - S.z]], poolMaterial(anims, 0x7fa39c, 0.3));
  g.add(top);
  // Schwall durch den Schieber in den Graben
  const gush = streamMaterial(anims, 0x86a8a4, 2.4, { amount: 0.85 }), path = [v3(POOL.x1 - WT, 0.2, GATE_Z), v3(POOL.x1 + 0.1, 0.17, GATE_Z), ...DITCH.map((p) => p.clone().setY(p.y + 0.02))], L = wayLength(path);
  const wave = drainWater(path, 0.5, gush.mat);
  g.add(wave);
  const step = (t: number) => {
    const c = cycle(t, T);
    top.position.set(S.x, level(t), S.z);
    wave.visible = c > 4.4 && c < 17.5;
    gush.set(track(c, [[4.4, 0], [5.4, L + 0.4]]), track(c, [[14.3, -0.5], [17.2, L + 0.5]]));
  };
  step(0); anims.push(step);
  const sheets: Sheet[] = range(0, 1, 4).flatMap((k, i) => [{ at: v3(lerp(LINE.x0 + 0.6, LINE.x1 - 0.6, k), LINE.y + 0.13 - 0.12 * Math.sin(k * Math.PI), LINE.z + (i % 2 ? 0.28 : -0.28)), ry: 0, w: 0.86, h: 1.15 + (i % 2) * 0.15, color: [0xfbf3df, 0xefdfbe, 0xfffaf0, 0xd8b98c, 0xf6ead0][i], seed: 7 + i, wind: 0.55 }]);
  clothLine(g, kit, anims, sheets);
  addSoftSmoke(g, daylight, anims, v3((HOUSE.x0 + HOUSE.x1) / 2 + 0.95, H_EAVE + 3.5, (HOUSE.z0 + HOUSE.z1) / 2 - 0.7), { opacity: 0.4, size: 0.7, height: 3, tone: 0.82 });
  return g;
}
