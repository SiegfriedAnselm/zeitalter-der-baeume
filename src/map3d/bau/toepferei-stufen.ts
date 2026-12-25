// Töpferei, Ausbaustufen 2–5 (s_pottery): Ein großer Drehtisch bringt jedes Gefäß Schritt für Schritt weiter. Hinten rechts drückt die Tonpresse einen
// Klumpen auf den Teller, rechts dreht er sich und wächst unter der Schablone zum Gefäß, vorn malt der Pinsel drei Bänder, links trocknet es,
// dann senkt sich die Brennhaube darüber (Hitze aus dem Kuppelofen daneben), und hinten hebt ein Kran das fertige Stück in die Strohkiste.
// Tisch, Gefäße, Öfen und die Auslagen wachsen mit jeder Stufe. Meter (Platz 4,5 bis 6 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import * as A from './antike';
import * as B from './bronze';
import { addSoftSmoke } from './effekte';
import { swarm } from './esse';
import { cycle, track } from './fliessen';
import { fitting } from './grube-stufen';
import { besidePier, FLOOR, house, light, lightFire, pier, ringWay, way, type House } from './haus-stufen';
import { pot, potteryMaterials, SHAPES, type Ctx, type PotOpts, type Ware } from './jungstein';
import type { BauKit } from './kit';
import { stoneOf } from './krieger-stufen';
import { style } from './land-stufen';
import { wheelOf } from './lager-stufen';
import { kilnFire } from './ofen';
import { kiln, mouthFire, rimOf, ventTop, type Kiln } from './ofen-stufen';
import { BLUE as REN_BLUE, GOLD } from './renaissance';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, pol, range, shade, TAU, v3, type V } from './teile';
import { dressYard, ROPE, yard } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
type Shape = keyof typeof SHAPES;

// ── Maße je Stufe ───────────────────────────────────

/** Gefäß der Epoche: Form, Höhe, gebrannte Ware, Farbe der gemalten Bänder. */
interface Vessel { shape: Shape; h: number; ware: Ware; tint?: number; band: number; handles?: number }
/** `C` = Mitte des Drehtischs, `Rt` = Kreis der Teller, `r`/`h`/`cap`/`hv` = Kuppelofen, `hall` = Haus hinten, `back` = zweiter Ofen [x, z, r], `stands` = Auslagen vorn [x, z, Drehung, Breite], `big` = Vorratsgefäße [x, z, Höhe]. */
const Q = [
  { R: 4.35, C: v3(0.6, 0, 0.72), Rt: 1.2, r: 1.05, h: 1.65, cap: 0.8, hv: 0.55, pot: { shape: 'jar', h: 0.42, ware: 'red', band: B.CREAM, handles: 2 } as Vessel, hall: { w: 4.3, d: 1.55, H: 3.3, bays: 3 }, back: [], stands: [[-2.35, 2.35, 0.5, 1.4]], big: [[2.95, 1.75, 0.95]] },
  { R: 4.85, C: v3(0.62, 0, 0.72), Rt: 1.35, r: 1.2, h: 1.8, cap: 0.98, hv: 0.75, pot: { shape: 'amphora', h: 0.56, ware: 'band', band: 0x2c2422, handles: 2 } as Vessel, hall: { w: 4.7, d: 1.75, H: 3.45, bays: 3 }, back: [], stands: [[-2.6, 2.6, 0.5, 1.7]], big: [[3.4, 1.9, 1.15], [3.55, 0.9, 1.0]] },
  { R: 5.35, C: v3(0.55, 0, 0.75), Rt: 1.5, r: 1.35, h: 1.95, cap: 1.15, hv: 1.0, pot: { shape: 'jug', h: 0.62, ware: 'cream', tint: 0xf0c884, band: 0x3f7a4c, handles: 1 } as Vessel, hall: { w: 5.6, d: 1.95, H: 3.35, bays: 3, up: 1.1 }, back: [[3.95, -1.15, 1.0]], stands: [[-2.85, 2.85, 0.5, 1.9], [3.1, 3.1, -0.55, 1.5]], big: [[4.35, 0.85, 1.25], [4.2, 1.85, 1.05]] },
  { R: 5.85, C: v3(0.55, 0, 0.78), Rt: 1.65, r: 1.5, h: 2.1, cap: 1.35, hv: 1.2, pot: { shape: 'jar', h: 0.68, ware: 'cream', tint: 0xfffaf0, band: 0x3f78d0, handles: 2 } as Vessel, hall: { w: 6.2, d: 2.15, H: 3.35, bays: 5, up: 1.7 }, back: [[4.25, -1.35, 1.2]], stands: [[-3.1, 3.1, 0.5, 2.2], [3.35, 3.35, -0.55, 1.8]], big: [[4.85, 0.95, 1.4], [4.75, 2.1, 1.2]] },
] as const;
const q = (T: number) => Q[T - 2];
/** Höhe des Tischs und der Teller. */
const TOP = 0.82, HEAD = TOP + 0.07;
const angle = (s: number) => ((120 - 60 * s) * Math.PI) / 180, spotAt = (T: number, s: number, r: number = q(T).Rt, y = 0) => pol(angle(s), r, y).add(q(T).C);
const kilnAt = (T: number) => spotAt(T, 4, q(T).Rt + 0.72 + q(T).r);
const main = (T: number): Kiln => { const { r, h, cap, hv } = q(T); return { r, h, cap, rv: 0.24 + T * 0.02, hv, seed: 14000 + T * 100, mouths: [{ a: 0.12, w: 0.4 + T * 0.03, h: 0.82 + T * 0.05, y: 0.34, deep: r * 1.05, T: 0.18, crest: T > 3 }, { a: -1.5, w: 0.24, h: 0.48, deep: 0.6, T: 0.16 }], piers: [-0.75, ...(T > 3 ? [-2.3] : [])] }; };
const second = (T: number, i: number): Kiln => { const r = q(T).back[i]![2]; return { r, h: r * 1.15, cap: r * 0.8, rv: r * 0.24, hv: r * 0.6, seed: 14500 + T * 40, mouths: [{ a: -0.35, w: 0.32, h: 0.66, y: 0.22, deep: r, T: 0.16 }] }; };

