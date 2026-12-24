// Wohnhaus (Epoche 1, k_house1): runde Fellhütte. Gebogene Stangen, darüber vernähte Häute mit Höhlenmalerei und Fellbahnen,
// zwei Mammutstoßzähne rahmen den Eingang, Steine beschweren den Saum. Drinnen Felle und eine kleine Glut.
// Alles in Metern (Platz 4 m Radius), Eingang zeigt nach +Z. Rauch und Nachtlicht sind Effekte.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { addSoftSmoke } from './effekte';
import { hash01, type BauKit } from './kit';
import { frame, PartBin, pol, range, shade, soft, TAU, v3, type V } from './teile';
import {
  antlers, bark, basket, basketFill, BONE, dressYard, firewood, fish, FRESH, hide, OCHRE, paint, peeled, pouch, ROPE, seat, spear, stroke,
  UrzeitBuilder, urzeitMaterials, yard, type MOTIFS, type UrzeitMaterials,
} from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Hüttenform ──────────────────────────────────────
const HUT = { x: -0.25, z: -0.75, R: 2.4, H: 2.85 };
const DOOR = { half: 0.33, k: 0.575 };
const POLES = 12;
const rim = (a: number) => 3.62 + 0.12 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 151) - 0.5) * 0.5;

/** Punkt der Hüttenhaut: Winkel `a` (0 = Eingang), `k` 0 = Boden … 1 = Rauchloch, `lift` nach außen; zwischen den Stangen hängt die Haut durch. */
function skin(a: number, k: number, lift = 0): V {
  const sag = 0.075 * Math.pow(Math.sin((a * POLES) / 2), 2) * Math.sin(Math.min(1, k * 1.05) * Math.PI);
  const r = HUT.R * (1 - 0.9 * Math.pow(Math.max(0, k), 1.8)) - sag + lift * (1 - k * 0.4);
  return v3(Math.sin(a) * r, k * HUT.H + lift * k * 0.75, Math.cos(a) * r);
}
function skinNormal(a: number, k: number): V {
  const e = 0.03, k0 = Math.min(0.97, Math.max(0.03, k));
  return skin(a + e, k0).sub(skin(a - e, k0)).cross(skin(a, k0 + 0.02).sub(skin(a, k0 - 0.02))).normalize();
}
/** Halbe Türbreite (Winkel) auf der Höhe `k`; darüber schließt sich die Haut. */
const doorHalf = (k: number) => (k < DOOR.k ? DOOR.half * Math.pow(1 - Math.pow(Math.max(0, k) / DOOR.k, 2.6), 0.5) : 0);
const wrap = (u: number, k: number) => { const d = doorHalf(k); return lerp(d, TAU - d, u); };

const TAN = [0xf6d6a6, 0xeabf8a, 0xffecc6, 0xe0ab74, 0xf2cc9c];

