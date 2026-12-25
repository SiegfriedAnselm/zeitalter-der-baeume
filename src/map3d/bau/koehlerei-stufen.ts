// Köhlerei, Ausbaustufen 2–5 (s_charcoal): Der Meiler steht jetzt auf einem gemauerten Rund und wächst in die Breite. Aus dem Holzmagazin rollen
// Scheite in den Aufzugswagen, er fährt die schräge Bahn hinauf und kippt sie oben in den Schlot. Unten hebt sich das Tor, fertige Holzkohle
// rutscht über die Rutsche in den Wagen, und der fährt sie ins Kohlenhaus. Ringsum schwelen immer mehr kleinere Meiler, der Kohlenvorrat wächst mit.
// Erde und Soden decken die Meiler der Bronzezeit und der Antike, danach kommen Kuppeln aus Backstein und zuletzt eine Haube aus Kupfer.
// Meter (Platz 5,4 bis 8 m), Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { chute } from './baustoff';
import * as B from './bronze';
import { addSoftSmoke } from './effekte';
import { swarm } from './esse';
import { cycle, pour, track } from './fliessen';
import { fitting, onCart } from './grube-stufen';
import { besidePier, light, lightFire, pier, way } from './haus-stufen';
import { hash01 } from './kit';
import { stoneOf } from './krieger-stufen';
import { paintOf, shuttleHouse, shuttleParts, style, type Shuttle } from './land-stufen';
import { wheelOf } from './lager-stufen';
import { coalFill, coalHeap, coalPiece, kilnFire } from './ofen';
import { domeAt, gateFrame, gateParts, kiln, kilnTop, mouthFire, mouthFront, rimOf, ventTop, type Gate, type Kiln, type Mouth } from './ofen-stufen';
import { BLUE as REN_BLUE } from './renaissance';
import { CART } from './stahl';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, pol, range, shade, TAU, tuft, v3, type V } from './teile';
import { bark, basket, dressYard, peeled, ROPE, urzeitMaterials, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße je Stufe ───────────────────────────────────

/** `k` = Mitte des Meilers, `r`/`h`/`cap` = Radius, Wand, Kuppel, `sill` = Höhe des Auslasses, `hz` = Mitte des Kohlenhauses, `side` = kleinere Meiler [x, z, r], `bin` = Kohlenlager rechts am Weg [Breite, z der Rückwand, Tiefe], `log` = Radius der Scheite. */
const Q = [
  { R: 5.2, k: [-2.15, 0.55], r: 2.05, h: 2.35, cap: 1.0, sill: 1.32, hz: -2.6, o: { w: 2.8, d: 2.7, H: 3.3 }, side: [[4.2, 0.3, 0.94]], bin: [1.36, 1.52, 2.05], log: 0.095, mag: [1.15, 1.15, 1.35] },
  { R: 6.05, k: [-2.5, 0.55], r: 2.35, h: 2.55, cap: 1.2, sill: 1.4, hz: -3.25, o: { w: 3.0, d: 3.0, H: 3.75 }, side: [[4.45, 0.3, 1.18], [-2.55, -3.75, 1.25]], bin: [1.75, 1.85, 2.35], log: 0.1, mag: [1.3, 1.25, 1.5] },
  { R: 6.95, k: [-2.85, 0.55], r: 2.65, h: 2.75, cap: 1.45, sill: 1.45, hz: -3.95, o: { w: 3.2, d: 3.4, H: 3.4, up: 0.9 }, side: [[5.05, -0.4, 1.42], [-2.95, -4.35, 1.5]], bin: [2.3, 2.25, 2.85], log: 0.108, mag: [1.45, 1.35, 1.65] },
  { R: 7.8, k: [-3.2, 0.5], r: 2.95, h: 2.95, cap: 1.75, sill: 1.5, hz: -4.65, o: { w: 3.4, d: 3.7, H: 3.35, up: 1.3 }, side: [[5.65, -1.65, 1.6], [-3.3, -5.05, 1.7], [6.0, 1.42, 1.25]], bin: [2.8, 2.95, 3.3], log: 0.115, mag: [1.6, 1.45, 1.8] },
] as const;
const q = (T: number) => Q[T - 2];
const RAIL0 = 0.5, footZ = (R: number, x: number) => Math.sqrt((R - 0.25) ** 2 - x ** 2) - 0.25;
const CYCLE = 46, RV = 0.42, LOGS = 6, LOG_L = 0.8;
const at = (T: number) => v3(q(T).k[0], 0, q(T).k[1]), laneX = (T: number) => q(T).k[0] + q(T).r + 1.95;
const out = (T: number): Mouth => ({ a: Math.PI / 2, w: 0.46, h: 0.74, y: q(T).sill, deep: 1.25, T: 0.2 });
const flues = (T: number): Mouth[] => [0.82, -0.82, -1.75, ...(T > 2 ? [2.55] : []), ...(T > 3 ? [-2.6] : [])].map((a) => ({ a, w: 0.24, h: 0.42, deep: 0.7, T: 0.17 }));
/** Schlot so hoch, dass die Bahn überall frei über der Kuppel liegt. */
const hvOf = (T: number): number => {
  const { R, k, r, h, cap } = q(T), m: Kiln = { r, h, cap, rv: RV, hv: 0, mouths: [], seed: 0 }, zf = footZ(R, k[0]) - k[1], zt = RV * 1.3 + 0.12; let top = h + cap + 0.45;
  for (let d = zt + 0.1; d < r + 0.15; d += 0.05) top = Math.max(top, RAIL0 + ((kilnTop(m, d) + 0.42 - RAIL0) * (zf - zt)) / (zf - d));
  return top - 0.3 - h - cap;
};
const main = (T: number): Kiln => ({ r: q(T).r, h: q(T).h, cap: q(T).cap, rv: RV, hv: hvOf(T), seed: 9000 + T * 100, dome: T < 4 ? 'earth' : T === 5 ? 'copper' : 'brick', mouths: [out(T), ...flues(T)], piers: T === 2 ? [-1.28, -2.3, 2.75] : [-1.28, -2.17, 3.1, ...(T > 3 ? [-0.43, 0.43] : [])] });
const small = (T: number, i: number): Kiln => { const r = q(T).side[i][2]; return { r, h: r * (T < 4 ? 0.5 : 0.72), cap: r * (T < 4 ? 0.85 : 0.8), rv: r * 0.2, hv: 0.14, seed: 9500 + T * 40 + i * 9, dome: T < 4 ? 'earth' : T === 5 ? 'copper' : 'brick', mouths: [{ a: i === 1 ? 0.95 : -0.75, w: 0.22, h: 0.4, deep: r * 0.55, T: 0.15 }] }; };

// ── Ablauf ──────────────────────────────────────────

const stop = (T: number) => q(T).k[1] - q(T).hz;
const cart = (T: number): Shuttle => ({ n: style(T), at: v3(laneX(T), 0, q(T).hz), ry: 0, T: CYCLE, o: { ...q(T).o, bays: 1, seed: 9200 + T * 40 }, stops: [[2, 0.15], [8, stop(T)], [27, stop(T)], [33, 0.15]], gate: [[0, 2, 7, 9], [24.6, 26.8, 33.4, 35.4]], load: (k) => coalBox(k, T) });
const POUR = 12, FLOW = 9;
const gate = (T: number): Gate => ({ n: style(T), name: 'kohle', at: at(T).add(v3(mouthFront(main(T), out(T)), q(T).sill, 0)), ry: Math.PI / 2, w: out(T).w, h: out(T).h, T: 0.2, foot: -q(T).sill, keys: [[10, 0], [11.4, 1], [22.4, 1], [23.8, 0]] });
const BOX = { w: 0.98, L: 1.5, h: 0.4 };
/** Wie voll der Wagen ist. */
const fill = (t: number) => { const u = cycle(t, CYCLE); return u > 36 ? 0 : track(u, [[POUR + 0.7, 0], [POUR + FLOW + 0.9, 1]]); };

/** Bahn: unten bei `z0`, oben am Schlot bei `z1`; `y` = Höhe der Schienen. */
function rail(T: number) {
  const { R, k } = q(T), zf = footZ(R, k[0]), zt = k[1] + RV * 1.3 + 0.12, y0 = RAIL0, y1 = ventTop(main(T)) + 0.3, slope = Math.atan2(y1 - y0, zf - zt), y = (z: number) => lerp(y0, y1, (zf - z) / (zf - zt));
  return { zf, zt, y, slope, a: zf - 0.5, e: zt + 0.42 * Math.cos(slope) };
}
const ride = (t: number) => track(cycle(t, CYCLE), [[8, 0], [20, 1], [27, 1], [38, 0]]);
const tipOf = (T: number, t: number) => (rail(T).slope + 0.85) * track(cycle(t, CYCLE), [[20.4, 0], [22.2, 1], [25, 1], [26.6, 0]]);
const carZ = (T: number, t: number) => { const r = rail(T); return lerp(r.a, r.e, ride(t)); };
const WH = 0.13, BED = 0.255;
/** Punkt im Kasten (bergauf = +s, quer = x, darüber = h) in Metern des Platzes. */
function inBox(T: number, t: number, x: number, h: number, s: number): { p: V; dir: V } {
  const r = rail(T), z = carZ(T, t), c = Math.cos(r.slope), n = Math.sin(r.slope), up = v3(0, c, n), along = v3(0, n, -c), hinge = v3(q(T).k[0], r.y(z), z).addScaledVector(up, BED).addScaledVector(along, 0.44), e = tipOf(T, t), d = along.clone().multiplyScalar(Math.cos(e)).addScaledVector(up, -Math.sin(e)), u = up.clone().multiplyScalar(Math.cos(e)).addScaledVector(along, Math.sin(e));
  return { p: hinge.addScaledVector(d, s - 0.44).addScaledVector(u, h).add(v3(x, 0, 0)), dir: d };
}
/** Magazin rechts neben dem Fuß der Bahn: Breite, Tiefe, Höhe. */
const magAt = (T: number) => v3(q(T).k[0] + 1.02 + q(T).mag[0] / 2, 0, rail(T).a + 0.02), SLOT = 0.92;

function moving(T: number): NonNullable<StageSpec['moving']> {
  const n = style(T), s = cart(T), r = rail(T), x0 = q(T).k[0], c = Math.cos(r.slope), o0 = v3(0, 0, 0), home = v3(x0, r.y(r.a), r.a), rope0 = (z: number) => v3(x0, r.y(z) + 0.09, z);
  const go = (o: THREE.Object3D, t: number, up = 0, along = 0) => { const z = carZ(T, t); o.position.set(0, r.y(z) - home.y + up * c + along * Math.sin(r.slope), -(z - home.z) - up * Math.sin(r.slope) + along * c); };
  return [
    ...shuttleParts(s, 'kohlen'), ...gateParts(gate(T), CYCLE),
    { name: 'kohle', at: o0, move: (o, t) => { const f = fill(t), p = onCart(s, t, 0.03); o.visible = f > 0.01; o.position.copy(p.p); o.rotation.x = p.pitch; o.scale.y = Math.max(0.02, f); }, build: (k) => heapIn(k, BOX.w - 0.1, BOX.L - 0.1, 0.36, 0.2, 9310) },
    // Aufzugswagen; +Z des Teils zeigt bergauf
    { name: 'aufzug', at: home, ry: Math.PI, move: (o, t) => { go(o, t); o.rotation.x = -r.slope; }, build: (k) => {
      const { b, x } = k, [m, mc] = fitting(k, n); for (const e of [-1, 1]) b.block(x.m.wood, e * 0.29, WH + 0.05, 0, 0.09, 0.1, 0.98, paintOf(n, e), 'z', 0.1); for (const z of [-0.3, 0.3]) b.block(m, 0, WH, z, 0.74, 0.05, 0.05, mc, 'x', 0); b.block(m, 0, WH + 0.05, 0.47, 0.6, 0.08, 0.06, mc, 'x', 0); b.block(m, 0, BED - 0.01, 0.42, 0.64, 0.05, 0.05, mc, 'x', 0);
    } },
    ...[-1, 1].map((e, i) => ({ name: `aufzugrad${i}`, at: home, ry: Math.PI, move: (o: THREE.Object3D, t: number) => { go(o, t, WH, e * 0.3); o.rotation.x = -(carZ(T, t) - home.z) / c / WH; }, build: (k: Kits) => { for (const u of [-1, 1]) k.b.within(frame(v3(u * 0.36, 0, 0)), () => wheelOf(k, n, WH)); } })),
    { name: 'kasten', at: home, ry: Math.PI, move: (o, t) => { go(o, t, BED, 0.44); o.rotation.x = tipOf(T, t) - r.slope; }, build: (k) => {
      const { b, x, far } = k, [m, mc] = fitting(k, n), W = 0.37, H = 0.36, w = (i: number) => shade(0xd2a066, i, 0.09), N = far ? 1 : 3;
      b.slab(x.m.wood, -W, W, 0, 0.04, -0.94, 0.03, w(1), { bev: 0, under: true });
      for (let i = 0; i < N; i++) { const a = 0.04 + (H * i) / N, e = 0.035 + (H * (i + 1)) / N; for (const s of [-1, 1]) b.slab(x.m.wood, s * W - 0.02, s * W + 0.02, a, e, -0.94, 0.03, w(i * 3 + s), { bev: 0.006, under: true }); b.slab(x.m.wood, -W, W, a, e, -0.96, -0.92, w(i + 20), { bev: 0.006 }); }
      for (const s of [-1, 1]) for (const z of [-0.9, -0.45, -0.02]) b.block(m, s * (W + 0.03), H / 2 + 0.02, z, 0.02, H + 0.06, 0.06, mc, 'y', 0);
    } },
    { name: 'aufzugseil', at: rope0(r.e), move: (o, t) => { const z = carZ(T, t) - 0.45 * c, top = rope0(r.zt); const L = Math.max(0.02, (z - r.zt) / c); o.position.copy(top).sub(rope0(r.e)); o.rotation.x = r.slope + Math.PI / 2; o.scale.y = L; }, build: (k) => k.b.tube(k.t.m.rope, [v3(0, 0, 0), v3(0, 1, 0)], [k.far ? 0.03 : 0.02], new THREE.Color(ROPE), 6) },
    { name: 'umlenkrolle', at: v3(x0, r.y(r.zt) - 0.02, r.zt), move: (o, t) => { o.rotation.x = carZ(T, t) / c / 0.11; }, build: (k) => wheelOf(k, n, 0.11) },
    { name: 'haspel', at: v3(x0, 0.36, r.zf - 0.02), move: (o, t) => { o.rotation.x = -carZ(T, t) / c / 0.12; }, build: (k) => {
      const { b, x, far } = k, [m, mc] = fitting(k, n), rr = 0.3 + T * 0.03, X = -0.66; b.within(frame(o0, 0, 0, Math.PI / 2), () => { b.lathe(x.m.wood, [[0.001, -0.42], [0.05, -0.42], [0.05, -0.16], [0.17, -0.16], [0.17, -0.12], [0.115, -0.11], [0.115, 0.11], [0.17, 0.12], [0.17, 0.16], [0.05, 0.16], [0.05, 0.76], [0.001, 0.76]], far ? 15 : 14, (_a, i) => (i > 3 && i < 8 ? new THREE.Color(ROPE) : shade(0x9a6f48, i, 0.05))); });
      for (let i = 0; i < 6; i++) { const e = (i / 6) * TAU, p = v3(X, Math.cos(e) * rr, Math.sin(e) * rr); b.beam(x.m.wood, v3(X, 0, 0), p.clone().multiplyScalar(1).add(v3(0, Math.cos(e) * 0.12, Math.sin(e) * 0.12)), 0.045, 0.05, paintOf(n, i), { up: v3(1, 0, 0), bevel: 0.15 }); }
      b.within(frame(v3(X, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m, [[rr - 0.03, -0.025], [rr + 0.02, -0.025], [rr + 0.02, 0.025], [rr - 0.03, 0.025], [rr - 0.03, -0.025]], far ? 24 : 26, () => mc));
    } },
  ];
}

// ── Festes ──────────────────────────────────────────

/** Kasten auf dem Wagen. */
function coalBox(k: Kits, T: number) {
  const { b, x, far } = k, n = style(T), [m, mc] = fitting(k, n), { w, L, h } = BOX, N = far ? 1 : 2;
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const y0 = (h * i) / N + 0.004, y1 = (h * (i + 1)) / N - 0.004; b.slab(x.m.wood, (s * w) / 2 - 0.025, (s * w) / 2 + 0.025, y0, y1, -L / 2, L / 2, shade(0xc99a62, i * 3 + s, 0.09), { bev: 0.008 }); b.slab(x.m.wood, -w / 2, w / 2, y0, y1, (s * L) / 2 - 0.025, (s * L) / 2 + 0.025, shade(0xc99a62, i * 5 + s + 9, 0.09), { bev: 0.008 }); }
  for (const s of [-1, 1]) for (const z of [-L / 2, 0, L / 2]) b.block(m, s * (w / 2 + 0.03), h / 2, z, 0.025, h + 0.03, 0.08, mc, 'y', 0);
}
/** Kohle in einem Kasten: Hügel mit Stücken darauf; Höhe `h` am Rand, `h + top` in der Mitte. */
function heapIn(k: Kits, w: number, d: number, h: number, top: number, seed: number, size = 0.07) {
  const { b, t, far } = k, y = (x: number, z: number) => h + top * (1 - Math.pow(Math.abs(x / (w / 2)), 2)) * (1 - Math.pow(Math.abs(z / (d / 2)), 2)), nx = far ? 2 : 6, nz = far ? 2 : 6;
  b.grid(t.m.stone, range(-w / 2, w / 2, nx), range(-d / 2, d / 2, nz), (x, z) => ({ p: v3(x, y(x, z) - 0.02, z), uv: [x, z], c: new THREE.Color(0x3c393d) }), { flip: true });
  for (const s of [-1, 1]) { b.quad(t.m.stone, v3(-w / 2, 0, (s * d) / 2), v3(w / 2, 0, (s * d) / 2), v3(w / 2, h, (s * d) / 2), v3(-w / 2, h, (s * d) / 2), new THREE.Color(0x3c393d)); }
  if (!far) { const N = Math.round(w * d * 62); for (let i = 0; i < N; i++) { const x = (hash01(seed + i * 3) - 0.5) * (w - 0.08), z = (hash01(seed + i * 3 + 1) - 0.5) * (d - 0.08); coalPiece(t, v3(x, y(x, z), z), size * (0.6 + hash01(seed + i) * 0.5), seed + i * 7); } }
}
/** Grassoden auf einer Erdkuppel. */
function sods(k: Kits, m: Kiln, green: number) {
  const { b, t, far } = k, earth = new THREE.Color(0xb48e62), char = new THREE.Color(0x86705c), moss = new THREE.Color(0xa2b25a);
  if (far) return;
  const rows = Math.round(m.cap * 5.4); for (let j = 0; j < rows; j++) {
    const u = lerp(0.03, 0.66, j / (rows - 1)), [r, y] = domeAt(m, u), [r1, y1] = domeAt(m, u + 0.05), tilt = Math.atan2(r - r1, y1 - y), N = Math.round((TAU * r) / 0.36);
    for (let i = 0; i < N; i++) { const s = m.seed + j * 97 + i * 3, a = ((i + (j % 2) * 0.5 + (hash01(s) - 0.5) * 0.5) / N) * TAU, g = hash01(s + 2) < green * (1 - u * 0.7);
      b.within(frame(pol(a, r + 0.02, y), a, -tilt + 0.1, (hash01(s + 1) - 0.5) * 0.4), () => { b.blob(t.m.parts.mound, v3(0, 0, 0), 0.21 + hash01(s + 8) * 0.05, 0.16, 0.075, earth.clone().lerp(char, hash01(s + 1) * 0.6).lerp(moss, g ? 0.8 : 0.1), s, 0.7, 0.1, 8, 4); if (g && hash01(s + 4) > 0.45) b.within(frame(v3(0, 0.02, 0.05), 0, 0.9), () => tuft(b, t.m.parts, 0, 0, 0.1 + hash01(s + 4) * 0.07, s, hash01(s + 5) > 0.93 ? 0xfaf4e4 : undefined)); });
    }
  }
}
/** Schräge Bahn: Schienen auf Schwellen, darunter Pfosten oder gemauerte Pfeiler, oben die Umlenkrolle, unten die Haspel. */
function lift(k: Kits, T: number) {
  const { b, x, t, far } = k, n = style(T), r = rail(T), X = q(T).k[0], { mat, c } = stoneOf(k, n), [m, mc] = fitting(k, n), wood = (i: number) => paintOf(n, i), P = (e: number, z: number, d = 0) => v3(X + e, r.y(z) + d, z), slope = v3(0, Math.cos(r.slope), Math.sin(r.slope)), KM = main(T);
  for (const e of [-1, 1]) { b.beam(x.m.wood, P(e * 0.36, r.zf, -0.13), P(e * 0.36, r.zt, -0.13), 0.13, 0.17, wood(e), { up: slope, bevel: 0.1 }); b.beam(m, P(e * 0.36, r.zf, -0.02), P(e * 0.36, r.zt, -0.02), 0.06, 0.035, mc, { up: slope, bevel: 0 }); }
  const L = (r.zf - r.zt) / Math.cos(r.slope), N = far ? 4 : Math.round(L / 0.42); for (let i = 0; i <= N; i++) { const z = lerp(r.zf - 0.05, r.zt + 0.05, i / N); b.block(x.m.wood, X, r.y(z) - 0.24, z, 0.98, 0.1, 0.13, shade(0xb98d5e, i, 0.08), 'x', 0.12); }
  // Stützen bis auf den Boden, solange sie vor dem Meiler stehen
  const zw = q(T).k[1] + KM.r + 0.45, S = Math.max(1, Math.round((r.zf - zw) / 1.15)); for (let i = 0; i <= S; i++) {
    const z = lerp(r.zf - 0.42, zw, i / S), y = r.y(z) - 0.3; if (y < 0.4) continue;
    if (n === 3) for (const e of [-1, 1]) { b.block(x.m.wood, X + e * 0.42, y / 2 + 0.08, z, 0.15, y - 0.1, 0.15, wood(5 + e), 'y', 0.12); t.pebble(v3(X + e * 0.42, 0.06, z), 0.2, 0.14, 0.2, 9400 + i + e); } else { b.slab(mat, X - 0.5, X + 0.5, 0, 0.2, z - 0.24, z + 0.24, c(i * 5), { bev: 0.03 }); const M = far ? 1 : Math.max(1, Math.round((y - 0.2) / 0.36)); for (let j = 0; j < M; j++) b.slab(mat, X - 0.42, X + 0.42, lerp(0.2, y, j / M) + 0.003, lerp(0.2, y, (j + 1) / M) - 0.003, z - 0.17, z + 0.17, c(i * 5 + j + 1), { bev: 0.025 }); }
    if (n === 3 && y > 0.9) b.beam(x.m.wood, v3(X - 0.42, 0.3, z), v3(X + 0.42, y - 0.1, z), 0.08, 0.08, wood(9), { bevel: 0.15 });
  }
  // Auflager oben am Kranz des Schlots
  for (const e of [-1, 1]) { const [rr] = [RV * 1.25]; b.beam(m, v3(X + e * 0.3, ventTop(KM) - 0.12, q(T).k[1] + Math.sqrt(rr * rr - 0.09)), P(e * 0.36, r.zt + 0.02, -0.2), 0.08, 0.08, mc, { bevel: 0 }); b.beam(x.m.wood, P(e * 0.36, r.zt + 0.7, -0.24), v3(X + e * 0.4, ventTop(KM) - KM.hv - 0.18, q(T).k[1] + 0.88), 0.1, 0.1, wood(12), { bevel: 0.12 }); }
  // Rücklauf des Seils unter der Bahn und Lager der Haspel
  b.tube(t.m.rope, [P(0, r.zt + 0.02, -0.13), P(0, (r.zt + r.zf) / 2, -0.32), v3(X, 0.36 + 0.11, r.zf - 0.06)], [far ? 0.03 : 0.018], new THREE.Color(ROPE), 5); for (const e of [-1, 1]) b.block(m, X + e * 0.16, r.y(r.zt) - 0.05, r.zt, 0.04, 0.16, 0.22, mc, 'y', 0);
  for (const e of [-0.44, 0.38]) { b.slab(mat, X + e - 0.09, X + e + 0.09, 0, 0.3, r.zf - 0.18, r.zf + 0.16, c(e * 30), { bev: 0.03 }); b.block(m, X + e, 0.36, r.zf - 0.02, 0.12, 0.16, 0.16, mc, 'x', 0.1); }
}
/** Holzmagazin: gemauerter Kasten voller Scheite, unten links der Auslauf mit Rutsche zum Aufzug. */
function magazine(k: Kits, T: number) {
  const { b, x, t, far } = k, n = style(T), { mat, c } = stoneOf(k, n), [m, mc] = fitting(k, n), [w, d, h] = q(T).mag, p = magAt(T), r = q(T).log, f = 0.5, T0 = 0.16, col = (s: number) => (n === 3 ? shade(0xf0d6a6, s, 0.05) : c(s));
  b.within(frame(p), () => {
    const wall = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, s: number) => { const N = far ? 1 : Math.max(1, Math.round((y1 - y0) / 0.32)); for (let j = 0; j < N; j++) b.slab(mat, x0, x1, lerp(y0, y1, j / N) + 0.002, lerp(y0, y1, (j + 1) / N) - 0.002, z0, z1, col(s + j), { bev: 0.02 }); };
    wall(w / 2 - T0, w / 2, 0, h * 0.92, -d / 2, d / 2, 1); for (const s of [-1, 1]) wall(-w / 2, w / 2 - T0, 0, h * 0.92, s > 0 ? d / 2 - T0 : -d / 2, s > 0 ? d / 2 : -d / 2 + T0, 20 + s * 9);
    wall(-w / 2, -w / 2 + T0, 0, f + 0.14, -d / 2 + T0, d / 2 - T0, 40); wall(-w / 2, -w / 2 + T0, SLOT, h * 0.92, -d / 2 + T0, d / 2 - T0, 44); b.slab(mat, -w / 2 - 0.05, w / 2 + 0.05, h * 0.92, h, -d / 2 - 0.05, -d / 2 + T0 + 0.03, n === 3 ? new THREE.Color(B.RED) : c(60), { bev: 0.03, under: true }); b.slab(mat, -w / 2 - 0.05, w / 2 + 0.05, h * 0.92, h, d / 2 - T0 - 0.03, d / 2 + 0.05, n === 3 ? new THREE.Color(B.RED) : c(61), { bev: 0.03, under: true });
    // Schräger Boden im Auslauf, innen liegen schon die nächsten Scheite
    b.beam(x.m.wood, v3(w / 2 - T0, f + 0.42, 0), v3(-w / 2 - 0.36, f + 0.09, 0), d - 0.34, 0.05, shade(0xb98d5e, 3), { up: v3(0, 1, 0), bevel: 0 }); for (const s of [-1, 1]) b.beam(x.m.wood, v3(-w / 2 + 0.02, f + 0.26, s * (d / 2 - 0.2)), v3(-w / 2 - 0.36, f + 0.16, s * (d / 2 - 0.2)), 0.05, 0.16, paintOf(n, s), { bevel: 0.1 });
    for (const s of [-1, 1]) b.beam(m, v3(-w / 2 - 0.3, f + 0.08, s * (d / 2 - 0.24)), v3(-w / 2 + 0.03, 0.18, s * (d / 2 - 0.24)), 0.05, 0.05, mc, { bevel: 0 });
    const L = d - 2 * T0 - 0.06, log = (X: number, y: number, s: number, rr: number) => t.log(v3(X, y, -L / 2), v3(X + (hash01(s) - 0.5) * 0.04, y, L / 2), rr, rr * 0.96, { mat: hash01(s + 1) > 0.5 ? t.m.bark : t.m.wood, tint: hash01(s + 1) > 0.5 ? bark(s) : peeled(s), seed: s, seg: far ? 6 : 9, rings: 1 });
    if (!far) for (let i = 0; i < 2; i++) log(-w / 2 + T0 + 0.35 + i * 0.22, f + 0.4 + i * 0.06, 9420 + i, r);
    const W = w - T0 * 2, N = far ? 3 : Math.floor(W / (r * 2.1)); for (let j = 0; j < 3; j++) for (let i = 0; i < N - j; i++) log(lerp(-W / 2 + r, W / 2 - r, (i + j * 0.5) / (N - 1)), h * 0.9 + j * r * 1.75, 9440 + j * 9 + i, far ? W / 6.2 : r);
    if (!far) b.quad(t.m.stone, v3(-W / 2, h * 0.86, d / 2 - T0), v3(W / 2, h * 0.86, d / 2 - T0), v3(W / 2, h * 0.86, -d / 2 + T0), v3(-W / 2, h * 0.86, -d / 2 + T0), new THREE.Color(0x6a4c34));
  });
}
/** Kohlenlager rechts am Weg: Seine linke Mauer endet am Torpfeiler, die rechte ist kürzer und folgt dem Rand des Platzes. Der Haufen fällt nach vorn ab. */
const binX = (T: number) => laneX(T) + 1.05, BIN_H = (T: number) => 0.8 + T * 0.14;
/** Tiefe des Lagers bei `u` (−1 am Weg, 1 außen). */
const binD = (T: number, u: number) => q(T).bin[2] * (1 - 0.18 * (u + 1));
function bunker(k: Kits, T: number) {
  const { b, t, far } = k, n = style(T), { mat, c } = stoneOf(k, n), [w, z0, d] = q(T).bin, h = BIN_H(T), TW = 0.2, col = (s: number) => (n === 3 ? shade(0xf0d6a6, s, 0.05) : c(s)), cap = (s: number) => (n === 3 ? new THREE.Color(B.RED) : c(s));
  b.within(frame(v3(binX(T) + w / 2, 0, z0)), () => {
    const N = far ? 1 : Math.round(h / 0.3), zP = PIERS(T)[1].z - z0 - 0.1;
    for (let j = 0; j < N; j++) {
      const y0 = (h * j) / N + 0.002, y1 = (h * (j + 1)) / N - 0.002;
      for (let i = 0, M = far ? 1 : Math.round(w / 0.6); i < M; i++) b.slab(mat, lerp(-w / 2, w / 2, i / M) + 0.003, lerp(-w / 2, w / 2, (i + 1) / M) - 0.003, y0, y1, -TW, 0, col(j * 7 + i), { bev: 0.02 });
      // links gleich hoch bis an den Pfeiler, rechts abgetreppt
      for (const s of [-1, 1]) { const L = s < 0 ? zP : binD(T, 1) * (1 - 0.35 * (j / N)), M = far ? 1 : Math.max(1, Math.round(L / 0.7)); if (s < 0 && y0 > 0.62) continue; for (let i = 0; i < M; i++) b.slab(mat, s > 0 ? w / 2 : -w / 2 - TW, s > 0 ? w / 2 + TW : -w / 2, y0, s < 0 && y1 > 0.62 ? 0.62 : y1, (i ? (L * i) / M : -TW) + 0.003, (L * (i + 1)) / M - 0.003, col(j * 5 + s + 30 + i * 3), { bev: 0.02 }); }
    }
    b.slab(mat, -w / 2 - TW - 0.05, w / 2 + TW + 0.05, h, h + 0.12, -TW - 0.05, 0.05, cap(50), { bev: 0.03, under: true });
    b.slab(mat, -w / 2 - TW - 0.05, -w / 2 + 0.05, 0.62, 0.74, 0.05, zP, cap(51), { bev: 0.03, under: true });
    // Hang aus Kohle: hinten hoch, vorn flach; am Weg bleibt er unter der Mauerkrone
    const y = (u: number, v: number) => Math.min(h * 0.98, lerp(0.56, h * 0.98, smoothstep(u, -1, -0.3))) * Math.pow(1 - v, 0.7) * (1 - 0.16 * Math.pow(Math.max(0, u), 3)) - 0.01, P = (u: number, v: number) => v3((u * w) / 2, y(u, v), v * (binD(T, u) + 0.1));
    b.grid(t.m.stone, range(-1, 1, far ? 4 : 10), range(0, 1, far ? 3 : 10), (u, v) => ({ p: P(u, v).add(v3(0, -0.03, 0)), uv: [u, v], c: new THREE.Color(0x3a373b) }), { flip: true });
    if (!far) for (let i = 0, M = Math.round(w * d * (92 - T * 7)); i < M; i++) { const u = (hash01(i + 933) - 0.5) * 1.9, v = hash01(i + 533) * 0.97; coalPiece(t, P(u, v), 0.05 + T * 0.005 + hash01(i + 33) * 0.07, 9600 + i * 7); }
    // am Fuß liegen die Stücke dichter und decken den Rand
    if (!far) for (let i = 0, M = Math.round(w * 46); i < M; i++) { const u = (hash01(i + 1733) - 0.5) * 1.92, v = 0.76 + 0.27 * Math.sqrt(hash01(i + 1333)); coalPiece(t, P(u, Math.min(1, v)).add(v3(0, 0.02, Math.max(0, v - 1) * 3)), 0.05 + hash01(i + 83) * 0.06, 12100 + i * 7); }
    for (let i = 0; i < T - 1; i++) { const u = T === 2 ? 0.3 : lerp(-0.45, 0.72, i / (T - 2)); b.within(frame(v3((u * w) / 2, 0, binD(T, u) + 0.42), i), () => { basket(t, 0.24, 0.32, 9700 + i, false, 0x4a474a); coalFill(t, 0.24, 0.32, 9710 + i * 200); }); }
  });
}
const PIERS = (T: number) => [-1, 1].map((e) => { const x = laneX(T) + e * 0.95; return v3(x, 0, Math.sqrt((q(T).R - 0.4) ** 2 - x * x)); });
const LAMPS = (T: number) => [v3(laneX(T) - 1.0, 0, q(T).k[1] + 2.45), v3(laneX(T) + 1.05, 0, q(T).k[1] - 0.25)];

