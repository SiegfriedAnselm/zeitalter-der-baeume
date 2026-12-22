// Kupfermine (Epoche 3, r_copper): ein rostroter Felsrücken, durch den grüne Malachitadern laufen. Vorn führt ein Stollen mit schweren
// Türstöcken in den Berg, davor läuft ein Schlitten auf Bohlen. Oben auf dem Sims ist ein zweites Loch, aus dem das Erz über eine Rutsche
// auf den grünen Haufen fällt. Rechts wird der Fels mit Feuer mürbe gemacht, links sammelt sich türkises Grubenwasser. Vorn der Klaubeplatz
// mit Ziegeldach und ein Karren voll Erz. Alles in Metern (Fußabdruck 9 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { OCHRE, post, tileRoof, WOOD, WOOD_DARK, WOOD_LIGHT, type BronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { addSoftSmoke } from './effekte';
import { bronzePick, COPPER, crag, MALACHITE, mineFrame, noise3, oreFill, oreHeap, oxhide, RUST_ROCK, spot, tunnel } from './erz';
import { chips, ladder, maul, rope, rubble, stoneBlock } from './fels';
import { log, POLE, pot, SPLIT, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { slide } from './fliessen';
import { banner, SUN, torch, TORCH_H } from './krieger';
import { sled } from './lager';
import { still } from './landbau';
import { bush, fir, LEAF } from './natur';
import { frame, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { basket, boulder, dressYard, fireEffects, firewood, seat, yard, type UrzeitBuilder } from './urzeit';
import { discWheel } from './weide';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

const R = 8.9;
const rim = (a: number) => 8.35 + 0.2 * Math.sin(a * 4 + 1) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 901) - 0.5) * 0.7;
const Z = v3(0, 0, 1);

// ── Berg ────────────────────────────────────────────

const C = v3(0, 0, -3.35);
/** Stollen: Mitte, halbe Weite, Höhe, vorderer Rand. */
const ADIT = { x: -0.9, w: 0.95, h: 2.15, z: 1.75 };
/** Umriss von außen nach innen: Anteil am Radius, Höhe. Steile Wände, dazwischen Simse. */
const PROFILE: Array<[number, number]> = [[1, -0.05], [0.95, 1.2], [0.9, 2.5], [0.87, 3.15], [0.72, 3.4], [0.67, 4.6], [0.62, 5.5], [0.5, 5.75], [0.42, 6.9], [0.3, 7.5], [0.14, 7.85], [0.001, 7.95]];
const TOP = PROFILE.length - 1;
/** Fels in Richtung `a`, Stelle `v` im Umriss (0 = Fuß, TOP = Gipfel). */
function rock(a: number, v: number): V {
  const i = Math.min(TOP - 1, Math.floor(v)), f = v - i, k = lerp(PROFILE[i][0], PROFILE[i + 1][0], f), y = lerp(PROFILE[i][1], PROFILE[i + 1][1], f);
  const s = Math.sin(a), c = Math.cos(a), base = 1 / Math.pow(Math.pow(Math.abs(s) / 7.0, 2.4) + Math.pow(Math.abs(c) / (c > 0 ? 4.6 : 4.9), 2.4), 1 / 2.4);
  const buttress = 1 + 0.05 * Math.sin(a * 3 + 0.8) + 0.045 * Math.sin(a * 7 + 2 + v * 0.3), p = pol(a, base * k * buttress, 0).add(C);
  // links hoch, nach rechts fällt der Rücken in Stufen ab; die Schichten liegen schräg
  const h = 0.6 + 0.44 * smoothstep(-p.x, -4.2, 1.6) - 0.1 * smoothstep(-p.x, 3, 6), q = v3(p.x, y * h, p.z);
  const n = noise3(q, 0.75, 902) - 0.5, e = noise3(q, 2.1, 905) - 0.5, on = smoothstep(v, 0, 0.6);
  q.addScaledVector(pol(a, 1, 0), (n * 2.6 + e * 1.15) * on * (0.35 + 0.65 * k)).add(v3(0, (e * 0.5 + 0.12 * p.x * (y / 8)) * on * smoothstep(v, 0.5, 3), 0));
  const flat = Math.hypot(q.x, q.z);
  if (flat > R - 0.15) q.multiply(v3((R - 0.15) / flat, 1, (R - 0.15) / flat));
  return q;
}
const TONES = RUST_ROCK.map((c) => new THREE.Color(c)), GREEN = MALACHITE.map((c) => new THREE.Color(c)), GRASS = [new THREE.Color(0x7d9a48), new THREE.Color(0x98ac54)];
/** Nähe zu einer Malachitader, 0…1: schmale, schräge Bänder, die dem Rauschen folgen. */
const vein = (p: V) => {
  const w = noise3(p, 0.45, 907) * 5.5, d = p.y * 0.62 - p.x * 0.42 + p.z * 0.2 + w, k = Math.abs(((d / 1.9) % 1) - 0.5) * 2;
  return (1 - smoothstep(k, 0.06, 0.26)) * smoothstep(noise3(p, 0.6, 911), 0.4, 0.53);
};
function rockColor(p: V, up: number, mid: V): THREE.Color {
  const s = p.y * 1.25 - p.x * 0.2 + noise3(p, 0.7, 914) * 2.2, i = Math.floor(s), c = TONES[((i % 4) + 4) % 4].clone().lerp(TONES[(((i + 1) % 4) + 4) % 4], smoothstep(s - i, 0.7, 1));
  c.multiplyScalar(0.9 + 0.3 * hash01(Math.round(mid.x * 31) + Math.round(mid.y * 17) * 7 + Math.round(mid.z * 23) * 3)).lerp(new THREE.Color(0xe9b184), 0.35 * smoothstep(up, 0.2, 0.8));
  const g = vein(p);
  if (g > 0) c.lerp(GREEN[1].clone().lerp(GREEN[2], smoothstep(noise3(p, 1.7, 917), 0.38, 0.62)), g * 0.9);
  // auf den Simsen wächst Gras
  const grass = smoothstep(up, 0.72, 0.9) * smoothstep(p.y, 1.8, 3) * smoothstep(noise3(p, 0.8, 920), 0.42, 0.55);
  return c.lerp(GRASS[Math.floor(hash01(Math.round(mid.x * 9) + Math.round(mid.z * 9)) * 2)], grass * 0.9);
}

