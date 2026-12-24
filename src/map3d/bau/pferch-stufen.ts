// Pferch, Ausbaustufen 2–5 (r_pen). Immer dasselbe Bild: rundum die Mauer mit dem Tor vorn, hinten in der Mitte die Heuscheune, rechts der lange Stall mit Boxen, links der Kletterberg
// der Ziegen mit Wendelrampe, dazwischen überdachte Raufen, vorn links die Tränke, vorn rechts die Heuhaufen. Die Ziegen selbst kommen mit Phase 6.8.
// Geschlossene Abläufe: Der Futterwagen fährt voll Heu aus der Scheune, steht als Raufe im Pferch und wird langsam leer, dann fährt er heim und wird hinter geschlossenem Tor neu beladen.
// In der Tränke läuft das Quellwasser von Becken zu Becken tiefer und versickert am Rand. Mit jeder Stufe wachsen Fläche, Berg, Stall, Raufen und Heu: 2 Bronzezeit, 3 Marmor, 4 Bruchstein, 5 Renaissance. Meter, Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { spout } from './antikhof';
import * as B from './bronze';
import { cycle, poolMaterial, sheet, stream, track, waterMaterial } from './fliessen';
import { FLOOR, house, light, lightFire, pier, way, type House } from './haus-stufen';
import { hash01 } from './kit';
import { stoneOf } from './krieger-stufen';
import { arcStones } from './kultur';
import { haystack, hayRack, litter } from './landbau';
import { bucket, HAY, hayBundle, stoneTrough } from './landgut';
import { cartPose, paintOf, ringWall, shuttleHouse, shuttleParts, style, type Shuttle } from './land-stufen';
import { leafTree } from './natur';
import { BLUE as REN_BLUE, hipRoof } from './renaissance';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, pick, pol, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, hide, yard } from './urzeit';
import { gateLeaf } from './weide';

const { lerp, smoothstep } = THREE.MathUtils;

/** Halbmesser je Stufe; der Platz auf der Karte wächst mit (`grow` in `src/data/map.ts`). */
const RADIUS = [0, 0, 11.55, 12.2, 12.85, 13.5];
interface Place { x: number; z: number; ry: number; o: House }
const STABLE: Place[] = [
  { x: 6.5, z: -4.9, ry: -0.62, o: { w: 6.4, d: 3.6, H: 3.4, up: 1.9, bays: 4, porch: 2.5, seed: 11100, blind: true } },
  { x: 6.8, z: -5.2, ry: -0.62, o: { w: 7.4, d: 3.9, H: 4.4, rise: 1.1, bays: 5, porch: 2.7, seed: 11200, blind: true } },
  { x: 7.1, z: -5.4, ry: -0.62, o: { w: 8.2, d: 4.2, H: 3.4, up: 2.4, bays: 5, porch: 2.9, seed: 11300, blind: true } },
  { x: 7.4, z: -5.7, ry: -0.62, o: { w: 9.0, d: 4.5, H: 3.4, up: 2.8, bays: 5, porch: 3.1, seed: 11400, blind: true } },
];
/** Heuscheune mit dem Futterwagen; er steht draußen zwischen den Raufen. */
const barn = (T: number): Shuttle => {
  const n = style(T), R = RADIUS[T], d = 3.7 + T * 0.15, z = -Math.sqrt(R * R - 9) + d / 2 + 0.55, run = -0.45 - z;
  return { n, at: v3(0, 0, z), ry: 0, o: { w: 3.6, d, H: [3.95, 4.0, 3.4, 3.3][T - 2], bays: 1, up: [1.5, 0, 1.7, 2.1][T - 2] || undefined, seed: 11500 + T * 40 }, T: 74, stops: [[3, 0.1], [12, run], [54, run], [63, 0.1]], gate: [[0.4, 2.8, 8.4, 10.8], [51, 53.6, 63.2, 66]], load: (k) => cradle(k, n) };
};
/** Heu auf dem Wagen, 0…1: wird draußen gefressen, hinter dem Tor neu geladen. */
const hayAt = (t: number) => track(cycle(t, 74), [[13, 1], [52, 0.16], [66.5, 0.16], [72, 1]]);
const MOUNT = (T: number) => ({ at: v3(-0.59 * RADIUS[T], 0, -1.9), r: 1.95 + T * 0.13, h: [1.2, 1.35, 1.5, 1.65][T - 2], top: [2.0, 2.5, 3.0, 3.5][T - 2] });
const TREE = (T: number) => v3(-0.41 * RADIUS[T], 0, -0.62 * RADIUS[T]), PIERS = (T: number) => [-1, 1].map((s) => v3(s * 1.75, 0, RADIUS[T] - 0.72)), LAMPS = (T: number) => [-1, 1].map((s) => v3(s * 1.55, 0, RADIUS[T] - 4.3));
const RACKS = (T: number) => [[-1, -2.3], [1, 1.5], [1, -2.4], [-1, 1.6]].slice(0, T).map(([s, z]) => v3(s * (s > 0 && z < -2 ? 2.7 : 2.85), 0, z));

