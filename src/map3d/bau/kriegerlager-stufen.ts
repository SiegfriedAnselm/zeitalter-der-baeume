// Lager der Krieger, Ausbaustufen 2–6 (k_camp). Immer dasselbe Bild: drei Häuser um das große Feuer, hinten das des Anführers, links und rechts die der Gefolgsleute
// (Rot, Ocker, Blau), ringsum die Wehr, vorn der offene Eingang mit zwei Fahnen, links die Trommeln, rechts das Siegeszeichen, über dem Feuer ein Kessel.
// 2 runde Lehmhäuser, 3 bemalte Häuser aus Lehmziegeln (Mykene), 4 Stabsgebäude mit Säulen und Ziegeldächern (Rom), 5 Wohnturm und zwei Rundtürme um den Hof,
// 6 Pavillons mit Kuppeln (Festungshöfe der Renaissance). Meter (Platz 6 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { BAND, blockRing } from './antike';
import { axes, crown, stoneWall } from './antikhof';
import * as B from './bronze';
import { daubDots, daubStripe, daubWall, doorFrame, flatWall, log, OCHRE as EARTH_RED, POLE, ridgeRoll, roundWall, thatch, type WallSurface } from './jungstein';
import { shield, torch, TORCH_H } from './krieger';
import { arms, crossed, drumOf, epochShield, hearth, HEARTH_Y, plinth, stoneOf } from './krieger-stufen';
import { arcStones, roundPaving } from './kultur';
import { battlement, coneRoof, corbelRing, cornice, cresset, drum as roundTower, onFace, pyramidRoof, QUOIN, quoins, wall, type Box } from './mittelalter';
import { balustrade, BLUE as REN_BLUE, CORNICE_H, dome, domeLantern, facade, GOLD as REN_GOLD, PAVE_TONES, pilaster, rustica, starCornice, stringCourse, tone, type Bay } from './renaissance';
import { SLATE } from './stahl';
import { eachSide, openFire, polySlab, type Kits, type Stages } from './stufen';
import { frame, pick, pol, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, OCHRE, skull, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 5.92, FIRE = v3(0, 0, 0.95), FIRE_R = 0.62, FENCE = 5.5;
const rim = (a: number) => 5.72 + 0.09 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 251) - 0.5) * 0.45;
/** Die drei Häuser; Ursprung = Hausmitte am Boden, Tür nach +Z zum Feuer. */
const HOUSES = [{ at: v3(0, 0, -3.55), ry: 0, big: true }, { at: v3(-3.72, 0, -0.45), ry: 1.2, big: false }, { at: v3(3.72, 0, -0.45), ry: -1.2, big: false }];
const houses = (k: Kits, fn: (big: boolean, i: number) => void) => HOUSES.forEach((h, i) => k.b.within(frame(h.at, h.ry), () => fn(h.big, i)));
/** Farben der drei Häuser: Rot, Ocker, Blau. */
const CLAN = [0xb8482f, 0xe0a53c, 0x4a869e];
const PIER = (s: number) => pol(s * 0.36, 5.35, 0), DRUM = v3(-2.45, 0, 3.45), TROPHY = v3(2.6, 0, 3.6), RACK = v3(4.35, 0, 2.35);

const ground = ({ t }: Kits, n: number) => {
  yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xecd6a8), 0.55 * Math.exp(-Math.pow(x / 0.7, 2)) * smoothstep(z, 1.8, 3) + 0.35 * (1 - smoothstep(Math.hypot(x, z - FIRE.z), 1.4, 2.8))); });
  dressYard(t, R, rim, 50, 80, (x, z) => Math.hypot(x, z) > 5.45 && (n < 4 || z < 0) && (Math.abs(x) > 1.4 || z < 0));
};
/** Runder Hof aus Platten um das Feuer, ab Stufe 4. */
function court(k: Kits, n: number) {
  const { mat } = stoneOf(k, n), tones = [A.PAVING, QUOIN, PAVE_TONES][n - 4], field = [0x5f87a8, 0xb98a78, 0x5d86b8][n - 4];
  k.b.grid(mat, range(0, TAU, k.far ? 14 : 40), [0.001, 3, 5.45], (q, e) => ({ p: pol(q, e, 0.032), uv: [(Math.sin(q) * e) / 1.6, (Math.cos(q) * e) / 1.6], c: shade(tones[1], 3, 0.02), s: 0.86 }), { closed: true, flip: true });
  if (!k.far) k.b.within(frame(FIRE), () => roundPaving(k.b, { ...k.a.m, marble: mat }, 0.7, 3.9, 0.06, 0.62, 900 + n, (e, s) => (e > 1.9 && e < 2.5 ? shade(field, s, 0.06) : pick(tones, s))));
  arcStones(k.b, mat, { r0: 5.2, r1: 5.66, y0: -0.05, y1: 0.09, a0: -1.0, a1: 1.0 }, 0.7, (i) => pick(tones, i), 930 + n, { outer: true, inner: true, bev: 0.02 });
}
/** Wehr im Bogen hinter den Häusern bis neben den Eingang; Ursprung = Stückmitte am Boden, +Z nach außen. */
const SEG = 10, A0 = 0.92, SP = (TAU - 2 * A0) / SEG, FL = 2 * FENCE * Math.sin(SP / 2);
const fence = (k: Kits, fn: (len: number, i: number) => void) => { for (let i = 0; i < SEG; i++) { const a = A0 + (i + 0.5) * SP; k.b.within(frame(pol(a, FENCE * Math.cos(SP / 2), 0), a), () => fn(FL, i)); } };
const joints = (k: Kits, fn: (i: number, end: boolean) => void) => { for (let i = 0; i <= SEG; i++) { const a = A0 + i * SP; k.b.within(frame(pol(a, FENCE, 0), a), () => fn(i, i % SEG === 0)); } };
const both = (k: Kits, T: number, fn: (f: number) => void) => { for (const f of [0, 1]) k.b.within(frame(v3(0, 0, (f ? -1 : 1) * (T / 2)), f * Math.PI), () => fn(f)); };

