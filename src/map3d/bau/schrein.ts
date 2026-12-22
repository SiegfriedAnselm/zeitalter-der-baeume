// Schrein (Epoche 4, s_shrine): ein kleiner Marmortempel für die Göttin des Waldes, gebaut wie der große Tempel nebenan. Davor brennt das
// Opferfeuer auf einem runden Altar, auf dem Tisch liegen Brot, Früchte und Krüge (im Spiel: Nahrung wird zu Glauben).
// Rechts das Weihwasser: Es läuft aus dem Löwenkopf in eine Bronzeschale, die kippt, sobald sie voll ist, und sich ins Becken leert.
// Von dort fließt es durch eine Rinne in den Gully. Alles in Metern (Platz 2,5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { amphora, BAND, blockRing, BLUE, bowl, BRONZE, column, cypress, figure, garland, GOLD, IVORY, marble, offering, palmette, PAVING, RED } from './antike';
import { antikModel, buildAntikYard, crown, drainChannel, drainWater, lionHead, paving, pool, spout, stoneBasin, stoneWall, type Antik, type AntikYard } from './antikhof';
import { addSoftSmoke } from './effekte';
import { cycle, ribbon, poolMaterial, streamMaterial, track, waterMaterial } from './fliessen';
import type { BauKit } from './kit';
import { flatbread } from './ofen';
import { frame, pick, pol, shade, soft, TAU, v3 } from './teile';
import { buildFlame, dressYard, yard, type UrzeitBuilder } from './urzeit';

const { smoothstep } = THREE.MathUtils;

const R = 2.45, P = 0.45, ZC = -0.75, HX = 0.98, HZ = 0.92, COL = 1.8;
const rim = (a: number) => 2.32 + 0.07 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 1301) - 0.5) * 0.25;
const ALTAR = v3(0, 0, 1.12), ALTAR_H = 0.84, TABLE = v3(-1.4, 0, 0.75), LAMP = v3(0, P + COL + 0.12, ZC + 0.35);
/** Löwenkopf, Kippschale, Becken und Ablauf. */
const MOUTH = v3(1.52, 1.3, 0.02), HINGE = v3(1.52, 0.86, 0.42), BOWL = 0.26, BASIN = v3(1.52, 0, 0.84), BASIN_R = 0.4, BASIN_H = 0.44;
const DRAIN = [v3(1.45, 0.11, 1.4), v3(1.3, 0.09, 1.62), v3(0.98, 0.07, 1.86)];

/** Ein Durchgang: füllen, kippen, auslaufen, zurückschwingen. */
const ROUND = 7.5, TIP = 4.6;
const tilt = (t: number) => track(t, [[TIP, 0], [TIP + 0.55, 1.5], [TIP + 1.5, 1.5], [TIP + 2.0, -0.22], [TIP + 2.35, 0.1], [TIP + 2.65, 0]]);
const level = (t: number) => (t > TIP + 0.1 ? 0 : Math.max(0, t / TIP));

function relief(a: Antik) {
  const { b, m } = a, gold = new THREE.Color(GOLD);
  // Goldener Baum mit zwei Tauben
  b.tube(m.gold, [v3(0, 0, 0.05), v3(0, 0.3, 0.06)], [0.06, 0.03], gold, 7);
  for (let k = 0; k < (b.far ? 5 : 19); k++) { const q = (k / (b.far ? 5 : 19)) * TAU, r = k % 2 ? 0.2 : 0.11; b.blob(m.gold, v3(Math.sin(q) * r * 1.25, 0.4 + Math.cos(q) * r * 0.8, 0.06), 0.07, 0.06, 0.03, shade(k % 3 ? 0x7fae58 : GOLD, k, 0.1), k, 1, 0, 6, 4); }
  for (const s of [-1, 1]) { b.blob(m.marble, v3(s * 0.72, 0.13, 0.06), 0.17, 0.09, 0.06, new THREE.Color(IVORY), 1, 1, 0, 10, 6); b.blob(m.marble, v3(s * 0.57, 0.24, 0.07), 0.06, 0.06, 0.05, new THREE.Color(IVORY), 2, 1, 0, 8, 5); b.blob(m.marble, v3(s * 0.94, 0.12, 0.05), 0.14, 0.035, 0.04, new THREE.Color(0xdfe6ee), 3, 1, 0, 7, 4); }
}

