// Pyramide (Epoche 4, r_pyramid), Wunder am Ring: große Pyramide aus weißem Tura-Kalkstein mit granitenen Fußlagen und goldener Spitze, die in
// der Sonne aufblitzt. Davor der Totentempel mit Pylonen, Säulenhof und Opferaltar, Obelisken und Sphinxallee; rechts drei Königinnenpyramiden
// und die Kornspeicher, links der große Sphinx, Palmen und der heilige See. Dort segelt die Sonnenbarke eine Runde, holt das Segel ein und legt
// wieder an. Ein Schaduf (Schöpfbaum) hebt Wasser aus dem See, es läuft durch eine Rinne zu den Palmen und versickert im Beet. Der See wird aus
// einem Löwenkopf gespeist und läuft durch eine Rinne in einen Gully über. Alles in Metern (Platz 19,5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { barque, barqueSail, batter, casing, cavetto, falcon, GRANITE, MUD, obelisk, palm, papyrusColumn, pyramidion, SAND, signs, sphinx, TURA, TURQUOISE, wingedSun } from './aegypten';
import { amphora, antikMaterials, BLUE, BRONZE, OAK, offering, RED } from './antike';
import { antikModel, buildAntikYard, drainChannel, drainWater, lionHead, spout, type Antik, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { spot } from './erz';
import { piece } from './esse';
import { cycle, jet, poolMaterial, ribbon, sheet, streamMaterial, track, waterMaterial, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { frame, pick, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { basket, dressYard, yard, type UrzeitBuilder } from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

const R = 19.4;
const rim = (a: number) => 18.3 + 0.35 * Math.sin(a * 5 + 1) + (soft(Math.cos(a) * 7 + 12, Math.sin(a) * 7 + 12, 7001) - 0.5) * 1.6;

/** Große Pyramide: Mitte, halbe Kante, Höhe (52° wie in Gizeh), Sockelpflaster. */
const C = v3(0, 0.1, -3.8), H = 11.6, TALL = 14.8, CAP = 13.45;
const QUEENS = [v3(14.75, 0.06, -6.3), v3(14.75, 0.06, -0.7), v3(14.75, 0.06, 4.9)], QH = 2.25, QT = 3.1;
/** Tempel: Außenmauer, Pylon, Tor. */
const TX = 4.6, WALL_H = 2.95, PZ0 = 12.0, PZ1 = 13.4, FLOOR = 0.12;
/** See: Rechteck der Wasserfläche, Einfassung, Wasserspiegel. */
const LX0 = -13.1, LX1 = -6.5, LZ0 = 9.1, LZ1 = 13.2, RIM_W = 0.34, RIM_H = 0.44, WATER = 0.27, LC = v3((LX0 + LX1) / 2, 0, (LZ0 + LZ1) / 2);
const LION = v3(-8.0, 0.98, LZ0 + 0.16), OVERFLOW = [v3(LX1 - 0.1, WATER + 0.02, 12.3), v3(LX1 + 0.42, WATER, 12.3), v3(LX1 + 0.72, 0.13, 12.55), v3(LX1 + 1.0, 0.11, 13.9)];
/** Schaduf: Drehpunkt, Arme, Schöpfstelle, Trog, Rinne zu den Palmen. */
const S0 = v3(-13.75, 2.15, 7.95), ARM = 2.15, BACK = 1.25, ROD = 1.55, DIP = v3(-12.45, 0, 9.65), TROUGH = v3(-15.65, 0, 7.05), YAW_DIP = Math.atan2(DIP.x - S0.x, DIP.z - S0.z), YAW_POUR = Math.atan2(TROUGH.x - S0.x, TROUGH.z - S0.z) + TAU;
const CHANNEL = [v3(-15.75, 0.34, 7.35), v3(-15.85, 0.27, 7.9), v3(-15.7, 0.21, 9.0), v3(-15.35, 0.16, 10.2)], BED = v3(-15.2, 0, 10.75);
const PALMS: Array<[number, number, number, number]> = [[-16.8, 8.0, 4.6, 0.5], [-14.5, 11.2, 5.0, 0.6], [-16.6, 9.6, 3.9, 0.4], [-13.3, -10.6, 5.2, 0.7], [-15.3, -7.6, 4.6, 0.5], [-13.0, -5.6, 5.6, 0.8], [6.0, 14.6, 4.9, 0.5], [13.9, 11.0, 4.7, 0.6], [12.7, 8.3, 5.4, 0.7], [-5.9, 15.4, 4.4, 0.5]];
const SILOS = [v3(7.2, 0, 10.3), v3(9.7, 0, 10.3), v3(12.1, 0, 10.6)];
const FIRES = [v3(-1.65, 0, 14.25), v3(1.65, 0, 14.25)], ALTAR = v3(0, FLOOR, 9.9);

// ── Pyramiden ───────────────────────────────────────

const front = (y: number) => C.z + H * (1 - (y - C.y) / TALL);

function buildPyramid(a: Antik) {
  const { b, m } = a, granite = (y: number) => y < 1.35;
  casing(b, m, {
    c: C, H, h: TALL, top: CAP, course: [0.62, 0.42], len: 1.25, seed: 7100, mat: (y) => (granite(y) ? m.clay : m.marble),
    tone: (y, s) => (granite(y) ? pick(GRANITE, s) : pick(TURA, s).multiplyScalar(0.97 + 0.06 * hash01(s + 9)).lerp(new THREE.Color(0xd8b582), 0.32 * hash01(s + 7) * smoothstep(9 - y, 0, 9))),
  });
  const cap = H * (1 - CAP / TALL);
  pyramidion(b, m.gold, C.clone().setY(C.y + CAP), cap + 0.05, TALL - CAP + 0.06, 0xffc64e);
  // Pflaster rundherum
  const W = 0.62, L = H + W, n = b.far ? 4 : 17;
  for (let f = 0; f < 4; f++) b.within(frame(v3(C.x, 0, C.z), (f * Math.PI) / 2), () => { for (let i = 0; i < n; i++) b.slab(m.marble, lerp(-L, L - W, i / n) + 0.008, lerp(-L, L - W, (i + 1) / n) - 0.008, -0.04, 0.1 - hash01(i + f * 20) * 0.012, H - 0.1, L, pick(SAND, i + f * 31).multiplyScalar(0.86), { bev: 0.015 }); });
  // Eingang hoch in der Vorderseite: Granitrahmen unter zwei Paar mächtigen Giebelsteinen
  const y0 = 4.75, z = front(y0) + 0.42, back = front(y0 + 3.2) - 0.2, w = 0.5, h = 1.35, dark = new THREE.Color(0x17110d);
  b.slab(m.clay, -1.35, 1.35, y0 - 0.34, y0, back, z + 0.22, pick(GRANITE, 7200), { bev: 0.03, under: true });
  for (const s of [-1, 1]) b.slab(m.clay, s * (w + 0.22) - 0.22, s * (w + 0.22) + 0.22, y0, y0 + h, back, z, pick(GRANITE, 7201 + s), { bev: 0.02 });
  b.slab(m.clay, -w - 0.5, w + 0.5, y0 + h, y0 + h + 0.32, back, z + 0.05, pick(GRANITE, 7204), { bev: 0.02, under: true });
  b.quad(m.marble, v3(-w, y0, front(y0) + 0.01), v3(w, y0, front(y0) + 0.01), v3(w, y0 + h, front(y0) + 0.01), v3(-w, y0 + h, front(y0) + 0.01), dark);
  for (const [j, d] of [0, 0.5].entries()) for (const s of [-1, 1]) { const p = v3(s * (1.5 + j * 0.12), y0 + h - 0.1 + d * 1.05, 0), q = v3(0, y0 + h + 0.95 + d * 1.05, 0), zc = (back + z) / 2 - j * 0.14; b.beam(m.marble, p.clone().setZ(zc), q.clone().setZ(zc), z - back - j * 0.1, 0.46, pick(TURA, 7210 + j * 3 + s), { bevel: 0.05 }); }
  b.within(frame(v3(0, y0 + h + 0.16, z + 0.06)), () => wingedSun(b, m, frame(v3(0, 0, 0)), 1.5));
}

function buildQueens(a: Antik) {
  const { b, m } = a;
  QUEENS.forEach((q, i) => {
    const red = i === 1, top = QT * 0.84;
    casing(b, m, { c: q, H: QH, h: QT, top, course: [0.34, 0.28], len: 0.7, seed: 7300 + i * 50, mat: (y) => (red || y < 0.35 ? m.clay : m.marble), tone: (y, s) => (red || y < 0.35 ? pick(GRANITE, s) : pick(TURA, s)) });
    pyramidion(b, m.gold, q.clone().setY(q.y + top), QH * 0.16 + 0.03, QT * 0.16 + 0.03, 0xffc64e);
    if (!b.far) for (let f = 0; f < 4; f++) b.within(frame(v3(q.x, 0, q.z), (f * Math.PI) / 2), () => { for (let k = 0; k < 5; k++) b.slab(m.marble, -QH - 0.2 + k * 0.95, -QH - 0.22 + (k + 1) * 0.95, -0.04, 0.06, QH - 0.05, QH + 0.22, pick(SAND, k + f * 7 + i * 40).multiplyScalar(0.86), { bev: 0.012 }); });
    else b.slab(m.marble, q.x - QH - 0.2, q.x + QH + 0.2, -0.04, 0.06, q.z - QH - 0.2, q.z + QH + 0.2, pick(SAND, i).multiplyScalar(0.86));
    // Kapelle vor jeder Pyramide
    const z = q.z + QH + 0.12, w = 0.5;
    b.slab(m.marble, q.x - w, q.x + w, 0, 1.0, z - 0.9, z, pick(SAND, 7340 + i), { bev: 0.015 }); cavetto(b, m, q.x - w, q.x + w, z - 0.9, z, 1.0, 0.2, 7350 + i);
    b.quad(m.marble, v3(q.x - 0.2, 0.04, z + 0.006), v3(q.x + 0.2, 0.04, z + 0.006), v3(q.x + 0.2, 0.74, z + 0.006), v3(q.x - 0.2, 0.74, z + 0.006), new THREE.Color(0x2a1c14));
    if (!b.far) { for (const s of [-1, 1]) b.slab(m.clay, q.x + s * 0.25 - 0.05, q.x + s * 0.25 + 0.05, 0.02, 0.8, z, z + 0.04, pick(GRANITE, 7360 + s), { bev: 0.006 }); b.slab(m.clay, q.x - 0.34, q.x + 0.34, 0.74, 0.84, z, z + 0.05, pick(GRANITE, 7363), { bev: 0.006 }); }
  });
}

// ── Tempel ──────────────────────────────────────────

function flags(a: Antik, x0: number, x1: number, z0: number, z1: number, size: number, y: number, seed: number, dim = 0.9) {
  const { b, m } = a, s = b.far ? size * 3 : size, nz = Math.max(1, Math.round((z1 - z0) / s));
  for (let j = 0; j < nz; j++) { const n = Math.max(1, Math.round((x1 - x0) / (s * 1.2))), cut = (i: number) => (i <= 0 ? x0 : i >= n ? x1 : x0 + ((i + (hash01(seed + j * 31 + i * 7) - 0.5) * 0.4) * (x1 - x0)) / n); for (let i = 0; i < n; i++) { const id = seed + j * 57 + i * 13; b.slab(m.marble, cut(i) + 0.008, cut(i + 1) - 0.008, y - 0.13, y - hash01(id) * 0.012, lerp(z0, z1, j / nz) + 0.008, lerp(z0, z1, (j + 1) / nz) - 0.008, pick(SAND, id).multiplyScalar(dim), { bev: 0.014, low: 0.7 }); } }
}

function buildTemple(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, wall = new THREE.Color(0xe9cf9f), T = 0.5, paints = [RED, BLUE, 0x3d7a4a, 0x8a4a2a];
  flags(a, -TX + 0.3, TX - 0.3, 7.7, PZ0 + 0.1, 0.62, FLOOR, 7400);
  // Seitenmauern, laufen in die Pyramide hinein
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? TX - T : -TX, x1 = s > 0 ? TX : -TX + T;
    b.slab(m.ashlar, x0, x1, 0, WALL_H, 5.5, PZ0 + 0.3, wall, { bev: 0, tile: 1.72 }); cavetto(b, m, x0, x1, 5.5, PZ0 + 0.1, WALL_H, 0.36, 7420 + s);
    signs(t, 13, 4, 0.36, (x, y) => v3(s * (TX + 0.006), 0.75 + y, 9.95 - s * x), v3(s, 0, 0), 7430 + s, paints);
    signs(t, 9, 4, 0.34, (x, y) => v3(s * (TX - T - 0.006), 0.6 + y, 10.4 + s * x), v3(-s, 0, 0), 7450 + s, paints);
    if (!b.far) b.slab(m.marble, Math.min(s * TX, s * (TX + 0.03)), Math.max(s * TX, s * (TX + 0.03)), 0.02, 0.5, 6.5, PZ0, pick(GRANITE, 7460 + s), { bev: 0.01, tile: 2 });
  }
  // Säulengang an drei Seiten, der Hof bleibt offen
  const cols = [...[8.75, 9.85, 10.95].flatMap((z) => [v3(-2.65, 0, z), v3(2.65, 0, z)]), v3(-0.95, 0, 8.75), v3(0.95, 0, 8.75)], cy = 2.25;
  for (const [i, p] of cols.entries()) papyrusColumn(b, m, p.x, p.z, FLOOR, cy - FLOOR, 0.17, 7470 + i);
  const arch = (x0: number, x1: number, z0: number, z1: number, s: number) => b.slab(m.marble, x0, x1, cy, cy + 0.24, z0, z1, pick(SAND, s), { bev: 0.012, under: true });
  for (const s of [-1, 1]) arch(s * 2.65 - 0.18, s * 2.65 + 0.18, 8.57, PZ0 + 0.1, 7480 + s); arch(-2.47, 2.47, 8.57, 8.93, 7483);
  const roof = (x0: number, x1: number, z0: number, z1: number, n: number, s: number) => { for (let i = 0; i < (b.far ? 1 : n); i++) { const k = b.far ? 1 : n; b.slab(m.marble, lerp(x0, x1, i / k) + 0.005, lerp(x0, x1, (i + 1) / k) - 0.005, cy + 0.24, cy + 0.42, z0, z1, pick(SAND, s + i), { bev: 0.012, under: true }); } };
  roof(-TX + T, TX - T, 5.7, 9.0, 8, 7490); roof(-TX + T, -2.42, 9.0, PZ0 + 0.1, 2, 7500); roof(2.42, TX - T, 9.0, PZ0 + 0.1, 2, 7510);
  for (const s of [-1, 1]) for (let k = 0; k < (b.far ? 1 : 9); k++) { const n = b.far ? 1 : 9, z0 = lerp(9.0, PZ0, k / n), z1 = lerp(9.0, PZ0, (k + 1) / n); b.quad(m.marble, v3(s * 2.465, cy + 0.03, s > 0 ? z0 : z1), v3(s * 2.465, cy + 0.03, s > 0 ? z1 : z0), v3(s * 2.465, cy + 0.21, s > 0 ? z1 : z0), v3(s * 2.465, cy + 0.21, s > 0 ? z0 : z1), new THREE.Color([BLUE, 0xe9b44c, RED][k % 3])); }
  // Scheintür aus Granit am Fuß der Pyramide, davor die Opfertafel
  b.within(frame(v3(0, FLOOR, 7.72)), () => {
    b.slab(m.clay, -0.85, 0.85, 0, 1.95, -0.4, 0, pick(GRANITE, 7520), { bev: 0.02 }); for (const [k, w] of [0.55, 0.38, 0.2].entries()) b.slab(m.clay, -w, w, 0.02, 1.5 - k * 0.14, 0, 0.02 + k * 0.012, k === 2 ? new THREE.Color(0x3a221a) : pick(GRANITE, 7521 + k), { bev: 0.004 });
    cavetto(b, m, -0.85, 0.85, -0.4, 0, 1.95, 0.22, 7525); signs(t, 1, 5, 0.22, (x, y) => v3(-0.7 + x, 0.2 + y, 0.006), v3(0, 0, 1), 7526, [0xf0c878], false); signs(t, 1, 5, 0.22, (x, y) => v3(0.7 + x, 0.2 + y, 0.006), v3(0, 0, 1), 7536, [0xf0c878], false); wingedSun(b, m, frame(v3(0, 1.72, 0.02)), 1.2);
  });
  b.within(frame(ALTAR), () => { batter(b, m.marble, -0.42, 0.42, -0.42, 0.42, 0, 0.78, 0.07, pick(TURA, 7540)); cavetto(b, m, -0.35, 0.35, -0.35, 0.35, 0.78, 0.18, 7541); b.lathe(m.bronze, [[0.1, 0.95], [0.3, 1.02], [0.36, 1.12], [0.33, 1.13], [0.001, 1.05]], 20, () => new THREE.Color(BRONZE)); });
  offering(b, m, v3(-1.5, FLOOR, 9.6), 0.24, 7550); offering(b, m, v3(1.55, FLOOR, 9.5), 0.24, 7551); amphora(b, m, v3(-1.75, FLOOR, 10.2), 0.6, 7552); amphora(b, m, v3(1.8, FLOOR, 10.1), 0.55, 7553);
}

function buildPylon(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, TOP = 5.1, LEAN = 0.34, wall = new THREE.Color(0xecd3a4), paints = [RED, BLUE, 0x3d7a4a];
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? 0.98 : -5.15, x1 = s > 0 ? 5.15 : -0.98;
    batter(b, m.ashlar, x0, x1, PZ0, PZ1, 0, TOP, LEAN, wall); cavetto(b, m, x0 + LEAN, x1 - LEAN, PZ0 + LEAN, PZ1 - LEAN, TOP, 0.5, 7600 + s);
    const F = (x: number, y: number) => v3(x, y, PZ1 - (LEAN * y) / TOP + 0.01), xc = (x0 + x1) / 2, tilt = -Math.atan(LEAN / TOP);
    // Rundstäbe an den Kanten
    if (!b.far) for (const e of [x0, x1]) { const q = e === x0 ? 1 : -1; b.tube(m.marble, [v3(e, 0, PZ1), v3(e + q * LEAN, TOP, PZ1 - LEAN)], [0.055], shade(RED, 3), 8); }
    // Großer Falke, zum Tor gewandt, darüber und darunter bemalte Friese
    falcon(b, m, frame(F(xc - s * 0.15, 1.2), 0, tilt), 2.1, -s);
    const nrm = v3(0, 0.06, 1).normalize();
    signs(t, 9, 1, 0.32, (x, y) => F(xc + x, 0.72 + y), nrm, 7610 + s, paints, false); signs(t, 8, 1, 0.34, (x, y) => F(xc + x, 4.42 + y), nrm, 7630 + s, paints, false);
    signs(t, 1, 6, 0.34, (x, y) => F(xc + s * 1.45 + x, 1.55 + y), nrm, 7650 + s, paints); signs(t, 1, 6, 0.34, (x, y) => F(xc - s * 1.32 + x, 1.55 + y), nrm, 7670 + s, paints);
    for (const [k, y] of [0.6, 1.16, 4.32].entries()) { const i = (LEAN * y) / TOP + 0.06, y1 = y + 0.06, j = (LEAN * y1) / TOP + 0.06; b.quad(m.marble, F(x0 + i, y), F(x1 - i, y), F(x1 - j, y1), F(x0 + j, y1), new THREE.Color([BLUE, RED, BLUE][k])); }
    b.quad(m.marble, F(x0, 0).add(v3(0, 0, 0.004)), F(x1, 0).add(v3(0, 0, 0.004)), F(x1 - 0.034, 0.52).add(v3(0, 0, 0.004)), F(x0 + 0.034, 0.52).add(v3(0, 0, 0.004)), new THREE.Color(0x9c5f49), 2);
    // Torpfosten
    b.slab(m.marble, s > 0 ? 0.74 : -1.34, s > 0 ? 1.34 : -0.74, 0, 2.75, PZ0 + 0.14, PZ1 - 0.12, pick(TURA, 7690 + s), { bev: 0.015 });
    signs(t, 1, 6, 0.3, (x, y) => v3(s * 0.9 + x * 0.85, 0.5 + y, PZ1 - 0.114), v3(0, 0, 1), 7692 + s, paints, false);
  }
  b.slab(m.marble, -1.4, 1.4, 2.72, 3.32, PZ0 + 0.16, PZ1 - 0.1, pick(TURA, 7695), { bev: 0.015, under: true }); cavetto(b, m, -1.4, 1.4, PZ0 + 0.16, PZ1 - 0.1, 3.32, 0.42, 7696);
  wingedSun(b, m, frame(v3(0, 3.02, PZ1 - 0.08)), 2.1);
  for (const s of [-1, 1]) obelisk(t, a, v3(s * 3.1, 0, 14.75), 5.9, 7700 + s * 20);
  flags(a, -0.95, 0.95, PZ0, 19.0, 0.5, 0.1, 7720, 0.86);
  for (const [i, z] of [15.95, 17.55].entries()) for (const s of [-1, 1]) sphinx(b, m, frame(v3(s * 2.35, 0, z), (-s * Math.PI) / 2).multiply(new THREE.Matrix4().makeScale(0.66, 0.66, 0.66)), 7730 + i * 3 + s, { stone: 0xe2c48e });
  for (const f of FIRES) b.within(frame(f), () => { b.slab(m.marble, -0.2, 0.2, 0, 0.12, -0.2, 0.2, pick(GRANITE, 7750), { bev: 0.015 }); b.lathe(m.marble, [[0.12, 0.12], [0.075, 0.3], [0.07, 0.85], [0.15, 1.05], [0.001, 1.05]], 14, (_q, k) => new THREE.Color(k < 3 ? 0xf0dcae : TURQUOISE)); b.lathe(m.bronze, [[0.05, 1.04], [0.2, 1.1], [0.29, 1.22], [0.265, 1.23], [0.001, 1.14]], 20, () => new THREE.Color(BRONZE)); });
}

// ── Großer Sphinx, Speicher, See ────────────────────

function buildGranary(t: UrzeitBuilder, a: Antik) {
  const { b, m, bronze } = a, far = b.far;
  SILOS.forEach((p, i) => b.within(frame(p, [-0.1, 0, 0.12][i]), () => {
    const r = 1.05, h = 2.75, prof = range(0, 1, far ? 5 : 16).map((k): [number, number] => [r * Math.sqrt(Math.max(0.0001, 1 - Math.pow(k, 2.3))) * (1 - 0.04 * k), h * k]);
    b.slab(m.marble, -1.18, 1.18, -0.05, 0.12, -1.18, 1.18, pick(MUD, i), { bev: 0.03 });
    b.lathe(bronze.plaster, prof, far ? 30 : 36, (q, k) => new THREE.Color(0xe9c997).multiplyScalar(0.9 + 0.12 * soft(q * 3 + i * 9, prof[k][1] * 3 + 10, 7800) + 0.04 * (k % 2)), 2.2);
    // Bemaltes Band: Felder mit scharfen Kanten, dem Bauch nach geneigt
    const wide = (y: number) => r * Math.sqrt(1 - Math.pow(y / h, 2.3)) * (1 - 0.04 * (y / h)) + 0.012, N = far ? 9 : 18;
    for (let k = 0; k < N; k++) { const q = (e: number) => ((k + e) / N) * TAU; for (const e of far ? [0] : [0, 0.5]) { const q0 = q(e), q1 = q(far ? 1 : e + 0.5); b.quad(m.marble, pol(q0, wide(1.34), 1.34), pol(q1, wide(1.34), 1.34), pol(q1, wide(1.6), 1.6), pol(q0, wide(1.6), 1.6), new THREE.Color(k % 2 ? RED : 0xf4e6c6)); } }
    b.lathe(m.clay, [[0.2, h - 0.12], [0.24, h + 0.02], [0.18, h + 0.06], [0.001, h + 0.1]], 14, () => pick(MUD, i + 8));
    // Luke unten, Einfüllöffnung oben mit Leiter
    for (const [y, w, hh, z] of [[0.3, 0.24, 0.5, 1.03], [2.0, 0.2, 0.36, 0.7]] as const) { b.slab(m.wood, -w - 0.06, w + 0.06, y - 0.05, y + hh + 0.06, z - 0.35, z + 0.02, shade(0x9a6a40, i), { bev: 0.01 }); b.slab(m.wood, -w, w, y, y + hh, z, z + 0.05, shade(i % 2 ? BLUE : RED, i + 3, 0.05), { bev: 0.008 }); if (!far) b.blob(m.bronze, v3(0, y + hh * 0.5, z + 0.07), 0.035, 0.035, 0.03, new THREE.Color(BRONZE), 1, 1, 0, 8, 5); }
    const f = v3(0.42, 0.1, 1.5), q = v3(0.3, 2.25, 0.62), n = far ? 3 : 8; for (const s of [-1, 1]) b.beam(m.wood, f.clone().add(v3(s * 0.17, 0, 0)), q.clone().add(v3(s * 0.15, 0, 0)), 0.045, 0.05, shade(OAK, s + i), { bevel: 0.15 }); for (let k = 0; k < n; k++) { const c = f.clone().lerp(q, (k + 0.6) / n); b.beam(m.wood, c.clone().add(v3(-0.2, 0, 0)), c.clone().add(v3(0.2, 0, 0)), 0.035, 0.035, shade(OAK, k), { bevel: 0.1 }); }
  }));
  // Korn: Haufen auf der Matte, Körbe, Krüge
  b.within(frame(v3(8.6, 0, 12.85), 0.2), () => { b.slab(m.wood, -0.85, 0.85, 0, 0.03, -0.6, 0.6, shade(0xd6b06a, 1), { bev: 0.004 }); b.grid(m.clay, range(0, TAU, far ? 7 : 30), range(0, 1, far ? 2 : 9), (q, k) => ({ p: pol(q, 0.62 * (1 - k) * (1 + 0.08 * Math.sin(q * 3)) + 0.001, 0.03 + 0.46 * Math.pow(k, 1.15)), uv: [q, k * 3], c: shade(0xe8b64c, Math.round(q * 9) + Math.round(k * 40), 0.12) }), { closed: true }); if (!far) for (let i = 0; i < 110; i++) { const q = hash01(i) * TAU, r = 0.4 + hash01(i + 3) * 0.4; b.blob(m.clay, pol(q, r, 0.045 + Math.max(0, 0.46 * (1 - r / 0.62))), 0.018, 0.012, 0.028, shade(0xf0c25a, i, 0.14), i, 1, 0, 5, 3); } });
  for (const [i, [x, z]] of ([[7.0, 12.4], [6.5, 12.9], [11.2, 12.75]] as const).entries()) b.within(frame(v3(x, 0, z)), () => { basket(t, 0.27, 0.36, 7820 + i, false, 0xe0b050); b.blob(m.clay, v3(0, 0.33, 0), 0.23, 0.1, 0.23, shade(0xe8b64c, i), i, 1, 0.03, 12, 6); });
  amphora(b, m, v3(11.9, 0, 12.5), 0.75, 7830); amphora(b, m, v3(12.35, 0, 12.35), 0.66, 7831); amphora(b, m, v3(5.95, 0, 11.6), 0.7, 7832);
}

function buildLake(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, far = b.far, stone = (s: number) => pick(SAND, s);
  b.quad(m.marble, v3(LX0, 0.05, LZ1), v3(LX1, 0.05, LZ1), v3(LX1, 0.05, LZ0), v3(LX0, 0.05, LZ0), new THREE.Color(0x4f8a80));
  // Einfassung aus Quadern; rechts vorn eine Kerbe für den Überlauf
  const run = (x0: number, x1: number, z0: number, z1: number, seed: number) => { const along = x1 - x0 > z1 - z0, l = along ? x1 - x0 : z1 - z0, n = far ? 1 : Math.max(1, Math.round(l / 0.85)); for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, h = RIM_H - hash01(seed + i) * 0.012, g = far ? 0 : 0.005; b.slab(m.marble, along ? lerp(x0, x1, p) + g : x0, along ? lerp(x0, x1, q) - g : x1, 0, h, along ? z0 : lerp(z0, z1, p) + g, along ? z1 : lerp(z0, z1, q) - g, stone(seed + i), { bev: 0.025 }); } };
  run(LX0 - RIM_W, LX1 + RIM_W, LZ0 - RIM_W, LZ0, 7900); run(LX0 - RIM_W, LX1 + RIM_W, LZ1, LZ1 + RIM_W, 7920); run(LX0 - RIM_W, LX0, LZ0, LZ1, 7940);
  const n0 = OVERFLOW[0].z - 0.14, n1 = OVERFLOW[0].z + 0.14; run(LX1, LX1 + RIM_W, LZ0, n0, 7950); run(LX1, LX1 + RIM_W, n1, LZ1, 7960); b.slab(m.marble, LX1, LX1 + RIM_W, 0, WATER - 0.02, n0, n1, stone(7970), { bev: 0 });
  // Anlegestelle mit Stufen, Poller mit Bronzering
  b.slab(m.marble, LC.x - 0.75, LC.x + 0.75, 0, 0.24, LZ1 + RIM_W, LZ1 + RIM_W + 0.32, stone(7971), { bev: 0.02 });
  for (const s of [-1, 1]) b.within(frame(v3(LC.x + s * 1.05, RIM_H - 0.02, LZ1 + RIM_W / 2)), () => { b.lathe(m.marble, [[0.1, 0], [0.085, 0.2], [0.12, 0.28], [0.1, 0.36], [0.001, 0.4]], 14, (_q, k) => new THREE.Color(k > 1 ? BLUE : 0xf0dcae)); });
  // Brunnenhaus mit Löwenkopf
  b.within(frame(v3(LION.x, 0, LZ0 - RIM_W / 2)), () => { batter(b, m.marble, -0.55, 0.55, -0.35, 0.22, 0, 1.45, 0.05, stone(7975)); cavetto(b, m, -0.5, 0.5, -0.3, 0.17, 1.45, 0.24, 7976); });
  lionHead(b, m.bronze, LION.clone().add(v3(0, 0, -0.06)), 0.24);
  drainChannel(b, m, OVERFLOW.slice(1), 0.24, 7980);
  // Seerosen in den Ecken, außerhalb der Fahrbahn
  for (let i = 0; i < 20; i += far ? 3 : 1) { const c = i % 4, x = (c % 2 ? LX1 - 0.25 : LX0 + 0.25) + (c % 2 ? -1 : 1) * hash01(i + 7985) * 0.75, z = (c > 1 ? LZ1 - 0.25 : LZ0 + 0.25) + (c > 1 ? -1 : 1) * hash01(i + 7986) * 0.5, r = 0.11 + hash01(i) * 0.07; if (Math.abs(x - LION.x) < 0.5 && z < 10 || (x > LX1 - 0.5 && Math.abs(z - 12.3) < 0.3) || Math.hypot(x - DIP.x, z - DIP.z) < 0.35) continue; b.within(frame(v3(x, WATER + 0.012, z), i), () => { b.grid(m.plant, range(0.25, TAU - 0.05, far ? 5 : 12), [0.001, 1], (q, k) => ({ p: pol(q, k * r, 0.004 * k), uv: [q, k], c: shade(0x5f8f4a, i, 0.15) }), { flip: true }); if (!far && i % 3 === 0) for (let k = 0; k < 10; k++) b.within(frame(v3(0, 0.01, 0), k * 0.66, k % 2 ? 0.5 : 0.95), () => b.blob(m.plant, v3(0, 0.06, 0), 0.018, 0.06, 0.008, shade(k % 2 ? 0xf6e6f0 : 0x7f9ee0, k, 0.05), k, 1, 0, 5, 3)); }); }
  // Schaduf: Gestell aus zwei Pfeilern, Trog aus Stein, Rinne und Beet
  b.within(frame(v3(S0.x, 0, S0.z), YAW_DIP), () => { b.slab(m.marble, -0.55, 0.55, 0, 0.14, -0.3, 0.3, stone(8000), { bev: 0.02 }); b.lathe(m.wood, [[0.12, 0.14], [0.1, S0.y - 0.16], [0.001, S0.y - 0.16]], 10, () => shade(OAK, 8002)); });
  b.within(frame(v3(TROUGH.x, 0, TROUGH.z)), () => { const w = 0.42; for (const s of [-1, 1]) { b.slab(m.marble, s * w - 0.07, s * w + 0.07, 0, 0.52, -w, w, stone(8004 + s), { bev: 0.012 }); if (s < 0) b.slab(m.marble, -w, w, 0, 0.52, -w - 0.07, -w + 0.07, stone(8007), { bev: 0.012 }); else b.slab(m.marble, -w, w, 0, 0.31, w - 0.07, w + 0.07, stone(8008), { bev: 0.012 }); } b.slab(m.marble, -w, w, 0, 0.27, -w, w, new THREE.Color(0x8a7a5c), { bev: 0 }); });
  for (let i = 0; i < CHANNEL.length - 1; i++) { const p = CHANNEL[i], q = CHANNEL[i + 1], d = q.clone().sub(p).setY(0).normalize(), s = v3(d.z, 0, -d.x); for (const e of [-1, 1]) b.beam(m.marble, p.clone().addScaledVector(s, e * 0.17).setY(p.y / 2 + 0.02), q.clone().addScaledVector(s, e * 0.17).setY(q.y / 2 + 0.02), 0.09, p.y + 0.1, stone(8010 + i * 3 + e), { bevel: 0.08 }); b.beam(m.marble, p.clone().setY(p.y - 0.09), q.clone().setY(q.y - 0.09), 0.28, 0.1, new THREE.Color(0x9a8862), { bevel: 0 }); }
  b.grid(m.clay, range(0, TAU, far ? 8 : 26), [0.001, 0.5, 0.85, 1], (q, k) => { const r = 0.85 * k; return { p: v3(BED.x + Math.sin(q) * r * 1.1, k > 0.9 ? 0.02 : 0.055 + 0.02 * Math.sin(q * 5), BED.z + Math.cos(q) * r * 0.8), uv: [Math.sin(q) * k * 2, Math.cos(q) * k * 2], c: new THREE.Color(0x6e5236) }; }, { closed: true, flip: true });
  for (let k = 0; k < (far ? 8 : 34); k++) { const q = hash01(k + 8030) * TAU, r = 0.25 + hash01(k + 8031) * 0.5; tuft(b, t.m.parts, BED.x + Math.sin(q) * r, BED.z + Math.cos(q) * r * 0.75, 0.3 + hash01(k) * 0.2, 8040 + k, k % 5 === 0 ? 0x6f8fe0 : k % 7 === 0 ? 0xfaf4e4 : undefined); }
}

