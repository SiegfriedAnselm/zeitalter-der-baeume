// Windmühle (Epoche 5, s_windmill): Galerieholländer mit Backsteinturm, umlaufender Holzgalerie, geschindelter Haube
// und vier drehenden Gitterflügeln mit Segeltuch. Vorderseite (Flügel, Tor) zeigt nach +Z.
// - Fenster und Türen sind echte Öffnungen mit Laibung, Bogensteinen und Sprossen (First-Person-tauglich)
// - Schindeln, Dachpfannen, Bohlen und Bogensteine sind einzelne Teile mit eigener Farbe
// - Alle Farben kommen aus Vertex-Farben auf wenigen Materialien → wenige Zeichenaufrufe
// - Texturen (Backstein, Holz, Stein, Tuch) sind prozedural erzeugt (0 KB Download)
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { BauKit, hash01 } from './kit';
import {
  type V, v3, TAU, type Opening, type PartMaterials, partMaterials, PartBin,
  OAK, OAK_LIGHT, OAK_DARK, WHITE, GREEN, RED, GOLD, SANDSTONE, MORTAR, BRICK_TONES, TILE_TONES, BRICK_TILE,
  range, withEdges, shade, pick, pol, frame, soft, opening, sack, barrel, millstone, wheel, handcart, tuft,
} from './teile';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const TOWER_TOP = 10.3;
const PLINTH = 0.45;
const DECK = 3.9;
const DECK_R = 4.2;
const CAP_Y = 10.52;
const HUB = { y: 11.62, z: 2.86, tilt: 0.14 };
const SAIL_R = 6.2;
const wallR = (y: number) => 1.88 + 1.08 * Math.pow(1 - clamp(y / TOWER_TOP, 0, 1), 1.22);
const wallSlope = (y: number) => Math.atan((wallR(y - 0.1) - wallR(y + 0.1)) / 0.2);

const TOWER_OPENINGS: Opening[] = [
  { a: 0, y: PLINTH, w: 1.24, h: 2.3, kind: 'gate' },
  { a: 1.047, y: 1.45, w: 0.62, h: 1.2, kind: 'window' },
  { a: 2.618, y: 1.45, w: 0.62, h: 1.2, kind: 'window' },
  { a: -2.618, y: 1.45, w: 0.62, h: 1.2, kind: 'window' },
  { a: 0.74, y: DECK + 0.02, w: 0.86, h: 1.9, kind: 'door' },
  { a: -2.2, y: DECK + 0.02, w: 0.86, h: 1.9, kind: 'door' },
  { a: -0.62, y: 4.75, w: 0.56, h: 1.05, kind: 'window' },
  { a: 2.15, y: 4.75, w: 0.56, h: 1.05, kind: 'window' },
  { a: 0, y: 6.55, w: 0.56, h: 1.05, kind: 'window' },
  { a: 1.57, y: 6.55, w: 0.56, h: 1.05, kind: 'window' },
  { a: -1.57, y: 6.55, w: 0.56, h: 1.05, kind: 'window' },
  { a: 0.8, y: 8.35, w: 0.48, h: 0.88, kind: 'window' },
  { a: -0.8, y: 8.35, w: 0.48, h: 0.88, kind: 'window' },
  { a: 2.6, y: 8.35, w: 0.48, h: 0.88, kind: 'window' },
  { a: -2.6, y: 8.35, w: 0.48, h: 0.88, kind: 'window' },
];

// ── Turm ────────────────────────────────────────────

