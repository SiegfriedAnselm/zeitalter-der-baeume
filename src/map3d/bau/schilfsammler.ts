// Schilfsammler (Epoche 1, r_reeds): Arbeitsplatz am echten Fluss der Karte. Hinten läuft der Platz als Uferböschung bis zur Wasserkante,
// dort stehen Schilfgürtel, ein Knüppelsteg führt hinaus, daneben liegt ein Einbaum voller Garben. Vorn trocknen Garben an Gestellen und in Hocken,
// unter einem Schilfdach wird geschnitten und geflochten. Die Lage des Flusses kommt aus `ufer.ts`; das Modell hat kein eigenes Wasser.
// Alles in Metern, an Land 6 m Radius, Steg und Boot ragen 3 m weiter hinaus. Vorderseite +Z zur Stadt.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { hash01, type BauKit } from './kit';
import { banner, flicker, torch, torchFlames } from './krieger';
import { forkPost, planeRoof, pole, rafters, REED, ridge, ropeCoil, sheaf, signPole, torchGlow } from './lager';
import { reeds } from './natur';
import { frame, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { basket, dressYard, FRESH, OCHRE, peeled, ROPE, seat, thatch, UrzeitBuilder, urzeitMaterials } from './urzeit';
import { shoreOf, WATER_Y } from './ufer';

const { lerp, smoothstep } = THREE.MathUtils;

const S = shoreOf('r_reeds'), R = 5.92, HEAD = Math.atan2(S.toRiver.x, S.toRiver.z);
const rim = (a: number) => 5.5 + 0.12 * Math.sin(a * 4 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 391) - 0.5) * 0.45;
const DECK = 0.26, JETTY = { s: -1.75, from: 8.7, to: 2.9 }, BOAT = S.at(3.75, -0.45, WATER_Y);
const SIGN = v3(-2.3, 0, 4.5), SIGN_H = 3.7, TORCHES = [v3(1.75, 0, 5.05), S.at(JETTY.to + 0.25, JETTY.s - 0.62, DECK - 0.05)];
const HUT = frame(v3(3.0, 0, -0.35), -0.42);

/** Höhe der Böschung: vorn eben, am Wasser genau auf Höhe der Wasserkante, dann weiter hinab. */
function bank(x: number, z: number): number {
  const d = S.dist(x, z), n = soft(x * 0.9 + 30, z * 0.9 + 30, 392);
  return d < S.edge ? WATER_Y - 0.01 - (S.edge - d) * 0.4 : (WATER_Y - 0.01) * (1 - smoothstep(d + (n - 0.5) * 0.8 * smoothstep(d, S.edge, S.edge + 1), S.edge, 8.9));
}
/** Das Gelände der Karte sinkt zum Fluss hin ab (grob gerastert, deshalb nur ungefähr); die Seiten der Böschung reichen bis darunter. */
const terrain = (x: number, z: number) => Math.min(0, -0.175 * (13 - S.dist(x, z)));
const onBank = (p: V, up = 0) => p.setY(bank(p.x, p.z) + up);

