// Zinnmine (Epoche 3, r_tin): zwischen hellgrauen Granittürmen aus rund verwitterten Blöcken öffnet sich ein echter, holzverbauter Schacht.
// Darüber steht ein Förderturm mit zwei großen Speichenrädern; sie drehen sich, während der Korb auf und ab fährt. Rechts wird das Erz in
// einer langen Rinne gewaschen, links liegen die fast schwarzen Zinnerzhaufen. Ringsum blüht Heide.
// Alles in Metern (Fußabdruck 9 m), Vorderseite +Z, Schachtsohle bei y = −5.
import * as THREE from 'three';
import { landHole } from '../boden';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { BLUE, OCHRE, post, RED, spokedWheel, tileRoof, WOOD, WOOD_DARK, WOOD_LIGHT, type BronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { bar, bronzePick, GRANITE, noise3, oreFill, oreHeap, spot, TIN, TIN_ORE } from './erz';
import { chips, ladder, rope, rubble, stoneBlock } from './fels';
import { lashing, log, POLE, pot, SPLIT, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, PAINT_WHITE, torch, TORCH_H } from './krieger';
import { ropeCoil } from './lager';
import { trough } from './landbau';
import { ribbon, sheet, slide, waterMaterial } from './fliessen';
import { bush, fir, reeds } from './natur';
import { frame, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { basket, boulder, dressYard, seat, yard, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 8.9;
const rim = (a: number) => 8.3 + 0.2 * Math.sin(a * 4 + 2) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 941) - 0.5) * 0.7;
const X = v3(1, 0, 0);
/** Schacht: Mitte, halbe Kantenlänge, Tiefe. */
const P = v3(-0.4, 0, 1.0), W = 1.45, DEEP = -5, AXLE = 3.15;
const HEATHER = [0xb070b8, 0xc488c4, 0x9a5fa8];
const GREYS = GRANITE.map((c) => new THREE.Color(c));

/** Ein Block des Granits: rund verwittert, von waagerechten Fugen durchzogen, oben mit gelben Flechten. */
function tor(t: UrzeitBuilder, at: V, w: number, h: number, d: number, ry: number, seed: number) {
  const { b, m, hi } = t, lichen = new THREE.Color(0xd9c470), moss = new THREE.Color(0x93a05c), tone = GREYS[seed % 4];
  const pw = (q: number, e: number) => Math.sign(q) * Math.pow(Math.abs(q), e);
  b.within(frame(at, ry, (hash01(seed) - 0.5) * 0.08, (hash01(seed + 1) - 0.5) * 0.1), () => b.grid(m.stone, range(0, TAU, hi ? 34 : 9), range(-Math.PI / 2, Math.PI / 2, hi ? 18 : 5), (a, e) => {
    const c = Math.cos(e), p = v3(pw(Math.sin(a) * c, 0.44) * w / 2, pw(Math.sin(e), 0.46) * h / 2, pw(Math.cos(a) * c, 0.44) * d / 2), q = p.clone().addScalar(seed * 1.7), n = noise3(q, 0.9, 942) - 0.5, f = noise3(q, 3.2, 945) - 0.5;
    if (hi) p.multiplyScalar(1 + n * 0.6 + f * 0.2); else p.multiplyScalar(1 + n * 0.3);
    const joint = hi ? smoothstep(Math.abs(((p.y / h) * 2.6 + 5 + n) % 1 - 0.5), 0.0, 0.1) : 1, col = tone.clone().multiplyScalar(0.7 + 0.34 * noise3(q, 5, 948));
    col.lerp(lichen, 0.6 * smoothstep(noise3(q, 1.8, 951), 0.55, 0.63)).lerp(moss, 0.75 * smoothstep(Math.sin(e) + n, 0.72, 1.0));
    p.x *= 0.965 + 0.035 * joint; p.z *= 0.965 + 0.035 * joint;
    return { p, uv: [(a / TAU) * 4, p.y * 0.5], c: col, s: (0.62 + 0.38 * joint) * (0.72 + 0.28 * smoothstep(Math.sin(e), -0.8, 0)) };
  }, { closed: true }));
}

function buildTors(t: UrzeitBuilder) {
  const { b, hi } = t;
  // Drei Türme: links der höchste, rechts ein breiter, dahinter ein kleiner. Jeder Eintrag = [x, z, Lagen: Breite, Höhe, Tiefe, Versatz]
  const towers: Array<[number, number, Array<[number, number, number, number]>]> = [
    [-3.9, -4.0, [[5.0, 2.0, 4.2, 0], [4.1, 1.7, 3.5, 0.25], [3.6, 1.35, 3.0, -0.2], [2.6, 1.45, 2.3, 0.15], [2.9, 0.95, 2.2, 0.3]]],
    [3.6, -4.3, [[4.9, 1.9, 4.0, 0], [4.3, 1.5, 3.3, -0.2], [3.1, 1.3, 2.7, 0.35], [2.1, 0.95, 1.9, 0.1]]],
    [0.0, -5.7, [[4.0, 1.8, 3.4, 0], [3.1, 1.4, 2.6, 0.1], [2.0, 1.0, 1.8, -0.2]]],
    [-6.6, -0.6, [[2.4, 1.6, 2.6, 0], [1.9, 1.0, 1.8, 0.1]]],
    [6.7, -0.8, [[2.3, 1.5, 2.4, 0], [1.9, 1.2, 1.7, -0.1], [1.4, 0.85, 1.2, 0]]],
  ];
  towers.forEach(([x, z, rows], i) => { let y = -0.25; rows.forEach(([w, h, d, o], j) => { tor(t, v3(x + o, y + h / 2, z + o * 0.4), w, h * 1.12, d, (hash01(i * 9 + j) - 0.5) * 0.7, 940 + i * 11 + j); y += h * 0.88; }); });
  for (const [i, [x, z, s]] of ([[-1.6, -2.9, 0.8], [1.3, -3.1, 0.7], [-6.2, 1.7, 0.55], [5.6, 0.9, 0.6], [7.6, 1.4, 0.4], [-7.6, 1.3, 0.4], [1.9, -1.9, 0.45]] as const).entries()) boulder(t, v3(x, s * 0.35, z), s * 1.25, s * 0.85, s, 94100 + i, { tint: GRANITE[i % 4], moss: 0.7 });
  // Heide, Ginster und zwei windschiefe Tannen
  fir(t, v3(-0.9, 0, -7.6), 3.4, 0.95, 94200); fir(t, v3(6.6, 0, -4.9), 3.0, 0.95, 94220);
  for (const [i, [x, z, s]] of ([[-6.9, -2.9, 0.75], [-5.7, 0.7, 0.55], [1.6, -2.4, 0.6], [6.0, -2.4, 0.7], [7.3, 0.4, 0.55], [-1.7, -2.0, 0.5], [4.6, -1.6, 0.55], [-7.7, 0.4, 0.5]] as const).entries()) bush(t, v3(x, -0.05, z), s, s * 0.85, 94300 + i * 40, { leaves: hi ? 280 : 0, leaf: 0.12, tones: i % 4 === 3 ? [0x8c9a4c, 0xe2bc3e, 0xf0cc4c, 0x7a8c44] : [...HEATHER, 0x7d8a58] });
  for (let i = 0; i < 130; i += hi ? 1 : 5) { const a = Math.PI + (hash01(i * 3 + 94) - 0.5) * 3.9, r = 6.6 + hash01(i * 3 + 95) * 2.0, p = pol(a, r, 0); tuft(b, t.m.parts, p.x, p.z, 0.2 + hash01(i) * 0.16, i * 7, i % 3 ? HEATHER[i % 3] : undefined); }
}

// ── Schacht und Förderturm ──────────────────────────

function buildShaft(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  b.within(frame(P), () => {
    // Wände: oben Fels und Bohlen, nach unten immer dunkler
    const ys = hi ? range(0.05, DEEP, 9) : [0.05, -2, DEEP], fade = (y: number) => lerp(0.95, 0.1, Math.pow(Math.min(1, -y / 4.6 + 0.02), 0.7));
    for (let i = 0; i < 4; i++) b.within(frame(v3(0, 0, 0), (i * Math.PI) / 2), () => {
      b.grid(t.m.stone, range(-W, W, 1), ys, (u, y) => ({ p: v3(u, y, -W), uv: [u, y], c: new THREE.Color(0x8f8a88).multiplyScalar(fade(y)) }), { flip: true });
      const n = hi ? 9 : 0;
      for (let j = 0; j < n; j++) b.block(m.wood, 0, -0.17 - j * 0.3, -W + 0.05, W * 2, 0.27, 0.07, shade(j % 2 ? WOOD : WOOD_LIGHT, i * 9 + j, 0.12).multiplyScalar(fade(-0.17 - j * 0.3)), 'x', 0.08);
      for (const y of [-0.9, -2.2]) b.block(m.wood, 0, y, -W + 0.18, W * 2, 0.2, 0.2, shade(WOOD_DARK, i, 0.06).multiplyScalar(fade(y) * 1.1), 'x', 0.1);
      // Kranz aus Schwellen und Granitplatten deckt den Rand des Lochs
      b.block(m.wood, 0, 0.14, -W - 0.13, W * 2 + 0.75, 0.28, 0.3, shade(WOOD_LIGHT, i + 3, 0.06), 'x', 0.12);
      b.quad(t.m.stone, v3(-W - 0.95, 0.03, -W), v3(W + 0.95, 0.03, -W), v3(W + 0.95, 0.03, -W - 0.95), v3(-W - 0.95, 0.03, -W - 0.95), new THREE.Color(0xb1a593));
      if (hi) for (let j = 0; j < 5; j++) stoneBlock(t, frame(v3(lerp(-W - 0.45, W + 0.45, j / 4), 0.05, -W - 0.62), (hash01(i * 5 + j) - 0.5) * 0.12), 0.84, 0.12, 0.66, shade(GRANITE[(i + j) % 4], i * 5 + j, 0.06), 94400 + i * 5 + j, { rough: 0.02, round: 0.03 });
    });
    b.quad(t.m.stone, v3(-W, DEEP, W), v3(W, DEEP, W), v3(W, DEEP, -W), v3(-W, DEEP, -W), new THREE.Color(0x15130f));
    ladder(t, x, v3(-W + 0.35, -4.4, W - 0.3), v3(-W + 0.35, 1.0, W - 0.18), X, 94450, 0.24);
    // Turm: vier schräge Beine, oben ein Rahmen, darauf Ziegeldach
    const F = W + 0.42, T = 1.25, H = 4.15;
    for (const s of [-1, 1]) for (const f of [-1, 1]) {
      log(x, v3(s * (F + 0.25), 0.02, f * F), v3(s * T, H, f * 0.95), 0.17, 0.135, WOOD_LIGHT, 94500 + s * 2 + f, 0.01);
      stoneBlock(t, frame(v3(s * (F + 0.25), 0.12, f * F)), 0.6, 0.28, 0.6, shade(GRANITE[2], s + f, 0.05), 94510 + s * 2 + f, { rough: 0.03, round: 0.05 });
      lashing(x, v3(s * T, H - 0.12, f * 0.97), X, 0.18, 94520 + s * 2 + f, 5);
    }
    for (const s of [-1, 1]) {
      const at = (k: number, f: number) => v3(s * lerp(F + 0.25, T, k), H * k, f * lerp(F, 0.95, k));
      log(x, at(0.12, -1), at(0.72, 1), 0.07, 0.065, POLE, 94530 + s, 0.01, 'both'); log(x, at(0.72, -1), at(0.12, 1), 0.07, 0.065, POLE, 94532 + s, 0.01, 'both');
      log(x, at(AXLE / H, -1).add(v3(0, -0.2, -0.25)), at(AXLE / H, 1).add(v3(0, -0.2, 0.25)), 0.12, 0.11, WOOD, 94534 + s, 0.01, 'both');
      log(x, v3(s * T, H + 0.05, -1.3), v3(s * T, H + 0.05, 1.3), 0.11, 0.1, WOOD, 94536 + s, 0.01, 'both');
    }
    for (const f of [-1, 1]) log(x, v3(-T - 0.35, H + 0.2, f * 0.95), v3(T + 0.35, H + 0.2, f * 0.95), 0.1, 0.095, WOOD, 94540 + f, 0.01, 'both');
    tileRoof(b, m, -1.85, 1.85, 0, 1.1, H + 0.28, H + 1.15, 0.34, 6, 94550, 0.25);
    for (const s of [-1, 1]) for (const p of [[v3(s * 1.7, H + 0.25, 1.05), v3(s * 1.7, H + 0.25, -1.05), v3(s * 1.7, H + 1.12, 0)]]) { for (const q of s > 0 ? p : [p[1], p[0], p[2]]) b.vertex(m.wood, q, v3(s, 0, 0), q.z, q.y, shade(BLUE, s, 0.05)); }
  });
}

/** Welle mit zwei Speichenrädern; Drehpunkt = Achse über dem Schacht. */
function buildAxle(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t;
  b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => {
    b.lathe(m.wood, [[0.001, -2.75], [0.1, -2.75], [0.12, -0.8], [0.2, -0.78], [0.2, 0.78], [0.12, 0.8], [0.1, 2.75], [0.001, 2.75]], 18, (_a, k) => shade(k > 2 && k < 5 ? WOOD_LIGHT : WOOD, k, 0.05));
    if (hi) t.coil(v3(0, 0, 0), v3(0, 1, 0), 0.2, 11, 0.032, 94600);
  });
  for (const s of [-1, 1]) {
    spokedWheel(b, m, v3(s * 2.5, 0, 0), 1.25, 0.3);
    b.within(frame(v3(s * 2.5, 0, 0), 0, 0.3 + Math.PI / 4), () => { for (const q of [0, Math.PI / 2]) b.beam(m.wood, pol(0, 1.2, 0).applyMatrix4(frame(v3(0, 0, 0), 0, q)).negate(), pol(0, 1.2, 0).applyMatrix4(frame(v3(0, 0, 0), 0, q)), 0.05, 0.05, shade(OCHRE, q, 0.05), { bevel: 0.2 }); });
    // Griffe außen am Kranz
    for (let i = 0; i < 8; i++) { const p = pol(0, 1.17, 0).applyMatrix4(frame(v3(0, 0, 0), 0, (i / 8) * TAU)); b.beam(m.wood, v3(s * 2.5, p.y, p.z), v3(s * 2.78, p.y, p.z), 0.06, 0.06, shade(WOOD_LIGHT, i), { bevel: 0.25 }); }
  }
}

