// Gemeinsame Teile der Lager in der Urzeit (Werkzeug, Holz, Stein, Schilf, Waffen), Farben und Handgriffe aus `urzeit.ts`.
// Die Familie erkennt man am Zeichenpfahl (oben ein echtes Stück der Ware, darunter ein bemaltes Banner), an Gabelpfosten, Fackel und Hof;
// Dach und Bauweise sind je Lager anders. Die Ware liegt im Lager selbst (`stock`) und wird mit dem Füllstand mehr oder weniger:
// leer, 25, 50, 75, 100 %. Haus und Ware sind zwei getrennte Modelle, bei neuem Füllstand entsteht nur die Ware neu.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { FillStage } from '../../data/map';
import { live, type Anim } from '../models';
import { DetailModel, keepOnly } from './detail';
import { hash01, type BauKit } from './kit';
import { banner, flicker, PAINT_WHITE, torch, torchFlames, type BannerStyle } from './krieger';
import { frame, PartBin, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { bark, dressYard, FRESH, hide, OCHRE, peeled, ROPE, STRAW, UrzeitBuilder, urzeitMaterials, yard, type RoofSurface } from './urzeit';

const { lerp, clamp } = THREE.MathUtils;

// ── Rahmen: Hof, Zeichenpfahl, Fackeln, Bewegung ────

export interface StoreSpec {
  key: string;
  /** Radius des Hofs = Fußabdruck des Modells. */
  R: number;
  sign: V; signH: number; style: BannerStyle;
  torches: V[];
  /** Hält Kiesel und Gras von Bauteilen fern. */
  free: (x: number, z: number) => boolean;
  /** Haus, Hof und Werkzeug: alles, was auch im leeren Lager steht. */
  parts: (t: UrzeitBuilder) => void;
  /** Die Ware, `fill` = 0 (leer) … 1 (voll). Bleibt innerhalb des Fußabdrucks von `parts`, sonst ändert sich die Größe des Hauses. */
  stock: (t: UrzeitBuilder, fill: number) => void;
  /** Zeichen auf dem Pfahl; Ursprung = Pfahlspitze. */
  emblem: (t: UrzeitBuilder) => void;
  /** Weitere bewegte Teile, je Teil eine Gruppe mit Drehpunkt `at`. */
  moving?: Array<{ name: string; at: V; build: (t: UrzeitBuilder) => void; move: (o: THREE.Object3D, t: number) => void }>;
}

const rimOf = (R: number) => (a: number) => R - 0.22 + 0.07 * Math.sin(a * 3 + R) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 301) - 0.5) * 0.35;

/** So viele von `n` Stücken sind bei Füllstand `fill` (0…1) da; mindestens eins, solange das Lager nicht leer ist. */
export const stocked = (n: number, fill: number) => (fill > 0 ? Math.max(1, Math.round(n * fill)) : 0);

/** Eine Fassung des leeren Lagers, Ursprung = Mitte am Boden. */
function houseModel(kit: BauKit, far: boolean, s: StoreSpec): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far), rim = rimOf(s.R);
  yard(t, s.R, rim);
  s.parts(t);
  signPole(t, s.sign, s.signH, s.R * 100, s.emblem);
  s.torches.forEach((p, i) => torch(t, p, s.R * 90 + i * 5));
  // Vorn kein Gras: Dort ist der Eingang
  dressYard(t, s.R, rim, 80, 70, (x, z) => (Math.hypot(x, z) < s.R * 0.8 || z < s.R * 0.45) && s.free(x, z));
  const g = t.b.build([m.soil]);
  const part = (name: string, at: V, build: (q: UrzeitBuilder) => void) => {
    const q = new UrzeitBuilder(m, !far, far);
    build(q);
    const o = q.b.build();
    o.name = name;
    o.position.copy(at);
    g.add(o);
  };
  part('banner', s.sign.clone().add(v3(0, s.signH - 0.5, 0.15)), (q) => banner(q, 0.8, 1.15, s.style, s.R * 80));
  for (const p of s.moving ?? []) part(p.name, p.at, p.build);
  if (!far) torchFlames(g, m, s.torches);
  return g;
}

/** Nur die Ware eines Lagers. */
function stockModel(kit: BauKit, far: boolean, s: StoreSpec, fill: FillStage): THREE.Group {
  const t = new UrzeitBuilder(urzeitMaterials(kit, far), !far, far);
  s.stock(t, fill / 100);
  return t.b.build();
}

