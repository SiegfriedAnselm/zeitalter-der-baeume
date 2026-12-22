// Schafhirte (Epoche 3, r_pasture): Schafweide hinter einer Feldsteinmauer. Links hinten die runde Hirtenhütte aus aufgeschichteten Steinen,
// rechts der Schafstall mit Strohdach und einem Nachtpferch aus Flechthürden. Vorn wird geschoren: Schurbank, Bronzescheren, Vliese,
// Wollsäcke. Dazu Steintränke, Käsebord, Aussichtsfelsen und Ölbaum. Die Schafe kommen mit Phase 6.8.
// Alles in Metern (Fußabdruck 9,8 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { BLUE, brazier, BRONZE, CREAM, GOLD, jar, LIMESTONE, OCHRE, oliveTree, RED, STONE_TONES, WOOD, WOOD_DARK, WOOD_LIGHT, type Body, type BronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { hurdle, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner } from './krieger';
import { hayRack, trough, WATER } from './landbau';
import { woolSack } from './scheune';
import { frame, pick, pol, range, shade, TAU, v3 } from './teile';
import { basket, boulder, hide, overLog, type UrzeitBuilder } from './urzeit';
import { along, fieldWall, openShed, pasture, pastureGate, pastureRim, trail, worn } from './weide';

const { lerp } = THREE.MathUtils;

const R = 9.8, rim = pastureRim(9.55, 0.3), GATE = 0.08, GW = 0.15;
const HUT = v3(-5.0, 0, -4.1), SHED: Body = { x0: -1.4, x1: 5.5, z0: -6.9, z1: -4.5, top: 2.0 };
const BOWL = v3(-2.0, 0, 6.1), SHEAR = v3(-4.7, 0, 3.3), FLAG = v3(2.75, 0, 7.5);
const bare = (x: number, z: number) => Math.max(
  trail(x, z, 0.75, 9.3, 0.4, 3.5, 0.7), trail(x, z, 0.4, 3.5, 1.6, -2, 0.6), trail(x, z, 0.3, 3.2, HUT.x + 1, HUT.z + 2.4, 0.45), worn(x, z, 2.0, -3.4, 4.3, 2.0),
  worn(x, z, HUT.x, HUT.z, 2.9, 2.9), worn(x, z, SHEAR.x, SHEAR.z, 2.4, 2.0) * 0.95, worn(x, z, 6.2, 1.4, 1.5, 2.1) * 0.9, worn(x, z, BOWL.x, BOWL.z, 1.1, 1.0) * 0.8,
);

