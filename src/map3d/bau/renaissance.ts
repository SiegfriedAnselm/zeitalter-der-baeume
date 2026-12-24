// Gemeinsame Teile der Renaissance (Epoche 6), aus der Sternwarte herausgezogen: heller Backstein, feiner Sandstein, Grünspan und Messing,
// Bogenfenster und Portale, Säulen, Arkaden, Sterne, Uhr mit römischen Zahlen, Buchsbäume und Hecken. Dazu die Teile des Palazzo
// (Hauptgebäude Stufe 6, `palazzo.ts`): Fassaden mit Kreuzfenstern, Rustika, Pilaster, Sternenfries, Balustraden, Pfannendächer, Kuppeln.
import * as THREE from 'three';
import type { Antik } from './antikhof';
import { BauKit, hash01 } from './kit';
import { archLine, mittel, type Mittel } from './mittelalter';
import {
  archTop, bakeTextures, BRICK_ROWS, BRICK_TILE, frame, lattice, MORTAR, OAK_DARK, PartBin, partMaterials, pick,
  plankLeaf, pol, range, shade, TAU, tileNoise, v3, withEdges, type Opening, type PartMaterials, type TexSet, type V,
} from './teile';

const { lerp, smoothstep } = THREE.MathUtils;

/** Große Anlagen (`b.lean`, siehe `antike.ts`) sparen an Teilen, die man nur aus nächster Nähe sieht. */
const sparing = (b: PartBin) => (b as { lean?: boolean }).lean === true;

export const CREAM = 0xf6ecd6;
export const BLUE = 0x4a7ecb;
export const NIGHT = 0x365ca6;
export const GOLD = 0xf2c14e;
export const BRASS = 0xd9a441;
export const SANDSTONE = 0xf2d6a0;
export const ASHLAR_TONES = [0xf0d8a8, 0xe6c896, 0xf6e4bc, 0xdcbc88, 0xeccf9c];
export const TILE_TONES = [0xd8744a, 0xcc6640, 0xe28a58, 0xc05c3a, 0xe0996c];
export const SLATE_TONES = [0x7088a8, 0x6079a0, 0x8298b4, 0x5c7090, 0x7a86a8];
export const PATINA_TONES = [0x92d0b8, 0x84c6ae, 0xa2d8c2, 0x7cbca6, 0x98ccb0];
export const PAVE_TONES = [0xe4d0a8, 0xd6be92, 0xecdcb8, 0xccb894, 0xe0c69a];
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

export interface RenMaterials extends PartMaterials { patina: THREE.Material; brass: THREE.Material }
const materialCache = new WeakMap<BauKit, RenMaterials>();
export function renMaterials(kit: BauKit): RenMaterials {
  const hit = materialCache.get(kit);
  if (hit) return hit;
  const std = (tex: TexSet | null, normal: number, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({
      ...(tex ?? {}), normalScale: new THREE.Vector2(normal, normal), vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.7, ...o,
    });
  const p = partMaterials(kit);
  const mats: RenMaterials = {
    wood: p.wood, stone: std(fineStoneTextures(), 0.7), soil: p.soil, mound: p.mound, plant: p.plant, iron: p.iron, glass: p.glass,
    get cloth() { return p.cloth; },
    brick: std(paleBrickTextures(), 0.9),
    patina: std(patinaTextures(), 0.6, { metalness: 0.15, envMapIntensity: 0.9 }),
    brass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.62, envMapIntensity: 1.1 }),
  };
  materialCache.set(kit, mats);
  return mats;
}

export const angDist = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
/** Rotationskörper mit harten Kanten: Jeder Profilpunkt gehört doppelt zum Gitter, die leeren Zwischenreihen entfallen. */
export function turned(b: PartBin, mat: THREE.Material, prof: Array<[number, number]>, seg: number, tint: (a: number, k: number) => THREE.Color) {
  const pts = prof.flatMap((p) => [p, p]), len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  b.grid(mat, range(0, TAU, b.far ? Math.max(4, Math.ceil(seg / 3)) : seg), pts.map((_, k) => k), (a, k) => ({
    p: pol(a, pts[k][0], pts[k][1]), uv: [a * Math.max(pts[k][0], 0.1), len[k]], c: tint(a, k),
  }), { closed: true, skip: (_a, k) => Math.floor(k) % 2 === 0 });
}

