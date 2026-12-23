// Räucherei (Epoche 4, s_smokehouse): hoher Rauchfang aus dunklem Holz auf vier Steinpfeilern, unten offen. Darunter glimmt ein Holzfeuer, der
// Rauch zieht in die Kammer hinauf und durch Latten und Dachreiter hinaus. Aus der Salzkammer links rutschen drei gesalzene Stücke (Schinken,
// Speck, Würste) an der schrägen Schiene auf den Hängebalken, ein Gegengewicht zieht ihn in den Rauch, ein Scheit rollt nach. Nach dem Räuchern
// kommt der Balken herunter, die braunen Stücke rutschen nach rechts, kühlen ab und verschwinden mit dem nächsten Gang in der Vorratskammer.
// Alles in Metern (Platz 4 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { amphora, antikMaterials, BRONZE, GOLD, lampStand, marble, OAK, type AntikBin } from './antike';
import { antikModel, buildAntikYard, paving, stoneWall, type Antik, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { tileRoof } from './bronze';
import { addSoftSmoke } from './effekte';
import { spot } from './erz';
import { coalBed, embers, IRON, IRON_DARK, sparks, steam, swarm, type Swarm } from './esse';
import { cycle, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones } from './kultur';
import { saltBasket, saltHeap } from './salz';
import { frame, pick, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, firewood, yard, type UrzeitBuilder } from './urzeit';
import { STONE } from './wasserbau';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

const R = 3.9;
const rim = (a: number) => 3.6 + 0.1 * Math.sin(a * 3 + 0.4) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 8601) - 0.5) * 0.4;
const PLASTER = 0xf7e6c6, SAGE = 0x5f8f6a, SMOKED = 0x8a5f42, TARRED = 0x5e4030;
/** Rauchfang: Mitte, halbe Weiten, Unterkante, Traufe, First. */
const C = v3(0, 0, -0.95), TW = { x: 1.0, z: 0.86, y0: 2.45, y1: 4.75, ridge: 5.65 };
/** Seitliche Kammern: innere und äußere Wand, Tiefe, Höhe. */
const W = { x0: 2.0, x1: 3.3, z0: -1.95, z1: 0.05, h: 2.55, ridge: 3.12 };
/** Schiene: fällt von links nach rechts; Balken mit den Haken, Hub. */
const railY = (x: number) => 2.12 - x * 0.075, BAR = 0.72, LIFT = 1.72, GAP = 0.44;
const HEARTH_Y = 0.42, LOG_R = 0.085, LOGS = 6, RACK0 = v3(-2.15, 1.16, C.z), RACK1 = v3(-0.5, HEARTH_Y + 0.17, C.z);
const WX = -1.2, WZ = C.z + TW.z - 0.12, WTOP = 4.35, WLOW = 2.2;

// ── Ablauf ──────────────────────────────────────────

const T = 28;
const lift = (t: number) => track(t, [[3.4, 0], [6.4, 1], [18.2, 1], [21, 0]]);
const cured = (t: number) => smoothstep(t, 7.5, 17.5);

// ── Räucherware ─────────────────────────────────────

