// Hauptgebäude Stufe 2 (Epoche 2, k_hall): das Langhaus um den Ahnenbaum. Das Rundhaus der Urzeit steckt noch in der Mitte, jetzt mit
// Lehm verputzt und höher; links und rechts sind zwei lange Flügel mit Strohdach angebaut, vorn eine große bemalte Giebelhalle.
// Der Baum ist auf 15 m gewachsen, seine Wurzeln laufen aus den Wänden in den Hof. Flechtzaun mit Durchgängen an allen vier Straßen.
// Im Hof: Ratsfeuer und Ahnenpfähle aus Stufe 1, Backofen, Vorratsgruben, Getreide, Webrahmen und zwei Spiralsteine.
// Alles in echten Metern (Platz 12 m Radius), Vorderseite +Z = Süden. Feuer, Rauch, Banner und Fackeln bewegen sich.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { ancestorTree } from './ahnenbaum';
import { DetailModel } from './detail';
import { addSoftSmoke } from './effekte';
import { bunting } from './haeuptlingshalle';
import {
  clayOven, daubDots, daubSpiral, daubStripe, daubWall, doorFrame, flatWall, hurdle, jung, lashing, log, POLE, pot, ridgeRoll, roundWall, SPLIT, STRAW as REEDS, thatch, tube, WITHY,
  type Ctx, type Hole, type WallSurface,
} from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, EARTH, flicker, PAINT_WHITE, SUN, TEAL, torch, torchFlames } from './krieger';
import { sheaf, torchGlow } from './lager';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { basket, basketFill, dressYard, fireEffects, fireplace, firewood, OCHRE, paint, peeled, seat, skull, boulder, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Maße (Haus: Ursprung = Hausmitte C) ─────────────
const R = 11.3;
const C = v3(0, 0, -1.3);
const LIME = 0xfad29a; // heller Kalklehm
const ROT_R = 4.35;
const LOW = { r0: 5.65, y0: 2.75, r1: 2.6, y1: 5.85 };
const UP = { r0: 3.45, y0: 6.3, r1: 0.92, y1: 8.5 };
const WING = { x0: 2.7, x1: 9.0, wall: 8.55, z: 2.75, over: 3.5, eave: 2.3, ridge: 5.05 };
const PORCH = { x: 2.5, eave: 2.75, top: 5.35, z0: 3.1, z1: 8.05, gable: 7.35 };
const FIRE = v3(0, 0, 9.25), FIRE_R = 0.62;
const FLAGS = [v3(-4.35, 0, 7.4), v3(4.35, 0, 7.4)];
const TORCHES = [v3(-2.2, 0, 7.75), v3(2.2, 0, 7.75), v3(-10.2, 0, 0.5), v3(10.2, 0, 0.5)];
const MASTS = [1.02, 2.3, -2.3, -1.02].map((a) => pol(a, 9.7, 0));
const rim = (a: number) => 10.6 + 0.3 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 501) - 0.5) * 0.9;

// ── Dächer ──────────────────────────────────────────

type Cone = typeof LOW;
/** Runde Dachfläche, leicht durchhängend; `s` = Meter an der Traufe. */
const cone = (d: Cone) => (s: number, k: number) => { const a = s / d.r0, r = lerp(d.r0, d.r1, k), sag = 0.16 * Math.sin(clamp(k, 0, 1) * Math.PI); return v3(Math.sin(a) * (r - sag * 0.7), lerp(d.y0, d.y1, k) - sag * 0.7, Math.cos(a) * (r - sag * 0.7)); };
/** Dachfläche eines Flügels (`e` = +1 Ost, -1 West; `f` = +1 Süd, -1 Nord). Der First steigt zum Giebel an und ragt dort weiter vor. */
const wingRidge = (q: number) => WING.ridge + 0.55 * q * q;
const wing = (e: number, f: number) => (s: number, k: number) => {
  const L = WING.x1 - WING.x0, q = e * f > 0 ? s / L : 1 - s / L, x = WING.x0 + q * (L + 0.75 * clamp(k, 0, 1)), sag = 0.2 * Math.sin(clamp(k, 0, 1) * Math.PI);
  return v3(e * x, lerp(WING.eave, wingRidge(q), k) - sag * 0.7, f * (lerp(WING.over, 0.02, k) - sag * 0.6));
};
const porchTop = (q: number) => PORCH.top + 0.4 * q * q;
const porch = (e: number) => (s: number, k: number) => {
  const L = PORCH.z1 - PORCH.z0, q = e > 0 ? 1 - s / L : s / L, sag = 0.16 * Math.sin(clamp(k, 0, 1) * Math.PI);
  return v3(e * (lerp(PORCH.x + 0.45, 0.02, k) - sag * 0.6), lerp(PORCH.eave - 0.3, porchTop(q), k) - sag * 0.7, PORCH.z0 + q * (L + 0.55 * clamp(k, 0, 1)));
};

