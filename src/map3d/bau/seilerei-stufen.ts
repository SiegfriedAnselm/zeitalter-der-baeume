// Seilerei, Ausbaustufen 2–5 (s_ropery): Die Seilbahn quer über den Hof schlägt ein Seil nach dem anderen. Links drehen sich im großen Ring drei Haken
// und verdrillen die Litzen, das Leitholz auf seinem Wagen fährt nach links und lässt hinter sich das fertige Seil zurück; dann zieht die Trommel
// rechts das Seil ein, und der Wagen holt neue Litzen von den Garnrollen. Ab Stufe 4 laufen zwei Bahnen abwechselnd.
// Bahn, Seil und Trommel werden mit jeder Stufe länger, dicker und größer; hinten die lange offene Halle voller Seile und Faserzöpfe.
// Seile bleiben Seile: wertvoller werden Halle, Räder und Beschläge. Meter (Platz 5,6 bis 7,3 m), Vorderseite +Z.
import * as THREE from 'three';
import type { Anim } from '../models';
import * as A from './antike';
import * as B from './bronze';
import { stretch } from './esse';
import { DYES, FIBER, laidRope, ropePile, spool, tress } from './fasern';
import { cycle, poolMaterial } from './fliessen';
import { fitting } from './grube-stufen';
import { besidePier, FLOOR, house, light, lightFire, pier, way, type House } from './haus-stufen';
import { hash01, type BauKit } from './kit';
import { stoneOf } from './krieger-stufen';
import { style } from './land-stufen';
import { rimOf } from './ofen-stufen';
import { BLUE as REN_BLUE } from './renaissance';
import { kitSwarm, type Kits, type Stages, type StageSpec } from './stufen';
import { frame, pol, range, shade, TAU, v3, type V } from './teile';
import { dressYard, ROPE, yard } from './urzeit';
import type { DaylightState } from '../grund';
import { bar, basin, flywheel, liquid, post, timber } from './werk-stufen';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße je Stufe ───────────────────────────────────

/** `rows` = Bahnen (Mitte Z), `r` = halbe Dicke des Seils, `rd` = Trommel, `pile` = großer Seilring [Halbmesser, Lagen]. */
const Q = [
  { R: 5.35, rows: [0.95], r: 0.055, rd: 0.62, hall: { w: 6.0, d: 1.7, H: 4.2, bays: 4 }, pile: [0.72, 8] },
  { R: 5.95, rows: [1.05], r: 0.07, rd: 0.78, hall: { w: 6.9, d: 1.9, H: 3.5, bays: 5 }, pile: [0.84, 9] },
  { R: 6.5, rows: [1.55, -0.55], r: 0.078, rd: 0.86, hall: { w: 7.8, d: 2.0, H: 3.4, bays: 4, up: 1.0 }, pile: [0.96, 10] },
  { R: 7.1, rows: [1.7, -0.6], r: 0.092, rd: 1.0, hall: { w: 8.8, d: 2.2, H: 3.4, bays: 6, up: 1.6 }, pile: [1.1, 11] },
] as const;
const q = (T: number) => Q[T - 2];
/** Höhe des Seils. */
const Y = 1.22;
const TONES: Array<[number, number, number]> = [[DYES.red, 0xf0cf94, 0xf0cf94], [0x4a86b8, 0xf6e2b4, DYES.sun]];
/** Haken, Trommel und Fahrweg des Leitholzes; die Strecke ist ein Vielfaches des Seilstücks, damit das Muster nahtlos weiterläuft. */
const seg = (T: number) => q(T).r * 7;
const ends = (T: number, z: number) => { const { R, rd } = q(T), w = Math.sqrt(R * R - (Math.abs(z) + 0.45) ** 2), hook = -w + 1.55, drum = w - rd - 0.38, xR = drum - rd - 0.5, xL = xR - Math.floor((xR - hook - 0.62) / seg(T)) * seg(T); return { hook, drum, xL, xR }; };

// ── Ablauf ──────────────────────────────────────────

