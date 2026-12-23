// Gemeinsame Teile für Bergwerke der Antike (zuerst Eisenmine, Bleimine, Goldmine, Marmorbruch): ein Berg aus einer Höhenfunktion, dessen
// Wände in Stufen brechen, gemauerte Stollenportale mit Keilsteinbogen und Loren für schiefe Ebenen. Fels, Erzhaufen und Türstöcke stehen
// in `erz.ts`, rutschendes Erz, Wasser und Schüttungen in `fliessen.ts`.
import * as THREE from 'three';
import { BRONZE, OAK, type AntikMaterials } from './antike';
import type { Antik } from './antikhof';
import { crag, noise3, tunnel } from './erz';
import { IRON_DARK } from './esse';
import { frame, pol, range, shade, TAU, v3, type V } from './teile';
import type { UrzeitBuilder } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

export interface Massif {
  /** Mitte des Netzes und Radius des Platzes, über den nichts hinausragt. */
  c: V; R: number;
  /** Höhe des Bergs an der Stelle; 0 oder weniger = kein Fels. */
  height: (x: number, z: number) => number;
  color: (p: V, up: number, mid: V) => THREE.Color;
  /** Unruhe in Metern. */
  rough?: number; sharp?: number; seed: number;
  /** Netz der Nahfassung: rundum, von außen nach innen. */
  mesh?: [number, number];
  skip?: (p: V) => boolean;
}
/** Punkt auf dem Berg (mit derselben Unruhe wie das Netz), für Bäume und Kristalle. */
export function onMassif(q: Massif, x: number, z: number): V {
  const h = q.height(x, z), p = v3(x, h, z), k = (q.rough ?? 0.5) * smoothstep(h, 0.1, 1.2);
  p.x += (noise3(p, 0.9, q.seed) - 0.5) * 2 * k; p.z += (noise3(p, 0.9, q.seed + 3) - 0.5) * 2 * k; p.y += (noise3(p, 1.7, q.seed + 6) - 0.5) * k;
  const flat = Math.hypot(p.x, p.z), max = q.R - 0.12;
  if (flat > max) { p.x *= max / flat; p.z *= max / flat; }
  return p;
}
/** Berg als Netz aus Bruchflächen. */
export function massif(t: UrzeitBuilder, q: Massif) {
  const max = q.R - 0.1, cc = q.c.x * q.c.x + q.c.z * q.c.z, [nu, nv] = q.mesh ?? [150, 52];
  // je Richtung gleich lange Schritte entlang der Oberfläche: So bleiben auch steile Wände fein, Schichten laufen scharf durch
  const rows = t.hi ? nv : 17, fine = t.hi ? 150 : 48, ways = new Map<number, { d: V; reach: number; ks: number[] }>();
  const way = (a: number) => {
    const hit = ways.get(a);
    if (hit) return hit;
    const d = pol(a, 1, 0), dot = d.x * q.c.x + d.z * q.c.z, reach = -dot + Math.sqrt(dot * dot + max * max - cc), len = [0], ks: number[] = [];
    let last = 0;
    for (let i = 0; i <= fine; i++) { const k = 1 - i / fine, h = Math.max(0, q.height(d.x * reach * k + q.c.x, d.z * reach * k + q.c.z)); if (i) len.push(len[i - 1] + Math.hypot(reach / fine, h - last)); last = h; }
    for (let j = 0, i = 1; j <= rows; j++) { const l = (j / rows) * len[fine]; while (i < fine && len[i] < l) i++; ks.push(1 - (i - 1 + (l - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1])) / fine); }
    const w = { d, reach, ks }; ways.set(a, w);
    return w;
  };
  crag(t, range(0, TAU, t.hi ? nu : 44), range(0, rows, rows), (a, j) => {
    const w = way(a), r = w.reach * Math.max(0.003, w.ks[Math.round(j)]), o = onMassif(q, w.d.x * r + q.c.x, w.d.z * r + q.c.z);
    if (o.y <= 0.02) o.y = -0.12;
    return o;
  }, { closed: true, sharp: q.sharp ?? 0.8, color: q.color, skip: (p) => p.y < -0.1 || !!q.skip?.(p) });
}
/** Höhe in Stufen brechen: `step` Meter hohe Wände, dazwischen Simse; `k` = wie stark. */
export const terrace = (h: number, step: number, k = 0.8) => { const q = h / step, i = Math.floor(q); return lerp(h, (i + smoothstep(q - i, 0.42, 0.95)) * step, k); };
/** Runder Gipfel: steile Flanken, flache Kuppe. */
export const peak = (x: number, z: number, cx: number, cz: number, r: number, h: number, e = 1.8) => h * (1 - Math.pow(Math.hypot(x - cx, z - cz) / r, e));

