// Rathaus (Epoche 1, k_townhall): Versammlungshaus des Stammes. Langhaus aus aufrechten Stämmen mit rundem Rücken,
// steiles Strohdach mit vorspringendem First, offene Vorhalle auf bemalten Pfosten. Davor der Ratskreis mit Feuer und
// Ältestensitz, ein geschnitzter Ahnenpfahl und ein bemalter Findling.
// Alles in Metern (Platz 7 m Radius), Eingang zeigt nach +Z. Feuer, Rauch und Nachtlicht sind Effekte.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { addSoftSmoke } from './effekte';
import { hash01, type BauKit } from './kit';
import { frame, PartBin, pol, range, shade, soft, TAU, v3, type V } from './teile';
import {
  antlers, bark, basket, basketFill, BONE, dressYard, drum, firewood, fireEffects, fireplace, hide, OCHRE, paint, peeled, pouch, ROPE, seat,
  skull, spear, stroke, thatch, UrzeitBuilder, urzeitMaterials, yard, type RoofSurface,
} from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const X0 = 0.2; // Hausachse
const EAVE = { w: 3.3, y: 1.72, front: 1.75, back: -2.75 };
const RIDGE = { front: 2.65, back: -2.75 };
const WALL = { w: 2.72, z: 0.35 };
const PORCH_Z = 1.62;
const COUNCIL = v3(-0.35, 0, 4.35);
const RING_R = 1.62;
const PAINT_WHITE = 0xf3e6c8;
const EARTH = 0x5d3a28;
const rim = (a: number) => 6.3 + 0.25 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 171) - 0.5) * 0.8;

const ridgeY = (z: number) => 4.72 + 0.62 * Math.pow(clamp((z - RIDGE.back) / (RIDGE.front - RIDGE.back), 0, 1), 1.8);
const SIDE = EAVE.front - EAVE.back, ARC = Math.PI * EAVE.w, LEN = SIDE * 2 + ARC;

/** Dachfläche: von vorn rechts die Seite entlang, um den runden Rücken und links wieder nach vorn. */
const roof: RoofSurface = (u, k, lift = 0) => {
  const s = clamp(u, 0, 1) * LEN;
  let ex: number, ez: number, rz: number, nx: number, nz = 0;
  if (s < SIDE || s > SIDE + ARC) {
    const right = s < SIDE, f = right ? s / SIDE : (LEN - s) / SIDE;
    nx = right ? 1 : -1; ex = nx * EAVE.w; ez = lerp(EAVE.front, EAVE.back, f); rz = lerp(RIDGE.front, RIDGE.back, f);
  } else {
    const a = Math.PI / 2 + ((s - SIDE) / ARC) * Math.PI;
    nx = Math.sin(a); nz = Math.cos(a); ex = nx * EAVE.w; ez = EAVE.back + nz * EAVE.w; rz = EAVE.back;
  }
  const kk = clamp(k, 0, 1), y1 = ridgeY(rz), bow = -0.14 * Math.sin(kk * Math.PI), slope = Math.atan2(y1 - EAVE.y, EAVE.w), sn = Math.sin(slope), cs = Math.cos(slope);
  const z = lerp(ez, rz, kk), off = bow + lift, x = ex * (1 - kk);
  return v3(X0 + x + nx * sn * off, lerp(EAVE.y, y1, kk) + cs * off, z + nz * sn * off);
};
/** Höhe der Dachunterseite über einem Punkt des Hauses. */
const underRoof = (x: number, z: number) => {
  const d = z < EAVE.back ? Math.hypot(x - X0, z - EAVE.back) : Math.abs(x - X0);
  return lerp(ridgeY(z), EAVE.y, d / EAVE.w) - 0.36 - 0.16 * Math.sin((d / EAVE.w) * Math.PI);
};

