// Rüstmacher, Ausbaustufen 2–5 (s_armorer): An einer umlaufenden Hängebahn wandern Panzer von Station zu Station. Hinten links holt der Schlitten
// einen rohen Panzer aus der Truhe, am linken Ende wird er über der Esse heiß, vorn links taucht er in den Bottich (Dampf), vorn drehen ihn
// Bürstenwalzen blank, und am Ende der Runde sinkt er fertig in die Truhe. Stufe 2 härtet Leder in heißem Wachs, danach Bronze, Stahl und Prunkharnische.
// Rundherum stehen fertige Rüstungen auf Ständern, mit jeder Stufe mehr. Meter (Platz 4,7 bis 6,6 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import * as A from './antike';
import * as B from './bronze';
import { pool } from './antikhof';
import { anvil, hotMetal, sparks, steam, STEEL, tool } from './esse';
import { cycle, poolMaterial, track } from './fliessen';
import { fitting } from './grube-stufen';
import { besidePier, FLOOR, house, light, lightFire, pier, way, type House } from './haus-stufen';
import type { BauKit } from './kit';
import { epochShield, HEARTH_Y, hearth, pike, stoneOf } from './krieger-stufen';
import { corinthian } from './kriegsschmiede';
import { style } from './land-stufen';
import { armorStand, cuirass as hideCuirass, hideRoll, hungSheet, stretchFrame } from './leder';
import { rimOf } from './ofen-stufen';
import { armour, cuirass as plate } from './plattnerei';
import { BLUE as REN_BLUE, GOLD } from './renaissance';
import { kitSwarm, openFire, type Kits, type Stages, type StageSpec } from './stufen';
import { frame, pol, range, shade, TAU, v3, type V } from './teile';
import { dressYard, yard } from './urzeit';
import { bar, basin, flywheel, post, timber } from './werk-stufen';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße je Stufe ───────────────────────────────────

/** `N` = Plätze an der Bahn (6 oder 10), `P` = Abstand, `suits` = Rüstungen vorn [Winkel], `tone` = Metall der fertigen Panzer. */
const Q = [
  { R: 4.45, N: 6, P: 1.12, hall: { w: 4.6, d: 1.5, H: 3.3, bays: 3 }, suits: [-0.95, -1.35, 0.95], tone: 0 },
  { R: 5.1, N: 6, P: 1.2, hall: { w: 5.2, d: 1.7, H: 3.6, bays: 3 }, suits: [-0.82, -1.16, 0.82, 1.16], tone: 0xe0a050 },
  { R: 5.8, N: 10, P: 1.06, hall: { w: 6.2, d: 1.9, H: 3.5, bays: 3, up: 1.1 }, suits: [-0.66, -0.94, -1.22, 0.66, 0.94, 1.22], tone: STEEL },
  { R: 6.4, N: 10, P: 1.14, hall: { w: 7.0, d: 2.1, H: 3.5, bays: 5, up: 1.7 }, suits: [-0.6, -0.84, -1.08, -1.32, 0.6, 0.84, 1.08, 1.32], tone: 0xe6eef6 },
] as const;
const q = (T: number) => Q[T - 2];
const C = v3(0, 0, 0.1), HR = 2.72, NECK = 0.45, DIP = 1.36;
/** Halbe Gerade und Bogen der Bahn: zwei Plätze liegen auf jedem Bogen, die Masten stehen in dessen Mitte. */
const rho = (T: number) => (2 * q(T).P) / Math.PI, half = (T: number) => ((q(T).N === 6 ? 1 : 3) * q(T).P) / 2;
/** Ort an der Bahn nach `s` Plätzen ab der Truhe (hinten links), `a` = Richtung nach außen. */
function railAt(T: number, s0: number): { p: V; a: number } {
  const { N, P } = q(T), s = cycle(s0, N), r = rho(T), L = half(T), m = N / 2 - 2;
  if (s <= 2) { const a = Math.PI + (s * Math.PI) / 2; return { p: pol(a, r, 0).add(v3(-L, 0, 0)).add(C), a }; }
  if (s <= 2 + m) return { p: v3(-L + (s - 2) * P, 0, r).add(C), a: 0 };
  if (s <= 4 + m) { const a = ((s - 2 - m) * Math.PI) / 2; return { p: pol(a, r, 0).add(v3(L, 0, 0)).add(C), a }; }
  return { p: v3(L - (s - 4 - m) * P, 0, -r).add(C), a: Math.PI };
}

