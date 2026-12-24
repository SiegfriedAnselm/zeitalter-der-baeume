// Schilfsammler, Ausbaustufen 2–6 (r_reeds). Immer dasselbe Bild: hinten der echte Fluss mit Schilfgürteln und Anleger, der Kahn holt Schilf, ein Kran hebt die Garben an Land,
// links trocknen sie in Reihen, in der Mitte wird die Matte geflochten, rechts liegt die Ware in der offenen Schilfhalle.
// Der Platz wächst am Ufer entlang: Kai, Bootshaus, Trockenreihen und Halle werden länger, dazu kommen Boote. 2 Pfahlsteg und Reetdächer, 3 bemalter Kai mit Säulen,
// 4 Marmorkai mit Bootshalle, 5 Steinkai mit Spitzbögen, 6 Wasserarkaden der Renaissance. Meter, Vorderseite +Z zur Stadt; das Modell hat kein eigenes Wasser.
import * as THREE from 'three';
import * as A from './antike';
import { axes, crown } from './antikhof';
import * as B from './bronze';
import { FLOOR, house, light, lightFire, pier, roundPlaza, way, type House } from './haus-stufen';
import { ridgeRoll, thatch } from './jungstein';
import { hash01 } from './kit';
import { plinth, stoneOf } from './krieger-stufen';
import { REED, ropeCoil, sheaf } from './lager';
import { hayWagon, WAGON, wagonWheel, WHEELS } from './landgut';
import { gableRoof, onFace, steppedGable, wall, type Box, type Gap } from './mittelalter';
import { reeds } from './natur';
import { BLUE as REN_BLUE, CORNICE_H, facade, GOLD as REN_GOLD, hipRoof, starCornice, tone, type Bay } from './renaissance';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { bankOf, dugout, riverBank, rootDepth, shoreOf, sway, WATER_Y } from './ufer';
import { basket, dressYard, peeled, ROPE, seat } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const S = shoreOf('r_reeds'), { bank } = bankOf(S), HEAD = Math.atan2(S.toRiver.x, S.toRiver.z);
/** Radius an Land je Stufe; der Platz auf der Karte wächst mit (`grow` in `src/data/map.ts`). */
const RADIUS = [0, 0, 6.9, 7.9, 8.9, 9.9, 10.9];
/** Kai: Länge am Ufer, Tiefe, Oberkante; Bootshaus: Breite, Länge; im System `QUAY` (X am Ufer entlang nach rechts, +Z zum Land, Ursprung = Vorderkante des Kais). */
const FRONT = 4.2, QUAY = frame(S.at(FRONT, 0), HEAD + Math.PI), DECK = 0.32;
const KAI = [[5.6, 2.7], [7.2, 3.0], [8.8, 3.2], [10.4, 3.5], [12.2, 3.8]], DOCK = [[2.4, 2.9], [2.8, 3.9], [3.2, 4.3], [3.6, 4.7], [4.6, 5.0]];
const onQuay = (x: number, z: number, y = 0) => v3(x, y, z).applyMatrix4(QUAY);
/** Fahrrinne des Kahns und Kran. */
const LANE = -1.25, CRANE = (n: number) => v3(1.55 + (n - 2) * 0.35, DECK, 0.6), REACH = 1.88, BOOM = 2.75;
const BERTH = (n: number) => CRANE(n).x - 0.3;
interface Place { x: number; z: number; o: House }
const HALL: Place[] = [
  { x: 4.7, z: 0.7, o: { w: 4.8, d: 2.9, H: 2.3, bays: 3, porch: 2.3, seed: 4100, blind: true } },
  { x: 5.4, z: 0.9, o: { w: 6.0, d: 3.0, H: 3.2, up: 1.7, bays: 4, porch: 2.4, seed: 4200, blind: true } },
  { x: 6.0, z: 1.1, o: { w: 7.0, d: 3.2, H: 4.6, rise: 1.2, bays: 5, porch: 2.5, seed: 4300, blind: true } },
  { x: 6.6, z: 1.3, o: { w: 8.0, d: 3.4, H: 3.2, up: 2.1, bays: 5, porch: 2.6, seed: 4400, blind: true } },
  { x: 7.1, z: 1.5, o: { w: 9.2, d: 3.5, H: 3.3, up: 2.6, bays: 6, porch: 2.7, seed: 4500, blind: true } },
];
/** Die Halle steht schräg, damit man von der Stadt aus hineinsieht. */
const TURN = -1.2, MAT = v3(0, 0, 2.6);
const PIERS = (n: number) => [-1, 1].map((s) => v3(s * 1.85, 0, RADIUS[n] - 1.1)), LAMPS = (n: number) => [-1, 1].map((s) => v3(s * 1.5, 0, 5.1 + (n - 2) * 0.55));

// ── Schilf ──────────────────────────────────────────