/** Eine Fassung eines Lagers samt Ware. */
export function storeModel(kit: BauKit, far: boolean, s: StoreSpec, fill: FillStage = 100): THREE.Group {
  return new THREE.Group().add(houseModel(kit, far, s), stockModel(kit, far, s, fill));
}

/** Lager fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle; Banner und Fackeln bewegen sich, nachts liegt ihr Schein auf dem Hof. */
export function buildStore(kit: BauKit, daylight: DaylightState, anims: Anim[], s: StoreSpec, fill: FillStage = 100): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, `${s.key}-1`, (far) => houseModel(kit, far, s), 58);
  const ware = `${s.key}-ware-`, stock = new DetailModel(kit, ware + fill, (far) => stockModel(kit, far, s, fill), 58);
  keepOnly(kit, ware, ware + fill);
  for (const o of [model, stock]) { live(o); g.add(o); }
  anims.push((t) => {
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5 + s.R) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    s.torches.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
    for (const p of s.moving ?? []) for (const o of model.parts(p.name)) p.move(o, t);
  });
  torchGlow(g, kit, daylight, s.torches);
  return g;
}

/** Nachts der Lichtkreis der Fackeln auf dem Boden, ohne echte Lichtquelle (viele Gebäude wären sonst teuer). */
export function torchGlow(g: THREE.Group, kit: BauKit, daylight: DaylightState, torches: V[]) {
  const glow = daylight.nightGlow;
  if (glow <= 0.12) return;
  const m = urzeitMaterials(kit, false), b = new PartBin();
  for (const p of torches) b.within(frame(p), () => {
    b.grid(m.flame, range(0, TAU, 24), range(0.001, 1, 6), (a, k) => ({ p: pol(a, k * 2.4, 0.05), uv: [0, 0], c: new THREE.Color(0xff9a40), a: 0.6 * glow * (1 - k) * (1 - k) }), { closed: true, flip: true });
  });
  const halo = b.build([m.flame]);
  halo.traverse((o) => { o.receiveShadow = false; });
  live(halo);
  g.add(halo);
}

/** Bemalter Pfahl mit dem Zeichen des Lagers auf der Spitze. */
export function signPole(t: UrzeitBuilder, at: V, H: number, seed: number, emblem: (t: UrzeitBuilder) => void) {
  const { m, hi } = t, ochre = new THREE.Color(OCHRE), white = new THREE.Color(PAINT_WHITE), y0 = H * 0.36;
  t.log(at.clone().setY(-0.05), at.clone().setY(H), 0.105, 0.078, {
    mat: m.wood, tint: peeled(seed), seed, seg: 14, rings: 12, ground: true, knots: 2, bend: 0.012, stops: hi ? [0, 0.01, 0.17, 0.18, 0.35, 0.36].map((d) => y0 + d) : [],
    paint: (y) => (y > y0 + 0.005 && y < y0 + 0.355 ? (y > y0 + 0.175 ? white : ochre) : null),
  });
  t.coil(at.clone().setY(H - 0.5), v3(0, 1, 0), 0.088, 6, 0.018, seed);
  for (let i = 0; i < (hi ? 8 : 2); i++) t.pebble(pol((i / 8) * TAU, 0.2, 0.05).add(at), 0.12, 0.09, 0.1, seed + i);
  t.b.within(frame(at.clone().setY(H)), () => emblem(t));
}

// ── Tragwerk ────────────────────────────────────────

/** Gabelpfosten: Stamm mit zwei Ästen, in deren Gabel auf Höhe `h` ein Balken liegt; `across` = Richtung der Gabel. */
export function forkPost(t: UrzeitBuilder, at: V, h: number, r: number, across: V, seed: number, peel = false, stones = true) {
  const { m, hi } = t, top = at.clone().setY(at.y + h - r * 1.5), o = { mat: peel ? m.wood : m.bark, tint: peel ? peeled(seed) : bark(seed) };
  t.log(at.clone().setY(at.y - 0.05), top, r * 1.12, r, { ...o, seed, seg: 11, rings: 7, knots: 2, ground: at.y < 0.1 });
  for (const s of [-1, 1]) t.log(top.clone().add(v3(0, -r * 0.7, 0)).addScaledVector(across, s * r * 0.15), top.clone().addScaledVector(across, s * r * 2.1).add(v3(0, r * 3.4, 0)), r * 0.78, r * 0.55, { ...o, seed: seed + s, seg: 9, rings: 3 });
  if (hi && stones && at.y < 0.1) for (let i = 0; i < 5; i++) t.pebble(pol(i * 1.26 + seed, r * 1.6, 0.04).add(at), 0.1, 0.075, 0.085, seed + i);
}

