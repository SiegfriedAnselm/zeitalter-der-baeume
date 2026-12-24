// Gemeinsame Teile der Kriegergebäude in der Urzeit (Kaserne, Schießhaus, Lager der Krieger; später Waffenkammer):
// bemalte Schilde, Keulen, Steinbeile, Bögen, Pfeile, Köcher, Zielscheiben, Strohpuppen, Banner und angespitzte Zäune.
// Farben und Handgriffe kommen aus `urzeit.ts`, Ockerrot und Weiß sind die Kriegsfarben.
import * as THREE from 'three';
import { hash01 } from './kit';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { antlers, bark, BONE, buildFlame, hide, OCHRE, paint, peeled, ROPE, skull, spear, STRAW, stroke, UrzeitBuilder, type MOTIFS, type UrzeitMaterials } from './urzeit';

const { lerp, clamp } = THREE.MathUtils;

// ── Kriegsfarben ────────────────────────────────────
export const PAINT_WHITE = 0xf6ead0;
export const EARTH = 0x5a3626;
export const TEAL = 0x6f9a8c;
export const SUN = 0xe6a63c;
const LEATHER = 0xe6b984;

/** Stützstellen mit scharfem Farbwechsel an den Stellen `cuts` (jede Kante doppelt, knapp daneben). */
export function crisp(base: number[], cuts: number[], e = 0.0012): number[] {
  const lo = base[0], hi = base[base.length - 1], inner = cuts.filter((c) => c > lo + e * 2 && c < hi - e * 2);
  return [...base.filter((x) => inner.every((c) => Math.abs(c - x) > e * 2)), ...inner.flatMap((c) => [c - e, c + e])].sort((a, b) => a - b);
}

// ── Schilde ─────────────────────────────────────────

interface ShieldStyle { rings: number[]; sectors: number; color: (sector: number, ring: number) => number; motif?: [keyof typeof MOTIFS, number, number] }
const SHIELDS: ShieldStyle[] = [
  { rings: [0.3, 0.86], sectors: 4, color: (s, r) => (r === 0 ? EARTH : r === 2 ? LEATHER : s % 2 ? OCHRE : PAINT_WHITE) },
  { rings: [0.72, 0.88], sectors: 1, color: (_s, r) => [PAINT_WHITE, OCHRE, LEATHER][r], motif: ['aurochs', 0.92, OCHRE] },
  { rings: [0.24, 0.42, 0.62, 0.84], sectors: 1, color: (_s, r) => [OCHRE, PAINT_WHITE, OCHRE, PAINT_WHITE, EARTH][r] },
  { rings: [0.34, 0.9], sectors: 12, color: (s, r) => (r === 0 ? SUN : r === 2 ? OCHRE : s % 2 ? PAINT_WHITE : TEAL) },
  { rings: [0.86], sectors: 2, color: (s, r) => (r ? LEATHER : s ? OCHRE : PAINT_WHITE), motif: ['hand', 1.0, EARTH] },
  { rings: [0.8], sectors: 1, color: (_s, r) => (r ? OCHRE : SUN), motif: ['spiral', 1.25, EARTH] },
];

/** Runder Fellschild auf Weidenring, bemalt; Ursprung = Mitte, +Z nach außen. */
export function shield(t: UrzeitBuilder, R: number, style: number, seed: number, feathers = true) {
  const { b, m, hi } = t, st = SHIELDS[style % SHIELDS.length], n = st.sectors, dome = 0.2 * R;
  const cuts = n > 1 ? range(0, n, n).map((i) => (i / n) * TAU) : [];
  const at = (a: number, k: number, lift = 0) => v3(Math.sin(a) * k * R, Math.cos(a) * k * R, dome * (1 - k * k) + lift + (hi ? 0.012 * R * Math.sin(a * 5 + seed) * k : 0));
  b.grid(m.hide, crisp(range(0, TAU, hi ? 30 : 12), cuts), crisp(range(0.001, 1, hi ? 4 : 1), st.rings), (a, k) => {
    const s = Math.min(n - 1, Math.floor((a / TAU) * n)), ring = st.rings.filter((r) => k > r).length;
    const wear = hi ? 0.86 + 0.2 * soft(Math.sin(a) * k * 6 + seed, Math.cos(a) * k * 6 + 9, 201) : 0.96;
    return { p: at(a, k), uv: [Math.sin(a) * k * R * 1.4, Math.cos(a) * k * R * 1.4], c: new THREE.Color(st.color(s, ring)).multiplyScalar(wear) };
  }, { closed: true, flip: true });
  b.grid(m.wood, range(0, TAU, hi ? 14 : 8), [0.001, 0.98], (a, k) => ({ p: at(a, k, -0.02), uv: [Math.sin(a) * k, Math.cos(a) * k], c: new THREE.Color(0xc99a66) }), { closed: true });
  if (!hi) return;
  t.tube(m.wood, range(0, 25, 25).map((i) => at((i / 26) * TAU, 1.02)), 0.026, v3(0, 0, 1), peeled(seed), { closed: true, sides: 5, vScale: 1.1 });
  for (let i = 0; i < 18; i++) {
    const a = ((i + 0.5) / 18) * TAU;
    t.tube(m.rope, [at(a, 0.93, 0.008), at(a + 0.05, 1.0, 0.032), at(a + 0.09, 1.07, 0.0)], 0.0085, v3(0.2, 0.3, 1), shade(ROPE, seed + i, 0.1), { sides: 3 });
  }
  if (st.motif) paint(t, st.motif[0], st.motif[1] * R, (x, y) => v3(x, y, dome * (1 - (x * x + y * y) / (R * R)) + 0.012), () => v3(0, 0, 1), st.motif[2]);
  else {
    b.blob(m.stone, v3(0, 0, dome), R * 0.13, R * 0.13, R * 0.1, new THREE.Color(BONE), seed, 1, 0.02, 12, 6);
    for (let i = 0; i < 6; i++) b.blob(m.stone, at((i / 6) * TAU, 0.22, 0.004), R * 0.024, R * 0.024, R * 0.02, new THREE.Color(BONE), i, 1, 0, 6, 3);
  }
  if (feathers) for (const a of [2.5, 2.95, 3.35, 3.8]) {
    const p = at(a, 1.03), d = v3((hash01(seed + a) - 0.5) * 0.3, -1, 0.06).normalize(), L = R * (0.42 + hash01(seed + a * 3) * 0.2);
    feather(t, p, d, L, v3(0, 0, 1), [0xfaf2e2, OCHRE, 0x4c4a50, SUN][Math.floor(hash01(seed + a * 7) * 4)]);
  }
}

