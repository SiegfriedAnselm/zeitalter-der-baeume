// Gemeinsame Teile für fein ausgearbeitete Gebäude (zuerst Windmühle, 0.14.15), ergänzt den Baukasten `kit.ts`:
// - `PartBin` sammelt Flächen je Material in wenigen Puffern; `new PartBin(true)` baut die Fern-Fassung (ohne Fasen und Kleinteile)
// - helle, neutrale Texturen (Backstein, Holz, Stein, Tuch) aus dem Code, die Farbe kommt aus den Vertex-Farben
// - Öffnungen (Fenster, Tür, Tor), Säcke, Fässer, Räder, Gras und Blumen
// Nah-/Fern-Umschaltung: `detail.ts`
import * as THREE from 'three';
import { blendIntoLand } from '../boden';
import { BauKit, hash01 } from './kit';

export type V = THREE.Vector3;
export const v3 = (x: number, y: number, z: number): V => new THREE.Vector3(x, y, z);
const { lerp, smoothstep } = THREE.MathUtils;
export const TAU = Math.PI * 2;

export interface Opening { a: number; y: number; w: number; h: number; kind: 'window' | 'gate' | 'door' }

// ── Farben ──────────────────────────────────────────
export const OAK = 0xb58a5c;
export const OAK_LIGHT = 0xcfa878;
export const OAK_DARK = 0x8a6340;
export const WHITE = 0xf2ead8;
export const GREEN = 0x538f5c;
export const RED = 0xb93a2a;
export const GOLD = 0xe8b545;
export const SANDSTONE = 0xe6d3ae;
export const MORTAR = 0xd9c8a8;
export const BRICK_TONES = [0xc4704e, 0xb8624a, 0xce8260, 0xaa5844, 0xd29474];
export const TILE_TONES = [0xcf6a3c, 0xc25a33, 0xdb7e4a, 0xb4502f, 0xd8885a];

// ── Prozedurale Texturen ────────────────────────────

export function lattice(x: number, y: number, seed: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 2147483629)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Kachelbares Wertrauschen: `px`/`py` Zellen je Kachel, u/v in 0..1. */
export function tileNoise(u: number, v: number, px: number, py: number, seed: number): number {
  const x = u * px, y = v * py;
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const xa = ((x0 % px) + px) % px, xb = (xa + 1) % px;
  const ya = ((y0 % py) + py) % py, yb = (ya + 1) % py;
  const a = lattice(xa, ya, seed), b = lattice(xb, ya, seed);
  const c = lattice(xa, yb, seed), d = lattice(xb, yb, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

export interface Texel { r: number; g: number; b: number; h: number; rough: number }
export interface TexSet { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture }

export function bakeTextures(size: number, relief: number, fn: (u: number, v: number, out: Texel) => void): TexSet | null {
  if (typeof document === 'undefined') return null;
  const canvases = [0, 1, 2].map(() => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    return c;
  });
  const ctx = canvases.map((c) => c.getContext('2d')!);
  const img = ctx.map((c) => c.createImageData(size, size));
  const height = new Float32Array(size * size);
  const o: Texel = { r: 0, g: 0, b: 0, h: 0, rough: 0 };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      fn((x + 0.5) / size, 1 - (y + 0.5) / size, o);
      const k = y * size + x, i = k * 4;
      height[k] = o.h;
      img[0].data[i] = o.r; img[0].data[i + 1] = o.g; img[0].data[i + 2] = o.b; img[0].data[i + 3] = 255;
      img[2].data[i] = img[2].data[i + 1] = img[2].data[i + 2] = o.rough * 255; img[2].data[i + 3] = 255;
    }
  }
  for (let y = 0; y < size; y++) {
    const ym = ((y + size - 1) % size) * size, yp = ((y + 1) % size) * size;
    for (let x = 0; x < size; x++) {
      const dx = (height[y * size + ((x + 1) % size)] - height[y * size + ((x + size - 1) % size)]) * relief;
      const dy = (height[yp + x] - height[ym + x]) * relief;
      const inv = 1 / Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
      img[1].data[i] = (-dx * inv * 0.5 + 0.5) * 255;
      img[1].data[i + 1] = (dy * inv * 0.5 + 0.5) * 255;
      img[1].data[i + 2] = (inv * 0.5 + 0.5) * 255;
      img[1].data[i + 3] = 255;
    }
  }
  const [map, normalMap, roughnessMap] = canvases.map((c, i) => {
    ctx[i].putImageData(img[i], 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.colorSpace = i === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  });
  return { map, normalMap, roughnessMap };
}

/** Kantenlänge einer Backstein-Kachel in Metern (24 Lagen hoch, 8 Läufer breit). */
export const BRICK_TILE = 2.1;
export const BRICK_ROWS = 24;

export function brickTextures() {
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
    // Ziegelton: warmes Rot-Orange, einzelne dunkle und helle Steine
    let r = 186, g = 92, b = 62;
    if (h1 > 0.86) { r = 152; g = 74; b = 56; } else if (h1 > 0.64) { r = 206; g = 114; b = 72; } else if (h1 < 0.09) { r = 214; g = 146; b = 104; } else if (h1 < 0.3) { r = 170; g = 78; b = 54; }
    const k = 1 + (h2 - 0.5) * 0.16 + grain * 0.24 + blot * 0.20;
    r *= k; g *= k * (1 + (h3 - 0.5) * 0.07); b *= k;
    const mk = 1 + grain * 0.22 + blot * 0.16;
    o.r = lerp(204 * mk, r, face); o.g = lerp(178 * mk, g, face); o.b = lerp(140 * mk, b, face);
    o.h = face * (0.72 + h3 * 0.22) + grain * 0.13 + blot * 0.10;
    o.rough = lerp(0.98, 0.84 + grain * 0.12, face);
  });
}

