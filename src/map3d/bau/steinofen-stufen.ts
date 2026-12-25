// Steinofen, Ausbaustufen 2–5 (s_oven): Der Teigtrog knetet, Teigkugeln rollen die Rutsche hinunter auf das Blech, das Blech fährt in den Kuppelofen,
// die Klappe senkt sich am Seil. Wenn sie wieder aufgeht, kommt braunes Brot heraus, das Blech kippt, und die Laibe rutschen in den Korb. Ab der
// Antike liefert ein Trog zwei Öfen im Wechsel. Öfen, Bleche, Laibe und die Brotstände vorn wachsen mit jeder Stufe, dahinter steht die Backstube.
// Meter (Platz 3,75 bis 6 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import * as A from './antike';
import { romanLoaf } from './baeckerei';
import * as B from './bronze';
import { addSoftSmoke } from './effekte';
import { steam, swarm } from './esse';
import { cycle, track } from './fliessen';
import { fitting } from './grube-stufen';
import { besidePier, house, light, lightFire, pier, ringWay, way, type House } from './haus-stufen';
import { hash01, type BauKit } from './kit';
import { stoneOf } from './krieger-stufen';
import { style } from './land-stufen';
import { splitRack } from './lager-stufen';
import { kilnFire } from './ofen';
import { gateFrame, gateParts, kiln, mouthFire, rimOf, ventTop, type Gate, type Kiln } from './ofen-stufen';
import { BLUE as REN_BLUE } from './renaissance';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, pol, range, sack, shade, TAU, v3 } from './teile';
import { basket, dressYard, yard } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße je Stufe ───────────────────────────────────

