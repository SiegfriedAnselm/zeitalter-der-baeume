// Vorratsgrube, Ausbaustufen 2–6 (s_granary): Vorratsgrube → Speicher → Nahrungslager. Immer dasselbe Bild: die runde Grube mit vier Fächern voller Beeren, Äpfel, Wurzeln und Korn,
// ringsum offen unter einem runden Bau, unter dessen Decke Schinken, Fisch und Fleisch hängen. Auf der Spitze der große Fisch.
// Mit jeder Stufe wird die Grube weiter und voller und es kommen Speicherböden mit Krügen, Säcken und Fässern dazu (3–4 einer, 5–6 zwei).
// Vorn rechts schwenkt ein Drehkran einen Korb vom Wagen auf den Stein am Grubenrand und wieder zurück.
// 2 Rundbau unter Strohkegel, 3 rote Säulen, Hörner und Lehmkuppel (Kreta, Melos), 4 Tholos aus Marmor, 5 achteckiger Kornturm, 6 Kuppelbau der Renaissance.
// Meter (Platz 4,5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import * as B from './bronze';
import { cycle, track } from './fliessen';
import { hash01 } from './kit';
import { daubStripe, daubWall, log, OCHRE as EARTH_RED, POLE, pot, roundWall, thatch, wattle, type Ware } from './jungstein';
import { torch, TORCH_H } from './krieger';
import { stoneOf } from './krieger-stufen';
import { arcStones, coneRoof as tileCone, ringBand, ringEntablature } from './kultur';
import { sheaf, stocked } from './lager';
import { bedOf, court, dray, ground, wheelOf } from './lager-stufen';
import { archLine, battlement, coneRoof, cornice, cresset, drum, QUOIN, wall, type Gap } from './mittelalter';
import { ASHLAR_TONES, balustrade, BLUE as REN_BLUE, dome, domeLantern, facade, GOLD as REN_GOLD, pilaster, starCornice, stringCourse, tone } from './renaissance';
import { ham } from './salz';
import { SLATE } from './stahl';
import { corner, eachSide, polySlab, type Kits, type StageSpec, type Stages } from './stufen';
import { barrel, frame, pick, pol, range, sack, shade, TAU, v3 } from './teile';
import { basket, basketFill, fish, ROPE } from './urzeit';
import { bay, jerky } from './vorratsgrube';

const { lerp } = THREE.MathUtils;

const R = 4.15, C = v3(0, 0, -0.9), AP = 2.55;
/** Je Stufe: Sockel, Höhe des Haufens in den Fächern, Weite der Grube, Decke der Halle, Speicherböden [Boden, Decke]. */
const D: Record<number, { P: number; up: number; s: number; top: number; F: Array<[number, number]> }> = {
  2: { P: 0.26, up: 1, s: 1, top: 2.62, F: [] },
  3: { P: 0.34, up: 1.08, s: 1.02, top: 2.7, F: [[3.2, 4.85]] },
  4: { P: 0.5, up: 1.14, s: 1.04, top: 3.05, F: [[3.62, 5.45]] },
  5: { P: 0.34, up: 1.2, s: 1.06, top: 3.1, F: [[3.4, 5.3], [5.6, 7.3]] },
  6: { P: 0.45, up: 1.26, s: 1.08, top: 3.35, F: [[3.68, 5.65], [5.98, 7.85]] },
};
const outside = (x: number, z: number) => Math.hypot(x, z) > 3.4 && Math.hypot(x, z + 0.9) > 3.15 && !(x > 0.7 && z > 0.9) && !(Math.abs(x) < 2.6 && z > 2);

// ── Grube ───────────────────────────────────────────

