// Rennofen (Epoche 4, s_bloomery): ein dicker, rostroter Lehmofen mit dem Gesicht des Schmiedegotts. Solche Fratzen hängten griechische
// Schmiede an ihre Öfen, damit nichts misslingt. Der heiße Rauch dreht oben ein Flügelrad, das über Zahnräder die Eimerkette mit Erz hebt und
// die beiden Bälge tritt; bei jedem Atemzug glühen die Augen auf. Hebt sich das Zahngitter, läuft glühende Schlacke aus dem Mund über die
// Schwenkrinne in die Pfanne, erkaltet und kippt auf die Halde. Dann schwenkt die Rinne herum und die Luppe (Roheisen) rollt heraus,
// kühlt auf den Schienen ab und fällt in den Kasten. Alles in Metern (Platz 4 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { amphora, antikMaterials, BAND, BLUE, BRONZE, GOLD, IVORY, marble, OAK, RED, type AntikMaterials } from './antike';
import { antikModel, buildAntikYard, paving, type Antik, type AntikYard } from './antikhof';
import { addSoftSmoke } from './effekte';
import { disc, oreHeap, RUST_ROCK, SLAG, slagHeap, spot, tongs } from './erz';
import { HEARTH, hotMetal, IRON, IRON_DARK, piece, sparks, swarm, wedgeBellows } from './esse';
import { cycle, moltenMaterial, pour, ribbon, sheet, track, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones, gear, ringBand } from './kultur';
import { coalHeap, kilnFire } from './ofen';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

const R = 3.9;
const rim = (a: number) => 3.6 + 0.1 * Math.sin(a * 3 + 0.8) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 4001) - 0.5) * 0.4;
/** Ofen: Mitte, Oberkante, Mund (halbe Breite, Unterkante, Höhe). */
const F = v3(0, 0, -0.95), TOP = 4.0, MOUTH = { w: 0.42, y: 0.52, h: 0.56 };
const PROFILE: Array<[number, number]> = [[0, 1.4], [0.7, 1.5], [1.6, 1.42], [2.4, 1.18], [3.1, 0.84], [3.6, 0.64], [4.0, 0.68]];
const shaft = (y: number) => track(y, PROFILE);
/** Welle quer über dem Ofen, Kettenrad rechts, Kurbeln links. */
const SHAFT_Y = 5.0, CX = 2.15, SPR = 0.3, LOW = 0.5, ZF = F.z, FAN = 2.6, SPIN = FAN / 2;
const CRANKS = [{ x: -2.1, z: 0.36, r: 0.19, ph: 0 }, { x: -2.55, z: -0.36, r: 0.25, ph: Math.PI }], ROD = 3.75, BY = 0.5, HINGE = -1.6, BL = 1.12;
/** Schwenkrinne: Drehpunkt, Länge, Winkel zur Pfanne und zu den Schienen. */
const P = v3(0, 0.45, 0.86), TL = 1.12, LEFT = -0.92, RIGHT = 0.92, DROP = 0.14;
const tip = (a: number) => pol(a, TL, -DROP).add(P);
const PAN = v3(-1.42, 0.27, 1.86), PR = 0.56, PRY = Math.atan2(-0.7, 0.62), HEAP = v3(-2.72, 0, 2.86);
const Q0 = v3(1.02, 0.31, 1.6), Q1 = v3(2.35, 0.2, 1.95), BOX = v3(2.85, 0, 2.08), LR = 0.21;

const T = 26, OPEN = 1.0, SHUT = 7.6, OPEN2 = 12.2, SHUT2 = 14.8;
const gate = (t: number) => track(t, [[OPEN - 0.7, 0], [OPEN, 1], [SHUT, 1], [SHUT + 0.6, 0], [OPEN2 - 0.7, 0], [OPEN2, 1], [SHUT2, 1], [SHUT2 + 0.6, 0]]);
const swing = (t: number) => track(t, [[9.6, LEFT], [11.4, RIGHT], [17.5, RIGHT], [19.3, LEFT]]);
const tilt = (t: number) => track(t, [[17.6, 0], [19.4, 0.8], [20.6, 0.8], [22.4, 0]]);
/** Stellung eines Balgs: Höhe der Anlenkung aus Kurbel und Stange. */
const rodAt = (c: (typeof CRANKS)[number], t: number) => { const q = t * SPIN + c.ph, y = SHAFT_Y + Math.cos(q) * c.r, z = ZF + c.z * 0.4 + Math.sin(q) * c.r, dz = ZF + c.z - z; return { pin: v3(c.x, y, z), end: v3(c.x, y - Math.sqrt(ROD * ROD - dz * dz), ZF + c.z) }; };

// ── Ofen mit Gesicht ────────────────────────────────

const bell = (d: number, w: number) => Math.exp(-(d * d) / (w * w));
/** Wie weit das Gesicht aus dem Schacht tritt; `u` = Meter seitlich, `s` = Betrag davon. */
function face(u: number, y: number) {
  const s = Math.abs(u), brow = 2.24 + 0.16 * s - 0.2 * bell(s, 0.16);
  return 0.24 * bell(y - brow, 0.13) * smoothstep(1.02 - s, 0, 0.35) - 0.13 * bell(Math.hypot(s - 0.44, (y - 1.98) * 1.25), 0.2)
    + 0.17 * bell(Math.hypot(s - 0.62, (y - 1.52) * 1.1), 0.27) + 0.12 * bell(Math.hypot(s * 0.8, y - 0.98), 0.55) * smoothstep(1.4 - y, 0, 0.3);
}
const wall = (a: number, y: number) => { const c = Math.cos(a) > 0, r = shaft(y), u = Math.sin(a) * r; return r + (c ? face(u, y) * smoothstep(Math.cos(a), 0.1, 0.45) : 0); };
const onFace = (u: number, y: number, out = 0) => { const a = Math.asin(clamp(u / shaft(y), -1, 1)); return pol(a, wall(a, y) + out, y).add(F); };

