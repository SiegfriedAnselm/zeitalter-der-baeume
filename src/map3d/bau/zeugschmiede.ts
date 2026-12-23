// Zeugschmiede (Epoche 4, s_toolsmith): ein runder weißer Mühlenturm mit rot und hell bespannten Segeln treibt über Wellbaum, Kurbel und Wippe eine
// Stanze. Ein glühendes Sägeblatt kommt aus dem Ofen, rückt bei jedem Schlag um einen Zahn weiter, die Abschnitte fallen in den Korb, und das
// fertige Blatt gleitet zum Härten in den Wassertrog. Dahinter eine Werkzeughalle. Alles in Metern (Platz 4,5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { type AntikBin, antikMaterials, column, GOLD, marble, OAK, RED, type AntikMaterials } from './antike';
import { antikModel, axes, buildAntikYard, crown, paving, type Antik, type AntikYard } from './antikhof';
import { addSoftSmoke } from './effekte';
import { anvil, embers, HEARTH, hotMetal, IRON, IRON_DARK, piece, sparks, stack, steam, stretch, tool } from './esse';
import { cycle, poolMaterial, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones, coneRoof, gear, ringBand } from './kultur';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard } from './urzeit';
import { ard } from './weide';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 4.4;
const rim = (a: number) => 4.12 + 0.1 * Math.sin(a * 3 + 0.4) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 3101) - 0.5) * 0.4;
/** Turm, Windrad (Nabe) und Halbmesser der Segel. */
const M = v3(-1.95, 0, -1.7), TR = 1.22, TH = 3.55, HUB = v3(-1.95, 3.35, 0.02), SAIL = 1.9;
/** Stanze: Ort, Tischhöhe; Kurbelwelle, Wippe. */
const P = v3(0.5, 0.84, 1.1), HUBH = 0.12, SHY = 0.95, SHZ = -0.95, RY = 2.12, RZ = 0.1;
/** Schläge: Abstand, erster Schlag (Nummer), Zähne und Teilung. Ein Umlauf = 22 Schläge. */
const BEAT = 1.1, FIRST = 4, TEETH = 13, PITCH = 0.115, LEN = TEETH * PITCH + 0.1, ROUND = BEAT * 22, W0 = 0.2;
const RAIL = 0.72, OVEN = v3(3.15, 0, 1.0), OUTER = 2.36, TROUGH = { x0: -2.65, x1: -0.78, z0: 0.72, z1: 1.36, h: 0.62 };
const hit = (k: number) => (FIRST + k + 0.5) * BEAT;

/** Linkes Ende des Blatts: aus dem Ofen, Zahn für Zahn unter der Stanze durch, dann über den Trog. */
const KEYS: Array<[number, number]> = [[1.6, OUTER], [hit(0) - 0.35, P.x - PITCH], ...range(1, TEETH - 1, TEETH - 2).flatMap((k): Array<[number, number]> => [[hit(k) - 0.85, P.x - k * PITCH], [hit(k) - 0.35, P.x - (k + 1) * PITCH]]), [hit(TEETH - 1) + 0.3, P.x - TEETH * PITCH], [hit(TEETH) + 1.1, TROUGH.x0 + 0.12]];
const left = (t: number) => track(t, KEYS);
const FALL = hit(TEETH) + 1.25;
const carriage = (t: number) => (t < FALL + 0.2 ? left(t) : track(t, [[FALL + 0.2, TROUGH.x0 + 0.12], [ROUND - 0.5, OUTER]]));
const turn = (t: number) => (t / BEAT) * TAU;