/** Vier Fächer in einer runden Mauer, je Stufe: Flechtwerk, bemalter Putz, Marmor, Sandstein, Sandstein mit blauem Band. */
function pit(k: Kits, n: number) {
  const { b, x, a, M, S, far } = k, { P, s, up } = D[n], ri = 1.8 * s, ro = 2.03 * s, h = 0.8 * up, { mat, c } = stoneOf(k, n);
  b.within(frame(C.clone().setY(P)), () => {
    b.lathe(x.m.stone, [[ri + 0.02, 0.035], [0.001, 0.035]], far ? 10 : 24, () => shade(0xc9a070, 3)); // Lehmboden
    if (n === 2) {
      b.lathe(x.m.daub, [[ro - 0.02, 0], [ro - 0.02, h - 0.04]], far ? 12 : 30, () => new THREE.Color(far ? 0xb98a56 : 0xa87c4c), 1.6); wattle(x, (q, y, off) => pol(q / ro, ro + 0.02 + off * 0.8, y), 0, TAU * ro, 0.04, h - 0.03, 0.42, 0.034, 7000); b.lathe(x.m.daub, [[ri, h - 0.06], [ri, 0.02]], far ? 12 : 30, () => new THREE.Color(0xe0b47e), 1.6);
      b.lathe(x.m.daub, [[ro - 0.04, h - 0.05], [ro - 0.07, h + 0.02], [ri + 0.03, h + 0.02], [ri, h - 0.06]], far ? 12 : 30, () => new THREE.Color(0xf0cc96), 1.6);
    } else {
      const wallMat = n === 3 ? a.bronze.stone : n === 5 ? M.m.rubble : mat, tint = n === 3 ? new THREE.Color(B.PLASTER) : n === 5 ? new THREE.Color(0xffffff) : c(7010), seg = far ? 14 : 40;
      b.lathe(wallMat, [[ro, 0], [ro, h - 0.1]], seg, () => tint, n === 5 ? 2.7 : 1.6); b.lathe(n === 3 ? a.bronze.stone : mat, [[ri, h - 0.1], [ri, 0.02]], seg, () => c(7011), 1.6);
      arcStones(b, mat, { r0: ri - 0.02, r1: ro + 0.07, y0: h - 0.1, y1: h + 0.02, a0: 0, a1: TAU }, 0.62, (q) => c(q), 7020 + n, { outer: true, bev: 0.02 });
      if (n === 3) { b.lathe(a.bronze.wood, [[ro + 0.004, 0.08], [ro + 0.012, 0.08], [ro + 0.012, 0.22], [ro + 0.004, 0.22]], seg, () => new THREE.Color(B.RED)); ringBand(b, a.m, ro + 0.01, 0.34, 0.58, A.BAND.meander, 44); }
      if (n === 4) ringBand(b, a.m, ro + 0.006, 0.3, 0.6, A.BAND.meander, 44);
      if (n === 6) { b.lathe(S.m.stone, [[ro + 0.004, 0.26], [ro + 0.012, 0.26], [ro + 0.012, 0.62], [ro + 0.004, 0.62]], seg, () => tone(REN_BLUE)); for (let i = 0; i < (far ? 0 : 28); i++) b.within(frame(pol((i / 28) * TAU, ro + 0.014, 0.44), (i / 28) * TAU), () => b.blob(S.r.brass, v3(0, 0, 0), 0.075, 0.075, 0.025, tone(REN_GOLD), 1, 1, 0, 8, 4)); }
    }
    for (const q of [0, 1]) b.within(frame(v3(0, 0, 0), (q * Math.PI) / 2), () => {
      if (n === 2) { b.block(x.m.daub, 0, h * 0.42, 0, ri * 2, h * 0.84, 0.09, new THREE.Color(0xe6bc86), 'x', 0.1); return; }
      for (const e of [-1, 1]) b.slab(mat, e > 0 ? 0.05 : -ri, e > 0 ? ri : -0.05, 0.02, h - 0.12, -0.05, 0.05, c(7040 + q * 2 + e), { bev: 0.012 });
    });
    if (n > 2) { b.slab(mat, -0.11, 0.11, 0.02, h + 0.06, -0.11, 0.11, c(7050), { bev: 0.02 }); b.blob(n > 3 ? a.m.gold : a.bronze.wood, v3(0, h + 0.15, 0), 0.1, 0.1, 0.1, new THREE.Color(n > 3 ? 0xf0c050 : B.RED), 1, 1, 0, 10, 7); }
  });
}
/** Korn: sanft gewölbter Haufen im Fach hinten rechts, dazu lose Körner und eine Schaufel. */
function grain({ b, x, t, far }: Kits, fill: number, seed: number) {
  const IN = 1.8, H = lerp(0.2, 0.84, fill), N = far ? 3 : 14, gold = [0xf0c65a, 0xe6b448, 0xf8d878, 0xdca63c];
  const at = (i: number, j: number) => { const a = lerp(Math.PI / 2, Math.PI, j / N), r = (i / N) * (IN - 0.03), px = Math.max(0.05, Math.sin(a) * r), pz = Math.min(-0.05, Math.cos(a) * r), d = Math.hypot(px - 0.76, pz + 0.76); return v3(px, Math.max(0.05, H * (0.62 + 0.38 * (1 - Math.min(1, d) ** 2)) + (far ? 0 : (hash01(i * 7 + j * 31 + seed) - 0.5) * 0.02)), pz); };
  b.grid(x.m.stone, range(0, N, N), range(0, N, N), (j, i) => { const p = at(i, j); return { p, uv: [p.x * 1.4, p.z * 1.4], c: pick(gold, i * 5 + j * 3) }; }, { flip: true });
  if (far) return;
  for (let i = 0; i < 200; i++) { const s = seed + i * 3, p = at(hash01(s) ** 0.5 * N, hash01(s + 1) * N); b.blob(x.m.stone, p.add(v3(0, 0.008, 0)), 0.022, 0.014, 0.014, pick(gold, s), s, 1, 0, 4, 3); }
  b.beam(t.m.wood, v3(0.62, H * 0.95, -0.6), v3(0.95, H + 0.62, -0.32), 0.045, 0.045, new THREE.Color(0xd8a868), { bevel: 0.3 }); b.block(t.m.wood, 0.56, H * 0.95, -0.65, 0.22, 0.05, 0.28, new THREE.Color(0xc99458), 'z', 0.2);
}

// ── Vorräte ─────────────────────────────────────────