/** Runde Hütte aus überkragenden Steinringen, oben ein Schlussstein mit Widderhörnern. */
function buildHut(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t, H = 3.9, rad = (y: number) => (y < 1.5 ? 2.0 - y * 0.06 : 1.91 * Math.pow(Math.max(0, 1 - Math.pow((y - 1.5) / (H - 1.42), 1.55)), 0.72)), door = { a: 0.36, h: 1.62 };
  b.within(frame(HUT, 0.62), () => {
    const c = hi ? 0.25 : 0.65, rows = Math.floor(H / c);
    b.grid(m.stone, range(0, TAU, hi ? 32 : 10), range(0, H * 0.985, hi ? 14 : 5), (a, y) => ({ p: pol(a, rad(y) * 0.93, y), uv: [a * 2, y], c: new THREE.Color(0xa58a68) }), { closed: true, skip: (a, y) => y < door.h && Math.abs(((a + Math.PI) % TAU) - Math.PI) < door.a - (hi ? 0.02 : 0.3) });
    for (let j = 0; j < rows; j++) {
      const y = (j + 0.5) * c, r = rad(y), n = Math.max(5, Math.round((TAU * r) / (hi ? 0.46 : 1.0))), band = y > 1.55 && y < 1.55 + c;
      for (let i = 0; i < n; i++) {
        const s = 8000 + j * 61 + i * 3, a = ((i + (j % 2) * 0.5 + (hash01(s) - 0.5) * 0.2) / n) * TAU, q = ((a + Math.PI) % TAU) - Math.PI;
        if (y < door.h && Math.abs(q) < door.a + 0.03) continue;
        const slope = Math.atan2(rad(y - 0.1) - rad(y + 0.1), 0.2);
        b.within(frame(pol(a, r * 0.98, y), a, -slope * 0.8), () => b.blob(m.stone, v3(0, 0, 0), ((TAU * r) / n) * 0.57, c * 0.62, 0.2, band ? shade(0xf6ead0, s, 0.05) : pick(STONE_TONES, s), s, 0.72, hi ? 0.04 : 0, hi ? 8 : 5, hi ? 5 : 3));
      }
    }
    b.blob(m.stone, v3(0, H, 0), 0.42, 0.16, 0.42, shade(LIMESTONE, 3), 4, 0.8, 0.03, 12, 6);
    for (const s of [-1, 1]) t.tube(m.wood, range(0, 1, hi ? 16 : 5).map((k) => { const a = k * 4.9 + 0.5, r = 0.32 * (1 - k * 0.6); return v3(s * (0.3 - Math.cos(a) * r + 0.12 * k), H + 0.32 + Math.sin(a) * r, 0.12 * k); }), (k) => 0.085 * (1 - k * 0.72), v3(0, 0, 1), shade(CREAM, s, 0.03), { sides: hi ? 9 : 4 });
    // Tür: Rahmen, halb zurückgeschlagenes Fell, dunkler Raum
    const z = 1.98, w = 0.66;
    for (const s of [-1, 1]) b.block(m.wood, s * w, 0.84, z - 0.05, 0.17, 1.7, 0.4, shade(RED, s, 0.05), 'y', 0.12);
    b.block(m.wood, 0, 1.78, z - 0.08, 1.75, 0.24, 0.5, shade(WOOD_DARK, 4), 'x', 0.1);
    b.quad(m.wood, v3(-w, 0.02, z - 0.6), v3(w, 0.02, z - 0.6), v3(w, 1.7, z - 0.75), v3(-w, 1.7, z - 0.75), new THREE.Color(0x4a3426));
    b.within(frame(v3(-0.26, 0.94, z - 0.12), 0.12), () => hide(t, 0.5, 1.0, [0xf6ecd6, 0xffffff, 0xd9c4a0], 8400, { hairs: 700, ties: false }));
    b.block(m.stone, 0, 0.05, z + 0.32, 1.5, 0.12, 0.6, shade(LIMESTONE, 6), 'x', 0.14);
  });
  // Käsebord neben der Hütte
  b.within(frame(v3(HUT.x + 2.75, 0, HUT.z + 0.75), 0.5), () => {
    for (const s of [-1, 1]) for (const f of [-1, 1]) b.block(m.wood, s * 0.72, 0.62, f * 0.22, 0.08, 1.25, 0.08, shade(WOOD, s + f), 'y', 0.2);
    for (const y of [0.42, 0.95]) { b.block(m.wood, 0, y, 0, 1.6, 0.06, 0.54, shade(WOOD_LIGHT, y * 9), 'x', 0.15); for (let i = 0; i < 4; i++) for (let k = 0; k < (y > 0.5 ? 2 : 1 + (i % 2)); k++) b.within(frame(v3(-0.54 + i * 0.36, y + 0.03 + k * 0.125, 0.02)), () => b.lathe(m.stone, [[0.15, 0], [0.16, 0.03], [0.16, 0.09], [0.15, 0.12], [0.001, 0.12]], 15, () => shade([0xf8e6b4, 0xf0cf86, 0xfdf1d0][(i + k) % 3], i + k * 5, 0.05))); }
    b.block(m.wood, 0, 1.3, 0, 1.75, 0.05, 0.75, shade(RED, 5), 'x', 0.15);
  });
  jar(b, m, v3(HUT.x + 1.95, 0, HUT.z + 2.1), 0.72, 8420, { band: BLUE }); jar(b, m, v3(HUT.x + 2.5, 0, HUT.z + 2.35), 0.5, 8421, { band: RED });
}

