// Ahnenfeuer, Ausbaustufen 2–5 (k_ancestor). Immer dasselbe Bild: das hohe Feuer unter freiem Himmel, ringsum der Kreis der Ahnen mit Zeichen, die nachts glimmen,
// hinten der Schrein mit dem Opfertisch und der schwingenden Räucherschale, vorn zwei Ahnen als Wächter.
// Der Kreis wird weiter, das Feuer größer: 2 Steinring mit bemalten Stelen (Vorbild Gräberrund A in Mykene), 3 Säulenring mit Marmorfiguren,
// 4 Ring aus gotischen Bögen mit Königsfiguren und Totenleuchte, 5 Bogenring mit Galerie, Figuren und Kuppelschrein. Meter, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import * as A from './antike';
import * as B from './bronze';
import { stoneOf, hearth, HEARTH_Y } from './krieger-stufen';
import { finial, crockets, pinnacle, statue } from './gotik';
import { ancestor } from './haeuptlingshalle';
import { pot } from './jungstein';
import type { BauKit } from './kit';
import { arcStones, ringEntablature, roundPaving } from './kultur';
import { cornice, pyramidRoof, wall } from './mittelalter';
import { arcade, balustrade, BLUE as REN_BLUE, CORNICE_H, dome, domeLantern, GOLD as REN_GOLD, slimColumn, starCornice, tone } from './renaissance';
import { SLATE } from './stahl';
import { paveTones } from './haus-stufen';
import { corner, eachSide, openFire, sideWidth, type Kits, type Stages, type StageSpec } from './stufen';
import { frame, PartBin, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, firewood, skull, urzeitMaterials, yard } from './urzeit';

/** Maße je Stufe 2–5: Hof, Höhe der Plattform, Halbmesser des Rings, Feuer und wie hoch es über der Plattform steht. Der Platz auf der Karte wächst mit (`grow` in `src/data/map.ts`). */
const Q = [
  { R: 3.26, P: 0.22, ring: 2.72, fire: 0.66, lift: 0.1 },
  { R: 3.56, P: 0.45, ring: 2.86, fire: 0.74, lift: 0.2 },
  { R: 3.86, P: 0.42, ring: 3.02, fire: 0.84, lift: 0.36 },
  { R: 4.16, P: 0.45, ring: 3.3, fire: 0.96, lift: 0.45 },
];
const q = (tier: number) => Q[tier - 2];
/** Bauweise der Stufe (Epoche): Stufe 2 dieses Gebäudes kommt in der Bronzezeit. */
const style = (tier: number) => tier + 1;
const FIRE = v3(0, 0, 0.25);

// ── Zeichen der Ahnen ───────────────────────────────

/** Spirale in der XY-Ebene, Blick nach +Z. */
function spiral(b: PartBin, mat: THREE.Material, r: number, z: number, c: THREE.Color, a = 1, n = 44) {
  const at = (k: number, side: number) => { const w = Math.PI / 2 + k * TAU * 2.6, d = r * (1 - k * 0.92) + side * r * 0.1; return v3(Math.cos(w) * d, Math.sin(w) * d, z); };
  b.grid(mat, [-1, 1], range(0, 1, b.far ? 14 : n), (side, k) => ({ p: at(k, side), uv: [side, k], c, a }));
}
/** Ort und Größe aller Zeichen einer Stufe; tags gemalt oder vergoldet, nachts leuchten sie. */
const STELES = [[0.86, 1.75], [1.36, 2.05], [1.88, 2.35], [2.42, 2.6]] as const;
function signs(tier: number): Array<[THREE.Matrix4, number]> {
  const { P, ring } = q(tier), out: Array<[THREE.Matrix4, number]> = [], put = (at: V, ry: number, r: number) => out.push([frame(at, ry), r]);
  if (tier === 2) for (const s of [-1, 1]) for (const [a, h] of STELES) for (const [i, y] of [0.8, 0.42].entries()) put(pol(s * a, ring - 0.45, P + h * y), s * a + Math.PI, 0.2 - i * 0.02);
  if (tier === 2) put(v3(0, P + 1.75, -ring - 0.02), Math.PI, 0.42);
  if (tier === 3) for (let i = 0; i < 10; i++) if (i) put(pol((i / 10) * TAU, ring - 0.41, P + 0.36), (i / 10) * TAU + Math.PI, 0.17);
  if (tier === 4) for (let i = 1; i < 8; i++) { const f = frame(pol((i / 8) * TAU, ring - 0.4, P + 3.22), (i / 8) * TAU + Math.PI); out.push([f, 0.27]); const o = frame(pol((i / 8) * TAU, ring + 0.03, P + 3.22), (i / 8) * TAU); out.push([o, 0.27]); }
  if (tier === 5) for (let i = 1; i < 8; i++) for (const s of [0, 1]) out.push([frame(pol((i / 8) * TAU, ring + (s ? 0.012 : -0.33), P + 2.42), (i / 8) * TAU + (s ? 0 : Math.PI)), 0.21]);
  return out;
}
/** Nachts glimmen die Zeichen. */
const glow = (tier: number) => (g: THREE.Group, daylight: DaylightState, _anims: Anim[], kit: BauKit) => {
  if (daylight.nightGlow <= 0.12) return;
  const m = urzeitMaterials(kit, false), b = new PartBin();
  for (const [f, r] of signs(tier)) b.within(f, () => spiral(b, m.flame, r, 0.05, new THREE.Color(0xffa050), 0.8 * daylight.nightGlow));
  const s = b.build([m.flame]); s.traverse((o) => { o.receiveShadow = false; }); live(s); g.add(s);
};

