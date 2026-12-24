// Schilflager, Ausbaustufen 2–6 (s_reedstore). Immer dasselbe Bild: eine hohe Halle, vom feuchten Boden abgehoben, vorn offen und bis oben voller Garben, davor eine Treppe.
// Im Hof trocknen Garben, und am Webrahmen wächst eine Schilfmatte. 2 Pfahlhaus unter Schilf (Unteruhldingen), 3 Halle aus Schilfbögen mit Ringbündeln auf bemaltem Sockel (Uruk),
// 4 römischer Speicher mit Säulen und luftigem Marmorsockel, 5 Zehntscheune aus Stein mit Rundtürmen, 6 Loggia auf hohem Sockel mit Laterne. Meter (Platz 4,5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { stoneWall } from './antikhof';
import * as B from './bronze';
import { daubDots, daubStripe, daubWall, flatWall, log, OCHRE as EARTH_RED, POLE, ridgeRoll, thatch } from './jungstein';
import { hash01 } from './kit';
import { torch, TORCH_H } from './krieger';
import { stoneOf } from './krieger-stufen';
import { ropeCoil, sheaf, stocked } from './lager';
import { beam4, court, ground, hollow, slope } from './lager-stufen';
import { coneRoof, corbelRing, cornice, cresset, drum, onFace, QUOIN, quoins, wall, type Box } from './mittelalter';
import { ASHLAR_TONES, balustrade, BLUE as REN_BLUE, CORNICE_H, dome, domeLantern, facade, GOLD as REN_GOLD, pilaster, rustica, starCornice, stringCourse, tone, type Bay } from './renaissance';
import { SLATE } from './stahl';
import { eachSide, polySlab, type Kits, type StageSpec, type Stages } from './stufen';
import { frame, pick, pol, range, shade, TAU, v3, type V } from './teile';
import { basket, peeled } from './urzeit';
import { loomWork, place, type Loom } from './weben';

const { lerp } = THREE.MathUtils;

const R = 4.3, ZB = -3.55, ZF = 0.35, ZC = (ZB + ZF) / 2;
/** Je Stufe: halbe Breite der Halle innen, Boden, Höhe der Wand, First innen (gleich Wand = flache Decke), Geschosse, Radius der Garben. Der Vorrat wächst sichtbar mit (Spieler, 24.12.). */
const D: Record<number, { X: number; P: number; H: number; K: number; F: number; r: number }> = {
  2: { X: 2.3, P: 0.85, H: 1.8, K: 4.6, F: 1, r: 0.23 }, 3: { X: 2.25, P: 1.0, H: 1.4, K: 4.65, F: 1, r: 0.235 }, 4: { X: 2.35, P: 1.15, H: 3.8, K: 3.8, F: 1, r: 0.245 }, 5: { X: 2.35, P: 1.2, H: 4.9, K: 4.9, F: 1, r: 0.255 }, 6: { X: 2.5, P: 1.3, H: 5.5, K: 5.5, F: 2, r: 0.31 },
};
/** Um so viel stehen Türme (5) und Ringbündel (3) höher als bei der ersten Fassung. */
const UP = 1.9;
const FULL = new THREE.Color(0xffffff), LOOM_AT = v3(2.5, 0, 2.0), LOOM_RY = 0.25, BEAM_Y = 1.78, STAIR = 0.8;
const outside = (x: number, z: number) => Math.hypot(x, z) > 3.3 && (z < -2.9 || Math.abs(x) > 3.5) && Math.hypot(x - 2.5, z - 2.6) > 1.1;
const LOOM: Loom = { w: 1.05, warp: 1.45, start: 0.3, grow: 0.6, pass: 1.7, wind: 4, roll: 0.07, heddle: 1.14, pattern: 'reed', threads: 26, yarn: 0xe8cf92 };
const loomEffect: NonNullable<StageSpec['effects']> = (g, _d, anims) => { const o = new THREE.Group(); place(o, frame(v3(LOOM_AT.x, BEAM_Y, LOOM_AT.z), LOOM_RY)); g.add(o); loomWork(o, anims, LOOM); };

// ── Ware ────────────────────────────────────────────

/** Halbe Breite des Innenraums in der Höhe `y` über dem Boden. */
function halfAt(n: number, y: number) {
  const { X, H, K } = D[n]; if (y <= H) return X; if (K <= H) return 0;
  return n === 3 ? X * Math.sqrt(Math.max(0, 1 - Math.pow((y - H) / (K - H), 2))) : (X * (K - y)) / (K - H);
}
const STOOKS: Array<[V, number, number, number]> = [[v3(-2.75, 0, 1.75), 4, 1.75, 5], [v3(-3.45, 0, -0.35), 3, 1.65, 7], [v3(3.45, 0, -0.55), 3, 1.6, 9], [v3(-3.4, 0, -1.75), 3, 1.6, 11], [v3(3.4, 0, -1.9), 3, 1.65, 13]];
const stock = (n: number) => (k: Kits, fill: number) => {
  const { t, b, far } = k, { P, H, K, F } = D[n], r = D[n].r * (far && n > 3 ? 1.35 : 1), top = Math.max(H, K) / F, step = r * 1.8, spots: V[] = [];
  for (let f = 0; f < F; f++) for (let j = 0; ; j++) { const y = r + 0.04 + j * step + f * top; if (y - f * top + r > top - (F > 1 && !f ? 0.24 : 0.1)) break; const half = Math.min(halfAt(n, y - r * 0.5), halfAt(n, y + r * 0.8)) - r - 0.14; if (half < -0.05) break; const c = Math.max(1, Math.floor((Math.max(0, half) * 2) / (r * 2)) + 1 - (K <= H ? j % 2 : 0)); for (let i = 0; i < c; i++) spots.push(v3(c === 1 ? 0 : lerp(-half, half, (i + (K <= H ? (j % 2) * 0.5 : 0)) / (K <= H ? c - 1 + (j % 2) : c - 1)), P + y, ZF - 0.32)); }
  spots.slice(0, stocked(spots.length, fill)).forEach((p, i) => { const s = 12200 + i * 13; b.within(frame(p.add(v3(0, 0, hash01(s) * 0.14)), (hash01(s + 1) - 0.5) * 0.04, -Math.PI / 2), () => sheaf(t, 3.1, r * (0.98 + hash01(s + 2) * 0.06), s, { cut: true, blades: 6, ties: far ? [] : [0.09], lean: true, ends: 44 })); });
  for (const [at, m, h, seed] of STOOKS.slice(0, stocked(STOOKS.length, fill))) {
    for (let i = 0; i < m; i++) { const a = (i / m) * TAU + seed; b.within(frame(pol(a, 0.29, n > 3 ? 0.06 : 0.01).add(at), a, -0.17), () => sheaf(t, h * (0.95 + hash01(seed + i) * 0.1), 0.2, seed * 10 + i * 17, { plume: true, heads: 5, blades: 26 })); }
    t.coil(at.clone().setY(h * 0.62), v3(0, 1, 0), 0.31, 3, 0.02, seed);
  }
};

// ── Gemeinsames ─────────────────────────────────────

