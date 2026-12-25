// Gemeinsame Teile aus Fasern (zuerst Seilerei und Fischer), gedacht auch für Weberei, Werft und spätere Fischer:
// geschlagene Seile, Seilringe, Seiltrommeln, gekämmte Faserzöpfe, Netze und geflochtene Reusen.
import * as THREE from 'three';
import { log, POLE, type Ctx } from './jungstein';
import { hash01 } from './kit';
import { frame, pol, range, shade, TAU, v3, type V } from './teile';
import { peeled, ROPE, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;
const X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);

export const FIBER = [0xf3d79a, 0xe6c27c, 0xfbe6b8, 0xd8b06c];
export const DYES = { red: 0xc4562f, teal: 0x6f9a8c, sun: 0xe6a63c, plain: ROPE };

/** Geschlagenes Seil aus drei Litzen, vom Ursprung entlang +X; `R` = halbe Dicke. */
export function laidRope(t: UrzeitBuilder, len: number, R: number, tones: [number, number, number], pitch: number, seed: number) {
  const { m, hi } = t;
  if (!hi) { t.tube(m.rope, [v3(0, 0, 0), v3(len, 0, 0)], R, Y, new THREE.Color(tones[0]), { sides: 4 }); return; }
  const n = Math.round((len / pitch) * 11);
  for (const i of [0, 1, 2]) t.tube(m.rope, range(0, 1, n).map((k) => { const a = (k * len * TAU) / pitch + (i * TAU) / 3; return v3(k * len, Math.sin(a) * R * 0.53, Math.cos(a) * R * 0.53); }), R * 0.56, Y, shade(tones[i], seed + i, 0.07), { sides: 6, vScale: 0.32 / R });
}

/** Aufgeschossener Seilring am Boden: `layers` Lagen hoch, zwei Windungen breit; mit `tail` läuft ein Ende lose aus. */
export function ropePile(t: UrzeitBuilder, at: V, R: number, r: number, layers: number, color: number, seed: number, tail = true) {
  const { b, m, hi } = t, c = shade(color, seed, 0.05);
  b.within(frame(at, hash01(seed) * TAU), () => {
    if (!hi) { b.lathe(m.rope, [[R + r, 0], [R + r, layers * r * 1.8], [R - r * 3, layers * r * 1.8], [R - r * 3, 0.02]], 18, () => c); return; }
    for (const q of [0, 1]) {
      const n = layers * 22, RR = R - q * r * 2.02;
      const pts = range(0, n, n).map((i) => pol((i / 22) * TAU + q, RR * (1 + 0.035 * Math.sin(Math.floor(i / 22) * 2.3 + seed + q)) + 0.012 * Math.sin(i * 0.9 + q), r + (i / 22) * r * 1.8));
      if (!q && tail) pts.unshift(...range(0, 1, 6).slice(0, 6).map((k) => v3(R * (1 - k) * 1.1 + 0.02, r, R + (1 - k) * (1 - k) * 0.35)));
      t.tube(m.rope, pts, r, Y, c, { sides: 6, vScale: 0.17 / r });
    }
    // Drei Bindungen halten den Ring zusammen
    for (const a of [0.7, 2.8, 4.9]) { const H = layers * r * 1.8 + r; t.tube(m.rope, range(0, TAU, 14).slice(0, 14).map((f) => pol(a, R - r + Math.sin(f) * r * 2.3, H / 2 + Math.cos(f) * (H / 2 + 0.012))), 0.012, pol(a + Math.PI / 2, 1, 0), shade(0xb5482c, a), { sides: 4, closed: true }); }
  });
}

/** Seiltrommel: zwei Holzscheiben auf einer Achse (entlang X), dazwischen dicht gewickeltes Seil. Liegt auf dem Boden, Radius der Scheiben `R`. */
export function spool(t: UrzeitBuilder, x: Ctx, at: V, ry: number, R: number, L: number, color: number, seed: number) {
  const { b, m, hi } = t, r = 0.036, c = shade(color, seed, 0.05);
  b.within(frame(at, ry), () => {
    b.within(frame(v3(0, R, 0)), () => {
      log(x, v3(-L / 2 - 0.22, 0, 0), v3(L / 2 + 0.22, 0, 0), 0.05, 0.05, POLE, seed, 0, 'both');
      for (const s of [-1, 1]) b.within(frame(v3((s * L) / 2, 0, 0), hash01(seed + s) * 0.01, 0, Math.PI / 2), () => {
        b.lathe(m.wood, [[0.001, -0.035], [R * 0.96, -0.035], [R, -0.02], [R, 0.02], [R * 0.96, 0.035], [0.001, 0.035]], hi ? 26 : 18, (a, k) => shade([0xdfb47c, 0xe9bd82, 0xd2a267][Math.floor((a / TAU) * 6) % 3], Math.floor((a / TAU) * 6) + seed, k === 2 || k === 3 ? 0.16 : 0.08));
        if (hi) for (const f of [-1, 1]) for (const px of [-R * 0.42, R * 0.42]) b.block(m.wood, px, f * 0.047, 0, 0.075, 0.03, R * 1.5, shade(0xb58a58, seed + px, 0.1), 'z', 0.15);
      });
      if (!hi) { b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(m.rope, [[R * 0.74, -L / 2], [R * 0.74, L / 2]], 18, () => c)); return; }
      const turns = Math.floor((L - 0.08) / (r * 2)), n = turns * 18;
      t.tube(m.rope, range(0, n, n).map((i) => { const a = (i / 18) * TAU; return v3(lerp(-L / 2 + 0.06, L / 2 - 0.06, i / n), Math.sin(a) * R * 0.72, Math.cos(a) * R * 0.72); }), r, X, c, { sides: 5, vScale: 4.5 });
    });
    for (const s of [-1, 1]) t.pebble(v3(s * L * 0.5, 0.04, 0.2), 0.08, 0.06, 0.07, seed + s);
  });
}

