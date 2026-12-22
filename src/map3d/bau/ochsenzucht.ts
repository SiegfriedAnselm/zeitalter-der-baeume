// Ochsenzucht (Epoche 3, r_oxen): Hier werden Ochsen groß und lernen ziehen. Hinten der Ochsenstall, ein festes Haus mit flachem Dach,
// Stierfresko und Kulthörnern auf der Brüstung. Links die Übungsbahn: Um einen Pfosten läuft der Balken mit dem Joch. Rechts gepflügter
// Übungsacker mit Hakenpflug, dazu Karren mit Scheibenrädern, Jochgestell und Tränke. Die Ochsen kommen mit Phase 6.8.
// Alles in Metern (Fußabdruck 9,8 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { BLUE, brazier, BRONZE, CREAM, GOLD, horns, jar, ladder, LIMESTONE, OCHRE, onSide, RED, wing, WOOD, WOOD_DARK, WOOD_LIGHT, type Body, type BronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import type { Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner } from './krieger';
import { furrows, hayRack, haystack, litter, trough, WATER } from './landbau';
import { frame, pol, shade, soft, TAU, v3 } from './teile';
import { paint, type UrzeitBuilder } from './urzeit';
import { along, ard, CAPS, discWheel, gateLeaf, pasture, pastureRim, pillar, railFence, trail, worn, yoke } from './weide';

const { lerp } = THREE.MathUtils;

const R = 9.8, rim = pastureRim(9.65, 0.2), GATE = 0.02, GW = 0.17;
const H: Body = { x0: -4.7, x1: 4.7, z0: -7.4, z1: -4.0, top: 3.0 };
const RING = v3(-3.7, 0, 2.0), RR = 2.75, PLOT: [number, number, number, number] = [2.3, -1.6, 8.0, 5.0], BOWL = v3(-1.55, 0, -2.9), FLAG = v3(2.65, 0, 7.35);
const plot = (x: number, z: number) => Math.min(x - PLOT[0], PLOT[2] - x, z - PLOT[1], PLOT[3] - z, rim(Math.atan2(x, z)) - 0.9 - Math.hypot(x, z)) + (soft(x * 0.9 + 30, z * 0.9 + 30, 731) - 0.5) * 0.4;
const bare = (x: number, z: number) => {
  const r = Math.hypot(x - RING.x, z - RING.z);
  return Math.max(trail(x, z, 0.2, 9.5, 0.6, -3.8, 0.85), worn(x, z, 0, -3.2, 5.6, 1.8), 1 - THREE.MathUtils.smoothstep(Math.abs(r - RR * 0.86) + (soft(x * 1.4 + 20, z * 1.4 + 20, 732) - 0.5) * 0.4, 0.5, 0.95), worn(x, z, RING.x, RING.z, 0.8, 0.8), trail(x, z, 0.4, 0.4, RING.x + 2, RING.z - 0.6, 0.5), plot(x, z) > -0.3 ? 0.9 : 0, worn(x, z, -7.2, -2.4, 1.9, 2.4) * 0.8);
};

function buildHouse(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t;
  const door = (x: number, open = 0, leaf = BLUE) => ({ x, y: 0.02, w: 1.75, h: 2.2, depth: 0.45, open, leaf }), win = (x: number) => ({ x, y: 1.75, w: 0.7, h: 0.55 });
  wing(b, m, H, 0, 0.55, 700, { front: { doors: [door(-3.2), door(0, 1.25), door(3.2)] }, back: { windows: [win(-3.3), win(-1.1), win(1.1), win(3.3)] }, left: { windows: [win(0)] }, right: { windows: [win(0)] } });
  onSide(b, H, 'front', () => {
    for (const s of [-1, 1]) {
      // Stierfresko auf rotem Feld zwischen den Toren
      b.quad(m.plaster, v3(s * 1.6 - 0.58, 1.0, 0.01), v3(s * 1.6 + 0.58, 1.0, 0.01), v3(s * 1.6 + 0.58, 2.15, 0.01), v3(s * 1.6 - 0.58, 2.15, 0.01), new THREE.Color(0xc8553a), 2.4);
      for (const y of [1.0, 2.15]) b.block(m.wood, s * 1.6, y, 0.015, 1.2, 0.06, 0.04, new THREE.Color(OCHRE), 'x', 0);
      paint(t, 'bull', 0.82, (px, y) => v3(s * 1.6 + -s * px * 0.98 - s * 0.03, 1.56 + y, 0.02), () => v3(0, 0, 1), CREAM);
      if (!hi) b.block(m.wood, s * 1.6, 1.6, 0.02, 0.72, 0.3, 0.02, new THREE.Color(CREAM), 'x', 0);
    }
  }, 0);
  const y = H.top + 0.6;
  horns(b, m, v3(0, y, H.z1 - 0.15), 1.25);
  for (const s of [-1, 1]) horns(b, m, v3(s * (H.x1 - 0.55), y, H.z1 - 0.15), 0.8);
  for (const s of [-1, 1]) horns(b, m, v3(s * (H.x1 - 0.55), y, H.z0 + 0.15), 0.6);
  // Leiter aufs Dach
  ladder(b, m, v3(H.x1 + 0.95, 0, -5.4), v3(H.x1 + 0.1, H.top + 0.7, -5.4), v3(0, 0, 1), 0.46, 740);
  jar(b, m, v3(-4.35, 0, H.z1 + 0.65), 0.95, 741, { band: RED }); jar(b, m, v3(4.4, 0, H.z1 + 0.6), 0.8, 742, { band: BLUE }); jar(b, m, v3(1.65, 0, H.z1 + 0.55), 0.6, 743, { band: BLUE });
}

