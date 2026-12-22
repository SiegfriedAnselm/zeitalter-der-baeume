// Bibliothek (Epoche 3, k_library): bronzezeitliches Tontafel-Archiv nach minoisch-vorderasiatischem Vorbild.
// Flache Lehmdächer auf verschiedenen Höhen, rote Säulen (oben dicker als unten), bemalte Friese und offene Tafelregale
// in der Vorhalle – bewusst kein Giebel und kein Marmor, damit sie sich vom Tempel der Epoche 4 abhebt. Vorderseite: +Z.
// - Türen, Fenster und Nischen sind echte Öffnungen, dahinter liegen Regale (First-Person-tauglich)
// - Tontafeln, Quader, Dachziegel und Balken sind einzelne Teile mit eigener Farbe
// - Farben kommen aus Vertex-Farben auf wenigen Materialien → wenige Zeichenaufrufe
// - Alle Texturen (Putz, Lehmziegel, Fresko, Keilschrift …) entstehen beim Laden im Code (0 KB Download)
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import {
  barePatch, basket, beamEnds, BLACK, BLUE, brazier, BRONZE, bronzeMaterials, clayRoof, column, CREAM, dryingMat, entablature, flowerPot, FULL, GOLD, horns, jar, latticeWindow, LIMESTONE, OCHRE, oliveTree, onSide, PLINTH, orthostats, parapet, PLASTER, plasterWall, RED, shelf, STONE_TONES, tablet, tileRoof, tuft, waveFlag, WOOD, WOOD_DARK, WOOD_LIGHT, type Body, type BronzeMaterials, type Hole, type Side,
} from './bronze';
import { DetailModel } from './detail';
import { BauKit, hash01 } from './kit';
import { frame, PartBin, pick, pol, range, shade, soft, TAU, v3 } from './teile';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Maße (Meter) ────────────────────────────────────
const BASE = PLINTH; // Oberkante Sockel
const HALL = { x0: -2.6, x1: 2.6, z0: -3.3, z1: 0.75, top: 5.75 };
const LEFT = { x0: -4.6, x1: -2.6, z0: -3.3, z1: 2.95, top: 3.55 };
const RIGHT = { x0: 2.6, x1: 4.6, z0: -3.3, z1: 2.95, top: 4.85 };
const TERRACE = 3.98; // Dachterrasse über der Vorhalle
const EAVE = 3.3; // Unterkante Gebälk

// ── Gebäude ─────────────────────────────────────────

function buildPodium(b: PartBin, m: BronzeMaterials) {
  const o: Body = { x0: LEFT.x0 - 0.16, x1: RIGHT.x1 + 0.16, z0: LEFT.z0 - 0.16, z1: LEFT.z1 + 0.22, top: BASE };
  for (const s of ['front', 'back', 'left', 'right'] as Side[]) onSide(b, o, s, (w) => {
    for (let row = 0; row < 2; row++) {
      const n = Math.round(w / (b.far ? 1.6 : 0.78)), sh = row * 0.5;
      for (let i = -1; i < n + 1; i++) {
        const a = Math.max(-w / 2, -w / 2 + ((i + sh) * w) / n), c = Math.min(w / 2, -w / 2 + ((i + 1 + sh) * w) / n);
        if (c - a < 0.1) continue;
        b.block(m.stone, (a + c) / 2, 0.125 + row * 0.25, -0.1 + (row ? 0 : 0.035), c - a - 0.012, 0.243, 0.24, pick(STONE_TONES, i * 5 + row * 40 + w), 'x', 0.1);
      }
    }
  }, 0);
  // Bodenplatten der Vorhalle
  const nx = b.far ? 5 : 9, nz = b.far ? 2 : 4, X = 2.62, z0 = HALL.z1 - 0.05, z1 = o.z1 - 0.12;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    b.block(m.stone, lerp(-X, X, (i + 0.5) / nx), BASE - 0.05, lerp(z0, z1, (j + 0.5) / nz), (2 * X) / nx - 0.012, 0.11 + hash01(i * 9 + j) * 0.006, (z1 - z0) / nz - 0.012, (i + j) % 2 ? shade(0xe8d9ba, i * 7 + j, 0.05) : shade(0xd29a72, i * 7 + j, 0.07), 'x', 0.06);
  }
  // Freitreppe mit Wangen
  const steps = 3, W = 3.1;
  for (let k = 0; k < steps; k++) {
    const h = BASE * (1 - (k + 1) / (steps + 1)), z = o.z1 + k * 0.3;
    for (let i = 0; i < 4; i++) b.block(m.stone, (i - 1.5) * (W / 4), h / 2, z + 0.16, W / 4 - 0.01, h, 0.34, pick(STONE_TONES, k * 9 + i + 70), 'x', 0.06);
  }
  for (const s of [-1, 1]) {
    b.block(m.stone, s * (W / 2 + 0.2), 0.29, o.z1 + 0.5, 0.36, 0.58, 1.0, shade(LIMESTONE, s + 9, 0.04), 'z', 0.06);
    b.block(m.stone, s * (W / 2 + 0.2), 0.6, o.z1 + 0.5, 0.44, 0.08, 1.08, shade(0xf0e4cc, s + 4, 0.04), 'z', 0.1);
  }
}