/** Gemauertes Stollenportal: Pfeiler aus Quadern, Bogen aus Keilsteinen, dahinter die dunkle Röhre. Ursprung = Mitte der Schwelle, Blick nach +Z. */
export function stonePortal(t: UrzeitBuilder, a: Antik, w: number, spring: number, depth: number, seed: number, tones: number[], x = a.x) {
  const { b, m } = a, W = 0.42, D = 0.62, tone = (s: number) => shade(tones[Math.abs(Math.round(s)) % tones.length], seed + s, 0.08), n = b.far ? 5 : 11, rows = b.far ? 1 : Math.round(spring / 0.36);
  for (const s of [-1, 1]) for (let j = 0; j < rows; j++) { const e = b.far || j % 2 ? 0 : 0.06; b.slab(m.marble, s > 0 ? w : -w - W - e, s > 0 ? w + W + e : -w, (j * spring) / rows, ((j + 1) * spring) / rows, -D, 0.04, tone(j + s * 5 + 9), { bev: 0.02 }); }
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI, a1 = ((i + 1) / n) * Math.PI, key = i === (n - 1) / 2, r1 = w + W, z = key ? 0.1 : 0.05, P = (q: number, r: number, zz: number) => v3(Math.cos(q) * r, spring + Math.sin(q) * r, zz), g = b.far ? 0 : 0.006, c = tone(i + 40), p0 = a0 + g, p1 = a1 - g;
    b.quad(m.marble, P(p0, w, z), P(p0, r1, z), P(p1, r1, z), P(p1, w, z), c, 1.4);
    b.quad(m.marble, P(p0, r1, z), P(p0, r1, -D), P(p1, r1, -D), P(p1, r1, z), c, 1.4, [0, 0], [0.95, 0.95]);
    b.quad(m.marble, P(p0, w, -D), P(p0, w, z), P(p1, w, z), P(p1, w, -D), c, 1.4, [0, 0], [0.7, 0.7]);
  }
  // Zwickel und Gesims fassen den Bogen zu einem Mauerblock
  const H = spring + w + W + 0.12, E = w + W, k = b.far ? 4 : 12;
  b.grid(m.ashlar, range(0, k, k), [0, 1], (i, v) => { const q = Math.PI * (1 - i / k), p = v3(Math.cos(q) * (E - 0.02), spring + Math.sin(q) * (E - 0.02), 0.0); return { p: v ? v3(p.x, H, 0) : p, uv: [p.x / 1.72, (v ? H : p.y) / 1.72], c: tone(3) }; });
  for (const s of [-1, 1]) b.quad(m.ashlar, v3(s * E, spring, s > 0 ? 0 : -depth * 0.6), v3(s * E, spring, s > 0 ? -depth * 0.6 : 0), v3(s * E, H, s > 0 ? -depth * 0.6 : 0), v3(s * E, H, s > 0 ? 0 : -depth * 0.6), tone(3), 1.72);
  // Wangen hinter den Pfeilern bis in den Fels, sonst sieht man seitlich hinter das Portal
  for (const s of [-1, 1]) { const f = -D, k0 = -depth * 0.75; b.quad(m.ashlar, v3(s * E, 0, s > 0 ? f : k0), v3(s * E, 0, s > 0 ? k0 : f), v3(s * E, spring, s > 0 ? k0 : f), v3(s * E, spring, s > 0 ? f : k0), tone(3), 1.72); }
  b.slab(m.marble, -E - 0.12, E + 0.12, H, H + 0.16, -depth * 0.6, 0.16, tone(5), { bev: 0.025, under: true });
  tunnel(t, w, spring + w * 0.98, -D + 0.05, -depth, tones[0], x, seed + 90);
  b.slab(m.marble, -w - W - 0.1, w + W + 0.1, -0.05, 0.05, -0.2, 0.5, tone(77), { bev: 0.02 });
}

