// Pflanzen und Waldboden der Urzeit: Büsche mit Beeren, Tannen, Laubbäume, Farn, Pilze, Baumstümpfe, Schilf und Reisigzäune.
// Von weitem wenige runde Flächen, von nahem einzelne Blätter und Nadeln. Alles steht auf y = 0, Ursprung = Stammfuß.
import * as THREE from 'three';
import { hash01 } from './kit';
import { cattail, REED } from './lager';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { bark, peeled, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

export const LEAF = [0x7fa545, 0x6a963c, 0x93b552, 0x5c8a3c];
export const BLUE_LEAF = [0x6f9c5c, 0x5e8c54, 0x86ad66, 0xa1a552];
export const HAZEL_LEAF = [0xa3b549, 0x8ba443, 0xbfc05a, 0x779640];
export const FIR = [0x7ba055, 0x6b934c, 0x8fb062, 0x5f8a4c];

/** Blatt als geknickte Raute; `n` = Normale für weiches Licht. */
export function leaf(t: UrzeitBuilder, p: V, d: V, len: number, w: number, n: V, c: THREE.Color, s = 1) {
  const { b, m } = t, side = v3(0, 0, 0).crossVectors(d, n).normalize().multiplyScalar(w / 2), mid = p.clone().addScaledVector(d, len * 0.45).addScaledVector(n, -len * 0.06), tip = p.clone().addScaledVector(d, len);
  const l = mid.clone().sub(side), r = mid.clone().add(side), nl = n.clone().addScaledVector(side, -3).normalize(), nr = n.clone().addScaledVector(side, 3).normalize();
  for (const [q, nn, k] of [[p, nl, 0.8], [tip, nl, 1.05], [l, nl, 1], [p, nr, 0.8], [r, nr, 1], [tip, nr, 1.05]] as const) b.vertex(m.plant, q, nn, 0, 0, c, k * s);
}

export interface Lobe { p: V; r: number }
/** Zufällige Punkte auf der Außenseite mehrerer Kugeln (Laub, Beeren, Früchte). */
function onLobes(lobes: Lobe[], n: number, seed: number, low: number, put: (p: V, d: V, i: number) => void) {
  const sum = lobes.reduce((s, l) => s + l.r * l.r, 0);
  for (let i = 0; i < n; i++) {
    const s = seed + i * 5;
    let q = hash01(s) * sum, L = lobes[0];
    for (const l of lobes) { L = l; if ((q -= l.r * l.r) <= 0) break; }
    const y = lerp(low, 1, hash01(s + 1)), a = hash01(s + 2) * TAU, f = Math.sqrt(1 - y * y), d = v3(Math.sin(a) * f, y, Math.cos(a) * f), p = L.p.clone().addScaledVector(d, L.r);
    if (p.y > 0.03 && lobes.every((l) => l === L || l.p.distanceTo(p) > l.r * 0.86)) put(p, d, i);
  }
}

/** Laub aus einzelnen Blättern auf kugeligen Zweigpartien. */
export function foliage(t: UrzeitBuilder, lobes: Lobe[], n: number, size: number, tones: number[], seed: number, farLeaves = 0) {
  // `farLeaves`: so viele große Blätter trägt auch die Fernfassung (große Kronen wirken sonst wie glatte Kugeln)
  const { b, m, hi } = t, rough = !hi && farLeaves > 0, core = new THREE.Color(tones[1]).multiplyScalar(hi ? 0.3 : 0.95), top = new THREE.Color(tones[2]);
  for (const [i, l] of lobes.entries()) b.grid(m.plant, range(0, TAU, hi || rough ? 8 : l.r > 0.97 ? 11 : 6), range(-1.45, 1.55, hi || rough ? 5 : l.r > 0.97 ? 6 : 3), (a, e) => {
    const d = v3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), r = hi ? l.r * 0.7 : rough ? l.r * (0.84 + 0.34 * hash01(Math.round(((a % TAU) / TAU) * 8) * 7 + Math.round(e * 9) * 31 + i * 57)) : l.r * (1.02 + 0.14 * Math.sin(a * 3 + i + seed) * Math.cos(e) + (l.r > 0.97 ? 0.07 * Math.sin(a * 5 + e * 6 + i) : 0)) + 0.17, p = l.p.clone().addScaledVector(d, r);
    return { p: p.setY(Math.max(0.01, p.y)), uv: [a, e], c: hi ? core : rough ? new THREE.Color(tones[Math.floor(hash01(Math.round(a * 9) + e * 77 + i * 13) * tones.length)]).multiplyScalar(0.35 + 0.6 * hash01(Math.round((a % TAU) * 9) * 3 + Math.round(e * 9) * 17 + i * 5)) : core.clone().lerp(top, smoothstep(d.y, -0.2, 0.9) * 0.6), s: hi ? 1 : 0.74 + 0.3 * smoothstep(d.y, -0.8, 0.5) };
  }, { closed: true });
  if (!hi && !rough) return;
  if (rough) { n = farLeaves; size *= 2.3; }
  onLobes(lobes, n, seed, -0.75, (p, d, i) => {
    // Jedes dritte Blatt liegt größer und dunkler innen, damit das Laub dicht wirkt
    const inner = i % 3 === 0, big = inner ? 1.75 : 1, s = seed + 7000 + i * 6, spin = v3(hash01(s) - 0.5, hash01(s + 1) - 0.72, hash01(s + 2) - 0.5).multiplyScalar(1.7), dir = d.clone().multiplyScalar(0.55).add(spin).normalize(), nn = d.clone().add(v3(0, 0.45, 0)).addScaledVector(spin, 0.18).normalize();
    // unten hängende Blätter enden über dem Boden
    if (p.y < 0.35 && dir.y < 0) dir.setY(dir.y * 0.25).normalize();
    leaf(t, p.addScaledVector(d, (hash01(s + 3) - 0.65) * size * 1.1 - (inner ? size * 0.55 : 0)), dir, size * big * (0.75 + hash01(s + 4) * 0.55), size * big * 0.62, nn, shade(tones[Math.floor(hash01(s + 5) * tones.length)], s, 0.16), (inner ? 0.6 : 1) * (0.66 + 0.42 * smoothstep(d.y, -0.7, 0.7)));
  });
}