function buildHall(b: PartBin, m: BronzeMaterials) {
  const H = HALL.top + 0.4 - BASE, door: Hole = { x: 0, y: 0, w: 1.2, h: 2.15, depth: 0.42 };
  const clere: Hole[] = [-1.55, 0, 1.55].map((x) => ({ x, y: 4.62 - BASE, w: 0.95, h: 0.62 }));
  onSide(b, HALL, 'front', (w) => {
    plasterWall(b, m, w, H, [door, ...clere], 1);
    clere.forEach((o, i) => latticeWindow(b, m, o, 20 + i, RED));
    orthostats(b, m, w - 0.1, 0.3, 11, [[-0.78, 0.78]]);
    beamEnds(b, m, w, HALL.top - BASE - 0.02, 31);
    // Türrahmen: rot-blau bemalte Pfosten, mächtiger Sturz mit goldener Scheibe
    for (const s of [-1, 1]) {
      b.block(m.wood, s * 0.69, 1.09, 0.03, 0.2, 2.18, 0.14, shade(RED, s, 0.03), 'y', 0.06);
      b.block(m.wood, s * 0.69, 1.09, 0.105, 0.07, 2.05, 0.02, new THREE.Color(OCHRE), 'y', 0.1);
    }
    b.block(m.wood, 0, 2.3, 0.04, 1.86, 0.26, 0.2, shade(RED, 7, 0.03), 'x', 0.06);
    b.block(m.wood, 0, 2.46, 0.05, 1.98, 0.07, 0.26, new THREE.Color(BLUE), 'x', 0.06);
    b.within(frame(v3(0, 2.3, 0.14), 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.12, 0], [0.12, 0.02], [0.1, 0.03], [0.05, 0.025], [0.045, 0.05], [0.001, 0.055]], 20, () => new THREE.Color(GOLD)));
    for (const s of [-1, 1]) for (const x of [0.36, 0.6]) b.within(frame(v3(s * x, 2.3, 0.14)), () => b.blob(m.wood, v3(0, 0, 0), 0.045, 0.06, 0.02, new THREE.Color(CREAM), 3, 1, 0, 8, 4));
    // Offene Türflügel mit Bronzebändern
    for (const s of [-1, 1]) b.within(frame(v3(s * 0.58, 0.02, -0.36), s * 1.28 + (s < 0 ? 0.0 : 0)), () => {
      for (let i = 0; i < 4; i++) b.block(m.wood, -s * (0.075 + i * 0.14), 1.05, 0, 0.135, 2.08, 0.055, shade(0x9c5a34, i + s * 9, 0.1), 'y', 0.08);
      for (const y of [0.3, 1.05, 1.8]) {
        for (const z of [-1, 1]) b.block(m.bronze, -s * 0.28, y, z * 0.032, 0.54, 0.075, 0.012, new THREE.Color(BRONZE), 'x', 0);
      }
    });
    // Regale beiderseits der Tür
    for (const s of [-1, 1]) b.within(frame(v3(s * 1.72, 0.02, 0.12)), () => shelf(b, m, 1.55, 2.28, 0.4, 6, 40 + s * 17));
  });
  // Lesesaal hinter der Tür: Boden, Wände, Decke, Regalwand und Öllampe
  const c = new THREE.Color(0xf4deb8), X = 1.7, zf = HALL.z1 - 0.42, zb = HALL.z1 - 3.0, y0 = BASE + 0.01, y1 = BASE + 2.7;
  b.quad(m.stone, v3(-X, y0, zf), v3(X, y0, zf), v3(X, y0, zb), v3(-X, y0, zb), shade(0xd8b088, 3), 0.9, [0, 0], [0.9, 0.7]);
  b.quad(m.plaster, v3(-X, y0, zb), v3(X, y0, zb), v3(X, y1, zb), v3(-X, y1, zb), c, 2.4, [0, 0], [0.8, 0.6]);
  b.quad(m.plaster, v3(-X, y0, zf), v3(-X, y0, zb), v3(-X, y1, zb), v3(-X, y1, zf), c, 2.4, [0, 0], [0.8, 0.6]);
  b.quad(m.plaster, v3(X, y0, zb), v3(X, y0, zf), v3(X, y1, zf), v3(X, y1, zb), c, 2.4, [0, 0], [0.8, 0.6]);
  b.quad(m.wood, v3(-X, y1, zb), v3(X, y1, zb), v3(X, y1, zf), v3(-X, y1, zf), shade(WOOD_DARK, 4), 0.9, [0, 0], [0.6, 0.6]);
  if (!b.far) b.within(frame(v3(0, BASE, zb + 0.02)), () => shelf(b, m, 2.7, 2.35, 0.36, 6, 77));
  b.block(m.wood, 0, BASE + 0.74, zb + 1.35, 1.1, 0.07, 0.6, shade(WOOD_LIGHT, 8), 'x', 0.1);
  for (const s of [-1, 1]) b.block(m.wood, s * 0.42, BASE + 0.36, zb + 1.35, 0.09, 0.72, 0.46, shade(WOOD, s), 'y', 0.1);
  b.within(frame(v3(-0.2, BASE + 0.79, zb + 1.38), 0.2, -Math.PI / 2 + 0.05), () => tablet(b, m, 0.26, 0.32, 0.05, 5));
  b.lathe(m.bronze, [[0.001, 0], [0.09, 0], [0.03, 0.03], [0.03, 0.16], [0.1, 0.2], [0.08, 0.21], [0.001, 0.19]].map(([r, y]) => [r, y] as [number, number]), 12, () => new THREE.Color(BRONZE));

  onSide(b, HALL, 'back', (w) => {
    const win: Hole[] = [-1.5, 0, 1.5].map((x) => ({ x, y: 3.5 - BASE, w: 0.7, h: 1.0 }));
    plasterWall(b, m, w, H, win, 2);
    win.forEach((o, i) => latticeWindow(b, m, o, 60 + i, BLUE));
    orthostats(b, m, w, 0.8, 21);
    beamEnds(b, m, w, HALL.top - BASE - 0.02, 32);
    barePatch(b, m, -0.7, 1.75, 0.62, 0.36, 1);
    b.block(m.wood, 0, 2.6, 0.0, w, 0.16, 0.12, shade(WOOD_DARK, 5), 'x', 0.1);
  });
  for (const s of ['left', 'right'] as Side[]) onSide(b, HALL, s, (w) => {
    const o: Hole = { x: s === 'left' ? 0.9 : -0.9, y: 4.62 - BASE, w: 0.7, h: 0.6 };
    plasterWall(b, m, w, H, s === 'left' ? [o] : [], s === 'left' ? 3 : 4);
    if (s === 'left') latticeWindow(b, m, o, 65, BLUE);
    beamEnds(b, m, w, HALL.top - BASE - 0.02, 33);
  });
  clayRoof(b, m, HALL, HALL.top, 1);
  parapet(b, m, HALL, 0.4, 3);
  for (const s of [-1, 1]) horns(b, m, v3(s * 2.2, HALL.top + 0.47, HALL.z1 - 0.12), 0.72);

  // Lichthaube über dem Lesesaal: Holzpfosten, Gitter und kleines Ziegeldach
  const lz = -1.35, lx = 1.15, ld = 0.85, y = HALL.top, lh = 0.95;
  const lan: Body = { x0: -lx, x1: lx, z0: lz - ld, z1: lz + ld, top: y + lh };
  for (const s of ['front', 'back', 'left', 'right'] as Side[]) onSide(b, lan, s, (w) => {
    const n = s === 'front' || s === 'back' ? 3 : 2, iw = (w - 0.16) / n;
    plasterWall(b, m, w, 0.24, [], 9);
    for (let i = 0; i < n; i++) latticeWindow(b, m, { x: -w / 2 + 0.08 + (i + 0.5) * iw, y: 0.27, w: iw - 0.1, h: 0.55, depth: 0.2 }, 80 + i, BLUE);
    for (let i = 0; i <= n; i++) b.block(m.wood, -w / 2 + 0.08 + i * iw, lh / 2, -0.06, 0.13, lh, 0.16, shade(RED, i + 3, 0.05), 'y', 0.08);
    b.block(m.wood, 0, lh, -0.04, w + 0.12, 0.12, 0.2, shade(OCHRE, 3, 0.04), 'x', 0.1);
  }, y);
  tileRoof(b, m, -lx - 0.28, lx + 0.28, lz, ld, y + lh + 0.05, y + lh + 0.62, 0.28, 5, 11);
  for (const s of [-1, 1]) { // Giebelfelder
    const n = v3(s, 0, 0), px = s * lx, col = new THREE.Color(PLASTER);
    const tri = [v3(px, y + lh, lz + s * ld), v3(px, y + lh, lz - s * ld), v3(px, y + lh + 0.62, lz)];
    for (const p of tri) b.vertex(m.plaster, p, n, p.z / 2.4, p.y / 2.4, col, 0.95);
    b.within(frame(v3(px + s * 0.01, y + lh + 0.24, lz), s * Math.PI / 2, Math.PI / 2), () => b.lathe(m.wood, [[0.13, 0], [0.13, 0.03], [0.08, 0.04], [0.079, 0.045], [0.001, 0.05]], 16, (_a, k) => new THREE.Color(k < 3 ? RED : CREAM)));
  }
}