// ── Platz ───────────────────────────────────────────

const SIGN = v3(-4.9, 0, 6.4), WASH = v3(4.55, 0, 3.9);
function buildYard(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  // Zinnerz: fast schwarz mit hellem Glanz, daneben tauber Granit
  oreHeap(t, m, v3(-5.0, 0, 3.6), 1.6, 1.3, 130, 95000, TIN_ORE, TIN);
  oreHeap(t, m, v3(-6.9, 0, 2.7), 0.95, 0.7, 48, 95400, TIN_ORE, TIN);
  rubble(t, v3(3.6, 0, -0.9), 1.15, 0.85, 60, 95600, GRANITE);
  // Erzwäsche: Wasserkasten, lange schräge Rinne, Absetzbecken
  b.within(frame(WASH, -0.42), () => {
    for (const z of [-2.1, -0.7, 0.7, 2.0]) for (const s of [-1, 1]) log(x, v3(s * 0.55, -0.03, z), v3(s * 0.34, lerp(1.35, 0.5, (z + 2.1) / 4.1), z), 0.075, 0.065, POLE, 95700 + z * 5 + s, 0.01, 'both');
    const q = sluice;
    b.beam(m.wood, v3(0, q(-2.3), -2.3), v3(0, q(2.3), 2.3), 0.85, 0.07, shade(WOOD_LIGHT, 3), { bevel: 0.03 });
    for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.43, q(-2.3) + 0.15, -2.3), v3(s * 0.43, q(2.3) + 0.15, 2.3), 0.07, 0.34, shade(WOOD, s), { bevel: 0.1 });
    for (let i = 0; i < (hi ? 7 : 0); i++) b.block(m.wood, 0, q(-1.8 + i * 0.6) + 0.09, -1.8 + i * 0.6, 0.78, 0.09, 0.05, shade(WOOD_DARK, i), 'x', 0.1);
    for (let i = 0; i < (hi ? 40 : 0); i++) { const z = -1.8 + Math.floor(i / 6) * 0.6 - 0.07 - hash01(i) * 0.09; b.blob(t.m.stone, v3((hash01(i + 3) - 0.5) * 0.66, q(z) + 0.1, z), 0.05, 0.035, 0.045, shade(TIN_ORE[i % 4], i, 0.12), i, 0.6, 0.12, 6, 4); }
    // oben der Wasserkasten auf Stützen, daraus fällt der Strahl
    b.within(frame(v3(0, 1.62, -2.95)), () => { trough(t, 1.7, 0.42, 95720, undefined, 0.78, false); });
    for (const s of [-1, 1]) for (const z of [-3.2, -2.7]) log(x, v3(s * 0.62, -0.03, z), v3(s * 0.55, 1.72, z), 0.08, 0.07, POLE, 95730 + s * 3 + z, 0.01, 'both');
    // unten das Becken aus Granitplatten
    const B = v3(0, 0, 3.05);
    for (const [px, z, w, ry] of [[0, 0.75, 1.9, 0], [0, -0.75, 1.9, 0], [-0.88, 0, 1.4, Math.PI / 2]] as const) stoneBlock(t, frame(v3(px, 0.2, z).add(B), ry), w, 0.44, 0.2, shade(GRANITE[2], px + z, 0.06), 95750 + px * 3 + z, { rough: 0.03, round: 0.05 });
    // rechts der Ablauf: Lücke zwischen zwei Platten mit einer Schwelle
    for (const z of [-0.48, 0.48]) stoneBlock(t, frame(v3(0.88, 0.2, z).add(B), Math.PI / 2), 0.5, 0.44, 0.2, shade(GRANITE[2], z, 0.06), 95756 + z, { rough: 0.03, round: 0.05 });
    b.block(t.m.stone, 0.88 + B.x, 0.12, B.z, 0.24, 0.24, 0.5, shade(GRANITE[1], 3, 0.05), 'x', 0.05);
    for (const [i, [px, z]] of ([[1.0, -0.6], [1.1, 0.35], [-1.05, 1.0]] as const).entries()) b.within(frame(v3(px, 0.01, z), i), () => { basket(t, 0.29, 0.34, 95770 + i, false, TIN_ORE[0], false); oreFill(t, 0.29, 0.34, 95780 + i, TIN_ORE); });
  });
  // Unterstand mit gegossenem Zinn: matt silberne Barren
  b.within(frame(v3(0.7, 0, 6.6), -0.08), () => {
    for (const s of [-1, 1]) for (const z of [-0.6, 0.6]) post(b, m, s * 1.15, z, 0, 1.95, 0.16, 95800 + s + z);
    for (const z of [-0.6, 0.6]) b.block(m.wood, 0, 2.03, z, 2.7, 0.15, 0.17, shade(WOOD, z), 'x', 0.1);
    tileRoof(b, m, -1.5, 1.5, 0, 0.7, 2.08, 2.65, 0.32, 4, 95810, 0.24);
    b.block(m.wood, 0, 0.55, 0, 1.9, 0.09, 0.75, shade(WOOD_LIGHT, 5), 'x', 0.06); for (const s of [-1, 1]) b.block(m.wood, s * 0.75, 0.26, 0, 0.12, 0.52, 0.6, shade(RED, s), 'y', 0.1);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) bar(t, m, frame(v3(-0.35, 0.6 + j * 0.115, (i - (3 - j) / 2) * 0.17)), 0.62, 0.11, 0.15, TIN, 95820 + j * 5 + i);
    for (let i = 0; i < 3; i++) b.blob(m.bronze, v3(0.35 + i * 0.22, 0.65, 0.12 - (i % 2) * 0.22), 0.11, 0.05, 0.11, shade(TIN, i, 0.06), i, 0.9, 0.02, 10, 6);
    pot(x, 'jug', 'wave', v3(1.6, 0.01, 0.2), 0.5, 95830, { handles: 1 });
  });
  for (const s of [0, 1]) log(x, v3(-3.3 + s * 1.05, -0.05, 4.75), v3(-3.3 + s * 1.05, 1.05, 4.75), 0.06, 0.05, POLE, 95840 + s, 0.01);
  log(x, v3(-3.5, 0.95, 4.75), v3(-2.05, 0.95, 4.75), 0.05, 0.045, POLE, 95843, 0.01, 'both');
  for (let i = 0; i < 4; i++) bronzePick(t, m, v3(-3.2 + i * 0.27, 0.02, 5.15), v3(-3.18 + i * 0.27, 1.02, 4.82), v3(0.3, 0, 1), 95850 + i);
  seat(t, v3(-2.6, 0, 6.7), 0.3, 1.1, 0.18, 95860); ropeCoil(t, v3(2.3, 0.02, 2.5), 0.3, 5, 95870);
  chips(t, 130, (i) => { const a = hash01(i + 961) * TAU, r = Math.sqrt(hash01(i + 962)) * 2.6; return v3(-4.6 + Math.sin(a) * r, 0.01, 4.0 + Math.cos(a) * r); }, 95880, 0.055, [...TIN_ORE, GRANITE[0]]);
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(3.3), 0.085, 0.062, SPLIT, 95890, 0.01);
  log(x, SIGN.clone().add(v3(-0.55, 3.05, 0.1)), SIGN.clone().add(v3(0.55, 3.05, 0.1)), 0.035, 0.03, POLE, 95891, 0.01, 'both');
  for (let i = 0; i < 6; i++) t.pebble(pol(i * 1.05, 0.22, 0.06).add(SIGN), 0.16, 0.12, 0.14, 95895 + i);
}

