// Weberei (Epoche 3, s_weaver): hier wird aus Wolle bunter Stoff. Ockerfarbenes Haus mit hohem Strohdach, vorn offen. Davor steht der große
// Gewichtswebstuhl: Das Schiffchen läuft hin und her, das gemusterte Tuch wächst nach unten, und ist ein Stück fertig, rollt der Tuchbaum es auf.
// Rechts drehen sich Handspindeln am Spinngerüst, vorn liegt die rohe Wolle, dazwischen wehen fertige Tücher und gefärbte Garnstränge.
// Alles in Metern (Platz 5 m Radius), Vorderseite +Z. Leinen macht die Webstube (`webstube.ts`), gemeinsame Teile: `weben.ts`.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { BLUE, brazier, BRONZE, LIMESTONE, OCHRE, RED, WOOD, WOOD_LIGHT, type Body, type BronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard } from './bronzehof';
import { lashing, log, POLE, pot, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, SUN } from './krieger';
import { frame, range, shade, soft, v3, type V } from './teile';
import { basket, dressYard, seat, yard, type UrzeitBuilder } from './urzeit';
import { bolt, clothLine, foldedStack, hank, loomState, loomWeight, loomWork, place, spindle, spinLength, WOOL, woolHeap, yarnBall, type Loom, type Sheet } from './weben';
import { openShed } from './weide';

const { lerp } = THREE.MathUtils;
const X = v3(1, 0, 0);

const R = 4.9;
const rim = (a: number) => 4.62 + 0.12 * Math.sin(a * 4 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 1021) - 0.5) * 0.4;
const H: Body = { x0: -3.7, x1: 3.7, z0: -3.85, z1: -1.25, top: 2.55 }, RIDGE = 4.75;
/** Webstuhl: Fuß, Drehung, Neigung nach hinten, Höhe des Tuchbaums. */
const LOOM = v3(-1.55, 0, 1.75), TURN = 0.14, LEAN = -0.13, BEAM_Y = 2.85;
const L: Loom = { w: 2.4, warp: 2.25, start: 0.42, grow: 1.12, pass: 1.05, wind: 3.6, roll: 0.13, heddle: 1.78, pattern: 'wool', threads: 60, yarn: 0xf3e2c0 };
/** Punkt am geneigten Webstuhl: `d` = Abstand vom Tuchbaum nach unten, `z` nach vorn. */
const onLoom = (x: number, d: number, z: number) => v3(x, -d, z).applyAxisAngle(X, LEAN).add(v3(0, BEAM_Y, 0));
/** Spinngerüst: Fuß, Drehung, Höhe der Stange, drei Spindeln. */
const SPIN = v3(1.95, 0, 1.8), SPIN_TURN = -0.22, SPIN_Y = 2.3;
const SPINDLES = [WOOL.cream, WOOL.madder, WOOL.ochre].map((color, i) => ({ color, x: -0.62 + i * 0.62, wait: i * 2.5 }));
const LINE = { a: v3(0.55, 2.3, 0.15), b: v3(4.35, 2.3, 0.35) };
const BOWL = v3(-4.05, 0, 0.35), SIGN = v3(-4.1, 0, 2.55);

