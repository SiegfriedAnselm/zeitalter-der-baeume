// Domplatz der Renaissance im freien Ring um den Dom (Radius bis 22 m), Eingang bei +Z: rundum gepflastert und eingefasst, mit weißen Strahlen und
// grünen Ringen im Muster. Vier Marmorstufen führen auf allen Seiten zur Kirche. Rechts der freistehende Glockenturm nach dem Vorbild des Campanile
// von Giotto, links ein Schalenbrunnen: Das Wasser steigt oben auf, läuft von Schale zu Schale und durch eine Rinne ab. Hinten Hochbeete mit
// Zypressen, Buchs und Rosen, dazu Orangenbäume in Tontöpfen, Bänke, Banner und Feuerschalen. Alles in echten Metern.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { cypress, type P2 } from './antike';
import { antikModel, buildAntikYard, drainChannel, drainWater, lionHead, pool, sink, spout, toRim, type Antik, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import type { BauPlazaContext } from './buildings';
import { FLOOR, OUTLINE } from './dom';
import { cycle, poolMaterial, stream, waterMaterial } from './fliessen';
import { GILT, gotik } from './gotik';
import { buildBell } from './kathedrale';
import { hash01, type BauKit } from './kit';
import { archBand, balustrade, cornice, entablature, giltDoor, marbleWall, marmor, orb, panel, plinth, reveal, rosa, stringCourse, verde, white, type Marmor } from './marmorbau';
import { bush } from './natur';
import { frame, OAK_DARK, pol, range, shade, TAU, v3, type V } from './teile';
import { yard, type UrzeitBuilder } from './urzeit';
import { clothLine } from './weben';

const { lerp, smoothstep } = THREE.MathUtils;

/** Radius des Pflasters, Höhe seiner Oberfläche. */
const R = 21.2, Y = 0.1;
const STEP = { n: 4, tread: 0.36, d0: 0.32 }, RISE = (FLOOR - Y) / STEP.n;
/** Glockenturm: Mitte, halbe Breite, Höhen der Geschosse. */
const T = { at: v3(11.6, 0, 9.6), w: 1.7, y1: 5.2, y2: 9.2, y3: 13.2, y4: 18.4 };
/** Brunnen: Mitte, Beckenradius innen, Beckenrand, Wasserspiegel; obere Schale: Radius, Wasserspiegel. */
const F = { at: v3(-12.6, 0, 10.6), r: 1.95, rim: 0.86, water: 0.7, bowl: 0.98, top: 2.16 };
const OUT = Math.atan2(F.at.x, F.at.z);
const fromF = (a: number, r: number, y: number) => pol(OUT + a, r, y).add(F.at);
const DRAIN: V[] = [fromF(0, F.r + 0.52, Y + 0.03), fromF(0, F.r + 1.1, Y + 0.02), fromF(0, F.r + 1.75, Y + 0.01)];
/** Hochbeete hinter dem Chor: Winkel von, bis; Radien. */
const BEDS: P2[] = [[1.76, 2.24], [2.42, 2.9], [3.38, 3.86], [4.04, 4.52]], B0 = 17.1, B1 = 19.7, BH = 0.52;
const POLES = [-1, 1].map((s) => v3(s * 7.7, 0, 18.4)), BOWLS = [-1, 1].map((s) => v3(s * 4.6, 0, 18.9));
const POTS: P2[] = [[11.9, 15.4], [-7.6, 15.6], [13.4, 3.4], [-13.4, 3.4], [15.2, -1.2], [-15.2, -1.2]];
const BENCHES = [1.2, -1.2, 0.84, -0.52].map((a) => pol(a, 19.7, 0));

/** Abstand zum Umriss der Kirche, innen negativ. */
function church(x: number, z: number): number {
  let d = 1e9, inside = false;
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [ax, az] = OUTLINE[j], [bx, bz] = OUTLINE[i], ux = bx - ax, uz = bz - az, k = THREE.MathUtils.clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz), 0, 1);
    d = Math.min(d, Math.hypot(x - ax - ux * k, z - az - uz * k)); if (az > z !== bz > z && x < (ux * (z - az)) / uz + ax) inside = !inside;
  }
  return inside ? -d : d;
}
/** Umriss der Kirche, um `d` nach außen versetzt. */
const offset = (d: number): P2[] => OUTLINE.map(([x, z], i) => {
  const n = OUTLINE.length, [px, pz] = OUTLINE[(i + n - 1) % n], [qx, qz] = OUTLINE[(i + 1) % n], u = new THREE.Vector2(x - px, z - pz).normalize(), v = new THREE.Vector2(qx - x, qz - z).normalize();
  const a = new THREE.Vector2(-u.y, u.x), b = new THREE.Vector2(-v.y, v.x), m = a.clone().add(b).normalize(), k = d / m.dot(a);
  return [x + m.x * k, z + m.y * k];
});

// ── Pflaster und Stufen ─────────────────────────────

