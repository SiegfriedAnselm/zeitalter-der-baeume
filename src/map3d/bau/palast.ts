// Hauptgebäude Stufe 3 (Epoche 3, k_hall): der Palast um den Ahnenbaum. Aus dem Langhaus ist ein Palast aus Stein und Putz geworden,
// gebaut wie die Bibliothek: vier Flügel um einen offenen Innenhof, in dem der Baum steht. Er ist 19 m hoch, trägt Bronzeringe, und seine
// Wurzeln drücken vorn aus dem Sockel. Der Bau steigt nach hinten an: Säulenhalle zwischen zwei Türmen, Dachterrassen, hinten der Thronsaal
// mit Ziegeldach. Im Hof stehen noch das Ratsfeuer und die Spiralsteine der älteren Stufen. Türen zu allen vier Straßen.
// Alles in echten Metern (Platz 12 m Radius), Vorderseite +Z = Süden.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { ancestorTree } from './ahnenbaum';
import {
  BLUE, brazier, column, courtWall, CREAM, doubleAxe, entablature, flowerPot, FULL, gableField, horns, jar, LIMESTONE, oliveTree, onSide, parapet, clayRoof, PLASTER, RED, steps, STONE_TONES,
  tileRoof, wing, WOOD, WOOD_DARK, WOOD_LIGHT, type Body, type BronzeMaterials,
} from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { addSoftSmoke } from './effekte';
import type { Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { menhir } from './langhaus';
import { frame, PartBin, pick, pol, range, shade, soft, v3 } from './teile';
import { dressYard, fireEffects, fireplace, seat, yard, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 11.3, P = 0.6; // Hofradius, Oberkante Sockel
const C = v3(0, 0, -1.3); // Hausmitte = Baum
const X = 7.6, CX = 3.9, Z0 = -7.6, ZN = -4.9, ZS = 2.3, Z1 = 5.3; // Außenkante, Innenhof, Nord/Süd
const LOW = 4.3, TOWER = 6.1, BACK = 5.9, THRONE = 7.5, EAVE = 4.1, TERRACE = 4.95;
const HALL: Body = { x0: -CX, x1: CX, z0: Z0, z1: ZN, top: THRONE };
const SOUTH: Body = { x0: -CX, x1: CX, z0: ZS, z1: Z1 - 0.1, top: TERRACE };
const LOGGIA = { x0: 4.55, x1: X - 0.25, z0: -3.7, z1: 1.1, eave: LOW + 2.45 };
const FIRE = v3(0, 0, 9.3), FIRE_R = 0.62;
const BOWLS = [v3(-2.75, 0.62, 6.0), v3(2.75, 0.62, 6.0)];
const rim = (a: number) => 10.6 + 0.3 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 501) - 0.5) * 0.9;

/** Sockel aus zwei Lagen Quadern, Treppen zu allen vier Straßen. */
function buildPodium(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b } = t, o: Body = { x0: -X - 0.18, x1: X + 0.18, z0: Z0 - 0.18, z1: Z1 + 0.25, top: P };
  for (const s of ['front', 'back', 'left', 'right'] as const) onSide(b, o, s, (w) => {
    for (let row = 0; row < 2; row++) {
      const n = Math.round(w / (b.far ? 3.2 : 1.1));
      for (let i = -1; i <= n; i++) {
        const a = Math.max(-w / 2, -w / 2 + ((i + row * 0.5) * w) / n), c = Math.min(w / 2, -w / 2 + ((i + 1 + row * 0.5) * w) / n);
        if (c - a > 0.1) b.block(m.stone, (a + c) / 2, P * (0.25 + row * 0.5), -0.13 + (row ? 0 : 0.045), c - a - 0.014, P / 2 - 0.007, 0.32, pick(STONE_TONES, i * 5 + row * 40 + w), 'x', 0.09);
      }
    }
  }, 0);
  b.within(frame(v3(0, 0, o.z1)), () => {
    steps(b, m, 4.7, P, 3, 40);
    for (const s of [-1, 1]) { b.block(m.stone, s * 2.75, 0.29, 0.5, 0.75, 0.58, 1.05, shade(LIMESTONE, s + 9, 0.04), 'z', 0.06); b.block(m.stone, s * 2.75, 0.6, 0.5, 0.85, 0.08, 1.15, shade(0xf0e4cc, s + 4, 0.04), 'z', 0.1); }
  });
  for (const [p, ry] of [[v3(o.x1, 0, C.z), Math.PI / 2], [v3(o.x0, 0, C.z), -Math.PI / 2], [v3(0, 0, o.z0), Math.PI]] as const) b.within(frame(p, ry), () => steps(b, m, 2.0, P, 3, 60 + ry * 9, 0.28));
}