const LOOP = 32, LAY = [1, 15] as const, WIND = [16, 22.5] as const, BACK = [23.5, 31] as const;
/** Zweite Bahn: um eine halbe Runde versetzt. */
const time = (t: number, i: number) => cycle(t + 4, LOOP, i * 16);
const run = (c: number, [a, b]: readonly [number, number]) => { const k = Math.min(1, Math.max(0, (c - a) / (b - a))), e = 0.1; return k < e ? (k * k) / (2 * e * (1 - e)) : k > 1 - e ? 1 - ((1 - k) * (1 - k)) / (2 * e * (1 - e)) : (k - e / 2) / (1 - e); };
/** Ort des Leitholzes: 0 = rechts an der Trommel, 1 = links bei den Haken. */
const cartK = (c: number) => run(c, LAY) - run(c, BACK);
/** Drehung der Haken (und des Seils): ganze Umdrehungen je Runde. */
const TWIST = 14, twist = (c: number) => run(c, LAY) * TWIST * TAU;
const RING = 0.4, HOOK_R = 0.2;
const hookAt = (T: number, z: number, j: number): V => { const a = (j / 3) * TAU; return v3(ends(T, z).hook, Y + Math.cos(a) * HOOK_R, z + Math.sin(a) * HOOK_R); };
const spoolAt = (T: number, z: number, j: number): V => v3(ends(T, z).hook - 0.95, 0.72 + j * 0.42, z);