/** Helle, neutrale Holzmaserung entlang V (Farbe kommt aus den Vertex-Farben). */
export function woodTextures() {
  return bakeTextures(512, 2.2, (u, v, o) => {
    const bend = (tileNoise(u, v, 4, 3, 31) - 0.5) * 0.09;
    const uu = u + bend;
    const fibre = tileNoise(uu, v, 96, 5, 32) * 0.55 + tileNoise(uu, v, 190, 9, 33) * 0.45;
    const ring = 0.5 + 0.5 * Math.sin((uu * 9 + tileNoise(u, v, 3, 2, 34) * 1.6) * TAU);
    const crackN = tileNoise(uu, v, 60, 4, 35);
    const crack = smoothstep(crackN, 0.86, 0.95);
    const k = 0.80 + fibre * 0.22 + ring * 0.07 - crack * 0.26;
    o.r = 246 * k; o.g = 241 * k; o.b = 232 * k;
    o.h = fibre * 0.5 + ring * 0.14 - crack * 0.9;
    o.rough = 0.78 + fibre * 0.14;
  });
}

/** Helle, neutrale, körnige Oberfläche für Naturstein, Dachpfannen, Bogensteine und Säcke. */
export function stoneTextures() {
  return bakeTextures(512, 2.6, (u, v, o) => {
    const a = tileNoise(u, v, 7, 7, 41), b = tileNoise(u, v, 26, 26, 42), c = tileNoise(u, v, 120, 120, 43);
    const pit = smoothstep(tileNoise(u, v, 70, 70, 44), 0.82, 0.93);
    const k = 0.80 + a * 0.12 + b * 0.10 + c * 0.10 - pit * 0.20;
    o.r = 246 * k; o.g = 243 * k; o.b = 238 * k;
    o.h = a * 0.3 + b * 0.35 + c * 0.32 - pit * 0.6;
    o.rough = 0.84 + c * 0.12;
  });
}

/** Grob gewebtes Segeltuch mit Nähten zwischen den Bahnen. */
export function clothTextures() {
  return bakeTextures(512, 1.7, (u, v, o) => {
    const weave = 0.5 + 0.25 * Math.sin(u * TAU * 96) + 0.25 * Math.sin(v * TAU * 96);
    const stain = tileNoise(u, v, 5, 5, 51), fine = tileNoise(u, v, 40, 40, 52);
    const seamD = Math.min(Math.abs(u - 0.5), 1) * 1;
    const seam = seamD < 0.012 ? 1 : 0;
    const stitch = seamD > 0.012 && seamD < 0.022 && Math.sin(v * TAU * 44) > 0.2 ? 1 : 0;
    const k = 0.90 + weave * 0.06 + (fine - 0.5) * 0.07 - stain * 0.07 - seam * 0.05 - stitch * 0.16;
    o.r = 250 * k; o.g = 243 * k * (1 - stain * 0.015); o.b = 226 * k * (1 - stain * 0.05);
    o.h = weave * 0.35 + fine * 0.3 + seam * 0.8;
    o.rough = 0.93;
  });
}

export interface PartMaterials {
  brick: THREE.Material;
  wood: THREE.Material;
  stone: THREE.Material;
  cloth: THREE.Material;
  soil: THREE.Material;
  /** Erde wie `soil`, aber deckend: für Wälle, Hänge und Mulden. */
  mound: THREE.Material;
  plant: THREE.Material;
  iron: THREE.Material;
  glass: THREE.Material;
}
const materialCache = new WeakMap<object, PartMaterials>();

/** Gemeinsamer Material-Satz für alle Gebäude aus diesen Teilen; jede Textur entsteht erst, wenn ein Gebäude sie benutzt. */
export function partMaterials(kit: BauKit): PartMaterials {
  const hit = materialCache.get(kit);
  if (hit) return hit;
  const std = (tex: TexSet | null, normal: number, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({
      ...(tex ?? {}), normalScale: new THREE.Vector2(normal, normal),
      vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.7, ...o,
    });
  const lazy = <T>(fn: () => T) => { let v: T | undefined; return () => (v ??= fn()); };
  const stoneTex = lazy(stoneTextures);
  const make = {
    brick: lazy(() => std(brickTextures(), 1.0)),
    wood: lazy(() => std(woodTextures(), 0.8)),
    stone: lazy(() => std(stoneTex(), 0.8)),
    cloth: lazy(() => std(clothTextures(), 0.5, { side: THREE.DoubleSide })),
    soil: lazy(() => blendIntoLand(std(stoneTex(), 1.3, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))),
    mound: lazy(() => blendIntoLand(std(stoneTex(), 1.3))),
    plant: lazy(() => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, metalness: 0, envMapIntensity: 0.5 })),
  };
  const mats: PartMaterials = {
    get brick() { return make.brick(); },
    get wood() { return make.wood(); },
    get stone() { return make.stone(); },
    get cloth() { return make.cloth(); },
    get soil() { return make.soil(); },
    get mound() { return make.mound(); },
    get plant() { return make.plant(); },
    iron: kit.mats.iron,
    glass: kit.mats.glassWarm,
  };
  materialCache.set(kit, mats);
  return mats;
}

// ── Teile-Sammler ───────────────────────────────────

/** Sammelt Flächen je Material direkt in Puffern (statt hunderter kleiner Meshes). */
export class PartBin {
  private bins = new Map<THREE.Material, { p: number[]; n: number[]; u: number[]; c: number[]; alpha: boolean }>();
  private m = new THREE.Matrix4();
  private stack: THREE.Matrix4[] = [];

  /** `far` = vereinfachte Fassung für die Ferne: keine Fasen, keine Kleinteile, grobe Rundungen. */
  constructor(readonly far = false) {}

  /** Führt `fn` im lokalen Koordinatensystem `local` aus. */
  within(local: THREE.Matrix4, fn: () => void) {
    this.stack.push(this.m.clone());
    this.m.multiply(local);
    fn();
    this.m = this.stack.pop()!;
  }

  private bin(mat: THREE.Material, alpha = false) {
    let b = this.bins.get(mat);
    if (!b) this.bins.set(mat, (b = { p: [], n: [], u: [], c: [], alpha }));
    return b;
  }

  vertex(mat: THREE.Material, p: V, n: V, u: number, v: number, c: THREE.Color, shade = 1, alpha?: number) {
    const b = this.bin(mat, alpha !== undefined);
    const q = p.clone().applyMatrix4(this.m), nn = n.clone().transformDirection(this.m);
    b.p.push(q.x, q.y, q.z);
    b.n.push(nn.x, nn.y, nn.z);
    b.u.push(u, v);
    b.c.push(c.r * shade, c.g * shade, c.b * shade);
    if (b.alpha) b.c.push(alpha ?? 1);
  }