// ── Wasser ──────────────────────────────────────────

/** Höhe des Rinnenbodens entlang der Rinne. */
const sluice = (z: number) => lerp(1.42, 0.55, (z + 2.3) / 4.6);
const washed = (p: V) => p.applyMatrix4(frame(WASH, -0.42));
/** Quellrinne vom Fels zum Wasserkasten; Ablaufgraben vom Becken zum Tümpel. */
const SPRING = [v3(6.45, 2.42, -0.35), washed(v3(0.25, 2.16, -3.05))];
const DITCH = [washed(v3(1.02, 0.07, 3.05)), v3(4.75, 0.06, 7.0), v3(5.45, 0.055, 6.45), v3(6.0, 0.05, 5.7), v3(6.35, 0.045, 5.0), v3(6.5, 0.04, 4.5)], SUMP = v3(6.6, 0, 4.15);
const smooth = (p: V[], n: number) => new THREE.CatmullRomCurve3(p).getPoints(n);

/** Feste Teile des Wasserlaufs: Quellrinne aus Holz, Steine am Graben, Tümpel mit Schilf. */
function buildWatercourse(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, [p, q] = SPRING, side = v3(q.z - p.z, 0, p.x - q.x).normalize();
  b.beam(m.wood, p, q, 0.34, 0.06, shade(WOOD_LIGHT, 7), { bevel: 0.05 });
  for (const s of [-1, 1]) b.beam(m.wood, p.clone().addScaledVector(side, s * 0.17).add(v3(0, 0.08, 0)), q.clone().addScaledVector(side, s * 0.17).add(v3(0, 0.08, 0)), 0.06, 0.2, shade(WOOD, s), { bevel: 0.1 });
  const c = p.clone().lerp(q, 0.55); for (const s of [-1, 1]) log(x, c.clone().addScaledVector(side, s * 0.42).setY(-0.03), c.clone().addScaledVector(side, s * 0.16).add(v3(0, 0.12, 0)), 0.065, 0.055, POLE, 96100 + s, 0.01);
  const way = smooth(DITCH, hi ? 26 : 9), n = way.length - 1;
  b.grid(m.parts.mound, range(-1, 1, hi ? 6 : 2), range(0, n, n), (u, i) => { const e = way[i], d = way[Math.min(n, i + 1)].clone().sub(way[Math.max(0, i - 1)]).setY(0).normalize(), k = Math.abs(u); return { p: v3(e.x - d.z * u * 0.42, k > 0.9 ? -0.02 : 0.03 + 0.07 * smoothstep(k, 0.25, 0.65), e.z + d.x * u * 0.42), uv: [u, i * 0.3], c: new THREE.Color(0xa58a68) }; }, { flip: true });
  way.forEach((e, i) => { const d = way[Math.min(n, i + 1)].clone().sub(way[Math.max(0, i - 1)]).setY(0).normalize(); for (const s of [-1, 1]) { const r = 0.09 + hash01(i * 3 + s + 961) * 0.06; if (i % 2 || hi) b.blob(m.stone, v3(e.x - d.z * s * 0.27, 0.07, e.z + d.x * s * 0.27), r * 1.3, r * 0.8, r, shade(GRANITE[(i + s + 4) % 4], i * 2 + s, 0.08), i, 0.8, 0.1, 8, 5); } });
  for (let i = 0; i < (hi ? 15 : 6); i++) { const a = (i / (hi ? 15 : 6)) * TAU, r = 0.12 + hash01(i + 963) * 0.1; if (Math.cos(a) < 0.75) b.blob(m.stone, v3(SUMP.x + Math.sin(a) * 0.86, r * 0.45, SUMP.z + Math.cos(a) * 0.72), r * 1.3, r * 0.85, r, shade(GRANITE[i % 4], i, 0.08), i, 0.8, 0.1, 9, 6); }
  b.grid(m.parts.mound, range(0, TAU, hi ? 24 : 9), [0.001, 1, 1.2], (a, k) => ({ p: v3(SUMP.x + Math.sin(a) * 0.82 * k, k > 1.1 ? -0.02 : 0.03, SUMP.z + Math.cos(a) * 0.68 * k), uv: [a, k], c: new THREE.Color(0x8b7458) }), { closed: true, flip: true });
  reeds(t, 26, (i) => (i % 3 === 0 ? v3(SUMP.x + 0.55 + hash01(i + 965) * 0.3, 0.02, SUMP.z - 0.35 + hash01(i + 966) * 0.6) : v3(SUMP.x - 0.4 + hash01(i + 965) * 0.8, 0.02, SUMP.z - 0.72 + hash01(i + 966) * 0.2)), 0.95, 96150);
}

