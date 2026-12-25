// Lehmgrube, Ausbaustufen 2–5 (r_clay): dieselbe weiche, in Stufen gestochene Grube mit farbigen Schichten, mit jeder Stufe weiter und tiefer
// (Loch 6,3 bis 7,6 m, Sohle −2,5 bis −4,0 m), unten nasser Lehm mit Schilf. Statt des Bohlenstegs führt eine Treppe aus Stein hinunter.
// Der Ablauf ist geschlossen: Gestochener Lehm rutscht in den Korb, der Kran hebt ihn über das Mischbecken und kippt ihn aus, dort dreht sich das Rührwerk;
// aus dem Becken fließt der Lehm in die Ziegelform auf dem Wagen, der sie ins Trockenhaus fährt, und leer zurückkommt. Der Lehm bleibt Lehm,
// wertvoller werden Haus, Kran, Becken, Einfassung und der große Krug, das Meisterstück der Ziegler, das mitwächst. Meter, Vorderseite +Z.
import * as THREE from 'three';
import { landHole } from '../boden';
import { live } from '../models';
import * as A from './antike';
import { chute } from './baustoff';
import * as B from './bronze';
import { ladder } from './fels';
import { cycle, pour, stream, streamMaterial, track } from './fliessen';
import { fitting, onCart } from './grube-stufen';
import { besidePier, FLOOR, house, light, lightFire, pier, roundPlaza, way, type House } from './haus-stufen';
import { log, POLE, pot, SHAPES, type Ware } from './jungstein';
import { hash01 } from './kit';
import { stoneOf } from './krieger-stufen';
import { still } from './landbau';
import { ringWall, shuttleHouse, shuttleParts, style, type Shuttle } from './land-stufen';
import { bush, fir, reeds } from './natur';
import { brick, brickField, brickStack, FIRED, RAW_BRICK } from './ofen';
import { BLUE as REN_BLUE } from './renaissance';
import { CART } from './stahl';
import { CRANE_REACH, craneFoot, craneHook, craneParts, placed, type CraneMove } from './steinlager-stufen';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { basket, dressYard, peeled, yard } from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Maße je Stufe ───────────────────────────────────

/** `R` = Platz, `cz` = Mitte der Grube, `hole` = Loch, `D` = Tiefe, `steps` = Absätze, `S` = Maßstab des Krans, `jar` = Höhe des Krugs. */
const Q = [
  { R: 9.95, cz: -2.2, hole: 6.3, D: 2.5, steps: 3, S: 1.95, jar: 1.5, bank: 1.3 },
  { R: 10.45, cz: -2.3, hole: 6.7, D: 3.0, steps: 3, S: 1.95, jar: 1.9, bank: 1.55 },
  { R: 11.0, cz: -2.4, hole: 7.15, D: 3.5, steps: 4, S: 2.0, jar: 2.3, bank: 1.8 },
  { R: 11.5, cz: -2.45, hole: 7.6, D: 4.0, steps: 4, S: 2.05, jar: 2.7, bank: 2.05 },
] as const;
const q = (T: number) => Q[T - 2];
const mid = (T: number) => v3(0.3, 0, q(T).cz);
const at = (T: number, a: number, r: number, y = 0) => pol(a, r, y).add(mid(T));
const turn = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
/** Ausbuchtungen, je Stufe regelmäßiger. */
const bay = (T: number, a: number) => (1.12 - T * 0.12) * (0.34 * Math.sin(a * 2 + 0.7) + 0.24 * Math.sin(a * 5 + 1.9) + 0.12 * Math.sin(a * 9));
/** Kanten der Absätze: Radius, Höhe davor und dahinter. */
const steps = (T: number): Array<[number, number, number]> => { const { hole, D, steps: n } = q(T); return Array.from({ length: n }, (_, i) => [lerp(hole * 0.46, hole - 1.1, i / (n - 1)), -D + (D * i) / n, -D + (D * (i + 1)) / n]); };
const wave = (T: number, a: number, i: number) => bay(T, a + i * 0.5) * (0.7 + (i / (q(T).steps - 1)) * 0.29);
function pitY(T: number, a: number, r: number): number { let y = -q(T).D; steps(T).forEach(([r0, low, high], i) => { const w = r0 + wave(T, a, i); y += (high - low) * smoothstep(r, w - 0.02, w + 0.2); }); return y; }
const lip = (T: number, a: number) => q(T).hole - 1.1 + wave(T, a, q(T).steps - 1) + 0.22;
/** Aushub hinter der Grube: bewachsener Wall. */
const bank = (T: number, a: number, r: number) => { const { hole, R } = q(T), g = turn(a), p = at(T, a, r); return q(T).bank * (1 + 0.25 * Math.sin(a * 5)) * smoothstep(g, 1.9, 2.4) * smoothstep(r, hole - 0.45, hole + 0.5) * smoothstep(R - 0.25 - Math.hypot(p.x, p.z), 0, 0.9); };

// Treppe von links oben auf die Sohle
const RA = -1.3, RD = pol(RA, 1, 0), RS = v3(RD.z, 0, -RD.x), RW = 0.75;
const stairs = (T: number): [number, number] => [q(T).hole * 0.3, q(T).hole + 0.15];
const along = (T: number, x: number, z: number): [number, number] => { const p = v3(x, 0, z).sub(mid(T)); return [p.dot(RD), p.dot(RS)]; };
const stairY = (T: number, s: number) => { const [a, b] = stairs(T); return -q(T).D * (1 - clamp((s - a) / (b - a), 0, 1)); };
const height = (T: number, a: number, r: number) => { const p = at(T, a, r), [s, e] = along(T, p.x, p.z), y = pitY(T, a, r), k = s > 0 ? 1 - smoothstep(Math.abs(e), RW + 0.05, RW + 0.35) : 0; return lerp(y, Math.min(stairY(T, s) - 0.1, 0), k); };

