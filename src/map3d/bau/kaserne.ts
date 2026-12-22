// Kaserne (Epoche 1, k_barracks): Langhaus der Krieger. Stammwände mit einer Reihe bemalter Schilde, darüber ein rundes Dach
// aus schweren Häuten und Fellen, auf dem First gekreuzte Spieße, vor dem Eingang ein Bogen aus Mammutstoßzähnen.
// Rückwärtig umschließt ein angespitzter Pfahlzaun den Hof; vorn liegen Kampfring, Strohpuppen, Waffengestell und Feuer.
// Alles in Metern (Platz 7 m Radius), Eingang zeigt nach +Z. Feuer, Rauch, Fackeln und Banner bewegen sich.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { addSoftSmoke } from './effekte';
import { hash01, type BauKit } from './kit';
import {
  banner, club, EARTH, flicker, PAINT_WHITE, pelt, shield, stakes, strawMan, torch, torchFlames, tuskArch, weaponRack, type BannerStyle,
} from './krieger';
import { frame, PartBin, pol, range, shade, soft, TAU, v3, type V } from './teile';
import {
  bark, dressYard, drum, fireEffects, fireplace, firewood, OCHRE, paint, peeled, pouch, ROPE, seat, skull, UrzeitBuilder, urzeitMaterials, yard, type MOTIFS,
} from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const HOUSE = { z: -2.75, half: 2.75, eave: 2.2, y: 1.86, rise: 1.95 };
const WALL = 1.84;
const DOOR = 0.68;
const FRONT = HOUSE.z + WALL; // Außenseite der Vorderwand
const RING = v3(0, 0, 3.0);
const RING_R = 1.72;
const FIRE = v3(3.75, 0, 3.0);
const FENCE = { r: 6.62, a: 0.98 };
const TORCHES = [v3(-1.95, 0, 0.35), v3(1.95, 0, 0.35)];
const rim = (a: number) => 6.72 + 0.1 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 211) - 0.5) * 0.5;

/** Umriss mit runden Enden: `u` 0…1 ab Mitte der Vorderseite nach rechts herum; liefert Punkt auf der Hausachse und Richtung nach außen. */
function outline(u: number, r: number): { c: V; n: V } {
  const S = HOUSE.half, arc = Math.PI * r, len = 4 * S + 2 * arc;
  let s = (((u % 1) + 1) % 1) * len;
  if (s < S) return { c: v3(s, 0, HOUSE.z), n: v3(0, 0, 1) };
  if ((s -= S) < arc) return { c: v3(S, 0, HOUSE.z), n: pol(s / r, 1, 0) };
  if ((s -= arc) < 2 * S) return { c: v3(S - s, 0, HOUSE.z), n: v3(0, 0, -1) };
  if ((s -= 2 * S) < arc) return { c: v3(-S, 0, HOUSE.z), n: pol(Math.PI + s / r, 1, 0) };
  return { c: v3(-S + s - arc, 0, HOUSE.z), n: v3(0, 0, 1) };
}
const LEN = 4 * HOUSE.half + TAU * HOUSE.eave;
/** Dachhaut: `k` 0 = Traufe … 1 = First, `lift` nach außen. */
function roof(u: number, k: number, lift = 0): V {
  const { c, n } = outline(u, HOUSE.eave), f = (k * Math.PI) / 2, cs = Math.cos(f), sn = Math.sin(f);
  return c.addScaledVector(n, cs * (HOUSE.eave + lift)).setY(HOUSE.y + sn * (HOUSE.rise + lift) - (k < 0 ? -k * 1.4 : 0));
}
const roofNormal = (u: number, k: number) => { const { n } = outline(u, HOUSE.eave), f = (clamp(k, 0, 1) * Math.PI) / 2; return n.multiplyScalar(Math.cos(f)).add(v3(0, Math.sin(f) * 1.1, 0)).normalize(); };

const TAN = [0xf0c690, 0xe2ae74, 0xf8deb4, 0xd59c64, 0xeabb84];
const FURS: Array<[number, number]> = [[0xb5703e, 0xf5e6c8], [0xa88a68, 0xeee0c4], [0xc98850, 0xf8ecd2]];

