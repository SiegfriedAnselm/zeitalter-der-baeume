// Steinlager, Ausbaustufen 2–6 (s_stonestore). Immer dasselbe Bild: ein runder Hof mit Tor, ringsum überdachte Kammern mit sortierten Haufen
// (links Flusssteine, hinten Feuerstein, rechts Platten). In der Mitte schwenkt ein Kran einen Stein vom Wagen auf den Steinblock und wieder zurück.
// 2 Ringmauer unter Stroh mit Tor aus Riesensteinen und Hebebaum, 3 Rundbau mit roten Säulen und Löwentor (Mykene), 4 Säulengang aus Marmor mit Tempelgiebel und Drehkran,
// 5 Burghof mit Zinnen, Tortürmen, Bergfried und Tretradkran, 6 Bogenhof mit Kuppel, Triumphbogen und Messingkran. Meter (Platz 5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { stoneWall } from './antikhof';
import { treadWheel } from './baustoff';
import * as B from './bronze';
import { cycle, track } from './fliessen';
import { thatch, ridgeRoll } from './jungstein';
import { hash01 } from './kit';
import { torch, TORCH_H } from './krieger';
import { plinth, stoneOf } from './krieger-stufen';
import { gear } from './kultur';
import { dryWall, forkPost, heap, pole, stocked } from './lager';
import { beam4, bedOf, court, dray, ground, slope, wheelOf } from './lager-stufen';
import { battlement, coneRoof, corbelRing, cornice, cresset, drum, onFace, QUOIN, quoins, wall, type Box } from './mittelalter';
import { ASHLAR_TONES, BLUE as REN_BLUE, CORNICE_H, dome, domeLantern, facade, GOLD as REN_GOLD, pilaster, rustica, starCornice, tone, type Bay } from './renaissance';
import { SLATE } from './stahl';
import { slab } from './steinlager';
import { eachSide, polySlab, type Kits, type StageSpec, type Stages } from './stufen';
import { frame, pick, pol, range, shade, TAU, v3, type V } from './teile';
import { peeled, ROPE, STONE } from './urzeit';

const { lerp } = THREE.MathUtils;

const R = 4.5, EO = 3.85, EI = 2.35, ES = Math.PI / 8, TAN = Math.tan(ES), COS = Math.cos(ES), MID = 2.8;
/** Die fünf Kammern und die Strahlen, an denen sie enden. */
const BAYS = [-90, -135, 180, 135, 90].map((q) => (q * Math.PI) / 180), RAYS = [-67.5, -112.5, -157.5, 157.5, 112.5, 67.5].map((q) => (q * Math.PI) / 180);
const FULL = new THREE.Color(0xffffff), clear = (x: number, z: number) => (Math.hypot(x, z) > 4.05 && !(Math.abs(x) < 1.3 && z > 0)) || (Math.hypot(x, z) < 2.2 && z < 0.3);
const ray = (a: number, r: number, y: number) => pol(a, r / COS, y);

// ── Gemeinsames ─────────────────────────────────────

/** Sockelring unter Kammern und Mauer; vorn bleibt die Durchfahrt frei. */
function ring({ b }: Kits, mat: THREE.Material, r0: number, r1: number, y0: number, y1: number, c: (s: number) => THREE.Color, from = 1, to = 7, under = false) {
  const P = (r: number, i: number, y: number) => ray((i - 0.5) * 2 * ES, r, y);
  for (let i = from; i <= to; i++) {
    const t = c(i * 7 + r1 * 10), uv = [i * 0.4, i * 0.3];
    b.quad(mat, P(r1, i, y0), P(r1, i + 1, y0), P(r1, i + 1, y1), P(r1, i, y1), t, 1.6, uv, [0.86, 1]); b.quad(mat, P(r0, i + 1, y0), P(r0, i, y0), P(r0, i, y1), P(r0, i + 1, y1), t, 1.6, uv, [0.8, 0.95]);
    b.quad(mat, P(r1, i, y1), P(r1, i + 1, y1), P(r0, i + 1, y1), P(r0, i, y1), t, 1.6, uv); if (under) b.quad(mat, P(r1, i + 1, y0), P(r1, i, y0), P(r0, i, y0), P(r0, i + 1, y0), t, 1.6, uv, [0.7, 0.7]);
  }
  b.quad(mat, P(r0, from, y0), P(r1, from, y0), P(r1, from, y1), P(r0, from, y1), c(3), 1.6); b.quad(mat, P(r1, to + 1, y0), P(r0, to + 1, y0), P(r0, to + 1, y1), P(r1, to + 1, y1), c(4), 1.6);
}
/** Satteldach im Achteck über den Kammern: innen und außen je eine Fläche, Grate und First aus `cap`. */
function ringRoof(k: Kits, mat: THREE.Material, q: { ri: number; yi: number; rm: number; ym: number; ro: number; yo: number }, tones: number[], cap: [THREE.Material, number], seed: number, ribs = false) {
  const { b } = k;
  BAYS.forEach((a, i) => {
    const L = a - ES, Q = a + ES; slope(k, mat, [ray(L, q.ro, q.yo), ray(Q, q.ro, q.yo), ray(Q, q.rm, q.ym), ray(L, q.rm, q.ym)], tones, seed + i * 90, 0.26, 0.3, ribs); slope(k, mat, [ray(Q, q.ri, q.yi), ray(L, q.ri, q.yi), ray(L, q.rm, q.ym), ray(Q, q.rm, q.ym)], tones, seed + 40 + i * 90, 0.26, 0.3, ribs);
    b.beam(cap[0], ray(L, q.rm, q.ym + 0.05), ray(Q, q.rm, q.ym + 0.05), 0.17, 0.12, new THREE.Color(cap[1]), { bevel: 0.25 });
  });
  RAYS.forEach((a) => { for (const [r, y] of [[q.ro, q.yo], [q.ri, q.yi]]) b.beam(cap[0], ray(a, r, y + 0.06), ray(a, q.rm, q.ym + 0.05), 0.15, 0.1, new THREE.Color(cap[1]), { bevel: 0.25 }); });
}
/** Alle Kammern: Außenwand (`out` mit Blick nach außen), Innenseite, halbhohe Trennmauern, Stirnwände zum Tor hin. */
function chambers(k: Kits, n: number, P: number, H: number, inside: THREE.Material, c: number, out: (w: number, i: number) => void, end: (w: number, s: number) => void) {
  const { b } = k, { mat, c: tint } = stoneOf(k, n), w = EO * TAN * 2, wi = (EO - 0.3) * TAN * 2, L = (EO - EI) / COS, col = new THREE.Color(c);
  BAYS.forEach((a, i) => { b.within(frame(pol(a, EO, P), a), () => { out(w, i); b.quad(inside, v3(wi / 2, 0, -0.33), v3(-wi / 2, 0, -0.33), v3(-wi / 2, H, -0.33), v3(wi / 2, H, -0.33), col, 2.4, [i * 0.3, 0], [0.86, 0.72]); }); });
  RAYS.forEach((a, i) => {
    const edge = i === 0 || i === 5, s = i ? 1 : -1;
    if (edge) b.within(frame(pol(a, (EI + EO) / 2 / COS, P), a - (s * Math.PI) / 2), () => { end(L, s); b.quad(inside, v3(L / 2, 0, -0.3), v3(-L / 2, 0, -0.3), v3(-L / 2, H, -0.3), v3(L / 2, H, -0.3), col, 2.4, [0.2, 0], [0.86, 0.72]); b.quad(mat, ...((e: number) => (e < 0 ? [v3(e, 0, -0.3), v3(e, 0, 0), v3(e, H, 0), v3(e, H, -0.3)] : [v3(e, 0, 0), v3(e, 0, -0.3), v3(e, H, -0.3), v3(e, H, 0)]) as [V, V, V, V])((s * L) / 2), tint(i), 1.6); });
    else b.within(frame(pol(a, 0, P), a), () => { b.slab(mat, -0.13, 0.13, 0, 0.95, EI / COS + 0.12, EO / COS - 0.3, tint(i + 20), { bev: 0.03 }); b.slab(mat, -0.17, 0.17, 0.95, 1.05, EI / COS + 0.08, EO / COS - 0.3, tint(i + 30), { bev: 0.02, under: true }); });
  });
}
/** Steinmann, das Zeichen des Lagers; Höhe etwa 2,1 r. */
function cairn(k: Kits, n: number, r: number) {
  const { b, t, S, M } = k; let y = 0, gold = n === 6;
  for (const [i, q] of [1, 0.8, 0.63, 0.47, 0.3].entries()) { const e = q * r, h = e * 0.62; b.blob(gold ? S.r.brass : n === 5 && i === 4 ? M.m.gold : t.m.stone, v3((hash01(i) - 0.5) * 0.2 * r, y + h, 0), e * 1.1, h, e, gold ? tone(REN_GOLD) : shade(n === 5 && i === 4 ? A.GOLD : n > 3 ? [0xf6eee0, 0xd9d2c6, 0xfaf4e6, 0xe6d3b0, 0xfaf4ea][i] : [0xe6d0a8, 0xb9b4ae, 0xf0e2c8, 0xc9a878, 0xf4ead8][i], i, 0.04), 11950 + i, 0.9, t.hi && !gold ? 0.03 : 0, t.hi ? 16 : 9, t.hi ? 9 : 6); y += h * 1.86; }
}

// ── Ware ────────────────────────────────────────────

