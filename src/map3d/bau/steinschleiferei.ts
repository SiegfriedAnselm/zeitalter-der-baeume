// Steinschleiferei (Epoche 4, s_polisher): Säulenschleifbank nach Theodoros von Samos, dessen Säulen laut Plinius so genau in den Lagern lagen, dass ein
// Kind sie drehen konnte. Aus dem oberen Schlitz der Halle rollt eine raue Säule die Schienen hinab, zwei Bronzeklauen fassen sie, und das
// Wasserrad dreht sie. Ein Schuh aus Sandstein fährt von links nach rechts darüber: Hinter ihm glänzt bunter Marmor. Dann senkt sich die Wiege und
// die fertige Säule rollt durch den unteren Schlitz zurück in die Halle. Jede Runde ist eine andere Sorte dran.
// Das Wasser kommt aus dem runden Hochbehälter, treibt das Rad, spült die Säule und läuft durch Trog und Rinne in den Gully.
// Alles in Metern (Platz 4 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikMaterials, BRONZE, GOLD, IVORY, lampStand, marble, OAK, type AntikMaterials } from './antike';
import { antikModel, buildAntikYard, drainChannel, drainWater, pool, stoneWall, type Antik, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { tileRoof } from './bronze';
import { spot } from './erz';
import { IRON_DARK, piece } from './esse';
import { cycle, foamMaterial, poolMaterial, ribbon, sheet, track, waterMaterial } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones, bucketWheel, letters } from './kultur';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';
import { drops, STONE } from './wasserbau';

const { lerp } = THREE.MathUtils;

const R = 3.9;
const rim = (a: number) => 3.6 + 0.1 * Math.sin(a * 3 + 1.4) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 9901) - 0.5) * 0.35;
/** Polierte Sorten: Porphyr, Cipollino, Giallo; dazu die Farben der Einlegearbeit. */
const SORTS = [0xb0433a, 0x4f9a72, 0xe6a93c], INLAY = { red: 0xa8433a, green: 0x5c9a78, gold: 0xe8b450, white: 0xf8f0df, blue: 0x5a7fa8 };

/** Halle, Schlitze (Höhe der Unterkante, lichte Höhe) und ihre Breite. */
const H = { x0: -1.42, x1: 1.98, z0: -2.95, z1: -1.2, eave: 3.25, ridge: 3.85 }, CX = (H.x0 + H.x1) / 2, SLOT = { w: 2.6, hi: 1.55, lo: 0.26, h: 0.9 };
/** Säule: Radius, halbe Länge; Schleifbank: Höhe und Lage der Achse; Rad: Mitte und Radius. */
const CR = 0.26, HL = 1.12, AX = v3(CX, 1.5, 1.35), WH = v3(-2.45, AX.y, AX.z), WR = 1.14, WW = 0.52;
/** Wege der Säulenmitte: hinein (oben) und hinaus (unten). */
const IN = [v3(CX, 2.12, -2.35), v3(CX, AX.y + 0.05, AX.z)], OUT = [v3(CX, 1.02, AX.z), v3(CX, 0.56, -2.35)];
const TOWER = v3(-2.45, 0, -1.15), TOP = 2.72, FLUME = [v3(TOWER.x, TOP + 0.13, TOWER.z + 0.4), v3(TOWER.x, TOP + 0.07, AX.z - 0.1)];
const TROUGH = { x0: CX - 1.2, x1: CX + 1.2, z: AX.z, w: 0.62, y: 0.3 }, DRAIN = [v3(-2.45, 0.12, 2.35), v3(-2.1, 0.1, 2.75), v3(-1.45, 0.085, 3.15)];

// ── Ablauf ──────────────────────────────────────────

const T = 27, SPIN = 1.5, GO = 3.4, STOP = 17.6;
const shoeX = (t: number) => { if (t < 4.6 || t > 19) return track(t, [[19, HL + 0.05], [24, -HL + 0.1]]) * (t < 4.6 ? 0 : 1) + (t < 4.6 ? -HL + 0.1 : 0); return lerp(-HL + 0.1, HL + 0.05, THREE.MathUtils.clamp((t - 4.6) / 10.4, 0, 1)); };
const shoeUp = (t: number) => track(t, [[3.5, 1], [4.4, 0], [15, 0], [15.9, 1]]);
const grip = (t: number) => track(t, [[2.7, 0], [3.4, 1], [18.8, 1], [19.4, 0]]);
const cradle = (t: number) => track(t, [[2.6, 0.05], [3.3, 0], [19.4, 0], [20.8, OUT[0].y - AX.y], [23, OUT[0].y - AX.y], [25, 0.05]]);
/** Drehwinkel der Bank: läuft an, dreht gleichmäßig, läuft aus. */
const spun = (t: number) => { const a = Math.max(0, Math.min(t, STOP + 1.2) - GO), up = Math.min(a, 1.2), off = Math.max(0, a - (STOP - GO)); return SPIN * (a - 1.2 + (up * up) / 2.4 + (1.2 - up) - (off * off) / 2.4); };
function columnAt(t: number): { p: V; q: number; on: boolean } {
  const roll = (w: V[], k: number) => { const L = w[0].distanceTo(w[1]), p = w[0].clone().lerp(w[1], k); return { p, q: (Math.sign(w[1].z - w[0].z) * k * L) / CR }; };
  if (t < 2.6) { const k = t / 2.6, r = roll(IN, k * k * (2.2 - 1.2 * k)); return { ...r, on: true }; }
  const q0 = roll(IN, 1).q;
  if (t < 20.8) return { p: AX.clone().setY(AX.y + (t < 3.4 || t > 19.4 ? cradle(t) : 0)), q: q0 + spun(t), on: true };
  const k = Math.min(1, (t - 20.8) / 3.6), r = roll(OUT, k * k * (1.8 - 0.8 * k));
  return { p: r.p, q: q0 + spun(99) + r.q, on: t < 24.4 };
}