/** Pflaster in Ringen: 32 weiße Strahlen, dazwischen helle Felder aus Travertin und Rosa, nach je drei Reihen ein grüner Ring. */
function buildPaving({ b, m }: Marmor) {
  const D = 0.94, G = 0.36, rows: Array<[number, number, 'feld' | 'ring' | 'rand']> = [[R - 0.62, R, 'rand']];
  for (let r = R - 0.62, i = 0; r > 7; i++) { const ring = i % 4 === 3, w = ring ? G : D; rows.push([r - w, r, ring ? 'ring' : 'feld']); r -= w; }
  const N = 32, cream = [0xf7e9cc, 0xf0dfbd, 0xfbf0d8, 0xebd6b0], g = b.far ? 0 : 0.009;
  rows.forEach(([r0, r1, kind], j) => {
    for (let i = 0; i < N; i++) {
      const A = (i / N) * TAU, E = ((i + 1) / N) * TAU, w = 0.42 / r1, field = E - A - w, n = b.far ? 1 : kind === 'feld' ? Math.max(1, Math.round((field * r1) / 1.05)) : 2, cuts = [A, ...range(A + w, E, n)];
      for (let k = 0; k < cuts.length - 1; k++) {
        const p = cuts[k], q = cuts[k + 1], mid = pol((p + q) / 2, (r0 + r1) / 2, 0), id = j * 97 + i * 11 + k; if (church(mid.x, mid.z) < 0.9 && church(pol(p, r1, 0).x, pol(p, r1, 0).z) < 1.3 && church(pol(q, r1, 0).x, pol(q, r1, 0).z) < 1.3) continue;
        const c = !k ? (kind === 'feld' ? white(id) : kind === 'ring' ? rosa(id) : white(id)) : kind === 'ring' ? verde(id) : kind === 'rand' ? (k % 2 ? verde(id) : rosa(id)) : (j + k) % 2 ? shade(0xeec6ae, id, 0.06) : shade(cream[Math.floor(hash01(id) * 4)], id, 0.05);
        const h = Y - (b.far ? 0 : hash01(id + 3) * 0.008), at = (a: number, r: number, s: number, o: number) => pol(a + (g * s) / r, r + g * o, h), P = [at(p, r0, 1, 1), at(p, r1, 1, -1), at(q, r1, -1, -1), at(q, r0, -1, 1)];
        b.quad(m.stone, P[0], P[1], P[2], P[3], c, 1.7, [hash01(id), hash01(id + 1)]);
        if (!b.far) for (const [s, t] of [[0, 1], [1, 2], [2, 3], [3, 0]]) b.quad(m.stone, P[s].clone().setY(h - 0.03), P[t].clone().setY(h - 0.03), P[t], P[s], c, 1.7, [0, 0], [0.62, 0.86]);
      }
    }
  });
  // Mörtel unter den Fugen
  if (!b.far) b.lathe(m.stone, [[R - 0.01, Y - 0.028], [6.5, Y - 0.028]], 64, () => new THREE.Color(0xc9b391), 1.7);
  // Einfassung ringsum
  const n = b.far ? 40 : 88; for (let i = 0; i < n; i++) b.beam(m.stone, pol(((i + 0.02) / n) * TAU, R + 0.12, 0.05), pol(((i + 0.98) / n) * TAU, R + 0.12, 0.05), 0.26, 0.24, white(i), { bevel: b.far ? 0 : 0.18 });
}
function buildSteps({ b, m }: Marmor) {
  const rings = [offset(-0.55), ...range(0, STEP.n - 1, STEP.n - 1).map((i) => offset(STEP.d0 + i * STEP.tread))], n = OUTLINE.length, p3 = ([x, z]: P2, y: number) => v3(x, y, z);
  for (let i = 0; i < STEP.n; i++) {
    const y = FLOOR - i * RISE, lo = i === STEP.n - 1 ? 0 : y - RISE, inn = rings[i], out = rings[i + 1];
    for (let k = 0; k < n; k++) {
      const l = (k + 1) % n, len = Math.hypot(out[l][0] - out[k][0], out[l][1] - out[k][1]), N = b.far ? 1 : Math.max(1, Math.round(len / 1.5)), mix = (a: P2, c: P2, t: number): P2 => [lerp(a[0], c[0], t), lerp(a[1], c[1], t)];
      for (let j = 0; j < N; j++) {
        const g = b.far ? 0 : 0.004, s = (j + g) / N, t = (j + 1 - g) / N, I0 = mix(inn[k], inn[l], s), I1 = mix(inn[k], inn[l], t), O0 = mix(out[k], out[l], s), O1 = mix(out[k], out[l], t), c = white(i * 31 + k * 7 + j);
        if (b.far) { b.quad(m.stone, p3(O0, y), p3(O1, y), p3(I1, y), p3(I0, y), c); b.quad(m.stone, p3(O0, lo), p3(O1, lo), p3(O1, y), p3(O0, y), c, 1.6, [0, 0], [0.84, 0.94]); continue; }
        const e = 0.03, B0 = mix(O0, I0, e / STEP.tread), B1 = mix(O1, I1, e / STEP.tread); if (!i) { B0[0] = lerp(O0[0], I0[0], 0.034); B0[1] = lerp(O0[1], I0[1], 0.034); B1[0] = lerp(O1[0], I1[0], 0.034); B1[1] = lerp(O1[1], I1[1], 0.034); }
        b.quad(m.stone, p3(B0, y), p3(B1, y), p3(I1, y), p3(I0, y), c, 1.6, [hash01(j + k), hash01(i + k)], [1, 1]); b.quad(m.stone, p3(O0, y - e), p3(O1, y - e), p3(B1, y), p3(B0, y), c.clone().multiplyScalar(1.04)); b.quad(m.stone, p3(O0, lo), p3(O1, lo), p3(O1, y - e), p3(O0, y - e), c, 1.6, [0, 0], [0.8, 0.94]);
      }
    }
  }
  // Vorplatz der Portale: großes Muster aus drei Marmorsorten
  const x = 6.3, z0 = 11.3, z1 = 12.78, N = b.far ? 7 : 15, M = b.far ? 1 : 2; for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const w = (2 * x) / N, d = (z1 - z0) / M, X = -x + i * w, Z = z0 + k * d, y = FLOOR + 0.006, id = i * 5 + k; b.quad(m.stone, v3(X, y, Z + d), v3(X + w, y, Z + d), v3(X + w, y, Z), v3(X, y, Z), (i + k) % 2 ? white(id) : i % 4 < 2 ? rosa(id) : verde(id), 1.6); }
}

