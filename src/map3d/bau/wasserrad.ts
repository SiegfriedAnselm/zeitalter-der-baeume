// Wasserrad (Epoche 4, f_wheel1 bis f_wheel4): Schöpfrad nach Vitruv, mitten im echten Fluss der Karte. Die Strömung drückt gegen die Schaufeln, das Rad
// dreht sich von selbst und hebt mit seinen Kästen Wasser. Oben kippen die Kästen in einen Trog, von dort läuft es über ein Aquädukt ans Ufer,
// fällt aus zwei Löwenköpfen (zwei Antriebe) in ein Becken und durch eine Rinne zurück in den Fluss.
// Ein Modell für alle vier Plätze: Es ist im System des Flusses gebaut (+X = Strömung, +Z = zur Stadt, y 0 = Wasserspiegel), `ufer.ts` dreht es
// je Platz passend. Alles in Metern, kein eigenes Wasser im Fluss, nur Schaum darauf.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { amphora, BLUE, blockRing, BRONZE, GOLD, marble, OAK, RED } from './antike';
import { antikModel, buildAntikYard, lionHead, paving, spout, type Antik, type AntikYard } from './antikhof';
import { cycle, foamMaterial, jet, poolMaterial, ribbon, waterMaterial } from './fliessen';
import { hash01, type BauKit } from './kit';
import { bush, reeds } from './natur';
import { frame, pick, range, shade, TAU, v3 } from './teile';
import { shoreOf, WATER_Y } from './ufer';
import type { UrzeitBuilder } from './urzeit';
import { aqueduct, AQUEDUCT_WATER, drops, STONE } from './wasserbau';

const { lerp } = THREE.MathUtils;

/** Rad: Mitte, Radius der Schaufelspitzen, Kranz, Breite, Zahl der Schaufeln und Kästen, Drehung je Sekunde. */
const W = v3(0, 1.74, -0.95), RP = 2.36, RR = 2.0, HW = 0.43, N = 16, SPIN = 0.42;
/** Kasten: Radius der Mitte, halbe Länge in Laufrichtung, z-Bereich. */
const BR = 2.07, BL = 0.21, BZ0 = W.z + HW + 0.05, BZ1 = BZ0 + 0.23;
/** Trog unter den kippenden Kästen, Aquädukt, Verteilerhaus und Becken am Ufer. */
const TR = { x0: -1.02, x1: 0.62, z0: -0.44, z1: -0.06, y0: 2.9, y1: 3.17 }, TOP = 2.66, FLOW = TOP + AQUEDUCT_WATER, END = 6.3, Q = { x: 1.95, z0: 4.35, z1: 9.0, y: 0.3 };
const HEAD = { z0: 5.95, z1: 6.75, x: 0.82 }, LIONS = [-0.42, 0.42], MOUTH = 1.62, B = { x: 1.05, z0: 6.85, z1: 8.05, h: 0.46 };
const BACK_X = 1.5, BY = Q.y + B.h - 0.1;
const FIRES = [v3(0, 2.62, -1.78), v3(-1.6, Q.y + 1.28, 8.55)];

/** Punkt auf dem Rad: Winkel ab +X gegen den Uhrzeigersinn (so dreht es sich, unten mit der Strömung). */
const P = (q: number, r: number, z: number) => v3(Math.cos(q) * r, Math.sin(q) * r, z);

