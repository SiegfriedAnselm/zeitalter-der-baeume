// Kanonengießerei (Epoche 6, s_cannonfoundry): Links schmilzt Eisen in einem langen gemauerten Flammofen mit hohem Schornstein. Durch das
// Stichloch läuft es über eine Rinne und einen schwenkbaren Auslauf oben in die stehende Form. Ist der Guss fest, klappt die Form in zwei
// Hälften auf; das glühende Rohr hängt an der Laufkatze des Holzkrans, fährt nach rechts, wird auf den Wagen gestellt und umgelegt, während
// der Wagen darunter wegrollt, und kommt in die Halle. Davor steht ein fertiges Geschütz mit Kugeln. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { blockRing } from './antike';
import { antikModel, buildAntikYard, paving, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { ropeDrum } from './baustoff';
import { luke, lukeLeaf, lukeRoom } from './druck';
import { addSoftSmoke } from './effekte';
import { spot } from './erz';
import { cord, embers, hotMetal, IRON_DARK, piece, sparks, steam, stretch } from './esse';
import { cycle, moltenMaterial, ribbon, sheet, stream, track, wayLength } from './fliessen';
import type { BauKit } from './kit';
import { arcSlab, arcStones } from './kultur';
import { ballStack, CARRIAGE, GUN, gunBarrel, gunCarriage } from './kanone';
import { kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { BEAM, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, treeShield, type Box } from './mittelalter';
import { coalHeap } from './ofen';
import { boxTree, facade, hipRoof, renaissance, rustica, starCornice, stringCourse, tone, type Bay, type Ren } from './renaissance';
import { CART, CART_WHEELS, cartWheel, flatCart, hofOf, ironHoop, runner, sheave, steelBar, tapered } from './stahl';
import { frame, pick, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, yard } from './urzeit';

const { clamp, lerp } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 6.35, rim = (a: number) => 6.02 + 0.12 * Math.sin(a * 3 + 0.4) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 19001) - 0.5) * 0.36;
/** Flammofen: Kasten, Feuerloch, Stichbogen; Schornstein dahinter. */
const OVEN: Box = { x0: -4.75, x1: -1.35, z0: -3.7, z1: -1.55 }, OX = (OVEN.x0 + OVEN.x1) / 2, OEAVE = 3.95, FIRE = { x: -3.85, y: 0.42, w: 0.86, h: 1.02 }, TAP = { x: -2.2, y: 2.16, w: 0.72, h: 0.78 };
const STACK = v3(-3.35, 0, -4.2), SH = 7.7, sw = (y: number) => lerp(0.74, 0.44, clamp(y / SH, 0, 1));
/** Halle mit Tor. */
const HALL: Box = { x0: 0.35, x1: 4.05, z0: -4.3, z1: -1.55 }, HX = 2.2, HEAVE = 4.45, HRISE = 1.35, DOOR = { w: 1.62, h: 2.0 }, L = (x: number) => x - (HALL.x0 + HALL.x1) / 2;
/** Form: Mitte, Höhe des Sockels, Radien, Höhe; Scharnier links. */
const F = v3(TAP.x, 0, 0.85), FOOT = 0.42, MOLD = { r0: 0.205, r1: 0.36, h: 1.66 }, HINGE = v3(F.x - 0.44, FOOT, F.z), STAND = FOOT + 0.02 + GUN.knob;
const RUN = [v3(TAP.x, 2.33, OVEN.z1 - 0.42), v3(TAP.x, 2.3, OVEN.z1 + 0.05), v3(TAP.x, 2.24, -0.08)], RW = 0.15, PIVOT = v3(TAP.x, 0, -0.1), ARM = F.z - PIVOT.z;
/** Kran: Höhe der Balken, Ende links und rechts, Haken über den Schildzapfen, Ketten. */
const BY = 4.1, KX0 = -3.85, KX1 = 3.55, CHAIN = 1.0, SPAN = 0.29, REST = 0.1;
/** Wagen: Mitte beim Aufstellen, in der Halle; Stelle der Traube auf dem Wagen (vor der Mitte des Wagens). */
const SEAT = -0.72, HOME = F.z - SEAT, INSIDE = -2.95, FLAT = 0.31;