function buildHill(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  crag(t, range(0, TAU, hi ? 150 : 40), range(0, TOP, hi ? TOP * 4 : TOP), rock, {
    closed: true, sharp: hi ? 0.85 : 0.5, color: rockColor,
    skip: (p) => Math.abs(p.x - ADIT.x) < ADIT.w + (hi ? 0.12 : 0.3) && p.y < ADIT.h + 0.25 && p.z > 0,
  });
  // Bruchblöcke vor der Wand, zwei mit dicken Malachitkrusten
  for (const [i, [a, r, s, y]] of ([[0.62, 4.9, 0.85, 0.3], [0.95, 5.9, 0.7, 0.2], [-0.72, 5.0, 0.95, 0.35], [-1.05, 6.6, 0.75, 0.25], [1.35, 6.9, 0.6, 0.2], [-0.5, 5.35, 0.5, 0.15]] as const).entries()) {
    const p = pol(a, r, y).add(C), g = i % 2 === 0;
    stoneBlock(t, frame(p, i * 1.3, 0.25 - (i % 3) * 0.2, 0.2 * ((i % 3) - 1)), s * 1.5, s * 1.1, s * 1.2, shade(RUST_ROCK[i % 4], i, 0.08), 90000 + i, { rough: 0.16, round: 0.08, cell: 0.24, paint: (q, c) => { const k = noise3(q.clone().addScalar(i * 3), 1.6, 922); if (g ? k > 0.5 : k > 0.6) c.lerp(GREEN[i % 5], 0.85 * smoothstep(k, g ? 0.5 : 0.6, g ? 0.56 : 0.66)); } });
  }
  for (const [a, r, h] of [[0.72, 4.75, 0.5], [-0.62, 5.0, 0.45], [1.15, 6.6, 0.4]] as const) rubble(t, pol(a, r, 0).add(C), 1.1, h, 34, 90050 + Math.round(a * 40), [...RUST_ROCK, MALACHITE[0]]);
  // Grün auf dem Rücken
  fir(t, rock(2.75, 4.4).add(v3(0, -0.15, 0)), 3.6, 1.15, 90100); fir(t, rock(-2.45, 4.3).add(v3(0, -0.15, 0)), 4.2, 1.3, 90120); fir(t, rock(1.75, 4.2).add(v3(0, -0.15, 0)), 2.9, 0.95, 90140);
  for (const [i, [a, v, s]] of ([[-1.35, 4.2, 0.6], [0.95, 4.1, 0.5], [2.2, 7.1, 0.55], [-2.9, 7.1, 0.6], [-0.35, 7.05, 0.45], [3.0, 4.2, 0.6]] as const).entries()) bush(t, rock(a, v).add(v3(0, -0.12, 0)), s, s * 1.15, 90200 + i * 40, { leaves: hi ? 260 : 0, tones: i % 2 ? [0xc08a3e, 0xa9a848, 0xd2a24c] : LEAF });
  for (let i = 0; i < 90; i += hi ? 1 : 6) { const a = hash01(i * 3 + 91) * TAU, p = rock(a, (i % 2 ? 4 : 7) + (hash01(i * 3 + 92) - 0.5) * 0.7); b.within(frame(v3(0, p.y - 0.04, 0)), () => tuft(b, t.m.parts, p.x, p.z, 0.22 + hash01(i) * 0.16, i * 7, i % 9 === 0 ? 0xf2c33e : undefined)); }
  buildAdit(t, m, x);
}

