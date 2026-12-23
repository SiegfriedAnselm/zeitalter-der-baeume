// Flur des Mittelalters (Gruppe 5.3), Teil der Tabelle `mapPlots` in src/data/map.ts: Dreifelderwirtschaft in schmalen Gewannstreifen mit
// Rainen dazwischen (Roggen, Weizen, Erbsen, Hafer, Brache mit Räderpflug), Rinderweiden mit Fachwerkstall, Heide mit Wacholder,
// Hürdenpferch und Schäferkarren, Pferdekoppeln mit weißem Zaun. Die Weiden sind leer bis Phase 6.8. Meter, Vorderseite +Z zur Stadt.
import * as THREE from 'three';
import type { MapPlot } from '../../data/map';
import { corners, EAR, field, flowers, GOLD, GREEN, soil } from './acker';
import type { AntikYard } from './antikhof';
import { hurdle } from './jungstein';
import { hash01, type BauKit } from './kit';
import { crop, furrows, hayRack, haystack, stook } from './landbau';
import { harrow, heather, juniper, shepherdCart, stoneTrough, timberShed, wheelPlough, type Hof } from './landgut';
import { mittel, OAK, OAK_LIGHT } from './mittelalter';
import { leafTree } from './natur';
import { frame, GREEN as PAINT, shade, soft, TAU, v3, WHITE } from './teile';
import { boulder } from './urzeit';
import { along, CAPS, gateLeaf, pasture, pond, railFence, trail, worn, type RailStyle } from './weide';

const { lerp, smoothstep } = THREE.MathUtils;

export type MittelKind = 'rye' | 'strips' | 'fallow' | 'oats' | 'cows' | 'cows2' | 'heath' | 'heath2' | 'horses' | 'horses2';
type Fill = (h: Hof, w: number, d: number) => void;
type Rim = (a: number) => number;

const RYE = [0xd6ac5a, 0xc69a48, 0xe2bc70, 0xb88c40], RYE_EAR = [0xe8c06a, 0xd8ac54, 0xf2d084, 0xcc9e4a];
export const OAT = [0xd2b65c, 0xc4aa52, 0xdcc46e, 0xb4a850], OAT_EAR = [0xf0d288, 0xe4c46e, 0xf6e0a0, 0xd8be66];
const PEA = [0x6f9c4c, 0x86b05a, 0x5f8c44], CLOVER = [0x5f9440, 0x74a64c, 0x528438];
const WHITE_RAIL: RailStyle = { post: PAINT, cap: WHITE, rails: [0.5, 0.92, 1.34], rail: WHITE, h: 1.42, gap: 2.4 };

