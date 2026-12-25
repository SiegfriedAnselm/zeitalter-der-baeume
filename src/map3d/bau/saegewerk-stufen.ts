// Sägewerk, Ausbaustufen 2–5 (s_sawmill): Ein Wagen bringt den Stamm aus dem Blockhaus, er rollt über zwei Balken auf die Rollenbahn und fährt
// der Länge nach durch das Sägegatter. Die Blätter gehen auf und ab; was hinter ihnen herauskommt, sind Bretter. Sie rollen zurück und kommen auf
// den Wagen. Das Gatter hängt an einer Kurbelwelle hoch über der Bahn, ein Seil treibt sie: erst ein Schwungstein mit Handkurbel, dann ein
// Tretrad, danach ein Wasserrad, zuletzt ein großes Wasserrad mit Messing. Stämme, Bretterstapel und Blätter werden mit jeder Stufe mehr.
// Meter (Platz 6,8 bis 9,4 m), Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { drainChannel, drainWater, sink, spout, toRim } from './antikhof';
import { treadWheel } from './baustoff';
import * as B from './bronze';
import { tool } from './esse';
import { cycle, foamMaterial, poolMaterial, pour, ribbon, stream, track, waterMaterial } from './fliessen';
import { fitting, onCart } from './grube-stufen';
import { besidePier, FLOOR, house, light, lightFire, pier, roundPlaza, way, type House } from './haus-stufen';
import { boardRow, boardStack, sawdust, shavings } from './holz';
import { hash01 } from './kit';
import { stoneOf } from './krieger-stufen';
import { bucketWheel, gear } from './kultur';
import { paintOf, shuttleHouse, shuttleParts, style, type Shuttle } from './land-stufen';
import { channelBed } from './landgut';
import { BLUE as REN_BLUE } from './renaissance';
import { CART } from './stahl';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { bark, dressYard, FRESH, ROPE, yard } from './urzeit';
import { bucketWater, drops } from './wasserbau';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße je Stufe ───────────────────────────────────

/** `hz` = Mitte des Blockhauses, `xc` = Spur des Wagens, `log` = Halbmesser und Länge des Stamms, `ys` = Höhe der Kurbelwelle, `spin` = ihre Drehung, `rt`/`rb` = Seilscheibe oben und unten, `ya` = Höhe der Antriebswelle, `wheel` = Halbmesser des Rads, `shed` = Trockenhalle (Ort, Drehung). */
const Q = [
  { R: 6.75, hz: -4.75, o: { w: 2.9, d: 3.0, H: 4.3 }, gap: 2.35, xc: -1.0, log: [0.27, 1.9], blades: 2, ys: 3.2, spin: 2.4, rt: 0.2, rb: 0.3, ya: 1.0, wheel: 0.6, shed: [-4.35, -1.9, 0.75] },
  { R: 7.55, hz: -5.35, o: { w: 3.1, d: 3.2, H: 4.35 }, gap: 2.4, xc: -1.1, log: [0.31, 2.15], blades: 3, ys: 3.4, spin: 2.6, rt: 0.2, rb: 0.56, ya: 1.34, wheel: 1.15, shed: [-4.75, -2.3, 0.75] },
  { R: 8.4, hz: -5.95, o: { w: 3.2, d: 3.5, H: 3.4, up: 1.3 }, gap: 2.5, xc: -1.3, log: [0.35, 2.35], blades: 5, ys: 3.6, spin: 2.3, rt: 0.22, rb: 0.6, ya: 1.36, wheel: 1.2, shed: [-5.35, -2.7, 0.75] },
  { R: 9.25, hz: -6.7, o: { w: 3.4, d: 3.6, H: 3.4, up: 1.7 }, gap: 2.6, xc: -1.5, log: [0.39, 2.6], blades: 6, ys: 3.85, spin: 2.45, rt: 0.23, rb: 0.76, ya: 1.62, wheel: 1.46, shed: [-5.9, -3.1, 0.75] },
] as const;
const q = (T: number) => Q[T - 2];
/** Unterkante des Stamms, Abstand Wagen – Bahn, Kurbel, Mitte des Rads ab der Seilscheibe. */
const CYCLE = 48, BASE = 0.74, SIDE = 1.72, PIN = 0.16, POST = 0.95, LOW = 0.335;
const stop = (T: number) => q(T).o.d / 2 + q(T).gap, z0 = (T: number) => q(T).hz + stop(T), sawZ = (T: number) => z0(T) + q(T).log[1] / 2 + 0.36, z1 = (T: number) => sawZ(T) + q(T).log[1] / 2 + 0.3;
const xs = (T: number) => q(T).xc + SIDE, xp = (T: number) => xs(T) + 1.34, xw = (T: number) => xp(T) + [0.52, 0.85, 0.95, 0.98][T - 2];
const span = (T: number) => 0.8 + 2 * q(T).log[0], rod = (T: number) => q(T).ys - LOW - span(T), low = (T: number) => (q(T).spin * q(T).rt) / q(T).rb;
const cart = (T: number): Shuttle => ({ n: style(T), at: v3(q(T).xc, 0, q(T).hz), ry: 0, T: CYCLE, o: { ...q(T).o, bays: 1, seed: 9000 + T * 40 }, stops: [[2, 0.2], [7.6, stop(T)], [37, stop(T)], [42.6, 0.2]], gate: [[0, 2, 6.6, 8.6], [34.6, 36.8, 43, 45]], load: bunks });
function bunks({ b, x }: Kits) { for (const z of [-0.5, 0.5]) { b.slab(x.m.wood, -0.54, 0.54, 0, BASE - CART.bed, z - 0.08, z + 0.08, shade(0xb98452, z * 9), { bev: 0.015 }); } }
/** Mitte des Stamms, Drehung um die Längsachse, Neigung. Hin rollt er, zurück gleiten die Bretter. */
function logAt(T: number, t: number): { p: V; roll: number; pitch: number } {
  const u = cycle(t, CYCLE), r = q(T).log[0];
  if (u < 8.2 || u > 36.6) { const c = onCart(cart(T), t, BASE - CART.bed + r); return { p: c.p, roll: u < 8.2 ? SIDE / r : 0, pitch: c.pitch }; }
  const x = track(u, [[8.2, 0], [10.6, 1], [33.4, 1], [36.4, 0]]), z = track(u, [[11.2, z0(T)], [27, z1(T)], [28, z1(T)], [32.8, z0(T)]]);
  return { p: v3(q(T).xc + SIDE * x, BASE + r, z), roll: u < 20 ? (SIDE * (1 - x)) / r : 0, pitch: 0 };
}
const kerfs = (T: number) => { const n = q(T).blades, r = q(T).log[0]; return range(-1, 1, n + 1).slice(1, -1).map((e) => e * r * 0.96); };
const KERF = 0.042;
const pinAt = (T: number, t: number) => { const a = t * q(T).spin; return { y: q(T).ys + PIN * Math.cos(a), dz: PIN * Math.sin(a) }; };
const sawY = (T: number, t: number) => { const p = pinAt(T, t); return p.y - Math.sqrt(rod(T) ** 2 - p.dz * p.dz); };

