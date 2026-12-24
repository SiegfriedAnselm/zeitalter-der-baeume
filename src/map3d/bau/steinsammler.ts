// Steinsammler (Epoche 1, r_stones): ein Geröllfeld am Hang, das den ganzen Platz füllt. Hinten große runde Findlinge mit Moos,
// einer davon bemalt, davor Geröll. Zwei Hebel lockern einen Findling, Rollhölzer führen nach vorn, zwei sortierte Haufen, ein beladener Schlitten,
// ein Windschutz mit Fell und ein Steinmann mit Banner. Alles in Metern (Fußabdruck 5,95 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { hash01, type BauKit } from './kit';
import { banner, flicker, PAINT_WHITE, pelt, torch, torchFlames } from './krieger';
import { forkPost, heap, hideRoof, planeRoof, pole, rafters, ropeCoil, sled, torchGlow, wattle } from './lager';
import { frame, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { bark, basket, boulder, dressYard, OCHRE, paint, peeled, ROPE, seat, STONE, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 5.95, rim = (a: number) => 6.0 + 0.1 * Math.sin(a * 4 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 351) - 0.5) * 0.35;
const LEVER = v3(1.15, 0, 0.05), TORCHES = [v3(3.75, 0, 3.7), v3(-4.95, 0, 1.75)], SIGN = v3(-3.5, 0, 3.75), SLED = frame(v3(2.05, 0, 3.55), 0.35), TENT = frame(v3(4.05, 0, 0.75), -0.75);

/** Höhe des Hangs hinten; läuft am Rand des Platzes auf den Boden aus. */
function slope(x: number, z: number): number {
  const d = Math.hypot(x / 5.0, (z + 3.0) / 2.75), n = soft(x * 0.9 + 30, z * 0.9 + 30, 352);
  return 1.5 * (1 - smoothstep(d, 0.05, 1)) * (0.75 + 0.5 * n) - 0.03 * smoothstep(d, 0.9, 1);
}
const onSlope = (x: number, z: number, up = 0) => v3(x, Math.max(0, slope(x, z)) + up, z);

function buildSlope(t: UrzeitBuilder) {
  const { b, m, hi } = t, earth = new THREE.Color(0xbd9566), pale = new THREE.Color(0xdfc194), grass = new THREE.Color(0x86a04c);
  b.grid(m.parts.mound, range(0, TAU, hi ? 80 : 18), hi ? range(0.001, 1, 18) : [0.001, 0.3, 0.6, 1], (a, k) => {
    const x = Math.sin(a) * 5.0 * k, z = -3.0 + Math.cos(a) * 2.75 * k, n = soft(x * 1.6 + 30, z * 1.6 + 30, 353), f = soft(x * 5 + 30, z * 5 + 30, 354);
    return { p: v3(x, slope(x, z) + (hi ? (f - 0.5) * 0.06 * (1 - k) : 0), z), uv: [x * 0.8, z * 0.8], c: earth.clone().lerp(pale, f * 0.7).lerp(grass, smoothstep(n + (z < -3 ? 0.2 : 0), 0.5, 0.72) * 0.9 * (1 - smoothstep(k, 0.85, 1))) };
  }, { closed: true, flip: true });
  // Findlinge: groß, rund, mit Moos
  const rocks: Array<[number, number, number, number, number, number]> = [
    [1.0, -3.15, 1.15, 0.95, 0.95, 0.5], [3.05, -2.75, 1.05, 1.15, 0.9, 1.4], [-3.75, -2.3, 1.05, 0.9, 0.95, 2.2], [-0.35, -4.6, 1.1, 0.8, 0.75, 3.0],
    [4.4, -1.55, 0.72, 0.6, 0.66, 0.3], [-4.85, -0.85, 0.62, 0.55, 0.6, 1.1], [2.25, -4.35, 0.8, 0.7, 0.7, 4.0], [-2.6, -4.15, 0.95, 0.75, 0.8, 5.0], [2.1, -1.65, 0.55, 0.45, 0.5, 2.0], [-2.45, -1.0, 0.5, 0.4, 0.46, 0.8],
  ];
  rocks.forEach(([x, z, sx, sy, sz, ry], i) => boulder(t, onSlope(x, z, sy * 0.35), sx, sy, sz, 21000 + i, { ry, moss: i % 3 === 2 ? 0.5 : 0.85, tint: [0xdcc6a4, 0xcbbda6, 0xe4cda2, 0xc6b8a4][i % 4] }));
  // Der bemalte Findling: Spirale, Hand und Hirsch
  const on = boulder(t, onSlope(-1.25, -2.35, 0.75), 1.25, 1.45, 0.95, 21050, { moss: 0.7, tint: 0xead3aa, ry: 0.12 });
  const mark = (motif: Parameters<typeof paint>[1], size: number, cx: number, cy: number, color: number) => paint(t, motif, size, (x, y) => on(v3((cx + x) / 1.25, (cy + y) / 1.45, 0.95), 0.014), () => v3(0, 0.1, 1), color);
  mark('spiral', 1.35, 0.02, 0.42, OCHRE);
  mark('hand', 0.5, -0.62, -0.05, 0x7a2e1e);
  mark('hand', 0.46, 0.62, 0.02, OCHRE);
  // Geröll am Hang und an seinem Fuß
  for (let i = 0; i < (hi ? 150 : 34); i++) {
    const s = 21100 + i * 4, a = lerp(-1.75, 1.75, hash01(s)), k = 0.45 + hash01(s + 1) * 0.68, x = Math.sin(a) * 4.9 * k, z = -3.0 + Math.cos(a) * 2.75 * k, r = (hi ? 0.09 : 0.17) + Math.pow(hash01(s + 2), 2.5) * 0.24;
    if (Math.hypot(x, z) > 5.4 || Math.hypot(x - LEVER.x, z - LEVER.z) < 1.05) continue;
    t.pebble(onSlope(x, z, r * 0.3), r * 1.2, r * 0.82, r, s);
  }
  for (let i = 0; i < 60; i += hi ? 1 : 5) {
    const s = 21800 + i * 3, a = hash01(s) * TAU, k = 0.3 + hash01(s + 1) * 0.6, p = onSlope(Math.sin(a) * 4.8 * k, -3.0 + Math.cos(a) * 2.6 * k), f = hash01(s + 2);
    b.within(frame(v3(0, p.y - 0.01, 0)), () => tuft(b, m.parts, p.x, p.z, 0.18 + f * 0.16, i * 9, f > 0.85 ? 0xfaf4e4 : f > 0.76 ? 0x8a8ce8 : undefined));
  }
}

/** Hebelplatz: flache Mulde, Widerlager und Rollhölzer; der Findling mit den Hebeln ist ein eigenes, bewegtes Teil. */
function buildLeverPit(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  b.grid(m.parts.mound, range(0, TAU, hi ? 40 : 10), hi ? [0.45, 0.6, 0.75, 0.9, 1] : [0.45, 0.75, 1], (a, k) => ({ p: pol(a, k * 1.15, 0.13 * Math.exp(-Math.pow((k - 0.78) / 0.13, 2)) * (0.6 + 0.8 * soft(Math.sin(a) * 4 + 20, Math.cos(a) * 4 + 20, 355)) + 0.004).add(LEVER), uv: [a * 1.4, k], c: shade(0xa9804f, Math.floor(a * 6), 0.1).lerp(new THREE.Color(0xcba878), smoothstep(k, 0.8, 1)) }), { closed: true, flip: true });
  for (const s of [-1, 1]) t.pebble(v3(LEVER.x + s * 0.42, 0.13, LEVER.z + 1.0), 0.2, 0.15, 0.17, 21900 + s);
  // Rollhölzer zeigen den Weg zum Schlitten
  for (let i = 0; i < 6; i++) { const z = 1.75 + i * 0.36, x = LEVER.x + i * 0.1; t.log(v3(x - 0.62, 0.095, z), v3(x + 0.62, 0.095, z - 0.1 + hash01(i) * 0.1), 0.085, 0.08, { mat: i % 2 ? m.wood : m.bark, tint: i % 2 ? peeled(21910 + i) : bark(21910 + i), seed: 21910 + i, seg: 12, rings: 4 }); }
}
/** Findling mit zwei Hebelstangen, Ursprung = Kippkante am Boden hinten. */
export function buildLever(t: UrzeitBuilder) {
  boulder(t, v3(0, 0.55, 0.6), 0.74, 0.66, 0.68, 21950, { tint: 0xe6cfa4, moss: 0.35, ry: 0.4 });
  for (const s of [-1, 1]) t.log(v3(s * 0.3, 0.06, 0.95), v3(s * 0.62, 1.32, 2.12), 0.062, 0.046, { mat: t.m.wood, tint: peeled(21960 + s), seed: 21960 + s, seg: 11, rings: 9, knots: 1 });
}

/** Zwei sortierte Haufen in niedrigen Flechtzäunen: helle Lesesteine und dunkler Feuerstein. */
function buildHeaps(t: UrzeitBuilder) {
  const { b, m, hi } = t, spin = (p: V, s: number, fn: () => void) => b.within(frame(p, hash01(s) * TAU, 0, (hash01(s + 1) - 0.5) * 0.5), fn);
  const fence = (c: V, r: number, h: number, open: number, seed: number) => b.within(frame(c), () => wattle(t, (k) => pol(lerp(open + 0.75, open + TAU - 0.75, k), r, 0), (k) => pol(lerp(open + 0.75, open + TAU - 0.75, k), 1, 0), (TAU - 1.5) * r, h, seed));
  const A = v3(-3.45, 0, 0.75), F = v3(-1.45, 0, 1.75);
  fence(A, 1.18, 0.46, 0.6, 22000);
  heap(t, A, 1.02, 0.98, 0.38, 0xa89880, 22100, (p, i, k) => spin(p, 22100 + i, () => {
    const r = (hi ? 0.2 : 0.32) * (1.1 - k * 0.25) * (0.86 + hash01(i) * 0.3);
    b.blob(m.stone, v3(0, 0, 0), r * 1.2, r * 0.84, r, shade([...STONE, 0xd6c8b2, 0xf0e2c8][i % 6], i, 0.08), i, 0.94, hi ? 0.03 : 0, 14, 9);
  }));
  fence(F, 0.9, 0.36, 0.3, 22300);
  heap(t, F, 0.76, 0.66, 0.29, 0x6e6a68, 22400, (p, i) => spin(p, 22400 + i, () => {
    const r = (hi ? 0.15 : 0.26) * (0.8 + hash01(i) * 0.4), chalk = i % 3 === 0;
    b.blob(m.stone, v3(0, 0, 0), r * 1.25, r * 0.88, r, shade(chalk ? 0xf2e9d6 : 0x85796f, i, 0.14), i, 0.92, hi ? 0.06 : 0, 11, 7);
    if (chalk && hi) b.blob(m.stone, v3(r * 0.34, r * 0.12, r * 0.2), r * 0.98, r * 0.7, r * 0.8, shade(0x7d7167, i, 0.12), i + 3, 0.88, 0.05, 10, 7);
  }));
  // Tragekörbe mit Lesesteinen und Trageriemen
  for (const [i, [x, z, r]] of [[-0.25, 2.95, 0.36], [-2.35, 3.0, 0.32], [0.35, 3.5, 0.27]].entries()) b.within(frame(v3(x, 0, z), i * 2), () => {
    basket(t, r, r * 1.3, 22600 + i, true);
    if (hi) for (const s of [-1, 1]) t.tube(m.rope, range(0, 1, 10).map((k) => v3(s * r * 0.4, r * 1.25 - k * r, r * 0.96 + Math.sin(k * Math.PI) * 0.17)), 0.018, v3(1, 0, 0), shade(ROPE, i + s), { sides: 5 });
  });
}

/** Beladener Schlitten vorn. */
function buildLoad(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  sled(t, SLED);
  b.within(SLED, () => {
    for (const [i, [x, y, z, r]] of [[-0.17, 0.5, -0.32, 0.24], [0.2, 0.49, -0.2, 0.22], [-0.16, 0.5, 0.16, 0.22], [0.19, 0.5, 0.26, 0.24], [0.02, 0.8, -0.05, 0.24]].entries()) b.within(frame(v3(x, y, z), i * 1.3), () => b.blob(m.stone, v3(0, 0, 0), r * 1.08, r * 0.76, r, shade(STONE[i % 4], i, 0.08), 22700 + i, 0.92, hi ? 0.03 : 0, 16, 10));
    if (hi) for (const z of [-0.24, 0.17]) t.tube(m.rope, range(-0.1, Math.PI + 0.1, 16).map((a) => v3(Math.cos(a) * 0.45, 0.34 + Math.max(0, Math.sin(a)) * 0.67, z + 0.02 * Math.sin(a * 5))), 0.016, v3(0, 0, 1), shade(ROPE, z * 9), { sides: 5 });
  });
}

/** Windschutz der Sammler: schräges Hautdach, Fell zum Sitzen, Seil und Hebelstangen. */
function buildTent(t: UrzeitBuilder) {
  const roof = planeRoof(v3(1.2, 0.12, -1.2), v3(-1.2, 0.12, -1.2), v3(1.2, 1.95, 0.35), v3(-1.2, 1.95, 0.35), 0.06, 3);
  t.b.within(TENT, () => {
    for (const s of [-1, 1]) forkPost(t, v3(s * 1.0, 0, 0.22), 1.75, 0.07, v3(0, 0, 1), 22800 + s, s > 0);
    pole(t, v3(-1.25, 1.77, 0.22), v3(1.25, 1.77, 0.22), 0.055, 22810, { ties: [0.1, 0.9] });
    rafters(t, roof, 3, 0.08, 22820);
    hideRoof(t, roof, 2.4, 2.4, 22840, [[0.48, 0.52, 0.85, 1.05, 0.1, [0xc78552, 0xf7e6c8, 0x8a5230]]], 2200);
    pelt(t, v3(-0.1, 0.05, -0.1), 1.5, 0.6, 0.75, [0xb7a590, 0xf0e5d0, 0x84705e], 22860, 1600);
    seat(t, v3(-0.1, 0, 0.85), 0.1, 1.05, 0.16, 22870);
    for (let i = 0; i < 3; i++) t.log(v3(1.25 + i * 0.09, -0.02, 0.62 - i * 0.05), v3(1.08, 2.0 + i * 0.12, 0.26 - i * 0.05), 0.036, 0.03, { mat: t.m.wood, tint: peeled(22880 + i), seed: 22880 + i, seg: 9, rings: 6 });
    ropeCoil(t, v3(0.75, 0.01, 0.75), 0.2, 4, 22890);
  });
}

/** Großer Steinmann, darin der Pfahl mit dem Banner. */
function buildCairn(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  t.log(SIGN.clone().setY(-0.05), SIGN.clone().setY(3.5), 0.095, 0.07, { mat: m.wood, tint: peeled(22900), seed: 22900, seg: 13, rings: 10, knots: 2 });
  t.coil(SIGN.clone().setY(3.02), v3(0, 1, 0), 0.08, 6, 0.018, 22901);
  b.within(frame(SIGN), () => {
    const rows = hi ? 7 : 4;
    for (let j = 0; j < rows; j++) { const k = j / rows, r = 0.6 * (1 - k * 0.85), n = Math.max(3, Math.round(7 * (1 - k * 0.7))); for (let i = 0; i < n; i++) { const s = 22910 + j * 20 + i, q = (hi ? 0.23 : 0.34) * (1 - k * 0.35); b.within(frame(pol(((i + (j % 2) * 0.5) / n) * TAU, r * 0.8, 0.1 + k * 1.25), hash01(s) * 6), () => b.blob(m.stone, v3(0, 0, 0), q * 1.2, q * 0.66, q, shade(STONE[s % 4], s, 0.1), s, 0.9, hi ? 0.03 : 0, 14, 8)); } }
    // drei Steine auf der Pfahlspitze
    let y = 3.48;
    for (const [i, r] of [0.27, 0.2, 0.13].entries()) { const h = r * 0.66; b.blob(m.stone, v3(0.02 * i, y + h, 0), r * 1.12, h, r, shade([0xe6d0a8, 0xb9b4ae, 0xf4ead8][i], i, 0.05), 22980 + i, 0.92, hi ? 0.03 : 0, 16, 9); y += h * 1.88; }
  });
  // Zweiter, kleiner Steinmann am Eingang
  let y = 0;
  for (const [i, r] of [0.36, 0.29, 0.22, 0.15, 0.09].entries()) { const h = r * 0.6; b.within(frame(v3(3.05, y + h, 4.35), i * 1.7), () => b.blob(m.stone, v3(0, 0, 0), r * 1.12, h, r, shade(STONE[(i + 1) % 4], i, 0.08), 22990 + i, 0.92, hi ? 0.03 : 0, 16, 9)); y += h * 1.88; }
}

/** Lose Steine über den ganzen Platz, damit nirgends leere Fläche bleibt; der Weg in der Mitte bleibt begehbar. */
function buildField(t: UrzeitBuilder) {
  for (let i = 0; i < (t.hi ? 300 : 46); i++) {
    const s = 23000 + i * 5, a = hash01(s) * TAU, r = Math.sqrt(hash01(s + 1)) * 5.5, x = Math.sin(a) * r, z = Math.cos(a) * r, edge = r > 4.4, q = (t.hi ? 0.05 : 0.13) + Math.pow(hash01(s + 2), 3) * (edge ? 0.2 : 0.09);
    if (z < -0.6 || (Math.abs(x - 0.8 - z * 0.1) < 0.9 && z > 1) || Math.hypot(x - LEVER.x, z - LEVER.z) < 1.2) continue;
    t.pebble(v3(x, q * 0.4, z), q * 1.25, q * 0.8, q, s);
  }
}

/** Eine Fassung des Steinsammlers; Hebel und Banner sind eigene, bewegte Gruppen. */
export function steinsammlerModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far);
  yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xe4cda4), 0.5 * Math.exp(-Math.pow((x - 0.8 - z * 0.12) / 0.8, 2)) * smoothstep(z, 0, 2)); });
  for (const f of [buildSlope, buildLeverPit, buildHeaps, buildLoad, buildTent, buildCairn, buildField]) f(t);
  TORCHES.forEach((p, i) => torch(t, p, 23900 + i * 5));
  dressYard(t, R, rim, 620, 130, (x, z) => (Math.hypot(x, z) < 5.3 ? z > -0.3 : Math.abs(x) > 1.4 || z < 0));
  const g = t.b.build([m.soil]);
  const part = (name: string, at: V, build: (q: UrzeitBuilder) => void) => {
    const q = new UrzeitBuilder(m, !far, far);
    build(q);
    const o = q.b.build();
    o.name = name;
    o.position.copy(at);
    g.add(o);
  };
  part('hebel', LEVER.clone().add(v3(0, 0, -0.6)), buildLever);
  part('banner', SIGN.clone().add(v3(0, 3.0, 0.14)), (q) => banner(q, 0.85, 1.15, { ground: OCHRE, motif: 'stones', ink: PAINT_WHITE, trim: 0x5a3626 }, 23950));
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

/** Steinsammler fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle; der Findling wackelt am Hebel, das Banner weht. */
export function buildSteinsammler(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'steinsammler-1', (far) => steinsammlerModel(kit, far), 68);
  live(model);
  g.add(model);
  anims.push((t) => {
    // Zwei Rucke, dann Pause
    const k = Math.max(0, Math.sin(t * 1.9)) * (Math.sin(t * 0.475) > -0.2 ? 1 : 0);
    for (const o of model.parts('hebel')) o.rotation.x = -0.075 * k * k;
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    TORCHES.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  torchGlow(g, kit, daylight, TORCHES);
  return g;
}
