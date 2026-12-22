// Sternwarte (Epoche 6, k_observatory): runder Renaissance-Turm mit Quadersockel, hellem Backstein und Sandsteingliederung,
// astronomischer Uhr über dem Portal, Dachterrasse mit Balustrade und drehender Kupferkuppel samt Fernrohr. Vorderseite = +Z.
// - Links ein achteckiger Treppenturm mit Schieferhelm, rechts eine offene Loggia mit Himmelsglobus, Tisch und Sternkarte
// - Tür, Fenster und Kuppelspalt sind echte Öffnungen (First-Person-tauglich); durch den Spalt sieht man das Fernrohr
// - Quader, Dachpfannen, Schieferplatten, Baluster und Pflastersteine sind einzelne Teile mit eigener Farbe
// - Alle Farben kommen aus Vertex-Farben auf wenigen Materialien; Texturen sind prozedural erzeugt (0 KB Download)
// - Zwei Fassungen über `detail.ts`: von weitem einfach (`b.far`), beim Heranzoomen voll
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { BauKit, hash01 } from './kit';
import {
  archTop, bakeTextures, BRICK_ROWS, BRICK_TILE, frame, lattice, MORTAR, OAK, OAK_DARK, OAK_LIGHT, PartBin, partMaterials, pick,
  plankLeaf, pol, range, shade, soft, TAU, tileNoise, tuft, v3, withEdges, type Opening, type PartMaterials, type TexSet, type V,
} from './teile';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Farben ──────────────────────────────────────────
const CREAM = 0xf6ecd6;
const BLUE = 0x4a7ecb;
const NIGHT = 0x365ca6;
const GOLD = 0xf2c14e;
const BRASS = 0xd9a441;
const SANDSTONE = 0xf2d6a0;
const ASHLAR_TONES = [0xf0d8a8, 0xe6c896, 0xf6e4bc, 0xdcbc88, 0xeccf9c];
const TILE_TONES = [0xd8744a, 0xcc6640, 0xe28a58, 0xc05c3a, 0xe0996c];
const SLATE_TONES = [0x7088a8, 0x6079a0, 0x8298b4, 0x5c7090, 0x7a86a8];
const PATINA_TONES = [0x92d0b8, 0x84c6ae, 0xa2d8c2, 0x7cbca6, 0x98ccb0];
const PAVE_TONES = [0xe4d0a8, 0xd6be92, 0xecdcb8, 0xccb894, 0xe0c69a];

// ── Texturen und Materialien ────────────────────────

/** Heller Backstein: gleiche Fugen wie in `teile.ts`, aber honiggelb bis apricot. */
function paleBrickTextures() {
  return bakeTextures(1024, 5.5, (u, v, o) => {
    const wob = (tileNoise(u, v, 40, 40, 3) - 0.5) * 0.10;
    const rowF = v * BRICK_ROWS + wob;
    const row = ((Math.floor(rowF) % BRICK_ROWS) + BRICK_ROWS) % BRICK_ROWS;
    const header = row % 4 === 3; // jede vierte Lage Binder
    const n = header ? 16 : 8;
    const colF = u * n + (header ? 0.25 : (row & 1) * 0.5) + wob * 0.6;
    const col = ((Math.floor(colF) % n) + n) % n;
    const fx = colF - Math.floor(colF), fy = rowF - Math.floor(rowF);
    // Abstand zur Fuge in Metern, Ecken leicht verrundet
    const wM = BRICK_TILE / n, hM = BRICK_TILE / BRICK_ROWS;
    const ex = Math.min(fx, 1 - fx) * wM, ey = Math.min(fy, 1 - fy) * hM;
    const chip = (tileNoise(u, v, 90, 90, 9) - 0.5) * 0.007;
    const edge = Math.min(ex, ey, (ex + ey) * 0.62) + chip;
    const face = smoothstep(edge, 0.0045, 0.0125);
    const h1 = lattice(col, row, 21), h2 = lattice(col, row, 22), h3 = lattice(col, row, 23);
    const grain = tileNoise(u, v, 230, 230, 5) - 0.5, blot = tileNoise(u, v, 34, 34, 6) - 0.5;
    // Ziegelton: helles Honiggelb bis Apricot, einzelne dunklere Steine
    let r = 218, g = 150, b = 104;
    if (h1 > 0.88) { r = 190; g = 116; b = 84; } else if (h1 > 0.64) { r = 230; g = 170; b = 120; } else if (h1 < 0.1) { r = 236; g = 190; b = 146; } else if (h1 < 0.32) { r = 206; g = 134; b = 94; }
    const k = 1 + (h2 - 0.5) * 0.16 + grain * 0.24 + blot * 0.20;
    r *= k; g *= k * (1 + (h3 - 0.5) * 0.07); b *= k;
    const mk = 1 + grain * 0.22 + blot * 0.16;
    o.r = lerp(236 * mk, r, face); o.g = lerp(218 * mk, g, face); o.b = lerp(186 * mk, b, face);
    o.h = face * (0.72 + h3 * 0.22) + grain * 0.13 + blot * 0.10;
    o.rough = lerp(0.98, 0.84 + grain * 0.12, face);
  });
}


/** Grünspan auf Kupferblech: helle, senkrechte Laufspuren und einzelne blanke Stellen (Farbton aus den Vertex-Farben). */
function patinaTextures() {
  return bakeTextures(512, 1.6, (u, v, o) => {
    const run = tileNoise(u, v, 60, 4, 61) * 0.6 + tileNoise(u, v, 130, 7, 62) * 0.4;
    const blot = tileNoise(u, v, 9, 9, 63), fine = tileNoise(u, v, 110, 110, 64);
    const bare = smoothstep(tileNoise(u, v, 22, 16, 65) * 0.7 + blot * 0.3, 0.76, 0.9) * 0.3;
    const k = 0.82 + run * 0.16 + blot * 0.10 + fine * 0.06;
    o.r = lerp(244 * k, 250 * k, bare); o.g = lerp(246 * k, 176 * k, bare); o.b = lerp(242 * k, 140 * k, bare);
    o.h = blot * 0.5 + fine * 0.12 + run * 0.2;
    o.rough = 0.62 + run * 0.2 - bare * 0.15;
  });
}

/** Feiner Kalk- und Sandstein: weiche Wolken und zarte Schichtung, kaum Poren. */
function fineStoneTextures() {
  return bakeTextures(512, 1.8, (u, v, o) => {
    const a = tileNoise(u, v, 6, 6, 141), b = tileNoise(u, v, 24, 30, 142), c = tileNoise(u, v, 140, 140, 143);
    const bed = tileNoise(u + (a - 0.5) * 0.05, v, 5, 46, 144), pit = smoothstep(tileNoise(u, v, 64, 64, 145), 0.9, 0.98);
    const k = 0.85 + a * 0.08 + b * 0.05 + c * 0.05 + bed * 0.05 - pit * 0.1;
    o.r = 250 * k; o.g = 246 * k; o.b = 238 * k;
    o.h = a * 0.25 + b * 0.25 + c * 0.22 + bed * 0.3 - pit * 0.5;
    o.rough = 0.8 + c * 0.14;
  });
}

interface ObsMaterials extends PartMaterials { patina: THREE.Material; brass: THREE.Material }
const materialCache = new WeakMap<BauKit, ObsMaterials>();

function obsMaterials(kit: BauKit): ObsMaterials {
  const hit = materialCache.get(kit);
  if (hit) return hit;
  const std = (tex: TexSet | null, normal: number, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({
      ...(tex ?? {}), normalScale: new THREE.Vector2(normal, normal), vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.7, ...o,
    });
  const p = partMaterials(kit);
  const mats: ObsMaterials = {
    wood: p.wood, stone: std(fineStoneTextures(), 0.7), soil: p.soil, mound: p.mound, plant: p.plant, iron: p.iron, glass: p.glass,
    get cloth() { return p.cloth; },
    brick: std(paleBrickTextures(), 0.9),
    patina: std(patinaTextures(), 0.6, { metalness: 0.15, envMapIntensity: 0.9 }),
    brass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.62, envMapIntensity: 1.1 }),
  };
  materialCache.set(kit, mats);
  return mats;
}

// ── Maße ────────────────────────────────────────────
const FLOOR = 0.5; // Fußboden der Halle, drei Stufen über dem Hof
const RG = 3.0, G_TOP = 3.3; // Erdgeschoss aus Quadern
const RU = 2.85, U_BOT = 3.62, U_TOP = 6.9; // Obergeschoss aus Backstein
const DECK = 8.1, DECK_R = 3.62; // Dachterrasse
const DRUM_R = 2.2, DOME_Y = 10.15;
const DOME = { r: 2.42, h: 2.62, slit: 0.44, cap: 0.24 };
const BAY = TAU / 9;
const STAIR = { a: -2 * BAY, d: 3.42, r: 0.98, top: 10.1, tip: 13.5 };
const LOGGIA = { x0: 2.5, x1: 5.95, z: -0.15, d: 1.35, floor: 0.2, eave: 2.6, ridge: 3.56 };
const CLOCK_Y = 5.42;

const GROUND_OPENINGS: Opening[] = [
  { a: 0, y: FLOOR, w: 1.24, h: 2.2, kind: 'gate' },
  ...[BAY, -BAY, 3 * BAY, 4 * BAY, -4 * BAY, -3 * BAY].map((a): Opening => ({ a, y: 1.2, w: 0.72, h: 1.45, kind: 'window' })),
];
const UPPER_OPENINGS: Opening[] = [1, 2, 3, 4, -4, -3, -1].map((k) => ({ a: k * BAY, y: 4.3, w: 0.8, h: 1.95, kind: 'window' }));
const DRUM_OPENINGS: Opening[] = [
  { a: 0.52, y: DECK + 0.06, w: 0.72, h: 1.55, kind: 'door' },
  ...[-0.52, 1.57, 2.62, -2.62].map((a): Opening => ({ a, y: DECK + 0.45, w: 0.5, h: 1.0, kind: 'window' })),
];

// ── Bausteine ───────────────────────────────────────

const angDist = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
/** Rotationskörper mit harten Kanten: Jeder Profilpunkt gehört doppelt zum Gitter, die leeren Zwischenreihen entfallen. */
function turned(b: PartBin, mat: THREE.Material, prof: Array<[number, number]>, seg: number, tint: (a: number, k: number) => THREE.Color) {
  const pts = prof.flatMap((p) => [p, p]), len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  b.grid(mat, range(0, TAU, b.far ? Math.max(4, Math.ceil(seg / 3)) : seg), pts.map((_, k) => k), (a, k) => ({
    p: pol(a, pts[k][0], pts[k][1]), uv: [a * Math.max(pts[k][0], 0.1), len[k]], c: tint(a, k),
  }), { closed: true, skip: (_a, k) => Math.floor(k) % 2 === 0 });
}
const tone = (hex: number) => new THREE.Color(hex);

/** Gewölbter Quader auf einem Zylinder mit gefasten Kanten; `deep` schließt die Seiten bis zur Wand. */
function curvedBlock(b: PartBin, mat: THREE.Material, r: number, a0: number, a1: number, y0: number, y1: number, proud: number, bevel: number, tint: THREE.Color, deep = false) {
  if (b.far) {
    const h = r + proud;
    b.quad(mat, pol(a0, h, y0), pol(a1, h, y0), pol(a1, h, y1), pol(a0, h, y1), tint);
    if (!deep) return;
    b.quad(mat, pol(a1, h, y0), pol(a1, r, y0), pol(a1, r, y1), pol(a1, h, y1), tint);
    b.quad(mat, pol(a0, r, y0), pol(a0, h, y0), pol(a0, h, y1), pol(a0, r, y1), tint);
    b.quad(mat, pol(a0, h, y1), pol(a1, h, y1), pol(a1, r, y1), pol(a0, r, y1), tint);
    return;
  }
  const da = bevel / r, hi = r + proud, lo = hi - bevel * 0.8, n = Math.max(1, Math.round((a1 - a0) / 0.16));
  const seed = hash01(a0 * 31 + y0 * 17) * 3, inA = [a0 + da, a1 - da], inY = [y0 + bevel, y1 - bevel];
  b.grid(mat, range(inA[0], inA[1], n), inY, (a, y) => ({ p: pol(a, hi, y), uv: [a * r + seed, y + seed], c: tint }));
  const lip = [0.62, 1] as [number, number];
  for (let i = 0; i < n; i++) {
    const s = i / n, t = (i + 1) / n, o0 = lerp(a0, a1, s), o1 = lerp(a0, a1, t), i0 = lerp(inA[0], inA[1], s), i1 = lerp(inA[0], inA[1], t);
    b.quad(mat, pol(o0, lo, y0), pol(o1, lo, y0), pol(i1, hi, inY[0]), pol(i0, hi, inY[0]), tint, 1, [seed, 0], lip);
    b.quad(mat, pol(i0, hi, inY[1]), pol(i1, hi, inY[1]), pol(o1, lo, y1), pol(o0, lo, y1), tint, 1, [seed, 0]);
    if (deep) {
      b.quad(mat, pol(o0, r - 0.03, y0), pol(o1, r - 0.03, y0), pol(o1, lo, y0), pol(o0, lo, y0), tint, 1, [seed, 0], [0.6, 0.7]);
      b.quad(mat, pol(o0, lo, y1), pol(o1, lo, y1), pol(o1, r - 0.03, y1), pol(o0, r - 0.03, y1), tint, 1, [seed, 0]);
    }
  }
  b.quad(mat, pol(inA[1], hi, inY[0]), pol(a1, lo, y0), pol(a1, lo, y1), pol(inA[1], hi, inY[1]), tint, 1, [seed, 0], [0.85, 0.85]);
  b.quad(mat, pol(a0, lo, y0), pol(inA[0], hi, inY[0]), pol(inA[0], hi, inY[1]), pol(a0, lo, y1), tint, 1, [seed, 0], [0.85, 0.85]);
  if (!deep) return;
  b.quad(mat, pol(a1, lo, y0), pol(a1, r - 0.03, y0), pol(a1, r - 0.03, y1), pol(a1, lo, y1), tint, 1, [seed, 0], [0.8, 0.8]);
  b.quad(mat, pol(a0, r - 0.03, y0), pol(a0, lo, y0), pol(a0, lo, y1), pol(a0, r - 0.03, y1), tint, 1, [seed, 0], [0.8, 0.8]);
}

