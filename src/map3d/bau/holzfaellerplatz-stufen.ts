// Holzfällerplatz, Ausbaustufen 2–6 (r_lumber). Immer dasselbe Bild: hinten die Eiche mit der Kerbe und dem Specht, in der Mitte der Kran mit dem Stamm, links Haus und Feuer,
// vorn links der gefällte Stamm, dazwischen Spaltplatz und Hackklotz, rechts die Holzhalle.
// Der Ablauf ist geschlossen: Ein Stamm rutscht vom Rutschenhaus am Waldrand durch die Holzrutsche herab, der Kran hebt ihn auf den Wagen, der Wagen fährt ihn in die Halle
// (die Torflügel gehen vorher auf) und kommt leer zurück. Der Platz wächst mit: 2 Lehm und Stroh, 3 bemalte Häuser, 4 Marmorhallen, 5 Burghäuser, 6 Palazzi. Meter, Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import * as B from './bronze';
import { tool } from './esse';
import { cycle, track } from './fliessen';
import { FLOOR, house, light, lightFire, pier, roundPlaza, way, type House } from './haus-stufen';
import { chips, chopping, cleaving, felled, oak, woodpecker } from './holzfaellerplatz';
import { hash01 } from './kit';
import { club } from './krieger';
import { hearth, HEARTH_Y, stoneOf } from './krieger-stufen';
import { bedOf, drayWheel, logRack, splitRack, trunkDisc } from './lager-stufen';
import { sled } from './lager';
import { BLUE_LEAF, bush, fern, fir, forestFloor, HAZEL_LEAF, LEAF, leafTree, mushrooms, stump } from './natur';
import { BLUE as REN_BLUE, GOLD as REN_GOLD } from './renaissance';
import { CART, flatCart } from './stahl';
import { CRANE_REACH, craneFoot, craneHook, craneParts, placed, type CraneMove } from './steinlager-stufen';
import { openFire, type Kits, type Stages, type StageSpec } from './stufen';
import { frame, pol, range, shade, soft, v3, type V } from './teile';
import { bark, boulder, dressYard, peeled, ROPE, seat, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

/** Maße je Stufe: Hof, Kran (Maßstab), Stamm im Ablauf, Eiche. Der Platz auf der Karte wächst mit (`grow` in `src/data/map.ts`). */
const Q = [
  { R: 10.6, crane: 1.5, L: 2.3, r: 0.25, oak: 1.05 },
  { R: 11.3, crane: 1.55, L: 2.5, r: 0.27, oak: 1.13 },
  { R: 12.0, crane: 1.65, L: 2.8, r: 0.29, oak: 1.21 },
  { R: 12.7, crane: 1.75, L: 3.0, r: 0.31, oak: 1.29 },
  { R: 13.35, crane: 1.85, L: 3.2, r: 0.33, oak: 1.37 },
];
const q = (n: number) => Q[n - 2];
/** Kran, Aufnahme (Fuß der Rutsche, rechts) und Abgabe (Wagen, vorn). */
const K = v3(1.2, 0, -0.9), CART_K = 1.1;
const reach = (n: number) => CRANE_REACH * q(n).crane, PICK = (n: number) => v3(K.x + reach(n), 0, K.z), DROP = (n: number) => v3(K.x, 0, K.z + reach(n));
const bedTop = (n: number) => bedOf(n) * CART_K + 0.01, OAK = (n: number) => v3(-2.7, 0, -q(n).R + 3.5 * q(n).oak + 0.9);
interface Place { x: number; z: number; ry: number; o: House }
const HALL_O: House[] = [
  { w: 6.4, d: 3.4, H: 2.7, bays: 3, seed: 5100 }, { w: 7.4, d: 3.6, H: 3.7, up: 1.7, bays: 3, seed: 5200 }, { w: 8.2, d: 3.9, H: 3.9, rise: 1.0, bays: 3, seed: 5300 },
  { w: 9.0, d: 4.1, H: 3.5, up: 2.1, bays: 3, seed: 5400 }, { w: 9.6, d: 4.3, H: 3.4, up: 2.5, bays: 3, seed: 5500 },
];
/** Holzhalle rechts, das Tor genau in der Bahn des Wagens; Haus der Holzfäller links. */
const HALL = (n: number): Place => { const { R } = q(n), z = DROP(n).z, o = HALL_O[n - 2]; return { x: Math.sqrt(R * R - (o.w / 2 + z) ** 2) - 0.45 - o.d / 2, z, ry: -Math.PI / 2, o: { ...o, porch: o.d - 0.16, blind: true } }; };
/** Rückt die Fahnenmasten je Stufe (2–6) frei neben Haus und Ware: [links, rechts] in x, z. */
const MAST = [[[0.42, 0.42], [-0.14, -0.14]], [[0.08, 0.18], [-0.14, -0.14]], [[0, 0], [-0.14, -0.14]], [[0, 0], [-0.11, -0.28]], [[0, 0], [-0.28, -0.28]]];
const LODGE: Place[] = [
  { x: -7.3, z: -1.0, ry: 1.36, o: { w: 6.0, d: 3.4, H: 2.4, bays: 4, porch: 1.5, seed: 5600 } }, { x: -7.75, z: -0.9, ry: 1.45, o: { w: 7.4, d: 3.6, H: 3.5, up: 2.0, bays: 5, porch: 1.5, seed: 5700 } },
  { x: -8.3, z: -0.8, ry: Math.PI / 2, o: { w: 8.4, d: 3.9, H: 4.4, rise: 1.05, bays: 6, porch: 1.6, seed: 5800 } }, { x: -8.7, z: -0.7, ry: Math.PI / 2, o: { w: 9.2, d: 4.0, H: 3.3, up: 2.5, bays: 5, porch: 1.6, seed: 5900 } },
  { x: -9.1, z: -0.6, ry: Math.PI / 2, o: { w: 9.8, d: 4.1, H: 3.3, up: 2.8, bays: 5, porch: 1.6, seed: 6000 } },
];
const FIRE = v3(-3.4, 0, 2.8), LANE = K.x, PIERS = (n: number) => [-1, 1].map((s) => v3(LANE + s * 2.0, 0, q(n).R - 1.3)), LAMPS = (n: number) => [-1, 1].map((s) => v3(LANE + s * 1.6, 0, q(n).R - 3.2));
const at = (k: Kits, p: Place, fn: () => void) => k.b.within(frame(v3(p.x, 0, p.z), p.ry), fn);

// ── Ablauf ──────────────────────────────────────────

const T = 45, turnAt = (t: number) => track(cycle(t, T), [[12.5, Math.PI / 2], [18.5, 0], [26, 0], [32, Math.PI / 2]]);
const liftAt = (t: number) => track(cycle(t, T), [[6, 1], [8.6, 0], [9.6, 0], [13, 1], [18, 1], [22, 0], [23, 0], [25, 1]]);
/** Wagen: 0 = unter dem Kran, 1 = in der Halle. Torflügel und Schütz: 0 = zu, 1 = offen. */
const driveAt = (t: number) => track(cycle(t, T), [[25.4, 0], [30.6, 1], [36.6, 1], [41.6, 0]]);
const gateAt = (t: number) => track(cycle(t, T), [[23.4, 0], [25.4, 1], [31, 1], [32.8, 0], [34.8, 0], [36.6, 1], [42, 1], [43.8, 0]]);
const shutterAt = (t: number) => track(cycle(t, T), [[0.6, 0], [2, 1], [7, 1], [8.4, 0]]);
/** Kranhaken: Die Zangen fassen den Stamm knapp unter der Oberseite. */
const HANG = 1.55;
const crane = (n: number): CraneMove => ({ lift: liftAt, turn: turnAt, low: (bedTop(n) + 2 * q(n).r + HANG) / q(n).crane, load: tongs(n) });
const tongs = (n: number) => ({ b, t, M, a, far }: Kits) => {
  const s = 1 / q(n).crane, { L, r } = q(n), met = n < 3 ? t.m.wood : n === 3 ? a.bronze.bronze : M.m.iron, c = new THREE.Color(n < 3 ? 0x9a6f45 : n === 3 ? B.BRONZE : 0x7a7f85);
  b.within(new THREE.Matrix4().makeScale(s, s, s), () => {
    for (const e of [-1, 1]) {
      const p = v3(e * L * 0.28, -HANG + 0.42, 0); b.tube(t.m.rope, [v3(0, 0, 0), p], [far ? 0.045 : 0.03], new THREE.Color(ROPE), 6);
      for (const z of [-1, 1]) { b.beam(met, p, v3(p.x, -HANG - r * 0.75, z * (r + 0.05)), 0.055, 0.055, c, { bevel: 0.2 }); b.beam(met, v3(p.x, -HANG - r * 0.72, z * (r + 0.07)), v3(p.x, -HANG - r * 0.95, z * (r - 0.04)), 0.05, 0.05, c, { bevel: 0.1, w1: 0.02 }); }
    }
    b.blob(met, v3(0, 0, 0), 0.08, 0.08, 0.08, c, 1, 1, 0, far ? 6 : 10, far ? 4 : 7);
  });
};

/** Holzrutsche: `dist` = Strecke vor dem Fuß; unten eben, dann ein Bogen, dann gleichmäßig steil. Höhe der Sohle. */
const SLOPE = 0.52, foot = (n: number) => PICK(n).z + q(n).L / 2 + 0.12;
function sole(n: number, z: number): number { const d = Math.max(0, foot(n) - z - q(n).L - 0.35), c = 1.3; return bedTop(n) + (d < c ? (SLOPE * d * d) / (2 * c) : SLOPE * (d - c / 2)); }
/** Rutschenhaus am Waldrand: Mitte, Tiefe, Höhe des Bodens. */
const HEAD = (n: number) => { const x = PICK(n).x, { R, L } = q(n), d = L + 0.75, back = -Math.sqrt(R * R - (x + 1.65) ** 2) + 0.45, z = back + d / 2, y = sole(n, z + d / 2) - 0.05; return { x, z, d, y, base: y - FLOOR[n], start: back + 0.35 + L / 2 }; };
const HEAD_O = (n: number): House => ({ w: 2.7, d: HEAD(n).d, H: [0, 0, 2.0, 2.85, 2.7, 2.4, 2.4][n], rise: [0, 0, 1.5, 0, 0.75, 1.3, 1.1][n], bays: 1, porch: HEAD(n).d - 0.16, blind: true, doors: [], seed: 6100 + n * 40 });
/** Fahrbahn des Wagens: eben, vor dem Tor eine Rampe auf den Hallenboden. */
const front = (n: number) => HALL(n).x - HALL(n).o.d / 2, RAMP = 1.7;
const ground = (n: number, x: number) => FLOOR[n] * THREE.MathUtils.clamp((x - front(n) + RAMP) / RAMP, 0, 1);
const cartX = (n: number, t: number) => lerp(DROP(n).x, HALL(n).x + 0.05, driveAt(t));
/** Ort und Lage des Stamms: Mitte, Drehung um Y, Neigung. */
function logPose(n: number, time: number): { p: V; yaw: number; pitch: number } {
  const t = cycle(time, T), { r, L, crane: s } = q(n), H = HEAD(n), A0 = PICK(n);
  if (t < 9 || t >= 34) {
    const k = t >= 34 ? 0 : Math.pow(THREE.MathUtils.clamp((t - 2) / 3, 0, 1), 1.9), z = lerp(H.start, A0.z, k) - (t < 34 && t > 5 && t < 5.7 ? 0.07 * Math.sin(((t - 5) / 0.7) * Math.PI) : 0), z0 = z - L * 0.42, z1 = z + L * 0.42;
    const y0 = Math.min(sole(n, z0), H.y + 0.05), y1 = Math.min(sole(n, z1), H.y + 0.05); return { p: v3(A0.x, (y0 + y1) / 2 + r + 0.01, z), yaw: Math.PI / 2, pitch: Math.atan2(y0 - y1, z1 - z0) };
  }
  if (t < 22.5) { const h = craneHook(n, crane(n), t).multiplyScalar(s).add(K); return { p: h.setY(h.y - HANG - r), yaw: turnAt(t), pitch: 0 }; }
  const x = cartX(n, t); return { p: v3(x, bedTop(n) + (ground(n, x - 0.66) + ground(n, x + 0.66)) / 2 + r, DROP(n).z), yaw: 0, pitch: Math.atan2(ground(n, x + 0.66) - ground(n, x - 0.66), 1.32) };
}

type Part = NonNullable<StageSpec['moving']>[number];
function moving(n: number): Part[] {
  const { L, r } = q(n), B0 = DROP(n), H = HALL(n), hd = HEAD(n), rest = v3(B0.x, bedTop(n) + r, B0.z), ax = CART.axle * CART_K, wr = CART.r * CART_K, bw = H.o.w / 3, gate = GATE(n, bw);
  const cart = (o: THREE.Object3D, t: number) => { const x = cartX(n, t), a = ground(n, x - ax), b = ground(n, x + ax); o.position.set(0, (a + b) / 2, x - B0.x); o.rotation.x = -Math.atan2(b - a, 2 * ax); };
  const parts: Part[] = [
    ...placed(craneParts(n, crane(n)), K, q(n).crane),
    { name: 'stamm', at: rest, build: ({ t, far }) => t.log(v3(-L / 2, 0, 0), v3(L / 2, 0, 0), r, r * 0.94, { tint: bark(6200), seed: 6200, seg: 18, rings: far ? 1 : 7, knots: 3, bend: 0.008 }), move: (o, t) => { const g = logPose(n, t); o.position.copy(g.p).sub(rest); o.rotation.order = 'YZX'; o.rotation.set(0, g.yaw, g.pitch); } },
    { name: 'wagen', at: B0, ry: Math.PI / 2, move: cart, build: (k) => k.b.within(new THREE.Matrix4().makeScale(CART_K, CART_K, CART_K), () => {
      if (n === 2) { sled(k.t, frame(v3(0, 0, -0.05))); return; }
      flatCart(k.M, 6210); for (const z of [-0.55, 0.55]) for (const s of [-1, 1]) k.b.block(k.x.m.wood, s * 0.36, CART.bed + 0.09, z, 0.12, 0.18, 0.16, shade(0xa87a4c, z + s), 'y', 0.2);
    }) },
    { name: 'schuetz', at: v3(hd.x, hd.y + 0.03, hd.z + hd.d / 2 + 0.17), move: (o, t) => { o.position.y = 1.0 * shutterAt(t); }, build: (k) => { const N = k.far ? 1 : 5; for (let i = 0; i < N; i++) k.b.block(k.x.m.wood, 0, ((i + 0.5) * 0.85) / N, 0, 1.0, 0.85 / N - 0.012, 0.06, shade(0xc79a62, i), 'x', 0.1); for (const s of [-1, 1]) k.b.block(k.x.m.wood, s * 0.3, 0.42, 0.045, 0.09, 0.8, 0.03, shade(0x8a6340, s), 'y', 0.1); } },
  ];
  if (n > 2) for (const [i, s] of [-1, 1].entries()) parts.push({ name: `achse${i}`, at: v3(B0.x + s * ax, wr, B0.z), ry: Math.PI / 2, move: (o, t) => { const x = cartX(n, t); o.position.set(0, ground(n, x + s * ax), x - B0.x); o.rotation.x = (x - B0.x) / wr; }, build: (k) => { for (const e of [-1, 1]) k.b.within(frame(v3(e * (CART.w / 2 + 0.06) * CART_K, 0, 0)).multiply(new THREE.Matrix4().makeScale(CART_K, CART_K, CART_K)), () => drayWheel(k, n, 6220 + i)); } });
  for (const [i, s] of [-1, 1].entries()) parts.push({ name: `tor${i}`, at: v3(H.x - H.o.d / 2 - gate.z, FLOOR[n], H.z + s * gate.w), ry: -Math.PI / 2, move: (o, t) => { o.rotation.y = s * 1.75 * gateAt(t); }, build: (k) => B.plankDoor(k.b, n === 3 ? k.a.bronze : { ...k.a.bronze, bronze: n > 3 ? k.M.m.iron : k.x.m.wood }, v3(0, 0, 0), s > 0 ? Math.PI : 0, gate.w - 0.01, gate.h, [0, 0, 0xb98452, B.BLUE, A.BLUE, 0x8f4a34, 0x3f6a9e][n], 6230 + i) });
  parts.push({ name: 'specht', at: v3(0, 3.35, 0).add(pol(0.12, 0.6, 0)).add(v3(0.06, 0, 0)).multiplyScalar(q(n).oak).add(OAK(n)), ry: 0.12, build: (k) => k.b.within(new THREE.Matrix4().makeScale(1.25, 1.25, 1.25), () => woodpecker(k.t)), move: (o, t) => { const k = smoothstep(Math.sin(t * 0.9), 0.35, 0.5); o.rotation.set(-0.16 * k * Math.abs(Math.sin(t * 28)) + 0.1, 0.22 * (1 - k) * Math.sin(t * 1.7), 0); } });
  return parts;
}
/** Tor der Halle: halbe Breite, Höhe, Abstand der Flügel vor der Wand. Zwischen Pfosten und Säulen sitzt es darin, vor den Bögen davor. */
const GATE = (n: number, bw: number) => { const o = HALL_O[n - 2]; return n === 2 ? { w: bw / 2 - 0.13, h: 2.15, z: 0.04 } : n === 3 ? { w: bw / 2 - 0.2, h: o.H - 1.14 - FLOOR[3], z: -0.12 } : n === 4 ? { w: bw / 2 - 0.24, h: 2.75, z: -0.2 } : n === 5 ? { w: 0.94, h: 2.78, z: 0.09 } : { w: 0.94, h: 2.5, z: 0.12 }; };

// ── Gebäude ─────────────────────────────────────────

function hall(k: Kits, n: number) {
  const P = HALL(n), { o } = P, { b, x, far } = k, { mat, c } = stoneOf(k, n), y = FLOOR[n], bw = o.w / 3, g = GATE(n, bw), top = [0, 0, o.H - 0.25, o.H - 1.15, o.H - 0.35, 2.5, 2.35][n], z0 = -o.d / 2 + 0.25, z1 = o.d / 2 - [0, 0, 0.3, 0.55, 0.6, 0.6, 0.6][n];
  at(k, P, () => {
    house(k, n, o);
    // Links und rechts vom Tor liegt das Holz bis unter die Decke; dazwischen halten Bohlen die Gasse frei
    for (const s of [-1, 1]) {
      const inner = Math.max(g.w + 0.12, bw / 2), a = s > 0 ? inner : -o.w / 2 + 0.36, e = s > 0 ? o.w / 2 - 0.36 : -inner; logRack(k, { x0: a, x1: e, y, h: top - y, z0, z1 }, far ? 0.26 : 0.17 + (n % 2) * 0.02, 6300 + s * 50, 0.6, 1);
      for (const z of [z0 + 0.3, 0, z1 - 0.25]) b.block(x.m.wood, s * (inner - 0.06), y + (top - y) / 2, z, 0.1, top - y, 0.12, shade(0xa87a4c, z * 9 + s), 'y', 0.1);
    }
    // Sturz über den Torflügeln, wo die Öffnung höher ist als das Tor
    if (n === 4) b.block(x.m.wood, 0, (y + g.h + 0.04 + o.H) / 2, o.d / 2 - 0.2, g.w * 2, o.H - y - g.h - 0.06, 0.08, shade(0xb98d5e, 4), 'x', 0.05);
    if (n === 2) b.block(x.m.wood, 0, y + g.h + 0.1, o.d / 2 + 0.02, bw, 0.14, 0.14, shade(0xc79a62, 4), 'x', 0.15);
    // Rampe
    const Z = o.d / 2 + (n === 2 ? 0.1 : 0), W = 1.15, z2 = o.d / 2 + RAMP, mm = n === 2 ? x.m.daub : mat, tint = n === 2 ? new THREE.Color(0xd9b07c) : c(9); b.quad(mm, v3(-W, 0.02, z2), v3(W, 0.02, z2), v3(W, y + 0.012, Z - 0.2), v3(-W, y + 0.012, Z - 0.2), tint, 1.4);
    for (const s of [-1, 1]) { const p = [v3(s * W, 0, z2), v3(s * W, 0, Z - 0.2), v3(s * W, y + 0.012, Z - 0.2)]; if (s < 0) p.reverse(); b.tri(mm, p[0], p[1], p[2], tint); }
    // Zeichen über dem Tor: Baumscheibe
    const sy = [0, 0, o.H + 0.62, o.H - 0.55, o.H + 0.95, o.H + 0.75, o.H + 1.3][n], sz = [0, 0, o.d / 2 + 0.2, o.d / 2 + 0.16, o.d / 2 + 0.66, o.d / 2 + 0.03, o.d / 2 + 0.1][n], sr = n === 3 ? 0.4 : n === 4 ? 0.4 : 0.48; b.within(frame(v3(0, sy, sz)), () => trunkDisc(k, n, sr, 6350));
    if (n === 2 || n === 4) for (const s of [-1, 1]) b.block(x.m.wood, s * 0.2, sy - 0.02, sz - 0.24, 0.07, 0.07, 0.5, shade(0x8a6340, s), 'z', 0.1);
  });
}
/** Vorhalle des Hauses: Äxte und Sägen an der Wand, Scheite bis zur Brüstung. */
function lodge(k: Kits, n: number) {
  const P = LODGE[n - 2], { o } = P, { t, b, a, x, far } = k, y = FLOOR[n], zb = o.d / 2 - o.porch!, bw = o.w / o.bays, door = Math.floor(o.bays / 2);
  at(k, P, () => {
    house(k, n, o);
    for (let i = 0; i < o.bays; i++) {
      const cx = -o.w / 2 + (i + 0.5) * bw; if (i === door) continue;
      splitRack(k, { x0: cx - bw * 0.4, x1: cx + bw * 0.4, y, h: 0.78, z0: zb + 0.05, z1: zb + 0.6 }, 6400 + i * 40, 1);
      if (far) { b.block(x.m.wood, cx, y + 1.45, zb + 0.08, 0.08, 0.8, 0.05, new THREE.Color(0x8a6340), 'y', 0); continue; }
      for (const e of [-0.24, 0.24]) if (n === 2) club(t, v3(cx + e, y + 0.98, zb + 0.13), v3(cx + e * 0.7, y + 1.75, zb + 0.13), 1, 6420 + i); else tool(b, a.m, frame(v3(cx + e, y + 1.86, zb + 0.07)), (i + (e > 0 ? 1 : 0)) % 3 === 2 ? 'saw' : 'axe', 0.85, 6420 + i, n === 3 ? B.BRONZE : undefined);
      b.block(x.m.wood, cx, y + 0.94, zb + 0.09, bw * 0.8, 0.06, 0.14, shade(0xb98d5e, i), 'x', 0.1);
    }
  });
}
/** Rutschenhaus auf hohem Sockel, davor die Holzrutsche auf Böcken oder Pfeilern. */
function flume(k: Kits, n: number) {
  const { b, t, x, far } = k, { mat, c } = stoneOf(k, n), H = HEAD(n), o = HEAD_O(n), zf = H.z + H.d / 2, X = o.w / 2 + (n === 4 ? 0.36 : 0.16), Z = H.d / 2 + (n === 4 ? 0.36 : 0.16);
  b.within(frame(v3(H.x, 0, H.z)), () => {
    if (n === 2) {
      // Blockbau aus Stämmen
      const rows = Math.max(3, Math.round(H.base / 0.3)), h = H.base / rows; for (let j = 0; j < rows; j++) for (const s of [-1, 1]) { const y = (j + 0.5) * h, e = 0.22; if (j % 2) t.log(v3(-X - e, y, s * (Z - 0.1)), v3(X + e, y, s * (Z - 0.1)), h * 0.56, h * 0.53, { tint: bark(6500 + j + s), seed: 6500 + j + s, seg: 10, rings: 4 }); else t.log(v3(s * (X - 0.1), y, -Z - e), v3(s * (X - 0.1), y, Z + e), h * 0.56, h * 0.53, { tint: bark(6520 + j + s), seed: 6520 + j + s, seg: 10, rings: 4 }); }
      b.block(x.m.wood, 0, H.base / 2, 0, X * 2 - 0.3, H.base - 0.02, Z * 2 - 0.3, shade(0x9a7248, 2), 'x', 0);
    } else {
      const rows = far ? 1 : Math.max(3, Math.round(H.base / 0.46)), h = H.base / rows, m = far ? 1 : 3;
      for (let j = 0; j < rows; j++) for (let f = 0; f < 4; f++) b.within(frame(v3(0, 0, 0), (f * Math.PI) / 2), () => { const w = f % 2 ? Z : X, d = f % 2 ? X : Z, off = j % 2 ? 0.16 : -0.16; const e = [-w, ...range(-w, w, m).slice(1, -1).map((v) => v + off * w), w]; for (let i = 0; i < e.length - 1; i++) b.slab(mat, e[i] + 0.006, e[i + 1] - 0.006, j * h, (j + 1) * h - 0.008, d - 0.3, d - (f % 2 ? 0.004 : 0), c(6500 + j * 9 + f * 3 + i), { bev: 0.03 }); });
      b.slab(mat, -X - 0.07, X + 0.07, H.base - 0.14, H.base, -Z - 0.07, Z + 0.07, c(6540), { bev: 0.03, under: true });
    }
    b.within(frame(v3(0, H.base - 0.004, 0)), () => { house(k, n, o); const v = H.d / 2 + 0.17; for (const s of [-1, 1]) b.block(x.m.wood, s * 0.55, FLOOR[n] + 0.95, v, 0.09, 1.9, 0.13, shade(0x9a6f48, s), 'y', 0.1); });
  });
  // Rinne
  const z1 = foot(n) + 0.02, z0 = zf - 0.1, N = far ? 5 : 14, W = q(n).r + 0.09, pts = range(z0, z1, N).map((z) => v3(H.x, sole(n, z), z));
  for (let i = 0; i < N; i++) {
    const p = pts[i], e = pts[i + 1], up = v3(0, e.z - p.z, p.y - e.y).normalize(), low = p.z > PICK(n).z - q(n).L * 0.62, sd = (s: number, y: number) => v3(H.x + s * W, 0, 0).addScaledVector(up, y);
    b.beam(x.m.wood, p.clone().addScaledVector(up, -0.05), e.clone().addScaledVector(up, -0.05), W * 2 + 0.1, 0.09, shade(0xcfa06c, i, 0.08), { up, bevel: 0.05, ends: i === 0 || i === N - 1 });
    for (const s of [-1, 1]) { const h = low ? 0.1 : 0.21, o1 = sd(s, h); b.beam(x.m.wood, v3(o1.x, p.y + o1.y, p.z + o1.z), v3(o1.x, e.y + o1.y, e.z + o1.z), 0.08, h * 2, shade(0xb98452, i + s * 3, 0.08), { up, bevel: 0.08, ends: i === 0 || i === N - 1 || low }); }
  }
  // Prellbock am Fuß
  if (n < 4) { t.log(v3(H.x, -0.05, z1 + 0.16), v3(H.x, bedTop(n) + 0.75, z1 + 0.16), 0.16, 0.14, { mat: t.m.wood, tint: n === 3 ? new THREE.Color(B.RED) : peeled(6560), seed: 6560, seg: 12, ground: true }); } else b.slab(mat, H.x - W - 0.08, H.x + W + 0.08, 0, bedTop(n) + 0.7, z1 + 0.03, z1 + 0.34, c(6561), { bev: 0.04 });
  // Stützen
  const run = z1 - z0, m = Math.max(3, Math.round(run / 1.55)); for (let i = 0; i < m; i++) {
    const z = z1 - 0.3 - (i * (run - 0.7)) / (m - 1), y = sole(n, z) - 0.1; if (n < 3) { for (const s of [-1, 1]) t.log(v3(H.x + s * (W + 0.3), -0.05, z), v3(H.x + s * (W - 0.05), y - 0.02, z), 0.085, 0.07, { mat: t.m.wood, tint: peeled(6570 + i + s), seed: 6570 + i + s, seg: 9 }); t.log(v3(H.x - W - 0.2, y - 0.07, z), v3(H.x + W + 0.2, y - 0.07, z), 0.075, 0.07, { tint: bark(6580 + i), seed: 6580 + i, seg: 8, rings: 2 }); continue; }
    b.slab(mat, H.x - W - 0.02, H.x + W + 0.02, 0, y - 0.13, z - 0.19, z + 0.19, c(6590 + i), { bev: 0.03 }); b.slab(mat, H.x - W - 0.12, H.x + W + 0.12, y - 0.13, y + 0.012, z - 0.25, z + 0.25, c(6600 + i), { bev: 0.03, under: true }); if (y > 1) b.slab(mat, H.x - W - 0.1, H.x + W + 0.1, 0, 0.24, z - 0.27, z + 0.27, c(6610 + i), { bev: 0.03 });
  }
}

// ── Holz, Wald, Hof ─────────────────────────────────

/** Großer Stapel zwischen Pflöcken oder Steinen; `n0` = Stämme in der untersten Reihe. */
function pile(k: Kits, n: number, p: V, ry: number, n0: number, rows: number, L: number, seed: number) {
  const { t, b, far } = k, { m } = t, r = 0.27, W = n0 * r * 1.015, { mat, c } = stoneOf(k, n);
  b.within(frame(p, ry), () => {
    for (const z of [-L * 0.32, L * 0.32]) {
      if (n < 3) t.log(v3(-W - 0.3, 0.1, z), v3(W + 0.3, 0.1, z), 0.11, 0.1, { tint: bark(seed + z), seed: seed + z, seg: 10 }); else b.slab(mat, -W - 0.45, W + 0.45, 0, 0.2, z - 0.2, z + 0.2, c(seed + z * 3), { bev: 0.03 });
      for (const s of [-1, 1]) if (n < 3) t.log(v3(s * (W + 0.1), -0.05, z), v3(s * (W + 0.2), 1.7, z), 0.085, 0.07, { mat: m.wood, tint: peeled(seed + s + z), seed: seed + s * 3 + z, seg: 10, rings: 5, point: 0.18 });
      else { b.slab(mat, s * (W + 0.24) - 0.17, s * (W + 0.24) + 0.17, 0.2, 1.45, z - 0.17, z + 0.17, c(seed + s + z * 5), { bev: 0.03 }); b.slab(mat, s * (W + 0.24) - 0.22, s * (W + 0.24) + 0.22, 1.45, 1.58, z - 0.22, z + 0.22, c(seed + s + z * 7), { bev: 0.03, under: true }); if (n > 3) b.blob(far ? k.x.m.wood : n === 6 ? k.S.r.brass : k.a.m.gold, v3(s * (W + 0.24), 1.72, z), 0.14, 0.14, 0.14, new THREE.Color(n === 6 ? REN_GOLD : A.GOLD), 1, 1, 0, far ? 5 : 12, far ? 4 : 8); }
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < n0 - j; i++) { const s = seed + 20 + j * 20 + i * 3, rr = r * (0.93 + hash01(s + 1) * 0.1), off = (hash01(s) - 0.5) * 0.34, clean = hash01(s + 2) > 0.66, x = (i - (n0 - j - 1) / 2) * r * 2.03, y = 0.2 + r + j * r * 1.74; t.log(v3(x, y, -L / 2 + off), v3(x, y, L / 2 + off), rr, rr * 0.95, { mat: clean ? m.wood : m.bark, tint: clean ? peeled(s) : bark(s), seed: s, seg: 14, rings: 4, knots: hash01(s + 5) > 0.7 ? 1 : 0, bend: 0.012 }); }
  });
}
const PILES = (n: number): Array<[V, number, number, number, number]> => { const { R } = q(n); const all: Array<[V, number, number, number, number]> = [[v3(R * 0.43, 0, R * 0.71), 0.35, 5 + Math.floor(n / 3), 3 + Math.floor(n / 2), 3.1 + n * 0.12], [v3(-R * 0.66, 0, -R * 0.61), 0.8, 6, 5, 3.2], [v3(R * 0.72, 0, -R * 0.42), -0.75, 6, 5, 3.2]]; return all.slice(0, n < 3 ? 1 : n < 5 ? 2 : 3); };
/** Bäume am Rand: [Winkel, Höhe, Radius]. */
const FIRS: Array<Array<[number, number, number]>> = [
  [[-2.55, 7.4, 1.6], [-2.25, 6.6, 1.5], [3.05, 7.2, 1.5], [2.15, 6.6, 1.5]], [[-2.62, 7.8, 1.5], [3.05, 7.6, 1.5], [2.1, 7.0, 1.5]], [[-2.7, 8.4, 1.5], [3.08, 8.2, 1.5], [2.1, 7.6, 1.5]],
  [[-2.75, 9.0, 1.5], [3.08, 9.0, 1.5], [1.72, 8.0, 1.3]], [[-2.75, 9.6, 1.5], [3.1, 9.6, 1.5], [1.72, 8.4, 1.3]],
];
function wood(k: Kits, n: number) {
  const { t, b } = k, { R, oak: g } = q(n), i = n - 2, O = OAK(n);
  b.within(frame(O).multiply(new THREE.Matrix4().makeScale(g, g, g)), () => oak(t, [v3(-2.2, 0.12, 2.9), v3(3.3, 0.12, 2.3)]));
  FIRS[i].forEach(([a, H, r], j) => fir(t, pol(a, R - r * 1.18, 0), H, r, 6700 + j * 900));
  leafTree(t, pol(-0.98, R - 1.7, 0), 5.4 + n * 0.3, 1.6, 6900, { tones: HAZEL_LEAF, leaves: 1100 });
  for (const [j, a] of [-0.62, -1.2, 0.36, 0.85, 1.75, 2.5].entries()) bush(t, pol(a, R - 0.95, 0), 0.7, 0.85, 7000 + j * 700, { leaves: 240, tones: j % 2 ? LEAF : BLUE_LEAF, fruit: j % 3 ? undefined : [0xc22f3c, 0xdb4c46] });
  const S: Array<[number, number, number, number]> = [[-0.6, R - 3.4, 0.36, 0.42], [2.2, -R * 0.62, 0.4, 0.46], [-R * 0.34, R * 0.8, 0.34, 0.4], [-5.2, -R * 0.55, 0.38, 0.44]]; S.forEach(([x, z, r, h], j) => { stump(t, v3(x, 0, z), r, h, 7100 + j * 9); if (j % 2) mushrooms(t, v3(x + r * 1.6, 0, z + 0.2), 0.32, 6, 1, 7130 + j * 9, 0.17); });
  if (n < 5) for (let j = 0; j < 5; j++) fern(t, pol(Math.PI + (j - 1) * 0.16, R - 1.0, 0), 0.6, 7200 + j * 7);
  // Junge Tannen: Der Wald wächst nach
  for (const [j, a] of [0.98, 1.06, -0.8].entries()) fir(t, pol(a, R - 0.8, 0), 1.2 + j * 0.25, 0.45, 7250 + j * 9);
  boulder(t, pol(-1.95, R - 1.0, 0.3), 0.65, 0.55, 0.55, 7300, { moss: 0.9, tint: 0xcbb692 });
}
function floor(k: Kits, n: number) {
  const { t } = k, { R } = q(n), rim = (a: number) => R - 0.4 + 0.2 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 551) - 0.5) * 0.7, near = (x: number, z: number, p: V, r: number) => Math.exp(-Math.pow(Math.hypot(x - p.x, z - p.z) / r, 2)), O = OAK(n);
  yard(t, R, rim, (x, z, c) => { const worn = Math.min(1, Math.exp(-Math.pow((x - LANE) / 1.4, 2)) * smoothstep(z, 2, 4) + near(x, z, K, 4.6) + near(x, z, FIRE, 2.6) + near(x, z, O, 2.4) + near(x, z, v3(-3, 0, -2.2), 2.8)); forestFloor(x, z, c, 0.8 * (1 - worn)); }, 0.5);
  dressYard(t, R, rim, 50, 80, (x, z) => Math.hypot(x, z) > R * 0.87 && !(Math.abs(x - LANE) < 2.4 && z > 0));
  if (n < 3) return;
  const r = reach(n) + 0.95; roundPlaza(k, n, K, 1.1, r, 7400 + n); way(k, n, LANE - 0.95, LANE + 0.95, K.z + r + 0.02, R - 1.0, 7450);
}
const FELL = (n: number) => { const { R } = q(n), c = pol(-0.78, R * 0.74, 0), d = pol(-0.78 + Math.PI / 2, 2.6, 0); return { c, p: c.clone().sub(d).setY(0.52), q: c.clone().add(d).setY(0.52) }; };
function gear(k: Kits, n: number) {
  const { t, b } = k, { mat, c } = stoneOf(k, n), F = FELL(n);
  b.within(frame(K).multiply(new THREE.Matrix4().makeScale(q(n).crane, q(n).crane, q(n).crane)), () => craneFoot(k, n));
  felled(t, F.p, F.q, 0.4, 5.0);
  const C = v3(-0.9, 0, -3.3); cleaving(t, frame(C, 1.05)); chips(t, C.clone().add(v3(0.2, 0, 0.4)), 1.3, 60, 7500); chopping(t, v3(-3.5, 0, -0.9));
  hearth(k, n, FIRE, 0.55, 7510 + n);
  for (const [i, a] of [-1.9, 2.6, n < 3 ? 1.2 : 0.1].entries()) if (n < 3) seat(t, pol(a, 1.7, 0).add(FIRE), a, 1.5, 0.21, 7520 + i * 7, i ? undefined : [0xc78552, 0xf5e3c4, 0x8f5732]);
    else b.within(frame(pol(a, 1.75, 0).add(FIRE), a), () => { for (const s of [-1, 1]) b.slab(mat, s * 0.5 - 0.12, s * 0.5 + 0.12, 0, 0.36, -0.17, 0.17, c(7520 + i + s), { bev: 0.03 }); b.slab(mat, -0.8, 0.8, 0.36, 0.48, -0.22, 0.22, c(7530 + i), { bev: 0.03, under: true }); });
  for (const [i, p] of PILES(n).entries()) pile(k, n, ...p, 7600 + i * 300);
  for (const [i, p] of LAMPS(n).entries()) light(k, n, p, 7540 + i * 5);
  const h = [0, 0, 3.2, 2.9, 3.1, 3.4, 3.5][n]; for (const [i, p] of PIERS(n).entries()) { pier(k, n, p, h, 0.5 + n * 0.05, 7550 + i * 9, n > 2); b.within(frame(p.clone().add(v3(0, n < 3 ? h - 0.5 : h + 0.4, n < 3 ? 0.2 : -0.06))), () => trunkDisc(k, n, n < 3 ? 0.3 : 0.38, 7560 + i)); }
}

