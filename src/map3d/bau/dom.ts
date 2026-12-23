// Dom der Renaissance (Epoche 6, r_dome), Wunder am Ring. Vorbild ist der Dom von Florenz: große achteckige Kuppel aus Tonziegeln mit
// weißen Marmorrippen und Laterne (gut 30 m), drei Chorkapellen mit Halbkuppeln, Wände in weißem, grünem und rosa Marmor. Die Schauseite
// folgt Santa Maria Novella: Giebel mit goldener Sonne, seitliche Voluten, grüne Säulen am Portal, Türen mit vergoldeten Bildfeldern.
// Das Hauptportal steht offen: Mittelschiff mit Arkaden und Kassettendecke, Vierung mit ausgemalter Kuppel, Hochaltar.
// Alles in echten Metern (Platz 14 m Radius, dazu 8 m frei: `domplatz.ts`), Vorderseite +Z. Bauteile: `marmorbau.ts`.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import type { P2 } from './antike';
import { antikModel, buildAntikYard, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { addCirclingDoves, addStainedGlassNightLight } from './effekte';
import { GILT, GLASS_CELL, plate, roseGlass, statue } from './gotik';
import { hash01, type BauKit } from './kit';
import { archBand, archPane, balustrade, column, cornice, COTTO, eightSides, entablature, giltDoor, marbleWall, marmor, moulding, OCT, oculus, orb, panel, pediment, pilaster, plinth, reveal, rosa, rosette, shell, shellRib, shellTiles, stringCourse, sun, verde, white, type Marmor, type Row } from './marmorbau';
import { archLine } from './mittelalter';
import { frame, pick, pol, range, shade, TAU, v3, type V } from './teile';

const { lerp } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
/** Fußboden der Kirche; der Domplatz führt rundum mit Stufen hinauf. */
export const FLOOR = 0.9;
/** Mitte und Umkreis des Achtecks. */
const C = v3(0, 0, -4.2), R = 6.2, AP = R * Math.cos(Math.PI / 8);
/** Schauseite, halbe Breite; Mittelschiff- und Seitenschiffwand; Rückwand der Seitenschiffe. */
const ZF = 11.5, FX = 6.7, NX = 3.35, AX = 6.3, ZB = -0.75, ZN = C.z + AP;
const BASE = 0.6, AISLE = 7.2, AISLE_TOP = 8.7, EAVE = 11.4, RIDGE = 13.45;
const DRUM0 = 13.3, DRUM1 = 17.3, SPRING = 17.55;
const DOME = shell(R - 0.12, 1.35);
const TOP = SPRING + DOME.rise;
/** Chorkapellen: Abstand der Mitte vom Achteck, Umkreis, Wandhöhe. */
const TD = 5.0, TR = 3.9, TH = 8.3;
const BAY = 3.15, Z0 = ZF - 0.55, LEN = Z0 - ZB, bays = [0, 1, 2].map((k) => Z0 - 1.65 - k * BAY);
const side = (s: number) => (s * Math.PI) / 2;
const gold = () => new THREE.Color(GILT);

/** Umriss der Kirche von oben (gegen den Uhrzeigersinn ab vorn rechts), mit dem Vorplatz der Portale; darauf bauen die Stufen auf. */
export const OUTLINE: P2[] = ((): P2[] => {
  const r: P2[] = [[6.75, 13.2], [6.75, -0.6], [8.75, -2.65], [8.75, -5.75], [6.6, -7.9], [5.7, -9.8], [3.7, -10.75], [1.55, -12.9]];
  return [...r, ...r.slice().reverse().map(([x, z]): P2 => [-x, z])];
})();

// ── Dachflächen ─────────────────────────────────────

/** Dachfläche aus Biberschwänzen im Ziegelrot der Kuppel: X entlang der Traufe, Y den Hang hinauf. */
function roof({ b, m }: Marmor, w: number, l: number, seed: number, edge: (y: number) => P2 = () => [-w / 2, w / 2]) {
  const size = b.far ? 1.5 : 0.4, rows = Math.max(1, Math.round(l / (b.far ? 1.3 : 0.35))), E = l / rows, n = v3(0, 0, 1);
  if (!b.far) { const [p, q] = edge(0), [r, s] = edge(l); b.quad(m.clay, v3(p, 0, -0.02), v3(q, 0, -0.02), v3(s, l, -0.02), v3(r, l, -0.02), new THREE.Color(0x8e4a32)); }
  for (let j = 0; j < rows; j++) {
    const y0 = j * E, y1 = Math.min(l, y0 + E * (b.far ? 1 : 1.22)), [a0, c0] = edge(y0), [a1, c1] = edge(y1); if (c0 - a0 < 0.04) continue;
    const N = Math.max(1, Math.round((c0 - a0) / size)) + (b.far ? 0 : 1), cut = (k: number) => THREE.MathUtils.clamp((k - (b.far ? 0 : (j % 2) * 0.5)) / (N - (b.far ? 0 : 1)), 0, 1);
    for (let i = 0; i < N; i++) {
      const u = cut(i), v = cut(i + 1), id = seed + j * 61 + i * 7; if (v - u < 1e-3) continue;
      const c = pick(COTTO, id), z = b.far ? 0.03 : 0.05 + hash01(id + 1) * 0.012, A = v3(lerp(a0, c0, u) + (b.far ? 0 : 0.006), y0, z), B = v3(lerp(a0, c0, v) - (b.far ? 0 : 0.006), y0, z), D = v3(lerp(a1, c1, u), y1, 0.01), F = v3(lerp(a1, c1, v), y1, 0.01);
      if (b.far) { b.quad(m.clay, A, B, F, D, c); continue; }
      const M = A.clone().lerp(B, 0.5).add(v3(0, -0.05, 0.004)), put = (p: V, k: number) => b.vertex(m.clay, p, n, p.x * 1.2 + hash01(id), p.y * 1.2, c, k);
      for (const [p, k] of [[A, 1], [M, 1.04], [B, 1], [A, 1], [B, 1], [F, 0.68], [A, 1], [F, 0.68], [D, 0.68]] as const) put(p, k);
      for (const [p, q] of [[A, M], [M, B]]) b.quad(m.clay, p.clone().setZ(0), q.clone().setZ(0), q, p, c, 0.8, [0, 0], [0.5, 0.62]);
    }
  }
}
/** Hang von der Traufe (Ursprung, Blick nach außen) über `run` Meter waagerecht und `rise` Meter hinauf. */
const slope = (M: Marmor, w: number, run: number, rise: number, seed: number, edge?: (y: number) => P2) => M.b.within(frame(v3(0, 0, 0), 0, Math.atan2(rise, run) - Math.PI / 2), () => roof(M, w, Math.hypot(run, rise), seed, edge));

// ── Langhaus ────────────────────────────────────────

const AISLE_ROWS: Row[] = [{ y0: 1.0, y1: 1.75, w: 0.85, kind: ['star', 'lozenge'] }, { y0: 1.9, y1: 4.5, w: 0.8, kind: 'arch' }, { y0: 4.75, y1: 5.5, w: 0.75, kind: 'plain' }];
function buildNave(M: Marmor) {
  const { b, m } = M, zc = (Z0 + ZB) / 2;
  for (const s of [-1, 1]) {
    const at = (z: number) => (zc - z) * s;
    b.within(frame(v3(s * AX, BASE, zc), side(s)), () => {
      const h = AISLE - BASE;
      marbleWall(M, LEN, h, bays.map((z, k) => ({ x: at(z), y: 1.2, w: 1.25, h: 3.75, k: (k + (s > 0 ? 1 : 0)) % 4, gable: 'tri' as const, rim: 0.62 })), AISLE_ROWS, 100 + s * 9, { foot: true });
      plinth(M, LEN, 0.05, 0.75, 110); entablature(M, LEN, h - 0.95, 0.95, 114);
      for (const [i, z] of [Z0 - 0.08, ...bays.map((q) => q - BAY / 2)].entries()) pilaster(M, at(z), 0.8, h - 1.75, 0.5, 0.17, 120 + i);
    });
    // Rückwand des Seitenschiffs, wo keine Kapelle davorsteht
    b.within(frame(v3(s * 5.9, BASE, ZB), Math.PI), () => { marbleWall(M, 0.9, AISLE - BASE, [], [], 130); });
    b.within(frame(v3(s * AX, AISLE, zc), side(s)), () => slope(M, LEN, AX - NX, AISLE_TOP - AISLE, 140 + s));
    // Hochwand mit Rundfenstern
    const z1 = 0.32, zu = (Z0 + z1) / 2, up = Z0 - z1;
    b.within(frame(v3(s * NX, AISLE_TOP - 0.3, zu), side(s)), () => {
      const h = EAVE - AISLE_TOP + 0.3;
      marbleWall(M, up, h, bays.map((z, k) => ({ x: (zu - z) * s, y: 1.32, w: 1.06, h: 0, round: true, k, rim: 0.34 })), [{ y0: 0.5, y1: 2.12, w: 0.75, kind: ['arch', 'lozenge'] }], 150 + s * 7);
      stringCourse(M, up, 0.26, 155); entablature(M, up, h - 0.72, 0.72, 156);
      for (const [i, z] of [Z0 - 0.2, ...bays.slice(0, 2).map((q) => q - BAY / 2)].entries()) pilaster(M, (zu - z) * s, 0.42, h - 1.14, 0.34, 0.1, 160 + i, { plain: true });
    });
    // Das hohe Dach endet an den Wänden des Achtecks
    const run = NX + 0.3, hang = Math.hypot(run, RIDGE - EAVE), end = (y: number) => at(Math.min(ZN - 0.06, C.z + R * 1.3066 - 0.1 - run * (1 - y / hang))), eaveEdge = (y: number): P2 => (s > 0 ? [-LEN / 2, end(y)] : [end(y), LEN / 2]);
    b.within(frame(v3(s * run, EAVE - 0.02, zc), side(s)), () => slope(M, LEN, run, RIDGE - EAVE, 170 + s, eaveEdge));
  }
  const n = b.far ? 4 : 30; for (let i = 0; i < n; i++) { const z = lerp(Z0, ZN - 0.15, i / n), e = lerp(Z0, ZN - 0.15, (i + 1) / n); b.beam(m.clay, v3(0, RIDGE + 0.05, z), v3(0, RIDGE + 0.05, e + 0.01), 0.3, 0.17, pick(COTTO, i), { bevel: 0.28, w1: 0.26, h1: 0.14 }); }
}

// ── Schauseite ──────────────────────────────────────

/** Nebenportal: Rundbogen mit Bronzetür, darüber ein Bogenfeld mit Rosette. */
function sidePortal(M: Marmor, w: number, h: number, seed: number) {
  const { b, m } = M, S = h - w / 2, d = 0.42;
  if (b.far) { b.quad(m.gold, v3(-w / 2, 0, 0.05), v3(w / 2, 0, 0.05), v3(w / 2, S, 0.05), v3(-w / 2, S, 0.05), new THREE.Color(0xc99a4c)); archBand(M, w, h, [[0, 0.06], [0.26, 0.06]], () => verde(seed)); }
  else {
    reveal(M, w, h, d, white(seed)); for (const s of [-1, 1]) b.within(s < 0 ? frame(v3(-w / 2, 0, -d + 0.08)) : frame(v3(0, 0, -d + 0.08)), () => giltDoor(M, w / 2 - 0.01, S - 0.06, 4, seed + s));
    b.slab(m.stone, -w / 2, w / 2, S - 0.06, S + 0.1, -d, -0.06, white(seed), { bev: 0.02, under: true });
    archBand(M, w, h, [[0, 0], [0.02, 0.06], [0.1, 0.06], [0.12, 0.03]], () => white(seed)); archBand(M, w, h, [[0.12, 0.03], [0.22, 0.03]], () => verde(seed)); archBand(M, w, h, [[0.22, 0.03], [0.24, 0.11], [0.32, 0.13], [0.36, 0]], () => white(seed + 1));
    const L = archLine(w, 'round', 12); for (let i = 0; i < 12; i++) b.tri(m.stone, v3(0, S, -d + 0.12), v3(L[i + 1].x, S + L[i + 1].y, -d + 0.12), v3(L[i].x, S + L[i].y, -d + 0.12), new THREE.Color(0x4f86b4));
    b.within(frame(v3(0, S + w * 0.24, -d + 0.13)), () => rosette(M, w * 0.17, 10, 0.01, seed));
  }
  for (const s of [-1, 1]) pilaster(M, s * (w / 2 + 0.52), 0, h + 0.2, 0.24, 0.16, seed + s);
  b.within(frame(v3(0, h + 0.2, 0)), () => { stringCourse(M, w + 1.5, 0, seed, 1, 1.2); pediment(M, w / 2 + 0.86, 0.72, 0.3, seed, true); });
}
/** Hauptportal: offene Tür unter einem Bogenfeld mit goldenem Ahnenbaum auf Blau. */
function mainPortal(M: Marmor, w: number, h: number) {
  const { b, m } = M, S = h - w / 2, d = 0.62, dw = 1.9, dh = S - 0.12, blue = new THREE.Color(0x3f7fb8), L = archLine(w, 'round', b.far ? 6 : 16), z = b.far ? 0.04 : -d + 0.16;
  for (let i = 0; i < L.length - 1; i++) b.tri(m.stone, v3(0, S, z), v3(L[i + 1].x, S + L[i + 1].y, z), v3(L[i].x, S + L[i].y, z), blue);
  if (!b.far) for (let i = 0; i < L.length - 1; i++) b.tri(m.stone, v3(0, S, z - 0.02), v3(L[i].x, S + L[i].y, z - 0.02), v3(L[i + 1].x, S + L[i + 1].y, z - 0.02), blue);
  // Ahnenbaum im Bogenfeld
  b.beam(m.gold, v3(0, S + 0.1, z + 0.03), v3(0, S + 0.62, z + 0.03), 0.13, 0.05, gold(), { bevel: 0, w1: 0.08 });
  for (let i = 0; i < (b.far ? 3 : 17); i++) { const a = i * 2.4, q = 0.36 * Math.sqrt((i + 0.4) / (b.far ? 3 : 17)); b.blob(m.gold, v3(Math.cos(a) * q * 1.5, S + 0.76 + Math.sin(a) * q * 0.8, z + 0.02), b.far ? 0.22 : 0.095, b.far ? 0.2 : 0.09, 0.04, shade(GILT, i, 0.1), i, 1, 0, 7, 4); }
  if (b.far) { archBand(M, w, h, [[0, 0.06], [0.34, 0.06]], () => verde(3)); b.quad(m.wood, v3(-w / 2, 0, 0.03), v3(w / 2, 0, 0.03), v3(w / 2, S, 0.03), v3(-w / 2, S, 0.03), white(4)); b.quad(m.wood, v3(-dw / 2, 0, 0.05), v3(dw / 2, 0, 0.05), v3(dw / 2, dh, 0.05), v3(-dw / 2, dh, 0.05), new THREE.Color(0x9a7448)); return; }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 7; k++) { const a = s * (0.35 + k * 0.16); b.tri(m.gold, v3(Math.sin(a - 0.02) * 0.98, S + 0.1 + Math.cos(a) * 0.98, z + 0.01), v3(Math.sin(a + 0.02) * 0.98, S + 0.1 + Math.cos(a) * 0.98, z + 0.01), v3(Math.sin(a) * 1.16, S + 0.1 + Math.cos(a) * 1.16, z + 0.01), gold()); }
    b.blob(m.gold, v3(s * 0.98, S + 0.25, z), 0.07, 0.07, 0.02, gold(), 1, 1, 0, 8, 4);
  }
  reveal(M, w, h, d, white(5), false); b.slab(m.stone, -w / 2, w / 2, S - 0.12, S + 0.06, -d - 0.1, -0.1, white(6), { bev: 0.03, under: true });
  for (const s of [-1, 1]) b.slab(m.stone, s > 0 ? dw / 2 : -w / 2, s > 0 ? w / 2 : -dw / 2, 0, dh, -d, -d + 0.22, verde(8 + s), { bev: 0.02 });
  archBand(M, w, h, [[0, 0], [0.02, 0.08], [0.1, 0.08], [0.12, 0.04]], () => white(7)); archBand(M, w, h, [[0.12, 0.04], [0.24, 0.04]], () => rosa(7)); archBand(M, w, h, [[0.24, 0.04], [0.26, 0.09], [0.32, 0.09], [0.34, 0.04]], () => white(8)); archBand(M, w, h, [[0.34, 0.04], [0.46, 0.04]], () => verde(8)); archBand(M, w, h, [[0.46, 0.04], [0.48, 0.15], [0.58, 0.18], [0.62, 0]], () => white(9));
  // Beide Flügel stehen nach innen offen
  for (const s of [-1, 1]) b.within(s < 0 ? frame(v3(-dw / 2 + 0.01, 0, -d - 0.02), 1.72) : frame(v3(dw / 2 - 0.01, 0, -d - 0.02), Math.PI - 1.72), () => { if (s > 0) b.within(frame(v3(0, 0, -0.07)), () => giltDoor(M, dw / 2 - 0.02, dh - 0.03, 5, 21)); else giltDoor(M, dw / 2 - 0.02, dh - 0.03, 5, 33); });
}
/** Seitliche Volute zwischen Giebelgeschoss und Seitenschiff; `s` = Seite. Ursprung = Mitte der Front in Höhe der Attika. */
function volute(M: Marmor, s: number) {
  const { b, m, G } = M, x0 = NX + 0.35, x1 = FX - 0.15, H = 3.0, n = b.far ? 6 : 18, e = (k: number): P2 => { const x = lerp(x0, x1, k), t = Math.pow(1 - k, 2.1); return [x, 0.5 + t * (H - 0.5) + 0.62 * Math.sin(Math.PI * Math.min(1, k * 1.02)) * k]; };
  const top = range(0, 1, n).map(e), flip = (p: P2[]): P2[] => (s > 0 ? p : p.map(([x, y]): P2 => [-x, y]).reverse()), low = (y: number) => top.map(([x]): P2 => [x, y]);
  plate(G, flip(low(0)), flip(top), 0.4, white(3), { bottom: false });
  b.within(frame(v3(0, 0, b.far ? 0.03 : 0.014)), () => { const q = top.slice(1, -1), y = (p: P2) => Math.max(0.2, p[1] - 0.3); plate(G, flip(q.map(([x]): P2 => [x, 0.18])), flip(q.map((p): P2 => [p[0], y(p)])), 0.01, verde(5), { back: false, top: false, bottom: false }); });
  b.within(frame(v3(0, 0, b.far ? 0.05 : 0.024)), () => { const q = top.slice(2, -3), y = (p: P2) => Math.max(0.3, p[1] - 0.42); plate(G, flip(q.map(([x]): P2 => [x, 0.3])), flip(q.map((p): P2 => [p[0], y(p)])), 0.01, white(6), { back: false, top: false, bottom: false }); });
  if (!b.far) b.tube(m.stone, top.map(([x, y]) => v3(s * x, y, -0.02)), [0.1], white(7), 7);
  // Schnecke unten außen, kleine Schnecke oben
  for (const [x, y, r] of [[x1 - 0.62, 0.72, 0.62], [x0 + 0.3, H - 0.16, 0.24]]) b.within(frame(v3(s * x, y, 0.0)), () => {
    b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.stone, b.far ? [[r, -0.3], [r, 0.1], [0.001, 0.1]] : [[r, -0.38], [r, 0.08], [r * 0.95, 0.12], [r * 0.86, 0.12], [r * 0.82, 0.07], [0.001, 0.07]], b.far ? 30 : 28, () => white(9)));
    rosette(M, r * 0.8, 12, b.far ? 0.13 : 0.08, 11);
  });
}
function buildFacade(M: Marmor) {
  const { b, m } = M, W = FX * 2, h1 = 6.0, e1 = 1.0, y2 = BASE + h1 + e1, att = 1.05, y3 = y2 + att, W2 = (NX + 0.35) * 2, h2 = 3.35;
  b.within(frame(v3(0, BASE, ZF)), () => {
    const door = FLOOR - BASE;
    marbleWall(M, W, h1, [{ x: 0, y: door, w: 2.5, h: 4.85, fill: () => mainPortal(M, 2.5, 4.85), rim: 0.72 }, ...[-1, 1].map((s) => ({ x: s * 4.35, y: door, w: 1.5, h: 3.45, fill: () => sidePortal(M, 1.5, 3.45, 40 + s), rim: 0.72 }))],
      [{ y0: 1.05, y1: 2.45, w: 0.5, kind: 'plain' }, { y0: 2.6, y1: 4.35, w: 0.5, kind: 'arch' }, { y0: 4.95, y1: 5.85, w: 0.9, kind: ['lozenge', 'star', 'lozenge'] }], 200, { foot: true, inset: 0.62 });
    for (const s of [-1, 1]) {
b.within(frame(v3(s * 5.92, 0, 0)), () => plinth(M, 0.36, 0.05, 0.8, 210));
      pilaster(M, s * (W / 2 - 0.3), 0.05, h1 - 0.05, 0.62, 0.24, 214, { stripes: true });
      // Grüne Säulen neben dem Hauptportal auf hohen Sockeln
      b.slab(m.stone, s * 2.32 - 0.42, s * 2.32 + 0.42, door, 1.15, -0.02, 0.72, white(216), { bev: 0.03 }); b.within(frame(v3(s * 2.32, 0, 0.722)), () => panel(M, -0.3, 0.3, 0.42, 1.04, 'star', 218 + s));
      column(M, s * 2.32, 0.34, 1.15, h1 - 1.15, 0.24, 220 + s, verde(222 + s));
      b.slab(m.stone, s * 2.32 - 0.4, s * 2.32 + 0.4, h1, h1 + e1 * 0.58, -0.02, 0.62, white(224), { bev: 0.02, under: true }); b.within(frame(v3(s * 2.32, 0, 0.622)), () => panel(M, -0.32, 0.32, h1 + 0.08, h1 + e1 * 0.5, 'plain', 226));
      b.within(frame(v3(s * 2.32, 0, 0.62)), () => cornice(M, 0.8, h1 + e1 * 0.58, 0.78, 228, 1, false)); for (const f of [-1, 1]) b.within(frame(v3(s * 2.32 + f * 0.4, 0, 0.3), side(f)), () => cornice(M, 0.64, h1 + e1 * 0.58, 0.78, 229, f > 0 ? [1, 0] : [0, 1], false));
    }
    entablature(M, W, h1, e1, 230, 1);
    for (const s of [-1, 1]) b.within(frame(v3(s * W / 2, 0, -0.55), side(s)), () => { marbleWall(M, 1.1, h1, [], [{ y0: 1.05, y1: 2.45, w: 0.8, kind: 'plain' }, { y0: 2.6, y1: 4.8, w: 0.8, kind: 'arch' }, { y0: 4.95, y1: 5.85, w: 0.8, kind: 'star' }], 234); entablature(M, 1.1, h1, e1, 236, s > 0 ? [1, 0] : [0, 1]); });
  });
  // Attika mit eingelegten Quadraten
  b.within(frame(v3(0, y2, ZF - 0.02)), () => {
    marbleWall(M, W - 0.1, att, [], [{ y0: 0.12, y1: att - 0.1, w: 0.95, kind: ['star', 'lozenge', 'star'] }], 240, { inset: 0.1 }); stringCourse(M, W - 0.1, att - 0.04, 244, 1, 1.2);
    b.quad(m.stone, v3(-W / 2, att + 0.19, 0), v3(W / 2, att + 0.19, 0), v3(W / 2, att + 0.19, -0.9), v3(-W / 2, att + 0.19, -0.9), white(245));
    for (const s of [-1, 1]) b.within(frame(v3(s * (W / 2 - 0.05), 0, -0.45), side(s)), () => { marbleWall(M, 0.9, att, [], [], 246); stringCourse(M, 0.9, att - 0.04, 247, 0, 1.2); });
    b.within(frame(v3(0, 0, -0.9), Math.PI), () => marbleWall(M, W - 0.1, att + 0.19, [], [], 248));
  });
  // Giebelgeschoss mit großem Rundfenster
  b.within(frame(v3(0, y3 + 0.15, ZF - 0.12)), () => {
    marbleWall(M, W2, h2, [{ x: 0, y: 1.42, w: 2.2, h: 0, round: true, rim: 0.5, fill: () => oculus(M, 1.1, 250, 0, true) }], [{ y0: 0.25, y1: 1.35, w: 0.62, kind: 'arch' }, { y0: 1.5, y1: 2.55, w: 0.62, kind: ['lozenge', 'star'] }], 251, { inset: 0.52 });
    for (const x of [-W2 / 2 + 0.26, -1.95, 1.95, W2 / 2 - 0.26]) pilaster(M, x, 0.06, h2 - 0.76, 0.42, 0.14, 255 + x);
    entablature(M, W2, h2 - 0.7, 0.8, 258, 1);
    b.within(frame(v3(0, h2 + 0.1, 0)), () => { pediment(M, W2 / 2 + 0.34, 1.72, 0.34, 260, false, () => sun(M, 0.42, 0.02 + (b.far ? 0.03 : 0))); });
    if (!b.far) b.within(frame(v3(0, h2 + 0.1, 0)), () => { for (const s of [-1, 1]) for (const [x, r] of [[1.35, 0.2], [2.05, 0.13]]) b.within(frame(v3(s * x, r + 0.18, 0.136)), () => rosette(M, r, 8, 0.012, 262)); });
    for (const s of [-1, 1]) b.within(frame(v3(s * W2 / 2, 0, -0.2), side(s)), () => { marbleWall(M, 0.4, h2, [], [], 264); entablature(M, 0.4, h2 - 0.7, 0.8, 265, s > 0 ? [1, 0] : [0, 1], false); });
    b.within(frame(v3(0, 0, -0.4), Math.PI), () => { marbleWall(M, W2, h2 + 0.1, [], [], 266); b.tri(m.stone, v3(-W2 / 2 - 0.34, h2 + 0.08, 0), v3(W2 / 2 + 0.34, h2 + 0.08, 0), v3(0, h2 + 1.86, 0), white(267)); });
    for (const s of [-1, 1]) volute(M, s);
    // Schmuck auf Giebel und Attika
    orb(M, v3(0, h2 + 1.86, -0.05), 0.2, 0.62); for (const s of [-1, 1]) orb(M, v3(s * (W2 / 2 + 0.22), h2 + 0.16, 0), 0.17);
  });
  for (const s of [-1, 1]) b.within(frame(v3(s * (FX - 0.02) - s * 0.1, y3 + 0.15, ZF - 0.35)), () => { b.slab(m.stone, -0.2, 0.2, 0, 0.34, -0.2, 0.2, white(270), { bev: 0.03 }); orb(M, v3(0, 0.34, 0), 0.17); });
}

