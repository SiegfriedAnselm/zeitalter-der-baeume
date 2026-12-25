// Spitzenmacher, Ausbaustufen 2–5 (s_tipmaker): Aus Feuersteinknollen werden auf einem laufenden Band Spitzen. Links rutschen die Knollen aus dem Vorrat
// aufs Band, eine Nockenwelle hebt die Steinhämmer und lässt sie dreimal fallen (Splitter fliegen, aus der Knolle wird der Rohling), dann senkt sich
// die Schleifwalze und zieht die Schneiden aus (Funken), am Ende kippt die fertige Spitze in den Kasten voller Spitzen.
// Hinten die offene Halle mit Spitzen und Speeren, vorn links die riesige Steinspitze, vorn rechts die Auslage; alles wächst mit jeder Stufe.
// Geschlagen wird immer Stein: wertvoller werden Haus, Maschine und Fassung. Meter (Platz 4,1 bis 6 m), Vorderseite +Z.
import * as THREE from 'three';
import type { Anim } from '../models';
import * as A from './antike';
import * as B from './bronze';
import { addSoftSmoke } from './effekte';
import { sparks, swarm } from './esse';
import { chips, FLINT, flintPoint, LIME, nodule, POINT_TONES, rubble, type PointKind } from './fels';
import { cycle, track } from './fliessen';
import { fitting } from './grube-stufen';
import { besidePier, FLOOR, house, light, lightFire, pier, way, type House } from './haus-stufen';
import { hash01 } from './kit';
import { HEARTH_Y, hearth, stoneOf } from './krieger-stufen';
import { style } from './land-stufen';
import { rimOf } from './ofen-stufen';
import { BLUE as REN_BLUE } from './renaissance';
import { openFire, type Kits, type Stages, type StageSpec } from './stufen';
import { frame, pol, range, shade, TAU, v3, type V } from './teile';
import { dressYard, yard } from './urzeit';
import { bar, beltAt, beltFrame, beltLoop, beltRoller, flywheel, post, timber, type Belt } from './werk-stufen';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße je Stufe ───────────────────────────────────

/** `L`/`W` = Länge und Breite der Spitze, `rows` = Spitzen nebeneinander, `p` = Schritt des Bands, `x0` = Stelle, an der die Knolle landet, `big` = riesige Spitze (Höhe) auf dem Sockel `foot`, `stand` = Auslage [x, z, Breite, Stufen]. */
const Q = [
  { R: 3.95, L: 0.46, W: 0.25, rows: 1, p: 0.66, x0: -1.35, hall: { w: 4.0, d: 1.5, H: 4.0, bays: 3 }, big: 1.45, foot: 0.62, stand: [2.35, 1.95, 1.5, 2], tint: 0x9a948c },
  { R: 4.55, L: 0.52, W: 0.28, rows: 1, p: 0.74, x0: -1.5, hall: { w: 4.6, d: 1.7, H: 3.4, bays: 3 }, big: 1.8, foot: 0.78, stand: [2.65, 2.3, 1.8, 2], tint: 0xb0583a },
  { R: 5.2, L: 0.5, W: 0.29, rows: 2, p: 0.8, x0: -1.6, hall: { w: 5.4, d: 1.9, H: 3.45, bays: 3, up: 0.9 }, big: 2.2, foot: 0.95, stand: [3.0, 2.7, 2.1, 3], tint: 0xd9a865 },
  { R: 5.8, L: 0.56, W: 0.32, rows: 2, p: 0.88, x0: -1.75, hall: { w: 6.2, d: 2.1, H: 3.4, bays: 5, up: 1.6 }, big: 2.7, foot: 1.15, stand: [3.35, 3.05, 2.5, 3], tint: 0x5c5a66 },
] as const;
const q = (T: number) => Q[T - 2];
const KINDS: PointKind[] = ['tanged', 'leaf', 'hollow'];
const Z = 0.25, Y = 0.86, RR = 0.2;
const belt = (T: number): Belt => { const { x0, p, rows, L } = q(T); return { x0: x0 - 0.42, x1: x0 + 3 * p + 0.36, y: Y, z: Z, r: RR, w: rows * (L + 0.08) + 0.06 }; };
const station = (T: number, i: number) => q(T).x0 + i * q(T).p;
/** Mitten der Reihen auf dem Band. */
const lanes = (T: number) => { const { rows, L } = q(T); return Array.from({ length: rows }, (_, i) => Z + (i - (rows - 1) / 2) * (L + 0.08)); };
const box = (T: number) => { const w = belt(T).w; return { x: belt(T).x1 + RR + 0.62, half: 0.44, d: w / 2 + 0.06, h: 0.5 }; };
const pivot = (T: number) => v3(station(T, 1), 1.34, Z - belt(T).w / 2 - 0.42), SHAFT = 0.62;

// ── Ablauf ──────────────────────────────────────────

