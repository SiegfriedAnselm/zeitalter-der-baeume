// Sandgrube (Epoche 5, r_sand): eine echte Grube mit hoher, geschichteter Sandwand, in der Uferschwalben nisten. Vom Hang rutscht Sand nach
// und über eine Rinne in den Kübel. Ein Tretrad hebt ihn, der Drehkran schwenkt über den Rand und kippt ihn auf das schräge Sieb: Der Kies
// rollt außen herunter auf den Haufen, der feine Sand fällt durch, rutscht in den Karren und rollt ins Sandhaus. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import { landHole } from '../boden';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { antikModel, buildAntikYard, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { barrow, cartHut, chute, crate, plankway, ropeDrum, SAND, SAND_GRAINS, SAND_PALE, SAND_RUST, SAND_WET, sandHeap, sandStream, shovel, treadWheel, trestle, truck, TRUCK, truckWheel, truckWheels, tub } from './baustoff';
import { cord, IRON_DARK, piece, stretch, swarm } from './esse';
import { ladder } from './fels';
import { cycle, pour, ribbon, slide, track, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { torchFlame, torchPost, type Hof } from './landgut';
import { IRONWORK, OAK, OAK_DARK, OAK_LIGHT, QUOIN, ROOF, treeShield } from './mittelalter';
import { bush, fir } from './natur';
import { hofOf, sheave } from './stahl';
import { frame, pick, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { boulder, dressYard, yard } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 7.8, rim = (a: number) => 7.45 + 0.15 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 9101) - 0.5) * 0.45;
/** Mitte und Sohle der Grube, Radius des Lochs im Gelände. */
const C = v3(-1.7, 0, -1.4), FLOOR = -1.6, HOLE = 4.35, TOP = 2.35;
const at = (a: number, r: number, y = 0) => pol(a, r, y).add(C), turn = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
/** Höhe der Kante über dem Hof: vorn ebenerdig, hinten die hohe Wand. */
const crest = (a: number) => { const g = turn(a - 0.12); return TOP * smoothstep(g, 1.5, 2.35) * (0.94 + 0.08 * Math.sin(a * 5 + 1)); };
const foot = (a: number) => 3.05 + 0.16 * Math.sin(a * 3 + 0.7) + 0.1 * Math.sin(a * 7 + 1.9);
const lip = (a: number) => foot(a) + lerp(0.95, 0.62, smoothstep(turn(a), 1.4, 2.2)) + 0.05 * Math.sin(a * 11);
/** Auslauf der Grubenflächen am Hofrand. */
const reach = (a: number) => { const d = pol(a, 1, 0), k = d.dot(C), max = R - 0.08; return -k + Math.sqrt(k * k + max * max - C.lengthSq()); };
// Rampe von vorn links in die Grube
const RA = -0.62, RD = pol(RA, 1, 0), RS = v3(RD.z, 0, -RD.x), R0 = 1.4, R1 = 4.7, RW = 0.6;
const ramp = (x: number, z: number): [number, number] => { const p = v3(x - C.x, 0, z - C.z); return [p.dot(RD), p.dot(RS)]; };
const rampY = (s: number) => FLOOR * (1 - clamp((s - R0) / (R1 - R0), 0, 1));
const onRamp = (s: number, q: number, up = 0) => C.clone().addScaledVector(RD, s).addScaledVector(RS, q).setY(rampY(s) + up);

/** Kran: Pfosten, Ausleger, Stellungen über Grube und Sieb. */
const P = v3(3.35, 0, -0.65), ARM = 4.05, ARM_Y = 4.75, DIG = v3(-0.14, FLOOR, -2.62), SIEVE = v3(1.52, 0, 3.0);
const angle = (q: V) => Math.atan2(q.x - P.x, q.z - P.z), A0 = angle(DIG), A1 = angle(SIEVE);
const WHEEL = v3(5.42, 1.42, -1.32), WR = 1.22, DRUM = 0.2, DZ = P.z - WHEEL.z;
const TUB = { r: 0.44, h: 0.62, ear: 0.4, bail: 0.62 };
/** Sieb und Rutsche darunter. */
const CZ = SIEVE.z, S0 = v3(2.12, 2.42, CZ), S1 = v3(0.72, 1.5, CZ), SW = 1.05, C0 = v3(0.72, 1.32, CZ), C1 = v3(2.32, 0.76, CZ), PILE = v3(0.22, 0, CZ);
const HX = 4.62, CARTX = 2.98, INX = 5.62, BOX = { w: 0.78, L: 1.14, h: 0.34 };

