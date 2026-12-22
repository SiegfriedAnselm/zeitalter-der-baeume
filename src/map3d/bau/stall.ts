// Stall (Epoche 3, k_stable): der Marstall für die Pferde und Streitwagen. Ein langer Bau mit Ziegeldach, vorn offen: links und rechts je
// zwei Boxen mit halbhohen Türen, Raufe und Trog, in der Mitte die Durchfahrt, darüber ein Zwerchgiebel mit gemaltem Pferd und Heuluke.
// Im Hof ein Streitwagen mit Speichenrädern, eine Koppel mit Tränke, Heuhaufen und ein Gestell mit bronzebesetztem Geschirr.
// Pferde kommen erst mit den Tieren (Phase 6.8). Alles in Metern (Platz 6 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import {
  BLUE, brazier, BRONZE, CREAM, FULL, GOLD, hungCloth, innerWall, jar, ladder, LIMESTONE, OCHRE, onSide, orthostats, PLASTER, plankDoor, plasterWall, post, RED, spokedWheel, STONE_TONES, stripe, tileRoof, latticeWindow,
  WOOD, WOOD_DARK, WOOD_LIGHT, type Body, type BronzeMaterials,
} from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import type { Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { haystack, litter, trough, WATER } from './landbau';
import { frame, pick, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, paint, yard, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 5.8;
const H: Body = { x0: -4.85, x1: 4.85, z0: -4.0, z1: -0.7, top: 2.75 }; // Haus
const POSTS = [-4.7, -2.85, -1.05, 1.05, 2.85, 4.7], ZC = (H.z0 + H.z1) / 2, D = (H.z1 - H.z0) / 2, RIDGE = 4.55;
const G = { x: 1.5, z: -0.45, eave: 3.35, ridge: 4.75 }; // Zwerchgiebel
const BOWL = v3(-0.95, 0, 4.75);
const rim = (a: number) => R - 0.25 + 0.12 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 621) - 0.5) * 0.4;