// ── Stollen ─────────────────────────────────────────

function buildAdit(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t, A = ADIT, W = A.w + 0.42;
  b.within(frame(v3(A.x, 0, 0)), () => {
    tunnel(t, A.w + 0.12, A.h + 0.12, A.z - 0.25, -3.2, 0xa9674a, x, 90300);
    // Vorbau: drei schwere Türstöcke, Bohlen als Decke und Wände, darüber ein kleines Ziegeldach
    for (const [i, z] of [A.z - 0.75, A.z + 0.05, A.z + 0.85].entries()) mineFrame(t, x, v3(0, 0, z), A.w, A.h, 90330 + i * 5, 0.16);
    for (const s of [-1, 1]) for (let i = 0; i < (hi ? 8 : 2); i++) { const h = A.h / (hi ? 8 : 2); b.block(m.wood, s * (A.w + 0.3), (i + 0.5) * h, A.z, 0.08, h - 0.015, 1.9, shade(i % 3 ? WOOD : WOOD_LIGHT, i + s * 9, 0.12), 'z', 0.1); }
    const D = v3(0, A.h + 0.36, A.z + 0.1);
    b.within(frame(D, Math.PI / 2), () => { b.within(frame(v3(0, 0, 0)), () => tileRoof(b, m, -1.35, 1.1, 0, W, 0, 0.72, 0.3, 5, 90340, 0.24)); });
    // Giebel mit dem Zeichen der Mine: Barren aus blankem Kupfer
    for (const f of [0]) b.grid(m.plaster, range(-1, 1, 4), [0, 1], (u, k) => ({ p: v3(u * W, D.y + f + k * 0.72 * (1 - Math.abs(u)), D.z + 1.02), uv: [u * 0.5, k * 0.3], c: new THREE.Color(0xf6dfb6) }));
    b.within(frame(v3(0, A.h + 0.18, D.z + 0.98), 0, Math.PI / 2), () => { oxhide(t, m, frame(v3(0, 0.1, -0.44)), 0.42, 0.46, 0.07, COPPER, 90350); });
    b.block(m.wood, 0, A.h + 0.36, D.z + 0.98, W * 2 + 0.3, 0.16, 0.16, shade(0xb8482f, 3, 0.05), 'x', 0.1);
  });
  // Bohlenweg mit zwei Laufschienen
  for (let i = 0; i < (hi ? 15 : 7); i++) { const z = lerp(-1.4, 7.0, i / (hi ? 14 : 6)); log(x, v3(A.x - 0.72, 0.05, z), v3(A.x + 0.72, 0.05, z), 0.07, 0.065, i % 3 ? POLE : SPLIT, 90360 + i, 0.008, 'both'); }
  for (const s of [-1, 1]) b.beam(m.wood, v3(A.x + s * 0.36, 0.13, -1.6), v3(A.x + s * 0.36, 0.13, 7.1), 0.13, 0.07, shade(WOOD_LIGHT, s, 0.05));
  // Oberes Loch auf dem Sims samt Rutsche und Leiter
  const L = LEDGE;
  b.within(frame(L.at, L.ry), () => {
    b.quad(t.m.stone, v3(-0.62, 0, 0.3), v3(0.62, 0, 0.3), v3(0.62, 1.4, 0.3), v3(-0.62, 1.4, 0.3), new THREE.Color(0x1c100c));
    mineFrame(t, x, v3(0, 0, 0.44), 0.55, 1.4, 90400, 0.12);
    for (const [px, h, w] of [[-0.75, 2.0, 1.5], [0.75, 1.75, 1.5], [0, 2.35, 1.3]] as const) stoneBlock(t, frame(v3(px, h / 2 - 0.2, -0.95), px * 0.2, 0.12), w, h, 1.7, shade(RUST_ROCK[px ? 0 : 2], px, 0.05), 90404 + px, { rough: 0.2, round: 0.16, cell: 0.26 });
    for (let i = 0; i < 5; i++) b.block(m.wood, 0, 0.02, 0.35 + i * 0.27, 1.9, 0.07, 0.25, shade(WOOD_LIGHT, i, 0.12), 'x', 0.1);
    for (const s of [-1, 1]) log(x, v3(s * 0.85, -1.5, 1.25), v3(s * 0.85, 0.85, 1.55), 0.07, 0.06, POLE, 90410 + s, 0.01);
    b.within(frame(v3(-0.72, 0.05, 0.85)), () => { basket(t, 0.24, 0.3, 90420, false, MALACHITE[0], false); oreFill(t, 0.24, 0.3, 90421, MALACHITE); });
  });
  const { p, q } = CHUTE, d = q.clone().sub(p), len = d.length(), slope = Math.asin(-d.y / len);
  b.within(frame(p, Math.atan2(d.x, d.z), slope), () => {
    b.block(m.wood, 0, 0, len / 2, 0.62, 0.06, len, shade(WOOD_LIGHT, 4), 'z', 0.05);
    for (const s of [-1, 1]) b.block(m.wood, s * 0.33, 0.13, len / 2, 0.06, 0.32, len, shade(WOOD, s), 'z', 0.1);
  });
  for (const k of [0.38, 0.78]) { const c = p.clone().lerp(q, k), side = v3(d.z, 0, -d.x).normalize(); for (const s of [-1, 1]) log(x, c.clone().addScaledVector(side, s * 0.62).setY(-0.05), c.clone().addScaledVector(side, s * 0.3).add(v3(0, 0.3, 0)), 0.075, 0.062, POLE, 90440 + s + k * 9, 0.01); log(x, c.clone().addScaledVector(side, -0.55).add(v3(0, -0.12, 0)), c.clone().addScaledVector(side, 0.55).add(v3(0, -0.12, 0)), 0.06, 0.055, POLE, 90446 + k * 9, 0.01, 'both'); }
  ladder(t, x, v3(1.05, 0, 2.55), L.at.clone().add(v3(-0.95, 0.75, 1.1)), v3(1, 0, 0.1), 90450);
}

