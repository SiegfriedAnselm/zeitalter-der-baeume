// Jagdgrund, Ausbaustufen 2–6 (r_hunt). Immer dasselbe Bild: in der Mitte die Fallgrube, dahinter läuft der Strohhirsch auf Schienen, links das Jagdhaus, rechts die offene
// Wildkammer mit Fellen und Fleisch, hinten rechts der Hochsitz, vorn links der bemalte Findling, davor Feuer und Spannrahmen, ringsum Wald.
// Der Platz wächst mit: aus zwei Hütten am Waldrand wird ein Hof mit drei Flügeln. 2 Langhaus und Schuppen aus Lehm, 3 bemalte Häuser mit Säulen und Hofmauer,
// 4 Säulenhallen mit Torbau, 5 Jagdburg, 6 Jagdschloss der Renaissance mit goldenem Hirsch. Meter, Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { crown } from './antikhof';
import * as B from './bronze';
import { enclose, FLOOR, house, light, lightFire, pier, roundPlaza, tower, way, type House } from './haus-stufen';
import { fallPit } from './jagdgrund';
import { hash01 } from './kit';
import { EARTH, quiver, standingTarget, strawBeast } from './krieger';
import { arms, epochShield, hearth, HEARTH_Y, plinth, stoneOf } from './krieger-stufen';
import { arcStones } from './kultur';
import { pole, ropeCoil, sled } from './lager';
import { hideRoll, hungHide, stretchFrame } from './leder';
import { battlement, wall } from './mittelalter';
import { BLUE_LEAF, brushFence, bush, fern, fir, forestFloor, LEAF, leafTree, mushrooms, stump, tracks } from './natur';
import { BLUE as REN_BLUE, facade, GOLD as REN_GOLD, pilaster, starCornice, tone } from './renaissance';
import { openFire, type Kits, type Stages } from './stufen';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { antlers, bark, basket, boulder, dressYard, OCHRE, paint, peeled, seat, skull, yard } from './urzeit';
import { jerky } from './vorratsgrube';

const { lerp, smoothstep } = THREE.MathUtils;

/** Radius des Hofs je Stufe; der Platz auf der Karte wächst mit (`grow` in `src/data/map.ts`). */
const RADIUS = [0, 0, 10.4, 10.9, 11.4, 11.9, 12.4];
const PIT = v3(-0.1, 0, -3.1), FIRE = v3(0.4, 0, 2.5), RAIL = { z: -6.0, x: 3.1 };
interface Place { x: number; z: number; ry: number; o: House }
/** Jagdhaus links, Wildkammer rechts, Turm hinten rechts. */
const LODGE: Place[] = [
  { x: -6.35, z: -0.7, ry: 1.2, o: { w: 6.8, d: 3.6, H: 2.3, bays: 4, porch: 1.5, seed: 1100, blind: false } },
  { x: -6.85, z: -0.3, ry: 1.36, o: { w: 8, d: 3.7, H: 3.6, up: 2.1, bays: 5, porch: 1.5, seed: 1200 } },
  { x: -7.45, z: -0.2, ry: Math.PI / 2, o: { w: 8.8, d: 3.9, H: 4.5, rise: 1.05, bays: 6, porch: 1.6, seed: 1300 } },
  { x: -7.75, z: -0.1, ry: Math.PI / 2, o: { w: 9.4, d: 4.0, H: 3.3, up: 2.5, bays: 5, porch: 1.6, seed: 1400 } },
  { x: -8.05, z: 0, ry: Math.PI / 2, o: { w: 10, d: 4.1, H: 3.3, up: 2.7, bays: 5, porch: 1.6, seed: 1500 } },
];
const LARDER: Place[] = [
  { x: 6.9, z: 0.9, ry: -1.25, o: { w: 5.4, d: 2.9, H: 2.2, bays: 3, porch: 2.5, seed: 1150, blind: true } },
  { x: 7.35, z: 0.5, ry: -1.4, o: { w: 6.4, d: 3.0, H: 3.3, bays: 4, porch: 2.6, seed: 1250, blind: true } },
  { x: 7.9, z: 0.1, ry: -Math.PI / 2, o: { w: 7.8, d: 3.2, H: 3.8, rise: 0.8, bays: 5, porch: 2.6, seed: 1350, blind: true } },
  { x: 8.1, z: 0.1, ry: -Math.PI / 2, o: { w: 8.6, d: 3.3, H: 3.2, up: 1.9, bays: 5, porch: 2.6, seed: 1450, blind: true } },
  { x: 8.4, z: 0.2, ry: -Math.PI / 2, o: { w: 9.6, d: 3.4, H: 3.2, up: 2.4, bays: 5, porch: 2.6, seed: 1550, blind: true } },
];
const STAND = [v3(5.2, 0, -5.9), v3(5.3, 0, -6.7), v3(5.4, 0, -7.1), v3(6.3, 0, -7.5), v3(6.3, 0, -7.4)], LOOK = [{ r: 1.15, H: 3.0 }, { r: 1.15, H: 5.2 }, { r: 1.2, H: 6.6 }, { r: 1.45, H: 8.6 }, { r: 1.4, H: 9.4 }];
const PIERS = (n: number) => [-1, 1].map((s) => v3(s * 2.1, 0, RADIUS[n] - 1.5)), LAMPS = (n: number) => [-1, 1].map((s) => v3(s * 1.75, 0, 5.6 + n * 0.15));
const ROCK = [v3(-5.4, 0, 5.1), v3(-5.7, 0, 5.9), v3(-6.0, 0, 6.5), v3(-6.2, 0, 7.0), v3(-6.4, 0, 7.4)];
const at = (k: Kits, p: Place, fn: () => void) => k.b.within(frame(v3(p.x, 0, p.z), p.ry), fn);