function buildHouse(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  for (const side of ['back', 'left', 'right'] as const) onSide(b, H, side, (w) => {
    const holes = side === 'back' ? [-3.8, -1.9, 1.9, 3.8].map((q) => ({ x: q, y: 1.65, w: 0.75, h: 0.6 })) : [{ x: 0, y: 1.6, w: 0.85, h: 0.65 }];
    const doors = side === 'back' ? [{ x: 0, y: 0.02, w: 1.7, h: 2.2, depth: 0.2 }] : [];
    plasterWall(b, m, w, H.top, [...holes, ...doors], 900 + w, PLASTER);
    orthostats(b, m, w, 0.62, 910 + w, doors.map((): [number, number] => [-0.95, 0.95]));
    stripe(b, m, w, 0.74, 0.15, RED, doors.map((): [number, number] => [-0.95, 0.95]));
    stripe(b, m, w, 2.5, 0.12, BLUE);
    holes.forEach((q, i) => latticeWindow(b, m, q, 920 + i, RED));
    if (side !== 'back' && !b.far) paint(t, 'horse', 0.62, (px, y) => v3((side === 'left' ? 1 : -1) * 0.95 + px, 1.55 + y, 0.012), () => v3(0, 0, 1), RED);
  }, 0);
  for (const side of ['back', 'left', 'right'] as const) innerWall(b, m, H, side, 0, H.top + 0.1, 0xf6e0b8, 0.36, side === 'back' ? [1.7, 2.2] : undefined);
  // Hintertor offen, Blick durch das Haus
  for (const s of [-1, 1]) plankDoor(b, m, v3(s * 0.88, 0.02, H.z0 - 0.06), s > 0 ? 0.9 : Math.PI - 0.9, 0.84, 2.15, 0xa9683c, 930 + s);
  for (const s of [-1, 1]) b.block(m.wood, s * 0.93, 1.12, H.z0 - 0.02, 0.17, 2.24, 0.16, shade(RED, s, 0.04), 'y', 0.07);
  b.block(m.wood, 0, 2.32, H.z0 - 0.03, 2.3, 0.2, 0.2, shade(RED, 4, 0.04), 'x', 0.07);
  // Boden mit Schwelle, in den Boxen Stroh
  const n = b.far ? 5 : 12;
  for (let i = 0; i < n; i++) b.block(m.stone, lerp(H.x0, H.x1, (i + 0.5) / n), 0.04, H.z1 + 0.02, (H.x1 - H.x0) / n - 0.014, 0.12, 0.5, pick(STONE_TONES, i + 940), 'x', 0.12);
  b.grid(m.stone, range(H.x0 + 0.1, H.x1 - 0.1, hi ? 30 : 5), range(-H.z1 + 0.1, -H.z0 - 0.1, hi ? 10 : 1), (px, nz) => ({ p: v3(px, 0.05 + (Math.abs(px) > 1.05 ? 0.06 * soft(px * 3 + 20, nz * 3 + 20, 622) : 0), -nz), uv: [px, nz], c: Math.abs(px) > 1.1 ? shade(0xe0bd74, Math.floor(px * 4), 0.08) : shade(0xb99a78, Math.floor(px * 3), 0.06), s: 1.1 }));
  litter(t, x, 260, (i) => { const px = lerp(1.2, 4.6, hash01(i + 950)) * (i % 2 ? 1 : -1); return v3(px, 0.09, lerp(H.z0 + 0.3, H.z1 - 0.1, hash01(i + 951))); }, 955, 0.36);
  // Pfosten, Rähm und Balken
  POSTS.forEach((px, i) => post(b, m, px, H.z1 - 0.05, 0, H.top, 0.24, 960 + i));
  b.block(m.wood, 0, H.top + 0.09, H.z1 - 0.05, H.x1 - H.x0 + 0.3, 0.2, 0.3, shade(WOOD, 3), 'x', 0.07);
  b.block(m.wood, 0, H.top + 0.26, H.z1, H.x1 - H.x0 + 0.1, 0.16, 0.2, shade(OCHRE, 4, 0.04), 'x', 0.06);
  for (let i = 0; i < (hi ? 21 : 0); i++) { const px = lerp(-4.7, 4.7, i / 20); if (Math.abs(px) > G.x) b.beam(m.wood, v3(px, H.top + 0.24, H.z1 - 0.2), v3(px, H.top + 0.24, H.z1 + 0.3), 0.14, 0.14, shade(WOOD, 970 + i, 0.14), { bevel: 0.29 }); }
  b.quad(m.wood, v3(H.x1, H.top + 0.05, H.z1), v3(H.x0, H.top + 0.05, H.z1), v3(H.x0, H.top + 0.05, H.z0), v3(H.x1, H.top + 0.05, H.z0), shade(WOOD_DARK, 4).multiplyScalar(0.75), 0.9);
}

function buildStalls(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t;
  // Trennwände: halbhoch zwischen den Boxen, höher zur Durchfahrt
  for (const px of [-2.85, 2.85, -1.05, 1.05]) {
    const h = Math.abs(px) < 2 ? 1.6 : 1.35, k = hi ? 6 : 2;
    for (let i = 0; i < k; i++) b.block(m.wood, px, 0.1 + ((i + 0.5) / k) * h, ZC, 0.08, h / k - 0.012, D * 2 - 0.3, shade(WOOD_LIGHT, i + px * 7, 0.12), 'z', 0.1);
    b.block(m.wood, px, h + 0.14, ZC, 0.15, 0.1, D * 2 - 0.25, shade(RED, px, 0.05), 'z', 0.15);
  }
  for (const [i, cx] of [-3.78, -1.95, 1.95, 3.78].entries()) {
    const w = 1.56, open = i === 2;
    // Halbtüren, eine steht offen
    plankDoor(b, m, v3(cx - w / 2, 0.12, H.z1 + 0.0), open ? -1.15 : 0, w, 1.12, [BLUE, 0xb8683a, 0xb8683a, BLUE][i], 980 + i * 9);
    b.within(frame(v3(cx, 0, H.z0 + 0.66)), () => trough(t, 1.2, 0.2, 990 + i, i % 2 ? 0xe6c06a : WATER, 0.75));
    // Raufe mit Heu an der Rückwand
    for (const y of [1.3, 1.85]) b.block(m.wood, cx, y, H.z0 + 0.42 + (y - 1.3) * 0.5, 1.35, 0.07, 0.07, shade(WOOD, i + y), 'x', 0.2);
    for (let k = 0; k < (hi ? 9 : 0); k++) b.beam(m.wood, v3(cx - 0.62 + k * 0.155, 1.3, H.z0 + 0.42), v3(cx - 0.62 + k * 0.155, 1.85, H.z0 + 0.695), 0.035, 0.035, shade(WOOD_LIGHT, k), { bevel: 0 });
    b.blob(m.cloth, v3(cx, 1.72, H.z0 + 0.5), 0.62, 0.24, 0.16, shade(0xe2c27a, i, 0.06), i, 0.8, 0.16, 16, 8);
    // Schild mit Bronzescheibe über der Box
    b.within(frame(v3(cx, H.top - 0.02, H.z1 + 0.12), 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.17, 0], [0.17, 0.02], [0.11, 0.035], [0.1, 0.05], [0.001, 0.07]], 20, (_a, k) => new THREE.Color(k > 2 ? GOLD : BRONZE)));
  }
}

