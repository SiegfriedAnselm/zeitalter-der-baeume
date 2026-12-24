// Brunnen, Ausbaustufen 2–5 (s_well). Immer dasselbe Bild: der gemauerte Ring mit dem echten Schacht, unten glänzt das Wasser, darüber Welle, Seil und Eimer.
// Der Brunnen selbst wird mit jeder Stufe weiter und reicher: Aus der Brüstung laufen Wasserstrahlen in ein Becken, das den Schacht umgibt; was überläuft, fließt durch
// eine Rinne in den Gully. 2 bemalter Brunnen mit roten Säulen, 3 Rundtempel aus Marmor mit Löwenköpfen, 4 gotisches Brunnenhaus (Vorbild Maulbronn),
// 5 Kuppelbrunnen mit Figuren im Becken (Vorbild Perugia). Meter, Vorderseite +Z.
import * as THREE from 'three';
import { landHole } from '../boden';
import { live } from '../models';
import * as A from './antike';
import { drainChannel, drainWater, lionHead, sink, spout, toRim } from './antikhof';
import * as B from './bronze';
import { poolMaterial, sheet, stream, waterMaterial } from './fliessen';
import { crockets, finial, pinnacle, statue } from './gotik';
import { light, lightFire, paveTones, pier, way } from './haus-stufen';
import { roundel } from './heilerhuette-stufen';
import { pot } from './jungstein';
import { stoneOf } from './krieger-stufen';
import { arcStones, coneRoof as tiledCone, ringEntablature, roundPaving } from './kultur';
import { still, WATER } from './landbau';
import { stoneTrough } from './landgut';
import { coneRoof, wall } from './mittelalter';
import { bush, fern } from './natur';
import { BLUE as REN_BLUE, dome, domeLantern, GOLD as REN_GOLD, hedge, tone } from './renaissance';
import { SLATE } from './stahl';
import { corner, eachSide, type Kits, type Stages, type StageSpec } from './stufen';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, ROPE, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

/** Bauweise der Stufe (Epoche): Stufe 2 dieses Gebäudes kommt in der Bronzezeit. */
const style = (tier: number) => tier + 1;
/** Maße je Stufe 2–5: Hof, Halbmesser des Schachts, Breite des Beckens, Strahlen je Seite; der Platz auf der Karte wächst mit (`grow` in `src/data/map.ts`). */
const Q = [
  { R: 3.35, IN: 0.8, w: 0.62, jets: 1 },
  { R: 3.95, IN: 0.92, w: 0.82, jets: 2 },
  { R: 4.55, IN: 1.05, w: 1.05, jets: 3 },
  { R: 5.15, IN: 1.2, w: 1.3, jets: 4 },
];
const q = (tier: number) => Q[tier - 2];
const C = v3(0, 0, -0.35), RING = 0.42, TOP = 0.95, AXLE = 2.05, DEEP = -1.1, LEVEL = 0.34, RIM = 0.46, HEAD = 0.6;
const OUT = (tier: number) => q(tier).IN + RING, EDGE = (tier: number) => OUT(tier) + q(tier).w, HOLE = (tier: number) => q(tier).IN + 0.2;
/** Das Becken lässt vorn den Zugang zum Schacht frei; der Überlauf sitzt vorn rechts. */
const GAP = 0.56, DRAIN_AT = 1.0;
const at = (a: number, r: number, y: number) => pol(a, r, y).add(C);
const JETS = (tier: number) => { const n = q(tier).jets; return [-1, 1].flatMap((s) => range(0, 1, Math.max(1, n - 1)).slice(0, n).map((e) => s * (n === 1 ? 1.75 : lerp(1.08, 2.72, e)))); };
const DRAIN = (tier: number): V[] => { const { R } = q(tier), d = pol(DRAIN_AT, 1, 0), a = at(DRAIN_AT, EDGE(tier) + 0.42, 0.137), far = (len: number) => a.clone().addScaledVector(d, len); let L = 0.3; while (Math.hypot(far(L).x, far(L).z) < R - 0.42) L += 0.02; return [a, far(L * 0.5).setY(0.122), far(L).setY(0.108)]; };
const metal = ({ a, M, S }: Kits, n: number): [THREE.Material, THREE.Color] => (n < 5 ? [a.m.bronze, new THREE.Color(0xc98a48)] : n === 5 ? [M.m.iron, new THREE.Color(0x77726e)] : [S.r.brass, new THREE.Color(REN_GOLD)]);

