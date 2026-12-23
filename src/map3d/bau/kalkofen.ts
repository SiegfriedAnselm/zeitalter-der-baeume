// Kalkofen (Epoche 5, s_limekiln): runder Schachtofen aus Bruchstein, um den eine Steintreppe zur Gicht hinaufführt. Rechts zieht eine
// Haspel den Korb mit Kalkstein hoch und kippt ihn in den Schlund, die Flammen schlagen aus. Unten rutscht der glühende Branntkalk aus dem
// Ofenmaul in die Löschpfanne; mit Wasser aus dem Fass kocht und dampft er, wird zu Kalkmilch und fließt durch die Rinne in die Kalkgrube,
// wo das Wasser langsam versickert. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { chute, crate, LIME, LIME_ROCK, ropeDrum, shelter, shovel, trestle, tub } from './baustoff';
import { addSoftSmoke } from './effekte';
import { spot } from './erz';
import { cord, hotMetal, IRON_DARK, piece, sparks, steam, stretch, swarm } from './esse';
import { cycle, mixMaterial, pour, ribbon, sheet, streamMaterial, track, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcSlab, arcStones } from './kultur';
import { climber, torchFlame, torchPost, type Hof } from './landgut';
import { cornice, drum, IRONWORK, OAK, OAK_DARK, OAK_LIGHT, QUOIN, quoins, railing, SHINGLE, treeShield, wall } from './mittelalter';
import { kilnFire } from './ofen';
import { hofOf, sheave } from './stahl';
import { barrel, frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 4.4, rim = (a: number) => 4.15 + 0.1 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 9501) - 0.5) * 0.35;
const K = v3(-0.45, 0, -1.15), H = 4.15, kiln = (y: number) => lerp(1.62, 1.08, Math.pow(clamp(y / H, 0, 1), 0.85));
/** Vorbau mit Ofenmaul: halbe Breite, Vorderkante, Höhe; Bogen. */
const PORCH = { w: 0.98, z: 0.72, h: 2.15 }, MOUTH = { w: 1.05, h: 1.5, T: 0.7 }, SILL = 0.62;
/** Treppe: Winkel vom Antritt bis zum Podest, Außenradius. */
const ST = { a0: -0.86, a1: -3.62, a2: -4.0, r: 2.2, n: 17, top: 3.66 };
/** Löschpfanne (Mitte, halbe Maße, Boden und Rand), Rinne, Kalkgrube. */
const PAN = { x: K.x, z: 2.02, w: 0.72, d: 0.5, y0: 0.3, y1: 0.74 };
const PIT = { x0: 1.32, x1: 3.0, z0: 1.42, z1: 2.72, rim: 0.42 }, RUN = [v3(PAN.x + PAN.w - 0.05, 0.4, 2.02), v3(0.75, 0.37, 2.02), v3(1.24, 0.33, 2.02), v3(1.42, 0.3, 2.02), v3(1.5, 0.12, 2.02)];
/** Aufzug: Mitte des Korbs, Kipphöhe, Seilscheibe, Haspel. */
const HX = 2.02, HZ = K.z, TIPY = 5.12, SHEAVE = v3(HX + 0.16, 6.0, HZ), WIND = v3(3.12, 0.98, HZ), DRUM = 0.16;
const BASKET = { r: 0.31, h: 0.42, ear: 0.3, bail: 0.5 }, LOW = 0.08, STORE = v3(2.08, 0, -2.86), WATER = v3(-1.95, 0, 2.75);

// ── Ablauf ──────────────────────────────────────────
const T = 46;
/** Zeit des Aufzugs, gegen das Löschen versetzt. */
const lifting = (t: number) => cycle(t, T, 18);
const lift = (t: number) => track(lifting(t), [[7.5, LOW], [19, TIPY - BASKET.ear], [24, TIPY - BASKET.ear], [34, LOW]]);
const tip = (t: number) => track(lifting(t), [[19.4, 0], [21, 1], [22.2, 1], [23.6, 0]]);
const load = (t: number) => { const c = lifting(t); return c < 19 ? track(c, [[1.6, 0], [6.6, 1]]) : track(c, [[20, 1], [21.2, 0]]); };
/** Pfanne: Füllhöhe (0 leer, 1 voll), gelöscht (0 Brocken, 1 Milch), Schieber, Pegel der Grube. */
const level = (t: number) => track(cycle(t, T), [[6, 0], [12, 1], [25, 1], [34, 0]]);
const slaked = (t: number) => track(cycle(t, T), [[8, 0], [20, 1]]);
const gate = (t: number) => track(cycle(t, T), [[24.2, 0], [25, 1], [35, 1], [36, 0]]);
const lumps = (t: number) => track(cycle(t, T), [[2.4, 0], [6.2, 1], [9, 1], [18, 0]]);
const stock = (t: number) => { const c = cycle(t, T); return c > 25 ? track(c, [[26, 0.25], [35, 1], [46, 0.72]]) : track(c, [[0, 0.72], [25, 0.25]]); };