// ── Ablauf ──────────────────────────────────────────

const STEP = 9, MOVE = 2;
const u = (t: number) => cycle(t, STEP), go = (t: number) => smoothstep(u(t), 0.15, MOVE), stepOf = (t: number) => Math.floor(t / STEP);
/** Truhe: hinunter mit dem fertigen, herauf mit dem rohen Panzer. */
const chestY = (t: number) => -DIP * track(u(t), [[2.4, 0], [4.0, 1], [5.2, 1], [7.0, 0]]);
const heatY = (t: number) => -0.4 * track(u(t), [[2.3, 0], [3.2, 1], [7.4, 1], [8.4, 0]]);
const DIVE = 3.3, dipY = (t: number) => -DIP * track(u(t), [[2.3, 0], [DIVE + 0.5, 1], [5.8, 1], [7.6, 0]]);
const press = (t: number) => track(u(t), [[2.4, 0], [3.2, 1], [7.6, 1], [8.4, 0]]);
const hot = (T: number) => T > 2, brushes = (T: number) => (q(T).N === 6 ? [3] : [3, 4]);

/** Ein fertiger Panzer der Stufe, Ursprung = Hals (Aufhängung). */
function ware(k: Kits, T: number) {
  const { b } = k;
  if (T === 2) { b.within(frame(v3(0, -1.42, 0)), () => hideCuirass(k.t, 'bone', 16000)); return; }
  b.within(frame(v3(0, -0.52, 0)), () => { plate(k.H, q(T).tone);
    // Schurz: Lederstreifen mit Bronze, später eiserne Beintaschen
    const N = 14, w = 0.09; for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * TAU, p = v3(Math.sin(a) * 0.205, -0.09, Math.cos(a) * 0.165); b.within(frame(p, Math.atan2(Math.sin(a) / 0.205, Math.cos(a) / 0.165), -0.12), () => { b.beam(T === 3 ? k.t.m.hide : k.M.m.iron, v3(0, 0.02, 0), v3(0, -0.17, 0), w, 0.012, T === 3 ? shade(i % 2 ? 0xc4482f : 0xe8c890, i, 0.05) : new THREE.Color(q(T).tone), { up: v3(0, 0, 1), bevel: 0.15 }); if (T !== 4) b.blob(k.a.m.gold, v3(0, -0.14, 0.01), 0.02, 0.02, 0.01, new THREE.Color(GOLD), 1, 1, 0, 7, 4); }); }
    if (T === 5) { k.b.tube(k.a.m.gold, range(-0.9, 0.9, 10).map((a) => v3(Math.sin(a) * 0.222, 0.3 - 0.05 * Math.cos(a * 2), Math.cos(a) * 0.196)), [0.012], new THREE.Color(GOLD), 6); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.blob(k.M.m.iron, v3(s * (0.215 + i * 0.03), 0.4 - i * 0.05, 0), 0.08 - i * 0.008, 0.045, 0.1, new THREE.Color(i % 2 ? GOLD : q(T).tone), 1, 1, 0, 12, 6); }
  });
}