function buildTower(b: PartBin, m: PartMaterials) {
  const white = new THREE.Color(0xffffff);
  const half = (o: Opening) => o.w / 2 / wallR(o.y + o.h / 2);
  const inHole = (a: number, y: number) => TOWER_OPENINGS.some((o) => {
    const d = Math.atan2(Math.sin(a - o.a), Math.cos(a - o.a));
    return Math.abs(d) < half(o) && y > o.y && y < o.y + o.h;
  });
  // Mauerwerk in zwei Abschnitten: Die Zahl der Steine je Lage bleibt ganzzahlig, die Naht verdeckt die Galerie
  const section = (y0: number, y1: number, repeats: number, rows: number) => {
    const holes = TOWER_OPENINGS.filter((o) => !b.far && o.y < y1 && o.y + o.h > y0);
    const as = withEdges(range(-Math.PI, Math.PI, b.far ? 24 : 48), holes.flatMap((o) => [o.a - half(o), o.a + half(o)]));
    const ys = withEdges(range(y0, y1, b.far ? Math.ceil(rows / 2) : rows), holes.flatMap((o) => [o.y, o.y + o.h]));
    b.grid(m.brick, as, ys, (a, y) => {
      const patch = soft((a + Math.PI) * 3.2, y * 0.9, 71) * 0.6 + soft((a + Math.PI) * 9, y * 0.35, 72) * 0.4;
      const wrap = Math.abs(a) > 3.0 ? smoothstep(Math.abs(a), 3.0, Math.PI) : 0;
      let k = lerp(0.86 + patch * 0.3, 1.0, wrap);
      k *= 1 - 0.30 * smoothstep(y, DECK - 1.1, DECK - 0.1) * (y < DECK ? 1 : 0);
      k *= 1 - 0.28 * smoothstep(y, TOWER_TOP - 0.9, TOWER_TOP);
      k *= 0.80 + 0.20 * smoothstep(y, PLINTH, PLINTH + 0.8);
      if (y >= DECK) k *= 0.84 + 0.16 * smoothstep(y, DECK, DECK + 0.5);
      const c = white.clone();
      const moss = (1 - smoothstep(y, PLINTH, 1.5)) * smoothstep(patch, 0.45, 0.8);
      c.setRGB(1 - moss * 0.28, 1 - moss * 0.06, 1 - moss * 0.3);
      return { p: pol(a, wallR(y), y), uv: [((a + Math.PI) / TAU) * repeats, y / BRICK_TILE], c, s: k };
    }, { skip: b.far ? undefined : inHole, closed: true });
  };
  section(PLINTH, DECK - 0.1, 8, 7);
  section(DECK - 0.1, TOWER_TOP, 6, 12);

  // Sockel aus runden Feldsteinen in zwei Lagen
  b.lathe(m.stone, [[wallR(0) + 0.08, 0], [wallR(0) + 0.08, PLINTH - 0.04], [wallR(PLINTH) - 0.02, PLINTH]], 40, () => new THREE.Color(MORTAR).multiplyScalar(0.75));
  for (let row = 0; row < 2; row++) {
    const n = b.far ? 17 : 34;
    for (let i = 0; i < n; i++) {
      const a = ((i + row * 0.5 + (hash01(i + row * 50) - 0.5) * 0.25) / n) * TAU;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.27) continue;
      b.within(frame(pol(a, wallR(0) + 0.1, 0.12 + row * 0.22), a), () => {
        b.blob(m.stone, v3(0, 0, 0), (b.far ? 0.52 : 0.265) + hash01(i * 3 + row) * 0.04, 0.125, 0.13 + hash01(i + 9) * 0.05, shade([0xb9ae9c, 0xc8b898, 0xa8a49c, 0xb8a080][Math.floor(hash01(i * 5 + row * 3) * 4)], i + row, 0.12), i + row * 100, 0.6, 0.06, 9, 5);
      });
    }
  }

  TOWER_OPENINGS.forEach((o, i) => {
    const ym = o.y + o.h / 2, r = wallR(ym) + (o.w * o.w) / (8 * wallR(ym)) * -0.4;
    // auf der Wandneigung ausgerichtet; Ursprung an der Unterkante der Öffnung
    const tilt = o.kind === 'window' ? wallSlope(ym) : wallSlope(ym) * 0.98;
    b.within(frame(pol(o.a, r, ym), o.a, -tilt).multiply(frame(v3(0, -o.h / 2, 0))), () => opening(b, m, o, 100 + i * 17));
  });

  // Rollschicht unter der Galerie und Kranzgesims unter der Haube
  const course = (y: number, h: number, proud: number, w: number, seed: number) => {
    const r = wallR(y + h / 2), n = Math.round((TAU * r) / w);
    if (b.far) {
      b.lathe(m.stone, [[r, y], [r + proud, y], [r + proud, y + h], [r, y + h]], 48, (a) => pick(BRICK_TONES, seed + Math.round(a * 9)));
      return;
    }
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      b.within(frame(pol(a, r + proud / 2 - 0.02, y + h / 2), a), () => b.block(m.stone, 0, 0, 0, (TAU * (r + proud)) / n - 0.014, h, proud + 0.04, pick(BRICK_TONES, seed + i), 'y', 0));
    }
  };
  const band = (y: number, h: number, proud: number) => {
    const r = wallR(y);
    b.lathe(m.stone, [[r, y], [r + proud, y + 0.02], [r + proud, y + h - 0.03], [r, y + h]], 48, (a) => shade(SANDSTONE, Math.floor(a * 6), 0.05));
  };
  course(TOWER_TOP - 0.62, 0.2, 0.06, 0.11, 500);
  band(TOWER_TOP - 0.74, 0.12, 0.09);
  course(TOWER_TOP - 0.42, 0.16, 0.13, 0.27, 700);
  course(TOWER_TOP - 0.25, 0.24, 0.19, 0.12, 900);
  band(6.02, 0.13, 0.055);

  // Maueranker aus Schmiedeeisen
  const iron = new THREE.Color(0x9a948c);
  for (let i = 0; i < 8; i++) {
    const y = 7.85, a = 0.39 + (i / 8) * TAU;
    b.within(frame(pol(a, wallR(y) + 0.03, y), a, -wallSlope(y)), () => {
      b.beam(m.iron, v3(0, -0.24, 0), v3(0, 0.24, 0), 0.04, 0.03, iron, { up: v3(0, 0, 1) });
      for (const s of [-1, 1]) {
        b.beam(m.iron, v3(0, s * 0.22, 0), v3(0.09, s * 0.3, 0), 0.03, 0.03, iron, { up: v3(0, 0, 1) });
        b.beam(m.iron, v3(0, s * 0.22, 0), v3(-0.09, s * 0.3, 0), 0.03, 0.03, iron, { up: v3(0, 0, 1) });
      }
    });
  }

  // Stufen vor dem Tor
  for (const [y, z, w] of [[0.08, 3.62, 2.1], [0.23, 3.34, 1.8], [0.375, 3.06, 1.5]] as const) {
    for (let i = 0; i < 3; i++) b.block(m.stone, (i - 1) * (w / 3), y, z, w / 3 - 0.015, 0.155, 0.42, shade(SANDSTONE, y * 90 + i, 0.09), 'x', 0.07);
  }
  // Laterne neben dem Tor
  b.within(frame(pol(0.36, wallR(2.35) + 0.02, 2.35), 0.36), () => {
    b.beam(m.iron, v3(0, 0.2, 0), v3(0, 0.24, 0.34), 0.03, 0.03, iron);
    b.beam(m.iron, v3(0, 0.02, 0), v3(0, 0.22, 0.24), 0.022, 0.022, iron);
    b.block(m.glass, 0, 0.0, 0.32, 0.12, 0.2, 0.12, new THREE.Color(0xffffff));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.block(m.iron, sx * 0.065, 0, 0.32 + sz * 0.065, 0.016, 0.22, 0.016, iron, 'y', 0);
    b.block(m.iron, 0, -0.11, 0.32, 0.17, 0.025, 0.17, iron, 'y', 0);
    b.within(frame(v3(0, 0.1, 0.32), Math.PI / 4), () => b.lathe(m.iron, [[0.13, 0], [0.03, 0.1], [0.001, 0.12]], 4, () => iron));
  });
}

// ── Galerie ─────────────────────────────────────────

/** Winkel zum Anbau (−X): dort setzen die Streben höher an, damit sie nicht durch das Dach laufen. */
const overAnnex = (a: number) => Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < 0.6;

function buildGallery(b: PartBin, m: PartMaterials) {
  const inner = wallR(DECK) - 0.05, N = b.far ? 32 : 92, T = 0.065;
  for (let i = 0; i < N; i++) {
    const g = 0.0035, a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU, R = DECK_R + (hash01(i + 5) - 0.5) * 0.07, y = DECK + (hash01(i + 77) - 0.5) * 0.014;
    const c = shade([OAK_LIGHT, OAK, 0xc9b08c, 0xbf9a6c][Math.floor(hash01(i * 3.3) * 4)], i, 0.12);
    const at = (a: number, r: number, yy: number, s: number) => pol(a, r, yy).addScaledVector(v3(Math.cos(a), 0, -Math.sin(a)), s * g);
    const p = [at(a0, inner, y, 1), at(a0, R, y, 1), at(a1, R, y, -1), at(a1, inner, y, -1)];
    const q = p.map((x) => x.clone().setY(y - T)), uv = [hash01(i) * 3, hash01(i + 1)];
    b.quad(m.wood, p[1], p[2], p[3], p[0], c, 0.9, uv, [1, 0.8]);
    b.quad(m.wood, q[2], q[1], q[0], q[3], c, 0.9, uv, [0.7, 0.55]);
    b.quad(m.wood, q[1], q[2], p[2], p[1], c, 0.9, uv);
    b.quad(m.wood, q[0], q[1], p[1], p[0], c, 0.9, uv, [0.6, 0.6]);
    b.quad(m.wood, q[2], q[3], p[3], p[2], c, 0.9, uv, [0.6, 0.6]);
  }
  const K = 12, ringR = DECK_R - 0.42;
  for (let k = 0; k < K; k++) {
    const a = ((k + 0.5) / K) * TAU, a2 = ((k + 1.5) / K) * TAU, c = shade(OAK_DARK, 300 + k, 0.12), up = v3(0, 1, 0);
    b.beam(m.wood, pol(a, inner, DECK - 0.17), pol(a, DECK_R + 0.06, DECK - 0.17), 0.15, 0.2, c);
    b.beam(m.wood, pol(a, ringR, DECK - 0.34), pol(a2, ringR, DECK - 0.34), 0.15, 0.17, shade(OAK_DARK, 330 + k, 0.1), { up });
    const y = overAnnex(a) ? 2.98 : Math.cos(a) > 0.9 ? 3.12 : 2.2; // höher über Anbau und Torbogen
    b.beam(m.wood, pol(a, wallR(y) - 0.03, y), pol(a, ringR + 0.04, DECK - 0.38), 0.13, 0.15, shade(OAK, 360 + k, 0.12), { up });
    // Kragstein unter jeder Strebe
    b.within(frame(pol(a, wallR(y) + 0.06, y - 0.1), a), () => b.block(m.stone, 0, 0, 0, 0.26, 0.2, 0.26, shade(SANDSTONE, k, 0.08), 'y', 0.12));
  }
  // Geländer: grüne Pfosten mit Kopf, weißer Handlauf, zwei Knieleisten, Fußbrett
  const P = b.far ? 16 : 32, rr = DECK_R - 0.12, white = new THREE.Color(WHITE);
  for (let k = 0; k < P; k++) {
    const a = (k / P) * TAU, a2 = ((k + 1) / P) * TAU, up = v3(0, 1, 0);
    b.within(frame(pol(a, rr, DECK), a), () => {
      b.block(m.wood, 0, 0.47, 0, 0.085, 0.98, 0.085, shade(GREEN, k, 0.08));
      if (k % 2 === 0) b.blob(m.wood, v3(0, 1.03, 0), 0.055, 0.055, 0.055, white, 1, 1, 0, 8, 4);
    });
    b.beam(m.wood, pol(a, rr, DECK + 0.95), pol(a2, rr, DECK + 0.95), 0.12, 0.06, shade(WHITE, k, 0.03), { up });
    for (const y of [0.36, 0.65]) b.beam(m.wood, pol(a, rr, DECK + y), pol(a2, rr, DECK + y), 0.035, 0.065, shade(WHITE, k + y * 90, 0.04), { up, bevel: 0.05, ends: false });
    b.beam(m.wood, pol(a, rr + 0.03, DECK + 0.09), pol(a2, rr + 0.03, DECK + 0.09), 0.035, 0.15, shade(OAK, k, 0.12), { up, bevel: 0.05, ends: false });
  }
}

