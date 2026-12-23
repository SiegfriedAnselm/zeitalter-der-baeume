// Eisenmine (Epoche 4, r_iron): zwei steile Zacken aus gebändertem Eisenstein, rostrote und stahlblaue Lagen im Wechsel. Dazwischen führt eine
// gemauerte schiefe Ebene hinauf zum Seilhaus mit rotem Ziegeldach. Zwei Loren hängen am selben Seil: Oben rutscht aus den Stollen das Erz in die
// eine, sie rollt schwer talwärts und zieht die leere hinauf, kippt unten ihre Ladung auf die Halde, und das Spiel beginnt andersherum.
// Alles läuft allein durch das Gewicht. Alles in Metern (Platz 9 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { BLUE, BRONZE, column, marble, OAK, RED, antikMaterials } from './antike';
import { antikModel, axes, buildAntikYard, crown, paving, type Antik, type AntikYard } from './antikhof';
import { loreBox, loreFloor, loreFrame, LORE, massif, onMassif, peak, stonePortal, terrace, type Massif } from './bergwerk';
import { noise3, oreHeap, spot } from './erz';
import { cord, IRON, IRON_DARK, stretch, tool } from './esse';
import { chips, ladder, rubble } from './fels';
import { cycle, pour, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { bush, fir } from './natur';
import { frame, pick, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 8.9;
const rim = (a: number) => 8.3 + 0.2 * Math.sin(a * 4 + 0.6) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 2901) - 0.5) * 0.7;
export const IRON_ORE = [0x6f3f38, 0x8d4a3a, 0x545a66, 0xa3563c, 0x474a54];

// ── Schiefe Ebene und Fahrplan ──────────────────────

/** Boden des Seilhauses, oberes und unteres Ende der Schienen, Gefälle. */
const F = 5.25, Z0 = -2.25, Z1 = 3.95, FALL = 0.63, TRACK = 0.86, HALF = 1.72;
const railY = (z: number) => F - (z - Z0) * FALL;
const UP = -1.45, DOWN = 3.3, FLOOR = loreFloor(FALL);
const at = (side: number, k: number): V => { const z = lerp(UP, DOWN, k); return v3(side * TRACK, railY(z), z); };
const T = 24;
/** Zeit der Lore: 0 = steht oben und wird beladen; die zweite läuft um eine halbe Runde versetzt. */
const local = (side: number, t: number) => cycle(t, T, side < 0 ? 1 : 13);
const place = (side: number, t: number) => track(local(side, t), [[0, 0], [3.5, 0], [11, 1], [15.5, 1], [23, 0], [24, 0]]);
const load = (side: number, t: number) => track(local(side, t), [[0.5, 0], [3.2, 1], [11.7, 1], [12.8, 0]]);
const tip = (side: number, t: number) => track(local(side, t), [[11.1, 0], [12.0, 1], [13.2, 1], [14.4, 0]]);
const DRUM = v3(0, F + 1.0, -3.75), DR = 0.62, SHEAVE = v3(0, railY(-2.42) + 0.46, -2.42);

// ── Berg ────────────────────────────────────────────

