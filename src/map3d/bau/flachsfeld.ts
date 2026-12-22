// Flachsfeld (Epoche 3, r_flax): Lein in allen Zuständen. Hinten links blüht er blau im Wind, rechts daneben ist er reif und strohgelb,
// davor stehen die gerauften Garben auf dem Stoppelfeld. Vorn wird verarbeitet: Röstgrube mit Bündeln im Wasser, Trockengestell, Flachsbrechen
// und Hechel. Rechts die kleine Flachshütte, an der gebleichte Leinenbahnen wehen.
// Alles in Metern (Fußabdruck 9,85 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { BLUE, brazier, BRONZE, jar, LIMESTONE, OCHRE, RED, WOOD, WOOD_DARK, WOOD_LIGHT, type BronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { daubStripe, daubWall, doorFrame, flatWall, hurdle, lashing, ridgeRoll, stalk, thatch, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner } from './krieger';
import { sheaf } from './lager';
import { blowWind, crop, cropWind, furrows, litter, still, stook } from './landbau';
import { frame, pick, pol, range, shade, soft, TAU, v3 } from './teile';
import { boulder, yard, type UrzeitBuilder } from './urzeit';
import { along, pastureGate, pastureRim, trail, worn } from './weide';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 9.85, rim = pastureRim(9.55, 0.15), GATE = 0.05, GW = 0.14;
const HUT = v3(5.7, 0, 0.7), PIT = v3(-4.7, 0, 4.5), BOWL = v3(2.55, 0, 6.6), FLAG = v3(-2.4, 0, 7.6);
const STEM = [0x74a050, 0x86ae58, 0x689448], BLOSSOM = [0x5f7ff0, 0x7393fa, 0x4f6ce2, 0x8aa6ff], DRY = [0xe8c878, 0xdab862, 0xf2d68e], POD = [0xc89850, 0xdcae62, 0xb8863e];

// ── Aufteilung ──────────────────────────────────────
const inner = (x: number, z: number) => rim(Math.atan2(x, z)) - 0.55 - Math.hypot(x, z);
const wob = (x: number, z: number, n: number) => (soft(x * 0.9 + 30, z * 0.9 + 30, n) - 0.5) * 0.4;
const bloom = (x: number, z: number) => Math.min(inner(x, z), 1.6 - x + wob(x, z, 921), 0.35 - z + wob(x, z, 922));
const ripe = (x: number, z: number) => Math.min(inner(x, z), x - 2.15 + wob(x, z, 921), -2.1 - z + wob(x, z, 923));
const stubble = (x: number, z: number) => Math.min(inner(x, z), z - 0.45, 2.75 - z, 2.6 - x + wob(x, z, 924));
const work = (x: number, z: number) => Math.max(trail(x, z, 0.5, 9.2, 0.6, 3.4, 0.9), worn(x, z, 0.8, 4.6, 6.4, 2.6), worn(x, z, HUT.x - 0.4, HUT.z + 0.4, 3.4, 3.2), trail(x, z, 1.9, 3.5, 1.9, -7, 0.35));