/** Runder Balken mit Bünden an den Stellen `ties` (0…1). */
export function pole(t: UrzeitBuilder, p: V, q: V, r: number, seed: number, o: { peel?: boolean; ties?: number[]; bend?: number } = {}) {
  const peel = o.peel ?? true;
  t.log(p, q, r, r * 0.9, { mat: peel ? t.m.wood : t.m.bark, tint: peel ? peeled(seed) : bark(seed), seed, seg: 9, rings: 6, bend: o.bend });
  for (const k of o.ties ?? []) t.coil(p.clone().lerp(q, k), q.clone().sub(p), r * 1.06, 4, 0.014, seed + k * 9);
}

/** Ebene Dachfläche: `a`/`b` = Traufe links/rechts (von außen gesehen), `c`/`d` = First links/rechts; `sag` lässt sie zwischen `n` Sparren durchhängen. */
export function planeRoof(a: V, b: V, c: V, d: V, sag = 0, n = 1): RoofSurface & { nrm: V } {
  const nrm = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  const f = (u: number, k: number, lift = 0) => a.clone().lerp(b, u).lerp(c.clone().lerp(d, u), k).addScaledVector(nrm, lift - sag * Math.pow(Math.sin(u * n * Math.PI), 2) * Math.sin(clamp(k, 0, 1) * Math.PI));
  return Object.assign(f, { nrm });
}

/** Sparren unter einer Dachfläche. */
export function rafters(t: UrzeitBuilder, roof: RoofSurface, n: number, drop: number, seed: number) {
  const N = t.hi ? n : 2;
  for (let i = 0; i <= N; i++) { const u = lerp(0.03, 0.97, i / N); t.log(roof(u, -0.015, -drop), roof(u, 1, -drop), 0.048, 0.04, { mat: i % 2 ? t.m.wood : t.m.bark, tint: i % 2 ? peeled(seed + i) : bark(seed + i), seed: seed + i, seg: 8, rings: 5 }); }
}

/** Dach aus großen, überlappenden Rindenplatten; `len` = Länge der Traufe, `slope` = Länge der Schräge. */
export function barkRoof(t: UrzeitBuilder, roof: RoofSurface, len: number, slope: number, courses: number, cols: number, seed: number) {
  const { b, m, hi } = t, BARKS = [0xd3a67c, 0xba8a62, 0xe0bb92, 0xc6a184];
  b.grid(m.bark, range(0, 1, hi ? 14 : 2), range(0, 1, hi ? 6 : 1), (u, k) => ({ p: roof(u, k, -0.02), uv: [u * len * 1.6, k * slope], c: new THREE.Color(0xc79a70), s: 0.85 }), { flip: true });
  for (let j = 0; j < courses; j++) for (let i = 0; i < cols; i++) {
    const s = seed + j * 40 + i * 3, shift = (j % 2) * 0.5, e = (q: number) => clamp((q + (hash01(seed + j * 40 + Math.round(q * 2) * 7) - 0.5) * 0.3 - shift * 0.99) / (cols - 0.5), 0, 1);
    const u0 = e(i), u1 = e(i + 1);
    if (u1 - u0 < 0.01) continue;
    const k0 = j / courses - (hash01(s) - 0.3) * 0.05, k1 = Math.min(1.01, (j + 1.32) / courses), c = shade(BARKS[Math.floor(hash01(s + 1) * 4)], s, 0.1), side = (i % 2) * 0.016;
    const at = (q: number, v: number, dl = 0) => roof(lerp(u0, u1, q) + (hi ? 0.004 * Math.sin(v * 9 + s) : 0), lerp(k0 - (hi ? 0.014 * Math.sin(q * 8 + s) : 0), k1, v), 0.022 + side + 0.06 * (1 - v) + 0.035 * Math.sin(q * Math.PI) + dl);
    b.grid(m.bark, range(0, 1, hi ? 8 : 1), range(0, 1, hi ? 4 : 1), (q, v) => ({ p: at(q, v), uv: [hash01(s) + q * (u1 - u0) * len * 1.7, hash01(s + 2) + v * 0.8], c, s: v > 0.7 ? 0.8 : 1 }));
    // helle Bruchkante unten
    b.grid(m.wood, range(0, 1, hi ? 8 : 1), [0, 1], (q, w) => ({ p: at(q, 0, w ? 0 : -0.045), uv: [q, w * 0.05], c: shade(0xe9bf8e, s, 0.1) }));
    for (const q of [0, 1]) if (hi) b.grid(m.wood, [0, 1], range(0, 1, 4), (w, v) => ({ p: at(q, v, (q ? w : 1 - w) * -0.035), uv: [w * 0.05, v], c: shade(0xcf9d6e, s, 0.1) }));
  }
}