/** Zylindrische Wand mit echten Öffnungen. */
function roundWall(b: PartBin, mat: THREE.Material, r: number, y0: number, y1: number, holes: Opening[], tile: number, tint: (a: number, y: number) => { c: THREE.Color; s: number }) {
  if (b.far) holes = [];
  const half = (o: Opening) => Math.asin(o.w / 2 / r), repeats = Math.max(1, Math.round((TAU * r) / tile));
  const as = withEdges(range(-Math.PI, Math.PI, b.far ? 27 : 54), holes.flatMap((o) => (Math.abs(o.a) > 3.1 ? [] : [o.a - half(o), o.a + half(o)])));
  const ys = withEdges(range(y0, y1, Math.max(2, Math.round((y1 - y0) / 0.4))), holes.flatMap((o) => [o.y, o.y + o.h]));
  b.grid(mat, as, ys, (a, y) => ({ p: pol(a, r, y), uv: [((a + Math.PI) / TAU) * repeats, y / tile], ...tint(a, y) }), {
    skip: (a, y) => holes.some((o) => Math.abs(angDist(a, o.a)) < half(o) && y > o.y && y < o.y + o.h), closed: true,
  });
}
/** Setzt `fn` in die Ebene einer Öffnung; Ursprung = Mitte der Unterkante, +Z nach außen. */
function atOpening(b: PartBin, r: number, o: Opening, fn: () => void) {
  b.within(frame(pol(o.a, Math.sqrt(r * r - (o.w * o.w) / 4), o.y), o.a), fn);
}

/** Flache Ringscheibe in der XY-Ebene (Blick von +Z). */
function ring(b: PartBin, mat: THREE.Material, r0: number, r1: number, z: number, seg: number, tint: (k: number) => THREE.Color) {
  if (b.far) seg = Math.ceil(seg / 4) * 2;
  for (let k = 0; k < seg; k++) {
    const at = (i: number, r: number) => v3(Math.sin((i / seg) * TAU) * r, Math.cos((i / seg) * TAU) * r, z);
    b.quad(mat, at(k, r0), at(k + 1, r0), at(k + 1, r1), at(k, r1), tint(k), 1);
  }
}
/** Erhabener Stern in der XY-Ebene; jede Zacke hat zwei Flächen und fängt so das Licht. */
function star(b: PartBin, mat: THREE.Material, R: number, points: number, tint: THREE.Color, inner = 0.42, lift = 0.25, z = 0) {
  if (b.far) {
    if (R < 0.12) return;
    points = Math.min(points, 6);
  }
  const top = v3(0, 0, z + R * lift), n = points * 2;
  const at = (i: number) => { const r = i % 2 ? R * inner : R, a = (i / n) * TAU; return v3(Math.sin(a) * r, Math.cos(a) * r, z); };
  for (let i = 0; i < n; i++) {
    const p = at(i + 1), q = at(i), nn = v3(0, 0, 0).crossVectors(q.clone().sub(p), top.clone().sub(p)).normalize();
    for (const w of [p, q, top]) b.vertex(mat, w, nn, w.x, w.y, tint, i % 2 ? 1 : 0.86);
  }
}
/** Reifen um die Y-Achse. */
function hoop(b: PartBin, mat: THREE.Material, R: number, w: number, h: number, tint: THREE.Color, seg = 40) {
  if (b.far && Math.max(w, h) < 0.035) return;
  turned(b, mat, [[R - w / 2, -h / 2], [R + w / 2, -h / 2], [R + w / 2, h / 2], [R - w / 2, h / 2], [R - w / 2, -h / 2]], seg, () => tint);
}
function rod(b: PartBin, mat: THREE.Material, p: V, q: V, r: number, tint: THREE.Color, r1 = r) {
  b.beam(mat, p, q, r * 2, r * 2, tint, { bevel: 0.29, w1: r1 * 2, h1: r1 * 2 });
}
const ball = (b: PartBin, mat: THREE.Material, c: V, r: number, tint: THREE.Color, nu = 14, nv = 8) => b.blob(mat, c, r, r, r, tint, 1, 1, 0, nu, nv);

/** Runder Dielenboden (oder Decke mit `down`). */
function plankDisc(b: PartBin, m: ObsMaterials, R: number, y: number, color: number, down = false) {
  const n = b.far ? 4 : Math.round((2 * R) / 0.24), half = (x: number) => Math.sqrt(Math.max(0, R * R - x * x));
  for (let i = 0; i < n; i++) {
    const x0 = lerp(-R, R, i / n), x1 = lerp(-R, R, (i + 1) / n), h0 = half(x0), h1 = half(x1), c = shade(color, i + R, 0.12), uv = [hash01(i) * 3, hash01(i + 7) * 3];
    if (down) b.quad(m.wood, v3(x1, y, h1), v3(x0, y, h0), v3(x0, y, -h0), v3(x1, y, -h1), c, 0.9, uv);
    else b.quad(m.wood, v3(x0, y, h0), v3(x1, y, h1), v3(x1, y, -h1), v3(x0, y, -h0), c, 0.9, uv);
  }
}

/** Säule mit Basis, Entasis und Kapitell. */
function column(b: PartBin, m: ObsMaterials, x: number, z: number, y: number, h: number, r: number, tint: THREE.Color) {
  b.within(frame(v3(x, y, z)), () => {
    b.block(m.stone, 0, 0.045, 0, r * 2.9, 0.09, r * 2.9, tint, 'y', 0.05);
    b.lathe(m.stone, [[r * 1.36, 0.09], [r * 1.42, 0.12], [r * 1.36, 0.155], [r * 1.14, 0.165], [r * 1.12, 0.185], [r * 1.2, 0.2], [r * 1.18, 0.225], [r, 0.24], [r, 0.26], [r * 1.02, h * 0.36], [r * 0.86, h - 0.24], [r * 0.86, h - 0.23], [r * 1.0, h - 0.22], [r * 1.0, h - 0.195], [r * 0.88, h - 0.185], [r * 0.9, h - 0.13], [r * 1.25, h - 0.07]], 18, () => tint);
    b.block(m.stone, 0, h - 0.035, 0, r * 2.75, 0.07, r * 2.75, tint, 'y', 0.05);
    for (let i = 0; i < (b.far ? 0 : 8); i++) {
      const a = (i / 8) * TAU;
      b.within(frame(pol(a, r * 0.98, h - 0.13), a, 0.35), () => b.blob(m.brass, v3(0, 0, 0), r * 0.26, 0.055, r * 0.1, tone(GOLD), i, 1, 0, 6, 4));
    }
  });
}

/** Bogen aus Keilsteinen, abwechselnd Sandstein und Ziegel, mit Schlussstein; Ursprung = Mitte der Bogenlinie. */
function stoneArch(b: PartBin, m: ObsMaterials, r: number, thick: number, depth: number, seed: number, plain = false, proud = 0.05) {
  const n = Math.max(7, Math.round((Math.PI * (r + thick / 2)) / (plain ? 0.26 : 0.17)) | 1);
  const wedge = (a0: number, a1: number, r0: number, r1: number, z1: number, c: THREE.Color) => {
    const at = (a: number, rr: number, z: number) => v3(-Math.cos(a) * rr, Math.sin(a) * rr, z);
    const f = [at(a0, r0, z1), at(a1, r0, z1), at(a1, r1, z1), at(a0, r1, z1)], k = [at(a0, r0, -depth), at(a1, r0, -depth), at(a1, r1, -depth), at(a0, r1, -depth)];
    b.quad(m.stone, f[0], f[1], f[2], f[3], c, 0.8, [a0, r0]);
    b.quad(m.stone, k[0], k[1], f[1], f[0], c, 0.8, [a0, 0], [0.6, 0.92]);
    b.quad(m.stone, f[3], f[2], k[2], k[3], c, 0.8, [a0, 0]);
    b.quad(m.stone, k[0], f[0], f[3], k[3], c, 0.8, [0, 0], [0.8, 0.8]);
    b.quad(m.stone, f[1], k[1], k[2], f[2], c, 0.8, [0, 0], [0.8, 0.8]);
  };
  if (b.far) {
    for (let i = 0; i < 6; i++) wedge((i / 6) * Math.PI, ((i + 1) / 6) * Math.PI, r, r + thick, proud, tone(plain ? SANDSTONE : 0xe0b48c));
    return;
  }
  for (let i = 0; i < 12; i++) wedge((i / 12) * Math.PI, ((i + 1) / 12) * Math.PI, r + 0.004, r + thick - 0.01, proud - 0.022, tone(MORTAR));
  for (let i = 0; i < n; i++) {
    const key = i === (n - 1) / 2, g = 0.005 / r, e = key ? 0.025 : 0;
    const c = key || plain || i % 2 === 0 ? shade(SANDSTONE, seed + i, 0.06) : shade(0xd07850, seed + i, 0.1);
    wedge((i / n) * Math.PI + g - e, ((i + 1) / n) * Math.PI - g + e, r, r + thick + (key ? 0.06 : 0), proud + (key ? 0.05 : hash01(seed + i) * 0.006), c);
  }
}

/** Fenster, Tür oder Portal in der Öffnung; Ursprung = Mitte der Unterkante auf der Wandfläche, +Z nach außen. */
function opening(b: PartBin, m: ObsMaterials, o: Opening, seed: number) {
  const r = o.w / 2, spring = o.h - r, depth = 0.32, sand = shade(SANDSTONE, seed, 0.04), white = shade(CREAM, seed, 0.02), full = tone(0xffffff);
  const thick = o.kind === 'gate' ? 0.24 : o.w * 0.24 + 0.02;
  b.within(frame(v3(0, spring, 0)), () => stoneArch(b, m, r, Math.max(thick, r * 0.43), b.far ? 0 : depth, seed, o.kind === 'gate'));
  if (b.far) {
    // Ohne Loch in der Wand: Gewände, helles Rahmenfeld und Glas bzw. Türblatt liegen flach davor
    const field = (mat: THREE.Material, rr: number, z: number, c: THREE.Color) => {
      b.quad(mat, v3(-rr, 0, z), v3(rr, 0, z), v3(rr, spring, z), v3(-rr, spring, z), c);
      const at = (k: number) => v3(-Math.cos((k / 6) * Math.PI) * rr, spring + Math.sin((k / 6) * Math.PI) * rr, z);
      for (let k = 0; k < 6; k++) for (const p of [v3(0, spring, z), at(k + 1), at(k)]) b.vertex(mat, p, v3(0, 0, 1), p.x, p.y, c);
    };
    for (const s of [-1, 1]) b.block(m.stone, s * (r + thick / 2), spring / 2, 0, thick, spring, 0.1, sand);
    field(m.wood, r, 0.03, white);
    if (o.kind === 'window') {
      field(m.glass, r - 0.06, 0.042, full);
      b.block(m.stone, 0, -0.05, 0.05, o.w + 0.36, 0.1, 0.2, sand, 'x');
      b.block(m.wood, 0, o.h / 2, 0.045, 0.06, o.h - 0.05, 0.02, white);
      b.block(m.wood, 0, spring, 0.045, o.w, 0.06, 0.02, white, 'x');
    } else {
      field(m.wood, r - 0.07, 0.042, tone(BLUE));
      if (o.kind === 'gate') b.quad(m.wood, v3(-r + 0.08, 0.02, 0.05), v3(0, 0.02, 0.05), v3(0, o.h - 0.1, 0.05), v3(-r + 0.08, spring + 0.1, 0.05), tone(0x4a3a2c));
    }
    return;
  }
  // Laibung und Gewände aus wechselnd langen Sandsteinen
  const q = Math.max(3, Math.round(spring / 0.27));
  for (const s of [-1, 1]) {
    const f = v3(s * r, 0, 0.03), k = v3(s * r, 0, -depth), up = v3(0, spring, 0), [p0, p1] = s < 0 ? [f, k] : [k, f];
    b.quad(m.stone, p0, p1, p1.clone().add(up), p0.clone().add(up), sand, 1, [seed, 0], [0.75, 0.9]);
    for (let i = 0; i < q; i++) {
      const w = thick * (i % 2 ? 0.78 : 1.1);
      b.block(m.stone, s * (r + w / 2 + 0.002), ((i + 0.5) / q) * spring, 0.0, w, spring / q - 0.008, 0.1, shade(SANDSTONE, seed + i * 3 + s, 0.07), 'y', 0.07);
    }
  }
  if (o.kind === 'window') {
    b.block(m.stone, 0, -0.05, -depth / 2 + 0.1, o.w + 0.36, 0.1, depth + 0.16, shade(SANDSTONE, seed, 0.05), 'x', 0.12);
    for (const s of [-1, 1]) b.block(m.stone, s * (r + 0.06), -0.17, 0.05, 0.1, 0.16, 0.13, sand, 'y', 0.12);
  }
  const fz = -0.15, fw = o.kind === 'window' ? 0.05 : 0.07, segs = 12;
  for (const s of [-1, 1]) b.block(m.wood, s * (r - fw / 2), spring / 2, fz, fw, spring, 0.1, white);
  const rim = (k: number, rr: number) => v3(-Math.cos((k / segs) * Math.PI) * rr, spring + Math.sin((k / segs) * Math.PI) * rr, fz);
  for (let k = 0; k < segs; k++) b.beam(m.wood, rim(k - 0.04, r - fw / 2), rim(k + 1.04, r - fw / 2), 0.1, fw, white, { up: v3(0, 0, 1).cross(rim(k + 1, 1).sub(rim(k, 1))).normalize(), ends: false, bevel: 0 });
  if (o.kind === 'window') {
    // Bleiverglasung: Rautengitter aus Messingruten vor dem Glas
    const zg = fz - 0.03, n = v3(0, 0, 1), lead = tone(0xc9a765);
    b.quad(m.glass, v3(-r, 0, zg), v3(r, 0, zg), v3(r, spring, zg), v3(-r, spring, zg), full);
    for (let k = 0; k < segs; k++) for (const w of [v3(0, spring, zg), rim(k + 1, r).setZ(zg), rim(k, r).setZ(zg)]) b.vertex(m.glass, w, n, 0, 0, full);
    const hw = r - fw, inside = (x: number, y: number) => y > 0.05 && Math.abs(x) < hw && (y < spring || Math.hypot(x, y - spring) < hw);
    const step = 0.2, slope = 1.5;
    for (const s of [-1, 1]) for (let c = -8; c * step < o.h + slope * hw; c++) {
      let from: V | null = null, to: V | null = null;
      for (let i = 0; i <= 60; i++) {
        const x = lerp(-hw, hw, i / 60), y = c * step + s * slope * x;
        if (inside(x, y)) { const w = v3(x, y, zg + 0.012); from ??= w; to = w; }
      }
      if (from && to && from.distanceTo(to) > 0.05) b.beam(m.brass, from, to, 0.012, 0.01, lead, { up: n, bevel: 0, ends: false });
    }
    b.block(m.wood, 0, o.h / 2, fz + 0.01, 0.05, o.h - 0.04, 0.09, white, 'y', 0.05);
    b.block(m.wood, 0, spring, fz + 0.012, o.w - fw, 0.055, 0.09, white, 'x', 0.05);
    b.block(m.wood, 0, 0.03, fz + 0.015, o.w - fw, 0.06, 0.1, white, 'x', 0.05);
    return;
  }
  const inner = r - fw, gold = tone(GOLD);
  const leaf = (x0: number, x1: number, z: number, k: number) => {
    plankLeaf(b, m, x0, x1, inner, spring, 3, z, BLUE, seed + k);
    b.quad(m.wood, v3(x0, 0.03, z + 0.012), v3(x1, 0.03, z + 0.012), v3(x1, archTop(x1, inner, spring), z + 0.012), v3(x0, archTop(x0, inner, spring), z + 0.012), tone(NIGHT));
    const outer = Math.abs(x0) > Math.abs(x1) ? x0 : x1, mid = (x0 + x1) / 2, w = Math.abs(x1 - x0);
    for (const y of [0.28, spring - 0.1]) {
      b.beam(m.brass, v3(outer, y, z + 0.06), v3(outer - Math.sign(outer) * w * 0.8, y, z + 0.06), 0.02, 0.05, gold, { h1: 0.02, bevel: 0 });
    }
    // Kassetten mit goldenem Stern
    for (const y of [spring * 0.32, spring * 0.72]) {
      b.block(m.wood, mid, y, z + 0.055, w * 0.72, spring * 0.3, 0.025, shade(NIGHT, k + y, 0.06), 'y', 0.06);
      b.within(frame(v3(mid, y, z + 0.069)), () => star(b, m.brass, Math.min(w * 0.27, 0.15), 8, gold, 0.4));
    }
  };
  if (o.kind === 'door') {
    leaf(-inner, 0, fz - 0.03, 1); leaf(0, inner, fz - 0.03, 2);
    ball(b, m.brass, v3(0.05, spring * 0.52, fz + 0.05), 0.028, gold, 8, 5);
    return;
  }
  // Portal: rechter Flügel zu, linker steht offen und gibt den Blick in die Halle frei
  leaf(0, inner, fz - 0.03, 1);
  b.within(frame(v3(-inner, 0, fz - 0.05), 1.75).multiply(frame(v3(inner, 0, 0))), () => leaf(-inner, 0, -0.02, 2));
  ball(b, m.brass, v3(0.07, 0.95, fz + 0.05), 0.036, gold, 10, 6);
}