function buildHouse(a: Antik) {
  const { b, m } = a, H = COL;
  // Zwei Stufen, darauf der Boden
  b.within(frame(v3(0, 0, ZC)), () => {
    for (const [k, grow] of [[0, 0.32], [1, 0.12]] as const) { blockRing(b, m.marble, HX + grow, HZ + grow, 0.34, k ? 0.215 : -0.05, k ? P : 0.225, 0.55, 40 + k * 20, marble, 0.012); b.slab(m.marble, -HX, HX, -0.02, k ? P - 0.02 : 0.2, -HZ, HZ, new THREE.Color(0xc9b998), { bev: 0 }); }
    paving(b, m, -HX + 0.22, HX - 0.22, -HZ + 0.22, HZ - 0.22, 0.36, P + 0.006, 70);
    b.slab(m.marble, -0.42, 0.42, 0, 0.11, HZ + 0.3, HZ + 0.5, marble(81), { bev: 0.012 });
    b.slab(m.marble, -0.42, 0.42, 0.2, 0.335, HZ + 0.1, HZ + 0.27, marble(82), { bev: 0.012 });
  });
  for (const s of [-1, 1]) column(b, m, s * (HX - 0.14), ZC + HZ - 0.14, P, H, 0.125, 11 + s, 16);
  // Kultnische: Rückwand und zwei Seitenwände, innen rot
  const zb = ZC - HZ + 0.06, zf = ZC + 0.1, xo = HX - 0.03, T = 0.16;
  b.within(frame(v3(0, P, zb), Math.PI), () => stoneWall(a, xo * 2, H, [], 3));
  for (const s of [-1, 1]) {
    b.within(frame(v3(s * xo, P, (zb + zf) / 2), (s * Math.PI) / 2), () => stoneWall(a, zf - zb, H, [], 5 + s));
    b.slab(m.marble, s * (xo - T / 2) - T / 2 - 0.02, s * (xo - T / 2) + T / 2 + 0.02, P, P + H, zf - 0.05, zf + 0.06, marble(9 + s), { bev: 0.015 });
    b.slab(m.marble, s * (xo - T / 2) - T / 2 - 0.05, s * (xo - T / 2) + T / 2 + 0.05, P + H - 0.14, P + H, zf - 0.07, zf + 0.09, marble(12 + s), { bev: 0.015, under: true });
    const x = s * (xo - T), k = [v3(x, P, zf), v3(x, P, zb + T), v3(x, P + H, zb + T), v3(x, P + H, zf)], [p, q, r, w] = s < 0 ? k : [k[1], k[0], k[3], k[2]];
    b.quad(m.inner, p, q, r, w, new THREE.Color(0xc2503a), 1.6, [0, 0], [0.75, 0.95]);
  }
  const zi = zb + T, xi = xo - T;
  b.quad(m.inner, v3(-xi, P, zi), v3(xi, P, zi), v3(xi, P + H, zi), v3(-xi, P + H, zi), new THREE.Color(0x3a7dbd), 1.6);
  b.band(m.innerPaint, v3(-xi, P + 1.3, zi + 0.004), v3(xi, P + 1.3, zi + 0.004), v3(xi, P + 1.5, zi + 0.004), v3(-xi, P + 1.5, zi + 0.004), BAND.palmette, 8);
  // Göttin des Waldes auf einem Sockel
  const S = v3(0, P, ZC - 0.42), gold = new THREE.Color(GOLD);
  b.slab(m.inner, -0.34, 0.34, P, P + 0.12, S.z - 0.27, S.z + 0.27, marble(21), { bev: 0.012 });
  b.slab(m.inner, -0.26, 0.26, P + 0.12, P + 0.4, S.z - 0.2, S.z + 0.2, new THREE.Color(RED), { bev: 0.01 });
  b.band(m.innerPaint, v3(-0.26, P + 0.17, S.z + 0.204), v3(0.26, P + 0.17, S.z + 0.204), v3(0.26, P + 0.33, S.z + 0.204), v3(-0.26, P + 0.33, S.z + 0.204), BAND.olive, 3);
  figure(b, frame(v3(0, P + 0.4, S.z)), 1.12, 7, { skin: new THREE.Color(0xf7e6cc), robe: gold, cloak: new THREE.Color(0x4d8fc4), hair: new THREE.Color(0xd99a3c), skinMat: m.ivory, robeMat: m.innerGold, pose: 'bowl' });
  bowl(b, m.innerGold, v3(0, P + 0.4 + 0.735, S.z + 0.155), 0.1, gold);
  crown(b, m, { x: 0, z: ZC, hx: HX, hz: HZ, y: P + H, k: 0.46, axesX: [-HX + 0.14, 0, HX - 0.14], axesZ: [-HZ + 0.14, 0, HZ - 0.14], slope: 0.38, seed: 21, relief: () => relief(a), tile: 0.4 });
}

