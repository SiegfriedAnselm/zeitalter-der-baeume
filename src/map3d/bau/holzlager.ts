// Holzlager (Epoche 1, s_woodstore): langes, offenes Rindendach über drei Stapeln, die mit dem Füllstand wachsen: Stämme, Stangen, Scheite.
// Davor Hackklotz mit Steinbeil und ein Sägebock mit halb geschältem Stamm. Zeichen: ein dicker Stammabschnitt.
// Alles in Metern (Fußabdruck 3,6 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { FillStage } from '../../data/map';
import type { Anim } from '../models';
import { hash01, type BauKit } from './kit';
import { club, EARTH } from './krieger';
import { barkRoof, buildStore, forkPost, planeRoof, pole, rafters, ropeCoil, split, stocked, storeModel, type StoreSpec } from './lager';
import { frame, range, shade, TAU, v3 } from './teile';
import { bark, FRESH, OCHRE, peeled, type UrzeitBuilder } from './urzeit';

const POSTS = [-2.95, -0.95, 0.85, 2.95], ZF = 0.25, ZB = -2.35;
const ROOF = planeRoof(v3(3.3, 1.95, -2.75), v3(-3.3, 1.95, -2.75), v3(3.3, 3.2, 0.85), v3(-3.3, 3.2, 0.85));

function buildShed(t: UrzeitBuilder) {
  const { hi } = t;
  POSTS.forEach((x, i) => {
    forkPost(t, v3(x, 0, ZF), 2.68, 0.115, v3(0, 0, 1), 8000 + i * 5, i % 2 === 0);
    forkPost(t, v3(x, 0, ZB), 1.82, 0.1, v3(0, 0, 1), 8030 + i * 5);
    for (const s of i === 0 ? [1] : i === 3 ? [-1] : [-1, 1]) pole(t, v3(x, 2.0, ZF), v3(x + s * 0.6, 2.7, ZF), 0.045, 8060 + i * 3 + s, { ties: [0.08] });
    pole(t, v3(x, 1.5, ZF - 0.12), v3(x, 1.5, ZB), 0.045, 8080 + i, { ties: [0.03] });
  });
  pole(t, v3(-3.28, 2.73, ZF), v3(3.28, 2.73, ZF), 0.095, 8100, { ties: [0.05, 0.355, 0.63, 0.95], bend: 0.02 });
  pole(t, v3(-3.28, 1.86, ZB), v3(3.28, 1.86, ZB), 0.085, 8101, { peel: false, bend: 0.02 });
  rafters(t, ROOF, 8, 0.09, 8110);
  // Unterlagen gegen die Nässe
  for (const z of [-0.05, -1.95]) pole(t, v3(-2.9, 0.05, z), v3(2.9, 0.05, z), 0.075, 8400 + z, { peel: false });
  barkRoof(t, ROOF, 6.6, 3.81, 5, 9, 8200);
  // Stangen und Steine halten die Rinde fest
  for (const [i, k] of [0.16, 0.5, 0.84].entries()) {
    pole(t, ROOF(-0.012, k, 0.14), ROOF(1.012, k, 0.14), 0.042, 8300 + i, { bend: 0.03 });
    for (let j = 0; j < 5; j++) { const u = (j + 0.5 + (i % 2) * 0.35) / 5.4; t.b.within(frame(ROOF(u, k + 0.035, 0.18), u * 9), () => t.pebble(v3(0, 0, 0), 0.17, 0.1, 0.14, 8320 + i * 9 + j)); }
    if (hi) for (const u of [0.12, 0.38, 0.62, 0.88]) t.coil(ROOF(u, k, 0.14), v3(1, 0, 0), 0.044, 4, 0.015, 8350 + i + u * 9);
  }
}