// ── Lore ────────────────────────────────────────────

/** Fahrgestell für eine schiefe Ebene: Keilrahmen, damit der Kasten waagerecht steht. Ursprung = Schiene unter der Wagenmitte, talwärts = +Z, `m` = Gefälle je Meter. */
export const LORE = { w: 0.98, len: 1.16, h: 0.52, base: 0.5, wheel: 0.2, gauge: 0.4 };
export const loreFloor = (fall: number) => fall * LORE.base + LORE.wheel + 0.15;
export function loreFrame(b: Antik['b'], m: AntikMaterials, fall: number, seed: number) {
  const top = loreFloor(fall) - 0.04, L = LORE;
  for (const s of [-1, 1]) {
    const x = s * L.gauge;
    b.beam(m.wood, v3(x, top, -L.len / 2), v3(x, top, L.len / 2), 0.09, 0.09, shade(OAK, seed + s), { bevel: 0.15 });
    b.beam(m.wood, v3(x, L.wheel + fall * L.base, -L.base - 0.1), v3(x, L.wheel - fall * L.base, L.base + 0.1), 0.09, 0.1, shade(OAK, seed + s + 4), { bevel: 0.15 });
    b.beam(m.wood, v3(x, L.wheel - fall * L.base, L.base), v3(x, top, L.base), 0.09, 0.09, shade(OAK, seed + s + 8), { bevel: 0.15 });
    for (const f of [-1, 1]) b.within(frame(v3(s * (L.gauge + 0.06), L.wheel - fall * f * L.base, f * L.base), 0, 0, Math.PI / 2), () => {
      b.lathe(m.bronze, [[0.001, -0.04], [L.wheel, -0.04], [L.wheel + (s > 0 ? 0 : 0), 0.04], [0.001, 0.04]], 20, (_q, i) => shade(IRON_DARK, seed + i, 0.05));
      if (!b.far) b.lathe(m.gold, [[0.001, -0.06], [0.06, -0.06], [0.06, 0.06], [0.001, 0.06]], 10, () => new THREE.Color(BRONZE));
    });
  }
  for (const z of [-0.4, 0.4]) b.beam(m.wood, v3(-L.gauge, top, z), v3(L.gauge, top, z), 0.08, 0.08, shade(OAK, seed + z * 9), { bevel: 0.15 });
}
/** Offener Kasten mit Eisenbändern; Ursprung = vordere Bodenkante (Drehachse beim Kippen), der Kasten liegt bei z < 0. Vorn ist die Klappe schräg. */
export function loreBox(b: Antik['b'], m: AntikMaterials, seed: number, color = 0xb8402e) {
  const L = LORE, W = L.w / 2, n = b.far ? 1 : 3;
  b.slab(m.wood, -W, W, 0, 0.05, -L.len, 0, shade(OAK, seed), { bev: 0, under: true });
  for (let i = 0; i < n; i++) {
    const y0 = 0.05 + (i * (L.h - 0.05)) / n, y1 = 0.05 + ((i + 1) * (L.h - 0.05)) / n - (b.far ? 0 : 0.008), c = i === n - 1 ? new THREE.Color(color) : shade(OAK, seed + i * 3, 0.1);
    for (const s of [-1, 1]) b.slab(m.wood, s > 0 ? W - 0.05 : -W, s > 0 ? W : -W + 0.05, y0, y1, -L.len, 0, c, { bev: 0.006 });
    b.slab(m.wood, -W, W, y0, y1, -L.len, -L.len + 0.05, c, { bev: 0.006 });
    if (i < n - 1 || b.far) b.slab(m.wood, -W, W, y0, b.far ? L.h * 0.66 : y1, -0.05, 0, c, { bev: 0.006 });
  }
  if (!b.far) for (const s of [-1, 1]) for (const z of [-0.12, -L.len + 0.14]) b.slab(m.bronze, s * W - 0.012, s * W + 0.012, 0, L.h + 0.01, z - 0.03, z + 0.03, new THREE.Color(IRON_DARK), { bev: 0 });
}
/** Lage eines Punkts auf dem Weg `p`→`q`. */
export const between = (p: V, q: V, k: number) => p.clone().lerp(q, clamp(k, 0, 1));