function buildSkin(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  if (!hi) {
    b.grid(m.hide, range(0, 1, 26), range(0, 1, 7), (u, k) => ({ p: skin(wrap(u, k), k, 0.03), uv: [u * 12, k * 3], c: shade(TAN[Math.floor(u * 7 + k * 3) % 5], Math.floor(u * 7) + Math.floor(k * 3) * 9, 0.05) }));
    b.grid(m.hide, range(0, 1, 14), range(0, 1, 4), (u, k) => ({ p: skin(wrap(u, k), k, -0.03), uv: [u * 12, k * 3], c: new THREE.Color(0xb98c5e) }), { flip: true });
    return;
  }
  // Drei Reihen Häute, jede obere liegt über der unteren
  const rows = [{ k0: 0, k1: 0.36, n: 8, off: 0 }, { k0: 0.31, k1: 0.68, n: 7, off: 0.4 }, { k0: 0.63, k1: 1, n: 5, off: 0.2 }];
  rows.forEach((row, j) => {
    const edges = range(0, row.n, row.n).map((i) => (i === 0 ? 0 : i === row.n ? 1 : (i + (hash01(i * 7 + j * 31) - 0.5) * 0.3) / row.n));
    for (let i = 0; i < row.n; i++) {
      const seed = 1000 + j * 50 + i * 7, base = new THREE.Color(TAN[Math.floor(hash01(seed) * 5)]), rust = new THREE.Color(0xb87b46), pale = new THREE.Color(0xfbecca);
      const u0 = edges[i], u1 = edges[i + 1];
      const at = (q: number, s: number): [number, number, number] => {
        // Saum unten leicht gewellt, Ränder der Haut wölben sich auf
        const wave = j ? 0.018 * Math.sin(q * 11 + seed) + 0.012 * Math.sin(q * 23 + seed * 2) : 0, k = lerp(row.k0 + wave, row.k1, s);
        const rimLift = 0.028 * Math.exp(-Math.pow(s / 0.1, 2)) * (j ? 1 : 0.3) + 0.012 * Math.exp(-Math.pow(Math.min(q, 1 - q) / 0.05, 2));
        return [lerp(u0, u1, q), k, 0.012 + j * 0.02 + rimLift + 0.016 * (soft(q * 7 + seed, s * 6, 161) - 0.5)];
      };
      b.grid(m.hide, range(0, 1, 26), range(0, 1, 16), (q, s) => {
        const [u, k, l] = at(q, s), p = skin(wrap(u, k), k, l), n = soft(p.x * 3 + seed, p.y * 3 + p.z * 2 + 9, 162), edge = Math.min(q, 1 - q, s * 1.6, (1 - s) * 1.6);
        return { p, uv: [u * 14, k * 3.4], c: base.clone().lerp(pale, smoothstep(n, 0.5, 0.85) * 0.55).lerp(rust, (1 - smoothstep(edge, 0, 0.1)) * 0.42 + (1 - smoothstep(n, 0.12, 0.36)) * 0.3), s: 0.9 + 0.1 * smoothstep(k, 0, 0.12) };
      });
      // Naht zur nächsten Haut: Lederriemen im Zickzack durch gestochene Löcher
      if (i < row.n - 1) {
        const K = Math.round((row.k1 - row.k0) * HUT.H * 11);
        for (let q = 0; q < K; q++) {
          const k = lerp(row.k0 + 0.02, row.k1 - 0.05, q / K), a = wrap(u1, k), w = 0.05 / Math.max(0.3, Math.hypot(skin(a, k).x, skin(a, k).z)), l = 0.036 + j * 0.02;
          const dir = q % 2 ? 1 : -1, p0 = skin(a - w * dir, k, l), p1 = skin(a + w * dir, k + 0.028, l);
          t.tube(m.rope, [p0, p0.clone().lerp(p1, 0.5).addScaledVector(skinNormal(a, k), 0.012), p1], 0.0075, v3(0.2, 1, 0), shade(0x9a6438, q + seed, 0.12), { sides: 4 });
        }
      }
    }
    // Quernaht unter dem Saum
    if (j) for (let q = 0; q < 96; q++) {
      const u = (q + 0.5) / 96, a = wrap(u, row.k0 + 0.02);
      const p0 = skin(a, row.k0 + 0.036, 0.055 + j * 0.02), p1 = skin(a + 0.012, row.k0 - 0.022, 0.03 + j * 0.02);
      t.tube(m.rope, [p0, p1], 0.0075, v3(0.3, 0.2, 1), shade(0x9a6438, q + j * 99, 0.12), { sides: 4 });
    }
  });
  // Naht über dem Eingang
  for (let q = 0; q < 14; q++) {
    const k = lerp(DOOR.k + 0.01, 0.97, q / 14), s = q % 2 ? 1 : -1, w = 0.05 / Math.max(0.25, HUT.R * (1 - 0.9 * Math.pow(k, 1.8)));
    t.tube(m.rope, [skin(-w * s, k, 0.07), skin(w * s, k + 0.025, 0.07)], 0.009, v3(0, 1, 0.3), shade(0x9a6438, q), { sides: 4 });
  }
  b.grid(m.hide, range(0, 1, 60), range(0, 1, 10), (u, k) => ({ p: skin(wrap(u, k), k, -0.02), uv: [u * 14, k * 3.4], c: shade(0xcfa373, Math.floor(u * 9), 0.06) }), { flip: true });
}