function buildRoofs(t: UrzeitBuilder, x: Ctx) {
  const { b, hi } = t;
  thatch(x, cone(LOW), { S: TAU * LOW.r0, closed: true, courses: 6, run: 4.4, thick: 0.22, seed: 26, weight: (k) => 1 - k * 0.52, density: 0.17, cell: 0.34 });
  thatch(x, cone(UP), { S: TAU * UP.r0, closed: true, courses: 5, run: 3.4, thick: 0.2, seed: 21, weight: (k) => 1 - k * 0.7, density: 0.22, cell: 0.32 });
  for (const e of [-1, 1]) {
    for (const f of [-1, 1]) thatch(x, wing(e, f), { S: WING.x1 - WING.x0, closed: false, courses: 7, run: 4.4, thick: 0.2, seed: 40 + e * 5 + f * 9, density: 0.17, cell: 0.32 });
    ridgeRoll(x, (k) => v3(e * lerp(2.4, WING.x1 + 0.72, k), wingRidge(clamp((lerp(2.4, WING.x1 + 0.72, k) - WING.x0) / (WING.x1 - WING.x0 + 0.75), 0, 1)) + 0.2, 0), v3(0, 0, 1), 0.2, 4, 60 + e * 9);
    thatch(x, porch(e), { S: PORCH.z1 - PORCH.z0, closed: false, courses: 6, run: 3.8, thick: 0.18, seed: 80 + e * 7, density: 0.25, cell: 0.26 });
  }
  ridgeRoll(x, (k) => v3(0, porchTop(clamp((lerp(0.1, 1, k)), 0, 1)) + 0.18, lerp(PORCH.z0 + 0.5, PORCH.z1 + 0.52, k)), v3(1, 0, 0), 0.18, 4, 90);
  // Zwischen den beiden runden Dächern steht das Haus offen: Pfosten, dahinter glimmt das Herdfeuer
  b.lathe(t.m.ember, [[2.15, 5.5], [2.15, 6.75]], 24, (a) => new THREE.Color(0x4c2a18).multiplyScalar(0.7 + 0.3 * hash01(Math.floor(a * 7))));
  for (let i = 0; i < (hi ? 20 : 10); i++) { const a = ((i + 0.5) / (hi ? 20 : 10)) * TAU; log(x, pol(a, 2.5, 5.5), pol(a, 2.5, 6.8), 0.1, 0.09, POLE, 180 + i, 0.01, 'none'); }
  // Sparren schauen unter den Traufen hervor
  if (hi) for (const [f, n, S] of [[cone(LOW), 26, TAU * LOW.r0]] as const) for (let i = 0; i < n; i++) { const s = ((i + 0.5) / n) * S, p = f(s, -0.02), q = f(s, 0.35); log(x, q.add(v3(0, -0.1, 0)), p.add(v3(0, -0.1, 0)), 0.05, 0.055, POLE, 200 + i, 0.01); }
  if (hi) for (const e of [-1, 1]) for (const f of [-1, 1]) for (let i = 0; i < 6; i++) { const s = ((i + 0.5) / 6) * (WING.x1 - WING.x0), g = wing(e, f); log(x, g(s, 0.3).add(v3(0, -0.09, 0)), g(s, -0.03).add(v3(0, -0.09, 0)), 0.045, 0.05, POLE, 250 + i + e * 20 + f * 50, 0.01); }
  // Dicker Strohkranz, wo der Baum durch das Dach wächst
  b.grid(x.m.straw, range(0, TAU, hi ? 44 : 10), range(0, TAU, hi ? 10 : 5), (a, q) => { const rr = 0.3 * (hi ? 1 + 0.06 * Math.sin(a * 24) : 1), r = 1.02 + Math.sin(q) * rr; return { p: pol(a, r, UP.y1 + 0.08 + Math.cos(q) * rr), uv: [q * 0.5, a * 1.4], c: shade(REEDS[2], Math.floor(a * 6), 0.08) }; }, { closed: true });
  if (hi) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; lashing(x, pol(a, 1.02, UP.y1 + 0.08), v3(Math.cos(a), 0, -Math.sin(a)), 0.32, 220 + i, 4); }
}

// ── Wände ───────────────────────────────────────────

/** Bemalung: Sockellinie, laufende Spiralen, Zickzack und Punkte. */
function frieze(x: Ctx, at: WallSurface, s0: number, s1: number, y: number, holes: Hole[], colors: [number, number], Rr = 0.27) {
  const off = (s: number) => holes.some((q) => Math.abs(s - q.s) < q.w / 2 + 0.24), n = Math.max(1, Math.round((s1 - s0) / (Rr * 2.9)));
  for (let i = 0; i < n; i++) { const s = lerp(s0, s1, (i + 0.5) / n); if (!off(s - Rr) && !off(s + Rr)) daubSpiral(x, at, s, y, Rr, colors[i % 2], { dir: i % 2 ? -1 : 1, turns: 2.1 }); }
  daubStripe(x, at, s0, s1, y - Rr - 0.13, 0.05, colors[0], off);
  daubStripe(x, at, s0, s1, y + Rr + 0.13, 0.05, colors[0], off);
}

