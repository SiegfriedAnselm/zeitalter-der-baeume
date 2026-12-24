// Werkzeuglager, Ausbaustufen 2–6 (s_toolstore). Immer dasselbe Bild: ein nach vorn offenes Giebelhaus, an der Rückwand hängen Reihe über Reihe Äxte, Hämmer, Sicheln und Sägen.
// Davor links der Amboss, rechts das Gestell mit den langen Werkzeugen, in der Mitte die Maschine der Epoche, die immer arbeitet:
// 2 und 3 ein Steinbohrer mit Bogen (Jungsteinzeit; Röhrenbohrer aus Bronze in Knossos), 4 ein Schleifstein mit Kurbel, 5 und 6 mit Tritt und Pleuel.
// Mit jeder Stufe hängen mehr Reihen Werkzeug an der Wand (2, 3, 4, 5, 6), erst Stein, dann Bronze, Eisen und Stahl. Zeichen: die riesige Axt am Giebel.
// 2 Langhaus unter Stroh, 3 Haus mit roten Säulen und Galerie, 4 Halle mit Tempelgiebel, 5 Zunfthaus aus Bruchstein, 6 Loggia mit Kuppel. Meter (Platz 4,5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { axes, crown, stoneWall } from './antikhof';
import * as B from './bronze';
import { anvil, grindstone, IRON, sparks, STEEL, tool, type Tool } from './esse';
import { cycle, track } from './fliessen';
import { finial } from './gotik';
import { daubDots, daubStripe, daubWall, flatWall, log, OCHRE as EARTH_RED, POLE, ridgeRoll, thatch } from './jungstein';
import { hash01 } from './kit';
import { club, rackArms, torch, TORCH_H, weaponRack } from './krieger';
import { stoneOf } from './krieger-stufen';
import { stocked } from './lager';
import { court, ground, hollow, trestle } from './lager-stufen';
import { coneRoof, cornice, cresset, drum, gableRoof, OAK, OAK_DARK, onFace, QUOIN, quoins, wall, type Box, type Gap } from './mittelalter';
import { ASHLAR_TONES, balustrade, BLUE as REN_BLUE, CORNICE_H, dome, domeLantern, facade, GOLD as REN_GOLD, pilaster, rustica, starCornice, stringCourse, tone, type Bay } from './renaissance';
import { SLATE } from './stahl';
import { eachSide, polySlab, type Kits, type StageSpec, type Stages } from './stufen';
import { barrel, frame, pick, pol, range, shade, TAU, v3 } from './teile';
import { basket, peeled, skull } from './urzeit';

const { lerp } = THREE.MathUtils;

const R = 4.15;
/** Je Stufe: halbe Breite, Sockel, hinten, vorn, Werkzeugwand, Geschosse [Boden, Decke], Oberkanten der Werkzeugreihen. */
const D: Record<number, { X: number; P: number; ZB: number; ZF: number; ZT: number; F: Array<[number, number]>; rows: number[] }> = {
  2: { X: 2.5, P: 0.14, ZB: -2.6, ZF: 0.35, ZT: -1.45, F: [[0.14, 3.0]], rows: [1.82, 2.72] },
  3: { X: 2.7, P: 0.3, ZB: -3.1, ZF: 0.35, ZT: -1.95, F: [[0.3, 3.05], [3.65, 5.35]], rows: [1.95, 2.85, 5.0] },
  4: { X: 2.85, P: 0.5, ZB: -3.3, ZF: 0.45, ZT: -1.95, F: [[0.5, 5.1]], rows: [2.05, 2.97, 3.89, 4.81] },
  5: { X: 2.95, P: 0.3, ZB: -3.35, ZF: 0.4, ZT: -1.85, F: [[0.3, 3.75], [3.95, 6.3]], rows: [1.8, 2.65, 3.5, 5.05, 5.9] },
  6: { X: 3.05, P: 0.42, ZB: -3.4, ZF: 0.45, ZT: -1.85, F: [[0.42, 4.15], [4.4, 7.05]], rows: [1.95, 2.85, 3.72, 5.25, 6.02, 6.78] },
};
const METAL = [0, 0, 0, 0xe2a452, IRON, 0xc4ced6, STEEL];
const RACK = frame(v3(2.35, 0, 1.75), -0.22), RACK_W = 0.8, BLOCK = v3(-2.45, 0, 1.75), WORK = v3(0, 0, 2.05);
const outside = (x: number, z: number) => Math.hypot(x, z) > 3.3 && (z < -3.3 || Math.abs(x) > 3.4 || (z > 2.5 && Math.abs(x) > 0.6 && Math.abs(Math.abs(x) - 2.35) > 0.8));

// ── Werkzeug ────────────────────────────────────────

const KINDS: Record<number, Tool[]> = { 3: ['axe', 'sickle', 'hammer', 'saw', 'axe', 'pick', 'hammer', 'sickle'], 4: ['axe', 'hammer', 'tongs', 'pick', 'sickle', 'axe', 'saw', 'hammer'] };
/** Ein Werkzeug hängt am Ursprung; kräftiger als in echt, damit man es von der Karte aus erkennt. */
function hang(k: Kits, n: number, i: number, L: number, seed: number, wide = 1.7) {
  if (n === 2) { k.b.within(new THREE.Matrix4().makeScale(1.5, 1, 1.4), () => club(k.t, v3(0, -L, 0), v3(0.01, 0.02, 0), ([1, 0, 1, 2] as const)[i % 4], seed)); return; }
  const list = KINDS[Math.min(4, n)];
  k.b.within(new THREE.Matrix4().makeScale(wide, 1, 2.4), () => tool(k.b, k.a.m, new THREE.Matrix4(), list[i % list.length], L, seed, METAL[n]));
}
/** Plätze einer Reihe an der Wand. */
const slotsOf = (n: number, j: number) => { const w = D[n].X - 0.42 - (n === 2 && j ? 0.55 : 0), N = Math.round((w * 2) / 0.42) + 1; return range(-w, w, N - 1); };
const stock = (n: number) => (k: Kits, fill: number) => {
  if (!fill) return;
  const { b, t, far } = k, { rows, ZT, X, P } = D[n];
  // An der Wand: jede Reihe füllt sich gleichmäßig verteilt
  for (const [j, y] of rows.entries()) {
    const xs = slotsOf(n, j), N = xs.length, step = [5, 3, 7].find((s) => N % s) ?? 1;
    for (let q = 0; q < stocked(N, fill); q++) { const i = (q * step + j) % N, s = 9000 + j * 60 + i * 3; b.within(frame(v3(xs[i], y - 0.03, ZT + 0.17), i % 2 && n === 2 ? Math.PI : 0, 0, (hash01(s) - 0.5) * 0.08), () => hang(k, n, i + j * 3, 0.76 + hash01(s + 1) * 0.06, s)); }
  }
  // Im Gestell: lange Werkzeuge, dazu Stiele im Fass und Klingen auf der Werkbank
  b.within(RACK, () => { if (n === 2) { rackArms(t, RACK_W, 7400, 'ahakha', stocked(6, fill)); return; } for (let i = 0; i < stocked(5, fill); i++) b.within(frame(v3(lerp(-RACK_W + 0.18, RACK_W - 0.18, ((i * 3) % 5) / 4), 0.06, 0.34), 0, -0.24), () => b.within(frame(v3(0, 1.32, 0)), () => hang(k, n, [0, 3, 1, 5, 3][i], 1.3, 9500 + i, 0.62))); });
  for (let i = 0; i < stocked(far ? 4 : 11, fill); i++) { const a = i * 2.4, q = Math.sqrt(i / 11) * 0.17; t.log(pol(a, q * 0.8, P + 0.12).add(HANDLES(n)), pol(a, q * 1.7, P + 1.2 + hash01(i) * 0.2).add(HANDLES(n)), far ? 0.05 : 0.028, far ? 0.045 : 0.024, { mat: t.m.wood, tint: peeled(9600 + i), seed: 9600 + i, seg: 7, rings: 1 }); }
  b.within(frame(v3(-X + 1.35, P + BENCH_Y, BENCH_Z(n))), () => { for (let i = 0; i < stocked(5, fill); i++) b.within(frame(v3(-0.72 + i * 0.34, n === 2 ? 0.075 : 0.035, 0.3), 0.15 * (i % 2 ? 1 : -1), -Math.PI / 2), () => hang(k, n, i + 1, 0.5, 9700 + i)); });
};
const BENCH_Y = 0.8, BENCH_Z = (n: number) => (n === 2 ? -0.3 : -0.55), HANDLES = (n: number) => v3(D[n].X - 0.62, 0, n === 2 ? -0.3 : -0.5);