function buildMill(a: Antik) {
  const { b, m } = a, courses = b.far ? 4 : 11, r = (y: number) => TR - 0.1 * (y / TH);
  b.within(frame(M), () => {
    arcStones(b, m.marble, { r0: TR - 0.3, r1: TR + 0.12, y0: -0.05, y1: 0.24, a0: 0, a1: TAU }, 0.6, marble, 10, { outer: true, bev: 0.02, ends: false });
    for (let j = 0; j < courses; j++) { const y0 = 0.24 + (j * (TH - 0.24)) / courses, y1 = 0.24 + ((j + 1) * (TH - 0.24)) / courses; arcStones(b, m.marble, { r0: r(y0) - 0.24, r1: r((y0 + y1) / 2), y0, y1, a0: j * 0.31, a1: j * 0.31 + TAU }, 0.62, marble, 40 + j * 40, { outer: true, bev: 0.012, ends: false }); }
    ringBand(b, m, r(TH) + 0.02, TH - 0.5, TH - 0.22, 0, 14);
    b.lathe(m.marble, [[r(TH), TH - 0.12], [r(TH) + 0.14, TH - 0.02], [r(TH) + 0.14, TH + 0.06], [r(TH) - 0.05, TH + 0.06]], 36, () => new THREE.Color(RED));
    coneRoof(b, m, TR + 0.28, TH + 0.05, 1.05, 26, 5, 100);
    // Tür und Fenster
    b.within(frame(pol(0.62, TR - 0.02, 0), 0.62), () => {
      for (const s of [-1, 1]) b.slab(m.marble, s * 0.36 - 0.07, s * 0.36 + 0.07, 0.1, 1.62, -0.1, 0.12, marble(20 + s), { bev: 0.014 });
      b.slab(m.marble, -0.5, 0.5, 1.62, 1.8, -0.1, 0.16, marble(23), { bev: 0.016, under: true });
      for (let k = 0; k < 4; k++) b.slab(m.wood, -0.29 + k * 0.145, -0.29 + (k + 1) * 0.145 - 0.006, 0.12, 1.62, -0.04, 0.04, shade(0x3f78a4, k, 0.1), { bev: 0.008 });
      for (const y of [0.45, 1.25]) b.slab(m.bronze, -0.27, 0.27, y, y + 0.06, 0.04, 0.055, new THREE.Color(IRON_DARK), { bev: 0.006 });
    });
    for (const [q, y] of [[1.9, 2.0], [-1.2, 1.6], [3.4, 2.1]]) b.within(frame(pol(q, r(y), y), q), () => { b.slab(m.marble, -0.2, 0.2, 0, 0.5, -0.05, 0.05, marble(q * 7), { bev: 0.014 }); b.slab(m.marble, -0.12, 0.12, 0.07, 0.43, 0.04, 0.056, new THREE.Color(0x2a2a30), { bev: 0 }); });
    // Lager des Windrads
    b.slab(m.wood, -0.17, 0.17, HUB.y - 0.19, HUB.y + 0.19, TR - 0.25, TR + 0.16, shade(OAK, 30), { bev: 0.02, under: true });
  });
  // Mauerloch und Lager der Kurbelwelle
  const q = Math.sqrt(TR * TR - (SHZ - M.z) ** 2);
  b.slab(m.marble, M.x + q - 0.25, M.x + q + 0.14, SHY - 0.2, SHY + 0.2, SHZ - 0.2, SHZ + 0.2, marble(35), { bev: 0.02, under: true });
}

