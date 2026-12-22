// Hühnerhof (Epoche 3, r_chickens): kleiner Hof hinter einem hohen Flechtzaun. Hinten das Hühnerhaus auf Stelzen mit Strohdach und Hühnerleitern,
// daneben ein runder Lehmturm mit Kegeldach und Sitzstangen. Davor Nester mit Eiern, ein Sitzgestell, ein Staubbad und verstreutes Korn.
// Auf dem Mast dreht sich ein bronzener Hahn im Wind. Hühner kommen mit Phase 6.8.
// Alles in Metern (Fußabdruck 5,85 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { BLUE, BRONZE, GOLD, jar, LIMESTONE, OCHRE, RED, WOOD, WOOD_DARK, WOOD_LIGHT, type BronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { hurdle, ridgeRoll, thatch, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { litter, trough, WATER } from './landbau';
import { bush } from './natur';
import { frame, pick, pol, range, shade, soft, TAU, v3 } from './teile';
import { basket, boulder, type UrzeitBuilder } from './urzeit';
import { along, gateLeaf, pasture, pastureRim, trail, worn } from './weide';

const { lerp } = THREE.MathUtils;

const R = 5.85, rim = pastureRim(5.6, 0.4), GATE = 0.12, GW = 0.17;
const COOP = v3(-1.55, 0, -2.75), TOWER = v3(2.45, 0, -2.55), DUST = v3(2.2, 0, 2.1), MAST = v3(-3.7, 0, 1.0), EGGS = [0xfff6e6, 0xf6dcb8, 0xffffff, 0xeccaa0];
const bare = (x: number, z: number) => Math.max(trail(x, z, 0.65, 5.5, 0.2, -1, 0.8), worn(x, z, 0.1, -0.7, 3.8, 2.1), worn(x, z, DUST.x, DUST.z, 1.6, 1.3), worn(x, z, COOP.x, COOP.z, 2.8, 2), worn(x, z, TOWER.x, TOWER.z, 1.7, 1.7)) * 0.95;

const egg = (t: UrzeitBuilder, m: BronzeMaterials, at: THREE.Vector3, s: number) => t.b.blob(m.plaster, at, 0.052, 0.068, 0.052, new THREE.Color(pick(EGGS, s)), s, 1, 0, t.hi ? 8 : 4, t.hi ? 6 : 3);

