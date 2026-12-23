// Waffenschmiede (Epoche 4, s_weaponsmith): eine Säulenhalle im Halbrund voller Schwerter und Schilde, in ihrer Mitte ein Schwenkkran. Er zieht
// das glühende Schwert aus dem Schachtofen, taucht es zischend ins Wasser, hält es an den Schleifstein, dass die Funken fliegen, und senkt es in die
// Schwerttruhe, die es verschluckt. Den Schleifstein treibt ein Steingewicht, das beim Zurückschwenken wieder hochgezogen wird.
// Alles in Metern (Platz 4,5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { AntikBin, antikMaterials, BLUE, BRONZE, column, GOLD, marble, OAK, palmette, RED, TILES, type AntikMaterials } from './antike';
import { antikModel, buildAntikYard, paving, pool, type Antik, type AntikYard } from './antikhof';
import { addSoftSmoke } from './effekte';
import { arcRoof, anvil, aspis, blade, embers, grindstone, HEARTH, hilt, hotMetal, IRON, IRON_DARK, piece, sparks, steam, STEEL, sword, xiphos, type Emblem } from './esse';
import { cycle, poolMaterial, track } from './fliessen';
import type { BauKit } from './kit';
import { arcSlab, arcStones, gear, ringBand } from './kultur';
import { frame, pick, pol, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;
const RAD = Math.PI / 180;

const R = 4.4;
const rim = (a: number) => 4.12 + 0.1 * Math.sin(a * 3 + 1.4) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 2901) - 0.5) * 0.4;
/** Halbrund um den Kran: Mitte, Säulen, Rückwand, Winkel. */
const O = v3(0, 0, 0.25), COL = 3.0, WALL = 3.95, A0 = 98 * RAD, A1 = 262 * RAD, P = 0.16, TOP = 2.45, BAYS = 8;
/** Kran: Arm, Höhe; Stationen (Winkel ab vorn). */
const ARM = 1.8, ARM_Y = 3.42, FIRE = -95 * RAD, DIP = -22 * RAD, GRIND = 52 * RAD, CHEST = 126 * RAD, HOOK = 0.34;
const SHAFT = 1.5, JAR = 1.05, STONE_Y = 1.02, SR = 0.52, BOX = 0.98, BLADE = 0.98;
const ROUND = 24, SPLASH = 4.75, G0 = 8.9, G1 = 13.4, DROP = 16.4;
const at = (a: number, r: number, y = 0) => pol(a, r, y).add(O);

/** Winkel des Arms und Höhe des Schwerts (Parierstange) am Haken. */
const swing = (t: number) => track(t, [[2.6, FIRE], [4.1, DIP], [7.2, DIP], [8.7, GRIND], [13.9, GRIND], [15.0, CHEST], [17.9, CHEST], [21.3, FIRE]]);
const height = (t: number) => (t > G0 && t < G1 ? 1.42 + 0.2 * Math.cos(((t - G0) / (G1 - G0)) * TAU * 2) : track(t, [[1.0, SHAFT + 0.08], [2.4, 2.72], [4.2, 2.72], [4.9, 1.12], [6.4, 1.12], [7.2, 2.5], [8.4, 2.5], [G0, 1.62], [G1, 1.62], [14.0, 2.5], [14.9, 2.5], [DROP, BOX + 0.02], [17.0, BOX + 0.02], [17.8, 2.72], [21.4, 2.72], [23.2, SHAFT + 0.08]]));
/** Gewicht des Schleifsteins: sinkt beim Schleifen, wird beim Zurückschwenken aufgezogen. */
const weight = (t: number) => track(t, [[G0 - 0.4, 2.35], [G1 + 0.3, 0.45], [17.9, 0.45], [21.6, 2.35]]);
const WHEEL = at(GRIND, ARM).add(v3(Math.cos(GRIND), 0, -Math.sin(GRIND)).multiplyScalar(SR + 0.055)).setY(STONE_Y), WRY = GRIND - Math.PI / 2, DRUM = 0.62;