/** Schlanke Garbe: Halme, zwei Bänder, oben Rispen (`cut` = frisch geschnitten, grüner). Steht auf y = 0; der Hof braucht über fünfzig davon. */
function bundle({ b, x, far }: Kits, h: number, r: number, seed: number, cut = false) {
  const tones = cut ? [0xb7bd62, 0xc9b765, 0xa9b257] : [0xe0c070, 0xd2ac5c, 0xe9cf8a], top = h * 0.74;
  const prof: Array<[number, number]> = far ? [[r * 0.95, 0], [r * 0.8, h * 0.5], [r * 1.5, top], [0.001, h]] : [[0.001, 0.01], [r, 0], [r * 1.02, h * 0.16], [r * 0.8, h * 0.27], [r * 0.8, h * 0.31], [r * 1.0, h * 0.44], [r * 0.82, h * 0.57], [r * 0.82, h * 0.61], [r * 1.35, top], [r * 0.9, top + 0.03], [0.001, top + 0.02]];
  b.lathe(x.m.straw, prof, far ? 5 : 9, (q, i) => (!far && (i === 3 || i === 4 || i === 6 || i === 7) ? shade(0x9a6a38, i) : far && i > 1 ? shade(i > 2 ? 0xa98050 : tones[2], seed) : shade(tones[(Math.round(q * 9) + seed) % 3], seed + Math.round(q * 7) * 3, 0.16)), 3);
  if (far) return;
  for (let i = 0; i < 20; i++) {
    const s = seed + i * 5, a = hash01(s) * TAU, q = Math.sqrt(hash01(s + 1)), d = pol(a, q * 0.42, 1).normalize(), side = v3(d.y, -d.x, 0).normalize().applyAxisAngle(d, hash01(s + 2) * 3), p = pol(a, q * r * 1.15, top - 0.05), L = (h - top) * (0.75 + hash01(s + 3) * 0.5) + 0.05, w = i % 3 ? 0.012 : 0.035, mid = p.clone().addScaledVector(d, L * 0.62), end = p.clone().addScaledVector(d, L), c = shade(i % 3 ? tones[i % 3] : 0xa8764a, s, 0.14), n = pol(a, 1, 0.3);
    for (const v of [p, mid.clone().addScaledVector(side, w), end, p, end, mid.clone().addScaledVector(side, -w)]) b.vertex(x.m.plant, v, n, 0, 0, c, v === p ? 0.8 : 1.05);
  }
}
const lying = (k: Kits, at: V, ry: number, h: number, r: number, seed: number) => k.b.within(frame(at, ry, Math.PI / 2 - 0.02), () => bundle(k, h, r, seed, true));
/** Stapel liegender Garben, `m` in der untersten Lage; Ursprung = Mitte unten, Halme entlang Z. */
function stack(k: Kits, at: V, ry: number, m: number, seed: number, h = 1.3) {
  k.b.within(frame(at, ry), () => { for (let j = 0, i = 0; j < m; j++) for (let q = 0; q < m - j; q++, i++) lying(k, v3((q - (m - j - 1) / 2) * 0.34, 0.17 + j * 0.27, -h / 2), (hash01(seed + i) - 0.5) * 0.08, h, 0.17, seed + i * 11); });
}
/** Gerollte Matten, `m` in der untersten Lage; Rollen entlang X. */
function rolls(k: Kits, at: V, w: number, m: number, seed: number) {
  const { b, x, far } = k, r = 0.16;
  b.within(frame(at), () => { for (let j = 0, i = 0; j < m; j++) for (let q = 0; q < m - j; q++, i++) b.within(frame(v3(0, r + j * r * 1.72, (q - (m - j - 1) / 2) * r * 2.02), 0, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)), () => { b.lathe(x.m.straw, [[0.001, -w / 2], [r * 0.5, -w / 2 + 0.012], [r, -w / 2], ...[-0.27, -0.26, -0.2, -0.19, 0.19, 0.2, 0.26, 0.27].map((q): [number, number] => [r, w * q]), [r, w / 2], [r * 0.5, w / 2 - 0.012], [0.001, w / 2]], far ? 6 : 14, (_a, e) => (e === 4 || e === 5 || e === 8 || e === 9 ? shade([0x9c4a2c, 0x5a7a3c, 0x3c5c8c][i % 3], i) : shade(REED[(i + seed) % 4], i + e + seed, 0.06)), 2); }); });
}
/** Trockenreihe: Stangen auf Böcken, Garben mit den Köpfen nach unten; Ursprung = Mitte, entlang X. */
function rack(k: Kits, n: number, at: V, ry: number, m: number, seed: number) {
  const { t, b } = k, W = m * 0.2, { mat, c } = stoneOf(k, n);
  b.within(frame(at, ry), () => {
    const legs = m > 9 ? [-1, 0, 1] : [-1, 1];
    for (const s of legs) for (const f of [-1, 1]) { t.log(v3(s * W, -0.12, f * 0.5), v3(s * W, 2.05, -f * 0.1), 0.055, 0.045, { mat: t.m.wood, tint: n === 3 && f > 0 ? new THREE.Color(B.RED) : peeled(seed + s * 3 + f), seed: seed + s * 3 + f, seg: 8, rings: 3 }); if (n > 2) b.slab(mat, s * W - 0.16, s * W + 0.16, -0.14, 0.16, f * 0.47 - 0.14, f * 0.47 + 0.14, c(seed + s + f), { bev: 0.03 }); }
    t.log(v3(-W - 0.25, 1.8, 0), v3(W + 0.25, 1.8, 0), 0.05, 0.045, { mat: t.m.wood, tint: peeled(seed + 9), seed: seed + 9, seg: 8, rings: 4 });
    for (let i = 0; i < m; i++) { const s = seed + 20 + i * 11; b.within(frame(v3(lerp(-W + 0.2, W - 0.2, i / (m - 1)), 1.86, (i % 2 ? 1 : -1) * 0.075), hash01(s) * 6, Math.PI + (hash01(s + 1) - 0.5) * 0.1), () => bundle(k, 1.3 + hash01(s + 2) * 0.14, 0.13, s)); }
  });
}
/** Hocke: Garben, oben aneinander gelehnt. */
function stook(k: Kits, at: V, m: number, h: number, seed: number) {
  for (let i = 0; i < m; i++) { const a = (i / m) * TAU + seed; k.b.within(frame(pol(a, 0.31, 0.01).add(at), a, -0.17), () => bundle(k, h * (0.95 + hash01(seed + i) * 0.1), 0.2, seed * 10 + i * 17)); }
  k.t.coil(at.clone().setY(h * 0.62), v3(0, 1, 0), 0.32, 2, 0.02, seed);
}
/** Schilfgürtel im flachen Wasser zu beiden Seiten des Kais, im rechten hat der Kahn eine Schneise. */
const BEDS = (n: number) => { const L = KAI[n - 2][0] / 2, E = RADIUS[n] + 1.2; return [{ s0: -E, s1: -L - 0.35, m: 330 + n * 40 }, { s0: L + 0.45, s1: E, m: 330 + n * 40 }]; };
const bedAt = (n: number, i: number) => { const q = BEDS(n)[i]; return onQuay((q.s0 + q.s1) / 2, -0.4).setY(-0.5); };
function reedBed(k: Kits, n: number, i: number) {
  const q = BEDS(n)[i], o = bedAt(n, i), L = KAI[n - 2][0] / 2;
  reeds(k.t, q.m, (j) => {
    const s = 51200 + i * 9000 + j * 3, u = hash01(s) * 2 - 1, x = lerp(q.s0, q.s1, (u + 1) / 2), z = lerp(n < 3 ? -1.8 : -2.3 - n * 0.12, 0.9, hash01(s + 1)) * (1 - 0.25 * u * u) + 0.3 * Math.sin(u * 5 + i);
    if (i && Math.abs(z - LANE) < 0.75 && x < L + 2.9) return null;
    const p = onQuay(x, z); return p.setY(bank(p.x, p.z) - 0.05).sub(o);
  }, 1.95 + n * 0.03, 51100 + i * 50, (p) => rootDepth(S, RADIUS[n], p.clone().add(o), 0.84));
}