type Kind = 'ham' | 'bacon' | 'sausage';
const KINDS: Kind[] = ['sausage', 'bacon', 'ham'];
/** Geräuchert: braun, hell und dunkel des rohen Stücks bleiben als Zeichnung stehen (gleiche Formel im Shader von `cureMaterial`). */
const SMOKE = new THREE.Color(0.36, 0.125, 0.045), smoked = (c: THREE.Color) => { const l = 0.4 + 1.1 * (c.r * 0.3 + c.g * 0.6 + c.b * 0.1); return SMOKE.clone().multiplyScalar(l); };
/** Material, das mit `set` von roh (0) nach geräuchert (1) wechselt. */
function cureMaterial(start = 0) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, envMapIntensity: 0.8 }), u = { value: start };
  mat.onBeforeCompile = (s) => {
    s.uniforms.uCure = u;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCure;').replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${SMOKE.r}, ${SMOKE.g}, ${SMOKE.b}) * (0.4 + 1.1 * dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), uCure);`);
  };
  mat.customProgramCacheKey = () => 'raeucherei-cure';
  return { mat, set: (k: number) => { u.value = k; } };
}
/** Hängendes Stück: Haken am Ursprung, hängt rund 0,62 m nach unten, Schauseite +Z. */
function meat(b: AntikBin, mat: THREE.Material, cord: THREE.Material, kind: Kind, seed: number, k = 0) {
  const c = (hex: number, s = 0) => { const q = shade(hex, seed + s, 0.05); return k ? q.lerp(smoked(q), k) : q; }, rope = new THREE.Color(0xe8cc98), fat = 0xf8dcc0, red = 0xe0604e;
  if (!b.far) b.tube(cord, [v3(0, 0.03, 0), v3(0.012, -0.06, 0), v3(0, -0.15, 0)], [0.011], rope, 5);
  if (kind === 'ham') {
    const prof: Array<[number, number]> = [[-0.13, 0.03], [-0.2, 0.05], [-0.28, 0.09], [-0.38, 0.145], [-0.48, 0.175], [-0.56, 0.155], [-0.61, 0.09], [-0.63, 0.001]];
    b.grid(mat, range(0, TAU, b.far ? 6 : 20), b.far ? [0, 3, 5, 7] : prof.map((_, i) => i), (a, i) => { const [y, r] = prof[i], face = smoothstep(Math.cos(a), 0.3, 0.45) * smoothstep(i, 1.5, 2.5); return { p: v3(Math.sin(a) * r, y, Math.cos(a) * r * (Math.cos(a) > 0 ? 0.62 : 0.9)), uv: [a, y * 3], c: c(fat).lerp(c(red, 1), face), s: 0.92 + 0.1 * Math.sin(a * 3 + i) }; }, { closed: true, flip: true });
    if (!b.far) { b.blob(mat, v3(0, -0.13, 0), 0.034, 0.05, 0.034, c(0xf6ead2), 1, 1, 0, 8, 5); b.blob(mat, v3(0.01, -0.44, 0.105), 0.032, 0.036, 0.014, c(0xf6ead2), 2, 1, 0, 8, 5); }
  } else if (kind === 'bacon') {
    const L = [fat, red, fat, 0xd8523f, fat, red], w = 0.3 / L.length;
    for (const [i, h] of L.entries()) b.slab(mat, -0.15 + i * w, -0.15 + (i + 1) * w, -0.62 + 0.012 * Math.sin(i * 2), -0.14 - 0.01 * Math.sin(i * 3), -0.05, 0.045 + 0.008 * Math.sin(i * 2.3), c(h, i), { bev: 0.01, under: true });
  } else {
    // Kranz aus Würsten
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = -0.2 - i * 0.115, x = s * (0.055 + 0.045 * Math.sin(((i + 0.5) / 4) * Math.PI)), tilt = s * lerp(0.5, -0.55, i / 3); b.within(frame(v3(x, y, (i % 2) * 0.03), 0, 0, tilt), () => b.blob(mat, v3(0, 0, 0), 0.046, 0.074, 0.046, c(i % 2 ? 0xe07a62 : 0xd8654f, i), seed + i, 0.9, 0.02, 9, 7)); }
  }
}

// ── Rauchfang ───────────────────────────────────────