// ── Ofen ────────────────────────────────────────────
function buildKiln(h: Hof) {
  const { M } = h, { b, m } = M;
  b.within(frame(K), () => {
    // Schaft: unten vorn offen für das Ofenmaul, der Eisenreif deckt die Fuge
    drum(M, (y) => kiln(y), 2.0, H, [], 9510);
    b.grid(m.rubble, range(0.52, TAU - 0.52, b.far ? 10 : 30), range(0, 2.0, b.far ? 1 : 3), (a, y) => { const n = soft(Math.sin(a) * 2.4 + 30, Math.cos(a) * 2.4 + y * 0.8 + 9, 74), low = 1 - smoothstep(y, 0, 1.4); return { p: pol(a, kiln(y), y), uv: [((a + Math.PI) / TAU) * 4, y / 2.7], c: new THREE.Color(0xffffff).lerp(new THREE.Color(0x9db07a), low * n * 0.45), s: (0.9 + 0.14 * n) * (1 - low * 0.12) }; });
    for (const y of [2.0, 3.1]) { const r = kiln(y) + 0.03; b.lathe(m.iron, [[r - 0.05, y - 0.07], [r + 0.03, y - 0.06], [r + 0.03, y + 0.06], [r - 0.05, y + 0.07]], b.far ? 12 : 36, () => new THREE.Color(IRON_DARK)); }
    // Kranz und Schlund
    const r = kiln(H), soot = (s: number) => pick(QUOIN, s).lerp(new THREE.Color(0x54443a), 0.45);
    arcStones(b, m.stone, { r0: r - 0.4, r1: r + 0.16, y0: H - 0.04, y1: H + 0.2, a0: 0, a1: TAU }, 0.5, (s) => pick(QUOIN, s), 9520, { outer: true, bev: 0.02 });
    arcStones(b, m.stone, { r0: r - 0.36, r1: r - 0.1, y0: H + 0.2, y1: H + 0.44, a0: 0, a1: TAU }, 0.4, soot, 9530, { outer: true, bev: 0.02 });
    if (!b.far) b.lathe(m.stone, [[r + 0.16, H - 0.04], [r - 0.05, H - 0.16]], 36, () => pick(QUOIN, 9525).multiplyScalar(0.8));
    b.lathe(m.stone, [[r - 0.36, H + 0.4], [r - 0.42, H - 0.1], [0.001, H - 0.12]], b.far ? 12 : 24, (_a, i) => new THREE.Color(i ? 0x3a2418 : 0x6a4a38));
    // Treppe: massiv gemauert, Stufen aus Sandstein, Geländer außen
    const step = (ST.a1 - ST.a0) / ST.n, pts: V[] = [];
    for (let i = 0; i <= ST.n; i++) {
      const last = i === ST.n, a1 = ST.a0 + step * i, a0 = last ? ST.a2 : a1 + step, y = (ST.top * (i + 1)) / (ST.n + 1), e = i ? 0 : 0.0;
      arcSlab(b, m.rubble, { r0: kiln(y) - 0.12, r1: ST.r, y0: 0, y1: y - 0.09, a0, a1: a1 - e }, new THREE.Color(0xf6ead2), { outer: true, inner: false, bev: 0, tile: 2.7, seg: b.far ? 1 : last ? 3 : 2 });
      arcSlab(b, m.stone, { r0: kiln(y) - 0.12, r1: ST.r + 0.05, y0: y - 0.1, y1: y, a0, a1: a1 + 0.022 }, pick(QUOIN, 9540 + i), { outer: true, inner: false, bev: 0, seg: b.far ? 1 : last ? 3 : 2 });
      if (i % 3 === 0 || last) pts.push(pol(last ? ST.a2 + 0.03 : a1 + step * 0.5, ST.r - 0.06, y));
    }
    railing(M, pts, 9560, 0.86);
    b.beam(m.wood, pts[pts.length - 1].clone().add(v3(0, 0.86, 0)), pol(ST.a2 + 0.03, kiln(ST.top) + 0.02, ST.top + 0.86), 0.1, 0.07, shade(OAK, 9), { bevel: 0 });
  });
  // Vorbau mit dem Ofenmaul
  const { w, z, h: ph } = PORCH, back = K.z + 1.0;
  b.within(frame(v3(K.x, 0, z)), () => {
    wall(M, w * 2, ph, [{ x: 0, y: SILL, w: MOUTH.w, h: MOUTH.h - 0.35, kind: 'open', arch: 'round', T: MOUTH.T }], 9570);
    b.within(frame(v3(0, ph + 0.06, 0.02)), () => cornice(M, w * 2, -0.12, 9571));
    b.within(frame(v3(0, 1.96, 0.06)), () => treeShield(M, 0.3, 0x2f6b3c, 9572));
  });
  for (const s of [-1, 1]) {
    b.within(frame(v3(K.x + s * w, 0, (z + back) / 2), (s * Math.PI) / 2), () => wall(M, z - back, ph, [], 9574 + s));
    quoins(M, K.x + s * w, z, s, 1, 0, ph - 0.08, 9576 + s);
  }
  // Abdeckung: schräge Steinplatten bis an den Ofen
  const n = b.far ? 1 : 4;
  for (let i = 0; i < n; i++) b.beam(m.stone, v3(lerp(K.x - w, K.x + w, (i + 0.5) / n), ph + 0.09, z + 0.12), v3(lerp(K.x - w, K.x + w, (i + 0.5) / n), ph + 0.62, K.z + kiln(2.7) - 0.1), (w * 2) / n - 0.012, 0.1, pick(QUOIN, 9580 + i), { bevel: b.far ? 0 : 0.08 });
  for (const s of [-1, 1]) b.tri(m.stone, v3(K.x + s * w, ph, z), v3(K.x + s * w, ph, back), v3(K.x + s * w, ph + 0.56, back), pick(QUOIN, 9585));
  // Feuerraum: rußige Wände hinter dem Bogen
  const s0 = z - MOUTH.T + 0.02, s1 = z - 1.35, e = MOUTH.w / 2 + 0.06, soot = new THREE.Color(0x3e2a20), y1 = SILL + MOUTH.h - 0.3;
  b.quad(m.stone, v3(K.x - e, SILL - 0.1, s1), v3(K.x + e, SILL - 0.1, s1), v3(K.x + e, y1, s1), v3(K.x - e, y1, s1), soot);
  for (const s of [-1, 1]) { const q = [v3(K.x + s * e, SILL - 0.1, s0), v3(K.x + s * e, SILL - 0.1, s1), v3(K.x + s * e, y1, s1), v3(K.x + s * e, y1, s0)]; b.quad(m.stone, ...(s < 0 ? q : [q[1], q[0], q[3], q[2]]) as [V, V, V, V], soot); }
  b.quad(m.stone, v3(K.x - e, y1, s1), v3(K.x + e, y1, s1), v3(K.x + e, y1, s0), v3(K.x - e, y1, s0), soot);
  // Sohle des Mauls, Rutsche in die Pfanne
  b.slab(m.stone, K.x - 0.6, K.x + 0.6, SILL - 0.14, SILL, z - 1.35, z + 0.1, pick(QUOIN, 9587), { bev: 0.02 });
  b.beam(m.stone, v3(K.x, SILL - 0.05, z + 0.06), v3(K.x, PAN.y1 - 0.16, PAN.z - PAN.d - 0.03), 0.66, 0.09, pick(QUOIN, 9588), { bevel: 0.05 });
  for (const s of [-1, 1]) b.beam(m.stone, v3(K.x + s * 0.37, SILL + 0.02, z + 0.06), v3(K.x + s * 0.37, PAN.y1 - 0.06, PAN.z - PAN.d - 0.03), 0.1, 0.22, pick(QUOIN, 9589 + s), { bevel: 0.08 });
  b.slab(m.rubble, K.x - 0.42, K.x + 0.42, 0, SILL - 0.2, z, PAN.z - PAN.d - 0.06, new THREE.Color(0xf0e2c8), { bev: 0, tile: 2.7 });
}