/** Dreibein über dem Feuer; der Kessel selbst schwingt leicht (`kettle`). */
const HOOK = 2.3;
function tripod(k: Kits, n: number) {
  const { b, t, M } = k, y0 = [0, 0, 0, 0, 0, 0.0, 0.0][n];
  b.within(frame(FIRE), () => { for (let i = 0; i < 3; i++) { const p = pol((i / 3) * TAU + 0.5, 1.08, y0), q = pol((i / 3) * TAU + 0.5 + Math.PI, 0.09, HOOK + 0.36); if (n < 3) t.log(p, q, 0.05, 0.042, { mat: t.m.wood, tint: shade(POLE, 1300 + i), seed: 1300 + i, seg: 8, rings: 4 }); else b.beam(M.m.iron, p, q, 0.055, 0.055, new THREE.Color(n === 3 ? 0xc48a4a : 0x6f6a68), { bevel: 0.2 }); }
    if (n < 3) t.coil(v3(0, HOOK + 0.12, 0), v3(0, 1, 0), 0.085, 5, 0.017, 1310); else b.lathe(M.m.iron, [[0.07, HOOK + 0.02], [0.1, HOOK + 0.06], [0.1, HOOK + 0.2], [0.05, HOOK + 0.24]], k.far ? 6 : 12, () => new THREE.Color(n === 3 ? 0xd89a50 : 0x8d8a88)); });
}
const kettle = (n: number) => ({
  name: 'kessel', at: FIRE.clone().setY(HOOK + 0.06), ry: 0.4,
  build: (k: Kits) => {
    const { b, t, M, a, x, far } = k, mat = n === 2 ? a.bronze.plaster : n === 3 ? a.m.bronze : M.m.iron, c = new THREE.Color([0, 0, 0xb4704a, 0xd89a50, 0xc88a58, 0x77726e, 0xd08a58][n]), r = 0.34;
    if (n < 4) t.tube(t.m.rope, [v3(0, 0, 0), v3(0, -0.36, 0)], 0.02, v3(1, 0, 0), new THREE.Color(0xf0cb94), { sides: far ? 3 : 6 }); else b.beam(M.m.iron, v3(0, 0, 0), v3(0, -0.36, 0), 0.03, 0.03, new THREE.Color(0x6f6a68), { bevel: 0 });
    b.tube(mat, range(0, Math.PI, far ? 4 : 12).map((q) => v3(Math.cos(q) * r * 0.95, -0.62 + Math.sin(q) * 0.27, 0)), [0.016], c, far ? 3 : 6);
    b.lathe(mat, [[0.001, -1.08], [r * 0.55, -1.05], [r * 0.95, -0.9], [r * 1.02, -0.76], [r * 0.9, -0.64], [r * 1.02, -0.6], [r * 0.94, -0.6], [r * 0.84, -0.67]], far ? 9 : 24, (q) => shade(c.getHex(), Math.floor(q * 2), 0.04));
    b.lathe(a.bronze.plaster, [[r * 0.88, -0.675], [0.001, -0.665]], far ? 9 : 24, () => new THREE.Color(0xc9833c)); if (!far) for (let i = 0; i < 8; i++) b.blob(x.m.wood, pol(i * 2.4, 0.05 + 0.026 * i, -0.665), 0.035, 0.02, 0.03, shade([0xe0862e, 0xf0d8a0, 0x8aa04a][i % 3], i), i, 1, 0.1, 6, 4);
  },
  move: (o: THREE.Object3D, t: number) => { o.rotation.x = 0.045 * Math.sin(t * 1.3); o.rotation.z = 0.035 * Math.sin(t * 1.05 + 1); },
});
/** Bänke, Trommeln, Siegeszeichen, Waffen, Feuer: auf jeder Stufe an derselben Stelle. */
function gear(k: Kits, n: number) {
  const { b, t, x, a, far } = k, { mat, c } = stoneOf(k, n);
  // vier Bänke im Rund, vorn und zu den Häusern offen
  b.within(frame(FIRE), () => { for (const q of [-0.95, 0.95, -2.1, 2.1]) {
    if (n === 2) { for (const e of [-0.3, 0.3]) b.within(frame(pol(q + e, 1.72, 0), q + e), () => t.log(v3(0, -0.02, 0), v3(0, 0.36, 0), 0.13, 0.12, { mat: t.m.bark, tint: shade(0xb98a5e, q * 9 + e), seed: 1330 + q * 9 + e, seg: 9 })); arcStones(b, x.m.wood, { r0: 1.52, r1: 1.92, y0: 0.35, y1: 0.45, a0: q - 0.36, a1: q + 0.36 }, 0.7, (i) => shade(0xd8a870, i + q * 5), 1340 + q * 5, { outer: true, inner: true, bev: 0.02 }); continue; }
    for (const e of [-0.27, 0.27]) arcStones(b, mat, { r0: 1.6, r1: 1.86, y0: 0, y1: 0.35, a0: q + e - 0.07, a1: q + e + 0.07 }, 0.5, (i) => c(i + q * 7), 1350 + q * 7 + e, { outer: true, inner: true, bev: 0.02 });
    arcStones(b, mat, { r0: 1.52, r1: 1.95, y0: 0.35, y1: 0.47, a0: q - 0.37, a1: q + 0.37 }, 0.8, (i) => c(i + q * 9), 1360 + q * 5, { outer: true, inner: true, bev: 0.025 });
    if (n > 2) arcStones(b, a.bronze.plaster, { r0: 1.57, r1: 1.9, y0: 0.46, y1: 0.53, a0: q - 0.3, a1: q + 0.3 }, 2, () => new THREE.Color(CLAN[Math.abs(Math.round(q * 3)) % 3]), 1370, { outer: true, inner: true, bev: 0.02 });
  } });
  hearth(k, n, FIRE, FIRE_R * 0.86, 1380 + n); tripod(k, n);
  if (n > 2) { b.within(frame(DRUM.clone().add(v3(-0.25, 0, -0.08))), () => plinth(k, n, 1.75, 0.2, 1390)); }
  const dy = n > 2 ? 0.2 : 0; drumOf(k, n, DRUM.clone().setY(dy), 0.42, 0.72, 1400 + n); drumOf(k, n, DRUM.clone().add(v3(-0.72, dy, -0.35)), 0.29, 0.52, 1410 + n);
  // Siegeszeichen: gekreuzte Waffen hinter dem Schild
  b.within(frame(TROPHY, -0.25), () => {
    if (n === 2) { t.log(v3(0, -0.05, 0), v3(0, 2.7, 0), 0.13, 0.1, { mat: t.m.wood, tint: shade(0xe6b67c, 1420), seed: 1420, seg: 12, rings: 8, ground: true, point: 0.2, stops: far ? [] : [0.59, 0.6, 0.89, 0.9], paint: (y) => (y > 0.6 && y < 0.9 ? new THREE.Color(OCHRE) : null) }); b.within(frame(v3(0, 2.35, 0.14), 0, 0.1), () => skull(t, 1.15)); b.within(frame(v3(0, 1.5, 0.14)), () => shield(t, 0.42, 1, 1425)); return; }
    const H = [0, 0, 0, 1.0, 1.2, 1.3, 1.5][n]; plinth(k, n, 1.15, H, 1430); b.within(frame(v3(0, H, 0)), () => { b.block(x.m.wood, 0, 0.55, -0.1, 0.12, 1.1, 0.12, shade(n === 3 ? B.RED : 0x8c6542, 3), 'y', 0.1); b.within(frame(v3(0, 0.95, 0)), () => crossed(k, n, 1.8, 2, 1435)); });
  });
  b.within(frame(RACK, -1.05), () => arms(k, n, 0.78, 1450 + n));
}