// ── Gemeinsames ─────────────────────────────────────

function ground({ t }: Kits, tier: number) {
  const { R } = q(tier), rim = (a: number) => R - 0.14 + 0.07 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 401) - 0.5) * 0.2;
  yard(t, R, rim); dressYard(t, R, rim, 30, 50, (x, z) => Math.hypot(x, z) > R - 0.42 && Math.abs(x) > 0.7);
}
/** Runde Plattform mit zwei Stufen und Pflaster aus Ringen. */
function platform(k: Kits, tier: number, seed: number) {
  const { a, b } = k, n = style(tier), { P, R } = q(tier), { mat, c } = stoneOf(k, n), tones = paveTones(n), r1 = R - 0.42;
  arcStones(b, mat, { r0: r1 - 0.5, r1: R - 0.2, y0: -0.05, y1: P / 2, a0: 0, a1: TAU }, 0.66, c, seed, { inner: false, ends: false });
  arcStones(b, mat, { r0: r1 - 0.72, r1, y0: P / 2 - 0.04, y1: P, a0: 0.1, a1: TAU + 0.1 }, 0.6, c, seed + 40, { inner: false, ends: false });
  const accent = [0, 0, 0, 0x8fb0ae, 0x7fb0b4, 0xb8603e, 0x5d86b8][n];
  roundPaving(b, a.m, 0.8, r1 - 0.7, P + 0.004, 0.42, seed + 80, (r, s) => (Math.abs(r - 1.45) < 0.2 ? shade(accent, s, 0.08) : pick(tones, s)));
}
/** Das Feuer auf runden Stufen, damit es über den Ring hinweg zu sehen ist. */
function altar(k: Kits, tier: number, seed: number) {
  const { P, fire, lift } = q(tier), n = style(tier), { mat, c } = stoneOf(k, n), m = tier > 3 ? 2 : 1, r = fire * 1.62;
  k.b.within(frame(FIRE.clone().setY(P)), () => { for (let i = 0; i < m; i++) arcStones(k.b, mat, { r0: 0.3, r1: r + (m - 1 - i) * 0.24, y0: i ? (lift * i) / m - 0.03 : -0.02, y1: (lift * (i + 1)) / m, a0: i * 0.2, a1: TAU + i * 0.2 }, 0.62, c, seed + i * 30, { inner: false, ends: false }); });
  hearth(k, n, FIRE.clone().setY(P + lift), fire, seed + 80);
}
/** Opfertisch mit Gaben, Mitte vorn am Schrein. */
function table(k: Kits, tier: number, z: number, seed: number) {
  const { a, b, x, far } = k, n = style(tier), { mat, c } = stoneOf(k, n), y = q(tier).P, W = 0.5 + tier * 0.05;
  for (const s of [-1, 1]) b.slab(mat, s * (W - 0.2) - 0.11, s * (W - 0.2) + 0.11, y, y + 0.5, z - 0.2, z + 0.2, c(seed + s), { bev: 0.02 });
  b.slab(mat, -W, W, y + 0.5, y + 0.62, z - 0.28, z + 0.28, c(seed + 3), { bev: 0.03, under: true });
  const top = y + 0.62;
  if (n === 3) { pot(x, 'jug', 'cream', v3(-W + 0.18, top, z - 0.05), 0.3, seed + 5, { handles: 1 }); pot(x, 'bowl', 'red', v3(0.12, top, z + 0.1), 0.12, seed + 6); } else A.amphora(b, a.m, v3(-W + 0.18, top, z - 0.05), 0.42, seed + 5);
  A.offering(b, a.m, v3(W - 0.24, top, z), 0.15, seed + 7);
  if (!far) b.lathe(n > 4 ? a.m.gold : a.m.bronze, [[0.07, top], [0.03, top + 0.04], [0.025, top + 0.12], [0.09, top + 0.17], [0.11, top + 0.27], [0.09, top + 0.27], [0.001, top + 0.2]], 12, () => new THREE.Color(A.GOLD));
}
/** Schwingende Räucherschale an drei Ketten; Ursprung = Aufhängung. */
const censer = (tier: number, at: V, len: number): NonNullable<StageSpec['moving']>[number] => ({
  name: 'schale', at, move: (o, t) => { o.rotation.x = 0.17 * Math.sin(t * 1.5); o.rotation.z = 0.04 * Math.sin(t * 1.1 + 1); },
  build: ({ a, b, far }) => {
    const m = tier > 3 ? a.m.gold : a.m.bronze, c = new THREE.Color(tier > 3 ? A.GOLD : A.BRONZE), r = 0.15 + tier * 0.012, y = -len;
    b.beam(m, v3(0, 0.06, 0), v3(0, -0.12, 0), 0.03, 0.03, c, { bevel: 0 });
    for (let i = 0; i < 3; i++) b.beam(m, v3(0, -0.11, 0), pol((i / 3) * TAU, r * 0.95, y + r * 0.7), far ? 0.024 : 0.016, far ? 0.024 : 0.016, c, { bevel: 0 });
    b.lathe(m, [[0.001, y - 0.04], [0.05, y - 0.03], [r * 0.75, y + r * 0.15], [r, y + r * 0.65], [r * 1.08, y + r * 0.72], [r * 0.9, y + r * 0.72], [0.001, y + r * 0.5]], far ? 8 : 18, (_q, i) => (i > 4 ? new THREE.Color(0xe08a40) : c));
  },
});
const robes = [0xb8402e, 0x3f78b0, 0xe0a040, 0x5f8a4a, 0xf0e4cc, 0x8a4a78, 0x3a8a8a];
/** Ahne als Figur der Epoche; Ursprung = Füße, Blick nach +Z. */
function forebear(k: Kits, n: number, h: number, i: number, seed: number) {
  const { a, b, G } = k, m = a.m;
  if (n === 5) { statue(G, new THREE.Matrix4(), h, seed, i % 2 === 0, new THREE.Color(robes[i % robes.length]).lerp(new THREE.Color(0xf4e6cc), 0.25)); return; }
  const gilt = n === 6; A.figure(b, new THREE.Matrix4(), h, seed, { skin: new THREE.Color(0xeccba2), robe: new THREE.Color(gilt ? 0xfaf0dc : A.IVORY), cloak: gilt ? tone([REN_BLUE, 0xb8402e, 0xe0a040, 0x4f8a5a][i % 4]) : new THREE.Color(robes[i % robes.length]), hair: new THREE.Color([0xcfc6b6, 0x7a4a2c, 0xe8e0d0][i % 3]), skinMat: m.marble, robeMat: m.marble, pose: (['staff', 'bowl', 'bless'] as const)[i % 3] });
}
/** Sockel für Figuren, quadratisch, Oberkante bei `h`. */
function base(k: Kits, n: number, w: number, h: number, seed: number) { const { mat, c } = stoneOf(k, n), e = w / 2, b = k.b; b.slab(mat, -e, e, 0, 0.12, -e, e, c(seed), { bev: 0.02 }); b.slab(mat, -e * 0.84, e * 0.84, 0.12, h - 0.09, -e * 0.84, e * 0.84, c(seed + 1), { bev: 0.02 }); b.slab(mat, -e, e, h - 0.09, h, -e, e, c(seed + 2), { bev: 0.02, under: true }); }
const paint = (k: Kits, tier: number, mat: THREE.Material, c: (i: number) => THREE.Color) => { for (const [i, [f, r]] of signs(tier).entries()) k.b.within(f, () => { spiral(k.b, mat, r, 0.03, c(i)); }); };
/** Die beiden Wächter am Zugang. */
function guards(k: Kits, tier: number) {
  const n = style(tier), { R } = q(tier), a = tier > 3 ? 0.29 : 0.42, r = R - (tier > 3 ? 0.7 : 0.62);
  for (const s of [-1, 1]) k.b.within(frame(pol(s * a, r, q(tier).P * 0.5 - 0.02), s * 0.2), () => { const h = 0.42 + tier * 0.06; base(k, n, 0.62, h, 2400 + s * 9); k.b.within(frame(v3(0, h, 0)).multiply(new THREE.Matrix4().makeScale(0.56, 0.56, 0.56)), () => { if (n === 3) ancestor(k.t, v3(0, 0, 0), 0, s > 0 ? 1 : 0); else forebear(k, n, 2.5 + tier * 0.12, s > 0 ? 1 : 0, 2420 + s); }); });
}

