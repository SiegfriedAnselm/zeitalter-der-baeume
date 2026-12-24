// Fischer, Ausbaustufen 2–5 (r_fish). Immer dasselbe Bild: hinten der echte Fluss mit Kai, Bootssteg und Booten, links die Fischhalle, rechts trocknen Fische und Netze.
// Geschlossener Ablauf am Kai: Das Senknetz liegt im Fluss, wird voller Fische gehoben, schwenkt über das Becken, taucht ein und gibt sie frei; leer schwenkt es zurück. Im Becken schwimmen die Fische,
// Quellwasser hält es frisch und läuft über eine Rinne in den Fluss zurück. Mit jeder Stufe wachsen Kai, Halle, Netz, Becken und die Zahl der Boote, Fische und Gestelle:
// 2 bemalter Kai der Bronzezeit, 3 Marmor, 4 Bruchstein, 5 Renaissance. Meter, Vorderseite +Z zur Stadt; das Modell hat kein eigenes Wasser im Fluss.
import * as THREE from 'three';
import * as A from './antike';
import { pool, spout } from './antikhof';
import * as B from './bronze';
import { fishTrap, net } from './fasern';
import { catchBasket, TROUT } from './fischer';
import { cycle, poolMaterial, pour, slide, stream, waterMaterial } from './fliessen';
import { FLOOR, house, light, lightFire, pier, roundPlaza, way, type House } from './haus-stufen';
import { boat, HULL } from './kahn';
import { hash01 } from './kit';
import { stoneOf } from './krieger-stufen';
import { arcStones } from './kultur';
import { ropeCoil } from './lager';
import { wheelOf } from './lager-stufen';
import { paintOf, style } from './land-stufen';
import { reeds } from './natur';
import { BLUE as REN_BLUE } from './renaissance';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { reachOf, bankOf, riverBank, rootDepth, shoreOf, sway, WATER_Y } from './ufer';
import { dressYard, fish, peeled, ROPE } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

/** Der Platz liegt 1,7 m dichter am Wasser als der Schilfsammler. */
const SHIFT = 1.7, S = shoreOf('r_fish'), { bank } = bankOf(S, SHIFT), HEAD = Math.atan2(S.toRiver.x, S.toRiver.z);
type Tones = [number, number, number];
const KINDS: Tones[] = [TROUT, [0x8fa3a6, 0xf6f0e0, 0xbfc7c0], [0x8a8a58, 0xf2dfae, 0xd9763c]];
/** Radius an Land; der Platz auf der Karte wächst mit (`grow` in `src/data/map.ts`). */
const RADIUS = [0, 0, 5.55, 6.65, 7.75, 8.85];
/** Kai: Länge am Ufer, Tiefe, Verschiebung nach rechts, Länge des Stegs. System `quayOf`: X am Ufer entlang nach rechts, +Z zum Land, Ursprung = Vorderkante des Kais. */
const KAI = [{ L: 6.8, D: 2.75, off: 0.7, J: 3.0 }, { L: 8.2, D: 2.95, off: 0.9, J: 3.5 }, { L: 9.6, D: 3.2, off: 1.1, J: 4.0 }, { L: 11.0, D: 3.45, off: 1.3, J: 4.5 }];
const FRONT = 4.4, DECK = 0.32, kai = (T: number) => KAI[T - 2], quayOf = (T: number) => frame(S.at(FRONT, kai(T).off), HEAD + Math.PI), onQuay = (T: number, x: number, z: number, y = 0) => v3(x, y, z).applyMatrix4(quayOf(T));
interface Place { x: number; z: number; o: House }
const HALL: Place[] = [
  { x: -3.05, z: 1.55, o: { w: 3.8, d: 2.4, H: 3.1, up: 1.5, bays: 3, porch: 1.9, seed: 13100, blind: true } },
  { x: -3.65, z: 1.65, o: { w: 4.9, d: 2.7, H: 3.9, rise: 1.0, bays: 4, porch: 2.1, seed: 13200, blind: true } },
  { x: -4.3, z: 1.8, o: { w: 5.8, d: 3.0, H: 3.2, up: 2.0, bays: 4, porch: 2.4, seed: 13300, blind: true } },
  { x: -4.95, z: 1.95, o: { w: 6.7, d: 3.3, H: 3.3, up: 2.5, bays: 4, porch: 2.6, seed: 13400, blind: true } },
];
const TURN = 1.15, PLAZA = (T: number) => v3(0.35, 0, 1.35 + T * 0.3);
const PIERS = (T: number) => [-1, 1].map((s) => v3(s * 1.55, 0, RADIUS[T] - 0.75)), LAMPS = (T: number) => [v3(-1.35, 0, RADIUS[T] - 2.1), v3(1.35, 0, RADIUS[T] - 2.1)];

// ── Senknetz und Becken ─────────────────────────────

/** Mast, Reichweite des Auslegers, Höhe der Spitze über dem Kai, halbe Breite des Netzes, Becken; alles im System des Kais. */
export const NET = (T: number) => { const { L } = kai(T), i = T - 2, x = L / 2 - 1.65, reach = 2.6 + i * 0.2, a = -1.2, half = 0.85 + i * 0.1; return { C: v3(x, DECK, 0.5), reach, top: 3.15 + i * 0.2, half, bow: 1.15 + i * 0.05, sag: 0.42 + i * 0.03, a, r: 0.92 + i * 0.11, basin: v3(x + reach * Math.sin(a), DECK, 0.5 + reach * Math.cos(a)) }; };
const RIM = 0.72, LEVEL = 0.58, TIME = 48;
const ease = smoothstep;
/** Drehung des Auslegers (π = über dem Fluss), Länge des Seils bis zum Scheitel des Netzes, Fische frei. */
const swing = (T: number, q: number) => lerp(Math.PI, TAU + NET(T).a, ease(q, 13.4, 18) - ease(q, 25, 29.6));
const UP = 0.14;
const cable = (T: number, q: number) => { const { top, bow, sag } = NET(T), down = DECK + top - bow - (WATER_Y - 0.28), dip = top - bow - sag - LEVEL + 0.1; return UP + (down - UP) * (1 - ease(q, 9, 13) + ease(q, 30, 34)) + (dip - UP) * (ease(q, 18.4, 20.4) - ease(q, 22.6, 24.6)); };
const freed = (q: number) => ease(q, 20.6, 22.2);