/** Streifen Nr. `i` von `n` (von hinten nach vorn) mit einem Grasrain von 0,7 m dazwischen. */
const strip = (all: (x: number, z: number) => number, d: number, n: number, i: number) => {
  const H = d / n, z0 = -d / 2 + i * H + (i ? 0.35 : 0), z1 = -d / 2 + (i + 1) * H - (i < n - 1 ? 0.35 : 0);
  // Gewannstreifen sind leicht geschwungen: So kam das Gespann beim Wenden herum
  const bow = (x: number) => 0.35 * Math.sin(x * 0.13 + 0.6);
  return { z0, z1, inside: (x: number, z: number) => Math.min(all(x, z), z - z0 - (i ? bow(x) : 0), z1 + (i < n - 1 ? bow(x) : 0) - z) };
};
/** Stoppeln in Reihen. */
function stubble({ t }: Hof, w: number, z0: number, z1: number, inside: (x: number, z: number) => number, tones: number[], n: number, seed: number) {
  for (let i = 0; i < (t.hi ? n : n / 20); i++) { const s = seed + i * 4, x = (hash01(s) - 0.5) * w, z = lerp(z0, z1, hash01(s + 1)), a = hash01(s + 2) * TAU; if (inside(x, z) > 0.1) t.blade(t.m.straw, v3(x, 0.04, z), v3(Math.sin(a) * 0.2, 1, Math.cos(a) * 0.2).normalize(), 0.13 + hash01(s + 3) * 0.09, t.hi ? 0.02 : 0.2, v3(Math.cos(a), 0.2, -Math.sin(a)), shade(tones[i % tones.length], s, 0.12), 0.7, 1.1); }
}
/** Bodendecker (Klee, Erbsen): niedrige Blätter mit Blüten. */
function cover({ t }: Hof, w: number, z0: number, z1: number, inside: (x: number, z: number) => number, tones: number[], bloom: number[], n: number, h: number, seed: number) {
  const up = v3(0, 1, 0);
  for (let i = 0; i < (t.hi ? n : n / 22); i++) {
    const s = seed + i * 5, x = (hash01(s) - 0.5) * w, z = lerp(z0, z1, hash01(s + 1)), a = hash01(s + 2) * TAU;
    if (inside(x, z) < 0.15) continue;
    const H = h * (0.6 + hash01(s + 3) * 0.7), f = soft(x * 0.6 + 40, z * 0.6 + 40, 821);
    t.blade(t.m.plant, v3(x, 0.03, z), v3(Math.sin(a) * 0.8, 1, Math.cos(a) * 0.8).normalize(), H, t.hi ? H * 0.42 : 0.42, v3(Math.sin(a), 0.7, Math.cos(a)), shade(tones[i % tones.length], s, 0.14).multiplyScalar(0.85 + 0.25 * f), 0.7, 1.15, up);
    if (i % 5 || f < 0.42) continue;
    const c = shade(bloom[Math.floor(soft(x * 0.35 + 70, z * 0.35 + 70, 822) * 0.999 * bloom.length)], s, 0.1), p = v3(x, 0.03 + H, z);
    if (!t.hi) { t.b.blob(t.m.plant, p, 0.1, 0.06, 0.1, c, i, 1, 0, 5, 3); continue; }
    for (let k = 0; k < 4; k++) { const e = (k / 4) * TAU + i; t.blade(t.m.plant, p, v3(Math.sin(e) * 0.7, 0.7, Math.cos(e) * 0.7).normalize(), 0.055, 0.045, up, c, 0.95, 1.1); }
  }
}
const rectRim = (w: number, d: number): { rim: Rim; R: number; hw: number; hd: number } => { const hw = w / 2 - 0.35, hd = d / 2 - 0.35, p = 7; return { hw, hd, R: Math.hypot(hw, hd), rim: (a) => Math.pow(Math.pow(Math.abs(Math.sin(a)) / hw, p) + Math.pow(Math.abs(Math.cos(a)) / hd, p), -1 / p) }; };
/** Zaun rundum mit einer Lücke von `gw` Metern am Winkel `gate`, darin ein offener Gatterflügel. */
function fence({ t, a }: Hof, q: ReturnType<typeof rectRim>, gate: number, gw: number, st: RailStyle, seed: number, leaf: number) {
  const g = gw / q.hd, p = v3(q.rim(gate - g / 2) * Math.sin(gate - g / 2) + 0.1, 0, q.rim(gate - g / 2) * Math.cos(gate - g / 2));
  railFence(t, a.bronze, along(q.rim, gate + g / 2, gate - g / 2 + TAU), (q.hw + q.hd) * 4 - gw - 1.2, st, seed);
  gateLeaf(t, a.bronze, p, 0.9, gw - 0.2, st.h - 0.15, seed + 9, leaf);
}
export const MITTEL_FILL: Record<MittelKind, Fill> = {
  // Winterfeld: Roggen, hinten und vorn noch auf dem Halm, der Streifen dazwischen ist geschnitten
  rye(h, w, d) {
    const { t } = h, all = field(w, d, 2101), S = [0, 1, 2].map((i) => strip(all, d, 3, i));
    soil(t, w, d, all, 0xac8a58);
    for (const i of [0, 2]) crop(t, [-w / 2, Math.max(-d / 2, S[i].z0 - 0.5), w / 2, Math.min(d / 2, S[i].z1 + 0.5)], S[i].inside, { h: 1.42, density: 40, stem: RYE, ear: RYE_EAR, seed: 210000 + i * 5000, row: 0.27, striped: true });
    furrows(t, [-w / 2, S[1].z0, w / 2, S[1].z1], S[1].inside, 0.5, 0.05, 2103, 0xc4a068);
    stubble(h, w, S[1].z0, S[1].z1, S[1].inside, RYE, 3200, 212000);
    for (let i = 0; i < 10; i++) stook(t, v3((i - 4.5) * (w / 11), 0.05, (S[1].z0 + S[1].z1) / 2 + (i % 2 ? 0.9 : -0.9)), i, 5, 2130 + i * 37);
    flowers(t, w, d, S[2].inside, 380, 1.4, 213000);
    corners(t, w, d, 2190);
  },
  // Sommerfeld: junges Korn, blühende Erbsen, reifer Weizen
  strips(h, w, d) {
    const { t } = h, all = field(w, d, 2201), S = [0, 1, 2].map((i) => strip(all, d, 3, i));
    soil(t, w, d, all, 0xa67c50);
    crop(t, [-w / 2, -d / 2, w / 2, S[0].z1 + 0.5], S[0].inside, { h: 1.05, density: 38, stem: GOLD, ear: EAR, seed: 220000, row: 0.27, striped: true });
    furrows(t, [-w / 2, S[1].z0, w / 2, S[1].z1], S[1].inside, 0.66, 0.1, 2203, 0x9c7850);
    cover(h, w, S[1].z0, S[1].z1, S[1].inside, PEA, [0xf6ece8, 0xe28cae, 0xc86a9c], 6200, 0.34, 221000);
    crop(t, [-w / 2, S[2].z0 - 0.5, w / 2, d / 2], S[2].inside, { h: 0.6, density: 40, stem: GREEN, ear: GREEN, seed: 222000, ears: false, row: 0.28, striped: true });
    corners(t, w, d, 2290);
  },
  // Brache: Klee und Blumen erholen den Boden, der Räderpflug hat schon mehr als die Hälfte umgebrochen
  fallow(h, w, d) {
    const { t } = h, all = field(w, d, 2301), cut = w * 0.27, done = (x: number, z: number) => Math.min(all(x, z), cut - x + Math.sin(z * 0.4) * 0.3), rest = (x: number, z: number) => Math.min(all(x, z), x - cut - 0.2 - Math.sin(z * 0.4) * 0.3);
    soil(t, w, d, done, 0x9a7a50); soil(t, w, d, rest, 0x8e9248);
    furrows(t, [-w / 2, -d / 2, cut + 0.4, d / 2], done, 0.62, 0.17, 2302, 0x9c7048);
    cover(h, w, -d / 2, d / 2, rest, CLOVER, [0xf6e8f0, 0xd67ab0, 0xf4d24a, 0xe8583a], 17000, 0.17, 231000);
    wheelPlough(h, v3(cut + 0.2, 0.05, d * 0.12), Math.PI / 2, 2303);
    harrow(h, frame(v3(cut + 2.4, 0.03, d / 2 - 2.6), 0.4), 2304);
    for (let i = 0; i < 9; i++) boulder(t, v3(-w / 2 + 1.7 + (hash01(i * 3 + 2301) - 0.5) * 1.6, 0.1 + (i > 5 ? 0.22 : 0), d / 2 - 1.5 + (hash01(i * 3 + 2302) - 0.5) * 1.1), 0.3, 0.22, 0.27, 2310 + i);
    corners(t, w, d, 2390);
  },
  // Hafer: hell und silbrig, mit einer Gasse für die Schnitter
  oats(h, w, d) {
    const { t } = h, all = field(w, d, 2401), path = (x: number, z: number) => Math.abs(x + 3 - Math.sin(z * 0.28) * 0.8) - 0.55, inside = (x: number, z: number) => Math.min(all(x, z), path(x, z));
    soil(t, w, d, all, 0xa88c58);
    crop(t, [-w / 2, -d / 2, w / 2, d / 2], inside, { h: 0.98, density: 36, stem: OAT, ear: OAT_EAR, seed: 240000, row: 0.27, striped: true });
    flowers(t, w, d, inside, 420, 0.98, 241000);
    haystack(t, h.x, v3(w / 2 - 1.9, 0, d / 2 - 1.8), 0.9, 1.9, 2430);
    corners(t, w, d, 2490);
  },
  cows: (h, w, d) => cowPasture(h, w, d, 1),
  cows2: (h, w, d) => cowPasture(h, w, d, -1),
  heath: (h, w, d) => heath(h, w, d, 1),
  heath2: (h, w, d) => heath(h, w, d, -1),
  horses: (h, w, d) => horsePaddock(h, w, d, 1),
  horses2: (h, w, d) => horsePaddock(h, w, d, -1),
};