function moving(T: number): NonNullable<StageSpec['moving']> {
  const n = style(T), { rd, r } = q(T);
  return q(T).rows.flatMap((z, i): NonNullable<StageSpec['moving']> => {
    const e = ends(T, z), D = e.xR - e.xL, cartX = (t: number) => lerp(e.xR, e.xL, cartK(time(t, i))), wheel = 0.13;
    return [
      { name: `leitholz${i}`, at: v3(e.xR, 0, z), move: (o, t) => { o.position.x = cartX(t) - e.xR; }, build: (k) => cart(k, n, r) },
      ...[-1, 1].map((s): NonNullable<StageSpec['moving']>[number] => ({ name: `wagenrad${i}${s}`, at: v3(e.xR + s * 0.2, 0.188 + wheel, z), move: (o, t) => { const x = cartX(t) - e.xR; o.position.x = x; o.rotation.z = -x / wheel; }, build: (k) => { const [met, mc] = fitting(k, n); for (const f of [-1, 1]) k.b.within(frame(v3(0, 0, f * 0.25), Math.PI / 2), () => flywheel(k, n, wheel, 0.05, 4, 17000 + s)); k.b.beam(met, v3(0, 0, -0.27), v3(0, 0, 0.27), 0.035, 0.035, mc, { bevel: 0 }); } })),
      { name: `ring${i}`, at: v3(e.hook, Y, z), move: (o, t) => { o.rotation.x = -(twist(time(t, i)) * 0.075) / RING; }, build: (k) => { const [met, mc] = fitting(k, n); k.b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => { k.b.lathe(k.x.m.wood, [[RING - 0.07, -0.06], [RING, -0.06], [RING - 0.02, 0], [RING, 0.06], [RING - 0.07, 0.06], [RING - 0.07, -0.06]], k.far ? 18 : 40, (a) => timber(n, Math.floor(a * 1.9))); k.b.lathe(met, [[RING - 0.05, 0.061], [RING - 0.015, 0.075], [RING + 0.004, 0.061]], k.far ? 18 : 40, () => mc); }); if (!k.far) for (let j = 0; j < 24; j++) { const a = (j / 24) * TAU; k.b.block(met, 0, Math.cos(a) * (RING - 0.085), Math.sin(a) * (RING - 0.085), 0.07, 0.035, 0.035, mc, 'x', 0.1); } } },
      ...[0, 1, 2].map((j): NonNullable<StageSpec['moving']>[number] => ({ name: `haken${i}${j}`, at: hookAt(T, z, j), move: (o, t) => { o.rotation.x = -twist(time(t, i)); }, build: (k) => { const [met, mc] = fitting(k, n), { b } = k; b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => { b.lathe(met, [[0.05, -0.05], [0.105, -0.045], [0.105, 0.045], [0.05, 0.05]], k.far ? 12 : 18, () => mc); b.lathe(met, [[0.03, -0.16], [0.035, 0.12]], k.far ? 9 : 10, () => mc); }); if (!k.far) for (let m = 0; m < 9; m++) { const a = (m / 9) * TAU; b.block(met, 0, Math.cos(a) * 0.112, Math.sin(a) * 0.112, 0.07, 0.03, 0.03, mc, 'x', 0.1); } b.tube(met, [v3(0.1, 0, 0), v3(0.17, 0.035, 0), v3(0.23, 0.03, 0), v3(0.24, -0.015, 0), v3(0.2, -0.035, 0)], [0.016], mc, 6); } })),
      ...[0, 1, 2].map((j): NonNullable<StageSpec['moving']>[number] => ({ name: `garn${i}${j}`, at: spoolAt(T, z, j), move: (o, t) => { o.rotation.z = (-(1 - cartK(time(t, i))) * D) / 0.14; }, build: (k) => bobbin(k, n, 0.18, 0.42, TONES[i][j], 17020 + j) })),
      { name: `trommel${i}`, at: v3(e.drum, Y + rd, z), move: (o, t) => { o.rotation.z = (run(time(t, i), WIND) * D) / rd; }, build: (k) => reel(k, T, i) },
      // Schwungrad mit Riemen auf den Ring
      ...(i ? [] : [{ name: 'schwungrad', at: wheelAt(T), move: (o: THREE.Object3D, t: number) => { o.rotation.x = -t * 1.3; }, build: (k: Kits) => flywheel(k, n, wheelR(T), 0.1, T > 3 ? 8 : 6, 17030, -1) }]),
    ];
  });
}
const wheelR = (T: number) => 0.52 + T * 0.04;
const wheelAt = (T: number) => { const { rows } = q(T); return v3(ends(T, rows[0]).hook, Y, rows.length > 1 ? (rows[0] + rows[1]!) / 2 : rows[0] - RING - wheelR(T) - 0.3); };
/** Garnrolle, Achse Z, Mitte im Ursprung. */
function bobbin(k: Kits, n: number, R: number, L: number, color: number, seed: number) {
  const { b, t, far } = k, [met, mc] = fitting(k, n), s = far ? 12 : 22; b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => {
    for (const e of [-1, 1]) b.lathe(k.x.m.wood, [[0.001, e * L * 0.5 - 0.02], [R, e * L * 0.5 - 0.02], [R, e * L * 0.5 + 0.02], [0.001, e * L * 0.5 + 0.02]], s, (a) => shade(0xd9ae74, seed + Math.floor(a * 1.3) + e, 0.12)); b.lathe(met, [[0.03, -L * 0.5 - 0.1], [0.03, L * 0.5 + 0.1]], far ? 9 : 10, () => mc);
    b.lathe(t.m.rope, far ? [[R * 0.8, -L * 0.48], [R * 0.8, L * 0.48]] : range(-0.47, 0.47, 28).map((y, i): [number, number] => [R * (i % 2 ? 0.8 : 0.72), y * L]), s, (a) => shade(color, seed + Math.floor(a * 3), 0.06));
  });
}
/** Große Trommel, Achse Z: zwei Räder, dazwischen das aufgewickelte Seil; unten läuft das Seil bei −rd auf. */
const DRUM_W = 0.56;
function reel(k: Kits, T: number, i: number) {
  const { b, t, x, far } = k, n = style(T), { rd, r } = q(T), [met, mc] = fitting(k, n), s = far ? 24 : 40, R = rd + 0.17, tones = TONES[i];
  b.within(frame(v3(0, 0, 0), Math.PI / 2), () => { for (const e of [-1, 1]) b.within(frame(v3(e * DRUM_W * 0.5, 0, 0)), () => flywheel(k, n, R, 0.08, 8, 17040 + e)); });
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(met, [[0.05, -DRUM_W / 2 - 0.3], [0.05, DRUM_W / 2 + 0.3]], far ? 9 : 12, () => mc); b.lathe(x.m.wood, [[rd - r * 2.4, -DRUM_W / 2 + 0.04], [rd - r * 2.4, DRUM_W / 2 - 0.04]], s, (a) => shade(0xc99a62, Math.floor(a * 3), 0.1)); });
  const m = Math.floor((DRUM_W - 0.1) / (r * 2)); for (let j = 0; j < m; j++) { const z = (j - (m - 1) / 2) * r * 2; if (far) b.within(frame(v3(0, 0, z), 0, Math.PI / 2), () => b.lathe(t.m.rope, [[rd - r, -r], [rd, -r * 0.3], [rd, r * 0.3], [rd - r, r]], 24, () => shade(tones[1], j, 0.08))); else t.tube(t.m.rope, range(0, TAU, 40).slice(0, 40).map((a) => v3(Math.sin(a) * (rd - r), Math.cos(a) * (rd - r), z)), r, v3(0, 0, 1), shade(j % 3 === i ? tones[0] : tones[1], j, 0.06), { sides: 7, closed: true, vScale: 0.32 / r }); }
}
/** Leitholz: Wagen mit gekerbtem Kegel; von links laufen drei Litzen in die Kerben, rechts kommt das Seil heraus. */
function cart(k: Kits, n: number, r: number) {
  const { b, x, far } = k, [met, mc] = fitting(k, n); b.slab(x.m.wood, -0.34, 0.34, 0.36, 0.45, -0.19, 0.19, timber(n, 1), { bev: 0.02, under: true });
  for (const s of [-1, 1]) { b.block(met, s * 0.2, 0.33, 0, 0.07, 0.07, 0.36, mc, 'z', 0.1); b.beam(x.m.wood, v3(s * 0.26, 0.45, 0), v3(s * 0.05, Y - 0.16, 0), 0.08, 0.1, timber(n, 2 + s), { bevel: 0.1 }); } b.block(met, 0, Y - 0.17, 0, 0.24, 0.08, 0.16, mc, 'x', 0.1); const h = r * 1.3; b.tube(met, [v3(0.2, Y - 0.14, 0), v3(0.25, Y - 0.12, 0), v3(0.25, Y - h - 0.02, 0)], [0.022], mc, 7);
  const N = far ? 12 : 36; b.grid(x.m.wood, range(0, TAU, N), [0, 1, 2, 3], (a, i) => { const [X, R] = [[-0.17, 0.001], [-0.17, 0.155], [-0.05, 0.16], [0.2, r * 1.15]][i], groove = far ? 0 : Math.pow(Math.max(0, Math.cos(a * 3)), 6) * r * 0.9 * (i ? 1 : 0); return { p: v3(X, Y + Math.cos(a) * Math.max(0.001, R - groove), Math.sin(a) * Math.max(0.001, R - groove)), uv: [a * 0.2, X], c: shade(0xd8ab74, 3, 0.04) }; }, { closed: true });
  b.within(frame(v3(-0.02, Y, 0), 0, 0, Math.PI / 2), () => { if (!far) b.lathe(met, [[0.162, -0.015], [0.172, 0], [0.162, 0.015]], 24, () => mc); });
}