// ── Ufer ────────────────────────────────────────────

function ground(k: Kits, n: number) {
  const { t, far } = k, R = RADIUS[n], rim = (a: number) => R - 0.4 + 0.12 * Math.sin(a * 4 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 391) - 0.5) * 0.45;
  riverBank(t, S, R, rim, 0, 0.84);
  for (let i = 0; i < (far ? 14 : 80); i++) {
    const s = 50000 + i * 4, side = i % 2 ? 1 : -1, p = onQuay(side * lerp(KAI[n - 2][0] / 2 + 0.2, R - 0.8, hash01(s)), 0.9 + Math.pow(hash01(s + 1), 1.5) * 2.4), r = (far ? 0.12 : 0.05) + Math.pow(hash01(s + 2), 3) * 0.2;
    if (Math.hypot(p.x, p.z) < R - 0.4) t.pebble(p.setY(bank(p.x, p.z) + r * 0.25), r * 1.3, r * 0.75, r, s);
  }
  dressYard(t, R, rim, 70, 70, (x, z) => S.dist(x, z) > 11 && Math.hypot(x, z) > R * 0.7 && Math.abs(x) > 1.4);
  if (n < 3) return;
  const r = 2.0 + n * 0.08, z0 = onQuay(0, KAI[n - 2][1]).z + 0.35;
  roundPlaza(k, n, MAT, 0.6, r, 4010 + n); way(k, n, -0.9, 0.9, MAT.z + r * 0.97, R - 0.8, 4020); way(k, n, -0.9, 0.9, z0, MAT.z - r * 0.97, 4040);
  if (n > 3) way(k, n, r * 0.97, HALL[n - 2].x - HALL[n - 2].o.d / 2 - 0.3, MAT.z - 0.6, MAT.z + 0.6, 4060);
}

/** Kai: Pfahlsteg aus Bohlen, danach Mauerwerk der Zeit mit Pollern, Treppe ins Wasser und Lampen. */
function quay(k: Kits, n: number) {
  const { b, t, x, a, far } = k, [L, D] = KAI[n - 2], { mat, c } = stoneOf(k, n), Y = DECK, X = L / 2, [dw] = DOCK[n - 2], free = -X + dw + 0.2;
  b.within(QUAY, () => {
    if (n === 2) {
      const m = far ? 3 : 6; for (let i = 0; i <= m; i++) for (const z of [0.12, D * 0.5, D - 0.12]) t.log(v3(lerp(-X + 0.1, X - 0.1, i / m), -1.5, z), v3(lerp(-X + 0.1, X - 0.1, i / m), Y + (z < 0.2 && i % 2 === 0 ? 0.55 : -0.06), z), 0.1, 0.09, { mat: t.m.wood, tint: peeled(4100 + i * 3 + z), seed: 4100 + i * 3 + z, seg: 9, rings: 4 });
      for (const z of [0.12, D * 0.5, D - 0.12]) b.block(x.m.wood, 0, Y - 0.13, z, L, 0.12, 0.14, shade(0xb88a5c, z), 'x', 0.05);
      const p = far ? 8 : 26; for (let i = 0; i < p; i++) b.block(x.m.wood, -X + ((i + 0.5) * L) / p, Y - 0.035, D / 2, L / p - 0.014, 0.07, D + 0.1 + (hash01(i) - 0.5) * 0.1, shade([0xdab583, 0xcfa06c, 0xe2c08e][i % 3], i, 0.08), 'z', 0.08);
      b.block(x.m.wood, 0, 0.08, D + 0.3, 2.2, 0.16, 0.42, shade(0xcfa06c, 3), 'x', 0.05);
    } else {
      // Mauer zum Wasser in Lagen, Decke aus Platten, Randsteine
      const rows = far ? 1 : 3; for (let j = 0; j < rows; j++) { const m = far ? 3 : Math.round(L / 0.95), h = 1.7 / rows, o = j % 2 ? 0.5 : 0; for (let i = -1; i < m; i++) { const x0 = Math.max(-X, -X + ((i + o) * L) / m), x1 = Math.min(X, -X + ((i + 1 + o) * L) / m); if (x1 - x0 < 0.05) continue; b.slab(mat, x0 + 0.004, x1 - 0.004, -1.5 + j * h, -1.5 + (j + 1) * h - 0.006, 0, 0.4, c(4120 + i * 3 + j * 7), { bev: 0.03 }); } }
      for (const s of [-1, 1]) b.slab(mat, s * X - (s > 0 ? 0.4 : 0), s * X + (s > 0 ? 0 : 0.4), -1.5, 0.19, 0.4, D - 0.02, c(s + 4), { bev: 0.02 });
      b.slab(mat, -X, X, -0.7, 0.19, D - 0.3, D, c(9), { bev: 0.02 });
      const nx = far ? 4 : Math.round(L / 0.85), nz = far ? 1 : Math.round((D - 0.4) / 0.8); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.slab(mat, -X + (i * L) / nx + 0.005, -X + ((i + 1) * L) / nx - 0.005, 0.1, Y - 0.004, lerp(0.42, D, j / nz) + 0.005, lerp(0.42, D, (j + 1) / nz) - 0.005, c(4160 + i * 5 + j * 3), { bev: 0.012 });
      const e = far ? 4 : Math.round(L / 1.1); for (let i = 0; i < e; i++) b.slab(mat, -X - 0.06 + (i * (L + 0.12)) / e + 0.004, -X - 0.06 + ((i + 1) * (L + 0.12)) / e - 0.004, 0.2, Y + 0.05, -0.08, 0.42, n === 3 ? shade(i % 2 ? B.RED : B.CREAM, i, 0.04) : c(4200 + i), { bev: 0.03, under: true });
      if (n > 3) b.band(a.m.paint, v3(-X, -0.12, -0.006), v3(X, -0.12, -0.006), v3(X, 0.16, -0.006), v3(-X, 0.16, -0.006), n === 4 ? A.BAND.meander : A.BAND.leaf, L / 0.32);
      b.slab(mat, -1.3, 1.3, -0.2, 0.16, D, D + 0.42, c(11), { bev: 0.03 });
      // Treppe ins Wasser am rechten Ende
      for (let i = 0; i < 3; i++) b.slab(mat, X + 0.36 * i + (i ? 0 : 0.004), X + 0.36 * (i + 1), -1.4, 0.16 - i * 0.18, 0.5, 1.7, c(12 + i), { bev: 0.02 });
    }
    // Poller mit Tau
    const m = Math.max(2, Math.round((X - free) / 2.1));
    for (let i = 0; i <= m; i++) {
      const px = lerp(free + 0.25, X - 0.25, i / m); if (n < 3 || Math.abs(px - CRANE(n).x) < 0.5) continue;
      b.within(frame(v3(px, Y + 0.04, 0.17)), () => { b.lathe(n === 3 ? x.m.wood : mat, [[0.14, 0], [0.12, 0.34], [0.17, 0.4], [0.17, 0.5], [0.001, 0.54]], far ? 5 : 12, (_q, j) => (n === 3 ? new THREE.Color(j > 1 ? B.CREAM : B.RED) : n === 6 && j > 1 ? tone(REN_GOLD) : c(i)), 1); if (!far && i % 2) t.coil(v3(0, 0.12, 0), v3(0, 1, 0), 0.145, 3, 0.02, 4230 + i); });
    }
    // Garben und Mattenrollen warten auf dem Kai
    const [cx, cz] = [CRANE(n).x, CRANE(n).z]; stack(k, v3(cx + REACH * Math.sin(DROP), Y, cz + REACH * Math.cos(DROP)), 0.1, n < 4 ? 2 : 3, 4240);
    if (n > 2) for (let i = 0; i < (n < 5 ? 1 : 2); i++) rolls(k, v3(i ? cx - 2.0 : free + 0.7, Y, D - 0.6), 1.0, n < 6 ? 2 : 3, 4270 + i * 9);
    ropeCoil(t, v3(cx + 0.95, Y + 0.01, 0.8), 0.22, 3, 4290);
  });
}

