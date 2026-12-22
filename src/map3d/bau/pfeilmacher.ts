// Pfeilmacher (Epoche 3, s_fletcher): niedriges Haus aus braunem Lehm mit Flachdach und Schilfvordach, auf dem Dach dreht sich ein riesiger
// Pfeil als Wetterfahne. Vorn die Pfeilstrecke, sie läuft immer durch: Aus dem Vorratskasten rollt ein roher Schaft in die Drehbank, bekommt
// drei Federn und die rote Wicklung, rollt weiter auf die schräge Trockenbahn und fällt am Ende fertig in den Trog.
// Alles in Metern (Platz 3,5 m Radius), Vorderseite +Z. Gemeinsame Teile: `pfeilbogen.ts`.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { barePatch, BLUE, brazier, CREAM, GOLD, LIMESTONE, OCHRE, onSide, RED, wing, WOOD, WOOD_DARK, WOOD_LIGHT, type Body, type BronzeMaterials } from './bronze';
import { bronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { cycle, track } from './fliessen';
import { shavings } from './holz';
import { log, POLE, ridgeRoll, thatch, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, feather, SUN } from './krieger';
import { arrowBundle, binding, bronzeTip, fineArrow, fletching, shaft, swarm } from './pfeilbogen';
import { frame, range, shade, soft, TAU, v3 } from './teile';
import { basket, dressYard, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;
const Z = v3(0, 0, 1);

const R = 3.4;
const rim = (a: number) => 3.2 + 0.1 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 1051) - 0.5) * 0.3;
const HOUSE: Body = { x0: -2.7, x1: 2.5, z0: -3.1, z1: -1.15, top: 2.3 }, MUD = 0xdca06a;
const SIGN = v3(-3.0, 0, 0.35), BOWL = v3(2.95, 0, 0.35);
/** Pfeilstrecke entlang X: Kasten, Drehbank, Trockenbahn mit `NOTCH` Kerben, Trog. Pfeile liegen quer (entlang Z), Federn vorn. */
const LINE_Z = 1.5, LEN = 0.92, SHAFT = 0.0135, STEP = 5.6, NOTCH = 5;
const FROM = v3(-2.02, 1.34, LINE_Z), JIG = v3(-1.3, 1.12, LINE_Z), RAIL0 = v3(-0.92, 1.02, LINE_Z), RAIL1 = v3(1.3, 0.72, LINE_Z), TROUGH = v3(1.75, 0.3, LINE_Z);
const COUNT = NOTCH + 3;
const notch = (i: number) => RAIL0.clone().lerp(RAIL1, i / (NOTCH - 1));
/** Wickeln: erst der Bund vor den Federn (bis 0,23), dann am Schaft entlang zum hinteren Bund (ab 0,87). */
const WRAP: Array<[number, number]> = [[2.2, 0], [3.4, 0.23], [3.9, 0.87], [4.8, 1]], BIND0 = LEN / 2 - 0.31, BIND1 = LEN / 2 - 0.05;
/** Lage und Zustand des Pfeils, der vor `age` Sekunden aus dem Kasten kam. */
function onLine(age: number): { x: number; y: number; spin: number; feathers: number; wrap: number; seen: number } {
  const stops = [FROM, JIG, ...range(0, NOTCH - 1, NOTCH - 1).map(notch), TROUGH], n = Math.floor(age / STEP), t = age - n * STEP, a = stops[Math.min(n, stops.length - 1)], b = stops[Math.min(n + 1, stops.length - 1)], last = n === stops.length - 2;
  // alle rücken im selben Augenblick eine Kerbe weiter
  const k = track(t, [[0, 0], [0.75, 1]]), y = last ? lerp(a.y, b.y, k * k) + 0.1 * Math.sin(k * Math.PI) : lerp(a.y, b.y, k) + (n > 0 ? 0.045 * Math.sin(k * Math.PI) : 0), x = lerp(a.x, b.x, last ? Math.pow(k, 0.7) : k);
  const jig = n === 0 ? t : n > 0 ? STEP : 0;
  return { x, y, spin: -x / 0.05 - track(Math.min(jig, STEP), [[0.9, 0], [1.5, 4], [4.9, 62], [5.4, 65]]), feathers: smoothstep(jig, 1.0, 1.9), wrap: track(jig, WRAP), seen: n > stops.length - 2 ? 0 : 1 };
}
const jigTime = (t: number) => cycle(t, STEP);