const build = (n: number) => (k: Kits) => { floor(k, n); wood(k, n); hall(k, n); lodge(k, n); flume(k, n); gear(k, n); };
const spots = (n: number): StageSpec['work'] => { const R = q(n).R - 0.4, D = DROP(n), F = FELL(n), w = F.c.clone().multiplyScalar(1 - 1.2 / F.c.length()); return [
  { at: [D.x, D.z + 1.3], face: Math.PI, job: 'führt den Stamm am Kran', path: [[LANE, R], [D.x, D.z + 1.3]] },
  { at: [w.x, w.z], face: -0.78, job: 'schält den gefällten Stamm', path: [[LANE, R], [LANE, q(n).R - 4.6], [w.x, w.z]] },
]; };
const stage = (n: number, colors: [number, number]): StageSpec => ({
  key: `holzfaeller-${n}`, distance: 74 + n * 4, build: build(n), moving: moving(n), work: spots(n), fires: LAMPS(n).map((p) => lightFire(n, p)),
  flags: [-1, 1].map((s, i) => { const H = HALL(n), L = LODGE[n - 2], [dx, dz] = MAST[n - 2][i]; return i ? { at: v3(H.x - H.o.d / 2 - 0.55 + dx, 0, H.z + H.o.w / 2 + 0.2 + dz), top: 4.2 + n * 0.4, len: 1.4, h: 0.65, dir: 1, color: colors[1] } : { at: v3(L.x + L.o.d / 2 + 0.6 + dx, 0, L.z + L.o.w / 2 + 0.3 + dz), top: 4.2 + n * 0.4, len: 1.4, h: 0.65, dir: s as 1 | -1, color: colors[0] }; }),
  effects: openFire(FIRE.clone().setY(HEARTH_Y[n]), 0.48, 1.15, { light: 9, seed: 70 + n }),
});
export const HOLZFAELLER_STUFEN: Stages = { 2: stage(2, [0x6f8f4a, 0xc4512c]), 3: stage(3, [B.RED, B.BLUE]), 4: stage(4, [A.RED, 0x4f7f46]), 5: stage(5, [0x3f7a45, 0xb5392f]), 6: stage(6, [0x3f7a45, REN_BLUE]) };
