// Festplatz (Epoche 4, s_festivals): in der Mitte ein Karussell mit bemalten Pferden unter einem gestreiften Zeltdach. Angetrieben wird es von
// der Dampfkugel des Heron von Alexandria: Über dem Feuer kocht der Kessel, der Dampf bläst aus zwei krummen Düsen und dreht die Kugel, ein
// Riemen und eine Welle bringen die Drehung zum Zahnkranz unter dem Karussell. Rechts steht seine Windorgel: Das Windrad hebt und senkt den
// Kolben, der die Luft in die Pfeifen drückt. Hinten umschließt eine Säulenhalle im Bogen den Platz, mit Girlanden und wehenden Tüchern.
// Alles in Metern (Platz 6 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { amphora, BAND, blockRing, BLUE, bowl, BRONZE, column, garland, GOLD, IVORY, marble, OAK, offering, palmette, PAVING, RED } from './antike';
import { antikModel, buildAntikYard, lionHead, type Antik, type AntikYard } from './antikhof';
import { addSoftSmoke } from './effekte';
import type { BauKit } from './kit';
import { arcSlab, arcStones, horse, ringBand, roundPaving } from './kultur';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';
import { clothLine, type Sheet } from './weben';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 5.8;
const rim = (a: number) => 5.45 + 0.13 * Math.sin(a * 3 + 2.2) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 2401) - 0.5) * 0.45;
/** Karussell: Mitte, Bühne, Dach. */
const C = v3(0, 0, -0.55), FLOOR = 0.62, PR = 2.35, GR = 2.3, ROOF = 3.05, RR = 2.72, HORSES = 6, HR = 1.72, SPEED = 0.42;
/** Halle im Bogen. */
const ARC = 4.8, COLS = 9, A0 = Math.PI * 0.6, A1 = Math.PI * 1.4, BASE = 0.24, HH = 2.75;
/** Dampfkugel: Mitte des Kessels; +Z der Maschine zeigt zum Karussell. */
const E = v3(-2.85, 0, 2.95), EY = Math.atan2(C.x - E.x, C.z - E.z), REACH = Math.hypot(C.x - E.x, C.z - E.z) - GR;
const BALL = 1.62, WHEEL_Z = 0.72, LOW = 0.27, PIN = 0.2, UP = 0.15, SPIN = (SPEED * GR) / PIN;
const local = (x: number, y: number, z: number) => v3(x, y, z).applyMatrix4(frame(E, EY));
/** Windorgel. */
const O = v3(3.05, 0, 2.75), OY = -0.55, WIND = v3(0.62, 2.85, 0.1), CRANK = 0.13, ROD = 1.05, WSPIN = 1.25;
const organ = (x: number, y: number, z: number) => v3(x, y, z).applyMatrix4(frame(O, OY));
const HUES = [RED, 0xf3e6c8, BLUE, 0xe8b23c];

const colAngle = (i: number) => lerp(A0, A1, i / (COLS - 1));