// ── Stufe 2: runde Lehmhäuser ───────────────────────
function huts(k: Kits) {
  const { t, x, b, far } = k, m = x.m; ground(k, 2);
  houses(k, (big, i) => {
    const r = big ? 1.72 : 1.42, H = big ? 2.35 : 1.85, S = TAU * r, top = big ? 5.35 : 4.15, over = big ? 0.36 : 0.46, half = Math.asin(0.46 / r), O = v3(0, 0, 0), raw = roundWall(O, r), at: WallSurface = (s, y, off) => raw(s + S / 2, y, off);
    // Der Anfang der Wand liegt hinten, die Tür in der Mitte vorn
    const clan = CLAN[i], door = { s: S / 2, y: 0.02, w: 0.95, h: big ? 1.75 : 1.5, door: true }, win = (q: number) => ({ s: S / 2 + q * S, y: big ? 1.15 : 0.95, w: 0.4, h: 0.42 });
    daubWall(x, at, { s0: 0, s1: S, closed: true, top: H, seed: 1500 + i * 9, tint: [0xfbe2b4, 0xf6dca6, 0xf4e2c0][i], posts: 0, dado: [0.5, clan], cell: 0.36, holes: [door, win(-0.2), win(0.2)] }); void half;
    daubStripe(x, at, 0, S, H - 0.32, 0.09, clan, () => false, 0.1, 0.36); if (!far) daubDots(x, at, 0, S, H - 0.55, 0.042, 0.28, clan); doorFrame(x, at, door, 1530 + i * 5, 0.1);
    // Vorhang aus Leder in der Tür
    b.grid(t.m.hide, range(-0.44, 0.44, far ? 3 : 14), range(0.04, door.h, far ? 2 : 5), (px, y) => ({ p: v3(px, y, Math.sqrt(r * r - px * px) - 0.06 + 0.03 * Math.sin(px * 19) * (1 - y / 3)), uv: [px, y], c: new THREE.Color(y < 0.2 ? 0xf5e3c4 : clan).lerp(new THREE.Color(0xe0ab74), 0.45) }));
    for (let j = 0; j < (far ? 8 : 18); j++) { const q = ((j + 0.5) / (far ? 8 : 18)) * TAU; if (Math.min(q, TAU - q) < half + 0.12) continue; b.within(frame(pol(q, r + 0.05, 0.1), q), () => t.pebble(v3(0, 0, 0), (far ? 0.32 : 0.2) * (r / 1.7) + 0.04, 0.15, 0.13, 1540 + j + i * 20)); }
    thatch(x, (u, q) => { const a = u / (r + over); return pol(a, (r + over) * (1 - q) + 0.02, lerp(H - 0.32, top, Math.pow(Math.max(0, q), 0.94))); }, { S: TAU * (r + over), closed: true, courses: big ? 7 : 6, run: big ? 3.8 : 3.0, thick: 0.2, seed: 1560 + i * 7, density: 0.2, cell: 0.36 });
    b.blob(m.straw, v3(0, top + 0.1, 0), 0.22, 0.24, 0.22, shade(0xf0c878, i), 1, 1, 0.05, 10, 7); for (let j = 0; j < 3; j++) t.log(pol((j / 3) * TAU, 0.1, top - 0.1), pol((j / 3) * TAU + 0.5, 0.32, top + (big ? 1.0 : 0.75)), 0.04, 0.03, { mat: t.m.wood, tint: shade(POLE, 1580 + j), seed: 1580 + j + i * 3, seg: 7, rings: 3, point: 0.16 });
    // Vordach beim Anführer, Schilde neben der Tür
    if (big) { const z1 = r + 1.0; for (const s of [-1, 1]) { t.log(v3(s * 0.8, -0.04, z1 - 0.15), v3(s * 0.8, 2.1, z1 - 0.15), 0.11, 0.09, { mat: t.m.wood, tint: shade(0xe6b67c, 1590 + s), seed: 1590 + s, seg: 12, rings: 8, ground: true, stops: far ? [] : [0.69, 0.7, 0.99, 1.0], paint: (y) => (y > 0.7 && y < 1.0 ? new THREE.Color(OCHRE) : null) }); thatch(x, (u, q) => v3(s * 1.15 * (1 - q), lerp(2.02, 2.85, q), s > 0 ? z1 - u : z1 - 1.5 + u), { S: 1.5, closed: false, courses: 3, run: 1.4, thick: 0.13, seed: 1595 + s, density: 0.3, cell: 0.28 }); } ridgeRoll(x, (q) => v3(0, 2.92, lerp(z1 + 0.04, z1 - 1.4, q)), v3(1, 0, 0), 0.13, 2, 1598); log(x, v3(-1.0, 2.06, z1 - 0.15), v3(1.0, 2.06, z1 - 0.15), 0.08, 0.07, POLE, 1599, 0.01, 'both'); b.tri(m.daub, v3(-0.88, 2.1, z1 - 0.1), v3(0.88, 2.1, z1 - 0.1), v3(0, 2.76, z1 - 0.1), new THREE.Color(EARTH_RED), 1.3); b.within(frame(v3(0, 2.35, z1), 0, 0.1), () => skull(t, 1.0)); }
    for (const s of [-1, 1]) { const q = s * (big ? 0.78 : 0.66); b.within(frame(pol(q, r + 0.08, big ? 1.45 : 1.2), q, -0.05), () => shield(t, big ? 0.42 : 0.34, [0, 3, 1][(i + (s > 0 ? 1 : 0)) % 3], 1610 + i * 3 + s)); }
  });
  // Lehmwall mit Strohhaube
  fence(k, (L, i) => { if (far) { b.block(m.daub, 0, 0.75, 0, L, 1.5, 0.3, new THREE.Color(0xf0cd98), 'x', 0); } else both(k, 0.3, (f) => daubWall(x, flatWall(v3(-L / 2, 0, 0), v3(L / 2, 0, 0)), { s0: 0, s1: L, top: 1.5, seed: 1640 + i * 2 + f, tint: 0xf3d09a, posts: 0, dado: [0.35, f ? EARTH_RED : 0xc9a77c], cell: 0.6 })); for (const s of [1, -1]) thatch(x, (u, q) => v3(s > 0 ? -L / 2 - 0.05 + u : L / 2 + 0.05 - u, lerp(1.4, 1.88, q), s * 0.27 * (1 - q)), { S: L + 0.1, closed: false, courses: 2, run: 0.65, thick: 0.12, seed: 1660 + i * 2 + s, density: 0.16, cell: 0.5 }); });
  joints(k, (i, end) => { if (!end && far) return; t.log(v3(0, -0.05, 0), v3(0, end ? 2.7 : 2.15, 0), end ? 0.16 : 0.11, end ? 0.13 : 0.1, { mat: t.m.wood, tint: shade(POLE, 1680 + i), seed: 1680 + i, seg: end ? 13 : 9, rings: 5, ground: true, point: 0.22, stops: far || !end ? [] : [1.39, 1.4, 1.69, 1.7], paint: (y) => (end && y > 1.4 && y < 1.7 ? new THREE.Color(OCHRE) : null) }); });
  gear(k, 2); for (const s of [-1, 1]) torch(t, v3(s * 1.35, 0, 4.75), 1690 + s * 5);
}