// ── Achteck, Kuppel, Laterne ────────────────────────

function buildOctagon(M: Marmor) {
  const { b } = M;
  // Unterbau: vorn über dem Dach des Langhauses, seitlich über den Kapellen, hinten schräg bis zum Boden
  eightSides(b, C, R, 0, (w, k) => {
    const y = k === 3 || k === 5 ? BASE : k % 2 ? AISLE - 0.4 : k ? 7.6 : EAVE - 0.6, h = DRUM0 - y;
    b.within(frame(v3(0, y, 0)), () => { marbleWall(M, w, h, [], [{ y0: h - 1.75, y1: h - 0.2, w: 0.95, kind: 'arch' }, { y0: h - 3.6, y1: h - 2.0, w: 1.1, kind: ['lozenge', 'star'] }].filter((r) => k && r.y0 > 0.1) as Row[], 300 + k * 7, { inset: 0.42 }); for (const s of [-1, 1]) b.within(frame(v3(s * (w / 2 - 0.2), 0, 0)), () => { b.slab(M.m.stone, -0.2, 0.2, 0, h, -0.02, 0.12, white(310 + k), { bev: 0 }); if (!b.far) b.within(frame(v3(0, 0, 0.12)), () => panel(M, -0.13, 0.13, Math.max(0.2, h - 5), h - 0.2, 'plain', 312)); }); });
  });
  // Tambour mit Rundfenstern
  eightSides(b, C, R, DRUM0, (w, k) => {
    const h = DRUM1 - DRUM0; entablature(M, w, -0.25, 0.62, 320 + k, OCT);
    marbleWall(M, w, h, [{ x: 0, y: 2.02, w: 1.9, h: 0, round: true, k, rim: 0.42 }], [{ y0: 0.5, y1: 1.72, w: 0.7, kind: 'lozenge' }, { y0: 1.86, y1: 3.12, w: 0.7, kind: 'arch' }], 330 + k * 9, { inset: 0.5 });
    for (const s of [-1, 1]) pilaster(M, s * (w / 2 - 0.25), 0.4, h - 1.15, 0.46, 0.14, 340 + k * 2 + s);
    entablature(M, w, h - 0.75, 1.0, 350 + k, OCT);
    if (b.far) return;
    for (const s of [-1, 1]) for (const y of [0.98, 3.0]) b.within(frame(v3(s * 1.02, y, 0)), () => rosette(M, 0.15, 8, 0.014, 356));
  });
  // Umgang mit Balustrade am Fuß der Kuppel
  eightSides(b, C, R + 0.36, SPRING, (w) => { b.quad(M.m.stone, v3(-w / 2, 0.02, 0), v3(w / 2, 0.02, 0), v3(w / 2 - 0.4, 0.02, -0.7), v3(-w / 2 + 0.4, 0.02, -0.7), white(360)); });
  for (let k = 0; k < 8; k++) { const p = (q: number) => pol(((q - 0.5) / 8) * TAU, R + 0.28, SPRING + 0.02).add(C); balustrade(M, p(k), p(k + 1), 0.86, 362 + k, { gap: 0.36, posts: 'end' }); }
}
function buildDome(M: Marmor) {
  const { b, m } = M;
  b.within(frame(C.clone().setY(SPRING)), () => {
    for (let k = 0; k < 8; k++) b.within(frame(v3(0, 0, 0), (k / 8) * TAU), () => {
      shellTiles(M, DOME, 400 + k * 333, 0.45);
      // Kleine runde Luken wie in Florenz, je Seite drei Reihen
      if (!b.far) for (const [t, xs] of [[0.2, [-1.05, 1.05]], [0.44, [-0.75, 0.75]], [0.68, [0]]] as Array<[number, number[]]>) for (const x of xs) {
        const [r, y] = DOME.at(t), [r2, y2] = DOME.at(t + 0.01), a = Math.atan2((r - r2) * Math.cos(Math.PI / 8), y2 - y);
        b.within(frame(v3(x, y, r * Math.cos(Math.PI / 8)), 0, -a + Math.PI / 2), () => { b.lathe(m.stone, [[0.25, 0.02], [0.24, 0.14], [0.16, 0.13], [0.14, 0.05]], 10, () => white(k)); b.lathe(m.glass, [[0.15, 0.06], [0.001, 0.06]], 10, () => new THREE.Color(0xffd890)); });
      }
      b.within(frame(v3(0, 0, 0), TAU / 16), () => shellRib(M, DOME, 0.62, 0.34, 0.3, 420 + k * 9));
    });
  });
  buildLantern(M);
}
function buildLantern(M: Marmor) {
  const { b, m } = M, r = 0.86, h = 2.7, y0 = TOP - 0.12, L = C.clone();
  eightSides(b, L, 1.72, y0, (w, k) => { moulding(M, w, 0, [[-0.35, -0.12], [0, 0], [0.04, 0.16], [0.16, 0.22], [0.16, 0.34], [-1.62, 0.36]], () => white(k), OCT); });
  for (let k = 0; k < 8; k++) { const p = (q: number) => pol(((q - 0.5) / 8) * TAU, 1.74, y0 + 0.35).add(L); balustrade(M, p(k), p(k + 1), 0.56, 440 + k, { gap: 0.24, posts: false }); }
  eightSides(b, L, r, y0 + 0.35, (w, k) => {
    b.slab(m.stone, -w / 2, w / 2, 0, 0.3, -0.06, 0.05, white(k), { bev: 0.02 }); marbleWall(M, w, h, [], [], 450 + k);
    // Hohe Fenster, nachts leuchtet die Laterne
    b.within(frame(v3(0, 0.36, 0)), () => { archBand(M, w * 0.62, h - 0.62, [[0, 0.05], [0.07, 0.05]], () => verde(k), { n: 8 }); archPane(M, w * 0.62, h - 0.62, 0.03, 1, m.glass, new THREE.Color(0xffe6b0)); if (!b.far) b.block(m.stone, 0, h / 2 - 0.35, 0.04, 0.035, h - 0.75, 0.03, white(k), 'y', 0); });
    entablature(M, w, h - 0.1, 0.5, 460 + k, OCT, false);
  });
  // Strebevoluten an den acht Ecken
  for (let k = 0; k < 8; k++) b.within(frame(L.clone().setY(y0 + 0.35), ((k + 0.5) / 8) * TAU - Math.PI / 2), () => {
    const T = 0.17; b.within(frame(v3(0, 0, T / 2)), () => {
      const P: P2[] = range(0, 1, b.far ? 3 : 9).map((t): P2 => [r - 0.02 + t * 0.66, 1.95 - 1.15 * Math.pow(t, 0.75) + 0.2 * Math.sin(t * Math.PI * 2)]);
      plate(M.G, P.map(([x]): P2 => [x, 0]), P, T, white(k), {});
    });
    b.within(frame(v3(r + 0.52, 0, 0)), () => { b.slab(m.stone, -0.13, 0.13, 0, 0.9, -0.12, 0.12, white(k + 3), { bev: 0.02 }); b.lathe(m.stone, [[0.12, 0.9], [0.15, 0.98], [0.06, 1.05], [0.03, 1.32], [0.001, 1.42]], 8, () => white(k + 5)); });
  });
  // Kegel mit Rippen, goldene Kugel und Kreuz
  const y = y0 + 0.35 + h + 0.36, H = 1.75; b.within(frame(L.clone().setY(y)), () => {
    b.lathe(m.stone, [[1.0, 0], [0.98, 0.12], [0.7, 0.5], [0.42, 1.0], [0.2, 1.5], [0.17, H]], b.far ? 24 : 24, (a) => (Math.round((a / TAU) * 24) % 3 ? white(5) : verde(5)));
    if (!b.far) for (let k = 0; k < 8; k++) b.tube(m.stone, ([[1.0, 0.03], [0.73, 0.5], [0.45, 1.0], [0.21, 1.52]] as P2[]).map(([q, z]) => pol(((k + 0.5) / 8) * TAU, q, z)), [0.05, 0.045, 0.035, 0.03], white(k), 5);
    orb(M, v3(0, H - 0.05, 0), 0.4, 1.05);
  });
}

