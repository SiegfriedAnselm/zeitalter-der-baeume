// Kathedralplatz im freien Ring um die Kathedrale (Radius bis 23 m), Eingang bei +Z: breite Freitreppe vor den Portalen, gepflasterter Platz,
// gotischer Brunnen nach dem Vorbild des Schönen Brunnens in Nürnberg (Wasser aus Löwenköpfen, der Überlauf läuft durch eine Rinne in den Gully),
// alte Linde mit Rundbank, Kirchenfahnen, Feuerschalen und links die offene Dombauhütte, in der die nächste Figur entsteht. Hinter dem Chor
// Rasen mit Linden und Rosenbüschen. Alles in echten Metern.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, drainChannel, drainWater, lionHead, spout, type Antik, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import type { BauPlazaContext } from './buildings';
import { poolMaterial, ribbon, sheet, waterMaterial } from './fliessen';
import { finial, GILT, gotik, lime, pinnacle, plate, statue, type Gotik } from './gotik';
import { FLOOR } from './kathedrale';
import { hash01, type BauKit } from './kit';
import { gableRoof, mittel } from './mittelalter';
import { bush, leafTree } from './natur';
import { frame, GREEN, OAK, OAK_DARK, pol, range, RED, shade, TAU, v3, type V } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';
import { clothLine } from './weben';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 21.5;
const STAIR = { x: 7.0, z0: 10.8, z1: 15.1, n: 5, tread: 0.38 };
/** Brunnen: Mitte, Umkreis des Beckens, Rand, Wasserspiegel, Höhe der Löwenköpfe. */
const F = { at: v3(12.5, 0, 14.3), R: 2.05, rim: 0.74, water: 0.56, lion: 1.75 };
const OUT = Math.atan2(F.at.x, F.at.z), AP = F.R * Math.cos(Math.PI / 8), SIDE = 2 * F.R * Math.sin(Math.PI / 8);
const LINDEN = v3(-12.8, 0, 14.4), HUT = { x: -14.6, z: 3.6, w: 5.2, d: 3.2, eave: 2.9 };
const POLES = [-1, 1].map((s) => v3(s * 10.2, 0, 18.2)), BOWLS = [-1, 1].map((s) => v3(s * 8.2, 0, 18.1)), TREES: Array<[number, number, number, number]> = [[14.2, -12.6, 7.4, 2.7], [-14.4, -12.2, 7.0, 2.6], [17.8, -1.6, 6.6, 2.4], [-16.6, -4.6, 6.2, 2.3]];
const fromF = (a: number, r: number, y: number) => pol(OUT + a, r, y).add(F.at);
const DRAIN: V[] = [fromF(0, AP + 0.28, 0.12), fromF(0, AP + 1.0, 0.1), fromF(0, AP + 1.7, 0.08)];

/** Abstand zum Grundriss der Kirche. */
const box = (x: number, z: number, hx: number, z0: number, z1: number) => Math.max(Math.abs(x) - hx, z0 - z, z - z1);
const church = (x: number, z: number) => Math.min(box(x, z, 7.0, 7.9, 13), box(x, z, 6.1, -9, 8.4), box(x, z, 9.6, -4.9, -0.7), Math.hypot(x, z + 8.72) - 5.9);
/** Runder Weg um die Kirche (Radius `ROUND`), vorn der Platz bis `FRONT`, seitlich begrenzt beim Winkel `ARC`. */
const ROUND = 16, FRONT = 21.3, ARC = 1.09;
/** > 0 = gepflastert, Meter bis zum Rand. */
const paved = (x: number, z: number) => { const r = Math.hypot(x, z); return Math.max(ROUND - r, Math.min(FRONT - r, (ARC - Math.abs(Math.atan2(x, z))) * r)); };

