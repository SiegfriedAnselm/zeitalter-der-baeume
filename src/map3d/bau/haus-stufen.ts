// Häuser, Türme und Einfassungen der Ausbaustufen 2–6 in beliebiger Breite: Eine höhere Stufe bekommt mehr Achsen und mehr Tiefe, nichts wird gestreckt.
// Stufe 2 Lehm und Stroh, 3 bemalter Putz mit roten Säulen, 4 Marmor, 5 Bruchstein und Treppengiebel, 6 Sandstein mit Sternenfries.
// Meter; Ursprung = Hausmitte am Boden, Vorderseite +Z, First quer (X). `porch` = Tiefe der offenen Halle vorn; sie zeigt einen echten Raum, den der Aufrufer füllt.
import * as THREE from 'three';
import * as A from './antike';
import { BAND, blockRing } from './antike';
import { axes, crown, stoneWall } from './antikhof';
import * as B from './bronze';
import { daubStripe, daubWall, doorFrame, flatWall, log, OCHRE as EARTH_RED, POLE, ridgeRoll, roundWall, thatch, type Hole } from './jungstein';
import { torch, TORCH_H } from './krieger';
import { stoneOf } from './krieger-stufen';
import { roundPaving } from './kultur';
import { hollow } from './lager-stufen';
import { torchFlame, torchPost } from './landgut';
import { battlement, coneRoof, corbelRing, cornice, drum, gableRoof, onFace, pyramidRoof, QUOIN, quoins, steppedGable, wall, type Box, type Gap } from './mittelalter';
import { ASHLAR_TONES, balustrade, CORNICE_H, dome, domeLantern, facade, GOLD as REN_GOLD, hipRoof, PAVE_TONES, rustica, starCornice, stringCourse, tone, type Bay } from './renaissance';
import { SLATE } from './stahl';
import type { Kits } from './stufen';
import { frame, pick, pol, range, shade, TAU, v3, type V } from './teile';

const { lerp } = THREE.MathUtils;

/** Fußboden der Häuser je Stufe. */
export const FLOOR = [0, 0, 0.2, 0.36, 0.48, 0.16, 0.18];
export interface House {
  w: number; d: number; /** Traufhöhe ab Boden. */ H: number; /** Zahl der Achsen vorn. */ bays: number; seed: number;
  rise?: number; porch?: number; /** Höhe eines Obergeschosses (Stufe 3, 5, 6). */ up?: number;
  /** Achsen mit Tür (von links ab 0); ohne Angabe die mittlere. In einer offenen Halle liegt die Tür an der Rückwand. */ doors?: number[];
  /** Rückwand und Seiten ohne Fenster. */ blind?: boolean;
  /** Breite der Bögen einer offenen Halle, Anteil an der Achse (Stufe 5, 6). */ arch?: number;
}
const mids = (w: number, n: number) => range(0, 1, n - 1 || 1).slice(0, n).map((_, i) => -w / 2 + ((i + 0.5) * w) / n);
const edges = (w: number, n: number) => range(-w / 2, w / 2, n);
const stone5 = (s: number) => pick(QUOIN, s), stone6 = (s: number) => pick(ASHLAR_TONES, s);

function daub(k: Kits, o: House): number {
  const { t, x, b, far } = k, m = x.m, X = o.w / 2, Z = o.d / 2, P = FLOOR[2], over = 0.42, porch = o.porch ?? 0, top = o.H + (o.rise ?? o.d * 0.62), hz = Z + over, under = (z: number) => lerp(top, o.H, Math.abs(z) / hz) - 0.14, s0 = o.seed;
  for (const s of [-1, 1]) { const n = Math.round(o.w / (far ? 1 : 0.5)); for (let i = 0; i < n; i++) t.pebble(v3(lerp(-X - 0.1, X + 0.1, (i + 0.5) / n), 0.1, s * (Z + 0.12)), (o.w / n) * 0.6, 0.17, 0.2, s0 + i + s); }
  b.quad(m.daub, v3(-X - 0.1, P, Z + 0.1), v3(X + 0.1, P, Z + 0.1), v3(X + 0.1, P, -Z), v3(-X - 0.1, P, -Z), new THREE.Color(0xe6c294), 1);
  const wallOf = (at: (s: number, y: number, off?: number) => V, L: number, topAt: number | ((s: number) => number), holes: Hole[], s: number) => { daubWall(x, at, { s0: 0, s1: L, top: topAt, seed: s0 + s, tint: 0xfbe2b4, holes, posts: 1.3, dado: [0.42, EARTH_RED], cell: 0.44 }); if (!far) daubStripe(x, at, 0.15, L - 0.15, 1.66, 0.07, 0x9c4a2c, (q) => holes.some((h) => Math.abs(q - h.s) < h.w / 2 + 0.15), 0.08, 0.34); };
  const win = (s: number, y = 0.95): Hole => ({ s, y, w: 0.5, h: 0.5 });
  wallOf(flatWall(v3(X, P, -Z), v3(-X, P, -Z)), o.w, under(Z) - P, o.blind ? [] : mids(o.w, o.bays).map((q) => win(q + X)), 20);
  for (const s of [-1, 1]) wallOf(s > 0 ? flatWall(v3(X, P, Z), v3(X, P, -Z)) : flatWall(v3(-X, P, -Z), v3(-X, P, Z)), o.d, (q) => under(s > 0 ? Z - q : q - Z) - P, o.d > 2.4 ? [win(Z, 1.9)] : [], 30 + s);
  const xs = mids(o.w, o.bays), doors = o.doors ?? [Math.floor(o.bays / 2)];
  if (!porch) {
    const holes = xs.map((q, i): Hole => (doors.includes(i) ? { s: q + X, y: 0.02, w: 1.1, h: 1.75, door: true } : win(q + X))), at = flatWall(v3(-X, P, Z), v3(X, P, Z));
    wallOf(at, o.w, under(Z) - P, holes, 10);
    for (const h of holes) if (h.door) { doorFrame(x, at, h, s0 + 40, 0.1); for (let i = 0; i < 5; i++) b.block(m.wood, h.s - X - 0.44 + i * 0.22, P + 0.88, Z - 0.1, 0.212, 1.74, 0.07, shade(0xdab583, s0 + i, 0.12), 'y', 0.12); }
  } else {
    hollow(k, { x0: -X + 0.13, x1: X - 0.13, y0: P + 0.01, y1: o.H - 0.02, z0: Z - porch, z1: Z - 0.04 }, m.daub, 0xf6d6a2, { floor: new THREE.Color(0xe0bd8c) });
    b.tri(m.daub, v3(-X + 0.1, o.H - 0.02, Z - 0.06), v3(X - 0.1, o.H - 0.02, Z - 0.06), v3(0, o.H + 0.02, Z - 0.06), new THREE.Color(0xe6c294), 1);
    for (const [i, q] of edges(o.w, o.bays).entries()) { t.log(v3(q, 0, Z + 0.02), v3(q, o.H + 0.06, Z + 0.02), 0.12, 0.1, { mat: t.m.wood, tint: shade(0xe6b67c, s0 + i), seed: s0 + i, seg: 12, rings: 6, ground: true, stops: far ? [] : [0.7, 0.71, 0.95, 0.96], paint: (y) => (y > 0.705 && y < 0.955 ? new THREE.Color(i % 2 ? 0xf6ead0 : 0xc4512c) : null) }); }
    log(x, v3(-X - 0.2, o.H + 0.02, Z + 0.02), v3(X + 0.2, o.H + 0.02, Z + 0.02), 0.1, 0.09, POLE, s0 + 60, 0.008, 'both');
  }
  const Xr = X + 0.36, L = Xr * 2, sag = (q: number) => 0.22 * Math.pow(Math.abs(q) / Xr, 3);
  for (const s of [1, -1]) thatch(x, (u, q) => { const px = s > 0 ? -Xr + u : Xr - u; return v3(px, lerp(o.H, top + sag(px), q) - 0.1 * Math.sin(q * Math.PI), s * hz * (1 - q)); }, { S: L, closed: false, courses: Math.max(4, Math.round(Math.hypot(hz, top - o.H) / 0.5)), run: Math.hypot(hz, top - o.H), thick: 0.22, seed: s0 + 70 + s, density: 0.12, cell: 0.42 });
  ridgeRoll(x, (q) => { const px = lerp(-Xr - 0.05, Xr + 0.05, q); return v3(px, top + 0.11 + sag(px), 0); }, v3(0, 0, 1), 0.2, far ? 3 : Math.round(o.w), s0 + 80);
  return top + 0.6;
}

