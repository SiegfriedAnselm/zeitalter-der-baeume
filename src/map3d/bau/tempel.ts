// Tempel (Epoche 4, k_temple): dorischer Ringhallentempel aus hellem Marmor mit bemaltem Gebälk, Giebelrelief,
// Dach aus einzelnen Tonziegeln und offenem Kultraum. Vorderseite (Freitreppe, Tor) zeigt nach +Z.
// - Säulen mit echten Kanneluren, Trommelfugen und Entasis; Türen, Halle und Kultraum sind begehbar gebaut (First Person)
// - Antike Tempel waren bunt: Triglyphen blau, Metopen rot, Zierbänder und Gold – deshalb wirkt er hell und lebendig
// - Der Tempelhof (`buildTempelHof`) füllt den freien Ring: Pflaster, Altar mit Feuer, Ölbäume, Zypressen, Umfassungsmauer
// - Farben kommen aus Vertex-Farben auf wenigen Materialien, Texturen entstehen im Code (0 KB Download)
// - Zwei Fassungen: volle Fassung aus der Nähe, einfache für die Ferne (`detail.ts`); Hilfen aus `teile.ts`
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import {
  amphora, AntikBin, antikMaterials, ASHLAR_TILE, BAND, bench, blockRing, BLUE, bowl, BRONZE, column, cypress, entablatureSide, figure, gabledRoof, garland, GOLD, IVORY, lampStand,
  marble, OAK, offering, oliveTree, PAVING, PURE, RED, SLOPE, tuft, type AntikMaterials, type P2,
} from './antike';
import type { BauPlazaContext } from './buildings';
import { DetailModel } from './detail';
import { addCampfireFlames, addCirclingDoves } from './effekte';
import { BauKit, hash01 } from './kit';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße (Meter, Ursprung = Gebäudemitte am Boden) ──
const STEP = 0.3;
const FLOOR = STEP * 3;
/** Halbe Achsmaße der Ringhalle (Säulenmitten). */
const CX = 3.12, CZ = 4.5;
const COL_H = 3.95, COL_R = 0.315;
const FRONT_X = [-CX, -2.04, -0.93, 0.93, 2.04, CX];
const SIDE_Z = Array.from({ length: 8 }, (_, i) => -CZ + (i * CZ * 2) / 7);
/** Außenfläche des Gebälks. */
const AX = CX + 0.27, AZ = CZ + 0.27;
const Y_ARCH = FLOOR + COL_H, Y_FRIEZE = Y_ARCH + 0.42, Y_GEISON = Y_FRIEZE + 0.5, Y_TOP = Y_GEISON + 0.17;
/** Bis zu diesem Kameraabstand steht die volle Fassung. */
const VIEW_NEAR = 75;
/** Kultraum (Cella). */
const NX = 2.0, NZ0 = -3.55, NZ1 = 3.15, DOOR_Z = 1.85, WALL = 0.28;
const DOOR = { w: 1.5, h: 2.95 };

// ── Unterbau ────────────────────────────────────────

function buildBase(b: AntikBin, m: AntikMaterials) {
  const hx = CX + 0.42, hz = CZ + 0.42, dark = new THREE.Color(0x9b8d76);
  for (let k = 0; k < 3; k++) {
    const grow = (2 - k) * 0.29;
    blockRing(b, m.marble, hx + grow, hz + grow, 0.62, k * STEP - (k ? 0.01 : 0.12), (k + 1) * STEP, 0.98, 100 + k * 40, marble);
    b.slab(m.marble, -hx - grow + 0.02, hx + grow - 0.02, -0.1, (k + 1) * STEP - 0.03, -hz - grow + 0.02, hz + grow - 0.02, dark, { bev: 0 });
  }
  // Boden der Halle: Platten in Reihen
  const ix = hx - 0.625, iz = hz - 0.625, nx = b.far ? 1 : 8, nz = b.far ? 1 : 12;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x0 = lerp(-ix, ix, i / nx), x1 = lerp(-ix, ix, (i + 1) / nx), z0 = lerp(-iz, iz, j / nz), z1 = lerp(-iz, iz, (j + 1) / nz);
    if (Math.max(Math.abs(x0), Math.abs(x1)) < NX - 0.3 && z0 > NZ0 + 0.3 && z1 < DOOR_Z - 0.2) continue;
    b.slab(m.marble, x0 + 0.004, x1 - 0.004, FLOOR - 0.08, FLOOR - hash01(i * 13 + j) * 0.004, z0 + 0.004, z1 - 0.004, pick(PAVING, i * 17 + j * 3), { bev: 0.007 });
  }
  // Zwischenstufen in der Mitte: bequeme Freitreppe vor dem Tor
  for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) {
    const z = hz + (2 - k) * 0.29, w = 0.86, x = (i - 1) * w;
    b.slab(m.marble, x - w / 2 + 0.003, x + w / 2 - 0.003, k * STEP - 0.02, (k + 0.5) * STEP, z - 0.02, z + 0.145, marble(300 + k * 9 + i), { bev: 0.012 });
  }
}

// ── Gebälk ──────────────────────────────────────────