function buildWheel(a: Antik) {
  const { b, m } = a, seg = b.far ? 12 : 32, wood = (s: number) => shade(0xb8824f, s, 0.1);
  for (const s of [-1, 1]) {
    for (const r of b.far ? [RR] : [RR, 1.3]) for (let i = 0; i < seg; i++) { const q = (i / seg) * TAU, e = ((i + 1) / seg) * TAU; b.beam(m.wood, P(q, r, s * HW), P(e, r, s * HW), 0.09, r === RR ? 0.2 : 0.1, wood(i + s * 40), { up: P((q + e) / 2, 1, 0), bevel: 0.1, ends: false }); }
    if (!b.far) for (let i = 0; i < seg; i++) { const q = (i / seg) * TAU, e = ((i + 1) / seg) * TAU; b.beam(m.bronze, P(q, RR + 0.1, s * HW), P(e, RR + 0.1, s * HW), 0.095, 0.012, new THREE.Color(BRONZE), { up: P((q + e) / 2, 1, 0), bevel: 0, ends: false }); }
    // Speichen paarweise gekreuzt, wie bei den alten Schöpfrädern
    const n = b.far ? 4 : 8;
    for (let k = 0; k < n; k++) for (const f of b.far ? [0] : [-1, 1]) { const q = (k / n) * TAU; b.beam(m.wood, P(q + f * 1.2, 0.17, s * (HW - 0.05)), P(q + f * 0.09, RR - 0.06, s * HW), 0.07, 0.09, wood(k * 3 + f + s * 9), { up: v3(0, 0, 1), bevel: 0.15 }); }
  }
  // Schaufeln, dazwischen Querriegel
  for (let k = 0; k < N; k++) {
    const q = (k / N) * TAU, up = P(q + Math.PI / 2, 1, 0), boards = b.far ? 1 : 3, r0 = 1.72, dr = (RP - r0) / boards;
    if (b.far && k % 2) continue;
    for (let i = 0; i < boards; i++) b.beam(m.wood, P(q, r0 + (i + 0.5) * dr, -HW + 0.02), P(q, r0 + (i + 0.5) * dr, HW - 0.02), 0.045, dr - 0.012, shade(0xd0a068, k * 5 + i, 0.12), { up: P(q, 1, 0), bevel: 0.12 });
    if (!b.far) for (const s of [-1, 1]) b.beam(m.wood, P(q, 1.66, s * (HW - 0.1)).addScaledVector(up, 0.045), P(q, RP - 0.04, s * (HW - 0.1)).addScaledVector(up, 0.045), 0.06, 0.05, wood(k + s * 30), { up, bevel: 0.15 });
  }
  // Schöpfkästen auf der Stadtseite, Öffnung nach vorn in Laufrichtung
  for (let k = 0; k < N; k++) {
    if (b.far && k % 2) continue;
    const q = ((k + 0.5) / N) * TAU;
    b.within(frame(P(q, BR, 0), 0, 0, q), () => {
      const z0 = BZ0 - W.z, z1 = BZ1 - W.z, zc = (z0 + z1) / 2, h = 0.15, c = shade(k % 2 ? 0xc65238 : 0xd9a45c, k, 0.06);
      if (b.far) { b.block(m.wood, 0, 0, zc, h * 2, BL * 2, z1 - z0, c, 'y'); return; }
      for (const x of [-h, h]) b.slab(m.wood, x - 0.014, x + 0.014, -BL, BL, z0, z1, c, { bev: 0.004, under: true });
      for (const z of [z0, z1]) b.slab(m.wood, -h, h, -BL, BL, z - 0.013, z + 0.013, c, { bev: 0.004, under: true });
      b.slab(m.wood, -h, h, -BL, -BL + 0.03, z0, z1, c, { bev: 0, under: true }); b.quad(m.wood, v3(-h, -BL + 0.034, z1), v3(h, -BL + 0.034, z1), v3(h, -BL + 0.034, z0), v3(-h, -BL + 0.034, z0), new THREE.Color(0x6a4a30));
      b.slab(m.bronze, -h - 0.018, h + 0.018, BL - 0.09, BL - 0.05, z0 - 0.018, z1 + 0.018, new THREE.Color(BRONZE), { bev: 0, under: true });
    });
  }
  // Welle mit Nabe und Bronzezapfen
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => {
    b.lathe(m.wood, [[0.001, -0.62], [0.13, -0.62], [0.13, -0.5], [0.2, -0.48], [0.2, 0.48], [0.13, 0.5], [0.13, 0.76], [0.001, 0.76]], 16, (_q, i) => shade(OAK, i, 0.06));
    if (!b.far) for (const y of [-0.42, 0, 0.42]) b.lathe(m.bronze, [[0.2, y - 0.035], [0.212, y - 0.03], [0.212, y + 0.03], [0.2, y + 0.035]], 16, () => new THREE.Color(BRONZE));
  });
}