// ── Stufe 3: bemalte Häuser aus Lehmziegeln ─────────
const P3 = 0.34;
function painted(k: Kits) {
  const { a, b, far } = k, m = a.bronze, h = (x: number, y = 0.9, w = 0.6, hh = 0.8): B.Hole => ({ x, y, w, h: hh }); ground(k, 3);
  houses(k, (big, i) => {
    const W = big ? 1.85 : 1.4, z0 = big ? -1.6 : -1.15, z1 = big ? 0.75 : 0.95, top = big ? 3.35 : 2.8, clan = [B.RED, B.OCHRE, B.BLUE][i], body: B.Body = { x0: -W, x1: W, z0, z1, top };
    const base: B.Body = { x0: -W - 0.1, x1: W + 0.1, z0: z0 - 0.1, z1: big ? 1.75 : z1 + 0.35, top: P3 };
    for (const s of ['front', 'back', 'left', 'right'] as const) B.onSide(b, base, s, (w) => { const n = Math.round(w / (far ? 1.9 : 0.8)); for (let j = 0; j < n; j++) b.block(m.stone, -w / 2 + ((j + 0.5) * w) / n, P3 / 2, -0.15, w / n - 0.012, P3, 0.32, pick(B.STONE_TONES, j * 5 + w * 9), 'x', 0.1); }, 0); b.quad(m.stone, v3(base.x0, P3 - 0.004, base.z1), v3(base.x1, P3 - 0.004, base.z1), v3(base.x1, P3 - 0.004, z1 - 0.3), v3(base.x0, P3 - 0.004, z1 - 0.3), shade(0xe0c396, 3), 1.2);
    b.within(frame(v3(0, 0, base.z1)), () => B.steps(b, m, 1.3, P3, 2, 1700 + i, 0.24));
    B.wing(b, m, body, P3, 0.32, 1710 + i * 9, { front: { doors: [{ x: 0, y: 0.02, w: 0.95, h: 1.85, open: 0 }] }, back: { windows: [h(0)] }, left: { windows: [h(0)] }, right: { windows: [h(0)] } }, B.PLASTER, clan);
    const up: B.Body = big ? { x0: -1.4, x1: 1.4, z0: z0 + 0.1, z1: 0.35, top: 6.0 } : { x0: -0.85, x1: 0.85, z0: z0 + 0.1, z1: 0.3, top: 4.6 };
    B.wing(b, m, up, top, 0.3, 1740 + i * 9, { front: { windows: big ? [h(-0.8, 0.6), h(0, 0.6), h(0.8, 0.6)] : [h(0, 0.38)], plain: true }, back: { plain: true }, left: { windows: [h(0, 0.4)], plain: true }, right: { windows: [h(0, 0.4)], plain: true } }, [B.OCHRE, 0xd9714a, 0x8fb7c0][i], i === 1 ? B.RED : B.BLUE); B.onSide(b, up, 'front', (w) => b.within(frame(v3(0, up.top - top - 0.4, 0.02)), () => B.entablature(b, m, w, 1750 + i, false)), top);
    B.horns(b, m, v3(0, up.top + 0.34, up.z1 - 0.1), big ? 0.85 : 0.65); for (const s of [-1, 1]) B.horns(b, m, v3(s * (W - 0.4), top + 0.36, z1 - 0.1), 0.5);
    if (big) { const e = 2.6; for (const s of [-1, 1]) B.column(b, m, s * 1.25, 1.4, P3, e, 0.8, 1760 + s); b.block(m.wood, 0, e + 0.08, 1.4, 3.1, 0.17, 0.3, shade(B.WOOD, 3), 'x', 0.06); b.within(frame(v3(0, e + 0.16, 1.57)), () => B.entablature(b, m, 3.2, 1765)); const roof: B.Body = { x0: -1.58, x1: 1.58, z0: z1, z1: 1.57, top: e + 0.95 }; for (const s of ['left', 'right'] as const) B.onSide(b, roof, s, (w) => b.block(m.plaster, 0, 0.43, -0.06, w, 0.84, 0.12, new THREE.Color(B.PLASTER), 'x', 0.03), e + 0.1); b.quad(m.wood, v3(-1.55, e + 0.18, z1), v3(1.55, e + 0.18, z1), v3(1.55, e + 0.18, 1.5), v3(-1.55, e + 0.18, 1.5), new THREE.Color(0xd9b57c), 0.9); B.clayRoof(b, m, roof, roof.top + 0.05, 12); }
    for (const s of [-1, 1]) b.within(frame(v3(s * (big ? 0.98 : 0.93), P3 + 1.35, z1 + 0.05)), () => epochShield(k, 3, big ? 0.46 : 0.38, i + (s > 0 ? 1 : 0), 1770 + i * 3 + s));
  });
  fence(k, (L, i) => B.courtWall(b, m, (q) => v3(lerp(L / 2, -L / 2, q), 0, 0), L, 1.9, 1790 + i, 0.36));
  joints(k, (i, end) => { b.block(m.plaster, 0, 1.05, 0, end ? 0.6 : 0.46, 2.1, end ? 0.6 : 0.46, new THREE.Color(end ? B.RED : B.CREAM), 'y', 0.03); b.block(m.stone, 0, 2.17, 0, end ? 0.8 : 0.6, 0.14, end ? 0.8 : 0.6, shade(B.LIMESTONE, i), 'x', 0.12); if (end || !far) B.horns(b, m, v3(0, 2.24, 0), end ? 0.6 : 0.36); });
  for (const s of [-1, 1]) { const p = PIER(s); b.block(m.stone, p.x, 0.2, p.z, 0.72, 0.4, 0.72, shade(B.LIMESTONE, s), 'x', 0.08); b.block(m.plaster, p.x, 1.2, p.z, 0.5, 1.6, 0.5, new THREE.Color(B.RED), 'y', 0.03); b.block(m.plaster, p.x, 1.5, p.z, 0.53, 0.26, 0.53, new THREE.Color(B.CREAM), 'x', 0.03); b.block(m.stone, p.x, 2.06, p.z, 0.7, 0.14, 0.7, shade(B.LIMESTONE, 4 + s), 'x', 0.12); }
  gear(k, 3); for (const s of [-1, 1]) B.brazier(b, m, v3(s * 1.1, 0, 4.2));
}