function buildStairs(G: Gotik) {
  const { b, m } = G, { x, z0, z1, n, tread } = STAIR, h = FLOOR / n;
  for (let i = 0; i < n; i++) {
    const X = x + i * tread, Z = z1 + i * tread, y = FLOOR - i * h, parts = b.far ? 1 : 9;
    for (let k = 0; k < parts; k++) b.slab(m.stone, -X + (2 * X * k) / parts + 0.004, -X + (2 * X * (k + 1)) / parts - 0.004, y - h, y, i ? Z - tread - 0.05 : z1 - 0.9, Z, lime(i * 11 + k), { bev: 0.03, low: 0.82 });
    for (const s of [-1, 1]) b.slab(m.stone, s > 0 ? X - tread - 0.05 : -X, s > 0 ? X : -X + tread + 0.05, y - h, y, z0 - i * tread, i ? Z - tread : z1 - 0.9, lime(i * 7 + s), { bev: 0.03, low: 0.82 });
  }
  // Platten auf dem Vorplatz der Portale
  const N = b.far ? 5 : 14, M = b.far ? 2 : 6; for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const w = (2 * x) / N, d = (z1 - 0.9 - z0) / M; b.slab(m.stone, -x + i * w + 0.006, -x + (i + 1) * w - 0.006, FLOOR - 0.12, FLOOR - 0.002, z0 + k * d + 0.006, z0 + (k + 1) * d - 0.006, shade((i + k) % 2 ? 0xe8d3ac : 0xfbf0d8, i * 7 + k, 0.06), { bev: 0.012 }); }
}

/** Platten in Bögen um die Kirche, `half` = halber Winkel ab +Z; `keep` lässt Stellen frei. */
function ringPaving({ b, m }: Gotik, r1: number, r0: number, size: number, y: number, half: number, keep: (x: number, z: number) => boolean) {
  const s = b.far ? size * 1.8 : size, rows = Math.round((r1 - r0) / s), d = (r1 - r0) / rows;
  for (let j = 0; j < rows; j++) {
    const a0 = r0 + j * d + 0.01, a1 = r0 + (j + 1) * d - 0.01, n = Math.round((2 * half * a1) / (s * 1.3)), cut = (i: number) => -half + ((i + (i % n ? (hash01(j * 77 + i * 7) - 0.5) * 0.4 : 0)) / n) * 2 * half;
    for (let i = 0; i < n; i++) {
      const p = cut(i), q = cut(i + 1), mid = pol((p + q) / 2, (a0 + a1) / 2, 0); if (!keep(mid.x, mid.z)) continue;
      const id = j * 57 + i * 13, g = 0.012, h = y - hash01(id) * 0.014, c = shade([0xfaefd8, 0xe9d8b8, 0xf2e2c4, 0xdcc9a6, 0xefd0ae][Math.floor(hash01(id + 5) * 5)], id, 0.07), at = (a: number, r: number, k: number) => pol(a + (g * k) / r, r, h), T = [at(p, a0, 1), at(p, a1, 1), at(q, a1, -1), at(q, a0, -1)];
      b.quad(m.stone, T[0], T[1], T[2], T[3], c, 1.6, [hash01(id), hash01(id + 1)]);
      for (let k = 0; k < 4; k++) { const A = T[k], B = T[(k + 1) % 4], o = A.clone().add(B).sub(T[0].clone().add(T[2])).setY(0).normalize().multiplyScalar(0.012); b.quad(m.stone, A.clone().add(o).setY(b.far ? -0.02 : 0), B.clone().add(o).setY(b.far ? -0.02 : 0), B, A, c, 1.6, [0, 0], [0.7, 0.92]); }
    }
  }
}

/** Bordstein: am runden Weg, am Bogen des Vorplatzes und an seinen beiden Enden. */
function buildKerb({ b, m }: Gotik, keep: (x: number, z: number) => boolean) {
  const stone = (p: V, q: V, i: number) => { if (keep((p.x + q.x) / 2, (p.z + q.z) / 2)) b.beam(m.stone, p.setY(0.06), q.setY(0.06), 0.24, 0.2, lime(i), { bevel: b.far ? 0 : 0.18 }); };
  const arc = (r: number, a0: number, a1: number, i0: number) => { const n = Math.round(((a1 - a0) * r) / (b.far ? 2.4 : 1.1)); for (let i = 0; i < n; i++) stone(pol(lerp(a0, a1, (i + 0.01) / n), r, 0), pol(lerp(a0, a1, (i + 0.99) / n), r, 0), i0 + i); };
  arc(ROUND + 0.1, ARC, TAU - ARC, 0); arc(FRONT + 0.1, -ARC, ARC, 200);
  for (const s of [-1, 1]) { const n = b.far ? 2 : 5; for (let i = 0; i < n; i++) stone(pol(s * ARC, lerp(ROUND, FRONT + 0.2, (i + 0.01) / n), 0), pol(s * ARC, lerp(ROUND, FRONT + 0.2, (i + 0.99) / n), 0), 400 + i); }
}

