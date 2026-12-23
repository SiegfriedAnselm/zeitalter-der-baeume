// Kathedrale Stufe 1 (Epoche 5, r_cathedral), Wunder am Ring: gotischer Dom aus hellem Kalkstein. Zwei Westtürme mit durchbrochenen Helmen (gut
// 30 m), drei Portale mit Figuren, Rosette, Königsgalerie, Langhaus mit fünf Jochen, Querhaus, Chor mit Kapellenkranz, offene Strebebögen
// und ein Dach aus glasierten Ziegeln im Rautenmuster. Nachts leuchtet das Buntglas von innen. Das Hauptportal steht offen, dahinter liegen
// Mittelschiff, Gewölbe und Altar. In den Türmen läuten die Glocken, auf dem Dachreiter dreht sich der Hahn im Wind.
// Spätere Stufen (Epoche 7 und 10) setzen auf: Türme (`buildTower`), Helme (`buildHelm`) und Dachreiter sind getrennte Teile.
// Alles in echten Metern (Platz 15 m Radius, dazu 8 m frei: `kathedralplatz.ts`), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import type { P2 } from './antike';
import { antikModel, buildAntikYard, type Antik, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { addCirclingDoves, addStainedGlassNightLight } from './effekte';
import { cycle } from './fliessen';
import { band, buttress, crockets, finial, flyer, gargoyle, GILT, GLASS_CELL, glazedRoof, glazedTiles, gothicWall, gotik, LEAD, lime, openSpire, ogive, pane, parapet, pinnacle, plate, portal, rib, rose, roseGlass, statue, type Gotik, type Light } from './gotik';
import { hash01, type BauKit } from './kit';
import { archLine } from './mittelalter';
import { frame, OAK, OAK_DARK, pol, RED, range, shade, TAU, v3, type V } from './teile';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
/** Fußboden der Kirche; der Vorplatz führt mit Stufen hinauf. */
export const FLOOR = 0.9;
const BAY = 1.76, NX = 2.55, AX = 4.75; // Joch, Mittelschiffwand, Seitenschiffwand
const ZF = 12.4, ZT = 8.4, ZW = 12.2; // Turmfront, Turmrückseite, Mittelfront
const CR0 = -0.4, CR1 = -5.2, CRZ = -2.8, TX = 8.0; // Vierung und Querhaus
const APSE = v3(0, 0, -8.72), RA = 4.6;
const AISLE = 6.2, AISLE_TOP = 7.6, EAVE = 11.6, RISE = 4.2;
const TW = { x: 4.55, z: (ZF + ZT) / 2, r: 2.0, top: 17.6 };
const HELM = { drum: 2.7, R: 1.72, h: 10.1 };
const STEP = Math.PI / 5, HALF = Math.PI / 10;
const side = (s: number) => (s * Math.PI) / 2;
const WHITEWASH = new THREE.Color(0xfff2da);

// ── Schiff und Chor ─────────────────────────────────

/** Giebel mit Krabben, Kreuzblume und kleinem Rundfenster; Ursprung = Mitte in Traufhöhe. */
function gable(G: Gotik, d: number, rise: number, seed: number, r = 0.55) {
  const { b, m } = G, D = d + 0.16, h = rise + 0.4;
  plate(G, [[-D, 0], [0, 0], [D, 0]], [[-D, 0.12], [0, h], [D, 0.12]], 0.34, WHITEWASH, { mat: m.ashlar, tile: 1.72, bottom: false });
  for (const s of [-1, 1]) {
    const e = v3(s * (D + 0.05), 0.06, -0.17), t = v3(0, h + 0.05, -0.17), l = e.distanceTo(t);
    b.beam(m.stone, e, t, 0.5, 0.16, lime(seed + s), { up: v3(0, 0, 1).cross(t.clone().sub(e)).normalize(), bevel: b.far ? 0 : 0.14 });
    crockets(G, e, t, v3((s * (h - 0)) / l, D / l, 0), Math.round(l / 0.5), 0.2, seed + 9 + s);
  }
  finial(G, v3(0, h + 0.08, -0.17), 0.7, seed, m.gold, new THREE.Color(GILT));
  if (r > 0) b.within(frame(v3(0, rise * 0.36, 0)), () => rose(G, r, 8, seed + 3, false));
}

/** Lange Seite mit Fenstern je Joch: Seitenschiff, Pultdach, Obergaden, Strebewerk. `n` Joche ab z0 nach hinten. */
function buildSide(G: Gotik, s: number, z0: number, n: number, seed: number, piers: number[]) {
  const { b, m } = G, L = n * BAY, zc = z0 - L / 2, at = (k: number) => (k + 0.5) * BAY - L / 2;
  b.within(frame(v3(s * AX, 0, zc), side(s)), () => {
    gothicWall(G, L, AISLE, range(0, n - 1, n - 1).map((k): Light => ({ x: at(k), y: 2.15, w: 1.02, h: 3.45, lights: 2, k: (k + seed) % 4 })), seed, { foot: true });
    band(G, L, FLOOR - 0.12, seed + 1, 0.15, 0.2); band(G, L, AISLE - 0.12, seed + 2, 0.18, 0.2);
    parapet(G, v3(-L / 2, AISLE + 0.08, 0.06), v3(L / 2, AISLE + 0.08, 0.06), 0.52, seed + 3);
    const slope = Math.atan2(AISLE_TOP - AISLE, AX - NX);
    b.within(frame(v3(0, AISLE + 0.06, -0.05), 0, slope - Math.PI / 2), () => glazedTiles(G, L, Math.hypot(AISLE_TOP - AISLE, AX - NX), { seed: seed + 5, plain: true }));
  });
  b.within(frame(v3(s * NX, AISLE_TOP - 0.25, zc), side(s)), () => {
    const h = EAVE - AISLE_TOP + 0.25;
    gothicWall(G, L, h, range(0, n - 1, n - 1).map((k): Light => ({ x: at(k), y: 0.62, w: 1.16, h: 3.2, lights: 2, k: (k * 3 + seed + 1) % 4 })), seed + 7, { base: 1 });
    band(G, L, 0.3, seed + 8, 0.12, 0.14); band(G, L, h - 0.18, seed + 9, 0.24, 0.24);
    parapet(G, v3(-L / 2, h + 0.06, 0.16), v3(L / 2, h + 0.06, 0.16), 0.5, seed + 10);
    if (!b.far) for (let i = 0; i < L / 0.3; i++) b.block(m.stone, -L / 2 + (i + 0.5) * 0.3, h - 0.26, 0.07, 0.13, 0.14, 0.14, lime(seed + i), 'y', 0);
  });
  for (const z of piers) b.within(frame(v3(0, 0, z), s > 0 ? 0 : Math.PI), () => pier(G, AX, NX, seed + Math.round(z * 9)));
}
/** Strebepfeiler vor der Außenwand bei x = `xo` mit zwei Bögen zur Hochwand bei x = `xi`; Ebene XY. */
function pier(G: Gotik, xo: number, xi: number, seed: number) {
  const { b, m } = G, w = 0.52;
  b.within(frame(v3(xo, 0, 0), Math.PI / 2), () => buttress(G, w, [[2.3, 1.4], [5.9, 1.15], [8.7, 0.95]], seed));
  b.slab(m.ashlar, xo - 0.12, xo + 0.02, AISLE, 8.7, -w / 2, w / 2, WHITEWASH, { bev: 0, tile: 1.72 });
  b.slab(m.stone, xo - 0.2, xo + 1.02, 8.66, 8.84, -w / 2 - 0.07, w / 2 + 0.07, lime(seed), { bev: 0.05, under: true });
  pinnacle(G, v3(xo + 0.42, 8.82, 0), 0.56, 3.1, seed);
  b.within(frame(v3(xo + 0.02, 0, 0)), () => { flyer(G, xo - xi, 8.55, 10.9, 0.3, seed + 3); });
  b.slab(m.stone, xi, xi + 0.2, AISLE_TOP - 0.2, EAVE - 0.1, -0.17, 0.17, lime(seed + 4), { bev: 0 });
  gargoyle(G, frame(v3(xo + 0.95, 8.35, 0), Math.PI / 2, -0.1), 0.72, seed);
}

/** Halbes Zehneck als Chorschluss: fünf Seiten mit Umkreis `R`, jede bekommt `fn(Breite)` im Wandsystem. */
function fiveSides(b: Gotik['b'], c: V, R: number, y: number, out: number, fn: (w: number, k: number) => void) {
  for (let k = -2; k <= 2; k++) { const a = out + k * STEP; b.within(frame(pol(a, R * Math.cos(HALF), y).add(c), a), () => fn(2 * R * Math.sin(HALF), k)); }
}
/** Zeltdach über den fünf Seiten: von Umkreis `R` in Höhe 0 bis Umkreis `r` in Höhe `rise`. */
function fiveRoof(G: Gotik, c: V, R: number, r: number, y: number, rise: number, out: number, seed: number, plain: boolean) {
  const { b, m } = G, run = (R - r) * Math.cos(HALF), l = Math.hypot(run, rise);
  fiveSides(b, c, R, y, out, (w, k) => b.within(frame(v3(0, 0.05, 0.0), 0, Math.atan2(rise, run) - Math.PI / 2), () => glazedTiles(G, w, l, { seed: seed + k * 90, plain, edge: (q): P2 => { const h = (w / 2) * lerp(1, r / R, q / l); return [-h, h]; } })));
  for (let k = -3; k <= 2; k++) { const a = out + (k + 0.5) * STEP; b.beam(m.lead, pol(a, R, y + 0.04).add(c), pol(a, r, y + rise + 0.04).add(c), 0.13, 0.11, new THREE.Color(LEAD), { bevel: 0, ends: false }); }
}

function buildChoir(G: Gotik) {
  const { b, m } = G, N = Math.PI, h = EAVE - AISLE_TOP + 0.25, ap = RA * Math.cos(HALF);
  // Hochchor
  fiveSides(b, APSE, NX, AISLE_TOP - 0.25, N, (w, k) => {
    gothicWall(G, w, h, [{ x: 0, y: 0.62, w: 0.92, h: 3.2, lights: 2, k: (k + 5) % 4 }], 310 + k); band(G, w, 0.3, 320 + k, 0.12, 0.14); band(G, w, h - 0.18, 330 + k, 0.24, 0.24);
    parapet(G, v3(-w / 2 - 0.05, h + 0.06, 0.16), v3(w / 2 + 0.05, h + 0.06, 0.16), 0.5, 335 + k);
  });
  fiveRoof(G, APSE, NX + 0.12, 0.04, EAVE - 0.12, RISE + 0.1, N, 340, false);
  finial(G, v3(0, EAVE + RISE - 0.1, APSE.z), 0.95, 345, m.gold, new THREE.Color(GILT));
  // Chorumgang mit fünf Kapellen
  fiveSides(b, APSE, RA, 0, N, (w, k) => { gothicWall(G, w, AISLE, [], 350 + k, { foot: true }); band(G, w, AISLE - 0.12, 355 + k, 0.18, 0.2); parapet(G, v3(-w / 2, AISLE + 0.08, 0.06), v3(w / 2, AISLE + 0.08, 0.06), 0.52, 360 + k); });
  fiveRoof(G, APSE, RA - 0.05, NX, AISLE, AISLE_TOP - AISLE, N, 370, true);
  for (let k = -2; k <= 2; k++) {
    const a = N + k * STEP, c = pol(a, ap - 0.05, 0).add(APSE), H = 4.35, r = 1.16;
    fiveSides(b, c, r, 0, a, (w, j) => { gothicWall(G, w, H, [{ x: 0, y: 1.75, w: 0.44, h: 2.1, lights: 1, k: (j + k + 6) % 4 }], 380 + k * 5 + j, { foot: true }); band(G, w + 0.04, FLOOR - 0.12, 385 + j, 0.1, 0.18); band(G, w + 0.06, H - 0.14, 390 + j, 0.13, 0.2); });
    fiveRoof(G, c, r + 0.16, 0.03, H + 0.02, 1.75, a, 400 + k * 20, true);
    if (!b.far) for (const j of [-1.5, -0.5, 0.5, 1.5]) { const q = a + j * STEP; b.within(frame(pol(q, r - 0.04, 0).add(c), q), () => buttress(G, 0.2, [[1.6, 0.26], [3.7, 0.17]], 410 + j)); }
    finial(G, pol(0, 0, H + 1.7).add(c), 0.5, 415 + k, m.gold, new THREE.Color(GILT));
  }
  for (let k = -2; k < 2; k++) b.within(frame(APSE, N + (k + 0.5) * STEP - Math.PI / 2), () => pier(G, RA - 0.05, NX, 420 + k));
}

function buildTransept(G: Gotik) {
  const { b, m } = G, w = TX - NX, xc = (TX + NX) / 2;
  for (const s of [-1, 1]) {
    for (const f of [1, -1]) b.within(frame(v3(s * xc, 0, f > 0 ? CR0 : CR1), f > 0 ? 0 : Math.PI), () => {
      const x = (q: number) => s * f * (q - xc);
      gothicWall(G, w, EAVE, [{ x: x(6.35), y: 2.15, w: 1.3, h: 3.9, lights: 2, k: 1 }, { x: x(6.35), y: 7.97, w: 1.16, h: 3.2, lights: 2, k: 2 }, { x: x(4.1), y: 7.97, w: 1.16, h: 3.2, lights: 2, k: 0 }], 500 + s * 3 + f, { foot: true });
      band(G, w, FLOOR - 0.12, 505, 0.15, 0.2); band(G, w, EAVE - 0.18, 506, 0.24, 0.24); band(G, w, 7.55, 507, 0.12, 0.15);
      parapet(G, v3(-w / 2, EAVE + 0.06, 0.16), v3(w / 2, EAVE + 0.06, 0.16), 0.5, 508);
      b.within(frame(v3(x(TX - 0.3), 0, 0)), () => buttress(G, 0.6, [[2.6, 0.75], [7.4, 0.55], [EAVE - 0.4, 0.36]], 510 + f));
    });
    b.within(frame(v3(s * TX, 0, CRZ), side(s)), () => {
      const W = CR0 - CR1;
      gothicWall(G, W, EAVE, [], 520 + s, { foot: true }); band(G, W, EAVE - 0.1, 522, 0.2, 0.24); band(G, W, 6.95, 523, 0.14, 0.16);
      for (const e of [-1, 1]) { b.within(frame(v3(e * (W / 2 - 0.3), 0, 0)), () => buttress(G, 0.6, [[2.6, 0.8], [7.4, 0.6], [EAVE - 0.4, 0.4]], 526 + e)); pinnacle(G, v3(e * (W / 2 - 0.08), EAVE + 0.1, -0.05), 0.74, 4.0, 530 + e); }
      b.within(frame(v3(0, 9.15, 0)), () => rose(G, 1.5, 12, 533));
      b.within(frame(v3(0, FLOOR, 0)), () => portal(G, { out: 1.95, door: 1.15, h: 2.15, spring: 2.05, depth: 0.7, top: 5.3, orders: 3, saints: 1, seed: 540 + s * 20, side: 2.9, color: RED }));
      b.within(frame(v3(0, EAVE + 0.05, 0.02)), () => gable(G, W / 2, RISE, 560 + s));
      // Stufen zum Seitenportal
      for (let i = 0; i < 3; i++) b.slab(m.stone, -1.5 - i * 0.12, 1.5 + i * 0.12, 0, FLOOR - i * 0.3 - 0.01, i ? 0.7 + i * 0.36 - 0.36 : 0, 0.7 + (i + 1) * 0.36, lime(570 + i), { bev: 0.03 });
    });
  }
  b.within(frame(v3(0, 0, CRZ)), () => glazedRoof(G, TX - 0.2, (CR0 - CR1) / 2, EAVE, RISE, 580));
}

/** Dachreiter über der Vierung: offenes Achteck mit schlankem Helm aus Blei, darauf der goldene Hahn (bewegtes Teil). */
const FLECHE = { y: EAVE + RISE - 0.5, top: 24.4 };
function buildFleche(G: Gotik) {
  const { b, m } = G, lead = (i: number) => shade(LEAD, i, 0.07), at = (i: number, r: number, y: number) => pol(((i + 0.5) / 8) * TAU, r, y);
  b.within(frame(v3(0, FLECHE.y, CRZ)), () => {
    const H = FLECHE.top - FLECHE.y - 3.0;
    for (let i = 0; i < 8; i++) {
      b.quad(m.lead, at(i, 0.86, -0.6), at(i + 1, 0.86, -0.6), at(i + 1, 0.72, 1.0), at(i, 0.72, 1.0), lead(i));
      b.beam(m.lead, at(i, 0.68, 0.95), at(i, 0.62, 2.95), 0.12, 0.12, lead(i + 9), { bevel: 0 });
      const A = at(i, 0.7, 2.95), B = at(i + 1, 0.7, 2.95), mid = A.clone().add(B).multiplyScalar(0.5);
      b.tri(m.lead, at(i, 0.68, 2.9), at(i + 1, 0.68, 2.9), v3(0, 3.0 + H, 0), lead(i + 20));
      b.within(frame(mid.clone().setY(0), ((i + 1) / 8) * TAU), () => {
        const W = A.distanceTo(B); if (b.far) return;
        plate(G, [[-W / 2, 2.55], [0, 2.95], [W / 2, 2.55]], [[-W / 2, 3.0], [0, 3.75], [W / 2, 3.0]], 0.07, lead(i + 30), { mat: m.lead });
        b.beam(m.gold, v3(0, 3.72, -0.03), v3(0, 4.05, -0.03), 0.05, 0.05, new THREE.Color(GILT), { bevel: 0, w1: 0.09, h1: 0.09 });
        b.slab(m.lead, -W / 2, W / 2, 1.0, 1.35, -0.05, 0.03, lead(i + 40), { bev: 0.02 });
      });
      crockets(G, at(i, 0.6, 3.6), v3(0, 3.0 + H * 0.96, 0), pol(((i + 0.5) / 8) * TAU, 1, 0), 8, 0.1, 600 + i, m.gold);
    }
    b.lathe(m.lead, [[0.74, 0.95], [0.8, 1.0], [0.74, 1.06], [0.001, 1.06]], 24, () => lead(50)); b.lathe(m.lead, [[0.001, 2.88], [0.78, 2.88], [0.78, 2.98], [0.66, 3.02]], 24, () => lead(51));
    b.blob(m.gold, v3(0, 3.0 + H, 0), 0.17, 0.17, 0.17, new THREE.Color(GILT), 1, 1, 0, 12, 8);
  });
}
function buildCock({ b, m }: Gotik) {
  const c = new THREE.Color(GILT); b.beam(m.gold, v3(0, -0.1, 0), v3(0, 0.5, 0), 0.05, 0.05, c, { bevel: 0 });
  b.blob(m.gold, v3(0, 0.62, 0), 0.07, 0.16, 0.26, c, 1, 1, 0, 9, 6); b.tube(m.gold, [v3(0, 0.66, 0.16), v3(0, 0.86, 0.26), v3(0, 0.95, 0.3)], [0.09, 0.06, 0.06], c, 7);
  b.beam(m.gold, v3(0, 0.95, 0.34), v3(0, 0.92, 0.46), 0.04, 0.05, c, { bevel: 0, w1: 0.01, h1: 0.01 }); b.block(m.gold, 0, 1.03, 0.3, 0.025, 0.1, 0.13, new THREE.Color(0xe0603a), 'y', 0);
  for (let i = 0; i < 4; i++) b.tube(m.gold, range(0, 1, 5).map((k) => v3(0, 0.62 + Math.sin(k * 2.3) * (0.34 - i * 0.05) + i * 0.02, -0.16 - k * (0.34 - i * 0.03))), [0.04, 0.045, 0.02], c, 5);
}

// ── Westwerk ────────────────────────────────────────

/** Ein Westturm: drei Geschosse, das oberste ist die offene Glockenstube. */
function buildTower(G: Gotik, s: number) {
  const { b, m } = G, { r, top } = TW, W = r * 2, seed = 700 + s * 40, B = 11.7;
  b.within(frame(v3(s * TW.x, 0, TW.z)), () => {
    for (const [i, a] of [0, side(s), Math.PI].entries()) b.within(frame(pol(a, r, 0), a), () => {
      const back = i === 2;
      gothicWall(G, W, AISLE, i === 1 ? [{ x: 0, y: 2.15, w: 1.3, h: 3.5, lights: 2, k: 2 }] : i === 0 ? [{ x: 0, y: 0, w: 1.4, h: 3, square: true }] : [], seed + i, { foot: true });
      b.within(frame(v3(0, AISLE, 0)), () => { gothicWall(G, W, B - AISLE, back ? [] : [{ x: 0, y: 0.75, w: 1.5, h: 4.15, lights: 3, k: i }], seed + 5 + i, { base: AISLE }); band(G, W, -0.1, seed + 8, 0.17, 0.2); if (!b.far && !back) blind(G, W, 0.12, 0.62, 9, seed); });
      if (!back) { band(G, W, FLOOR - 0.12, seed + 9, 0.16, 0.2); }
    });
    // Glockenstube, ringsum offen
    for (let k = 0; k < 4; k++) b.within(frame(pol((k * Math.PI) / 2, r, B), (k * Math.PI) / 2), () => {
      gothicWall(G, W, top - B, [-0.72, 0.72].map((x) => ({ x, y: 1.0, w: 0.98, h: 4.1, lights: 2, open: true })), seed + 12 + k, { back: 0.36, base: B });
      band(G, W, -0.1, seed + 16, 0.19, 0.22); band(G, W + 0.1, top - B - 0.24, seed + 17, 0.26, 0.28);
      blind(G, W, 0.16, 0.78, 9, seed + k);
      parapet(G, v3(-r, top - B + 0.06, 0.12), v3(r, top - B + 0.06, 0.12), 0.62, seed + 20 + k);
      if (k !== 2) for (const x of [-1, 1]) gargoyle(G, frame(v3(x * 0.72, top - B - 0.3, 0.2), 0, -0.05), 0.8, seed + k * 2 + x);
    });
    b.slab(m.wood, -r + 0.3, r - 0.3, B + 0.55, B + 0.75, -r + 0.3, r - 0.3, shade(OAK, 3), { bev: 0, tile: 0.9 });
    // Glockenstuhl aus Eiche
    for (const x of [-1.15, 0, 1.15]) for (const z of [-0.85, 0.85]) if (s > 0 || x) { b.beam(m.wood, v3(x, B + 0.7, z), v3(x, 15.9, z * 0.55), 0.18, 0.18, shade(OAK_DARK, x + z), { bevel: 0 }); }
    for (const x of [-1.15, 0, 1.15]) if (s > 0 || x) b.beam(m.wood, v3(x, 15.85, -0.7), v3(x, 15.85, 0.7), 0.2, 0.22, shade(OAK, x), { bevel: 0 });
    b.quad(m.ashlar, ...(s > 0 ? [v3(-r, 0, ZW - TW.z - 0.4), v3(-r, 0, r), v3(-r, B + 0.1, r), v3(-r, B + 0.1, ZW - TW.z - 0.4)] : [v3(r, 0, r), v3(r, 0, ZW - TW.z - 0.4), v3(r, B + 0.1, ZW - TW.z - 0.4), v3(r, B + 0.1, r)]) as [V, V, V, V], WHITEWASH, 1.72);
    // Strebepfeiler an den Ecken
    const st: P2[] = [[2.6, 0.5], [AISLE + 0.3, 0.42], [B + 0.2, 0.32], [top - 0.35, 0.2]];
    for (const [a, x] of [[0, -1], [0, 1], [side(s), -1], [side(s), 1], [Math.PI, s > 0 ? -1 : 1]] as const) b.within(frame(pol(a, r, 0), a), () => b.within(frame(v3(x * (r - 0.29), 0, 0)), () => buttress(G, 0.58, st, seed + a * 3 + x)));
    b.within(frame(pol(-side(s), r, 0), -side(s)), () => { for (const x of [-1, 1]) b.within(frame(v3(x * (r - 0.29), B, 0)), () => buttress(G, 0.58, [[top - B - 0.35, 0.2]], seed + x)); });
    // Hauptportal der Seitenschiffe
    b.within(frame(v3(0, FLOOR, r)), () => portal(G, { out: 2.05, door: 1.1, h: 2.1, spring: 2.0, depth: 0.95, top: 5.0, orders: 3, saints: 2, seed: 760 + s * 30, side: 2.9, color: RED }));
  });
  buildHelm(G, s);
}
/** Blendbögen als Schmuckband auf einer Wand. */
function blind(G: Gotik, w: number, y0: number, y1: number, n: number, seed: number) {
  if (G.b.far) return;
  const p = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * p; rib(G, [[x - p / 2, y0], ...archLine(p, 'point', 4).map((q): P2 => [x + q.x, y1 - p * 0.866 + q.y]), [x + p / 2, y0]], 0.02, 0.026, lime(seed + i), 4); }
}
/** Helm auf dem Turm: offenes Achteck zwischen vier Fialen, darauf die durchbrochene Spitze. */
function buildHelm(G: Gotik, s: number) {
  const { b, m } = G, { drum, R, h } = HELM, y = TW.top, ap = R * Math.cos(Math.PI / 8), w = 2 * R * Math.sin(Math.PI / 8), seed = 820 + s * 50;
  b.within(frame(v3(s * TW.x, y, TW.z)), () => {
    b.slab(m.stone, -TW.r, TW.r, -0.12, 0.06, -TW.r, TW.r, lime(seed), { bev: 0, under: true });
    for (const x of [-1, 1]) for (const z of [-1, 1]) pinnacle(G, v3(x * (TW.r - 0.36), 0.05, z * (TW.r - 0.36)), 0.72, 5.0, seed + x + z * 3);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.within(frame(pol(a, ap, 0), a), () => {
      gothicWall(G, w, drum, [{ x: 0, y: 0.35, w: 0.72, h: 2.0, lights: 1, open: true }], seed + i, { back: 0.24 });
      band(G, w + 0.08, drum - 0.16, seed + i, 0.14, 0.2);
      if (b.far) return;
      plate(G, [[-w / 2, drum - 0.1], [0, drum - 0.1], [w / 2, drum - 0.1]], [[-w / 2, drum], [0, drum + 1.15], [w / 2, drum]], 0.12, lime(seed + i + 9), { bottom: false });
      finial(G, v3(0, drum + 1.12, -0.06), 0.34, seed + i);
    }); const c = pol(a + Math.PI / 8, R, 0); if (!b.far) b.beam(m.stone, c, c.clone().setY(drum), 0.2, 0.2, lime(seed + i), { bevel: 0.29, up: v3(c.x, 0, c.z).normalize() }); }
    b.within(frame(v3(0, drum, 0)), () => openSpire(G, R, h, 6, seed + 20));
  });
}