// ── Wald und Boden ──────────────────────────────────

/** Bäume je Stufe: [x, z, Höhe, Radius]; der Laubbaum steht vorn an den Seiten. */
const FIRS: Array<Array<[number, number, number, number]>> = [
  [[-8.0, -5.0, 6.2, 1.6], [-5.6, -7.0, 6.8, 1.7], [0.9, -8.8, 6.4, 1.3], [8.2, -3.6, 5.8, 1.6]],
  [[-7.4, -6.2, 6.8, 1.6], [-4.6, -8.6, 7.2, 1.7], [1.6, -9.3, 6.8, 1.3], [8.4, -4.6, 6.2, 1.6]],
  [[-7.6, -7.1, 7.2, 1.55], [-5.0, -9.2, 7.8, 1.5], [8.4, -6.0, 6.6, 1.5], [2.8, -10.0, 6.6, 1.1]],
  [[-8.0, -7.4, 8.0, 1.5], [9.2, -6.0, 7.0, 1.25], [-9.2, 6.2, 6.6, 1.3], [9.4, 6.0, 6.8, 1.3]],
  [[-8.7, -7.2, 8.4, 1.5], [9.6, -6.4, 7.6, 1.2], [-9.4, 6.9, 7.2, 1.3], [9.6, 6.7, 7.4, 1.3]],
];
const OAKS: Array<Array<[number, number]>> = [[[-8.3, 3.5], [7.4, 5.4]], [[-8.6, 4.4], [8.2, 5.6]], [[-9.0, 5.4], [9.0, 5.4]], [[7.4, 8.0]], [[7.9, 8.4]]];
function wood(k: Kits, n: number) {
  const { t } = k, i = n - 2, R = RADIUS[n];
  FIRS[i].forEach(([x, z, H, r], q) => fir(t, v3(x, 0, z), H, r, 24000 + q * 900));
  OAKS[i].forEach(([x, z], q) => leafTree(t, v3(x, 0, z), 5.2 + n * 0.25, 1.55, 24900 + q * 500, { leaves: 900, tones: q ? LEAF : BLUE_LEAF }));
  const spots: Array<[number, number]> = [[-0.55, 0.93], [0.52, 0.93], [-0.36, 0.95], [0.38, 0.955], [-2.6, 0.93], [2.75, 0.93], [-0.93, 0.92], [0.95, 0.92]];
  spots.slice(0, n > 3 ? 6 : 8).forEach(([a, r], q) => bush(t, pol(a, (r * R) - 0.35, 0), 0.7 + hash01(q) * 0.16, 0.8 + hash01(q + 4) * 0.2, 26000 + q * 700, { tones: q % 3 === 1 ? BLUE_LEAF : LEAF, fruit: q % 3 === 0 ? [0xc22f3c, 0xd9484a] : undefined, fruits: 8, leaves: 260 }));
  if (n < 5) for (let q = 0; q < 8; q++) { const s = 27500 + q * 3, p = pol(lerp(2.5, 3.8, hash01(s)), lerp(0.76, 0.9, hash01(s + 1)) * R, 0); if (p.distanceTo(STAND[i]) > 2.2) fern(t, p, 0.6, s); }
  stump(t, v3(3.6, 0, 7.6), 0.32, 0.42, 27630); mushrooms(t, v3(4.2, 0, 7.9), 0.35, 6, 1, 27640, 0.18);
}
function floor(k: Kits, n: number) {
  const { t } = k, R = RADIUS[n], rim = (a: number) => R - 0.35 + 0.16 * Math.sin(a * 5 + 1) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 371) - 0.5) * 0.6, near = (x: number, z: number, p: V, r: number) => Math.exp(-Math.pow(Math.hypot(x - p.x, z - p.z) / r, 2));
  yard(t, R, rim, (x, z, c) => { const worn = Math.min(1, Math.exp(-Math.pow(x / 1.3, 2)) * smoothstep(z, 3, 5) + near(x, z, FIRE, 3) + near(x, z, PIT, 2.4) + 0.8 * Math.exp(-Math.pow((z - RAIL.z) / 1, 2)) * (Math.abs(x) < 4 ? 1 : 0) + near(x, z, v3(5.2, 0, 4.6), 2.2)); forestFloor(x, z, c, 0.85 * (1 - worn)); }, 0.55);
  dressYard(t, R, rim, 50, 70, (x, z) => Math.hypot(x, z) > R * 0.86 && Math.abs(x) > 2.4);
  tracks(t, (q) => v3(lerp(0.3, -0.1, q) + 0.3 * Math.sin(q * 5), 0, lerp(-R + 1.2, -5.0, q)), 18, 28900);
  if (n < 3) return;
  // Pflaster rund ums Feuer und Weg zum Eingang; ringsum bleibt Waldboden
  const r = 2.7 + n * 0.1; roundPlaza(k, n, FIRE, 0.7, r, 900 + n); way(k, n, -0.95, 0.95, FIRE.z + r * 0.97, R - 1.1, 940);
}