// ── Festes ──────────────────────────────────────────

function track1(k: Kits, T: number, z: number, i: number) {
  const { b, x, far } = k, n = style(T), { rd } = q(T), e = ends(T, z), { mat, c } = stoneOf(k, n), [met, mc] = fitting(k, n), seed = 17100 + i * 50;
  // Schienen auf Schwellen
  const a = e.xL - 0.45, z1 = e.xR + 0.42, m = Math.round((z1 - a) / (far ? 1.4 : 0.62));
  for (let j = 0; j <= m; j++) { const X = lerp(a + 0.08, z1 - 0.08, j / m); b.slab(mat, X - 0.1, X + 0.1, 0, 0.12, z - 0.4, z + 0.4, c(seed + j), { bev: 0.02 }); }
  for (const s of [-1, 1]) { b.slab(x.m.wood, a, z1, 0.12, 0.17, z + s * 0.25 - 0.045, z + s * 0.25 + 0.045, timber(n, s), { bev: 0.01, under: true }); b.slab(met, a, z1, 0.17, 0.182, z + s * 0.25 - 0.025, z + s * 0.25 + 0.025, mc, { bev: 0.003 }); }
  // Hakenkopf: Rahmen mit Lagerplatte hinter dem Ring, Garnrollen dahinter
  const hx = e.hook - 0.12, top = Y + RING + 0.24; for (const s of [-1, 1]) { post(k, n, hx, z + s * (RING + 0.1), top, seed + 10 + s); const sx = e.hook - 0.95; post(k, n, sx, z + s * 0.34, 1.86, seed + 14 + s, 0.1); bar(k, n, v3(sx, 0.36, z + s * 0.34), v3(hx, 0.36, z + s * (RING + 0.1)), 0.08, seed + 18 + s); }
  bar(k, n, v3(hx, top + 0.05, z - RING - 0.26), v3(hx, top + 0.05, z + RING + 0.26), 0.14, seed + 20); if (n === 3) B.horns(b, k.a.bronze, v3(hx, top + 0.12, z), 0.45); else if (n > 3) for (const s of [-1, 1]) b.blob(k.a.m.gold, v3(hx, top + 0.05, z + s * (RING + 0.3)), 0.08, 0.09, 0.08, new THREE.Color(0xf0c050), 1, 1, 0, 10, 6);
  // Rollen tragen den Ring, ein Dreistern hält die Achsen der Haken
  for (let j = 0; j < 3; j++) { const p = hookAt(T, z, j).setX(hx - 0.01), o = v3(hx - 0.01, Y, z); b.beam(met, o, p, 0.05, 0.05, mc, { bevel: 0.1 }); } for (const s of [-1, 1]) b.beam(met, v3(hx - 0.02, Y, z), v3(hx - 0.02, Y, z + s * (RING + 0.1)), 0.06, 0.06, mc, { bevel: 0.1 });
  // Böcke der Trommel
  const dy = Y + rd; for (const s of [-1, 1]) { const Z = z + s * (DRUM_W / 2 + 0.22); for (const f of [-1, 1]) { b.slab(mat, e.drum + f * rd * 0.62 - 0.14, e.drum + f * rd * 0.62 + 0.14, 0, 0.2, Z - 0.13, Z + 0.13, c(seed + 30 + f + s), { bev: 0.03 }); bar(k, n, v3(e.drum + f * rd * 0.62, 0.16, Z), v3(e.drum + f * 0.04, dy + 0.02, Z), 0.12, seed + 32 + f + s); } bar(k, n, v3(e.drum - rd * 0.42, 0.75, Z), v3(e.drum + rd * 0.42, 0.75, Z), 0.09, seed + 36 + s); b.within(frame(v3(e.drum, dy, Z), 0, Math.PI / 2), () => b.lathe(met, [[0.001, -0.09], [0.12, -0.08], [0.12, 0.08], [0.001, 0.09]], far ? 12 : 16, () => mc)); }
  // Riemen vom Schwungrad zum Ring
  const w = wheelAt(T), wr = wheelR(T), d = z - w.z; for (const s of [-1, 1]) b.tube(k.t.m.hide, [v3(e.hook, Y + s * (wr + 0.015), w.z), v3(e.hook, Y + s * (RING - 0.012), z - Math.sign(d) * 0.02)], [0.022], new THREE.Color(0xa8623a), 6);
}
function wheelStand(k: Kits, T: number) { const n = style(T), w = wheelAt(T), [met, mc] = fitting(k, n); for (const s of [-1, 1]) post(k, n, w.x + s * 0.24, w.z, w.y + 0.12, 17220 + s, 0.11); k.b.beam(met, v3(w.x - 0.3, w.y, w.z), v3(w.x + 0.3, w.y, w.z), 0.05, 0.05, mc, { bevel: 0.2 }); }