function buildWest(G: Gotik) {
  const { b, m } = G, W = NX * 2;
  buildTower(G, -1); buildTower(G, 1);
  b.within(frame(v3(0, 0, ZW)), () => {
    gothicWall(G, W + 0.2, EAVE, [{ x: 0, y: FLOOR, w: 1.7, h: 2.95, square: true }], 900, { foot: true });
    b.within(frame(v3(0, FLOOR, 0)), () => portal(G, { out: 2.9, door: 1.7, h: 2.9, spring: 2.5, depth: 1.1, top: 6.35, orders: 5, saints: 3, open: true, seed: 910, side: 3.9, color: RED }));
    b.within(frame(v3(0, 9.55, 0)), () => rose(G, 1.72, 16, 930)); band(G, W, 7.35, 931, 0.14, 0.16);
    // Königsgalerie über der Rosette
    b.within(frame(v3(0, EAVE, 0.24)), () => {
      const n = 7, p = W / n; gothicWall(G, W, 1.75, range(0, n - 1, n - 1).map((k) => ({ x: (k + 0.5) * p - W / 2, y: 0.12, w: 0.54, h: 1.42, lights: 1 as const, open: true, T: 0.24 })), 940, { back: 0.24 });
      for (let k = 0; k < n; k++) statue(G, frame(v3((k + 0.5) * p - W / 2, 0.12, -0.24)), 1.12, 950 + k, true);
      b.slab(m.stone, -W / 2, W / 2, -0.12, 0.12, -0.8, 0.12, lime(945), { bev: 0.04, under: true }); b.slab(m.stone, -W / 2, W / 2, 1.7, 1.88, -0.8, 0.14, lime(946), { bev: 0.04, under: true });
      b.quad(m.stone, v3(-W / 2, 0, -0.55), v3(W / 2, 0, -0.55), v3(W / 2, 1.7, -0.55), v3(-W / 2, 1.7, -0.55), new THREE.Color(0xb9a98c)); parapet(G, v3(-W / 2, 1.88, 0.02), v3(W / 2, 1.88, 0.02), 0.5, 947);
    });
    b.within(frame(v3(0, EAVE, -0.35)), () => gable(G, NX - 0.1, RISE, 960, 0));
  });
  b.within(frame(v3(0, 0, (ZW - 0.4 + APSE.z) / 2), Math.PI / 2), () => glazedRoof(G, (ZW - 0.4 - APSE.z) / 2, NX, EAVE, RISE, 970));
}