const HILL: Massif = {
  c: v3(0, 0, -3.4), R, seed: 2910, rough: 0.55, sharp: 0.9, mesh: [165, 76],
  // Öffnungen: unterer Stollen, die beiden oberen Stollen
  skip: (p) => (Math.abs(p.x + 4.4) < 1.15 && p.y < 2.5 && p.z > -1) || (Math.abs(p.z - UP) < 0.55 && p.y > 6.75 && p.y < 7.8 && Math.abs(p.x) < 3.3),
  height: (x, z) => {
    const l = peak(x, z, -3.75, -2.7, 4.7, 10.7, 2.1), r = peak(x, z, 3.75, -2.75, 4.6, 9.5, 2.1), back = peak(x, z, 0, -5.7, 3.6, 6.6, 2), low = peak(x, z, -6.4, -0.2, 2.7, 3.2, 2), low2 = peak(x, z, 6.4, 0.1, 2.5, 2.4, 2);
    let h = Math.max(l, r, back, low, low2, -1);
    h = terrace(h + (soft(x * 0.8 + 30, z * 0.8 + 30, 2905) - 0.5) * 1.5, 1.45, 0.85);
    // Schneise für Bahn und Seilhaus
    const ax = Math.abs(x);
    if (z > -5.1) h = lerp(Math.min(h, z > Z0 ? railY(z) - 0.9 : F - 0.35), h, smoothstep(ax, 1.75, 2.35));
    // Nischen für die oberen Stollen, keine nadelspitzen Gipfel
    if (Math.abs(z - UP) < 1.1) h = lerp(Math.min(h, F + 1.35), h, Math.max(smoothstep(ax, 2.62, 2.95), smoothstep(Math.abs(z - UP), 0.85, 1.1)));
    h = Math.min(h, 9.75 + 0.5 * soft(x * 1.5 + 30, z * 1.5 + 30, 2906));
    return h * smoothstep(R - 0.15 - Math.hypot(x, z), 0, 0.8);
  },
  color: (p, up, mid) => {
    // Bänder: rostroter Jaspis, stahlblauer Hämatit, dunkler Magnetit, dünne helle Lagen; sie steigen nach rechts an
    const s = (p.y - p.x * 0.26 + p.z * 0.1 + (noise3(p, 0.5, 2914) - 0.5) * 1.7) / 0.62, i = Math.floor(s), f = s - i, k = ((i % 7) + 7) % 7, tones = [0xb8553a, 0x7a7f88, 0x9c4632, 0x565a62, 0xc96a44, 0x92979e, 0xa84c36];
    const c = new THREE.Color(tones[k]).lerp(new THREE.Color(tones[(k + 1) % 7]), smoothstep(f, 0.8, 1));
    if (k === 4) c.lerp(new THREE.Color(0xe8a86a), 0.5 * (1 - Math.abs(f - 0.5) * 2));
    c.multiplyScalar(0.92 + 0.28 * hash01(Math.round(mid.x * 29) + Math.round(mid.y * 17) * 7 + Math.round(mid.z * 23) * 3)).lerp(new THREE.Color(0xd88a5c), 0.3 * smoothstep(up, 0.4, 0.9));
    return c.lerp(new THREE.Color(hash01(Math.round(mid.x * 5)) > 0.5 ? 0x7d9a48 : 0x98a850), 0.85 * smoothstep(up, 0.78, 0.93) * smoothstep(noise3(p, 0.7, 2920), 0.47, 0.6));
  },
};

/** Oberer Stollen in der Flanke, Blick zur Bahn; das Erz rutscht über eine kurze Holzrinne in die Lore. */
const MOUTH = (s: number) => v3(s * 2.5, 6.78, UP - 0.02);
function buildMouth(t: UrzeitBuilder, a: Antik, s: number) {
  const { b, m } = a, p = MOUTH(s), q = v3(s * (TRACK + 0.32), 6.2, UP - 0.02);
  b.within(frame(p, -s * Math.PI / 2), () => {
    stonePortal(t, a, 0.46, 0.6, 2.4, 29300 + s * 9, [0xd8c8aa, 0xc9b592, 0xe4d6bb]);
    // Stützmauer unter der Schwelle
    for (let j = 0; j < (b.far ? 1 : 4); j++) b.slab(m.marble, -0.95, 0.95, b.far ? -1.9 : -0.08 - (j + 1) * 0.46, b.far ? -0.02 : -0.08 - j * 0.46, -0.9, 0.22 - j * 0.01, pick([0xb7a48c, 0xa89882, 0xc6b498], 29330 + j + s), { bev: 0.025, under: true });
  });
  const d = q.clone().sub(p), side = v3(0, 0, 1);
  b.beam(m.wood, p.clone().add(v3(0, -0.03, 0)), q.clone().add(v3(0, -0.03, 0)), 0.62, 0.05, shade(OAK, s + 3), { bevel: 0.05 });
  for (const f of [-1, 1]) b.beam(m.wood, p.clone().addScaledVector(side, f * 0.32).add(v3(0, 0.1, 0)), q.clone().addScaledVector(side, f * 0.32).add(v3(0, 0.1, 0)), 0.05, 0.28, shade(OAK, s + f), { bevel: 0.1 });
  const c = p.clone().addScaledVector(d, 0.62);
  for (const f of [-1, 1]) b.beam(m.wood, v3(c.x + s * 0.2, F - 0.35, c.z + f * 0.34), v3(c.x, c.y - 0.05, c.z + f * 0.3), 0.09, 0.09, shade(OAK, s + f + 6), { bevel: 0.15 });
}