// ── Glockenturm ─────────────────────────────────────

function buildTower(M: Marmor) {
  const { b, m } = M, { w, y1, y2, y3, y4 } = T, W = w * 2;
  b.within(frame(T.at), () => {
    for (let k = 0; k < 4; k++) b.within(frame(pol((k / 4) * TAU, w, 0), (k / 4) * TAU), () => {
      const door = k === 3, id = 900 + k * 40;
      // Sockelgeschoss mit Bildtafeln
      b.within(frame(v3(0, Y - 0.05, 0)), () => { const h = y1 - Y + 0.05; marbleWall(M, W, h, door ? [{ x: 0, y: 0.05, w: 1.1, h: 2.5, rim: 0.3, fill: () => { if (b.far) { b.quad(m.gold, v3(-0.55, 0, 0.04), v3(0.55, 0, 0.04), v3(0.55, 2.0, 0.04), v3(-0.55, 2.0, 0.04), new THREE.Color(0xc99a4c)); } else { reveal(M, 1.1, 2.5, 0.3, white(id)); for (const s of [-1, 1]) b.within(frame(v3(s < 0 ? -0.55 : 0, 0, -0.2)), () => giltDoor(M, 0.545, 1.95, 3, id + s)); b.quad(m.stone, v3(-0.55, 1.9, -0.18), v3(0.55, 1.9, -0.18), v3(0.55, 2.5, -0.18), v3(-0.55, 2.5, -0.18), rosa(id)); } archBand(M, 1.1, 2.5, [[0, 0], [0.02, 0.06], [0.1, 0.06], [0.12, 0.03], [0.2, 0.03], [0.22, 0.1], [0.28, 0]], (q) => (q === 3 ? verde(id) : white(id))); } }] : [], [{ y0: 1.0, y1: 1.9, w: 0.85, kind: ['star', 'lozenge'] }, { y0: 2.05, y1: 2.95, w: 0.85, kind: ['lozenge', 'star'] }, { y0: 3.3, y1: 4.7, w: 0.85, kind: 'arch' }], id, { foot: true, inset: 0.42 }); if (!door) plinth(M, W, 0.05, 0.75, id, 1); stringCourse(M, W, 3.0, id, 0); });
      // Zwei Geschosse mit Doppelfenstern
      for (const [y, h, i] of [[y1, y2 - y1, 1], [y2, y3 - y2, 2]] as const) b.within(frame(v3(0, y, 0)), () => { marbleWall(M, W, h, [{ x: 0, y: 0.95, w: 1.02, h: 2.1, lights: 2, k: (k + i) % 4, gable: i === 1 ? 'tri' : 'arc', rim: 0.6 }], [{ y0: 0.7, y1: 1.9, w: 0.6, kind: 'plain' }, { y0: 2.05, y1: 3.1, w: 0.6, kind: 'lozenge' }], id + i * 9, { inset: 0.4 }); entablature(M, W, -0.32, 0.62, id + i, 1, false); });
      // Glockenstube: große offene Bögen
      b.within(frame(v3(0, y3, 0)), () => {
        const h = y4 - y3, gw = 2.0, gh = 3.9; marbleWall(M, W, h, [{ x: 0, y: 0.72, w: gw, h: gh, cut: true, rim: 0.34, fill: () => { reveal(M, gw, gh, 0.35, white(id)); archBand(M, gw, gh, [[0, 0], [0.03, 0.06], [0.12, 0.06], [0.14, 0.03], [0.24, 0.03], [0.27, 0.1], [0.32, 0]], (q) => (q === 3 ? verde(id) : white(id))); } }], [], id + 30, { back: 0.35 }); entablature(M, W, -0.32, 0.62, id + 3, 1, false);
        b.within(frame(v3(0, 0.72, -0.17)), () => balustrade(M, v3(gw / 2, 0, 0), v3(-gw / 2, 0, 0), 0.8, id, { posts: false, gap: 0.25 }));
      });
      // Kräftiges Kranzgesims auf Konsolen, darüber die Brüstung
      b.within(frame(v3(0, y4, 0)), () => {
        cornice(M, W, 0, 1.25, id + 5, 1); if (!b.far) for (let i = 0; i < 9; i++) b.slab(m.stone, lerp(-w, w, (i + 0.5) / 9) - 0.07, lerp(-w, w, (i + 0.5) / 9) + 0.07, -0.42, 0.12, 0, 0.26, white(i), { bev: 0.02, under: true });
        b.quad(m.stone, v3(-w - 0.4, 0.66, 0.4), v3(w + 0.4, 0.66, 0.4), v3(0, 0.66, -w), v3(0, 0.66, -w), rosa(id));
        balustrade(M, v3(-w - 0.36, 0.66, 0.34), v3(w + 0.36, 0.66, 0.34), 0.9, id + 6, { gap: 0.28, posts: 'end' });
      });
    });
    // Achteckige Eckpfeiler, oben mit goldenen Kugeln
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.within(frame(v3(sx * w, 0, sz * w)), () => {
      const oct = (r: number, y: number, h: number, c: (k: number) => THREE.Color) => { for (let k = 0; k < 8; k++) { const p = ((k - 0.5) / 8) * TAU, q = ((k + 0.5) / 8) * TAU, d = pol((k / 8) * TAU, 1, 0); if (d.x * sx < -0.3 && d.z * sz < 0.3 || d.z * sz < -0.3 && d.x * sx < 0.3) continue; b.quad(m.stone, pol(p, r, y), pol(q, r, y), pol(q, r, y + h), pol(p, r, y + h), c(k), 1.6); if (!b.far && h > 1) b.within(frame(pol((k / 8) * TAU, r * Math.cos(Math.PI / 8), y), (k / 8) * TAU), () => panel(M, -0.1, 0.1, 0.3, h - 0.3, 'plain', k)); } };
      oct(0.46, 0, 0.75, () => verde(3)); for (const [y, e] of [[0.75, y1 - 0.32], [y1 + 0.3, y2 - 0.32], [y2 + 0.3, y3 - 0.32], [y3 + 0.3, y4]] as const) oct(0.36, y, e - y, (k) => white(k + Math.round(y)));
      for (const y of [y1, y2, y3]) bands(M, [[0.38, y - 0.32], [0.42, y - 0.2], [0.42, y], [0.62, y + 0.2], [0.62, y + 0.3], [0.36, y + 0.32]], b.far ? 24 : 16, (k) => (k === 1 ? verde(1) : white(k)));
      b.lathe(m.stone, [[0.38, y4 - 0.02], [0.72, y4 + 0.5], [0.72, y4 + 0.66], [0.3, y4 + 0.68]], b.far ? 24 : 16, () => white(4)); orb(M, v3(sx * 0.36, y4 + 1.58, sz * 0.36), 0.18);
    });
    // Glockenstube innen: Boden, Decke mit Balken, Glockenstuhl
    const q = w - 0.34; b.quad(m.stone, v3(-q, y3 + 0.66, q), v3(q, y3 + 0.66, q), v3(q, y3 + 0.66, -q), v3(-q, y3 + 0.66, -q), rosa(5)); b.quad(m.stone, v3(-q, y4 - 0.05, -q), v3(q, y4 - 0.05, -q), v3(q, y4 - 0.05, q), v3(-q, y4 - 0.05, q), white(6));
    for (const s of [-1, 1]) b.beam(m.wood, v3(-q, y4 - 0.55, s * 0.62), v3(q, y4 - 0.55, s * 0.62), 0.2, 0.24, shade(OAK_DARK, s), { bevel: 0.1 });
  });
}
const RING = 40;
const swing = (t: number, from: number, pace: number) => { const c = cycle(t, RING, 5) - from; return c < 0 || c > 20 ? 0 : 0.55 * smoothstep(c, 0, 4) * (1 - smoothstep(c, 11, 20)) * Math.sin(c * pace); };

