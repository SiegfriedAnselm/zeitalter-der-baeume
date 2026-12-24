// Waffenkammer, Ausbaustufen 2–6 (s_armorystore). Immer dasselbe Bild: ein festes Haus mit starkem Tor in der Mitte, Schilde links und rechts davon,
// darüber der Rüstboden mit Reihen von Speeren, vorn rechts das Waffengestell. Zeichen: gekreuzte Waffen hinter einem Schild.
// Ein Bündel Speere (Stufe 6: ein Kanonenrohr) wird vom Wagen auf den Rüstboden gezogen und wieder herabgelassen; ab Stufe 3 geht dabei das Tor auf und zu.
// Mit jeder Stufe mehr und bessere Waffen: 2 Feuerstein, 3 Bronze und Achterschilde, 4 Rundschilde und korinthische Helme, 5 Hellebarden und Harnische, 6 Musketen und Kanonen.
// 2 Langhaus unter Stroh, 3 Bau aus riesigen Blöcken (Löwentor von Mykene), 4 Arsenal zwischen Marmortürmen, 5 Burg, 6 Zeughaus (Danzig, Augsburg). Meter (Platz 5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import type { WorkSpot } from './arbeit';
import { axes, crown, doorLeaf, stoneWall } from './antikhof';
import * as B from './bronze';
import { halberd } from './buechsenmacherei';
import { sword } from './esse';
import { cycle, track } from './fliessen';
import { finial } from './gotik';
import { daubStripe, daubWall, flatWall, log, OCHRE as EARTH_RED, POLE, ridgeRoll, thatch } from './jungstein';
import { ballStack, gunBarrel, gunCarriage, musket } from './kanone';
import { hash01 } from './kit';
import { bow, quiver, rackArms, shield, stakes, torch, TORCH_H, weaponRack } from './krieger';
import { crossed, epochShield, pike } from './krieger-stufen';
import { corinthian } from './kriegsschmiede';
import { stocked } from './lager';
import { BEAM, bedOf, court, craneBeam, dray, ground, hoistParts, hollow, trestle, type Hoist } from './lager-stufen';
import { battlement, coneRoof, corbelRing, cornice, cresset, drum, gableRoof, onFace, pyramidRoof, QUOIN, quoins, wall, type Box, type Gap } from './mittelalter';
import { fineArrow } from './pfeilbogen';
import { armour } from './plattnerei';
import { ASHLAR_TONES, BLUE as REN_BLUE, CORNICE_H, dome, domeLantern, facade, GOLD as REN_GOLD, pilaster, rustica, starCornice, stringCourse, tone, type Bay } from './renaissance';
import { SLATE } from './stahl';
import { eachSide, polySlab, type Kits, type StageSpec, type Stages } from './stufen';
import { barrel, frame, pick, pol, range, shade, TAU, v3 } from './teile';
import { peeled, skull, spear } from './urzeit';

const { lerp } = THREE.MathUtils;

const R = 4.55, ZF = 0.1, G = 0.76;
/** Je Stufe: halbe Breite, Sockel, Rückwand, Torhöhe, Decke des Erdgeschosses, Rüstböden [Boden, Decke], Aufzug (x, Rolle), Reihen Schilde. */
const D: Record<number, { X: number; P: number; ZB: number; gate: number; top: number; F: Array<[number, number]>; hx: number; r: number; rows: number[] }> = {
  2: { X: 2.4, P: 0.32, ZB: -3.3, gate: 2.0, top: 2.75, F: [[3.0, 4.52]], hx: 0, r: 0.16, rows: [1.15, 2.02] },
  3: { X: 2.5, P: 0.3, ZB: -3.4, gate: 2.2, top: 3.05, F: [[3.35, 5.25]], hx: -1.5, r: 0.17, rows: [1.2, 2.25] },
  4: { X: 2.55, P: 0.45, ZB: -3.45, gate: 2.4, top: 3.55, F: [[3.85, 6.0]], hx: -1.55, r: 0.18, rows: [1.35, 2.15, 2.95] },
  5: { X: 2.6, P: 0.3, ZB: -3.5, gate: 2.4, top: 3.6, F: [[3.85, 5.9], [6.15, 7.95]], hx: -1.6, r: 0.19, rows: [1.15, 2.05, 2.95] },
  6: { X: 2.65, P: 0.4, ZB: -3.5, gate: 2.85, top: 3.85, F: [[4.15, 6.3], [6.6, 8.5]], hx: -1.62, r: 0.2, rows: [1.35, 2.25, 3.15] },
};
const OUT = 1.95, axle = (n: number) => D[n].F[0][1] - 0.07 - BEAM.h - 0.07 - D[n].r, ZT = -1.75;
const RACK = frame(v3(2.6, 0, 1.95), -0.25), RACK_W = 0.85, ARROWS = v3(-3.05, 0, 1.55), GUN_AT = v3(1.38, 0, 2.6);
const outside = (x: number, z: number) => Math.hypot(x, z) > 3.7 && (z < -3.6 || Math.abs(x) > 3.95 || (z > 3.1 && Math.abs(x) > 0.7 && Math.abs(x + 1.6) > 1));

// ── Waffen ──────────────────────────────────────────

