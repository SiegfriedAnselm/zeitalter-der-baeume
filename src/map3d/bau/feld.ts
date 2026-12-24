// Feld (Epoche 2, r_field): Emmer in allen drei Zuständen. Hinten wogt das reife Korn mit Mohn und Kornblumen, davor wird gerade geschnitten
// (Stoppeln, Garbenhocken, Sicheln), vorn sprießt die neue Saat in bewässerten Furchen, rechts steht halbhohes grünes Getreide. Im Korn wacht eine
// Vogelscheuche. Rechts liegt der Dreschplatz mit dem Saatgutspeicher auf Pfählen (zehn Körner bleiben immer liegen), Reibstein und Wasserrinne.
// Rundherum Flechtzaun, vorn eine niedrige Feldsteinmauer mit Tor. Alles in Metern (Fußabdruck 9,9 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { daubDots, daubStripe, daubWall, doorFrame, hurdle, jung, lashing, log, POLE, pot, roundWall, SPLIT, stalk, thatch, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, feather, flicker, PAINT_WHITE, torch, torchFlames } from './krieger';
import { dryWall, forkPost, sheaf, torchGlow } from './lager';
import { blowWind, crop, furrows, litter, ridges, still, stook, trough, WATER, waterYoke } from './landbau';
import { bush, leaf } from './natur';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { basket, boulder, dressYard, flatStone, OCHRE, peeled, pouch, STRAW, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 9.9;
/** Umriss des Felds: ein Viereck mit runden Ecken, von Hand abgesteckt. */
const fence = (a: number) => 8.9 - 0.58 * Math.cos(a * 4 + 0.2) + 0.1 * Math.sin(a * 3 + 1);
const rim = (a: number) => fence(a) + 0.15 + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 521) - 0.5) * 0.5;
const GATE = 0.32, GATE_W = 0.13; // Winkel und halbe Öffnung des Tors
const STORE = v3(5.5, 0, -1.2), YARD = { x: 5.0, z: 1.15 };
const TORCHES = [-0.19, 0.19].map((d) => pol(GATE + d, fence(GATE + d) - 0.35, 0)), FLAG = v3(3.05, 0, 3.7);
const CROW = v3(-3.4, 0, -3.4), POST = 1.15;

const GOLD = [0xf2c04e, 0xe8ae3e, 0xf8d06a, 0xdca03a], EAR = [0xffd468, 0xf6bf4c, 0xffe08a, 0xeeb046], GREEN = [0x8fb048, 0x7ba23e, 0xa3bf58];

// ── Aufteilung ──────────────────────────────────────
const round = (x: number, z: number) => fence(Math.atan2(x, z)) - 0.45 - Math.hypot(x, z);
const wobble = (x: number, z: number, n: number) => (soft(x * 0.9 + 30, z * 0.9 + 30, n) - 0.5) * 0.35;
/** Abstand zum Dreschplatz und zum Weg vom Tor dorthin. */
const work = (x: number, z: number) => {
  const oval = (Math.hypot((x - YARD.x) / 3.35, (z - YARD.z) / 3.9) - 1) * 3.4, g = pol(GATE, 9, 0), k = THREE.MathUtils.clamp((g.z - z) / (g.z - 3), 0, 1), px = lerp(g.x, 3.9, k);
  return Math.min(oval, z > 2.5 ? Math.abs(x - px) - 0.72 : 9);
};
const ripe = (x: number, z: number) => Math.min(round(x, z), work(x, z), 0.95 - z + wobble(x, z, 531));
const stubble = (x: number, z: number) => Math.min(round(x, z), work(x, z), z - 1.0, 4.35 - z, 9 - x);
const sprout = (x: number, z: number) => Math.min(round(x, z), work(x, z), z - 5.0, 3.6 - x);
const young = (x: number, z: number) => Math.min(round(x, z), work(x, z), x - 3.8, z - 4.6);

// ── Halme, Saat, Blumen ─────────────────────────────