/** Bemalte Türflügel in einer Wand oder an der Rückwand einer Halle; `at` = Mitte der Schwelle. */
const leaves = (k: Kits, at: V, w: number, h: number, color: number, seed: number) => { b2(k, at, w, h); B.plankDoor(k.b, k.a.bronze, at.clone().add(v3(-w / 2, 0, 0.05)), 0, w, h, color, seed); };
const b2 = ({ b, x }: Kits, at: V, w: number, h: number) => { for (const s of [-1, 1]) b.block(x.m.wood, at.x + s * (w / 2 + 0.09), at.y + h / 2, at.z + 0.05, 0.16, h, 0.12, new THREE.Color(0x8c6542), 'y', 0.06); b.block(x.m.wood, at.x, at.y + h + 0.08, at.z + 0.06, w + 0.46, 0.17, 0.15, new THREE.Color(0x8c6542), 'x', 0.06); };

function painted(k: Kits, o: House): number {
  const { b, a, far } = k, m = a.bronze, X = o.w / 2, Z = o.d / 2, P = FLOOR[3], porch = o.porch ?? 0, s0 = o.seed, q: B.Body = { x0: -X, x1: X, z0: -Z, z1: Z, top: o.H }, xs = mids(o.w, o.bays), doors = o.doors ?? [Math.floor(o.bays / 2)];
  for (const f of ['front', 'back', 'left', 'right'] as const) B.onSide(b, { ...q, x0: -X - 0.12, x1: X + 0.12, z0: -Z - 0.12, z1: Z + 0.12 }, f, (w) => { const n = Math.round(w / (far ? 1.9 : 0.85)); for (let i = 0; i < n; i++) b.block(m.stone, -w / 2 + ((i + 0.5) * w) / n, P / 2 - (f === 'left' || f === 'right' ? 0.008 : 0), -0.15, w / n - 0.012, P, 0.32, pick(B.STONE_TONES, s0 + i * 5 + w * 9), 'x', 0.1); }, 0);
  const win = (px: number, y = 1.05): B.Hole => ({ x: px, y, w: 0.7, h: 0.9 }), rail = 0.32;
  B.wing(b, m, q, P, rail, s0 + 10, {
    ...(porch ? {} : { front: { doors: xs.filter((_, i) => doors.includes(i)).map((px) => ({ x: px, y: 0.02, w: 1.2, h: 2.05, open: 0 })), windows: xs.filter((_, i) => !doors.includes(i)).map((px) => win(px)) } }),
    back: { windows: o.blind ? [] : xs.map((px) => win(px)) }, left: { windows: o.blind || o.d < 2.4 ? [] : [win(0)] }, right: { windows: o.blind || o.d < 2.4 ? [] : [win(0)] },
  });
  if (porch) {
    const top = o.H - 0.98;
    b.quad(m.stone, v3(-X, P - 0.004, Z), v3(X, P - 0.004, Z), v3(X, P - 0.004, Z - 0.3), v3(-X, P - 0.004, Z - 0.3), shade(0xe0c396, 3), 1.2);
    hollow(k, { x0: -X + 0.14, x1: X - 0.14, y0: P + 0.006, y1: top + 0.1, z0: Z - porch, z1: Z - 0.05 }, m.plaster, 0xf6dfb4, { floor: new THREE.Color(0xe6cda0) });
    for (const [i, px] of range(-X + 0.32, X - 0.32, o.bays).entries()) B.column(b, m, px, Z - 0.2, P, top, 0.88, s0 + 20 + i);
    b.block(m.wood, 0, top + 0.09, Z - 0.16, o.w, 0.19, 0.32, shade(B.WOOD, 3), 'x', 0.06); b.block(m.plaster, 0, top + 0.6, Z - 0.08, o.w, 0.86, 0.12, new THREE.Color(B.PLASTER), 'x', 0);
    b.within(frame(v3(0, top + 0.17, Z + 0.02)), () => B.entablature(b, m, o.w + 0.06, s0 + 30));
    b.block(m.plaster, 0, o.H + rail / 2, Z - 0.1, o.w, rail, 0.2, new THREE.Color(B.PLASTER), 'x', 0.05);
    if (porch < o.d - 0.4) for (const i of doors) leaves(k, v3(xs[i], P, Z - porch), 1.1, 1.75, B.BLUE, s0 + 35);
  }
  const n = Math.max(2, Math.round(o.w / 2)); for (let i = 0; i < n; i++) if (!o.up || Math.abs(lerp(-X + 0.5, X - 0.5, i / (n - 1))) > 0) B.horns(b, m, v3(lerp(-X + 0.5, X - 0.5, i / (n - 1)), o.H + rail, Z - 0.1), 0.6);
  if (!o.up) return o.H + rail + 0.45;
  const w = o.w * 0.56, u: B.Body = { x0: -w / 2, x1: w / 2, z0: -Z + 0.2, z1: Z - Math.max(0.7, porch * 0.7), top: o.H + o.up }, ub = Math.max(2, Math.round(w / 1.4));
  B.wing(b, m, u, o.H, 0.28, s0 + 50, { front: { windows: mids(w, ub).map((px) => win(px, 0.5)), plain: true }, back: { windows: mids(w, ub).map((px) => win(px, 0.5)), plain: true }, left: { plain: true }, right: { plain: true } }, B.OCHRE, B.BLUE);
  B.onSide(b, u, 'front', (W) => b.within(frame(v3(0, o.up! - 0.42, 0.02)), () => B.entablature(b, m, W, s0 + 55, false)), o.H);
  for (const e of [-1, 0, 1]) B.horns(b, m, v3(e * (w / 2 - 0.4), u.top + 0.28, u.z1 - 0.1), e ? 0.6 : 0.85);
  return u.top + 0.8;
}