/** Lein: feine Stängel mit schmalen Blättchen und offenen blauen Blüten, die sich mit dem Halm im Wind neigen. */
function flax(t: UrzeitBuilder, box: [number, number, number, number], inside: (x: number, z: number) => number, density: number, seed: number) {
  const { b, hi } = t, mat = cropWind(), [x0, z0, x1, z1] = box, H = (x: number, z: number) => 0.78 * (0.88 + 0.24 * soft(x * 0.5 + 40, z * 0.5 + 40, 931)), step = hi ? 0.3 : 0.7;
  const drift = (x: number, z: number) => smoothstep(soft(x * 0.55 + 80, z * 0.55 + 80, 932), 0.22, 0.58);
  const xs = range(x0, x1, Math.ceil((x1 - x0) / step)), zs = range(z1, z0, Math.ceil((z1 - z0) / step));
  b.grid(mat, xs, zs, (x, z) => {
    const d = inside(x, z), k = hi ? smoothstep(d, 0.25, 0.8) : smoothstep(d, -0.05, 0.4), s = Math.round(x * 40) * 3 + Math.round(z * 40) * 7, c = pick(STEM, s);
    if (!hi) c.lerp(pick(BLOSSOM, s + 2), 0.35 + 0.35 * drift(x, z));
    return { p: v3(x, H(x, z) * (hi ? 0.55 : 0.98) * k, z), uv: [0, k * 0.6], c: c.multiplyScalar(hi ? 0.36 + 0.14 * hash01(s) : 0.7 + 0.22 * k) };
  }, { skip: (x, z) => inside(x, z) < -step * 0.45 });
  const put = (p: THREE.Vector3, n: THREE.Vector3, k: number, c: THREE.Color, s: number) => b.vertex(mat, p, n, 0, k, c, s), n = Math.round((x1 - x0) * (z1 - z0) * density * (hi ? 1 : 0.075));
  for (let i = 0; i < n; i++) {
    const s = seed + i * 11, x = lerp(x0, x1, hash01(s)), z = lerp(z0, z1, hash01(s + 1)), d = inside(x, z);
    if (d < 0.02 || (hi && hash01(s + 2) < 0.25 * smoothstep(d, 0.4, 1.8))) continue;
    const h = H(x, z) * (0.84 + hash01(s + 3) * 0.32), a = hash01(s + 4) * TAU, f = pol(a, 1, 0), side = v3(f.z, 0, -f.x), p = v3(x, 0, z), q = v3(x, h, z).addScaledVector(f, h * 0.12), up = v3(f.x * 0.3, 1, f.z * 0.3).normalize(), c = pick(STEM, s + 5), open = hash01(s + 6) < 0.3 + 0.65 * drift(x, z), bc = pick(BLOSSOM, s + 7);
    if (!hi) { const e = v3(x, h * 0.62, z); put(e.clone().addScaledVector(side, -0.1), up, 0.6, open ? bc : c, 0.9); put(e.clone().addScaledVector(side, 0.1), up, 0.6, open ? bc : c, 0.9); put(q.setY(h * 1.12), up, 1, open ? bc : c, 1.2); continue; }
    put(p.clone().addScaledVector(side, -0.009), up, 0, c, 0.55); put(p.clone().addScaledVector(side, 0.009), up, 0, c, 0.55); put(q, up, 1, c, 1.05);
    for (let e = 0; e < 3; e++) { const l = p.clone().lerp(q, 0.35 + e * 0.2), o = pol(a + e * 2.2, 1, 0.55).normalize(), sd = v3(o.z, 0, -o.x).multiplyScalar(0.011); put(l.clone().add(sd), up, 0.4 + e * 0.2, c, 0.85); put(l.clone().sub(sd), up, 0.4 + e * 0.2, c, 0.85); put(l.clone().addScaledVector(o, 0.13), up, 0.4 + e * 0.2, c, 1.2); }
    if (!open) { const o = q.clone().add(v3(0, 0.06, 0)); put(q.clone().addScaledVector(side, -0.018), up, 1, c, 1.2); put(q.clone().addScaledVector(side, 0.018), up, 1, c, 1.2); put(o, up, 1, bc, 1.1); continue; }
    for (let e = 0; e < 5; e++) { const r = pol(a + e * 1.2566, 1, 0.42), w = pol(a + e * 1.2566 + 1.57, 0.034, 0), mid = q.clone().addScaledVector(r, 0.058), l = mid.clone().sub(w), g = mid.clone().add(w); put(q, up, 1, bc, 0.72); put(l, up, 1, bc, 1.05); put(g, up, 1, bc, 1.05); put(l, up, 1, bc, 1.05); put(mid.addScaledVector(r, 0.03), up, 1, bc, 1.22); put(g, up, 1, bc, 1.05); }
  }
}