const build = (T: number) => (k: Kits) => {
  const n = style(T), { R, sill, side, k: [X, Z], bin } = q(T), rim = rimOf(R, 931), M = main(T), g = gate(T), lx = laneX(T), black = new THREE.Color(0x6e6058), bx = binX(T) + bin[0] / 2, bz = bin[1] + bin[2] / 2;
  yard(k.t, R, rim, (x, z, c) => { const d = Math.max(1 - smoothstep(Math.hypot(x - bx, z - bz), bin[2] * 0.45, bin[2] * 0.45 + 1.2), 0.6 * (1 - smoothstep(Math.hypot(x - X, z - Z), M.r, M.r + 0.9)), ...side.map(([a, e, r]) => 0.6 * (1 - smoothstep(Math.hypot(x - a, z - e), r, r + 0.6)))); c.lerp(black, 0.62 * d); return 1.12; });
  way(k, n, lx - 0.78, lx + 0.78, q(T).hz + q(T).o.d / 2 + 1.72, PIERS(T)[0].z + 0.1, 9050);
  shuttleHouse(k, cart(T));
  k.b.within(frame(v3(X, 0, Z)), () => { kiln(k, n, M); if (T < 4) sods(k, M, 0.75); });
  for (const [i, [x, z]] of side.entries()) k.b.within(frame(v3(x, 0, z)), () => { const s = small(T, i); kiln(k, n, s); if (T < 4) sods(k, s, 0.7); });
  // Auslass: Kohle liegt schon bereit, Rutsche bis über den Wagen
  const x0 = X + mouthFront(M, out(T)); coalHeap(k.t, v3(x0 - 0.85, sill, Z), 0.42, 0.46, 0.1, 9060); gateFrame(k, g);
  chute(k.M, v3(x0 + 0.0, sill - 0.015, Z), v3(lx - BOX.w / 2 + 0.1, CART.bed + BOX.h + 0.12, Z), 0.8, 9070); for (const e of [-1, 1]) { const xs = lx - BOX.w / 2 - 0.32, [mt, mc] = fitting(k, n); k.b.beam(mt, v3(xs, CART.bed + BOX.h + 0.18, Z + e * 0.36), v3(xs - 0.12, 0, Z + e * 0.44), 0.06, 0.06, mc, { bevel: 0 }); }
  lift(k, T); magazine(k, T); bunker(k, T);
  PIERS(T).forEach((p, i) => pier(k, n, p, 1.3 + T * 0.14, 0.44 + T * 0.03, 9080 + i)); LAMPS(T).forEach((p, i) => light(k, n, p, 9090 + i));
  dressYard(k.t, R, rim, 60, 70, (x, z) => Math.hypot(x, z) < R - 0.1 && Math.hypot(x - X, z - Z) > M.r + 0.3 && !(Math.abs(x - lx) < 1.7 && z < 1) && Math.abs(x - lx) > 0.9 && !(x > binX(T) - 0.4 && z > bin[1] - 0.4) && !(Math.abs(x - X) < 2.6 && z > 1.5) && side.every(([a, e, r]) => Math.hypot(x - a, z - e) > r + 0.2));
};