function buildEntablature(b: AntikBin, m: AntikMaterials) {
  for (const [ry, seed] of [[0, 11], [Math.PI, 12]]) b.within(frame(v3(0, 0, ry ? -AZ : AZ), ry), () => entablatureSide(b, m, FRONT_X, AX, true, seed, Y_ARCH));
  for (const [s, seed] of [[1, 13], [-1, 14]]) b.within(frame(v3(s * AX, 0, 0), (s * Math.PI) / 2), () => entablatureSide(b, m, SIDE_Z, AZ, false, seed, Y_ARCH));
  // Decke der Ringhalle: Balkenraster auf blauem Grund mit goldenen Sternen
  const X = AX - 0.5, Z = AZ - 0.5, y = Y_FRIEZE - 0.02, sky = new THREE.Color(0x3b7fc0);
  b.quad(m.marble, v3(-X, y, -Z), v3(X, y, -Z), v3(X, y, Z), v3(-X, y, Z), sky, 1.6);
  if (b.far) return;
  const nx = 10, nz = 16;
  const inside = (x: number, z: number) => Math.abs(x) < NX - 0.2 && z > NZ0 + 0.2 && z < DOOR_Z - 0.2;
  for (let i = 0; i <= nx; i++) {
    const x = lerp(-X, X, i / nx);
    if (Math.abs(x) > NX - 0.2) b.slab(m.marble, x - 0.045, x + 0.045, y - 0.09, y, -Z, Z, marble(i + 700), { bev: 0, under: true });
    else for (const [z0, z1] of [[-Z, NZ0], [DOOR_Z, Z]]) b.slab(m.marble, x - 0.045, x + 0.045, y - 0.09, y, z0, z1, marble(i + 700), { bev: 0, under: true });
  }
  for (let j = 0; j <= nz; j++) {
    const z = lerp(-Z, Z, j / nz), spans = inside(0, z) ? [[-X, -NX], [NX, X]] : [[-X, X]];
    for (const [x0, x1] of spans) b.slab(m.marble, x0, x1, y - 0.085, y, z - 0.045, z + 0.045, marble(j + 730), { bev: 0, under: true });
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = lerp(-X, X, (i + 0.5) / nx), z = lerp(-Z, Z, (j + 0.5) / nz);
    if (inside(x, z)) continue;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI, d = v3(Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09), s = v3(-Math.sin(a) * 0.018, 0, Math.cos(a) * 0.018), c = v3(x, y - 0.006, z);
      b.quad(m.gold, c.clone().sub(d), c.clone().sub(s), c.clone().add(d), c.clone().add(s), new THREE.Color(GOLD));
    }
  }
}

// ── Giebel und Dach ─────────────────────────────────

/** Giebelfeld mit Relief: heiliger Baum in der Mitte, Priesterinnen, Hirsche, Krüge in den Ecken. */
function pedimentRelief(b: AntikBin, m: AntikMaterials) {
  const iv = new THREE.Color(IVORY), gold = new THREE.Color(GOLD);
  b.tube(m.gold, [v3(0, 0, 0.05), v3(0.02, 0.2, 0.06), v3(-0.015, 0.4, 0.06), v3(0, 0.6, 0.05)], [0.075, 0.045, 0.036, 0.02], gold, 8);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const y = 0.32 + k * 0.11, L = 0.34 - k * 0.07, end = v3(s * L, y + 0.13, 0.05);
    b.tube(m.gold, [v3(0, y, 0.06), v3(s * L * 0.5, y + 0.03, 0.07), end], [0.022, 0.016, 0.008], gold, 5);
  }
  if (b.far) b.blob(m.marble, v3(0, 0.6, 0.05), 0.36, 0.28, 0.06, new THREE.Color(0xa5b85a), 1);
  for (let k = 0; k < (b.far ? 0 : 34); k++) {
    const a = hash01(k + 5) * Math.PI, r = Math.sqrt(hash01(k + 50)), p = v3(Math.cos(a) * r * 0.42, 0.46 + Math.sin(a) * r * 0.36, 0.05 + hash01(k + 90) * 0.05);
    b.within(frame(p, 0, 0, hash01(k) * TAU), () => b.blob(m.gold, v3(0, 0, 0), 0.028, 0.062, 0.018, shade(k % 3 ? 0x7fae58 : GOLD, k, 0.12), k, 1, 0, 6, 3));
  }
  for (const s of [-1, 1]) {
    figure(b, frame(v3(s * 0.66, 0, 0.03), -s * 0.55), 0.72, 40 + s, { skin: iv, robe: s > 0 ? new THREE.Color(0xd06a4c) : new THREE.Color(0x5d96c8), cloak: gold, hair: new THREE.Color(0xc98a48), skinMat: m.marble, robeMat: m.marble, pose: 'bowl', flat: 0.8 });
    bowl(b, m.gold, v3(s * 0.60, 0.46, 0.125), 0.055, gold);
    // Ruhender Hirsch, Kopf zum Baum
    b.within(frame(v3(s * 1.32, 0, 0.05)), () => {
      const flip = (p: V[]) => p.map((q) => v3(-s * q.x, q.y, q.z));
      const c = new THREE.Color(0xe6b984), t = (p: V[], r: number[]) => b.tube(m.marble, flip(p), r, c, 8);
      t([v3(-0.36, 0.14, 0), v3(-0.32, 0.17, 0), v3(-0.18, 0.18, 0.01), v3(0.02, 0.17, 0.01), v3(0.13, 0.2, 0.01), v3(0.17, 0.24, 0.01)], [0.02, 0.09, 0.1, 0.092, 0.085, 0.03]);
      t([v3(0.12, 0.2, 0.01), v3(0.19, 0.32, 0.02), v3(0.21, 0.42, 0.02)], [0.07, 0.042, 0.034]);
      t([v3(0.18, 0.43, 0.02), v3(0.24, 0.43, 0.02), v3(0.33, 0.395, 0.02)], [0.03, 0.038, 0.016]);
      t([v3(0.08, 0.13, 0.04), v3(0.26, 0.09, 0.05), v3(0.12, 0.03, 0.06)], [0.04, 0.024, 0.016]);
      t([v3(-0.26, 0.12, 0.05), v3(-0.08, 0.07, 0.07), v3(-0.24, 0.025, 0.07)], [0.065, 0.028, 0.015]);
      for (const q of [0, 0.03]) {
        b.tube(m.gold, flip([v3(0.2, 0.46, q), v3(0.15, 0.53, q), v3(0.17, 0.6, q)]), [0.012, 0.01, 0.005], gold, 5);
        b.tube(m.gold, flip([v3(0.155, 0.52, q), v3(0.22, 0.57, q)]), [0.008, 0.004], gold, 5);
      }
    });
    // Zwickel: liegender Krug, Früchte
    b.within(frame(v3(s * 2.02, 0.09, 0.07), 0, 0, s * 1.35), () => b.lathe(m.marble, [[0.01, -0.13], [0.05, -0.13], [0.09, -0.03], [0.085, 0.05], [0.04, 0.11], [0.035, 0.15], [0.055, 0.17], [0.03, 0.17]], 12, () => new THREE.Color(0xd4744a)));
    for (let k = 0; k < 7; k++) b.blob(m.marble, v3(s * (2.24 + k * 0.075), 0.04 + (k % 2) * 0.035 * (k < 5 ? 1 : 0), 0.06), 0.04, 0.04, 0.04, shade([0x8f3a5e, 0xd8a63c, 0xb8402e][k % 3], k, 0.1), k, 1, 0, 7, 5);
  }
}