/** Schachbrettboden aus hellen und roten Platten. */
function tiles(b: PartBin, m: BronzeMaterials, x0: number, x1: number, z0: number, z1: number, y: number, size: number, skip: (x: number, z: number) => boolean = () => false) {
  const k = b.far ? size * 2 : size, nx = Math.round((x1 - x0) / k), nz = Math.round((z1 - z0) / k), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = x0 + (i + 0.5) * dx, z = z0 + (j + 0.5) * dz, h = hash01(i * 9 + j) * 0.01, c = (i + j) % 2 ? shade(0xe8d9ba, i * 7 + j, 0.05) : shade(0xd29a72, i * 7 + j, 0.07);
    if (skip(x, z)) continue;
    const q = (sx: number, sz: number) => v3(x + sx * (dx / 2 - 0.008), y + h, z + sz * (dz / 2 - 0.008));
    b.quad(m.stone, q(-1, 1), q(1, 1), q(1, -1), q(-1, -1), c, 0.9, [i * 0.3, j * 0.3]);
  }
}

function buildWings(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b } = t, win = (xs: number[], y: number, w: number, h: number) => xs.map((x) => ({ x, y: y - P, w, h }));
  for (const e of [-1, 1]) {
    const [x0, x1] = e < 0 ? [-X, -CX] : [CX, X], out = e < 0 ? 'left' : 'right', inn = e < 0 ? 'right' : 'left', w = X - CX;
    // Seitenflügel mit Tür zur Straße und Dachterrasse
    wing(b, m, { x0, x1, z0: ZN, z1: ZS, top: LOW }, P, 0.42, 100 + e * 20, {
      [out]: { windows: win([-2.4, 2.4], 1.9, 0.95, 1.05), doors: [{ x: 0, y: 0.02, w: 1.4, h: 2.3, open: 1.2 }], shutters: true },
      [inn]: { windows: win([-2.3, 2.3], 1.9, 0.8, 1.0), doors: [{ x: 0, y: 0.02, w: 1.1, h: 2.1 }] },
    });
    // Eckbau hinten
    wing(b, m, { x0, x1, z0: Z0, z1: ZN, top: BACK }, P, 0.45, 140 + e * 20, {
      [out]: { windows: [...win([0], 1.9, 1.0, 1.05), ...win([0], 4.35, 1.0, 0.95)] }, back: { windows: [...win([0], 1.9, 1.1, 1.05), ...win([-0.85, 0.85], 4.35, 0.75, 0.95)] }, front: { windows: win([0], 4.95, 1.3, 0.62), plain: true },
    });
    // Torturm vorn: unten Fresko, darüber Spiralfries und Fenster
    const T: Body = { x0, x1, z0: ZS, z1: Z1, top: TOWER };
    wing(b, m, T, P, 0.48, 180 + e * 20, {
      front: { windows: win([-0.85, 0.85], 4.72, 0.95, 0.85) }, [out]: { windows: [...win([0], 1.9, 0.95, 1.05), ...win([0], 4.72, 1.1, 0.85)] }, [inn]: {}, back: { windows: win([0], 5.0, 1.1, 0.55), plain: true },
    });
    for (const s of ['front', out] as const) onSide(b, T, s, (ww) => b.within(frame(v3(0, 3.72 - P, -0.02)), () => { entablature(b, m, ww + 0.12, 15 + e, false); }), P);
    onSide(b, T, 'front', () => {
      const fw = 1.75, fh = 2.05, fy = 0.92;
      b.grid(m.fresco, [-fw / 2, fw / 2], [0, 1], (x, k) => ({ p: v3(x, fy + k * fh, 0.014), uv: [e < 0 ? x / fw + 0.5 : 0.5 - x / fw, k], c: FULL }));
      for (const s of [-1, 1]) b.block(m.wood, s * (fw / 2 + 0.05), fy + fh / 2, 0.02, 0.12, fh + 0.2, 0.1, shade(WOOD_DARK, s), 'y', 0.12);
      for (const y of [fy - 0.05, fy + fh + 0.05]) b.block(m.wood, 0, y, 0.022, fw + 0.22, 0.12, 0.11, shade(WOOD_DARK, y), 'x', 0.12);
    }, P);
    for (const s of [-1, 1]) horns(b, m, v3((x0 + x1) / 2 + s * (w / 2 - 0.45), TOWER + 0.54, Z1 - 0.13), 1.05);
    // Galerie im Innenhof
    for (const z of [-3.7, C.z, 1.1]) column(b, m, e * 3.25, z, P, LOW - 0.42, 0.85, 7 + z);
    b.block(m.wood, e * 3.25, LOW - 0.33, C.z, 0.36, 0.18, ZS - ZN, shade(WOOD, 3), 'z', 0.06);
    b.block(m.plaster, e * 3.42, LOW - 0.14, C.z, 0.98, 0.2, ZS - ZN, new THREE.Color(PLASTER), 'z', 0.05);
    b.block(m.wood, e * 2.92, LOW - 0.14, C.z, 0.05, 0.22, ZS - ZN, new THREE.Color(BLUE), 'z', 0);
  }
  // Thronsaal
  wing(b, m, HALL, P, 0.02, 230, {
    front: { windows: win([-2.7, -0.95, 0.95, 2.7], 5.35, 1.15, 1.2), doors: [{ x: 0, y: 0.02, w: 1.8, h: 2.7, leaf: 0x9c5a34, open: 1.25 }] },
    back: { windows: [...win([-2.6, 2.6], 1.95, 1.0, 1.1), ...win([-2.6, -0.87, 0.87, 2.6], 5.35, 1.0, 1.2)], doors: [{ x: 0, y: 0.02, w: 1.4, h: 2.3 }] },
    left: { windows: win([0], 6.45, 1.1, 0.6), plain: true }, right: { windows: win([0], 6.45, 1.1, 0.6), plain: true },
  });
  for (const s of ['front', 'back'] as const) onSide(b, HALL, s, (w) => b.within(frame(v3(0, 4.45 - P, -0.02)), () => { entablature(b, m, w, 25, false); }), P);
  const zc = (Z0 + ZN) / 2, d = (ZN - Z0) / 2;
  tileRoof(b, m, -CX - 0.35, CX + 0.35, zc, d, THRONE + 0.08, THRONE + 1.45, 0.42, 8, 31, 0.25);
  for (const s of [-1, 1]) { gableField(b, m, s * CX, zc, d, THRONE, 1.4, s); horns(b, m, v3(s * (CX + 0.1), THRONE + 1.5, zc), 0.9, Math.PI / 2); }
}