const floorOf = [0, 0, 0.02, 0.14, 0.16, 0.14, 0.18];
/** Schüttung je Stufe: Höhe vorn und hinten, Höhe der Plattenstapel. Der Vorrat wächst sichtbar mit (Spieler, 24.12.). */
const BULK: Record<number, [number, number, number]> = { 2: [0, 0, 1], 3: [0.6, 1.7, 1.15], 4: [0.85, 1.95, 1.3], 5: [1.1, 2.15, 1.42], 6: [1.35, 2.4, 1.55] };
/** Stufe 3 bis 6: lose Steine füllen die Kammer von Wand zu Wand, hinten höher als vorn; ein Brett hält sie (`curbs`). */
function bulk({ t, b }: Kits, n: number, fill: number, size: number, core: number, put: (p: V, i: number) => void) {
  const f = Math.sqrt(fill), hf = BULK[n][0] * f, hb = BULK[n][1] * f, z0 = EI - MID + 0.12, z1 = lerp(z0, EO - 0.4 - MID, 0.35 + 0.65 * f), half = (z: number) => (z + MID) * TAN - 0.24, top = (z: number) => lerp(hf, hb, (z - z0) / (z1 - z0)), c = new THREE.Color(core), e = size * 0.4, A0 = half(z0), A1 = half(z1);
  b.quad(t.m.stone, v3(A0, 0, z0 + e), v3(-A0, 0, z0 + e), v3(-A0, hf - e, z0 + e), v3(A0, hf - e, z0 + e), c, 1); b.quad(t.m.stone, v3(A0, hf - e, z0 + e), v3(-A0, hf - e, z0 + e), v3(-A1, hb - e, z1), v3(A1, hb - e, z1), c, 1);
  const step = size * 0.92, rows = Math.max(1, Math.round((hf - size * 0.5) / (step * 0.86))), deep = Math.max(2, Math.round(Math.hypot(z1 - z0, hb - hf) / step)); let i = 0;
  const row = (y: number, z: number, shift: number) => { const w = half(z) * 2 - size * 0.5, m = Math.max(2, Math.round(w / step)); for (let q = 0; q < m; q++, i++) put(v3(lerp(-w / 2, w / 2, (q + 0.5 + (shift ? 0.22 : -0.22)) / m), y + (hash01(i) - 0.5) * 0.05, z + (hash01(i + 9) - 0.5) * 0.06), i); };
  for (let j = 0; j < rows; j++) row(size * 0.4 + j * step * 0.86, z0 + size * 0.35, j % 2);
  for (let j = 0; j <= deep; j++) { const z = lerp(z0 + size * 0.35, z1 - size * 0.2, j / deep); row(Math.max(size * 0.4, top(z) - size * 0.42), z, (rows + j) % 2); }
}
/** Bohlen vor den drei Kammern mit losen Steinen, zwischen kurzen Pfosten. */
function curbs(k: Kits, n: number) {
  const { b, x } = k, h = BULK[n][0] * 0.62, z = EI - MID + 0.02, w = EI * TAN - 0.2, N = k.far ? 1 : Math.max(2, Math.round(h / 0.2)), y = floorOf[n], c = [0, 0, 0, 0xc79a62, 0xb98d5e, 0x9a6f48, 0xa8794e][n];
  for (const a of BAYS.slice(0, 3)) b.within(frame(pol(a, MID, y), a), () => { for (let i = 0; i < N; i++) b.block(x.m.wood, 0, ((i + 0.5) * h) / N, z, w * 2, h / N - 0.015, 0.07, shade(c, i + a, 0.08), 'x', 0.1); if (!k.far) for (const s of [-1, 1]) b.block(x.m.wood, s * (w - 0.12), h / 2 + 0.04, z - 0.07, 0.1, h + 0.08, 0.08, shade(c, s + 5, 0.05), 'y', 0.1); });
}
const stock = (n: number) => (k: Kits, fill: number) => {
  if (!fill) return;
  const { t, b } = k, { m, hi } = t, size = Math.sqrt(fill), y = floorOf[n], spin = (p: V, s: number, fn: () => void) => b.within(frame(p, hash01(s) * TAU, 0, (hash01(s + 1) - 0.5) * 0.5), fn);
  BAYS.forEach((a, j) => b.within(frame(pol(a, MID, y), a), () => {
    const river = (p: V, i: number, g = 0) => spin(p, 11100 + i + j * 60, () => { const r = (hi ? 0.2 : 0.31) * (1.1 - g * 0.25) * (0.88 + hash01(i) * 0.26); b.blob(m.stone, v3(0, 0, 0), r * 1.15, r * 0.82, r, shade([...STONE, 0xd6c8b2, 0xf0e2c8][i % 6], i, 0.08), i, 0.94, hi ? 0.02 : 0, hi ? 12 : 7, hi ? 8 : 4); });
    const flint = (p: V, i: number) => spin(p, 11300 + i, () => { const r = (hi ? 0.165 : 0.27) * (0.8 + hash01(i) * 0.4), chalk = i % 3 === 0; b.blob(m.stone, v3(0, 0, 0), r * 1.25, r * 0.85, r, shade(chalk ? 0xf2e9d6 : 0x7d726a, i, 0.14), i, 0.8, hi ? 0.13 : 0, 9, 6); if (chalk && hi) b.blob(m.stone, v3(r * 0.34, r * 0.12, r * 0.2), r * 0.98, r * 0.7, r * 0.8, shade(0x75695f, i, 0.12), i + 3, 0.75, 0.1, 9, 6); });
    if (n > 2 && j < 2) bulk(k, n, fill, hi ? 0.38 : 0.68, 0xa89880, river);
    else if (n > 2 && j === 2) bulk(k, n, fill, hi ? 0.34 : 0.64, 0x6e6a68, flint);
    else if (j < 2) heap(t, v3(0, 0, 0), 0.8 * size, 1.4 * size, 0.36, 0xa89880, 1 + j * 9, river);
    else if (j === 2) heap(t, v3(0, 0, 0), 0.82 * size, 1.35 * size, 0.3, 0x6e6a68, 2, flint);
    else [[-0.5, 0.2, 11], [0.44, 0.24, 13], [-0.04, -0.4, 8]].forEach(([px, pz, N0], q) => { const M0 = Math.round(N0 * BULK[n][2]), N = stocked(hi ? M0 : Math.ceil(M0 / 2), fill), h = hi ? 0.125 : 0.25; for (let i = 0; i < N; i++) { const s = 11500 + j * 90 + q * 20 + i; b.within(frame(v3(px + (hash01(s) - 0.5) * 0.08, h * (i + 0.5) + 0.01, pz + (hash01(s + 1) - 0.5) * 0.08), hash01(s + 2) * TAU), () => slab(t, 0.37 * (0.92 + hash01(s + 3) * 0.16), h * 0.94, s)); } });
  }));
};

// ── Kran ────────────────────────────────────────────

const REACH = 1.84, SWING = 0.87, T = 36, SPOT = v3(REACH * Math.sin(SWING), 0, REACH * Math.cos(SWING));
/** 0 = Last unten, 1 = oben. Der Stein kommt vom Wagen auf den Steinblock, nach einer Pause geht er zurück. */
const liftAt = (t: number) => track(cycle(t, T), [[2, 0], [7.5, 1], [12.5, 1], [17.5, 0], [20, 0], [25.5, 1], [30.5, 1], [35.5, 0]]);
const turnAt = (t: number) => track(cycle(t, T), [[7.2, -SWING], [12.8, SWING], [25.2, SWING], [30.8, -SWING]]);
const turned = (p: V, a: number) => p.clone().applyAxisAngle(v3(0, 1, 0), a);
type Part = NonNullable<StageSpec['moving']>[number];
/** Ablauf eines Krans: `lift` 0 = Last unten, 1 = oben; `turn` = Winkel des Auslegers; `low` = Höhe des Hakens, wenn die Last unten ist. */
export interface CraneMove { lift: (t: number) => number; turn: (t: number) => number; low: number; /** Hubhöhe des Drehkrans, ohne Angabe 1,4 m. */ high?: number; load: (k: Kits) => void }
/** Teil, das mit dem Kran schwenkt: `at` = Ort im Kran, `rot` = Drehung um die eigene Querachse. */
function orbit(mv: CraneMove, name: string, at: V, build: (k: Kits) => void, o: { lift?: (t: number) => number; rot?: (t: number) => number; stretch?: (t: number) => number; sway?: number } = {}): Part {
  const p0 = turned(at, mv.turn(0));
  return { name, at: p0, build, move: (g, t) => { const a = mv.turn(t), p = turned(at, a).sub(p0), up = o.lift?.(t) ?? 0; g.position.set(p.x, up, p.z); g.rotation.order = 'YXZ'; g.rotation.set(o.rot?.(t) ?? 0, a + (o.sway ?? 0) * Math.sin(t * 0.8) * mv.lift(t), 0); if (o.stretch) g.scale.y = o.stretch(t); } };
}
const DROP = 0.98;
/** Findling im Seil (2, 3) oder grob behauener Block mit Schlingen; Ursprung = Haken, Unterseite bei -DROP. */
const stoneLoad = (n: number) => ({ b, t, M, far }: Kits) => {
  const c = new THREE.Color(ROPE), { m } = t, mid = -DROP + 0.33;
  if (n < 4) { b.blob(m.stone, v3(0, mid, 0), 0.38, 0.33, 0.38, shade(0xe0ccab, 3), 11850, 0.92, far ? 0 : 0.02, far ? 10 : 20, far ? 7 : 13); if (!far) for (let i = 0; i < 3; i++) t.tube(m.rope, range(0, TAU, 22).slice(0, -1).map((q) => pol((i / 3) * Math.PI, Math.sin(q) * 0.405, mid + Math.cos(q) * 0.355)), 0.016, v3(Math.cos((i / 3) * Math.PI), 0.01, -Math.sin((i / 3) * Math.PI)), shade(ROPE, i), { sides: 5, closed: true }); }
  else { const s = n === 4 ? A.marble(2) : pick(n === 5 ? QUOIN : ASHLAR_TONES, 5); b.within(frame(v3(0, 0, 0), 0.1), () => { b.block(t.m.stone, 0, mid, 0, 0.66, 0.62, 0.6, s, 'y', 0.06); if (!far) for (const q of [0, Math.PI / 2]) b.within(frame(v3(0, 0, 0), q), () => { const w = q ? 0.325 : 0.355; t.tube(m.rope, [v3(-w, mid + 0.33, 0), v3(w, mid + 0.33, 0), v3(w, mid - 0.32, 0), v3(-w, mid - 0.32, 0)], 0.02, v3(0, 0, 1), c, { sides: 5, closed: true }); }); }); }
  for (let i = 0; i < 4; i++) b.tube(m.rope, [v3(0, 0, 0), pol((i / 4) * TAU + 0.1, 0.24, mid + 0.29)], [far ? 0.03 : 0.018], c, 5);
  if (!far) b.tube(n < 4 ? m.rope : M.m.iron, [v3(0, 0.1, 0), v3(0, 0.03, 0.05), v3(0, -0.03, 0.035), v3(0, -0.05, -0.02), v3(0, 0, -0.05)], [0.02], n < 4 ? c : new THREE.Color(0x8d8a88), 6);
};
const lowOf = (n: number) => (n > 3 ? 0.05 : 0) + bedOf(n) + 0.01 + DROP;