// ── Abläufe ─────────────────────────────────────────

/** Barke: liegt an, setzt Segel, fährt eine Runde, holt das Segel ein und legt wieder an. */
const T = 56, RX = 1.75, RZ = 1.02, sail = (u: number) => track(u, [[3, 0.06], [7, 1], [45, 1], [50, 0.06]]);
function sailing(t: number): { p: V; ry: number; roll: number } {
  const u = cycle(t, T), k = clamp((u - 6) / 45, 0, 1), way = k - Math.sin(k * TAU) / TAU * 0.75, q = way * TAU;
  return { p: v3(RX * Math.sin(q), 0.012 * Math.sin(t * 1.3), RZ * Math.cos(q)), ry: Math.atan2(RX * Math.cos(q), -RZ * Math.sin(q)), roll: 0.02 * Math.sin(t * 1.1) + 0.035 * Math.sin(Math.PI * k) };
}
const HOME = v3(LC.x, WATER + 0.02, LC.z);

/** Schaduf: senken, schöpfen, heben, schwenken, ausgießen, zurück. */
const TS = 20, yaw = (u: number) => track(u, [[6.6, YAW_DIP], [9.6, YAW_POUR], [14.2, YAW_POUR], [17.4, YAW_DIP]]);
/** Höhe der Armspitze. */
const tipY = (u: number) => track(u, [[0.6, 2.95], [2.8, WATER + ROD + 0.1], [3.9, WATER + ROD + 0.1], [6.4, 2.95], [9.8, 2.95], [10.8, 2.55], [13.2, 2.55], [14.2, 2.95]]);
const tilting = (u: number) => track(u, [[10.8, 0], [11.7, 2.0], [12.7, 2.0], [13.4, 0]]);
const reach = (u: number) => { const dy = tipY(u) - S0.y, r = Math.sqrt(ARM * ARM - dy * dy), y = yaw(u); return v3(S0.x + Math.sin(y) * r, tipY(u) - ROD, S0.z + Math.cos(y) * r); };
const PAIL_H = 0.34;