const hallZ = (T: number) => -(q(T).R - q(T).hall.d / 2 - 0.5);
/** Offene Halle: an der Rückwand Seilringe an Haken, davor abwechselnd Faserzöpfe an der Stange und Seilringe am Boden. */
function hall(k: Kits, T: number) {
  const { b, x, t, far } = k, n = style(T), { hall: h, r } = q(T), y = FLOOR[n], D = h.d - 0.45, o: House = { ...h, seed: 17300 + T * 20, rise: n === 5 ? 1.3 : n === 4 ? 0.75 : 1.0, porch: D, blind: true, doors: [], arch: 0.86 }, cols = [ROPE, DYES.red, DYES.sun, 0x4a86b8, ROPE, DYES.teal];
  b.within(frame(v3(0, 0, hallZ(T))), () => {
    house(k, n, o); const zb = h.d / 2 - D, bw = h.w / h.bays, top = h.H - y - (n === 3 ? 1.1 : 0.75);
    for (let i = 0; i < h.bays; i++) { const X = -h.w / 2 + (i + 0.5) * bw, W = bw / 2 - 0.3;
      for (const s of [-1, 1]) { const Yh = y + top - 0.1, X1 = X + s * W * 0.52; b.beam(x.m.wood, v3(X1, Yh, zb), v3(X1, Yh + 0.05, zb + 0.26), 0.06, 0.06, timber(n, i), { bevel: 0.2 }); b.within(frame(v3(X1, Yh - 0.27, zb + 0.13), 0, Math.PI / 2 - 0.05), () => { const RR = Math.min(0.32, W * 0.46); for (let j = 0; j < (far ? 1 : 3); j++) t.tube(t.m.rope, range(0, TAU, far ? 9 : 24).slice(0, -1).map((a) => v3(Math.sin(a) * RR, (j - 1) * r * 0.9, Math.cos(a) * RR * 1.1)), far ? r * 1.6 : r * 0.62, v3(0, 1, 0), shade(cols[(i * 2 + (s > 0 ? 1 : 0)) % 6], j, 0.06), { sides: 6, closed: true, vScale: 3 }); }); }
      if (i % 2) { const Yt = y + 1.12; b.block(x.m.wood, X, Yt, zb + 0.62, W * 2 + 0.1, 0.07, 0.07, timber(n, 3), 'x', 0.1); for (const s of [-1, 1]) b.block(x.m.wood, X + s * W, y + 0.56, zb + 0.62, 0.08, 1.12, 0.08, timber(n, 5 + s), 'y', 0.1); const m = Math.max(3, Math.round((W * 2) / 0.24)); for (let j = 0; j < m; j++) b.within(frame(v3(X + lerp(-W + 0.12, W - 0.12, j / (m - 1)), Yt - 0.02, zb + 0.66)), () => tress(t, 0.95, 0.1, j % 3 === 1 ? [DYES.red, DYES.sun, 0x4a86b8][i % 3] : null, 17340 + i * 9 + j, 26)); }
      else ropePile(t, v3(X, y + 0.01, zb + 0.72), Math.min(0.5, W), 0.05, 6 + (i % 3), cols[(i + 1) % 6], 17370 + i, false);
    }
  });
}
/** Der große Seilring auf seinem Sockel: das Wahrzeichen der Seiler. */
const pileAt = (T: number) => pol(0.72, q(T).R - q(T).pile[0] - 0.6, 0);
function emblem(k: Kits, T: number) {
  const { b, x, far } = k, n = style(T), [R, lay] = q(T).pile, { mat, c } = stoneOf(k, n), [met, mc] = fitting(k, n), r = 0.075, P = pileAt(T), H = lay * r * 1.8;
  b.within(frame(P), () => { b.lathe(mat, [[R + 0.34, 0], [R + 0.34, 0.14], [R + 0.22, 0.17], [R + 0.22, 0.34], [0.001, 0.34]], far ? 18 : 40, (a, i) => (n === 3 && i === 2 ? new THREE.Color(B.RED) : c(17400 + i + Math.floor(a * 2))));
    b.block(x.m.wood, 0, 0.34 + (H + 0.75) / 2, 0, 0.18, H + 0.75, 0.18, timber(n, 4), 'y', 0.12); b.blob(n > 2 ? k.a.m.gold : met, v3(0, H + 1.2, 0), 0.14, 0.14, 0.14, new THREE.Color(0xf0c050), 1, 1, 0, 14, 9); b.block(met, 0, H + 1.05, 0, 0.24, 0.08, 0.24, mc, 'y', 0.1);
    ropePile(k.t, v3(0, 0.34, 0), R, r, lay, ROPE, 17410, false); ropePile(k.t, v3(0, 0.34, 0), R * 0.62, r, Math.round(lay * 1.25), [DYES.red, DYES.red, 0x4a86b8, 0x4a86b8][T - 2], 17411, false); });
}
/** Hechelbank: Fasern werden durch die Zähne gezogen; daneben der Röstbottich. */
function comb(k: Kits, T: number) {
  const { b, x, t, far } = k, n = style(T), [met, mc] = fitting(k, n), { mat, c } = stoneOf(k, n), at = combAt(T);
  b.within(frame(at, 0.75), () => { for (const s of [-1, 1]) b.slab(mat, s * 0.5 - 0.11, s * 0.5 + 0.11, 0, 0.62, -0.2, 0.2, c(17450 + s), { bev: 0.03 }); b.slab(x.m.wood, -0.75, 0.75, 0.62, 0.7, -0.24, 0.24, timber(n, 6), { bev: 0.02, under: true }); if (!far) for (let i = 0; i < 32; i++) { const X = -0.36 + (i % 8) * 0.05, Z = -0.12 + Math.floor(i / 8) * 0.08; b.beam(met, v3(X, 0.7, Z), v3(X, 0.9, Z), 0.017, 0.017, mc, { w1: 0.004, h1: 0.004, bevel: 0 }); } b.within(frame(v3(-0.6, 0.86, 0), Math.PI / 2, -Math.PI / 2 + 0.12), () => tress(t, 1.15, 0.13, null, 17460, 60)); });
}
const combAt = (T: number) => pol(-0.98, q(T).R - 1.05, 0), vatAt = (T: number) => v3(-(q(T).R - 1.35), 0, -(1.35 + T * 0.13));