// ── Chorkapellen und Exedren ────────────────────────

function buildTribune(M: Marmor, turn: number, seed: number) {
  const { b, m } = M, c = pol(turn, TD, 0).add(C), sides = [-2, -1, 0, 1, 2], T8 = TAU / 8, w = 2 * TR * Math.sin(Math.PI / 8), ap = TR * Math.cos(Math.PI / 8), h = TH - BASE;
  for (const k of sides) b.within(frame(pol(turn + k * T8, ap, BASE).add(c), turn + k * T8), () => {
    // Die Endseiten laufen an das Achteck; die zum Langhaus steckt im Seitenschiff, dort schaut nur das Gebälk übers Dach
    if (Math.abs(k) === 2) {
      const e = k > 0 ? 1 : -1, l = w / 2 + 0.5, hid = Math.abs(turn) < 2 && k * turn < 0, low = hid ? h - 2.2 : 0;
      b.within(frame(v3((e * (0.5 - w / 2)) / 2, 0, 0)), () => { b.within(frame(v3(0, low, 0)), () => marbleWall(M, l, h - low, [], hid ? [] : [{ y0: 1.5, y1: 5.2, w: 0.9, kind: 'arch' }], seed + k, { foot: !hid })); if (!hid) plinth(M, l, 0.05, 0.75, seed + k, e > 0 ? [OCT, 0] : [0, OCT]); entablature(M, l, h - 1.0, 1.0, seed + 9 + k, e > 0 ? [OCT, 0] : [0, OCT]); });
      if (!hid) pilaster(M, -e * (w / 2 - 0.19), 0.8, h - 1.8, 0.36, 0.13, seed + k * 3); return;
    }
    marbleWall(M, w, h, [{ x: 0, y: 1.5, w: 1.0, h: 3.9, lights: 2, k: (k + 6) % 4, gable: k % 2 ? 'arc' : 'tri', rim: 0.62 }], [{ y0: 0.95, y1: 1.32, w: 0.9, kind: 'plain' }, { y0: 1.5, y1: 5.2, w: 0.6, kind: 'arch' }], seed + k * 5, { foot: true, inset: 0.34 });
    plinth(M, w, 0.05, 0.75, seed + k, OCT); entablature(M, w, h - 1.0, 1.0, seed + 9 + k, OCT);
    for (const s of [-1, 1]) pilaster(M, s * (w / 2 - 0.19), 0.8, h - 1.8, 0.36, 0.13, seed + k * 3 + s);
  });
  // Halbkuppel aus Ziegeln mit Marmorrippen, oben an das Achteck gelehnt
  const S = shell(TR + 0.1, 0.35), k0 = 3.3 / S.rise, dome = { ...S, rise: 3.3, at: (t: number): P2 => { const [r, y] = S.at(t); return [r, y * k0]; } };
  b.within(frame(c.clone().setY(TH + 0.02), turn), () => {
    // Was hinter der Wand des Achtecks läge, entfällt
    const front = (k: number) => (p: V) => p.z * Math.cos(k * T8) - p.x * Math.sin(k * T8) > AP - TD - 0.12;
    for (const k of sides) b.within(frame(v3(0, 0, 0), k * T8), () => shellTiles(M, dome, seed + 20 + k * 91, 0.36, front(k)));
    for (const k of [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]) b.within(frame(v3(0, 0, 0), k * T8), () => shellRib(M, dome, 0.36, 0.2, 0.17, seed + k, front(k)));
    b.within(frame(v3(0, 0, AP - TD)), () => { b.slab(m.stone, -0.3, 0.3, 3.1, 3.5, -0.02, 0.42, white(seed), { bev: 0.03 }); orb(M, v3(0, 3.5, 0.2), 0.17); });
  });
}
/** Halbrunde Nische zwischen den Kapellen: Blendarkade auf Doppelsäulen, Muschelnischen, Kegeldach. */
function buildExedra(M: Marmor, a: number, seed: number) {
  const { b, m } = M, c = pol(a, AP - 0.05, 0).add(C), r = 1.95, H = 7.2, n = 5, arc = range(-Math.PI / 2, Math.PI / 2, b.far ? 6 : 20);
  b.within(frame(c, a), () => {
    const wall = (p: P2[], tone: (k: number) => THREE.Color) => b.grid(m.stone, arc, p.map((_, i) => i), (q, k) => ({ p: pol(q, p[k][0], p[k][1]), uv: [q * 1.2, p[k][1] / 1.6], c: tone(k) }));
    wall([[r, BASE], [r, H]], () => white(seed)); wall([[r + 0.2, BASE + 0.05], [r + 0.2, BASE + 0.5], [r + 0.1, BASE + 0.62], [r, BASE + 0.8]], (k) => (k < 2 ? verde(seed) : white(seed)));
    wall([[r, H - 0.85], [r + 0.06, H - 0.84], [r + 0.06, H - 0.5], [r + 0.2, H - 0.4], [r + 0.34, H - 0.28], [r + 0.34, H - 0.16], [r - 0.4, H - 0.1]], (k) => (k === 1 || k === 2 ? verde(seed + 1) : white(seed)));
    for (let i = 0; i < n; i++) {
      const q = lerp(-Math.PI / 2, Math.PI / 2, (i + 0.5) / n);
      b.within(frame(pol(q, r, BASE + 1.0), q), () => {
        const w = 0.72, h = 3.9, y = 0.35;
        b.within(frame(v3(0, y, b.far ? 0.03 : 0.02)), () => {
          archBand(M, w, h, [[0, 0.05], [0.1, 0.05]], () => verde(seed + i), { n: 8 }); const S = h - w / 2, L = archLine(w, 'round', b.far ? 6 : 10), z = 0.02; b.quad(m.stone, v3(-w / 2, 0, z), v3(w / 2, 0, z), v3(w / 2, S, z), v3(-w / 2, S, z), rosa(seed + i));
          for (let j = 0; j < L.length - 1; j++) b.tri(m.stone, v3(0, S, z + (b.far ? 0 : 0.03)), v3(L[j + 1].x, S + L[j + 1].y, z), v3(L[j].x, S + L[j].y, z), j % 2 ? white(j) : new THREE.Color(0xf3dcc0));
          if (!b.far) { b.slab(m.stone, -0.22, 0.22, 0, 0.5, 0.02, 0.3, white(seed), { bev: 0.02 }); if (i % 2 === 0) statue(M.G, frame(v3(0, 0.5, 0.17)), 1.75, seed + i); else { b.lathe(m.stone, [[0.1, 0.5], [0.07, 0.58], [0.2, 0.86], [0.22, 1.0], [0.17, 1.02]], 12, () => white(i)); b.blob(m.gold, v3(0, 1.12, 0), 0.17, 0.17, 0.17, gold(), i, 1, 0, 8, 5); } }
        });
      });
      if (i) for (const e of [-0.07, 0.07]) { const p = lerp(-Math.PI / 2, Math.PI / 2, i / n) + e; b.within(frame(pol(p, r + 0.06, 0), p), () => column(M, 0, 0, BASE + 0.8, H - BASE - 1.65, 0.09, seed + i, white(seed + i))); if (b.far) break; }
    }
    const rows = b.far ? 3 : 8; for (let j = 0; j < rows; j++) { const p = (k: number): P2 => [lerp(r + 0.32, 0.05, k), lerp(H - 0.12, H + 1.5, k)], [r0, y0] = p(j / rows), [r1, y1] = p(Math.min(1, (j + (b.far ? 1 : 1.2)) / rows)), N = Math.max(3, Math.round((r0 * Math.PI) / (b.far ? 1.2 : 0.34))); for (let i = 0; i < N; i++) { const q = lerp(-Math.PI / 2, Math.PI / 2, i / N), t = lerp(-Math.PI / 2, Math.PI / 2, (i + 1) / N), l = b.far ? 0 : 0.045; b.quad(m.clay, pol(q, r0, y0 + l), pol(t, r0, y0 + l), pol(t, r1, y1), pol(q, r1, y1), pick(COTTO, seed + j * 31 + i), 0.8, [0, 0], [1, b.far ? 1 : 0.72]); if (l) b.quad(m.clay, pol(q, r0, y0), pol(t, r0, y0), pol(t, r0, y0 + l), pol(q, r0, y0 + l), pick(COTTO, i), 0.8, [0, 0], [0.55, 0.6]); } }
  });
}