function buildGround(t: UrzeitBuilder) {
  const { b, m, hi } = t, sand = new THREE.Color(0xc9a572), wet = new THREE.Color(0x8d6e4a), pale = new THREE.Color(0xe0c394), grass = new THREE.Color(0x7f9a48);
  const river = (a: number) => smoothstep(Math.sin(a) * S.toRiver.x + Math.cos(a) * S.toRiver.z, 0.68, 0.86);
  const out = (a: number) => { const w = Math.sin(a) * S.toRiver.x + Math.cos(a) * S.toRiver.z; return lerp(R, Math.min(7.6, S.dist(0, 0) - 3.6) / Math.max(0.7, w), river(a)); };
  // Böschung: undurchsichtig, vorn taucht sie unter die Wiese
  b.grid(m.parts.mound, range(0, TAU, hi ? 96 : 30), hi ? range(0.001, 1, 26) : [0.001, 0.35, 0.55, 0.7, 0.82, 0.91, 1], (a, k) => {
    const r = k * out(a), x = Math.sin(a) * r, z = Math.cos(a) * r, d = S.dist(x, z), n = soft(x * 1.6 + 30, z * 1.6 + 30, 393), f = soft(x * 6 + 30, z * 6 + 30, 394);
    const side = smoothstep(k + (n - 0.5) * 0.22, 0.74, 0.98) * (1 - river(a)), top = bank(x, z) + (hi ? (f - 0.5) * 0.035 : 0) - 0.09 * smoothstep(d, 13.2, 14.4), y = lerp(top, terrain(x, z) - 0.12, side);
    const c = sand.clone().lerp(pale, f * 0.6).lerp(wet, 1 - smoothstep(d + n * 0.7, S.edge + 0.3, S.edge + 1.7)).lerp(grass, 0.85 * smoothstep(n, 0.55, 0.8) * smoothstep(d, 6.6, 8));
    // Zum Rand hin wie die Karte: am Fluss blanke Erde, weiter vorn bemoost
    c.lerp(new THREE.Color(0xb8956a).lerp(new THREE.Color(0x76a34a), smoothstep(d + n, 9, 12)), smoothstep(k + (n - 0.5) * 0.16, 0.7, 0.86) * (1 - river(a)));
    return { p: v3(x, y, z), uv: [x * 0.8, z * 0.8], c };
  }, { closed: true, flip: true });
  // Festgetretene Erde darüber, läuft vorn in die Wiese und hinten in den Sand aus
  const A = new THREE.Color(0xcba878), B = new THREE.Color(0xa98458), C = new THREE.Color(0xe2c898);
  b.grid(m.soil, range(0, TAU, hi ? 72 : 24), range(0.001, 1, hi ? 22 : 7), (a, k) => {
    const r = k * R, x = Math.sin(a) * r, z = Math.cos(a) * r, n1 = soft(x * 1.1 + 20, z * 1.1 + 20, 82), n2 = soft(x * 3.2 + 30, z * 3.2 + 30, 83);
    return { p: v3(x, bank(x, z) + 0.028, z), uv: [x * 0.7, z * 0.7], c: A.clone().lerp(B, n1 * 0.7).lerp(C, smoothstep(n2, 0.5, 0.95) * 0.5), a: smoothstep(rim(a % TAU) - r + (n2 - 0.5) * 0.9 + (n1 - 0.5) * 0.9, -0.05, 1.7) * smoothstep(R - r, 0, 0.3) * smoothstep(S.dist(x, z) + (n1 - 0.5), 8.2, 9.6) };
  }, { closed: true, flip: true });
  // Ufersteine an der Wasserkante, Treibholz, Gras auf der Böschung
  for (let i = 0; i < (hi ? 130 : 26); i++) {
    const s = 50000 + i * 4, q = lerp(-4.9, 4.9, hash01(s)), d = S.edge - 0.25 + Math.pow(hash01(s + 1), 1.6) * 2.4, p = S.at(d, q), r = (hi ? 0.05 : 0.12) + Math.pow(hash01(s + 2), 3) * 0.2;
    if (Math.hypot(p.x, p.z) < 6.6 && Math.abs(q - JETTY.s) > 0.6 && !(Math.abs(q + 0.4) < 0.75 && d < 6)) t.pebble(onBank(p, r * 0.25), r * 1.3, r * 0.75, r, s);
  }
  t.log(onBank(S.at(6.5, 0.6), 0.07), onBank(S.at(6.0, 2.0), 0.08), 0.085, 0.045, { mat: m.wood, tint: new THREE.Color(0xd8c4a4), seed: 50600, seg: 9, rings: 7, bend: 0.12, knots: 3 });
  for (let i = 0; i < 70; i += hi ? 1 : 5) { const s = 50700 + i * 3, a = hash01(s) * TAU, r = 4.3 + hash01(s + 1) * 1.3, x = Math.sin(a) * r, z = Math.cos(a) * r; if (S.dist(x, z) > 6.6 && S.dist(x, z) < 12) b.within(frame(v3(0, lerp(bank(x, z), terrain(x, z), smoothstep(r, 5.0, 6) * 0.7) - 0.02, 0)), () => tuft(b, m.parts, x, z, 0.24 + hash01(s + 2) * 0.2, s)); }
}