/** Offene Säulenhalle zwischen den Türmen: Durchblick auf den Baum, darüber eine Terrasse mit Doppelaxt. */
function buildPortico(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b } = t, zf = Z1 - 0.45, zb = ZS + 0.35, w = CX * 2;
  for (const z of [zf, zb]) {
    [-3.1, -1.35, 1.35, 3.1].forEach((x, i) => column(b, m, x, z, P, EAVE, 1.32, i * 7 + z));
    b.block(m.wood, 0, EAVE + 0.12, z, w, 0.24, 0.6, shade(WOOD, 3), 'x', 0.05);
  }
  if (!b.far) for (let i = 0; i < 13; i++) b.beam(m.wood, v3(lerp(-3.6, 3.6, i / 12), EAVE + 0.33, zb - 0.3), v3(lerp(-3.6, 3.6, i / 12), EAVE + 0.33, zf + 0.2), 0.19, 0.19, shade(WOOD, 90 + i, 0.14), { bevel: 0.29 });
  b.quad(m.wood, v3(-CX, EAVE + 0.44, ZS), v3(CX, EAVE + 0.44, ZS), v3(CX, EAVE + 0.44, zf + 0.3), v3(-CX, EAVE + 0.44, zf + 0.3), new THREE.Color(0xd9b57c), 0.9);
  b.within(frame(v3(0, EAVE, zf + 0.32)), () => { entablature(b, m, w, 5); });
  b.within(frame(v3(0, EAVE, zb - 0.32), Math.PI), () => { entablature(b, m, w, 6); });
  clayRoof(b, m, SOUTH, TERRACE - 0.02, 5);
  parapet(b, m, SOUTH, 0.32, 6, ['front', 'back']);
  for (const x of [-2.65, 2.65]) horns(b, m, v3(x, TERRACE + 0.38, zf + 0.42), 1.0);
  b.block(m.stone, 0, TERRACE + 0.5, zf + 0.25, 0.8, 0.5, 0.55, shade(LIMESTONE, 3, 0.03), 'x', 0.08);
  horns(b, m, v3(0, TERRACE + 0.75, zf + 0.25), 1.75);
  doubleAxe(b, m, v3(0, TERRACE + 0.95, zf + 0.25), 1.35, 1.1);
  tiles(b, m, -CX, CX, ZS - 0.05, Z1 + 0.1, P + 0.01, 0.6);
  for (const s of [-1, 1]) { jar(b, m, v3(s * 3.35, P, (zf + zb) / 2), 1.3, 3 + s, { belly: 0.34, band: s > 0 ? BLUE : RED }); }
}