/** Backofen: Mitte, Seite des Korbs (−1 links, 1 rechts), Versatz im Takt. */
interface Bake { x: number; d: 1 | -1; late: number }
/** `z` = Ofenmitte, `r`/`h`/`cap`/`hv` = Ofen, `w` = halbe Weite des Backlochs, `lr` = Laib, `n`/`rows` = Laibe je Reihe und Reihen, `tx` = Trog, `stands` = Brotstände [x, z, Drehung, Breite]. */
const Q = [
  { R: 3.6, z: -0.35, r: 1.22, h: 2.02, cap: 0.75, hv: 0.62, w: 0.6, lr: 0.155, n: 3, rows: 1, ovens: [{ x: -0.55, d: -1, late: 0 }] as Bake[], tx: 1.2, hall: { w: 4.3, d: 1.55, H: 3.0, bays: 3 }, stands: [[-2.25, 2.62, 0.5, 1.2]] },
  { R: 4.3, z: -0.5, r: 1.28, h: 2.14, cap: 0.9, hv: 0.85, w: 0.64, lr: 0.165, n: 3, rows: 1, ovens: [{ x: -1.74, d: -1, late: 0 }, { x: 1.74, d: 1, late: 15 }] as Bake[], tx: 0, hall: { w: 4.6, d: 1.75, H: 3.4, bays: 3 }, stands: [[-2.5, 2.85, 0.4, 1.4], [2.5, 2.85, -0.4, 1.4]] },
  { R: 5.05, z: -0.75, r: 1.52, h: 2.28, cap: 1.15, hv: 1.15, w: 0.84, lr: 0.175, n: 4, rows: 1, ovens: [{ x: -1.85, d: -1, late: 0 }, { x: 1.85, d: 1, late: 15 }] as Bake[], tx: 0, hall: { w: 5.6, d: 1.95, H: 3.3, bays: 3, up: 1.1 }, stands: [[-2.85, 3.2, 0.4, 1.8], [2.85, 3.2, -0.4, 1.8]] },
  { R: 5.85, z: -0.95, r: 1.74, h: 2.42, cap: 1.35, hv: 1.35, w: 0.91, lr: 0.19, n: 4, rows: 2, ovens: [{ x: -2.1, d: -1, late: 0 }, { x: 2.1, d: 1, late: 15 }] as Bake[], tx: 0, hall: { w: 6.2, d: 2.15, H: 3.3, bays: 5, up: 2.0 }, stands: [[-3.0, 3.72, 0.4, 2.2], [3.0, 3.72, -0.4, 2.2]] },
] as const;
const q = (T: number) => Q[T - 2];
/** Höhe des Backlochs: Der Bogen lässt auch über den äußeren Laiben Luft. */
const holeH = (T: number) => q(T).w * 0.8 + 0.24;
const SOLE = 0.95, YB = SOLE + 0.05;
const oven = (T: number, o: Bake): Kiln => {
  const { r, h, cap, hv, w } = q(T);
  return { r, h, cap, rv: 0.24 + T * 0.02, hv, seed: 13000 + T * 100 + (o.d + 1) * 20, mouths: [{ a: 0, w, h: holeH(T), y: SOLE, deep: r + 0.35, T: 0.2 }, { a: 0, w: 0.26, h: 0.5, deep: 0.7, T: 0.16 }, { a: o.d * 1.62, w: 0.24, h: 0.48, deep: 0.6, T: 0.16 }], piers: [o.d * 0.98, o.d * 2.25] };
};
/** Blech: halbe Breite und Tiefe, Ladestelle vor dem Ofen und Platz darin (z). */
const hx = (T: number) => q(T).n * (q(T).lr + 0.015) + 0.02, hz = (T: number) => q(T).rows * (q(T).lr + 0.02) + 0.05;
const front = (T: number) => q(T).z + q(T).r + 0.12, zOut = (T: number) => front(T) + 0.54 + hz(T), zIn = (T: number) => front(T) - 0.32 - hz(T);
/** Plätze der Laibe, Trog, Korb: `u` = Richtung Korb ab der Mitte des Ofens. */
const slotU = (T: number, i: number) => (q(T).n - 1 - 2 * i) * (q(T).lr + 0.012), TUB = { r: 0.5, y: 1.42, h: 0.5 };
const troughU = (T: number, o: Bake) => (q(T).tx - o.x) * o.d, basketU = (T: number) => hx(T) + 0.72 + q(T).lr, basketR = (T: number) => 0.36 + T * 0.035, basketH = 0.5;

// ── Ablauf ──────────────────────────────────────────

const CYCLE = 30, SLIDE_IN = 7.2, SHUT = 9.8, OPEN = 18.2, SLIDE_OUT = 19.2, TIP = 22.2;
const boardZ = (T: number, t: number) => track(t, [[SLIDE_IN, zOut(T)], [SLIDE_IN + 2.3, zIn(T)], [SLIDE_OUT, zIn(T)], [SLIDE_OUT + 2.3, zOut(T)]]);
const tilt = (t: number) => track(t, [[TIP, 0], [TIP + 1.1, 0.33], [26.2, 0.33], [27.4, 0]]);
const KEYS: Array<[number, number]> = [[SLIDE_IN - 1.4, 0], [SLIDE_IN - 0.2, 1], [SHUT, 1], [SHUT + 1, 0], [OPEN - 0.2, 0], [OPEN + 0.9, 1], [SLIDE_OUT + 2.4, 1], [SLIDE_OUT + 3.4, 0]];
/** Schlüssel um `late` Sekunden verschoben und wieder auf einen Durchgang gebracht. */
const lateKeys = (late: number): Array<[number, number]> => (late ? [[0, 0], ...KEYS.flatMap(([s, v]): Array<[number, number]> => [[s + late, v], [s + late - CYCLE, v]]).filter(([s]) => s > 0 && s < CYCLE).sort((a, b) => a[0] - b[0]), [CYCLE, 0]] : KEYS);
const gate = (T: number, o: Bake, i: number): Gate => ({ n: style(T), name: `klappe${i}`, at: v3(o.x, SOLE, front(T)), ry: 0, w: q(T).w, h: holeH(T) + 0.02, T: CYCLE, foot: -SOLE, keys: lateKeys(o.late) });