export interface BushOptions { tones?: number[]; fruit?: number[]; fruits?: number; size?: number; leaf?: number; leaves?: number; nuts?: boolean }
/** Busch mit Radius `R` und Höhe `h`; `fruit` = Farben der Beeren, die in kleinen Trauben hängen. */
export function bush(t: UrzeitBuilder, at: V, R: number, h: number, seed: number, o: BushOptions = {}) {
  const { b, m, hi } = t, tones = o.tones ?? LEAF, lobes: Lobe[] = [{ p: v3(0, h * 0.58, 0), r: Math.min(R * 0.7, h * 0.5) }];
  const n = 5;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + seed, r = R * (0.42 + hash01(seed + i) * 0.1); lobes.push({ p: pol(a, R - r, Math.max(r * 0.75, h * (0.3 + hash01(seed + i + 9) * 0.28))), r }); }
  b.within(frame(at, hash01(seed) * TAU), () => {
    if (hi) for (let i = 0; i < 4; i++) t.log(pol(i * 1.57, 0.06, -0.02), pol(i * 1.05 + 0.3, R * 0.5, h * 0.6), 0.025, 0.012, { tint: bark(seed + i), seed: seed + i, seg: 5, rings: 2 });
    foliage(t, lobes, o.leaves ?? Math.round(780 * R * h), o.leaf ?? 0.19, tones, seed);
    if (!o.fruit) return;
    const size = o.size ?? 0.03, F = o.fruit;
    onLobes(lobes, hi ? o.fruits ?? 28 : 9, seed + 333, -0.35, (p, d, i) => {
      if (!hi) { b.blob(m.plant, p, 0.075, 0.075, 0.075, new THREE.Color(F[i % F.length]), i); return; }
      for (let k = 0; k < 2; k++) {
        const q = p.clone().addScaledVector(d, size * 1.4).add(v3((hash01(i * 9 + k) - 0.5) * size * 3.2, -k * size * 0.95, (hash01(i * 9 + k + 4) - 0.5) * size * 3.2));
        b.blob(m.plant, q, size, size * (o.nuts ? 1.25 : 1), size, shade(F[(i + k) % F.length], i + k, 0.14), k, 1, 0.02, 5, 3);
        if (o.nuts) for (let e = 0; e < 3; e++) leaf(t, q.clone().add(v3(0, size * 1.1, 0)), pol(e * 2.1 + i, 0.7, -0.8).normalize(), size * 1.9, size * 1.5, pol(e * 2.1 + i, 1, 0.3), shade(0xbccb6a, i + e, 0.1));
      }
    });
  });
}