const PIERS = (T: number) => { const { R } = q(T), r = R - 0.42; return [-1, 1].map((e) => { const x = 0.2 + e * 1.05; return v3(x, 0, Math.sqrt(r * r - x * x) - 0.05); }); };
const LAMPS = (T: number) => { const { R } = q(T); return [v3(-(R - 1.9), 0, -(2.5 + T * 0.14)), v3(R - 1.2, 0, -(1.9 + T * 0.12))]; };
const FRONT = (T: number) => q(T).rows[0] + 0.98;

const build = (T: number) => (k: Kits) => {
  const n = style(T), { R, rows, hall: h } = q(T), rim = rimOf(R, 1701), straw = new THREE.Color(0xe8d2a0), E = PIERS(T), F = FRONT(T), e = ends(T, rows[0]), P = pileAt(T), K = combAt(T), V0 = vatAt(T), S = spools(T);
  yard(k.t, R, rim, (_x, pz, c) => { c.lerp(straw, 0.32 * (1 - smoothstep(Math.min(...rows.map((z) => Math.abs(pz - z))), 0.4, 1.1))); return 1.16; });
  hall(k, T); rows.forEach((z, i) => track1(k, T, z, i)); wheelStand(k, T); emblem(k, T); comb(k, T);
  S.forEach(([x, z, r, ry], i) => spool(k.t, k.x, v3(x, 0, z), ry, r, r * 1.5, [ROPE, DYES.sun, DYES.red, 0x4a86b8][i % 4], 17480 + i)); piles(T).forEach(([x, z, r, l], i) => ropePile(k.t, v3(x, 0, z), r, 0.055, l, [DYES.red, ROPE, 0x4a86b8, DYES.sun][i % 4], 17490 + i));
  k.b.within(frame(V0, 0.0), () => { basin(k, n, 1.15, 0.62, 0.62, 17500, 0.15); if (!k.far) for (let i = 0; i < 26; i++) { const s = hash01(i + 171), z = -0.24 + hash01(i + 172) * 0.48; k.b.beam(k.x.m.straw, v3(-0.5 + s * 0.1, 0.42 + hash01(i) * 0.07, z), v3(0.5 - s * 0.1, 0.44 + hash01(i + 3) * 0.07, z + (s - 0.5) * 0.1), 0.02, 0.014, shade(FIBER[i % 4], i, 0.1), { bevel: 0 }); } });
  way(k, n, E[0].x + 0.27, E[1].x - 0.27, F + 0.42, E[0].z + 0.12, 17510); way(k, n, e.hook + 0.1, e.drum - q(T).rd * 0.4, F - 0.4, F + 0.4, 17520);
  E.forEach((p, i) => pier(k, n, p, 1.1 + T * 0.12, 0.36 + T * 0.03, 17530 + i)); LAMPS(T).forEach((p, i) => light(k, n, p, 17540 + i));
  const spots: Array<[number, number, number]> = [[P.x, P.z, q(T).pile[0] + 0.45], [K.x, K.z, 0.95], [V0.x, V0.z, 0.9], ...S.map(([x, z, r]): [number, number, number] => [x, z, r + 0.3]), ...piles(T).map(([x, z, r]): [number, number, number] => [x, z, r + 0.2])];
  dressYard(k.t, R, rim, 55, 60, (px, pz) => Math.hypot(px, pz) < R - 0.1 && pz > hallZ(T) + h.d / 2 + 0.3 && !(pz < F + 0.45 && pz > rows[rows.length - 1] - 1.4) && !(Math.abs(px - 0.2) < 1.1 && pz > 0) && spots.every(([x, z, r]) => Math.hypot(px - x, pz - z) > r));
};
/** Trommeln und Seilringe zum Mitnehmen vorn [x, z, Größe, Drehung bzw. Lagen]. */
const spools = (T: number): Array<[number, number, number, number]> => { const { R } = q(T), p = pol(-0.58, R - 1.0, 0); return T < 4 ? [[p.x, p.z, 0.42 + T * 0.02, 0.5]] : [[p.x, p.z, 0.5, 0.5], [p.x - 0.95, p.z - 0.62, 0.34, 0.9]]; };
const piles = (T: number): Array<[number, number, number, number]> => { const { R } = q(T), a = pol(1.12, R - 0.85, 0); return T < 3 ? [[a.x, a.z, 0.36, 4]] : [[a.x, a.z, 0.42, 5]]; };