// ── Bahn und Seilhaus ───────────────────────────────

function buildIncline(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, n = b.far ? 3 : 12, stone = new THREE.Color(0xd8c4a4);
  // Gemauerte Rampe: Seiten, Stirn, Decke; oben eine Kante aus Quadern
  for (const s of [-1, 1]) b.grid(m.ashlar, range(Z0 - 0.4, Z1, n), [0, 1], (z, k) => ({ p: v3(s * HALF, lerp(-0.05, railY(z) - 0.12, k), z), uv: [z / 1.72, (lerp(0, railY(z), k)) / 1.72], c: stone, s: 0.84 + 0.16 * k }), { flip: s > 0 });
  b.quad(m.ashlar, v3(-HALF, -0.05, Z1), v3(HALF, -0.05, Z1), v3(HALF, railY(Z1) - 0.12, Z1), v3(-HALF, railY(Z1) - 0.12, Z1), stone, 1.72, [0, 0], [0.8, 1]);
  b.grid(t.m.stone, range(-HALF, HALF, b.far ? 1 : 8), range(Z1, Z0, b.far ? 1 : 20), (x, z) => ({ p: v3(x, railY(z) - 0.13, z), uv: [x * 0.5, z * 0.5], c: new THREE.Color(0xa8836a).multiplyScalar(0.9 + 0.2 * soft(x * 3 + 20, z * 3 + 20, 2931)) }));
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const z = lerp(Z0, Z1, i / n), e = lerp(Z0, Z1, (i + 1) / n) - (b.far ? 0 : 0.015); b.beam(m.marble, v3(s * (HALF - 0.04), railY(z) - 0.02, z), v3(s * (HALF - 0.04), railY(e) - 0.02, e), 0.3, 0.26, pick([0xe6d8bd, 0xdccbab, 0xd3c0a0], i * 3 + s), { bevel: b.far ? 0 : 0.08 }); }
  const N = b.far ? 7 : 19;
  for (const s of [-1, 1]) {
    for (let i = 0; i < N; i++) { const z = lerp(Z0 + 0.2, Z1 - 0.12, i / (N - 1)); b.beam(m.wood, v3(s * TRACK - 0.6, railY(z) - 0.1, z), v3(s * TRACK + 0.6, railY(z) - 0.1, z), 0.13, 0.08, shade(OAK, i * 2 + s, 0.12), { bevel: 0.15 }); }
    for (const f of [-1, 1]) { const x = s * TRACK + f * (LORE.gauge + 0.06), p = v3(x, railY(Z0) - 0.035, Z0), q = v3(x, railY(Z1) - 0.035, Z1); b.beam(m.wood, p, q, 0.09, 0.07, shade(0xc8935a, s + f), { bevel: 0.1 }); b.beam(m.bronze, p.clone().add(v3(0, 0.04, 0)), q.clone().add(v3(0, 0.04, 0)), 0.05, 0.018, new THREE.Color(IRON), { bevel: 0 }); }
    // Prellbock am unteren Ende
    b.beam(m.wood, v3(s * TRACK - 0.56, railY(Z1) + 0.12, Z1 - 0.08), v3(s * TRACK + 0.56, railY(Z1) + 0.12, Z1 - 0.08), 0.13, 0.15, shade(RED, s, 0.05), { bevel: 0.15 });
  }
  // Seilhaus: Terrasse aus Quadern, vier Säulen, rotes Ziegeldach mit blauem Giebel
  const zb = -5.05, zc = (Z0 + zb) / 2, hz = (Z0 - zb) / 2;
  b.slab(m.ashlar, -1.95, 1.95, F - 1.3, F - 0.12, zb - 0.1, Z0 - 0.02, stone, { bev: 0, tile: 1.72 });
  b.slab(m.marble, -2.05, 2.05, F - 0.12, F, zb - 0.16, Z0 + 0.06, marble(3), { bev: 0.02, under: true });
  paving(b, m, -1.9, 1.9, zb, Z0, 0.62, F + 0.012, 29400);
  for (const x of [-1.72, 1.72]) for (const z of [Z0 - 0.28, zb + 0.28]) column(b, m, x, z, F, 2.35, 0.15, 60 + x * 3 + z, 16);
  crown(b, m, { x: 0, z: zc, hx: 1.92, hz: hz - 0.05, y: F + 2.35, k: 0.46, axesX: axes(1.72, 5), axesZ: axes(hz - 0.25, 5), slope: 0.46, seed: 81, tile: 0.5, relief: () => { if (!b.far) { b.within(frame(v3(0, 0.45, 0.06)), () => { for (const s of [-1, 1]) tool(b, m, frame(v3(s * 0.42, 0.42, s * 0.02), 0, 0, -s * 0.8), 'pick', 1.15, 4 + s); }); } } });
  // Böcke der Seiltrommel und der Umlenkrollen
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) b.beam(m.wood, v3(s * 1.42, F, DRUM.z + f * 0.55), v3(s * 1.42, DRUM.y + 0.08, DRUM.z + f * 0.06), 0.13, 0.15, shade(OAK, s * 3 + f), { bevel: 0.15 });
    b.beam(m.wood, v3(s * 1.42, F + 0.4, DRUM.z - 0.42), v3(s * 1.42, F + 0.4, DRUM.z + 0.42), 0.1, 0.12, shade(OAK, s + 9), { bevel: 0.15 });
    b.within(frame(v3(s * 1.42, DRUM.y, DRUM.z), 0, 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, -0.11], [0.13, -0.11], [0.13, 0.11], [0.001, 0.11]], 14, () => new THREE.Color(BRONZE)));
    for (const f of [-1, 1]) b.slab(m.wood, s * TRACK + f * 0.13 - 0.03, s * TRACK + f * 0.13 + 0.03, F, SHEAVE.y + 0.1, SHEAVE.z - 0.1, SHEAVE.z + 0.1, shade(OAK, s + f + 20), { bev: 0.01 });
  }
}

