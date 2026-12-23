// Gemeinsame Teile für Wasserbauten der Antike (zuerst Wasserrad und Mühle): Aquädukt auf Bögen mit offener Rinne und fallende Tropfen.
// Das fließende Wasser selbst legt der Aufrufer mit `ribbon` aus `fliessen.ts` darüber.
import * as THREE from 'three';
import { live, type Anim } from '../models';
import { BAND, marble } from './antike';
import type { Antik } from './antikhof';
import { pick, range, v3, type V } from './teile';
import { hash01 } from './kit';

/** Warmer Kalkstein der Wasserbauten. */
export const STONE = [0xeddcba, 0xe2cda4, 0xf3e6c9, 0xd9c298, 0xe8d4ae];

export interface Aqueduct {
  /** Pfeiler von x0 bis x1 (entlang +X), Fuß auf Höhe y. */
  piers: Array<[number, number, number]>;
  /** Oberkante der Bögen; darauf liegt die Rinne. */
  top: number;
  /** Dicke der Mauer und lichte Breite der Rinne. */
  T: number; w: number;
  /** Rinne von x0 bis x1. */
  from: number; to: number;
  seed: number;
}
/** Höhe des Wassers über `top`. */
export const AQUEDUCT_WATER = 0.25;

/** Aquädukt entlang +X um z = 0: Pfeiler, Bögen aus Keilsteinen, Gesims und Rinne. */
export function aqueduct(a: Antik, q: Aqueduct) {
  const { b, m } = a, h = q.T / 2, ring = 0.2, tone = (s: number) => pick(STONE, q.seed + s);
  for (const [i, [x0, x1, y]] of q.piers.entries()) {
    const rows = b.far ? 1 : Math.max(1, Math.round((q.top - y) / 0.42)), dy = (q.top - y) / rows;
    for (let j = 0; j < rows; j++) {
      const split = x0 + (x1 - x0) * (j % 2 ? 0.42 : 0.6), k = hash01(q.seed + i * 40 + j) * 0.012;
      if (b.far) b.slab(m.ashlar, x0, x1, y, q.top, -h, h, new THREE.Color(0xecdcbc), { tile: 1.72 });
      else for (const [p, r, s] of [[x0, split - 0.006, 1], [split + 0.006, x1, 2]]) b.slab(m.marble, p, r, y + j * dy, y + (j + 1) * dy - 0.004, -h - k, h + k, tone(i * 31 + j * 3 + s), { bev: 0.016 });
    }
    // Kämpfer, auf dem die Bögen ansetzen
    const spring = Math.max(...[q.piers[i - 1] && (x0 - q.piers[i - 1][1]) / 2, q.piers[i + 1] && (q.piers[i + 1][0] - x1) / 2].filter((r): r is number => !!r).map((r) => q.top - r - ring - 0.08), -9);
    if (spring > y) b.slab(m.marble, x0 - 0.06, x1 + 0.06, spring - 0.1, spring, -h - 0.07, h + 0.07, marble(q.seed + i), { bev: 0.014, under: true });
  }
  for (let i = 0; i < q.piers.length - 1; i++) {
    const x0 = q.piers[i][1], x1 = q.piers[i + 1][0], r = (x1 - x0) / 2, c = (x0 + x1) / 2, y = q.top - r - ring - 0.08, n = b.far ? 5 : 2 * Math.round(r * 5) + 1, P = (g: number, k: number, z: number) => v3(c - Math.cos(g) * k, y + Math.sin(g) * k, z);
    for (let j = 0; j < n; j++) {
      const e = b.far ? 0 : 0.006, g0 = (j / n) * Math.PI + e, g1 = ((j + 1) / n) * Math.PI - e, t = tone(i * 50 + j + 200), out = h + (b.far ? 0 : 0.025);
      b.quad(m.marble, P(g1, r, h), P(g0, r, h), P(g0, r, -h), P(g1, r, -h), t, 1.4, [0, 0], [0.74, 0.74]);
      for (const f of [1, -1]) {
        const k = [P(g0, r, f * out), P(g1, r, f * out), P(g1, r + ring, f * out), P(g0, r + ring, f * out)];
        b.quad(m.marble, k[f > 0 ? 1 : 0], k[f > 0 ? 0 : 1], k[f > 0 ? 3 : 2], k[f > 0 ? 2 : 3], t, 1.4);
      }
    }
    // Zwickel darüber
    const k = b.far ? 4 : 14;
    for (const f of [1, -1]) b.grid(m.ashlar, range(0, k, k), [0, 1], (j, v) => { const p = P((j / k) * Math.PI, r, f * h); return { p: v ? p.setY(q.top) : p, uv: [p.x / 1.72, p.y / 1.72], c: new THREE.Color(0xecdcbc) }; }, { flip: f < 0 });
  }
  // Gesims und Rinne
  const { from, to } = q, L = to - from, n = b.far ? 1 : Math.max(1, Math.round(L / 0.8));
  for (let i = 0; i < n; i++) {
    const x0 = from + (i * L) / n + (i ? 0.004 : 0), x1 = from + ((i + 1) * L) / n - (i < n - 1 ? 0.004 : 0);
    b.slab(m.marble, x0, x1, q.top, q.top + 0.1, -h - 0.09, h + 0.09, tone(i + 300), { bev: 0.014, under: true });
    for (const f of [-1, 1]) b.slab(m.marble, x0, x1, q.top + 0.1, q.top + 0.36, f > 0 ? q.w / 2 : -h - 0.01, f > 0 ? h + 0.01 : -q.w / 2, tone(i * 2 + f + 330), { bev: 0.018 });
  }
  if (!b.far) for (const f of [1, -1]) { const z = f * (h + 0.013), [p, r] = f > 0 ? [from, to] : [to, from]; b.band(m.paint, v3(p, q.top + 0.13, z), v3(r, q.top + 0.13, z), v3(r, q.top + 0.29, z), v3(p, q.top + 0.29, z), BAND.meander, L / 0.18); }
  b.quad(m.marble, v3(from, q.top + 0.11, q.w / 2), v3(to, q.top + 0.11, q.w / 2), v3(to, q.top + 0.11, -q.w / 2), v3(from, q.top + 0.11, -q.w / 2), new THREE.Color(0x8fa9a4));
}