function buildRoof(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  const rows = [{ k0: -0.03, k1: 0.36, n: 14, off: 0 }, { k0: 0.3, k1: 0.69, n: 12, off: 0.4 }, { k0: 0.62, k1: 1, n: 9, off: 0.15 }];
  if (!hi) {
    b.grid(m.hide, range(0, 1, 28), range(-0.03, 1, 5), (u, k) => ({ p: roof(u, k, 0.03), uv: [u * 20, k * 3], c: shade(TAN[Math.floor(u * 14 + Math.floor(k * 3) * 1.7) % 5], Math.floor(u * 14) + Math.floor(k * 3) * 9, 0.06) }), { closed: true });
    b.grid(m.hide, range(0, 1, 16), [-0.03, 0.3], (u, k) => ({ p: roof(u, k, -0.05), uv: [u * 20, k * 3], c: new THREE.Color(0xa87f56) }), { flip: true });
  } else {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.n; i++) {
        const seed = 1100 + j * 60 + i * 7, fur = j === 1 ? i === 3 || i === 8 : (i + j * 2) % 4 === 1, u0 = (i + row.off + (hash01(seed) - 0.5) * 0.2) / row.n, u1 = (i + 1 + row.off + (hash01(i === row.n - 1 ? 1100 + j * 60 : seed + 7) - 0.5) * 0.2) / row.n;
        const base = new THREE.Color(TAN[Math.floor(hash01(seed + 3) * 5)]), rust = new THREE.Color(0xb27440), pale = new THREE.Color(0xfcefd2), [f0, f1] = FURS[(i + j) % 3].map((c) => new THREE.Color(c));
        const at = (q: number, s: number): [number, number, number] => {
          const k = lerp(row.k0 + 0.016 * Math.sin(q * 9 + seed) + 0.01 * Math.sin(q * 21 + seed * 2), row.k1, s);
          return [lerp(u0, u1, q), k, 0.01 + j * 0.028 + 0.035 * Math.exp(-Math.pow(s / 0.12, 2)) + 0.014 * Math.exp(-Math.pow(Math.min(q, 1 - q) / 0.05, 2)) + 0.05 * (soft(q * 4 + seed, s * 4, 213) - 0.5) - 0.03 * Math.sin(s * Math.PI)];
        };
        const coat = (q: number, s: number) => f0.clone().lerp(f1, smoothstep(soft(q * 7 + seed, s * 6, 214), 0.5, 0.58));
        b.grid(m.hide, range(0, 1, 13), range(0, 1, 7), (q, s) => {
          const [u, k, l] = at(q, s), n = soft(q * 5 + seed, s * 5, 215), edge = Math.min(q, 1 - q, s * 1.4);
          return { p: roof(u, k, l), uv: [q * 2, s * 1.6], c: fur ? coat(q, s).multiplyScalar(0.8) : base.clone().lerp(pale, smoothstep(n, 0.5, 0.85) * 0.5).lerp(rust, (1 - smoothstep(edge, 0, 0.09)) * 0.45 + (1 - smoothstep(n, 0.12, 0.34)) * 0.3) };
        });
        if (fur) for (let h = 0; h < 1700; h++) {
          const g = seed * 31 + h * 5, q = hash01(g), s = h % 9 === 0 ? 0.01 : hash01(g + 1), [u, k, l] = at(q, s), p = roof(u, k, l + 0.004), nn = roofNormal(u, k), down = roof(u, k - 0.02).sub(roof(u, k + 0.02)).normalize();
          const side = down.clone().cross(nn), d = down.multiplyScalar(1).addScaledVector(side, (hash01(g + 2) - 0.5) * 0.6).addScaledVector(nn, 0.22 + hash01(g + 3) * 0.28).normalize();
          t.blade(m.plant, p, d, 0.08 + hash01(g + 4) * 0.07, 0.022, nn, shade(0xffffff, h, 0.15).multiply(coat(q, s)), 0.78, 1.14);
        }
        // Zickzacknaht zur Nachbarhaut
        const K = 9;
        for (let q = 0; q < K; q++) {
          const [, k, l] = at(1, q / K), w = 0.055 / LEN, s = q % 2 ? 1 : -1;
          t.tube(m.rope, [roof(u1 - w * s, k, l + 0.02), roof(u1 + w * s, k + (row.k1 - row.k0) / K, l + 0.02)], 0.008, v3(0.2, 1, 0.1), shade(0x9a6438, q + seed, 0.12), { sides: 4 });
        }
      }
    });
    b.grid(m.hide, range(0, 1, 44), range(-0.03, 1, 5), (u, k) => ({ p: roof(u, k, -0.05), uv: [u * 20, k * 3], c: shade(0xc79a68, Math.floor(u * 14), 0.06) }), { flip: true });
    // Fransen an der Traufe
    for (let i = 0; i < 1300; i++) {
      const u = hash01(i * 3 + 5), { n } = outline(u, HOUSE.eave), d = v3((hash01(i) - 0.5) * 0.4, -1, (hash01(i + 9) - 0.5) * 0.4).addScaledVector(n, 0.15).normalize();
      t.blade(m.plant, roof(u, -0.025, 0.03), d, 0.12 + hash01(i + 2) * 0.13, 0.027, n, shade(i % 6 ? 0xdcb888 : OCHRE, i, 0.16), 1, 0.85);
    }
  }
  // Spanten über den Häuten; am First kreuzen sich angespitzte Spieße
  const xs = hi ? [-2.75, -1.375, 0, 1.375, 2.75] : [-2.75, 0, 2.75];
  for (const [i, x] of xs.entries()) {
    const u = (z: number) => (z > 0 ? (x < 0 ? 1 + x / LEN : x / LEN) : 0.5 - x / LEN);
    if (x !== 0 || !hi) for (const z of [-1, 1]) t.tube(m.bark, range(-0.09, 0.97, hi ? 12 : 4).map((k) => roof(u(z), k, 0.12)), 0.046, v3(1, 0, 0), bark(1300 + i * 3 + z), { sides: hi ? 8 : 4, vScale: 1.1 });
    const y = HOUSE.y + HOUSE.rise;
    for (const s of [-1, 1]) t.log(v3(x + s * 0.05, y - 0.32, HOUSE.z + s * 0.95), v3(x + s * 0.05, y + 0.95, HOUSE.z - s * 0.5), 0.06, 0.048, { mat: s > 0 ? m.wood : m.bark, tint: s > 0 ? peeled(1320 + i) : bark(1320 + i), seed: 1320 + i + s, seg: 10, rings: 5, point: 0.26, knots: 1 });
    if (hi) t.lash(v3(x, y + 0.53, HOUSE.z), v3(0, 1.27, -1.45), 0.054, v3(0, 1.27, 1.45), 0.054, v3(1, 0, 0), 1340 + i, 4, 0.02, true);
  }
  const top = HOUSE.y + HOUSE.rise;
  t.log(v3(-HOUSE.half - 0.45, top + 0.1, HOUSE.z), v3(HOUSE.half + 0.45, top + 0.1, HOUSE.z), 0.075, 0.07, { tint: bark(1350), seed: 1350, seg: 11, rings: 12, knots: 4, bend: 0.02 });
  for (const k of [0.33, 0.66]) t.tube(m.wood, range(0, 1, hi ? 60 : 18).slice(0, -1).map((u) => roof(u, k, 0.155)), 0.032, v3(0, 1, 0), peeled(k * 99), { closed: true, sides: hi ? 6 : 3, vScale: 1.1 });
  if (hi) for (const x of xs) if (x) for (const z of [-1, 1]) for (const k of [0.33, 0.66]) { const u = z > 0 ? (x < 0 ? 1 + x / LEN : x / LEN) : 0.5 - x / LEN; t.square(roof(u, k, 0.125), roof(u, k + 0.02).sub(roof(u, k - 0.02)), 0.05, v3(1, 0, 0), 0.034, roofNormal(u, k), x * 9 + k * 50 + z, 2, 0.022); }
  // Kriegsmalerei auf dem Dach
  const on = (motif: keyof typeof MOTIFS, x0: number, k0: number, size: number, color: number, back = false) => {
    const u = (x: number) => (back ? 0.5 + (x0 + x) / LEN : (((x0 + x) / LEN) % 1 + 1) % 1), kk = (y: number) => k0 + y / 3.25;
    paint(t, motif, size, (x, y) => roof(u(x), kk(y), 0.085 + (kk(y) > 0.6 ? 0.03 : 0)), (p) => { const f = Math.atan2(p.y - HOUSE.y, Math.abs(p.z - HOUSE.z)); return v3(0, Math.sin(f), (back ? -1 : 1) * Math.cos(f)); }, color);
  };
  on('hunter', -2.2, 0.5, 0.95, EARTH);
  on('aurochs', -0.95, 0.49, 0.95, OCHRE);
  on('aurochs', 0.62, 0.49, 0.95, OCHRE);
  on('hunter', 1.95, 0.5, 0.95, EARTH);
  on('aurochs', 0.7, 0.49, 0.95, OCHRE, true);
  on('hunter', -0.75, 0.5, 0.95, EARTH, true);
}