const buildRoof = (b: AntikBin, m: AntikMaterials) => gabledRoof(b, m, { ax: AX, az: AZ, y: Y_TOP, slope: SLOPE, relief: () => pedimentRelief(b, m) });

// ── Kultraum ────────────────────────────────────────

function buildCella(b: AntikBin, m: AntikMaterials) {
  const y0 = FLOOR, y1 = Y_FRIEZE - 0.02, H = y1 - y0, full = PURE;
  const wall = (mat: THREE.Material, p: V, q: V, lo = 0, hi = H, tint = full, sh: P2 = [0.9, 0.96]) => b.quad(mat, p.clone().setY(y0 + lo), q.clone().setY(y0 + lo), q.clone().setY(y0 + hi), p.clone().setY(y0 + hi), tint, mat === m.ashlar ? ASHLAR_TILE : 1.6, [p.x + p.z, lo / (mat === m.ashlar ? ASHLAR_TILE : 1.6)], sh);
  // Außenmauern aus Quadern, vorn als Anten bis vor die Torwand gezogen
  const outer = [v3(-NX, 0, NZ1), v3(-NX, 0, NZ0), v3(NX, 0, NZ0), v3(NX, 0, NZ1)];
  wall(m.ashlar, outer[1], outer[0]); wall(m.ashlar, outer[3], outer[2]); wall(m.ashlar, outer[2], outer[1]);
  for (const s of [-1, 1]) {
    const xo = s * NX, xi = s * (NX - WALL);
    const [l, r] = s < 0 ? [xo, xi] : [xi, xo];
    wall(m.marble, v3(l, 0, NZ1), v3(r, 0, NZ1));
    s < 0 ? wall(m.ashlar, v3(xi, 0, NZ1), v3(xi, 0, DOOR_Z)) : wall(m.ashlar, v3(xi, 0, DOOR_Z), v3(xi, 0, NZ1));
    // Antenkapitell und -basis
    b.slab(m.marble, l - 0.05, r + 0.05, y0, y0 + 0.2, NZ1 - 0.3, NZ1 + 0.05, marble(41 + s), { bev: 0.02 });
    b.slab(m.marble, l - 0.05, r + 0.05, y1 - 0.5, y1 - 0.36, NZ1 - 0.3, NZ1 + 0.05, shade(RED, s, 0.03), { bev: 0.01, under: true });
    b.slab(m.marble, l - 0.09, r + 0.09, y1 - 0.36, y1 - 0.2, NZ1 - 0.34, NZ1 + 0.09, marble(43 + s), { bev: 0.015, under: true });
  }
  // Sockel und umlaufender Mäanderfries
  for (const s of [-1, 1]) {
    b.slab(m.marble, s * NX - 0.05, s * NX + 0.05, y0, y0 + 0.24, NZ0 - 0.05, NZ1 - 0.3, marble(47 + s), { bev: 0.03 });
    const x = s * (NX + 0.006), [za, zb] = s > 0 ? [NZ1 - 0.35, NZ0] : [NZ0, NZ1 - 0.35];
    b.band(m.paint, v3(x, y1 - 0.44, za), v3(x, y1 - 0.44, zb), v3(x, y1 - 0.12, zb), v3(x, y1 - 0.12, za), BAND.olive, 11);
  }
  b.slab(m.marble, -NX - 0.05, NX + 0.05, y0, y0 + 0.24, NZ0 - 0.05, NZ0 + 0.05, marble(50), { bev: 0.03 });
  b.band(m.paint, v3(NX, y1 - 0.44, NZ0 - 0.006), v3(-NX, y1 - 0.44, NZ0 - 0.006), v3(-NX, y1 - 0.12, NZ0 - 0.006), v3(NX, y1 - 0.12, NZ0 - 0.006), BAND.olive, 7);

  // Torwand mit echter Öffnung
  const xi = NX - WALL, dw = DOOR.w / 2, zf = DOOR_Z, zb = DOOR_Z - 0.34;
  for (const s of [-1, 1]) {
    const [l, r] = s < 0 ? [-xi, -dw] : [dw, xi];
    wall(m.ashlar, v3(l, 0, zf), v3(r, 0, zf));
    wall(m.inner, v3(r, 0, zb), v3(l, 0, zb));
    s < 0 ? wall(m.marble, v3(-dw, 0, zf), v3(-dw, 0, zb), 0, DOOR.h) : wall(m.marble, v3(dw, 0, zb), v3(dw, 0, zf), 0, DOOR.h);
  }
  wall(m.ashlar, v3(-dw, 0, zf), v3(dw, 0, zf), DOOR.h, H);
  b.quad(m.marble, v3(-dw, y0 + DOOR.h, zb), v3(dw, y0 + DOOR.h, zb), v3(dw, y0 + DOOR.h, zf), v3(-dw, y0 + DOOR.h, zf), marble(3), 1.6);
  if (b.far) {
    // Ferne: hell umrahmtes, warm dunkles Tor statt Innenraum
    b.slab(m.marble, -dw - 0.22, dw + 0.22, y0, y0 + DOOR.h + 0.35, zf, zf + 0.05, marble(52));
    b.quad(m.inner, v3(-dw, y0, zf + 0.06), v3(dw, y0, zf + 0.06), v3(dw, y0 + DOOR.h, zf + 0.06), v3(-dw, y0 + DOOR.h, zf + 0.06), new THREE.Color(0x6a4226));
    return;
  }
  // Türrahmen: zwei Stufen, Goldleiste, verkröpfte Verdachung auf Konsolen
  for (const s of [-1, 1]) {
    b.slab(m.marble, s * (dw + 0.11) - 0.11, s * (dw + 0.11) + 0.11, y0, y0 + DOOR.h + 0.22, zf, zf + 0.06, marble(52 + s), { bev: 0.01 });
    b.slab(m.marble, s * (dw + 0.18) - 0.045, s * (dw + 0.18) + 0.045, y0, y0 + DOOR.h + 0.22, zf + 0.055, zf + 0.09, shade(BLUE, s, 0.02), { bev: 0.008 });
    for (let k = 0; k < 14; k++) b.blob(m.gold, v3(s * (dw + 0.075), y0 + 0.16 + k * 0.2, zf + 0.062), 0.028, 0.028, 0.018, new THREE.Color(GOLD), k, 1, 0, 8, 4);
    b.within(frame(v3(s * (dw + 0.31), y0 + DOOR.h + 0.2, zf + 0.05), Math.PI / 2), () => b.tube(m.marble, range(0, 1, 14).map((t) => { const a = t * 6 + 1.2, r = 0.10 * (1 - t * 0.75); return v3(-0.09 + Math.cos(a) * r, 0.05 - Math.sin(a) * r, 0); }), [0.035, 0.032, 0.03, 0.025], marble(9), 6, 1.6));
  }
  b.slab(m.marble, -dw - 0.22, dw + 0.22, y0 + DOOR.h, y0 + DOOR.h + 0.22, zf, zf + 0.07, marble(55), { bev: 0.01, under: true });
  b.band(m.paint, v3(-dw - 0.2, y0 + DOOR.h + 0.03, zf + 0.074), v3(dw + 0.2, y0 + DOOR.h + 0.03, zf + 0.074), v3(dw + 0.2, y0 + DOOR.h + 0.2, zf + 0.074), v3(-dw - 0.2, y0 + DOOR.h + 0.2, zf + 0.074), BAND.palmette, 9);
  b.slab(m.marble, -dw - 0.42, dw + 0.42, y0 + DOOR.h + 0.3, y0 + DOOR.h + 0.4, zf, zf + 0.26, marble(56), { bev: 0.015, under: true });
  b.slab(m.marble, -dw - 0.3, dw + 0.3, y0 + DOOR.h + 0.22, y0 + DOOR.h + 0.3, zf, zf + 0.14, new THREE.Color(RED), { bev: 0.01, under: true });
  b.slab(m.marble, -dw, dw, y0 - 0.02, y0 + 0.035, zb - 0.02, zf + 0.12, marble(57), { bev: 0.012 });
  // Torflügel aus Eiche mit Bronzebeschlag, nach innen geöffnet
  for (const s of [-1, 1]) b.within(frame(v3(s * dw * 0.98, y0 + 0.045, zb + 0.02), s * 1.32), () => {
    const L = dw - 0.03, h = DOOR.h - 0.07, x = (t: number) => -s * t * L;
    for (let k = 0; k < 4; k++) { const [p, q] = [x(k / 4), x((k + 1) / 4)].sort((i, j) => i - j); b.slab(m.wood, p + 0.003, q - 0.003, 0, h, -0.035, 0.03, shade(OAK, k + s * 5, 0.1), { bev: 0.004, tile: 0.9 }); }
    for (const side of [0.036, -0.041]) for (const y of [0.12, 0.98, 1.84, h - 0.14]) {
      b.block(m.bronze, x(0.5), y, side, L * 0.98, 0.13, 0.016, new THREE.Color(BRONZE), 'x', 0.12);
      for (let k = 0; k < 5; k++) b.blob(m.gold, v3(x(0.12 + k * 0.19), y, side * 1.35), 0.027, 0.027, 0.02, new THREE.Color(GOLD), k, 1, 0, 8, 4);
    }
    b.within(frame(v3(x(0.8), 1.32, -0.05), 0, 0), () => b.tube(m.gold, range(0, 1, 14).map((t) => v3(Math.sin(t * TAU) * 0.075, Math.cos(t * TAU) * 0.075, -0.012)), [0.012], new THREE.Color(GOLD), 6));
  });

  // Innen: rote Sockelzone, Mäander, heller Putz, Kassettendecke, Mosaikboden
  const zr = NZ0 + WALL, red = new THREE.Color(0xc2503a), cream = new THREE.Color(0xf6e3bd), corners = [v3(-xi, 0, zb), v3(-xi, 0, zr), v3(xi, 0, zr), v3(xi, 0, zb)];
  for (let k = 0; k < 3; k++) {
    const p = corners[k], q = corners[k + 1], n = v3(0, 0, 0).crossVectors(q.clone().sub(p), v3(0, 1, 0)).normalize().multiplyScalar(0.004), L = p.distanceTo(q);
    wall(m.inner, p, q, 0, 1.35, red, [0.62, 0.9]); wall(m.inner, p, q, 1.35, H, cream, [0.95, 0.7]);
    for (const [y, h, band] of [[1.3, 0.22, BAND.meander], [H - 0.5, 0.3, BAND.palmette]]) {
      const P = p.clone().add(n), Q = q.clone().add(n);
      b.band(m.innerPaint, P.clone().setY(y0 + y), Q.clone().setY(y0 + y), Q.clone().setY(y0 + y + h), P.clone().setY(y0 + y + h), band, L / (h * 1.05));
    }
  }
  const nz = 14, nx = 10;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const rim = i === 0 || i === nx - 1 || j === 0 || j === nz - 1, c = rim ? shade(RED, i + j, 0.06) : (i + j) % 2 ? shade(0xa85a44, i * 9 + j, 0.08) : shade(IVORY, i * 9 + j, 0.05);
    const x0 = lerp(-xi, xi, i / nx), x1 = lerp(-xi, xi, (i + 1) / nx), z0 = lerp(zr, zb, j / nz), z1 = lerp(zr, zb, (j + 1) / nz);
    b.quad(m.inner, v3(x0 + 0.004, y0 + 0.004, z1 - 0.004), v3(x1 - 0.004, y0 + 0.004, z1 - 0.004), v3(x1 - 0.004, y0 + 0.004, z0 + 0.004), v3(x0 + 0.004, y0 + 0.004, z0 + 0.004), c, 1.6, [hash01(i + j * 11), 0]);
  }
  b.quad(m.inner, v3(-xi, y0, zb), v3(xi, y0, zb), v3(xi, y0, zr), v3(-xi, y0, zr), new THREE.Color(0x8a7458));
  b.quad(m.inner, v3(-xi, y1 - 0.01, zr), v3(xi, y1 - 0.01, zr), v3(xi, y1 - 0.01, zb), v3(-xi, y1 - 0.01, zb), new THREE.Color(0x2c66a4));
  for (let j = 0; j <= 7; j++) b.block(m.wood, 0, y1 - 0.09, lerp(zr + 0.06, zb - 0.06, j / 7), xi * 2, 0.16, 0.12, shade(OAK, j, 0.08), 'x', 0.08);

  // Göttin des Waldes auf Stufensockel: Elfenbein und Gold, Stab mit goldenem Baum, Schale in der Hand
  const zs = -2.35;
  b.slab(m.inner, -0.86, 0.86, y0, y0 + 0.2, zs - 0.72, zs + 0.72, marble(61), { bev: 0.02 });
  b.slab(m.inner, -0.62, 0.62, y0 + 0.2, y0 + 0.78, zs - 0.5, zs + 0.5, new THREE.Color(RED), { bev: 0.02 });
  b.slab(m.inner, -0.7, 0.7, y0 + 0.78, y0 + 0.88, zs - 0.58, zs + 0.58, marble(62), { bev: 0.02, under: true });
  b.band(m.innerPaint, v3(-0.6, y0 + 0.36, zs + 0.505), v3(0.6, y0 + 0.36, zs + 0.505), v3(0.6, y0 + 0.64, zs + 0.505), v3(-0.6, y0 + 0.64, zs + 0.505), BAND.olive, 4);
  const h = 2.45, base = v3(0, y0 + 0.88, zs), gold = new THREE.Color(GOLD), at = (x: number, y: number, z: number) => base.clone().add(v3(x * h, y * h, z * h));
  figure(b, frame(base), h, 7, { skin: new THREE.Color(0xf7e6cc), robe: gold, cloak: new THREE.Color(0xf0a848), hair: new THREE.Color(0xd99a3c), skinMat: m.ivory, robeMat: m.innerGold, pose: 'staff' });
  bowl(b, m.innerGold, at(0.13, 0.64, 0.16), 0.17, gold);
  for (let k = 0; k < 6; k++) b.blob(m.inner, at(0.13 + Math.sin(k) * 0.03, 0.675, 0.16 + Math.cos(k) * 0.03), 0.05, 0.05, 0.05, shade([0xc8402e, 0x93b04a, 0xe0a83c][k % 3], k, 0.1), k, 1, 0, 7, 5);
  b.tube(m.innerGold, [at(-0.19, 0, 0.1), at(-0.19, 0.6, 0.1), at(-0.19, 1.0, 0.1)], [0.028, 0.026, 0.022], gold, 8);
  for (let k = 0; k < 26; k++) { const a = hash01(k) * TAU, r = Math.sqrt(hash01(k + 30)) * 0.2; b.blob(m.innerGold, at(-0.19, 1.03, 0.1).add(v3(Math.sin(a) * r, hash01(k + 60) * 0.3 - 0.08, Math.cos(a) * r * 0.7)), 0.05, 0.075, 0.03, shade(k % 3 ? GOLD : 0x9ac060, k, 0.1), k, 1, 0, 6, 4); }
  // Strahlenkranz
  for (let k = 0; k < 13; k++) { const a = lerp(-1.75, 1.75, k / 12), p = at(0, 0.945, -0.01); b.beam(m.innerGold, p.clone().add(v3(Math.sin(a) * 0.13, Math.cos(a) * 0.13, 0)), p.clone().add(v3(Math.sin(a) * 0.29, Math.cos(a) * 0.29, 0)), 0.03, 0.014, gold, { up: v3(0, 0, 1), w1: 0.006, bevel: 0 }); }
  for (const s of [-1, 1]) lampStand(b, m, v3(s * 1.2, y0, -1.35), 1.15);
}