/** Tanne mit hängenden Ästen aus Nadelzweigen. */
export function fir(t: UrzeitBuilder, at: V, H: number, R: number, seed: number) {
  const { b, m, hi } = t;
  b.within(frame(at, hash01(seed) * TAU), () => {
    t.log(v3(0, -0.05, 0), v3(0, H * 0.96, 0), 0.05 * H * 0.6, 0.02, { tint: bark(seed), seed, seg: 9, rings: 7, ground: true, bend: 0.03 });
    const tiers = hi ? 13 : 4, y0 = 0.13, rad = (k: number) => R * Math.pow(1 - k, 0.82);
    for (let j = 0; j < tiers; j++) {
      const k = j / tiers, y = H * lerp(y0, 0.95, k), r = rad(k) * (0.94 + hash01(seed + j) * 0.12) + 0.06;
      if (!hi) {
        b.grid(m.plant, range(0, TAU, 7), [0, 1], (a, q) => ({ p: pol(a + j, q ? 0.01 : r * (1 + 0.12 * Math.sin(a * 7)), y + (q ? Math.min(H * 0.3, H * 0.98 - y) : -0.1 * H * (1 - k) * 0.7)), uv: [a, q], c: shade(FIR[(j + 1) % 3], seed + j, 0.06), s: q ? 1.05 : 0.8 }), { closed: true });
        continue;
      }
      b.lathe(m.plant, [[r * 0.62, y - r * 0.2], [0.02, y + H * 0.09]], 9, () => new THREE.Color(0x46683a));
      const n = Math.max(5, Math.round(6 + r * 4.6));
      for (let i = 0; i < n; i++) {
        const s = seed + j * 60 + i * 3, a = ((i + hash01(s) * 0.5 + (j % 2) * 0.5) / n) * TAU, len = r * (0.86 + hash01(s + 1) * 0.24), out = pol(a, 1, 0), side = v3(out.z, 0, -out.x), c = shade(FIR[Math.floor(hash01(s + 2) * 4)], s, 0.12);
        const bough = (q: number) => out.clone().multiplyScalar(q * len).add(v3(0, y - len * (0.42 * q - 0.17 * q * q * q) , 0));
        const N = Math.max(4, Math.round(len * 9.5));
        for (let e = 0; e < N; e++) {
          const q = 0.12 + (e / N) * 0.86, p = bough(q), w = (0.2 + 0.25 * Math.sin(Math.min(1, q * 1.15) * Math.PI)) * Math.min(1, len * 0.9);
          for (const f of [-1, 1]) t.blade(m.plant, p, out.clone().multiplyScalar(0.75).addScaledVector(side, f).add(v3(0, -0.24 - hash01(s + e) * 0.16, 0)).normalize(), w, 0.097, v3(0, 1, 0), c, 0.72, 1.18, v3(0, 0.8, 0).addScaledVector(out, 0.55).normalize());
        }
        t.blade(m.plant, bough(0.86), out.clone().add(v3(0, -0.2, 0)).normalize(), len * 0.24 + 0.05, 0.1, v3(0, 1, 0), c, 0.9, 1.25);
      }
    }
    if (hi) for (let i = 0; i < 9; i++) t.blade(m.plant, v3(0, H * 0.92, 0), pol(i * 0.7, 0.32, 1).normalize(), 0.3, 0.06, pol(i * 0.7, 1, 0.2), shade(FIR[2], i, 0.1), 0.8, 1.2);
  });
}