function buildColonnade(a: Antik) {
  const { b, m } = a, y = BASE + HH, seg = b.far ? 10 : 36, w0 = A0 - 0.06, w1 = A1 + 0.06;
  arcStones(b, m.marble, { r0: ARC - 0.42, r1: ARC + 0.42, y0: -0.05, y1: BASE * 0.55, a0: w0 - 0.03, a1: w1 + 0.03 }, 0.8, marble, 20, { outer: true });
  arcStones(b, m.marble, { r0: ARC - 0.3, r1: ARC + 0.3, y0: 0, y1: BASE, a0: w0, a1: w1 }, 0.7, marble, 60, { outer: true });
  for (let i = 0; i < COLS; i++) { const p = pol(colAngle(i), ARC, 0); column(b, m, p.x, p.z, BASE, HH, 0.17, 90 + i * 7, 16); }
  // Gebälk: Architrav mit Mäander, roter Fries, Gesims
  arcSlab(b, m.marble, { r0: ARC - 0.2, r1: ARC + 0.2, y0: y, y1: y + 0.2, a0: w0, a1: w1 }, marble(150), { outer: true, seg });
  arcSlab(b, m.marble, { r0: ARC - 0.17, r1: ARC + 0.17, y0: y + 0.2, y1: y + 0.42, a0: w0 + 0.01, a1: w1 - 0.01 }, new THREE.Color(RED), { outer: true, seg });
  arcSlab(b, m.marble, { r0: ARC - 0.32, r1: ARC + 0.32, y0: y + 0.42, y1: y + 0.52, a0: w0 - 0.02, a1: w1 + 0.02 }, marble(151), { outer: true, seg });
  for (let i = 0; i < seg; i++) { const p = lerp(w0 - 0.02, w1 + 0.02, i / seg), q = lerp(w0 - 0.02, w1 + 0.02, (i + 1) / seg); b.quad(m.marble, pol(p, ARC - 0.32, y + 0.42), pol(p, ARC + 0.32, y + 0.42), pol(q, ARC + 0.32, y + 0.42), pol(q, ARC - 0.32, y + 0.42), marble(152)); b.quad(m.marble, pol(p, ARC - 0.2, y), pol(p, ARC + 0.2, y), pol(q, ARC + 0.2, y), pol(q, ARC - 0.2, y), marble(152)); }
  ringBand(b, m, ARC + 0.204, y + 0.04, y + 0.17, BAND.meander, seg, w0, w1);
  // Innenseite: gleiche Bänder, Blick zum Platz
  const inner = (r: number, y0: number, y1: number, band: number) => { for (let i = 0; i < seg; i++) { const p = lerp(w0, w1, i / seg), q = lerp(w0, w1, (i + 1) / seg); b.band(m.paint, pol(q, r, y0), pol(p, r, y0), pol(p, r, y1), pol(q, r, y1), band, Math.max(1, ((q - p) * r) / (y1 - y0))); } };
  inner(ARC - 0.204, y + 0.04, y + 0.17, BAND.meander); inner(ARC - 0.324, y + 0.43, y + 0.51, BAND.leaf);
  const n = (COLS - 1) * 2;
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) {
    const q = lerp(A0, A1, i / n);
    b.within(frame(pol(q, ARC + s * 0.17, y + 0.31), s > 0 ? q : q + Math.PI), () => {
      if (i % 2 === 0) { if (b.far) b.quad(m.marble, v3(-0.1, -0.1, 0.01), v3(0.1, -0.1, 0.01), v3(0.1, 0.1, 0.01), v3(-0.1, 0.1, 0.01), new THREE.Color(BLUE)); else for (let j = -1; j <= 1; j++) b.block(m.marble, j * 0.066, 0, 0.005, 0.054, 0.21, 0.03, shade(BLUE, i + j, 0.06), 'y', 0.2); }
      else if (!b.far) b.within(frame(v3(0, 0, 0.002), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.085, 0], [0.08, 0.018], [0.045, 0.024], [0.001, 0.04]], 12, () => shade(GOLD, i, 0.08)));
    });
  }
  // Auf dem Gesims abwechselnd goldene Palmetten und Feuerschalen
  for (let i = 0; i < COLS; i++) { const q = colAngle(i); if (i % 2) bowl(b, m.gold, pol(q, ARC, y + 0.52), 0.2, new THREE.Color(GOLD)); else palmette(b, m.gold, frame(pol(q, ARC, y + 0.52), q + Math.PI).multiply(new THREE.Matrix4().makeScale(0.45, 0.45, 0.45)), new THREE.Color(GOLD), 9, !b.far); }
  for (let i = 0; i < COLS - 1; i++) { const p = colAngle(i), q = colAngle(i + 1); garland(b, m, pol(p, ARC - 0.24, y - 0.1), pol(q, ARC - 0.24, y - 0.1), 0.42, pol((p + q) / 2, -1, 0), 200 + i * 40); }
}

/** Zwei gedeckte Tische, Amphoren und ein großer Mischkrug. */
function buildFeast(a: Antik) {
  const { b, m, bronze } = a;
  for (const s of [-1, 1]) b.within(frame(v3(s * 4.05, 0, -0.35), -s * (Math.PI / 2 - 0.1)), () => {
    for (const x of [-0.72, 0.72]) b.slab(m.marble, x - 0.07, x + 0.07, 0, 0.66, -0.24, 0.24, marble(300 + x), { bev: 0.014 });
    b.slab(m.wood, -1.0, 1.0, 0.66, 0.73, -0.36, 0.36, shade(OAK, 5 + s), { bev: 0.014, under: true });
    // Tischläufer, hängt an beiden Enden über
    for (const [x0, y0, x1, y1] of [[-1.008, 0.34, -1.008, 0.737], [-1.008, 0.737, 1.008, 0.737], [1.008, 0.737, 1.008, 0.34]]) for (const f of [1, -1]) { const p = (x: number, y: number, z: number) => v3(x + (x0 === x1 ? Math.sign(x) * 0.004 * f : 0), y + (x0 !== x1 ? 0.004 * f : 0), z), q = [p(x0, y0, 0.2), p(x1, y1, 0.2), p(x1, y1, -0.2), p(x0, y0, -0.2)] as const; if (f > 0) b.quad(bronze.cloth, q[0], q[1], q[2], q[3], new THREE.Color(s < 0 ? 0xc4472e : 0x2f72b4), 0.8); else b.quad(bronze.cloth, q[3], q[2], q[1], q[0], new THREE.Color(s < 0 ? 0xc4472e : 0x2f72b4), 0.8); }
    offering(b, m, v3(-0.62, 0.745, 0), 0.2, 310 + s); offering(b, m, v3(0.66, 0.745, 0.02), 0.17, 330 + s);
    if (b.far) return;
    for (let k = 0; k < 5; k++) b.blob(m.clay, v3(-0.18 + (k % 3) * 0.17, 0.79 + (k > 2 ? 0.075 : 0), -0.05 + (k > 2 ? 0.05 : (k % 2) * 0.13)), 0.1, 0.055, 0.075, shade(0xdca254, k, 0.1), k, 0.96, 0, 10, 6);
    for (let k = 0; k < 4; k++) b.within(frame(v3(-0.35 + k * 0.26, 0.74, k % 2 ? 0.27 : -0.27)), () => b.lathe(m.gold, [[0.045, 0], [0.014, 0.02], [0.012, 0.055], [0.05, 0.085], [0.058, 0.13], [0.05, 0.13], [0.001, 0.08]], 12, () => new THREE.Color(k % 2 ? GOLD : 0xe3a566)));
  });
  for (const [k, [ang, r, h]] of ([[1.98, 4.1, 0.85], [2.12, 3.85, 0.62], [4.3, 4.1, 0.85], [4.16, 3.85, 0.6]] as const).entries()) { const p = pol(ang, r, 0); amphora(b, m, p, h, 340 + k); }
  // Mischkrug auf Sockel, vorn links neben dem Eingang
  b.within(frame(v3(-1.35, 0, 4.55)), () => { b.slab(m.marble, -0.3, 0.3, 0, 0.3, -0.3, 0.3, marble(350), { bev: 0.02 }); krater(a); });
  b.within(frame(v3(1.35, 0, 4.55)), () => { b.slab(m.marble, -0.3, 0.3, 0, 0.3, -0.3, 0.3, marble(351), { bev: 0.02 }); krater(a); });
}
function krater(a: Antik) {
  const { b, m } = a, clay = new THREE.Color(0xd9713c), dark = new THREE.Color(0x33241f), prof: Array<[number, number]> = [[0.17, 0.3], [0.17, 0.35], [0.075, 0.41], [0.08, 0.46], [0.22, 0.58], [0.285, 0.74], [0.28, 0.86], [0.235, 0.97], [0.25, 1.06], [0.32, 1.12], [0.3, 1.13], [0.21, 1.02], [0.001, 1.0]];
  b.lathe(m.clay, prof, b.far ? 9 : 26, (_q, i) => (i === 3 || i === 4 || i === 7 || i === 9 ? dark : i > 11 ? new THREE.Color(0x7a2432) : clay));
  if (b.far) return;
  ringBand(b, m, 0.292, 0.72, 0.86, BAND.palmette, 18);
  for (const s of [-1, 1]) b.tube(m.clay, [v3(s * 0.24, 0.62, 0), v3(s * 0.38, 0.7, 0), v3(s * 0.37, 0.98, 0), v3(s * 0.27, 1.08, 0)], [0.028, 0.024, 0.024, 0.028], dark, 8);
}