function buildPortico(b: PartBin, m: BronzeMaterials) {
  const zf = LEFT.z1 - 0.28, w = HALL.x1 - HALL.x0;
  [-2.02, -0.86, 0.86, 2.02].forEach((x, i) => column(b, m, x, zf, BASE, EAVE, 1, i * 7));
  // Tragbalken und Deckenbalken
  b.block(m.wood, 0, EAVE + 0.1, zf, w, 0.2, 0.5, shade(WOOD, 3), 'x', 0.05);
  if (!b.far) for (let i = 0; i < 11; i++) b.beam(m.wood, v3(lerp(-2.4, 2.4, i / 10), EAVE + 0.27, HALL.z1 - 0.05), v3(lerp(-2.4, 2.4, i / 10), EAVE + 0.27, zf + 0.1), 0.16, 0.16, shade(WOOD, 90 + i, 0.14), { bevel: 0.29 });
  b.quad(m.wood, v3(-2.6, EAVE + 0.36, HALL.z1), v3(2.6, EAVE + 0.36, HALL.z1), v3(2.6, EAVE + 0.36, zf + 0.2), v3(-2.6, EAVE + 0.36, zf + 0.2), new THREE.Color(0xd9b57c), 0.9);
  let top = 0;
  b.within(frame(v3(0, EAVE, zf + 0.26)), () => { top = EAVE + entablature(b, m, w, 5); });
  const o: Body = { x0: -2.6, x1: 2.6, z0: HALL.z1, z1: zf + 0.2, top: TERRACE };
  clayRoof(b, m, o, TERRACE, 5);
  b.quad(m.plaster, v3(2.6, TERRACE, zf + 0.16), v3(-2.6, TERRACE, zf + 0.16), v3(-2.6, top, zf + 0.16), v3(2.6, top, zf + 0.16), new THREE.Color(PLASTER), 2.4);
  for (const x of [-1.44, 0, 1.44]) horns(b, m, v3(x, top - 0.01, zf + 0.3), x ? 0.72 : 0.95);
  // Auf der Terrasse: Tafeln trocknen auf einer Matte
  dryingMat(b, m, v3(-1.3, TERRACE + 0.02, 1.65), 1.5, 0.75, 0.06, 7);
  dryingMat(b, m, v3(0.75, TERRACE + 0.02, 1.6), 1.6, 0.8, -0.05, 9);
  jar(b, m, v3(2.15, TERRACE, 1.15), 0.62, 12);
}