// ── Stufe 4: Stabsgebäude mit Säulen ────────────────
const P4 = 0.45;
function quarters(k: Kits) {
  const { a, b, far } = k, m = a.m; ground(k, 4); court(k, 4);
  houses(k, (big, i) => {
    const W = big ? 1.85 : 1.38, z0 = big ? -1.75 : -1.3, zw = big ? 0.4 : 0.35, z1 = big ? 1.55 : 1.15, H = big ? 4.05 : 2.85, zc = (z0 + z1) / 2, hz = (z1 - z0) / 2, kk = big ? 0.8 : 0.6;
    for (let j = 0; j < 2; j++) b.within(frame(v3(0, 0, zc)), () => blockRing(b, m.marble, W + 0.3 - j * 0.17, hz + 0.3 - j * 0.17, 0.5, (j * P4) / 2, ((j + 1) * P4) / 2, 0.9, 1800 + i * 20 + j * 9, A.marble)); b.quad(m.marble, v3(-W, P4 - 0.01, z1), v3(W, P4 - 0.01, z1), v3(W, P4 - 0.01, zw - 0.3), v3(-W, P4 - 0.01, zw - 0.3), new THREE.Color(0xf0e6d4), 1.6);
    const win = { x: 0, y: 1.15, w: 0.5, h: 0.8 }; b.within(frame(v3(0, P4, zw)), () => stoneWall(a, W * 2, H, [{ x: 0, y: 0.02, w: big ? 1.05 : 0.85, h: big ? 2.3 : 1.8, door: true }], 1810 + i)); b.within(frame(v3(0, P4, z0), Math.PI), () => stoneWall(a, W * 2, H, [win], 1814 + i)); for (const s of [-1, 1]) b.within(frame(v3(s * W, P4, (z0 + zw) / 2), (s * Math.PI) / 2), () => stoneWall(a, zw - z0, H, [win], 1818 + i + s));
    const cx = axes(W - 0.18, big ? 4 : 2); for (const [j, px] of cx.entries()) A.column(b, m, px, z1 - 0.22, P4, H, big ? 0.25 : 0.2, 1824 + i * 5 + j);
    crown(b, m, { x: 0, z: zc, hx: W, hz, y: P4 + H, k: kk, axesX: axes(W - 0.12, big ? 5 : 4), axesZ: axes(hz - 0.12, big ? 5 : 4), sparse: far ? ['back', 'left', 'right'] : ['back'], slope: 0.5, seed: 1840 + i * 9, tile: far ? 0.8 : 0.52 });
    for (const s of [-1, 1]) b.within(frame(v3(s * (big ? 1.12 : 0.85), P4 + 1.45, zw + 0.06)), () => epochShield(k, 4, big ? 0.42 : 0.36, i + (s > 0 ? 1 : 0), 1860 + i * 3 + s));
    if (!far) for (let j = 0; j < cx.length - 1; j++) A.garland(b, m, v3(cx[j], P4 + H - 0.24, z1 - 0.02), v3(cx[j + 1], P4 + H - 0.24, z1 - 0.02), 0.2, v3(0, 0, 1), 1870 + j + i * 5);
  });
  fence(k, (L, i) => { both(k, 0.36, () => stoneWall(a, L, 2.1, [], 1880 + i)); b.slab(m.marble, -L / 2 - 0.05, L / 2 + 0.05, 2.1, 2.24, -0.27, 0.27, A.marble(1890 + i), { bev: 0.03, under: true }); if (!far) b.band(m.paint, v3(-L / 2, 1.72, 0.192), v3(L / 2, 1.72, 0.192), v3(L / 2, 1.96, 0.192), v3(-L / 2, 1.96, 0.192), BAND.meander, 8); });
  joints(k, (i, end) => { const w = end ? 0.34 : 0.26; b.slab(m.marble, -w, w, 0, 2.4, -w, w, A.marble(1900 + i), { bev: 0.03 }); b.slab(m.marble, -w - 0.09, w + 0.09, 2.4, 2.54, -w - 0.09, w + 0.09, A.marble(1910 + i), { bev: 0.03, under: true }); if (end) b.blob(far ? m.wood : m.gold, v3(0, 2.74, 0), 0.21, 0.21, 0.21, new THREE.Color(A.GOLD), 1, 1, 0, far ? 7 : 16, far ? 4 : 10); });
  for (const s of [-1, 1]) { b.within(frame(PIER(s), s * 0.3), () => { plinth(k, 4, 0.9, 0.62, 1920 + s); b.slab(m.marble, -0.3, 0.3, 0.62, 2.3, -0.3, 0.3, A.marble(1922 + s), { bev: 0.03 }); b.slab(m.marble, -0.4, 0.4, 2.3, 2.46, -0.4, 0.4, A.marble(1924 + s), { bev: 0.03, under: true }); b.within(frame(v3(0, 1.55, 0.31)), () => epochShield(k, 4, 0.3, 2, 1926 + s)); }); A.lampStand(b, m, v3(s * 1.1, 0, 4.2), 1.2); }
  gear(k, 4);
}