/** Rinderweide: Fachwerkstall, Tränkteich, Heuraufe, alte Eiche; `s` spiegelt. */
function cowPasture(h: Hof, w: number, d: number, s: 1 | -1) {
  const { t, x } = h, q = rectRim(w, d), { hw, hd, rim, R } = q, seed = s > 0 ? 2500 : 2600, gate = s * -0.3, G = v3(Math.tan(gate) * hd, 0, hd);
  const box = { x0: s > 0 ? -hw + 1.4 : hw - 9.8, x1: s > 0 ? -hw + 9.8 : hw - 1.4, z0: -hd + 0.6, z1: -hd + 4.0 }, sx = (box.x0 + box.x1) / 2, P = v3(s * hw * 0.42, 0, hd * 0.1), K = v3(-s * hw * 0.3, 0, hd * 0.12), oak = v3(s * (hw - 3.4), 0, -hd + 3.4);
  const bare = (px: number, pz: number) => (Math.max(Math.abs(px) - w / 2, Math.abs(pz) - d / 2) > -0.1 ? 0 : Math.max(trail(px, pz, G.x, G.z + 0.6, K.x + 1.6 * s, K.z, 0.7), trail(px, pz, K.x, K.z, sx, box.z1 + 0.8, 0.7), worn(px, pz, sx, box.z1 + 0.8, 5, 1.6), worn(px, pz, K.x, K.z, 2.6, 1.7) * 0.9, trail(px, pz, K.x, K.z, P.x - s * 2.4, P.z, 0.5) * 0.85, worn(px, pz, P.x, P.z, 3.6, 2.7) * 0.75, worn(px, pz, oak.x, oak.z, 2.6, 2.4) * 0.6));
  pasture(t, R, rim, bare, 14500, seed);
  timberShed(h, box, 2.35, { bays: 3, rise: 2.2, seed: seed + 10, roof: s > 0 ? 'tile' : 'shingle' });
  hayRack(t, x, frame(K, s * 0.3), 2.6, seed + 20);
  pond(t, P.clone().setY(0.045), 2.3, 1.5, seed + 30);
  leafTree(t, oak, 7.4, 2.9, 2550, { leaves: 3000, farLeaves: 260 });
  for (let i = 0; i < 3; i++) boulder(t, v3(s * (hw * 0.12 + i * 0.7), 0.2, -hd * 0.45 + (i % 2) * 0.6), 0.5 - i * 0.08, 0.34, 0.42, seed + 60 + i, { moss: 0.4 });
  fence(h, q, gate, 2.8, CAPS.rough, seed + 70, OAK_LIGHT);
}
/** Heide: Kraut, Wacholder, Findlinge, Trampelpfade, in der Mitte der Hürdenpferch mit Schäferkarren. */
function heath(h: Hof, w: number, d: number, s: 1 | -1) {
  const { t, x } = h, q = rectRim(w, d), seed = s > 0 ? 2700 : 2800, F = v3(s * -w * 0.2, 0, d * 0.06), FR = 4.1, inside = field(w, d, seed);
  const path = (px: number, pz: number) => Math.max(trail(px, pz, F.x + s * 3, d / 2, F.x + s * 2.4, F.z + 3.2, 0.6), trail(px, pz, F.x + s * 3.8, F.z - 1, s * w * 0.4, -d * 0.36, 0.6), trail(px, pz, s * w * 0.4, -d * 0.36, s * w * 0.46, d * 0.2, 0.55)), ring = (px: number, pz: number) => 1 - smoothstep(Math.hypot(px - F.x, pz - F.z), FR - 0.6, FR + 0.7);
  const bare = (px: number, pz: number) => (inside(px, pz) < 0.1 ? 0 : Math.max(path(px, pz), ring(px, pz) * 0.55));
  pasture(t, q.R, (a) => q.rim(a) - 0.6, bare, 8200, seed);
  heather(t, 560, (i) => { const px = (hash01(seed + i * 3) - 0.5) * w, pz = (hash01(seed + i * 3 + 1) - 0.5) * d; return inside(px, pz) < 0.4 || bare(px, pz) > 0.12 || Math.hypot(px - F.x, pz - F.z) < FR + 0.6 || soft(px * 0.28 + 30, pz * 0.28 + 30, 831) < 0.4 ? null : v3(px, 0, pz); }, seed + 100);
  const J: Array<[number, number, number]> = [[0.4, 0.3, 3.4], [0.33, 0.37, 2.4], [0.1, -0.38, 3.8], [0.2, -0.32, 2.7], [-0.42, -0.36, 3.2], [-0.35, 0.4, 2.2], [0.44, -0.12, 2.9]];
  J.forEach(([u, v, H], i) => juniper(t, v3(s * u * w, 0, v * d), H, H * 0.2, seed + i * 17));
  for (let i = 0; i < 6; i++) boulder(t, v3(s * (0.16 + 0.05 * (i % 3)) * w + hash01(seed + i) * 1.4, 0.22, d * (0.2 + 0.06 * Math.floor(i / 3)) + hash01(seed + i + 9)), 0.62 - i * 0.05, 0.42 - i * 0.03, 0.52, seed + 200 + i, { moss: 0.5 });
  // Hürdenpferch mit einer offenen Hürde
  hurdle(x, (k) => { const a = lerp(0.95, 0.55 + TAU, k) * s; return v3(F.x + Math.sin(a) * FR, 0, F.z + Math.cos(a) * FR); }, TAU * FR * 0.93, 1.05, seed + 300);
  const g = 0.55 * s, p = v3(F.x + Math.sin(g) * FR, 0, F.z + Math.cos(g) * FR);
  hurdle(x, (k) => p.clone().add(v3(s * 0.25 * k, 0, 1.55 * k)), 1.55, 1.0, seed + 320);
  hayRack(t, x, frame(v3(F.x - s * 0.8, 0, F.z - 0.9), 0.4), 2.0, seed + 330);
  shepherdCart(h, frame(v3(F.x - s * 2.4, 0, F.z + FR + 1.5), s * 1.25), seed + 340);
}
/** Pferdekoppel: grüner Zaun mit weißen Riegeln, Unterstand, Steintrog, Eiche, Sprungstangen. */
function horsePaddock(h: Hof, w: number, d: number, s: 1 | -1) {
  const { t } = h, { b, m } = h.M, q = rectRim(w, d), { hw, hd, rim, R } = q, seed = s > 0 ? 2900 : 3000, gate = s * 0.25, G = v3(Math.tan(gate) * hd, 0, hd), wide = w > 25;
  const L = wide ? 7.6 : 5.6, box = { x0: s > 0 ? -hw + 1.2 : hw - 1.2 - L, x1: s > 0 ? -hw + 1.2 + L : hw - 1.2, z0: -hd + 0.5, z1: -hd + 3.7 }, sx = (box.x0 + box.x1) / 2, T = v3(-s * hw * 0.5, 0, hd * 0.42), oak = v3(s * (hw - 3), 0, -hd + 3.1);
  // Der Rundlauf am Zaun ist kahl galoppiert
  const track = (px: number, pz: number) => { const e = Math.pow(Math.pow(Math.abs(px) / (hw - 2.6), 4) + Math.pow(Math.abs(pz) / (hd - 2.6), 4), 0.25); return (1 - smoothstep(Math.abs(e - 1) * Math.min(hw, hd), 0.6, 1.6)) * 0.85; };
  const bare = (px: number, pz: number) => (Math.max(Math.abs(px) - w / 2, Math.abs(pz) - d / 2) > -0.1 ? 0 : Math.max(track(px, pz), trail(px, pz, G.x, G.z + 0.6, G.x * 0.6, hd * 0.2, 0.7), worn(px, pz, sx, box.z1 + 0.8, L * 0.6, 1.5), worn(px, pz, T.x, T.z, 2.2, 1.4) * 0.9));
  pasture(t, R, rim, bare, wide ? 13500 : 8500, seed);
  timberShed(h, box, 2.5, { bays: wide ? 3 : 2, rise: 2.0, seed: seed + 10, roof: s > 0 ? 'shingle' : 'tile' });
  stoneTrough(h, frame(T, s * 0.15), 2.4, 0.8, 0.6, seed + 20, 0.5);
  leafTree(t, oak, 7.0, 2.7, seed + 50, { leaves: 3000, farLeaves: 260 });
  // Sprungstangen in der Mitte
  for (const [i, X] of (wide ? [-1.5, 4.5] : [1]).entries()) b.within(frame(v3(s * X, 0, hd * 0.02 - i * 1.6), 0.3 - i * 0.7), () => { for (const e of [-1, 1]) { b.beam(m.wood, v3(e * 1.6, 0, -0.35), v3(e * 1.6, 0.85, 0.1), 0.09, 0.09, shade(OAK, seed + e), { bevel: 0.1 }); b.beam(m.wood, v3(e * 1.6, 0, 0.35), v3(e * 1.6, 0.85, -0.1), 0.09, 0.09, shade(OAK, seed + e + 4), { bevel: 0.1 }); } for (const y of [0.66]) for (let k = 0; k < 6; k++) b.beam(m.wood, v3(-1.8 + k * 0.6, y, 0), v3(-1.2 + k * 0.6, y, 0), 0.1, 0.1, new THREE.Color(k % 2 ? 0xc8452c : WHITE), { bevel: 0.25, ends: k === 0 || k === 5 }); });
  fence(h, q, gate, 2.8, WHITE_RAIL, seed + 70, WHITE);
}

export const mittelSpec = (kit: BauKit, kind: MapPlot['kind'] & MittelKind, w: number, d: number): AntikYard => ({ key: `flur-${kind}-${w}x${d}`, distance: 46, fill: (t, a) => MITTEL_FILL[kind]({ t, a, M: mittel(kit, a), x: a.x }, w, d) });