function buildHouse(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  wing(b, m, HOUSE, 0, 0.32, 151000, {
    front: { doors: [{ x: 1.35, y: 0.04, w: 1.0, h: 1.8, open: 1.2, leaf: RED }], windows: [{ x: -1.5, y: 1.0, w: 0.7, h: 0.75 }, { x: -0.1, y: 1.0, w: 0.7, h: 0.75 }] },
    left: { windows: [{ x: 0, y: 1.0, w: 0.7, h: 0.75 }] }, right: {}, back: { windows: [{ x: -1.2, y: 1.0, w: 0.7, h: 0.75 }, { x: 1.2, y: 1.0, w: 0.7, h: 0.75 }] },
  }, MUD, OCHRE);
  onSide(b, HOUSE, 'right', () => { barePatch(b, m, 0.2, 1.35, 0.6, 0.45, 5); }, 0); onSide(b, HOUSE, 'left', () => { barePatch(b, m, -0.55, 0.95, 0.35, 0.3, 7); }, 0); onSide(b, HOUSE, 'back', () => { barePatch(b, m, 0, 1.4, 0.55, 0.45, 9); }, 0);
  // Schilfvordach auf vier Pfosten
  const y1 = 2.0, y0 = 2.5, zf = 0.15, zb = HOUSE.z1 + 0.05;
  for (const [i, px] of [-2.55, -0.95, 0.75, 2.35].entries()) log(x, v3(px, -0.05, zf - 0.1), v3(px, y1 + 0.02, zf - 0.1), 0.065, 0.055, POLE, 151100 + i, 0.012);
  log(x, v3(-2.8, y1 + 0.05, zf - 0.1), v3(2.6, y1 + 0.05, zf - 0.1), 0.055, 0.05, POLE, 151110, 0.006, 'both');
  thatch(x, (s, k) => v3(-2.9 + s, lerp(y1 - 0.04, y0, k) - 0.03 * Math.sin(k * Math.PI), lerp(zf + 0.25, zb, k)), { S: 5.6, closed: false, courses: 3, run: 1.5, thick: 0.14, seed: 151120, density: 0.4, cell: 0.26 });
  ridgeRoll(x, (k) => v3(lerp(-2.95, 2.75, k), y0 + 0.1, zb + 0.05), Z, 0.1, 5, 151130);
  // Auf dem Dach trocknen Schäfte; Mast der Wetterfahne
  for (let i = 0; i < (hi ? 22 : 6); i++) { const px = lerp(-2.3, -0.75, i / (hi ? 21 : 5)); b.within(frame(v3(px, HOUSE.top + 0.05, -2.05), (hash01(i) - 0.5) * 0.12), () => shaft(t, 1.25, hi ? 0.014 : 0.03, 151140 + i)); }
  b.block(m.stone, VANE.x, HOUSE.top + 0.13, VANE.z, 0.46, 0.28, 0.46, shade(LIMESTONE, 3), 'y', 0.12);
  b.within(frame(v3(VANE.x, 0, VANE.z)), () => b.lathe(m.wood, [[0.08, HOUSE.top], [0.055, VANE.y - 0.05]], 10, () => shade(WOOD, 4)));
}
const VANE = v3(0.75, 4.25, -2.1);