/** Webrahmen: das Holz bleibt Holz, Farbe und Beschläge wechseln mit der Stufe. Matte und Schnüre bewegt `loomEffect`. */
function loomFrame(k: Kits, n: number) {
  const { b, t, x, a, M, S, far } = k, c = (s: number) => shade([0, 0, 0xc49a6a, B.RED, A.OAK, 0x8f6440, 0x7a4a34][n], s, 0.05), y = n > 3 ? 0.05 : 0, met = n === 3 ? a.m.bronze : n === 6 ? S.r.brass : M.m.iron, mc = new THREE.Color([0, 0, 0, B.BRONZE, 0xc98d4c, 0x6d757d, REN_GOLD][n]), X = 0.72;
  b.within(frame(LOOM_AT, LOOM_RY), () => {
    for (const s of [-1, 1]) {
      if (n === 2) { t.log(v3(s * X, -0.03, -0.2), v3(s * X, 2.12, -0.2), 0.065, 0.055, { mat: t.m.wood, tint: peeled(810 + s), seed: 810 + s, seg: 9, rings: 4 }); t.log(v3(s * X, 1.25, -0.24), v3(s * X, 0, -0.85), 0.045, 0.04, { mat: t.m.wood, tint: peeled(813 + s), seed: 813 + s, seg: 8, rings: 2 }); t.coil(v3(s * X, BEAM_Y, -0.12), v3(0, 0, 1), 0.08, 3, 0.016, 815 + s); }
      else { b.block(x.m.wood, s * X, y + 1.06, -0.2, 0.11, 2.12, 0.11, c(s), 'y', 0.12); b.beam(x.m.wood, v3(s * X, y + 0.05, 0.42), v3(s * X, y + 0.05, -0.85), 0.12, 0.1, c(s + 4), { bevel: 0.15 }); b.beam(x.m.wood, v3(s * X, 1.2, -0.24), v3(s * X, y + 0.08, -0.8), 0.07, 0.07, c(s + 6), { bevel: 0.15 }); if (!far) for (const q of [0.24, 1.5]) b.block(met, s * X, y + q, -0.2, 0.13, 0.06, 0.13, mc, 'y', 0.05); b.blob(met, v3(s * X, y + 2.18, -0.2), 0.07, 0.07, 0.07, mc, 1, 1, 0, 10, 6); }
      // Gabeln für den Litzenstab
      b.beam(x.m.wood, v3(s * (X - 0.02), BEAM_Y - LOOM.heddle, -0.16), v3(s * (X - 0.02), BEAM_Y - LOOM.heddle + 0.02, 0.1), 0.045, 0.045, c(s + 9), { bevel: 0.2 });
    }
    b.within(frame(v3(0, BEAM_Y, -LOOM.roll), 0, 0, Math.PI / 2), () => { b.lathe(x.m.wood, [[0.001, -0.92], [0.05, -0.92], [0.05, 0.92], [0.001, 0.92]], far ? 7 : 12, () => c(12)); if (n > 2) for (const s of [-1, 1]) b.lathe(met, [[0.052, s * 0.82 - 0.03], [0.09, s * 0.82], [0.052, s * 0.82 + 0.03]], far ? 7 : 14, () => mc); });
    b.within(frame(v3(0, BEAM_Y - LOOM.warp, -0.03), 0, 0, Math.PI / 2), () => b.lathe(x.m.wood, [[0.001, -0.84], [0.045, -0.84], [0.045, 0.84], [0.001, 0.84]], far ? 7 : 12, () => c(14))); for (const s of [-1, 1]) b.beam(x.m.wood, v3(s * X, BEAM_Y - LOOM.warp - 0.03, -0.2), v3(s * X, BEAM_Y - LOOM.warp - 0.03, 0.02), 0.06, 0.06, c(s + 16), { bevel: 0.2 });
    b.block(x.m.wood, 0, BEAM_Y - LOOM.heddle, 0.05, 1.42, 0.035, 0.035, c(20), 'x', 0.3);
  });
  // Korb mit Schnur, Garbe zum Binden auf zwei Hölzern
  b.within(frame(v3(1.5, y, 2.35)), () => basket(t, 0.22, 0.3, 820, false)); ropeCoil(t, v3(-0.98, y + 0.01, 2.5), 0.18, 4, 822);
  for (const s of [-1, 1]) t.log(v3(-1.6 + s * 0.42 - 0.12, y + 0.06, 1.72 - s * 0.14), v3(-1.6 + s * 0.42 + 0.12, y + 0.06, 2.24 - s * 0.14), 0.06, 0.055, { mat: t.m.wood, tint: peeled(824 + s), seed: 824 + s, seg: 8, rings: 2 });
  b.within(frame(v3(-2.35, y + 0.31, 2.18), 0.27, 0, -Math.PI / 2), () => sheaf(t, 1.75, 0.19, 12700, { plume: true, cut: true, heads: 3, blades: 40 }));
}
/** Treppe vor dem Eingang bis zur Höhe `P`, Vorderkante der Halle bei `z0`. */
function stairs(k: Kits, n: number, z0: number, W = STAIR) {
  const { b, x, S, M, a, far } = k, { P } = D[n], N = Math.round(P / 0.2), { mat, c } = stoneOf(k, n), y0 = n > 3 ? 0.05 : 0, h = (P - y0) / N, run = 0.25;
  if (n === 2) { for (let i = 0; i < N; i++) x.b.block(x.m.wood, 0, P - (i + 0.5) * h - 0.1, z0 + (i + 0.5) * run, W * 1.7, 0.09, 0.27, shade(POLE, i, 0.08), 'x', 0.15); for (const s of [-1, 1]) b.beam(x.m.wood, v3(s * W * 0.82, P - 0.12, z0), v3(s * W * 0.82, 0.02, z0 + N * run + 0.05), 0.12, 0.2, shade(POLE, s, 0.05), { bevel: 0.15 }); return; }
  for (let i = 0; i < N; i++) b.slab(mat, -W, W, 0, P - i * h - 0.001, z0 + i * run - 0.02, z0 + (i + 1) * run, n === 3 && i % 2 ? new THREE.Color(B.CREAM) : c(830 + i), { bev: 0.02 });
  for (const s of [-1, 1]) {
    const z1 = z0 + N * run; b.slab(mat, s * (W + 0.14) - 0.14, s * (W + 0.14) + 0.14, 0, P + 0.12, z0 - 0.02, z0 + 0.52, c(840 + s), { bev: 0.03 }); b.slab(mat, s * (W + 0.14) - 0.14, s * (W + 0.14) + 0.14, 0, P * 0.55, z0 + 0.5, z1 + 0.05, c(842 + s), { bev: 0.03 });
    b.within(frame(v3(s * (W + 0.14), P * 0.55, z1 - 0.18)), () => { if (n === 6) { b.lathe(S.m.stone, [[0.13, 0], [0.13, 0.05], [0.06, 0.1], [0.001, 0.11]], far ? 6 : 12, () => tone(0xf8e8c4)); b.blob(S.r.brass, v3(0, 0.22, 0), 0.13, 0.13, 0.13, tone(REN_GOLD), 1, 1, 0, 12, 8); } else if (n > 3) b.lathe(n === 4 ? a.m.gold : M.m.stone, [[0.11, 0], [0.05, 0.06], [0.15, 0.24], [0.17, 0.32], [0.1, 0.36], [0.001, 0.34]], far ? 7 : 14, () => (n === 4 ? new THREE.Color(A.GOLD) : c(5))); });
  }
}
/** Zeichen des Lagers: Garbe mit Rohrkolben, dahinter ab Stufe 3 eine Scheibe mit Goldrand; Blick nach +Z, `r` = Radius der Scheibe. */
function emblem(k: Kits, n: number, r: number) {
  const { b, t, a, S, M, far } = k;
  if (n > 2) b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { const m = n === 6 ? S.r.brass : n === 3 ? a.m.bronze : M.m.gold, c = new THREE.Color(n === 6 ? REN_GOLD : n === 3 ? B.BRONZE : 0xe8b545); b.lathe(m, [[r * 0.9, 0.06], [r * 0.92, 0.1], [r * 1.05, 0.1], [r * 1.1, 0]], far ? 14 : 30, () => c); b.lathe(a.bronze.plaster, [[r * 0.91, 0.05], [0.001, 0.055]], far ? 14 : 30, () => new THREE.Color([0, 0, 0, B.BLUE, 0xb03a2c, 0x2f5f9e, REN_BLUE][n])); if (n === 3) b.lathe(a.bronze.plaster, [[0.001, -0.02], [r * 1.05, 0]], far ? 14 : 30, () => new THREE.Color(B.RED)); });
  b.within(frame(v3(0, -r * 0.82, r * 0.24 + 0.05), 0.4), () => sheaf(t, r * 1.75, r * 0.24, 12800, { plume: true, heads: 5, blades: 30 }));
}
/** Innenraum unter einem Giebeldach. */
function barnInside(k: Kits, n: number, mat: THREE.Material, c: number, roof: number) {
  const { b, x } = k, { X, P, H, K } = D[n], z0 = ZB + 0.24, z1 = ZF - 0.02, w = new THREE.Color(c), y = P + H, p = P + K;
  b.quad(mat, v3(-X, P, z0), v3(X, P, z0), v3(X, y, z0), v3(-X, y, z0), w, 2.4, [0, 0], [0.8, 0.7]); b.tri(mat, v3(-X, y, z0), v3(X, y, z0), v3(0, p, z0), w.clone().multiplyScalar(0.72), 2.4);
  for (const s of [-1, 1]) { const q = [v3(s * X, P, s > 0 ? z0 : z1), v3(s * X, P, s > 0 ? z1 : z0), v3(s * X, y, s > 0 ? z1 : z0), v3(s * X, y, s > 0 ? z0 : z1)] as const; b.quad(mat, ...q, w, 2.4, [0, 0], [0.86, 0.72]); const e = [v3(s * X, y, s > 0 ? z0 : z1), v3(s * X, y, s > 0 ? z1 : z0), v3(0, p, s > 0 ? z1 : z0), v3(0, p, s > 0 ? z0 : z1)] as const; b.quad(x.m.straw, ...e, new THREE.Color(roof), 1, [0, 0], [0.72, 0.6]); }
  b.quad(x.m.wood, v3(-X, P + 0.012, z1), v3(X, P + 0.012, z1), v3(X, P + 0.012, z0), v3(-X, P + 0.012, z0), new THREE.Color(0xcfa878), 1.1, [0, 0], [0.95, 0.72]);
}