export const tone = (hex: number) => new THREE.Color(hex);
/** Gewölbter Quader auf einem Zylinder mit gefasten Kanten; `deep` schließt die Seiten bis zur Wand. */
export function curvedBlock(b: PartBin, mat: THREE.Material, r: number, a0: number, a1: number, y0: number, y1: number, proud: number, bevel: number, tint: THREE.Color, deep = false) {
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
export function roundWall(b: PartBin, mat: THREE.Material, r: number, y0: number, y1: number, holes: Opening[], tile: number, tint: (a: number, y: number) => { c: THREE.Color; s: number }) {
  if (b.far) holes = [];
  const half = (o: Opening) => Math.asin(o.w / 2 / r), repeats = Math.max(1, Math.round((TAU * r) / tile));
  const as = withEdges(range(-Math.PI, Math.PI, b.far ? 27 : sparing(b) ? 40 : 54), holes.flatMap((o) => (Math.abs(o.a) > 3.1 ? [] : [o.a - half(o), o.a + half(o)])));
  const ys = withEdges(range(y0, y1, b.far && sparing(b) ? 1 : Math.max(2, Math.round((y1 - y0) / 0.4))), holes.flatMap((o) => [o.y, o.y + o.h]));
  b.grid(mat, as, ys, (a, y) => ({ p: pol(a, r, y), uv: [((a + Math.PI) / TAU) * repeats, y / tile], ...tint(a, y) }), {
    skip: (a, y) => holes.some((o) => Math.abs(angDist(a, o.a)) < half(o) && y > o.y && y < o.y + o.h), closed: true,
  });
}

/** Setzt `fn` in die Ebene einer Öffnung; Ursprung = Mitte der Unterkante, +Z nach außen. */
export function atOpening(b: PartBin, r: number, o: Opening, fn: () => void) {
  b.within(frame(pol(o.a, Math.sqrt(r * r - (o.w * o.w) / 4), o.y), o.a), fn);
}

/** Flache Ringscheibe in der XY-Ebene (Blick von +Z). */
export function ring(b: PartBin, mat: THREE.Material, r0: number, r1: number, z: number, seg: number, tint: (k: number) => THREE.Color) {
  if (b.far) seg = Math.ceil(seg / 4) * 2;
  for (let k = 0; k < seg; k++) {
    const at = (i: number, r: number) => v3(Math.sin((i / seg) * TAU) * r, Math.cos((i / seg) * TAU) * r, z);
    b.quad(mat, at(k, r0), at(k + 1, r0), at(k + 1, r1), at(k, r1), tint(k), 1);
  }
}

/** Erhabener Stern in der XY-Ebene; jede Zacke hat zwei Flächen und fängt so das Licht. */
export function star(b: PartBin, mat: THREE.Material, R: number, points: number, tint: THREE.Color, inner = 0.42, lift = 0.25, z = 0) {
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
export function hoop(b: PartBin, mat: THREE.Material, R: number, w: number, h: number, tint: THREE.Color, seg = 40) {
  if (b.far && Math.max(w, h) < 0.035) return;
  turned(b, mat, [[R - w / 2, -h / 2], [R + w / 2, -h / 2], [R + w / 2, h / 2], [R - w / 2, h / 2], [R - w / 2, -h / 2]], seg, () => tint);
}

export function rod(b: PartBin, mat: THREE.Material, p: V, q: V, r: number, tint: THREE.Color, r1 = r) {
  b.beam(mat, p, q, r * 2, r * 2, tint, { bevel: 0.29, w1: r1 * 2, h1: r1 * 2 });
}

export const ball = (b: PartBin, mat: THREE.Material, c: V, r: number, tint: THREE.Color, nu = 14, nv = 8) => b.blob(mat, c, r, r, r, tint, 1, 1, 0, nu, nv);
/** Säule mit Basis, Entasis und Kapitell. */
export function column(b: PartBin, m: RenMaterials, x: number, z: number, y: number, h: number, r: number, tint: THREE.Color) {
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
export function stoneArch(b: PartBin, m: RenMaterials, r: number, thick: number, depth: number, seed: number, plain = false, proud = 0.05) {
  const n = Math.max(7, Math.round((Math.PI * (r + thick / 2)) / (plain ? (sparing(b) ? 0.34 : 0.26) : 0.17)) | 1);
  const wedge = (a0: number, a1: number, r0: number, r1: number, z1: number, c: THREE.Color) => {
    const at = (a: number, rr: number, z: number) => v3(-Math.cos(a) * rr, Math.sin(a) * rr, z);
    const f = [at(a0, r0, z1), at(a1, r0, z1), at(a1, r1, z1), at(a0, r1, z1)], k = [at(a0, r0, -depth), at(a1, r0, -depth), at(a1, r1, -depth), at(a0, r1, -depth)];
    b.quad(m.stone, f[0], f[1], f[2], f[3], c, 0.8, [a0, r0]);
    b.quad(m.stone, k[0], k[1], f[1], f[0], c, 0.8, [a0, 0], [0.6, 0.92]);
    b.quad(m.stone, f[3], f[2], k[2], k[3], c, 0.8, [a0, 0]);
    b.quad(m.stone, k[0], f[0], f[3], k[3], c, 0.8, [0, 0], [0.8, 0.8]);
    b.quad(m.stone, f[1], k[1], k[2], f[2], c, 0.8, [0, 0], [0.8, 0.8]);
  };
  if (b.far && sparing(b)) {
    // Nur die Ansicht: ein Band aus fünf Feldern
    for (let i = 0; i < 5; i++) { const at = (k: number, rr: number) => v3(-Math.cos((k / 5) * Math.PI) * rr, Math.sin((k / 5) * Math.PI) * rr, proud); b.quad(m.stone, at(i, r), at(i + 1, r), at(i + 1, r + thick), at(i, r + thick), tone(plain ? SANDSTONE : 0xe0b48c), 0.8); }
    return;
  }
  if (b.far) {
    for (let i = 0; i < 6; i++) wedge((i / 6) * Math.PI, ((i + 1) / 6) * Math.PI, r, r + thick, proud, tone(plain ? SANDSTONE : 0xe0b48c));
    return;
  }
  const bed = sparing(b) ? 6 : 12;
  for (let i = 0; i < bed; i++) wedge((i / bed) * Math.PI, ((i + 1) / bed) * Math.PI, r + 0.004, r + thick - 0.01, proud - 0.022, tone(MORTAR));
  for (let i = 0; i < n; i++) {
    const key = i === (n - 1) / 2, g = 0.005 / r, e = key ? 0.025 : 0;
    const c = key || plain || i % 2 === 0 ? shade(SANDSTONE, seed + i, 0.06) : shade(0xd07850, seed + i, 0.1);
    wedge((i / n) * Math.PI + g - e, ((i + 1) / n) * Math.PI - g + e, r, r + thick + (key ? 0.06 : 0), proud + (key ? 0.05 : hash01(seed + i) * 0.006), c);
  }
}

/** Flache Bleirute von p nach q in einer Ebene quer zu Z. */
function came(b: PartBin, mat: THREE.Material, p: V, q: V, w: number, c: THREE.Color) {
  const s = v3(q.y - p.y, p.x - q.x, 0).normalize().multiplyScalar(w / 2);
  b.quad(mat, p.clone().add(s), q.clone().add(s), q.clone().sub(s), p.clone().sub(s), c);
}

/** Fenster, Tür oder Portal in der Öffnung; Ursprung = Mitte der Unterkante auf der Wandfläche, +Z nach außen. */
export function opening(b: PartBin, m: RenMaterials, o: Opening, seed: number) {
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
      if (from && to && from.distanceTo(to) > 0.05) { if (sparing(b)) came(b, m.brass, from, to, 0.014, lead); else b.beam(m.brass, from, to, 0.012, 0.01, lead, { up: n, bevel: 0, ends: false }); }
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

const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
/** Zifferblatt: Stundenring mit römischen Zahlen, Tierkreisring und Sternenhimmel in der Mitte. */
export function buildClockFace(b: PartBin, m: RenMaterials) {
  const gold = tone(GOLD), blue = tone(BLUE), night = tone(0x213c7c), cream = tone(0xf8eed8), few = sparing(b), N = few ? 32 : 48;
  if (b.far && few) {
    b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => turned(b, m.stone, [[0.93, -0.1], [0.93, 0.07], [0.8, 0.07]], 42, () => shade(SANDSTONE, 4, 0.02)));
    for (const [r0, r1, z, c] of [[0.55, 0.82, 0.075, blue], [0.36, 0.55, 0.075, cream], [0.001, 0.36, 0.075, night]] as const) ring(b, m.stone, r0, r1, z, 28, () => c);
    return;
  }
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => {
    turned(b, m.stone, [[0.93, -0.2], [0.93, 0.05], [0.89, 0.1], [0.83, 0.1], [0.8, 0.05]], N, () => shade(SANDSTONE, 4, 0.02));
    b.lathe(m.brass, [[0.835, 0.07], [0.82, 0.095], [0.795, 0.09], [0.785, 0.04]], N, () => gold);
  });
  ring(b, m.stone, 0.55, 0.8, 0.04, N, () => blue);
  ring(b, m.brass, 0.535, 0.56, 0.048, N, () => gold);
  ring(b, m.stone, 0.36, 0.54, 0.044, N, (k) => (Math.floor((k * 12) / N) % 2 ? cream : tone(0xeed9ac)));
  ring(b, m.brass, 0.345, 0.365, 0.052, 40, () => gold);
  ring(b, m.stone, 0.001, 0.35, 0.046, 32, () => night);
  const stroke = (x0: number, y0: number, x1: number, y1: number, w: number) => b.beam(m.brass, v3(x0, y0, 0.05), v3(x1, y1, 0.05), w, 0.014, gold, { up: v3(0, 0, 1), bevel: 0 });
  if (b.far) return;
  for (let i = 0; i < (few ? 0 : 60); i++) if (i % 5) b.within(frame(v3(0, 0, 0), 0, 0, (i / 60) * TAU), () => stroke(0, 0.755, 0, 0.78, 0.008));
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
    if (few) { b.within(frame(v3(0, 0.45, 0.048)), () => star(b, m.brass, 0.045, 5, tone(0xb87a20))); return; }
    for (let k = 0; k < 4; k++) {
      const p = v3((k - 1.5) * 0.045, 0.45 + (hash01(i * 7 + k) - 0.5) * 0.1, 0.048);
      b.within(frame(p), () => star(b, m.brass, 0.017 + hash01(i + k * 3) * 0.008, 5, tone(0xb87a20)));
      if (last) b.beam(m.stone, last, p, 0.005, 0.004, tone(BLUE), { up: v3(0, 0, 1), bevel: 0 });
      last = p;
    }
  });
  for (let i = 0; i < (few ? 14 : 34); i++) {
    const a = hash01(i * 3 + 5) * TAU, r = 0.08 + Math.sqrt(hash01(i * 3 + 6)) * 0.24;
    b.within(frame(v3(Math.sin(a) * r, Math.cos(a) * r, 0.048)), () => star(b, m.brass, (few ? 0.014 : 0.008) + hash01(i) * 0.014, 5, gold));
  }
}