// ── Halle ───────────────────────────────────────────

/** Einlegearbeit (opus sectile): Rauten und Dreiecke aus poliertem Stein auf dem Feld, Blick nach +Z. */
function inlay(a: Antik, x0: number, x1: number, y0: number, y1: number, z: number, n: number, seed: number) {
  const { b, m } = a, w = (x1 - x0) / n, ym = (y0 + y1) / 2, tones = [INLAY.red, INLAY.green, INLAY.gold, INLAY.blue], c = (i: number, k = 0) => shade(tones[(i + k + seed) % 4], seed + i * 3 + k, 0.06), Q = (x: number, y: number, e = 0) => v3(x, y, z + e);
  b.slab(m.marble, x0 - 0.05, x1 + 0.05, y0 - 0.05, y1 + 0.05, z - 0.03, z - 0.002, new THREE.Color(INLAY.white), { bev: 0.006, under: true });
  for (let i = 0; i < n; i++) {
    const p = x0 + i * w, r = p + w, xm = p + w / 2;
    b.quad(m.marble, Q(p, y0), Q(r, y0), Q(r, y1), Q(p, y1), c(i));
    b.quad(m.marble, Q(xm, y0, 0.004), Q(r, ym, 0.004), Q(xm, y1, 0.004), Q(p, ym, 0.004), new THREE.Color(INLAY.white));
    const k = 0.62, X = (w / 2) * k, Y = ((y1 - y0) / 2) * k; b.quad(m.marble, Q(xm, ym - Y, 0.008), Q(xm + X, ym, 0.008), Q(xm, ym + Y, 0.008), Q(xm - X, ym, 0.008), c(i, 2));
  }
}

function buildHall(a: Antik) {
  const { b, m, bronze } = a, W = H.x1 - H.x0, D = H.z1 - H.z0, zc = (H.z0 + H.z1) / 2, wall = { plaster: 0xf6ead0, T: 0.22 };
  b.slab(m.marble, H.x0 - 0.1, H.x1 + 0.1, -0.05, 0.1, H.z0 - 0.08, H.z1 + 0.12, marble(1), { bev: 0.025 });
  b.within(frame(v3(CX, 0, H.z1)), () => {
    stoneWall(a, W, H.eave, [{ x: 0, y: SLOT.lo, w: SLOT.w, h: SLOT.h, open: true }, { x: 0, y: SLOT.hi, w: SLOT.w, h: SLOT.h, open: true }], 9910, wall);
    inlay(a, -W / 2 + 0.12, W / 2 - 0.12, 2.75, 3.1, 0.035, b.far ? 5 : 9, 0);
    for (const s of [-1, 1]) for (const [i, y] of [0.3, 0.86, 1.42, 1.98].entries()) if (!b.far || i % 2) inlay(a, s * 1.555 - 0.095, s * 1.555 + 0.095, y, y + 0.4, 0.06, 1, i + 5);
  });
  // dunkles Innere, Zwischenboden
  const dark = new THREE.Color(0x2b221d), z = H.z1 - 0.72, w = SLOT.w / 2 + 0.05;
  b.quad(m.marble, v3(CX - w, 0.1, z), v3(CX + w, 0.1, z), v3(CX + w, 2.6, z), v3(CX - w, 2.6, z), dark);
  for (const y of [SLOT.lo - 0.02, SLOT.hi - 0.04]) b.quad(m.wood, v3(CX - w, y, H.z1 - 0.2), v3(CX + w, y, H.z1 - 0.2), v3(CX + w, y, z), v3(CX - w, y, z), new THREE.Color(0x6a4c35));
  b.within(frame(v3(CX, 0, H.z0), Math.PI), () => stoneWall(a, W, H.eave, [{ x: -0.9, y: 1.3, w: 0.62, h: 0.85 }, { x: 0.9, y: 1.3, w: 0.62, h: 0.85 }], 9920, wall));
  for (const s of [-1, 1]) {
    const x = s < 0 ? H.x0 : H.x1, e = H.eave - 0.01, c = new THREE.Color(wall.plaster);
    b.within(frame(v3(x, 0, zc), (s * Math.PI) / 2), () => stoneWall(a, D, H.eave, s > 0 ? [{ x: 0, y: 0.1, w: 0.85, h: 1.95, door: true }] : [{ x: 0, y: 1.3, w: 0.6, h: 0.85 }], 9930 + s, wall));
    const g = [v3(x, e, s * H.z1), v3(x, e, s * H.z0), v3(x, H.ridge, zc)]; if (s > 0) b.tri(bronze.plaster, v3(x, e, H.z1), v3(x, e, H.z0), g[2], c); else b.tri(bronze.plaster, v3(x, e, H.z0), v3(x, e, H.z1), g[2], c);
    b.within(frame(v3(x + s * 0.01, H.eave + 0.24, zc), (s * Math.PI) / 2, Math.PI / 2), () => b.lathe(m.marble, [[0.17, 0], [0.17, 0.02], [0.12, 0.03], [0.001, 0.03]], 20, (_q, k) => new THREE.Color(k > 1 ? INLAY.green : INLAY.white)));
  }
  b.slab(m.marble, H.x0 - 0.05, H.x1 + 0.05, H.eave - 0.08, H.eave, H.z1 - 0.05, H.z1 + 0.12, marble(21), { bev: 0.012, under: true });
  tileRoof(b, bronze, H.x0 - 0.16, H.x1 + 0.16, zc, D / 2, H.eave, H.ridge, 0.2, 5, 9940, 0.25);
}