// ── Instrumente ─────────────────────────────────────

/** Himmelsglobus im Holzgestell; `s` = Kugelradius. */
function globe(b: PartBin, m: ObsMaterials, at: V, s: number, seed: number) {
  const gold = tone(GOLD), oak = (k: number) => shade(0x9c5f36, seed + k, 0.08), c = v3(0, s * 2.15, 0);
  b.within(frame(at, seed), () => {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      b.beam(m.wood, pol(a, s * 1.0, 0), pol(a, s * 1.22, c.y - 0.02), s * 0.15, s * 0.15, oak(i), { bevel: 0.2 });
      b.beam(m.wood, pol(a, s * 1.02, s * 0.32), pol(a + TAU / 4, s * 1.02, s * 0.32), s * 0.1, s * 0.1, oak(i + 4));
    }
    b.within(frame(c), () => hoop(b, m.wood, s * 1.26, s * 0.34, s * 0.09, oak(9), 28));
    ball(b, m.wood, c, s, tone(0x3a70c4), 24, 14);
    b.within(frame(c, 0.5, 0, 0.41), () => {
      b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => hoop(b, m.brass, s * 1.09, s * 0.05, s * 0.1, tone(BRASS), 32));
      hoop(b, m.brass, s * 1.0, s * 0.03, s * 0.03, gold, 28);
      for (let i = 0; i < 26; i++) {
        const y = hash01(seed + i * 3) * 1.7 - 0.85, a = hash01(seed + i * 3 + 1) * TAU, rr = Math.sqrt(1 - y * y);
        b.within(frame(pol(a, rr * s * 1.004, y * s), a, -Math.asin(y)), () => star(b, m.brass, s * (0.05 + hash01(i) * 0.06), 5, gold));
      }
    });
  });
}

/** Armillarsphäre: Meridian, Äquator, Wendekreise und breite Ekliptik mit Tierkreis-Teilung. */
function armillary(b: PartBin, m: ObsMaterials, c: V, R: number, seed: number) {
  const gold = tone(GOLD), brass = tone(BRASS);
  if (b.far && R < 0.3) return;
  b.within(frame(c, seed), () => {
    b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => hoop(b, m.brass, R, R * 0.04, R * 0.11, brass, 48));
    b.within(frame(v3(0, 0, 0), Math.PI / 2, Math.PI / 2), () => hoop(b, m.brass, R * 0.95, R * 0.03, R * 0.06, gold, 48));
    b.within(frame(v3(0, 0, 0), 0, 0.72), () => {
      hoop(b, m.brass, R * 0.96, R * 0.04, R * 0.09, brass, 48);
      for (const s of [-1, 1]) b.within(frame(v3(0, s * R * 0.4, 0)), () => hoop(b, m.brass, R * 0.87, R * 0.03, R * 0.05, gold, 40));
      rod(b, m.brass, v3(0, -R * 1.22, 0), v3(0, R * 1.22, 0), R * 0.022, gold);
      b.beam(m.brass, v3(0, R * 1.2, 0), v3(0, R * 1.42, 0), R * 0.14, R * 0.14, gold, { w1: 0.004, h1: 0.004, bevel: 0.2 });
      b.within(frame(v3(0, 0, 0), 0, 0.41), () => {
        hoop(b, m.brass, R * 0.9, R * 0.03, R * 0.26, tone(0xe6b04a), 48);
        for (let i = 0; i < 12; i++) b.within(frame(pol((i / 12) * TAU, R * 0.92, 0), (i / 12) * TAU), () => star(b, m.wood, R * 0.085, 6, tone(NIGHT), 0.45));
      });
    });
    ball(b, m.wood, v3(0, 0, 0), R * 0.17, tone(0x4a88cc), 14, 9);
  });
}

/** Fernrohr entlang +Z, Ursprung am Drehpunkt; `L` = Länge vor dem Drehpunkt. */
function telescope(b: PartBin, m: ObsMaterials, L: number, r: number) {
  const gold = tone(GOLD), leather = tone(0xa8402e), back = L * 0.5;
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => {
    turned(b, m.wood, [[r * 0.72, -back * 0.72], [r * 0.72, 0], [r, 0.0], [r, L * 0.8]], 22, (a) => leather.clone().multiplyScalar(0.94 + 0.06 * Math.sin(a * 5)));
    turned(b, m.brass, [[r, L * 0.8], [r * 1.1, L * 0.8], [r * 1.2, L], [r * 1.1, L], [r, L * 0.93]], 24, () => gold);
    b.lathe(m.brass, [[r * 1.02, L * 0.94], [r * 0.6, L * 0.96], [0.001, L * 0.965]], 20, () => tone(0x24405c)); // Linse (leuchtet nachts nicht wie Fensterglas)
    for (const y of [0.0, L * 0.27, L * 0.54, L * 0.79]) turned(b, m.brass, [[r * 0.98, y - r * 0.16], [r * 1.1, y - r * 0.13], [r * 1.1, y + r * 0.13], [r * 0.98, y + r * 0.16]], 22, () => gold);
    turned(b, m.brass, [[0.001, -back], [r * 0.3, -back], [r * 0.3, -back * 0.9], [r * 0.5, -back * 0.88], [r * 0.5, -back * 0.72], [r * 0.8, -back * 0.72], [r * 0.8, -back * 0.66], [r * 0.7, -back * 0.66]], 18, () => gold);
  });
  // Sucherrohr
  const y = r * 1.45;
  rod(b, m.brass, v3(0, y, -back * 0.5), v3(0, y, L * 0.22), r * 0.2, gold, r * 0.26);
  for (const z of [-back * 0.3, L * 0.12]) b.block(m.brass, 0, r * 1.1, z, r * 0.12, r * 0.6, r * 0.2, gold, 'y', 0);
}

// ── Turm ────────────────────────────────────────────