function buildTower(a: Antik) {
  const { b, m, bronze } = a, { x, z, y0, y1 } = TW, wood = (s: number) => shade(hash01(s) > 0.5 ? SMOKED : 0x7a5139, 8610 + s, 0.12), dark = new THREE.Color(0x241812);
  b.within(frame(C), () => {
    // Pfeiler aus Quadern
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const px = sx * (x - 0.13), pz = sz * (z - 0.13), n = b.far ? 1 : 6;
      b.slab(m.marble, px - 0.25, px + 0.25, -0.04, 0.12, pz - 0.25, pz + 0.25, pick(STONE, sx + sz * 3), { bev: 0.025 });
      for (let j = 0; j < n; j++) b.slab(m.marble, px - 0.18, px + 0.18, lerp(0.12, y0 - 0.12, j / n), lerp(0.12, y0 - 0.12, (j + 1) / n) - 0.004, pz - 0.18, pz + 0.18, pick(STONE, 8620 + j * 5 + sx + sz * 3), { bev: 0.018 });
      b.slab(m.marble, px - 0.23, px + 0.23, y0 - 0.12, y0, pz - 0.23, pz + 0.23, marble(sx + sz * 5), { bev: 0.015, under: true });
    }
    // Rahmen: Schwellen, Eckpfosten, Rähm
    for (const y of [y0 + 0.08, y1 - 0.06]) { for (const s of [-1, 1]) { b.beam(m.wood, v3(-x - 0.06, y, s * z), v3(x + 0.06, y, s * z), 0.17, 0.17, new THREE.Color(TARRED), { bevel: 0.12 }); b.beam(m.wood, v3(s * x, y, -z), v3(s * x, y, z), 0.17, 0.17, new THREE.Color(TARRED), { bevel: 0.12 }); } }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.block(m.wood, sx * x, (y0 + y1) / 2, sz * z, 0.16, y1 - y0, 0.16, new THREE.Color(TARRED), 'y', 0.12);
    // Seiten und Rückwand aus Bohlen, innen schwarz vom Rauch
    const planks = (w: number, n: number, s: number) => { for (let k = 0; k < n; k++) b.slab(m.wood, lerp(-w, w, k / n) + 0.004, lerp(-w, w, (k + 1) / n) - 0.004, y0 + 0.1, y1 - 0.1, -0.03, 0.03 + hash01(s + k) * 0.014, wood(s + k), { bev: 0.006, tile: 0.9 }); };
    b.within(frame(v3(0, 0, -z), Math.PI), () => planks(x - 0.06, b.far ? 2 : 9, 1)); for (const s of [-1, 1]) b.within(frame(v3(s * x, 0, 0), (s * Math.PI) / 2), () => planks(z - 0.06, b.far ? 2 : 8, 20 + s * 9));
    b.quad(m.wood, v3(-x + 0.05, y0 + 0.1, -z + 0.05), v3(x - 0.05, y0 + 0.1, -z + 0.05), v3(x - 0.05, y1, -z + 0.05), v3(-x + 0.05, y1, -z + 0.05), dark);
    for (const s of [-1, 1]) { const q = [v3(s * (x - 0.05), y0 + 0.1, z), v3(s * (x - 0.05), y0 + 0.1, -z), v3(s * (x - 0.05), y1, -z), v3(s * (x - 0.05), y1, z)]; b.quad(m.wood, ...(s < 0 ? q : [q[1], q[0], q[3], q[2]]) as [V, V, V, V], dark); }
    // Vorn schräge Latten mit Lücken: Man sieht das Fleisch im Rauch hängen
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) b.slab(m.wood, s * (x - 0.19 + (k - 0.5) * 0.17) - 0.08, s * (x - 0.19 + (k - 0.5) * 0.17) + 0.08, y0 + 0.1, y1 - 0.1, z - 0.03, z + 0.03, wood(50 + s + k * 3), { bev: 0.006 });
    for (let k = 0; k < 6; k++) { const y = lerp(y0 + 0.34, y1 - 0.3, k / 5); b.beam(m.wood, v3(-x + 0.24, y, z + 0.02), v3(x - 0.24, y, z + 0.02), 0.17, 0.035, wood(60 + k), { up: v3(0, 1, 0.75), bevel: 0.1 }); }
    b.block(m.wood, 0, (y0 + y1) / 2, z - 0.05, 0.07, y1 - y0 - 0.2, 0.06, new THREE.Color(TARRED), 'y', 0.1);
    // Streben unter der Kammer
    for (const s of [-1, 1]) b.beam(m.wood, v3(s * (x - 0.1), y0 - 0.55, z - 0.02), v3(s * (x - 0.6), y0 + 0.04, z - 0.02), 0.09, 0.1, new THREE.Color(TARRED), { bevel: 0.15 });
    // Giebel aus Brettern
    for (const s of [-1, 1]) { const p = [v3(s * (x + 0.02), y1, z), v3(s * (x + 0.02), y1, -z), v3(s * (x + 0.02), TW.ridge - 0.04, 0)]; if (s > 0) b.tri(m.wood, p[0], p[1], p[2], new THREE.Color(SMOKED)); else b.tri(m.wood, p[1], p[0], p[2], new THREE.Color(SMOKED)); }
  });
  tileRoof(b, bronze, -x - 0.24, x + 0.24, C.z, z, y1, TW.ridge, 0.28, 5, 8640, 0.23);
  // Dachreiter mit Schlitzen: Hier zieht der Rauch ab
  b.within(frame(v3(0, TW.ridge - 0.22, C.z)), () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.block(m.wood, sx * 0.4, 0.3, sz * 0.26, 0.08, 0.7, 0.08, new THREE.Color(TARRED), 'y', 0.1);
    b.slab(m.wood, -0.36, 0.36, 0, 0.6, -0.2, 0.2, dark, { bev: 0 });
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { b.beam(m.wood, v3(-0.4, 0.2 + k * 0.16, s * 0.27), v3(0.4, 0.2 + k * 0.16, s * 0.27), 0.12, 0.03, wood(80 + k), { up: v3(0, 1, s * 0.75), bevel: 0.1 }); b.beam(m.wood, v3(s * 0.41, 0.2 + k * 0.16, -0.26), v3(s * 0.41, 0.2 + k * 0.16, 0.26), 0.12, 0.03, wood(84 + k), { up: v3(s * 0.75, 1, 0), bevel: 0.1 }); }
  });
  tileRoof(b, bronze, -0.58, 0.58, C.z, 0.28, TW.ridge + 0.42, TW.ridge + 0.72, 0.14, 2, 8650, 0.2);
  for (const s of [-1, 1]) b.within(frame(v3(s * 0.58, TW.ridge + 0.82, C.z)), () => b.lathe(m.gold, [[0.05, -0.04], [0.09, 0.05], [0.05, 0.13], [0.001, 0.22]], 12, () => new THREE.Color(GOLD)));
  // Ausleger mit Rolle für das Gegengewicht
  b.beam(m.wood, v3(-0.7, WTOP + 0.16, WZ), v3(WX - 0.2, WTOP + 0.16, WZ), 0.12, 0.13, new THREE.Color(SAGE), { bevel: 0.12 }); b.beam(m.wood, v3(-0.98, WTOP - 0.4, WZ), v3(WX - 0.08, WTOP + 0.1, WZ), 0.07, 0.07, new THREE.Color(SAGE), { bevel: 0.12 });
  b.within(frame(v3(WX, WTOP + 0.02, WZ), 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.001, -0.05], [0.12, -0.05], [0.085, 0], [0.12, 0.05], [0.001, 0.05]], 16, () => new THREE.Color(BRONZE)));
}