// ── Schacht und Becken ──────────────────────────────

function shaft(k: Kits, tier: number) {
  const { b, t, far } = k, n = style(tier), { mat, c } = stoneOf(k, n), { IN, R } = q(tier), O = OUT(tier), E = EDGE(tier), wet = (s: number) => c(s).clone().lerp(new THREE.Color(0x6f9a98), 0.5);
  b.within(frame(C), () => {
    b.lathe(mat, [[O - 0.05, -0.05], [O - 0.05, TOP - 0.1], [IN + 0.06, TOP - 0.1], [IN + 0.03, 0], [IN + 0.03, DEEP - 0.06]], far ? 16 : 32, (_a, i) => c(i).multiplyScalar(i > 2 ? 0.5 : 0.8));
    b.grid(still(t), range(0, TAU, far ? 12 : 28), [0.001, IN + 0.05], (a, r) => ({ p: pol(a, r, DEEP), uv: [Math.sin(a) * r, Math.cos(a) * r], c: new THREE.Color(0x4f8f98) }), { closed: true, flip: true });
    // Steinlagen: innen bis ans Wasser hinab dunkler, außen die Brüstung
    const rows = far ? 2 : 5; for (let j = 0; j < rows; j++) { const y1 = lerp(0, DEEP + 0.02, j / rows), y0 = lerp(0, DEEP + 0.02, (j + 1) / rows) + 0.012, dim = 0.86 - (0.42 * (j + 1)) / rows; arcStones(b, mat, { r0: IN, r1: IN + 0.12, y0, y1, a0: j * 0.2, a1: TAU + j * 0.2 }, 0.42, (s) => c(s).clone().multiplyScalar(dim), 45000 + j * 40, { ends: false }); }
    const up = far ? 1 : 2; for (let j = 0; j < up; j++) arcStones(b, mat, { r0: IN, r1: O, y0: j ? (TOP * j) / up - 0.05 : -0.05, y1: (TOP - 0.1) * ((j + 1) / up) + (j + 1 < up ? -0.012 : 0), a0: j * 0.24, a1: TAU + j * 0.24 }, 0.52, c, 45300 + j * 40, { outer: true, ends: false });
    arcStones(b, mat, { r0: IN - 0.05, r1: O + 0.07, y0: TOP - 0.1, y1: TOP + 0.03, a0: 0.1, a1: TAU + 0.1 }, 0.6, (s) => c(s + 3), 45400, { outer: true, ends: false, bev: 0.03 });
    b.lathe(mat, [[O + 0.07, TOP - 0.1], [O - 0.06, TOP - 0.1]], far ? 12 : 32, () => c(4).multiplyScalar(0.7));
    // Farbiges Band auf der Brüstung
    const bc = n === 3 ? new THREE.Color(B.RED) : n === 4 ? new THREE.Color(A.BLUE) : n === 5 ? new THREE.Color(0xb5392f) : tone(REN_BLUE); b.lathe(mat, [[O + 0.012, TOP - 0.24], [O + 0.024, TOP - 0.23], [O + 0.024, TOP - 0.13], [O + 0.012, TOP - 0.12]], far ? 16 : 40, () => bc);
    // Becken: Boden, Wand mit Deckstein, vorn zwei Wangen
    const a0 = GAP, a1 = TAU - GAP; arcStones(b, mat, { r0: O - 0.08, r1: E + 0.04, y0: -0.05, y1: 0.12, a0, a1 }, 0.7, wet, 45500, { inner: false, ends: false });
    arcStones(b, mat, { r0: E, r1: E + 0.2, y0: -0.05, y1: RIM - 0.09, a0, a1 }, 0.62, c, 45540, { outer: true });
    arcStones(b, mat, { r0: E - 0.04, r1: E + 0.26, y0: RIM - 0.09, y1: RIM, a0: a0 - 0.02, a1: a1 + 0.02 }, 0.8, (s) => c(s + 5), 45580, { outer: true, bev: 0.025 });
    for (const s of [-1, 1]) b.within(frame(pol(s * GAP, 0, 0), s * GAP), () => { b.slab(mat, -0.1, 0.1, -0.05, RIM + 0.05, O - 0.04, E + 0.3, c(s + 9), { bev: 0.03 }); b.slab(mat, -0.17, 0.17, -0.05, RIM + 0.26, E + 0.02, E + 0.36, c(s + 12), { bev: 0.03 }); if (n > 3) b.blob(mat, v3(0, RIM + 0.4, E + 0.19), 0.15, 0.15, 0.15, c(s + 14), 1, 1, 0, far ? 6 : 14, far ? 4 : 9); });
    // Überlauf: Ausguss in der Beckenwand
    b.within(frame(pol(DRAIN_AT, E + 0.27, 0.27), DRAIN_AT), () => { b.block(metal(k, n)[0], 0, -0.02, 0.02, 0.22, 0.04, 0.2, metal(k, n)[1], 'z', 0.1); for (const s of [-1, 1]) b.block(metal(k, n)[0], s * 0.1, 0.03, 0.02, 0.03, 0.1, 0.2, metal(k, n)[1], 'z', 0.1); });
    // Köpfe, aus denen das Wasser läuft
    for (const a of JETS(tier)) b.within(frame(pol(a, O + 0.02, HEAD), a), () => { if (n > 3) lionHead(b, n === 5 ? mat : k.a.m.gold, v3(0, 0, 0.07), 0.15); else { const [mm, mc] = metal(k, n); b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(mm, [[0.17, -0.02], [0.17, 0.02], [0.1, 0.05], [0.055, 0.06], [0.055, 0.2], [0.04, 0.2], [0.001, 0.1]], far ? 8 : 18, () => mc)); } });
    // Pflaster um das Becken
    const r1 = R - 0.32 + C.z; b.grid(mat, range(0, TAU, far ? 18 : 44), [O - 0.1, r1], (a, s) => ({ p: pol(a, Math.min(s, r1), 0.04), uv: [Math.sin(a) * s, Math.cos(a) * s], c: shade(paveTones(n)[1], 3, 0.02), s: 0.86 }), { closed: true, flip: true });
  });
  const r1 = R - 0.75; if (!far) b.within(frame(C), () => { roundPaving(b, { ...k.a.m, marble: mat }, E + 0.28, r1 + 0.02, 0.062, 0.5, 45700, (_e, s) => pick(paveTones(n), s)); });
  if (!far) b.within(frame(C), () => { for (let i = 0; i < 3; i++) for (let j = -1; j <= 1; j++) { const y0 = 0.05, w1 = (O + (i + 1) * 0.36) * Math.sin(GAP - 0.1) * 0.62; b.slab(mat, (j - 0.5) * w1 + 0.006, (j + 0.5) * w1 - 0.006, 0.02, y0 + 0.012, O + 0.1 + i * 0.36, O + 0.45 + i * 0.36, pick(paveTones(n), i * 5 + j + 9), { bev: 0.015 }); } });
}
const yardOf = (k: Kits, tier: number) => {
  const { t } = k, { R } = q(tier), H = HOLE(tier), rim = (a: number) => R - 0.12 + 0.06 * Math.sin(a * 5 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 781) - 0.5) * 0.14;
  yard(t, R, rim, undefined, 1.3, (px, z) => smoothstep(Math.hypot(px - C.x, z - C.z), H - 0.03, H + 0.08)); dressYard(t, R, rim, 26, 50, (px, z) => Math.hypot(px, z) > R - 0.4 && Math.abs(px) > 0.9 && Math.abs(Math.atan2(px, z) + 0.95) > 0.3);
};
/** Fließendes Wasser: Strahlen, Beckenspiegel, Überlauf, Rinne und Gully; dazu das Loch im Gelände. */
const water = (tier: number): StageSpec['effects'] => (g, _d, anims) => {
  const O = OUT(tier), E = EDGE(tier), run = waterMaterial(anims, 1.6), calm = poolMaterial(anims, 0x7fb9c2, 0.16), a0 = GAP + 0.03, a1 = TAU - GAP - 0.03, N = 44, ring = (r: number) => range(a0, a1, N).map((a): [number, number] => [Math.sin(a) * r + C.x, Math.cos(a) * r + C.z]);
  const top = sheet([...ring(E + 0.01), ...ring(O - 0.02).reverse()], calm); top.position.y = LEVEL; live(top); g.add(top);
  for (const a of JETS(tier)) { const d = pol(a, 1, 0), s = at(a, O + (tier === 2 ? 0.2 : 0.15), HEAD - (tier === 2 ? 0 : 0.01)); g.add(stream(spout(s, d, Math.min(0.42, q(tier).w * 0.42), HEAD - LEVEL + 0.03, 10), 0.075, run, 0.05)); }
  const D = DRAIN(tier), f = (r: number, y: number) => at(DRAIN_AT, r, y); g.add(stream([f(E - 0.12, LEVEL + 0.004), f(E + 0.1, LEVEL - 0.03), f(E + 0.32, 0.285), f(E + 0.39, 0.25), f(E + 0.45, 0.16), f(E + 0.52, 0.135)], 0.15, run, 0.045), drainWater(toRim(D, 0.2).map((p) => p.clone().add(v3(0, 0.012, 0))), 0.2, run), sink(D[2], 0.2, run));
  if (tier === 5) for (const a of FIGURES) { const p = at(a, O + q(5).w * 0.55, 0), o = pol(a, 1, 0); for (const s of [-1, 1]) { const e = o.clone().applyAxisAngle(v3(0, 1, 0), s * 1.1); g.add(stream(spout(p.clone().addScaledVector(e, 0.24).setY(0.98), e, 0.22, 0.98 - LEVEL + 0.02, 9), 0.05, run, 0.035, 6)); } }
  const hole = landHole(C, HOLE(tier)); live(hole); g.add(hole);
};