const HEAP = v3(0, 0, 5.55);
function buildYard(t: UrzeitBuilder, a: Antik) {
  const { b, m, bronze, x } = a;
  // Halde unter dem Kippplatz: breit, für beide Gleise
  for (const s of [-1, 1]) oreHeap(t, bronze, v3(s * 0.86, 0, HEAP.z), 1.55, 0.98, b.lean ? 120 : 150, 29500 + s * 400, IRON_ORE, 0x9aa6b4);
  oreHeap(t, bronze, v3(2.6, 0, 6.35), 0.75, 0.5, 40, 29900, IRON_ORE, 0x9aa6b4);
  // Unterer Stollen mit gemauertem Portal
  b.within(frame(v3(-4.55, 0, 2.35), -0.12), () => {
    stonePortal(t, a, 0.92, 1.35, 3.2, 29600, [0xd8c8aa, 0xc9b592, 0xe4d6bb]);
    for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.36, 0.07, -1.6), v3(s * 0.36, 0.07, 2.4), 0.09, 0.07, shade(OAK, s + 40), { bevel: 0.1 });
    for (let i = 0; i < (b.far ? 3 : 8); i++) b.beam(m.wood, v3(-0.6, 0.035, -0.9 + i * 0.44), v3(0.6, 0.035, -0.9 + i * 0.44), 0.12, 0.06, shade(OAK, i + 44, 0.12), { bevel: 0.15 });
  });
  // Stehende Grubenlore vor dem Stollen
  b.within(frame(v3(-4.38, 0.1, 4.05), -0.12), () => { loreFrame(b, m, 0, 5); b.within(frame(v3(0, loreFloor(0), LORE.len / 2)), () => { loreBox(b, m, 6, BLUE); b.within(frame(v3(0, 0, -LORE.len / 2)), () => loadHeap(t, a, 29700)); }); });
  // Werkzeuggestell und Barrenwaage rechts
  b.within(frame(v3(4.35, 0, 3.4), -0.35), () => {
    for (const s of [-1, 1]) { b.beam(m.wood, v3(s * 1.05, 0, 0), v3(s * 1.05, 1.5, 0), 0.12, 0.12, shade(OAK, s + 60), { bevel: 0.15 }); b.beam(m.wood, v3(s * 1.05, 0.05, 0.5), v3(s * 1.05, 0.95, 0.03), 0.07, 0.07, shade(OAK, s + 63), { bevel: 0.15 }); }
    for (const y of [0.55, 1.4]) b.beam(m.wood, v3(-1.25, y, 0), v3(1.25, y, 0), 0.09, 0.09, shade(OAK, y * 9), { bevel: 0.15 });
    for (let k = 0; k < 6; k++) tool(b, m, frame(v3(-0.88 + k * 0.35, 1.36, 0.08)), (['pick', 'hammer'] as const)[k % 2], 1.05, 70 + k);
  });
  // Karren mit Stützen, beladen
  b.within(frame(v3(5.1, 0, 5.75), 0.8), () => {
    for (const s of [-1, 1]) b.within(frame(v3(s * 0.72, 0.5, 0), 0, 0, Math.PI / 2), () => { b.lathe(m.wood, [[0.36, -0.04], [0.5, -0.04], [0.5, 0.04], [0.36, 0.04], [0.36, -0.04]], 26, (q) => shade(OAK, 80 + Math.floor(q * 1.2), 0.1)); b.lathe(m.bronze, [[0.502, -0.045], [0.52, -0.045], [0.52, 0.045], [0.502, 0.045]], 26, () => new THREE.Color(IRON_DARK)); b.lathe(m.wood, [[0.001, -0.1], [0.1, -0.1], [0.1, 0.1], [0.001, 0.1]], 12, () => shade(OAK, 90)); for (let k = 0; k < 6; k++) b.beam(m.wood, v3(0, 0, 0), v3(Math.sin((k / 6) * TAU) * 0.4, 0, Math.cos((k / 6) * TAU) * 0.4), 0.05, 0.05, shade(OAK, k + 91), { bevel: 0.15 }); });
    b.beam(m.wood, v3(-0.7, 0.5, 0), v3(0.7, 0.5, 0), 0.1, 0.1, shade(OAK, 99), { bevel: 0.15 });
    b.slab(m.wood, -0.55, 0.55, 0.62, 0.7, -0.95, 0.95, shade(OAK, 100), { bev: 0.01, under: true });
    for (const s of [-1, 1]) { b.slab(m.wood, s * 0.55 - 0.03, s * 0.55 + 0.03, 0.7, 1.08, -0.95, 0.95, shade(OAK, 101 + s), { bev: 0.01 }); b.slab(m.wood, -0.55, 0.55, 0.7, 1.08, s * 0.95 - 0.03, s * 0.95 + 0.03, new THREE.Color(BLUE), { bev: 0.01 }); b.beam(m.wood, v3(s * 0.4, 0.6, 0.9), v3(s * 0.32, 0.08, 2.35), 0.08, 0.08, shade(OAK, 104 + s), { bevel: 0.15 }); }
    oreHeap(t, bronze, v3(0, 0.78, -0.35), 0.52, 0.5, 36, 29750, IRON_ORE, 0x9aa6b4); oreHeap(t, bronze, v3(0, 0.78, 0.35), 0.5, 0.42, 30, 29790, IRON_ORE, 0x9aa6b4);
  });
  ladder(t, x, v3(2.55, 0, 2.6), v3(1.98, 2.55, 1.35), v3(0.4, 0, 0.9).normalize(), 29800);
  rubble(t, v3(-7.2, 0, 2.3), 0.95, 0.65, 40, 29820, [0x9c4632, 0x707988, 0xb8553a]);
  rubble(t, v3(7.2, 0, 2.4), 0.85, 0.55, 36, 29850, [0x9c4632, 0x707988, 0xb8553a]);
  chips(t, 150, (i) => { const q = hash01(i + 2951) * TAU, r = Math.sqrt(hash01(i + 2952)) * 3.0; return v3(Math.sin(q) * r * 1.2, 0.01, 5.6 + Math.cos(q) * r * 0.8); }, 29900, 0.055, IRON_ORE);
}
/** Erz im Kasten, Boden bei y = 0,05. */
function loadHeap(t: UrzeitBuilder, a: Antik, seed: number) {
  const { b } = a, W = LORE.w / 2 - 0.07, D = LORE.len / 2 - 0.07;
  b.grid(t.m.stone, range(-1, 1, b.far ? 2 : 5), range(1, -1, b.far ? 2 : 5), (u, v) => ({ p: v3(u * W, 0.3 + 0.24 * (1 - u * u) * (1 - v * v), v * D), uv: [u, v], c: shade(IRON_ORE[1], seed, 0.05) }));
  for (let i = 0; i < (b.far ? 5 : 44); i++) { const u = hash01(seed + i * 3) * 1.8 - 0.9, v = hash01(seed + i * 3 + 1) * 1.8 - 0.9, s = (b.far ? 0.2 : 0.09) + hash01(seed + i * 3 + 2) * 0.07; b.within(frame(v3(u * W * 0.94, 0.33 + 0.25 * (1 - u * u) * (1 - v * v), v * D * 0.94), i, hash01(i) - 0.5), () => b.blob(i % 5 ? t.m.stone : a.bronze.bronze, v3(0, 0, 0), s * 1.15, s * 0.75, s, shade(i % 5 ? IRON_ORE[i % 5] : 0x9aa6b4, seed + i, 0.12), i, 0.55, 0.12, 7, 4)); }
}