/** Laubbaum mit rundem Wipfel; `fruit` = Früchte im Laub. Rückgabe: Kugeln des Wipfels (im System des Baums). */
export function leafTree(t: UrzeitBuilder, at: V, H: number, R: number, seed: number, o: { tones?: number[]; fruit?: (p: V, i: number) => void; fruits?: number; leaves?: number; /** Blätter der Fernfassung, siehe `foliage`. */ farLeaves?: number } = {}): Lobe[] {
  const { b } = t, fork = H * 0.42, C = v3(0, H - R * 0.86, 0), lobes: Lobe[] = [{ p: C.clone().add(v3(0, R * 0.3, 0)), r: R * 0.58 }];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + seed, r = R * (0.44 + hash01(seed + i) * 0.08); lobes.push({ p: pol(a, R - r, (hash01(seed + i + 9) - 0.6) * R * 0.5).add(C), r }); }
  b.within(frame(at), () => {
    t.log(v3(0, -0.06, 0), v3(0.05, fork, 0), H * 0.046, H * 0.034, { tint: bark(seed), seed, seg: 13, rings: 8, knots: 2, ground: true, bend: 0.05 });
    for (let i = 0; i < 5; i++) t.log(v3(0.05, fork - 0.12, 0), lobes[i + 1].p.clone().multiplyScalar(0.92).add(v3(0, 0.06 * R, 0)), H * 0.024, H * 0.01, { tint: bark(seed + i), seed: seed + i, seg: 8, rings: 5, bend: 0.06 });
    // Wurzelanläufe
    if (t.hi) for (let i = 0; i < 5; i++) t.log(pol(i * 1.26 + seed, H * 0.03, 0.2), pol(i * 1.26 + seed, H * 0.1, -0.03), H * 0.018, H * 0.008, { tint: bark(seed + i), seed: seed + i, seg: 7, rings: 3 });
    foliage(t, lobes, o.leaves ?? 2600, 0.27, o.tones ?? LEAF, seed, o.farLeaves);
    if (o.fruit) onLobes(lobes, t.hi ? o.fruits ?? 30 : 12, seed + 91, -0.8, (p, d, i) => o.fruit!(p.addScaledVector(d, 0.05), i));
  });
  return lobes;
}

/** Farnbüschel mit gefiederten Wedeln. */
export function fern(t: UrzeitBuilder, at: V, size: number, seed: number) {
  const { b, m, hi } = t, n = hi ? 9 : 4;
  b.within(frame(at), () => {
    for (let i = 0; i < n; i++) {
      const s = seed + i * 3, a = ((i + hash01(s) * 0.5) / n) * TAU, len = size * (0.8 + hash01(s + 1) * 0.4), out = pol(a, 1, 0), side = v3(out.z, 0, -out.x), c = shade([0x86ad48, 0x739e42, 0x9bba58][i % 3], s, 0.1);
      const p = (q: number) => out.clone().multiplyScalar(len * q * 0.9).setY(len * (0.95 * Math.sin(q * 2.3) * 0.75));
      if (!hi) { t.blade(m.plant, v3(0, 0, 0), p(0.75).normalize(), len, len * 0.42, v3(0, 1, 0), c); continue; }
      for (let e = 1; e < 12; e++) {
        const q = e / 12, w = len * 0.34 * Math.sin(Math.min(1, q * 1.1 + 0.12) * Math.PI);
        for (const f of [-1, 1]) t.blade(m.plant, p(q), side.clone().multiplyScalar(f).addScaledVector(out, 0.35).add(v3(0, -0.12, 0)).normalize(), w, len * 0.095, v3(0, 1, 0), c, 0.72, 1.1);
      }
      t.blade(m.plant, p(0.9), out.clone().add(v3(0, -0.5, 0)).normalize(), len * 0.18, len * 0.06, v3(0, 1, 0), c);
    }
  });
}