/** Übungsbahn: Pfosten mit drehbarem Balken und Joch, außen niedrige Steine. */
function buildRing(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t;
  b.within(frame(RING), () => {
    for (let i = 0; i < (hi ? 22 : 9); i++) { const n = hi ? 22 : 9, a = (i / n) * TAU; if (Math.abs(a - 1.9) > 0.3) t.pebble(pol(a, RR + 0.35, 0.1), hi ? 0.27 : 0.5, 0.2, 0.2, 750 + i); }
    b.block(m.stone, 0, 0.16, 0, 0.95, 0.36, 0.95, shade(LIMESTONE, 4), 'y', 0.12);
    b.lathe(m.wood, [[0.17, 0.3], [0.15, 1.5], [0.13, 1.95]], 12, () => shade(RED, 4, 0.04));
    for (const y of [0.42, 0.98, 1.5]) b.lathe(m.bronze, [[0.16, y], [0.19, y + 0.02], [0.19, y + 0.1], [0.16, y + 0.12]], 12, () => new THREE.Color(BRONZE));
    b.within(frame(v3(0, 1.95, 0)), () => { b.lathe(m.bronze, [[0.2, 0], [0.2, 0.05], [0.09, 0.1], [0.001, 0.12]], 12, () => new THREE.Color(GOLD)); });
    horns(b, m, v3(0, 2.02, 0), 0.5);
    b.within(frame(v3(0, 1.24, 0), 0.75), () => {
      b.beam(m.wood, v3(-0.75, 0, 0), v3(RR - 0.2, 0, 0), 0.17, 0.17, shade(WOOD_LIGHT, 6), { bevel: 0.25, w1: 0.12, h1: 0.12 });
      b.block(m.stone, -0.72, -0.02, 0, 0.34, 0.42, 0.42, shade(LIMESTONE, 7), 'y', 0.16);
      for (const s of [-1, 1]) t.tube(t.m.rope, [v3(RR - 0.42, 0.02, s * 0.06), v3(RR - 0.38, -0.12, s * 0.02), v3(RR - 0.42, -0.22, 0)], 0.022, v3(0, 0, 1), new THREE.Color(0xe2bc84), { sides: 4 });
      yoke(t, m, frame(v3(RR - 0.42, -0.24, 0)), 760);
    });
  });
}

/** Ochsenkarren mit Scheibenrädern, beladen mit Heu; Deichsel nach +Z abgestellt. */
function buildCart(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t, r = 0.56, w = 0.72, y = 0.78, L = 1.25;
  b.within(frame(v3(-7.0, 0, -2.4), 0.32), () => {
    for (const s of [-1, 1]) discWheel(t, m, v3(s * (w + 0.17), r, -0.1), r, 0.6 + s * 0.4);
    b.beam(m.wood, v3(-w - 0.32, r, -0.1), v3(w + 0.32, r, -0.1), 0.11, 0.11, shade(WOOD_DARK, 2), { bevel: 0.29 });
    const n = hi ? 7 : 2;
    for (let i = 0; i < n; i++) b.block(m.wood, lerp(-w, w, (i + 0.5) / n), y, 0, (w * 2) / n - 0.01, 0.08, L * 2, shade(WOOD_LIGHT, i + 770, 0.1), 'z', 0.1);
    for (const s of [-1, 1]) {
      for (const h of [0.2, 0.46]) b.block(m.wood, s * w, y + h, 0, 0.055, 0.17, L * 2, shade(RED, h * 9 + s, 0.08), 'z', 0.15);
      for (const z of [-1.1, 0, 1.1]) b.block(m.wood, s * (w + 0.05), y + 0.3, z, 0.08, 0.75, 0.1, shade(WOOD, z + s), 'y', 0.15);
    }
    for (const z of [-L, L]) b.block(m.wood, 0, y + 0.28, z, w * 2, 0.3, 0.055, shade(RED, z, 0.06), 'x', 0.1);
    b.blob(t.m.straw, v3(0, y + 0.42, 0), w * 0.98, 0.5, L * 0.98, new THREE.Color(0xe6c67e), 775, 0.72, 0.09, hi ? 22 : 8, hi ? 12 : 5);
    if (hi) for (let i = 0; i < 700; i++) { const a = hash01(i * 3) * TAU, q = Math.sqrt(hash01(i * 3 + 1)), p = v3(Math.sin(a) * q * w, y + 0.44 + 0.46 * Math.sqrt(Math.max(0, 1 - Math.pow(q, 2.6))), Math.cos(a) * q * L); t.blade(t.m.straw, p, v3(hash01(i) - 0.5, hash01(i + 1) * 0.5 - 0.1, hash01(i + 2) - 0.5).normalize(), 0.3, 0.02, v3(0, 1, 0), shade([0xe2c27a, 0xf0d48e, 0xc9ab62][i % 3], i, 0.12)); }
    b.beam(m.wood, v3(0, y - 0.04, L - 0.1), v3(0, 0.12, L + 2.1), 0.12, 0.12, shade(WOOD, 6), { bevel: 0.28, w1: 0.08, h1: 0.08 });
    yoke(t, m, frame(v3(0, 0.26, L + 2.0)), 780);
  });
}