export function templeModel(kit: BauKit, daylight: DaylightState, far: boolean): THREE.Group {
  const m = antikMaterials(kit, daylight), b = new AntikBin(far);
  buildBase(b, m);
  let seed = 1;
  for (const x of FRONT_X) for (const z of [-CZ, CZ]) column(b, m, x, z, FLOOR, COL_H, COL_R, (seed += 3));
  for (const z of SIDE_Z.slice(1, -1)) for (const x of [-CX, CX]) column(b, m, x, z, FLOOR, COL_H, COL_R, (seed += 3));
  buildEntablature(b, m);
  buildRoof(b, m);
  buildCella(b, m);
  return b.build();
}

/** Baut den Tempel in Weltmetern (Fußabdruck-Radius < 7 m). */
export function buildTempel(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'tempel', (far) => templeModel(kit, daylight, far), VIEW_NEAR);
  live(model);
  g.add(model);
  for (const s of [-1, 1]) addCampfireFlames(g, daylight, anims, { x: s * 1.2, y: FLOOR + 1.02, z: -1.35, radius: 0.17, height: 0.42, dayOpacity: 0.9, seed: 5 + s });
  return g;
}

// ── Tempelhof (freier Ring) ─────────────────────────

const ALTAR_Z = 8.75;

function altar(b: AntikBin, m: AntikMaterials) {
  const w = 0.95, d = 0.6, gold = new THREE.Color(GOLD);
  b.slab(m.marble, -w - 0.42, w + 0.42, 0, 0.17, -d - 0.42, d + 0.42, marble(201), { bev: 0.025 });
  b.slab(m.marble, -w - 0.2, w + 0.2, 0.17, 0.34, -d - 0.2, d + 0.2, marble(202), { bev: 0.025 });
  b.slab(m.marble, -w - 0.07, w + 0.07, 0.34, 0.45, -d - 0.07, d + 0.07, marble(203), { bev: 0.04 });
  b.slab(m.marble, -w, w, 0.45, 1.1, -d, d, marble(204), { bev: 0 });
  b.slab(m.marble, -w - 0.05, w + 0.05, 1.1, 1.17, -d - 0.05, d + 0.05, new THREE.Color(RED), { bev: 0.01, under: true });
  b.slab(m.marble, -w - 0.12, w + 0.12, 1.17, 1.29, -d - 0.12, d + 0.12, marble(205), { bev: 0.02, under: true });
  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const long = Math.abs(Math.cos(ry)) > 0.5, hw = long ? w : d, hd = long ? d : w;
    b.within(frame(v3(0, 0, 0), ry), () => {
      const z = hd + 0.003, e = hd + 0.123;
      b.band(m.paint, v3(-hw - 0.1, 1.18, e), v3(hw + 0.1, 1.18, e), v3(hw + 0.1, 1.275, e), v3(-hw - 0.1, 1.275, e), BAND.leaf, hw * 2 / 0.14);
      b.band(m.paint, v3(-hw, 0.47, z), v3(hw, 0.47, z), v3(hw, 0.59, z), v3(-hw, 0.59, z), BAND.meander, hw * 2 / 0.125);
      const n = long ? 3 : 2;
      for (let k = 0; k <= n; k++) {
        const x = lerp(-hw + 0.08, hw - 0.08, k / n);
        b.within(frame(v3(x, 1.0, hd), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.06, 0], [0.06, 0.02], [0.045, 0.03], [0.02, 0.03], [0.001, 0.05]], 14, () => gold));
        if (k < n) garland(b, m, v3(x, 0.98, hd + 0.04), v3(lerp(-hw + 0.08, hw - 0.08, (k + 1) / n), 0.98, hd + 0.04), 0.16, v3(0, 0, 1), 60 + k * 90 + ry * 10);
      }
    });
  }
  // Wangen mit eingerollten Enden, Glutbett und Holzscheite
  for (const s of [-1, 1]) {
    b.tube(m.marble, [v3(s * (w - 0.02), 1.38, -d - 0.1), v3(s * (w - 0.02), 1.38, d + 0.1)], [0.105], marble(207 + s), 16);
    for (const z of [-1, 1]) b.within(frame(v3(s * (w - 0.02), 1.38, z * (d + 0.1)), z > 0 ? 0 : Math.PI, Math.PI / 2), () => b.lathe(m.gold, [[0.105, 0], [0.1, 0.012], [0.075, 0.005], [0.03, 0.012], [0.001, 0.03]], 16, () => gold));
  }
  b.slab(m.bronze, -0.62, 0.62, 1.29, 1.35, -0.42, 0.42, new THREE.Color(BRONZE), { bev: 0.02 });
  b.blob(m.clay, v3(0, 1.35, 0), 0.54, 0.06, 0.35, new THREE.Color(0x6c625a), 3, 0.9, 0.08, 16, 6);
  for (let k = 0; k < 7; k++) { const a = k * 0.9, x = Math.cos(a) * 0.36, z = Math.sin(a) * 0.24; b.beam(m.wood, v3(x, 1.40, z), v3(-x * 0.35, 1.5 + (k % 3) * 0.03, -z * 0.35), 0.075, 0.075, shade(0x7a543a, k, 0.15), { bevel: 0.26 }); }
}