function buildSoil(t: UrzeitBuilder, x: Ctx) {
  const { hi } = t;
  const edge = (px: number, pz: number) => Math.hypot(px, pz) / (R * 0.985);
  yard(t, R, (a) => rim(a) + 0.2, (px, pz, c) => { if (Math.max(bloom(px, pz), ripe(px, pz), stubble(px, pz)) > -0.15) c.lerp(new THREE.Color(0x9a7048), 0.6); }, 1, (px, pz) => { const field = Math.max(bloom(px, pz), ripe(px, pz), stubble(px, pz)); return Math.max(field > -0.2 ? 1 : 0, work(px, pz) * 0.95) * (1 - smoothstep(edge(px, pz), 0.93, 1)); });
  furrows(t, [-9, 0.4, 2.7, 2.8], stubble, 0.42, 0.05, 941, 0xb08a58);
  for (let i = 0; i < (hi ? 2600 : 260); i++) { const s = 9420 + i * 5, px = lerp(-8.8, 2.6, hash01(s)), pz = lerp(0.5, 2.7, hash01(s + 1)); if (stubble(px, pz) < 0.1) continue; const a = hash01(s + 2) * TAU, p = v3(px, 0.04, pz); stalk(x, p, p.clone().add(v3(Math.sin(a) * 0.03, 0.09 + hash01(s + 3) * 0.08, Math.cos(a) * 0.03)), v3(Math.cos(a), 0, -Math.sin(a)), pol(a, 1, 0.5).normalize(), hi ? 0.014 : 0.12, pick(DRY, s), 0.7, 1.1); }
  for (let i = 0; i < 6; i++) stook(t, v3(-7.1 + i * 1.62, 0.04, 1.6 + (i % 2) * 0.35 - 0.15), i, 5, 9500 + i * 40);
}

/** Röstgrube: im Wasser lösen sich die Fasern vom Stängel. */
function buildPit(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t, rx = 2.1, rz = 1.35;
  b.within(frame(PIT, 0.25), () => {
    b.quad(still(t), v3(-rx, 0.13, rz), v3(rx, 0.13, rz), v3(rx, 0.13, -rz), v3(-rx, 0.13, -rz), new THREE.Color(0x5b8a86));
    const step = hi ? 0.46 : 1.0;
    const wall = (p: THREE.Vector3, q: THREE.Vector3, s: number) => { const n = Math.round(p.distanceTo(q) / step), d = q.clone().sub(p), ry = Math.atan2(-d.z, d.x); for (let i = 0; i < n; i++) b.within(frame(p.clone().lerp(q, (i + 0.5) / n), ry + (hash01(s + i) - 0.5) * 0.08), () => b.block(m.stone, 0, 0.15 + hash01(s + i) * 0.03, 0, (p.distanceTo(q) / n) * 0.97, 0.36, 0.44, shade(LIMESTONE, s + i, 0.12), 'x', 0.14)); };
    wall(v3(-rx - 0.2, 0, rz + 0.18), v3(rx + 0.2, 0, rz + 0.18), 1); wall(v3(rx + 0.2, 0, -rz - 0.18), v3(-rx - 0.2, 0, -rz - 0.18), 20); wall(v3(rx + 0.18, 0, rz), v3(rx + 0.18, 0, -rz), 40); wall(v3(-rx - 0.18, 0, -rz), v3(-rx - 0.18, 0, rz), 60);
    for (let i = 0; i < 6; i++) b.within(frame(v3(-1.55 + i * 0.52, 0.15, 0.95), i * 0.03, -Math.PI / 2), () => sheaf(t, 1.75, 0.2, 9600 + i * 31, { gold: false, blades: 18, ties: [0.3, 0.7] }));
    // beschwert mit Balken und Steinen
    for (const z of [-0.45, 0.4]) b.beam(m.wood, v3(-1.95, 0.4, z), v3(1.35, 0.38, z + 0.05), 0.11, 0.11, shade(WOOD, z), { bevel: 0.25 });
    for (const [i, px] of [-1.4, -0.3, 0.8].entries()) boulder(t, v3(px, 0.5, 0.02 + (i % 2) * 0.15), 0.3, 0.17, 0.22, 9650 + i);
  });
}