const HUMUS = new THREE.Color(0x8a6844), YELLOW = new THREE.Color(0xe2b064), RUST = new THREE.Color(0xc58a5c), GREY = new THREE.Color(0xb3a895), PALE = new THREE.Color(0xf0cd92), RED = new THREE.Color(0xb8674a), BLUE = new THREE.Color(0x98a3a6), WET = 0xb58a66;
/** Schichten nach der Tiefe: je tiefer gegraben wird, desto mehr kommen zum Vorschein. */
function layer(y: number, n: number): THREE.Color {
  const d = -(y + (n - 0.5) * 0.16), band = (a: number, b: number) => smoothstep(d, a, a + 0.07) * (1 - smoothstep(d, b, b + 0.07));
  return HUMUS.clone().lerp(YELLOW, smoothstep(d, 0.2, 0.27)).lerp(PALE, band(0.66, 0.8)).lerp(RUST, smoothstep(d, 0.94, 1.06)).lerp(GREY, smoothstep(d, 1.55, 1.68)).lerp(RED, band(2.35, 2.62)).lerp(BLUE, smoothstep(d, 2.68, 2.8)).lerp(PALE, band(3.2, 3.34));
}

// ── Wagen, Becken, Kran: der Ablauf ─────────────────

const CYCLE = 44, HOUSE = [{ w: 3.0, d: 3.3, H: 3.7 }, { w: 3.1, d: 3.4, H: 4.0 }, { w: 3.2, d: 3.5, H: 3.4, up: 0.9 }, { w: 3.4, d: 3.6, H: 3.35, up: 1.35 }];
const laneZ = (T: number) => q(T).cz + q(T).hole + 1.35, homeX = (T: number) => [-4.95, -5.3, -5.6, -5.9][T - 2], STOP = 6.1;
const cart = (T: number): Shuttle => ({ n: style(T), at: v3(homeX(T), 0, laneZ(T)), ry: Math.PI / 2, T: CYCLE, o: { ...HOUSE[T - 2], bays: 1, seed: 7000 + T * 40 }, stops: [[2, 0.25], [9, STOP], [20.5, STOP], [27.5, 0.25]], gate: [[0, 2, 5.6, 7.6], [21.6, 23.8, 28, 30]], load: mould });
const FORM = { w: 0.98, L: 1.62, h: 0.2 };
/** Ziegelform auf dem Wagen: Rahmen mit Fächern. */
function mould({ b, x, far }: Kits) {
  const { w, L, h } = FORM, c = (s: number) => shade(0xc99c66, s, 0.08);
  b.slab(x.m.wood, -w / 2, w / 2, 0.02, 0.05, -L / 2, L / 2, c(0), { bev: 0 });
  for (const e of [-1, 1]) { b.slab(x.m.wood, e * (w / 2) - 0.035, e * (w / 2) + 0.035, 0.02, h, -L / 2 - 0.035, L / 2 + 0.035, c(1 + e), { bev: 0.01 }); b.slab(x.m.wood, -w / 2, w / 2, 0.02, h, e * (L / 2) - 0.035, e * (L / 2) + 0.035, c(4 + e), { bev: 0.01 }); }
  if (far) return; b.slab(x.m.wood, -0.015, 0.015, 0.05, h, -L / 2, L / 2, c(7), { bev: 0 }); for (let i = 1; i < 6; i++) b.slab(x.m.wood, -w / 2, w / 2, 0.05, h, (i / 6 - 0.5) * L - 0.015, (i / 6 - 0.5) * L + 0.015, c(8 + i), { bev: 0 });
}
const BR = 1.1, TOP = 1.22, OUT = 1.02;
const basin = (T: number) => v3(homeX(T) + STOP + CART.L / 2 + 0.24 + BR + 0.12, 0, laneZ(T));
/** Dort hängt der Korb beim Kippen: über dem Becken, dem Kran zugewandt. */
const reach = (T: number) => CRANE_REACH * q(T).S;
const foot = (T: number): V => { let best = v3(0, 0, 0), e = 1e9; for (let a = 0.35; a < 1.5; a += 0.01) { const p = at(T, a, q(T).hole + 0.85), d = Math.abs(p.distanceTo(basin(T)) - reach(T) - 0.35); if (d < e) { e = d; best = p; } } return best; };
const pick = (T: number): V => { const f = foot(T), m = mid(T); return f.clone().addScaledVector(m.sub(f).normalize(), reach(T)); };
/** Unterkante des Korbs am Absatz und über dem Becken; Haken bis Unterkante. */
const BH = 1.2, HIGH = TOP + 0.6, PIVOT = 0.44, LEVEL = [0, 0, HIGH - 2 * 1.98 * Math.sin(0.38) * 1.95, -1.4, -1.6, -1.85];
const crane = (T: number): CraneMove => {
  const f = foot(T), p = pick(T).sub(f), d = basin(T).sub(f), a0 = Math.atan2(p.x, p.z); let a1 = Math.atan2(d.x, d.z); while (a1 - a0 > Math.PI) a1 -= TAU; while (a0 - a1 > Math.PI) a1 += TAU;
  return { low: (LEVEL[T] + BH) / q(T).S, high: (HIGH - LEVEL[T]) / q(T).S, load: bail(T), lift: (t) => track(cycle(t, CYCLE), [[10, 0], [15, 1], [32, 1], [36.5, 0]]), turn: (t) => lerp(a0, a1, track(cycle(t, CYCLE), [[14.5, 0], [20, 1], [26.5, 1], [32, 0]])) };
};
const hookAt = (T: number, t: number) => craneHook(style(T), crane(T), t).multiplyScalar(q(T).S).add(foot(T));
const tip = (t: number) => track(cycle(t, CYCLE), [[20.4, 0], [22.6, 1], [24, 1], [26, 0]]) * 2.15;
/** Haken und Bügel; der Korb selbst kippt darin. */
const KR = 0.4, KH = 0.62;
const bail = (T: number) => (k: Kits) => {
  const s = 1 / q(T).S, [m, c] = fitting(k, style(T)), y = -(BH - PIVOT), X = KR + 0.09;
  k.b.within(new THREE.Matrix4().makeScale(s, s, s), () => { k.b.tube(m, [v3(0, 0.08, 0), v3(0, 0, 0.06), v3(0, -0.08, 0.02), v3(0, -0.06, -0.05)], [0.03], c, 6); k.b.tube(m, [v3(X, y, 0), v3(X, y + 0.42, 0), v3(X * 0.6, y + 0.64, 0), v3(0, -0.06, 0), v3(-X * 0.6, y + 0.64, 0), v3(-X, y + 0.42, 0), v3(-X, y, 0)], [k.far ? 0.035 : 0.026], c, 6); });
};
function moving(T: number): NonNullable<StageSpec['moving']> {
  const n = style(T), S = q(T).S, F = foot(T), mv = crane(T), s = cart(T), o0 = v3(0, 0, 0), drum = (o: THREE.Object3D, t: number) => { o.position.copy(hookAt(T, t)); o.position.y -= BH - PIVOT; o.rotation.order = 'YXZ'; o.rotation.set(tip(t), mv.turn(t), 0); };
  const full = (t: number) => { const u = cycle(t, CYCLE); return Math.max(track(u, [[2.6, 0], [8.6, 1]]) * (1 - track(u, [[21.6, 0], [23.2, 1]])), 0); };
  return [
    ...shuttleParts(s, 'ziegel'), ...placed(craneParts(n, mv), F, S),
    { name: 'korb', at: o0, move: drum, build: (k) => { const [m, c] = fitting(k, n); k.b.within(frame(v3(0, -PIVOT, 0)), () => { basket(k.t, KR, KH, 7100 + T, false, 0xb3a895); for (const y of [0.1, PIVOT]) k.b.lathe(m, [[KR + 0.03, y - 0.03], [KR + 0.055, y - 0.028], [KR + 0.055, y + 0.028], [KR + 0.03, y + 0.03]], k.far ? 9 : 24, () => c); for (const e of [-1, 1]) k.b.block(m, e * (KR + 0.06), PIVOT, 0, 0.12, 0.08, 0.08, c, 'x', 0.2); }); } },
    { name: 'lehm', at: o0, move: (o, t) => { const f = full(t); drum(o, t); o.visible = f > 0.02; o.scale.set(0.8 + 0.2 * f, Math.max(0.02, f), 0.8 + 0.2 * f); o.position.y -= 0.36 * (1 - f) * Math.cos(tip(t)); }, build: ({ b, x, t, far }) => { b.lathe(far ? t.m.stone : x.m.daub, [[KR * 0.8, -0.36], [KR * 0.95, 0.06], [KR * 0.7, 0.14], [0.001, 0.2]], far ? 8 : 16, () => GREY); if (!far) for (let i = 0; i < 11; i++) b.blob(x.m.daub, pol(i * 2.4, Math.sqrt(i / 11) * 0.3, 0.13 + (i < 4 ? 0.09 : 0)), 0.14, 0.1, 0.12, (i % 3 ? GREY : RUST).clone().multiplyScalar(1 + hash01(i) * 0.1), i, 0.75, 0.08, 9, 6); } },
    { name: 'form', at: o0, move: (o, t) => { const u = cycle(t, CYCLE), f = u < 31 ? track(u, [[10.4, 0], [19.4, 1]]) : 0, c = onCart(s, t, 0.03); o.visible = f > 0.01; o.position.copy(c.p); o.rotation.order = 'YXZ'; o.rotation.set(c.pitch, c.yaw, 0); o.scale.y = Math.max(0.01, f); }, build: ({ b, x, t, far }) => { b.slab(far ? t.m.stone : x.m.wet, -FORM.w / 2 + 0.03, FORM.w / 2 - 0.03, 0, FORM.h - 0.045, -FORM.L / 2 + 0.03, FORM.L / 2 - 0.03, new THREE.Color(WET), { bev: 0 }); } },
    { name: 'ruehrwerk', at: basin(T), move: (o, t) => { o.rotation.y = -t * 0.55; }, build: (k) => {
      const { b, x, far } = k, [m, c] = fitting(k, n), W = (i: number) => shade(0xa87a4a, i, 0.08), y = TOP + 0.13; b.within(frame(v3(0, 0, 0)), () => b.lathe(x.m.wood, [[0.001, TOP - 0.45], [0.1, TOP - 0.45], [0.1, y + 0.16], [0.001, y + 0.2]], far ? 8 : 14, () => W(1)));
      for (const a of [0, Math.PI / 2]) b.within(frame(v3(0, 0, 0), a), () => { b.block(x.m.wood, 0, y, 0, 1.76, 0.09, 0.1, W(2 + a), 'x', 0.12); for (const X of [-0.78, -0.42, 0.5, 0.82]) b.block(m, X, y - 0.26, 0, 0.05, 0.46, 0.13, c, 'y', 0.1); }); b.lathe(m, [[0.1, y - 0.07], [0.15, y - 0.06], [0.15, y + 0.06], [0.1, y + 0.07]], far ? 8 : 14, () => c);
    } },
  ];
}