/** Pfeiler im Fluss mit spitzem Kopf gegen die Strömung. */
function riverPier(a: Antik, z0: number, z1: number, hx: number, top: number, seed: number) {
  const { b, m } = a, zc = (z0 + z1) / 2, rows = b.far ? 1 : Math.round((top + 1.7) / 0.4), dy = (top + 1.7) / rows;
  for (let j = 0; j < rows; j++) {
    const y0 = -1.7 + j * dy, y1 = y0 + dy, g = b.far ? 0 : 0.008, wet = y0 < 0.1, c = (s: number) => pick(STONE, seed + j * 5 + s).multiplyScalar(wet ? 0.72 : 1);
    b.slab(m.marble, -hx, hx, y0, y1 - g, z0, z1, c(1), { bev: 0.012 });
    // Spitze stromauf, halb so lange stromab
    for (const [s, len] of [[-1, 0.75], [1, 0.4]]) {
      const T = v3(s * (hx + len), 0, zc), A = v3(s * hx, 0, z0 + 0.02), C = v3(s * hx, 0, z1 - 0.02), at = (p: THREE.Vector3, y: number) => p.clone().setY(y), [p, q] = s < 0 ? [A, C] : [C, A];
      b.quad(m.marble, at(p, y0), at(T, y0), at(T, y1 - g), at(p, y1 - g), c(2 + s), 1.4); b.quad(m.marble, at(T, y0), at(q, y0), at(q, y1 - g), at(T, y1 - g), c(4 + s), 1.4);
      b.tri(m.marble, at(p, y1 - g), at(T, y1 - g), at(q, y1 - g), c(3 + s), 1.4);
      if (j === rows - 1) { const K = v3(s * hx, top + 0.3, zc); b.tri(m.marble, at(p, top), at(T, top), K, marble(seed), 1.4); b.tri(m.marble, at(T, top), at(q, top), K, marble(seed + 1), 1.4); }
    }
  }
}

function buildRiverWorks(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a;
  riverPier(a, -2.15, -1.46, 0.5, 0.72, 700); riverPier(a, -0.2, 0.52, 0.5, 0.72, 720);
  // Äußerer Pfeiler trägt das Lager und eine Feuerschale
  blockRing(b, m.marble, 0.42, 0.3, 0.3, 0, 0.001, 0.6, 1, marble);
  b.slab(m.marble, -0.4, 0.4, 0.72, 2.2, -2.1, -1.5, pick(STONE, 741), { bev: 0.02 }); b.slab(m.marble, -0.48, 0.48, 2.2, 2.32, -2.17, -1.43, marble(742), { bev: 0.016, under: true });
  b.within(frame(v3(0, 2.32, -1.8)), () => b.lathe(m.bronze, [[0.12, 0], [0.05, 0.06], [0.06, 0.14], [0.22, 0.22], [0.26, 0.3], [0.23, 0.31], [0.001, 0.26]], 20, () => new THREE.Color(BRONZE)));
  for (const [z, f] of [[-1.46, 1], [-0.2, -1]] as const) b.within(frame(v3(W.x, W.y, z), 0, (f * Math.PI) / 2), () => b.lathe(m.gold, [[0.27, -0.03], [0.27, 0.03], [0.2, 0.05], [0.14, 0.05]], 20, () => new THREE.Color(GOLD)));
  // Aquädukt vom Rad ans Ufer
  b.within(frame(v3(0, 0, 0), -Math.PI / 2), () => aqueduct(a, { piers: [[-0.16, 0.5, 0.72], [2.72, 3.24, 0.72], [5.4, 6.0, Q.y]], top: TOP, T: 0.76, w: 0.38, from: -0.04, to: END, seed: 760 }));
  riverPier(a, 2.62, 3.34, 0.5, 0.72, 780);
  // Trog auf Kragbalken
  const c = (s: number) => shade(0xc08a56, 790 + s, 0.1), q = TR;
  b.slab(m.wood, q.x0, q.x1, q.y0, q.y0 + 0.05, q.z0, q.z1, c(1), { bev: 0.006, under: true });
  for (const z of [q.z0, q.z1 - 0.05]) for (const [x0, x1] of z === q.z0 ? [[q.x0, q.x1]] : [[q.x0, -0.19], [0.19, q.x1]]) b.slab(m.wood, x0, x1, q.y0, q.y1, z, z + 0.05, c(2 + z), { bev: 0.008, under: true });
  for (const x of [q.x0, q.x1 - 0.05]) b.slab(m.wood, x, x + 0.05, q.y0, q.y1, q.z0, q.z1, c(4 + x), { bev: 0.008, under: true });
  for (const x of [-0.72, 0.34]) { b.beam(m.wood, v3(x, q.y0 - 0.05, q.z0 - 0.02), v3(x, q.y0 - 0.05, 0.3), 0.1, 0.1, c(6), { bevel: 0.15 }); b.beam(m.wood, v3(x * 0.5, 2.15, -0.14), v3(x, q.y0 - 0.08, q.z0 + 0.08), 0.08, 0.08, c(7), { bevel: 0.15 }); }
  // Leitwerk: Pfahlreihen führen die Strömung aufs Rad
  for (const [z0, z1] of [[2.3, 0.1], [-4.1, -1.75]]) {
    const n = b.far ? 4 : 13, at = (k: number, y: number) => v3(lerp(-4.7, -1.35, k), y, lerp(z0, z1, k));
    for (let i = 0; i < n; i++) { const s = 800 + i + z0 * 9, p = at(i / (n - 1), 0), h = 0.32 + hash01(s) * 0.2; t.log(p.clone().setY(-1.6), p.clone().setY(h), b.far ? 0.13 : 0.105, 0.09, { mat: m.wood, tint: shade(0xb98a5a, s, 0.14), seed: s, seg: 8, rings: 4, point: 0.1 }); }
    b.beam(m.wood, at(-0.02, 0.16), at(1.02, 0.16), 0.08, 0.13, c(9 + z0), { bevel: 0.15 });
  }
}