/** Zeiger als eigenes, bewegtes Teil: Sonnenzeiger lang, Mondzeiger kurz. */
export function buildHand(m: RenMaterials, moon: boolean, far: boolean): THREE.Group {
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

/** Bogenwand in der XY-Ebene (Außenseite +Z, Dicke `t`), zwischen den Bögen auf Säulen. */
export function arcade(b: PartBin, m: RenMaterials, x0: number, x1: number, h: number, t: number, arches: Array<{ x: number; r: number }>, spring: number, seed: number) {
  const c = shade(0xfbe8c0, seed, 0.02), segs: Array<[number, number, number, number]> = [];
  let x = x0;
  arches.forEach((o, i) => {
    segs.push([x, o.x - o.r, i ? spring : 0, i ? spring : 0]);
    const n = b.far ? (sparing(b) ? 4 : 6) : sparing(b) ? 10 : 14;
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
    if (b.far && sparing(b) && y0 + y1 > 0) continue;
    b.quad(m.stone, v3(d, y1, -t), v3(a, y0, -t), v3(a, h, -t), v3(d, h, -t), c, 1.4, [a / 1.4, y0 / 1.4], foot);
    b.quad(m.stone, v3(a, y0, 0), v3(a, y0, -t), v3(d, y1, -t), v3(d, y1, 0), c, 1.4, [0, 0], [0.85, 0.85]);
    if (y0 || y1) continue;
    b.quad(m.stone, v3(d, 0, 0), v3(d, 0, -t), v3(d, h, -t), v3(d, h, 0), c, 1.4, [0, 0], [0.9, 0.9]);
    b.quad(m.stone, v3(a, 0, -t), v3(a, 0, 0), v3(a, h, 0), v3(a, h, -t), c, 1.4, [0, 0], [0.9, 0.9]);
  }
  arches.forEach((o, i) => b.within(frame(v3(o.x, spring, 0)), () => stoneArch(b, m, o.r, 0.15, t + 0.012, seed + i * 9, true, 0.03)));
}

/** Buchsbaum: dichter Kern mit vielen kleinen Blättern auf der Oberfläche. */
export function box(b: PartBin, m: RenMaterials, at: (u: number, v: number) => { p: V; n: V }, count: number, seed: number, size = 0.075) {
  if (b.far) { count = sparing(b) ? 0 : Math.round(count / 7); size *= 2; } else if (sparing(b)) { count = Math.round(count * 0.38); size *= 1.25; }
  for (let i = 0; i < count; i++) {
    const { p, n } = at(hash01(seed + i * 3), hash01(seed + i * 3 + 1)), a = hash01(seed + i * 3 + 2) * TAU;
    const t = v3(Math.sin(a), Math.cos(a * 1.7), Math.cos(a)).cross(n).normalize(), s = v3(0, 0, 0).crossVectors(n, t), k = size * (0.7 + hash01(i + seed) * 0.6);
    const c = shade([0x6f9e44, 0x82b04e, 0x5c8c3c, 0x94bc5a][i % 4], seed + i, 0.12), tip = p.clone().addScaledVector(t, k).addScaledVector(n, k * 0.55);
    const l = p.clone().addScaledVector(s, k * 0.45), r = p.clone().addScaledVector(s, -k * 0.45), nn = n.clone().addScaledVector(t, 0.3).normalize();
    b.vertex(m.plant, l, nn, 0, 0, c, 0.75); b.vertex(m.plant, r, nn, 0, 0, c, 0.75); b.vertex(m.plant, tip, nn, 0, 0, c, 1.1);
  }
}

export function boxTree(b: PartBin, m: RenMaterials, x: number, z: number, y: number, seed: number) {
  if (b.far && sparing(b)) { b.block(m.stone, x, y + 0.22, z, 0.5, 0.44, 0.5, shade(SANDSTONE, seed, 0.04), 'y', 0); for (const [cy, r] of [[0.72, 0.31], [1.22, 0.24]]) b.blob(m.plant, v3(x, y + cy, z), r, r * 1.15, r, tone(0x5c8c3c), seed, 1); return; }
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

export function hedge(b: PartBin, m: RenMaterials, a0: number, a1: number, r: number, seed: number) {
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

export function lantern(b: PartBin, m: RenMaterials) {
  const c = tone(BRASS);
  b.beam(m.brass, v3(0, 0.2, 0), v3(0, 0.26, 0.3), 0.03, 0.03, c);
  b.beam(m.brass, v3(0, 0.02, 0), v3(0, 0.23, 0.22), 0.02, 0.02, c);
  b.block(m.glass, 0, 0, 0.3, 0.12, 0.2, 0.12, tone(0xffffff));
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.block(m.brass, x * 0.065, 0, 0.3 + z * 0.065, 0.016, 0.22, 0.016, c, 'y', 0);
  b.block(m.brass, 0, -0.115, 0.3, 0.17, 0.025, 0.17, c, 'y', 0);
  b.within(frame(v3(0, 0.1, 0.3), Math.PI / 4), () => turned(b, m.brass, [[0.13, 0], [0.04, 0.1], [0.001, 0.15]], 4, () => c));
}


// ── Teile des Palazzo ───────────────────────────────
// Lage der Wände wie in `mittelalter.ts`: Ursprung unten in der Mitte, Blick nach +Z.

/** Baustoffe des Mittelalters mit hellem Backstein und feinem Sandstein; `r` = derselbe Satz für die Teile der Sternwarte. */
export interface Ren extends Mittel { r: RenMaterials }
export function renaissance(kit: BauKit, a: Antik): Ren {
  const M = mittel(kit, a), own = renMaterials(kit), far = a.b.far, wood = M.m.wood, stone = far ? wood : own.stone, brass = far ? wood : own.brass, patina = far ? wood : own.patina, plant = M.m.plant;
  return {
    b: a.b, m: { ...M.m, brick: own.brick, stone, tile: stone, gold: brass, iron: far ? wood : M.m.iron },
    r: { brick: own.brick, wood, stone, soil: own.soil, mound: own.mound, plant, iron: far ? wood : own.iron, glass: own.glass, patina, brass, get cloth() { return far ? wood : own.cloth; } },
  };
}
const sand = (seed: number, k = 0.06) => shade(SANDSTONE, seed, k);
const FULL = new THREE.Color(0xffffff);

export interface Bay {
  x: number; y: number; w: number; h: number;
  /** `cross` = Kreuzfenster, `grille` = kleines Fenster mit Gitter, `leaf` = Rundbogentür, `arch` = Rundbogenfenster, `open` = Durchgang mit Bogen. */
  kind: 'cross' | 'grille' | 'leaf' | 'arch' | 'open';
  /** Verdachung über dem Kreuzfenster. */
  top?: 'tri' | 'seg' | 'flat';
  /** Größte Breite des Gewändes, wenn der Pfeiler zum nächsten Bogen schmal ist. */
  jamb?: number;
  /** Tiefe des Durchgangs. */
  T?: number;
}
const arched = (q: Bay) => q.kind === 'leaf' || q.kind === 'arch' || q.kind === 'open';
/** Hauswand mit echten Öffnungen; `mat` = heller Backstein, glatter Sandstein oder Putz. */
export function facade(R: Ren, w: number, h: number, bays: Bay[], seed: number, o: { mat?: 'brick' | 'stone' | 'plaster'; tint?: number } = {}) {
  const { b, m } = R, kind = o.mat ?? 'brick', tile = kind === 'brick' ? BRICK_TILE : 2.2, base = new THREE.Color(o.tint ?? (kind === 'brick' ? 0xffffff : 0xfaeac8)), cut = b.far ? bays.filter((q) => q.kind === 'open') : bays;
  const xs = withEdges(range(-w / 2, w / 2, Math.max(1, Math.round(w / (b.far ? 9 : 1.6)))), cut.flatMap((q) => [q.x - q.w / 2, q.x + q.w / 2])), ys = withEdges(range(0, h, b.far ? 1 : Math.max(1, Math.round(h / 1.6))), cut.flatMap((q) => [q.y, q.y + q.h]));
  const face = (x: number, y: number) => ({ uv: [(x + seed * 0.37) / tile, y / tile] as [number, number], c: base, s: 0.93 + 0.1 * hash01(Math.round(x * 3) + seed) - 0.09 * smoothstep(y, h - 0.4, h) });
  b.grid(m[kind], xs, ys, (x, y) => ({ p: v3(x, y, 0), ...face(x, y) }), { skip: (x, y) => cut.some((q) => Math.abs(x - q.x) < q.w / 2 && y > q.y && y < q.y + q.h) });
  for (const q of cut) if (arched(q)) {
    // Zwickel neben dem Bogen schließen
    const L = archLine(q.w, 'round', b.far ? 6 : 12), y0 = q.y + q.h - q.w / 2, Y = q.y + q.h;
    for (let i = 0; i < L.length - 1; i++) b.quad(m[kind], v3(q.x + L[i].x, y0 + L[i].y, 0), v3(q.x + L[i + 1].x, y0 + L[i + 1].y, 0), v3(q.x + L[i + 1].x, Y, 0), v3(q.x + L[i].x, Y, 0), base, tile, face(q.x + L[i].x, y0 + L[i].y).uv);
  }
  bays.forEach((q, i) => b.within(frame(v3(q.x, q.y, 0)), () => {
    const s = seed * 13 + i * 29;
    if (q.kind === 'cross' || q.kind === 'grille') crossWindow(R, q, s);
    else if (q.kind === 'open') passage(R, q, s);
    else opening(b, R.r, { a: 0, y: 0, w: q.w, h: q.h, kind: q.kind === 'leaf' ? 'door' : 'window' }, s);
  }));
}
/** Offener Durchgang: Gewände, Bogen und Tonnengewölbe der Tiefe `T`. */
function passage({ b, m, r }: Ren, q: Bay, seed: number) {
  const W = q.w / 2, spring = q.h - W, T = q.T ?? 0.4, L = archLine(q.w, 'round', b.far ? 6 : 14), zs = b.far ? 1 : Math.max(1, Math.round(T / 0.8)), c = (i: number) => (i % 2 ? shade(0xf6e4bc, seed + i, 0.03) : shade(0xefd8a6, seed + i, 0.03));
  for (let k = 0; k < zs; k++) {
    const z0 = -(k * T) / zs, z1 = -((k + 1) * T) / zs;
    for (const s of [-1, 1]) { const e = [v3(s * W, 0, z0), v3(s * W, 0, z1), v3(s * W, spring, z1), v3(s * W, spring, z0)]; b.quad(m.stone, ...(s < 0 ? e : [e[1], e[0], e[3], e[2]]) as [V, V, V, V], c(k), 1.6, [k, 0], [0.8, 0.9]); }
    for (let i = 0; i < L.length - 1; i++) b.quad(m.stone, v3(L[i].x, spring + L[i].y, z0), v3(L[i].x, spring + L[i].y, z1), v3(L[i + 1].x, spring + L[i + 1].y, z1), v3(L[i + 1].x, spring + L[i + 1].y, z0), c(i + k), 1.6, [0, 0], [0.85, 0.85]);
  }
  b.within(frame(v3(0, spring, 0)), () => stoneArch(b, r, W, Math.min(q.jamb ?? 1, 0.3, W * 0.4), 0.1, seed, true));
  const n = b.far ? 1 : Math.round(spring / 0.4), t = Math.min(q.jamb ?? 1, 0.28, W * 0.38);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) b.slab(m.stone, s > 0 ? W : -W - t, s > 0 ? W + t : -W, (i * spring) / n + 0.004, ((i + 1) * spring) / n - 0.004, -0.03, i % 2 ? 0.05 : 0.07, sand(seed + i + s), { bev: 0.012 });
}
/** Steinernes Kreuzfenster mit Bleiruten und Verdachung bzw. kleines Fenster mit Eisengitter; Ursprung = Mitte der Sohlbank. */
function crossWindow({ b, m, r }: Ren, q: Bay, seed: number) {
  const W = q.w / 2, H = q.h, T = 0.26, f = q.kind === 'grille' ? 0.13 : 0.15, small = q.kind === 'grille', z = -T * 0.75;
  if (b.far) {
    // Rahmen als eine Fläche, Glas und Kreuz davor
    const field = (mat: THREE.Material, a: number, y0: number, y1: number, c: THREE.Color, zz: number) => b.quad(mat, v3(-a, y0, zz), v3(a, y0, zz), v3(a, y1, zz), v3(-a, y1, zz), c, 1.4);
    field(m.stone, W + f, -0.1, H + f, sand(seed), 0.03); field(m.glow, W, 0, H, FULL, 0.05);
    if (!small) { field(m.stone, 0.045, 0, H, sand(seed + 5), 0.065); field(m.stone, W, H * 0.62 - 0.045, H * 0.62 + 0.045, sand(seed + 6), 0.065); }
    if (!q.top) return;
    const y = H + f + 0.05, L = W + f + 0.13, rise = L * 0.42;
    b.slab(m.stone, -L, L, y, y + 0.1, 0, 0.2, sand(seed + 9), { bev: 0 });
    if (q.top !== 'flat') for (let i = 0, n = q.top === 'tri' ? 2 : 4; i < n; i++) { const e = (k: number) => v3((k * 2 - 1) * L, y + 0.1 + (q.top === 'tri' ? 1 - Math.abs(k * 2 - 1) : Math.sin(k * Math.PI)) * rise, 0.12); b.tri(m.stone, v3(0, y + 0.1, 0.12), e((i + 1) / n), e(i / n), tone(q.top === 'tri' ? 0xf8e8c4 : BLUE)); }
    return;
  }
  for (const s of [-1, 1]) b.slab(m.stone, s > 0 ? W : -W - f, s > 0 ? W + f : -W, 0, H + f, -0.03, 0.06, sand(seed + s), { bev: 0.015 });
  b.slab(m.stone, -W, W, H, H + f, -0.03, 0.06, sand(seed + 3), { bev: 0.015, under: true });
  b.slab(m.stone, -W - f - 0.07, W + f + 0.07, -0.11, 0.006, -0.03, 0.15, sand(seed + 4), { bev: 0.02, under: true });
  b.quad(m.glow, v3(-W, 0, z), v3(W, 0, z), v3(W, H, z), v3(-W, H, z), FULL);
  const y1 = H * 0.62;
  if (!small) { b.block(m.stone, 0, H / 2, z + 0.05, 0.075, H, 0.1, sand(seed + 5), 'y', b.far ? 0 : 0.1); b.block(m.stone, 0, y1, z + 0.05, q.w, 0.075, 0.1, sand(seed + 6), 'x', b.far ? 0 : 0.1); }
  if (!b.far) {
    const inside = sand(seed + 7).multiplyScalar(0.82);
    for (const s of [-1, 1]) { const e = [v3(s * W, 0, 0), v3(s * W, 0, -T), v3(s * W, H, -T), v3(s * W, H, 0)]; b.quad(m.stone, ...(s < 0 ? e : [e[1], e[0], e[3], e[2]]) as [V, V, V, V], inside, 1.4); }
    b.quad(m.stone, v3(-W, 0, 0.05), v3(W, 0, 0.05), v3(W, 0, -T), v3(-W, 0, -T), inside, 1.4); b.quad(m.stone, v3(-W, H, -T), v3(W, H, -T), v3(W, H, 0), v3(-W, H, 0), inside, 1.4, [0, 0], [0.7, 0.7]);
    const bar = (x0: number, y0: number, x1: number, yy: number, zz: number, t: number, mat: THREE.Material, c: THREE.Color) => b.beam(mat, v3(x0, y0, zz), v3(x1, yy, zz), t, t, c, { bevel: 0, ends: false, up: v3(0, 0, 1) });
    if (small) { const n = Math.max(2, Math.round(q.w / 0.17)); for (let i = 1; i < n; i++) bar(-W + (i * q.w) / n, 0, -W + (i * q.w) / n, H, 0.02, 0.026, m.iron, tone(0x9a948e)); for (const k of [0.3, 0.7]) bar(-W, H * k, W, H * k, 0.02, 0.03, m.iron, tone(0x9a948e)); }
    else for (const s of [-1, 1]) for (const [a, c] of [[0, y1], [y1, H]]) {
      // Rauten in jedem der vier Felder
      const x0 = s > 0 ? 0.04 : -W, x1 = s > 0 ? W : -0.04, w = x1 - x0, h = c - a, n = Math.max(1, Math.round(h / (w * 0.75)));
      for (let k = 0; k < n; k++) { const p = a + (k * h) / n, e = a + ((k + 1) * h) / n, mid = (p + e) / 2, xm = (x0 + x1) / 2; for (const [ax, ay, cx, cy] of [[x0, mid, xm, e], [xm, e, x1, mid], [x1, mid, xm, p], [xm, p, x0, mid]]) came(b, r.brass, v3(ax, ay, z + 0.014), v3(cx, cy, z + 0.014), 0.016, tone(0xc9a765)); }
    }
  }
  if (!q.top) return;
  const y = H + f + 0.05, L = W + f + 0.13;
  if (!b.far) for (const s of [-1, 1]) b.slab(m.stone, s * (W + f / 2) - 0.06, s * (W + f / 2) + 0.06, H - 0.04, y, 0.05, 0.15, sand(seed + 8 + s), { bev: 0.02 });
  b.slab(m.stone, -L, L, y, y + 0.09, -0.02, 0.2, sand(seed + 9), { bev: 0.02, under: true });
  if (q.top === 'flat') return;
  const rise = L * 0.42, n = q.top === 'tri' ? 2 : b.far ? 4 : 10, curve = range(-1, 1, n).map((k): [number, number] => [k * L, q.top === 'tri' ? (1 - Math.abs(k)) * rise : rise * (Math.sqrt(1.6 - k * k) - Math.sqrt(0.6)) / (Math.sqrt(1.6) - Math.sqrt(0.6))]);
  for (let i = 0; i < n; i++) {
    const [ax, ay] = curve[i], [cx, cy] = curve[i + 1], Y = y + 0.09, nrm = v3(0, 0, 1);
    for (const [px, py] of [[ax, 0], [cx, 0], [cx, cy], [ax, 0], [cx, cy], [ax, ay]]) b.vertex(m.stone, v3(px, Y + py, 0.05), nrm, px, py, tone(q.top === 'tri' ? 0xf8e8c4 : BLUE));
    b.beam(m.stone, v3(ax, Y + ay + 0.02, 0.09), v3(cx, Y + cy + 0.02, 0.09), 0.09, 0.24, sand(seed + 10 + i), { bevel: 0, up: v3(0, 0, 1), ends: i === 0 || i === n - 1 });
  }
  if (!b.far) b.within(frame(v3(0, y + 0.09 + rise * 0.42, 0.055)), () => star(b, r.brass, 0.1, 8, tone(GOLD), 0.45));
}

/** Quaderwerk des Erdgeschosses: gefaste Blöcke in versetzten Lagen, spart die Öffnungen aus. */
export function rustica({ b, m }: Ren, w: number, y0: number, y1: number, bays: Bay[], seed: number, depth = 0.07) {
  if (b.far) return;
  const rows = Math.round((y1 - y0) / 0.46), H = (y1 - y0) / rows, g = 0.012;
  for (let j = 0; j < rows; j++) {
    const lo = y0 + j * H, hi = lo + H;
    // freie Stücke der Lage neben Fenstern und Türen
    let free: Array<[number, number]> = [[-w / 2, w / 2]];
    for (const q of bays) { const f = arched(q) ? Math.min(0.32, q.w * 0.2) + 0.08 : 0.16, ql = q.x - q.w / 2 - f, qr = q.x + q.w / 2 + f; if (hi > q.y - 0.12 + 0.02 && lo < q.y + q.h + f - 0.02) free = free.flatMap(([a, c]) => [[a, Math.min(c, ql)], [Math.max(a, qr), c]] as Array<[number, number]>).filter(([a, c]) => c - a > 0.05); }
    for (const [a, c] of free) { const n = Math.max(1, Math.round((c - a) / 0.95)), off = j % 2 && n > 1 ? 0.5 / n : 0; for (let i = 0; i <= (off ? n : n - 1); i++) { const x0 = lerp(a, c, Math.max(0, i / n - off)), x1 = lerp(a, c, Math.min(1, (i + 1) / n - off)); if (x1 - x0 > 0.06) block(x0 + g, x1 - g, lo + g, hi - g, seed + j * 31 + i * 7 + a); } }
  }
  function block(x0: number, x1: number, a: number, c: number, id: number) {
    const e = 0.035, col = shade(ASHLAR_TONES[Math.floor(hash01(id) * 5)], id + 3, 0.05), u = [hash01(id + 1) * 3, hash01(id + 2) * 3], O = [v3(x0, a, 0), v3(x1, a, 0), v3(x1, c, 0), v3(x0, c, 0)], I = [v3(x0 + e, a + e, depth), v3(x1 - e, a + e, depth), v3(x1 - e, c - e, depth), v3(x0 + e, c - e, depth)];
    b.quad(m.stone, I[0], I[1], I[2], I[3], col, 1.2, u);
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; b.quad(m.stone, O[k], O[n], I[n], I[k], col, 1.2, u, k === 0 ? [0.66, 0.8] : k === 2 ? [1.05, 1.05] : [0.9, 0.95]); }
  }
}
/** Pilaster mit Sockel und vergoldetem Blattkapitell. */
export function pilaster({ b, m, r }: Ren, x: number, y0: number, y1: number, w: number, seed: number) {
  const c = shade(0xfaeac8, seed, 0.03), h = w / 2, P = (a: number, y: number, yy: number, z: number, o: { bev?: number; under?: boolean } = { bev: 0.015 }) => b.slab(m.stone, x - a, x + a, y, yy, -0.02, z, c, o);
  if (b.far) { b.slab(m.stone, x - h, x + h, y0, y1, -0.02, 0.08, c); return; }
  P(h * 1.3, y0, y0 + 0.16, 0.12); P(h * 1.15, y0 + 0.16, y0 + 0.24, 0.1); P(h, y0 + 0.24, y1 - 0.34, 0.075, { bev: 0 }); P(h * 1.1, y1 - 0.38, y1 - 0.33, 0.09, { bev: 0.01, under: true });
  P(h * 1.02, y1 - 0.33, y1 - 0.07, 0.08, { bev: 0 }); P(h * 1.45, y1 - 0.08, y1, 0.14, { bev: 0.015, under: true });
  for (const [i, k] of [-0.8, 0, 0.8].entries()) b.within(frame(v3(x + k * h, y1 - 0.2, 0.09), 0, 0.3), () => b.blob(r.brass, v3(0, 0, 0), h * 0.42, 0.12, 0.035, tone(GOLD), i, 1, 0, 5, 3));
}
/** Hauptgesims: Architrav, blauer Fries mit goldenen Sternen, Kranz auf Zahnschnitt. Höhe 0,7 m ab `y`. */
export const CORNICE_H = 0.7;
export function starCornice({ b, m, r }: Ren, w: number, y: number, seed: number, o: { corner?: number; stars?: number } = {}) {
  const e = o.corner ?? 0, X = w / 2 + e, n = b.far ? 1 : Math.max(1, Math.round(w / 1.6)), part = (y0: number, y1: number, z: number, k: number, x = X) => { for (let i = 0; i < n; i++) b.slab(m.stone, lerp(-x, x, i / n), lerp(-x, x, (i + 1) / n), y0, y1, -0.02, z, sand(seed + k + i, 0.04), { bev: b.far ? 0 : 0.02, under: true }); };
  part(y, y + 0.14, 0.09, 1, w / 2 + Math.min(e, 0.09));
  b.quad(m.stone, v3(-w / 2 - 0.05, y + 0.14, 0.05), v3(w / 2 + 0.05, y + 0.14, 0.05), v3(w / 2 + 0.05, y + 0.46, 0.05), v3(-w / 2 - 0.05, y + 0.46, 0.05), tone(BLUE), 1.4);
  part(y + 0.5, y + 0.7, e || 0.3, 7);
  if (b.far) return;
  const k = Math.max(1, Math.round(w / (o.stars ?? 0.62)));
  for (let i = 0; i < k; i++) b.within(frame(v3(lerp(-w / 2, w / 2, (i + 0.5) / k), y + 0.3, 0.052)), () => star(b, r.brass, i % 2 ? 0.075 : 0.12, i % 2 ? 5 : 8, tone(GOLD), 0.42, 0.2));
  const d = Math.round(w / 0.32);
  for (let i = 0; i < d; i++) { const x = lerp(-w / 2, w / 2, (i + 0.5) / d); b.block(m.stone, x, y + 0.455, 0.1, 0.15, 0.09, 0.12, tone(0xfaeac8), 'y', 0); }
}
/** Schmales Gurtgesims. */
export function stringCourse({ b, m }: Ren, w: number, y: number, seed: number, out = 0.14, h = 0.18) {
  const n = b.far ? 1 : Math.max(1, Math.round(w / 1.5));
  for (let i = 0; i < n; i++) b.slab(m.stone, lerp(-w / 2, w / 2, i / n), lerp(-w / 2, w / 2, (i + 1) / n), y, y + h, -0.02, out, sand(seed + i, 0.05), { bev: 0.03, under: true });
}

/** Balustrade von p nach q (Fußpunkte): Sockel, gedrehte Baluster, Handlauf; `ends` = Pfeiler mit goldener Kugel an Anfang und Ende. */
export function balustrade({ b, m, r }: Ren, p: V, q: V, seed: number, o: { h?: number; ends?: [boolean, boolean]; mat?: THREE.Material; gap?: number } = {}) {
  const h = o.h ?? 0.95, mat = o.mat ?? m.stone, d = q.clone().sub(p), L = Math.hypot(d.x, d.z), n = Math.max(1, Math.round(L / (o.gap ?? 0.33))), at = (k: number, y: number) => p.clone().lerp(q, k).add(v3(0, y, 0)), c = (i: number) => shade(0xf8e8c4, seed + i, 0.05);
  if (!b.far) b.beam(mat, at(0, 0.05), at(1, 0.05), 0.24, 0.1, c(1), { bevel: 0 });
  b.beam(mat, at(0, h - 0.05), at(1, h - 0.05), 0.24, 0.11, c(2), { bevel: b.far ? 0 : 0.14 });
  if (b.far) b.beam(mat, at(0, h / 2), at(1, h / 2), 0.05, h - 0.2, c(3).multiplyScalar(0.78), { bevel: 0, ends: false });
  else for (let i = 0; i < n; i++) b.within(frame(at((i + 0.5) / n, 0.1)), () => { const k = h - 0.2; b.lathe(mat, [[0.06, 0], [0.09, k * 0.32], [0.035, k * 0.74], [0.06, k]], 5, () => c(4 + i)); });
  (o.ends ?? [true, true]).forEach((on, i) => { if (on) post(b, r, mat, at(i, 0), h, seed + i * 5); });
}
/** Pfeiler einer Balustrade mit Messingkugel. */
export function post(b: PartBin, r: RenMaterials, mat: THREE.Material, at: V, h: number, seed: number, w = 0.3) {
  b.within(frame(at), () => {
    b.block(mat, 0, h / 2, 0, w, h, w, shade(SANDSTONE, seed, 0.04), 'y', b.far ? 0 : 0.06); b.block(mat, 0, h + 0.03, 0, w + 0.1, 0.09, w + 0.1, shade(0xfaeac8, seed, 0.04), 'y', b.far ? 0 : 0.08);
    b.blob(r.brass, v3(0, h + 0.2, 0), 0.13, 0.13, 0.13, tone(GOLD), 1, 1, 0, 10, 6);
  });
}

/** Dachfläche aus S-förmigen Pfannen: X entlang der Traufe, Y den Hang hinauf; `edge` = linker und rechter Rand in Höhe y (Walm). */
export function pantiles({ b, m }: Ren, W: number, L: number, seed: number, edge: (y: number) => [number, number] = () => [-W / 2, W / 2], tones = TILE_TONES, size = 1) {
  const rows = b.far ? Math.max(2, Math.round(L / 1.2)) : Math.round(L / (0.44 * size)), cols = Math.max(1, Math.round(W / (b.far ? 1.3 * size : 0.33 * size))), E = L / rows, w = W / cols, qs = b.far ? [0, 1] : [0, 0.26, 0.6, 1.04], n = v3(0, 0, 1);
  const wave = (q: number) => 0.012 + 0.06 * Math.pow(Math.sin(q * Math.PI * 0.96 + 0.1), 2) - 0.014 * Math.sin(q * TAU), cl = (x: number, y: number) => { const [a, c] = edge(y); return Math.min(c, Math.max(a, x)); };
  const [l0, r0] = edge(0), [l1, r1] = edge(L);
  b.quad(m.wood, v3(l0, 0, -0.02), v3(r0, 0, -0.02), v3(r1, L, -0.02), v3(l1, L, -0.02), tone(0x6e4c36));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const id = seed + j * 57 + i * 3, y0 = j * E + (b.far ? 0 : (hash01(id + 2) - 0.5) * 0.014), y1 = Math.min(L, (j + 1) * E + (b.far ? 0 : 0.05)), X = -W / 2 + i * w;
    if (cl(X, y0) >= cl(X + w, y0) - 1e-4) continue;
    const c = pick(tones, id);
    if (b.far) { b.quad(m.tile, v3(cl(X, y0), y0, 0.05), v3(cl(X + w, y0), y0, 0.05), v3(cl(X + w, y1), y1, 0.03), v3(cl(X, y1), y1, 0.03), c); continue; }
    b.grid(m.tile, qs, [0, 1], (q, t) => { const y = t ? y1 : y0; return { p: v3(cl(X + q * w, y), y, wave(q) + (t ? 0.004 : 0.038)), uv: [q * w * 2 + id, t * E * 2], c, s: (t ? 0.68 : 1.02) * (q > 1 ? 0.8 : 1) }; });
    // Stirn der Pfanne
    for (let k = 0; k < qs.length - 2; k++) { const [p, q] = [qs[k], qs[k + 1]].map((e) => [cl(X + e * w, y0), wave(e)]), f = [v3(p[0], y0, p[1] - 0.004), v3(q[0], y0, q[1] - 0.004), v3(q[0], y0, q[1] + 0.038), v3(p[0], y0, p[1] + 0.038)]; for (const e of [0, 1, 2, 0, 2, 3]) b.vertex(m.tile, f[e], n, f[e].x, f[e].z, c, 0.62); }
  }
}
/** Runde Grat- und Firstpfannen von p nach q. */
export function hipRidge({ b, m }: Ren, p: V, q: V, seed: number, r = 0.12, tones = TILE_TONES) {
  const n = Math.max(1, Math.round(p.distanceTo(q) / (b.far ? 9 : 0.4))), d = q.clone().sub(p).normalize(), side = v3(0, 1, 0).cross(d).normalize(), up = d.clone().cross(side);
  for (let i = 0; i < n; i++) { const c = pick(tones, seed + i * 3); b.grid(m.tile, range(-0.35, Math.PI + 0.35, b.far ? 2 : 6), [0, 1], (a, k) => { const R = r * (k ? 0.88 : 1.08); return { p: p.clone().lerp(q, (i + k) / n).addScaledVector(side, Math.cos(a) * R).addScaledVector(up, Math.sin(a) * R - 0.02), uv: [a * 0.2, k * 0.4 + i], c, s: 0.82 + 0.2 * Math.max(0, Math.sin(a)) }; }); }
}
/** Walmdach über dem Rechteck; `y` = Traufe, `over` = Überstand. First entlang der längeren Seite. Rückgabe: Firsthöhe. */
export function hipRoof(R: Ren, q: { x0: number; x1: number; z0: number; z1: number }, y: number, rise: number, seed: number, over = 0.34, tile = 1): number {
  const { b, m } = R, long = q.x1 - q.x0 >= q.z1 - q.z0, hx = (long ? q.x1 - q.x0 : q.z1 - q.z0) / 2 + over, hz = (long ? q.z1 - q.z0 : q.x1 - q.x0) / 2 + over, slope = Math.atan2(rise, hz), run = Math.hypot(rise, hz), top = hx - hz;
  b.within(frame(v3((q.x0 + q.x1) / 2, y, (q.z0 + q.z1) / 2), long ? 0 : Math.PI / 2), () => {
    for (let k = 0; k < 4; k++) {
      const end = k % 2 === 1, W = end ? hz : hx, D = end ? hx : hz;
      b.within(frame(v3(0, 0, 0), (k * Math.PI) / 2), () => {
        b.within(frame(v3(0, 0, D), 0, slope - Math.PI / 2), () => pantiles(R, W * 2, run, seed + k * 700, (t) => { const s = (t / run) * hz; return [-W + s, W - s]; }, TILE_TONES, tile));
        b.beam(m.stone, v3(-W, -0.03, D - 0.03), v3(W, -0.03, D - 0.03), 0.1, 0.1, tone(0xfaeac8), { bevel: 0 });
      });
    }
    b.quad(m.wood, v3(hx, -0.03, hz), v3(-hx, -0.03, hz), v3(-hx, -0.03, -hz), v3(hx, -0.03, -hz), shade(0xb58a5c, seed), 0.9, [0, 0], [0.7, 0.7]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) hipRidge(R, v3(sx * hx, 0.05, sz * hz), v3(sx * top, rise + 0.06, 0), seed + sx * 5 + sz * 9);
    if (top > 0.05) hipRidge(R, v3(-top, rise + 0.07, 0), v3(top, rise + 0.07, 0), seed + 40);
    for (const s of top > 0.05 ? [-1, 1] : [1]) { b.block(R.r.brass, s * top, rise + 0.24, 0, 0.05, 0.3, 0.05, tone(GOLD), 'y', 0); b.blob(R.r.brass, v3(s * top, rise + 0.45, 0), 0.13, 0.13, 0.13, tone(GOLD), 1, 1, 0, 10, 6); }
  });
  return y + rise;
}

/** Kuppel aus Kupferplatten mit Grünspan und goldenen Rippen auf einem Steinring; Ursprung = Mitte der Traufe. */
export function dome({ b, m, r }: Ren, R: number, h: number, ribs: number, seed: number) {
  const prof = (k: number): [number, number] => { const a = k * Math.PI * 0.46; return [R * Math.cos(a) * (1 + 0.05 * Math.pow(1 - k, 4)), h * Math.sin(a)]; }, rows = b.far ? 3 : 6, seg = b.far ? 1 : 3, n = ribs * seg;
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, [r0, y0] = prof(j / rows), [r1, y1] = prof((j + 1) / rows), c = pick(PATINA_TONES, seed + j * 31 + Math.floor(i / seg) * 7), l = b.far ? 0 : 0.012;
    const P = [pol(a0, r0 + l, y0 - l), pol(a1, r0 + l, y0 - l), pol(a1, r1, y1), pol(a0, r1, y1)], N = (a: number, k: number) => { const e = k * Math.PI * 0.46; return pol(a, Math.cos(e) / R, 0).setY(Math.sin(e) / h).normalize(); }, NN = [N(a0, j / rows), N(a1, j / rows), N(a1, (j + 1) / rows), N(a0, (j + 1) / rows)];
    for (const k of [0, 1, 2, 0, 2, 3]) b.vertex(r.patina, P[k], NN[k], (k === 1 || k === 2 ? a1 : a0) * R * 0.5, P[k].y * 0.6, c, k < 2 ? 1.03 : 0.84);
  }
  for (let i = 0; i < ribs; i++) { const a = (i / ribs) * TAU, pts = range(0, 1, b.far ? 2 : 6).map((k) => pol(a, prof(k)[0] + 0.02, prof(k)[1])); for (let k = 0; k < pts.length - 1; k++) b.beam(r.brass, pts[k], pts[k + 1], 0.07, 0.05, tone(GOLD), { up: pol(a, 1, 0.3), bevel: 0, ends: false }); }
  b.lathe(m.stone, [[R * 1.02, -0.12], [R * 1.12, -0.1], [R * 1.12, 0], [R * 1.0, 0.04]], 32, () => tone(0xf8e8c4));
}
/** Offene Laterne auf einer Kuppel: Säulchen, Gebälk, Kupferhaube, Kugel. Rückgabe: Höhe der Spitze. */
export function domeLantern({ b, m, r }: Ren, R: number, h: number, seed: number): number {
  const c = shade(0xfaeac8, seed, 0.03), n = b.far ? 4 : 8;
  b.lathe(m.stone, [[R * 1.25, -0.12], [R * 1.25, 0.06], [0.001, 0.07]], 20, () => c);
  for (let i = 0; i < n; i++) b.within(frame(pol((i / n) * TAU, R * 0.95, 0.06)), () => (b.far ? b.block(m.stone, 0, h / 2, 0, 0.1, h, 0.1, c, 'y', 0) : b.lathe(m.stone, [[0.075, 0], [0.045, 0.07], [0.04, h - 0.08], [0.075, h]], 7, () => c)));
  // Leuchte auf einem Messingfuß, dazwischen sieht man hindurch
  b.block(r.brass, 0, 0.06 + h * 0.15, 0, 0.07, h * 0.3, 0.07, tone(GOLD), 'y', 0); b.blob(m.glow, v3(0, h * 0.48, 0), R * 0.34, h * 0.24, R * 0.34, FULL, 1, 1, 0, 9, 5);
  b.lathe(m.stone, [[R * 0.5, h + 0.02], [R * 1.2, h + 0.04], [R * 1.28, h + 0.16], [R * 1.05, h + 0.18]], 20, () => c);
  b.lathe(r.patina, [[R * 1.16, h + 0.16], [R * 1.02, h + 0.16 + R * 0.5], [R * 0.6, h + 0.16 + R * 0.95], [R * 0.2, h + 0.16 + R * 1.3], [0.03, h + 0.16 + R * 1.75]], 16, (a) => shade(PATINA_TONES[Math.floor(hash01(Math.floor(a * 2.6)) * 5)], seed, 0.04));
  const y = h + 0.16 + R * 1.75;
  b.blob(r.brass, v3(0, y + 0.08, 0), 0.13, 0.13, 0.13, tone(GOLD), 1, 1, 0, 12, 7);
  return y + 0.2;
}
/** Schlanke Säule mit Goldkapitell für Arkaden und Lauben. */
export function slimColumn({ b, m, r }: Ren, at: V, h: number, R: number, seed: number) {
  const c = shade(0xfcf0d4, seed, 0.03);
  b.within(frame(at), () => {
    if (b.far) { b.beam(m.stone, v3(0, 0, 0), v3(0, h, 0), R * 2.2, R * 2.2, c, { bevel: 0, ends: false }); return; }
    b.block(m.stone, 0, 0.05, 0, R * 3, 0.1, R * 3, c, 'y', 0.05); b.block(m.stone, 0, h - 0.04, 0, R * 3.1, 0.08, R * 3.1, c, 'y', 0.05);
    b.lathe(m.stone, [[R * 1.4, 0.1], [R * 1.4, 0.16], [R * 1.05, 0.2], [R, 0.26], [R * 0.98, h * 0.45], [R * 0.84, h - 0.3], [R * 1.02, h - 0.28], [R * 0.9, h - 0.25], [R * 1.35, h - 0.08]], 8, () => c);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; b.within(frame(pol(a, R * 1.08, h - 0.17), a, 0.3), () => b.blob(r.brass, v3(0, 0, 0), R * 0.38, 0.08, R * 0.14, tone(GOLD), i, 1, 0, 5, 2)); }
  });
}