// ── Stufe 2: Steinring mit bemalten Stelen ──────────
function graveCircle(k: Kits) {
  const { a, b, t, far } = k, m = a.bronze, { P, ring, R } = q(2), A0 = 0.62, c = (s: number) => pick(B.STONE_TONES, s);
  ground(k, 2); platform(k, 2, 2500);
  // Ring aus Platten mit Deckplatten, außen ein Spiralband
  arcStones(b, m.stone, { r0: ring - 0.02, r1: ring + 0.26, y0: 0, y1: P + 0.86, a0: A0, a1: TAU - A0 }, 0.56, c, 2520); arcStones(b, m.stone, { r0: ring - 0.1, r1: ring + 0.34, y0: P + 0.86, y1: P + 1.0, a0: A0 - 0.03, a1: TAU - A0 + 0.03 }, 0.86, (s) => c(s + 2), 2560, { bev: 0.03 });
  const N = far ? 26 : 90, n = 22; b.grid(m.spiral, range(A0 + 0.03, TAU - A0 - 0.03, N), [0, 1], (w, e) => ({ p: pol(w, ring + 0.268, P + 0.4 + e * 0.34), uv: [((w - A0) / (TAU - 2 * A0)) * n, e], c: new THREE.Color(0xfffaf0) }));
  // Stelen, je Zeichen ein rotes Feld, oben Stierhörner
  for (const s of [-1, 1]) for (const [i, [w, h]] of STELES.entries()) b.within(frame(pol(s * w, ring - 0.3, P), s * w + Math.PI), () => {
    const W = 0.31 + i * 0.012; b.slab(m.stone, -W, W, 0, h, -0.14, 0.14, c(2600 + i * 3 + s), { bev: 0.035 }); b.slab(m.plaster, -W + 0.06, W - 0.06, 0.16, h - 0.1, 0.1, 0.15, new THREE.Color(i % 2 ? B.RED : B.BLUE), { bev: 0.01 }); B.horns(b, m, v3(0, h, 0), 0.5);
  });
  paint(k, 2, m.plaster, () => new THREE.Color(B.CREAM));
  // Schrein: Tor aus roten Säulen, dahinter bemalte Nische
  const z = -ring + 0.3, top = P + 2.55, W = 0.98; for (const s of [-1, 1]) B.column(b, m, s * 0.72, z + 0.36, P, top, 0.86, 2620 + s);
  b.block(m.plaster, 0, P + 1.28, z - 0.18, W * 2 - 0.1, 2.56, 0.26, new THREE.Color(B.CREAM), 'x', 0.02); b.block(m.plaster, 0, P + 1.42, z - 0.04, 1.02, 2.1, 0.04, new THREE.Color(B.RED), 'x', 0.02);
  for (const s of [-1, 1]) b.block(m.plaster, s * (W - 0.14), P + 1.28, z + 0.02, 0.18, 2.56, 0.18, new THREE.Color(B.OCHRE), 'y', 0.03);
  b.block(m.wood, 0, top + 0.09, z + 0.12, W * 2, 0.18, 0.9, shade(B.WOOD, 2630), 'x', 0.04); b.within(frame(v3(0, top + 0.18, z + 0.56)), () => B.entablature(b, m, W * 2, 2632)); b.block(m.plaster, 0, top + 0.6, z + 0.06, W * 2 - 0.04, 0.82, 0.92, new THREE.Color(B.CREAM), 'x', 0);
  b.within(frame(v3(0, top + 0.18, z - 0.36), Math.PI), () => B.entablature(b, m, W * 2, 2634)); b.block(m.plaster, 0, P + 1.75, z - 0.3, 1.3, 1.2, 0.05, new THREE.Color(B.RED), 'x', 0.02);
  for (const [i, s] of [-0.7, 0, 0.7].entries()) B.horns(b, m, v3(s, top + 1.01, z + 0.42), i === 1 ? 0.95 : 0.6);
  b.within(frame(v3(0, P + 2.2, z + 0.02)), () => skull(t, 1.15)); table(k, 2, z + 0.62, 2640);
  altar(k, 2, 2650); firewood(t, pol(1.25, 1.55, P), 1.25, 5, 3, 0.6, 2660);
  for (const s of [-1, 1]) B.jar(b, m, pol(s * 0.62, R - 1.1, P), 0.55, 2670 + s);
  guards(k, 2);
}