const WARES: Ware[] = ['band', 'wave', 'red', 'cream'];
/** Hängendes unter der Decke: Schinken, Fisch, Dörrfleisch. Ursprung = Knoten am Balken. */
function hanging({ t, b, far }: Kits, i: number, seed: number) {
  if (i % 3 === 0) { ham(t, 0.6, 'cured', seed); return; }
  if (!far) t.tube(t.m.rope, [v3(0, 0.02, 0), v3(0.01, -0.06, 0), v3(0, -0.13, 0)], 0.01, v3(1, 0, 0), shade(ROPE, i), { sides: 4 });
  if (i % 3 === 1) b.within(frame(v3(0, -0.46, 0)), () => fish(t, 0.66, seed)); else b.within(frame(v3(0, -0.11, 0)), () => jerky(t, 0.56, 0.11, seed));
}
/** Ein Feld eines Speicherbodens, 1,4 m breit, Tiefe etwa 0,8 m; Ursprung = Mitte am Boden. */
function shelf(k: Kits, n: number, kind: number, seed: number) {
  const { b, a, M } = k, P = M.m.parts, spots = [-0.46, 0, 0.46];
  if (kind === 0) for (const [i, px] of spots.entries()) { if (n === 3) B.jar(b, a.bronze, v3(px, 0, i % 2 ? -0.1 : 0.1), 0.72, seed + i, { handles: false }); else if (n === 4) A.amphora(b, a.m, v3(px, 0, i % 2 ? -0.1 : 0.1), 0.95, seed + i); else if (i !== 1) { const at = v3(px * 0.8, 0, 0); if (k.far) b.lathe(P.wood, [[0.2, 0], [0.25, 0.4], [0.2, 0.8], [0.001, 0.8]], 6, () => shade(0xb98350, seed + i)); if (!k.far) barrel(b, P, at, 0.8, seed + i); } }
  else if (kind === 1) { for (const [i, px] of spots.entries()) sack(b, P, v3(px, 0, i % 2 ? -0.06 : 0.1), 0.72, seed + i); if (n > 4) for (const px of [-0.23, 0.23]) sack(b, P, v3(px, 0.56, 0), 0.6, seed + 9 + px, true); }
  else {
    // Käselaibe auf einem Bord, darunter Körbe
    b.block(P.wood, 0, 0.6, 0, 1.3, 0.05, 0.5, shade(0xb98d5e, seed), 'x', 0.1); for (const s of [-1, 1]) b.block(P.wood, s * 0.6, 0.29, 0, 0.06, 0.58, 0.44, shade(0xa67c50, seed + s), 'y', 0.1);
    for (const [i, px] of [-0.4, 0, 0.4].entries()) for (let j = 0; j < (n > 4 ? 3 : 2); j++) b.within(frame(v3(px, 0.625 + j * 0.135, 0)), () => b.lathe(P.stone, [[0.16, 0], [0.185, 0.03], [0.185, 0.1], [0.16, 0.13], [0.001, 0.13]], k.far ? 7 : 14, () => shade([0xf0c050, 0xe8a83c, 0xf6e0a0][(i + j) % 3], seed + i + j, 0.05)));
    for (const px of [-0.3, 0.3]) b.lathe(P.wood, [[0.001, 0.02], [0.14, 0.02], [0.2, 0.3], [0.001, 0.34]].map(([r, y]) => [r, y] as [number, number]), k.far ? 6 : 10, (_q, i) => shade(i > 1 ? (px < 0 ? 0xc94a38 : 0xe2bc52) : 0xc08a50, seed), 1);
  }
}
const BASKETS = [{ at: v3(-1.4, 0, 3.05), r: 0.3, h: 0.38, tones: [0xc22f3c, 0xa82448, 0xd9484a, 0x7a2a5c] }, { at: v3(-2.05, 0, 2.55), r: 0.33, h: 0.42, tones: [0xb57a42, 0xc98f52, 0x9a6234] }, { at: v3(-2.7, 0, 1.95), r: 0.28, h: 0.36, tones: [0xe2bc52, 0xc94a38, 0xb4b850] }];
const HANG = 26;
const stock = (n: number) => (k: Kits, fill: number) => {
  if (!fill) return;
  const { b, t, x, far } = k, { P, s, up, top, F } = D[n], y0 = n > 3 ? 0.05 : 0;
  b.within(frame(C.clone().setY(P + 0.01)).multiply(new THREE.Matrix4().makeScale(s, up, s)), () => { bay(t, 'berry', -1, 1, fill, 14000, 1.22); bay(t, 'apple', 1, 1, fill, 15000, 1.16); bay(t, 'root', -1, -1, fill, 16000, 1.16); grain(k, fill, 17000); });
  // Kranz unter der Decke, vorn bleibt der Blick frei
  const Y = (n === 2 ? 2.57 : top - 0.12), rr = n === 2 ? 2.22 : 2.18, N = far ? 16 : HANG;
  for (let q = 0; q < stocked(N, fill); q++) { const i = (q * 5) % N, a = ((i + 0.5) / N) * TAU; if (Math.cos(a) > 0.86) continue; b.within(frame(C.clone().add(pol(a, rr, Y)), a), () => hanging(k, i, 18000 + i * 7)); }
  if (n === 2) for (let q = 0; q < stocked(9, fill); q++) { const i = (q * 4) % 9, a = lerp(1.9, TAU - 1.9, i / 8); b.within(frame(C.clone().add(pol(a, 2.32, P))), () => pot(x, 'jar', WARES[i % 4], v3(0, 0, 0), 0.52, 18400 + i, { handles: 2 })); }
  // Speicherböden: acht Felder ringsum
  for (const [j, [y]] of F.entries()) for (let q = 0; q < stocked(8, fill); q++) { const i = (q * 3) % 8, a = (i / 8) * TAU; b.within(frame(C.clone().add(pol(a, 1.72, y + 0.01)), a), () => shelf(k, n, (i + j) % 3, 18500 + i * 9 + j * 90)); }
  // Hof
  for (const [i, q] of BASKETS.entries()) if (fill > 0.2 + i * 0.25) b.within(frame(q.at.clone().setY(y0)), () => basketFill(t, q.r, q.h, 18700 + i * 60, q.tones, 0.042, 34));
  if (n < 4) { for (const [i, [px, pz]] of [[-3.35, 1.4], [-3.45, 0.9]].entries()) if (fill > 0.4 + i * 0.4) b.within(frame(v3(px, 0, pz), 0.3, 0, 0.08), () => sheaf(t, 0.95, 0.15, 18810 + i, { plume: true, blades: 40 })); }
  else for (const [i, [px, pz]] of [[-3.3, 1.3], [-3.55, 0.75], [-3.12, 0.85]].entries()) if (fill > 0.2 + i * 0.25) sack(b, k.M.m.parts, v3(px, y0, pz), 0.7, 18820 + i);
};

// ── Drehkran ────────────────────────────────────────