function buildRoof(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b } = t, eave = H.top + 0.34;
  tileRoof(b, m, H.x0 - 0.35, H.x1 + 0.35, ZC, D + 0.12, eave, RIDGE, 0.42, 8, 1000, 0.27);
  // Giebelseiten mit Rosette und Pferdekopf am First
  for (const s of [-1, 1]) {
    const X = s > 0 ? H.x1 : H.x0;
    for (const p of [v3(X, H.top, ZC + s * D), v3(X, H.top, ZC - s * D), v3(X, RIDGE - 0.02, ZC)]) b.vertex(m.plaster, p, v3(s, 0, 0), p.z / 2.4, p.y / 2.4, new THREE.Color(PLASTER), 0.95);
    b.within(frame(v3(X + s * 0.01, 3.35, ZC), (s * Math.PI) / 2, Math.PI / 2), () => b.lathe(m.wood, [[0.36, 0], [0.36, 0.03], [0.25, 0.04], [0.24, 0.045], [0.12, 0.05], [0.11, 0.055], [0.001, 0.06]], 20, (_a, k) => new THREE.Color(k < 3 ? RED : k < 5 ? CREAM : BLUE)));
    horseHead(t, m, v3(s * (H.x1 + 0.22), RIDGE + 0.08, ZC), s > 0 ? Math.PI / 2 : -Math.PI / 2, 0.95);
  }
  // Zwerchgiebel: Putz mit Pferd, Heuluke, eigenes kleines Dach nach vorn
  const y0 = H.top + 0.34, hw = G.x, face = (px: number) => lerp(G.ridge - 0.06, G.eave, Math.abs(px) / hw);
  b.grid(m.plaster, range(-hw, hw, b.far ? 2 : 14), [0, 0.33, 0.66, 1], (px, k) => ({ p: v3(px, lerp(y0, face(px), k), G.z), uv: [px / 2.4, k * 0.6], c: new THREE.Color(PLASTER), s: 0.94 + 0.06 * k }));
  for (const s of [-1, 1]) b.quad(m.plaster, ...((q: V[]) => (s > 0 ? q : [q[1], q[0], q[3], q[2]]))([v3(s * hw, y0, G.z), v3(s * hw, y0, ZC), v3(s * hw, G.eave, ZC), v3(s * hw, G.eave, G.z)]) as [V, V, V, V], new THREE.Color(PLASTER), 2.4);
  b.block(m.wood, 0, y0 + 0.02, G.z + 0.03, hw * 2 + 0.3, 0.15, 0.24, shade(RED, 8, 0.04), 'x', 0.08);
  paint(t, 'horse', 0.95, (px, y) => v3(px, y0 + 0.63 + y, G.z + 0.014), () => v3(0, 0, 1), RED);
  // von weitem ein Pferd aus wenigen Feldern
  if (b.far) for (const [px, y, w, h] of [[-0.12, 0.66, 0.62, 0.22], [0.2, 0.86, 0.16, 0.34], [0.33, 0.95, 0.26, 0.12], [-0.36, 0.38, 0.09, 0.44], [0.14, 0.38, 0.09, 0.44]] as const) b.block(m.wood, px, y0 + y, G.z + 0.01, w, h, 0.02, new THREE.Color(RED));
  if (!b.far) for (const s of [-1, 1]) paint(t, 'spiral', 0.34, (px, y) => v3(s * (1.02 + px), y0 + 0.28 + y, G.z + 0.014), () => v3(0, 0, 1), 0x3f7389);
  b.within(frame(v3(0, 0, G.z - 1.4), Math.PI / 2), () => tileRoof(b, m, -1.75, 0.75, 0, hw + 0.06, G.eave, G.ridge, 0.28, 6, 1040, 0.27));
  horseHead(t, m, v3(0, G.ridge + 0.06, G.z + 0.22), 0, 1.15);
}

