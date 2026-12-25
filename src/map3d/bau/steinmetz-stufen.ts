// Steinmetz, Ausbaustufen 2–5 (s_mason): In der Mitte steht jetzt eine Steinsäge. Ein Wagen bringt den rohen Block aus der Halle unter das Gestell,
// das Sägegatter schwingt an vier Stangen hin und her und sinkt dabei durch den Stein; sind die Platten fertig, hebt es sich, und der Wagen fährt sie zurück.
// Kurbel und Pleuel treibt eine Welle: erst ein Schwungstein mit Handkurbel, dann ein Schwungrad, ein Tretrad, zuletzt Tretrad mit Messingrad.
// Dieselbe Welle dreht über ein Seil die Säule, die nebenan poliert wird. Der Fuchs, das Zeichen des Steinmetzes, wird mit jeder Stufe größer.
// Meter (Platz 5,2 bis 7,4 m), Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { treadWheel } from './baustoff';
import * as B from './bronze';
import { blockStack, carvedSpiral, chips, ladder, LIME, relief, stoneBlock } from './fels';
import { tool } from './esse';
import { cycle, pour, track } from './fliessen';
import { pinnacle } from './gotik';
import { fitting, onCart } from './grube-stufen';
import { besidePier, FLOOR, house, light, lightFire, pier, roundPlaza, way, type House } from './haus-stufen';
import { hash01 } from './kit';
import { stoneOf } from './krieger-stufen';
import { gear } from './kultur';
import { shuttleHouse, shuttleParts, style, type Shuttle } from './land-stufen';
import { BLUE as REN_BLUE } from './renaissance';
import { CART } from './stahl';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, pol, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, ROPE, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße je Stufe ───────────────────────────────────

/** `hz` = Mitte der Halle, `blades` = Sägeblätter, `ya` = Höhe der Welle, `xp` = Seilscheibe, `col` = Säule (Länge, Radius), `shed` = Werkhalle, `fox` = Ort und Höhe des Fuchses. */
const Q = [
  { R: 5.12, hz: -3.3, o: { w: 2.9, d: 3.0, H: 3.4 }, blades: 2, ya: 0.98, xp: 1.85, col: [1.6, 0.2], shed: [3.02, -1.5], fox: [-3.0, -0.75, 1.9] },
  { R: 5.85, hz: -3.85, o: { w: 3.1, d: 3.2, H: 3.75 }, blades: 3, ya: 1.02, xp: 1.95, col: [2.0, 0.24], shed: [3.62, -1.55], fox: [-3.7, -0.9, 2.0] },
  { R: 6.58, hz: -4.35, o: { w: 3.2, d: 3.5, H: 3.4, up: 0.9 }, blades: 4, ya: 1.24, xp: 2.2, col: [2.4, 0.28], shed: [3.85, -2.2], fox: [-4.2, -1.1, 2.4] },
  { R: 7.3, hz: -4.95, o: { w: 3.3, d: 3.6, H: 3.35, up: 1.3 }, blades: 5, ya: 1.32, xp: 2.35, col: [2.9, 0.33], shed: [4.2, -2.4], fox: [-4.7, -1.3, 2.9] },
] as const;
const q = (T: number) => Q[T - 2];
const CYCLE = 48, GAP = 2.35, HB = 1.27, ROD = 1.3, PIN = 0.15, HANG = 1.25, POST = 1.08, GH = 3.42, BLOCK = { w: 0.98, h: 0.74, L: 1.5 }, SPIN = 2.1;
const stop = (T: number) => q(T).o.d / 2 + GAP, sawZ = (T: number) => q(T).hz + stop(T), axleZ = (T: number) => sawZ(T) + HB + ROD - 0.02, latheZ = (T: number) => axleZ(T) - 1.75;
const TOP = CART.bed + 0.06 + BLOCK.h;
const cart = (T: number): Shuttle => ({ n: style(T), at: v3(0, 0, q(T).hz), ry: 0, T: CYCLE, o: { ...q(T).o, bays: 1, seed: 8000 + T * 40 }, stops: [[2, 0.2], [8, stop(T)], [36, stop(T)], [42, 0.2]], gate: [[0, 2, 7, 9], [33.4, 35.8, 42.4, 44.4]], load: (k) => slabs(k, T) });
/** Höhe des Schnitts: Unterkante der Blätter. */
const cutY = (t: number) => track(cycle(t, CYCLE), [[8.4, TOP + 0.16], [9.6, TOP + 0.01], [30.5, CART.bed + 0.06], [31.2, CART.bed + 0.06], [34, TOP + 0.16]]);
const pinAt = (T: number, t: number) => { const a = t * SPIN; return v3(0, q(T).ya + PIN * Math.cos(a), axleZ(T) + PIN * Math.sin(a)); };
/** Lage des Gatters: Mitte der Blätter; es hängt an Stangen und wird vom Pleuel gezogen. */
function sawAt(T: number, t: number): { y: number; z: number; swing: number; yoke: number } {
  const p = pinAt(T, t), yoke = cutY(t) + 0.05 + HANG; let y = yoke - HANG, z = 0, swing = 0;
  for (let i = 0; i < 3; i++) { z = p.z - Math.sqrt(ROD * ROD - (y - p.y) ** 2) - HB; swing = Math.asin((z - sawZ(T)) / HANG); y = yoke - HANG * Math.cos(swing); }
  return { y, z, swing, yoke };
}
const kerfs = (T: number) => { const n = q(T).blades; return Array.from({ length: n }, (_, i) => -BLOCK.w / 2 + (BLOCK.w * (i + 1)) / (n + 1)); };
const KERF = 0.03, stoneTone = (n: number, s = 0) => (n === 4 ? A.marble(s) : shade([0, 0, 0, 0xf0e2c2, 0, 0xd8c8a6, 0xf0dcb4][n], s, 0.03));
/** Platten auf dem Wagen, dazwischen die Schnitte; das noch ungesägte Stück ist ein eigenes Teil. */
function slabs(k: Kits, T: number) {
  const { b, t, x } = k, n = style(T), X = kerfs(T), e = [-BLOCK.w / 2, ...X.flatMap((c) => [c - KERF / 2, c + KERF / 2]), BLOCK.w / 2], c = stoneTone(n, 1);
  for (const z of [-0.55, 0, 0.55]) b.slab(x.m.wood, -0.54, 0.54, 0.0, 0.06, z - 0.06, z + 0.06, shade(0xc99c66, z * 9), { bev: 0.01 });
  for (let i = 0; i < e.length; i += 2) b.slab(t.m.stone, e[i], e[i + 1], 0.06, 0.06 + BLOCK.h, -BLOCK.L / 2, BLOCK.L / 2, c, { bev: 0, under: true });
}