// ── Feuerstelle und Scheitrutsche ───────────────────

function buildHearth(a: Antik) {
  const { b, m } = a;
  b.within(frame(C), () => {
    arcStones(b, m.marble, { r0: 0.4, r1: 0.62, y0: -0.03, y1: 0.24, a0: 0, a1: TAU }, 0.34, (s) => pick(STONE, s), 8660, { outer: true, bev: 0.025 });
    arcStones(b, m.marble, { r0: 0.42, r1: 0.59, y0: 0.24, y1: HEARTH_Y + 0.04, a0: 0.2, a1: TAU + 0.2 }, 0.3, (s) => pick(STONE, s).lerp(new THREE.Color(0x4a3c34), 0.35), 8680, { outer: true, bev: 0.025 });
    b.lathe(m.marble, [[0.43, 0.3], [0.001, 0.32]], 18, () => new THREE.Color(0x3a2e2a));
  });
  coalBed(b, m, C.clone().setY(0.3), 0.55, 0.55, 8690);
  // schräge Bahn, auf der die Scheite nachrollen
  const d = RACK1.clone().sub(RACK0), n = d.clone().normalize();
  for (const s of [-1, 1]) { b.beam(m.wood, RACK0.clone().add(v3(-0.1, -0.035, s * 0.2)), RACK1.clone().add(v3(0, -0.035, s * 0.2)), 0.06, 0.07, shade(OAK, 8692 + s), { bevel: 0.12 }); for (const k of [0.12, 0.62]) { const p = RACK0.clone().addScaledVector(d, k); b.beam(m.wood, v3(p.x, 0, p.z + s * 0.27), v3(p.x, p.y - 0.06, p.z + s * 0.2), 0.065, 0.065, shade(OAK, 8695 + s + k), { bevel: 0.15 }); } }
  const e = RACK1.clone().addScaledVector(n, -0.42); b.beam(m.wood, v3(e.x, e.y - 0.09, e.z - 0.24), v3(e.x, e.y - 0.09, e.z + 0.24), 0.05, 0.05, shade(OAK, 8699), { bevel: 0.15 });
}

// ── Kammern und Schienen ────────────────────────────