const HEAP = v3(4.6, 0, 3.6);
/** Oberes Loch: auf dem Sims über dem Erzhaufen. */
const LEDGE = (() => { const at = v3(2.0, 2.55, -0.1), ry = 0.35; return { at, ry, top: at.clone().add(pol(ry, 1.55, 0.12)).add(v3(0.3, 0, 0)) }; })();

/** Rutsche: oben am Sims, unten über dem Haufen. */
const CHUTE = { p: LEDGE.top, q: HEAP.clone().add(v3(-0.35, 1.45, -0.55)) };
/** Weg eines Brockens: aus dem Loch über die Bohlen, die Rutsche hinunter und auf dem Haufen bis zum Fuß. */
const ORE_WAY = [LEDGE.at.clone().add(pol(LEDGE.ry, 0.35, 0.08)), CHUTE.p.clone().add(v3(0, 0.03, 0)), CHUTE.q.clone().add(v3(0, 0.03, 0)), HEAP.clone().add(v3(-0.12, 1.36, -0.2)), HEAP.clone().add(v3(0.15, 1.18, 0.5)), HEAP.clone().add(v3(0.35, 0.62, 1.05)), HEAP.clone().add(v3(0.45, 0.06, 1.65))];

// ── Platz ───────────────────────────────────────────

