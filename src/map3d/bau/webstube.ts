// Webstube (Epoche 3, s_linen): hier wird aus Flachs weißes Leinen. Ganz anders als die bunte Weberei: ein weiß gekalktes Haus mit flachem
// Dach, Dachstube und blauen Türen. Auf der Dachterrasse bleicht das Leinen im Wind. Im Hof liegt der lange, flache Webstuhl: Das Schiffchen
// läuft hin und her, das weiße Tuch mit blauen Streifen wächst der Länge nach und rollt sich auf. Rechts dreht sich die Garnhaspel.
// Alles in Metern (Platz 4 m Radius), Vorderseite +Z. Gemeinsame Teile: `weben.ts`.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { BLUE, brazier, BRONZE, CREAM, flowerPot, horns, ladder, LIMESTONE, onSide, STONE_TONES, stripe, wing, WOOD, WOOD_LIGHT, type Body, type BronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { log, POLE, type Ctx } from './jungstein';
import type { BauKit } from './kit';
import { banner } from './krieger';
import { sheaf } from './lager';
import { frame, pick, range, shade, soft, TAU, v3 } from './teile';
import { basket, dressYard, yard, type UrzeitBuilder } from './urzeit';
import { bolt, clothLine, foldedStack, LINEN, loomState, loomWork, place, yarnBall, type Loom, type Sheet } from './weben';

const { lerp } = THREE.MathUtils;

const R = 3.9, P = 0.14, WALL = 0xfff8ea;
const rim = (a: number) => 3.66 + 0.1 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 1031) - 0.5) * 0.35;
const HOUSE: Body = { x0: -3.1, x1: 2.0, z0: -3.2, z1: -0.75, top: 2.7 }, ROOM: Body = { x0: -3.0, x1: -1.15, z0: -3.1, z1: -1.3, top: 4.4 };
const DOOR = 0.75;
/** Liegender Webstuhl: Tuchbaum links, die Kette läuft nach rechts. */
const LOOM = v3(-1.75, 0.6, 1.75);
const L: Loom = { w: 1.35, warp: 3.45, start: 0.95, grow: 1.4, pass: 0.95, wind: 3.4, roll: 0.12, heddle: 2.75, pattern: 'linen', threads: 40, yarn: 0xf0e2c2 };
/** Lage des Webstuhls: quer = Tiefe, nach unten am Tuch = nach rechts, zum Weber = nach oben. */
const LAY = new THREE.Matrix4().makeBasis(v3(0, 0, -1), v3(-1, 0, 0), v3(0, 1, 0)).setPosition(LOOM);
const REEL = v3(2.75, 1.12, 0.75), REEL_R = 0.44;
const BOWL = v3(-3.25, 0, 0.45), SIGN = v3(3.3, 0, 2.35);
/** Leinen auf dem Dach: zwei Leinen hintereinander. */
const LINES = [{ z: -1.3, y: HOUSE.top + 1.75 }, { z: -2.55, y: HOUSE.top + 1.95 }], LX = [-0.9, 1.82];