function buildWalls(t: UrzeitBuilder, x: Ctx) {
  const green = 0x5f7d4a;
  // Rundhaus, vorn und hinten sichtbar
  for (const f of [0, Math.PI]) t.b.within(frame(v3(0, 0, 0), f), () => {
    const at = roundWall(v3(0, 0, 0), ROT_R), S = 0.98 * ROT_R, door: Hole = { s: 0, y: 0.12, w: f ? 1.35 : 1.9, h: f ? 2.0 : 2.35, door: true };
    const holes = [door, ...(f ? [-2.4, 2.4].map((s) => ({ s, y: 1.2, w: 0.5, h: 0.5 })) : [])];
    daubWall(x, at, { s0: -S, s1: S, top: 3.3, seed: 300 + f * 10, tint: LIME, holes, cell: 0.36, posts: 1.45, dado: [0.5, OCHRE] });
    doorFrame(x, at, door, 310 + f, 0.13);
    if (f) { for (const s of [-1, 1]) daubSpiral(x, at, s * 1.4, 1.45, 0.36, OCHRE, { dir: s as 1 | -1, turns: 2.4 }); curtain(t, at, door, 0xcf9560); }
  });
  for (const e of [-1, 1]) {
    // Langseiten
    for (const f of [-1, 1]) {
      const inner = v3(2.9 * e, 0, f * WING.z), outer = v3(WING.wall * e, 0, f * WING.z), fromInner = e * f > 0, at = fromInner ? flatWall(inner, outer) : flatWall(outer, inner), L = inner.distanceTo(outer);
      const win = [0.36, 0.74].map((k) => ({ s: fromInner ? L * k : L * (1 - k), y: 0.98, w: 0.56, h: 0.52 }));
      daubWall(x, at, { s0: 0, s1: L, top: 2.75, seed: 330 + e * 7 + f * 3, tint: LIME, holes: win, posts: 1.42, dado: [0.42, OCHRE], cell: 0.36, bare: e > 0 && f > 0 ? [{ s: L * 0.55, y: 0.72, rs: 0.42, ry: 0.42 }] : [] });
      frieze(x, at, 0.1, L - 0.1, 1.5, [...win, ...(e > 0 && f > 0 ? [{ s: L * 0.55, y: 0, w: 0.75, h: 1 }] : [])], [OCHRE, EARTH], 0.2);
    }
    // Giebel zur Seitenstraße mit Tür, Sonne und Stierschädel
    const at = flatWall(v3(e * WING.wall, 0, e * WING.z), v3(e * WING.wall, 0, -e * WING.z)), W = WING.z * 2, mid = W / 2, top = (s: number) => lerp(5.25, 2.55, Math.abs(s - mid) / mid), door: Hole = { s: mid, y: 0.08, w: 1.25, h: 1.95, door: true };
    daubWall(x, at, { s0: 0, s1: W, top, seed: 360 + e, tint: LIME, holes: [door], cell: 0.36, posts: 1.375, dado: [0.5, OCHRE] });
    doorFrame(x, at, door, 370 + e, 0.12);
    curtain(t, at, door, 0xd6a066);
    for (const s of [-1, 1]) { daubSpiral(x, at, mid + s * 1.75, 1.35, 0.42, OCHRE, { dir: s as 1 | -1, turns: 2.6 }); daubDots(x, at, mid + s * 1.75 - 0.5, mid + s * 1.75 + 0.5, 1.95, 0.045, 0.16, EARTH); }
    daubStripe(x, at, 0.35, W - 0.35, 2.62, 0.055, OCHRE); daubStripe(x, at, 0.5, W - 0.5, 2.82, 0.05, green, undefined, 0.07, 0.3); daubStripe(x, at, 0.62, W - 0.62, 3.02, 0.055, OCHRE);
    t.b.within(frame(at(mid, 3.85, 0.33), (e * Math.PI) / 2, 0.1), () => skull(t, 1.7));
    // Giebelhölzer mit geschnitzten Enden
    barge(x, (k, s) => v3(e * (WING.x1 + 0.1 + 0.78 * k), lerp(WING.eave - 0.12, wingRidge(1) + 0.1, k), s * lerp(WING.over + 0.06, 0, k)), v3(e, 0, 0), 380 + e * 9);
  }
}