// ── Ablauf ──────────────────────────────────────────
const T = 44, SLIP = 7.5;
/** Kübel: Höhe des Bodens, Schwenk (0 Grube, 1 Sieb), Kippen, Füllung. */
const HIGH = 2.98, lift = (t: number) => track(cycle(t, T), [[9, FLOOR + 0.02], [17, HIGH], [26.5, HIGH], [35.5, FLOOR + 0.02]]);
const swing = (t: number) => track(cycle(t, T), [[14.6, 0], [20.2, 1], [25.2, 1], [31, 0]]);
const tip = (t: number) => track(cycle(t, T), [[20.8, 0], [23.6, 1], [24.4, 1], [25.8, 0]]);
const load = (t: number) => { const c = cycle(t, T); return c < 20 ? track(c, [[1.4, 0], [8.2, 1]]) : track(c, [[21.6, 1], [23.9, 0]]); };
/** Karren: Fahrt ins Sandhaus und zurück, Füllung. */
const cart = (t: number) => track(cycle(t, T), [[29, CARTX], [34, INX], [37.4, INX], [42, CARTX]]);
const cartLoad = (t: number) => { const c = cycle(t, T); return c > 35.5 ? 0 : track(c, [[22.8, 0], [27.6, 1]]); };
const arm = (t: number) => { const a = lerp(A0, A1, swing(t)); return P.clone().add(v3(Math.sin(a) * ARM, 0, Math.cos(a) * ARM)); };
/** Zapfen, an denen der Kübel kippt. */
const ear = (t: number) => { const c = cycle(t, T), s = 0.05 * Math.sin(t * 2.1) * track(c, [[9, 0], [12, 1], [19, 1], [21, 0], [26, 0], [28, 1], [34, 1], [35.5, 0]]); return arm(t).setY(lift(t) + TUB.ear).add(v3(s, 0, s * 0.6)); };

// ── Grube ───────────────────────────────────────────
const PALE = new THREE.Color(SAND_PALE), GOLDEN = new THREE.Color(SAND), RUST = new THREE.Color(SAND_RUST), WET = new THREE.Color(SAND_WET), HUMUS = new THREE.Color(0x7c5c3c);
/** Farbe der Schicht in Höhe `y`; `d` = Tiefe unter der Kante. */
function layer(y: number, d: number, n: number): THREE.Color {
  const q = y + (n - 0.5) * 0.24, band = (m: number, w: number) => smoothstep(q, m - w - 0.05, m - w) * (1 - smoothstep(q, m + w, m + w + 0.05));
  return GOLDEN.clone().lerp(PALE, 0.8 * Math.max(band(1.35, 0.16), band(0.35, 0.12), band(-0.75, 0.13))).lerp(RUST, 0.75 * Math.max(band(1.02, 0.07), band(0.05, 0.05), band(-0.42, 0.09), band(1.75, 0.04))).lerp(WET, smoothstep(-q, 1.0, 1.5) * 0.85).lerp(HUMUS, 1 - smoothstep(d + (n - 0.5) * 0.12, 0.16, 0.3));
}
/** Höhe der Grube ohne Rampe: Sohle, Schuttfuß im Schüttwinkel, steile Wand. */
function pitY(a: number, r: number): number {
  const f = foot(a), l = lip(a), c = crest(a), high = smoothstep(turn(a), 1.4, 2.2), talus = high * 0.95 * smoothstep(r, f - 1.25, f + 0.1);
  const k = clamp((r - f) / (l - f), 0, 1);
  return lerp(FLOOR + talus, c, lerp(k * k * (3 - 2 * k), Math.pow(k, 0.75), high));
}
const groundY = (a: number, r: number) => { const p = at(a, r), [s, q] = ramp(p.x, p.z), y = pitY(a, r), k = s > 0 ? 1 - smoothstep(Math.abs(q), RW + 0.08, RW + 0.5) : 0; return lerp(y, Math.min(rampY(s) - 0.03, 0), k); };
/** Grasrücken hinter der Wand. */
const bank = (a: number, r: number) => { const l = lip(a), e = reach(a), k = clamp((r - l) / Math.max(0.1, e - l), 0, 1); return crest(a) * (1 - smoothstep(k, 0.16, 1)) + 0.1 * Math.sin(r * 3 + a * 6) * crest(a) * 0.3 * k * (1 - k); };