/** Seil und Litzen: das Seil besteht aus Stücken, die hinter dem Leitholz sichtbar werden und auf die Trommel wandern. */
function ropes(T: number, g: THREE.Group, kit: BauKit, day: DaylightState, anims: Anim[]) {
  const { r, rows } = q(T), l = seg(T), eu = new THREE.Euler();
  for (const [i, z] of rows.entries()) {
    const e = ends(T, z), D = e.xR - e.xL, N = Math.ceil((e.drum - e.xL) / l) + 1, rope = kitSwarm(g, kit, day, N, (k) => laidRope(k.t, l * 1.004, r, TONES[i], l, 17600));
    const lines = [0, 1, 2].map((j) => ({ lay: kitGroup(g, kit, day, r * 0.62, TONES[i][j]), feed: kitGroup(g, kit, day, r * 0.45, TONES[i][j]), j }));
    const step = (t: number) => {
      const c = time(t, i), x = lerp(e.xR, e.xL, cartK(c)), off = run(c, WIND) * D, laying = c < WIND[0]; eu.set(-twist(c), 0, 0);
      for (let m = 0; m < N; m++) { const x0 = e.xL + 0.12 + m * l + (laying || c > WIND[1] ? 0 : off), show = (c > WIND[1] ? x0 >= e.xR : laying ? x0 >= x + 0.02 : true) && x0 < e.drum - 0.02; if (show) rope.put(m, v3(x0, Y, z), eu); else rope.hide(m); }
      rope.done();
      for (const { lay, feed, j } of lines) { const a = (j / 3) * TAU, h = hookAt(T, z, j), s = spoolAt(T, z, j); stretch(lay, h.clone().add(v3(0.22, 0, 0)), v3(x - 0.06, Y + Math.cos(a) * 0.135, z + Math.sin(a) * 0.135)); stretch(feed, s.clone().add(v3(0.02, 0.14, 0)), h.clone().add(v3(-0.14, 0, 0))); }
    };
    step(0); anims.push(step);
  }
}
/** Litze der Länge 1 entlang +Y, wird mit `stretch` gezogen. */
function kitGroup(g: THREE.Group, kit: BauKit, day: DaylightState, r: number, color: number): THREE.Group { const o = new THREE.Group(); kitSwarm(o, kit, day, 1, (k) => k.t.tube(k.t.m.rope, [v3(0, 0, 0), v3(0, 1, 0)], r, v3(1, 0, 0), new THREE.Color(color), { sides: 7, vScale: 0.3 / r })).put(0, v3(0, 0, 0)); g.add(o); return o; }