function buildFurnace(a: Antik) {
  const { b, m } = a, M = MOUTH, clay = new THREE.Color(0xc8623a), pale = new THREE.Color(0xe08a5a), dark = new THREE.Color(0x4a2c22);
  b.within(frame(F), () => {
    // Sockel aus Bruchstein, vorn für die Rinne offen
    for (let j = 0; j < 2; j++) arcStones(b, m.marble, { r0: 1.2, r1: 1.72 - j * 0.1, y0: j * 0.2 - 0.03, y1: (j + 1) * 0.2 - 0.03, a0: 0.34 + j * 0.1, a1: TAU - 0.34 - j * 0.02 }, 0.46, (s) => pick(HEARTH, s), 4010 + j * 40, { outer: true, bev: 0.024 });
    const as = b.far ? range(-Math.PI, Math.PI, 22) : [...range(-Math.PI, -1.15, 18), ...range(-1.15, 1.15, 68).slice(1), ...range(1.15, Math.PI, 18).slice(1)], my = [M.y, M.y + M.h];
    const ys = [...(b.far ? [0, 1.5, 2.0, 2.24, 2.62, 2.9, 3.3, 3.7, TOP] : range(0, TOP, 58).filter((y) => my.every((q) => Math.abs(q - y) > 0.03))), ...my].sort((p, q) => p - q);
    b.grid(m.clay, as, ys, (q, y) => {
      const r = wall(q, y) + (b.far ? 0 : (soft(q * 5 + 20, y * 4 + 20, 4003) - 0.5) * 0.045), u = Math.sin(q) * shaft(y), c = clay.clone().lerp(pale, 0.55 * soft(q * 3 + 20, y * 2 + 20, 4004));
      if (Math.cos(q) > 0) c.lerp(pale, 0.55 * smoothstep(0.95 - Math.hypot(u * 0.9, y - 1.6), 0, 0.3)).lerp(new THREE.Color(0xe8683c), 0.55 * bell(Math.hypot(Math.abs(u) - 0.62, y - 1.5), 0.24)).lerp(dark, 0.75 * bell(Math.hypot(u, y - 0.8), 0.52) * smoothstep(M.w + 0.24 - Math.abs(u), 0, 0.2));
      return { p: pol(q, r, y), uv: [q * 1.1, y * 0.8], c: c.lerp(dark, 0.8 * smoothstep(y + soft(q * 3 + 20, 5, 4005) * 0.7, 3.5, 4.3)) };
    }, { closed: true, skip: (q, y) => Math.cos(q) > 0 && Math.abs(Math.sin(q)) * shaft(y) < M.w && y > M.y && y < M.y + M.h });
    b.lathe(m.clay, [[0.68, TOP - 0.02], [0.78, TOP + 0.04], [0.74, TOP + 0.14], [0.56, TOP + 0.13], [0.52, TOP - 0.5], [0.001, TOP - 0.55]], 30, (_q, k) => (k < 4 ? dark : new THREE.Color(0x160f0c)));
    // Rachen
    const z1 = 1.5, z0 = 0.35, W = M.w + 0.05, H = M.h, th = new THREE.Color(0x7a2c18);
    for (const s of [-1, 1]) { const q = [v3(s * W, M.y, z1), v3(s * W, M.y, z0), v3(s * W, M.y + H, z0), v3(s * W, M.y + H, z1)]; b.quad(m.clay, ...(s < 0 ? q : [q[1], q[0], q[3], q[2]]) as [V, V, V, V], th); }
    b.quad(m.clay, v3(-W, M.y, z1 + 0.1), v3(W, M.y, z1 + 0.1), v3(W, M.y, z0), v3(-W, M.y, z0), th); b.quad(m.clay, v3(-W, M.y + H, z0), v3(W, M.y + H, z0), v3(W, M.y + H, z1), v3(-W, M.y + H, z1), th);
    b.quad(m.clay, v3(-W, M.y, z0), v3(W, M.y, z0), v3(W, M.y + H, z0), v3(-W, M.y + H, z0), new THREE.Color(0x3a140c));
    // Stirnband mit Goldscheiben, darüber flammendes Haar
    b.lathe(m.marble, [[shaft(2.64), 2.62], [shaft(2.66) + 0.09, 2.64], [shaft(2.86) + 0.09, 2.86], [shaft(2.9), 2.88]], 40, () => new THREE.Color(BLUE));
    ringBand(b, m, shaft(2.75) + 0.105, 2.66, 2.84, BAND.meander, 26);
    for (const s of [-1, 0, 1]) b.within(frame(pol(s * 0.6, shaft(2.75) + 0.1, 2.77), s * 0.6, Math.PI / 2 - 0.2), () => b.lathe(m.gold, [[0.17, 0], [0.16, 0.03], [0.07, 0.045], [0.05, 0.075], [0.001, 0.08]], 18, () => new THREE.Color(GOLD)));
    const locks = b.far ? 9 : 22;
    for (let k = 0; k < locks; k++) { const q = (k / locks) * TAU, L = 0.42 + 0.26 * hash01(k + 4100) + (k % 2) * 0.12, c = shade([0xf0a030, 0xb8402e, 0xe07028][k % 3], k, 0.08), n = b.far ? 2 : 7; b.tube(m.clay, range(0, 1, n).map((e) => { const y = 2.9 + e * L; return pol(q + 0.12 * Math.sin(e * 4 + k), shaft(y) + 0.045, y); }), range(0, 1, n).map((e) => 0.105 * (b.far ? 1.5 : 1) * Math.pow(Math.max(0, Math.sin((0.2 + e * 0.8) * Math.PI)), 0.8) + 0.004), c, 7, 0.6); }
  });
  // Augen, Nase, Brauen, Lippen, Bart
  for (const s of [-1, 1]) {
    const e = onFace(s * 0.44, 1.98, 0.03), ry = s * 0.32;
    b.within(frame(e, ry), () => { b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.marble, [[0.245, -0.05], [0.235, 0.035], [0.15, 0.06]], 24, () => new THREE.Color(IVORY))); b.tube(m.bronze, range(0, TAU, b.far ? 6 : 20).map((q) => v3(Math.cos(q) * 0.245, Math.sin(q) * 0.2, 0.03)), [0.035], new THREE.Color(0x3a2420), 6); });
    b.tube(m.clay, range(0, 1, b.far ? 2 : 9).map((k) => onFace(s * lerp(0.14, 0.86, k), 2.2 + 0.2 * Math.sin(k * 2.4) - 0.06 * k, 0.04)), (b.far ? [1, 1, 0.4] : range(0, 1, 9).map((k) => 1.1 - k * 0.8)).map((k) => 0.1 * k), new THREE.Color(0x3a2420), 7);
    b.blob(m.clay, onFace(s * 0.15, 1.42, 0.07), 0.12, 0.09, 0.1, new THREE.Color(0xd0683e), s, 1, 0, 9, 6);
    b.within(frame(onFace(s * 1.12, 1.95, 0.02), s * 1.1), () => b.blob(m.clay, v3(0, 0, 0), 0.07, 0.26, 0.17, new THREE.Color(0xd4774a), s, 1, 0, 10, 7));
  }
  b.tube(m.clay, [onFace(0, 2.2, 0.0), onFace(0, 1.9, 0.09), onFace(0, 1.6, 0.17), onFace(0, 1.45, 0.17), onFace(0, 1.36, 0.02)], [0.09, 0.11, 0.15, 0.16, 0.06], new THREE.Color(0xdc7c4c), 12);
  const lip = (q: number, k = 1) => onFace(Math.cos(q) * (M.w + 0.07) * k, M.y + M.h / 2 + Math.sin(q) * (M.h / 2 + 0.07) * k, 0.05), n = b.far ? 10 : 34;
  b.tube(m.clay, range(0.0, Math.PI, n).map((q) => lip(q)), [0.085], new THREE.Color(0xa83a26), 9); b.tube(m.clay, range(Math.PI, Math.PI + 0.72, 5).map((q) => lip(q)), [0.085], new THREE.Color(0xa83a26), 9); b.tube(m.clay, range(-0.72, 0, 5).map((q) => lip(q)), [0.085], new THREE.Color(0xa83a26), 9);
  for (const s of [-1, 1]) {
    b.tube(m.clay, range(0, 1, b.far ? 3 : 12).map((k) => onFace(s * lerp(0.06, 0.92, k), 1.27 + 0.05 * Math.sin(k * 3.1) - 0.3 * k * k, 0.12)), (b.far ? [0.7, 1, 0.8, 0.1] : range(0, 1, 12).map((k) => Math.sin((0.2 + k * 0.78) * Math.PI))).map((k) => 0.115 * k + 0.004), new THREE.Color(0x7c2f20), 8);
    // Bartlocken: aufgerollte Lehmwülste
    for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) {
      const u = s * (0.66 + k * 0.17 + (j % 2) * 0.07), y = 0.98 - j * 0.29 - k * 0.02, c = shade([0x8c3522, 0xa8482c, 0x74291c][(j + k) % 3], j * 5 + k, 0.08);
      if (Math.abs(u) > 1.28 || y < 0.3) continue;
      const o = onFace(u, y, 0.06), ry = Math.asin(clamp(u / shaft(y), -1, 1));
      b.within(frame(o, ry), () => { if (b.far) { b.blob(m.clay, v3(0, 0, 0), 0.13, 0.14, 0.09, c, k, 1, 0); return; } b.tube(m.clay, range(0, 1, 16).map((e) => { const q = e * 8.5 * s, r = 0.115 * (1 - e * 0.82); return v3(Math.sin(q) * r, Math.cos(q) * r, 0.05 * e); }), range(0, 1, 16).map((e) => 0.048 - e * 0.02), c, 6); });
    }
  }
}