export type Pelt = [u: number, k: number, w: number, h: number, turn: number, tones: [number, number, number]];
/** Dach aus vernähten Häuten, darüber einzelne Felle mit Haaren; Saum unten mit Lederfransen. */
export function hideRoof(t: UrzeitBuilder, roof: RoofSurface & { nrm: V }, len: number, slope: number, seed: number, pelts: Pelt[], hairs = 1500) {
  const { b, m, hi } = t, TAN = [0xf6d9ac, 0xe9bf8a, 0xfdebc8, 0xdfac76], n = Math.max(3, Math.round(len / 0.95));
  const cell = (u: number, k: number) => { const row = k > 0.5 ? 1 : 0, q = u * n + row * 0.45; return { row, i: Math.floor(q), f: Math.min(q % 1, 1 - (q % 1), Math.abs(k - 0.5) * 2.4) }; };
  const us = range(0, 1, hi ? n * 12 : n * 2), ks = range(0, 1, hi ? 14 : 2);
  b.grid(m.hide, us, ks, (u, k) => {
    const c = cell(Math.min(u, 0.999), k), w = hi ? 0.9 + 0.18 * soft(u * len * 3 + seed, k * slope * 3 + 5, 305) : 1;
    return { p: roof(u, k, hi ? 0.02 + 0.014 * soft(u * len * 5, k * 9 + seed, 306) : 0.02), uv: [u * len, k * slope], c: new THREE.Color(TAN[Math.floor(hash01(seed + c.i * 3 + c.row * 31) * 4)]).lerp(new THREE.Color(0xb57f4b), hi ? 0.45 * Math.exp(-c.f / 0.05) : 0).multiplyScalar(w) };
  });
  b.grid(m.hide, hi ? range(0, 1, n * 3) : [0, 1], hi ? range(0, 1, 5) : [0, 1], (u, k) => ({ p: roof(u, k, -0.012), uv: [u * len, k * slope], c: new THREE.Color(0xd2a676) }), { flip: true });
  const x = roof(1, 0).sub(roof(0, 0)).normalize(), y = roof.nrm.clone().cross(x);
  for (const [i, [u, k, w, h, turn, tones]] of pelts.entries()) {
    const c = Math.cos(turn), s = Math.sin(turn), X = x.clone().multiplyScalar(c).addScaledVector(y, s), Y = y.clone().multiplyScalar(c).addScaledVector(x, -s);
    hide(t, w, h, tones, seed + i * 11, { hairs, ties: false, warp: (px, py) => new THREE.Matrix4().makeBasis(X, Y, roof.nrm).setPosition(roof(u + (px * c - py * s) / len, k + (px * s + py * c) / slope, 0.035)) });
  }
  if (!hi) return;
  for (let i = 0; i < len * 24; i++) {
    const q = hash01(seed + i), p = roof((i + q * 0.6) / (len * 24), 0.004, 0.018);
    t.blade(m.hide, p, v3((q - 0.5) * 0.25, -1, 0).normalize(), 0.11 + hash01(i) * 0.08, 0.034, roof.nrm, shade(i % 5 ? 0xd59a60 : OCHRE, i, 0.12), 0.95, 1.05);
  }
}