/** Stanztisch mit Bock und Wippe-Lager, Ofen, Härtetrog, Laufschiene. */
function buildLine(a: Antik) {
  const { b, m } = a, iron = new THREE.Color(IRON_DARK);
  for (const x of [P.x - 0.42, P.x + 0.42]) {
    b.beam(m.wood, v3(x, 0.05, RZ), v3(x, RY + 0.18, RZ), 0.16, 0.16, shade(OAK, 200 + x), { bevel: 0.12 });
    b.beam(m.wood, v3(x, 0.05, P.z), v3(x, 1.95, P.z), 0.13, 0.13, shade(OAK, 203 + x), { bevel: 0.12 });
    b.beam(m.wood, v3(x, 0.12, SHZ), v3(x, SHY + 0.16, SHZ), 0.17, 0.17, shade(OAK, 206 + x), { bevel: 0.12 });
    for (const z of [RZ, P.z, SHZ]) b.slab(m.marble, x - 0.15, x + 0.15, 0, 0.14, z - 0.15, z + 0.15, marble(209 + x + z), { bev: 0.018 });
  }
  b.beam(m.wood, v3(P.x - 0.55, 1.62, P.z), v3(P.x + 0.55, 1.62, P.z), 0.16, 0.14, new THREE.Color(RED), { bevel: 0.12 });
  b.beam(m.wood, v3(P.x - 0.55, 1.95, P.z), v3(P.x + 0.55, 1.95, P.z), 0.14, 0.12, shade(OAK, 212), { bevel: 0.12 });
  b.beam(m.bronze, v3(P.x - 0.5, RY, RZ), v3(P.x + 0.5, RY, RZ), 0.07, 0.07, iron, { bevel: 0.3 });
  // Tisch: Steinblöcke, Eisenplatte
  const x0 = TROUGH.x1 + 0.06;
  for (const [i, x] of [x0 + 0.24, P.x, 1.85].entries()) b.slab(m.marble, x - 0.2, x + 0.2, 0, P.y - 0.09, P.z - 0.38, P.z + 0.2, marble(220 + i), { bev: 0.02 });
  b.slab(m.bronze, x0, OUTER - 0.02, P.y - 0.09, P.y, P.z - 0.42, P.z - 0.03, shade(IRON, 224, 0.05), { bev: 0.012, under: true });
  // Schiene mit Rollen und Seil für den Schlitten
  b.beam(m.wood, v3(TROUGH.x0 - 0.1, P.y + 0.1, RAIL - 0.24), v3(OUTER - 0.05, P.y + 0.1, RAIL - 0.24), 0.1, 0.1, shade(OAK, 230), { bevel: 0.12 });
  for (const x of [TROUGH.x0 - 0.02, x0 + 0.1, OUTER - 0.16]) b.beam(m.wood, v3(x, 0.02, RAIL - 0.24), v3(x, P.y + 0.06, RAIL - 0.24), 0.11, 0.11, shade(OAK, 232 + x), { bevel: 0.15 });
  for (const x of [TROUGH.x0 - 0.05, OUTER - 0.1]) b.within(frame(v3(x, P.y + 0.24, RAIL - 0.24), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, -0.05], [0.12, -0.05], [0.085, 0], [0.12, 0.05], [0.001, 0.05]], 16, () => new THREE.Color(GOLD)));
  for (const y of [0.16, 0.32]) b.tube(m.wood, [v3(TROUGH.x0 - 0.05, P.y + y, RAIL - 0.24), v3(OUTER - 0.1, P.y + y, RAIL - 0.24)], [0.014], new THREE.Color(0xe8c890), 5);
  // Korb unter der Stanze
  b.within(frame(v3(P.x, 0.1, P.z + 0.3)), () => b.lathe(m.wood, [[0.17, 0], [0.23, 0.15], [0.26, 0.36], [0.23, 0.36], [0.2, 0.2], [0.001, 0.18]], 18, (q, i) => shade(i > 3 ? 0x8a6a44 : 0xd8b070, Math.floor(q * 5) + i, 0.14)));
  if (!b.far) for (let k = 0; k < 16; k++) b.block(m.bronze, P.x + (hash01(k) - 0.5) * 0.26, 0.27 + hash01(k + 40) * 0.04, P.z + 0.3 + (hash01(k + 20) - 0.5) * 0.26, 0.09, 0.02, 0.07, shade(IRON, k, 0.1), 'x', 0);
  // Härtetrog
  const T = TROUGH, w = 0.09;
  for (const z of [T.z0, T.z1 - w]) b.slab(m.marble, T.x0, T.x1, 0, T.h, z, z + w, marble(240 + z), { bev: 0.018 });
  for (const x of [T.x0, T.x1 - w]) b.slab(m.marble, x, x + w, 0, T.h, T.z0 + w, T.z1 - w, marble(243 + x), { bev: 0.018 });
  b.quad(m.marble, v3(T.x0, T.h - 0.3, T.z1), v3(T.x1, T.h - 0.3, T.z1), v3(T.x1, T.h - 0.3, T.z0), v3(T.x0, T.h - 0.3, T.z0), new THREE.Color(0x506a6c));
  b.band(m.paint, v3(T.x0 + 0.05, 0.2, T.z1 + 0.006), v3(T.x1 - 0.05, 0.2, T.z1 + 0.006), v3(T.x1 - 0.05, 0.44, T.z1 + 0.006), v3(T.x0 + 0.05, 0.44, T.z1 + 0.006), 0, 5);
  // Ofen: langer Block mit offenem Maul nach links und Schlot
  b.within(frame(OVEN), () => {
    const L = 0.92, D = 0.58, H = 1.45, rows = b.far ? 3 : 6, tone = (s: number) => pick(HEARTH, s);
    for (let j = 0; j < rows; j++) {
      const y0 = (j * H) / rows, y1 = ((j + 1) * H) / rows, n = b.far ? 2 : 5, off = j % 2 ? 0.12 : 0;
      for (const s of [-1, 1]) for (let i = 0; i < n; i++) b.slab(m.marble, lerp(-L, L, i / n) + (i ? off : 0), lerp(-L, L, (i + 1) / n) + (i < n - 1 ? off : 0), y0, y1, s > 0 ? D - 0.24 : -D, s > 0 ? D : -D + 0.24, tone(260 + j * 11 + i + s), { bev: 0.016 });
      if (y1 > P.y + 0.42 || y0 < P.y - 0.12) b.slab(m.marble, -L, -L + 0.26, y0, y1, -D + 0.24, D - 0.24, tone(300 + j), { bev: 0.016, under: true });
      b.slab(m.marble, L - 0.24, L, y0, y1, -D + 0.24, D - 0.24, tone(320 + j), { bev: 0.016 });
    }
    b.quad(m.marble, v3(-L, 0.72, D - 0.2), v3(L, 0.72, D - 0.2), v3(L, 0.72, -D + 0.2), v3(-L, 0.72, -D + 0.2), new THREE.Color(0x3a1c12));
    b.slab(m.marble, -L - 0.07, L + 0.07, H, H + 0.14, -D - 0.07, D + 0.07, tone(340), { bev: 0.03, under: true });
    for (const x of [-0.45, 0.45]) b.slab(m.bronze, x - 0.05, x + 0.05, 0.02, H, D, D + 0.022, iron, { bev: 0.006 });
    stack(b, m, v3(0.3, H + 0.12, 0), 0.34, 0.26, 1.25, 350, { soot: 0.7 });
  });
}

