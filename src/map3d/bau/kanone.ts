// Geschütze und Handfeuerwaffen der Renaissance für die Karte (Kanonengießerei, Büchsenmacherei): Rohr, Lafette, Kugelstapel, Muskete.
// Reine Schauformen in Metern.
import * as THREE from 'three';
import type { AntikBin } from './antike';
import { IRON_DARK } from './esse';
import { OAK, OAK_DARK, type Mittel } from './mittelalter';
import { GOLD, tone, type Ren } from './renaissance';
import { frame, range, shade, v3, wheel } from './teile';

/** Rohr: Länge ohne Traube, Radius am Boden, Abstand der Schildzapfen vom Boden. */
export const GUN = { L: 1.5, r: 0.175, pin: 0.7, knob: 0.13 };
const PROFILE: Array<[number, number]> = [[0.001, -0.13], [0.035, -0.12], [0.05, -0.085], [0.035, -0.045], [0.03, -0.02], [0.12, 0], [0.185, 0.02], [0.185, 0.07], [0.172, 0.085], [0.166, 0.5], [0.18, 0.51], [0.18, 0.55], [0.158, 0.565], [0.148, 0.88], [0.16, 0.89], [0.16, 0.92], [0.138, 0.935], [0.112, 1.34], [0.12, 1.37], [0.146, 1.43], [0.15, 1.47], [0.135, 1.5], [0.066, 1.5]];
/** Kanonenrohr, Achse Y, Mündung oben; Ursprung = Mitte der Schildzapfen. */
export function gunBarrel(b: AntikBin, mat: THREE.Material, color: number, o: { band?: THREE.Material } = {}) {
  const n = b.far ? 10 : 28, c = (k: number) => shade(color, Math.floor(k), 0.04), y = -GUN.pin;
  b.lathe(mat, PROFILE.map(([r, h]) => [r, h + y]), n, (_a, k) => c(k));
  // Bohrung: innen dunkel, aber mit Wand und Boden
  b.lathe(mat, [[0.066, GUN.L + y], [0.06, GUN.L + y - 0.3], [0.001, GUN.L + y - 0.31]], n, () => tone(0x2e3036));
  b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(mat, [[0.001, -0.25], [0.05, -0.25], [0.05, 0.25], [0.001, 0.25]], b.far ? 7 : 14, () => c(3)));
  if (b.far) return;
  // zwei Henkel über den Schildzapfen
  for (const s of [-1, 1]) b.tube(mat, range(0, Math.PI, 7).map((a) => v3(s * 0.06, -0.02 + Math.cos(a) * 0.09, 0.13 + Math.sin(a) * 0.075)), [0.018], c(5), 6);
  if (o.band) { for (const h of [0.045, 0.53, 0.905]) b.lathe(o.band, [[0.187, h + y - 0.012], [0.193, h + y], [0.187, h + y + 0.012]], n, () => tone(GOLD)); b.blob(o.band, v3(0, 0.24 - GUN.pin, 0.166), 0.05, 0.065, 0.014, tone(GOLD), 1, 1, 0, 10, 6); }
}
/** Höhe der Schildzapfen auf der Lafette. */
export const CARRIAGE = { y: 0.92, r: 0.56, w: 0.42 };
/** Lafette mit zwei großen Rädern und Schwanz nach −Z; Ursprung am Boden unter den Schildzapfen, Mündung nach +Z. */
export function gunCarriage(M: Mittel, seed: number, color = OAK) {
  const { b, m } = M, { y, r, w } = CARRIAGE, iron = tone(IRON_DARK);
  for (const s of [-1, 1]) {
    b.beam(m.wood, v3(s * 0.23, y - 0.1, 0.42), v3(s * 0.23, y - 0.14, -0.5), 0.09, 0.27, shade(color, seed + s), { bevel: 0.1 }); b.beam(m.wood, v3(s * 0.23, y - 0.13, -0.42), v3(s * 0.15, 0.13, -1.75), 0.09, 0.24, shade(color, seed + 2 + s), { h1: 0.18, bevel: 0.1 });
    b.block(m.iron, s * 0.23, y + 0.04, 0, 0.1, 0.06, 0.2, iron, 'z', 0.1); if (!b.far) for (const z of [0.3, -0.3]) b.block(m.iron, s * 0.23, y - 0.11, z, 0.1, 0.29, 0.05, iron, 'y', 0);
    wheel(b, m.parts, v3(s * (w - 0.02), r, 0), r, 10, Math.PI / 2, shade(OAK, seed + 5 + s).getHex());
  }
  b.block(m.wood, 0, r, 0, 0.9, 0.13, 0.15, shade(OAK_DARK, seed + 8), 'x', 0.12); for (const [z, h] of [[0.36, y - 0.12], [-0.5, y - 0.2], [-1.2, 0.37], [-1.7, 0.15]]) b.block(m.wood, 0, h, z, 0.42, 0.11, 0.13, shade(OAK_DARK, seed + 9 + z), 'x', 0.1);
}
/** Kugelstapel als Pyramide auf einem Rahmen; `n` Kugeln an der Grundkante. */
export function ballStack({ b, m }: Mittel, n: number, r: number, seed: number) {
  const W = n * r + 0.05; for (const s of [-1, 1]) { b.block(m.wood, s * W, 0.05, 0, 0.09, 0.1, W * 2 + 0.09, shade(OAK, seed + s), 'z', 0.1); b.block(m.wood, 0, 0.05, s * W, W * 2 - 0.09, 0.1, 0.09, shade(OAK, seed + 3 + s), 'x', 0.1); }
  b.slab(m.wood, -W, W, 0, 0.03, -W, W, shade(OAK_DARK, seed), { bev: 0 });
  for (let k = 0; k < n; k++) for (let i = 0; i < n - k; i++) for (let j = 0; j < n - k; j++) if (!b.far || k === n - 1 || i === 0 || j === 0 || i === n - k - 1 || j === n - k - 1) b.blob(m.iron, v3((i - (n - k - 1) / 2) * r * 2, 0.03 + r + k * r * 1.414, (j - (n - k - 1) / 2) * r * 2), r, r, r, shade(0x80878e, seed + k * 20 + i * 5 + j, 0.09), 1, 1, 0, b.far ? 6 : 12, b.far ? 4 : 8);
}
/** Muskete, Lauf entlang +Y, Kolben unten; Ursprung = Kolbenplatte. Breite Seite in der XY-Ebene. */
export function musket(S: Ren, L: number, seed: number) {
  const { b, m, r } = S, k = L / 1.4, w = shade(0x9a5f35, seed, 0.1), steel = tone(0xc2cbd2), P = (x: number, y: number) => v3(x * k, y * k, 0);
  b.beam(m.wood, P(0.075, 0), P(0.02, 0.3), 0.05 * k, 0.15 * k, w, { up: v3(1, 0, 0), h1: 0.075 * k, bevel: 0.15 }); b.beam(m.wood, P(0.015, 0.28), P(0, 1.22), 0.045 * k, 0.07 * k, w, { up: v3(1, 0, 0), h1: 0.05 * k, bevel: 0.2 });
  b.within(frame(P(-0.032, 0)), () => b.lathe(m.iron, [[0.001, 0.34 * k], [0.024 * k, 0.34 * k], [0.017 * k, 1.38 * k], [0.02 * k, 1.4 * k], [0.001, 1.4 * k]], b.far ? 5 : 10, () => steel));
  if (b.far) return;
  for (const y of [0.62, 0.92, 1.18]) b.block(r.brass, -0.014 * k, y * k, 0, 0.085 * k, 0.03 * k, 0.056 * k, tone(GOLD), 'y', 0.2);
  // Schloss: Platte, Hahn und Pfanne; Abzugsbügel
  b.block(m.iron, 0.012 * k, 0.38 * k, 0.026 * k, 0.05 * k, 0.17 * k, 0.012 * k, steel, 'y', 0.1); b.beam(m.iron, v3(0.0, 0.33 * k, 0.036 * k), v3(-0.055 * k, 0.4 * k, 0.036 * k), 0.016 * k, 0.016 * k, tone(0x9aa4ac), { bevel: 0.2 });
  b.tube(r.brass, range(-0.2, Math.PI + 0.2, 6).map((a) => v3((0.05 + Math.sin(a) * 0.045) * k, (0.32 + Math.cos(a) * 0.07) * k, 0)), [0.007 * k], tone(GOLD), 5);
  b.block(r.brass, 0.077 * k, 0.004 * k, 0, 0.16 * k, 0.012 * k, 0.055 * k, tone(GOLD), 'x', 0.1);
}