function marbled(k: Kits, o: House): number {
  const { a, b, far } = k, m = a.m, X = o.w / 2, Z = o.d / 2, P = FLOOR[4], porch = o.porch ?? 0, s0 = o.seed, H = o.H - P, xs = mids(o.w, o.bays), doors = o.doors ?? [Math.floor(o.bays / 2)], K = 0.66;
  for (let i = 0; i < 2; i++) blockRing(b, m.marble, X + 0.34 - i * 0.2, Z + 0.34 - i * 0.2, 0.6, (i * P) / 2, ((i + 1) * P) / 2, 0.95, s0 + i * 9, A.marble);
  b.quad(m.marble, v3(-X, P - 0.01, Z), v3(X, P - 0.01, Z), v3(X, P - 0.01, -Z), v3(-X, P - 0.01, -Z), new THREE.Color(0xe6d8bd), 1.6);
  const win = (px: number) => ({ x: px, y: 1.05, w: 0.64, h: 1.0 });
  b.within(frame(v3(0, P, -Z), Math.PI), () => stoneWall(a, o.w, H, o.blind ? [] : xs.map(win), s0 + 11));
  for (const s of [-1, 1]) b.within(frame(v3(s * X, P, 0), (s * Math.PI) / 2), () => stoneWall(a, o.d, H, o.blind || o.d < 2.4 ? [] : [win(porch ? s * Math.min(0.3 + porch / 2, o.d / 2 - 0.6) : 0)], s0 + 13 + s));
  if (porch) {
    hollow(k, { x0: -X + 0.3, x1: X - 0.3, y0: P + 0.004, y1: o.H - 0.06, z0: Z - porch, z1: Z - 0.05 }, m.marble, 0xf4e6cc, { floor: new THREE.Color(0xe6d8bd), tile: 1.8 });
    for (const s of [-1, 1]) b.slab(m.marble, s * (X - 0.155) - 0.17, s * (X - 0.155) + 0.17, P, o.H, Z - 0.34, Z + 0.012, A.marble(s0 + s), { bev: 0.02 });
    for (const [i, px] of range(-X + 0.17, X - 0.17, o.bays).entries()) if (i && i < o.bays) A.column(b, m, px, Z - 0.26, P, H, 0.23, s0 + 20 + i, 12);
    if (porch < o.d - 0.4) for (const i of doors) leaves(k, v3(xs[i], P, Z - porch), 1.1, 2.0, A.BLUE, s0 + 35);
  } else b.within(frame(v3(0, P, Z)), () => stoneWall(a, o.w, H, xs.map((px, i) => (doors.includes(i) ? { x: px, y: 0.02, w: 1.15, h: 2.1, door: true } : win(px))), s0 + 17));
  const slope = (o.rise ?? o.d * 0.16) / Z; let top = 0;
  b.within(frame(v3(0, 0, 0), Math.PI / 2), () => { top = crown(b, m, { x: 0, z: 0, hx: Z, hz: X, y: o.H, k: K, axesX: axes(Z - 0.1, Math.max(3, Math.round(o.d / 1.1))), axesZ: axes(X - 0.1, Math.max(3, Math.round(o.w / (far ? 2.6 : 1.45)))), sparse: ['right'], slope, seed: s0 + 40, tile: far ? 1 : 0.8 }); });
  return top;
}