// ── Haube ───────────────────────────────────────────
const CAP = { a: 2.24, b: 2.62, h: 2.3, front: 2.05 };
const capSx = (t: number) => Math.pow(Math.max(0, 1 - Math.pow(t, 2.1)), 0.62) + 0.055 * Math.pow(1 - clamp(t / 0.16, 0, 1), 2);
const capSz = (t: number) => 0.52 + 0.48 * capSx(t);
/** Punkt der Haube: phi = Umlaufwinkel (0 = vorn), t = Höhe 0..1; oben läuft sie in einen First entlang Z aus. */
function capPoint(phi: number, t: number): V {
  const z = CAP.b * capSz(t) * Math.cos(phi);
  return v3(CAP.a * capSx(t) * Math.sin(phi), CAP_Y + CAP.h * t + 0.13 * t * (z / CAP.b), z);
}
function capNormal(phi: number, t: number): V {
  const e = 0.01, t0 = clamp(t, e, 0.97);
  const du = capPoint(phi + e, t0).sub(capPoint(phi - e, t0)), dv = capPoint(phi, t0 + e).sub(capPoint(phi, t0 - e));
  return du.cross(dv).normalize();
}

function buildCap(b: PartBin, m: PartMaterials) {
  // Drehkranz
  b.lathe(m.wood, [[1.9, TOWER_TOP - 0.02], [2.14, TOWER_TOP], [2.14, TOWER_TOP + 0.13], [2.06, TOWER_TOP + 0.13], [2.06, CAP_Y + 0.05]], 40, (a) => shade(OAK_DARK, Math.floor(a * 5), 0.1));
  b.grid(m.wood, range(0, TAU, 40), [0, 1], (a, t) => ({ p: pol(a, t ? 2.0 : 1, CAP_Y + 0.03).multiply(v3(t ? 1.12 : 0.1, 1, t ? 1.02 : 0.1)), uv: [a, t], c: new THREE.Color(OAK_DARK), s: 0.6 }), { flip: true });
  // Unterschale (dunkel, schließt Fugen zwischen den Schindeln)
  const under = shade(OAK_DARK, 1, 0).multiplyScalar(0.55);
  b.grid(m.wood, range(0, TAU, b.far ? 24 : 48), range(0, 1, b.far ? 6 : 14), (a, t) => {
    const p = capPoint(a, t);
    p.z = Math.min(p.z, CAP.front);
    return { p, uv: [a * 2, t * 2], c: under };
  }, { closed: true });

  // Einzelne Schindeln, Reihe für Reihe
  if (b.far) {
    const rows = 11, cols = 30;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const t0 = Math.pow(j / rows, 1.12), t1 = Math.pow((j + 1) / rows, 1.12) * 0.995, a0 = (i / cols) * TAU, a1 = ((i + 1) / cols) * TAU;
      const nr = capNormal((a0 + a1) / 2, (t0 + t1) / 2), q = [capPoint(a0, t0), capPoint(a1, t0), capPoint(a1, t1), capPoint(a0, t1)];
      if (Math.max(...q.map((p) => p.z)) > CAP.front + 0.12) continue;
      q.forEach((p, k) => { p.addScaledVector(nr, k < 2 ? 0.055 : 0.02); p.z = Math.min(p.z, CAP.front); });
      b.quad(m.wood, q[0], q[1], q[2], q[3], shade([0xb08a60, 0xa67c52, 0xc09a70, 0x9a7450][Math.floor(hash01(j * 31 + i) * 4)], j * 31 + i, 0.08), 0.6, [hash01(i + j), 0], [0.92, 0.7]);
    }
  }
  const ROWS = b.far ? 0 : 17;
  for (let j = 0; j < ROWS; j++) {
    const t0 = Math.pow(j / ROWS, 1.12) * 0.985, t1 = Math.min(0.995, Math.pow((j + 1.55) / ROWS, 1.12) * 0.985);
    const steps = 240, len: number[] = [0];
    for (let s = 1; s <= steps; s++) len.push(len[s - 1] + capPoint((s / steps) * TAU, t0).distanceTo(capPoint(((s - 1) / steps) * TAU, t0)));
    const total = len[steps], n = Math.max(12, Math.round(total / 0.2));
    const phiAt = (l: number) => {
      const x = ((l % total) + total) % total;
      let s = 1;
      while (len[s] < x) s++;
      return ((s - 1 + (x - len[s - 1]) / (len[s] - len[s - 1])) / steps) * TAU;
    };
    for (let i = 0; i < n; i++) {
      const seed = j * 131 + i, w = total / n, l0 = (i + (j & 1) * 0.5 + (hash01(seed) - 0.5) * 0.16) * w, gap = 0.006;
      const pa = phiAt(l0 + gap), pb = phiAt(l0 + w - gap), pm = (pa + (pb < pa ? pb + TAU : pb)) / 2;
      const drop = (hash01(seed + 3) - 0.35) * 0.012 * (j ? 1 : 0.3), tb = Math.max(0, t0 - drop), nr = capNormal(pm, (t0 + t1) / 2);
      const lift = 0.05 + hash01(seed + 7) * 0.014;
      const base = [capPoint(pa, tb), capPoint(pb, tb), capPoint(pb, t1), capPoint(pa, t1)];
      if (Math.max(base[0].z, base[1].z, base[2].z) > CAP.front - 0.01) continue;
      const o = base.map((q, k) => q.clone().addScaledVector(nr, k < 2 ? lift : 0.012));
      const c = shade([0xb08a60, 0xa67c52, 0xc09a70, 0x9a7450, 0xb8a080][Math.floor(hash01(seed + 11) * 5)], seed, 0.13);
      const uv = [hash01(seed) * 4, hash01(seed + 2) * 4];
      b.quad(m.wood, o[0], o[1], o[2], o[3], c, 0.6, uv, [1.02, 0.62]);
      b.quad(m.wood, base[0], base[1], o[1], o[0], c, 0.6, uv, [0.55, 0.75]);
      b.quad(m.wood, base[1], base[2], o[2], o[1], c, 0.6, uv, [0.6, 0.6]);
      b.quad(m.wood, base[3], base[0], o[0], o[3], c, 0.6, uv, [0.6, 0.6]);
    }
  }
  // Firstbalken und Knäufe
  const r0 = capPoint(Math.PI, 1), r1 = capPoint(0, 1);
  b.beam(m.wood, r0.clone().add(v3(0, 0.03, -0.1)), r1.clone().add(v3(0, 0.03, 0.75)), 0.2, 0.14, shade(OAK, 5));

  // Vordergiebel: Umriss aus dem Schnitt der Haube mit der Ebene z = front
  const outline: V[] = [];
  let tMax = 0;
  for (let i = 0; i <= 60; i++) if (CAP.b * capSz(i / 60) >= CAP.front) tMax = i / 60;
  const tEnd = (() => { let a = tMax, c = Math.min(1, tMax + 1 / 60); for (let i = 0; i < 20; i++) { const k = (a + c) / 2; if (CAP.b * capSz(k) >= CAP.front) a = k; else c = k; } return a; })();
  for (let i = 0; i <= 14; i++) {
    const t = tEnd * Math.sin(((i / 14) * Math.PI) / 2), cos = Math.min(1, CAP.front / (CAP.b * capSz(t)));
    outline.push(v3(CAP.a * capSx(t) * Math.sqrt(1 - cos * cos), CAP_Y + CAP.h * t + 0.1 * t, CAP.front));
  }
  const topY = outline[14].y, widthAt = (y: number) => {
    for (let i = 1; i < outline.length; i++) if (outline[i].y >= y) return lerp(outline[i - 1].x, outline[i].x, (y - outline[i - 1].y) / Math.max(1e-6, outline[i].y - outline[i - 1].y));
    return 0;
  };
  const nB = 9;
  for (let i = 0; i < nB; i++) {
    const y0 = lerp(CAP_Y, topY, i / nB), y1 = lerp(CAP_Y, topY, (i + 1) / nB) - 0.008, z = CAP.front + 0.02;
    const a = widthAt(y0), c = widthAt(y1), col = shade(GREEN, 40 + i, 0.09), lap = 0.022;
    b.quad(m.wood, v3(-a, y0, z + lap), v3(a, y0, z + lap), v3(c, y1, z), v3(-c, y1, z), col, 0.9, [i * 0.3, 0]);
    b.quad(m.wood, v3(-a, y0, z - 0.01), v3(a, y0, z - 0.01), v3(a, y0, z + lap), v3(-a, y0, z + lap), col, 0.9, [0, 0], [0.5, 0.5]);
  }
  const white = new THREE.Color(WHITE);
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) {
    const p = outline[i].clone(), q = outline[i + 1].clone();
    p.x *= s; q.x *= s; p.z = q.z = CAP.front + 0.05;
    const out = v3((p.x + q.x) / 2, (p.y + q.y) / 2 - CAP_Y - 0.4, 0).normalize();
    b.beam(m.wood, p.lerp(q, -0.06), q.clone().lerp(p, -0.06), 0.16, 0.15, white, { up: out, ends: i === 0, bevel: 0.06 });
  }
  b.block(m.wood, 0, CAP_Y + 0.02, CAP.front + 0.05, 2 * outline[0].x + 0.3, 0.2, 0.2, white, 'x', 0.08);

  // „Bart“: bemaltes Zierbrett unter der Flügelwelle
  const beardY = (x: number, top: boolean) => (top ? 0.36 + 0.10 * Math.cos(x * 1.9) : -0.06 - 0.09 * Math.abs(Math.cos(x * 4.2)));
  const bz = CAP.front + 0.17, W = 1.02;
  const strip = (inset: number, z: number, c: THREE.Color) => b.grid(m.wood, range(-W + inset, W - inset, b.far ? 8 : 32), [0, 1], (x, t) => ({
    p: v3(x, CAP_Y + 0.16 + (t ? beardY(x, true) - inset : beardY(x, false) + inset), z), uv: [x, t * 0.4], c,
  }));
  strip(0, bz, white);
  strip(0.045, bz + 0.008, new THREE.Color(RED));
  for (let i = -2; i <= 2; i++) b.blob(m.wood, v3(i * 0.37, CAP_Y + 0.31, bz + 0.012), 0.06, 0.06, 0.02, new THREE.Color(i % 2 ? WHITE : GOLD), 3, 1, 0, 10, 4);

  // Wetterfahne am hinteren First
  const wv = r0.clone().add(v3(0, 0.1, 0.12)), iron = new THREE.Color(0xa09a90), gold = new THREE.Color(GOLD);
  b.beam(m.iron, wv, wv.clone().add(v3(0, 0.95, 0)), 0.03, 0.03, iron, { bevel: 0.25 });
  b.blob(m.wood, wv.clone().add(v3(0, 0.34, 0)), 0.075, 0.075, 0.075, gold, 1, 1, 0, 10, 6);
  b.beam(m.wood, wv.clone().add(v3(0, 0.8, 0.3)), wv.clone().add(v3(0, 0.8, -0.18)), 0.025, 0.03, gold, { bevel: 0 });
  b.beam(m.wood, wv.clone().add(v3(0, 0.8, -0.1)), wv.clone().add(v3(0, 0.8, -0.48)), 0.02, 0.09, gold, { h1: 0.32, bevel: 0 });
  b.beam(m.wood, wv.clone().add(v3(0, 0.8, 0.26)), wv.clone().add(v3(0, 0.8, 0.44)), 0.025, 0.14, gold, { h1: 0.005, bevel: 0 });

  // Steert: Querbalken, Streben und Schwanzbalken bis zur Galerie, mit Haspelrad
  const oak = (s: number) => shade(OAK, s, 0.1), end = v3(0, DECK + 0.55, -3.66);
  b.beam(m.wood, v3(-2.95, CAP_Y + 0.3, 0.42), v3(2.95, CAP_Y + 0.3, 0.42), 0.2, 0.22, oak(1));
  b.beam(m.wood, v3(-1.95, CAP_Y + 0.38, -1.7), v3(1.95, CAP_Y + 0.38, -1.7), 0.18, 0.2, oak(2));
  b.beam(m.wood, v3(0, CAP_Y + 0.6, -2.2), end, 0.2, 0.2, oak(3), { up: v3(0, 0, 1) });
  for (const s of [-1, 1]) {
    b.beam(m.wood, v3(s * 2.85, CAP_Y + 0.26, 0.42), v3(s * 0.12, DECK + 1.55, -3.5), 0.13, 0.13, oak(5 + s));
    b.beam(m.wood, v3(s * 1.85, CAP_Y + 0.34, -1.7), v3(s * 0.1, DECK + 2.7, -3.27), 0.12, 0.12, oak(8 + s));
    b.beam(m.wood, v3(s * 0.1, DECK + 1.0, -3.6), v3(s * 0.34, DECK + 1.0, -3.6), 0.07, 0.07, oak(11));
  }
  wheel(b, m, v3(0.36, DECK + 1.0, -3.6), 0.52, 8, Math.PI / 2);
  b.beam(m.wood, v3(0, DECK + 0.62, -3.66), v3(1.45, DECK + 0.05, -3.55), 0.03, 0.03, new THREE.Color(0xc8b080), { bevel: 0.25 });
  b.beam(m.wood, v3(0, DECK + 0.62, -3.66), v3(-1.45, DECK + 0.05, -3.55), 0.03, 0.03, new THREE.Color(0xc8b080), { bevel: 0.25 });
}