function buildCrops(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  crop(t, [-8.9, -8.9, 8.9, 1.2], ripe, { h: 1.12, density: 57, stem: GOLD, ear: EAR, seed: 60000, row: 0.23 });
  crop(t, [3.7, 4.5, 8, 8.2], young, { h: 0.62, density: 52, stem: GREEN, ear: GREEN, seed: 61000, ears: false, row: 0.26 });
  // Mohn, Kornblumen und Kamille zwischen dem Korn, vor allem am Rand
  for (let i = 0; i < (hi ? 210 : 60); i++) {
    const s = 61500 + i * 4, x = lerp(-8.8, 8.8, hash01(s)), z = lerp(-8.8, 1.1, hash01(s + 1)), d = ripe(x, z);
    if (d < 0.04 || (d > 1 && i % 3)) continue;
    const c = [0xe23a26, 0xe8432c, 0x4a62d4, 0xfaf3e2][i % 4], h = 1.08 + hash01(s + 2) * 0.22, p = v3(x, h, z);
    if (!hi) { b.blob(m.plant, p, 0.1, 0.06, 0.1, new THREE.Color(c), i, 1, 0, 5, 3); continue; }
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + i; t.blade(m.plant, p, v3(Math.sin(a), 0.4, Math.cos(a)).normalize(), 0.075, 0.075, v3(0, 1, 0), shade(c, s + k, 0.12), 0.95, 1.1); }
    b.blob(m.plant, p.clone().add(v3(0, 0.012, 0)), 0.016, 0.014, 0.016, new THREE.Color(c === 0xfaf3e2 ? 0xf3c23c : 0x2c2026), i, 1, 0, 5, 3);
  }
}

function buildSoil(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  furrows(t, [-9, 1.05, 2.2, 4.45], stubble, 0.42, 0.05, 541, 0xc09a64);
  furrows(t, [-8.2, 4.9, 3.8, 8.9], sprout, 0.56, 0.16, 542, 0xb58c5e);
  // Stoppeln in Reihen
  for (const [j, z] of ridges(1.05, 4.45, 0.42).entries()) for (let i = 0; i < 110; i += hi ? 1 : 5) {
    const s = 62000 + j * 499 + i * 4, px = lerp(-8.8, 2, (i + hash01(s)) / 110), pz = z + (hash01(s + 1) - 0.5) * 0.14;
    if (stubble(px, pz) < 0.1) continue;
    for (let e = 0; e < (hi ? 5 : 1); e++) { const a = hash01(s + e * 9) * TAU, d = v3(Math.sin(a) * 0.2, 1, Math.cos(a) * 0.2).normalize(), h = 0.13 + hash01(s + e) * 0.09, p = v3(px + (hi ? Math.sin(a) * 0.03 : 0), 0.05, pz + (hi ? Math.cos(a) * 0.03 : 0)); stalk(x, p, p.clone().addScaledVector(d, h), v3(Math.cos(a), 0, -Math.sin(a)), pol(a, 1, 0.5).normalize(), hi ? 0.02 : 0.16, pick(GOLD, s + e), 0.7, 1.1); }
  }
  // Junge Saat, nach links hin schon höher; rechts vorn sind die Furchen noch leer
  for (const [j, z] of ridges(4.9, 8.9, 0.56).entries()) for (let i = 0; i < 62; i += hi ? 1 : 2) {
    const s = 64000 + j * 499 + i * 4, px = lerp(-8.1, 3.6, (i + 0.5) / 62), pz = z + (hash01(s + 1) - 0.5) * 0.06, k = 1 - smoothstep(px, -6, 2.6);
    if (sprout(px, pz) < 0.18 || k < 0.03) continue;
    const h = lerp(0.13, 0.42, k), p = v3(px, 0.17, pz);
    for (let e = 0; e < (hi ? 5 : 2); e++) { const a = s + e * 1.26, d = v3(Math.sin(a) * 0.45, 1, Math.cos(a) * 0.45).normalize(); if (hi) leaf(t, p, d, h * (0.75 + hash01(s + e) * 0.5), 0.05, pol(a, 0.6, 0.8).normalize(), shade(GREEN[e % 3], s + e, 0.14)); else t.blade(m.plant, p, d, h * 1.15, 0.13, v3(0, 1, 0.4), shade(GREEN[1], s, 0.1), 0.8, 1.1); }
  }
  // Grabstock steckt am Ende der letzten Reihe, daneben der Saatkorb
  log(x, v3(2.3, 0.05, 5.6), v3(2.55, 1.45, 5.45), 0.03, 0.036, POLE, 64900, 0.01, 'both');
  log(x, v3(2.24, 0.36, 5.62), v3(2.46, 0.33, 5.68), 0.024, 0.02, POLE, 64901, 0.01, 'both');
  b.within(frame(v3(1.75, 0.16, 6.35), 0.4), () => { basket(t, 0.24, 0.24, 64910, false, 0xf2c860, false); grain(t, v3(0, 0.17, 0), 0.2, 0.09, 64911); });
}