/** Werkzeugwand: je Geschoss ein Raum, Leisten mit Haken, Werkbank, Fass für Stiele. */
function rooms(k: Kits, n: number, mat: THREE.Material, c: number, floor: number) {
  const { b, x, far, t } = k, { X, ZF, ZT, F, rows, P } = D[n], wood = (s: number) => shade([0, 0, 0xc49a6a, B.OCHRE, 0xc08a56, 0xa9764a, 0x9a6a44][n], s, 0.06);
  if (n > 2) for (const [y0, y1] of F) hollow(k, { x0: -X + 0.22, x1: X - 0.22, y0: y0 + 0.012, y1: y1 - 0.014, z0: ZT, z1: ZF - 0.12 }, mat, c, { floor: new THREE.Color(floor) });
  else {
    // Langhaus: innen offen bis unter das Stroh
    const e = X - 0.22, h = 2.7, z = ZF - 0.12, w = new THREE.Color(c), Q = (p: THREE.Vector3[]) => b.quad(mat, p[0], p[1], p[2], p[3], w, 2.4, [0, 0], [0.86, 0.72]);
    Q([v3(-e, P, ZT), v3(e, P, ZT), v3(e, h, ZT), v3(-e, h, ZT)]); Q([v3(-e, P, z), v3(-e, P, ZT), v3(-e, h, ZT), v3(-e, h, z)]); Q([v3(e, P, ZT), v3(e, P, z), v3(e, h, z), v3(e, h, ZT)]); b.tri(mat, v3(-e, h, ZT), v3(e, h, ZT), v3(0, 4.8, ZT), w.clone().multiplyScalar(0.72), 2.4);
  }
  // Dunkle Bretter hinter dem Werkzeug, damit sich Klingen und Stiele abheben
  for (const [y0, y1] of F) { const w = X - (n === 2 ? 0.75 : 0.3), N = far ? 4 : 16, lo = y0 + (y0 < 1 ? 0.95 : 0.35); for (let i = 0; i < N; i++) b.slab(x.m.wood, -w + (i * w * 2) / N + 0.006, -w + ((i + 1) * w * 2) / N - 0.006, lo, Math.min(y1 - 0.06, Math.max(...rows.filter((q) => q < y1)) + 0.2), ZT + 0.004, ZT + 0.03, shade([0, 0, 0x8a5c3a, 0x8f3a28, 0x7a4c30, 0x6b4630, 0x5c4a3e][n], 60 + i, 0.1), { bev: 0 }); }
  for (const [j, y] of rows.entries()) {
    const xs = slotsOf(n, j), w = xs[xs.length - 1] + 0.2;
    b.block(x.m.wood, 0, y - 0.02, ZT + 0.05, w * 2, 0.12, 0.08, wood(j), 'x', 0.1);
    if (!far) for (const px of xs) b.beam(x.m.wood, v3(px, y - 0.02, ZT + 0.07), v3(px, y + 0.03, ZT + 0.2), 0.03, 0.03, wood(j + 9), { bevel: 0.2 });
  }
  b.within(frame(v3(-X + 1.35, P, BENCH_Z(n))), () => {
    b.block(x.m.wood, 0, BENCH_Y - 0.05, 0, 1.9, 0.1, 0.62, shade(0xe0b27c, n), 'x', 0.08);
    for (const s of [-1, 1]) { b.block(x.m.wood, s * 0.75, (BENCH_Y - 0.1) / 2, 0, 0.13, BENCH_Y - 0.1, 0.5, wood(20 + s), 'y', 0.1); }
    b.block(x.m.wood, 0, 0.28, 0, 1.4, 0.07, 0.4, wood(23), 'x', 0.05);
  });
  b.within(frame(HANDLES(n).setY(P)), () => { if (n === 2) basket(t, 0.26, 0.42, 7500, false); else if (n < 5) B.jar(b, k.a.bronze, v3(0, 0, 0), 0.62, 41, { handles: false }); else barrel(b, k.M.m.parts, v3(0, 0, 0), 0.72, 42); });
}
/** Gestell im Hof (leer) und Ambossblock mit Hammer. */
function gear(k: Kits, n: number, y: number) {
  const { b, t, a } = k;
  b.within(RACK, () => {
    if (n === 2) { weaponRack(t, RACK_W, 7400, ''); return; }
    trestle(k, n, RACK_W);
  });
  b.within(frame(BLOCK.clone().setY(y), 0.3), () => {
    t.log(v3(0, -0.04, 0), v3(0, 0.46, 0), 0.32, 0.29, { tint: shade(0xc79c74, 4), seed: 9800, seg: 18, rings: 4, ground: true });
    if (n === 2) { b.blob(t.m.stone, v3(0, 0.52, 0), 0.27, 0.1, 0.22, shade(0xcbb496, 3), 9801, 0.7, 0.04, 14, 7); b.within(frame(v3(0.03, 0.66, 0.02), 0.6), () => club(t, v3(-0.55, 0.05, 0), v3(0.16, 0.02, 0), 0, 9802)); return; }
    if (n === 3) b.block(a.m.bronze, 0, 0.55, 0, 0.4, 0.2, 0.3, new THREE.Color(0xc98d4c), 'x', 0.12); else b.within(frame(v3(0, 0.45, 0)), () => anvil(b, a.m, new THREE.Matrix4(), 0.32, 0.8, 9803));
    b.within(frame(v3(0.24, n === 3 ? 0.69 : 0.81, 0.24), 0.8, -Math.PI / 2), () => b.within(new THREE.Matrix4().makeScale(1.3, 1, 1.3), () => tool(b, a.m, new THREE.Matrix4(), 'hammer', 0.55, 9804, METAL[n])));
  });
}
/** Zeichen des Werkzeuglagers: Axt und Hammer gekreuzt, etwa `L` hoch; auf Stufe 2 das riesige Steinbeil. */
function sign(k: Kits, n: number, L: number, seed: number) {
  const { b, a } = k;
  if (n === 2) { b.within(new THREE.Matrix4().makeScale(L, L, L), () => club(k.t, v3(-0.2, -0.5, 0), v3(0.2, 0.42, 0), 1, seed)); return; }
  for (const s of [-1, 1]) b.within(frame(v3(0, 0, s * 0.03), 0, 0, s * 0.72), () => b.within(frame(v3(0, L * 0.5, 0)).multiply(new THREE.Matrix4().makeScale(s < 0 ? -1.3 : 1.3, 1, 1.4)), () => { if (s > 0) tool(b, a.m, new THREE.Matrix4(), 'axe', L, seed, n === 6 ? REN_GOLD : A.GOLD); else b.within(new THREE.Matrix4().makeScale(-1, 1, 1), () => tool(b, a.m, new THREE.Matrix4(), 'hammer', L, seed + 1, n === 6 ? REN_GOLD : A.GOLD)); }));
}