// ── Stufe 5: Wohnturm und Rundtürme ─────────────────
const K5: Box = { x0: -1.8, x1: 1.8, z0: -1.75, z1: 1.35 }, KH = 6.6, TH = 4.7;
function towers(k: Kits) {
  const { M, b, far } = k, { m } = M, stone = (s: number) => pick(QUOIN, 520 + s); ground(k, 5); court(k, 5);
  houses(k, (big, i) => {
    if (big) {
      const twin = (x: number, y: number) => ({ x, y, w: 0.72, h: 1.2, arch: 'point' as const, kind: 'twin' as const });
      onFace(b, K5, 'front', 0, (w) => { wall(M, w, KH, [{ x: 0, y: 0.05, w: 1.15, h: 2.2, kind: 'door', arch: 'round', color: 0xa8443a }, twin(-0.95, 4.35), twin(0.95, 4.35)], 1930); b.within(frame(v3(0, 3.35, 0.09)), () => epochShield(k, 5, 0.5, 0, 1931)); for (const s of [-1, 1]) b.within(frame(v3(s * 1.05, 1.95, 0.02)), () => cresset(M)); });
      for (const f of ['back', 'left', 'right'] as const) onFace(b, K5, f, 0, (w) => wall(M, w, KH, [twin(0, 4.35), { x: 0, y: 1.6, w: 0.16, h: 0.95, kind: 'slit' }], 1933)); for (const s of [-1, 1]) for (const e of [-1, 1]) quoins(M, s * K5.x1, e > 0 ? K5.z1 : K5.z0, s, e, 0, KH, 1935 + s + e * 3);
      b.quad(m.stone, v3(K5.x0, KH + 0.02, K5.z1), v3(K5.x1, KH + 0.02, K5.z1), v3(K5.x1, KH + 0.02, K5.z0), v3(K5.x0, KH + 0.02, K5.z0), stone(3), 1.4); for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, K5, f, KH, (w) => { cornice(M, w + 0.2, -0.1, 1940, true, 0.16); battlement(M, v3(-w / 2 - 0.02, 0.1, 0), v3(w / 2 + 0.02, 0.1, 0), 1943, 0.32, 0.38, 0.98); });
      const q = 1.05, zc = (K5.z0 + K5.z1) / 2; b.within(frame(v3(0, KH, zc)).multiply(new THREE.Matrix4().makeScale(1.15, 1, 1)), () => { for (let f = 0; f < 4; f++) b.within(frame(v3(0, 0, 0), (f * Math.PI) / 2), () => b.quad(m.plaster, v3(-q, 0, q), v3(q, 0, q), v3(q, 0.75, q), v3(-q, 0.75, q), new THREE.Color(0xf2e2c0), 2.4)); b.within(frame(v3(0, 0.7, 0)), () => pyramidRoof(M, q + 0.22, 1.95, 1945, { tones: SLATE, w: 0.2, e: 0.24, mat: m.stone })); });
      return;
    }
    const r = (y: number) => 1.36 - 0.06 * smoothstep(y, 0, 1.6), rr = 1.3, R1 = 1.52;
    roundTower(M, r, 0, TH, [{ a: -0.85, y: 2.9, w: 0.5, h: 1.05 }, { a: 0.85, y: 2.9, w: 0.5, h: 1.05 }, { a: Math.PI, y: 2.4, w: 0.16, h: 0.95 }], 1950 + i * 7); corbelRing(M, rr, 0.22, TH - 0.42, 0.42, 1955);
    // Tür mit steinernem Gewände vor dem Rund
    b.within(frame(v3(0, 0, 1.3)), () => { wall(M, 1.5, 2.45, [{ x: 0, y: 0.05, w: 0.9, h: 1.9, kind: 'door', arch: 'round', color: i === 1 ? 0xc89038 : 0x3f6ea8 }], 1957 + i); for (const s of [-1, 1]) b.slab(m.stone, s * 0.72 - 0.1, s * 0.72 + 0.1, 0, 2.45, -0.62, 0.06, stone(i + s), { bev: 0.03 }); b.slab(m.stone, -0.92, 0.92, 2.45, 2.62, -0.7, 0.16, stone(i + 5), { bev: 0.04, under: true }); }); b.within(frame(v3(0, 3.35, rr + 0.02)), () => epochShield(k, 5, 0.42, i, 1960 + i));
    b.lathe(m.rubble, [[R1, TH + 0.1], [R1, TH + 0.5], [R1 - 0.26, TH + 0.5], [R1 - 0.26, TH + 0.02], [0.001, TH + 0.02]], far ? 12 : 32, () => new THREE.Color(0xffffff), 2.7); const N = far ? 8 : 11; for (let j = 0; j < N; j++) b.within(frame(pol(((j + 0.5) / N) * TAU, R1 - 0.13, TH + 0.5), ((j + 0.5) / N) * TAU), () => { b.slab(m.stone, -0.23, 0.23, 0, 0.46, -0.13, 0.13, stone(j), { bev: 0.02 }); b.slab(m.stone, -0.28, 0.28, 0.46, 0.56, -0.18, 0.18, stone(j + 20), { bev: 0.03, under: true }); });
    b.lathe(m.plaster, [[1.05, TH + 0.02], [1.05, TH + 1.1]], far ? 10 : 26, () => new THREE.Color(0xf2e2c0), 2.4); b.within(frame(v3(0, TH + 1.05, 0)), () => { coneRoof(M, 1.28, 2.1, 1965 + i, SLATE, m.stone); b.lathe(far ? m.wood : m.gold, [[0.05, 2.05], [0.035, 2.3], [0.11, 2.38], [0.11, 2.46], [0.001, 2.6]], far ? 6 : 12, () => new THREE.Color(0xffcf5a)); });
  });
  fence(k, (L, i) => { both(k, 0.42, (f) => wall(M, L + 0.08, 2.1, [], 1970 + i + f)); cornice(M, L, 2.0, 1980 + i, false, 0.25); battlement(M, v3(-L / 2, 2.12, 0), v3(L / 2, 2.12, 0), 1985 + i, 0.38, 0.22, 0.7); });
  joints(k, (i, end) => { const w = end ? 0.4 : 0.32; b.slab(m.stone, -w, w, 0, end ? 3.2 : 2.95, -w, w, stone(i), { bev: 0.04 }); if (end) b.within(frame(v3(0, 3.2, 0)), () => pyramidRoof(M, 0.5, 0.65, 1990 + i, { tones: SLATE, w: 0.16, e: 0.2, mat: m.stone })); else b.slab(m.stone, -w - 0.07, w + 0.07, 2.95, 3.07, -w - 0.07, w + 0.07, stone(i + 9), { bev: 0.04, under: true }); });
  for (const s of [-1, 1]) b.within(frame(PIER(s), s * 0.3), () => { plinth(k, 5, 0.95, 0.66, 2000 + s); b.slab(m.stone, -0.33, 0.33, 0.66, 2.5, -0.33, 0.33, stone(30 + s), { bev: 0.04 }); b.slab(m.stone, -0.44, 0.44, 2.5, 2.68, -0.44, 0.44, stone(32 + s), { bev: 0.04, under: true }); b.within(frame(v3(0, 1.75, 0.34)), () => epochShield(k, 5, 0.34, s > 0 ? 1 : 0, 2004)); });
  gear(k, 5);
}