/** Eine Stangenwaffe der Stufe, steht auf dem Ursprung, etwa `H` hoch. */
function staff(k: Kits, n: number, i: number, H: number, seed: number) {
  if (k.far && n > 4) { k.b.block(k.x.m.wood, 0, H * 0.42, 0, 0.05, H * 0.84, 0.05, new THREE.Color(0xb07a4a), 'y', 0); k.b.block(k.t.m.stone, 0, H * 0.9, 0, i % 3 === 2 ? 0.24 : 0.07, H * 0.18, 0.05, new THREE.Color(0xc8d2dc), 'y', 0); }
  else if (n === 2) spear(k.t, v3(0, 0, 0), v3(0, H - 0.22, 0), seed, i % 3 === 0);
  else if (n < 5) pike(k, n, H - 0.32, seed);
  else if (n === 5) { if (i % 2) halberd(k.S, H - 0.35, seed); else pike(k, 5, H - 0.32, seed); }
  else if (i % 3 === 2) halberd(k.S, H - 0.35, seed); else k.b.within(frame(v3(0, 0, 0), Math.PI / 2), () => musket(k.S, Math.min(1.5, H * 0.86), seed));
}
/** Reihe an einer Wand gelehnt, gleichmäßig gefüllt. */
function line(k: Kits, n: number, x0: number, x1: number, y: number, z: number, H: number, seed: number, fill: number, skip: (x: number) => boolean = () => false) {
  const N = Math.max(3, Math.round((x1 - x0) / (k.far ? (n === 6 ? 0.8 : 0.62) : 0.21))), step = [5, 3, 7].find((s) => N % s) ?? 1;
  for (let q = 0; q < stocked(N, fill); q++) { const i = (q * step) % N, x = lerp(x0, x1, (i + 0.5) / N); if (!skip(x)) k.b.within(frame(v3(x, y, z + 0.24), 0, -0.11), () => staff(k, n, i, H, seed + i)); }
}
const plate = (k: Kits, n: number, Rr: number, i: number, seed: number) => (n === 2 ? shield(k.t, Rr, [0, 3, 1, 5, 2, 4][i % 6], seed, false) : epochShield(k, n, n === 3 ? Rr * 0.86 : n === 5 ? Rr * 0.92 : Rr, i, seed));
/** Schildplätze: erst neben dem Tor, dann an den Seiten. */
const spots = (n: number): THREE.Matrix4[] => {
  const { X, rows, ZB } = D[n], cols = n === 3 ? [1.42, 2.04] : [1.17, 1.92], e = n === 6 ? 0.16 : n === 5 ? 0.08 : n === 2 ? 0.13 : n === 3 ? 0.14 : 0.1, side = n === 2 ? [-0.75, -1.75, -2.75] : n > 4 ? [-1.75, -2.75] : [-1.55, -2.3, ZB + 0.38];
  return [...rows.flatMap((y) => cols.flatMap((x) => [-1, 1].map((s) => frame(v3(s * x, y, ZF + e), 0, 0.04)))), ...(n === 2 ? rows.slice(0, 1) : rows).flatMap((y) => side.flatMap((z) => [-1, 1].map((s) => frame(v3(s * (X + e), y, z), (s * Math.PI) / 2, 0.04))))];
};
const stock = (n: number) => (k: Kits, fill: number) => {
  if (!fill) return;
  const { b, t, a, far } = k, { X, P, F, top } = D[n], S = spots(n), Rr = n === 2 ? 0.36 : 0.35;
  for (const [i, m] of S.slice(0, stocked(S.length, fill)).entries()) if (!far || i < 12) b.within(m, () => plate(k, n, Rr, i >> 1, 5000 + i * 3));
  // Rüstböden: Stangenwaffen an der Rückwand, davor Schilde, Helme oder Harnische
  for (const [j, [y0, y1]] of F.entries()) {
    const w = n === 2 ? 0.85 : X - 0.32, H = Math.min(1.9, y1 - y0 - 0.2); line(k, n, -w, w, y0 + 0.02, ZT, H, 5200 + j * 100, fill);
    if (n === 2) continue;
    const xs = [0, 1.55, ...(j ? [-1.55] : [])], z = -0.55;
    for (const [i, x] of xs.slice(0, stocked(xs.length, fill)).entries()) b.within(frame(v3(x, y0 + 0.02, z), -0.1 * Math.sign(x)), () => {
      if (n === 3) for (const s of [-1, 1]) b.within(frame(v3(s * 0.28, 0.5, 0), 0, -0.14), () => epochShield(k, 3, 0.34, i + (s > 0 ? 1 : 0), 5300 + i));
      else if (n === 4) for (const s of [-1, 1]) b.within(frame(v3(s * 0.27, 0.62, 0)), () => { corinthian(b, a.m, 0.14, 0.165, 0.34, [[A.RED], [A.BLUE]][(i + (s > 0 ? 1 : 0)) % 2], 0.3); });
      else if (far) { b.block(t.m.stone, 0, 0.98, 0, 0.42, 0.62, 0.3, new THREE.Color(j ? 0xd8c090 : 0xc8d2dc), 'y', 0); b.block(t.m.stone, 0, 1.46, 0, 0.2, 0.3, 0.22, new THREE.Color(0xc8d2dc), 'y', 0); b.block(t.m.wood, 0, 0.35, 0, 0.26, 0.7, 0.2, new THREE.Color(0xa8b2bc), 'y', 0); }
      else armour(k.H, new THREE.Matrix4().makeScale(0.8, 0.8, 0.8), n === 5 ? 0xd8e0e8 : [0xc8d2dc, 0xd8b878, 0xb8c8d8][i % 3], [0xc23a34, 0x2f62b0, 0xe0b040][(i + j) % 3], 5300 + i + j * 9, 0.4);
    });
  }
  // Hinter dem Tor: volle Gestelle an der Rückwand
  line(k, n, -1.15, 1.15, P + 0.02, ZT, Math.min(2.2, top - P - 0.35), 5400, fill); if (fill > 0.4) b.within(frame(v3(0, P + 0.95, ZT + 0.42), 0, -0.08), () => plate(k, n, 0.4, 1, 5450));
  // Hof: Gestell, Pfeile, Kanone
  b.within(RACK, () => {
    if (n === 2) { rackArms(t, RACK_W, 5500, 'sskasas', stocked(8, fill)); return; }
    for (let q = 0; q < stocked(7, fill); q++) { const i = (q * 3) % 7, x = lerp(-RACK_W + 0.16, RACK_W - 0.16, i / 6); if (n < 6 && i % 3 === 1) b.within(frame(v3(x, 1.08, 0.09), 0, 0.1, Math.PI), () => b.within(frame(v3(0, 0.0, 0), 0, 0, Math.PI), () => sword(b, a.m, new THREE.Matrix4(), 0.68, 0xa83a2c, 5510 + i))); else b.within(frame(v3(x, 0.02, 0.36), 0, -0.24), () => staff(k, n, i, 2.15, 5510 + i)); }
  });
  if (n === 2) for (const s of [0, 1].slice(0, stocked(2, fill))) quiver(t, ARROWS.clone().add(v3(s * 0.5, 0, s * 0.35)), 0.4, 0.78, 5550 + s);
  else if (n < 6) for (let i = 0; i < stocked(far ? 4 : 14, fill); i++) { const q = i * 2.4, rr = Math.sqrt(i / 14) * 0.17; if (far) b.block(t.m.wood, ARROWS.x + Math.sin(q) * 0.1, 0.85, ARROWS.z + Math.cos(q) * 0.1, 0.07, 0.9, 0.07, new THREE.Color(0xe8d0a0)); else b.within(frame(ARROWS.clone().add(pol(q, rr, 0.92)), 0, Math.PI / 2 + Math.cos(q) * rr * 0.6, 0), () => fineArrow(t, a.bronze, new THREE.Matrix4(), 0.95, 5560 + i)); }
  if (n === 6) {
    if (fill > 0.4) b.within(frame(GUN_AT.clone().setY(0.055)), () => { gunCarriage(k.S, 5600); b.within(frame(v3(0, 0.92, 0), 0, Math.PI / 2 - 0.1), () => gunBarrel(b, a.m.bronze, 0xe0a458, { band: k.S.r.brass })); });
    b.within(frame(ARROWS.clone().setY(0.055)), () => far ? b.lathe(t.m.stone, [[0.4, 0], [0.33, 0.2], [0.001, 0.2 + 0.4 * fill]], 6, () => new THREE.Color(0x6a7076)) : ballStack(k.S, fill > 0.7 ? 4 : fill > 0.4 ? 3 : 2, 0.105, 5610));
  }
};
/** Last am Haken: Bündel Speere entlang Z, auf Stufe 6 ein Kanonenrohr. Ursprung = Haken, Unterseite bei -`drop`. */
function load(k: Kits, n: number, drop: number) {
  const { b, a, t, far } = k, r = n === 6 ? 0.18 : 0.13, y = r - drop;
  if (n === 6) b.within(frame(v3(0, y, -0.02), 0, Math.PI / 2), () => gunBarrel(b, a.m.bronze, 0xe0a458, { band: k.S.r.brass }));
  else for (let i = 0; i < (far ? 3 : 7); i++) { const q = (i / 6) * TAU, p = i === 6 ? v3(0, 0, 0) : v3(Math.sin(q) * 0.075, Math.cos(q) * 0.075, 0); b.within(frame(v3(p.x, y + p.y, i % 2 ? -0.88 : 0.88), i % 2 ? 0 : Math.PI, Math.PI / 2), () => (n === 2 ? spear(t, v3(0, 0, 0), v3(0, 1.5, 0), 5700 + i, false) : pike(k, n, 1.45, 5700 + i))); }
  for (const s of [-1, 1]) {
    b.tube(t.m.rope, [v3(0, 0, 0), v3(0, y + r, s * 0.42)], [far ? 0.03 : 0.017], new THREE.Color(0xf0cb94), 6);
    if (!far) t.tube(t.m.rope, range(0, TAU, 16).slice(0, -1).map((q) => v3(Math.sin(q) * (r + 0.012), y + Math.cos(q) * (r + 0.012), s * 0.42)), 0.017, v3(0, 0, 1), new THREE.Color(0xf0cb94), { sides: 5, closed: true });
  }
  if (!far) b.tube(k.M.m.iron, [v3(0, 0.1, 0), v3(0, 0.03, 0.045), v3(0, -0.03, 0.03), v3(0, -0.04, -0.02), v3(0, 0, -0.045)], [0.017], new THREE.Color(0x8d8a88), 6);
}

// ── Einbauten ───────────────────────────────────────