/** Becken voller lebender Fische, gespeist aus einem Quellpfeiler; Überlauf als Rinne bis über die Kaikante. */
function basin(k: Kits, T: number) {
  const n = style(T), { b, far } = k, { mat, c } = stoneOf(k, n), { basin: P, r } = NET(T), wet = new THREE.Color(0x86a6a6);
  b.within(frame(P), () => {
    for (let j = 0; j < 2; j++) arcStones(b, mat, { r0: r, r1: r + 0.2, y0: j * 0.3, y1: (j + 1) * 0.3, a0: 0, a1: TAU }, 0.36, (i) => (n === 3 && j ? shade(0xf6e2bc, i, 0.05) : c(i + j * 5)), 13500 + j * 9, { outer: true, inner: !!j, bev: 0.025 });
    // Kranz, vorn zum Fluss die Lücke für den Überlauf
    const g = 0.16 / r; arcStones(b, mat, { r0: r - 0.04, r1: r + 0.27, y0: 0.6, y1: RIM, a0: Math.PI + g, a1: TAU + Math.PI - g }, 0.42, (i) => (n === 3 ? shade(i % 2 ? B.RED : B.CREAM, i, 0.04) : n === 4 && i % 3 === 0 ? shade(0x5f87a8, i, 0.05) : c(i + 9)), 13540, { outer: true, inner: true, bev: 0.03 });
    b.lathe(mat, [[r + 0.01, 0.02], [0.001, 0.02]], far ? 8 : 26, () => wet);
    // Rinne aus Stein bis über die Kante des Kais
    const z0 = -r - 0.02, z1 = -P.z - 0.34; b.slab(mat, -0.2, 0.2, 0.36, 0.5, z1, z0, c(3), { bev: 0.02, under: true }); for (const s of [-1, 1]) b.slab(mat, s * 0.16 - 0.05, s * 0.16 + 0.05, 0.5, 0.66, z1, z0, c(s + 5), { bev: 0.02 }); b.slab(mat, -0.16, 0.16, 0, 0.36, -P.z + 0.04, Math.max(z0 - 0.02, -P.z + 0.2), c(8), { bev: 0.02 });
    // Quellpfeiler zum Land hin, obenauf ein springender Fisch
    b.within(frame(v3(0, 0, r + 0.12)), () => { b.slab(mat, -0.26, 0.26, 0, 1.3, -0.1, 0.34, c(1), { bev: 0.03 }); b.slab(mat, -0.33, 0.33, 1.3, 1.44, -0.17, 0.41, n === 3 ? new THREE.Color(B.RED) : c(2), { bev: 0.04, under: true }); b.block(mat, 0, 1.0, -0.18, 0.16, 0.1, 0.18, c(4), 'z', 0.06); emblem(k, n, v3(0, 1.44, 0.12), 0.85, Math.PI); });
  });
}
/** Springender Fisch als Bildwerk auf einer Welle: bemalt, Marmor mit Gold, Stein, Gold. */
function emblem(k: Kits, n: number, at: V, size: number, ry: number) {
  const { b, t, a, far } = k, { mat, c } = stoneOf(k, n), gold = n > 3 && !far;
  b.within(frame(at, ry), () => {
    b.lathe(mat, [[0.24 * size, 0], [0.21 * size, 0.06 * size], [0.12 * size, 0.16 * size], [0.08 * size, 0.36 * size], [0.001, 0.4 * size]], far ? 6 : 14, () => (n === 3 ? new THREE.Color(0x3f6a9e) : c(2)));
    // Leib: flach, mit hohem Rücken und spitzem Maul; dazu Schwanz, Flossen, Auge
    const m = gold ? a.m.gold : n === 3 ? t.m.stone : mat, col = new THREE.Color(n === 3 ? 0x4f8a8c : A.GOLD), fin = gold ? col.clone().multiplyScalar(0.82) : new THREE.Color(n === 3 ? B.RED : A.GOLD), N = far ? 5 : 18, L = size, bend = (q: number) => v3((q - 0.2) * L * 0.62, 0.27 * L + L * 0.72 * Math.sin(q * 1.25), 0), dir = (q: number) => bend(q + 0.02).sub(bend(q - 0.02)).normalize();
    const w = (q: number) => L * lerp(0.035, 0.175, Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + q * 0.94)), 0.75)) * (q > 0.97 ? 0.5 : 1), side = (q: number) => { const d = dir(q); return v3(-d.y, d.x, 0); };
    b.grid(m, range(0, TAU, far ? 6 : 14), range(0, 1, N), (e, q) => ({ p: bend(q).addScaledVector(side(q), Math.cos(e) * w(q)).add(v3(0, 0, Math.sin(e) * w(q) * 0.52)), uv: [e * 0.1, q], c: n === 3 ? col.clone().lerp(new THREE.Color(B.CREAM), smoothstep(-Math.cos(e), 0, 0.8)) : col }), { closed: true });
    const plate = (pts: Array<[number, number]>) => { const h = 0.018 * L; for (const f of [-1, 1]) for (let i = 1; i + 1 < pts.length; i++) { const v = [pts[0], pts[i], pts[i + 1]].map(([px, py]) => v3(px, py, f * h)); if (f < 0) v.reverse(); const u = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).z * f < 0 ? [v[2], v[1], v[0]] : v; b.tri(m, u[0], u[1], u[2], fin); } };
    const on = (q: number, off: number, on1 = 0): [number, number] => { const p = bend(q).addScaledVector(side(q), off * L).addScaledVector(dir(q), on1 * L); return [p.x, p.y]; };
    plate([on(0.04, 0), on(0.02, 0.24, -0.27), on(0, 0.03, -0.15)]); plate([on(0.04, 0), on(0, -0.03, -0.15), on(0.02, -0.24, -0.27)]); plate([on(0.36, 0.13), on(0.42, 0.3), on(0.7, 0.14)]); plate([on(0.45, -0.13), on(0.33, -0.27), on(0.62, -0.14)]);
    if (!far) for (const f of [-1, 1]) { const e = bend(0.87).addScaledVector(side(0.87), 0.02 * L); b.blob(k.M.m.parts.cloth, e.setZ(f * w(0.87) * 0.5), 0.02 * L, 0.02 * L, 0.012 * L, new THREE.Color(0x2c241e), 1, 1, 0, 8, 6); }
  });
}
/** Mast auf Steinfuß mit Winde. */
function mast(k: Kits, T: number) {
  const n = style(T), { b, t, x } = k, { mat, c } = stoneOf(k, n), { C, top } = NET(T);
  b.within(frame(C), () => {
    b.slab(mat, -0.42, 0.42, 0, 0.24, -0.42, 0.42, c(2), { bev: 0.04 }); b.slab(mat, -0.3, 0.3, 0.24, 0.5, -0.3, 0.3, c(3), { bev: 0.03 }); t.log(v3(0, 0.45, 0), v3(0, top - 0.12, 0), 0.125, 0.1, { mat: t.m.wood, tint: paintOf(n, 1), seed: 13600, seg: 12, rings: 5 });
    for (const s of [-1, 1]) b.block(x.m.wood, s * 0.19, 1.05, 0.2, 0.06, 0.5, 0.16, shade(0xdab583, s), 'y', 0.1);
  });
}
/** Ausleger: Ursprung = Mastspitze, reicht nach +Z; hinten ein Gegengewicht. */
const jib = (T: number) => (k: Kits) => {
  const n = style(T), { b, t, far } = k, { reach } = NET(T); t.log(v3(0, 0.1, -0.95), v3(0, 0.1, reach + 0.14), 0.085, 0.055, { mat: t.m.wood, tint: paintOf(n, 3), seed: 13610, seg: 10, rings: 4 }); t.log(v3(0, -0.85, 0.08), v3(0, 0.06, 1.2), 0.05, 0.042, { mat: t.m.wood, tint: peeled(13611), seed: 13611, seg: 8, rings: 3 });
  t.coil(v3(0, 0, 0), v3(0, 1, 0), 0.135, 3, 0.022, 13612); b.blob(k.x.m.stone, v3(0, -0.04, -0.85), 0.24, 0.26, 0.24, stoneOf(k, n).c(4), 3, 0.9, 0.03, far ? 6 : 14, far ? 4 : 9); t.coil(v3(0, 0.1, -0.85), v3(0, 0, 1), 0.1, 3, 0.022, 13613);
  // Seil von der Winde über den Ausleger zur Spitze
  t.tube(t.m.rope, [v3(0, -1.6, 0.22), v3(0, 0.22, 0.3), v3(0, 0.19, reach - 0.05), v3(0, 0.02, reach)], far ? 0.03 : 0.017, v3(1, 0, 0), shade(ROPE, 2), { sides: far ? 3 : 5 });
};
/** Netz an zwei gekreuzten Bügeln; Ursprung = Scheitel der Bügel. */
const liftNet = (T: number) => (k: Kits) => {
  const { t, far } = k, { half: h, bow, sag } = NET(T);
  for (const s of [-1, 1]) t.tube(t.m.wood, range(-1, 1, far ? 6 : 18).map((q) => v3(q * h, -bow * Math.pow(Math.abs(q), 1.9), q * h * s)), far ? 0.04 : 0.028, v3(0, 1, 0), peeled(13620 + s), { sides: far ? 3 : 7 });
  t.coil(v3(0, -0.02, 0), v3(0, 1, 0), 0.05, 4, 0.016, 13622);
  net(t, (u, v) => { const a = u * 2 - 1, e = v * 2 - 1; return v3(a * h, -bow - sag * (1 - a * a) * (1 - e * e), e * h); }, h * 2, h * 2, 0.105, 0xb9763f, 13630);
  for (const s of [-1, 1]) t.tube(t.m.rope, [v3(s * h, -bow, -h), v3(s * h, -bow, h)], far ? 0.03 : 0.018, v3(0, 1, 0), shade(ROPE, s), { sides: far ? 3 : 5 });
};
const haul = (T: number) => (k: Kits) => { const { half: h } = NET(T), m = k.far ? 4 : 8 + T; for (let i = 0; i < m; i++) { const p = pol(i * 2.4, Math.sqrt((i + 0.4) / m) * h * 0.48, 0.07 + (i % 3) * 0.06); k.b.within(frame(p, i * 1.9, Math.PI / 2 + (hash01(i) - 0.5) * 0.5), () => fish(k.t, 0.42 + hash01(i + 3) * 0.12, 13640 + i, KINDS[i % 3])); } };
/** Fische im Becken: ziehen im Kreis, ihre Rücken schauen heraus. */
const shoal = (T: number, i: number) => (k: Kits) => { const { r } = NET(T), m = k.far ? 2 : 2 + T, q = r * (i ? 0.48 : 0.76); for (let j = 0; j < m - i; j++) { const a = (j / (m - i)) * TAU + hash01(j + i * 7) * 0.5, dir = i ? -1 : 1; k.b.within(frame(pol(a, q, 0.004 - 0.012 * (j % 2)), a + dir * Math.PI / 2, Math.PI / 2).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)), () => fish(k.t, 0.42 + hash01(j + i) * 0.12, 13660 + j + i * 9, KINDS[(i + j) % 3])); } };