// ── Stufe 2: Pfahlhaus ──────────────────────────────
function pilehouse(k: Kits) {
  const { t, x, b, far } = k, m = x.m, { X, P, H, K } = D[2], y = P + H, XO = X + 0.14, zf = 1.0, pk = P + K + 0.12, W = 3.05, ey = 2.3;
  ground(k, R, outside, 70);
  // Pfähle, Plattform aus Bohlen, Geländer
  for (const z of [-3.35, -1.95, -0.55, 0.85]) for (const px of [-2.3, -0.78, 0.78, 2.3]) t.log(v3(px, -0.05, z), v3(px, P - 0.16, z), 0.12, 0.11, { mat: z % 2 ? t.m.wood : t.m.bark, tint: peeled(850 + px * 3 + z), seed: 850 + Math.round(px * 7 + z * 3), seg: 10, rings: 3, ground: true });
  for (const px of [-2.3, -0.78, 0.78, 2.3]) log(x, v3(px, P - 0.15, ZB - 0.18), v3(px, P - 0.15, zf + 0.05), 0.1, 0.095, POLE, 870 + px, 0, 'both');
  const N = far ? 9 : 26; for (let i = 0; i < N; i++) b.block(m.wood, 0, P - 0.04, lerp(ZB - 0.1, zf - 0.05, i / (N - 1)), X * 2 + 0.62 + hash01(i) * 0.08, 0.075, (zf - ZB) / N * 0.96, shade(0xd9ac74, i, 0.12), 'x', 0.1);
  for (const s of [-1, 1]) { for (const px of [0.98, 1.7, 2.42]) t.log(v3(s * px, P - 0.1, zf - 0.08), v3(s * px, P + 0.86, zf - 0.08), 0.055, 0.045, { mat: t.m.wood, tint: peeled(880 + px * 9 + s), seed: 880 + Math.round(px * 9 + s), seg: 8, rings: 2 }); for (const q of [0.42, 0.8]) log(x, v3(s * 0.9, P + q, zf - 0.08), v3(s * 2.52, P + q, zf - 0.08), 0.042, 0.04, POLE, 890 + s + q * 5, 0, 'both'); if (!far) for (let i = 0; i < 4; i++) { const p0 = lerp(0.98, 2.24, i / 4), p1 = p0 + 0.33; log(x, v3(s * p0, P + (i % 2 ? 0.8 : 0.42), zf - 0.05), v3(s * p1, P + (i % 2 ? 0.42 : 0.8), zf - 0.05), 0.026, 0.024, 0xd29a5e, 895 + i, 0, 'both'); } }
  // Lehmwände, rot bemalt
  for (const s of [-1, 1]) { const at = s > 0 ? flatWall(v3(XO, P, ZF), v3(XO, P, ZB)) : flatWall(v3(-XO, P, ZB), v3(-XO, P, ZF)), L = ZF - ZB; daubWall(x, at, { s0: 0, s1: L, top: H + 0.25, seed: 900 + s, tint: 0xfbe2b4, cell: 0.34, posts: 1.3, footless: true, dado: [0.3, EARTH_RED] }); if (!far) { daubStripe(x, at, 0.25, L - 0.25, 0.82, 0.07, EARTH_RED, () => false, 0.1, 0.34); daubDots(x, at, 0.3, L - 0.3, 0.55, 0.04, 0.24, 0x7a4a2e); } }
  const slopeY = (px: number) => lerp(pk, ey, Math.abs(px) / W) - 0.16; daubWall(x, flatWall(v3(XO, P, ZB), v3(-XO, P, ZB)), { s0: 0, s1: XO * 2, top: (s) => slopeY(XO - s) - P, seed: 905, tint: 0xfbe2b4, cell: 0.36, footless: true, dado: [0.3, EARTH_RED] });
  barnInside(k, 2, m.daub, 0xf0cc96, 0xe6c88a);
  // Vordere Pfosten, Riegel und gekreuzte Giebelhölzer mit geschnitzten Enden
  for (const s of [-1, 1]) { t.log(v3(s * (X + 0.02), P - 0.1, ZF + 0.05), v3(s * (X + 0.02), y + 0.12, ZF + 0.05), 0.14, 0.12, { mat: t.m.wood, tint: shade(0xe6b67c, s), seed: 910 + s, seg: 13, rings: 7, stops: far ? [] : [0.5, 0.51, 0.7, 0.71], paint: (q) => (q > 0.505 && q < 0.705 ? new THREE.Color(EARTH_RED) : null) }); }
  for (const z of [ZF + 0.24, ZB - 0.2]) for (const s of [-1, 1]) { const f = v3(s * (W - 0.15), ey - 0.02, z + s * 0.05), e = v3(-s * 0.42, pk + 0.62, z + s * 0.05); log(x, f, e, 0.095, 0.08, shade(POLE, 915 + s).getHex(), 915 + s, 0.01, 'both'); if (!far && z > 0) b.blob(m.wood, e.clone().add(v3(-s * 0.03, 0.06, 0)), 0.13, 0.15, 0.08, new THREE.Color(EARTH_RED), 1, 1, 0, 10, 7); }
  log(x, v3(-1.72, P + 2.95, ZF + 0.12), v3(1.72, P + 2.95, ZF + 0.12), 0.08, 0.075, POLE, 920, 0.01, 'both');
  for (const s of [-1, 1]) { const S = ZF + 0.55 - ZB + 0.45; thatch(x, (u, q) => v3(s * W * (1 - q), lerp(ey, pk, q) - 0.16 * Math.sin(q * Math.PI), s > 0 ? ZF + 0.55 - u : ZB - 0.45 + u), { S, closed: false, courses: 8, run: 4.4, thick: 0.24, seed: 930 + s, density: 0.2, cell: 0.36 }); }
  ridgeRoll(x, (q) => v3(0, pk + 0.12, lerp(ZB - 0.5, ZF + 0.62, q)), v3(1, 0, 0), 0.21, 5, 935);
  b.within(frame(v3(0, P + 3.45, ZF + 0.22)), () => emblem(k, 2, 0.42));
  stairs(k, 2, zf - 0.02); loomFrame(k, 2); for (const s of [-1, 1]) torch(t, v3(s * 1.25, 0, 2.0 + (s > 0 ? -0.55 : -0.45)), 1980 + s * 5);
}