/** Hühnerhaus auf Stelzen: Bretterwände, drei Schlupflöcher mit Leitern, Strohdach. */
function buildCoop(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t, w = 1.75, d = 0.95, y0 = 0.85, y1 = 2.0, ridge = 3.15;
  b.within(frame(COOP, 0.1), () => {
    for (const px of [-w + 0.12, 0, w - 0.12]) for (const f of [-1, 1]) { b.block(m.stone, px, 0.08, f * (d - 0.12), 0.38, 0.2, 0.38, shade(LIMESTONE, px + f), 'y', 0.16); b.block(m.wood, px, 0.5, f * (d - 0.12), 0.17, 0.75, 0.17, shade(WOOD, px * 3 + f), 'y', 0.16); if (hi) b.lathe(m.stone, [[0.2, 0], [0.22, 0.03], [0.09, 0.07]].map(([r, y]) => [r, y + 0.74] as [number, number]), 10, () => shade(LIMESTONE, px)); }
    b.block(m.wood, 0, y0, 0, w * 2 + 0.2, 0.14, d * 2 + 0.2, shade(WOOD_DARK, 2), 'x', 0.1);
    const n = hi ? 16 : 3, hole = (px: number) => [-1.12, 0, 1.12].some((h) => Math.abs(px - h) < 0.2);
    for (const f of [-1, 1]) for (let i = 0; i < n; i++) { const px = lerp(-w, w, (i + 0.5) / n), cut = f > 0 && hi && hole(px); b.block(m.wood, px, cut ? 1.72 : (y0 + y1) / 2 + 0.05, f * d, (w * 2) / n - 0.012, cut ? 0.55 : y1 - y0, 0.07, shade([0xf0c488, 0xe2ae70, 0xf8d49c][i % 3], i + f * 9, 0.08), 'y', 0.1); }
    for (const s of [-1, 1]) { const k = hi ? 9 : 2; for (let i = 0; i < k; i++) { const z = lerp(-d, d, (i + 0.5) / k), h = y1 + (ridge - y1 - 0.15) * (1 - Math.abs(z) / d); b.block(m.wood, s * w, (y0 + h) / 2, z, 0.07, h - y0, (d * 2) / k - 0.012, shade([0xf0c488, 0xe2ae70, 0xf8d49c][i % 3], i + s * 5, 0.08), 'y', 0.1); } for (const f of [-1, 1]) b.block(m.wood, s * w, 1.45, f * d, 0.15, 1.25, 0.15, shade(RED, s + f, 0.05), 'y', 0.15); }
    b.block(m.wood, 0, y1, d, w * 2 + 0.1, 0.12, 0.12, shade(RED, 4), 'x', 0.15);
    for (const h of [-1.12, 0, 1.12]) {
      b.quad(m.wood, v3(h - 0.2, y0 + 0.07, d - 0.12), v3(h + 0.2, y0 + 0.07, d - 0.12), v3(h + 0.2, 1.46, d - 0.12), v3(h - 0.2, 1.46, d - 0.12), new THREE.Color(0x4a3222));
      for (const s of [-1, 1]) b.block(m.wood, h + s * 0.23, 1.16, d + 0.03, 0.07, 0.62, 0.07, shade(BLUE, h + s), 'y', 0.15);
      b.block(m.wood, h, 1.47, d + 0.03, 0.56, 0.08, 0.07, shade(BLUE, h), 'x', 0.15);
    }
    b.block(m.wood, 0, y0 + 0.1, d + 0.22, w * 2, 0.05, 0.38, shade(WOOD_LIGHT, 4), 'x', 0.1);
    for (const [h, e] of [[-1.12, -1.35], [0.56, 0.75]]) { const p = v3(h, y0 + 0.1, d + 0.4), q = v3(e, 0.02, d + 1.55); b.beam(m.wood, q, p, 0.28, 0.05, shade(WOOD_LIGHT, h), { bevel: 0.1 }); if (hi) for (let i = 1; i < 9; i++) { const c = q.clone().lerp(p, i / 9); b.beam(m.wood, c.clone().add(v3(-0.13, 0.05, 0)), c.clone().add(v3(0.13, 0.05, 0)), 0.035, 0.035, shade(WOOD_DARK, i), { bevel: 0 }); } }
    // Dach
    const e = 0.42;
    for (const s of [-1, 1]) thatch(x, (u, k) => v3(s * (u - w - 0.35), lerp(y1 - 0.18, ridge, k) - 0.05 * Math.sin(k * Math.PI), s * lerp(d + e, 0.02, k)), { S: w * 2 + 0.7, closed: false, courses: 4, run: 1.85, thick: 0.15, seed: 6000 + s * 9, density: 0.42, cell: 0.24 });
    ridgeRoll(x, (k) => v3(lerp(-w - 0.38, w + 0.38, k), ridge + 0.04, 0), v3(0, 0, 1), 0.14, 5, 6040);
    // Offene Legenester an der Seite
    b.within(frame(v3(w + 0.05, 0, 0), Math.PI / 2), () => { for (let i = 0; i < 2; i++) { const px = -0.42 + i * 0.84; b.block(m.wood, px, 1.0, 0.24, 0.74, 0.07, 0.46, shade(WOOD_LIGHT, i), 'x', 0.1); b.block(m.wood, px, 1.08, 0.5, 0.74, 0.15, 0.05, shade(RED, i), 'x', 0.1); b.lathe(t.m.straw, [[0.21, 1.03], [0.22, 1.13], [0.17, 1.15], [0.1, 1.09], [0.001, 1.07]], hi ? 18 : 6, (a) => shade(0xe6c67e, Math.floor(a * 4), 0.12)); for (let k = 0; k < 4; k++) egg(t, m, v3(px + Math.sin(k * 1.7) * 0.07, 1.135, 0.24 + Math.cos(k * 1.7) * 0.065), i * 5 + k); } });
  });
}