function buildWorkplace(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  // Trockengestell mit aufgehängten Flachsbündeln
  b.within(frame(v3(-0.55, 0, 4.0), 0.12), () => {
    for (const s of [-1, 1]) for (const f of [-1, 1]) b.beam(m.wood, v3(s * 1.45, 0, f * 0.5), v3(s * 1.45, 1.95, -f * 0.06), 0.09, 0.09, shade(WOOD, s + f), { bevel: 0.25 });
    b.beam(m.wood, v3(-1.75, 1.82, 0), v3(1.75, 1.82, 0), 0.1, 0.1, shade(RED, 4), { bevel: 0.25 });
    for (const s of [-1, 1]) lashing(x, v3(s * 1.45, 1.82, 0), v3(1, 0, 0), 0.09, 9700 + s);
    const n = hi ? 9 : 6;
    for (let i = 0; i < n; i++) { const px = lerp(-1.2, 1.2, i / (n - 1)), c = [0xe8c47c, 0xdcb468, 0xf2d698][i % 3]; b.within(frame(v3(px, 1.86, 0)), () => { for (const f of [-1, 1]) { t.tube(m.wood, [v3(0, 0.02, 0), v3(0, -0.12, f * 0.09), v3(0, -0.95 - (i % 3) * 0.08, f * 0.13)], (k) => 0.05 + k * 0.05, v3(1, 0, 0), shade(c, i), { sides: hi ? 7 : 4 }); if (hi) for (let e = 0; e < 60; e++) { const a = e * 2.4; t.blade(t.m.straw, v3(Math.sin(a) * 0.09, -0.35 - hash01(e + i) * 0.55, f * 0.12 + Math.cos(a) * 0.09), v3(Math.sin(a) * 0.12, -1, Math.cos(a) * 0.12).normalize(), 0.3, 0.014, v3(Math.sin(a), 0, Math.cos(a)), shade(c, e, 0.1), 0.9, 1.1); } } }); }
  });
  // Flachsbreche: Holzmesser schlagen zwischen zwei Leisten
  b.within(frame(v3(2.35, 0, 4.0), -0.5), () => {
    for (const s of [-1, 1]) for (const f of [-1, 1]) b.beam(m.wood, v3(s * 0.62, 0, f * 0.27), v3(s * 0.52, 0.72, f * 0.13), 0.1, 0.1, shade(WOOD_DARK, s + f), { bevel: 0.25 });
    for (const f of [-1, 0, 1]) b.block(m.wood, 0, 0.8, f * 0.13, 1.45, 0.2, 0.05, shade(WOOD_LIGHT, f), 'x', 0.15);
    for (const f of [-0.5, 0.5]) b.beam(m.wood, v3(-0.68, 0.84, f * 0.13), v3(0.78, 1.34, f * 0.13), 0.15, 0.045, shade(RED, f), { bevel: 0.2 });
    b.beam(m.wood, v3(0.68, 1.3, 0), v3(1.02, 1.42, 0), 0.07, 0.07, shade(WOOD, 3), { bevel: 0.25 });
    b.within(frame(v3(0.1, 0.93, -0.75), 0, Math.PI / 2 - 0.04), () => sheaf(t, 1.3, 0.09, 9720, { gold: true, blades: 14, ties: [] }));
  });
  // Hechel: Brett mit bronzenen Zinken, daneben der ausgekämmte Zopf
  b.within(frame(v3(3.7, 0, 5.1), -0.55), () => {
    b.block(m.wood, 0, 0.5, 0, 1.3, 0.09, 0.5, shade(WOOD_LIGHT, 7), 'x', 0.12);
    for (const s of [-1, 1]) for (const f of [-1, 1]) b.beam(m.wood, v3(s * 0.55, 0, f * 0.22), v3(s * 0.5, 0.48, f * 0.16), 0.07, 0.07, shade(WOOD, s * f), { bevel: 0.25 });
    if (hi) for (let i = 0; i < 35; i++) b.beam(m.bronze, v3(-0.42 + (i % 7) * 0.05, 0.54, -0.1 + Math.floor(i / 7) * 0.05), v3(-0.42 + (i % 7) * 0.05, 0.7, -0.1 + Math.floor(i / 7) * 0.05), 0.012, 0.012, new THREE.Color(BRONZE), { bevel: 0, w1: 0.003, h1: 0.003 }); else b.block(m.bronze, -0.27, 0.6, 0, 0.32, 0.12, 0.22, new THREE.Color(BRONZE), 'x', 0);
    for (let i = 0; i < 3; i++) t.tube(m.wood, range(0, 1, hi ? 14 : 3).map((k) => v3(0 + k * 0.52, 0.59 + (i === 2 ? 0.07 : 0), -0.14 + i * 0.13 + Math.sin(k * 14) * 0.02 - (i === 2 ? 0.2 : 0))), (k) => 0.055 * (1 - Math.pow(k, 3) * 0.7) * (1 + Math.sin(k * 40) * 0.12), v3(0, 1, 0), shade(0xfbe6b0, i, 0.05), { sides: hi ? 7 : 4 });
  });
  litter(t, x, 190, (i) => v3(lerp(0.8, 4.4, hash01(i * 3 + 5)), 0, lerp(3.3, 5.9, hash01(i * 3 + 6))), 9740, 0.22);
}