/** Körnerhaufen: glatter Kegel, von nahem mit einzelnen Körnern. */
export function grain(t: UrzeitBuilder, at: V, r: number, h: number, seed: number) {
  const { b, m, hi } = t, TONES = [0xf4cc6c, 0xe6b450, 0xffdf92];
  b.within(frame(at), () => {
    b.lathe(m.stone, [[r, 0], [r * 0.7, h * 0.55], [r * 0.3, h * 0.9], [0.001, h]], 18, (a, k) => shade(TONES[(Math.floor(a * 3) + k) % 3], a, 0.08));
    if (hi) for (let i = 0; i < Math.round(160 * Math.sqrt(r)); i++) { const a = i * 2.4, q = Math.sqrt(hash01(seed + i)) * 1.12, p = pol(a, q * r, Math.max(0.012, h * (1 - q * q * 0.95))); b.blob(m.stone, p, 0.012, 0.009, 0.022, shade(TONES[i % 3], i, 0.15), i, 1, 0, 5, 3); }
  });
}

// ── Ernte und Vogelscheuche ─────────────────────────

export function sickle(t: UrzeitBuilder, local: THREE.Matrix4, seed: number) {
  const { b, m, hi } = t;
  b.within(local, () => {
    const at = (k: number) => v3(0.2 * Math.sin(k * 2.7), 0, 0.42 * k + 0.02);
    t.tube(m.wood, range(0, 1, hi ? 12 : 3).map(at), (k) => 0.024 - k * 0.01, v3(0, 1, 0), peeled(seed), { sides: hi ? 8 : 4, vScale: 1 });
    // Feuersteinklingen in der Innenseite
    if (hi) for (let i = 0; i < 6; i++) { const p = at(0.4 + i * 0.1), q = at(0.5 + i * 0.1); b.quad(m.stone, p, q, q.clone().add(v3(-0.045, 0, -0.012)), p.clone().add(v3(-0.045, 0, 0.0)), shade(0xa9aab0, seed + i, 0.2), 0.4); }
  });
}

function buildHarvest(t: UrzeitBuilder, x: Ctx) {
  const { b, hi } = t;
  for (const [i, [px, pz, n]] of ([[-6.6, 2.9, 5], [-4.1, 3.3, 5], [-1.5, 2.9, 5], [0.55, 3.5, 4]] as const).entries()) stook(t, v3(px, 0.03, pz), i * 0.7, hi ? n : 4, 65000 + i * 300);
  // frisch gebundene Garben liegen an der Schnittkante
  for (const [i, [px, pz, ry]] of ([[-5.4, 1.65, 1.3], [-2.9, 1.7, 1.8], [-0.3, 1.6, 1.45]] as const).entries()) b.within(frame(v3(px, 0.2, pz), ry, Math.PI / 2 - 0.05), () => sheaf(t, 1.1, 0.17, 66200 + i * 40, { gold: true, plume: true, blades: 40, ties: [0.45] }));
  // geschnittene Halme in Schwaden
  litter(t, x, 260, (i) => { const px = lerp(-8, 1.6, hash01(i * 3 + 7)), pz = 1.3 + hash01(i * 3 + 8) * 0.55; return stubble(px, pz) > 0 ? v3(px, 0.04, pz) : null; }, 66400, 0.6);
  sickle(t, frame(v3(-1.7, 0.12, 2.0), 0.6), 66500);
  sickle(t, frame(v3(-3.75, 0.12, 2.05), -0.9), 66510);
  pot(x, 'jug', 'red', v3(-3.4, 0.06, 2.25), 0.36, 66520, { handles: 1 });
  b.within(frame(v3(-7.4, 0.06, 1.9), 0), () => basket(t, 0.3, 0.34, 66530, false, 0xf2c860, false));
}