function buildTower(b: PartBin, m: ObsMaterials) {
  const sand = (s: number, k = 0.05) => shade(SANDSTONE, s, k), gold = tone(GOLD);
  // Sockel mit Wulst
  turned(b, m.stone, [[RG + 0.26, 0], [RG + 0.26, 0.3], [RG + 0.2, 0.38], [RG + 0.08, FLOOR], [RG - 0.1, FLOOR]], 54, (a) => sand(Math.floor(a * 5.1), 0.07).multiplyScalar(0.93));
  // Erdgeschoss: einzelne Quader im Verband, an den Öffnungen abgeschnitten
  roundWall(b, m.stone, RG, FLOOR, G_TOP, GROUND_OPENINGS, 2, () => ({ c: tone(MORTAR), s: 0.72 }));
  const ROWS = b.far ? 4 : 8, rh = (G_TOP - FLOOR) / ROWS;
  for (let j = 0; j < ROWS; j++) {
    const y0 = FLOOR + j * rh, y1 = y0 + rh, N = b.far ? 16 : 24, ym = (y0 + y1) / 2;
    for (let i = 0; i < N; i++) {
      let a0 = ((i + (j % 2) * 0.5) / N) * TAU, a1 = a0 + TAU / N;
      let hidden = Math.abs(angDist((a0 + a1) / 2, STAIR.a)) < 0.2;
      for (const o of GROUND_OPENINGS) {
        if (ym < o.y || ym > o.y + o.h) continue;
        const half = Math.asin(o.w / 2 / RG) + 0.02, l = angDist(a0, o.a), r = angDist(a1, o.a);
        if (Math.abs(l) > 1 || Math.abs(r) > 1) continue;
        if (l > -half && r < half) hidden = true;
        else if (l < -half && r > -half) a1 = Math.min(a1, a0 + (-half - l));
        else if (l < half && r > half) a0 = a0 + (half - l);
      }
      if (hidden || a1 - a0 < 0.03) continue;
      const g = 0.0022, foot = 0.86 + 0.14 * smoothstep(y0, FLOOR, FLOOR + 1);
      curvedBlock(b, m.stone, RG, a0 + g, a1 - g, y0 + 0.006, y1 - 0.006, 0.03 + hash01(i + j * 40) * 0.012, 0.022, pick(ASHLAR_TONES, i * 7 + j * 50).multiplyScalar(foot));
    }
  }
  GROUND_OPENINGS.forEach((o, i) => atOpening(b, RG + 0.03, o, () => opening(b, m, o, 100 + i * 19)));

  // Gurtgesims
  turned(b, m.stone, [[RG, G_TOP], [RG + 0.1, G_TOP + 0.03], [RG + 0.1, G_TOP + 0.1], [RG + 0.17, G_TOP + 0.15], [RG + 0.17, G_TOP + 0.22], [RU, U_BOT]], 54, (a) => sand(Math.floor(a * 6.2)));

  // Obergeschoss: Backstein mit Pilastern
  roundWall(b, m.brick, RU, U_BOT, U_TOP, UPPER_OPENINGS, BRICK_TILE, (a, y) => {
    const n = soft(Math.sin(a) * 4 + 9, y * 0.9 + Math.cos(a) * 4 + 9, 71);
    return { c: tone(0xffffff), s: (0.94 + n * 0.16) * (1 - 0.22 * smoothstep(y, U_TOP - 0.5, U_TOP)) * (0.88 + 0.12 * smoothstep(y, U_BOT, U_BOT + 0.4)) };
  });
  UPPER_OPENINGS.forEach((o, i) => atOpening(b, RU, o, () => {
    opening(b, m, o, 300 + i * 23);
    // Verdachung mit goldener Sonne
    b.block(m.stone, 0, o.h + 0.31, 0.06, o.w + 0.5, 0.09, 0.2, sand(i), 'x', 0.1);
    for (const s of [-1, 1]) b.beam(m.stone, v3(s * (o.w / 2 + 0.25), o.h + 0.39, 0.06), v3(0, o.h + 0.6, 0.06), 0.18, 0.07, sand(i + s), { bevel: 0.1 });
    b.within(frame(v3(0, o.h + 0.445, 0.05)), () => star(b, m.brass, 0.085, 8, gold, 0.5));
  }));
  for (let k = 0; k < 9; k++) {
    const a = (k + 0.5) * BAY, h = 0.14 / RU, c = sand(k + 60, 0.04);
    curvedBlock(b, m.stone, RU, a - h * 1.35, a + h * 1.35, U_BOT, U_BOT + 0.42, 0.16, 0.02, c, true);
    curvedBlock(b, m.stone, RU, a - h * 1.18, a + h * 1.18, U_BOT + 0.42, U_BOT + 0.5, 0.14, 0.02, c, true);
    curvedBlock(b, m.stone, RU, a - h, a + h, U_BOT + 0.5, U_TOP - 0.3, 0.1, 0.018, c, true);
    curvedBlock(b, m.stone, RU, a - h * 1.15, a + h * 1.15, U_TOP - 0.3, U_TOP - 0.25, 0.13, 0.012, c, true);
    curvedBlock(b, m.stone, RU, a - h * 1.05, a + h * 1.05, U_TOP - 0.25, U_TOP - 0.08, 0.12, 0.012, c, true);
    curvedBlock(b, m.stone, RU, a - h * 1.5, a + h * 1.5, U_TOP - 0.08, U_TOP, 0.18, 0.015, c, true);
    b.within(frame(pol(a, RU + 0.125, U_TOP - 0.17), a), () => {
      for (const s of [-1, 1]) b.within(frame(v3(s * 0.11, 0.0, 0), 0, Math.PI / 2), () => turned(b, m.brass, [[0.055, -0.01], [0.055, 0.03], [0.03, 0.035], [0.001, 0.05]], 10, () => gold));
      star(b, m.brass, 0.07, 6, gold);
    });
  }

  // Blauer Fries mit goldenen Sternen
  const F0 = U_TOP, F1 = 7.52;
  turned(b, m.stone, [[RU, F0], [RU + 0.13, F0 + 0.02], [RU + 0.13, F0 + 0.09], [RU + 0.05, F0 + 0.11], [RU + 0.05, F1]], 54, (_a, k) => (k >= 7 ? tone(BLUE) : sand(3)));
  for (const y of [F0 + 0.125, F1 - 0.015]) b.within(frame(v3(0, y, 0)), () => hoop(b, m.brass, RU + 0.055, 0.03, 0.026, gold, 54));
  for (let k = 0; k < 54; k++) {
    const a = (k / 54) * TAU, big = k % 3 === 0;
    b.within(frame(pol(a, RU + 0.056, (F0 + F1) / 2 + 0.05 + (big ? 0 : k % 3 === 1 ? 0.08 : -0.08)), a), () => star(b, m.brass, big ? 0.15 : 0.06, big ? 8 : 5, gold, big ? 0.38 : 0.42));
  }

  // Kranzgesims mit Zahnschnitt und Konsolen
  turned(b, m.stone, [[RU + 0.05, F1], [RU + 0.16, F1 + 0.02], [RU + 0.16, F1 + 0.1], [RU + 0.14, F1 + 0.1], [RU + 0.14, F1 + 0.3], [DECK_R - 0.08, F1 + 0.32], [DECK_R - 0.06, F1 + 0.4], [DECK_R, F1 + 0.46], [DECK_R, DECK - 0.03], [DECK_R - 0.03, DECK], [DRUM_R - 0.1, DECK]], 60, (a, k) => (k >= 19 ? sand(Math.floor(a * 7), 0.04).multiplyScalar(0.96) : sand(Math.floor(a * 7), 0.04)));
  for (let k = 0; k < (b.far ? 0 : 90); k++) {
    const a = (k / 90) * TAU;
    b.within(frame(pol(a, RU + 0.185, F1 + 0.055), a), () => b.block(m.stone, 0, 0, 0, 0.11, 0.09, 0.09, sand(k), 'y', 0));
  }
  for (let k = 0; k < 36; k++) {
    const a = ((k + 0.5) / 36) * TAU, c = sand(k + 9, 0.06);
    b.within(frame(pol(a, 0, 0), a), () => {
      b.beam(m.stone, v3(0, F1 + 0.21, RU + 0.1), v3(0, F1 + 0.26, DECK_R - 0.16), 0.15, 0.2, c, { h1: 0.1, bevel: 0.1 });
      ball(b, m.brass, v3(0, F1 + 0.24, DECK_R - 0.15), 0.045, gold, 6, 4);
    });
  }
  // Terrassenplatten
  for (let j = 0; j < 2; j++) for (let i = 0; i < 28; i++) {
    const r0 = DRUM_R + 0.04 + j * 0.62, r1 = r0 + 0.61, a0 = ((i + j * 0.5) / 28) * TAU, a1 = a0 + TAU / 28;
    paver(b, m, r0, r1, a0, a1, DECK + 0.025, (i + j) % 2 ? 0xe4d6bc : 0xcdbb9a, i + j * 30);
  }

  // Balustrade: gedrehte Baluster, Pfeiler mit Kugeln bzw. kleinen Obelisken
  const BR = DECK_R - 0.17, near = (a: number) => {
    const p = pol(a, BR, 0), c = pol(STAIR.a, STAIR.d, 0);
    return p.distanceTo(c) < STAIR.r + 0.04;
  };
  const P = 18, by = DECK + 0.03;
  for (let k = 0; k < P; k++) {
    const a = ((k + 0.5) / P) * TAU, da = TAU / P;
    if (!near(a)) b.within(frame(pol(a, BR, by), a), () => {
      b.block(m.stone, 0, 0.44, 0, 0.21, 0.88, 0.21, sand(k + 20), 'y', 0.07);
      b.block(m.stone, 0, 0.92, 0, 0.28, 0.08, 0.28, sand(k + 21), 'y', 0.1);
      if (k % 2) b.beam(m.stone, v3(0, 0.96, 0), v3(0, 1.42, 0), 0.17, 0.17, sand(k + 22), { w1: 0.03, h1: 0.03, bevel: 0.05 });
      ball(b, m.brass, v3(0, k % 2 ? 1.45 : 1.06, 0), k % 2 ? 0.05 : 0.105, gold, 12, 7);
    });
    const N = 5;
    for (let i = 0; i < N; i++) {
      if (b.far && i % 2) continue;
      const s0 = a + 0.032 + ((da - 0.064) * i) / N, s1 = a + 0.032 + ((da - 0.064) * Math.min(N, i + (b.far ? 2 : 1))) / N, mid = (s0 + s1) / 2;
      if (near(mid)) continue;
      curvedBlock(b, m.stone, BR - 0.11, s0, s1, by, by + 0.1, 0.22, 0.012, sand(k), true);
      curvedBlock(b, m.stone, BR - 0.12, s0, s1, by + 0.74, by + 0.86, 0.24, 0.015, sand(k), true);
      // Innenseite des Handlaufs
      b.quad(m.stone, pol(s1, BR - 0.15, by + 0.74), pol(s0, BR - 0.15, by + 0.74), pol(s0, BR - 0.15, by + 0.86), pol(s1, BR - 0.15, by + 0.86), sand(k));
      b.within(frame(pol(mid, BR, by + 0.1)), () => b.lathe(m.stone, b.far ? [[0.05, 0], [0.08, 0.22], [0.05, 0.64]] : [[0.062, 0], [0.062, 0.045], [0.034, 0.07], [0.04, 0.12], [0.066, 0.22], [0.06, 0.3], [0.034, 0.43], [0.03, 0.5], [0.05, 0.54], [0.058, 0.6], [0.058, 0.64]], 7, () => sand(k * 5 + i, 0.05)));
    }
  }

  // Tambour unter der Kuppel
  roundWall(b, m.brick, DRUM_R, DECK, DOME_Y - 0.3, DRUM_OPENINGS, BRICK_TILE, (_a, y) => ({ c: tone(0xffffff), s: (0.8 + 0.2 * smoothstep(y, DECK, DECK + 0.4)) * (1 - 0.2 * smoothstep(y, DOME_Y - 0.6, DOME_Y - 0.3)) }));
  DRUM_OPENINGS.forEach((o, i) => atOpening(b, DRUM_R, o, () => opening(b, m, o, 500 + i * 29)));
  turned(b, m.stone, [[DRUM_R + 0.12, DECK], [DRUM_R + 0.12, DECK + 0.12], [DRUM_R, DECK + 0.18]], 40, (a) => (Math.abs(angDist(a, 0.52)) < 0.16 ? sand(1).multiplyScalar(0.95) : sand(1)));
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU, h = 0.1 / DRUM_R;
    curvedBlock(b, m.stone, DRUM_R, a - h, a + h, DECK + 0.1, DOME_Y - 0.3, 0.08, 0.015, sand(k + 80), true);
    b.within(frame(pol(a, DRUM_R + 0.082, DOME_Y - 0.62), a), () => star(b, m.brass, 0.085, 8, gold, 0.4));
  }
  // Laufring aus Messing mit Rollen
  turned(b, m.stone, [[DRUM_R, DOME_Y - 0.36], [DRUM_R + 0.14, DOME_Y - 0.32], [DRUM_R + 0.24, DOME_Y - 0.24], [DRUM_R + 0.24, DOME_Y - 0.17], [DRUM_R - 0.3, DOME_Y - 0.17]], 48, () => sand(5));
  b.within(frame(v3(0, DOME_Y - 0.15, 0)), () => hoop(b, m.brass, DRUM_R + 0.1, 0.12, 0.05, tone(BRASS), 48));
  b.lathe(m.wood, [[DRUM_R - 0.04, DOME_Y - 0.18], [DRUM_R - 0.04, DOME_Y - 0.02]], 36, () => tone(0x6a5238));
  for (let k = 0; k < (b.far ? 0 : 30); k++) {
    const a = (k / 30) * TAU;
    b.within(frame(pol(a, DRUM_R + 0.1, DOME_Y - 0.08), a, Math.PI / 2), () => turned(b, m.brass, [[0.001, -0.06], [0.05, -0.06], [0.05, 0.06], [0.001, 0.065]], 10, () => gold));
  }
}

/** Halle hinter dem Portal: Schachbrettboden, helle Wände, Wendeltreppe, Regal und großer Himmelsglobus. */
function buildHall(b: PartBin, m: ObsMaterials) {
  if (b.far) return;
  const R = RG - 0.3, y0 = FLOOR + 0.012;
  for (let i = -5; i < 5; i++) for (let k = -5; k < 6; k++) {
    const s = 0.54, x = i * s, z = k * s;
    if (Math.hypot(x + s / 2, z + s / 2) > R + 0.25) continue;
    b.quad(m.stone, v3(x, y0, z + s), v3(x + s, y0, z + s), v3(x + s, y0, z), v3(x, y0, z), (i + k) % 2 ? tone(0xe8dcc4) : tone(0x8898b0), 1, [i * 0.3, k * 0.3]);
  }
  // Innenschale: von innen sichtbar, vorn für das Portal offen
  b.grid(m.stone, range(0.24, TAU - 0.24, 30), [FLOOR, 1.5, G_TOP], (a, y) => ({ p: pol(a, R, y), uv: [a * 2, y], c: y < 1 ? tone(0xd8b888) : tone(0xfaeac8), s: 0.95 }), { flip: true });
  plankDisc(b, m, R + 0.1, G_TOP - 0.05, OAK, true);
  // Schwelle zwischen Freitreppe und Hallenboden
  b.block(m.stone, 0, FLOOR - 0.045, RG - 0.32, 1.3, 0.12, 0.8, shade(SANDSTONE, 7, 0.04), 'x', 0.03);
  for (let i = -2; i <= 2; i++) b.block(m.wood, i * 0.95, G_TOP - 0.14, 0, 0.14, 0.18, 2 * Math.sqrt(R * R - i * i * 0.9), shade(OAK_DARK, i + 9), 'z');
  globe(b, m, v3(-0.32, y0, 0.35), 0.36, 3);
  // Bücherwand
  b.within(frame(v3(-0.3, y0, -R + 0.42)), () => {
    for (const x of [-1.05, 0, 1.05]) b.block(m.wood, x, 1.1, 0, 0.06, 2.2, 0.34, shade(OAK, x + 4), 'y');
    for (let j = 0; j < 5; j++) {
      b.block(m.wood, 0, 0.1 + j * 0.5, 0, 2.15, 0.05, 0.34, shade(OAK, j), 'x');
      if (j === 4) continue;
      for (let x = -0.98; x < 0.96;) {
        const k = Math.round(x * 100) + j * 77, w = 0.05 + hash01(k) * 0.05, h = 0.26 + hash01(k + 1) * 0.14;
        if (Math.abs(x) > 0.07) b.block(m.wood, x + w / 2, 0.125 + j * 0.5 + h / 2, 0.02, w - 0.006, h, 0.22, shade([0xb04a38, 0x3a68a8, 0xd0a050, 0x5a8a60, 0xe0d0b0][Math.floor(hash01(k + 2) * 5)], k, 0.12), 'y', 0.1);
        x += w;
      }
    }
  });
}

/** Portal: Freitreppe, zwei Säulen, Gebälk und Dreiecksgiebel mit goldener Sonne. */
function buildPortal(b: PartBin, m: ObsMaterials) {
  const c = (s: number) => shade(SANDSTONE, s, 0.05), gold = tone(GOLD);
  const steps: Array<[number, number, number]> = [[0.0, 4.55, 3.3], [0.167, 4.2, 2.95], [0.333, 3.85, 2.6]];
  steps.forEach(([y, z1, w], j) => {
    const n = 4 - (j % 2);
    for (let i = 0; i < n; i++) b.block(m.stone, (i - (n - 1) / 2) * (w / n), y + 0.083, (z1 + 2.7) / 2, w / n - 0.008, 0.166, z1 - 2.7, shade(SANDSTONE, j * 9 + i, 0.08), 'x', j === 0 ? 0.08 : 0.08);
  });
  const cz = 3.42;
  for (const s of [-1, 1]) {
    b.block(m.stone, s * 1.0, FLOOR + 0.16, cz, 0.46, 0.32, 0.46, c(s), 'y', 0.05);
    column(b, m, s * 1.0, cz, FLOOR + 0.32, 2.16, 0.145, shade(0xfaeac8, s, 0.02));
    // Wandvorlage hinter der Säule
    b.block(m.stone, s * 1.0, FLOOR + 1.24, 2.94, 0.34, 2.48, 0.26, c(s + 4), 'y', 0.05);
  }
  const y = FLOOR + 2.48, zc = 3.18;
  b.block(m.stone, 0, y + 0.07, zc, 2.44, 0.14, 0.8, c(10), 'x', 0.06);
  b.block(m.wood, 0, y + 0.23, zc - 0.03, 2.36, 0.19, 0.74, tone(BLUE), 'x', 0.02);
  for (let i = -4; i <= 4; i++) b.within(frame(v3(i * 0.26, y + 0.235, zc + 0.342)), () => star(b, m.brass, i % 2 ? 0.045 : 0.075, i % 2 ? 5 : 8, gold, 0.4));
  b.block(m.stone, 0, y + 0.37, zc + 0.02, 2.66, 0.1, 0.9, c(11), 'x', 0.1);
  // Giebel
  const gy = y + 0.42, gw = 1.27, gh = 0.62, zf = zc + 0.36;
  const n = v3(0, 0, 1);
  for (const p of [v3(-gw, gy, zf), v3(gw, gy, zf), v3(0, gy + gh, zf)]) b.vertex(m.stone, p, n, p.x, p.y, tone(0xfaeac8));
  for (const s of [-1, 1]) {
    b.beam(m.stone, v3(s * (gw + 0.1), gy + 0.03, zc + 0.02), v3(-s * 0.02, gy + gh + 0.09, zc + 0.02), 0.92, 0.1, c(12 + s), { bevel: 0.05 });
    b.block(m.stone, s * (gw - 0.02), gy + 0.16, zc + 0.28, 0.2, 0.16, 0.2, c(15), 'y', 0.08);
    ball(b, m.brass, v3(s * (gw - 0.02), gy + 0.33, zc + 0.28), 0.1, gold, 12, 7);
  }
  b.within(frame(v3(0, gy + 0.22, zf + 0.005)), () => {
    star(b, m.brass, 0.21, 16, gold, 0.6);
    b.blob(m.brass, v3(0, 0, 0.05), 0.095, 0.095, 0.04, tone(0xffd870), 1, 1, 0, 14, 6);
  });
  // Laternen neben dem Portal
  for (const s of [-1, 1]) b.within(frame(pol(s * 0.475, RG + 0.04, 2.25), s * 0.475), () => lantern(b, m));
}