/** Gekreuzte Giebelhölzer entlang der Dachkante, oben als Hörner auslaufend und bemalt. */
function barge(x: Ctx, edge: (k: number, s: number) => V, out: V, seed: number) {
  for (const s of [-1, 1]) {
    const p = edge(-0.03, s), q = edge(1, s), d = q.clone().sub(p), tip = q.clone().addScaledVector(d, 0.2).add(v3(0, 0.12, 0)).addScaledVector(out, s > 0 ? 0.13 : 0);
    log(x, p, q.clone().addScaledVector(out, s > 0 ? 0.13 : 0), 0.12, 0.1, POLE, seed + s, 0.006, 'none');
    tube(x, x.m.wood, range(0, 1, x.fern ? 2 : 7).map((k) => q.clone().lerp(tip, k).addScaledVector(out, s > 0 ? 0.13 * (1 - k) : 0).add(v3(0, 0.22 * k * k, 0))), (k) => 0.1 * (1 - (k / (x.fern ? 2 : 7)) * 0.72), x.fern ? 5 : 9, new THREE.Color(OCHRE), { seed });
  }
  lashing(x, edge(1, 1).addScaledVector(out, 0.08), v3(0, 1, 0), 0.19, seed + 4, 7);
}

/** Zwei geraffte Fellvorhänge in einer Tür. */
function curtain(t: UrzeitBuilder, at: WallSurface, q: Hole, color: number) {
  const { b, m, hi } = t;
  for (const s of [-1, 1]) b.grid(m.hide, range(0, 1, hi ? 16 : 2), range(0, 1, hi ? 7 : 3), (u, v) => {
    const w = (q.w / 2) * (0.3 + 0.6 * Math.pow(Math.abs(v - 0.42) / 0.58, 1.6));
    return { p: at(q.s + s * (q.w / 2 - 0.04 - u * w), q.y + 0.04 + v * (q.h - 0.08), -0.16 + (hi ? 0.05 * Math.sin(u * 20) : 0)), uv: [u * 0.9, v * 2], c: new THREE.Color(color).lerp(new THREE.Color(0xf5deb6), u * 0.6), s: hi ? 0.82 + 0.18 * Math.sin(u * 20) : 0.92 };
  }, { flip: s > 0 });
}

// ── Giebelhalle ─────────────────────────────────────