/** Steg aus Knüppeln auf Pfählen, im Lot zum Ufer. Lokal läuft er entlang +Z hinaus. */
function buildJetty(t: UrzeitBuilder) {
  const { m, hi } = t, L = JETTY.from - JETTY.to, W = 0.62;
  t.b.within(frame(S.at(JETTY.from, JETTY.s), HEAD), () => {
    const y = (z: number) => DECK * smoothstep(z, -0.1, 0.9);
    for (const z of [1.5, 3.1, 4.7, L - 0.12]) for (const s of [-1, 1]) t.log(v3(s * (W + 0.02), -1.35, z), v3(s * (W - 0.02), DECK + (z > 4 ? 0.72 : 0.2) + hash01(z + s) * 0.12, z), 0.085, 0.072, { tint: peeled(50800 + z * 3 + s), mat: m.wood, seed: 50800 + z * 3 + s, seg: 10, rings: 7, knots: 1 });
    for (const s of [-1, 1]) t.tube(m.bark, range(0, 1, hi ? 8 : 3).map((k) => v3(s * (W - 0.14), y(k * L) - 0.07, k * L)), 0.062, v3(1, 0, 0), new THREE.Color(0xc49a72), { sides: hi ? 8 : 4, vScale: 1.1 });
    for (const z of [1.5, 3.1, 4.7, L - 0.12]) { pole(t, v3(-W - 0.16, DECK - 0.15, z + 0.1), v3(W + 0.16, DECK - 0.15, z + 0.1), 0.05, 50830 + z, { ties: [0.12, 0.88] }); }
    const n = hi ? Math.round(L / 0.125) : 15;
    for (let i = 0; i < n; i++) { const z = 0.05 + (i / (n - 1)) * (L - 0.05), s = 50850 + i, w = W * (0.96 + hash01(s) * 0.14); t.log(v3(-w, y(z), z), v3(w, y(z) + (hash01(s + 1) - 0.5) * 0.02, z + (hash01(s + 2) - 0.5) * 0.05), hi ? 0.058 : 0.16, hi ? 0.054 : 0.15, { mat: i % 4 ? m.wood : m.bark, tint: i % 4 ? peeled(s) : new THREE.Color(0xcfa883), seed: s, seg: 7, rings: 3, bend: 0.01 }); }
    // Seil über den Knüppeln, Handlauf außen
    if (hi) for (const s of [-1, 1]) t.tube(m.rope, range(0, 1, 90).map((k) => v3(s * (W - 0.14) + 0.02 * Math.sin(k * 70), y(k * L) + 0.062 + 0.012 * Math.sin(k * 280), k * L)), 0.014, v3(1, 0, 0), shade(ROPE, s), { sides: 4 });
    pole(t, v3(-W, DECK + 0.62, 4.5), v3(-W, DECK + 0.62, L + 0.1), 0.036, 50900, { ties: [0.14, 0.86] });
    // Garben warten auf dem Steg
    for (const [i, z] of [2.3, 2.75].entries()) t.b.within(frame(v3(-0.55, DECK + 0.2, z), Math.PI / 2, Math.PI / 2 - 0.04), () => sheaf(t, 1.15, 0.15, 50910 + i * 9, { cut: true, plume: true, blades: 40 }));
  });
}

