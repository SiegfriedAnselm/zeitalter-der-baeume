// Gemeinsame Teile rund ums Salz (zuerst Pökelei und Salzsiederei der Bronzezeit), gedacht auch für Räucherei und Metzgerei:
// Salzhaufen und Salzkörbe, rieselndes Salz, Schinken in drei Zuständen, verschlossene Pökeltöpfe.
import * as THREE from 'three';
import { jet, streamMaterial, type Stream } from './fliessen';
import { pot, type Ctx } from './jungstein';
import { hash01 } from './kit';
import type { Anim } from '../models';
import { frame, range, shade, soft, TAU, v3, type V } from './teile';
import { basket, type UrzeitBuilder } from './urzeit';

const { smoothstep } = THREE.MathUtils;

export const SALT = 0xfffcf4;

/** Kegel aus grobem, weißem Salz mit einzelnen Körnern am Fuß. */
export function saltHeap(t: UrzeitBuilder, at: V, R: number, H: number, seed: number) {
  const { b, m, hi } = t, light = new THREE.Color(SALT), cool = new THREE.Color(0xd4dde0);
  b.within(frame(at), () => {
    b.grid(m.stone, range(0, TAU, hi ? 30 : 8), hi ? range(0.001, 1, 10) : [0.001, 0.5, 1], (a, k) => {
      const e = R * k * (1 + 0.09 * Math.sin(a * 3 + seed) + 0.05 * Math.sin(a * 5 + seed * 2)), x = Math.sin(a) * e, z = Math.cos(a) * e, n = soft(x * 9 + 20, z * 9 + 20 + seed, 871), f = soft(x * 34 + 40, z * 34 + 40, 872);
      return { p: v3(x, 0.012 + H * Math.pow(1 - k, 1.15) * (0.9 + n * 0.2) + (hi ? f * 0.022 : 0), z), uv: [x * 2, z * 2], c: light.clone().lerp(cool, n * 0.55), s: 1.06 };
    }, { closed: true, flip: true });
    if (hi) for (let i = 0; i < 40; i++) { const a = hash01(seed + i) * TAU, r = R * (0.75 + hash01(seed + i + 50) * 0.5), q = 0.012 + hash01(seed + i + 90) * 0.016; b.blob(m.stone, v3(Math.sin(a) * r, q * 0.6, Math.cos(a) * r), q, q * 0.8, q, light, i, 0.5, 0.1, 5, 3); }
  });
}
/** Korb voll Salz. */
export function saltBasket(t: UrzeitBuilder, at: V, R: number, h: number, seed: number) {
  t.b.within(frame(at), () => { basket(t, R, h, seed, false, SALT, false); saltHeap(t, v3(0, h * 0.9, 0), R * 0.84, R * 0.55, seed + 1); });
}

export type Cure = 'raw' | 'salted' | 'cured';
const FLESH: Record<Cure, [meat: number, rind: number]> = { raw: [0xd9483c, 0xf6cdb0], salted: [0xe0776a, 0xfaf0e6], cured: [0x9a3c30, 0xd99a6a] };
/** Schinken, am Knochen aufgehängt: Ursprung = Öse oben, hängt nach −Y, Anschnitt nach +Z. */
export function ham(t: UrzeitBuilder, len: number, cure: Cure, seed: number) {
  const { b, m, hi } = t, [meat, rind] = FLESH[cure], red = shade(meat, seed, 0.06), fat = shade(rind, seed + 1, 0.05), bone = new THREE.Color(0xf4e6c8);
  const prof: Array<[number, number]> = [[-0.16, 0.05], [-0.26, 0.07], [-0.4, 0.13], [-0.55, 0.22], [-0.72, 0.28], [-0.86, 0.26], [-0.96, 0.16], [-1, 0.001]];
  t.tube(m.rope, [v3(0, 0.02, 0), v3(0.02, -0.07, 0), v3(0, -0.15, 0)].map((p) => p.multiplyScalar(len)), 0.012, v3(0, 0, 1), new THREE.Color(0xe8c896), { sides: 4 });
  b.grid(hi ? m.parts.plant : m.wood, range(0, TAU, hi ? 20 : 6), hi ? prof.map((_, i) => i) : [0, 2, 4, 7], (a, k) => {
    const [y, r] = prof[k], front = smoothstep(Math.cos(a), 0.25, 0.4), wob = 1 + 0.06 * Math.sin(a * 2 + k + seed), c = fat.clone().lerp(red, front * smoothstep(k, 1.5, 2.5));
    if (cure === 'salted' && soft(a * 6 + 30, k * 3 + 30, 873) > 0.42) c.lerp(new THREE.Color(SALT), 0.8);
    return { p: v3(Math.sin(a) * r * len * wob, y * len, Math.cos(a) * r * len * (Math.cos(a) > 0 ? 0.62 : 0.95) * wob), uv: [a * 0.3, y], c, s: 0.92 + 0.12 * Math.sin(a * 3 + k) * (1 - front) };
  }, { closed: true, flip: true });
  if (!hi) return;
  b.blob(m.stone, v3(0, -0.15 * len, 0), 0.055 * len, 0.05 * len, 0.045 * len, bone, 1, 0.9, 0.05, 8, 5);
  // Knochen und Fettrand im Anschnitt
  b.blob(m.stone, v3(0.02 * len, -0.68 * len, 0.165 * len), 0.05 * len, 0.055 * len, 0.02 * len, bone, 2, 1, 0, 9, 5);
}

/** Großer Pökeltopf, mit Tuch und Schnur verschlossen. */
export function sealedJar(t: UrzeitBuilder, x: Ctx, at: V, h: number, seed: number, cloth = 0xf4e8cc) {
  const { b, m, hi } = t;
  pot(x, 'jar', (['band', 'wave', 'plain'] as const)[seed % 3], at, h, seed, { handles: 2 });
  b.within(frame(at), () => {
    b.grid(m.hide, range(0, TAU, hi ? 24 : 6), hi ? [0, 0.55, 0.9, 1, 1.12, 1.4] : [0, 1, 1.4], (a, k) => { const r = 0.36 * h * (k > 1 ? 1 + (k - 1) * 0.35 * (1 + 0.5 * Math.sin(a * 9 + seed)) : k), y = h * (1.02 + 0.03 * (1 - Math.min(1, k)) - Math.max(0, k - 1) * 0.42); return { p: v3(Math.sin(a) * r, y, Math.cos(a) * r), uv: [a * 0.3, k], c: shade(cloth, seed, 0.05), s: 0.9 + 0.1 * Math.sin(a * 9 + seed) }; }, { closed: true, flip: true });
    if (hi) t.coil(v3(0, h * 0.97, 0), v3(0, 1, 0), 0.37 * h, 3, 0.012, seed);
  });
}

/** Rieselndes Salz: feiner weißer Strahl von `from` senkrecht nach unten; `set(head, tail)` in Anteilen des Wegs. */
export function saltJet(g: THREE.Object3D, anims: Anim[], from: V, len: number, r: number): Stream {
  const s = streamMaterial(anims, 0xf4f0e6, 1.6, { streak: 0xffffff, amount: 0.9, fine: 3, rough: 0.95 }), o = jet(r, s.mat);
  o.position.copy(from); o.scale.y = len;
  g.add(o);
  return s;
}