// ── Stufe 3: Schilfhalle auf bemaltem Sockel ────────
const vault = (u: number, w: number, h: number, y: number, z: number) => v3(Math.cos(u) * w, y + Math.sin(u) * h, z);
/** Ringbündel, das Zeichen der Göttin Inanna: Säule aus Schilf mit eingerolltem Kopf. */
function ringPost(k: Kits, at: V, h: number, s: number, seed: number) {
  const { b, t, a, far } = k, st = t.m.straw, tint = (i: number) => shade(0xf2d68c, seed + i, 0.1), bands: Array<[number, number]> = [[0.2, B.RED], [0.45, B.BRONZE], [0.7, B.BLUE], [0.93, B.BRONZE]];
  b.within(frame(at), () => {
    b.lathe(st, [[0.2, 0], [0.19, h * 0.5], [0.16, h]], far ? 8 : 18, (q) => tint(Math.floor(q * 5)), 0.5); b.lathe(a.bronze.plaster, [[0.3, 0], [0.3, 0.16], [0.21, 0.2]], far ? 8 : 18, () => new THREE.Color(B.RED));
    for (const [q, c] of bands) b.lathe(c === B.BRONZE ? a.m.bronze : a.bronze.wood, [[0.18, q * h - 0.07], [0.235, q * h - 0.06], [0.235, q * h + 0.06], [0.18, q * h + 0.07]], far ? 8 : 18, () => new THREE.Color(c));
    // Ring oben, nach außen eingerollt, mit rotem Band
    const ring = range(0, 1, far ? 7 : 18).map((q) => { const e = -Math.PI / 2 + q * TAU * 1.02, r = 0.38; return v3(s * (0.16 + Math.sin(e + Math.PI / 2) * r), h + 0.34 - Math.cos(e + Math.PI / 2) * r, 0); });
    b.tube(st, ring, [0.15, 0.13, 0.12], tint(9), far ? 5 : 9); if (!far) for (const q of [0.25, 0.5, 0.75]) { const e = q * TAU; b.within(frame(v3(s * (0.16 + Math.sin(e) * 0.38), h + 0.34 - Math.cos(e) * 0.38, 0), 0, 0, s * e + Math.PI / 2), () => b.lathe(a.m.bronze, [[0.125, -0.05], [0.155, -0.04], [0.155, 0.04], [0.125, 0.05]], 12, () => new THREE.Color(B.BRONZE))); }
  });
}
function reedhall(k: Kits) {
  const { a, t, x, b, far } = k, m = a.bronze, { X, P, H, K } = D[3], W = X + 0.24, top = K - H + 0.26, y = P + H, L = ZF - ZB, st = t.m.straw, col = (c: number) => new THREE.Color(c);
  ground(k, R, outside, 55);
  // Sockel mit Pfeilern und Stiftmosaik
  const q: B.Body = { x0: -W - 0.22, x1: W + 0.22, z0: ZB - 0.2, z1: ZF + 0.5, top: P };
  for (const side of ['front', 'left', 'right', 'back'] as const) B.onSide(b, q, side, (w) => { B.plasterWall(b, m, w, P, [], 940 + w); B.orthostats(b, m, w, 0.3, 942); const n = Math.round(w / 0.62); for (let i = 0; i <= n; i++) { const px = -w / 2 + 0.13 + ((w - 0.26) * i) / n; if (side === 'front' && Math.abs(px) < STAIR + 0.2) continue; b.slab(m.plaster, px - 0.12, px + 0.12, 0, P - 0.1, -0.02, 0.09, col(i % 2 ? B.CREAM : 0xe8b56a), { bev: 0.03 }); } if (!far) for (let i = 0; i < Math.round(w / 0.16); i++) for (let j = 0; j < 2; j++) { const px = -w / 2 + 0.1 + i * 0.16 + j * 0.08; if (px > w / 2 - 0.08 || (side === 'front' && Math.abs(px) < STAIR + 0.45)) continue; b.within(frame(v3(px, P - 0.32 - j * 0.09, 0.0), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.036, 0], [0.034, 0.018], [0.001, 0.024]], 6, () => col([B.RED, B.BLACK, 0xf6ead0][(i + j) % 3]))); } }, 0);
  b.slab(m.stone, q.x0 - 0.06, q.x1 + 0.06, P - 0.12, P, q.z0 - 0.06, q.z1 + 0.06, col(B.LIMESTONE), { bev: 0.03, under: true });
  // Niedrige Wände, bemalt
  for (const s of [-1, 1]) b.within(frame(v3(s * W, P, ZC), (s * Math.PI) / 2), () => { B.plasterWall(b, m, L, H + 0.02, [], 950 + s, 0xfbe6bc); B.stripe(b, m, L, 0.14, 0.16, B.RED); B.stripe(b, m, L, H - 0.2, 0.12, B.BLUE); }); b.within(frame(v3(0, P, ZB), Math.PI), () => { B.plasterWall(b, m, W * 2, H + 0.02, [], 953, 0xfbe6bc); B.stripe(b, m, W * 2, 0.14, 0.16, B.RED); B.stripe(b, m, W * 2, H - 0.2, 0.12, B.BLUE); });
  // Schilfdach als Gewölbe, außen in Lagen, innen Matten; Rückwand als geflochtenes Gitter
  for (const s of [-1, 1]) thatch(x, (u, e) => { const A0 = (e * Math.PI) / 2, p = vault(s > 0 ? A0 : Math.PI - A0, W + 0.12, top + 0.06, y - 0.06, 0); return p.setZ(s > 0 ? ZF - u : ZB + u); }, { S: L, closed: false, courses: 6, run: 5.0, thick: 0.13, seed: 960 + s, density: 0.18, cell: 0.4 });
  const us = range(0, Math.PI, far ? 8 : 18); b.grid(st, us, [ZB + 0.2, ZF], (u, z) => ({ p: vault(u, X, K - H, y, z), uv: [u * 3, z], c: shade(0xe2c078, Math.floor(u * 6), 0.1), s: 0.72 }));
  for (const [z, d] of [[ZB - 0.02, -1], [ZB + 0.2, 1]] as const) for (let i = 0; i < us.length - 1; i++) { const w = d < 0 ? W : X, h = d < 0 ? top : K - H, p = vault(us[i], w, h, y, z), e = vault(us[i + 1], w, h, y, z), c0 = v3(0, y, z); b.tri(st, ...((d > 0 ? [c0, p, e] : [c0, e, p]) as [V, V, V]), shade(0xecd08c, i, 0.08), 0.6); }
  b.quad(st, v3(-X, P, ZB + 0.21), v3(X, P, ZB + 0.21), v3(X, y, ZB + 0.21), v3(-X, y, ZB + 0.21), col(0xe2c078), 0.6, [0, 0], [0.8, 0.8]); for (const s of [-1, 1]) b.quad(m.plaster, v3(s * X, P, s > 0 ? ZB : ZF), v3(s * X, P, s > 0 ? ZF : ZB), v3(s * X, y, s > 0 ? ZF : ZB), v3(s * X, y, s > 0 ? ZB : ZF), col(0xf4dcb2), 2.4, [0, 0], [0.86, 0.72]); b.quad(x.m.wood, v3(-X, P + 0.012, ZF), v3(X, P + 0.012, ZF), v3(X, P + 0.012, ZB + 0.2), v3(-X, P + 0.012, ZB + 0.2), col(0xcfa878), 1.1, [0, 0], [0.95, 0.72]);
  // Bögen aus dicken Schilfbündeln mit roten und blauen Bändern, vorn der größte
  const arches: Array<[number, number]> = [[ZF + 0.04, 0.24], ...range(1, 5, far ? 2 : 4).map((i): [number, number] => [lerp(ZF, ZB, i / 5), 0.13]), [ZB - 0.02, 0.17]];
  for (const [j, [z, r]] of arches.entries()) { const g = r > 0.2 ? 0.02 : 0.16, P0 = (u: number) => vault(u, W + g, top + g, y - 0.05, z); b.tube(st, [v3(W + g, P, z), ...range(0, Math.PI, far ? 7 : 22).map(P0), v3(-W - g, P, z)], [r], shade(0xf6da94, j, 0.05), far ? 5 : 10); for (const [i, e] of range(0.06, 0.94, r > 0.2 ? 10 : 6).entries()) { const u = e * Math.PI, p = P0(u), d = P0(u + 0.02).sub(p).normalize(), h = d.clone().multiplyScalar(0.075); if (far && r < 0.2) continue; b.tube(r > 0.2 && i % 2 ? a.m.bronze : a.bronze.wood, [p.clone().sub(h), p.clone().add(h)], [r * 1.13], col(r > 0.2 ? (i % 2 ? B.BRONZE : i % 4 ? B.BLUE : B.RED) : i % 2 ? B.BLUE : B.RED), far ? 5 : 11); } }
  ridgeRoll(x, (e) => v3(0, y + top + 0.2, lerp(ZB - 0.05, ZF - 0.2, e)), v3(1, 0, 0), 0.17, 3, 970);
  for (const s of [-1, 1]) for (const [i, px] of [W + 0.02, STAIR + 0.24].entries()) ringPost(k, v3(s * px, P, ZF + (i ? 0.3 : 0.36)), i ? 2.3 : 4.6, s, 975 + i * 3 + s);
  b.within(frame(v3(0, y + top + 0.5, ZF - 0.02)), () => emblem(k, 3, 0.5)); 
  stairs(k, 3, ZF + 0.48); loomFrame(k, 3); for (const s of [-1, 1]) B.brazier(b, m, v3(s * 1.36, 0, 1.45));
}