function buildFold(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  openShed(t, m, x, SHED, { ridge: 4.0, roof: 'straw', seed: 8100, bays: 4, wall: 0xf3d6a4, band: 0x9c5a34, motif: 'ram', ink: 0x8c4a2c, windows: [-2.2, 0, 2.2] });
  // Nachtpferch aus Hürden, vorn offen
  const z = -1.7, y0 = SHED.z1 + 0.35, L = SHED.x1 - 0.1, l = SHED.x0 + 0.1;
  const run = (p: THREE.Vector3, q: THREE.Vector3, s: number) => hurdle(x, (k) => p.clone().lerp(q, k), p.distanceTo(q), 0.95, 8200 + s);
  run(v3(l, 0, y0), v3(l, 0, z), 0); run(v3(L, 0, y0), v3(L, 0, z), 20); run(v3(l, 0, z), v3(1.0, 0, z), 40); run(v3(2.9, 0, z), v3(L, 0, z), 60); run(v3(2.9, 0, z), v3(3.7, 0, z + 1.6), 80);
  hayRack(t, x, frame(v3(3.6, 0, -3.1), 0.1), 2.0, 8250);
  hayRack(t, x, frame(v3(0.1, 0, -3.15), -0.1), 1.5, 9100);
}

function buildShearing(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t;
  // Schurbank mit frischem Vlies und Bronzeschere
  b.within(frame(SHEAR, 0.42), () => {
    const n = hi ? 8 : 2;
    for (let i = 0; i < n; i++) b.block(m.wood, lerp(-1.2, 1.2, (i + 0.5) / n), 0.36, 0, 2.4 / n - 0.012, 0.08, 1.5, shade(WOOD_LIGHT, i + 8300, 0.12), 'z', 0.12);
    for (const s of [-1, 1]) for (const f of [-1, 1]) b.block(m.wood, s * 1.0, 0.16, f * 0.55, 0.14, 0.34, 0.14, shade(RED, s + f), 'y', 0.15);
    b.blob(t.m.hide, v3(-0.25, 0.47, 0.05), 0.72, 0.12, 0.52, new THREE.Color(0xfcf5e6), 8310, 1, 0.16, hi ? 22 : 7, hi ? 8 : 3);
    if (hi) for (let i = 0; i < 90; i++) { const a = i * 2.4, r = Math.sqrt(i / 90); b.blob(t.m.hide, v3(-0.25 + Math.sin(a) * r * 0.68, 0.545 - r * r * 0.06, 0.05 + Math.cos(a) * r * 0.48), 0.085, 0.05, 0.085, shade(0xfdf7ea, i, 0.07), i, 1, 0.12, 6, 4); }
    for (const [i, [px, pz, ry]] of ([[0.72, 0.35, 0.5], [0.85, -0.25, 1.2]] as const).entries()) b.within(frame(v3(px, 0.42, pz), ry), () => {
      // Bügelschere: zwei Klingen, hinten durch einen federnden Bogen verbunden
      for (const s of [-1, 1]) b.beam(m.bronze, v3(s * 0.05, 0, 0.02), v3(s * 0.008, 0.005, 0.32), 0.055, 0.014, new THREE.Color(i ? BRONZE : GOLD), { w1: 0.012, bevel: 0 });
      t.tube(m.bronze, range(0, Math.PI, hi ? 10 : 3).map((a) => v3(Math.cos(a) * 0.055, 0.005, -Math.sin(a) * 0.13 + 0.02)), 0.012, v3(0, 1, 0), new THREE.Color(BRONZE), { sides: 5 });
    });
  });
  // Wollsäcke und Korb
  for (const [i, [px, pz, r, h]] of ([[-6.9, 2.3, 0.48, 0.95], [-6.75, 3.35, 0.44, 0.85], [-7.4, 3.0, 0.42, 0.8], [-6.35, 1.6, 0.4, 0.72]] as const).entries()) b.within(frame(v3(px, 0, pz), i * 1.4, i === 3 ? 0.12 : 0), () => woolSack(t, r, h, 8330 + i));
  b.within(frame(v3(-3.0, 0, 4.7), 0.3), () => { basket(t, 0.42, 0.42, 8340, false, 0xfbf5e6, false); b.blob(t.m.hide, v3(0, 0.42, 0), 0.38, 0.2, 0.38, new THREE.Color(0xfdf6e6), 8341, 1, 0.14, 14, 8); });
  // Vliese auf dem Trockengestell
  b.within(frame(v3(-7.35, 0, -0.35), 1.35), () => {
    for (const s of [-1, 1]) { for (const f of [-1, 1]) b.beam(m.wood, v3(s * 1.25, 0, f * 0.45), v3(s * 1.25, 1.75, -f * 0.05), 0.09, 0.09, shade(WOOD, s + f), { bevel: 0.25 }); }
    b.beam(m.wood, v3(-1.5, 1.68, 0), v3(1.5, 1.68, 0), 0.1, 0.1, shade(WOOD_LIGHT, 4), { bevel: 0.25 });
    for (const [i, c] of ([[0xfdf6e8, 0xffffff, 0xe6d6b8], [0x9a7a5e, 0xe8d4b0, 0x6a5240], [0xf4e6cc, 0xffffff, 0xd6bf98]] as Array<[number, number, number]>).entries()) b.within(frame(v3(-0.88 + i * 0.88, 1.7, 0.0)), () => hide(t, 0.62, 0.86, c, 8350 + i * 5, { hairs: 1500, ties: false, warp: overLog(0.07) }));
  });
}