function buildPit(h: Hof) {
  const { t, M, x } = h, { b, m } = M, hi = t.hi;
  const rs = hi ? [0.001, 0.7, 1.3, ...range(1.7, 4.15, 56), 4.45] : [0.001, 1.6, 2.4, 3.05, 3.5, 3.95, 4.45];
  b.grid(m.stone, range(0, TAU, hi ? 190 : 30), rs, (a0, r) => {
    const a = a0 % TAU, l = lip(a), p = at(a, r), y = groundY(a, Math.min(r, l)), n = soft(p.x * 1.1 + 40, p.z * 1.1 + 40, 9102), f = soft(p.x * 5 + 40, p.z * 5 + y * 5 + 40, 9103);
    const steep = hi ? clamp((groundY(a, r + 0.05) - groundY(a, r - 0.05)) * 3 - 0.35, 0, 1) : r > 3.1 && crest(a) > 0.3 ? 0.7 : 0;
    // Rinnen, die der Regen in die Wand gegraben hat; auf der Sohle feine Schaufelspuren
    const gully = steep * Math.pow(Math.abs(Math.sin(a * 13 + 0.7 * Math.sin(y * 2.4))), 4), dig = (1 - steep) * 0.045 * Math.sin(p.x * 6 + 2 * f) * Math.sin(p.z * 7 + n * 4) * smoothstep(-y, 0.2, 0.6);
    const c = layer(y, crest(a) - y, n).lerp(GOLDEN, (1 - steep) * 0.55);
    if (r > l - 0.02) c.copy(HUMUS);
    c.multiplyScalar(0.9 + 0.16 * f - 0.17 * gully);
    return { p: at(a, r + (hi ? gully * 0.13 - steep * 0.07 * (f - 0.5) : 0)).setY(y + dig - 0.16 * smoothstep(r, l - 0.02, l + 0.12)), uv: [p.x * 0.7 + p.z * 0.2, p.z * 0.7 + y * 0.8], c };
  }, { closed: true, flip: true });
  // Rand: vorn Erde, hinten der grüne Rücken, dessen Grasnarbe über die Kante hängt
  const grass = new THREE.Color(0x86a04c), lush = new THREE.Color(0x9ab356), earth = new THREE.Color(0xb28c5a);
  b.grid(m.parts.mound, range(0, TAU, hi ? 110 : 30), hi ? [0, 0.012, 0.05, ...range(0.1, 1, 15)] : [0, 0.04, 0.3, 0.6, 1], (a0, k) => {
    const a = a0 % TAU, c = crest(a), l = lip(a), over = 0.1 * smoothstep(c, 0.3, 1.2) * (0.6 + 0.8 * hash01(Math.round(a * 14))), end = Math.max(HOLE + 0.35, Math.min(reach(a), c > 0.05 ? 99 : 5.6)), r = k === 0 ? l - over + 0.03 : lerp(l - over, end, k), p = at(a, r), [s, q] = ramp(p.x, p.z);
    const n = soft(p.x * 1.4 + 40, p.z * 1.4 + 40, 9104), f = soft(p.x * 4 + 40, p.z * 4 + 40, 9105), y = k === 0 ? c - 0.2 : c > 0.05 ? bank(a, r) + 0.03 + (f - 0.5) * 0.14 * smoothstep(c, 0.1, 0.8) * (1 - smoothstep(k, 0.8, 1)) - 0.05 * smoothstep(k, 0.86, 1) : 0.022 - 0.1 * smoothstep(k, 0.45, 0.95);
    const cut = s > 0 && s < R1 + 0.2 ? 1 - smoothstep(Math.abs(q), RW + 0.08, RW + 0.5) : 0;
    return { p: p.setY(lerp(y, Math.min(y, rampY(s) - 0.05), cut)), uv: [p.x * 0.7, p.z * 0.7], c: earth.clone().lerp(GOLDEN, 0.25 * f).lerp(n > 0.5 ? lush : grass, Math.max(smoothstep(c, 0.12, 0.6), 0.35 * n)) };
  }, { closed: true, flip: true });
  // Niströhren der Uferschwalben im oberen Drittel der Wand
  if (hi) for (let i = 0; i < 13; i++) { const a = Math.PI + 0.1 + (hash01(i + 9110) - 0.5) * 1.5, y = crest(a) - 0.5 - hash01(i + 9130) * 0.42; let r = foot(a); while (groundY(a, r) < y && r < 4.4) r += 0.01; const n = pol(a, -1, 0.25).normalize(), q = at(a, r - 0.045, y); for (let e = 0; e < 10; e++) for (const g of [0, e, e + 1]) { const w = (g / 10) * TAU, rr = g === 0 ? 0 : 0.055; b.vertex(m.stone, q.clone().add(v3(Math.cos(a) * Math.sin(w) * rr, Math.cos(w) * rr * 0.8, -Math.sin(a) * Math.sin(w) * rr)), n, 0, 0, new THREE.Color(0x6a4a30)); } }
  // Bohlensteg
  for (const s of [1.7, 2.7, 3.7, 4.65]) b.beam(m.wood, onRamp(s, -0.66, 0.03), onRamp(s, 0.66, 0.03), 0.12, 0.09, shade(OAK_DARK, s * 9), { bevel: 0.1 });
  for (let i = 0; i < 4; i++) b.beam(m.wood, onRamp(R0 - 0.05, -0.42 + i * 0.28, 0.1), onRamp(R1 + 0.18, -0.42 + i * 0.28, 0.1), 0.265, 0.05, shade(OAK_LIGHT, i + 30, 0.13), { bevel: 0.08 });
  for (let s = R0 + 0.25; s < R1; s += hi ? 0.34 : 0.8) b.beam(m.wood, onRamp(s, -0.54, 0.14), onRamp(s, 0.54, 0.14), 0.05, 0.035, shade(OAK, s * 10), { bevel: 0 });
  // Sandhaufen, Schaufeln, Schubkarre auf der Sohle
  sandHeap(M, at(-1.6, 1.95, FLOOR - 0.03), 0.95, 0.62, 9140, SAND_PALE);
  shovel(M, at(-1.45, 1.35, FLOOR + 1.15), at(-1.5, 1.72, FLOOR + 0.16), 9141);
  barrow(M, frame(at(0.35, 1.25, FLOOR), -2.0), 9143, SAND);
  { const a = -2.35, r = foot(a); shovel(M, at(a, r - 0.75, FLOOR + 1.35), at(a, r - 0.35, FLOOR + 0.42), 9146); }
  { const a = 1.25; ladder(t, x, at(a, 2.75, FLOOR), at(a, lip(a) + 0.12, 0.62), v3(Math.cos(a), 0, -Math.sin(a)), 9150); }
  // Rinne vom Schuttfuß in den Kübel
  chute(M, v3(1.0, -0.42, -3.28), v3(0.22, FLOOR + TUB.h + 0.14, -2.82), 0.5, 9160);
  for (const s of [-1, 1]) b.beam(m.wood, v3(0.36, FLOOR - 0.05, -2.9 + s * 0.27), v3(0.36, FLOOR + TUB.h + 0.2, -2.9 + s * 0.27), 0.08, 0.08, shade(OAK_DARK, 9164 + s), { bevel: 0.1 });
}