/** Fellbahnen: unten als wärmender Saum, dazu eine große Bahn an der Seite. */
function buildFur(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  const band = (a0: number, a1: number, k0: number, k1: number, tones: [number, number], seed: number, dense: number) => {
    const [c0, c1] = tones.map((c) => new THREE.Color(c)), tone = (p: V) => c0.clone().lerp(c1, smoothstep(soft(p.x * 4 + seed, p.y * 4 + p.z * 3 + 7, 163), 0.52, 0.6));
    const bottom = (a: number) => k0 + 0.018 * Math.sin(a * 13 + seed) + 0.014 * Math.sin(a * 29);
    b.grid(m.hide, range(a0, a1, hi ? Math.round((a1 - a0) * 16) : Math.ceil((a1 - a0) * 3)), [0, hi ? 0.5 : 1, 1].slice(0, hi ? 3 : 2), (a, s) => { const p = skin(a, lerp(bottom(a), k1, s), 0.085); return { p, uv: [a * 2, s], c: tone(p).multiplyScalar(hi ? 0.78 : 1) }; });
    if (!hi) return;
    const area = (a1 - a0) * HUT.R * (k1 - k0) * HUT.H, n = Math.round(area * dense);
    for (let i = 0; i < n; i++) {
      const s = seed + i * 5, a = lerp(a0, a1, hash01(s)), v = i % 7 === 0 ? 0.02 : hash01(s + 1), k = lerp(bottom(a), k1, v), nn = skinNormal(a, k), p = skin(a, k, 0.088);
      const side = v3(Math.cos(a), 0, -Math.sin(a)), d = v3(0, -1, 0).addScaledVector(side, (hash01(s + 2) - 0.5) * 0.6).addScaledVector(nn, 0.22 + hash01(s + 3) * 0.3).normalize();
      t.blade(m.plant, p, d, 0.085 + hash01(s + 4) * 0.075, 0.017, nn, shade(0xffffff, i, 0.15).multiply(tone(p)), 0.78, 1.14);
    }
  };
  band(0.4, TAU - 0.4, 0.015, 0.13, [0xb08a64, 0xe6d3b2], 1, 2300);
  band(1.75, 2.75, 0.3, 0.62, [0xc37d49, 0xf6e6c8], 60, 2300);
  // Fellkranz um den Eingang
  if (hi) for (const s of [-1, 1]) for (let i = 0; i < 620; i++) {
    const k = Math.sqrt(hash01(i * 3 + s)) * 0.99 * DOOR.k, a = s * (doorHalf(k) + hash01(i * 3 + 1) * 0.045), nn = skinNormal(a, k);
    const d = v3(-s * (0.5 + hash01(i) * 0.5), -0.55, 0).addScaledVector(nn, 0.5).normalize();
    t.blade(m.plant, skin(a, k, 0.06), d, 0.1 + hash01(i + 2) * 0.06, 0.018, nn, shade(i % 5 ? 0xead8b6 : 0xb98f66, i, 0.12), 0.78, 1.12);
  }
}

function buildPoles(t: UrzeitBuilder) {
  const { m, hi } = t;
  for (let i = 0; i < POLES; i += hi ? 1 : 2) {
    const a = ((i + (hi ? 0 : 0.5)) / POLES) * TAU + 0.0001, seed = 300 + i, top = skin(a, 1, -0.02), before = skin(a, 0.93, -0.02), d = top.clone().sub(before).normalize();
    // im Rauchloch gekreuzt, die Enden ragen heraus
    const cross = pol(a + 0.5, -0.06, HUT.H + 0.13 + (i % 3) * 0.035), end = cross.clone().addScaledVector(cross.clone().sub(top).normalize(), 0.5 + hash01(seed) * 0.22).add(v3(0, 0.26, 0));
    const inside = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.2 ? range(DOOR.k + 0.02, 0.97, 6) : range(0, 0.97, 10);
    if (hi) t.tube(m.bark, inside.map((k) => skin(a, k, -0.055)), (k) => lerp(0.04, 0.028, k), v3(Math.cos(a), 0, -Math.sin(a)), bark(seed), { sides: 8, vScale: 1.1 });
    t.log(skin(a, 0.95, -0.04), cross, 0.03, 0.027, { tint: bark(seed), seed, seg: 8, bend: 0 });
    t.log(cross.clone().addScaledVector(d, -0.02), end, 0.027, 0.018, { mat: m.wood, tint: peeled(seed), seed, seg: 8, bend: 0.01 });
  }
  if (!hi) return;
  // Querringe drinnen und Bund am Rauchloch
  for (const k of [0.3, 0.6]) t.tube(m.wood, range(0, 1, 40).map((u) => skin(wrap(u, k), k, -0.1)), 0.02, v3(0, 1, 0), peeled(k * 90), { sides: 6, vScale: 1.1 });
  t.tube(m.rope, range(0, 31, 31).map((i) => skin((i / 32) * TAU, 0.985, 0.075)), 0.021, v3(0, 1, 0), shade(ROPE, 3), { closed: true, sides: 6 });
  t.tube(m.rope, range(0, 31, 31).map((i) => skin((i / 32) * TAU, 0.955, 0.08)), 0.021, v3(0, 1, 0), shade(ROPE, 4), { closed: true, sides: 6 });
}