function buildAltar(a: Antik) {
  const { b, m } = a;
  b.within(frame(ALTAR), () => {
    b.lathe(m.marble, [[0.47, 0], [0.47, 0.09], [0.4, 0.1], [0.4, 0.17], [0.345, 0.2], [0.3, 0.25], [0.29, 0.62], [0.32, 0.67], [0.38, 0.7], [0.38, 0.79], [0.33, 0.8], [0.3, 0.77]], 32, () => marble(31), 1.4);
    b.lathe(m.marble, [[0.31, 0.765], [0.001, 0.76]], 24, () => new THREE.Color(0x6c5a4e));
    b.lathe(m.marble, [[0.292, 0.635], [0.312, 0.64], [0.326, 0.665]], 32, () => new THREE.Color(BLUE));
    b.lathe(m.gold, [[0.302, 0.265], [0.312, 0.28], [0.302, 0.295]], 28, () => new THREE.Color(GOLD));
    for (let k = 0; k < 4; k++) { const p = pol((k / 4) * TAU + 0.4, 0.31, 0.58), q = pol(((k + 1) / 4) * TAU + 0.4, 0.31, 0.58), out = pol(((k + 0.5) / 4) * TAU + 0.4, 1, 0); b.within(frame(out.clone().multiplyScalar(0.075)), () => garland(b, m, p, q, 0.12, out, 90 + k * 60)); }
    b.lathe(m.bronze, [[0.001, 0.77], [0.2, 0.78], [0.27, 0.83], [0.255, 0.835], [0.19, 0.8], [0.001, 0.795]], 22, () => new THREE.Color(BRONZE));
    for (let k = 0; k < 6; k++) { const q = k * 1.05; b.beam(m.wood, pol(q, 0.17, 0.82), pol(q + 2.6, 0.05, 0.93), 0.045, 0.045, shade(0x7a543a, k, 0.15), { bevel: 0.26 }); }
  });
}

function buildTable(a: Antik, t: UrzeitBuilder) {
  const { b, m } = a;
  // Opfertisch auf zwei Wangen, darauf Brot, Früchte und Krüge
  b.within(frame(TABLE, 0.5), () => {
    b.slab(m.marble, -0.5, 0.5, 0.58, 0.67, -0.27, 0.27, marble(51), { bev: 0.02, under: true });
    for (const s of [-1, 1]) { b.slab(m.marble, s * 0.33 - 0.06, s * 0.33 + 0.06, 0, 0.58, -0.2, 0.2, marble(52 + s), { bev: 0 }); if (!b.far) b.band(m.paint, v3(s * 0.33 + 0.063, 0.38, 0.19), v3(s * 0.33 + 0.063, 0.38, -0.19), v3(s * 0.33 + 0.063, 0.52, -0.19), v3(s * 0.33 + 0.063, 0.52, 0.19), BAND.meander, 3); }
    offering(b, m, v3(-0.27, 0.67, 0.02), 0.17, 3);
    if (t.hi) for (let k = 0; k < 4; k++) flatbread(t, frame(v3(0.06 + (k === 3 ? 0.06 : 0), 0.672 + (k % 3) * 0.035, 0.06), k), 0.11, 60 + k);
    amphora(b, m, v3(0.36, 0.67, -0.06), 0.36, 71);
  });
  amphora(b, m, v3(-1.92, 0, 0.12), 0.66, 72); amphora(b, m, v3(-1.6, 0, -0.2), 0.52, 73);
  offering(b, m, v3(-0.86, 0, 1.55), 0.2, 9);
}