function buildTower(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t, H = 2.85, rad = (y: number) => 1.02 - y * 0.075;
  b.within(frame(TOWER, -0.25), () => {
    const holes: Array<[number, number]> = [[-0.75, 1.3], [0, 1.3], [0.75, 1.3], [-0.38, 1.85], [0.38, 1.85]];
    b.grid(m.plaster, range(-Math.PI, Math.PI, hi ? 64 : 14), range(0, H, hi ? 30 : 5), (a, y) => ({ p: pol(a, rad(y), y), uv: [a * 1.2, y], c: new THREE.Color(y > 2.5 && y < 2.68 ? RED : y < 0.35 ? 0xb8623e : 0xfbe6be) }), { closed: true });
    b.blob(m.stone, v3(0, 0.04, 0), 1.25, 0.12, 1.25, shade(LIMESTONE, 4), 5, 0.7, 0.05, hi ? 18 : 8, 4);
    if (hi) t.tube(m.wood, range(0, 40, 120).map((k) => pol((k / 40) * TAU, rad(2.3) + 0.004, 2.27 + Math.abs(((k + 0.0001) % 2) - 1) * 0.16)), 0.028, v3(0, 1, 0), new THREE.Color(0x3f7389), { sides: 4 });
    // Schlupflöcher mit wulstigem Rand, unten ein größeres zum Ausmisten
    for (const [a, y, r] of [...holes, [0, 0.42, 0.25]] as Array<[number, number, number?]>) b.within(frame(pol(a, rad(y), y), a, -0.075), () => { const q = r ?? 0.15; b.within(new THREE.Matrix4().makeRotationX(Math.PI / 2), () => b.lathe(m.wood, [[q, 0.012], [0.001, 0.012]], hi ? 18 : 6, () => new THREE.Color(0x4a3020))); if (hi) t.tube(m.plaster, range(0, TAU, 20).map((k) => v3(Math.sin(k) * q, Math.cos(k) * q, 0.01)), 0.035, v3(0, 0, 1), shade(0xb8623e, a * 7), { sides: 6 }); });
    for (const [a, y] of holes) { const c = pol(a, rad(y) - 0.05, y - 0.17), e = pol(a, rad(y) + 0.34, y - 0.17); b.beam(m.wood, c, e, 0.05, 0.05, shade(WOOD, a * 5 + y), { bevel: 0.25 }); }
    b.beam(m.wood, pol(-1.15, 1.18, 1.1), pol(1.15, 1.18, 1.1), 0.05, 0.05, shade(WOOD, 9), { bevel: 0.25 });
    thatch(x, (s, k) => { const a = (s / 9.4) * TAU, r = lerp(1.42, 0.05, k); return pol(a, r, lerp(H - 0.22, H + 1.35, k) - 0.09 * Math.sin(k * Math.PI)); }, { S: 9.4, closed: true, courses: 5, run: 2.0, thick: 0.15, seed: 6100, density: 0.42, cell: 0.26, weight: (k) => 1 - k * 0.8 });
    b.within(frame(v3(0, H + 1.22, 0)), () => { b.lathe(t.m.straw, [[0.2, 0], [0.13, 0.2], [0.07, 0.26], [0.12, 0.4], [0.001, 0.55]], 12, (a) => shade(0xe6c67e, Math.floor(a * 3), 0.1)); t.coil(v3(0, 0.25, 0), v3(0, 1, 0), 0.08, 4, 0.016, 6130); });
  });
}