const MAST = v3(2.2, 0, 3.0), L = 1.45, TIP = 2.62, DRUM = 1.05, Q0 = Math.atan2(1.0, -1.05), Q1 = Math.atan2(-1.2, -0.8) + TAU, T = 36, SLING = 0.8, DOCK = 0.6;
const DRAY = MAST.clone().add(pol(Q0, L, 0)), STONE = MAST.clone().add(pol(Q1, L, 0));
const turn = (t: number) => track(cycle(t, T), [[6, Q0], [13, Q1], [24, Q1], [31, Q0]]), low = (n: number) => bedOf(n) + (n > 3 ? 0.055 : 0.005);
const liftAt = (n: number, t: number) => track(cycle(t, T), [[2, low(n)], [6, 1.25], [13, 1.25], [16.5, DOCK], [20, DOCK], [24, 1.25], [31, 1.25], [35, low(n)]]);
const craneTone = (n: number) => [0, 0, 0xc49a6a, B.RED, 0xa9764a, 0x4a7a5c, 0x3f6f9a][n];
function crane(k: Kits, n: number) {
  const { b, x, t, a, M, S, far } = k, w = (s: number) => shade(craneTone(n), s, 0.06), metal = n === 2 ? t.m.rope : n < 5 ? a.m.bronze : n === 6 ? S.r.brass : M.m.iron, mc = new THREE.Color([0, 0, ROPE, B.BRONZE, 0xe0a458, 0x77726e, REN_GOLD][n]), y0 = 0.16;
  b.block(x.m.wood, 0, (3.0 + y0) / 2, 0, 0.17, 3.0 - y0, 0.17, w(1), 'y', n === 2 ? 0.35 : 0.12);
  b.beam(x.m.wood, v3(0, 2.3, 0.05), v3(0, TIP + 0.02, L - 0.16), 0.11, 0.13, w(2), { bevel: 0.15 }); b.beam(x.m.wood, v3(0, 1.45, 0.06), v3(0, 2.42, 0.72), 0.09, 0.1, w(3), { bevel: 0.15 });
  b.beam(metal, v3(0, 2.94, 0.06), v3(0, TIP + 0.08, L - 0.2), 0.035, 0.035, mc, { bevel: 0 });
  // Gabel mit Rolle an der Spitze, Rolle am Mast, Lager der Trommel
  for (const s of [-1, 1]) { b.block(metal, s * 0.075, TIP, L - 0.13, 0.025, 0.12, 0.26, mc, 'z', 0); b.block(metal, s * 0.075, TIP + 0.08, 0.15, 0.025, 0.1, 0.24, mc, 'z', 0); b.block(x.m.wood, s * 0.15, DRUM, 0.17, 0.05, 0.16, 0.36, w(5 + s), 'z', 0.1); }
  b.block(x.m.wood, 0, DRUM - 0.12, 0.05, 0.38, 0.09, 0.12, w(8), 'x', 0.1);
  if (!far) for (const [y, z] of [[TIP, L - 0.09], [TIP + 0.08, 0.22]]) b.within(frame(v3(0, y, z)), () => wheelOf(k, n, 0.09));
  b.tube(t.m.rope, [v3(0, TIP + 0.09, L - 0.09), v3(0, TIP + 0.17, 0.22)], [far ? 0.03 : 0.02], new THREE.Color(ROPE), 6); b.tube(t.m.rope, [v3(0, TIP + 0.08, 0.31), v3(0, DRUM, 0.25 + 0.1)], [far ? 0.03 : 0.02], new THREE.Color(ROPE), 6);
  if (!far) for (const y of [0.5, 1.75, 2.85]) b.block(metal, 0, y, 0, 0.2, 0.09, 0.2, mc, 'y', 0.05);
  b.blob(n > 3 ? a.m.gold : x.m.wood, v3(0, 3.08, 0), 0.1, 0.1, 0.1, new THREE.Color(n > 3 ? 0xf0c050 : 0xd8b080), 1, 1, 0, 10, 7);
}
const drumPart = (k: Kits) => {
  const { b, x, t, far } = k; b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => { b.lathe(x.m.wood, [[0.001, -0.22], [0.05, -0.22], [0.05, -0.12], [0.085, -0.12], [0.085, 0.12], [0.05, 0.12], [0.05, 0.22], [0.001, 0.22]], far ? 6 : 14, () => shade(0xc89a62, 2)); });
  if (!far) for (let i = 0; i < 6; i++) t.coil(v3(-0.09 + i * 0.036, 0, 0), v3(1, 0, 0), 0.09, 1, 0.017, 60 + i);
  for (const s of [-1, 1]) { b.block(k.M.m.iron, s * 0.23, 0, 0.12 * s, 0.03, 0.04, 0.28, new THREE.Color(0x8a7a68), 'z', 0.1); b.block(x.m.wood, s * 0.32, 0, 0.24 * s, 0.18, 0.045, 0.045, shade(0xe0b880, 4), 'x', 0.2); }
};
function load(k: Kits) {
  const { b, t, far } = k; b.within(frame(v3(0, -SLING, 0)), () => { basket(t, 0.29, 0.36, 7200, false, 0x8f6638); basketFill(t, 0.29, 0.36, 7210, [0xe2bc52, 0xc94a38, 0xb4b850, 0xdc8a44], 0.055, 20); });
  for (let i = 0; i < 3; i++) b.tube(t.m.rope, [v3(0, 0, 0), pol((i / 3) * TAU + 0.4, 0.29, 0.36 - SLING)], [far ? 0.022 : 0.013], new THREE.Color(0xf0cb94), 5);
}
const craneParts = (n: number): NonNullable<StageSpec['moving']> => {
  const hook0 = low(n) + SLING, at = (r: number, y: number) => MAST.clone().add(pol(Q0, r, y)), shift = (o: THREE.Object3D, r: number, q: number, dy = 0) => { const p = pol(q, r, 0).sub(pol(Q0, r, 0)); o.position.set(p.x, dy, p.z); };
  return [
    { name: 'kran', at: MAST.clone(), ry: Q0, build: (k) => crane(k, n), move: (o, t) => { o.rotation.y = turn(t); } },
    { name: 'trommel', at: at(0.25, DRUM), ry: Q0, build: drumPart, move: (o, t) => { shift(o, 0.25, turn(t)); o.rotation.set(liftAt(n, t) / 0.09, turn(t), 0, 'YXZ'); } },
    { name: 'seil', at: at(L, TIP), build: ({ b, t }) => b.tube(t.m.rope, [v3(0, 0, 0), v3(0, hook0 - TIP, 0)], [b.far ? 0.03 : 0.02], new THREE.Color(ROPE), 6), move: (o, t) => { shift(o, L, turn(t)); o.scale.y = (TIP - liftAt(n, t) - SLING) / (TIP - hook0); } },
    { name: 'korb', at: at(L, hook0), build: load, move: (o, t) => { shift(o, L, turn(t), liftAt(n, t) - low(n)); o.rotation.y = turn(t) + 0.06 * Math.sin(t * 0.8) * Math.min(1, Math.max(0, liftAt(n, t) - DOCK - 0.05)); } },
  ];
};

// ── Gemeinsames ─────────────────────────────────────