function masonry(k: Kits, o: House): number {
  const { M, b } = k, { m } = M, X = o.w / 2, Z = o.d / 2, P = FLOOR[5], porch = o.porch ?? 0, s0 = o.seed, top = o.H + (o.up ?? 0), rise = o.rise ?? o.d * 0.52, q: Box = { x0: -X, x1: X, z0: -Z, z1: Z }, xs = mids(o.w, o.bays), doors = o.doors ?? [Math.floor(o.bays / 2)], bw = o.w / o.bays;
  const twin = (x: number, y: number, h = 1.25): Gap => ({ x, y, w: 0.74, h, arch: 'point', kind: 'twin' });
  const arch = (x: number): Gap => { const w = Math.min(1.7, bw * (o.arch ?? 0.7)); return { x, y: P, w, h: Math.min(o.H - 0.55, 1.35 + w * 0.866), arch: 'point', kind: 'open', T: 0.42, jamb: (bw - w) / 2 - 0.01 }; };
  onFace(b, q, 'front', 0, (w) => wall(M, w, o.H, xs.map((x, i): Gap => (porch ? arch(x) : doors.includes(i) ? { x, y: 0.1, w: 1.15, h: 2.2, arch: 'point', kind: 'door' } : twin(x, 1.15))), s0));
  onFace(b, q, 'back', 0, (w) => wall(M, w, o.H, o.blind ? [] : xs.map((x) => twin(x, 1.15)), s0 + 3));
  for (const f of ['left', 'right'] as const) onFace(b, q, f, 0, (w) => wall(M, w, o.H, o.blind || w < 2.4 ? [] : [twin(0, 1.15)], s0 + 5));
  if (o.up) for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, o.H, (w) => { const side = f === 'left' || f === 'right'; wall(M, w, o.up!, side ? [twin(0, 0.55)] : (o.blind && f === 'back' ? xs.filter((_, i) => i % 2 === 0) : xs).map((x) => twin(x, 0.55)), s0 + 7, { dry: true }); cornice(M, w + 0.1, -0.1, s0 + 9, false, 0.12); });
  if (porch) { hollow(k, { x0: -X + 0.12, x1: X - 0.12, y0: P, y1: o.H - 0.2, z0: Z - porch, z1: Z - 0.36 }, m.plaster, 0xf0dcb4, { floor: new THREE.Color(0xd8c4a0) }); b.quad(m.stone, v3(-X + 0.05, P + 0.008, Z - 0.02), v3(X - 0.05, P + 0.008, Z - 0.02), v3(X - 0.05, P + 0.008, Z - 0.42), v3(-X + 0.05, P + 0.008, Z - 0.42), stone5(s0), 1.3); if (porch < o.d - 0.4) for (const i of doors) leaves(k, v3(xs[i], P, Z - porch), 1.1, 1.9, 0x8a4a34, s0 + 35); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx * X, sz * Z, sx, sz, 0, top, s0 + sx + sz * 3);
  for (const s of [-1, 1]) b.within(frame(v3(s * X, top, 0), (s * Math.PI) / 2), () => steppedGable(M, Z, rise, Math.max(3, Math.round(Z * 2)), s0 + 20 + s, 0.4, o.d > 3));
  for (const f of ['front', 'back'] as const) onFace(b, q, f, top - 0.18, (w) => cornice(M, w - 0.1, 0, s0 + 12, true, 0.14));
  gableRoof(M, { L: X - 0.38, d: Z, y: top + 0.02, rise, over: 0.26, seed: s0 + 30, w: 0.32, e: 0.36 });
  return top + rise + 0.9;
}

function palazzo(k: Kits, o: House): number {
  const { S, b } = k, { m } = S, X = o.w / 2, Z = o.d / 2, P = FLOOR[6], porch = o.porch ?? 0, s0 = o.seed, KC = CORNICE_H, top = o.H + (o.up ?? 0), q: Box = { x0: -X, x1: X, z0: -Z, z1: Z }, xs = mids(o.w, o.bays), doors = o.doors ?? [Math.floor(o.bays / 2)], bw = o.w / o.bays;
  const low = (x: number): Bay => ({ x, y: 1.0, w: 0.62, h: 0.8, kind: 'grille' }), cross = (x: number): Bay => ({ x, y: 0.55, w: 0.82, h: 1.25, kind: 'cross', top: 'tri' }), aw = Math.min(1.7, bw * (o.arch ?? 0.7));
  const face = (f: 'front' | 'back' | 'left' | 'right', g: Bay[], u: Bay[]) => onFace(b, q, f, 0, (w) => {
    facade(S, w, o.H, g, s0, { mat: 'stone', tint: 0xf0d8a8 }); rustica(S, w, 0, o.H - 0.12, g, s0 + 2, 0.05);
    if (o.up) b.within(frame(v3(0, o.H, 0)), () => { facade(S, w, o.up!, u, s0 + 4); stringCourse(S, w, -0.1, s0 + 6, 0.14); });
    b.within(frame(v3(0, top, 0)), () => starCornice(S, w, 0, s0 + 8, { corner: 0.28 }));
  });
  face('front', xs.map((x, i): Bay => (porch ? { x, y: P, w: aw, h: Math.min(o.H - 0.5, 1.75 + aw / 2), kind: 'open', T: 0.42, jamb: (bw - aw) / 2 - 0.01 } : doors.includes(i) ? { x, y: 0.12, w: 1.2, h: 2.35, kind: 'leaf' } : low(x))), xs.map(cross));
  face('back', o.blind ? [] : xs.map(low), (o.blind ? xs.filter((_, i) => i % 2 === 0) : xs).map(cross));
  for (const f of ['left', 'right'] as const) face(f, o.blind || o.d < 2.4 ? [] : [low(0)], o.d < 2 ? [] : [cross(0)]);
  if (porch) { hollow(k, { x0: -X + 0.12, x1: X - 0.12, y0: P, y1: o.H - 0.2, z0: Z - porch, z1: Z - 0.36 }, m.plaster, 0xf8e8c8, { floor: new THREE.Color(0xe4d0a8) }); b.quad(m.stone, v3(-X + 0.05, P + 0.008, Z - 0.02), v3(X - 0.05, P + 0.008, Z - 0.02), v3(X - 0.05, P + 0.008, Z - 0.42), v3(-X + 0.05, P + 0.008, Z - 0.42), stone6(s0), 1.3); if (porch < o.d - 0.4) for (const i of doors) leaves(k, v3(xs[i], P, Z - porch), 1.1, 1.95, 0x4a6a9e, s0 + 35); }
  if (o.up) for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins({ b, m }, sx * X, sz * Z, sx, sz, o.H, top, s0 + sx + sz * 3, 0.8);
  return hipRoof(S, q, top + KC + 0.02, o.rise ?? o.d * 0.34, s0 + 40, 0.26, 1.45) + 0.58;
}