function buildYard(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b } = t;
  // Übungsacker: die letzte Furche ist noch offen, der Pflug steckt am Ende
  furrows(t, PLOT, plot, 0.6, 0.17, 790, 0x9c7048);
  ard(t, m, v3(6.3, 0.14, 0.55), -Math.PI / 2, 792);
  // Gegabelte Stütze unter der Deichsel
  b.beam(m.wood, v3(4.0, 0, 0.45), v3(4.12, 0.95, 0.55), 0.09, 0.09, shade(WOOD, 5), { bevel: 0.25 }); b.beam(m.wood, v3(4.2, 0, 0.75), v3(4.1, 0.95, 0.52), 0.08, 0.08, shade(WOOD, 7), { bevel: 0.25 });
  // Jochgestell
  b.within(frame(v3(-3.6, 0, 6.6), 0.28), () => {
    for (const s of [-1, 1]) b.block(m.wood, s * 1.35, 0.85, 0, 0.13, 1.75, 0.13, shade(RED, s), 'y', 0.18);
    for (const y of [0.85, 1.6]) { b.beam(m.wood, v3(-1.55, y, 0), v3(1.55, y, 0), 0.1, 0.1, shade(WOOD, y), { bevel: 0.25 }); yoke(t, m, frame(v3(0, y + 0.1, 0.1), 0, 0.12), 800 + y); }
  });
  b.within(frame(v3(6.6, 0, -3.1), -0.3), () => trough(t, 2.6, 0.36, 810, WATER, 0.8));
  hayRack(t, x, frame(v3(7.1, 0, -4.7), 0.9), 1.8, 820);
  haystack(t, x, v3(-6.4, 0, -5.3), 0.95, 2.1, 830);
  litter(t, x, 200, (i) => v3(lerp(-4.6, 4.8, hash01(i * 3 + 5)), 0, lerp(-3.8, -2.2, hash01(i * 3 + 6))), 840, 0.34);
  // Zaun und Tor mit Kulthörnern auf den Pfeilern
  railFence(t, m, along(rim, GATE + GW, GATE - GW + TAU), (TAU - GW * 2) * 9.2, CAPS.red, 850);
  for (const s of [-1, 1]) { const p = pol(GATE + s * GW, rim(GATE + s * GW), 0); pillar(t, m, p, 0.62, 1.95, 860 + s); horns(b, m, p.clone().setY(2.1), 0.72); }
  const p = pol(GATE - GW, rim(GATE - GW), 0); gateLeaf(t, m, p.clone().add(v3(0.36, 0, 0)), 1.1, 2.3, 1.15, 870, 0xb8683a);
  b.beam(m.wood, FLAG.clone().setY(-0.05), FLAG.clone().setY(3.4), 0.13, 0.13, shade(RED, 3), { bevel: 0.25 });
  brazier(b, m, BOWL);
}

const SPEC: BronzeYard = {
  key: 'ochsenzucht', distance: 56,
  fill: (t, m, x) => { pasture(t, R, rim, bare, 12500, 880); buildHouse(t, m); buildRing(t, m); buildCart(t, m); buildYard(t, m, x); },
  flags: [{ at: v3(-8.1, 0, 3.6), top: 4.6, len: 1.6, h: 0.52, dir: 1, color: 0xc8452c }, { at: v3(8.2, 0, 2.2), top: 4.6, len: 1.6, h: 0.52, dir: -1, color: BLUE }],
  flames: [{ at: BOWL.clone().add(v3(0, 0.86, 0)), size: 1.15 }],
  moving: [{ name: 'banner', at: FLAG.clone().add(v3(0, 3.2, 0.14)), build: (t) => banner(t, 1.05, 1.4, { ground: 0xc8553a, motif: 'bull', ink: 0xfaf2e2, trim: 0xe0a53c }, 890), move: (o, t) => { o.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0); } }],
};

export const ochsenzuchtModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, SPEC);
export const buildOchsenzucht = (kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group => buildBronzeYard(kit, daylight, anims, SPEC);