// ── Kran, Tretrad, Sieb ─────────────────────────────
function buildCrane(h: Hof) {
  const { M } = h, { b, m } = M, w = (s: number) => shade(OAK, 9200 + s, 0.1), iron = new THREE.Color(IRON_DARK);
  b.within(frame(P), () => {
    b.slab(m.stone, -0.42, 0.42, -0.02, 0.26, -0.42, 0.42, pick(QUOIN, 9201), { bev: 0.03 });
    b.block(m.wood, 0, 1.75, 0, 0.32, 3.1, 0.32, w(1), 'y', 0.12);
    for (let k = 0; k < 4; k++) { const d = pol(k * (Math.PI / 2) + 0.2, 1, 0); b.beam(m.wood, d.clone().multiplyScalar(0.98).setY(0.06), d.clone().multiplyScalar(0.13).setY(1.95), 0.15, 0.15, w(3 + k), { bevel: 0.12 }); b.block(m.stone, d.x * 0.98, 0.05, d.z * 0.98, 0.34, 0.2, 0.34, pick(QUOIN, 9205 + k), 'y', 0.1); }
    for (const y of [2.3, 3.22]) b.block(m.iron, 0, y, 0, 0.36, 0.12, 0.36, iron, 'y', 0.12);
    b.within(frame(v3(0, 1.35, 0.18)), () => treeShield(M, 0.46, 0xb5472a, 9209));
  });
  for (const z of [-0.62, DZ + 0.42]) trestle(M, v3(WHEEL.x, 0, WHEEL.z + z), WHEEL.y, 0.72, 9210 + z * 5);
}
/** Drehbarer Oberbau; +Z zeigt zur Spitze. */
const jib = (h: Hof) => {
  const { b, m } = h.M, w = (s: number) => shade(OAK, 9230 + s, 0.1), iron = new THREE.Color(IRON_DARK);
  b.block(m.wood, 0, (ARM_Y + 3.3) / 2, 0, 0.26, ARM_Y + 0.3 - 3.3, 0.26, w(1), 'y', 0.12);
  for (const s of [-1, 1]) { b.beam(m.wood, v3(s * 0.17, ARM_Y, -1.15), v3(s * 0.11, ARM_Y + 0.02, ARM + 0.2), 0.1, 0.2, w(3 + s), { bevel: 0.1, w1: 0.08, h1: 0.14 }); b.beam(m.wood, v3(s * 0.13, 3.42, 0.08), v3(s * 0.13, ARM_Y - 0.06, 2.3), 0.09, 0.13, w(6 + s), { bevel: 0.1 }); b.beam(m.wood, v3(s * 0.13, 3.9, -0.06), v3(s * 0.15, ARM_Y - 0.06, -0.8), 0.08, 0.11, w(9 + s), { bevel: 0.1 }); }
  for (const z of [2.3, 1.2, ARM + 0.08]) b.block(m.wood, 0, ARM_Y - (z > 3 ? -0.12 : 0.1), z, 0.36, 0.08, 0.1, w(z * 9), 'x', 0.1);
  // Gegengewicht: Steinkiste am kurzen Arm
  b.within(frame(v3(0, ARM_Y - 0.62, -0.98)), () => { crate({ b, m }, 0.5, 0.42, 0, 0.42, 9240); for (let i = 0; i < (b.far ? 1 : 7); i++) b.blob(m.stone, v3((hash01(i) - 0.5) * 0.3, 0.4 + 0.05 * (i % 2), (hash01(i + 9) - 0.5) * 0.24), b.far ? 0.22 : 0.11, 0.08, b.far ? 0.18 : 0.1, pick(QUOIN, i), i, 0.8, 0.1, 7, 5); });
  for (const y of [3.36, ARM_Y + 0.17]) b.block(m.iron, 0, y, 0, 0.3, 0.09, 0.3, iron, 'y', 0.12);
  // Feste Umlenkrollen über dem Pfosten und an der Spitze
  for (const z of [0.02, ARM - 0.17]) b.within(frame(v3(0, ARM_Y + 0.04, z)), () => sheave(h.M, 0.17, 0.08, 9245));
};
const bucket = (h: Hof) => {
  const { b, m } = h.M;
  b.within(frame(v3(0, -TUB.ear, 0)), () => tub(h.M, TUB.r, TUB.h, 9250));
  for (const s of [-1, 1]) { b.block(m.iron, 0, 0, s * TUB.r, 0.12, 0.2, 0.05, new THREE.Color(IRON_DARK), 'y', 0.1); b.block(m.iron, 0, 0, s * (TUB.r + 0.05), 0.06, 0.06, 0.12, new THREE.Color(IRONWORK), 'z', 0.2); }
};
const bail = (h: Hof) => { const { b, m } = h.M, z = TUB.r + 0.09, c = new THREE.Color(IRONWORK); b.tube(m.iron, [v3(0, -0.03, -z), v3(0, 0.36, -z), v3(0, TUB.bail - 0.05, -0.16), v3(0, TUB.bail, 0), v3(0, TUB.bail - 0.05, 0.16), v3(0, 0.36, z), v3(0, -0.03, z)], [0.028], c, b.far ? 4 : 8); };