function buildHouse(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t, hole = (x: number, y: number, w: number, h: number) => ({ x, y: y - P, w, h });
  for (const s of ['front', 'back', 'left', 'right'] as const) onSide(b, { x0: HOUSE.x0 - 0.14, x1: HOUSE.x1 + 0.14, z0: HOUSE.z0 - 0.1, z1: HOUSE.z1 + 0.55, top: P }, s, (w) => { const n = Math.round(w / (b.far ? 1.8 : 0.8)); for (let i = 0; i < n; i++) b.block(m.stone, -w / 2 + ((i + 0.5) * w) / n, P / 2, -0.14, w / n - 0.012, P, 0.3, pick(STONE_TONES, i * 5 + w * 9), 'x', 0.1); }, 0);
  b.quad(m.stone, v3(HOUSE.x0, P, HOUSE.z1 + 0.4), v3(HOUSE.x1, P, HOUSE.z1 + 0.4), v3(HOUSE.x1, P, HOUSE.z1 - 0.6), v3(HOUSE.x0, P, HOUSE.z1 - 0.6), shade(0xe8d6b4, 3), 1.2);
  wing(b, m, HOUSE, P, 0.34, 131010, {
    front: { windows: [hole(-1.65, 1.1, 0.8, 0.95), hole(-0.35, 1.1, 0.8, 0.95)], doors: [{ x: DOOR + 0.55, y: 0.02, w: 1.1, h: 1.95, open: 1.25, leaf: BLUE }], shutters: true },
    left: { windows: [hole(0, 1.3, 0.8, 0.85)], shutters: true }, right: { windows: [hole(-0.4, 1.3, 0.8, 0.85)] }, back: { windows: [hole(-1.3, 1.3, 0.8, 0.85), hole(1.3, 1.3, 0.8, 0.85)] },
  }, WALL, BLUE);
  wing(b, m, ROOM, HOUSE.top, 0.3, 131030, { front: { windows: [{ x: 0, y: 0.5, w: 0.95, h: 0.75 }], plain: true }, right: { windows: [{ x: 0, y: 0.45, w: 0.75, h: 0.8 }], plain: true }, left: { windows: [{ x: 0, y: 0.5, w: 0.75, h: 0.75 }], plain: true }, back: { plain: true } }, WALL);
  for (const s of ['front', 'right', 'left'] as const) onSide(b, ROOM, s, (w) => stripe(b, m, w, 0.3, 0.12, BLUE), HOUSE.top);
  for (const s of [-1, 1]) horns(b, m, v3((ROOM.x0 + ROOM.x1) / 2 + s * 0.62, ROOM.top + 0.36, ROOM.z1 - 0.12), 0.55);
  // Blau-weißes Vordach über der Tür
  const X0 = 0.0, X1 = 1.55, z0 = HOUSE.z1 + 0.05, z1 = 0.45, y0 = 2.5, y1 = 2.12;
  for (const px of [X0, X1]) { b.beam(m.wood, v3(px, 0, z1 - 0.05), v3(px, y1 + 0.02, z1 - 0.05), 0.075, 0.075, shade(BLUE, px, 0.05), { bevel: 0.25 }); }
  b.block(m.wood, (X0 + X1) / 2, y1, z1 - 0.05, X1 - X0 + 0.2, 0.07, 0.07, shade(WOOD, 4), 'x', 0.2);
  for (const f of hi ? [0] : [0, 1]) b.grid(m.cloth, range(X0 - 0.1, X1 + 0.1, hi ? 21 : 7), range(1, 0, hi ? 6 : 1), (px, k) => ({ p: v3(px, lerp(y0, y1, k) + 0.05 - 0.07 * Math.sin(k * Math.PI) * (hi ? 1 : 0), lerp(z0, z1 + 0.05, k)), uv: [px, k], c: new THREE.Color(Math.floor(((px - X0 + 0.101) / (X1 - X0 + 0.21)) * 7) % 2 ? BLUE : CREAM) }), { flip: f > 0 });
  // Pfosten und Leinen auf dem Dach
  for (const l of LINES) { for (const px of LX) b.beam(m.wood, v3(px, HOUSE.top, l.z), v3(px, l.y + 0.12, l.z), 0.08, 0.08, shade(WOOD_LIGHT, px + l.z), { bevel: 0.25 }); t.tube(t.m.rope, [v3(LX[0], l.y, l.z), v3(LX[1], l.y, l.z)], hi ? 0.014 : 0.02, v3(0, 1, 0), new THREE.Color(0xd8b684), { sides: 3 }); }
  ladder(b, m, v3(HOUSE.x1 + 0.7, 0, -2.3), v3(HOUSE.x1 + 0.08, HOUSE.top + 0.8, -2.3), v3(0, 0, 1), 0.46, 131060);
  flowerPot(b, m, v3(-1.75, P, HOUSE.z1 + 0.25), 0.15, 131070, 0x5a7ad8); flowerPot(b, m, v3(-2.75, P, HOUSE.z1 + 0.25), 0.15, 131071, 0x5a7ad8);
}

function buildLoom(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b } = t, y = LOOM.y, zw = L.w / 2 + 0.24;
  for (const [i, px] of [LOOM.x, LOOM.x + L.warp].entries()) for (const s of [-1, 1]) {
    b.block(m.stone, px, 0.07, LOOM.z + s * zw, 0.34, 0.16, 0.34, shade(LIMESTONE, i + s), 'y', 0.12);
    b.block(m.wood, px, 0.42, LOOM.z + s * zw, 0.14, 0.66, 0.14, shade(BLUE, i * 2 + s, 0.05), 'y', 0.12);
    b.blob(m.bronze, v3(px, 0.8, LOOM.z + s * zw), 0.075, 0.075, 0.075, new THREE.Color(BRONZE), 1, 1, 0, 10, 6);
  }
  for (const s of [-1, 1]) b.block(m.wood, LOOM.x + L.warp / 2, 0.24, LOOM.z + s * zw, L.warp, 0.09, 0.09, shade(WOOD, s + 3), 'x', 0.15);
  b.block(m.wood, LOOM.x + L.warp + 0.02, y - 0.01, LOOM.z, 0.13, 0.13, L.w + 0.7, shade(WOOD_LIGHT, 7), 'z', 0.2);
  // Böcke für den Litzenstab
  for (const s of [-1, 1]) { const px = LOOM.x + L.heddle; b.block(m.wood, px, 0.5, LOOM.z + s * (zw - 0.02), 0.1, 0.44, 0.09, shade(WOOD, s + 8), 'y', 0.15); }
}