function buildHall(a: Antik) {
  const { b, m, bronze } = a, S: Emblem[] = ['bolt', 'star', 'lambda', 'tree'];
  b.within(frame(O), () => {
    arcStones(b, m.marble, { r0: COL - 0.34, r1: WALL + 0.12, y0: -0.05, y1: P, a0: A0 - 0.05, a1: A1 + 0.05 }, 0.8, marble, 10, { outer: true, bev: 0.016 });
    // Rückwand: außen Quader, innen rot mit blauem Band
    for (let j = 0; j < 6; j++) arcStones(b, m.marble, { r0: WALL - 0.2, r1: WALL, y0: P + j * 0.45, y1: P + (j + 1) * 0.45, a0: A0, a1: A1 }, 0.8, marble, 40 + j * 30, { outer: true, bev: 0.01, inner: false });
    const as = range(A0, A1, b.far ? 10 : 40), y1 = P + 2.7;
    b.grid(bronze.plaster, as, [P, P + 0.55, P + 0.56, P + 1.9, P + 1.91, y1], (q, y) => ({ p: pol(q, WALL - 0.21, y), uv: [q * 1.6, y / 2.4], c: new THREE.Color(y < P + 0.555 ? 0x39505f : y < P + 1.905 ? 0xb8482f : 0xf0d9a8), s: 0.9 }), { flip: true });
    b.within(frame(v3(0, 0, 0)), () => { for (let i = 0; i < (b.far ? 8 : 26); i++) { const n = b.far ? 8 : 26, p = lerp(A0, A1, i / n), s = lerp(A0, A1, (i + 1) / n); b.band(m.paint, pol(s, WALL - 0.215, P + 1.9), pol(p, WALL - 0.215, P + 1.9), pol(p, WALL - 0.215, P + 2.1), pol(s, WALL - 0.215, P + 2.1), 0, 2); } });
    for (const q of [A0, A1]) b.within(frame(pol(q, (COL + WALL) / 2 + 0.36, 0), q), () => { b.slab(m.marble, -0.13, 0.13, P, P + TOP + 0.42, -0.2, 0.2, marble(q * 9), { bev: 0.016 }); });
    for (let i = 0; i <= BAYS; i++) { const q = lerp(A0 + 0.05, A1 - 0.05, i / BAYS), p = pol(q, COL, 0); column(b, m, p.x, p.z, P, TOP, 0.12, 60 + i, 16); }
    // Gebälk nach innen: Balken, roter Fries mit blauen Klötzen, Gesims
    const e = { a0: A0 - 0.03, a1: A1 + 0.03 }, y = P + TOP, seg = b.far ? 10 : 36;
    arcSlab(b, m.marble, { r0: COL - 0.17, r1: COL + 0.17, y0: y, y1: y + 0.16, ...e }, marble(90), { seg, bev: 0.01 });
    arcSlab(b, m.marble, { r0: COL - 0.14, r1: COL + 0.17, y0: y + 0.16, y1: y + 0.36, ...e }, new THREE.Color(RED), { seg, bev: 0 });
    arcSlab(b, m.marble, { r0: COL - 0.3, r1: COL + 0.17, y0: y + 0.36, y1: y + 0.44, ...e }, marble(91), { seg, bev: 0.012 });
    for (let i = 0; i <= BAYS * 2; i++) b.within(frame(pol(lerp(A0 + 0.05, A1 - 0.05, i / (BAYS * 2)), COL - 0.14, y + 0.26), lerp(A0 + 0.05, A1 - 0.05, i / (BAYS * 2)) + Math.PI), () => { if (i % 2 === 0) for (let j = -1; j <= 1; j++) b.block(m.marble, j * 0.055, 0, 0.012, 0.045, 0.2, 0.03, shade(BLUE, i + j, 0.06), 'y', b.far ? 0 : 0.15); else if (!b.far) b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.075, 0], [0.075, 0.012], [0.03, 0.02], [0.001, 0.03]], 12, () => new THREE.Color(GOLD))); });
    arcRoof(b, m, { r0: COL - 0.42, r1: WALL + 0.16, y0: y + 0.44, y1: y + 0.95, a0: A0 - 0.06, a1: A1 + 0.06 }, TILES, 100);
    arcSlab(b, m.marble, { r0: WALL + 0.02, r1: WALL + 0.17, y0: y + 0.2, y1: y + 1.0, ...e }, marble(92), { seg, outer: true, bev: 0.01 });
    for (const q of [A0 - 0.04, A1 + 0.04, Math.PI]) { const p = pol(q, WALL + 0.09, y + 1.03); palmette(b, m.gold, frame(p, q === Math.PI ? 0 : q + (q < Math.PI ? -1.7 : 1.7)).multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5)), new THREE.Color(GOLD), 7, true); }
    arcSlab(b, m.marble, { r0: WALL - 0.02, r1: WALL + 0.012, y0: P + 1.8, y1: P + 2.25, ...e }, new THREE.Color(RED), { seg, outer: true, bev: 0 });
    for (let i = 0; i < 9; i++) { const q = lerp(A0 + 0.1, A1 - 0.1, i / 8); b.within(frame(pol(q, WALL + 0.02, P + 2.02), q), () => (i % 2 ? sword(b, m, frame(v3(0.42, 0, 0.02), 0, 0, -Math.PI / 2), 0.7, 0x2f4f7a, i) : aspis(b, m, frame(v3(0, 0, 0)), 0.3, [0x2f72b4, 0xf0e2c0, 0x3a3f48][(i / 2) % 3], S[(i / 2) % 4], [0xffcf62, 0xb8402e, 0xffcf62][(i / 2) % 3], i))); }
    // Waffen an der Wand, je Feld eine Art
    for (let i = 0; i < BAYS; i++) {
      const q = lerp(A0 + 0.05, A1 - 0.05, (i + 0.5) / BAYS);
      b.within(frame(pol(q, WALL - 0.24, P), q + Math.PI), () => {
        if (i % 2) { aspis(b, m, frame(v3(0, 1.22, 0.02)), 0.42, [0x2f72b4, 0xf0e2c0, 0x3a3f48, 0xe0a53c][(i - 1) / 2], S[(i - 1) / 2], [0xffcf62, 0xb8402e, 0xffcf62, 0x2f4f7a][(i - 1) / 2], i); return; }
        b.beam(m.wood, v3(-0.44, 1.62, 0.03), v3(0.44, 1.62, 0.03), 0.06, 0.06, shade(OAK, i), { bevel: 0.2 });
        for (let k = -1; k <= 1; k++) sword(b, m, frame(v3(k * 0.28, 1.6, 0.06)), 0.8 - Math.abs(k) * 0.08, [0x7a3a26, 0x2f4f7a, 0x7a3a26][k + 1], i * 3 + k);
      });
    }
  });
}