function moving(T: number): NonNullable<StageSpec['moving']> {
  const { ovens, tx } = q(T), n = style(T);
  return [
    ...ovens.flatMap((o, i) => [
      ...gateParts(gate(T, o, i), CYCLE),
      { name: `blech${i}`, at: v3(o.x + o.d * hx(T), YB, 0), build: (k: Kits) => { const { b } = k, [met, mc] = fitting(k, n), L = hx(T) * 2, Z = hz(T), a = o.d > 0 ? -L : 0; b.slab(k.M.m.iron, a, a + L, -0.03, 0, -Z, Z, shade(0x8b9097, T), { bev: 0.006, under: true }); for (const s of [-1, 1]) b.slab(met, a, a + L, 0, 0.05, s * Z - 0.012, s * Z + 0.012, mc, { bev: 0.004 }); b.block(met, -o.d * hx(T), -0.012, Z + 0.09, 0.3, 0.03, 0.04, mc, 'x', 0.2); for (const s of [-1, 1]) b.block(met, -o.d * hx(T) + s * 0.13, -0.012, Z + 0.04, 0.03, 0.03, 0.1, mc, 'z', 0); }, move: (m: THREE.Object3D, t: number) => { const s = cycle(t - o.late, CYCLE); m.position.z = boardZ(T, s); m.rotation.z = -o.d * tilt(s); } },
    ]),
    { name: 'ruehrwerk', at: v3(tx, 0, zOut(T)), move: (o, t) => { o.rotation.y = t * 0.9; }, build: (k) => {
      const { b, x } = k, [met, mc] = fitting(k, n), y = TUB.y; b.tube(met, [v3(0, y - 0.3, 0), v3(0, y + 1.0, 0)], [0.04], mc, 9);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; b.beam(x.m.wood, pol(a, 0, y + 0.1), pol(a, TUB.r - 0.1, y + 0.1), 0.07, 0.07, shade(0xc99a62, i), { bevel: 0.2 }); b.beam(x.m.wood, pol(a, TUB.r - 0.16, y + 0.12), pol(a, TUB.r - 0.16, y - 0.2), 0.06, 0.05, shade(0xc99a62, i + 4), { bevel: 0.2 }); b.beam(x.m.wood, pol(a, 0.03, y + 0.72), pol(a, 0.42, y + 0.72), 0.05, 0.05, shade(0x9c7148, i), { bevel: 0.2 }); }
      b.lathe(x.m.wood, [[0.38, y + 0.69], [0.46, y + 0.69], [0.46, y + 0.76], [0.38, y + 0.76], [0.38, y + 0.69]], k.far ? 15 : 24, (e) => shade(0xb98d5e, Math.floor(e * 2)));
    } },
    { name: 'teig', at: v3(tx, 0, zOut(T)), move: (o, t) => { o.rotation.y = t * 0.9 - 0.35; }, build: (k) => { const { b, a } = k, y = TUB.y, r = TUB.r - 0.06; b.grid(a.m.clay, range(0, TAU, b.far ? 10 : 42), b.far ? [0.001, r * 0.6, r] : range(0.001, r, 8), (e, p) => { const u = p / r, w = Math.pow(0.5 + 0.5 * Math.cos(e * 3 - u * 1.6), 2); return { p: pol(e, p, y - 0.14 + 0.12 * w * Math.sin(u * Math.PI) + 0.05 * (1 - u)), uv: [Math.sin(e) * p, Math.cos(e) * p], c: new THREE.Color(0xecd09c), s: 0.9 + 0.14 * w }; }, { closed: true, flip: true }); } },
  ];
}

// ── Festes ──────────────────────────────────────────