/** Vogelscheuche: Kreuz mit Strohleib und Topfkopf; der Umhang ist ein eigenes, flatterndes Teil. */
export function buildScarecrow(t: UrzeitBuilder, x: Ctx, at = CROW, ry = 0.3) {
  const { b, m, hi } = t;
  b.within(frame(at, ry), () => {
    log(x, v3(0, -0.05, 0), v3(0, 2.5, 0), 0.062, 0.05, POLE, 66600, 0.01);
    log(x, v3(-0.95, 2.0, 0), v3(0.95, 2.06, 0), 0.042, 0.036, POLE, 66601, 0.02, 'both');
    lashing(x, v3(0, 2.02, 0), v3(0, 1, 0), 0.075, 66602, 6);
    b.lathe(m.straw, [[0.1, 1.1], [0.25, 1.22], [0.27, 1.6], [0.2, 1.98], [0.06, 2.12]], hi ? 14 : 18, (a) => pick(STRAW, Math.floor(a * 3)));
    if (hi) for (const c of [1.3, 1.72]) t.coil(v3(0, c, 0), v3(0, 1, 0), 0.26, 3, 0.018, c * 9);
    // Strohhände
    for (const s of [-1, 1]) for (let i = 0; i < (hi ? 26 : 5); i++) { const p = v3(s * 0.84, 2.03, 0), d = v3(s, (hash01(i) - 0.55) * 1.1, (hash01(i + 9) - 0.5) * 1.1).normalize(); stalk(x, p, p.clone().addScaledVector(d, 0.3 + hash01(i + 3) * 0.12), v3(0, 0, 1), v3(0, 0.4, 1).normalize(), hi ? 0.02 : 0.08, pick(STRAW, i)); }
    // Kopf aus einem alten Topf mit aufgemaltem Gesicht
    b.within(frame(v3(0, 2.62, 0), 0, Math.PI - 0.08), () => pot(x, 'kumpf', 'cream', v3(0, -0.17, 0), 0.36, 66610, { ry: 0 }));
    for (const s of [-1, 1]) b.blob(m.stone, v3(s * 0.075, 2.61, 0.215), 0.032, 0.038, 0.016, new THREE.Color(0x3a2418), 1, 1, 0, 8, 5);
    b.blob(m.stone, v3(0, 2.5, 0.205), 0.075, 0.016, 0.014, new THREE.Color(0xa8401f), 1, 1, 0, 8, 4);
    for (let i = 0; i < (hi ? 5 : 3); i++) feather(t, v3(0, 2.76, -0.02), v3((i - (hi ? 2 : 1)) * (hi ? 0.32 : 0.6), 1, -0.15).normalize(), 0.42, v3(0, 0, 1), i % 2 ? 0xfaf2e2 : 0xc4512c);
  });
}
/** Umhang der Vogelscheuche, Ursprung = Querholz. */
export function buildCloak(t: UrzeitBuilder) {
  const { b, m, hi } = t, tone = (k: number) => new THREE.Color(k > 0.88 ? OCHRE : k > 0.72 && k < 0.8 ? PAINT_WHITE : 0x7f8f5c);
  b.grid(m.hide, range(-1, 1, hi ? 18 : 4), hi ? [0, 0.15, 0.3, 0.45, 0.6, 0.72, 0.721, 0.8, 0.801, 0.88, 0.881, 1].reverse() : [1, 0], (q, k) => ({ p: v3(q * (0.7 + 0.12 * k), -k * (1.05 - Math.abs(q) * 0.25) + (k === 1 && hi ? 0.09 * hash01(Math.round(q * 9) + 40) : 0), -0.12 - 0.1 * k - (hi ? 0.06 * Math.cos(q * 9) * k : 0)), uv: [q, k], c: tone(k - 0.0005) }));
}