function buildSpring(a: Antik) {
  const { b, m } = a, z = MOUTH.z - 0.12;
  // Brunnenstele mit kleinem Giebel
  b.slab(m.marble, 1.52 - 0.4, 1.52 + 0.4, 0, 0.16, z - 0.36, z + 0.12, marble(61), { bev: 0.02 });
  b.slab(m.marble, 1.52 - 0.3, 1.52 + 0.3, 0.16, 1.6, z - 0.26, z, marble(62), { bev: 0.012 });
  b.band(m.paint, v3(1.22, 1.46, z + 0.004), v3(1.82, 1.46, z + 0.004), v3(1.82, 1.58, z + 0.004), v3(1.22, 1.58, z + 0.004), BAND.leaf, 5);
  b.slab(m.marble, 1.52 - 0.37, 1.52 + 0.37, 1.6, 1.7, z - 0.32, z + 0.07, marble(63), { bev: 0.015, under: true });
  palmette(b, m.gold, frame(v3(1.52, 1.73, z - 0.12)).multiply(new THREE.Matrix4().makeScale(0.42, 0.42, 0.42)), new THREE.Color(GOLD), 7, true);
  lionHead(b, m.gold, MOUTH.clone().add(v3(0, 0, -0.06)), 0.15);
  stoneBasin(b, m, BASIN, BASIN_R, BASIN_H, 64);
  // Zwei Bronzegabeln tragen die Schale
  for (const s of [-1, 1]) {
    const x = HINGE.x + s * (BOWL + 0.07);
    b.beam(m.bronze, v3(x + s * 0.03, 0, HINGE.z - 0.02), v3(x, HINGE.y + 0.05, HINGE.z), 0.045, 0.045, new THREE.Color(BRONZE), { bevel: 0.25 });
    b.blob(m.gold, v3(x, HINGE.y + 0.07, HINGE.z), 0.04, 0.04, 0.04, new THREE.Color(GOLD), 1, 1, 0, 9, 6);
  }
  // Auslauf am Beckenrand
  b.block(m.marble, BASIN.x - 0.03, BASIN_H - 0.03, BASIN.z + BASIN_R + 0.05, 0.2, 0.06, 0.18, marble(65), 'z', 0.1);
  drainChannel(b, m, DRAIN, 0.15, 66);
}

const S: AntikYard = {
  key: 'schrein-1', distance: 55,
  fires: [{ at: ALTAR.clone().setY(ALTAR_H), r: 0.17, h: 0.5, light: 5 }],
  fill: (t, a) => {
    const { b, m } = a;
    yard(t, R, rim, (x, z) => 0.8 + 0.2 * smoothstep(Math.max(Math.abs(x) - HX, Math.abs(z - ZC) - HZ), 0.3, 0.7), 1);
    paving(b, m, -0.62, 0.62, 0.5, 2.3, 0.36, 0.05, 200, (x, z) => Math.hypot(x, z) < 2.2 && Math.hypot(x, z - ALTAR.z) > 0.3);
    buildHouse(a); buildAltar(a); buildTable(a, t); buildSpring(a);
    cypress(b, m, v3(-1.72, 0, -1.2), 2.7, 3); cypress(b, m, v3(1.72, 0, -1.2), 2.5, 6);
    for (let k = 0; k < 9; k++) b.blob(m.marble, pol(k * 0.7, 0.24, 0.02).add(v3(-1.72, 0, -1.2)), 0.09, 0.06, 0.08, pick(PAVING, k), k, 0.8, 0.05, 8, 5);
    dressYard(t, R, rim, 40, 60, (x, z) => !(Math.abs(x) < 1.4 && z < 0.6) && Math.abs(x) > 0.7 && Math.hypot(x - 1.4, z - 0.9) > 0.8 && Math.hypot(x - 1.1, z - 1.75) > 0.5 && Math.hypot(x - TABLE.x, z - TABLE.z) > 0.55);
  },
  moving: [
    {
      // Ampel aus Bronze an drei Ketten
      name: 'ampel', at: LAMP,
      build: (t, a) => {
        const { b, m } = a, c = new THREE.Color(BRONZE);
        for (let k = 0; k < 3; k++) t.tube(m.bronze, [v3(0, 0, 0), pol((k / 3) * TAU, 0.075, -0.34)], 0.006, v3(1, 0, 0), c, { sides: t.hi ? 4 : 3 });
        b.lathe(m.bronze, [[0.001, -0.42], [0.05, -0.41], [0.09, -0.36], [0.095, -0.34], [0.075, -0.34], [0.001, -0.37]], 16, () => c);
        if (t.hi) { const f = buildFlame(t.m); f.traverse((o) => { const q = (o as THREE.Mesh).geometry?.getAttribute('position'); if (!q) return; const col = (o as THREE.Mesh).geometry.getAttribute('color'); for (let i = 0; i < q.count; i++) b.vertex(t.m.flame, v3(q.getX(i) * 0.5, q.getY(i) * 0.5 - 0.35, q.getZ(i) * 0.5), v3(0, 1, 0), 0, 0, new THREE.Color(col.getX(i), col.getY(i), col.getZ(i)), 1, col.getW(i)); }); }
      },
      move: (o, t) => { o.rotation.set(0.1 * Math.sin(t * 1.9), 0, 0.07 * Math.sin(t * 1.5 + 1)); },
    },
    {
      name: 'kippschale', at: HINGE,
      build: (_t, a) => {
        const { b, m } = a, r = BOWL, c = new THREE.Color(BRONZE);
        b.lathe(m.bronze, [[0.001, -0.17], [r * 0.45, -0.165], [r * 0.85, -0.09], [r, 0.02], [r * 1.04, 0.025], [r * 1.04, 0.04], [r * 0.94, 0.04], [r * 0.78, -0.08], [r * 0.4, -0.14], [0.001, -0.145]], 26, (_q, k) => (k > 3 && k < 7 ? new THREE.Color(GOLD) : c));
        b.block(m.bronze, 0, 0, 0, r * 2 + 0.24, 0.022, 0.022, c, 'x', 0.2);
      },
      move: (o, t) => { o.rotation.x = tilt(cycle(t, ROUND)); },
    },
  ],
};

