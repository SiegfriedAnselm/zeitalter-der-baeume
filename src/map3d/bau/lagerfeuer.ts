// Lagerfeuer (Epoche 1, k_fire): Mittelpunkt des Stammes. Steinkreis mit heller Asche und schlanken Hölzern,
// darüber dreht sich ein Braten am Spieß; ringsum Sitzstämme mit Fell, Fische am Stock, Brennholz, Trommel und Vorräte.
// Alles in Metern (Platz 2,5 m Radius), Vorderseite +Z. Flammen, Funken und Rauch sind Effekte.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { hash01, type BauKit } from './kit';
import { frame, pol, range, shade, soft, TAU, v3 } from './teile';
import {
  bark, basket, basketFill, dressYard, drum, firewood, fireEffects, fireplace, fish, peeled, pouch, ROPE, seat, spear,
  UrzeitBuilder, urzeitMaterials, yard,
} from './urzeit';

const { smoothstep } = THREE.MathUtils;

const FIRE_R = 0.62;
const SPIT = { x: 0.86, y: 0.96 };
const SEAT_R = 1.62;
const rim = (a: number) => 2.28 + 0.1 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 141) - 0.5) * 0.4;

/** Astgabel als Auflage für den Spieß. */
function fork(t: UrzeitBuilder, x: number, seed: number) {
  const s = Math.sign(x), top = v3(x, SPIT.y - 0.07, 0);
  t.log(v3(x + s * 0.03, -0.08, 0.02), top, 0.034, 0.029, { tint: bark(seed), seed, seg: 10, rings: 6, bend: 0.014, knots: 1, ground: true });
  for (const z of [-1, 1]) t.log(top.clone().add(v3(0, -0.03, 0)), top.clone().add(v3(s * 0.01, 0.19, z * 0.1)), 0.025, 0.018, { tint: bark(seed + 1), seed: seed + z, seg: 8 });
  t.coil(top.clone().add(v3(0, -0.05, 0)), v3(0, 1, 0), 0.032, 4, 0.011, seed);
  if (t.hi) for (let i = 0; i < 5; i++) t.pebble(v3(x + Math.sin(i * 1.3) * 0.08, 0.035, Math.cos(i * 1.3) * 0.08), 0.055, 0.045, 0.05, seed + i);
}

/** Spieß mit Braten; dreht sich um X, Ursprung = Spießachse über der Feuermitte. */
export function buildSpit(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  t.log(v3(-1.12, 0, 0), v3(1.06, 0, 0), 0.017, 0.015, { mat: m.wood, tint: peeled(7), seed: 7, seg: 9, bend: 0.004 });
  // Kurbel aus einem Astwinkel
  t.log(v3(-1.09, 0, 0), v3(-1.09, 0.17, 0), 0.015, 0.014, { mat: m.wood, tint: peeled(8), seed: 8, seg: 8 });
  t.log(v3(-1.07, 0.16, 0), v3(-1.24, 0.16, 0), 0.014, 0.013, { mat: m.wood, tint: peeled(9), seed: 9, seg: 8 });
  const crust = [0xb5683a, 0xc98046, 0x9a5230];
  const roast = (x0: number, x1: number, prof: Array<[number, number]>, seed: number) => b.grid(m.stone, range(0, TAU, hi ? 26 : 7), hi ? range(0, prof.length - 1, (prof.length - 1) * 3) : range(0, prof.length - 1, 3), (a, k) => {
    const i = Math.min(prof.length - 2, Math.floor(k)), f = k - i, q = f * f * (3 - 2 * f), x = THREE.MathUtils.lerp(prof[i][0], prof[i + 1][0], f), r = THREE.MathUtils.lerp(prof[i][1], prof[i + 1][1], q);
    const n = soft(a * 3 + seed, x * 14 + 9, 99), rr = r * (1 + 0.1 * Math.sin(a * 2 + seed) + (n - 0.5) * 0.1);
    return { p: v3(x0 + (x1 - x0) * x, Math.sin(a) * rr, Math.cos(a) * rr), uv: [a * 0.3, x], c: new THREE.Color(crust[1]).lerp(new THREE.Color(crust[2]), smoothstep(n, 0.4, 0.75)).lerp(new THREE.Color(0xe3a868), (1 - smoothstep(n, 0.2, 0.42)) * 0.7) };
  }, { closed: true, flip: true });
  roast(-0.23, 0.23, [[0, 0.02], [0.07, 0.065], [0.3, 0.105], [0.62, 0.112], [0.88, 0.08], [1, 0.02]], 3);
  if (!hi) return;
  for (const s of [-1, 1]) {
    // Knochenenden der Keulen und Verschnürung
    for (const z of [-1, 1]) {
      const p = v3(s * 0.15, 0.03, z * 0.065), q = v3(s * 0.3, -0.03, z * 0.12);
      t.tube(m.stone, range(0, 1, 6).map((k) => p.clone().lerp(q, k)), (k) => 0.044 - 0.031 * smoothstep(k, 0.2, 0.75), v3(0, 0, 1), (k) => new THREE.Color(k > 0.72 ? 0xf3e4c4 : crust[0]), { sides: 10, vScale: 2 });
      b.blob(m.stone, q, 0.02, 0.018, 0.018, new THREE.Color(0xf3e4c4), 3, 1, 0.05, 9, 6);
    }
    t.coil(v3(s * 0.06, 0, 0), v3(1, 0, 0), 0.112, 2, 0.008, s + 5);
    t.coil(v3(s * 0.25, 0, 0), v3(1, 0, 0), 0.018, 5, 0.009, s + 9);
  }
}