function buildHall(a: Antik) {
  const { b, m } = a, C = v3(1.95, 0, -2.75), W = 1.95, D = 0.95, F = 0.18, H = 2.3;
  b.within(frame(C), () => {
    b.slab(m.marble, -W - 0.1, W + 0.1, -0.05, F, -D - 0.1, D + 0.14, marble(400), { bev: 0.025 });
    const n = b.far ? 3 : 7, rows = b.far ? 2 : 5;
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) b.slab(m.marble, lerp(-W, W, i / n) + (i && j % 2 ? 0.2 : 0), lerp(-W, W, (i + 1) / n) + (i < n - 1 && j % 2 ? 0.2 : 0), F + (j * H) / rows, F + ((j + 1) * H) / rows, -D, -D + 0.22, marble(410 + j * 9 + i), { bev: 0.012 });
    b.quad(m.marble, v3(-W, F, -D + 0.225), v3(W, F, -D + 0.225), v3(W, F + H, -D + 0.225), v3(-W, F + H, -D + 0.225), new THREE.Color(0xe8c078));
    b.slab(m.marble, -W, W, F, F + 0.6, -D + 0.22, -D + 0.24, new THREE.Color(0x3a6a86), { bev: 0 });
    for (const x of axes(W - 0.16, 4)) column(b, m, x, D - 0.14, F, H, 0.13, 440 + x * 3, 16);
    b.within(frame(v3(0, 0, 0), Math.PI / 2), () => crown(b, m, { x: 0, z: 0, hx: D + 0.02, hz: W + 0.02, y: F + H, k: 0.4, axesX: [-D + 0.16, 0, D - 0.16], axesZ: axes(W - 0.16, 7), slope: 0.42, seed: 450, tile: 0.5, relief: () => { if (!b.far) b.within(frame(v3(0, 0.36, 0.06), 0, 0, 0.6), () => tool(b, m, frame(v3(0, 0.3, 0)), 'hammer', 0.62, 3)); } }));
    // Werkzeug an der Wand
    b.beam(m.wood, v3(-W + 0.2, 1.95, -D + 0.28), v3(W - 0.2, 1.95, -D + 0.28), 0.07, 0.09, shade(OAK, 470), { bevel: 0.15 });
    (['saw', 'pick', 'hammer', 'sickle', 'axe', 'tongs', 'saw'] as const).forEach((k, i) => tool(b, m, frame(v3(-1.5 + i * 0.5, 1.93, -D + 0.36)), k, 0.95, 480 + i));
    // Werkbank
    b.slab(m.wood, -0.3, 1.5, F + 0.62, F + 0.71, -0.4, 0.15, shade(OAK, 490), { bev: 0.014, under: true });
    for (const x of [-0.15, 1.35]) b.slab(m.wood, x - 0.07, x + 0.07, F, F + 0.62, -0.34, 0.09, shade(OAK, 492 + x), { bev: 0.012 });
    if (!b.far) for (let k = 0; k < 3; k++) b.within(frame(v3(0.1 + k * 0.45, F + 0.75, -0.12), 0.4 - k * 0.5, 0, Math.PI / 2), () => tool(b, m, frame(v3(0, 0.25, 0)), (['tongs', 'hammer', 'axe'] as const)[k], 0.5, 495 + k));
  });
}