// ── Steinbohrer mit Bogen (Stufen 2 und 3) ──────────

const BOW_Y = 1.0, SPIN_R = 0.055;
/** Hub des Bogens: hin und her, dazwischen kurze Pause. */
const stroke = (t: number) => { const c = cycle(t, 15); return 0.3 * Math.sin(c * 2.6) * track(c, [[0.2, 0], [1.2, 1], [11, 1], [12.4, 0]]); };
function drillFrame(k: Kits, n: number, y: number) {
  const { b, t, x, a, far } = k, red = n === 3, w = (s: number) => (red ? shade(B.RED, s, 0.05) : peeled(9900 + s));
  b.within(frame(WORK.clone().setY(y)), () => {
    // Auflage mit eingekeiltem Werkstück: ein Steinbeil, das sein Loch bekommt
    if (red) { const { mat, c } = stoneOf(k, 3); b.slab(mat, -0.42, 0.42, 0, 0.42, -0.34, 0.34, c(3), { bev: 0.04 }); b.block(x.m.wood, 0, 0.46, 0, 0.7, 0.08, 0.52, new THREE.Color(B.OCHRE), 'x', 0.1); } else t.log(v3(0, -0.04, 0), v3(0, 0.5, 0), 0.36, 0.33, { tint: shade(0xc79c74, 6), seed: 9901, seg: 20, rings: 4, ground: true });
    b.blob(t.m.stone, v3(0.02, 0.57, 0), 0.27, 0.075, 0.12, shade(0x8fa08e, 2), 9902, 0.8, 0.03, 14, 7);
    for (const s of [-1, 1]) b.block(x.m.wood, s * 0.02, 0.55, s * 0.18, 0.3, 0.09, 0.07, w(3), 'x', 0.15);
    // Galgen mit Führung für Spindel und Bogen
    for (const s of [-1, 1]) {
      if (red) { b.block(x.m.wood, s * 0.72, 0.98, -0.12, 0.13, 1.96, 0.13, w(s), 'y', 0.12); b.block(x.m.wood, s * 0.72, 0.09, -0.12, 0.2, 0.18, 0.7, w(4 + s), 'z', 0.1); } else { t.log(v3(s * 0.72, -0.05, -0.12), v3(s * 0.72, 2.02, -0.12), 0.075, 0.062, { mat: t.m.wood, tint: w(s), seed: 9905 + s, seg: 10, rings: 5, ground: true }); if (!far) t.coil(v3(s * 0.72, 1.86, -0.12), v3(1, 0, 0), 0.09, 4, 0.016, 9908 + s); }
    }
    b.block(x.m.wood, 0, 1.86, 0, 1.75, 0.13, 0.36, w(6), 'x', 0.12); b.block(x.m.wood, 0, BOW_Y - 0.075, -0.16, 1.46, 0.07, 0.1, w(7), 'x', 0.12);
    if (red) for (const s of [-1, 1]) B.horns(b, a.bronze, v3(s * 0.72, 1.92, -0.06), 0.3);
  });
}
const drill = (n: number): NonNullable<StageSpec['moving']> => {
  const y = n === 3 ? 0 : 0;
  return [
    { name: 'spindel', at: WORK.clone().setY(y), move: (o, t) => { o.rotation.y = -stroke(t) / SPIN_R; }, build: ({ b, t, x, a, far }) => {
      b.lathe(n === 3 ? a.m.bronze : x.m.wood, [[0.035, 0.62], [0.04, 0.8], [SPIN_R, 0.86], [SPIN_R, 1.14], [0.045, 1.2], [0.04, 1.9]], far ? 6 : 14, (_q, i) => new THREE.Color(n === 3 && i < 2 ? B.BRONZE : i === 2 || i === 3 ? 0xd9ac74 : 0xb98654));
      // Schwungstein drückt den Bohrer nach unten
      b.lathe(t.m.stone, [[0.04, 1.36], [0.2, 1.38], [0.25, 1.46], [0.2, 1.55], [0.04, 1.57]], far ? 8 : 22, (q) => shade(n === 3 ? B.BLUE : 0xd6bf9c, Math.floor(q * 2), 0.09));
      if (!far) for (let i = 0; i < 3; i++) b.within(frame(v3(0, BOW_Y - 0.04 + i * 0.035, 0)), () => b.lathe(t.m.rope, [[SPIN_R, -0.014], [SPIN_R + 0.018, 0], [SPIN_R, 0.014]], 12, () => new THREE.Color(0xf0cb94)));
      b.blob(x.m.wood, v3(0.23, 1.46, 0), 0.035, 0.06, 0.035, new THREE.Color(EARTH_RED), 1, 1, 0, 6, 4);
    } },
    { name: 'bogen', at: WORK.clone().setY(y + BOW_Y), move: (o, t) => { o.position.x = stroke(t); }, build: ({ b, t, x, far }) => {
      // Der Bogen liegt waagerecht auf der Leiste, die Sehne läuft um die Spindel
      const L = 0.62, pts = range(-1, 1, far ? 4 : 14).map((q) => v3(q * L, 0, -0.1 - 0.16 * (1 - q * q)));
      b.tube(x.m.wood, pts, range(-1, 1, far ? 4 : 14).map((q) => 0.034 - 0.014 * Math.abs(q)), new THREE.Color(n === 3 ? B.OCHRE : 0xd08c50), 8);
      for (const s of [-1, 1]) b.beam(t.m.rope, v3(s * L * 0.98, 0, -0.1), v3(s * SPIN_R, 0, s * 0.0 + 0.0), far ? 0.045 : 0.018, 0.018, new THREE.Color(0xf6e2b8), { bevel: 0 });
    } },
  ];
};

// ── Schleifstein (Stufen 4–6) ───────────────────────