/** Fester Teil des Karussells: Pflaster, gemauerter Unterbau, Stufen. */
function buildPlinth(a: Antik) {
  const { b, m } = a;
  b.within(frame(C), () => {
    roundPaving(b, m, 1.2, 3.55, 0.1, 0.46, 30, (r, s) => (r > 3.2 ? pick([0xc9694a, 0xbb5c40, 0xd4774f], s) : r > 2.8 ? pick([0x5f93bd, 0x4f86b3], s) : pick(PAVING, s)));
    b.lathe(m.marble, [[1.75, 0], [1.75, 0.3], [1.6, 0.32], [1.6, FLOOR - 0.14], [0.2, FLOOR - 0.14]], b.far ? 14 : 40, (_q, i) => marble(40 + i), 1.6);
  });
}

/** Drehbares Karussell ohne Pferde, Ursprung am Boden der Mitte. */
function buildCarousel(a: Antik) {
  const { b, m, bronze } = a, N = b.far ? 16 : 32, S = 16;
  // Zahnkranz unter der Bühne, Bühne aus Brettern in Keilen
  b.lathe(m.bronze, [[GR + 0.02, FLOOR - 0.13], [GR + 0.02, FLOOR - 0.07], [GR - 0.24, FLOOR - 0.07], [GR - 0.24, FLOOR - 0.13], [GR + 0.02, FLOOR - 0.13]], N, () => new THREE.Color(BRONZE));
  if (!b.far) for (let k = 0; k < 72; k++) b.within(frame(pol((k / 72) * TAU, GR - 0.11, FLOOR - 0.17), (k / 72) * TAU), () => b.block(m.bronze, 0, 0, 0, 0.09, 0.09, 0.2, shade(BRONZE, k, 0.1), 'x', 0.15));
  for (let i = 0; i < S * 2; i++) arcSlab(b, m.wood, { r0: 0.45, r1: PR, y0: FLOOR - 0.07, y1: FLOOR, a0: (i / S / 2) * TAU + 0.003, a1: ((i + 1) / S / 2) * TAU - 0.003 }, shade(i % 2 ? 0xe0a765 : 0xc98a4c, i, 0.07), { outer: true, inner: false, ends: false, seg: 1 });
  b.lathe(m.marble, [[PR + 0.05, FLOOR - 0.1], [PR + 0.05, FLOOR + 0.03], [PR - 0.05, FLOOR + 0.03], [PR - 0.05, FLOOR]], N, () => new THREE.Color(RED));
  ringBand(b, m, PR + 0.054, FLOOR - 0.095, FLOOR + 0.025, BAND.meander, N);
  // Bemalte Mittelsäule mit Bildfeldern
  b.lathe(m.marble, [[0.62, FLOOR], [0.62, FLOOR + 0.16], [0.5, FLOOR + 0.2], [0.46, ROOF - 0.35], [0.56, ROOF - 0.25], [0.6, ROOF - 0.1]], 24, (_q, i) => new THREE.Color([BLUE, IVORY, 0xf3dfb4, GOLD, RED, RED][i] ?? IVORY), 1.4);
  ringBand(b, m, 0.505, FLOOR + 0.3, FLOOR + 0.52, BAND.palmette, 24); ringBand(b, m, 0.492, ROOF - 0.72, ROOF - 0.5, BAND.palmette, 24);
  if (!b.far) for (let k = 0; k < 6; k++) { const q = (k / 6) * TAU; b.within(frame(pol(q, 0.47, 1.65), q), () => lionHead(b, m.gold, v3(0, 0, 0), 0.13)); }
  // Goldene Stangen mit Wulst, je eine durch jedes Pferd, dazwischen dünne außen
  for (let k = 0; k < HORSES; k++) {
    const q = (k / HORSES) * TAU, p = pol(q, HR, 0), o = pol(q + TAU / HORSES / 2, PR - 0.12, 0);
    b.within(frame(p), () => b.lathe(m.gold, b.far ? [[0.03, FLOOR], [0.03, ROOF]] : range(FLOOR, ROOF, 26).map((y, i): [number, number] => [i % 2 ? 0.036 : 0.027, y]), b.far ? 5 : 10, () => new THREE.Color(GOLD)));
    b.within(frame(o), () => { b.lathe(m.marble, [[0.07, FLOOR], [0.07, FLOOR + 0.09], [0.042, FLOOR + 0.12], [0.036, ROOF - 0.14], [0.075, ROOF - 0.05], [0.075, ROOF]], b.far ? 5 : 12, (_q, i) => new THREE.Color(i === 1 || i === 4 ? GOLD : k % 2 ? BLUE : RED)); });
  }
  // Zeltdach: Streifen, leicht durchhängend, mit Bogenkante; Rahmen aus Holz
  b.lathe(m.wood, [[RR - 0.1, ROOF], [RR - 0.1, ROOF + 0.07], [RR - 0.24, ROOF + 0.07], [RR - 0.24, ROOF], [RR - 0.1, ROOF]], N, () => new THREE.Color(OAK));
  const rows = b.far ? 2 : 7, sub = b.far ? 1 : 4, roofY = (k: number) => ROOF + 0.09 + 1.35 * (0.35 * k + 0.65 * k * k), roofR = (k: number) => RR * (1 - k) + 0.1 * k;
  for (let i = 0; i < S; i++) {
    const c = new THREE.Color(HUES[i % 4]), at = (u: number, k: number, d = 0) => { const q = ((i + u) / S) * TAU, belly = 0.055 * Math.sin(u * Math.PI) * (1 - k); return pol(q, roofR(k) - belly, roofY(k) - belly - d); };
    for (let j = 0; j < rows; j++) for (let u = 0; u < sub; u++) {
      const p = [at(u / sub, j / rows), at((u + 1) / sub, j / rows), at((u + 1) / sub, (j + 1) / rows), at(u / sub, (j + 1) / rows)] as const;
      b.quad(bronze.cloth, p[0], p[1], p[2], p[3], c, 1);
      if (!b.far) { const l = c.clone().multiplyScalar(0.72); b.quad(bronze.cloth, at((u + 1) / sub, j / rows, 0.012), at(u / sub, j / rows, 0.012), at(u / sub, (j + 1) / rows, 0.012), at((u + 1) / sub, (j + 1) / rows, 0.012), l, 1); }
    }
    // Volant: Bogen je Streifen mit Goldkugel
    const V = b.far ? 2 : 8, drop = (u: number) => 0.16 + 0.17 * Math.sin(u * Math.PI);
    for (let u = 0; u < V; u++) { const q0 = ((i + u / V) / S) * TAU, q1 = ((i + (u + 1) / V) / S) * TAU, y = ROOF + 0.09, r = RR + 0.004, d0 = y - drop(u / V), d1 = y - drop((u + 1) / V), t2 = new THREE.Color(HUES[(i + 1) % 4]); b.quad(bronze.cloth, pol(q0, r, d0), pol(q1, r, d1), pol(q1, r, y), pol(q0, r, y), t2, 1); b.quad(bronze.cloth, pol(q1, r - 0.01, d1), pol(q0, r - 0.01, d0), pol(q0, r - 0.01, y), pol(q1, r - 0.01, y), t2, 1); }
    if (!b.far) { b.blob(m.gold, pol(((i + 0.5) / S) * TAU, RR, ROOF - 0.27), 0.032, 0.045, 0.032, new THREE.Color(GOLD), i, 1, 0, 8, 6); b.tube(m.gold, range(0, 1, 7).map((k) => at(0, k, -0.012)), [0.014], new THREE.Color(GOLD), 5); }
  }
  // Spitze: Goldknauf mit Palmetten
  b.lathe(m.gold, [[0.17, roofY(1) - 0.08], [0.13, roofY(1) + 0.05], [0.05, roofY(1) + 0.1], [0.05, roofY(1) + 0.16], [0.14, roofY(1) + 0.27], [0.05, roofY(1) + 0.38], [0.001, roofY(1) + 0.42]], 16, () => new THREE.Color(GOLD));
  for (let k = 0; k < 2; k++) palmette(b, m.gold, frame(v3(0, roofY(1) + 0.36, 0), (k * Math.PI) / 2).multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5)), new THREE.Color(GOLD), 9, !b.far);
}