/** Räume: Halle hinter dem Tor und Rüstböden; Leisten, an denen die Waffen lehnen, Haken für die Schilde. */
function rooms(k: Kits, n: number, mat: THREE.Material, c: number, floor: number) {
  const { b, x, far } = k, { X, P, F, top } = D[n], wood = (s: number) => shade([0, 0, 0xc49a6a, B.RED, 0xa9764a, 0x8f6440, 0x7a5438][n], s, 0.06), w = n === 2 ? 1.0 : X - 0.24;
  hollow(k, { x0: -1.3, x1: 1.3, y0: P + 0.012, y1: top - 0.12, z0: ZT, z1: ZF - 0.3 }, mat, c, { floor: new THREE.Color(floor) });
  for (const y of [P + 0.55, P + 1.35]) b.block(x.m.wood, 0, y, ZT + 0.06, 2.4, 0.08, 0.1, wood(y * 9), 'x', 0.1);
  for (const [y0, y1] of F) {
    hollow(k, { x0: -w, x1: w, y0: y0 + 0.012, y1: y1 + 0.02, z0: ZT, z1: ZF - (n === 2 ? 0.02 : 0.3) }, mat, c); for (const y of [y0 + 0.5, y0 + 1.15]) b.block(x.m.wood, 0, y, ZT + 0.06, w * 2 - 0.1, 0.08, 0.1, wood(y * 9), 'x', 0.1);
    // Bänke für Helme und Rüstzeug
    if (n === 4) for (const px of [0, 1.55]) { b.block(x.m.wood, px, y0 + 0.58, -0.55, 1.0, 0.07, 0.4, wood(px), 'x', 0.08); for (const s of [-1, 1]) b.block(x.m.wood, px + s * 0.42, y0 + 0.28, -0.55, 0.08, 0.55, 0.34, wood(px + s), 'y', 0.05); }
  }
  if (!far) for (const m of spots(n)) b.within(m, () => b.beam(x.m.wood, v3(0, 0.12, -0.16), v3(0, 0.17, -0.005), 0.045, 0.045, wood(7), { bevel: 0.2 }));
}
function gear(k: Kits, n: number, y: number) {
  const { b, a } = k;
  b.within(RACK, () => { if (n === 2) weaponRack(k.t, RACK_W, 5500, ''); else trestle(k, n, RACK_W); });
  if (n > 2 && n < 5) B.jar(b, a.bronze, ARROWS, 0.62, 51, { handles: false }); else if (n === 5) barrel(b, k.M.m.parts, ARROWS, 0.7, 52);
  b.within(frame(v3(D[n].hx, y, OUT)), () => dray(k, n, 5750));
  b.within(frame(v3(D[n].hx, 0, 0)), () => craneBeam(k, n, axle(n), D[n].r, -1.4, OUT + 0.45, 5760));
}

// ── Tor: zwei Flügel ────────────────────────────────

const GATE_T = 28, swing = (t: number) => 1.72 * track(cycle(t, GATE_T), [[2, 0], [6, 1], [19, 1], [24, 0]]);
const leafH = (n: number) => (n === 6 ? D[6].gate - G : D[n].gate) - 0.05;
function leaf(k: Kits, n: number, dir: number) {
  const { b, a, x, M, S, far } = k, H = leafH(n), L = G - 0.03;
  if (n === 4) { doorLeaf(a, dir, L, H, 5800 + dir); return; }
  const N = far ? 1 : 4, c = [0, 0, 0, B.RED, 0, 0x9a6a44, 0x3f6f5a][n], metal = n === 3 ? a.m.bronze : n === 6 ? S.r.brass : M.m.iron, mc = new THREE.Color([0, 0, 0, B.BRONZE, 0, 0x77726e, REN_GOLD][n]);
  for (let i = 0; i < N; i++) { const p = (dir * i * L) / N, q = (dir * (i + 1) * L) / N; b.slab(x.m.wood, Math.min(p, q) + 0.003, Math.max(p, q) - 0.003, 0, H, -0.04, 0.04, shade(c, 5810 + i, 0.08), { bev: 0.004, tile: 0.9 }); }
  if (far) return;
  for (const f of [-1, 1]) for (const y of [0.12, 0.38, 0.64, 0.9]) { b.block(metal, (dir * L) / 2, y * H, f * 0.048, L * 0.96, 0.09, 0.016, mc, 'x', 0.1); for (let i = 0; i < 4; i++) b.blob(metal, v3(dir * L * (0.14 + i * 0.24), y * H, f * 0.058), 0.03, 0.03, 0.022, mc, i, 1, 0, 6, 3); }
}
const doors = (n: number): NonNullable<StageSpec['moving']> => [-1, 1].map((s) => ({ name: s < 0 ? 'tor-links' : 'tor-rechts', at: v3(s * (G - 0.01), D[n].P + 0.02, ZF - (n > 4 ? 0.12 : 0.1)), build: (k: Kits) => leaf(k, n, -s), move: (o: THREE.Object3D, t: number) => { o.rotation.y = s * swing(t); } }));