function buildLine(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t, side = LEN / 2 - 0.12;
  // Vorratskasten: schräger Schacht voller roher Schäfte
  const slope = Math.atan2(0.5, 0.62);
  for (const s of [-1, 1]) {
    b.beam(m.wood, v3(-2.62, 1.92, LINE_Z + s * (LEN / 2 + 0.05)), v3(-1.98, 1.42, LINE_Z + s * (LEN / 2 + 0.05)), 0.045, 0.34, shade(RED, s, 0.05), { bevel: 0.1 });
    for (const [px, h] of [[-2.58, 1.8], [-2.02, 1.36]] as const) b.block(m.wood, px, h / 2, LINE_Z + s * (LEN / 2 + 0.05), 0.09, h, 0.09, shade(WOOD, px + s), 'y', 0.15);
  }
  b.within(frame(v3(-2.3, 1.55, LINE_Z), 0, 0, -slope), () => b.block(m.wood, 0, 0, 0, 0.84, 0.045, LEN + 0.1, shade(WOOD_LIGHT, 3), 'x', 0.05));
  for (let j = 0; j < 4; j++) for (let i = 0; i < (hi ? 11 : 5); i++) { const k = (i + (j % 2) * 0.5) / (hi ? 11 : 5), px = lerp(-2.62, -2.03, k), y = lerp(1.87, 1.4, k) + 0.02 + j * 0.05; b.within(frame(v3(px, y, LINE_Z), (hash01(i + j * 11) - 0.5) * 0.04), () => shaft(t, LEN, hi ? SHAFT * 1.25 : 0.035, 151200 + i + j * 11)); }
  // Drehbank: zwei Lagerböcke, hinten die Antriebsachse
  for (const s of [-1, 1]) { b.block(m.wood, JIG.x, 0.53, LINE_Z + s * side, 0.13, 1.06, 0.1, shade(BLUE, s, 0.05), 'y', 0.12); for (const f of [-1, 1]) b.beam(m.wood, v3(JIG.x + f * 0.055, 1.02, LINE_Z + s * side), v3(JIG.x + f * 0.08, 1.16, LINE_Z + s * side), 0.045, 0.09, shade(WOOD, f + s), { bevel: 0.15 }); }
  b.block(m.wood, JIG.x, 0.16, LINE_Z - 0.18, 0.14, 0.14, LEN + 0.75, shade(WOOD, 5), 'z', 0.12);
  b.block(m.wood, JIG.x, 0.5, LINE_Z - 0.82, 0.12, 0.95, 0.09, shade(WOOD, 6), 'y', 0.12);
  // Schiene für die Garnspule über der Bank
  for (const z of [LINE_Z + 0.02, LINE_Z + 0.52]) b.block(m.wood, JIG.x - 0.02, 1.52, z, 0.05, 0.05, 0.05, shade(WOOD, z), 'y', 0.1);
  for (const s of [-1, 1]) b.beam(m.wood, v3(JIG.x - 0.14, 0.1, LINE_Z + (s > 0 ? 0.62 : -0.62)), v3(JIG.x - 0.02, 1.52, LINE_Z + (s > 0 ? 0.54 : -0.54)), 0.055, 0.055, shade(WOOD, s + 4), { bevel: 0.2 });
  b.block(m.wood, JIG.x - 0.02, 1.54, LINE_Z, 0.045, 0.045, 1.16, shade(WOOD_LIGHT, 7), 'z', 0.2);
  // Trockenbahn: zwei Leisten mit Kerben
  const p = RAIL0.clone().add(v3(-0.26, 0.0, 0)), q = RAIL1.clone().add(v3(0.2, -0.05, 0));
  for (const s of [-1, 1]) {
    b.beam(m.wood, p.clone().add(v3(0, -0.075, s * side)), q.clone().add(v3(0, -0.055, s * side)), 0.05, 0.09, shade(WOOD_LIGHT, s + 9), { bevel: 0.1 });
    for (let i = 0; i < NOTCH; i++) { const c = notch(i); b.block(m.wood, c.x + 0.055, c.y - 0.01, LINE_Z + s * side, 0.03, 0.055, 0.05, shade(RED, i), 'y', 0.1); }
    for (const k of [0.14, 0.86]) { const c = RAIL0.clone().lerp(RAIL1, k); b.block(m.wood, c.x, (c.y - 0.1) / 2, LINE_Z + s * side, 0.08, c.y - 0.1, 0.08, shade(WOOD, k + s), 'y', 0.15); }
  }
  for (const k of [0.14, 0.86]) { const c = RAIL0.clone().lerp(RAIL1, k); b.block(m.wood, c.x, 0.26, LINE_Z, 0.06, 0.07, side * 2, shade(WOOD, k + 3), 'z', 0.15); }
  // Trog mit fertigen Pfeilen
  const T = TROUGH, w = 0.62, d = LEN + 0.3;
  for (const s of [-1, 1]) { b.block(m.wood, T.x, 0.26, T.z + (s * d) / 2, w, 0.44, 0.055, shade(WOOD_LIGHT, s + 2), 'x', 0.08); b.block(m.wood, T.x + (s * w) / 2, s > 0 ? 0.26 : 0.22, T.z, 0.055, s > 0 ? 0.44 : 0.36, d, shade(WOOD_LIGHT, s + 5), 'z', 0.08); }
  b.block(m.wood, T.x, 0.08, T.z, w, 0.05, d, shade(WOOD_DARK, 5), 'z', 0);
  for (let i = 0; i < (hi ? 26 : 7); i++) fineArrow(t, m, frame(v3(T.x + (hash01(i) - 0.5) * (w - 0.16), 0.13 + (i / (hi ? 26 : 7)) * 0.2, T.z + (hash01(i + 40) - 0.5) * 0.06), Math.PI + (hash01(i + 80) - 0.5) * 0.22, (hash01(i + 90) - 0.5) * 0.06), LEN, 151300 + i * 3);
}