const STEP = 7, HITS = [2.1, 3.7, 5.3];
const u = (t: number) => cycle(t, STEP), feed = (t: number) => track(u(t), [[0.35, 0], [1.6, 1]]);
/** So hoch steht das Stück unter dem Hammer nach jedem Schlag. */
const HEIGHT = [0.3, 0.2, 0.11, 0.075], RAISE = 0.42;
/** Höhe der Hammerbahn über dem Band: oben gehalten, fällt schnell, wird vom Nocken langsam gehoben. */
const headY = (t: number) => track(u(t), [[0, RAISE], [2.0, RAISE], [2.1, HEIGHT[1]], [2.35, HEIGHT[1]], [3.35, RAISE], [3.6, RAISE], [3.7, HEIGHT[2]], [3.95, HEIGHT[2]], [4.95, RAISE], [5.2, RAISE], [5.3, HEIGHT[3]], [5.55, HEIGHT[3]], [6.8, RAISE]]);
const roller = (t: number) => track(u(t), [[1.7, 1], [2.5, 0], [5.9, 0], [6.7, 1]]);
const GR = 0.4, LIFT = 0.24;
/** Rutsche: von der Klappe des Vorrats bis über das Band. */
const chute = (T: number) => ({ a: v3(q(T).x0 - 1.62, Y + 0.98, 0), b: v3(q(T).x0 - 0.3, Y + 0.33, 0) });
const NOD = 0.15;