// ── Stufe 2: Langhaus unter Stroh ───────────────────
function longhouse(k: Kits) {
  const { t, x, b, far } = k, m = x.m, { X, P, ZB, gate, F } = D[2], [L, O] = F[0], W = X + 0.6, ce = 2.35, ct = 5.75, under = (px: number) => lerp(ct, ce, Math.abs(px) / W) - 0.03 - 0.12 * Math.sin((Math.abs(px) / W) * Math.PI), J = 0.78;
  ground(k, R, outside);
  // Hoher Sockel aus Feldsteinen
  for (const [p, q] of [[v3(-X - 0.08, 0, ZF + 0.08), v3(-G - 0.1, 0, ZF + 0.08)], [v3(G + 0.1, 0, ZF + 0.08), v3(X + 0.08, 0, ZF + 0.08)], [v3(X + 0.08, 0, ZF), v3(X + 0.08, 0, ZB)], [v3(X, 0, ZB - 0.08), v3(-X, 0, ZB - 0.08)], [v3(-X - 0.08, 0, ZB), v3(-X - 0.08, 0, ZF)]]) { const l = p.distanceTo(q), N = Math.max(1, Math.round(l / (far ? 0.95 : 0.42))); for (let i = 0; i < N; i++) { const c = p.clone().lerp(q, (i + 0.5) / N), along = Math.abs(q.z - p.z) > 1; b.within(frame(c, along ? Math.PI / 2 : 0), () => t.pebble(v3(0, 0.15, 0), (l / N) * 0.62, 0.21, 0.2, 5900 + i + l * 7)); } }
  b.blob(m.stone, v3(0, 0.12, ZF + 0.32), 0.85, 0.12, 0.3, shade(0xd4b88c, 1), 310, 0.6, 0.03, 18, 6); b.quad(m.daub, v3(-X, P, ZF), v3(X, P, ZF), v3(X, P, ZB), v3(-X, P, ZB), new THREE.Color(0xe6c294), 1);
  const dado: [number, number] = [0.35, EARTH_RED], cell = 0.32, tint = 0xf9dcaa, front = (x0: number, x1: number, y0: number, fn: (px: number) => number, s: number, lower = false) => daubWall(x, flatWall(v3(x0, y0, ZF), v3(x1, y0, ZF)), { s0: 0, s1: x1 - x0, top: (q) => Math.max(0.02, fn(x0 + q) - y0), seed: s, tint: 0xfbe2b4, cell, ...(lower ? { dado } : { footless: true }) });
  for (const s of [-1, 1]) {
    daubWall(x, s > 0 ? flatWall(v3(X, P, ZF), v3(X, P, ZB)) : flatWall(v3(-X, P, ZB), v3(-X, P, ZF)), { s0: 0, s1: ZF - ZB, top: under(X) - P, seed: 330 + s, tint, dado, cell, posts: 1.1 });
    front(s > 0 ? G : -X, s > 0 ? X : -G, P, (px) => Math.min(L - 0.05, under(px)), 334 + s, true); front(s > 0 ? J : -X + 0.04, s > 0 ? X - 0.04 : -J, L - 0.05, under, 337 + s);
    for (const [px, y0, y1, r] of [[G, -0.03, P + gate + 0.1, 0.13], [J, L - 0.1, O + 0.04, 0.085], [X - 0.02, -0.03, under(X) + 0.06, 0.14]]) t.log(v3(s * px, y0, ZF + 0.05), v3(s * px, y1, ZF + 0.05), r, r * 0.88, { mat: t.m.wood, tint: shade(0xe6b67c, 350 + s + r), seed: 350 + s + r * 9, seg: 13, rings: 7, stops: far || y0 > 1 ? [] : [0.85, 0.86, 1.05, 1.06, 1.25, 1.26], paint: (y) => (y0 > 1 ? null : y > 0.855 && y < 1.055 ? new THREE.Color(EARTH_RED) : y > 1.055 && y < 1.255 ? new THREE.Color(0xf6ead0) : null) });
  }
  front(-G, G, P + gate, () => L - 0.05, 340); front(-J, J, O - 0.02, under, 342);
  daubWall(x, flatWall(v3(X, P, ZB), v3(-X, P, ZB)), { s0: 0, s1: X * 2, top: (s) => under(X - s) - P, seed: 324, tint: 0xf6d6a2, dado, cell, posts: 1.2 });
  for (const [y, w, r] of [[P + gate + 0.06, G + 0.3, 0.12], [L - 0.1, X + 0.1, 0.12], [O + 0.02, J + 0.25, 0.09]]) log(x, v3(-w, y, ZF + 0.1), v3(w, y, ZF + 0.1), r, r * 0.92, POLE, 352 + y, 0.01, 'both');
  if (!far) daubStripe(x, flatWall(v3(-X, L - 0.05, ZF), v3(X, L - 0.05, ZF)), 0.75, X * 2 - 0.75, 0.2, 0.07, EARTH_RED, (s) => Math.abs(s - X) < J + 0.1, 0.07, 0.24);
  rooms(k, 2, m.daub, 0xf0cc96, 0xdcb886);
  const S = ZF + 0.75 - ZB + 0.4; for (const s of [-1, 1]) thatch(x, (u, q) => v3(s * W * (1 - q), lerp(ce, ct, q) - 0.12 * Math.sin(q * Math.PI), s > 0 ? ZF + 0.75 - u : ZB - 0.4 + u), { S, closed: false, courses: 9, run: 4.5, thick: 0.23, seed: 390 + s, density: 0.2, cell: 0.32 });
  ridgeRoll(x, (q) => v3(0, ct + 0.12, lerp(ZB - 0.45, ZF + 0.8, q)), v3(1, 0, 0), 0.21, far ? 3 : 5, 396);
  // Giebel wie am ersten Haus: gekreuzte Speere hinter dem Schädel
  for (const s of [-1, 1]) { t.log(v3(s * (W + 0.1), ce - 0.12, ZF + 0.8 + s * 0.05), v3(-s * 0.4, ct + 0.52, ZF + 0.8 + s * 0.05), 0.08, 0.06, { mat: t.m.wood, tint: peeled(398 + s), seed: 398 + s, seg: 11, rings: 6 }); spear(t, v3(s * 1.25, ct - 1.3, ZF + 0.96 + s * 0.03), v3(-s * 0.85, ct + 0.95, ZF + 0.96 + s * 0.03), 5950 + s, false); for (const y of [0, 1]) if (!far) b.within(frame(v3(s * (G + 0.3), 0.9 + y * 0.0 + P, ZF + 0.24), 0, 0, s * 0.12), () => { if (!y) bow(t, 1.1, 5960 + s); }); }
  b.within(frame(v3(0, ct + 0.02, ZF + 1.0), 0, 0.08), () => skull(t, 1.4));
  // Spitzpfähle links und rechts des Hofs
  for (const s of [-1, 1]) stakes(t, (q) => pol(s * lerp(1.2, 2.0, q), 4.1, 0), (q) => pol(s * lerp(1.2, 2.0, q), -1, 0), far ? 10 : 17, () => 1.35, 0.095, 5970 + s * 60, true);
  gear(k, 2, 0); for (const s of [-1, 1]) torch(t, v3(s * 3.4, 0, 2.35), 1960 + s * 5);
}