/** Bootshaus: offene Halle über dem Wasser, vor dem linken Teil des Kais; die Boote liegen sichtbar darunter. */
const DOCK_AT = (n: number) => v3(-KAI[n - 2][0] / 2 + DOCK[n - 2][0] / 2 + 0.05, 0, -DOCK[n - 2][1] / 2 - 0.12);
function dock(k: Kits, n: number) {
  const { b, t, x, a, M, far } = k, [W, L] = DOCK[n - 2], X = W / 2, Z = L / 2, m = a.m;
  b.within(QUAY, () => b.within(frame(DOCK_AT(n)), () => {
    if (n === 2) {
      const H = 2.15, top = 3.75, hx = X + 0.42;
      for (const s of [-1, 1]) for (const z of [-Z + 0.15, 0, Z - 0.15]) t.log(v3(s * X, -1.5, z), v3(s * X, H, z), 0.1, 0.09, { mat: t.m.wood, tint: peeled(4300 + z * 3 + s), seed: 4300 + z * 3 + s, seg: 10, rings: 5 });
      for (const s of [-1, 1]) t.log(v3(s * X, H, -Z - 0.25), v3(s * X, H, Z + 0.25), 0.09, 0.08, { mat: t.m.wood, tint: peeled(4310 + s), seed: 4310 + s, seg: 9 });
      for (const z of [-Z + 0.15, 0, Z - 0.15]) { t.log(v3(-X - 0.15, H, z), v3(X + 0.15, H, z), 0.07, 0.065, { mat: t.m.wood, tint: peeled(4315 + z), seed: 4315 + z, seg: 8 }); for (const s of [-1, 1]) t.log(v3(s * hx, H - 0.28, z), v3(-s * 0.18, top + 0.12, z), 0.055, 0.05, { mat: t.m.wood, tint: peeled(4320 + z + s), seed: 4320 + z + s, seg: 7 }); }
      b.within(frame(v3(0, 0, 0), Math.PI / 2), () => { const Xr = Z + 0.3, run = Math.hypot(hx, top - H + 0.25); for (const s of [1, -1]) { thatch(x, (u, q) => v3(s > 0 ? -Xr + u : Xr - u, lerp(H - 0.25, top, q) - 0.08 * Math.sin(q * Math.PI), s * hx * (1 - q)), { S: Xr * 2, closed: false, courses: 5, run, thick: 0.2, seed: 4330 + s, density: 0.12, cell: 0.42 }); const e = [v3(Xr, H - 0.3, s * hx), v3(-Xr, H - 0.3, s * hx), v3(-Xr, top - 0.06, 0), v3(Xr, top - 0.06, 0)]; b.quad(x.m.straw, ...((s > 0 ? e : [e[1], e[0], e[3], e[2]]) as [V, V, V, V]), shade(0xb98f4e, 2), 1.4); } ridgeRoll(x, (q) => v3(lerp(-Xr - 0.05, Xr + 0.05, q), top + 0.1, 0), v3(0, 0, 1), 0.18, far ? 3 : 5, 4340); });
      return;
    }
    if (n === 3) {
      const H = 2.75, bz = a.bronze; for (const s of [-1, 1]) for (const [i, z] of [-Z + 0.25, 0, Z - 0.25].entries()) { b.slab(k.x.m.stone, s * X - 0.28, s * X + 0.28, -1.5, 0.12, z - 0.28, z + 0.28, stoneOf(k, 3).c(i + s), { bev: 0.03 }); B.column(b, bz, s * X, z, 0.12, H, 0.86, 4350 + i * 3 + s); }
      const w = W + 0.7, l = L + 0.3; b.block(bz.wood, 0, H + 0.1, 0, w, 0.2, l, shade(B.WOOD, 4), 'z', 0.04); b.block(bz.plaster, 0, H + 0.5, 0, w - 0.05, 0.62, l - 0.05, new THREE.Color(B.PLASTER), 'z', 0);
      for (let f = 0; f < 4; f++) b.within(frame(v3(0, 0, 0), (f * Math.PI) / 2), () => { const [ww, d] = f % 2 ? [l, w] : [w, l]; b.within(frame(v3(0, H + 0.2, d / 2)), () => B.entablature(b, bz, ww, 4360 + f, false)); if (f % 2 === 0 || !far) for (const e of f % 2 ? [-0.6, 0.6] : [0]) B.horns(b, bz, v3(e * (ww / 2), H + 0.8, d / 2 - 0.12), f % 2 ? 0.55 : 0.95); });
      b.block(bz.plaster, 0, H + 0.83, 0, w - 0.5, 0.05, l - 0.5, new THREE.Color(B.CLAY_ROOF), 'z', 0); return;
    }
    if (n === 4) {
      const H = 3.1; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = lerp(-Z + 0.3, Z - 0.3, i / 3); b.slab(m.marble, s * X - 0.3, s * X + 0.3, -1.5, 0.12, z - 0.3, z + 0.3, A.marble(i + s), { bev: 0.03 }); A.column(b, m, s * X, z, 0.12, H, 0.22, 4370 + i * 3 + s, 12); }
      const top = crown(b, m, { x: 0, z: 0, hx: X + 0.3, hz: Z, y: H + 0.12, k: 0.6, axesX: axes(X + 0.2, 3), axesZ: axes(Z - 0.1, far ? 2 : 3), slope: 0.42, seed: 4380, tile: far ? 1 : 0.75 });
      b.within(frame(v3(0, top - 0.02, Z - 0.1)), () => b.blob(far ? m.wood : m.gold, v3(0, 0.1, 0), 0.1, 0.1, 0.1, new THREE.Color(A.GOLD), 1)); return;
    }
    // Wände aus Spitzbögen (5) oder Rundbögen (6), innen und außen gemauert; der Sockel steht im Wasser
    const y0 = -0.6, H = n === 5 ? 3.3 : 3.5, T = 0.42, side = 3, q: Box = { x0: -X, x1: X, z0: -Z, z1: Z }, aw = (n === 5 ? W - 1.0 : (W - 1.1) / 2);
    const gaps = (w: number, end: boolean): Array<[number, number]> => (end ? (n === 5 ? [[0, aw]] : [[-W / 4 + 0.08, aw], [W / 4 - 0.08, aw]]) : range(0, side - 1, side - 1).map((i) => [-w / 2 + ((i + 0.5) * w) / side, (w / side) * 0.68] as [number, number]));
    for (const f of ['front', 'back', 'left', 'right'] as const) {
      const end = f === 'front' || f === 'back';
      for (const inner of [false, true]) onFace(b, inner ? { x0: -X + T, x1: X - T, z0: -Z + T, z1: Z - T } : q, f, y0, (w) => {
        const g = gaps(end ? W : L, end);
        b.within(frame(v3(0, 0, 0), inner ? Math.PI : 0), () => { if (n === 5) wall(M, w, H, g.map(([px, gw]): Gap => ({ x: px, y: 0.02, w: gw, h: Math.min(H - 0.35, 1.7 + gw * 0.866), arch: 'point', kind: 'open', T: T / 2 })), 4400 + (inner ? 9 : 0)); else facade(k.S, w, H, g.map(([px, gw]): Bay => ({ x: px, y: 0.02, w: gw, h: Math.min(H - 0.4, 2.0 + gw / 2), kind: 'open', T: T / 2 })), 4400 + (inner ? 9 : 0), { mat: 'stone', tint: 0xf4deb0 }); });
      });
      if (n === 6) onFace(b, q, f, y0 + H, (w) => starCornice(k.S, w, 0, 4420, { corner: 0.28 }));
    }
    const mat = stoneOf(k, n); for (const s of [-1, 1]) for (const e of [-1, 1]) b.slab(mat.mat, s * X - 0.34, s * X + 0.34, -1.5, y0 + 0.75, e * Z - 0.34, e * Z + 0.34, mat.c(s + e * 3), { bev: 0.04 });
    const top = y0 + H; if (n === 6) { hipRoof(k.S, q, top + CORNICE_H + 0.02, 1.25, 4430, 0.26, 1.45); return; }
    const rise = X * 1.05; for (const s of [-1, 1]) b.within(frame(v3(0, top, s * Z), s > 0 ? 0 : Math.PI), () => steppedGable(M, X, rise, 5, 4440 + s, 0.4, true));
    b.within(frame(v3(0, 0, 0), Math.PI / 2), () => gableRoof(M, { L: Z - 0.38, d: X, y: top + 0.02, rise, over: 0.26, seed: 4450, w: 0.32, e: 0.36 }));
  }));
}