function buildPail(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a;
  b.lathe(m.clay, [[0.001, 0], [0.12, 0.01], [0.19, 0.14], [0.17, PAIL_H], [0.15, PAIL_H], [0.15, 0.2], [0.001, 0.18]], 18, (_q, k) => new THREE.Color(k > 4 ? 0x6f9ca6 : 0xa8683c));
  b.tube(m.wood, range(0, Math.PI, 8).map((q) => v3(Math.cos(q) * 0.165, PAIL_H - 0.02 + Math.sin(q) * 0.2, 0)), [0.014], shade(OAK, 1), 6);
  if (t.hi) b.blob(m.bronze, v3(0, PAIL_H + 0.18, 0), 0.03, 0.03, 0.03, new THREE.Color(BRONZE), 1, 1, 0, 8, 5);
}

/** Vorgemerkte Arbeitsplätze: am Opferaltar, an der Anlegestelle, vor den Kornspeichern. */
export const PYRAMIDE_WORK: WorkSpot[] = [
  { at: [0, 11.0], y: FLOOR, face: Math.PI, job: 'Opfergaben auf den Altar legen und das Feuer hüten', path: [[0, 18.6], [0, 11.0]] },
  { at: [LC.x, 14.3], face: Math.PI, job: 'die Sonnenbarke festmachen und beladen', path: [[LC.x + 0.4, 15.4], [LC.x, 14.3]] },
  { at: [9.75, 13.35], face: Math.PI, job: 'Korn messen und in die Speicher füllen', path: [[9.9, 14.9], [9.75, 13.35]] },
];

