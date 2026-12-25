// Gemeinsame Teile der Ausbaustufen von Wald, Feld und Weide (Gruppe A2.2): Ringmauer mit Pfeilern, Wagen, der aus einem Haus mit Flügeltor
// kommt und zurückfährt, Schöpfbaum mit Zisterne und Rinne. Alles in Metern, Boden bei y = 0; `n` = Baustil 3–6 (Epoche der Stufe).
import * as THREE from 'three';
import * as A from './antike';
import { pool, spout } from './antikhof';
import * as B from './bronze';
import { cycle, poolMaterial, stream, streamMaterial, track, waterMaterial } from './fliessen';
import { FLOOR, house, type House } from './haus-stufen';
import { stoneOf } from './krieger-stufen';
import { arcStones } from './kultur';
import { drayWheel } from './lager-stufen';
import { CART, flatCart } from './stahl';
import type { Kits, StageSpec } from './stufen';
import { frame, pol, range, shade, TAU, v3, type V } from './teile';
import { peeled, ROPE } from './urzeit';

const { lerp, clamp } = THREE.MathUtils;
type Part = NonNullable<StageSpec['moving']>[number];
type Effects = NonNullable<StageSpec['effects']>;

/** Baustil der Stufe eines Gebäudes aus Epoche 2: 2 Bronzezeit, 3 Antike, 4 Mittelalter, 5 Renaissance. */
export const style = (tier: number) => tier + 1;
/** Holzton für Gerät, das aus Holz bleibt: bemalt in der Farbe der Zeit. */
export const paintOf = (n: number, s = 0) => shade([0, 0, 0, B.RED, A.BLUE, 0x8f4a34, 0x3f6a9e][n], s, 0.05);

/** Niedrige Mauer auf dem Bogen `a0`…`a1` (Winkel ab der Vorderseite) mit Deckplatten; an beiden Enden und dazwischen Pfeiler. */
export function ringWall(k: Kits, n: number, r: number, a0: number, a1: number, piers: number, seed: number, h = 0.62) {
  const { b, x, a, far } = k, { mat, c } = stoneOf(k, n), body = n === 3 ? x.m.daub : mat;
  arcStones(b, body, { r0: r - 0.15, r1: r + 0.15, y0: -0.05, y1: h, a0, a1 }, n === 3 ? 1.6 : 0.95, (i) => (n === 3 ? shade(0xf6e2bc, i, 0.04) : c(i)), seed, { outer: true, inner: true, bev: 0.02 });
  arcStones(b, mat, { r0: r - 0.21, r1: r + 0.21, y0: h, y1: h + 0.13, a0, a1 }, 1.1, (i) => (n === 3 ? shade(B.RED, i, 0.05) : c(i + 3)), seed + 30, { outer: true, inner: true, bev: 0.03 });
  for (let i = 0; i <= piers; i++) {
    const e = lerp(a0, a1, i / piers);
    b.within(frame(pol(e, r, 0), e), () => {
      b.slab(mat, -0.27, 0.27, 0, h + 0.3, -0.27, 0.27, c(i * 9), { bev: 0.03 }); b.slab(mat, -0.33, 0.33, h + 0.3, h + 0.42, -0.33, 0.33, c(i * 9 + 1), { bev: 0.03, under: true });
      if (n > 3) b.blob(n === 6 && !far ? a.m.gold : mat, v3(0, h + 0.58, 0), 0.18, 0.18, 0.18, n === 6 ? new THREE.Color(A.GOLD) : c(i), 1, 1, 0, far ? 6 : 14, far ? 4 : 9);
    });
  }
}

// ── Wagen ───────────────────────────────────────────