// ── Boote und Kran ──────────────────────────────────

/** Kahn: Einbaum, ab Stufe 3 größer und bemalt, mit hochgezogenem Steven. Länge entlang Z. */
const HULL = (n: number): [number, number] => [1.55 + n * 0.08, 0.42 + n * 0.02];
function boat(k: Kits, n: number, i: number) {
  const { b, t, x, far } = k, [L, W] = HULL(n), col = [[0xc4512c, 0x3c5c8c, 0x5a7a3c], [B.RED, B.BLUE, B.OCHRE], [A.RED, A.BLUE, 0x4f7f46], [0x8a4a34, 0x3f7a45, 0x3c5c8c], [REN_BLUE, 0xb5392f, 0x3f7a45]][n - 2][i % 3];
  dugout(t, L, W);
  for (const s of [-1, 1]) t.tube(x.m.wood, range(-0.86, 0.86, far ? 4 : 12).map((q) => v3(s * (W * Math.pow(1 - Math.pow(Math.abs(q), 3.2), 0.55) + 0.012), 0.33 + 0.16 * Math.pow(Math.abs(q), 3), q * L)), 0.035, v3(0, 1, 0), new THREE.Color(col), { sides: far ? 3 : 6 });
  if (n > 2) for (const e of [-1, 1]) { t.tube(x.m.wood, [v3(0, 0.34, e * L * 0.95), v3(0, 0.62, e * (L + 0.08)), v3(0, 0.9 + n * 0.03, e * (L - 0.02))], (q) => 0.07 - 0.035 * q, v3(1, 0, 0), new THREE.Color(col), { sides: far ? 4 : 8 }); b.blob(n > 3 && !far ? k.a.m.gold : x.m.wood, v3(0, 0.95 + n * 0.03, e * (L - 0.03)), 0.065, 0.065, 0.065, new THREE.Color(n > 3 ? A.GOLD : B.CREAM), 1, 1, 0, far ? 5 : 10, far ? 3 : 7); }
  t.log(v3(W * 0.55, 0.42, -L * 0.7), v3(W * 0.6, 0.43, L * 0.35), 0.022, 0.02, { mat: t.m.wood, tint: peeled(51040), seed: 51040, seg: 7, rings: 3 }); b.blob(x.m.wood, v3(W * 0.61, 0.43, L * 0.35 + 0.22), 0.08, 0.016, 0.24, shade(0xe6b67c, 3), 2, 0.8, 0, far ? 5 : 10, far ? 3 : 6);
}
const load = (k: Kits) => { for (const [i, [px, y, z]] of [[-0.18, 0.27, -0.65], [0.18, 0.27, -0.6], [0, 0.5, -0.62]].entries()) lying(k, v3(px, y, z), 0.05 * (i - 1), 1.3, 0.16, 51010 + i * 11); };
/** Boote im Bootshaus: eins mehr je zwei Stufen, das größte Haus hat zwei Liegeplätze nebeneinander. */
const MOORED = (n: number): V[] => { const D = DOCK_AT(n), [W] = DOCK[n - 2]; return n < 6 ? [D.clone().add(v3(0, 0, 0.1))] : [-1, 1].map((s) => D.clone().add(v3(s * W * 0.235, 0, 0.1))); };