/** Feder mit Kiel, dunkler Spitze; hängt von `p` in Richtung `d`. */
export function feather(t: UrzeitBuilder, p: V, d: V, len: number, face: V, color: number) {
  if (!t.hi) return;
  const { b, m } = t, side = v3(0, 0, 0).crossVectors(d, face).normalize(), c = new THREE.Color(color), tip = c.clone().lerp(new THREE.Color(0x3c3230), 0.75);
  const w = (k: number) => len * 0.15 * Math.pow(Math.sin(Math.PI * clamp(k * 0.94 + 0.06, 0, 1)), 0.6);
  b.grid(m.plant, [-1, 0, 1], range(0, 1, 4), (s, k) => ({ p: p.clone().addScaledVector(d, k * len).addScaledVector(side, s * w(k)).addScaledVector(face, (s ? 0 : 0.012) + 0.1 * len * k * k), uv: [0, 0], c: k > 0.72 ? tip : c, s: s ? 0.92 : 1.1 }));
}

// ── Waffen ──────────────────────────────────────────

/** Keule (`kind` 0, mit Feuersteinzähnen), Steinbeil (1) oder Steinhammer (2); `p` = Griffende, `q` = Kopf. */
export function club(t: UrzeitBuilder, p: V, q: V, kind: 0 | 1 | 2, seed: number) {
  const { b, m } = t, d = q.clone().sub(p).normalize(), [x, z] = t.axes(d), L = p.distanceTo(q);
  if (kind === 0) {
    const neck = p.clone().addScaledVector(d, L * 0.62);
    t.log(p, neck, 0.02, 0.036, { mat: m.wood, tint: peeled(seed), seed, seg: 9, rings: 6, caps: [true, false] });
    t.log(neck, q, 0.036, 0.074, { mat: m.wood, tint: peeled(seed), seed, seg: 12, rings: 6, knots: 2 });
    if (t.hi) for (let i = 0; i < 9; i++) {
      const a = i * 2.2, at = neck.clone().addScaledVector(d, L * (0.09 + (i / 9) * 0.27)), o = x.clone().multiplyScalar(Math.sin(a)).addScaledVector(z, Math.cos(a)), r = 0.044 + (i / 9) * 0.024;
      b.beam(m.stone, at.clone().addScaledVector(o, r), at.addScaledVector(o, r + 0.055), 0.036, 0.018, shade(0x9b9ca4, seed + i, 0.18), { up: d, w1: 0.008, h1: 0.006, bevel: 0 });
    }
  } else {
    t.log(p, q, 0.022, 0.026, { mat: m.wood, tint: peeled(seed), seed, seg: 9, rings: 6, bend: 0.012 });
    const c = q.clone().addScaledVector(d, -0.09), basis = new THREE.Matrix4().makeBasis(z.clone().negate(), d, x).setPosition(c).scale(v3(1.35, 1.35, 1.35));
    b.within(basis, () => {
      const tone = shade(kind === 1 ? 0x8ea49c : 0xb3a796, seed, 0.12);
      if (kind === 1) b.grid(m.stone, range(0, TAU, t.hi ? 14 : 5), t.hi ? range(0, 1, 9) : [0, 0.5, 1], (a, k) => {
        // Beilklinge: hinten rund, nach vorn breit und dünn
        const w = lerp(0.034, 0.088, Math.pow(k, 1.4)) * (k < 0.02 ? 0.3 : 1), th = 0.034 * Math.pow(1 - k * 0.98, 0.6) * (k < 0.02 ? 0.3 : 1);
        return { p: v3(Math.cos(a) * th, Math.sin(a) * w, lerp(-0.1, 0.2, k) + 0.022 * Math.cos(Math.sin(a) * 1.5) * k), uv: [a * 0.05, k * 0.3], c: k > 0.8 ? tone.clone().multiplyScalar(1.25) : tone };
      }, { closed: true });
      else b.blob(m.stone, v3(0, 0, 0), 0.075, 0.07, 0.135, tone, seed, 0.85, 0.02, 14, 9);
    });
    t.lash(c.clone().addScaledVector(z, 0.012), d, 0.03, x, 0.044, z, seed, 4, 0.0095, true);
  }
  t.coil(p.clone().addScaledVector(d, L * 0.17), d, 0.022, 5, 0.013, seed);
}

/** Bogen mit Sehne; Ursprung = Griff, Arme entlang ±Y, Bauch zeigt nach +Z. */
export function bow(t: UrzeitBuilder, L: number, seed: number) {
  const { m, hi } = t, tone = peeled(seed), dark = new THREE.Color(0x8a5630), h = L / 2;
  const limb = (k: number) => v3(0, k * h, 0.06 * L * Math.cos(k * 1.9) - 0.2 * L * k * k + (Math.abs(k) > 0.86 ? (Math.abs(k) - 0.86) * L * 0.35 : 0));
  t.tube(m.wood, range(-1, 1, hi ? 22 : 6).map(limb), (k) => L * (0.0065 + 0.0085 * Math.sqrt(Math.max(0, 1 - Math.pow(k * 2 - 1, 2)))), v3(1, 0, 0), (k) => (Math.abs(k * 2 - 1) > 0.88 ? dark : tone), { sides: hi ? 8 : 3, vScale: 1.1 });
  const s0 = limb(-0.93), s1 = limb(0.93);
  t.tube(m.rope, [s0, s0.clone().lerp(s1, 0.5), s1], hi ? 0.0045 : 0.008, v3(1, 0, 0), new THREE.Color(0xfff0d2), { sides: 3 });
  t.coil(v3(0, 0, 0.06 * L), v3(0, 1, 0), L * 0.0155, 9, 0.0085, seed);
  for (const e of [-0.93, 0.93]) t.coil(limb(e), v3(0, 1, 0), L * 0.009, 3, 0.007, seed + e);
}