function buildPorch(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, { x: X, eave, z0, gable } = PORCH, ochre = new THREE.Color(OCHRE), white = new THREE.Color(PAINT_WHITE), earth = new THREE.Color(EARTH);
  // Sechs geschnitzte, bemalte Pfosten tragen das Dach
  for (const s of [-1, 1]) for (const [j, z] of [gable, 5.75, 4.45].entries()) {
    const seed = 400 + s * 5 + j * 11, r = j ? 0.17 : 0.24, H = eave - 0.02, px = s * (X - 0.35);
    t.log(v3(px, -0.03, z), v3(px, H, z), r, r * 0.9, {
      mat: m.wood, tint: peeled(seed), seed, seg: j ? 12 : 18, rings: 5, bend: 0.01, ground: true, stops: hi ? [0.5, 0.51, 0.66, 0.67, 1.42, 1.43, 1.58, 1.59, 2.0, 2.01].map((y) => y) : [],
      paint: (y) => ((y > 0.505 && y < 0.665) || (y > 1.425 && y < 1.585) ? ochre : y > 0.665 && y < 1.425 ? white : y > 1.585 && y < 2.005 ? earth : null),
    });
    if (hi && !j) for (let k = 0; k < 4; k++) {
      const at: WallSurface = (u, y, off = 0) => pol(u / r, r * 0.985 + off - 0.045, y).add(v3(px, 0, z));
      daubSpiral(x, at, ((k + 0.5) / 4) * TAU * r, 1.045, 0.15, OCHRE, { turns: 1.8, w: 0.04 });
    }
    for (let k = 0; k < (hi ? 5 : 1); k++) t.pebble(v3(px + Math.sin(k * 0.8) * (r + 0.08), 0.06, z + Math.cos(k * 0.8) * (r + 0.08)), 0.13, 0.1, 0.12, seed + k);
  }
  for (const s of [-1, 1]) log(x, v3(s * (X - 0.35), eave + 0.1, z0), v3(s * (X - 0.35), eave + 0.1, PORCH.z1 + 0.1), 0.14, 0.13, POLE, 440 + s, 0.006, 'both');
  t.log(v3(-X - 0.25, eave + 0.02, gable + 0.02), v3(X + 0.25, eave + 0.05, gable + 0.02), 0.17, 0.16, { mat: m.wood, tint: peeled(445), seed: 445, seg: 16, rings: 10, knots: 3, paint: (y) => (Math.abs(y - X - 0.25) < 0.2 ? ochre : null) });
  for (const s of [-1, 1]) t.square(v3(s * (X - 0.35), eave + 0.03, gable - 0.02), v3(0, 1, 0), 0.22, v3(1, 0, 0), 0.165, v3(0, 0, 1), 450 + s, 6, 0.024);
  // Bemalter Lehmgiebel: große Sonne, Spiralen, Handabdrücke, darin der Stierschädel
  const G = v3(-X + 0.05, eave + 0.18, gable), W = (X - 0.05) * 2, face = flatWall(G, G.clone().setX(-G.x)), top = (s: number) => lerp(porchTop(0.85) - eave - 0.42, -0.02, Math.abs(s - W / 2) / (W / 2));
  const back = new THREE.Color(0xc99a62);
  daubWall2(x, face, W, top, LIME);
  b.grid(m.wood, range(0, W, 6).reverse(), [0, 1], (s, k) => ({ p: face(s, k * Math.max(0, top(s)), -0.12), uv: [s, k], c: back }));
  for (const s of [-1, 1]) { daubSpiral(x, face, W / 2 + s * 1.22, 0.42, 0.29, OCHRE, { dir: s as 1 | -1, turns: 2.5 }); if (hi) paint(t, 'hand', 0.4, (px, y) => face(W / 2 + s * 0.68 + px, 0.42 + y, 0.075), () => v3(0, 0, 1), EARTH); }
  daubStripe(x, face, 0.35, W - 0.35, 0.06, 0.06, OCHRE);
  if (hi) for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; daubStripe(x, (s, y, off) => face(W / 2 + Math.cos(a) * s - Math.sin(a) * y, 0.98 + Math.sin(a) * s + Math.cos(a) * y, off), 0.5, 0.74, 0, 0.06, SUN); }
  b.within(frame(v3(0, eave + 1.12, gable + 0.2), 0, 0.08), () => skull(t, 2.5));
  barge(x, (k, s) => v3(s * lerp(X + 0.5, 0, k), lerp(eave - 0.42, porchTop(1) + 0.08, k), PORCH.z1 + 0.06 + 0.55 * k), v3(0, 0, 1), 460);
  if (!hi) return;
  // Behang unter dem Querbalken: Tonperlen und kleine Gefäße
  for (let i = 0; i < 11; i++) {
    const px = -1.65 + i * 0.33, p = v3(px, eave - 0.12, gable + 0.08), len = 0.14 + hash01(i + 470) * 0.16;
    t.tube(m.rope, [p, p.clone().add(v3(0, -len, 0))], 0.008, v3(1, 0, 0), new THREE.Color(0xd8b684), { sides: 3 });
    if (i % 4 === 2) pot(x, 'kumpf', i % 8 === 2 ? 'red' : 'cream', p.clone().add(v3(0, -len - 0.15, 0)), 0.16, 480 + i);
    else for (let k = 0; k < 3; k++) b.blob(m.stone, p.clone().add(v3(0, -len + k * 0.055, 0)), 0.03, 0.028, 0.03, shade([OCHRE, PAINT_WHITE, TEAL, SUN][(i + k) % 4], i, 0.06), i, 1, 0.03, 7, 5);
  }
}
/** Dünne verputzte Giebelfüllung ohne Sockel. */
function daubWall2(x: Ctx, at: WallSurface, W: number, top: (s: number) => number, tint: number) {
  x.b.grid(x.m.daub, range(0, W, x.fern ? 6 : 24), range(0, 1, x.fern ? 1 : 9), (s, k) => { const y = Math.max(0.001, top(s)) * k; return { p: at(s, y, x.fern ? 0.03 : 0.02 + (soft(s * 3 + 9, y * 3 + 9, 131) - 0.5) * 0.05), uv: [s / 1.3, y / 1.3], c: shade(tint, Math.floor(s * 2), 0.03) }; });
}

// ── Hof ─────────────────────────────────────────────

/** Vorratsgrube: Steinkranz, darin Getreide, daneben der geflochtene Deckel. */
function pit(t: UrzeitBuilder, x: Ctx, at: V, r: number, seed: number, open: boolean) {
  const { b, m, hi } = t;
  b.within(frame(at, seed), () => {
    for (let i = 0; i < (hi ? 15 : 7); i++) t.pebble(pol((i / (hi ? 15 : 7)) * TAU, r, 0.07), hi ? 0.17 : 0.3, 0.12, 0.14, seed + i);
    if (open) b.grid(x.m.straw, range(0, TAU, hi ? 24 : 7), hi ? range(0.001, 1, 5) : [0.001, 1], (a, k) => ({ p: pol(a, k * r * 0.95, 0.05 + 0.09 * (1 - k * k) + (hi ? 0.03 * soft(Math.sin(a) * k * 8 + 9, Math.cos(a) * k * 8 + 9, 141) : 0)), uv: [Math.sin(a) * k, Math.cos(a) * k], c: new THREE.Color(0xf0c468) }), { closed: true, flip: true });
    // Spiralig geflochtener Deckel mit Griff
    b.within(open ? frame(v3(r * 1.35, 0.4, -0.1), 1.4, 0, -1.15) : frame(v3(0, 0.12, 0)), () => {
      b.grid(m.wood, range(0, TAU, hi ? 30 : 8), hi ? range(0.001, 1, 14) : [0.001, 1], (a, k) => ({ p: pol(a, k * r * 0.96, 0.16 * (1 - k * k) + (hi ? 0.016 * Math.sin(k * 44) : 0)), uv: [a * k, k], c: shade(WITHY[Math.floor(k * 7) % 3], seed, 0.06), s: hi ? 0.9 + 0.14 * Math.sin(k * 44) : 1 }), { closed: true, flip: true });
      tube(x, m.wood, range(0, Math.PI, hi ? 8 : 3).map((q) => v3(Math.cos(q) * 0.14, 0.14 + Math.sin(q) * 0.12, 0)), 0.026, hi ? 7 : 4, shade(WITHY[0], seed), { up: v3(0, 0, 1) });
    });
  });
}