/** Ziersockel mit Statue einer Priesterin. */
function votive(b: AntikBin, m: AntikMaterials, at: V, ry: number, seed: number) {
  b.within(frame(at, ry), () => {
    b.slab(m.marble, -0.5, 0.5, 0, 0.16, -0.5, 0.5, marble(seed), { bev: 0.02 });
    b.slab(m.marble, -0.37, 0.37, 0.16, 0.98, -0.37, 0.37, marble(seed + 1), { bev: 0 });
    b.slab(m.marble, -0.45, 0.45, 0.98, 1.1, -0.45, 0.45, marble(seed + 2), { bev: 0.025, under: true });
    for (const r of [0, 1, 2, 3]) b.within(frame(v3(0, 0, 0), (r * Math.PI) / 2), () => {
      b.band(m.paint, v3(-0.37, 0.84, 0.373), v3(0.37, 0.84, 0.373), v3(0.37, 0.97, 0.373), v3(-0.37, 0.97, 0.373), BAND.meander, 6);
      b.within(frame(v3(0, 0.5, 0.37), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.17, 0], [0.17, 0.012], [0.14, 0.022], [0.12, 0.01], [0.05, 0.03], [0.001, 0.045]], 22, () => new THREE.Color(GOLD)));
    });
    const iv = new THREE.Color(IVORY);
    figure(b, frame(v3(0, 1.1, 0)), 1.75, seed, { skin: iv, robe: iv, cloak: new THREE.Color(0xf2e2c2), hair: new THREE.Color(0xeeddbb), skinMat: m.marble, robeMat: m.marble, pose: 'bowl' });
    bowl(b, m.gold, v3(0, 1.1 + 0.655 * 1.75, 0.14 * 1.75), 0.15, new THREE.Color(GOLD));
  });
}