const own = (n: number): CraneMove => ({ lift: liftAt, turn: turnAt, low: lowOf(n), load: stoneLoad(n) });

/** Hebebaum mit Gegengewicht aus Stein (Stufe 2 und 3): der lange Arm hebt, die Gabel dreht sich mit. */
const LEVER = { L: 1.98, p: 0.38 }, pivotOf = [0, 0, 2.95, 3.35];
const leverTip = (n: number, lift: number) => { const a = lerp(-LEVER.p, LEVER.p, lift); return v3(0, pivotOf[n] + LEVER.L * Math.sin(a), LEVER.L * Math.cos(a)); };
function leverParts(n: number, mv: CraneMove): Part[] {
  const { L, p } = LEVER, Y = pivotOf[n], pitch = (t: number) => lerp(-p, p, mv.lift(t)), tip = (t: number) => leverTip(n, mv.lift(t)), rope = leverTip(n, 0).y - mv.low, p0 = turned(tip(0), mv.turn(0));
  return [
    { name: 'hebel', at: v3(0, Y, 0), move: (g, t) => { g.rotation.order = 'YXZ'; g.rotation.set(-pitch(t), mv.turn(t), 0); }, build: (k) => {
      const { b, t, a, x, far } = k, m = t.m;
      if (n === 2) t.log(v3(0, 0, -1.3), v3(0, 0, L + 0.12), 0.12, 0.07, { mat: m.wood, tint: peeled(720), seed: 720, seg: 12, rings: 8, knots: 2 });
      else { b.beam(x.m.wood, v3(0, 0, -1.35), v3(0, 0, L + 0.1), 0.17, 0.2, new THREE.Color(B.RED), { bevel: 0.2 }); for (const z of [-0.75, 0.55, 1.2, L + 0.02]) b.block(a.m.bronze, 0, 0, z, 0.2, 0.23, 0.09, new THREE.Color(B.BRONZE), 'z', 0.2); }
      b.block(n === 2 ? x.m.wood : a.m.bronze, 0, 0, 0, 0.62, 0.09, 0.09, new THREE.Color(n === 2 ? 0x8a6340 : B.BRONZE), 'x', 0.3);
      b.blob(m.stone, v3(0, -0.34, -1.1), 0.36, 0.34, 0.34, shade(0xc9bba4, 4), 725, 0.8, far ? 0 : 0.03, far ? 9 : 18, far ? 6 : 11);
      if (!far) for (const z of [-1.24, -0.98]) t.tube(m.rope, range(0, TAU, 20).slice(0, -1).map((q) => v3(Math.sin(q) * 0.35, -0.26 + Math.cos(q) * 0.42, z)), 0.022, v3(0, 0, 1), shade(ROPE, z * 9), { sides: 5, closed: true });
      if (!far) t.coil(v3(0, 0, L), v3(0, 0, 1), n === 2 ? 0.085 : 0.13, 4, 0.02, 727);
    } },
    { name: 'gabel', at: v3(0, 0, 0), move: (g, t) => { g.rotation.y = mv.turn(t); }, build: ({ b, t, a, x }) => {
      if (n === 2) { for (const s of [-1, 1]) t.log(v3(s * 0.06, 0.2, 0), v3(s * 0.24, Y + 0.24, 0), 0.12, 0.085, { mat: t.m.wood, tint: peeled(730 + s), seed: 730 + s, seg: 11, rings: 6 }); t.coil(v3(0, 1.0, 0), v3(0, 1, 0), 0.23, 5, 0.024, 733); }
      else { for (const s of [-1, 1]) { b.block(x.m.wood, s * 0.24, Y / 2 + 0.2, 0, 0.16, Y + 0.02, 0.26, new THREE.Color(B.BLUE), 'y', 0.15); b.block(a.m.bronze, s * 0.24, Y, 0, 0.2, 0.24, 0.3, new THREE.Color(B.BRONZE), 'y', 0.2); b.blob(a.m.bronze, v3(s * 0.24, Y + 0.3, 0), 0.1, 0.1, 0.1, new THREE.Color(B.BRONZE), 1, 1, 0, 10, 6); } for (const y of [0.55, 1.7]) b.block(x.m.wood, 0, y, 0, 0.34, 0.16, 0.2, new THREE.Color(B.OCHRE), 'x', 0.1); }
    } },
    { name: 'last', at: p0, move: (g, t) => { const q = turned(tip(t), mv.turn(t)).sub(p0), s = mv.lift(t); g.position.copy(q); g.rotation.set(0, mv.turn(t) + 0.12 * s * Math.sin(t * 0.7), 0.02 * s * Math.sin(t * 1.9)); }, build: (k) => { k.b.tube(k.t.m.rope, [v3(0, 0, 0), v3(0, -rope, 0)], [k.far ? 0.03 : 0.024], new THREE.Color(ROPE), 7); k.b.within(frame(v3(0, -rope, 0)), () => mv.load(k)); } },
  ];
}