// ── Flügel ──────────────────────────────────────────

/** Verwindung des Flügels: innen steil, an der Spitze fast flach. */
const weather = (r: number) => lerp(0.40, 0.05, smoothstep(r, 0.6, SAIL_R));
/** Punkt am Flügel: r entlang der Rute, s quer (+ = Hinterkante mit Gitter), o = Abstand nach vorn. */
function sailPoint(r: number, s: number, o: number): V {
  const w = weather(r);
  return v3(Math.cos(w) * s + Math.sin(w) * o, r, -Math.sin(w) * s + Math.cos(w) * o);
}
const sailNormal = (r: number) => v3(Math.sin(weather(r)), 0, Math.cos(weather(r)));

function buildSail(b: PartBin, m: PartMaterials, reefed: boolean, seed: number) {
  const BARS = b.far ? 13 : 25, R0 = 1.12, R1 = SAIL_R - 0.1, WIDE = 1.12, LEAD = -0.36, barR = (k: number) => lerp(R0, R1, k / (BARS - 1));
  // Rute (tragender Balken) mit weißer Spitze
  b.beam(m.wood, v3(0, 0, 0), v3(0, SAIL_R - 0.5, 0), 0.25, 0.27, shade(OAK, seed, 0.05), { up: v3(0, 0, 1), w1: 0.15, h1: 0.15 });
  b.beam(m.wood, v3(0, SAIL_R - 0.52, 0), v3(0, SAIL_R, 0), 0.153, 0.153, new THREE.Color(WHITE), { up: v3(0, 0, 1), w1: 0.13, h1: 0.13 });
  // Sprossen quer, Latten längs
  for (let k = 0; k < BARS; k++) {
    const r = barR(k);
    b.beam(m.wood, sailPoint(r, LEAD, 0), sailPoint(r, WIDE + 0.03, 0), 0.05, 0.042, shade(OAK_LIGHT, seed + k, 0.12), { up: sailNormal(r), bevel: 0 });
  }
  for (const s of [0.42, 0.78, WIDE]) for (let k = 0; k < BARS - 1; k += b.far ? 6 : 3) {
    const k1 = Math.min(BARS - 1, k + (b.far ? 6 : 3));
    b.beam(m.wood, sailPoint(barR(k), s, -0.036), sailPoint(barR(k1), s, -0.036), 0.05, 0.03, shade(OAK_LIGHT, seed + s * 10 + k, 0.08), { up: sailNormal(barR(k)), bevel: 0, ends: false });
  }
  // Windbretter an der Vorderkante
  for (let k = 1; k < BARS - 1; k += 4) {
    const k1 = Math.min(BARS - 1, k + 4), c = shade(WHITE, seed + k, 0.05), z = 0.035;
    b.grid(m.wood, [LEAD, -0.1], range(barR(k) + 0.012, barR(k1) - 0.012, 3), (s, r) => ({ p: sailPoint(r, s, z), uv: [s, r], c }));
    b.grid(m.wood, [LEAD, -0.1], range(barR(k) + 0.012, barR(k1) - 0.012, 3), (s, r) => ({ p: sailPoint(r, s, z - 0.022), uv: [s, r], c, s: 0.8 }), { flip: true });
    b.beam(m.wood, sailPoint(barR(k), LEAD, z - 0.01), sailPoint(barR(k1), LEAD, z - 0.01), 0.022, 0.03, c, { up: sailNormal(barR(k)), bevel: 0, ends: false });
  }
  // Segeltuch: liegt vorn auf den Sprossen, sackt dazwischen leicht durch; gerefft gibt es außen das Gitter frei
  const C0 = barR(0) + 0.06, C1 = barR(BARS - 1) - 0.12, S0 = 0.1;
  const edge = (r: number) => (reefed ? lerp(WIDE, S0 + 0.16, smoothstep(r, 2.5, C1)) : WIDE - 0.02);
  const cream = new THREE.Color(0xfff0d0).multiplyScalar(1.14);
  const clothAt = (q: number, r: number) => {
    const kf = ((r - R0) / (R1 - R0)) * (BARS - 1), between = Math.abs(Math.sin(kf * Math.PI));
    const tie = Math.abs(Math.sin((kf / 3) * Math.PI)); // alle drei Sprossen festgezurrt → Bogen an der Außenkante
    const s = lerp(S0, edge(r) - (1 - q < 0.01 ? 0.045 * tie : 0), q);
    const wave = Math.sin(r * 2.3 + q * 4 + seed) * 0.012 * (1 - Math.abs(q - 0.5));
    const gather = Math.sin(q * 26) * 0.022 * (1 - smoothstep(r, C0, C0 + 0.8));
    return { p: sailPoint(r, s, 0.052 - 0.022 * between * Math.sin(q * Math.PI) + wave + gather), between, s };
  };
  b.grid(m.cloth, range(0, 1, b.far ? 2 : 7), range(C0, C1, b.far ? 10 : 49), (q, r) => {
    const h = clothAt(q, r);
    return { p: h.p, uv: [h.s / 1.0, r / 1.0], c: cream, s: 0.90 + 0.10 * h.between - 0.10 * (1 - smoothstep(r, C0, C0 + 0.5)) };
  });
  // Säumtau und Zurrings
  const rope = new THREE.Color(0xc9ab74), rs = range(C0, C1, 24);
  for (let i = 0; i < 24; i++) b.beam(m.wood, clothAt(1, rs[i]).p, clothAt(1, rs[i + 1]).p, 0.026, 0.026, rope, { bevel: 0.25, ends: false });
  for (let i = 0; i < 10; i++) b.beam(m.wood, clothAt(i / 10, C1).p, clothAt((i + 1) / 10, C1).p, 0.024, 0.024, rope, { bevel: 0.25, ends: false });
  for (let k = 0; k < BARS; k += 3) {
    const r = clamp(barR(k), C0, C1), p = clothAt(1, r).p;
    b.beam(m.wood, p, sailPoint(barR(k), Math.min(WIDE + 0.02, edge(r) + 0.06), -0.03), 0.02, 0.02, rope, { bevel: 0, ends: false });
  }
  if (reefed) {
    // Zusammengedrehter Rest des Tuchs entlang der schrägen Kante
    const ks = range(2.9, C1, b.far ? 5 : 26), us = range(0, TAU, b.far ? 4 : 7);
    b.grid(m.cloth, us, ks, (a, r) => {
      const c = sailPoint(r, edge(r) - 0.01, 0.075), rad = (0.055 + 0.02 * Math.sin(r * 9 + a * 2)) * smoothstep(r, 2.85, 3.3);
      return { p: c.add(v3(Math.cos(a) * rad, 0, Math.sin(a) * rad)), uv: [a * 0.06 + r * 0.5, r], c: cream, s: 0.86 + 0.14 * Math.sin(a) };
    }, { flip: true });
    for (let r = 3.2; r < C1; r += 0.55) b.beam(m.wood, sailPoint(r, edge(r) - 0.085, 0.09), sailPoint(r, edge(r) + 0.075, 0.09), 0.03, 0.15, rope, { up: v3(0, 0, 1), bevel: 0.25 });
  }
}