/** Innenseite einer Wand mit Bogenöffnung; Ursprung = Mitte unten, schaut nach +Z. */
function liner(b: Kits['b'], mat: THREE.Material, w: number, h: number, g: { y: number; w: number; h: number; arch: 'point' | 'round' }, c: THREE.Color, tile: number) {
  const W = w / 2, G = g.w / 2, rise = g.arch === 'point' ? g.w * 0.866 : G, y0 = g.y + g.h - rise, q = (x0: number, x1: number, a: number, e: number) => b.quad(mat, v3(x0, a, 0), v3(x1, a, 0), v3(x1, e, 0), v3(x0, e, 0), c, tile, [0, 0], [0.8, 0.72]);
  q(-W, -G, 0, h); q(G, W, 0, h); if (g.y > 0.02) q(-G, G, 0, g.y);
  const P = archLine(g.w, g.arch, b.far ? 4 : 10); for (let i = 0; i < P.length - 1; i++) b.quad(mat, v3(P[i].x, y0 + P[i].y, 0), v3(P[i + 1].x, y0 + P[i + 1].y, 0), v3(P[i + 1].x, h, 0), v3(P[i].x, h, 0), c, tile, [0, 0], [0.8, 0.72]);
}
/** Runder Kern in der Mitte eines Speicherbodens, mit gemalter Tür. */
function core(k: Kits, n: number, y0: number, y1: number, mat: THREE.Material, c: number) {
  const { b, x, far } = k, r = 1.12; b.lathe(mat, [[r, y0], [r, y1]], far ? 10 : 26, () => new THREE.Color(c), 2.2);
  for (let i = 0; i < (far ? 0 : 4); i++) b.within(frame(pol((i / 4) * TAU + Math.PI / 4, r, y0), (i / 4) * TAU + Math.PI / 4), () => b.block(x.m.wood, 0, (y1 - y0) / 2, 0, 0.14, y1 - y0, 0.12, shade(craneTone(n), i, 0.06), 'y', 0.1));
}
/** Decke der Halle: Bohlen auf Balken, von unten zu sehen, mit Haken für das Hängende. */
function ceiling({ b, x, far }: Kits, n: number, y: number, r: number) {
  polySlab(b, x.m.wood, r, y - 0.02, y, (i) => shade(0xc49a6a, i, 0.05), { under: true });
  for (let i = 0; i < (far ? 4 : 8); i++) { const a = (i / 8) * TAU * (far ? 2 : 1); b.beam(x.m.wood, pol(a, 0.25, y - 0.09), pol(a, r - 0.06, y - 0.09), 0.12, 0.14, shade(craneTone(n), 40 + i, 0.05), { bevel: 0.1 }); }
  if (!far) for (let i = 0; i < 16; i++) b.beam(x.m.wood, pol((i / 16) * TAU, 2.18 / Math.cos(Math.PI / 16), y - 0.1), pol(((i + 1) / 16) * TAU, 2.18 / Math.cos(Math.PI / 16), y - 0.1), 0.05, 0.05, shade(0xa67c50, i), { bevel: 0, ends: false });
}
/** Fisch auf der Spitze: bis Stufe 3 bemalt, danach vergoldet. */
const emblem = ({ b, t, x, a }: Kits, n: number, y: number, len = 1.25) => { b.beam(n > 3 ? a.m.gold : x.m.wood, v3(0, y - 0.35, 0), v3(0, y + 0.05, 0), 0.07, 0.07, new THREE.Color(n > 3 ? A.GOLD : 0xc49a6a), { bevel: 0.2 }); b.within(frame(v3(0, y + 0.14, 0.02), 0, 0, -1.45), () => b.within(frame(v3(0, -len * 0.05, 0)), () => fish(t, len, 18400, n > 3 ? [0xe8a828, 0xffe08a, 0xd98a1c] : undefined))); };
function gear(k: Kits, n: number) {
  const { b, t } = k, { mat, c } = stoneOf(k, n), y = n > 3 ? 0.05 : 0;
  for (const [i, q] of BASKETS.entries()) b.within(frame(q.at.clone().setY(y)), () => basket(t, q.r, q.h, 13840 + i, false, 0x8f6638));
  b.within(frame(DRAY.clone().setY(y), Q0 + Math.PI / 2), () => dray(k, n, 7300));
  b.slab(mat, MAST.x - 0.24, MAST.x + 0.24, 0, 0.17, MAST.z - 0.24, MAST.z + 0.24, c(7310), { bev: 0.04 });
  b.within(frame(STONE), () => { b.lathe(mat, [[0.42, 0], [0.4, 0.44], [0.46, 0.48], [0.46, DOCK - 0.03], [0.43, DOCK], [0.001, DOCK]], k.far ? 8 : 18, () => c(7320), 1.6); });
}

// ── Stufe 2: Rundbau unter Strohkegel ───────────────
function hut(k: Kits) {
  const { t, x, b, far } = k, m = x.m, { P, top } = D[2], rw = 2.6, eave = 2.86, ct = 5.85, roofAt = (a: number, q: number, lift = 0) => pol(a, eave * (1 - q) + 0.03 + lift, lerp(2.5, ct, Math.pow(Math.max(0, q), 0.94)));
  ground(k, R, outside);
  b.within(frame(C), () => {
    for (let i = 0; i < (far ? 14 : 34); i++) { const N = far ? 14 : 34, a = (i / N) * TAU; b.within(frame(pol(a, 2.74, 0.1), a), () => t.pebble(v3(0, 0, 0), (TAU * 2.74) / N / 1.75, 0.18, 0.2, 7400 + i)); }
    b.lathe(m.daub, [[2.75, P - 0.05], [2.68, P], [0.001, P]], far ? 14 : 36, () => new THREE.Color(0xe6c294), 1.8);
    // Rückwand aus Lehm, vorn offen zwischen den Pfosten
    const S = rw * (TAU - 3.7), at = roundWall(v3(0, P, 0), rw); daubWall(x, (s, y, off) => at(s + rw * 1.85, y, off), { s0: 0, s1: S, top: top - P + 0.1, seed: 7420, tint: 0xf9dcaa, dado: [0.35, EARTH_RED], cell: 0.34, posts: 1.1, footless: true });
    b.grid(m.daub, range(1.85, TAU - 1.85, far ? 6 : 20), [P, top + 0.05], (q, y) => ({ p: pol(q, rw - 0.24, y), uv: [q * 1.4, y / 1.8], c: new THREE.Color(0xe8c08a), s: 0.8 }), { flip: true }); if (!far) daubStripe(x, (s, y, off) => at(s + rw * 1.85, y, off), 0.2, S - 0.2, 1.25, 0.08, EARTH_RED, () => false, 0.08, 0.3);
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU, front = Math.cos(a) > -0.3; if (front) t.log(pol(a, rw - 0.06, P - 0.03), pol(a, rw - 0.06, top + 0.12), 0.11, 0.095, { mat: t.m.wood, tint: shade(0xe6b67c, i), seed: 7440 + i, seg: 12, rings: 6, stops: far ? [] : [1.0, 1.01, 1.2, 1.21], paint: (y) => (y > 1.005 && y < 1.205 ? new THREE.Color(EARTH_RED) : null) }); }
    for (let i = 0; i < 12; i++) log(x, pol((i / 12) * TAU, rw / 0.985, top + 0.06), pol(((i + 1) / 12) * TAU, rw / 0.985, top + 0.06), 0.085, 0.08, POLE, 7460 + i, 0.01, 'none');
    for (let i = 0; i < 16; i++) b.beam(m.wood, pol((i / 16) * TAU, 2.22 / Math.cos(Math.PI / 16), 2.59), pol(((i + 1) / 16) * TAU, 2.22 / Math.cos(Math.PI / 16), 2.59), 0.05, 0.05, shade(0xa67c50, i), { bevel: 0, ends: false }); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + 0.39; b.beam(m.wood, pol(a, rw, 2.64), pol(a + Math.PI, rw, 2.64), 0.09, 0.09, shade(0xb98d5e, i), { bevel: 0.2 }); }
    b.lathe(m.straw, [[0.08, ct - 0.2], [eave - 0.06, 2.47]], far ? 12 : 32, () => new THREE.Color(0xe0b468), 1);
    thatch(x, (u, q) => roofAt(u / eave, q), { S: TAU * eave, closed: true, courses: 8, run: 4.4, thick: 0.2, seed: 7480, density: 0.24, cell: 0.34 });
    b.within(frame(v3(0, ct - 0.05, 0)), () => { b.blob(m.straw, v3(0, 0.05, 0), 0.26, 0.3, 0.26, shade(0xf0c878, 1), 1, 1, 0.05, 12, 7); if (!far) t.coil(v3(0, 0.02, 0), v3(0, 1, 0), 0.25, 3, 0.022, 7490); }); emblem(k, 2, ct + 0.55);
  });
  pit(k, 2); gear(k, 2); for (const p of LIGHTS) torch(t, p, 7495 + p.x);
}
const LIGHTS = [v3(-3.35, 0, 0.25), v3(3.35, 0, 0.35)];