function buildFountain(G: Gotik, a: Antik) {
  const { b, m } = G, gold = new THREE.Color(GILT), wet = new THREE.Color(0x7fa9ad);
  b.within(frame(F.at, OUT), () => {
    // Achteckige Platte unter dem Becken, bündig mit dem Pflaster
    for (let k = 0; k < 8; k++) { const r = F.R + 0.8, y = 0.115, p = pol(((k - 0.5) / 8) * TAU, r, y), q = pol(((k + 0.5) / 8) * TAU, r, y), f = AP / r / Math.cos(Math.PI / 8); b.quad(m.stone, p.clone().setY(0), q.clone().setY(0), q, p, lime(k)); b.quad(m.stone, p, q, q.clone().multiplyScalar(f * 0.98).setY(y), p.clone().multiplyScalar(f * 0.98).setY(y), lime(k + 3)); }
    // Achteckiges Becken; in der Seite nach außen ist die Kerbe für den Überlauf
    for (let k = 0; k < 8; k++) b.within(frame(pol((k / 8) * TAU, AP, 0), (k / 8) * TAU), () => {
      const w = SIDE / 2, T = 0.24, gap = 0.17, notch = k === 0, part = (x0: number, x1: number, y0: number, y1: number, i: number, over = 0) => b.slab(m.stone, x0, x1, y0, y1, -T - over, over, lime(k * 5 + i), { bev: b.far ? 0 : 0.035, under: over > 0 });
      part(-w, w, 0, F.water - 0.02, 0);
      if (notch) { part(-w, -gap, F.water - 0.02, F.rim - 0.1, 1); part(gap, w, F.water - 0.02, F.rim - 0.1, 2); part(-w - 0.02, -gap + 0.02, F.rim - 0.1, F.rim, 3, 0.05); part(gap - 0.02, w + 0.02, F.rim - 0.1, F.rim, 4, 0.05); }
      else { part(-w, w, F.water - 0.02, F.rim - 0.1, 1); part(-w - 0.02, w + 0.02, F.rim - 0.1, F.rim, 3, 0.05); }
      if (b.far) return;
      // Vierpass und Farbfeld auf jeder Seite
      if (!notch) { b.quad(m.stone, v3(-w * 0.72, 0.2, 0.006), v3(w * 0.72, 0.2, 0.006), v3(w * 0.72, 0.54, 0.006), v3(-w * 0.72, 0.54, 0.006), new THREE.Color(k % 2 ? 0xc65a44 : 0x5b8dbb)); for (const x of [-0.3, 0, 0.3]) for (let e = 0; e < 4; e++) { const q = (e / 4) * TAU; b.blob(m.gold, v3(x * w * 1.5 + Math.cos(q) * 0.055, 0.37 + Math.sin(q) * 0.055, 0.008), 0.045, 0.045, 0.02, gold, e, 1, 0, 6, 3); } }
    });
    for (let k = 0; k < 8; k++) { const p = pol(((k - 0.5) / 8) * TAU, F.R - 0.2, 0.2), q = pol(((k + 0.5) / 8) * TAU, F.R - 0.2, 0.2); b.tri(m.stone, p, q, v3(0, 0.2, 0), wet); b.quad(m.stone, q, p, p.clone().setY(F.water + 0.02), q.clone().setY(F.water + 0.02), wet); }
    // Säule in der Mitte: Sockel mit Löwenköpfen, zwei Geschosse mit bemalten Figuren, durchbrochene Spitze
    const oct = (r0: number, r1: number, y0: number, y1: number, c: (k: number) => THREE.Color, mat = m.stone) => { for (let k = 0; k < 8; k++) { const A = ((k - 0.5) / 8) * TAU, B = ((k + 0.5) / 8) * TAU; b.quad(mat, pol(A, r0, y0), pol(B, r0, y0), pol(B, r1, y1), pol(A, r1, y1), c(k)); } };
    const st = (i: number) => (k: number) => lime(i * 9 + k);
    oct(0.66, 0.62, 0.2, 1.35, st(1)); oct(0.74, 0.74, 1.35, 1.45, st(2)); oct(0.74, 0.5, 1.45, 1.5, st(3)); oct(0.5, 0.5, 1.5, 2.1, st(4)); oct(0.5, 0.86, 2.1, 2.3, st(5)); oct(0.86, 0.86, 2.3, 2.42, () => gold, m.gold); oct(0.86, 0.3, 2.42, 2.43, st(6));
    oct(0.34, 0.34, 2.42, 3.9, (k) => new THREE.Color(k % 2 ? 0x5b8dbb : 0x3f78a4)); oct(0.66, 0.66, 3.9, 4.04, st(7)); oct(0.3, 0.66, 3.88, 3.9, st(8)); oct(0.66, 0.2, 4.04, 4.05, st(9)); oct(0.22, 0.22, 4.04, 5.2, () => new THREE.Color(0xb8463a)); oct(0.46, 0.46, 5.2, 5.32, () => gold, m.gold); oct(0.2, 0.46, 5.18, 5.2, st(10)); oct(0.44, 0.03, 5.32, 7.3, st(11));
    for (let k = 0; k < 8; k++) {
      const q = ((k + 0.5) / 8) * TAU, e = (k / 8) * TAU;
      b.beam(m.stone, pol(q, 0.74, 2.4), pol(q, 0.58, 3.95), 0.09, 0.09, lime(k), { bevel: 0 }); if (!b.far) b.beam(m.stone, pol(q, 0.5, 4.02), pol(q, 0.4, 5.2), 0.06, 0.06, lime(k + 4), { bevel: 0 });
      b.within(frame(pol(q, 0.68, 4.02), q), () => pinnacle(G, v3(0, 0, 0), 0.15, 1.0, k)); if (!b.far) b.within(frame(pol(q, 0.4, 5.3), q), () => pinnacle(G, v3(0, 0, 0), 0.1, 0.7, k + 9));
      b.within(frame(pol(e, 0.62, 3.62), e), () => { if (!b.far) plate(G, [[-0.25, 0], [0, 0.2], [0.25, 0]], [[-0.25, 0.16], [0, 0.46], [0.25, 0.16]], 0.05, gold, { mat: m.gold }); });
      // Figuren in bunten Gewändern, wie am Vorbild
      const robe = (i: number) => new THREE.Color([0xd4674e, 0xf2e2bd, 0x6fa05c, 0xe6b04a][i % 4]);
      statue(G, frame(pol(e, 0.54, 2.43), e), 1.18, k * 3 + 1, k % 2 === 0, robe(k)); if (k % 2 === 0 && !b.far) statue(G, frame(pol(e, 0.34, 4.05), e), 0.86, k * 3 + 2, false, robe(k / 2 + 2));
    }
    finial(G, v3(0, 7.25, 0), 0.4, 3, m.gold, gold);
    for (let k = 0; k < 4; k++) { const q = ((k * 2 + 1) / 8) * TAU; b.within(frame(pol(q, 0.62, F.lion), q), () => { lionHead(b, m.gold, v3(0, 0, 0), 0.17); }); }
  });
  drainChannel(b, a.m, DRAIN, 0.3, 77);
}