// ── Schleifbank ─────────────────────────────────────

const RAILS = { hi: [-0.62, 0.62], lo: [-0.32, 0.32], cradle: [-0.88, 0.88] };
function buildBench(a: Antik) {
  const { b, m } = a, tone = (s: number) => pick(STONE, 9950 + s);
  // Schienen: oben hinein, unten hinaus
  const rail = (w: V[], xs: number[], z0: number, z1: number, s: number) => { const at = (z: number) => lerp(w[0].y, w[1].y, (z - w[0].z) / (w[1].z - w[0].z)) - CR - 0.045; for (const x of xs) { b.beam(m.wood, v3(CX + x, at(z0), z0), v3(CX + x, at(z1), z1), 0.1, 0.09, shade(0xc08a55, s + x, 0.08), { bevel: 0.12 }); b.beam(m.bronze, v3(CX + x, at(z0) + 0.043, z0), v3(CX + x, at(z1) + 0.043, z1), 0.05, 0.014, new THREE.Color(BRONZE), { bevel: 0 }); } return at; };
  const hi = rail(IN, RAILS.hi, H.z1 - 0.6, AX.z - 0.14, 1), lo = rail(OUT, RAILS.lo, H.z1 - 0.6, AX.z + 0.14, 5);
  for (const x of RAILS.hi) for (const z of [-0.35, 0.85]) { b.beam(m.wood, v3(CX + x, 0, z), v3(CX + x, hi(z) - 0.04, z), 0.09, 0.09, shade(OAK, x + z), { bevel: 0.15 }); b.slab(m.marble, CX + x - 0.11, CX + x + 0.11, -0.03, 0.07, z - 0.11, z + 0.11, tone(x * 5 + z), { bev: 0.015 }); }
  for (const x of RAILS.lo) for (const z of [-0.35, 0.55]) b.beam(m.wood, v3(CX + x, 0, z), v3(CX + x, lo(z) - 0.04, z), 0.08, 0.08, shade(OAK, x + z + 3), { bevel: 0.15 });
  for (const z of [-0.35]) b.beam(m.wood, v3(CX - 0.62, 1.0, z), v3(CX + 0.62, 1.0, z), 0.07, 0.08, shade(OAK, z + 9), { bevel: 0.15 });
  // Reitstöcke aus Marmor mit Bronzelager, darüber die Führung des Schleifschuhs
  for (const s of [-1, 1]) {
    const x = CX + s * (HL + 0.42);
    b.slab(m.marble, x - 0.2, x + 0.2, -0.04, 0.22, AX.z - 0.42, AX.z + 0.42, tone(s + 20), { bev: 0.025 });
    b.slab(m.marble, x - 0.13, x + 0.13, 0.22, AX.y + 0.24, AX.z - 0.24, AX.z + 0.24, marble(s + 30), { bev: 0.025 });
    b.slab(m.marble, x - 0.135, x + 0.135, 0.9, 1.04, AX.z - 0.245, AX.z + 0.245, new THREE.Color(s < 0 ? INLAY.green : INLAY.red), { bev: 0 });
    b.within(frame(v3(x, AX.y, AX.z), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.1, -0.17], [0.16, -0.17], [0.16, 0.17], [0.1, 0.17]], 18, () => new THREE.Color(BRONZE)));
    for (const f of [-1, 1]) b.beam(m.wood, v3(x, AX.y + 0.2, AX.z + f * 0.17), v3(x, 2.5, AX.z + f * 0.07), 0.08, 0.08, shade(OAK, s + f + 33), { bevel: 0.15 });
  }
  b.beam(m.wood, v3(CX - HL - 0.6, 2.56, AX.z), v3(CX + HL + 0.6, 2.56, AX.z), 0.12, 0.14, new THREE.Color(0xc23c2c), { bevel: 0.12 });
  // Welle vom Rad zum linken Lager und äußeres Radlager
  b.slab(m.marble, WH.x - WW / 2 - 0.34, WH.x - WW / 2 - 0.12, -0.04, AX.y + 0.14, AX.z - 0.17, AX.z + 0.17, marble(40), { bev: 0.025 });
  // Trog unter der Säule
  const { x0, x1, z, w, y } = TROUGH;
  for (const f of [-1, 1]) b.slab(m.marble, x0, x1, -0.03, y, z + f * (w / 2) - 0.05, z + f * (w / 2) + 0.05, tone(f + 50), { bev: 0.015 });
  for (const x of [x0, x1]) b.slab(m.marble, x - 0.05, x + 0.05, -0.03, y - (x === x0 ? 0.07 : 0), z - w / 2 + 0.05, z + w / 2 - 0.05, tone(x + 52), { bev: 0.015 });
}