function buildRoof(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  thatch(t, roof, { length: (k) => LEN - ARC * k * 0.94, courses: 11, cols: 84, thick: 0.24, seed: 3, density: 0.9 });
  // Sparren: Enden schauen unter der Traufe hervor
  const n = hi ? 30 : 10;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, lo = roof(u, 0, -0.31), up = roof(u, 0.985, -0.31), d = up.clone().sub(lo).normalize();
    t.log(lo.addScaledVector(d, -0.2), up, 0.055, 0.042, { tint: bark(100 + i), seed: 100 + i, seg: 8, rings: 4, bend: 0.01 });
  }
  if (hi) for (const k of [0.18, 0.44, 0.7]) t.tube(m.wood, range(0, 1, 40).map((u) => roof(u, k, -0.265)), 0.024, v3(0, 1, 0), peeled(k * 99), { sides: 5, vScale: 1.1 });

  // Giebelsparren: vorn gekreuzt wie Hörner, mit Farbbändern
  for (const s of [-1, 1]) {
    const u = s > 0 ? 0.0 : 1, lo = roof(u, -0, 0.0).add(v3(s * 0.12, -0.18, 0.09)), hiP = roof(u, 1, 0.12).add(v3(0, 0, 0.09 + (s > 0 ? 0.09 : 0))), d = hiP.clone().sub(lo).normalize(), L = lo.distanceTo(hiP) + 1.0;
    const q = lo.clone().addScaledVector(d, L);
    t.log(lo, q, 0.1, 0.066, { mat: m.wood, tint: peeled(140 + s), seed: 140 + s, seg: 14, rings: 16, bend: -0.05, point: 0.2, knots: 3, stops: hi ? [L - 0.95, L - 0.94, L - 0.72, L - 0.71, L - 0.5, L - 0.49] : [], paint: (y) => (y > L - 0.945 && y < L - 0.715 ? new THREE.Color(OCHRE) : y >= L - 0.715 && y < L - 0.495 ? new THREE.Color(PAINT_WHITE) : null) });
    if (hi) for (const k of [0.2, 0.42, 0.64, 0.86]) t.coil(lo.clone().addScaledVector(d, L * k * 0.8), d, 0.095, 5, 0.018, 145 + k * 9 + s);
  }
  if (hi) t.coil(roof(0, 1, 0.12).add(v3(0, 0.03, 0.13)), v3(0, 1, 0.1), 0.15, 7, 0.024, 149);

  // Firstwulst aus Stroh, mit gekreuzten Reitern festgeklemmt
  const z0 = RIDGE.back - 0.3, z1 = RIDGE.front + 0.02, crest = (z: number) => v3(X0, ridgeY(z) + 0.1, z);
  b.grid(m.straw, range(0, TAU, hi ? 18 : 5), range(0, 1, hi ? 30 : 5), (a, k) => {
    const c = crest(lerp(z0, z1, k)), r = 0.25 * (hi ? 1 + 0.06 * Math.sin(k * 95) : 1) * (k < 0.05 ? 0.6 + k * 8 : 1);
    return { p: c.add(v3(Math.sin(a) * r * 1.15, Math.cos(a) * r * 0.8, 0)), uv: [k * 5, a * 0.5], c: shade(0xf3cd80, Math.floor(k * 30), 0.08) };
  }, { closed: true });
  if (hi) for (let i = 0; i < 1700; i++) {
    const z = lerp(z0 + 0.1, z1 + 0.06, hash01(i)), s = i % 2 ? 1 : -1, a = s * (0.1 + hash01(i + 5) * 0.9), c = crest(Math.min(z, z1)), p = c.clone().add(v3(Math.sin(a) * 0.29, Math.cos(a) * 0.21, z - c.z)), d = v3(s * 0.75, -0.75 - Math.abs(a) * 0.2, (hash01(i + 9) - 0.5) * 0.35).normalize(), L = 0.32 + hash01(i + 2) * 0.2;
    t.blade(m.straw, p.clone().addScaledVector(d, L), d.clone().negate(), L, 0.045, v3(s * 0.6, 0.8, 0), shade([0xfbd894, 0xf0c475, 0xe2b064][i % 3], i, 0.1), 1.1, 0.75);
  }
  const riders = hi ? 8 : 4;
  for (let i = 0; i < riders; i++) {
    const z = lerp(z0 + 0.45, z1 - 0.5, i / (riders - 1)), y = ridgeY(z);
    for (const s of [-1, 1]) t.log(v3(X0 + s * 0.78, y - 0.56, z + s * 0.045), v3(X0 - s * 0.3, y + 0.66, z + s * 0.045), 0.036, 0.028, { mat: s > 0 ? m.wood : m.bark, tint: s > 0 ? peeled(160 + i) : bark(160 + i), seed: 160 + i + s, seg: 8, bend: 0.01 });
    if (hi) t.lash(v3(X0, y + 0.33, z), v3(-1.08, 1.22, 0), 0.034, v3(1.08, 1.22, 0), 0.034, v3(0, 0, 1), 170 + i, 3, 0.014, true);
  }
  for (const s of [-1, 1]) t.log(v3(X0 + s * 0.68, ridgeY(z0) - 0.33, z0 + 0.1), v3(X0 + s * 0.68, ridgeY(z1) - 0.35, z1 - 0.2), 0.034, 0.03, { mat: m.wood, tint: peeled(180 + s), seed: 180 + s, seg: 8, bend: -0.12, rings: 10 });
}

// ── Wände und Vorhalle ──────────────────────────────

/** Punkt der Außenwand: `s` in Metern ab vorn rechts, um den runden Rücken bis vorn links. */
const W_SIDE = WALL.z - EAVE.back, W_ARC = Math.PI * WALL.w, W_LEN = 2 * W_SIDE + W_ARC;
function wallAt(s: number): { p: V; n: V } {
  if (s < W_SIDE) return { p: v3(X0 + WALL.w, 0, WALL.z - s), n: v3(1, 0, 0) };
  if (s > W_SIDE + W_ARC) return { p: v3(X0 - WALL.w, 0, EAVE.back + (s - W_SIDE - W_ARC)), n: v3(-1, 0, 0) };
  const a = Math.PI / 2 + ((s - W_SIDE) / W_ARC) * Math.PI, n = v3(Math.sin(a), 0, Math.cos(a));
  return { p: n.clone().multiplyScalar(WALL.w).add(v3(X0, 0, EAVE.back)), n };
}