/** Geschnitzter Pferdekopf mit Mähne als Firstzier; blickt nach +Z. */
function horseHead(t: UrzeitBuilder, m: BronzeMaterials, at: V, ry: number, s: number) {
  const { b, hi } = t, c = shade(WOOD_LIGHT, 5, 0.03), mane = new THREE.Color(RED);
  b.within(frame(at, ry), () => {
    const pts = [v3(0, -0.12, -0.2), v3(0, 0.18, -0.12), v3(0, 0.42, 0.0), v3(0, 0.5, 0.12), v3(0, 0.4, 0.28), v3(0, 0.27, 0.42), v3(0, 0.255, 0.435)].map((p) => p.multiplyScalar(s)), rad = [0.15, 0.135, 0.115, 0.105, 0.085, 0.06, 0.005];
    t.tube(m.wood, pts, (k) => { const q = Math.min(5.999, k * 6), i = Math.floor(q); return lerp(rad[i], rad[i + 1], q - i) * s; }, v3(1, 0, 0), c, { sides: hi ? 10 : 5 });
    for (const e of [-1, 1]) b.beam(m.wood, v3(e * 0.05 * s, 0.56 * s, 0.05 * s), v3(e * 0.075 * s, 0.74 * s, 0.05 * s), 0.055 * s, 0.045 * s, c, { w1: 0.015, h1: 0.015 });
    for (let i = 0; i < (hi ? 7 : 2); i++) { const k = i / (hi ? 6 : 1); b.block(m.wood, 0, lerp(0.02, 0.56, k) * s, lerp(-0.3, -0.06, k) * s, 0.05 * s, (hi ? 0.13 : 0.3) * s, 0.13 * s, mane, 'y', 0.2); }
    b.lathe(m.bronze, [[0.15 * s, 0.05 * s], [0.165 * s, 0.07 * s], [0.165 * s, 0.11 * s], [0.14 * s, 0.13 * s]], 12, () => new THREE.Color(GOLD));
  });
}

