// Bauten am Stamm des Ahnenbaums, gemeinsam für die Hauptgebäude ab Stufe 5: Wendeltreppe und Plattform aus Eiche.
// Beide messen den Stamm der jeweiligen Stufe (`trunkAt`); Ursprung = Fuß des Baums, Höhen über dem Boden des Platzes.
import * as THREE from 'three';
import { trunkAt } from './ahnenbaum';
import { hash01 } from './kit';
import { BEAM, OAK, OAK_DARK, OAK_LIGHT, type Mittel } from './mittelalter';
import { shade, TAU, v3, type V } from './teile';

const { lerp } = THREE.MathUtils;

/** Punkt am Stamm der Stufe `stage`: Winkel, Abstand von der Stammmitte, Höhe. */
export const trunkPoint = (stage: number) => (a: number, r: number, y: number): V => { const t = trunkAt(stage, y); return v3(t.x + Math.sin(a) * r, y, t.z + Math.cos(a) * r); };

export interface SpiralStair { stage: number; from: number; to: number; /** Winkel der obersten Stufe und Umläufe bis dorthin. */ end: number; turns: number; /** Außenkante der Stufen. */ out: number; steps: { far: number; near: number }; seed: number; rail: (pts: V[]) => void }
/** Wendeltreppe um den Stamm: Trittstufen, Streben, Wange außen, Geländer vom Aufrufer. */
export function spiralStair({ b, m }: Mittel, o: SpiralStair) {
  const up = v3(0, 1, 0), at = trunkPoint(o.stage), skin = (y: number) => trunkAt(o.stage, y).r, { out, seed } = o;
  const N = b.far ? o.steps.far : o.steps.near, W = o.turns * TAU, A0 = o.end - W, foot = (k: number) => ({ a: lerp(A0, o.end, k), y: lerp(o.from, o.to, k) }), rail: V[] = [];
  for (let i = 0; i < N; i++) {
    const { a, y } = foot((i + 1) / N), w = (W * out) / N;
    b.beam(m.wood, at(a - (W / N) * 0.5, skin(y) * 0.9, y - 0.035), at(a - (W / N) * 0.5, out, y - 0.035), w * 0.68, 0.07, shade(OAK_LIGHT, seed + i, 0.14), { w1: w * 1.12, up, bevel: 0 });
    if (i % (b.far ? 6 : 4) === 2 && y > 1.6) b.beam(m.wood, at(a, skin(y - 1.1) * 0.95, y - 1.15), at(a, out - 0.25, y - 0.16), 0.12, 0.13, shade(BEAM, seed + 20 + i), { bevel: b.far ? 0 : 0.12 });
    if (!b.far || i % 3 === 0) { const e = at(a, out - 0.03, y); if (i % 2 === 0 || b.far) rail.push(e); }
    if (i) { const p = foot(i / N), q = foot((i + 1) / N); b.beam(m.wood, at(p.a, out, p.y - 0.12), at(q.a, out, q.y - 0.12), 0.07, 0.24, shade(OAK, seed + 40 + i), { bevel: 0, ends: false }); }
  }
  o.rail(rail);
}

export interface TreeDeck { stage: number; y: number; r: number; /** Lücke für die Treppe: von/bis Winkel. */ gap: [number, number]; planks: { far: number; near: number }; seed: number }
/** Runde Plattform um den Stamm: Bohlen auf Balken, Streben zum Stamm. */
export function treeDeck({ b, m }: Mittel, o: TreeDeck) {
  const at = trunkPoint(o.stage), skin = (y: number) => trunkAt(o.stage, y).r, { y: D, r: R, seed } = o;
  const arc = TAU - (o.gap[1] - o.gap[0]), a0 = o.gap[1], n = b.far ? o.planks.far : o.planks.near, r0 = skin(D) * 0.94;
  for (let i = 0; i < n; i++) {
    const p = a0 + (arc * i) / n + 0.003, q = a0 + (arc * (i + 1)) / n - 0.003, E = R + (b.far ? 0 : (hash01(i) - 0.5) * 0.07), c = shade([OAK_LIGHT, OAK, 0xc9b08c][i % 3], i, 0.12), v = [at(p, r0, D), at(p, E, D), at(q, E, D), at(q, r0, D)], w = v.map((e) => e.clone().setY(D - 0.08)), uv = [hash01(i) * 3, hash01(i + 1)];
    b.quad(m.wood, v[1], v[2], v[3], v[0], c, 0.9, uv); b.quad(m.wood, w[2], w[1], w[0], w[3], c, 0.9, uv, [0.65, 0.55]); b.quad(m.wood, w[1], w[2], v[2], v[1], c, 0.9, uv);
  }
  const K = b.far ? 8 : 12;
  for (let i = 0; i <= K; i++) {
    const a = a0 + (arc * i) / K, y = D - 2.0;
    b.beam(m.wood, at(a, r0, D - 0.19), at(a, R + 0.1, D - 0.19), 0.17, 0.22, shade(OAK_DARK, seed + i));
    b.beam(m.wood, at(a, skin(y) * 0.96, y), at(a, R - 0.4, D - 0.3), 0.16, 0.18, shade(OAK, seed + 10 + i));
    if (i < K) { const q = a0 + (arc * (i + 1)) / K; b.beam(m.wood, at(a, R - 0.45, D - 0.38), at(q, R - 0.45, D - 0.38), 0.16, 0.18, shade(OAK_DARK, seed + 20 + i), { bevel: 0 }); }
  }
}