// ── Kai, Steg, Boote ────────────────────────────────

const JETTY = (T: number) => -kai(T).L / 2 + 0.62;
function quay(k: Kits, T: number) {
  const n = style(T), { b, t, x, a, far } = k, { L, D, J } = kai(T), { mat, c } = stoneOf(k, n), X = L / 2, Y = DECK;
  b.within(quayOf(T), () => {
    // Mauer zum Wasser in Lagen, Seiten, Platten, Randsteine
    const rows = far ? 1 : 3; for (let j = 0; j < rows; j++) { const m = far ? 3 : Math.round(L / 0.95), h = 1.7 / rows, o = j % 2 ? 0.5 : 0; for (let i = -1; i < m; i++) { const x0 = Math.max(-X, -X + ((i + o) * L) / m), x1 = Math.min(X, -X + ((i + 1 + o) * L) / m); if (x1 - x0 > 0.05) b.slab(mat, x0 + 0.004, x1 - 0.004, -1.5 + j * h, -1.5 + (j + 1) * h - 0.006, 0, 0.4, c(13700 + i * 3 + j * 7), { bev: 0.03 }); } }
    for (const s of [-1, 1]) b.slab(mat, s * X - (s > 0 ? 0.4 : 0), s * X + (s > 0 ? 0 : 0.4), -1.5, 0.19, 0.4, D - 0.02, c(s + 4), { bev: 0.02 }); b.slab(mat, -X + 0.02, X - 0.02, -0.8, 0.185, D - 0.3, D, c(9), { bev: 0.02 });
    const nx = far ? 4 : Math.round(L / 0.85), nz = far ? 1 : Math.round((D - 0.4) / 0.8); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.slab(mat, -X + (i * L) / nx + 0.005, -X + ((i + 1) * L) / nx - 0.005, 0.1, Y - 0.004, lerp(0.42, D, j / nz) + 0.005, lerp(0.42, D, (j + 1) / nz) - 0.005, c(13740 + i * 5 + j * 3), { bev: 0.012 });
    const e = far ? 4 : Math.round(L / 1.1); for (let i = 0; i < e; i++) b.slab(mat, -X - 0.06 + (i * (L + 0.12)) / e + 0.004, -X - 0.06 + ((i + 1) * (L + 0.12)) / e - 0.004, 0.2, Y + 0.02, -0.08, 0.42, n === 3 ? shade(i % 2 ? B.RED : B.CREAM, i, 0.04) : c(13780 + i), { bev: 0.03, under: true });
    if (n > 3) b.band(a.m.paint, v3(-X, -0.12, -0.006), v3(X, -0.12, -0.006), v3(X, 0.16, -0.006), v3(-X, 0.16, -0.006), n === 4 ? A.BAND.meander : A.BAND.leaf, L / 0.32);
    b.slab(mat, -X * 0.7, X * 0.7, -0.3, 0.17, D, D + 0.42, c(11), { bev: 0.03 }); // Stufe zum Land
    for (let i = 0; i < 3; i++) b.slab(mat, X + 0.36 * i + (i ? 0 : 0.004), X + 0.36 * (i + 1), -1.4, 0.16 - i * 0.18, 0.7, 1.9, c(12 + i), { bev: 0.02 }); // Treppe ins Wasser
    // Bootssteg auf Pfeilern, belegt mit Platten der Zeit
    const px = JETTY(T), w = 0.5 + T * 0.03, m = Math.round(J / 1.4); for (let i = 1; i <= m; i++) b.slab(mat, px - w + 0.08, px + w - 0.08, -1.5, 0.14, (-J * i) / m + 0.02, (-J * i) / m + 0.42, c(i * 4), { bev: 0.03 });
    const p = far ? 3 : Math.round(J / (n === 3 ? 0.24 : 0.62)); for (let i = 0; i < p; i++) b.slab(n === 3 ? x.m.wood : mat, px - w, px + w, 0.14, Y - 0.01, -0.09 - ((J - 0.05) * (i + 1)) / p + 0.005, -0.09 - ((J - 0.05) * i) / p - 0.005, n === 3 ? shade([0xdab583, 0xcfa06c, 0xe2c08e][i % 3], i, 0.08) : c(i * 3 + 5), { bev: 0.015, under: true });
    for (const z of [-J + 0.15, -J * 0.45]) for (const s of [-1, 1]) bollard(k, n, v3(px + s * (w - 0.13), Y - 0.012, z), s + z);
    for (let i = 0; i < T; i++) { const q = lerp(-X + 1.9, NET(T).basin.x - NET(T).r - 0.75, T < 3 ? 0.5 : i / (T - 1)); if (i < T - 1) catchBasket(t, v3(q, Y, 0.75 + (i % 2) * 0.75), 0.27, 0.32, 13800 + i * 20); }
    ropeCoil(t, v3(NET(T).C.x + 0.95, Y + 0.01, 0.75), 0.22, 3, 13860); fishTrap(t, frame(v3(X - 0.38, Y + 0.24, D - 1.45), -0.25), 1.0, 0.24, 13870); if (T > 2) fishTrap(t, frame(v3(X - 0.92, Y + 0.24, D - 1.38), -0.1), 1.0, 0.24, 13880);
  });
}
function bollard(k: Kits, n: number, at: V, s: number) { const { b, t, x, far } = k, { mat, c } = stoneOf(k, n); b.within(frame(at), () => { b.lathe(n === 3 ? x.m.wood : mat, [[0.11, 0], [0.095, 0.3], [0.14, 0.35], [0.14, 0.44], [0.001, 0.48]], far ? 5 : 12, (_q, j) => (n === 3 ? new THREE.Color(j > 1 ? B.CREAM : B.RED) : c(j > 1 ? 3 : 7)), 1); if (!far) t.coil(v3(0, 0.12, 0), v3(0, 1, 0), 0.115, 3, 0.018, 13890 + s); }); }
/** Liegeplätze: zu beiden Seiten des Stegs, ab Stufe 3 rechts neben dem Kai, auf Stufe 5 auch längs davor (dafür liegt das Boot am Steg weiter draußen). Kein Boot liegt unter dem Überlauf des Beckens. [x, z, Drehung gegen den Fluss]. */
export const BERTHS = (T: number): Array<[number, number, number]> => { const { L } = kai(T), px = JETTY(T), w = 0.5 + T * 0.03, side = w + HULL(style(T))[1] + 0.2, all: Array<[number, number, number]> = [[px + side, T === 5 ? -3.7 : T === 2 ? -2.4 : -1.95, 0], [px - side, -1.85, 0], [L / 2 + 0.85, -1.6, 0.06], [-1.75, -0.85, Math.PI / 2]]; return all.slice(0, T === 2 ? 2 : T === 5 ? 4 : 3); };
/** Fischerboot: Kahn mit Netzhaufen und Fang, ab dem Marmorkai mit Mast und gerefftem Segel. */
const fisher = (T: number, i: number) => (k: Kits) => {
  const n = style(T), { b, t, x, far } = k, [L] = HULL(n); boat(k, n, i);
  b.blob(t.m.hide, v3(0, 0.24, -L * 0.45), 0.27, 0.15, 0.4, new THREE.Color(0x8f5a30), 4, 0.8, far ? 0 : 0.08, far ? 6 : 16, far ? 4 : 8); if (!far) for (let j = 0; j < 16; j++) t.tube(t.m.rope, range(0, 1, 8).map((e) => { const a = e * 4.6 + j * 1.3, r = 0.55 + 0.4 * hash01(j); return v3(Math.sin(a) * 0.26 * r, 0.265 + 0.145 * Math.sqrt(Math.max(0, 1 - r * r * 0.9)) + 0.012 * Math.sin(e * 9 + j), -L * 0.45 + Math.cos(a) * 0.38 * r); }), 0.012, v3(0, 1, 0), shade(0xb9763f, j, 0.2), { sides: 3 });
  for (let j = 0; j < (far ? 2 : 6); j++) b.within(frame(v3((hash01(j) - 0.5) * 0.3, 0.18 + (j % 3) * 0.04, L * 0.25 + hash01(j + 3) * 0.4), hash01(j + 7) * 2.4, Math.PI / 2), () => fish(t, 0.36, 13900 + j, KINDS[(i + j) % 3]));
  if (n < 4 || i > 1) return;
  const H = 2.5 + n * 0.12; t.log(v3(0, 0.1, 0.1), v3(0, H, 0.1), 0.055, 0.035, { mat: t.m.wood, tint: peeled(13920), seed: 13920, seg: 9, rings: 4 }); t.log(v3(-0.85, H - 0.35, 0.16), v3(0.85, H - 0.35, 0.16), 0.034, 0.03, { mat: t.m.wood, tint: peeled(13921), seed: 13921, seg: 7, rings: 3 });
  // Segel unter der Rah gerefft, mit Bändseln
  const col = [0, 0, 0, 0, 0xf6ead0, 0xc4574a, 0x6f8fc0][n]; b.grid(k.M.m.parts.cloth, range(0, TAU, far ? 5 : 10), range(-0.8, 0.8, far ? 4 : 24), (q, u) => { const r = 0.075 + 0.035 * Math.abs(Math.sin(u * 12)); return { p: v3(u, H - 0.45 + Math.cos(q) * r, 0.17 + Math.sin(q) * r), uv: [u, q * 0.1], c: shade(col, Math.round(u * 4), 0.05) }; }, { closed: true });
  for (const s of [-1, 1]) t.tube(t.m.rope, [v3(0, H - 0.06, 0.1), v3(0, 0.55, s * L * 0.9)], far ? 0.02 : 0.011, v3(1, 0, 0), shade(ROPE, s), { sides: 3 }); void x;
};
/** Schilfgürtel zu beiden Seiten des Kais, mit Platz für die Boote. */
const BEDS = (T: number) => { const { L, off } = kai(T), E = RADIUS[T] + 1.0; return [{ s0: -E - off, s1: -L / 2 - 0.35 }, { s0: L / 2 + 0.5, s1: E - off + 0.4 }]; };
const bedAt = (T: number, i: number) => { const q = BEDS(T)[i]; return onQuay(T, (q.s0 + q.s1) / 2, -0.4).setY(-0.5); };
const reedBed = (T: number, i: number) => (k: Kits) => {
  const q = BEDS(T)[i], o = bedAt(T, i), { L } = kai(T);
  reeds(k.t, 190 + T * 25, (j) => {
    const s = 13950 + i * 9000 + j * 3, u = hash01(s) * 2 - 1, x = lerp(q.s0, q.s1, (u + 1) / 2), z = lerp(-1.7, 1.0, hash01(s + 1)) * (1 - 0.25 * u * u) + 0.3 * Math.sin(u * 5 + i); if (z < 0.55 && (i ? T > 2 && x < L / 2 + 1.65 : x > JETTY(T) - 1.75)) return null;
    const p = onQuay(T, x, z); return p.setY(bank(p.x, p.z) - 0.05).sub(o);
  }, 1.75 + T * 0.04, 13940 + i * 50, (p) => rootDepth(S, RADIUS[T], p.clone().add(o), 0.84, SHIFT));
};

