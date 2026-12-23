// Gemeinsames für die Äcker der Flur (`flur.ts`, `mittelflur.ts`): Farben des Getreides, Rand, Ackererde, Blumen, Grenzsteine.
import * as THREE from 'three';
import { hash01 } from './kit';
import { range, shade, soft, TAU, v3 } from './teile';
import { boulder, type UrzeitBuilder } from './urzeit';

const { smoothstep } = THREE.MathUtils;

export const GOLD = [0xf2c04e, 0xe8ae3e, 0xf8d06a, 0xdca03a], EAR = [0xffd468, 0xf6bf4c, 0xffe08a, 0xeeb046], GREEN = [0x8fb048, 0x7ba23e, 0xa3bf58];

/** Abstand zum Rand eines Ackers: Rechteck mit runden Ecken, von Hand gezogen. */
export const field = (w: number, d: number, seed: number) => (x: number, z: number) => {
  const r = 1.6, qx = Math.max(0, Math.abs(x) - w / 2 + r), qz = Math.max(0, Math.abs(z) - d / 2 + r);
  return Math.min(r - Math.hypot(qx, qz), w / 2 - Math.abs(x), d / 2 - Math.abs(z)) - 0.15 - soft(x * 0.7 + 50, z * 0.7 + 50, seed) * 0.5;
};

/** Ackererde, die am Rand unregelmäßig ins Gras ausläuft. */
export function soil(t: UrzeitBuilder, w: number, d: number, inside: (x: number, z: number) => number, color: number) {
  const { b, m, hi } = t, step = hi ? 0.4 : 2, base = new THREE.Color(color);
  b.grid(m.soil, range(-w / 2, w / 2, Math.round(w / step)), range(-d / 2, d / 2, Math.round(d / step)), (x, nz) => {
    const z = -nz, e = Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z));
    return { p: v3(x, 0.02, z), uv: [x * 0.7, z * 0.7], c: base.clone().multiplyScalar(0.9 + 0.2 * soft(x * 1.2 + 20, z * 1.2 + 20, 82)), a: smoothstep(inside(x, z), -0.35, 0.5) * smoothstep(e, 0, 0.3) };
  });
}

/** Mohn, Kornblumen und Kamille am Ackerrand. */
export function flowers(t: UrzeitBuilder, w: number, d: number, inside: (x: number, z: number) => number, n: number, h: number, seed: number) {
  const { b, m, hi } = t;
  for (let i = 0; i < n; i += hi ? 1 : 4) {
    const s = seed + i * 4, x = (hash01(s) - 0.5) * w, z = (hash01(s + 1) - 0.5) * d, e = inside(x, z);
    if (e < 0.05 || (e > 1.1 && i % 5)) continue;
    const c = [0xe23a26, 0xe8432c, 0x4a62d4, 0xfaf3e2][i % 4], p = v3(x, h * (0.98 + hash01(s + 2) * 0.2), z);
    if (!hi) { b.blob(m.plant, p, 0.13, 0.07, 0.13, new THREE.Color(c), i, 1, 0, 5, 3); continue; }
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + i; t.blade(m.plant, p, v3(Math.sin(a), 0.4, Math.cos(a)).normalize(), 0.08, 0.08, v3(0, 1, 0), shade(c, s + k, 0.12), 0.95, 1.1); }
  }
}

/** Grenzsteine an den Ecken, nach altem Brauch weiß getüncht. */
export const corners = (t: UrzeitBuilder, w: number, d: number, seed: number) => { for (const s of [-1, 1]) for (const f of [-1, 1]) boulder(t, v3(s * (w / 2 - 0.5), 0.16, f * (d / 2 - 0.5)), 0.34, 0.42, 0.3, seed + s + f * 3, { moss: 0.3 }); };