function buildLoom(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t;
  b.within(frame(LOOM, TURN), () => {
    const px = L.w / 2 + 0.24;
    for (const s of [-1, 1]) {
      const foot = onLoom(s * px, BEAM_Y + 0.02, 0.02), head = onLoom(s * px, -0.32, 0.02), d = head.clone().sub(foot).normalize();
      b.block(m.stone, foot.x, 0.09, foot.z, 0.46, 0.2, 0.46, shade(LIMESTONE, s + 3), 'y', 0.12);
      b.beam(m.wood, foot.clone().setY(0.1), head, 0.17, 0.17, shade(RED, s, 0.05), { bevel: 0.14 });
      // Gabel für den Tuchbaum, Stütze nach hinten
      b.beam(m.wood, onLoom(s * px, 0.16, 0.05), onLoom(s * px, 0.0, 0.2), 0.1, 0.09, shade(WOOD, s + 5), { bevel: 0.2 });
      b.beam(m.wood, v3(s * px, 0.02, -1.35), onLoom(s * px, 0.55, -0.05), 0.11, 0.11, shade(WOOD, s + 7), { bevel: 0.2 });
      b.within(frame(head.clone().addScaledVector(d, 0.04)), () => b.blob(m.bronze, v3(0, 0.03, 0), 0.1, 0.12, 0.1, new THREE.Color(BRONZE), 1, 1, 0, 12, 7));
      // Zapfen, auf denen der Litzenstab vor und zurück geht
      b.beam(m.wood, onLoom(s * (px - 0.05), L.heddle, 0), onLoom(s * (px - 0.05), L.heddle - 0.03, 0.34), 0.07, 0.07, shade(WOOD_LIGHT, s), { bevel: 0.2 });
    }
    b.beam(m.wood, onLoom(-px - 0.2, -0.24, 0), onLoom(px + 0.2, -0.24, 0), 0.15, 0.13, shade(BLUE, 3, 0.04), { bevel: 0.14 });
    b.beam(m.wood, onLoom(-px, L.warp - 0.18, -0.03), onLoom(px, L.warp - 0.18, -0.03), 0.09, 0.09, shade(WOOD, 9), { bevel: 0.2 });
    if (hi) for (const s of [-1, 1]) lashing(x, onLoom(s * px, L.warp - 0.18, 0), X, 0.115, 121010 + s, 4);
  });
}