function moving(T: number): NonNullable<StageSpec['moving']> {
  const n = style(T), r = rho(T), L = half(T);
  // Schlitten am linken Mast: hält ein Stück der Schiene und fährt mit dem Panzer hinunter
  const sled = (name: string, slot: number, y: (t: number) => number): NonNullable<StageSpec['moving']>[number] => ({ name, at: v3(-L, HR, 0).add(C), ry: railAt(T, slot).a, move: (o, t) => { o.position.y = y(t); }, build: (k) => { const { b } = k, [met, mc] = fitting(k, n); for (const s of [-1, 1]) { b.beam(met, v3(s * 0.12, -0.19, 0.1), v3(s * 0.12, -0.19, r + 0.03), 0.045, 0.06, mc, { bevel: 0.1 }); b.beam(met, v3(s * 0.12, -0.2, r), v3(s * 0.12, 0, r), 0.04, 0.04, mc, { bevel: 0.1 }); b.block(met, s * 0.11, -0.19, 0, 0.05, 0.3, 0.26, mc, 'y', 0.1); } railBit(k, n, v3(-0.17, 0, r), v3(0.17, 0, r)); } });
  return [
    sled('schlitten-truhe', 0, chestY), sled('schlitten-bottich', 2, dipY), ...(hot(T) ? [sled('schlitten-esse', 1, heatY)] : []),
    ...[-1, 1].map((s): NonNullable<StageSpec['moving']>[number] => ({ name: `treibrad${s}`, at: v3(s * L, HR + 0.02, 0).add(C), move: (o, t) => { o.rotation.y = ((stepOf(t) + go(t)) * Math.PI) / 2; }, build: (k) => { k.b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => flywheel(k, n, r - 0.07, 0.07, 6, 16020 + s)); if (s > 0) { const [met, mc] = fitting(k, n), y = -HR + 1.02; k.b.lathe(met, [[0.13, y - 0.12], [0.15, y - 0.1], [0.15, y + 0.1], [0.13, y + 0.12]], k.far ? 12 : 18, () => mc); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; bar(k, n, pol(a, 0.13, y), pol(a, 0.62, y), 0.06, 16030 + i); k.b.blob(met, pol(a, 0.64, y), 0.045, 0.045, 0.045, mc, 1, 1, 0, 9, 6); } } } })),
    ...brushes(T).flatMap((slot, i): NonNullable<StageSpec['moving']> => { const x = railAt(T, slot).p.x, y = HR - NECK - 0.32, at = v3(x, y, C.z + r - 0.47); return [
      { name: `arm${i}`, at, move: (o, t) => { o.position.z = 0.13 * press(t); }, build: (k) => { const [met, mc] = fitting(k, n); for (const s of [-1, 1]) { k.b.block(met, 0, s * 0.33, -0.1, 0.09, 0.05, 0.34, mc, 'z', 0.1); } } },
      { name: `buerste${i}`, at, move: (o, t) => { o.position.z = 0.13 * press(t); o.rotation.y = -t * 9; }, build: (k) => { const [met, mc] = fitting(k, n), { b, x: X, far } = k; b.lathe(met, [[0.03, -0.33], [0.03, 0.33]], far ? 9 : 10, () => mc); b.lathe(X.m.straw, [[0.03, -0.29], [0.12, -0.28], [0.13, -0.1], [0.125, 0.1], [0.12, 0.28], [0.03, 0.29]], far ? 12 : 22, (a, j) => shade(T === 2 ? 0xe8c878 : 0xf0dcae, Math.floor(a * 4) + j, 0.12)); if (!far) for (let j = 0; j < 90; j++) { const a = j * 2.4, yy = -0.27 + (j / 90) * 0.54; b.beam(X.m.straw, pol(a, 0.1, yy), pol(a + 0.1, 0.15, yy), 0.012, 0.012, shade(0xf4dca0, j), { bevel: 0, ends: false }); } } },
    ]; }),
  ];
}
/** Schiene: Holz mit Metallband oben, ab Stufe 4 ganz aus Eisen oder Messing. */
function railBit(k: Kits, n: number, p: V, q1: V) { const [met, mc] = fitting(k, n); if (n < 5) k.b.beam(k.x.m.wood, p, q1, 0.08, 0.08, timber(n, 3), { bevel: 0.1, up: v3(0, 1, 0) }); k.b.beam(met, p.clone().setY(p.y + (n < 5 ? 0.05 : 0)), q1.clone().setY(q1.y + (n < 5 ? 0.05 : 0)), n < 5 ? 0.09 : 0.07, n < 5 ? 0.02 : 0.1, mc, { bevel: 0.05, up: v3(0, 1, 0) }); }

// ── Festes ──────────────────────────────────────────