/** Stamm in Brettern entlang Z, Mitte = Ursprung: außen Rinde, an den Schnitten helles Holz. */
function sawn(k: Kits, T: number) {
  const { b, t, far } = k, [r, L] = q(T).log, m = t.m, X = kerfs(T), e = [-r, ...X.flatMap((c) => [c - KERF / 2, c + KERF / 2]), r], zs = range(-L / 2, L / 2, far ? 1 : 7), H = (x: number) => Math.sqrt(Math.max(0, r * r - x * x));
  for (let i = 0; i < e.length; i += 2) {
    const as = range(Math.asin(Math.max(-1, e[i] / r)), Math.asin(Math.min(1, e[i + 1] / r)), far ? 2 : 5), c = shade(FRESH, 9100 + i, 0.05); // im Schnitt dunkler, dort kommt wenig Licht hin
    for (const s of [1, -1]) b.grid(m.bark, as, zs, (a, z) => ({ p: v3(Math.sin(a) * r, s * Math.cos(a) * r, z), uv: [a * 0.5 + s, z], c: bark(9110 + T) }), { flip: s > 0 });
    for (const [x, s] of [[e[i], -1], [e[i + 1], 1]] as const) { const h = H(x); if (h > 0.03) b.quad(m.wood, v3(x, -h, (s * L) / 2), v3(x, -h, (-s * L) / 2), v3(x, h, (-s * L) / 2), v3(x, h, (s * L) / 2), c.clone().multiplyScalar(0.5), 0.9); }
    for (const s of [1, -1]) b.grid(m.end, as, [-1, 1], (a, y) => ({ p: v3(Math.sin(a) * r, y * Math.cos(a) * r, (s * L) / 2), uv: [0.5 + Math.sin(a) * 0.48, 0.5 + y * Math.cos(a) * 0.48], c: shade(FRESH, 9130 + s, 0.05) }), { flip: s < 0 });
  }
}
/** Der noch ungesägte Rest: füllt die Schnitte vom hinteren Ende (Ursprung) nach vorn, Länge 1. */
function uncut(k: Kits, T: number) {
  const { b, t } = k, r = q(T).log[0], w = KERF / 2 + 0.001;
  for (const X of kerfs(T)) { const h = Math.sqrt(r * r - X * X) - 0.003; b.slab(t.m.bark, X - w, X + w, -h, h, 0, 1, bark(9110 + T), { bev: 0, under: true }); for (const [z, s] of [[-0.001, -1], [1.001, 1]] as const) b.quad(t.m.wood, v3(X - s * w, -h, z), v3(X + s * w, -h, z), v3(X + s * w, h, z), v3(X - s * w, h, z), shade(FRESH, 9132, 0.05), 0.9); }
}