// ── Dreschplatz ─────────────────────────────────────

/** Saatgutspeicher: runder Lehmkorb auf Pfählen mit Steinscheiben gegen Mäuse, spitzes Strohdach. */
function buildStore(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, r = 1.28, wall = roundWall(v3(0, 1.32, 0), r), L = TAU * r, door = { s: 0.05, y: 0.42, w: 0.62, h: 0.78 }, eave = 1.86, S = TAU * eave;
  b.within(frame(STORE, -0.35), () => {
    for (let i = 0; i < 6; i++) {
      const p = pol((i / 6) * TAU + 0.52, 1.02, 0);
      log(x, p.clone().setY(-0.05), p.clone().setY(POST - 0.12), 0.12, 0.1, POLE, 67000 + i, 0.01);
      b.within(frame(p.clone().setY(POST - 0.14)), () => flatStone(t, 0.27, 0.1, 0.25, shade(0xd8c4a0, i, 0.1), 67010 + i));
    }
    for (const s of [-0.75, 0, 0.75]) log(x, v3(-1.42, POST + 0.04, s), v3(1.42, POST + 0.04, s), 0.075, 0.07, POLE, 67020 + s * 4, 0.008, 'both');
    const N = hi ? 13 : 4;
    for (let i = 0; i < N; i++) { const q = lerp(-1.38, 1.38, i / (N - 1)), l = Math.sqrt(Math.max(0.1, 1.5 * 1.5 - q * q)); b.beam(m.wood, v3(q, POST + 0.15, -l), v3(q, POST + 0.15, l), 2.76 / N - 0.01, 0.07, shade(SPLIT, i, 0.12)); }
    daubWall(x, wall, { s0: -L / 2, s1: L / 2, top: 1.42, seed: 67040, closed: true, holes: [door], cell: 0.22, footless: true, dado: [0.3, 0xb5482c], bare: hi ? [{ s: L * 0.28, y: 0.72, rs: 0.3, ry: 0.28 }] : [] });
    doorFrame(x, wall, door, 67050, 0.055);
    const off = (s: number) => Math.abs(s - door.s) < 0.5;
    daubStripe(x, wall, -L / 2, L / 2, 1.12, 0.05, 0xb5482c, off, 0.09, 0.26);
    daubDots(x, wall, -L / 2, L / 2, 1.3, 0.03, 0.17, 0x6a4030, off);
    // Ähren als Zeichen an der Wand
    if (hi) for (const s of [-1.1, 1.2, 2.6, -2.6]) for (let k = 0; k < 9; k++) { const y = 0.45 + k * 0.055, p = wall(s, y, 0.07), n = wall(s, y, 1).sub(wall(s, y, 0)); for (const d of [-1, 1]) t.blade(m.straw, p, wall(s + d * 0.1, y + 0.12, 0.09).sub(p).normalize(), 0.13, 0.05, n, new THREE.Color(0xb5702c), 1, 1); }
    thatch(x, (s, k) => { const a = (s / S) * TAU, q = lerp(eave, 0.07, k); return pol(a, q, lerp(2.42, 4.55, k) - 0.1 * Math.sin(k * Math.PI)); }, { S, closed: true, courses: 5, run: 2.75, thick: 0.17, seed: 67060, density: 0.4, cell: 0.26, weight: (k) => 1 - k * 0.8 });
    b.within(frame(v3(0, 4.42, 0)), () => { b.lathe(m.straw, [[0.26, 0], [0.2, 0.2], [0.09, 0.32], [0.13, 0.46], [0.001, 0.62]], hi ? 12 : 18, (a) => pick(STRAW, Math.floor(a * 3))); t.coil(v3(0, 0.3, 0), v3(0, 1, 0), 0.1, 5, 0.018, 3); });
    // Leiter
    const foot = v3(0.1, -0.03, 2.5), top = v3(0.08, 1.75, 1.42);
    for (const s of [-1, 1]) log(x, foot.clone().add(v3(s * 0.27, 0, 0)), top.clone().add(v3(s * 0.22, 0, 0)), 0.042, 0.036, POLE, 67080 + s, 0.01);
    for (let i = 0; i < 5; i++) { const c = foot.clone().lerp(top, (i + 0.8) / 5.6); log(x, c.clone().add(v3(-0.35, 0, 0.03)), c.clone().add(v3(0.35, 0, 0.03)), 0.028, 0.026, POLE, 67090 + i, 0.01, 'both'); if (hi) for (const s of [-1, 1]) lashing(x, c.clone().add(v3(s * 0.25, 0, 0.015)), v3(1, 0, 0), 0.05, 67095 + i + s, 2); }
  });
  // Krüge im Schatten unter dem Speicher
  pot(x, 'jar', 'band', STORE.clone().add(v3(-0.25, 0.01, 0.15)), 0.62, 67100); pot(x, 'amphora', 'plain', STORE.clone().add(v3(0.42, 0.01, 0.3)), 0.7, 67101, { handles: 2 });
}