// ── Ablauf ──────────────────────────────────────────
const T = 76, FLOW = 0.8, STOP = 8.5;
const swing = (t: number) => track(cycle(t, T), [[11, 0], [13.5, 1], [36, 1], [39, 0]]);
const open = (t: number) => track(cycle(t, T), [[14, 0], [18.5, 1], [31, 1], [35.5, 0]]);
const trolley = (t: number) => track(cycle(t, T), [[14, REST], [18.6, F.x], [25.5, F.x], [34, HX], [49, HX], [54, REST]]);
/** Winkel des Rohrs: 0 = steht, 1 = liegt. */
const lay = (t: number) => track(cycle(t, T), [[37.4, 0], [44, 1]]);
const LOW = STAND + GUN.pin, ON = CART.bed + 0.02 + GUN.knob + GUN.pin, HIGH = LOW + 0.55;
/** Höhe der Schildzapfen beim Umlegen: Die Traube bleibt auf dem Wagen, am Ende liegt das Rohr in den Sätteln. */
const laid = (k: number) => { const e = (k * Math.PI) / 2; return CART.bed + 0.02 + GUN.knob * (1 - k) + GUN.pin * Math.cos(e) + FLAT * k; };
/** Höhe, auf der die Kette greift. */
const hook = (t: number) => { const c = cycle(t, T); return c < 37.4 ? track(c, [[18.6, 2.45], [21.4, LOW], [22.4, LOW], [25.4, HIGH], [34, HIGH], [37.2, ON]]) : c < 44.4 ? laid(lay(t)) : track(c, [[45, laid(1)], [48.4, 2.45]]); };
const HELD = 22, LAND = 37.3, GONE = 58;
/** Der Wagen rollt beim Umlegen um eine halbe Rohrlänge weiter, dann ins Haus. */
const slid = (t: number) => -GUN.pin * Math.sin((lay(t) * Math.PI) / 2);
const cart = (t: number) => { const c = cycle(t, T); return c < 48.6 ? HOME + slid(t) : track(c, [[48.8, HOME - GUN.pin], [55.4, INSIDE], [62.4, INSIDE], [69, HOME]]); };
const gate = (t: number) => track(cycle(t, T), [[44.6, 0], [47.6, 1], [55.2, 1], [57.6, 0], [59.6, 0], [62.2, 1], [68, 1], [70.4, 0]]);
const heat = (c: number) => track(c, [[6, 0.95], [14, 0.72], [22, 0.5], [34, 0.27], [46, 0.08], [52, 0]]);
const LEAF = 0x3f6f5a, IRON_GUN = 0x8a857e;
const dark = () => tone(IRON_DARK), oak = (s: number) => shade(OAK, 19010 + s, 0.09);

// ── Flammofen ───────────────────────────────────────
function buildOven(S: Ren, h: Hof) {
  const { b, m } = S, X = (x: number) => x - OX, fire = luke(X(FIRE.x), FIRE.y, FIRE.w, FIRE.h, 0.34), tap = luke(X(TAP.x), TAP.y, TAP.w, TAP.h, 0.3), MID = 1.86;
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, OVEN, f, 0, (w) => {
    const bays: Bay[] = f === 'front' ? [fire, tap] : [];
    facade(S, w, OEAVE, bays, 1901 + w); rustica(S, w, 0, MID - 0.02, f === 'front' ? [fire] : [], 19012 + w, 0.08); stringCourse(S, w, MID, 19014);
    starCornice(S, w, OEAVE - 0.68, 19016, { corner: f === 'left' || f === 'right' ? 0.296 : 0.3, stars: 0.55 });
    // Eiserne Anker halten das Mauerwerk zusammen
    for (const x of f === 'front' ? [X(FIRE.x), X(-3.05)] : range(-w / 2 + 0.6, w / 2 - 0.6, 2)) { b.block(m.iron, x, 2.62, 0.03, 0.07, 0.8, 0.05, dark(), 'y', 0.1); b.blob(m.iron, v3(x, 2.62, 0.07), 0.07, 0.07, 0.03, dark(), 1, 1, 0, 8, 4); }
    if (f !== 'front') return;
    const glow = tone(0xe0703c);
    for (const q of [fire, tap]) {
      // Glühender Raum hinter der Öffnung, ganz aus Ziegeln
      const T0 = q.T ?? 0.3, x0 = q.x - q.w / 2 - 0.2, x1 = q.x + q.w / 2 + 0.2, y0 = q.y - 0.02, y1 = q.y + q.h + 0.12, z0 = -T0, z1 = -T0 - 0.95, P = (x: number, y: number, z: number) => v3(x, y, z), k: [number, number] = [1, 0.62];
      b.quad(m.brick, P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), glow, 1.6, [0, 0], k); b.quad(m.brick, P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), glow, 1.6, [0, 0], k); b.quad(m.brick, P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), glow, 1.6, [0, 0], k);
      b.quad(m.brick, P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), tone(0x9a4a2c), 1.6); b.quad(m.brick, P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), tone(0x8a4028), 1.6);
    }
    b.slab(m.stone, fire.x - 0.62, fire.x + 0.62, FIRE.y - 0.12, FIRE.y, -0.36, 0.2, pick(QUOIN, 19020), { bev: 0.025, under: true });
    // Eiserne Feuertür, weit aufgeklappt an der Wand
    b.within(frame(v3(fire.x - FIRE.w / 2 - 0.02, FIRE.y + 0.01, 0.1), -2.5), () => lukeLeaf({ ...S, m: { ...m, wood: m.iron } }, 1, FIRE.w * 0.96, FIRE.h - 0.02, false, 19022, 0x7a8288));
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(S, sx < 0 ? OVEN.x0 : OVEN.x1, sz < 0 ? OVEN.z0 : OVEN.z1, sx, sz, MID + 0.2, OEAVE - 0.7, 19024 + sx * 3 + sz, 0.5);
  hipRoof(S, OVEN, OEAVE + 0.06, 1.0, 19030, 0.3);
  // Schornstein: nach oben schmaler, mit Eisenbändern und Sternenfries unter der Krone
  b.within(frame(STACK), () => {
    blockRing(b, m.stone, sw(0) + 0.13, sw(0) + 0.13, 0.4, -0.05, 0.3, 0.55, 19032, (s) => pick(QUOIN, s), 0.03); tapered(h.M, { w: sw, y0: 0, y1: SH, seed: 9, tint: 0xfff0dc }); for (const y of [4.9, 5.9]) ironHoop(h.M, sw(y), y);
    const q: Box = { x0: -sw(SH) - 0.03, x1: sw(SH) + 0.03, z0: -sw(SH) - 0.03, z1: sw(SH) + 0.03 }; for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, SH - 0.74, (w) => starCornice(S, w, 0, 19034, { corner: f === 'left' || f === 'right' ? 0.196 : 0.2, stars: 0.4 }));
    const e = sw(SH); blockRing(b, m.stone, e + 0.04, e + 0.04, 0.2, SH - 0.04, SH + 0.42, 0.4, 19036, (s) => pick(QUOIN, s).lerp(tone(0x3a2c26), 0.35), 0.02); b.quad(m.stone, v3(-e, SH + 0.12, e), v3(e, SH + 0.12, e), v3(e, SH + 0.12, -e), v3(-e, SH + 0.12, -e), tone(0x54423a));
  });
}