function machine(k: Kits, T: number) {
  const { b, x, t, far } = k, n = style(T), { N, P } = q(T), r = rho(T), L = half(T), { mat, c } = stoneOf(k, n), [met, mc] = fitting(k, n), top = HR + 0.42;
  // Schiene mit Lücken an den Schlitten
  const gaps = [0, 2, ...(hot(T) ? [1] : [])], gap = 0.18 / P, cuts = far ? 2 : 6;
  for (let i = 0; i < N; i++) { const a = i + (gaps.includes(i) ? gap : 0), e = i + 1 - (gaps.includes((i + 1) % N) ? gap : 0); for (let j = 0; j < cuts; j++) railBit(k, n, railAt(T, lerp(a, e, j / cuts)).p.setY(HR), railAt(T, lerp(a, e, (j + 1) / cuts) - 1e-4).p.setY(HR)); }
  // Zwei Masten mit Firstbalken, Arme halten die Schiene von oben
  for (const s of [-1, 1]) b.within(frame(C), () => { post(k, n, s * L, 0, top, 16100 + s, 0.17, false); b.slab(mat, s * L - 0.3, s * L + 0.3, 0, 0.14, -0.3, 0.3, c(s), { bev: 0.04 }); });
  b.within(frame(C), () => { bar(k, n, v3(-L - 0.3, top + 0.08, 0), v3(L + 0.3, top + 0.08, 0), 0.16, 16104, 0.17); for (const s of [-1, 1]) { if (n === 3) B.horns(b, k.a.bronze, v3(s * L, top + 0.16, 0), 0.5); else b.blob(k.a.m.gold, v3(s * (L + 0.34), top + 0.08, 0), 0.1, 0.11, 0.11, new THREE.Color(0xf0c050), 1, 1, 0, 12, 8); } b.within(frame(v3(0, top + 0.5, 0)), () => { b.block(met, 0, -0.26, 0, 0.07, 0.3, 0.07, mc, 'y', 0.1); b.within(frame(v3(0, 0.16, 0.04)), () => epochShield(k, n, 0.27 + T * 0.02, 0, 16106)); }); });
  for (let i = 0; i < N; i++) { const o = railAt(T, i + 0.5), foot = v3(clamp(o.p.x, -L - 0.05, L + 0.05), top + 0.08, C.z), e = o.p.clone().setY(top + 0.08), d = e.clone().sub(foot).setLength(0.05); b.beam(met, foot, e.clone().add(d), 0.055, 0.07, mc, { bevel: 0.1 }); b.beam(met, e, e.clone().setY(HR + 0.05), 0.05, 0.05, mc, { bevel: 0.1 }); }
  // Eigener Mast für die Bürsten, die nicht am rechten Mast hängen
  for (const slot of brushes(T)) { const X = railAt(T, slot).p.x, y = HR - NECK - 0.32, z = C.z + r - 0.47 - 0.24; if (N > 6) b.within(frame(C), () => post(k, n, X, 0, top, 16110 + slot, 0.13, false)); for (const s of [-1, 1]) b.block(met, X, y + s * 0.33 + s * 0.045, (z + C.z) / 2 + 0.06, 0.12, 0.04, Math.abs(z - C.z) + 0.34, mc, 'z', 0.1); }
  // Truhe
  { const p = railAt(T, 0).p, w = 0.47, d = 0.33, H = 1.02; b.within(frame(p.clone().add(v3(0, 0, -0.02))), () => { for (let j = 0; j < 4; j++) { const y0 = 0.04 + j * 0.245, y1 = y0 + 0.238; for (const s of [-1, 1]) { b.slab(x.m.wood, -w, w, y0, y1, s * d - 0.035, s * d + 0.035, shade(0xc99a62, j + s * 5), { bev: 0.01, under: true }); b.slab(x.m.wood, s * w - 0.035, s * w + 0.035, y0, y1, -d + 0.035, d - 0.035, shade(0xc99a62, j + s * 9), { bev: 0.01, under: true }); } } for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.block(met, sx * w, H / 2 + 0.02, sz * d, 0.09, H, 0.09, mc, 'y', 0.05); for (const s of [-1, 1]) b.block(met, 0, 0.55, s * (d + 0.04), w * 2, 0.06, 0.015, mc, 'x', 0); b.quad(t.m.hide, v3(-w, 0.08, d), v3(w, 0.08, d), v3(w, 0.08, -d), v3(-w, 0.08, -d), new THREE.Color(0xa8623a), 1); }); }
  // Bottich
  { const p = railAt(T, 2).p; if (n === 5) b.within(frame(p), () => basin(k, n, 0.72, 0.66, 1.04, 16120, 0.12)); else b.within(frame(p), () => { const R1 = 0.47, prof: Array<[number, number]> = [[R1 + 0.04, 0.0], [R1 + 0.06, 0.1], [R1, 0.16], [R1 - 0.02, 0.5], [R1 + 0.02, 0.9], [R1 + 0.05, 0.96], [R1 + 0.05, 1.04], [R1 - 0.08, 1.04], [R1 - 0.09, 0.1], [0.001, 0.08]], m = n === 4 ? mat : met; b.lathe(m, prof, far ? 18 : 36, (e, i) => (i > 7 ? new THREE.Color(0x8a7258) : n === 4 ? c(16115) : mc.clone().multiplyScalar(0.94 + 0.08 * Math.sin(e * 7)))); if (n === 4) for (const [y0, col] of [[0.36, A.BLUE], [0.56, A.RED]] as const) b.lathe(a4(k), [[R1 - 0.02, y0], [R1 + 0.014, y0 + 0.005], [R1 + 0.014, y0 + 0.1], [R1 - 0.02, y0 + 0.105]], far ? 18 : 36, () => new THREE.Color(col)); if (n === 6) b.lathe(k.S.r.patina, [[R1 + 0.015, 0.42], [R1 + 0.04, 0.46], [R1 + 0.045, 0.62], [R1 + 0.02, 0.66]], far ? 18 : 36, () => new THREE.Color(0x9ad8c0)); for (const s of [-1, 1]) b.tube(met, [v3(s * (R1 + 0.02), 0.88, -0.1), v3(s * (R1 + 0.12), 0.86, 0), v3(s * (R1 + 0.02), 0.88, 0.1)], [0.022], mc, 7); });
    if (T === 2) b.within(frame(p), () => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; if (Math.abs(a - Math.PI) > 0.5) t.pebble(pol(a, 0.68, 0.07), 0.2, 0.16, 0.17, 16130 + i); } for (let i = 0; i < 7; i++) t.log(pol(i * 0.9 - 2.6, 0.62, 0.05), pol(i * 0.9 - 2.4, 0.4, 0.14), 0.04, 0.035, { mat: t.m.wood, tint: shade(0x8a5a3a, i), seed: 16140 + i, seg: 7, rings: 2 }); }); }
  // Esse am linken Ende
  if (hot(T)) { const p = railAt(T, 1).p; hearth(k, n, p, 0.34, 16150); }
  // Ambosse mit Werkzeug vorn rechts
  { const p = anvilAt(T); b.within(frame(p), () => b.slab(mat, -0.3, 0.3, 0, 0.42, -0.24, 0.24, c(17), { bev: 0.04 })); anvil(b, k.a.m, frame(p.clone().setY(0.42), 0.3), 0.4, 1, 5); tool(b, k.a.m, frame(p.clone().add(v3(0.05, 0.86, 0.02)), 1.2, Math.PI / 2), 'hammer', 0.42, 6); }
}
const a4 = (k: Kits) => k.a.bronze.plaster;
const anvilAt = (T: number) => { const p = railAt(T, q(T).N / 2 + 1).p; return v3(p.x + 0.85, 0, C.z + 0.75); };