/** Trockenmauer aus einzelnen Feldsteinen entlang `path(0…1)`; `side(k)` = Querrichtung, `h(k)` = Höhe, `size` = Maßstab der Steine. */
export function dryWall(t: UrzeitBuilder, path: (k: number) => V, side: (k: number) => V, len: number, h: (k: number) => number, thick: number, seed: number, size = 1) {
  const { b, m, hi } = t, course = (hi ? 0.185 : 0.3) * size, step = (hi ? 0.31 : 0.56) * size, TONES = [0xdcc6a4, 0xcab698, 0xe8d0a6, 0xbdb0a0, 0xd8b890];
  // dunkler Kern, damit man nicht durch die Fugen sieht
  for (const s of [-1, 1]) b.grid(m.stone, range(0, 1, Math.ceil(len / 0.5)), [0, 0.86], (k, y) => ({ p: path(k).addScaledVector(side(k), s * thick * 0.27).setY(y * h(k)), uv: [k * len, y], c: new THREE.Color(0x9a8262) }), { flip: s > 0 });
  const H = Math.max(...range(0, 1, 12).map(h));
  for (let j = 0; j * course < H; j++) {
    // Steine verschieden breit, damit keine durchgehenden Fugen entstehen
    for (let x = hash01(seed + j) * -0.2, i = 0; x < len - step * 0.3; i++) {
      const s = seed + j * 211 + i * 3, W = step * (0.72 + hash01(s) * 0.66), k = clamp((x + W / 2) / len, 0, 1), top = (j + 1.35) * course > h(k);
      x += W;
      if ((j + 0.45) * course > h(k)) continue;
      const d = side(k), w = (W / 2) * 1.1;
      b.within(frame(path(k).setY((j + 0.5) * course + (hash01(s + 4) - 0.5) * 0.02), Math.atan2(d.x, d.z) + (hash01(s + 5) - 0.5) * 0.24, 0, (hash01(s + 6) - 0.5) * 0.12), () =>
        b.blob(m.stone, v3(0, 0, (hash01(s + 7) - 0.5) * 0.05), w, course * (top ? 0.64 : 0.6), (thick / 2) * (1 - j * 0.03), shade(TONES[Math.floor(hash01(s + 2) * 5)], s, 0.1), s, 0.74, hi ? 0.045 : 0, 11, 6));
    }
  }
}

/** Flechtwand aus Ruten um Pflöcke entlang `path(0…1)`, von beiden Seiten geflochten; `side(k)` = Querrichtung. */
export function wattle(t: UrzeitBuilder, path: (k: number) => V, side: (k: number) => V, len: number, h: number, seed: number) {
  const { b, m, hi } = t, n = Math.max(2, Math.round(len / 0.24)), rows = Math.round(h / 0.05);
  for (const f of [-1, 1]) b.grid(m.wood, range(0, 1, hi ? n * 4 : Math.ceil(n / 2)), hi ? range(0, rows, rows * 2) : [0, rows], (k, y) => {
    const wave = hi ? Math.sin(k * n * Math.PI + Math.floor(y) * Math.PI) * Math.sin((y % 1) * Math.PI) : 0;
    return { p: path(k).addScaledVector(side(k), f * 0.016 + wave * 0.024).setY((y / rows) * h), uv: [y * 0.05, k * len], c: shade(0xd8a868, seed + Math.floor(y), 0.16), s: hi ? 0.8 + f * wave * 0.2 - (y % 1 === 0 ? 0.22 : 0) : 0.85 };
  }, { flip: f < 0 });
  if (hi) for (let i = 0; i <= n; i++) t.log(path(i / n).setY(0), path(i / n).setY(h + 0.05 + hash01(seed + i) * 0.05), 0.024, 0.021, { mat: m.wood, tint: peeled(seed + i), seed: seed + i, seg: 6, rings: 2 });
}

/** Haufen aus einzelnen Stücken: `put` setzt Stück `i` an `p`, `k` = 0 unten … 1 oben. */
export function heap(t: UrzeitBuilder, at: V, R: number, H: number, size: number, core: number, seed: number, put: (p: V, i: number, k: number) => void) {
  const { b, m, hi } = t;
  b.within(frame(at), () => {
    b.lathe(m.stone, [[R * 0.92, 0], [R * 0.6, H * 0.42], [R * 0.22, H * 0.74], [0.001, H * 0.82]], 18, () => new THREE.Color(core));
    let i = 0;
    const s = hi ? size : size * 1.8;
    for (let y = 0; y < H * 0.95; y += s * 0.72) {
      const k = y / H, r = R * (1 - k), n = Math.max(1, Math.round((TAU * r) / (s * 0.98)));
      for (let q = 0; q < n; q++, i++) { const a = ((q + (i % 2) * 0.4 + hash01(seed + i) * 0.35) / n) * TAU; put(pol(a, r * (0.94 + hash01(seed + i + 5) * 0.1), y + s * 0.3), i, k); }
    }
  });
}