// ── Stufe 4: Speicher mit Säulen ────────────────────
const CLAY = [0xd9704a, 0xc85f3c, 0xe28258, 0xbf5636];
const paved = (x: number, z: number) => !(Math.abs(x) < 3 && z < 0.95 && z > -3.9);
function horreum(k: Kits) {
  const { a, b, far } = k, { m } = a, { X, P, H } = D[4], W = X + 0.3, zp = ZF + 0.42, y = P + H, yt = y + 0.6, rise = 1.5, zc = (ZB + zp) / 2, d = (zp - ZB) / 2;
  ground(k, R, outside, 30); court(k, 4, 4.1, 0.72, paved, [[-1.2, 1.2]]);
  // Luftiger Sockel mit Gittern, damit das Schilf trocken bleibt
  const q: Box = { x0: -W - 0.3, x1: W + 0.3, z0: ZB - 0.28, z1: zp + 0.3 }; b.slab(m.marble, q.x0 - 0.12, q.x1 + 0.12, 0, 0.16, q.z0 - 0.12, q.z1 + 0.12, A.marble(980), { bev: 0.03 });
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, 0.16, (w) => stoneWall(a, w, P - 0.32, f === 'front' ? [-1, 1].map((s) => ({ x: s * 1.85, y: 0.18, w: 0.6, h: 0.42 })) : range(-1, 1, 2).map((s) => ({ x: s * w * 0.31, y: 0.18, w: 0.6, h: 0.42 })), 982 + w)); b.slab(m.marble, q.x0 - 0.06, q.x1 + 0.06, P - 0.18, P, q.z0 - 0.06, q.z1 + 0.06, A.marble(985), { bev: 0.03, under: true });
  for (const s of [-1, 1]) b.within(frame(v3(s * W, P, ZC), (s * Math.PI) / 2), () => { stoneWall(a, ZF - ZB, H, [-1.1, 0, 1.1].map((px) => ({ x: px, y: 1.5, w: 0.5, h: 0.8 })), 986 + s); }); b.within(frame(v3(0, P, ZB), Math.PI), () => stoneWall(a, W * 2, H, [{ x: -1.2, y: 1.5, w: 0.6, h: 0.8 }, { x: 1.2, y: 1.5, w: 0.6, h: 0.8 }], 990));
  for (const s of [-1, 1]) b.slab(m.marble, s * (W - 0.18) - 0.165, s * (W - 0.18) + 0.165, P, y, ZF - 0.3, ZF + 0.02, A.marble(992 + s), { bev: 0.02 });
  hollow(k, { x0: -X, x1: X, y0: P + 0.012, y1: y - 0.01, z0: ZB + 0.24, z1: ZF - 0.02 }, m.ashlar, 0xf6e8cc);
  for (const px of [-W + 0.1, -0.98, 0.98, W - 0.1]) A.column(b, m, px, zp - 0.02, P, H, 0.2, 995 + px * 3, 18);
  // Gebälk, Giebel, Ziegeldach
  const g: Box = { x0: -W - 0.02, x1: W + 0.02, z0: ZB - 0.02, z1: zp + 0.14 }; for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, g, f, y, (w) => beam4(k, w, 1000 + w)); b.quad(m.marble, v3(-W, y + 0.02, ZF), v3(W, y + 0.02, ZF), v3(W, y + 0.02, zp), v3(-W, y + 0.02, zp), A.marble(5), 1.6, [0, 0], [0.75, 0.75]);
  const E = W + 0.34, D2 = d + 0.34; for (const s of [-1, 1]) { slope(k, m.clay, [v3(s * E, yt, zc + s * D2), v3(s * E, yt, zc - s * D2), v3(0, yt + rise, zc - s * D2), v3(0, yt + rise, zc + s * D2)], CLAY, 1010 + s * 7, 0.28, 0.3, true); b.within(frame(v3(0, yt, s > 0 ? g.z1 : g.z0), s > 0 ? 0 : Math.PI), () => { b.tri(m.marble, v3(-W - 0.1, 0, 0.0), v3(W + 0.1, 0, 0.0), v3(0, rise - 0.1, 0.0), new THREE.Color(A.BLUE)); for (const e of [-1, 1]) b.beam(m.marble, v3(e * E, -0.03, 0.1), v3(0, rise + 0.02, 0.1), 0.34, 0.15, A.marble(e + 9), { up: v3(e * 0.4, 0.9, 0), bevel: 0.1 }); if (s > 0) { b.within(frame(v3(0, 0.6, 0.03)), () => emblem(k, 4, 0.46)); for (const e of [-1, 1]) for (const [px, r] of [[0.85, 0.2], [1.4, 0.14]]) b.within(frame(v3(e * px, 0.32, 0.01), 0, Math.PI / 2), () => b.lathe(m.gold, [[r, 0], [r * 0.95, 0.03], [r * 0.5, 0.025], [0.001, 0.06]], far ? 7 : 16, () => new THREE.Color(A.GOLD))); } }); }
  b.beam(m.clay, v3(0, yt + rise + 0.06, zc - D2), v3(0, yt + rise + 0.06, zc + D2), 0.2, 0.14, new THREE.Color(0xc25a38), { bevel: 0.25 });
  for (const s of [-1, 0, 1]) { const at = v3(s * (E - 0.05), yt + (s ? 0.12 : rise + 0.14), zc + D2 - 0.14); b.within(frame(at), () => { for (let i = -2; i <= 2; i++) b.within(frame(v3(0, 0, 0), 0, 0, -i * 0.36), () => b.blob(m.gold, v3(0, 0.22, 0), 0.055, 0.2 - Math.abs(i) * 0.02, 0.04, new THREE.Color(A.GOLD), 1, 1, 0, 8, 6)); b.blob(m.gold, v3(0, 0.02, 0), 0.12, 0.08, 0.08, new THREE.Color(A.GOLD), 1, 1, 0, 8, 6); }); }
  stairs(k, 4, q.z1 + 0.04); loomFrame(k, 4); for (const s of [-1, 1]) A.lampStand(b, m, v3(s * 1.36, 0.05, 1.75), 1.15);
}