/** Pfeil: `tip` = Spitze, `d` = Flugrichtung; steckt meist im Ziel. */
export function arrow(t: UrzeitBuilder, tip: V, d: V, len: number, seed: number, head = false) {
  const { b, m, hi } = t, tail = tip.clone().addScaledVector(d, -len), [x, z] = t.axes(d), vane = [OCHRE, PAINT_WHITE, SUN, TEAL][Math.floor(hash01(seed) * 4)];
  if (!hi) {
    b.beam(m.wood, tip, tail, 0.045, 0.045, new THREE.Color(vane), { bevel: 0, w1: 0.05, h1: 0.05, ends: false });
    return;
  }
  t.tube(m.wood, [tail, tip], 0.0085, x, peeled(seed), { sides: 5, vScale: 1.1 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU, o = x.clone().multiplyScalar(Math.sin(a)).addScaledVector(z, Math.cos(a)), n = o.clone().cross(d);
    const e = [tail.clone().addScaledVector(d, 0.02), tail.clone().addScaledVector(d, len * 0.24), tail.clone().addScaledVector(d, len * 0.2).addScaledVector(o, 0.034), tail.clone().addScaledVector(o, 0.042)];
    for (const k of [0, 1, 2, 0, 2, 3]) b.vertex(m.plant, e[k], n, 0, 0, shade(i ? vane : 0xfff6e6, seed + i, 0.08));
  }
  t.coil(tail.clone().addScaledVector(d, len * 0.27), d, 0.0085, 3, 0.005, seed);
  if (head) b.beam(m.stone, tip.clone().addScaledVector(d, -0.02), tip.clone().addScaledVector(d, 0.06), 0.032, 0.01, shade(0x8d8f98, seed, 0.2), { up: z, w1: 0.002, h1: 0.002, bevel: 0 });
}

/** Köcher aus Fell mit Pfeilen; Ursprung = Boden, lehnt entlang `lean` (Neigung um X). */
export function quiver(t: UrzeitBuilder, at: V, ry: number, h: number, seed: number, lean = -0.16) {
  const { b, m, hi } = t, r = h * 0.15;
  b.within(frame(at, ry, lean), () => {
    b.lathe(m.hide, [[0.001, 0], [r * 0.8, 0.01], [r * 0.95, h * 0.3], [r * 1.05, h * 0.86], [r * 1.18, h], [r * 1.0, h], [r * 0.9, h * 0.85]], hi ? 20 : 6, (a, k) => (k === 3 || k === 4 ? new THREE.Color(OCHRE) : shade(0xd29d66, Math.floor(a * 2) + seed, 0.08)));
    t.coil(v3(0, h * 0.18, 0), v3(0, 1, 0), r * 0.92, 3, 0.011, seed);
    t.coil(v3(0, h * 0.7, 0), v3(0, 1, 0), r * 1.03, 3, 0.011, seed + 1);
    for (let i = 0; i < (hi ? 9 : 3); i++) {
      const a = i * 2.4, k = Math.sqrt(i / 9) * r * 0.75, d = v3(-Math.sin(a) * 0.09, -1, -Math.cos(a) * 0.09).normalize();
      arrow(t, pol(a, k * 0.5, h * 0.5), d, h * (0.82 + hash01(seed + i) * 0.14), seed + i);
    }
  });
}

/** Gestell aus zwei Böcken und Querstange, daran lehnen Speere, Keulen und Beile; Vorderseite +Z. */
export function weaponRack(t: UrzeitBuilder, W: number, seed: number, arms: string) {
  const { m } = t, H = 1.12;
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) t.log(v3(s * W, -0.05, z * 0.36), v3(s * W, H + 0.16, -z * 0.05), 0.04, 0.032, { mat: z > 0 ? m.wood : m.bark, tint: z > 0 ? peeled(seed + s) : bark(seed + s), seed: seed + s * 3 + z, seg: 9, rings: 5 });
    t.lash(v3(s * W, H, 0), v3(0, 1, -0.33), 0.034, v3(0, 1, 0.33), 0.034, v3(1, 0, 0), seed + s, 4, 0.012, true);
  }
  t.log(v3(-W - 0.18, H - 0.02, 0.05), v3(W + 0.18, H - 0.02, 0.05), 0.036, 0.034, { mat: m.wood, tint: peeled(seed + 7), seed: seed + 7, seg: 10, rings: 8, bend: 0.012 });
  t.log(v3(-W - 0.1, 0.3, 0.31), v3(W + 0.1, 0.3, 0.31), 0.03, 0.028, { tint: bark(seed + 8), seed: seed + 8, seg: 9 });
  rackArms(t, W, seed, arms);
}
/** Nur die Waffen eines Gestells; `count` = wie viele der Plätze belegt sind. */
export function rackArms(t: UrzeitBuilder, W: number, seed: number, arms: string, count = arms.length) {
  [...arms].slice(0, count).forEach((k, i) => {
    const x = lerp(-W + 0.14, W - 0.14, arms.length > 1 ? i / (arms.length - 1) : 0.5), s = seed + 20 + i * 5, j = (hash01(s) - 0.5) * 0.08;
    if (k === 's') spear(t, v3(x, 0.01, 0.5), v3(x + j, 1.62 + hash01(s) * 0.2, -0.02), s, i % 2 === 0);
    else club(t, v3(x + j, 1.24, 0.06), v3(x, 0.24, 0.4), k === 'a' ? 1 : k === 'h' ? 2 : 0, s);
  });
}

// ── Ziele ───────────────────────────────────────────