// ── Stufe 3: Bau aus riesigen Blöcken ───────────────
/** Mauer aus unregelmäßigen, riesigen Steinen (Mykene); Ursprung = Mitte unten, `gap` = halbe Breite und Höhe des Tors. */
function cyclopean({ b, x, far }: Kits, w: number, h: number, seed: number, gap?: [number, number]) {
  const rows = Math.max(1, Math.round(h / (far ? 1.3 : 0.52))), H = h / rows, back = shade(0xcdb48a, seed, 0.02);
  for (const [x0, x1, y0] of gap ? [[-w / 2, -gap[0], 0], [gap[0], w / 2, 0], [-gap[0], gap[0], gap[1]]] : [[-w / 2, w / 2, 0]]) b.quad(x.m.stone, v3(x0, y0, -0.03), v3(x1, y0, -0.03), v3(x1, h, -0.03), v3(x0, h, -0.03), back, 1.4);
  for (let j = 0; j < rows; j++) for (const [a, c] of gap && j * H < gap[1] - 0.1 ? [[-w / 2, -gap[0]], [gap[0], w / 2]] : [[-w / 2, w / 2]]) {
    const n = Math.max(1, Math.round((c - a) / (far ? 1.8 : 0.82))), cut = (i: number) => (i <= 0 ? a : i >= n ? c : lerp(a, c, (i + (hash01(seed + j * 31 + i * 7) - 0.5) * 0.4 + (j % 2 ? 0.18 : -0.18)) / n));
    for (let i = 0; i < n; i++) { const p = cut(i), q = cut(i + 1), d = 0.1 + hash01(seed + i * 3 + j * 11) * 0.08; b.block(x.m.stone, (p + q) / 2, (j + 0.5) * H, d / 2 - 0.05, q - p - 0.014, H - 0.014, d, pick(B.STONE_TONES, seed + i * 5 + j * 13), 'x', 0.14); }
  }
}
const TW3 = { x: 3.1, z: -0.5, h: 0.72 };
function citadel(k: Kits) {
  const { a, b } = k, m = a.bronze, { X, P, ZB, gate, F, top } = D[3], [L, O] = F[0], roof = O + 0.6, TT = 6.75, o: B.Body = { x0: -X, x1: X, z0: ZB, z1: ZF, top: roof };
  ground(k, R, outside, 50);
  b.slab(m.stone, -X - 0.3, X + 0.3, 0, P - 0.12, ZB - 0.2, ZF + 0.42, new THREE.Color(B.STONE_TONES[1]), { bev: 0.03 }); b.slab(m.stone, -X - 0.12, X + 0.12, P - 0.12, P, ZB - 0.08, ZF + 0.22, new THREE.Color(B.LIMESTONE), { bev: 0.03 });
  for (const side of ['front', 'left', 'right', 'back'] as const) B.onSide(b, o, side, (w) => cyclopean(k, w, top - P, 6000 + side.length * 40, side === 'front' ? [G + 0.02, gate + 0.35] : undefined), P);
  // Tor: zwei Pfosten, mächtiger Sturz, darüber das Dreieck mit dem Schild
  b.within(frame(v3(0, P, ZF)), () => {
    for (const s of [-1, 1]) b.block(m.stone, s * (G + 0.17), gate / 2, 0.03, 0.34, gate, 0.44, shade(B.LIMESTONE, s + 3, 0.04), 'y', 0.06); b.block(m.stone, 0, gate + 0.17, 0.05, G * 2 + 1.1, 0.34, 0.5, shade(B.LIMESTONE, 7, 0.04), 'x', 0.08);
    for (const s of [-1, 1]) { const q = [v3(s * (G - 0.02), 0, -0.36), v3(s * (G - 0.02), 0, 0.1), v3(s * (G - 0.02), gate, 0.1), v3(s * (G - 0.02), gate, -0.36)] as const; b.quad(m.stone, ...(s < 0 ? ([q[1], q[0], q[3], q[2]] as const) : q), shade(B.LIMESTONE, 9)); }
  });
  for (const side of ['left', 'right', 'back'] as const) B.onSide(b, o, side, (w) => { const holes = side === 'back' ? [-1.3, 1.3].map((px) => ({ x: px, y: 0.75, w: 0.6, h: 0.8, depth: 0.2 })) : [{ x: -0.6, y: 0.75, w: 0.6, h: 0.8, depth: 0.2 }]; B.plasterWall(b, m, w, roof - top, holes, 6100 + w); B.stripe(b, m, w, 0.06, 0.16, B.RED); for (const h of holes) B.latticeWindow(b, m, h, 6104 + h.x, B.BLUE); B.beamEnds(b, m, w, O - top + 0.18, 6108, 0.2, 0.42); }, top);
  // Rüstboden mit roten Säulen, darunter und darüber bemaltes Gebälk
  b.within(frame(v3(0, top, ZF)), () => { b.block(m.plaster, 0, 0.14, -0.1, X * 2, 0.32, 0.22, new THREE.Color(B.CREAM), 'x', 0); b.block(m.wood, 0, 0.07, 0.04, X * 2 + 0.06, 0.12, 0.2, new THREE.Color(B.BLUE), 'x', 0.08); b.block(m.wood, 0, 0.26, 0.03, X * 2 + 0.02, 0.1, 0.16, new THREE.Color(B.OCHRE), 'x', 0.08); });
  for (const px of [-X + 0.2, -0.72, 0.72, X - 0.2]) B.column(b, m, px, ZF - 0.16, L, O - 0.02, 0.7, 6120 + px);
  b.within(frame(v3(0, O, ZF)), () => { b.within(new THREE.Matrix4().makeScale(1, 0.7, 1), () => B.entablature(b, m, X * 2 + 0.04, 6130)); b.block(m.wood, 0, 0.02, -0.16, X * 2 - 0.3, 0.1, 0.28, new THREE.Color(B.OCHRE), 'x', 0); b.block(m.plaster, 0, 0.32, -0.1, X * 2 - 0.04, 0.6, 0.12, new THREE.Color(B.PLASTER), 'x', 0); });
  rooms(k, 3, m.plaster, 0xf4dcb2, 0xe2cda2); B.clayRoof(b, m, o, roof, 6140); B.parapet(b, m, o, 0.3, 6142);
  // Giebeldreieck wie über dem Löwentor, davor gekreuzte Speere und Achterschild
  const c = new THREE.Color(B.LIMESTONE), H = 1.65, w = 1.25, z0 = ZF - 0.35, z1 = ZF + 0.02; b.within(frame(v3(0, roof + 0.3, 0)), () => {
    b.tri(m.stone, v3(-w, 0, z1), v3(w, 0, z1), v3(0, H, z1), c, 1.6); b.tri(m.stone, v3(w, 0, z0), v3(-w, 0, z0), v3(0, H, z0), c, 1.6); for (const s of [-1, 1]) b.beam(m.stone, v3(s * (w + 0.05), 0.04, (z0 + z1) / 2), v3(0, H + 0.06, (z0 + z1) / 2), 0.5, 0.17, shade(0xf2e4c4, s, 0.03), { up: v3(s * 0.8, 0.6, 0), bevel: 0.12 });
    b.within(frame(v3(0, 0.72, z1 + 0.12)), () => crossed(k, 3, 2.3, 0, 6150)); B.horns(b, m, v3(0, H + 0.02, (z0 + z1) / 2), 0.55);
  });
  // Ecktürme: unten Riesensteine, oben Putz mit Streifen, Hörner auf der Krone
  for (const s of [-1, 1]) {
    const q: B.Body = { x0: s * TW3.x - TW3.h, x1: s * TW3.x + TW3.h, z0: TW3.z - TW3.h, z1: TW3.z + TW3.h, top: TT }, base = 3.4, h = { x: 0, y: 1.5, w: 0.5, h: 0.8, depth: 0.2 };
    for (const f of ['front', 'back', 'left', 'right'] as const) { B.onSide(b, q, f, (W) => cyclopean(k, W, base, 6200 + s * 20 + f.length), 0); B.onSide(b, q, f, (W) => { const holes = f === 'front' || f === (s > 0 ? 'right' : 'left') ? [h] : []; B.plasterWall(b, m, W, TT - base, holes, 6240 + s, B.PLASTER); B.stripe(b, m, W, 0.08, 0.18, B.RED); B.stripe(b, m, W, TT - base - 0.62, 0.14, B.BLUE); for (const g of holes) B.latticeWindow(b, m, g, 6250 + s, B.RED); B.beamEnds(b, m, W, TT - base - 0.12, 6260, 0.18, 0.4); }, base); }
    B.clayRoof(b, m, q, TT, 6270 + s); B.parapet(b, m, q, 0.3, 6274 + s); for (const [px, pz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) B.horns(b, m, v3(s * TW3.x + px * 0.42, TT + 0.36, TW3.z + pz * 0.6), 0.5);
    b.within(frame(v3(s * TW3.x, 2.5, q.z1 + 0.15)), () => epochShield(k, 3, 0.42, 2, 6280 + s)); B.brazier(b, m, v3(s < 0 ? -2.5 : 1.5, 0, 0.95));
  }
  gear(k, 3, 0);
}

// ── Stufe 4: Arsenal zwischen Marmortürmen ──────────
const clear = (n: number) => (x: number, z: number) => !(Math.abs(x) < 4 && z < ZF + 0.55 && z > D[n].ZB - 0.4), TW4 = { x: 3.15, z: -0.5, h: 0.72, top: 7.5 };
function arsenal(k: Kits) {
  const { a, b, far } = k, { m } = a, { X, P, ZB, gate, F, top } = D[4], [L, O] = F[0], zc = (ZB + ZF) / 2, hz = (ZF - ZB) / 2;
  ground(k, R, outside, 30); court(k, 4, 4.35, 0.72, clear(4), [[-1.15, 1.15]]);
  for (const [e, y] of [[0.42, P - 0.28], [0.24, P - 0.14], [0.08, P]] as const) b.slab(m.marble, -X - e, X + e, y - 0.17, y, ZB - e, ZF + e + 0.04, A.marble(e * 40), { bev: 0.02 });
  b.within(frame(v3(0, P, ZF)), () => stoneWall(a, X * 2, top - P, [{ x: 0, y: 0, w: G * 2, h: gate, open: true, door: true }], 6300)); b.within(frame(v3(0, P, ZB), Math.PI), () => stoneWall(a, X * 2, O - P, [-1.4, 1.4].flatMap((x) => [{ x, y: 1.2, w: 0.66, h: 0.95 }, { x, y: 3.9, w: 0.66, h: 0.95 }]), 6302));
  for (const s of [-1, 1]) b.within(frame(v3(s * X, P, zc), (s * Math.PI) / 2), () => stoneWall(a, hz * 2, O - P, [{ x: s * 0.7, y: 3.9, w: 0.66, h: 0.95 }], 6304 + s));
  // Rüstboden: Säulen auf einem Gurt mit Mäander
  b.slab(m.marble, -X - 0.06, X + 0.06, top - 0.01, L, ZF - 0.34, ZF + 0.08, A.marble(6310), { bev: 0.02, under: true }); b.band(m.paint, v3(-X, top + 0.05, ZF + 0.084), v3(X, top + 0.05, ZF + 0.084), v3(X, L - 0.05, ZF + 0.084), v3(-X, L - 0.05, ZF + 0.084), A.BAND.meander, 24);
  for (const px of [-X + 0.2, -0.74, 0.74, X - 0.2]) A.column(b, m, px, ZF - 0.16, L, O - L, 0.17, 6312 + px, far ? 10 : 16);
  rooms(k, 4, m.ashlar, 0xf6e8cc, 0xe6d8bd);
  const t = crown(b, m, { x: 0, z: zc, hx: X + 0.04, hz: hz + 0.02, y: O, k: 0.56, axesX: axes(X - 0.15, 7), axesZ: axes(hz - 0.15, 7), slope: 0.46, seed: 6320, tile: 0.55, relief: (f) => { if (f) b.within(frame(v3(0, 1.0, 0.1)), () => crossed(k, 4, 2.6, 0, 6325)); } });
  // Siegeszeichen auf dem First: Helm über gekreuzten Speeren
  b.slab(m.marble, -0.22, 0.22, t - 0.32, t + 0.08, ZF - 0.36, ZF + 0.04, A.marble(6330), { bev: 0.02 }); b.within(frame(v3(0, t + 0.08, ZF - 0.16)).multiply(new THREE.Matrix4().makeScale(1.9, 1.9, 1.9)), () => corinthian(b, { ...m, bronze: m.gold }, 0.13, 0.155, 0.32, [A.RED], 0.34));
  for (const s of [-1, 1]) b.within(frame(v3(s * TW4.x, 0, TW4.z)), () => {
    const h = TW4.h, T = TW4.top; for (const [e, y0, y1] of [[0.14, 0, 0.45], [0.2, T, T + 0.2]]) b.slab(m.marble, -h - e, h + e, y0, y1, -h - e, h + e, A.marble(y1 * 9 + s), { bev: 0.03, under: y0 > 0 });
    for (let f = 0; f < 4; f++) b.within(frame(v3(0, 0, 0), (f * Math.PI) / 2), () => b.within(frame(v3(0, 0.45, h)), () => { const seen = f === 0 || f === (s > 0 ? 1 : 3); stoneWall(a, h * 2, T - 0.45, seen ? [{ x: 0, y: 4.9, w: 0.62, h: 1.0 }] : [], 6340 + f); for (const y of [2.95, 4.35]) b.slab(m.marble, -h - 0.06, h + 0.06, y, y + 0.14, -0.05, 0.07, A.marble(6350 + f + y), { bev: 0.02, under: true }); b.band(m.paint, v3(-h, T - 0.78, 0.012), v3(h, T - 0.78, 0.012), v3(h, T - 0.52, 0.012), v3(-h, T - 0.52, 0.012), A.BAND.meander, 6); if (f === 0) b.within(frame(v3(0, 3.55, 0.05)), () => epochShield(k, 4, 0.48, 2, 6360 + s)); }));
    b.within(frame(v3(0, T + 0.2, 0)), () => { pyramidRoof(k.M, h + 0.3, 1.15, 6370 + s, { w: 0.28, e: 0.32 }); b.lathe(m.gold, [[0.12, 1.1], [0.14, 1.2], [0.06, 1.28], [0.14, 1.42], [0.1, 1.56], [0.001, 1.68]], far ? 7 : 16, () => new THREE.Color(A.GOLD)); });
  });
  gear(k, 4, 0.05); A.lampStand(b, m, v3(1.5, 0.05, 0.92), 1.15); A.lampStand(b, m, v3(-2.55, 0.05, 0.92), 1.15);
}

// ── Stufe 5: Burg ───────────────────────────────────
const TW5 = { x: 3.05, z: -0.5, r: 0.82, top: 9.0 };
function castle(k: Kits) {
  const { b, M, G: Go, far } = k, { m } = M, { X, P, ZB, gate, F, top } = D[5], T = F[1][1] + 0.3, stone = (s: number) => pick(QUOIN, s), q: Box = { x0: -X, x1: X, z0: ZB, z1: ZF };
  ground(k, R, outside, 30); court(k, 5, 4.35, 0.62, clear(5), [[-1.15, 1.15]]); b.slab(m.stone, -X - 0.16, X + 0.16, 0, P - 0.012, ZB - 0.16, ZF + 0.34, stone(3), { bev: 0.04 });
  const arch = (x: number, y: number, h: number): Gap => ({ x, y, w: x ? 1.14 : 1.05, h, arch: 'point', kind: 'open', T: 0.36 });
  onFace(b, q, 'front', P, (w) => { wall(M, w, T - P, [{ x: 0, y: 0, w: G * 2, h: gate, arch: 'flat', kind: 'open', T: 0.4 }, ...F.flatMap(([y0, y1]) => [-1.68, 0, 1.68].map((x) => arch(x, y0 - P, y1 - y0 - (x ? 0 : 0.1))))], 6400, { dry: true }); cornice(M, w, top - P + 0.02, 6401); cornice(M, w, F[1][0] - P - 0.24, 6402); b.within(frame(v3(0, gate + 0.42, 0)), () => { b.slab(m.stone, -G - 0.5, G + 0.5, -0.14, 0.02, -0.02, 0.2, stone(6), { bev: 0.04, under: true }); }); });
  onFace(b, q, 'back', P, (w) => { wall(M, w, T - P, [[-1.2, 1.0], [1.2, 1.0], [-1.2, 3.9], [1.2, 3.9], [0, 6.1]].map(([x, y]) => ({ x, y, w: 0.75, h: 1.35, arch: 'point' as const, kind: 'twin' as const })), 6404, { dry: true }); cornice(M, w, top - P + 0.02, 6405); });
  for (const f of ['left', 'right'] as const) onFace(b, q, f, P, (w) => { wall(M, w, T - P, [[f === 'left' ? -0.7 : 0.7, 3.9], [f === 'left' ? -0.7 : 0.7, 6.1]].map(([x, y]) => ({ x, y, w: 0.7, h: 1.3, arch: 'point' as const, kind: 'twin' as const })), 6406, { dry: true }); cornice(M, w, top - P + 0.02, 6407); });
  for (const s of [-1, 1]) quoins(M, s * X, ZB, s, -1, P, T, 6410 + s);
  rooms(k, 5, m.plaster, 0xf0dcb4, 0xd8c4a0);
  // Wehrgang mit Zinnen, dahinter das steile Schieferdach mit gekreuzten Waffen im Giebel
  b.quad(m.stone, v3(-X, T, ZF), v3(X, T, ZF), v3(X, T, ZB), v3(-X, T, ZB), stone(8), 1.4); for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, T, (w) => { cornice(M, w + 0.2, -0.1, 6412, true, 0.16); battlement(M, v3(-w / 2 - 0.02, 0.1, 0), v3(w / 2 + 0.02, 0.1, 0), 6414, 0.3, 0.3, 0.8); });
  const dz = (ZF - ZB) / 2 - 0.55, dx = X - 0.6, zc = (ZB + ZF) / 2, y = T + 0.75, rise = 2.5; for (const f of [1, -1]) b.within(frame(v3(0, T, zc + f * dz), f > 0 ? 0 : Math.PI), () => {
    b.quad(m.rubble, v3(-dx, 0, 0), v3(dx, 0, 0), v3(dx, 0.75, 0), v3(-dx, 0.75, 0), new THREE.Color(0xffffff), 2.7); b.within(frame(v3(0, 0.75, 0)), () => { b.tri(m.rubble, v3(-dx, 0, 0), v3(dx, 0, 0), v3(0, rise, 0), new THREE.Color(0xffffff), 2.7); for (const e of [-1, 1]) b.beam(m.stone, v3(e * (dx + 0.1), -0.02, -0.1), v3(0, rise + 0.14, -0.1), 0.34, 0.15, stone(6420 + e), { up: v3(e * 0.78, 0.62, 0), bevel: 0.12 }); finial(Go, v3(0, rise + 0.16, -0.1), 0.5, 6424); if (f > 0) b.within(frame(v3(0, 0.82, 0.12)), () => crossed(k, 5, 2.4, 0, 6426)); });
  });
  for (const s of [-1, 1]) b.within(frame(v3(s * dx, T, zc), (s * Math.PI) / 2), () => b.quad(m.rubble, v3(-dz, 0, 0), v3(dz, 0, 0), v3(dz, 0.75, 0), v3(-dz, 0.75, 0), new THREE.Color(0xffffff), 2.7)); b.within(frame(v3(0, 0, zc), Math.PI / 2), () => gableRoof(M, { L: dz - 0.02, d: dx, y, rise, over: 0.2, seed: 6430, tones: SLATE, w: 0.24, e: 0.27 }));
  for (const s of [-1, 1]) b.within(frame(v3(s * TW5.x, 0, TW5.z)), () => {
    const T5 = TW5.top, r = (h: number) => TW5.r + 0.12 * Math.max(0, 1 - h / 1.2); drum(M, r, 0, T5, [{ a: s * 0.35, y: 1.6, w: 0.14, h: 0.9 }, { a: s * 0.35, y: 4.3, w: 0.14, h: 0.9 }, { a: s * 0.4, y: 6.8, w: 0.44, h: 1.0 }, { a: s * 1.7, y: 5.4, w: 0.14, h: 0.9 }], 6440 + s * 7); corbelRing(M, TW5.r, 0.22, T5 - 0.42, 0.42, 6445);
    const R1 = TW5.r + 0.22, N = far ? 6 : 8; b.lathe(m.rubble, [[R1, T5 + 0.1], [R1, T5 + 0.5], [R1 - 0.24, T5 + 0.5], [R1 - 0.24, T5 + 0.02], [0.001, T5 + 0.02]], far ? 12 : 28, () => new THREE.Color(0xffffff), 2.7); for (let i = 0; i < N; i++) b.within(frame(pol(((i + 0.5) / N) * TAU, R1 - 0.12, T5 + 0.5), ((i + 0.5) / N) * TAU), () => { b.slab(m.stone, -0.2, 0.2, 0, 0.42, -0.12, 0.12, stone(i), { bev: 0.02 }); b.slab(m.stone, -0.24, 0.24, 0.42, 0.51, -0.16, 0.16, stone(i + 20), { bev: 0.03, under: true }); });
    b.lathe(m.plaster, [[0.6, T5 + 0.02], [0.6, T5 + 1.1]], far ? 10 : 22, () => new THREE.Color(0xf2e2c0), 2.4); b.within(frame(v3(0, T5 + 1.05, 0)), () => { coneRoof(M, 0.82, 1.7, 6450 + s, SLATE, m.stone); b.lathe(far ? m.wood : m.gold, [[0.05, 1.65], [0.035, 1.9], [0.1, 1.97], [0.1, 2.05], [0.001, 2.18]], far ? 6 : 12, () => new THREE.Color(0xffcf5a)); });
  });
  gear(k, 5, 0.05); for (const s of [-1, 1]) b.within(frame(v3(s * TW5.x, 3.1, TW5.z + TW5.r + 0.03)), () => cresset(M));
}