const FIRE = v3(-3.9, 0, 1.75), POND = v3(-5.6, 0, 4.0), SIGN = v3(1.55, 0, 5.9);
function buildYard(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  oreHeap(t, m, HEAP, 1.75, 1.45, 150, 90500, MALACHITE, COPPER);
  oreHeap(t, m, v3(6.75, 0, 2.2), 0.95, 0.7, 50, 90900, MALACHITE, COPPER);
  rubble(t, v3(-7.1, 0, 1.4), 1.0, 0.75, 46, 91000, RUST_ROCK);
  // Feuersetzen: Holzstoß an der Wand, der Fels darüber ist schwarz
  b.grid(t.m.stone, range(-1, 1, hi ? 12 : 4), range(0, 1, hi ? 6 : 2), (u, k) => ({ p: v3(FIRE.x + u * (0.95 - k * 0.3), 0.06 + 0.1 * (1 - k), FIRE.z + 0.55 - k * 1.1), uv: [u, k], c: new THREE.Color(0x6a5a52).lerp(new THREE.Color(0xc9beb2), 0.5 * soft(u * 6 + 30, k * 6 + 30, 925)) }));
  for (let i = 0; i < 9; i++) { const u = (i - 4) * 0.2; log(x, v3(FIRE.x + u * 1.2, 0.1, FIRE.z + 0.45), v3(FIRE.x + u * 0.7, 1.0 + hash01(i) * 0.3, FIRE.z - 0.45), 0.075, 0.05, i % 2 ? 0x6e5848 : 0x8a6a50, 91100 + i, 0.02); }
  firewood(t, v3(-2.55, 0, 3.05), 0.25, 5, 4, 0.9, 91120);
  // Grubenwasser: türkis vom Kupfer, mit grünem Rand; eine Rinne führt es aus dem Stollen
  b.grid(t.m.stone, range(0, TAU, hi ? 40 : 12), [0.8, 1, 1.12, 1.3], (a, k) => { const w = 1 + 0.1 * Math.sin(a * 3) + 0.05 * Math.sin(a * 5 + 1), i = k < 0.9 ? 0.0 : k < 1.05 ? 0.09 : k < 1.2 ? 0.12 : 0.005; return { p: v3(POND.x + Math.sin(a) * 1.5 * k * w, i, POND.z + Math.cos(a) * 1.15 * k * w), uv: [a, k], c: new THREE.Color(k < 1.05 ? 0x7cc4a4 : 0xb58a62) }; }, { closed: true, flip: true });
  b.grid(still(t), range(0, TAU, hi ? 40 : 12), [0.001, 0.6, 1.02], (a, k) => { const w = 1 + 0.1 * Math.sin(a * 3) + 0.05 * Math.sin(a * 5 + 1); return { p: v3(POND.x + Math.sin(a) * 1.5 * k * w, 0.062, POND.z + Math.cos(a) * 1.15 * k * w), uv: [a, k], c: new THREE.Color(k > 0.9 ? 0x7fdcc0 : 0x3f9f92) }; }, { closed: true, flip: true });
  for (let i = 0; i < (hi ? 17 : 6); i++) { const a = (i / (hi ? 17 : 6)) * TAU, w = 1 + 0.1 * Math.sin(a * 3) + 0.05 * Math.sin(a * 5 + 1), s = 0.15 + hash01(i + 94) * 0.12; b.blob(t.m.stone, v3(POND.x + Math.sin(a) * 1.72 * w, s * 0.4, POND.z + Math.cos(a) * 1.36 * w), s * 1.3, s * 0.8, s, shade(i % 3 ? RUST_ROCK[i % 4] : MALACHITE[2], i, 0.1), i, 0.7, 0.1, 9, 6); }
  // Karren mit Erz
  b.within(frame(v3(3.35, 0, 6.75), 0.95), () => {
    for (const s of [-1, 1]) discWheel(t, m, v3(s * 0.72, 0.52, 0), 0.52, s);
    b.block(m.wood, 0, 0.52, 0, 1.5, 0.1, 0.1, shade(WOOD_DARK, 1), 'x', 0.1); b.block(m.wood, 0, 0.72, 0, 1.1, 0.1, 1.7, shade(WOOD_LIGHT, 2), 'z', 0.06);
    for (const s of [-1, 1]) { b.beam(m.wood, v3(s * 0.55, 0.74, 0), v3(s * 0.68, 1.22, 0), 1.7, 0.06, shade(0xb8482f, s, 0.05), { up: v3(1, 0, 0), bevel: 0.03 }); b.beam(m.wood, v3(0, 0.74, s * 0.84), v3(0, 1.2, s * 0.92), 1.2, 0.06, shade(OCHRE, s, 0.05), { up: Z, bevel: 0.03 }); }
    b.beam(m.wood, v3(0, 0.62, 0.8), v3(0, 0.2, 2.5), 0.1, 0.12, shade(WOOD, 3));
    oreHeap(t, m, v3(0, 0.82, 0), 0.62, 0.62, 44, 91200, MALACHITE, COPPER);
  });
  // Klaubeplatz: Ziegeldach auf roten Pfosten, Tisch mit Erz, Körbe
  b.within(frame(v3(-3.9, 0, 6.35), 0.5), () => {
    for (const s of [-1, 1]) for (const z of [-0.75, 0.75]) post(b, m, s * 1.35, z, 0, 2.15, 0.17, 91300 + s + z);
    for (const z of [-0.75, 0.75]) b.block(m.wood, 0, 2.24, z, 3.1, 0.16, 0.18, shade(WOOD, z), 'x', 0.1);
    tileRoof(b, m, -1.7, 1.7, 0, 0.85, 2.3, 2.95, 0.34, 5, 91310, 0.24);
    b.block(m.wood, 0, 0.78, 0, 2.2, 0.09, 0.8, shade(WOOD_LIGHT, 5), 'x', 0.06); for (const s of [-1, 1]) b.block(m.wood, s * 0.9, 0.38, 0, 0.12, 0.74, 0.6, shade(WOOD, s), 'y', 0.1);
    for (let i = 0; i < (hi ? 22 : 4); i++) b.blob(t.m.stone, v3(-0.85 + (i % 8) * 0.12, 0.87 + (i % 3) * 0.03, -0.22 + Math.floor(i / 8) * 0.2), 0.08, 0.06, 0.07, shade(MALACHITE[i % 5], i, 0.12), i, 0.55, 0.12, 7, 4);
    maul(t, v3(0.35, 0.86, 0.2), v3(0.75, 0.9, -0.1), v3(0.3, 0, 1), 0.12, 91320);
    for (const [i, [px, z]] of ([[-1.0, 1.15], [-0.35, 1.25], [0.95, 1.1]] as const).entries()) b.within(frame(v3(px, 0.01, z), i), () => { basket(t, 0.3, 0.36, 91330 + i, false, i === 1 ? COPPER : MALACHITE[0], false); oreFill(t, 0.3, 0.36, 91340 + i, i === 1 ? [0x9c5a44, COPPER, RUST_ROCK[2]] : MALACHITE); });
    pot(x, 'amphora', 'band', v3(1.75, 0.01, 0.1), 0.72, 91350, { handles: 2 });
  });
  seat(t, v3(-1.95, 0, 7.4), 0.25, 1.1, 0.18, 91360);
  // Hacken und Hämmer lehnen am Gestell neben dem Stollen
  for (const s of [0, 1]) log(x, v3(0.95 + s * 1.0, -0.05, 3.55), v3(0.95 + s * 1.0, 1.05, 3.55), 0.06, 0.05, POLE, 91400 + s, 0.01);
  log(x, v3(0.75, 0.95, 3.55), v3(2.15, 0.95, 3.55), 0.05, 0.045, POLE, 91403, 0.01, 'both');
  for (let i = 0; i < 4; i++) bronzePick(t, m, v3(1.05 + i * 0.27, 0.02, 3.95), v3(1.07 + i * 0.27, 1.02, 3.62), v3(0.25, 0, 1), 91410 + i);
  chips(t, 170, (i) => { const a = hash01(i + 951) * TAU, r = Math.sqrt(hash01(i + 952)) * 2.6; return v3(3.6 + Math.sin(a) * r, 0.01, 4.4 + Math.cos(a) * r); }, 91420, 0.055, [...MALACHITE, RUST_ROCK[0]]);
  boulder(t, v3(7.0, 0.25, 4.9), 0.55, 0.45, 0.5, 91430, { tint: RUST_ROCK[2], moss: 0.6 });
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(3.3), 0.085, 0.062, POLE, 91440, 0.01);
  log(x, SIGN.clone().add(v3(-0.55, 3.05, 0.1)), SIGN.clone().add(v3(0.55, 3.05, 0.1)), 0.035, 0.03, POLE, 91441, 0.01, 'both');
  for (let i = 0; i < 6; i++) t.pebble(pol(i * 1.05, 0.22, 0.06).add(SIGN), 0.16, 0.12, 0.14, 91450 + i);
}