/** Zwei Mammutstoßzähne als Torbogen, unten in Steinen verkeilt, oben gebunden; darüber ein kleines Geweih. */
function buildTusks(t: UrzeitBuilder) {
  const { b, m, hi } = t, ivory = new THREE.Color(0xf5e6c6), old = new THREE.Color(0xc79f6c);
  const at = (s: number) => (k: number) => v3(s * (0.86 + 0.32 * Math.sin(k * 2.5) - 1.12 * Math.pow(k, 2.6)), 2.3 * Math.sin(k * 1.5) - 0.05, HUT.R + 0.2 - 0.62 * k * k + (s > 0 ? 0.05 : 0) * k);
  for (const s of [-1, 1]) {
    const p = at(s);
    t.tube(m.stone, range(0, 1, hi ? 26 : 6).map(p), (k) => 0.112 * Math.pow(1 - k * 0.94, 0.62), v3(0, 0, 1), (k) => old.clone().lerp(ivory, smoothstep(k, 0.02, 0.3)).multiplyScalar(1 - 0.08 * hash01(Math.round(k * 40))), { sides: hi ? 16 : 5, vScale: 0.8 });
    if (hi) {
      for (const k of [0.3, 0.34, 0.52]) stroke(t, range(0, TAU, 18).map((q) => { const c = p(k), e = p(k + 0.01).sub(c).normalize(), [x, z] = t.axes(e, v3(0, 0, 1)), r = 0.112 * Math.pow(1 - k * 0.94, 0.62) + 0.004; return c.addScaledVector(x, Math.sin(q) * r).addScaledVector(z, Math.cos(q) * r); }), (q) => q.clone().sub(p(k)).normalize(), 0.035, OCHRE);
      const c = p(0.74);
      t.coil(c, p(0.76).sub(p(0.72)), 0.06, 5, 0.013, 20 + s);
    }
    for (let i = 0; i < (hi ? 6 : 2); i++) t.pebble(v3(s * 0.86 + Math.sin(i * 1.1) * 0.2, 0.07, HUT.R + 0.2 + Math.cos(i * 1.1) * 0.17), 0.14 + hash01(i) * 0.04, 0.1, 0.12, 330 + i + s);
  }
  b.within(frame(v3(0, 2.26, HUT.R - 0.4), 0, 0.12), () => antlers(t, 0.55));
  t.coil(v3(0, 2.27, HUT.R - 0.4), v3(1, 0, 0), 0.075, 6, 0.014, 24);
  // Knochenanhänger unter dem Bogen
  if (!hi) return;
  for (let i = 0; i < 5; i++) {
    const p = at(i < 2 ? -1 : 1)(0.8 + (i % 2) * 0.06 + (i === 4 ? 0.12 : 0)).add(v3(0, -0.04, 0.03)), len = 0.13 + hash01(i + 3) * 0.12;
    t.tube(m.rope, [p, p.clone().add(v3(0, -len, 0))], 0.006, v3(1, 0, 0), shade(ROPE, i));
    b.blob(m.stone, p.clone().add(v3(0, -len - 0.04, 0)), 0.014 + (i % 2) * 0.012, 0.045, 0.012, new THREE.Color(i % 2 ? OCHRE : BONE), i, 1, 0.05, 9, 7);
  }
}