/** Ein Haus mit Flügeltor, aus dem ein Wagen geradeaus herausfährt, hält und zurückkehrt; die Flügel gehen vorher auf. */
export interface Shuttle {
  n: number; at: V; ry: number; o: House;
  /** Dauer eines Durchgangs und Haltepunkte: [Sekunde, Abstand der Wagenmitte von der Hausmitte]. Vor der Abfahrt und nach der Rückkehr steht er drinnen. */
  T: number; stops: Array<[number, number]>;
  /** Tor offen: [auf ab, offen, zu ab, geschlossen] je Fahrt. */
  gate: Array<[number, number, number, number]>;
  /** Ladung, Ursprung = Mitte der Ladefläche; Länge entlang Z. */
  load?: (k: Kits) => void;
  /** Falttor: Jeder Flügel klappt in der Mitte zusammen und steht offen nur halb so weit vor, damit man den Wagen dahinter sieht. */
  fold?: boolean;
  /** Höhe des Geländes auf dem Weg hinter der Rampe des Hauses (Grube: negativ), 0 ohne Angabe. */
  ground?: (z: number) => number;
}
/** Lichte Weite und Höhe des Tors, Abstand der Flügel vor der Hauswand. */
const gateOf = ({ n, o }: Shuttle) => (n === 3 ? { w: o.w / 2 - 0.2, h: o.H - 1.14 - FLOOR[3], z: -0.12 } : n === 4 ? { w: o.w / 2 - 0.24, h: 2.75, z: -0.2 } : n === 5 ? { w: 0.94, h: 2.78, z: 0.09 } : { w: 0.94, h: 2.5, z: 0.12 });
export const RAMP = 1.7;
export const floorAt = (s: Shuttle, z: number) => FLOOR[s.n] * clamp((s.o.d / 2 + RAMP - z) / RAMP, 0, 1) + (s.ground?.(z) ?? 0);
/** Lage des Wagens (Mitte, Höhe, Neigung) im System des Hauses. */
export function cartPose(s: Shuttle, t: number): { z: number; y: number; pitch: number } {
  const z = track(cycle(t, s.T), s.stops), f = floorAt(s, z + CART.axle), r = floorAt(s, z - CART.axle);
  return { z, y: (f + r) / 2, pitch: Math.atan2(r - f, 2 * CART.axle) };
}
/** Festes: Haus, Sturz, Rampe. Das Haus braucht `bays: 1` und eine Halle über die ganze Tiefe. */
export function shuttleHouse(k: Kits, s: Shuttle) {
  const { b, x } = k, { n, o } = s, { mat, c } = stoneOf(k, n), g = gateOf(s), y = FLOOR[n];
  b.within(frame(s.at, s.ry), () => {
    house(k, n, { ...o, bays: 1, porch: o.d - 0.16, blind: true, doors: [] });
    if (n === 4) b.block(x.m.wood, 0, (y + g.h + 0.04 + o.H) / 2, o.d / 2 - 0.2, g.w * 2, o.H - y - g.h - 0.06, 0.08, shade(0xb98d5e, 4), 'x', 0.05);
    const z1 = o.d / 2 - 0.2, z2 = o.d / 2 + RAMP, W = Math.min(1.15, g.w); b.quad(mat, v3(-W, 0.02, z2), v3(W, 0.02, z2), v3(W, y + 0.012, z1), v3(-W, y + 0.012, z1), c(9), 1.4);
    for (const e of [-1, 1]) { const p = [v3(e * W, 0, z2), v3(e * W, 0, z1), v3(e * W, y + 0.012, z1)]; if (e < 0) p.reverse(); b.tri(mat, p[0], p[1], p[2], c(9)); }
  });
}
/** Bewegtes: Wagen mit Ladung, zwei Achsen, zwei Torflügel. `name` steht vor den Namen der Teile. */
export function shuttleParts(s: Shuttle, name: string): Part[] {
  const { n, at, ry, o } = s, g = gateOf(s), open = (t: number) => { const q = cycle(t, s.T); return Math.max(...s.gate.map(([a, e, u, z]) => track(q, [[a, 0], [e, 1], [u, 1], [z, 0]]))); };
  const ride = (q: THREE.Object3D, t: number) => { const p = cartPose(s, t); q.position.set(0, p.y, p.z); q.rotation.x = p.pitch; };
  return [
    { name: `${name}wagen`, at, ry, move: ride, build: (k) => { flatCart(k.M, 6210 + n); k.b.within(frame(v3(0, CART.bed, 0)), () => s.load?.(k)); } },
    ...[-1, 1].map((e, i): Part => ({ name: `${name}achse${i}`, at: at.clone().setY(at.y + CART.r), ry, build: (k) => { for (const u of [-1, 1]) k.b.within(frame(v3(u * (CART.w / 2 + 0.06), 0, 0)), () => drayWheel(k, n, 6220 + i)); }, move: (q, t) => { const { z } = cartPose(s, t); q.position.set(0, floorAt(s, z + e * CART.axle), z + e * CART.axle); q.rotation.x = z / CART.r; } })),
    ...[-1, 1].flatMap((e, i): Part[] => {
      const L = s.fold ? g.w / 2 : g.w, leaf = (k: Kits) => B.plankDoor(k.b, n === 3 ? k.a.bronze : { ...k.a.bronze, bronze: k.M.m.iron }, v3(0, 0, 0), e > 0 ? Math.PI : 0, L - 0.01, g.h, [0, 0, 0, B.BLUE, A.BLUE, 0x8f4a34, 0x3f6a9e][n], 6230 + i), hinge = (x: number) => v3(e * x, FLOOR[n], o.d / 2 + g.z).applyMatrix4(frame(at, ry)), max = s.fold ? 1.42 : 1.75;
      const half: Part = { name: `${name}tor${i}b`, at: hinge(g.w - L), ry, build: leaf, move: (q, t) => { const u = max * open(t); q.position.set(e * L * (1 - Math.cos(u)), 0, L * Math.sin(u)); q.rotation.y = -e * u; } };
      return [{ name: `${name}tor${i}`, at: hinge(g.w), ry, build: leaf, move: (q, t) => { q.rotation.y = e * max * open(t); } }, ...(s.fold ? [half] : [])];
    }),
  ];
}