// ── Rinne und Form ──────────────────────────────────
function buildMold(h: Hof) {
  const { M } = h, { b, m } = M;
  runner(M, RUN.slice(1), RW, 19040, 1.72);
  // zwei Pfeiler unter der Rinne, der vordere trägt den Zapfen des Auslaufs
  for (const z of [-1.05, -0.3]) { b.slab(m.stone, TAP.x - 0.2, TAP.x + 0.2, 0, 1.6, z - 0.17, z + 0.17, pick(QUOIN, 19044 + z), { bev: 0.03, tile: 1.4 }); b.slab(m.stone, TAP.x - 0.27, TAP.x + 0.27, 1.6, 1.73, z - 0.23, z + 0.23, pick(QUOIN, 19046 + z), { bev: 0.025, under: true }); b.slab(m.stone, TAP.x - 0.27, TAP.x + 0.27, 0, 0.18, z - 0.24, z + 0.24, pick(QUOIN, 19048 + z), { bev: 0.03 }); }
  // runder Sockel mit Eisenplatte, Scharniersäule links
  b.within(frame(F), () => { arcStones(b, m.stone, { r0: 0.3, r1: 0.72, y0: 0, y1: 0.24, a0: 0, a1: TAU }, 0.45, (s) => pick(QUOIN, s), 19050, { outer: true, bev: 0.025, inner: false }); b.lathe(m.stone, [[0.56, 0.2], [0.56, FOOT - 0.04], [0.53, FOOT - 0.015], [0.001, FOOT - 0.015]], b.far ? 12 : 28, (a) => pick(QUOIN, 19052 + Math.floor((a / TAU) * 6))); b.lathe(m.iron, [[0.42, FOOT - 0.015], [0.42, FOOT], [0.09, FOOT], [0.08, FOOT - 0.01], [0.001, FOOT - 0.01]], b.far ? 12 : 28, () => dark()); });
  b.block(m.stone, HINGE.x - 0.12, 0.2, HINGE.z, 0.4, 0.42, 0.44, pick(QUOIN, 19054), 'y', 0.1); b.block(m.iron, HINGE.x - 0.1, 1.2, HINGE.z, 0.13, 1.72, 0.16, dark(), 'y', 0.1);
  for (const y of [0.62, 1.94]) b.block(m.iron, HINGE.x - 0.03, y, HINGE.z, 0.16, 0.07, 0.1, dark(), 'x', 0.1);
}
/** Hälfte der Form; Ursprung = Scharnier in Höhe des Sockels, `s` = 1 vorn, −1 hinten. */
const half = (h: Hof, s: 1 | -1) => {
  const { b, m } = h.M, a0 = s > 0 ? -Math.PI / 2 : Math.PI / 2, a1 = a0 + Math.PI, clay = shade(0xc08a62, 19060 + s, 0.04), seg = b.far ? 6 : 14, H = MOLD.h;
  b.within(frame(v3(F.x - HINGE.x, 0, 0)), () => {
    arcSlab(b, m.stone, { r0: MOLD.r0, r1: MOLD.r1, y0: 0.005, y1: H, a0, a1 }, clay, { outer: true, seg, bev: 0.02 });
    // Eisenbänder mit Laschen: am Scharnier und am Verschluss
    for (const y of [0.12, 0.62, 1.1, H - 0.14]) { arcSlab(b, m.iron, { r0: MOLD.r1 - 0.01, r1: MOLD.r1 + 0.028, y0: y - 0.045, y1: y + 0.045, a0, a1 }, dark(), { outer: true, seg, bev: 0 }); b.block(m.iron, MOLD.r1 + 0.05, y, s * 0.028, 0.12, 0.09, 0.045, dark(), 'x', 0); b.block(m.iron, -MOLD.r1 - 0.04, y, s * 0.03, 0.14, 0.09, 0.05, dark(), 'x', 0); }
  });
  b.within(frame(v3(0, 0, 0)), () => { for (const y of s > 0 ? [0.12, 1.1] : [0.62, H - 0.14]) b.lathe(m.iron, [[0.001, y - 0.07], [0.04, y - 0.07], [0.04, y + 0.07], [0.001, y + 0.07]], 10, () => tone(0x8e979e)); });
};
/** Schwenkbarer Auslauf; Ursprung = Zapfen am Ende der Rinne, reicht nach +Z bis über die Form. */
const spoutArm = (h: Hof) => {
  const { b, m } = h.M, y0 = 2.225, y1 = 2.17, z1 = ARM - 0.06, c = tone(0x8c949a), w = RW / 2 + 0.02;
  b.beam(m.iron, v3(0, y0 - 0.035, 0.02), v3(0, y1 - 0.035, z1), w * 2, 0.03, tone(0x5c5450), { bevel: 0 }); for (const s of [-1, 1]) b.beam(m.iron, v3(s * w, y0 + 0.005, 0.02), v3(s * w, y1 + 0.005, z1), 0.03, 0.12, c, { bevel: 0 });
  b.beam(m.iron, v3(0, 1.78, 0.02), v3(0, y1 - 0.06, z1 * 0.62), 0.045, 0.045, dark(), { bevel: 0.15 }); b.block(m.iron, 0, 1.96, 0.02, 0.07, 0.46, 0.07, dark(), 'y', 0.2); b.beam(m.wood, v3(w, y0 + 0.03, 0.18), v3(w + 0.46, y0 + 0.06, 0.24), 0.045, 0.045, shade(OAK_LIGHT, 19068), { bevel: 0.2 });
};