function buildGreen(t: UrzeitBuilder, a: Antik) {
  const { hi } = t, on = (x: number, z: number) => onMassif(HILL, x, z).add(v3(0, -0.12, 0));
  fir(t, on(-6.9, -3.2), 3.2, 1.05, 29100); fir(t, on(6.7, -3.6), 2.9, 0.95, 29120); fir(t, on(-2.2, -7.2), 3.0, 1.0, 29140); fir(t, on(2.6, -7.3), 2.5, 0.85, 29160);
  for (const [i, [x, z, s]] of ([[-6.3, 0.6, 0.6], [6.7, 0.7, 0.55], [-7.4, -1.5, 0.6], [7.4, -1.7, 0.55], [-3.1, 0.5, 0.45], [3.2, 0.3, 0.5]] as const).entries()) bush(t, on(x, z), s, s * 1.05, 29200 + i * 40, { leaves: hi ? 230 : 0, tones: i % 2 ? [0xc08a3e, 0xa9a848, 0xd2a24c] : undefined });
  for (let i = 0; i < 110; i += hi ? 1 : 8) { const x = (hash01(i * 3 + 2941) - 0.5) * 15.5, z = -8 + hash01(i * 3 + 2942) * 10, p = onMassif(HILL, x, z), q = onMassif(HILL, x + 0.3, z), r = onMassif(HILL, x, z + 0.3); if (p.y < 0.5 || Math.abs(x) < 2.4 || Math.abs(p.y - q.y) + Math.abs(p.y - r.y) > 0.4 || Math.hypot(p.x, p.z) > R - 0.4) continue; a.b.within(frame(v3(0, p.y - 0.04, 0)), () => tuft(t.b, t.m.parts, p.x, p.z, 0.22 + hash01(i) * 0.16, i * 7, i % 9 === 0 ? 0xf2c33e : undefined)); }
}