function buildWater(a: Antik) {
  const { b, m } = a, tone = (s: number) => pick(STONE, 9970 + s);
  b.within(frame(TOWER), () => {
    const rows = b.far ? 1 : 7; for (let j = 0; j < rows; j++) arcStones(b, m.marble, { r0: 0.3, r1: 0.56, y0: (j * (TOP - 0.1)) / rows - (j ? 0 : 0.04), y1: ((j + 1) * (TOP - 0.1)) / rows, a0: j * 0.4, a1: j * 0.4 + TAU }, 0.5, tone, 9980 + j * 20, { outer: true, inner: false, bev: 0.014, ends: false });
    b.lathe(m.marble, [[0.56, TOP - 0.1], [0.68, TOP - 0.06], [0.68, TOP], [0.62, TOP + 0.02], [0.62, TOP + 0.24], [0.52, TOP + 0.24], [0.5, TOP + 0.02], [0.001, TOP + 0.02]], 30, (_q, k) => (k > 5 ? new THREE.Color(0x86a5a6) : marble(60)));
    if (!b.far) for (let i = 0; i < 18; i++) b.within(frame(pol((i / 18) * TAU, 0.622, TOP + 0.12), (i / 18) * TAU), () => b.quad(m.marble, v3(0, -0.07, 0.004), v3(0.07, 0, 0.004), v3(0, 0.07, 0.004), v3(-0.07, 0, 0.004), new THREE.Color([INLAY.red, INLAY.blue, INLAY.gold][i % 3])));
    // Bleirohr aus der Erde bis über den Rand
    b.tube(m.bronze, [v3(-0.35, 0, -0.62), v3(-0.35, TOP + 0.3, -0.62), v3(-0.3, TOP + 0.46, -0.52), v3(-0.16, TOP + 0.48, -0.3), v3(-0.08, TOP + 0.36, -0.16)], [0.055], new THREE.Color(0x9ba4ae), 10);
  });
  // Rinne zum Rad
  const [p, q] = FLUME; b.beam(m.wood, p.clone().add(v3(0, -0.07, 0)), q.clone().add(v3(0, -0.07, 0)), 0.4, 0.05, shade(0xb07c4a, 1), { bevel: 0.05 }); for (const f of [-1, 1]) b.beam(m.wood, p.clone().add(v3(f * 0.2, 0.02, 0.1)), q.clone().add(v3(f * 0.2, 0.02, 0)), 0.045, 0.2, shade(0xc08d5a, f + 3), { bevel: 0.1 });
  for (const f of [-1, 1]) b.beam(m.wood, v3(WH.x + f * 0.42, 0, -0.1), v3(WH.x + f * 0.2, TOP - 0.02, -0.1), 0.08, 0.08, shade(OAK, f + 70), { bevel: 0.15 }); b.beam(m.wood, v3(WH.x - 0.3, TOP - 0.05, -0.1), v3(WH.x + 0.3, TOP - 0.05, -0.1), 0.08, 0.08, shade(OAK, 73), { bevel: 0.15 });
  // Radgrube mit gemauertem Rand
  const g = { x: WW / 2 + 0.12, z0: AX.z - 1.05, z1: AX.z + 1.0 };
  for (const f of [-1, 1]) b.slab(m.marble, WH.x + f * g.x - 0.07, WH.x + f * g.x + 0.07, -0.03, 0.26, g.z0, g.z1, tone(f + 80), { bev: 0.02 });
  b.slab(m.marble, WH.x - g.x - 0.07, WH.x + g.x + 0.07, -0.03, 0.26, g.z0 - 0.14, g.z0, tone(83), { bev: 0.02 });
  b.quad(m.marble, v3(WH.x - g.x, 0.03, g.z1), v3(WH.x + g.x, 0.03, g.z1), v3(WH.x + g.x, 0.03, g.z0), v3(WH.x - g.x, 0.03, g.z0), new THREE.Color(0x8fa6a0));
  drainChannel(b, m, DRAIN, 0.42, 9990);
  // Verbindung vom Trog in die Radgrube und Spülrohr über der Säule
  b.beam(m.marble, v3(TROUGH.x0 + 0.02, 0.19, TROUGH.z + 0.22), v3(WH.x + g.x - 0.06, 0.15, TROUGH.z + 0.22), 0.24, 0.05, marble(85), { bevel: 0.1 });
  b.tube(m.bronze, [v3(TOWER.x + 0.5, TOP + 0.1, TOWER.z + 0.1), v3(-1.6, TOP + 0.09, -0.2), v3(-1.5, 2.35, 0.9), v3(CX - HL - 0.1, 2.28, AX.z - 0.2), v3(CX + HL, 2.26, AX.z - 0.2)], [0.032], new THREE.Color(0x9ba4ae), 8);
}