// ── Löschen und Grube ───────────────────────────────
function buildSlaking(h: Hof) {
  const { M } = h, { b, m } = M, { x, z, w, d, y0, y1 } = PAN, X0 = x - w, X1 = x + w, Z0 = z - d, Z1 = z + d;
  // Pfanne aus Eichenbohlen auf Steinen
  for (const px of [X0 + 0.16, X1 - 0.16]) for (const pz of [Z0 + 0.12, Z1 - 0.12]) b.slab(m.stone, px - 0.15, px + 0.15, 0, y0 - 0.06, pz - 0.15, pz + 0.15, pick(QUOIN, 9600 + px * 7 + pz), { bev: 0.02 });
  b.slab(m.wood, X0 - 0.05, X1 + 0.05, y0 - 0.06, y0, Z0 - 0.05, Z1 + 0.05, new THREE.Color(0xd8ccb8), { bev: 0, under: true });
  const board = (a0: number, a1: number, c0: number, c1: number, lo: number, hi: number, s: number) => b.slab(m.wood, a0, a1, lo, hi, c0, c1, shade(OAK_LIGHT, 9610 + s, 0.12).lerp(new THREE.Color(LIME), 0.3), { bev: b.far ? 0 : 0.01 });
  for (let k = 0; k < 2; k++) { const lo = lerp(y0, y1, k / 2) + 0.004, hi = lerp(y0, y1, (k + 1) / 2); board(X0 - 0.06, X1 + 0.06, Z1, Z1 + 0.06, lo, hi, k); board(X0 - 0.06, X0, Z0, Z1, lo, hi, k + 3); if (k === 0) board(X0 - 0.06, X1 + 0.06, Z0 - 0.06, Z0, lo, hi, k + 6); board(X1, X1 + 0.06, Z0, z - 0.15, lo, hi, k + 9); board(X1, X1 + 0.06, z + 0.15, Z1, lo, hi, k + 12); }
  for (const s of [-1, 1]) board(x + s * 0.42 - (s > 0 ? 0 : w - 0.36), x + s * 0.42 + (s > 0 ? w - 0.36 : 0), Z0 - 0.06, Z0, (y0 + y1) / 2, y1, 15 + s);
  for (const px of [X0 - 0.02, X1 + 0.02]) for (const pz of [Z0 - 0.02, Z1 + 0.02]) b.block(m.iron, px, (y0 + y1) / 2, pz, 0.14, y1 - y0 + 0.03, 0.14, new THREE.Color(IRONWORK), 'y', 0.06);
  // Rinne aus Stein, offen
  const p = RUN[0], q = RUN[2];
  b.slab(m.stone, p.x + 0.1, q.x + 0.12, 0, 0.3, z - 0.24, z + 0.24, pick(QUOIN, 9620), { bev: 0 });
  for (const s of [-1, 1]) for (let i = 0; i < (b.far ? 1 : 3); i++) { const n = b.far ? 1 : 3; b.slab(m.stone, lerp(p.x + 0.12, q.x + 0.1, i / n) + 0.004, lerp(p.x + 0.12, q.x + 0.1, (i + 1) / n) - 0.004, 0.28, 0.47, z + s * 0.18 - 0.07, z + s * 0.18 + 0.07, pick(QUOIN, 9622 + i + s), { bev: 0.02 }); }
  // Kalkgrube mit gemauertem Rand
  const { x0, x1, z0, z1, rim: top } = PIT, T0 = 0.22;
  const side = (a: number, c: number, e: number, f: number, along: 'x' | 'z', s: number) => { const L = along === 'x' ? c - a : f - e, n = b.far ? 1 : Math.round(L / 0.34); for (let i = 0; i < n; i++) for (const [lo, hi, o] of b.far ? [[0, top, 0]] : [[0, top * 0.5, 0.17], [top * 0.5, top, 0]]) { const k0 = Math.max(0, i / n - (o ? 0.5 / n : 0)), k1 = i === n - 1 && o ? 1 : (i + 1) / n - (o ? 0.5 / n : 0); const X = along === 'x' ? [lerp(a, c, k0) + 0.004, lerp(a, c, k1) - 0.004] : [a, c], Zs = along === 'z' ? [lerp(e, f, k0) + 0.004, lerp(e, f, k1) - 0.004] : [e, f]; b.slab(m.stone, X[0], X[1], lo + 0.003, hi, Zs[0], Zs[1], pick(QUOIN, 9630 + s * 20 + i + (o ? 7 : 0)), { bev: b.far ? 0 : 0.018 }); } };
  side(x0 - T0, x1 + T0, z1, z1 + T0, 'x', 1); side(x0 - T0, x1 + T0, z0 - T0, z0, 'x', 2); side(x1, x1 + T0, z0, z1, 'z', 3); side(x0 - T0, x0, z0, RUN[0].z - 0.12, 'z', 4); side(x0 - T0, x0, RUN[0].z + 0.12, z1, 'z', 5);
  b.slab(m.stone, x0 - T0, x0 + 0.02, 0, 0.27, RUN[0].z - 0.13, RUN[0].z + 0.13, pick(QUOIN, 9690), { bev: 0 });
  b.slab(m.stone, x0, x1, 0.0, 0.05, z0, z1, new THREE.Color(0xd8cdb8), { bev: 0 });
  // Rührkrücke lehnt am Rand
  b.beam(m.wood, v3(2.62, 0.02, 3.2), v3(2.36, 1.15, 2.62), 0.04, 0.04, shade(OAK_LIGHT, 3), { bevel: 0.2 });
  b.within(frame(v3(2.37, 1.12, 2.64), 0, -0.4), () => b.block(m.wood, 0, 0.05, 0, 0.36, 0.12, 0.05, shade(OAK, 5), 'x', 0.1));
  // Wasserfass auf dem Bock mit Holzrinne
  b.within(frame(v3(WATER.x, 0, WATER.z)), () => { for (const px of [-0.26, 0.26]) for (const pz of [-0.26, 0.26]) b.block(m.wood, px, 0.42, pz, 0.12, 0.84, 0.12, shade(OAK_DARK, 9700 + px * 9 + pz), 'y', 0.12); for (const pz of [-0.26, 0.26]) { b.block(m.wood, 0, 0.8, pz, 0.78, 0.1, 0.12, shade(OAK, 9705 + pz), 'x', 0.1); if (!b.far) b.beam(m.wood, v3(-0.26, 0.14, pz), v3(0.26, 0.72, pz), 0.07, 0.07, shade(OAK, 9707 + pz), { bevel: 0 }); } });
  barrel(b, m.parts, v3(WATER.x, 0.85, WATER.z), 0.98, 9710);
  const g0 = v3(WATER.x + 0.34, 0.99, WATER.z - 0.2), g1 = v3(x - 0.42, 0.82, z + 0.22);
  b.beam(m.wood, v3(WATER.x + 0.2, 1.09, WATER.z - 0.12), v3(WATER.x + 0.4, 1.09, WATER.z - 0.24), 0.05, 0.05, shade(OAK_DARK, 1), { bevel: 0.2 }); b.block(m.wood, WATER.x + 0.33, 1.15, WATER.z - 0.2, 0.03, 0.12, 0.03, shade(OAK, 2), 'y', 0.1);
  chute(M, g0, g1, 0.15, 9715, 0.1);
  b.beam(m.wood, v3(x - w - 0.03, 0.5, Z1 + 0.05), v3(x - w - 0.03, 0.9, Z1 - 0.03), 0.07, 0.07, shade(OAK_DARK, 4), { bevel: 0.1 });
}