/** Zielscheibe aus gewickeltem Strohseil, bemalt; Ursprung = Mitte, +Z zum Schützen. `hits` = steckende Pfeile. */
export function target(t: UrzeitBuilder, R: number, seed: number, hits: Array<[number, number]> = []) {
  const { b, m, hi } = t, depth = 0.13;
  const tone = (k: number) => (k < 0.24 ? OCHRE : k < 0.48 ? PAINT_WHITE : k < 0.72 ? OCHRE : k < 0.9 ? PAINT_WHITE : STRAW[1]);
  if (hi) {
    const r = 0.034, turns = R / (r * 1.8), n = Math.round(turns * 22), pts = range(0, n, n).map((i) => { const a = (i / 22) * TAU, k = r * 0.5 + (i / n) * (R - r); return v3(Math.sin(a) * k, Math.cos(a) * k, depth / 2 + 0.012 * Math.sin(i * 0.7 + seed)); });
    t.tube(m.straw, pts, r * 1.12, v3(0, 0, 1), (k) => shade(tone(k), Math.floor(k * n) + seed, 0.09), { sides: 6, vScale: 1.4 });
    // Heftnähte über den Windungen
    for (let j = 0; j < 9; j++) { const a = (j / 9) * TAU + 0.2; for (let k = 0.2; k < 0.98; k += 0.115) { const p = pol(0, 0, 0).set(Math.sin(a) * R * k, Math.cos(a) * R * k, depth / 2 + r * 1.25); t.tube(m.rope, [p, p.clone().add(v3(Math.sin(a + 0.35) * 0.06, Math.cos(a + 0.35) * 0.06, 0.002))], 0.007, v3(0, 0, 1), shade(ROPE, j + k * 9)); } }
  } else b.grid(m.straw, range(0, TAU, 10), crisp([0.001, 1], [0.24, 0.48, 0.72, 0.9]), (a, k) => ({ p: v3(Math.sin(a) * k * R, Math.cos(a) * k * R, depth / 2 + 0.03), uv: [k, a], c: new THREE.Color(tone(k)) }), { closed: true, flip: true });
  b.grid(m.straw, range(0, TAU, hi ? 30 : 8), [0, 1, 2], (a, k) => { const r = k === 2 ? 0.001 : R; return { p: v3(Math.sin(a) * r, Math.cos(a) * r, k ? -depth / 2 : depth / 2), uv: [a * 2, k * 0.3], c: shade(STRAW[3], Math.floor(a * 4), 0.08) }; }, { closed: true });
  hits.forEach(([x, y], i) => arrow(t, v3(x * R, y * R, 0.02), v3((hash01(seed + i) - 0.5) * 0.24, -0.1 - hash01(seed + i + 3) * 0.14, -1).normalize(), 0.62, seed + i * 7));
}

/** Zielscheibe auf Dreibein, +Z zum Schützen. */
export function standingTarget(t: UrzeitBuilder, R: number, y: number, seed: number, hits: Array<[number, number]>) {
  const { b, m } = t;
  const top = v3(0, y + R + 0.22, -0.1);
  for (const s of [-1, 1]) t.log(v3(s * R * 0.95, -0.05, 0.1), top.clone().add(v3(-s * R * 0.19, top.y * 0.2, -0.04)), 0.044, 0.034, { mat: m.wood, tint: peeled(seed + s), seed: seed + s, seg: 10, rings: 6, knots: 1 });
  t.log(v3(0, -0.05, -0.85), top.clone().add(v3(0, top.y * 0.2, 0.13)), 0.04, 0.03, { tint: bark(seed + 3), seed: seed + 3, seg: 9, rings: 6 });
  t.coil(top.clone().add(v3(0, -0.02, 0)), v3(0, 1, 0), 0.085, 5, 0.018, seed);
  t.log(v3(-R * 0.98, y - R * 0.72, 0.09), v3(R * 0.98, y - R * 0.72, 0.09), 0.034, 0.032, { mat: m.wood, tint: peeled(seed + 5), seed: seed + 5, seg: 9 });
  b.within(frame(v3(0, y, 0.12), 0, -0.09), () => target(t, R, seed, hits));
}

/** Strohpuppe zum Üben: Pfahl, Querholz mit Schild und Keule, Bauch aus gebundenem Stroh, Kopf mit Kriegsbemalung. Blick nach +Z. */
export function strawMan(t: UrzeitBuilder, seed: number, o: { style: number; hits?: number; horns?: boolean }) {
  const { b, m, hi } = t;
  t.log(v3(0, -0.05, 0), v3(0, 1.62, 0), 0.07, 0.055, { tint: bark(seed), seed, seg: 11, rings: 6, ground: true });
  t.log(v3(-0.66, 1.26, 0.02), v3(0.66, 1.3, 0.02), 0.042, 0.038, { mat: m.wood, tint: peeled(seed + 1), seed: seed + 1, seg: 9 });
  const bundle = (prof: Array<[number, number]>, sz: number, seg: number, s: number) => b.grid(m.straw, range(0, TAU, hi ? seg : 7), prof.map((_, i) => i), (a, k) => {
    const [r, y] = prof[k], w = hi ? 1 + 0.035 * Math.sin(a * 11 + s) + 0.03 * Math.sin(a * 5 + k) : 1;
    return { p: v3(Math.sin(a) * r * w, y, Math.cos(a) * r * w * sz), uv: [a * 0.6, y * 1.6], c: shade(STRAW[(k + s) % 3], Math.floor(a * 3) + s, 0.07) };
  }, { closed: true });
  bundle([[0.2, 0.5], [0.29, 0.56], [0.27, 0.72], [0.225, 0.86], [0.29, 1.02], [0.32, 1.2], [0.24, 1.36], [0.1, 1.42]], 0.78, 26, seed);
  bundle([[0.001, 1.42], [0.11, 1.44], [0.165, 1.54], [0.17, 1.66], [0.12, 1.78], [0.001, 1.82]], 0.95, 18, seed + 2);
  for (const s of [-1, 1]) t.tube(m.straw, range(0, 1, hi ? 6 : 1).map((k) => v3(s * lerp(0.2, 0.6, k), 1.27, 0.02)), (k) => 0.1 - k * 0.03, v3(0, 1, 0), shade(STRAW[0], seed + s), { sides: hi ? 9 : 5, vScale: 1.2 });
  for (const [y, r] of [[0.86, 0.225], [1.4, 0.12], [0.62, 0.285]] as const) if (hi) b.within(new THREE.Matrix4().makeScale(1, 1, 0.8), () => t.coil(v3(0, y, 0), v3(0, 1, 0), r * 1.0, 3, 0.017, seed + y));
  if (hi) {
    for (const s of [-1, 1]) t.coil(v3(s * 0.5, 1.27, 0.02), v3(1, 0, 0), 0.075, 4, 0.013, seed + s);
    // Halme stehen an Kragen, Saum und Armen ab
    for (let i = 0; i < 340; i++) {
      const a = hash01(i + seed) * TAU, k = i % 3, d = v3(Math.sin(a) * 0.45, k === 2 ? 0.8 : -1, Math.cos(a) * 0.4).normalize(), p = k === 0 ? v3(Math.sin(a) * 0.2, 0.55, Math.cos(a) * 0.16) : k === 1 ? v3(Math.sin(a) * 0.14, 1.41, Math.cos(a) * 0.11) : v3(Math.sin(a) * 0.05, 1.78, Math.cos(a) * 0.05);
      t.blade(m.straw, p, d, (k === 0 ? 0.24 : 0.13) + hash01(i) * 0.08, 0.014, v3(Math.sin(a), 0.2, Math.cos(a)), shade(STRAW[i % 4], i, 0.12), 0.8, 1.1);
    }
    for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, d = v3(s, (hash01(i) - 0.5) * 0.7, (hash01(i + 4) - 0.5) * 0.7).normalize(); t.blade(m.straw, v3(s * 0.58, 1.27, 0.02), d, 0.13 + hash01(i + 2) * 0.05, 0.014, v3(0, 0.4, 1), shade(STRAW[i % 4], i, 0.12)); }
    // Gesicht: weißer Balken, dunkle Augen, rote Streifen; roter Kreis auf dem Bauch
    const face = (x: number, y: number) => v3(x, y, 0.162 * Math.sqrt(Math.max(0.05, 1 - Math.pow(x / 0.175, 2))) * Math.sqrt(Math.max(0.1, 1 - Math.pow((y - 1.62) / 0.24, 2))) + 0.012);
    for (const s of [-1, 1]) {
      b.blob(m.stone, face(s * 0.06, 1.65), 0.03, 0.024, 0.014, new THREE.Color(0x2e211a), 1, 1, 0, 10, 6);
      for (const k of [0, 1]) stroke(t, range(0, 1, 4).map((q) => face(s * (0.04 + q * 0.09), 1.585 - k * 0.04 - q * 0.02)), () => v3(0, 0, 1), 0.02, k ? PAINT_WHITE : OCHRE);
    }
    const belly = (x: number, y: number) => v3(x, 1.12 + y, 0.245 * Math.sqrt(Math.max(0.1, 1 - Math.pow(x / 0.32, 2))) + 0.016);
    stroke(t, range(0, TAU, 22).map((a) => belly(Math.sin(a) * 0.14, Math.cos(a) * 0.14)), () => v3(0, 0, 1), 0.035, OCHRE);
    b.blob(m.stone, belly(0, 0), 0.04, 0.04, 0.012, new THREE.Color(OCHRE), 1, 1, 0, 12, 6);
  } else b.blob(m.wood, v3(0, 1.12, 0.2), 0.14, 0.14, 0.08, new THREE.Color(OCHRE), 1);
  if (o.horns) b.within(frame(v3(0, 1.74, 0.02)), () => antlers(t, 0.36));
  b.within(frame(v3(-0.5, 1.12, 0.14), -0.12), () => shield(t, 0.31, o.style, seed + 5, false));
  club(t, v3(0.56, 1.12, 0.1), v3(0.62, 1.82, 0.2), 0, seed + 6);
  for (let i = 0; i < (o.hits ?? 0); i++) arrow(t, v3((hash01(seed + i) - 0.5) * 0.26, 0.95 + hash01(seed + i + 5) * 0.32, 0.14), v3((hash01(i) - 0.5) * 0.3, -0.2, -1).normalize(), 0.6, seed + i);
  if (hi) for (let i = 0; i < 5; i++) t.pebble(pol(i * 1.3, 0.13, 0.04), 0.085, 0.06, 0.07, seed + i);
}