/** Kessel der Dampfkugel: Herd, Kessel mit zwei Rohren, Welle zum Karussell in Böcken. */
function buildEngine(a: Antik) {
  const { b, m } = a, c = new THREE.Color(0xd99a55);
  b.within(frame(E, EY), () => {
    blockRing(b, m.marble, 0.62, 0.62, 0.2, -0.04, 0.16, 0.45, 400, marble);
    b.slab(m.marble, -0.6, 0.6, 0, 0.12, -0.6, 0.6, marble(401), { bev: 0 });
    for (let k = 0; k < 4; k++) { const q = Math.PI / 4 + (k * Math.PI) / 2, p = pol(q, 0.56, 0); b.slab(m.marble, p.x - 0.09, p.x + 0.09, 0.12, 0.56, p.z - 0.09, p.z + 0.09, marble(402 + k), { bev: 0.014 }); }
    if (!b.far) for (let k = 0; k < 7; k++) { const q = k * 0.9; b.beam(m.wood, pol(q, 0.32, 0.17), pol(q + Math.PI, 0.06, 0.2 + (k % 2) * 0.05), 0.07, 0.07, shade(0x7c5236, k, 0.12), { bevel: 0.25 }); }
    b.lathe(m.bronze, [[0.001, 0.46], [0.3, 0.48], [0.52, 0.58], [0.58, 0.74], [0.54, 0.86], [0.46, 0.9], [0.5, 0.94], [0.5, 0.98], [0.32, 1.06], [0.12, 1.1], [0.001, 1.11]], b.far ? 12 : 30, (_q, i) => (i > 4 && i < 8 ? new THREE.Color(GOLD) : c));
    if (!b.far) for (let k = 0; k < 18; k++) b.blob(m.gold, pol((k / 18) * TAU, 0.572, 0.75), 0.022, 0.022, 0.022, new THREE.Color(GOLD), k, 1, 0, 6, 4);
    // Zwei Rohre tragen die Kugel in ihrer Achse (Z)
    for (const s of [-1, 1]) { b.tube(m.bronze, [v3(0, 1.02, s * 0.3), v3(0, 1.3, s * 0.42), v3(0, BALL - 0.06, s * 0.44), v3(0, BALL, s * 0.38), v3(0, BALL, s * 0.24)], [0.034], c, 9); b.within(frame(v3(0, BALL, s * 0.4), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.055, -0.03], [0.055, 0.03]], 12, () => new THREE.Color(GOLD))); }
    // Böcke für Riemenscheibe und Welle
    for (const z of [WHEEL_Z + 0.16, REACH - 0.18]) { b.slab(m.marble, -0.16, 0.16, 0, 0.16, z - 0.07, z + 0.07, marble(410 + z), { bev: 0.012 }); for (const s of [-1, 1]) b.block(m.wood, s * 0.075, 0.24, z, 0.05, 0.2, 0.1, shade(OAK, z * 9 + s), 'y', 0.15); }
    for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.3, 0, WHEEL_Z + 0.24), v3(s * 0.045, BALL + 0.09, WHEEL_Z + 0.19), 0.065, 0.065, shade(OAK, 20 + s), { bevel: 0.15 });
    b.beam(m.wood, v3(-0.17, 0.8, WHEEL_Z + 0.2), v3(0.17, 0.8, WHEEL_Z + 0.2), 0.05, 0.05, shade(OAK, 23), { bevel: 0.15 });
    // Riemen über beide Scheiben
    if (b.far) return;
    const belt = beltPath(); for (let i = 0; i < belt.length; i++) b.beam(a.bronze.cloth, belt[i], belt[(i + 1) % belt.length], 0.05, 0.014, new THREE.Color(0xb98550), { up: v3(0, 0, 1).cross(belt[(i + 1) % belt.length].clone().sub(belt[i])).normalize(), bevel: 0, ends: false });
  });
}
/** Riemen als geschlossene Linie in der Ebene der Scheiben. */
function beltPath(): V[] {
  const p: V[] = [], n = 10;
  for (let k = 0; k <= n; k++) { const q = -Math.PI / 2 + (k / n) * Math.PI; p.push(v3(Math.sin(q) * UP, BALL + Math.cos(q) * UP, WHEEL_Z)); }
  for (let k = 0; k <= n; k++) { const q = Math.PI / 2 + (k / n) * Math.PI; p.push(v3(Math.sin(q) * PIN, LOW + Math.cos(q) * PIN, WHEEL_Z)); }
  return p;
}
/** Punkt auf dem Riemen nach `s` Metern. */
function onBelt(s: number): V {
  const p = beltPath(), L = p.map((q, i) => q.distanceTo(p[(i + 1) % p.length])), sum = L.reduce((x, y) => x + y, 0);
  let d = ((s % sum) + sum) % sum;
  for (let i = 0; i < p.length; i++) { if (d <= L[i]) return p[i].clone().lerp(p[(i + 1) % p.length], d / L[i]); d -= L[i]; }
  return p[0];
}