// ── Getriebe, Eimerkette, Bälge ─────────────────────

function buildDrive(t: UrzeitBuilder, a: Antik) {
  const { b, m, bronze } = a, iron = new THREE.Color(IRON_DARK);
  const bearing = (x: number) => b.within(frame(v3(x, SHAFT_Y, ZF), 0, 0, Math.PI / 2), () => b.lathe(m.gold, [[0.07, -0.09], [0.15, -0.09], [0.15, 0.09], [0.07, 0.09]], 16, () => new THREE.Color(GOLD)));
  // Böcke: rechts zwei für das Kettenrad, links einer für die Kurbeln
  for (const x of [1.72, 2.6, -1.82]) {
    for (const s of [-1, 1]) { b.slab(m.marble, x - 0.17, x + 0.17, -0.03, 0.16, ZF + s * 1.0 - 0.17, ZF + s * 1.0 + 0.17, marble(x * 7 + s), { bev: 0.02 }); b.beam(m.wood, v3(x, 0.12, ZF + s * 1.0), v3(x, SHAFT_Y - 0.02, ZF + s * 0.12), 0.16, 0.16, shade(OAK, x * 5 + s), { bevel: 0.13 }); }
    for (const y of [1.7, 3.4]) { const w = lerp(1.0, 0.12, y / SHAFT_Y) + 0.1; b.beam(m.wood, v3(x, y, ZF - w), v3(x, y, ZF + w), 0.12, 0.12, shade(OAK, x + y), { bevel: 0.15 }); }
    bearing(x);
  }
  b.beam(m.wood, v3(1.72, 3.4, ZF - 0.44), v3(2.6, 3.4, ZF - 0.44), 0.11, 0.13, shade(OAK, 4110), { bevel: 0.15 });
  // Brücke über dem Schacht hält das Flügelrad
  for (const s of [-1, 1]) { b.beam(m.wood, v3(-1.82, SHAFT_Y - 0.3, ZF + s * 0.2), v3(1.72, SHAFT_Y - 0.3, ZF + s * 0.2), 0.11, 0.15, shade(OAK, 4112 + s), { bevel: 0.13 }); }
  b.slab(m.bronze, -0.14, 0.14, SHAFT_Y - 0.34, SHAFT_Y - 0.26, ZF - 0.2, ZF + 0.2, new THREE.Color(BRONZE), { bev: 0.01, under: true });
  // Rutsche von der Kette in den Schacht
  const p = CHUTE[0].clone(), q = CHUTE[1].clone(), side = v3(q.z - p.z, 0, p.x - q.x).normalize(), dn = v3(0, -0.05, 0);
  b.beam(m.wood, p.clone().add(dn), q.clone().add(dn), 0.42, 0.05, shade(OAK, 4116), { bevel: 0.05 });
  for (const s of [-1, 1]) b.beam(m.wood, p.clone().addScaledVector(side, s * 0.21).add(v3(0, 0.05, 0)), q.clone().addScaledVector(side, s * 0.21).add(v3(0, 0.05, 0)), 0.05, 0.22, new THREE.Color(RED), { bevel: 0.12 });
  b.beam(m.wood, p.clone().add(v3(0.2, 0.14, 0.04)), p.clone().add(v3(0.2, 0.14, -0.4)), 0.05, 0.36, shade(OAK, 4119), { bevel: 0.1 });
  // Erzkasten, in den die Eimer greifen
  b.within(frame(v3(CX, 0, ZF + 0.22)), () => {
    for (const s of [-1, 1]) { b.slab(m.wood, -0.36, 0.36, 0, 0.62, s * 0.62 - 0.04, s * 0.62 + 0.04, shade(OAK, 4120 + s), { bev: 0.012 }); b.slab(m.wood, s * 0.34 - 0.03, s * 0.34 + 0.03, 0, 0.62, -0.62, 0.62, shade(OAK, 4123 + s), { bev: 0.012 }); for (const y of [0.14, 0.46]) b.slab(m.bronze, -0.375, 0.375, y, y + 0.06, s * 0.665 - 0.006, s * 0.665 + 0.006, iron, { bev: 0 }); }
    oreHeap(t, bronze, v3(0, 0.22, 0.28), 0.32, 0.34, 26, 4130, RUST_ROCK);
  });
  oreHeap(t, bronze, v3(2.85, 0, 0.25), 0.78, 0.62, 60, 4160, RUST_ROCK, 0x9fb0bc);
  // Bälge: Unterteile, Böcke, Düsen
  for (const [i, c] of CRANKS.entries()) {
    const z = ZF + c.z;
    b.slab(m.wood, HINGE - BL, HINGE + 0.06, BY - 0.09, BY, z - 0.31, z + 0.31, shade(OAK, 4200 + i), { bev: 0.012, under: true });
    for (const x of [HINGE - BL + 0.1, HINGE - 0.14]) b.slab(m.wood, x - 0.05, x + 0.05, 0, BY - 0.09, z - 0.26, z + 0.26, shade(OAK, 4203 + i + x), { bev: 0.01 });
    b.tube(m.bronze, [v3(HINGE - 0.06, BY + 0.05, z), v3(HINGE + 0.12, BY + 0.05, z * 0.7 + ZF * 0.3), v3(HINGE + 0.42, BY - 0.04, ZF + c.z * 0.45)], [0.11, 0.09, 0.07], new THREE.Color(BRONZE), 10);
  }
}
/** Weg des Erzes: vom Kettenrad auf die Rutsche, in den Schacht. */
const CHUTE = [v3(CX - 0.02, 4.42, ZF - 0.62), v3(0.56, 4.18, ZF - 0.1)];
const FALL = [v3(CX, SHAFT_Y + 0.1, ZF - SPR - 0.12), v3(CX, 4.52, ZF - 0.6), CHUTE[1].clone().add(v3(0.02, 0.03, 0)), v3(0.3, 3.9, ZF - 0.02), v3(0.2, 3.5, ZF)];