// ── Stufen ──────────────────────────────────────────

const stage = (T: number, colors: [number, number]): StageSpec => {
  const n = style(T), M = main(T), K = at(T), r = rail(T), lx = laneX(T), P = PIERS(T), zP = P[0].z, x0 = K.x + mouthFront(M, out(T)), wx = K.x - 1.3 - T * 0.03, chuteZ = K.z + 1.0;
  return {
    key: `koehlerei-${T}`, distance: 42 + T * 4, build: build(T), moving: moving(T), fires: LAMPS(T).map((p) => lightFire(n, p)),
    flags: P.map((p, i) => ({ at: i ? v3(binX(T) + q(T).bin[0] / 2, BIN_H(T) + 0.1, q(T).bin[1] - 0.1) : besidePier(p, 0.44 + T * 0.03, -1), top: i ? 1.75 + T * 0.12 : 2.7 + T * 0.25, len: 0.95, h: 0.5, dir: (i ? 1 : -1) as 1 | -1, color: colors[i] })),
    work: [
      { at: [lx - 0.95, chuteZ], face: Math.PI, job: 'harkt die Holzkohle aus dem Meiler in den Wagen', path: [[lx - 0.2, zP - 0.3], [lx - 0.2, chuteZ + 0.6], [lx - 0.95, chuteZ]] },
      { at: [wx, r.zf - 0.42], face: Math.PI / 2, job: 'dreht die Haspel und zieht das Holz nach oben', path: [[wx - 0.1, r.zf - 0.1], [wx, r.zf - 0.42]] },
    ],
    effects: (g, day, anims, kit) => {
      kilnFire(g, kit, day, anims, [...flues(T).map((o) => mouthFire(M, o, 0.22, K)), ...q(T).side.map(([x, z], i) => { const s = small(T, i); return mouthFire(s, s.mouths[0], 0, v3(x, 0, z)); })]);
      addSoftSmoke(g, day, anims, K.clone().setY(ventTop(M) - 0.1), { opacity: 0.6, size: 1.5 + T * 0.12, height: 4 });
      for (const [i, [x, z]] of q(T).side.entries()) addSoftSmoke(g, day, anims, v3(x, ventTop(small(T, i)) - 0.05, z), { opacity: 0.42, size: 0.9, height: 2.6 });
      pour(g, anims, [v3(x0 - 0.8, q(T).sill + 0.3, K.z), v3(x0, q(T).sill + 0.03, K.z), v3(lx - BOX.w / 2 + 0.08, CART.bed + BOX.h + 0.16, K.z), v3(lx - 0.05, CART.bed + 0.32, K.z)], { n: 220, size: 0.095, tones: [0x4a474a, 0x3d3b40, 0x5a5553], time: 1.5, during: FLOW, width: 0.66, seed: 9800, age: (t) => cycle(t, CYCLE) - POUR });
      // Scheite: aus dem Magazin in den Kasten, hinauf und in den Schlot
      const m = urzeitMaterials(kit, false), R0 = q(T).log, wood = swarm(g, LOGS, (b) => { b.lathe(m.bark, [[R0, -LOG_L / 2], [R0 * 1.02, 0], [R0, LOG_L / 2]], 10, (a) => shade(0xc89868, Math.floor(a * 3), 0.1)); for (const s of [-1, 1]) b.lathe(m.wood, s > 0 ? [[R0, LOG_L / 2], [0.001, LOG_L / 2]] : [[0.001, -LOG_L / 2], [R0, -LOG_L / 2]], 10, (_a, i) => shade(0xf2cf9a, i, 0.05)); }), Y = v3(0, 1, 0), quat = new THREE.Quaternion(), down = v3(0, -1, 0);
      const p0 = magAt(T), w = q(T).mag[0], vent = v3(K.x, ventTop(M), K.z), slot = (i: number) => (i < 3 ? [(i - 1) * R0 * 2.1, 0.04 + R0] : i < 5 ? [(i - 3.5) * R0 * 2.1, 0.04 + R0 * 2.78] : [0, 0.04 + R0 * 4.5]);
      anims.push((t) => {
        const u = cycle(t, CYCLE); for (let i = 0; i < LOGS; i++) {
          const [sx, sh] = slot(i), t0 = 0.4 + i * 1.05, box = inBox(T, t, sx, sh, 0.02), fall = 21.9 + i * 0.12;
          if (u < t0 || u > 25) { wood.hide(i); continue; }
          if (u < t0 + 1.7) { // rollt über die Rutsche und fällt in den Kasten
            const e = (u - t0) / 1.7, a = v3(p0.x - w / 2 + 0.35, 0.5 + 0.36 + R0, p0.z), c = v3(p0.x - w / 2 - 0.36, 0.5 + 0.12 + R0, p0.z), p = e < 0.65 ? a.lerp(c, Math.pow(e / 0.65, 1.6)) : c.lerp(box.p, (e - 0.65) / 0.35), roll = quat.setFromUnitVectors(Y, e < 0.65 ? v3(0, 0, -1) : v3(0, 0, -1).lerp(box.dir, (e - 0.65) / 0.35).normalize()); if (e >= 0.65) p.y += 0.12 * Math.sin(((e - 0.65) / 0.35) * Math.PI);
            wood.put(i, p, roll.multiply(new THREE.Quaternion().setFromAxisAngle(Y, e * 6))); continue;
          }
          if (u < fall) { wood.put(i, box.p, quat.setFromUnitVectors(Y, box.dir)); continue; }
          const e = (u - fall) / 1.1; if (e >= 1) { wood.hide(i); continue; } const mouth = vent.clone().add(v3(sx * 0.55, 0.42, 0.12)), a = inBox(T, Math.floor(t / CYCLE) * CYCLE + fall, sx, sh, 0.02);
          if (e < 0.55) wood.put(i, a.p.lerp(mouth, Math.pow(e / 0.55, 1.4)), quat.setFromUnitVectors(Y, a.dir.lerp(down, e / 0.55).normalize())); else wood.put(i, mouth.add(v3(0, -1.3 * Math.pow((e - 0.55) / 0.45, 1.3), -0.12)), quat.setFromUnitVectors(Y, down));
        }
        wood.done();
      });
    },
  };
};
export const KOEHLEREI_STUFEN: Stages = { 2: stage(2, [B.RED, B.BLUE]), 3: stage(3, [A.RED, A.BLUE]), 4: stage(4, [0x3f7a45, 0xb5392f]), 5: stage(5, [0xb5392f, REN_BLUE]) };