function moving(T: number): NonNullable<StageSpec['moving']> {
  const n = style(T), q0 = q(T), bt = belt(T), P = pivot(T), arm = Z - P.z, zs = lanes(T), C = chute(T), B0 = box(T);
  const tint = (i: number) => (T === 4 ? 0xd9a865 : T === 5 ? [0x5c5a66, 0xb0583a][i % 2] : [0x7f7a74, 0xb0583a][i % 2]);
  // Spitzen liegen mit der Spitze nach vorn
  const lying = (k: Kits, W: number, rough: boolean) => zs.forEach((z, i) => { const f = frame(v3(0, rough ? 0.08 : 0.07, z - Z - q0.L / 2), 0, Math.PI / 2); if (rough) k.b.within(new THREE.Matrix4().makeScale(1, 1.45, 1), () => flintPoint(k.t, f, q0.L * 0.98, W * 1.18, 'leaf', FLINT, 15000 + i)); else flintPoint(k.t, f, q0.L, W, KINDS[(i + T) % 3], tint(i), 15010 + i, true); });
  const knolls = (k: Kits) => zs.forEach((z, i) => nodule(k.t, frame(v3(0, NOD * 0.8, z - Z), 0.6 + i), NOD, 15020 + i * 3));
  const put = (o: THREE.Object3D, at: V, p: V, rz = 0) => { o.visible = true; o.position.copy(p).sub(at); o.rotation.z = rz; };
  const at = v3(station(T, 0), Y, Z), sum = (i: number, t: number) => v3(lerp(station(T, i - 1), station(T, i), feed(t)), Y, Z);
  // Drei Plätze auf der Rutsche: im Vorrat (−0,5), oben, Mitte; vom unteren Ende fällt die Knolle
  const along = (e: number) => C.a.clone().lerp(C.b, e).setZ(Z);
  return [
    ...[bt.x0, bt.x1].map((x, i): NonNullable<StageSpec['moving']>[number] => ({ name: `rolle${i}`, at: v3(x, Y - RR, Z), move: (o, t) => { o.rotation.z = (-(Math.floor(t / STEP) + feed(t)) * q0.p) / RR; }, build: (k) => beltRoller(k, n, bt, 15030 + i) })),
    // Knollen: drei warten auf der Rutsche, die vorderste fällt aufs Band, sobald es steht
    ...[0, 1, 2].map((j): NonNullable<StageSpec['moving']>[number] => ({ name: `knolle${j}`, at, build: knolls, move: (o, t) => {
      const s = u(t), e = smoothstep(s, 1.7 + j * 0.15, 2.7 + j * 0.15);
      if (j === 0) { const k = smoothstep(s, 1.7, 2.1), d = Math.min(1, Math.max(0, (s - 2.1) / 0.32)), p = along(1); if (d <= 0) put(o, at, along(lerp(0.5, 1, k))); else put(o, at, v3(lerp(p.x, station(T, 0), d), lerp(p.y, Y, d * d), Z), 0); return; }
      put(o, at, along((1 - j + e) / 2));
    } })),
    // Unter dem Hammer: Knolle, halb, Rohling
    { name: 'knolle-schlag', at, build: knolls, move: (o, t) => { const s = u(t); o.visible = s < HITS[1]; o.scale.set(1, s < HITS[0] ? 1 : 0.66, s < HITS[0] ? 1 : 1.12); o.position.copy(sum(1, t)).sub(at).setY(0); } },
    { name: 'rohling-schlag', at, build: (k) => lying(k, q0.W, true), move: (o, t) => { const s = u(t); o.visible = s >= HITS[1]; o.scale.set(1, s < HITS[2] ? 1.3 : 1, 1); o.position.copy(sum(1, t)).sub(at).setY(0); } },
    { name: 'rohling-schliff', at, build: (k) => lying(k, q0.W, true), move: (o, t) => { o.visible = u(t) < 4.2; o.position.copy(sum(2, t)).sub(at).setY(0); } },
    { name: 'spitze-schliff', at, build: (k) => lying(k, q0.W, false), move: (o, t) => { o.visible = u(t) >= 4.2; o.position.copy(sum(2, t)).sub(at).setY(0); } },
    { name: 'spitze-fertig', at, build: (k) => lying(k, q0.W, false), move: (o, t) => { o.position.copy(sum(3, t)).sub(at).setY(0); } },
    // Am Ende kippt die Spitze über die Rolle in den Kasten und versinkt zwischen den anderen
    { name: 'spitze-fall', at, build: (k) => lying(k, q0.W, false), move: (o, t) => {
      const s = u(t), d = feed(t) * q0.p, edge = bt.x1 + 0.1, x = station(T, 3) + d, fall = 1.12; o.visible = true;
      if (x < edge && s < 1.6) { put(o, at, v3(x, Y, Z)); return; }
      const e = Math.min(1, Math.max(0, (s - fall) / 0.42)), y1 = B0.h - 0.08, sink = smoothstep(s, 2.6, 5.5);
      put(o, at, v3(lerp(edge, B0.x, e), lerp(Y, y1, e * e) - sink * 0.2, Z), -0.35 * Math.sin(e * Math.PI)); if (sink >= 1) o.visible = false;
    } },
    // Hämmer an einem gemeinsamen Balken, Welle mit drei Nocken, Schwungrad
    { name: 'hammer', at: P, move: (o, t) => { o.rotation.x = -Math.atan2(headY(t) - HEIGHT[3], arm); }, build: (k) => {
      const { b, t, far } = k, [met, mc] = fitting(k, n), drop = P.y - Y - HEIGHT[3];
      zs.forEach((z, i) => { const L = z - P.z; bar(k, n, v3((i - (zs.length - 1) / 2) * 0.16, 0, 0), v3((i - (zs.length - 1) / 2) * 0.16, 0, L + 0.12), 0.1, 15100 + i, 0.12); b.within(frame(v3((i - (zs.length - 1) / 2) * 0.16, 0, L)), () => { b.block(k.x.m.wood, 0, -drop * 0.3, 0, 0.1, drop * 0.6, 0.1, timber(n, 3), 'y', 0.1); b.block(met, 0, -drop + 0.3, 0, 0.2, 0.09, 0.2, mc, 'y', 0.1); b.lathe(t.m.stone, [[0.001, -drop], [0.075, -drop + 0.005], [0.105, -drop + 0.05], [0.11, -drop + 0.24], [0.08, -drop + 0.3], [0.001, -drop + 0.31]], far ? 9 : 18, (e) => shade(0xb7b2a8, 15110 + Math.floor(e * 2), 0.05)); }); });
      bar(k, n, v3(0, 0, 0.05), v3(0, 0, -SHAFT + 0.12), 0.14, 15120, 0.13); b.block(met, 0, 0.075, -SHAFT + 0.16, 0.18, 0.04, 0.2, mc, 'x', 0.1); b.beam(met, v3(-0.3, 0, 0), v3(0.3, 0, 0), 0.06, 0.06, mc, { bevel: 0.2 });
    } },
    { name: 'welle', at: v3(P.x, P.y + 0.1, P.z - SHAFT), move: (o, t) => { o.rotation.x = -(t / STEP) * TAU; }, build: (k) => {
      const [met, mc] = fitting(k, n), wx = -0.95 - T * 0.03; k.b.beam(k.x.m.wood, v3(wx - 0.1, 0, 0), v3(0.44, 0, 0), 0.12, 0.12, shade(0xc99a62, 4), { bevel: 0.25 });
      for (const h of HITS) { const a = (h / STEP) * TAU + Math.PI * 0.5; k.b.within(frame(v3(0, 0, 0), 0, a), () => { k.b.block(met, 0, 0.12, 0, 0.13, 0.14, 0.09, mc, 'y', 0.2); }); }
      k.b.within(frame(v3(wx, 0, 0)), () => flywheel(k, n, 0.5 + T * 0.05, 0.1, T > 3 ? 8 : 6, 15140, -1));
    } },
    // Schleifwalze: dreht sich um eine Achse quer zum Band und senkt sich zwischen ihren Führungen
    { name: 'walze', at: v3(station(T, 2), Y + 0.085 + GR, Z), move: (o, t) => { o.position.y = LIFT * roller(t); o.rotation.z = -t * 3.4; }, build: (k) => {
      const { b, far } = k, [met, mc] = fitting(k, n), w = bt.w - 0.02; b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(k.t.m.stone, [[0.001, -w / 2], [GR - 0.02, -w / 2], [GR, -w / 2 + 0.02], [GR, w / 2 - 0.02], [GR - 0.02, w / 2], [0.001, w / 2]], far ? 18 : 36, (e, i) => shade(0xd8b98c, 15150 + Math.floor(e * 3) + i, 0.09)); for (const s of [-1, 1]) b.lathe(met, s > 0 ? [[0.14, w / 2], [0.12, w / 2 + 0.03], [0.001, w / 2 + 0.03]] : [[0.001, -w / 2 - 0.03], [0.12, -w / 2 - 0.03], [0.14, -w / 2]], far ? 12 : 16, () => mc); b.lathe(met, [[0.035, -w / 2 - 0.32], [0.035, w / 2 + 0.32]], far ? 9 : 10, () => mc); });
      for (const s of [-1, 1]) if (!far) for (let i = 0; i < 4; i++) b.within(frame(v3(0, 0, s * (w / 2)), 0, 0, (i * Math.PI) / 2), () => b.block(met, 0, GR * 0.5, s * 0.008, 0.05, GR * 0.6, 0.02, mc, 'y', 0.1));
      b.within(frame(v3(0, 0, -w / 2 - 0.3), Math.PI / 2), () => flywheel(k, n, 0.22, 0.06, 4, 15160));
    } },
  ];
}