// ── Welle, Seil, Eimer ──────────────────────────────

const BUCKET = 0.44, low = DEEP + 0.28, high = TOP + 0.62;
const bucketY = (t: number) => lerp(low, high, smoothstep(0.5 + 0.62 * Math.sin(t * 0.38 + 0.9), 0, 1));
/** Halbe Länge der Welle: bis über die Stützen hinaus, dort sitzt das Speichenrad. */
const SUPPORT = (tier: number) => q(tier).IN + 0.2;
const moving = (tier: number): NonNullable<StageSpec['moving']> => {
  const n = style(tier), X = SUPPORT(tier), wheelX = X + (tier === 4 ? 0.36 : 0.3), r = tier === 5 ? 0.46 : 0.42, drum = 0.1;
  return [
    { name: 'welle', at: C.clone().setY(AXLE), move: (o, t) => { o.rotation.x = (bucketY(t) - AXLE) / drum; }, build: (k) => {
      const { b, x, t, far } = k, [mm, mc] = metal(k, n), wood = shade([0, 0, 0, 0xb98452, 0xb98d5e, 0x8f6440, 0x7a4a34][n], 1);
      b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => { b.lathe(x.m.wood, [[0.001, -X - 0.1], [0.05, -X - 0.1], [0.05, -X + 0.16], [drum - 0.02, -X + 0.18], [drum - 0.02, X - 0.18], [0.05, X - 0.16], [0.05, X + 0.1], [0.001, X + 0.1]], far ? 7 : 14, () => wood); b.lathe(mm, [[0.035, -wheelX - 0.05], [0.035, wheelX - X]], far ? 5 : 10, () => mc); });
      if (!far) t.coil(v3(0, 0, 0), v3(1, 0, 0), drum - 0.012, 9, 0.02, 45800);
      b.within(frame(v3(wheelX, 0, 0), 0, 0, Math.PI / 2), () => { b.lathe(mm, [[0.001, -0.05], [0.08, -0.05], [0.08, 0.05], [0.001, 0.05]], far ? 6 : 12, () => mc); if (n > 3) b.lathe(x.m.wood, [[r - 0.05, -0.03], [r, -0.03], [r, 0.03], [r - 0.05, 0.03], [r - 0.05, -0.03]], far ? 12 : 28, () => wood); });
      b.within(frame(v3(wheelX - 0.16, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(mm, [[0.035, -0.18], [0.035, 0.18]], far ? 5 : 10, () => mc));
      for (let i = 0; i < 3; i++) b.within(frame(v3(wheelX, 0, 0), 0, (i / 3) * Math.PI), () => b.beam(x.m.wood, v3(0, -r - 0.1, 0), v3(0, r + 0.1, 0), 0.045, 0.045, wood, { bevel: 0.3 }));
    } },
    { name: 'seil', at: C.clone().setY(AXLE), move: (o, t) => { o.scale.y = (AXLE - bucketY(t)) / (AXLE - bucketY(0)); }, build: ({ b, t, far }) => b.tube(t.m.rope, [v3(0, 0, drum), v3(0, bucketY(0) - AXLE, drum)], [far ? 0.028 : 0.018], new THREE.Color(ROPE), 6) },
    { name: 'eimer', at: C.clone().add(v3(0, bucketY(0), drum)), move: (o, t) => { o.position.y = bucketY(t) - bucketY(0); o.rotation.y = 0.3 * Math.sin(t * 0.5); }, build: (k) => {
      const { b, x, t, far } = k, [mm, mc] = metal(k, n), wooden = n === 5, r = 0.2, y = -BUCKET - 0.12, seg = far ? 8 : 18;
      b.lathe(wooden ? x.m.wood : mm, [[0.001, y], [r * 0.8, y], [r, y + BUCKET * 0.8], [r * 1.06, y + BUCKET * 0.8], [r * 0.94, y + BUCKET * 0.8], [r * 0.78, y + 0.05]], seg, (a) => (wooden ? shade(0xb98452, Math.floor(a * 3), 0.12) : mc)); b.lathe(still(t), [[r * 0.92, y + BUCKET * 0.66], [0.001, y + BUCKET * 0.67]], seg, () => new THREE.Color(WATER));
      if (wooden && !far) for (const e of [0.15, 0.6]) b.lathe(mm, [[r * (0.82 + e * 0.22) + 0.004, y + BUCKET * e - 0.02], [r * (0.82 + e * 0.22) + 0.012, y + BUCKET * e], [r * (0.82 + e * 0.24) + 0.004, y + BUCKET * e + 0.02]], seg, () => mc);
      b.tube(mm, range(0, Math.PI, far ? 4 : 10).map((a) => v3(Math.cos(a) * r, y + BUCKET * 0.76 + Math.sin(a) * (0.12 + BUCKET * 0.24), 0)), [0.014], mc, 5);
    } },
  ];
};

// ── Aufbau je Stufe ─────────────────────────────────

/** Zeichen: drei Wassertropfen; Ursprung = Mitte, Blick nach +Z. */
const drops = (k: Kits, n: number, r: number) => roundel(k, n, r, n === 3 ? B.BLUE : n === 4 ? A.BLUE : 0x3f78b0, () => { const m = n > 3 ? stoneOf(k, n).mat : k.a.bronze.plaster; for (const [px, py] of [[0, 0.3], [-0.36, -0.28], [0.36, -0.28]]) k.b.within(frame(v3(px * r, py * r, 0.06), 0, Math.PI / 2), () => k.b.within(new THREE.Matrix4().makeScale(1, 1, 1.35), () => k.b.lathe(m, [[r * 0.24, 0], [r * 0.2, 0.02], [0.001, 0.03]], k.far ? 6 : 16, () => new THREE.Color(0xf4fbff)))); });
/** Lager der Welle an den beiden Stützen. */
function bearings(k: Kits, tier: number, w = 0.2) { const [mm, mc] = metal(k, style(tier)), X = SUPPORT(tier); for (const s of [-1, 1]) k.b.block(mm, s * X, AXLE, 0, w, 0.22, w, mc, 'y', 0.15); }

function painted(k: Kits) {
  const { b, a, far } = k, m = a.bronze, X = SUPPORT(2), top = 3.0, W = X * 2 + 0.75;
  b.within(frame(C), () => {
    for (const s of [-1, 1]) { b.block(m.stone, s * X, TOP + 0.07, 0, 0.42, 0.1, 0.42, pick(B.STONE_TONES, s + 3), 'y', 0.1); B.column(b, m, s * X, 0, TOP + 0.1, top, 0.62, 46000 + s); }
    bearings(k, 2, 0.31); b.block(m.wood, 0, top + 0.09, 0, W, 0.18, 0.72, shade(B.WOOD, 5), 'x', 0.05); b.block(m.plaster, 0, top + 0.57, 0, W - 0.03, 0.78, 0.7, new THREE.Color(B.CREAM), 'x', 0.01);
    for (const f of [0, Math.PI]) b.within(frame(v3(0, 0, 0), f), () => b.within(frame(v3(0, top + 0.18, 0.36)), () => B.entablature(b, m, W, 46010 + f)));
    for (const s of [-1, 1]) b.block(m.plaster, s * (W / 2 - 0.02), top + 0.57, 0, 0.06, 0.78, 0.74, new THREE.Color(B.RED), 'y', 0.02);
    for (const e of [-1, 0, 1]) B.horns(b, m, v3(e * (W / 2 - 0.28), top + 0.96, 0), e ? 0.6 : 0.95);
    for (const f of far ? [0] : [0, Math.PI]) b.within(frame(v3(0, 0, 0), f), () => b.within(frame(v3(0, top + 0.5, 0.42)), () => drops(k, 3, 0.36)));
  });
}
function temple(k: Kits) {
  const { b, a, far } = k, m = a.m, X = SUPPORT(3), H = 2.35, N = 6, y = TOP + 0.03;
  b.within(frame(C), () => {
    for (let i = 0; i < N; i++) { const p = pol(((i + 0.5) / N) * TAU, X, 0); A.column(b, m, p.x, p.z, y, H, 0.135, 46100 + i, 12); }
    bearings(k, 3, 0.31); const top = ringEntablature(b, m, X + 0.17, y + H, 0.6, N, 46120, 44); tiledCone(b, m, X + 0.42, top - 0.02, 1.15, 26, 7, 46130);
    b.lathe(m.gold, [[0.14, top + 1.06], [0.16, top + 1.16], [0.07, top + 1.24], [0.17, top + 1.42], [0.12, top + 1.6], [0.001, top + 1.76]], far ? 7 : 16, () => new THREE.Color(A.GOLD));
  });
}
function gothic(k: Kits) {
  const { b, M, G, far } = k, { m } = M, { c } = stoneOf(k, 5), H = 2.6, T = 0.22, y = TOP + 0.042, R0 = SUPPORT(4) + 0.13;
  b.within(frame(C), () => {
    const gw = 0.74, gap = { x: 0, y: 0, w: gw, h: 2.2, arch: 'point' as const, kind: 'open' as const };
    eachSide(b, R0, y, (i, w) => {
      wall(M, w, H, [{ ...gap, T }], 46200 + i, { dry: true }); b.within(frame(v3(0, 0, -T), Math.PI), () => wall(M, w - 0.17, H, [{ ...gap, T: 0.01 }], 46210 + i, { dry: true }));
      // Giebel über jeder Seite
      const g = w / 2 - 0.02, gh = 0.95; b.tri(m.stone, v3(-g, H, 0.01), v3(g, H, 0.01), v3(0, H + gh, 0.01), c(46220 + i), 1.6); b.tri(m.stone, v3(g, H, -0.14), v3(-g, H, -0.14), v3(0, H + gh, -0.14), c(46225 + i), 1.6);
      for (const s of [-1, 1]) { b.beam(m.stone, v3(s * g, H + 0.02, -0.06), v3(0, H + gh + 0.03, -0.06), 0.24, 0.09, c(46230 + i + s), { up: v3(s * 0.8, 0.6, 0), bevel: 0.12 }); crockets(G, v3(s * g, H + 0.08, -0.06), v3(0, H + gh + 0.08, -0.06), v3(s * 0.8, 0.6, 0), 3, 0.09, 46240 + i + s); } finial(G, v3(0, H + gh + 0.04, -0.06), 0.24, 46250 + i);
      if (!far || i % 2 === 0) b.within(frame(v3(0, H + 0.3, 0.02)), () => drops(k, 5, 0.17));
    });
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU, p = corner(R0 - 0.01, i, y); b.within(frame(p, a), () => { b.slab(m.stone, -0.09, 0.09, 0, H, -0.1, 0.12, c(46260 + i), { bev: 0.02 }); b.slab(m.stone, -0.15, 0.15, H, H + 0.1, -0.16, 0.17, c(46270 + i), { bev: 0.03, under: true }); pinnacle(G, v3(0, H + 0.1, 0), 0.23, 1.25, 46280 + i); }); }
    bearings(k, 4, 0.18); for (const s of [-1, 1]) b.block(m.iron, s * SUPPORT(4), AXLE, 0, 0.07, 0.08, gw + 0.12, new THREE.Color(0x77726e), 'z', 0.1);
    const e = 2.5; b.within(frame(v3(0, y + H + 0.12, 0)), () => { coneRoof(M, (R0 - 0.2) / 1.16, e, 46290, SLATE, m.stone); b.lathe(far ? m.wood : m.gold, [[0.05, e - 0.06], [0.035, e + 0.18], [0.11, e + 0.26], [0.11, e + 0.34], [0.001, e + 0.52]], far ? 6 : 12, () => new THREE.Color(0xffcf5a)); });
  });
}
const FIGURES = [1.4, 2.35, -1.4, -2.35];
function domed(k: Kits) {
  const { a, b, S, far } = k, { m, r } = S, { c } = stoneOf(k, 6), X = SUPPORT(5), N = 6, y = TOP + 0.03, H = 2.75, h = y + H;
  b.within(frame(C), () => {
    for (let i = 0; i < N; i++) { const p = pol(((i + 0.5) / N) * TAU, X, 0); A.column(b, a.m, p.x, p.z, y, H, 0.15, 46300 + i, 12); } bearings(k, 5, 0.34);
    const R0 = X + 0.1; b.lathe(m.stone, [[R0 - 0.3, h], [R0 + 0.08, h], [R0 + 0.08, h + 0.14], [R0 + 0.03, h + 0.16], [R0 + 0.03, h + 0.46], [R0 + 0.24, h + 0.52], [R0 + 0.26, h + 0.64], [R0, h + 0.66]], far ? 14 : 44, (_q, i) => (i === 3 || i === 4 ? tone(REN_BLUE) : c(46320 + i)));
    b.lathe(m.plaster, ([[0.001, h + 0.5], [R0 * 0.5, h + 0.4], [R0 - 0.3, h]] as Array<[number, number]>), far ? 8 : 22, () => tone(0xf6e6c4));
    if (!far) for (let i = 0; i < 12; i++) b.within(frame(pol((i / 12) * TAU, R0 + 0.034, h + 0.31), (i / 12) * TAU), () => b.blob(r.brass, v3(0, 0, 0), 0.075, 0.075, 0.02, tone(REN_GOLD), i, 1, 0, 8, 5));
    b.within(frame(v3(0, h + 0.64, 0)), () => { dome(S, R0 + 0.03, 1.25, 8, 46330); b.within(frame(v3(0, 1.23, 0)), () => domeLantern(S, 0.27, 0.55, 46340)); });
    // Wassergeister auf Sockeln im Becken, aus jedem Sockel laufen zwei Strahlen
    for (const [i, w] of FIGURES.entries()) b.within(frame(pol(w, OUT(5) + q(5).w * 0.55, 0), w), () => {
      b.slab(m.stone, -0.23, 0.23, 0.1, 1.12, -0.23, 0.23, c(46350 + i), { bev: 0.03 }); b.slab(m.stone, -0.3, 0.3, 1.12, 1.24, -0.3, 0.3, c(46355 + i), { bev: 0.03, under: true }); for (const s of [-1, 1]) b.within(frame(pol(s * 1.1, 0.24, 0.98), s * 1.1), () => b.blob(far ? m.wood : r.brass, v3(0, 0, 0), 0.075, 0.075, 0.06, tone(REN_GOLD), 1, 1, 0, 8, 6));
      b.within(frame(v3(0, 1.24, 0)), () => A.figure(b, new THREE.Matrix4(), 1.5, 46360 + i, { skin: new THREE.Color(0xeccba2), robe: tone(0xfaf0dc), cloak: tone([REN_BLUE, 0x4fa0a8][i % 2]), hair: new THREE.Color([0x7a4a2c, 0xcfc6b6][i % 2]), skinMat: a.m.marble, robeMat: a.m.marble, pose: (['bowl', 'bless', 'staff', 'bowl'] as const)[i] }));
    });
  });
}