/** Einbaum, Ursprung = Mitte auf der Wasserlinie, Länge entlang Z; bewegtes Teil. */
function buildBoat(t: UrzeitBuilder) {
  const { b, m, hi } = t, L = 1.72, W = 0.44, seg = hi ? 28 : 9, arc = hi ? 12 : 5, wood = new THREE.Color(0xc99a62), inner = new THREE.Color(0xf0c88c), char = new THREE.Color(0x8a6340);
  const w = (k: number) => W * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(k), 3.2)), 0.55), sheer = (k: number) => 0.36 + 0.16 * Math.pow(Math.abs(k), 3), keel = (k: number) => -0.17 + 0.3 * Math.pow(Math.abs(k), 4);
  // Der Innenboden liegt 9 cm über der Wasserlinie (y = 0), sonst stünde beim Schaukeln der Fluss im Boot
  const hull = (k: number, q: number, inn: number): V => { const a = q * Math.PI * 0.5, top = sheer(k), low = keel(k) + inn * lerp(0.26, 0.12, Math.pow(Math.abs(k), 4)); return v3(Math.sin(a) * Math.max(0.001, w(k) - inn * 0.055), low + (top - low) * (1 - Math.cos(a)), k * (L - inn * 0.12)); };
  b.grid(m.wood, range(-1, 1, arc * 2), range(-1, 1, seg), (q, k) => { const p = hull(k, q, 0), adze = hi ? 0.006 * Math.sin(k * 60 + q * 9) : 0; return { p: p.setX(p.x + adze), uv: [q * 0.6, k * L], c: wood.clone().lerp(char, 0.4 * smoothstep(-p.y, -0.1, 0.15)).multiplyScalar(0.94 + 0.12 * soft(k * 20 + 30, q * 5 + 30, 395)) }; });
  b.grid(m.wood, range(-1, 1, arc * 2), range(-1, 1, seg), (q, k) => ({ p: hull(k, q, 1), uv: [q * 0.6, k * L], c: inner.clone().lerp(char, 0.35 * soft(k * 7 + 30, q * 4 + 30, 396)), s: 0.72 + 0.28 * Math.abs(q) }), { flip: true });
  for (const s of [-1, 1]) b.grid(m.wood, [0, 1], range(-1, 1, seg), (e, k) => ({ p: hull(k, s, s > 0 ? e : 1 - e), uv: [e * 0.06, k * L], c: new THREE.Color(FRESH) }), { flip: true });
  for (const z of [-0.95, 1.0]) t.log(v3(-W * 0.9, 0.29, z), v3(W * 0.9, 0.29, z), 0.055, 0.052, { mat: m.wood, tint: peeled(51000 + z), seed: 51000 + z, seg: 9 });
  // Ladung: frisch geschnittene Garben
  for (const [i, [x, y, z]] of [[-0.17, 0.25, -0.72], [0.17, 0.25, -0.66], [0, 0.46, -0.7]].entries()) b.within(frame(v3(x, y, z), (hash01(i) - 0.5) * 0.1, Math.PI / 2 - 0.02), () => sheaf(t, 1.35, 0.16, 51010 + i * 11, { cut: true, plume: true, blades: 60, heads: 3 }));
  // Paddel, außen am Bug das Seil
  t.log(v3(0.3, 0.42, -1.35), v3(0.34, 0.43, 0.1), 0.022, 0.02, { mat: m.wood, tint: peeled(51040), seed: 51040, seg: 8, rings: 5 });
  b.blob(m.wood, v3(0.345, 0.43, 0.33), 0.09, 0.016, 0.27, shade(0xe6b67c, 3), 2, 0.8, 0, 12, 8);
  for (const s of [-1, 1]) t.coil(v3(0, 0.33, s * L * 0.93), v3(0, 0.2, 1), 0.13, 3, 0.016, 51050 + s);
}

/** Zwei Schilfgürtel im flachen Wasser, ein Streifen dazwischen ist schon geschnitten. Bewegtes Teil je Gürtel, Ursprung = Mitte am Boden. */
const BEDS: Array<{ s0: number; s1: number; d0: number; d1: number; n: number }> = [{ s0: -5.3, s1: -2.75, d0: 3.7, d1: 6.7, n: 430 }, { s0: 1.35, s1: 5.3, d0: 3.6, d1: 6.3, n: 560 }];
const bedAt = (i: number) => onBank(S.at((BEDS[i].d0 + BEDS[i].d1) / 2, (BEDS[i].s0 + BEDS[i].s1) / 2));
function buildBed(t: UrzeitBuilder, i: number) {
  const B = BEDS[i], o = bedAt(i), cs = (B.s0 + B.s1) / 2, cd = (B.d0 + B.d1) / 2;
  reeds(t, B.n, (j) => {
    const s = 51200 + i * 9000 + j * 3, u = hash01(s) * 2 - 1, q = S.at(cd + (hash01(s + 1) * 2 - 1) * (B.d1 - B.d0) * 0.5 * (1 - 0.5 * u * u) + 0.35 * Math.sin(u * 5 + i), cs + u * (B.s1 - B.s0) * 0.5);
    return Math.hypot(q.x, q.z) < 8.6 && Math.abs(q.x) < 5.2 ? onBank(q, -0.04).sub(o) : null;
  }, 1.95, 51100 + i * 50);
}
function buildStubble(t: UrzeitBuilder) {
  const { m, hi } = t;
  if (hi) for (let i = 0; i < 90; i++) { const s = 51900 + i * 3, p = onBank(S.at(lerp(5.1, 6.6, hash01(s)), lerp(0.3, 1.9, hash01(s + 1)))); t.tube(m.straw, [p, p.clone().add(v3((hash01(s + 2) - 0.5) * 0.05, 0.12 + hash01(s) * 0.1, 0))], 0.011, v3(1, 0, 0), shade(REED[i % 4], i, 0.15), { sides: 4 }); }
}