// ── Stufen ──────────────────────────────────────────

const stage = (T: number, colors: [number, number]): StageSpec => {
  const n = style(T), E = PIERS(T), F = FRONT(T), e = ends(T, q(T).rows[0]);
  return {
    key: `seilerei-${T}`, distance: 38 + T * 4, build: build(T), moving: moving(T), fires: LAMPS(T).map((p) => lightFire(n, p)),
    flags: E.map((p, i) => ({ at: besidePier(p, 0.36 + T * 0.03, i ? 1 : -1), top: 2.3 + T * 0.25, len: 0.85, h: 0.44, dir: (i ? 1 : -1) as 1 | -1, color: colors[i] })),
    work: [
      { at: [e.xL + 0.5, F], face: Math.PI, job: 'führt das Leitholz und schlägt das Seil', path: [[0.2, E[0].z], [0.2, F + 0.3], [e.xL + 0.5, F]] },
      { at: [e.xR - 1.6, F], face: Math.PI, job: 'zieht das fertige Seil zur Trommel', path: [[0.2, E[0].z], [0.2, F + 0.3], [e.xR - 1.6, F]] },
    ],
    effects: (g, day, anims, kit) => { ropes(T, g, kit, day, anims); const w = liquid(1.15, 0.62, 0.44, 0.36, poolMaterial(anims, 0x9a9a62, 0.3)), p = vatAt(T); w.position.add(p); g.add(w); },
  };
};

export const SEILEREI_STUFEN: Stages = { 2: stage(2, [B.RED, B.OCHRE]), 3: stage(3, [A.RED, A.BLUE]), 4: stage(4, [0xb5392f, 0xe0a53c]), 5: stage(5, [REN_BLUE, 0xb5392f]) };