/** Drehkörper mit klaren Farbkanten: jedes Teilstück des Profils bekommt seine eigene Farbe. */
const bands = ({ b, m }: Marmor, p: P2[], seg: number, c: (k: number) => THREE.Color) => { for (let k = 0; k < p.length - 1; k++) b.lathe(m.stone, [p[k], p[k + 1]], seg, () => c(k), 1.6); };

// ── Brunnen ─────────────────────────────────────────

function buildFountain(M: Marmor, a: Antik) {
  const { b, m } = M, gold = new THREE.Color(GILT), wet = new THREE.Color(0xc2d6d0), seg = b.far ? 20 : 40, { r, rim, bowl, top } = F;
  b.within(frame(F.at, OUT), () => {
    b.lathe(m.stone, [[r + 0.5, Y - 0.04], [r + 0.5, Y + 0.03], [r + 0.2, Y + 0.03]], seg, (q) => (Math.round((q / TAU) * seg) % 2 ? verde(1) : white(2)));
    // Beckenwand; vorn außen die Kerbe für den Überlauf
    const gap = 0.075, wall = (p: P2[], c: (k: number) => THREE.Color, open: boolean) => { for (let e = 0; e < p.length - 1; e++) b.grid(m.stone, open ? range(gap, TAU - gap, seg) : range(0, TAU, seg), [e, e + 1], (q, k) => ({ p: pol(q, p[k][0], p[k][1]), uv: [q * 1.3, p[k][1] * 0.6 + p[k][0] * 0.4], c: c(e) }), open ? {} : { closed: true }); };
    wall([[r + 0.36, Y], [r + 0.36, 0.22], [r + 0.26, 0.3], [r + 0.2, 0.34], [r + 0.2, 0.6]], (k) => (k < 2 ? verde(1) : white(k)), false);
    wall([[r + 0.2, 0.6], [r + 0.24, 0.66], [r + 0.34, 0.72], [r + 0.34, rim - 0.02], [r + 0.3, rim], [r + 0.02, rim], [r, rim - 0.03], [r, 0.28]], (k) => (k > 5 ? wet : white(k + 4)), true);
    for (const s of [-1, 1]) { const p = (q: number, y: number) => pol(s * gap, q, y); b.quad(m.stone, ...((s > 0 ? [p(r + 0.34, 0.6), p(r, 0.6), p(r, rim), p(r + 0.34, rim)] : [p(r, 0.6), p(r + 0.34, 0.6), p(r + 0.34, rim), p(r, rim)]) as [V, V, V, V]), white(9)); } b.quad(m.stone, pol(-gap, r + 0.3, 0.6), pol(gap, r + 0.3, 0.6), pol(gap, r, 0.6), pol(-gap, r, 0.6), wet);
    b.lathe(m.stone, [[r + 0.01, 0.28], [0.3, 0.28]], seg, () => wet);
    if (!b.far) for (let i = 0; i < 16; i++) if (i) b.within(frame(pol((i / 16) * TAU, r + 0.202, 0.47), (i / 16) * TAU), () => { b.quad(m.stone, v3(-0.3, -0.1, 0.004), v3(0.3, -0.1, 0.004), v3(0.3, 0.1, 0.004), v3(-0.3, 0.1, 0.004), i % 2 ? rosa(i) : verde(i)); b.blob(m.gold, v3(0, 0, 0.006), 0.07, 0.07, 0.025, gold, i, 1, 0, 8, 3); });
    // Schaft mit vier Löwenköpfen, Schale, Knauf
    bands(M, [[0.62, 0.28], [0.62, 0.86], [0.5, 0.96], [0.36, 1.04], [0.3, 1.2], [0.36, 1.46], [0.24, 1.62], [0.2, 1.74]], b.far ? 12 : 24, (k) => (k === 3 || k === 4 ? rosa(3) : white(k)));
    b.lathe(m.stone, [[0.2, 1.74], [0.5, 1.84], [0.86, 1.98], [bowl + 0.05, 2.12], [bowl + 0.1, top + 0.0], [bowl + 0.06, top + 0.03], [bowl, top + 0.02], [bowl - 0.04, top - 0.06], [0.5, top - 0.22], [0.1, top - 0.24]], seg, (_q, k) => (k > 6 ? wet : white(k + 2)), 1.6);
    bands(M, [[0.2, top - 0.24], [0.15, top + 0.1], [0.24, top + 0.34], [0.13, top + 0.5], [0.12, top + 0.62], [0.26, top + 0.74], [0.27, top + 0.78], [0.1, top + 0.76]], b.far ? 9 : 18, (k) => (k === 1 || k === 2 ? verde(1) : white(k)));
    b.within(frame(v3(0, top + 0.76, 0)), () => b.lathe(m.gold, [[0.06, 0], [0.15, 0.08], [0.17, 0.2], [0.12, 0.34], [0.05, 0.46], [0.02, 0.5]], b.far ? 8 : 16, () => gold));
    for (let k = 0; k < 4; k++) { const q = ((k + 0.5) / 4) * TAU; b.within(frame(pol(q, 0.6, 0.98), q), () => lionHead(b, m.gold, v3(0, 0, 0), 0.13)); }
  });
  drainChannel(b, a.m, DRAIN, 0.26, 77, true);
}
/** Wasserwege: oben aus dem Knauf in die Schale, über acht Lippen und aus den Löwen ins Becken, durch die Kerbe in die Rinne. */
function buildWater(g: THREE.Group, anims: Anim[]) {
  const jet = waterMaterial(anims, 1.9), run = waterMaterial(anims, 1.0), calm = poolMaterial(anims, 0x7fb3b8, 0.12), { r, water, bowl, top } = F;
  g.add(pool(r - 0.005, water, F.at, calm, 0.4), pool(bowl - 0.02, top + 0.008, F.at, calm, 0.05));
  for (let k = 0; k < 6; k++) { const q = OUT + (k / 6) * TAU, d = pol(q, 1, 0), o = F.at.clone().setY(top + 1.18); g.add(stream(range(0, 1, 9).map((t) => o.clone().addScaledVector(d, 0.03 + t * 0.62).setY(top + 1.18 + 1.35 * t * (1 - t) - t * t * 1.18)), 0.04, jet, 0.036, 6)); }
  for (let k = 0; k < 8; k++) { const q = OUT + ((k + 0.5) / 8) * TAU, at = (d: number, y: number) => pol(q, d, y).add(F.at); g.add(stream([at(bowl - 0.12, top + 0.005), at(bowl + 0.05, top + 0.04), at(bowl + 0.14, top + 0.0), at(bowl + 0.2, top - 0.2), at(bowl + 0.25, top - 0.6), at(bowl + 0.29, top - 1.05), at(bowl + 0.31, water - 0.04)], 0.1, jet, 0.05)); }
  for (let k = 0; k < 4; k++) { const q = OUT + ((k + 0.5) / 4) * TAU; g.add(stream(spout(pol(q, 0.74, 0.95).add(F.at), pol(q, 1, 0), 0.28, 0.95 - water + 0.03, 6), 0.055, jet)); }
  g.add(stream([fromF(0, r - 0.25, water - 0.02), fromF(0, r + 0.2, water - 0.02), fromF(0, r + 0.36, water - 0.05), fromF(0, r + 0.44, water - 0.22), fromF(0, r + 0.5, Y + 0.12), fromF(0, r + 0.62, Y + 0.04)], 0.22, run, 0.07), drainWater(toRim(DRAIN, 0.26).map((p) => p.clone().add(v3(0, 0.012, 0))), 0.26, run), sink(DRAIN[2], 0.26, run));
}