// ── Aufzug und Lager ────────────────────────────────
function buildLift(h: Hof) {
  const { M } = h, { b, m } = M, w = (s: number) => shade(OAK, 9720 + s, 0.1), top = 6.35;
  for (const s of [-1, 1]) {
    const z = HZ + s * 0.52;
    b.block(m.stone, HX, 0.08, z, 0.34, 0.22, 0.34, pick(QUOIN, 9721 + s), 'y', 0.1);
    b.block(m.wood, HX, top / 2 + 0.1, z, 0.15, top - 0.2, 0.15, w(s), 'y', 0.12);
    // Streben zum Ofen, damit das Gerüst steht
    for (const y of [2.3, 3.95]) b.beam(m.wood, v3(HX, y, z), v3(K.x + kiln(y) * 0.9, y, HZ + s * 0.4), 0.11, 0.11, w(4 + s + y), { bevel: 0.1 });
    if (!b.far) b.beam(m.wood, v3(HX, 5.5, z), v3(HX, 5.95, HZ + s * 0.16), 0.08, 0.08, w(8 + s), { bevel: 0.1 });
    b.beam(m.wood, v3(HX + 0.02, 1.7, z), v3(HX + 0.72, 0.05, z), 0.12, 0.12, w(10 + s), { bevel: 0.12 });
  }
  b.block(m.wood, HX, 6.02, HZ, 0.17, 0.17, 1.35, w(14), 'z', 0.12);
  for (const s of [-1, 1]) b.block(m.wood, SHEAVE.x, SHEAVE.y + 0.02, HZ + s * 0.1, 0.34, 0.09, 0.05, w(16 + s), 'x', 0.1);
  b.within(frame(v3(HX + 0.06, 0, HZ), Math.PI / 2), () => shelter(M, { x0: -0.5, x1: 0.5, z0: -0.36, z1: 0.36 }, 6.02, 6.42, 0.52, 9740));
  // Schurre vom Korb in den Schlund
  chute(M, v3(HX - 0.36, TIPY - 0.24, HZ), v3(K.x + 0.72, H + 0.52, HZ), 0.62, 9750, 0.2);
  for (const s of [-1, 1]) b.beam(m.wood, v3(1.05, 3.85, HZ + s * 0.3), v3(1.1, 4.62, HZ + s * 0.3), 0.1, 0.1, w(18 + s), { bevel: 0.1 });
  for (const z of [-0.36, 0.36]) trestle(M, v3(WIND.x, 0, HZ + z), WIND.y, 0.36, 9760 + z * 9);
  // Steinkasten mit Schütte, voll Kalkstein
  b.within(frame(STORE), () => { crate(M, 1.06, 0.86, 0.86, 0.46, 9770, true); rocks(h, 0.46, 0.36, 1.3, 9775); });
  chute(M, v3(STORE.x, 0.92, STORE.z + 0.42), v3(HX, 0.66, HZ - 0.36), 0.46, 9780, 0.15);
  // Kalkstein am Boden daneben
  b.within(frame(v3(0.62, 0, -3.42)), () => rocks(h, 0.62, 0.42, 0.02, 9790, 0.3));
}
/** Loser Haufen gebrochener Kalksteine auf Höhe `y`. */
function rocks({ M }: Hof, rx: number, rz: number, y: number, seed: number, high = 0.16) {
  const { b, m } = M, n = b.far ? 5 : Math.round(rx * rz * 230);
  for (let i = 0; i < n; i++) { const s = seed + i * 5, a = hash01(s) * TAU, q = Math.sqrt(hash01(s + 1)), r = b.far ? 0.19 : 0.07 + 0.045 * hash01(s + 2); b.blob(m.stone, v3(Math.sin(a) * q * (rx - r), y + high * (1 - q * q) + r * 0.2, Math.cos(a) * q * (rz - r)), r * 1.2, r * 0.8, r, shade(LIME_ROCK[i % 4], s, 0.08), s, 0.62, 0.16, 7, 5); }
}
const windlass = (h: Hof) => {
  const { M } = h, { b, m } = M, P = (a: number, r: number, z: number) => v3(Math.sin(a) * r, Math.cos(a) * r, z);
  ropeDrum(M, DRUM, 0.42, 9800);
  b.beam(m.wood, v3(0, 0, -0.48), v3(0, 0, 0.66), 0.13, 0.13, shade(OAK_DARK, 9801), { bevel: 0.28 });
  // Haspelkreuz mit Griffen
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI; b.beam(m.wood, P(a, -0.66, 0.6), P(a, 0.66, 0.6), 0.065, 0.065, shade(OAK, 9803 + k), { up: v3(0, 0, 1), bevel: 0.2 }); for (const s of [-1, 1]) b.beam(m.wood, P(a, s * 0.62, 0.58), P(a, s * 0.62, 0.8), 0.045, 0.045, shade(OAK_LIGHT, 9806 + k + s), { bevel: 0.25 }); }
};
const basket = (h: Hof) => { const { b, m } = h.M; b.within(frame(v3(0, -BASKET.ear, 0)), () => tub(h.M, BASKET.r, BASKET.h, 9810)); for (const s of [-1, 1]) b.block(m.iron, 0, 0, s * (BASKET.r + 0.02), 0.09, 0.14, 0.05, new THREE.Color(IRON_DARK), 'y', 0.1); };
const bail = (h: Hof) => { const { b, m } = h.M, z = BASKET.r + 0.06; b.tube(m.iron, [v3(0, -0.02, -z), v3(0, 0.28, -z), v3(0, BASKET.bail, 0), v3(0, 0.28, z), v3(0, -0.02, z)], [0.022], new THREE.Color(IRONWORK), b.far ? 4 : 7); };
const ear = (t: number) => v3(HX, lift(t) + BASKET.ear, HZ);