/** Haus der Stufe `n`; Rückgabe: höchster Punkt. */
export const house = (k: Kits, n: number, o: House): number => [daub, painted, marbled, masonry, palazzo][n - 2](k, o);

// ── Türme ───────────────────────────────────────────

export interface Tower { r: number; H: number; seed: number }
/** Turm mit Ausguck oben: Lehm mit Strohdach, bemalter Putz mit Hörnern, Marmor mit Säulenlaube, Bruchstein mit Zinnen, Sandstein mit Bogenlaube und Kuppel. */
export function tower(k: Kits, n: number, { r, H, seed }: Tower): number {
  const { b, t, x, a, M, far } = k;
  if (n === 2) {
    const at = roundWall(v3(0, 0, 0), r), S = TAU * r, m = x.m;
    daubWall(x, at, { s0: 0, s1: S, closed: true, top: H, seed, tint: 0xf9deae, posts: 0, dado: [0.9, 0xc9a77c], cell: 0.32, holes: [{ s: 0.36, y: H * 0.6, w: 0.4, h: 0.5 }, { s: S * 0.7, y: H * 0.6, w: 0.4, h: 0.5 }] });
    daubStripe(x, at, 0, S, H * 0.46, 0.09, EARTH_RED, () => false, 0.12, 0.42); daubStripe(x, at, 0, S, H - 0.42, 0.1, 0x9c4a2c);
    for (let i = 0; i < (far ? 8 : 16); i++) b.within(frame(pol((i / (far ? 8 : 16)) * TAU, r + 0.05, 0.12), (i / (far ? 8 : 16)) * TAU), () => t.pebble(v3(0, 0, 0), far ? 0.44 : 0.24, 0.17, 0.13, seed + i));
    b.within(frame(v3(0, H, 0)), () => {
      b.lathe(m.wood, [[0.4, -0.16], [r + 0.3, -0.12], [r + 0.32, 0.02], [0.001, 0.04]], far ? 10 : 26, (q) => shade(0xcfa06c, Math.floor(q * 4), 0.1));
      const N = far ? 6 : 8; for (let i = 0; i < N; i++) t.log(pol((i / N) * TAU, r + 0.14, 0), pol((i / N) * TAU, r + 0.1, 1.7), 0.06, 0.052, { mat: t.m.wood, tint: shade(POLE, seed + i), seed: seed + i, seg: 9 });
      b.lathe(m.daub, [[r + 0.2, 0.02], [r + 0.22, 0.62], [r + 0.14, 0.66], [r + 0.1, 0.02]], far ? 10 : 26, (q, i) => (i === 1 || i === 2 ? new THREE.Color(EARTH_RED) : shade(0xf3d09a, Math.floor(q * 3), 0.05)));
      const R = r + 0.64; thatch(x, (u, q) => pol(u / R, R * (1 - q) + 0.02, lerp(1.5, 1.6 + R * 1.05, Math.pow(Math.max(0, q), 0.92))), { S: TAU * R, closed: true, courses: 5, run: R * 1.5, thick: 0.18, seed: seed + 40, density: 0.16, cell: 0.3 });
      b.blob(m.straw, v3(0, 1.68 + R * 1.05, 0), 0.2, 0.22, 0.2, shade(0xf0c878, 1), 1, 1, 0.05, 10, 7); t.log(v3(0, 1.5 + R * 1.05, 0), v3(0, 2.2 + R * 1.05, 0), 0.05, 0.03, { mat: t.m.wood, tint: shade(POLE, 3), seed: seed + 45, seg: 8, point: 0.2 });
    });
    return H + 2.2 + (r + 0.64) * 1.05;
  }
  if (n === 3) {
    const m = a.bronze, q: B.Body = { x0: -r, x1: r, z0: -r, z1: r, top: H }, top = H + 2.1, c = r * 0.82;
    for (const f of ['front', 'back', 'left', 'right'] as const) B.onSide(b, q, f, (W) => { for (let j = 0; j < (far ? 1 : 3); j++) { const h = far ? 1.2 : 0.4, N = far ? 1 : 3 + (j % 2); for (let i = 0; i < N; i++) b.block(m.stone, -W / 2 + ((i + 0.5) * W) / N, j * 0.4 + h / 2, 0.02, W / N - 0.012, h - 0.012, 0.22, pick(B.STONE_TONES, seed + i * 7 + j * 3), 'x', 0.12); } }, 0);
    const w = { x: 0, y: H * 0.42, w: 0.66, h: 0.9 }; B.wing(b, m, q, 1.2, 0.5, seed + 9, { front: { windows: [w], plain: true }, left: { windows: [w], plain: true }, right: { windows: [w], plain: true }, back: { windows: [w], plain: true } });
    for (const f of ['front', 'back', 'left', 'right'] as const) B.onSide(b, q, f, (W) => { B.stripe(b, m, W, 0.14, 0.2, B.RED); B.stripe(b, m, W, H - 1.55, 0.16, B.BLUE); }, 1.2);
    // Säulenlaube auf dem Dach
    for (const [i, [sx, sz]] of [[-1, -1], [1, -1], [-1, 1], [1, 1]].entries()) B.column(b, m, sx * c, sz * c, H + 0.05, top, 0.66, seed + 20 + i);
    b.block(m.wood, 0, top + 0.08, 0, r * 2.16, 0.16, r * 2.16, shade(B.WOOD, seed), 'x', 0.03);
    for (let f = 0; f < 4; f++) b.within(frame(v3(0, 0, 0), (f * Math.PI) / 2), () => { b.within(frame(v3(0, top + 0.16, r * 1.08)), () => B.entablature(b, m, r * 2.16, seed + f, false)); if (!far || f < 2) B.horns(b, m, v3(0, top + 0.62, r * 1.02), 0.62); });
    b.block(m.plaster, 0, top + 0.4, 0, r * 2.1, 0.42, r * 2.1, new THREE.Color(B.CLAY_ROOF), 'x', 0);
    return top + 1.05;
  }
  if (n === 4) {
    const m = a.m, top = H + 2.2, cr = r - 0.14;
    blockRing(b, m.marble, r + 0.14, r + 0.14, 0.5, 0, 0.5, 0.8, seed, A.marble);
    for (let f = 0; f < 4; f++) b.within(frame(v3(0, 0, 0), (f * Math.PI) / 2), () => {
      b.within(frame(v3(0, 0.5, r)), () => { stoneWall(a, r * 2, H - 0.5, [{ x: 0, y: H * 0.42, w: 0.6, h: 1.05 }], seed + f); b.slab(m.marble, -r - 0.07, r + 0.07, H * 0.33, H * 0.33 + 0.16, -0.05, 0.08, A.marble(seed + f + 9), { bev: 0.02, under: true }); });
      b.band(m.paint, v3(-r, H - 0.36, r + 0.04), v3(r, H - 0.36, r + 0.04), v3(r, H - 0.06, r + 0.04), v3(-r, H - 0.06, r + 0.04), BAND.meander, Math.round(r * 6));
      // Laube: je Seite drei Säulen, die Ecke zählt zur nächsten Seite
      for (const px of [-cr, 0]) A.column(b, m, px, cr, H + 0.2, 1.75, 0.13, seed + 20 + f, 10);
      if (!far) balustrade(k.S, v3(-cr, H + 0.2, cr), v3(cr, H + 0.2, cr), seed + 30 + f, { h: 0.6, ends: [false, false], mat: m.marble });
      b.slab(m.marble, -r - 0.06, r + 0.06, top - 0.25, top + 0.02, cr - 0.16, r + 0.06, A.marble(seed + 33 + f), { bev: 0.02, under: true });
    });
    blockRing(b, m.marble, r + 0.2, r + 0.2, 0.6, H, H + 0.2, 0.9, seed + 7, A.marble); b.quad(m.marble, v3(-r, H + 0.19, r), v3(r, H + 0.19, r), v3(r, H + 0.19, -r), v3(-r, H + 0.19, -r), A.marble(seed), 1.5);
    b.within(frame(v3(0, top, 0)), () => { pyramidRoof(M, r + 0.34, r * 1.05, seed + 50, { w: 0.3, e: 0.34 }); const y = r * 1.05 - 0.06; b.lathe(m.gold, [[0.12, y], [0.14, y + 0.1], [0.06, y + 0.18], [0.14, y + 0.32], [0.1, y + 0.46], [0.001, y + 0.58]], far ? 7 : 16, () => new THREE.Color(A.GOLD)); });
    return top + r * 1.05 + 0.5;
  }
  if (n === 5) {
    const { m } = M, rr = (y: number) => r + 0.12 - 0.12 * Math.min(1, y / 1.6), R1 = r + 0.26, N = far ? 7 : Math.round(R1 * 7);
    drum(M, rr, 0, H, [{ a: 0.3, y: H * 0.3, w: 0.16, h: 0.95 }, { a: -0.5, y: H * 0.52, w: 0.5, h: 1.05 }, { a: 0.55, y: H * 0.7, w: 0.5, h: 1.05 }, { a: 2.4, y: H * 0.55, w: 0.5, h: 1.05 }], seed); corbelRing(M, r, 0.26, H - 0.42, 0.42, seed + 5);
    b.lathe(m.rubble, [[R1, H + 0.1], [R1, H + 0.55], [R1 - 0.28, H + 0.55], [R1 - 0.28, H + 0.02], [0.001, H + 0.02]], far ? 12 : 30, () => new THREE.Color(0xffffff), 2.7);
    for (let i = 0; i < N; i++) b.within(frame(pol(((i + 0.5) / N) * TAU, R1 - 0.14, H + 0.55), ((i + 0.5) / N) * TAU), () => { b.slab(m.stone, -0.24, 0.24, 0, 0.5, -0.13, 0.13, stone5(seed + i), { bev: 0.02 }); b.slab(m.stone, -0.29, 0.29, 0.5, 0.6, -0.18, 0.18, stone5(seed + i + 20), { bev: 0.03, under: true }); });
    b.lathe(m.plaster, [[r * 0.76, H + 0.02], [r * 0.76, H + 1.35]], far ? 10 : 24, () => new THREE.Color(0xf2e2c0), 2.4); if (!far) for (let i = 0; i < 6; i++) b.within(frame(pol((i / 6) * TAU + 0.3, r * 0.765, H + 0.6), (i / 6) * TAU + 0.3), () => b.quad(m.glow, v3(-0.13, 0, 0.012), v3(0.13, 0, 0.012), v3(0.13, 0.5, 0.012), v3(-0.13, 0.5, 0.012), new THREE.Color(0xffffff)));
    const e = r * 1.9; b.within(frame(v3(0, H + 1.3, 0)), () => { coneRoof(M, r * 0.98, e, seed + 10, SLATE, m.stone); b.lathe(far ? m.wood : m.gold, [[0.05, e - 0.05], [0.035, e + 0.2], [0.11, e + 0.28], [0.11, e + 0.36], [0.001, e + 0.5]], far ? 6 : 12, () => new THREE.Color(0xffcf5a)); });
    return H + 1.8 + e;
  }
  const { S } = k, { m, r: g } = S, q: Box = { x0: -r, x1: r, z0: -r, z1: r }, h1 = Math.min(3, H * 0.42), L = 2.0;
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, 0, (w) => {
    facade(S, w, h1, [], seed, { mat: 'stone', tint: 0xf0d8a8 }); rustica(S, w, 0, h1 - 0.1, [], seed + 1, 0.06);
    b.within(frame(v3(0, h1, 0)), () => { facade(S, w, H - h1, [{ x: 0, y: (H - h1) * 0.36, w: 0.85, h: 1.4, kind: 'cross', top: 'seg' }], seed + 3); stringCourse(S, w, -0.1, seed + 4, 0.14); }); b.within(frame(v3(0, H, 0)), () => starCornice(S, w, 0, seed + 5, { corner: 0.28 }));
    // Bogenlaube unter der Kuppel
    b.within(frame(v3(0, H + CORNICE_H, -0.12)), () => { const W = w - 0.24; b.slab(m.stone, W / 2 - 0.28, W / 2 + 0.012, 0, L, -0.28, 0.012, stone6(seed), { bev: 0.02 }); facade(S, W, L, [{ x: 0, y: 0.02, w: W * 0.6, h: L - 0.32, kind: 'open', T: 0.26 }], seed + 6, { mat: 'stone', tint: 0xf4deb0 }); if (!far) balustrade(S, v3(-W * 0.3, 0.02, -0.12), v3(W * 0.3, 0.02, -0.12), seed + 7, { h: 0.62, ends: [false, false] }); stringCourse(S, W + 0.2, L, seed + 8, 0.16, 0.16); });
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins({ b, m }, sx * r, sz * r, sx, sz, h1, H, seed + sx + sz * 3, 0.8);
  const y = H + CORNICE_H; b.quad(m.stone, v3(-r, y, r), v3(r, y, r), v3(r, y, -r), v3(-r, y, -r), stone6(seed), 1.4); b.quad(m.stone, v3(-r, y + L + 0.12, r), v3(r, y + L + 0.12, r), v3(r, y + L + 0.12, -r), v3(-r, y + L + 0.12, -r), stone6(seed + 3), 1.4);
  b.within(frame(v3(0, y + L + 0.26, 0)), () => { dome(S, r * 0.98, r * 1.02, 8, seed + 60); b.within(frame(v3(0, r * 1.0, 0)), () => domeLantern(S, 0.24, 0.5, seed + 70)); });
  b.blob(g.brass, v3(0, y + 1.3, 0), 0.2, 0.26, 0.2, tone(REN_GOLD), 1, 1, 0, far ? 6 : 14, far ? 4 : 9);
  return y + L + 0.26 + r + 1.4;
}

// ── Mauern, Pfeiler, Figuren ────────────────────────

/** Einfassung entlang `pts` (Fußpunkte, von außen gesehen nach rechts); `h` = Höhe der Mauer ohne Aufsatz. */
export function enclose(k: Kits, n: number, pts: V[], h: number, seed: number) {
  const { b, a, M, S } = k;
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1], d = q.clone().sub(p), L = d.length(), mid = frame(p.clone().lerp(q, 0.5), Math.atan2(-d.z, d.x)), s = seed + i * 13;
    if (n === 3) { B.courtWall(b, a.bronze, (e) => p.clone().lerp(q, e), L, h, s, 0.34); continue; }
    b.within(mid, () => {
      const both = (T: number, fn: () => void) => { for (const f of [0, 1]) b.within(frame(v3(0, 0, (f ? -1 : 1) * (T / 2)), f * Math.PI), fn); };
      if (n === 4) { both(0.36, () => stoneWall(a, L, h, [], s)); b.slab(a.m.marble, -L / 2 - 0.02, L / 2 + 0.02, h, h + 0.14, -0.27, 0.27, A.marble(s), { bev: 0.03, under: true }); }
      if (n === 5) { both(0.42, () => wall(M, L, h, [], s)); battlement(M, v3(-L / 2, h, 0), v3(L / 2, h, 0), s + 3, 0.36, 0.22, 0.68); }
      if (n === 6) { both(0.36, () => facade(S, L, h, [], s)); b.slab(S.m.stone, -L / 2, L / 2, h, h + 0.14, -0.27, 0.27, stone6(s), { bev: 0.03, under: true }); balustrade(S, v3(-L / 2, h + 0.14, 0), v3(L / 2, h + 0.14, 0), s + 5, { h: 0.6, ends: [false, false], gap: 0.55 }); }
    });
    if (i) { const w = n === 5 ? 0.31 : 0.27, e = h + (n === 5 ? 0.86 : 0.24), mat = n === 4 ? a.m.marble : n === 5 ? M.m.stone : S.m.stone; if (n > 3) b.within(frame(p, Math.atan2(-d.z, d.x)), () => { b.slab(mat, -w, w, 0, e, -w, w, n === 4 ? A.marble(s) : n === 5 ? stone5(s) : stone6(s), { bev: 0.03 }); b.slab(mat, -w - 0.07, w + 0.07, e, e + 0.12, -w - 0.07, w + 0.07, n === 4 ? A.marble(s + 1) : n === 5 ? stone5(s + 1) : stone6(s + 1), { bev: 0.03, under: true }); }); }
  }
}
/** Pfeiler am Eingang oder an einer Mauerecke, Oberkante bei `h`; `bare` = ohne Aufsatz (dort steht schon etwas). */
export function pier(k: Kits, n: number, at: V, h: number, w: number, seed: number, bare = false) {
  const { b, a, M, S, t, far } = k, mat = n === 3 ? a.bronze.stone : n === 4 ? a.m.marble : n === 5 ? M.m.stone : S.m.stone, c = (s: number) => (n === 3 ? pick(B.STONE_TONES, seed + s) : n === 4 ? A.marble(seed + s) : n === 5 ? stone5(seed + s) : stone6(seed + s));
  b.within(frame(at), () => {
    if (n === 2) { t.log(v3(0, -0.05, 0), v3(0, h, 0), w * 0.36, w * 0.3, { mat: t.m.wood, tint: shade(0xe6b67c, seed), seed, seg: 14, rings: 10, ground: true, stops: far ? [] : [0.8, 0.81, 1.1, 1.11, 1.4, 1.41], paint: (y) => (y > 0.805 && y < 1.105 ? new THREE.Color(0xc4512c) : y > 1.105 && y < 1.405 ? new THREE.Color(0xf6ead0) : null) }); for (let i = 0; i < (far ? 4 : 8); i++) t.pebble(pol((i / (far ? 4 : 8)) * TAU, w * 0.55, 0.06), 0.17, 0.12, 0.14, seed + i); return; }
    const e = w / 2; b.slab(mat, -e * 1.25, e * 1.25, 0, 0.3, -e * 1.25, e * 1.25, c(1), { bev: 0.03 });
    if (n === 3) { b.block(a.bronze.plaster, 0, (h + 0.12) / 2, 0, w, h - 0.48, w, new THREE.Color(B.RED), 'y', 0.03); b.block(a.bronze.plaster, 0, h * 0.66, 0, w + 0.03, 0.26, w + 0.03, new THREE.Color(B.CREAM), 'x', 0.03); } else b.slab(mat, -e, e, 0.3, h - 0.18, -e, e, c(2), { bev: 0.03 });
    b.slab(mat, -e * 1.3, e * 1.3, h - 0.18, h, -e * 1.3, e * 1.3, c(3), { bev: 0.04, under: true }); if (bare) return;
    if (n === 6) b.blob(far ? S.m.wood : S.r.brass, v3(0, h + 0.2, 0), 0.22, 0.22, 0.22, tone(REN_GOLD), 1, 1, 0, far ? 7 : 16, far ? 5 : 10); if (n === 5) b.within(frame(v3(0, h, 0)), () => pyramidRoof(M, e * 1.2, e * 1.3, seed, { tones: SLATE, w: 0.16, e: 0.2, mat: M.m.stone })); if (n === 3) B.horns(b, a.bronze, v3(0, h, 0), w * 1.1);
  });
}