function lantern(b: PartBin, m: ObsMaterials) {
  const c = tone(BRASS);
  b.beam(m.brass, v3(0, 0.2, 0), v3(0, 0.26, 0.3), 0.03, 0.03, c);
  b.beam(m.brass, v3(0, 0.02, 0), v3(0, 0.23, 0.22), 0.02, 0.02, c);
  b.block(m.glass, 0, 0, 0.3, 0.12, 0.2, 0.12, tone(0xffffff));
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.block(m.brass, x * 0.065, 0, 0.3 + z * 0.065, 0.016, 0.22, 0.016, c, 'y', 0);
  b.block(m.brass, 0, -0.115, 0.3, 0.17, 0.025, 0.17, c, 'y', 0);
  b.within(frame(v3(0, 0.1, 0.3), Math.PI / 4), () => turned(b, m.brass, [[0.13, 0], [0.04, 0.1], [0.001, 0.15]], 4, () => c));
}

// ── Astronomische Uhr ───────────────────────────────

const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

/** Zifferblatt: Stundenring mit römischen Zahlen, Tierkreisring und Sternenhimmel in der Mitte. */
function buildClockFace(b: PartBin, m: ObsMaterials) {
  const gold = tone(GOLD), blue = tone(BLUE), night = tone(0x213c7c), cream = tone(0xf8eed8);
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => {
    turned(b, m.stone, [[0.93, -0.2], [0.93, 0.05], [0.89, 0.1], [0.83, 0.1], [0.8, 0.05]], 48, () => shade(SANDSTONE, 4, 0.02));
    b.lathe(m.brass, [[0.835, 0.07], [0.82, 0.095], [0.795, 0.09], [0.785, 0.04]], 48, () => gold);
  });
  ring(b, m.stone, 0.55, 0.8, 0.04, 48, () => blue);
  ring(b, m.brass, 0.535, 0.56, 0.048, 48, () => gold);
  ring(b, m.stone, 0.36, 0.54, 0.044, 48, (k) => (Math.floor(k / 4) % 2 ? cream : tone(0xeed9ac)));
  ring(b, m.brass, 0.345, 0.365, 0.052, 40, () => gold);
  ring(b, m.stone, 0.001, 0.35, 0.046, 32, () => night);
  const stroke = (x0: number, y0: number, x1: number, y1: number, w: number) => b.beam(m.brass, v3(x0, y0, 0.05), v3(x1, y1, 0.05), w, 0.014, gold, { up: v3(0, 0, 1), bevel: 0 });
  if (b.far) return;
  for (let i = 0; i < 60; i++) if (i % 5) b.within(frame(v3(0, 0, 0), 0, 0, (i / 60) * TAU), () => stroke(0, 0.755, 0, 0.78, 0.008));
  ROMAN.forEach((txt, i) => b.within(frame(v3(0, 0, 0), 0, 0, (-i / 12) * TAU), () => {
    const wOf = (ch: string) => (ch === 'I' ? 0.036 : 0.078), total = [...txt].reduce((s, ch) => s + wOf(ch), 0);
    let x = -total / 2;
    for (const ch of txt) {
      const w = wOf(ch), y0 = 0.605, y1 = 0.735, l = x + 0.012, r = x + w - 0.012;
      if (ch === 'I') stroke(x + w / 2, y0, x + w / 2, y1, 0.016);
      else if (ch === 'V') { stroke(x + w / 2, y0, l, y1, 0.017); stroke(x + w / 2, y0, r, y1, 0.012); } else { stroke(l, y1, r, y0, 0.017); stroke(l, y0, r, y1, 0.012); }
      x += w;
    }
  }));
  // Tierkreis: je Feld ein kleines Sternbild
  for (let i = 0; i < 12; i++) b.within(frame(v3(0, 0, 0), 0, 0, -((i + 0.5) / 12) * TAU), () => {
    let last: V | null = null;
    for (let k = 0; k < 4; k++) {
      const p = v3((k - 1.5) * 0.045, 0.45 + (hash01(i * 7 + k) - 0.5) * 0.1, 0.048);
      b.within(frame(p), () => star(b, m.brass, 0.017 + hash01(i + k * 3) * 0.008, 5, tone(0xb87a20)));
      if (last) b.beam(m.stone, last, p, 0.005, 0.004, tone(BLUE), { up: v3(0, 0, 1), bevel: 0 });
      last = p;
    }
  });
  for (let i = 0; i < 34; i++) {
    const a = hash01(i * 3 + 5) * TAU, r = 0.08 + Math.sqrt(hash01(i * 3 + 6)) * 0.24;
    b.within(frame(v3(Math.sin(a) * r, Math.cos(a) * r, 0.048)), () => star(b, m.brass, 0.008 + hash01(i) * 0.014, 5, gold));
  }
}

/** Zeiger als eigenes, bewegtes Teil: Sonnenzeiger lang, Mondzeiger kurz. */
function buildHand(m: ObsMaterials, moon: boolean, far: boolean): THREE.Group {
  const b = new PartBin(far), gold = tone(0xffd460), L = moon ? 0.46 : 0.74, z = moon ? 0.075 : 0.1;
  b.beam(m.brass, v3(0, -0.16, z), v3(0, L, z), far ? 0.05 : 0.036, 0.014, gold, { up: v3(0, 0, 1), w1: 0.012, bevel: 0.1 });
  if (moon) {
    // Halb goldene, halb nachtblaue Mondkugel
    b.blob(m.brass, v3(0, 0.3, z + 0.01), 0.062, 0.062, 0.035, tone(0xf4f0e4), 1, 1, 0, 14, 7);
    b.blob(m.stone, v3(0.024, 0.3, z + 0.018), 0.048, 0.056, 0.034, tone(NIGHT), 1, 1, 0, 12, 7);
  } else {
    b.within(frame(v3(0, 0.45, z + 0.006)), () => { star(b, m.brass, 0.1, 12, gold, 0.62); ball(b, m.brass, v3(0, 0, 0.012), 0.042, gold, 12, 6); });
    ball(b, m.brass, v3(0, 0, z + 0.012), 0.05, gold, 12, 6);
  }
  return b.build();
}

// ── Kuppel ──────────────────────────────────────────

const domePoint = (phi: number, th: number, off = 0) => v3((DOME.r + off) * Math.sin(th) * Math.sin(phi), (DOME.h + off) * Math.cos(th), (DOME.r + off) * Math.sin(th) * Math.cos(phi));
/** Halber Öffnungswinkel des Spalts auf der Höhe `th` (0 = Scheitel). */
const slitPhi = (th: number) => Math.asin(Math.min(1, DOME.slit / (DOME.r * Math.sin(th))));
/** Punkt auf der Kuppel mit festem x (Kanten und Läden des Spalts). */
function slitPoint(x: number, th: number, off = 0): V {
  const r = (DOME.r + off) * Math.sin(th);
  return v3(x, (DOME.h + off) * Math.cos(th), Math.sqrt(Math.max(0, r * r - x * x)));
}

function buildDome(m: ObsMaterials, far: boolean): THREE.Group {
  const b = new PartBin(far), gold = tone(GOLD), brass = tone(BRASS);
  const SEG = 24, ROWS = 8, ths = range(Math.PI / 2, DOME.cap, ROWS), OPEN = ths[1];
  // Fußring
  turned(b, m.brass, [[DOME.r - 0.16, -0.05], [DOME.r + 0.1, -0.05], [DOME.r + 0.1, 0.03], [DOME.r + 0.05, 0.08], [DOME.r - 0.02, 0.1]], 48, () => brass);
  for (let k = 0; k < (far ? 0 : 48); k++) b.within(frame(pol((k / 48) * TAU, DOME.r + 0.1, -0.01), (k / 48) * TAU), () => ball(b, m.brass, v3(0, 0, 0), 0.022, gold, 6, 4));
  // Kupferbleche: jedes mit eigenem Farbton, untere Kante überlappt leicht
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < SEG; i++) {
    const p0 = (i / SEG) * TAU, p1 = ((i + 1) / SEG) * TAU, open = j > 0;
    const lim = (phi: number, th: number) => (open ? clamp(phi, slitPhi(th), TAU - slitPhi(th)) : phi);
    if (open && [ths[j], ths[j + 1]].every((th) => lim(p0, th) !== p0 && lim(p1, th) !== p1)) continue;
    const c = pick(PATINA_TONES, i * 13 + j * 71), uv = [hash01(i + j * 9) * 3, hash01(i * 3 + j) * 3];
    b.grid(m.patina, far ? [0, 1] : [0, 0.5, 1], far ? [0, 1] : [0, 0.5, 1], (u, v) => {
      const th = lerp(ths[j], ths[j + 1], v) + (v === 0 ? 0.012 : 0), phi = lim(lerp(p0, p1, u), th);
      return { p: domePoint(phi, Math.min(th, Math.PI / 2), 0.024 * (1 - v)), uv: [phi * 1.2 + uv[0], v * 0.4 + uv[1]], c, s: 0.9 + 0.1 * v };
    });
  }
  // Rippen vergoldet, dazwischen Stehfalze
  for (let i = 0; i < SEG; i++) {
    const phi = (i / SEG) * TAU, rib = i % 2 === 0, w = rib ? 0.075 : 0.03, h = rib ? 0.09 : 0.055;
    const free = (th: number) => (th >= OPEN && i > 0) || (phi > slitPhi(th) + 0.05 && phi < TAU - slitPhi(th) - 0.05);
    const n = far ? 7 : 14, ks = range(Math.PI / 2, DOME.cap, n);
    if (far && !rib) continue;
    for (let k = 0; k < n; k++) {
      if (!free(ks[k]) || !free(ks[k + 1])) continue;
      const p = domePoint(phi, ks[k], 0.02), q = domePoint(phi, ks[k + 1], 0.02);
      b.beam(rib ? m.brass : m.patina, p.clone().lerp(q, -0.03), q.clone().lerp(p, -0.03), w, h, rib ? gold : tone(0x7cc0a8), { up: p.clone().normalize(), bevel: rib ? 0.22 : 0, ends: false });
    }
  }
  // Innenschale aus Holz, durch den Spalt sichtbar
  const inThs = [...range(Math.PI / 2, OPEN, 1), ...range(OPEN, 0.18, 12)];
  inThs.forEach((th, j) => {
    if (j === inThs.length - 1 || inThs[j + 1] === th) return;
    const open = j > 1, s = (t: number) => (open ? slitPhi(t) : 0);
    b.grid(m.wood, range(0, 1, far ? 14 : 36), [0, 1], (u, v) => {
      const t = v ? inThs[j + 1] : th, phi = lerp(s(t), TAU - s(t), u);
      return { p: domePoint(phi, t, -0.09), uv: [phi * 2, (Math.PI / 2 - t) * 2], c: shade(0xd8b486, j, 0.06) };
    }, { flip: true });
  });
  for (let i = 1; i < (far ? 0 : 12); i++) {
    const phi = (i / 12) * TAU, ks = range(Math.PI / 2, 0.35, 8);
    for (let k = 0; k < 8; k++) if (slitPhi(ks[k + 1]) + 0.06 < Math.min(phi, TAU - phi)) b.beam(m.wood, domePoint(phi, ks[k], -0.13), domePoint(phi, ks[k + 1], -0.13), 0.07, 0.08, shade(OAK_DARK, i), { up: domePoint(phi, ks[k]).normalize(), ends: false, bevel: 0 });
  }
  // Rahmen des Spalts und aufgeschobene Läden
  const top = Math.asin((DOME.slit + 0.03) / DOME.r), es = range(OPEN, top, 16);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 16; k++) {
      const p = slitPoint(s * DOME.slit, es[k], -0.02), q = slitPoint(s * DOME.slit, es[k + 1], -0.02), up = v3(0, p.y, p.z).normalize();
      b.beam(m.wood, p.clone().lerp(q, -0.03), q.clone().lerp(p, -0.03), 0.075, 0.24, shade(CREAM, 1, 0.01), { up, bevel: 0.08, ends: k === 0 });
    }
    const x0 = DOME.slit + 0.05, x1 = DOME.slit * 2 + 0.02, off = 0.13, xs = s > 0 ? range(x0, x1, 3) : range(-x1, -x0, 3);
    const ts = range(OPEN - 0.03, Math.asin((x1 + 0.06) / (DOME.r + off)), 12);
    b.grid(m.patina, xs, ts, (x, th) => ({ p: slitPoint(x, th, off), uv: [x, th], c: shade(0x8ed2bc, Math.floor(th * 5), 0.05) }));
    b.grid(m.patina, xs, ts, (x, th) => ({ p: slitPoint(x, th, off - 0.045), uv: [x, th], c: tone(0x6fb8a2), s: 0.7 }), { flip: true });
    for (const x of [x0, x1]) for (let k = 0; k < 12; k++) {
      const p = slitPoint(s * x, ts[k], off - 0.02), q = slitPoint(s * x, ts[k + 1], off - 0.02);
      b.beam(m.brass, p.clone().lerp(q, -0.04), q.clone().lerp(p, -0.04), 0.035, 0.08, gold, { up: p.clone().normalize(), bevel: 0.15, ends: k === 0 || k === 11 });
    }
    for (const k of [0, 6, 12]) b.beam(m.brass, slitPoint(s * x0, ts[k], off + 0.01), slitPoint(s * x1, ts[k], off + 0.01), 0.05, 0.035, gold, { up: slitPoint(s * x0, ts[k]).normalize(), bevel: 0.15 });
  }
  const sill = slitPoint(0, OPEN, 0.02);
  b.block(m.wood, 0, sill.y, sill.z - 0.02, DOME.slit * 2 + 0.16, 0.1, 0.24, shade(CREAM, 2, 0.01), 'x', 0.08);

  // Scheitel mit Laterne, Kugel und Stern
  const cy = DOME.h * Math.cos(DOME.cap), cr = DOME.r * Math.sin(DOME.cap);
  b.within(frame(v3(0, cy - 0.02, 0)), () => {
    turned(b, m.brass, [[cr + 0.06, -0.04], [cr + 0.09, 0.0], [cr + 0.09, 0.07], [cr, 0.1]], 28, () => gold);
    b.lathe(m.patina, [[cr, 0.1], [cr * 0.86, 0.2], [cr * 0.6, 0.29], [cr * 0.4, 0.36], [cr * 0.26, 0.5], [cr * 0.2, 0.62]], 24, () => tone(PATINA_TONES[2]));
    ball(b, m.brass, v3(0, 0.72, 0), 0.15, gold, 18, 10);
    rod(b, m.brass, v3(0, 0.84, 0), v3(0, 1.2, 0), 0.025, gold);
    for (const s of [0, Math.PI]) b.within(frame(v3(0, 1.42, 0), s), () => star(b, m.brass, 0.3, 8, tone(0xffd060), 0.36, 0.2));
  });

  // Boden, Lafette und Fernrohr
  plankDisc(b, m, DOME.r - 0.1, -0.02, OAK_LIGHT);
  const el = 0.82, piv = v3(0, 0.62, -0.28), oak = (k: number) => shade(0xa8683c, k, 0.07);
  for (const s of [-1, 1]) {
    b.beam(m.wood, v3(s * 0.42, 0, piv.z - 0.4), v3(s * 0.36, piv.y + 0.08, piv.z), 0.1, 0.13, oak(s));
    b.beam(m.wood, v3(s * 0.42, 0, piv.z + 0.45), v3(s * 0.36, piv.y + 0.08, piv.z), 0.1, 0.13, oak(s + 3));
    b.beam(m.wood, v3(s * 0.42, 0.06, piv.z - 0.5), v3(s * 0.42, 0.06, piv.z + 0.55), 0.13, 0.12, oak(s + 6));
    b.within(frame(piv.clone().add(v3(s * 0.4, 0, 0)), 0, 0, Math.PI / 2), () => turned(b, m.brass, [[0.001, -0.07], [0.1, -0.07], [0.1, 0.07], [0.001, 0.07]], 14, () => gold));
    b.within(frame(piv.clone().add(v3(s * 0.28, 0, 0)), 0, 0, Math.PI / 2), () => hoop(b, m.brass, 0.32, 0.05, 0.035, brass, 30));
  }
  rod(b, m.brass, piv.clone().add(v3(-0.44, 0, 0)), piv.clone().add(v3(0.44, 0, 0)), 0.045, brass);
  b.within(frame(piv, 0, -el), () => telescope(b, m, 3.35, 0.21));
  return b.build();
}