function moving(T: number): NonNullable<StageSpec['moving']> {
  const n = style(T), s = cart(T), Z = sawZ(T), o0 = v3(0, 0, 0), Lc = q(T).col[0], rc = q(T).col[1], pr = [0.17, 0.19, 0.22, 0.24][T - 2], ratio = pr / (rc * 0.8), cw = (t: number) => 2.72 - sawAt(T, t).yoke + 0.55;
  const rope = (k: Kits) => k.b.tube(k.t.m.rope, [v3(0, 0, 0), v3(0, -1, 0)], [k.far ? 0.03 : 0.022], new THREE.Color(ROPE), 6);
  return [
    ...shuttleParts(s, 'platten'),
    { name: 'rohblock', at: o0, move: (o, t) => {
      const u = cycle(t, CYCLE), left = u > 44.6 ? 1 : u < 9 ? 1 : u > 31 ? 0 : Math.min(1, Math.max(0, (cutY(t) - CART.bed - 0.06) / BLOCK.h)), c = onCart(s, t, 0.06);
      o.visible = left > 0.004; o.position.copy(c.p); o.rotation.x = c.pitch; o.scale.y = Math.max(0.004, left);
    }, build: ({ b, t }) => { for (const X of kerfs(T)) b.slab(t.m.stone, X - KERF / 2, X + KERF / 2, 0, BLOCK.h, -BLOCK.L / 2, BLOCK.L / 2, stoneTone(n, 1), { bev: 0 }); } },
    { name: 'gatter', at: o0, move: (o, t) => { const p = sawAt(T, t); o.position.set(0, p.y, p.z); }, build: (k) => {
      const { b, x, far } = k, [m, c] = fitting(k, n), W = (i: number) => shade([0, 0, 0, 0xcfa06c, 0xb98452, 0x8f6440, 0x7a4a34][n], i, 0.06);
      for (const e of [-1, 1]) { b.block(x.m.wood, 0, 0, e * HB, 1.5, 0.13, 0.12, W(e), 'x', 0.12); b.beam(x.m.wood, v3(e * 0.68, 0.03, -HB), v3(e * 0.68, 0.03, HB), 0.09, 0.11, W(3 + e), { bevel: 0.15 }); for (const z of [-HB, HB]) b.block(m, e * 0.68, 0.02, z, 0.13, 0.17, 0.17, c, 'z', 0.1); }
      for (const X of kerfs(T)) { b.slab(m, X - 0.009, X + 0.009, -0.05, 0.05, -HB, HB, c.clone().lerp(new THREE.Color(0xdfe4e8), n > 4 ? 0.5 : 0.1), { bev: 0, under: true }); for (const z of [-HB - 0.08, HB + 0.08]) b.block(m, X, 0, z, 0.05, 0.08, 0.06, c, 'z', 0.1); }
      b.block(m, 0, 0, HB + 0.1, 0.16, 0.2, 0.12, c, 'x', 0.1); void far;
    } },
    ...[-1, 1].map((e) => ({ name: `haenger${e > 0 ? 1 : 0}`, at: o0, move: (o: THREE.Object3D, t: number) => { const p = sawAt(T, t); o.position.set(0, p.yoke, Z + e * 0.6); o.rotation.x = -p.swing; }, build: (k: Kits) => { const [m, c] = fitting(k, n); for (const X of [-0.68, 0.68]) { k.b.beam(k.x.m.wood, v3(X, 0.02, 0), v3(X, -HANG + 0.05, 0), 0.06, 0.06, shade(0xb98d5e, X), { bevel: 0.2 }); k.b.block(m, X, -HANG + 0.05, 0, 0.13, 0.15, 0.09, c, 'y', 0.1); k.b.block(m, X, 0, 0, 0.13, 0.12, 0.09, c, 'y', 0.1); } } })),
    { name: 'joch', at: o0, move: (o, t) => { o.position.set(0, sawAt(T, t).yoke, Z); }, build: (k) => {
      const { b, x } = k, [m, c] = fitting(k, n), W = (i: number) => (n === 3 ? new THREE.Color(B.RED) : shade([0, 0, 0, 0, 0xa9764a, 0x8f6440, 0x7a4a34][n], i, 0.05));
      for (const e of [-1, 1]) { b.block(x.m.wood, 0, 0.1, e * 0.6, 2.62, 0.16, 0.15, W(e), 'x', 0.12); b.beam(x.m.wood, v3(e * 1.24, 0.1, -0.68), v3(e * 1.24, 0.1, 0.68), 0.12, 0.16, W(2 + e), { bevel: 0.12 }); b.block(m, e * 1.24, 0.2, 0, 0.16, 0.08, 0.14, c, 'z', 0.1); for (const z of [-0.69, 0.69]) b.block(m, e * POST, 0.1, z, 0.2, 0.2, 0.05, c, 'x', 0.05); }
    } },
    ...[-1, 1].flatMap((e): NonNullable<StageSpec['moving']> => [
      { name: `zug${e > 0 ? 1 : 0}`, at: o0, move: (o, t) => { o.position.set(e * 1.24, GH, Z); o.scale.y = GH - sawAt(T, t).yoke - 0.2; }, build: rope },
      { name: `lot${e > 0 ? 1 : 0}`, at: o0, move: (o, t) => { o.position.set(e * 1.52, GH, Z); o.scale.y = GH - cw(t) - 0.42; }, build: rope },
      { name: `gewicht${e > 0 ? 1 : 0}`, at: o0, move: (o, t) => { o.position.set(e * 1.52, cw(t), Z); }, build: (k) => { const g = stoneOf(k, n), [m, c] = fitting(k, n); k.b.block(g.mat, 0, 0.18, 0, 0.24, 0.36, 0.34, g.c(e + 3), 'y', 0.1); k.b.block(m, 0, 0.39, 0, 0.08, 0.08, 0.08, c, 'y', 0.1); } },
      { name: `rolle${e > 0 ? 1 : 0}`, at: v3(e * 1.38, GH, Z), move: (o, t) => { o.rotation.z = (e * sawAt(T, t).yoke) / 0.14; }, build: (k) => { const [m, c] = fitting(k, n); k.b.within(frame(o0, 0, Math.PI / 2), () => k.b.lathe(m, [[0.001, -0.04], [0.15, -0.04], [0.125, 0], [0.15, 0.04], [0.001, 0.04]], k.far ? 8 : 18, (a) => (Math.floor(a * 1.27) % 2 ? c : c.clone().multiplyScalar(0.8)))); } },
    ]),
    { name: 'pleuel', at: o0, move: (o, t) => { const p = pinAt(T, t), g = sawAt(T, t), dy = g.y - p.y; o.position.copy(p); o.rotation.x = -Math.atan2(dy, -(p.z - g.z - HB)); }, build: (k) => { const [m, c] = fitting(k, n); k.b.beam(k.x.m.wood, v3(0, 0, 0.06), v3(0, 0, ROD - 0.1), 0.08, 0.12, shade(0xb98452, 2), { bevel: 0.15 }); for (const z of [0, ROD - 0.05]) k.b.block(m, 0, 0, z, 0.1, 0.16, 0.16, c, 'z', 0.15); } },
    // Welle entlang X (im Teil entlang Z)
    { name: 'welle', at: v3(0, q(T).ya, axleZ(T)), ry: Math.PI / 2, move: (o, t) => { o.rotation.z = t * SPIN; }, build: (k) => {
      const { b, x, M, far } = k, [m, c] = fitting(k, n), xp = q(T).xp, ax = (mat: THREE.Material, prof: Array<[number, number]>, seg: number, tone: (a: number, i: number) => THREE.Color) => b.within(frame(o0, 0, Math.PI / 2), () => b.lathe(mat, prof, seg, tone)), wd = (i: number) => shade(0x9a6f48, i, 0.06);
      ax(m, [[0.001, -0.07], [0.035, -0.07], [0.035, 0.12]], far ? 6 : 10, () => c); b.block(m, 0, PIN / 2, 0.15, 0.13, PIN + 0.16, 0.06, c, 'y', 0.2); b.within(frame(v3(0, PIN, 0)), () => ax(m, [[0.001, -0.07], [0.04, -0.07], [0.04, 0.13], [0.001, 0.13]], far ? 6 : 10, () => c));
      ax(x.m.wood, [[0.001, 0.16], [0.075, 0.16], [0.075, xp + 0.2], [0.001, xp + 0.2]], far ? 8 : 14, (a) => wd(Math.floor(a)));
      ax(x.m.wood, [[0.075, xp - 0.06], [pr + 0.03, xp - 0.05], [pr - 0.01, xp], [pr + 0.03, xp + 0.05], [0.075, xp + 0.06]], far ? 9 : 20, () => new THREE.Color(0xc99c66));
      const zw = [1.12, 1.15, 1.25, 1.3][T - 2];
      if (T === 2) { const g = stoneOf(k, n); ax(g.mat, [[0.07, zw - 0.09], [0.55, zw - 0.09], [0.58, zw], [0.55, zw + 0.09], [0.07, zw + 0.09]], far ? 14 : 32, (a, i) => (i === 1 || i === 2 ? new THREE.Color(B.RED) : g.c(Math.floor(a))));
        b.block(m, 0, 0.14, xp + 0.17, 0.09, 0.36, 0.05, c, 'y', 0.1); b.within(frame(v3(0, 0.28, xp + 0.3)), () => ax(x.m.wood, [[0.001, -0.13], [0.03, -0.13], [0.035, 0.13], [0.001, 0.13]], 8, () => wd(3))); }
      else if (T === 3) b.within(frame(v3(0, 0, zw), 0, Math.PI / 2), () => { b.lathe(m, [[0.58, -0.07], [0.74, -0.07], [0.74, 0.07], [0.58, 0.07], [0.58, -0.07]], far ? 16 : 36, () => c); for (let i = 0; i < 6; i++) b.beam(x.m.wood, pol((i / 6) * TAU, 0.06, 0), pol((i / 6) * TAU, 0.6, 0), 0.09, 0.09, new THREE.Color(A.BLUE), { bevel: 0.15 }); b.lathe(m, [[0.075, -0.1], [0.14, -0.08], [0.14, 0.08], [0.075, 0.1]], 12, () => c); });
      else { b.within(frame(v3(0, 0, zw)), () => treadWheel(M, T === 4 ? 1.02 : 1.1, 0.66, -0.4, 0.4, 8310)); if (T === 5) b.within(frame(v3(0, 0, 0.55), 0, Math.PI / 2), () => gear(b, m, 0.42, 0.09, 28, c)); }
    } },
    // Säule in der Drehbank und der Polierschuh darauf
    { name: 'saeule', at: v3(q(T).xp, q(T).ya, latheZ(T)), ry: Math.PI / 2, move: (o, t) => { o.rotation.z = t * SPIN * ratio; }, build: (k) => k.b.within(frame(o0, 0, Math.PI / 2), () => {
      const { b, t, x, far } = k, seg = far ? 10 : 28, z0 = 0.36, z1 = z0 + Lc, c = (s: number) => stoneTone(n, s);
      b.lathe(x.m.wood, [[0.001, -0.12], [0.06, -0.12], [0.06, z1 + 0.3], [0.001, z1 + 0.3]], far ? 7 : 12, () => shade(0x9a6f48, 1)); b.lathe(x.m.wood, [[0.06, -0.06], [rc * 0.8 + 0.03, -0.05], [rc * 0.8 - 0.01, 0], [rc * 0.8 + 0.03, 0.05], [0.06, 0.06]], seg, () => new THREE.Color(0xc99c66));
      b.lathe(t.m.stone, [[0.05, z0], [rc * 1.22, z0], [rc * 1.22, z0 + 0.08], [rc * 1.05, z0 + 0.12], [rc * 1.14, z0 + 0.17], [rc, z0 + 0.22], [rc * 0.94, z1 - 0.2], [rc * 1.05, z1 - 0.16], [rc * 0.95, z1 - 0.12], [rc * 1.2, z1 - 0.04], [rc * 1.2, z1], [0.05, z1]], seg, (a, i) => c(Math.floor(a * 2) + (i > 4 && i < 7 ? 0 : 1)).multiplyScalar(i > 4 && i < 7 ? 1 : 0.94));
      // Eine Ader im Stein zeigt die Drehung
      b.tube(t.m.stone, range(0, 1, far ? 4 : 18).map((u) => pol(u * 2.2 + 0.2 * Math.sin(u * 9), lerp(rc, rc * 0.94, u) - 0.006, lerp(z0 + 0.25, z1 - 0.24, u))), [0.016], shade(n === 4 ? 0x9fa6ac : 0xb08a5c, 1), 5);
    }) },
    { name: 'schuh', at: v3(q(T).xp, q(T).ya, latheZ(T)), move: (o, t) => { o.position.x = lerp(0.36 + 0.5, 0.36 + Lc - 0.5, 0.5 - 0.5 * Math.cos(t * 0.42)); }, build: (k) => { const { b, x } = k, W = (i: number) => shade(0xcfa06c, i, 0.06); b.block(x.m.wood, 0, rc + 0.09, 0, 0.34, 0.14, rc * 1.6, W(0), 'x', 0.12); for (const e of [-1, 1]) b.block(x.m.wood, 0, rc * 0.45, e * (rc + 0.06), 0.32, rc * 1.3, 0.08, W(e), 'x', 0.12); b.beam(x.m.wood, v3(0, rc + 0.12, -rc - 0.35), v3(0, rc + 0.12, rc + 0.35), 0.05, 0.05, W(5), { bevel: 0.2 }); } },
  ];
}