function buildGoods(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  // Haspel: Bock, darunter der Korb mit Knäueln, aus dem der Faden kommt (das Rad dreht sich eigens)
  for (const f of [-1, 1]) for (const s of [-1, 1]) b.beam(m.wood, v3(REEL.x + s * 0.34, 0, REEL.z + f * 0.2), v3(REEL.x, REEL.y + 0.05, REEL.z + f * 0.15), 0.075, 0.075, shade(WOOD, f + s * 2), { bevel: 0.2 });
  for (const s of [-1, 1]) b.block(m.wood, REEL.x + s * 0.32, 0.12, REEL.z, 0.07, 0.07, 0.5, shade(WOOD, s), 'z', 0.2);
  b.within(frame(v3(REEL.x - 0.72, 0.01, REEL.z + 0.18)), () => { basket(t, 0.24, 0.26, 131100, false, LINEN.raw, false); for (let k = 0; k < (hi ? 5 : 2); k++) yarnBall(t, v3(Math.sin(k * 2.4) * 0.12 * (k ? 1 : 0), k ? 0.26 : 0.3, Math.cos(k * 2.4) * 0.12 * (k ? 1 : 0)), 0.09, k === 2 ? LINEN.blue : LINEN.white, 131110 + k * 9); });
  t.tube(t.m.rope, [v3(REEL.x - 0.72, 0.36, REEL.z + 0.18), v3(REEL.x - REEL_R * 0.98, REEL.y + 0.1, REEL.z)], 0.008, v3(0, 0, 1), new THREE.Color(LINEN.white), { sides: 3 });
  // Flachs an der Hauswand
  for (const [i, [px, z, h]] of ([[2.45, -1.5, 1.35], [2.8, -1.35, 1.2], [2.6, -1.05, 1.3], [3.05, -0.95, 1.1]] as const).entries()) b.within(frame(v3(px, 0.02, z), i, 0.05, i % 2 ? 0.05 : 0.12), () => sheaf(t, h, 0.17, 131140 + i * 17, { plume: true, blades: 40 }));
  // Fertiges Leinen auf der Steinbank
  b.within(frame(v3(-2.75, 0, 2.55), 0.5), () => {
    b.block(m.stone, 0, 0.4, 0, 1.25, 0.12, 0.6, shade(LIMESTONE, 5), 'x', 0.1); for (const s of [-1, 1]) b.block(m.stone, s * 0.45, 0.17, 0, 0.18, 0.36, 0.5, shade(LIMESTONE, s + 8), 'y', 0.1);
    foldedStack(t, m, frame(v3(-0.3, 0.46, 0)), 0.5, 0.46, [LINEN.white, LINEN.white, LINEN.blue, LINEN.white, LINEN.raw, LINEN.white], 131200);
    for (const [i, [px, y, z]] of ([[0.3, 0.46, -0.12], [0.3, 0.46, 0.13], [0.3, 0.67, 0]] as const).entries()) bolt(t, m, frame(v3(px, y, z)), 0.55, 0.115, i === 1 ? LINEN.raw : LINEN.white, 131210 + i, LINEN.blue);
  });
  for (let i = 0; i < 3; i++) bolt(t, m, frame(v3(-0.55 + i * 0.27, HOUSE.top + 0.02, -0.98), Math.PI / 2), 0.4, 0.11, LINEN.white, 131220 + i, LINEN.blue);
  brazier(b, m, BOWL);
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(2.7), 0.07, 0.052, POLE, 131230, 0.01);
  for (let i = 0; i < 6; i++) t.pebble(v3(Math.sin(i * 1.05) * 0.19, 0.05, Math.cos(i * 1.05) * 0.19).add(SIGN), 0.13, 0.09, 0.11, 131240 + i);
}

const SHEETS: Sheet[] = [
  ...LINES.flatMap((l, i) => [0, 1].map((k): Sheet => ({ at: v3(lerp(LX[0], LX[1], k ? 0.755 : 0.245), l.y, l.z), ry: 0, w: 1.15, h: 1.35, color: i && k ? LINEN.raw : LINEN.white, trim: i === k ? LINEN.blue : undefined, seed: i * 5 + k * 3 + 2, wind: 1.25 }))),
];