function buildWings(a: Antik) {
  const { b, m, bronze } = a, D = W.z1 - W.z0, zc = (W.z0 + W.z1) / 2, L = W.x1 - W.x0, xc = (W.x0 + W.x1) / 2, holeX = C.z - zc;
  for (const s of [-1, 1]) {
    const T0 = 0.2, body = { plaster: PLASTER, T: T0 }, seed = 8700 + s * 20;
    b.slab(m.marble, s * xc - L / 2 - 0.07, s * xc + L / 2 + 0.07, -0.05, 0.16, W.z0 - 0.07, W.z1 + 0.07, pick(STONE, s + 2), { bev: 0.02 });
    b.within(frame(v3(s * xc, 0, W.z1)), () => stoneWall(a, L, W.h, [s < 0 ? { x: 0, y: 0.16, w: 0.74, h: 1.85, door: true } : { x: 0, y: 1.0, w: 0.9, h: 1.05, open: true }], seed, body));
    b.within(frame(v3(s * xc, 0, W.z0), Math.PI), () => stoneWall(a, L, W.h, [{ x: 0, y: 1.3, w: 0.5, h: 0.6 }], seed + 3, body));
    b.within(frame(v3(s * W.x1, 0, zc), (s * Math.PI) / 2), () => stoneWall(a, D, W.h, [{ x: 0, y: 1.3, w: 0.6, h: 0.6 }], seed + 5, body));
    // Innenwand mit der Luke, durch die Schiene (und links die Scheite) laufen
    b.within(frame(v3(s * W.x0, 0, zc), (-s * Math.PI) / 2), () => {
      const o = { x: -s * holeX, y: s < 0 ? 0.92 : 1.05, w: 0.66, h: s < 0 ? 1.42 : 1.12 };
      stoneWall(a, D, W.h, [{ ...o, open: true }], seed + 7, body);
      b.quad(m.wood, v3(o.x - o.w / 2, o.y, -0.45), v3(o.x + o.w / 2, o.y, -0.45), v3(o.x + o.w / 2, o.y + o.h, -0.45), v3(o.x - o.w / 2, o.y + o.h, -0.45), new THREE.Color(0x2a1f18));
      for (const f of [-1, 1]) { const q = [v3(o.x + f * o.w / 2, o.y, -0.2), v3(o.x + f * o.w / 2, o.y, -0.45), v3(o.x + f * o.w / 2, o.y + o.h, -0.45), v3(o.x + f * o.w / 2, o.y + o.h, -0.2)]; b.quad(m.wood, ...(f < 0 ? q : [q[1], q[0], q[3], q[2]]) as [V, V, V, V], new THREE.Color(0x3a2b20)); }
    });
    for (const f of [-1, 1]) { const x = f < 0 ? s * xc - L / 2 : s * xc + L / 2, p = [v3(x, W.h - 0.01, W.z1), v3(x, W.h - 0.01, W.z0), v3(x, W.ridge, zc)]; if (f > 0) b.tri(bronze.plaster, p[0], p[1], p[2], new THREE.Color(PLASTER)); else b.tri(bronze.plaster, p[1], p[0], p[2], new THREE.Color(PLASTER)); }
    // Grüner Sockelanstrich
    for (const [p, q] of s < 0 ? [[-L / 2, -0.49], [0.49, L / 2]] : [[-L / 2, L / 2]]) b.quad(m.marble, v3(s * xc + p, 0.16, W.z1 + 0.008), v3(s * xc + q, 0.16, W.z1 + 0.008), v3(s * xc + q, 0.74, W.z1 + 0.008), v3(s * xc + p, 0.74, W.z1 + 0.008), new THREE.Color(SAGE), 1.6);
    { const x = s * (W.x1 + 0.008), z = s > 0 ? [W.z1, W.z0] : [W.z0, W.z1]; b.quad(m.marble, v3(x, 0.16, z[0]), v3(x, 0.16, z[1]), v3(x, 0.74, z[1]), v3(x, 0.74, z[0]), new THREE.Color(SAGE), 1.6); }
    tileRoof(b, bronze, s * xc - L / 2 - 0.12, s * xc + L / 2 + 0.12, zc, D / 2, W.h, W.ridge, 0.2, 5, 8740 + s * 30, 0.23);
  }
  // Vorratskammer: volles Fenster mit fertiger Ware an zwei Stangen
  const back = W.z1 - 0.7, x = xc;
  b.quad(bronze.plaster, v3(x - 0.55, 0.9, back), v3(x + 0.55, 0.9, back), v3(x + 0.55, 2.2, back), v3(x - 0.55, 2.2, back), new THREE.Color(0xc99c66));
  if (!b.far) for (const f of [-1, 1]) { const q = [v3(x + f * 0.5, 0.9, back), v3(x + f * 0.5, 0.9, W.z1 - 0.2), v3(x + f * 0.5, 2.2, W.z1 - 0.2), v3(x + f * 0.5, 2.2, back)]; b.quad(bronze.plaster, ...(f < 0 ? [q[1], q[0], q[3], q[2]] : q) as [V, V, V, V], new THREE.Color(0xb98a56)); }
  b.slab(m.wood, x - 0.55, x + 0.55, 0.93, 0.99, back, W.z1 + 0.16, shade(OAK, 8760), { bev: 0.01, under: true });
  for (const [j, z] of [W.z1 - 0.5, W.z1 - 0.16].entries()) { b.beam(m.wood, v3(x - 0.5, 1.99, z), v3(x + 0.5, 1.99, z), 0.05, 0.05, shade(OAK, j + 8762), { bevel: 0.2 }); for (let i = 0; i < 4 - j; i++) b.within(frame(v3(x + lerp(-0.36, 0.36, i / (3 - j)), 1.96, z), (hash01(i + j * 4) - 0.5) * 0.5), () => meat(b, m.clay, m.bronze, KINDS[(i + j) % 3], 8770 + i + j * 5, 1)); }
}

function buildRails(a: Antik) {
  const { b, m } = a, iron = new THREE.Color(IRON), P = (x: number, dy = 0) => v3(x, railY(x) + dy, C.z);
  for (const s of [-1, 1]) {
    b.beam(m.bronze, P(s * (W.x0 + 0.3)), P(s * (BAR + 0.035)), 0.035, 0.06, iron, { bevel: 0.15 });
    // Halter an Pfeiler und Kammer
    for (const x of [s * 1.42]) { for (const f of [-1, 1]) b.beam(m.wood, v3(x, 0, C.z + f * 0.62), v3(x, railY(x) + 0.34, C.z + f * 0.4), 0.09, 0.09, shade(OAK, x + f), { bevel: 0.15 }); b.beam(m.wood, v3(x, railY(x) + 0.33, C.z - 0.5), v3(x, railY(x) + 0.33, C.z + 0.5), 0.1, 0.1, new THREE.Color(SAGE), { bevel: 0.15 }); b.block(m.bronze, x, railY(x) + 0.15, C.z, 0.025, 0.28, 0.03, new THREE.Color(IRON_DARK), 'y', 0.1); }
  }
}