function buildWalls(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  const post = (x: number, z: number, y1: number, r: number, seed: number) => {
    const plain = hash01(seed + 4) > 0.42;
    t.log(v3(x, 0.02, z), v3(x + (hi ? (hash01(seed) - 0.5) * 0.02 : 0), y1, z), r, r * 0.94, { mat: plain ? m.wood : m.bark, tint: plain ? peeled(seed) : bark(seed), seed, seg: 8, rings: 3, bend: 0.01, ground: true, knots: hash01(seed + 6) > 0.7 ? 1 : 0, caps: [false, false] });
  };
  // Umlaufende Stammwand
  const N = hi ? 86 : 26;
  for (let i = 0; i < N; i++) {
    const { p } = wallAt(((i + 0.5) / N) * W_LEN);
    post(p.x, p.z, underRoof(p.x, p.z) + 0.14, (W_LEN / N) * (hi ? 0.5 : 0.56), 200 + i);
  }
  // Geflochtene Seile um die Wand
  if (hi) for (const y of [0.62, 1.32]) for (const ph of [0, Math.PI]) {
    const pts = range(0, N * 2, N * 2).map((q) => { const { p, n } = wallAt((q / (N * 2)) * W_LEN); return p.addScaledVector(n, Math.sin(((q + 0.5) / 2) * Math.PI + ph) * 0.115).setY(y + (ph ? 0.02 : -0.02)); });
    t.tube(m.rope, pts, 0.019, v3(0, 1, 0), shade(ROPE, y * 9 + ph, 0.1), { sides: 4 });
  }
  // Giebelwand vorn: Stämme bis unters Dach, in der Mitte das Tor
  const F = hi ? 32 : 12;
  for (let i = 0; i < F; i++) {
    const x = X0 - WALL.w + ((i + 0.5) / F) * WALL.w * 2, top = underRoof(x, WALL.z) + 0.12, r = (WALL.w / F) * (hi ? 1 : 1.12), seed = 320 + i;
    if (Math.abs(x - X0) < 0.86) {
      const plain = i % 3 > 0;
      t.log(v3(x, 2.32, WALL.z), v3(x, top, WALL.z), r, r * 0.94, { mat: plain ? m.wood : m.bark, tint: plain ? peeled(seed) : bark(seed), seed, seg: 9, rings: 4, caps: [true, false] });
    } else post(x, WALL.z, top, r, seed);
  }
  if (!hi) b.quad(m.wood, v3(X0 - 0.86, 0, WALL.z - 0.05), v3(X0 + 0.86, 0, WALL.z - 0.05), v3(X0 + 0.86, 2.4, WALL.z - 0.05), v3(X0 - 0.86, 2.4, WALL.z - 0.05), new THREE.Color(0x6b4c34));
  // Torpfosten mit Ockerbändern, Sturz mit Auerochsenschädel und Geweih
  const zf = WALL.z + 0.14, ochre = new THREE.Color(OCHRE), white = new THREE.Color(PAINT_WHITE);
  for (const s of [-1, 1]) t.log(v3(X0 + s * 0.88, -0.02, zf), v3(X0 + s * 0.84, 2.5, zf), 0.135, 0.115, {
    mat: m.wood, tint: peeled(360 + s), seed: 360 + s, seg: 16, rings: 12, ground: true, bend: 0.01, stops: hi ? [0.7, 0.71, 0.92, 0.93, 1.5, 1.51, 1.72, 1.73] : [],
    paint: (y) => ((y > 0.705 && y < 0.925) || (y > 1.505 && y < 1.725) ? ochre : y > 0.925 && y < 1.505 ? white : null),
  });
  if (hi) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stroke(t, range(-0.9, 0.9, 8).map((a) => v3(X0 + s * 0.865 + Math.sin(a) * 0.132, 1.05 + i * 0.15 + Math.abs(Math.sin(a * 3.4)) * 0.08, zf + Math.cos(a) * 0.132)), (p) => v3(p.x - X0 - s * 0.865, 0, p.z - zf).normalize(), 0.03, EARTH);
  t.log(v3(X0 - 1.3, 2.36, zf + 0.2), v3(X0 + 1.3, 2.4, zf + 0.2), 0.12, 0.11, { tint: bark(365), seed: 365, seg: 14, rings: 9, knots: 3 });
  for (const s of [-1, 1]) t.square(v3(X0 + s * 0.85, 2.37, zf + 0.1), v3(0, 1, 0), 0.118, v3(1, 0, 0), 0.115, v3(0, 0, 1), 368 + s, 5, 0.02);
  b.within(frame(v3(X0, 2.78, zf + 0.24), 0, 0.08), () => { skull(t, 1.7); });
  b.within(frame(v3(X0, 2.96, zf + 0.12), 0, 0.12), () => antlers(t, 0.8));

  // Sockel aus Feldsteinen
  const S = hi ? 46 : 20;
  for (let i = 0; i < S; i++) {
    const { p, n } = wallAt(((i + 0.5) / S) * W_LEN), r = 0.17 + hash01(i + 380) * 0.07;
    b.within(frame(p.addScaledVector(n, 0.19).setY(r * 0.45), Math.atan2(n.x, n.z)), () => t.pebble(v3(0, 0, 0), r * (hi ? 1.1 : 1.6), r * 0.85, r * 0.8, 380 + i));
  }
  for (const s of [-1, 1]) for (let i = 0; i < (hi ? 7 : 3); i++) {
    const r = 0.15 + hash01(i + 440) * 0.05;
    t.pebble(v3(X0 + s * (1.15 + i * (hi ? 0.24 : 0.56)), r * 0.45, WALL.z + 0.2), r * (hi ? 1 : 1.6), r * 0.8, r * 0.8, 440 + i + s * 9);
  }
}

/** Zurückgeraffte Fellvorhänge und der Blick in den Ratssaal. */
function buildInside(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  if (!hi) return;
  for (const s of [-1, 1]) b.grid(m.hide, range(0, 1, 30), range(0, 1, 12), (q, v) => {
    const y = lerp(0.06, 2.28, v), w = 0.24 + 0.42 * Math.pow(Math.abs(v - 0.42) / 0.58, 1.6), x = X0 + s * (0.8 - q * w);
    return { p: v3(x, y, WALL.z + 0.02 + 0.05 * Math.sin(q * 22)), uv: [q * 0.9, v * 2], c: new THREE.Color(0xdba468).lerp(new THREE.Color(0xf5deb6), q * 0.6), s: 0.82 + 0.18 * Math.sin(q * 22) };
  }, { flip: s > 0 });
  for (const s of [-1, 1]) t.tube(m.rope, range(0, 1, 8).map((q) => v3(X0 + s * (0.84 - q * 0.36), 0.98 + Math.sin(q * 3) * 0.02, WALL.z + 0.11)), 0.018, v3(0, 1, 0), shade(ROPE, s + 3));
  // Boden, Mittelpfosten, Glut und Felle
  b.grid(m.stone, [-1, 1], range(0, 1, 8), (x, k) => ({ p: v3(X0 + x * (WALL.w - 0.1), 0.04, lerp(WALL.z + 0.1, EAVE.back - 1.9, k)), uv: [x * 2.4, k * 5], c: new THREE.Color(0xd9b586) }), { flip: false });
  for (const s of [-1, 1]) for (const z of [-1.1, -2.7]) t.log(v3(X0 + s * 1.15, 0, z), v3(X0 + s * 1.15, 3.2, z), 0.12, 0.1, { mat: m.wood, tint: peeled(470 + s + z), seed: 470 + s + z * 3, seg: 12, rings: 8, stops: [1.2, 1.21, 1.5, 1.51], paint: (y) => (y > 1.205 && y < 1.505 ? new THREE.Color(OCHRE) : null) });
  b.within(frame(v3(X0, 0.04, -1.6)), () => fireplace(t, v3(0, 0, 0), 0.5, 480, 50));
  for (const [x, z, r, c, i] of [[-1.95, -0.7, 0.2, [0xc0713c, 0xf3dcb6, 0x7e4526], 1], [1.95, -1.3, -0.3, [0xb98a5e, 0xf0e0c0, 0x7a5236], 2], [-1.75, -2.5, 0.6, [0xcdb596, 0xf4ead4, 0x9a7c5c], 3]] as const) b.within(frame(v3(X0 + x, 0.09, z), r, -Math.PI / 2), () => hide(t, 0.95, 0.85, [...c], i, { hairs: 900, ties: false }));
}