function buildWork(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  buildStore(t, x);
  // Dreschmatte mit Korn und Dreschstöcken
  b.within(frame(v3(3.6, 0.03, 1.5), 0.25), () => {
    b.grid(m.straw, range(-1.05, 1.05, hi ? 14 : 1), range(0.8, -0.8, hi ? 10 : 1), (px, z) => ({ p: v3(px, 0.02 + (hi ? 0.02 * soft(px * 3 + 20, z * 3 + 20, 551) : 0), z), uv: [px * 1.6, z], c: shade((Math.floor(px * 4) + Math.floor(z * 4)) % 2 ? 0xe9cd8e : 0xd9b872, Math.floor(px * 4), 0.05) }));
    grain(t, v3(-0.28, 0.03, 0.05), 0.5, 0.26, 67200);
    litter(t, x, 130, (i) => v3(lerp(-1, 1, hash01(i * 3)), 0.02, lerp(-0.75, 0.75, hash01(i * 3 + 1))), 67210, 0.32);
    for (const [i, [px, z]] of ([[0.62, 0.3], [0.72, 0.05]] as const).entries()) { const p = v3(px, 0.09, z - 0.75), q = v3(px + 0.12, 0.09, z + 0.55); log(x, p, q, 0.026, 0.026, POLE, 67220 + i, 0.01, 'both'); log(x, q.clone().add(v3(0.02, 0.03, 0.05)), q.clone().add(v3(-0.3, 0.02, 0.38)), 0.034, 0.038, POLE, 67230 + i, 0.01, 'both'); }
  });
  // Worfelkorb, Säcke, Reibstein
  b.within(frame(v3(5.0, 0.02, 2.5), 0.6), () => { basket(t, 0.46, 0.2, 67250, false, 0xf2c860); grain(t, v3(0, 0.14, 0), 0.4, 0.1, 67251); });
  for (const [i, [px, z, h]] of ([[6.9, 1.5, 0.62], [7.35, 1.05, 0.55], [6.75, 0.85, 0.5]] as const).entries()) pouch(t, v3(px, 0.01, z), h, 67260 + i, [0xe2b57c, 0xf0cf98, 0xd0985e][i]);
  b.within(frame(v3(6.2, 0, 3.1), -0.7), () => {
    flatStone(t, 0.46, 0.24, 0.27, shade(0xd0bea2, 4), 67270);
    b.within(frame(v3(0.02, 0.24, 0), 1.57), () => t.pebble(v3(0, 0.05, 0), 0.075, 0.06, 0.2, 67272));
    b.lathe(m.stone, [[0.17, 0.243], [0.001, 0.262]], hi ? 14 : 18, () => new THREE.Color(0xfbf0d6));
    pot(x, 'bowl', 'cream', v3(0.72, 0.01, 0.12), 0.15, 67274);
  });
  // Garben warten aufs Dreschen, an ein Gestell gelehnt
  b.within(frame(v3(2.35, 0, 0.35), 0.4), () => {
    for (const s of [-1, 1]) forkPost(t, v3(s * 0.8, 0, 0), 0.95, 0.055, v3(0, 0, 1), 67280 + s, true, false);
    log(x, v3(-1.0, 0.98, 0), v3(1.0, 0.98, 0), 0.05, 0.045, POLE, 67285, 0.01, 'both');
    for (let i = 0; i < 4; i++) b.within(frame(v3(-0.6 + i * 0.4, 0, 0.38), i, 0).multiply(frame(v3(0, 0, 0), -i, -0.3)), () => sheaf(t, 1.15, 0.17, 67290 + i * 30, { gold: true, plume: true, blades: 40, ties: [0.45] }));
  });
  // Wasser: großer Krug auf einem Stein speist eine Rinne zur jungen Saat
  b.within(frame(v3(3.05, 0, 4.85), 0), () => { flatStone(t, 0.42, 0.4, 0.4, shade(0xcab698, 5), 67300); pot(x, 'jar', 'wave', v3(0, 0.4, 0), 0.72, 67301, { handles: 2, tilt: 0 }); b.within(frame(v3(0, 1.05, 0)), () => b.lathe(still(t), [[0.2, 0], [0.001, 0.004]], hi ? 16 : 12, () => new THREE.Color(WATER))); });
  for (const [i, px] of [1.05, -1.75, -4.55].entries()) b.within(frame(v3(px, 0.44 - i * 0.1, 4.68), 0, 0, 0.034), () => trough(t, 2.85, 0.12, 67310 + i * 7, WATER, 0.6, false));
  for (const [i, px] of [2.2, -0.35, -3.15, -5.75].entries()) forkPost(t, v3(px, 0, 4.68), 0.52 - i * 0.1, 0.05, v3(0, 0, 1), 67340 + i, true, false);
  waterYoke(t, x, v3(4.6, 0.01, 4.3), 0.5, 67360);
}