/** Zur Seite geraffter Türvorhang aus weichem Leder. */
function buildFlap(t: UrzeitBuilder) {
  const { b, m, hi } = t, s = 1;
  b.grid(m.hide, range(0, 1, hi ? 40 : 4), range(0, 1, hi ? 14 : 2), (q, v) => {
    const k = lerp(0.02, DOOR.k * 0.93, v), gather = 0.42 + 0.58 * Math.pow(Math.abs(v - 0.42) / 0.58, 1.3), d = doorHalf(k), a = s * (d + 0.02 - q * Math.min(d * 1.5, 0.3) * gather);
    const p = skin(a, k, -0.03 + 0.045 * Math.sin(q * 24) * (1 - v * 0.5));
    return { p, uv: [q * 0.9, v * 1.5], c: new THREE.Color(0xd8a266).lerp(new THREE.Color(0xf2d9ae), q * 0.5), s: 0.82 + 0.18 * Math.sin(q * 24) };
  }, { flip: true });
  if (hi) { const k = 0.25, a = s * (doorHalf(k) - 0.03); t.tube(m.rope, range(0, 1, 10).map((q) => skin(a + 0.05 - q * 0.13, k + 0.01 * Math.sin(q * 6), 0.05)), 0.014, v3(0, 1, 0), shade(ROPE, 5)); }
}

/** Malerei auf der Hüttenhaut. */
function buildPaint(t: UrzeitBuilder) {
  const on = (motif: keyof typeof MOTIFS, a0: number, k0: number, size: number, color = OCHRE) => {
    const lift = k0 > 0.66 ? 0.07 : k0 > 0.33 ? 0.052 : 0.04, r = Math.hypot(skin(a0, k0).x, skin(a0, k0).z);
    const angles = (p: V): [number, number] => [Math.atan2(p.x, p.z), p.y / HUT.H];
    paint(t, motif, size, (x, y) => skin(a0 + x / r, k0 + (y / HUT.H) * 0.92, lift), (p) => skinNormal(...angles(p)), color);
  };
  on('stag', 0.92, 0.44, 0.82);
  on('hunter', 1.42, 0.45, 0.6, 0x5a3626);
  on('aurochs', -0.98, 0.46, 0.86);
  on('hunter', -1.52, 0.46, 0.56, 0x5a3626);
  on('sun', -0.55, 0.62, 0.42);
  on('spiral', 0.58, 0.68, 0.4);
  on('hand', -2.1, 0.46, 0.42);
  on('hand', -2.38, 0.5, 0.38, 0x5a3626);
  on('stag', 3.2, 0.46, 0.9);
}

function buildInside(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  if (!hi) return;
  b.grid(m.stone, range(0, TAU, 40), [0.001, 0.5, 1], (a, k) => ({ p: pol(a, k * (HUT.R - 0.08), 0.03), uv: [Math.sin(a) * k * 3, Math.cos(a) * k * 3], c: shade(0xcfa979, Math.floor(a * 3), 0.05) }), { closed: true, flip: true });
  // Schlaffelle ringsum, Glut in der Mitte
  for (const [a, r, c, s] of [[Math.PI, 1.25, [0xb98a5e, 0xf0e0c0, 0x7a5236], 1], [2.1, 1.35, [0xcdb596, 0xf4ead4, 0x9a7c5c], 2], [-2.1, 1.35, [0xc0713c, 0xf3dcb6, 0x7e4526], 3]] as const) {
    b.within(frame(pol(a, r, 0.07), a + Math.PI / 2, -Math.PI / 2), () => hide(t, 0.95, 0.75, [...c], s, { hairs: 1500, ties: false }));
  }
  for (let i = 0; i < 9; i++) t.pebble(pol((i / 9) * TAU, 0.34, 0.07), 0.11, 0.08, 0.09, 380 + i);
  for (let i = 0; i < 40; i++) b.blob(m.ember, pol(hash01(i) * TAU, Math.sqrt(hash01(i + 50)) * 0.24, 0.06), 0.03, 0.022, 0.026, shade([0xff7a1e, 0xffa030, 0xe8481a][i % 3], i, 0.12), i, 0.8, 0.1, 7, 4);
}