/** Innenhof: Pflaster, Steinring um die Baumscheibe, Bänke und Krüge. */
function buildCourt(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t;
  tiles(b, m, -CX, CX, ZN, ZS, P + 0.01, 0.65, (x, z) => Math.hypot(x, z - C.z) < 2.3);
  b.grid(m.stone, range(0, Math.PI * 2, hi ? 40 : 14), [0.001, 0.6, 1], (a, k) => ({ p: pol(a, k * 2.75, P + 0.02 + 0.12 * (1 - k)).add(C), uv: [a * 2, k * 3], c: shade(0x9a7850, Math.floor(a * 5), 0.1).lerp(new THREE.Color(0x7f9a4e), 0.4 * soft(a * 4 + 9, k * 6 + 9, 44)) }), { closed: true, flip: true });
  const n = hi ? 26 : 12;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; b.within(frame(pol(a, 2.62, P + 0.1).add(C), a), () => b.block(m.stone, 0, 0, 0, (2 * Math.PI * 2.62) / n - 0.03, 0.24, 0.3, pick(STONE_TONES, i + 300), 'x', 0.12)); }
  for (const s of [-1, 1]) { b.block(m.stone, s * 1.9, P + 0.45, ZN + 0.42, 1.3, 0.12, 0.46, shade(LIMESTONE, s), 'x', 0.12); for (const q of [-0.45, 0.45]) b.block(m.stone, s * 1.9 + q, P + 0.2, ZN + 0.42, 0.18, 0.4, 0.38, shade(LIMESTONE, q), 'y', 0.08); }
  t.b.within(frame(C), () => ancestorTree(t, 3, m.bronze));
}