/** Fisch auf einem schräg ins Erdreich gesteckten Stock, zum Feuer geneigt. */
function fishStick(t: UrzeitBuilder, a: number, seed: number) {
  const { m } = t, p = pol(a, FIRE_R + 0.34, -0.03), q = pol(a, FIRE_R - 0.1, 0.68), d = q.clone().sub(p).normalize();
  t.log(p, q, 0.011, 0.007, { mat: m.wood, tint: peeled(seed), seed, seg: 7, bend: 0.006 });
  const x = v3(Math.cos(a), 0, -Math.sin(a)), z = x.clone().cross(d);
  t.b.within(new THREE.Matrix4().makeBasis(x, d, z).setPosition(p.clone().addScaledVector(d, 0.52)), () => fish(t, 0.3, seed));
}

function buildCamp(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  yard(t, 2.48, rim, (x, z, c) => {
    const r = Math.hypot(x, z);
    // Ascheschleier um den Steinkreis, hell getretene Sitzplätze
    c.lerp(new THREE.Color(0xb9aa98), 0.75 * Math.exp(-Math.pow((r - 0.6) / 0.42, 2)));
    c.lerp(new THREE.Color(0xe6cfa2), 0.35 * Math.exp(-Math.pow((r - 1.2) / 0.22, 2)));
  });
  fireplace(t, v3(0, 0, 0), FIRE_R, 11);
  fork(t, -SPIT.x, 31);
  fork(t, SPIT.x, 41);
  for (const [i, a] of [2.72, 3.1, 3.5].entries()) fishStick(t, a, 50 + i * 3);

  // Sitzplätze: zwei mit Fell, dazu flache Steine; vorn bleibt der Zugang frei
  const seatAt = (a: number, len: number, r: number, seed: number, pelt?: [number, number, number]) => seat(t, pol(a, SEAT_R, 0), a, len, r, seed, pelt);
  seatAt(0.78, 1.15, 0.17, 61, [0xc78552, 0xf5e3c4, 0x8f5732]);
  seatAt(-0.8, 1.2, 0.18, 71);
  seatAt(-2.12, 1.1, 0.175, 81, [0xb7a590, 0xe9dcc4, 0x84705e]);
  for (const [a, r, s] of [[1.62, 1.66, 0.27], [-1.5, 1.78, 0.25]] as const) {
    b.within(frame(pol(a, r, 0.1), a), () => t.pebble(v3(0, 0, 0), s * 1.1, 0.15, s * 0.9, Math.round(a * 10) + 90));
  }

  // Hinten: Brennholz, Trommel, Vorräte
  firewood(t, pol(2.72, 1.9, 0.01), 2.72 + 0.15, 6, 4, 0.52, 100);
  b.within(frame(pol(-2.86, 1.78, 0.01)), () => drum(t, v3(0, 0, 0), 0.19, 0.44, 110));
  b.within(frame(pol(2.12, 1.86, 0.01), 0.5), () => { basket(t, 0.18, 0.24, 120, false); basketFill(t, 0.18, 0.24, 121, [0xc22f3c, 0xa82448, 0xd9484a, 0x7a2a5c]); });
  pouch(t, pol(2.3, 1.45, 0.01), 0.34, 130, 0xe2b57c);
  pouch(t, pol(-2.55, 2.02, 0.01), 0.3, 131, 0xc88d5a);
  if (!hi) return;
  // Trommelschlägel, Trinkschalen, Faustkeil und Späne vom Schnitzen am Sitzstamm
  const dr = pol(-2.86, 1.78, 0.47);
  t.log(dr.clone().add(v3(-0.16, 0.03, 0.05)), dr.clone().add(v3(0.2, 0.03, -0.06)), 0.012, 0.01, { mat: m.wood, tint: peeled(140), seed: 140, seg: 7 });
  b.blob(m.hide, dr.clone().add(v3(-0.18, 0.035, 0.055)), 0.035, 0.032, 0.032, shade(0xc98a58, 3), 4, 1, 0.05, 10, 7);
  for (const [a, r] of [[1.24, 1.32], [-0.42, 1.36], [-1.24, 1.38]] as const) b.within(frame(pol(a, r, 0.018)), () => {
    b.lathe(m.wood, [[0.001, 0.004], [0.045, 0], [0.078, 0.035], [0.088, 0.07], [0.078, 0.07], [0.066, 0.036], [0.001, 0.022]], 20, (q) => shade(0xd29a5c, Math.floor(q * 3 + a * 9), 0.08));
    b.lathe(m.wood, [[0.074, 0.056], [0.001, 0.057]], 16, () => new THREE.Color(0xa8482c));
  });
  for (let i = 0; i < 44; i++) {
    const q = pol(-0.8, 1.2, 0), a = hash01(i + 9) * TAU, r = Math.sqrt(hash01(i + 70)) * 0.26;
    b.within(frame(v3(q.x + Math.sin(a) * r, 0.026, q.z + Math.cos(a) * r), hash01(i) * TAU, (hash01(i + 5) - 0.5) * 0.6), () => b.block(m.wood, 0, 0, 0, 0.013, 0.005, 0.035 + hash01(i + 6) * 0.04, shade(0xffdfae, i, 0.1), 'z', 0));
  }
  spear(t, pol(-0.98, 1.26, 0.03), pol(-0.38, 1.98, 0.38), 150);
  const p = pol(0.3, 2.02, 0);
  for (let i = 0; i < 9; i++) t.pebble(v3(p.x + (hash01(i) - 0.5) * 0.4, 0.03, p.z + (hash01(i + 5) - 0.5) * 0.24), 0.035 + hash01(i + 2) * 0.03, 0.028, 0.036, 160 + i);
}