// ── Festes ──────────────────────────────────────────

function machine(k: Kits, T: number) {
  const { b, t, x, far } = k, n = style(T), bt = belt(T), P = pivot(T), { mat, c } = stoneOf(k, n), [met, mc] = fitting(k, n), q0 = q(T), C = chute(T);
  beltFrame(k, n, bt, 15200, T > 3 ? 3 : 2);
  // Amboss unter dem Band: Hier trifft der Hammer auf
  { const X = station(T, 1); b.slab(mat, X - 0.27, X + 0.27, Y - 0.32, Y - 0.032, Z - bt.w / 2 + 0.01, Z + bt.w / 2 - 0.01, c(3), { bev: 0.02, under: true }); b.slab(mat, X - 0.22, X + 0.22, 0, Y - 0.46, Z - bt.w / 2 + 0.02, Z + bt.w / 2 - 0.02, c(4), { bev: 0.04 }); }
  // Bock der Hämmer und der Welle
  for (const s of [-1, 1]) { const X = P.x + s * 0.36; post(k, n, X, P.z, P.y + 0.28, 15210 + s); b.block(met, X - s * 0.06, P.y, P.z, 0.05, 0.16, 0.16, mc, 'y', 0.1); post(k, n, X, P.z - SHAFT, P.y + 0.34, 15214 + s); b.block(met, X - s * 0.06, P.y + 0.1, P.z - SHAFT, 0.05, 0.18, 0.18, mc, 'y', 0.1); bar(k, n, v3(X, 0.55, P.z), v3(X, 0.55, P.z - SHAFT), 0.09, 15218 + s); bar(k, n, v3(X, P.y + 0.26, P.z - SHAFT), v3(X, P.y + 0.2, P.z), 0.08, 15220 + s); }
  bar(k, n, v3(P.x - 0.6, P.y + 0.4, P.z), v3(P.x + 0.6, P.y + 0.4, P.z), 0.14, 15224); if (n === 3) B.horns(b, k.a.bronze, v3(P.x, P.y + 0.47, P.z), 0.45);
  // Führungen der Schleifwalze, Querbalken mit Gewicht, Wassernapf
  { const X = station(T, 2), w = bt.w - 0.02, top = Y + GR * 2 + LIFT + 0.42; for (const s of [-1, 1]) { const Zs = Z + s * (w / 2 + 0.2); for (const e of [-1, 1]) { b.slab(mat, X + e * 0.11 - 0.09, X + e * 0.11 + 0.09, 0, 0.18, Zs - 0.1, Zs + 0.1, c(e + s), { bev: 0.03 }); b.block(x.m.wood, X + e * 0.105, top / 2 + 0.08, Zs, 0.09, top - 0.18, 0.1, timber(n, e + s), 'y', 0.1); } b.block(met, X, top, Zs, 0.36, 0.09, 0.14, mc, 'x', 0.1); } b.block(x.m.wood, X, top + 0.1, Z, 0.16, 0.13, w + 0.72, timber(n, 8), 'z', 0.1); if (n > 3) for (const s of [-1, 1]) b.blob(k.a.m.gold, v3(X, top + 0.1, Z + s * (w / 2 + 0.4)), 0.075, 0.09, 0.075, new THREE.Color(0xf0c050), 1, 1, 0, 10, 6); }
  // Vorrat mit Klappe und Rutsche
  { const hx = C.a.x - 0.36, w = bt.w * 0.5 + 0.12, top = C.a.y + 0.42, rot = Math.atan2(C.a.y - C.b.y, C.b.x - C.a.x), lane = 0.15;
    for (const [i, z] of lanes(T).entries()) for (const s of [-1, 0, 1]) bar(k, n, v3(C.a.x - 0.25, C.a.y - (s ? 0 : 0.045), z + s * (lane + 0.04)).add(v3(0, 0.25 * Math.tan(rot), 0)), v3(C.b.x + 0.02, C.b.y - (s ? 0 : 0.045), z + s * (lane + 0.04)), s ? 0.05 : 0.3, 15230 + i * 3 + s, s ? 0.12 : 0.05);
    { const X = lerp(C.a.x, C.b.x, 0.62), y = lerp(C.a.y, C.b.y, 0.62) - 0.1; for (const s of [-1, 1]) post(k, n, X, Z + s * (bt.w / 2 + 0.06), y, 15240 + s, 0.1, false); bar(k, n, v3(X, y, Z - bt.w / 2 - 0.12), v3(X, y, Z + bt.w / 2 + 0.12), 0.09, 15244); }
    b.slab(mat, hx - 0.4, hx + 0.4, 0, C.a.y - 0.32, Z - w, Z + w, c(9), { bev: 0.03 }); b.slab(mat, hx - 0.46, hx + 0.46, 0, 0.24, Z - w - 0.06, Z + w + 0.06, c(10), { bev: 0.04 });
    const wall = (x0: number, x1: number, z0: number, z1: number, y0: number, s: number) => b.slab(x.m.wood, x0, x1, y0, top, z0, z1, timber(n, s), { bev: 0.015, under: true });
    wall(hx - 0.46, hx + 0.46, Z - w - 0.06, Z - w, C.a.y - 0.34, 1); wall(hx - 0.46, hx + 0.46, Z + w, Z + w + 0.06, C.a.y - 0.34, 2); wall(hx - 0.46, hx - 0.4, Z - w, Z + w, C.a.y - 0.34, 3); wall(hx + 0.4, hx + 0.46, Z - w, Z + w, C.a.y + 0.33, 4);
    for (const s of [-1, 1]) for (const e of [-1, 1]) b.block(met, hx + s * 0.44, (top + C.a.y) / 2 - 0.15, Z + e * (w + 0.045), 0.08, top - C.a.y + 0.38, 0.05, mc, 'y', 0.05);
    b.quad(k.t.m.stone, v3(hx - 0.4, top - 0.14, Z + w), v3(hx + 0.4, top - 0.14, Z + w), v3(hx + 0.4, top - 0.14, Z - w), v3(hx - 0.4, top - 0.14, Z - w), new THREE.Color(0xcfc0a4), 1);
    const m = far ? 6 : 10 + T * 5; for (let i = 0; i < m; i++) { const h = hash01(i + 1501), g = hash01(i + 1502); nodule(t, frame(v3(hx + (h - 0.5) * 0.52, top - 0.08 + 0.16 * hash01(i) * (1 - Math.abs(h - 0.5)), Z + (g - 0.5) * (w * 2 - 0.26)), i, i * 1.3), 0.1 + 0.05 * hash01(i + 7), 15250 + i); } }
  // Kasten mit fertigen Spitzen
  { const o = box(T), w = 0.06, X0 = o.x - o.half, X1 = o.x + o.half; for (let j = 0; j < 2; j++) { const y0 = 0.05 + j * 0.23, y1 = y0 + 0.22; for (const s of [-1, 1]) { b.slab(x.m.wood, X0 - w, X1 + w, y0, y1, Z + s * (o.d + w / 2) - w / 2, Z + s * (o.d + w / 2) + w / 2, shade(0xd8ab74, j * 3 + s), { bev: 0.01, under: true }); const X = s > 0 ? X1 : X0 - w; b.slab(x.m.wood, X, X + w, y0, y1, Z - o.d, Z + o.d, shade(0xd8ab74, j * 5 + s), { bev: 0.01, under: true }); } }
    for (const sx of [X0 - w / 2, X1 + w / 2]) for (const s of [-1, 1]) b.block(met, sx, 0.27, Z + s * (o.d + w / 2), 0.1, 0.52, 0.1, mc, 'y', 0.05); b.quad(k.t.m.hide, v3(X0, 0.28, Z + o.d), v3(X1, 0.28, Z + o.d), v3(X1, 0.28, Z - o.d), v3(X0, 0.28, Z - o.d), new THREE.Color(0xa8784e), 1);
    const m = far ? 8 : Math.round(26 + q0.rows * 16); for (let i = 0; i < m; i++) { const px = X0 + 0.16 + hash01(i * 3 + 15) * (o.half * 2 - 0.32), pz = Z + (hash01(i * 3 + 16) - 0.5) * (o.d * 2 - 0.4), y = 0.3 + 0.13 * (i / m); flintPoint(t, frame(v3(px, y, pz), i * 2.4, Math.PI / 2 - 0.15 - hash01(i) * 0.3).multiply(new THREE.Matrix4().makeTranslation(0, -q0.L * 0.35, 0)), q0.L * 0.72, q0.W * 0.78, KINDS[i % 3], POINT_TONES[i % 6], 15300 + i); } }
  chips(t, far ? 30 : 150 + T * 30, (i) => { const e = hash01(i + 1530) * TAU, r = Math.pow(hash01(i + 1531), 0.6) * (0.7 + T * 0.1); return v3(station(T, 1) + Math.sin(e) * r, 0.03, Z + Math.cos(e) * r * 1.2); }, 15400, 0.036, [...POINT_TONES, ...LIME]);
}