/** Zweirädriger Streitwagen, Deichsel nach +Z; Räder auf y = 0. */
function chariot(t: UrzeitBuilder, m: BronzeMaterials, at: V, ry: number) {
  const { b, hi } = t, r = 0.52, w = 0.62, y = 0.62;
  b.within(frame(at, ry), () => {
    for (const s of [-1, 1]) spokedWheel(b, m, v3(s * (w + 0.13), r, -0.12), r, 0.5 + s * 0.3);
    b.beam(m.wood, v3(-w - 0.26, r, -0.12), v3(w + 0.26, r, -0.12), 0.09, 0.09, shade(WOOD_DARK, 2), { bevel: 0.29 });
    const nb = hi ? 7 : 2;
    for (let i = 0; i < nb; i++) b.block(m.wood, lerp(-w, w, (i + 0.5) / nb), y, 0, (w * 2) / nb - 0.008, 0.07, 0.95, shade(WOOD_LIGHT, i + 1100, 0.1), 'z', 0.1);
    // Wagenkorb: vorn rund, hinten offen, rotes Leder mit Spiralband
    const path = (a: number) => v3(Math.sin(a) * w, 0, Math.max(-0.45, Math.cos(a) * 0.5 + 0.02)), as = range(-Math.PI * 0.72, Math.PI * 0.72, hi ? 26 : 8), top = (a: number) => 0.86 - 0.3 * smoothstep(Math.abs(a), 1.0, 2.2);
    for (const f of [1, -1]) {
      b.grid(m.cloth, as, [0, 0.36, 0.66, 1], (a, k) => ({ p: path(a).multiplyScalar(f > 0 ? 1 : 0.97).setY(y + 0.03 + k * top(a)), uv: [a * 0.5, k * 0.8], c: new THREE.Color(f > 0 ? RED : 0xc99058) }), { flip: f < 0 });
    }
    b.grid(m.spiral, as, [0, 1], (a, k) => ({ p: path(a).multiplyScalar(1.012).setY(y + 0.03 + (0.34 + k * 0.32) * top(a)), uv: [(a / TAU) * 2.4, k], c: FULL }));
    t.tube(m.bronze, as.map((a) => path(a).setY(y + 0.05 + top(a))), 0.032, v3(0, 1, 0), new THREE.Color(BRONZE), { sides: hi ? 7 : 4 });
    // Deichsel mit Doppeljoch, auf einer Stütze
    const pole = range(0, 1, hi ? 8 : 3).map((k) => v3(0, y - 0.05 + 0.42 * Math.pow(k, 1.6), 0.4 + k * 1.75)), tip = pole[pole.length - 1];
    t.tube(m.wood, pole, (k) => 0.05 - k * 0.012, v3(1, 0, 0), shade(WOOD, 6), { sides: hi ? 8 : 4 });
    for (const s of [-1, 1]) t.tube(m.wood, range(0, 1, hi ? 7 : 2).map((k) => v3(s * k * 0.62, tip.y + 0.05 + 0.13 * Math.sin(k * Math.PI), tip.z - 0.08)), 0.036, v3(0, 0, 1), shade(RED, 7), { sides: hi ? 7 : 4 });
    for (const s of [-1, 1]) b.blob(m.bronze, v3(s * 0.63, tip.y + 0.05, tip.z - 0.08), 0.055, 0.055, 0.055, new THREE.Color(GOLD), 1, 1, 0, 9, 6);
    for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.2, 0, tip.z - 0.3), v3(-s * 0.05, tip.y + 0.02, tip.z - 0.28), 0.045, 0.045, shade(WOOD_LIGHT, s), { bevel: 0.2 });
    // Köcher und Speere am Korb
    b.beam(m.cloth, v3(w + 0.02, y + 0.2, 0.18), v3(w + 0.12, y + 0.85, -0.1), 0.15, 0.1, shade(BLUE, 3), { bevel: 0.2, w1: 0.19, h1: 0.13 });
    for (let i = 0; i < 3; i++) { const p = v3(w + 0.04 + i * 0.05, y + 0.3, 0.16), q = v3(w + 0.17 + i * 0.05, y + 1.35 + i * 0.07, -0.34); b.beam(m.wood, p, q, 0.028, 0.028, shade(WOOD_LIGHT, i), { bevel: 0 }); b.beam(m.bronze, q, q.clone().addScaledVector(q.clone().sub(p).normalize(), 0.2), 0.075, 0.02, new THREE.Color(BRONZE), { w1: 0.008, h1: 0.008, bevel: 0 }); }
  });
}

/** Zaun aus Pfosten und zwei Riegeln entlang der Punkte. */
function fence(t: UrzeitBuilder, m: BronzeMaterials, pts: V[], seed: number) {
  const { b } = t;
  pts.forEach((p, i) => {
    b.block(m.wood, p.x, 0.58, p.z, 0.15, 1.2, 0.15, shade(RED, seed + i, 0.05), 'y', 0.12); b.block(m.wood, p.x, 1.2, p.z, 0.2, 0.09, 0.2, new THREE.Color(CREAM), 'y', 0.15);
    const q = pts[i + 1];
    if (q) for (const y of [0.5, 0.95]) b.beam(m.wood, p.clone().setY(y), q.clone().setY(y), 0.06, 0.12, shade(WOOD_LIGHT, seed + i * 3 + y, 0.12), { bevel: 0.2 });
  });
}