/** Alte Linde mit einer Bank rings um den Stamm. */
function buildLinden(t: UrzeitBuilder, G: Gotik) {
  const { b, m } = G; leafTree(t, LINDEN, 8.6, 3.2, 21, { tones: [0x9cb84a, 0x86a640, 0xb4c95c, 0x769a3c], leaves: 3400 });
  b.within(frame(LINDEN), () => {
    const N = 8; for (let k = 0; k < N; k++) { const at = (r: number, y: number, d = 0) => pol(((k + 0.5 + d) / N) * TAU, r, y), wood = (i: number) => shade(OAK, k * 3 + i, 0.1);
      for (const r of b.far ? [1.22] : [1.08, 1.22, 1.36]) b.beam(m.wood, at(r, 0.47, -0.49), at(r, 0.47, 0.49), b.far ? 0.4 : 0.125, 0.05, wood(r * 10), { bevel: 0.1, up: v3(0, 1, 0) });
      b.beam(m.wood, at(0.98, 0.82, -0.49), at(0.98, 0.82, 0.49), 0.05, 0.16, wood(5), { bevel: 0.1 }); const c = at(1, 0, -0.5).normalize();
      b.beam(m.wood, c.clone().multiplyScalar(1.34), c.clone().multiplyScalar(1.34).setY(0.45), 0.09, 0.09, wood(6), { bevel: 0 }); b.beam(m.wood, c.clone().multiplyScalar(1.06), c.clone().multiplyScalar(0.97).setY(0.92), 0.09, 0.09, wood(7), { bevel: 0 }); }
  });
}