function buildSails(m: PartMaterials, far: boolean): THREE.Group {
  const b = new PartBin(far);
  for (let i = 0; i < 4; i++) b.within(frame(v3(0, 0, i % 2 ? 0.3 : 0.02), 0, 0, (i * Math.PI) / 2), () => buildSail(b, m, i % 2 === 1, 40 + i * 31));
  // Flügelwelle, rot gestrichener Wellenkopf mit Eisenbändern und goldener Kappe
  const iron = new THREE.Color(0xb0a89e);
  b.beam(m.wood, v3(0, 0, -1.4), v3(0, 0, -0.2), 0.4, 0.4, shade(OAK_DARK, 4), { bevel: 0.29 });
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => {
    b.lathe(m.wood, [[0.2, -0.26], [0.27, -0.24], [0.285, -0.1], [0.285, 0.42], [0.27, 0.5], [0.22, 0.56], [0.2, 0.57], [0.001, 0.57]], 24, () => new THREE.Color(RED));
    for (const z of [-0.17, 0.16, 0.45]) b.lathe(m.iron, [[0.27, z - 0.035], [0.3, z - 0.03], [0.3, z + 0.03], [0.27, z + 0.035]], 24, () => iron);
  });
  b.blob(m.wood, v3(0, 0, 0.56), 0.15, 0.15, 0.08, new THREE.Color(GOLD), 2, 1, 0, 14, 6);
  for (const [z, w] of [[0.02, 0.36], [0.3, 0.36]] as const) for (const s of [-1, 1]) {
    // Keile neben den Ruten
    if (z < 0.1) b.block(m.wood, 0, s * 0.3, z, w, 0.09, 0.3, shade(OAK_DARK, s), 'x');
    else b.block(m.wood, s * 0.3, 0, z, 0.09, w, 0.3, shade(OAK_DARK, s), 'y');
  }
  return b.build();
}