// ── Kran ────────────────────────────────────────────
function buildGantry(h: Hof) {
  const { b, m } = h.M, z = F.z;
  for (const s of [-1, 1]) b.block(m.wood, (KX0 + KX1) / 2, BY, z + s * 0.2, KX1 - KX0 + 0.5, 0.28, 0.16, shade(OAK, 19070 + s), 'x', 0.1);
  for (const [i, x] of [KX0, KX1].entries()) {
    for (const s of [-1, 1]) { b.beam(m.wood, v3(x, 0.12, z + s * 0.98), v3(x, BY - 0.12, z + s * 0.22), 0.2, 0.2, shade(BEAM, 19074 + i * 2 + s), { up: v3(1, 0, 0), bevel: 0.12 }); b.block(m.stone, x, 0.08, z + s * 1.0, 0.44, 0.26, 0.44, pick(QUOIN, 19078 + i * 2 + s), 'y', 0.1); }
    b.block(m.wood, x, 1.15, z, 0.13, 0.17, 1.72, oak(i), 'z', 0.1); b.block(m.wood, x, BY - 0.2, z, 0.22, 0.18, 0.7, shade(OAK_DARK, 19082 + i), 'z', 0.1);
    const d = i ? -1 : 1; for (const s of [-1, 1]) b.beam(m.wood, v3(x + d * 0.02, 2.75, z + s * 0.45), v3(x + d * 1.1, BY - 0.1, z + s * 0.2), 0.12, 0.14, oak(4 + i * 2 + s), { bevel: 0.1 });
    for (const s of [-1, 1]) b.block(m.iron, x, BY, z + s * 0.2, 0.09, 0.3, 0.18, dark(), 'y', 0);
  }
  for (const x of range(KX0 + 1.4, KX1 - 1.4, 3)) b.block(m.wood, x, BY + 0.17, z, 0.12, 0.08, 0.62, oak(10 + x), 'z', 0.1);
  // Umlenkrolle auf dem rechten Bock, darunter die Winde
  for (const s of [-1, 1]) b.block(m.wood, KX1 + 0.12, BY + 0.27, z + s * 0.1, 0.34, 0.34, 0.06, oak(17 + s), 'y', 0.1); b.within(frame(v3(KX1 + 0.16, BY + 0.34, z), Math.PI / 2), () => sheave(h.M, 0.14, 0.09, 19086));
  for (const s of [-1, 1]) b.block(m.wood, KX1 + 0.16, 1.32, z + s * 0.36, 0.34, 0.12, 0.1, oak(14 + s), 'x', 0.1);
}
/** Laufkatze auf den Balken; Ursprung = Mitte zwischen den Balken. */
const trolleyCar = (h: Hof) => {
  const { M } = h, { b, m } = M; for (const s of [-1, 1]) b.block(m.wood, 0, 0.36, s * 0.2, 0.66, 0.14, 0.12, oak(20 + s), 'x', 0.1); for (const x of [-0.26, 0.26]) b.block(m.wood, x, 0.36, 0, 0.1, 0.12, 0.3, oak(24 + x), 'z', 0.1);
  for (const x of [-0.22, 0.22]) for (const s of [-1, 1]) b.within(frame(v3(x, 0.24, s * 0.2), Math.PI / 2), () => sheave(M, 0.1, 0.07, 19090)); b.within(frame(v3(0, 0.36, 0), Math.PI / 2), () => sheave(M, 0.15, 0.1, 19092));
};
/** Tragbalken mit zwei langen Ketten und Ösen für die Schildzapfen; Ursprung = Höhe der Zapfen. */
const slings = (h: Hof) => {
  const { b, m } = h.M;
  b.block(m.wood, 0, CHAIN, 0, SPAN * 2 + 0.2, 0.13, 0.14, shade(OAK, 19095), 'x', 0.12); b.block(m.iron, 0, CHAIN, 0, 0.13, 0.17, 0.17, dark(), 'y', 0); if (!b.far) b.tube(m.iron, range(0, Math.PI, 6).map((e) => v3(Math.cos(e) * 0.07, CHAIN + 0.08 + Math.sin(e) * 0.1, 0)), [0.02], dark(), 6);
  for (const s of [-1, 1]) {
    b.block(m.iron, s * SPAN, CHAIN, 0, 0.06, 0.15, 0.16, dark(), 'y', 0);
    if (b.far) { b.block(m.iron, s * SPAN, CHAIN / 2, 0, 0.03, CHAIN, 0.03, dark(), 'y', 0); continue; }
    const n = 17, y0 = 0.1, y1 = CHAIN - 0.07; for (let i = 0; i < n; i++) b.within(frame(v3(s * SPAN, lerp(y0, y1, (i + 0.5) / n), 0), i % 2 ? Math.PI / 2 : 0), () => b.tube(m.iron, range(0, TAU, 8).map((e) => v3(Math.cos(e) * 0.02, Math.sin(e) * 0.036, 0)), [0.009], dark(), 5));
    b.within(frame(v3(s * SPAN, 0, 0), Math.PI / 2), () => b.tube(m.iron, range(0, TAU, 14).map((e) => v3(Math.cos(e) * 0.075, 0.012 + Math.sin(e) * 0.085, 0)), [0.02], dark(), 7));
  }
};