// ── Treppenturm ─────────────────────────────────────

function buildStairTower(b: PartBin, m: ObsMaterials) {
  const { r, top, tip } = STAIR, gold = tone(GOLD), sand = (s: number) => shade(SANDSTONE, s, 0.05);
  const corner = (k: number, rr: number, y: number) => pol(((k + 0.5) / 8) * TAU, rr, y);
  const face = (k: number) => (k / 8) * TAU, apo = Math.cos(Math.PI / 8);
  b.within(frame(pol(STAIR.a, STAIR.d, 0), STAIR.a), () => {
    const oct = (prof: Array<[number, number]>, seed: number) => {
      for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < 8; k++) {
        const [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
        b.quad(m.stone, corner(k - 1, r0, y0), corner(k, r0, y0), corner(k, r1, y1), corner(k - 1, r1, y1), sand(seed + k), 1, [k * 0.7, y0]);
      }
    };
    oct([[r + 0.22, 0], [r + 0.22, 0.32], [r + 0.06, FLOOR]], 1);
    for (let k = 0; k < 8; k++) {
      // Ziegelflächen in Abschnitten (Schattierung nach unten dunkler)
      for (const [y0, y1] of [[FLOOR, 1.2], [1.2, G_TOP], [G_TOP, U_TOP], [U_TOP, DECK], [DECK, top]]) {
        const e = (y: number) => 0.9 + 0.1 * smoothstep(y, FLOOR, 1.2), w = 2 * r * Math.sin(Math.PI / 8) / BRICK_TILE;
        b.quad(m.brick, corner(k - 1, r, y0), corner(k, r, y0), corner(k, r, y1), corner(k - 1, r, y1), tone(0xffffff), BRICK_TILE, [k * w, y0 / BRICK_TILE], [e(y0), e(y1)]);
      }
      // Eckquader
      const Q = b.far ? 0 : 24;
      if (b.far) b.beam(m.stone, corner(k, r - 0.03, FLOOR), corner(k, r - 0.03, top), 0.2, 0.12, sand(k), { up: pol(((k + 0.5) / 8) * TAU, 1, 0) });
      for (let i = 0; i < Q; i++) {
        const h = (top - FLOOR) / 24, y = FLOOR + (i + 0.5) * h, long = (i + k) % 2 ? 0.17 : 0.11;
        for (const s of [0, 1]) {
          const a = face(k + s);
          const p = corner(k, r, y), along = v3(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(s ? 1 : -1), out = v3(Math.sin(a), 0, Math.cos(a));
          const l = s ? 0.28 - long : long;
          const q0 = p.clone().addScaledVector(out, 0.022).addScaledVector(along, -0.0095), q1 = q0.clone().addScaledVector(along, l), [u, w2] = s ? [q0, q1] : [q1, q0], dy = v3(0, h / 2 - 0.006, 0);
          b.quad(m.stone, u.clone().sub(dy), w2.clone().sub(dy), w2.clone().add(dy), u.clone().add(dy), shade(SANDSTONE, i * 3 + k, 0.08), 1, [i * 0.3, k]);
          const eIn = q1.clone().addScaledVector(out, -0.03), [f, g] = s ? [q1, eIn] : [eIn, q1];
          b.quad(m.stone, f.clone().sub(dy), g.clone().sub(dy), g.clone().add(dy), f.clone().add(dy), sand(i), 1, [0, 0], [0.8, 0.8]);
        }
      }
    }
    for (const y of [G_TOP, U_TOP, DECK - 0.02]) oct([[r, y], [r + 0.1, y + 0.03], [r + 0.1, y + 0.13], [r, y + 0.2]], y * 9);
    // Schmale Treppenfenster, der Wendeltreppe folgend
    for (const [k, y] of [[7, 1.5], [0, 2.3], [1, 4.0], [0, 4.9], [7, 5.8], [2, 5.9], [6, 4.4], [0, 8.6], [1, 8.9], [7, 8.9], [2, 8.75], [6, 8.75]] as const) {
      b.within(frame(pol(face(k), r * apo, y), face(k)), () => {
        const w = 0.26, h = 0.72;
        b.quad(m.glass, v3(-w / 2, 0, 0.012), v3(w / 2, 0, 0.012), v3(w / 2, h, 0.012), v3(-w / 2, h, 0.012), tone(0xffffff));
        for (const s of [-1, 1]) b.block(m.stone, s * (w / 2 + 0.04), h / 2, 0.03, 0.085, h, 0.1, sand(k + s), 'y', 0.08);
        b.block(m.stone, 0, -0.045, 0.045, w + 0.26, 0.09, 0.15, sand(k), 'x', 0.1);
        b.block(m.stone, 0, h + 0.05, 0.035, w + 0.2, 0.1, 0.12, sand(k + 2), 'x', 0.1);
        for (let i = 1; i < 4; i++) b.block(m.brass, 0, (i / 4) * h, 0.018, w, 0.014, 0.012, tone(0xc9a765), 'x', 0);
        b.block(m.brass, 0, h / 2, 0.018, 0.014, h, 0.012, tone(0xc9a765), 'y', 0);
      });
    }
    // Traufgesims
    oct([[r, top - 0.34], [r + 0.06, top - 0.3], [r + 0.06, top - 0.2], [r + 0.18, top - 0.1], [r + 0.18, top], [r - 0.1, top + 0.02]], 90);
    for (let k = 0; k < 8; k++) b.within(frame(pol(face(k), (r + 0.06) * apo, top - 0.25), face(k)), () => { for (const x of [-0.24, 0, 0.24]) star(b, m.brass, x ? 0.045 : 0.07, 6, gold, 0.42, 0.25, 0.004); });

    // Spitzhelm aus einzelnen Schieferplatten, unten leicht ausgestellt
    const roofR = (t: number) => (r + 0.24) * (1 - t) * (0.82 + 0.18 * Math.pow(1 - t, 3)) + 0.02, H = tip - top, N = b.far ? 7 : 20;
    oct([[r + 0.1, top], [roofR(0) + 0.03, top + 0.01]], 95);
    // Dunkle Schalung darunter, damit durch die Fugen kein Himmel scheint
    if (!b.far) for (let j = 0; j < 10; j++) for (let k = 0; k < 8; k++) {
      const y0 = top + 0.02 + (j / 10) * H, y1 = y0 + H / 10, r0 = roofR(j / 10), r1 = roofR((j + 1) / 10);
      b.quad(m.stone, corner(k - 1, r0, y0), corner(k, r0, y0), corner(k, r1, y1), corner(k - 1, r1, y1), tone(0x34435c));
    }
    for (let j = 0; j < N; j++) for (let k = 0; k < 8; k++) {
      const t0 = j / N, t1 = Math.min(0.995, (j + 1.35) / N), y0 = top + 0.02 + t0 * H, y1 = top + 0.02 + t1 * H, r0 = roofR(t0), r1 = roofR(t1);
      const a = corner(k - 1, r0, y0), c = corner(k, r0, y0), d = corner(k - 1, r1, y1), e = corner(k, r1, y1), n = b.far ? 1 : Math.max(1, Math.round(a.distanceTo(c) / 0.15));
      const out = pol(face(k), 1, 0.35).normalize(), odd = j % 2 && !b.far ? 0.5 : 0;
      for (let i = 0; i < n + (odd ? 1 : 0); i++) {
        const s0 = clamp((i - odd) / n, 0, 1), s1 = clamp((i + 1 - odd) / n, 0, 1), g = 0.004 / Math.max(0.05, a.distanceTo(c));
        const lift = 0.02 + hash01(i + j * 20 + k * 300) * 0.01, drop = v3(0, -hash01(i * 3 + j + k) * 0.015, 0);
        const p = a.clone().lerp(c, s0 + g).addScaledVector(out, lift).add(drop), q = a.clone().lerp(c, s1 - g).addScaledVector(out, lift).add(drop);
        const tint = pick(SLATE_TONES, i + j * 17 + k * 91);
        b.quad(m.stone, p, q, d.clone().lerp(e, s1 - g), d.clone().lerp(e, s0 + g), tint, 0.7, [i * 0.3 + k, j * 0.2], [1.04, 0.78]);
        b.quad(m.stone, p.clone().addScaledVector(out, -0.025), q.clone().addScaledVector(out, -0.025), q, p, tint, 0.7, [0, 0], [0.5, 0.6]);
      }
    }
    for (let k = 0; k < 8; k++) for (let i = 0; i < 6; i++) {
      const p = corner(k, roofR(i / 6) + 0.03, top + 0.03 + (i / 6) * H), q = corner(k, roofR((i + 1) / 6) + 0.03, top + 0.03 + ((i + 1) / 6) * H);
      b.beam(m.brass, p, q, 0.05, 0.05, gold, { up: pol(((k + 0.5) / 8) * TAU, 1, 0), bevel: 0.25, ends: i === 0 });
    }
    // Kugel und Mondsichel
    ball(b, m.brass, v3(0, tip + 0.05, 0), 0.12, gold, 14, 8);
    rod(b, m.brass, v3(0, tip + 0.1, 0), v3(0, tip + 0.4, 0), 0.02, gold);
    b.within(frame(v3(0, tip + 0.6, 0), -STAIR.a), () => {
      const arc = (t: number) => v3(-Math.cos(t) * 0.21, Math.sin(t) * 0.21, 0);
      for (let i = 0; i < 16; i++) {
        const t0 = lerp(-2.3, 2.3, i / 16), t1 = lerp(-2.3, 2.3, (i + 1) / 16), w = (t: number) => 0.012 + 0.10 * Math.pow(Math.cos(t / 1.47), 2);
        b.beam(m.brass, arc(t0), arc(t1), 0.05, w(t0), gold, { up: arc((t0 + t1) / 2).normalize(), h1: w(t1), bevel: 0.2, ends: i === 0 || i === 15 });
      }
    });
  });
}

// ── Loggia ──────────────────────────────────────────

/** Bogenwand in der XY-Ebene (Außenseite +Z, Dicke `t`), zwischen den Bögen auf Säulen. */
function arcade(b: PartBin, m: ObsMaterials, x0: number, x1: number, h: number, t: number, arches: Array<{ x: number; r: number }>, spring: number, seed: number) {
  const c = shade(0xfbe8c0, seed, 0.02), segs: Array<[number, number, number, number]> = [];
  let x = x0;
  arches.forEach((o, i) => {
    segs.push([x, o.x - o.r, i ? spring : 0, i ? spring : 0]);
    const n = b.far ? 6 : 14;
    for (let k = 0; k < n; k++) {
      const u = -Math.cos((k / n) * Math.PI) * o.r, w = -Math.cos(((k + 1) / n) * Math.PI) * o.r;
      segs.push([o.x + u, o.x + w, archTop(u, o.r, spring), archTop(w, o.r, spring)]);
    }
    x = o.x + o.r;
  });
  segs.push([x, x1, 0, 0]);
  for (const [a, d, y0, y1] of segs) {
    if (d - a < 1e-4) continue;
    const foot: [number, number] = y0 === 0 ? [0.86, 1] : [1, 1];
    b.quad(m.stone, v3(a, y0, 0), v3(d, y1, 0), v3(d, h, 0), v3(a, h, 0), c, 1.4, [a / 1.4, y0 / 1.4], foot);
    b.quad(m.stone, v3(d, y1, -t), v3(a, y0, -t), v3(a, h, -t), v3(d, h, -t), c, 1.4, [a / 1.4, y0 / 1.4], foot);
    b.quad(m.stone, v3(a, y0, 0), v3(a, y0, -t), v3(d, y1, -t), v3(d, y1, 0), c, 1.4, [0, 0], [0.85, 0.85]);
    if (y0 || y1) continue;
    b.quad(m.stone, v3(d, 0, 0), v3(d, 0, -t), v3(d, h, -t), v3(d, h, 0), c, 1.4, [0, 0], [0.9, 0.9]);
    b.quad(m.stone, v3(a, 0, -t), v3(a, 0, 0), v3(a, h, 0), v3(a, h, -t), c, 1.4, [0, 0], [0.9, 0.9]);
  }
  arches.forEach((o, i) => b.within(frame(v3(o.x, spring, 0)), () => stoneArch(b, m, o.r, 0.15, t + 0.012, seed + i * 9, true, 0.03)));
}

function buildLoggia(b: PartBin, m: ObsMaterials) {
  const { x0, x1, z, d, floor, eave, ridge } = LOGGIA, h = eave - floor, gold = tone(GOLD), sand = (s: number) => shade(SANDSTONE, s, 0.06), T = 0.24;
  // Sockel und Boden
  for (let i = 0; i < 6; i++) for (let k = 0; k < 5; k++) {
    const w = (x1 - x0 + 0.1) / 6, l = (2 * d + 0.3) / 5;
    b.block(m.stone, x0 + (i + 0.5) * w, floor / 2, z - d - 0.15 + (k + 0.5) * l, w - 0.006, floor, l - 0.006, (i + k) % 2 ? shade(0xe8dcc4, i + k, 0.04) : shade(0xb9c0c8, i * k, 0.05), 'x', 0.03);
  }
  b.block(m.stone, 4.28, 0.055, z + d + 0.33, 2.5, 0.11, 0.36, sand(3), 'x', 0.08);
  const spring = 1.42, r = 0.54, ax = [3.63, 4.93];
  b.within(frame(v3(0, floor, z + d)), () => arcade(b, m, x0, x1, h, T, ax.map((x) => ({ x, r })), spring, 1));
  column(b, m, (ax[0] + ax[1]) / 2, z + d - T / 2, floor, spring, 0.105, shade(0xfaeac8, 3, 0.02));
  b.within(frame(v3(x1, floor, z), Math.PI / 2), () => arcade(b, m, -d, d, h, T, [{ x: 0, r: 0.72 }], 1.25, 2));
  b.within(frame(v3(0, floor, z - d), Math.PI), () => arcade(b, m, -x1, -x0, h, T, [], 1, 3));
  // Giebel mit Medaillon
  const n = v3(1, 0, 0);
  for (const p of [v3(x1, eave, z + d), v3(x1, eave, z - d), v3(x1, ridge, z)]) b.vertex(m.stone, p, n, p.z, p.y, tone(0xfbe8c0));
  b.within(frame(v3(x1 + 0.01, eave + 0.36, z), Math.PI / 2), () => {
    b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => turned(b, m.stone, [[0.27, 0], [0.27, 0.05], [0.21, 0.05], [0.2, 0.02]], 24, () => sand(8)));
    ring(b, m.stone, 0.001, 0.21, 0.022, 24, () => tone(BLUE));
    star(b, m.brass, 0.16, 12, gold, 0.5, 0.25, 0.025);
  });
  // Traufgesims, Eckquader, Medaillon zwischen den Bögen
  b.block(m.stone, (x0 + x1) / 2 + 0.03, eave - 0.05, z + d + 0.04, x1 - x0 + 0.12, 0.13, 0.12, sand(5), 'x', 0.12);
  b.block(m.stone, (x0 + x1) / 2 + 0.03, eave - 0.05, z - d - 0.04, x1 - x0 + 0.12, 0.13, 0.12, sand(5), 'x', 0.12);
  b.block(m.stone, x1 + 0.04, eave - 0.05, z, 0.12, 0.13, 2 * d + 0.18, sand(6), 'z', 0.12);
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
    const long = i % 2 === 0, y = floor + (i + 0.5) * (h - 0.12) / 8;
    b.block(m.stone, x1 + 0.025 - (long ? 0.13 : 0.075), y, z + s * (d + 0.025 - (long ? 0.075 : 0.13)), long ? 0.26 : 0.15, (h - 0.12) / 8 - 0.01, long ? 0.15 : 0.26, shade(SANDSTONE, i * 3 + s, 0.07), 'y', 0.06);
  }
  b.within(frame(v3((ax[0] + ax[1]) / 2, floor + spring + 0.52, z + d + 0.005)), () => {
    ring(b, m.stone, 0.001, 0.13, 0.012, 20, () => tone(BLUE));
    b.within(frame(v3(0, 0, 0.01), 0, Math.PI / 2), () => hoop(b, m.brass, 0.14, 0.03, 0.03, gold, 24));
    star(b, m.brass, 0.1, 8, gold, 0.4, 0.25, 0.015);
  });

  // Sternkarte an der Rückwand
  b.within(frame(v3(4.35, floor + 1.38, z - d + T + 0.015)), () => {
    b.block(m.wood, 0, 0, 0, 2.1, 1.16, 0.03, tone(NIGHT), 'x', 0);
    for (const s of [-1, 1]) { b.block(m.wood, 0, s * 0.6, 0.02, 2.26, 0.08, 0.07, shade(0x9c5f36, s), 'x'); b.block(m.wood, s * 1.09, 0, 0.02, 0.08, 1.2, 0.07, shade(0x9c5f36, s + 3), 'y'); }
    for (const [rr, w] of [[0.5, 0.008], [0.34, 0.006], [0.17, 0.006]]) for (const s of [-1, 1]) b.within(frame(v3(s * 0.52, 0, 0.018), 0, Math.PI / 2), () => hoop(b, m.brass, rr, w, 0.006, gold, 36));
    for (const s of [-1, 1]) for (let g = 0; g < (b.far ? 0 : 5); g++) {
      let last: V | null = null;
      for (let i = 0; i < 5; i++) {
        const a = g * 1.26 + i * 0.22 + s, rr = 0.12 + hash01(g * 9 + i + s) * 0.34, p = v3(s * 0.52 + Math.sin(a) * rr, Math.cos(a) * rr, 0.02);
        b.within(frame(p), () => star(b, m.brass, 0.018 + hash01(i + g * 5) * 0.02, 5, tone(0xffe08a)));
        if (last) b.beam(m.brass, last, p, 0.005, 0.004, tone(0xbcd0f0), { up: v3(0, 0, 1), bevel: 0, ends: false });
        last = p;
      }
    }
  });
  // Tisch mit Büchern, Karte, Zirkel und kleiner Armillarsphäre
  b.within(frame(v3(4.75, floor, z - 0.35), 0.06), () => {
    const oak = (k: number) => shade(0xb0703f, k, 0.08);
    for (let i = 0; i < 4; i++) b.block(m.wood, 0, 0.8, -0.27 + i * 0.18, 1.3, 0.05, 0.175, oak(i), 'x', 0.06);
    for (const x of [-0.55, 0.55]) for (const zz of [-0.26, 0.26]) b.block(m.wood, x, 0.39, zz, 0.08, 0.78, 0.08, oak(x + zz + 9), 'y', 0.12);
    b.block(m.wood, 0, 0.18, 0, 1.1, 0.06, 0.06, oak(12), 'x');
    b.grid(m.stone, range(-0.34, 0.16, 6), [-0.2, 0.22], (x, zz) => ({ p: v3(x, 0.829 + 0.03 * Math.pow(Math.abs(x + 0.09) / 0.25, 4), zz), uv: [x, zz], c: tone(0xf6e6c0) }), { flip: true });
    for (let i = 0; i < 5; i++) b.block(m.brass, -0.24 + i * 0.075, 0.835, 0, 0.006, 0.006, 0.3, tone(0x9a7a50), 'z', 0);
    [0xb04a38, 0x3a68a8, 0xd0a050].forEach((c, i) => b.within(frame(v3(0.42, 0.85 + i * 0.062, 0.05), i * 0.3 - 0.2), () => {
      b.block(m.wood, 0, 0, 0, 0.3 - i * 0.03, 0.056, 0.22, shade(c, i), 'x', 0.1);
      b.block(m.stone, 0.008, 0, 0.004, 0.292 - i * 0.03, 0.036, 0.222, tone(0xf6ecd4), 'x', 0);
    }));
    armillary(b, m, v3(-0.5, 1.07, -0.08), 0.16, 0.5);
    rod(b, m.brass, v3(-0.5, 0.82, -0.08), v3(-0.5, 0.92, -0.08), 0.018, gold);
    b.block(m.brass, -0.5, 0.835, -0.08, 0.14, 0.02, 0.14, gold, 'y', 0.2);
  });
  globe(b, m, v3(3.62, floor, z + 0.1), 0.3, 7);

  // Dachstuhl und einzelne S-förmige Pfannen
  for (const x of [3.3, 4.2, 5.1]) b.block(m.wood, x, eave - 0.02, z, 0.13, 0.15, 2 * d - 0.3, shade(OAK, x), 'z');
  const over = 0.22, rise = ridge - eave, slope = Math.atan2(rise, d), run = Math.hypot(d, rise) + over, rows = b.far ? 4 : 8, rx0 = 2.3, rx1 = x1 + 0.2, cols = Math.round((rx1 - rx0) / (b.far ? 0.4 : 0.2)), W = (rx1 - rx0) / cols, E = run / rows;
  for (const s of [-1, 1]) {
    const base = new THREE.Matrix4().makeBasis(v3(s, 0, 0), v3(0, Math.sin(slope), -s * Math.cos(slope)), v3(0, Math.cos(slope), s * Math.sin(slope)));
    base.setPosition(v3((rx0 + rx1) / 2, eave - over * Math.sin(slope) + 0.06, z + s * (d + over * Math.cos(slope))));
    b.within(base, () => {
      const hw = (rx1 - rx0) / 2;
      b.quad(m.wood, v3(-hw, 0, -0.02), v3(hw, 0, -0.02), v3(hw, run, -0.02), v3(-hw, run, -0.02), shade(OAK_DARK, 2).multiplyScalar(0.7));
      b.quad(m.wood, v3(hw, 0, -0.05), v3(-hw, 0, -0.05), v3(-hw, run, -0.05), v3(hw, run, -0.05), shade(OAK_LIGHT, 2));
      const qs = b.far ? [0, 0.45, 1] : [0, 0.18, 0.4, 0.62, 0.82, 1.06];
      const wave = (q: number) => 0.012 + 0.036 * Math.pow(Math.sin(q * Math.PI * 0.98 + 0.15), 2) - 0.018 * Math.sin(q * TAU);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const seed = j * 57 + i + (s > 0 ? 0 : 900), c = pick(TILE_TONES, seed), X = -hw + i * W, y0 = j * E + (hash01(seed + 2) - 0.5) * 0.012, y1 = Math.min(run, (j + 1) * E + 0.05);
        b.grid(m.stone, qs, [0, 1], (q, t) => ({ p: v3(X + q * W, t ? y1 : y0, wave(q) + (t ? 0.004 : 0.034)), uv: [q * W * 2 + seed, t * E * 2], c, s: (t ? 0.66 : 1.0) * (q > 1 ? 0.8 : 1) }));
        if (!b.far) b.grid(m.stone, qs, [0, 1], (q, t) => ({ p: v3(X + q * W, y0, wave(q) + (t ? 0.034 : 0.008)), uv: [q * W * 2, t * 0.05], c, s: 0.6 }));
      }
    });
    b.beam(m.wood, v3(rx1 - 0.01, eave - over * Math.sin(slope), z + s * (d + over * Math.cos(slope) + 0.02)), v3(rx1 - 0.01, ridge + 0.05, z), 0.045, 0.16, tone(CREAM), { bevel: 0.06 });
  }
  for (let i = 0; i < 14; i++) {
    const a = lerp(rx0, rx1, i / 14), c = lerp(rx0, rx1, (i + 1) / 14) + 0.03, col = pick(TILE_TONES, i + 300);
    b.grid(m.stone, range(-0.3, Math.PI + 0.3, b.far ? 3 : 7), [0, 1], (q, t) => {
      const rr = t ? 0.105 : 0.125;
      return { p: v3(t ? c : a, ridge + 0.055 + Math.sin(q) * rr, z - Math.cos(q) * rr), uv: [q * 0.2, t * 0.3], c: col };
    }, { flip: true });
  }
}