const JIB = [0, 0, 0, 0, 3.75, 4.15, 4.35], SR = [0, 0, 0, 0, 0.2, 0.22, 0.24], WINCH: Record<number, V> = { 4: v3(0, 1.0, -0.42), 5: v3(0, 1.12, -0.98), 6: v3(0, 1.05, -0.42) };
/** Drehkran (Stufe 4 bis 6): Ständer mit Ausleger; Haspel mit Speichen, Tretrad oder Zahnrad mit Kurbel wickelt das Seil auf. */
const LIFT = 1.4;
function jibParts(n: number, mv: CraneMove): Part[] {
  const Y = JIB[n], r = SR[n], low = mv.low, H = mv.high ?? LIFT, w = WINCH[n], dr = n === 5 ? 0.15 : 0.13, len = Y - low;
  return [
    { name: 'kran', at: v3(0, 0, 0), move: (g, t) => { g.rotation.y = mv.turn(t); }, build: (k) => jib(k, n, Y, r, w, dr) },
    orbit(mv, 'seil', v3(0, Y, REACH), ({ b, t }) => b.tube(t.m.rope, [v3(0, 0, 0), v3(0, -len, 0)], [b.far ? 0.03 : 0.024], new THREE.Color(ROPE), 7), { stretch: (t) => (len - H * mv.lift(t)) / len }),
    orbit(mv, 'last', v3(0, low, REACH), mv.load, { lift: (t) => H * mv.lift(t), sway: 0.08 }),
    orbit(mv, 'rolle', v3(0, Y, REACH - r), (k) => wheelOf(k, n, r), { rot: (t) => -(H * mv.lift(t)) / r }),
    orbit(mv, 'haspel', w, (k) => winch(k, n, dr), { rot: (t) => -(H * mv.lift(t)) / dr }),
  ];
}
/** Kran der Stufe `n` (2, 3 Hebebaum, 4 bis 6 Drehkran), Ursprung = Fuß am Boden, Ausleger bei Winkel 0 nach +Z. */
export const craneParts = (n: number, mv: CraneMove): Part[] => (n < 4 ? leverParts(n, mv) : jibParts(n, mv));
/** Ort des Hakens im selben System; Reichweite in Ruhe: `CRANE_REACH`. */
export const CRANE_REACH = REACH;
export const craneHook = (n: number, mv: CraneMove, t: number): V => turned(n < 4 ? leverTip(n, mv.lift(t)).sub(v3(0, leverTip(n, 0).y - mv.low, 0)) : v3(0, mv.low + (mv.high ?? LIFT) * mv.lift(t), REACH), mv.turn(t));
/** Setzt bewegte Teile an einen anderen Ort und auf eine andere Größe. */
export const placed = (parts: Part[], at: V, scale: number): Part[] => parts.map((p) => ({ ...p, at: p.at.clone().multiplyScalar(scale).add(at), build: (k) => k.b.within(new THREE.Matrix4().makeScale(scale, scale, scale), () => p.build(k)), move: (o, t) => { p.move(o, t); o.position.multiplyScalar(scale); } }));
function jib(k: Kits, n: number, Y: number, r: number, w: V, dr: number) {
  const { b, x, a, M, S, t, far } = k, wood = x.m.wood, c = (s: number) => shade([0, 0, 0, 0, A.OAK, 0x8f6440, 0x7a4a34][n], s, 0.05), met = n === 6 ? S.r.brass : n === 4 ? a.m.bronze : M.m.iron, mc = new THREE.Color(n === 6 ? REN_GOLD : n === 4 ? 0xc98d4c : 0x6d757d), y1 = Y + r + 0.16, tail = n === 5 ? -0.7 : -0.85;
  b.block(wood, 0, (y1 + 0.2) / 2 + 0.1, 0, 0.26, y1, 0.26, c(1), 'y', 0.14);
  // Doppelter Ausleger, dazwischen läuft das Rad
  for (const s of [-1, 1]) { b.beam(wood, v3(s * 0.12, Y, tail), v3(s * 0.12, Y, REACH - r + 0.16), 0.08, 0.2, c(2 + s), { bevel: 0.15 }); b.beam(wood, v3(s * 0.12, 2.35, 0.08), v3(s * 0.12, Y - 0.08, 1.15), 0.08, 0.16, c(6 + s), { bevel: 0.15 }); b.block(met, s * 0.17, Y, REACH - r, 0.03, 0.24, 0.2, mc, 'x', 0.1); }
  b.block(met, 0, Y, REACH - r, 0.4, 0.05, 0.05, mc, 'x', 0.1); for (const y of [0.55, 2.35]) b.block(met, 0, y, 0, 0.3, 0.12, 0.3, mc, 'y', 0.05); b.block(met, 0, Y, 0, 0.36, 0.26, 0.3, mc, 'z', 0.05);
  // Gegengewicht am kurzen Ende
  const g = stoneOf(k, n); b.block(g.mat, 0, Y - 0.3, tail + 0.12, 0.5, 0.42, 0.42, g.c(4), 'y', 0.1); for (const s of [-1, 1]) b.block(met, s * 0.18, Y - 0.12, tail + 0.12, 0.05, 0.36, 0.1, mc, 'y', 0);
  // Seil: über das Rad, auf dem Ausleger zurück und hinter dem Ständer hinab zur Trommel
  const rope = (q: V[]) => b.tube(t.m.rope, q, [far ? 0.03 : 0.022], new THREE.Color(ROPE), 6), top = Y + r; if (!far) rope(range(0, Math.PI / 2, 6).map((q) => v3(0.0, Y + Math.sin(q) * r, REACH - r + Math.cos(q) * r)));
  rope([v3(0, top, REACH - r), v3(0.17, top, 0.1), v3(0.17, top, w.z - dr)]); rope([v3(0.17, top, w.z - dr), v3(n === 5 ? 0 : 0.05, w.y, w.z - dr)]);
  b.within(frame(v3(0.17, top - 0.09, w.z - dr + 0.09), 0, 0, Math.PI / 2), () => b.lathe(met, [[0.001, -0.04], [0.09, -0.04], [0.07, 0], [0.09, 0.04], [0.001, 0.04]], far ? 8 : 16, () => mc)); b.block(met, 0.17, top - 0.14, w.z - dr + 0.09, 0.14, 0.22, 0.05, mc, 'y', 0); 
  // Lager der Haspel
  const W = n === 5 ? 0.42 : 0.36; for (const s of [-1, 1]) { b.beam(wood, v3(s * 0.1, w.y - 0.02, 0.1), v3(s * W, w.y - 0.02, w.z - 0.16), 0.09, 0.14, c(20 + s), { bevel: 0.1 }); b.beam(wood, v3(s * 0.12, w.y - 0.62, 0), v3(s * W * 0.92, w.y - 0.08, w.z + 0.12), 0.08, 0.1, c(24 + s), { bevel: 0.1 }); }
  if (n === 6) { b.blob(met, v3(0, y1 + 0.42, 0), 0.17, 0.17, 0.17, mc, 1, 1, 0, 14, 9); b.block(met, 0, y1 + 0.24, 0, 0.12, 0.14, 0.12, mc, 'y', 0); for (const s of [-1, 1]) if (!far) b.tube(met, range(0, 1, 14).map((q) => { const e = q * 7.5, u = 0.36 * (1 - q * 0.8); return v3(s * 0.12, Y - 0.62 + Math.sin(e) * u, 0.62 + Math.cos(e) * u); }), [0.024], mc, 5); }
  else b.block(met, 0, y1 + 0.18, 0, 0.3, 0.08, 0.3, mc, 'y', 0.1);
}
function winch(k: Kits, n: number, r: number) {
  const { b, x, a, M, S, far } = k, met = n === 6 ? S.r.brass : n === 4 ? a.m.bronze : M.m.iron, mc = new THREE.Color(n === 6 ? REN_GOLD : n === 4 ? 0xc98d4c : 0x6d757d);
  if (n === 5) { b.within(frame(v3(0, 0, 0), Math.PI / 2), () => treadWheel(M, 0.74, 0.46, -0.44, 0.44, 740)); return; }
  b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => { b.lathe(x.m.wood, [[0.001, -0.4], [0.06, -0.4], [0.06, -0.26], [r + 0.07, -0.26], [r, -0.22], [r, 0.22], [r + 0.07, 0.26], [0.06, 0.26], [0.06, 0.4], [0.001, 0.4]], far ? 9 : 18, () => shade(0xb98a5a, 1)); if (!far) for (let i = 0; i < 6; i++) b.lathe(k.t.m.rope, [[r, -0.12 + i * 0.045], [r + 0.03, -0.1 + i * 0.045], [r, -0.076 + i * 0.045]], 16, () => new THREE.Color(ROPE)); });
  if (n === 4) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.within(frame(v3(s * 0.47, 0, 0), 0, (i * Math.PI) / 4 + (s * Math.PI) / 8), () => b.beam(x.m.wood, v3(0, 0, -0.5), v3(0, 0, 0.5), 0.05, 0.05, shade(0xc79a66, i), { bevel: 0.2 }));
  else { b.within(frame(v3(-0.36, 0, 0), 0, 0, Math.PI / 2), () => gear(b, met, 0.4, 0.07, far ? 12 : 26, mc)); b.block(met, 0.44, 0.14, 0, 0.05, 0.36, 0.07, mc, 'y', 0.1); b.block(x.m.wood, 0.56, 0.3, 0, 0.22, 0.06, 0.06, shade(0x8a5a34, 1), 'x', 0.2); }
  for (const s of [-1, 1]) b.within(frame(v3(s * 0.3, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(met, [[0.075, -0.03], [0.1, 0], [0.075, 0.03]], far ? 8 : 14, () => mc));
}
/** Runder Steinfuß, auf dem der Kran steht. */
export function craneFoot(k: Kits, n: number) { const { mat, c } = stoneOf(k, n); k.b.lathe(mat, [[0.62, 0], [0.62, 0.16], [0.54, 0.2], [0.42, 0.2], [0.42, 0.36], [0.36, 0.4], [0.001, 0.4]], k.far ? 8 : 20, (q) => c(Math.floor(q * 2))); }
/** Wagen und Steinblock mit Klöpfel und Splittern. */
function yardWork(k: Kits, n: number) {
  const { b, x, M, a, S, far } = k, y = n > 3 ? 0.05 : 0, bed = bedOf(n), bm = n === 3 ? a.m.bronze : n === 6 ? S.r.iron : M.m.iron;
  craneFoot(k, n);
  b.within(frame(v3(-SPOT.x, y, SPOT.z), 0.12), () => dray(k, n, 750));
  b.within(frame(v3(SPOT.x, y, SPOT.z), 0.1), () => {
    if (n === 2) b.blob(k.t.m.stone, v3(0, bed / 2 - 0.05, 0), 0.62, bed / 2 + 0.05, 0.56, shade(0xd8c8a8, 2), 755, 0.35, far ? 0 : 0.02, far ? 10 : 22, far ? 6 : 12); else plinth(k, n, 1.05, bed, 755);
    if (far) return;
    for (let i = 0; i < 26; i++) { const q = hash01(i + 5) * TAU, r = 0.62 + hash01(i + 60) * 0.35, s = 0.025 + hash01(i + 90) * 0.04; b.within(frame(pol(q, r, 0.03), q * 3), () => b.block(k.t.m.stone, 0, 0, 0, s * 1.6, s * 0.7, s, shade(0xf0e4cc, i, 0.1), 'y', 0.1)); }
    // Klöpfel und Meißel lehnen am Block
    b.within(frame(v3(0.3, 0.02, 0.62), 0.3, -0.24), () => { b.beam(x.m.wood, v3(0, 0, 0), v3(0, 0.36, 0), 0.04, 0.04, shade(0xb98d5e, 1), { bevel: 0.3 }); b.block(x.m.wood, 0, 0.42, 0, 0.17, 0.2, 0.17, shade(0x9a6a40, 2), 'y', 0.25); }); if (n > 2) b.within(frame(v3(-0.05, 0.02, 0.6), 0.1, -0.22), () => b.beam(bm, v3(0, 0, 0), v3(0, 0.4, 0), 0.03, 0.03, new THREE.Color(n === 3 ? B.BRONZE : 0x9aa2a8), { bevel: 0.3 }));
  });
}

// ── Stufe 2: Ringmauer unter Stroh ──────────────────
function ringfort(k: Kits) {
  const { t, x, b, far } = k, A0 = 1.12, span = TAU - A0 * 2, ang = (q: number) => A0 + q * span, back = (a: number) => Math.pow(Math.max(0, -Math.cos(a)), 3);
  ground(k, R, clear);
  dryWall(t, (q) => pol(ang(q), 3.8, 0), (q) => pol(ang(q), 1, 0), span * 3.8, () => 2.0, 0.52, 20000, 1.8);
  for (const s of [-1, 1]) { dryWall(t, (q) => pol(s * lerp(A0, 0.46, q), 3.8, 0), (q) => pol(s * lerp(A0, 0.46, q), 1, 0), 0.66 * 3.8, () => 1.0, 0.52, 20700 + s * 50, 1.8); dryWall(t, (q) => pol(s * (A0 + 0.03), lerp(3.6, 2.5, q), 0), () => v3(Math.cos(A0), 0, -s * Math.sin(A0)), 1.1, () => 2.0, 0.42, 20900 + s * 50, 1.6); }
  for (const a of RAYS.slice(1, 5)) dryWall(t, (q) => pol(a, lerp(3.55, 2.45, q), 0), () => v3(Math.cos(a), 0, -Math.sin(a)), 1.1, (q) => 1.05 - 0.25 * q, 0.36, 21100 + Math.round(a * 90), 1.5);
  // Gegabelte Pfosten und Ringbalken innen
  for (const [i, a] of RAYS.entries()) { forkPost(t, pol(a, 2.38, 0), 2.36 + 0.5 * back(a), 0.105, v3(Math.sin(a), 0, Math.cos(a)), 21300 + i, true); if (i < 5) { const e = RAYS[i + 1]; pole(t, pol(a, 2.38, 2.36 + 0.5 * back(a)), pol(e, 2.38, 2.36 + 0.5 * back(e)), 0.085, 21320 + i, { ties: [0.04, 0.96] }); } }
  // Strohdach: innen steil zum Hof, außen über die Mauer; hinten höher
  const N = 4.28, yi = (a: number) => 2.2 + 0.42 * back(a), ym = (a: number) => 3.35 + 0.85 * back(a), yo = (a: number) => 1.92 + 0.3 * back(a), a0 = A0 - 0.1, sp = TAU - 2 * a0, S = sp * 3.3;
  thatch(x, (s, q) => { const a = a0 + (s / S) * sp; return pol(a, lerp(N, 3.1, q), lerp(yo(a), ym(a), q) - 0.1 * Math.sin(q * Math.PI)); }, { S, closed: false, courses: 5, run: 1.9, thick: 0.2, seed: 410, density: 0.15, cell: 0.42 });
  thatch(x, (s, q) => { const a = a0 + (1 - s / S) * sp; return pol(a, lerp(2.08, 3.1, q), lerp(yi(a), ym(a), q) - 0.06 * Math.sin(q * Math.PI)); }, { S, closed: false, courses: 4, run: 1.5, thick: 0.18, seed: 420, density: 0.15, cell: 0.42 });
  const cuts = far ? 5 : 9; for (let i = 0; i < cuts; i++) { const p = a0 + (i / cuts) * sp, q = a0 + ((i + 1) / cuts) * sp, m = (p + q) / 2; ridgeRoll(x, (e) => pol(lerp(p, q, e), 3.1, ym(lerp(p, q, e)) + 0.1), pol(m, 1, 0), 0.17, 1, 430 + i); }
  // Zwei Riesensteine bewachen die Einfahrt, auf jedem ein Steinmann
  for (const s of [-1, 1]) { b.within(frame(v3(s * 1.55, 1.42, 3.62), s * 0.06, 0, s * 0.02), () => b.blob(t.m.stone, v3(0, 0, 0), 0.46, 1.58, 0.38, shade(0xe2cfae, s + 3), 440 + s, 0.42, far ? 0 : 0.025, far ? 10 : 24, far ? 8 : 18)); b.within(frame(v3(s * 1.55, 2.92, 3.62)), () => cairn(k, 2, 0.36)); }
  yardWork(k, 2); for (const s of [-1, 1]) torch(t, v3(s * 2.15, 0, 4.12), 1970 + s * 5);
}

// ── Stufe 3: Löwentor ───────────────────────────────
/** Sitzender Löwe auf dem Torpfeiler, Blick nach +Z, 1,3 m hoch. */
function lion({ b, a, far }: Kits) {
  const m = a.bronze.plaster, c = new THREE.Color(0xe9b765), mane = new THREE.Color(0xb5602e), q = far ? [7, 5] : [16, 10], o = (x: number, y: number, z: number, rx: number, ry: number, rz: number, col = c, tilt = 0) => b.within(frame(v3(x, y, z), 0, tilt), () => b.blob(m, v3(0, 0, 0), rx, ry, rz, col, 1, 1, 0, q[0], q[1]));
  o(0, 0.4, -0.06, 0.24, 0.42, 0.27, c, 0.35); o(0, 0.72, 0.1, 0.27, 0.3, 0.24, mane); o(0, 0.97, 0.16, 0.27, 0.27, 0.21, mane); o(0, 0.98, 0.29, 0.17, 0.17, 0.16); o(0, 0.91, 0.42, 0.095, 0.08, 0.1, new THREE.Color(0xf6dba4));
  for (const s of [-1, 1]) { o(s * 0.24, 0.2, -0.12, 0.14, 0.21, 0.27); o(s * 0.13, 0.28, 0.26, 0.075, 0.3, 0.085); o(s * 0.13, 0.05, 0.34, 0.085, 0.06, 0.13); o(s * 0.25, 0.05, 0.12, 0.08, 0.06, 0.16); if (!far) { o(s * 0.17, 1.17, 0.18, 0.06, 0.07, 0.04); b.blob(a.bronze.wood, v3(s * 0.075, 1.03, 0.43), 0.024, 0.028, 0.02, new THREE.Color(B.BLACK), 1, 1, 0, 7, 5); } }
  if (!far) { b.blob(a.bronze.wood, v3(0, 0.95, 0.51), 0.035, 0.025, 0.025, new THREE.Color(B.BLACK), 1, 1, 0, 7, 5); b.tube(m, [v3(0.1, 0.08, -0.36), v3(0.32, 0.06, -0.34), v3(0.4, 0.07, -0.12), v3(0.4, 0.08, 0.06)], [0.04, 0.035, 0.03, 0.05], c, 7); }
}
function tholos(k: Kits) {
  const { a, b, far } = k, m = a.bronze, P = floorOf[3], H = 2.72, top = P + H, stone = (s: number) => pick(B.STONE_TONES, s), cream = (s: number) => shade(B.PLASTER, s, 0.02), wo = EO * TAN * 2;
  ground(k, R, clear, 50); ring(k, m.stone, EI - 0.12, EO + 0.12, 0, P, stone);
  chambers(k, 3, P, H, m.plaster, 0xf4dcb2, (w, i) => { B.plasterWall(b, m, w, H, [], 460 + i); B.orthostats(b, m, w, 0.75, 465 + i); B.stripe(b, m, w, 0.9, 0.14, B.RED); B.stripe(b, m, w, H - 0.62, 0.2, B.BLUE); if (!far) B.stripe(b, m, w, H - 0.36, 0.08, B.RED); }, (w, s) => { B.plasterWall(b, m, w, H, [], 472 + s); B.orthostats(b, m, w, 0.75, 474 + s); B.stripe(b, m, w, 0.9, 0.14, B.RED); });
  // Innen rote Säulen, darüber bemaltes Gebälk; flaches Dach mit Brüstung
  for (const [i, q] of RAYS.entries()) { const p = ray(q, EI + 0.04, 0); B.column(b, m, p.x, p.z, P, top - 0.02, 0.86, 480 + i); }
  BAYS.forEach((q, i) => { b.within(frame(pol(q, EI - 0.06, top - 0.02), q + Math.PI), () => b.within(new THREE.Matrix4().makeScale(1, 0.75, 1), () => B.entablature(b, m, EI * TAN * 2 + 0.06, 490 + i))); b.within(frame(pol(q, EO + 0.03, top - 0.02), q), () => b.within(new THREE.Matrix4().makeScale(1, 0.75, 1), () => B.entablature(b, m, wo + 0.06, 495 + i))); });
  const y1 = top + 0.6; ring(k, m.stone, EI - 0.14, EO + 0.14, y1, y1 + 0.1, stone, 2, 6, true); ring(k, m.plaster, EO - 0.1, EO + 0.1, y1 + 0.1, y1 + 0.42, cream, 2, 6); ring(k, m.plaster, EI - 0.1, EI + 0.06, y1 + 0.1, y1 + 0.3, cream, 2, 6);
  for (const s of [-1, 1]) b.within(frame(pol(s * RAYS[5], (EI + EO) / 2 / COS, top - 0.02), s * RAYS[5] - (s * Math.PI) / 2), () => { b.within(new THREE.Matrix4().makeScale(1, 0.75, 1), () => B.entablature(b, m, 1.7, 500)); });
  for (const [i, q] of BAYS.entries()) if (i !== 2) B.horns(b, m, pol(q, EO, y1 + 0.42), 0.82, q);
  for (const [i, q] of RAYS.entries()) b.within(frame(ray(q, EO - 0.05, P), q), () => b.slab(m.stone, -0.12, 0.12, 0, H - 0.02, -0.12, 0.09, stone(505 + i), { bev: 0.03 }));
  // Vordere Mauer aus Riesensteinen mit Verputz und roter Krone
  for (const s of [-1, 1]) b.within(frame(pol((s * Math.PI) / 4, EO, 0), (s * Math.PI) / 4), () => { for (const f of [0, Math.PI]) b.within(frame(v3(0, P, f ? -0.4 : 0), f), () => { B.plasterWall(b, m, wo, 1.5, [], 510 + s + f); B.orthostats(b, m, wo, 0.75, 512 + s); B.stripe(b, m, wo, 0.95, 0.14, B.BLUE); }); b.slab(m.stone, -wo / 2, wo / 2, P + 1.5, P + 1.64, -0.48, 0.08, new THREE.Color(B.RED), { bev: 0.03, under: true }); });
  // Hinterer Turm mit Fenster und Hörnern
  const q: B.Body = { x0: -1.28, x1: 1.28, z0: -EO - 0.06, z1: -EI - 0.1, top: y1 + 1.55 }; for (const side of ['front', 'back', 'left', 'right'] as const) B.onSide(b, q, side, (w) => { B.plasterWall(b, m, w, 1.5, [], 520 + w, 0xfbe6bc); B.stripe(b, m, w, 0.25, 0.14, B.RED); b.within(frame(v3(0, 1.46, 0)), () => b.within(new THREE.Matrix4().makeScale(1, 0.75, 1), () => B.entablature(b, m, w + 0.1, 525))); }, y1 + 0.1);
  B.clayRoof(b, m, { ...q, top: y1 + 2.2 }, y1 + 2.18, 530); for (const [px, pz, ry] of [[0, q.z1 - 0.1, 0], [-1.18, -3.1, Math.PI / 2], [1.18, -3.1, Math.PI / 2]] as const) B.horns(b, m, v3(px, y1 + 2.24, pz), px ? 0.7 : 1.1, ry);
  B.onSide(b, q, 'front', () => { b.block(m.wood, 0, 0.62, 0.1, 1.0, 0.1, 0.24, new THREE.Color(B.RED), 'x', 0.05); b.within(frame(v3(0, 0.67, 0.1)), () => cairn(k, 3, 0.33)); }, y1 + 0.1);
  // Zwei Torpfeiler aus Riesensteinen, darauf Löwen
  for (const s of [-1, 1]) b.within(frame(v3(s * 1.6, 0, EO - 0.22)), () => {
    for (let i = 0; i < 3; i++) b.block(m.stone, 0, 0.42 + i * 0.8, 0, 0.98 - i * 0.05, 0.79, 0.98 - i * 0.05, stone(540 + i + s), 'y', 0.06);
    b.block(m.wood, 0, 2.5, 0, 1.0, 0.16, 1.0, new THREE.Color(B.BLUE), 'y', 0); b.block(m.stone, 0, 2.68, 0, 1.16, 0.2, 1.16, new THREE.Color(B.LIMESTONE), 'y', 0.06); b.within(frame(v3(0, 2.78, -0.05), s * -0.12), () => lion(k));
  });
  curbs(k, 3); yardWork(k, 3); for (const s of [-1, 1]) B.brazier(b, m, v3(s * 2.45, 0, 3.78));
}

// ── Stufe 4: Säulengang aus Marmor ──────────────────
function peristyle(k: Kits) {
  const { a, b, far } = k, { m } = a, P = floorOf[4], H = 2.6, top = P + H, wo = EO * TAN * 2, wi = EI * TAN * 2, clay = [0xd9704a, 0xc85f3c, 0xe28258, 0xbf5636], keep = (x: number, z: number) => Math.hypot(x, z) < 2.3 || (Math.abs(x) < 1.1 && z > 0) || z > 4.2;
  ground(k, R, clear, 30); court(k, 4, 4.3, 0.72, keep, [[-0.42, 0.42]]); ring(k, m.marble, EI - 0.22, EO + 0.22, 0, 0.08, A.marble); ring(k, m.marble, EI - 0.1, EO + 0.1, 0.08, P, A.marble);
  chambers(k, 4, P, H, m.ashlar, 0xf6e8cc, (w, i) => stoneWall(a, w, H, i === 2 ? [] : [{ x: 0, y: 1.1, w: 0.62, h: 0.9 }], 560 + i), (w, s) => stoneWall(a, w, H, [], 566 + s));
  for (const [i, q] of RAYS.entries()) { const p = ray(q, EI + 0.04, 0); A.column(b, m, p.x, p.z, P, H, 0.19, 570 + i, 16); }
  BAYS.forEach((q, i) => { b.within(frame(pol(q, EI - 0.12, top), q + Math.PI), () => beam4(k, wi - 0.02, 590 + i)); b.within(frame(pol(q, EO + 0.02, top), q), () => beam4(k, wo + 0.02, 595 + i)); });
  const y1 = top + 0.6;
  for (const s of [-1, 1]) { const i = s < 0 ? 0 : 5; b.within(frame(pol(RAYS[i], (EI + EO) / 2 / COS, top), RAYS[i] - (s * Math.PI) / 2), () => { const w = (EO - EI) / COS + 0.3; beam4(k, w, 600 + s); b.tri(m.marble, v3(-w / 2, 0.6, 0), v3(w / 2, 0.6, 0), v3(0, 1.16, 0), new THREE.Color(A.BLUE)); for (const e of [-1, 1]) b.beam(m.marble, v3((e * (w + 0.3)) / 2, 0.6, 0), v3(0, 1.24, 0), 0.26, 0.09, A.marble(e + 4), { up: v3(e * 0.4, 0.9, 0), bevel: 0.1 }); b.within(frame(v3(0, 0.82, 0.02), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.13, 0], [0.12, 0.03], [0.001, 0.05]], 14, () => new THREE.Color(A.GOLD))); }); }
  ringRoof(k, m.clay, { ri: EI - 0.3, yi: y1, rm: (EI + EO) / 2, ym: y1 + 0.62, ro: EO + 0.24, yo: y1 }, clay, [m.clay, 0xc25a38], 610, true);
  // Tempelgiebel über der hinteren Kammer
  const q: Box = { x0: -1.35, x1: 1.35, z0: -EO - 0.08, z1: -EI + 0.02 }, yb = y1 + 0.02, h = 1.65, yt = yb + h + 0.6, rise = 0.85;
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, yb, (w) => { stoneWall(a, w, h, f === 'front' ? [{ x: -0.62, y: 0.5, w: 0.44, h: 0.85 }, { x: 0.62, y: 0.5, w: 0.44, h: 0.85 }] : [], 620 + w); b.within(frame(v3(0, h, 0)), () => beam4(k, w + 0.02, 625)); });
  const zc = (q.z0 + q.z1) / 2, d = (q.z1 - q.z0) / 2 + 0.24, X = 1.62; for (const s of [-1, 1]) { const L = v3(s * X, yt, zc + s * d), Q = v3(s * X, yt, zc - s * d); slope(k, m.clay, [L, Q, v3(0, yt + rise, zc - s * d), v3(0, yt + rise, zc + s * d)], clay, 630 + s, 0.26, 0.3, true); b.within(frame(v3(0, yt, s > 0 ? q.z1 : q.z0), s > 0 ? 0 : Math.PI), () => { b.tri(m.marble, v3(-1.42, 0, 0.01), v3(1.42, 0, 0.01), v3(0, rise - 0.06, 0.01), new THREE.Color(A.BLUE)); for (const e of [-1, 1]) b.beam(m.marble, v3(e * X, -0.02, 0.12), v3(0, rise + 0.02, 0.12), 0.26, 0.12, A.marble(e + 9), { up: v3(e * 0.45, 0.9, 0), bevel: 0.1 }); if (s > 0) b.within(frame(v3(0, 0.1, 0.06)), () => cairn(k, 4, 0.24)); }); }
  b.beam(m.clay, v3(0, yt + rise + 0.05, q.z0 - 0.24), v3(0, yt + rise + 0.05, q.z1 + 0.24), 0.18, 0.13, new THREE.Color(0xc25a38), { bevel: 0.25 });
  for (const s of [-1, 0, 1]) b.blob(m.gold, v3(s * X, yt + (s ? 0.18 : rise + 0.28), q.z1 + 0.14), 0.12, 0.18, 0.08, new THREE.Color(A.GOLD), 1, 1, 0, 10, 7);
  // Marmorbrüstung vorn und Torbau mit Säulen
  for (const s of [-1, 1]) { b.within(frame(pol((s * Math.PI) / 4, EO, 0), (s * Math.PI) / 4), () => { b.slab(m.marble, -wo / 2, wo / 2, P, 1.35, -0.3, 0, A.marble(640 + s), { bev: 0 }); b.slab(m.marble, -wo / 2, wo / 2, 1.35, 1.5, -0.38, 0.08, A.marble(642 + s), { bev: 0.03, under: true }); for (const f of [0.004, -0.304]) b.within(frame(v3(0, 0, f > 0 ? f : f), f > 0 ? 0 : Math.PI), () => b.band(m.paint, v3(-wo / 2, 1.05, 0), v3(wo / 2, 1.05, 0), v3(wo / 2, 1.27, 0), v3(-wo / 2, 1.27, 0), A.BAND.meander, 14)); }); A.cypress(b, m, pol(s * 0.98, 4.35, 0), 2.7, 645 + s); }
  for (const s of [-1, 1]) b.within(frame(v3(s * 1.62, 0, EO - 0.27)), () => {
    b.slab(m.marble, -0.54, 0.54, 0, 0.2, -0.54, 0.54, A.marble(650 + s), { bev: 0.03 }); b.slab(m.marble, -0.46, 0.46, 0.2, 0.3, -0.46, 0.46, A.marble(651 + s), { bev: 0.03 }); for (const px of [-1, 1]) for (const z of [-1, 1]) { if (far) b.beam(m.marble, v3(px * 0.3, 0.3, z * 0.3), v3(px * 0.3, 2.6, z * 0.3), 0.2, 0.2, A.marble(652), { bevel: 0, ends: false }); else A.column(b, m, px * 0.3, z * 0.3, 0.3, 2.3, 0.12, 652 + s + z * 3 + px, 14); }
    // Vergoldete Vase zwischen den Säulen
    b.lathe(m.gold, [[0.12, 0.3], [0.05, 0.38], [0.17, 0.62], [0.2, 0.8], [0.09, 1.0], [0.13, 1.08], [0.001, 1.08]], far ? 8 : 18, () => new THREE.Color(A.GOLD)); b.quad(m.marble, v3(-0.4, 2.605, -0.4), v3(0.4, 2.605, -0.4), v3(0.4, 2.605, 0.4), v3(-0.4, 2.605, 0.4), A.marble(3), 1.6, [0, 0], [0.75, 0.75]);
    for (let f = 0; f < 4; f++) b.within(frame(v3(0, 2.6, 0), (f * Math.PI) / 2), () => b.within(frame(v3(0, 0, 0.42)), () => beam4(k, 0.84, 655 + f)));
    for (const f of [1, -1]) { b.within(frame(v3(0, 3.2, f * 0.42), f > 0 ? 0 : Math.PI), () => { b.tri(m.marble, v3(-0.6, 0, 0.02), v3(0.6, 0, 0.02), v3(0, 0.36, 0.02), new THREE.Color(A.BLUE)); b.within(frame(v3(0, 0.14, 0.02), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.08, 0], [0.07, 0.02], [0.001, 0.04]], far ? 7 : 14, () => new THREE.Color(A.GOLD))); for (const e of [-1, 1]) b.beam(m.marble, v3(e * 0.7, 0, 0.1), v3(0, 0.42, 0.1), 0.2, 0.08, A.marble(e + 9), { up: v3(e * 0.5, 0.85, 0), bevel: 0.1 }); }); slope(k, m.clay, [v3(f * 0.72, 3.2, f * 0.6), v3(f * 0.72, 3.2, -f * 0.6), v3(0, 3.64, -f * 0.6), v3(0, 3.64, f * 0.6)], clay, 660 + s, 0.24, 0.26, true); }
    b.beam(m.clay, v3(0, 3.7, -0.6), v3(0, 3.7, 0.6), 0.14, 0.1, new THREE.Color(0xc25a38), { bevel: 0.25 }); b.blob(m.gold, v3(0, 3.86, 0.52), 0.09, 0.14, 0.07, new THREE.Color(A.GOLD), 1, 1, 0, 10, 7);
  });
  curbs(k, 4); yardWork(k, 4); for (const s of [-1, 1]) A.lampStand(b, m, v3(s * 2.2, 0.04, 4.0), 1.1);
}