function buildOrgan(a: Antik) {
  const { b, m } = a;
  b.within(frame(O, OY), () => {
    b.slab(m.marble, -0.85, 0.95, 0, 0.16, -0.42, 0.42, marble(500), { bev: 0.02 });
    // Windlade und Pfeifen, nach Größe geordnet
    b.slab(m.wood, -0.72, 0.28, 0.16, 0.78, -0.27, 0.27, shade(OAK, 3), { bev: 0.014 });
    b.band(m.paint, v3(-0.7, 0.26, 0.274), v3(0.26, 0.26, 0.274), v3(0.26, 0.5, 0.274), v3(-0.7, 0.5, 0.274), BAND.palmette, 4);
    b.slab(m.marble, -0.78, 0.34, 0.78, 0.86, -0.33, 0.33, marble(501), { bev: 0.014, under: true });
    if (!b.far) for (let k = 0; k < 9; k++) b.block(m.marble, -0.62 + k * 0.1, 0.62, 0.32, 0.075, 0.022, 0.13, new THREE.Color(k % 2 ? 0x3a2a22 : IVORY), 'z', 0.2);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 9; k++) {
      const x = -0.66 + k * 0.11, h = 1.35 - k * 0.095 - r * 0.12, w = 0.044 - k * 0.0016;
      b.within(frame(v3(x, 0.86, 0.13 - r * 0.2)), () => { b.lathe(r ? m.bronze : m.gold, [[w * 0.45, 0], [w, 0.12], [w, h], [w * 0.75, h], [w * 0.75, h - 0.08]], b.far ? 5 : 12, (_q, i) => new THREE.Color(i > 3 ? 0x3a2a1c : r ? 0xd49a5c : GOLD)); if (!b.far) b.block(m.marble, 0, 0.17, w * 0.86, w * 1.1, 0.035, 0.015, new THREE.Color(0x2a1e18), 'x', 0); });
    }
    b.beam(m.wood, v3(-0.76, 1.32, 0.2), v3(0.28, 1.32, 0.2), 0.06, 0.035, new THREE.Color(RED), { bevel: 0.1 }); b.beam(m.wood, v3(-0.76, 1.32, -0.15), v3(0.28, 1.32, -0.15), 0.06, 0.035, new THREE.Color(RED), { bevel: 0.1 });
    for (const x of [-0.78, 0.3]) b.beam(m.wood, v3(x, 0.86, 0.03), v3(x, 1.4, 0.03), 0.06, 0.4, shade(OAK, x * 9), { bevel: 0.1 });
    // Zylinder für den Kolben, Rohr zur Windlade
    b.within(frame(v3(WIND.x, 0, WIND.z)), () => b.lathe(m.bronze, [[0.24, 0.16], [0.24, 0.22], [0.19, 0.24], [0.19, 1.36], [0.225, 1.38], [0.225, 1.44], [0.165, 1.44], [0.165, 1.2]], b.far ? 9 : 22, (_q, i) => new THREE.Color(i === 4 || i === 5 ? GOLD : i > 6 ? 0x3a2a1c : 0xd99a55)));
    b.tube(m.bronze, [v3(WIND.x - 0.15, 0.42, WIND.z), v3(0.4, 0.42, WIND.z), v3(0.25, 0.42, WIND.z)], [0.05], new THREE.Color(BRONZE), 9);
    // Turm für das Windrad: zwei Ständer hinter dem Zylinder
    for (const s of [-1, 1]) b.beam(m.wood, v3(WIND.x + s * 0.27, 0.16, WIND.z - 0.24), v3(WIND.x + s * 0.09, WIND.y + 0.1, WIND.z - 0.24), 0.09, 0.09, shade(OAK, 30 + s), { bevel: 0.15 });
    for (const y of [0.9, 1.75, 2.45]) b.beam(m.wood, v3(WIND.x - 0.24 + y * 0.04, y, WIND.z - 0.24), v3(WIND.x + 0.24 - y * 0.04, y, WIND.z - 0.24), 0.06, 0.06, shade(OAK, y * 9), { bevel: 0.15 });
    b.block(m.wood, WIND.x, WIND.y, WIND.z - 0.24, 0.22, 0.2, 0.16, shade(OAK, 40), 'x', 0.1);
  });
}