// ── Ablauf ──────────────────────────────────────────

/** Ein Schritt des Drehtischs; in den ersten `TURN` Sekunden dreht er sich weiter. */
const STEP = 11, TURN = 1.8, LOOP = STEP * 6;
const u = (t: number) => cycle(t, STEP), turn = (t: number) => smoothstep(u(t), 0, TURN), stepOf = (t: number) => Math.floor(t / STEP);
/** Haube, Schablone, Pinsel, Kran. */
const hood = (t: number) => track(u(t), [[2.0, 1], [3.4, 0], [8.8, 0], [10.4, 1]]);
const grow = (t: number) => smoothstep(u(t), 2.8, 9.2), near = (t: number) => track(u(t), [[2.0, 0], [2.7, 1], [9.6, 1], [10.4, 0]]);
const BANDS = [0.24, 0.5, 0.72], DAB = [3.4, 5.4, 7.4];
const brushY = (t: number) => track(u(t), [[2, BANDS[0]], [4.6, BANDS[0]], [5.2, BANDS[1]], [6.6, BANDS[1]], [7.2, BANDS[2]], [9.6, BANDS[2]], [10.6, BANDS[0]]]);
const swing = (t: number) => track(u(t), [[4.6, 0], [6.0, 1], [9.0, 1], [10.6, 0]]);
/** So tief sinkt das Gefäß, bis es ganz im Stroh liegt. */
const sunk = (T: number) => 0.5 - q(T).pot.h - HEAD;
/** Höhe des Gefäßbodens am Kran über dem Teller. */
const RISE = 0.42, hook = (T: number, t: number) => track(u(t), [[1.9, 0.75], [2.9, 0], [3.4, 0], [4.6, RISE], [6.0, RISE], [7.3, sunk(T)], [7.8, sunk(T)], [9.0, 0.75]]);
const crane = (T: number) => { const p = spotAt(T, 5), S = p.clone().add(v3(0.66, 0, -0.56)), d = p.clone().sub(S), a = Math.atan2(d.x, d.z); return { S, a, L: Math.hypot(d.x, d.z), da: -1.32 }; };
const craneTip = (T: number, t: number) => { const { S, a, L, da } = crane(T); return pol(a + da * swing(t), L, 0).add(S); };
const ARM = (T: number) => HEAD + q(T).pot.h + RISE + 0.75;
/** Radius des Gefäßes in Höhe `y` (0…1). */
const radius = (p: Vessel, y: number) => { const s = SHAPES[p.shape]; for (let i = 1; i < s.length; i++) if (s[i][1] >= y) return lerp(s[i - 1][0], s[i][0], (y - s[i - 1][1]) / (s[i][1] - s[i - 1][1])) * p.h; return s[s.length - 1][0] * p.h; };
const widest = (p: Vessel) => Math.max(...SHAPES[p.shape].map(([r]) => r)) * p.h;
const hoodR = (T: number) => Math.max(0.3, widest(q(T).pot) + 0.1), hoodH = (T: number) => q(T).pot.h + 0.1, hoodUp = (T: number) => q(T).pot.h + 0.22;
/** Galgen der Haube: Pfosten neben dem Tisch, der Ausleger reicht über die Station. */
const gallows = (T: number) => { const p = spotAt(T, 4), P = q(T).C.clone().add(pol(angle(4) + 0.62 - 0.05 * T, q(T).Rt + 0.62, 0)), y = HEAD + hoodH(T) + hoodR(T) * 0.75 + hoodUp(T) + 0.35; return { p, P, y, w: P.clone().add(P.clone().sub(p).setLength(0.34)) }; };
const metalOf = (n: number, S: () => THREE.Material, m: THREE.Material) => (n === 6 ? S() : m);