// ── Was die Jagd bringt ─────────────────────────────

const FURS: Array<[number, number, number]> = [[0xc78552, 0xf5e3c4, 0x8f5732], [0xb7a590, 0xf0e5d0, 0x84705e], [0xb06c3e, 0xf3dcb6, 0x74401f], [0xd9ad78, 0xfbeccd, 0x9a6b3e], [0x9a7c5c, 0xe8d6b8, 0x66492f]];
/** Wildkammer von innen: Felle über Stangen, Fleisch, Fellrollen und Körbe; je breiter das Haus, desto voller. */
function bounty(k: Kits, n: number, { o }: Place) {
  const { t, b, far } = k, y = FLOOR[n], zb = o.d / 2 - o.porch!, bw = o.w / o.bays, top = y + 1.95;
  pole(t, v3(-o.w / 2 + 0.15, top, zb + 0.75), v3(o.w / 2 - 0.15, top, zb + 0.75), 0.05, 1700, { bend: 0 }); pole(t, v3(-o.w / 2 + 0.15, top + 0.05, zb + 1.7), v3(o.w / 2 - 0.15, top + 0.05, zb + 1.7), 0.045, 1702, { bend: 0 });
  for (let i = 0; i < o.bays; i++) {
    const cx = -o.w / 2 + (i + 0.5) * bw, s = 1710 + i * 31;
    b.within(frame(v3(cx, top, zb + 0.75)), () => hungHide(t, 0.055, Math.min(1.0, bw * 0.66), 0.62, FURS[(i + n) % 5], s, 150));
    if (i % 2) for (let j = 0; j < 4; j++) b.within(frame(v3(cx + (j - 1.5) * 0.24, top + 0.02, zb + 1.7), (hash01(s + j) - 0.5) * 0.5), () => jerky(t, 0.5 + hash01(s + j) * 0.24, 0.085, s + j));
    else if (!far || !i) for (const [j, q] of [[0, -0.2], [1, 0.2], [2, 0]].entries()) hideRoll(t, frame(v3(cx, y + (j > 1 ? 0.27 : 0), zb + 0.4 + q[1] + 0.05), 0.04 * (j - 1)), bw * 0.62, 0.15, [0xc78552, 0xb7a590, 0xa05f38][(j + i) % 3], s + j);
    if (i % 2 && !far) b.within(frame(v3(cx, y, zb + 0.5)), () => basket(t, 0.3, 0.34, s, false, undefined, false));
  }
  // Geweihe über jeder Achse vorn
  const yf = [0, 0, o.H + 0.35, o.H - 0.72, o.H + 0.1, o.H - 0.62, o.H - 0.5][n], zf = o.d / 2 + [0, 0, 0.34, 0.14, 0.45, 0.06, 0.06][n];
  for (let i = 0; i < o.bays; i += far ? 4 : 2) b.within(frame(v3(-o.w / 2 + (i + 0.5) * bw, yf, zf), 0, 0.3), () => antlers(t, 0.55));
}
/** Vorhalle des Jagdhauses: Waffen, Trophäen an der Rückwand. */
function hall(k: Kits, n: number, { o }: Place) {
  const { t, b } = k, y = FLOOR[n], zb = o.d / 2 - o.porch!, bw = o.w / o.bays, door = Math.floor(o.bays / 2);
  if (!k.far) for (let i = 0; i < o.bays; i++) {
    const cx = -o.w / 2 + (i + 0.5) * bw; if (i === door) continue;
    if (i === door - 1) { b.within(frame(v3(cx, y, zb + 0.5)), () => { if (n > 2) arms(k, n, Math.min(0.8, bw * 0.45), 1800 + n * 20); else quiver(t, v3(0, 0, 0), 0.2, 0.8, 1805); }); continue; }
    b.within(frame(v3(cx, y + 1.35, zb + 0.06)), () => { if (n > 2) epochShield(k, n, 0.36, i, 1820 + i); b.within(frame(v3(0, 0.12, n > 2 ? 0.12 : 0.02), 0, 0.25), () => { skull(t, 0.8); }); });
  }
  const top = [0, 0, o.H + 0.7, o.H - 0.72, o.H + 0.1, o.H - 0.62, o.H - 0.5][n], zf = o.d / 2 + [0, 0, 0.12, 0.14, 0.45, 0.06, 0.06][n];
  b.within(frame(v3(0, top, zf), 0, 0.25), () => antlers(t, 0.95)); if (n > 3) for (const s of [-1, 1]) b.within(frame(v3(s * (o.w / 2 - bw / 2), top, zf), 0, 0.25), () => antlers(t, 0.6));
}
/** Bemalter Findling: bleibt immer derselbe Naturstein, wird größer, bekommt mehr Bilder und ab Stufe 3 einen Ring aus Stein. */
function rock(k: Kits, n: number) {
  const { t, b, far } = k, g = 0.86 + n * 0.12, { mat, c } = stoneOf(k, n);
  b.within(frame(ROCK[n - 2], 0.42).multiply(new THREE.Matrix4().makeScale(g, g, g)), () => {
    const on = boulder(t, v3(0, 0.62, 0), 1.45, 1.15, 0.85, 30207, { moss: 0.95, tint: 0xdcc096 });
    const mark = (motif: Parameters<typeof paint>[1], size: number, cx: number, cy: number, color: number) => paint(t, motif, size, (x, y) => on(v3((cx + x) / 1.45, (cy + y) / 1.15, 0.95), 0.014), () => v3(0, 0.1, 0.99), color);
    mark('stag', 1.0, 0.3, 0.12, OCHRE); mark('hunter', 0.62, -0.68, 0.14, EARTH); mark('hunter', 0.46, -0.62, -0.5, EARTH); mark('hand', 0.34, -0.12, 0.58, OCHRE); if (n > 3) mark('aurochs', 0.5, 0.45, -0.5, EARTH);
    boulder(t, v3(-1.5, 0.3, 0.2), 0.62, 0.5, 0.55, 30210, { moss: 0.9, tint: 0xcbb692 }); boulder(t, v3(1.45, 0.2, 0.55), 0.42, 0.34, 0.38, 30211, { moss: 0.7, tint: 0xd6bf9c });
    if (n > 2) arcStones(b, mat, { r0: 1.85, r1: 2.12, y0: -0.05, y1: 0.2 + n * 0.03, a0: 0, a1: TAU }, 0.6, (i) => c(i), 1900 + n, { outer: true, inner: true, bev: 0.02 });
    if (n > 3 && !far) for (const a of [-0.9, 0.9]) b.within(frame(pol(a, 1.98, 0.2 + n * 0.03)), () => { b.slab(mat, -0.2, 0.2, 0, 0.34, -0.2, 0.2, c(a * 9), { bev: 0.03 }); b.blob(k.a.m.gold, v3(0, 0.46, 0), 0.14, 0.14, 0.14, new THREE.Color(A.GOLD), 1, 1, 0, 12, 7); });
  });
}
/** Hirsch als Standbild: Rumpf, Hals, Läufe aus einem Guss, Geweih nach oben; Kopf nach +Z, `h` = Schulterhöhe. */
export function stag(k: Kits, mat: THREE.Material, tint: number, h: number, leap = 0) {
  const { t, b, far } = k, c = shade(tint, 3, 0.02), X = v3(1, 0, 0), T = (pts: V[], r: (q: number) => number, sides = 14) => t.tube(mat, pts, r, X, c, { sides: far ? 5 : sides });
  b.within(new THREE.Matrix4().makeScale(h, h, h), () => {
    const lift = (z: number) => leap * (z + 0.5) * 0.55, curve = (pts: V[], m: number) => new THREE.CatmullRomCurve3(pts).getPoints(far ? 4 : m);
    T(curve([v3(0, 0.9 + lift(-0.62), -0.64), v3(0, 0.95 + lift(-0.4), -0.42), v3(0, 0.93 + lift(0), 0), v3(0, 0.96 + lift(0.36), 0.36), v3(0, 1.02 + lift(0.52), 0.55)], 14), (q) => 0.02 + 0.2 * Math.pow(Math.sin(Math.PI * Math.min(1, q * 0.86 + 0.09)), 0.6) + 0.03 * Math.sin(q * 5), 18);
    T(curve([v3(0, 1.0 + lift(0.4), 0.42), v3(0, 1.28 + lift(0.55), 0.62), v3(0, 1.6 + lift(0.62), 0.7)], 9), (q) => 0.17 - 0.085 * q);
    T(curve([v3(0, 1.62 + lift(0.6), 0.6), v3(0, 1.66 + lift(0.6), 0.74), v3(0, 1.58 + lift(0.6), 0.92), v3(0, 1.5 + lift(0.6), 1.04)], 9), (q) => 0.025 + 0.085 * Math.sin(Math.PI * Math.min(1, q * 0.72 + 0.22)));
    for (const s of [-1, 1]) {
      if (!far) T([v3(s * 0.07, 1.68 + lift(0.6), 0.64), v3(s * 0.17, 1.76 + lift(0.6), 0.6), v3(s * 0.25, 1.78 + lift(0.6), 0.58)], (q) => 0.012 + 0.04 * Math.sin(q * 2.8), 7);
      const f = leap > 0.1; T(f ? [v3(s * 0.1, 0.92 + lift(0.4), 0.42), v3(s * 0.11, 0.86 + lift(0.5), 0.74), v3(s * 0.11, 0.56 + lift(0.5), 0.8 - s * 0.08), v3(s * 0.11, 0.52 + lift(0.5), 0.72 - s * 0.08)] : [v3(s * 0.1, 0.9, 0.4), v3(s * 0.11, 0.5, 0.43), v3(s * 0.11, 0.1, 0.4), v3(s * 0.11, 0, 0.44)], (q) => 0.09 - 0.055 * Math.min(1, q * 1.6), 9);
      T([v3(s * 0.11, 0.92 + lift(-0.45), -0.46), v3(s * 0.12, 0.56 + lift(-0.5) * 0.6, -0.42), v3(s * 0.12, 0.34 + lift(-0.5) * 0.3, -0.6), v3(s * 0.12, 0, -0.52)], (q) => 0.13 - 0.095 * Math.min(1, q * 1.7), 9);
    }
    T([v3(0, 0.98 + lift(-0.6), -0.6), v3(0, 0.86 + lift(-0.6), -0.74)], (q) => 0.05 - 0.035 * q, 7);
    b.within(frame(v3(0, 1.72 + lift(0.6), 0.64), 0, -0.15), () => antlers(t, 0.82));
  });
}
/** Feuer mit Sitzen, Spannrahmen, Schlitten, Zielscheiben, Grube, Schienen: auf jeder Stufe an derselben Stelle, mit jeder Stufe mehr. */
function gear(k: Kits, n: number) {
  const { t, b, x, far } = k, { mat, c } = stoneOf(k, n), R = RADIUS[n];
  hearth(k, n, FIRE, 0.6, 2150 + n);
  if (n === 2) for (const [a, len, s] of [[-1.35, 1.6, 1], [1.35, 1.6, 2], [2.75, 1.4, 3]] as const) seat(t, pol(a, 1.8, 0).add(FIRE), a, len, 0.21, 30020 + s * 7, s < 2 ? FURS[s] : undefined);
  else b.within(frame(FIRE), () => { for (const q of [-1.35, 1.35, 2.7]) { for (const e of [-0.27, 0.27]) arcStones(b, mat, { r0: 1.7, r1: 1.96, y0: 0.03, y1: 0.36, a0: q + e - 0.07, a1: q + e + 0.07 }, 0.5, (i) => c(i + q * 7), 1350 + q * 7 + e, { outer: true, inner: true, bev: 0.02 }); arcStones(b, mat, { r0: 1.62, r1: 2.05, y0: 0.36, y1: 0.48, a0: q - 0.4, a1: q + 0.4 }, 0.8, (i) => c(i + q * 9), 1360 + q * 5, { outer: true, inner: true, bev: 0.025 }); arcStones(b, t.m.hide, { r0: 1.66, r1: 2.0, y0: 0.47, y1: 0.54, a0: q - 0.3, a1: q + 0.3 }, 2, () => new THREE.Color(FURS[Math.round(q + 4) % 5][0]), 1370, { outer: true, inner: true, bev: 0.02 }); } });
  // Grube: wächst, ab Stufe 3 in Stein gefasst
  const g = 0.98 + n * 0.055; b.within(frame(PIT).multiply(new THREE.Matrix4().makeScale(g, 1, g)), () => { fallPit(t); if (n > 2) b.within(new THREE.Matrix4().makeScale(1.32, 1, 1.02), () => { for (const [a0, a1] of [[-1.25, 1.25], [Math.PI - 1.25, Math.PI + 1.25]]) arcStones(b, mat, { r0: 1.36, r1: 1.62, y0: -0.05, y1: 0.42, a0, a1 }, 0.55, (i) => c(i), 1950 + n * 3 + a0, { outer: true, inner: true, bev: 0.03 }); }); });
  // Schienen für den Strohhirsch, an beiden Enden ein Bock mit Seilrolle
  for (const s of [-1, 1]) t.log(v3(-RAIL.x - 0.95, 0.09, RAIL.z + s * 0.24), v3(RAIL.x + 0.95, 0.09, RAIL.z + s * 0.24), 0.07, 0.065, { mat: t.m.wood, tint: peeled(1960 + s), seed: 1960 + s, seg: 9, rings: 5 });
  for (let i = 0; i < (far ? 4 : 9); i++) { const px = lerp(-RAIL.x - 0.7, RAIL.x + 0.7, i / (far ? 3 : 8)); t.log(v3(px, 0.02, RAIL.z - 0.45), v3(px, 0.02, RAIL.z + 0.45), 0.06, 0.055, { tint: bark(1970 + i), seed: 1970 + i, seg: 7, rings: 2 }); }
  for (const s of [-1, 1]) { const px = s * (RAIL.x + 1.15); if (n > 3) b.within(frame(v3(px, 0, RAIL.z)), () => plinth(k, n, 0.8, 0.3, 1980 + s)); for (const e of [-1, 1]) t.log(v3(px, -0.04, RAIL.z + e * 0.26), v3(px, 1.0, RAIL.z + e * 0.13), 0.07, 0.06, { mat: t.m.wood, tint: peeled(1982 + s + e * 3), seed: 1982 + s + e * 3, seg: 10, rings: 4 }); b.within(frame(v3(px, 0.72, RAIL.z), 0, Math.PI / 2), () => b.lathe(x.m.wood, [[0.001, -0.06], [0.24, -0.06], [0.24, -0.035], [0.17, 0], [0.24, 0.035], [0.24, 0.06], [0.001, 0.06]], far ? 8 : 18, () => shade(0xcfa06c, s))); }
  t.tube(t.m.rope, [v3(-RAIL.x - 1.15, 0.9, RAIL.z), v3(RAIL.x + 1.15, 0.9, RAIL.z)], 0.014, v3(0, 1, 0), shade(0xf0cb94, 1), { sides: far ? 3 : 5 });
  // Spannrahmen mit Häuten: 1 bis 3
  const frames: Array<[number, number, number]> = [[4.7, 4.4, -0.75], [6.0, 6.3, -0.9], [3.5, 5.9, -0.5], [5.4, 8.0, -0.7]]; frames.slice(0, Math.min(3, n - 1)).forEach(([fx, fz, ry], i) => stretchFrame(t, x, v3(fx, 0, fz), ry, 1.45, 1.75, FURS[(i + 1) % 5], 2000 + i * 40, 200));
  const S = frame(v3(-3.0, 0, 6.1 + n * 0.16), 0.5); sled(t, S); b.within(S, () => { for (const [i, [y, z]] of [[0.5, -0.38], [0.5, 0.06], [0.8, -0.16]].entries()) hideRoll(t, frame(v3(0, y - 0.19, z)), 0.86, 0.19, [0xc78552, 0xb7a590, 0xa05f38][i], 2100 + i); b.within(frame(v3(0, 0.42, 0.62), 0, -0.5), () => antlers(t, 0.62)); });
  // Zielscheiben aus Stroh neben der Schießbahn, Köcher am Standplatz
  b.within(frame(v3(-3.3, 0, -4.1), 0.35), () => standingTarget(t, 0.62, 1.15, 30400, [[0.1, 0.12], [-0.35, 0.2], [0.3, -0.4]])); if (n > 4) b.within(frame(v3(3.3, 0, -4.2), -0.35), () => standingTarget(t, 0.62, 1.15, 30440, [[-0.1, 0.2], [0.25, -0.1]]));
  quiver(t, v3(3.35, 0, -0.5), 0.4, 0.75, 2150); ropeCoil(t, v3(2.9, 0.01, 7.2), 0.24, 4, 30500);
  rock(k, n); for (const [i, p] of LAMPS(n).entries()) light(k, n, p, 2200 + i * 5);
  for (const [i, p] of PIERS(n).entries()) { pier(k, n, p, [0, 0, 3.4, 3.0, 3.2, 3.5, 3.6][n], 0.5 + n * 0.05, 2210 + i * 9); if (n === 2) b.within(frame(p.clone().add(v3(0, 2.7, 0.2)), 0, 0.1), () => skull(t, 1.0)); else b.within(frame(p.clone().add(v3(0, [0, 0, 0, 1.45, 1.8, 2.0, 2.1][n], 0.27 + n * 0.025))), () => { epochShield(k, n, 0.34, i, 2230 + i); }); b.within(frame(p.clone().setY([0, 0, 3.4, 3.35, 3.2, 3.8, 3.95][n])), () => antlers(t, 0.62)); }
  void R;
}