/** Vor der Stanze: Pflug, Amboss, Gestell mit fertigen Sägen und Spitzhacken. */
function buildGoods(a: Antik, t: Parameters<AntikYard['fill']>[0]) {
  const { b, m } = a;
  ard(t, a.bronze, v3(2.95, 0, 2.75), -1.4, 500);
  anvil(b, m, frame(v3(-0.75, 0, 3.35), 0.3), 0.7, 0.95, 510);
  tool(b, m, frame(v3(-0.45, 0.74, 3.5), 0.5, Math.PI / 2 - 0.1), 'hammer', 0.5, 512);
  b.within(frame(v3(-2.0, 0, 2.65), 0.28), () => {
    for (const x of [-0.75, 0.75]) for (const s of [-1, 1]) b.beam(m.wood, v3(x, 0, s * 0.32), v3(x, 1.5, 0), 0.08, 0.08, shade(OAK, 520 + s + x), { bevel: 0.15 });
    b.beam(m.wood, v3(-0.9, 1.5, 0), v3(0.9, 1.5, 0), 0.1, 0.1, new THREE.Color(RED), { bevel: 0.15 });
    (['saw', 'pick', 'saw', 'pick', 'saw'] as const).forEach((k, i) => tool(b, m, frame(v3(-0.58 + i * 0.29, 1.44, 0.07), i % 2 ? 0.5 : 0), k, 1.12, 530 + i));
  });
}