/** Schachtofen, Wasserkrug, Schleifbock mit Gewicht, Schwerttruhe, Kranfuß. */
function buildStations(a: Antik) {
  const { b, m } = a, iron = new THREE.Color(IRON_DARK);
  b.within(frame(at(FIRE, ARM)), () => {
    const rows = b.far ? 3 : 7, h = SHAFT / rows, r = (k: number) => 0.62 - 0.17 * k;
    for (let j = 0; j < rows; j++) arcStones(b, m.marble, { r0: r((j + 0.5) / rows) - 0.24, r1: r((j + 0.5) / rows), y0: j * h - 0.02, y1: (j + 1) * h - 0.02, a0: j * 0.4, a1: j * 0.4 + TAU }, 0.36, (s) => pick(HEARTH, s).multiplyScalar(j > rows - 3 ? 0.8 : 1), 200 + j * 30, { outer: true, bev: 0.014, ends: false });
    for (const k of [0.28, 0.72]) b.lathe(m.bronze, [[r(k) + 0.01, SHAFT * k - 0.04], [r(k) + 0.028, SHAFT * k - 0.03], [r(k) + 0.024, SHAFT * k + 0.03], [r(k) - 0.01, SHAFT * k + 0.04]], 26, () => iron);
    b.lathe(m.marble, [[0.24, SHAFT - 0.03], [0.22, SHAFT - 0.4]], 16, () => new THREE.Color(0x4a2418));
    // Schürloch nach vorn
    b.within(frame(v3(0, 0, 0), 0.55), () => { for (const s of [-1, 1]) b.slab(m.marble, s * 0.2 - 0.06, s * 0.2 + 0.06, 0, 0.44, 0.5, 0.68, pick(HEARTH, 230 + s), { bev: 0.012 }); b.slab(m.marble, -0.3, 0.3, 0.44, 0.56, 0.48, 0.7, pick(HEARTH, 233), { bev: 0.014, under: true }); b.quad(m.marble, v3(-0.14, 0, 0.61), v3(0.14, 0, 0.61), v3(0.14, 0.44, 0.61), v3(-0.14, 0.44, 0.61), new THREE.Color(0x1c1210)); });
  });
  // Großer Wasserkrug, halb in den Boden gesetzt
  b.within(frame(at(DIP, ARM)), () => {
    b.lathe(m.clay, [[0.2, 0], [0.34, 0.14], [0.45, 0.42], [0.45, 0.68], [0.36, 0.9], [0.32, 0.97], [0.39, 1.01], [0.39, JAR], [0.3, JAR], [0.28, 0.9]], b.far ? 24 : 32, (_q, k) => new THREE.Color(k === 3 || k === 7 ? 0x3a2a24 : k > 7 ? 0x7a4a34 : 0xd8794a));
    ringBand(b, m, 0.456, 0.45, 0.65, 0, 12);
    for (let k = 0; k < (b.far ? 5 : 11); k++) b.blob(m.marble, pol((k / (b.far ? 5 : 11)) * TAU, 0.36, 0.06), 0.13, 0.1, 0.11, pick(HEARTH, 250 + k), k, 0.8, 0.08, 8, 5);
  });
  // Schleifbock: zwei Lager, Seiltrommel, hoher Pfosten mit Rolle für das Gewicht
  b.within(frame(WHEEL.clone().setY(0), WRY), () => {
    b.slab(m.marble, -0.36, 0.95, 0, 0.12, -0.42, 0.42, marble(260), { bev: 0.018 });
    for (const x of [-0.24, 0.24]) for (const s of [-1, 1]) b.beam(m.wood, v3(x, 0.1, s * 0.34), v3(x, STONE_Y + 0.05, s * 0.05), 0.09, 0.1, shade(OAK, 262 + s + x * 4), { bevel: 0.15 });
    for (const s of [-1, 1]) b.beam(m.wood, v3(0.82, 0.1, s * 0.3), v3(0.82, 2.98, s * 0.05), 0.1, 0.1, shade(OAK, 266 + s), { bevel: 0.15 });
    b.beam(m.wood, v3(0.92, 3.0, 0), v3(DRUM - 0.16, 3.0, 0), 0.12, 0.14, shade(OAK, 270), { bevel: 0.15 });
    b.within(frame(v3(DRUM, 2.8, 0.14), 0, 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, -0.05], [0.13, -0.05], [0.1, 0], [0.13, 0.05], [0.001, 0.05]], 16, () => new THREE.Color(GOLD)));
    b.beam(m.wood, v3(DRUM, 2.95, 0.14), v3(DRUM, 2.8, 0.14), 0.05, 0.05, shade(OAK, 271), { bevel: 0 });
    b.tube(m.wood, [v3(DRUM, STONE_Y, 0.11), v3(DRUM, 2.8, 0.02)], [0.016], new THREE.Color(0xe8c890), 6);
    // Schleiftrog
    for (const s of [-1, 1]) b.slab(m.wood, -0.17, 0.17, 0.12, 0.42, s * 0.46 - 0.03, s * 0.46 + 0.03, shade(OAK, 273 + s), { bev: 0.01 });
  });
  // Schwerttruhe: Marmorblock mit Schlitzen, fertige Schwerter stecken darin
  b.within(frame(at(CHEST, ARM), CHEST), () => {
    b.slab(m.marble, -0.62, 0.62, 0, 0.14, -0.3, 0.3, marble(280), { bev: 0.02 });
    b.slab(m.marble, -0.54, 0.54, 0.14, BOX - 0.1, -0.23, 0.23, marble(281), { bev: 0.012 });
    b.slab(m.marble, -0.6, 0.6, BOX - 0.1, BOX, -0.29, 0.29, marble(282), { bev: 0.016, under: true });
    for (const f of [0, Math.PI]) b.within(frame(v3(0, 0, 0), f), () => { b.slab(m.marble, -0.46, 0.46, 0.24, 0.78, 0.228, 0.24, new THREE.Color(BLUE), { bev: 0 }); if (!b.far) for (const s of [-1, 1]) b.within(frame(v3(0, 0.5, 0.25), 0, 0, s * 0.72), () => sword(b, m, frame(v3(0, 0.21, s * 0.008)), 0.4, 0xb8402e, s)); });
    for (let k = -2; k <= 2; k++) { b.block(m.marble, k * 0.22, BOX + 0.002, 0, 0.13, 0.006, 0.05, new THREE.Color(0x1c1614), 'x', 0); if (k) b.within(frame(v3(k * 0.22, BOX + 0.012, 0)), () => hilt(b, m, 1.04, [0x7a3a26, 0x2f4f7a, 0, 0x3f6a42, 0x7a3a26][k + 2])); }
  });
  // Kranfuß
  b.within(frame(O), () => {
    b.lathe(m.marble, [[0.62, 0], [0.62, 0.14], [0.5, 0.17], [0.46, 0.34], [0.001, 0.35]], 28, (q) => marble(290 + Math.floor(q * 2)));
    b.lathe(m.gold, [[0.505, 0.18], [0.53, 0.2], [0.49, 0.23]], 28, () => new THREE.Color(GOLD));
  });
}