  /** Ebenes Viereck (gegen den Uhrzeigersinn von außen gesehen), UV in Metern / `tile`, V entlang a→d. */
  quad(mat: THREE.Material, a: V, b: V, c: V, d: V, tint: THREE.Color, tile = 1, uv0 = [0, 0], shade: [number, number] = [1, 1]) {
    const n = v3(0, 0, 0).crossVectors(c.clone().sub(a), d.clone().sub(b)).normalize();
    const w0 = a.distanceTo(b) / tile, w1 = d.distanceTo(c) / tile, h = a.distanceTo(d) / tile;
    const off = (w0 - w1) / 2, [u, v] = uv0;
    const A = () => this.vertex(mat, a, n, u, v, tint, shade[0]);
    const C = () => this.vertex(mat, c, n, u + off + w1, v + h, tint, shade[1]);
    A(); this.vertex(mat, b, n, u + w0, v, tint, shade[0]); C();
    A(); C(); this.vertex(mat, d, n, u + off, v + h, tint, shade[1]);
  }

  /** Quader mit gefasten Längskanten von `p` nach `q` (Maserung läuft längs). `w1`/`h1` = Querschnitt am Ende. */
  beam(mat: THREE.Material, p: V, q: V, w: number, h: number, tint: THREE.Color, o: { up?: V; w1?: number; h1?: number; bevel?: number; seed?: number; ends?: boolean } = {}) {
    if (this.far && Math.max(w, h, o.w1 ?? 0, o.h1 ?? 0) < 0.04) return;
    const dir = q.clone().sub(p).normalize();
    let up = o.up ?? v3(0, 1, 0);
    if (Math.abs(up.dot(dir)) > 0.97) up = v3(0, 0, 1);
    const side = v3(0, 0, 0).crossVectors(up, dir).normalize();
    const top = v3(0, 0, 0).crossVectors(dir, side).normalize();
    const bev = this.far ? 0 : o.bevel ?? 0.12;
    const prof: Array<[number, number]> = bev > 0
      ? [[-0.5 + bev, -0.5], [0.5 - bev, -0.5], [0.5, -0.5 + bev], [0.5, 0.5 - bev], [0.5 - bev, 0.5], [-0.5 + bev, 0.5], [-0.5, 0.5 - bev], [-0.5, -0.5 + bev]]
      : [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
    const at = (e: V, i: number, ww: number, hh: number) => {
      const [x, y] = prof[i % prof.length];
      return e.clone().addScaledVector(side, x * ww).addScaledVector(top, y * hh);
    };
    const w1 = o.w1 ?? w, h1 = o.h1 ?? h, s = o.seed ?? (p.x * 3.1 + p.y * 5.3 + q.z * 7.7);
    const uv0 = [hash01(s), hash01(s + 1)];
    for (let i = 0; i < prof.length; i++) {
      this.quad(mat, at(p, i, w, h), at(p, i + 1, w, h), at(q, i + 1, w1, h1), at(q, i, w1, h1), tint, 0.9, [uv0[0] + i * 0.13, uv0[1]]);
    }
    if (o.ends === false) return;
    const cap = tint.clone().multiplyScalar(0.92);
    for (let i = 1; i < prof.length - 1; i++) {
      for (const [e, ww, hh, sgn, idx] of [[q, w1, h1, 1, [0, i, i + 1]], [p, w, h, -1, [0, i + 1, i]]] as const) {
        const n = dir.clone().multiplyScalar(sgn);
        for (const k of idx) this.vertex(mat, at(e, k, ww, hh), n, uv0[0] + prof[k][0] * ww, uv0[1] + prof[k][1] * hh * 0.2, cap);
      }
    }
  }

  /** Achsenparalleler, leicht gefaster Quader um die Mitte (Maserung senkrecht bzw. entlang `axis`). */
  block(mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, tint: THREE.Color, axis: 'x' | 'y' | 'z' = 'y', bevel = 0.08) {
    if (axis === 'y') this.beam(mat, v3(x, y - h / 2, z), v3(x, y + h / 2, z), w, d, tint, { up: v3(0, 0, 1), bevel });
    else if (axis === 'x') this.beam(mat, v3(x - w / 2, y, z), v3(x + w / 2, y, z), d, h, tint, { bevel });
    else this.beam(mat, v3(x, y, z - d / 2), v3(x, y, z + d / 2), w, h, tint, { bevel });
  }

  /** Glatt schattiertes Gitter aus einer Flächenfunktion; `skip` lässt Zellen aus (Öffnungen). */
  grid(
    mat: THREE.Material, us: number[], vs: number[],
    fn: (u: number, v: number) => { p: V; uv: [number, number]; c: THREE.Color; s?: number; a?: number },
    o: { skip?: (u: number, v: number) => boolean; flip?: boolean; closed?: boolean } = {},
  ) {
    const nu = us.length, nv = vs.length;
    const pts = vs.map((v) => us.map((u) => fn(u, v)));
    const nor = pts.map((rowPts, j) => rowPts.map((_, i) => {
      const l = o.closed && i === 0 ? nu - 2 : Math.max(0, i - 1), r = o.closed && i === nu - 1 ? 1 : Math.min(nu - 1, i + 1);
      const du = rowPts[r].p.clone().sub(rowPts[l].p);
      const dv = pts[Math.min(nv - 1, j + 1)][i].p.clone().sub(pts[Math.max(0, j - 1)][i].p);
      const n = du.cross(dv);
      if (n.lengthSq() < 1e-14) n.set(0, 1, 0);
      return n.normalize().multiplyScalar(o.flip ? -1 : 1);
    }));
    const put = (j: number, i: number) => {
      const q = pts[j][i];
      this.vertex(mat, q.p, nor[j][i], q.uv[0], q.uv[1], q.c, q.s ?? 1, q.a);
    };
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) {
      if (o.skip?.((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2)) continue;
      const order: Array<[number, number]> = o.flip
        ? [[j, i], [j + 1, i + 1], [j, i + 1], [j, i], [j + 1, i], [j + 1, i + 1]]
        : [[j, i], [j, i + 1], [j + 1, i + 1], [j, i], [j + 1, i + 1], [j + 1, i]];
      for (const [a, b] of order) put(a, b);
    }
  }

  /** Rotationskörper aus Profilpunkten [r, y] um die Y-Achse. */
  lathe(mat: THREE.Material, prof: Array<[number, number]>, seg: number, tint: (a: number, k: number) => THREE.Color, tile = 1) {
    this.grid(mat, range(0, TAU, this.far ? Math.max(4, Math.ceil(seg / 3)) : seg), prof.map((_, i) => i), (a, k) => ({
      p: v3(Math.sin(a) * prof[k][0], prof[k][1], Math.cos(a) * prof[k][0]),
      uv: [(a * Math.max(prof[k][0], 0.1)) / tile, (prof[k][1] + prof[k][0]) / tile], c: tint(a, k),
    }), { closed: true });
  }

  /** Runder, unregelmäßiger Stein bzw. Sack: Superellipsoid mit Rauschen (`sq` 1 = rund, kleiner = kissenförmig). */
  blob(mat: THREE.Material, c: V, sx: number, sy: number, sz: number, tint: THREE.Color, seed: number, sq = 0.7, rough = 0.1, nu = 8, nv = 5) {
    if (this.far) {
      if (Math.max(sx, sy, sz) < 0.05) return;
      nu = 5;
      nv = 2;
    }
    const pw = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), sq);
    this.grid(mat, range(0, TAU, nu), range(-Math.PI / 2, Math.PI / 2, nv), (a, b) => {
      const k = Math.round((a / TAU) * nu) % nu, j = Math.round((b + 2) * 10);
      const pole = Math.abs(b) > 1.5;
      const r = 1 + (hash01(seed * 7.3 + (pole ? 0 : k * 13.1) + j * 3.7) - 0.5) * 2 * rough;
      const cb = Math.cos(b);
      return {
        p: v3(c.x + pw(Math.sin(a) * cb) * sx * r, c.y + pw(Math.sin(b)) * sy * r, c.z + pw(Math.cos(a) * cb) * sz * r),
        uv: [(a / TAU) * 3 * (sx + sz) + seed, b * sy * 1.4], c: tint, s: 0.82 + 0.18 * smoothstep(b, -1.4, 0.4),
      };
    }, { closed: true });
  }

  build(noShadow: THREE.Material[] = []): THREE.Group {
    const g = new THREE.Group();
    for (const [mat, b] of this.bins) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(b.c, b.alpha ? 4 : 3));
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = !noShadow.includes(mat);
      m.receiveShadow = true;
      g.add(m);
    }
    return g;
  }
}