/** Trockengestell mit grünen und gelben Garben, Köpfe nach unten. */
function rack(t: UrzeitBuilder, local: THREE.Matrix4, n: number, seed: number) {
  t.b.within(local, () => {
    const W = n * 0.21;
    for (const s of [-1, 1]) for (const f of [-1, 1]) t.log(v3(s * W, -0.05, f * 0.5), v3(s * W, 2.0, -f * 0.1), 0.05, 0.04, { mat: f > 0 ? t.m.wood : t.m.bark, tint: f > 0 ? peeled(seed + s) : new THREE.Color(0xc49a72), seed: seed + s * 3 + f, seg: 9, rings: 6 });
    pole(t, v3(-W - 0.25, 1.78, 0), v3(W + 0.25, 1.78, 0), 0.05, seed + 5, { ties: [0.09, 0.91] });
    for (let i = 0; i < n; i++) { const x = lerp(-W + 0.22, W - 0.22, i / (n - 1)), s = seed + 20 + i * 11; t.b.within(frame(v3(x, 1.72, (i % 2 ? 1 : -1) * 0.075), hash01(s) * 6, Math.PI + (hash01(s + 1) - 0.5) * 0.1), () => sheaf(t, 1.28 + hash01(s + 2) * 0.14, 0.12, s, { plume: true, blades: 55, ties: [0.09, 0.5] })); }
  });
}
/** Garben, oben aneinander gelehnt. */
function stook(t: UrzeitBuilder, at: V, n: number, h: number, seed: number) {
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + seed, p = pol(a, 0.31, 0.01).add(at); t.b.within(frame(p, a, -0.17), () => sheaf(t, h * (0.95 + hash01(seed + i) * 0.1), 0.2, seed * 10 + i * 17, { plume: true, heads: 4, blades: 60 })); }
  t.coil(at.clone().setY(h * 0.62), v3(0, 1, 0), 0.32, 3, 0.02, seed);
}

/** Schilfdach auf Gabelpfosten, darunter Bank, Matten und Körbe. */
function buildHut(t: UrzeitBuilder) {
  const { b, m, hi } = t, roof = planeRoof(v3(1.75, 0.75, -1.3), v3(-1.75, 0.75, -1.3), v3(1.75, 2.6, 0.85), v3(-1.75, 2.6, 0.85));
  b.within(HUT, () => {
    for (const x of [-1.4, 1.4]) { forkPost(t, v3(x, 0, 0.62), 2.2, 0.08, v3(0, 0, 1), 52000 + x, true); forkPost(t, v3(x, -0.2, -1.0), 1.02, 0.075, v3(0, 0, 1), 52010 + x); }
    pole(t, v3(-1.8, 2.23, 0.62), v3(1.8, 2.23, 0.62), 0.065, 52020, { ties: [0.11, 0.89] });
    pole(t, v3(-1.8, 0.84, -1.0), v3(1.8, 0.84, -1.0), 0.06, 52021, { ties: [0.11, 0.89] });
    rafters(t, roof, 5, 0.24, 52030);
    thatch(t, roof, { length: () => 3.5, courses: 9, cols: 16, thick: 0.19, seed: 77, tint: new THREE.Color(0xf4f4c6) });
    ridge(t, roof(-0.02, 1, 0.02), roof(1.02, 1, 0.02), 0.13, 3, v3(0, 0, 1), 52040, new THREE.Color(0xf4f4c6));
    for (const k of [0.25, 0.6]) pole(t, roof(-0.01, k, 0.13), roof(1.01, k, 0.13), 0.03, 52050 + k * 9, { ties: [0.1, 0.5, 0.9] });
    // Fertige Mattenrollen und liegende Garben
    for (const [i, [x, y]] of [[-1.0, 0.17], [-0.65, 0.17], [-0.82, 0.46]].entries()) b.within(frame(v3(x, y, -0.35), 0, Math.PI / 2), () => {
      b.lathe(m.straw, [[0.001, -0.5], [0.165, -0.5], [0.17, 0], [0.165, 0.5], [0.001, 0.5]], hi ? 16 : 18, (a, k) => shade(REED[(Math.floor(a * 3) + i) % 4], i + k, 0.06));
      for (const y1 of [-0.3, 0.3]) t.coil(v3(0, y1, 0), v3(0, 1, 0), 0.17, 2, 0.014, i);
      if (hi) for (const e of [-1, 1]) t.tube(m.straw, range(0, 30, 30).map((q) => v3(Math.sin(q * 0.6) * (0.02 + q * 0.0046), e * 0.503, Math.cos(q * 0.6) * (0.02 + q * 0.0046))), 0.008, v3(0, 1, 0), new THREE.Color(0xb98f4e), { sides: 4 });
    });
    for (const [i, x] of [0.35, 0.75, 1.12].entries()) b.within(frame(v3(x, 0.18, -0.95), 0, Math.PI / 2), () => sheaf(t, 1.2, 0.17, 52100 + i * 13, { cut: true, plume: true, blades: 40 }));
    b.within(frame(v3(0.93, 0.48, -0.95), 0, Math.PI / 2), () => sheaf(t, 1.2, 0.17, 52150, { cut: true, plume: true, blades: 40 }));
  });
}