/** Tisch vor dem Ofen, Rutschen vom Trog und zum Korb, Korb mit Broten. */
function station(k: Kits, T: number, o: Bake) {
  const { b, x, a, t, far } = k, n = style(T), { mat, c } = stoneOf(k, n), [met, mc] = fitting(k, n), X = hx(T), z0 = front(T) + 0.24, z1 = zOut(T) + hz(T) + 0.06, lr = q(T).lr, Z = hz(T);
  b.within(frame(v3(o.x, 0, 0)), () => {
    b.slab(mat, -X - 0.04, X + 0.04, SOLE - 0.13, SOLE, z0, z1, c(3), { bev: 0.03, under: true }); for (const s of [-1, 1]) { b.slab(mat, s * (X - 0.1) - 0.1, s * (X - 0.1) + 0.1, 0, SOLE - 0.13, z0 + 0.08, z1 - 0.08, c(s + 6), { bev: 0.03 }); b.slab(met, s * X * 0.55 - 0.02, s * X * 0.55 + 0.02, SOLE - 0.01, SOLE + 0.018, zIn(T) - Z + 0.02, z1 - 0.02, mc, { bev: 0.004 }); }
    // Rutschen: Boden und zwei Wangen
    const slope = (u0: number, y0: number, u1: number, y1: number, h: number, s: number) => { const p0 = v3(o.d * u0, y0, zOut(T)), p1 = v3(o.d * u1, y1, zOut(T)), up = v3(o.d * (y0 - y1), u1 - u0, 0).normalize(); b.beam(x.m.wood, p0, p1, (h + 0.02) * 2, 0.035, shade(0xd6a970, s), { up, bevel: 0.1 }); for (const e of [-1, 1]) b.beam(x.m.wood, p0.clone().add(v3(0, 0.05, e * (h + 0.02))), p1.clone().add(v3(0, 0.05, e * (h + 0.02))), 0.03, 0.14, shade(0xb07c4a, s + e), { up, bevel: 0.1 }); };
    slope(troughU(T, o) + TUB.r - 0.04, TUB.y - 0.12, -X - 0.05, YB + 0.0, Z - 0.04, 1); slope(X + 0.05, YB - 0.05, X + 0.5, YB - 0.27, Z - 0.02, 5);
    { const u = X + 0.42; for (const e of [-1, 1]) b.block(x.m.wood, o.d * u, (YB - 0.27) / 2, zOut(T) + e * (Z - 0.05), 0.07, YB - 0.27, 0.07, shade(0x9c7148, e), 'y', 0.1); }
    b.within(frame(v3(o.d * basketU(T), 0, zOut(T)), o.x), () => { basket(t, basketR(T), basketH, 13300 + o.x * 9, false); if (far) b.lathe(a.m.clay, [[basketR(T) * 0.8, basketH - 0.12], [0.001, basketH + 0.06]], 12, () => new THREE.Color(0xc98a48)); else for (const [r, y, m] of [[0.6, 0.3, 6], [0.02, 0.36, 1]]) for (let i = 0; i < m; i++) b.within(frame(pol((i / m) * TAU, basketR(T) * r, y - 0.02), i, 0.25 * Math.min(1, r * 3)), () => romanLoaf(b, a.m.clay, lr * 1.02, 13350 + i)); });
  });
}
/** Teigtrog: steinernes Becken auf einem Sockel, darüber das Gerüst für das Rührwerk. */
function trough(k: Kits, T: number) {
  const { b, x, t, far } = k, n = style(T), { mat, c } = stoneOf(k, n), [met, mc] = fitting(k, n), { r, y, h } = TUB, s = far ? 21 : 30;
  b.within(frame(v3(q(T).tx, 0, zOut(T))), () => {
    b.lathe(mat, [[r * 0.86, 0], [r * 0.86, 0.12], [r * 0.66, 0.2], [r * 0.6, y - h - 0.1], [r * 0.95, y - h + 0.08], [r + 0.07, y - 0.1], [r + 0.09, y], [r, y], [r - 0.06, y - 0.12], [r - 0.06, y - 0.3]], s, (_e, i) => (n === 3 ? new THREE.Color([B.CREAM, B.CREAM, 0xe8c890, 0xe8c890, B.RED, B.CREAM, B.CREAM][Math.min(i, 6)]) : c(13400 + (i > 3 ? 1 : 0))));
    b.lathe(met, [[r + 0.075, y - 0.16], [r + 0.1, y - 0.15], [r + 0.1, y - 0.1], [r + 0.08, y - 0.09]], s, () => mc);
    // Gerüst quer zur Rutsche
    const L = r + 0.2; for (const e of [-1, 1]) { b.slab(mat, -0.13, 0.13, 0, 0.16, e * L - 0.13, e * L + 0.13, c(e + 2), { bev: 0.03 }); b.block(x.m.wood, 0, y / 2 + 0.62, e * L, 0.12, y + 0.92, 0.12, shade(n === 3 ? B.BLUE : 0xa9764a, e, 0.06), 'y', 0.12); } b.block(x.m.wood, 0, y + 1.1, 0, 0.16, 0.13, L * 2 + 0.3, shade(n === 3 ? B.BLUE : 0xa9764a, 4, 0.06), 'z', 0.12); b.block(met, 0, y + 0.99, 0, 0.14, 0.1, 0.14, mc, 'y', 0.1);
    if (T === 2) sack(t.b, t.m.parts, v3(0.85, 0, -0.5), 0.72, 13450);
  });
}
/** Brotstand: Stufen voller Laibe und Fladen, von allen Seiten zu sehen. */
function stand(k: Kits, T: number, i: number) {
  const { b, x, a, t, far } = k, n = style(T), { mat, c } = stoneOf(k, n), [met, mc] = fitting(k, n), [X, Z, ry, W] = q(T).stands[i], tiers = T > 3 ? 3 : 2, lr = 0.15 + T * 0.006, D = 0.36, w = W / 2;
  b.within(frame(v3(X, 0, Z), ry), () => {
    for (let j = 0; j < tiers; j++) {
      const y = 0.38 + j * 0.2, z = (tiers / 2 - j - 0.5) * D; b.slab(mat, -w, w, 0, y - 0.05, z - D / 2, z + D / 2 - 0.02, c(i * 9 + j), { bev: 0.02 }); b.slab(x.m.wood, -w - 0.03, w + 0.03, y - 0.05, y, z - D / 2, z + D / 2, shade(0xd8ab74, j + i * 3), { bev: 0.012, under: true });
      const N = Math.floor((W - 0.1) / (lr * 2 + 0.03)); for (let m = 0; m < N; m++) { const p = v3(lerp(-w + lr + 0.05, w - lr - 0.05, N > 1 ? m / (N - 1) : 0.5), y, z); b.within(frame(p, m), () => romanLoaf(b, a.m.clay, lr * (j === 1 ? 0.9 : 1), 13520 + i * 40 + j * 10 + m, [0xd8964c, 0xecbc74, 0xcf8a42][j])); }
    }
    // Eckpfosten mit Knauf fassen den Stand ein, vorn hängt ein gestreiftes Tuch in den Farben der Epoche
    const zf = tiers * D * 0.5, col = [0, 0, [B.RED, B.CREAM], [A.BLUE, 0xfffaf0], [0xb5392f, 0xf4e6c4], [REN_BLUE, 0xf2d488]][T] as number[], S = Math.round(W / 0.2);
    for (const s of [-1, 1]) for (const z of [-zf + 0.03, zf - 0.03]) { const y = z > 0 ? 0.62 : 0.62 + (tiers - 1) * 0.2; b.block(x.m.wood, s * (w + 0.07), y / 2, z, 0.085, y, 0.085, shade(0xa9764a, s + z), 'y', 0.1); b.blob(met, v3(s * (w + 0.07), y + 0.05, z), 0.06, 0.06, 0.06, mc, 1, 1, 0, 8, 6); }
    for (let m = 0; m < S; m++) { const p = lerp(-w, w, m / S), e = lerp(-w, w, (m + 1) / S), mid = (p + e) / 2, Y = 0.34, z = zf + 0.012, cc = new THREE.Color(col[m % 2]), cloth = far ? x.m.daub : t.m.parts.cloth; b.quad(cloth, v3(p, 0.16, z), v3(e, 0.16, z), v3(e, Y, z), v3(p, Y, z), cc, 1); b.tri(cloth, v3(mid, 0.06, z), v3(e, 0.16, z), v3(p, 0.16, z), cc, 1); }
  });
}