const S: AntikYard = {
  key: 'zeugschmiede-1', distance: 52,
  fires: [{ at: v3(OVEN.x - 0.3, 0.9, OVEN.z), r: 0.2, h: 0.4, light: 5 }],
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x6e5a4a), 0.45 * (1 - smoothstep(Math.hypot(x - 2.6, z - 1), 0.8, 2))); return 0.84 + 0.12 * smoothstep(-Math.hypot(x - M.x, z - M.z), -2.1, -1.5); }, 0.95);
    buildMill(a); buildLine(a); buildHall(a); buildGoods(a, t);
    paving(a.b, a.m, -2.9, 3.9, 1.55, 2.2, 0.55, 0.1, 540); paving(a.b, a.m, -0.6, 3.6, -1.6, 0.55, 0.62, 0.1, 560); paving(a.b, a.m, 0.0, 1.2, 2.2, 3.9, 0.55, 0.1, 580);
    dressYard(t, R, rim, 50, 80, (x, z) => (z > 2.4 && Math.abs(x + 0.75) > 0.6 && !(x > -0.3 && z < 3.9) && Math.hypot(x + 2, z - 2.65) > 1.1) || (x < -0.8 && z < -3.1) || x < -3.4);
  },
  moving: [
    {
      // Windrad nach griechischer Art: zehn Bäume, dreieckige Segel, vorn ein Spriet mit Spannseilen
      name: 'windrad', at: HUB,
      build: (_t, a) => {
        const { b, m } = a, n = 10, rope = new THREE.Color(0xf0dcb0), tip = (i: number, r = SAIL, z = 0) => v3(Math.sin((i / n) * TAU) * r, Math.cos((i / n) * TAU) * r, z);
        b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(m.wood, [[0.001, -0.5], [0.09, -0.5], [0.09, -0.12], [0.18, -0.1], [0.18, 0.1], [0.06, 0.14], [0.035, 0.7], [0.001, 0.72]], 16, (q) => shade(OAK, 600 + Math.floor(q * 2))); b.lathe(m.gold, [[0.19, -0.05], [0.2, 0], [0.19, 0.05]], 16, () => new THREE.Color(GOLD)); });
        for (let i = 0; i < n; i++) {
          b.beam(m.wood, tip(i, 0.1), tip(i), 0.06, 0.06, shade(OAK, 610 + i), { w1: 0.045, h1: 0.045, bevel: 0.2 });
          b.beam(m.wood, tip(i, SAIL - 0.03), v3(0, 0, 0.68), 0.014, 0.014, rope, { bevel: 0 });
          b.beam(m.wood, tip(i, SAIL - 0.04), tip(i + 1, SAIL - 0.04), 0.018, 0.018, rope, { bevel: 0 });
          // Segel: an einem Baum festgemacht, die freie Ecke am nächsten Baum; bauscht sich nach hinten
          const A = tip(i, 0.26, 0.02), B = tip(i, SAIL - 0.08, 0.02), C = tip(i + 0.86, SAIL * 0.9, 0.14), c = new THREE.Color(i % 2 ? RED : 0xfaf0d8), rows = b.far ? 2 : 6;
          for (const f of [1, -1]) for (let j = 0; j < rows; j++) for (let k = 0; k < rows; k++) {
            const at = (u: number, v: number) => A.clone().lerp(B, u).lerp(A.clone().lerp(C, u), v).add(v3(0, 0, -0.13 * Math.sin(Math.PI * v) * u + f * 0.004)), u0 = j / rows, u1 = (j + 1) / rows, v0 = k / rows, v1 = (k + 1) / rows;
            if (f > 0) b.quad(m.marble, at(u0, v0), at(u0, v1), at(u1, v1), at(u1, v0), c, 0.8); else b.quad(m.marble, at(u0, v1), at(u0, v0), at(u1, v0), at(u1, v1), c, 0.8);
          }
        }
      },
      move: (o, t) => { o.rotation.z = -turn(t) / 5; },
    },
    {
      name: 'kurbelwelle', at: v3(0, SHY, SHZ),
      build: (_t, a) => {
        const { b, m } = a, iron = new THREE.Color(IRON), x0 = -0.95;
        b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => { b.lathe(m.wood, [[0.001, x0], [0.085, x0], [0.085, P.x - 0.16], [0.001, P.x - 0.16]], 12, (q) => shade(OAK, 630 + Math.floor(q * 2))); b.lathe(m.bronze, [[0.001, P.x + 0.14], [0.06, P.x + 0.14], [0.06, P.x + 0.62], [0.001, P.x + 0.62]], 12, () => iron); b.within(frame(v3(0, -0.28, 0)), () => gear(b, m.gold, 0.34, 0.09, 16, new THREE.Color(GOLD))); });
        for (const x of [P.x - 0.14, P.x + 0.14]) b.beam(m.bronze, v3(x, -0.1, 0), v3(x, HUBH + 0.05, 0), 0.05, 0.11, iron, { bevel: 0.2 });
        b.beam(m.bronze, v3(P.x - 0.17, HUBH, 0), v3(P.x + 0.17, HUBH, 0), 0.05, 0.05, new THREE.Color(IRON_DARK), { bevel: 0.3 });
      },
      move: (o, t) => { o.rotation.x = turn(t); },
    },
    {
      name: 'wippe', at: v3(P.x, RY, RZ),
      build: (_t, a) => {
        const { b, m } = a;
        b.beam(m.wood, v3(0, 0, SHZ - RZ - 0.16), v3(0, 0, P.z - RZ + 0.16), 0.15, 0.17, shade(OAK, 640), { bevel: 0.12 });
        for (const z of [SHZ - RZ, 0, P.z - RZ]) b.slab(m.bronze, -0.085, 0.085, -0.095, 0.095, z - 0.05, z + 0.05, new THREE.Color(IRON_DARK), { bev: 0.01, under: true });
      },
      move: (o, t) => { o.rotation.x = Math.asin((HUBH * Math.cos(turn(t))) / (RZ - SHZ)); },
    },
    {
      name: 'stempel', at: v3(P.x, P.y, P.z),
      build: (_t, a) => {
        const { b, m } = a, iron = new THREE.Color(IRON), top = RY - P.y - 0.1;
        b.beam(m.bronze, v3(0, 0.42, 0), v3(0, top, 0), 0.07, 0.07, iron, { bevel: 0.2 });
        b.slab(m.bronze, -0.17, 0.17, 0.3, 0.52, -0.12, 0.12, shade(IRON_DARK, 1), { bev: 0.025, under: true });
        b.beam(m.bronze, v3(0, 0.32, 0), v3(0, 0.0, 0), 0.11, 0.1, new THREE.Color(0xc8d0d8), { w1: 0.08, h1: 0.07, bevel: 0.1 });
      },
      move: (o, t) => { o.position.y = HUBH + HUBH * Math.cos(turn(t)); },
    },
  ],
};