/** Stehender Stein mit gemalten Spiralen, Blick nach +Z. */
export function menhir(t: UrzeitBuilder, x: Ctx, at: V, h: number, w: number, seed: number, ry = 0, spirals = 3): WallSurface {
  const on = boulder(t, at.clone().setY(at.y + h * 0.44), w, h * 0.58, w * 0.55, seed, { tint: [0xd8c8ae, 0xcbbca4, 0xe0cca8][seed % 3], ry, moss: 0.4 });
  const face: WallSurface = (s, y, off = 0) => on(v3(s / w, (y - h * 0.44) / (h * 0.58), 0.9), off - 0.045);
  for (let i = 0; i < spirals; i++) daubSpiral(x, face, (i % 2 ? 0.16 : -0.14) * w, h * (0.3 + (i / spirals) * 0.52), w * (0.36 - i * 0.05), i % 2 ? EARTH : OCHRE, { dir: i % 2 ? -1 : 1, turns: 2.6 });
  for (let i = 0; i < (t.hi ? 7 : 3); i++) t.pebble(pol((i / (t.hi ? 7 : 3)) * TAU, w * 0.95, 0.07).multiply(v3(1, 1, 0.75)).applyAxisAngle(v3(0, 1, 0), ry).add(at), 0.17, 0.12, 0.15, seed + i);
  return face;
}

/** Hoher Webstuhl mit Tongewichten und halb fertigem, gemustertem Tuch. */
function loom(t: UrzeitBuilder, x: Ctx, at: V, ry: number) {
  const { b, m, hi } = t, W = 0.8, H = 1.85;
  b.within(frame(at, ry), () => {
    for (const s of [-1, 1]) { log(x, v3(s * W, -0.05, 0.18), v3(s * W, H + 0.15, -0.16), 0.06, 0.05, POLE, 500 + s, 0.01); log(x, v3(s * W, -0.05, -0.55), v3(s * W, H * 0.75, -0.08), 0.045, 0.04, POLE, 504 + s, 0.01); }
    log(x, v3(-W - 0.2, H, -0.06), v3(W + 0.2, H, -0.06), 0.055, 0.05, POLE, 508, 0.008, 'both');
    log(x, v3(-W - 0.12, 0.72, 0.13), v3(W + 0.12, 0.72, 0.13), 0.035, 0.035, POLE, 509, 0.008, 'both');
    // Muster aus klaren Kästchen: Streifen und versetzte Rauten
    const cols = hi ? 22 : 2, rows = hi ? 10 : 3, cloth = (u: number, v: number) => { const y = lerp(0.98, H - 0.03, v / rows); return v3(lerp(-0.66, 0.66, u / cols), y, 0.06 - (y / H) * 0.13); };
    for (let v = 0; v < rows; v++) for (let u = 0; u < cols; u++) {
      const q = v % 5, tooth = (u + (q === 2 ? 1 : 0)) % 4 < (q === 2 ? 3 : 1), c = !hi ? [OCHRE, PAINT_WHITE, TEAL][v] : q === 0 ? OCHRE : q === 4 ? SUN : tooth ? TEAL : PAINT_WHITE;
      b.quad(m.hide, cloth(u, v), cloth(u + 1, v), cloth(u + 1, v + 1), cloth(u, v + 1), new THREE.Color(c));
    }
    if (hi) for (let i = 0; i < 23; i++) { const px = -0.64 + i * 0.058; t.tube(m.rope, [v3(px, 0.99, 0.0), v3(px, 0.34, 0.07)], 0.005, v3(1, 0, 0), new THREE.Color(0xf2e4c8), { sides: 3 }); }
    for (let i = 0; i < (hi ? 8 : 4); i++) b.blob(x.m.daub, v3(-0.6 + i * (hi ? 0.17 : 0.4), 0.28, 0.08), 0.07, 0.085, 0.045, shade(0xd08a58, i, 0.12), i, 0.9, 0.04, 9, 6);
  });
}