function buildYard(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b } = t;
  chariot(t, m, v3(-2.75, 0, 1.55), 0.5);
  // Koppel rechts vorn, das Gatter steht offen
  fence(t, m, [v3(1.35, 0, 1.05), v3(1.35, 0, 2.3)], 1200); fence(t, m, [v3(1.35, 0, 3.55), v3(1.9, 0, 4.75), v3(3.2, 0, 4.45), v3(4.35, 0, 3.5), v3(5.05, 0, 2.3), v3(5.1, 0, 0.95), v3(3.9, 0, 0.75)], 1210);
  b.within(frame(v3(1.35, 0, 2.3), 0.75), () => { for (const y of [0.42, 0.7, 0.98]) b.block(m.wood, 0.6, y, 0, 1.15, 0.1, 0.05, shade(WOOD_LIGHT, y, 0.1), 'x', 0.15); b.beam(m.wood, v3(0.08, 0.42, 0.035), v3(1.14, 0.98, 0.035), 0.03, 0.09, shade(WOOD, 3)); });
  b.within(frame(v3(3.75, 0, 2.75), 0.62), () => trough(t, 1.7, 0.27, 1230, WATER, 0.8));
  litter(t, x, 90, (i) => v3(lerp(1.8, 4.4, hash01(i + 1240)), 0.01, lerp(1.3, 3.6, hash01(i + 1241))), 1245, 0.34);
  haystack(t, x, v3(-4.55, 0, 0.75), 0.75, 1.7, 1250);
  // Geschirrgestell: Decken, Zaumzeug mit Bronzescheiben
  b.within(frame(v3(-3.35, 0, 3.7), 0.62), () => {
    for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.85, 0, 0), v3(s * 0.85, 1.5, 0), 0.11, 0.11, shade(RED, s), { bevel: 0.2 });
    b.beam(m.wood, v3(-1.0, 1.45, 0), v3(1.0, 1.45, 0), 0.1, 0.1, shade(WOOD, 4), { bevel: 0.25 });
    for (const f of [0, 1]) hungCloth(b, m, v3(-0.45, 1.5, f ? -0.07 : 0.07), 0.62, 0.72, BLUE, 1260 + f); b.block(m.cloth, -0.45, 1.515, 0, 0.62, 0.03, 0.17, new THREE.Color(BLUE), 'x', 0);
    for (let i = 0; i < 3; i++) {
      const px = 0.12 + i * 0.27, c = shade(0x8a5636, i, 0.1);
      t.tube(m.wood, range(0, 1, t.hi ? 16 : 6).map((k) => { const a = k * TAU; return v3(px + Math.sin(a) * 0.1, 1.17 + Math.cos(a) * 0.32, 0.09); }), 0.017, v3(0, 0, 1), c, { sides: 5 });
      for (const y of [0.9, 1.15]) b.within(frame(v3(px + (y > 1 ? 0.1 : 0), y - 0.05, 0.11), 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.06, 0], [0.055, 0.015], [0.001, 0.03]], 12, () => new THREE.Color(GOLD)));
    }
  });
  // Lose Teile
  ladder(b, m, v3(-0.62, 0, 0.35), v3(-0.62, G.eave - 0.1, G.z + 0.1), v3(1, 0, 0), 0.42, 1270);
  jar(b, m, v3(-5.0, 0, 2.05), 0.85, 1280, { band: RED }); jar(b, m, v3(-4.75, 0, 2.6), 0.6, 1281, { band: BLUE });
  b.block(m.stone, 0.95, 0.17, 0.25, 0.6, 0.34, 0.42, shade(LIMESTONE, 3), 'x', 0.12); // Aufsteigstein
  brazier(b, m, BOWL);
}

const SPEC: BronzeYard = {
  key: 'stall', distance: 62,
  fill: (t, m, x) => {
    yard(t, R, rim, (px, z, c) => { c.lerp(new THREE.Color(0xe2c794), 0.4 * Math.exp(-Math.pow(px / 0.9, 2)) * smoothstep(z, -0.5, 1)); return 0.8 + 0.2 * smoothstep(Math.max(Math.abs(px) - H.x1, z - H.z1, H.z0 - z), 0, 0.8); }, 0.8);
    buildHouse(t, m, x); buildStalls(t, m); buildRoof(t, m); buildYard(t, m, x);
    dressYard(t, R, rim, 60, 80, (px, z) => !(Math.abs(px) < 5 && z < 0.2) && Math.abs(px) > 1.1 && Math.hypot(px + 2.7, z - 1.6) > 1.7);
  },
  flags: [{ at: v3(-4.35, 0, 3.4), top: 4.5, len: 1.4, h: 0.5, dir: 1, color: 0xc8452c }, { at: v3(4.75, 0, 3.15), top: 4.5, len: 1.4, h: 0.5, dir: -1, color: BLUE }],
  flames: [{ at: BOWL.clone().add(v3(0, 0.86, 0)), size: 1.15, floor: 0 }],
};

export const stallModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, SPEC);
export const buildStall = (kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group => buildBronzeYard(kit, daylight, anims, SPEC);