const WHEEL: Record<number, { r: number; y: number; w: number; c: number }> = { 4: { r: 0.42, y: 0.78, w: 0.15, c: 0.16 }, 5: { r: 0.5, y: 0.88, w: 0.17, c: 0.13 }, 6: { r: 0.56, y: 0.98, w: 0.19, c: 0.14 } };
const TURN = 16;
/** Winkel: läuft an, dreht flott, wird langsamer, wenn die nächste Klinge an die Reihe kommt. */
const angle = (t: number) => 2.4 * (t - (TURN / TAU) * 0.94 * Math.sin((TAU * t) / TURN));
const TREAD = { z0: -0.72, z: 0.42, y: 0.2 };
function wheelFrame(k: Kits, n: number, y: number) {
  const { b, x, a, M, S, far } = k, { r, y: h, w } = WHEEL[n], { mat, c } = stoneOf(k, n), wood = (s: number) => shade([0, 0, 0, 0, 0xc08a56, OAK, 0x9a6a44][n], s, 0.06), W = w / 2 + 0.13;
  b.within(frame(WORK.clone().setY(y)), () => {
    for (const s of [-1, 1]) {
      // Böcke mit Lager
      for (const f of [-1, 1]) b.beam(x.m.wood, v3(s * W, 0.02, f * 0.46), v3(s * W, h + 0.03, f * 0.03), 0.11, 0.09, wood(s + f), { bevel: 0.15, up: v3(1, 0, 0) });
      b.block(x.m.wood, s * W, 0.2, 0, 0.08, 0.1, 0.8, wood(4 + s), 'z', 0.1); b.block(n === 6 ? S.r.brass : M.m.iron, s * W, h, 0, 0.13, 0.17, 0.2, n === 6 ? tone(REN_GOLD) : new THREE.Color(0x77726e), 'y', 0.12);
    }
    // Trog mit Wasser unter dem Stein
    const top = h - r * 0.62, z = r * 0.92, q = w / 2 + 0.055;
    for (const s of [-1, 1]) { b.slab(mat, s > 0 ? q - 0.045 : -q, s > 0 ? q : -q + 0.045, 0.1, top, -z, z, c(s), { bev: 0.01 }); b.slab(mat, -q + 0.045, q - 0.045, 0.1, top, s > 0 ? z - 0.07 : -z, s > 0 ? z : -z + 0.07, c(s + 5), { bev: 0.01 }); }
    b.quad(x.m.stone, v3(-q, top - 0.07, z), v3(q, top - 0.07, z), v3(q, top - 0.07, -z), v3(-q, top - 0.07, -z), new THREE.Color(0x6fa3ae));
    // Auflage vorn: darauf liegt die Klinge, die gerade geschliffen wird
    b.beam(x.m.wood, v3(0, 0.02, r + 0.5), v3(0, h + 0.1, r + 0.4), 0.13, 0.09, wood(9), { bevel: 0.15 }); b.block(x.m.wood, 0, h + 0.13, r + 0.38, 0.42, 0.06, 0.14, wood(10), 'x', 0.1);
    b.within(frame(v3(0, h + 0.19, r + 0.62), 0, Math.PI / 2 + 0.05), () => b.within(new THREE.Matrix4().makeScale(1.5, 1, 1.4), () => tool(b, a.m, new THREE.Matrix4(), 'axe', 0.01 + 0.62, 9850, METAL[n])));
    if (n > 4) { b.block(x.m.wood, W + 0.2, 0.07, TREAD.z0, 0.34, 0.14, 0.16, wood(12), 'x', 0.1); }
    if (n > 4 && !far) b.block(M.m.iron, W + 0.2, 0.16, TREAD.z0, 0.4, 0.045, 0.045, new THREE.Color(0x77726e), 'x', 0);
  });
}
const pinX = (n: number) => WHEEL[n].w / 2 + 0.33;
const wheelParts = (n: number, y: number): NonNullable<StageSpec['moving']> => {
  const { r, y: h, w, c } = WHEEL[n], at = WORK.clone().setY(y + h), iron = new THREE.Color(0x8d8a88), P = (t: number) => { const q = angle(t); return { y: c * Math.cos(q), z: c * Math.sin(q) }; };
  // Pleuel: vom Kurbelzapfen zum Tritt; der Tritt schwingt so weit, wie die Kurbel ihn drückt
  const len = h - TREAD.y, tilt = (t: number) => Math.atan2(P(t).y * 0.92, TREAD.z - TREAD.z0);
  const parts: NonNullable<StageSpec['moving']> = [{ name: 'stein', at, move: (o, t) => { o.rotation.x = angle(t); }, build: ({ b, a, M, S, far }) => {
    grindstone(b, a.m, r, w, 77); const mat = n === 6 ? S.r.brass : M.m.iron, col = n === 6 ? tone(REN_GOLD) : iron;
    b.beam(M.m.iron, v3(-w / 2 - 0.2, 0, 0), v3(w / 2 + 0.24, 0, 0), 0.06, 0.06, iron, { bevel: 0.25 });
    // Kurbel: Arm und Griff
    b.beam(mat, v3(w / 2 + 0.24, -0.04, 0), v3(w / 2 + 0.24, c + 0.04, 0), 0.05, 0.07, col, { bevel: 0.2 });
    b.beam(n === 4 ? M.m.wood : mat, v3(w / 2 + 0.22, c, 0), v3(w / 2 + (n === 4 ? 0.5 : 0.42), c, 0), far ? 0.05 : 0.045, 0.045, n === 4 ? shade(0xc08a56, 3) : col, { bevel: 0.25 });
    if (n === 6) for (let i = 0; i < 6; i++) b.within(frame(v3(-w / 2 - 0.2, 0, 0), 0, (i / 6) * TAU), () => b.beam(S.r.brass, v3(0, 0, 0), v3(0, 0.36, 0), 0.035, 0.045, col, { bevel: 0 }));
    if (n === 6) b.within(frame(v3(-w / 2 - 0.2, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(S.r.brass, [[0.34, -0.04], [0.41, -0.04], [0.41, 0.04], [0.34, 0.04], [0.34, -0.04]], far ? 12 : 30, () => col));
  } }];
  if (n < 5) return parts;
  const px = pinX(n);
  parts.push({ name: 'pleuel', at: at.clone().add(v3(px, 0, 0)), move: (o, t) => {
    const p = P(t), a = tilt(t), q = { y: 0.16 - h + Math.sin(a) * (TREAD.z - TREAD.z0) + 0.04, z: TREAD.z0 + Math.cos(a) * (TREAD.z - TREAD.z0) }, dy = q.y - p.y, dz = q.z - p.z;
    o.position.y = p.y; o.position.z = p.z; o.rotation.x = Math.atan2(-dz, -dy); o.scale.y = Math.hypot(dy, dz) / len;
  }, build: ({ b, M, S }) => { const mat = n === 6 ? S.r.brass : M.m.iron; b.beam(mat, v3(0, 0, 0), v3(0, -len, 0), 0.045, 0.035, n === 6 ? tone(0xe8b050) : iron, { bevel: 0 }); b.block(mat, 0, 0, 0, 0.06, 0.1, 0.1, iron, 'x', 0.2); } });
  parts.push({ name: 'tritt', at: v3(px, y + 0.16, WORK.z + TREAD.z0), move: (o, t) => { o.rotation.x = -tilt(t); }, build: ({ b, x }) => { const L = TREAD.z - TREAD.z0 + 0.14; b.beam(x.m.wood, v3(0, 0.02, -0.06), v3(0, 0.02, L), 0.13, 0.05, shade(OAK, 5), { bevel: 0.12 }); b.block(x.m.wood, 0, 0.055, L - 0.12, 0.26, 0.04, 0.26, shade(OAK_DARK, 6), 'x', 0.1); } });
  return parts;
};
const shower = (n: number, y: number): StageSpec['effects'] => (g, _day, anims) => { const { r, y: h } = WHEEL[n]; sparks(g, anims, { n: 26, at: v3(0, y + h + 0.17, WORK.z + r * 0.93), dir: v3(0, -0.35, 1), spread: 0.55, speed: 1.9, life: 0.42, seed: 9870 + n, size: 0.014, age: (t, q) => { const c = cycle(t + q * 0.9, 0.9), v = 1 - Math.cos((TAU * t) / TURN); return v > 0.8 ? c : -1; } }); };

// ── Stufe 2: Langhaus unter Stroh ───────────────────
function longhouse(k: Kits) {
  const { t, x, b, far } = k, m = x.m, { X, P, ZB, ZF } = D[2], W = X + 0.62, ce = 2.12, ct = 5.0, under = (px: number) => lerp(ct, ce, Math.abs(px) / W) - 0.03 - 0.12 * Math.sin((Math.abs(px) / W) * Math.PI), tie = 3.02, w = W * (ct - 0.16 - tie) / (ct - ce);
  ground(k, R, outside);
  b.quad(m.daub, v3(-X - 0.1, P, ZF + 0.12), v3(X + 0.1, P, ZF + 0.12), v3(X + 0.1, P, ZB), v3(-X - 0.1, P, ZB), new THREE.Color(0xe6c294), 1);
  for (let i = 0, N = far ? 6 : 14; i < N; i++) t.pebble(v3(lerp(-X, X, (i + 0.5) / N), 0.07, ZF + 0.16), (X / N) * 1.12, 0.14, 0.17, 300 + i);
  const dado: [number, number] = [0.4, EARTH_RED], cell = 0.34;
  for (const s of [-1, 1]) { const at = s > 0 ? flatWall(v3(X, P, ZF), v3(X, P, ZB)) : flatWall(v3(-X, P, ZB), v3(-X, P, ZF)); daubWall(x, at, { s0: 0, s1: ZF - ZB, top: under(X) - P, seed: 330 + s, tint: 0xf9dcaa, dado, cell, posts: 1.0 }); if (!far) { daubStripe(x, at, 0.3, ZF - ZB - 0.3, 1.5, 0.07, 0x9c4a2c, () => false, 0.09, 0.34); daubDots(x, at, 0.4, ZF - ZB - 0.4, 1.25, 0.04, 0.24, 0x7a4a2e); } }
  daubWall(x, flatWall(v3(X, P, ZB), v3(-X, P, ZB)), { s0: 0, s1: X * 2, top: (s) => under(X - s) - P, seed: 324, tint: 0xfbe2b4, dado, cell, posts: 1.25 });
  // Giebelfeld über dem Querbalken, darauf das riesige Steinbeil
  const top = flatWall(v3(-w, tie, ZF), v3(w, tie, ZF)); daubWall(x, top, { s0: 0, s1: w * 2, top: (s) => Math.max(0.02, under(-w + s) - tie), seed: 344, tint: 0xd8784a, cell: 0.2, footless: true });
  if (!far) daubStripe(x, top, 0.35, w * 2 - 0.35, 0.16, 0.07, 0xf6ead0, () => false, 0.07, 0.24);
  log(x, v3(-X - 0.45, tie - 0.08, ZF + 0.08), v3(X + 0.45, tie - 0.08, ZF + 0.08), 0.13, 0.12, POLE, 352, 0.01, 'both');
  b.within(frame(v3(0, 3.92, ZF + 0.26), 0, 0.04), () => sign(k, 2, 1.55, 7600));
  for (const px of [-X + 0.06, -0.98, 0.98, X - 0.06]) t.log(v3(px, -0.05, ZF), v3(px, Math.abs(px) < 2 ? tie - 0.1 : under(px) + 0.1, ZF), 0.15, 0.125, { mat: t.m.wood, tint: shade(0xe6b67c, 360 + px), seed: 360 + px, seg: 14, rings: 8, bend: 0.01, ground: true, stops: far ? [] : [0.85, 0.86, 1.05, 1.06, 1.25, 1.26], paint: (y) => (y > 0.855 && y < 1.055 ? new THREE.Color(EARTH_RED) : y > 1.055 && y < 1.255 ? new THREE.Color(0xf6ead0) : null) });
  rooms(k, 2, m.daub, 0xf0cc96, 0xdcb886);
  const S = ZF + 0.7 - ZB + 0.4; for (const s of [-1, 1]) thatch(x, (u, q) => v3(s * W * (1 - q), lerp(ce, ct, q) - 0.12 * Math.sin(q * Math.PI), s > 0 ? ZF + 0.7 - u : ZB - 0.4 + u), { S, closed: false, courses: 8, run: 4.2, thick: 0.23, seed: 390 + s, density: 0.2, cell: 0.32 });
  ridgeRoll(x, (q) => v3(0, ct + 0.12, lerp(ZB - 0.45, ZF + 0.76, q)), v3(1, 0, 0), 0.21, far ? 3 : 5, 396);
  // Gekreuzte Giebelbretter und Schädel wie am ersten Haus
  for (const s of [-1, 1]) t.log(v3(s * (W + 0.1), ce - 0.12, ZF + 0.74 + s * 0.05), v3(-s * 0.4, ct + 0.52, ZF + 0.74 + s * 0.05), 0.08, 0.06, { mat: t.m.wood, tint: peeled(398 + s), seed: 398 + s, seg: 11, rings: 6 });
  b.within(frame(v3(0, ct - 0.05, ZF + 0.9), 0, 0.08), () => skull(t, 1.15));
  gear(k, 2, 0); drillFrame(k, 2, 0); for (const s of [-1, 1]) torch(t, v3(s * 3.35, 0, 0.75), 1960 + s * 5);
}

// ── Stufe 3: Haus mit roten Säulen und Galerie ──────
function gallery(k: Kits) {
  const { a, b } = k, m = a.bronze, { X, P, ZB, ZF, F } = D[3], T = F[1][1], mid = F[0][1], roof = T + 0.62;
  ground(k, R, outside, 50);
  b.slab(m.stone, -X - 0.24, X + 0.24, 0, P - 0.12, ZB - 0.15, ZF + 0.4, new THREE.Color(B.STONE_TONES[1]), { bev: 0.03 }); b.slab(m.stone, -X - 0.08, X + 0.08, P - 0.12, P, ZB - 0.05, ZF + 0.2, new THREE.Color(B.LIMESTONE), { bev: 0.03 });
  const o: B.Body = { x0: -X, x1: X, z0: ZB, z1: ZF, top: roof }, win = (x: number, y: number) => ({ x, y, w: 0.6, h: 0.75, depth: 0.2 });
  for (const side of ['left', 'right', 'back'] as const) B.onSide(b, o, side, (w) => {
    const holes = side === 'back' ? [win(-1.5, 1.5), win(1.5, 1.5), win(-1.5, 3.95), win(1.5, 3.95)] : [win(-0.8, 3.95), win(0.8, 3.95)];
    B.plasterWall(b, m, w, roof - P, holes, 400 + w); B.orthostats(b, m, w, 0.55, 404 + w); B.stripe(b, m, w, 0.68, 0.16, B.RED); for (const h of holes) B.latticeWindow(b, m, h, 406 + h.x, B.BLUE);
    B.stripe(b, m, w, mid - P + 0.08, 0.22, B.BLUE); B.beamEnds(b, m, w, mid - P + 0.42, 408, 0.2, 0.42); B.beamEnds(b, m, w, T - P + 0.2, 409, 0.2, 0.42);
  }, P);
  // Fassade: zwei Säulenreihen, dazwischen und oben bemaltes Gebälk
  for (const [y, s] of [[mid, 414], [T, 415]]) b.within(frame(v3(0, y, ZF)), () => { b.within(new THREE.Matrix4().makeScale(1, 0.7, 1), () => B.entablature(b, m, X * 2 + 0.06, s)); b.block(m.wood, 0, 0.02, -0.16, X * 2 - 0.3, 0.1, 0.28, new THREE.Color(B.OCHRE), 'x', 0); b.block(m.plaster, 0, 0.32, -0.1, X * 2 - 0.04, 0.6, 0.12, new THREE.Color(B.PLASTER), 'x', 0); });
  for (const px of [-X + 0.22, -0.98, 0.98, X - 0.22]) { B.column(b, m, px, ZF - 0.2, P, mid - 0.03, 0.86, 416 + px); B.column(b, m, px, ZF - 0.2, F[1][0], T - 0.03, 0.66, 418 + px); }
  rooms(k, 3, m.plaster, 0xf4dcb2, 0xe2cda2);
  // Niedrige Brüstung der Galerie in Rot und Blau
  for (const x of [-1.84, 0, 1.84]) b.block(m.wood, x, F[1][0] + 0.13, ZF - 0.2, x ? 1.3 : 1.55, 0.09, 0.09, new THREE.Color(x ? B.RED : B.BLUE), 'x', 0.1);
  B.clayRoof(b, m, o, roof, 410); B.parapet(b, m, o, 0.3, 412);
  for (const [px, pz, ry] of [[-1.7, ZF - 0.12, 0], [1.7, ZF - 0.12, 0], [-X + 0.14, -1.4, Math.PI / 2], [X - 0.14, -1.4, Math.PI / 2], [0, ZB + 0.12, 0]] as const) B.horns(b, m, v3(px, roof + 0.33, pz), 0.75, ry);
  // Das Zeichen: die große Doppelaxt zwischen den Hörnern
  b.block(m.stone, 0, roof + 0.36, ZF - 0.25, 0.9, 0.5, 0.6, new THREE.Color(B.LIMESTONE), 'x', 0.08); B.horns(b, m, v3(0, roof + 0.6, ZF - 0.05), 1.0); B.doubleAxe(b, m, v3(0, roof + 0.6, ZF - 0.25), 0.62, 1.15);
  gear(k, 3, 0); drillFrame(k, 3, 0); for (const s of [-1, 1]) B.brazier(b, m, v3(s * 3.3, 0, 0.85));
}

// ── Stufe 4: Halle mit Tempelgiebel ─────────────────
function temple(k: Kits) {
  const { a, b, far } = k, { m } = a, { X, P, ZB, ZF, F, ZT } = D[4], H = F[0][1] - P, zc = (ZB + ZF) / 2, hz = (ZF - ZB) / 2, kk = 0.74;
  ground(k, R, outside, 30); court(k, 4, 3.95, 0.72, (x, z) => !(Math.abs(x) < X + 0.5 && z < ZF + 0.45 && z > ZB - 0.4), [[-1.15, 1.15]]);
  for (const [e, y] of [[0.4, P - 0.32], [0.24, P - 0.16], [0.08, P]] as const) b.slab(m.marble, -X - e, X + e, y - 0.16, y, ZB - e, ZF + e + 0.06, A.marble(e * 40), { bev: 0.02 });
  b.within(frame(v3(0, P, ZB), Math.PI), () => stoneWall(a, X * 2, H, [-1.5, 1.5].map((x) => ({ x, y: 2.2, w: 0.7, h: 1.0 })), 440));
  for (const s of [-1, 1]) {
    b.within(frame(v3(s * X, P, zc), s * Math.PI / 2), () => stoneWall(a, hz * 2, H, [{ x: 0, y: 2.6, w: 0.66, h: 0.95 }], 442 + s));
    for (const px of [X - 0.26, 0.98]) A.column(b, m, s * px, ZF - 0.27, P, H, 0.25, 444 + s * px, far ? 12 : 18);
    b.slab(m.marble, s > 0 ? X - 0.3 : -X + 0.02, s > 0 ? X - 0.02 : -X + 0.3, P, P + H, ZF - 0.75, ZF - 0.55, A.marble(450 + s), { bev: 0.02 });
  }
  rooms(k, 4, m.ashlar, 0xf6e8cc, 0xe6d8bd); b.band(m.paint, v3(-X + 0.24, P + 0.35, ZT + 0.006), v3(X - 0.24, P + 0.35, ZT + 0.006), v3(X - 0.24, P + 0.6, ZT + 0.006), v3(-X + 0.24, P + 0.6, ZT + 0.006), A.BAND.meander, 20);
  const top = crown(b, m, { x: 0, z: zc, hx: X + 0.06, hz: hz + 0.04, y: P + H, k: kk, axesX: axes(X - 0.2, 6), axesZ: axes(hz - 0.15, 6), slope: 0.42, seed: 450, tile: 0.5, relief: (f) => { if (f) b.within(frame(v3(0, 0.78, 0.1)), () => { b.within(frame(v3(0, 0, -0.04), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.66, 0], [0.66, 0.05], [0.58, 0.07], [0.56, 0.04], [0.559, 0.04], [0.001, 0.04]], 30, (_q, i) => new THREE.Color(i > 3 ? A.BLUE : A.GOLD))); sign(k, 4, 1.05, 460); }); } });
  // Goldene Doppelaxt als Bekrönung, Palmetten an den Ecken
  b.slab(m.marble, -0.2, 0.2, top - 0.35, top + 0.02, ZF - 0.35, ZF + 0.05, A.marble(470), { bev: 0.02 }); B.doubleAxe(b, { ...a.bronze, bronze: m.gold }, v3(0, top, ZF - 0.15), 0.28, 0.72);
  for (const s of [-1, 1]) b.within(frame(v3(s * (X + 0.12), P + H + 0.9, ZF + 0.04)), () => A.palmette(b, m.gold, new THREE.Matrix4().makeScale(0.55, 0.55, 0.55), new THREE.Color(A.GOLD), 7, !far));
  gear(k, 4, 0.05); wheelFrame(k, 4, 0.05); for (const s of [-1, 1]) { A.lampStand(b, m, v3(s * 1.3, 0.05, 1.15), 1.15); A.cypress(b, m, v3(s * 3.75, 0, 0.55), 2.7, 474 + s); }
}