function buildGoods(t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) {
  const { b, hi } = t, tones = [WOOL.madder, WOOL.ochre, WOOL.teal, WOOL.cream, WOOL.brown];
  // Spinngerüst mit Wollrocken
  b.within(frame(SPIN, SPIN_TURN), () => {
    for (const s of [-1, 1]) { log(x, v3(s * 1.1, -0.05, 0.42), v3(s * 1.0, SPIN_Y + 0.14, -0.03), 0.055, 0.048, POLE, 121100 + s, 0.01); log(x, v3(s * 1.1, -0.05, -0.42), v3(s * 1.0, SPIN_Y + 0.14, 0.03), 0.055, 0.048, POLE, 121104 + s, 0.01); lashing(x, v3(s * 1.0, SPIN_Y, 0), X, 0.09, 121108 + s, 5); }
    log(x, v3(-1.3, SPIN_Y, 0), v3(1.3, SPIN_Y, 0), 0.055, 0.05, WOOD, 121112, 0.006, 'both');
    for (const [i, q] of SPINDLES.entries()) woolHeap(t, v3(q.x, SPIN_Y - 0.02, 0), 0.17, 0.2, 121120 + i * 40, q.color === WOOL.cream ? undefined : [q.color, q.color, q.color]);
  });
  // Leine: Garnstränge vorn (die Tücher wehen eigens)
  for (const [i, p] of [LINE.a, LINE.b].entries()) { log(x, p.clone().setY(-0.05), p.clone().setY(p.y + 0.12), 0.065, 0.055, POLE, 121140 + i, 0.012); if (hi) for (let k = 0; k < 5; k++) t.pebble(v3(p.x + Math.sin(k * 1.26) * 0.16, 0.05, p.z + Math.cos(k * 1.26) * 0.16), 0.11, 0.08, 0.1, 121145 + k + i * 7); }
  t.tube(t.m.rope, range(0, 1, hi ? 12 : 3).map(onLine), hi ? 0.017 : 0.024, v3(0, 1, 0), new THREE.Color(0xd8b684), { sides: hi ? 5 : 3 });
  // Rohe Wolle auf einer Matte, Körbe mit Knäueln
  b.block(m.wood, 0.75, 0.05, 3.35, 1.35, 0.07, 1.0, shade(WOOD_LIGHT, 2), 'x', 0.08);
  woolHeap(t, v3(0.75, 0.09, 3.35), 0.55, 0.42, 121200);
  for (const [i, [px, z, r]] of ([[0.25, 2.35, 0.3], [0.4, 1.65, 0.25]] as const).entries()) b.within(frame(v3(px, 0.01, z)), () => {
    basket(t, r, r * 1.05, 121260 + i, false, [0xc4472e, 0xeaa93a][i], false);
    for (let k = 0; k < (hi ? 6 : 3); k++) yarnBall(t, v3(Math.sin(k * 2.4) * r * 0.5 * (k ? 1 : 0), r * (k ? 0.98 : 1.18), Math.cos(k * 2.4) * r * 0.5 * (k ? 1 : 0)), r * 0.36, tones[(k + i * 2) % 5], 121280 + k * 9 + i * 60);
  });
  for (const [i, [px, z]] of ([[-0.25, 2.75], [-0.35, 3.35]] as const).entries()) yarnBall(t, v3(px, 0.1, z), 0.1, tones[i * 2], 121400 + i * 11);
  // Fertiger Stoff: Bank mit Stapeln und Ballen
  b.within(frame(v3(3.3, 0, 3.35), -0.4), () => {
    b.block(m.wood, 0, 0.5, 0, 1.7, 0.09, 0.72, shade(WOOD_LIGHT, 5), 'x', 0.08); for (const s of [-1, 1]) b.block(m.wood, s * 0.68, 0.24, 0, 0.12, 0.48, 0.56, shade(RED, s, 0.05), 'y', 0.1);
    foldedStack(t, m, frame(v3(-0.48, 0.55, 0)), 0.56, 0.5, [WOOL.madder, WOOL.ochre, WOOL.madder, WOOL.teal, WOOL.cream], 121420);
    for (const [i, [px, y, c, s]] of ([[0.3, 0.55, WOOL.teal, WOOL.cream], [0.3, 0.55, WOOL.madder, WOOL.ochre], [0.3, 0.78, WOOL.ochre, WOOL.brown]] as const).entries()) bolt(t, m, frame(v3(px, y, i === 2 ? 0 : i ? 0.14 : -0.14)), 0.75, 0.13, c, 121440 + i, s);
  });
  // Im Haus: Regale voller Ballen, hinten Wolle
  for (const [i, px] of [-2.45, 0, 2.45].entries()) {
    for (const y of [0.5, 1.15]) { b.block(m.wood, px, y, -3.05, 2.1, 0.07, 0.62, shade(WOOD_LIGHT, i + y, 0.06), 'x', 0.06); for (let k = 0; k < 6; k++) if (hash01(i * 7 + k + y) > 0.12) bolt(t, m, frame(v3(px - 0.82 + k * 0.33, y + 0.04, -3.02), Math.PI / 2), 0.62, 0.13, tones[(k * 2 + i + Math.round(y)) % 5], 121500 + i * 20 + k + Math.round(y) * 9, tones[(k + 3) % 5]); }
    for (const s of [-1, 1]) b.block(m.wood, px + s * 1.02, 0.68, -3.05, 0.09, 1.25, 0.6, shade(WOOD, i + s), 'y', 0.1);
  }
  woolHeap(t, v3(2.6, 0.09, -1.95), 0.5, 0.45, 121600, [0xc9a37e, 0xb98f6a, 0xdcbc98]);
  woolHeap(t, v3(1.4, 0.09, -2.0), 0.42, 0.36, 121680);
  seat(t, v3(-1.35, 0, 3.05), TURN + 0.05, 1.3, 0.17, 121700);
  pot(x, 'amphora', 'band', v3(4.2, 0.01, -0.6), 0.8, 121710, { handles: 2 });
  brazier(b, m, BOWL);
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(3.1), 0.075, 0.056, POLE, 121720, 0.01);
  for (let i = 0; i < 6; i++) t.pebble(v3(Math.sin(i * 1.05) * 0.2, 0.05, Math.cos(i * 1.05) * 0.2).add(SIGN), 0.14, 0.1, 0.12, 121730 + i);
}
/** Punkt auf der durchhängenden Leine. */
function onLine(k: number): V { return LINE.a.clone().lerp(LINE.b, k).add(v3(0, -0.16 * Math.sin(k * Math.PI), 0)); }
const LINE_TURN = Math.atan2(-(LINE.b.z - LINE.a.z), LINE.b.x - LINE.a.x);
/** Auf der Leine: Garnstränge und Tücher abwechselnd. */
const HANKS = [0.07, 0.15, 0.23, 0.77, 0.85, 0.93].map((k, i) => ({ k, color: [WOOL.madder, WOOL.ochre, WOOL.teal, WOOL.cream, WOOL.madder, WOOL.ochre][i] }));
const SHEETS: Sheet[] = [
  { at: onLine(0.5), ry: LINE_TURN, w: 1.45, h: 1.25, color: WOOL.teal, trim: WOOL.cream, seed: 3 },
  // Vorhänge am Haus
  ...[-1, 1].map((s): Sheet => ({ at: v3(s * 3.0, H.top - 0.02, H.z1 + 0.16), ry: 0, w: 1.0, h: 1.75, color: s > 0 ? WOOL.madder : WOOL.ochre, trim: s > 0 ? WOOL.ochre : WOOL.madder, seed: 11 + s, wind: 0.55 })),
];