// ── Vorplatz: Pfanne, Schienen, Kasten, Halde ───────

function buildFront(t: UrzeitBuilder, a: Antik) {
  const { b, m, bronze } = a, iron = new THREE.Color(IRON_DARK);
  // Steinblock, auf dem sich die Rinne dreht, und die Unterlippe als Ausguss
  b.lathe(m.marble, [[0.3, -0.03], [0.27, 0.1], [0.24, 0.24], [0.001, 0.25]].map(([r, y]) => [r, y]) as Array<[number, number]>, 18, (q) => pick(HEARTH, 4300 + Math.floor(q * 2)));
  b.within(frame(v3(P.x, 0, P.z)), () => { b.lathe(m.marble, [[0.32, -0.03], [0.3, 0.12], [0.25, 0.24], [0.001, 0.25]], 18, (q) => pick(HEARTH, 4300 + Math.floor(q * 2))); b.lathe(m.gold, [[0.17, 0.25], [0.17, 0.32], [0.001, 0.32]], 16, () => new THREE.Color(GOLD)); });
  b.beam(m.clay, v3(0, MOUTH.y - 0.05, 0.4), v3(0, P.y + 0.025, P.z - 0.06), 0.6, 0.1, new THREE.Color(0x9a4028), { w1: 0.34, bevel: 0.1 });
  for (const s of [-1, 1]) b.beam(m.clay, v3(s * 0.33, MOUTH.y + 0.03, 0.42), v3(s * 0.19, P.y + 0.1, P.z - 0.06), 0.1, 0.16, new THREE.Color(0xb84c30), { bevel: 0.2 });
  // Pfanne: zwei Lagersteine
  b.within(frame(PAN.clone().setY(0), PRY), () => { for (const s of [-1, 1]) { b.slab(m.marble, s * (PR + 0.16) - 0.11, s * (PR + 0.16) + 0.11, -0.03, PAN.y - 0.03, -0.2, 0.2, pick(HEARTH, 4310 + s), { bev: 0.02 }); b.slab(m.gold, s * (PR + 0.16) - 0.06, s * (PR + 0.16) + 0.06, PAN.y - 0.03, PAN.y + 0.07, -0.08, 0.08, new THREE.Color(GOLD), { bev: 0.015 }); } });
  slagHeap(t, bronze, HEAP, 0.85, 0.4, 60, 4320);
  // Schienen zum Abkühlen, dahinter der Kasten mit fertigem Roheisen
  const d = Q1.clone().sub(Q0).setY(0).normalize(), f = v3(-d.z, 0, d.x);
  for (const s of [-1, 1]) b.beam(m.bronze, Q0.clone().addScaledVector(f, s * 0.13).add(v3(0, -0.03, 0)), Q1.clone().addScaledVector(f, s * 0.13).add(v3(0, -0.03, 0)), 0.06, 0.07, new THREE.Color(IRON), { bevel: 0.2 });
  for (const k of [0.08, 0.5, 0.92]) { const c = Q0.clone().lerp(Q1, k); b.within(frame(c.setY(0), Math.atan2(d.x, d.z)), () => b.slab(m.marble, -0.24, 0.24, -0.03, lerp(Q0.y, Q1.y, k) - 0.06, -0.09, 0.09, pick(HEARTH, 4330 + k * 9), { bev: 0.018 })); }
  b.within(frame(BOX, Math.atan2(-d.z, d.x)), () => {
    const h = 0.46, hx = 0.42, hz = 0.36;
    for (const s of [-1, 1]) { b.slab(m.wood, -hx, hx, 0, h, s * hz - 0.035, s * hz + 0.035, shade(OAK, 4340 + s), { bev: 0.012 }); b.slab(m.wood, s * hx - 0.035, s * hx + 0.035, 0, s < 0 ? 0.2 : h, -hz, hz, shade(OAK, 4343 + s), { bev: 0.012 }); for (const y of [0.08, 0.3]) b.slab(m.bronze, -hx - 0.01, hx + 0.01, y, y + 0.06, s * (hz + 0.036) - 0.006, s * (hz + 0.036) + 0.006, iron, { bev: 0 }); }
    for (let k = 0; k < (b.far ? 2 : 7); k++) lump(b, m.marble, v3((hash01(k + 4350) - 0.5) * 0.4 + 0.08, 0.13 + (k > 4 ? 0.16 : 0), (hash01(k + 4360) - 0.5) * 0.34), k);
  });
  // Fertige Luppen, Zange, Krug, Holzkohle
  for (const [k, [x, z, y]] of ([[1.15, 3.05, 0], [1.55, 3.2, 0], [1.38, 2.82, 0], [1.35, 3.03, 0.24]] as const).entries()) lump(b, m.marble, v3(x, y + 0.13, z), k + 20);
  tongs(t, bronze, v3(0.1, 0.05, 3.35), v3(0.85, 0.08, 2.75), v3(0.6, 0, 0.75).normalize(), 4370);
  amphora(b, m, v3(-3.25, 0, 1.55), 0.72, 4372); amphora(b, m, v3(-3.45, 0, 1.15), 0.6, 4375);
  coalHeap(t, v3(-2.55, 0, -2.75), 0.85, 0.66, 0.12, 4380);
  paving(b, m, -0.55, 0.5, 1.75, 3.75, 0.5, 0.1, 4390);
}
/** Luppe: poröser Klumpen Roheisen, noch mit Schlacke in den Poren. */
const lump = (b: Antik['b'], mat: THREE.Material, at: V, seed: number, r = LR) => b.blob(mat, at, r * 1.1, r * 0.82, r, shade(seed % 3 ? 0x7d6f6a : 0x8d7466, seed, 0.1), seed + 3, 0.75, 0.13, 12, 8);