// ── Stufe 5: Zunfthaus aus Bruchstein ───────────────
function guildhall(k: Kits) {
  const { b, M, G, far } = k, { m } = M, { X, P, ZB, ZF, F } = D[5], T = F[1][1] + 0.25, rise = 3.1, FULL = new THREE.Color(0xffffff), stone = (s: number) => pick(QUOIN, s), zc = (ZB + ZF) / 2, d = (ZF - ZB) / 2, q: Box = { x0: -X, x1: X, z0: ZB, z1: ZF };
  ground(k, R, outside, 30); court(k, 5, 3.95, 0.62, (x, z) => !(Math.abs(x) < X + 0.4 && z < ZF + 0.35 && z > ZB - 0.3), [[-1.15, 1.15]]);
  b.slab(m.stone, -X - 0.16, X + 0.16, 0, P - 0.012, ZB - 0.16, ZF + 0.32, stone(3), { bev: 0.04 });
  const arch = (x: number, y: number, w: number, h: number): Gap => ({ x, y, w, h, arch: 'point', kind: 'open', T: 0.36 });
  onFace(b, q, 'front', P, (w) => { wall(M, w, T - P, [arch(0, 0, 1.95, 3.25), arch(-1.98, 0, 1.3, 2.9), arch(1.98, 0, 1.3, 2.9), arch(0, F[1][0] - P, 1.7, 2.2), arch(-1.9, F[1][0] - P, 1.15, 1.95), arch(1.9, F[1][0] - P, 1.15, 1.95)], 540, { dry: true }); cornice(M, w, F[1][0] - P - 0.24, 541); cornice(M, w, T - P - 0.12, 542, true); });
  onFace(b, q, 'back', P, (w) => { wall(M, w, T - P, [-1.4, 1.4].flatMap((x) => [{ x, y: 1.1, w: 0.7, h: 1.5, arch: 'point' as const, kind: 'twin' as const }, { x, y: 4.0, w: 0.8, h: 1.5, arch: 'point' as const, kind: 'twin' as const }]), 543, { dry: true }); cornice(M, w, F[1][0] - P - 0.24, 544); });
  for (const f of ['left', 'right'] as const) onFace(b, q, f, P, (w) => { wall(M, w, T - P, [-0.95, 0.95].map((x) => ({ x, y: 4.0, w: 0.62, h: 1.3, arch: 'point' as const, kind: 'window' as const })), 546, { dry: true }); cornice(M, w, F[1][0] - P - 0.24, 547); cornice(M, w, T - P - 0.12, 548); for (const x of [-1.72, 0, 1.72]) { b.slab(m.stone, x - 0.17, x + 0.17, 0, 2.6, -0.02, 0.2, stone(549 + x), { bev: 0.03 }); b.slab(m.stone, x - 0.17, x + 0.17, 2.6, 3.2, -0.02, 0.11, stone(550 + x), { bev: 0.05 }); } });
  for (const s of [-1, 1]) for (const e of [-1, 1]) quoins(M, s * X, e > 0 ? ZF : ZB, s, e, P, T, 552 + s + e * 3);
  rooms(k, 5, m.plaster, 0xf0dcb4, 0xd8c4a0);
  // Steiler Giebel mit Schmuckscheibe, Kreuzblume und Fialen
  for (const f of [1, -1]) b.within(frame(v3(0, T, f > 0 ? ZF : ZB), f > 0 ? 0 : Math.PI), () => {
    b.tri(m.rubble, v3(-X, 0, 0), v3(X, 0, 0), v3(0, rise, 0), FULL, 2.7); const n = far ? 1 : 7;
    for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const P0 = v3(e * (X + 0.12), -0.04, -0.12).lerp(v3(0, rise + 0.16, -0.12), i / n), P1 = v3(e * (X + 0.12), -0.04, -0.12).lerp(v3(0, rise + 0.16, -0.12), (i + 1) / n); b.beam(m.stone, P0, P1, 0.42, 0.18, stone(560 + e + i), { up: v3(e * 0.72, 0.69, 0), bevel: 0.12 }); if (!far && i) b.blob(m.stone, P0.clone().add(v3(e * 0.1, 0.13, 0)), 0.1, 0.13, 0.1, stone(565 + i), i, 0.9, 0.05, 7, 5); }
    finial(G, v3(0, rise + 0.2, -0.12), 0.6, 570); if (f < 0) return;
    b.within(frame(v3(0, 1.12, 0.02), 0, Math.PI / 2), () => b.lathe(m.stone, [[0.74, 0], [0.74, 0.1], [0.62, 0.13], [0.6, 0.05], [0.599, 0.05], [0.001, 0.05]], far ? 14 : 34, (_a, i) => (i > 3 ? new THREE.Color(0xb5392f) : stone(571)))); b.within(frame(v3(0, 1.12, 0.14)), () => sign(k, 5, 1.05, 572));
  });
  b.within(frame(v3(0, 0, zc), Math.PI / 2), () => gableRoof(M, { L: d - 0.02, d: X, y: T, rise, over: 0.24, seed: 580, tones: SLATE, w: 0.24, e: 0.27 }));
  // Runde Erker an den vorderen Ecken
  for (const s of [-1, 1]) b.within(frame(v3(s * X, 0, ZF)), () => {
    const r = 0.46, y0 = F[1][0] - 0.1; b.lathe(m.stone, [[0.05, y0 - 0.95], [0.2, y0 - 0.7], [0.22, y0 - 0.6], [0.36, y0 - 0.35], [0.38, y0 - 0.25], [r + 0.05, y0 - 0.02], [r + 0.05, y0 + 0.08]], far ? 8 : 22, (_a, i) => stone(585 + i));
    drum(M, () => r, y0, T + 0.55, [{ a: s * 0.5, y: y0 + 0.8, w: 0.13, h: 0.8 }, { a: s * 1.7, y: y0 + 1.1, w: 0.13, h: 0.8 }], 590 + s); b.lathe(m.stone, [[r, T + 0.4], [r + 0.1, T + 0.48], [r + 0.1, T + 0.58], [r - 0.05, T + 0.6]], far ? 8 : 22, () => stone(594)); b.within(frame(v3(0, T + 0.58, 0)), () => coneRoof(M, r + 0.2, 1.55, 595 + s, SLATE)); b.blob(m.gold, v3(0, T + 2.2, 0), 0.09, 0.09, 0.09, new THREE.Color(A.GOLD), 1, 1, 0, 10, 7);
  });
  gear(k, 5, 0.05); wheelFrame(k, 5, 0.05); for (const s of [-1, 1]) b.within(frame(v3(s * 1.15, 2.45, ZF + 0.04)), () => cresset(M));
}

