// Kahn der Ausbaustufen am Fluss (Schilfsammler, Fischer). Meter, Ursprung = Mitte auf der Wasserlinie, Länge entlang Z.
import * as THREE from 'three';
import * as A from './antike';
import * as B from './bronze';
import { BLUE as REN_BLUE } from './renaissance';
import type { Kits } from './stufen';
import { range, shade, v3 } from './teile';
import { dugout } from './ufer';
import { peeled } from './urzeit';

/** Kahn: Einbaum, ab Stufe 3 größer und bemalt, mit hochgezogenem Steven. Länge entlang Z. */
export const HULL = (n: number): [number, number] => [1.55 + n * 0.08, 0.42 + n * 0.02];
export function boat(k: Kits, n: number, i: number) {
  const { b, t, x, far } = k, [L, W] = HULL(n), col = [[0xc4512c, 0x3c5c8c, 0x5a7a3c], [B.RED, B.BLUE, B.OCHRE], [A.RED, A.BLUE, 0x4f7f46], [0x8a4a34, 0x3f7a45, 0x3c5c8c], [REN_BLUE, 0xb5392f, 0x3f7a45]][n - 2][i % 3];
  dugout(t, L, W);
  for (const s of [-1, 1]) t.tube(x.m.wood, range(-0.86, 0.86, far ? 4 : 12).map((q) => v3(s * (W * Math.pow(1 - Math.pow(Math.abs(q), 3.2), 0.55) + 0.012), 0.33 + 0.16 * Math.pow(Math.abs(q), 3), q * L)), 0.035, v3(0, 1, 0), new THREE.Color(col), { sides: far ? 3 : 6 });
  if (n > 2) for (const e of [-1, 1]) { t.tube(x.m.wood, [v3(0, 0.34, e * L * 0.95), v3(0, 0.62, e * (L + 0.08)), v3(0, 0.9 + n * 0.03, e * (L - 0.02))], (q) => 0.07 - 0.035 * q, v3(1, 0, 0), new THREE.Color(col), { sides: far ? 4 : 8 }); b.blob(n > 3 && !far ? k.a.m.gold : x.m.wood, v3(0, 0.95 + n * 0.03, e * (L - 0.03)), 0.065, 0.065, 0.065, new THREE.Color(n > 3 ? A.GOLD : B.CREAM), 1, 1, 0, far ? 5 : 10, far ? 3 : 7); }
  t.log(v3(W * 0.55, 0.42, -L * 0.7), v3(W * 0.6, 0.43, L * 0.35), 0.022, 0.02, { mat: t.m.wood, tint: peeled(51040), seed: 51040, seg: 7, rings: 3 }); b.blob(x.m.wood, v3(W * 0.61, 0.43, L * 0.35 + 0.22), 0.08, 0.016, 0.24, shade(0xe6b67c, 3), 2, 0.8, 0, far ? 5 : 10, far ? 3 : 6);
}