function buildPorch(t: UrzeitBuilder) {
  const { b, m, hi } = t, ochre = new THREE.Color(OCHRE), white = new THREE.Color(PAINT_WHITE), earth = new THREE.Color(EARTH);
  const beamY = 2.02;
  const xs = [-2.62, -1.12, 1.12, 2.62];
  xs.forEach((x, i) => {
    const outer = i === 0 || i === 3, top = outer ? beamY - 0.12 : underRoof(X0 + x, PORCH_Z) + 0.1, seed = 500 + i * 7, r = outer ? 0.14 : 0.165;
    t.log(v3(X0 + x, -0.02, PORCH_Z), v3(X0 + x, top, PORCH_Z), r, r * 0.86, {
      mat: m.wood, tint: peeled(seed), seed, seg: 18, rings: 14, bend: 0.012, ground: true, knots: 1, stops: hi ? [0.5, 0.51, 0.62, 0.63, 1.12, 1.13, 1.24, 1.25, 1.66, 1.67] : [],
      paint: (y) => (y > 0.505 && y < 0.625 ? ochre : y > 0.625 && y < 1.125 ? white : y > 1.125 && y < 1.245 ? ochre : y > 1.245 && y < 1.665 && !outer ? earth : null),
    });
    if (hi) {
      // Rauten auf dem weißen Feld
      const R = r * 0.97 + 0.006;
      for (let j = 0; j < 7; j++) { const a0 = (j / 7) * TAU; for (const f of [-1, 1]) stroke(t, range(0, 1, 5).map((k) => pol(a0 + (k * TAU) / 7, R, 0.875 + f * 0.17 * Math.sin(k * Math.PI)).add(v3(X0 + x, 0, PORCH_Z))), (p) => v3(p.x - X0 - x, 0, p.z - PORCH_Z).normalize(), 0.026, OCHRE); }
      for (let j = 0; j < 9; j++) t.pebble(v3(X0 + x + Math.sin(j * 0.7) * 0.22, 0.06, PORCH_Z + Math.cos(j * 0.7) * 0.22), 0.11, 0.085, 0.09, seed + j);
    } else t.pebble(v3(X0 + x, 0.06, PORCH_Z), 0.3, 0.12, 0.3, seed);
  });
  // Querbalken der Vorhalle und Längsbalken zur Wand
  t.log(v3(X0 - 3.12, beamY, PORCH_Z + 0.02), v3(X0 + 3.12, beamY, PORCH_Z + 0.02), 0.11, 0.1, { tint: bark(540), seed: 540, seg: 14, rings: 16, knots: 4, bend: 0.03 });
  for (const x of xs) t.square(v3(X0 + x, beamY - 0.02, PORCH_Z + 0.0), v3(0, 1, 0), 0.14, v3(1, 0, 0), 0.115, v3(0, 0, 1), 545 + x, 4, 0.02);
  for (const s of [-1, 1]) t.log(v3(X0 + s * 2.62, beamY - 0.2, WALL.z), v3(X0 + s * 2.62, beamY - 0.18, PORCH_Z + 0.3), 0.08, 0.075, { mat: m.wood, tint: peeled(550 + s), seed: 550 + s, seg: 11 });
  t.log(v3(X0 - 1.35, 3.32, PORCH_Z + 0.12), v3(X0 + 1.35, 3.32, PORCH_Z + 0.12), 0.07, 0.065, { mat: m.wood, tint: peeled(553), seed: 553, seg: 11, knots: 1 });
  for (const s of [-1, 1]) t.square(v3(X0 + s * 1.12, 3.32, PORCH_Z + 0.1), v3(0, 1, 0), 0.14, v3(1, 0, 0), 0.07, v3(0, 0, 1), 556 + s, 3, 0.018);
  // Sonnenscheibe aus Leder im Giebel: Zeichen des Stammes
  b.within(frame(v3(X0, 3.86, PORCH_Z + 0.18)), () => {
    const R = 0.44;
    t.log(v3(0, -0.62, -0.05), v3(0, 0.62, -0.05), 0.04, 0.036, { mat: m.wood, tint: peeled(560), seed: 560, seg: 9 });
    b.grid(m.hide, range(0, TAU, hi ? 40 : 10), hi ? range(0.001, 1, 5) : [0.001, 1], (a, k) => ({ p: v3(Math.sin(a) * R * k, Math.cos(a) * R * k, 0.05 * (1 - k * k)), uv: [Math.sin(a) * k * 0.5, Math.cos(a) * k * 0.5], c: new THREE.Color(0xf6e2ba).lerp(new THREE.Color(0xdba66a), smoothstep(k, 0.75, 1) * 0.7) }), { closed: true, flip: true });
    if (!hi) { b.within(frame(v3(0, 0, 0.06)), () => b.grid(m.wood, range(0, TAU, 8), [0.001, 1], (a, k) => ({ p: v3(Math.sin(a) * 0.2 * k, Math.cos(a) * 0.2 * k, 0), uv: [0, 0], c: ochre }), { closed: true, flip: true })); return; }
    t.tube(m.wood, range(0, 31, 31).map((i) => v3(Math.sin((i / 32) * TAU) * (R + 0.04), Math.cos((i / 32) * TAU) * (R + 0.04), 0)), 0.026, v3(0, 0, 1), peeled(561), { closed: true, sides: 8, vScale: 1.1 });
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, a1 = a + 0.1; t.tube(m.rope, [v3(Math.sin(a) * R * 0.94, Math.cos(a) * R * 0.94, 0.025), v3(Math.sin(a1) * (R + 0.07), Math.cos(a1) * (R + 0.07), 0.02)], 0.008, v3(0, 0, 1), shade(ROPE, i)); }
    paint(t, 'sun', 0.78, (x, y) => v3(x, y, 0.058 * (1 - Math.pow(Math.hypot(x, y) / R, 2)) + 0.006), () => v3(0, 0, 1));
  });
  if (!hi) return;
  // Federn und Knochen am Querbalken
  for (let i = 0; i < 13; i++) {
    const x = X0 - 2.3 + i * 0.383;
    if (xs.some((q) => Math.abs(q + X0 - x) < 0.16)) continue;
    const p = v3(x, beamY - 0.1, PORCH_Z + 0.1), len = 0.14 + hash01(i + 570) * 0.16;
    t.tube(m.rope, [p, p.clone().add(v3(0, -len, 0))], 0.007, v3(1, 0, 0), shade(ROPE, i));
    b.blob(m.stone, p.clone().add(v3(0, -len, 0)), 0.024, 0.024, 0.024, shade([OCHRE, BONE, 0x7f9a86][i % 3], i, 0.06), i, 1, 0.04, 10, 7);
    for (let k = 0; k < 3; k++) { const d = v3((k - 1) * 0.28, -1, 0.05).normalize(); t.blade(m.plant, p.clone().add(v3(0, -len - 0.02, 0)).addScaledVector(d, 0.24), d.clone().negate(), 0.24, 0.045, v3(0, 0.1, 1), new THREE.Color([0xf6eedc, OCHRE, 0x5a5058][(i + k) % 3]), 1.05, 0.85); }
  }
}