const S: AntikYard = {
  key: 'pyramide-1', distance: 90,
  fires: [{ at: ALTAR.clone().add(v3(0, 1.08, 0)), r: 0.24, h: 0.75, light: 5 }, ...FIRES.map((p) => ({ at: p.clone().setY(1.18), r: 0.2, h: 0.62, light: 4 }))],
  flags: [-4.15, -2.05, 2.05, 4.15].map((x, i) => ({ at: v3(x, 0, 13.68), top: 7.0, len: 1.5, h: 0.42, dir: x < 0 ? -1 : 1, color: [RED, BLUE, BLUE, RED][i] }) as const),
  fill: (t, a) => {
    const { b, m } = a;
    b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xc4a06a), 0.45 * spot(x, z, 0, 12, 9)); }, 0.9, (x, z) => 0.6 + 0.4 * Math.max(spot(x, z, 0, 13, 8), spot(x, z, 9.5, 12, 5), spot(x, z, -10, 13, 4.5), smoothstep(14.6 - Math.max(Math.abs(x - C.x), Math.abs(z - C.z)), 0, 2.4)));
    buildPyramid(a); buildQueens(a); buildTemple(t, a); buildPylon(t, a); buildGranary(t, a); buildLake(t, a);
    // Der große Sphinx neben der Pyramide, mit eigener Opferstele zwischen den Pranken
    b.within(frame(v3(-15.0, 0, 0.2)).multiply(new THREE.Matrix4().makeScale(2.05, 2.05, 2.05)), () => { sphinx(b, m, frame(v3(0, 0, 0)), 8100, { stone: 0xe0bd84, old: true, plinth: 0.1 }); b.slab(m.clay, -0.13, 0.13, 0.1, 0.55, 1.02, 1.08, pick(GRANITE, 8101), { bev: 0.01 }); signs(t, 2, 4, 0.085, (x, y) => v3(x, 0.15 + y, 1.084), v3(0, 0, 1), 8102, [0xf0c878], false); });
    PALMS.forEach(([x, z, h, k], i) => palm(a, v3(x, 0, z), h, k, 8200 + i * 37));
    dressYard(t, R, rim, 170, 230, (x, z) => Math.hypot(x, z) < R - 0.35 && Math.max(Math.abs(x - C.x), Math.abs(z - C.z)) > H + 0.8 && !QUEENS.some((q) => Math.abs(x - q.x) < QH + 0.4 && Math.abs(z - q.z) < QH + 0.5) && !(Math.abs(x) < 5.4 && z > 5) && !(x > LX0 - 0.6 && x < LX1 + 1.4 && z > LZ0 - 0.7 && z < 15.6) && !(x > 5.6 && x < 13.6 && z > 9 && z < 15) && Math.abs(x + 15) > 1.5);
  },
  moving: [
    { name: 'barke', at: HOME, build: (t, a) => barque(t, a), move: (o, t) => { const s = sailing(t); o.position.copy(s.p); o.rotation.set(0, s.ry, s.roll, 'YXZ'); } },
    { name: 'barkensegel', at: HOME, build: (_t, a) => barqueSail(a), move: (o, t) => { const s = sailing(t), q = sail(cycle(t, T)); o.rotation.set(0, s.ry, s.roll, 'YXZ'); o.position.copy(s.p).add(v3(0, 1.73, 0.4).applyEuler(o.rotation)); o.scale.set(1, q, 0.3 + 0.7 * q); } },
    {
      name: 'schaduf', at: S0,
      build: (t, a) => { const { b, m } = a; b.beam(m.wood, v3(0, 0, -BACK - 0.1), v3(0, 0, ARM + 0.08), 0.1, 0.12, shade(OAK, 8301), { w1: 0.06, h1: 0.07, bevel: 0.2 }); b.blob(m.clay, v3(0, -0.02, -BACK), 0.24, 0.22, 0.27, shade(0xb98a5c, 1), 3, 0.9, 0.05, 14, 9); if (t.hi) { t.coil(v3(0, 0, -BACK + 0.24), v3(0, 0, 1), 0.075, 5, 0.014, 3); t.coil(v3(0, 0, ARM), v3(0, 0, 1), 0.05, 4, 0.012, 4); } b.beam(m.wood, v3(-0.17, -0.02, 0), v3(0.17, -0.02, 0), 0.07, 0.07, shade(0x8a6340, 2), { bevel: 0.2 }); b.lathe(m.bronze, [[0.11, -0.2], [0.13, -0.12], [0.001, -0.1]], 12, () => new THREE.Color(BRONZE)); },
      move: (o, t) => { const u = cycle(t, TS); o.rotation.set(-Math.asin((tipY(u) - S0.y) / ARM), yaw(u), 0, 'YXZ'); },
    },
    { name: 'schadufstange', at: v3(0, 0, 0), build: (_t, a) => a.b.tube(a.m.wood, [v3(0, PAIL_H + 0.16, 0), v3(0, ROD, 0)], [0.02], shade(0xc89a62, 1), 6), move: (o, t) => { o.position.copy(reach(cycle(t, TS))); } },
    { name: 'schadufeimer', at: v3(0, 0, 0), build: (t, a) => buildPail(t, a), move: (o, t) => { const u = cycle(t, TS), q = tilting(u); o.rotation.set(0, YAW_POUR, 0, 'YXZ'); o.rotation.z = -q; o.position.copy(reach(u)).add(v3(0, PAIL_H + 0.16, 0)).sub(v3(0, PAIL_H + 0.16, 0).applyEuler(o.rotation)); } },
  ],
};