// ── Innenraum ───────────────────────────────────────

/** Mittelschiff mit Arkaden, Rippengewölbe, leuchtenden Fenstern und Hochaltar: zu sehen durch das offene Hauptportal, begehbar in First Person. */
function buildInside(G: Gotik) {
  const { b, m } = G; if (b.far) { b.quad(m.wood, v3(-0.85, FLOOR, ZW - 0.05), v3(0.85, FLOOR, ZW - 0.05), v3(0.85, FLOOR + 2.9, ZW - 0.05), v3(-0.85, FLOOR + 2.9, ZW - 0.05), new THREE.Color(0x6a4a34)); return; }
  const X = NX - 0.3, zf = ZW - 0.32, warm = new THREE.Color(0xf6e2bd), SPR = 8.6, TOP = 11.35, inner = m.inner, q = (a: V, c: V, d: V, e: V, t = warm) => b.quad(inner, a, c, d, e, t, 1.6), In = { ...G, m: { ...m, ashlar: inner, stone: inner } } as Gotik;
  // Boden im Schachbrett
  const tile = (x0: number, x1: number, z0: number, z1: number, n: number, k: number) => { for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = lerp(x0, x1, i / n), c = lerp(x0, x1, (i + 1) / n), e = lerp(z0, z1, j / k), f = lerp(z0, z1, (j + 1) / k); b.quad(inner, v3(a, FLOOR, f), v3(c, FLOOR, f), v3(c, FLOOR, e), v3(a, FLOOR, e), shade((i + j) % 2 ? 0xf2e4c8 : 0xc9836a, i * 9 + j, 0.08)); } };
  tile(-X, X, APSE.z - 2.4, ZW + 0.05, 8, 34); for (const s of [-1, 1]) { tile(...((s > 0 ? [X, AX] : [-AX, -X]) as P2), APSE.z, ZT, 4, 28); tile(...((s > 0 ? [AX, TX - 0.1] : [-TX + 0.1, -AX]) as P2), CR1, CR0, 5, 8); }
  const bays: Array<[number, number]> = [[ZT, 5], [CR1, 2]];
  for (const s of [-1, 1]) {
    const w = (x: number, z0: number, z1: number, y0: number, y1: number) => { const P = [v3(s * x, y0, z0), v3(s * x, y0, z1), v3(s * x, y1, z1), v3(s * x, y1, z0)]; q(...(s < 0 ? P : [P[1], P[0], P[3], P[2]]) as [V, V, V, V]); };
    w(X, ZT, ZW, FLOOR, TOP); // Turmwand
    for (const [z0, n] of bays) {
      const L = n * BAY, zc = z0 - L / 2, at = (k: number) => (k + 0.5) * BAY - L / 2;
      b.within(frame(v3(s * X, FLOOR, zc), -side(s)), () => {
        gothicWall(In, L, TOP - FLOOR, range(0, n - 1, n - 1).map((k) => ({ x: at(k), y: 0, w: 1.32, h: 5.0, lights: 1 as const, open: true, T: 0.3 })), 1000 + n, { tint: warm });
        for (let k = 0; k < n; k++) b.within(frame(v3(at(k), 6.5, 0.015)), () => { pane(G, 1.1, 3.1, 0.02, (k + n) % 4, m.glassIn); rib(In, ogive(1.14, 3.14, 8), 0.03, 0.05, warm, 5); b.block(inner, 0, 1.3, 0.04, 0.06, 2.6, 0.06, warm, 'y', 0); });
        for (let k = 0; k <= n; k++) { const x = k * BAY - L / 2; b.tube(inner, [v3(x, 0.25, 0.02), v3(x, SPR - FLOOR, 0.02)], [0.09], warm, 7); b.within(frame(v3(x, 0, -0.1)), () => { b.lathe(inner, [[0.34, 0], [0.34, 0.14], [0.27, 0.24], [0.22, 0.3], [0.22, 3.55], [0.27, 3.6], [0.34, 3.85], [0.36, 3.95]], 14, (_a, i) => (i > 5 ? new THREE.Color(0xf0c878) : warm)); }); }
        // Außenwand des Seitenschiffs mit leuchtenden Fenstern
        b.quad(inner, v3(-L / 2, 0, -2.3), v3(L / 2, 0, -2.3), v3(L / 2, 5.6, -2.3), v3(-L / 2, 5.6, -2.3), warm, 1.6); b.quad(inner, v3(-L / 2, 5.3, -2.3), v3(L / 2, 5.3, -2.3), v3(L / 2, 5.3, -0.3), v3(-L / 2, 5.3, -0.3), warm, 1.6);
        for (let k = 0; k < n; k++) b.within(frame(v3(at(k), 1.25, -2.28)), () => pane(G, 1.0, 3.4, 0, (k * 3 + n) % 4, m.glassIn));
      });
    }
    // Querhaus
    const x0 = s * X, x1 = s * (TX - 0.2), f = (z: number, d: number) => { const P = d > 0 === s > 0 ? [v3(x0, FLOOR, z), v3(x1, FLOOR, z), v3(x1, TOP, z), v3(x0, TOP, z)] : [v3(x1, FLOOR, z), v3(x0, FLOOR, z), v3(x0, TOP, z), v3(x1, TOP, z)]; q(...P as [V, V, V, V]); };
    f(CR1 + 0.1, 1); f(CR0 - 0.1, -1); w(TX - 0.2, CR1, CR0, FLOOR, TOP + 1);
    b.within(frame(v3(s * (TX - 0.22), 9.0, CRZ), -side(s)), () => roseGlass(G, 1.45, 0.02, GLASS_CELL.rose, 24, m.glassIn));
    b.quad(inner, ...((s > 0 ? [v3(X, TOP, CR1), v3(TX, TOP, CR1), v3(TX, TOP, CR0), v3(X, TOP, CR0)] : [v3(-TX, TOP, CR1), v3(-X, TOP, CR1), v3(-X, TOP, CR0), v3(-TX, TOP, CR0)]) as [V, V, V, V]), new THREE.Color(0x6f9fd0), 1.6);
  }
  // Westwand von innen
  q(v3(X, FLOOR, zf), v3(0.9, FLOOR, zf), v3(0.9, TOP, zf), v3(X, TOP, zf)); q(v3(-0.9, FLOOR, zf), v3(-X, FLOOR, zf), v3(-X, TOP, zf), v3(-0.9, TOP, zf)); q(v3(0.9, FLOOR + 2.95, zf), v3(-0.9, FLOOR + 2.95, zf), v3(-0.9, TOP, zf), v3(0.9, TOP, zf));
  for (const s of [-1, 1]) { const P = [v3(s * 0.86, FLOOR, zf), v3(s * 0.86, FLOOR, ZW), v3(s * 0.86, FLOOR + 2.95, ZW), v3(s * 0.86, FLOOR + 2.95, zf)]; q(...(s < 0 ? P : [P[1], P[0], P[3], P[2]]) as [V, V, V, V]); }
  b.within(frame(v3(0, 9.0, zf - 0.03), Math.PI), () => roseGlass(G, 1.7, 0, GLASS_CELL.rose, 28, m.glassIn));
  // Rippengewölbe: himmelblau mit goldenen Sternen
  const arc = archLine(X * 2, 'point', 12).map((p): P2 => [p.x, SPR + (p.y / (X * 1.732)) * (TOP - SPR + 0.1)]), z0 = APSE.z, blue = new THREE.Color(0x6f9fd0), rings = [...range(0, 1, 2).map((k) => lerp(ZW - 0.3, ZT, k)), ...range(1, 5, 4).map((k) => ZT - k * BAY), CR1, CR1 - BAY, z0];
  b.grid(inner, range(0, 12, 12), rings.map((_, i) => i), (i, j) => ({ p: v3(arc[i][0], arc[i][1], rings[j]), uv: [i * 0.3, rings[j] / 1.6], c: blue }), { flip: true });
  for (const z of rings) rib(In, arc, z, 0.09, warm, 5);
  for (let j = 0; j < rings.length - 1; j++) { for (const d of [0, 1]) b.tube(inner, arc.map(([x, y], i) => v3(x, y - 0.02, lerp(rings[j], rings[j + 1], d ? i / 12 : 1 - i / 12))), [0.055], warm, 4); b.blob(m.innerGold, v3(0, arc[6][1] - 0.08, (rings[j] + rings[j + 1]) / 2), 0.17, 0.07, 0.17, new THREE.Color(GILT), j, 1, 0, 10, 4); for (let k = 0; k < 10; k++) { const i = 1 + Math.floor(hash01(j * 31 + k) * 10), u = hash01(j * 17 + k * 3), p = v3(lerp(arc[i][0], arc[i + 1][0], u), lerp(arc[i][1], arc[i + 1][1], u) - 0.03, lerp(rings[j], rings[j + 1], hash01(j * 7 + k * 5))); b.blob(m.innerGold, p, 0.04, 0.04, 0.04, new THREE.Color(GILT), k, 1, 0, 4, 2); } }
  // Chorschluss
  fiveSides(b, APSE, NX - 0.22, FLOOR, Math.PI, (w0, k) => {
    b.quad(inner, v3(w0 / 2, 0, 0), v3(-w0 / 2, 0, 0), v3(-w0 / 2, SPR + 0.6 - FLOOR, 0), v3(w0 / 2, SPR + 0.6 - FLOOR, 0), warm, 1.6);
    b.within(frame(v3(0, 3.4, -0.03), Math.PI), () => pane(G, 0.98, 4.6, 0, (k + 4) % 4, m.glassIn)); b.within(frame(v3(0, 0.9, -0.03), Math.PI), () => pane(G, 0.7, 2.0, 0, (k + 5) % 4, m.glassIn));
    b.tri(inner, v3(w0 / 2, SPR + 0.6 - FLOOR, 0), v3(-w0 / 2, SPR + 0.6 - FLOOR, 0), v3(0, TOP - FLOOR + 0.05, -(NX - 0.22) * Math.cos(HALF)), blue, 1.6);
  });
  for (let k = -3; k <= 2; k++) { const a = Math.PI + (k + 0.5) * STEP; b.tube(inner, [pol(a, NX - 0.26, FLOOR), pol(a, NX - 0.26, SPR + 0.6), v3(0, TOP - 0.02, 0)].map((p) => p.add(APSE)), [0.08], warm, 6); }
  // Schildwand zwischen Mittelschiffgewölbe und Chorgewölbe
  for (let i = 0; i < 12; i++) { const y = (x: number) => TOP - (TOP - SPR - 0.6) * (Math.abs(x) / (NX - 0.22)) - 0.05; b.quad(inner, v3(arc[i][0], y(arc[i][0]), z0), v3(arc[i + 1][0], y(arc[i + 1][0]), z0), v3(arc[i + 1][0], arc[i + 1][1] + 0.05, z0), v3(arc[i][0], arc[i][1] + 0.05, z0), blue, 1.6); }
  // Hochaltar mit goldenem Aufsatz und Kerzen
  b.within(frame(v3(0, FLOOR, APSE.z + 0.2)), () => {
    for (let i = 0; i < 3; i++) b.slab(inner, -1.8 + i * 0.25, 1.8 - i * 0.25, i * 0.16, (i + 1) * 0.16, -1.5, 1.5 - i * 0.3, shade(0xf2e4c8, i), { bev: 0.02 });
    b.slab(inner, -0.95, 0.95, 0.48, 1.42, -0.55, 0.1, new THREE.Color(0xfbf3e0), { bev: 0.02 }); b.slab(inner, -1.05, 1.05, 1.42, 1.52, -0.62, 0.18, new THREE.Color(0xfffaf0), { bev: 0.02, under: true });
    for (const [x, h] of [[-0.62, 1.6], [0, 2.3], [0.62, 1.6]] as const) { b.within(frame(v3(x, 1.52, -0.42)), () => { const L = ogive(0.58, h, 6); for (let i = 1; i < L.length - 2; i++) b.quad(m.innerGold, v3(L[i][0], 0, 0), v3(L[i + 1][0], 0, 0), v3(L[i + 1][0], L[i + 1][1], 0), v3(L[i][0], L[i][1], 0), new THREE.Color(GILT)); rib(G, L, 0.01, 0.035, new THREE.Color(0xe0a840), 5, m.innerGold); statue({ ...G, m: { ...m, stone: inner, gold: m.innerGold } }, frame(v3(0, 0.08, 0.1)), h * 0.55, 1100 + Math.round(x * 5), x === 0); finial(G, v3(0, h, 0), 0.24, 3, m.innerGold, new THREE.Color(GILT)); }); }
    for (const x of [-0.85, -0.45, 0.45, 0.85]) { b.beam(m.innerGold, v3(x, 1.52, 0.0), v3(x, 1.72, 0.0), 0.09, 0.09, new THREE.Color(GILT), { w1: 0.05, h1: 0.05, bevel: 0 }); b.beam(inner, v3(x, 1.72, 0), v3(x, 2.05, 0), 0.045, 0.045, new THREE.Color(0xfff6e0), { bevel: 0 }); b.blob(m.glassIn, v3(x, 2.12, 0), 0.02, 0.055, 0.02, new THREE.Color(0xffe080), 1, 1, 0, 6, 4); }
    b.slab(inner, -0.34, 0.34, 0.5, 1.53, 0.1, 0.13, new THREE.Color(0xb8362e), { bev: 0 });
  });
}