function buildGoods(a: Antik) {
  const { b, m } = a;
  anvil(b, m, frame(v3(0.55, 0, 3.3), 0.4), 0.72, 0.95, 300);
  if (!b.far) b.within(frame(v3(0.55, 0.755, 3.3), 0.7, 0, Math.PI / 2), () => sword(b, m, frame(v3(0, 0.36, 0), Math.PI / 2), 0.7, 0x2f4f7a, 5));
  // Fass mit Speeren, Eisenbarren, Holzgriffe und Lederrollen auf der Bank
  b.within(frame(v3(-2.75, 0, 2.35)), () => {
    b.lathe(m.wood, [[0.26, 0], [0.32, 0.32], [0.28, 0.66], [0.24, 0.66], [0.24, 0.5], [0.001, 0.5]], 20, (q, i) => (i > 3 ? new THREE.Color(0x4a3626) : shade(OAK, 310 + Math.floor(q * 2.6), 0.12)));
    if (!b.far) for (const y of [0.13, 0.52]) b.lathe(m.bronze, [[0.295, y - 0.025], [0.315, y], [0.295, y + 0.025]], 20, () => new THREE.Color(IRON_DARK));
    for (let k = 0; k < (b.far ? 3 : 8); k++) { const q = (k / (b.far ? 3 : 8)) * TAU, p = pol(q, 0.1, 0.3), e = pol(q, 0.32, 1.75); b.tube(m.wood, [p, e], [0.02, 0.017], shade(0xc99a62, k, 0.1), 6); const d = e.clone().sub(p).normalize(); b.within(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, -1, 0), d)).setPosition(e), () => blade(b, m.bronze, 0.3, xiphos(0.045), 0.013, shade(STEEL, k, 0.05))); }
  });
  b.within(frame(v3(-1.35, 0, 3.3), -0.25), () => {
    b.slab(m.wood, -0.62, 0.62, 0.52, 0.6, -0.27, 0.27, shade(OAK, 320), { bev: 0.014, under: true });
    for (const x of [-0.48, 0.48]) b.slab(m.wood, x - 0.05, x + 0.05, 0, 0.52, -0.22, 0.22, shade(OAK, 322 + x), { bev: 0.01 });
    for (let k = 0; k < (b.far ? 1 : 5); k++) b.beam(m.wood, v3(-0.48 + k * 0.075, 0.625, -0.14), v3(-0.48 + k * 0.075, 0.625, 0.12), 0.05, 0.04, shade(0xd8a870, k, 0.12), { bevel: 0.25 });
    for (let k = 0; k < 3; k++) b.within(frame(v3(0.12 + k * 0.17, 0.665, k === 1 ? 0.03 : -0.02), 0.3, Math.PI / 2), () => b.lathe(m.clay, [[0.001, -0.13], [0.065, -0.13], [0.065, 0.13], [0.03, 0.13], [0.001, 0.12]], 14, () => shade([0xa8623a, 0xb8482f, 0x7a4a2c][k], k)));
  });
  for (let j = 0; j < 3; j++) for (let k = 0; k < 3 - j; k++) b.within(frame(v3(2.6 + (k + j / 2) * 0.17, j * 0.09, 2.6), 0.2), () => b.slab(m.bronze, -0.07, 0.07, 0, 0.08, -0.36, 0.36, shade(IRON, k + j * 3, 0.1), { bev: 0.018 }));
}