function buildGoods(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  // Pfeilbunde in Körben, unter dem Vordach und vorn
  for (const [i, [px, z]] of ([[2.55, 1.75], [2.6, 1.15], [2.0, 2.65], [1.85, -0.75]] as const).entries()) b.within(frame(v3(px, 0.01, z)), () => { basket(t, 0.21, 0.42, 151400 + i, false, 0x8a5a36, false); arrowBundle(t, m, v3(0, 0.03, 0), 16, LEN, 0.15, 151420 + i * 40); });
  // Federn: Korb voll weißer und roter Gänsefedern
  for (const [i, [px, z, r]] of ([[-0.55, 2.5, 0.27], [-0.05, 2.75, 0.2]] as const).entries()) b.within(frame(v3(px, 0.01, z)), () => {
    basket(t, r, r * 1.05, 151500 + i, false, i ? 0xc4472e : 0xfaf2e2, false);
    if (hi) for (let k = 0; k < 46; k++) { const a = hash01(k + i * 60) * TAU, q = Math.sqrt(hash01(k * 3 + i)) * r * 0.75, d = v3(Math.sin(a) * 0.55 * (0.3 + hash01(k)), 1, Math.cos(a) * 0.55 * (0.3 + hash01(k))).normalize(); feather(t, v3(Math.sin(a) * q, r * 0.82, Math.cos(a) * q), d, 0.2 + hash01(k + 5) * 0.09, v3(Math.cos(a), 0.2, -Math.sin(a)), i ? [0xc4472e, 0xeaa93a, 0x4f9490][k % 3] : 0xfff8ea); }
  });
  if (hi) for (let k = 0; k < 9; k++) { const a = k * 2.4, q = 0.4 + hash01(k) * 0.35; feather(t, v3(-0.3 + Math.sin(a) * q, 0.03, 2.6 + Math.cos(a) * q * 0.7), v3(Math.cos(a * 3), 0.05, Math.sin(a * 3)).normalize(), 0.22, v3(0, 1, 0), k % 3 ? 0xfff8ea : 0xc4472e); }
  // Werkbank unter dem Vordach: Bronzespitzen, Leimtopf
  b.block(m.wood, -0.85, 0.72, -0.72, 2.3, 0.08, 0.55, shade(WOOD_LIGHT, 4), 'x', 0.1); for (const s of [-1, 1]) b.block(m.wood, -0.85 + s * 0.98, 0.35, -0.72, 0.1, 0.7, 0.45, shade(RED, s, 0.05), 'y', 0.1);
  if (hi) for (let i = 0; i < 14; i++) b.within(frame(v3(-1.75 + (i % 7) * 0.13, 0.785, -0.83 + Math.floor(i / 7) * 0.2), (hash01(i) - 0.5) * 0.5), () => bronzeTip(t, m, -0.05));
  b.within(frame(v3(-0.55, 0, -0.68)), () => b.lathe(m.stone, [[0.001, 0.76], [0.09, 0.77], [0.13, 0.86], [0.11, 0.95], [0.12, 0.97], [0.1, 0.97], [0.09, 0.93], [0.001, 0.92]], 14, (_a, k) => (k > 5 ? new THREE.Color(0xb0702c) : shade(0xc98a5e, 3))));
  shavings(t, v3(JIG.x, 0.01, LINE_Z + 0.35), 0.6, 60, 151600, 0.5);
  brazier(b, m, BOWL);
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(2.6), 0.068, 0.05, POLE, 151610, 0.01);
  for (let i = 0; i < 6; i++) t.pebble(v3(Math.sin(i * 1.05) * 0.18, 0.05, Math.cos(i * 1.05) * 0.18).add(SIGN), 0.12, 0.085, 0.1, 151620 + i);
}