// ── Die Rückseite des Hofs ──────────────────────────

const GATE_Z = [0, 0, 0, -8.7, -8.3, -8.9, -9.2];
/** Durchlass für das Wild hinter der Grube: Hofmauer mit Pfeilern, Säulentor, Torhaus, Torbogen mit goldenem Hirsch. */
function back(k: Kits, n: number) {
  const { b, a, M, S, t, far } = k, z = GATE_Z[n], m = a.m;
  if (n === 2) { for (const s of [-1, 1]) brushFence(t, (q) => v3(s * lerp(1.9, 3.9, q), 0, lerp(-6.9, -9.0, q)), 2.9, 0.95, 28000 + s * 500); return; }
  if (n === 3) {
    for (const s of [-1, 1]) { const w = [v3(s * 1.5, 0, z), v3(s * 3.6, 0, z + 0.5), v3(s * (s < 0 ? 6.0 : 4.0), 0, z + (s < 0 ? 2.1 : 0.8))]; enclose(k, 3, s > 0 ? w : [...w].reverse(), 1.9, 2300 + s * 9); b.within(frame(v3(s * 1.45, 0, z)), () => { pier(k, 3, v3(0, 0, 0), 3.0, 0.8, 2320 + s); }); }
    b.block(a.bronze.wood, 0, 2.42, z, 2.4, 0.24, 0.4, shade(B.WOOD, 4), 'x', 0.05); b.within(frame(v3(0, 2.54, z + 0.22)), () => B.entablature(b, a.bronze, 2.2, 2330, false)); b.block(a.bronze.plaster, 0, 2.78, z, 2.2, 0.46, 0.36, new THREE.Color(B.PLASTER), 'x', 0); B.horns(b, a.bronze, v3(0, 3.02, z), 0.95);
    return;
  }
  if (n === 4) {
    // Säulentor mit Giebel, darauf der Hirsch aus Bronze; Mauern zu den Hallen
    for (const s of [-1, 1]) { const w = [v3(s * 1.95, 0, z), v3(s * 3.6, 0, z + 0.35), v3(s * (s < 0 ? 6.4 : 3.95), 0, z + (s < 0 ? 2.6 : 0.6))]; enclose(k, 4, s > 0 ? w : [...w].reverse(), 2.1, 2300 + s * 9); b.slab(m.marble, s * 1.6 - 0.45, s * 1.6 + 0.45, 0, 0.2, z - 0.95, z + 0.95, A.marble(s), { bev: 0.03 }); for (const e of [-1, 1]) A.column(b, m, s * 1.6, z + e * 0.6, 0.2, 3.5, 0.25, 2340 + s + e * 3, 12); }
    const top = crown(b, m, { x: 0, z, hx: 2.0, hz: 0.95, y: 3.7, k: 0.62, axesX: range(-1.9, 1.9, 3), axesZ: range(-0.85, 0.85, 1), slope: 0.36, seed: 2350, tile: 0.75 });
    b.within(frame(v3(0, top - 0.25, z + 0.2)), () => { b.slab(m.marble, -0.35, 0.35, 0, 0.35, -0.7, 0.6, A.marble(8), { bev: 0.02 }); b.within(frame(v3(0, 0.35, 0)), () => stag(k, far ? m.wood : m.bronze, 0xd89a50, 0.85)); });
    return;
  }
  const hs: House = n === 5 ? { w: 3.5, d: 2.9, H: 3.0, up: 0, rise: 1.7, bays: 2, seed: 2400, doors: [] } : { w: 3.7, d: 3.1, H: 3.1, up: 2.2, bays: 2, seed: 2400, doors: [] };
  for (const s of [-1, 1]) b.within(frame(v3(s * (n === 5 ? 3.35 : 3.5), 0, z + 0.25)), () => house(k, n, { ...hs, seed: 2400 + s * 40, blind: true }));
  const T = 1.5, w = 3.25; b.within(frame(v3(0, 0, z + 0.25)), () => {
    for (const f of [0, 1]) b.within(frame(v3(0, 0, f ? -T / 2 : T / 2), f * Math.PI), () => {
      if (n === 5) { wall(M, w, 5.1, [{ x: 0, y: 0.04, w: 2.0, h: 3.3, arch: 'point', kind: 'open', T: T / 2 }], 2450 + f); battlement(M, v3(-w / 2, 5.1, -0.16), v3(w / 2, 5.1, -0.16), 2455 + f, 0.32, 0.3, 0.85); if (!f) { b.within(frame(v3(0, 4.0, 0.12), 0, 0.2), () => { skull(t, 1.3); antlers(t, 1.15); }); } }
      else { facade(S, w, 6.4, [{ x: 0, y: 0.04, w: 2.0, h: 3.5, kind: 'open', T: T / 2 }], 2450 + f, { mat: 'stone', tint: 0xf4deb0 }); for (const e of [-1, 1]) pilaster(S, e * 1.35, 0, 6.35, 0.36, 2460 + e); b.quad(S.m.plaster, v3(-1, 4.35, 0.02), v3(1, 4.35, 0.02), v3(1, 5.75, 0.02), v3(-1, 5.75, 0.02), tone(REN_BLUE), 2); b.within(frame(v3(0, 4.95, 0.12), 0, 0.15), () => { skull(t, 1.2); antlers(t, 0.95); }); b.within(frame(v3(0, 6.4, 0)), () => starCornice(S, w, 0, 2465 + f, { corner: 0.2 })); }
    });
    const y = n === 5 ? 5.12 : 7.1, mat = n === 5 ? M.m.stone : S.m.stone; b.quad(mat, v3(-w / 2, y, T / 2), v3(w / 2, y, T / 2), v3(w / 2, y, -T / 2), v3(-w / 2, y, -T / 2), stoneOf(k, n).c(3), 1.4);
    for (const s of [-1, 1]) b.quad(mat, ...(s > 0 ? [v3(w / 2, 0, T / 2), v3(w / 2, 0, -T / 2), v3(w / 2, y, -T / 2), v3(w / 2, y, T / 2)] : [v3(-w / 2, 0, -T / 2), v3(-w / 2, 0, T / 2), v3(-w / 2, y, T / 2), v3(-w / 2, y, -T / 2)]) as [V, V, V, V], stoneOf(k, n).c(s + 5), 1.4);
    if (n === 6) { plinthAt(k, v3(0, y, 0)); b.within(frame(v3(0, y + 0.55, -0.1)), () => stag(k, far ? S.m.wood : S.r.brass, REN_GOLD, 1.35, 0.5)); }
  });
  // Mauerstück zum Jagdhaus
  enclose(k, n, [v3(-7.2, 0, n === 5 ? -4.9 : -5.1), v3(-5.6, 0, z + 1.2)], 2.4, 2480);
}
const plinthAt = (k: Kits, p: V) => k.b.within(frame(p), () => { const { mat, c } = stoneOf(k, 6); k.b.slab(mat, -0.6, 0.6, 0, 0.42, -1.0, 1.0, c(1), { bev: 0.03 }); k.b.slab(mat, -0.7, 0.7, 0.42, 0.55, -1.1, 1.1, c(2), { bev: 0.03, under: true }); });
/** Standbild vor dem Findling-Weg, ab Stufe 5: ruhender Hirsch auf hohem Sockel neben dem Eingang. */
function statue(k: Kits, n: number) { if (n < 5) return; k.b.within(frame(v3(3.1, 0, 8.6), -0.5), () => { plinth(k, n, 1.35, 1.0, 2500); k.b.within(frame(v3(0, 1.0, 0)), () => stag(k, k.far ? k.M.m.wood : n === 5 ? k.a.m.bronze : k.S.r.brass, n === 5 ? 0xd09050 : REN_GOLD, 0.95)); }); }