const hallZ = (T: number) => -(q(T).R - q(T).hall.d / 2 - 0.5);
/** Speer mit Steinspitze: Schaft, Umwicklung, Spitze; Ursprung = Fuß. */
function spear(k: Kits, L: number, tint: number, seed: number) { k.b.beam(k.x.m.wood, v3(0, 0, 0), v3(0, L, 0), 0.036, 0.036, shade(0xc08a56, seed, 0.1), { bevel: 0.25 }); k.b.lathe(k.t.m.rope, [[0.026, L - 0.12], [0.034, L - 0.1], [0.034, L + 0.02], [0.02, L + 0.04]], k.far ? 6 : 8, () => new THREE.Color(0xc4512c)); flintPoint(k.t, frame(v3(0, L - 0.05, 0)), 0.34, 0.15, 'leaf', tint, seed); }
/** Offene Halle: hinten Wände voller großer Spitzen, davor Speere im Gestell. */
function hall(k: Kits, T: number) {
  const { b, x, t, far } = k, n = style(T), { hall: h } = q(T), y = FLOOR[n], D = h.d - 0.45, o: House = { ...h, seed: 15500 + T * 20, rise: n === 5 ? 1.2 : n === 4 ? 0.7 : 1.0, porch: D, blind: true, doors: [], arch: 0.84 };
  b.within(frame(v3(0, 0, hallZ(T))), () => {
    house(k, n, o); const W = h.w / 2 - 0.45, zb = h.d / 2 - D + 0.09, rows = 3, top = h.H - 0.75 - (n === 3 ? 0.55 : 0) - y, dy = top / rows;
    for (let j = 0; j < rows; j++) { const yy = y + 0.28 + j * dy, L = Math.min(0.62, dy - 0.14), N = Math.floor((W * 2) / (L * 0.72)); b.block(x.m.wood, 0, yy - 0.05, zb + 0.06, W * 2 + 0.1, 0.07, 0.2, timber(n, j), 'x', 0.1); for (let i = 0; i < N; i++) if (!far || i % 2 === 0) flintPoint(t, frame(v3(lerp(-W + L * 0.3, W - L * 0.3, i / (N - 1)), yy, zb + 0.1), 0, -0.1), L * (0.88 + 0.12 * hash01(i + j)), L * 0.5, KINDS[(i + j) % 3], POINT_TONES[(i * 2 + j) % 6], 15520 + i + j * 20, !far); }
    // Speere vorn an den Säulen vorbei: ein Gestell je Seite
    const zf = zb + 0.52; for (const s of [-1, 1]) { const c0 = s * (W * 0.62), w = W * 0.3; for (const yy of [0.3, 1.15]) b.block(x.m.wood, c0, y + yy, zf - 0.02, w * 2 + 0.2, 0.06, 0.07, timber(n, 4), 'x', 0.1); for (const e of [-1, 1]) b.block(x.m.wood, c0 + e * (w + 0.06), y + 0.6, zf - 0.02, 0.07, 1.2, 0.07, timber(n, 5), 'y', 0.1); const N = 4 + T; for (let i = 0; i < N; i++) b.within(frame(v3(c0 + lerp(-w, w, i / (N - 1)), y + 0.01, zf + 0.12), 0, -0.07), () => spear(k, Math.min(1.75, top - 0.2) + 0.1 * hash01(i), POINT_TONES[(i + T) % 6], 15560 + i)); }
  });
}
/** Die riesige Spitze: Sockel der Epoche, Fassung aus Metall, rotes Seil. Der Stein selbst bleibt Stein. */
const signAt = (T: number) => pol(-0.86, q(T).R - 1.25 - T * 0.06, 0);
function emblem(k: Kits, T: number) {
  const { b, t, far } = k, n = style(T), { big, foot, tint } = q(T), { mat, c } = stoneOf(k, n), [met, mc] = fitting(k, n), r = 0.34 + T * 0.07, s = far ? 18 : 36;
  b.within(frame(signAt(T), 0.35), () => {
    b.lathe(mat, [[r * 1.5, 0], [r * 1.5, 0.14], [r * 1.32, 0.16], [r * 1.32, 0.3], [r, 0.36], [r * 0.92, foot - 0.16], [r * 1.1, foot - 0.1], [r * 1.1, foot], [0.001, foot]], s, (e, i) => (n === 3 && i > 3 && i < 6 ? new THREE.Color(B.RED) : n === 4 && i === 6 ? new THREE.Color(A.BLUE) : c(15600 + i + Math.floor(e * 1.5))));
    b.lathe(met, [[r * 0.72, foot], [r * 0.74, foot + 0.05], [r * 0.5, foot + 0.12], [0.001, foot + 0.12]], s, () => mc);
    const f = frame(v3(0, foot + 0.05, 0)); flintPoint(t, f, big, big * 0.56, 'tanged', tint, 15610, true);
    // Fassung: Klauen aus Metall um die Schultern des Fußes, Seil darum
    const w = big * 0.56; for (const e of [-1, 1]) { b.tube(met, [v3(e * r * 0.66, foot + 0.04, 0), v3(e * (w * 0.32), foot + big * 0.1, 0), v3(e * w * 0.23, foot + big * 0.26, 0)], [0.05, 0.045, 0.02], mc, 8); b.tube(met, [v3(0, foot + 0.04, e * r * 0.66), v3(0, foot + big * 0.1, e * (w * 0.17 + 0.07)), v3(0, foot + big * 0.3, e * (w * 0.17 + 0.03))], [0.05, 0.045, 0.02], mc, 8); }
    if (!far) for (let i = 0; i < 4; i++) t.tube(t.m.rope, range(0, TAU, 16).slice(0, 16).map((a) => v3(Math.sin(a) * w * 0.23, foot + big * (0.115 + i * 0.022), Math.cos(a) * w * 0.17)), 0.026, v3(0, 1, 0), shade(0xc4512c, i, 0.06), { sides: 6, closed: true });
  });
}
/** Auslage: Stufen mit hellem Leder, darauf Spitzen in Reihen, stehend in Holzleisten. */
function stand(k: Kits, T: number) {
  const { b, t, far } = k, n = style(T), { mat, c } = stoneOf(k, n), [X, Zs, W, tiers] = q(T).stand, w = W / 2, D = 0.42;
  b.within(frame(v3(X, 0, Zs), -0.55), () => { for (let j = 0; j < tiers; j++) { const y = 0.36 + j * 0.26, z = (tiers / 2 - j - 0.5) * D, L = 0.26 + j * 0.05; b.slab(mat, -w, w, 0, y - 0.03, z - D / 2, z + D / 2 - 0.02, c(15700 + j), { bev: 0.02 }); b.slab(t.m.hide, -w + 0.05, w - 0.05, y - 0.03, y, z - D / 2 + 0.04, z + D / 2 - 0.05, new THREE.Color([0xfbeccb, 0xd98a58, 0xfbeccb][j]), { bev: 0.008 }); b.block(k.x.m.wood, 0, y + 0.025, z, W - 0.14, 0.05, 0.12, shade(0xb98d5e, j), 'x', 0.1); const N = Math.floor((W - 0.2) / (L * 0.62)); for (let i = 0; i < N; i++) if (!far || i % 2 === 0) flintPoint(t, frame(v3(lerp(-w + 0.18, w - 0.18, i / (N - 1)), y + 0.03, z), 0, -0.12), L, L * 0.54, KINDS[(j + i) % 3], POINT_TONES[(i + j * 2) % 6], 15710 + i + j * 20, !far); } });
}
/** Pechfeuer zum Einkleben der Spitzen. */
const fireAt = (T: number) => v3(q(T).R - 1.05, 0, -0.35 - T * 0.05), FR = 0.3;