// ── Grube ───────────────────────────────────────────

function pit(k: Kits, T: number) {
  const { t, x, b, far } = k, { m } = t, hi = !far, { hole, D, R, steps: ns } = q(T), clay = hi ? x.m.daub : m.stone, C = mid(T), n = style(T);
  const rs = hi ? [0.001, 1, 2, ...range(hole * 0.4, hole - 0.35, 44), hole + 0.05] : [0.001, 2, ...steps(T).flatMap(([r]) => [r - 0.25, r + 0.4]), hole + 0.05];
  b.grid(clay, range(0, TAU, hi ? 144 : 34), rs, (a, r) => {
    const p = at(T, a, r), y = height(T, a, r), e = soft(p.x * 1.3 + 40, p.z * 1.3 + 40, 702), f = soft(p.x * 5 + 40, p.z * 5 + y * 4 + 40, 703), wall = hi ? clamp((height(T, a, r + 0.09) - height(T, a, r - 0.09)) * 2.2, 0, 1) : 0;
    // Spatenstiche: senkrechte Rillen in den Wänden
    const cut = wall * Math.abs(Math.sin(a * r * 8 + Math.floor(y * 3) * 1.7)), c = layer(y - (wall > 0.2 ? 0 : 0.12), e).multiplyScalar(0.92 + 0.2 * f - 0.16 * cut);
    if (y > -0.03) c.lerp(new THREE.Color(0xb58a5a), 0.75);
    return { p: at(T, a, r - cut * 0.07).setY(y - 0.02 * smoothstep(y, -0.2, 0) - 0.09 * smoothstep(r, lip(T, a) + 0.05, lip(T, a) + 0.2) + (hi ? (f - 0.5) * 0.09 * smoothstep(-y, 0, 0.2) : 0) + 0.012), uv: [p.x * 0.7, p.z * 0.7 + y * 0.8], c };
  }, { closed: true, flip: true });
  const grass = new THREE.Color(0x86a04c), lush = new THREE.Color(0x9ab356), earth = new THREE.Color(0xbd945f), r5 = hole - 0.4;
  b.grid(m.parts.mound, range(0, TAU, hi ? 110 : 34), hi ? [r5, r5 + 0.05, r5 + 0.2, r5 + 0.35, ...range(hole + 0.1, R + 3, 15)] : [r5, r5 + 0.05, hole + 0.55, hole + 1.3, R + 0.6, R + 3], (a, r1) => {
    const first = r1 === r5, r = first ? lip(T, a) + 0.03 : lerp(lip(T, a) - 0.02, r1, smoothstep(r1, r5 + 0.05, hole + 0.55)), d = pol(a, 1, 0), dot = d.dot(C), max = R - 0.06, rr = Math.min(r, -dot + Math.sqrt(dot * dot + max * max - C.lengthSq())), p = at(T, a, rr), h = bank(T, a, rr), e = soft(p.x * 1.4 + 40, p.z * 1.4 + 40, 704), f = soft(p.x * 4 + 40, p.z * 4 + 40, 705), [s, w] = along(T, p.x, p.z);
    const cut = s > 0 && s < stairs(T)[1] ? 1 - smoothstep(Math.abs(w), RW + 0.05, RW + 0.35) : 0, flat = first ? -0.3 : h > 0.02 ? h + (f - 0.5) * 0.14 * smoothstep(h, 0, 0.3) : 0.013 - 0.09 * smoothstep(rr, hole + 0.15, hole + 1.1);
    return { p: p.setY(lerp(flat, Math.min(flat, stairY(T, s) - 0.12), cut)), uv: [p.x * 0.7, p.z * 0.7], c: earth.clone().lerp(YELLOW, 0.35 * f).lerp(e > 0.5 ? lush : grass, smoothstep(h, 0.15, 0.6) * (0.45 + 0.55 * smoothstep(rr + e, hole + 0.4, hole + 1.2))) };
  }, { closed: true, flip: true });
  // Tümpel mit Schilf auf der Sohle
  const g = hole * 0.16, P = at(T, 2.75, hole * 0.25), pool = (px: number, pz: number, rx: number, rz: number, y: number, mat: THREE.Material, c: number, s: number) => b.grid(mat, range(0, TAU, hi ? 28 : 8), [0.001, 1], (a, u) => ({ p: v3(px + Math.sin(a) * u * rx * (1 + 0.16 * Math.sin(a * 3 + s)), y, pz + Math.cos(a) * u * rz * (1 + 0.14 * Math.sin(a * 2 + s))), uv: [px + Math.sin(a) * u, Math.cos(a) * u], c: new THREE.Color(c) }), { closed: true, flip: true });
  pool(P.x, P.z, g * 1.25, g, -D + 0.06, hi ? x.m.wet : m.stone, 0x8c8474, 1); pool(P.x, P.z, g * 1.02, g * 0.78, -D + 0.08, still(t), 0x74867c, 1);
  reeds(t, 34 + T * 4, (i) => { const a = 0.9 + hash01(i + 706) * 2.9, u = 0.85 + hash01(i + 806) * 0.3; return v3(P.x + Math.sin(a) * u * g * 1.12, -D + 0.03, P.z + Math.cos(a) * u * g * 0.88); }, 1.3, 7060);
  // Gestochene Brocken auf den Absätzen
  const lump = (p: V, r: number, c: THREE.Color, s: number) => b.within(frame(p, hash01(s) * TAU), () => b.blob(clay, v3(0, r * 0.55, 0), r * 1.15, r * 0.72, r * 0.9, c.clone().multiplyScalar(0.95 + 0.2 * hash01(s + 1)), s, 0.62, hi ? 0.1 : 0, hi ? 11 : 6, hi ? 7 : 4)), L = steps(T);
  for (let i = 0; i < 24 + T * 3; i++) { const s = 7070 + i * 4, j = i % ns, a = hash01(s) * TAU, r = j ? (L[j - 1][0] + wave(T, a, j - 1) + L[j][0] + wave(T, a, j)) / 2 + 0.08 : L[0][0] - 0.75 + wave(T, a, 0), p = at(T, a, r), [u, w] = along(T, p.x, p.z); if ((u > 0 && Math.abs(w) < 1.2) || p.distanceTo(pick(T)) < 1.7) continue; lump(p.setY(L[j][1] - 0.03), 0.14 + hash01(s + 2) * 0.13, layer(L[j][1] - 0.1, 0.5), s); }
  for (let i = 0; i < 18; i++) { const u = i / 18, a = i * 2.4, p = at(T, -0.2, hole * 0.2); lump(v3(p.x + Math.sin(a) * Math.sqrt(u) * 0.75, -D + 0.02 + (1 - u) * 0.5, p.z + Math.cos(a) * Math.sqrt(u) * 0.65), 0.22, i % 3 ? layer(-D, 0.5) : RUST, 7190 + i); }
  // Treppe: volle Stufen aus dem Stein der Zeit
  const { mat, c } = stoneOf(k, n), [s0, s1] = stairs(T), N = Math.round(D / (far ? 0.5 : 0.25)), up = (s1 - s0) / N;
  b.within(frame(C, RA), () => { for (let i = 0; i < N; i++) { const y = -D + ((i + 1) * D) / N; b.slab(mat, -RW, RW, y - D / N - 0.22, y + (i === N - 1 ? 0.03 : 0), s0 + i * up, s0 + (i + 1) * up + 0.04, c(i * 3), { bev: 0.02 }); } for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const a = i / 4, z = (u: number) => lerp(s0 - 0.1, s1 + 0.25, u), y = (u: number) => lerp(-D, 0.03, clamp((z(u) - s0) / (s1 - s0), 0, 1)); b.beam(mat, v3(e * (RW + 0.1), y(a) + 0.02, z(a)), v3(e * (RW + 0.1), y(a + 0.25) + 0.02, z(a + 0.25) - 0.01), 0.26, 0.5, c(40 + i + e), { bevel: 0.05 }); } });
  // Landeplatz des Korbs: gemauerter Sockel, daneben die Rutsche vom Absatz darüber
  const p = pick(T), f = foot(T).sub(p).normalize(), H = LEVEL[T] + D, ry = Math.atan2(f.x, f.z);
  b.within(frame(p.clone().setY(-D), ry), () => { const rows = Math.max(1, Math.round(H / 0.42)); for (let i = 0; i < rows; i++) b.slab(mat, -0.62, 0.62, (H * i) / rows - (i ? 0 : 0.1), (H * (i + 1)) / rows - 0.01, -0.62, 0.62, c(60 + i), { bev: 0.03 }); b.slab(mat, -0.7, 0.7, H - 0.12, H - 0.005, -0.7, 0.7, c(66), { bev: 0.03, under: true }); });
  const [a, z] = chuteOf(T); chute(k.M, a, z, 0.42, 7210, 0.2); for (const u of [0.06, 0.9]) { const e = a.clone().lerp(z, u); log(x, e.clone().setY(-D - 0.05), e.clone().add(v3(0, -0.06, 0)), 0.075, 0.07, POLE, 7212 + u * 10, 0, 'none'); }
  // Spaten im Lehm, Körbe, Leiter
  const spade = (p0: V, d: V, s: number) => { const e = p0.clone().addScaledVector(d, 1.15), w = v3(d.z, 0, -d.x).normalize(); t.log(e, p0, 0.026, 0.024, { mat: m.wood, tint: peeled(s), seed: s, seg: 8, rings: 3 }); b.beam(m.wood, p0.clone().addScaledVector(d, 0.05), p0.clone().addScaledVector(d, -0.36), 0.22, 0.035, peeled(s + 1), { up: w.clone().cross(d), w1: 0.16, h1: 0.014, bevel: 0.1 }); t.log(e.clone().addScaledVector(w, -0.11), e.clone().addScaledVector(w, 0.11), 0.024, 0.024, { mat: m.wood, tint: peeled(s + 2), seed: s + 2, seg: 7, rings: 2 }); };
  const heap = at(T, -0.2, hole * 0.2); spade(heap.clone().add(v3(0.1, -D + 0.75, 0.05)), v3(0.35, 1, 0.2).normalize(), 7220); spade(heap.clone().add(v3(-0.3, -D + 0.62, 0.1)), v3(-0.4, 1, 0.25).normalize(), 7224);
  for (const [i, [e, r]] of ([[2.2, 1], [-2.1, 2], [3.0, 1]] as const).entries()) { const rr = (L[r - 1][0] + wave(T, e, r - 1) + L[r][0] + wave(T, e, r)) / 2 + 0.1; b.within(frame(at(T, e, rr, L[r][1] + 0.02), i), () => { basket(t, 0.3, 0.34, 7230 + i, false, 0xb3a895, false); if (hi) for (let j = 0; j < 7; j++) b.blob(clay, pol(j * 2.4, Math.sqrt(j / 7) * 0.19, 0.34 + (j < 2 ? 0.07 : 0)), 0.11, 0.08, 0.1, (i ? RUST : YELLOW).clone().multiplyScalar(1 + hash01(j) * 0.12), j, 0.75, 0.08, 8, 5); }); }
  for (let j = 0; j < ns - 1; j++) { const e = 2.05 + j * 0.16, r = L[j][0] + wave(T, e, j); ladder(t, x, at(T, e, r - 0.6, L[j][1]), at(T, e, r + 0.1, L[j][2] + 0.4), v3(Math.cos(e), 0, -Math.sin(e)), 7240 + j * 9); }
}
/** Rutsche: vom Absatz über dem Korb bis über seinen Rand. */
const chuteOf = (T: number): [V, V] => { const p = pick(T), m = mid(T), a0 = Math.atan2(p.x - m.x, p.z - m.z), y1 = LEVEL[T] + KH + 0.32; let a = a0 + 0.5, r = 0; for (r = p.distanceTo(m); r < q(T).hole - 0.6 && pitY(T, a, r) < y1 + 0.32; r += 0.05); a = a0 + 0.5; const s = at(T, a, r + 0.15); s.setY(Math.max(pitY(T, a, r + 0.15) + 0.12, y1 + 0.5)); const d = p.clone().sub(s).setY(0).normalize(); return [s, p.clone().addScaledVector(d, -KR * 1.3).setY(y1)]; };