// ── Stufe 6: Pavillons mit Kuppeln ──────────────────
const Q6: Box = { x0: -1.85, x1: 1.85, z0: -1.75, z1: 1.4 }, G6 = 3.0, U6 = 5.9;
function pavilions(k: Kits) {
  const { S, b, far } = k, { m, r } = S, stone = (s: number) => pick([0xf0d8a8, 0xe6c896, 0xf6e4bc, 0xdcbc88], 700 + s); ground(k, 6); court(k, 6);
  houses(k, (big, i) => {
    if (big) {
      const leaf: Bay = { x: 0, y: 0.04, w: 1.15, h: 2.3, kind: 'leaf' }, low = (x: number): Bay => ({ x, y: 1.1, w: 0.55, h: 0.75, kind: 'grille' }), cross = (x: number): Bay => ({ x, y: 0.65, w: 0.78, h: 1.3, kind: 'cross', top: 'tri' });
      for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, Q6, f, 0, (w) => { const d = f === 'front' ? [leaf] : [low(0)], up = f === 'left' || f === 'right' ? [0] : [-0.95, 0.95]; facade(S, w, G6, d, 2010, { mat: 'stone', tint: 0xecd09a }); rustica(S, w, 0, G6 - 0.1, d, 2012); b.within(frame(v3(0, G6, 0)), () => { facade(S, w, U6 - G6, up.map(cross), 2014); stringCourse(S, w, -0.1, 2015, 0.16); starCornice(S, w, U6 - G6, 2016, { corner: 0.28 }); for (const e of [-1, 1]) pilaster(S, e * (w / 2 - 0.18), 0, U6 - G6, 0.27, 2017 + e); }); if (f === 'front') { b.within(frame(v3(0, 4.5, 0.06)), () => epochShield(k, 6, 0.42, 1, 2019)); for (const s of [-1, 1]) b.within(frame(v3(s * 1.2, 1.95, 0.08)), () => cresset(S)); } });
      const y = U6 + CORNICE_H, zc = (Q6.z0 + Q6.z1) / 2; b.slab(m.stone, Q6.x0 - 0.28, Q6.x1 + 0.28, y - 0.02, y + 0.06, Q6.z0 - 0.28, Q6.z1 + 0.28, stone(9), { bev: 0.02 }); const X = 1.95, Z = 1.68, C = [v3(-X, y + 0.06, zc + Z), v3(X, y + 0.06, zc + Z), v3(X, y + 0.06, zc - Z), v3(-X, y + 0.06, zc - Z)]; for (let j = 0; j < 4; j++) balustrade(S, C[j], C[(j + 1) % 4], 2020 + j, { h: 0.6, ends: [true, false] });
      b.within(frame(v3(0, y + 0.06, zc)), () => { const q = 1.28; polySlab(b, m.stone, q + 0.12, 0, 0.2, (j) => stone(j)); eachSide(b, q, 0.2, (j, w) => { facade(S, w, 1.5, j % 2 ? [] : [{ x: 0, y: 0.25, w: 0.44, h: 0.95, kind: 'arch' }], 2025 + j); b.slab(m.stone, w / 2 - 0.07, w / 2 + 0.07, 0, 1.5, -0.06, 0.06, stone(j + 11), { bev: 0.01 }); }); polySlab(b, m.stone, q + 0.2, 1.7, 1.88, (j) => stone(j + 20), { under: true }); polySlab(b, m.stone, q + 0.06, 1.88, 1.98, () => tone(REN_BLUE)); b.within(frame(v3(0, 2.02, 0)), () => { dome(S, 1.3, 1.45, 8, 2030); b.within(frame(v3(0, 1.45, 0)), () => domeLantern(S, 0.3, 0.7, 2035)); }); });
      return;
    }
    // Achteckiger Pavillon: Rustika, Backstein, Sternenfries, Kuppel
    const q = 1.24, y = 4.1; polySlab(b, m.stone, q + 0.14, 0, 0.24, (j) => stone(j + i));
    eachSide(b, q, 0.24, (j, w) => { const d: Bay[] = j === 0 ? [{ x: 0, y: 0.02, w: 0.68, h: 1.75, kind: 'leaf' }] : j % 2 === 0 ? [{ x: 0, y: 1.0, w: 0.42, h: 0.55, kind: 'grille' }] : []; facade(S, w, 2.1, d, 2040 + j, { mat: 'stone', tint: 0xecd09a }); if (!far) rustica(S, w, 0, 2.05, d, 2042 + j, 0.05); b.within(frame(v3(0, 2.1, 0)), () => { facade(S, w, y - 2.34, j % 2 ? [] : [{ x: 0, y: 0.42, w: 0.44, h: 0.95, kind: 'arch' }], 2050 + j); stringCourse(S, w + 0.06, -0.08, 2052, 0.12, 0.14); }); b.slab(m.stone, w / 2 - 0.08, w / 2 + 0.08, 0, y - 0.24, -0.06, 0.07, stone(j + 5), { bev: 0.01 }); });
    polySlab(b, m.stone, q + 0.12, y, y + 0.12, (j) => stone(j + 30), { under: true }); polySlab(b, m.stone, q + 0.05, y + 0.12, y + 0.46, () => tone([0, 0xc4442e, REN_BLUE][i])); if (!far) eachSide(b, q + 0.05, y + 0.29, () => b.blob(r.brass, v3(0, 0, 0.0), 0.1, 0.1, 0.04, tone(REN_GOLD), 1, 1, 0, 10, 5)); polySlab(b, m.stone, q + 0.24, y + 0.46, y + 0.6, (j) => stone(j + 40), { under: true });
    b.within(frame(v3(0, y + 0.62, 0)), () => { dome(S, 1.3, 1.5, 8, 2060 + i); b.within(frame(v3(0, 1.5, 0)), () => domeLantern(S, 0.27, 0.6, 2065)); });
  });
  fence(k, (L, i) => { both(k, 0.4, (f) => { facade(S, L + 0.06, 2.2, [], 2070 + i + f); b.slab(m.stone, -L / 2, L / 2, 0, 0.4, -0.02, 0.08, stone(i + 50), { bev: 0.03 }); }); b.slab(m.stone, -L / 2, L / 2, 2.2, 2.36, -0.32, 0.32, stone(i + 60), { bev: 0.03, under: true }); balustrade(S, v3(-L / 2, 2.36, 0), v3(L / 2, 2.36, 0), 2080 + i, { h: 0.6, ends: [false, false], gap: far ? 0.9 : 0.42 }); });
  joints(k, (i, end) => { const w = end ? 0.42 : 0.32; b.slab(m.stone, -w, w, 0, 3.0, -w, w, stone(i), { bev: 0.04 }); b.slab(m.stone, -w - 0.09, w + 0.09, 3.0, 3.14, -w - 0.09, w + 0.09, stone(i + 9), { bev: 0.04, under: true }); b.blob(far ? m.wood : r.brass, v3(0, end ? 3.37 : 3.31, 0), end ? 0.24 : 0.18, end ? 0.26 : 0.18, end ? 0.24 : 0.18, tone(REN_GOLD), 1, 1, 0, far ? 6 : 14, far ? 4 : 9); });
  for (const s of [-1, 1]) b.within(frame(PIER(s), s * 0.3), () => { plinth(k, 6, 1.0, 0.7, 2090 + s); b.slab(m.stone, -0.35, 0.35, 0.7, 2.7, -0.35, 0.35, stone(70 + s), { bev: 0.04 }); b.slab(m.stone, -0.48, 0.48, 2.7, 2.9, -0.48, 0.48, stone(72 + s), { bev: 0.04, under: true }); b.within(frame(v3(0, 1.85, 0.36)), () => epochShield(k, 6, 0.3, s > 0 ? 0 : 1, 2094)); });
  gear(k, 6);
}