/** Arbeitsplatz in der Mitte: halb geflochtene Matte am Boden, Schnittholz mit Sichel, Sitzstamm, Körbe. */
function buildWork(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  b.within(frame(v3(0.35, 0.045, 2.2), 0.3), () => {
    const W = 0.8, D = 1.15, cols = hi ? 32 : 2, rows = hi ? 46 : 3;
    b.grid(m.straw, range(-W, W, cols), range(-D, D * 0.55, rows), (x, z) => { const i = Math.round(((x + W) / (2 * W)) * cols), j = Math.round(((z + D) / (D * 1.55)) * rows), o = (Math.floor(i / 2) + Math.floor(j / 2)) % 2, red = hi ? j % 14 < 2 : j === 1; return { p: v3(x, hi ? o * 0.014 : 0, z), uv: o ? [x * 2, z * 2] : [z * 2, x * 2], c: shade(red ? OCHRE : REED[(o * 2 + Math.floor(i / 2)) % 4], Math.floor(i / 2) + Math.floor(j / 2) * 7, 0.09), s: hi ? 0.78 + o * 0.26 : 1 }; }, { flip: true });
    // lose Halme am offenen Ende
    for (let i = 0; i < (hi ? 40 : 6); i++) { const x = lerp(-W + 0.03, W - 0.03, i / (hi ? 39 : 5)); t.blade(m.straw, v3(x, 0.012, D * 0.52), v3((hash01(i) - 0.5) * 0.16, 0.05, 1).normalize(), 0.5 + hash01(i + 4) * 0.3, hi ? 0.032 : 0.16, v3(0, 1, 0), shade(REED[i % 4], i, 0.12), 0.95, 1.05); }
  });
  seat(t, v3(-1.0, 0, 2.55), 1.2, 1.25, 0.18, 52300, [0xb7a590, 0xe9dcc4, 0x84705e]);
  // Schnittholz: Garbe auf zwei Böcken, Sichel aus Feuerstein
  b.within(frame(v3(-0.5, 0, 0.35), -0.2), () => {
    t.log(v3(-0.62, 0.2, 0), v3(0.62, 0.2, 0), 0.2, 0.19, { tint: new THREE.Color(0xc49a72), seed: 52310, seg: 15, rings: 6, knots: 2 });
    b.within(frame(v3(0.1, 0.52, -0.62), 0.12, Math.PI / 2 - 0.02), () => sheaf(t, 1.4, 0.15, 52320, { cut: true, plume: true, blades: 50 }));
    t.tube(m.wood, range(0, 1, hi ? 9 : 3).map((k) => v3(-0.5 + 0.06 * k, 0.42, 0.1 - 0.12 + k * 0.3)), 0.02, v3(1, 0, 0), peeled(52330), { sides: 6 });
    for (let i = 0; i < (hi ? 6 : 2); i++) b.block(m.stone, -0.45 + Math.sin(i * 0.35) * 0.12, 0.42, 0.29 + i * 0.045, 0.06, 0.014, 0.05, shade(0x8d8f98, i, 0.2), 'z', 0.1);
  });
  for (const [i, [x, z, r, h]] of ([[1.75, 3.35, 0.27, 0.36], [2.3, 3.0, 0.23, 0.3]] as const).entries()) b.within(frame(v3(x, 0, z), i), () => { basket(t, r, h, 52340 + i, false, 0xe4c578); if (!i) b.within(frame(v3(0, 0.05, 0), 0, 0.1), () => sheaf(t, 0.85, 0.13, 52350, { heads: 9, blades: 30, ties: [0.6] })); });
  ropeCoil(t, v3(0.95, 0.03, 3.95), 0.22, 4, 52360);
  for (let i = 0; i < (hi ? 110 : 0); i++) { const s = 52400 + i * 3, a = hash01(s) * TAU, r = Math.sqrt(hash01(s + 1)) * 1.9, d = v3(Math.sin(s), 0.03, Math.cos(s)).normalize(); t.blade(m.straw, v3(0.1 + Math.sin(a) * r, 0.05, 1.3 + Math.cos(a) * r), d, 0.14 + hash01(s + 2) * 0.16, 0.014, v3(0, 1, 0), shade(REED[i % 4], i, 0.15), 1, 1); }
}