function buildLeftWing(b: PartBin, m: BronzeMaterials) {
  const P = 0.42, H = LEFT.top + P - BASE, niche: Hole = { x: 0, y: 1.05, w: 1.16, h: 1.25, depth: 0.5 };
  onSide(b, LEFT, 'front', (w) => {
    plasterWall(b, m, w, H, [niche], 5);
    orthostats(b, m, w, 0.78, 51);
    b.block(m.plaster, 0, 0.85, 0.004, w, 0.12, 0.02, new THREE.Color(RED), 'x', 0);
    beamEnds(b, m, w, LEFT.top - BASE - 0.02, 41);
    // Rollen-Nische: Rahmen, Sturz und drei gefüllte Böden
    b.block(m.wood, 0, niche.y + niche.h + 0.09, 0.0, 1.7, 0.19, 0.2, shade(WOOD_DARK, 3), 'x', 0.1);
    b.block(m.stone, 0, niche.y - 0.05, 0.02, 1.46, 0.1, 0.3, shade(LIMESTONE, 3), 'x', 0.12);
    for (const s of [-1, 1]) b.block(m.wood, s * 0.56, niche.y + niche.h / 2, -0.02, 0.09, niche.h, 0.12, new THREE.Color(BLUE), 'y', 0.08);
    b.within(frame(v3(0, niche.y, -0.49)), () => shelf(b, m, 1.04, 1.18, 0.4, 3, 133));
  });
  onSide(b, LEFT, 'left', (w) => {
    const win: Hole[] = [-1.9, 0.1, 2.05].map((x) => ({ x, y: 1.35, w: 0.72, h: 0.95 }));
    plasterWall(b, m, w, H, win, 6);
    orthostats(b, m, w, 0.78, 61);
    b.block(m.plaster, 0, 0.85, 0.004, w, 0.12, 0.02, new THREE.Color(RED), 'x', 0);
    win.forEach((o, i) => latticeWindow(b, m, o, 100 + i * 3, RED, i === 1 ? 1 : 0));
    beamEnds(b, m, w, LEFT.top - BASE - 0.02, 42);
    barePatch(b, m, -0.95, 1.3, 0.4, 0.3, 4);
    barePatch(b, m, 2.75, 2.55, 0.3, 0.2, 6);
  });
  onSide(b, LEFT, 'right', (w) => plasterWall(b, m, w, H, [], 7));
  onSide(b, LEFT, 'back', (w) => { plasterWall(b, m, w, H, [], 8); orthostats(b, m, w, 0.78, 71); beamEnds(b, m, w, LEFT.top - BASE - 0.02, 43); barePatch(b, m, 0.2, 1.9, 0.5, 0.32, 8); });
  clayRoof(b, m, LEFT, LEFT.top, 2);
  parapet(b, m, LEFT, P, 5);

  // Sonnensegel für die Schreiber auf dem Dach
  const y = LEFT.top, zs = [-2.75, -0.35], xo = LEFT.x0 + 0.42, hy = y + 2.15, ly = y + 1.62;
  for (const z of zs) {
    b.beam(m.wood, v3(xo, y, z), v3(xo, ly + 0.08, z), 0.085, 0.085, shade(WOOD, z * 3), { bevel: 0.25 });
    b.beam(m.wood, v3(xo, ly - 0.02, z), v3(LEFT.x1, hy - 0.02, z), 0.07, 0.07, shade(WOOD, z * 5), { bevel: 0.25 });
  }
  const sag = (q: number, t: number) => 0.13 * Math.sin(q * Math.PI) * (0.5 + 0.5 * Math.sin(t * Math.PI));
  const strip = (flip: boolean) => {
    const N = 9;
    for (let i = 0; i < N; i++) {
      const c = new THREE.Color(i % 2 ? CREAM : 0xc8452c).multiplyScalar(1.05);
      b.grid(m.cloth, range(0, 1, 6), [i / N, (i + 1) / N], (q, t) => ({ p: v3(lerp(xo - 0.14, LEFT.x1 - 0.02, q), lerp(ly - 0.03, hy, q) - sag(q, t) + 0.05, lerp(zs[1] + 0.16, zs[0] - 0.16, t)), uv: [q * 2, t * 2.4], c, s: flip ? 0.8 : 1 }), { flip });
      // Volant an der Außenkante
      b.grid(m.cloth, range(0, 1, 6), [0, 1], (q, t) => ({ p: v3(xo - 0.145, ly + 0.02 - t * (0.1 + 0.11 * Math.sin(q * Math.PI)), lerp(zs[1] + 0.16, zs[0] - 0.16, (i + 1 - q) / N)), uv: [q * 0.3, t * 0.2], c, s: 0.92 }), { flip: true });
    }
  };
  strip(false);
  // Schreibplatz unter dem Segel
  b.block(m.wood, -3.5, y + 0.42, -1.5, 0.62, 0.06, 1.15, shade(WOOD_LIGHT, 3), 'z', 0.12);
  for (const z of [-1.9, -1.1]) b.block(m.wood, -3.5, y + 0.2, z, 0.5, 0.4, 0.07, shade(WOOD, z), 'y', 0.1);
  for (let i = 0; i < 3; i++) b.within(frame(v3(-3.42, y + 0.475, -1.8 + i * 0.36), 0.2 * i, -Math.PI / 2), () => tablet(b, m, 0.2, 0.25, 0.045, 300 + i));
  b.blob(m.cloth, v3(-4.02, y + 0.13, -1.5), 0.25, 0.12, 0.27, new THREE.Color(BLUE), 3, 0.6, 0.03, 12, 6);
  basket(b, m, v3(-3.1, y, -2.6), 0.25, 0.34, 1.2);
  dryingMat(b, m, v3(-3.6, y + 0.02, 1.05), 1.25, 1.3, 0.05, 15);
  jar(b, m, v3(-3.05, y, 2.35), 0.58, 5, { band: BLUE });
  jar(b, m, v3(-4.1, y, 2.4), 0.45, 8, { band: RED });
}