function moving(T: number): NonNullable<StageSpec['moving']> {
  const n = style(T), o0 = v3(0, 0, 0), Z = sawZ(T), { ys, spin, rt, rb, ya, wheel } = q(T), [, L] = q(T).log, FH = span(T), RL = rod(T);
  const ax = (k: Kits, mat: THREE.Material, prof: Array<[number, number]>, seg: number, c: (a: number, i: number) => THREE.Color) => k.b.within(frame(o0, 0, Math.PI / 2), () => k.b.lathe(mat, prof, k.far ? Math.max(6, seg >> 1) : seg, c));
  const wood = (i: number) => shade(0x9a6f48, i, 0.06), disc = (k: Kits, r: number, z: number, mat: THREE.Material, c: (a: number) => THREE.Color) => ax(k, mat, [[0.07, z - 0.07], [r + 0.035, z - 0.06], [r - 0.01, z], [r + 0.035, z + 0.06], [0.07, z + 0.07]], 28, c);
  const S = [0.29, 1.12, 2.0];
  return [
    ...shuttleParts(cart(T), 'stamm'),
    { name: 'bretter', at: o0, move: (o, t) => { const c = logAt(T, t); o.position.copy(c.p); o.rotation.set(c.pitch, 0, c.roll); }, build: (k) => sawn(k, T) },
    { name: 'rest', at: o0, move: (o, t) => {
      const c = logAt(T, t), u = cycle(t, CYCLE), left = u > 45 || u < 8.2 ? L : u > 27 ? 0 : Math.min(L, Math.max(0, Z - (c.p.z - L / 2)));
      o.visible = left > 0.01; o.rotation.set(c.pitch, 0, c.roll); o.position.copy(c.p).add(v3(0, Math.sin(c.pitch) * (L / 2), (-Math.cos(c.pitch) * L) / 2)); o.scale.z = Math.max(0.01, left);
    }, build: (k) => uncut(k, T) },
    // Rollenbahn: Rollen mit Hohlkehle, damit der Stamm in der Mitte bleibt
    ...S.flatMap((d) => [-1, 1].map((s) => ({ name: `rolle${s > 0 ? 1 : 0}-${d}`, at: v3(xs(T), BASE - 0.085, Z + s * d), ry: Math.PI / 2, move: (o: THREE.Object3D, t: number) => { o.rotation.z = logAt(T, t).p.z / 0.085; }, build: (k: Kits) => {
      const near = d < 0.5 && n > 3, [m, c] = fitting(k, n); ax(k, near ? m : k.x.m.wood, [[0.001, -0.47], [0.13, -0.47], [0.13, -0.36], [0.085, -0.2], [0.08, 0], [0.085, 0.2], [0.13, 0.36], [0.13, 0.47], [0.001, 0.47]], 16, (a) => (near ? c.clone().multiplyScalar(Math.floor(a * 2.5) % 2 ? 0.85 : 1) : shade(0xc79a62, Math.floor(a * 1.3), 0.12)));
    } }))),
    { name: 'gatter', at: v3(xs(T), 0, Z), move: (o, t) => { o.position.y = sawY(T, t); }, build: (k) => {
      const { b, x, far } = k, [m, c] = fitting(k, n), W = (i: number) => (n === 3 ? new THREE.Color(B.RED) : shade([0, 0, 0, 0, 0xcfa06c, 0x8f6440, 0x7a4a34][n], i, 0.05)), teeth = far ? 0 : Math.round((FH - 0.2) / 0.075);
      for (const y of [0, -FH]) b.block(x.m.wood, 0, y, 0, 1.54, 0.11, 0.13, W(y), 'x', 0.1); for (const e of [-1, 1]) { b.block(x.m.wood, e * 0.72, -FH / 2, 0, 0.09, FH + 0.11, 0.13, W(e), 'y', 0.1); for (const y of [0, -FH]) b.block(m, e * 0.72, y, 0, 0.12, 0.14, 0.16, c, 'y', 0.1); }
      b.block(m, 0, 0.05, 0, 0.18, 0.14, 0.15, c, 'x', 0.1);
      const st = c.clone().lerp(new THREE.Color(0xdfe4e8), n > 4 ? 0.55 : 0.12);
      for (const X of kerfs(T)) { b.slab(m, X - 0.007, X + 0.007, -FH + 0.05, -0.05, -0.05, 0.05, st, { bev: 0, under: true }); for (let i = 0; i < teeth; i++) { const y = lerp(-FH + 0.12, -0.12, (i + 0.5) / teeth); for (const f of [1, -1]) { const p = [v3(X + f * 0.007, y - 0.036, -0.05), v3(X + f * 0.007, y - 0.01, -0.09), v3(X + f * 0.007, y + 0.036, -0.05)]; if (f > 0) p.reverse(); b.tri(m, p[0], p[1], p[2], st); } } for (const y of [0.09, -FH - 0.09]) b.block(m, X, y, 0, 0.035, 0.07, 0.06, c, 'y', 0.1); }
    } },
    { name: 'pleuel', at: v3(xs(T), 0, Z), move: (o, t) => { const p = pinAt(T, t); o.position.set(0, p.y, p.dz); o.rotation.x = Math.asin(p.dz / RL); }, build: (k) => { const [m, c] = fitting(k, n); k.b.beam(k.x.m.wood, v3(0, -0.08, 0), v3(0, -RL + 0.12, 0), 0.09, 0.11, shade(0xb98452, 2), { up: v3(0, 0, 1), bevel: 0.15 }); for (const y of [0, -RL + 0.05]) k.b.block(m, 0, y, 0, 0.11, 0.2, 0.17, c, 'y', 0.15); } },
    // Kurbelwelle entlang X (im Teil entlang Z)
    { name: 'kurbelwelle', at: v3(xs(T), ys, Z), ry: Math.PI / 2, move: (o, t) => { o.rotation.z = t * spin; }, build: (k) => {
      const [m, c] = fitting(k, n), b = k.b, end = xp(T) - xs(T); ax(k, k.x.m.wood, [[0.001, -1.2], [0.07, -1.2], [0.07, -0.14], [0.001, -0.14]], 14, (a) => wood(Math.floor(a))); ax(k, k.x.m.wood, [[0.001, 0.14], [0.07, 0.14], [0.07, end + 0.14], [0.001, end + 0.14]], 14, (a) => wood(Math.floor(a)));
      for (const e of [-1, 1]) { b.block(m, 0, PIN / 2, e * 0.12, 0.14, PIN + 0.17, 0.07, c, 'y', 0.2); ax(k, m, [[0.071, e * POST - 0.12], [0.085, e * POST - 0.12], [0.085, e * POST + 0.12], [0.071, e * POST + 0.12]], 14, () => c); } b.within(frame(v3(0, PIN, 0)), () => ax(k, m, [[0.001, -0.1], [0.04, -0.1], [0.04, 0.1], [0.001, 0.1]], 10, () => c));
      disc(k, rt, end, k.x.m.wood, (a) => (Math.floor(a * 1.3) % 2 ? shade(0xc99c66, 1) : shade(0xb07c48, 2)));
      if (n === 6) b.within(frame(v3(0, 0, -1.28), 0, Math.PI / 2), () => gear(b, m, 0.3, 0.08, 20, c));
    } },
    // Antriebswelle mit großer Seilscheibe und Rad
    { name: 'antrieb', at: v3(xp(T), ya, Z), ry: Math.PI / 2, move: (o, t) => { o.rotation.z = t * low(T); }, build: (k) => {
      const { b, far, M, x } = k, [m, c] = fitting(k, n), w = xw(T) - xp(T), end = w + [0.62, 0.62, 0.5, 0.5][T - 2];
      ax(k, x.m.wood, [[0.001, -0.12], [0.08, -0.12], [0.08, end], [0.001, end]], 14, (a) => wood(Math.floor(a)));
      if (rb < 0.4) disc(k, rb, 0, x.m.wood, (a) => (Math.floor(a * 1.3) % 2 ? shade(0xc99c66, 1) : shade(0xb07c48, 2)));
      else { ax(k, x.m.wood, [[rb - 0.1, -0.06], [rb + 0.035, -0.06], [rb - 0.01, 0], [rb + 0.035, 0.06], [rb - 0.1, 0.06], [rb - 0.1, -0.06]], 36, (a) => (Math.floor(a * 1.91) % 2 ? shade(0xc99c66, 1) : shade(0xb98452, 2))); for (let i = 0; i < 6; i++) b.beam(x.m.wood, pol((i / 6) * TAU, 0.07, 0).applyAxisAngle(v3(1, 0, 0), Math.PI / 2), pol((i / 6) * TAU, rb - 0.08, 0).applyAxisAngle(v3(1, 0, 0), Math.PI / 2), 0.08, 0.08, paintOf(n, i), { bevel: 0.15 }); b.within(frame(o0, 0, Math.PI / 2), () => b.lathe(m, [[0.081, -0.09], [0.13, -0.07], [0.13, 0.07], [0.081, 0.09]], 12, () => c)); }
      if (T === 2) { const g = stoneOf(k, n); ax(k, g.mat, [[0.07, w - 0.1], [wheel - 0.03, w - 0.1], [wheel, w], [wheel - 0.03, w + 0.1], [0.07, w + 0.1]], 32, (a) => g.c(Math.floor(a))); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.block(k.x.m.wood, Math.sin(a) * 0.42, Math.cos(a) * 0.42, w + 0.095, 0.14, 0.14, 0.02, new THREE.Color(i % 2 ? B.RED : B.BLUE), 'x', 0.1); }
        b.block(m, 0, 0.16, end - 0.04, 0.09, 0.42, 0.05, c, 'y', 0.1); b.within(frame(v3(0, 0.33, end + 0.12)), () => ax(k, x.m.wood, [[0.001, -0.14], [0.03, -0.14], [0.035, 0.14], [0.001, 0.14]], 8, () => wood(3))); }
      else if (T === 3) b.within(frame(v3(0, 0, w)), () => treadWheel(M, wheel, 0.66, -0.4, 0.4, 9150));
      else b.within(frame(v3(0, 0, w), -Math.PI / 2), () => { bucketWheel(b, k.a.m, wheel, WW, BUCKETS(T), 9160); if (n === 6) for (const s of [-1, 1]) b.within(frame(v3(s * (WW / 2 + 0.035), 0, 0), 0, 0, -Math.PI / 2), () => b.lathe(m, [[wheel * 0.86, -0.012], [wheel * 0.94, -0.012], [wheel * 0.94, 0.012], [wheel * 0.86, 0.012], [wheel * 0.86, -0.012]], far ? 16 : 44, () => c)); });
    } },
  ];
}