function buildWalls(t: UrzeitBuilder) {
  const { b, m, hi } = t, wl = 4 * HOUSE.half + TAU * WALL, N = hi ? 84 : 28, top = 2.72;
  for (let i = 0; i < N; i++) {
    const { c, n } = outline((i + 0.5) / N, WALL), p = c.addScaledVector(n, WALL - 0.12), seed = 1400 + i, plain = hash01(seed + 4) > 0.45;
    if (n.z > 0.99 && Math.abs(p.x) < DOOR + 0.02) continue;
    const r = (wl / N) * (hi ? 0.51 : 0.56);
    t.log(p.clone().setY(0.0), p.clone().setY(top), r, r * 0.95, { mat: plain ? m.wood : m.bark, tint: plain ? peeled(seed) : bark(seed), seed, seg: 7, rings: 2, bend: 0.01, ground: true, knots: hash01(seed + 6) > 0.7 ? 1 : 0, caps: [false, false] });
  }
  // Sockelsteine
  const S = hi ? 46 : 24;
  for (let i = 0; i < S; i++) {
    const { c, n } = outline((i + 0.5) / S, WALL), p = c.addScaledVector(n, WALL + 0.14), r = 0.15 + hash01(i + 1500) * 0.07;
    if (n.z > 0.99 && Math.abs(p.x) < DOOR + 0.35) continue;
    b.within(frame(p.setY(r * 0.42), Math.atan2(n.x, n.z)), () => t.pebble(v3(0, 0, 0), r * (hi ? 1.45 : 1.7), r * 0.8, r * 0.8, 1500 + i));
  }
  // Querholz mit Schildreihe an der Vorderwand
  for (const s of [-1, 1]) {
    t.log(v3(s * (DOOR + 0.12), 1.66, FRONT + 0.07), v3(s * (HOUSE.half + 0.25), 1.66, FRONT + 0.07), 0.05, 0.045, { mat: m.wood, tint: peeled(1560 + s), seed: 1560 + s, seg: 10, rings: 5 });
    for (let i = 0; i < 2; i++) b.within(frame(v3(s * (1.42 + i * 0.93), 1.16, FRONT + 0.13), 0, -0.1), () => shield(t, 0.43, [0, 3, 1, 5][(s > 0 ? 2 : 0) + i], 1570 + i * 3 + s));
    for (const [i, a] of [0.55, 1.3, 2.05].entries()) { const n = pol(s * a, 1, 0); b.within(frame(v3(s * HOUSE.half, 1.16, HOUSE.z).addScaledVector(n, WALL + 0.12), s * a, -0.1), () => shield(t, 0.41, [2, 4, 0][i] + (s > 0 ? 1 : 0), 1580 + i * 3 + s)); }
  }
  // Türrahmen, zurückgeraffte Häute
  for (const s of [-1, 1]) t.log(v3(s * (DOOR + 0.05), -0.02, FRONT), v3(s * (DOOR + 0.03), 2.55, FRONT), 0.12, 0.105, {
    mat: m.wood, tint: peeled(1600 + s), seed: 1600 + s, seg: 16, rings: 10, ground: true, stops: hi ? [0.6, 0.61, 0.8, 0.81, 1.3, 1.31, 1.5, 1.51] : [],
    paint: (y) => ((y > 0.605 && y < 0.805) || (y > 1.305 && y < 1.505) ? new THREE.Color(OCHRE) : y > 0.805 && y < 1.305 ? new THREE.Color(PAINT_WHITE) : null),
  });
  if (!hi) { b.quad(m.wood, v3(-DOOR, 0, FRONT - 0.2), v3(DOOR, 0, FRONT - 0.2), v3(DOOR, 2.6, FRONT - 0.2), v3(-DOOR, 2.6, FRONT - 0.2), new THREE.Color(0x5f4430)); return; }
  for (const s of [-1, 1]) b.grid(m.hide, range(0, 1, 26), range(0, 1, 12), (q, v) => {
    const y = lerp(0.05, 2.4, v), w = 0.2 + 0.34 * Math.pow(Math.abs(v - 0.42) / 0.58, 1.6);
    return { p: v3(s * (DOOR - q * w), y, FRONT - 0.1 + 0.045 * Math.sin(q * 20)), uv: [q * 0.9, v * 2], c: new THREE.Color(0xc4573a).lerp(new THREE.Color(0xe59a6c), q * 0.6), s: 0.82 + 0.18 * Math.sin(q * 20) };
  }, { flip: s > 0 });
  for (const s of [-1, 1]) t.tube(m.rope, range(0, 1, 8).map((q) => v3(s * (DOOR + 0.02 - q * 0.3), 1.0 + Math.sin(q * 3) * 0.02, FRONT - 0.02)), 0.018, v3(0, 1, 0), shade(ROPE, s + 3));
  // Drinnen: Boden, Schlafbänke mit Fellen, Glut
  b.grid(m.stone, range(-1, 1, 8), [-1, 1], (x, k) => ({ p: v3(x * (HOUSE.half + 0.9), 0.04, HOUSE.z - k * (WALL - 0.25)), uv: [x * 4, k * 2], c: new THREE.Color(0xdcb98a) }));
  for (const [i, x] of [-2.0, -0.05, 1.9].entries()) {
    const z = HOUSE.z - 1.05;
    for (const s of [-1, 1]) t.log(v3(x - 0.85, 0.42, z + s * 0.4), v3(x + 0.85, 0.42, z + s * 0.4), 0.05, 0.048, { mat: m.wood, tint: peeled(1620 + i + s), seed: 1620 + i * 3 + s, seg: 8 });
    for (const s of [-1, 1]) for (const q of [-1, 1]) t.log(v3(x + s * 0.75, 0, z + q * 0.4), v3(x + s * 0.75, 0.5, z + q * 0.4), 0.05, 0.045, { tint: bark(1630 + i), seed: 1630 + i * 5 + s + q * 2, seg: 8 });
    pelt(t, v3(x, 0.48, z), Math.PI / 2, 0.55, 0.8, [[0xb98a5e, 0xf0e0c0, 0x7a5236], [0xc0713c, 0xf3dcb6, 0x7e4526], [0xcdb596, 0xf4ead4, 0x9a7c5c]][i] as [number, number, number], i + 1, 700);
  }
  b.within(frame(v3(0, 0.04, HOUSE.z + 0.45)), () => fireplace(t, v3(0, 0, 0), 0.36, 1640, 14));
}