// ── Stufe 3: rote Säulen, Hörner, Lehmkuppel ────────
function minoan(k: Kits) {
  const { a, b, far } = k, m = a.bronze, { P, top, F } = D[3], [L0, O] = F[0], roof = O + 0.52;
  ground(k, R, outside, 50);
  b.within(frame(C), () => {
    polySlab(b, m.stone, 2.96, 0, P - 0.15, (i) => pick(B.STONE_TONES, i)); polySlab(b, m.stone, 2.8, P - 0.15, P, (i) => shade(B.LIMESTONE, i, 0.03));
    const ring = (r: number, y0: number, y1: number, s: number) => { for (let i = 0; i < 8; i++) { const p = corner(r, i, 0); B.column(b, m, p.x, p.z, y0, y1, s, 7500 + i + y0); } };
    ring(AP - 0.14, P, top - 0.02, 0.78); ring(AP - 0.16, L0, O - 0.02, 0.62); ceiling(k, 3, top, AP - 0.2);
    // Decke mit bemaltem Rand: blauer Balken, Scheiben, gelber Balken
    polySlab(b, m.plaster, AP + 0.02, top, L0, () => new THREE.Color(B.CREAM), { under: true }); polySlab(b, m.wood, AP + 0.09, top + 0.03, top + 0.14, () => new THREE.Color(B.BLUE), { under: true, r0: AP - 0.05 }); polySlab(b, m.wood, AP + 0.09, L0 - 0.13, L0 - 0.02, () => new THREE.Color(B.OCHRE), { under: true, r0: AP - 0.05 });
    if (!far) eachSide(b, AP + 0.02, (top + L0) / 2, (j, w) => { for (let i = 0; i < 6; i++) b.within(frame(v3(lerp(-w / 2, w / 2, (i + 0.5) / 6), 0, 0.01), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.075, 0], [0.075, 0.025], [0.001, 0.035]], 10, () => new THREE.Color((i + j) % 2 ? B.RED : B.BLUE))); });
    core(k, 3, L0, O, m.plaster, 0xf6dfb6); b.lathe(m.wood, [[1.13, L0 + 0.5], [1.14, L0 + 0.5], [1.14, L0 + 0.66], [1.13, L0 + 0.66]], far ? 10 : 26, () => new THREE.Color(B.RED));
    // Dach mit Hörnern, darauf die Kuppel aus Lehm
    polySlab(b, m.wood, AP - 0.02, O - 0.03, O + 0.05, () => new THREE.Color(B.OCHRE), { under: true }); eachSide(b, AP - 0.02, O, (j, w) => b.within(new THREE.Matrix4().makeScale(1, 0.72, 1), () => B.entablature(b, m, w + 0.03, 7530 + j)));
    polySlab(b, m.plaster, AP - 0.06, O, roof, () => new THREE.Color(B.PLASTER)); eachSide(b, AP - 0.12, roof, (j) => { B.horns(b, m, v3(0, 0, 0), 0.62); if (!far) b.within(frame(v3(0, 0, 0), Math.PI / 8), () => B.horns(b, m, v3(0, 0, 0.14), 0.42)); void j; });
    b.lathe(m.plaster, [[2.0, roof], [2.0, roof + 0.3], [1.92, roof + 0.62], [1.7, roof + 1.0], [1.32, roof + 1.36], [0.8, roof + 1.62], [0.3, roof + 1.74], [0.001, roof + 1.76]], far ? 14 : 40, (_q, i) => new THREE.Color(i < 1 ? B.CREAM : B.PLASTER), 2.2);
    for (const [r, y, c] of [[2.015, roof + 0.12, B.RED], [1.8, roof + 0.88, B.BLUE]] as const) b.lathe(m.wood, [[r - 0.02, y - 0.07], [r + 0.02, y - 0.07], [r - 0.01, y + 0.07], [r - 0.06, y + 0.07]], far ? 14 : 40, () => new THREE.Color(c));
    b.lathe(m.stone, [[0.34, roof + 1.68], [0.34, roof + 1.86], [0.001, roof + 1.9]], far ? 8 : 16, () => new THREE.Color(B.LIMESTONE)); emblem(k, 3, roof + 2.2);
  });
  pit(k, 3); gear(k, 3); for (const p of LIGHTS) B.brazier(b, m, p);
}

// ── Stufe 4: Tholos ─────────────────────────────────
const clear = (x: number, z: number) => Math.hypot(x, z + 0.9) > 3.3, EDGE: Array<[number, number]> = [[-1.2, 1.2]];
function tholos(k: Kits) {
  const { a, b, far } = k, { m } = a, { P, top, F } = D[4], [L0, O] = F[0], N = 10, seg = far ? 14 : 44;
  ground(k, R, outside, 30); court(k, 4, 3.95, 0.68, clear, EDGE);
  b.within(frame(C), () => {
    for (const [r, y0, y1] of [[3.08, 0, 0.18], [2.92, 0.18, 0.34], [2.77, 0.34, P]]) arcStones(b, m.marble, { r0: r - 0.4, r1: r, y0, y1, a0: 0, a1: TAU }, 0.85, (s) => A.marble(s), 7600 + r * 9, { outer: true, inner: false, bev: 0 }); b.lathe(m.marble, [[2.5, P - 0.004], [0.001, P - 0.004]], seg, () => A.marble(7605), 1.6);
    const cols = (r: number, y: number, H: number, R0: number) => { for (let i = 0; i < N; i++) { const p = pol(((i + 0.5) / N) * TAU, r, 0); A.column(b, m, p.x, p.z, y, H, R0, 7610 + i, far ? 6 : 12); } };
    cols(2.42, P, top - P, 0.17); ceiling(k, 4, top, 2.3); const y1 = ringEntablature(b, m, 2.62, top, 0.42, N, 7630, 40);
    b.lathe(m.marble, [[2.6, y1 - 0.02], [2.66, L0], [0.001, L0]], seg, () => A.marble(7640), 1.6);
    cols(2.36, L0, O - L0, 0.145); core(k, 4, L0, O, m.ashlar, 0xf6ecd8); b.lathe(k.x.m.wood, [[2.4, O + 0.03], [2.4, O + 0.01], [0.9, O + 0.01]].reverse() as Array<[number, number]>, seg, () => new THREE.Color(0xc49a6a));
    for (let i = 0; i < 24; i++) if (!far) b.beam(k.x.m.wood, pol((i / 24) * TAU, 1.1, O - 0.06), pol((i / 24) * TAU, 2.3, O - 0.06), 0.08, 0.1, shade(0xa9764a, i), { bevel: 0 });
    const y2 = ringEntablature(b, m, 2.54, O, 0.56, N, 7660, 40); tileCone(b, m, 2.86, y2 - 0.02, 1.7, 28, 6, 7680); emblem(k, 4, y2 + 2.5, 1.35);
  });
  pit(k, 4); gear(k, 4); for (const p of LIGHTS) A.lampStand(b, m, p.clone().setY(0.05), 1.15);
}