/** Eine fertige Rüstung auf ihrem Ständer. */
function suit(k: Kits, T: number, i: number, seed: number) {
  const { b, t, x, a, far } = k, n = style(T);
  if (T === 2) { armorStand(t, x, v3(0, 0.12, 0), 0, (['bone', 'painted', 'fur'] as const)[i % 3], (['tusk', 'crest', 'horned'] as const)[i % 3], seed); const s = stoneOf(k, n); b.lathe(s.mat, [[0.46, 0], [0.46, 0.1], [0.42, 0.13], [0.001, 0.13]], far ? 12 : 26, (e) => s.c(seed + Math.floor(e * 2))); return; }
  if (T > 3) { armour(k.H, new THREE.Matrix4(), T === 4 ? STEEL : [0xe6eef6, 0xe8c078, 0xa8b8cc][i % 3], [0xc23a34, 0x2f62b0, 0xe0b040][i % 3], seed, 0.5); return; }
  const { mat, c } = stoneOf(k, n);
  b.lathe(mat, [[0.4, 0], [0.4, 0.12], [0.32, 0.17], [0.001, 0.18]], far ? 12 : 28, () => c(seed)); b.block(x.m.wood, 0, 0.8, 0, 0.1, 1.3, 0.1, shade(A.BLUE, seed), 'y', 0.2); b.beam(x.m.wood, v3(-0.32, 1.42, 0), v3(0.32, 1.42, 0), 0.06, 0.06, shade(A.BLUE, seed + 1), { bevel: 0.2 });
  b.within(frame(v3(0, 1.5, 0)), () => ware(k, T)); b.blob(a.bronze.plaster, v3(0, 1.62, 0), 0.1, 0.14, 0.11, new THREE.Color(0xe6bf8e), seed, 1, 0, far ? 7 : 12, far ? 5 : 8);
  b.within(frame(v3(0, 1.56, 0.01)), () => corinthian(b, a.m, 0.13, 0.155, 0.32, [[A.RED], [A.BLUE], [A.IVORY, A.RED]][i % 3], 0.34)); b.within(frame(v3(-0.32, 0.6, 0.3), -0.1, -0.16), () => epochShield(k, 4, 0.36, i, seed + 3)); b.within(frame(v3(0.4, 0.02, 0.05)), () => pike(k, n, 2.0, seed + 4));
}
const suitAt = (T: number, a: number) => pol(a, q(T).R - 0.95, 0);