/** Trockengestell mit aufgehängten Garben. */
function grainRack(t: UrzeitBuilder, x: Ctx, at: V, ry: number, n: number) {
  t.b.within(frame(at, ry), () => {
    for (const s of [-1, 1]) for (const z of [-1, 1]) log(x, v3(s * 1.15, -0.05, z * 0.42), v3(s * 1.15, 1.72, -z * 0.08), 0.05, 0.042, POLE, 520 + s + z * 3, 0.01);
    log(x, v3(-1.42, 1.55, 0), v3(1.42, 1.55, 0), 0.05, 0.045, POLE, 526, 0.01, 'both');
    for (const s of [-1, 1]) lashing(x, v3(s * 1.15, 1.56, 0), v3(1, 0, 0), 0.09, 528 + s, 5);
    for (let i = 0; i < n; i++) t.b.within(frame(v3(-0.92 + (i / (n - 1)) * 1.84, 1.5, i % 2 ? 0.09 : -0.09), i * 1.3, Math.PI + (i % 2 ? 0.08 : -0.08)), () => sheaf(t, 0.98, 0.13, 530 + i * 7, { plume: true, gold: true, blades: 16, ties: [0.16] }));
  });
}

function buildCourt(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  fireplace(t, FIRE, FIRE_R, 1200, 60);
  for (const a of [1.45, -1.45]) seat(t, pol(a, 1.65, 0).add(FIRE), a, 1.3, 0.2, 1230 + a * 9);
  for (const [i, p] of FLAGS.entries()) {
    t.log(p.clone().setY(-0.05), p.clone().setY(5.7), 0.13, 0.085, { mat: m.wood, tint: peeled(1260 + i), seed: 1260 + i, seg: 12, rings: 8, knots: 2, ground: true, point: 0.4 });
    t.coil(p.clone().setY(5.02), v3(0, 1, 0), 0.1, 7, 0.02, 1262 + i);
    for (let k = 0; k < (hi ? 7 : 3); k++) t.pebble(pol(k * (hi ? 0.9 : 2.1), 0.27, 0.06).add(p), 0.16, 0.12, 0.13, 1270 + k + i * 9);
  }
  for (const [i, p] of MASTS.entries()) {
    t.log(p.clone().setY(-0.05), p.clone().setY(3.6), 0.1, 0.07, { mat: m.wood, tint: peeled(1300 + i), seed: 1300 + i, seg: 9, rings: 5, knots: 2, ground: true, point: 0.25, paint: (y) => (y > 2.75 && y < 3.0 ? new THREE.Color(OCHRE) : null) });
    t.coil(p.clone().setY(3.27), v3(0, 1, 0), 0.08, 5, 0.018, 1304 + i);
    bunting(t, pol(Math.atan2(p.x, p.z - C.z), 0.85, 9.0).add(C), p.clone().setY(3.27), 1310 + i * 20);
  }
  // Flechtzaun zwischen den vier Straßen
  for (const [i, [a0, a1]] of [[0.36, 1.36], [1.79, 2.93], [-2.93, -1.79], [-1.36, -0.36]].entries()) {
    hurdle(x, (k) => pol(lerp(a0, a1, k), 10.75 + 0.12 * Math.sin(k * 9 + i), 0), 10.75 * (a1 - a0), 0.72, 600 + i * 40, true);
    for (const a of [a0, a1]) t.log(pol(a, 10.75, -0.05), pol(a, 10.75, 1.5), 0.13, 0.11, { mat: m.wood, tint: peeled(620 + i + a), seed: 620 + i * 3 + Math.round(a * 5), seg: 11, rings: 3, ground: true, stops: hi ? [1.1, 1.11, 1.32, 1.33] : [], paint: (y) => (y > 1.105 && y < 1.325 ? new THREE.Color(OCHRE) : null) });
  }
  // Spiralsteine rechts und links am Weg
  menhir(t, x, v3(-5.75, 0, 7.6), 2.5, 0.78, 1450, 0.25);
  menhir(t, x, v3(5.75, 0, 7.6), 2.3, 0.82, 1463, -0.25);
  // Südost: Backofen; Südwest: Vorratsgruben und große Gefäße
  b.within(frame(v3(6.9, 0, 4.55), -0.75), () => clayOven(x, 0.98, 700));
  firewood(t, v3(8.35, 0.01, 3.25), 0.5, 8, 4, 0.7, 710);
  pit(t, x, v3(-6.35, 0, 4.6), 0.72, 720, true);
  const pots = [['amphora', 'cream', 3.55, 5.35, 1.0], ['jar', 'wave', 4.25, 4.75, 0.72], ['amphora', 'band', -3.55, 5.3, 0.95], ['kumpf', 'red', -4.3, 5.75, 0.46], ['jar', 'plain', -4.4, 4.85, 0.76], ['jar', 'cream', -7.15, 3.2, 0.66],] as const;
  pots.forEach(([s, w, px, z, h], i) => pot(x, s, w, v3(px, 0.01, z), h, 760 + i, { handles: s === 'amphora' ? 2 : 0 }));
  const full = (px: number, z: number, r: number, h: number, seed: number, tones: number[], size: number) => b.within(frame(v3(px, 0.01, z), seed), () => { basket(t, r, h, seed, false, tones[0], false); basketFill(t, r, h, seed, tones, size, 28); });
  full(6.0, 5.75, 0.3, 0.38, 1560, [0xe0a85c, 0xc98a44, 0xd89a50], 0.06);
  // Nordseite: Garben, Webstuhl, Brennholz
  grainRack(t, x, v3(5.6, 0, -7.25), 0.62, hi ? 4 : 2);
  loom(t, x, v3(-5.4, 0, -6.6), Math.PI + 0.6);
  pot(x, 'jar', 'band', v3(-2.75, 0.01, -8.1), 0.6, 781);
  // Mahlstein mit Läufer und Mehl
  b.within(frame(v3(-2.35, 0, 10.0), 0.5), () => { b.blob(m.stone, v3(0, 0.12, 0), 0.4, 0.14, 0.26, shade(0xd2c2a6, 3), 9, 0.7, 0.03, 18, 8); b.blob(m.stone, v3(0.05, 0.28, 0), 0.09, 0.055, 0.2, shade(0xb8aa94, 5), 10, 0.9, 0.03, 12, 7); b.blob(x.m.daub, v3(-0.17, 0.25, 0), 0.12, 0.03, 0.12, new THREE.Color(0xfff2d4), 11, 1, 0.1, 10, 5); });
  for (let i = 0; i < (hi ? 6 : 0); i++) b.block(m.wood, -1.0 + i * 0.4, 0.045, PORCH.gable + C.z + 0.55, 0.38, 0.07, 0.75, shade(SPLIT, i, 0.12), 'z', 0.1);
  TORCHES.forEach((p, i) => torch(t, p, 1900 + i * 5));
}

