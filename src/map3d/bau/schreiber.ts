// Schreiber (Epoche 3, s_scribe): das Schreibhaus. Kleiner und erdiger als die Bibliothek: ein Haus aus ockerfarbenem Lehmputz mit
// Dachstube, davor eine Vorhalle mit zwei Säulen. Erkennungszeichen ist die mannshohe Tontafel voller Keilschrift mit dem Schreibgriffel.
// Auf dem Dach trocknen Tafeln unter einem Sonnensegel, im Hof steht die Schreibbank mit Tonwanne, Körben und fertigen Tafeln.
// Alles in Metern (Platz 4 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import {
  basket, BLUE, brazier, BRONZE, clayRoof, column, CREAM, dryingMat, entablature, flowerPot, horns, jar, ladder, LIMESTONE, OCHRE, onSide, RED, scroll, shelf, steps, STONE_TONES, stripe, tablet, wing,
  WOOD, WOOD_DARK, WOOD_LIGHT, type Body, type BronzeMaterials,
} from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { hash01, type BauKit } from './kit';
import { frame, pick, range, shade, soft, v3 } from './teile';
import { dressYard, paint, yard, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 3.85, P = 0.26, OCHRE_WALL = 0xf3cb8e;
const HOUSE: Body = { x0: -2.55, x1: 2.45, z0: -3.05, z1: -0.1, top: 2.95 };
const ROOM: Body = { x0: -2.45, x1: -0.35, z0: -2.95, z1: -1.15, top: 4.55 };
const PORCH = { x: 1.55, z: 1.0, eave: 2.42 };
const BOWL = v3(1.85, 0, 1.62);
const TABLET = v3(-2.3, 0, 1.75);
const rim = (a: number) => R - 0.22 + 0.1 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 611) - 0.5) * 0.35;

function buildHouse(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b } = t, hole = (x: number, y: number, w: number, h: number) => ({ x, y: y - P, w, h });
  // Sockel mit Stufe
  for (const s of ['front', 'back', 'left', 'right'] as const) onSide(b, { x0: HOUSE.x0 - 0.12, x1: HOUSE.x1 + 0.12, z0: HOUSE.z0 - 0.12, z1: PORCH.z + 0.28, top: P }, s, (w) => {
    const n = Math.round(w / (b.far ? 1.8 : 0.8));
    for (let i = 0; i < n; i++) b.block(m.stone, -w / 2 + ((i + 0.5) * w) / n, P / 2, -0.14, w / n - 0.012, P, 0.3, pick(STONE_TONES, i * 5 + w * 9), 'x', 0.1);
  }, 0);
  b.quad(m.stone, v3(HOUSE.x0, P, PORCH.z + 0.1), v3(HOUSE.x1, P, PORCH.z + 0.1), v3(HOUSE.x1, P, HOUSE.z1 - 0.6), v3(HOUSE.x0, P, HOUSE.z1 - 0.6), shade(0xe0c396, 3), 1.2);
  b.within(frame(v3(0, 0, PORCH.z + 0.28)), () => steps(b, m, 1.7, P, 1, 700, 0.34));
  wing(b, m, HOUSE, P, 0.34, 710, {
    front: { windows: [hole(-1.6, 1.15, 0.85, 1.0), hole(1.6, 1.15, 0.85, 1.0)], doors: [{ x: 0, y: 0.02, w: 1.15, h: 2.0, open: 1.3, leaf: BLUE }] },
    left: { windows: [hole(0, 1.35, 0.9, 0.9)], shutters: true }, right: { windows: [hole(-0.7, 1.35, 0.85, 0.9)] }, back: { windows: [hole(-1.2, 1.35, 0.8, 0.9), hole(1.2, 1.35, 0.8, 0.9)] },
  }, OCHRE_WALL, BLUE);
  // Regal voller Tafeln hinter der offenen Tür
  if (!b.far) b.within(frame(v3(0, P, HOUSE.z1 - 0.55)), () => shelf(b, m, 1.9, 1.85, 0.2, 5, 720));
  wing(b, m, ROOM, HOUSE.top, 0.3, 730, { front: { windows: [{ x: 0, y: 0.55, w: 1.1, h: 0.75 }], plain: true }, right: { windows: [{ x: 0, y: 0.5, w: 0.8, h: 0.8 }], plain: true }, left: { windows: [{ x: 0, y: 0.5, w: 0.8, h: 0.8 }], plain: true }, back: { plain: true } });
  onSide(b, ROOM, 'front', (w) => stripe(b, m, w, 0.32, 0.12, RED), HOUSE.top);
  for (const s of [-1, 1]) horns(b, m, v3((ROOM.x0 + ROOM.x1) / 2 + s * 0.78, ROOM.top + 0.36, ROOM.z1 - 0.12), 0.62);
  // Schreibzeichen links und rechts der Tür
  for (const s of [-1, 1]) paint(t, 'tablet', 0.44, (x, y) => v3(s * 0.88 + x, 2.38 + y, HOUSE.z1 + 0.012), () => v3(0, 0, 1), s > 0 ? RED : 0x3f7389);
}