const PIERS = (T: number) => { const { R } = q(T), r = R - 0.42, xc = 0.35; return [-1, 1].map((e) => { const x = xc + e * 1.0; return v3(x, 0, Math.sqrt(r * r - x * x) - 0.05); }); };
const LAMPS = (T: number) => { const E = PIERS(T); return [v3(E[0].x - 0.32, 0, E[0].z - 1.2), v3(-(q(T).R - 0.75), 0, -1.0 - T * 0.1)]; };

const build = (T: number) => (k: Kits) => {
  const n = style(T), q0 = q(T), { R } = q0, rim = rimOf(R, 1501), pale = new THREE.Color(0xe6d6b8), X1 = station(T, 1), bt = belt(T), F = fireAt(T), S = signAt(T), E = PIERS(T);
  yard(k.t, R, rim, (px, pz, c) => { c.lerp(pale, 0.55 * (1 - smoothstep(Math.hypot(px - X1, pz - Z), 0.7, 2))); return 1.16; });
  hall(k, T); machine(k, T); emblem(k, T); stand(k, T); hearth(k, n, F, FR, 15800);
  // Pechtopf am Dreibein
  { const [met, mc] = fitting(k, n), y = HEARTH_Y[n] + 0.42; for (let i = 0; i < 3; i++) k.b.beam(met, pol((i / 3) * TAU + 0.5, FR * 1.95, 0).add(F), pol((i / 3) * TAU + 0.5, 0.03, y + 0.75).add(F), 0.035, 0.035, mc, { bevel: 0.2 }); k.b.beam(met, F.clone().setY(y + 0.75), F.clone().setY(y + 0.24), 0.018, 0.018, mc, { bevel: 0 }); k.b.within(frame(F.clone().setY(y)), () => { k.b.lathe(met, [[0.001, -0.08], [0.12, -0.06], [0.17, 0.04], [0.15, 0.15], [0.17, 0.17], [0.13, 0.17], [0.12, 0.13]], k.far ? 12 : 20, () => mc); k.b.lathe(k.t.m.stone, [[0.135, 0.13], [0.001, 0.135]], k.far ? 12 : 16, () => new THREE.Color(0x3a2c26)); k.b.tube(met, [v3(-0.16, 0.15, 0), v3(0, 0.25, 0), v3(0.16, 0.15, 0)], [0.012], mc, 5); }); }
  rubble(k.t, v3(chute(T).a.x - 0.2, 0, Z + bt.w / 2 + 1.0), 0.5 + T * 0.04, 0.42 + T * 0.04, k.far ? 24 : 40, 15810, [0xe9d8b4, 0xc58a64, 0xb9b8b0, 0xdcc698, 0x9fa9a2]);
  way(k, n, E[0].x + 0.27, E[1].x - 0.27, Z + bt.w / 2 + 1.12, E[0].z + 0.12, 15820); way(k, n, X1 - 0.3, station(T, 3) + 0.2, Z + bt.w / 2 + 0.36, Z + bt.w / 2 + 1.1, 15830);
  E.forEach((p, i) => pier(k, n, p, 1.1 + T * 0.12, 0.36 + T * 0.03, 15840 + i)); LAMPS(T).forEach((p, i) => light(k, n, p, 15850 + i));
  dressYard(k.t, R, rim, 45, 55, (px, pz) => Math.hypot(px, pz) < R - 0.1 && pz > hallZ(T) + q0.hall.d / 2 + 0.3 && !(Math.abs(pz - Z) < bt.w / 2 + 1.2 && Math.abs(px) < R - 0.9) && !(Math.abs(px - 0.35) < 1.1 && pz > 0) && Math.hypot(px - S.x, pz - S.z) > 1 + T * 0.1 && Math.hypot(px - F.x, pz - F.z) > 0.8 && Math.hypot(px - q0.stand[0], pz - q0.stand[1]) > q0.stand[2] / 2 + 0.3);
};