// ── Stufe 6: Zeughaus ───────────────────────────────
const TW6 = { x: 3.1, z: -0.55, r: 0.78, top: 10.3 };
function zeughaus(k: Kits) {
  const { S, b, far } = k, { m } = S, { X, P, ZB, gate, F, top } = D[6], T = F[1][1] + 0.12, stone = (s: number) => pick(ASHLAR_TONES, s), kc = 0.74, q: Box = { x0: -X, x1: X, z0: ZB, z1: ZF }, zc = (ZB + ZF) / 2;
  ground(k, R, outside, 26); court(k, 6, 4.35, 0.72, clear(6), [[-1.15, 1.15]]); b.slab(m.stone, -X - 0.28, X + 0.28, 0, P - 0.18, ZB - 0.25, ZF + 0.46, stone(1), { bev: 0.04 }); b.slab(m.stone, -X - 0.12, X + 0.12, P - 0.18, P, ZB - 0.1, ZF + 0.24, stone(2), { bev: 0.03 });
  const door: Bay[] = [{ x: 0, y: 0, w: G * 2, h: gate, kind: 'open', T: 0.4 }], loft = (y0: number, y1: number): Bay[] => [-1.62, 0, 1.62].map((x) => ({ x, y: 0, w: x ? 1.24 : 1.1, h: y1 - y0 - 0.02, kind: 'open', T: 0.34 }));
  onFace(b, q, 'front', P, (w) => { facade(S, w, top - P, door, 6500, { mat: 'stone', tint: 0xecd09a }); rustica(S, w, 0, top - P - 0.02, door, 6502, 0.06);
    // Bogenfeld über den Torflügeln: Sturz und Sonnengitter aus Messing
    const y = gate - G; b.slab(m.stone, -G, G, y - 0.02, y + 0.1, -0.3, -0.06, stone(6505), { bev: 0.02, under: true }); for (let i = 1; i < 6; i++) { const e = (i / 6) * Math.PI; b.beam(S.r.brass, v3(Math.cos(e) * 0.16, y + 0.1 + Math.sin(e) * 0.12, -0.16), v3(Math.cos(e) * (G - 0.02), y + 0.02 + Math.sin(e) * (G - 0.03), -0.16), 0.045, 0.045, tone(REN_GOLD), { bevel: 0 }); } });
  for (const [j, [y0, y1]] of F.entries()) onFace(b, q, 'front', y0, (w) => { const h = (F[j + 1]?.[0] ?? T + 0.02) - y0; facade(S, w, h, loft(y0, y1), 6510 + j); stringCourse(S, w + 0.1, -0.16, 6512 + j, 0.14, 0.2); for (const x of [-X + 0.16, -0.78, 0.78, X - 0.16]) pilaster(S, x, 0.06, h - (j ? 0 : 0.14), 0.2, 6514 + x + j); });
  b.within(frame(v3(0, top - 0.02, ZF)), () => facade(S, X * 2, F[0][0] - top + 0.02, [], 6518, { mat: 'stone' }));
  const win = (x: number, y: number, t: 'tri' | 'flat'): Bay => ({ x, y, w: 0.85, h: 1.4, kind: 'cross', top: t }), bars = (x: number): Bay => ({ x, y: 1.9, w: 0.6, h: 0.9, kind: 'grille' });
  onFace(b, q, 'back', P, (w) => { facade(S, w, T - P, [bars(-1.5), bars(0), bars(1.5), ...[-1.5, 0, 1.5].flatMap((x) => [win(x, F[0][0] - P + 0.4, 'flat'), win(x, F[1][0] - P + 0.4, 'tri')])], 6520); for (const [y0] of F) stringCourse(S, w + 0.1, y0 - P - 0.16, 6521, 0.14, 0.2); });
  for (const f of ['left', 'right'] as const) onFace(b, q, f, P, (w) => { const e = f === 'left' ? -0.6 : 0.6; facade(S, w, T - P, [win(e, F[0][0] - P + 0.4, 'flat'), win(e, F[1][0] - P + 0.4, 'tri')], 6524); for (const [y0] of F) stringCourse(S, w + 0.1, y0 - P - 0.172, 6525, 0.14, 0.2); });
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, T, (w) => b.within(new THREE.Matrix4().makeScale(1, kc, kc), () => starCornice(S, w, 0, 6530, { corner: 0.26, stars: 0.55 })));
  rooms(k, 6, m.plaster, 0xf6e6c4, 0xe4d0a8);
  // Schweifgiebel in zwei Absätzen mit Pfeilern, Kugeln und dem Zeichen der Kammer
  const yr = T + CORNICE_H * kc, d = (ZF - ZB) / 2, rise = 2.75; b.slab(m.stone, -X - 0.22, X + 0.22, yr - 0.03, yr + 0.08, ZB - 0.22, ZF + 0.22, stone(6540), { bev: 0.03 });
  b.within(frame(v3(0, 0, zc), Math.PI / 2), () => gableRoof(S, { L: d - 0.12, d: X - 0.25, y: yr + 0.06, rise: rise - 0.2, over: 0.1, seed: 6542 }));
  for (const f of [1, -1]) b.within(frame(v3(0, yr + 0.08, zc + f * (d - 0.1)), f > 0 ? 0 : Math.PI), () => {
    for (const [i, [w, y0, y1]] of ([[2.35, 0, 1.0], [1.55, 1.0, 1.95], [0.85, 1.95, 2.6]] as const).entries()) {
      b.slab(m.brick, -w, w, y0, y1, -0.3, 0, new THREE.Color(0xffffff), { bev: 0, tile: 2.1 }); b.slab(m.stone, -w - 0.1, w + 0.1, y1 - 0.02, y1 + 0.13, -0.38, 0.1, stone(6550 + i), { bev: 0.03, under: true });
      for (const s of [-1, 1]) { b.slab(m.stone, s * (w - 0.12) - 0.13, s * (w - 0.12) + 0.13, y0 + 0.13 * (i ? 1 : 0), y1 - 0.02, -0.34, 0.07, stone(6555 + i + s), { bev: 0.02 }); b.beam(m.stone, v3(s * (w - 0.12), y1 + 0.13, -0.14), v3(s * (w - 0.12), y1 + 0.62, -0.14), 0.18, 0.18, stone(6560 + i), { w1: 0.05, h1: 0.05, bevel: 0 }); b.blob(S.r.brass, v3(s * (w - 0.12), y1 + 0.68, -0.14), 0.08, 0.08, 0.08, tone(REN_GOLD), 1, 1, 0, 9, 6); }
    }
    b.tri(m.stone, v3(-0.95, 2.73, 0.02), v3(0.95, 2.73, 0.02), v3(0, 3.3, 0.02), stone(6570), 1.6); b.tri(m.stone, v3(0.95, 2.73, -0.3), v3(-0.95, 2.73, -0.3), v3(0, 3.3, -0.3), stone(6570), 1.6); for (const s of [-1, 1]) b.beam(m.stone, v3(s * 1.0, 2.75, -0.14), v3(0, 3.36, -0.14), 0.48, 0.12, stone(6572 + s), { up: v3(s * 0.5, 0.86, 0), bevel: 0.1 }); b.blob(S.r.brass, v3(0, 3.55, -0.14), 0.14, 0.14, 0.14, tone(REN_GOLD), 1, 1, 0, 10, 7);
    if (f > 0) { b.within(frame(v3(0, 1.12, 0.03), 0, Math.PI / 2), () => b.lathe(S.r.brass, [[0.85, 0], [0.85, 0.1], [0.72, 0.12], [0.7, 0.05], [0.699, 0.05], [0.001, 0.05]], far ? 14 : 34, (_a, i) => tone(i > 3 ? REN_BLUE : REN_GOLD))); b.within(frame(v3(0, 1.12, 0.17)), () => crossed(k, 6, 2.2, 1, 6580)); }
  });
  // Achteckige Türme mit Kupferhauben
  for (const s of [-1, 1]) b.within(frame(v3(s * TW6.x, 0, TW6.z)), () => {
    const r = TW6.r, T6 = TW6.top; polySlab(b, m.stone, r + 0.16, 0, 0.5, (j) => stone(j)); eachSide(b, r, 0.5, (j, w) => { const seen = j < 3 || j > 5 ? 1 : 0; facade(S, w, T6 - 0.5, seen && j % 2 === 0 ? [1.4, 4.4, 7.2].map((y): Bay => ({ x: 0, y, w: 0.3, h: 0.8, kind: 'grille' })) : [], 6600 + j); b.slab(m.stone, w / 2 - 0.06, w / 2 + 0.06, 0, T6 - 0.5, -0.05, 0.05, stone(j + 11), { bev: 0.01 }); });
    for (const y of [top, F[1][0] - 0.16]) polySlab(b, m.stone, r + 0.1, y, y + 0.2, (j) => stone(j + 20), { under: true }); polySlab(b, m.stone, r + 0.1, T6, T6 + 0.12, (j) => stone(j + 25), { under: true }); polySlab(b, m.stone, r + 0.04, T6 + 0.12, T6 + 0.36, () => tone(REN_BLUE)); polySlab(b, m.stone, r + 0.2, T6 + 0.36, T6 + 0.48, (j) => stone(j + 30), { under: true });
    b.within(frame(v3(0, T6 + 0.5, 0)), () => { dome(S, r + 0.02, 1.0, 8, 6620 + s); b.within(frame(v3(0, 1.0, 0)), () => domeLantern(S, 0.22, 0.5, 6625)); });
  });
  gear(k, 6, 0.05); for (const s of [-1, 1]) b.within(frame(v3(s * TW6.x, 3.3, TW6.z + TW6.r + 0.03)), () => cresset(S));
}