export function range(a: number, b: number, n: number): number[] {
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}
/** Gleichmäßige Stützstellen plus die Kanten der Öffnungen (sehr nahe Nachbarn entfallen). */
export function withEdges(base: number[], edges: number[]): number[] {
  const inside = edges.filter((e) => e > base[0] && e < base[base.length - 1]);
  const near = (x: number) => inside.some((e) => Math.abs(e - x) < (base[1] - base[0]) * 0.3);
  return [...base.filter((x, i) => i === 0 || i === base.length - 1 || !near(x)), ...inside].sort((a, b) => a - b);
}
/** Farbe mit leichter, fester Zufallsschwankung. */
export function shade(hex: number, seed: number, amount = 0.12): THREE.Color {
  return new THREE.Color(hex).multiplyScalar(1 + (hash01(seed) - 0.5) * 2 * amount);
}
export const pick = (tones: number[], seed: number) => shade(tones[Math.floor(hash01(seed) * tones.length)], seed + 5, 0.09);
export const pol = (a: number, r: number, y: number) => v3(Math.sin(a) * r, y, Math.cos(a) * r);
export function frame(pos: V, ry = 0, rx = 0, rz = 0): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(pos);
}
/** Weiches Rauschen für großflächige Farbschwankung (Regenspuren, Moos). */
export function soft(x: number, y: number, seed: number): number {
  return tileNoise(x / 64, y / 64, 64, 64, seed);
}

// ── Öffnungen ───────────────────────────────────────

/** Bogen aus einzelnen Ziegeln mit hellem Schluss- und Kämpferstein; Ursprung = Mitte der Bogenlinie. */
export function brickArch(b: PartBin, m: PartMaterials, r: number, thick: number, depth: number, seed: number) {
  const n = Math.max(9, Math.round((Math.PI * (r + thick / 2)) / 0.115) | 1);
  const mortar = new THREE.Color(MORTAR);
  const wedge = (a0: number, a1: number, r0: number, r1: number, z1: number, c: THREE.Color) => {
    const at = (a: number, rr: number, z: number) => v3(-Math.cos(a) * rr, Math.sin(a) * rr, z);
    const f = [at(a0, r0, z1), at(a1, r0, z1), at(a1, r1, z1), at(a0, r1, z1)];
    const k = [at(a0, r0, -depth), at(a1, r0, -depth), at(a1, r1, -depth), at(a0, r1, -depth)];
    b.quad(m.stone, f[0], f[1], f[2], f[3], c, 0.8, [a0, r0]);
    b.quad(m.stone, k[0], k[1], f[1], f[0], c, 0.8, [a0, 0], [0.55, 0.9]);
    b.quad(m.stone, f[3], f[2], k[2], k[3], c, 0.8, [a0, 0]);
    b.quad(m.stone, k[0], f[0], f[3], k[3], c, 0.8, [0, 0], [0.8, 0.8]);
    b.quad(m.stone, f[1], k[1], k[2], f[2], c, 0.8, [0, 0], [0.8, 0.8]);
  };
  for (let i = 0; i < 12; i++) wedge((i / 12) * Math.PI, ((i + 1) / 12) * Math.PI, r + 0.006, r + thick - 0.012, 0.012, mortar);
  for (let i = 0; i < n; i++) {
    const key = i === (n - 1) / 2, a0 = (i / n) * Math.PI, a1 = ((i + 1) / n) * Math.PI, g = 0.006 / r;
    wedge(a0 + g - (key ? 0.03 : 0), a1 - g + (key ? 0.03 : 0), r, r + thick + (key ? 0.05 : 0), key ? 0.075 : 0.034 + hash01(seed + i) * 0.01, key ? shade(SANDSTONE, seed, 0.05) : pick(BRICK_TONES, seed + i * 3));
  }
  for (const s of [-1, 1]) b.block(m.stone, s * (r + thick / 2), -0.055, -depth / 2 + 0.03, thick + 0.03, 0.12, depth + 0.08, shade(SANDSTONE, seed + s, 0.06), 'y', 0.05);
}