// ── Futter ──────────────────────────────────────────

/** Aufsatz des Futterwagens: schräge Sprossenwände, durch die die Ziegen das Heu ziehen. */
function cradle({ b, x, far }: Kits, n: number) {
  for (const s of [-1, 1]) {
    for (const y of [0.05, 0.86]) b.beam(x.m.wood, v3(s * (0.3 + y * 0.3), y, -0.92), v3(s * (0.3 + y * 0.3), y, 0.92), 0.06, 0.07, paintOf(n, s), { bevel: far ? 0 : 0.15 });
    const m = far ? 4 : 11; for (let i = 0; i <= m; i++) b.beam(x.m.wood, v3(s * 0.31, 0.05, lerp(-0.88, 0.88, i / m)), v3(s * 0.56, 0.86, lerp(-0.88, 0.88, i / m)), 0.032, 0.032, shade(0xdab583, i, 0.1), { bevel: 0 });
  }
  for (const z of [-0.92, 0.92]) for (const s of [-1, 1]) b.beam(x.m.wood, v3(s * 0.3, 0.02, z), v3(s * 0.6, 1.0, z), 0.07, 0.07, paintOf(n, z), { bevel: far ? 0 : 0.15 });
}
/** Lockeres Heu im Aufsatz, Ursprung = Boden; die Höhe wird im Ablauf gestaucht. */
function fodder({ t }: Kits) {
  const { b, m, hi } = t, half = (y: number) => 0.26 + Math.min(y, 0.86) * 0.29;
  b.grid(m.straw, range(0, TAU, hi ? 30 : 10), hi ? [0, 0.3, 0.6, 0.86, 1.05, 1.2, 1.28] : [0, 0.86, 1.2, 1.28], (a, y) => { const e = y > 0.86 ? Math.sqrt(Math.max(0, 1 - ((y - 0.86) / 0.43) ** 2)) : 1, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.7; return { p: v3(s * q * half(y) * e, y + (hi && y > 0.8 ? (soft(a * 2 + 9, y * 5 + 9, 3) - 0.5) * 0.1 : 0), c * q * 0.84 * e), uv: [a * 0.6, y], c: pick(HAY, Math.floor(a * 4) + Math.floor(y * 6) * 5) }; }, { closed: true });
  if (hi) for (let i = 0; i < 620; i++) { const s = 11600 + i * 5, a = hash01(s) * TAU, r = Math.sqrt(hash01(s + 1)), p = v3(Math.sin(a) * r * 0.5, 0.88 + 0.4 * Math.sqrt(1 - r * r * 0.95), Math.cos(a) * r * 0.86), d = v3(hash01(s + 2) - 0.5, (hash01(s + 3) - 0.45) * 0.8, hash01(s + 4) - 0.5).normalize(); t.blade(m.straw, p, d, 0.16 + hash01(s) * 0.16, 0.014, v3(0, 1, 0), shade(HAY[i % 4], s, 0.12), 0.8, 1.15); }
}
/** Kleines Walmdach mit passend kleinen Ziegeln und Kugeln; halbe Maße `X`, `Z`, Traufe `y`. */
const smallRoof = (k: Kits, X: number, Z: number, y: number, rise: number, seed: number) => { const q = 0.62; k.b.within(frame(v3(0, y, 0)).multiply(new THREE.Matrix4().makeScale(q, q, q)), () => hipRoof(k.S, { x0: -X / q, x1: X / q, z0: -Z / q, z1: Z / q }, 0, rise / q, seed, 0.34, 1.5)); };
/** Schutzdach auf vier Pfosten über `w` × `d`, Traufe bei `h`. */
function canopy(k: Kits, n: number, w: number, d: number, h: number, seed: number) {
  const { b, x, a, far } = k, { mat, c } = stoneOf(k, n);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const px = sx * w / 2, pz = sz * d / 2; b.slab(mat, px - 0.15, px + 0.15, 0, 0.26, pz - 0.15, pz + 0.15, c(seed + sx + sz * 3), { bev: 0.03 });
    if (n === 5) b.slab(mat, px - 0.1, px + 0.1, 0.26, h, pz - 0.1, pz + 0.1, c(seed + sx * 5 + sz), { bev: 0.02 }); else b.within(frame(v3(px, 0.26, pz)), () => b.lathe(n === 3 ? x.m.wood : mat, [[0.075, 0], [0.09, h * 0.4], [0.1, h - 0.4], [0.15, h - 0.34], [0.15, h - 0.26], [0.001, h - 0.26]], far ? 6 : 12, (_q, i) => (n === 3 ? new THREE.Color(i > 2 ? B.CREAM : B.RED) : c(seed + i))));
  }
  for (const s of [-1, 1]) { b.slab(n === 3 ? x.m.wood : mat, -w / 2 - 0.16, w / 2 + 0.16, h, h + 0.16, s * d / 2 - 0.11, s * d / 2 + 0.11, n === 3 ? shade(B.WOOD, s) : c(seed + 9 + s), { bev: 0.02, under: true }); b.slab(n === 3 ? x.m.wood : mat, s * w / 2 - 0.11, s * w / 2 + 0.11, h + 0.004, h + 0.156, -d / 2 + 0.11, d / 2 - 0.11, n === 3 ? shade(B.WOOD, s + 4) : c(seed + 12 + s), { bev: 0.02, under: true }); }
  if (n === 3) { b.block(a.bronze.plaster, 0, h + 0.3, 0, w + 0.62, 0.28, d + 0.62, new THREE.Color(B.PLASTER), 'x', 0.03); b.block(a.bronze.plaster, 0, h + 0.48, 0, w + 0.74, 0.08, d + 0.74, new THREE.Color(B.RED), 'x', 0.02); b.block(a.bronze.plaster, 0, h + 0.54, 0, w + 0.5, 0.04, d + 0.5, new THREE.Color(B.CLAY_ROOF), 'x', 0); for (const s of [-1, 1]) B.horns(b, a.bronze, v3(s * w * 0.34, h + 0.5, d / 2 + 0.2), 0.42); }
  else smallRoof(k, w / 2 + 0.12, d / 2 + 0.12, h + 0.16, d * 0.36, seed + 20);
}