// ── Tabelle ─────────────────────────────────────────
const lift = (n: number, drop: number): NonNullable<StageSpec['moving']> => {
  const h: Hoist = { n, axle: axle(n), r: D[n].r, out: OUT, in: -0.75, end: -1.35, low: (n > 3 ? 0.05 : 0) + bedOf(n) + 0.005, high: D[n].F[0][0] + 0.03, drop, load: (k) => load(k, n, drop) };
  return hoistParts(h).map((p) => ({ ...p, at: p.at.clone().add(v3(D[n].hx, 0, 0)) }));
};
const work = (n: number): WorkSpot[] => [
  { at: [D[n].hx, 3.55] as [number, number], face: Math.PI, job: 'hängt die Waffen an den Haken', path: [[D[n].hx * 0.9, 4.6], [D[n].hx, 3.55]] as Array<[number, number]> },
  { at: (n === 2 ? [1.45, 2.95] : [2.3, 2.95]) as [number, number], face: Math.PI, job: 'gibt Waffen aus', path: n === 2 ? [[1.3, 4.4], [1.45, 2.95]] : [[2.0, 4.4], [2.3, 2.95]] as Array<[number, number]> },
];
const flags = (x: number, z: number, y: number, top: number, c: [number, number], len = 0.95) => [-1, 1].map((s) => ({ at: v3(s * x, y, z), top, len, h: 0.46, dir: s as 1 | -1, color: c[s < 0 ? 0 : 1] }));
const lights = (x: number, y: number, z: number, r: number) => [-1, 1].map((s) => ({ at: v3(s * x, y, z), r, h: 0.4, light: 4 }));
export const WAFFENKAMMER_STUFEN: Stages = {
  2: { key: 'waffenkammer-2', distance: 60, build: longhouse, stock: stock(2), moving: lift(2, 0.5), fires: lights(3.4, TORCH_H, 2.35, 0.08), work: work(2) },
  3: { key: 'waffenkammer-3', distance: 62, build: citadel, stock: stock(3), moving: [...lift(3, 0.55), ...doors(3)], fires: [v3(-2.5, 0.84, 0.95), v3(1.5, 0.84, 0.95)].map((at) => ({ at, r: 0.13, h: 0.4, light: 4 })), flags: flags(TW3.x, TW3.z, 6.8, 2.0, [B.RED, B.BLUE], 0.9), work: work(3) },
  4: { key: 'waffenkammer-4', distance: 64, build: arsenal, stock: stock(4), moving: [...lift(4, 0.6), ...doors(4)], fires: [v3(-2.55, 1.27, 0.92), v3(1.5, 1.27, 0.92)].map((at) => ({ at, r: 0.12, h: 0.4, light: 4 })), work: work(4) },
  5: { key: 'waffenkammer-5', distance: 66, build: castle, stock: stock(5), moving: [...lift(5, 0.6), ...doors(5)], fires: lights(TW5.x, 3.22, TW5.z + TW5.r + 0.4, 0.09), flags: [{ at: v3(0, 8.25 + 3.2, -3.0), top: 1.7, len: 1.1, h: 0.5, dir: 1, color: 0xb5392f }], work: work(5) },
  6: { key: 'waffenkammer-6', distance: 68, build: zeughaus, stock: stock(6), moving: [...lift(6, 0.62), ...doors(6)], fires: lights(TW6.x, 3.42, TW6.z + TW6.r + 0.4, 0.09), flags: [{ at: v3(0, 12.6, -0.15), top: 1.7, len: 1.2, h: 0.55, dir: 1, color: REN_BLUE }], work: work(6) },
};