// ── Stufe 6: Loggia mit Kuppel ──────────────────────
function loggia(k: Kits) {
  const { S, b, far } = k, { m } = S, { X, P, ZB, ZF, F } = D[6], T = F[1][1] + 0.1, stone = (s: number) => pick(ASHLAR_TONES, s), kc = 0.8, q: Box = { x0: -X, x1: X, z0: ZB, z1: ZF }, mid = F[1][0] - P, zc = (ZB + ZF) / 2;
  ground(k, R, outside, 26); court(k, 6, 3.95, 0.72, (x, z) => !(Math.abs(x) < X + 0.5 && z < ZF + 0.6 && z > ZB - 0.4), [[-1.15, 1.15]]);
  b.slab(m.stone, -X - 0.28, X + 0.28, 0, P - 0.2, ZB - 0.25, ZF + 0.5, stone(1), { bev: 0.04 }); b.slab(m.stone, -X - 0.12, X + 0.12, P - 0.2, P, ZB - 0.1, ZF + 0.26, stone(2), { bev: 0.03 });
  const open = (y: number, h: number, w: number): Bay[] => [0, -2.02, 2.02].map((x) => ({ x, y, w: x ? w - 0.4 : w, h: x ? h - 0.35 : h, kind: 'open', T: 0.34 })), low = open(0, 3.5, 1.95), up = open(0, 2.5, 1.85);
  onFace(b, q, 'front', P, (w) => { facade(S, w, mid - 0.1, low, 600, { mat: 'stone', tint: 0xecd09a }); rustica(S, w, 0, mid - 0.14, low, 602, 0.06); });
  onFace(b, q, 'front', F[1][0], (w) => { facade(S, w, T - F[1][0], up, 610); stringCourse(S, w + 0.1, -0.1, 612, 0.14, 0.2); for (const x of [-X + 0.17, -1.12, 1.12, X - 0.17]) pilaster(S, x, 0.1, T - F[1][0], 0.26, 614 + x); });
  const win = (x: number, y: number, top: 'tri' | 'flat'): Bay => ({ x, y, w: 0.85, h: 1.45, kind: 'cross', top });
  onFace(b, q, 'back', P, (w) => { facade(S, w, T - P, [-1.6, 0, 1.6].flatMap((x) => [win(x, 1.0, 'flat'), win(x, mid + 0.55, 'tri')]), 620); stringCourse(S, w + 0.1, mid - 0.1, 621, 0.14, 0.2); });
  for (const f of ['left', 'right'] as const) onFace(b, q, f, P, (w) => { facade(S, w, T - P, [-0.95, 0.95].flatMap((x) => [win(x, 1.0, 'flat'), win(x, mid + 0.55, 'tri')]), 624); stringCourse(S, w + 0.1, mid - 0.112, 625, 0.14, 0.2); for (const e of [-1, 0, 1]) pilaster(S, e * (w / 2 - 0.17), mid + 0.1, T - P, 0.26, 626 + e); b.slab(m.stone, -w / 2, w / 2, 0, 0.45, -0.02, 0.1, stone(9), { bev: 0.03 }); });
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, T, (w) => b.within(new THREE.Matrix4().makeScale(1, kc, kc), () => starCornice(S, w, 0, 630, { corner: 0.26, stars: 0.55 })));
  rooms(k, 6, m.plaster, 0xf6e6c4, 0xe4d0a8);
  for (const x of [0, -2.02, 2.02]) balustrade(S, v3(x - (x ? 0.77 : 0.92), F[1][0], ZF - 0.14), v3(x + (x ? 0.77 : 0.92), F[1][0], ZF - 0.14), 636 + x, { h: 0.42, ends: [false, false], gap: 0.2 });
  // Dachterrasse mit Balustrade, darauf Trommel, Kupferkuppel und Laterne
  const yr = T + CORNICE_H * kc, e = 0.12; b.slab(m.stone, -X - 0.24, X + 0.24, yr - 0.03, yr + 0.08, ZB - 0.24, ZF + 0.24, stone(640), { bev: 0.03 });
  const Q = [v3(-X + e, yr + 0.08, ZF - e), v3(X - e, yr + 0.08, ZF - e), v3(X - e, yr + 0.08, ZB + e), v3(-X + e, yr + 0.08, ZB + e)]; for (let i = 0; i < 4; i++) balustrade(S, Q[i], Q[(i + 1) % 4], 642 + i, { h: 0.7, ends: [true, false] });
  b.within(frame(v3(0, yr + 0.08, zc)), () => {
    const r = 1.42; polySlab(b, m.stone, r + 0.2, 0, 0.24, (j) => stone(j)); eachSide(b, r, 0.24, (j, w) => { facade(S, w, 1.25, [{ x: 0, y: 0.22, w: 0.5, h: 0.8, kind: 'arch' }], 650 + j); b.slab(m.stone, w / 2 - 0.08, w / 2 + 0.08, 0, 1.25, -0.06, 0.07, stone(j + 11), { bev: 0.01 }); });
    polySlab(b, m.stone, r + 0.12, 1.49, 1.6, (j) => stone(j + 20), { under: true }); polySlab(b, m.stone, r + 0.05, 1.6, 1.86, () => tone(REN_BLUE)); polySlab(b, m.stone, r + 0.26, 1.86, 1.99, (j) => stone(j + 30), { under: true });
    b.within(frame(v3(0, 2.02, 0)), () => { dome(S, 1.48, 1.6, 8, 660); b.within(frame(v3(0, 1.6, 0)), () => domeLantern(S, 0.33, 0.7, 665)); });
  });
  // Zeichen über dem Mittelbogen: blaue Scheibe, Axt und Hammer aus Messing
  b.within(frame(v3(0, yr + 0.08, ZF - e - 0.02)), () => { b.slab(m.stone, -0.75, 0.75, 0, 0.3, -0.2, 0.2, stone(670), { bev: 0.03 }); b.within(frame(v3(0, 1.0, 0), 0, Math.PI / 2), () => b.lathe(S.r.brass, [[0.001, -0.12], [0.76, -0.12], [0.8, 0], [0.76, 0.1], [0.64, 0.11], [0.62, 0.05], [0.619, 0.05], [0.001, 0.05]], far ? 16 : 36, (_q, i) => tone(i > 5 ? REN_BLUE : REN_GOLD))); b.within(frame(v3(0, 1.0, 0.13)), () => sign(k, 6, 1.15, 672)); });
  gear(k, 6, 0.05); wheelFrame(k, 6, 0.05); for (const s of [-1, 1]) b.within(frame(v3(s * 1.2, 2.6, ZF + 0.09)), () => cresset(S));
}