// ── Halle ───────────────────────────────────────────
function buildHall(S: Ren) {
  const { b, m } = S, door = luke(L(HX), 0, DOOR.w, DOOR.h, 0.28), pane = (x: number, y: number, w = 0.72): Bay => ({ x, y, w, h: 1.0, kind: 'cross', top: 'flat' }), base = 0.4;
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, HALL, f, 0, (w) => {
    const bays: Bay[] = f === 'front' ? [door, pane(-1.25, 2.42, 0.62), pane(1.25, 2.42, 0.62)] : f === 'back' ? [-1.15, 0, 1.15].flatMap((x) => [pane(x, 0.95), pane(x, 2.5)]) : [-0.65, 0.65].flatMap((x) => [pane(x, 0.95, 0.62), pane(x, 2.5, 0.62)]);
    facade(S, w, HEAVE, bays, 1910 + w); for (const [x0, x1] of f === 'front' ? [[-w / 2 - 0.05, door.x - DOOR.w / 2 - 0.3], [door.x + DOOR.w / 2 + 0.3, w / 2 + 0.05]] : [[-w / 2 - 0.05, w / 2 + 0.05]]) b.slab(m.stone, x0, x1, 0, base, -0.02, 0.07, tone(0xe2caa0), { bev: b.far ? 0 : 0.02 });
    if (f !== 'front') stringCourse(S, w, 2.24, 19100); starCornice(S, w, HEAVE - 0.68, 19102, { corner: f === 'left' || f === 'right' ? 0.296 : 0.3, stars: 0.55 });
    if (f !== 'front') return;
    // Fertige Rohre liegen links und rechts auf Balken
    lukeRoom(S, door, 2.35, 19104, () => { for (const s of [-1, 1]) for (let j = 0; j < 2; j++) for (let k = 0; k < 2 - j; k++) b.within(frame(v3(s * (0.8 + k * 0.38 + j * 0.19), 0.3 + j * 0.32, -1.25), 0, Math.PI / 2), () => gunBarrel(b, m.iron, IRON_GUN, { band: S.r.brass })); for (const s of [-1, 1]) for (const z of [-0.75, -1.7]) b.block(m.wood, s * 1.0, 0.06, z, 0.8, 0.12, 0.13, oak(30 + s + z), 'x', 0.1); }, { side: 0.62, up: 0.2, tint: 0xe8c890 });
    b.within(frame(v3(0, 2.92, 0.05)), () => treeShield(S, 0.8, 0x2f6b8c, 19106));
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(S, sx < 0 ? HALL.x0 : HALL.x1, sz < 0 ? HALL.z0 : HALL.z1, sx, sz, base + 0.02, HEAVE - 0.7, 19108 + sx * 3 + sz, 0.6);
  hipRoof(S, HALL, HEAVE + 0.06, HRISE, 19110, 0.32);
}
/** Zwei Sättel auf dem Wagen, in denen das liegende Rohr ruht. */
const saddles = (h: Hof) => { const { b, m } = h.M; for (const [z, r, y] of [[SEAT + 0.36, 0.16, FLAT], [SEAT + 1.2, 0.125, FLAT]] as const) { const top = CART.bed + y - r * 0.55; for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.3, CART.bed, z), v3(s * 0.19, top + 0.14, z), 0.13, 0.12, shade(OAK_DARK, 19115 + s + z), { bevel: 0.1 }); b.slab(m.wood, -0.3, 0.3, CART.bed, CART.bed + y - r - 0.005, z - 0.06, z + 0.06, oak(40 + z), { bev: 0.01 }); } };