const cartParts = (side: number): NonNullable<AntikYard['moving']> => {
  const box = (o: THREE.Object3D, t: number) => { o.position.copy(at(side, place(side, t))).add(v3(0, FLOOR, LORE.len / 2)); o.rotation.x = 0.92 * tip(side, t); };
  return [
    { name: `gestell${side}`, at: v3(0, 0, 0), build: (_t, a) => a.b.within(frame(at(side, side < 0 ? 0 : 1)), () => loreFrame(a.b, a.m, FALL, 11 + side)), move: (o, t) => { o.position.copy(at(side, place(side, t))).sub(at(side, side < 0 ? 0 : 1)); } },
    { name: `kasten${side}`, at: v3(0, 0, 0), build: (_t, a) => loreBox(a.b, a.m, 21 + side, side < 0 ? RED : BLUE), move: box },
    { name: `ladung${side}`, at: v3(0, 0, 0), build: (t, a) => a.b.within(frame(v3(0, 0, -LORE.len / 2)), () => loadHeap(t, a, 29720 + side)), move: (o, t) => { box(o, t); const k = load(side, t); o.visible = k > 0.02; o.scale.set(1, lerp(0.12, 1, k), 1); } },
  ];
};

const S: AntikYard = {
  key: 'eisenmine-1', distance: 66,
  fires: [{ at: v3(-2.55, 1.28, 5.0), r: 0.2, h: 0.6, light: 5 }, { at: v3(3.0, 1.28, 4.55), r: 0.2, h: 0.6 }],
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xa8583c), 0.55 * spot(x, z, 0, 0.5, 8)).lerp(new THREE.Color(0x7a5048), 0.4 * spot(x, z, 0, HEAP.z, 3.4)); }, 0.75, (x, z) => 1 + 1.2 * spot(x, z, 0, HEAP.z, 4));
    massif(t, HILL);
    buildIncline(t, a); for (const s of [-1, 1]) buildMouth(t, a, s);
    buildYard(t, a); buildGreen(t, a);
    for (const f of S.fires!) a.b.within(frame(v3(f.at.x, 0, f.at.z)), () => { const { b, m } = a; b.slab(m.marble, -0.2, 0.2, 0, 0.12, -0.2, 0.2, marble(7), { bev: 0.015 }); b.tube(m.bronze, [v3(0, 0.1, 0), v3(0, 1.1, 0)], [0.05, 0.035], new THREE.Color(BRONZE), 9); b.lathe(m.bronze, [[0.04, 1.08], [0.18, 1.16], [0.25, 1.27], [0.23, 1.28], [0.001, 1.2]], 18, () => new THREE.Color(BRONZE)); });
    dressYard(t, R, rim, 130, 130, (x, z) => z > 2.2 && Math.hypot(x, z) < R - 0.1 && Math.hypot(x * 0.7, z - HEAP.z) > 1.9 && Math.hypot(x + 4.4, z - 3.6) > 1.2 && Math.hypot(x - 5.1, z - 5.75) > 1.1);
  },
  moving: [
    {
      // Seiltrommel aus Eichenbohlen mit zwei Eisenkränzen
      name: 'trommel', at: DRUM,
      build: (t, a) => {
        const { b, m } = a;
        b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => {
          b.lathe(m.wood, [[0.001, -1.36], [0.08, -1.36], [0.08, 1.36], [0.001, 1.36]], 12, () => shade(OAK, 3));
          b.lathe(m.wood, [[0.001, -1.24], [DR + 0.16, -1.24], [DR + 0.16, -1.18], [DR, -1.18], [DR, 1.18], [DR + 0.16, 1.18], [DR + 0.16, 1.24], [0.001, 1.24]], 26, (q) => shade(OAK, 5 + Math.floor(q * 2.4), 0.12));
          b.lathe(m.wood, [[DR, -0.05], [DR + 0.12, -0.05], [DR + 0.12, 0.05], [DR, 0.05]], 26, () => new THREE.Color(RED));
          if (!b.far) for (const s of [-1, 1]) b.lathe(m.bronze, [[DR + 0.162, s * 1.21 - 0.035], [DR + 0.175, s * 1.21 - 0.03], [DR + 0.175, s * 1.21 + 0.03], [DR + 0.162, s * 1.21 + 0.035]], 26, () => new THREE.Color(IRON_DARK));
        });
        if (t.hi) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.within(frame(v3(s * (0.55 + i * 0.062), 0, 0), 0, 0, Math.PI / 2), () => b.lathe(t.m.rope, [[DR, -0.03], [DR + 0.035, 0], [DR, 0.03]], 22, () => shade(0xe8c890, i, 0.08)));
      },
      move: (o, t) => { o.rotation.x = (place(-1, t) * (DOWN - UP) * Math.hypot(1, FALL)) / DR; },
    },
    ...[-1, 1].map((s) => ({ name: `rolle${s}`, at: v3(s * TRACK, SHEAVE.y, SHEAVE.z), build: (_t: UrzeitBuilder, a: Antik) => a.b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => { a.b.lathe(a.m.bronze, [[0.001, -0.06], [0.2, -0.06], [0.15, 0], [0.2, 0.06], [0.001, 0.06]], 18, (q) => shade(BRONZE, Math.floor(q), 0.1)); }), move: (o: THREE.Object3D, t: number) => { o.rotation.x = (place(s, t) * 5.6) / 0.16; } })),
    ...cartParts(-1), ...cartParts(1),
  ],
};