/** Eine Fassung des Schilfsammlers; Boot, Schilf und Banner sind eigene, bewegte Gruppen. */
export function schilfsammlerModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far);
  for (const f of [buildGround, buildJetty, buildStubble, buildHut, buildWork]) f(t);
  rack(t, frame(v3(-3.3, 0, -0.35), 1.15), 7, 52500);
  rack(t, frame(v3(-4.0, 0, 2.25), 0.9), 5, 52700);
  stook(t, v3(3.95, 0, 2.35), 4, 1.75, 5);
  stook(t, v3(2.9, 0, 4.05), 3, 1.6, 9);
  stook(t, v3(4.75, 0, 0.95), 3, 1.6, 7);
  signPole(t, SIGN, SIGN_H, 52900, (q) => q.b.within(frame(v3(0, -0.12, 0), 0.4), () => sheaf(q, 0.9, 0.17, 52910, { plume: true, heads: 7 })));
  TORCHES.forEach((p, i) => torch(t, p, 52950 + i * 5));
  dressYard(t, R, rim, 170, 60, (x, z) => S.dist(x, z) > 11.4 && !(Math.abs(x) < 1.1 && z > 3.4) && !(x > -1.9 && x < 2.6 && z < 4 && z > 0.3));
  const g = t.b.build([m.soil]);
  const part = (name: string, at: V, build: (q: UrzeitBuilder) => void, ry = 0) => {
    const q = new UrzeitBuilder(m, !far, far), o = new THREE.Group();
    build(q);
    const inner = q.b.build();
    inner.name = name;
    o.position.copy(at); o.rotation.y = ry;
    g.add(o.add(inner));
  };
  part('boot', BOAT, buildBoat, HEAD + 0.1);
  BEDS.forEach((_, i) => part(`schilf${i}`, bedAt(i), (q) => buildBed(q, i)));
  part('banner', SIGN.clone().add(v3(0, SIGN_H - 0.5, 0.15)), (q) => banner(q, 0.8, 1.15, { ground: 0xf6ead0, motif: 'reeds', ink: 0x6f7f3a, trim: OCHRE }, 52980));
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

/** Schilfsammler fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. Das Boot schaukelt, das Schilf wiegt sich. */
export function buildSchilfsammler(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'schilfsammler-1', (far) => schilfsammlerModel(kit, far), 62);
  live(model);
  g.add(model);
  anims.push((t) => {
    for (const o of model.parts('boot')) { o.position.y = 0.022 * Math.sin(t * 1.3); o.rotation.set(0.016 * Math.sin(t * 1.1 + 1), 0.03 * Math.sin(t * 0.5), 0.045 * Math.sin(t * 1.6)); }
    BEDS.forEach((_, i) => { for (const o of model.parts(`schilf${i}`)) o.rotation.set(0.022 * Math.sin(t * 1.15 + i), 0, 0.03 * Math.sin(t * 0.9 + i * 2) + 0.012 * Math.sin(t * 2.7)); });
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    TORCHES.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  torchGlow(g, kit, daylight, [TORCHES[0]]);
  return g;
}