// ── Glocken ─────────────────────────────────────────
interface Bell { x: number; z: number; r: number; from: number; pace: number }
/** Große Glocke links, zwei kleinere rechts; sie setzen nacheinander ein und pendeln einzeln aus. */
const BELLS: Bell[] = [{ x: -TW.x, z: TW.z, r: 0.82, from: 0, pace: 2.5 }, { x: TW.x - 0.58, z: TW.z, r: 0.45, from: 2.5, pace: 3.3 }, { x: TW.x + 0.58, z: TW.z, r: 0.45, from: 4, pace: 3.55 }];
const RING = 44;
const swing = (q: Bell, t: number) => { const c = cycle(t, RING, 6) - q.from; return c < 0 || c > 22 ? 0 : 0.6 * smoothstep(c, 0, 4) * (1 - smoothstep(c, 12, 22)) * Math.sin(c * q.pace); };
export function buildBell({ b, m }: Gotik, r: number) {
  const c = new THREE.Color(0xe0a850), P: P2[] = [[0.001, -0.18], [0.34, -0.2], [0.5, -0.3], [0.56, -0.6], [0.62, -1.1], [0.76, -1.45], [0.98, -1.68], [1.0, -1.76], [0.9, -1.76], [0.56, -1.2], [0.001, -0.5]];
  b.lathe(m.bronze, P.map(([x, y]): P2 => [x * r, y * r]), 28, (_a, k) => (k === 5 || k === 7 ? c.clone().multiplyScalar(1.12) : c));
  if (!b.far) for (const y of [-0.62, -1.4]) b.lathe(m.bronze, [[(y < -1 ? 0.73 : 0.565) * r, (y + 0.03) * r], [(y < -1 ? 0.79 : 0.6) * r, y * r], [(y < -1 ? 0.77 : 0.57) * r, (y - 0.04) * r]], 28, () => c);
  b.block(m.wood, 0, 0, 0, r * 2.1, r * 0.34, r * 0.34, shade(OAK, 5), 'x', 0); for (const x of [-0.2, 0.2]) b.block(m.bronze, x * r, -0.1 * r, 0, r * 0.1, r * 0.4, r * 0.4, c, 'y', 0);
  b.beam(m.bronze, v3(0, -0.5 * r, 0), v3(0, -1.8 * r, 0), r * 0.08, r * 0.08, new THREE.Color(0x9a8a78), { bevel: 0 }); b.blob(m.bronze, v3(0, -1.8 * r, 0), r * 0.16, r * 0.18, r * 0.16, new THREE.Color(0x9a8a78), 1, 1, 0, 8, 5);
}