// ── Tabelle ─────────────────────────────────────────
const work = (job: string) => [
  { at: [0, 3.6] as [number, number], face: Math.PI, job, path: [[0, 4.4], [0, 3.6]] as Array<[number, number]> },
  { at: [-2.45, 2.65] as [number, number], face: Math.PI, job: 'richtet Klingen auf dem Amboss', path: [[-2.0, 4.0], [-2.45, 2.65]] as Array<[number, number]> },
  { at: [2.1, 2.72] as [number, number], face: Math.PI, job: 'gibt Werkzeug aus', path: [[1.7, 4.1], [2.1, 2.72]] as Array<[number, number]> },
];
const flags = (x: number, z: number, y: number, top: number, c: [number, number], len = 0.95) => [-1, 1].map((s) => ({ at: v3(s * x, y, z), top, len, h: 0.46, dir: s as 1 | -1, color: c[s < 0 ? 0 : 1] }));
const lights = (x: number, y: number, z: number, r: number) => [-1, 1].map((s) => ({ at: v3(s * x, y, z), r, h: 0.4, light: 4 }));
export const WERKZEUGLAGER_STUFEN: Stages = {
  2: { key: 'werkzeuglager-2', distance: 56, build: longhouse, stock: stock(2), moving: drill(2), fires: lights(3.35, TORCH_H, 0.75, 0.08), work: work('bohrt Löcher in Steinbeile') },
  3: { key: 'werkzeuglager-3', distance: 58, build: gallery, stock: stock(3), moving: drill(3), fires: lights(3.3, 0.84, 0.85, 0.13), flags: flags(3.2, -0.2, 0, 6.0, [B.RED, B.BLUE], 0.8), work: work('bohrt mit dem Bronzebohrer') },
  4: { key: 'werkzeuglager-4', distance: 60, build: temple, stock: stock(4), moving: wheelParts(4, 0.05), effects: shower(4, 0.05), fires: lights(1.3, 1.27, 1.15, 0.12), work: work('schleift Äxte am Schleifstein') },
  5: { key: 'werkzeuglager-5', distance: 62, build: guildhall, stock: stock(5), moving: wheelParts(5, 0.05), effects: shower(5, 0.05), fires: lights(1.15, 2.57, 0.79, 0.09), flags: [{ at: v3(0, D[5].F[1][1] + 0.25 + 3.0, -2.9), top: 1.6, len: 1.0, h: 0.5, dir: 1, color: 0xb5392f }], work: work('schleift Äxte mit dem Tritt') },
  6: { key: 'werkzeuglager-6', distance: 64, build: loggia, stock: stock(6), moving: wheelParts(6, 0.05), effects: shower(6, 0.05), fires: lights(1.2, 2.72, 0.89, 0.09), flags: flags(2.8, -3.1, 7.7, 2.3, [REN_BLUE, 0xc4442e]), work: work('schleift Stahl mit dem Tritt') },
};
