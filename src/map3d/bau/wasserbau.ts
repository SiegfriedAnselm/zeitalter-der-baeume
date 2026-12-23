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