// ── Stufe 5: Kornturm ───────────────────────────────
function tower(k: Kits) {
  const { b, M, far } = k, { m } = M, { P, top, F } = D[5], T5 = F[1][1] + 0.3, stone = (s: number) => pick(QUOIN, s), arch = (y: number, w: number, h: number): Gap => ({ x: 0, y, w, h, arch: 'point', kind: 'open', T: 0.34 });
  ground(k, R, outside, 30); court(k, 5, 3.95, 0.6, clear, EDGE);
  b.within(frame(C), () => {
    polySlab(b, m.stone, 3.02, 0, P - 0.16, stone); polySlab(b, m.stone, 2.84, P - 0.16, P - 0.012, (i) => stone(i + 9));
    const gaps = [arch(0, 1.56, 2.5), arch(F[0][0] - P, 1.2, 1.72), arch(F[1][0] - P, 1.2, 1.6)], white = new THREE.Color(0xf4e6c6);
    eachSide(b, AP, P, (j, w) => {
      wall(M, w, T5 - P, gaps, 7700 + j, { dry: true }); cornice(M, w, F[0][0] - P - 0.22, 7710 + j); cornice(M, w, F[1][0] - P - 0.22, 7720 + j);
      for (const g of gaps.slice(1)) b.slab(m.stone, -0.62, 0.62, g.y, g.y + 0.16, -0.3, 0.02, stone(j + g.y), { bev: 0.02 });
      // Eckpfeiler mit Abstufung
      b.within(frame(v3(w / 2, 0, 0), Math.PI / 8), () => { for (const [d, y0, y1] of [[0.26, 0, 1.5], [0.17, 1.5, 3.4], [0.1, 3.4, T5 - P - 0.4]]) { b.slab(m.stone, -0.17, 0.17, y0, y1, -0.1, d, stone(j * 3 + y0), { bev: 0.02 }); b.quad(m.stone, v3(-0.17, y1, d), v3(0.17, y1, d), v3(0.17, y1 + 0.16, -0.02), v3(-0.17, y1 + 0.16, -0.02), stone(j + 5)); } });
    });
    for (let j = 0; j < 8; j++) b.within(frame(pol((j / 8) * TAU, AP - 0.34, 0), (j / 8) * TAU + Math.PI), () => { const w = 2 * (AP - 0.34) * Math.tan(Math.PI / 8); for (const [i, [y0, y1]] of [[P, top], ...F].entries()) b.within(frame(v3(0, y0, 0)), () => liner(b, m.stone, w, y1 - y0, { y: 0, w: gaps[i].w, h: gaps[i].h, arch: 'point' }, white, 1.8)); });
    ceiling(k, 5, top, AP - 0.34); for (const [i, [y0, y1]] of F.entries()) { polySlab(b, m.wood, AP - 0.32, (i ? F[0][1] : top) + 0.01, y0, (j) => shade(0xc49a6a, j, 0.05), { under: true }); core(k, 5, y0, y1, m.plaster, 0xf0dcb4); } polySlab(b, m.stone, AP - 0.05, F[1][1], T5 + 0.02, (j) => stone(j), { under: true });
    // Kranz mit Zinnen, darüber das Schieferdach auf einem Trommelgeschoss
    eachSide(b, AP, T5, (j) => cornice(M, 2.2, -0.12, 7740 + j, true, 0.18)); for (let j = 0; j < 8; j++) battlement(M, corner(AP + 0.02, j - 1, T5 + 0.1), corner(AP + 0.02, j, T5 + 0.1), 7750 + j, 0.26, 0.3, 0.72);
    b.lathe(m.plaster, [[1.95, T5], [1.95, T5 + 0.95]], far ? 12 : 32, () => new THREE.Color(0xf2e2c0), 2.4); if (!far) for (let i = 0; i < 12; i++) b.within(frame(pol((i / 12) * TAU, 1.95, T5), (i / 12) * TAU), () => b.block(m.wood, 0, 0.48, 0.0, 0.12, 0.95, 0.08, shade(0x8f5a38, i), 'y', 0.1));
    b.within(frame(v3(0, T5 + 0.88, 0)), () => coneRoof(M, 2.3, 2.75, 7770, SLATE, m.stone)); b.lathe(k.a.m.gold, [[0.12, T5 + 3.5], [0.16, T5 + 3.62], [0.05, T5 + 3.72], [0.13, T5 + 3.84], [0.001, T5 + 3.96]], far ? 7 : 14, () => new THREE.Color(A.GOLD)); emblem(k, 5, T5 + 4.35, 1.4);
    for (const s of [-1, 1]) b.within(frame(corner(AP + 0.24, s < 0 ? -1 : 0, 2.35), (s * Math.PI) / 8), () => cresset(M));
    // Treppenturm hinten
    b.within(frame(pol(2.55, 2.75, 0)), () => { drum(M, () => 0.56, 0, 7.7, [2, 4.2, 6.2].map((y) => ({ a: 2.4, y, w: 0.16, h: 0.8 })), 7780); b.within(frame(v3(0, 7.65, 0)), () => coneRoof(M, 0.72, 1.35, 7790, SLATE, m.stone)); });
  });
  pit(k, 5); gear(k, 5);
}