const S: BronzeYard = {
  key: 'weberei-1', distance: 62, flags: [{ at: v3(0, RIDGE - 0.1, -2.55), top: 1.6, len: 1.2, h: 0.46, dir: 1, color: WOOL.madder }],
  flames: [{ at: BOWL.clone().add(v3(0, 0.86, 0)), size: 1.15, floor: 0 }],
  fill: (t, m, x) => {
    yard(t, R, rim, undefined, 0.9);
    openShed(t, m, x, H, { ridge: RIDGE, roof: 'straw', earth: true, seed: 121800, bays: 3, windows: [-2.4, 0, 2.4], wall: 0xf2bd78, band: RED, motif: 'ram', ink: 0x9c3f2c });
    buildLoom(t, m, x);
    buildGoods(t, m, x);
    dressYard(t, R, rim, 70, 80, (px, z) => z > -1 && Math.hypot(px, z) > 3.6 && Math.hypot(px, z) < R - 0.1 && Math.hypot(px - SIGN.x, z - SIGN.z) > 0.4);
  },
  moving: [
    { name: 'banner', at: SIGN.clone().add(v3(0, 2.85, 0.13)), build: (t) => banner(t, 0.85, 1.2, { ground: 0x9c3f2c, motif: 'loom', ink: 0xf6cf88, trim: SUN }, 121900), move: (o, t) => { o.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0); } },
    {
      // Tuchbaum mit Griffen: dreht sich beim Aufrollen
      name: 'tuchbaum', at: LOOM, ry: TURN,
      build: (t, m) => {
        const { b } = t, w = L.w / 2;
        b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -w - 0.5], [0.075, -w - 0.48], [0.075, w + 0.48], [0.001, w + 0.5]], t.hi ? 14 : 15, () => shade(WOOD, 4)));
        for (const s of [-1, 1]) for (const a of [0, 1]) b.within(frame(v3(s * (w + 0.4), 0, 0), 0, (a * Math.PI) / 2), () => b.block(m.wood, 0, 0, 0, 0.055, 0.62, 0.055, shade(OCHRE, a + s, 0.06), 'y', 0.2));
      },
      move: (o, t) => { o.position.copy(onLoom(0, 0, -L.roll)); o.rotation.set(LEAN + loomState(L, t).turn, 0, 0); },
    },
    {
      name: 'litzenstab', at: LOOM, ry: TURN,
      build: (t, _m, x) => {
        log(x, v3(-L.w / 2 - 0.34, 0, 0.09), v3(L.w / 2 + 0.34, 0, 0.09), 0.034, 0.032, WOOD_LIGHT, 121910, 0.004, 'both');
        if (t.hi) for (let i = 0; i < 30; i++) { const px = ((i + 0.75) / 30 - 0.5) * L.w; t.tube(t.m.rope, [v3(px, 0.02, 0.125), v3(px, 0.045, 0.06), v3(px, 0, -0.01), v3(px, -0.045, 0.06)], 0.007, X, new THREE.Color(WOOL.madder), { sides: 3, closed: true }); }
      },
      move: (o, t) => { const s = loomState(L, t); o.position.copy(onLoom(0, L.heddle, s.shed * 0.055)); o.rotation.x = LEAN; },
    },
    {
      // Webschwert: schlägt jeden Schuss nach oben fest
      name: 'schwert', at: LOOM, ry: TURN,
      build: (t, m) => { t.b.beam(m.wood, v3(-L.w / 2 - 0.28, 0, 0), v3(L.w / 2 + 0.3, 0, 0), 0.022, 0.085, shade(0xe8bd80, 3), { bevel: 0.3 }); t.b.block(m.bronze, L.w / 2 + 0.34, 0, 0, 0.1, 0.06, 0.05, new THREE.Color(BRONZE), 'x', 0.2); },
      move: (o, t) => { const s = loomState(L, t); o.position.copy(onLoom(0, lerp(s.fell + 0.2, s.fell + 0.09, s.beat), 0.075)); o.rotation.x = LEAN; },
    },
    ...[0, 1].map((k) => ({
      name: `gewichte${k}`, at: LOOM, ry: TURN,
      build: (t: UrzeitBuilder) => { const n = 11; for (let i = 0; i < n; i++) loomWeight(t, v3(((i + 0.5) / n - 0.5) * L.w, (hash01(i + k * 20) - 0.5) * 0.05, 0), 0.085, 121920 + i + k * 20); },
      move: (o: THREE.Object3D, t: number) => { const s = loomState(L, t); o.position.copy(onLoom(0, L.warp - 0.02, (k ? 1 : -1) * (0.05 + s.shed * 0.02))); o.rotation.x = 0.06 * Math.sin(t * 3.1 + k * 2) * (0.4 + Math.abs(s.shed)); },
    })),
    ...SPINDLES.flatMap((q, i) => {
      const at = v3(q.x, SPIN_Y - 0.04, 0.02).applyAxisAngle(v3(0, 1, 0), SPIN_TURN).add(SPIN), len = (t: number) => spinLength(t, 0.2, 1.42, q.wait);
      return [
        { name: `spindel${i}`, at, build: (t: UrzeitBuilder) => spindle(t, q.color, 121960 + i), move: (o: THREE.Object3D, t: number) => { const l = len(t); o.position.y = -l; o.rotation.y = t * 9; o.rotation.z = 0.03 * Math.sin(t * 2.2 + i); } },
        { name: `faden${i}`, at, build: (t: UrzeitBuilder) => t.tube(t.m.rope, [v3(0, 0, 0), v3(0, -1, 0)], 0.009, v3(0, 0, 1), shade(q.color, i, 0.03), { sides: 4 }), move: (o: THREE.Object3D, t: number) => { o.scale.y = len(t) + 0.02; } },
      ];
    }),
    ...HANKS.map((q, i) => ({ name: `strang${i}`, at: onLine(q.k), ry: LINE_TURN, build: (t: UrzeitBuilder) => hank(t, 0.85 + hash01(i) * 0.2, 0.085, q.color, 121980 + i * 9), move: (o: THREE.Object3D, t: number) => { o.rotation.x = 0.07 * Math.sin(t * 1.7 + i * 0.9) + 0.03; } })),
  ],
};

export const webereiModel = (kit: BauKit, far = false): THREE.Group => bronzeModel(kit, far, S);
/** Weberei fürs Spiel: dazu das wachsende Tuch am Webstuhl und die Tücher im Wind. */
export function buildWeberei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildBronzeYard(kit, daylight, anims, S), loom = place(new THREE.Group(), frame(LOOM, TURN).multiply(frame(v3(0, BEAM_Y, 0), 0, LEAN)));
  g.add(loom);
  loomWork(loom, anims, L);
  clothLine(g, kit, anims, SHEETS);
  return g;
}