// ── Stufe 5: Zehntscheune ───────────────────────────
const TX = 2.72, TZ = ZF + 0.02, TR = 0.5;
function tithe(k: Kits) {
  const { b, M, far } = k, { m } = M, { X, P, H } = D[5], W = X + 0.36, y1 = P + H + 0.35, rise = 3.35, stone = (s: number) => pick(QUOIN, s), d = (ZF - ZB) / 2, q: Box = { x0: -W, x1: W, z0: ZB, z1: ZF };
  ground(k, R, outside, 30); court(k, 5, 4.1, 0.62, paved, [[-1.2, 1.2]]);
  const g: Box = { x0: -W - 0.2, x1: W + 0.2, z0: ZB - 0.2, z1: ZF + 0.6 }; for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, g, f, 0, (w) => wall(M, w, P - 0.14, (f === 'front' ? [-1, 1].map((s) => s * 1.9) : range(-1, 1, 2).map((s) => s * w * 0.3)).map((px) => ({ x: px, y: 0.42, w: 0.36, h: 0.44, kind: 'window' as const, arch: 'round' as const })), 1030 + w)); b.slab(m.stone, g.x0 - 0.07, g.x1 + 0.07, P - 0.15, P - 0.012, g.z0 - 0.07, g.z1 + 0.07, stone(1035), { bev: 0.04, under: true });
  // Großes Scheunentor mit offenen Flügeln
  onFace(b, q, 'front', P, (w) => wall(M, w, y1 - P, [{ x: 0, y: 0, w: 4.0, h: 4.85, arch: 'round', kind: 'open', T: 0.42 }], 1040, { dry: true }));
  onFace(b, q, 'back', P, (w) => wall(M, w, y1 - P, [{ x: -1.2, y: 1.3, w: 0.6, h: 2.3, arch: 'point', kind: 'window' }, { x: 1.2, y: 1.3, w: 0.6, h: 2.3, arch: 'point', kind: 'window' }], 1042, { dry: true }));
  for (const f of ['left', 'right'] as const) onFace(b, q, f, P, (w) => { wall(M, w, y1 - P, [-1.15, 0, 1.15].map((px) => ({ x: px, y: 1.7, w: 0.34, h: 1.9, kind: 'slit' as const })), 1044, { dry: true }); cornice(M, w, y1 - P - 0.16, 1046); for (const px of [-1.75, -0.58, 0.58]) { b.slab(m.stone, px - 0.16, px + 0.16, -P, 1.35, 0, 0.44, stone(1048 + px * 3), { bev: 0.04 }); b.slab(m.stone, px - 0.15, px + 0.15, 1.35, 3.6, 0, 0.26, stone(1050 + px * 3), { bev: 0.05 }); } });
  hollow(k, { x0: -X, x1: X, y0: P + 0.012, y1: P + H - 0.01, z0: ZB + 0.24, z1: ZF - 0.02 }, m.plaster, 0xf0dcb4);
  for (const sx of [-1, 1]) quoins(M, sx * W, ZB, sx, -1, P, y1, 1055 + sx);
  // Giebel mit Maßwerkfenster und steiles Schieferdach
  for (const f of [1, -1]) b.within(frame(v3(0, y1, f > 0 ? ZF : ZB), f > 0 ? 0 : Math.PI), () => { b.tri(m.rubble, v3(-W, 0, 0), v3(W, 0, 0), v3(0, rise, 0), FULL, 2.7); for (const e of [-1, 1]) { b.beam(m.stone, v3(e * (W + 0.14), -0.08, -0.08), v3(0, rise + 0.12, -0.08), 0.36, 0.16, stone(1060 + e), { up: v3(e * 0.78, 0.62, 0), bevel: 0.12 }); if (!far) for (let i = 1; i < 6; i++) { const r = i / 6; b.blob(m.stone, v3(e * (W + 0.18) * (1 - r), r * (rise + 0.12) + 0.05, -0.08), 0.1, 0.12, 0.12, stone(1062 + i), i, 0.8, 0, 7, 5); } } if (f > 0) { b.within(frame(v3(0, 1.12, 0.02)), () => emblem(k, 5, 0.56)); for (const s of [-1, 1]) { b.quad(m.glow, v3(s * 1.15 - 0.09, 0.32, 0.02), v3(s * 1.15 + 0.09, 0.32, 0.02), v3(s * 1.15 + 0.09, 0.86, 0.02), v3(s * 1.15 - 0.09, 0.86, 0.02), FULL); for (const e of [-1, 1]) b.slab(m.stone, s * 1.15 + e * 0.14 - 0.05, s * 1.15 + e * 0.14 + 0.05, 0.26, 0.94, -0.02, 0.07, stone(e + s), { bev: 0.02 }); b.slab(m.stone, s * 1.15 - 0.22, s * 1.15 + 0.22, 0.88, 0.98, -0.02, 0.09, stone(7), { bev: 0.02, under: true }); } } });
  for (const s of [-1, 1]) slope(k, m.tile, [v3(s * (W + 0.22), y1 - 0.12, ZC + s * (d - 0.02)), v3(s * (W + 0.22), y1 - 0.12, ZC - s * (d - 0.02)), v3(0, y1 + rise, ZC - s * (d - 0.02)), v3(0, y1 + rise, ZC + s * (d - 0.02))], SLATE, 1070 + s * 9, 0.22, 0.24);
  b.beam(m.stone, v3(0, y1 + rise + 0.05, ZB + 0.1), v3(0, y1 + rise + 0.05, ZF - 0.1), 0.2, 0.14, new THREE.Color(0x6d86ad), { bevel: 0.25 });
  // Dachreiter mit Glocke
  b.within(frame(v3(0, y1 + rise - 0.35, ZC - 0.1)), () => { const w = 0.36; b.slab(m.stone, -w - 0.08, w + 0.08, 0, 0.5, -w - 0.08, w + 0.08, stone(1080), { bev: 0.03 }); for (const px of [-1, 1]) for (const z of [-1, 1]) b.block(m.stone, px * w, 0.85, z * w, 0.13, 0.8, 0.13, stone(1082 + px + z), 'y', 0.05); b.slab(m.stone, -w - 0.12, w + 0.12, 1.2, 1.32, -w - 0.12, w + 0.12, stone(1086), { bev: 0.03, under: true }); b.lathe(m.gold, [[0.2, 0.62], [0.16, 0.68], [0.12, 0.88], [0.07, 0.98], [0.001, 1.0]], far ? 7 : 16, () => new THREE.Color(0xe0a840)); b.beam(m.wood, v3(-w, 1.06, 0), v3(w, 1.06, 0), 0.08, 0.1, new THREE.Color(0x7a5438), { bevel: 0.1 }); const Y = 1.32, a = w + 0.2, p = v3(0, Y + 1.35, 0); for (let i = 0; i < 4; i++) b.within(frame(v3(0, 0, 0), (i * Math.PI) / 2), () => slope(k, m.tile, [v3(-a, Y, a), v3(a, Y, a), p.clone().add(v3(0.01, 0, 0)), p.clone().add(v3(-0.01, 0, 0))], SLATE, 1090 + i * 9, 0.18, 0.2)); b.beam(m.gold, p, p.clone().add(v3(0, 0.4, 0)), 0.04, 0.04, new THREE.Color(A.GOLD), { bevel: 0 }); b.blob(m.gold, p.clone().add(v3(0, 0.42, 0)), 0.09, 0.09, 0.09, new THREE.Color(A.GOLD), 1, 1, 0, 10, 7); });
  // Rundtürme an den vorderen Ecken
  for (const s of [-1, 1]) b.within(frame(v3(s * TX, 0, TZ)), () => { drum(M, (y) => TR + 0.1 * Math.max(0, 1 - y / 0.8), 0, 4.75 + UP, [{ a: 0, y: 2.0, w: 0.13, h: 0.8 }, { a: s * 1.4, y: 3.1, w: 0.13, h: 0.8 }, { a: 0, y: 4.4, w: 0.13, h: 0.8 }], 1100 + s); corbelRing(M, TR, 0.13, 4.4 + UP, 0.3, 1102 + s); b.lathe(m.rubble, [[TR + 0.09, 4.8 + UP], [TR + 0.09, 5.35 + UP]], far ? 12 : 24, () => FULL, 2.7); for (let i = 0; i < (far ? 0 : 6); i++) b.within(frame(pol((i / 6) * TAU, TR + 0.09, 4.93 + UP), (i / 6) * TAU), () => { b.quad(m.glow, v3(-0.08, 0, 0.02), v3(0.08, 0, 0.02), v3(0.08, 0.3, 0.02), v3(-0.08, 0.3, 0.02), FULL); for (const e of [-1, 1]) b.slab(m.stone, e * 0.12 - 0.04, e * 0.12 + 0.04, -0.03, 0.34, -0.03, 0.05, stone(i + e), { bev: 0.01 }); }); b.within(frame(v3(0, 5.35 + UP, 0)), () => coneRoof(M, TR + 0.28, 1.7, 1105 + s, SLATE)); b.blob(m.gold, v3(0, 7.12 + UP, 0), 0.09, 0.09, 0.09, new THREE.Color(A.GOLD), 1, 1, 0, 10, 7); });
  stairs(k, 5, g.z1 + 0.05); loomFrame(k, 5); for (const s of [-1, 1]) b.within(frame(v3(s * 1.98, P + 1.55, ZF + 0.04)), () => cresset(M));
}