const S: AntikYard = {
  key: 'rennofen-1', distance: 52,
  fires: [{ at: F.clone().setY(TOP - 0.35), r: 0.34, h: 0.6, light: 4, halo: false }, { at: v3(0, MOUTH.y + 0.02, F.z + 0.95), r: 0.16, h: 0.4, light: 6, halo: false }],
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x6e5444), 0.55 * spot(x, z, -1.4, 1.9, 1.7)); c.lerp(new THREE.Color(0xa8644a), 0.45 * spot(x, z, 2.7, 0.2, 1.4)); return 0.84 + 0.16 * smoothstep(Math.hypot(x - F.x, z - F.z), 1.6, 2.3); }, 0.95);
    buildFurnace(a); buildDrive(t, a); buildFront(t, a);
    dressYard(t, R, rim, 50, 70, (x, z) => z > 1.2 && Math.hypot(x + 1.4, z - 1.9) > 0.9 && Math.hypot(x + 2.4, z - 2.7) > 1.0 && Math.hypot(x - 2.3, z - 2) > 1.2 && Math.hypot(x - 1.3, z - 3) > 0.7 && !(Math.abs(x) < 0.7 && z < 3.8) || (z < -2.6 && x > -1.6));
  },
  moving: [
    {
      name: 'fluegelrad', at: v3(0, TOP + 0.32, ZF),
      build: (_t, a) => {
        const { b, m } = a, n = 9;
        for (let k = 0; k < n; k++) b.within(frame(v3(0, 0, 0), (k / n) * TAU), () => { for (const f of [1, -1]) { const q = [v3(-0.13, 0.07, 0.1), v3(0.13, -0.07, 0.1), v3(0.2, -0.11, 0.66), v3(-0.2, 0.11, 0.66)]; if (f < 0) q.reverse(); b.quad(m.gold, q[0], q[1], q[2], q[3], shade(GOLD, k, 0.08)); } });
        b.lathe(m.gold, [[0.16, -0.06], [0.18, 0.05], [0.09, 0.14], [0.05, 0.16], [0.05, SHAFT_Y - TOP - 0.32], [0.001, SHAFT_Y - TOP - 0.32]], 14, () => new THREE.Color(BRONZE));
        b.within(frame(v3(0, SHAFT_Y - TOP - 0.62, 0)), () => gear(b, m.bronze, 0.19, 0.1, 10, new THREE.Color(IRON)));
      },
      move: (o, t) => { o.rotation.y = t * FAN; },
    },
    {
      name: 'welle', at: v3(0, SHAFT_Y, ZF),
      build: (_t, a) => {
        const { b, m } = a, c = new THREE.Color(OAK);
        b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => {
          b.lathe(m.wood, [[0.001, -2.62], [0.07, -2.62], [0.07, 2.72], [0.001, 2.72]], 12, (q) => shade(OAK, 4400 + Math.floor(q * 2), 0.08));
          b.within(frame(v3(0, 0.24, 0)), () => gear(b, m.bronze, 0.38, 0.09, 20, new THREE.Color(BRONZE)));
          for (const e of CRANKS) b.within(frame(v3(0, e.x + 0.07, 0)), () => b.lathe(m.bronze, [[0.001, -0.03], [e.r + 0.07, -0.03], [e.r + 0.07, 0.03], [0.001, 0.03]], 22, () => new THREE.Color(BRONZE)));
          for (const s of [-1, 1]) b.within(frame(v3(0, CX + s * 0.17, 0)), () => { b.lathe(m.wood, [[0.07, -0.03], [SPR, -0.03], [SPR, 0.03], [0.07, 0.03]], 20, () => c); });
          b.lathe(m.wood, [[0.07, CX - 0.17], [SPR - 0.06, CX - 0.16], [SPR - 0.06, CX + 0.16], [0.07, CX + 0.17]], 6, () => shade(OAK, 4405));
        });
        for (const e of CRANKS) b.within(frame(v3(e.x, Math.cos(e.ph) * e.r, Math.sin(e.ph) * e.r), 0, 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, -0.07], [0.04, -0.07], [0.04, 0.07], [0.001, 0.07]], 10, () => new THREE.Color(GOLD)));
      },
      move: (o, t) => { o.rotation.x = t * SPIN; },
    },
    {
      name: 'umlenkrad', at: v3(CX, LOW, ZF),
      build: (_t, a) => { const { b, m } = a; b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => { for (const s of [-1, 1]) b.within(frame(v3(0, s * 0.17, 0)), () => b.lathe(m.wood, [[0.04, -0.03], [SPR, -0.03], [SPR, 0.03], [0.04, 0.03]], 20, () => new THREE.Color(OAK))); b.lathe(m.bronze, [[0.001, -0.42], [0.045, -0.42], [0.045, 0.42], [0.001, 0.42]], 10, () => new THREE.Color(IRON_DARK)); }); },
      move: (o, t) => { o.rotation.x = t * SPIN; },
    },
    ...CRANKS.flatMap((c, i): NonNullable<AntikYard['moving']> => [
      { name: `balg${i}`, at: v3(HINGE, BY, ZF + c.z), ry: -Math.PI / 2, build: (_t, a) => wedgeBellows(a.b, a.m, BL, 0.6, 4410 + i), move: (o, t) => { o.scale.y = Math.max(0.08, (rodAt(c, t).end.y - BY - 0.12) / ((HINGE - c.x) / BL)); } },
      { name: `stange${i}`, at: v3(0, 0, 0), build: (_t, a) => { const { b, m } = a; b.beam(m.wood, v3(0, -0.04, 0), v3(0, ROD + 0.05, 0), 0.055, 0.06, shade(0xc99a62, i), { bevel: 0.2 }); for (const y of [0, ROD]) b.within(frame(v3(0, y, 0), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.001, -0.04], [0.06, -0.04], [0.06, 0.04], [0.001, 0.04]], 12, () => new THREE.Color(IRON))); }, move: (o, t) => { const e = rodAt(c, t); o.position.copy(e.end); o.rotation.x = Math.atan2(e.pin.z - e.end.z, e.pin.y - e.end.y); } },
    ]),
    {
      // Zahngitter: hebt sich in den Oberkiefer
      name: 'zaehne', at: v3(0, MOUTH.y, F.z + 1.26),
      build: (_t, a) => { const { b, m } = a, n = 6, w = (MOUTH.w * 2) / n; b.slab(m.bronze, -MOUTH.w, MOUTH.w, MOUTH.h - 0.12, MOUTH.h, -0.05, 0.04, new THREE.Color(IRON_DARK), { bev: 0.01, under: true }); for (let k = 0; k < n; k++) { const x = -MOUTH.w + (k + 0.5) * w; b.tube(m.marble, [v3(x, MOUTH.h - 0.1, 0), v3(x, MOUTH.h * 0.45, 0.02), v3(x, 0.03, 0)], [w * 0.47, w * 0.46, w * 0.3], new THREE.Color(IVORY), 8, 0.7); } },
      move: (o, t) => { o.position.y = gate(cycle(t, T)) * (MOUTH.h - 0.1); },
    },
    {
      name: 'rinne', at: P,
      build: (_t, a) => {
        const { b, m } = a, n = b.far ? 3 : 9, hw = 0.17, c = new THREE.Color(0xb4532f);
        const q = (k: number, z: number) => { const e = lerp(-1, 1, k / n); return v3(e * hw, -DROP * (z / TL) - 0.1 * (1 - e * e) + 0.06, z); };
        for (let k = 0; k < n; k++) { b.quad(m.clay, q(k, TL), q(k + 1, TL), q(k + 1, -0.16), q(k, -0.16), new THREE.Color(0x6a3224)); const dn = v3(0, -0.06, 0); b.quad(m.clay, q(k + 1, TL).add(dn), q(k, TL).add(dn), q(k, -0.16).add(dn), q(k + 1, -0.16).add(dn), c); b.quad(m.clay, q(k, TL).add(dn), q(k + 1, TL).add(dn), q(k + 1, TL), q(k, TL), c); }
        for (const s of [-1, 1]) b.beam(m.bronze, v3(s * (hw + 0.015), 0.05, -0.16), v3(s * (hw + 0.015), 0.05 - DROP, TL), 0.045, 0.09, new THREE.Color(IRON_DARK), { bevel: 0.2 });
        for (const z of [0.12, 0.62, 1.04]) b.beam(m.bronze, v3(-hw - 0.03, -0.07 - DROP * (z / TL), z), v3(hw + 0.03, -0.07 - DROP * (z / TL), z), 0.06, 0.05, new THREE.Color(IRON_DARK), { bevel: 0.2 });
      },
      move: (o, t) => { o.rotation.y = swing(cycle(t, T)); },
    },
    {
      name: 'pfanne', at: PAN, ry: PRY,
      build: (_t, a) => {
        const { b, m } = a, c = new THREE.Color(IRON_DARK);
        b.lathe(m.bronze, [[0.001, -0.13], [PR * 0.8, -0.12], [PR + 0.03, 0.04], [PR + 0.03, 0.08], [PR - 0.03, 0.08], [PR * 0.78, -0.07], [0.001, -0.08]], 30, (_q, k) => (k > 3 ? new THREE.Color(0x4a4448) : c));
        b.beam(m.bronze, v3(-PR - 0.26, 0.02, 0), v3(-PR + 0.02, 0.02, 0), 0.07, 0.07, new THREE.Color(IRON), { bevel: 0.25 }); b.beam(m.bronze, v3(PR - 0.02, 0.02, 0), v3(PR + 0.26, 0.02, 0), 0.07, 0.07, new THREE.Color(IRON), { bevel: 0.25 });
      },
      move: (o, t) => { o.rotation.x = tilt(cycle(t, T)); },
    },
  ],
};