const hallZ = (T: number) => -(q(T).R - q(T).hall.d / 2 - 0.62);
const PIERS = (T: number) => { const R = q(T).R - 0.42; return [-1, 1].map((e) => v3((T === 2 ? 0.1 : 0) + e * 0.95, 0, R - 0.12)); };
const LAMPS = (T: number) => (T === 2 ? [v3(2.55, 0, 1.35), v3(-2.75, 0, 0.1)] : [-1, 1].map((e) => v3(e * (q(T).R - 0.7), 0, 0.55)));

const build = (T: number) => (k: Kits) => {
  const n = style(T), { R, z, r, ovens, stands, tx, hall } = q(T), rim = rimOf(R, 1301), H: House = { ...hall, seed: 13600 + T * 20, rise: n === 5 ? 1.25 : n === 4 ? 0.7 : 0.9, blind: true };
  const flour = new THREE.Color(0xe8dcc4), soot = new THREE.Color(0x7a6656);
  yard(k.t, R, rim, (px, pz, c) => { c.lerp(flour, 0.35 * (1 - smoothstep(Math.hypot(px - tx, pz - zOut(T)), 0.6, 1.5))); for (const o of ovens) c.lerp(soot, 0.4 * (1 - smoothstep(Math.hypot(px - o.x, pz - z), r, r + 0.6))); return 1.12; });
  k.b.within(frame(v3(0, 0, hallZ(T))), () => house(k, n, H));
  way(k, n, PIERS(T)[0].x + 0.27, PIERS(T)[1].x - 0.27, zOut(T) + (T === 2 ? hz(T) + 0.22 : 1.18), R - 0.35, 13700);
  if (T > 2) ringWay(k, n, v3(tx, 0, zOut(T)), 0.6, 1.14, -1.15, 1.15, 13720);
  for (const [i, o] of ovens.entries()) { k.b.within(frame(v3(o.x, 0, z)), () => kiln(k, n, oven(T, o))); gateFrame(k, gate(T, o, i)); station(k, T, o); }
  trough(k, T); stands.forEach((_, i) => stand(k, T, i));
  // Feuerholz und Mehlsäcke
  for (const e of ovens.length > 1 ? [-1, 1] : [1]) { const X = ovens.length > 1 ? e * (q(T).ovens[1]!.x + r + 0.42) : 2.35, zz = ovens.length > 1 ? z - 0.75 : -0.35; k.b.within(frame(v3(X, 0, zz), e * Math.PI / 2), () => splitRack(k, { x0: -0.55, x1: 0.55, y: 0.02, h: 0.6 + T * 0.09, z0: -0.24, z1: 0.24 }, 13800 + e, 0.9)); }
  if (T > 2) for (const [x, zz, h] of [[-0.24, zOut(T) - 1.15, 0.78], [0.3, zOut(T) - 1.2, 0.72], [0.05, zOut(T) - 0.98, 0.6]]) sack(k.t.b, k.t.m.parts, v3(x, 0, zz), h, 13850 + x * 30);
  PIERS(T).forEach((p, i) => pier(k, n, p, 1.1 + T * 0.12, 0.36 + T * 0.03, 13080 + i)); LAMPS(T).forEach((p, i) => light(k, n, p, 13090 + i));
  dressYard(k.t, R, rim, 50, 50, (px, pz) => Math.hypot(px, pz) < R - 0.1 && pz > hallZ(T) + hall.d / 2 + 0.3 && !(Math.abs(px) < 1 && pz > 0) && ovens.every((o) => Math.hypot(px - o.x, pz - z) > r + 0.3 && !(Math.abs(px - o.x) < hx(T) + 1.4 && pz > 0 && pz < zOut(T) + 0.6)) && stands.every(([x, zz, , w]) => Math.hypot(px - x, pz - zz) > w / 2 + 0.3));
};