function buildBorder(t: UrzeitBuilder, x: Ctx) {
  // Feldsteinmauer vorn beiderseits des Tors, sonst Flechtzaun
  const arc = (a0: number, a1: number) => (k: number) => { const a = lerp(a0, a1, k); return pol(a, fence(a), 0); }, out = (a0: number, a1: number) => (k: number) => pol(lerp(a0, a1, k), 1, 0), side = (a0: number, a1: number) => (k: number) => out(a0, a1)(k);
  const L0 = GATE - GATE_W, L1 = GATE + GATE_W;
  dryWall(t, arc(-0.62, L0), side(-0.62, L0), (L0 + 0.62) * 8.9, (k) => 0.56 + 0.05 * Math.sin(k * 17), 0.42, 68000);
  dryWall(t, arc(L1, 1.05), side(L1, 1.05), (1.05 - L1) * 8.9, (k) => 0.54 + 0.05 * Math.sin(k * 13), 0.42, 68500);
  hurdle(x, arc(1.05, TAU - 0.62), (TAU - 1.67) * 8.9, 0.72, 69000);
  // Tor: zwei Pfosten mit Querbalken und Ährenbündeln
  const ga = pol(L0, fence(L0), 0), gb = pol(L1, fence(L1), 0), d = gb.clone().sub(ga).normalize();
  for (const [i, p] of [ga, gb].entries()) { log(x, p.clone().setY(-0.05), p.clone().setY(2.55), 0.12, 0.1, POLE, 69200 + i, 0.012); if (t.hi) for (const y of [0.9, 1.05]) t.coil(p.clone().setY(y), v3(0, 1, 0), 0.115, 3, 0.018, y * 9); }
  log(x, ga.clone().addScaledVector(d, -0.45).setY(2.42), gb.clone().addScaledVector(d, 0.45).setY(2.46), 0.085, 0.075, POLE, 69210, 0.012, 'both');
  for (const p of [ga, gb]) lashing(x, p.clone().setY(2.44), d, 0.12, 69220 + p.x, 6);
  for (const [i, k] of [0.27, 0.73].entries()) t.b.within(frame(ga.clone().lerp(gb, k).setY(2.36), i, Math.PI), () => sheaf(t, 0.72, 0.1, 69230 + i * 40, { gold: true, plume: true, blades: 24, ties: [0.3] }));
  for (const [i, a] of ([-0.72, 1.13]).entries()) boulder(t, pol(a, fence(a) - 0.05, 0.18), 0.42, 0.36, 0.38, 69300 + i, { moss: 0.7 });
  for (const [i, a] of [1.75, 2.6, 3.9, 4.75].entries()) bush(t, pol(a, fence(a) - 0.2, 0), 0.5, 0.62, 69400 + i * 50, { leaves: t.hi ? 260 : 0, fruit: i % 2 ? [0xd0303a] : undefined, fruits: 9 });
}