function buildRightWing(b: PartBin, m: BronzeMaterials) {
  const P = 0.42, H = RIGHT.top + P - BASE, floor2 = 3.0 - BASE;
  const upper: Hole[] = [{ x: 0, y: floor2 + 0.5, w: 1.15, h: 0.85 }];
  onSide(b, RIGHT, 'front', (w) => {
    plasterWall(b, m, w, H, upper, 11);
    orthostats(b, m, w, 0.78, 81);
    latticeWindow(b, m, upper[0], 140, RED);
    beamEnds(b, m, w, RIGHT.top - BASE - 0.02, 44);
    // Fresko im Holzrahmen
    const fw = 1.12, fh = 1.4, fy = 0.94;
    b.grid(m.fresco, [-fw / 2, fw / 2], [0, 1], (x, t) => ({ p: v3(x, fy + t * fh, 0.012), uv: [x / fw + 0.5, t], c: FULL }));
    for (const s of [-1, 1]) b.block(m.wood, s * (fw / 2 + 0.04), fy + fh / 2, 0.02, 0.09, fh + 0.16, 0.08, shade(WOOD_DARK, s), 'y', 0.12);
    for (const y of [fy - 0.04, fy + fh + 0.04]) b.block(m.wood, 0, y, 0.022, fw + 0.17, 0.09, 0.09, shade(WOOD_DARK, y), 'x', 0.12);
  });
  onSide(b, RIGHT, 'right', (w) => {
    // Obere Tür am Ende der Außentreppe
    const door: Hole = { x: 1.72, y: floor2 - 0.02, w: 0.82, h: 1.55 }, win: Hole = { x: -1.3, y: floor2 + 0.5, w: 0.8, h: 0.85 }, win2: Hole = { x: 0.35, y: floor2 + 0.5, w: 0.5, h: 0.85 };
    plasterWall(b, m, w, H, [door, win, win2], 12);
    latticeWindow(b, m, win, 150, RED, -1);
    latticeWindow(b, m, win2, 151, RED);
    b.within(frame(v3(door.x, door.y, 0)), () => {
      for (let i = 0; i < 5; i++) b.block(m.wood, -0.33 + i * 0.165, 0.77, -0.16, 0.158, 1.52, 0.05, shade(BLUE, i + 5, 0.1), 'y', 0.08);
      for (const y of [0.3, 1.2]) b.block(m.bronze, 0, y, -0.128, 0.74, 0.06, 0.012, new THREE.Color(BRONZE), 'x', 0);
      b.block(m.wood, 0, 1.63, 0.0, 1.2, 0.17, 0.2, shade(WOOD_DARK, 5), 'x', 0.1);
      for (const s of [-1, 1]) b.block(m.wood, s * 0.4, 0.77, -0.06, 0.08, 1.54, 0.14, shade(RED, s), 'y', 0.1);
    });
    beamEnds(b, m, w, RIGHT.top - BASE - 0.02, 45);
    barePatch(b, m, -2.4, 1.6, 0.42, 0.3, 11);
    orthostats(b, m, w, 0.78, 91);
  });
  onSide(b, RIGHT, 'left', (w) => plasterWall(b, m, w, H, [], 13));
  onSide(b, RIGHT, 'back', (w) => {
    const win: Hole = { x: 0, y: floor2 + 0.5, w: 0.8, h: 0.85 };
    plasterWall(b, m, w, H, [win], 14); latticeWindow(b, m, win, 160, RED); orthostats(b, m, w, 0.78, 95); beamEnds(b, m, w, RIGHT.top - BASE - 0.02, 46);
  });
  // Geschossband mit Spiralfries vorn und rechts
  onSide(b, RIGHT, 'front', (w) => b.within(frame(v3(0, floor2 - 0.02, -0.02)), () => { entablature(b, m, w + 0.1, 15, false); }));
  onSide(b, RIGHT, 'right', (w) => b.within(frame(v3(-1.05, floor2 - 0.02, -0.02)), () => { entablature(b, m, w - 2.1 + 0.1, 16, false); }));
  clayRoof(b, m, RIGHT, RIGHT.top, 3);
  parapet(b, m, RIGHT, P, 8);
  horns(b, m, v3(3.6, RIGHT.top + P + 0.07, RIGHT.z1 - 0.12), 0.8);
  // Dachluke, Körbe und Krüge
  b.block(m.wood, 3.55, RIGHT.top + 0.12, -1.9, 0.9, 0.24, 0.9, shade(WOOD_DARK, 2), 'x', 0.05);
  for (let i = 0; i < 5; i++) b.block(m.wood, 3.55 - 0.36 + i * 0.18, RIGHT.top + 0.27, -1.9, 0.17, 0.05, 0.98, shade(WOOD_LIGHT, i + 30, 0.12), 'z', 0.1);
  basket(b, m, v3(3.05, RIGHT.top, 0.3), 0.27, 0.36, 2.2);
  basket(b, m, v3(3.62, RIGHT.top, 0.05), 0.24, 0.3, 3.4);
  dryingMat(b, m, v3(3.6, RIGHT.top + 0.02, 1.55), 1.2, 1.1, -0.06, 21);

  // Außentreppe an der rechten Seite
  const n = 14, X0 = RIGHT.x1 + 0.03, X1 = X0 + 0.86, z0 = 2.7, run = 0.27, top = 3.0;
  const face = shade(PLASTER, 5, 0.02), zAt = (k: number) => z0 - k * run;
  for (let k = 0; k < n; k++) {
    const h = ((k + 1) / n) * top, a = zAt(k), c = zAt(k + 1);
    b.quad(m.plaster, v3(X1 - 0.03, 0, a), v3(X1 - 0.03, 0, c), v3(X1 - 0.03, h - 0.05, c), v3(X1 - 0.03, h - 0.05, a), face, 2.4, [-a / 2.4, 0], [0.78, 1]);
    b.quad(m.plaster, v3(X0, h - top / n, a), v3(X1 - 0.03, h - top / n, a), v3(X1 - 0.03, h - 0.05, a), v3(X0, h - 0.05, a), face, 2.4, [0, 0], [0.75, 0.9]);
    b.block(m.stone, (X0 + X1) / 2, h - 0.035, (a + c) / 2 + 0.015, X1 - X0, 0.075, run + 0.05, pick(STONE_TONES, 400 + k), 'x', 0.14);
  }
  const zl = zAt(n), zb = zl - 1.15;
  b.quad(m.plaster, v3(X1 - 0.03, 0, zl), v3(X1 - 0.03, 0, zb), v3(X1 - 0.03, top - 0.04, zb), v3(X1 - 0.03, top - 0.04, zl), face, 2.4, [-zl / 2.4, 0], [0.78, 1]);
  b.quad(m.plaster, v3(X1 - 0.03, 0, zb), v3(X0 - 0.03, 0, zb), v3(X0 - 0.03, top - 0.04, zb), v3(X1 - 0.03, top - 0.04, zb), face, 2.4, [0, 0], [0.78, 1]);
  for (let i = 0; i < 2; i++) b.block(m.stone, (X0 + X1) / 2, top - 0.035, zl - 0.29 - i * 0.57, X1 - X0 + 0.04, 0.08, 0.565, pick(STONE_TONES, 440 + i), 'x', 0.1);
  b.within(frame(v3(X1 - 0.03, 0, (z0 + zb) / 2), Math.PI / 2), () => {
    orthostats(b, m, z0 - zb - 0.1, 0.2, 201);
    barePatch(b, m, 0.55, 1.05, 0.55, 0.34, 14);
    barePatch(b, m, 1.95, 2.35, 0.32, 0.18, 15);
    // Kellertür unter dem Podest
    for (let i = 0; i < 4; i++) b.block(m.wood, 1.62 + i * 0.17, 0.75, 0.02, 0.165, 1.5, 0.06, shade(0x9c6a40, i + 60, 0.12), 'y', 0.1);
    for (const s of [-1, 1]) b.block(m.wood, 1.875 + s * 0.4, 0.78, 0.03, 0.1, 1.56, 0.12, shade(RED, s), 'y', 0.1);
    b.block(m.wood, 1.875, 1.64, 0.03, 1.2, 0.17, 0.16, shade(WOOD_DARK, 6), 'x', 0.1);
    for (const y of [0.35, 1.15]) b.block(m.bronze, 1.86, y, 0.056, 0.6, 0.06, 0.012, new THREE.Color(BRONZE), 'x', 0);
  });
  // Blumentöpfe auf den Stufen
  for (const k of [2, 5, 8, 11]) {
    const h = ((k + 1) / n) * top, z = (zAt(k) + zAt(k + 1)) / 2;
    flowerPot(b, m, v3(X1 - 0.17, h, z), 0.12, k, [0xd8402c, 0xf2e6f0, 0xe0587a, 0xf0b040][k % 4]);
  }
}