/** Ziegenkopf als Bildwerk, Ursprung = Unterseite des Halses, schaut nach +Z: Hals, Kopf, Ohren, Bart und geschwungene Hörner. */
function goatHead(k: Kits, n: number, size: number) {
  const { b, t, a, far } = k, { mat } = stoneOf(k, n), gold = n === 6 && !far, m = gold ? a.m.gold : mat, body = new THREE.Color(gold ? A.GOLD : n === 3 ? 0xf6e2bc : n === 4 ? 0xfaf4ea : 0xe0c9a0), horn = new THREE.Color(n === 3 ? B.RED : n === 4 ? A.GOLD : n === 5 ? 0x8f7450 : A.GOLD), u = far ? 6 : 14, w = far ? 4 : 9;
  b.within(new THREE.Matrix4().makeScale(size, size, size), () => {
    b.grid(m, range(0, TAU, far ? 7 : 18), [0, 0.12, 0.26, 0.42], (q, y) => ({ p: v3(Math.sin(q) * lerp(0.15, 0.1, y / 0.42), y, Math.cos(q) * lerp(0.17, 0.11, y / 0.42) + y * 0.22), uv: [q * 0.2, y], c: body }), { closed: true });
    b.within(frame(v3(0, 0.46, 0.14), 0, 0.5), () => {
      // Kopf: Stirn breit, Schnauze schmal
      b.grid(m, range(0, TAU, far ? 7 : 18), far ? [-0.12, 0, 0.3] : [-0.13, -0.1, 0, 0.12, 0.24, 0.31, 0.33], (q, z) => { const r = z < -0.05 ? lerp(0.02, 0.12, (z + 0.13) / 0.08) : z > 0.29 ? lerp(0.055, 0.004, (z - 0.29) / 0.04) : lerp(0.125, 0.06, (z + 0.05) / 0.34); return { p: v3(-Math.sin(q) * r * 0.86, Math.cos(q) * r, z), uv: [q * 0.2, z], c: body }; }, { closed: true });
      for (const s of [-1, 1]) { b.within(frame(v3(s * 0.15, 0.03, -0.02), 0).multiply(new THREE.Matrix4().makeRotationZ(-s * 0.35)), () => b.blob(m, v3(0, 0, 0), 0.1, 0.022, 0.045, body, 2, 1, 0, u, w)); if (!far) b.blob(k.M.m.parts.cloth, v3(s * 0.093, 0.04, 0.07), 0.018, 0.022, 0.024, new THREE.Color(0x3b2c22), 1, 1, 0, 8, 6); }
      b.within(frame(v3(0, -0.13, 0.2)), () => b.lathe(m, [[0.002, -0.17], [0.03, -0.06], [0.035, 0.04]], far ? 4 : 9, () => body));
      for (const s of [-1, 1]) t.tube(gold ? a.m.gold : t.m.stone, range(0, 1, far ? 5 : 18).map((e) => v3(s * (0.045 + 0.2 * e * e), 0.09 + 0.42 * Math.sin(e * 2.1), 0.01 - 0.42 * e * e)), (e) => 0.042 * (1 - e * 0.88) * (!far && Math.round(e * 18) % 2 ? 1.12 : 1), v3(1, 0, 0), horn, { sides: far ? 4 : 8 });
    });
  });
}