// ── Hof ─────────────────────────────────────────────

/** Pflasterplatte als Ringstück mit gefasten Kanten. */
function paver(b: PartBin, m: ObsMaterials, r0: number, r1: number, a0: number, a1: number, y: number, color: number, seed: number) {
  const g = 0.012, e = 0.02, c = shade(color, seed, 0.09), uv = [hash01(seed) * 4, hash01(seed + 1) * 4], h = y - 0.035;
  const at = (a: number, r: number, i: number, yy: number) => pol(a + (i * 1) / r, r, yy);
  const o = [at(a0, r0 + g, g, h), at(a0, r1 - g, g, h), at(a1, r1 - g, -g, h), at(a1, r0 + g, -g, h)];
  const t = [at(a0, r0 + g + e, g + e, y), at(a0, r1 - g - e, g + e, y), at(a1, r1 - g - e, -g - e, y), at(a1, r0 + g + e, -g - e, y)];
  b.quad(m.stone, t[1], t[2], t[3], t[0], c, 1.1, uv);
  if (b.far) return;
  for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; b.quad(m.stone, o[k], o[i], t[i], t[k], c, 1.1, uv, [0.55, 0.85]); }
}

/** Buchsbaum: dichter Kern mit vielen kleinen Blättern auf der Oberfläche. */
function box(b: PartBin, m: ObsMaterials, at: (u: number, v: number) => { p: V; n: V }, count: number, seed: number, size = 0.075) {
  if (b.far) { count = Math.round(count / 7); size *= 2; }
  for (let i = 0; i < count; i++) {
    const { p, n } = at(hash01(seed + i * 3), hash01(seed + i * 3 + 1)), a = hash01(seed + i * 3 + 2) * TAU;
    const t = v3(Math.sin(a), Math.cos(a * 1.7), Math.cos(a)).cross(n).normalize(), s = v3(0, 0, 0).crossVectors(n, t), k = size * (0.7 + hash01(i + seed) * 0.6);
    const c = shade([0x6f9e44, 0x82b04e, 0x5c8c3c, 0x94bc5a][i % 4], seed + i, 0.12), tip = p.clone().addScaledVector(t, k).addScaledVector(n, k * 0.55);
    const l = p.clone().addScaledVector(s, k * 0.45), r = p.clone().addScaledVector(s, -k * 0.45), nn = n.clone().addScaledVector(t, 0.3).normalize();
    b.vertex(m.plant, l, nn, 0, 0, c, 0.75); b.vertex(m.plant, r, nn, 0, 0, c, 0.75); b.vertex(m.plant, tip, nn, 0, 0, c, 1.1);
  }
}
function boxTree(b: PartBin, m: ObsMaterials, x: number, z: number, y: number, seed: number) {
  // Steinkübel und Spirale aus drei Kugeln
  b.within(frame(v3(x, y, z)), () => {
    turned(b, m.stone, [[0.17, 0], [0.19, 0.05], [0.16, 0.08], [0.25, 0.36], [0.29, 0.38], [0.29, 0.45], [0.24, 0.45], [0.22, 0.4]], 16, () => shade(SANDSTONE, seed, 0.04));
    rod(b, m.wood, v3(0, 0.38, 0), v3(0, 1.4, 0), 0.028, tone(OAK_DARK));
    for (const [cy, r] of [[0.68, 0.29], [1.13, 0.21], [1.45, 0.14]]) {
      ball(b, m.plant, v3(0, cy, 0), r * 0.94, tone(0x4c7a34), 12, 8);
      box(b, m, (u, v) => { const w = v * 2 - 1, q = Math.sqrt(1 - w * w), n = v3(Math.sin(u * TAU) * q, w, Math.cos(u * TAU) * q); return { p: n.clone().multiplyScalar(r * 0.95).setY(cy + w * r * 0.95), n }; }, Math.round(r * r * 4200), seed + cy * 100, 0.06);
    }
  });
}
function hedge(b: PartBin, m: ObsMaterials, a0: number, a1: number, r: number, seed: number) {
  const w = 0.15, h = 0.38, L = (a1 - a0) * r, green = tone(0x4c7a34), n = Math.max(2, Math.round((a1 - a0) / 0.09));
  b.grid(m.plant, range(a0, a1, n), [0, 1, 2, 3, 4, 5], (a, k) => {
    const [dr, y] = [[w, 0], [w, h * 0.8], [w * 0.7, h], [-w * 0.7, h], [-w, h * 0.8], [-w, 0]][k];
    return { p: pol(a, r + dr, y), uv: [0, 0], c: green, s: 0.6 + 0.4 * (y / h) };
  });
  for (const [a, s] of [[a0, -1], [a1, 1]]) ball(b, m.plant, pol(a - s * 0.012, r, h * 0.5), 0.2, green, 10, 6);
  box(b, m, (u, v) => {
    const a = lerp(a0 - 0.02, a1 + 0.02, u), k = v * 3, out = v3(Math.sin(a), 0, Math.cos(a));
    if (k < 1) return { p: pol(a, r + w, k * h), n: out };
    if (k < 2) return { p: pol(a, r + (k - 1.5) * 2 * w, h), n: v3(0, 1, 0) };
    return { p: pol(a, r - w, (k - 2) * h), n: out.negate() };
  }, Math.round(L * 260), seed);
}