const TORCHES = [v3(-2.55, 0, 4.4), v3(0.75, 0, 4.6)];
const S: BronzeYard = {
  key: 'kupfermine-1', distance: 66, flags: [], flames: TORCHES.map((p) => ({ at: p.clone().setY(TORCH_H), size: 1 })),
  fill: (t, m, x) => {
    yard(t, R, rim, (px, z, c) => { const g = spot(px, z, HEAP.x - 0.4, HEAP.z + 0.5, 3.6), r = Math.max(spot(px, z, 0, 0.5, 6), 0); c.lerp(new THREE.Color(0xb7714c), 0.5 * r).lerp(new THREE.Color(0x7fb492), 0.4 * g); }, 0.75,
      (px, z) => 1 + 1.6 * (1 - smoothstep(Math.abs(px - ADIT.x), 0.8, 2.2)) * smoothstep(z, 1, 4) + 0.8 * spot(px, z, HEAP.x, HEAP.z, 3));
    buildHill(t, m, x);
    buildYard(t, m, x);
    TORCHES.forEach((p, i) => torch(t, p, 95990 + i * 5));
    dressYard(t, R, rim, 130, 120, (px, z) => z > 1.6 && Math.abs(px - ADIT.x) > 1.1 && Math.hypot(px - POND.x, z - POND.z) > 2.1 && Math.hypot(px, z) < R - 0.1);
  },
  moving: [
    { name: 'banner', at: SIGN.clone().add(v3(0, 3.02, 0.16)), build: (t) => banner(t, 0.95, 1.4, { ground: 0x3f9c86, motif: 'ingot', ink: 0xf3d2a8, trim: SUN }, 91500), move: (o, t) => { o.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0); } },
    {
      // Der Schlitten pendelt zwischen Stollen und Platz
      name: 'schlitten', at: v3(ADIT.x, 0.1, 4.4),
      build: (t, m) => { sled(t, frame(v3(0, 0, 0), 0, 0, 0)); oreHeap(t, m, v3(0, 0.36, -0.1), 0.52, 0.5, 34, 91600, MALACHITE, COPPER); rope(t, v3(-0.25, 0.3, 0.95), v3(0, 0.12, 1.7), 0.05, 0.02, 91610); },
      move: (o, t) => { o.position.z = -2.7 + 2.7 * clamp(1.35 * Math.sin(t * 0.32), -1, 1); },
    },
  ],
};

export const kupfermineModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, S);
/** Kupfermine fürs Spiel: dazu rutschendes Erz, Feuer und Rauch am Fels. */
export function buildKupfermine(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildBronzeYard(kit, daylight, anims, S);
  slide(g, anims, ORE_WAY, { n: 27, size: 0.12, tones: [...MALACHITE, COPPER], time: 4.8, loads: 3, width: 0.5, seed: 93 });
  fireEffects(g, daylight, anims, v3(FIRE.x, 0.1, FIRE.z), 0.72, 925, { intensity: 5, range: 9 });
  addSoftSmoke(g, daylight, anims, v3(FIRE.x, 1.6, FIRE.z), { opacity: 0.28, size: 1.0, height: 5 });
  return g;
}