// ── Stufe 3: Säulenring ─────────────────────────────
function colonnade(k: Kits) {
  const { a, b, far } = k, m = a.m, { P, ring } = q(3), H = 2.75, N = 10;
  ground(k, 3); platform(k, 3, 2700);
  for (let i = 0; i < N; i++) { const c = pol(((i + 0.5) / N) * TAU, ring, 0); A.column(b, m, c.x, c.z, P, H, 0.17, 2720 + i, 14); }
  const top = ringEntablature(b, m, ring + 0.2, P + H, 0.62, N, 2740, 50);
  b.within(frame(v3(0, 0, 0)), () => { for (let i = 0; i < N; i++) A.palmette(b, i % 2 ? m.marble : m.gold, frame(pol(((i + 0.5) / N) * TAU, ring + 0.14, top), ((i + 0.5) / N) * TAU).multiply(new THREE.Matrix4().makeScale(0.42, 0.52, 0.42)), new THREE.Color(i % 2 ? 0xc8553a : A.GOLD), 7, !far); });
  // Goldene Sonne über dem Zugang und über dem Schrein
  for (const w of [0, Math.PI]) b.within(frame(pol(w, ring + 0.06, top + 0.42), w), () => { for (const f of [0, Math.PI]) b.within(frame(v3(0, 0, 0), f), () => b.within(frame(v3(0, 0, 0.0), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.36, 0], [0.34, 0.05], [0.22, 0.07], [0.001, 0.12]], far ? 10 : 26, () => new THREE.Color(A.GOLD)))); for (let i = 0; i < 12; i++) b.beam(m.gold, pol(0, 0, 0), v3(Math.sin((i / 12) * TAU) * 0.56, Math.cos((i / 12) * TAU) * 0.56, 0), 0.1, 0.04, new THREE.Color(A.GOLD), { bevel: 0, w1: 0.02, up: v3(0, 0, 1) }); });
  // Ahnen auf Sockeln zwischen den Säulen
  for (let i = 1; i < N; i++) if (i !== 5) b.within(frame(pol((i / N) * TAU, ring - 0.12, P), (i / N) * TAU + Math.PI), () => { base(k, 4, 0.66, 0.66, 2760 + i * 3); b.within(frame(v3(0, 0.66, 0)), () => forebear(k, 4, 1.42, i, 2780 + i)); });
  // Der erste Ahne hinten, höher als alle
  b.within(frame(v3(0, P, -ring + 0.02)), () => { base(k, 4, 0.92, 0.66, 2800); b.within(frame(v3(0, 0.66, 0)), () => { base(k, 4, 0.72, 0.5, 2803); b.within(frame(v3(0, 0.5, 0)), () => A.figure(b, new THREE.Matrix4(), 1.6, 2806, { skin: new THREE.Color(0xd09050), robe: new THREE.Color(0xf0c070), cloak: new THREE.Color(0xe0a860), hair: new THREE.Color(0x8a5a34), skinMat: far ? m.wood : m.gold, robeMat: far ? m.wood : m.gold, pose: 'staff' })); }); });
  paint(k, 3, far ? m.wood : m.gold, () => new THREE.Color(A.GOLD));
  if (!far) for (let i = 1; i < N - 1; i++) { const p = pol(((i + 0.5) / N) * TAU, ring, P + H - 0.3), e = pol(((i + 1.5) / N) * TAU, ring, P + H - 0.3); A.garland(b, m, p, e, 0.24, pol(((i + 1) / N) * TAU, 1, 0), 2820 + i * 20); }
  table(k, 3, -ring + 0.95, 2840); altar(k, 3, 2850); guards(k, 3);
  for (const s of [-1, 1]) A.amphora(b, m, pol(s * 0.95, 2.05, P), 0.62, 2860 + s);
}