/** Rand des Platzes: Tränke, Bank mit Krügen, Grün, Pfeiler am Eingang. */
function around(k: Kits, tier: number) {
  const { t, b, x, a, far } = k, n = style(tier), { R } = q(tier), { mat, c } = stoneOf(k, n), r = R - 0.62;
  b.within(frame(v3(0, 0.014, 0)), () => way(k, n, -0.7, 0.7, C.z + EDGE(tier) + 0.4, R - 0.2, 46400));
  b.within(frame(pol(-2.25, r + 0.02, 0.05), -2.25), () => stoneTrough(k.H, frame(v3(0, 0, 0)), 1.1 + tier * 0.12, 0.5, 0.42, 46410, 0.33));
  b.within(frame(pol(2.2, r + 0.06, 0.05), 2.2), () => { const W = 0.55 + tier * 0.05; for (const s of [-1, 1]) b.slab(mat, s * (W - 0.14) - 0.1, s * (W - 0.14) + 0.1, 0, 0.36, -0.16, 0.16, c(s), { bev: 0.02 }); b.slab(mat, -W, W, 0.36, 0.46, -0.22, 0.22, c(3), { bev: 0.03, under: true }); for (const [i, [px, h]] of ([[-0.34, 0.5], [0.02, 0.4], [0.34, 0.46]] as const).entries()) if (n === 3) pot(x, i === 1 ? 'jug' : 'amphora', i % 2 ? 'red' : 'band', v3(px, 0.46, 0), h, 46420 + i, { handles: i === 1 ? 1 : 2 }); else A.amphora(b, a.m, v3(px, 0.46, 0), h, 46420 + i); });
  // Blumen und Büsche hinten, zur Renaissance Buchshecken
  if (n === 6) { for (const [p, e] of [[1.35, 1.85], [-1.85, -1.35], [2.65, 3.63]]) hedge(b, k.S.r, p, e, R - 0.42, 46430); } else for (const [i, w] of [2.85, -2.85, 3.14].slice(0, tier).entries()) { bush(t, pol(w, R - 0.55, 0), 0.38, 0.5, 46440 + i * 300, { leaves: 150, fruit: [[0xf2c33c, 0x8a8ce8, 0xe0452e][i]], fruits: 14 }); }
  for (const [i, w] of [1.62, -1.85].entries()) if (n < 6) fern(t, pol(w, R - 0.45, 0), 0.34, 46460 + i * 5);
  for (const [i, p] of PIERS(tier).entries()) {
    const h = [1.15, 1.3, 1.5, 1.5][tier - 2]; pier(k, n, p, h, 0.36 + tier * 0.03, 46470 + i, tier > 2);
    if (tier === 3) A.amphora(b, a.m, p.clone().setY(h), 0.8, 46480 + i); if (tier === 4) b.within(frame(p.clone().setY(h)), () => statue(k.G, new THREE.Matrix4(), 1.35, 46480 + i, i === 0, new THREE.Color(i ? 0x6f93c0 : 0x5f9aa0)));
    if (tier === 5) b.within(frame(p.clone().setY(h)), () => { b.lathe(mat, [[0.12, 0], [0.07, 0.08], [0.07, 0.16], [0.26, 0.4], [0.3, 0.42], [0.001, 0.4]], far ? 8 : 20, () => c(5)); b.blob(k.S.m.plant, v3(0, 0.56, 0), 0.27, 0.22, 0.27, tone(0x5c8c3c), i, 1, 0.12, far ? 6 : 14, far ? 4 : 9); });
    if (!far || tier < 4) b.within(frame(p.clone().add(v3(0, h * 0.6, 0.2 + tier * 0.018))), () => drops(k, n, 0.17));
  }
  LAMPS(tier).forEach((p, i) => light(k, n, p, 46490 + i * 5));
}
const PIERS = (tier: number) => [-1, 1].map((s) => pol(s * (0.44 - tier * 0.02), q(tier).R - 0.5, 0));
const LAMPS = (tier: number) => [pol(-1.5, q(tier).R - 0.4, 0)];