// ── Ratsplatz ───────────────────────────────────────

/** Geschnitzter Ahnenpfahl: Bär unten, Eule darüber, oben ein Vogel mit ausgebreiteten Flügeln. */
export function buildTotem(t: UrzeitBuilder, at: V, ry: number) {
  const { b, m, hi } = t, ochre = new THREE.Color(OCHRE), white = new THREE.Color(PAINT_WHITE), earth = new THREE.Color(EARTH), teal = new THREE.Color(0x6f9a8c), H = 3.35;
  /** Mandelauge unter kräftiger Braue. */
  const eye = (x: number, y: number, z: number, r: number, brow: THREE.Color) => {
    const sd = Math.sign(x);
    b.within(frame(v3(x, y, z), sd * 0.35, 0, sd * 0.14), () => { b.blob(m.wood, v3(0, 0, 0), r * 1.25, r * 0.72, r * 0.4, white, 1, 1, 0, 14, 7); b.blob(m.wood, v3(-sd * r * 0.12, 0, r * 0.26), r * 0.5, r * 0.56, r * 0.25, new THREE.Color(0x2e211a), 1, 1, 0, 12, 6); });
    b.beam(m.wood, v3(x - sd * r * 1.3, y + r * 0.85, z + r * 0.5), v3(x + sd * r * 1.7, y + r * 1.4, z - r * 0.35), r * 0.75, r * 0.6, brow, { bevel: 0.25, w1: r * 0.4, h1: r * 0.35 });
  };
  b.within(frame(at, ry), () => {
    t.log(v3(0, -0.05, 0), v3(0, H, 0), 0.27, 0.2, {
      mat: m.wood, tint: peeled(600), seed: 600, seg: 24, rings: 20, bend: 0.01, ground: true, stops: hi ? [0.34, 0.35, 0.46, 0.47, 1.32, 1.33, 1.44, 1.45, 2.3, 2.31, 2.42, 2.43] : [],
      paint: (y) => ([[0.345, 0.465, ochre], [1.325, 1.445, white], [2.305, 2.425, ochre]] as const).find(([a, c]) => y > a && y < c)?.[2] ?? null,
    });
    // Bär
    b.blob(m.wood, v3(0, 0.98, 0.2), 0.235, 0.25, 0.17, shade(0xb9783e, 1), 5, 0.9, 0.01, 20, 12);
    b.blob(m.wood, v3(0, 0.88, 0.36), 0.125, 0.095, 0.13, shade(0xd9a367, 2), 6, 0.9, 0.01, 16, 10);
    b.blob(m.wood, v3(0, 0.93, 0.475), 0.05, 0.036, 0.03, earth, 7, 1, 0, 12, 7);
    for (const s of [-1, 1]) { b.blob(m.wood, v3(s * 0.19, 1.2, 0.13), 0.075, 0.08, 0.045, shade(0xb9783e, 3), 8, 1, 0, 12, 7); eye(s * 0.1, 1.06, 0.35, 0.04, shade(0x8a5228, 5)); }
    if (hi) for (const s of [-1, 1]) { stroke(t, range(0, 1, 5).map((k) => v3(s * k * 0.09, 0.835 - k * 0.012, 0.482 - k * 0.055)), () => v3(0, 0, 1), 0.02, EARTH); for (let i = 0; i < 4; i++) b.beam(m.stone, v3(s * (0.1 + i * 0.035), 0.62, 0.262 - i * 0.012), v3(s * (0.1 + i * 0.037), 0.52, 0.285 - i * 0.012), 0.022, 0.022, new THREE.Color(BONE), { w1: 0.006, h1: 0.006 }); b.blob(m.wood, v3(s * 0.15, 0.66, 0.22), 0.085, 0.07, 0.06, shade(0xb9783e, 4), 9, 1, 0.01, 12, 8); }
    // Eule
    for (const s of [-1, 1]) {
      b.within(frame(v3(s * 0.105, 1.96, 0.215), s * 0.2, 0), () => b.lathe(m.wood, [[0.001, 0.02], [0.105, 0.012], [0.115, -0.02]], hi ? 22 : 7, () => white));
      b.blob(m.wood, v3(s * 0.105, 1.96, 0.2), 0.125, 0.13, 0.055, white, 10, 1, 0, 18, 8);
      eye(s * 0.1, 1.95, 0.262, 0.062, earth);
      b.beam(m.wood, v3(s * 0.1, 2.08, 0.16), v3(s * 0.2, 2.28, 0.13), 0.09, 0.06, earth, { w1: 0.012, h1: 0.012 });
      if (hi) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const a = s * (0.35 + i * 0.33 + (j % 2) * 0.16), y = 1.76 - j * 0.085, r = 0.243; stroke(t, range(-1, 1, 6).map((k) => pol(a + k * 0.14, r, y - 0.05 * (1 - k * k))), (p) => v3(p.x, 0, p.z).normalize(), 0.022, j % 2 ? OCHRE : EARTH); }
    }
    b.beam(m.wood, v3(0, 1.95, 0.24), v3(0, 1.84, 0.345), 0.075, 0.07, new THREE.Color(0xeab04a), { w1: 0.01, h1: 0.01 });
    // Vogel mit Flügeln
    b.blob(m.wood, v3(0, 2.8, 0.13), 0.2, 0.22, 0.18, white, 11, 0.95, 0.01, 18, 11);
    t.tube(m.wood, range(0, 1, hi ? 9 : 3).map((k) => v3(0, 2.84 - 0.03 * k - 0.24 * k * k * k, 0.25 + 0.27 * Math.sin(k * 1.9))), (k) => 0.085 * Math.pow(1 - k * 0.96, 0.7), v3(1, 0, 0), new THREE.Color(0xeab04a), { sides: hi ? 12 : 5, vScale: 1 });
    for (const s of [-1, 1]) {
      eye(s * 0.095, 2.9, 0.272, 0.042, earth);
      for (let i = 0; i < 6; i++) b.beam(m.wood, v3(s * 0.12, 2.86 - i * 0.075, -0.02 - i * 0.004), v3(s * (0.98 - i * 0.09), 3.12 - i * 0.165, -0.06 + (i % 2) * 0.012), 0.03, 0.1, i % 3 === 0 ? ochre : i % 3 === 1 ? white : teal, { w1: 0.024, h1: 0.115, bevel: 0.15 });
    }
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.28; b.beam(m.wood, v3(Math.sin(a) * 0.1, H - 0.03, 0), v3(Math.sin(a) * 0.42, H + 0.12 + Math.cos(a) * 0.3, -0.03), 0.07, 0.03, i % 2 ? white : ochre, { up: v3(0, 0, 1), w1: 0.045 }); }
    for (let i = 0; i < (hi ? 12 : 4); i++) t.pebble(pol((i / (hi ? 12 : 4)) * TAU, 0.38, 0.07), 0.16, 0.11, 0.13, 610 + i);
  });
}