function buildPorch(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b } = t, { x: X, z, eave } = PORCH, roof: Body = { x0: -X - 0.42, x1: X + 0.42, z0: HOUSE.z1, z1: z + 0.22, top: eave + 0.62 };
  for (const s of [-1, 1]) column(b, m, s * X, z, P, eave, 0.82, 740 + s);
  b.block(m.wood, 0, eave + 0.08, z, X * 2 + 0.7, 0.17, 0.32, shade(WOOD, 3), 'x', 0.06);
  if (!b.far) for (let i = 0; i < 9; i++) { const px = lerp(-X, X, i / 8); b.beam(m.wood, v3(px, eave + 0.23, HOUSE.z1 - 0.05), v3(px, eave + 0.23, z + 0.3), 0.13, 0.13, shade(WOOD, 750 + i, 0.14), { bevel: 0.29 }); }
  b.within(frame(v3(0, eave + 0.24, z + 0.2)), () => { entablature(b, m, X * 2 + 0.84, 9, false); });
  for (const s of ['left', 'right'] as const) onSide(b, { ...roof, z1: z + 0.2 }, s, (w) => b.block(m.plaster, 0, 0.26, -0.06, w, 0.44, 0.12, new THREE.Color(OCHRE_WALL), 'x', 0.04), eave + 0.22);
  b.quad(m.wood, v3(roof.x0, eave + 0.3, HOUSE.z1), v3(roof.x1, eave + 0.3, HOUSE.z1), v3(roof.x1, eave + 0.3, z + 0.1), v3(roof.x0, eave + 0.3, z + 0.1), new THREE.Color(0xd9b57c), 0.9);
  clayRoof(b, m, roof, roof.top + 0.08, 12);
  for (const s of [-1, 1]) flowerPot(b, m, v3(s * 1.6, roof.top + 0.08, 0.5), 0.17, 755 + s, s > 0 ? 0xd8402c : 0xf0b040);
}

/** Dachterrasse: Sonnensegel, darunter trocknende Tafeln. */
function buildRoof(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t, y = HOUSE.top, S = { x0: 0.05, x1: 2.2, z0: -2.75, z1: -0.75 }, W = S.x1 - S.x0;
  for (const x of [S.x0, S.x1]) for (const z of [S.z0, S.z1]) b.beam(m.wood, v3(x, y, z), v3(x, y + (z < -2 ? 1.5 : 1.75), z), 0.085, 0.085, shade(WOOD, x + z), { bevel: 0.25 });
  for (const f of hi ? [0] : [0, 1]) b.grid(m.cloth, range(S.x0 - 0.15, S.x1 + 0.12, hi ? 24 : 6), range(S.z1 + 0.2, S.z0 - 0.12, hi ? 8 : 2), (x, z) => ({ p: v3(x, lerp(y + 1.75, y + 1.5, (S.z1 - z) / (S.z1 - S.z0)) - 0.13 * Math.sin(((x - S.x0) / W) * Math.PI) + 0.03, z), uv: [x, z], c: new THREE.Color(Math.floor(((x - S.x0 + 0.151) / (W + 0.27)) * 5.99) % 2 ? CREAM : BLUE) }), { flip: f > 0 });
  dryingMat(b, m, v3(0.65, y, -1.15), 1.1, 0.75, 0.05, 41); dryingMat(b, m, v3(1.7, y, -1.6), 0.75, 1.1, -0.04, 43); dryingMat(b, m, v3(0.7, y, -2.15), 1.1, 0.75, 0, 47);
  jar(b, m, v3(-0.7, y, -0.55), 0.6, 760, { band: BLUE }); jar(b, m, v3(-1.15, y, -0.62), 0.42, 761, { band: RED, handles: false });
  basket(b, m, v3(-1.75, y, -0.65), 0.24, 0.32, 762);
  ladder(b, m, v3(HOUSE.x1 + 0.72, 0, -1.9), v3(HOUSE.x1 + 0.08, y + 0.85, -1.9), v3(0, 0, 1), 0.46, 763);
}