function buildPasture(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t;
  // Steintränke in zwei Stufen
  b.within(frame(v3(6.5, 0, 1.4), 1.45), () => {
    trough(t, 2.7, 0.36, 8500, WATER, 0.8);
    for (const s of [-1, 1]) b.block(m.stone, s * 1.75, 0.3, 0, 0.55, 0.6, 0.7, pick(STONE_TONES, s + 5), 'y', 0.14);
    jar(b, m, v3(1.75, 0.6, 0), 0.55, 8510, { band: BLUE });
  });
  // Aussichtsfelsen: hier wacht der Hirte, sein Stab lehnt daran
  b.within(frame(v3(3.3, 0, 2.2), 0.4), () => {
    boulder(t, v3(0, 0.42, 0), 1.05, 0.68, 0.85, 8520, { moss: 0.5 }); boulder(t, v3(0.95, 0.2, 0.5), 0.55, 0.4, 0.5, 8531, { moss: 0.3, ry: 1 }); boulder(t, v3(-0.8, 0.18, 0.7), 0.48, 0.34, 0.44, 8542, { moss: 0.7, ry: 2 });
    t.tube(m.wood, [v3(-0.15, 0, 1.25), v3(-0.13, 1.0, 0.98), v3(-0.11, 1.72, 0.78), ...range(0.3, 4.2, hi ? 9 : 3).map((a) => v3(-0.11 + 0.15 - Math.cos(a) * 0.15, 1.76 + Math.sin(a) * 0.17, 0.77))], 0.03, v3(0, 0, 1), shade(WOOD_LIGHT, 8), { sides: hi ? 7 : 4 });
  });
  b.within(frame(v3(5.7, 0, 5.3), 0.6).multiply(new THREE.Matrix4().makeScale(1.45, 1.45, 1.45)), () => oliveTree(b, m, v3(0, 0, 0)));
  for (const [i, [a, r]] of ([[2.4, 8.6], [4.1, 8.5], [5.6, 8.7]] as const).entries()) boulder(t, pol(a, r, 0.12), 0.44, 0.34, 0.38, 8560 + i, { moss: 0.9 });
  // Mauer mit Tor
  fieldWall(t, along(rim, GATE + GW, GATE - GW + TAU), (TAU - GW * 2) * 9.15, 0.72, 8600);
  pastureGate(t, m, pol(GATE - GW, rim(GATE - GW), 0), pol(GATE + GW, rim(GATE + GW), 0), 2.35, 8700);
  b.beam(m.wood, FLAG.clone().setY(-0.05), FLAG.clone().setY(3.2), 0.13, 0.13, shade(RED, 3), { bevel: 0.25 });
  brazier(b, m, BOWL);
}

const SPEC: BronzeYard = {
  key: 'schafhirte', distance: 56,
  fill: (t, m, x) => { pasture(t, R, rim, bare, 12000, 8800); buildHut(t, m); buildFold(t, m, x); buildShearing(t, m); buildPasture(t, m); },
  flags: [{ at: v3(-2.6, 0, 7.6), top: 4.3, len: 1.5, h: 0.5, dir: -1, color: 0xc8452c }],
  flames: [{ at: BOWL.clone().add(v3(0, 0.86, 0)), size: 1.15 }],
  moving: [{ name: 'banner', at: FLAG.clone().add(v3(0, 3.0, 0.14)), build: (t) => banner(t, 1.0, 1.35, { ground: 0x3f7389, motif: 'ram', ink: 0xfaf2e2, trim: OCHRE }, 8900), move: (o, t) => { o.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0); } }],
};

export const schafhirteModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, SPEC);
export const buildSchafhirte = (kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group => buildBronzeYard(kit, daylight, anims, SPEC);