function buildHut(t: UrzeitBuilder) {
  t.b.within(frame(v3(HUT.x, 0, HUT.z), 0.06), () => {
    for (const part of [buildSkin, buildFur, buildPoles, buildTusks, buildFlap, buildPaint, buildInside]) part(t);
    // Steine auf dem Saum
    const n = t.hi ? 40 : 14;
    for (let i = 0; i < n; i++) {
      const a = 0.46 + (i / (n - 1)) * (TAU - 0.92), s = (0.13 + hash01(i + 400) * 0.06) * (t.hi ? 1 : 1.7);
      t.b.within(frame(skin(a, 0, 0.14 + hash01(i + 410) * 0.07).setY(s * 0.45), a), () => t.pebble(v3(0, 0, 0), s * 1.15, s * 0.8, s, 400 + i));
      if (t.hi && i % 3 === 0) t.b.within(frame(skin(a + 0.06, 0, 0.32).setY(0.05), a), () => t.pebble(v3(0, 0, 0), 0.085, 0.06, 0.07, 460 + i));
    }
  });
}

// ── Hof ─────────────────────────────────────────────

/** Rahmen mit aufgespanntem Fell zum Trocknen. */
function buildRack(t: UrzeitBuilder) {
  const { b, m } = t, W = 0.72, H = 1.55;
  b.within(frame(v3(2.45, 0, 1.35), -0.62), () => {
    for (const s of [-1, 1]) {
      t.log(v3(s * W, -0.05, 0), v3(s * W * 0.97, H, -0.06), 0.036, 0.03, { mat: m.wood, tint: peeled(500 + s), seed: 500 + s, seg: 9, knots: 1 });
      t.log(v3(s * W * 0.95, -0.05, -0.62), v3(s * W * 0.97, H * 0.86, -0.05), 0.028, 0.024, { tint: bark(504 + s), seed: 504 + s, seg: 8 });
    }
    for (const [i, y] of [0.22, H - 0.12].entries()) {
      t.log(v3(-W - 0.16, y, 0.055 - y * 0.036), v3(W + 0.16, y, 0.055 - y * 0.036), 0.028, 0.026, { mat: m.wood, tint: peeled(510 + i), seed: 510 + i, seg: 8 });
      for (const s of [-1, 1]) t.square(v3(s * W * (1 - y * 0.02), y, 0.03 - y * 0.036), v3(0, 1, 0), 0.034, v3(1, 0, 0), 0.028, v3(0, 0, 1), 515 + s + i * 4, 3, 0.011);
    }
    b.within(frame(v3(0, H * 0.5, -0.005), 0, -0.036), () => hide(t, 0.62, 0.66, [0xc98349, 0xf7e7c9, 0x8c5530], 5, { hairs: 3600 }));
    if (t.hi) for (const a of [0.85, -0.85, 2.25, -2.25]) { const p = v3(Math.sin(a) * 0.66, H * 0.5 + Math.cos(a) * 0.72, 0.01); t.tube(m.rope, [p, v3(Math.sign(p.x) * W * 0.98, H * 0.5 + Math.sign(Math.cos(a)) * 0.6, 0.0)], 0.009, v3(0, 0, 1), shade(ROPE, a * 9)); }
  });
}