// ── Stufe 6: Loggia auf hohem Sockel ────────────────
function loggia(k: Kits) {
  const { S, b, far } = k, { m, r } = S, { X, P, H } = D[6], W = X + 0.34, y = P + H, kc = 0.8, stone = (s: number) => pick(ASHLAR_TONES, s), q: Box = { x0: -W, x1: W, z0: ZB, z1: ZF }, g: Box = { x0: -W - 0.12, x1: W + 0.12, z0: ZB - 0.12, z1: ZF + 0.72 };
  ground(k, R, outside, 26); court(k, 6, 4.1, 0.72, paved, [[-1.2, 1.2]]);
  const grille = (x: number): Bay => ({ x, y: 0.42, w: 0.62, h: 0.5, kind: 'grille' }), corniced = (w: number, seed: number, e = kc) => b.within(new THREE.Matrix4().makeScale(1, e, e), () => starCornice(S, w, 0, seed, { corner: 0.24, stars: 0.55 }));
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, g, f, 0, (w) => { const bays = f === 'front' ? [grille(-1.95), grille(1.95)] : [grille(-w * 0.25), grille(w * 0.25)]; facade(S, w, P - 0.14, bays, 1120 + w, { mat: 'stone', tint: 0xecd09a }); rustica(S, w, 0, P - 0.16, bays, 1122, 0.06); }); b.slab(m.stone, g.x0 - 0.08, g.x1 + 0.08, P - 0.15, P, g.z0 - 0.08, g.z1 + 0.08, stone(1125), { bev: 0.03, under: true });
  const M2 = H / 2, arch = (x: number, y = 0): Bay => ({ x, y, w: 1.48, h: M2 - 0.22, kind: 'open', T: 0.3 }), cross = (x: number, y = 0.75): Bay => ({ x, y, w: 0.8, h: 1.45, kind: 'arch' });
  onFace(b, q, 'front', P, (w) => { facade(S, w, H, [0, M2].flatMap((y) => [arch(-1.75, y), arch(0, y), arch(1.75, y)]), 1130, { mat: 'stone', tint: 0xfbe8c0 }); stringCourse(S, w, M2 - 0.15, 1131, 0.14, 0.15); for (const s of [-1, 1]) { pilaster(S, s * 0.875, 0, H, 0.24, 1132 + s); pilaster(S, s * (W - 0.15), 0, H, 0.28, 1134 + s); b.within(frame(v3(s * 0.875, H - 0.62, 0.085), 0, Math.PI / 2), () => b.lathe(r.brass, [[0.1, 0], [0.09, 0.03], [0.05, 0.025], [0.001, 0.05]], far ? 6 : 14, () => tone(REN_GOLD))); } });
  onFace(b, q, 'back', P, (w) => { facade(S, w, H, [0.75, 0.75 + M2].flatMap((y) => [cross(-1.6, y), cross(0, y), cross(1.6, y)]), 1136); for (const e of [-1, 1]) pilaster(S, e * (w / 2 - 0.16), 0, H, 0.28, 1137 + e); }); for (const f of ['left', 'right'] as const) onFace(b, q, f, P, (w) => { facade(S, w, H, [0.75, 0.75 + M2].flatMap((y) => [cross(-1.05, y), cross(0.95, y)]), 1138); for (const e of far ? [] : [-1, 0, 1]) pilaster(S, e * (w / 2 - 0.16), 0, H, 0.28, 1140 + e); });
  hollow(k, { x0: -X, x1: X, y0: P + 0.012, y1: y - 0.01, z0: ZB + 0.24, z1: ZF - 0.02 }, m.plaster, 0xf6e6c4);
  // Zwischenboden aus Bohlen auf einem Balken
  { const mid = P + H / 2; b.block(k.x.m.wood, 0, mid - 0.05, (ZB + ZF) / 2 - 0.04, X * 2 - 0.02, 0.09, ZF - ZB - 0.6, new THREE.Color(0xcfa878), 'x', 0); b.block(k.x.m.wood, 0, mid - 0.12, ZF - 0.32, X * 2 - 0.02, 0.22, 0.14, new THREE.Color(0xb98d5e), 'x', 0.1); }
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, y, (w) => corniced(w, 1145)); const yr = y + CORNICE_H * kc;
  for (const s of [-1, 1]) { balustrade(S, v3(s * (STAIR + 0.3), P, g.z1 - 0.1), v3(s * (W - 0.02), P, g.z1 - 0.1), 1150 + s, { h: 0.72, gap: 0.24 }); balustrade(S, v3(s * (W - 0.02), P, g.z1 - 0.1), v3(s * (W - 0.02), P, ZF + 0.12), 1152 + s, { h: 0.72, gap: 0.24, ends: [false, false] }); }
  // Steiles Walmdach, darauf Tambour, Kuppel und Laterne
  { const e = 0.42, x1 = W + e, z0 = ZB - e, z1 = ZF + e, tr = 1.28, t = 1.02, Y = yr + 0.02, yt = yr + tr, lo = [v3(-x1, Y, z1), v3(x1, Y, z1), v3(x1, Y, z0), v3(-x1, Y, z0)], hi = [v3(-t, yt, ZC + t), v3(t, yt, ZC + t), v3(t, yt, ZC - t), v3(-t, yt, ZC - t)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; slope(k, m.tile, [lo[i], lo[j], hi[j], hi[i]], [0xd9683e, 0xc85a34, 0xe57d4e, 0xbd5230], 1160 + i * 9, 0.26, 0.3, true); b.beam(m.tile, lo[i].clone().add(v3(0, 0.05, 0)), hi[i].clone().add(v3(0, 0.06, 0)), 0.18, 0.12, new THREE.Color(0xc4583a), { bevel: 0.25 }); b.within(frame(lo[i].clone().multiply(v3(0.985, 1, 1)).add(v3(0, 0.05, 0))), () => b.blob(r.brass, v3(0, 0.14, 0), 0.13, 0.15, 0.13, tone(REN_GOLD), 1, 1, 0, 12, 8)); }
    b.within(frame(v3(0, yt - 0.12, ZC)), () => { const w = 1.16; polySlab(b, m.stone, w + 0.12, 0, 0.24, (j) => stone(j)); eachSide(b, w, 0.24, (j, s) => { facade(S, s, 1.45, [{ x: 0, y: 0.25, w: 0.46, h: 0.95, kind: 'arch' }], 1170 + j); b.slab(m.stone, s / 2 - 0.07, s / 2 + 0.07, 0, 1.45, -0.06, 0.06, stone(j + 11), { bev: 0.01 }); }); polySlab(b, m.stone, w + 0.08, 1.69, 1.78, (j) => stone(j + 20), { under: true }); polySlab(b, m.stone, w + 0.03, 1.78, 2.0, () => tone(REN_BLUE)); polySlab(b, m.stone, w + 0.22, 2.0, 2.12, (j) => stone(j + 30), { under: true }); b.within(frame(v3(0, 2.14, 0)), () => { dome(S, 1.22, 1.4, 8, 1180); b.within(frame(v3(0, 1.4, 0)), () => domeLantern(S, 0.28, 0.62, 1185)); }); }); }
  // Zwerchgiebel mit dem Zeichen über dem mittleren Bogen
  b.within(frame(v3(0, yr - 0.02, ZF + 0.06)), () => { const w = 0.92, h = 1.15; b.slab(m.stone, -w, w, 0, h, -0.9, 0.02, stone(1190), { bev: 0.02 }); for (const s of [-1, 1]) pilaster(S, s * (w - 0.12), 0, h, 0.18, 1192 + s); b.slab(m.stone, -w - 0.12, w + 0.12, h, h + 0.12, -0.9, 0.16, stone(1194), { bev: 0.02, under: true }); b.tri(m.stone, v3(-w - 0.05, h + 0.12, 0.04), v3(w + 0.05, h + 0.12, 0.04), v3(0, h + 0.66, 0.04), tone(REN_BLUE)); for (const s of [-1, 1]) { b.beam(m.stone, v3(s * (w + 0.18), h + 0.12, -0.35), v3(0, h + 0.74, -0.35), 1.08, 0.12, stone(1195 + s), { up: v3(s * 0.55, 0.85, 0), bevel: 0.05 }); } b.blob(r.brass, v3(0, h + 0.94, 0.08), 0.13, 0.15, 0.13, tone(REN_GOLD), 1, 1, 0, 12, 8); b.within(frame(v3(0, h / 2 + 0.02, 0.03)), () => emblem(k, 6, 0.47)); });
  stairs(k, 6, g.z1 + 0.06); loomFrame(k, 6); for (const s of [-1, 1]) b.within(frame(v3(s * 0.875, P + 1.35, ZF + 0.1)), () => cresset(S));
}