/** Leben auf den Dächern: Loggia mit Ziegeldach im Osten, Sonnensegel und Töpfe im Westen. */
function buildTerraces(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t, L = LOGGIA, zc = (L.z0 + L.z1) / 2, d = (L.z1 - L.z0) / 2;
  for (const x of [L.x0, L.x1 - 0.15]) for (const z of [L.z0 + 0.2, zc, L.z1 - 0.2]) column(b, m, x, z, LOW, L.eave - 0.1, 0.68, x + z);
  for (const x of [L.x0, L.x1 - 0.15]) b.block(m.wood, x, L.eave, zc, 0.3, 0.22, d * 2 + 0.2, shade(RED, 3), 'z', 0.08);
  for (const z of [L.z0 + 0.2, L.z1 - 0.2]) b.block(m.wood, (L.x0 + L.x1) / 2, L.eave, z, L.x1 - L.x0 + 0.1, 0.2, 0.26, shade(RED, 5), 'x', 0.08);
  tileRoof(b, m, L.x0 - 0.35, L.x1 + 0.2, zc, d, L.eave + 0.1, L.eave + 1.25, 0.3, 9, 57, 0.25);
  gableField(b, m, L.x0 - 0.05, zc, d, L.eave + 0.08, 1.15, -1); gableField(b, m, L.x1 - 0.05, zc, d, L.eave + 0.08, 1.15, 1);
  // Liege und Tisch in der Loggia
  b.block(m.wood, 6.2, LOW + 0.4, zc - 1.2, 1.7, 0.12, 0.75, shade(WOOD_LIGHT, 4), 'x', 0.1); b.block(m.cloth, 6.2, LOW + 0.52, zc - 1.2, 1.6, 0.14, 0.7, new THREE.Color(BLUE), 'x', 0.3); b.blob(m.cloth, v3(5.6, LOW + 0.68, zc - 1.2), 0.2, 0.12, 0.3, new THREE.Color(0xd8a23c), 3, 0.6, 0.02, 10, 6);
  for (const s of [-1, 1]) b.block(m.wood, 6.2 + s * 0.7, LOW + 0.18, zc - 1.2, 0.1, 0.36, 0.65, shade(WOOD, s), 'y', 0.1);
  jar(b, m, v3(6.9, LOW, 0.3), 0.8, 8, { band: BLUE });
  // Sonnensegel
  const S = { x0: -7.1, x1: -4.3, z0: -4.3, z1: -1.9 }, w = S.x1 - S.x0;
  for (const x of [S.x0, S.x1]) for (const z of [S.z0, S.z1]) b.beam(m.wood, v3(x, LOW, z), v3(x, LOW + (z > -3 ? 1.95 : 2.35), z), 0.1, 0.1, shade(WOOD, x + z), { bevel: 0.25 });
  for (const f of hi ? [0] : [0, 1]) b.grid(m.cloth, range(S.x0 - 0.15, S.x1 + 0.15, hi ? 28 : 7), range(S.z1 + 0.25, S.z0 - 0.15, hi ? 8 : 2).map((z) => z), (x, z) => ({ p: v3(x, lerp(LOW + 1.95, LOW + 2.35, (S.z1 - z) / (S.z1 - S.z0)) - 0.16 * Math.sin(((x - S.x0) / w) * Math.PI) + 0.03, z), uv: [x, z], c: new THREE.Color(Math.floor(((x - S.x0 + 0.151) / (w + 0.3)) * 6.99) % 2 ? RED : CREAM) }), { flip: f > 0 });
  b.block(m.wood, -5.7, LOW + 0.62, -3.1, 1.3, 0.08, 0.8, shade(WOOD_LIGHT, 9), 'x', 0.1); for (const s of [-1, 1]) b.block(m.wood, -5.7 + s * 0.5, LOW + 0.3, -3.1, 0.1, 0.6, 0.65, shade(WOOD, s), 'y', 0.1);
  jar(b, m, v3(-5.4, LOW + 0.66, -3.1), 0.36, 11, { handles: false }); jar(b, m, v3(-4.4, LOW, -1.2), 0.85, 12, { band: RED });
  for (let i = 0; i < 6; i++) flowerPot(b, m, v3(-7.1 + (i % 2) * 0.55, LOW, -0.7 + Math.floor(i / 2) * 0.95), 0.2, i, [0xd8402c, 0xf2e6f0, 0xe0587a, 0xf0b040][i % 4]);
  for (const e of [-1, 1]) for (const x of [4.6, 6.9]) flowerPot(b, m, v3(e * x, BACK, ZN - 0.6), 0.24, x + e, 0xd8402c);
  for (const s of [-1, 1]) for (const x of [1.5, 3.4]) flowerPot(b, m, v3(s * x, TERRACE, ZS + 0.75), 0.22, x + s, s > 0 ? 0xe0587a : 0xf0b040);
}