/** Gekämmter Faserzopf, über eine Stange gelegt: hängt vom Ursprung nach unten, oben mit einer Schnur gefasst. */
export function tress(t: UrzeitBuilder, len: number, r: number, color: number | null, seed: number, blades = 70) {
  const { b, m, hi } = t, tone = (i: number) => (color === null ? shade(FIBER[Math.floor(hash01(seed + i) * 4)], seed + i, 0.1) : shade(color, seed + i, 0.16));
  const rad = (k: number) => r * (0.62 + 0.55 * smoothstep(k, 0.1, 0.4) - 0.25 * smoothstep(k, 0.6, 1)) * (1 - 0.3 * Math.exp(-Math.pow((k - 0.13) / 0.05, 2)));
  b.grid(m.straw, range(0, TAU, hi ? 12 : 4), hi ? range(1, 0, 9) : [1, 0.45, 0.13, 0], (a, k) => ({ p: v3(Math.sin(a) * rad(k) * (1 + (hi ? 0.1 * Math.sin(a * 4 + seed) : 0)), 0.03 - k * len * 0.9, Math.cos(a) * rad(k) * 0.62), uv: [a * r * 2, k * len], c: tone(Math.floor(a * 2)), s: 0.86 }), { closed: true });
  if (!hi) return;
  for (let i = 0; i < blades; i++) {
    const s = seed + 60 + i * 5, a = hash01(s) * TAU, k = Math.pow(hash01(s + 1), 0.7) * 0.72 + 0.06, p = v3(Math.sin(a) * rad(k) * 1.04, 0.03 - k * len * 0.9, Math.cos(a) * rad(k) * 0.66), L = len * (0.24 + hash01(s + 2) * 0.16);
    t.blade(m.plant, p, v3((hash01(s + 3) - 0.5) * 0.2 + Math.sin(a) * 0.05, -1, (hash01(s + 4) - 0.5) * 0.12).normalize(), L, 0.02, v3(Math.sin(a), 0, Math.cos(a)), tone(i), 0.95, 1.12);
  }
  t.coil(v3(0, 0.03 - 0.13 * len * 0.9, 0), Y, rad(0.13) * 0.86, 4, 0.012, seed);
}

/** Geknüpftes Netz auf einer Fläche `at(u, v)` (u 0…1 quer, v 0…1 nach unten), Rautenmaschen der Weite `cell`; oben Schwimmer aus Rinde, unten Netzsenker aus Stein. */
export function net(t: UrzeitBuilder, at: (u: number, v: number) => V, W: number, H: number, cell: number, color: number, seed: number, o: { floats?: number; sinkers?: number } = {}) {
  const { b, m, hi } = t, c0 = hi ? cell : cell * 3.4, nu = Math.max(2, Math.round(W / c0)), nv = Math.max(2, Math.round(H / c0)), w = hi ? 0.013 : 0.045;
  const node = (i: number, j: number) => at(i / nu, j / nv);
  for (let j = 0; j < nv; j++) for (let i = 0; i <= nu; i++) {
    if ((i + j) % 2) continue;
    for (const d of [-1, 1]) {
      if (i + d < 0 || i + d > nu) continue;
      const p = node(i, j), q = node(i + d, j + 1), side = v3((q.y - p.y) || 0.01, 0, 0), dir = q.clone().sub(p).normalize(), n = at(Math.min(1, i / nu + 0.01), j / nv).sub(at(Math.max(0, i / nu - 0.01), j / nv)).cross(at(i / nu, Math.min(1, j / nv + 0.01)).sub(at(i / nu, Math.max(0, j / nv - 0.01)))).normalize();
      side.crossVectors(dir, n).normalize().multiplyScalar(w / 2);
      const c = shade(color, seed + i * 7 + j * 3 + d, 0.16);
      b.quad(m.hide, p.clone().sub(side), p.clone().add(side), q.clone().add(side), q.clone().sub(side), c, 0.4);
      if (!hi) b.quad(m.hide, p.clone().add(side), p.clone().sub(side), q.clone().sub(side), q.clone().add(side), c, 0.4);
    }
  }
  // Randleinen
  const n = hi ? 22 : 5;
  for (const v of [0, 1]) t.tube(m.rope, range(0, 1, n).map((u) => at(u, v)), hi ? 0.016 : 0.022, v3(0.1, 0.2, 1), shade(ROPE, seed + v), { sides: hi ? 5 : 3 });
  if (!hi) return;
  for (let i = 0; i < (o.floats ?? 0); i++) { const p = at((i + 0.5) / o.floats!, 0); b.blob(m.wood, p.add(v3(0, -0.01, 0.02)), 0.075, 0.032, 0.04, shade(i % 3 ? 0xd9a066 : 0xc4562f, seed + i, 0.1), seed + i, 0.8, 0.02, 10, 6); }
  for (let i = 0; i < (o.sinkers ?? 0); i++) { const p = at((i + 0.5) / o.sinkers!, 1); t.pebble(p.add(v3(0, -0.05, 0)), 0.05, 0.045, 0.035, seed + 40 + i); t.coil(p, X, 0.045, 1, 0.007, i); }
}