function moving(T: number): NonNullable<StageSpec['moving']> {
  const n = style(T), { C, Rt } = q(T), P = q(T).pot, G = gallows(T), K = crane(T), rope = (k: Kits) => k.b.tube(k.t.m.rope, [v3(0, 0, 0), v3(0, -1, 0)], [k.far ? 0.03 : 0.018], new THREE.Color(ROPE), 6), HR = hoodR(T), HH = hoodH(T), side = (s: number) => spotAt(T, s, Rt + 0.62), press = spotAt(T, 0);
  const topY = (t: number) => HEAD + 0.005 + hoodUp(T) * hood(t) + HH + HR * 0.75, holder = (s: number, name: string, y: (t: number) => number, build: (k: Kits, reach: number) => void): NonNullable<StageSpec['moving']>[number] => { const reach = (yy: number) => radius(P, yy); return { name, at: side(s), ry: angle(s) + Math.PI, move: (o, t) => { const yy = y(t); o.position.set(0, HEAD + yy * P.h, lerp(-0.3, 0.62 - reach(s === 1 ? 0.5 : yy) - 0.5, near(t))); }, build: (k) => build(k, 0.5) }; };
  return [
    { name: 'drehtisch', at: C, move: (o, t) => { o.rotation.y = -((stepOf(t) + turn(t)) * Math.PI) / 3; }, build: (k) => {
      const { b, x, far } = k, { mat, c } = stoneOf(k, n), [met, mc] = fitting(k, n), R1 = Rt + 0.27, R0 = Rt - 0.3, N = 12;
      for (let i = 0; i < N; i++) { const a0 = (i / N) * TAU + 0.006, a1 = ((i + 1) / N) * TAU - 0.006, seg = far ? 1 : 3; for (let j = 0; j < seg; j++) { const p0 = lerp(a0, a1, j / seg), p1 = lerp(a0, a1, (j + 1) / seg), col = n === 3 ? shade(0xd8ab74, i, 0.09) : c(i + 3), m = n === 3 ? x.m.wood : mat; b.quad(m, pol(p0, R0, TOP), pol(p0, R1, TOP), pol(p1, R1, TOP), pol(p1, R0, TOP), col, 1); b.quad(m, pol(p0, R1, TOP), pol(p0, R1, TOP - 0.09), pol(p1, R1, TOP - 0.09), pol(p1, R1, TOP), col, 1); b.quad(m, pol(p1, R0, TOP - 0.09), pol(p0, R0, TOP - 0.09), pol(p0, R0, TOP), pol(p1, R0, TOP), col, 1); b.quad(m, pol(p0, R1, TOP - 0.09), pol(p0, R0, TOP - 0.09), pol(p1, R0, TOP - 0.09), pol(p1, R1, TOP - 0.09), col.clone().multiplyScalar(0.7), 1); } }
      b.lathe(met, [[R1 + 0.002, TOP - 0.075], [R1 + 0.02, TOP - 0.07], [R1 + 0.02, TOP - 0.02], [R1 + 0.002, TOP - 0.015]], far ? 24 : 60, () => (n === 3 ? new THREE.Color(B.RED) : mc));
      for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * TAU; b.beam(x.m.wood, pol(a, 0.1, TOP - 0.06), pol(a, R0 + 0.06, TOP - 0.06), 0.12, 0.09, shade(0xa9764a, i), { bevel: 0.1 }); }
      b.lathe(x.m.wood, [[0.2, TOP - 0.16], [0.2, TOP + 0.04], [0.14, TOP + 0.06], [0.001, TOP + 0.06]], far ? 12 : 24, () => new THREE.Color(0xb98d5e)); b.blob(met, v3(0, TOP + 0.12, 0), 0.1, 0.1, 0.1, mc, 1, 1, 0, 14, 9);
    } },
    { name: 'schwungrad', at: spotAt(T, 1), move: (o, t) => { o.rotation.y = -t * 2.4; }, build: (k) => { const [met, mc] = fitting(k, n); wheelRing(k, 0.4 + T * 0.01, 0.2, n); k.b.tube(met, [v3(0, 0.04, 0), v3(0, TOP - 0.12, 0)], [0.035], mc, 8); } },
    { name: 'presskreuz', at: press, move: (o, t) => { o.rotation.y = -track(u(t), [[1.8, 0], [5.6, 2.6 * Math.PI], [11, 4 * Math.PI]]); }, build: (k) => { const y = pressY(T), [met, mc] = fitting(k, n); k.b.tube(met, [v3(0, y + 0.3, 0), v3(0, y + 1.06, 0)], [0.05], mc, 9); for (let i = 0; i < 2; i++) { const a = i * (Math.PI / 2); k.b.beam(k.x.m.wood, pol(a, -0.45, y + 1.02), pol(a, 0.45, y + 1.02), 0.06, 0.06, shade(0xb98d5e, i), { bevel: 0.2 }); for (const s of [-1, 1]) k.b.blob(met, pol(a, s * 0.45, y + 1.02), 0.05, 0.05, 0.05, mc, 1, 1, 0, 8, 6); } } },
    // Schablone formt die Wand, Pinsel malt die Bänder; beide weichen zurück, bevor der Tisch weiterdreht
    holder(1, 'schablone', (t) => 0.5 * lerp(0.4, 1, grow(t)), (k, L) => { const [met, mc] = fitting(k, n); k.b.block(k.x.m.wood, 0, 0, L / 2, 0.05, 0.06, L, shade(0xc99a62, 3), 'z', 0.15); k.b.block(met, 0, 0, 0, 0.13, 0.13, 0.12, mc, 'y', 0.12); k.b.block(k.x.m.wood, 0, 0, L - 0.015, 0.11, P.h * 0.5, 0.025, shade(0x8f6440, 2), 'y', 0.2); }),
    holder(2, 'pinsel', brushY, (k, L) => { const [met, mc] = fitting(k, n); k.b.block(k.x.m.wood, 0, 0, L / 2 - 0.05, 0.035, 0.035, L - 0.1, shade(0xc99a62, 3), 'z', 0.2); k.b.block(met, 0, 0, 0, 0.13, 0.13, 0.12, mc, 'y', 0.12); k.b.within(frame(v3(0, 0, L - 0.12), 0, Math.PI / 2), () => { k.b.lathe(met, [[0.022, 0], [0.026, 0.05]], k.far ? 6 : 10, () => mc); k.b.lathe(k.t.m.rope, [[0.024, 0.05], [0.032, 0.08], [0.004, 0.125]], k.far ? 6 : 10, () => new THREE.Color(P.band)); }); }),
    // Brennhaube am Seil mit Gegengewicht
    { name: 'haube', at: G.p, move: (o, t) => { o.position.y = HEAD + 0.005 + hoodUp(T) * hood(t); }, build: (k) => {
      const { b, x, far } = k, [met, mc] = fitting(k, n), s = far ? 12 : 30, wall = n === 3 ? x.m.daub : metalOf(n, () => k.S.r.patina, met), tint = n === 3 ? new THREE.Color(0xd98a58) : n === 6 ? new THREE.Color(0x9ad8c0) : mc, dome = range(0, Math.PI / 2, far ? 3 : 7).map((e): [number, number] => [Math.max(0.001, Math.cos(e) * HR), HH + Math.sin(e) * HR * 0.7]);
      b.lathe(wall, [[HR, 0], ...dome], s, () => tint, 1.2); b.lathe(x.m.daub, [...dome.map(([r, y]): [number, number] => [Math.max(0.001, r - 0.045), y - 0.03]).reverse(), [HR - 0.045, 0], [HR, 0]], s, (_e, i) => new THREE.Color(0xe8743c).multiplyScalar(i > dome.length ? 0.6 : 1));
      for (const y of [0.02, HH - 0.04]) b.lathe(met, [[HR, y], [HR + 0.025, y + 0.008], [HR + 0.025, y + 0.06], [HR, y + 0.068]], far ? 15 : s, () => (n === 6 ? new THREE.Color(GOLD) : mc)); b.block(met, 0, HH + HR * 0.7 + 0.03, 0, 0.06, 0.1, 0.06, mc, 'y', 0.1);
    } },
    { name: 'haubenseil', at: v3(G.p.x, G.y, G.p.z), move: (o, t) => { o.scale.y = Math.max(0.02, G.y - topY(t)); }, build: rope },
    { name: 'haubenlot', at: v3(G.w.x, G.y, G.w.z), move: (o, t) => { o.scale.y = 0.62 + hoodUp(T) * hood(t) - 0.3 + 0.02; }, build: rope },
    { name: 'haubenstein', at: G.w, move: (o, t) => { o.position.y = G.y - 0.62 - hoodUp(T) * hood(t) + 0.12; }, build: (k) => { const s = stoneOf(k, n), [met, mc] = fitting(k, n); k.b.block(s.mat, 0, -0.02, 0, 0.24, 0.32, 0.24, s.c(5), 'y', 0.14); k.b.block(met, 0, 0.16, 0, 0.06, 0.07, 0.06, mc, 'y', 0.1); } },
    // Kran mit Greifer
    { name: 'kranarm', at: K.S, ry: K.a, move: (o, t) => { o.rotation.y = K.da * swing(t); }, build: (k) => { const { b, x } = k, [met, mc] = fitting(k, n), y = ARM(T); b.block(x.m.wood, 0, y / 2 + 0.15, 0, 0.13, y - 0.22, 0.13, shade(n === 3 ? B.BLUE : 0xa9764a, 2, 0.06), 'y', 0.12); b.block(x.m.wood, 0, y + 0.1, K.L / 2 - 0.12, 0.11, 0.12, K.L + 0.5, shade(n === 3 ? B.BLUE : 0xa9764a, 4, 0.06), 'z', 0.12); b.beam(x.m.wood, v3(0, y - 0.42, 0.05), v3(0, y + 0.05, K.L * 0.62), 0.08, 0.08, shade(0x9c7148, 3), { bevel: 0.1 }); b.block(met, 0, y + 0.02, K.L, 0.13, 0.07, 0.1, mc, 'y', 0.1); b.block(stoneOf(k, n).mat, 0, y + 0.05, -0.3, 0.22, 0.24, 0.2, stoneOf(k, n).c(3), 'y', 0.12); } },
    { name: 'kranseil', at: v3(0, 1.5, 0), move: (o, t) => { const p = craneTip(T, t); o.position.set(p.x, ARM(T) - 1.5, p.z); o.scale.y = Math.max(0.02, ARM(T) - (HEAD + hook(T, t) + P.h + 0.12)); }, build: rope },
    { name: 'greifer', at: v3(0, 1.5, 0), move: (o, t) => { const p = craneTip(T, t); o.position.set(p.x, HEAD - 1.5 + hook(T, t) + P.h, p.z); o.rotation.y = K.a + K.da * swing(t); }, build: (k) => { const [met, mc] = fitting(k, n), r = radius(P, 0.93) + 0.03; k.b.block(met, 0, 0.1, 0, 0.07, 0.06, 0.07, mc, 'y', 0.1); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; k.b.tube(met, [v3(0, 0.1, 0), pol(a, r + 0.03, 0.06), pol(a, r + 0.02, -P.h * 0.08)], [0.016], mc, 6); } } },
  ];
}
const pressY = (T: number) => HEAD + q(T).pot.h + 0.28;
/** Schwungrad der Töpferscheibe: Kranz, Speichen, Nabe, waagrecht. */
function wheelRing(k: Kits, r: number, y: number, n: number) {
  const { b, x, far } = k, [met, mc] = fitting(k, n), s = far ? 15 : 28; b.lathe(x.m.wood, [[r - 0.11, y - 0.05], [r, y - 0.05], [r, y + 0.05], [r - 0.11, y + 0.05], [r - 0.11, y - 0.05]], s, (e) => shade(0xc99a62, Math.floor(e * 2), 0.08)); b.lathe(met, [[r + 0.001, y - 0.03], [r + 0.014, y - 0.03], [r + 0.014, y + 0.03], [r + 0.001, y + 0.03]], s, () => mc);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; b.beam(x.m.wood, pol(a, 0, y), pol(a, r - 0.05, y), 0.08, 0.06, shade(0xa9764a, i), { bevel: 0.1 }); } b.lathe(x.m.wood, [[0.09, y - 0.07], [0.09, y + 0.07], [0.001, y + 0.07]], far ? 12 : 14, () => new THREE.Color(0x9c7148));
}