/** Bogenförmiges Brett- bzw. Glasfeld zwischen x0 und x1 (Bogenmitte bei `spring`). */
export function archTop(x: number, r: number, spring: number) {
  return spring + Math.sqrt(Math.max(0, r * r - x * x));
}
export function plankLeaf(b: PartBin, m: PartMaterials, x0: number, x1: number, r: number, spring: number, n: number, z: number, color: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const a = lerp(x0, x1, i / n) + 0.006, c = lerp(x0, x1, (i + 1) / n) - 0.006;
    const ha = archTop(a, r, spring), hc = archTop(c, r, spring), col = shade(color, seed + i, 0.12), t = 0.05;
    const q = (za: number, y: number, x: number) => v3(x, y, za);
    b.quad(m.wood, q(z + t, 0.02, a), q(z + t, 0.02, c), q(z + t, hc, c), q(z + t, ha, a), col, 0.9, [hash01(seed + i), 0], [0.82, 1]);
    b.quad(m.wood, q(z, 0.02, c), q(z, 0.02, a), q(z, ha, a), q(z, hc, c), col, 0.9, [hash01(seed + i + 9), 0]);
    b.quad(m.wood, q(z, 0.02, a), q(z + t, 0.02, a), q(z + t, ha, a), q(z, ha, a), col, 0.9);
    b.quad(m.wood, q(z + t, 0.02, c), q(z, 0.02, c), q(z, hc, c), q(z + t, hc, c), col, 0.9);
    b.quad(m.wood, q(z + t, ha, a), q(z + t, hc, c), q(z, hc, c), q(z, ha, a), col, 0.9);
  }
}
export function hinge(b: PartBin, m: PartMaterials, x: number, y: number, z: number, len: number) {
  const iron = new THREE.Color(0xb8b0a6);
  b.beam(m.iron, v3(x, y, z), v3(x + len, y, z), 0.022, 0.055, iron, { h1: 0.03, bevel: 0 });
  for (let i = 0; i < 3; i++) b.block(m.iron, x + len * (0.2 + i * 0.3), y, z + 0.014, 0.024, 0.024, 0.014, iron, 'y', 0.2);
}

/** Öffnung für die Ferne: flache Felder für Bogen, Rahmen und Glas bzw. Türblatt, ohne Loch in der Wand. */
export function farOpening(b: PartBin, m: PartMaterials, o: Opening, seed: number) {
  const r = o.w / 2, spring = o.h - r, n = v3(0, 0, 1), white = new THREE.Color(WHITE), full = new THREE.Color(0xffffff);
  const arched = (mat: THREE.Material, rr: number, z: number, c: THREE.Color) => {
    b.quad(mat, v3(-rr, 0, z), v3(rr, 0, z), v3(rr, spring, z), v3(-rr, spring, z), c);
    for (let k = 0; k < 6; k++) {
      const at = (i: number) => v3(-Math.cos((i / 6) * Math.PI) * rr, spring + Math.sin((i / 6) * Math.PI) * rr, z);
      for (const p of [v3(0, spring, z), at(k + 1), at(k)]) b.vertex(mat, p, n, p.x, p.y, c);
    }
  };
  const ring = r + (o.kind === 'gate' ? 0.3 : 0.22), arch = shade(BRICK_TONES[1], seed, 0.05);
  for (let k = 0; k < 6; k++) {
    const at = (i: number, rr: number) => v3(-Math.cos((i / 6) * Math.PI) * rr, spring + Math.sin((i / 6) * Math.PI) * rr, 0.035);
    b.quad(m.stone, at(k, r), at(k + 1, r), at(k + 1, ring), at(k, ring), arch);
  }
  b.block(m.stone, 0, spring + (r + ring) / 2, 0.03, 0.13, ring - r + 0.05, 0.1, shade(SANDSTONE, seed));
  for (const s of [-1, 1]) b.block(m.stone, s * (r + ring) / 2, spring - 0.055, 0, ring - r + 0.03, 0.12, 0.12, shade(SANDSTONE, seed));
  arched(m.wood, r, 0.03, white);
  if (o.kind === 'window') {
    b.block(m.stone, 0, -0.045, 0.05, o.w + 0.26, 0.1, 0.16, shade(SANDSTONE, seed), 'x');
    arched(m.glass, r - 0.06, 0.04, full);
    for (const x of [-r / 2, 0, r / 2]) b.block(m.wood, x, spring / 2 + 0.05, 0.05, 0.045, spring + 0.1, 0.01, white);
    for (let k = 1; k < 4; k++) b.block(m.wood, 0, (k / 3) * spring, 0.05, o.w - 0.1, 0.045, 0.01, white, 'x');
    return;
  }
  arched(m.wood, r - 0.075, 0.04, shade(GREEN, seed, 0.05));
  if (o.kind === 'gate') {
    b.quad(m.wood, v3(-r + 0.08, 0.02, 0.05), v3(0, 0.02, 0.05), v3(0, spring + r - 0.09, 0.05), v3(-r + 0.08, spring + 0.1, 0.05), new THREE.Color(0x2a221a));
    b.within(frame(v3(-r + 0.04, 0, 0.06), -1.95), () => b.block(m.wood, r / 2, (spring + 0.2) / 2, 0, r, spring + 0.2, 0.05, shade(GREEN, seed, 0.05)));
  }
}