function buildHut(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b } = t, w = 1.75, d = 1.3, h = 1.95, ridge = 3.6;
  b.within(frame(HUT, -0.62), () => {
    const door = { s: w, y: 0, w: 0.95, h: 1.62, door: true }, front = flatWall(v3(-w, 0, d), v3(w, 0, d)), off = (s: number) => Math.abs(s - w) < 0.6;
    b.block(m.stone, 0, 0.06, 0, w * 2 + 0.4, 0.2, d * 2 + 0.4, shade(LIMESTONE, 2), 'x', 0.12);
    daubWall(x, front, { s0: 0, s1: w * 2, top: h, seed: 9800, holes: [door] });
    doorFrame(x, front, door, 9805);
    for (const [i, wall] of [flatWall(v3(w, 0, d), v3(w, 0, -d)), flatWall(v3(w, 0, -d), v3(-w, 0, -d)), flatWall(v3(-w, 0, -d), v3(-w, 0, d))].entries()) daubWall(x, wall, { s0: 0, s1: i === 1 ? w * 2 : d * 2, top: (s: number) => (i === 1 ? h : h + (ridge - h - 0.2) * (1 - Math.abs(s - d) / d)), seed: 9810 + i * 7 });
    daubStripe(x, front, 0, w * 2, 1.78, 0.1, BLUE, () => false, 0.09); daubStripe(x, front, 0, w * 2, 0.36, 0.09, OCHRE, off);
    for (const s of [-1, 1]) thatch(x, (u, k) => v3(s * (u - w - 0.4), lerp(h - 0.22, ridge, k) - 0.06 * Math.sin(k * Math.PI), s * lerp(d + 0.5, 0.02, k)), { S: w * 2 + 0.8, closed: false, courses: 5, run: 2.5, thick: 0.17, seed: 9830 + s * 9, density: 0.4, cell: 0.26 });
    ridgeRoll(x, (k) => v3(lerp(-w - 0.44, w + 0.44, k), ridge + 0.04, 0), v3(0, 0, 1), 0.16, 5, 9850);
    jar(b, m, v3(1.35, 0, d + 0.5), 0.85, 9860, { band: BLUE }); jar(b, m, v3(1.85, 0, d + 0.85), 0.6, 9861, { band: RED });
    for (let i = 0; i < 3; i++) b.within(frame(v3(-1.35 + i * 0.36, 0.1, d + 0.42), i, -0.2), () => sheaf(t, 1.15, 0.15, 9870 + i * 31, { gold: true, blades: 22, ties: [0.45] }));
  });
}