// ── Banner, Zäune, Trophäen ─────────────────────────

export interface BannerStyle { ground: number; motif: keyof typeof MOTIFS; ink: number; trim: number }
/** Kriegsbanner aus Leder an einem Querholz; Ursprung = Mitte des Querholzes, hängt nach -Y, beide Seiten bemalt. */
export function banner(t: UrzeitBuilder, w: number, h: number, st: BannerStyle, seed: number) {
  const { b, m, hi } = t, at = (q: number, k: number, lift = 0) => v3(q * w * 0.5 * (1 - 0.06 * Math.sin(k * 3)), -0.05 - k * h * (1 + 0.1 * (1 - Math.abs(q)) * k), 0.035 * Math.sin(q * 4 + seed) * k + 0.05 * Math.sin(k * 4) + lift);
  const tone = (q: number, k: number) => new THREE.Color(k < 0.07 ? st.trim : k < 0.12 ? PAINT_WHITE : k > 0.86 ? st.trim : k > 0.81 ? PAINT_WHITE : st.ground).multiplyScalar(hi ? 0.9 + 0.16 * soft(q * 3 + seed, k * 5, 205) : 1);
  for (const flip of hi ? [false] : [false, true]) b.grid(m.hide, range(-1, 1, hi ? 14 : 2), crisp(range(1, 0, hi ? 16 : 1).reverse(), [0.07, 0.12, 0.81, 0.86]).reverse(), (q, k) => ({ p: at(q, k), uv: [q * w, k * h], c: tone(q, k) }), { flip });
  t.log(v3(-w * 0.62, 0, 0), v3(w * 0.62, 0, 0), 0.028, 0.025, { mat: m.wood, tint: peeled(seed), seed, seg: 9, rings: 5 });
  if (!hi) return;
  for (const f of [-1, 1]) paint(t, st.motif, w * 0.86, (x, y) => at((x / w) * 2, 0.47 - y / h, f * 0.008), () => v3(0, 0, f), st.ink);
  for (let i = 0; i < 9; i++) { const q = -0.94 + (i / 8) * 1.88, p = at(q, 0); t.tube(m.rope, [p.clone().add(v3(0, -0.03, 0.014)), p.clone().add(v3(0.01, 0.05, 0.034)), p.clone().add(v3(0.02, 0.05, -0.034)), p.clone().add(v3(0.01, -0.03, -0.014))], 0.008, v3(1, 0, 0), shade(ROPE, i), { sides: 3 }); }
  for (let i = 0; i < 13; i++) {
    const p = at(-0.96 + (i / 12) * 1.92, 0.995);
    if (i % 3 === 1) feather(t, p, v3(0, -1, 0.05).normalize(), 0.2, v3(0, 0, 1), i % 2 ? 0xfaf2e2 : SUN);
    else t.blade(m.hide, p, v3((hash01(i) - 0.5) * 0.2, -1, 0).normalize(), 0.17 + hash01(i + 3) * 0.08, 0.035, v3(0, 0, 1), new THREE.Color(st.trim), 0.9, 1);
  }
}