export const eisenmineModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Eisenmine fürs Spiel: Seile, fallendes Erz oben und unten kommen als Effekte dazu. */
export function buildEisenmine(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), m = antikMaterials(kit, daylight);
  for (const s of [-1, 1]) {
    const up = cord(g, m.wood, 0.028), down = cord(g, m.wood, 0.028), roll = v3(s * TRACK, SHEAVE.y + 0.15, SHEAVE.z), drum = v3(s * 0.85, DRUM.y + (s < 0 ? DR : DR), DRUM.z);
    stretch(up, drum, roll);
    const step = (t: number) => { stretch(down, roll, at(s, place(s, t)).add(v3(0, LORE.wheel + FALL * LORE.base + 0.06, -LORE.base - 0.12))); };
    step(0); anims.push(step);
    // Beladen: aus dem Stollen über die Rinne in den Kasten
    const p = MOUTH(s), top = UP;
    pour(g, anims, [p.clone().add(v3(s * 0.35, 0.02, 0)), v3(s * (TRACK + 0.32), 6.24, top), v3(s * (TRACK + 0.05), railY(top) + FLOOR + 0.42, top)], { n: 46, size: 0.12, tones: [...IRON_ORE, 0x9aa6b4], time: 1.15, during: 2.6, width: 0.52, seed: 31 + s, age: (t) => local(s, t) - 0.05 });
    // Kippen: aus dem Kasten über die Halde bis zu ihrem Fuß
    const e = at(s, 1).add(v3(0, FLOOR, LORE.len / 2));
    pour(g, anims, [e.clone().add(v3(0, 0.28, -0.45)), e.clone().add(v3(0, 0.05, 0.12)), v3(s * 0.86, 1.12, HEAP.z - 0.5), v3(s * 0.9, 0.98, HEAP.z + 0.1), v3(s * 1.0, 0.5, HEAP.z + 0.95), v3(s * 1.05, 0.03, HEAP.z + 1.7)], { n: 60, size: 0.13, tones: [...IRON_ORE, 0x9aa6b4], time: 1.7, during: 1.3, width: 0.8, seed: 51 + s, age: (t) => local(s, t) - 11.55 });
  }
  return g;
}