function buildYard(t: UrzeitBuilder, m: BronzeMaterials) {
  const { b, hi } = t;
  // Mannshohe Schrifttafel auf Steinfuß, daneben der Griffel aus Schilfrohr mit Bronzespitze
  b.within(frame(TABLET, 0.42), () => {
    b.block(m.stone, 0, 0.11, 0, 1.65, 0.24, 0.72, shade(LIMESTONE, 5, 0.03), 'x', 0.1); b.block(m.stone, 0, 0.3, 0, 1.4, 0.16, 0.5, shade(0xf0dfc0, 6, 0.03), 'x', 0.12);
    b.within(frame(v3(0, 0.36, 0.02), 0, -0.07).multiply(new THREE.Matrix4().makeScale(2.75, 2.75, 2.75)), () => tablet(b, m, 0.46, 0.66, 0.1, 3, true));
    // von weitem dunkle Zeilen statt der Keilschrift
    if (b.far) for (let i = 0; i < 7; i++) b.block(m.stone, (i % 3) * -0.06, 0.6 + i * 0.23, 0.17 - i * 0.016, 1.0 - (i % 3) * 0.12, 0.09, 0.02, new THREE.Color(0x8a6448), 'x');
    b.beam(m.wood, v3(0.95, 0.02, 0.35), v3(0.62, 2.35, -0.08), 0.085, 0.085, shade(0xe6c98a, 2), { bevel: 0.28, w1: 0.1, h1: 0.1 });
    b.beam(m.bronze, v3(0.95, 0.02, 0.35), v3(0.905, 0.34, 0.29), 0.05, 0.05, new THREE.Color(BRONZE), { w1: 0.11, h1: 0.11, bevel: 0.2 });
    if (hi) for (const y of [0.8, 1.45]) b.block(m.wood, lerp(0.95, 0.62, y / 2.35), y, lerp(0.35, -0.08, y / 2.35), 0.12, 0.05, 0.12, shade(0xbf9a58, y), 'y', 0.2);
    for (let i = 0; i < 3; i++) b.within(frame(v3(-0.55 + i * 0.34, 0.24, 0.4), 0, -0.35), () => tablet(b, m, 0.26, 0.34, 0.05, 770 + i, true));
  });
  // Schreibbank mit nassen Tafeln, Griffelbecher und Hocker
  b.within(frame(v3(0.95, 0, 2.62), -0.12), () => {
    b.block(m.wood, 0, 0.62, 0, 1.5, 0.08, 0.66, shade(WOOD_LIGHT, 4), 'x', 0.12);
    for (const s of [-1, 1]) { b.block(m.wood, s * 0.6, 0.3, 0, 0.1, 0.6, 0.52, shade(RED, s, 0.05), 'y', 0.1); }
    b.block(m.wood, 0, 0.24, 0, 1.15, 0.08, 0.08, shade(WOOD_DARK, 5), 'x', 0.1);
    for (const [i, [x, z]] of ([[-0.42, 0.05], [0.0, -0.08], [0.02, 0.2]] as const).entries()) b.within(frame(v3(x, 0.69, z + 0.13), 0.2 - i * 0.2, -Math.PI / 2), () => tablet(b, m, 0.24, 0.3, 0.05, 780 + i));
    b.lathe(m.stone, [[0.05, 0.66], [0.07, 0.7], [0.075, 0.82], [0.06, 0.82], [0.05, 0.7]], 12, () => shade(0xd08a58, 1));
    if (hi) for (let i = 0; i < 5; i++) b.beam(m.wood, v3(0.5, 0.7, -0.1), v3(0.5 + Math.sin(i * 1.3) * 0.08, 0.98, -0.1 + Math.cos(i * 1.3) * 0.08), 0.014, 0.014, shade(0xe6c98a, i), { bevel: 0 });
    b.lathe(m.stone, [[0.001, 0.66], [0.09, 0.665], [0.13, 0.74], [0.115, 0.74], [0.05, 0.69]], 14, (_a, k) => new THREE.Color(k > 3 ? 0x8fb0b8 : 0xd9a878)); // Wasserschale
    for (let i = 0; i < 3; i++) scroll(b, m, 0.52 + (i % 2) * 0.09, 0.7 + (i === 2 ? 0.075 : 0), 0.05, 0.045, 0.24, 790 + i);
  });
  b.within(frame(v3(0.85, 0, 3.22), 0.2), () => { b.lathe(m.wood, [[0.19, 0], [0.16, 0.1], [0.22, 0.32], [0.2, 0.36], [0.001, 0.36]], 14, () => shade(WOOD, 7)); b.blob(m.cloth, v3(0, 0.38, 0), 0.2, 0.05, 0.2, new THREE.Color(RED), 3, 0.8, 0.03, 10, 5); });
  // Tonwanne: feuchter, geglätteter Ton, daneben Klumpen
  b.within(frame(v3(-0.55, 0, 2.95), 0.25), () => {
    for (const [x, z, w, d] of [[0, 0.34, 1.0, 0.1], [0, -0.34, 1.0, 0.1], [0.45, 0, 0.1, 0.6], [-0.45, 0, 0.1, 0.6]] as const) b.block(m.stone, x, 0.15, z, w, 0.32, d, shade(LIMESTONE, x + z, 0.05), 'x', 0.14);
    b.grid(m.stone, range(-0.42, 0.42, hi ? 10 : 2), range(0.32, -0.32, hi ? 8 : 2), (x, z) => ({ p: v3(x, 0.24 + (hi ? 0.05 * soft(x * 5 + 9, z * 5 + 9, 612) : 0.02), z), uv: [x, z], c: new THREE.Color(0xb98a68) }));
    for (let i = 0; i < 4; i++) b.blob(m.stone, v3(-0.75 + hash01(i) * 0.25, 0.08, -0.25 + i * 0.17), 0.12, 0.09, 0.11, shade(0xc49470, i), i, 0.8, 0.12, 9, 5);
  });
  basket(b, m, v3(2.35, 0, 2.35), 0.26, 0.38, 800); basket(b, m, v3(2.85, 0, 1.85), 0.2, 0.3, 801);
  jar(b, m, v3(3.05, 0, 1.2), 0.95, 802, { band: RED }); jar(b, m, v3(2.95, 0, 0.55), 0.62, 803, { band: BLUE });
  jar(b, m, v3(-3.0, 0, 0.35), 1.0, 804, { band: BLUE }); jar(b, m, v3(-3.1, 0, -0.3), 0.6, 805, { band: RED, handles: false });
  flowerPot(b, m, v3(-0.95, P, 1.0), 0.17, 806, 0xe0587a); flowerPot(b, m, v3(0.95, P, 1.0), 0.17, 807, 0xe0587a);
  brazier(b, m, BOWL);
}