// ── Stufe 6: Kuppelbau ──────────────────────────────
function rotunda(k: Kits) {
  const { S, b, far } = k, { m } = S, { P, top, F } = D[6], T6 = F[1][1] + 0.16, stone = (s: number) => pick(ASHLAR_TONES, s), kc = 0.8;
  ground(k, R, outside, 26); court(k, 6, 3.95, 0.7, clear, EDGE);
  b.within(frame(C), () => {
    polySlab(b, m.stone, 3.08, 0, 0.16, stone); polySlab(b, m.stone, 2.94, 0.16, 0.3, (i) => stone(i + 5)); polySlab(b, m.stone, 2.8, 0.3, P, (i) => stone(i + 9));
    const floors: Array<[number, number, number, number]> = [[P, F[0][0], 1.56, top - P - 0.18], [F[0][0], F[1][0], 1.3, 1.86], [F[1][0], T6 + 0.02, 1.3, 1.76]], cream = new THREE.Color(0xf8e8c8);
    for (const [i, [y0, y1, gw, gh]] of floors.entries()) {
      eachSide(b, AP, y0, (j, w) => {
        facade(S, w, y1 - y0, [{ x: 0, y: 0, w: gw, h: gh, kind: 'open', T: 0.32 }], 7800 + i * 20 + j, i ? {} : { mat: 'stone', tint: 0xecd09a }); if (i) { stringCourse(S, w + 0.12, -0.16, 7810 + i + j, 0.14, 0.2); if (!far) balustrade(S, v3(-gw / 2, 0.0, -0.14), v3(gw / 2, 0.0, -0.14), 7820 + j, { h: 0.42, ends: [false, false], gap: 0.22 }); }
        b.within(frame(v3(w / 2, 0, 0), Math.PI / 8), () => { b.slab(m.stone, -0.13, 0.13, 0, y1 - y0 - 0.16, -0.08, 0.05, stone(j + i), { bev: 0.01 }); if (!far) pilaster(S, 0, 0.0, y1 - y0 - 0.17, 0.2, 7830 + j + i); });
      });
      for (let j = 0; j < 8; j++) b.within(frame(pol((j / 8) * TAU, AP - 0.32, y0), (j / 8) * TAU + Math.PI), () => liner(b, m.plaster, 2 * (AP - 0.32) * Math.tan(Math.PI / 8), (i ? F[i - 1][1] : top) - y0, { y: 0, w: gw, h: gh, arch: 'round' }, cream, 2.2));
    }
    ceiling(k, 6, top, AP - 0.32); for (const [i, [y0, y1]] of F.entries()) { polySlab(b, m.wood, AP - 0.3, (i ? F[0][1] : top) + 0.01, y0, (j) => shade(0xb08050, j, 0.05), { under: true }); core(k, 6, y0, y1, m.plaster, 0xf6e6c4); } polySlab(b, m.stone, AP - 0.05, F[1][1], T6, (j) => stone(j), { under: true });
    // Sternenfries, Balustrade mit Obelisken, Kuppel mit Laterne
    eachSide(b, AP, T6, (j, w) => b.within(new THREE.Matrix4().makeScale(1, kc, kc), () => starCornice(S, w, 0, 7850 + j, { corner: 0.1, stars: 0.5 }))); const y = T6 + 0.7 * kc; polySlab(b, m.stone, AP + 0.26, y - 0.02, y + 0.07, (j) => stone(j + 3), { under: true });
    for (let j = 0; j < 8; j++) { if (!far) balustrade(S, corner(AP, j - 1, y + 0.07), corner(AP, j, y + 0.07), 7870 + j, { h: 0.46, ends: [false, false], gap: 0.26 }); b.within(frame(corner(AP, j, y + 0.07), ((j + 0.5) / 8) * TAU), () => { if (!far) b.slab(m.stone, -0.13, 0.13, 0, 0.5, -0.13, 0.13, stone(j), { bev: 0.02 }); b.beam(m.stone, v3(0, far ? 0 : 0.5, 0), v3(0, 1.05, 0), 0.19, 0.19, stone(j + 7), { w1: 0.05, h1: 0.05, bevel: 0 }); if (!far) b.blob(S.r.brass, v3(0, 1.1, 0), 0.075, 0.075, 0.075, tone(REN_GOLD), 1, 1, 0, 8, 5); }); }
    polySlab(b, m.stone, 2.1, y + 0.05, y + 0.62, () => tone(REN_BLUE)); polySlab(b, m.stone, 2.2, y + 0.62, y + 0.74, (j) => stone(j + 13), { under: true }); if (!far) eachSide(b, 2.1, y + 0.34, () => { for (const px of [-0.45, 0, 0.45]) b.within(frame(v3(px, 0, 0.012)), () => b.blob(S.r.brass, v3(0, 0, 0), 0.1, 0.1, 0.03, tone(REN_GOLD), 1, 1, 0, 8, 4)); });
    b.within(frame(v3(0, y + 0.76, 0)), () => { dome(S, 2.02, 1.75, 8, 7890); b.within(frame(v3(0, 1.74, 0)), () => { const e = domeLantern(S, 0.36, 0.72, 7895); emblem(k, 6, e + 0.42, 1.4); }); });
    for (const s of [-1, 1]) b.within(frame(corner(AP + 0.08, s < 0 ? -1 : 0, 2.45), (s * Math.PI) / 8), () => cresset(S));
  });
  pit(k, 6); gear(k, 6);
}

// ── Tabelle ─────────────────────────────────────────
const work = [
  { at: [1.5, 3.55] as [number, number], face: 2.2, job: 'dreht die Kurbel des Krans', path: [[1.2, 4.3], [1.5, 3.55]] as Array<[number, number]> },
  { at: [-0.45, 2.72] as [number, number], face: Math.PI, job: 'holt Essen aus der Grube', path: [[-0.4, 4.2], [-0.45, 2.72]] as Array<[number, number]> },
];
const lights = (y: number, r: number) => LIGHTS.map((p) => ({ at: v3(p.x, y, p.z), r, h: 0.4, light: 4 })), wallLights = (r: number, y: number) => [-1, 1].map((s) => ({ at: corner(r, s < 0 ? -1 : 0, y).add(C), r: 0.09, h: 0.4, light: 4 }));
export const VORRATSGRUBE_STUFEN: Stages = {
  2: { key: 'vorratsgrube-2', distance: 58, build: hut, stock: stock(2), moving: craneParts(2), fires: lights(TORCH_H, 0.08), work },
  3: { key: 'vorratsgrube-3', distance: 60, build: minoan, stock: stock(3), moving: craneParts(3), fires: lights(0.84, 0.13), work },
  4: { key: 'vorratsgrube-4', distance: 62, build: tholos, stock: stock(4), moving: craneParts(4), fires: lights(1.27, 0.12), work },
  5: { key: 'vorratsgrube-5', distance: 64, build: tower, stock: stock(5), moving: craneParts(5), fires: wallLights(AP + 0.6, 2.47), work },
  6: { key: 'vorratsgrube-6', distance: 66, build: rotunda, stock: stock(6), moving: craneParts(6), fires: wallLights(AP + 0.44, 2.57), work },
};