export const zeugschmiedeModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Sägeblatt mit seinen Zähnen, ausgestanzte Stücke, Schlitten, Schubstange. */
function saw(g: THREE.Group, m: AntikMaterials, anims: Anim[]) {
  const hot = hotMetal(), steel = new THREE.Color(0xb4bec8), y1 = 0.022, zb = P.z - W0 - 0.03, root = P.z - 0.05, tip = P.z + 0.06, body = new THREE.Group();
  g.add(body);
  // Blatt: linkes Ende bei x = 0, Zähne nach vorn
  piece(body, (b) => {
    b.slab(hot.mat, 0, LEN, 0, y1, zb, root, steel, { bev: 0.004, under: true });
    for (let k = 0; k <= TEETH; k++) { const x = PITCH * k, e = Math.min(LEN, x + PITCH); prism(b, hot.mat, [v3(x, 0, root - 0.002), v3(Math.min(x + PITCH * 0.5, e), 0, tip), v3(e, 0, root - 0.002)], y1, steel); }
  });
  const bits = range(1, TEETH, TEETH - 1).map((k) => piece(g, (b) => prism(b, hot.mat, [v3(-PITCH * 0.5, 0, tip), v3(PITCH * 0.5, 0, tip), v3(0, 0, root)], y1, shade(0xb4bec8, k, 0.05))));
  const slider = piece(g, (b) => {
    b.slab(m.wood, -0.16, 0.16, 0.06, 0.24, -0.09, 0.09, new THREE.Color(RED), { bev: 0.016, under: true });
    b.beam(m.bronze, v3(0, 0.15, 0.06), v3(0.03, 0.08, zb - RAIL + 0.3), 0.06, 0.05, new THREE.Color(IRON_DARK), { bevel: 0.2 }); b.slab(m.bronze, -0.03, 0.09, 0.03, 0.09, zb - RAIL + 0.24, zb - RAIL + 0.36, new THREE.Color(IRON), { bev: 0.01, under: true });
  });
  const rod = piece(g, (b) => b.beam(m.bronze, v3(0, 0, 0), v3(0, 1, 0), 0.06, 0.05, new THREE.Color(IRON), { bevel: 0.2 }));
  const step = (time: number) => {
    const t = cycle(time, ROUND), x = left(t), f = t - FALL;
    body.visible = f < 0.9;
    body.position.set(x, P.y - 0.36 * Math.pow(Math.max(0, Math.min(1, f / 0.4)), 2) - 0.12 * Math.max(0, Math.min(1, (f - 0.4) / 0.5)), 0); body.rotation.z = f > 0 && f < 0.4 ? -0.18 * Math.sin((f / 0.4) * Math.PI) : 0;
    hot.set(track(t, [[0, 0.88], [1.6, 0.92], [hit(2), 0.72], [hit(TEETH), 0.42], [FALL + 0.2, 0.4], [FALL + 0.6, 0]]));
    bits.forEach((o, i) => {
      const k = i, d = t - hit(k);
      // Lücke k + 1 liegt beim Schlag k unter dem Stempel
      const px = x + (k + 1) * PITCH;
      o.visible = d < 0.45 && f < 0;
      if (d < 0) { o.position.set(px, P.y, 0); o.rotation.set(0, 0, 0); } else { o.position.set(P.x, P.y - 0.5 * Math.pow(d / 0.42, 2), 0.18 * Math.min(1, d / 0.3)); }
    });
    slider.position.set(carriage(t), P.y + 0.09, RAIL - 0.24);
    const w = turn(time), y = HUBH * Math.cos(w); stretch(rod, v3(P.x, SHY + y, SHZ + HUBH * Math.sin(w)), v3(P.x, RY + y, SHZ));
  };
  step(0); anims.push(step);
}