// ── Oben ────────────────────────────────────────────

const SHED: House[] = [{ w: 3.4, d: 1.75, H: 2.2, bays: 3, seed: 7300 }, { w: 3.7, d: 1.75, H: 2.7, rise: 0.4, bays: 3, seed: 7320 }, { w: 4.2, d: 1.8, H: 2.75, rise: 1.3, bays: 3, seed: 7340 }, { w: 4.7, d: 1.85, H: 2.9, bays: 4, seed: 7360 }];
/** Beim Mittelalter weiter hinten: Dort schwenkt das Tretrad des Krans vorbei. */
const shedA = (T: number) => [1.5, 1.6, 1.88, 1.66][T - 2], shedAt = (T: number) => pol(shedA(T), q(T).R - [1.5, 1.5, 1.55, 1.6][T - 2], 0);
function shed(k: Kits, T: number) {
  const n = style(T), o = SHED[T - 2], { b, x, t, far } = k, y = FLOOR[n], W = o.w - 0.9, z = -o.d / 2 + 0.55;
  b.within(frame(shedAt(T), shedA(T)), () => {
    house(k, n, { ...o, porch: o.d - 0.16, blind: true, doors: [] });
    // Regal voller Ziegel, darüber Krüge
    for (const h of [0.5, 1.05, 1.6]) { b.slab(x.m.wood, -W / 2, W / 2, y + h, y + h + 0.05, z - 0.24, z + 0.24, shade(0xb98d5e, h * 9), { bev: 0.01, under: true }); if (h < 1.2) { const m = Math.floor(W / (far ? 0.6 : 0.2)); for (let i = 0; i < m; i++) for (let j = 0; j < 2; j++) if (hash01(i * 3 + h * 7 + j) > 0.12) brick(t, frame(v3((i - (m - 1) / 2) * (W / m) * 0.96, y + h + 0.105 + j * 0.105, z), Math.PI / 2), 0.34, 0.1, far ? 0.5 : 0.155, h < 1 ? RAW_BRICK : FIRED, 7380 + i * 5 + j + h * 90); } }
    for (const X of [-W / 2 + 0.05, 0, W / 2 - 0.05]) b.block(x.m.wood, X, y + 0.83, z - 0.2, 0.09, 1.66, 0.09, shade(0x9a6f48, X), 'y', 0.1);
    const N = far ? 3 : 3 + T; for (let i = 0; i < N; i++) pot(x, (['jar', 'jug', 'amphora', 'kumpf'] as const)[i % 4], (['raw', 'plain', 'band'] as const)[i % 3], v3(lerp(-W / 2 + 0.3, W / 2 - 0.3, i / (N - 1)), y + 1.65, z), 0.34 + (i % 2) * 0.05, 7420 + i, { handles: 2 });
  });
}
/** Mischbecken: Mauerring mit Boden voll nassem Lehm, Auslauf zur Bahn. */
function basinStone(k: Kits, T: number) {
  const { b, t, x, far } = k, n = style(T), { mat, c } = stoneOf(k, n), [mm, mc] = fitting(k, n), B0 = basin(T), RO = BR + 0.12, seg = far ? 12 : 28;
  b.within(frame(B0), () => {
    b.lathe(mat, [[RO + 0.16, 0], [RO + 0.16, 0.16], [RO + 0.02, 0.24], [RO, 0.3], [RO, TOP - 0.16], [RO + 0.1, TOP - 0.1], [RO + 0.1, TOP], [BR - 0.06, TOP], [BR - 0.06, TOP - 0.4]], seg, (a, i) => (i === 5 || i === 6 ? (n === 3 ? new THREE.Color(B.RED) : c(Math.floor(a * 3) + 5)) : c(Math.floor(a * 2.2) + i)));
    for (const y of n === 6 ? [0.42, TOP - 0.24] : [TOP - 0.24]) b.lathe(mm, [[RO, y - 0.05], [RO + 0.035, y - 0.045], [RO + 0.035, y + 0.045], [RO, y + 0.05]], seg, () => mc);
    b.grid(far ? t.m.stone : x.m.wet, range(0, TAU, far ? 10 : 48), far ? [0.001, BR - 0.02] : range(0.001, BR - 0.02, 12), (a, r) => { const e = soft(Math.sin(a) * r * 3 + 20, Math.cos(a) * r * 3 + 20, 7430); return { p: pol(a, r, TOP - 0.2 + (e - 0.5) * 0.05 + 0.02 * Math.sin(r * 16 - a * 2)), uv: [Math.sin(a) * r, Math.cos(a) * r], c: new THREE.Color(WET).lerp(RUST, 0.4 * e).multiplyScalar(1.05) }; }, { closed: true, flip: true });
    // Auslauf: Rinne aus der Wand bis über die Form
    b.block(mat, -RO - 0.02, OUT - 0.08, 0, 0.24, 0.42, 0.62, c(50), 'y', 0.08);
  });
  const [p0, p1] = spout(T); chute(k.M, p0, p1, 0.36, 7440, 0.18); b.block(x.m.wood, (p0.x + p1.x) / 2 + 0.32, (OUT - 0.1) / 2, laneZ(T), 0.12, OUT - 0.16, 0.3, shade(0x9a6f48, 4), 'y', 0.1);
}
const spout = (T: number): [V, V] => { const B0 = basin(T); return [v3(B0.x - BR - 0.18, OUT - 0.06, laneZ(T)), v3(homeX(T) + STOP + 0.42, OUT - 0.2, laneZ(T))]; };
/** Der große Krug, das Meisterstück: Er wächst mit jeder Stufe. */
const jarAt = (T: number) => pol(0.8, q(T).R - 1.15, 0);
function jar(k: Kits, T: number) {
  const { b, x, far } = k, n = style(T), { mat, c } = stoneOf(k, n), h = q(T).jar, p = SHAPES.amphora, seg = far ? 12 : 30, tone = [0, 0, 0, 0xd88a50, 0xc86a3a, 0xb8603c, 0xf2ead6][n], ink = [0, 0, 0, 0x7a3020, 0x2c2a2c, 0xe6c070, 0x2f5fa8][n], w = 0.42 + h * 0.13;
  b.within(frame(jarAt(T), 0.8), () => {
    b.slab(mat, -w - 0.1, w + 0.1, 0, 0.2, -w - 0.1, w + 0.1, c(1), { bev: 0.03 }); b.slab(mat, -w, w, 0.2, 0.55, -w, w, c(2), { bev: 0.03 });
    const curve = new THREE.CatmullRomCurve3(p.map(([r, y]) => v3(r * h * 0.86, 0.55 + y * h, 0)), false, 'centripetal'), prof = range(0, 1, far ? 9 : 36).map((u) => { const e = curve.getPoint(u); return [e.x, e.y] as [number, number]; }), top = prof.at(-1)!;
    const zig = (a: number, y: number) => Math.abs(((a / TAU) * 12) % 1 - 0.5) * 2 * 0.13 + 0.02 > Math.abs(y - 0.62) * 1.6;
    b.lathe(x.m.daub, [...prof, [top[0] - 0.05, top[1] + 0.02], [top[0] - 0.1, top[1] - 0.12], [0.001, top[1] - 0.2]], far ? seg : 48, (a, i) => { const y = (i / (prof.length - 1)), dark = i >= prof.length || (!far && ((y > 0.28 && y < 0.31) || (y > 0.36 && y < 0.38) || (y > 0.8 && y < 0.83) || (y > 0.48 && y < 0.74 && zig(a, y)))); return shade(dark ? ink : tone, i, 0.02); });
    for (const s of [-1, 1]) b.tube(x.m.daub, range(0, 1, far ? 3 : 10).map((u) => v3(s * (0.17 + 0.13 * Math.sin(u * Math.PI)) * h * 0.95, 0.55 + lerp(0.93, 0.68, u) * h, 0)), [0.035 + h * 0.01], shade(n === 6 ? 0x2f5fa8 : tone, s, 0.03), far ? 5 : 9);
    if (n === 6) { const [g, gc] = fitting(k, 6); b.lathe(g, [[top[0] + 0.01, top[1] - 0.05], [top[0] + 0.03, top[1]], [top[0] + 0.01, top[1] + 0.03], [top[0] - 0.05, top[1] + 0.03]], seg, () => gc); }
  });
}
const PIERS = (T: number) => [-0.22, 0.12].map((a) => pol(a, q(T).R - 0.65, 0)), LAMPS = (T: number) => [-0.36, 0.55].map((a) => pol(a, q(T).R - 0.75, 0));
function above(k: Kits, T: number) {
  const { b, t, x, far } = k, n = style(T), { R, hole, S } = q(T), z = laneZ(T), X = homeX(T), F = foot(T), s = cart(T);
  shuttleHouse(k, s); shed(k, T); basinStone(k, T); jar(k, T);
  b.within(frame(v3(0, 0.014, 0)), () => way(k, n, X + s.o.d / 2 + 1.6, X + STOP + CART.L / 2 + 0.1, z - 0.95, z + 0.95, 7500)); roundPlaza(k, n, basin(T), BR + 0.3, BR + 0.95, 7510);
  b.within(frame(F).multiply(new THREE.Matrix4().makeScale(S, S, S)), () => craneFoot(k, n));
  b.within(frame(mid(T)), () => { const a = Math.atan2(F.x - mid(T).x, F.z - mid(T).z); ringWall(k, n, hole + 0.12, -0.98, a - 0.2, 3 + T, 7520, 0.42); ringWall(k, n, hole + 0.12, a + (T === 4 ? 0.62 : 0.4), 1.85, T === 4 ? 1 : 2, 7540, 0.42); });
  for (const [i, p] of PIERS(T).entries()) pier(k, n, p, 1.7 + T * 0.2, 0.42 + T * 0.03, 7560 + i);
  for (const [i, p] of LAMPS(T).entries()) light(k, n, p, 7570 + i);
  // Ziegel: gebrannte Stapel wachsen, rohe liegen in der Sonne
  const rows = [5, 7, 9, 11][T - 2], g = (a: number, r: number) => pol(a, R - r, 0);
  brickStack(t, g(0.36, 1.05), 0.36, T > 3 ? 4 : 3, 2, rows, FIRED, 7600); brickStack(t, g(1.05, 0.95), 1.05, 3, 2, rows - 1, FIRED, 7640); if (T > 3) brickStack(t, g(-1.18, 1.1), -1.18, 3, 2, rows - 2, FIRED, 7680);
  brickField(t, g(-1.42, 1.6), -1.42, 4, 4 + T, RAW_BRICK, 7720);
  way(k, n, -0.95 + PIERS(T)[0].x * 0.5 + PIERS(T)[1].x * 0.5, 0.95 + PIERS(T)[0].x * 0.5 + PIERS(T)[1].x * 0.5, z + 1.0, R - 0.55, 7740);
  // Grün auf dem Wall
  const e = 1 + (T - 2) * 0.12, up = (a: number, r: number) => at(T, a, hole + r, bank(T, a, hole + r) - 0.1);
  fir(t, up(Math.PI - 0.42, 0.35), 3.4 * e, 1.1, 7800); fir(t, up(Math.PI + 0.58, 0.4), 2.8 * e, 0.95, 7850); if (T > 3) fir(t, up(Math.PI + 0.1, 0.25), 3.0 * e, 0.9, 7880);
  for (const [i, [a, r, w, h]] of ([[2.3, 0.7, 0.7, 0.85], [-2.25, 0.7, 0.65, 0.8], [3.0, 0.6, 0.6, 0.7], [-2.85, 0.6, 0.5, 0.6]] as const).entries()) bush(t, up(a, r), w, h, 7900 + i * 40, { leaves: far ? 0 : 280, fruit: i === 1 ? [0xd0303a] : undefined, fruits: 10 });
  for (let i = 0; i < 130; i += far ? 6 : 1) { const d = 8100 + i * 3, a = 1.9 + hash01(d) * (TAU - 3.8), r = hole + 0.1 + hash01(d + 1) * 1.9, p = at(T, a, r, bank(T, a, r) - 0.03), f = hash01(d + 2); if (bank(T, a, r) > 0.05 && Math.hypot(p.x, p.z) < R - 0.25) b.within(frame(v3(0, p.y, 0)), () => tuft(b, t.m.parts, p.x, p.z, 0.18 + hash01(d) * 0.16, i * 7, f > 0.9 ? 0xf2c33c : f > 0.8 ? 0xfaf4e4 : undefined)); }
  if (!far) for (let i = 0; i < 3; i++) pot(x, (['jar', 'amphora', 'jug'] as const)[i], (['band', 'plain', 'raw'] as Ware[])[i], g(0.66 + i * 0.045 - 0.02, 0.62 + (i % 2) * 0.5), 0.6 - i * 0.08, 7780 + i, { handles: 2 });
}
function ground(k: Kits, T: number) {
  const { R, hole } = q(T), C = mid(T), rim = (a: number) => R - 0.35 + 0.16 * Math.sin(a * 4 + 2) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 701) - 0.5) * 0.5, d = (x: number, z: number) => Math.hypot(x - C.x, z - C.z), st = (x: number, z: number) => { const [s, e] = along(T, x, z); return s > 0 && s < stairs(T)[1] + 0.1 && Math.abs(e) < 1.1; };
  yard(k.t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xd8a262), 0.45 * (1 - smoothstep(d(x, z), hole - 0.3, hole + 2.4))); }, 0.7, (x, z) => (st(x, z) ? 0 : smoothstep(d(x, z), hole - 0.05, hole + 0.3) * (z > 3 ? 1.6 : 1)));
  dressYard(k.t, R, rim, 110, 120, (x, z) => { const p = v3(x, 0, z), r = d(x, z), a = Math.atan2(x - C.x, z - C.z); return r > hole + 0.45 && bank(T, a, r) < 0.02 && !st(x, z) && Math.abs(z - laneZ(T)) > 1.1 && p.distanceTo(shedAt(T)) > 2.2 && p.distanceTo(basin(T)) > 2.2 && p.distanceTo(foot(T)) > 1.5; });
}