const spec = (kit: BauKit): AntikYard => ({
  key: 'kalkofen', distance: 56,
  fires: [{ at: v3(K.x, H + 0.12, K.z), r: 0.42, h: 1.25, light: 8 }, { at: v3(K.x - 0.2, H + 0.12, K.z + 0.16), r: 0.3, h: 0.9 }, torchFlame(v3(1.02, 0, 0.72))],
  moving: [
    { name: 'korb', at: v3(0, 0, 0), build: (t, a) => basket(hofOf(kit, t, a)), move: (o, t) => { o.position.copy(ear(t)); o.rotation.z = 2.0 * tip(t); } },
    { name: 'buegel', at: v3(0, 0, 0), build: (t, a) => bail(hofOf(kit, t, a)), move: (o, t) => { o.position.copy(ear(t)); } },
    { name: 'haspel', at: WIND, build: (t, a) => windlass(hofOf(kit, t, a)), move: (o, t) => { o.rotation.z = -lift(t) / DRUM; } },
    { name: 'scheibe', at: SHEAVE, ry: Math.PI / 2, build: (t, a) => sheave(hofOf(kit, t, a).M, 0.17, 0.08, 9820), move: (o, t) => { o.rotation.x = lift(t) / 0.17; } },
    { name: 'schieber', at: v3(PAN.x + PAN.w + 0.03, PAN.y0, PAN.z), build: (t, a) => { const M = hofOf(kit, t, a).M; M.b.slab(M.m.wood, -0.03, 0.03, 0.01, PAN.y1 - PAN.y0 - 0.01, -0.145, 0.145, shade(OAK, 9825), { bev: 0.01, under: true }); M.b.block(M.m.wood, 0, PAN.y1 - PAN.y0 + 0.07, 0, 0.05, 0.16, 0.05, shade(OAK_DARK, 9826), 'y', 0.1); }, move: (o, t) => { o.position.y = 0.3 * gate(t); } },
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a), { b } = a, { m } = h.M;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xcfc0a4), 0.35 * Math.max(spot(x, z, PAN.x, PAN.z, 1.5), spot(x, z, 2.1, 2.1, 1.6))); c.lerp(new THREE.Color(0x5a4a40), 0.35 * spot(x, z, K.x, 1.0, 1.4)); return 0.9; }, 0.95);
    buildKiln(h); buildSlaking(h); buildLift(h);
    // Schutzdach für Kalkfässer und Brennholz
    const S = { x0: -3.72, x1: -2.72, z0: 0.45, z1: 1.75 };
    b.within(frame(v3((S.x0 + S.x1) / 2, 0, (S.z0 + S.z1) / 2), Math.PI / 2), () => shelter(h.M, { x0: -0.65, x1: 0.65, z0: -0.5, z1: 0.5 }, 0, 1.75, 0.62, 9830, SHINGLE));
    for (const [i, [x, z]] of [[-3.42, 1.42], [-2.98, 1.36]].entries()) barrel(b, m.parts, v3(x, 0, z), 0.78, 9840 + i);
    for (let j = 0; j < (b.far ? 1 : 6); j++) for (let i = 0; i < (b.far ? 1 : 5); i++) { if (b.far) { b.block(m.wood, -3.22, 0.4, 0.8, 0.9, 0.76, 0.5, new THREE.Color(0xa87c50), 'x', 0); continue; } b.block(m.wood, -3.22 + (hash01(i + j * 7) - 0.5) * 0.06, 0.08 + j * 0.13, 0.58 + i * 0.125, 0.86, 0.12, 0.115, shade(i % 3 ? 0xc8965e : 0x8c6440, i + j * 9, 0.16), 'x', 0.3); }
    b.within(frame(v3(K.x, 0, K.z)), () => { for (const [i, q] of [-2.25, -2.75].entries()) b.within(frame(pol(q, ST.r + 0.0, 0), q), () => climber(h, 1.15, [1.35, 2.0][i], 520, 9860 + i * 40)); });
    torchPost(h, v3(1.02, 0, 0.72), 9850);
    shovel(h.M, v3(-1.48, 1.3, 1.02), v3(-1.36, 0.02, 1.32), 9855);
    dressYard(t, R, rim, 46, 64, (x, z) => Math.hypot(x, z) < R - 0.2 && Math.hypot(x - K.x, z - K.z) > ST.r + 0.25 && !(x > PIT.x0 - 0.5 && x < PIT.x1 + 0.5 && z > PIT.z0 - 0.4 && z < PIT.z1 + 0.5) && !(x < -2.4 && z > 0.2 && z < 2.1) && !(Math.abs(x + 0.3) < 1.5 && z > 0) && !(x > 2.6 && Math.abs(z - 0.2) < 0.85) && !(x > 1.3 && z < -0.4 && z > -3.5) && Math.hypot(x - WATER.x, z - WATER.z) > 0.6);
  },
});