const WHEEL = v3(JIG.x, 1.0, LINE_Z - 0.88);
/** Lage der Garnspule: wandert beim Wickeln nach vorn und kehrt mit dem nächsten Schaft zurück. */
const spoolZ = (t: number) => { const k = jigTime(t); return LINE_Z + lerp(BIND0, LEN / 2 - 0.01, k < 0.7 ? 1 - track(k, [[0, 0], [0.7, 1]]) : track(k, WRAP)); };
const S: BronzeYard = {
  key: 'pfeilmacher-1', distance: 55, flags: [], flames: [{ at: BOWL.clone().add(v3(0, 0.86, 0)), size: 1.05, floor: 0 }],
  fill: (t, m, x) => {
    yard(t, R, rim, undefined, 0.9);
    buildHouse(t, m, x); buildLine(t, m); buildGoods(t, m, x);
    dressYard(t, R, rim, 40, 55, (px, z) => z > 0.2 && Math.hypot(px, z) > 2.75 && Math.hypot(px - SIGN.x, z - SIGN.z) > 0.35);
  },
  moving: [
    { name: 'banner', at: SIGN.clone().add(v3(0, 2.38, 0.12)), build: (t) => banner(t, 0.7, 0.98, { ground: 0xd98a34, motif: 'arrow', ink: 0x4a2a1c, trim: SUN }, 151700), move: (o, t) => { o.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0); } },
    {
      // Wetterfahne: riesiger Pfeil, dreht sich nach dem Wind
      name: 'fahne', at: VANE,
      build: (t, m) => {
        const { b, hi } = t, L = 3.1, c = [RED, CREAM];
        t.tube(m.wood, range(-L / 2, L / 2, hi ? 24 : 8).map((q) => v3(q, 0, 0)), 0.065, Z, (k) => (Math.abs(k - 0.5) < 0.06 ? new THREE.Color(BLUE) : k > 0.86 || k < 0.3 ? new THREE.Color(c[Math.floor(k * 24) % 2]) : shade(WOOD_LIGHT, 1)), { sides: hi ? 10 : 5 });
        b.within(frame(v3(0, 0, 0), Math.PI / 2, 0, Math.PI / 2), () => bronzeTip(t, m, L / 2, 4.6));
        b.within(frame(v3(0, 0, 0), Math.PI / 2, 0, Math.PI / 2 - 0.5), () => fletching(t, -L / 2 + 0.06, -L / 2 + 0.95, 0.05, 0xc4472e, 0.36));
        b.lathe(m.bronze, [[0.07, -0.16], [0.12, -0.1], [0.12, 0.08], [0.05, 0.16], [0.001, 0.24]], 14, () => new THREE.Color(GOLD));
      },
      move: (o, t) => { o.rotation.y = -0.25 + 0.55 * Math.sin(t * 0.27) + 0.22 * Math.sin(t * 0.71 + 1) + 0.03 * Math.sin(t * 2.9); },
    },
    {
      // Schwungrad der Drehbank: läuft, solange gewickelt wird
      name: 'schwungrad', at: WHEEL,
      build: (t, m) => {
        const { b, hi } = t, r = 0.4;
        t.tube(m.wood, range(0, TAU, hi ? 26 : 9).slice(0, -1).map((a) => v3(Math.sin(a) * r, Math.cos(a) * r, 0)), 0.045, Z, shade(RED, 2), { sides: hi ? 7 : 3, closed: true });
        for (let i = 0; i < 2; i++) { const a = (i * Math.PI) / 2; b.beam(m.wood, v3(-Math.sin(a) * r, -Math.cos(a) * r, 0), v3(Math.sin(a) * r, Math.cos(a) * r, 0), 0.05, 0.05, shade(WOOD_LIGHT, i), { bevel: 0.2 }); }
        b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.09], [0.065, -0.09], [0.065, 0.12], [0.03, 0.14], [0.03, 0.36], [0.001, 0.36]], 15, () => shade(WOOD, 3)));
      },
      move: (o, t) => { o.rotation.z = -track(jigTime(t), [[0.7, 0], [1.5, 1.4], [4.9, 6 * Math.PI - 1], [5.6, 6 * Math.PI]]); },
    },
    {
      name: 'spule', at: v3(JIG.x - 0.02, 1.54, LINE_Z),
      build: (t, m) => { t.b.block(m.wood, 0, 0, 0, 0.09, 0.09, 0.07, shade(BLUE, 2), 'z', 0.15); t.b.within(frame(v3(0, -0.12, 0), 0, 0, Math.PI / 2), () => t.b.lathe(t.m.rope, [[0.02, -0.07], [0.05, -0.05], [0.05, 0.05], [0.02, 0.07]], 15, () => new THREE.Color(0xc4472e), 0.1)); },
      move: (o, t) => { o.position.z = spoolZ(t) - LINE_Z; },
    },
  ],
};