/** Pilz; `kind` 0 = Steinpilz, 1 = Fliegenpilz, 2 = Pfifferling. */
export function mushroom(t: UrzeitBuilder, at: V, h: number, kind: 0 | 1 | 2, seed: number) {
  const { b, m, hi } = t, c = [0xa8693a, 0xd23c28, 0xf0ac3a][kind], r = h * (kind === 2 ? 0.42 : 0.52), seg = hi ? 9 : 12;
  b.within(frame(at, hash01(seed) * 6, (hash01(seed + 1) - 0.5) * 0.3), () => {
    b.lathe(m.stone, [[h * 0.2, 0], [h * 0.14, h * 0.4], [h * 0.12, h * 0.72]], seg, () => shade(kind === 2 ? 0xf4c062 : 0xfaeed4, seed, 0.05));
    b.lathe(m.stone, kind === 2 ? [[h * 0.1, h * 0.5], [r, h * 0.95], [r * 0.9, h], [0.001, h * 0.86]] : [[h * 0.1, h * 0.66], [r, h * 0.62], [r * 0.98, h * 0.72], [r * 0.66, h * 0.93], [0.001, h]], seg, (_a, k) => shade(kind !== 2 && k < 1 ? 0xf3e2c0 : c, seed, 0.1));
    if (hi && kind === 1) for (let i = 0; i < 6; i++) { const q = 0.25 + (i % 3) * 0.26; b.blob(m.stone, pol(i * 2.4, r * q, h * lerp(1, 0.78, q * q)), h * 0.05, h * 0.03, h * 0.05, new THREE.Color(0xfff6e6), i, 1, 0.05, 5, 2); }
  });
}
export function mushrooms(t: UrzeitBuilder, at: V, r: number, n: number, kind: 0 | 1 | 2, seed: number, size = 0.16) {
  for (let i = 0; i < n; i += t.hi ? 1 : 3) mushroom(t, pol(i * 2.4 + seed, Math.sqrt((i + 0.3) / n) * r, 0).add(at), size * (0.55 + hash01(seed + i) * 0.7) * (t.hi ? 1 : 1.4), kind, seed + i);
}

/** Baumstumpf mit Wurzeln und Jahresringen. */
export function stump(t: UrzeitBuilder, at: V, r: number, h: number, seed: number) {
  t.log(at.clone().setY(at.y - 0.05), at.clone().add(v3(0.02, h, 0)), r * 1.12, r, { tint: bark(seed), seed, seg: 18, rings: 6, ground: true, bend: 0 });
  for (let i = 0; i < (t.hi ? 6 : 3); i++) { const a = i * (t.hi ? 1.05 : 2.1) + seed; t.log(pol(a, r * 0.7, h * 0.4).add(at), pol(a + 0.15, r * 2.1, -0.03).add(at), r * 0.42, r * 0.16, { tint: bark(seed + i), seed: seed + i, seg: 8, rings: 4 }); }
}