function buildYard(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  // Sitzgestell wie eine breite Leiter, schräg gestellt
  b.within(frame(v3(-3.35, 0, -0.35), 1.15), () => {
    for (const s of [-1, 1]) { b.beam(m.wood, v3(s * 0.85, 0, 0.6), v3(s * 0.85, 1.55, -0.35), 0.09, 0.09, shade(WOOD, s), { bevel: 0.25 }); b.beam(m.wood, v3(s * 0.85, 0, -0.65), v3(s * 0.85, 1.45, -0.25), 0.08, 0.08, shade(WOOD, s + 4), { bevel: 0.25 }); }
    for (let i = 0; i < 4; i++) { const k = 0.2 + i * 0.25; b.beam(m.wood, v3(-1.05, 1.55 * k, lerp(0.6, -0.35, k) + 0.05), v3(1.05, 1.55 * k, lerp(0.6, -0.35, k) + 0.05), 0.065, 0.065, shade(WOOD_LIGHT, i), { bevel: 0.25 }); }
  });
  // Staubbad: flache Mulde mit feinem Sand
  b.within(frame(DUST), () => {
    b.grid(m.soil, range(0, TAU, hi ? 40 : 10), range(0.001, 1, hi ? 14 : 2), (a, k) => { const x = Math.sin(a) * k * 1.14, z = Math.cos(a) * k * 0.92, n = soft(x * 3 + 20, z * 3 + 20, 620); return { p: v3(x, 0.05 + (hi ? 0.05 * n + 0.03 * k * k : 0.05), z), uv: [x * 0.8, z * 0.8], c: new THREE.Color(0xe6cb9c).lerp(new THREE.Color(0xf4e2bc), n), a: 1 }; }, { closed: true, flip: true });
    for (let i = 0; i < (hi ? 17 : 8); i++) { const a = (i / (hi ? 17 : 8)) * TAU; t.pebble(v3(Math.sin(a) * 1.18, 0.06, Math.cos(a) * 0.95), hi ? 0.19 : 0.34, 0.13, 0.15, 6210 + i); }
  });
  // Trog, Korn, Körbe voller Eier
  b.within(frame(v3(0.2, 0, 0.7), -0.25), () => trough(t, 1.7, 0.2, 6230, 0xe2b45a, 0.62));
  b.within(frame(v3(3.75, 0, 0.35), 1.2), () => trough(t, 1.2, 0.22, 6240, WATER, 0.66));
  if (hi) for (let i = 0; i < 260; i++) { const a = hash01(i * 3) * TAU, r = Math.sqrt(hash01(i * 3 + 1)) * 1.35, p = v3(-0.7 + Math.sin(a) * r, 0.035, 2.3 + Math.cos(a) * r * 0.8); b.blob(t.m.straw, p, 0.022, 0.012, 0.014, new THREE.Color(pick([0xf0c860, 0xe0ac44, 0xf8dc90], i)), i, 1, 0, 4, 3); }
  for (const [i, [px, pz, r]] of ([[-1.9, 3.85, 0.36], [-2.6, 3.4, 0.3]] as const).entries()) b.within(frame(v3(px, 0, pz)), () => { basket(t, r, 0.3, 6250 + i, false, i ? RED : OCHRE); for (let k = 0; k < 15; k++) { const a = k * 2.4, q = Math.sqrt(k / 15) * r * 0.78; egg(t, m, v3(Math.sin(a) * q, 0.33 - q * 0.1, Math.cos(a) * q), k + i * 7); } });
  jar(b, m, v3(3.75, 0, -1.0), 0.8, 6270, { band: BLUE }); jar(b, m, v3(4.15, 0, -0.45), 0.55, 6271, { band: RED });
  bush(t, v3(-4.35, 0, -1.9), 0.75, 1.15, 6280); bush(t, v3(3.65, 0, 3.1), 0.6, 0.9, 6281);
  boulder(t, v3(-3.1, 0.12, 2.6), 0.42, 0.3, 0.36, 6290, { moss: 0.5 });
  litter(t, x, 170, (i) => v3(lerp(-3.4, 2.4, hash01(i * 3 + 5)), 0, lerp(-1.4, 0.4, hash01(i * 3 + 6))), 6300, 0.24);
  // Flechtzaun, hoch genug gegen den Fuchs
  hurdle(x, along(rim, GATE + GW, GATE - GW + TAU), (TAU - GW * 2) * 5.35, 1.35, 6400);
  for (const s of [-1, 1]) { const p = pol(GATE + s * GW, rim(GATE + s * GW), 0); b.block(m.wood, p.x, 0.95, p.z, 0.22, 1.9, 0.22, shade(RED, s), 'y', 0.16); b.blob(m.bronze, p.clone().setY(2.0), 0.14, 0.15, 0.14, new THREE.Color(BRONZE), 3, 1, 0, hi ? 12 : 5, hi ? 8 : 3); }
  const g = pol(GATE - GW, rim(GATE - GW), 0); gateLeaf(t, m, g.clone().add(v3(0.12, 0, 0)), 1.0, 1.55, 1.3, 6500, 0xc88850);
  b.beam(m.wood, MAST.clone().setY(-0.05), MAST.clone().setY(3.95), 0.12, 0.12, shade(RED, 3), { bevel: 0.25, w1: 0.08, h1: 0.08 });
  for (const i of [0, 1]) b.beam(m.bronze, MAST.clone().add(v3(i ? 0 : -0.3, 3.7, i ? -0.3 : 0)), MAST.clone().add(v3(i ? 0 : 0.3, 3.7, i ? 0.3 : 0)), 0.03, 0.03, new THREE.Color(BRONZE), { bevel: 0 });
}