// ── Garten und Schmuck ──────────────────────────────

/** Hochbeet als Bogen: Marmorkante, Buchshecke außen, Zypressen, Kugelbuchs und Rosen. */
function buildBed(t: UrzeitBuilder, M: Marmor, a: Antik, [A, E]: P2, seed: number) {
  const { b, m } = M, plant = a.m.plant, n = b.far ? 4 : 10, green = [0x6f9c4a, 0x64903f, 0x7aa852], s = 0.05;
  const side = (r: number, dir: number) => { for (let i = 0; i < n; i++) { const p = lerp(A, E, i / n), q = lerp(A, E, (i + 1) / n), P = (k: number, d: number, y: number) => pol(k, r + d * dir, y), [u, v] = dir > 0 ? [p, q] : [q, p]; b.quad(m.stone, P(u, 0, Y - 0.05), P(v, 0, Y - 0.05), P(v, 0, BH - 0.12), P(u, 0, BH - 0.12), i % 2 ? white(i) : rosa(i), 1.6, [0, 0], [0.85, 1]); b.quad(m.stone, P(u, 0, BH - 0.12), P(v, 0, BH - 0.12), P(v, s, BH - 0.1), P(u, s, BH - 0.1), white(i), 1.6, [0, 0], [0.8, 0.8]); b.quad(m.stone, P(u, s, BH - 0.1), P(v, s, BH - 0.1), P(v, s, BH), P(u, s, BH), white(i)); b.quad(m.stone, P(u, s, BH), P(v, s, BH), P(v, -0.3, BH), P(u, -0.3, BH), white(i + 3)); b.quad(m.stone, P(u, -0.3, BH), P(v, -0.3, BH), P(v, -0.3, BH - 0.14), P(u, -0.3, BH - 0.14), white(i)); } };
  side(B1, 1); side(B0, -1);
  for (const [k, d] of [[A, -1], [E, 1]] as const) { const f = pol(k + (d * Math.PI) / 2, 1, 0), p = pol(k, B0 - s, 0), q = pol(k, B1 + s, 0), I = d > 0 ? [q, p] : [p, q], up = (x: V, y: number, o = 0) => x.clone().addScaledVector(f, o).setY(y); b.quad(m.stone, up(I[0], Y - 0.05), up(I[1], Y - 0.05), up(I[1], BH), up(I[0], BH), white(3)); const T0 = pol(k, d > 0 ? B1 - 0.3 : B0 + 0.3, 0), T1 = pol(k, d > 0 ? B0 + 0.3 : B1 - 0.3, 0); b.quad(m.stone, up(T0, BH), up(T1, BH), up(T1, BH, -0.3), up(T0, BH, -0.3), white(4)); b.quad(m.stone, up(I[0], BH, -0.3), up(I[1], BH, -0.3), up(I[1], BH - 0.14, -0.3), up(I[0], BH - 0.14, -0.3), white(5)); }
  b.grid(plant, range(A, E, n), range(B0 + 0.2, B1 - 0.2, 4), (q, r) => ({ p: pol(q, r, BH - 0.07), uv: [q * r, r], c: new THREE.Color(green[Math.floor(hash01(q * 31 + r * 7) * 3)]) }), { flip: true });
  // Niedrige Buchshecke innen an der Kante
  const box = (r: number, h: number) => { const k = b.far ? 4 : 26; for (let i = 0; i < k; i++) { const p = lerp(A + 0.03, E - 0.03, (i + 0.5) / k), l = ((E - A - 0.06) * r) / k; b.within(frame(pol(p, r, BH - 0.08), p), () => { if (b.far) b.block(plant, 0, h / 2, 0, l, h, 0.34, new THREE.Color(0x5f9440), 'y', 0); else b.blob(plant, v3(0, h / 2, 0), l * 0.62, h * 0.56, 0.2, shade([0x5f9440, 0x6ba04a, 0x558a3a][i % 3], seed + i, 0.08), seed + i, 0.5, 0.09, 8, 5); }); } };
  box(B0 + 0.55, 0.42);
  const mid = (B0 + B1) / 2 + 0.25; for (const k of [0.17, 0.83]) cypress(b, a.m, pol(lerp(A, E, k), mid, BH - 0.1), 5.6 + hash01(seed + k) * 0.9, seed + k * 10);
  for (const [i, k] of [0.38, 0.62].entries()) if (b.far) b.within(frame(pol(lerp(A, E, k), mid, BH + 0.4)), () => b.grid(plant, range(0, TAU, 7), range(-1.2, Math.PI / 2, 3), (q, e) => ({ p: v3(Math.sin(q) * Math.cos(e) * 0.72, Math.sin(e) * 0.6, Math.cos(q) * Math.cos(e) * 0.72), uv: [q, e], c: shade(0x6a9e48, q * 3 + e, 0.16) }), { closed: true })); else bush(t, pol(lerp(A, E, k), mid - 0.05, BH - 0.12), 0.72, 1.15, seed + i, { leaves: 330, fruit: i ? [0xe2503f, 0xf27a62] : [0xfff4e4, 0xf8c4c8], fruits: 26 });
}
/** Orangenbäumchen im Tontopf mit Marmorplatte. */
function buildOrange(t: UrzeitBuilder, M: Marmor, [x, z]: P2, seed: number) {
  const { b, m } = M; b.within(frame(v3(x, Y, z)), () => {
    b.slab(m.stone, -0.52, 0.52, -0.04, 0.1, -0.52, 0.52, white(seed), { bev: 0.03 });
    b.lathe(m.clay, [[0.3, 0.1], [0.42, 0.5], [0.44, 0.72], [0.5, 0.74], [0.51, 0.86], [0.42, 0.87], [0.4, 0.76]], b.far ? 8 : 20, (_a, k) => shade(0xd98a5c, seed + k, 0.06)); b.lathe(t.m.soil, [[0.41, 0.79], [0.001, 0.81]], 12, () => new THREE.Color(0x9a7450));
    if (!b.far) for (let k = 0; k < 6; k++) b.blob(m.clay, pol((k / 6) * TAU, 0.42, 0.52), 0.09, 0.07, 0.05, shade(0xe29a68, k), k, 1, 0, 6, 3);
  });
  if (b.far) { const top = v3(x, Y + 2.45, z); b.beam(m.wood, v3(x, Y + 0.8, z), top, 0.12, 0.12, shade(OAK_DARK, 1), { bevel: 0 }); b.grid(t.m.plant, range(0, TAU, 9), range(-Math.PI / 2, Math.PI / 2, 5), (q, e) => ({ p: v3(Math.sin(q) * Math.cos(e), Math.sin(e) * 0.92, Math.cos(q) * Math.cos(e)).multiplyScalar(0.9).add(top), uv: [q, e], c: shade(hash01(Math.round(q * 9) + Math.round(e * 7) * 3) > 0.86 ? 0xf0a040 : 0x5f9a40, q * 3 + e * 7, 0.16) }), { closed: true }); return; }
  t.log(v3(x, Y + 0.76, z), v3(x + 0.03, Y + 2.0, z), 0.065, 0.05, { tint: new THREE.Color(0xa58660), seed, seg: 9, rings: 5, bend: 0.03 });
  bush(t, v3(x, Y + 1.62, z), 0.86, 1.62, seed, { tones: [0x5f9a40, 0x6fae4c, 0x4f8a38, 0x82bb58], leaf: 0.17, leaves: 620, size: 0.062, fruits: 13, fruit: [0xffa030, 0xf8922a, 0xffb040] });
}
function buildBench({ b, m }: Marmor, p: V, seed: number) {
  b.within(frame(p.clone().setY(Y), Math.atan2(-p.x, -p.z)), () => {
    for (const s of [-1, 1]) { b.slab(m.stone, s * 0.72 - 0.11, s * 0.72 + 0.11, -0.04, 0.42, -0.2, 0.2, rosa(seed + s), { bev: 0.03 }); if (!b.far) b.within(frame(v3(s * 0.72, 0.24, 0.2), 0, Math.PI / 2), () => b.lathe(m.stone, [[0.1, -0.02], [0.09, 0.02], [0.001, 0.03]], 12, () => verde(seed))); }
    b.slab(m.stone, -1.0, 1.0, 0.42, 0.52, -0.27, 0.27, white(seed), { bev: 0.03, under: true });
  });
}