function buildYard(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b } = t;
  fireplace(t, FIRE, FIRE_R, 1200, 60);
  for (const a of [1.45, -1.45]) seat(t, pol(a, 1.65, 0).add(FIRE), a, 1.3, 0.2, 1230 + a * 9);
  for (const p of BOWLS) brazier(b, m, p);
  menhir(t, x, v3(-7.7, 0, 6.75), 2.5, 0.78, 1450, 0.45);
  menhir(t, x, v3(7.7, 0, 6.75), 2.3, 0.82, 1463, -0.45);
  for (const [i, [a0, a1]] of [[0.36, 1.33], [-1.33, -0.36]].entries()) {
    courtWall(b, m, (k) => pol(lerp(a0, a1, k), 10.75, 0), 10.75 * (a1 - a0), 0.75, 600 + i * 40);
    for (const a of [a0, a1]) b.within(frame(pol(a, 10.75, 0), a), () => { b.block(m.plaster, 0, 0.62, 0, 0.55, 1.24, 0.55, shade(PLASTER, a, 0.03), 'y', 0.08); b.block(m.stone, 0, 1.28, 0, 0.7, 0.13, 0.7, shade(LIMESTONE, a), 'y', 0.1); b.block(m.plaster, 0, 0.16, 0, 0.58, 0.32, 0.58, new THREE.Color(RED), 'y', 0.08); horns(b, m, v3(0, 1.34, 0), 0.62); });
  }
  oliveTree(b, m, v3(9.15, 0, 2.7)); oliveTree(b, m, v3(-9.2, 0, 3.0));
  const jars: Array<[number, number, number]> = [[8.45, -3.3, 1.35], [8.5, -4.25, 1.2], [9.2, -3.75, 0.95], [-8.5, -3.5, 1.3], [-9.15, -4.1, 0.9], [6.6, 6.0, 1.15], [7.2, 5.55, 0.8], [-3.6, 5.95, 0.75], [3.6, 5.95, 0.75]];
  jars.forEach(([px, z, h], i) => jar(b, m, v3(px, 0.01, z), h, 20 + i, { belly: 0.35, band: i % 2 ? RED : BLUE, tone: i % 3 ? 0xd08a58 : 0xdca06c }));
}

const SPEC: BronzeYard = {
  key: 'halle-3', distance: 85,
  fill: (t, m, x) => {
    yard(t, R, rim, (px, z, c) => {
      const road = Math.max(Math.exp(-Math.pow(px / 1.6, 2)) * smoothstep(z, 5, 7), Math.exp(-Math.pow((z - C.z * 0.5) / 1.2, 2)) * smoothstep(Math.abs(px), 7.5, 9), Math.exp(-Math.pow(px / 1.1, 2)) * smoothstep(-z, 7, 8.5));
      c.lerp(new THREE.Color(0xe2c794), 0.45 * road).lerp(new THREE.Color(0xb9aa98), 0.65 * Math.exp(-Math.pow((Math.hypot(px - FIRE.x, z - FIRE.z) - 0.6) / 0.45, 2)));
      return 0.78 + 0.22 * smoothstep(Math.max(Math.abs(px) - X, Math.abs(z - C.z) - 6.6), 0, 0.9);
    }, 0.7);
    buildPodium(t, m); buildWings(t, m); buildPortico(t, m); buildCourt(t, m); buildTerraces(t, m); buildYard(t, m, x);
    dressYard(t, R, rim, 70, 90, (px, z) => !(Math.abs(px) < X + 0.5 && z > Z0 - 0.5 && z < Z1 + 1.4) && Math.abs(px) > 1.6 && Math.abs(z - C.z) > 1.4);
  },
  flags: [
    { at: v3(-4.35, 0, 7.6), top: 8.2, len: 2.3, h: 0.75, dir: -1, color: BLUE }, { at: v3(4.35, 0, 7.6), top: 8.2, len: 2.3, h: 0.75, dir: 1, color: 0xc8452c },
  ],
  flames: BOWLS.map((p) => ({ at: p.clone().add(v3(0, 0.86, 0)), size: 1.5, floor: 0 })),
};

export const palastModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, SPEC);

/** Palast fürs Spiel: Ratsfeuer, Rauch und Feuerbecken kommen als Effekte dazu. */
export function buildPalast(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildBronzeYard(kit, daylight, anims, SPEC);
  fireEffects(g, daylight, anims, FIRE, FIRE_R, 1200, { intensity: 11, range: 14 });
  addSoftSmoke(g, daylight, anims, v3(5.9, BACK + 0.6, -6.6), { opacity: 0.14, size: 0.7 });
  return g;
}
