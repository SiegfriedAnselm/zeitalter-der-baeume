// Gemeinsame Teile der Ausbaustufen von Gruben (Gruppe A2.3: Steinbruch, Lehmgrube): schräge Bahn aus Stein von der Sohle bis zu einem Haus am Rand,
// auf der ein Wagen am Seil hinauf- und hinunterfährt. Oben verschwindet er hinter dem Flügeltor (`Shuttle` aus `land-stufen.ts`), dort wird entladen.
// Alles im System des Hauses: Ursprung = Hausmitte am Boden, +Z zur Grube. Meter; `n` = Baustil 3–6.
import * as THREE from 'three';
import * as B from './bronze';
import { FLOOR, way } from './haus-stufen';
import { stoneOf } from './krieger-stufen';
import { cartPose, floorAt, RAMP, type Shuttle } from './land-stufen';
import { GOLD as REN_GOLD } from './renaissance';
import { CART } from './stahl';
import type { Kits, StageSpec } from './stufen';
import { frame, range, shade, v3, type V } from './teile';
import { ROPE } from './urzeit';

const { lerp, clamp } = THREE.MathUtils;
type Part = NonNullable<StageSpec['moving']>[number];

/** `crest` = oberes Ende der Schräge, `bottom` = unteres, `depth` = Tiefe der Sohle (positiv). */
export interface Incline { s: Shuttle; crest: number; bottom: number; depth: number }
/** Halbe Breite des Bahnkörpers. */
export const LANE_W = 1.0;
/** Haus, Tor und Haltepunkt zu einer Bahn: `slope` = Gefälle je Meter, `rest` = Abstand der Wagenmitte vom Fuß der Schräge. */
export function incline(s: Omit<Shuttle, 'ground' | 'stops'>, depth: number, slope: number, rest: number, times: [number, number, number, number]): Incline {
  const crest = s.o.d / 2 + RAMP + 0.1, bottom = crest + depth / slope, stop = bottom + rest, home = 0.25;
  return { s: { ...s, stops: [[times[0], home], [times[1], stop], [times[2], stop], [times[3], home]], ground: (z) => -depth * clamp((z - crest) / (bottom - crest), 0, 1) }, crest, bottom, depth };
}
/** Beschläge der Zeit: Bronze, Bronze, Eisen, Messing. */
export const fitting = (k: Kits, n: number): [THREE.Material, THREE.Color] => (n === 3 ? [k.a.bronze.bronze, new THREE.Color(B.BRONZE)] : n === 4 ? [k.a.m.bronze, new THREE.Color(0xc98d4c)] : n === 6 ? [k.S.r.brass, new THREE.Color(REN_GOLD)] : [k.M.m.iron, new THREE.Color(0x6a6f75)]);