function buildYard(b: PartBin, m: ObsMaterials) {
  // Erdreich unter und um das Pflaster, Rand franst ins Gras aus
  const rim = (a: number) => 6.15 + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 81) - 0.5) * 0.7;
  const soilA = tone(0xc4a679), soilB = tone(0x9c8058);
  b.grid(m.soil, range(0, TAU, b.far ? 45 : 90), range(0.88, 1, b.far ? 4 : 8), (a, t) => {
    const r = t * 6.5, x = Math.sin(a) * r, z = Math.cos(a) * r, n1 = soft(x * 1.1 + 20, z * 1.1 + 20, 82), n2 = soft(x * 3.2 + 30, z * 3.2 + 30, 83);
    return { p: v3(x, 0.012, z), uv: [x / 1.5, z / 1.5], c: soilA.clone().lerp(soilB, n1), s: 0.9, a: smoothstep(rim(a) - r + (n2 - 0.5) * 0.6, -0.05, 0.4) };
  }, { closed: true, flip: true });

  // Fugenbett unter dem Pflaster
  b.grid(m.stone, range(0, TAU, 48), [2.9, 5.95], (a, r) => ({ p: pol(a, r, 0.03), uv: [Math.sin(a) * r, Math.cos(a) * r], c: tone(0xa88c62), s: 0.9 }), { closed: true, flip: true });

  // Pflaster in Ringen; der vorletzte Ring ist eine Sonnenuhr mit 24 Stundenfeldern
  const rings: Array<[number, number, number]> = [[3.1, 3.62, 34], [3.62, 4.14, 40], [4.14, 4.66, 44], [4.66, 5.18, 48], [5.18, 5.56, 48], [5.56, 5.92, 56]];
  const inLoggia = (p: V) => p.x > LOGGIA.x0 && p.x < LOGGIA.x1 - 0.2 && Math.abs(p.z - LOGGIA.z) < LOGGIA.d - 0.2;
  rings.forEach(([r0, r1, n], j) => {
    for (let i = 0; i < n; i++) {
      const jit = (k: number) => (j === 4 ? 0 : (hash01(((k + n) % n) + j * 70) - 0.5) * 0.28), off = j % 2 && j !== 4 ? 0.5 : 0;
      const a0 = ((i + off + jit(i)) / n) * TAU, a1 = ((i + 1 + off + jit(i + 1)) / n) * TAU, am = (a0 + a1) / 2, p = pol(am, (r0 + r1) / 2, 0);
      if (inLoggia(p) || (Math.abs(p.x) < 1.45 && p.z > 0 && p.z < 4.3)) continue;
      if (j === 5 && hash01(i * 3 + 9) > 0.86) continue; // einzelne Randsteine fehlen, dort wächst Gras
      const dial = j === 4, seed = i + j * 90;
      paver(b, m, r0, r1, a0, a1, 0.05 + hash01(seed) * 0.012, dial ? (Math.floor(i / 2) % 2 ? 0x8fa2bc : 0xf0e4cc) : PAVE_TONES[Math.floor(hash01(seed + 3) * 5)], seed);
      if (dial && i % 2 === 0) b.within(frame(pol(a0, (r0 + r1) / 2, 0.064), a0, -Math.PI / 2), () => star(b, m.brass, i % 12 === 0 ? 0.15 : 0.07, i % 12 === 0 ? 8 : 4, tone(GOLD), 0.36, 0.08));
    }
  });

  // Hecken am Rand mit Lavendel und Blumen davor
  hedge(b, m, 0.5, 1.12, 5.98, 11);
  hedge(b, m, -1.2, -0.5, 5.98, 5000);
  hedge(b, m, 1.95, 2.75, 5.98, 9000);
  hedge(b, m, 3.5, 4.4, 5.98, 14000);
  for (let i = 0; i < 150; i += b.far ? 2 : 1) {
    const a = hash01(i * 5 + 700) * TAU, r = 6.12 + hash01(i * 5 + 701) * 0.24, p = pol(a, r, 0), f = hash01(i * 5 + 702);
    if (Math.abs(angDist(a, 0)) < 0.24) continue;
    tuft(b, m, p.x, p.z, 0.16 + hash01(i * 5 + 703) * 0.18, i * 11, f > 0.88 ? 0xf6f0e0 : f > 0.76 ? 0x8a78e0 : f > 0.68 ? 0xf0b840 : undefined);
  }
  // Beete am Turmfuß
  for (const [from, to] of [[-0.98, -0.62], [0.62, 1.12]]) {
    const inner = RG + 0.27, outer = RG + 0.72;
    b.grid(m.stone, range(from, to, 8), [inner, outer], (a, r) => ({ p: pol(a, r, 0.12), uv: [a * 5, r], c: tone(0x94704c) }), { flip: true });
    for (let i = 0; i < 8; i++) {
      const w = (to - from) / 8;
      curvedBlock(b, m.stone, outer - 0.01, from + i * w + 0.002, from + (i + 1) * w - 0.002, 0, 0.17, 0.09, 0.015, shade(SANDSTONE, i, 0.07), true);
    }
    for (const a of [from, to]) b.beam(m.stone, pol(a, inner - 0.04, 0.085), pol(a, outer + 0.07, 0.085), 0.09, 0.17, shade(SANDSTONE, a * 9), { bevel: 0.1 });
    for (let i = 0; i < 34; i++) {
      const a = lerp(from + 0.03, to - 0.03, hash01(i * 7 + from * 50)), r = lerp(inner + 0.06, outer - 0.07, hash01(i * 7 + 1)), p = pol(a, r, 0.12);
      b.within(frame(v3(0, 0.12, 0)), () => tuft(b, m, p.x, p.z, 0.26 + hash01(i) * 0.12, i * 13 + 40, i % 3 === 0 ? [0xe0587a, 0xf6f0e0, 0xf0b840][i % 9 / 3] : undefined));
      if (i % 2 || b.far) continue;
      // Lavendelähren
      for (let k = 0; k < 5; k++) {
        const d = hash01(i * 9 + k) * TAU, q = p.clone().add(v3(Math.sin(d) * 0.1, 0.3 + hash01(i + k * 7) * 0.14, Math.cos(d) * 0.1));
        b.beam(m.plant, p, q, 0.008, 0.008, tone(0x7d9c58), { bevel: 0, ends: false });
        b.blob(m.plant, q, 0.018, 0.055, 0.018, shade(0x9a80dc, i + k, 0.14), k, 1, 0.1, 5, 3);
      }
    }
  }
  boxTree(b, m, -1.98, 4.05, 0.05, 21);
  boxTree(b, m, 1.98, 4.05, 0.05, 77);

  // Große Armillarsphäre auf Sandsteinsockel
  b.within(frame(v3(-3.15, 0.05, 3.55), -0.6), () => {
    b.block(m.stone, 0, 0.07, 0, 0.92, 0.14, 0.92, shade(SANDSTONE, 1), 'x', 0.05);
    b.block(m.stone, 0, 0.19, 0, 0.72, 0.12, 0.72, shade(SANDSTONE, 2), 'x', 0.06);
    b.block(m.stone, 0, 0.55, 0, 0.5, 0.62, 0.5, shade(0xfaeac8, 3), 'y', 0.05);
    b.block(m.stone, 0, 0.9, 0, 0.66, 0.1, 0.66, shade(SANDSTONE, 4), 'x', 0.1);
    for (let k = 0; k < 4; k++) b.within(frame(v3(0, 0.55, 0), (k * Math.PI) / 2), () => {
      b.block(m.wood, 0, 0, 0.247, 0.34, 0.44, 0.015, tone(BLUE), 'y', 0);
      star(b, m.brass, 0.14, 8, tone(GOLD), 0.4, 0.2, 0.256);
    });
    b.lathe(m.brass, [[0.2, 0.95], [0.19, 0.98], [0.06, 1.03], [0.045, 1.12], [0.07, 1.16], [0.04, 1.2], [0.04, 1.26]], 16, () => tone(GOLD));
    armillary(b, m, v3(0, 1.8, 0), 0.56, 0.35);
  });
  // Handfernrohr auf Dreibein und Hocker mit Büchern
  b.within(frame(v3(3.0, 0.06, 3.35), 0.75), () => {
    for (let i = 0; i < 3; i++) b.beam(m.wood, pol((i / 3) * TAU + 0.5, 0.5, 0), pol((i / 3) * TAU + 0.5, 0.05, 1.26), 0.05, 0.05, shade(0xb0703f, i), { bevel: 0.2 });
    b.lathe(m.brass, [[0.09, 1.2], [0.09, 1.28], [0.04, 1.3], [0.04, 1.4]], 12, () => tone(GOLD));
    b.within(frame(v3(0, 1.46, 0), 0, -0.55), () => telescope(b, m, 1.0, 0.075));
  });
  b.within(frame(v3(3.75, 0.06, 2.75), 0.4), () => {
    turned(b, m.wood, [[0.001, 0.4], [0.2, 0.4], [0.2, 0.46], [0.001, 0.46]], 16, () => shade(OAK, 3));
    for (let i = 0; i < 3; i++) b.beam(m.wood, pol((i / 3) * TAU, 0.19, 0), pol((i / 3) * TAU, 0.12, 0.42), 0.045, 0.045, shade(OAK, i + 5), { bevel: 0.2 });
    b.block(m.wood, 0, 0.49, 0, 0.26, 0.055, 0.19, tone(0xb04a38), 'x', 0.1);
    b.within(frame(v3(0.01, 0.545, 0), 0.4), () => b.block(m.wood, 0, 0, 0, 0.22, 0.05, 0.17, tone(0x3a68a8), 'x', 0.1));
  });
}

/** Eine Fassung der Sternwarte: statischer Teil plus Kuppel (`kuppel`) und Uhrzeiger (`sonne`, `mond`). */
export function sternwarteModel(kit: BauKit, far = false): THREE.Group {
  const m = obsMaterials(kit), b = new PartBin(far);
  buildYard(b, m);
  buildTower(b, m);
  buildHall(b, m);
  buildPortal(b, m);
  buildStairTower(b, m);
  buildLoggia(b, m);
  const clock = v3(0, CLOCK_Y, RU + 0.05);
  b.within(frame(clock), () => buildClockFace(b, m));
  const g = b.build([m.soil]);
  const add = (name: string, part: THREE.Group, at: V) => {
    part.name = name;
    part.position.copy(at);
    g.add(part);
  };
  add('kuppel', buildDome(m, far), v3(0, DOME_Y, 0));
  add('sonne', buildHand(m, false, far), clock);
  add('mond', buildHand(m, true, far), clock);
  return g;
}

/** Sternwarte fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. */
export function buildSternwarte(kit: BauKit, _daylight: DaylightState, anims: Anim[]): THREE.Group {
  const model = new DetailModel(kit, 'sternwarte', (far) => sternwarteModel(kit, far), 75);
  live(model);
  const g = new THREE.Group();
  g.add(model);
  // Die Kuppel folgt den Sternen: langsam, mit kurzen Ruhepausen. Die Zeiger laufen gleichmäßig.
  let dome = 0.55, sun = -0.9, moon = 1.9;
  anims.push((t, dt) => {
    dome = (dome + dt * 0.11 * smoothstep(Math.sin(t * 0.18) + 0.75, 0, 0.5)) % TAU;
    sun = (sun - dt * 0.05) % TAU;
    moon = (moon - dt * 0.018) % TAU;
    for (const p of model.parts('kuppel')) p.rotation.y = dome;
    for (const p of model.parts('sonne')) p.rotation.z = sun;
    for (const p of model.parts('mond')) p.rotation.z = moon;
  });
  return g;
}