/** Ablauf: Kran hebt die Garbe aus dem Kahn auf den Kai, der leere Kahn fährt ins Schilf, wird beladen und kommt zurück. */
const TIME = 44, DROP = 0.5;
const at = (t: number) => ((t % TIME) + TIME) % TIME, ease = (q: number, a: number, e: number) => smoothstep(q, a, e);
const away = (q: number) => ease(q, 13, 21) - ease(q, 32, 41);
const cargo = (q: number) => (q < 13 ? 1 - ease(q, 2.4, 3.0) : ease(q, 22, 30));
/** Drehung des Auslegers (π = über dem Wasser), Länge des Seils, Garbe am Haken. */
const swing = (q: number) => lerp(Math.PI, DROP, ease(q, 4.6, 8.0) - ease(q, 11.2, 14.5));
const cable = (q: number) => 0.75 + 1.35 * (ease(q, 0.4, 2.2) - ease(q, 3.0, 4.6)) + 0.72 * (ease(q, 8, 9.6) - ease(q, 10.2, 11.2));
const hooked = (q: number) => ease(q, 2.4, 3.0) - ease(q, 9.6, 10.2);
function crane(k: Kits, n: number) {
  const { b, t } = k; b.within(QUAY, () => b.within(frame(CRANE(n)), () => {
    if (n > 2) plinth(k, n, 0.72, 0.24, 4500);
    t.log(v3(0, n > 2 ? 0.2 : -0.1, 0), v3(0, BOOM + 0.1, 0), 0.12, 0.1, { mat: t.m.wood, tint: n === 3 ? new THREE.Color(B.RED) : peeled(4501), seed: 4501, seg: 12, rings: 5 });
  }));
}
const jib = ({ b, t, x, far }: Kits, n: number) => {
  t.log(v3(0, 0.12, -0.85), v3(0, 0.12, REACH + 0.12), 0.075, 0.055, { mat: t.m.wood, tint: peeled(4510), seed: 4510, seg: 10, rings: 4 }); t.log(v3(0, -0.9, 0.08), v3(0, 0.08, 1.15), 0.045, 0.04, { mat: t.m.wood, tint: peeled(4511), seed: 4511, seg: 8, rings: 3 });
  t.coil(v3(0, 0.02, 0), v3(0, 1, 0), 0.13, 3, 0.022, 4512); b.within(frame(v3(0, 0.0, REACH), 0, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)), () => b.lathe(x.m.wood, [[0.001, -0.05], [0.12, -0.05], [0.09, 0], [0.12, 0.05], [0.001, 0.05]], far ? 6 : 14, (q) => shade(0x8c6542, Math.floor(q * 2))));
  // Gegengewicht aus Stein
  b.blob(x.m.stone, v3(0, 0.0, -0.8), 0.2, 0.22, 0.2, stoneOf({ x } as Kits, 2).c(n), 3, 0.9, 0.03, far ? 6 : 12, far ? 4 : 8);
};
const moving = (n: number): StageSpec['moving'] => {
  const C = CRANE(n), top = C.clone().setY(DECK + BOOM), out = KAI[n - 2][0] / 2 + 1.15, berth = onQuay(BERTH(n), LANE, WATER_Y), tip = onQuay(top.x, top.z, top.y), P = new THREE.Vector3();
  const hook = (q: number, down: number) => { const a = swing(q); return P.set(C.x + REACH * Math.sin(a), DECK + BOOM - down, C.z + REACH * Math.cos(a)).applyMatrix4(QUAY).sub(tip); };
  const sail = (o: THREE.Object3D, t: number) => { const q = at(t); onQuayInto(P, lerp(BERTH(n), out, away(q)), LANE); P.sub(berth); o.position.set(P.x, 0.02 * Math.sin(t * 1.3), P.z); o.rotation.set(0.014 * Math.sin(t * 1.1 + 1), HEAD + Math.PI / 2 + 0.03 * Math.sin(t * 0.5), 0.035 * Math.sin(t * 1.6)); };
  return [
    { name: 'kahn', at: berth, ry: 0, build: (k) => boat(k, n, 0), move: sail },
    { name: 'ladung', at: berth, ry: 0, build: load, move: (o, t) => { sail(o, t); const c = cargo(at(t)); o.scale.setScalar(lerp(0.45, 1, c)); o.position.y -= 0.22 * (1 - c); } },
    { name: 'ausleger', at: tip, ry: 0, build: (k) => jib(k, n), move: (o, t) => { o.rotation.y = HEAD + Math.PI + swing(at(t)); } },
    { name: 'kranseil', at: tip, ry: 0, build: ({ t, far }) => t.tube(t.m.rope, [v3(0, 0, 0), v3(0, -1, 0)], 0.016, v3(0, 0, 1), shade(ROPE, 1), { sides: far ? 3 : 5 }), move: (o, t) => { const q = at(t); o.position.copy(hook(q, 0)); o.scale.set(1, cable(q), 1); } },
    { name: 'garbe', at: tip, ry: 0, build: (k) => { k.b.within(frame(v3(0, -0.32, -0.65)), () => lying(k, v3(0, 0, 0), 0, 1.3, 0.2, 4520)); for (const s of [-1, 1]) k.t.tube(k.t.m.rope, [v3(0, 0, 0), v3(0, -0.2, s * 0.3)], 0.013, v3(1, 0, 0), shade(ROPE, 2), { sides: k.far ? 3 : 4 }); }, move: (o, t) => { const q = at(t), c = hooked(q); o.position.copy(hook(q, cable(q) - 0.02)); o.scale.setScalar(Math.max(0.12, c)); o.visible = c > 0.02; o.rotation.y = HEAD + swing(q) + 0.12 * Math.sin(t * 0.9) * c + Math.PI / 2; } },
    ...MOORED(n).map((p, i) => ({ name: `boot${i}`, at: onQuay(p.x, p.z, WATER_Y), ry: 0, build: (k: Kits) => boat(k, n, i + 1), move: (o: THREE.Object3D, t: number) => { o.position.y = 0.02 * Math.sin(t * 1.2 + i * 2 + 1); o.rotation.set(0.014 * Math.sin(t + i), HEAD + Math.PI + 0.02 * Math.sin(t * 0.6 + i), 0.035 * Math.sin(t * 1.4 + i)); } })),
    ...[0, 1].map((i) => ({ name: `schilf${i}`, at: bedAt(n, i), ry: 0, build: (k: Kits) => reedBed(k, n, i), move: (o: THREE.Object3D, t: number) => { sway(o, 0.024 * Math.sin(t * 0.9 + i * 2) + 0.01 * Math.sin(t * 2.7), 0.02 * Math.sin(t * 1.15 + i)); } })),
  ];
};
const onQuayInto = (p: THREE.Vector3, x: number, z: number) => p.set(x, 0, z).applyMatrix4(QUAY);