// ── Hof ─────────────────────────────────────────────

const TABLE = v3(-2.1, 0, 1.5), LAMP = v3(1.15, 0, 2.75);
function buildYard(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a;
  // Salztisch: hier wird das Fleisch eingerieben
  b.within(frame(TABLE, 0.3), () => {
    b.slab(m.marble, -0.72, 0.72, 0.72, 0.82, -0.36, 0.36, marble(8800), { bev: 0.02, under: true });
    for (const s of [-1, 1]) b.slab(m.marble, s * 0.5 - 0.1, s * 0.5 + 0.1, 0, 0.72, -0.26, 0.26, pick(STONE, s + 8803), { bev: 0.02 });
    saltHeap(t, v3(-0.4, 0.82, 0.02), 0.24, 0.17, 8805);
    b.within(frame(v3(0.24, 0.93, -0.32), 0.25, -Math.PI / 2), () => meat(b, m.clay, m.bronze, 'ham', 8806, 0.05));
    if (!b.far) { b.beam(m.bronze, v3(0.4, 0.835, 0.24), v3(0.62, 0.835, 0.16), 0.05, 0.012, new THREE.Color(0xdfe6ec), { bevel: 0 }); b.beam(m.wood, v3(0.28, 0.84, 0.285), v3(0.4, 0.84, 0.24), 0.03, 0.03, shade(OAK, 3), { bevel: 0.2 }); }
  });
  saltBasket(t, v3(-3.05, 0, 1.15), 0.27, 0.34, 8810); saltBasket(t, v3(-2.95, 0, 1.78), 0.23, 0.3, 8815);
  // Buchenholz und Hackklotz
  firewood(t, v3(2.95, 0, 1.95), Math.PI / 2 - 0.25, 7, 4, 0.55, 8820);
  b.within(frame(v3(2.0, 0, 2.55)), () => { b.lathe(m.wood, [[0.27, -0.02], [0.24, 0.42], [0.22, 0.45], [0.001, 0.45]], 18, (_q, k) => shade(k > 1 ? 0xe2b880 : 0x9a6c46, k + 8830)); b.beam(m.wood, v3(-0.02, 0.5, 0), v3(0.36, 0.86, 0.1), 0.035, 0.045, shade(OAK, 8832), { bevel: 0.2 }); b.beam(m.bronze, v3(-0.05, 0.43, 0.02), v3(0.0, 0.6, -0.0), 0.05, 0.14, new THREE.Color(IRON), { bevel: 0.1 }); });
  amphora(b, m, v3(-0.98, 0, 0.62), 0.6, 8840); lampStand(b, m, LAMP, 1.15);
  paving(b, m, -0.6, 0.6, 0.2, 3.3, 0.5, 0.1, 8850, (x, z) => z < 1.8 || hash01(Math.round(x * 9 + z * 31)) > 0.3);
}