/** Waagerecht gestapelte Hölzer, Stirnseiten nach vorn; von unten her zum Anteil `fill` gefüllt. */
function stack(t: UrzeitBuilder, x0: number, x1: number, r: number, rows: number, z0: number, z1: number, seed: number, rind: number, fill: number) {
  const { m, hi } = t, n = Math.floor((x1 - x0) / (r * 2)), dx = (x1 - x0) / n;
  let left = stocked(rows * n - Math.floor(rows / 2), fill);
  for (let j = 0; j < rows; j++) for (let i = 0; i < n - (j % 2) && left > 0; i++, left--) {
    const s = seed + j * 23 + i * 5, x = x0 + dx * (i + 0.5 + (j % 2) * 0.5), y = r + j * r * 1.76, rr = r * (0.92 + hash01(s) * 0.1), b = hash01(s + 1) < rind, e = (hash01(s + 2) - 0.5) * r * 1.3;
    t.log(v3(x, y, z0 - e * 0.5), v3(x + (hash01(s + 3) - 0.5) * 0.03, y, z1 + e), rr, rr * 0.97, { mat: b ? m.bark : m.wood, tint: b ? bark(s) : peeled(s), seed: s, seg: r > 0.15 ? 18 : 11, rings: hi ? 5 : 1, bend: 0.01, knots: r > 0.15 && hash01(s + 4) > 0.5 ? 1 : 0 });
  }
}

function buildStacks(t: UrzeitBuilder, fill: number) {
  const { b, m, hi } = t;
  b.within(frame(v3(0, 0.1, 0)), () => {
    stack(t, -2.8, -1.1, 0.21, 4, -2.15, 0.42, 8420, 0.85, fill);
    if (hi) stack(t, -0.82, 0.72, 0.096, 8, -2.1, 0.4, 8600, 0.45, fill);
    else stack(t, -0.82, 0.72, 0.19, 4, -2.1, 0.4, 8600, 0.45, fill);
    // Scheite: kreuz und quer gedreht, dicht an dicht
    const cols = hi ? 16 : 7, rows = hi ? 9 : 4, dx = 1.78 / cols, dy = 1.42 / rows, n = stocked(cols * rows, fill);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols && j * cols + i < n; i++) {
      const s = 8900 + j * 31 + i * 3, up = (i + j) % 2, x = 1.05 + dx * (i + 0.5), y = dy * (j + 0.5), e = hash01(s) * 0.12, r = dy * 1.05;
      for (const [z0, z1] of hi ? [[-0.75, 0.36], [-2.1, -0.85]] : [[-0.75, 0.36]]) split(t, x, y + (up ? 0.52 : -0.52) * dy, z0 - e, z1 + e, r, (up ? -Math.PI / 2 : Math.PI / 2) - 0.68 + (hash01(s + 1) - 0.5) * 0.3, s + z0);
    }
    if (!hi && fill) b.block(m.wood, 1.94, 0.6 * fill, -1.45, 1.76, 1.2 * fill, 1.2, shade(0xd2a878, 7), 'z', 0);
  });
}