/** Kampfring: heller Sand, niedrige bemalte Pfosten mit Seil, in der Mitte eine Strohpuppe. */
function buildRing(t: UrzeitBuilder) {
  const { b, m, hi } = t, at = (a: number, y = 0, r = RING_R) => pol(a, r, y).add(RING), n = 10, open = (i: number) => i === 0 || i === 5;
  b.within(frame(at(0, 0, 0)), () => b.grid(m.soil, range(0, TAU, hi ? 48 : 16), range(0.001, 1, hi ? 10 : 2), (a, k) => {
    const r = k * RING_R * 1.02, x = Math.sin(a) * r, z = Math.cos(a) * r, w = soft(x * 4 + 9, z * 4 + 9, 217);
    return { p: v3(x, 0.034, z), uv: [x * 1.4, z * 1.4], c: new THREE.Color(0xf3dfb4).lerp(new THREE.Color(0xd9b985), w * 0.7), a: smoothstep(1 - k, 0, 0.1) };
  }, { closed: true, flip: true }));
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU, p = at(a);
    t.log(p.clone().setY(-0.04), p.clone().setY(0.78), 0.066, 0.06, { mat: m.wood, tint: peeled(1700 + i), seed: 1700 + i, seg: 11, rings: 5, ground: true, stops: hi ? [0.52, 0.53, 0.66, 0.67] : [], paint: (y) => (y > 0.665 ? new THREE.Color(i % 2 ? OCHRE : PAINT_WHITE) : y > 0.525 ? new THREE.Color(i % 2 ? PAINT_WHITE : OCHRE) : null) });
    t.coil(p.clone().setY(0.45), v3(0, 1, 0), 0.066, 2, 0.024, 1700 + i);
    if (!open((i + 1) % n)) { const q = at(((i + 1.5) / n) * TAU); t.tube(m.rope, range(0, 1, hi ? 8 : 2).map((k) => p.clone().lerp(q, k).setY(0.46 - 0.12 * Math.sin(k * Math.PI))), hi ? 0.02 : 0.028, v3(0, 1, 0), shade(ROPE, i, 0.08), { sides: hi ? 6 : 3 }); }
    if (hi) for (let j = 0; j < 3; j++) { const s = 0.085 + hash01(i * 4 + j) * 0.05; if (!open(Math.round(((i + 0.5 + (j - 1) / 3) / n) * n) % n) || j === 1) t.pebble(at(a + ((j - 1) / 3) * (TAU / n), 0.035), s * 1.2, s * 0.75, s, 1720 + i * 4 + j); }
  }
  b.within(frame(at(Math.PI, 0.02, 0.35), 0.1), () => strawMan(t, 1750, { style: 0, horns: true }));
  // Liegengebliebenes: Keule und Schild
  b.within(frame(v3(0.95, 0.055, 3.75), 0.5, -Math.PI / 2), () => shield(t, 0.36, 2, 1760, false));
  club(t, v3(-0.95, 0.07, 3.5), v3(-0.45, 0.09, 4.05), 0, 1765);
}