/** Das Wasser selbst: von der Quelle durch Kasten, Rinne und Becken bis in den Tümpel, dazu heller Sand, den es mitnimmt. */
function runWater(g: THREE.Group, anims: Anim[]) {
  const fast = waterMaterial(anims, 1.5), slow = waterMaterial(anims, 0.35, 0x6f98a6), up = (p: V, y: number) => p.clone().add(v3(0, y, 0));
  g.add(ribbon([up(SPRING[0], 0.07), up(SPRING[1], 0.07), up(SPRING[1], -0.1).add(v3(-0.03, 0, 0.06))], 0.27, fast));
  // Kasten: Wasser zieht zur Kante und fällt in die Rinne; über jeder Querleiste ein kleiner Buckel
  const tank = v3(0, 1.99, 0), bed: V[] = [v3(0, 2.05, -2.62), v3(0, 2.07, -2.5), v3(0, 1.98, -2.36), v3(0, 1.75, -2.27), v3(0, sluice(-2.2) + 0.1, -2.2)];
  for (let i = 0; i <= 60; i++) { const z = lerp(-2.12, 2.3, i / 60), near = ((z + 1.8 + 6) % 0.6) - 0.02; bed.push(v3(0, sluice(z) + 0.1 + 0.055 * Math.exp(-Math.pow((near > 0.3 ? near - 0.6 : near) / 0.09, 2)), z)); }
  bed.push(v3(0, sluice(2.3) + 0.03, 2.38), v3(0, 0.5, 2.44), v3(0, 0.31, 2.47));
  const wash = new THREE.Group();
  wash.position.copy(WASH); wash.rotation.y = -0.42;
  live(wash);
  wash.add(ribbon([v3(0, tank.y + 0.02, -3.22), v3(0, tank.y + 0.03, -2.9), v3(0, 2.05, -2.62)], (k) => lerp(1.46, 0.62, k * k), slow), ribbon(bed, (k) => (k < 0.055 ? 0.6 : 0.77), fast));
  wash.add(ribbon([v3(-0.8, 0.3, 3.05), v3(0.3, 0.3, 3.05), v3(0.76, 0.3, 3.05)], (k) => (k < 0.9 ? 1.36 : 0.5), slow), ribbon([v3(0.72, 0.305, 3.05), v3(0.98, 0.29, 3.05), v3(1.03, 0.2, 3.05), v3(1.05, 0.07, 3.05)], 0.4, fast));
  g.add(wash);
  g.add(ribbon(smooth(DITCH, 26).map((p) => up(p, 0.02)), (k) => 0.36 + 0.1 * k, fast));
  const pond = sheet(range(0, TAU, 20).slice(1).map((a): [number, number] => [Math.sin(a) * 0.8, Math.cos(a) * 0.66]), slow);
  pond.position.set(SUMP.x, 0.055, SUMP.z);
  g.add(pond);
  slide(wash, anims, bed.slice(4).map((p) => p.clone().add(v3(0, 0.01, 0))), { n: 26, size: 0.036, tones: [0xe8dcc0, 0xd2c2a2, 0x4a4048], time: 3.6, loads: 6, width: 0.7, seed: 967 });
}