// ── Hof ─────────────────────────────────────────────

function ground(k: Kits, T: number) {
  const n = style(T), { t, far } = k, R = RADIUS[T], rim = (a: number) => R - 0.35 + 0.1 * Math.sin(a * 4 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 931) - 0.5) * 0.4, P = PLAZA(T), r = 1.35 + T * 0.14, { L, D } = kai(T);
  riverBank(t, S, R, rim, SHIFT, 0.84);
  for (let i = 0; i < (far ? 14 : 80); i++) { const s = 14000 + i * 4, side = i % 2 ? 1 : -1, p = onQuay(T, side * lerp(L / 2 + (side > 0 ? 1.3 : 0.2), R - 0.6, hash01(s)), 0.9 + Math.pow(hash01(s + 1), 1.5) * 2.2), q = (far ? 0.12 : 0.05) + Math.pow(hash01(s + 2), 3) * 0.19; if (Math.hypot(p.x, p.z) < Math.min(R - 0.4, reachOf(S, R, Math.atan2(p.x, p.z)) - 1.1)) t.pebble(p.setY(bank(p.x, p.z) + q * 0.25), q * 1.3, q * 0.75, q, s); }
  dressYard(t, R, rim, 60, 70, (x, z) => S.dist(x, z) > 9.6 && Math.hypot(x, z) > R * 0.72 && Math.abs(x) > 1.4);
  roundPlaza(k, n, P, 0.5, r, 14100 + n); way(k, n, -0.85 + P.x * 0.6, 0.85 + P.x * 0.6, P.z + r * 0.94, R - 0.6, 14120); way(k, n, P.x - 0.85, P.x + 0.85, onQuay(T, 0, D).z + 0.42, P.z - r * 0.94, 14140);
}
/** Fischhalle links: Steintische mit Fang auf Farn, Stangen voller Fische, Körbe. */
function hall(k: Kits, T: number) {
  const n = style(T), { x: px, z, o } = HALL[T - 2], { b, t, x, far } = k, { mat, c } = stoneOf(k, n), bw = o.w / o.bays, y = FLOOR[n], zb = o.d / 2 - o.porch!, door = Math.floor(o.bays / 2);
  b.within(frame(v3(px, 0, z), TURN), () => {
    b.slab(mat, -o.w / 2 - 0.2, o.w / 2 + 0.2, -0.9, 0.05, -o.d / 2 - 0.2, o.d / 2 + 0.2, c(4), { bev: 0.03 }); house(k, n, o);
    for (let i = 0; i < o.bays; i++) {
      const cx = -o.w / 2 + (i + 0.5) * bw, s = 14200 + i * 47, W = bw * 0.78;
      if (i !== door) { t.log(v3(cx - W / 2, y + 1.95, zb + 0.3), v3(cx + W / 2, y + 1.95, zb + 0.3), 0.035, 0.032, { mat: t.m.wood, tint: peeled(s), seed: s, seg: 7, rings: 3 }); for (const e of [-1, 1]) b.block(x.m.wood, cx + e * W / 2, y + 1.95, zb + 0.16, 0.07, 0.09, 0.34, paintOf(n, e), 'z', 0.1); const m = far ? 2 : Math.round(W / 0.2); for (let j = 0; j < m; j++) b.within(frame(v3(lerp(cx - W / 2 + 0.12, cx + W / 2 - 0.12, j / (m - 1)), y + 1.6, zb + 0.3), Math.PI / 2 + (hash01(s + j) - 0.5) * 0.6, 0, Math.PI), () => fish(t, 0.42 + hash01(s + j) * 0.1, s + j, KINDS[(i + j) % 3])); }
      if (i === door) continue;
      // Verkaufstisch aus Stein, leicht zum Hof geneigt
      const Z = zb + 1.05; for (const e of [-1, 1]) b.slab(mat, cx + e * (W / 2 - 0.14) - 0.08, cx + e * (W / 2 - 0.14) + 0.08, y, y + 0.66, Z - 0.24, Z + 0.24, c(s + e), { bev: 0.02 });
      b.within(frame(v3(cx, y + 0.72, Z), 0, 0.14), () => { b.slab(mat, -W / 2, W / 2, -0.05, 0.05, -0.36, 0.36, c(s + 3), { bev: 0.02, under: true }); if (!far) for (let j = 0; j < 40; j++) { const q = hash01(s + j * 3) * TAU; t.blade(x.m.plant, v3(lerp(-W / 2 + 0.1, W / 2 - 0.1, hash01(s + j)), 0.055, (hash01(s + j + 9) - 0.5) * 0.5), v3(Math.sin(q), 0.12, Math.cos(q)).normalize(), 0.16, 0.05, v3(0, 1, 0), shade(0x6a963c, j, 0.2), 0.8, 1.1); } const m = far ? 2 : Math.round(W / 0.17); for (let j = 0; j < m; j++) b.within(frame(v3(lerp(-W / 2 + 0.12, W / 2 - 0.12, j / (m - 1)), 0.1, 0.03), (hash01(s + j) - 0.5) * 0.3, Math.PI / 2), () => fish(t, 0.42 + hash01(s + j + 2) * 0.1, s + 20 + j, KINDS[(j + i) % 3])); });
    }
  });
}
/** Trockengestell: Pfosten der Zeit, drei Stangen voller Fische. */
function rack(k: Kits, n: number, at: V, ry: number, W: number, seed: number) {
  const { b, t, x, far } = k, { mat, c } = stoneOf(k, n), H = 2.05;
  b.within(frame(at, ry), () => {
    for (const s of [-1, 1]) { b.slab(mat, s * W / 2 - 0.16, s * W / 2 + 0.16, -0.1, 0.26, -0.3, 0.3, c(seed + s), { bev: 0.03 }); if (n === 3) b.block(x.m.wood, s * W / 2, 0.26 + H / 2 - 0.13, 0, 0.13, H - 0.26, 0.13, shade(B.RED, s), 'y', 0.1); else b.slab(mat, s * W / 2 - 0.1, s * W / 2 + 0.1, 0.26, H - 0.1, -0.1, 0.1, c(seed + 5 + s), { bev: 0.02 }); b.slab(n === 3 ? x.m.wood : mat, s * W / 2 - 0.13, s * W / 2 + 0.13, H - 0.1, H + 0.02, -0.18, 0.18, n === 3 ? new THREE.Color(B.CREAM) : c(seed + 8), { bev: 0.03, under: true }); b.block(n === 3 ? x.m.wood : mat, s * W / 2, 1.42, 0, 0.12, 0.12, 0.74, n === 3 ? shade(B.RED, s + 3) : c(seed + 9), 'z', 0.1); }
    for (const [j, [y, z]] of [[H - 0.16, 0], [1.42, 0.28], [1.42, -0.28]].entries()) {
      t.log(v3(-W / 2 - (j ? 0.1 : 0), y, z), v3(W / 2 + (j ? 0.1 : 0), y, z), 0.034, 0.03, { mat: t.m.wood, tint: peeled(seed + 20 + j), seed: seed + 20 + j, seg: 7, rings: 3 }); const m = far ? 3 : Math.round(W / 0.27);
      for (let i = 0; i < m; i++) { const s = seed + 30 + j * 40 + i * 3, l = 0.36 + hash01(s) * 0.1, px = lerp(-W / 2 + 0.24, W / 2 - 0.24, i / (m - 1)); if (!far) t.tube(t.m.rope, [v3(px, y + 0.03, z), v3(px, y - 0.08, z)], 0.008, v3(0, 0, 1), shade(ROPE, i), { sides: 3 }); b.within(frame(v3(px, y - 0.07 - l * 0.68, z), (hash01(s + 1) - 0.5) * 0.7 + Math.PI / 2, 0, Math.PI), () => fish(t, l, s, KINDS[(i + j) % 3])); }
    }
  });
}
/** Netzrahmen vorn rechts: Pfosten hier, das wehende Netz ist ein bewegtes Teil. */
const DRY = (T: number) => { const R = RADIUS[T]; return { a: v3(0.4 * R, 0, 0.74 * R), b: v3(0.79 * R, 0, 0.36 * R), h: 1.9 + T * 0.08 }; };
function shore(k: Kits, T: number) {
  const n = style(T), { b, t, far } = k, { mat, c } = stoneOf(k, n), R = RADIUS[T], spots: Array<[number, number, number]> = T < 4 ? [[0.62, 0.12, -0.1], [0.59, 0.12, -0.1]] : [[0.47, 0.1, 0], [0.78, 0.08, -0.12], [0.47, 0.33, 0], [0.72, 0.3, 0]], W = [2.3, 2.5, 2.1, 2.3][T - 2];
  if (T < 4) for (let i = 0; i < T - 1; i++) rack(k, n, v3(spots[i][0] * R - i * 0.1, 0, 0.55 + i * 1.5), spots[i][2], W, 14400 + i * 150); else for (const [i, [px, pz, ry]] of spots.slice(0, T - 1).entries()) rack(k, n, v3(px * R, 0, pz * R), ry, W, 14400 + i * 150);
  const N = DRY(T), d = N.b.clone().sub(N.a), ry = Math.atan2(-d.z, d.x); for (const q of [0, 0.5, 1]) b.within(frame(N.a.clone().lerp(N.b, q), ry), () => { b.slab(mat, -0.2, 0.2, -0.08, 0.24, -0.2, 0.2, c(q * 9), { bev: 0.03 }); if (n === 3) b.block(k.x.m.wood, 0, N.h / 2 + 0.15, 0, 0.13, N.h - 0.16, 0.13, shade(B.RED, q), 'y', 0.1); else b.slab(mat, -0.1, 0.1, 0.24, N.h + 0.06, -0.1, 0.1, c(q * 9 + 2), { bev: 0.02 }); b.slab(mat, -0.15, 0.15, N.h + 0.06, N.h + 0.16, -0.15, 0.15, c(q * 9 + 4), { bev: 0.03, under: true }); }); t.log(N.a.clone().setY(N.h), N.b.clone().setY(N.h), 0.04, 0.038, { mat: t.m.wood, tint: peeled(14600), seed: 14600, seg: 8, rings: 4 });
  for (const [i, p] of LAMPS(T).entries()) light(k, n, p, 14700 + i * 5);
  const h = [0, 0, 0, 2.2, 2.4, 2.6, 2.8][n]; for (const [i, p] of PIERS(T).entries()) { pier(k, n, p, h, 0.5 + n * 0.04, 14720 + i * 9, true); emblem(k, n, p.clone().setY(h - 0.01), 1.0 + T * 0.06, i ? Math.PI : 0); }
  // Bank zum Netzflicken auf dem Platz
  const P = PLAZA(T), r = 1.35 + T * 0.14; b.within(frame(P.clone().add(v3(r + 0.42, 0, 0.5)), -Math.PI / 2 + 0.1), () => { for (const s of [-1, 1]) b.slab(mat, s * 0.45 - 0.09, s * 0.45 + 0.09, 0, 0.36, -0.16, 0.16, c(s + 6), { bev: 0.02 }); b.slab(mat, -0.68, 0.68, 0.36, 0.46, -0.22, 0.22, c(5), { bev: 0.03, under: true }); b.blob(t.m.hide, v3(0.3, 0.55, 0), 0.26, 0.12, 0.19, new THREE.Color(0xa8693a), 5, 0.8, far ? 0 : 0.08, far ? 6 : 14, far ? 4 : 8); });
  catchBasket(t, P.clone().add(v3(-r - 0.15, 0, r * 0.5)), 0.25, 0.3, 14800); if (T > 3) catchBasket(t, P.clone().add(v3(-r - 0.5, 0, r * 0.95)), 0.27, 0.32, 14820);
}