/** Bahnkörper: gemauerte Flanken, Schwellen, Schienen, Randsteine; oben ein Stück Pflaster vor dem Haus, unten Platten bis zum Prellbock. */
export function inclineStone(k: Kits, q: Incline, seed: number, end: number) {
  const { b, x, far } = k, { s, crest, bottom, depth } = q, { n } = s, { mat, c } = stoneOf(k, n), W = LANE_W, y = (z: number) => s.ground!(z), a = crest - 1.5, slope = depth / (bottom - crest);
  b.within(frame(s.at, s.ry), () => {
    // Kern: Oberseite und zwei Flanken bis auf die Sohle
    b.quad(mat, v3(-W, -0.02, crest), v3(W, -0.02, crest), v3(W, -0.02, a), v3(-W, -0.02, a), c(1), 1.4);
    b.quad(mat, v3(-W, -depth, bottom), v3(W, -depth, bottom), v3(W, -0.02, crest), v3(-W, -0.02, crest), c(2), 1.4);
    for (const e of [-1, 1]) { const X = e * (W - 0.06), p = [v3(X, -depth, a), v3(X, -depth, bottom), v3(X, 0, crest), v3(X, 0, a)]; if (e < 0) p.reverse(); b.quad(mat, p[0], p[1], p[2], p[3], c(3), 1.5); }
    const rows = Math.round(depth / (far ? 1.2 : 0.42)), dh = depth / rows;
    for (let j = 0; j < rows; j++) {
      const lim = crest + (depth - (j + 1) * dh) / slope, N = Math.max(1, Math.round((lim - a) / (far ? 2.6 : 0.9)));
      for (let i = 0; i < N; i++) for (const e of [-1, 1]) b.slab(mat, e > 0 ? W - 0.2 : -W, e > 0 ? W : -W + 0.2, -depth + j * dh, -depth + (j + 1) * dh - 0.008, lerp(a, lim, i / N) + 0.005, lerp(a, lim, (i + 1) / N) - 0.005, c(seed + j * 9 + i + e), { bev: 0.03 });
    }
    // Randsteine, Schwellen und Schienen entlang der Schräge
    const up = v3(0, 1, slope).normalize(), at = (z: number, dx = 0, off = 0) => v3(dx, y(z), z).addScaledVector(up, off), line = (m: THREE.Material, dx: number, off: number, w: number, h: number, t: THREE.Color) => b.beam(m, at(crest, dx, off), at(bottom, dx, off), w, h, t, { up, bevel: 0.06 });
    for (const e of [-1, 1]) line(mat, e * (W - 0.05), 0.02, 0.22, 0.24, c(seed + 90 + e));
    const L = bottom - crest, m = far ? 4 : Math.round(L / 0.5), gauge = CART.w / 2 + 0.06, [rm, rc] = n < 5 ? [x.m.wood, new THREE.Color(0xd9b07c)] as const : fitting(k, 5);
    for (let i = 0; i < m; i++) { const z = lerp(crest, bottom, (i + 0.5) / m); b.beam(x.m.wood, at(z, -W + 0.17, 0.0), at(z, W - 0.17, 0.0), 0.17, 0.06, shade(0xb98d5e, i, 0.1), { up, bevel: 0.05 }); }
    for (const e of [-1, 1]) line(rm, e * gauge, 0.02, 0.1, 0.045, rc);
    // Platten vor dem Haus und auf der Sohle, Prellbock
    way(k, n, -W, W, s.o.d / 2 + RAMP - 0.1, crest - 0.02, seed + 60);
    b.within(frame(v3(0, -depth, 0)), () => { way(k, n, -W, W, bottom + 0.05, end, seed + 70); for (const e of [-1, 1]) b.slab(mat, e * 0.55 - 0.16, e * 0.55 + 0.16, 0, 0.62, end - 0.05, end + 0.32, c(seed + 80 + e), { bev: 0.03 }); b.block(x.m.wood, 0, 0.45, end - 0.1, 1.5, 0.2, 0.12, shade(0x9a6f48, 2), 'x', 0.1); });
    // Leitrolle am oberen Ende der Schräge
    const [mm, mc] = fitting(k, n); b.block(mm, 0, 0.09, crest, 0.34, 0.11, 0.11, mc, 'x', 0.3); for (const e of [-1, 1]) b.block(x.m.wood, e * 0.22, 0.07, crest, 0.1, 0.16, 0.26, shade(0x8a6340, e), 'z', 0.1);
    // Böcke der Winde hinten im Haus
    const w = WINCH(q); for (const e of [-1, 1]) b.block(x.m.wood, e * 0.62, (FLOOR[n] + w.y + 0.1) / 2, w.z, 0.12, w.y + 0.1 - FLOOR[n], 0.2, shade(0x8a6340, 5 + e), 'y', 0.1);
  });
}
const WINCH = ({ s }: Incline): V => v3(0, FLOOR[s.n] + 0.62, -s.o.d / 2 + 0.42), DR = 0.15;
/** Haken am bergseitigen Ende des Wagens. */
const hook = (s: Shuttle, t: number): V => { const p = cartPose(s, t), e = -CART.L / 2, h = CART.bed - 0.06; return v3(0, p.y + h * Math.cos(p.pitch) - e * Math.sin(p.pitch), p.z + e * Math.cos(p.pitch) + h * Math.sin(p.pitch)); };
/** Seil von der Winde über die Leitrolle zum Wagen und die Trommel dazu; es bleibt gespannt, wo immer der Wagen steht. */
export function inclineRope(q: Incline, name: string): Part[] {
  const { s, crest } = q, F = frame(s.at, s.ry), W = WINCH(q), top = v3(0, W.y + DR, W.z), roll = v3(0, 0.16, crest + 0.04);
  const span = (o: THREE.Object3D, p: V, r: V, origin: V) => { const d = r.clone().sub(p); o.position.copy(p).sub(origin); o.rotation.x = -Math.atan2(d.y, d.z); o.scale.z = Math.max(0.001, d.length()); };
  const strand = (k: Kits) => k.b.tube(k.t.m.rope, [v3(0, 0, 0), v3(0, 0, 1)], [k.far ? 0.035 : 0.024], new THREE.Color(ROPE), 6);
  return [
    { name: `${name}seil0`, at: top.clone().applyMatrix4(F), ry: s.ry, build: strand, move: (o, t) => { const h = hook(s, t); span(o, top, h.z > roll.z ? roll : h, top); } },
    { name: `${name}seil1`, at: roll.clone().applyMatrix4(F), ry: s.ry, build: strand, move: (o, t) => { const h = hook(s, t); o.visible = h.z > roll.z; if (o.visible) span(o, roll, h, roll); } },
    { name: `${name}winde`, at: W.clone().applyMatrix4(F), ry: s.ry, move: (o, t) => { o.rotation.x = cartPose(s, t).z / DR / 2; }, build: (k) => {
      const { b, x, t, far } = k, [mm, mc] = fitting(k, s.n);
      b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => { b.lathe(x.m.wood, [[0.001, -0.7], [0.08, -0.7], [0.08, 0.7], [0.001, 0.7]], far ? 7 : 12, () => new THREE.Color(0xb98452)); b.lathe(t.m.rope, far ? [[DR, -0.26], [DR, 0.26]] : range(-0.26, 0.26, 20).map((v, i) => [DR - (i % 2 ? 0.02 : 0), v] as [number, number]), far ? 7 : 16, () => new THREE.Color(ROPE)); for (const e of [-1, 1]) b.lathe(mm, [[0.001, e * 0.3 - 0.02], [0.25, e * 0.3 - 0.02], [0.25, e * 0.3 + 0.02], [0.001, e * 0.3 + 0.02]], far ? 8 : 18, () => mc); });
      for (const e of [-1, 1]) for (let j = 0; j < 4; j++) { const a = (j * Math.PI) / 2; b.beam(x.m.wood, v3(e * 0.7, 0, 0), v3(e * 0.7, Math.cos(a) * 0.4, Math.sin(a) * 0.4), 0.05, 0.05, shade(0xcfa06c, j), { bevel: 0.15 }); }
    } },
  ];
}
/** Lage von etwas auf der Ladefläche (Meter der Karte): Ort, Drehung um Y, Neigung. */
export function onCart(s: Shuttle, t: number, up = 0): { p: V; yaw: number; pitch: number } {
  const c = cartPose(s, t), h = CART.bed + up;
  return { p: v3(0, c.y + h * Math.cos(c.pitch), c.z + h * Math.sin(c.pitch)).applyMatrix4(frame(s.at, s.ry)), yaw: s.ry, pitch: c.pitch };
}
export { floorAt };