/** Bemalter Findling mit Jagdszene. */
export function buildMenhir(t: UrzeitBuilder, at: V, ry: number) {
  const { b, m, hi } = t, H = 2.15;
  const surf = (a: number, k: number, lift = 0) => {
    const w = 0.68 * Math.pow(1 - Math.pow(Math.max(0, k), 3.4), 0.5) * (1 - 0.2 * k), n = soft(a * 1.6 + 5, k * 4 + 3, 181) - 0.5, seam = Math.sin(a / 2) ** 2;
    const r = 1 + n * 0.16 * seam, sx = Math.sin(a), cz = Math.cos(a), sq = Math.pow(Math.pow(Math.abs(sx), 2.8) + Math.pow(Math.abs(cz), 2.8), -1 / 2.8);
    return v3(sx * sq * (w * r + lift) + 0.08 * k, k * H, cz * sq * (w * 0.52 * r + lift) - 0.1 * k);
  };
  b.within(frame(at, ry), () => {
    b.grid(m.stone, range(-Math.PI, Math.PI, hi ? 44 : 10), hi ? range(0, 1, 24).map((k) => 1 - (1 - k) ** 1.5) : [0, 0.45, 0.8, 1], (a, k) => {
      const p = surf(a, k), n = soft(a * 4 + 9, k * 9, 182);
      return { p, uv: [a * 0.5, k * 1.8], c: new THREE.Color(0xd9c8aa).lerp(new THREE.Color(0xb7a88e), n * 0.8).lerp(new THREE.Color(0x9fae6a), (1 - smoothstep(k, 0.02, 0.22)) * 0.3 * n), s: 0.8 + 0.2 * smoothstep(k, 0, 0.18) };
    }, { closed: true });
    const on = (motif: 'stag' | 'hunter' | 'aurochs' | 'hand' | 'sun' | 'spiral', x0: number, y0: number, size: number, color = OCHRE) => paint(t, motif, size, (x, y) => {
      const k = clamp((y0 + y) / H, 0.02, 0.97), X = x0 + x;
      let lo = -1.3, hiA = 1.3;
      for (let i = 0; i < 14; i++) { const c = (lo + hiA) / 2; if (surf(c, k).x < X) lo = c; else hiA = c; }
      return surf(lo, k, 0.008);
    }, () => v3(0, 0.06, 1), color);
    on('stag', -0.03, 1.3, 0.62);
    on('hunter', -0.42, 0.98, 0.4, EARTH);
    on('aurochs', 0.14, 0.66, 0.62);
    on('hand', -0.4, 0.5, 0.3);
    on('sun', 0.1, 1.88, 0.24, 0xe0952c);
    for (let i = 0; i < (hi ? 11 : 4); i++) { const s = 0.15 + hash01(i + 620) * 0.09, a = (i / (hi ? 11 : 4)) * TAU; t.pebble(v3(Math.sin(a) * 0.84, s * 0.4, Math.cos(a) * 0.55), s * 1.1, s * 0.75, s, 620 + i); }
  });
}