// ── Stufe 5: Burghof ────────────────────────────────
const TW = { x: 1.72, z: 3.62, r: 0.56 };
function bailey(k: Kits) {
  const { b, M, far } = k, { m } = M, P = floorOf[5], H = 2.55, HW = 3.45, wo = EO * TAN * 2, wi = EI * TAN * 2, stone = (s: number) => pick(QUOIN, s), keep = (x: number, z: number) => Math.hypot(x, z) < 2.3 || (Math.abs(x) < 1.1 && z > 0) || z > 4.25;
  ground(k, R, clear, 30); court(k, 5, 4.32, 0.62, keep, [[-0.44, 0.44]]); ring(k, m.stone, EI - 0.12, EO + 0.14, 0, P, stone);
  chambers(k, 5, P, H, m.plaster, 0xf0dcb4, (w, i) => { wall(M, w, HW, i === 2 ? [] : [{ x: 0, y: 1.2, w: 0.42, h: 1.0, kind: 'slit' }], 670 + i, { dry: true }); cornice(M, w, HW - 0.12, 675); }, (w, s) => wall(M, w, HW, [], 676 + s, { dry: true }));
  // Bogen zum Hof, Schieferdach fällt nach innen, außen der Wehrgang mit Zinnen
  BAYS.forEach((a, i) => {
    b.within(frame(pol(a, EI - 0.04, P - 0.012), a + Math.PI), () => wall(M, wi - 0.02, H, [{ x: 0, y: 0, w: 1.45, h: 2.15, arch: 'point', kind: 'open', T: 0.3 }], 680 + i, { dry: true }));
    const L = a - ES, Q = a + ES, yi = P + H - 0.02, rm = EO - 0.42, ym = P + HW - 0.05; slope(k, m.tile, [ray(Q, EI - 0.24, yi), ray(L, EI - 0.24, yi), ray(L, rm, ym), ray(Q, rm, ym)], SLATE, 690 + i * 40, 0.2, 0.22);
    if (i !== 2) battlement(M, ray(L, EO - 0.17, P + HW), ray(Q, EO - 0.17, P + HW), 700 + i * 9, 0.32, 0.28, 0.78);
  });
  ring(k, m.stone, EO - 0.52, EO - 0.02, P + HW - 0.1, P + HW + 0.02, stone, 2, 6, true);
  for (const s of [-1, 1]) { const i = s < 0 ? 0 : 5, a = RAYS[i]; b.within(frame(pol(a, 0, 0), a), () => { b.slab(m.stone, -0.2, 0.2, P, P + HW + 0.02, EI / COS - 0.16, EI / COS + 0.16, stone(720 + s), { bev: 0.03 }); b.slab(m.stone, -0.26, 0.26, P + HW, P + HW + 0.5, EO / COS - 0.4, EO / COS + 0.12, stone(722 + s), { bev: 0.05 }); }); b.within(frame(pol((s * Math.PI) / 4, EO, P), (s * Math.PI) / 4), () => { wall(M, wo, 1.75, [], 725 + s, { dry: true }); b.within(frame(v3(0, 0, -0.34), Math.PI), () => wall(M, wo, 1.75, [], 727 + s, { dry: true })); }); battlement(M, ray(s * ES, EO - 0.17, P + 1.75), ray(s * 3 * ES, EO - 0.17, P + 1.75), 730 + s, 0.34, 0.25, 0.7); }
  // Bergfried über der hinteren Kammer mit steilem Dach
  const q: Box = { x0: -1.38, x1: 1.38, z0: -EO - 0.1, z1: -EI - 0.12 }, y0 = P + H - 0.1, y1 = 6.0, zc = (q.z0 + q.z1) / 2;
  for (const f of ['front', 'back', 'left', 'right'] as const) { const lo = f === 'back' ? P : y0; onFace(b, q, f, lo, (w) => { wall(M, w, y1 - lo, f === 'left' || f === 'right' ? [{ x: 0, y: y1 - lo - 1.6, w: 0.36, h: 0.9, kind: 'slit' }] : [{ x: 0, y: y1 - lo - 1.95, w: 0.95, h: 1.4, arch: 'point', kind: 'twin' }], 740 + w, { dry: true }); }); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx * 1.38, sz > 0 ? q.z1 : q.z0, sx, sz, sz > 0 ? y0 : P, y1, 745 + sx + sz * 3);
  const g: Box = { x0: q.x0 - 0.14, x1: q.x1 + 0.14, z0: q.z0 - 0.14, z1: q.z1 + 0.14 }; b.slab(m.stone, g.x0, g.x1, y1 - 0.02, y1 + 0.18, g.z0, g.z1, stone(750), { bev: 0.04, under: true });
  { const e = 0.12, Y = y1 + 0.2, yr = y1 + 2.3, zx = g.x1 - 0.95, c = [v3(g.x0 - e, Y, g.z1 + e), v3(g.x1 + e, Y, g.z1 + e), v3(g.x1 + e, Y, g.z0 - e), v3(g.x0 - e, Y, g.z0 - e)], l = v3(-zx, yr, zc), r = v3(zx, yr, zc); slope(k, m.tile, [c[0], c[1], r, l], SLATE, 755, 0.2, 0.22); slope(k, m.tile, [c[2], c[3], l, r], SLATE, 756, 0.2, 0.22); slope(k, m.tile, [c[1], c[2], r, r.clone().setZ(zc - 0.01)], SLATE, 757, 0.2, 0.22); slope(k, m.tile, [c[3], c[0], l, l.clone().setZ(zc + 0.01)], SLATE, 758, 0.2, 0.22); b.beam(m.gold, l.clone().add(v3(-0.05, 0.05, 0)), r.clone().add(v3(0.05, 0.05, 0)), 0.09, 0.12, new THREE.Color(A.GOLD), { bevel: 0.2 }); for (const p of [l, r]) { b.beam(m.gold, p, p.clone().add(v3(0, 0.5, 0)), 0.05, 0.05, new THREE.Color(A.GOLD), { bevel: 0 }); b.blob(m.gold, p.clone().add(v3(0, 0.5, 0)), 0.1, 0.1, 0.1, new THREE.Color(A.GOLD), 1, 1, 0, 10, 7); } }
  // Tor zwischen zwei Rundtürmen
  for (const s of [-1, 1]) b.within(frame(v3(s * TW.x, 0, TW.z)), () => { drum(M, (y) => TW.r + 0.1 * Math.max(0, 1 - y / 0.8), 0, 3.75, [{ a: 0, y: 1.4, w: 0.13, h: 0.8 }, { a: s * 1.4, y: 2.2, w: 0.13, h: 0.8 }], 760 + s); corbelRing(M, TW.r, 0.14, 3.4, 0.3, 762 + s); b.lathe(m.rubble, [[TW.r + 0.1, 3.8], [TW.r + 0.1, 4.35]], far ? 14 : 24, () => FULL, 2.7); for (let i = 0; i < (far ? 0 : 6); i++) b.within(frame(pol((i / 6) * TAU, TW.r + 0.1, 3.93), (i / 6) * TAU), () => { b.quad(m.glow, v3(-0.09, 0, 0.02), v3(0.09, 0, 0.02), v3(0.09, 0.3, 0.02), v3(-0.09, 0.3, 0.02), FULL); for (const e of [-1, 1]) b.slab(m.stone, e * 0.13 - 0.04, e * 0.13 + 0.04, -0.03, 0.34, -0.03, 0.05, stone(i + e), { bev: 0.01 }); }); b.within(frame(v3(0, 4.35, 0)), () => coneRoof(M, TW.r + 0.3, 1.7, 765 + s, SLATE)); b.blob(m.gold, v3(0, 6.12, 0), 0.09, 0.09, 0.09, new THREE.Color(A.GOLD), 1, 1, 0, 10, 7); });
  b.within(frame(v3(0, 2.95, q.z1 + 0.02)), () => { b.slab(m.stone, -0.5, 0.5, 0, 0.14, -0.05, 0.42, stone(780), { bev: 0.04, under: true }); b.within(frame(v3(0, 0.14, 0.2)), () => cairn(k, 5, 0.32)); });
  curbs(k, 5); yardWork(k, 5); for (const s of [-1, 1]) b.within(frame(v3(s * (TW.x - 0.62 * Math.sin(0.5)), 2.2, TW.z + 0.62 * Math.cos(0.5) - 0.1), -s * 0.5), () => cresset(M));
}