// ── Anbau ───────────────────────────────────────────
const ANNEX = { x0: -5.95, x1: -2.2, z: -0.3, d: 1.36, eave: 1.78, ridge: 2.78 };

/** Ebene Backsteinwand in der XY-Ebene (Außenseite +Z) mit echten Öffnungen. */
function brickWall(b: PartBin, m: PartMaterials, w: number, h: number, holes: Array<Opening & { x: number }>, uvX: number, seed: number) {
  const xs = withEdges(range(-w / 2, w / 2, Math.max(2, Math.round(w / 0.45))), b.far ? [] : holes.flatMap((o) => [o.x - o.w / 2, o.x + o.w / 2]));
  const ys = withEdges(range(0, h, b.far ? 3 : 5), b.far ? [] : holes.flatMap((o) => [o.y, o.y + o.h]));
  b.grid(m.brick, xs, ys, (x, y) => ({
    p: v3(x, y, 0), uv: [(x + uvX) / BRICK_TILE, y / BRICK_TILE], c: new THREE.Color(0xffffff),
    s: (0.86 + 0.26 * soft(x * 1.4 + seed * 9 + 20, y * 1.5, 73)) * (0.78 + 0.22 * smoothstep(y, 0, 0.7)) * (1 - 0.22 * smoothstep(y, h - 0.4, h)),
  }), { skip: (x, y) => !b.far && holes.some((o) => Math.abs(x - o.x) < o.w / 2 && y > o.y && y < o.y + o.h) });
  holes.forEach((o, i) => b.within(frame(v3(o.x, o.y, 0)), () => opening(b, m, o, seed * 50 + i * 13)));
}