// ── Stufe 4: gotischer Bogenring ────────────────────
function cloister(k: Kits) {
  const { b, M, G, far } = k, { m } = M, { P, ring } = q(4), H = 2.95, T = 0.34, { c } = stoneOf(k, 5), y0 = P + H, W = sideWidth(ring);
  ground(k, 4); platform(k, 4, 2900);
  const gap = { x: 0, y: 0, w: 1.62, h: 2.62, arch: 'point' as const, kind: 'open' as const }, gw = W / 2 - 0.16, gh = 1.25;
  eachSide(b, ring, P + 0.012, (i, w) => {
    if (i === 0) return; // vorn offen: Zugang und Blick auf das Feuer
    wall(M, w, H, [{ ...gap, T }], 2930 + i, { dry: true }); b.within(frame(v3(0, 0, -T), Math.PI), () => wall(M, sideWidth(ring - T), H, [{ ...gap, T: 0.01 }], 2940 + i, { dry: true }));
    b.quad(m.stone, v3(-w / 2, H, 0), v3(w / 2, H, 0), v3(w / 2 - 0.14, H, -T), v3(-w / 2 + 0.14, H, -T), c(2950 + i)); cornice(M, w + 0.06, H - 0.12, 2955 + i, false, 0.1);
  });
  // Giebel mit goldenem Zeichen auf blauem und rotem Grund
  eachSide(b, ring - 0.03, y0, (i) => {
    if (i === 0) return;
    b.tri(m.stone, v3(-gw, 0, 0), v3(gw, 0, 0), v3(0, gh, 0), c(2960 + i), 1.6); b.tri(m.stone, v3(gw, 0, -T + 0.06), v3(-gw, 0, -T + 0.06), v3(0, gh, -T + 0.06), c(2960 + i), 1.6);
    for (const s of [-1, 1]) { b.beam(m.stone, v3(s * gw, 0.02, -T / 2 + 0.03), v3(0, gh + 0.04, -T / 2 + 0.03), 0.36, 0.12, c(2970 + i + s), { up: v3(s * 0.75, 0.66, 0), bevel: 0.12 }); crockets(G, v3(s * gw, 0.09, -T / 2 + 0.03), v3(0, gh + 0.1, -T / 2 + 0.03), v3(s * 0.75, 0.65, 0), 4, 0.12, 2980 + i + s); }
    finial(G, v3(0, gh + 0.05, -T / 2 + 0.03), 0.3, 2990 + i);
    for (const f of [0, 1]) b.within(f ? frame(v3(0, 0.27 + 0.0, -T + 0.05), Math.PI) : frame(v3(0, 0.27, 0.01)), () => { for (const [r, z, col] of [[0.36, 0.0, 0xf0c060], [0.31, 0.012, i % 2 ? 0xb8402e : 0x2f5f9e]] as const) b.within(frame(v3(0, 0, z), 0, Math.PI / 2), () => b.lathe(m.stone, [[r, -0.02], [r, 0.006], [0.001, 0.007]], far ? 10 : 24, () => new THREE.Color(col))); });
  });
  paint(k, 4, far ? m.stone : m.gold, () => new THREE.Color(A.GOLD));
  // Strebepfeiler mit Fialen, davor außen, innen Könige unter Baldachinen
  for (let i = 0; i < 8; i++) {
    const w = ((i + 0.5) / 8) * TAU, p = corner(ring, i, 0);
    b.within(frame(p, w), () => { b.slab(m.stone, -0.2, 0.2, P * 0.4, P + 1.5, -0.2, 0.3, c(3000 + i), { bev: 0.03 }); b.slab(m.stone, -0.24, 0.24, P + 1.5, P + 1.6, -0.2, 0.34, c(3005 + i), { bev: 0.04, under: true }); b.slab(m.stone, -0.17, 0.17, P + 1.6, y0 - 0.06, -0.2, 0.2, c(3010 + i), { bev: 0.02 }); b.slab(m.stone, -0.25, 0.25, y0 - 0.06, y0 + 0.1, -0.32, 0.25, c(3015 + i), { bev: 0.04, under: true }); pinnacle(G, v3(0, y0 + 0.1, -0.03), 0.34, 1.9, 3020 + i); });
    if (i === 3 || i === 4 || i === 0 || i === 7) continue;
    b.within(frame(pol(w, ring - 0.3, P), w + Math.PI), () => { base(k, 5, 0.5, 0.62, 3040 + i * 3); b.within(frame(v3(0, 0.62, 0)), () => forebear(k, 5, 1.45, i, 3060 + i)); b.beam(m.stone, v3(0, 2.3, -0.06), v3(0, 2.42, -0.06), 0.46, 0.42, c(3070 + i), { bevel: 0.15 }); b.beam(m.stone, v3(0, 2.42, -0.06), v3(0, 2.95, -0.06), 0.36, 0.34, c(3075 + i), { bevel: 0, w1: 0.02, h1: 0.02 }); });
  }
  // Totenleuchte: hoher Schrein mit Licht hinter Glas, darunter der Urahn mit Krone
  const z = -ring + 1.02, e = 0.56, h1 = 2.55; b.within(frame(v3(0, P, z)), () => {
    b.slab(m.stone, -e - 0.16, e + 0.16, 0, 0.2, -e - 0.16, e + 0.16, c(3080), { bev: 0.03 }); b.slab(m.stone, -e, e, 0.2, 0.62, -e, e, c(3081), { bev: 0.03 });
    b.within(frame(v3(0, 0.62, 0)), () => forebear(k, 5, 1.62, 0, 3084));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.within(frame(v3(sx * (e - 0.1), 0, sz * (e - 0.1))), () => b.lathe(m.stone, [[0.13, 0.62], [0.08, 0.76], [0.08, h1 - 0.16], [0.14, h1]], far ? 5 : 10, () => c(3086 + sx)));
    b.slab(m.stone, -e - 0.1, e + 0.1, h1, h1 + 0.2, -e - 0.1, e + 0.1, c(3088), { bev: 0.04, under: true });
    for (let f = 0; f < 4; f++) b.within(frame(v3(0, h1 + 0.2, 0), (f * Math.PI) / 2), () => { const g = e * 0.78; b.slab(m.stone, -g - 0.02, -g * 0.62, 0, 1.16, g - 0.12, g + 0.04, c(3090 + f), { bev: 0.01 }); b.slab(m.stone, g * 0.62, g + 0.0, 0, 1.16, g - 0.12, g + 0.036, c(3094 + f), { bev: 0.01 }); b.slab(m.stone, -0.03, 0.03, 0.1, 1.0, g - 0.05, g + 0.03, c(3098 + f), { bev: 0 }); b.slab(m.stone, -g * 0.62, g * 0.62, 0, 0.12, g - 0.12, g + 0.03, c(3100 + f), { bev: 0 }); b.slab(m.stone, -g * 0.62, g * 0.62, 1.0, 1.16, g - 0.12, g + 0.03, c(3104 + f), { bev: 0 }); });
    // Das ewige Licht steht offen in der Laterne
    b.lathe(far ? m.stone : m.gold, [[0.16, h1 + 0.2], [0.05, h1 + 0.27], [0.05, h1 + 0.42], [0.2, h1 + 0.56], [0.2, h1 + 0.6], [0.001, h1 + 0.54]], far ? 6 : 16, () => new THREE.Color(A.GOLD)); b.blob(m.stone, v3(0, h1 + 0.76, 0), 0.11, 0.22, 0.11, new THREE.Color(0xffa53c), 1, 1, 0.02, far ? 6 : 12, far ? 4 : 8);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) pinnacle(G, v3(sx * (e - 0.02), h1 + 0.2, sz * (e - 0.02)), 0.2, 1.45, 3110 + sx + sz * 2);
    b.slab(m.stone, -e, e, h1 + 1.36, h1 + 1.48, -e, e, c(3115), { bev: 0.03, under: true }); b.within(frame(v3(0, h1 + 1.48, 0)), () => pyramidRoof(M, e, 1.75, 3120, { tones: SLATE, w: 0.17, e: 0.2, mat: m.stone })); finial(G, v3(0, h1 + 3.2, 0), 0.42, 3122, far ? m.stone : m.gold, new THREE.Color(A.GOLD));
  });
  table(k, 4, z + 1.02, 3130); altar(k, 4, 3140); guards(k, 4)
}