const SPEC: BronzeYard = {
  key: 'schreiber', distance: 58,
  fill: (t, m) => {
    yard(t, R, rim, (x, z) => 0.8 + 0.2 * smoothstep(Math.max(Math.abs(x) - 2.6, Math.abs(z + 0.9) - 2.2), 0, 0.7), 0.9);
    buildHouse(t, m); buildPorch(t, m); buildRoof(t, m); buildYard(t, m);
    dressYard(t, R, rim, 45, 60, (x, z) => !(Math.abs(x) < 2.8 && z < 1.6) && Math.hypot(x - TABLET.x, z - TABLET.z) > 1.1 && !(Math.abs(x) < 1.8 && z > 0));
  },
  flags: [{ at: v3(-3.2, 0, -0.95), top: 5.6, len: 1.35, h: 0.5, dir: 1, color: BLUE }],
  flames: [{ at: BOWL.clone().add(v3(0, 0.86, 0)), size: 1.1, floor: 0 }],
  // Aushängeschild: kleine Tafel an zwei Schnüren unter dem Vordach
  moving: [{
    name: 'schild', at: v3(0, PORCH.eave, PORCH.z + 0.02),
    build: (t, m) => {
      for (const s of [-1, 1]) t.b.beam(m.wood, v3(s * 0.17, 0, 0), v3(s * 0.17, -0.16, 0), 0.018, 0.018, new THREE.Color(0xd8b070), { bevel: 0 });
      t.b.block(m.wood, 0, -0.17, 0, 0.5, 0.05, 0.06, new THREE.Color(OCHRE), 'x', 0.1);
      t.b.within(frame(v3(0, -0.52, 0)), () => tablet(t.b, m, 0.46, 0.34, 0.06, 7, true));
    },
    move: (o, t) => { o.rotation.x = 0.09 * Math.sin(t * 1.4); },
  }],
};

export const schreiberModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, SPEC);
export const buildSchreiber = (kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group => buildBronzeYard(kit, daylight, anims, SPEC);