function buildAnnex(b: PartBin, m: PartMaterials) {
  const { x0, x1, z, d, eave, ridge } = ANNEX, L = x1 - x0, cx = (x0 + x1) / 2, full = new THREE.Color(0xffffff);
  b.within(frame(v3(cx, 0, z + d)), () => brickWall(b, m, L, eave, [
    { a: 0, x: 0.55, y: 0.12, w: 0.8, h: 1.36, kind: 'door' }, { a: 0, x: -0.95, y: 0.66, w: 0.54, h: 0.76, kind: 'window' },
  ], 0, 1));
  b.within(frame(v3(cx, 0, z - d), Math.PI), () => brickWall(b, m, L, eave, [{ a: 0, x: 0.8, y: 0.66, w: 0.54, h: 0.76, kind: 'window' }], 1, 2));
  b.within(frame(v3(x0, 0, z), -Math.PI / 2), () => {
    brickWall(b, m, 2 * d, eave, [{ a: 0, x: 0, y: 0.62, w: 0.6, h: 0.84, kind: 'window' }], 0.5, 3);
    // Giebeldreieck
    const n = v3(0, 0, 1);
    for (const p of [v3(-d, eave, 0), v3(d, eave, 0), v3(0, ridge + 0.02, 0)]) b.vertex(m.brick, p, n, (p.x + 0.5) / BRICK_TILE, p.y / BRICK_TILE, full, 0.9);
    // Ochsenauge im Giebel
    b.within(frame(v3(0, eave + 0.4, 0.01)), () => {
      for (let i = 0; i < 14; i++) b.within(frame(v3(0, 0, 0), 0, 0, (i / 14) * TAU), () => b.block(m.stone, 0, 0.2, 0, 0.09, 0.12, 0.07, pick(BRICK_TONES, 40 + i), 'y', 0.05));
      b.blob(m.glass, v3(0, 0, 0), 0.15, 0.15, 0.012, full, 1, 1, 0, 14, 2);
      b.block(m.wood, 0, 0, 0.012, 0.3, 0.03, 0.02, new THREE.Color(WHITE), 'x', 0);
      b.block(m.wood, 0, 0, 0.012, 0.03, 0.3, 0.02, new THREE.Color(WHITE), 'y', 0);
    });
  });
  // Ecksteine und Feldsteinsockel
  for (const sz of [-1, 1]) for (let i = 0; i < 6; i++) {
    const long = i % 2 === 0;
    b.block(m.stone, x0 + (long ? 0.13 : 0.075), 0.2 + i * 0.285, z + sz * (d - (long ? 0.075 : 0.13)), long ? 0.32 : 0.2, 0.26, long ? 0.2 : 0.32, shade(SANDSTONE, i * 3 + sz, 0.08), 'y', 0.05);
  }
  const stones = (p: V, q: V, seed: number) => {
    const n = Math.round(p.distanceTo(q) / 0.34), ry = Math.atan2(-(q.z - p.z), q.x - p.x);
    for (let i = 0; i < n; i++) {
      const c = p.clone().lerp(q, (i + 0.5) / n);
      if (seed === 1 && Math.abs(c.x - (cx + 0.55)) < 0.5) continue;
      b.within(frame(c, ry), () => b.blob(m.stone, v3(0, 0.07, 0), 0.19 + hash01(i + seed * 9) * 0.03, 0.12, 0.13, shade([0xb9ae9c, 0xc8b898, 0xa8a49c][Math.floor(hash01(i * 5 + seed) * 3)], i, 0.12), i + seed * 40, 0.65, 0.07));
    }
  };
  stones(v3(x0, 0, z + d + 0.02), v3(x1 - 0.2, 0, z + d + 0.02), 1);
  stones(v3(x0, 0, z - d - 0.02), v3(x1 - 0.2, 0, z - d - 0.02), 2);
  stones(v3(x0 - 0.02, 0, z - d), v3(x0 - 0.02, 0, z + d), 3);
  b.block(m.stone, cx + 0.55, 0.055, z + d + 0.24, 1.2, 0.12, 0.42, shade(SANDSTONE, 6), 'x', 0.06);

  // Dach: einzelne S-förmige Pfannen
  const over = 0.2, rise = ridge - eave, slope = Math.atan2(rise, d), run = Math.hypot(d, rise) + over, rows = 7, tw = 0.215;
  const rx0 = x0 - 0.2, rx1 = x1 + 0.35, cols = Math.round((rx1 - rx0) / tw), W = (rx1 - rx0) / cols, E = run / rows;
  for (const s of [-1, 1]) {
    // lokales System: +X entlang der Traufe, +Y dachaufwärts, +Z nach außen
    const base = new THREE.Matrix4().makeBasis(v3(s, 0, 0), v3(0, Math.sin(slope), -s * Math.cos(slope)), v3(0, Math.cos(slope), s * Math.sin(slope)));
    base.setPosition(v3((rx0 + rx1) / 2, eave - over * Math.sin(slope) + 0.05, z + s * (d + over * Math.cos(slope))));
    b.within(base, () => {
      const hw = (rx1 - rx0) / 2;
      b.quad(m.wood, v3(-hw, 0, -0.03), v3(hw, 0, -0.03), v3(hw, run, -0.03), v3(-hw, run, -0.03), shade(OAK_DARK, 2).multiplyScalar(0.6));
      b.quad(m.wood, v3(hw, 0, -0.05), v3(-hw, 0, -0.05), v3(-hw, run, -0.05), v3(hw, run, -0.05), shade(OAK, 2), 0.9, [0, 0], [0.8, 0.6]);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const seed = j * 57 + i + (s > 0 ? 0 : 900), c = pick(TILE_TONES, seed), off = (hash01(seed + 2) - 0.5) * 0.012;
        if (hash01(seed + 8) > 0.93) c.lerp(new THREE.Color(0x9a9a62), 0.45);
        const X = -hw + i * W, y0 = j * E + off, y1 = Math.min(run, (j + 1) * E + 0.05);
        const wave = (q: number) => 0.012 + 0.036 * Math.pow(Math.sin(q * Math.PI * 0.98 + 0.15), 2) - 0.018 * Math.sin(q * TAU);
        const qs = b.far ? [0, 0.45, 1] : [0, 0.18, 0.4, 0.62, 0.82, 1.06];
        b.grid(m.stone, qs, [0, 1], (q, t) => ({ p: v3(X + q * W, t ? y1 : y0, wave(q) + (t ? 0.004 : 0.034)), uv: [q * W * 2 + seed, t * E * 2], c, s: (t ? 0.6 : 1.0) * (q > 1 ? 0.75 : 1) }));
        if (!b.far) b.grid(m.stone, qs, [0, 1], (q, t) => ({ p: v3(X + q * W, y0, wave(q) + (t ? 0.034 : 0.008)), uv: [q * W * 2, t * 0.05], c, s: 0.6 }));
      }
    });
  }
  const rn = 13;
  for (let i = 0; i < rn; i++) {
    const a = lerp(rx0, rx1, i / rn), c = lerp(rx0, rx1, (i + 1) / rn) + 0.03, col = pick(TILE_TONES, i + 300);
    b.grid(m.stone, range(-0.3, Math.PI + 0.3, b.far ? 3 : 7), [0, 1], (q, t) => {
      const r = t ? 0.105 : 0.125;
      return { p: v3(t ? c : a, ridge + 0.045 + Math.sin(q) * r, z - Math.cos(q) * r), uv: [q * 0.2, t * 0.3], c: col };
    }, { flip: true });
  }
  // Ortbretter
  for (const s of [-1, 1]) b.beam(m.wood, v3(rx0 + 0.01, eave - over * Math.sin(slope) + 0.0, z + s * (d + over * Math.cos(slope) + 0.02)), v3(rx0 + 0.01, ridge + 0.05, z), 0.045, 0.17, new THREE.Color(WHITE), { bevel: 0.06 });
}

// ── Umgebung ────────────────────────────────────────