const hallZ = (T: number) => -(q(T).R - q(T).hall.d / 2 - 0.5);
function hall(k: Kits, T: number) {
  const { b, x, t, far } = k, n = style(T), { hall: h } = q(T), y = FLOOR[n], D = h.d - 0.45, o: House = { ...h, seed: 16200 + T * 20, rise: n === 5 ? 1.3 : n === 4 ? 0.75 : 1.0, porch: D, blind: true, doors: [], arch: 0.84 };
  b.within(frame(v3(0, 0, hallZ(T))), () => {
    house(k, n, o); const zb = h.d / 2 - D, bw = h.w / h.bays, top = h.H - y - (n === 3 ? 1.0 : 0.55);
    // je Achse eine Rüstung vor bunten Häuten
    for (let i = 0; i < h.bays; i++) { const X = -h.w / 2 + (i + 0.5) * bw; b.within(frame(v3(X, y, zb + 0.62)), () => suit(k, T, i + 1, 16210 + i * 9));
      if (i < h.bays - 1) b.within(frame(v3(X + bw / 2, y + Math.min(1.9, top), zb + 0.16)), () => { b.beam(x.m.wood, v3(-0.42, 0, 0), v3(0.42, 0, 0), 0.07, 0.07, timber(n, i), { bevel: 0.2 }); if (!far) for (const s of [-1, 1]) b.block(x.m.wood, s * 0.4, 0.0, -0.09, 0.05, 0.06, 0.16, timber(n, i + 2), 'z', 0.1); hungSheet(t, 0.045, 0.62, 1.05, [0xb5432a, 0xd8a050, 0x5f7f5a, 0x8a4a2c][i % 4], 16260 + i); }); }
  });
}

const PIERS = (T: number) => { const { R } = q(T), r = R - 0.42; return [-1, 1].map((e) => { const x = e * 1.05; return v3(x, 0, Math.sqrt(r * r - x * x) - 0.05); }); };
const LAMPS = (T: number) => { const { R } = q(T); return [-1, 1].map((e) => pol(e * (T > 3 ? 1.52 : 1.62), R - 0.75, 0)); };
const FRONT = (T: number) => C.z + rho(T) + 1.12;