/** Spanischer Reiter: Balken mit gekreuzten, angespitzten Pfählen. */
function buildSpikes(t: UrzeitBuilder, at: V, ry: number, seed: number) {
  const { b, m, hi } = t, W = 0.95, y = 0.52;
  b.within(frame(at, ry), () => {
    t.log(v3(-W, y, 0), v3(W, y, 0), 0.075, 0.07, { tint: bark(seed), seed, seg: 11, rings: 6 });
    const n = hi ? 5 : 3;
    for (let i = 0; i < n; i++) { const x = lerp(-W + 0.16, W - 0.16, i / (n - 1)); for (const s of [-1, 1]) t.log(v3(x + s * 0.045, 0, -s * 0.5), v3(x + s * 0.045, 1.12, s * 0.56), 0.046, 0.042, { mat: s > 0 ? m.wood : m.bark, tint: s > 0 ? peeled(seed + i) : bark(seed + i), seed: seed + i * 2 + s, seg: 9, rings: 4, point: 0.2 }); if (hi) t.coil(v3(x, y, 0), v3(1, 0, 0), 0.105, 2, 0.022, seed + i); }
  });
}

const POSTS = [-1, 1].map((s) => pol(s * (FENCE.a - 0.03), FENCE.r - 0.3, 0));
const POST_H = 3.7;
const BANNERS: BannerStyle[] = [{ ground: OCHRE, motif: 'aurochs', ink: PAINT_WHITE, trim: EARTH }, { ground: 0xf3e0b8, motif: 'hand', ink: OCHRE, trim: OCHRE }];