function buildSieve(h: Hof) {
  const { M } = h, { b, m } = M, w = (s: number) => shade(OAK, 9260 + s, 0.1), d = S1.clone().sub(S0).normalize(), z = S0.z;
  for (const s of [-1, 1]) {
    b.beam(m.wood, S0.clone().addScaledVector(d, -0.12).add(v3(0, 0.03, (s * SW) / 2)), S1.clone().addScaledVector(d, 0.1).add(v3(0, 0.03, (s * SW) / 2)), 0.07, 0.17, w(s), { bevel: 0.08 });
    for (const [px, py] of [[S0.x + 0.02, S0.y - 0.02], [S1.x - 0.02, S1.y - 0.02]]) { b.block(m.wood, px, py / 2, z + s * (SW / 2 + 0.09), 0.12, py + 0.1, 0.12, w(4 + s + px), 'y', 0.12); b.block(m.stone, px, 0.05, z + s * (SW / 2 + 0.09), 0.28, 0.16, 0.28, pick(QUOIN, px * 9 + s), 'y', 0.1); }
    b.beam(m.wood, v3(S1.x, 0.35, z + s * (SW / 2 + 0.09)), v3(S0.x, 1.5, z + s * (SW / 2 + 0.09)), 0.08, 0.08, w(9 + s), { bevel: 0.1 });
  }
  for (const [px, py] of [[S0.x + 0.02, S0.y - 0.22], [S1.x - 0.02, S1.y - 0.32]]) b.block(m.wood, px, py, z, 0.1, 0.1, SW + 0.3, w(px * 5), 'z', 0.1);
  // Siebstäbe längs mit Lücken, dazu wenige Querstäbe
  const n = b.far ? 5 : 22;
  for (let i = 0; i <= n; i++) { const q = lerp(-SW / 2 + 0.05, SW / 2 - 0.05, i / n); b.beam(m.iron, S0.clone().add(v3(0, 0, q)), S1.clone().add(v3(0, 0, q)), b.far ? 0.1 : 0.018, 0.02, new THREE.Color(0xb39a74), { bevel: 0 }); }
  for (let k = 1; k < (b.far ? 2 : 7); k++) { const p = S0.clone().lerp(S1, k / 7); b.block(m.iron, p.x, p.y - 0.018, z, 0.022, 0.022, SW, new THREE.Color(0x9a8260), 'z', 0); }
  chute(M, C0, C1, SW - 0.24, 9280, 0.22);
  // Kieshaufen vor dem Sieb
  b.grid(m.stone, range(0, TAU, b.far ? 9 : 26), b.far ? [0, 0.6, 1] : range(0, 1, 7), (a, k) => ({ p: v3(PILE.x + Math.sin(a) * 0.98 * (1 - k), 0.68 * k * (1 - 0.12 * k), PILE.z + Math.cos(a) * 0.92 * (1 - k)), uv: [a, k], c: new THREE.Color(0xa08e72) }), { closed: true });
  if (!b.far) for (let i = 0; i < 330; i++) { const s = 9300 + i * 5, a = hash01(s) * TAU, k = 1 - Math.sqrt(hash01(s + 1)), r = 0.035 + hash01(s + 2) * 0.05, q = 1.02 * (1 - k); b.blob(m.stone, v3(PILE.x + Math.sin(a) * q, 0.68 * k * (1 - 0.12 * k) + r * 0.3, PILE.z + Math.cos(a) * q * 0.95), r * 1.25, r * 0.8, r, shade([0xc2b49a, 0xa89a82, 0xb59a76, 0x9a9488][i % 4], s, 0.14), i, 0.9, 0.08, 6, 4); }
  shovel(M, v3(-0.5, 1.2, 3.75), v3(-0.22, 0.16, 3.5), 9290);
}