/** Fenster, Tür oder Tor in der Öffnung; lokaler Ursprung = Mitte der Unterkante auf der Wandfläche, +Z nach außen. */
export function opening(b: PartBin, m: PartMaterials, o: Opening, seed: number) {
  const r = o.w / 2, spring = o.h - r, depth = 0.34;
  const white = shade(WHITE, seed, 0.03), full = new THREE.Color(0xffffff);
  if (b.far) {
    farOpening(b, m, o, seed);
    return;
  }
  b.within(frame(v3(0, spring, 0)), () => brickArch(b, m, r, o.kind === 'gate' ? 0.3 : 0.22, depth, seed));
  for (const s of [-1, 1]) {
    const f = v3(s * r, 0, 0.012), k = v3(s * r, 0, -depth), up = v3(0, spring - 0.1, 0);
    const [p, q] = s < 0 ? [f, k] : [k, f];
    b.quad(m.brick, p, q, q.clone().add(up), p.clone().add(up), full, BRICK_TILE, [seed * 0.13, 0], [0.72, 0.8]);
  }
  // Sohlbank bzw. Schwelle aus Sandstein
  if (o.kind === 'window') {
    b.block(m.stone, 0, -0.045, -depth / 2 + 0.07, o.w + 0.26, 0.1, depth + 0.16, shade(SANDSTONE, seed, 0.06), 'x', 0.1);
  } else {
    b.block(m.wood, 0, 0.0, -depth / 2 + 0.02, o.w, 0.06, depth + 0.06, shade(OAK_DARK, seed), 'x', 0.05);
  }
  // Rahmen (weiß gestrichen)
  const fz = o.kind === 'gate' ? -0.12 : -0.13, fw = o.kind === 'window' ? 0.05 : 0.075;
  for (const s of [-1, 1]) b.block(m.wood, s * (r - fw / 2), spring / 2, fz, fw, spring, 0.1, white);
  const segs = 10, rim = (k: number, rr: number) => v3(-Math.cos((k / segs) * Math.PI) * rr, spring + Math.sin((k / segs) * Math.PI) * rr, fz);
  for (let k = 0; k < segs; k++) b.beam(m.wood, rim(k - 0.04, r - fw / 2), rim(k + 1.04, r - fw / 2), 0.1, fw, white, { up: v3(0, 0, 1).cross(rim(k + 1, 1).sub(rim(k, 1))).normalize(), ends: false, bevel: 0 });
  if (o.kind === 'window') {
    const zg = fz - 0.03;
    // Glas mit leicht unterschiedlichen Tönen je Scheibe
    const glassC = new THREE.Color(0xffffff), n = v3(0, 0, 1);
    b.quad(m.glass, v3(-r, 0, zg), v3(r, 0, zg), v3(r, spring, zg), v3(-r, spring, zg), glassC);
    for (let k = 0; k < segs; k++) for (const q of [v3(0, spring, zg), rim(k + 1, r).setZ(zg), rim(k, r).setZ(zg)]) b.vertex(m.glass, q, n, 0, 0, glassC);
    const bar = (p: V, q: V, t = 0.028) => b.beam(m.wood, p.setZ(fz + 0.005), q.setZ(fz + 0.005), 0.05, t, white, { up: v3(0, 0, 1), bevel: 0, ends: false });
    b.block(m.wood, 0, spring, fz + 0.01, o.w - fw, 0.055, 0.09, white, 'x', 0.05);
    bar(v3(0, 0, 0), v3(0, spring, 0), 0.036);
    for (const s of [-1, 1]) bar(v3(s * r * 0.5, 0, 0), v3(s * r * 0.5, spring, 0));
    const rows = Math.max(2, Math.round(spring / 0.24));
    for (let k = 1; k < rows; k++) bar(v3(-r + fw, (k / rows) * spring, 0), v3(r - fw, (k / rows) * spring, 0));
    for (const a of [Math.PI * 0.3, Math.PI * 0.5, Math.PI * 0.7]) bar(v3(0, spring, 0), v3(-Math.cos(a) * r, spring + Math.sin(a) * r, 0));
    b.block(m.wood, 0, 0.03, fz + 0.015, o.w - fw, 0.06, 0.1, white, 'x', 0.05);
    return;
  }
  const inner = r - fw;
  if (o.kind === 'door') {
    plankLeaf(b, m, -inner, inner, inner, spring, 5, fz - 0.03, GREEN, seed);
    for (const y of [0.35, spring - 0.05]) hinge(b, m, -inner, y, fz + 0.03, inner * 1.5);
    b.blob(m.iron, v3(inner * 0.7, 0.85, fz + 0.06), 0.03, 0.03, 0.03, new THREE.Color(0xd8b060), seed, 1, 0, 6, 4);
    return;
  }
  // Tor: rechter Flügel zu, linker steht offen und zeigt den Mahlraum
  const leaf = (x0: number, x1: number, z: number) => {
    plankLeaf(b, m, x0, x1, inner, spring, 4, z, GREEN, seed + x0 * 10);
    const outer = Math.abs(x0) > Math.abs(x1) ? x0 : x1, dir = -Math.sign(outer);
    for (const y of [0.32, 1.35]) {
      hinge(b, m, outer, y, z + 0.06, dir * inner * 0.84);
      b.beam(m.wood, v3(x0 + 0.03, y, z - 0.02), v3(x1 - 0.03, y, z - 0.02), 0.03, 0.12, shade(GREEN, seed + y, 0.1), { bevel: 0 });
    }
  };
  leaf(0, inner, fz - 0.03);
  b.within(frame(v3(-inner, 0, fz + 0.02), -1.95).multiply(frame(v3(inner, 0, 0))), () => leaf(-inner, 0, -0.02));
  b.blob(m.iron, v3(0.08, 1.0, fz + 0.05), 0.035, 0.035, 0.03, new THREE.Color(0xd8b060), seed, 1, 0, 6, 4);
  // Mahlraum: Dielen, verputzte Wände, Treppe, Mehlsäcke
  const X = 1.0, Y = 2.5, Z0 = -depth + 0.02, Z1 = -2.0, wall = new THREE.Color(0xcdb890), back = new THREE.Color(0xa8906a);
  b.quad(m.wood, v3(-X, 0.01, Z0), v3(X, 0.01, Z0), v3(X, 0.01, Z1), v3(-X, 0.01, Z1), shade(OAK_LIGHT, 3), 0.9, [0, 0], [0.8, 0.45]);
  b.quad(m.stone, v3(-X, 0, Z1), v3(X, 0, Z1), v3(X, Y, Z1), v3(-X, Y, Z1), back, 1, [0, 0], [0.55, 0.3]);
  b.quad(m.stone, v3(-X, 0, Z0), v3(-X, 0, Z1), v3(-X, Y, Z1), v3(-X, Y, Z0), wall, 1, [0, 0], [0.6, 0.3]);
  b.quad(m.stone, v3(X, 0, Z1), v3(X, 0, Z0), v3(X, Y, Z0), v3(X, Y, Z1), wall, 1, [0, 0], [0.6, 0.3]);
  b.quad(m.wood, v3(-X, Y, Z1), v3(X, Y, Z1), v3(X, Y, Z0), v3(-X, Y, Z0), shade(OAK_DARK, 3), 1, [0, 0], [0.25, 0.4]);
  for (const s of [-1, 1]) b.beam(m.wood, v3(-0.35 + s * 0.3, 0, -1.0), v3(-0.35 + s * 0.3, Y, -1.8), 0.05, 0.14, shade(OAK, 5 + s).multiplyScalar(0.7));
  for (let i = 1; i < 9; i++) b.block(m.wood, -0.35, i * 0.27, -1.0 - i * 0.087, 0.6, 0.035, 0.16, shade(OAK_LIGHT, i).multiplyScalar(0.7), 'x', 0);
  sack(b, m, v3(-0.12, 0, -0.68), 0.5, 71);
  sack(b, m, v3(0.3, 0, -0.95), 0.56, 72);
}