// ── Festes ──────────────────────────────────────────

/** Unterbau: Säule mit Tragring, Halter der Werkzeuge, Presse, Galgen, Kranfuß, Strohkiste, Hitzekanal. */
function machine(k: Kits, T: number) {
  const { b, x, far } = k, n = style(T), { C, Rt } = q(T), P = q(T).pot, { mat, c } = stoneOf(k, n), [met, mc] = fitting(k, n), wood = (i: number) => shade(n === 3 ? B.BLUE : n === 6 ? 0x7a4a34 : 0xa9764a, i, 0.06), s = far ? 18 : 36;
  b.within(frame(C), () => { b.lathe(mat, [[0.62, 0], [0.62, 0.12], [0.5, 0.16], [0.3, 0.24], [0.26, TOP - 0.28], [0.34, TOP - 0.17], [0.001, TOP - 0.17]], s, (_e, i) => (n === 3 ? new THREE.Color([B.CREAM, B.RED, B.CREAM, B.CREAM, B.RED, B.RED][i] ?? B.RED) : c(14100 + i))); });
  // Pfosten für Schablone und Pinsel
  for (const e of [1, 2]) { const p = spotAt(T, e, Rt + 0.62); b.slab(mat, p.x - 0.13, p.x + 0.13, 0, 0.2, p.z - 0.13, p.z + 0.13, c(e), { bev: 0.03 }); b.block(met, p.x, 0.66 + P.h / 2, p.z, 0.06, 1.02 + P.h, 0.06, mc, 'y', 0); b.blob(met, v3(p.x, 1.21 + P.h, p.z), 0.055, 0.055, 0.055, mc, 1, 1, 0, 9, 6); }
  { const p = spotAt(T, 2, Rt + 0.55).add(v3(-1.0, 0, -0.05)); b.within(frame(p, 0.3), () => { b.slab(mat, -0.2, 0.2, 0, 0.6, -0.16, 0.16, c(8), { bev: 0.03 }); for (const [i, h] of [P.band, 0xb5392f, 0xe0a53c].entries()) b.within(frame(v3(-0.12 + i * 0.12, 0.6, (i % 2) * 0.09 - 0.04)), () => { b.lathe(x.m.ware, [[0.035, 0], [0.055, 0.05], [0.05, 0.09]], far ? 6 : 12, () => new THREE.Color(0xe2a066)); b.lathe(k.a.m.clay, [[0.05, 0.075], [0.001, 0.078]], far ? 6 : 12, () => new THREE.Color(h)); }); }); }
  // Tonpresse: Zylinder mit Trichter auf vier Beinen über der Station
  { const p = spotAt(T, 0), y = pressY(T); b.within(frame(p, angle(0)), () => {
    b.lathe(met, [[0.07, y - 0.12], [0.1, y - 0.1], [0.22, y + 0.02], [0.24, y + 0.06], [0.24, y + 0.46], [0.29, y + 0.62], [0.27, y + 0.62], [0.21, y + 0.46], [0.001, y + 0.44]], far ? 12 : 26, (_e, i) => (i > 6 ? new THREE.Color(0xb08660) : mc)); b.lathe(k.a.m.clay, [[0.25, y + 0.55], [0.12, y + 0.62], [0.055, y + 0.64]], far ? 9 : 18, () => new THREE.Color(0xa07450));
    for (const sx of [-1, 1]) { const X = 0.42; b.slab(mat, sx * X - 0.12, sx * X + 0.12, 0, 0.18, 0.36, 0.6, c(sx + 3), { bev: 0.03 }); b.block(x.m.wood, sx * X, (y + 0.9) / 2 + 0.08, 0.48, 0.11, y + 0.74, 0.11, wood(sx), 'y', 0.12); b.block(x.m.wood, sx * X * 0.86, y + 0.22, 0.24, 0.1, 0.1, 0.6, wood(sx + 2), 'z', 0.12); } b.block(x.m.wood, 0, y + 0.22, 0.5, 0.95, 0.12, 0.1, wood(5), 'x', 0.12); b.block(x.m.wood, 0, y + 0.86, 0.48, 0.95, 0.12, 0.12, wood(6), 'x', 0.12); b.block(x.m.wood, 0, y + 0.86, 0.22, 0.12, 0.1, 0.52, wood(7), 'z', 0.12);
  }); }
  // Galgen der Brennhaube, Hitzekanal vom Kuppelofen unter die Station
  { const G = gallows(T), d = G.w.clone().sub(G.p).setY(0).normalize(); b.slab(mat, G.P.x - 0.15, G.P.x + 0.15, 0, 0.22, G.P.z - 0.15, G.P.z + 0.15, c(11), { bev: 0.03 }); b.block(x.m.wood, G.P.x, G.y / 2 + 0.16, G.P.z, 0.14, G.y - 0.1, 0.14, wood(9), 'y', 0.12); const y = v3(0, G.y + 0.09, 0), p0 = G.p.clone().add(y).addScaledVector(d, -0.14), p1 = G.w.clone().add(y).addScaledVector(d, 0.14); b.beam(x.m.wood, p0, p1, 0.12, 0.14, wood(10), { bevel: 0.1 }); b.beam(x.m.wood, G.P.clone().setY(G.y - 0.5), G.p.clone().lerp(G.P, 0.45).setY(G.y + 0.04), 0.08, 0.08, wood(12), { bevel: 0.1 }); for (const p of [G.p, G.w]) b.within(frame(v3(p.x, G.y - 0.03, p.z), Math.atan2(d.x, d.z) + Math.PI / 2), () => wheelOf(k, n, 0.07));
    const e = angle(4), L = Rt + 0.62; b.within(frame(C, e), () => { b.slab(mat, -0.3, 0.3, 0, 0.5, Rt - 0.02, L + 0.2, c(13), { bev: 0.04 }); b.slab(mat, -0.33, 0.33, 0, 0.62, Rt - 0.3, Rt + 0.24, c(14), { bev: 0.04 }); b.slab(met, -0.2, 0.2, 0.6, 0.65, Rt - 0.2, Rt + 0.16, mc, { bev: 0.01 }); }); }
  // Kranfuß und Kiste voll Stroh
  { const { S } = crane(T), e = craneTip(T, 7.5), W = widest(P) + 0.16, H = 0.62; b.slab(mat, S.x - 0.18, S.x + 0.18, 0, 0.28, S.z - 0.18, S.z + 0.18, c(15), { bev: 0.04 }); b.within(frame(v3(e.x, 0, e.z)), () => {
    for (const a of [0, 1, 2, 3]) b.within(frame(v3(0, 0, 0), (a * Math.PI) / 2), () => { for (let j = 0; j < 3; j++) b.slab(x.m.wood, -W, W, 0.03 + j * 0.2, 0.22 + j * 0.2, W - 0.03, W, shade(0xc99c66, a * 3 + j), { bev: 0.01, under: true }); b.block(met, W - 0.02, H / 2 + 0.02, W - 0.01, 0.07, H, 0.07, mc, 'y', 0.05); });
    b.grid(x.m.straw, range(0, TAU, far ? 9 : 24), [0, 0.35, 0.7, 1], (a, r) => { const sq = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))); return { p: pol(a, r * (W - 0.03) * sq, H - 0.06 + 0.12 * (1 - r) + (far ? 0 : 0.025 * Math.sin(a * 5 + r * 9))), uv: [Math.sin(a) * r, Math.cos(a) * r], c: new THREE.Color(0xe8c878) }; }, { closed: true, flip: true }); if (!far) for (let i = 0; i < 26; i++) { const p = pol(i * 2.4, W * 0.85 * Math.sqrt(i / 26), H + 0.02); b.beam(x.m.straw, p, p.clone().add(pol(i * 1.7, 0.16, 0.05)), 0.012, 0.012, shade(0xf0d488, i), { bevel: 0 }); }
  }); }
}
/** Fertige Ware auf Regalen in der offenen Halle: jedes Fach voll. */
const VASES: Array<[Shape, Ware, number]> = [['jar', 'band', 0xffffff], ['jug', 'red', 0xffffff], ['kumpf', 'cream', 0xffffff], ['amphora', 'wave', 0xffffff], ['beaker', 'cream', 0xfff0d8]];
const vase = (k: Kits, T: number, i: number, at: V, h: number) => { const P = q(T).pot, own = i % 2 === 0, [s, w, c] = VASES[i % VASES.length], o: PotOpts = { handles: own ? P.handles : i % 3 ? 0 : 2, tint: own ? P.tint : T === 5 ? 0xf6f2ff : c }; pot(k.x, own ? P.shape : s, own ? P.ware : w, at, own || s !== 'kumpf' ? h : h * 0.7, 14700 + i, o); if (own) bands(k.b, k.a.m.clay, k.far, at, h, P); };
/** Drei gemalte Bänder, dicht um das Gefäß. */
function bands(b: Kits['b'], mat: THREE.Material, far: boolean, at: V, h: number, P: Vessel, only?: number) {
  if (far) return; b.within(frame(at), () => { for (const [i, y] of BANDS.entries()) if (only === undefined || only === i) { const pr = range(y - 0.03, y + 0.03, 2).map((e): [number, number] => [(radius(P, e) / P.h + 0.022) * h, e * h]); b.lathe(mat, [[pr[0][0] - 0.02 * h, pr[0][1]], ...pr, [pr[2][0] - 0.02 * h, pr[2][1]]], 22, () => new THREE.Color(P.band)); } });
}
const hallZ = (T: number) => -(q(T).R - q(T).hall.d / 2 - 0.5);
function hall(k: Kits, T: number) {
  const { b, x, far } = k, n = style(T), { hall: Hq, pot: P } = q(T), y = FLOOR[n], D = Hq.d - 0.5, o: House = { ...Hq, seed: 14200 + T * 20, rise: n === 5 ? 1.25 : n === 4 ? 0.7 : 0.9, porch: D, blind: true, doors: [], arch: 0.84 };
  b.within(frame(v3(0, 0, hallZ(T))), () => {
    house(k, n, o); const W = Hq.w / 2 - 0.42, zb = Hq.d / 2 - D + 0.24, L = 3, dy = (Hq.H - 1.05) / L;
    for (let j = 0; j < L; j++) { const yy = y + 0.12 + j * dy; b.slab(x.m.wood, -W, W, yy, yy + 0.05, zb - 0.2, zb + 0.2, shade(0xc99c66, j), { bev: 0.01, under: true }); const h = Math.min(dy - 0.12, P.h * 0.92), N = Math.floor((W * 2) / (h * 0.98)); for (let i = 0; i < N; i++) if (!far || i % 2 === 0) vase(k, T, i + j * 3 + (T % 2), v3(lerp(-W + h * 0.45, W - h * 0.45, i / (N - 1)), yy + 0.05, zb), h * (i % 2 ? 0.88 : 1)); }
    for (const e of [-1, 0, 1]) b.block(x.m.wood, e * W, y + (L * dy) / 2, zb - 0.16, 0.08, L * dy, 0.08, shade(0x9c7148, e), 'y', 0.12);
  });
}
/** Auslage vorn: Stufen mit bemalten Gefäßen. */
function stand(k: Kits, T: number, i: number) {
  const { b, x, far } = k, n = style(T), { mat, c } = stoneOf(k, n), [X, Z, ry, W] = q(T).stands[i]!, w = W / 2, tiers = T > 3 ? 3 : 2, h = 0.3 + T * 0.035, D = 0.4;
  b.within(frame(v3(X, 0, Z), ry), () => { for (let j = 0; j < tiers; j++) { const y = 0.24 + j * 0.24, z = (tiers / 2 - j - 0.5) * D; b.slab(mat, -w, w, 0, y - 0.04, z - D / 2, z + D / 2 - 0.02, c(i * 9 + j), { bev: 0.02 }); b.slab(x.m.wood, -w - 0.03, w + 0.03, y - 0.04, y, z - D / 2, z + D / 2, shade(0xd8ab74, j), { bev: 0.012, under: true }); const N = Math.floor(W / (h * 1.05)); for (let m = 0; m < N; m++) if (!far || (m + j) % 2 === 0) vase(k, T, m + j + i, v3(lerp(-w + h * 0.5, w - h * 0.5, N > 1 ? m / (N - 1) : 0.5), y, z), h); } });
}