/** Eine Fassung des Langhauses; Banner und Flammen sind eigene, bewegte Gruppen. */
export function langhausModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far), x = jung(t);
  t.stones = [8, 5];
  yard(t, R, rim, (px, z, c) => {
    const road = Math.max(Math.exp(-Math.pow(px / 1.3, 2)) * smoothstep(z, 5, 7), Math.exp(-Math.pow((z - C.z * 0.5) / 1.2, 2)) * smoothstep(Math.abs(px), 7, 9), Math.exp(-Math.pow(px / 1.1, 2)) * smoothstep(-z, 6, 8));
    c.lerp(new THREE.Color(0xe2c794), 0.45 * road).lerp(new THREE.Color(0xb9aa98), 0.65 * Math.exp(-Math.pow((Math.hypot(px - FIRE.x, z - FIRE.z) - 0.6) / 0.45, 2)));
    return 0.8 + 0.2 * smoothstep(Math.hypot(px, z - C.z), 5.0, 6.4);
  }, 0.7);
  t.b.within(frame(C), () => { buildWalls(t, x); buildRoofs(t, x); buildPorch(t, x); ancestorTree(t, 2); });
  buildCourt(t, x);
  dressYard(t, R, rim, 60, 70, (px, z) => Math.hypot(px, z - C.z) > 6 && Math.abs(px) > 1.6 && Math.abs(z) > 1.7 && !(Math.abs(z - C.z) < 3.6 && Math.abs(px) < 9.6));
  const g = t.b.build([m.soil, m.ember, x.m.ember]);
  FLAGS.forEach((p, i) => {
    const q = new UrzeitBuilder(m, !far, far);
    banner(q, 1.15, 2.4, { ground: i ? 0xf0dcb4 : OCHRE, motif: i ? 'stag' : 'sun', ink: i ? OCHRE : PAINT_WHITE, trim: i ? OCHRE : EARTH }, 1950 + i);
    const o = q.b.build();
    o.name = `banner${i}`;
    o.position.copy(p).add(v3(0, 4.92, 0.18));
    g.add(o);
  });
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

/** Langhaus fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. */
export function buildLanghaus(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'halle-2', (far) => langhausModel(kit, far), 72);
  live(model);
  g.add(model);
  anims.push((t) => {
    FLAGS.forEach((_, i) => { for (const f of model.parts(`banner${i}`)) f.rotation.set(0.05 * Math.sin(t * 1.3 + i) + 0.025 * Math.sin(t * 3.1), 0.05 * Math.sin(t * 0.9 + i), 0); });
    TORCHES.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  fireEffects(g, daylight, anims, FIRE, FIRE_R, 1200, { intensity: 11, range: 14 });
  addSoftSmoke(g, daylight, anims, C.clone().add(v3(2.1, 6.7, 0.7)), { opacity: 0.16, size: 0.9 });
  addSoftSmoke(g, daylight, anims, v3(6.9, 1.15, 4.55), { opacity: 0.12, size: 0.5 });
  torchGlow(g, kit, daylight, TORCHES);
  return g;
}