/** Dreibein mit ledernem Kochbeutel neben dem Feuer. */
function buildCookBag(t: UrzeitBuilder) {
  const { b, m, hi } = t, c = pol(-1.02 - Math.PI / 2 + 0.36, 1.98, 0), top = v3(c.x, 0.98, c.z);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.4, foot = c.clone().add(pol(a, 0.3, -0.03)), d = top.clone().sub(foot).normalize();
    t.log(foot, top.clone().addScaledVector(d, 0.13), 0.02, 0.014, { mat: i ? m.bark : m.wood, tint: i ? bark(170 + i) : peeled(170 + i), seed: 170 + i, seg: 8, rings: 5 });
  }
  t.coil(top, v3(0, 1, 0), 0.034, 5, 0.012, 175);
  const y = 0.36, R = 0.17;
  b.within(frame(v3(c.x, y, c.z)), () => b.lathe(m.hide, [[0.001, 0], [R * 0.7, 0.03], [R, 0.12], [R * 0.96, 0.21], [R * 0.8, 0.25], [R * 0.74, 0.235], [0.001, 0.215]], hi ? 24 : 6, (a, k) => (k > 4 ? new THREE.Color(0xb86a34) : shade(0xd8a468, Math.floor(a * 2), 0.06))));
  for (let i = 0; i < 3; i++) t.tube(m.rope, [v3(c.x, y + 0.24, c.z).add(pol((i / 3) * TAU + 1.4, R * 0.8, 0)), top.clone().add(v3(0, -0.02, 0))], 0.008, v3(1, 0, 0.2), shade(ROPE, i));
}

/** Eine Fassung des Lagerfeuers; der Spieß (Gruppe `spiess`) dreht sich. */
export function lagerfeuerModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far);
  buildCamp(t);
  buildCookBag(t);
  dressYard(t, 2.46, rim, 60, 54, (x, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(x, z);
    return r > 1.0 && !(Math.abs(a) < 0.3) && (r > 1.95 || [0.78, -0.8, -2.12].every((s) => Math.abs(Math.atan2(Math.sin(a - s), Math.cos(a - s))) > 0.42));
  });
  const g = t.b.build([m.soil, m.ember]), s = new UrzeitBuilder(m, !far, far);
  buildSpit(s);
  const spit = s.b.build();
  spit.name = 'spiess';
  spit.position.set(0, SPIT.y, 0);
  g.add(spit);
  return g;
}

/** Lagerfeuer fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle, dazu Feuer und Rauch. */
export function buildLagerfeuer(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'lagerfeuer-1', (far) => lagerfeuerModel(kit, far), 45);
  live(model);
  g.add(model);
  let turn = 0;
  anims.push((_t, dt) => {
    turn = (turn + dt * 0.55) % TAU;
    for (const s of model.parts('spiess')) s.rotation.x = turn;
  });
  fireEffects(g, daylight, anims, v3(0, 0, 0), FIRE_R, 11, { intensity: 9, range: 9 });
  return g;
}