// ── Zusammenbau ─────────────────────────────────────

const spec = (kit: BauKit, day?: DaylightState): AntikYard => ({
  key: 'domplatz-6', distance: 80,
  fires: BOWLS.map((p) => ({ at: p.clone().setY(1.56), r: 0.2, h: 0.5, light: 6 })),
  moving: ([[0.7, 0, 0, 2.6], [0.36, -1.0, 2.5, 3.5]] as const).map(([r, dx, from, pace], i) => ({ name: `domglocke${i}`, at: T.at.clone().add(v3(i ? dx + 0.12 : 0.28, T.y4 - 0.55, 0)), build: (_t: unknown, a: Antik) => buildBell(gotik(kit, a, day), r), move: (o: THREE.Object3D, t: number) => { o.rotation.x = swing(t, from, pace); } })),
  fill: (t, a) => {
    a.b.lean = true;
    const M = marmor(kit, a, day), { b, m } = M;
    // Erde nur außen am Rand der Einfassung und nur aus der Nähe
    if (t.hi) yard(t, R + 0.32, () => R + 0.3, undefined, 0.5, (x, z) => 0.9 * smoothstep(Math.hypot(x, z), R - 0.6, R));
    buildPaving(M); buildSteps(M); buildTower(M); buildFountain(M, a);
    for (const [i, q] of BEDS.entries()) buildBed(t, M, a, q, 40 + i * 13);
    for (const [i, p] of POTS.entries()) buildOrange(t, M, p, 90 + i * 7);
    for (const [i, p] of BENCHES.entries()) buildBench(M, p, i);
    for (const p of POLES) {
      b.block(m.stone, p.x, Y + 0.25, p.z, 0.62, 0.58, 0.62, white(p.x), 'y', 0.08); b.within(frame(p.clone().setY(Y + 0.54)), () => b.lathe(m.bronze, [[0.24, 0], [0.24, 0.1], [0.12, 0.24], [0.09, 0.5]], b.far ? 8 : 16, () => new THREE.Color(0xe0a850)));
      b.beam(m.wood, p.clone().setY(0.6), p.clone().setY(7.2), 0.13, 0.13, new THREE.Color(0xf0e6d4), { bevel: 0.29, w1: 0.09, h1: 0.09 }); b.beam(m.wood, v3(p.x - 0.8, 6.65, p.z + 0.1), v3(p.x + 0.8, 6.65, p.z + 0.1), 0.07, 0.07, shade(OAK_DARK, 3), { bevel: 0 }); orb(M, v3(p.x, 7.15, p.z), 0.14, 0);
    }
    for (const p of BOWLS) b.within(frame(p.clone().setY(Y)), () => { b.slab(m.stone, -0.34, 0.34, -0.04, 0.2, -0.34, 0.34, white(1), { bev: 0.03 }); bands(M, [[0.24, 0.2], [0.18, 0.3], [0.13, 0.5], [0.17, 0.8], [0.12, 0.98], [0.22, 1.1], [0.22, 1.14]], b.far ? 9 : 16, (k) => (k === 2 || k === 3 ? verde(2) : white(k))); b.lathe(m.bronze, [[0.08, 1.12], [0.2, 1.18], [0.34, 1.34], [0.37, 1.44], [0.33, 1.44], [0.28, 1.36], [0.001, 1.32]], b.far ? 9 : 18, () => new THREE.Color(0xe0a850)); });
  },
});
export const domplatzModel = (kit: BauKit, far = false, day?: DaylightState): THREE.Group => antikModel(kit, far, spec(kit, day), day);