function buildYard(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  yard(t, 6.92, rim, (x, z, c) => {
    const { half, z: hz } = HOUSE, house = Math.hypot(Math.max(0, Math.abs(x) - half), z - hz) - WALL, way = Math.exp(-Math.pow(x / 0.75, 2)) * smoothstep(z, -0.8, 0.4);
    c.lerp(new THREE.Color(0xecd6a8), 0.6 * way + 0.35 * smoothstep(3.2, 1.6, Math.hypot(x - RING.x, z - RING.z)));
    c.lerp(new THREE.Color(0xb9aa98), 0.7 * Math.exp(-Math.pow((Math.hypot(x - FIRE.x, z - FIRE.z) - 0.45) / 0.35, 2)));
    return 0.8 + 0.2 * smoothstep(house, 0, 0.8);
  });
  // Pfahlzaun hinten und an den Seiten
  const ang = (k: number) => lerp(FENCE.a, TAU - FENCE.a, k);
  stakes(t, (k) => pol(ang(k), FENCE.r, 0), (k) => pol(ang(k), -1, 0), 122, (k) => lerp(1.45, 2.15, Math.pow(Math.sin(k * Math.PI), 0.8)), 0.115, 1800);
  // Bannerpfosten am Tor, davor spanische Reiter
  POSTS.forEach((p, i) => {
    t.log(p.clone().setY(-0.05), p.clone().setY(POST_H), 0.13, 0.095, { mat: m.wood, tint: peeled(1900 + i), seed: 1900 + i, seg: 16, rings: 14, ground: true, point: 0.32, knots: 2, bend: 0.015, stops: hi ? [0.7, 0.71, 0.9, 0.91, 1.1, 1.11] : [], paint: (y) => ((y > 0.705 && y < 0.905) ? new THREE.Color(OCHRE) : y > 0.905 && y < 1.105 ? new THREE.Color(PAINT_WHITE) : null) });
    if (hi) for (let j = 0; j < 9; j++) t.pebble(pol(j * 0.7, 0.23, 0.06).add(p), 0.13, 0.1, 0.11, 1910 + j + i * 20);
    t.coil(p.clone().setY(POST_H - 0.62), v3(0, 1, 0), 0.105, 6, 0.018, 1905 + i);
    b.within(frame(p.clone().setY(POST_H - 0.3).add(v3(0, 0, 0.13)), 0, 0.1), () => skull(t, 0.9));
    buildSpikes(t, pol((i ? 1 : -1) * 0.69, 6.12, 0), (i ? 1 : -1) * 0.69, 1920 + i * 20);
  });
  buildRing(t);
  for (const [i, p] of TORCHES.entries()) torch(t, p, 1960 + i * 5);
  b.within(frame(v3(0, 0, FRONT + 0.72)), () => tuskArch(t, 1.12, 2.75, 0.25, 1970));
  b.within(frame(v3(0, 2.6, FRONT + 0.72), 0, 0.12), () => skull(t, 1.5));

  // Links: zwei Strohpuppen und Kraftsteine; rechts Waffengestell und Feuer
  b.within(frame(v3(-4.25, 0, 0.75), 0.75), () => strawMan(t, 2000, { style: 1 }));
  b.within(frame(v3(-3.75, 0, 2.55), 1.0), () => strawMan(t, 2040, { style: 5 }));
  for (const [i, s] of [0.36, 0.28, 0.21].entries()) {
    const p = v3(-3.7 + i * 0.66, s * 0.8, 4.55 + i * 0.16);
    t.pebble(p, s, s * 0.88, s * 0.95, 2080 + i);
    if (hi) t.tube(m.rope, range(0, 23, 23).map((k) => v3(p.x + Math.cos((k / 24) * TAU) * s * 1.03, p.y + Math.sin((k / 24) * TAU) * s * 0.92, p.z + 0.02)), 0.017, v3(0, 0, 1), shade(ROPE, i), { closed: true, sides: 6 });
  }
  b.within(frame(v3(4.35, 0, 0.55), -0.62), () => weaponRack(t, 0.95, 2100, 'sascahs'));
  fireplace(t, FIRE, 0.44, 2150, 26);
  seat(t, FIRE.clone().add(pol(0.75, 1.15, 0)), 0.75, 1.0, 0.17, 2180, [0xc78552, 0xf5e3c4, 0x8f5732]);
  seat(t, FIRE.clone().add(pol(1.95, 1.2, 0)), 1.95, 0.95, 0.165, 2190);
  drum(t, v3(-2.75, 0.01, 0.1), 0.34, 0.74, 2200);
  pouch(t, v3(3.05, 0.01, 0.25), 0.4, 2210);
  // Hinter dem Haus: Brennholz und Ersatzpfähle
  firewood(t, v3(-5.35, 0.01, -1.15), Math.PI / 2 + 0.2, 5, 3, 0.6, 2220);
  for (let i = 0; i < (hi ? 6 : 3); i++) t.log(v3(5.25 + (i % 3) * 0.14, 0.09 + Math.floor(i / 3) * 0.13, -2.15), v3(5.35 + (i % 3) * 0.14, 0.09 + Math.floor(i / 3) * 0.13, -0.35), 0.072, 0.066, { mat: i % 2 ? m.wood : m.bark, tint: i % 2 ? peeled(2300 + i) : bark(2300 + i), seed: 2300 + i, seg: 9, point: 0.25 });
}