export const rennofenModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

// ── Abläufe ─────────────────────────────────────────

/** Eimerkette: vorn voll hinauf, oben ausschütten, hinten leer hinab. */
function bucketChain(g: THREE.Group, m: AntikMaterials, anims: Anim[]) {
  const N = 12, H = SHAFT_Y - LOW, L = 2 * H + TAU * SPR, step = L / N, off = SPR + 0.06;
  const links = swarm(g, N * 5, (b) => { for (const s of [-1, 1]) b.block(m.bronze, s * 0.17, 0, 0, 0.03, step / 5 - 0.03, 0.045, new THREE.Color(IRON_DARK), 'y', 0.15); });
  // Eimer sitzt außen an der Kette: +Z zeigt weg von der Achse, +Y in Laufrichtung
  const pail = swarm(g, N, (b) => {
    const T0 = [v3(-0.16, 0.13, 0), v3(0.16, 0.13, 0), v3(0.16, 0.13, 0.27), v3(-0.16, 0.13, 0.27)], B0 = [v3(-0.13, -0.13, 0), v3(0.13, -0.13, 0), v3(0.13, -0.13, 0.14), v3(-0.13, -0.13, 0.14)], c = new THREE.Color(BRONZE), d = c.clone().multiplyScalar(0.5);
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; b.quad(m.bronze, B0[n], B0[k], T0[k], T0[n], c); b.quad(m.bronze, B0[k], B0[n], T0[n], T0[k], d); b.beam(m.bronze, T0[k], T0[n], 0.025, 0.035, new THREE.Color(IRON), { bevel: 0.2 }); }
    b.quad(m.bronze, B0[0], B0[1], B0[2], B0[3], c); b.quad(m.bronze, B0[3], B0[2], B0[1], B0[0], d);
  });
  const load = swarm(g, N, (b) => { for (let k = 0; k < 6; k++) b.blob(m.marble, v3((k % 3 - 1) * 0.09, 0.1 + (k > 2 ? 0.04 : 0), 0.07 + (k % 2) * 0.1), 0.075, 0.06, 0.07, shade(RUST_ROCK[k % 4], k, 0.1), k, 0.6, 0.15, 7, 5); });
  const e = new THREE.Euler(), p = v3(0, 0, 0);
  const at = (s: number, r: number): number => {
    // s = Meter auf der Kette ab unten vorn; Rückgabe: Neigung
    const w = ((s % L) + L) % L;
    if (w < H) { p.set(CX, LOW + w, ZF + r); return 0; }
    if (w < H + Math.PI * SPR) { const q = (w - H) / SPR; p.set(CX, SHAFT_Y + Math.sin(q) * r, ZF + Math.cos(q) * r); return -q; }
    if (w < 2 * H + Math.PI * SPR) { p.set(CX, SHAFT_Y - (w - H - Math.PI * SPR), ZF - r); return -Math.PI; }
    const q = (w - 2 * H - Math.PI * SPR) / SPR; p.set(CX, LOW - Math.sin(q) * r, ZF - Math.cos(q) * r); return -Math.PI - q;
  };
  const move = (t: number) => {
    const s = t * SPIN * -SPR;
    for (let i = 0; i < N * 5; i++) { e.set(at(-s + (i * step) / 5, SPR), 0, 0); links.put(i, p, e); }
    for (let i = 0; i < N; i++) { const w = -s + i * step, q = ((w % L) + L) % L; e.set(at(w, off), 0, 0); pail.put(i, p, e); if (q > 0.15 && q < H + SPR * 0.9) load.put(i, p, e); else load.hide(i); }
    links.done(); pail.done(); load.done();
  };
  move(0); anims.push(move);
  // Erz fällt im Takt der Eimer auf die Rutsche und in den Schacht
  const beat = step / (SPIN * SPR), first = (H + SPR * 0.9) / (SPIN * SPR);
  slideBeat(g, anims, beat, first);
}
const slideBeat = (g: THREE.Group, anims: Anim[], beat: number, first: number) => pour(g, anims, FALL, { n: 16, size: 0.075, tones: RUST_ROCK, time: 1.35, during: 0.35, width: 0.28, seed: 4500, age: (t) => cycle(t - first, beat), ease: 1.25 });