/** Leine mit Fischen und Kräuterbündeln. */
function buildLine(t: UrzeitBuilder) {
  const { b, m, hi } = t, p = v3(-3.12, 1.32, 0.35), q = v3(-2.35, 1.34, 2.0);
  for (const [i, e] of [p, q].entries()) {
    t.log(v3(e.x, -0.06, e.z), v3(e.x, 1.36, e.z), 0.036, 0.028, { tint: bark(530 + i), seed: 530 + i, seg: 9, rings: 6, knots: 2, bend: 0.015 });
    for (const s of [-1, 1]) t.log(v3(e.x, 1.33, e.z), v3(e.x + s * 0.09, 1.5, e.z + s * 0.03), 0.02, 0.014, { tint: bark(534 + i), seed: 534 + i + s, seg: 7 });
  }
  t.log(p.clone().lerp(q, -0.08).add(v3(0, 0.045, 0)), p.clone().lerp(q, 1.08).add(v3(0, 0.045, 0)), 0.02, 0.018, { mat: m.wood, tint: peeled(540), seed: 540, seg: 8, bend: 0.012 });
  const ry = Math.atan2(-(q.z - p.z), q.x - p.x);
  for (let i = 0; i < 7; i++) {
    const c = p.clone().lerp(q, 0.12 + i * 0.127), herb = i === 2 || i === 5, len = herb ? 0.2 : 0.12;
    t.tube(m.rope, [c.clone().add(v3(0, 0.05, 0)), c.clone().add(v3(0, -len, 0))], 0.006, v3(1, 0, 0), shade(ROPE, i));
    if (!herb) b.within(frame(c.clone().add(v3(0, -len - 0.17, 0)), ry + (hash01(i) - 0.5) * 0.7), () => fish(t, 0.32 + hash01(i + 2) * 0.05, 540 + i));
    else for (let k = 0; k < (hi ? 26 : 4); k++) {
      const d = v3((hash01(k + i) - 0.5) * 0.7, -1, (hash01(k + i + 40) - 0.5) * 0.7).normalize(), L = 0.24 + hash01(k) * 0.1;
      t.blade(m.plant, c.clone().add(v3(0, -len + 0.03, 0)), d, L, hi ? 0.022 : 0.05, v3(0.6, 0, 0.8), shade(k % 4 ? 0x8fae52 : 0xb992d8, k, 0.15), 0.8, 1.1);
    }
  }
}

/** Kleines geschnitztes Mammut, Spielzeug der Kinder; steht in jeder Epoche auf der Bank. */
export function toyMammoth(t: UrzeitBuilder) {
  const { b, m } = t;
  const c = shade(0xd9a05e, 5);
  b.blob(m.wood, v3(0, 0.075, 0), 0.05, 0.042, 0.075, c, 1, 1, 0.02, 14, 9);
  b.blob(m.wood, v3(0, 0.11, 0.065), 0.034, 0.038, 0.034, c, 2, 1, 0.02, 12, 8);
  for (const x of [-1, 1]) { for (const z of [-1, 1]) b.beam(m.wood, v3(x * 0.026, 0, z * 0.042), v3(x * 0.026, 0.06, z * 0.04), 0.024, 0.024, c); t.tube(m.stone, range(0, 1, 6).map((k) => v3(x * 0.018, 0.085 - Math.sin(k * 2.6) * 0.03, 0.09 + k * 0.05)), 0.005, v3(1, 0, 0), new THREE.Color(0xfff0d4)); }
  t.tube(m.wood, range(0, 1, 7).map((k) => v3(0, 0.1 - k * 0.075, 0.095 + Math.sin(k * 3) * 0.016)), (k) => 0.013 - k * 0.006, v3(1, 0, 0), c, { sides: 7 });
}