// ── Hof ─────────────────────────────────────────────

/** Schilfhalle rechts: je Achse Mattenrollen, Garben oder Körbe; steht auf einem Fundament, weil das Gelände zum Fluss fällt. */
function hall(k: Kits, n: number) {
  const { x: px, z, o } = HALL[n - 2], { b, t } = k, { mat, c } = stoneOf(k, n), bw = o.w / o.bays, y = FLOOR[n], zb = o.d / 2 - o.porch!;
  b.within(frame(v3(px, 0, z), TURN), () => {
    b.slab(mat, -o.w / 2 - 0.2, o.w / 2 + 0.2, -0.9, 0.05, -o.d / 2 - 0.2, o.d / 2 + 0.2, c(4), { bev: 0.03 });
    house(k, n, o);
    for (let i = 0; i < o.bays; i++) {
      const cx = -o.w / 2 + (i + 0.5) * bw, s = 4600 + i * 37;
      if (i % 3 === 0) { rolls(k, v3(cx, y, zb + 0.6), bw * 0.72, 3, s); if (n > 3) rolls(k, v3(cx, y, zb + 1.5), bw * 0.72, 2, s + 9); }
      else if (i % 3 === 1) stack(k, v3(cx, y, zb + 0.95), 0, 3, s);
      else { for (const [j, q] of [-0.3, 0, 0.3].entries()) b.within(frame(v3(cx + q * bw, y, zb + 0.35), hash01(s + j) * 6, 0.05), () => bundle(k, 1.55, 0.17, s + j * 9)); b.within(frame(v3(cx, y, zb + 1.1)), () => { basket(t, 0.28, 0.36, s, false, 0xe4c578, false); b.within(frame(v3(0, 0.05, 0), 0, 0.08), () => sheaf(t, 0.8, 0.13, s + 30, { heads: 5, blades: 20, ties: [0.6], lean: true })); }); }
    }
  });
}
/** Halb geflochtene Matte auf dem runden Platz, mit jeder Stufe größer und reicher gemustert; dazu Sitz, Schnittholz, Sichel. */
function weaving(k: Kits, n: number) {
  const { b, t, x, far } = k, W = 0.72 + n * 0.09, D = 1.0 + n * 0.1, cols = far ? 2 : 26, rows = far ? 6 : 36, dye = [0, 0, 0x9c4a2c, 0xa83a2c, 0x2f5f9c, 0x3f7a45, 0x2f55a0][n], y = n > 2 ? 0.075 : 0.05;
  b.within(frame(MAT.clone().setY(y), 0.12), () => {
    b.grid(x.m.straw, range(-W, W, cols), range(-D, D * 0.6, rows), (px, pz) => { const i = Math.round(((px + W) / (2 * W)) * cols), j = Math.round(((pz + D) / (D * 1.6)) * rows), o = (Math.floor(i / 2) + Math.floor(j / 2)) % 2, band = far ? j === 1 || j === 4 : j % 12 < 2, zig = !far && n > 2 && Math.abs(((i + j) % 12) - 6) < 1 && j % 12 > 3, rim = !far && n > 3 && (i < 2 || i > cols - 2); return { p: v3(px, far ? 0 : o * 0.014, pz), uv: o ? [px * 2, pz * 2] : [pz * 2, px * 2], c: shade(band || zig || rim ? dye : REED[(o * 2 + Math.floor(i / 2)) % 4], Math.floor(i / 2) + Math.floor(j / 2) * 7, 0.09), s: far ? 1 : 0.78 + o * 0.26 }; }, { flip: true });
    for (let i = 0; i < (far ? 5 : 32); i++) { const px = lerp(-W + 0.03, W - 0.03, i / (far ? 4 : 31)); t.blade(x.m.straw, v3(px, 0.012, D * 0.58), v3((hash01(i) - 0.5) * 0.16, 0.05, 1).normalize(), 0.4 + hash01(i + 4) * 0.25, far ? 0.16 : 0.032, v3(0, 1, 0), shade(REED[i % 4], i, 0.12), 0.95, 1.05); }
  });
  const px = MAT.x - W - 0.62; if (n < 4) seat(t, v3(px, 0, MAT.z + 0.1), Math.PI / 2, 1.2, 0.18, 52300); else { const { mat, c } = stoneOf(k, n); for (const e of [-0.4, 0.4]) b.slab(mat, px - 0.16, px + 0.16, 0, 0.36, MAT.z + 0.1 + e - 0.09, MAT.z + 0.1 + e + 0.09, c(e * 9), { bev: 0.02 }); b.slab(mat, px - 0.22, px + 0.22, 0.36, 0.46, MAT.z - 0.55, MAT.z + 0.75, c(3), { bev: 0.03, under: true }); }
  stack(k, v3(MAT.x + W + 0.55, n > 2 ? 0.06 : 0.02, MAT.z - 0.1), 0.15, 2, 52320);
}
function yardOf(k: Kits, n: number) {
  const { b } = k, R = RADIUS[n], m = [6, 7, 8, 9, 10][n - 2], rows = [2, 3, 3, 4, 4][n - 2], x0 = -(2.55 + m * 0.2 + (n - 2) * 0.16);
  for (let i = 0; i < rows; i++) rack(k, n, v3(x0, 0, -1.0 + i * 1.62), 0, i === rows - 1 && n > 3 ? m - 2 : m, 52500 + i * 200);
  const spots: Array<[number, number]> = [[-0.62, 0.62], [-0.46, 0.76], [0.5, 0.78], [-0.3, 0.86], [0.36, 0.88], [-0.78, 0.34]]; spots.slice(0, n < 6 ? n : 5).forEach(([px, pz], i) => stook(k, v3(px * R, 0, pz * R), i % 2 ? 3 : 4, 1.65 + (i % 3) * 0.12, 5 + i * 4));
  // Leiterwagen, beladen mit Garben, ab Stufe 4
  if (n > 3) b.within(frame(v3(0.44 * R, 0, 0.66 * R + (n === 4 ? 0.1 : 0)), -1.2), () => { hayWagon(k.H, 4700, 0.9); for (const [i, p] of WHEELS.entries()) b.within(frame(p), () => wagonWheel(k.H, 4710 + i)); for (const e of [-0.62, 0.62]) stack(k, v3(0, WAGON.bed, e), 0, 3, e < 0 ? 4720 : 4730, 1.15); });
  for (const [i, p] of LAMPS(n).entries()) light(k, n, p, 4800 + i * 5);
  const h = [0, 0, 2.3, 2.4, 2.6, 2.8, 2.9][n]; for (const [i, p] of PIERS(n).entries()) { pier(k, n, p, h, 0.5 + n * 0.04, 4810 + i * 9, true); b.within(frame(p.clone().setY(h - 0.02)), () => { for (let q = 0; q < 3; q++) b.within(frame(pol(q * 2.1, 0.1, 0), q * 2.1, 0.12), () => bundle(k, 1.1 + n * 0.05, 0.15, 4830 + q * 9 + i)); }); }
}