/** Latten des Bands und Splitter der drei Schläge. */
function live(T: number, g: THREE.Group, mats: { wood: THREE.Material; stone: THREE.Material }, anims: Anim[]) {
  const bt = belt(T), loop = beltLoop(bt), N = Math.round(loop / 0.13), eu = new THREE.Euler(), zs = lanes(T), hit = v3(station(T, 1), Y + 0.12, Z);
  const slats = swarm(g, N, (b) => b.block(mats.wood, 0, -0.012, 0, 0.1, 0.024, bt.w, new THREE.Color(0xe0b47c), 'z', 0.15)), M = 30, bits = swarm(g, M * zs.length, (b) => b.tri(mats.stone, v3(-0.045, -0.02, 0), v3(0.045, -0.012, 0), v3(0.008, 0.05, 0.01), new THREE.Color(0x77736e)));
  const step = (t: number) => {
    const s = (Math.floor(t / STEP) + feed(t)) * q(T).p; for (let i = 0; i < N; i++) { const { p, rz } = beltAt(bt, s + (i / N) * loop); eu.set(0, 0, rz); slats.put(i, p, eu); } slats.done();
    const now = u(t); let h = -1; for (const e of HITS) if (now >= e) h = e;
    zs.forEach((z, j) => { for (let i = 0; i < M; i++) { const id = j * M + i, a = now - h, r = hash01(i * 7 + h * 3 + j), w = hash01(i * 11 + h * 5 + j) * TAU, v = 0.7 + r * 1.3, vy = 1.2 + hash01(i * 13 + h) * 1.9, y = hit.y + vy * a - 4.9 * a * a, land = (vy + Math.sqrt(vy * vy + 19.6 * (hit.y - 0.04))) / 9.8, e = Math.min(a, land), fade = 1 - smoothstep(a, 1.2, 1.55); if (h < 0 || a > 1.55) { bits.hide(id); continue; } eu.set(e * 9 + i, e * 7 + w, 0); bits.put(id, v3(hit.x + Math.cos(w) * v * e, Math.max(0.04, y), z + Math.sin(w) * v * e), eu, fade * (0.6 + r * 0.9)); } }); bits.done();
  };
  step(0); anims.push(step);
}