/** Bronzener Hahn als flache, gewölbte Figur; Kamm und Kehllappen rot. */
function rooster(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t, c = (h: number) => new THREE.Color(h), nu = hi ? 14 : 6, nv = hi ? 8 : 4;
  b.lathe(m.bronze, [[0.05, 0], [0.05, 0.16], [0.001, 0.2]], 10, () => c(BRONZE));
  for (const z of [-0.035, 0.035]) b.beam(m.bronze, v3(0, 0.1, 0), v3(0.02, 0.36, z), 0.03, 0.03, c(GOLD), { bevel: 0 });
  b.blob(m.bronze, v3(0, 0.46, 0), 0.32, 0.17, 0.09, c(0xe8a95c), 1, 1, 0, nu, nv);
  t.tube(m.bronze, [v3(0.16, 0.48, 0), v3(0.3, 0.62, 0), v3(0.33, 0.82, 0)], (k) => 0.12 - k * 0.055, v3(0, 0, 1), c(GOLD), { sides: hi ? 9 : 5 });
  b.blob(m.bronze, v3(0.35, 0.86, 0), 0.085, 0.08, 0.06, c(GOLD), 2, 1, 0, nu, nv);
  b.beam(m.bronze, v3(0.4, 0.86, 0), v3(0.54, 0.83, 0), 0.05, 0.05, c(0xf0c050), { bevel: 0, w1: 0.01, h1: 0.01 });
  for (let i = 0; i < 4; i++) b.blob(m.wood, v3(0.27 + i * 0.05, 0.955 + Math.sin(i + 0.6) * 0.025, 0), 0.035, 0.06, 0.02, c(0xd8432c), i, 1, 0, 7, 5);
  b.blob(m.wood, v3(0.41, 0.755, 0), 0.03, 0.05, 0.02, c(0xd8432c), 9, 1, 0, 7, 5);
  for (let i = 0; i < 6; i++) t.tube(m.bronze, range(0, 1, hi ? 8 : 3).map((k) => { const a = 0.55 + i * 0.27, r = 0.62 - i * 0.03; return v3(-0.22 - Math.sin(k * 1.9) * r * Math.sin(a) * 0.62, 0.48 + Math.sin(k * 2.5) * r * Math.cos(a - 0.45) * 0.75, (i % 2 - 0.5) * 0.03); }), (k) => 0.045 * (1 - k * 0.75), v3(0, 0, 1), c(i % 2 ? 0xd98a44 : 0x7fb09a), { sides: hi ? 6 : 3 });
}

const SPEC: BronzeYard = {
  key: 'huehnerhof', distance: 55,
  fill: (t, m, x) => { pasture(t, R, rim, bare, 4200, 6600); buildCoop(t, m, x); buildTower(t, m, x); buildYard(t, m, x); },
  flags: [{ at: v3(4.45, 0, 1.75), top: 3.6, len: 1.1, h: 0.38, dir: -1, color: 0xc8452c }],
  flames: [],
  moving: [{ name: 'wetterhahn', at: MAST.clone().setY(3.93), build: rooster, move: (o, t) => { o.rotation.y = 0.5 + 0.75 * Math.sin(t * 0.31) + 0.22 * Math.sin(t * 1.13); } }],
};

export const huehnerhofModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, SPEC);
export const buildHuehnerhof = (kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group => buildBronzeYard(kit, daylight, anims, SPEC);