const moveCart = (o: THREE.Object3D, t: number) => { o.position.z = cart(t) - CARTX; };
const spec = (kit: BauKit): AntikYard => ({
  key: 'sandgrube', distance: 62,
  fires: [torchFlame(v3(-2.2, 0, 4.35)), torchFlame(v3(3.75, 0, 1.0))],
  moving: [
    { name: 'ausleger', at: P, build: (t, a) => jib(hofOf(kit, t, a)), move: (o, t) => { o.rotation.y = lerp(A0, A1, swing(t)); } },
    { name: 'kuebel', at: v3(0, 0, 0), build: (t, a) => bucket(hofOf(kit, t, a)), move: (o, t) => { o.position.copy(ear(t)); o.rotation.z = -2.05 * tip(t); } },
    { name: 'buegel', at: v3(0, 0, 0), build: (t, a) => bail(hofOf(kit, t, a)), move: (o, t) => { o.position.copy(ear(t)); } },
    { name: 'tretrad', at: WHEEL, build: (t, a) => { const M = hofOf(kit, t, a).M; treadWheel(M, WR, 0.6, -0.72, DZ + 0.52, 9220); M.b.within(frame(v3(0, 0, DZ)), () => ropeDrum(M, DRUM, 0.44, 9225)); }, move: (o, t) => { o.rotation.z = lift(t) / DRUM; } },
    { name: 'karren', at: v3(CARTX, 0, CZ), ry: Math.PI / 2, build: (t, a) => { const M = hofOf(kit, t, a).M; truck(M, 0.72, 1.24, 9340); crate(M, BOX.w, BOX.L, TRUCK.bed, BOX.h, 9345); }, move: moveCart },
    ...truckWheels(0.72).map((w, i) => ({ name: `rad${i}`, at: v3(CARTX + w.z, w.y, CZ - w.x), ry: Math.PI / 2, build: (t: Hof['t'], a: Hof['a']) => truckWheel(hofOf(kit, t, a).M, i), move: (o: THREE.Object3D, t: number) => { moveCart(o, t); o.rotation.x = (cart(t) - CARTX) / TRUCK.r; } })),
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a), { b, M } = { b: a.b, M: hofOf(kit, t, a).M };
    yard(t, R, rim, (x, z, c) => { const near = Math.hypot(x - C.x, z - C.z); c.lerp(new THREE.Color(0xc79f64), 0.4 * Math.max(1 - smoothstep(near, 4.2, 6.2), 1 - smoothstep(Math.hypot(x - 1.6, z - 3), 0.8, 2.4))); return 0.94; }, 0.8, (x, z) => {
      const dx = x - C.x, dz = z - C.z, g = Math.atan2(dx, dz), [s, q] = ramp(x, z);
      return smoothstep(Math.hypot(dx, dz), HOLE - 0.05, HOLE + 0.35) * (s > 0 && s < R1 ? smoothstep(Math.abs(q), 0.85, 1.2) : 1) * (1 - smoothstep(crest(g), 0.02, 0.3)) * (z > 2 ? 1.4 : 1);
    });
    buildPit(h); buildCrane(h); buildSieve(h);
    // Bohlenbahn und Sandhaus
    b.within(frame(v3(0, 0, CZ), Math.PI / 2), () => plankway(M, 0, 2.2, 6.3, 0.82, 9350));
    b.within(frame(v3(HX, 0, CZ), -Math.PI / 2), () => cartHut(h, { w: 2.0, d: 1.95, stone: 1.5, eave: 2.55, rise: 1.15, door: [1.22, 1.32], seed: 9360, tones: ROOF }));
    sandHeap(M, v3(3.1, 0, 5.45), 0.9, 0.7, 9380, 0xc79c5a);
    torchPost(h, v3(-2.2, 0, 4.35), 9385); torchPost(h, v3(3.75, 0, 1.0), 9387);
    // Geländer am Grubenrand, an beiden Enden mit Pfosten
    const rail = (a0: number, a1: number, n: number, s: number) => { const pts = range(a0, a1, n).map((g) => at(g, 4.55)); pts.forEach((p, i) => { b.beam(M.m.wood, p.clone().setY(-0.05), p.clone().setY(0.98), 0.1, 0.1, shade(OAK, s + i), { bevel: 0.14 }); const q = pts[i + 1]; if (q) for (const y of [0.5, 0.86]) b.beam(M.m.wood, p.clone().setY(y), q.clone().setY(y), 0.05, 0.085, shade(OAK_LIGHT, s + i + y * 9), { bevel: 0.1 }); }); };
    rail(-0.34, 0.12, 3, 9390); rail(-1.5, -0.86, 4, 9400);
    // Grün auf dem Rücken
    const top = (g: number, k: number) => { const r = lerp(lip(g), reach(g), k); return at(g, r, bank(g, r) - 0.06); };
    fir(t, top(Math.PI - 0.62, 0.42), 2.9, 0.95, 9410); fir(t, top(-Math.PI + 0.5, 0.5), 2.3, 0.8, 9420);
    for (const [i, [g, k, w, hh]] of ([[2.05, 0.5, 0.55, 0.7], [-2.05, 0.35, 0.55, 0.65], [3.05, 0.55, 0.6, 0.6]] as const).entries()) bush(t, top(g, k), w, hh, 9430 + i * 40, { leaves: t.hi ? 420 : 0 });
    for (let i = 0; i < 90; i += t.hi ? 1 : 6) { const s = 9560 + i * 3, g = 1.95 + hash01(s) * (TAU - 3.9), p = top(g, 0.03 + hash01(s + 1) * 0.85), f = hash01(s + 2); if (Math.hypot(p.x, p.z) < R - 0.3) b.within(frame(v3(0, p.y + 0.04, 0)), () => tuft(b, t.m.parts, p.x, p.z, 0.16 + hash01(s) * 0.14, i * 7, f > 0.9 ? 0xf2c33c : f > 0.8 ? 0xfaf4e4 : undefined)); }
    boulder(t, v3(-6.6, 0.15, 1.9), 0.42, 0.34, 0.38, 9700, { moss: 0.6 });
    dressYard(t, R, rim, 80, 90, (x, z) => { const dx = x - C.x, dz = z - C.z, [s, q] = ramp(x, z); return Math.hypot(dx, dz) > HOLE + 0.4 && crest(Math.atan2(dx, dz)) < 0.03 && !(s > 0 && Math.abs(q) < 1.0) && Math.hypot(x, z) < R - 0.15 && !(z > 1.8 && z < 4.6 && x > -0.9) && Math.hypot(x - WHEEL.x, z - WHEEL.z) > 1.5 && Math.hypot(x - 3.1, z - 5.45) > 1.1; });
  },
});