/** Tropfen, die fallen: `from(i, s)` = Ort des Tropfens `i` nach `s` Sekunden oder null; jeder Tropfen läuft alle `every` Sekunden neu. */
export function drops(g: THREE.Object3D, anims: Anim[], n: number, size: number, every: number, at: (i: number, start: number, s: number) => V | null) {
  const o = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xd9eef5, roughness: 0.15, envMapIntensity: 1 }), n), q = new THREE.Object3D();
  o.frustumCulled = false; live(o); g.add(o);
  const step = (t: number) => {
    for (let i = 0; i < n; i++) {
      const k = t + (i / n + hash01(i + 5) * 0.3) * every, s = ((k % every) + every) % every, p = at(i, t - s, s), r = p ? size * (0.55 + hash01(i) * 0.8) : 0.0001;
      if (p) q.position.copy(p);
      q.scale.set(r, r * 1.5, r); q.updateMatrix(); o.setMatrixAt(i, q.matrix);
    }
    o.instanceMatrix.needsUpdate = true;
  };
  step(0); anims.push(step);
}

export interface BucketWater {
  /** Nabe des Rads, Radius, lichte Breite des Wassers, Zahl der Schaufeln (wie bei `bucketWheel`). */
  at: V; R: number; w: number; n: number;
  /** Drehung in rad/s; das Rad dreht oben nach +Z. */
  spin: number;
  /** Winkel ab dem Scheitel, zwischen denen der Strahl eine Schaufel füllt; wie voll sie wird (Anteil der Zelle). */
  fill: [number, number]; full: number;
  /** Höhe, auf der das Wasser unten ankommt. */
  floor: number;
}
/**
 * Wasser in den Schaufeln eines oberschlächtigen Rads (`bucketWheel` mit geschlossenem Boden): Es liegt waagrecht in jeder Schaufel, sinkt
 * mit ihr, läuft über die Kante, sobald sie sich neigt, und fällt von dort frei hinab. Schaufeln, die wieder aufsteigen, sind leer.
 * `calm` = Wasser in den Schaufeln, `fall` = Material des Schleiers (muss mit `speed` Metern je Sekunde ziehen).
 */