function buildQuay(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, zc = (Q.z0 + Q.z1) / 2, hz = (Q.z1 - Q.z0) / 2;
  b.within(frame(v3(0, 0, zc)), () => {
    b.slab(m.ashlar, -Q.x + 0.05, Q.x - 0.05, -1.6, Q.y - 0.05, -hz + 0.05, hz - 0.05, new THREE.Color(0xd9c8a4), { bev: 0, tile: 1.72 });
    for (const [y0, y1] of b.far ? [[-1.2, Q.y]] : [[-1.25, -0.9], [-0.89, -0.5], [-0.49, -0.1], [-0.09, Q.y]]) blockRing(b, m.marble, Q.x, hz, 0.4, y0, y1, 0.75, 820 + y0 * 9, (s) => pick(STONE, s).multiplyScalar(y0 < -0.1 ? 0.8 : 1));
  });
  paving(b, m, -Q.x + 0.4, Q.x - 0.4, Q.z0 + 0.4, Q.z1 - 0.4, 0.5, Q.y + 0.004, 840);
  // Stufe zur Wiese
  for (let i = 0; i < (b.far ? 1 : 3); i++) { const n = b.far ? 1 : 3; b.slab(m.marble, -1.2 + (i * 2.4) / n, -1.2 + ((i + 1) * 2.4) / n - (b.far ? 0 : 0.01), -0.6, 0.1, Q.z1 - 0.02, Q.z1 + 0.36, pick(STONE, i + 850), { bev: 0.02 }); }
  // Verteilerhaus: oben ein offener Kasten, vorn zwei Löwen
  const H = HEAD, top = TOP + 0.02;
  b.slab(m.marble, -H.x - 0.1, H.x + 0.1, Q.y, Q.y + 0.2, H.z0 - 0.04, H.z1 + 0.1, marble(860), { bev: 0.02 });
  b.slab(m.ashlar, -H.x, H.x, Q.y + 0.2, top, H.z0, H.z1, new THREE.Color(0xf4e6c8), { bev: 0, tile: 1.72 });
  b.slab(m.marble, -H.x - 0.1, H.x + 0.1, top, top + 0.1, H.z0 - 0.06, H.z1 + 0.1, marble(861), { bev: 0.016, under: true });
  for (const s of [-1, 1]) b.slab(m.marble, s > 0 ? H.x - 0.12 : -H.x, s > 0 ? H.x : -H.x + 0.12, top + 0.1, top + 0.4, H.z0 + 0.02, H.z1, marble(862 + s), { bev: 0.016 });
  b.slab(m.marble, -H.x + 0.12, H.x - 0.12, top + 0.1, top + 0.4, H.z1 - 0.12, H.z1, marble(865), { bev: 0.016 });
  for (const [x0, x1] of [[-H.x + 0.12, -0.36], [0.36, H.x - 0.12]]) b.slab(m.marble, x0, x1, top + 0.1, top + 0.4, H.z0 + 0.02, H.z0 + 0.12, marble(866 + x0), { bev: 0.016 });
  b.slab(m.marble, -H.x + 0.08, H.x - 0.08, MOUTH - 0.42, MOUTH + 0.5, H.z1 - 0.01, H.z1 + 0.012, new THREE.Color(BLUE), { bev: 0 });
  for (const s of [-1, 0, 1]) b.slab(m.marble, s * (H.x - 0.05) - 0.06, s * (H.x - 0.05) + 0.06, Q.y + 0.2, top, H.z1, H.z1 + 0.06, marble(870 + s), { bev: 0.012 });
  b.slab(m.marble, -H.x, H.x, MOUTH + 0.5, MOUTH + 0.6, H.z1, H.z1 + 0.07, new THREE.Color(RED), { bev: 0.01, under: true });
  for (const x of LIONS) lionHead(b, m.gold, v3(x, MOUTH, H.z1 + 0.04), 0.23);
  // Becken; rechts läuft es über
  const y = Q.y, z1 = B.z1, wall = (x0: number, x1: number, z0: number, zz: number, h: number, s: number) => b.slab(m.marble, x0, x1, y, y + h, z0, zz, marble(880 + s), { bev: 0.022 });
  wall(-B.x - 0.16, -B.x, B.z0, z1, B.h, 1); wall(-B.x - 0.16, B.x + 0.16, z1, z1 + 0.16, B.h, 2);
  wall(B.x, B.x + 0.16, B.z0, 7.3, B.h, 3); wall(B.x, B.x + 0.16, 7.62, z1, B.h, 4); wall(B.x, B.x + 0.16, 7.3, 7.62, B.h - 0.14, 5);
  b.quad(m.marble, v3(-B.x, y + 0.02, z1), v3(B.x, y + 0.02, z1), v3(B.x, y + 0.02, B.z0), v3(-B.x, y + 0.02, B.z0), new THREE.Color(0x86a5a6));
  // Rinne zurück in den Fluss
  for (const x of [BACK_X - 0.2, BACK_X + 0.12]) b.slab(m.marble, x, x + 0.08, y, y + 0.13, Q.z0 - 0.12, 7.78, marble(890 + x), { bev: 0.012 });
  b.slab(m.marble, BACK_X - 0.12, BACK_X + 0.12, y, y + 0.13, 7.7, 7.78, marble(893), { bev: 0.012 }); b.quad(m.marble, v3(BACK_X - 0.12, y + 0.012, 7.7), v3(BACK_X + 0.12, y + 0.012, 7.7), v3(BACK_X + 0.12, y + 0.012, Q.z0 - 0.1), v3(BACK_X - 0.12, y + 0.012, Q.z0 - 0.1), new THREE.Color(0x86a5a6));
  b.slab(m.marble, BACK_X - 0.2, BACK_X + 0.2, y - 0.14, y + 0.01, Q.z0 - 0.16, Q.z0 + 0.1, marble(894), { bev: 0.012, under: true });
  // Leuchter, Krüge, Grün am Ufer
  b.within(frame(v3(FIRES[1].x, y, FIRES[1].z)), () => { b.slab(m.marble, -0.19, 0.19, 0, 0.12, -0.19, 0.19, marble(7), { bev: 0.015 }); b.tube(m.bronze, [v3(0, 0.1, 0), v3(0, 1.1, 0)], [0.05, 0.035], new THREE.Color(BRONZE), 9); b.lathe(m.bronze, [[0.04, 1.08], [0.18, 1.16], [0.25, 1.27], [0.23, 1.28], [0.001, 1.2]], 18, () => new THREE.Color(BRONZE)); });
  amphora(b, m, v3(-1.52, y, 7.1), 0.72, 900); amphora(b, m, v3(-1.6, y, 6.55), 0.58, 903);
  const land = (z: number) => -0.175 * (13 - z) - WATER_Y;
  for (const [i, [x, z, s]] of ([[2.45, 8.0, 0.62], [-2.5, 7.8, 0.7], [-2.35, 6.8, 0.45], [2.4, 6.7, 0.5]] as const).entries()) bush(t, v3(x, land(z) - 0.05, z), s, s * 1.2, 910 + i * 40, { leaves: t.hi ? 260 : 0, fruit: [0xe86a8c, 0xf9e3ea], fruits: 24 });
  reeds(t, 130, (i) => { const s = 960 + i * 3, e = i % 2 ? 1 : -1; return v3(e * lerp(2.15, 2.85, hash01(s)), -0.45, lerp(4.3, 5.7, hash01(s + 1))); }, 1.35, 950);
  for (let i = 0; i < (t.hi ? 34 : 8); i++) { const s = 980 + i * 4, e = i % 2 ? 1 : -1, z = lerp(4.6, 8.4, hash01(s)), r = (t.hi ? 0.1 : 0.2) + Math.pow(hash01(s + 1), 2) * 0.17; t.pebble(v3(e * lerp(2.0, 2.9, hash01(s + 2)), Math.max(land(z), -0.35) + r * 0.2, z), r * 1.3, r * 0.8, r, s); }
}