// ── Umgebung ────────────────────────────────────────



/** Hofrand: abgerundetes Rechteck um das Haus, unregelmäßig ausgefranst. */
const rim = (a: number) => Math.min(6.6, 5.7 / Math.pow(Math.pow(Math.abs(Math.sin(a)), 4) + Math.pow(Math.abs(Math.cos(a)), 4), 0.25)) + 0.3 * Math.sin(a * 3 + 0.8) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 81) - 0.5) * 0.9;

function buildYard(b: PartBin, m: BronzeMaterials) {
  // Festgetretener Hof: Rand franst über Alpha aus, Weg zur Treppe heller
  const soilA = new THREE.Color(0xd8b684), soilB = new THREE.Color(0xb8925f), soilC = new THREE.Color(0xead2a2);
  b.grid(m.soil, range(0, TAU, b.far ? 48 : 96), range(0.35, 1, b.far ? 10 : 26), (a, t) => {
    const far = Math.min(7.1, 6.3 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)))), r = t * far, x = Math.sin(a) * r, z = Math.cos(a) * r;
    const n1 = soft(x * 1.1 + 20, z * 1.1 + 20, 82), n2 = soft(x * 3.2 + 30, z * 3.2 + 30, 83);
    const path = Math.exp(-(x * x) / 1.4) * smoothstep(z, 3, 4), c = soilA.clone().lerp(soilB, n1 * 0.7).lerp(soilC, clamp(smoothstep(n2, 0.55, 0.95) * 0.5 + path * 0.5, 0, 1));
    const dx = Math.max(0, Math.abs(x) - 4.76), dz = Math.max(0, z > 0 ? z - 3.17 : -z - 3.46), foot = smoothstep(Math.hypot(dx, dz), 0, 0.6);
    const edge = lerp(rim(a), 6.3, path) - r + (n2 - 0.5) * 0.9;
    return { p: v3(x, 0.02 + 0.02 * (1 - t), z), uv: [x / 1.5, z / 1.5], c, s: 0.72 + 0.28 * foot, a: smoothstep(edge, -0.05, 0.6) * smoothstep(far - r, 0, 0.25) };
  }, { closed: true, flip: true });
  const free = (x: number, z: number) => !(Math.abs(x) < 4.85 && z < 3.25 && z > -3.55) && !(Math.abs(x) < 2.05 && z > 3 && z < 4.3) && !(x > 4.5 && x < 5.6 && z < 2.85 && z > -2.4);
  // Trittplatten vor der Treppe
  for (let i = 0; i < 26; i++) {
    if (b.far && i % 2) continue;
    const row = Math.floor(i / 4), x = ((i % 4) - 1.5) * 0.66 + (row % 2) * 0.24 + (hash01(i) - 0.5) * 0.12, z = 4.45 + row * 0.36 + (hash01(i + 4) - 0.5) * 0.08;
    if (z > 6.0 || Math.hypot(x, z) > 6.0) continue;
    b.blob(m.stone, v3(x, 0.025, z), 0.31 + hash01(i + 8) * 0.03, 0.035, 0.175, pick(STONE_TONES, i + 600), i, 0.45, 0.05, 12, 4);
  }
  for (let i = 0; i < (b.far ? 0 : 90); i++) {
    const a = hash01(i * 3 + 1) * TAU, r = 3.4 + Math.sqrt(hash01(i * 3 + 2)) * 2.6, x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (!free(x, z)) continue;
    const s = 0.025 + Math.pow(hash01(i * 3 + 3), 3) * 0.08;
    b.blob(m.stone, v3(x, s * 0.3 + 0.02, z), s * 1.2, s * 0.7, s, pick(STONE_TONES, i), i, 0.9, 0.12, 6, 3);
  }
  for (let i = 0; i < 230; i++) {
    const a = hash01(i * 5 + 700) * TAU, r = rim(a) - 0.4 + hash01(i * 5 + 701) * 0.7, x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (!free(x, z) || Math.max(Math.abs(x), Math.abs(z)) > 6.1 || (Math.abs(x) < 1.3 && z > 0)) continue;
    const f = hash01(i * 5 + 702);
    tuft(b, m, x, z, 0.18 + hash01(i * 5 + 703) * 0.18, i * 11, f > 0.92 ? 0xd8402c : f > 0.84 ? 0xf6f0e0 : f > 0.78 ? 0x6a78d8 : undefined);
  }
  for (let i = 0; i < 40; i++) { // Kräuter am Mauerfuß
    const s = i % 2 ? -1 : 1, back = i % 3 === 0, x = back ? lerp(-4.6, 4.6, hash01(i)) : s * 4.86, z = back ? -3.56 : lerp(-3.4, 3.0, hash01(i + 40));
    if (!back && s > 0 && z > -2.5) continue;
    tuft(b, m, x, z, 0.24 + hash01(i + 3) * 0.14, i * 17 + 5, hash01(i + 9) > 0.6 ? 0xf0b040 : undefined);
  }

  brazier(b, m, v3(-1.75, 0.64, 3.67));
  brazier(b, m, v3(1.75, 0.64, 3.67));
  oliveTree(b, m, v3(-5.15, 0.02, 1.7));
  for (let i = 0; i < 11; i++) b.blob(m.stone, pol((i / 11) * TAU, 0.5, 0.08).add(v3(-5.15, 0, 1.7)), 0.16, 0.1, 0.1 + hash01(i) * 0.03, pick(STONE_TONES, i + 80), i + 3, 0.65, 0.08, 9, 5);

  // Schreiberplatz links: Tisch, Hocker, Lehmbottich, Tafeln an der Leiste
  b.within(frame(v3(-3.45, 0.02, 4.35), 0.42), () => {
    b.block(m.wood, 0, 0.7, 0, 1.4, 0.07, 0.66, shade(WOOD_LIGHT, 1), 'x', 0.12);
    for (let i = 0; i < 3; i++) b.block(m.wood, 0, 0.742, -0.22 + i * 0.22, 1.42, 0.02, 0.21, shade(WOOD_LIGHT, i + 5, 0.1), 'x', 0.1);
    for (const x of [-0.58, 0.58]) for (const z of [-0.24, 0.24]) b.beam(m.wood, v3(x * 1.08, 0, z * 1.1), v3(x, 0.68, z), 0.08, 0.08, shade(WOOD, x + z), { bevel: 0.2 });
    b.block(m.wood, 0, 0.3, 0, 1.2, 0.06, 0.06, shade(WOOD, 8), 'x', 0.2);
    for (let i = 0; i < 4; i++) b.within(frame(v3(-0.5 + i * 0.26, 0.775, 0.14 - (i % 2) * 0.05), (hash01(i) - 0.5) * 0.4, -Math.PI / 2), () => tablet(b, m, 0.2, 0.26, 0.045, 500 + i));
    for (let i = 0; i < 4; i++) b.within(frame(v3(0.48, 0.755 + i * 0.048 + 0.02, -0.02), 0.3 + i * 0.13, -Math.PI / 2), () => tablet(b, m, 0.23, 0.28, 0.045, 520 + i));
    jar(b, m, v3(-0.52, 0.75, -0.2), 0.2, 3, { handles: false, band: BLUE });
    for (let i = 0; i < 4; i++) b.beam(m.wood, v3(-0.52, 0.86, -0.2), v3(-0.52 + (hash01(i) - 0.5) * 0.13, 1.08, -0.2 + (hash01(i + 3) - 0.5) * 0.1), 0.012, 0.012, shade(0xe0c070, i), { bevel: 0 });
    b.beam(m.wood, v3(-0.05, 0.79, -0.13), v3(0.14, 0.79, -0.2), 0.014, 0.014, new THREE.Color(0xe0c070), { bevel: 0 });
    b.block(m.wood, 0.05, 0.4, 0.68, 0.46, 0.06, 0.34, shade(WOOD, 21), 'x', 0.15);
    for (const x of [-0.17, 0.17]) for (const z of [-0.11, 0.11]) b.beam(m.wood, v3(0.05 + x * 1.15, 0, 0.68 + z * 1.15), v3(0.05 + x, 0.38, 0.68 + z), 0.05, 0.05, shade(WOOD_DARK, x), { bevel: 0.2 });
  });
  basket(b, m, v3(-2.35, 0.02, 3.72), 0.27, 0.36, 4.1);
  b.within(frame(v3(-4.65, 0.02, 3.5)), () => { // Bottich mit feuchtem Ton
    b.lathe(m.stone, [[0.3, 0], [0.42, 0.06], [0.46, 0.3], [0.48, 0.34], [0.44, 0.36], [0.4, 0.33], [0.38, 0.27]], 18, (a) => shade(0xd8c4a0, Math.floor(a * 3), 0.05));
    b.grid(m.stone, range(0, TAU, 16), [0, 0.5, 1], (a, t) => ({ p: pol(a, t * 0.4, 0.36 - t * 0.08 + 0.03 * Math.sin(a * 3) * t), uv: [a * 0.3, t], c: shade(0xa87850, a, 0.05) }), { flip: true });
  });
  // Rechts: große Vorratskrüge, Steinbank und Körbe
  jar(b, m, v3(3.05, 0.02, 3.85), 1.28, 2, { belly: 0.34, band: BLACK });
  jar(b, m, v3(3.9, 0.02, 3.7), 1.05, 4, { belly: 0.35, band: RED, tone: 0xdca06c });
  jar(b, m, v3(3.62, 0.02, 4.42), 0.6, 6, { band: BLUE });
  basket(b, m, v3(2.75, 0.02, 4.65), 0.26, 0.34, 5.3);
  b.within(frame(v3(4.75, 0.02, 3.62), 0.62), () => {
    b.block(m.stone, 0, 0.42, 0, 1.1, 0.12, 0.42, shade(LIMESTONE, 5), 'x', 0.12);
    for (const s of [-1, 1]) b.block(m.stone, s * 0.36, 0.18, 0, 0.18, 0.37, 0.34, shade(LIMESTONE, s + 7, 0.06), 'y', 0.08);
    b.within(frame(v3(0.2, 0.505, 0.02), 0.5, -Math.PI / 2), () => tablet(b, m, 0.22, 0.28, 0.05, 700));
  });
}