const work = [
  { at: [2.72, 2.85] as [number, number], face: Math.PI + 0.25, job: 'webt eine Schilfmatte', path: [[0.6, 4.7], [2.0, 3.4], [2.72, 2.85]] as Array<[number, number]> },
  { at: [-1.5, 3.0] as [number, number], face: Math.PI, job: 'bindet Garben', path: [[-0.6, 4.7], [-1.5, 3.0]] as Array<[number, number]> },
];
const flags = (x: number, z: number, y: number, top: number, c: [number, number]) => [-1, 1].map((s) => ({ at: v3(s * x, y, z), top, len: 0.95, h: 0.46, dir: s as 1 | -1, color: c[s < 0 ? 0 : 1] }));
const lights = (x: number, y: number, z: number, r: number) => [-1, 1].map((s) => ({ at: v3(s * x, y, z), r, h: 0.4, light: 4 }));
const base = (n: number) => ({ stock: stock(n), effects: loomEffect, work });
export const SCHILFLAGER_STUFEN: Stages = {
  2: { key: 'schilflager-2', distance: 56, build: pilehouse, ...base(2), fires: [{ at: v3(-1.25, TORCH_H, 1.55), r: 0.08, h: 0.4, light: 4 }, { at: v3(1.25, TORCH_H, 1.45), r: 0.08, h: 0.4, light: 4 }], flags: flags(3.0, 1.0, 0, 5.2, [EARTH_RED, 0x7f9a4a]) },
  3: { key: 'schilflager-3', distance: 58, build: reedhall, ...base(3), fires: lights(1.36, 0.84, 1.45, 0.13), flags: flags(3.05, 1.0, 0, 5.2, [B.RED, B.BLUE]) },
  4: { key: 'schilflager-4', distance: 60, build: horreum, ...base(4), fires: lights(1.36, 1.27, 1.75, 0.12) },
  5: { key: 'schilflager-5', distance: 62, build: tithe, ...base(5), fires: lights(1.98, D[5].P + 1.67, ZF + 0.41, 0.09) },
  6: { key: 'schilflager-6', distance: 64, build: loggia, ...base(6), fires: lights(0.875, D[6].P + 1.47, ZF + 0.47, 0.09) },
};