// ── Stufen ──────────────────────────────────────────

const stage = (T: number, colors: [number, number]): StageSpec => {
  const n = style(T), E = PIERS(T), F = fireAt(T), bt = belt(T), front = Z + bt.w / 2 + 0.72, x2 = station(T, 2) + 0.02, fire = openFire(F.clone().setY(HEARTH_Y[n] + 0.04), FR * 0.8, 0.5, { light: 5, seed: 15900, sparks: false });
  return {
    key: `spitzenmacher-${T}`, distance: 36 + T * 4, build: build(T), moving: moving(T), fires: LAMPS(T).map((p) => lightFire(n, p)),
    flags: E.map((p, i) => ({ at: besidePier(p, 0.36 + T * 0.03, i ? 1 : -1), top: 2.3 + T * 0.25, len: 0.85, h: 0.44, dir: (i ? 1 : -1) as 1 | -1, color: colors[i] })),
    work: [
      { at: [x2, front], face: Math.PI, job: 'zieht an der Schleifwalze die Schneiden aus', path: [[0.35, E[0].z], [0.35, front + 0.5], [x2, front]] },
      { at: [station(T, 0) + 0.25, front], face: Math.PI, job: 'dreht die Knolle unter dem Hammer zurecht', path: [[0.35, E[0].z], [0.35, front + 0.5], [station(T, 0) + 0.25, front]] },
    ],
    effects: (g, day, anims, kit) => {
      const M = A.antikMaterials(kit, day); live(T, g, { wood: M.wood, stone: M.marble }, anims); fire(g, day, anims);
      for (const [j, z] of lanes(T).entries()) sparks(g, anims, { n: 34, at: v3(station(T, 2) - 0.03, Y + 0.1, z), dir: v3(-1, 0.28, 0.35), spread: 0.35, speed: 2.4, life: 0.5, seed: 15910 + j * 50, size: 0.013, age: (t, h) => { const s = u(t) - 2.5 - h * 0.5; return s < 0 || u(t) > 5.9 ? -1 : cycle(s, 0.5); } });
      addSoftSmoke(g, day, anims, F.clone().setY(HEARTH_Y[n] + 0.75), { opacity: 0.4, size: 0.6 + T * 0.04, height: 2.2 });
    },
  };
};

export const SPITZENMACHER_STUFEN: Stages = { 2: stage(2, [B.RED, B.OCHRE]), 3: stage(3, [A.RED, A.BLUE]), 4: stage(4, [0xb5392f, 0xe0a53c]), 5: stage(5, [REN_BLUE, 0xb5392f]) };