/** Dombauhütte: offenes Dach auf Eichenpfosten, auf der Werkbank eine Figur in Arbeit, daneben fertige Fialen und Quader. */
function buildLodge(kit: BauKit, G: Gotik, a: Antik) {
  const { b, m } = G, { w, d, eave } = HUT, M = mittel(kit, a);
  b.within(frame(v3(HUT.x, 0, HUT.z), Math.PI / 2), () => {
    for (const x of [-w / 2 + 0.2, 0, w / 2 - 0.2]) for (const z of [-d / 2 + 0.2, d / 2 - 0.2]) { b.block(m.stone, x, 0.12, z, 0.36, 0.24, 0.36, lime(x + z), 'y', 0.1); b.beam(m.wood, v3(x, 0.2, z), v3(x, eave, z), 0.2, 0.2, shade(OAK_DARK, x * 3 + z), { bevel: 0.1 }); for (const s of [-1, 1]) if (Math.abs(x + s) < w / 2) b.beam(m.wood, v3(x, eave - 0.75, z), v3(x + s * 0.7, eave - 0.05, z), 0.1, 0.12, shade(OAK, x + s), { bevel: 0 }); }
    for (const z of [-d / 2 + 0.2, d / 2 - 0.2]) b.beam(m.wood, v3(-w / 2 - 0.1, eave, z), v3(w / 2 + 0.1, eave, z), 0.22, 0.22, shade(OAK_DARK, z), { bevel: 0.1 }); for (const x of [-w / 2 + 0.2, 0, w / 2 - 0.2]) b.beam(m.wood, v3(x, eave + 0.1, -d / 2), v3(x, eave + 0.1, d / 2), 0.18, 0.2, shade(OAK, x), { bevel: 0.1 });
    gableRoof(M, { L: w / 2 + 0.25, d: d / 2, y: eave + 0.15, rise: 1.7, seed: 30 });
    // Werkbank vorn (nach +Z = zur Kirche), Figur im Rohblock
    b.block(m.wood, -0.6, 0.36, 0.75, 1.1, 0.72, 0.8, shade(OAK, 4), 'y', 0.05); statue(G, frame(v3(-0.6, 0.72, 0.75)), 1.35, 5, true); b.slab(m.stone, -0.88, -0.32, 0.72, 1.12, 0.5, 0.98, lime(8), { bev: 0.03 });
    if (!b.far) { b.beam(m.wood, v3(-0.95, 0.75, 1.02), v3(-0.72, 0.75, 1.06), 0.04, 0.04, shade(OAK, 9), { bevel: 0 }); b.blob(m.wood, v3(-0.98, 0.79, 1.02), 0.07, 0.07, 0.07, shade(OAK_DARK, 2), 1, 1, 0, 8, 5); for (let i = 0; i < 34; i++) { const p = v3(-0.6 + (hash01(i) - 0.5) * 2, 0.03, 0.8 + (hash01(i + 50) - 0.5) * 1.5), s = 0.02 + hash01(i + 9) * 0.05; b.blob(m.stone, p, s, s * 0.6, s, lime(i), i, 0.8, 0.1, 5, 3); } }
    // Fertige Stücke warten auf den Aufzug
    pinnacle(G, v3(1.65, 0, -0.6), 0.5, 2.5, 60); b.within(frame(v3(0.9, 0, -0.9), 0.3), () => finial(G, v3(0, 0.2, 0), 0.9, 7));
    for (const [i, [x, y, z]] of ([[-2, 0, -0.8], [-1.35, 0, -0.85], [-1.7, 0.42, -0.8]] as const).entries()) b.block(m.stone, x, y + 0.21, z, 0.58, 0.4, 0.5, lime(i + 20), 'y', 0.04);
    // Risszeichnung an der Rückwand
    if (!b.far) b.within(frame(v3(0.2, 1.75, -d / 2 + 0.33)), () => { b.slab(m.wood, -0.75, 0.75, -0.55, 0.55, -0.05, 0, shade(OAK, 12), { bev: 0 }); b.quad(m.stone, v3(-0.68, -0.48, 0.01), v3(0.68, -0.48, 0.01), v3(0.68, 0.48, 0.01), v3(-0.68, 0.48, 0.01), new THREE.Color(0xf6e7c4)); const ink = new THREE.Color(0x8a4a34), l = (x0: number, y0: number, x1: number, y1: number) => b.beam(m.wood, v3(x0, y0, 0.016), v3(x1, y1, 0.016), 0.014, 0.006, ink, { bevel: 0 }); for (const s of [-1, 1]) { l(s * 0.42, -0.4, s * 0.42, 0.1); l(s * 0.2, -0.4, s * 0.2, 0.1); l(s * 0.42, 0.1, s * 0.31, 0.42); l(s * 0.2, 0.1, s * 0.31, 0.42); l(0, 0.02, s * 0.2, -0.12); } l(-0.42, -0.4, 0.42, -0.4); });
  });
}