/** Belaubter Zweig von `p` in Richtung `d`. */
export function twig(t: UrzeitBuilder, p: V, d: V, len: number, seed: number, tones = LEAF) {
  const { m, hi } = t;
  if (!hi) { t.blade(m.plant, p, d, len, len * 0.45, v3(0.3, 0.8, 0.5), shade(tones[seed % tones.length], seed, 0.1)); return; }
  t.tube(m.bark, [p, p.clone().addScaledVector(d, len)], (k) => 0.012 - k * 0.007, v3(0, 1, 0.2), bark(seed), { sides: 4 });
  const [x, z] = t.axes(d);
  for (let i = 0; i < 13; i++) { const a = i * 2.4, o = x.clone().multiplyScalar(Math.sin(a)).addScaledVector(z, Math.cos(a)); leaf(t, p.clone().addScaledVector(d, len * (0.16 + (i / 13) * 0.86)), o.clone().addScaledVector(d, 0.7).normalize(), 0.165, 0.095, o.clone().add(v3(0, 0.9, 0)).normalize(), shade(tones[i % tones.length], seed + i, 0.15)); }
}

/** Reisigzaun entlang `path(0…1)`: Pflöcke, dazwischen liegende Äste, obenauf Zweige. */
export function brushFence(t: UrzeitBuilder, path: (k: number) => V, len: number, h: number, seed: number) {
  const { m, hi } = t, n = Math.max(2, Math.round(len / 0.95)), rows = hi ? Math.round(h / 0.12) : 3, r = hi ? 0.036 : 0.085;
  const side = (k: number) => { const d = path(Math.min(1, k + 0.02)).sub(path(Math.max(0, k - 0.02))).normalize(); return v3(d.z, 0, -d.x); };
  for (let i = 0; i <= n; i++) for (const f of [-1, 1]) { const p = path(i / n).addScaledVector(side(i / n), f * 0.095), s = seed + i * 4 + f; if (hi || f > 0) t.log(p.clone().setY(-0.05), p.clone().add(v3((hash01(s) - 0.5) * 0.08, h + 0.12 + hash01(s + 1) * 0.22, 0)), 0.042, 0.034, { mat: i % 2 ? m.wood : m.bark, tint: i % 2 ? peeled(s) : bark(s), seed: s, seg: 7, rings: 3, point: 0.09 }); }
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const s = seed + 100 + i * 20 + j, y = 0.06 + (j / rows) * h, w = 0.12 / len, j0 = (hash01(s) - 0.5) * 0.07;
    t.log(path(Math.max(0, i / n - w * (0.6 + hash01(s + 1)))).add(v3(0, y + j0, 0)), path(Math.min(1, (i + 1) / n + w * (0.6 + hash01(s + 2)))).add(v3(0, y - j0, 0)), r * (0.8 + hash01(s + 3) * 0.5), r * 0.6, { mat: s % 3 ? m.bark : m.wood, tint: s % 3 ? bark(s) : peeled(s), seed: s, seg: 6, rings: 3, bend: 0.035 });
  }
  for (let i = 0; i < n * (hi ? 4 : 1); i++) { const s = seed + 700 + i * 3, k = (i + 0.5) / (n * (hi ? 4 : 1)); twig(t, path(k).setY(h * (0.6 + hash01(s) * 0.45)), side(k).multiplyScalar(hash01(s + 1) - 0.5).add(v3((hash01(s + 2) - 0.5) * 1.4, 0.55, (hash01(s + 3) - 0.5) * 1.4)).normalize(), 0.42, s, i % 3 ? LEAF : HAZEL_LEAF); }
}

