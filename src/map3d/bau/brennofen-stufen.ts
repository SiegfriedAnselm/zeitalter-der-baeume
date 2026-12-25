// Brennofen, Ausbaustufen 2–5 (s_brickkiln): Ein Wagen voll roher Lehmziegel fährt aus der Ziegelhalle quer über den Hof in den großen Rundofen.
// Das Schiebetor senkt sich, das Feuer brennt, das Tor hebt sich wieder, und der Wagen bringt rot gebrannte Ziegel zurück. Davor trocknen in einer
// offenen Halle die nächsten, am Streichtisch wird geformt, daneben stehen die fertigen Stapel. Ofen, Schlot, Ladung und Stapel wachsen mit jeder
// Stufe, ab der Antike brennt hinten ein zweiter Ofen. Meter (Platz 5,1 bis 6,7 m), Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { tub } from './baustoff';
import * as B from './bronze';
import { addSoftSmoke } from './effekte';
import { cycle } from './fliessen';
import { fitting, onCart } from './grube-stufen';
import { besidePier, FLOOR, house, light, lightFire, pier, way, type House } from './haus-stufen';
import { stoneOf } from './krieger-stufen';
import { shuttleHouse, shuttleParts, style, type Shuttle } from './land-stufen';
import { splitRack } from './lager-stufen';
import { brick, brickField, brickStack, FIRED, kilnFire, RAW_BRICK } from './ofen';
import { gateFrame, gateParts, kiln, mouthFire, mouthFront, rimOf, ventTop, type Gate, type Kiln, type Mouth } from './ofen-stufen';
import { BLUE as REN_BLUE } from './renaissance';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, shade, v3 } from './teile';
import { dressYard, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße je Stufe ───────────────────────────────────

type Stack = [x: number, z: number, ry: number, nx: number, nz: number, rows: number];
/** `z` = Achse von Halle und Ofen, `d` = Tiefe der Halle, `r`/`h`/`cap`/`hv` = Ofen (Radius, Wand, Kuppel, Schlot), `load` = Ladung (Felder quer, längs, Lagen), `dry` = Trockenhalle [Breite, Tiefe], `back` = weitere Öfen [x, z, r], `gx` = Mitte des Eingangs, `table` = Streichtisch links am Weg. */
const Q = [
  { R: 4.9, z: -1.25, o: { w: 2.8, d: 2.6, H: 3.2 }, r: 1.95, h: 2.25, cap: 1.25, hv: 0.75, load: [3, 4, 4], dry: [2.5, 1.35, 2.15, 2], back: [], stacks: [[2.42, 2.25, 0.2, 4, 2, 6], [3.75, 1.5, -0.3, 2, 2, 5]] as Stack[], gx: 0.35, table: [-0.95, 2.15] },
  { R: 5.45, z: -1.3, o: { w: 3.0, d: 2.9, H: 3.6 }, r: 2.12, h: 2.4, cap: 1.5, hv: 1.15, load: [3, 4, 5], dry: [2.9, 1.45, 2.5, 2], back: [[-0.15, -3.95, 1.05]], stacks: [[2.62, 2.6, 0.2, 5, 2, 7], [4.2, 1.75, -0.3, 2, 3, 7]] as Stack[], gx: 0.45, table: [-0.9, 2.45] },
  { R: 6.0, z: -1.35, o: { w: 3.15, d: 3.3, H: 3.4, up: 0.9 }, r: 2.32, h: 2.55, cap: 1.8, hv: 1.6, load: [3, 5, 6], dry: [3.3, 1.55, 2.6, 3], back: [[0.25, -4.35, 1.28]], stacks: [[2.6, 2.75, 0.2, 5, 3, 8], [4.5, 2.2, -0.35, 3, 3, 8], [3.15, 4.2, 0.15, 3, 2, 5]] as Stack[], gx: 0.45, table: [-0.95, 2.75] },
  { R: 6.55, z: -1.45, o: { w: 3.3, d: 3.6, H: 3.35, up: 1.3 }, r: 2.52, h: 2.7, cap: 2.1, hv: 1.95, load: [3, 5, 7], dry: [3.6, 1.65, 2.8, 3], back: [[0.35, -4.75, 1.45], [-2.6, -5.1, 1.12]], stacks: [[2.9, 2.85, 0.15, 6, 3, 9], [5.05, 2.35, -0.4, 3, 4, 9], [2.8, 4.65, 0.12, 4, 2, 7], [4.4, 4.2, -0.5, 2, 2, 5]] as Stack[], gx: 0.55, table: [-0.9, 3.0] },
] as const;
const q = (T: number) => Q[T - 2];
const CYCLE = 52;
const hallX = (T: number) => -(q(T).R - q(T).o.d / 2 - 0.42), at = (T: number) => v3(q(T).R - q(T).r - 0.38, 0, q(T).z);
const door: Mouth = { a: -Math.PI / 2, w: 0.82, h: 1.52, deep: 2.75, T: 0.3, crest: false };
const flues = (T: number): Mouth[] => [0.35, -0.45, 1.35, ...(T > 3 ? [2.4] : [])].map((a) => ({ a, w: 0.25, h: 0.5, deep: 0.65, T: 0.18 }));
const main = (T: number): Kiln => ({ r: q(T).r, h: q(T).h, cap: q(T).cap, rv: 0.36 + T * 0.03, hv: q(T).hv, seed: 12000 + T * 100, mouths: [door, ...flues(T)], piers: [-0.05, 0.82, 1.9, ...(T > 2 ? [3.0] : []), ...(T > 3 ? [-0.88] : [])] });
const small = (T: number, i: number): Kiln => { const r = q(T).back[i]![2]; return { r, h: r * 1.1, cap: r * 0.75, rv: r * 0.24, hv: r * 0.5, seed: 12500 + T * 40 + i * 9, mouths: [{ a: i ? 2.6 : 2.2, w: 0.24, h: 0.46, deep: r * 0.5, T: 0.16 }, { a: i ? -2.4 : -2.5, w: 0.24, h: 0.46, deep: r * 0.5, T: 0.16 }] }; };

// ── Ablauf ──────────────────────────────────────────

/** Wagenmitte im Ofen. */
const stop = (T: number) => at(T).x - mouthFront(main(T), door) + 1.28 - hallX(T);
const cart = (T: number): Shuttle => ({ n: style(T), at: v3(hallX(T), 0, q(T).z), ry: Math.PI / 2, T: CYCLE, fold: true, o: { ...q(T).o, bays: 1, seed: 12200 + T * 40 }, stops: [[2.2, 0.1], [10, stop(T)], [33, stop(T)], [41, 0.1]], gate: [[0, 2.1, 9, 11], [31, 33.4, 41.6, 43.6]], load: ({ b, x }) => { for (const z of [-0.6, 0, 0.6]) b.slab(x.m.wood, -0.54, 0.54, 0, 0.05, z - 0.06, z + 0.06, shade(0xc99c66, z * 9), { bev: 0.01 }); } });
const gate = (T: number): Gate => ({ n: style(T), name: 'ofen', at: at(T).add(v3(-mouthFront(main(T), door), 0, 0)), ry: -Math.PI / 2, w: door.w, h: door.h, T: 0.3, keys: [[2.6, 0], [4.8, 1], [10.8, 1], [12.8, 0], [30.4, 0], [32.6, 1], [37.4, 1], [39.6, 0]] });
/** Im geschlossenen Ofen werden die rohen Ziegel rot, in der geschlossenen Halle wird neu geladen. */
const fired = (t: number) => { const u = cycle(t, CYCLE); return u > 21 && u < 47; };

function moving(T: number): NonNullable<StageSpec['moving']> {
  const s = cart(T), [nx, nz, rows] = q(T).load, ware = (name: string, tones: number[], on: (t: number) => boolean) => ({ name, at: v3(0, 0, 0), move: (o: THREE.Object3D, t: number) => { const p = onCart(s, t, 0.05); o.visible = on(t); o.position.copy(p.p); o.rotation.order = 'YXZ'; o.rotation.set(p.pitch, p.yaw, 0); }, build: (k: Kits) => brickStack(k.t, v3(0, 0, 0), 0, nx, nz, rows, tones, 12300 + T, 2) });
  return [...shuttleParts(s, 'ziegel'), ...gateParts(gate(T), CYCLE), ware('rohziegel', RAW_BRICK, (t) => !fired(t)), ware('gebrannt', FIRED, fired)];
}

// ── Festes ──────────────────────────────────────────

/** Trockenhalle vor der Ziegelhalle: offen nach vorn, innen Bretter voller roher Ziegel. */
const dryAt = (T: number) => v3(-(q(T).R - q(T).dry[0] / 2 - 0.62), 0, q(T).z + q(T).o.w / 2 + 0.55 + q(T).dry[1] / 2);
function dryHall(k: Kits, T: number) {
  const n = style(T), [w, d, H, bays] = q(T).dry, { b, t, x, far } = k, y = FLOOR[n], o: House = { w, d, H: H + y, bays, seed: 12400 + T * 20, rise: n === 4 ? 0.35 : n === 5 ? 0.95 : 0.7, porch: d - 0.16, blind: true, doors: [], arch: 0.84 };
  b.within(frame(dryAt(T)), () => {
    house(k, n, o); const top = n === 3 ? H - 0.98 : H - 0.3, L = T < 4 ? 3 : 4, z0 = -d / 2 + 0.2, z1 = d / 2 - (n > 4 ? 0.52 : 0.42), W = w / 2 - (n === 4 ? 0.36 : 0.2);
    for (let j = 0; j < L; j++) {
      const yy = y + 0.08 + (j * (top - 0.12)) / L; b.slab(x.m.wood, -W, W, yy, yy + 0.045, z0, z1, shade(0xc99c66, j, 0.07), { bev: 0.01, under: true });
      const N = far ? 3 : Math.floor((W * 2) / 0.24), M = far ? 1 : Math.max(2, Math.floor((z1 - z0) / 0.37)); for (let i = 0; i < N; i++) for (let m = 0; m < M; m++) brick(t, frame(v3(lerp(-W + 0.12, W - 0.12, i / (N - 1)), yy + 0.12, lerp(z0, z1, (m + 0.5) / M)), Math.PI / 2), far ? (z1 - z0) * 0.94 : 0.33, far ? 0.15 : 0.15, far ? 0.2 : 0.1, RAW_BRICK, 12420 + j * 90 + i * 7 + m);
    }
    for (const e of [-1, 1]) for (const z of [z0 + 0.04, z1 - 0.04]) b.block(x.m.wood, e * (W - 0.02), y + top / 2, z, 0.08, top - 0.05, 0.08, shade(0x9c7148, e), 'y', 0.12);
  });
}
/** Streichtisch mit Lehmklumpen, Holzrahmen und frischen Ziegeln, daneben Bottich und Lehmhaufen. */
function table(k: Kits, T: number) {
  const { b, t, x, far } = k, n = style(T), [X, Z] = q(T).table, { mat, c } = stoneOf(k, n), [m, mc] = fitting(k, n), L = 0.62 + T * 0.06, H = 0.8;
  b.within(frame(v3(X, 0, Z), Math.PI / 2), () => {
    for (const e of [-1, 1]) b.slab(mat, e * (L - 0.2) - 0.11, e * (L - 0.2) + 0.11, 0, H - 0.09, -0.27, 0.27, c(e + 4), { bev: 0.03 }); b.slab(x.m.wood, -L, L, H - 0.09, H, -0.38, 0.38, shade(0xd8ab74, 2), { bev: 0.02, under: true }); for (const e of [-1, 1]) b.block(m, e * (L - 0.03), H - 0.045, 0, 0.08, 0.1, 0.78, mc, 'z', 0);
    b.blob(t.m.stone, v3(-L + 0.3, H + 0.1, -0.05), 0.22, 0.15, 0.2, new THREE.Color(0xc0855a), 5, 0.9, 0.08, 12, 7);
    for (const e of [-1, 1]) { b.block(x.m.wood, 0.02, H + 0.05, e * 0.11, 0.44, 0.1, 0.035, shade(0xb07c4a, e), 'x', 0.05); b.block(x.m.wood, 0.02 + e * 0.2, H + 0.05, 0, 0.035, 0.1, 0.22, shade(0xb07c4a, e + 3), 'z', 0.05); } b.block(t.m.stone, 0.02, H + 0.035, 0, 0.34, 0.06, 0.16, new THREE.Color(0xd09a68), 'x', 0);
    for (let i = 0; i < 2; i++) brick(t, frame(v3(L - 0.24, H + 0.05, -0.16 + i * 0.27), 0.05), 0.33, 0.1, 0.16, RAW_BRICK, 12600 + i);
    b.within(frame(v3(-L - 0.42, 0, -0.1)), () => { tub(k.M, 0.27, 0.42, 12610); b.lathe(t.m.stone, [[0.23, 0.35], [0.001, 0.35]], far ? 27 : 18, () => new THREE.Color(0x7fa8ac)); });
  });
}

const PIERS = (T: number) => { const R = q(T).R - 0.45, x = q(T).gx; return [-1, 1].map((e) => { const X = x + e * 1.12; return v3(X, 0, Math.sqrt(R * R - X * X)); }); };
const LAMPS = (T: number) => [v3(q(T).gx - 1.15, 0, q(T).z + 1.45), v3(dryAt(T).x - q(T).dry[0] * 0.4, 0, dryAt(T).z + q(T).dry[1] / 2 + 0.62)];

const build = (T: number) => (k: Kits) => {
  const n = style(T), { R, z, back, stacks, gx } = q(T), rim = rimOf(R, 1201), K = at(T), M = main(T), red = new THREE.Color(0xc98a62), soot = new THREE.Color(0x7a6656), D = dryAt(T);
  yard(k.t, R, rim, (px, pz, c) => { c.lerp(red, 0.5 * Math.max(...stacks.map(([a, e]) => 1 - smoothstep(Math.hypot(px - a, pz - e), 0.7, 1.7)))); c.lerp(soot, 0.45 * (1 - smoothstep(Math.hypot(px - K.x, pz - K.z), M.r, M.r + 0.9))); return 1.15; });
  const wx = hallX(T) + q(T).o.d / 2 + 1.72; way(k, n, wx, K.x - M.r + 0.1, z - 0.78, z + 0.78, 12050); way(k, n, gx - 0.68, gx + 0.68, z + 0.79, PIERS(T)[0].z + 0.12, 12060);
  shuttleHouse(k, cart(T)); k.b.within(frame(K), () => kiln(k, n, M)); gateFrame(k, gate(T));
  for (const [i, [bx, bz]] of back.entries()) k.b.within(frame(v3(bx, 0, bz)), () => kiln(k, n, small(T, i)));
  dryHall(k, T); table(k, T);
  for (const [i, [sx, sz, ry, nx, nz, rows]] of stacks.entries()) { const { mat, c } = stoneOf(k, n); k.b.within(frame(v3(sx, 0, sz), ry), () => k.b.slab(mat, -nx * 0.18 - 0.1, nx * 0.18 + 0.1, 0, 0.1, -nz * 0.18 - 0.1, nz * 0.18 + 0.1, c(i), { bev: 0.03 })); brickStack(k.t, v3(sx, 0.1, sz), ry, nx, nz, rows, FIRED, 12700 + i * 300, 4); }
  if (T < 4) brickField(k.t, v3(-1.6 - T * 0.1, 0, q(T).table[1] + 0.35), 0.1, 3, 3, RAW_BRICK, 12800);
  // Feuerholz neben dem Schürloch
  const fx = K.x + 0.2 * M.r + 0.95; { const zz = K.z + M.r + 0.2; k.b.within(frame(v3(fx + 0.35, 0, zz), 0.55), () => splitRack(k, { x0: -0.45, x1: 0.45, y: 0.02, h: 0.5 + T * 0.07, z0: -0.3, z1: 0.28 }, 12900, 0.9)); }
  PIERS(T).forEach((p, i) => pier(k, n, p, 1.2 + T * 0.13, 0.4 + T * 0.03, 12080 + i)); LAMPS(T).forEach((p, i) => light(k, n, p, 12090 + i));
  dressYard(k.t, R, rim, 60, 60, (px, pz) => Math.hypot(px, pz) < R - 0.1 && Math.hypot(px - K.x, pz - K.z) > M.r + 0.3 && !(px < 1 && Math.abs(pz - z) < 2) && !(Math.abs(px - D.x) < q(T).dry[0] / 2 + 0.3 && Math.abs(pz - D.z) < 1.3) && !(px > gx - 2.2 && px < gx + 1 && pz > z) && stacks.every(([a, e, , nx]) => Math.hypot(px - a, pz - e) > nx * 0.2 + 0.35) && back.every(([a, e, r]) => Math.hypot(px - a, pz - e) > r + 0.2));
};

// ── Stufen ──────────────────────────────────────────

const stage = (T: number, colors: [number, number]): StageSpec => {
  const n = style(T), M = main(T), K = at(T), P = PIERS(T), [tx, tz] = q(T).table, fa = flues(T)[1].a, gx = q(T).gx, stoke = v3(K.x + Math.sin(fa) * (M.r + 0.85), 0, K.z + Math.cos(fa) * (M.r + 0.85));
  return {
    key: `brennofen-${T}`, distance: 40 + T * 4, build: build(T), moving: moving(T), fires: LAMPS(T).map((p) => lightFire(n, p)),
    flags: P.map((p, i) => ({ at: besidePier(p, 0.4 + T * 0.03, i ? 1 : -1), top: 2.6 + T * 0.25, len: 0.9, h: 0.46, dir: (i ? 1 : -1) as 1 | -1, color: colors[i] })),
    work: [
      { at: [tx + 0.85, tz], face: -Math.PI / 2, job: 'streicht Lehm in den Holzrahmen und formt Ziegel', path: [[gx, P[0].z], [gx, tz + 0.6], [tx + 0.85, tz]] },
      { at: [stoke.x, stoke.z], face: fa + Math.PI, job: 'legt Holz nach und schürt das Feuer', path: [[gx, P[0].z], [gx + 0.1, tz - 0.9], [stoke.x, stoke.z]] },
    ],
    effects: (g, day, anims, kit) => {
      kilnFire(g, kit, day, anims, [...flues(T).map((o) => mouthFire(M, o, 0.3, K)), { at: v3(K.x - mouthFront(M, door) + door.deep - 0.32, 0.02, K.z), ry: -Math.PI / 2, w: 0.42, h: 0.5, deep: 0.28, flame: 0 }, ...q(T).back.flatMap(([x, z], i) => small(T, i).mouths.map((o) => mouthFire(small(T, i), o, 0, v3(x, 0, z))))]);
      addSoftSmoke(g, day, anims, K.clone().setY(ventTop(M) - 0.08), { opacity: 0.55, size: 1.4 + T * 0.1, height: 3.8 });
      for (const [i, [x, z]] of q(T).back.entries()) addSoftSmoke(g, day, anims, v3(x, ventTop(small(T, i)) - 0.05, z), { opacity: 0.4, size: 0.9, height: 2.6 });
    },
  };
};
export const BRENNOFEN_STUFEN: Stages = { 2: stage(2, [B.RED, B.OCHRE]), 3: stage(3, [A.RED, A.BLUE]), 4: stage(4, [0xb5392f, 0xe0a53c]), 5: stage(5, [REN_BLUE, 0xb5392f]) };