/** Platz fürs Spiel: Wasser, Banner, Feuer und Glocken. */
export function buildDomplatz(kit: BauKit, _ctx: BauPlazaContext, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit, daylight)); buildWater(g, anims);
  clothLine(g, kit, anims, POLES.map((p, i) => ({ at: v3(p.x, 6.62, p.z + 0.12), ry: 0, w: 1.44, h: 3.7, color: i ? 0xf4ead6 : 0xc8463a, trim: 0xf0c060, seed: 3 + i, wind: 0.35, tree: i ? 0xc8463a : 0xffe2a0 })));
  return g;
}

/** Vorgemerkte Arbeitsplätze auf dem Platz (Phase 6.9). */
export const DOMPLATZ_WORK: WorkSpot[] = [
  { at: [T.at.x - T.w - 0.75, T.at.z], y: Y, face: Math.PI / 2, job: 'geht zum Läuten in den Glockenturm', path: [[8.9, 19], [T.at.x - T.w - 0.75, 12.6], [T.at.x - T.w - 0.75, T.at.z]] },
  { at: [12.05, 3.4], y: Y, face: Math.PI / 2, job: 'pflückt Orangen vom Bäumchen im Tontopf', path: [[20.6, 1.1], [12.05, 1.1], [12.05, 3.4]] },
];