// ── Festes ──────────────────────────────────────────

/** Gestell der Säge: vier Pfosten, oben verbunden, Rollen für die Gegengewichte. */
function gantry(k: Kits, T: number) {
  const { b, x, far } = k, n = style(T), { mat, c } = stoneOf(k, n), [m, mc] = fitting(k, n), Z = sawZ(T), W = (i: number) => (n === 3 ? new THREE.Color(B.OCHRE) : shade([0, 0, 0, 0, 0xa9764a, 0x8f6440, 0x7a4a34][n], i, 0.05));
  for (const e of [-1, 1]) {
    for (const f of [-1, 1]) {
      const X = e * POST, z = Z + f * 0.84;
      b.slab(mat, X - 0.2, X + 0.2, 0, 0.26, z - 0.17, z + 0.17, c(e + f * 3), { bev: 0.03 });
      if (n === 3) { b.block(x.m.wood, X, GH / 2 + 0.05, z, 0.16, GH - 0.1, 0.16, new THREE.Color(B.BLUE), 'y', 0.12); }
      else for (let i = 0, N = far ? 2 : 6; i < N; i++) b.slab(mat, X - 0.115, X + 0.115, lerp(0.26, GH - 0.12, i / N), lerp(0.26, GH - 0.12, (i + 1) / N) - 0.008, z - 0.115, z + 0.115, c(i * 3 + e + f), { bev: 0.02 });
      for (const y of [0.3, GH - 0.22]) b.block(m, X, y, z, 0.26, 0.1, 0.26, mc, 'y', 0.05);
      if (n > 3 && f > 0) b.blob(n === 4 ? m : m, v3(X, GH + 0.26, z), 0.11, 0.11, 0.11, mc, 1, 1, 0, far ? 6 : 14, far ? 4 : 9);
    }
    b.beam(x.m.wood, v3(e * POST, GH + 0.05, Z - 1.05), v3(e * POST, GH + 0.05, Z + 1.05), 0.18, 0.2, W(e), { bevel: 0.1 });
    // Lager der Rolle
    for (const f of [-1, 1]) b.beam(x.m.wood, v3(e * 1.0, GH, Z + f * 0.11), v3(e * 1.62, GH, Z + f * 0.11), 0.06, 0.13, W(4 + e + f), { bevel: 0.1 }); b.block(m, e * 1.38, GH, Z, 0.05, 0.05, 0.3, mc, 'z', 0.2);
  }
  for (const f of [-1, 1]) b.block(x.m.wood, 0, GH - 0.13, Z + f * 0.84, 2.0, 0.15, 0.14, W(10 + f), 'x', 0.1);
}
/** Böcke der Welle und der Drehbank. */
function stands(k: Kits, T: number) {
  const { b, t, far } = k, n = style(T), { mat, c } = stoneOf(k, n), [m, mc] = fitting(k, n), { ya, xp, col } = q(T), pr = [0.17, 0.19, 0.22, 0.24][T - 2], rc = col[1], stand = (X: number, Z: number, d: number, s: number) => { b.slab(mat, X - 0.1, X + 0.1, 0, ya - 0.09, Z - d / 2, Z + d / 2, c(s), { bev: 0.03 }); b.slab(mat, X - 0.14, X + 0.14, 0, 0.16, Z - d / 2 - 0.07, Z + d / 2 + 0.07, c(s + 1), { bev: 0.03 }); for (const e of [-1, 1]) b.block(m, X, ya, Z + e * 0.13, 0.17, 0.2, 0.1, mc, 'x', 0.1); b.block(m, X, ya - 0.1, Z, 0.17, 0.05, 0.34, mc, 'z', 0.1); };
  const zA = axleZ(T), zL = latheZ(T); stand(0.36, zA, 0.5, 8400); stand(xp - 0.22, zA, 0.5, 8404); stand(xp + 0.19, zL, 0.46, 8408); stand(xp + 0.36 + col[0] + 0.17, zL, 0.46, 8412);
  // Seil von der Welle zur Säule
  const r1 = pr, r0 = rc * 0.8, rope = new THREE.Color(ROPE), d = zA - zL, th = Math.asin((r1 - r0) / d), arc = (z: number, r: number, a0: number, a1: number) => range(a0, a1, far ? 4 : 10).map((a) => v3(xp, ya + Math.cos(a) * r, z + Math.sin(a) * r)), loop = [...arc(zA, r1 + 0.008, -th, Math.PI + th), ...arc(zL, r0 + 0.008, Math.PI + th, TAU - th)];
  b.tube(t.m.rope, [...loop, loop[0].clone()], [far ? 0.024 : 0.016], rope, 6);
  // Trog für Sand und Wasser unter der Säule
  const x0 = xp + 0.5, x1 = xp + 0.2 + col[0]; b.slab(mat, x0, x1, 0, 0.3, zL - 0.34, zL + 0.34, c(8420), { bev: 0.03 }); b.slab(t.m.stone, x0 + 0.08, x1 - 0.08, 0.3, 0.315, zL - 0.26, zL + 0.26, new THREE.Color(0xe8d4a4), { bev: 0 });
}
/** Sitzender Fuchs aus Stein, `h` = Höhe bis zu den Ohrspitzen, Blick nach +Z. */
function fox(k: Kits, mat: THREE.Material, h: number, tint: THREE.Color, bib: THREE.Color, tips: [THREE.Material, THREE.Color]) {
  const { b, far } = k, u = far ? 7 : 20, w = far ? 5 : 13, B0 = (x: number, y: number, z: number, a: number, c: number, d: number) => b.blob(mat, v3(x * h, y * h, z * h), a * h, c * h, d * h, tint, 1, 0.95, 0, u, w);
  B0(0, 0.27, -0.07, 0.155, 0.24, 0.19); B0(0, 0.4, 0.045, 0.125, 0.21, 0.12); for (const s of [-1, 1]) { B0(s * 0.13, 0.13, -0.05, 0.085, 0.13, 0.17); B0(s * 0.13, 0.035, 0.1, 0.05, 0.035, 0.09); b.beam(mat, v3(s * 0.075 * h, 0.42 * h, 0.1 * h), v3(s * 0.075 * h, 0.03 * h, 0.17 * h), 0.09 * h, 0.09 * h, tint, { w1: 0.065 * h, h1: 0.065 * h, bevel: 0.3 }); B0(s * 0.075, 0.03, 0.2, 0.045, 0.03, 0.065); }
  B0(0, 0.6, 0.045, 0.08, 0.12, 0.085); B0(0, 0.74, 0.08, 0.115, 0.095, 0.115); b.beam(mat, v3(0, 0.735 * h, 0.13 * h), v3(0, 0.7 * h, 0.31 * h), 0.14 * h, 0.12 * h, tint, { w1: 0.045 * h, h1: 0.045 * h, bevel: 0.3 });
  b.blob(tips[0], v3(0, 0.705 * h, 0.315 * h), 0.024 * h, 0.02 * h, 0.02 * h, tips[1], 1, 1, 0, far ? 5 : 10, far ? 3 : 7);
  for (const s of [-1, 1]) { b.beam(mat, v3(s * 0.07 * h, 0.79 * h, 0.05 * h), v3(s * 0.105 * h, 0.95 * h, 0.05 * h), 0.12 * h, 0.05 * h, tint, { w1: 0.01 * h, h1: 0.012 * h, bevel: 0.15 }); if (!far) b.blob(tips[0], v3(s * 0.055 * h, 0.765 * h, 0.178 * h), 0.014 * h, 0.016 * h, 0.012 * h, tips[1], 1, 1, 0, 8, 5); }
  const tail = range(0, 1, far ? 5 : 16).map((e) => v3((0.02 + 0.27 * Math.sin(e * 2.5)) * h, (0.07 + 0.03 * Math.sin(e * 3)) * h, (-0.23 + 0.46 * e) * h)); b.tube(mat, tail, tail.map((_, i) => { const e = i / (tail.length - 1); return h * (0.03 + 0.075 * Math.sin(Math.min(1, e * 1.05) * Math.PI)); }), tint, far ? 6 : 14);
  // Heller Latz und Halsring
  b.blob(mat, v3(0, 0.43 * h, 0.1 * h), 0.085 * h, 0.17 * h, 0.085 * h, bib, 1, 0.95, 0, u, w); b.within(frame(v3(0, 0.55 * h, 0.04 * h), 0, 0.15), () => b.lathe(tips[0], [[0.085 * h, -0.02 * h], [0.115 * h, -0.018 * h], [0.115 * h, 0.018 * h], [0.085 * h, 0.02 * h]], far ? 9 : 24, () => tips[1]));
}
/** Das Meisterstück im Gerüst: bemalter Pfeiler mit Fuchs, danach der Fuchs selbst aus Marmor, Sandstein und mit Messing. */
function master(k: Kits, T: number) {
  const { b, t, x, far } = k, n = style(T), [X, Z, h] = q(T).fox, { mat, c } = stoneOf(k, n), w = 0.42 + h * 0.13, P = [0, 0.85, 1.05, 1.25][T - 2], ry = 0.5, [m, mc] = fitting(k, n);
  b.within(frame(v3(X, 0, Z), ry), () => {
    if (T === 2) {
      const col = new THREE.Color(0xecdcb8), rub = new THREE.Color(B.RED); stoneBlock(t, frame(v3(0, 0.16, 0)), 1.4, 0.32, 1.1, new THREE.Color(0xcfbd98), 8500, { rough: 0.02 }); stoneBlock(t, frame(v3(0, 1.75, 0)), 0.95, 2.9, 0.5, col, 8501, { rough: 0.008, round: 0.04 }); stoneBlock(t, frame(v3(0, 3.5, 0.02)), 1.75, 0.7, 0.6, col, 8502, { rough: 0.008, round: 0.05 });
      b.within(frame(v3(0, 2.3, 0.252)), () => relief(t, 'fox', 0.86, (px, y) => v3(px, y, 0), v3(0, 0, 1), rub, 0.66)); b.within(frame(v3(0, 1.45, 0.252)), () => { for (const y of [0, -0.16, -0.32]) relief(t, 'zigzag', 0.66, (px, d) => v3(px, d + y, 0), v3(0, 0, 1), y === -0.16 ? new THREE.Color(B.BLUE) : rub, 0.9); });
      for (const s of [-1, 1]) b.within(frame(v3(s * 0.46, 3.5, 0.322)), () => carvedSpiral(t, 0.24, 2.8, (px, y) => v3(-s * px, y, 0), v3(0, 0, 1), new THREE.Color(0xf4e8cc), rub));
    } else {
      b.slab(mat, -w - 0.14, w + 0.14, 0, 0.18, -w - 0.14, w + 0.14, c(1), { bev: 0.03 }); b.slab(mat, -w, w, 0.18, P - 0.12, -w, w, c(2), { bev: 0.03 }); b.slab(mat, -w - 0.09, w + 0.09, P - 0.12, P, -w - 0.09, w + 0.09, c(3), { bev: 0.03, under: true });
      if (n === 6) b.slab(m, -w - 0.012, w + 0.012, 0.3, 0.37, -w - 0.012, w + 0.012, mc, { bev: 0 }); b.within(frame(v3(0, P * 0.55, w + 0.005)), () => relief(t, 'zigzag', w * 1.3, (px, y) => v3(px, y, 0), v3(0, 0, 1), n === 4 ? new THREE.Color(A.RED) : mc, 0.9));
      b.within(frame(v3(0, P, 0)), () => fox(k, n === 4 ? k.a.m.marble : n === 5 ? t.m.stone : k.a.m.gold, h, n === 4 ? A.marble(2) : new THREE.Color(n === 5 ? 0xc9683f : A.GOLD), n === 4 ? A.marble(1) : new THREE.Color(n === 5 ? 0xf6ead2 : 0xffe49a), n === 6 ? [k.S.r.brass, new THREE.Color(0x9a6a34)] : n === 5 ? [t.m.stone, new THREE.Color(0x43352f)] : [k.a.m.bronze, new THREE.Color(A.BRONZE)]));
    }
    // Gerüst hinten und links, mit Bühne auf halber Höhe und Leiter
    const H = (T === 2 ? 3.85 : P + h) * 0.62, a = w + 0.28, e = a + 0.75, W = (i: number) => shade(0xc49a6a, i, 0.07), post = (px: number, pz: number, i: number) => b.tube(x.m.wood, [v3(px, 0, pz), v3(px, H + 0.85, pz)], [0.055, 0.045], W(i), far ? 5 : 9);
    [[-e, -a], [-a, -a], [-e, a * 0.7], [-a, a * 0.7]].forEach(([px, pz], i) => post(px, pz, i)); for (const pz of [-a, a * 0.7]) b.tube(x.m.wood, [v3(-e - 0.12, H - 0.06, pz), v3(-a + 0.12, H - 0.06, pz)], [0.045], W(5), far ? 5 : 8); for (const y of [H + 0.4, H + 0.78]) b.tube(x.m.wood, [v3(-e, y, -a - 0.12), v3(-e, y, a * 0.7 + 0.12)], [0.035], W(6), far ? 4 : 7);
    const N = far ? 2 : 5; for (let i = 0; i < N; i++) b.slab(x.m.wood, lerp(-e - 0.08, -a + 0.1, i / N) + 0.008, lerp(-e - 0.08, -a + 0.1, (i + 1) / N) - 0.008, H - 0.015, H + 0.03, -a - 0.2, a * 0.7 + 0.2, shade(0xdab583, i, 0.08), { bev: 0.008, under: true });
    ladder(t, x, v3((-e - a) / 2, 0, a * 0.7 + 0.75), v3((-e - a) / 2, H + 0.55, a * 0.7 + 0.12), v3(1, 0, 0), 8520, 0.2);
    chips(t, 40, (i) => v3((hash01(i + 852) - 0.6) * 2.2, 0.01, a + hash01(i + 952) * 0.7), 8530, 0.04);
  });
}
/** Werkhalle hinten rechts: Regal mit Arbeiten, Werktisch, Werkzeug an der Wand. */
const SHED: House[] = [{ w: 2.1, d: 1.6, H: 2.2, bays: 2, seed: 8600 }, { w: 2.3, d: 1.65, H: 2.65, rise: 0.4, bays: 2, seed: 8620 }, { w: 2.9, d: 1.75, H: 2.7, rise: 1.2, bays: 3, seed: 8640 }, { w: 3.2, d: 1.8, H: 2.85, bays: 3, seed: 8660 }];
function shed(k: Kits, T: number) {
  const n = style(T), o = SHED[T - 2], { b, x, a, t, far } = k, y = FLOOR[n], z = -o.d / 2 + 0.5, W = o.w - 0.8, { mat, c } = stoneOf(k, n);
  b.within(frame(v3(q(T).shed[0], 0, q(T).shed[1])), () => {
    house(k, n, { ...o, porch: o.d - 0.16, blind: true, doors: [] });
    b.slab(x.m.wood, -W / 2, W / 2, y + 1.3, y + 1.35, z - 0.2, z + 0.16, shade(0xb98d5e, 1), { bev: 0.01, under: true }); const N = far ? 3 : 4 + T;
    for (let i = 0; i < N; i++) { const px = lerp(-W / 2 + 0.2, W / 2 - 0.2, i / (N - 1)), s = 0.13 + (i % 2) * 0.03, tone = shade([0x7fa088, 0xf4ead2, 0xd8b088, 0x6f8f86][i % 4], i, 0.05); b.within(frame(v3(px, y + 1.35, z)), () => b.lathe(t.m.stone, i % 3 ? [[s * 0.5, 0], [s * 0.9, 0.05], [s, 0.16], [s * 0.6, 0.27], [s * 0.7, 0.32], [s * 0.55, 0.32], [0.001, 0.2]] : [[s, 0], [s, 0.06], [s * 0.6, 0.1], [s * 0.55, 0.28], [s * 0.95, 0.36], [s * 0.95, 0.4], [0.001, 0.4]], far ? 6 : 16, () => tone)); if (i % 2) tool(b, a.m, frame(v3(px, y + 0.5, z - 0.16), 0, -0.1), i % 4 === 1 ? 'hammer' : 'pick', 0.62, 8610 + i, T === 2 ? B.BRONZE : undefined); }
    for (const e of [-1, 1]) b.slab(mat, e * 0.5 - 0.12, e * 0.5 + 0.12, y, y + 0.6, 0.12, 0.6, c(e + 4), { bev: 0.03 }); b.slab(mat, -0.75, 0.75, y + 0.6, y + 0.7, 0.05, 0.67, c(7), { bev: 0.02, under: true });
    b.within(frame(v3(-0.25, y + 0.7, 0.36), 0.3), () => b.slab(t.m.stone, -0.22, 0.22, 0, 0.3, -0.08, 0.08, stoneTone(n, 4), { bev: 0.03 })); b.within(frame(v3(-0.25, y + 0.86, 0.445), 0.3), () => carvedSpiral(t, 0.11, 2.2, (px, d) => v3(px, d, 0), v3(0, 0, 1), new THREE.Color(0xf4e8cc), new THREE.Color(0xa48c66)));
  });
}
function front(k: Kits, T: number) {
  const { b, t, x, far } = k, n = style(T), { R } = q(T), { mat, c } = stoneOf(k, n), s = 1 + (T - 2) * 0.14, e1 = new THREE.Color(0xf6ead0), dk = n === 3 ? new THREE.Color(B.RED) : n === 6 ? new THREE.Color(0x3f6a9e) : new THREE.Color(0x9c845e), face = v3(0, 0, 1);
  // Schwellenstein mit Dreifachspirale auf Rollhölzern
  b.within(frame(pol(-0.98, R - 1.45, 0), -0.55), () => {
    for (let i = 0; i < 4; i++) b.within(frame(v3((-0.75 + i * 0.5) * s, 0.09, 0), 0, Math.PI / 2), () => b.lathe(x.m.wood, [[0.001, -0.5], [0.09, -0.5], [0.09, 0.5], [0.001, 0.5]], far ? 6 : 12, () => shade(0xc49a6a, i)));
    stoneBlock(t, frame(v3(0, 0.18 + 0.46 * s, 0)), 2.0 * s, 0.92 * s, 0.56, stoneTone(n, 2), 8700, { rough: 0.03 - T * 0.004, round: 0.1, cell: 0.3 });
    const at = (cx: number, cy: number) => (px: number, y: number) => v3(cx * s + px, 0.18 + cy * s + y, 0.287); carvedSpiral(t, 0.28 * s, 3.2, at(-0.58, 0.46), face, e1, dk); carvedSpiral(t, 0.28 * s, 3.2, at(0.02, 0.46), face, e1, dk, -1); carvedSpiral(t, 0.22 * s, 2.6, at(0.58, 0.52), face, e1, dk);
  });
  // Fertige Platten lehnen am Gestell, Quader daneben
  b.within(frame(pol(0.72, R - 1.15, 0), 0.72 + Math.PI / 2), () => { const N = 3 + T; for (const e of [-0.45, 0.45]) { b.beam(x.m.wood, v3(-0.75, 0.05, e), v3(0.75, 0.05, e), 0.1, 0.1, shade(0xa87a4a, e)); b.beam(x.m.wood, v3(-0.72, 0.05, e), v3(-0.5, 1.05, e), 0.08, 0.08, shade(0xa87a4a, e + 2)); } for (let i = 0; i < N; i++) b.within(frame(v3(-0.44 + i * 0.13, 0.1, 0), 0, 0, 0.2), () => b.slab(t.m.stone, 0, 0.09, 0, 0.8 + (i % 2) * 0.05, -0.62, 0.62, stoneTone(n, i), { bev: 0.012, under: true })); });
  blockStack(t, x, pol(1.18, R - 0.95, 0), 1.18, [[2, 1], [3, 2], [3, 3, 1], [3, 3, 2]][T - 2], [0.56, 0.36, 0.46], 8740);
  // Schaustück der Zeit: Kapitell, Säule, Fiale, Balusterkrug
  const p = pol(-1.42, R - 0.85, 0); if (T === 4) pinnacle(k.G, p, 0.5, 2.6, 8760); else b.within(frame(p, -0.6), () => { const h = [0.9, 1.9, 0, 1.5][T - 2], r = [0.28, 0.2, 0, 0.34][T - 2]; b.slab(mat, -0.36, 0.36, 0, 0.24, -0.36, 0.36, c(5), { bev: 0.03 }); b.within(frame(v3(0, 0.24, 0)), () => b.lathe(t.m.stone, T === 5 ? [[0.2, 0], [0.24, 0.08], [0.12, 0.16], [0.3, 0.5], [r, 0.75], [0.26, 1.0], [0.16, 1.15], [0.28, 1.35], [0.3, 1.42], [0.24, 1.42], [0.001, 1.2]] : [[r * 1.3, 0], [r * 1.3, 0.08], [r, 0.14], [r * 0.86, h - 0.3], [r * 1.5, h - 0.08], [r * 1.5, h], [0.001, h]], far ? 9 : 26, (a, i) => (n === 3 && i > 3 ? new THREE.Color(B.RED) : stoneTone(n, Math.floor(a * 3))))); });
  chips(t, 130, (i) => { const a = hash01(i + 871) * TAU, r = Math.sqrt(hash01(i + 971)) * 1.7; return v3(-2.0 + Math.sin(a) * r, 0.01, sawZ(T) + 1.4 + Math.cos(a) * r); }, 8780, 0.032, LIME);
  if (T > 2) roundPlaza(k, n, v3(0.35, 0, 2.6), 0.4, [0, 2.35, 2.95, 3.5][T - 2], 8785);
  b.within(frame(v3(0, 0.014, 0)), () => { way(k, n, -0.95, 0.95, q(T).hz + q(T).o.d / 2 + 1.6, sawZ(T) + 1.15, 8790); way(k, n, PATH - 0.62, PATH + 0.62, sawZ(T) + 1.3, Math.sqrt(R * R - 4) - 0.25, 8800); });
  for (const [i, e] of PIERS(T).entries()) pier(k, n, e, 1.35 + T * 0.2, 0.32 + T * 0.03, 8810 + i); for (const [i, e] of LAMPS(T).entries()) light(k, n, e, 8820 + i);
}
/** Platz des Bildhauers vor dem Meisterstück. */
const carver = (T: number): [number, number] => { const [X, Z, h] = q(T).fox, d = 0.42 + h * 0.13 + 0.62; return [X + Math.sin(0.5) * d, Z + Math.cos(0.5) * d]; };
const PATH = -1.35, PIERS = (T: number) => [-1, 1].map((e) => { const x = PATH + e * 0.95; return v3(x, 0, Math.sqrt((q(T).R - 0.5) ** 2 - x * x)); }), LAMPS = (T: number) => [pol(0.36, q(T).R - 0.45, 0), pol(-0.72, q(T).R - 0.42, 0)];