// ── Festes ──────────────────────────────────────────

/** Sägegestell: zwei Pfeiler führen das Gatter, oben liegt die Kurbelwelle; Rollenbahn auf Böcken, zwei Balken vom Wagen herüber. */
function sawFrame(k: Kits, T: number) {
  const { b, x, far, t } = k, n = style(T), { mat, c } = stoneOf(k, n), [m, mc] = fitting(k, n), Z = sawZ(T), X0 = xs(T), top = q(T).ys - 0.24, L = q(T).log[1], W = (i: number) => (n === 3 ? new THREE.Color(B.OCHRE) : shade([0, 0, 0, 0, 0xa9764a, 0x8f6440, 0x7a4a34][n], i, 0.05));
  for (const e of [-1, 1]) {
    const X = X0 + e * POST; b.slab(mat, X - (e > 0 ? 0.11 : 0.22), X + (e > 0 ? 0.22 : 0.11), 0, 0.3, Z - 0.3, Z + 0.3, c(e * 3), { bev: 0.03 });
    if (n === 3) b.block(x.m.wood, X, (top + 0.3) / 2, Z, 0.22, top - 0.3, 0.3, new THREE.Color(B.BLUE), 'y', 0.08);
    else for (let i = 0, N = far ? 2 : 7; i < N; i++) b.slab(mat, X - 0.12, X + 0.12, lerp(0.3, top, i / N), lerp(0.3, top, (i + 1) / N) - 0.008, Z - 0.17, Z + 0.17, c(i * 3 + e), { bev: 0.02 });
    // Führungen für das Gatter und Lager der Welle
    b.block(m, X - e * 0.135, 0.3 + (top - 0.3) / 2, Z + 0.1, 0.05, top - 0.6, 0.05, mc, 'y', 0.05); b.block(m, X - e * 0.135, 0.3 + (top - 0.3) / 2, Z - 0.1, 0.05, top - 0.6, 0.05, mc, 'y', 0.05);
    b.slab(mat, X - 0.17, X + 0.17, top, top + 0.15, Z - 0.36, Z + 0.36, c(e + 7), { bev: 0.02, under: true }); for (const f of [-1, 1]) b.block(m, X, top + 0.24, Z + f * 0.13, 0.15, 0.2, 0.09, mc, 'x', 0.1); b.block(m, X, top + 0.36, Z, 0.15, 0.05, 0.36, mc, 'z', 0.1);
    // Strebe nach vorn, auf der freien Seite auch nach hinten
    for (const f of e > 0 ? [-1, 1] : [1]) { b.beam(x.m.wood, v3(X, top * 0.72, Z + f * 0.14), v3(X, 0.08, Z + f * 1.15), 0.13, 0.13, W(e * 2 + f), { up: v3(1, 0, 0), bevel: 0.12 }); b.slab(mat, X - 0.17, X + 0.17, 0, 0.14, Z + f * 1.15 - 0.2, Z + f * 1.15 + 0.2, c(f + 12), { bev: 0.03 }); }
  }
  for (const f of [-1, 1]) b.block(x.m.wood, X0, top + 0.07, Z + f * 0.3, 1.9, 0.13, 0.11, W(10 + f), 'x', 0.1);
  // Rollenbahn
  const a0 = Z - L - 0.45, a1 = Z + L + 0.52;
  for (const e of [-1, 1]) { b.slab(x.m.wood, X0 + e * 0.52 - 0.045, X0 + e * 0.52 + 0.045, 0.575, BASE - 0.02, a0, a1, W(20 + e), { bev: 0.012, under: true }); for (const s of [-1, 1]) for (const d of [0.62, 1.55, L + 0.1]) { const z = Z + s * d; b.block(x.m.wood, X0 + e * 0.52, 0.34, z, 0.1, 0.5, 0.12, W(d * 9 + s), 'y', 0.1); b.slab(mat, X0 + e * 0.52 - 0.14, X0 + e * 0.52 + 0.14, 0, 0.1, z - 0.15, z + 0.15, c(d * 7 + s), { bev: 0.02 }); } }
  // Anschlag am Ende
  b.block(x.m.wood, X0, BASE + 0.1, a1 - 0.03, 1.12, 0.34, 0.12, paintOf(n, 3), 'x', 0.1); for (const e of [-0.35, 0.35]) b.block(m, X0 + e, BASE + 0.1, a1 - 0.03, 0.06, 0.38, 0.15, mc, 'y', 0.05);
  // Balken vom Wagen zur Bahn
  for (const s of [-0.5, 0.5]) { const z = z0(T) + s, xa = q(T).xc + 0.72, xb = X0 - 0.575; b.slab(x.m.wood, xa, xb, BASE - 0.13, BASE - 0.004, z - 0.07, z + 0.07, shade(0xb98452, s * 9), { bev: 0.015, under: true }); b.slab(m, xa, xb, BASE - 0.004, BASE, z - 0.03, z + 0.03, mc, { bev: 0 }); const xm = (xa + xb) / 2; b.slab(mat, xm - 0.13, xm + 0.13, 0, BASE - 0.13, z - 0.15, z + 0.15, c(s * 5 + 30), { bev: 0.03 }); }
  // Seil zwischen den Scheiben
  const { rt, rb, ya, ys } = q(T), d = ys - ya, th = Math.asin((rb - rt) / d), arc = (y: number, r: number, u0: number, u1: number) => range(u0, u1, far ? 4 : 12).map((u) => v3(xp(T), y + Math.sin(u) * r, Z + Math.cos(u) * r)), loop = [...arc(ys, rt + 0.006, th, Math.PI - th), ...arc(ya, rb + 0.006, Math.PI - th, TAU + th)];
  b.tube(t.m.rope, [...loop, loop[0].clone()], [far ? 0.024 : 0.017], new THREE.Color(ROPE), 6);
  // Böcke der Antriebswelle (das Wasserrad hat eigene)
  if (T < 4) for (const [i, X] of [xp(T) + (T === 2 ? 0.24 : 0.26), xw(T) + (T === 2 ? 0.36 : 0.54)].entries()) { b.slab(mat, X - 0.1, X + 0.1, 0, ya - 0.1, Z - 0.26, Z + 0.26, c(40 + i), { bev: 0.03 }); b.slab(mat, X - 0.15, X + 0.15, 0, 0.18, Z - 0.36, Z + 0.36, c(42 + i), { bev: 0.03 }); for (const e of [-1, 1]) b.block(m, X, ya, Z + e * 0.13, 0.17, 0.22, 0.1, mc, 'x', 0.1); b.block(m, X, ya + 0.12, Z, 0.17, 0.05, 0.36, mc, 'z', 0.1); }
}