// ── Kletterberg ─────────────────────────────────────

/** Zwei Ringe Stufen übereinander: außen eine Runde hinauf, innen weiter bis zur Kuppe. */
function mount(k: Kits, T: number) {
  const n = style(T), { b, t, far } = k, { mat, c } = stoneOf(k, n), { at, r, h, top } = MOUNT(T), r1 = r * 0.6, r2 = r * 0.24, m = 15, a0 = 0.35, turn = TAU * 0.94, tread = [0, 0, 0, B.RED, 0x5f87a8, 0xb98a78, 0xc98a5e][n];
  b.within(frame(at), () => {
    // Jede Stufe: gemauerte Lagen, darüber eine farbige Trittplatte mit Überstand; `low` = was die Stufe davor schon verdeckt
    const step = (i: number, q0: number, q1: number, y: number, low: number, s: number) => {
      const e0 = a0 + (turn * i) / m, e1 = a0 + (turn * (i + 1)) / m, N = far ? 1 : Math.max(1, Math.round((y - 0.08 - low) / 0.32));
      for (let j = 0; j < N; j++) arcStones(b, mat, { r0: q0, r1: q1, y0: lerp(low, y - 0.08, j / N), y1: lerp(low, y - 0.08, (j + 1) / N), a0: e0, a1: e1 }, far ? 9 : j % 2 ? 0.75 : 0.42, (q) => c(q + i * 3 + j * 5), s + i * 9 + j, { outer: true, inner: false, bev: 0.025 });
      arcStones(b, mat, { r0: q0, r1: q1 + 0.05, y0: y - 0.08, y1: y, a0: e0, a1: e1 }, 9, () => (i % 2 && n < 5 ? c(s + i) : shade(tread, i, 0.07)), s + i, { outer: true, inner: false, bev: 0.025 });
    };
    for (let i = 0; i < m; i++) { step(i, r1, r, lerp(0.14, h, i / (m - 1)), -0.05, 11700); step(i, r2, r1, lerp(h, top, Math.min(1, (i + 1) / (m - 3))), 0, 11900); }
    b.lathe(mat, [[r2 + 0.02, 0], [r2 + 0.02, top + 0.004], [0.001, top + 0.006]], far ? 7 : 18, () => c(5));
    // Lücke zwischen erster und letzter Stufe: dort steht der Berg als glatte Wand
    arcStones(b, mat, { r0: r2, r1: r1, y0: -0.05, y1: top, a0: a0 + turn, a1: a0 + TAU }, 9, () => c(7), 11760, { outer: true, inner: false, bev: 0.03 });
    // Grünes Polster in den Stufen, Wahrzeichen auf der Kuppe
    if (!far) for (let i = 1; i < m; i += 2) { const p = pol(a0 + (turn * (i + 0.5)) / m, r - 0.07, lerp(0.12, h, i / (m - 1))); for (let e = 0; e < 9; e++) { const s = 11770 + i * 20 + e * 3, q = hash01(s) * TAU; t.blade(k.x.m.plant, p.clone().add(pol(q, 0.05, 0)), v3(Math.sin(q) * 0.6, 1, Math.cos(q) * 0.6).normalize(), 0.13 + hash01(s + 1) * 0.1, 0.03, v3(0, 1, 0.3), shade(0x86a944, s, 0.2), 0.8, 1.15); } }
    b.within(frame(v3(0, top, 0), 0.6), () => { b.lathe(mat, [[0.17, 0], [0.13, 0.08], [0.1, 0.5], [0.17, 0.58], [0.17, 0.66], [0.001, 0.66]], far ? 6 : 14, () => (n === 3 ? new THREE.Color(B.RED) : c(3))); b.within(frame(v3(0, 0.65, 0)), () => goatHead(k, n, 1.35)); });
  });
}

// ── Stall, Raufen, Zicklein ─────────────────────────