export function hofModel(kit: BauKit, daylight: DaylightState, maxRadius: number, far: boolean): THREE.Group {
  const m = antikMaterials(kit, daylight), b = new AntikBin(far), RM = maxRadius - 0.12;
  const rim = (a: number) => RM - 0.45 + 0.28 * Math.sin(a * 3 + 1) + 0.18 * Math.sin(a * 7);
  // Heller Kiesboden, am Rand ins Gras auslaufend
  const sA = new THREE.Color(0xdcc597), sB = new THREE.Color(0xc4a878), sC = new THREE.Color(0xeddcb8), moss = new THREE.Color(0x9da565);
  b.grid(m.soil, range(0, TAU, b.far ? 48 : 120), range(0.28, 1, b.far ? 12 : 32), (a, t) => {
    const r = t * RM, x = Math.sin(a) * r, z = Math.cos(a) * r, n1 = soft(x * 0.9 + 20, z * 0.9 + 20, 82), n2 = soft(x * 3.1 + 40, z * 3.1 + 40, 83);
    const c = sA.clone().lerp(sB, n1 * 0.8).lerp(sC, smoothstep(n2, 0.5, 0.95) * 0.6).lerp(moss, smoothstep(r + n1 * 3, RM - 1.6, RM + 1) * 0.65);
    const wall = Math.max(Math.abs(x) - 4.1, Math.abs(z) - 5.5);
    return { p: v3(x, 0.03, z), uv: [x / 1.4, z / 1.4], c, s: 0.78 + 0.22 * smoothstep(wall, 0, 0.7), a: smoothstep(rim(a) - r + (n2 - 0.5) * 1.1, -0.1, 0.7) };
  }, { closed: true, flip: true });

  // Plattenkranz um den Stufenbau, Prozessionsweg und runder Altarplatz
  const stone = (x0: number, x1: number, z0: number, z1: number, id: number) => b.slab(m.marble, x0 + 0.012, x1 - 0.012, -0.05, 0.065 + hash01(id) * 0.018, z0 + 0.012, z1 - 0.012, pick(PAVING, id), { bev: 0.018 });
  const hx = 4.15, hz = 5.52, pw = 0.72;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) { const w = (hx + pw) / 6, x = -hx - pw + i * w; if (s < 0 || Math.abs(x + w / 2) > 1.5) stone(x, x + w, s > 0 ? hz : -hz - pw, s > 0 ? hz + pw : -hz, i * 7 + s * 3 + 10); }
    for (let i = 0; i < 13; i++) { const w = (hz * 2) / 13; stone(s > 0 ? hx : -hx - pw, s > 0 ? hx + pw : -hx, -hz + i * w, -hz + (i + 1) * w, i * 7 + s * 5 + 200); }
  }
  for (let r = 0, z = hz; z < RM - 0.55; r++) {
    const d = 0.55 + hash01(r + 5) * 0.2, z1 = Math.min(z + d, RM - 0.35), cuts = [-1.55, -0.62 + hash01(r) * 0.4, 0.45 + hash01(r + 9) * 0.4, 1.55];
    for (let k = 0; k < 3; k++) stone(cuts[k], cuts[k + 1], z, z1, r * 13 + k + 400);
    z = z1;
  }
  for (const [r0, r1, n] of [[1.75, 2.45, 22]]) for (let k = 0; k < n; k++) {
    const a0 = (k / n) * TAU + 0.008, a1 = ((k + 1) / n) * TAU - 0.008, y = 0.09 + hash01(k) * 0.012, c = pick(PAVING, k + 600), P = (a: number, r: number, h: number) => pol(a, r, h).add(v3(0, 0, ALTAR_Z));
    if (P((a0 + a1) / 2, r1, 0).length() > RM - 0.1) continue;
    b.quad(m.marble, P(a0, r1, y), P(a1, r1, y), P(a1, r0, y), P(a0, r0, y), c, 1.6, [k * 0.3, 0]);
    b.quad(m.marble, P(a0, r1, -0.02), P(a1, r1, -0.02), P(a1, r1, y), P(a0, r1, y), c, 1.6, [k * 0.3, 0], [0.7, 0.95]);
    b.quad(m.marble, P(a1, r0, -0.02), P(a0, r0, -0.02), P(a0, r0, y), P(a1, r0, y), c, 1.6, [k * 0.3, 0], [0.7, 0.95]);
  }
  b.within(frame(v3(0, 0.07, ALTAR_Z)), () => altar(b, m));

  // Umfassungsmauer hinten und seitlich mit Deckplatten und Torpfeilern
  const RW = RM - 0.5, A0 = 1.02, wallH = 0.86, n = b.far ? 16 : 40;
  const wr = range(A0, TAU - A0, n);
  for (const [r, flip] of [[RW + 0.17, false], [RW - 0.17, true]] as const) b.grid(m.ashlar, wr, [0, 1], (a, t) => ({ p: pol(a, r, t * wallH), uv: [(a * r) / ASHLAR_TILE, (t * wallH) / ASHLAR_TILE], c: PURE, s: 0.8 + t * 0.2 }), { flip });
  for (let i = 0; i < n; i++) {
    const a = (wr[i] + wr[i + 1]) / 2, L = (wr[1] - wr[0]) * (RW + 0.24);
    b.within(frame(pol(a, RW, 0), a), () => b.slab(m.marble, -L / 2 + 0.004, L / 2 - 0.004, wallH, wallH + 0.13, -0.25, 0.25, marble(900 + i), { bev: 0.03, under: true }));
  }
  for (const s of [-1, 1]) b.within(frame(pol(s * A0, RW, 0), s * A0), () => {
    b.slab(m.marble, -0.36, 0.36, 0, 0.18, -0.36, 0.36, marble(950), { bev: 0.02 });
    b.slab(m.marble, -0.28, 0.28, 0.18, 1.25, -0.28, 0.28, marble(951), { bev: 0 });
    b.slab(m.marble, -0.36, 0.36, 1.25, 1.38, -0.36, 0.36, marble(952), { bev: 0.03, under: true });
    amphora(b, m, v3(0, 1.38, 0), 0.72, 21 + s);
  });

  // Weihgaben, Feuerbecken, Bänke
  for (const s of [-1, 1]) {
    lampStand(b, m, v3(s * 2.2, 0.05, 6.55), 1.35);
    votive(b, m, v3(s * 3.75, 0.04, 7.35), -s * 0.35, 31 + s);
    amphora(b, m, v3(s * 4.72, 0.03, 6.75), 0.8, 61 + s);
    amphora(b, m, v3(s * 5.12, 0.03, 7.22), 0.6, 65 + s);
    bench(b, m, frame(v3(s * 7.0, 0.03, 0.9), s * -Math.PI / 2), 80 + s);
  }
  offering(b, m, v3(-1.72, 0.1, 8.25), 0.24, 3);
  offering(b, m, v3(1.78, 0.1, 9.1), 0.27, 4);
  offering(b, m, v3(-1.75, 0.1, 9.05), 0.19, 5);
  amphora(b, m, v3(1.78, 0.1, 8.45), 0.52, 71);

  // Bäume: zwei heilige Ölbäume im Steinkranz, Zypressen hinter dem Tempel
  for (const [x, z, H, seed] of [[-7.35, 4.3, 4.1, 2], [7.5, -3.4, 3.8, 9]]) {
    oliveTree(b, m, v3(x, 0.02, z), H, seed);
    for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; b.blob(m.marble, v3(x + Math.sin(a) * 1.0, 0.07, z + Math.cos(a) * 1.0), 0.2, 0.12, 0.17, pick(PAVING, k + seed * 9), k + seed, 0.8, 0.07, 10, 6); }
    for (let k = 0; k < 16; k++) { const a = hash01(k + seed) * TAU, r = 0.45 + hash01(k + seed + 40) * 0.4; tuft(b, m, x + Math.sin(a) * r, z + Math.cos(a) * r, 0.24, seed * 50 + k * 9, k % 3 === 0 ? 0xf4ecff : undefined); }
  }
  for (const [x, z, H, seed] of [[-6.2, -7.4, 6.0, 1], [6.3, -7.3, 5.6, 2], [-8.3, -4.6, 5.0, 3], [2.4, -9.3, 5.3, 4], [-2.5, -9.4, 5.6, 5], [8.6, 3.2, 4.6, 6]]) cypress(b, m, v3(x, 0, z), H, seed);

  // Blumenbeete vor der Mauer, Gras und Kiesel über den ganzen Hof
  const tones = [0xe0587a, 0xf6eee0, 0x8a7be0, 0xf0b840, 0xd8402c];
  for (let i = 0; i < 230; i++) {
    const a = lerp(A0 + 0.12, TAU - A0 - 0.12, hash01(i * 5 + 700)), r = RW - 0.35 - hash01(i * 5 + 701) * 0.65;
    tuft(b, m, Math.sin(a) * r, Math.cos(a) * r, 0.22 + hash01(i * 5 + 703) * 0.2, i * 11, hash01(i * 5 + 702) > 0.45 ? tones[Math.floor(a * 4) % 5] : undefined);
  }
  for (let i = 0; i < 210; i++) {
    const a = hash01(i * 3 + 1) * TAU, r = 6 + Math.sqrt(hash01(i * 3 + 2)) * (RM - 6.4), x = Math.sin(a) * r, z = Math.cos(a) * r;
    if ((Math.abs(x) < 1.8 && z > 0) || (Math.abs(x) < 5 && Math.abs(z) < 6.35) || Math.hypot(x, z - ALTAR_Z) < 2.6) continue;
    if (i % 3 === 0 || r > RM - 1.2) { tuft(b, m, x, z, 0.16 + hash01(i) * 0.16, 4000 + i * 9, i % 7 === 0 ? 0xf6eee0 : undefined); continue; }
    const s = 0.03 + Math.pow(hash01(i * 3 + 3), 3) * 0.09;
    b.blob(m.clay, v3(x, s * 0.3 + 0.03, z), s * 1.2, s * 0.7, s, shade([0xe2d4b8, 0xcabda4, 0xeadcc0][i % 3], i, 0.12), i, 0.9, 0.12, 6, 3);
  }

  return b.build([m.soil]);
}

/** Tempelhof im freien Ring um den Tempel (Radius bis `maxRadius`), Eingang bei +Z. */
export function buildTempelHof(kit: BauKit, ctx: BauPlazaContext, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, `tempelhof-${ctx.maxRadius}`, (far) => hofModel(kit, daylight, ctx.maxRadius, far), VIEW_NEAR);
  live(model);
  g.add(model);
  addCampfireFlames(g, daylight, anims, { x: 0, y: 1.44, z: ALTAR_Z, radius: 0.36, height: 0.85, dayOpacity: 0.85, seed: 3, light: true, lightIntensity: 10, lightRange: 15, halo: true });
  for (const s of [-1, 1]) addCampfireFlames(g, daylight, anims, { x: s * 2.2, y: 1.27, z: 6.55, radius: 0.22, height: 0.55, dayOpacity: 0.9, seed: 8 + s, halo: true });
  addCirclingDoves(g, daylight, anims, { centerY: 9.5, radiusX: 7, radiusZ: 8, count: 6, seed: 4 });
  return g;
}