const build = (T: number) => (k: Kits) => { ground(k, T); quay(k, T); k.b.within(quayOf(T), () => { basin(k, T); mast(k, T); }); hall(k, T); shore(k, T); };
const moving = (T: number): NonNullable<StageSpec['moving']> => {
  const n = style(T), M = quayOf(T), N = NET(T), ry = HEAD + Math.PI, top = N.C.clone().setY(DECK + N.top), tip = top.clone().applyMatrix4(M), P = new THREE.Vector3(), W = DRY(T), dw = W.b.clone().sub(W.a), w = dw.length(), pool0 = N.basin.clone().setY(DECK + LEVEL).applyMatrix4(M);
  /** Lage im System des Kais ab der Mastspitze. */
  const hang = (o: THREE.Object3D, q: number, down: number) => { const a = swing(T, q); P.set(N.reach * Math.sin(a), 0.02 - down, N.reach * Math.cos(a)); o.position.copy(P); o.rotation.y = a; };
  return [
    { name: 'ausleger', at: tip, ry, build: jib(T), move: (o, t) => { o.rotation.y = swing(T, cycle(t, TIME)); } },
    { name: 'netzseil', at: tip, ry, build: ({ t, far }) => t.tube(t.m.rope, [v3(0, 0, 0), v3(0, -1, 0)], far ? 0.03 : 0.018, v3(0, 0, 1), shade(ROPE, 1), { sides: far ? 3 : 5 }), move: (o, t) => { const q = cycle(t, TIME); hang(o, q, 0); o.scale.y = cable(T, q); } },
    { name: 'senknetz', at: tip, ry, build: liftNet(T), move: (o, t) => { const q = cycle(t, TIME); hang(o, q, cable(T, q)); } },
    { name: 'fang', at: tip, ry, build: haul(T), move: (o, t) => { const q = cycle(t, TIME), f = freed(q); o.visible = q > 9.6 && f < 1; hang(o, q, cable(T, q) + N.bow + N.sag + 0.42 * f); o.position.y += 0.03 * Math.abs(Math.sin(t * 7)) * (1 - f); o.rotation.y += 0.08 * Math.sin(t * 5.3); } },
    { name: 'winde', at: N.C.clone().add(v3(0, 1.12, 0.22)).applyMatrix4(M), ry, build: (k) => { k.b.within(new THREE.Matrix4().makeRotationZ(Math.PI / 2), () => k.b.lathe(k.x.m.wood, [[0.001, -0.15], [0.1, -0.15], [0.085, -0.1], [0.085, 0.1], [0.1, 0.15], [0.001, 0.15]], k.far ? 6 : 14, (_q, i) => (i === 3 ? shade(ROPE, 1) : paintOf(n, i)))); k.b.within(frame(v3(0.3, 0, 0)), () => wheelOf(k, n, 0.27)); }, move: (o, t) => { o.rotation.x = cable(T, cycle(t, TIME)) / 0.1; } },
    ...[0, 1].map((i) => ({ name: `schwarm${i}`, at: pool0, ry, build: shoal(T, i), move: (o: THREE.Object3D, t: number) => { o.rotation.y = (i ? -0.32 : 0.22) * t; o.position.y = 0.012 * Math.sin(t * 1.3 + i * 2) - 0.004; } })),
    ...BERTHS(T).map(([x, z, turn], i) => ({ name: `boot${i}`, at: onQuay(T, x, z, WATER_Y), ry: ry + turn, build: fisher(T, i), move: (o: THREE.Object3D, t: number) => { o.position.y = 0.02 * Math.sin(t * 1.2 + i * 2 + 1); o.rotation.set(0.014 * Math.sin(t + i), 0.015 * Math.sin(t * 0.6 + i), 0.035 * Math.sin(t * 1.4 + i)); } })),
    { name: 'trockennetz', at: W.a.clone().lerp(W.b, 0.5).setY(W.h), ry: Math.atan2(-dw.z, dw.x), build: (k) => net(k.t, (u, v) => { const belly = Math.abs(Math.sin(u * TAU)); return v3((u - 0.5) * w * 0.95, -0.05 - 0.13 * belly * (1 - v * 0.5) - v * (W.h - 0.55 - 0.12 * belly), 0.09 * Math.sin(u * 17) * v + 0.16 * Math.sin(v * 2.6) * belly * 0.6); }, w, W.h - 0.5, 0.11, 0xb9763f, 14650, { floats: 9 + T, sinkers: 11 + T }), move: (o, t) => { o.rotation.x = 0.05 * Math.sin(t * 1.1) + 0.02 * Math.sin(t * 2.9); } },
    ...[0, 1].map((i) => ({ name: `schilf${i}`, at: bedAt(T, i), ry: 0, build: reedBed(T, i), move: (o: THREE.Object3D, t: number) => { sway(o, 0.024 * Math.sin(t * 0.9 + i * 2) + 0.01 * Math.sin(t * 2.7), 0.02 * Math.sin(t * 1.15 + i)); } })),
  ];
};
const effects = (T: number): StageSpec['effects'] => (g, _d, anims) => {
  const q = new THREE.Group(), N = NET(T), B0 = N.basin, y = DECK + LEVEL, run = waterMaterial(anims, 1.3); q.applyMatrix4(quayOf(T)); g.add(q);
  q.add(pool(N.r - 0.005, y, B0.clone().setY(0), poolMaterial(anims, 0x7fb3b8, 0.14), 0.4));
  const zr = B0.z - N.r; q.add(stream([v3(B0.x, y - 0.01, zr + 0.15), v3(B0.x, y - 0.015, zr - 0.1), v3(B0.x, y - 0.02, Math.min(-0.3, zr - 0.15)), v3(B0.x, y - 0.06, -0.4), v3(B0.x, y - 0.3, -0.52), v3(B0.x, y - 0.75, -0.6), v3(B0.x, WATER_Y - 0.06, -0.64)], 0.2, run, 0.07));
  q.add(stream(spout(v3(B0.x, DECK + 1.03, B0.z + N.r - 0.14), v3(0, 0, -1), 0.24, 0.47, 8), 0.075, run, 0.055));
  // Wo der Überlauf in den Fluss fällt: Wellenringe, die nach außen laufen und vergehen
  for (let i = 0; i < 3; i++) {
    const m = new THREE.MeshStandardMaterial({ color: 0xe6f4f6, roughness: 0.4, transparent: true, depthWrite: false }), ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2), m); ring.position.set(B0.x, WATER_Y + 0.03 + i * 0.004, -0.68); q.add(ring);
    anims.push((t) => { const u = (t * 0.55 + i / 3) % 1; ring.scale.setScalar(0.16 + 0.34 * u); m.opacity = 0.8 * (1 - u) * smoothstep(u, 0, 0.15); });
  }
  slide(q, anims, [v3(B0.x, WATER_Y + 0.02, -0.64), v3(B0.x, WATER_Y + 0.13, -0.72), v3(B0.x, WATER_Y + 0.01, -0.82)], { n: 26, size: 0.018, tones: [0xbfdce0, 0xe6f4f6], time: 0.45, loads: 26, width: 0.24, seed: 14950 });
  // Wasser tropft aus dem gehobenen Netz
  const out = N.C.z - N.reach, y0 = DECK + N.top - UP - N.bow - N.sag; pour(q, anims, [v3(N.C.x, y0 + 0.12, out), v3(N.C.x, WATER_Y - 0.05, out)], { n: 90, size: 0.02, tones: [0xbfdce0, 0x9cc4cc, 0xe6f4f6], time: 0.75, during: 3.4, width: N.half * 1.1, seed: 14900, ease: 1.8, age: (t) => cycle(t, TIME) - 10.6 });
};
const spots = (T: number) => { const R = RADIUS[T] - 0.4, P = PLAZA(T), r = 1.35 + T * 0.14, { D } = kai(T), N = NET(T), w = onQuay(T, N.C.x - 0.05, N.C.z + 0.88), s = onQuay(T, N.C.x - 0.25, D + 0.72), u = onQuay(T, -0.75, D + 0.72); return [
  { at: [w.x, w.z] as [number, number], y: DECK, face: HEAD, job: 'dreht die Winde am Senknetz', path: [[0.2, R], [P.x, P.z], [u.x, u.z], [s.x, s.z], [w.x, w.z]] as Array<[number, number]> },
  { at: [P.x + r - 0.2, P.z + 0.5] as [number, number], face: Math.PI / 2, job: 'flickt die Netze', path: [[0.2, R], [P.x, P.z + r * 0.6], [P.x + r - 0.2, P.z + 0.5]] as Array<[number, number]> },
]; };
const stage = (T: number, color: number): StageSpec => ({ key: `fischer-${T}`, distance: 58 + T * 5, build: build(T), moving: moving(T), effects: effects(T), work: spots(T), fires: LAMPS(T).map((p) => lightFire(style(T), p)), flags: [{ at: onQuay(T, -kai(T).L / 2 + 0.35, kai(T).D - 0.4, DECK), top: 3.6 + T * 0.35, len: 1.2, h: 0.55, dir: -1 as const, color }] });
export const FISCHER_STUFEN: Stages = { 2: stage(2, 0x4f8a8c), 3: stage(3, A.BLUE), 4: stage(4, 0x3c5c8c), 5: stage(5, REN_BLUE) };