const S: AntikYard = {
  key: 'waffenschmiede-1', distance: 52,
  fires: [{ at: at(FIRE, ARM, SHAFT - 0.12), r: 0.15, h: 0.62, light: 6 }],
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x6e5a4a), 0.4 * (1 - smoothstep(Math.hypot(x + 1.8, z - 0.1), 0.6, 1.5))); return 0.86 + 0.14 * smoothstep(-Math.hypot(x - O.x, z - O.z), -2.6, -2.0); }, 0.95);
    buildHall(a); buildStations(a); buildGoods(a);
    paving(a.b, a.m, -2.4, 2.4, -2.4, 3.9, 0.55, 0.1, 340, (x, z) => { const r = Math.hypot(x, z - O.z); return r > 0.55 && r < 2.6 && !(z > 3) || (Math.abs(x + 0.35) < 0.5 && z > 2 && z < 3.9); });
    dressYard(t, R, rim, 50, 80, (x, z) => z > 1.4 && Math.hypot(x, z - O.z) > 2.7 && Math.hypot(x - 0.55, z - 3.3) > 0.6 && Math.hypot(x + 1.35, z - 3.3) > 0.8 && Math.hypot(x + 2.75, z - 2.35) > 0.5 && Math.hypot(x - 2.7, z - 2.6) > 0.6);
  },
  moving: [
    {
      // Kran: Mast, Arm mit Strebe und Gegengewicht; Arm zeigt nach +Z
      name: 'kran', at: O,
      build: (_t, a) => {
        const { b, m } = a, iron = new THREE.Color(IRON_DARK);
        b.lathe(m.wood, [[0.17, 0.34], [0.13, ARM_Y + 0.05], [0.001, ARM_Y + 0.06]], 14, (q) => shade(OAK, 400 + Math.floor(q * 2), 0.08));
        for (const y of [0.9, 1.9, 2.9]) b.lathe(m.bronze, [[0.165, y - 0.04], [0.175, y - 0.03], [0.17, y + 0.03], [0.15, y + 0.04]], 14, () => iron);
        b.within(frame(v3(0, 0.44, 0)), () => gear(b, m.bronze, 0.36, 0.1, 18, new THREE.Color(BRONZE)));
        b.beam(m.wood, v3(0, ARM_Y + 0.1, -1.0), v3(0, ARM_Y + 0.1, ARM + 0.16), 0.17, 0.2, shade(OAK, 402), { w1: 0.13, h1: 0.15, bevel: 0.12 });
        b.beam(m.wood, v3(0, 2.35, 0.08), v3(0, ARM_Y + 0.02, 1.05), 0.11, 0.11, shade(OAK, 403), { bevel: 0.15 }); b.beam(m.wood, v3(0, 2.7, -0.08), v3(0, ARM_Y + 0.02, -0.6), 0.1, 0.1, shade(OAK, 404), { bevel: 0.15 });
        for (const x of [-1, 1]) b.beam(m.wood, v3(x * 0.03, ARM_Y + 0.62, 0), v3(x * 0.05, ARM_Y + 0.2, ARM - 0.1), 0.02, 0.02, new THREE.Color(0xe8c890), { bevel: 0.2 });
        b.beam(m.wood, v3(0, ARM_Y + 0.62, 0), v3(0, ARM_Y + 0.2, -0.85), 0.022, 0.022, new THREE.Color(0xe8c890), { bevel: 0.2 });
        b.lathe(m.gold, [[0.05, ARM_Y + 0.18], [0.05, ARM_Y + 0.62], [0.09, ARM_Y + 0.66], [0.06, ARM_Y + 0.76], [0.001, ARM_Y + 0.84]], 12, () => new THREE.Color(GOLD));
        b.beam(m.wood, v3(0, ARM_Y, -0.82), v3(0, ARM_Y - 0.25, -0.82), 0.03, 0.03, new THREE.Color(0xe8c890), { bevel: 0.2 }); b.slab(m.marble, -0.19, 0.19, ARM_Y - 0.68, ARM_Y - 0.25, -1.01, -0.63, pick(HEARTH, 410), { bev: 0.025, under: true });
        b.within(frame(v3(0, ARM_Y - 0.06, ARM), 0, 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, -0.05], [0.11, -0.05], [0.08, 0], [0.11, 0.05], [0.001, 0.05]], 16, () => new THREE.Color(GOLD)));
      },
      move: (o, t) => { o.rotation.y = swing(cycle(t, ROUND)); },
    },
    {
      name: 'ritzel', at: at(200 * RAD, 0.5, 0.44),
      build: (_t, a) => { const { b, m } = a; gear(b, m.gold, 0.14, 0.1, 8, new THREE.Color(GOLD)); b.lathe(m.bronze, [[0.04, -0.3], [0.04, 0.42], [0.001, 0.43]], 10, () => new THREE.Color(IRON_DARK)); b.beam(m.wood, v3(-0.22, 0.38, 0), v3(0.22, 0.38, 0), 0.05, 0.05, shade(OAK, 412), { bevel: 0.2 }); },
      move: (o, t) => { o.rotation.y = -swing(cycle(t, ROUND)) * 2.6; },
    },
    {
      name: 'schleifstein', at: WHEEL, ry: WRY,
      build: (_t, a) => { const { b, m } = a; grindstone(b, m, SR, 0.17, 5); b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => { b.lathe(m.bronze, [[0.001, 0.36], [0.04, 0.36], [0.04, -0.9], [0.001, -0.9]].reverse() as Array<[number, number]>, 12, () => new THREE.Color(IRON)); b.lathe(m.wood, [[0.001, -DRUM - 0.1], [0.15, -DRUM - 0.1], [0.11, -DRUM - 0.07], [0.11, -DRUM + 0.07], [0.15, -DRUM + 0.1], [0.001, -DRUM + 0.1]], 18, () => shade(OAK, 415)); }); },
      move: (o, t) => { o.rotation.x = weight(cycle(t, ROUND)) * 14; },
    },
    {
      name: 'gewicht', at: WHEEL.clone().setY(0).add(v3(DRUM * Math.cos(WRY) + 0.27 * Math.sin(WRY), 0, -DRUM * Math.sin(WRY) + 0.27 * Math.cos(WRY))), ry: WRY,
      build: (_t, a) => { const { b, m } = a; b.lathe(m.marble, [[0.001, -0.42], [0.14, -0.42], [0.17, -0.36], [0.13, -0.06], [0.06, 0], [0.001, 0]], 16, () => pick(HEARTH, 420)); b.lathe(m.bronze, [[0.152, -0.26], [0.165, -0.24], [0.15, -0.2]], 16, () => new THREE.Color(IRON_DARK)); },
      move: (o, t) => { o.position.y = weight(cycle(t, ROUND)); },
    },
  ],
};