const spec = (kit: BauKit, day?: DaylightState): AntikYard => ({
  key: 'kathedralplatz-1', distance: 80,
  fires: BOWLS.map((p) => ({ at: p.clone().setY(1.52), r: 0.2, h: 0.55, light: 6 })),
  fill: (t, a) => {
    a.b.lean = true;
    const G = gotik(kit, a, day), { b, m } = G;
    // Erde nur am Rand der Platten und nur aus der Nähe: Aus der Ferne malt die Karte sie selbst
    if (t.hi) yard(t, R, () => R - 0.5, (x, z) => 0.8 + 0.2 * smoothstep(church(x, z), 0, 1.5), 0.6, (x, z) => 0.92 * smoothstep(paved(x, z), -1.7, -0.2) * (1 - smoothstep(paved(x, z), -0.1, 0.7)));
    // Grenzsteine der Domfreiheit rings um den hinteren Teil
    for (let k = 0; k < 7; k++) b.within(frame(pol(((k + 3) / 12) * TAU, R - 0.22, 0)), () => b.lathe(m.stone, [[0.22, 0], [0.2, 0.55], [0.15, 0.72], [0.001, 0.78]], 10, () => lime(k)));
    const clear = (x: number, z: number) => Math.hypot(x - F.at.x, z - F.at.z) > F.R + 0.75 && Math.hypot(x - LINDEN.x, z - LINDEN.z) > 1.7 && !DRAIN.some((p) => Math.hypot(x - p.x, z - p.z) < 0.6), free = (x: number, z: number) => Math.hypot(x - F.at.x, z - F.at.z) > F.R - 0.3 && Math.hypot(x - LINDEN.x, z - LINDEN.z) > 1.7 && Math.hypot(x - DRAIN[2].x, z - DRAIN[2].z) > 0.6 && church(x, z) > -0.8 && !(Math.abs(x) < STAIR.x + 0.4 && z > 11.4 && z < 15.6);
    ringPaving(G, ROUND, 5, 1, 0.1, Math.PI, free); ringPaving(G, FRONT, ROUND, 1.06, 0.1, ARC, free); buildKerb(G, clear);
    buildStairs(G); buildFountain(G, a); buildLinden(t, G); buildLodge(kit, G, a);
    for (const [i, [x, z, h, r]] of TREES.entries()) leafTree(t, v3(x, 0, z), h, r, 40 + i * 7, { tones: i % 2 ? [0x8fb04a, 0x779c40, 0xa8bf58, 0x688e3c] : [0x9cb84a, 0x86a640, 0xb4c95c, 0x769a3c], leaves: 1900 });
    for (const [i, [x, z]] of ([[17.0, -6.6], [9.2, -15.8], [4.8, -17.8], [-9.0, -15.8], [-4.6, -17.8], [17.6, 3.6]] as const).entries()) bush(t, v3(x, 0, z), 0.75, 0.95, 70 + i, { fruit: i % 2 ? [0xe0503a, 0xf07a5a] : [0xfaf0e0, 0xf6c8c0], fruits: 26 });
    for (const p of POLES) {
      b.block(m.stone, p.x, 0.25, p.z, 0.6, 0.5, 0.6, lime(p.x), 'y', 0.08); b.beam(m.wood, p.clone().setY(0.45), p.clone().setY(6.6), 0.13, 0.13, shade(GREEN, 2), { bevel: 0.29, w1: 0.09, h1: 0.09 });
      b.beam(m.wood, v3(p.x - 0.78, 6.15, p.z + 0.1), v3(p.x + 0.78, 6.15, p.z + 0.1), 0.07, 0.07, shade(OAK_DARK, 3), { bevel: 0 }); finial(G, v3(p.x, 6.55, p.z), 0.45, 4, m.gold, new THREE.Color(GILT));
    }
    // Feuerschalen aus Bronze auf Steinsäulen
    for (const p of BOWLS) b.within(frame(p), () => { b.block(m.stone, 0, 0.1, 0, 0.62, 0.2, 0.62, lime(1), 'y', 0.06); b.lathe(m.stone, [[0.24, 0.2], [0.18, 0.3], [0.15, 0.6], [0.15, 0.95], [0.22, 1.1], [0.22, 1.16]], 16, () => lime(2)); b.lathe(m.bronze, [[0.08, 1.14], [0.2, 1.2], [0.34, 1.36], [0.37, 1.48], [0.33, 1.48], [0.28, 1.4], [0.001, 1.36]], 18, () => new THREE.Color(0xe0a850)); });
    dressYard(t, R, () => R - 0.6, 50, 0, (x, z) => paved(x, z) < 0 && paved(x, z) > -1.6);
    if (t.hi) dressYard(t, R, (r) => 14 + hash01(Math.round(r * 90)) * 8, 0, 190, (x, z) => paved(x, z) < -0.5 && !(x > -12.7 && x < -10.2 && z > 4 && z < 12));
  },
});
export const kathedralplatzModel = (kit: BauKit, far = false, day?: DaylightState): THREE.Group => antikModel(kit, far, spec(kit, day), day);