export function bucketWater(g: THREE.Object3D, anims: Anim[], o: BucketWater, calm: THREE.Material, fall: THREE.Material, speed: number) {
  type P2 = [number, number];
  const { R, n, spin } = o, gap = (Math.PI * 2) / n, STEPS = 480, CELL = 7, ROWS = 14, TIME = 0.62, polar = (a: number, r: number): P2 => [Math.sin(a) * r * R, Math.cos(a) * r * R];
  // Zelle zwischen zwei Schaufelbrettern im Schnitt (z, y): Innenkante, Lippe, Lippe des Bretts dahinter, dessen Innenkante, Boden
  const cell = (a: number): P2[] => [polar(a, 0.8), polar(a - 0.2, 0.99), polar(a - gap - 0.2, 0.99), polar(a - gap, 0.8), ...range(a - gap, a, CELL).slice(1, -1).map((e) => polar(e, 0.8))];
  const below = (c: P2[], h: number): P2[] => c.flatMap((p, i) => { const q = c[(i + 1) % c.length], out: P2[] = p[1] <= h ? [p] : []; if (p[1] <= h !== q[1] <= h) { const k = (h - p[1]) / (q[1] - p[1]); out.push([p[0] + (q[0] - p[0]) * k, h]); } return out; });
  const area = (c: P2[]) => Math.abs(c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  // Tabelle über den Winkel: Menge, Spiegel und seine Enden
  const table: Array<{ v: number; h: number; z0: number; z1: number }> = []; let v = 0;
  const most = o.full * area(cell(Math.PI / 2));
  for (let i = 0; i < STEPS; i++) {
    const a = (i / STEPS) * Math.PI * 2, c = cell(a), lip = Math.min(c[1][1], c[2][1]), low = Math.min(...c.map((p) => p[1]));
    if (a >= o.fill[0] && a <= o.fill[1]) v = Math.max(v, (most * (a - o.fill[0])) / (o.fill[1] - o.fill[0]));
    v = Math.min(v, area(below(c, lip)));
    let lo = low, hi = Math.max(low, lip); for (let k = 0; k < 18; k++) { const h = (lo + hi) / 2; if (area(below(c, h)) < v) lo = h; else hi = h; }
    const top = below(c, hi).filter((p) => Math.abs(p[1] - hi) < 1e-6).map((p) => p[0]); table.push({ v, h: hi, z0: top.length ? Math.min(...top) : c[0][0], z1: top.length ? Math.max(...top) : c[0][0] });
  }
  const row = (a: number) => table[Math.floor((((a / (Math.PI * 2)) % 1) + 1) * STEPS) % STEPS];
  // Wie viel gerade überläuft, 0 bis 1 (nur auf der sinkenden Seite)
  const spill = (a: number) => { const e = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); return e < o.fill[1] || e > Math.PI ? 0 : THREE.MathUtils.clamp(((row(e - 0.05).v - row(e + 0.05).v) / most) * 6, 0, 1); };
  const sheet = (cols: number, rows: number, mat: THREE.Material, closed: boolean) => {
    const index: number[] = []; for (let k = 0; k < n; k++) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const p = k * (rows + 1) * (cols + 1) + j * (cols + 1) + i; index.push(p, p + cols + 1, p + 1, p + 1, p + cols + 1, p + cols + 2); }
    const count = n * (rows + 1) * (cols + 1), geo = new THREE.BufferGeometry(), pos = new Float32Array(count * 3), uv = new Float32Array(count * 2), normal = new Float32Array(count * 3); if (!closed) for (let i = 0; i < count; i++) normal[i * 3 + 1] = 1;
    for (const [name, arr, size] of [['position', pos, 3], ['uv', uv, 2], ['normal', normal, 3]] as const) geo.setAttribute(name, new THREE.BufferAttribute(arr, size)); geo.setIndex(index);
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.receiveShadow = true; m.position.copy(o.at); live(m); g.add(m);
    return { pos, uv, normal, done: () => { for (const k of ['position', 'uv', 'normal']) geo.getAttribute(k).needsUpdate = true; } };
  };
  const pools = sheet(1, 1, calm, false), SIDES = 8, falls = sheet(SIDES, ROWS, fall, true), floor = o.floor - o.at.y;
  const step = (t: number) => {
    for (let k = 0; k < n; k++) {
      const a = k * gap + ((t * spin) % (Math.PI * 2)), q = row(a), wet = q.v > most * 0.02 ? 1 : 0;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const p = k * 4 + j * 2 + i, x = (i - 0.5) * o.w * wet, z = j ? q.z1 : q.z0; pools.pos.set([x, q.h, z], p * 3); pools.uv.set([x + 3 + k, z - q.z0], p * 2); }
      for (let j = 0; j <= ROWS; j++) {
        // Wasser, das vor `s` Sekunden über die Kante lief: Die Kante stand da noch höher, seitdem fällt es
        const s = (j / ROWS) * TIME, e = a - spin * s, [lz, ly] = polar(e - 0.2, 1.0), vz = Math.cos(e - 0.2) * spin * R, vy = -Math.sin(e - 0.2) * spin * R, z = lz + vz * s, y = Math.max(floor, ly + vy * s - 4.9 * s * s), f = spill(e), half = (o.w / 2) * Math.sqrt(f), th = 0.02 * f;
        for (let i = 0; i <= SIDES; i++) { const r = (i / SIDES) * Math.PI * 2, p = (k * (ROWS + 1) + j) * (SIDES + 1) + i, x = -Math.cos(r) * half; falls.pos.set([x, y, z + Math.sin(r) * th], p * 3); falls.uv.set([x + k, s * speed], p * 2); falls.normal.set([-Math.cos(r) * 0.3, 0.1, Math.sin(r)], p * 3); }
      }
    }
    pools.done(); falls.done();
  };
  step(0); anims.push(step);
}