export const schreinModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Weihwasser: Strahl, Füllung der Schale, Guss ins Becken, Überlauf bis in den Gully. */
function holyWater(g: THREE.Group, anims: Anim[]) {
  const run = waterMaterial(anims, 1.3), calm = poolMaterial(anims), fwd = v3(0, 0, 1);
  const short = ribbon(spout(MOUTH, fwd, 0.36, MOUTH.y - HINGE.y + 0.06), 0.05, run), long = ribbon(spout(MOUTH, fwd, 0.5, MOUTH.y - BASIN_H + 0.05), 0.05, run);
  const rest = v3(BASIN.x - 0.03, BASIN_H - 0.02, BASIN.z + BASIN_R - 0.05);
  g.add(short, long, pool(BASIN_R * 0.88, BASIN_H - 0.055, BASIN, calm), drainWater(DRAIN, 0.15, run));
  g.add(ribbon([rest, rest.clone().add(v3(0, 0.022, 0.12)), rest.clone().add(v3(0, 0.01, 0.2)), v3(rest.x - 0.02, 0.24, 1.42), v3(rest.x - 0.04, 0.11, 1.45)], 0.11, run));
  // Wasser in der Schale steigt und kippt mit
  const inside = new THREE.Group(), disc = pool(1, 0, v3(0, 0, 0), calm);
  inside.position.copy(HINGE); inside.add(disc); live(inside); g.add(inside);
  const pour = streamMaterial(anims, 0x86adb2, 2.4, { amount: 0.8 }), fall = ribbon([v3(HINGE.x, HINGE.y - 0.06, HINGE.z + 0.06), v3(HINGE.x, HINGE.y - 0.13, HINGE.z + 0.16), v3(HINGE.x, HINGE.y - 0.25, HINGE.z + 0.24), v3(HINGE.x, BASIN_H - 0.05, HINGE.z + 0.31)], (k) => 0.26 - k * 0.1, pour.mat);
  g.add(fall);
  const step = (time: number) => {
    const t = cycle(time, ROUND), q = tilt(t), y = level(t);
    short.visible = q < 0.35; long.visible = !short.visible;
    inside.visible = y > 0.03; inside.rotation.x = q;
    disc.position.y = -0.135 + 0.155 * y; disc.scale.set(BOWL * (0.42 + 0.52 * Math.sqrt(y)), 1, BOWL * (0.42 + 0.52 * Math.sqrt(y)));
    fall.visible = t > TIP + 0.15 && t < TIP + 1.6;
    pour.set((t - TIP - 0.15) * 1.6, (t - TIP - 0.95) * 1.1);
  };
  step(0);
  anims.push(step);
}

/** Schrein fürs Spiel: Opferfeuer, Weihrauch und das Weihwasser kommen als Effekte dazu. */
export function buildSchrein(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S);
  addSoftSmoke(g, daylight, anims, ALTAR.clone().setY(1.25), { opacity: 0.16, size: 0.4, height: 1.6 });
  holyWater(g, anims);
  return g;
}