// ── Vorräte ─────────────────────────────────────────

/** Kurze Säule, Kugel, Platte aus poliertem Stein. */
function buildWares(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, tones = [INLAY.red, INLAY.green, INLAY.gold, INLAY.white, INLAY.blue], shine = m.marble;
  // Plattenständer rechts: bunte Tafeln hochkant
  b.within(frame(v3(2.95, 0, -0.45), -Math.PI / 2 + 0.25), () => {
    for (const x of [-0.7, 0.7]) { b.beam(m.wood, v3(x, 0.08, -0.3), v3(x, 0.08, 0.34), 0.1, 0.12, shade(OAK, x), { bevel: 0.15 }); b.beam(m.wood, v3(x, 0.1, -0.24), v3(x, 1.25, -0.34), 0.08, 0.08, shade(OAK, x + 1), { bevel: 0.15 }); }
    b.beam(m.wood, v3(-0.76, 1.15, -0.33), v3(0.76, 1.15, -0.33), 0.07, 0.08, shade(OAK, 4), { bevel: 0.15 });
    for (let k = 0; k < 5; k++) b.within(frame(v3((hash01(k) - 0.5) * 0.12, 0.14, -0.2 + k * 0.105), 0, -0.1), () => b.slab(shine, -0.62 + k * 0.05, 0.62 - k * 0.03, 0, 1.12 - k * 0.12, -0.03, 0.03, new THREE.Color(tones[(k * 2 + 1) % 5]), { bev: 0.008, tile: 0.8 }));
  });
  // Handschleiftisch: halb polierte Tischplatte, Reibsteine, Sandnapf
  b.within(frame(TABLE, 0.15), () => {
    for (const s of [-1, 1]) b.slab(m.marble, s * 0.38 - 0.08, s * 0.38 + 0.08, -0.03, 0.72, -0.24, 0.24, pick(STONE, s + 90), { bev: 0.02 });
    b.slab(shine, -0.6, 0.0, 0.72, 0.8, -0.36, 0.36, new THREE.Color(0xd9d2c2), { bev: 0.012, under: true }); b.slab(shine, 0.0, 0.6, 0.72, 0.8, -0.36, 0.36, new THREE.Color(INLAY.green), { bev: 0.012, under: true });
    b.blob(m.marble, v3(-0.05, 0.85, 0.05), 0.12, 0.055, 0.08, new THREE.Color(0xc79a62), 3, 0.6, 0.03, 12, 7); b.blob(m.marble, v3(-0.38, 0.84, -0.18), 0.09, 0.045, 0.07, new THREE.Color(0xb98d5c), 4, 0.6, 0.03, 10, 6);
    b.within(frame(v3(0.38, 0.8, -0.16)), () => b.lathe(m.clay, [[0.06, 0], [0.12, 0.05], [0.13, 0.09], [0.11, 0.08], [0.001, 0.07]], 16, (_q, k) => new THREE.Color(k > 2 ? 0xf0dba8 : 0xc8683e)));
  });
  // Säulen und Kugeln, fertig poliert
  for (const [i, [x, z, h]] of ([[3.2, 0.72, 1.35], [2.86, 0.98, 1.0], [3.3, 1.2, 0.75]] as const).entries()) b.within(frame(v3(x, 0, z)), () => { b.slab(m.marble, -0.19, 0.19, -0.03, 0.08, -0.19, 0.19, marble(i + 95), { bev: 0.015 }); b.lathe(shine, [[0.17, 0.08], [0.17, 0.12], [0.135, 0.16], [0.12, h], [0.155, h + 0.04], [0.155, h + 0.08], [0.001, h + 0.08]], 22, () => new THREE.Color(tones[i])); b.blob(shine, v3(0, h + 0.24, 0), 0.16, 0.16, 0.16, new THREE.Color(tones[(i + 3) % 5]), i, 1, 0, 20, 12); });
  // Raue Rohlinge und Sandhaufen neben der Halle
  b.within(frame(v3(2.78, 0, -1.75), 0.1), () => { for (const [i, [x, y]] of ([[-0.28, 0], [0.28, 0], [0.02, 0.5]] as const).entries()) b.within(frame(v3(x, y, (hash01(i) - 0.5) * 0.12), (hash01(i + 5) - 0.5) * 0.12), () => b.slab(m.marble, -0.25, 0.25, 0, 0.49, -0.55, 0.55, shade([0xa85a4c, 0x7d9a80, 0xc7a463][i], i, 0.05), { bev: 0.05, under: true })); });
  // Bodenrosette aus bunten Steinen
  b.within(frame(v3(0.62, 0, 3.02)), () => {
    const y = 0.06, n = 8; b.lathe(m.marble, [[0.62, -0.04], [0.62, y - 0.012], [0.6, y], [0.001, y]], 32, () => new THREE.Color(INLAY.white));
    for (let i = 0; i < n * 2; i++) { const q = (i / (n * 2)) * TAU, w = TAU / (n * 4), r = i % 2 ? 0.34 : 0.55, c = new THREE.Color(i % 2 ? INLAY.gold : [INLAY.red, INLAY.green, INLAY.red, INLAY.blue][(i / 2) % 4]); b.quad(m.marble, v3(0, y + 0.004, 0), pol(q - w, r * 0.45, y + 0.004), pol(q, r, y + 0.004), pol(q + w, r * 0.45, y + 0.004), c); }
  });
  lampStand(b, m, LAMP, 1.05);
  if (!b.far) b.within(frame(v3(CX, 2.56, AX.z + 0.062)), () => letters(t, 'ΣΤΙΛΒΩ', 0.1, (x, y) => v3(x, y - 0.05, 0), () => v3(0, 0, 1), IVORY, { gap: 0.3 }));
}
const TABLE = v3(2.55, 0, 2.05), LAMP = v3(-0.75, 0, 3.2);