const build = (T: number) => (k: Kits) => {
  const n = style(T), { R, suits, hall: h } = q(T), rim = rimOf(R, 1601), soot = new THREE.Color(0x8a7460), L = half(T), E = PIERS(T), F = FRONT(T), hearthAt = railAt(T, 1).p, an = anvilAt(T);
  yard(k.t, R, rim, (px, pz, c) => { c.lerp(soot, 0.4 * (1 - smoothstep(Math.hypot(px - hearthAt.x, pz - hearthAt.z), 0.5, 1.5))); return 1.14; });
  hall(k, T); machine(k, T);
  suits.forEach((a, i) => k.b.within(frame(suitAt(T, a), a * 0.75), () => suit(k, T, i, 16300 + i * 11)));
  // Häute: Spannrahmen links hinten, Rollen rechts hinten
  const zs = hallZ(T) + h.d / 2; { const X = R * 0.8, z = zs + 0.95 - T * 0.05; stretchFrame(k.t, k.x, v3(-X, 0, z), 0.9, 1.15, 1.35, [0xf0d8ac, 0xe0b880, 0xc8965c], 16400); for (let i = 0; i < 2 + T; i++) { const row = i < 3 ? 0 : i < 5 ? 1 : 2, j = i < 3 ? i : i < 5 ? i - 3 : i - 5; hideRoll(k.t, frame(v3(X, row * 0.24, z + (j - 1 + row * 0.5) * 0.3), 0.0), 0.8, 0.145, [0xd89a5c, 0xb5432a, 0x9a6238, 0x6f8a5a][i % 4], 16410 + i); } }
  way(k, n, E[0].x + 0.27, E[1].x - 0.27, F + 0.42, E[0].z + 0.12, 16420); way(k, n, railAt(T, 2).p.x - 0.4, Math.max(an.x - 0.2, 1.1), F - 0.38, F + 0.4, 16430);
  E.forEach((p, i) => pier(k, n, p, 1.1 + T * 0.12, 0.36 + T * 0.03, 16440 + i)); LAMPS(T).forEach((p, i) => light(k, n, p, 16450 + i));
  dressYard(k.t, R, rim, 50, 55, (px, pz) => Math.hypot(px, pz) < R - 0.1 && pz > zs + 0.3 && !(Math.abs(px) < L + 1.6 && pz < F + 0.5 && pz > -1.4) && !(Math.abs(px) < 1.1 && pz > 0) && suits.every((a) => suitAt(T, a).distanceTo(v3(px, 0, pz)) > 0.65) && !(Math.abs(px) > R * 0.62 && pz < zs + 1.7));
};

/** Aufhänger, Panzer in jedem Zustand, Glut und Farbe. */
function wares(T: number, g: THREE.Group, kit: BauKit, day: DaylightState, anims: Anim[]) {
  const n = style(T), { N } = q(T), eu = new THREE.Euler(), col = new THREE.Color();
  const hooks = kitSwarm(g, kit, day, N, (k) => { const { b } = k, [met, mc] = fitting(k, n); for (const s of [-1, 1]) b.block(met, 0, 0, s * 0.065, 0.1, 0.13, 0.03, mc, 'y', 0.1); b.block(met, 0, -0.08, 0, 0.1, 0.03, 0.16, mc, 'z', 0.1); b.tube(met, [v3(0, -0.08, 0), v3(0, -NECK + 0.02, 0)], [0.018], mc, 7); b.beam(k.x.m.wood, v3(-0.17, -NECK, 0), v3(0.17, -NECK, 0), 0.05, 0.05, timber(n, 1), { bevel: 0.2 }); });
  const done = kitSwarm(g, kit, day, N, (k) => ware(k, T)), raw = T === 2 ? kitSwarm(g, kit, day, 3, (k) => k.b.within(frame(v3(0, -1.42, 0)), () => hideCuirass(k.t, 'plain', 16001))) : null, glow = hotMetal();
  const fire = T > 2 ? kitSwarm(g, kit, day, 1, (k) => { const M = { ...k.M, m: { ...k.M.m, iron: glow.mat, stone: glow.mat, gold: glow.mat } }; k.b.within(frame(v3(0, -0.52, 0)).multiply(new THREE.Matrix4().makeScale(1.012, 1.004, 1.012)), () => plate({ ...k.H, M } as typeof k.H, 0x6f625a)); }) : null;
  const dull = new THREE.Color(T === 2 ? 0xffffff : 0x8a8078), black = new THREE.Color(T === 2 ? 0x7a5c48 : 0x4a4a50), white = new THREE.Color(0xffffff), B0 = brushes(T);
  const step = (t: number) => {
    const s = u(t), e = go(t);
    for (let i = 0; i < N; i++) {
      // Platz i am Ende des Schritts; unterwegs kommt das Stück von Platz i − 1
      const o = railAt(T, i - 1 + e), dy = i === 0 ? chestY(t) : i === 1 && fire ? heatY(t) : i === 2 ? dipY(t) : 0, k = B0.indexOf(i), spin = k >= 0 ? smoothstep(s, 3.0, 7.8) * TAU * 3 : 0, p = o.p.setY(HR + dy);
      eu.set(0, o.a + spin, 0); hooks.put(i, p, eu); p.y -= NECK;
      const fresh = i === 0 ? s > 4.6 : i === 1 || (i === 2 && s < DIVE + 0.6);
      if (raw) { if (i < 3) { if (fresh) raw.put(i, p, eu); else raw.hide(i); } if (fresh) { done.hide(i); continue; } }
      done.put(i, p, eu);
      if (i === 0 && !fresh) col.copy(white); else if (fresh) col.copy(dull); else if (i === 2) col.copy(black); else if (k >= 0) col.copy(black).lerp(white, (k + smoothstep(s, 3.0, 7.6)) / B0.length); else col.copy(white);
      done.tint(i, col);
    }
    // Glut: wächst über der Esse, bleibt bis zum Eintauchen
    if (fire) { const heat = s < DIVE ? 0.6 - s * 0.03 : s < DIVE + 0.7 ? 0.5 * (1 - (s - DIVE) / 0.7) : 0.6 * smoothstep(s, 3.9, 7.6), i = s < 3.9 ? 2 : 1, o = railAt(T, i - 1 + e); if (heat < 0.02) fire.hide(0); else { eu.set(0, o.a, 0); fire.put(0, o.p.setY(HR + (i === 2 ? dipY(t) : heatY(t)) - NECK), eu); } glow.set(heat); fire.done(); }
    hooks.done(); done.done(); raw?.done();
  };
  step(0); anims.push(step);
}