function buildYard(b: PartBin, m: PartMaterials) {
  // Festgetretene Erde: ausfransender Rand über Alpha, Trampelpfad zum Tor, dunkler am Mauerfuß
  const rim = (a: number) => 5.35 + 0.65 * Math.sin(a * 2 + 0.6) * 0.5 + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 81) - 0.5) * 1.3;
  const N = b.far ? 48 : 96, soilA = new THREE.Color(0xc2a072), soilB = new THREE.Color(0x9f7e54), soilC = new THREE.Color(0xd6bd92);
  b.grid(m.soil, range(0, TAU, N), range(0.35, 1, b.far ? 10 : 26), (a, t) => {
    const annex = Math.exp(-Math.pow((a - Math.PI * 1.49) / 0.36, 4)), R = lerp(Math.min(6.2, rim(a) + 0.7), 6.5, annex), r = t * R, x = Math.sin(a) * r, z = Math.cos(a) * r;
    const n1 = soft(x * 1.1 + 20, z * 1.1 + 20, 82), n2 = soft(x * 3.2 + 30, z * 3.2 + 30, 83);
    const c = soilA.clone().lerp(soilB, n1 * 0.75).lerp(soilC, smoothstep(n2, 0.55, 0.95) * 0.55);
    const path = Math.exp(-(x * x) / 0.7) * smoothstep(z, 2.5, 4);
    c.lerp(soilC, path * 0.6);
    const foot = smoothstep(r, 2.9, 3.7), under = smoothstep(r, 3.6, 4.6);
    const edge = lerp(rim(a) + path * 0.9, 6.45, annex) - r + (n2 - 0.5) * 1.1 + (n1 - 0.5) * 0.5;
    return { p: v3(x, 0.02 + 0.03 * (1 - t), z), uv: [x / 1.5, z / 1.5], c, s: (0.72 + 0.28 * foot) * (0.88 + 0.12 * under), a: smoothstep(edge, -0.05, 0.6) };
  }, { closed: true, flip: true });
  const free = (x: number, z: number) => Math.hypot(x, z) > 3.25 && !(x < -2 && Math.abs(z - ANNEX.z) < ANNEX.d + 0.25 && x > ANNEX.x0 - 0.3) && !(Math.abs(x) < 1.1 && z > 0 && z < 4);
  // Kiesel
  for (let i = 0; i < (b.far ? 0 : 80); i++) {
    const a = hash01(i * 3 + 1) * TAU, r = 3.2 + Math.sqrt(hash01(i * 3 + 2)) * 2.6, x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (!free(x, z)) continue;
    const s = 0.03 + Math.pow(hash01(i * 3 + 3), 3) * 0.1;
    b.blob(m.stone, v3(x, s * 0.3 + 0.02, z), s * 1.2, s * 0.7, s, shade([0xcabda4, 0xb0a898, 0xd8c8a8][i % 3], i, 0.14), i, 0.9, 0.12, 6, 3);
  }
  // Gras und Blumen am Rand und am Mauerfuß
  for (let i = 0; i < 170; i += b.far ? 2 : 1) {
    const a = hash01(i * 5 + 700) * TAU, onWall = i % 5 === 0, r = onWall ? 3.3 + hash01(i) * 0.16 : rim(a) - 0.35 + hash01(i * 5 + 701) * 0.8;
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (!free(x, z) || r > 6.15 || Math.abs(x) < 0.9 && z > 0) continue;
    const f = hash01(i * 5 + 702);
    tuft(b, m, x, z, 0.2 + hash01(i * 5 + 703) * 0.2, i * 11, f > 0.9 ? 0xd8402c : f > 0.8 ? 0xf6f0e0 : f > 0.72 ? 0x7a7ae0 : undefined);
  }
  // Blumenbeet mit Stockrosen rechts vom Tor
  for (let i = 0; i < 9; i++) {
    const a = 1.22 + i * 0.075, p = pol(a, 3.3 + (i % 2) * 0.16, 0), h = 0.8 + hash01(i + 50) * 0.75, tone = [0xe0587a, 0xf2e6e0, 0xc83a48, 0xf0a0a8][i % 4];
    tuft(b, m, p.x, p.z, 0.42, 900 + i * 9);
    const lean = v3((hash01(i) - 0.5) * 0.2, h, (hash01(i + 4) - 0.5) * 0.2);
    b.beam(m.plant, p, p.clone().add(lean), 0.022, 0.022, new THREE.Color(0x6d9440), { bevel: 0, w1: 0.012, h1: 0.012 });
    for (let k = 0; k < 7; k += b.far ? 2 : 1) {
      const q = p.clone().add(lean.clone().multiplyScalar(0.38 + k * 0.095)), s = (b.far ? 0.085 : 0.062) - k * 0.005, d = k * 2.2;
      b.blob(m.plant, q.add(v3(Math.sin(d) * 0.05, 0, Math.cos(d) * 0.05)), s, s * 0.7, s, shade(tone, i * 9 + k, 0.1), i + k, 1, 0.16, 6, 2);
    }
  }

  handcart(b, m, v3(3.15, 0.03, 3.75), -0.62);
  millstone(b, m, frame(v3(-1.55, 0.03, 3.05), -0.47).multiply(frame(v3(0, 0.66, 0.06), 0, Math.PI / 2 - 0.27)), 0.66, 5);
  millstone(b, m, frame(v3(-2.75, 0.03, 3.5), 0.4), 0.6, 8);
  sack(b, m, v3(-2.62, 0.2, 3.42), 0.56, 91);
  sack(b, m, v3(1.42, 0.03, 3.22), 0.68, 92);
  sack(b, m, v3(1.8, 0.03, 3.0), 0.62, 93);
  sack(b, m, v3(1.72, 0.03, 3.48), 0.58, 94);
  barrel(b, m, v3(-5.3, 0.02, 1.5), 0.86, 1.3);
  barrel(b, m, v3(-4.68, 0.02, 1.62), 0.74, 2.1);

  // Lattenzaun hinten rechts
  const fence = range(1.75, 3.05, 7);
  fence.forEach((a, i) => {
    const p = pol(a, 5.55, 0), lean = v3((hash01(i + 31) - 0.5) * 0.08, 0, (hash01(i + 32) - 0.5) * 0.08);
    b.beam(m.wood, p, p.clone().add(v3(0, 0.98, 0)).add(lean), 0.11, 0.11, shade(OAK, 600 + i, 0.14), { bevel: 0.2, w1: 0.09, h1: 0.09 });
    if (i === fence.length - 1) return;
    const q = pol(fence[i + 1], 5.55, 0);
    for (const y of [0.38, 0.74]) b.beam(m.wood, p.clone().setY(y + hash01(i + y) * 0.05).lerp(q, -0.06), q.clone().setY(y + hash01(i + y + 3) * 0.05).lerp(p, -0.06), 0.045, 0.1, shade(OAK_LIGHT, 620 + i + y * 9, 0.14), { bevel: 0.15 });
  });
}

/** Eine Fassung der Mühle: statischer Teil plus Flügelkreuz (Gruppe `fluegel`). */
export function windmuehleModel(kit: BauKit, far = false): THREE.Group {
  const m = partMaterials(kit), b = new PartBin(far);
  buildYard(b, m);
  buildTower(b, m);
  buildGallery(b, m);
  buildCap(b, m);
  buildAnnex(b, m);
  const g = b.build([m.soil]);
  const mount = new THREE.Group();
  mount.position.set(0, HUB.y, HUB.z);
  mount.rotation.x = -HUB.tilt;
  const sails = buildSails(m, far);
  sails.name = 'fluegel';
  mount.add(sails);
  g.add(mount);
  return g;
}

/** Windmühle fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. */
export function buildWindmuehle(kit: BauKit, _daylight: DaylightState, anims: Anim[]): THREE.Group {
  const model = new DetailModel(kit, 'windmuehle', (far) => windmuehleModel(kit, far), 75);
  live(model);
  const g = new THREE.Group();
  g.add(model);
  // Von vorn gesehen gegen den Uhrzeigersinn, mit leichten Böen (Start gerade, damit der Grundriss fest bleibt)
  let turn = 0;
  anims.push((t, dt) => {
    turn = (turn + dt * (0.42 + 0.1 * Math.sin(t * 0.35) + 0.04 * Math.sin(t * 1.3))) % TAU;
    for (const s of model.parts('fluegel')) s.rotation.z = turn;
  });
  return g;
}