/** Fuß eines Fahnenmasts frei neben dem Pfeiler `p` (Breite `w`), dem Rand des Platzes entlang nach rechts (`e` = 1) oder links (−1). */
export function besidePier(p: V, w: number, e: number): V {
  const r = Math.hypot(p.x, p.z), x = p.z / r, z = -p.x / r, d = (w * 0.65 + 0.21 + 0.07) / Math.max(Math.abs(x), Math.abs(z));
  return p.clone().add(v3(e * x * d, 0, e * z * d));
}

// ── Wege ────────────────────────────────────────────

export const paveTones = (n: number) => [B.STONE_TONES, B.STONE_TONES, A.PAVING, QUOIN, PAVE_TONES][n - 2];
/** Gerader Weg aus Platten (Stufe 3–6) im Rechteck; Oberkante 6 cm. */
export function way(k: Kits, n: number, x0: number, x1: number, z0: number, z1: number, seed: number) {
  const { b, far } = k, { mat } = stoneOf(k, n), tones = paveTones(n), along = z1 - z0 >= x1 - x0, L = along ? z1 - z0 : x1 - x0, W = along ? x1 - x0 : z1 - z0;
  b.within(along ? frame(v3((x0 + x1) / 2, 0, z0)) : frame(v3(x0, 0, (z0 + z1) / 2), Math.PI / 2), () => {
    b.quad(mat, v3(-W / 2, 0.036, L), v3(W / 2, 0.036, L), v3(W / 2, 0.036, 0), v3(-W / 2, 0.036, 0), shade(tones[1], 3, 0.02), 1.4);
    if (far) return;
    const m = Math.max(1, Math.round(L / 0.66)); for (let i = 0; i < m; i++) for (let j = 0; j < 2; j++) { const o = (i % 2 ? 0.1 : -0.1) * W; b.slab(mat, j ? o + 0.01 : -W / 2, j ? W / 2 : o - 0.01, 0.03, 0.066, (L * i) / m + 0.012, (L * (i + 1)) / m - 0.012, pick(tones, seed + i * 3 + j), { bev: 0.015 }); }
  });
}
/** Rundes Pflaster um `at` zwischen `r0` und `r1`, ab Stufe 4 mit farbigem Ring am Rand; Oberkante 6 cm. */
export function roundPlaza(k: Kits, n: number, at: V, r0: number, r1: number, seed: number) {
  const { b, a, far } = k, { mat } = stoneOf(k, n), tones = paveTones(n), base = shade(tones[1], 3, 0.02);
  b.grid(mat, range(0, TAU, far ? 16 : 36), [0.001, r1], (q, s) => ({ p: pol(q, s, 0.04).add(at), uv: [Math.sin(q) * s, Math.cos(q) * s], c: base, s: 0.86 }), { closed: true, flip: true });
  if (!far) b.within(frame(at), () => roundPaving(b, { ...a.m, marble: mat }, r0, r1, 0.062, 0.62, seed, (e, s) => (n > 3 && e > r1 - 0.75 && e < r1 - 0.1 ? shade([0x5f87a8, 0xb98a78, 0x5d86b8][n - 4], s, 0.06) : pick(tones, s))));
}