export const pyramideModel = (kit: BauKit, far = false): THREE.Group => {
  const g = antikModel(kit, far, S);
  for (const p of S.moving!) { const o = g.getObjectByName(p.name); if (o) p.move(o, 0); }
  return g;
};

/** Lichtblitz auf der Goldspitze: vierstrahliger Stern, nur bei Sonne. */
function glint(g: THREE.Group, day: DaylightState, anims: Anim[]) {
  const shine = 1 - day.nightFactor;
  if (typeof document === 'undefined' || shine < 0.2) return;
  const c = document.createElement('canvas'), n = (c.width = c.height = 128), x = c.getContext('2d')!, img = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = Math.abs(i - 63.5) / 63.5, v = Math.abs(j - 63.5) / 63.5, d = Math.hypot(u, v), k = clamp((Math.exp(-d * 11) + 0.55 * Math.exp(-u * 60 - v * 3.2) + 0.55 * Math.exp(-v * 60 - u * 3.2)) * smoothstep(1 - d, 0, 0.4), 0, 1), o = (j * n + i) * 4; img.data.set([255, 236, 190, k * 255], o); }
  x.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.position.set(C.x, C.y + TALL + 0.02, C.z); live(s); g.add(s);
  anims.push((t) => { const u = cycle(t, 7.5), k = 0.35 + 0.65 * Math.exp(-Math.pow((u - 3.2) / 0.75, 2)); s.material.opacity = shine * k * 0.9; s.material.rotation = 0.12 * Math.sin(t * 0.5); s.scale.setScalar(1.6 + 2.4 * k); });
}