/** Dicht gesetzte, angespitzte Pfähle entlang `path(0…1)`, mit zwei gebundenen Querhölzern auf der Innenseite `inside`; `coils` = Seil nur um die Querhölzer (kurze Zäune). */
export function stakes(t: UrzeitBuilder, path: (k: number) => V, inside: (k: number) => V, n: number, height: (k: number) => number, r: number, seed: number, coils = false) {
  const { m, hi } = t, N = hi ? n : Math.ceil(n / 2), fat = hi ? 1 : 1.75;
  for (let i = 0; i < N; i++) {
    const k = (i + 0.5) / N, p = path(k), s = seed + i * 3, h = height(k) * (hi ? 0.93 + hash01(s) * 0.14 : 1), lean = inside(k).multiplyScalar(-0.05 * h), plain = hash01(s + 1) > 0.45, rr = r * (0.88 + hash01(s + 2) * 0.24);
    t.log(p.clone().add(v3(0, -0.04, 0)), p.clone().add(lean).add(v3(0, h, 0)), rr * fat, rr * 0.86 * fat, { mat: plain ? m.wood : m.bark, tint: plain ? peeled(s) : bark(s), seed: s, seg: 7, rings: 2, bend: 0.012, point: r * 3.2, ground: true, knots: hash01(s + 5) > 0.75 ? 1 : 0 });
  }
  const S = hi ? Math.round(n / 12) : Math.round(n / 18);
  for (const f of [0.32, 0.68]) for (let i = 0; i < S; i++) {
    const at = (k: number) => path(k).addScaledVector(inside(k), r * 1.75 - 0.05 * height(k) * f).setY(height(k) * f), a = at(i / S), c = at((i + 1) / S), d = c.clone().sub(a).normalize();
    t.log(a.addScaledVector(d, -0.1), c.addScaledVector(d, 0.1), 0.042, 0.038, { mat: i % 2 ? m.wood : m.bark, tint: i % 2 ? peeled(seed + i) : bark(seed + i), seed: seed + i + f * 90, seg: 8, rings: 4 });
    if (hi && coils) for (const q of [0.08, 0.5, 0.92]) t.coil(a.clone().lerp(c, q), d, 0.046, 4, 0.016, seed + i + q);
    else if (hi) for (const q of [0.02]) { const k = (i + q) / S, pp = path(k).addScaledVector(inside(k), r * 0.95 - 0.05 * height(k) * f).setY(height(k) * f); t.square(pp, v3(0, 1, 0), r, d, 0.044, inside(k), seed + i, 2, 0.022); }
  }
}

/** Trophäenpfahl: bemalter Stamm mit Auerochsenschädel, Schilden und Federn; Blick nach +Z. */
export function trophyPole(t: UrzeitBuilder, H: number, seed: number, styles: [number, number]) {
  const { b, m, hi } = t, ochre = new THREE.Color(OCHRE), white = new THREE.Color(PAINT_WHITE);
  t.log(v3(0, -0.05, 0), v3(0, H, 0), 0.12, 0.085, {
    mat: m.wood, tint: peeled(seed), seed, seg: 16, rings: 14, bend: 0.015, ground: true, point: 0.3, knots: 2, stops: hi ? [0.5, 0.51, 0.66, 0.67, 0.82, 0.83] : [],
    paint: (y) => (y > 0.505 && y < 0.665 ? ochre : y > 0.665 && y < 0.825 ? white : null),
  });
  b.within(frame(v3(0, H - 0.42, 0.15), 0, 0.1), () => skull(t, 1.35));
  t.coil(v3(0, H - 0.46, 0), v3(0, 1, 0), 0.095, 5, 0.018, seed);
  t.log(v3(-0.6, H - 1.12, 0.12), v3(0.6, H - 1.08, 0.12), 0.036, 0.034, { tint: bark(seed + 2), seed: seed + 2, seg: 9 });
  t.square(v3(0, H - 1.1, 0.1), v3(0, 1, 0), 0.1, v3(1, 0, 0), 0.036, v3(0, 0, 1), seed + 3, 4, 0.016);
  for (const [i, s] of [-1, 1].entries()) b.within(frame(v3(s * 0.42, H - 1.42, 0.17), s * 0.16), () => shield(t, 0.33, styles[i], seed + 9 + i));
  if (hi) for (let i = 0; i < 9; i++) t.pebble(pol((i / 9) * TAU, 0.2, 0.05), 0.12, 0.09, 0.1, seed + i);
  else t.pebble(v3(0, 0.05, 0), 0.28, 0.12, 0.28, seed);
}

/** Drei zusammengestellte Speere mit angelehntem Schild; Blick nach +Z. */
export function spearStack(t: UrzeitBuilder, seed: number, style: number) {
  const top = v3(0, 1.32, 0);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.6, f = pol(a, 0.46, 0.0), d = top.clone().sub(f).normalize(), side = v3(d.z, 0, -d.x).multiplyScalar(0.03); spear(t, f.add(side), top.clone().add(side).addScaledVector(d, 0.4 + hash01(seed + i) * 0.1), seed + i, i % 2 === 0); }
  t.coil(top, v3(0, 1, 0), 0.055, 5, 0.013, seed);
  t.b.within(frame(v3(0, 0.42, 0.44), 0, -0.3), () => shield(t, 0.4, style, seed + 8));
}

/** Fackel auf einem Pfahl; Ursprung = Boden. Rückgabe = Punkt der Flamme (Effekt über `addTorchFlames`). */
export const TORCH_H = 1.62;
export function torch(t: UrzeitBuilder, at: V, seed: number) {
  const { b, m, hi } = t;
  b.within(frame(at), () => {
    t.log(v3(0, -0.05, 0), v3(0, TORCH_H - 0.16, 0), 0.05, 0.04, { mat: m.wood, tint: peeled(seed), seed, seg: 10, rings: 6, ground: true, knots: 1 });
    t.log(v3(0, TORCH_H - 0.24, 0), v3(0, TORCH_H, 0), 0.055, 0.07, { tint: new THREE.Color(0x7a5a44), seed: seed + 1, seg: 10 });
    t.coil(v3(0, TORCH_H - 0.1, 0), v3(0, 1, 0), 0.066, 6, 0.018, seed);
    if (hi) for (let i = 0; i < 5; i++) t.pebble(pol(i * 1.3, 0.09, 0.04), 0.08, 0.06, 0.07, seed + i);
  });
}
/** Hängt an jede Fackel eine Flamme mit Namen `flamme<i>` (nur Nahfassung). */
export function torchFlames(g: THREE.Group, m: UrzeitMaterials, at: V[]) {
  at.forEach((p, i) => { const f = buildFlame(m); f.name = `flamme${i}`; f.position.copy(p).setY(p.y + TORCH_H + 0.01); f.scale.setScalar(1.35); g.add(f); });
}
export function flicker(f: THREE.Object3D, t: number, i: number) {
  const q = t + i * 1.7;
  f.scale.set(1.35 + 0.1 * Math.sin(q * 13), 1.35 + 0.18 * Math.sin(q * 9.1) + 0.1 * Math.sin(q * 17.3), 1.35 + 0.1 * Math.cos(q * 11));
  f.rotation.set(0.1 * Math.sin(q * 5.1), q * 0.9, 0.1 * Math.sin(q * 6.3));
}