const PIERS = (T: number) => { const { R, C } = q(T), r = R - 0.42; return [-1, 1].map((e) => { const x = C.x + e * 1.0; return v3(x, 0, Math.sqrt(r * r - x * x) - 0.05); }); };
const LAMPS = (T: number) => [v3(q(T).C.x - 1.55, 0, q(T).C.z + q(T).Rt + 0.55), pol(1.48, q(T).Rt + 1.0, 0).add(q(T).C)];

const build = (T: number) => (k: Kits) => {
  const n = style(T), { R, C, Rt, r, back, stands, big, pot: P } = q(T), rim = rimOf(R, 1401), K = kilnAt(T), clay = new THREE.Color(0xc08a62), soot = new THREE.Color(0x7a6656);
  yard(k.t, R, rim, (px, pz, c) => { c.lerp(clay, 0.5 * (1 - smoothstep(Math.hypot(px - C.x, pz - C.z), Rt, Rt + 1))); c.lerp(soot, 0.45 * (1 - smoothstep(Math.hypot(px - K.x, pz - K.z), r, r + 0.7))); return 1.13; });
  hall(k, T); machine(k, T); k.b.within(frame(K), () => { kiln(k, n, main(T)); const o = main(T).mouths[0]; for (let i = 0; i < 3; i++) pot(k.x, P.shape, P.ware, pol(o.a, r - 0.28 - (i % 2) * 0.22, o.y! + 0.02).add(pol(o.a + Math.PI / 2, (i - 1) * 0.26, 0)), 0.36 + T * 0.03, 14650 + i, { tint: 0xffb070 }); });
  back.forEach(([x, z], i) => k.b.within(frame(v3(x, 0, z)), () => kiln(k, n, second(T, i))));
  stands.forEach((_, i) => stand(k, T, i)); big.forEach(([x, z, h], i) => { pot(k.x, 'jar', T === 5 ? 'cream' : i ? 'wave' : 'band', v3(x, 0, z), h, 14800 + i, { handles: 4, tint: T === 5 ? 0xf6f2ff : 0xffffff }); });
  const E = PIERS(T); way(k, n, E[0].x + 0.27, E[1].x - 0.27, C.z + Rt + 1.06, E[0].z + 0.12, 14060); ringWay(k, n, C, Rt + 0.28, Rt + 1.04, T === 2 ? -0.5 : -0.55, 0.85, 14070);
  E.forEach((p, i) => pier(k, n, p, 1.1 + T * 0.12, 0.36 + T * 0.03, 14080 + i)); LAMPS(T).forEach((p, i) => light(k, n, p, 14090 + i));
  dressYard(k.t, R, rim, 55, 60, (px, pz) => Math.hypot(px, pz) < R - 0.1 && pz > hallZ(T) + q(T).hall.d / 2 + 0.3 && Math.hypot(px - C.x, pz - C.z) > Rt + 1 && Math.hypot(px - K.x, pz - K.z) > r + 0.3 && !(Math.abs(px - C.x) < 1.1 && pz > C.z) && stands.every(([x, z, , w]) => Math.hypot(px - x, pz - z) > w / 2 + 0.3) && [...back.map(([x, z, h]) => [x, z, h]), ...big.map(([x, z, h]) => [x, z, h * 0.5])].every(([x, z, h]) => Math.hypot(px - x, pz - z) > h + 0.2));
};