const S: AntikYard = {
  key: 'steinschleiferei-1', distance: 55,
  fires: [{ at: LAMP.clone().setY(1.1), r: 0.15, h: 0.42, light: 4 }],
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xb39c78), 0.45 * spot(x, z, 0.4, 1.6, 2.4)); }, 0.95);
    buildHall(a); buildBench(a); buildWater(a); buildWares(t, a);
    dressYard(t, R, rim, 45, 80, (x, z) => (z > 2.6 && Math.abs(x - 0.4) > 1.25 && x < 1.3 && Math.hypot(x + 1.45, z - 3.1) > 0.7) || z < -3.15 || (x < -3.2 && z < 0.6) || (x > 3.45 && z > 1.5));
  },
  moving: [
    { name: 'rad', at: WH, build: (_t, a) => { const { b, m } = a; bucketWheel(b, m, WR, WW, 14, 9995); b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -(CX - HL - 0.3 - WH.x)], [0.075, -(CX - HL - 0.3 - WH.x)], [0.075, WW / 2 + 0.3], [0.001, WW / 2 + 0.3]], 12, (q) => shade(OAK, Math.floor(q * 2), 0.1))); }, move: (o, t) => { o.rotation.x = t * SPIN; } },
    {
      // Wiege: hebt die Säule in die Klauen und senkt sie auf die unteren Schienen
      name: 'wiege', at: AX,
      build: (_t, a) => { const { b, m } = a; for (const x of RAILS.cradle) { for (const f of [-1, 1]) b.beam(m.wood, v3(x, -CR * 1.18, 0), v3(x, -CR * 0.42, f * (CR + 0.1)), 0.1, 0.07, shade(OAK, x + f, 0.08), { bevel: 0.15, up: v3(0, 1, 0) }); b.beam(m.bronze, v3(x, -CR * 1.2, 0), v3(x, -0.8, 0), 0.07, 0.07, new THREE.Color(IRON_DARK), { bevel: 0.2 }); } },
      move: (o, t) => { o.position.y = cradle(cycle(t, T)) - 0.01 - 0.06 * grip(cycle(t, T)); },
    },
    ...[-1, 1].map((s) => ({
      // Klauen: greifen die Säule an beiden Enden
      name: s < 0 ? 'klauel' : 'klauer', at: v3(CX + s * (HL + 0.2), AX.y, AX.z),
      build: (_t: UrzeitBuilder, a: Antik) => { const { b, m } = a, g = new THREE.Color(BRONZE); b.within(frame(v3(0, 0, 0), 0, 0, (s * Math.PI) / 2), () => { b.lathe(m.bronze, [[0.001, -0.2], [0.07, -0.2], [0.07, -0.02], [0.22, 0], [0.22, 0.05], [0.001, 0.05]], 18, () => g); for (let k = 0; k < 4; k++) b.beam(m.bronze, pol(k * 1.57, 0.17, 0.04), pol(k * 1.57, 0.2, 0.17), 0.06, 0.05, new THREE.Color(GOLD), { bevel: 0.2 }); }); },
      move: (o: THREE.Object3D, t: number) => { const u = cycle(t, T); o.position.x = -s * 0.12 * grip(u); o.rotation.x = s < 0 ? t * SPIN : spun(u); },
    })),
    {
      // Schleifschuh aus Sandstein an der roten Führung
      name: 'schuh', at: v3(CX, AX.y, AX.z),
      build: (_t, a) => {
        const { b, m } = a, w = 0.19, qs = range(-1.05, 1.05, b.far ? 3 : 10), r0 = CR + 0.015, r1 = CR + 0.15, sand = new THREE.Color(0xd9a35e), P = (x: number, q: number, r: number) => v3(x, Math.cos(q) * r, Math.sin(q) * r);
        b.grid(m.clay, qs, [-w, w], (q, x) => ({ p: P(x, q, r1), uv: [q, x], c: sand })); b.grid(m.clay, qs, [-w, w], (q, x) => ({ p: P(x, q, r0), uv: [q, x], c: sand, s: 0.7 }), { flip: true });
        for (const s of [-1, 1]) b.grid(m.clay, qs, [r0, r1], (q, r) => ({ p: P(s * w, q, r), uv: [q, r], c: sand, s: 0.9 }), { flip: s > 0 });
        for (const q of [qs[0], qs[qs.length - 1]]) { const k = [P(-w, q, r0), P(w, q, r0), P(w, q, r1), P(-w, q, r1)]; if (q > 0) k.reverse(); b.quad(m.clay, k[0], k[1], k[2], k[3], sand); }
        b.slab(m.bronze, -w - 0.02, w + 0.02, r1 - 0.01, r1 + 0.05, -0.12, 0.12, new THREE.Color(BRONZE), { bev: 0.01, under: true });
        b.beam(m.wood, v3(0, r1 + 0.04, 0), v3(0, 1.02, 0), 0.1, 0.1, shade(0xc08a55, 5), { bevel: 0.15 });
      },
      move: (o, t) => { const u = cycle(t, T); o.position.set(shoeX(u), 0.24 * shoeUp(u), 0); },
    },
    {
      // Laufkasten auf der Führung
      name: 'laufkasten', at: v3(CX, 2.56, AX.z),
      build: (_t, a) => { const { b, m } = a; for (const f of [-1, 1]) b.slab(m.bronze, -0.15, 0.15, -0.12, 0.14, f * 0.085 - 0.015, f * 0.085 + 0.015, new THREE.Color(BRONZE), { bev: 0.01, under: true }); b.slab(m.bronze, -0.15, 0.15, 0.08, 0.14, -0.1, 0.1, new THREE.Color(GOLD), { bev: 0.012, under: true }); b.blob(m.gold, v3(0, 0.19, 0), 0.06, 0.06, 0.06, new THREE.Color(GOLD), 1, 1, 0, 10, 6); },
      move: (o, t) => { o.position.x = shoeX(cycle(t, T)); },
    },
  ],
};