/** Dreieckiges Plättchen der Dicke h (Ecken von oben gesehen gegen den Uhrzeigersinn oder umgekehrt). */
function prism(b: AntikBin, mat: THREE.Material, p: V[], h: number, c: THREE.Color) {
  const up = p.map((q) => q.clone().setY(q.y + h)), ccw = (p[1].x - p[0].x) * (p[2].z - p[0].z) - (p[1].z - p[0].z) * (p[2].x - p[0].x) < 0, o = ccw ? [0, 1, 2] : [0, 2, 1];
  b.tri(mat, up[o[0]], up[o[1]], up[o[2]], c); b.tri(mat, p[o[0]], p[o[2]], p[o[1]], c);
  for (let i = 0; i < 3; i++) { const s = o[i], e = o[(i + 1) % 3]; b.quad(mat, p[s], p[e], up[e], up[s], c); }
}

/** Zeugschmiede fürs Spiel: Sägeblatt, Funken, Dampf, Glut und Rauch als Effekte. */
export function buildZeugschmiede(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), T = TROUGH;
  embers(g, anims, v3(OVEN.x, 0.74, OVEN.z), 1.6, 0.7, 5);
  saw(g, antikMaterials(kit, daylight), anims);
  sparks(g, anims, { n: 60, size: 0.02, at: v3(P.x, P.y + 0.03, P.z), dir: v3(0, 0.4, 0.5), spread: 1.3, speed: 2.4, life: 0.5, seed: 21, age: (t, h) => { const q = cycle(t, ROUND), k = Math.floor(q / BEAT - FIRST - 0.5); return k >= 0 && k < TEETH ? q - hit(k) - h * 0.03 : -1; } });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(T.x1 - T.x0 - 0.18, T.z1 - T.z0 - 0.18).rotateX(-Math.PI / 2), poolMaterial(anims));
  water.position.set((T.x0 + T.x1) / 2, T.h - 0.1, (T.z0 + T.z1) / 2); g.add(water);
  for (const x of [-2.2, -1.3]) steam(g, daylight, anims, v3(x, T.h, 1.0), (t) => cycle(t, ROUND) - FALL - 0.3, { size: 0.9, height: 1.8, during: 1.2 });
  addSoftSmoke(g, daylight, anims, v3(OVEN.x + 0.3, 3.2, OVEN.z), { opacity: 0.4, size: 0.6, height: 3, tone: 0.42 });
  return g;
}