const S: BronzeYard = {
  key: 'webstube-1', distance: 58, flags: [], flames: [{ at: BOWL.clone().add(v3(0, 0.86, 0)), size: 1.1, floor: 0 }],
  fill: (t, m, x) => {
    yard(t, R, rim, undefined, 0.9);
    buildHouse(t, m); buildLoom(t, m); buildGoods(t, m, x);
    dressYard(t, R, rim, 45, 60, (px, z) => z > -0.2 && Math.hypot(px, z) > 2.9 && Math.hypot(px - SIGN.x, z - SIGN.z) > 0.35);
  },
  moving: [
    { name: 'banner', at: SIGN.clone().add(v3(0, 2.45, 0.12)), build: (t) => banner(t, 0.75, 1.05, { ground: 0xf8efdc, motif: 'flax', ink: 0x2f6690, trim: BLUE }, 131300), move: (o, t) => { o.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0); } },
    {
      name: 'tuchbaum', at: LOOM,
      build: (t, m) => {
        const { b } = t, w = L.w / 2;
        b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -w - 0.5], [0.07, -w - 0.48], [0.07, w + 0.48], [0.001, w + 0.5]], t.hi ? 14 : 15, () => shade(WOOD_LIGHT, 4)));
        for (const s of [-1, 1]) for (const a of [0, 1]) b.within(frame(v3(0, 0, s * (w + 0.42)), 0, 0, (a * Math.PI) / 2), () => b.block(m.wood, 0, 0, 0, 0.05, 0.5, 0.05, shade(BLUE, a + s, 0.06), 'y', 0.2));
      },
      move: (o, t) => { o.position.y = -L.roll; o.rotation.z = -loomState(L, t).turn; },
    },
    {
      name: 'litzenstab', at: v3(LOOM.x + L.heddle, LOOM.y, LOOM.z),
      build: (t, _m, x) => {
        log(x, v3(0, 0.12, -L.w / 2 - 0.3), v3(0, 0.12, L.w / 2 + 0.3), 0.034, 0.032, WOOD, 131310, 0.004, 'both');
        if (t.hi) for (let i = 0; i < 20; i++) { const z = ((i + 0.75) / 20 - 0.5) * L.w; t.tube(t.m.rope, [v3(0.03, 0.12, z), v3(0, 0.155, z), v3(-0.03, 0.12, z), v3(0, -0.01, z)], 0.007, v3(0, 0, 1), new THREE.Color(LINEN.blue), { sides: 3, closed: true }); }
      },
      move: (o, t) => { o.position.y = loomState(L, t).shed * 0.055; },
    },
    {
      name: 'schwert', at: LOOM,
      build: (t) => t.b.beam(t.m.wood, v3(0, 0, -L.w / 2 - 0.24), v3(0, 0, L.w / 2 + 0.26), 0.085, 0.024, shade(0xe8bd80, 3), { bevel: 0.3 }),
      move: (o, t) => { const s = loomState(L, t); o.position.set(lerp(s.fell + 0.22, s.fell + 0.1, s.beat), 0.075, 0); },
    },
    {
      name: 'haspel', at: REEL,
      build: (t, m) => {
        const { b, hi } = t;
        b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.27], [0.035, -0.27], [0.035, 0.27], [0.001, 0.27]], 15, () => shade(WOOD, 2)));
        for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; b.beam(m.wood, v3(Math.sin(a) * -REEL_R, Math.cos(a) * -REEL_R, 0), v3(Math.sin(a) * REEL_R, Math.cos(a) * REEL_R, 0), 0.055, 0.045, shade(BLUE, i, 0.05), { bevel: 0.2 }); }
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.block(m.wood, Math.sin(a) * REEL_R, Math.cos(a) * REEL_R, 0, 0.05, 0.05, 0.27, shade(WOOD_LIGHT, i), 'z', 0.2); }
        // Garn liegt im Sechseck um die Arme
        for (let k = 0; k < (hi ? 9 : 1); k++) t.tube(t.m.rope, range(0, 6, 6).slice(0, 6).map((i) => v3(Math.sin((i / 6) * TAU) * (REEL_R + 0.03), Math.cos((i / 6) * TAU) * (REEL_R + 0.03), hi ? (k - 4) * 0.019 : 0)), hi ? 0.011 : 0.05, v3(0, 0, 1), shade(LINEN.white, k, 0.05), { sides: hi ? 4 : 3, closed: true });
        if (hi) b.within(frame(v3(0, 0, 0.27)), () => { b.block(m.wood, 0.09, 0, 0, 0.22, 0.045, 0.03, shade(WOOD, 5), 'x', 0.2); b.block(m.wood, 0.18, 0, 0.07, 0.035, 0.035, 0.13, shade(WOOD_LIGHT, 6), 'z', 0.2); });
      },
      move: (o, t) => { o.rotation.z = -t * 1.9; },
    },
  ],
};

export const webstubeModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, S);
/** Webstube fürs Spiel: dazu das wachsende Leinen auf dem Webstuhl und die Tücher auf dem Dach. */
export function buildWebstube(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildBronzeYard(kit, daylight, anims, S), loom = place(new THREE.Group(), LAY);
  g.add(loom);
  loomWork(loom, anims, L);
  clothLine(g, kit, anims, SHEETS);
  return g;
}