const LINES = [v3(6.75, 0, 4.35), v3(4.45, 0, 7.0)];
const SPEC: BronzeYard = {
  key: 'flachsfeld', distance: 66,
  fill: (t, m, x) => {
    buildSoil(t, x);
    flax(t, [-9, -9.2, 2, 0.7], bloom, 78, 90000);
    crop(t, [1.7, -9.2, 8.4, -1.8], ripe, { h: 0.86, density: 88, stem: DRY, ear: POD, seed: 91000, row: 0.22 });
    buildPit(t, m); buildWorkplace(t, m, x); buildHut(t, m, x);
    hurdle(x, along(rim, GATE + GW, GATE - GW + TAU), (TAU - GW * 2) * 9.1, 0.68, 9900);
    pastureGate(t, m, pol(GATE - GW, rim(GATE - GW), 0), pol(GATE + GW, rim(GATE + GW), 0), 2.35, 9950);
    for (const [i, p] of LINES.entries()) t.b.beam(m.wood, p.clone().setY(-0.05), p.clone().setY(2.35), 0.12, 0.12, shade(RED, i), { bevel: 0.25 });
    t.tube(t.m.rope, range(0, 1, 6).map((k) => LINES[0].clone().lerp(LINES[1], k).setY(2.22 - 0.1 * Math.sin(k * Math.PI))), 0.018, v3(0, 1, 0), new THREE.Color(0xe2bc84), { sides: 4 });
    t.b.beam(m.wood, FLAG.clone().setY(-0.05), FLAG.clone().setY(3.2), 0.13, 0.13, shade(RED, 3), { bevel: 0.25 });
    brazier(t.b, m, BOWL);
  },
  flags: [{ at: v3(-8.2, 0, 3.2), top: 4.3, len: 1.5, h: 0.5, dir: 1, color: 0x4f6ce2 }],
  flames: [{ at: BOWL.clone().add(v3(0, 0.86, 0)), size: 1.15 }],
  moving: [
    { name: 'banner', at: FLAG.clone().add(v3(0, 3.0, 0.14)), build: (t) => banner(t, 1.0, 1.35, { ground: 0xfaf0d8, motif: 'flax', ink: 0x4f6ce2, trim: 0x3f7389 }, 9960), move: (o, t) => { o.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0); } },
    ...[0.2, 0.5, 0.8].map((k, i) => ({
      name: `leinen${i}`, at: LINES[0].clone().lerp(LINES[1], k).setY(2.22 - 0.1 * Math.sin(k * Math.PI)), ry: Math.atan2(LINES[0].z - LINES[1].z, LINES[1].x - LINES[0].x),
      build: (t: UrzeitBuilder, m: BronzeMaterials) => {
        const w = 0.42, L = [1.75, 1.5, 1.65][i], nx = t.hi ? 8 : 2, ny = t.hi ? 16 : 3;
        t.b.grid(m.cloth, range(-w, w, nx), range(-L, 0, ny), (px, y) => ({ p: v3(px, y, 0.05 * Math.sin(px * 7 + i) * (-y / L)), uv: [px, y], c: new THREE.Color(y < -L + 0.22 && y > -L + 0.1 ? [BLUE, RED, OCHRE][i] : [0xfffaf0, 0xf8ecd0, 0xffffff][i]) }));
      },
      move: (o: THREE.Object3D, t: number) => { o.rotation.x = 0.16 * Math.sin(t * 1.4 + i * 0.9) + 0.06 * Math.sin(t * 3.3 + i * 2); },
    })),
  ],
};

export const flachsfeldModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, SPEC);
export function buildFlachsfeld(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group { blowWind(anims); return buildBronzeYard(kit, daylight, anims, SPEC); }