// ── Holz, Schilf, Seil ──────────────────────────────

/** Gespaltenes Scheit entlang Z: außen Rinde, zwei helle Spaltflächen; (x, y) = Kante des Keils, `rot` = Drehung. */
export function split(t: UrzeitBuilder, x: number, y: number, z0: number, z1: number, r: number, rot: number, seed: number) {
  const { b, m, hi } = t, w = 1.15 + hash01(seed) * 0.4, n = hi ? 3 : 1, c = shade(FRESH, seed, 0.12), rind = bark(seed + 1);
  const pts = [v3(x, y, 0), ...range(rot, rot + w, n).map((a) => v3(x + Math.cos(a) * r, y + Math.sin(a) * r, 0))];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], skin = i > 0 && i < pts.length - 1;
    b.quad(skin ? m.bark : m.wood, p.clone().setZ(z0), q.clone().setZ(z0), q.clone().setZ(z1), p.clone().setZ(z1), skin ? rind : c, 0.8, [hash01(seed + i), hash01(seed)]);
  });
  for (const [z, s] of [[z1, 1], [z0, -1]] as const) for (let i = 1; i < pts.length - 1; i++) for (const p of s > 0 ? [pts[0], pts[i], pts[i + 1]] : [pts[0], pts[i + 1], pts[i]])
    b.vertex(m.end, p.clone().setZ(z), v3(0, 0, s), 0.5 + ((p.x - x) / r) * 0.46, 0.5 + ((p.y - y) / r) * 0.46, c);
}