// ── Kleinteile ──────────────────────────────────────

export function sack(b: PartBin, m: PartMaterials, at: V, h: number, seed: number, lying = false) {
  const c = shade(0xe2cfa4, seed, 0.08), w = h * 0.36;
  if (b.far) {
    b.blob(m.stone, at.clone().add(v3(0, h * 0.45, 0)), w, h * 0.45, w, c, seed, 0.8, 0);
    return;
  }
  b.within(frame(at, hash01(seed) * 6, 0, lying ? Math.PI / 2 : (hash01(seed + 1) - 0.5) * 0.2), () => {
    const y0 = lying ? -h / 2 : 0, x0 = lying ? w * 0.72 : 0;
    // Bauch, eingeschnürter Hals und offene Krause als ein Rotationskörper
    const prof: Array<[number, number]> = [[0.02, 0], [0.86, 0.02], [1.02, 0.14], [1.0, 0.36], [0.94, 0.58], [0.72, 0.74], [0.27, 0.82], [0.24, 0.845], [0.42, 0.92], [0.5, 1.0], [0.16, 0.93]];
    b.grid(m.stone, range(0, TAU, 12), prof.map((_, i) => i), (a, k) => {
      const [pr, py] = prof[k];
      const fold = 1 + Math.sin(a * 6 + seed) * (k > 5 ? 0.12 : 0.03) + (soft(a * 2 + seed, k, 61) - 0.5) * 0.12 * (a > 0.1 && a < 6.1 ? 1 : 0);
      const rr = pr * w * fold;
      return { p: v3(x0 + Math.sin(a) * rr * (lying ? 0.8 : 1), y0 + py * h, Math.cos(a) * rr * 0.86), uv: [a * 0.4, py * h * 2], c, s: k === 6 || k === 7 ? 0.62 : k === 0 ? 0.6 : 0.86 + 0.14 * Math.min(1, py * 3) };
    }, { closed: true });
    b.lathe(m.wood, [[w * 0.31, y0 + h * 0.815], [w * 0.36, y0 + h * 0.832], [w * 0.31, y0 + h * 0.85]].map(([r, y]) => [r, y]) as Array<[number, number]>, 8, () => new THREE.Color(OAK_DARK));
  });
}

export function barrel(b: PartBin, m: PartMaterials, at: V, h: number, seed: number) {
  const R = h * 0.33;
  b.within(frame(at, seed), () => {
    const bulge = (t: number) => R * (0.84 + 0.18 * Math.sin(t * Math.PI));
    const n = b.far ? 7 : 14;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU + 0.012, a1 = ((i + 1) / n) * TAU - 0.012, c = shade(OAK, seed + i, 0.14);
      b.grid(m.wood, [a0, a1], range(0, 1, b.far ? 2 : 5), (a, t) => ({ p: pol(a, bulge(t), t * h), uv: [i * 0.13 + (a - a0) * R, t * h], c, s: 0.7 + 0.3 * Math.min(1, t * 3) }));
    }
    b.lathe(m.wood, [[0.86 * R, h], [0.78 * R, h], [0.78 * R, h - 0.05], [0.01, h - 0.05]], n, () => shade(OAK_LIGHT, seed));
    for (const t of [0.08, 0.27, 0.73, 0.92]) b.lathe(m.iron, [[bulge(t - 0.03) + 0.004, (t - 0.03) * h], [bulge(t - 0.03) + 0.014, (t - 0.028) * h], [bulge(t + 0.03) + 0.014, (t + 0.028) * h], [bulge(t + 0.03) + 0.004, (t + 0.03) * h]], n, () => new THREE.Color(0xa8a098));
  });
}

/** Mühlstein mit Auge, Eisenreif und Mahlfurchen; liegt flach, Oberseite bei y = dicke. */
export function millstone(b: PartBin, m: PartMaterials, local: THREE.Matrix4, R: number, seed: number) {
  b.within(local, () => {
    const t = 0.17, c = shade(0xc9c2b4, seed, 0.05);
    b.lathe(m.stone, [[R * 0.19, 0], [R - 0.02, 0], [R, 0.025], [R, t - 0.025], [R - 0.02, t], [R * 0.19, t], [R * 0.19, 0]], 32, () => c);
    if (b.far) return;
    const dark = c.clone().multiplyScalar(0.55);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      for (let k = 0; k < 3; k++) {
        const p = pol(a + k * 0.17, R * (0.26 + k * 0.2), t + 0.003), q = pol(a + 0.34 + k * 0.05, R * 0.955, t + 0.003);
        b.beam(m.stone, p, q, 0.022, 0.006, dark, { bevel: 0, ends: false });
      }
    }
    b.lathe(m.iron, [[R + 0.002, 0.05], [R + 0.014, 0.055], [R + 0.014, 0.115], [R + 0.002, 0.12]], 32, () => new THREE.Color(2.2, 2.0, 1.8));
  });
}