// ── Schöpfbaum ──────────────────────────────────────

/** Schöpfbaum: Der Eimer taucht in die Zisterne, schwingt zum Trog und kippt; das Wasser läuft durch die Rinne `path` und versickert an ihrem Ende. */
export interface Sweep {
  n: number;
  /** Mitte und Halbmesser der Zisterne, Fuß des Schöpfbaums, Winkel zum Trog (ab +Z). */
  well: V; r: number; foot: V; turn: number;
  /** Weg der Rinne ab dem Trog (Sohle), ohne den Trog selbst. */
  path: V[];
}
const T = 24, RIM = 0.55, LEVEL = 0.46, ROPE_L = 1.2, PAIL = 0.42, POST = 2.2, TROUGH = 0.5;
const armOf = (s: Sweep) => Math.hypot(s.well.x - s.foot.x, s.well.z - s.foot.z), wellAngle = (s: Sweep) => Math.atan2(s.well.x - s.foot.x, s.well.z - s.foot.z);
export const troughAt = (s: Sweep) => pol(s.turn, armOf(s), 0).add(s.foot);
/** Höhe des Eimerbodens, Drehung, Kippwinkel. */
const lowAt = (t: number) => track(cycle(t, T), [[0, 0.88], [2.6, 0.12], [3.6, 0.12], [6.4, 0.88]]);
const yawAt = (s: Sweep, t: number) => track(cycle(t, T), [[7, wellAngle(s)], [10.5, s.turn], [15, s.turn], [18.5, wellAngle(s)]]);
const tipAt = (t: number) => track(cycle(t, T), [[2.2, 0], [3, 0.24], [3.8, 0], [10.8, 0], [12, 1], [13.8, 1], [14.8, 0]]);
export function sweepStone(k: Kits, s: Sweep) {
  const { b, x, far } = k, { n, well, r, foot } = s, { mat, c } = stoneOf(k, n), wet = new THREE.Color(0x86a6a6), H = troughAt(s);
  b.within(frame(well), () => {
    arcStones(b, mat, { r0: r, r1: r + 0.24, y0: -0.02, y1: RIM - 0.1, a0: 0, a1: TAU }, 0.6, (i) => c(i), 3700, { outer: true, inner: true, bev: 0.03 });
    arcStones(b, mat, { r0: r - 0.03, r1: r + 0.3, y0: RIM - 0.1, y1: RIM, a0: 0, a1: TAU }, 0.8, (i) => (n === 3 ? shade(i % 2 ? B.RED : B.CREAM, i, 0.04) : c(i + 5)), 3720, { outer: true, inner: true, bev: 0.03 });
    b.lathe(mat, [[r + 0.02, 0.1], [0.001, 0.1]], far ? 8 : 26, () => wet);
    // Quellstein: Aus einem Pfeiler läuft ständig frisches Wasser nach
    b.within(frame(pol(wellAngle(s), r + 0.1, 0), wellAngle(s) + Math.PI), () => { b.slab(mat, -0.3, 0.3, 0, 1.25, -0.28, 0.1, c(3), { bev: 0.03 }); b.slab(mat, -0.37, 0.37, 1.25, 1.38, -0.34, 0.16, c(4), { bev: 0.04, under: true }); b.block(mat, 0, 0.98, 0.18, 0.16, 0.1, 0.2, c(5), 'z', 0.06); if (n > 3) b.blob(n === 6 && !far ? k.a.m.gold : mat, v3(0, 1.52, -0.08), 0.15, 0.16, 0.15, n === 6 ? new THREE.Color(A.GOLD) : c(6), 1, 1, 0, far ? 6 : 14, far ? 4 : 9); });
  });
  // Gabelpfosten auf Steinfuß
  b.within(frame(foot, wellAngle(s)), () => {
    b.slab(mat, -0.34, 0.34, 0, 0.3, -0.34, 0.34, c(7), { bev: 0.04 });
    b.within(frame(v3(0, 0.3, 0)), () => b.lathe(n === 3 ? x.m.wood : mat, [[0.17, 0], [0.13, 0.12], [0.11, POST - 0.62], [0.17, POST - 0.54], [0.17, POST - 0.46], [0.001, POST - 0.46]], far ? 6 : 14, (_a, i) => (n === 3 ? new THREE.Color(i > 2 ? B.CREAM : B.RED) : c(i))));
  });
  // Trog mit Auslauf in die Rinne
  b.within(frame(H, s.turn), () => {
    arcStones(b, mat, { r0: 0.42, r1: 0.6, y0: -0.02, y1: TROUGH, a0: 0, a1: TAU }, 0.3, (i) => c(i + 11), 3740, { outer: true, inner: true, bev: 0.03 }); b.lathe(mat, [[0.44, 0.16], [0.001, 0.16]], far ? 6 : 18, () => wet);
  });
  const p0 = s.path[0]; for (let i = 0; i + 1 < s.path.length; i++) {
    const p = s.path[i], q = s.path[i + 1], d = q.clone().sub(p), L = Math.hypot(d.x, d.z);
    b.within(frame(p.clone().lerp(q, 0.5).setY(0), Math.atan2(d.x, d.z)), () => {
      const m = far ? 1 : Math.max(1, Math.round(L / 0.8)); b.quad(mat, v3(-0.15, 0.05, L / 2), v3(0.15, 0.05, L / 2), v3(0.15, 0.05, -L / 2), v3(-0.15, 0.05, -L / 2), wet, 1.2);
      for (let j = 0; j < m; j++) for (const e of [-1, 1]) b.slab(mat, e > 0 ? 0.13 : -0.27, e > 0 ? 0.27 : -0.13, -0.02, 0.17, -L / 2 - (i ? 0 : 0.1) + (j * L) / m + 0.004, -L / 2 + ((j + 1) * L) / m + (i < s.path.length - 2 && e === 1 ? 0.1 : 0), c(j * 3 + e + i * 11), { bev: 0.025 });
    });
  }
  b.block(mat, lerp(H.x, p0.x, 0.8), 0.28, lerp(H.z, p0.z, 0.8), 0.2, 0.12, 0.2, c(8), 'x', 0.04);
}
export function sweepParts(s: Sweep): Part[] {
  const L = armOf(s), at = s.foot.clone().setY(POST), tipY = (t: number) => lowAt(t) + PAIL + ROPE_L, up = (t: number) => Math.asin(clamp((tipY(t) - POST) / L, -1, 1)), P = v3(0, 0, 0);
  const tip = (t: number) => { const a = yawAt(s, t), e = Math.cos(up(t)) * L; return P.set(Math.sin(a) * e, tipY(t) - POST, Math.cos(a) * e); };
  const met = (k: Kits) => (s.n === 3 ? k.a.bronze.bronze : k.M.m.iron), tone = new THREE.Color(s.n === 3 ? B.BRONZE : 0x7a7f85);
  return [
    { name: 'schwengel', at, move: (o, t) => { o.rotation.order = 'YXZ'; o.rotation.set(-up(t), yawAt(s, t), 0); }, build: (k) => {
      const { t, b, far } = k; t.log(v3(0, 0, -1.5), v3(0, 0, L + 0.08), 0.085, 0.045, { mat: t.m.wood, tint: s.n === 3 ? peeled(3760) : paintOf(s.n), seed: 3760, seg: 10, rings: 4 });
      b.blob(k.x.m.stone, v3(0, -0.1, -1.35), 0.26, 0.24, 0.26, stoneOf(k, s.n).c(2), 5, 0.9, 0.02, far ? 6 : 14, far ? 4 : 9); if (!far) { t.coil(v3(0, 0, -1.35), v3(0, 0, 1), 0.1, 4, 0.02, 3761); t.coil(v3(0, 0, 0), v3(0, 0, 1), 0.09, 4, 0.02, 3762); }
      b.block(met(k), 0, -0.02, 0, 0.3, 0.07, 0.07, tone, 'x', 0.1);
    } },
    { name: 'schoepfseil', at, move: (o, t) => { o.position.copy(tip(t)); }, build: ({ t, far }) => t.tube(t.m.rope, [v3(0, 0.03, 0), v3(0, -ROPE_L, 0)], far ? 0.03 : 0.018, v3(0, 0, 1), shade(ROPE, 1), { sides: far ? 3 : 5 }) },
    // Ursprung = Aufhängung am Rand des Eimers, darum kippt er
    { name: 'eimer', at, move: (o, t) => { o.position.copy(tip(t)); o.position.y -= ROPE_L; o.rotation.order = 'YXZ'; o.rotation.set(1.9 * tipAt(t), yawAt(s, t), 0.03 * Math.sin(t * 1.7)); }, build: (k) => {
      const { b, x, far } = k, n = far ? 7 : 16, y = -PAIL; b.lathe(x.m.wood, [[0.001, y], [0.15, y], [0.2, 0], [0.17, 0], [0.14, y + 0.05], [0.001, y + 0.05]], n, (a) => shade(0xc79a62, Math.floor(a * 2.4), 0.12));
      if (!far) for (const e of [0.1, 0.32]) b.lathe(met(k), [[0.155 + e * 0.12, y + e - 0.025], [0.17 + e * 0.12, y + e], [0.155 + e * 0.12, y + e + 0.025]], n, () => tone); b.block(met(k), 0, 0.0, 0, 0.42, 0.04, 0.04, tone, 'x', 0.1);
    } },
  ];
}
/** Wasser: Zisterne mit Quellstrahl, Trog, Guss aus dem Eimer und der Lauf durch die Rinne. */
export const sweepWater = (s: Sweep): Effects => (g, _d, anims) => {
  const calm = poolMaterial(anims, 0x7fb3b8, 0.14), jet = waterMaterial(anims, 1.6), a = wellAngle(s), H = troughAt(s);
  g.add(pool(s.r - 0.01, LEVEL, s.well, calm, 0.3), pool(0.42, 0.36, H, calm, 0.18));
  g.add(stream(spout(pol(a, s.r - 0.12, 0.97).add(s.well), pol(a + Math.PI, 1, 0), 0.26, 0.56, 8), 0.075, jet, 0.05));
  const guss = streamMaterial(anims, 0x8fb8bc, 2.2), lauf = streamMaterial(anims, 0x86b2b8, 1.0), from = pol(s.turn, 0.2, 0.86).add(H);
  g.add(stream(range(0, 1, 6).map((q) => from.clone().add(pol(s.turn, 0.12 * q, -0.5 * q * q))), 0.13, guss.mat, 0.08));
  // vom Trog in die Rinne und an ihr entlang
  const bed = s.path.map((p) => p.clone().setY(0.085)), path = [H.clone().lerp(s.path[0], 0.62).setY(0.36), H.clone().lerp(s.path[0], 0.88).setY(0.35), s.path[0].clone().setY(0.1), ...bed.slice(1)];
  g.add(stream(path.flatMap((p, i) => (i ? range(0, 1, 5).slice(1).map((q) => path[i - 1].clone().lerp(p, q)) : [p])), 0.23, lauf.mat, 0.07));
  anims.push((t) => { const q = cycle(t, T); guss.set(((q - 11.3) / 0.35) * 0.6, ((q - 14) / 0.35) * 0.6); const head = (cycle(q - 11.7, T)) * 1.25; lauf.set(head, head - 5); });
};