function buildYardWork(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  // Hackklotz mit Beil, Späne und frische Scheite
  t.log(v3(1.75, -0.03, 1.75), v3(1.75, 0.52, 1.75), 0.3, 0.27, { tint: bark(9500), seed: 9500, seg: 22, rings: 6, ground: true, knots: 2 });
  b.within(new THREE.Matrix4().makeRotationZ(0.25).setPosition(v3(1.8, 0.67, 1.75)).scale(v3(1.25, 1.25, 1.25)), () => club(t, v3(-0.62, 0.42, 0), v3(0.12, 0.05, 0), 1, 9510));
  for (let i = 0; i < 8; i++) b.within(frame(v3(2.45 + (i % 3) * 0.13, 0.08 + Math.floor(i / 3) * 0.12, 1.6 + (i % 2) * 0.1), 0.5 + (hash01(i) - 0.5) * 1.5), () => split(t, 0, i % 2 ? 0.08 : -0.06, -0.3, 0.3, 0.16, (i % 2 ? -2.2 : 0.9) + hash01(i + 3) * 0.7, 9520 + i));
  if (hi) for (let i = 0; i < 70; i++) { const a = hash01(i) * TAU, r = 0.32 + hash01(i + 80) * 0.65, q = hash01(i + 7) * 3; b.within(frame(v3(1.75 + Math.sin(a) * r, 0.03, 1.75 + Math.cos(a) * r), q), () => b.beam(m.wood, v3(-0.04, 0, 0), v3(0.04, 0.012, 0), 0.03, 0.009, shade(FRESH, i, 0.12), { bevel: 0 })); }
  // Bock mit halb geschältem Stamm, darunter Rindenstreifen
  b.within(frame(v3(-1.35, 0, 1.75), 0.1), () => {
    for (const s of [-1, 1]) {
      for (const z of [-1, 1]) t.log(v3(s * 0.75, -0.04, z * 0.36), v3(s * 0.75, 0.92, -z * 0.26), 0.05, 0.043, { mat: m.wood, tint: peeled(9600 + s + z), seed: 9600 + s * 2 + z, seg: 9, rings: 4 });
      if (hi) t.lash(v3(s * 0.75, 0.52, 0), v3(0, 0.96, -0.62), 0.046, v3(0, 0.96, 0.62), 0.046, v3(1, 0, 0), 9610 + s, 4, 0.014, true);
    }
    t.log(v3(-1.35, 0.76, 0), v3(0.12, 0.76, 0), 0.165, 0.16, { mat: m.wood, tint: shade(FRESH, 4, 0.05), seed: 9620, seg: 18, rings: 6, bend: 0, knots: 1 });
    t.log(v3(0.1, 0.76, 0), v3(1.3, 0.77, 0), 0.178, 0.165, { tint: bark(9621), seed: 9620, seg: 18, rings: 6, bend: 0, knots: 2 });
    if (hi) for (let i = 0; i < 7; i++) {
      const x = -1.05 + i * 0.24, L = 0.5 + hash01(i) * 0.3, z0 = 0.25 + hash01(i + 4) * 0.25;
      b.grid(m.bark, [-1, 1], range(0, 1, 6), (q, k) => ({ p: v3(x + q * 0.045 + k * 0.1 * (i % 2 ? 1 : -1), 0.03 + 0.09 * Math.sin(k * 6 + i) * Math.sin(k * 6 + i), z0 + k * L * 0.6), uv: [q * 0.1, k], c: shade(0xd6a87e, i, 0.12) }), { flip: true });
    }
  });
  ropeCoil(t, v3(0.42, 0.01, 1.55), 0.24, 4, 9700);
}

export const HOLZLAGER: StoreSpec = {
  key: 'holzlager', R: 3.6, sign: v3(-3.05, 0, 0.98), signH: 4.4, torches: [v3(3.05, 0, 1.0)],
  style: { ground: 0xe6a63c, motif: 'logs', ink: EARTH, trim: OCHRE },
  free: (x, z) => !(Math.abs(x) < 3.1 && z < 2.3 && z > -2.5),
  parts: (t) => { for (const f of [buildShed, buildYardWork]) f(t); },
  stock: buildStacks,
  emblem: (t) => {
    t.log(v3(-0.02, 0.26, -0.3), v3(0.02, 0.26, 0.3), 0.3, 0.3, { tint: bark(9800), seed: 9800, seg: 24, rings: 4, bend: 0, knots: 1 });
    if (t.hi) for (const z of [-0.17, 0.17]) t.coil(v3(0, 0.26, z), v3(0, 0, 1), 0.31, 2, 0.018, 9810 + z);
    club(t, v3(-0.42, 0.86, 0), v3(0.18, 0.6, 0), 1, 9820);
  },
};
export const holzlagerModel = (kit: BauKit, far = false, fill?: FillStage) => storeModel(kit, far, HOLZLAGER, fill);
export const buildHolzlager = (kit: BauKit, daylight: DaylightState, anims: Anim[], _tier?: number, _age?: number, fill?: FillStage) => buildStore(kit, daylight, anims, HOLZLAGER, fill);