// ── Innenraum ───────────────────────────────────────

/** Kirchenraum: Arkaden und Kassettendecke im Schiff, Achteck mit ausgemalter Kuppel, drei Kapellen, Hochaltar. In First Person begehbar. */
function buildInside(M: Marmor) {
  const { b, m, G } = M; if (b.far) return;
  const inner = m.inner, IN: Marmor = { ...M, m: { ...m, stone: inner, gold: m.innerGold } }, X = 3.0, AW = 6.0, zf = ZF - 0.72, ZE = ZB + 0.34, CEIL = 10.9, warm = new THREE.Color(0xfbf0da), grey = new THREE.Color(0xd9cbb2), sky = new THREE.Color(0x5f9bd0);
  const quad = (p: V, q: V, r: V, s: V, c = warm, mat = inner) => b.quad(mat, p, q, r, s, c, 1.7);
  /** Wand mit Rundbogenöffnungen, Ursprung unten Mitte, Blick +Z. */
  const wall = (w: number, h: number, gaps: Array<{ x: number; w: number; h: number }>, seed: number, T = 0.35) => { marbleWall(IN, w, h, gaps.map((q) => ({ ...q, y: 0, fill: () => { reveal(IN, q.w, q.h, T, grey, false, inner); archBand(IN, q.w, q.h, [[0, 0], [0.02, 0.05], [0.2, 0.06], [0.24, 0]], () => grey, { mat: inner }); } })), [], seed, { tone: 0xfff3da }); };
  // Boden: Marmorfelder in Weiß, Rosa und Grün
  const floor = (x0: number, x1: number, z0: number, z1: number, nx: number, nz: number) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = lerp(x0, x1, i / nx), c = lerp(x0, x1, (i + 1) / nx), e = lerp(z0, z1, j / nz), f = lerp(z0, z1, (j + 1) / nz), s = i * 9 + j; quad(v3(a, FLOOR, f), v3(c, FLOOR, f), v3(c, FLOOR, e), v3(a, FLOOR, e), (i + j) % 2 ? white(s) : (i % 4 ? rosa(s) : verde(s))); } };
  floor(-X, X, ZN, ZF - 0.02, 8, 14); for (const s of [-1, 1]) floor(s > 0 ? X : -AW, s > 0 ? AW : -X, ZB, ZF - 0.7, 4, 16);
  // Schiff
  for (const s of [-1, 1]) {
    const len = zf - ZN, zc = (zf + ZN) / 2, at = (z: number) => (z - zc) * s;
    b.within(frame(v3(s * X, FLOOR, zc), -side(s)), () => {
      wall(len, CEIL - FLOOR, bays.map((z) => ({ x: at(z), w: 2.35, h: 5.2 })), 500 + s);
      for (const z of [bays[0] + BAY / 2, ...bays.map((q) => q - BAY / 2)]) if (Math.abs(at(z)) < len / 2) b.within(frame(v3(at(z), 0, -0.05)), () => column(IN, 0, 0.1, 0, 4.0, 0.27, 510 + z, grey, inner));
      stringCourse(IN, len, 5.9, 512, 0, 1.4); for (const [k, z] of bays.entries()) b.within(frame(v3(at(z), 7.75, 0.02)), () => { roseGlass(G, 0.62, 0.02, GLASS_CELL.star, 20, m.glassIn); b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(inner, [[0.86, 0], [0.84, 0.07], [0.66, 0.09], [0.6, 0.02]], 24, () => (k % 2 ? grey : grey))); });
      for (const z of bays) for (const e of [-0.98, 0.98]) b.within(frame(v3(at(z) + e, 5.35, 0.02)), () => rosette(IN, 0.24, 8, 0.02, 516));
    });
    b.within(frame(v3(s * AW, FLOOR, (zf + ZB) / 2), -side(s)), () => { const L = zf - ZB, z0 = (zf + ZB) / 2; wall(L, 5.9, [], 520); for (const [k, z] of bays.entries()) b.within(frame(v3((z - z0) * s, 0.95, 0.03)), () => { archPane(M, 1.1, 3.55, 0, (k + (s > 0 ? 1 : 0)) % 4, m.glassIn); archBand(IN, 1.1, 3.55, [[0, 0.02], [0.03, 0.07], [0.16, 0.07], [0.2, 0]], () => grey, { mat: inner }); }); });
    const x0 = s > 0 ? X : -AW, x1 = s > 0 ? AW : -X, y = FLOOR + 5.85; quad(v3(x0, y, ZB), v3(x1, y, ZB), v3(x1, y, zf), v3(x0, y, zf), sky);
    quad(...((s > 0 ? [v3(X, FLOOR, ZE), v3(AW, FLOOR, ZE), v3(AW, y, ZE), v3(X, y, ZE)] : [v3(-AW, FLOOR, ZE), v3(-X, FLOOR, ZE), v3(-X, y, ZE), v3(-AW, y, ZE)]) as [V, V, V, V]));
  }
  // Eingangswand von innen
  b.within(frame(v3(0, FLOOR, zf), Math.PI), () => { marbleWall(IN, AW * 2, CEIL - FLOOR, [{ x: 0, y: 0, w: 2.5, h: 4.7, fill: () => archBand(IN, 2.5, 4.7, [[0, -0.1], [0.02, 0.05], [0.24, 0.06], [0.28, 0]], () => grey, { mat: inner }) }], [], 530); b.within(frame(v3(0, 7.75, 0.02)), () => { roseGlass(G, 1.0, 0.02, GLASS_CELL.rose, 28, m.glassIn); b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(inner, [[1.3, 0], [1.28, 0.08], [1.05, 0.1], [0.98, 0.02]], 28, () => grey)); }); });
  // Triumphbogen zwischen Schiff und Vierung
  b.within(frame(v3(0, FLOOR, ZN + 0.1)), () => { marbleWall(IN, X * 2, CEIL - FLOOR, [{ x: 0, y: 0, w: 3.7, h: 9.6, fill: () => { reveal(IN, 3.7, 9.6, 0.55, grey, false, inner); archBand(IN, 3.7, 9.6, [[0, 0], [0.02, 0.06], [0.2, 0.07], [0.24, 0.03], [0.34, 0.03], [0.38, 0]], (k) => (k === 3 ? gold() : grey), { mat: inner }); } }], [], 534); for (const s of [-1, 1]) for (const y of [1.6, 3.6, 5.6]) panel(IN, s * 2.62 - 0.26, s * 2.62 + 0.26, y, y + 1.7, 'plain', 535); });
  // Kassettendecke: blaue Felder, weiße Stege, goldene Blüten
  const nx = 5, nz = 8, cw = (X * 2) / nx, cd = (zf - ZN) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x0 = -X + i * cw, z0 = ZN + j * cd, e = 0.17, y = CEIL, P = (dx: number, dz: number, u: number) => v3(x0 + dx, u, z0 + dz), O = [P(0, 0, y), P(cw, 0, y), P(cw, cd, y), P(0, cd, y)], I = [P(e, e, y), P(cw - e, e, y), P(cw - e, cd - e, y), P(e, cd - e, y)], U = I.map((p) => p.clone().setY(y + 0.2)); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; quad(O[k], O[n], I[n], I[k], new THREE.Color(0xfff6e2)); quad(I[k], I[n], U[n], U[k], gold(), m.innerGold); } quad(U[0], U[1], U[2], U[3], sky); b.within(frame(P(cw / 2, cd / 2, y + 0.17), 0, Math.PI), () => b.lathe(m.innerGold, [[0.26, 0], [0.14, 0.05], [0.001, 0.07]], 7, () => gold())); }
  // Achteck: vier große Bögen, dazwischen Pfeiler mit Figuren
  const RI = R - 0.42, HI = DRUM0 - FLOOR; const fl = 8; for (let j = 0; j < fl; j++) for (let k = 0; k < 8; k++) { const r0 = (j / fl) * RI, r1 = ((j + 1) / fl) * RI, a = ((k - 0.5) / 8) * TAU, e = ((k + 0.5) / 8) * TAU, n = Math.max(1, j); for (let i = 0; i < n; i++) { const mix = (r: number, t: number) => pol(a, r, FLOOR + 0.008).lerp(pol(e, r, FLOOR + 0.008), t).add(C); quad(mix(r1, i / n), mix(r1, (i + 1) / n), mix(r0, (i + 1) / n), mix(r0, i / n), (i + j) % 3 === 0 ? verde(j * 9 + i) : (i + j) % 3 === 1 ? white(j + i * 5) : rosa(i + j)); } }
  eightSides(b, C, RI, FLOOR, (w, k) => b.within(frame(v3(0, 0, 0), Math.PI), () => {
    if (k % 2 === 0) wall(w, HI, [{ x: 0, w: 3.7, h: k ? 7.0 : 9.6 }], 540 + k);
    else { wall(w, HI, [], 540 + k); b.within(frame(v3(0, 1.3, 0.02)), () => { archBand(IN, 1.5, 4.4, [[0, 0.02], [0.03, 0.08], [0.18, 0.08], [0.22, 0]], () => grey, { mat: inner }); b.quad(inner, v3(-0.75, 0, 0.01), v3(0.75, 0, 0.01), v3(0.75, 3.65, 0.01), v3(-0.75, 3.65, 0.01), sky); archPane(IN, 1.5, 4.4, 0.012, k % 4, inner, sky); b.slab(inner, -0.5, 0.5, -0.1, 0.5, 0, 0.62, grey, { bev: 0.02, under: true }); statue({ ...G, m: { ...G.m, stone: inner, gold: m.innerGold } }, frame(v3(0, 0.5, 0.32)), 2.5, 550 + k, false, new THREE.Color([0xb84f42, 0x3f78a4, 0x5d9468, 0xd9a040][(k - 1) / 2])); }); }
    for (const s of [-1, 1]) if (k % 2) pilaster(IN, s * (w / 2 - 0.3), 0, HI - 1.0, 0.42, 0.12, 560 + k);
    if (k) for (const [x, q] of k % 2 ? [[0, 1.5]] : [[-1.0, 0.8], [0, 0.95], [1.0, 0.8]]) panel(IN, x - q / 2, x + q / 2, k % 2 ? 6.4 : 8.0, HI - 1.25, 'arch', 561 + k);
    stringCourse(IN, w, HI - 1.0, 562, -OCT, 1.6);
  }));
  // Tambour und Kuppelbild: goldene Bogenhalle, Heiligenreigen, Himmel mit Sternen bis zum Licht der Laterne
  eightSides(b, C, RI, DRUM0, (w) => b.within(frame(v3(0, 0, 0), Math.PI), () => { b.quad(m.dome, v3(-w / 2, 0, 0), v3(w / 2, 0, 0), v3(w / 2, SPRING - DRUM0, 0), v3(-w / 2, SPRING - DRUM0, 0), warm, 1.7); b.within(frame(v3(0, 2.02, 0.03)), () => { roseGlass(G, 0.95, 0.02, GLASS_CELL.star, 24, m.glassIn); b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.innerGold, [[1.25, 0], [1.22, 0.08], [1.0, 0.1], [0.93, 0.02]], 28, () => gold())); }); moulding({ ...IN, m: { ...IN.m, stone: m.dome } }, w, SPRING - DRUM0 - 0.4, [[0, 0], [0.1, 0.05], [0.28, 0.22], [0.28, 0.34], [0, 0.4]], () => warm, -OCT); }));
  const S = shell(RI, 1.0), cc = Math.cos(Math.PI / 8), ss = Math.sin(Math.PI / 8), tone = (t: number) => { const K: Array<[number, number]> = [[0, 0xd9a24a], [0.12, 0xc96a4c], [0.2, 0xe7bd72], [0.3, 0x4d86bd], [0.62, 0x7fb4da], [0.86, 0xffe6a8], [1, 0xfff6d8]]; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; return new THREE.Color(K[i][1]).lerp(new THREE.Color(K[i + 1][1]), (t - K[i][0]) / (K[i + 1][0] - K[i][0])); };
  b.within(frame(C.clone().setY(SPRING)), () => { for (let k = 0; k < 8; k++) b.within(frame(v3(0, 0, 0), (k / 8) * TAU), () => {
    const at = (t: number, u: number, d = 0) => { const [r, y] = S.at(t); return v3(u * (r - d) * ss, y - d * 0.4, (r - d) * cc); };
    b.grid(m.dome, [-1, 0, 1], range(0, 1, 16), (u, t) => ({ p: at(t, u), uv: [u * 2 + k, t * 6], c: tone(t) }), { flip: true });
    // Gestalten in bunten Gewändern auf Wolken, zwei Ränge
    for (const [t, n, s] of [[0.13, 5, 1.05], [0.36, 4, 0.85]] as const) for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * 2 - 1, p = at(t, u * 0.9, 0.12), id = k * 13 + i * 7 + n, c = new THREE.Color([0xc8503e, 0x3f78a4, 0xe2b04c, 0x5d9468, 0xf0e2c4, 0x9a5f8c][id % 6]); b.within(frame(p, Math.PI, 0.3 + t * 0.6), () => { b.blob(m.dome, v3(0, -0.12, 0), s * 0.5, 0.16, 0.12, new THREE.Color(0xfdf6ea), id, 1, 0.12, 6, 3); b.blob(m.dome, v3(0, s * 0.36, 0), s * 0.2, s * 0.42, 0.1, c, id, 1, 0.05, 6, 3); b.blob(m.dome, v3(0, s * 0.88, 0.03), s * 0.1, s * 0.12, 0.08, new THREE.Color(0xf0c8a4), id, 1, 0, 6, 3); b.within(frame(v3(0, s * 0.9, -0.03), 0, Math.PI / 2), () => b.lathe(m.innerGold, [[s * 0.2, 0], [s * 0.15, 0.01]], 9, () => gold())); }); }
    for (let i = 0; i < 9; i++) { const t = 0.5 + hash01(k * 31 + i) * 0.36, p = at(t, (hash01(k * 17 + i * 3) - 0.5) * 1.6, 0.04); b.blob(m.innerGold, p, 0.07, 0.07, 0.07, gold(), i, 1, 0, 4, 2); }
    b.within(frame(v3(0, 0, 0), TAU / 16), () => b.tube(m.innerGold, range(0, 1, 12).map((t) => { const [r, y] = S.at(t); return v3(0, y, r - 0.03); }), [0.1, 0.09, 0.07], gold(), 5));
  }); for (let k = 0; k < 16; k++) b.tri(m.dome, pol(((k + 1) / 16) * TAU, 1.12, S.rise - 0.04), pol((k / 16) * TAU, 1.12, S.rise - 0.04), v3(0, S.rise - 0.02, 0), new THREE.Color(0xfffbe8)); });
  // Kapellen
  for (const [j, turn] of [side(1), Math.PI, side(-1)].entries()) {
    const c = pol(turn, TD, 0).add(C), r = TR - 0.4, H = 6.6; b.within(frame(c, turn), () => {
      const T8 = TAU / 8, w = 2 * r * Math.sin(Math.PI / 8), y1 = FLOOR + H;
      const ring = [0.001, r * 0.3, r * 0.62, r]; for (let j = 0; j < 3; j++) for (let i = 0; i < 16; i++) { const p = (q: number, k: number) => pol(((i + q) / 16) * TAU, ring[j + k], FLOOR + 0.016); quad(p(0, 1), p(1, 1), p(1, 0), p(0, 0), (i + j) % 2 ? white(i) : j === 1 ? verde(i) : rosa(i)); }
      for (let k = -2; k <= 2; k++) b.within(frame(pol(k * T8, r * cc, FLOOR), k * T8 + Math.PI), () => {
        // Die beiden Endseiten beginnen erst hinter der Wand des Achtecks
        const e = 0.66, x0 = k === 2 ? e : -w / 2, x1 = k === -2 ? -e : w / 2; quad(v3(x0, 0, 0), v3(x1, 0, 0), v3(x1, H, 0), v3(x0, H, 0)); if (Math.abs(k) === 2) return;
        b.within(frame(v3(0, 1.3, 0.02)), () => { archPane(M, 0.94, 3.75, 0, (k + 6) % 4, m.glassIn); archBand(IN, 0.94, 3.75, [[0, 0.02], [0.03, 0.07], [0.15, 0.07], [0.19, 0]], () => grey, { mat: inner }); }); stringCourse(IN, w, H - 0.3, 570 + k, -OCT, 1.3);
      });
      b.within(frame(v3(0, FLOOR, 0.7)), () => wall(r * 2 * cc, 9.1, [{ x: 0, w: 3.7, h: 7.0 }], 575, 0));
      for (let k = -2; k <= 2; k++) b.grid(inner, [-1, 0, 1], range(0, 1, 6), (u, t) => { const a = (t * Math.PI) / 2, q = Math.max(0.001, Math.cos(a) * r), p = pol(k * T8, q * cc, y1 + Math.sin(a) * 2.5).add(pol(k * T8 + Math.PI / 2, u * q * ss, 0)); p.z = Math.max(p.z, 0.67); return { p, uv: [u, t * 2], c: sky.clone().lerp(new THREE.Color(0xffe9b4), t * 0.6) }; }, { flip: true });
      for (let i = 0; i < 26; i++) { const a = (hash01(i + j * 40) - 0.5) * 3.4, t = 0.12 + hash01(i * 3 + j) * 1.1, q = Math.cos(t) * r * 0.9; b.blob(m.innerGold, v3(Math.sin(a) * q, y1 + Math.sin(t) * 2.42, Math.cos(a) * q), 0.055, 0.055, 0.055, gold(), i, 1, 0, 4, 2); }
      altar(IN, M, 1.75, turn === Math.PI);
    });
  }
}
/** Altar auf Stufen; der Hochaltar trägt einen goldenen Rundtempel mit Kerzen. */
function altar(IN: Marmor, M: Marmor, z: number, high: boolean) {
  const { b, m } = IN, s = high ? 1 : 0.72;
  b.within(frame(v3(0, FLOOR, z), Math.PI).multiply(new THREE.Matrix4().makeScale(s, s, s)), () => {
    for (let i = 0; i < 3; i++) b.slab(m.stone, -1.9 + i * 0.28, 1.9 - i * 0.28, i * 0.16, (i + 1) * 0.16, -0.9, 1.4 - i * 0.32, i % 2 ? rosa(i) : white(i), { bev: 0.02 });
    b.slab(m.stone, -1.0, 1.0, 0.48, 1.44, -0.5, 0.2, white(4), { bev: 0.02 }); b.within(frame(v3(0, 0, 0.202)), () => { panel(IN, -0.95, -0.36, 0.55, 1.38, 'lozenge', 5); panel(IN, -0.33, 0.33, 0.55, 1.38, 'star', 6); panel(IN, 0.36, 0.95, 0.55, 1.38, 'lozenge', 7); });
    b.slab(m.stone, -1.12, 1.12, 1.44, 1.55, -0.58, 0.28, white(8), { bev: 0.02, under: true });
    for (const x of high ? [-0.92, -0.66, 0.66, 0.92] : [-0.6, 0.6]) { b.within(frame(v3(x, 1.55, -0.02)), () => { b.lathe(m.gold, [[0.07, 0], [0.03, 0.05], [0.025, 0.22], [0.06, 0.26]], 10, () => gold()); b.beam(m.stone, v3(0, 0.26, 0), v3(0, 0.6, 0), 0.045, 0.045, new THREE.Color(0xfff6e0), { bevel: 0 }); b.blob(M.m.glassIn, v3(0, 0.67, 0), 0.022, 0.06, 0.022, new THREE.Color(0xffe080), 1, 1, 0, 6, 4); }); }
    if (!high) { b.within(frame(v3(0, 1.55, -0.3)), () => orb(IN, v3(0, 0, 0), 0.16, 0.6)); return; }
    b.within(frame(v3(0, 1.55, -0.18)), () => {
      b.lathe(m.gold, [[0.5, 0], [0.5, 0.12], [0.42, 0.16]], 20, () => gold()); for (let k = 0; k < 6; k++) { const p = pol(((k + 0.5) / 6) * TAU, 0.38, 0); b.beam(m.stone, p.clone().setY(0.14), p.clone().setY(1.1), 0.075, 0.075, verde(k), { bevel: 0.29 }); }
      b.lathe(m.gold, [[0.34, 1.1], [0.5, 1.12], [0.5, 1.26], [0.42, 1.3], [0.38, 1.5], [0.24, 1.7], [0.001, 1.78]], 20, () => gold()); orb(IN, v3(0, 1.74, 0), 0.09, 0.34); statue({ ...IN.G, m: { ...IN.G.m, stone: m.stone, gold: m.gold } }, frame(v3(0, 0.14, 0)), 0.88, 7, true, new THREE.Color(0x3f78a4));
    });
  });
}