// ── Stufe 5: Bogenring mit Galerie und Kuppelschrein ─
function rotunda(k: Kits) {
  const { a, b, S, far } = k, { m, r } = S, { P, ring } = q(5), H = 2.86, T = 0.32, { c } = stoneOf(k, 6), yb = P + H + CORNICE_H;
  ground(k, 5); platform(k, 5, 3200);
  eachSide(b, ring, P, (i, w) => {
    if (i === 0) return; // vorn offen
    const x = w * 0.235; arcade(b, r, -w / 2, w / 2, H, T, [{ x: -x, r: 0.5 }, { x, r: 0.5 }], 1.66, 3220 + i * 7);
    for (const s of [-1, 0, 1]) for (const zz of [0.03, -T - 0.03]) if (!far || zz > 0) slimColumn(S, v3(s * (w / 2 - 0.05), 0, zz), H, 0.085, 3225 + i + s);
    b.within(frame(v3(0, H, 0)), () => starCornice(S, w, 0, 3240 + i, { corner: 0.15, stars: 0.5 }));
    for (const f of [0, 1]) b.within(f ? frame(v3(0, 2.42, -T - 0.004), Math.PI, Math.PI / 2) : frame(v3(0, 2.42, 0.006), 0, Math.PI / 2), () => b.lathe(m.stone, [[0.28, 0], [0.28, 0.012], [0.001, 0.014]], far ? 10 : 26, () => tone(REN_BLUE)));
  });
  paint(k, 5, far ? m.wood : r.brass, () => tone(REN_GOLD));
  // Umgang auf den Bögen: Boden, Balustrade außen und innen, an den Ecken Ahnen
  eachSide(b, ring + 0.06, 0, (i, w) => { if (i) { const w0 = sideWidth(ring - 0.62), d = -0.68; for (const [y, f] of [[yb + 0.008, 1], [yb - 0.24, -1]]) { const p = [v3(-w / 2, y, 0), v3(w / 2, y, 0), v3(w0 / 2, y, d), v3(-w0 / 2, y, d)]; if (f < 0) p.reverse(); b.quad(m.stone, p[0], p[1], p[2], p[3], c(3250 + i), 1.6); } b.quad(m.stone, v3(w0 / 2, yb - 0.24, d), v3(-w0 / 2, yb - 0.24, d), v3(-w0 / 2, yb, d), v3(w0 / 2, yb, d), c(3255 + i), 1.6); } });
  for (const s of [-1, 1]) { const p = corner(ring - 0.27, s < 0 ? 7 : 0, 0); b.within(frame(p, s * 0.39), () => b.slab(m.stone, -0.24, 0.24, P, yb, -0.3, 0.26, c(3258 + s), { bev: 0.03 })); }
  for (let i = 0; i < 8; i++) {
    if (i < 7) balustrade(S, corner(ring - 0.06, i, yb), corner(ring - 0.06, i + 1, yb), 3260 + i, { h: 0.56, ends: [false, false], gap: 0.3 });
    const w = ((i + 0.5) / 8) * TAU; b.within(frame(corner(ring - 0.12, i, yb), w), () => { base(k, 6, 0.44, 0.7, 3270 + i * 3); b.within(frame(v3(0, 0.7, 0)), () => forebear(k, 6, 1.3, i, 3280 + i)); });
  }
  // Kuppelschrein hinten, höher als der Ring, darin der vergoldete Urahn
  const z = -ring + 0.98, R0 = 0.92, h = 4.35; b.within(frame(v3(0, P, z)), () => {
    b.lathe(m.stone, [[R0 + 0.26, 0], [R0 + 0.26, 0.14], [R0 + 0.12, 0.16], [R0 + 0.12, 0.3], [0.001, 0.3]], far ? 14 : 36, (_q, i) => c(3300 + i)); b.within(frame(v3(0, 0.3, 0)), () => { base(k, 6, 0.8, 0.7, 3303); b.within(frame(v3(0, 0.7, 0)), () => A.figure(b, new THREE.Matrix4(), 1.95, 3306, { skin: tone(0xe8b050), robe: tone(0xf2c14e), cloak: tone(0xe0a040), hair: tone(0xb8822e), skinMat: far ? m.wood : r.brass, robeMat: far ? m.wood : r.brass, pose: 'staff' })); });
    for (let i = 0; i < 6; i++) { const p = pol(((i + 0.5) / 6) * TAU, R0 - 0.06, 0.3); A.column(b, a.m, p.x, p.z, 0.3, h - 0.3, 0.12, 3310 + i, 12); }
    b.lathe(m.stone, [[R0 - 0.2, h], [R0 + 0.06, h], [R0 + 0.06, h + 0.14], [R0 + 0.02, h + 0.16], [R0 + 0.02, h + 0.4], [R0 + 0.22, h + 0.46], [R0 + 0.24, h + 0.58], [R0, h + 0.6]], far ? 14 : 40, (_q, i) => (i === 3 || i === 4 ? tone(REN_BLUE) : c(3320 + i))); b.lathe(m.plaster, [[R0 - 0.2, h], [R0 * 0.5, h + 0.34], [0.001, h + 0.42]].reverse() as Array<[number, number]>, far ? 8 : 20, () => tone(0xf6e6c4));
    if (!far) for (let i = 0; i < 12; i++) b.within(frame(pol((i / 12) * TAU, R0 + 0.024, h + 0.28), (i / 12) * TAU), () => b.blob(r.brass, v3(0, 0, 0), 0.06, 0.06, 0.02, tone(REN_GOLD), i, 1, 0, 8, 5));
    b.within(frame(v3(0, h + 0.58, 0)), () => { dome(S, R0 + 0.02, 1.0, 8, 3330); b.within(frame(v3(0, 0.98, 0)), () => domeLantern(S, 0.24, 0.5, 3340)); });
  });
  table(k, 5, z + 1.42, 3350); altar(k, 5, 3360); guards(k, 5);
}