// ── Wasserrad (Stufe 4 und 5) ───────────────────────

const WW = 0.5, BUCKETS = (T: number) => (T === 4 ? 16 : 20);
function water(T: number) {
  const R = q(T).wheel, W = v3(xw(T), q(T).ya, sawZ(T)), LEVEL = W.y + R + 0.16, zt = W.z - R - 0.3, tank = { x0: W.x - 0.66, x1: W.x + 0.66, z0: zt - 1.35, z1: zt };
  return { R, W, LEVEL, TH: LEVEL - 0.18, tank, spring: v3(W.x, 0, tank.z0 + 0.26), flume: W.z - 0.06, race: [v3(W.x, 0.14, W.z - R * 0.75), v3(W.x, 0.125, W.z + R + 0.45), v3(W.x + 0.05, 0.11, W.z + R + 1.75)] };
}
function waterworks(k: Kits, T: number) {
  const { b, a, far } = k, n = style(T), { mat, c } = stoneOf(k, n), [m, mc] = fitting(k, n), { R, W, LEVEL, TH, tank: g, spring, flume, race } = water(T), W0 = (i: number) => shade([0, 0, 0, 0, 0, 0x8f6440, 0x7a4a34][n], i, 0.06), E = 0.2;
  // Wasserturm aus Quadern mit Becken und Quellstein
  const rows = far ? 2 : Math.round(TH / 0.36);
  for (let j = 0; j < rows; j++) for (let i = 0; i < 2; i++) for (let l = 0; l < 2; l++) { const y0 = (j * TH) / rows, y1 = ((j + 1) * TH) / rows - 0.006, f = j % 2 ? 0.14 : -0.14, xm = W.x + f, zm = (g.z0 + g.z1) / 2 - f; b.slab(mat, i ? xm + 0.003 : g.x0, i ? g.x1 : xm - 0.003, y0, y1, l ? zm + 0.003 : g.z0, l ? g.z1 : zm - 0.003, c(j * 5 + i * 2 + l), { bev: far ? 0 : 0.02 }); }
  b.slab(mat, g.x0 - 0.1, g.x1 + 0.1, 0, 0.26, g.z0 - 0.1, g.z1 + 0.1, c(3), { bev: 0.03 }); b.slab(n === 6 ? m : mat, g.x0 - 0.05, g.x1 + 0.05, TH - 0.12, TH - 0.02, g.z0 - 0.05, g.z1 + 0.05, n === 6 ? mc : c(6), { bev: 0.02, under: true });
  b.quad(mat, v3(g.x0, TH, g.z1), v3(g.x1, TH, g.z1), v3(g.x1, TH, g.z0), v3(g.x0, TH, g.z0), new THREE.Color(0x7d9a98));
  for (const [i, [x0, x1, z0, z1]] of [[g.x0 + E, W.x - 0.28, g.z1 - E, g.z1], [W.x + 0.28, g.x1 - E, g.z1 - E, g.z1], [g.x0, g.x1, g.z0, g.z0 + E], [g.x0, g.x0 + E, g.z0 + E, g.z1], [g.x1 - E, g.x1, g.z0 + E, g.z1]].entries()) { b.slab(mat, x0, x1, TH, TH + 0.28, z0, z1, c(i + 8), { bev: 0 }); b.slab(mat, x0 - 0.03, x1 + 0.03, TH + 0.28, TH + 0.36, z0 - 0.03, z1 + 0.03, c(i + 14), { bev: 0.02, under: true }); }
  b.slab(mat, spring.x - 0.28, spring.x + 0.28, TH + 0.2, TH + 0.95, spring.z - 0.24, spring.z, c(20), { bev: 0.03 }); b.slab(mat, spring.x - 0.35, spring.x + 0.35, TH + 0.95, TH + 1.06, spring.z - 0.3, spring.z + 0.06, c(21), { bev: 0.025, under: true }); b.blob(n === 6 ? a.m.gold : mat, v3(spring.x, TH + 1.2, spring.z - 0.12), 0.15, 0.16, 0.15, n === 6 ? new THREE.Color(A.GOLD) : c(22), 1, 1, 0, far ? 6 : 14, far ? 4 : 9); b.beam(m, v3(spring.x, TH + 0.66, spring.z - 0.04), v3(spring.x, TH + 0.645, spring.z + 0.14), 0.1, 0.09, mc, { bevel: 0.28 });
  // Gerinne auf einem Joch
  const wood = k.x.m.wood; b.slab(wood, W.x - 0.28, W.x + 0.28, LEVEL - 0.13, LEVEL - 0.07, g.z1 - 0.06, flume, W0(1), { bev: 0, under: true }); for (const s of [-1, 1]) b.slab(wood, W.x + s * 0.28 - 0.025, W.x + s * 0.28 + 0.025, LEVEL - 0.15, LEVEL + 0.1, g.z1 - 0.02, flume, W0(3 + s), { bev: 0.008, under: true });
  { const z = W.z - R - 0.16; b.block(wood, W.x, LEVEL - 0.2, z, 0.9, 0.1, 0.12, W0(5), 'x', 0.1); for (const s of [-1, 1]) b.beam(wood, v3(W.x + s * 0.52, 0, z), v3(W.x + s * 0.4, LEVEL - 0.24, z), 0.12, 0.12, W0(7 + s), { bevel: 0.12 }); }
  // Radgraben mit Lagern
  for (const s of [-1, 1]) { const X = W.x + s * 0.46; b.slab(mat, X - 0.1, X + 0.1, 0, 0.5, W.z - R - 0.02, W.z + R + 0.02, c(24 + s), { bev: 0 }); for (let i = 0, N = far ? 1 : 3; i < N; i++) b.slab(mat, X - 0.13, X + 0.13, 0.5, 0.58, lerp(W.z - R - 0.05, W.z + R + 0.05, i / N) + 0.003, lerp(W.z - R - 0.05, W.z + R + 0.05, (i + 1) / N) - 0.003, c(28 + s + i * 3), { bev: 0.02 }); b.slab(mat, X - 0.1, X + 0.1, 0.58, W.y - 0.1, W.z - 0.2, W.z + 0.2, c(36 + s), { bev: 0.03 }); for (const e of [-1, 1]) b.block(m, X, W.y, W.z + e * 0.13, 0.15, 0.22, 0.09, mc, 'x', 0.1); b.block(m, X, W.y - 0.1, W.z, 0.15, 0.04, 0.34, mc, 'z', 0.1); }
  b.slab(mat, W.x - 0.36, W.x + 0.36, 0, 0.5, W.z - R - 0.02, W.z - R * 0.84, c(40), { bev: 0 }); b.slab(mat, W.x - 0.33, W.x + 0.33, 0.5, 0.579, W.z - R - 0.05, W.z - R * 0.82, c(41), { bev: 0.02 });
  channelBed(k.H, race.map((p) => p.clone().setY(p.y - 0.05)), 0.52, 9184); drainChannel(b, a.m, race.map((p, i) => (i ? p : p.clone().setZ(W.z + R + 0.02))), 0.5, 9185, true);
}
const waterRun = (T: number): NonNullable<StageSpec['effects']> => (g, _d, anims) => {
  const { R, W, LEVEL, TH, tank: q0, spring, flume, race } = water(T), run = waterMaterial(anims, 1.3), fall = waterMaterial(anims, 2.2), calm = poolMaterial(anims), i = 0.19, top = W.y + R;
  g.add(ribbon(spout(v3(spring.x, TH + 0.65, spring.z + 0.14), v3(0, 0, 1), 0.24, TH + 0.66 - LEVEL, 8), 0.09, fall));
  const flat = (x0: number, x1: number, a: number, b: number, y: number) => { const m = ribbon([v3((x0 + x1) / 2, y, a), v3((x0 + x1) / 2, y, b)], x1 - x0, calm); g.add(m); }; flat(q0.x0 + i, q0.x1 - i, q0.z0 + i, q0.z1 - i, LEVEL);
  g.add(ribbon([v3(W.x, LEVEL + 0.002, q0.z1 - i - 0.03), v3(W.x, LEVEL - 0.012, q0.z1 + 0.05), v3(W.x, LEVEL - 0.03, flume - 0.04)], 0.5, run), stream([v3(W.x, LEVEL - 0.05, flume - 0.05), v3(W.x, LEVEL - 0.075, flume + 0.05), v3(W.x, top + 0.03, W.z + 0.13), v3(W.x, top - 0.11, W.z + 0.23)], WW - 0.1, fall, 0.045));
  bucketWater(g, anims, { at: W, R, w: WW - 0.06, n: BUCKETS(T), spin: low(T), fill: [0.12, 0.5], full: 0.5, floor: 0.13 }, waterMaterial(anims, 0.12), fall, 2.2);
  flat(W.x - 0.25, W.x + 0.25, race[0].z, W.z + R * 0.3, 0.144); g.add(drainWater(toRim([v3(W.x, 0.146, W.z + R * 0.3), ...race.slice(1)], 0.5).map((p) => p.clone().setY(p.y + 0.005)), 0.5, run), sink(race[2], 0.5, run));
  const foam = ribbon([v3(W.x, 0.153, W.z + R * 0.4), v3(W.x, 0.149, W.z + R), v3(W.x, 0.145, W.z + R + 0.45)], 0.44, foamMaterial(anims, 1.4, 1.0, 0.44, 0.9)); foam.renderOrder = 2; foam.castShadow = false; g.add(foam);
  drops(g, anims, 30, 0.012, 0.42, (k, _s, s) => { const p = v3(W.x + (hash01(k + 7) - 0.5) * WW * 0.8, 0.15 + (0.5 + 0.8 * hash01(k * 3 + 1)) * s - 4.9 * s * s, W.z + R * lerp(0.72, 0.96, hash01(k * 5 + 2)) + (hash01(k * 9) - 0.3) * 0.7 * s); return p.y > 0.145 ? p : null; });
};