const S: AntikYard = {
  key: 'raeucherei-1', distance: 52,
  fires: [{ at: LAMP.clone().setY(1.2), r: 0.16, h: 0.45, light: 4 }, { at: C.clone().setY(0.36), r: 0.22, h: 0.34, light: 4, halo: false }],
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x6a5242), 0.55 * spot(x, z, C.x, C.z, 1.5)); c.lerp(new THREE.Color(0xe8dcc4), 0.4 * spot(x, z, TABLE.x, TABLE.z, 0.9)); }, 0.95);
    buildTower(a); buildHearth(a); buildWings(a); buildRails(a); buildYard(t, a);
    dressYard(t, R, rim, 50, 75, (x, z) => z > 2.0 && Math.abs(x) > 0.7 && Math.hypot(x - 2, z - 2.55) > 0.4 && Math.hypot(x - 2.6, z - 1.95) > 0.8 || z < -2.2);
  },
  moving: [
    {
      name: 'balken', at: v3(0, 0, C.z),
      build: (_t, a) => {
        const { b, m } = a, p = v3(-BAR, railY(-BAR), 0), q = v3(BAR, railY(BAR), 0);
        b.beam(m.bronze, p, q, 0.035, 0.06, new THREE.Color(IRON), { bevel: 0.15 });
        b.beam(m.wood, v3(-BAR + 0.08, 2.38, 0), v3(BAR - 0.08, 2.38, 0), 0.08, 0.1, new THREE.Color(SAGE), { bevel: 0.15 });
        for (const s of [-1, 1]) { b.block(m.bronze, s * 0.62, (2.38 + railY(s * 0.62)) / 2, 0, 0.022, 2.38 - railY(s * 0.62), 0.03, new THREE.Color(IRON_DARK), 'y', 0); }
      },
      move: (o, t) => { o.position.y = lift(cycle(t, T)) * LIFT; },
    },
    {
      name: 'seil', at: v3(0, TW.y1 - 0.1, C.z),
      build: (_t, a) => { for (const s of [-1, 1]) a.b.beam(a.m.wood, v3(s * 0.4, -1, 0), v3(s * 0.4, 0, 0), 0.028, 0.028, new THREE.Color(0xe0c08a), { bevel: 0.2, ends: false }); },
      move: (o, t) => { o.scale.y = TW.y1 - 0.1 - 2.42 - lift(cycle(t, T)) * LIFT; },
    },
    {
      name: 'gewicht', at: v3(WX, 0, WZ),
      build: (_t, a) => { const { b, m } = a; b.lathe(m.marble, [[0.001, -0.5], [0.13, -0.5], [0.17, -0.42], [0.15, -0.14], [0.08, -0.06], [0.001, -0.05]], 18, () => pick(STONE, 8860)); b.lathe(m.bronze, [[0.165, -0.34], [0.178, -0.33], [0.176, -0.27], [0.16, -0.26]], 18, () => new THREE.Color(BRONZE)); b.tube(m.bronze, range(0, TAU, 10).map((q) => v3(Math.sin(q) * 0.045, -0.02 + Math.cos(q) * 0.045, 0)), [0.013], new THREE.Color(IRON), 6); },
      move: (o, t) => { o.position.y = lerp(WLOW + LIFT, WLOW, lift(cycle(t, T))); },
    },
    {
      name: 'gewichtseil', at: v3(WX, WTOP + 0.02, WZ),
      build: (_t, a) => a.b.beam(a.m.wood, v3(0, -1, 0), v3(0, 0, 0), 0.03, 0.03, new THREE.Color(0xe0c08a), { bevel: 0.2, ends: false }),
      move: (o, t) => { o.scale.y = WTOP - lerp(WLOW + LIFT, WLOW, lift(cycle(t, T))); },
    },
  ],
};

export const raeuchereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Arbeitsplätze: am Feuer, am Salztisch, am Fenster der Vorratskammer. */
export const RAEUCHEREI_WORK: WorkSpot[] = [
  { at: [0, 0.35], face: Math.PI, job: 'legt Holz nach und wacht über den Rauch', path: [[0, 3.6], [0, 0.35]] },
  { at: [-1.9, 2.4], face: Math.atan2(-0.3, -0.85), job: 'reibt Fleisch mit Salz ein', path: [[-2.6, 2.95], [-1.9, 2.4]] },
  { at: [2.4, 0.65], face: Math.PI - 0.35, job: 'hängt fertige Schinken ab', path: [[0, 3.5], [0.15, 1.6], [2.4, 0.65]] },
];

// ── Fürs Spiel ──────────────────────────────────────

/** Weg der drei Stücke: Salzkammer, Wartestelle links, Balken im Rauch, Abkühlen rechts, Vorratskammer. */
function cure(g: THREE.Group, kit: BauKit, daylight: DaylightState, anims: Anim[]) {
  const cord = antikMaterials(kit, daylight).bronze;
  // drei Gänge zugleich: roh, im Rauch, fertig
  const mats = [cureMaterial(), cureMaterial(), cureMaterial(1)], all: Swarm[][] = mats.map(({ mat }) => KINDS.map((k, i) => swarm(g, 1, (b) => meat(b, mat, cord, k, 8900 + i))));
  const slot = (from: number, i: number) => from - i * GAP, p = v3(0, 0, 0), e = new THREE.Euler();
  const LEFT = -1.02, MID = GAP, RIGHT = 1.84, INSIDE = -2.3, STORE = 2.42;
  const step = (time: number) => {
    const t = cycle(time, T);
    mats[1].set(cured(t));
    const put = (batch: number, i: number, x: number, up: number, speed: number) => {
      // schwingt beim Rutschen nach hinten und pendelt danach aus
      p.set(x, railY(x) - 0.05 + up, C.z); e.set(0, (hash01(i + 4) - 0.5) * 0.35, speed, 'YXZ'); all[batch][i].put(0, p, e);
    };
    const go = (i: number, start: number, x0: number, x1: number): [number, number] => { const s = t - start - i * 0.45, D = 1.25, k = clamp(s / D, 0, 1), swing = s < 0 ? 0 : s < D ? -0.22 * Math.sin(k * Math.PI) : 0.2 * Math.exp(-(s - D) * 1.5) * Math.sin((s - D) * 5.5); return [lerp(x0, x1, smoothstep(k, 0, 1)), swing]; };
    for (let i = 0; i < 3; i++) {
      // roh: kommt aus der Salzkammer und wartet
      const [xr, sr] = go(i, 23.4, slot(INSIDE, i), slot(LEFT, i)); if (t > 23.4 && xr > INSIDE - 0.05) put(0, i, xr, 0, sr); else all[0][i].hide(0);
      // dieser Gang
      const a = go(i, 0.4, slot(LEFT, i), slot(MID, i)), b = go(i, 21.6, slot(MID, i), slot(RIGHT, i)), late = t > 21.6; put(1, i, late ? b[0] : a[0], lift(t) * LIFT, late ? b[1] : a[1]);
      // Gang davor: rutscht in die Vorratskammer, bevor die neuen kommen
      const [xs, ss] = go(i, 19.2, slot(RIGHT, i), STORE); if (xs < STORE - 0.02) put(2, i, xs, 0, ss); else all[2][i].hide(0);
      for (const q of all) q[i].done();
    }
  };
  step(0); anims.push(step);
}