export const waffenschmiedeModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Das Schwert am Haken, das letzte in der Truhe und die Seile. */
function swords(g: THREE.Group, m: AntikMaterials, anims: Anim[]) {
  const hot = hotMetal(), w = xiphos(0.062), L = BLADE, rope = new THREE.Color(0xe8c890);
  const grip = (b: AntikBin) => hilt(b, m, 1.04, 0x7a3a26);
  const active = piece(g, (b) => { blade(b, hot.mat, L, w, 0.018, new THREE.Color(STEEL)); grip(b); }), last = piece(g, (b) => { blade(b, m.bronze, L, w, 0.018, new THREE.Color(STEEL)); grip(b); });
  const hook = piece(g, (b) => { b.tube(m.bronze, [v3(0, 0.1, 0), v3(0, 0.02, 0)], [0.022], new THREE.Color(IRON_DARK), 7); for (const s of [-1, 1]) b.tube(m.bronze, [v3(0, 0.03, 0), v3(s * 0.055, -0.03, 0), v3(s * 0.05, -0.13, 0), v3(s * 0.022, -0.17, 0)], [0.014], new THREE.Color(IRON), 6); }), line = piece(g, (b) => b.tube(m.wood, [v3(0, 0, 0), v3(0, 1, 0)], [0.017], rope, 6)), cord = piece(g, (b) => b.tube(m.wood, [v3(0, 0, 0), v3(0, 1, 0)], [0.016], rope, 6));
  const W = S.moving![3].at;
  const step = (time: number) => {
    const t = cycle(time, ROUND), a = swing(t), h = height(t), p = at(a, ARM, h), sway = 0.05 * Math.sin(t * 2.6) * (t > 2.4 && t < 4.4 || t > 7 && t < 8.8 || t > 14 && t < 15.4 ? 1 : 0.15);
    hot.set(t < 2 ? lerp(0.9, 1, t / 2) : track(t, [[2, 1], [SPLASH, 0.78], [SPLASH + 0.9, 0]]));
    active.visible = t < DROP + 0.3;
    active.position.copy(p); active.rotation.set(0, a, sway);
    hook.position.copy(p).setY(h + HOOK); hook.rotation.set(0, a, sway * 0.5);
    line.position.copy(p).setY(h + HOOK + 0.08); line.scale.y = Math.max(0.05, ARM_Y - 0.1 - h - HOOK);
    // fertiges Schwert: steckt in der Truhe und sinkt vor dem nächsten hinein
    const o = t < DROP + 0.3 ? t + ROUND : t;
    last.position.copy(at(CHEST, ARM, BOX + 0.02 - track(o, [[ROUND + 4, 0], [ROUND + 7, 0.42]]))); last.rotation.y = CHEST; last.visible = o < ROUND + 7;
    const y = weight(t); cord.position.set(W.x, y, W.z); cord.scale.y = 2.8 - y;
  };
  step(0); anims.push(step);
}