const S: AntikYard = {
  key: 'wasserrad-1', distance: 60,
  fires: FIRES.map((at, i) => ({ at, r: 0.16, h: 0.5, light: i ? 3 : undefined })),
  fill: (t, a) => { a.b.lean = true; buildRiverWorks(t, a); buildQuay(t, a); },
  moving: [{ name: 'rad', at: W, build: (_t, a) => buildWheel(a), move: (o, t) => { o.rotation.z = t * SPIN; } }],
};

export const wasserradModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Wasserrad im System des Flusses, mit allem Wasser. */
export function buildWasserradAmFluss(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), run = waterMaterial(anims, 1.2), fall = waterMaterial(anims, 2.4), calm = poolMaterial(anims), plane = (w: number, d: number, x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), calm); o.position.set(x, y, z); o.receiveShadow = true; o.userData.live = true; g.add(o); };
  // Trog, Aquädukt, Verteiler
  const TY = TR.y0 + 0.17;
  g.add(ribbon([v3(TR.x0 + 0.05, TY, -0.25), v3(TR.x1 - 0.05, TY, -0.25)], 0.27, waterMaterial(anims, -0.3)));
  g.add(ribbon([v3(0, TY + 0.004, -0.24), v3(0, TY - 0.01, -0.07), v3(0, FLOW + 0.05, 0.02), v3(0, FLOW, 0.1), v3(0, FLOW, 3), v3(0, FLOW, END - 0.1)], 0.36, run));
  plane(HEAD.x * 2 - 0.24, HEAD.z1 - HEAD.z0 - 0.24, 0, FLOW - 0.012, (HEAD.z0 + HEAD.z1) / 2);
  for (const x of LIONS) g.add(ribbon(spout(v3(x, MOUTH - 0.03, HEAD.z1 + 0.14), v3(0, 0, 1), 0.42, MOUTH - 0.05 - BY), (k) => 0.13 + k * 0.05, fall));
  plane(B.x * 2, B.z1 - B.z0, 0, BY, (B.z0 + B.z1) / 2);
  // Überlauf, Rinne, Sturz in den Fluss
  const low = Q.y + 0.07;
  g.add(ribbon([v3(B.x - 0.1, BY + 0.004, 7.46), v3(B.x + 0.16, BY - 0.02, 7.46), v3(B.x + 0.24, BY - 0.12, 7.46), v3(BACK_X - 0.1, low, 7.46)], 0.28, run));
  g.add(ribbon([v3(BACK_X, low, 7.66), v3(BACK_X, low, 6), v3(BACK_X, low, Q.z0 - 0.1), v3(BACK_X, low - 0.06, Q.z0 - 0.2), v3(BACK_X, 0.12, Q.z0 - 0.27), v3(BACK_X, -0.1, Q.z0 - 0.3)], 0.23, run));
  // Schaum: im Gerinne unter dem Rad, dahinter und unter dem Auslauf
  const foam = (x0: number, x1: number, z: number, w: number, speed: number, k: number) => { const o = ribbon(range(x0, x1, 8).map((x) => v3(x, 0.03, z)), w, foamMaterial(anims, speed, Math.abs(x1 - x0), w, k)); o.renderOrder = 2; o.castShadow = false; g.add(o); };
  foam(-3.4, 1.4, (W.z * 2 + 0.2) / 2, 1.3, 1.6, 0.85); foam(-0.4, 5.4, W.z + 0.05, 1.7, 1.3, 0.95); foam(BACK_X - 0.5, BACK_X + 2.4, Q.z0 - 0.4, 0.8, 0.9, 0.9);
  for (const z of [0.16, -1.8, 2.98]) foam(-1.6, 3.2, z + 0.45, 0.5, 1.2, 0.6);
  // Kästen: Wasser steht darin, bis sie oben kippen, dann fließt es in den Trog
  const angle = (k: number, t: number) => cycle(((k + 0.5) / N) * TAU + t * SPIN, TAU), zc = (BZ0 + BZ1) / 2, TIP = 1.2, DONE = 1.98;
  const fillers = Array.from({ length: N }, () => { const o = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.2).rotateX(-Math.PI / 2), calm); o.userData.live = true; g.add(o); return o; }), jets = [0, 1, 2].map(() => { const o = jet(0.06, fall); g.add(o); return o; });
  anims.push((t) => {
    let n = 0;
    for (const j of jets) j.visible = false;
    for (let k = 0; k < N; k++) {
      const q = angle(k, t), w = fillers[k], lip = v3(W.x, W.y, zc).add(P(q, BR - 0.03, 0)).add(P(q + Math.PI / 2, BL, 0));
      w.visible = q < TIP || q > TAU - 0.75;
      if (w.visible) { w.position.set(W.x, W.y, zc).add(P(q, BR, 0)).add(P(q + Math.PI / 2, 0.11 * Math.cos(q), 0)); w.scale.x = 0.95; }
      if (q > TIP && q < DONE && n < jets.length) { const j = jets[n++], u = (q - TIP) / (DONE - TIP), s = Math.sin(Math.PI * Math.min(1, u * 1.05)) * 0.9 + 0.25; j.visible = true; j.position.copy(lip).setZ(zc + 0.05); j.scale.set(s, Math.max(0.05, lip.y - TY), s); }
    }
  });
  // Tropfen von den Schaufeln, die aus dem Wasser kommen
  drops(g, anims, 46, 0.022, 0.75, (i, start, s) => {
    const q = angle(i % N, start), rise = q > TAU - 1.05 || q < 0.5;
    if (!rise) return null;
    const p = v3(W.x, W.y, W.z + (hash01(i * 3) - 0.5) * 2 * HW).add(P(q, lerp(1.9, RP, hash01(i + 9)), 0)).add(P(q + Math.PI / 2, SPIN * RP * s, 0));
    p.y -= 4.9 * s * s;
    return p.y > 0 ? p : null;
  });
  return g;
}

/** Wasserrad auf seinem Platz: zur Flussmitte gerückt und in die Strömung gedreht. Der Platz liegt auf −0,32 m. */
export const buildWasserrad = (slotId: string) => (kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group => {
  const s = shoreOf(slotId), g = new THREE.Group(), o = buildWasserradAmFluss(kit, daylight, anims);
  o.position.copy(s.mid).setY(WATER_Y + 0.32);
  o.rotation.y = Math.atan2(-s.flow.z, s.flow.x);
  return g.add(o);
};