// ── Gefäße auf dem Tisch ────────────────────────────

function wares(T: number, g: THREE.Group, kit: BauKit, day: DaylightState, anims: Anim[]) {
  const P = q(T).pot, n = style(T), M = A.antikMaterials(kit, day), pm = potteryMaterials(kit), ctx = (b: Kits['b']): Ctx => ({ b, m: pm, fern: false }), at0 = v3(0, 0, 0), opt: PotOpts = { handles: P.handles, tint: P.tint, ry: 0 }, base = radius(P, 0) + 0.03;
  const heads = swarm(g, 6, (b) => { b.lathe(M.wood, [[base + 0.05, 0], [base + 0.05, 0.05], [base + 0.03, 0.07], [0.001, 0.07]], 20, (a) => shade(n === 3 ? 0x9c7148 : 0xb98d5e, Math.floor(a), 0.1)); });
  const lump = swarm(g, 1, (b) => b.blob(M.clay, v3(0, 0.1, 0), 0.13 + T * 0.006, 0.1, 0.13 + T * 0.006, new THREE.Color(0xa8784e), 4, 0.95, 0.06, 16, 10)), wet = swarm(g, 1, (b) => pot(ctx(b), P.shape, 'wet', at0, P.h, 14900, { ry: 0 })), raw = swarm(g, 4, (b) => pot(ctx(b), P.shape, 'raw', at0, P.h, 14901, { ry: 0, handles: P.handles })), fired = swarm(g, 2, (b) => pot(ctx(b), P.shape, P.ware, at0, P.h, 14902, opt));
  const ring = BANDS.map((_, i) => swarm(g, 5, (b) => bands(b, M.clay, false, at0, P.h, P, i))), eu = new THREE.Euler(), sc = v3(1, 1, 1);
  const step = (time: number) => {
    const t = cycle(time, LOOP), s = u(t), e = turn(t); lump.hide(0); wet.hide(0); for (let i = 0; i < 4; i++) raw.hide(i); for (let i = 0; i < 2; i++) fired.hide(i); for (const r of ring) for (let i = 0; i < 5; i++) r.hide(i);
    for (let i = 0; i < 6; i++) {
      const a = angle(i) + (1 - e) * (Math.PI / 3), p = pol(a, q(T).Rt, TOP).add(q(T).C), spin = i === 1 || i === 2 ? -Math.max(0, Math.min(s, 9.8) - 2) * 7 : 0; eu.set(0, a + spin, 0); heads.put(i, p, eu); p.y = HEAD;
      if (i === 0) { const f = clamp((s - 5.6) / 0.35, 0, 1), y0 = pressY(T) - 0.34; if (s > TURN) { const k = smoothstep(s, 2.2, 5.4); sc.set(lerp(0.4, 1, k), Math.max(0.05, 1.1 * k), lerp(0.4, 1, k)); lump.put(0, v3(p.x, lerp(y0 + 0.2 * (1 - k), HEAD, f * f), p.z), eu, sc); } }
      if (i === 1) { const k = grow(t); if (s < 3.4) { sc.setScalar(1).setY(lerp(1, 0.75, smoothstep(s, 2.8, 3.4))); lump.put(0, p, eu, sc); } else { sc.set(lerp(1.22, 1, k), lerp(0.24, 1, k), lerp(1.22, 1, k)); wet.put(0, p, eu, sc); } }
      if (i === 2 || i === 3 || (i === 4 && s < 6)) { raw.put(i - 2, p, eu); ring.forEach((r, j) => { if (i > 2 || s > DAB[j] + 0.35) r.put(i - 2, p, eu); }); }
      if (i === 4 && s >= 6) { fired.put(0, p, eu); ring.forEach((r) => r.put(2, p, eu)); }
      if (i === 5 && s < 7.8) { if (s > 3.3) { const c = craneTip(T, t); p.set(c.x, HEAD + hook(T, t), c.z); eu.set(0, a + crane(T).da * swing(t), 0); } fired.put(1, p, eu); ring.forEach((r) => r.put(3, p, eu)); }
    }
    for (const w of [heads, lump, wet, raw, fired, ...ring]) w.done();
  };
  step(0); anims.push(step);
}