const GUNSPOT = { at: v3(-0.35, 0, 3.75), ry: -0.75 };
const spec = (kit: BauKit): AntikYard => {
  const S = (t: Hof['t'], a: Hof['a']) => { hofOf(kit, t, a); return renaissance(kit, a); }, hof = (t: Hof['t'], a: Hof['a']) => hofOf(kit, t, a), Z0 = cart(0), X0 = trolley(0), H0 = hook(0);
  return {
    key: 'kanonengiesserei', distance: 62,
    fires: [{ at: v3(FIRE.x - 0.12, FIRE.y + 0.06, OVEN.z1 - 0.7), r: 0.2, h: 0.72, light: 6 }, { at: v3(FIRE.x + 0.16, FIRE.y + 0.06, OVEN.z1 - 0.82), r: 0.17, h: 0.58 }, torchFlame(v3(-4.55, 0, 2.1)), torchFlame(v3(4.35, 0, 0.1))],
    moving: [
      ...([1, -1] as const).map((s) => ({ name: `form${s}`, at: HINGE, build: (t: Hof['t'], a: Hof['a']) => half(hof(t, a), s), move: (o: THREE.Object3D, t: number) => { o.rotation.y = -s * 1.85 * open(t); } })),
      { name: 'auslauf', at: PIVOT, build: (t, a) => spoutArm(hof(t, a)), move: (o, t) => { o.rotation.y = 1.75 * swing(t); } },
      { name: 'stopfen', at: v3(TAP.x, RUN[1].y, OVEN.z1 + 0.1), build: (t, a) => { const { b, m } = hof(t, a).M; b.block(m.iron, 0, 0.07, 0, RW + 0.1, 0.18, 0.035, tone(0x8c949a), 'y', 0.05); b.block(m.iron, 0, 0.42, 0, 0.035, 0.56, 0.035, dark(), 'y', 0.1); b.block(m.wood, 0, 0.7, 0, 0.22, 0.05, 0.05, shade(OAK_LIGHT, 19120), 'x', 0.2); }, move: (o, t) => { o.position.y = 0.2 * track(cycle(t, T), [[0.3, 0], [1, 1], [STOP - 0.5, 1], [STOP + 0.1, 0]]); } },
      { name: 'katze', at: v3(X0, BY, F.z), build: (t, a) => trolleyCar(hof(t, a)), move: (o, t) => { o.position.x = trolley(t) - X0; } },
      { name: 'gehaenge', at: v3(X0, H0, F.z), build: (t, a) => slings(hof(t, a)), move: (o, t) => { o.position.x = trolley(t) - X0; o.position.y = hook(t) - H0; } },
      { name: 'trommel', at: v3(KX1 + 0.18, 1.42, F.z), build: (t, a) => { const M = hof(t, a).M; ropeDrum(M, 0.12, 0.6, 19125); for (const s of [-1, 1]) { M.b.beam(M.m.iron, v3(0, 0, s * 0.46), v3(0, s * 0.3, s * 0.46), 0.04, 0.04, dark(), { bevel: 0 }); M.b.block(M.m.wood, 0, s * 0.3, s * 0.56, 0.05, 0.05, 0.2, shade(OAK_LIGHT, 19126 + s), 'z', 0.2); } }, move: (o, t) => { o.rotation.z = (hook(t) + trolley(t)) / 0.12; } },
      { name: 'wagen', at: v3(HX, 0, Z0), build: (t, a) => { flatCart(hof(t, a).M, 19130); saddles(hof(t, a)); }, move: (o, t) => { o.position.z = cart(t) - Z0; } },
      ...CART_WHEELS.map((w, i) => ({ name: `rad${i}`, at: w.clone().add(v3(HX, 0, Z0)), build: (t: Hof['t'], a: Hof['a']) => cartWheel(hof(t, a).M, i), move: (o: THREE.Object3D, t: number) => { o.position.z = cart(t) - Z0; o.rotation.x = (cart(t) - Z0) / CART.r; } })),
      ...([-1, 1] as const).map((s) => ({ name: `tor${s}`, at: v3(HX + s * (DOOR.w / 2 + 0.01), 0.03, HALL.z1 + 0.1), build: (t: Hof['t'], a: Hof['a']) => lukeLeaf(S(t, a), -s as 1 | -1, DOOR.w / 2, DOOR.h - 0.03, true, 19140 + s, LEAF), move: (o: THREE.Object3D, t: number) => { o.rotation.y = s * 2.3 * gate(t); } })),
    ],
    fill: (t, a) => {
      a.b.lean = true;
      const h = hof(t, a), p = renaissance(kit, a), { b, m } = h.M;
      yard(t, R, rim, (x, z, c) => { c.lerp(tone(0x6a5442), 0.4 * Math.max(spot(x, z, -4.9, 0.2, 1.4), spot(x, z, -0.5, -2.7, 1.3))); return 0.93; }, 0.95);
      buildOven(p, h); buildHall(p); buildMold(h); buildGantry(h);
      const x0 = -3.3, x1 = 4.0, z1 = 2.75, z0 = HALL.z1 + 0.08;
      paving(b, a.m, x0, x1, z0, z1, 0.62, 0.05, 19150, (x, z) => Math.hypot(x - F.x, z - F.z) > 0.45); kerbs(h, x0 - 0.05, x1 + 0.05, z0, z1 + 0.04, 0.09, 19151, 'lrf');
      // Roheisen zwischen Ofen und Halle, Kohle am Feuerloch
      for (let j = 0; j < 5; j++) for (let k = 0; k < 4; k++) b.within(frame(v3(-0.5 + (j % 2 ? 0 : (k - 1.5) * 0.27), 0.08 + j * 0.125, -2.75 + (j % 2 ? (k - 1.5) * 0.27 : 0)), j % 2 ? 0 : Math.PI / 2), () => steelBar(b, m.iron, 1.02, 0.115, 0.21, 19160 + j * 9 + k, 0x7d858e));
      coalHeap(t, v3(-4.75, 0, 0.1), 0.82, 0.62, 0.14, 19170);
      // Fertiges Geschütz, Kugeln, Balken für die nächste Lafette
      b.within(frame(GUNSPOT.at, GUNSPOT.ry), () => { gunCarriage(h.M, 19180); b.within(frame(v3(0, CARRIAGE.y + 0.06, 0), 0, Math.PI / 2 - 0.12), () => gunBarrel(b, m.iron, IRON_GUN, { band: p.r.brass })); });
      b.within(frame(v3(1.55, 0, 3.75), 0.15), () => ballStack(h.M, 4, 0.105, 19185));
      for (let i = 0; i < 5; i++) b.block(m.wood, 3.5 + (i > 2 ? 0.12 : 0) + ((i % 3) - 1) * 0.25, 0.12 + (i > 2 ? 0.22 : 0), 3.55, 0.22, 0.21, 1.7, shade(OAK_LIGHT, 19190 + i, 0.1), 'z', 0.06);
      torchPost(h, v3(-4.55, 0, 2.1), 19195); torchPost(h, v3(4.35, 0, 0.1), 19196); boxTree(b, p.r, 0.62, -1.05, 0.05, 19197); boxTree(b, p.r, 3.72, -1.05, 0.05, 19198);
      dressYard(t, R, rim, 62, 104, (x, z) => Math.hypot(x, z) < R - 0.35 && !(x > x0 - 0.3 && x < x1 + 0.3 && z > z0 - 0.4 && z < z1 + 0.3) && !(x < OVEN.x1 + 0.2 && x > OVEN.x0 - 0.3 && z < OVEN.z1 + 0.3) && !(x > HALL.x0 - 0.3 && x < HALL.x1 + 0.3 && z < HALL.z1) && Math.hypot(x + 4.75, z - 0.1) > 1.1 && !(x > -1.9 && z > 2.6 && z < 5.0 && x < 4.4));
    },
  };
};
export const kanonengiessereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const KANONENGIESSEREI_WORK: WorkSpot[] = [
  { at: [-1.35, -0.55], face: -Math.PI / 2, job: 'zieht den Stopfen und schwenkt den Auslauf über die Form', path: [[-0.9, 6.0], [-1.7, 3.1], [-1.2, 1.6], [-1.35, -0.55]] },
  { at: [2.75, 3.3], face: -2.4, job: 'führt das Rohr am Kran auf den Wagen', path: [[2.6, 5.7], [2.7, 4.4], [2.75, 3.3]] },
  { at: [-3.85, -0.75], face: Math.PI, job: 'schürt das Feuer unter dem Flammofen', path: [[-3.5, 4.9], [-3.4, 4.3], [-3.2, 1.6], [-3.4, 0.9], [-3.4, 0.55], [-3.2, 0.1], [-3.2, -0.8], [-3.85, -0.75]] },
];