/** Stall: je Achse eine Box mit Einstreu, Trennwänden und einem Bund Heu an der Rückwand. */
function stable(k: Kits, T: number) {
  const n = style(T), { x: px, z, ry, o } = STABLE[T - 2], { b, t, x } = k, { mat, c } = stoneOf(k, n), y = FLOOR[n], bw = o.w / o.bays, zb = o.d / 2 - o.porch!, door = Math.floor(o.bays / 2);
  b.within(frame(v3(px, 0, z), ry), () => {
    house(k, n, o);
    b.slab(mat, -o.w / 2 + 0.4, o.w / 2 - 0.4, 0, y * 0.5, o.d / 2 + 0.24, o.d / 2 + 0.75, c(2), { bev: 0.03 }); // breite Schwelle, damit auch Zicklein hineinkommen
    for (let i = 1; i < o.bays; i++) b.slab(n === 3 ? x.m.wood : mat, -o.w / 2 + i * bw - 0.06, -o.w / 2 + i * bw + 0.06, y, y + 0.95, zb + 0.1, zb + 1.5, n === 3 ? paintOf(3, i) : c(i * 5), { bev: 0.02 });
    for (let i = 0; i < o.bays; i++) {
      const cx = -o.w / 2 + (i + 0.5) * bw, s = 11800 + i * 90; if (i === door) continue;
      b.grid(t.m.straw, range(cx - bw / 2 + 0.07, cx + bw / 2 - 0.07, t.hi ? 8 : 1), range(-zb - 1.5, -zb - 0.06, t.hi ? 8 : 1), (u, w) => ({ p: v3(u, y + 0.05 + (t.hi ? 0.13 * soft(u * 3 + 20, w * 3 + 20, s) : 0.05), -w), uv: [u, w], c: pick(HAY, Math.floor(u * 7) + Math.floor(w * 7) * 5) }));
      litter(t, x, 70, (j) => v3(cx + (hash01(s + j * 2) - 0.5) * bw * 0.8, y + 0.1, zb + 0.2 + hash01(s + j * 2 + 1) * 1.25), s, 0.3);
      if (i % 2 === 0) b.within(frame(v3(cx, y + 0.08, zb + 0.4)), () => hayBundle(k.H, bw * 0.34, 0.62, 0.3, 11900 + i)); else b.within(frame(v3(cx, y + 0.02, zb + 0.36)), () => stoneTrough(k.H, frame(v3(0, 0, 0)), bw * 0.66, 0.42, 0.42, 11920 + i, 0.3));
    }
  });
}
function racks(k: Kits, T: number) {
  const n = style(T), { b, t, x } = k, { mat, c } = stoneOf(k, n), L = 1.9 + (T === 3 ? 0.1 : 0);
  for (const [i, p] of RACKS(T).entries()) b.within(frame(p, Math.PI / 2 + (p.x > 0 ? 0.08 : -0.06)), () => {
    b.slab(mat, -L / 2 - 0.3, L / 2 + 0.3, -0.02, 0.1, -0.72, 0.72, c(i * 7), { bev: 0.03 }); b.within(frame(v3(0, 0.1, 0)), () => hayRack(t, x, frame(v3(0, 0, 0)), L, 12000 + i * 900)); canopy(k, n, L + 0.55, 1.5, 2.05, 12100 + i * 60);
  });
}
/** Kinderstube der Zicklein: niedriger Mauerring mit Schlupf, darin ein Hüttchen mit Strohnest. */
function kids(k: Kits, T: number) {
  const n = style(T), { b, t, x } = k, { mat, c } = stoneOf(k, n), R = RADIUS[T], at = v3(0.53 * R, 0, 0.7), r = 1.75;
  b.within(frame(at, -0.5), () => {
    arcStones(b, n === 3 ? x.m.daub : mat, { r0: r - 0.11, r1: r + 0.11, y0: -0.05, y1: 0.62, a0: 0.24, a1: TAU - 0.24 }, 0.7, (i) => (n === 3 ? shade(0xf6e2bc, i, 0.04) : c(i)), 12500, { outer: true, inner: true, bev: 0.02 }); arcStones(b, mat, { r0: r - 0.16, r1: r + 0.16, y0: 0.62, y1: 0.72, a0: 0.24, a1: TAU - 0.24 }, 0.8, (i) => (n === 3 ? shade(B.RED, i, 0.05) : c(i + 3)), 12520, { outer: true, inner: true, bev: 0.02 });
    litter(t, x, 150, (i) => pol(hash01(i * 2 + 40) * TAU, Math.sqrt(hash01(i * 2 + 41)) * 1.5, 0), 12540, 0.3);
    b.within(frame(v3(0, 0, -0.55)), () => { for (const s of [-1, 1]) b.slab(mat, s * 0.72 - 0.08, s * 0.72 + 0.08, 0, 0.98, -0.6, 0.5, c(s + 5), { bev: 0.02 }); b.slab(mat, -0.64, 0.64, 0, 0.98, -0.6, -0.46, c(8), { bev: 0.02 }); b.within(frame(v3(0, 0.02, 0)), () => hayBundle(k.H, 0.5, 0.36, 0.34, 12560)); if (n === 3) { b.block(k.a.bronze.plaster, 0, 1.06, -0.05, 1.84, 0.16, 1.4, new THREE.Color(B.RED), 'x', 0.03); b.block(k.a.bronze.plaster, 0, 1.16, -0.05, 1.7, 0.05, 1.26, new THREE.Color(B.CLAY_ROOF), 'x', 0); } else b.within(frame(v3(0, 0, -0.05)), () => smallRoof(k, 0.82, 0.62, 0.98, 0.5, 12570)); });
  });
}

// ── Tränke ──────────────────────────────────────────