// ── Stufen ──────────────────────────────────────────

const stage = (T: number, colors: [number, number]): StageSpec => {
  const n = style(T), E = PIERS(T), F = FRONT(T), tub = railAt(T, 2).p, an = anvilAt(T), H = railAt(T, 1).p, fire = hot(T) ? openFire(H.clone().setY(HEARTH_Y[n] + 0.05), 0.3, 0.75, { light: 7, seed: 16500 }) : openFire(tub.clone().add(v3(-0.1, 0.05, 0.6)), 0.16, 0.45, { light: 5, seed: 16500, sparks: false });
  return {
    key: `ruestmacher-${T}`, distance: 36 + T * 4, build: build(T), moving: moving(T), fires: LAMPS(T).map((p) => lightFire(n, p)),
    flags: E.map((p, i) => ({ at: besidePier(p, 0.36 + T * 0.03, i ? 1 : -1), top: 2.4 + T * 0.25, len: 0.85, h: 0.44, dir: (i ? 1 : -1) as 1 | -1, color: colors[i] })),
    work: [
      { at: [tub.x, F], face: Math.PI, job: 'härtet die Panzer im Bottich', path: [[0, E[0].z], [0, F + 0.3], [tub.x, F]] },
      { at: [an.x - 0.25, F + 0.02], face: Math.PI - 0.4, job: 'treibt Beulen am Amboss aus', path: [[0, E[0].z], [0.1, F + 0.3], [an.x - 0.25, F + 0.02]] },
    ],
    effects: (g, day, anims, kit) => {
      wares(T, g, kit, day, anims); fire(g, day, anims);
      const wet = poolMaterial(anims, T === 2 ? 0xd9a34a : 0x5f8f98, 0.4); if (n === 5) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.715, 0.8, 0.655), wet); o.position.set(tub.x, 0.54, tub.z); o.userData.live = true; g.add(o); } else g.add(pool(0.385, 0.94, tub, wet, 0.8));
      steam(g, day, anims, tub.clone().setY(1.0), (t) => { const s = u(t) - DIVE; return s < 0 ? -1 : s; }, { n: 34, size: 0.9 + T * 0.06, height: 1.9, life: 2.2, during: hot(T) ? 2.6 : 1.4 });
      if (hot(T)) for (const [j, i] of brushes(T).entries()) { const p = railAt(T, i).p; sparks(g, anims, { n: 26, at: v3(p.x, HR - NECK - 0.3, p.z - 0.17), dir: v3(1, 0.2, 0.25), spread: 0.4, speed: 2.0, life: 0.5, seed: 16510 + j * 40, size: 0.012, age: (t, h) => { const s = u(t); return s < 3.3 || s > 7.4 ? -1 : cycle(s - h * 0.5, 0.5); } }); }
    },
  };
};

export const RUESTMACHER_STUFEN: Stages = { 2: stage(2, [B.RED, B.OCHRE]), 3: stage(3, [A.RED, A.BLUE]), 4: stage(4, [0xb5392f, 0xe0a53c]), 5: stage(5, [REN_BLUE, 0xb5392f]) };