export const REED = [0xf2d68c, 0xe4c578, 0xfae5aa, 0xd6c47c];
const GRAIN = [0xffd673, 0xf4c057, 0xffe597, 0xe8ae48];
export interface SheafOptions { plume?: boolean; cut?: boolean; heads?: number; blades?: number; ties?: number[]; /** Getreide statt Schilf: goldene Halme und Ähren. */ gold?: boolean; /** Sparsam für dichte Stapel, von denen man nur die Schnittflächen sieht. */ ends?: number; lean?: boolean }
/** Gebundene Schilfgarbe, Ursprung = Schnittfläche unten, wächst nach +Y. `heads` = Rohrkolben, `cut` zeigt die Halmenden. */
export function sheaf(t: UrzeitBuilder, h: number, r: number, seed: number, o: SheafOptions = {}) {
  const { b, m, hi } = t, ties = o.ties ?? [0.3, 0.6], top = o.plume ? 0.74 : 1, tone = (i: number) => shade((o.gold ? GRAIN : REED)[Math.floor(hash01(seed + i) * 4)], seed + i, 0.1);
  const rad = (k: number) => r * (1 - ties.reduce((s, c) => s + 0.2 * Math.exp(-Math.pow((k - c) / 0.07, 2)), 0) + Math.max(0, k - 0.62) * (o.plume ? 0.7 : 0));
  const ks = hi ? range(0, top, o.lean ? 5 : 14) : [0, top];
  b.grid(m.straw, range(0, TAU, hi ? (o.lean ? 11 : 16) : o.lean ? 5 : 6), [-1, ...ks, 2], (a, k) => {
    const end = k < 0 || k > 1, y = k < 0 ? 0 : k > 1 ? top : k, rr = end ? 0.001 : rad(y) * (hi ? 1 + 0.05 * Math.sin(a * 5 + seed) : 1);
    return { p: v3(Math.sin(a) * rr, y * h, Math.cos(a) * rr), uv: [a * r * 1.4, y * h * 1.1 + (end ? 0.1 : 0)], c: k < 0 || (o.cut && k === 0 && hi) ? new THREE.Color(!hi ? 0xf0d49a : o.lean ? 0xb98a48 : 0x9a6f3c) : tone(Math.floor(a * 2)).multiplyScalar(k > 1 ? 0.75 : 1) };
  }, { closed: true });
  if (!hi) {
    if (o.plume) b.lathe(m.straw, [[rad(top) * 0.9, top * h], [rad(top) * 1.25, h * 0.9], [0.001, h]], 18, (a) => tone(Math.floor(a) + 9));
    for (const c of ties) b.lathe(m.rope, [[rad(c) * 1.05, c * h - 0.03], [rad(c) * 1.05, c * h + 0.03]], o.lean ? 5 : 18, () => new THREE.Color(ROPE));
  }
  if (hi) for (const c of ties) t.coil(v3(0, c * h, 0), v3(0, 1, 0), rad(c) * 1.0, 4, 0.013, seed + c * 7);
  for (let i = 0; i < (hi ? o.blades ?? 90 : 0); i++) {
    const s = seed + 40 + i * 3, a = hash01(s) * TAU, k = hash01(s + 1) * top * 0.8, d = v3(Math.sin(a) * 0.05 + (hash01(s + 2) - 0.5) * 0.08, 1, Math.cos(a) * 0.05).normalize();
    t.blade(m.straw, pol(a, rad(k) * 1.02, k * h), d, h * 0.26, 0.016, v3(Math.sin(a), 0, Math.cos(a)), tone(i), 0.85, 1.12);
  }
  const ends = o.ends ?? (o.lean ? 68 : 100), e6 = o.lean ? 5 : 6;
  if (hi && o.cut) for (let i = 0; i < ends; i++) {
    // Halmenden: helle Ringe mit dunklem Loch
    const a = i * 2.4, q = Math.sqrt((i + 0.5) / ends) * rad(0) * 0.95, c = pol(a, q, -0.006 - hash01(seed + i) * 0.03), rr = r * (o.ends ? 0.99 / Math.sqrt(o.ends) : o.lean ? 0.12 : 0.092), n = v3(0, -1, 0), col = shade(0xffd890, seed + i, 0.14);
    for (let e = 0; e < e6; e++) for (const [p, k] of [[c, 0.42], [pol((e / e6) * TAU, rr, 0).add(c), 1], [pol(((e + 1) / e6) * TAU, rr, 0).add(c), 1]] as const) b.vertex(m.plant, p, n, 0, 0, col, k);
  }
  if (hi && o.plume) for (let i = 0; i < 150; i++) {
    const s = seed + 500 + i * 4, a = hash01(s) * TAU, q = Math.sqrt(hash01(s + 1)), p = pol(a, q * rad(top), (top - 0.05) * h), d = v3(Math.sin(a) * q * 0.36, 1, Math.cos(a) * q * 0.36).normalize();
    t.blade(i % 3 ? m.straw : m.plant, p, d, h * (0.2 + hash01(s + 2) * 0.13), 0.02 + (i % 3 ? 0 : 0.012), v3(Math.sin(a), 0.2, Math.cos(a)), i % 3 ? tone(i) : shade(o.gold ? (i % 2 ? 0xffcf5c : 0xf0b13e) : i % 2 ? 0xa9b45a : 0xc3c06a, i, 0.12), 0.8, 1.1);
  }
  for (let i = 0; i < (o.heads ?? 0); i += hi ? 1 : 3) {
    const s = seed + 900 + i * 3, a = i * 2.4 + seed, q = 0.25 + 0.6 * hash01(s), p = pol(a, q * rad(top) * 0.8, top * h * 0.9), e = p.clone().add(v3(Math.sin(a) * q * 0.2, h * (0.26 + hash01(s + 1) * 0.12), Math.cos(a) * q * 0.2)), d = e.clone().sub(p).normalize();
    cattail(t, p, e, d, s);
  }
}
/** Rohrkolben: Halm von `p` nach `e`, brauner Kolben, dünne Spitze. */
export function cattail(t: UrzeitBuilder, p: V, e: V, d: V, seed: number) {
  const { m } = t, ref = v3(1, 0, 0.2), at = (l: number) => e.clone().addScaledVector(d, l);
  t.tube(m.wood, [p, at(0.22)], (k) => 0.008 - k * 0.004, ref, shade(0xd3cf7e, seed), { sides: t.hi ? 5 : 3 });
  t.tube(m.stone, [at(-0.001), at(0), at(0.02), at(0.12), at(0.14), at(0.141)], (k) => (k < 0.1 || k > 0.95 ? 0.004 : 0.027), ref, shade(0x8a5230, seed, 0.12), { sides: t.hi ? 9 : 4 });
}