/** Lage des Förderkorbs: 0 = oben am Kranz, 1 = tief im Schacht. */
const lift = (t: number) => 0.5 - 0.5 * Math.cos(t * 0.42);
const TRAVEL = 4.2;
const TORCHES = [v3(-2.75, 0, 3.7), v3(2.2, 0, 3.9)];
const S: BronzeYard = {
  key: 'zinnmine-1', distance: 66, flags: [], flames: TORCHES.map((p) => ({ at: p.clone().setY(TORCH_H), size: 1 })),
  fill: (t, m, x) => {
    yard(t, R, rim, (px, z, c) => { c.lerp(new THREE.Color(0xb3a99a), 0.45 * spot(px, z, P.x, P.z, 5)).lerp(new THREE.Color(0x857870), 0.45 * spot(px, z, -4.8, 3.9, 3)); }, 0.75,
      (px, z) => smoothstep(Math.max(Math.abs(px - P.x), Math.abs(z - P.z)), W + 0.2, W + 0.5) * (0.25 + 0.75 * smoothstep(z, -3, 0.5)) * (1 + 0.8 * spot(px, z, P.x, P.z + 2, 5)));
    buildTors(t);
    buildShaft(t, m, x);
    buildYard(t, m, x);
    buildWatercourse(t, x);
    TORCHES.forEach((p, i) => torch(t, p, 95990 + i * 5));
    dressYard(t, R, rim, 130, 120, (px, z) => z > 0 && Math.hypot(px - P.x, z - P.z) > 3.3 && Math.hypot(px, z) < R - 0.1 && Math.hypot(px - SUMP.x, z - SUMP.z) > 1.1);
  },
  moving: [
    { name: 'banner', at: SIGN.clone().add(v3(0, 3.02, 0.16)), build: (t) => banner(t, 0.95, 1.4, { ground: 0x3f6f96, motif: 'pick', ink: PAINT_WHITE, trim: 0xc9d2d8 }, 95900), move: (o, t) => { o.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0); } },
    { name: 'welle', at: P.clone().setY(AXLE), build: buildAxle, move: (o, t) => { o.rotation.x = -(lift(t) * TRAVEL) / 0.23; } },
    {
      // Seil: von der Welle bis zum Korb, wird gestreckt
      name: 'seil', at: P.clone().add(v3(0, AXLE, 0.22)), build: (t) => rope(t, v3(0, 0, 0), v3(0, -1, 0), 0, 0.032, 95910), move: (o, t) => { o.scale.y = 1.0 + lift(t) * TRAVEL; },
    },
    {
      name: 'korb', at: P.clone().add(v3(0, AXLE, 0.22)),
      build: (t) => {
        for (const s of [-1, 1]) for (const f of [-1, 1]) rope(t, v3(0, -1.0, 0), v3(s * 0.28, -1.62, f * 0.28), 0, 0.02, 95920 + s + f);
        t.b.within(frame(v3(0, -2.12, 0)), () => { basket(t, 0.42, 0.5, 95930, false, TIN_ORE[0]); oreFill(t, 0.42, 0.5, 95931, TIN_ORE); });
      },
      move: (o, t) => { o.position.y = -lift(t) * TRAVEL; o.rotation.y = 0.25 * Math.sin(t * 0.5); },
    },
  ],
};

export const zinnmineModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, S);
/** Zinnmine fürs Spiel; dazu fließendes Wasser; das Gelände bekommt über dem Schacht ein echtes Loch. */
export function buildZinnmine(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildBronzeYard(kit, daylight, anims, S), hole = landHole(P, W * 1.42);
  live(hole);
  g.add(hole);
  runWater(g, anims);
  return g;
}