const build = (n: number) => (k: Kits) => { ground(k, n); quay(k, n); dock(k, n); crane(k, n); hall(k, n); weaving(k, n); yardOf(k, n); };
const flags = (n: number, colors: [number, number]) => [-1, 1].map((s, i) => ({ at: onQuay(s * (KAI[n - 2][0] / 2 - 0.35), s > 0 ? 0.8 : KAI[n - 2][1] - 0.35, DECK), top: 3.4 + n * 0.3, len: 1.3, h: 0.6, dir: -1 as const, color: colors[i] }));
const spots = (n: number) => { const R = RADIUS[n] - 0.4, C = CRANE(n), p = onQuay(C.x - 0.71, C.z + 0.58), s = onQuay(C.x - 1.15, KAI[n - 2][1] + 0.6), side = 1.72 + n * 0.09; return [
  { at: [0.1, MAT.z + 1.55 + n * 0.05] as [number, number], face: Math.PI, job: 'flicht die Matte', path: [[0, R], [0.1, MAT.z + 1.55 + n * 0.05]] as Array<[number, number]> },
  { at: [p.x, p.z] as [number, number], y: DECK, face: Math.PI, job: 'dreht den Kran', path: [[0, R], [0, 5.4], [side + 0.5, 4.2], [side + 0.5, 1.2], [s.x, s.z], [p.x, p.z]] as Array<[number, number]> },
]; };
const stage = (n: number, colors: [number, number]): StageSpec => ({ key: `schilfsammler-${n}`, distance: 66 + n * 5, build: build(n), moving: moving(n), work: spots(n), flags: flags(n, colors), fires: LAMPS(n).map((p) => lightFire(n, p)) });
export const SCHILFSAMMLER_STUFEN: Stages = { 2: stage(2, [0x6f8f4a, 0xc4512c]), 3: stage(3, [B.RED, B.BLUE]), 4: stage(4, [A.BLUE, A.RED]), 5: stage(5, [0x3f7a45, 0xb5392f]), 6: stage(6, [REN_BLUE, 0xb5392f]) };