/** Eine Fassung der Kaserne, Ursprung = Platzmitte am Boden. Bewegte Teile: `banner0/1`, `flamme0/1`. */
export function kaserneModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far);
  for (const part of [buildYard, buildWalls, buildRoof]) part(t);
  dressYard(t, 6.9, rim, 70, 90, (x, z) => Math.hypot(x, z) > 6.3 ? Math.abs(x) > 1.4 || z < 0 : Math.hypot(Math.max(0, Math.abs(x) - HOUSE.half), z - HOUSE.z) > WALL + 0.4 && Math.hypot(x - RING.x, z - RING.z) > RING_R + 0.2 && Math.hypot(x - FIRE.x, z - FIRE.z) > 0.7);
  const g = t.b.build([m.soil, m.ember]);
  POSTS.forEach((p, i) => {
    const s = new UrzeitBuilder(m, !far, far);
    banner(s, 0.86, 1.5, BANNERS[i], 2400 + i * 30);
    const cloth = s.b.build();
    cloth.name = `banner${i}`;
    cloth.position.set(p.x, POST_H - 0.62, p.z + 0.17);
    g.add(cloth);
  });
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

/** Kaserne fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle; dazu Feuer, Fackeln, Rauch und wehende Banner. */
export function buildKaserne(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'kaserne-1', (far) => kaserneModel(kit, far), 70);
  live(model);
  g.add(model);
  anims.push((t) => {
    for (const i of [0, 1]) {
      for (const f of model.parts(`banner${i}`)) f.rotation.set(0.07 * Math.sin(t * 1.5 + i * 2) + 0.03 * Math.sin(t * 3.7 + i), 0.05 * Math.sin(t * 1.1 + i), 0);
      for (const f of model.parts(`flamme${i}`)) flicker(f, t, i);
    }
  });
  fireEffects(g, daylight, anims, FIRE, 0.44, 47, { intensity: 10, range: 10 });
  addSoftSmoke(g, daylight, anims, v3(-1.0, HOUSE.y + HOUSE.rise + 0.15, HOUSE.z), { opacity: 0.22, size: 0.85, height: 2.3 });
  const glow = daylight.nightGlow;
  if (glow > 0.12) {
    // Fackellicht vor dem Eingang und warmer Schein aus dem Haus
    const m = urzeitMaterials(kit, false), b = new PartBin();
    b.grid(m.flame, range(-DOOR, DOOR, 8), range(0.05, 2.3, 10), (x, y) => ({ p: v3(x, y, FRONT - 0.4), uv: [0, 0], c: new THREE.Color(0xff9a3c), a: 0.4 * glow * Math.exp(-Math.pow(x / 0.6, 2) - Math.pow((y - 0.7) / 1.1, 2)) }));
    const halo = b.build([m.flame]), light = new THREE.PointLight(0xff9438, 13 * glow, 10, 1.6);
    live(halo);
    light.position.set(0, 1.9, 0.75);
    g.add(halo, light);
    anims.push((t) => { light.intensity = 13 * glow * (0.9 + 0.07 * Math.sin(t * 6.3) + 0.04 * Math.sin(t * 15.1)); });
  }
  return g;
}