const pin = (t: number) => { const q = t * WSPIN; return v3(WIND.x + Math.sin(q) * CRANK, WIND.y + Math.cos(q) * CRANK, WIND.z); };
const piston = (t: number) => { const p = pin(t), dx = p.x - WIND.x; return { p, y: p.y - Math.sqrt(ROD * ROD - dx * dx), tilt: Math.asin(dx / ROD) }; };

const S: AntikYard = {
  key: 'festplatz-1', distance: 60,
  fires: [{ at: local(0, 0.17, 0), r: 0.3, h: 0.42, light: 1.1 }, ...[1, 3, 5, 7].map((i) => ({ at: pol(colAngle(i), ARC, BASE + HH + 0.62), r: 0.15, h: 0.42, halo: i % 4 === 1 }))],
  flags: [-1, 1].map((s) => ({ at: v3(s * 1.85, 0, 4.75), top: 4.1, len: 1.15, h: 0.5, dir: s as 1 | -1, color: s < 0 ? RED : BLUE })),
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z) => 0.82 + 0.18 * smoothstep(Math.hypot(x, z - C.z), 3.4, 4.2), 0.9);
    buildColonnade(a); buildPlinth(a); buildFeast(a); buildEngine(a); buildOrgan(a);
    for (const s of [-1, 1]) { const { b, m } = a; b.within(frame(v3(s * 1.85, 0, 4.75)), () => { b.slab(m.marble, -0.17, 0.17, 0, 0.24, -0.17, 0.17, marble(s + 600), { bev: 0.018 }); }); }
    dressYard(t, R, rim, 60, 80, (x, z) => Math.hypot(x, z - C.z) > 3.6 && !(Math.hypot(x, z) > 4.2 && z < 0.4) && Math.hypot(x - E.x, z - E.z) > 1 && Math.hypot(x - O.x, z - O.z) > 1.1 && !(Math.abs(x) < 1.2 && z > 0) && Math.abs(Math.abs(x) - 4.05) > 0.6);
  },
  moving: [
    { name: 'karussell', at: C, build: (_t, a) => buildCarousel(a), move: (o, t) => { o.rotation.y = t * SPEED; } },
    ...range(0, HORSES - 1, HORSES - 1).map((k) => {
      const coat = [0xf4ead6, 0x8f4f32, 0xd9a860, 0x5b4438, 0xf4ead6, 0xb5683c][k], mane = [0xe8b23c, 0x33241f, 0xf4ead6, 0xe8d6b4, 0xb8402e, 0x4a2e22][k], q = (k / HORSES) * TAU;
      const y = (t: number) => FLOOR + 0.98 + 0.17 * Math.sin(t * 1.9 + (k % 2) * Math.PI + k * 0.35);
      return {
        name: `pferd${k}`, at: C,
        build: (_t: UrzeitBuilder, a: Antik) => horse(a.b, a.m, 1.12, new THREE.Color(coat), new THREE.Color(mane), HUES[[0, 2, 0, 3, 2, 2][k]], a.m.marble, k + 1),
        move: (o: THREE.Object3D, t: number) => { const w = q + t * SPEED; o.position.copy(pol(w, HR, y(t))); o.rotation.set(0.09 * Math.cos(t * 1.9 + (k % 2) * Math.PI + k * 0.35 + 2.6), w + Math.PI / 2, 0, 'YXZ'); },
      };
    }),
    {
      // Kugel mit zwei krummen Düsen, ihre Achse trägt die obere Riemenscheibe
      name: 'dampfkugel', at: local(0, BALL, 0), ry: EY,
      build: (_t, a) => {
        const { b, m } = a, c = new THREE.Color(0xe2a45c);
        b.blob(m.bronze, v3(0, 0, 0), 0.27, 0.27, 0.27, c, 1, 1, 0, b.far ? 10 : 24, b.far ? 7 : 16);
        b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(m.gold, [[0.272, -0.025], [0.283, 0], [0.272, 0.025]], b.far ? 10 : 26, () => new THREE.Color(GOLD)); b.lathe(m.bronze, [[0.028, 0.24], [0.028, WHEEL_Z + 0.26]], 8, () => new THREE.Color(BRONZE)); });
        for (const s of [-1, 1]) b.tube(m.gold, [v3(s * 0.25, 0, 0), v3(s * 0.37, 0, 0), v3(s * 0.42, s * 0.03, 0), v3(s * 0.42, s * 0.15, 0)], [0.036, 0.032, 0.03, 0.022], new THREE.Color(GOLD), 9);
        b.within(frame(v3(0, 0, WHEEL_Z)), () => pulley(a, UP));
      },
      move: (o, t) => o.rotation.set(0, 0, (-t * SPIN * PIN) / UP),
    },
    {
      name: 'welle', at: local(0, LOW, 0), ry: EY,
      build: (_t, a) => {
        const { b, m } = a; b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.032, WHEEL_Z - 0.08], [0.032, REACH + 0.16]], 8, () => new THREE.Color(BRONZE)));
        b.within(frame(v3(0, 0, WHEEL_Z)), () => pulley(a, PIN));
        b.within(frame(v3(0, 0, REACH + 0.11), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, -0.06], [PIN - 0.03, -0.06], [PIN - 0.03, 0.06], [0.001, 0.06]], b.far ? 8 : 18, () => new THREE.Color(GOLD)));
        if (!b.far) for (let k = 0; k < 9; k++) b.within(frame(v3(0, 0, REACH + 0.11), 0, 0, (k / 9) * TAU), () => b.block(m.gold, 0, PIN, 0, 0.055, 0.08, 0.12, new THREE.Color(0xd9a24e), 'z', 0.15));
      },
      move: (o, t) => o.rotation.set(0, 0, -t * SPIN),
    },
    ...[0, 1, 2].map((k) => ({ name: `riemen${k}`, at: local(0, 0, 0), ry: EY, build: (_t: UrzeitBuilder, a: Antik) => { a.b.block(a.m.marble, 0, 0, 0, 0.05, 0.05, 0.062, new THREE.Color(RED), 'x', 0.2); }, move: (o: THREE.Object3D, t: number) => { o.position.copy(onBelt(t * SPIN * PIN + k * 1.15)); } })),
    {
      name: 'windrad', at: organ(WIND.x, WIND.y, WIND.z), ry: OY,
      build: (_t, a) => {
        const { b, m, bronze } = a, L = 0.92;
        b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(m.bronze, [[0.035, -0.5], [0.035, 0]], 8, () => new THREE.Color(BRONZE)); b.lathe(m.gold, [[0.001, -0.62], [0.09, -0.58], [0.11, -0.46], [0.001, -0.44]], 14, () => new THREE.Color(GOLD)); b.lathe(m.bronze, [[0.001, -0.05], [0.17, -0.05], [0.17, 0], [0.001, 0]], 16, () => new THREE.Color(BRONZE)); });
        b.block(m.gold, 0, CRANK, 0.03, 0.045, 0.045, 0.1, new THREE.Color(GOLD), 'z', 0.2);
        for (let k = 0; k < 8; k++) b.within(frame(v3(0, 0, -0.52), 0, 0, (k / 8) * TAU), () => {
          b.beam(m.wood, v3(0, 0.05, 0), v3(0, L, 0), 0.035, 0.035, shade(OAK, k), { bevel: 0.15 });
          const p = [v3(0.01, 0.24, 0.01), v3(0.17, 0.3, -0.09), v3(0.34, L - 0.02, -0.12), v3(0.01, L - 0.02, 0.01)], c = new THREE.Color(HUES[k % 4]); b.quad(bronze.cloth, p[1], p[0], p[3], p[2], c, 0.8); b.quad(bronze.cloth, p[0].clone().add(v3(0, 0, 0.006)), p[1].clone().add(v3(0, 0, 0.006)), p[2].clone().add(v3(0, 0, 0.006)), p[3].clone().add(v3(0, 0, 0.006)), c, 0.8);
        });
        for (let k = 0; k < 8; k++) { const P = (i: number) => v3(Math.sin((i / 8) * TAU) * (L - 0.03), Math.cos((i / 8) * TAU) * (L - 0.03), -0.52); b.beam(m.wood, P(k), P(k + 1), 0.022, 0.022, shade(OAK, k + 9), { bevel: 0.2, ends: false }); }
      },
      move: (o, t) => o.rotation.set(0, 0, -t * WSPIN),
    },
    { name: 'stange', at: organ(WIND.x, WIND.y, WIND.z), ry: OY, build: (_t, a) => { const { b, m } = a; b.beam(m.wood, v3(0, 0.05, 0.05), v3(0, -ROD, 0.05), 0.05, 0.035, shade(OAK, 50), { bevel: 0.15 }); }, move: (o, t) => { const k = piston(t); o.position.set(k.p.x - WIND.x, k.p.y - WIND.y, 0); o.rotation.set(0, 0, -k.tilt); } },
    { name: 'kolben', at: organ(WIND.x, WIND.y - ROD, WIND.z), ry: OY, build: (_t, a) => { const { b, m } = a; b.lathe(m.gold, [[0.001, -0.42], [0.158, -0.42], [0.158, -0.34], [0.04, -0.32], [0.032, -0.03], [0.055, 0], [0.055, 0.04], [0.001, 0.05]], b.far ? 8 : 18, () => new THREE.Color(GOLD)); }, move: (o, t) => { o.position.y = piston(t).y - WIND.y + ROD; } },
  ],
};
/** Riemenscheibe um die Z-Achse, mit Speichenlöchern in Rot und Gold. */
function pulley(a: Antik, r: number) {
  const { b, m } = a;
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.045], [r + 0.03, -0.045], [r + 0.03, -0.032], [r - 0.012, -0.03], [r - 0.012, 0.03], [r + 0.03, 0.032], [r + 0.03, 0.045], [0.001, 0.045]], b.far ? 8 : 20, () => new THREE.Color(0xc98a4c)));
  if (!b.far) for (let k = 0; k < 4; k++) for (const s of [-1, 1]) b.within(frame(v3(0, 0, s * 0.047), 0, 0, (k * Math.PI) / 2), () => b.block(m.marble, 0, r * 0.5, 0, 0.035, r * 0.75, 0.008, new THREE.Color(RED), 'y', 0));
}

/** Tücher zwischen den Säulen der Halle. */
const SHEETS: Sheet[] = range(0, COLS - 2, COLS - 2).filter((i) => i % 2 === 0 || i === 3).map((i, k) => { const q = (colAngle(i) + colAngle(i + 1)) / 2; return { at: pol(q, ARC + 0.02, BASE + HH - 0.02), ry: q + Math.PI, w: 0.72, h: 1.75, color: [0xc4472e, 0x2f72b4, 0xf3e6c8, 0x2f72b4, 0xc4472e][k % 5], trim: GOLD, seed: 11 + k * 7, wind: 0.8 }; });

export const festplatzModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Festplatz fürs Spiel: Dampf aus der Kugel und wehende Tücher kommen als Effekte dazu. */
export function buildFestplatz(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S);
  addSoftSmoke(g, daylight, anims, local(0.35, BALL + 0.1, 0), { opacity: 0.5, size: 0.42, height: 1.5 });
  addSoftSmoke(g, daylight, anims, local(-0.35, BALL - 0.05, 0), { opacity: 0.42, size: 0.36, height: 1.3 });
  clothLine(g, kit, anims, SHEETS);
  return g;
}