// ── Stufen ──────────────────────────────────────────

const build = (T: number) => (k: Kits) => { ground(k, T); pit(k, T); above(k, T); };
const stage = (T: number, colors: [number, number]): StageSpec => {
  const n = style(T), B0 = basin(T), P = PIERS(T), z = laneZ(T), px = (P[0].x + P[1].x) / 2;
  return {
    key: `lehmgrube-${T}`, distance: 66 + T * 4, build: build(T), moving: moving(T), fires: LAMPS(T).map((p) => lightFire(n, p)),
    flags: P.map((p, i) => ({ at: besidePier(p, 0.42 + T * 0.03, i ? 1 : -1), top: 3.3 + T * 0.25, len: 1.15, h: 0.6, dir: (i ? 1 : -1) as 1 | -1, color: colors[i] })),
    work: [
      { at: [B0.x - 0.6, z + 1.95], face: 2.8, job: 'prüft den Lehm im Mischbecken', path: [[px, q(T).R - 0.9], [px, z + 1.7], [B0.x - 0.6, z + 1.95]] },
      { at: [px + 1.3, z + 1.45], face: Math.PI, job: 'streicht die Ziegel in der Form glatt', path: [[px, q(T).R - 0.9], [px + 1.3, z + 1.45]] },
    ],
    effects: (g, _d, anims) => {
      const hole = landHole(mid(T), q(T).hole); live(hole); g.add(hole);
      // Lehm rutscht in den Korb, kippt ins Becken und fließt zäh in die Form
      const [a, b] = chuteOf(T); pour(g, anims, [a, b, b.clone().lerp(pick(T).setY(b.y), 0.7).add(v3(0, -0.25, 0)), pick(T).setY(LEVEL[T] + 0.3)], { n: 34, size: 0.1, tones: [GREY.getHex(), layer(-q(T).D, 0.5).getHex(), RUST.getHex()], time: 1.6, during: 6, width: 0.34, seed: 7960, age: (t) => cycle(t, CYCLE) - 1.6 });
      const f = foot(T), d = basin(T).sub(f).normalize(), h = f.clone().addScaledVector(d, reach(T)); pour(g, anims, [h.clone().addScaledVector(d, 0.3).setY(HIGH + 0.55), h.clone().addScaledVector(d, 0.42).setY(HIGH + 0.3), h.clone().addScaledVector(d, 0.46).setY(TOP - 0.22)], { n: 36, size: 0.13, tones: [GREY.getHex(), RUST.getHex()], time: 0.6, during: 2.2, width: 0.5, seed: 7970, age: (t) => cycle(t, CYCLE) - 21.4 });
      const flow = streamMaterial(anims, WET, 0.3, { streak: 0xd8b48c, amount: 0.35, fine: 0.7, rough: 0.55 }), [p0, p1] = spout(T), y = CART.bed + 0.1, way = [p0.clone().add(v3(0.25, 0.05, 0)), p0.clone().add(v3(0, 0.05, 0)), p1.clone().add(v3(0.04, 0.05, 0)), p1.clone().add(v3(-0.06, 0.02, 0)), p1.clone().add(v3(-0.1, -0.06, 0)), v3(p1.x - 0.12, y, p1.z)], L = way.reduce((s, p, i) => (i ? s + p.distanceTo(way[i - 1]) : 0), 0);
      g.add(stream(way, 0.27, flow.mat, 0.13, 10)); anims.push((t) => { const u = cycle(t, CYCLE); flow.set(track(u, [[9, -0.1], [10.6, L + 0.1], [30, L + 0.1], [30.1, -0.1]]), track(u, [[18, -0.1], [19.6, L + 0.1], [30, L + 0.1], [30.1, -0.1]])); });
    },
  };
};
export const LEHMGRUBE_STUFEN: Stages = { 2: stage(2, [B.RED, B.BLUE]), 3: stage(3, [A.RED, A.BLUE]), 4: stage(4, [0x3f7a45, 0xb5392f]), 5: stage(5, [0xb5392f, REN_BLUE]) };