const build = (tier: number) => (k: Kits) => {
  yardOf(k, tier); shaft(k, tier); around(k, tier); [painted, temple, gothic, domed][tier - 2](k);
  const n = style(tier); drainChannel(k.b, { ...k.a.m, marble: stoneOf(k, n).mat }, DRAIN(tier), 0.2, 46500, true);
};
const spots = (tier: number): StageSpec['work'] => {
  const { R } = q(tier), z = C.z + OUT(tier) + 0.5, p = pol(-0.86, EDGE(tier) + 0.62, 0).add(C);
  return [{ at: [0, z], face: Math.PI, job: 'zieht den Eimer herauf', path: [[0, R + 0.05], [0, z]] }, { at: [p.x, p.z], face: Math.PI - 0.86, job: 'füllt Krüge am Becken', path: [[-Math.sin(0.95) * (R + 0.05), Math.cos(0.95) * (R + 0.05)], [p.x, p.z]] }];
};
const stage = (tier: number): StageSpec => ({
  key: `brunnen-${tier}`, distance: 40 + tier * 4, build: build(tier), moving: moving(tier), work: spots(tier), effects: water(tier), fires: LAMPS(tier).map((p) => lightFire(style(tier), p)),
  flags: [{ at: pol(2.55, q(tier).R - 0.25, 0), top: 3.4 + tier * 0.45, len: 1.05, h: 0.5, dir: 1, color: [0, 0, B.BLUE, A.BLUE, 0x3f78b0, REN_BLUE][tier] }],
});
export const BRUNNEN_STUFEN: Stages = { 2: stage(2), 3: stage(3), 4: stage(4), 5: stage(5) };