// ── Stufe 6: Bogenhof mit Kuppel ────────────────────
function rotunda(k: Kits) {
  const { S, b, far } = k, { m, r } = S, P = floorOf[6], H = 2.75, kc = 0.74, top = P + H, wo = EO * TAN * 2, wi = EI * TAN * 2, stone = (s: number) => pick(ASHLAR_TONES, s), keep = (x: number, z: number) => Math.hypot(x, z) < 2.3 || (Math.abs(x) < 1.1 && z > 0) || z > 4.25, yc = top + CORNICE_H * kc;
  const corniced = (w: number, seed: number) => b.within(new THREE.Matrix4().makeScale(1, kc, kc), () => starCornice(S, w, 0, seed, { corner: 0.2, stars: 0.55 }));
  ground(k, R, clear, 26); court(k, 6, 4.32, 0.72, keep, [[-0.44, 0.44]]); ring(k, m.stone, EI - 0.2, EO + 0.24, 0, 0.09, stone); ring(k, m.stone, EI - 0.1, EO + 0.12, 0.09, P, stone);
  const win: Bay = { x: 0, y: 0.95, w: 0.7, h: 1.15, kind: 'arch' };
  chambers(k, 6, P, H, m.plaster, 0xf6e6c4, (w, i) => { facade(S, w, H, [win], 780 + i); b.slab(m.stone, -w / 2, w / 2, 0, 0.42, -0.02, 0.07, stone(i), { bev: 0.03 }); for (const e of far ? [] : [-1, 1]) pilaster(S, e * (w / 2 - 0.2), 0.42, H, 0.28, 785 + e); }, (w, s) => { facade(S, w, H, [], 790 + s, { mat: 'stone', tint: 0xecd09a }); rustica(S, w, 0, H - 0.02, [], 792 + s, 0.05); });
  BAYS.forEach((a, i) => {
    b.within(frame(pol(a, EI - 0.04, P - 0.012), a + Math.PI), () => { const o: Bay = { x: 0, y: 0, w: 1.42, h: 2.4, kind: 'open', T: 0.28 }; facade(S, wi - 0.02, H, [o], 800 + i, { mat: 'stone', tint: 0xfbe8c0 }); for (const e of far ? [] : [-1, 1]) b.within(frame(v3(e * (wi / 2 - 0.13), 2.32, 0), 0, Math.PI / 2), () => b.lathe(r.brass, [[0.1, 0], [0.09, 0.03], [0.05, 0.03], [0.001, 0.05]], far ? 6 : 14, () => tone(REN_GOLD))); });
    b.within(frame(pol(a, EI - 0.04, top), a + Math.PI), () => corniced(wi - 0.16, 810 + i)); b.within(frame(pol(a, EO, top), a), () => corniced(wo + 0.06, 815 + i));
  });
  for (const s of [-1, 1]) { const a = s * RAYS[5]; b.within(frame(pol(a, (EI + EO) / 2 / COS, top), a - (s * Math.PI) / 2), () => corniced((EO - EI) / COS, 820 + s)); }
  ringRoof(k, m.tile, { ri: EI - 0.3, yi: yc, rm: (EI + EO) / 2, ym: yc + 0.75, ro: EO + 0.32, yo: yc }, [0xd9683e, 0xc85a34, 0xe57d4e, 0xbd5230], [m.tile, 0xc4583a], 825);
  for (const s of [-1, 1]) b.within(frame(pol(s * RAYS[5], (EI + EO) / 2 / COS, yc), s * RAYS[5] - (s * Math.PI) / 2), () => { const w = (EO - EI) / COS + 0.4; b.tri(m.stone, v3(-w / 2, 0, 0), v3(w / 2, 0, 0), v3(0, 0.76, 0), stone(4)); for (const e of [-1, 1]) b.beam(m.stone, v3((e * (w + 0.36)) / 2, 0, 0), v3(0, 0.86, 0), 0.3, 0.1, stone(5 + e), { up: v3(e * 0.6, 0.8, 0), bevel: 0.1 }); b.blob(r.brass, v3(0, 1.06, 0), 0.13, 0.13, 0.13, tone(REN_GOLD), 1, 1, 0, 12, 8); });
  // Hinterer Mittelbau mit Tambour und Kuppel
  const q: Box = { x0: -1.42, x1: 1.42, z0: -EO - 0.1, z1: -EI + 0.02 }, zc = (q.z0 + q.z1) / 2, h = 1.35, yb = yc, yt = yb + h + CORNICE_H * kc;
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, yb, (w) => { facade(S, w, h, f === 'front' || f === 'back' ? [{ x: -0.62, y: 0.35, w: 0.44, h: 0.8, kind: 'arch' }, { x: 0.62, y: 0.35, w: 0.44, h: 0.8, kind: 'arch' }] : [], 830 + w); for (const e of far ? [] : [-1, 1]) pilaster(S, e * (w / 2 - 0.13), 0, h, 0.22, 835 + e); b.within(frame(v3(0, h, 0)), () => corniced(w, 838)); });
  b.slab(m.stone, q.x0 - 0.2, q.x1 + 0.2, yt - 0.02, yt + 0.08, q.z0 - 0.2, q.z1 + 0.2, stone(840), { bev: 0.03 });
  b.within(frame(v3(0, yt + 0.08, zc)), () => { const e = 0.98; polySlab(b, m.stone, e + 0.1, 0, 0.14, (j) => stone(j)); eachSide(b, e, 0.14, (j, w) => { facade(S, w, 0.9, j % 2 ? [] : [{ x: 0, y: 0.18, w: 0.36, h: 0.56, kind: 'arch' }], 842 + j); b.slab(m.stone, w / 2 - 0.06, w / 2 + 0.06, 0, 0.9, -0.05, 0.05, stone(j + 11), { bev: 0.01 }); }); polySlab(b, m.stone, e + 0.03, 1.04, 1.24, () => tone(REN_BLUE)); polySlab(b, m.stone, e + 0.2, 1.24, 1.36, (j) => stone(j + 30), { under: true }); b.within(frame(v3(0, 1.38, 0)), () => { dome(S, 1.06, 1.25, 8, 850); b.within(frame(v3(0, 1.25, 0)), () => domeLantern(S, 0.25, 0.55, 855)); }); });
  // Vordere Mauer mit Balustrade
  for (const s of [-1, 1]) b.within(frame(pol((s * Math.PI) / 4, EO, 0), (s * Math.PI) / 4), () => { for (const f of [0, 1]) b.within(frame(v3(0, P, f ? -0.36 : 0), f * Math.PI), () => { facade(S, wo, 1.35, [], 860 + s + f); b.slab(m.stone, -wo / 2, wo / 2, 0, 0.36, -0.02, 0.06, stone(3 + f), { bev: 0.03 }); if (!far) for (const e of [-1, 0, 1]) pilaster(S, e * (wo / 2 - 0.45), 0.36, 1.35, 0.26, 862 + e); }); b.slab(m.stone, -wo / 2, wo / 2, P + 1.35, P + 1.5, -0.46, 0.1, stone(864), { bev: 0.03, under: true }); for (let i = -1; i <= 1; i++) { const X = i * (wo / 2 - 0.45); b.within(frame(v3(X, P + 1.5, -0.18)), () => { b.lathe(m.stone, [[0.16, 0], [0.16, 0.08], [0.07, 0.14], [0.001, 0.15]], far ? 6 : 12, () => stone(870 + i)); b.blob(r.brass, v3(0, 0.29, 0), 0.16, 0.16, 0.16, tone(REN_GOLD), 1, 1, 0, far ? 7 : 12, far ? 5 : 8); }); } });
  // Zwei Torhäuschen mit kleinen Kuppeln
  for (const s of [-1, 1]) {
    const g: Box = { x0: s * 1.65 - 0.5, x1: s * 1.65 + 0.5, z0: 2.95, z1: 3.95 }, gh = 2.85, ga = 0.04 + gh + CORNICE_H * 0.6;
    for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, g, f, 0.04, (w) => { facade(S, w, gh, f === 'front' || (!far && f === 'back') ? [{ x: 0, y: 1.1, w: 0.46, h: 1.05, kind: 'arch' }] : [], 880 + s, { mat: 'stone', tint: 0xfbe8c0 }); if (!far) rustica(S, w, 0, 0.86, [], 882, 0.05); for (const e of far ? [] : [-1, 1]) pilaster(S, e * (w / 2 - 0.1), 0.86, gh, 0.18, 884 + e); b.within(frame(v3(0, gh, 0)), () => b.within(new THREE.Matrix4().makeScale(1, 0.6, 0.6), () => starCornice(S, w, 0, 886, { corner: 0.16, stars: 0.4 }))); });
    b.slab(m.stone, g.x0 - 0.12, g.x1 + 0.12, ga - 0.02, ga + 0.1, g.z0 - 0.12, g.z1 + 0.12, stone(890), { bev: 0.03 }); b.within(frame(v3(s * 1.65, ga + 0.2, 3.45)), () => { dome(S, 0.5, 0.62, 8, 895 + s); b.blob(r.brass, v3(0, 0.78, 0), 0.13, 0.17, 0.13, tone(REN_GOLD), 1, 1, 0, 12, 8); });
  }
  b.within(frame(v3(0, yb + 0.12, q.z1 + 0.02)), () => { b.slab(m.stone, -0.3, 0.3, 0, 0.12, -0.05, 0.4, stone(897), { bev: 0.03, under: true }); b.within(frame(v3(0, 0.12, 0.2)), () => cairn(k, 6, 0.27)); });
  curbs(k, 6); yardWork(k, 6); for (const s of [-1, 1]) b.within(frame(v3(s * 1.65, 0.62, 4.0)), () => cresset(S));
}