/** Fahnenmast an der Fassade mit wehendem Wimpel; der Wimpel ist ein eigenes, bewegtes Teil. */
function mast(b: PartBin, m: BronzeMaterials, x: number, color: number, name: string): THREE.Mesh {
  const z = LEFT.z1 + 0.2, top = 6.9, bronze = new THREE.Color(BRONZE);
  b.within(frame(v3(x, 0, z)), () => {
    b.lathe(m.wood, [[0.065, BASE], [0.06, 3], [0.035, top]], 10, (_a, k) => new THREE.Color(k ? 0xd8b080 : WOOD));
    b.block(m.stone, 0, BASE + 0.06, 0, 0.26, 0.14, 0.24, shade(LIMESTONE, x), 'y', 0.1);
    for (const y of [1.9, 3.05]) { b.lathe(m.bronze, [[0.066, y], [0.085, y + 0.01], [0.085, y + 0.07], [0.066, y + 0.08]], 12, () => bronze); b.block(m.bronze, 0, y + 0.04, -0.12, 0.04, 0.05, 0.16, bronze, 'z', 0); }
    b.blob(m.bronze, v3(0, top + 0.05, 0), 0.06, 0.08, 0.06, new THREE.Color(GOLD), 1, 1, 0, 10, 6);
  });
  const p = new PartBin(), L = 1.5, c = new THREE.Color(color), c2 = new THREE.Color(CREAM), dir = x < 0 ? 1 : -1;
  p.grid(m.cloth, range(0, 1, 14), range(0, 1, 4), (q, t) => {
    const h = lerp(0.42, 0.24, q), y = (t - 0.5) * h - q * 0.1, notch = q > 0.99 ? (1 - Math.abs(t - 0.5) * 2) * 0.2 : 0;
    return { p: v3(dir * (q * L - notch), y, 0), uv: [q * 1.5, t * 0.4], c: t < 0.1 || t > 0.9 ? c2 : c };
  });
  const flag = p.build().children[0] as THREE.Mesh;
  flag.name = name;
  flag.position.set(x, top - 0.3, z);
  flag.geometry.userData.rest = Float32Array.from(flag.geometry.getAttribute('position').array);
  waveFlag(flag, 0, x);
  return flag;
}