/** Ein Scheit rollt je Gang ins Feuer, die anderen rücken nach. */
function feed(g: THREE.Group, kit: BauKit, daylight: DaylightState, anims: Anim[]) {
  const m = antikMaterials(kit, daylight), d = RACK1.clone().sub(RACK0), L = d.length(), n = d.normalize(), stop = L - 0.42, step0 = LOG_R * 2.06, FIRE = C.clone().add(v3(-0.03, HEARTH_Y + 0.07, 0));
  const logs = swarm(g, LOGS + 1, (b) => b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.29], [LOG_R * 0.92, -0.29], [LOG_R, -0.27], [LOG_R * 0.96, 0], [LOG_R, 0.27], [LOG_R * 0.92, 0.29], [0.001, 0.29]], 12, (q, k) => shade(k < 2 || k > 4 ? 0xe6c08a : Math.sin(q * 3) > 0.6 ? 0xc9a884 : 0xb08a68, k + 3))));
  const p = v3(0, 0, 0), e = new THREE.Euler(), nrm = v3(-n.y, n.x, 0).multiplyScalar(LOG_R);
  const step = (time: number) => {
    const t = cycle(time, T);
    for (let i = 0; i <= LOGS; i++) {
      const k = clamp((t - 5.6) / 1.3, 0, 1), next = smoothstep(t, 6.6, 8);
      if (i === 0) {
        // das vorderste Scheit rollt ins Feuer, brennt herunter und sackt zusammen
        const s = stop + k * k * 0.46; p.copy(RACK0).addScaledVector(n, Math.min(s, L)).add(nrm); if (s > L) p.lerp(FIRE, (s - L) / (stop + 0.46 - L));
        const burn = smoothstep(t, 11, 25); p.y -= burn * 0.16; e.set(0, 0, -s / LOG_R); if (burn < 1) logs.put(0, p, e, 1 - 0.35 * burn); else logs.hide(0); continue;
      }
      const s = stop - (i - next) * step0; if (s < -0.12) { logs.hide(i); continue; }
      p.copy(RACK0).addScaledVector(n, s).add(nrm); e.set(0, i, -s / LOG_R); e.y = 0; logs.put(i, p, e);
    }
    logs.done();
  };
  step(0); anims.push(step);
}

/** Räucherei fürs Spiel: Räucherware, Scheite, Glut und Rauch. */
export function buildRaeucherei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S);
  cure(g, kit, daylight, anims); feed(g, kit, daylight, anims);
  embers(g, anims, C.clone().setY(0.36), 0.52, 0.52, 8950);
  sparks(g, anims, { n: 26, at: C.clone().setY(HEARTH_Y + 0.1), dir: v3(0, 1, 0), spread: 0.6, speed: 1.7, life: 0.7, seed: 8960, age: (t, h) => { const q = cycle(t, T) - 6.9 - h * 0.35; return q > 0 && q < 0.7 ? q : -1; } });
  // Rauch: vom Feuer in den Fang, durch die Latten, aus dem Dachreiter
  addSoftSmoke(g, daylight, anims, C.clone().setY(0.75), { opacity: 0.3, size: 0.42, height: 2.3, tone: 0.8 });
  addSoftSmoke(g, daylight, anims, v3(0, 3.5, C.z + TW.z + 0.02), { opacity: 0.26, size: 0.5, height: 1.3, tone: 0.84 });
  addSoftSmoke(g, daylight, anims, v3(0, TW.ridge + 0.3, C.z), { opacity: 0.5, size: 0.95, height: 2.8, tone: 0.8 });
  steam(g, daylight, anims, C.clone().setY(0.7), (t) => cycle(t, T) - 7, { n: 22, size: 0.7, height: 2.4, during: 2.6, life: 2.2 });
  return g;
}