/** Geflochtene Fischreuse: Öffnung im Ursprung, läuft entlang +Z spitz zu, innen der Trichter. */
export function fishTrap(t: UrzeitBuilder, local: THREE.Matrix4, L: number, R: number, seed: number) {
  const { b, m, hi } = t, rad = (k: number) => R * (1 - 0.2 * k - 0.62 * smoothstep(k, 0.55, 1)), withy = (i: number) => shade([0xcf9d5c, 0xb98548, 0xdab583][i % 3], seed + i, 0.12);
  b.within(local, () => {
    if (!hi) {
      b.grid(m.wood, range(0, TAU, 7), [0, 0.55, 1], (a, k) => ({ p: v3(Math.sin(a) * rad(k), Math.cos(a) * rad(k), k * L), uv: [a, k], c: withy(1) }), { closed: true, flip: true });
      b.grid(m.wood, range(0, TAU, 7), [0.001, 1], (a, k) => ({ p: v3(Math.sin(a) * rad(0) * k, Math.cos(a) * rad(0) * k, 0.02 + (1 - k) * 0.2), uv: [a, k], c: new THREE.Color(0x7a5434) }), { closed: true });
      return;
    }
    const ribs = 14, rings = Math.round(L / 0.075);
    for (let i = 0; i < ribs; i++) { const a = (i / ribs) * TAU; t.tube(m.wood, [...range(0, 1, 7).map((k) => v3(Math.sin(a) * rad(k), Math.cos(a) * rad(k), k * L)), v3(Math.sin(a) * 0.05, Math.cos(a) * 0.05, L + 0.14)], 0.011, Y, withy(i), { sides: 4, vScale: 1.2 }); }
    for (let j = 0; j <= rings; j++) { const k = j / rings, r = rad(k) + 0.004; t.tube(m.wood, range(0, TAU, 20).slice(0, 20).map((a, i) => v3(Math.sin(a) * (r + (i % 2 ? 0.01 : -0.006)), Math.cos(a) * (r + (i % 2 ? 0.01 : -0.006)), k * L)), j ? 0.009 : 0.021, Z, withy(j + 5), { sides: 4, closed: true, vScale: 1.2 }); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; t.tube(m.wood, [0, 0.5, 1].map((k) => v3(Math.sin(a) * lerp(R * 0.98, R * 0.26, k), Math.cos(a) * lerp(R * 0.98, R * 0.26, k), k * L * 0.42)), 0.009, Y, withy(i + 9), { sides: 3, vScale: 1.2 }); }
    t.coil(v3(0, 0, L + 0.06), Z, 0.06, 5, 0.014, seed);
  });
}

/** Strickleiter, hängt vom Ursprung herab. */
export function ropeLadder(t: UrzeitBuilder, h: number, w: number, seed: number) {
  const n = Math.round(h / 0.27);
  for (const s of [-1, 1]) t.tube(t.m.rope, range(0, 1, t.hi ? 12 : 1).map((k) => v3((s * w) / 2 + (t.hi ? 0.01 * Math.sin(k * 20 + s) : 0), -k * h, 0)), 0.02, Z, shade(ROPE, seed + s), { sides: t.hi ? 5 : 3 });
  for (let i = 0; i < n; i++) { const y = -(i + 0.7) * 0.27; t.log(v3(-w / 2 - 0.06, y, 0), v3(w / 2 + 0.06, y, 0), 0.022, 0.021, { mat: t.m.wood, tint: peeled(seed + i), seed: seed + i, seg: 7, rings: 2 }); for (const s of [-1, 1]) t.coil(v3((s * w) / 2, y, 0), X, 0.026, 3, 0.012, i + s); }
}