/** Eine Fassung des Felds; Umhang, Banner und Flammen sind eigene, bewegte Gruppen. */
export function feldModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far), x = jung(t);
  t.stones = [8, 5];
  yard(t, R, rim, (px, z, c) => {
    c.lerp(new THREE.Color(0xa08a50), 0.55 * smoothstep(ripe(px, z), -0.1, 0.4)); // Unkraut und Schatten unter dem Korn
    c.lerp(new THREE.Color(0xe2c794), 0.4 * smoothstep(-work(px, z), 0, 0.8));
  }, 0.75);
  buildSoil(t, x);
  buildCrops(t);
  buildHarvest(t, x);
  buildScarecrow(t, x);
  buildWork(t, x);
  buildBorder(t, x);
  log(x, FLAG.clone().setY(-0.05), FLAG.clone().setY(3.3), 0.075, 0.055, POLE, 69500, 0.01);
  TORCHES.forEach((p, i) => torch(t, p, 69510 + i * 5));
  dressYard(t, R, rim, 110, 150, (px, z) => { const r = Math.hypot(px, z); return (r > fence(Math.atan2(px, z)) + 0.1 && Math.abs(Math.atan2(px, z) - GATE) > 0.17) || (t.hi && work(px, z) < -0.2 && z > 3 && r < 8.5 && px < 7); });
  const wind = [m.soil, m.ember, x.m.ember], g = t.b.build(wind);
  g.traverse((o) => { const e = o as THREE.Mesh; if (e.isMesh && (e.material as THREE.Material).customProgramCacheKey?.() === 'crop-wind') e.castShadow = far; });
  const part = (name: string, at: V, fn: (q: UrzeitBuilder) => void, ry = 0) => { const q = new UrzeitBuilder(m, !far, far); fn(q); const o = q.b.build(); o.name = name; o.position.copy(at); o.rotation.y = ry; g.add(o); };
  part('umhang', CROW.clone().add(v3(0, 2.05, 0)), buildCloak, 0.3);
  part('banner', FLAG.clone().add(v3(0, 3.05, 0.12)), (q) => banner(q, 0.85, 1.2, { ground: 0xf4e0b0, motif: 'grain', ink: OCHRE, trim: 0xd99a34 }, 69520));
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

/** Feld fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle; der Wind läuft in beiden durchs Korn. */
export function buildFeld(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'feld-1', (far) => feldModel(kit, far), 62);
  live(model);
  g.add(model);
  blowWind(anims);
  anims.push((t) => {
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    for (const f of model.parts('umhang')) f.rotation.x = 0.16 + 0.12 * Math.sin(t * 1.7) + 0.05 * Math.sin(t * 4.3);
    TORCHES.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  torchGlow(g, kit, daylight, TORCHES);
  return g;
}