/** Ältestensitz: Lehnstuhl aus Stämmen mit hohem Rücken, Fell und Geweih; blickt auf das Feuer. */
export function buildThrone(t: UrzeitBuilder, at: V, ry: number) {
  const { b, m } = t;
  b.within(frame(at, ry), () => {
    for (const s of [-1, 1]) {
      t.log(v3(s * 0.4, 0, -0.26), v3(s * 0.5, 1.5, -0.44), 0.07, 0.055, { tint: bark(640 + s), seed: 640 + s, seg: 11, rings: 7, point: 0.16, knots: 2 });
      t.log(v3(s * 0.4, 0, 0.26), v3(s * 0.41, 0.74, 0.27), 0.062, 0.055, { mat: m.wood, tint: peeled(642 + s), seed: 642 + s, seg: 11 });
      t.log(v3(s * 0.45, 0.72, -0.38), v3(s * 0.42, 0.75, 0.38), 0.045, 0.042, { mat: m.wood, tint: peeled(645 + s), seed: 645 + s, seg: 10 });
      t.coil(v3(s * 0.415, 0.69, 0.27), v3(0, 1, 0), 0.058, 4, 0.014, 648 + s);
    }
    for (let i = 0; i < 5; i++) t.log(v3(-0.5, 0.44, -0.24 + i * 0.125), v3(0.5, 0.44, -0.24 + i * 0.125), 0.058, 0.056, { mat: m.wood, tint: peeled(650 + i), seed: 650 + i, seg: 9 });
    for (let i = 0; i < 6; i++) { const x = -0.32 + i * 0.128; t.log(v3(x, 0.42, -0.34), v3(x * 1.2, 1.36 + 0.1 * Math.cos(x * 4), -0.46), 0.05, 0.045, { mat: i % 2 ? m.wood : m.bark, tint: i % 2 ? peeled(656 + i) : bark(656 + i), seed: 656 + i, seg: 9, point: 0.1 }); }
    // Fell fällt von der Lehne über den Sitz nach vorn
    const c: Array<[number, number, number]> = [[0xc98349, 0xf7e7c9, 0x8c5530]];
    const lay = (_x: number, y: number) => {
      const s = -y + 0.55, seat0 = 0.72, front = 1.24;
      const [py, pz, ang] = s < seat0 ? [1.24 - s, -0.375 + (s / seat0) * 0.09, 0.12] : s < front ? [0.52, -0.285 + (s - seat0), -Math.PI / 2] : [0.52 - (s - front), 0.25 + 0.03, 0];
      return new THREE.Matrix4().makeRotationX(ang).setPosition(v3(_x, py, pz));
    };
    b.within(frame(v3(0, 0, 0)), () => hide(t, 0.52, 0.95, c[0], 7, { hairs: 2800, warp: lay, ties: false }));
    b.within(frame(v3(0, 1.4, -0.46)), () => antlers(t, 0.7));
  });
}