/** Pyramide fürs Spiel: dazu Wasser im See, Zu- und Überlauf, Wasser des Schaduf und der Glanz der Spitze. */
export function buildPyramide(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), m = antikMaterials(kit), run = waterMaterial(anims, 1.0);
  const from = v3(LION.x, WATER, LION.z + 0.5), lake = sheet([[LX0 - from.x, LZ0 - from.z], [LX1 - from.x, LZ0 - from.z], [LX1 - from.x, LZ1 - from.z], [LX0 - from.x, LZ1 - from.z]], poolMaterial(anims, 0x458f8e, 0.1));
  lake.position.copy(from); g.add(lake);
  g.add(ribbon(spout(LION.clone().add(v3(0, -0.02, 0)), v3(0, 0, 1), 0.5, LION.y - WATER), 0.13, run), ribbon(OVERFLOW.slice(0, 3).map((p) => p.clone().add(v3(0, 0.02, 0))), 0.22, run), drainWater(OVERFLOW.slice(1), 0.24, run));
  // Schaduf: Strahl aus dem Eimer, das Wasser läuft durch die Rinne und versickert im Beet
  const stream = streamMaterial(anims, 0x7a9ea4, 2), path = [TROUGH.clone().setY(0.37).add(v3(0, 0, -0.3)), TROUGH.clone().setY(0.37), ...CHANNEL, v3(BED.x + 0.05, 0.09, BED.z - 0.25)].map((p) => p.clone()), len = wayLength(path);
  g.add(ribbon(path, (k) => (k < 0.2 ? 0.55 : k > 0.95 ? 0.5 : 0.25), stream.mat));
  glint(g, daylight, anims);
  const beam = jet(0.045, run); g.add(beam);
  const wet = piece(g, (b) => b.grid(m.soil, range(0, TAU, 20), [0.001, 0.6, 1], (q, k) => ({ p: pol(q, 0.62 * k, 0), uv: [Math.sin(q) * k, Math.cos(q) * k], c: new THREE.Color(0x3a2a1c), a: 0.9 * (1 - k * k) }), { closed: true, flip: true }));
  wet.position.set(BED.x, 0.085, BED.z);
  anims.push((t) => {
    const u = cycle(t, TS), on = u > 11.2 && u < 12.9, p = reach(u);
    beam.visible = on;
    if (on) { beam.position.set(TROUGH.x, p.y + PAIL_H, TROUGH.z); beam.scale.y = Math.max(0.05, p.y + PAIL_H - 0.36); }
    stream.set(track(u, [[11.4, 0], [15.5, len + 0.3]]), track(u, [[12.9, -0.1], [18.2, len + 0.35]]));
    wet.scale.setScalar(0.55 + 0.45 * track(u, [[0, 0.5], [3, 0], [14.5, 0], [17.5, 1], [20, 0.5]]));
  });
  return g;
}