// ── Abläufe ─────────────────────────────────────────
const flags = (y: number, top: number, c0: number, c1: number) => [-1, 1].map((s) => { const p = PIER(s); return { at: v3(p.x, y, p.z), top, len: 1.15, h: 0.56, dir: s as 1 | -1, color: s < 0 ? c0 : c1 }; });
const roof = (y: number, color: number, z = -3.55) => ({ at: v3(0, y, z), top: 1.6, len: 1.2, h: 0.58, dir: 1 as const, color });
const lights = (y: number, z: number, x: number, r: number) => [-1, 1].map((s) => ({ at: v3(s * x, y, z), r, h: 0.44, light: 4 }));
const work = [
  { at: [0, 3.65] as [number, number], face: Math.PI, job: 'rührt im Kessel über dem Feuer', path: [[0, 5.9], [0, 3.65]] as Array<[number, number]> },
  { at: [-1.35, 3.35] as [number, number], face: -1.5, job: 'schlägt die Trommel', path: [[0, 5.9], [-0.2, 3.7], [-1.35, 3.35]] as Array<[number, number]> },
];
const fire = (n: number, seed: number) => openFire(FIRE.clone().setY(HEARTH_Y[n]), FIRE_R * 0.8, 0.95, { light: 12, seed });
export const KRIEGERLAGER_STUFEN: Stages = {
  2: { key: 'kriegerlager-2', distance: 68, build: huts, effects: fire(2, 61), moving: [kettle(2)], fires: lights(TORCH_H, 4.75, 1.35, 0.08), flags: flags(0, 3.9, EARTH_RED, 0xe6a63c), work },
  3: { key: 'kriegerlager-3', distance: 72, build: painted, effects: fire(3, 62), moving: [kettle(3)], fires: lights(0.84, 4.2, 1.1, 0.13), flags: flags(2.13, 2.0, B.RED, B.BLUE), work },
  4: { key: 'kriegerlager-4', distance: 76, build: quarters, effects: fire(4, 63), moving: [kettle(4)], fires: lights(1.17, 4.2, 1.1, 0.12), flags: flags(2.46, 2.2, A.RED, A.BLUE), work },
  5: { key: 'kriegerlager-5', distance: 80, build: towers, effects: fire(5, 64), moving: [kettle(5)], fires: [-1, 1].map((s) => ({ at: v3(s * 1.05, 2.07, -1.76), r: 0.1, h: 0.4, light: 4 })), flags: [...flags(2.68, 2.3, 0xb5392f, 0x2f5f9e), roof(KH + 2.5, 0xb5392f, -3.75)], work },
  6: { key: 'kriegerlager-6', distance: 86, build: pavilions, effects: fire(6, 65), moving: [kettle(6)], fires: [-1, 1].map((s) => ({ at: v3(s * 1.2, 2.07, -1.65), r: 0.1, h: 0.4, light: 4 })), flags: flags(2.9, 2.6, REN_BLUE, 0xc4442e), work },
};
