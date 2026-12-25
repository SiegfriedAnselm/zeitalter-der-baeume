// Gemeinsame Teile der Ausbaustufen rund ums Feuer (Gruppe A2.4: Köhlerei, Brennofen, Steinofen, Töpferei): runder Ofen mit Kuppel in der Bauweise
// der Epoche, Ofentore mit echtem, warm verrußtem Raum dahinter, Schiebetor mit Gegengewicht. `n` = Baustil 3–6 (Epoche der Stufe).
// Meter, Ursprung = Mitte des Ofens am Boden; Winkel wie `pol` (0 = +Z).
import * as THREE from 'three';
import * as A from './antike';
import * as B from './bronze';
import { cycle, track } from './fliessen';
import { fitting } from './grube-stufen';
import { hash01 } from './kit';
import { stoneOf } from './krieger-stufen';
import { arcStones } from './kultur';
import { wheelOf } from './lager-stufen';
import { RUBBLE_TILE } from './mittelalter';
import type { Fire } from './ofen';
import { ASHLAR_TONES, GOLD, PATINA_TONES, tone } from './renaissance';
import type { Kits, StageSpec } from './stufen';
import { BRICK_TILE, frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { ROPE } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;
type Part = NonNullable<StageSpec['moving']>[number];

// ── Maße ────────────────────────────────────────────

/** Ofentor: `a` = Winkel, `w` = halbe lichte Weite, `h` = lichte Höhe im Scheitel, `y` = Höhe der Sohle, `deep` = Tiefe des Raums ab der Vorderkante. */
export interface Mouth { a: number; w: number; h: number; y?: number; deep: number; /** Breite des Gewändes. */ T?: number; /** So weit steht das Gewände vor der Wand. */ out?: number; /** Rückwand weglassen (dort steht schon etwas). */ open?: boolean; /** Schmuck über dem Sturz. */ crest?: boolean }
export interface Kiln {
  /** Radius und Höhe der senkrechten Wand, Höhe der Kuppel darüber. */
  r: number; h: number; cap: number;
  /** Radius und Höhe des Schlots im Scheitel. */
  rv: number; hv: number;
  mouths: Mouth[]; seed: number;
  /** Säulen, Strebepfeiler oder Pilaster ringsum (Winkel). */
  piers?: number[];
  /** `earth` = Kuppel aus gestampfter Erde, das Grün legt der Aufrufer darauf; `copper` = Kupferhaube. */
  dome?: 'brick' | 'earth' | 'copper';
}
/** Vorderkante eines Tors, Abstand von der Ofenmitte. */
export const mouthFront = (q: Kiln, o: Mouth) => q.r + (o.out ?? 0.12);
/** Punkt der Kuppel: `u` 0 = Traufe … 1 = Schlot, als [Radius, Höhe]. */
export const domeAt = (q: Kiln, u: number): [number, number] => { const f = (u * Math.PI) / 2; return [q.rv + (q.r * 0.97 - q.rv) * Math.cos(f), q.h + q.cap * Math.sin(f)]; };
/** Höhe des Ofens im Abstand `d` von der Mitte. */
export const kilnTop = (q: Kiln, d: number) => { for (let u = 0; u <= 1; u += 0.02) { const [r, y] = domeAt(q, u); if (r <= d) return y; } return q.h + q.cap; };
export const ventTop = (q: Kiln) => q.h + q.cap + q.hv;
const off = (a: number, e: number) => Math.abs(Math.atan2(Math.sin(a - e), Math.cos(a - e)));

// ── Ofen ────────────────────────────────────────────

const HOT = new THREE.Color(0xc4683c), SOOTY = new THREE.Color(0x5e4030);
/** Wand der Epoche: Putz auf Lehm, Marmorquader, Bruchstein, heller Backstein. */
function wallOf(k: Kits, n: number): [THREE.Material, THREE.Color, number] {
  if (n === 3) return [k.x.m.daub, new THREE.Color(0xf6dcae), 1.2];
  if (n === 4) return [k.a.m.ashlar, new THREE.Color(0xffffff), A.ASHLAR_TILE];
  return n === 5 ? [k.M.m.rubble, new THREE.Color(0xffffff), RUBBLE_TILE] : [k.S.m.brick, new THREE.Color(0xffffff), BRICK_TILE];
}
export function kiln(k: Kits, n: number, q: Kiln) {
  const { b, x, a, far } = k, { r, h, seed } = q, { mat, c } = stoneOf(k, n), [body, tint, tile] = wallOf(k, n), [met, mc] = fitting(k, n), seg = far ? 24 : 60, edge = 0.1;
  const angles = [...new Set([...range(0, TAU, seg), ...q.mouths.flatMap((o) => { const d = Math.asin(Math.min(0.99, (o.w + edge) / r)), w = (e: number) => ((e % TAU) + TAU) % TAU; return [w(o.a - d), w(o.a + d)]; })])].sort((p, s) => p - s);
  const heights = [...new Set([0, h, ...(far ? [] : range(0, h, 7)), ...q.mouths.flatMap((o) => [o.y ?? 0, Math.min(h, (o.y ?? 0) + o.h + edge)])])].sort((p, s) => p - s);
  const taper = (y: number) => r * (1 - 0.03 * (y / h));
  b.grid(body, angles, heights, (e, y) => { const m = soft(Math.sin(e) * 3 + 20, Math.cos(e) * 3 + y * 1.4 + 20, seed % 97); return { p: pol(e, taper(y) + (n === 3 && !far ? (m - 0.5) * 0.05 : 0), y), uv: [(e * r) / tile, y / tile], c: n === 3 ? tint.clone().lerp(HOT, 0.24 * m) : tint, s: 0.84 + 0.16 * smoothstep(y, 0, 0.7) }; },
    { closed: true, skip: (e, y) => q.mouths.some((o) => off(e, o.a) < Math.asin(Math.min(0.99, (o.w + edge) / r)) && y > (o.y ?? 0) && y < (o.y ?? 0) + o.h + edge) });
  // Sockel zwischen den Toren
  const low = q.mouths.filter((o) => (o.y ?? 0) < 0.3).map((o) => ({ a: ((o.a % TAU) + TAU) % TAU, d: Math.asin(Math.min(0.99, (o.w + (o.T ?? 0.24)) / r)) })).sort((p, s) => p.a - s.a);
  const arcs: Array<[number, number]> = low.length ? low.map((o, i) => [o.a + o.d, i + 1 < low.length ? low[i + 1].a - low[i + 1].d : low[0].a - low[0].d + TAU]) : [[0, TAU]];
  for (const [i, [a0, a1]] of arcs.entries()) if (a1 - a0 > 0.05) arcStones(b, mat, { r0: r - 0.1, r1: r + 0.1, y0: -0.03, y1: 0.34, a0, a1 }, 0.62, (s) => c(s), seed + i * 40, { outer: true, inner: false, bev: 0.03 });
  // Kranz über der Wand, darüber die Kuppel
  arcStones(b, mat, { r0: r * 0.9, r1: r + 0.11, y0: h - 0.17, y1: h + 0.05, a0: 0, a1: TAU }, 0.7, (s) => (n === 3 ? shade(B.RED, s, 0.05) : c(s)), seed + 300, { outer: true, inner: false, bev: 0.03 });
  if (!far) { b.grid(mat, range(0, TAU, 40), [0, 1], (e, u) => ({ p: pol(e, lerp(r * 0.96, r + 0.11, u), h - 0.17), uv: [e * r, u], c: c(seed), s: 0.7 }), { closed: true, flip: true });
    if (n === 4) for (let i = 0, N = Math.round(r * 24); i < N; i++) { const e = (e: number, y: number) => pol((e / N) * TAU, r + 0.115, y); b.band(a.m.paint, e(i, h - 0.14), e(i + 1, h - 0.14), e(i + 1, h + 0.02), e(i, h + 0.02), A.BAND.meander, 2); } }
  const rows = far ? 5 : 14, dome = q.dome ?? 'brick', [dm, dt] = dome === 'copper' ? [k.S.r.patina, 1.4] : dome === 'earth' ? [far ? k.t.m.parts.mound : k.t.m.parts.mound, 1.3] : n === 3 ? [x.m.daub, 1.2] : [n === 6 ? k.S.m.brick : k.M.m.brick, BRICK_TILE];
  const len = Array.from({ length: rows + 1 }, () => 0); for (let i = 1; i <= rows; i++) { const [r0, y0] = domeAt(q, (i - 1) / rows), [r1, y1] = domeAt(q, i / rows); len[i] = len[i - 1] + Math.hypot(r1 - r0, y1 - y0); }
  b.grid(dm, range(0, TAU, far ? 18 : 48), range(0, rows, rows), (e, i) => {
    const [rr, y] = domeAt(q, i / rows), m = soft(Math.sin(e) * rr * 1.7 + 30, Math.cos(e) * rr * 1.7 + 30, seed % 89), u = i / rows;
    const col = dome === 'copper' ? pick(PATINA_TONES, seed + Math.floor((e / TAU) * 16) * 7 + i) : dome === 'earth' ? new THREE.Color(0xb48e62).lerp(new THREE.Color(0x86705c), 0.3 + 0.5 * u * m) : n === 3 ? new THREE.Color(0xe09a62).lerp(new THREE.Color(0xc06a42), m).lerp(SOOTY, 0.35 * smoothstep(u, 0.7, 1)) : new THREE.Color(0xffffff).lerp(new THREE.Color(0xb09888), 0.6 * smoothstep(u, 0.75, 1));
    return { p: pol(e, rr + (dome === 'earth' && !far ? (m - 0.5) * 0.12 : 0), y), uv: [(e * r * 0.8) / dt, len[i] / dt], c: col, s: 0.94 + 0.06 * u };
  }, { closed: true });
  // Bänder um die Kuppel: gemalt, danach aus Metall; Rippen aus Messing
  for (const u of n === 3 ? [0.22, 0.52] : [0.18, 0.46]) { if (dome === 'earth') break; const [r0, y0] = domeAt(q, u), [r1, y1] = domeAt(q, u + 0.05), t = n === 3 ? 0.012 : 0.03; b.lathe(n === 3 ? x.m.daub : met, [[r0, y0 - 0.02], [r0 + t, y0], [r1 + t, y1], [r1, y1 + 0.02]], far ? 54 : 48, () => (n === 3 ? new THREE.Color(B.CREAM) : mc)); }
  if (n === 6) for (let i = 0; i < 8; i++) { const e = ((i + 0.5) / 8) * TAU, p = range(0, 1, far ? 3 : 9).map((u) => { const [rr, y] = domeAt(q, u); return pol(e, rr + 0.02, y); }); for (let j = 0; j + 1 < p.length; j++) b.beam(far ? b.far ? k.x.m.wood : met : met, p[j], p[j + 1], 0.09, 0.07, dome === 'copper' ? tone(GOLD) : pick(ASHLAR_TONES, i), { up: pol(e, 1, 0.4), bevel: 0, ends: false }); }
  // Schlot
  if (q.hv > 0) b.within(frame(v3(0, q.h + q.cap, 0)), () => {
    const rv = q.rv, s = far ? 27 : 22; b.lathe(n === 3 ? x.m.daub : n === 4 ? mat : dm === k.S.m.brick || dome !== 'brick' ? (n === 6 ? k.S.m.brick : mat) : k.M.m.brick, [[rv * 1.12, -0.1], [rv * 1.06, q.hv - 0.12]], s, () => (n === 3 ? new THREE.Color(0xd98a58) : n === 4 ? c(seed) : new THREE.Color(0xffffff)), n > 4 ? BRICK_TILE : 1.2);
    b.lathe(mat, [[rv * 1.05, q.hv - 0.14], [rv * 1.3, q.hv - 0.1], [rv * 1.3, q.hv - 0.02], [rv * 1.18, q.hv], [rv * 0.82, q.hv], [rv * 0.8, q.hv - 0.3]], s, (_e, i) => (n === 3 ? new THREE.Color(i > 3 ? 0x7a5a48 : B.RED) : i > 4 ? SOOTY : c(seed + 4)));
    b.lathe(mat, [[rv * 0.82, q.hv - 0.3], [0.001, q.hv - 0.3]], s, () => new THREE.Color(0x3c2a22));
  });
  // Stützen ringsum
  for (const [i, e] of (q.piers ?? []).entries()) b.within(frame(pol(e, r, 0), e), () => {
    const H = h - 0.17;
    if (n === 3) b.lathe(x.m.wood, [[0.17, 0], [0.17, 0.16], [0.1, 0.18], [0.13, H - 0.3], [0.2, H - 0.18], [0.2, H]], far ? 21 : 16, (_e, j) => new THREE.Color(j < 2 ? 0xe2cda2 : j < 4 ? [B.RED, B.BLUE][i % 2] : B.OCHRE));
    else if (n === 4) A.column(b, a.m, 0, 0.14, 0, H, 0.17, seed + 500 + i, 10);
    else if (n === 5) { const e0 = 0.24; b.slab(mat, -e0, e0, 0, H * 0.55, -0.2, 0.46, c(i), { bev: 0.03 }); b.slab(mat, -e0 * 0.9, e0 * 0.9, H * 0.55, H * 0.9, -0.2, 0.28, c(i + 3), { bev: 0.03 }); for (const [y, z, w] of [[H * 0.55, 0.46, e0], [H * 0.9, 0.28, e0 * 0.9]]) b.beam(mat, v3(0, y + 0.03, z + 0.05), v3(0, y + 0.03 + z * 0.75, -0.06), w * 2 + 0.08, 0.07, c(i + 6), { up: v3(0, 1, 0.75).normalize(), bevel: 0.1 }); }
    else { b.slab(mat, -0.2, 0.2, 0, 0.42, -0.2, 0.2, c(i), { bev: 0.03 }); b.slab(mat, -0.15, 0.15, 0.42, H - 0.24, -0.2, 0.12, c(i + 2), { bev: 0.02 }); b.slab(mat, -0.21, 0.21, H - 0.24, H, -0.2, 0.19, c(i + 5), { bev: 0.03, under: true }); b.block(met, 0, H - 0.34, 0.12, 0.31, 0.07, 0.05, mc, 'x', 0); }
  });
  for (const [i, o] of q.mouths.entries()) b.within(frame(pol(o.a, 0, o.y ?? 0), o.a), () => mouth(k, n, o, mouthFront(q, o), r, seed + 700 + i * 60));
}

// ── Ofentor ─────────────────────────────────────────

/** Rechteckiges Gewände mit Bogen und dem Raum dahinter; Öffnung nach +Z, Ursprung = Ofenmitte in Höhe der Sohle, `z1` = Vorderkante, `r` = Wand (0 = gerade Wand). */
export function mouth(k: Kits, n: number, o: Mouth, z1: number, r: number, seed: number) {
  const { b, x, far } = k, { w, h } = o, T = o.T ?? 0.24, { mat, c } = stoneOf(k, n), [met, mc] = fitting(k, n), W = w + T, H = h + T * 0.9, spring = h - w * 0.8, zr = r ? Math.sqrt(Math.max(0, r * r - W * W)) - 0.12 : z1 - 0.3, back = z1 - o.deep;
  const hot = n < 5 ? x.m.daub : k.M.m.brick, arch = (e: number, ww = w, hh = w * 0.8): [number, number] => [-Math.cos(e) * ww, spring + Math.sin(e) * hh], N = far ? 6 : 14, dark = (z: number) => lerp(1, 0.55, Math.min(1, (z1 - z) / o.deep)), inner = n < 5 ? HOT : new THREE.Color(0xf0c8a8);
  // Raum einen Hauch weiter als das Gewände, damit die Flächen nicht aufeinander liegen: Wände, Gewölbe, Sohle, Rückwand
  const in0 = w + 0.008, line: Array<[number, number]> = [[-in0, 0], [-in0, spring], ...range(0, Math.PI, N).slice(1, -1).map((e) => arch(e, in0, w * 0.8 + 0.008)), [in0, spring], [in0, 0]], zs = range(z1, back, far ? 1 : Math.max(2, Math.round(o.deep / 0.4)));
  for (let i = 0; i + 1 < line.length; i++) for (let j = 0; j + 1 < zs.length; j++) { const [p, q] = [line[i], line[i + 1]]; b.quad(hot, v3(p[0], p[1], zs[j]), v3(p[0], p[1], zs[j + 1]), v3(q[0], q[1], zs[j + 1]), v3(q[0], q[1], zs[j]), inner.clone().multiplyScalar((dark(zs[j]) + dark(zs[j + 1])) / 2), n < 5 ? 1.2 : BRICK_TILE, [i * 0.2, j * 0.2]); }
  b.quad(mat, v3(-w, 0.004, z1), v3(w, 0.004, z1), v3(w, 0.004, back), v3(-w, 0.004, back), new THREE.Color(0xb48a68), 1.2, [0, 0], [1, 0.6]);
  if (!o.open) for (let i = 0; i + 1 < line.length; i++) b.tri(hot, v3(0, spring * 0.5, back), v3(line[i + 1][0], line[i + 1][1], back), v3(line[i][0], line[i][1], back), inner.clone().multiplyScalar(0.5));
  // Gewände: Quader links und rechts, Keilsteine im Bogen, Zwickel und Sturz
  const jc = (s: number) => (n === 3 ? shade(B.CREAM, s, 0.04) : c(s)), m = far ? 1 : Math.max(1, Math.round(spring / 0.32));
  for (const s of [-1, 1]) for (let i = 0; i < m; i++) b.slab(mat, s > 0 ? w : -W, s > 0 ? W : -w, (i * spring) / m + (i ? 0.004 : 0), ((i + 1) * spring) / m, zr, z1 + (i % 2 ? 0 : 0.025), jc(seed + i * 5 + s), { bev: 0.02 });
  const V0 = far ? 5 : 9; for (let i = 0; i < V0; i++) {
    const P = (e: number, f: number, z: number) => { const [px, py] = arch(e, w + f, w * 0.8 + f); return v3(px, py, z); }, g = far ? 0 : 0.012, e0 = (i / V0) * Math.PI + g, e1 = ((i + 1) / V0) * Math.PI - g, t = T * 0.78, z = z1 + (i === (V0 - 1) / 2 ? 0.07 : 0.035), col = n === 3 ? new THREE.Color(i % 2 ? B.RED : B.CREAM) : n === 6 && i === (V0 - 1) / 2 ? tone(0xf8e8c4) : c(seed + 20 + i);
    b.quad(mat, P(e1, 0, z), P(e0, 0, z), P(e0, t, z), P(e1, t, z), col, 1); b.quad(mat, P(e1, t, z), P(e0, t, z), P(e0, t, z1 - 0.02), P(e1, t, z1 - 0.02), col, 1, [0, 0], [0.95, 0.95]); b.quad(mat, P(e0, 0, z), P(e1, 0, z), P(e1, 0, z1 - 0.12), P(e0, 0, z1 - 0.12), col, 1, [0, 0], [0.7, 0.7]);
  }
  const face = n === 3 ? new THREE.Color(0xf0cf98) : c(seed + 40), up = range(0, Math.PI, N).map((e) => arch(e)); for (let i = 0; i + 1 < up.length; i++) b.quad(mat, v3(up[i][0], up[i][1], z1), v3(up[i + 1][0], up[i + 1][1], z1), v3(up[i + 1][0], H, z1), v3(up[i][0], H, z1), face, 1.2);
  for (const s of [-1, 1]) { b.quad(mat, v3(s > 0 ? w : -W, spring, z1), v3(s > 0 ? W : -w, spring, z1), v3(s > 0 ? W : -w, H, z1), v3(s > 0 ? w : -W, H, z1), face, 1.2); const e = [v3(s * W, spring, z1), v3(s * W, spring, zr), v3(s * W, H, zr), v3(s * W, H, z1)]; b.quad(mat, ...(s > 0 ? e : [e[1], e[0], e[3], e[2]]) as [V, V, V, V], face, 1.2); }
  b.slab(mat, -W - 0.06, W + 0.06, H, H + 0.13, zr - 0.1, z1 + 0.03, n === 3 ? new THREE.Color(B.RED) : c(seed + 50), { bev: 0.03, under: true });
  if ((o.y ?? 0) > 0.1) b.slab(mat, -W - 0.04, W + 0.04, -0.16, -0.008, zr, z1 + 0.05, c(seed + 52), { bev: 0.03, under: true });
  if (!o.crest) return;
  const top = H + 0.13, zc = z1 - 0.08;
  if (n === 3) B.horns(b, k.a.bronze, v3(0, top, zc), 0.62);
  else if (n === 6) { b.slab(mat, -0.2, 0.2, top, top + 0.2, zc - 0.14, zc + 0.1, c(seed + 53), { bev: 0.03 }); b.blob(met, v3(0, top + 0.36, zc), 0.17, 0.17, 0.17, mc, 1, 1, 0, far ? 7 : 16, far ? 5 : 10); }
  else { const g = W * (n === 5 ? 0.85 : 0.5), P = [v3(-W - 0.04, top, zc + 0.08), v3(W + 0.04, top, zc + 0.08), v3(0, top + g, zc + 0.08)]; b.tri(mat, P[0], P[1], P[2], c(seed + 54)); b.tri(mat, P[1].clone().setZ(zc - 0.3), P[0].clone().setZ(zc - 0.3), P[2].clone().setZ(zc - 0.3), c(seed + 54)); for (const s of [-1, 1]) b.beam(mat, v3(s * (W + 0.1), top + 0.02, zc - 0.1), v3(0, top + g + 0.05, zc - 0.1), 0.46, 0.09, n === 5 ? shade(0x7d8ea0, s, 0.08) : c(seed + 55 + s), { bevel: 0.05 }); if (n === 4) b.within(frame(v3(0, top + g * 0.4, zc + 0.085), 0, Math.PI / 2), () => b.lathe(met, [[0.12, 0], [0.11, 0.03], [0.001, 0.035]], far ? 15 : 16, () => mc)); }
}
/** Dazu das Feuer im Raum, für `kilnFire`. */
export const mouthFire = (q: Kiln, o: Mouth, flame: number, at = v3(0, 0, 0), deep = o.deep * 0.75): Fire => ({ at: pol(o.a, mouthFront(q, o) - 0.12, (o.y ?? 0) + 0.02).add(at), ry: o.a, w: o.w * 0.86, h: o.h * 0.75, deep, flame });

// ── Schiebetor ──────────────────────────────────────

/** Tor, das vor dem Gewände nach oben gezogen wird; ein Stein am Seil hält das Gegengewicht. Ursprung = Mitte der Sohle in der Ebene der Vorderkante, Blick nach +Z. */
export interface Gate { n: number; name: string; at: V; ry: number; w: number; h: number; T: number; keys: Array<[number, number]>; /** Höhe des Bodens unter der Sohle (negativ). */ foot?: number }
const beamY = (g: Gate) => g.h * 2 + 0.42;
export function gateFrame(k: Kits, g: Gate) {
  const { b, x } = k, { n } = g, { mat, c } = stoneOf(k, n), [met, mc] = fitting(k, n), X = g.w + 0.13, y = beamY(g), f = g.foot ?? 0, wood = (i: number) => (n === 3 ? new THREE.Color(B.BLUE) : shade([0, 0, 0, 0, 0xa9764a, 0x8f6440, 0x7a4a34][n], i, 0.05));
  b.within(frame(g.at, g.ry), () => {
    for (const s of [-1, 1]) { b.slab(mat, s * X - 0.13, s * X + 0.13, f, f + 0.26, 0.04, 0.32, c(s + 3), { bev: 0.03 }); b.block(x.m.wood, s * X, (y + f) / 2 + 0.1, 0.16, 0.14, y - f - 0.2, 0.15, wood(s), 'y', 0.1); for (const e of [0.3, g.h, y - 0.25]) if (e > f + 0.3) b.block(met, s * X, e, 0.16, 0.18, 0.08, 0.19, mc, 'y', 0.05); }
    b.block(x.m.wood, 0.14, y + 0.08, 0.16, 2 * X + 0.75, 0.17, 0.18, wood(4), 'x', 0.1); b.block(met, X + 0.42, y + 0.02, 0.16, 0.05, 0.3, 0.05, mc, 'y', 0);
    b.block(met, 0, y - 0.02, 0.16, 0.06, 0.16, 0.05, mc, 'y', 0); b.tube(k.t.m.rope, [v3(0.09, y - 0.02, 0.16), v3(X + 0.33, y - 0.02, 0.16)], [k.far ? 0.03 : 0.02], new THREE.Color(ROPE), 6);
  });
}
export function gateParts(g: Gate, T: number): Part[] {
  const { n, name, ry } = g, M = frame(g.at, ry), at = (px: number, y: number, z: number) => v3(px, y, z).applyMatrix4(M), Y = beamY(g) - 0.02, X = g.w + 0.55, lift = (t: number) => g.h * 1.04 * track(cycle(t, T), g.keys), top = g.h + 0.1, f = g.foot ?? 0, low = f + 0.35, w0 = low + g.h * 1.04;
  const rope = (k: Kits) => k.b.tube(k.t.m.rope, [v3(0, 0, 0), v3(0, -1, 0)], [k.far ? 0.03 : 0.02], new THREE.Color(ROPE), 6), roll = (s: number, p: number): Part => ({ name: `${name}rolle${s}`, at: at(p, Y - 0.09, 0.16), ry: ry + Math.PI / 2, move: (o, t) => { o.rotation.x = (s ? 1 : -1) * lift(t) / 0.09; }, build: (k) => wheelOf(k, n, 0.09) });
  return [
    { name: `${name}tor`, at: at(0, 0, 0), ry, move: (o, t) => { o.position.y = lift(t); }, build: (k) => {
      const { b, x, far } = k, [met, mc] = fitting(k, n), W = g.w + 0.05, N = far ? 1 : Math.max(3, Math.round((W * 2) / 0.2)), H = g.h + 0.03, col = [0, 0, 0, 0xd8a868, 0xc9955c, 0xa87850, 0x8c5a40][n];
      for (let i = 0; i < N; i++) b.slab(x.m.wood, lerp(-W, W, i / N) + 0.004, lerp(-W, W, (i + 1) / N) - 0.004, 0.01, H, 0.115, 0.175, shade(col, g.at.x * 3 + i, 0.09), { bev: 0.008, under: true });
      for (const y of [H * 0.18, H * 0.52, H * 0.86]) { b.block(met, 0, y, 0.18, W * 2 + 0.05, 0.09, 0.03, mc, 'x', 0); if (!far) for (let i = 0; i < N; i++) b.blob(met, v3(lerp(-W, W, (i + 0.5) / N), y, 0.2), 0.022, 0.022, 0.014, mc, 1, 1, 0, 6, 4); }
      b.block(met, 0, H + 0.04, 0.15, 0.2, 0.12, 0.05, mc, 'x', 0.1);
    } },
    { name: `${name}zug`, at: at(0, Y - 0.1, 0.16), move: (o, t) => { o.scale.y = Math.max(0.02, Y - 0.1 - top - lift(t)); }, build: rope },
    { name: `${name}lot`, at: at(X, Y - 0.1, 0.16), move: (o, t) => { o.scale.y = Math.max(0.02, Y - 0.1 - (w0 - lift(t)) - 0.3); }, build: rope },
    { name: `${name}stein`, at: at(X, 0, 0.16), ry, move: (o, t) => { o.position.y = w0 - lift(t); }, build: (k) => { const q = stoneOf(k, n), [met, mc] = fitting(k, n); k.b.block(q.mat, 0, 0.1, 0, 0.26, 0.36, 0.24, q.c(7), 'y', 0.12); k.b.block(met, 0, 0.3, 0, 0.07, 0.08, 0.07, mc, 'y', 0.1); } },
    roll(0, 0.0), roll(1, X - 0.09),
  ];
}
/** Unregelmäßige Kante eines Hofs vom Radius `R`. */
export const rimOf = (R: number, seed: number) => (a: number) => R - 0.25 + 0.1 * Math.sin(a * 5 + 1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, seed) - 0.5) * 0.3;
export { hash01 };