// ── Lager, Trockenhalle, Hof ────────────────────────

const SHED: House[] = [{ w: 3.0, d: 2.0, H: 2.35, bays: 2, seed: 9200 }, { w: 3.5, d: 2.2, H: 2.9, rise: 0.5, bays: 2, seed: 9220 }, { w: 4.0, d: 2.4, H: 3.0, rise: 1.5, bays: 3, seed: 9240 }, { w: 4.6, d: 2.5, H: 3.2, bays: 3, seed: 9260 }];
function shed(k: Kits, T: number) {
  const n = style(T), o = SHED[T - 2], [X, Z, ry] = q(T).shed, y = FLOOR[n], len = (o.w - 0.9) / (T > 3 ? 2 : 1), cols = T > 3 ? 4 : 3;
  k.b.within(frame(v3(X, 0, Z), ry), () => {
    house(k, n, { ...o, porch: o.d - 0.16, blind: true, doors: [] });
    for (const e of T > 3 ? [-1, 1] : [0]) boardStack(k.t, k.x, v3((e * (len + 0.1)) / 2, y, -0.15), 0, len - 0.1, cols, 7 + T * 2 + (e > 0 ? 2 : 0), 9210 + e * 40, 1);
    for (let i = 0; i < 3; i++) tool(k.b, k.a.m, frame(v3((i - 1) * (o.w / 4), y + 1.0 + (T > 2 ? 0.3 : 0.1), o.d / 2 - 0.34 - o.d + 0.5), 0, -0.05), i % 2 ? 'hammer' : 'pick', 0.7, 9230 + i, T === 2 ? B.BRONZE : undefined);
  });
}
/** Stammlager: Pyramide aus Stämmen zwischen Pfosten, `L` = Länge entlang Z. */
function logPile(k: Kits, at: V, ry: number, L: number, r: number, cols: number, rows: number, seed: number) {
  const { t, b, x } = k;
  b.within(frame(at, ry), () => {
    for (const z of [-L * 0.3, L * 0.3]) b.beam(x.m.wood, v3(-cols * r - 0.1, 0.06, z), v3(cols * r + 0.1, 0.06, z), 0.14, 0.12, shade(0xa87a4a, z));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols - j; i++) { const s = seed + j * 13 + i * 5, y = 0.12 + r + j * r * 1.75, px = (i - (cols - j - 1) / 2) * r * 2.02, f = (hash01(s) - 0.5) * 0.2; t.log(v3(px, y, -L / 2 + f), v3(px, y, L / 2 + f), r * 0.98, r * 0.92, { mat: t.m.bark, tint: bark(s), seed: s, seg: 14, rings: 4, knots: 2 }); }
    for (const e of [-1, 1]) for (const z of [-L * 0.3, L * 0.3]) b.beam(x.m.wood, v3(e * (cols * r + 0.07), 0, z), v3(e * (cols * r + 0.1), r * 3, z), 0.1, 0.1, shade(0x9a6f48, e + z), { bevel: 0.2 });
  });
}
function front(k: Kits, T: number) {
  const { t, x, b } = k, n = style(T), { R, xc, log: [r, L] } = q(T), at = (a: number, d: number) => pol(a, R - d, 0);
  logPile(k, at(-1.12, 1.55), -1.12 + Math.PI / 2, L + 0.1, r * 0.9, 3 + (T > 3 ? 1 : 0), 2 + (T > 2 ? 1 : 0) + (T > 4 ? 1 : 0), 9300);
  if (T > 2) logPile(k, at(2.2, 1.6), 2.2 + Math.PI / 2, L + 0.2, r * 0.9, T > 3 ? 4 : 3, T > 4 ? 3 : 2, 9310);
  boardStack(t, x, at(-0.62, 1.5), -0.62, 1.7 + T * 0.18, 3 + (T > 3 ? 1 : 0), 6 + T * 2, 9320, 2);
  boardRow(t, x, at(0.98, 1.25), 0.98, 1.5 + T * 0.3, 8 + T * 2, 1.7 + T * 0.18, 9340);
  boardStack(t, x, at(0.5, 1.5), 0.5, 1.6 + T * 0.15, 3 + (T > 4 ? 1 : 0), 5 + T * 2, 9360, 1);
  if (T > 3) boardStack(t, x, at(1.42, 1.0), 1.42 , 1.9, 3, 6 + T * 2, 9380, 1);
  sawdust(t, v3(xs(T), 0, sawZ(T) + 0.72), 0.42 + T * 0.03, 0.26, 9400); sawdust(t, v3(xs(T) + 0.05, 0, sawZ(T) - 0.68), 0.36, 0.2, 9410); shavings(t, v3(xs(T) - 0.3, 0.02, sawZ(T) + 1.6), 1.3, 60, 9420);
  if (T > 2) roundPlaza(k, n, v3(xc + 0.3, 0, R * 0.44), 0.4, [0, 2.3, 2.75, 3.2][T - 2], 9430);
  b.within(frame(v3(0, 0.014, 0)), () => { way(k, n, xc - 0.95, xc + 0.95, q(T).hz + q(T).o.d / 2 + 1.6, z0(T) + 1.1, 9440); way(k, n, xc - 0.62, xc + 0.62, z0(T) + 1.1, Math.sqrt((R - 0.3) ** 2 - (Math.abs(xc) + 0.62) ** 2), 9450); });
  for (const [i, e] of PIERS(T).entries()) pier(k, n, e, 1.4 + T * 0.22, 0.34 + T * 0.03, 9460 + i); for (const [i, e] of LAMPS(T).entries()) light(k, n, e, 9470 + i);
}
const PIERS = (T: number) => [-1, 1].map((e) => { const x = q(T).xc + e * 1.0; return v3(x, 0, Math.sqrt((q(T).R - 0.55) ** 2 - x * x)); }), LAMPS = (T: number) => [pol(0.24, q(T).R - 0.5, 0), pol(-0.92, q(T).R - 0.5, 0)];