/** Schlacke: läuft aus dem Mund, füllt die Pfanne, erkaltet, rutscht als Kuchen auf die Halde. */
function slagRun(g: THREE.Group, m: AntikMaterials, anims: Anim[]) {
  const e = tip(LEFT), way = [v3(0, MOUTH.y + 0.03, F.z + 0.75), v3(0, MOUTH.y + 0.03, 0.42), P.clone().add(v3(0, 0.045, -0.1)), P.clone().add(v3(0, 0.03, 0)).lerp(e, 0.05), e.clone().add(v3(0, 0.02, 0)), e.clone().add(pol(LEFT, 0.1, -0.05)), e.clone().add(pol(LEFT, 0.13, -0.17))], L = wayLength(way);
  const run = moltenMaterial(anims, 0x2a1812), inlet = e.clone().add(pol(LEFT, 0.13, 0)).sub(PAN).setY(0).applyAxisAngle(v3(0, 1, 0), -PRY), cake = moltenMaterial(anims, 0x4a4246, [inlet.x, inlet.z]);
  g.add(ribbon(way, (k) => (k < 0.3 ? 0.5 - k * 0.8 : 0.25), run.mat));
  const pan = new THREE.Group(), pool = sheet(disc(PR * 0.86, 26), cake.mat), body = piece(pan, (b) => b.lathe(m.marble, [[0.001, -0.1], [PR * 0.72, -0.08], [PR * 0.86, 0]], 26, () => new THREE.Color(0x4a4246)));
  live(pan); pan.position.copy(PAN); pan.rotation.order = 'YXZ'; pan.rotation.y = PRY; pan.add(pool); g.add(pan);
  const step = (time: number) => {
    const t = cycle(time, T), out = clamp((t - 19.0) / 0.9, 0, 1), s = out * out * 1.15;
    run.set(clamp((t - OPEN + 0.2) / 2.2, 0, 1) * (L + 0.1), t < SHUT + 0.2 ? -1 : ((t - SHUT - 0.2) / 1.9) * (L + 0.1), 1);
    const grow = clamp((t - 2.7) / 6.2, 0, 1);
    pool.visible = body.visible = t > 2.7 && out < 1;
    pool.position.set(0, lerp(-0.07, 0.035, grow), s); body.position.set(0, pool.position.y - 0.005, s); body.scale.y = lerp(0.15, 1, grow);
    cake.set(clamp((t - 2.7) / 2.6, 0, 1) * PR * 2.1, -1, track(t, [[8.8, 1], [12, 0.62], [17, 0.12], [18.5, 0]]));
    // noch leer: nur was glüht, ist Schlacke; der Rest der Fläche bleibt dunkel wie die Pfanne
    cake.empty(t < 5.2 ? 1 : 0);
    pan.rotation.x = tilt(t);
  };
  step(0); anims.push(step);
  const lipAt = pol(PRY, PR + 0.35, -0.1).add(PAN);
  pour(g, anims, [lipAt.clone().add(v3(0, 0.1, 0)), lipAt.clone().lerp(HEAP, 0.4).setY(0.34), HEAP.clone().add(pol(PRY, -0.1, 0.34)), HEAP.clone().add(pol(PRY, 0.5, 0.08))], { n: 26, size: 0.13, tones: SLAG, time: 1.3, during: 0.45, width: 0.85, seed: 4520, age: (t) => cycle(t, T) - 19.7, ease: 1.1 });
}