const build = (T: number) => (k: Kits) => {
  const { R } = q(T), Z = sawZ(T), rim = (a: number) => R - 0.25 + 0.1 * Math.sin(a * 5 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 751) - 0.5) * 0.3;
  yard(k.t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xe2d2ae), 0.6 * (1 - smoothstep(Math.hypot(x, z - Z - 1), 1.6, 4))); return 1.25; });
  shuttleHouse(k, cart(T)); gantry(k, T); stands(k, T); master(k, T); shed(k, T); front(k, T);
  dressYard(k.t, R, rim, 60, 70, (x, z) => Math.hypot(x, z) < R - 0.1 && !(Math.abs(x) < 1.8 && z < Z + 3) && Math.hypot(x - q(T).shed[0], z - q(T).shed[1]) > 1.9 && Math.hypot(x - q(T).fox[0], z - q(T).fox[1]) > 1.5);
};

// ── Stufen ──────────────────────────────────────────

const stage = (T: number, colors: [number, number]): StageSpec => {
  const n = style(T), Z = sawZ(T), P = PIERS(T), zL = latheZ(T), { R, xp, col } = q(T), zP = P[0].z;
  return {
    key: `steinmetz-${T}`, distance: 42 + T * 4, build: build(T), moving: moving(T), fires: LAMPS(T).map((p) => lightFire(n, p)),
    flags: P.map((p, i) => ({ at: besidePier(p, 0.32 + T * 0.03, i ? 1 : -1), top: 2.7 + T * 0.25, len: 0.95, h: 0.5, dir: (i ? 1 : -1) as 1 | -1, color: colors[i] })),
    work: [
      { at: [-1.75, Z + 0.4], face: Math.PI / 2, job: 'gießt Sand und Wasser in den Sägeschnitt', path: [[PATH, zP], [PATH, Z + 1.7], [-1.85, Z + 1.2], [-1.85, Z + 0.4]].map((p) => p as [number, number]).concat([[-1.75, Z + 0.4]]) },
      { at: carver(T), face: 0.5 + Math.PI, job: 'meißelt am Fuchs, dem Zeichen des Steinmetzes', path: [[PATH, zP], [PATH, Z + 1.7], carver(T)] },
      ...(T === 5 ? [{ at: [xp + 0.4 + col[0] / 2, zL + 0.85] as [number, number], face: Math.PI, job: 'poliert die Säule in der Drehbank', path: [[R - 1, zL + 0.85], [xp + 0.4 + col[0] / 2, zL + 0.85]] as Array<[number, number]> }] : []),
    ],
    effects: (g, _d, anims) => {
      for (const e of [-1, 1]) pour(g, anims, [v3(0, 0.82, Z + e * 0.76), v3(0, 0.6, Z + e * 0.84), v3(0, 0.07, Z + e * 0.98)], { n: 26, size: 0.024, tones: [0xf4ead2, 0xe2d2ae], time: 0.7, during: 20, width: 0.8, seed: 8830 + e, age: (t) => cycle(t, CYCLE) - 10 });
    },
  };
};
export const STEINMETZ_STUFEN: Stages = { 2: stage(2, [B.RED, B.BLUE]), 3: stage(3, [A.RED, A.BLUE]), 4: stage(4, [0x3f7a45, 0xb5392f]), 5: stage(5, [0xb5392f, REN_BLUE]) };