const build = (T: number) => (k: Kits) => {
  const { R, shed: [sx, sz] } = q(T), Z = sawZ(T), rim = (a: number) => R - 0.25 + 0.1 * Math.sin(a * 5 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 951) - 0.5) * 0.3;
  yard(k.t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xf0cf96), 0.6 * (1 - smoothstep(Math.hypot(x - xs(T), z - Z - 0.6), 1.2, 3.4))); return 1.25; });
  shuttleHouse(k, cart(T)); sawFrame(k, T); if (T > 3) waterworks(k, T); shed(k, T); front(k, T);
  dressYard(k.t, R, rim, 70, 80, (x, z) => Math.hypot(x, z) < R - 0.1 && !(x > q(T).xc - 1.1 && x < xw(T) + 1 && z < Z + 3.6) && Math.hypot(x - sx, z - sz) > 2.6);
};

// ── Stufen ──────────────────────────────────────────

const stage = (T: number, colors: [number, number]): StageSpec => {
  const n = style(T), Z = sawZ(T), P = PIERS(T), { xc, R } = q(T), X = xs(T), zP = P[0].z, side = xw(T) + (T === 2 ? 1.3 : 1.15), zw = Z - (T === 2 ? 0 : 0.7);
  return {
    key: `saegewerk-${T}`, distance: 44 + T * 4, build: build(T), moving: moving(T), fires: LAMPS(T).map((p) => lightFire(n, p)),
    flags: P.map((p, i) => ({ at: besidePier(p, 0.34 + T * 0.03, i ? 1 : -1), top: 2.8 + T * 0.28, len: 1.0, h: 0.52, dir: (i ? 1 : -1) as 1 | -1, color: colors[i] })),
    work: [
      { at: [X - 1.15, Z + 1.75], face: Math.PI / 2, job: 'führt den Stamm und räumt Sägemehl weg', path: [[xc, zP], [xc, Z + 2.2], [X - 1.15, Z + 1.75]] },
      { at: [side, zw], face: -Math.PI / 2, job: T === 2 ? 'dreht die Kurbel am Schwungstein' : T === 3 ? 'schmiert die Welle am Tretrad' : 'schaut nach dem Wasserrad', path: [[R - 1.3, zw], [side, zw]] },
    ],
    effects: (g, d, anims, kit) => {
      pour(g, anims, [v3(X, BASE - 0.02, Z), v3(X, 0.5, Z + 0.1), v3(X, 0.2, Z + 0.45)], { n: 60, size: 0.016, tones: [0xffdca0, 0xf0c078], time: 0.55, during: 14.5, width: q(T).log[0] * 1.4, seed: 9480, age: (t) => cycle(t, CYCLE) - 12.4 });
      if (T > 3) waterRun(T)(g, d, anims, kit);
    },
  };
};
export const SAEGEWERK_STUFEN: Stages = { 2: stage(2, [B.RED, B.BLUE]), 3: stage(3, [A.RED, A.BLUE]), 4: stage(4, [0x3f7a45, 0xb5392f]), 5: stage(5, [0xb5392f, REN_BLUE]) };