/** Fell flach auf dem Boden (Schlafplatz, Sitzplatz). */
export function pelt(t: UrzeitBuilder, at: V, ry: number, w: number, h: number, tones: [number, number, number], seed: number, hairs = 1400) {
  t.b.within(frame(at, ry, -Math.PI / 2), () => hide(t, w, h, tones, seed, { hairs, ties: false }));
}

/** Mammutstoßzähne als Torbogen: Fußpunkte bei x = ±`w`, Scheitel auf Höhe `h`, oben um `lean` nach hinten geneigt. */
export function tuskArch(t: UrzeitBuilder, w: number, h: number, lean: number, seed: number) {
  const { m, hi } = t, ivory = new THREE.Color(0xf7e9cb), old = new THREE.Color(0xc79f6c), R = 0.13, rad = (k: number) => R * Math.pow(1 - k * 0.94, 0.62);
  for (const s of [-1, 1]) {
    const p = (k: number) => v3(s * w * (1 + 0.37 * Math.sin(k * 2.5) - 1.28 * Math.pow(k, 2.6)), h * Math.sin(k * 1.5) - 0.05, -lean * k * k + (s > 0 ? 0.06 : 0) * k);
    t.tube(m.stone, range(0, 1, hi ? 26 : 6).map(p), rad, v3(0, 0, 1), (k) => old.clone().lerp(ivory, THREE.MathUtils.smoothstep(k, 0.02, 0.3)).multiplyScalar(1 - 0.08 * hash01(Math.round(k * 40))), { sides: hi ? 16 : 5, vScale: 0.8 });
    if (hi) {
      for (const [k, c] of [[0.22, OCHRE], [0.26, EARTH], [0.3, OCHRE], [0.5, OCHRE], [0.54, EARTH]] as const) {
        const c0 = p(k), e = p(k + 0.01).sub(c0).normalize(), [x, z] = t.axes(e, v3(0, 0, 1));
        stroke(t, range(0, TAU, 18).map((q) => c0.clone().addScaledVector(x, Math.sin(q) * (rad(k) + 0.005)).addScaledVector(z, Math.cos(q) * (rad(k) + 0.005))), (q) => q.clone().sub(c0).normalize(), 0.045, c);
      }
      t.coil(p(0.74), p(0.76).sub(p(0.72)), rad(0.74), 5, 0.015, seed + s);
    }
    for (let i = 0; i < (hi ? 7 : 2); i++) t.pebble(v3(s * w + Math.sin(i * 0.95) * 0.24, 0.07, Math.cos(i * 0.95) * 0.2), 0.15 + hash01(i) * 0.05, 0.11, 0.13, seed + i + s);
  }
  t.coil(v3(0, h * 0.985, -lean * 0.86), v3(1, 0, 0), 0.085, 8, 0.018, seed + 5);
}