/** Speichenrad in der XY-Ebene. */
export function wheel(b: PartBin, m: PartMaterials, at: V, R: number, spokes: number, ry: number, wood = OAK) {
  b.within(frame(at, ry), () => {
    const n = b.far ? 9 : 18, p = (k: number, r: number) => v3(Math.cos((k / n) * TAU) * r, Math.sin((k / n) * TAU) * r, 0);
    for (let k = 0; k < n; k++) {
      const out = p(k + 0.5, 1);
      b.beam(m.wood, p(k - 0.03, R - 0.045), p(k + 1.03, R - 0.045), 0.075, 0.085, shade(wood, k, 0.08), { up: out, ends: false });
      b.beam(m.iron, p(k, R), p(k + 1, R), 0.08, 0.014, new THREE.Color(0xb8aea2), { up: out, ends: false, bevel: 0 });
    }
    for (let k = 0; k < spokes; k++) {
      const a = (k / spokes) * TAU, d = v3(Math.cos(a), Math.sin(a), 0);
      b.beam(m.wood, d.clone().multiplyScalar(0.05), d.clone().multiplyScalar(R - 0.07), 0.05, 0.042, shade(wood, k + 40, 0.1), { up: v3(0, 0, 1) });
    }
    b.beam(m.wood, v3(0, 0, -0.1), v3(0, 0, 0.1), 0.16, 0.16, shade(OAK_DARK, 3), { bevel: 0.29 });
    b.beam(m.iron, v3(0, 0, -0.13), v3(0, 0, 0.13), 0.06, 0.06, new THREE.Color(0xa09890), { bevel: 0.29 });
  });
}

export function handcart(b: PartBin, m: PartMaterials, at: V, ry: number) {
  b.within(frame(at, ry), () => {
    b.within(frame(v3(0, 0.5, 0), 0, 0.1), () => {
      for (let i = 0; i < 6; i++) b.block(m.wood, -0.4 + i * 0.16, 0, 0, 0.15, 0.035, 1.6, shade(OAK_LIGHT, 200 + i, 0.14), 'z', 0.05);
      for (const s of [-1, 1]) {
        b.beam(m.wood, v3(s * 0.44, -0.05, -0.85), v3(s * 0.36, 0.02, 1.75), 0.07, 0.08, shade(OAK, 210 + s));
        for (let k = 0; k < 2; k++) b.block(m.wood, s * 0.5, 0.12 + k * 0.15, 0, 0.03, 0.12, 1.6, shade(OAK, 215 + s + k * 3, 0.14), 'z', 0.05);
        for (const z of [-0.7, 0, 0.7]) b.block(m.wood, s * 0.535, 0.14, z, 0.045, 0.4, 0.06, shade(OAK_DARK, 220 + z));
      }
      for (let k = 0; k < 2; k++) b.block(m.wood, 0, 0.12 + k * 0.15, -0.8, 0.98, 0.12, 0.03, shade(OAK, 230 + k, 0.14), 'x', 0.05);
      b.block(m.wood, 0, 0.02, 1.7, 0.8, 0.045, 0.045, shade(OAK_LIGHT, 1), 'x', 0.25);
      sack(b, m, v3(-0.22, 0.02, -0.5), 0.62, 81);
      sack(b, m, v3(0.2, 0.02, -0.48), 0.58, 82);
      sack(b, m, v3(-0.2, 0.02, -0.02), 0.56, 83);
      sack(b, m, v3(0.24, 0.02, 0.02), 0.62, 84);
      sack(b, m, v3(0.0, 0.19, 0.5), 0.6, 85, true);
    });
    b.beam(m.wood, v3(-0.66, 0.4, -0.1), v3(0.66, 0.4, -0.1), 0.07, 0.07, shade(OAK_DARK, 9));
    for (const s of [-1, 1]) {
      wheel(b, m, v3(s * 0.66, 0.41, -0.1), 0.41, 8, Math.PI / 2, RED);
      b.beam(m.wood, v3(s * 0.38, 0.4, 0.75), v3(s * 0.38, 0.0, 0.8), 0.05, 0.05, shade(OAK, 12));
    }
  });
}

export function tuft(b: PartBin, m: PartMaterials, x: number, z: number, size: number, seed: number, flower?: number) {
  const n = b.far ? 3 : 7, up = v3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const a = hash01(seed + i) * TAU, h = size * (0.6 + hash01(seed + i + 20) * 0.6), lean = h * (0.25 + hash01(seed + i + 40) * 0.4);
    const d = v3(Math.sin(a), 0, Math.cos(a)), s = v3(d.z, 0, -d.x).multiplyScalar(size * 0.075);
    const p = v3(x, 0, z).addScaledVector(d, size * 0.12), mid = p.clone().addScaledVector(d, lean * 0.35).setY(h * 0.6), top = p.clone().addScaledVector(d, lean).setY(h);
    const c = shade(hash01(seed + i + 60) > 0.6 ? 0x9cb04a : 0x6d9a3a, seed + i, 0.15), n2 = up.clone().addScaledVector(d, 0.35).normalize();
    const put = (q: V, k: number) => b.vertex(m.plant, q, n2, 0, 0, c, k);
    const l = p.clone().sub(s), r = p.clone().add(s), ml = mid.clone().addScaledVector(s, -0.7), mr = mid.clone().addScaledVector(s, 0.7);
    put(l, 0.55); put(r, 0.55); put(mr, 0.9); put(l, 0.55); put(mr, 0.9); put(ml, 0.9); put(ml, 0.9); put(mr, 0.9); put(top, 1.1);
    if (flower !== undefined && i < 4 && !b.far) {
      const fc = shade(flower, seed + i, 0.1), rr = size * 0.13;
      for (let k = 0; k < 5; k++) {
        const e = (t: number) => top.clone().add(v3(Math.sin((t / 5) * TAU) * rr, 0.012, Math.cos((t / 5) * TAU) * rr));
        b.vertex(m.plant, top, up, 0, 0, new THREE.Color(GOLD));
        b.vertex(m.plant, e(k + 0.1), up, 0, 0, fc); b.vertex(m.plant, e(k + 0.9), up, 0, 0, fc);
      }
    }
  }
}