const build = (n: number) => (k: Kits) => {
  const i = n - 2, L = LODGE[i], Q = LARDER[i];
  floor(k, n); wood(k, n);
  at(k, L, () => { house(k, n, L.o); hall(k, n, L); }); at(k, Q, () => { house(k, n, Q.o); bounty(k, n, Q); });
  k.b.within(frame(STAND[i]), () => tower(k, n, { ...LOOK[i], seed: 1600 + n * 11 }));
  if (n === 5) k.b.within(frame(v3(-6.3, 0, -7.0)), () => tower(k, 5, { r: 1.1, H: 6.0, seed: 1690 }));
  back(k, n); gear(k, n); statue(k, n);
};

// ── Abläufe ─────────────────────────────────────────

/** Der Strohhirsch läuft auf seinem Wagen schnell nach rechts und wird langsam zurückgezogen. */
const TIME = 13;
const runner = {
  name: 'strohhirsch', at: v3(0, 0.16, RAIL.z),
  build: (k: Kits) => {
    const { b, t, x, far } = k;
    b.block(x.m.wood, 0, 0.19, 0, 1.5, 0.08, 0.62, shade(0xdab583, 5), 'x', 0.08);
    for (const px of [-0.52, 0.52]) for (const s of [-1, 1]) b.within(frame(v3(px, 0.11, s * 0.25), 0, Math.PI / 2), () => b.lathe(x.m.wood, [[0.001, -0.035], [0.13, -0.035], [0.13, 0.035], [0.001, 0.035]], far ? 7 : 14, () => shade(0xa87a4c, px + s)));
    b.within(frame(v3(0, 0.22, 0)), () => strawBeast(t, 'deer', 2600, 4)); t.log(v3(-0.62, 0.2, 0), v3(-0.62, 0.78, 0), 0.03, 0.028, { mat: t.m.wood, tint: peeled(3), seed: 3, seg: 6 });
  },
  move: (o: THREE.Object3D, time: number) => { const q = ((time % TIME) + TIME) % TIME, k = q < 1.2 ? 0 : q < 4.2 ? smoothstep(q, 1.2, 4.2) : q < 6 ? 1 : 1 - smoothstep(q, 6, 12.4); o.position.x = lerp(-RAIL.x + 0.2, RAIL.x - 0.2, k); o.position.y = 0.012 * Math.abs(Math.sin(k * 40)); o.rotation.z = q > 1.2 && q < 4.2 ? 0.035 * Math.sin(q * 9) : 0; },
};
const flags = (n: number, colors: [number, number]) => PIERS(n).map((p, i) => { const y = [0, 0, 3.4, 3.2, 3.2, 3.7, 3.8][n]; return { at: v3(p.x, y - 0.1, p.z), top: 2.0 + n * 0.12, len: 1.35, h: 0.62, dir: (i ? 1 : -1) as 1 | -1, color: colors[i] }; });
const spots = (n: number) => { const R = RADIUS[n] - 0.4; return [
  { at: [2.55, -0.9] as [number, number], face: Math.PI + 0.45, job: 'schießt auf den Strohhirsch', path: [[1.2, R], [0.9, 6.2], [2.95, 3.4], [2.55, -0.9]] as Array<[number, number]> },
  { at: [3.5, 3.3] as [number, number], face: 0.85, job: 'schabt Felle am Spannrahmen', path: [[1.2, R], [0.9, 6.2], [2.9, 3.6], [3.5, 3.3]] as Array<[number, number]> },
]; };
const stage = (n: number, colors: [number, number]) => ({
  key: `jagdgrund-${n}`, distance: 72 + n * 4, build: build(n), moving: [runner], work: spots(n), flags: flags(n, colors), fires: LAMPS(n).map((p) => lightFire(n, p)),
  effects: openFire(FIRE.clone().setY(HEARTH_Y[n]), 0.52, 1.2, { light: 10, seed: 60 + n }),
});
export const JAGDGRUND_STUFEN: Stages = { 2: stage(2, [0x6f8f4a, 0xc4512c]), 3: stage(3, [B.RED, B.BLUE]), 4: stage(4, [A.RED, 0x4f7f46]), 5: stage(5, [0x3f7a45, 0xb5392f]), 6: stage(6, [0x3f7a45, REN_BLUE]) };