/** Tränke: Quellpfeiler, dann Tröge, jeder tiefer als der vorige; am Ende eine Rinne zum Rand. Trog = Mitte, Länge, Rand, Wasserspiegel. */
const DRINK = (T: number) => { const z = 5.5 + (T - 2) * 0.15, L = 1.7, m = T < 4 ? 2 : 3, x0 = -3.0, R = RADIUS[T]; return { z, x0, end: -Math.sqrt((R - 0.75) ** 2 - z * z), boxes: range(0, m - 1, m - 1).map((i) => ({ x: x0 - 0.3 - L / 2 - i * (L + 0.12), L, h: 0.74 - i * 0.17, y: 0.64 - i * 0.17 })) }; };
function drink(k: Kits, T: number) {
  const n = style(T), { b, far } = k, { mat, c } = stoneOf(k, n), { z, x0, end, boxes } = DRINK(T), W = 0.78, wet = new THREE.Color(0x86a6a6), last = boxes.at(-1)!, e = last.x - last.L / 2 - 0.1;
  b.slab(mat, last.x - last.L / 2 - 0.35, x0 + 0.5, -0.04, 0.05, z - 0.95, z + 0.95, c(1), { bev: 0.03 });
  b.within(frame(v3(x0, 0.05, z)), () => { b.slab(mat, -0.28, 0.28, 0, 1.6, -0.36, 0.36, c(3), { bev: 0.03 }); b.slab(mat, -0.36, 0.36, 1.6, 1.76, -0.44, 0.44, n === 3 ? new THREE.Color(B.RED) : c(4), { bev: 0.04, under: true }); b.block(mat, -0.34, 1.12, 0, 0.18, 0.12, 0.2, c(5), 'x', 0.06); b.within(frame(v3(0, 1.75, 0), -Math.PI / 2), () => goatHead(k, n, 1.0)); });
  for (const [i, q] of boxes.entries()) {
    const X = q.L / 2; for (const s of [-1, 1]) b.slab(mat, q.x - X, q.x + X, 0.05, q.h, z + s * (W / 2) - 0.07, z + s * (W / 2) + 0.07, n === 3 ? shade(i % 2 ? B.CREAM : 0xe9c9a0, s) : c(i * 5 + s), { bev: 0.03 });
    // Stirnseiten; die linke hat einen tieferen Überlauf
    b.slab(mat, q.x + X - 0.13, q.x + X, 0.05, q.h - 0.004, z - W / 2 + 0.07, z + W / 2 - 0.07, c(i * 5 + 2), { bev: 0.02 }); b.slab(mat, q.x - X, q.x - X + 0.13, 0.05, q.y - 0.04, z - W / 2 + 0.07, z + W / 2 - 0.07, c(i * 5 + 3), { bev: 0.02 });
    b.quad(mat, v3(q.x - X + 0.1, 0.2, z + W / 2 - 0.05), v3(q.x + X - 0.1, 0.2, z + W / 2 - 0.05), v3(q.x + X - 0.1, 0.2, z - W / 2 + 0.05), v3(q.x - X + 0.1, 0.2, z - W / 2 + 0.05), wet, 1.2);
  }
  // Rinne zum Rand
  b.quad(mat, v3(end, 0.045, z + 0.14), v3(e, 0.045, z + 0.14), v3(e, 0.045, z - 0.14), v3(end, 0.045, z - 0.14), wet, 1.2); const m = far ? 1 : Math.max(1, Math.round((e - end - 0.25) / 0.7));
  for (let i = 0; i < m; i++) for (const s of [-1, 1]) b.slab(mat, end + ((e - end) * i) / m + 0.004, end + ((e - end) * (i + 1)) / m - 0.004, -0.03, 0.17, z + (s > 0 ? 0.13 : -0.27), z + (s > 0 ? 0.27 : -0.13), c(i * 3 + s), { bev: 0.025 });
}
const effects = (T: number): StageSpec['effects'] => (g, _d, anims) => {
  const { z, x0, end, boxes } = DRINK(T), calm = poolMaterial(anims, 0x7fb3b8, 0.14), run = waterMaterial(anims, 1.3), W = 0.32;
  for (const [i, q] of boxes.entries()) {
    const X = q.L / 2, o = sheet([[q.x - X + 0.06, z - W], [q.x + X - 0.12, z - W], [q.x + X - 0.12, z + W], [q.x - X + 0.06, z + W]], calm); o.position.y = q.y; g.add(o);
    const l = q.x - X, next = boxes[i + 1], y1 = next ? next.y - 0.02 : 0.07; g.add(stream([v3(l + 0.2, q.y - 0.015, z), v3(l + 0.02, q.y - 0.02, z), v3(l - 0.07, q.y - 0.06, z), v3(l - 0.15, lerp(q.y, y1, 0.55), z), v3(l - 0.2, y1, z), ...(next ? [] : [v3(l - 0.45, 0.075, z), v3(end + 0.2, 0.07, z), v3(end, 0.01, z)])], next ? 0.46 : 0.23, run, 0.06));
  }
  g.add(stream(spout(v3(x0 - 0.42, 1.16, z), v3(-1, 0, 0), 0.3, 0.52, 9), 0.085, run, 0.06));
};