/** Übungstier aus gebundenem Stroh, Kopf nach +X, bemaltes Ziel auf der Flanke +Z; `hits` steckende Pfeile. */
export function strawBeast(t: UrzeitBuilder, kind: 'mammoth' | 'deer', seed: number, hits: number, /** Standbild in dieser Farbe: ohne Bindungen und Ziel. */ statue?: number) {
  const { b, m, hi } = t, big = kind === 'mammoth', hay = (i: number) => statue ?? STRAW[i % 4], c = (i: number) => shade(statue ?? STRAW[i % 3], seed + i, 0.06), side = v3(0, 0, 1);
  const H = big ? 1.02 : 0.98, R = big ? 0.46 : 0.23, L = big ? 0.86 : 0.62;
  const back = (k: number) => v3(lerp(-L, L * 0.86, k), H + (big ? 0.1 * Math.sin(k * 5 - 0.6) : 0.03 * Math.cos(k * 6)), 0);
  const girth = (k: number) => R * Math.pow(Math.sin(Math.PI * clamp(k * 0.86 + 0.1, 0.02, 0.98)), 0.55) * (k < 0.01 || k > 0.99 ? 0.12 : 1);
  t.tube(m.straw, [0, 0.004, ...range(0.06, 0.94, hi ? 12 : 3), 0.996, 1].map(back), (k) => girth(k), side, (k) => c(Math.floor(k * 9)), { sides: hi ? 22 : 7, vScale: 1.3, uScale: big ? 4 : 2 });
  const bind = (at: V, d: V, r: number, n = 3) => statue !== undefined || t.coil(at, d, r, n, 0.018, seed + r * 50);
  for (const k of [0.16, 0.35, 0.73, 0.88]) bind(back(k), back(k + 0.02).sub(back(k - 0.02)), girth(k) * 1.015, 2);
  // Beine: Strohbündel um Pfähle
  for (const x of [-0.62, 0.56]) for (const s of [-1, 1]) {
    const p = v3(x * L, H - R * 0.4, s * R * 0.55), q = v3(x * L * 1.04, big ? 0.06 : 0.02, s * R * 0.62), r = big ? 0.15 : 0.055;
    t.tube(m.straw, [p, p.clone().lerp(q, 0.5), q, q.clone().add(v3(0, -0.03, 0))], (k) => (k > 0.99 ? 0.01 : r * (1 - 0.18 * Math.sin(k * 3))), side, c(seed + Math.round(x * 9) + s + 9), { sides: hi ? 12 : 5, vScale: 1.3 });
    for (const k of [0.45, 0.85]) bind(p.clone().lerp(q, k), v3(0, 1, 0), r * 0.88, 2);
  }
  const bone = new THREE.Color(0xf7e9cb), eye = new THREE.Color(0x2e211a);
  if (big) {
    const h = v3(L * 1.02, H + 0.3, 0);
    b.blob(m.straw, h, 0.34, 0.38, 0.31, c(1), seed, 0.95, 0.02, 18, 12);
    b.blob(m.straw, h.clone().add(v3(-0.04, 0.32, 0)), 0.2, 0.17, 0.18, c(2), seed + 1, 1, 0.02, 14, 9);
    t.tube(m.straw, range(0, 1, hi ? 12 : 4).map((k) => h.clone().add(v3(0.26 + 0.2 * Math.sin(k * 2.4), -0.02 - 0.92 * k, 0))), (k) => 0.14 - 0.085 * k, side, (k) => c(Math.floor(k * 8)), { sides: hi ? 12 : 5, vScale: 1.3 });
    for (const k of [0.3, 0.55, 0.8]) bind(h.clone().add(v3(0.26 + 0.2 * Math.sin(k * 2.4), -0.02 - 0.92 * k, 0)), v3(0, 1, 0), 0.145 - 0.085 * k, 2);
    for (const s of [-1, 1]) {
      t.tube(m.stone, range(0, 1, hi ? 14 : 4).map((k) => h.clone().add(v3(0.16 + 0.62 * Math.sin(k * 1.9), -0.2 - 0.42 * Math.sin(k * 2.2) + 0.5 * k * k, s * (0.15 + 0.16 * Math.sin(k * 2.6))))), (k) => 0.058 * Math.pow(1 - k * 0.94, 0.6), side, bone, { sides: hi ? 11 : 4, vScale: 1 });
      b.within(frame(h.clone().add(v3(-0.1, 0.06, s * 0.3)), s > 0 ? -0.5 : Math.PI + 0.5, 0.25), () => b.grid(m.hide, range(0, TAU, hi ? 18 : 7), [0.001, 0.6, 1], (a, k) => ({ p: v3(Math.sin(a) * 0.19 * k, Math.cos(a) * 0.23 * k - 0.05, 0.03 * k), uv: [k, a], c: new THREE.Color(k > 0.9 ? 0xb87b46 : 0xe0ab74) }), { closed: true, flip: true }));
      b.blob(m.stone, h.clone().add(v3(0.24, 0.08, s * 0.225)), 0.035, 0.04, 0.03, eye, 1, 1, 0, 10, 7);
    }
    if (hi) for (let i = 0; i < 620; i++) {
      // zottiger Behang am Bauch und Schopf
      const s = i % 2 ? 1 : -1, k = hash01(i + seed), p = back(k), g = girth(k), top = i % 9 === 0;
      t.blade(m.straw, top ? h.clone().add(v3(-0.04 + (hash01(i) - 0.5) * 0.2, 0.44, (hash01(i + 4) - 0.5) * 0.2)) : p.add(v3(0, -g * 0.55, s * g * 0.84)), v3((hash01(i + 1) - 0.5) * 0.4, top ? 0.8 : -1, s * (top ? 0.4 : 0.12)).normalize(), top ? 0.17 : 0.2 + hash01(i + 2) * 0.17, 0.02, v3(0, 0.1, s), shade(hay(i), i, 0.14), 0.95, 0.85);
    }
  } else {
    const n0 = back(0.93), h = v3(L * 1.32, H + 0.58, 0);
    t.tube(m.straw, range(0, 1, hi ? 6 : 2).map((k) => n0.clone().lerp(h, k).add(v3(0.05 * Math.sin(k * 3), 0, 0))), (k) => 0.15 - 0.065 * k, side, c(1), { sides: hi ? 13 : 5, vScale: 1.3 });
    for (const k of [0.35, 0.7]) bind(n0.clone().lerp(h, k).add(v3(0.04, 0, 0)), h.clone().sub(n0), 0.15 - 0.065 * k, 3);
    t.tube(m.straw, range(0, 1, hi ? 7 : 2).map((k) => h.clone().add(v3(-0.09 + 0.4 * k, 0.04 - 0.12 * k, 0))), (k) => 0.1 * Math.pow(Math.sin(Math.PI * clamp(k * 0.8 + 0.12, 0, 1)), 0.6) * (k > 0.98 ? 0.4 : 1), side, c(2), { sides: hi ? 13 : 5, vScale: 1.3 });
    b.blob(m.stone, h.clone().add(v3(0.315, -0.085, 0)), 0.035, 0.03, 0.035, eye, 1, 1, 0, 9, 6);
    for (const s of [-1, 1]) { b.blob(m.stone, h.clone().add(v3(0.08, 0.035, s * 0.085)), 0.02, 0.022, 0.016, eye, 1, 1, 0, 8, 5); t.blade(m.hide, h.clone().add(v3(-0.05, 0.08, s * 0.07)), v3(-0.35, 0.5, s).normalize(), 0.17, 0.075, v3(1, 0.3, 0), new THREE.Color(0xd9a066), 1, 1); }
    b.within(frame(h.clone().add(v3(-0.03, 0.09, 0)), Math.PI / 2), () => antlers(t, 0.62));
    if (hi) for (let i = 0; i < 60; i++) t.blade(m.straw, back(0.01).add(v3(0, 0.05, 0)), v3(-1, 0.2 - hash01(i) * 0.9, (hash01(i + 3) - 0.5) * 0.7).normalize(), 0.16 + hash01(i + 5) * 0.06, 0.016, v3(0, 0.6, 0.6), shade(hay(i), i, 0.12), 0.9, 1.1);
  }
  if (statue !== undefined) return;
  // Ziel auf der Flanke
  const spot = (x: number, y: number) => { const k = (x + L) / (L * 1.86), g = girth(k), c0 = back(k).y, yy = back(0.53).y + y; return v3(x, yy, Math.sqrt(Math.max(0.002, g * g - (yy - c0) ** 2)) + 0.014); };
  if (hi) for (const [r, col] of [[R * 0.62, OCHRE], [R * 0.36, PAINT_WHITE]] as const) stroke(t, range(0, TAU, 26).map((a) => spot(Math.sin(a) * r, Math.cos(a) * r)), (p) => v3(0, (p.y - H) / R, 1).normalize(), R * 0.17, col);
  b.blob(hi ? m.stone : m.wood, spot(0, 0), R * (hi ? 0.13 : 0.4), R * (hi ? 0.13 : 0.4), 0.02, new THREE.Color(OCHRE), 1, 1, 0, 12, 6);
  for (let i = 0; i < hits; i++) { const p = spot((hash01(seed + i * 3) - 0.5) * L * 1.1, (hash01(seed + i * 3 + 1) - 0.4) * R * 0.9); arrow(t, p.add(v3(0, 0, -0.1)), v3((hash01(seed + i) - 0.5) * 0.5, -0.22, -1).normalize(), 0.62, seed + i); }
}