/** Waffenschmiede fürs Spiel: Schwert, Glut, Funken, Dampf und Rauch als Effekte. */
export function buildWaffenschmiede(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), F = at(FIRE, ARM), J = at(DIP, ARM);
  embers(g, anims, F.clone().setY(SHAFT - 0.2), 0.32, 0.32, 5);
  embers(g, anims, F.clone().add(pol(0.55, 0.55, 0.03)), 0.26, 0.2, 9);
  swords(g, antikMaterials(kit, daylight), anims);
  g.add(pool(0.3, JAR - 0.06, J, poolMaterial(anims)));
  steam(g, daylight, anims, J.clone().setY(JAR), (t) => cycle(t, ROUND) - SPLASH + 0.1, { size: 1.0, height: 2.0, during: 1.3 });
  // Der Stein dreht oben auf das Schwert zu: Funken fliegen nach unten und zur Mitte
  const touch = WHEEL.clone().add(v3(-Math.cos(GRIND), 0, Math.sin(GRIND)).multiplyScalar(SR)), dir = v3(-Math.cos(GRIND) * 0.55, -0.5, Math.sin(GRIND) * 0.55);
  sparks(g, anims, { n: 130, size: 0.034, at: touch, dir: dir.clone().setY(0.35), spread: 0.55, speed: 2.6, life: 0.55, seed: 31, age: (t, h) => { const q = cycle(t, ROUND); return q > G0 + 0.1 && q < G1 - 0.1 ? cycle(t + h * 7, 0.55) : -1; } });
  addSoftSmoke(g, daylight, anims, F.clone().setY(SHAFT + 0.5), { opacity: 0.32, size: 0.55, height: 3, tone: 0.45 });
  return g;
}