/** Flüssiges Eisen, glühendes Rohr, Seile. */
function work(g: THREE.Group, anims: Anim[]) {
  const run = moltenMaterial(anims, 0x8a8f96), arm = moltenMaterial(anims, 0x8a8f96), fall = moltenMaterial(anims, 0x8a8f96), bath = moltenMaterial(anims, 0x8a8f96, [0, 0]), head = moltenMaterial(anims, 0x7f8790, [0, 0]);
  const way = RUN.map((p) => p.clone().add(v3(0, 0.004, 0))), L1 = wayLength(way), spoutWay = [v3(0, 2.232, 0), v3(0, 2.18, ARM - 0.06)], L2 = wayLength(spoutWay), drop = [v3(F.x, 2.185, F.z - 0.09), v3(F.x, 2.17, F.z - 0.03), v3(F.x, 2.08, F.z), v3(F.x, FOOT + 1.2, F.z)], AT = 1 + (L1 + L2) / FLOW;
  g.add(ribbon(way, RW, run.mat)); const turn = new THREE.Group(); turn.position.copy(PIVOT); turn.add(ribbon(spoutWay, RW, arm.mat)); g.add(turn); g.add(stream(drop, 0.09, fall.mat, 0.07));
  const pool = sheet([[-0.55, -0.45], [0.55, -0.45], [0.55, 0.42], [-0.55, 0.42]], bath.mat); g.add(pool); bath.set(9, -1, 1);
  const r = MOLD.r0 - 0.002, disc = sheet(range(0, TAU, 20).slice(0, -1).map((a): [number, number] => [Math.sin(a) * r, Math.cos(a) * r]), head.mat); g.add(disc);
  const iron = hotMetal(), gun = piece(g, (b) => gunBarrel(b, iron.mat, IRON_GUN)), hemp = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), rope = [0, 1, 2].map(() => cord(g, hemp, 0.022));
  const step = (t: number) => {
    const c = cycle(t, T), on = (s: number) => [(c - 1) * FLOW - s, (c - STOP) * FLOW - s] as const, put = (q: typeof run, s: number) => { const [a, e] = on(s); q.set(c < 1 ? -1 : a, e < 0 ? -1 : e, 1); };
    put(run, 0); put(arm, L1); fall.set(c < AT ? -1 : (c - AT) * 2.4, c < STOP + (L1 + L2) / FLOW ? -1 : (c - STOP - (L1 + L2) / FLOW) * 2.4, 1); turn.rotation.y = 1.75 * swing(t);
    pool.position.set(TAP.x, track(c, [[1, TAP.y + 0.18], [STOP, TAP.y + 0.05], [40, TAP.y + 0.05], [73, TAP.y + 0.18]]), OVEN.z1 - 0.76);
    // Spiegel steigt in der Form, wird fest und verschwindet, sobald sie aufgeht
    const full = track(c, [[AT + 0.4, 0], [STOP + 1.6, 1]]); disc.visible = c > AT + 0.4 && c < 14.05; disc.position.set(F.x, FOOT + lerp(0.1, MOLD.h - 0.09, full), F.z); head.set(9, -1, track(c, [[STOP + 1.5, 1], [14, 0.62]]));
    gun.visible = c >= 14 && c < GONE; if (gun.visible) { iron.set(heat(c)); const k = lay(t), free = c >= 48.6; gun.rotation.x = (k * Math.PI) / 2; gun.position.set(c < HELD ? F.x : c < LAND ? trolley(t) : HX, c < HELD ? LOW : c < 44.4 ? hook(t) : laid(1), free ? cart(t) + SEAT + GUN.pin : F.z); }
    const x = trolley(t); stretch(rope[0], v3(x, hook(t) + CHAIN + 0.18, F.z), v3(x, BY + 0.24, F.z)); stretch(rope[1], v3(x + 0.1, BY + 0.5, F.z), v3(KX1 + 0.06, BY + 0.42, F.z)); stretch(rope[2], v3(KX1 + 0.3, BY + 0.34, F.z), v3(KX1 + 0.3, 1.42, F.z));
  };
  step(0); anims.push(step);
  return AT;
}

/** Kanonengießerei fürs Spiel. */
export function buildKanonengiesserei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit)), AT = work(g, anims);
  embers(g, anims, v3(FIRE.x, FIRE.y + 0.02, OVEN.z1 - 0.8), 1.0, 0.8, 19200);
  sparks(g, anims, { n: 60, at: v3(F.x, FOOT + MOLD.h, F.z), dir: v3(0, 1, 0), spread: 0.9, speed: 2.2, life: 0.8, seed: 19210, size: 0.013, age: (t, q) => { const c = cycle(t, T); return c < AT + 0.2 || c > STOP + 1.6 ? -1 : cycle(c + q * 1.3, 1.3) - 0.1; } });
  steam(g, daylight, anims, v3(F.x, FOOT + 1.2, F.z), (t) => cycle(t, T) - 15.5, { n: 22, size: 0.8, height: 2 });
  addSoftSmoke(g, daylight, anims, v3(STACK.x, SH + 0.5, STACK.z), { opacity: 0.4, size: 1.2, height: 4.5, tone: 0.5 });
  return g;
}