const spec = (kit: BauKit, day?: DaylightState): AntikYard => ({
  key: 'kathedrale-1', distance: 105,
  moving: [
    ...BELLS.map((q, i) => ({ name: `glocke${i}`, at: v3(q.x, 15.75, q.z), build: (_t: unknown, a: Antik) => buildBell(gotik(kit, a, day), q.r), move: (o: THREE.Object3D, t: number) => { o.rotation.x = swing(q, t); } })),
    { name: 'hahn', at: v3(0, FLECHE.top + 0.1, CRZ), build: (_t, a) => buildCock(gotik(kit, a, day)), move: (o, t) => { o.rotation.y = 0.5 + 0.7 * Math.sin(t * 0.17) + 0.22 * Math.sin(t * 0.61 + 1); } },
  ],
  fill: (_t, a) => {
    a.b.lean = true;
    const G = gotik(kit, a, day), line = (z0: number, ks: number[]) => ks.map((k) => z0 - k * BAY);
    buildWest(G); buildTransept(G); buildChoir(G); buildFleche(G); buildInside(G);
    for (const s of [-1, 1]) { buildSide(G, s, ZT, 5, 100 + s * 30, line(ZT, [1, 2, 3, 4])); buildSide(G, s, CR1, 2, 200 + s * 30, line(CR1, [1, 2])); }
  },
});

export const kathedraleModel = (kit: BauKit, far = false, day?: DaylightState): THREE.Group => antikModel(kit, far, spec(kit, day), day);

/** Kathedrale fürs Spiel: Glocken, Hahn, Tauben und nachts das Licht der bunten Fenster. */
export function buildKathedrale(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit, daylight));
  addStainedGlassNightLight(g, daylight, anims, { seed: 5, lights: [
    { x: 0, y: 8.5, z: ZF + 4.6, color: 0xffc070, intensity: 7, range: 17 }, { x: 8.4, y: 7.5, z: 4, color: 0xffb45c, intensity: 5, range: 14 }, { x: -8.4, y: 7.5, z: 4, color: 0xffb45c, intensity: 5, range: 14 },
  ] });
  addCirclingDoves(g, daylight, anims, { centerY: 21, centerZ: 4, radiusX: 9, radiusZ: 10.5, count: 9, seed: 5 });
  return g;
}

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const KATHEDRALE_WORK: WorkSpot[] = [
  { at: [2.5, 14.35], y: FLOOR, face: 0, job: 'begrüßt die Besucher vor dem Hauptportal', path: [[2.5, 18], [2.5, 14.35]] },
];