export const sandgrubeModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const SANDGRUBE_WORK: WorkSpot[] = [
  { at: [5.42, -2.6], face: 0, job: 'dreht das Tretrad des Krans', path: [[6.6, -3.4], [5.42, -2.6]] },
  { at: [1.5, 4.45], face: Math.PI, job: 'kippt den Kübel und hält das Sieb frei', path: [[1.6, 7.2], [1.5, 4.45]] },
  { at: [3.3, 4.15], face: Math.PI, job: 'schiebt den Sandkarren ins Sandhaus', path: [[1.7, 6.9], [1.9, 5.2], [3.3, 4.15]] },
];

/** Alles, was rutscht, rieselt und rollt. */
function work(g: THREE.Group, anims: Anim[]) {
  const grit = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  // Sand löst sich oben an der Wand, rutscht über den Schuttfuß in die Rinne und in den Kübel
  const A = 2.2, wall = range(lip(A) - 0.1, foot(A) - 0.55, 12).map((r) => { const y = groundY(A, r); return at(A, r - 0.09, y + 0.06); }), way = [...wall, v3(0.86, -0.42, -3.2), v3(0.2, FLOOR + TUB.h + 0.2, -2.8), v3(0.02, FLOOR + 0.36, -2.72)];
  const run = sandStream(anims, 1.9), L = wayLength(way);
  g.add(ribbon(way, (k) => (k < 0.62 ? lerp(0.5, 0.85, k / 0.62) : lerp(0.85, 0.36, clamp((k - 0.62) / 0.15, 0, 1))), run.mat));
  pour(g, anims, way, { n: 130, size: 0.045, tones: SAND_GRAINS, time: 1.7, during: SLIP - 1.4, width: 0.6, seed: 9800, age: (t) => cycle(t, T) });
  // Ein paar Körner rieseln immer
  const B = -2.75; slide(g, anims, range(lip(B) - 0.1, foot(B) - 0.7, 8).map((r) => at(B, r - 0.05, groundY(B, r) + 0.02)), { n: 16, size: 0.035, tones: SAND_GRAINS, time: 2.6, loads: 5, width: 0.5, seed: 9830 });
  // Füllung von Kübel und Karren
  const heap = (r: number, hh: number, sz = 1, seed = 1) => piece(g, (b) => b.grid(grit, range(0, TAU, 28), range(0, 1, 6), (a, k) => { const q = r * (1 - k), n = soft(Math.sin(a) * q * 9 + 20, Math.cos(a) * q * 9 + 20, seed); return { p: v3(Math.sin(a) * q, hh * k * (1 - 0.25 * k) + 0.02 * n, Math.cos(a) * q * sz), uv: [a, k], c: new THREE.Color(SAND).multiplyScalar(0.92 + 0.16 * n) }; }, { closed: true }));
  const inTub = heap(0.4, 0.16, 1, 9840), inCart = piece(g, (b) => b.grid(grit, range(-1, 1, 14), range(-1, 1, 18), (u, k) => { const n = soft(u * 5 + 20, k * 6 + 20, 9841); return { p: v3(u * 0.36, 0.2 * (1 - Math.max(Math.abs(u), Math.abs(k)) ** 1.6) + 0.02 * n, k * 0.54), uv: [u, k], c: new THREE.Color(SAND).multiplyScalar(0.92 + 0.16 * n) }; }, { flip: true }));
  // Kippen: Sand fällt aufs Sieb, der Kies rollt ab, der feine Sand fällt durch und rutscht in den Karren
  const spill = sandStream(anims, 3), film = sandStream(anims, 1.6), fine = sandStream(anims, 1.5), drop = [v3(1.98, 3.42, CZ), v3(2.06, 3.1, CZ), v3(2.06, 2.42, CZ)];
  g.add(ribbon(drop, 0.5, spill.mat));
  const off = (p: V, y: number) => p.clone().add(v3(0, y, 0)), bed = range(0, 1, 6).map((k) => off(S0.clone().lerp(S1, k * 0.82), 0.022));
  g.add(ribbon(bed, (k) => lerp(0.62, 0.9, Math.min(1, k * 2)) * (1 - 0.55 * Math.max(0, k - 0.6) / 0.4), film.mat));
  const slip = [off(C0.clone().lerp(C1, 0.08), 0.03), off(C0.clone().lerp(C1, 0.5), 0.04), off(C1, 0.035), v3(C1.x + 0.14, C1.y - 0.1, CZ), v3(C1.x + 0.2, 0.42, CZ)], SL = wayLength(slip);
  g.add(ribbon(slip, 0.6, fine.mat));
  pour(g, anims, [off(S0, 0.05), off(S1, 0.05), v3(S1.x - 0.2, S1.y - 0.32, CZ), v3(PILE.x + 0.28, 0.6, CZ), v3(PILE.x - 0.25, 0.42, CZ)], { n: 80, size: 0.05, tones: [0xc2b49a, 0xa89a82, 0xb59a76, 0x9a9488], time: 1.9, during: 3.4, width: 0.85, seed: 9850, age: (t) => cycle(t, T) - 22.1, ease: 1.3 });
  for (const k of [0.2, 0.45, 0.7]) pour(g, anims, [off(S0.clone().lerp(S1, k), -0.02), off(S0.clone().lerp(S1, k + 0.02), -0.4 - 0.3 * (1 - k))], { n: 70, size: 0.016, tones: SAND_GRAINS, time: 0.35, during: 4, width: 0.8, seed: 9860 + k * 100, age: (t) => cycle(t, T) - 22.3 });
  const step = (t: number) => {
    const c = cycle(t, T), l = load(t), q = -2.05 * tip(t), e = ear(t), y = -TUB.ear + 0.08 + (TUB.h - 0.16) * l;
    run.set(c * 3.2, Math.max(-1, (c - SLIP) * 3.4)); if (c > SLIP + L) run.set(-1);
    inTub.visible = l > 0.02; inTub.position.set(e.x - Math.sin(q) * y, e.y + Math.cos(q) * y, e.z); inTub.rotation.z = q * 0.75; inTub.scale.setScalar(0.9 + 0.08 * l);
    spill.set((c - 21.7) * 3.5, (c - 24) * 3.5); film.set((c - 21.9) * 2.2, (c - 25.4) * 1.1); fine.set((c - 22.6) * 1.8, (c - 26.6) * 1.8);
    if (c < 21 || c > 26.6 + SL) fine.set(-1);
    const f = cartLoad(t); inCart.visible = f > 0.02; inCart.position.set(cart(t), TRUCK.bed + 0.04 + 0.24 * f, CZ); inCart.scale.set(1, 0.3 + 0.7 * f, 1); inCart.rotation.y = Math.PI / 2;
  };
  step(0); anims.push(step);
  // Seil: Trommel – Rolle über dem Pfosten – Spitze – Bügel
  const hemp = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), r1 = cord(g, hemp, 0.024), r2 = cord(g, hemp, 0.024), r3 = cord(g, hemp, 0.024);
  const rope = (t: number) => { const tipAt = arm(t), d = tipAt.clone().sub(P).setY(0).normalize(), e = ear(t); stretch(r1, WHEEL.clone().add(v3(-0.1, DRUM, DZ)), P.clone().addScaledVector(d, -0.1).setY(ARM_Y + 0.12)); stretch(r2, P.clone().setY(ARM_Y + 0.21), tipAt.clone().addScaledVector(d, -0.18).setY(ARM_Y + 0.21)); stretch(r3, tipAt.clone().setY(ARM_Y + 0.05), e.setY(e.y + TUB.bail)); };
  rope(0); anims.push(rope);
  // Uferschwalben kreisen vor der Wand
  const dark = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), wing = (s: number) => swarm(g, 4, (b) => { const c = new THREE.Color(0x5c4a3e), n = v3(0, 1, 0); for (const p of [v3(0, 0, 0.05), v3(s * 0.2, 0, -0.08), v3(0, 0, -0.05), v3(s * 0.09, 0, 0.05), v3(s * 0.2, 0, -0.08), v3(0, 0, 0.05)]) b.vertex(dark, p, n, 0, 0, c); });
  const body = swarm(g, 4, (b) => { b.blob(dark, v3(0, 0, 0), 0.03, 0.028, 0.08, new THREE.Color(0x6a5648), 1, 1, 0, 6, 4); b.quad(dark, v3(-0.035, 0, -0.17), v3(0.035, 0, -0.17), v3(0.012, 0, -0.06), v3(-0.012, 0, -0.06), new THREE.Color(0x4c3c32)); }), wings = [wing(-1), wing(1)], o = new THREE.Object3D(), w = new THREE.Quaternion(), Z = v3(0, 0, 1);
  const fly = (i: number, t: number) => { const s = t * (0.62 + i * 0.05) + i * 1.7; return v3(C.x + Math.sin(s) * (1.9 + 0.5 * Math.sin(s * 0.7 + i)), 2.1 + 0.7 * Math.sin(s * 1.3 + i * 2), C.z - 0.7 + Math.sin(s * 2) * 1.15); };
  const birds = (t: number) => { for (let i = 0; i < 4; i++) { const p = fly(i, t); o.position.copy(p); o.lookAt(fly(i, t + 0.06)); body.put(i, p, o.quaternion); const beat = 0.65 * Math.sin(t * 17 + i * 2) * smoothstep(Math.sin(t * 0.9 + i * 1.9), -0.2, 0.4) + 0.12; [-1, 1].forEach((s, k) => wings[k].put(i, p, o.quaternion.clone().multiply(w.setFromAxisAngle(Z, s * beat)))); } body.done(); wings.forEach((q) => q.done()); };
  birds(0); anims.push(birds);
}

/** Sandgrube fürs Spiel; das Gelände bekommt ein echtes Loch. */
export function buildSandgrube(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit)), hole = landHole(C, HOLE);
  live(hole); g.add(hole);
  work(g, anims);
  return g;
}