function buildYard(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  yard(t, 3.96, rim, (x, z, c) => {
    const path = Math.exp(-Math.pow((x - HUT.x * 0.6) / 0.6, 2)) * smoothstep(z, 1.4, 2.2);
    c.lerp(new THREE.Color(0xe8d2a6), path * 0.65);
    return 0.84 + 0.16 * smoothstep(Math.hypot(x - HUT.x, z - HUT.z), HUT.R, HUT.R + 0.7);
  });
  buildRack(t);
  buildLine(t);
  firewood(t, v3(2.72, 0.01, -0.25), Math.PI / 2 - 0.35, 7, 5, 0.6, 560);
  seat(t, v3(-1.5, 0, 2.55), 0.5, 1.0, 0.16, 600);
  b.within(frame(v3(1.22, 0.01, 2.0), 0.4), () => { basket(t, 0.21, 0.3, 610, false); basketFill(t, 0.21, 0.3, 611, [0xa8682f, 0xc4853f, 0x8a5226], 0.026); });
  b.within(frame(v3(1.62, 0.01, 2.36)), () => { basket(t, 0.16, 0.2, 620, false); basketFill(t, 0.16, 0.2, 621, [0xc22f3c, 0xa82448, 0xdb4c46]); });
  pouch(t, v3(1.72, 0.01, 1.92), 0.36, 630);
  // Reibstein mit Korn
  b.within(frame(v3(-0.78, 0.07, 2.92), 0.3), () => t.pebble(v3(0, 0, 0), 0.24, 0.075, 0.16, 640));
  t.pebble(v3(-0.74, 0.165, 2.9), 0.09, 0.04, 0.05, 643);
  // Speere und Geweih an der Hütte
  const sp = (a: number, i: number) => { const q = skin(a, 0.6, 0.14), p = skin(a + 0.05, 0, 0.5); return spear(t, v3(p.x + HUT.x, 0.01, p.z + HUT.z), v3(q.x + HUT.x, q.y + 0.1, q.z + HUT.z), 650 + i); };
  sp(0.66, 1);
  sp(0.74, 2);
  if (!hi) return;
  for (let i = 0; i < 40; i++) b.blob(m.parts.plant, v3(-0.78 + (hash01(i) - 0.5) * 0.34, 0.15 - Math.abs(hash01(i) - 0.5) * 0.06, 2.92 + (hash01(i + 60) - 0.5) * 0.17), 0.009, 0.006, 0.006, shade(0xf0c368, i, 0.15), i, 1, 0, 5, 3);
  t.b.within(frame(v3(-1.62, 0.33, 2.6), 0.9), () => toyMammoth(t));
  for (let i = 0; i < 40; i++) {
    const a = hash01(i + 9) * TAU, r = Math.sqrt(hash01(i + 70)) * 0.3;
    b.within(frame(v3(-1.35 + Math.sin(a) * r, 0.026, 2.92 + Math.cos(a) * r), hash01(i) * TAU, (hash01(i + 5) - 0.5) * 0.6), () => b.block(m.wood, 0, 0, 0, 0.013, 0.005, 0.035 + hash01(i + 6) * 0.04, shade(FRESH, i, 0.1), 'z', 0));
  }
}

/** Eine Fassung der Hütte, Ursprung = Platzmitte am Boden. */
export function wohnhausModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far);
  buildYard(t);
  buildHut(t);
  dressYard(t, 3.94, rim, 110, 110, (x, z) => Math.hypot(x - HUT.x, z - HUT.z) > HUT.R + 0.42 && !(Math.abs(x + 0.15) < 0.75 && z > 1) && !(x > 2.2 && z < 0.3 && z > -0.9));
  return t.b.build([m.soil, m.ember]);
}

/** Nachts scheint das Feuer durch die Häute: hauchdünne leuchtende Schale über der Hütte. */
function buildGlowSkin(m: UrzeitMaterials, strength: number): THREE.Mesh {
  const b = new PartBin(), warm = new THREE.Color(0xff8a30);
  b.grid(m.flame, range(0, 1, 60), range(0.02, 0.98, 12), (u, k) => {
    const a = wrap(u, k), pole = Math.pow(Math.abs(Math.cos((a * POLES) / 2)), 24);
    return { p: skin(a, k, 0.1), uv: [0, 0], c: warm, a: strength * (0.35 + 0.65 * Math.exp(-Math.pow((k - 0.34) / 0.3, 2))) * (1 - 0.5 * pole) };
  });
  const mesh = b.build([m.flame]).children[0] as THREE.Mesh;
  mesh.receiveShadow = false;
  return mesh;
}

/** Wohnhaus fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle; dazu Rauch und nachts Feuerschein. */
export function buildWohnhaus(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'wohnhaus-1', (far) => wohnhausModel(kit, far), 55);
  live(model);
  g.add(model);
  addSoftSmoke(g, daylight, anims, v3(HUT.x, HUT.H + 0.1, HUT.z), { opacity: 0.3, size: 0.75, height: 2.2 });
  const glow = daylight.nightGlow;
  if (glow > 0.12) {
    const shell = buildGlowSkin(urzeitMaterials(kit, false), 0.27 * glow);
    shell.position.set(HUT.x, 0, HUT.z);
    shell.rotation.y = 0.06;
    const light = new THREE.PointLight(0xff8e32, 9 * glow, 8, 1.6);
    light.position.set(HUT.x, 0.8, HUT.z + 1.2);
    live(shell);
    g.add(shell, light);
    anims.push((t) => { light.intensity = 9 * glow * (0.88 + 0.08 * Math.sin(t * 7.1) + 0.05 * Math.sin(t * 16.3)); });
  }
  return g;
}