const work = [
  { at: [0, 2.8] as [number, number], face: Math.PI, job: 'führt den Stein am Seil', path: [[0, 4.9], [0, 2.8]] as Array<[number, number]> },
  { at: [1.4, 2.38] as [number, number], face: Math.PI, job: 'behaut den Stein', path: [[0, 4.9], [0, 2.75], [1.4, 2.38]] as Array<[number, number]> },
];
const flags = (x: number, z: number, y: number, top: number, c: [number, number]) => [-1, 1].map((s) => ({ at: v3(s * x, y, z), top, len: 0.95, h: 0.46, dir: s as 1 | -1, color: c[s < 0 ? 0 : 1] }));
const lights = (x: number, y: number, z: number, r: number) => [-1, 1].map((s) => ({ at: v3(s * x, y, z), r, h: 0.4, light: 4 }));
export const STEINLAGER_STUFEN: Stages = {
  2: { key: 'steinlager-2', distance: 58, build: ringfort, stock: stock(2), moving: craneParts(2, own(2)), fires: lights(2.15, TORCH_H, 4.12, 0.08), flags: flags(2.6, 3.35, 0, 5.4, [0xb5482c, 0xe6a63c]), work },
  3: { key: 'steinlager-3', distance: 60, build: tholos, stock: stock(3), moving: craneParts(3, own(3)), fires: lights(2.45, 0.84, 3.78, 0.13), flags: flags(1.0, -EO + 0.1, floorOf[3] + 2.72 + 2.8, 0.9, [B.RED, B.BLUE]), work },
  4: { key: 'steinlager-4', distance: 62, build: peristyle, stock: stock(4), moving: craneParts(4, own(4)), fires: lights(2.2, 1.21, 4.0, 0.12), work },
  5: { key: 'steinlager-5', distance: 64, build: bailey, stock: stock(5), moving: craneParts(5, own(5)), fires: lights(TW.x - 0.62 * Math.sin(0.5) - 0.37 * Math.sin(0.5), 2.32, TW.z + 0.99 * Math.cos(0.5) - 0.1, 0.09), work },
  6: { key: 'steinlager-6', distance: 66, build: rotunda, stock: stock(6), moving: craneParts(6, own(6)), fires: lights(1.65, 0.74, 4.33, 0.09), work },
};