export const steinschleifereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Arbeitsplätze: vor der Schleifbank, am Handschleiftisch. */
export const STEINSCHLEIFEREI_WORK: WorkSpot[] = [
  { at: [CX, 2.25], face: Math.PI, job: 'streut nassen Sand unter den Schleifschuh', path: [[-0.1, 3.7], [CX, 2.25]] },
  { at: [2.35, 2.95], face: Math.PI + 0.15, job: 'poliert eine Tischplatte mit dem Reibstein', path: [[1.75, 3.35], [2.35, 2.95]] },
];

// ── Säule ───────────────────────────────────────────

/** Dieselbe Säule rau und poliert: `cut` = bis hierhin (X, von links) ist sie schon glatt. */
function halves(base: AntikMaterials) {
  const u = { uCut: { value: -9 } }, make = (done: boolean) => {
    const o = (base.marble as THREE.MeshStandardMaterial).clone();
    if (done) { o.roughnessMap = null; o.roughness = 0.13; o.envMapIntensity = 1.5; o.normalScale.set(0.08, 0.08); }
    o.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAlong;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong = position.x;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlong;\nuniform float uCut;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif (vAlong ${done ? '>' : '<='} uCut) discard;`);
    };
    o.customProgramCacheKey = () => `schleifen-${done}`;
    return o;
  };
  return { rough: make(false), fine: make(true), set: (x: number) => { u.uCut.value = x; } };
}

function grind(g: THREE.Group, kit: BauKit, daylight: DaylightState, anims: Anim[]) {
  const cut = halves(antikMaterials(kit, daylight)), n = 40, xs = range(-HL, HL, 28), white = new THREE.Color(0xffffff);
  const col = piece(g, (b) => {
    // rau: Meißelspuren, etwas dicker; glatt: Schaft mit Ringen und dunklen Adern
    b.grid(cut.rough, range(0, TAU, n), xs, (q, x) => { const r = CR + 0.012 * hash01(Math.round(q * 9) % 57 + Math.round(x * 13) * 7) + (Math.abs(x) > HL - 0.1 ? 0.012 : 0); return { p: v3(x, Math.cos(q) * r, Math.sin(q) * r), uv: [q * 0.3, x], c: white, s: 0.72 + 0.32 * hash01(Math.round(q * 9) % 57 + Math.round(x * 13) * 31) }; }, { closed: true });
    const prof = (x: number) => CR - 0.012 + (Math.abs(x) > HL - 0.09 ? 0.02 : Math.abs(x) > HL - 0.15 ? -0.012 : 0);
    b.grid(cut.fine, range(0, TAU, n), xs, (q, x) => { const v = Math.sin(q * 2 + x * 5 + 2.5 * soft(x * 3 + 10, Math.cos(q) * 2 + 10, 77)), k = Math.pow(1 - Math.abs(v), 6); return { p: v3(x, Math.cos(q) * prof(x), Math.sin(q) * prof(x)), uv: [q * 0.3, x], c: white, s: 0.86 + 0.75 * k }; }, { closed: true });
    for (const s of [-1, 1]) for (const mat of [cut.rough, cut.fine]) b.grid(mat, range(0, TAU, n), [0.001, CR - 0.004], (q, r) => ({ p: v3(s * HL, Math.cos(q) * r, Math.sin(q) * r), uv: [Math.sin(q) * r, Math.cos(q) * r], c: white, s: 0.85 }), { closed: true, flip: s > 0 });
  });
  const grey = new THREE.Color(0xd3c8b4), tone = new THREE.Color();
  const step = (time: number) => {
    const t = cycle(time, T), { p, q, on } = columnAt(t);
    col.visible = on; col.position.copy(p); col.rotation.x = q;
    tone.set(SORTS[((Math.floor(time / T) % 3) + 3) % 3]);
    cut.fine.color.copy(tone); cut.rough.color.copy(grey).lerp(tone, 0.16);
    cut.set(t < 4.6 ? -9 : t > 15 ? 9 : shoeX(t));
  };
  step(0); anims.push(step);
  // Spülwasser: tropft aus dem Rohr auf die Säule und in den Trog, solange geschliffen wird
  drops(g, anims, 46, 0.016, 0.75, (i, start, s) => {
    const u = cycle(start, T); if (u < 4.2 || u > 17) return null;
    const x = CX - HL + 0.1 + hash01(i * 3) * (HL * 2 - 0.2), top = 2.24 - AX.y - CR, hit = Math.sqrt(top / 4.9);
    if (s < hit) return v3(x, 2.24 - 4.9 * s * s, AX.z - 0.2 + 0.2 * s);
    const k = s - hit, side = hash01(i) > 0.5 ? 1 : -1, a = Math.min(1.7, k * 5.2); return k < 0.33 ? v3(x, AX.y + Math.cos(a) * (CR + 0.01), AX.z + side * Math.sin(a) * (CR + 0.01)) : v3(x, Math.max(0.24, AX.y - 0.05 - 9 * Math.pow(k - 0.33, 2) * 2.4), AX.z + side * 0.27);
  });
}

/** Steinschleiferei fürs Spiel: Säule, Wasserrad und Spülwasser. */
export function buildSteinschleiferei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), run = waterMaterial(anims, 1.2), fall = waterMaterial(anims, 2.6), calm = poolMaterial(anims), milky = poolMaterial(anims, 0xc9cfc4);
  grind(g, kit, daylight, anims);
  // Behälter, Rinne, Sturz aufs Rad
  g.add(pool(0.51, TOP + 0.16, TOWER, calm), ribbon([v3(TOWER.x - 0.08, TOP + 0.34, TOWER.z - 0.16), v3(TOWER.x - 0.05, TOP + 0.28, TOWER.z - 0.12), v3(TOWER.x - 0.03, TOP + 0.17, TOWER.z - 0.09)], 0.09, fall));
  g.add(ribbon([FLUME[0].clone().add(v3(0, 0.035, 0)), FLUME[1].clone().add(v3(0, 0.02, 0)), FLUME[1].clone().add(v3(0, -0.03, 0.17)), FLUME[1].clone().add(v3(0, -0.2, 0.3)), v3(WH.x, AX.y + WR * 0.62, AX.z + WR * 0.62)], 0.34, fall));
  const x = WW / 2 + 0.05, pit = sheet([[WH.x - x, AX.z - 1.04], [WH.x + x, AX.z - 1.04], [WH.x + x, AX.z + 1.0], [WH.x - x, AX.z + 1.0]], calm); pit.position.y = 0.135; g.add(pit);
  g.add(drainWater([v3(WH.x, 0.14, AX.z + 0.6), ...DRAIN].map((p) => p.clone().setY(p.y + 0.02)), 0.4, run));
  const foam = ribbon([v3(WH.x, 0.15, AX.z + 0.1), v3(WH.x, 0.15, AX.z + 0.95)], 0.5, foamMaterial(anims, 1.2, 0.85, 0.5, 0.9)); foam.renderOrder = 2; foam.castShadow = false; g.add(foam);
  // Schleiftrog, milchig vom Marmorstaub, läuft links über in die Radgrube
  const { x0, x1, z, w } = TROUGH, bath = sheet([[x0 + 0.04, z - w / 2 + 0.04], [x1 - 0.04, z - w / 2 + 0.04], [x1 - 0.04, z + w / 2 - 0.04], [x0 + 0.04, z + w / 2 - 0.04]], milky); bath.position.y = 0.225; g.add(bath);
  g.add(ribbon([v3(x0 + 0.1, 0.235, z + 0.22), v3(x0 - 0.06, 0.225, z + 0.22), v3(WH.x + x + 0.02, 0.19, z + 0.22), v3(WH.x + x - 0.06, 0.13, z + 0.22)], 0.17, run));
  drops(g, anims, 24, 0.016, 0.55, (i, _s, s) => { const q = 0.7 + hash01(i) * 1.1, p = v3(WH.x + (hash01(i + 2) - 0.5) * WW, AX.y + Math.cos(q) * WR, AX.z + Math.sin(q) * WR + 0.5 * s); p.y -= 0.5 * s + 4.9 * s * s; return p.y > 0.13 ? p : null; });
  return g;
}