// ── Brot ────────────────────────────────────────────

/** Teigkugeln, die braun werden: vom Trog aufs Blech, in den Ofen, in den Korb. */
function bake(T: number, o: Bake, g: THREE.Group, kit: BauKit, day: DaylightState, anims: Anim[]) {
  const { n, rows, lr } = q(T), N = n * rows, M = A.antikMaterials(kit, day), rad = lr * 0.72, X = hx(T);
  const balls = swarm(g, N, (b) => b.blob(M.clay, v3(0, 0, 0), rad, rad * 0.94, rad, new THREE.Color(0xe6c48e), 3, 0.92, 0.05, 14, 10)), loaves = swarm(g, N, (b) => romanLoaf(b, M.clay, lr, 13900 + T));
  const p = v3(0, 0, 0), e = new THREE.Euler(), W = (u: number, y: number, z: number) => p.set(o.x + o.d * u, y, z), rowZ = (j: number) => (j - (rows - 1) / 2) * (lr * 2 + 0.03);
  const land = (i: number, j: number) => { const a = i * 1.7 + j * 2.6 + 0.4; return v3(basketU(T) + Math.sin(a) * basketR(T) * 0.42, 0.44 + (i % 2) * 0.05, zOut(T) + Math.cos(a) * basketR(T) * 0.42); };
  const U0 = troughU(T, o) + TUB.r - 0.02, Y0 = TUB.y - 0.1;
  const step = (time: number) => {
    const t = cycle(time - o.late, CYCLE), tl = tilt(t), z = boardZ(T, t);
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      const id = j * n + i, u = slotU(T, i), zz = z + rowZ(j); balls.hide(id); loaves.hide(id);
      if (t < SHUT + 1.2) {
        const s = t - 0.3 - i * 1.4 - j * 0.35, L1 = Math.hypot(-X - U0, Y0 - YB), L = L1 + u + X, d = L * (s >= 1.9 ? 1 : 1 - Math.pow(1 - s / 1.9, 1.7)); if (s < 0) continue;
        if (d < L1) W(lerp(U0, -X, d / L1), lerp(Y0, YB, d / L1) + rad, zz); else W(-X + d - L1, YB + rad, zz);
        e.set(0, 0, (-o.d * d) / rad); balls.put(id, p, e, smoothstep(s, 0, 0.25)); continue;
      }
      const k = t - (TIP + 0.8 + i * 0.5 + j * 0.2), A0: [number, number] = [X - Math.cos(tl) * (X - u), YB + Math.sin(tl) * (X - u) + 0.005];
      if (k < 0) { W(A0[0], A0[1], zz); e.set(0, i + j, -o.d * tl, 'ZYX'); }
      else {
        const l = land(i, j), way = [v3(A0[0], A0[1], zz), v3(X + 0.05, YB - 0.02, zz), v3(X + 0.52, YB - 0.25, lerp(zz, l.z, 0.4)), l], len = [0]; for (let m = 1; m < 4; m++) len.push(len[m - 1] + way[m].distanceTo(way[m - 1]));
        const d = Math.min(len[3], 0.5 * k + 0.95 * k * k), m = clamp(len.findIndex((v) => v >= d - 1e-6), 1, 3), f = (d - len[m - 1]) / (len[m] - len[m - 1] || 1), r = way[m - 1].clone().lerp(way[m], f); W(r.x, r.y, r.z);
        e.set(0, i + j, -o.d * (m === 1 ? tl : m === 2 ? 0.46 : lerp(0.46, (hash01(id) - 0.5) * 0.5, f)), 'ZYX');
      }
      loaves.put(id, p, e);
    }
    // die letzten Laibe liegen noch obenauf und sacken langsam zwischen die anderen
    if (t < SHUT) for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const l = land(i, j), id = j * n + i; W(l.x, l.y - 0.2 * smoothstep(t, 1, 8.5), l.z); e.set(0, i + j, -o.d * (hash01(id) - 0.5) * 0.5, 'ZYX'); loaves.put(id, p, e); }
    balls.done(); loaves.done();
  };
  step(0); anims.push(step);
  steam(g, day, anims, v3(o.x, YB + 0.15, zOut(T) - 0.3), (t) => cycle(t - o.late, CYCLE) - SLIDE_OUT - 1.4, { n: 16, size: 0.5, height: 0.9, during: 2.2, life: 1.6 });
}

