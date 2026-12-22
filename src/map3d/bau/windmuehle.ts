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

type V = THREE.Vector3;
const v3 = (x: number, y: number, z: number): V => new THREE.Vector3(x, y, z);
const { lerp, clamp, smoothstep } = THREE.MathUtils;
const TAU = Math.PI * 2;

// ── Farben ──────────────────────────────────────────
const OAK = 0xb58a5c;
const OAK_LIGHT = 0xcfa878;
const OAK_DARK = 0x8a6340;
const WHITE = 0xf2ead8;
const GREEN = 0x538f5c;
const RED = 0xb93a2a;
const GOLD = 0xe8b545;
const SANDSTONE = 0xe6d3ae;
const MORTAR = 0xd9c8a8;
const BRICK_TONES = [0xc4704e, 0xb8624a, 0xce8260, 0xaa5844, 0xd29474];
const TILE_TONES = [0xcf6a3c, 0xc25a33, 0xdb7e4a, 0xb4502f, 0xd8885a];

// ── Prozedurale Texturen ────────────────────────────

function lattice(x: number, y: number, seed: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 2147483629)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Kachelbares Wertrauschen: `px`/`py` Zellen je Kachel, u/v in 0..1. */
function tileNoise(u: number, v: number, px: number, py: number, seed: number): number {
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

interface Texel { r: number; g: number; b: number; h: number; rough: number }
interface TexSet { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture }

function bakeTextures(size: number, relief: number, fn: (u: number, v: number, out: Texel) => void): TexSet | null {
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
const BRICK_TILE = 2.1;
const BRICK_ROWS = 24;

function brickTextures() {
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
function woodTextures() {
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
function stoneTextures() {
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
function clothTextures() {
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

interface MillMaterials {
  brick: THREE.Material;
  wood: THREE.Material;
  stone: THREE.Material;
  cloth: THREE.Material;
  soil: THREE.Material;
  plant: THREE.Material;
  iron: THREE.Material;
  glass: THREE.Material;
}
const materialCache = new WeakMap<BauKit, MillMaterials>();

function millMaterials(kit: BauKit): MillMaterials {
  const hit = materialCache.get(kit);
  if (hit) return hit;
  const std = (tex: TexSet | null, normal: number, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({
      ...(tex ?? {}), normalScale: new THREE.Vector2(normal, normal),
      vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.7, ...o,
    });
  const stone = stoneTextures();
  const mats: MillMaterials = {
    brick: std(brickTextures(), 1.0),
    wood: std(woodTextures(), 0.8),
    stone: std(stone, 0.8),
    cloth: std(clothTextures(), 0.5, { side: THREE.DoubleSide }),
    soil: std(stone, 1.3, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    plant: new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, metalness: 0, envMapIntensity: 0.5 }),
    iron: kit.mats.iron,
    glass: kit.mats.glassWarm,
  };
  materialCache.set(kit, mats);
  return mats;
}

// ── Teile-Sammler ───────────────────────────────────

/** Sammelt Flächen je Material direkt in Puffern (statt hunderter kleiner Meshes). */
class PartBin {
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

function range(a: number, b: number, n: number): number[] {
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}
/** Gleichmäßige Stützstellen plus die Kanten der Öffnungen (sehr nahe Nachbarn entfallen). */
function withEdges(base: number[], edges: number[]): number[] {
  const inside = edges.filter((e) => e > base[0] && e < base[base.length - 1]);
  const near = (x: number) => inside.some((e) => Math.abs(e - x) < (base[1] - base[0]) * 0.3);
  return [...base.filter((x, i) => i === 0 || i === base.length - 1 || !near(x)), ...inside].sort((a, b) => a - b);
}
/** Farbe mit leichter, fester Zufallsschwankung. */
function shade(hex: number, seed: number, amount = 0.12): THREE.Color {
  return new THREE.Color(hex).multiplyScalar(1 + (hash01(seed) - 0.5) * 2 * amount);
}
const pick = (tones: number[], seed: number) => shade(tones[Math.floor(hash01(seed) * tones.length)], seed + 5, 0.09);
const pol = (a: number, r: number, y: number) => v3(Math.sin(a) * r, y, Math.cos(a) * r);
function frame(pos: V, ry = 0, rx = 0, rz = 0): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(pos);
}
/** Weiches Rauschen für großflächige Farbschwankung (Regenspuren, Moos). */
function soft(x: number, y: number, seed: number): number {
  return tileNoise(x / 64, y / 64, 64, 64, seed);
}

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

interface Opening { a: number; y: number; w: number; h: number; kind: 'window' | 'gate' | 'door' }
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

// ── Öffnungen ───────────────────────────────────────

/** Bogen aus einzelnen Ziegeln mit hellem Schluss- und Kämpferstein; Ursprung = Mitte der Bogenlinie. */
function brickArch(b: PartBin, m: MillMaterials, r: number, thick: number, depth: number, seed: number) {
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
function archTop(x: number, r: number, spring: number) {
  return spring + Math.sqrt(Math.max(0, r * r - x * x));
}
function plankLeaf(b: PartBin, m: MillMaterials, x0: number, x1: number, r: number, spring: number, n: number, z: number, color: number, seed: number) {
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
function hinge(b: PartBin, m: MillMaterials, x: number, y: number, z: number, len: number) {
  const iron = new THREE.Color(0xb8b0a6);
  b.beam(m.iron, v3(x, y, z), v3(x + len, y, z), 0.022, 0.055, iron, { h1: 0.03, bevel: 0 });
  for (let i = 0; i < 3; i++) b.block(m.iron, x + len * (0.2 + i * 0.3), y, z + 0.014, 0.024, 0.024, 0.014, iron, 'y', 0.2);
}

/** Öffnung für die Ferne: flache Felder für Bogen, Rahmen und Glas bzw. Türblatt, ohne Loch in der Wand. */
function farOpening(b: PartBin, m: MillMaterials, o: Opening, seed: number) {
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
function opening(b: PartBin, m: MillMaterials, o: Opening, seed: number) {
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

function sack(b: PartBin, m: MillMaterials, at: V, h: number, seed: number, lying = false) {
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

function barrel(b: PartBin, m: MillMaterials, at: V, h: number, seed: number) {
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
function millstone(b: PartBin, m: MillMaterials, local: THREE.Matrix4, R: number, seed: number) {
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
function wheel(b: PartBin, m: MillMaterials, at: V, R: number, spokes: number, ry: number, wood = OAK) {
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

function handcart(b: PartBin, m: MillMaterials, at: V, ry: number) {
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

function tuft(b: PartBin, m: MillMaterials, x: number, z: number, size: number, seed: number, flower?: number) {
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

// ── Turm ────────────────────────────────────────────

function buildTower(b: PartBin, m: MillMaterials) {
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

function buildGallery(b: PartBin, m: MillMaterials) {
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

function buildCap(b: PartBin, m: MillMaterials) {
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

function buildSail(b: PartBin, m: MillMaterials, reefed: boolean, seed: number) {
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

function buildSails(m: MillMaterials, far: boolean): THREE.Group {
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
function brickWall(b: PartBin, m: MillMaterials, w: number, h: number, holes: Array<Opening & { x: number }>, uvX: number, seed: number) {
  const xs = withEdges(range(-w / 2, w / 2, Math.max(2, Math.round(w / 0.45))), b.far ? [] : holes.flatMap((o) => [o.x - o.w / 2, o.x + o.w / 2]));
  const ys = withEdges(range(0, h, b.far ? 3 : 5), b.far ? [] : holes.flatMap((o) => [o.y, o.y + o.h]));
  b.grid(m.brick, xs, ys, (x, y) => ({
    p: v3(x, y, 0), uv: [(x + uvX) / BRICK_TILE, y / BRICK_TILE], c: new THREE.Color(0xffffff),
    s: (0.86 + 0.26 * soft(x * 1.4 + seed * 9 + 20, y * 1.5, 73)) * (0.78 + 0.22 * smoothstep(y, 0, 0.7)) * (1 - 0.22 * smoothstep(y, h - 0.4, h)),
  }), { skip: (x, y) => !b.far && holes.some((o) => Math.abs(x - o.x) < o.w / 2 && y > o.y && y < o.y + o.h) });
  holes.forEach((o, i) => b.within(frame(v3(o.x, o.y, 0)), () => opening(b, m, o, seed * 50 + i * 13)));
}

function buildAnnex(b: PartBin, m: MillMaterials) {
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

function buildYard(b: PartBin, m: MillMaterials) {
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
  const m = millMaterials(kit), b = new PartBin(far);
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