const FLAGS = [{ name: 'wimpel-links', x: -2.6, color: BLUE }, { name: 'wimpel-rechts', x: 2.6, color: 0xc8452c }];

export function bibliothekModel(kit: BauKit, far = false): THREE.Group {
  const m = bronzeMaterials(kit), b = new PartBin(far);
  buildYard(b, m);
  buildPodium(b, m);
  buildHall(b, m);
  buildPortico(b, m);
  buildLeftWing(b, m);
  buildRightWing(b, m);
  const g = new THREE.Group();
  for (const f of FLAGS) g.add(mast(b, m, f.x, f.color, f.name));
  g.add(b.build([m.soil, m.mudbrick]));
  return g;
}

/** Bibliothek: fern die einfache, nah die volle Fassung, dazu zwei wehende Wimpel. */
export function buildBibliothek(kit: BauKit, _daylight: DaylightState, anims: Anim[]): THREE.Group {
  const model = new DetailModel(kit, 'bibliothek', (far) => bibliothekModel(kit, far), 60);
  live(model);
  const g = new THREE.Group();
  g.add(model);
  anims.push((t) => {
    for (const f of FLAGS) for (const flag of model.parts(f.name)) waveFlag(flag as THREE.Mesh, t, f.x);
  });
  return g;
}