/** Luppe: rollt aus dem Mund über die Rinne auf die Schienen, kühlt ab und fällt in den Kasten. */
function bloom(g: THREE.Group, anims: Anim[]) {
  const hot = hotMetal(), o = piece(g, (b) => lump(b, hot.mat, v3(0, 0, 0), 4)), e = tip(RIGHT), up = v3(0, LR * 0.85, 0);
  const way = [v3(0, MOUTH.y, F.z + 0.6), v3(0, MOUTH.y, 0.42), P.clone().add(v3(0, 0.02, 0)), e.clone(), Q0.clone(), Q0.clone().lerp(Q1, 0.52), Q1.clone(), BOX.clone().setY(0.34)].map((p) => p.add(up)), len = [0];
  for (let i = 1; i < way.length; i++) len.push(len[i - 1] + way[i].distanceTo(way[i - 1]));
  const dir = v3(0, 0, 0), axis = v3(0, 0, 0), roll = new THREE.Quaternion(), stop = len[5], end = len[7];
  const step = (time: number) => {
    const t = cycle(time, T), d = track(t, [[OPEN2 + 0.1, 0], [OPEN2 + 3.4, stop], [23.2, stop], [24.7, end]]), i = clamp(len.findIndex((q) => q >= d), 1, len.length - 1), f = (d - len[i - 1]) / (len[i] - len[i - 1]);
    o.visible = t > OPEN2 && t < 25.4;
    o.position.copy(way[i - 1]).lerp(way[i], f);
    dir.copy(way[i]).sub(way[i - 1]).setY(0).normalize(); axis.set(dir.z, 0, -dir.x);
    o.quaternion.setFromAxisAngle(axis, d / LR); roll.copy(o.quaternion);
    hot.set(track(t, [[OPEN2 + 1, 1], [16.5, 0.78], [20, 0.34], [23, 0.0]]));
    // sinkt zwischen die anderen, bevor der nächste kommt
    if (t > 24.7) o.position.y -= 0.16 * smoothstep(t, 24.7, 25.3);
  };
  step(0); anims.push(step);
}

/** Rennofen fürs Spiel: Glut, Schlacke, Luppe, Erz und Rauch als Effekte. */
export function buildRennofen(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), m = antikMaterials(kit, daylight);
  kilnFire(g, kit, daylight, anims, [{ at: v3(0, MOUTH.y + 0.01, F.z + 1.32), ry: 0, w: MOUTH.w * 0.95, h: MOUTH.h * 0.85, deep: 0.85, flame: 0.45 }]);
  // Augen: leuchten mit jedem Balgstoß auf
  const eye = new THREE.MeshBasicMaterial({ vertexColors: true }), eyes = piece(g, (b) => { for (const s of [-1, 1]) b.within(frame(onFace(s * 0.44, 1.98, 0.075), s * 0.32, Math.PI / 2), () => b.lathe(eye, [[0.17, 0], [0.12, 0.035], [0.05, 0.05], [0.001, 0.052]], 20, (_q, k) => new THREE.Color([0xb8280a, 0xff7a1c, 0xffd060, 0xffe890][k]))); });
  eyes.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  anims.push((t) => eye.color.setScalar(0.72 + 0.34 * Math.pow(Math.abs(Math.sin(t * SPIN)), 1.5) + 0.05 * Math.sin(t * 17)));
  bucketChain(g, m, anims); slagRun(g, m, anims); bloom(g, anims);
  sparks(g, anims, { n: 40, at: v3(0, MOUTH.y + 0.15, 0.45), dir: v3(0, 0.7, 1), spread: 0.8, speed: 1.9, life: 0.6, seed: 4540, age: (t, h) => { const q = cycle(t, T); return (q > OPEN && q < SHUT) || (q > OPEN2 && q < SHUT2) ? cycle(t + h * 9, 0.9) : -1; } });
  addSoftSmoke(g, daylight, anims, F.clone().setY(TOP + 0.35), { opacity: 0.42, size: 0.95, height: 3.6, tone: 0.5 });
  return g;
}