// ── Zusammenbau ─────────────────────────────────────

const spec = (kit: BauKit, day?: DaylightState): AntikYard => ({
  key: 'dom-6', distance: 105,
  fill: (_t, a) => {
    a.b.lean = true;
    const M = marmor(kit, a, day);
    buildNave(M); buildFacade(M); buildOctagon(M); buildDome(M);
    for (const [i, turn] of [side(1), Math.PI, side(-1)].entries()) buildTribune(M, turn, 600 + i * 50);
    for (const s of [-1, 1]) buildExedra(M, Math.PI - (s * Math.PI) / 4, 760 + s * 20);
    buildInside(M);
  },
});
export const domModel = (kit: BauKit, far = false, day?: DaylightState): THREE.Group => antikModel(kit, far, spec(kit, day), day);

/** Dom fürs Spiel: Tauben kreisen um die Kuppel, nachts leuchten Fenster und Laterne. */
export function buildDom(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit, daylight));
  addStainedGlassNightLight(g, daylight, anims, { seed: 8, lights: [
    { x: 0, y: 7.5, z: ZF + 5, color: 0xffc070, intensity: 8, range: 18 }, { x: 10.5, y: 9.5, z: 1.5, color: 0xffb45c, intensity: 6, range: 16 }, { x: -10.5, y: 9.5, z: 1.5, color: 0xffb45c, intensity: 6, range: 16 },
  ] });
  addCirclingDoves(g, daylight, anims, { centerY: 25, centerZ: C.z, radiusX: 9.5, radiusZ: 10.5, count: 9, seed: 8 });
  return g;
}

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const DOM_WORK: WorkSpot[] = [
  { at: [1.75, 12.75], y: FLOOR, face: 0, job: 'begrüßt die Besucher vor dem Hauptportal', path: [[1.75, 19.5], [1.75, 12.75]] },
];