export const pfeilmacherModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, S);
/** Pfeilmacher fürs Spiel: dazu die Pfeile auf der Strecke und der Wickelfaden. */
export function buildPfeilmacher(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildBronzeYard(kit, daylight, anims, S), m = bronzeMaterials(kit), um = urzeitMaterials(kit, false);
  const part = (fn: (t: UrzeitBuilder) => void) => { const t = new UrzeitBuilder(um, true); t.b.within(frame(v3(0, 0, 0), Math.PI), () => fn(t)); return t.b.build(); };
  // Die Federn sitzen vorn (+Z), die Spitze zeigt zum Haus
  const each = (put: (o: THREE.Object3D, s: ReturnType<typeof onLine>) => void) => (i: number, t: number, o: THREE.Object3D) => { const s = onLine(cycle(t - i * STEP, COUNT * STEP)); o.position.set(s.x, s.y, LINE_Z); o.rotation.z = s.spin; put(o, s); if (!s.seen) o.scale.setScalar(0.0001); };
  swarm(g, anims, part((t) => { shaft(t, LEN, SHAFT, 5); bronzeTip(t, m, LEN / 2); }), COUNT, each(() => {}));
  // Federn schieben sich von vorn auf den Schaft und stellen sich auf
  swarm(g, anims, part((t) => fletching(t, -LEN / 2 + 0.03, -LEN / 2 + 0.25, SHAFT, 0xc4472e, 0.062)), COUNT, each((o, s) => { const k = Math.max(0.0001, s.feathers); o.position.z += (1 - k) * 0.3; o.scale.set(k, k, Math.max(0.0001, Math.min(1, k * 2))); }));
  const bind = (z: number, len: number, from: number, to: number) => swarm(g, anims, part((t) => binding(t, -len, 0, SHAFT, 0xc4472e)), COUNT, each((o, s) => { const k = THREE.MathUtils.clamp((s.wrap - from) / (to - from), 0, 1); o.position.z += z; if (k < 0.02) o.scale.setScalar(0.0001); else o.scale.z = k; }));
  bind(BIND0, 0.07, 0, 0.23); bind(BIND1, 0.04, 0.87, 1);
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 4), new THREE.MeshStandardMaterial({ color: 0xc4472e, roughness: 0.9 })), a = v3(0, 0, 0), b = v3(0, 0, 0), up = v3(0, 1, 0);
  live(thread); g.add(thread);
  anims.push((t) => {
    const k = jigTime(t);
    thread.visible = k > 2.1 && k < 5.1;
    a.set(JIG.x - 0.02, 1.4, spoolZ(t)); b.set(JIG.x, JIG.y + 0.01, spoolZ(t));
    thread.position.copy(a).lerp(b, 0.5); thread.scale.y = a.distanceTo(b); thread.quaternion.setFromUnitVectors(up, a.sub(b).normalize());
  });
  return g;
}