export const kalkofenModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const KALKOFEN_WORK: WorkSpot[] = [
  { at: [PAN.x, 3.05], face: Math.PI, job: 'löscht den gebrannten Kalk und rührt ihn', path: [[-0.4, 4.2], [PAN.x, 3.05]] },
  { at: [3.12, 0.1], face: Math.PI, job: 'dreht die Haspel des Aufzugs', path: [[4.1, 0.3], [3.12, 0.1]] },
];

/** Alles, was fließt, glüht, kocht und rutscht. */
function work(g: THREE.Group, daylight: DaylightState, anims: Anim[]) {
  const { x, z, w, d, y0 } = PAN;
  // Branntkalk rutscht glühend aus dem Maul in die Pfanne
  const hot = hotMetal(); hot.set(0.55);
  const way = [v3(x, SILL + 0.02, PORCH.z - 0.45), v3(x, SILL + 0.02, PORCH.z + 0.06), v3(x, PAN.y1 - 0.1, z - d), v3(x, y0 + 0.12, z - d + 0.35)];
  pour(g, anims, way, { n: 60, size: 0.055, tones: [0xffffff], time: 1.7, during: 4.4, width: 0.5, seed: 9860, age: (t) => cycle(t, T) - 0.8, ease: 1.25, mat: hot.mat });
  sparks(g, anims, { n: 26, at: v3(x, SILL + 0.1, PORCH.z), dir: v3(0, 0.8, 1), spread: 0.8, speed: 1.6, life: 0.7, seed: 9865, age: (t, q) => { const c = cycle(t, T); return c > 6 ? -1 : cycle(c + q * 1.3, 1.3) - 0.1; } });
  // Brocken in der Pfanne: erst rot, dann kalkweiß, sie zerfallen beim Löschen
  const heat = hotMetal(), bed = piece(g, (b) => { for (let i = 0; i < 42; i++) { const s = 9870 + i * 5, r = 0.055 + 0.04 * hash01(s); b.blob(heat.mat, v3((hash01(s + 1) - 0.5) * (w * 2 - 0.3), (1 - Math.abs(hash01(s + 1) - 0.5) * 1.6) * 0.1 * hash01(s + 4), (hash01(s + 2) - 0.5) * (d * 2 - 0.24)), r * 1.2, r * 0.8, r, shade(LIME, s, 0.08), s, 0.62, 0.16, 7, 5); } });
  heat.mat.metalness = 0; heat.mat.roughness = 0.9;
  // Brühe: Brocken und Wasser, dann Kalkmilch
  const brew = mixMaterial(0xeadfc8, 0x9aa79c, 0xe8dec8, 0.2), top = sheet([[-w, -d], [w, -d], [w, d], [-w, d]], brew.mat); g.add(top);
  const water = streamMaterial(anims, 0x7a9ea4, 1.7), wp = [v3(WATER.x + 0.42, 1.08, WATER.z - 0.25), v3(WATER.x + 0.44, 1.01, WATER.z - 0.26), v3(x - 0.42, 0.845, z + 0.22), v3(x - 0.33, 0.8, z + 0.17), v3(x - 0.28, y0 + 0.08, z + 0.14)], WL = wayLength(wp);
  g.add(ribbon(wp, 0.09, water.mat));
  // Kalkmilch in der Rinne und in der Grube
  const milk = streamMaterial(anims, 0xe2d7c0, 1.0, { streak: 0xfaf3e4, amount: 0.6, rough: 0.8 }), ML = wayLength(RUN);
  g.add(ribbon(RUN.map((p) => p.clone()), 0.2, milk.mat));
  const lime = mixMaterial(0xeadfca, 0xd8ccb4, 0xe0d5be, 0.08), pit = sheet([[PIT.x0, PIT.z0], [PIT.x1, PIT.z0], [PIT.x1, PIT.z1], [PIT.x0, PIT.z1]], lime.mat); g.add(pit);
  // Kochende Blasen
  const boil = new THREE.MeshStandardMaterial({ color: 0xeee4d0, roughness: 0.6, envMapIntensity: 0.5 }), bubbles = swarm(g, 26, (b) => b.blob(boil, v3(0, 0, 0), 1, 0.7, 1, new THREE.Color(0xffffff), 1, 1, 0, 8, 5));
  for (const e of [-0.3, 0.35]) steam(g, daylight, anims, v3(x + e, y0 + 0.4, z), (t) => cycle(t, T) - 7.2 - e, { n: 70, size: 0.95, height: 2.4, life: 2.6, during: 11 });
  // Kalkstein: aus dem Kasten in den Korb, oben in den Schlund
  pour(g, anims, [v3(STORE.x, 1.16, STORE.z + 0.36), v3(HX, 0.72, HZ - 0.4), v3(HX, 0.5, HZ - 0.12), v3(HX, 0.26, HZ)], { n: 34, size: 0.07, tones: LIME_ROCK, time: 1.2, during: 4.8, width: 0.36, seed: 9880, age: (t) => lifting(t) - 1 });
  pour(g, anims, [v3(HX - 0.34, TIPY + 0.08, HZ), v3(HX - 0.42, TIPY - 0.2, HZ), v3(K.x + 0.74, H + 0.56, HZ), v3(K.x + 0.36, H + 0.1, HZ)], { n: 34, size: 0.07, tones: LIME_ROCK, time: 1.3, during: 1.5, width: 0.44, seed: 9885, age: (t) => lifting(t) - 20.1, ease: 1.3 });
  sparks(g, anims, { n: 60, at: v3(K.x, H + 0.4, K.z), dir: v3(0, 1, 0), spread: 0.4, speed: 4.6, life: 1.3, seed: 9890, size: 0.018, age: (t, q) => lifting(t) - 21.2 - q * 2.2 });
  const cargo = piece(g, (b) => { const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); for (let i = 0; i < 20; i++) b.blob(mat, pol(i * 2.4, Math.sqrt(i / 20) * 0.21, 0.05 * (1 - i / 20)), 0.085, 0.06, 0.07, shade(LIME_ROCK[i % 4], i, 0.08), i, 0.62, 0.16, 7, 5); });
  const step = (t: number) => {
    const c = cycle(t, T), l = level(t), s = slaked(t), y = y0 + 0.012 + 0.3 * l, k = lumps(t), rough = l * (1 - smoothstep(s, 0.72, 1));
    heat.set(track(c, [[2, 0.55], [5.4, 0.45], [7.6, 0]])); bed.visible = k > 0.01; bed.position.set(x, y0 + 0.02 + 0.06 * k - 0.1 * (1 - k), z); bed.scale.setScalar(0.35 + 0.65 * k); bed.scale.x = bed.scale.z = 1;
    top.visible = l > 0.005; top.position.set(x, y, z); brew.set(s, t * 0.4);
    water.set((c - 5.6) * 1.6, (c - 12) * 1.6); if (c > 12.5 + WL) water.set(-1);
    milk.set((c - 24.7) * 0.9, (c - 34) * 0.9); if (c > 35 + ML * 1.2) milk.set(-1);
    pit.position.set(0, 0.07 + 0.24 * stock(t), 0); lime.set(track(c, [[25, 1], [28, 0.2], [44, 1]]), t * 0.05);
    for (let i = 0; i < 26; i++) { const h = hash01(9900 + i * 3), ph = ((t * (0.9 + h * 0.8) + h * 7) % 1 + 1) % 1, turn = Math.floor(t * (0.9 + h * 0.8) + h * 7) * 3 + i * 31; if (rough < 0.1) { bubbles.hide(i); continue; } bubbles.put(i, v3(x + (hash01(turn) - 0.5) * (w * 2 - 0.25), y - 0.01, z + (hash01(turn + 1) - 0.5) * (d * 2 - 0.25)), undefined, rough * (0.03 + 0.05 * h) * Math.sin(Math.min(1, ph * 1.25) * Math.PI) + 0.0001); }
    bubbles.done();
    const f = load(t), e = ear(t), q = 2.0 * tip(t), h = -BASKET.ear + 0.08 + 0.3 * f; cargo.visible = f > 0.03; cargo.position.set(e.x - Math.sin(q) * h, e.y + Math.cos(q) * h, e.z); cargo.rotation.z = q;
  };
  step(0); anims.push(step);
  // Seil: Korb – Scheibe – Haspel
  const hemp = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), r1 = cord(g, hemp, 0.02), r2 = cord(g, hemp, 0.02), rope = (t: number) => { stretch(r1, SHEAVE.clone().add(v3(-0.16, 0, 0)), ear(t).add(v3(0, BASKET.bail, 0))); };
  stretch(r2, SHEAVE.clone().add(v3(0.15, 0.06, 0)), WIND.clone().add(v3(0.12, DRUM * 0.8, 0)));
  rope(0); anims.push(rope);
}

/** Kalkofen fürs Spiel. */
export function buildKalkofen(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  kilnFire(g, kit, daylight, anims, [{ at: v3(K.x, SILL, PORCH.z - 0.3), ry: 0, w: 0.4, h: 0.85, deep: 0.95, flame: 0.75 }]);
  work(g, daylight, anims);
  addSoftSmoke(g, daylight, anims, v3(K.x, H + 1.2, K.z), { opacity: 0.4, size: 0.9, height: 3.6, tone: 0.72 });
  return g;
}