const GREEN_REED = [0x9db552, 0x86a548, 0xb3c264, 0x76983f];
/** Stehendes Schilf mit Rohrkolben; `spot(i)` = Fuß des Halms oder null, `depth` = wie viel tiefer der Halm im Boden steckt (die Blätter bleiben oben). */
export function reeds(t: UrzeitBuilder, n: number, spot: (i: number) => V | null, h: number, seed: number, depth?: (p: V) => number) {
  const { b, m, hi } = t;
  for (let i = 0; i < n; i += hi ? 1 : 7) {
    const p = spot(i);
    if (!p) continue;
    const s = seed + i * 7, down = depth ? depth(p) : 0, leafy = h * (0.72 + hash01(s) * 0.42), H = leafy + down, a = hash01(s + 1) * TAU, dry = hash01(s + 2) > 0.82, c = shade(dry ? REED[i % 4] : GREEN_REED[Math.floor(hash01(s + 3) * 4)], s, 0.14), out = pol(a, 1, 0);
    p.y -= down;
    if (!hi) { t.blade(m.plant, p, out.clone().multiplyScalar(0.12).add(v3(0, 1, 0)).normalize(), H, 0.24, out, c, 0.7, 1.15); if (i % 21 === 0) b.blob(m.stone, p.clone().add(v3(0, H * 1.02, 0)), 0.06, 0.16, 0.06, new THREE.Color(0x8a5230), 1); continue; }
    t.blade(m.plant, p, out.clone().multiplyScalar(0.07).add(v3(0, 1, 0)).normalize(), H, 0.03, out, c, 0.62, 1.1);
    for (let e = 0; e < 3; e++) {
      // lange Blätter, die oben überhängen
      const q = pol(a + e * 2.1, 1, 0), base = p.clone().add(v3(0, down + leafy * (0.08 + e * 0.16), 0)), L = leafy * (0.62 - e * 0.08), w = 0.02, sd = v3(q.z, 0, -q.x).multiplyScalar(w), mid = base.clone().addScaledVector(q, L * 0.2).add(v3(0, L * 0.72, 0)), tip = base.clone().addScaledVector(q, L * (0.5 + hash01(s + e) * 0.2)).add(v3(0, L * (0.78 + hash01(s + e + 3) * 0.18), 0)), nn = q.clone().add(v3(0, 0.5, 0)).normalize();
      for (const [u, k] of [[base.clone().sub(sd), 0.65], [base.clone().add(sd), 0.65], [mid.clone().add(sd), 0.95], [base.clone().sub(sd), 0.65], [mid.clone().add(sd), 0.95], [mid.clone().sub(sd), 0.95], [mid.clone().sub(sd), 0.95], [mid.clone().add(sd), 0.95], [tip, 1.18]] as const) b.vertex(m.plant, u, nn, 0, 0, c, k);
    }
    if (i % 9 === 0) { const e = p.clone().addScaledVector(out, 0.08).add(v3(0, H * 0.98, 0)); cattail(t, p, e, e.clone().sub(p).normalize(), s); }
  }
}

/** Trittspuren von Hirschen entlang einer Punktreihe. */
export function tracks(t: UrzeitBuilder, path: (k: number) => V, n: number, seed: number) {
  if (!t.hi) return;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), p = path(k), d = path(Math.min(1, k + 0.02)).sub(path(Math.max(0, k - 0.02))).normalize(), s = i % 2 ? 1 : -1;
    t.b.within(frame(v3(p.x + d.z * s * 0.13 + (hash01(seed + i) - 0.5) * 0.06, 0.036, p.z - d.x * s * 0.13), Math.atan2(d.x, d.z)), () => { for (const f of [-1, 1]) t.b.grid(t.m.stone, range(0, TAU, 9), [0.001, 1], (a, q) => ({ p: v3(f * 0.034 + Math.sin(a) * 0.026 * q, 0, Math.cos(a) * 0.075 * q), uv: [a, q], c: new THREE.Color(q > 0.5 ? 0x8d6a45 : 0x5e4229) }), { closed: true, flip: true }); });
  }
}

/** Waldboden: mischt Moos, Laub und Erde in die Farbe des Hofs (`yard`). */
export function forestFloor(x: number, z: number, c: THREE.Color, amount: number) {
  const n = soft(x * 0.8 + 40, z * 0.8 + 40, 361), f = soft(x * 2.7 + 40, z * 2.7 + 40, 362);
  c.lerp(new THREE.Color(f > 0.5 ? 0x93a653 : 0x7d9447), amount * (0.35 + 0.65 * smoothstep(n, 0.25, 0.6))).lerp(new THREE.Color(0xa8773f), amount * 0.5 * smoothstep(f, 0.68, 0.85));
}