// ── Stufen ──────────────────────────────────────────

const stage = (T: number, colors: [number, number]): StageSpec => {
  const n = style(T), E = PIERS(T), { C, Rt, back } = q(T), w1 = pol(0.56, Rt + 0.85, 0).add(C), w2 = v3(C.x - 0.45, 0, C.z + Rt + 0.8);
  return {
    key: `toepferei-${T}`, distance: 36 + T * 4, build: build(T), moving: moving(T), fires: LAMPS(T).map((p) => lightFire(n, p)),
    flags: E.map((p, i) => ({ at: besidePier(p, 0.36 + T * 0.03, i ? 1 : -1), top: 2.3 + T * 0.25, len: 0.85, h: 0.44, dir: (i ? 1 : -1) as 1 | -1, color: colors[i] })),
    work: [
      { at: [w1.x, w1.z], face: Math.PI + 1.1, job: 'formt das Gefäß auf der Töpferscheibe', path: [[C.x, E[0].z], [C.x + 0.1, E[0].z - 0.65], [w1.x, w1.z]] },
      { at: [w2.x, w2.z], face: Math.PI, job: 'malt mit dem Pinsel Bänder auf das Gefäß', path: [[C.x, E[0].z], [w2.x, w2.z]] },
    ],
    effects: (g, day, anims, kit) => {
      const K = kilnAt(T), M = main(T); wares(T, g, kit, day, anims);
      kilnFire(g, kit, day, anims, [mouthFire(M, M.mouths[0], 0, K), mouthFire(M, M.mouths[1], 0.26, K), ...back.map(([x, z], i) => mouthFire(second(T, i), second(T, i).mouths[0], 0.2, v3(x, 0, z)))]);
      addSoftSmoke(g, day, anims, K.clone().setY(ventTop(M) - 0.06), { opacity: 0.5, size: 1.0 + T * 0.08, height: 3.2 });
      back.forEach(([x, z], i) => addSoftSmoke(g, day, anims, v3(x, ventTop(second(T, i)) - 0.05, z), { opacity: 0.4, size: 0.85, height: 2.5 }));
    },
  };
};
export const TOEPFEREI_STUFEN: Stages = { 2: stage(2, [B.RED, B.OCHRE]), 3: stage(3, [A.RED, A.BLUE]), 4: stage(4, [0xb5392f, 0xe0a53c]), 5: stage(5, [REN_BLUE, 0xb5392f]) };