const front = (tier: number): StageSpec['work'] => { const { R, P, fire } = q(tier), z = FIRE.z + fire * 1.62 + (tier > 3 ? 0.24 : 0) + 0.34; return [{ at: [0, z], y: P, face: Math.PI, job: 'legt Holz ins Feuer der Ahnen', path: [[0, R + 0.1], [0, z]] }]; };
const stage = (tier: number, build: (k: Kits) => void, bowl: V, len: number): StageSpec => {
  const { P, fire, lift } = q(tier), at = FIRE.clone().setY(P + lift + HEARTH_Y[style(tier)] - 0.05), burn = openFire(at, fire * 1.3, 1.75 + tier * 0.22, { light: 10 + tier, seed: 200 + tier });
  return { key: `ahnenfeuer-${tier}`, distance: 48 + tier * 4, build, moving: [censer(tier, bowl, len)], work: front(tier), effects: (g, d, an, kit) => { burn(g, d, an); glow(tier)(g, d, an, kit); } };
};
export const AHNENFEUER_STUFEN: Stages = {
  2: stage(2, graveCircle, v3(0, Q[0].P + 2.5, -Q[0].ring + 0.62), 1.25),
  3: stage(3, colonnade, v3(0, Q[1].P + 2.75, -Q[1].ring + 0.55), 0.7),
  4: stage(4, cloister, v3(0, Q[2].P + 2.55, -Q[2].ring + 1.02 + 0.45), 0.6),
  5: stage(5, rotunda, v3(0, Q[3].P + 4.6, -Q[3].ring + 0.98 + 0.62), 1.6),
};