/** Platz fürs Spiel: Wasser, Fahnen und Feuer. */
export function buildKathedralplatz(kit: BauKit, _ctx: BauPlazaContext, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit, daylight)), run = waterMaterial(anims), calm = poolMaterial(anims, 0x6fa3ad, 0.1);
  const mirror = sheet(range(0, 7, 7).map((k) => { const p = pol(((k + 0.5) / 8) * TAU, F.R - 0.21, 0); return [p.x, p.z]; }), calm); mirror.position.copy(F.at).setY(F.water + 0.012); mirror.rotation.y = OUT; g.add(mirror);
  for (let k = 0; k < 4; k++) { const q = OUT + ((k * 2 + 1) / 8) * TAU; g.add(ribbon(spout(pol(q, 0.72, F.lion - 0.02).add(F.at), pol(q, 1, 0), 0.62, F.lion - F.water - 0.02), 0.075, run)); }
  // Überlauf durch die Kerbe, die Außenwand hinab und in der Rinne zum Gully
  g.add(ribbon([fromF(0, AP - 0.32, F.water + 0.014), fromF(0, AP + 0.02, F.water + 0.008), fromF(0, AP + 0.1, F.water - 0.05), fromF(0, AP + 0.2, 0.3), fromF(0, AP + 0.26, 0.14), DRAIN[0].clone().add(v3(0, 0.01, 0))], 0.28, run), drainWater(DRAIN, 0.3, run));
  clothLine(g, kit, anims, POLES.map((p, i) => ({ at: v3(p.x, 6.12, p.z + 0.12), ry: 0, w: 1.4, h: 3.5, color: i ? 0x3f78a4 : RED, trim: 0xf0c060, seed: 3 + i, wind: 0.35, tree: 0xffd56a })));
  return g;
}
/** Arbeitsplatz des Steinmetzen vor der Werkbank der Dombauhütte. */
export const BAUHUETTE_WORK: WorkSpot = { at: [HUT.x + 2.1, HUT.z + 0.6], face: -Math.PI / 2, job: 'meißelt eine Figur für die Kathedrale', path: [[-11.4, 9.2], [HUT.x + 2.6, HUT.z + 2], [HUT.x + 2.1, HUT.z + 0.6]] };