function buildPlaza(t: UrzeitBuilder) {
  const { b, m, hi } = t, C = COUNCIL;
  yard(t, 6.92, rim, (x, z, c) => {
    const r = Math.hypot(x - C.x, z - C.z), house = Math.max(Math.abs(x - X0) - WALL.w, z - WALL.z, -z - 5.5);
    c.lerp(new THREE.Color(0xe9d3a7), 0.5 * smoothstep(2.6, 1.5, r) + 0.45 * Math.exp(-Math.pow((x - 1.6 + z * 0.1) / 0.6, 2)) * smoothstep(z, 1, 2.2));
    c.lerp(new THREE.Color(0xb9aa98), 0.7 * Math.exp(-Math.pow((r - 0.55) / 0.45, 2)));
    return 0.8 + 0.2 * smoothstep(house, 0, 0.8);
  });
  fireplace(t, C, 0.58, 700, 100);
  const around = (a: number, r: number) => pol(a, r, 0).add(C);
  // Sechs Sitzstämme und der Ältestensitz; vorn und zum Tor hin bleibt es offen
  const seats: Array<[number, [number, number, number] | undefined]> = [[0.72, undefined], [1.5, [0xb7a590, 0xe9dcc4, 0x84705e]], [2.28, undefined], [-0.72, [0xc78552, 0xf5e3c4, 0x8f5732]], [-1.5, undefined], [-2.28, [0xcdb596, 0xf4ead4, 0x9a7c5c]]];
  seats.forEach(([a, pelt], i) => seat(t, around(a, RING_R), a, 1.05, 0.18, 720 + i * 9, pelt));
  buildThrone(t, around(Math.PI, RING_R + 0.1), 0);
  buildTotem(t, v3(4.35, 0, 2.75), -0.35);
  buildMenhir(t, v3(-4.35, 0, 2.7), 0.5);

  // Vorhalle: große Trommel, Körbe, Speere; an den Seiten Vorräte
  drum(t, v3(X0 - 1.95, 0.01, 1.0), 0.36, 0.72, 760);
  drum(t, v3(X0 - 1.35, 0.01, 1.22), 0.21, 0.46, 763);
  const full = (x: number, z: number, R: number, h: number, seed: number, tones: number[], size?: number) => b.within(frame(v3(x, 0.01, z), seed), () => { basket(t, R, h, seed, false); basketFill(t, R, h, seed, tones, size); });
  full(X0 + 1.75, 1.0, 0.27, 0.36, 770, [0xa8682f, 0xc4853f, 0x8a5226], 0.03);
  full(X0 + 2.25, 1.2, 0.22, 0.28, 773, [0xc22f3c, 0xa82448, 0xdb4c46]);
  pouch(t, v3(X0 + 1.45, 0.01, 1.32), 0.42, 776);
  firewood(t, v3(4.15, 0.01, -0.6), Math.PI / 2, 10, 5, 0.75, 780);
  firewood(t, v3(4.3, 0.01, -2.3), Math.PI / 2 + 0.12, 7, 4, 0.7, 880);
  for (let i = 0; i < 5; i++) spear(t, v3(-3.35 - i * 0.05, 0.01, 0.1 - i * 0.24), v3(-2.86, 1.62 + hash01(i) * 0.12, 0.05 - i * 0.22), 790 + i, i % 2 === 0);

  // Fellgestell links hinten
  b.within(frame(v3(-4.45, 0, -0.75), -1.15), () => {
    const W = 0.95, H = 1.75;
    for (const s of [-1, 1]) { t.log(v3(s * W, -0.05, 0), v3(s * W, H, 0), 0.045, 0.036, { mat: m.wood, tint: peeled(800 + s), seed: 800 + s, seg: 10, knots: 1 }); t.log(v3(s * W, -0.05, -0.7), v3(s * W, H * 0.88, -0.02), 0.034, 0.03, { tint: bark(803 + s), seed: 803 + s, seg: 8 }); }
    for (const [i, y] of [0.24, H - 0.13].entries()) { t.log(v3(-W - 0.2, y, 0.07), v3(W + 0.2, y, 0.07), 0.034, 0.03, { mat: m.wood, tint: peeled(806 + i), seed: 806 + i, seg: 9 }); for (const s of [-1, 1]) t.square(v3(s * W, y, 0.04), v3(0, 1, 0), 0.04, v3(1, 0, 0), 0.033, v3(0, 0, 1), 810 + s + i * 4, 3, 0.012); }
    b.within(frame(v3(0, H * 0.5, 0.03)), () => hide(t, 0.8, 0.76, [0xb08a64, 0xf2e4c8, 0x6f4c34], 9, { hairs: 3400 }));
    if (hi) for (const a of [0.85, -0.85, 2.25, -2.25]) t.tube(m.rope, [v3(Math.sin(a) * 0.86, H * 0.5 + Math.cos(a) * 0.84, 0.04), v3(Math.sign(Math.sin(a)) * W, H * 0.5 + Math.sign(Math.cos(a)) * 0.68, 0.03)], 0.01, v3(0, 0, 1), shade(ROPE, a * 9));
  });
  // Findlinge fassen den Platz ein
  for (let i = 0; i < 15; i++) {
    const a = 1.35 + (i / 14) * (TAU - 2.7), r = rim(a) - 0.28, s = 0.2 + hash01(i + 830) * 0.16;
    b.within(frame(pol(a, r, s * 0.4), a), () => t.pebble(v3(0, 0, 0), s * 1.3, s * 0.85, s, 830 + i));
  }
  if (!hi) return;
  // Trinkschalen am Ratskreis und Trommelschlägel
  for (const a of [0.98, 1.72, -0.5, -1.72, -2.05]) b.within(frame(around(a, RING_R - 0.36).setY(0.02)), () => {
    b.lathe(m.wood, [[0.001, 0.004], [0.045, 0], [0.078, 0.035], [0.088, 0.07], [0.078, 0.07], [0.066, 0.036], [0.001, 0.022]], 18, (q) => shade(0xd29a5c, Math.floor(q * 3 + a * 9), 0.08));
    b.lathe(m.wood, [[0.074, 0.056], [0.001, 0.057]], 14, () => new THREE.Color(0xa8482c));
  });
  const dr = v3(X0 - 1.95, 0.775, 1.0);
  for (const s of [-1, 1]) { t.log(dr.clone().add(v3(-0.2, 0, s * 0.07)), dr.clone().add(v3(0.28, 0, s * 0.15)), 0.014, 0.012, { mat: m.wood, tint: peeled(815 + s), seed: 815 + s, seg: 7 }); b.blob(m.hide, dr.clone().add(v3(-0.22, 0.005, s * 0.07)), 0.045, 0.04, 0.04, shade(0xc98a58, s), 4, 1, 0.05, 10, 7); }
  for (let i = 0; i < 9; i++) t.pebble(v3(3.35 + (hash01(i) - 0.5) * 0.7, 0.03, 4.2 + (hash01(i + 5) - 0.5) * 0.5), 0.05 + hash01(i) * 0.04, 0.045, 0.05, 850 + i);
}

/** Eine Fassung des Rathauses, Ursprung = Platzmitte am Boden. */
export function rathausModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far);
  buildPlaza(t);
  for (const part of [buildWalls, buildPorch, buildInside, buildRoof]) part(t);
  dressYard(t, 6.9, rim, 130, 160, (x, z) => {
    const inHouse = z < 2.1 && z > EAVE.back && Math.abs(x - X0) < WALL.w + 0.35 || Math.hypot(x - X0, z - EAVE.back) < WALL.w + 0.35;
    return !inHouse && Math.hypot(x - COUNCIL.x, z - COUNCIL.z) > 2.1 && !(Math.abs(x - 1.6) < 0.7 && z > 1) && !(x > 3.6 && x < 4.8 && z < 0.3 && z > -3);
  });
  return t.b.build([m.soil, m.ember]);
}

/** Rathaus fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle; dazu Ratsfeuer, Rauch und Licht aus dem Saal. */
export function buildRathaus(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'rathaus-1', (far) => rathausModel(kit, far), 70);
  live(model);
  g.add(model);
  fireEffects(g, daylight, anims, COUNCIL, 0.58, 31, { intensity: 12, range: 11 });
  addSoftSmoke(g, daylight, anims, v3(X0, ridgeY(-1.6) + 0.25, -1.6), { opacity: 0.22, size: 0.9, height: 2.4 });
  const glow = daylight.nightGlow;
  if (glow > 0.12) {
    // Warmer Schein im Tor: leuchtendes Feld hinter den Vorhängen, dazu ein Licht in der Halle
    const m = urzeitMaterials(kit, false), b = new PartBin();
    b.grid(m.flame, range(-0.8, 0.8, 8), range(0.05, 2.25, 10), (x, y) => ({ p: v3(X0 + x, y, WALL.z - 0.35), uv: [0, 0], c: new THREE.Color(0xff9a3c), a: 0.42 * glow * Math.exp(-Math.pow(x / 0.75, 2) - Math.pow((y - 0.7) / 1.1, 2)) }));
    const halo = b.build([m.flame]), light = new THREE.PointLight(0xff9438, 10 * glow, 9, 1.6);
    live(halo);
    light.position.set(X0, 1.5, 0.95);
    g.add(halo, light);
    anims.push((t) => { light.intensity = 10 * glow * (0.9 + 0.07 * Math.sin(t * 6.3) + 0.04 * Math.sin(t * 15.1)); });
  }
  return g;
}