// ── Licht ───────────────────────────────────────────

/** Fackel der Stufe: Holzfackel, Feuerbecken, Bronzelampe, Fackelpfosten aus Eisen. */
export function light(k: Kits, n: number, at: V, seed: number) {
  if (n === 2) torch(k.t, at, seed); else if (n === 3) B.brazier(k.b, k.a.bronze, at); else if (n === 4) A.lampStand(k.b, k.a.m, at, 1.2); else torchPost(k.H, at, seed);
}
/** Flamme dazu, für `fires`. */
export const lightFire = (n: number, at: V) => (n > 4 ? torchFlame(at) : { at: at.clone().add(v3(0, [0, 0, TORCH_H, 0.84, 1.17][n], 0)), r: [0, 0, 0.08, 0.13, 0.12][n], h: 0.45, light: 4 });
/** Gepflasterter Bogen um einen Arbeitsplatz `c`, damit der Weg vom Eingang dort ankommt: Halbmesser `r0`…`r1`, Winkel `a0`…`a1` ab der Vorderseite. */
export function ringWay(k: Kits, n: number, c: V, r0: number, r1: number, a0: number, a1: number, seed: number) {
  const { b, far } = k, { mat } = stoneOf(k, n), tones = paveTones(n), rows = far ? 1 : 2, g = far ? 0 : 0.012;
  b.within(frame(c), () => {
    for (let j = 0; j < rows; j++) {
      const p = lerp(r0, r1, j / rows) + g, q = lerp(r0, r1, (j + 1) / rows) - g, m = far ? 4 : Math.max(2, Math.round(((a1 - a0) * (p + q)) / 2 / 0.62));
      for (let i = 0; i < m; i++) { const u = lerp(a0, a1, i / m) + g / q, v = lerp(a0, a1, (i + 1) / m) - g / q, y = 0.066, col = pick(tones, seed + i * 3 + j); b.quad(mat, pol(u, q, y), pol(v, q, y), pol(v, p, y), pol(u, p, y), col, 1.4); b.quad(mat, pol(u, q, 0), pol(v, q, 0), pol(v, q, y), pol(u, q, y), col, 1.4); }
    }
  });
}