/** Schlitten aus zwei Kufen auf Rollen, vorn = +Z mit Zugseilen. */
export function sled(t: UrzeitBuilder, local: THREE.Matrix4) {
  const { b, m, hi } = t;
  b.within(local, () => {
    for (const [i, z] of [-0.55, -0.05, 0.5].entries()) t.log(v3(-0.55, 0.085, z), v3(0.55, 0.085, z), 0.085, 0.08, { mat: i % 2 ? m.wood : m.bark, tint: peeled(11700 + i), seed: 11700 + i, seg: 12 });
    for (const s of [-1, 1]) t.tube(m.wood, range(0, 1, hi ? 10 : 3).map((k) => v3(s * 0.33, 0.235 + Math.pow(Math.max(0, k - 0.75) * 4, 2) * 0.24, lerp(-0.75, 0.95, k))), 0.062, v3(1, 0, 0), peeled(11710 + s), { sides: hi ? 9 : 4, vScale: 1.1 });
    for (const [i, z] of [-0.5, -0.05, 0.4].entries()) pole(t, v3(-0.44, 0.325, z), v3(0.44, 0.325, z), 0.042, 11720 + i, { ties: [0.12, 0.88] });
    if (hi) for (const s of [-1, 1]) t.tube(m.rope, range(0, 1, 9).map((k) => v3(s * 0.33 * (1 - k * 0.7), 0.46 * Math.pow(1 - k, 2) + 0.03, 0.93 + k * 0.42)), 0.016, v3(0, 1, 0), shade(ROPE, s), { sides: 5 });
  });
}

/** Aufgerolltes Seil auf dem Boden. */
export function ropeCoil(t: UrzeitBuilder, at: V, r: number, turns: number, seed: number) {
  const { b, m, hi } = t;
  b.within(frame(at), () => {
    if (!hi) { b.lathe(m.rope, [[r * 1.12, 0], [r * 1.1, turns * 0.022], [r * 0.5, turns * 0.024]], 18, () => new THREE.Color(ROPE)); return; }
    const n = turns * 20;
    t.tube(m.rope, range(0, n, n).map((i) => pol((i / 20) * TAU, r * (1 + 0.1 * Math.sin(Math.floor(i / 20) * 2.1 + seed)) + 0.008 * Math.sin(i * 1.7), 0.022 + (i / 20) * 0.021)), 0.021, v3(0, 1, 0), shade(ROPE, seed), { sides: 6 });
    t.tube(m.rope, range(0, 1, 7).map((k) => v3(r + k * 0.3, 0.022, k * k * 0.24 + 0.05 * Math.sin(k * 6))), 0.02, v3(0, 1, 0), shade(ROPE, seed), { sides: 6 });
  });
}

/** Strohwulst am First mit gekreuzten Reitern; `p`/`q` = Enden. */
export function ridge(t: UrzeitBuilder, p: V, q: V, r: number, pairs: number, across: V, seed: number, tint?: THREE.Color) {
  const { m, hi } = t, up = v3(0, 1, 0), c = shade(STRAW[1], seed);
  if (tint) c.multiply(tint);
  t.tube(m.straw, [p, p.clone().lerp(q, 0.002), ...(hi ? range(0.1, 0.9, 8) : [0.5]).map((k) => p.clone().lerp(q, k)), p.clone().lerp(q, 0.998), q], (k) => (k < 0.01 || k > 0.99 ? 0.01 : r), up, c, { sides: hi ? 12 : 6, vScale: 1.2, uScale: 2 });
  for (let i = 0; i < pairs; i++) {
    const at = p.clone().lerp(q, (i + 0.5) / pairs), d = q.clone().sub(p).normalize();
    for (const s of [-1, 1]) pole(t, at.clone().addScaledVector(across, s * r * 3.4).add(v3(0, -r * 1.7, 0)).addScaledVector(d, s * 0.035), at.clone().addScaledVector(across, -s * r * 1.7).add(v3(0, r * 2.9, 0)).addScaledVector(d, s * 0.035), 0.032, seed + i * 3 + s);
    t.coil(at.clone().add(v3(0, r * 1.12, 0)), d, 0.05, 3, 0.014, seed + i);
  }
}