// ── Hof ─────────────────────────────────────────────

function ground(k: Kits, T: number) {
  const n = style(T), { t, x } = k, R = RADIUS[T], rim = (a: number) => R - 0.3 + 0.1 * Math.sin(a * 4 + 2) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 591) - 0.5) * 0.35, W = barn(T), z0 = W.at.z + W.o.d / 2 + 1.7;
  yard(t, R, rim, (px, z, c) => { const r = Math.hypot(px, z); c.lerp(new THREE.Color(0xdcbd80), 0.4 * soft(px * 1.6 + 30, z * 1.6 + 30, 594)); c.lerp(new THREE.Color(0x8fa352), 0.75 * smoothstep(soft(px * 0.5 + 40, z * 0.5 + 40, 595), 0.42, 0.66) * smoothstep(Math.abs(px), 1.2, 2.6) * smoothstep(r, 3, 5) * smoothstep(z, -6, -2)); }, 0.6);
  way(k, n, -0.95, 0.95, z0, R - 0.3, 11010);
  dressYard(t, R, rim, 70, 150, (px, z) => Math.abs(px) > 1.5 && Math.hypot(px, z) > R * 0.72 && z > -6);
  litter(t, x, 420, (i) => { const a = hash01(i * 3) * TAU, r = Math.sqrt(hash01(i * 3 + 1)) * (R - 1.4), p = pol(a, r, 0); return Math.abs(p.x) > 1.1 && p.z > -4.5 ? p : null; }, 11020, 0.32);
  const g = Math.asin(1.75 / (R - 0.34)); ringWall(k, n, R - 0.34, g + 0.05, TAU - g - 0.05, 13 + T, 11080, 0.92 + T * 0.02);
}
/** Offene Torflügel zwischen den Pfeilern mit den gehörnten Köpfen, dahinter Licht. */
function entrance(k: Kits, T: number) {
  const n = style(T), h = [0, 0, 0, 2.4, 2.6, 2.8, 3.0][n], color = [0, 0, 0, B.RED, A.BLUE, 0x8f4a34, REN_BLUE][n]; for (const [i, p] of LAMPS(T).entries()) light(k, n, p, 12950 + i * 5);
  for (const [i, p] of PIERS(T).entries()) { const s = i ? 1 : -1; pier(k, n, p, h, 0.56 + n * 0.04, 12960 + i * 9, true); k.b.within(frame(p.clone().setY(h - 0.01), -s * 0.25), () => goatHead(k, n, 1.35 + T * 0.05)); gateLeaf(k.t, k.a.bronze, p.clone().add(v3(-s * 0.42, 0.07, -0.05)), i ? Math.PI / 2 + 0.22 : Math.PI / 2 - 0.22, 1.35, 1.15, 12980 + i * 9, color); }
}
/** Rechts vorn die Heuhaufen, einer mehr je Stufe, daneben Spannrahmen und Melkplatz; dazu der Schattenbaum mit Sitzring. */
function yardGear(k: Kits, T: number) {
  const n = style(T), { t, x, b, far } = k, { mat, c } = stoneOf(k, n), R = RADIUS[T], q = [v3(6.9, 0, 5.7), v3(4.5, 0, 7.7), v3(8.9, 0, 3.7), v3(5.0, 0, 5.0)];
  for (const [i, p] of q.slice(0, T - 1).entries()) { const r = (i ? 1.0 : 1.25) + T * 0.03; b.within(frame(p), () => arcStones(b, mat, { r0: 0.1, r1: r + 0.18, y0: -0.03, y1: 0.12, a0: 0, a1: TAU }, 0.8, (e) => c(e), 12700 + i * 30, { outer: true, inner: false, bev: 0.03 })); haystack(t, x, p.clone().setY(0.12), r, (i ? 1.9 : 2.5) + T * 0.1, 12720 + i * 60); }
  const O = TREE(T); leafTree(t, O, 5.2 + T * 0.35, 1.9 + T * 0.13, 12800, { leaves: 2000 + T * 200, farLeaves: 280 }); b.within(frame(O), () => arcStones(b, mat, { r0: 0.75, r1: 1.1, y0: -0.03, y1: 0.42, a0: 0, a1: TAU }, 0.5, (e) => (n === 3 ? shade(e % 2 ? B.RED : B.CREAM, e, 0.04) : c(e)), 12820, { outer: true, inner: true, bev: 0.03 })); b.within(frame(O), () => b.lathe(t.m.soil, [[0.76, 0.3], [0.001, 0.36]], far ? 7 : 18, () => new THREE.Color(0x9a7248)));
  // Melkplatz: Steinbank mit Eimern und Kannen; dahinter ein Fell im Rahmen
  b.within(frame(v3(-3.6, 0, R - 3.7), 0.35), () => {
    b.slab(mat, -0.85, 0.85, 0.36, 0.46, -0.24, 0.24, c(3), { bev: 0.03, under: true }); for (const s of [-1, 1]) b.slab(mat, s * 0.6 - 0.12, s * 0.6 + 0.12, 0, 0.36, -0.2, 0.2, c(s + 6), { bev: 0.02 });
    bucket(k.H, v3(-0.5, 0.46, 0), 12840, 0xfaf4e6); bucket(k.H, v3(0.1, 0, 0.55), 12841, 0xfaf4e6); for (const [i, px] of [0.05, 0.5].entries()) b.within(frame(v3(px, 0.46, 0)), () => b.lathe(k.a.m.clay, [[0.001, 0], [0.09, 0], [0.15, 0.16], [0.1, 0.32], [0.12, 0.38], [0.08, 0.38], [0.001, 0.34]], far ? 6 : 16, (_a, e) => shade(e === 2 ? 0xf2e2c0 : 0xc4703f, i)));
    b.within(frame(v3(0.1, 0, -0.95)), () => { for (const s of [-1, 1]) b.beam(x.m.wood, v3(s * 0.85, 0, 0.1), v3(s * 0.8, 1.9, -0.1), 0.09, 0.09, paintOf(n, s), { bevel: 0.15 }); for (const y of [0.3, 1.78]) b.beam(x.m.wood, v3(-0.98, y, 0.08 - y * 0.1), v3(0.98, y, 0.08 - y * 0.1), 0.07, 0.07, paintOf(n, y), { bevel: 0.15 }); b.within(frame(v3(0, 1.04, 0.03), 0, -0.1), () => hide(t, 0.66, 0.62, [0xb9835a, 0xf0dfc0, 0x7a5236], 12850, { hairs: 1200 })); });
  });
}
/** In der Scheune: Heu zu beiden Seiten des Wagens bis unter die Decke. */
function loft(k: Kits, T: number) {
  const s = barn(T), n = s.n, y = FLOOR[n], X = s.o.w / 2 - 0.52; k.b.within(frame(s.at), () => { for (const e of [-1, 1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) k.b.within(frame(v3(e * X, y + j * 0.56, -s.o.d / 2 + 0.85 + i * 0.95), Math.PI / 2), () => hayBundle(k.H, 0.46, 0.6, 0.28, 12900 + i * 3 + j + e)); });
}

const build = (T: number) => (k: Kits) => { ground(k, T); shuttleHouse(k, barn(T)); loft(k, T); stable(k, T); racks(k, T); kids(k, T); mount(k, T); drink(k, T); yardGear(k, T); entrance(k, T); };
const moving = (T: number): NonNullable<StageSpec['moving']> => {
  const s = barn(T), bed = 0.5;
  return [...shuttleParts(s, 'futter'), { name: 'heu', at: s.at, ry: s.ry, build: fodder, move: (o, t) => { const p = cartPose(s, t); o.position.set(0, p.y + bed * Math.cos(p.pitch), p.z + bed * Math.sin(p.pitch)); o.rotation.x = p.pitch; o.scale.set(1, hayAt(t), 1); } }];
};
const spots = (T: number) => { const R = RADIUS[T] - 0.3, s = barn(T), stop = s.at.z + s.stops[1][1]; return [
  { at: [1.25, stop] as [number, number], face: -Math.PI / 2, job: 'füttert vom Wagen', path: [[0, R], [0, 3.4], [1.25, 2.6], [1.25, stop]] as Array<[number, number]> },
  { at: [-3.4, R - 1.9] as [number, number], face: Math.PI + 0.35, job: 'melkt die Ziegen', path: [[0, R], [0, R - 2.45], [-2.4, R - 2.35], [-3.4, R - 1.9]] as Array<[number, number]> },
]; };
const stage = (T: number, color: number): StageSpec => {
  const { x, z, ry, o } = STABLE[T - 2], at = v3(-(o.w / 2 + 0.5), 0, o.d / 2 + 0.35).applyMatrix4(frame(v3(x, 0, z), ry));
  return { key: `pferch-${T}`, distance: 74 + T * 4, build: build(T), work: spots(T), moving: moving(T), effects: effects(T), fires: LAMPS(T).map((p) => lightFire(style(T), p)), flags: [{ at, top: 4.6 + T * 0.35, len: 1.3, h: 0.6, dir: 1 as const, color }] };
};
export const PFERCH_STUFEN: Stages = { 2: stage(2, 0xd8933a), 3: stage(3, A.BLUE), 4: stage(4, 0xb5392f), 5: stage(5, REN_BLUE) };