// ── Stufen ──────────────────────────────────────────

const stage = (T: number, colors: [number, number]): StageSpec => {
  const n = style(T), P = PIERS(T), { ovens, tx, z, R } = q(T), mid = (P[0].x + P[1].x) / 2, zt = zOut(T), sx = T === 2 ? -0.15 : ovens[0].x + hx(T) + 0.05;
  return {
    key: `steinofen-${T}`, distance: 32 + T * 4, build: build(T), moving: moving(T), fires: LAMPS(T).map((p) => lightFire(n, p)),
    flags: P.map((p, i) => ({ at: besidePier(p, 0.36 + T * 0.03, i ? 1 : -1), top: 2.3 + T * 0.25, len: 0.85, h: 0.44, dir: (i ? 1 : -1) as 1 | -1, color: colors[i] })),
    work: [
      T === 2 ? { at: [2.0, 2.4], face: Math.atan2(tx - 2.0, zt - 2.4), job: 'dreht am Rührwerk und knetet den Teig', path: [[2.75, 2.75], [2.0, 2.4]] } : { at: [tx, zt + 1.15], face: Math.PI, job: 'dreht am Rührwerk und knetet den Teig', path: [[mid, R - 0.3], [tx, zt + 1.15]] },
      { at: [sx, zt + hz(T) + 0.45], face: Math.atan2(ovens[0].x - sx, -0.6), job: 'schiebt das Blech in den Ofen und holt das Brot heraus', path: [[mid, R - 0.3], [T === 2 ? 0.05 : -0.3, zt + hz(T) + 0.95], [sx, zt + hz(T) + 0.45]] },
    ],
    effects: (g, day, anims, kit) => {
      kilnFire(g, kit, day, anims, ovens.flatMap((o) => { const K = oven(T, o), at = v3(o.x, 0, z), top = mouthFire(K, K.mouths[0], 0, at); return [{ ...top, at: top.at.clone().add(v3(0, 0, -0.3)), deep: 0.9 }, mouthFire(K, K.mouths[1], 0.3, at), mouthFire(K, K.mouths[2], 0.26, at)]; }));
      for (const o of ovens) { bake(T, o, g, kit, day, anims); addSoftSmoke(g, day, anims, v3(o.x, ventTop(oven(T, o)) - 0.06, z), { opacity: 0.45, size: 0.9 + T * 0.06, height: 2.8, tone: 0.8 }); }
    },
  };
};
export const STEINOFEN_STUFEN: Stages = { 2: stage(2, [B.RED, B.OCHRE]), 3: stage(3, [A.RED, A.BLUE]), 4: stage(4, [0xb5392f, 0xe0a53c]), 5: stage(5, [REN_BLUE, 0xb5392f]) };
