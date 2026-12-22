// Manaquelle (Epoche 10, r_mana / manaspring): Aus einem Fels aus Basaltsäulen fällt leuchtendes Mana über zwei Stufen
// in ein behauenes Becken mit Goldbändern und Runen; darüber schwebt ein großer Kristall in zwei Goldringen.
// Alte goldene Runensteine fassen den Platz ein, vorn (+Z) fließt ein Bach in Richtung Stadt ab.
// - Säulen, Beckensteine, Platten und Farnwedel sind einzelne, weich gerundete Teile (First-Person-tauglich)
// - Das Licht von Wasser und Kristallen ist je Eckpunkt eingebacken (`aGlow`), keine zusätzlichen Lichtquellen
// - Nebel, Lichtteilchen, Wasser und Pulsieren sind Shader aus `mystik.ts`, nichts davon ist fest modelliert
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { hash01, type BauKit } from './kit';
import {
  createMystikUniforms, crystalMaterial, glowMesh, manaLit, manaWaterMaterial, MANA_CYAN, MANA_VIOLET, mistMesh, setMystikDaylight,
  type GlowMote, type MistPuff, type MystikUniforms,
} from './mystik';

type V = THREE.Vector3;
type X4 = [number, number, number, number];
const v3 = (x: number, y: number, z: number): V => new THREE.Vector3(x, y, z);
const { lerp, clamp, smoothstep } = THREE.MathUtils;
const TAU = Math.PI * 2;
const pol = (a: number, r: number, y: number) => v3(Math.sin(a) * r, y, Math.cos(a) * r);
const range = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const rnd = (seed: number, a = 0, b = 1) => a + hash01(seed) * (b - a);
const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
function frame(pos: V, ry = 0, rx = 0, rz = 0): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(pos);
}
function shade(hex: number, seed: number, amount = 0.1): THREE.Color {
  return new THREE.Color(hex).multiplyScalar(1 + (hash01(seed) - 0.5) * 2 * amount);
}

// ── Farben ──────────────────────────────────────────
const BASALT = [0x8088a0, 0x747c94, 0x8c93a8, 0x7a7f9a, 0x878ca0];
const CARVED = [0x9aa1b6, 0x8f96ac, 0xa4aabd, 0x979cb4];
const GOLD = 0xffc550;
const RUNESTONE = [0xe2c890, 0xd8bb80, 0xead4a2];
const MOSS = 0x7fb052;
const CYAN = new THREE.Color(MANA_CYAN), VIOLET = new THREE.Color(MANA_VIOLET);
const hueColor = (h: number) => CYAN.clone().lerp(VIOLET, clamp(h, 0, 1));

// ── Rauschen und Texturen ───────────────────────────
function lattice(x: number, y: number, z: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Wertrauschen im Raum; mit `per` in x/y kachelbar. */
function noise(x: number, y: number, z = 0, per = 0): number {
  const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z);
  const s = (f: number) => f * f * (3 - 2 * f), fx = s(x - x0), fy = s(y - y0), fz = s(z - z0);
  const m = (i: number) => (per ? ((i % per) + per) % per : i);
  const at = (i: number, j: number, k: number) => lattice(m(x0 + i), m(y0 + j), z0 + k);
  const lay = (k: number) => lerp(lerp(at(0, 0, k), at(1, 0, k), fx), lerp(at(0, 1, k), at(1, 1, k), fx), fy);
  return fz === 0 ? lay(0) : lerp(lay(0), lay(1), fz);
}

/** Helle, neutrale Steinoberfläche: Körnung, kleine Poren, feine Adern. Farbe kommt aus den Eckpunkten. */
function stoneTextures(size = 1024) {
  if (typeof document === 'undefined') return {};
  const cv = [0, 1, 2].map(() => Object.assign(document.createElement('canvas'), { width: size, height: size }));
  const cx = cv.map((c) => c.getContext('2d')!), img = cx.map((c) => c.createImageData(size, size));
  const H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, k = y * size + x, i = k * 4;
    const big = noise(u * 5, v * 5, 1, 5), mid = noise(u * 19, v * 19, 2, 19), fine = noise(u * 90, v * 90, 3, 90), grain = noise(u * 300, v * 300, 4, 300);
    const pit = smoothstep(noise(u * 64, v * 64, 5, 64), 0.80, 0.92) * smoothstep(big, 0.35, 0.65);
    const vein = Math.abs(noise(u * 6 + mid * 0.35, v * 6 + fine * 0.05, 6, 6) - 0.5);
    const crack = (1 - smoothstep(vein, 0.004, 0.018)) * smoothstep(noise(u * 4, v * 4, 7, 4), 0.5, 0.72);
    H[k] = big * 0.5 + mid * 0.5 + fine * 0.42 + grain * 0.16 - pit * 0.7 - crack * 0.8;
    const c = 0.80 + big * 0.12 + (mid - 0.5) * 0.13 + (fine - 0.5) * 0.11 + (grain - 0.5) * 0.12 - pit * 0.20 - crack * 0.22;
    img[0].data.set([250 * c, 249 * c, 246 * c, 255], i);
    const r = 255 * clamp(0.80 + (fine - 0.5) * 0.22 + pit * 0.1, 0, 1);
    img[2].data.set([r, r, r, 255], i);
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const at = (i: number, j: number) => H[((y + j + size) % size) * size + ((x + i + size) % size)];
    const dx = (at(1, 0) - at(-1, 0)) * 3.2, dy = (at(0, 1) - at(0, -1)) * 3.2, q = 1 / Math.hypot(dx, dy, 1);
    img[1].data.set([(-dx * q * 0.5 + 0.5) * 255, (dy * q * 0.5 + 0.5) * 255, (q * 0.5 + 0.5) * 255, 255], (y * size + x) * 4);
  }
  const [map, normalMap, roughnessMap] = cv.map((c, i) => {
    cx[i].putImageData(img[i], 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.colorSpace = i === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  });
  return { map, normalMap, roughnessMap };
}
const TILE = 1.7;

interface ManaMaterials {
  u: MystikUniforms;
  stone: THREE.Material; gold: THREE.Material; gem: THREE.Material; plant: THREE.Material; soil: THREE.Material;
  crystal: THREE.Material; water: THREE.Material;
}
const cache = new WeakMap<BauKit, ManaMaterials>();
function manaMaterials(kit: BauKit): ManaMaterials {
  const hit = cache.get(kit);
  if (hit) return hit;
  const u = createMystikUniforms(), tex = stoneTextures(kit.lowPower ? 512 : 1024);
  const std = (o: THREE.MeshStandardMaterialParameters) => manaLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...o }), u);
  const normalScale = new THREE.Vector2(0.75, 0.75);
  const m: ManaMaterials = {
    u,
    stone: std({ ...tex, normalScale, envMapIntensity: 1.1 }),
    gold: std({ ...tex, normalScale: new THREE.Vector2(0.28, 0.28), roughness: 0.42, metalness: 0.62, envMapIntensity: 3.2 }),
    gem: std({ roughness: 0.16, envMapIntensity: 2.2 }),
    plant: std({ side: THREE.DoubleSide, roughness: 0.72, envMapIntensity: 0.6 }),
    soil: std({ ...tex, normalScale: new THREE.Vector2(1.4, 1.4), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    crystal: crystalMaterial(u),
    water: manaWaterMaterial(u),
  };
  cache.set(kit, m);
  return m;
}

// ── Teile-Sammler ───────────────────────────────────
interface Emitter { p: V; c: THREE.Color; k: number }
interface Buf { p: number[]; n: number[]; u: number[]; c: number[]; g: number[]; x: number[]; alpha: boolean }

class Bin {
  private bins = new Map<THREE.Material, Buf>();
  private m = new THREE.Matrix4();
  private stack: THREE.Matrix4[] = [];
  readonly emitters: Emitter[] = [];
  /** Moos auf nach oben zeigenden Flächen (0..1). */
  moss = 0;
  /** Eigenes Leuchten der folgenden Teile (Vielfaches der eigenen Farbe). */
  self = 0;
  /** Gold behält nachts einen eigenen warmen Schimmer (sonst färbt das Cyan es grün). */
  constructor(readonly far: boolean, private readonly gilded: THREE.Material) {}

  within(local: THREE.Matrix4, fn: () => void) {
    this.stack.push(this.m.clone());
    this.m.multiply(local);
    fn();
    this.m = this.stack.pop()!;
  }
  world(p: V) { return p.clone().applyMatrix4(this.m); }
  emit(p: V, c: THREE.Color, k: number) { this.emitters.push({ p: this.world(p), c, k }); }

  vertex(mat: THREE.Material, p: V, n: V, u: number, v: number, c: THREE.Color, s = 1, o: { a?: number; x?: X4 } = {}) {
    let b = this.bins.get(mat);
    if (!b) this.bins.set(mat, (b = { p: [], n: [], u: [], c: [], g: [], x: [], alpha: o.a !== undefined }));
    const q = this.world(p), nn = n.clone().transformDirection(this.m);
    b.p.push(q.x, q.y, q.z);
    b.n.push(nn.x, nn.y, nn.z);
    b.u.push(u, v);
    let r = c.r * s, g = c.g * s, bl = c.b * s;
    if (this.moss > 0 && nn.y > 0.2) {
      const k = this.moss * smoothstep(nn.y, 0.3, 0.85) * smoothstep(noise(q.x * 2.1 + 9, q.y * 2.1, q.z * 2.1 + 5) + noise(q.x * 6, q.y * 6, q.z * 6) * 0.35, 0.52, 0.86);
      const mc = shade(MOSS, Math.round(q.x * 9 + q.z * 17), 0.16);
      r = lerp(r, mc.r, k); g = lerp(g, mc.g, k); bl = lerp(bl, mc.b, k);
    }
    b.c.push(r, g, bl);
    if (b.alpha) b.c.push(o.a ?? 1);
    b.g.push(this.self + (mat === this.gilded ? 0.16 : 0));
    if (o.x) b.x.push(...o.x);
  }

  /** Glatt schattiertes Gitter aus einer Flächenfunktion. */
  grid(mat: THREE.Material, us: number[], vs: number[], fn: (u: number, v: number) => { p: V; uv?: [number, number]; c: THREE.Color; s?: number; a?: number; x?: X4 }, o: { flip?: boolean; closed?: boolean } = {}) {
    const nu = us.length, nv = vs.length, pts = vs.map((v) => us.map((u) => fn(u, v)));
    const nor = pts.map((row, j) => row.map((_, i) => {
      const l = o.closed && i === 0 ? nu - 2 : Math.max(0, i - 1), r = o.closed && i === nu - 1 ? 1 : Math.min(nu - 1, i + 1);
      const n = row[r].p.clone().sub(row[l].p).cross(pts[Math.min(nv - 1, j + 1)][i].p.clone().sub(pts[Math.max(0, j - 1)][i].p));
      if (n.lengthSq() < 1e-14) n.set(0, o.flip ? -1 : 1, 0);
      return n.normalize().multiplyScalar(o.flip ? -1 : 1);
    }));
    const put = (j: number, i: number) => {
      const q = pts[j][i];
      this.vertex(mat, q.p, nor[j][i], q.uv?.[0] ?? 0, q.uv?.[1] ?? 0, q.c, q.s ?? 1, { a: q.a, x: q.x });
    };
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) {
      put(j, i); if (o.flip) { put(j + 1, i + 1); put(j, i + 1); } else { put(j, i + 1); put(j + 1, i + 1); }
      put(j, i); if (o.flip) { put(j + 1, i); put(j + 1, i + 1); } else { put(j + 1, i + 1); put(j + 1, i); }
    }
  }

  /** Quader mit weich gerundeten, leicht abgewetzten Kanten; `warp` verbiegt ihn, `inlay` = flache Einlage ohne Rückseite (+Z außen). */
  box(mat: THREE.Material, w: number, h: number, d: number, rad: number, tint: THREE.Color, o: { div?: [number, number, number]; warp?: (p: V) => V; seed?: number; wear?: number; foot?: number; inlay?: boolean } = {}) {
    const half = [w / 2, h / 2, d / 2], r = Math.min(rad, ...half.map((x) => x * 0.95)), div = o.div ?? [1, 1, 1], seed = o.seed ?? w * 7 + h * 3 + d, wear = o.wear ?? 0.16;
    const lines = half.map((e, i) => (this.far ? range(-e, e, Math.max(1, Math.ceil(div[i] / 3))) : o.inlay && i === 2 ? [-e, e] : [-e, ...range(-e + r, e - r, div[i]), e]));
    const warp = o.warp ?? ((p: V) => p), E = 0.004, off = [hash01(seed), hash01(seed + 1)];
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      if (o.inlay && ax === 2 && sg < 0) continue; // Rückseite steckt im Stein
      const ua = (ax + 1) % 3, va = (ax + 2) % 3, U = lines[ua], W = lines[va];
      const pts = W.map((vv) => U.map((uu) => {
        const q = [0, 0, 0];
        q[ax] = sg * half[ax]; q[ua] = uu; q[va] = vv;
        const inn = q.map((x, i) => clamp(x, -(half[i] - r), half[i] - r));
        const n = v3(q[0] - inn[0], q[1] - inn[1], q[2] - inn[2]).normalize();
        const corner = !this.far && n.getComponent(ax) * sg < 0.99;
        if (this.far) n.set(0, 0, 0).setComponent(ax, sg);
        const p = this.far ? v3(q[0], q[1], q[2]) : v3(inn[0], inn[1], inn[2]).addScaledVector(n, r);
        const t1 = Math.abs(n.y) < 0.9 ? v3(0, 1, 0).cross(n).normalize() : v3(1, 0, 0).cross(n).normalize(), t2 = n.clone().cross(t1);
        const P = warp(p.clone()), N = warp(p.clone().addScaledVector(t1, E)).sub(P).cross(warp(p.clone().addScaledVector(t2, E)).sub(P)).normalize();
        const low = o.foot ? smoothstep(p.y, -h / 2, -h / 2 + o.foot) * 0.4 + 0.6 : 1;
        return { P, N, s: (corner ? 1 + wear : 1) * low, uv: [(uu + off[0]) / TILE, (vv + off[1]) / TILE] };
      }));
      const put = (j: number, i: number) => { const q = pts[j][i]; this.vertex(mat, q.P, q.N, q.uv[0], q.uv[1], tint, q.s); };
      for (let j = 0; j < W.length - 1; j++) for (let i = 0; i < U.length - 1; i++) {
        const idx: Array<[number, number]> = sg > 0 ? [[j, i], [j, i + 1], [j + 1, i + 1], [j, i], [j + 1, i + 1], [j + 1, i]] : [[j, i], [j + 1, i + 1], [j, i + 1], [j, i], [j + 1, i], [j + 1, i + 1]];
        for (const [a, b] of idx) put(a, b);
      }
    }
  }
  boxAt(mat: THREE.Material, at: V, w: number, h: number, d: number, rad: number, tint: THREE.Color, ry = 0, o: Parameters<Bin['box']>[6] = {}) {
    this.within(frame(at, ry), () => this.box(mat, w, h, d, rad, tint, { seed: at.x * 3.1 + at.z * 7.3 + at.y, ...o }));
  }

  /** Bogenstein: Quader, der um die Y-Achse gebogen wird (Winkel a0..a1, Radius r0..r1). */
  arc(mat: THREE.Material, a0: number, a1: number, r0: number, r1: number, y0: number, y1: number, rad: number, tint: THREE.Color, seed: number, o: { wear?: number; foot?: number } = {}) {
    const rm = (r0 + r1) / 2, am = (a0 + a1) / 2, w = (a1 - a0) * rm;
    this.box(mat, w, y1 - y0, r1 - r0, rad, tint, { seed, ...o, div: [this.far ? 3 : Math.max(2, Math.ceil((a1 - a0) / 0.13)), 1, 1], warp: (p) => pol(am + p.x / rm, rm + p.z, (y0 + y1) / 2 + p.y) });
  }

  lathe(mat: THREE.Material, prof: Array<[number, number]>, seg: number, tint: (k: number) => THREE.Color) {
    this.grid(mat, range(0, TAU, this.far ? Math.max(5, Math.ceil(seg / 2.5)) : seg), prof.map((_, i) => i), (a, k) => ({
      p: pol(a, prof[k][0], prof[k][1]), uv: [(a * Math.max(prof[k][0], 0.05)) / TILE, (prof[k][1] + prof[k][0]) / TILE], c: tint(k),
    }), { closed: true });
  }

  /** Rundgewaschener Fels bzw. Kiesel. */
  rock(mat: THREE.Material, at: V, sx: number, sy: number, sz: number, tint: THREE.Color, seed: number, rough = 0.32, nu = 12, nv = 7) {
    if (this.far) { if (Math.max(sx, sz) < 0.09) return; nu = 6; nv = 3; }
    const ry = hash01(seed) * TAU, cs = Math.cos(ry), sn = Math.sin(ry);
    this.grid(mat, range(0, TAU, nu), range(-Math.PI / 2, Math.PI / 2, nv), (a, b) => {
      const d = v3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
      const r = 1 + (noise(d.x * 1.3 + seed * 3.7 + 50, d.y * 1.3 + 50, d.z * 1.3 + 50) - 0.5) * 2 * rough + (noise(d.x * 3 + seed + 90, d.y * 3 + 90, d.z * 3 + 90) - 0.5) * rough * 0.5;
      const q = v3(d.x * sx, Math.sign(d.y) * Math.pow(Math.abs(d.y), 0.8) * sy, d.z * sz).multiplyScalar(r);
      return { p: v3(at.x + q.x * cs + q.z * sn, at.y + q.y, at.z - q.x * sn + q.z * cs), uv: [((a / TAU) * 4 * (sx + sz)) / TILE + seed, (b * sy * 1.6) / TILE], c: tint, s: 0.62 + 0.42 * smoothstep(b, -0.8, 0.5) };
    }, { closed: true });
  }

  /** Gerader, sechseckiger Kristall mit schräger Spitze. */
  crystal(mat: THREE.Material, at: V, dir: V, h: number, r: number, hue: number, seed: number, both = false) {
    const y = dir.clone().normalize(), x = (Math.abs(y.y) > 0.95 ? v3(1, 0, 0) : v3(0, 1, 0)).cross(y).normalize(), z = x.clone().cross(y), n = this.far ? 5 : 6, phase = hash01(seed * 1.3), rot = hash01(seed) * TAU;
    const ang = range(0, n - 1, n - 1).map((i) => rot + ((i + (hash01(seed + i * 3) - 0.5) * 0.36) / n) * TAU), rr = ang.map((_, i) => r * rnd(seed + i * 7, 0.84, 1.12));
    const pt = (i: number, k: number, hh: number) => at.clone().addScaledVector(x, Math.cos(ang[i % n]) * rr[i % n] * k).addScaledVector(z, Math.sin(ang[i % n]) * rr[i % n] * k).addScaledVector(y, hh * h);
    const tip = (s: number) => at.clone().addScaledVector(y, s * h).addScaledVector(x, (hash01(seed + 40) - 0.5) * r * 0.7).addScaledVector(z, (hash01(seed + 41) - 0.5) * r * 0.7);
    const white = new THREE.Color(1, 1, 1), mid = at.clone().addScaledVector(y, both ? 0 : h * 0.4);
    const tri = (q: V[], f: number[], e: number[]) => {
      const N = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).normalize();
      const flip = N.dot(q[0].clone().add(q[1]).add(q[2]).divideScalar(3).sub(mid)) < 0;
      if (flip) N.negate();
      for (const i of flip ? [0, 2, 1] : [0, 1, 2]) this.vertex(mat, q[i], N, 0, 0, white, 1, { x: [f[i], phase, hue, e[i]] });
    };
    const lo = both ? -0.30 : 0;
    const sh = ang.map((_, i) => rnd(seed + 60 + i, 0.62, 0.78) * (both ? 0.55 : 1)), F = (v: number) => (both ? (v + 1) / 2 : v);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = pt(i, both ? 1 : 0.86, lo), b = pt(j, both ? 1 : 0.86, lo), c = pt(j, both ? 0.96 : 0.94, sh[j]), d = pt(i, both ? 0.96 : 0.94, sh[i]);
      tri([a, b, c], [F(lo), F(lo), F(sh[j])], [-1, 1, 1]); tri([a, c, d], [F(lo), F(sh[j]), F(sh[i])], [-1, 1, -1]);
      const cap = (p: V, q: V, t: V, fp: number, fq: number, ft: number) => {
        const m = p.clone().lerp(q, 0.5);
        tri([p, m, t], [fp, (fp + fq) / 2, ft], [1, 0, 1]); tri([m, q, t], [(fp + fq) / 2, fq, ft], [0, 1, 1]);
      };
      cap(d, c, tip(1), F(sh[i]), F(sh[j]), 1);
      if (both) cap(b, a, tip(-1), F(lo), F(lo), 0);
    }
  }

  build(noShadow: THREE.Material[]): THREE.Group {
    const g = new THREE.Group();
    for (const [mat, b] of this.bins) {
      const geo = new THREE.BufferGeometry(), N = b.p.length / 3;
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      if (b.x.length) geo.setAttribute('aX', new THREE.Float32BufferAttribute(b.x, 4));
      else {
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(b.c, b.alpha ? 4 : 3));
        const glow = new Float32Array(N * 3);
        for (let i = 0; i < N; i++) {
          const x = b.p[i * 3], y = b.p[i * 3 + 1], z = b.p[i * 3 + 2], nx = b.n[i * 3], ny = b.n[i * 3 + 1], nz = b.n[i * 3 + 2];
          let r = b.g[i], gg = r, bb = r;
          for (const e of this.emitters) {
            const dx = e.p.x - x, dy = e.p.y - y, dz = e.p.z - z, d2 = dx * dx + dy * dy + dz * dz;
            const w = Math.max(0, ((dx * nx + dy * ny + dz * nz) / Math.sqrt(d2 + 1e-4)) * 0.75 + 0.25) * (e.k / (0.12 + d2));
            r += e.c.r * w; gg += e.c.g * w; bb += e.c.b * w;
          }
          // Sehr nahe Lichter weich begrenzen
          const top = Math.max(r - b.g[i], gg - b.g[i], bb - b.g[i]), q = 1 / (1 + top * 0.45);
          glow.set([b.g[i] + (r - b.g[i]) * q, b.g[i] + (gg - b.g[i]) * q, b.g[i] + (bb - b.g[i]) * q], i * 3);
        }
        geo.setAttribute('aGlow', new THREE.BufferAttribute(glow, 3));
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = !noShadow.includes(mat);
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    return g;
  }
}

// ── Maße ────────────────────────────────────────────
const CZ = 0.35;              // Mitte des Beckens
const POOL_R = 1.86;
const WATER_Y = 0.70;
const UP = { y: 2.95, z0: -4.1, z1: -2.45 };   // oberer Auslauf
const LOW = { y: 1.78, z0: -2.9, z1: -1.12 };  // untere Stufe
const FLOAT_Y = 2.75;

/** Lauf des Bachs auf dem Boden: x zur Tiefe z. */
const streamX = (z: number) => 0.30 * Math.sin((z - 3.1) * 1.15) * smoothstep(z, 3.0, 4.2);

// ── Runen ───────────────────────────────────────────
const GLYPHS: number[][][] = [
  [[0, 0, 0, 1], [0, 1, 0.42, 0.72], [0.42, 0.72, 0, 0.46]],
  [[-0.3, 0, -0.3, 1], [-0.3, 1, 0.3, 0.62], [0.3, 0.62, 0.3, 0]],
  [[0, 0, 0, 1], [-0.36, 0.7, 0, 1], [0.36, 0.7, 0, 1]],
  [[-0.32, 0, 0.32, 1], [0.32, 0, -0.32, 1]],
  [[0, 0, 0, 1], [0, 0.95, 0.38, 0.72], [0, 0.6, 0.38, 0.37]],
  [[0, 0.1, -0.36, 0.5], [-0.36, 0.5, 0, 0.9], [0, 0.9, 0.36, 0.5], [0.36, 0.5, 0, 0.1]],
  [[-0.3, 0, -0.3, 1], [0.3, 0, 0.3, 1], [-0.3, 0.66, 0.3, 0.36]],
  [[0.28, 1, -0.22, 0.62], [-0.22, 0.62, 0.24, 0.38], [0.24, 0.38, -0.26, 0]],
];
/** Eingelegte Rune in der XY-Ebene, Mitte im Ursprung, +Z nach außen. */
function rune(b: Bin, mat: THREE.Material, h: number, tint: THREE.Color, seed: number) {
  const g = GLYPHS[Math.floor(hash01(seed) * GLYPHS.length)], t = h * 0.12;
  for (const [x0, y0, x1, y1] of g) {
    const dx = (x1 - x0) * h, dy = (y1 - y0) * h, L = Math.hypot(dx, dy) + t * 0.8;
    b.within(frame(v3(((x0 + x1) / 2) * h, ((y0 + y1) / 2 - 0.5) * h, 0), 0, 0, -Math.atan2(dx, dy)), () => b.box(mat, t, L, 0.022, 0.009, tint, { wear: 0, inlay: true }));
  }
}

// ── Fels aus Basaltsäulen ───────────────────────────
interface Column { x: number; z: number; h: number; seed: number }
const COL_R = 0.365, COL_S = COL_R * Math.sqrt(3);

function columns(): Column[] {
  const out: Column[] = [];
  for (let i = -8; i <= 8; i++) for (let j = -9; j <= 1; j++) {
    const x = i * COL_S * Math.cos(Math.PI / 6), z = -1.35 + (j + (i & 1) * 0.5) * COL_S, seed = i * 31 + j * 7 + 400, r = Math.hypot(x, z);
    const fromPool = Math.hypot(x, z - CZ);
    if (r > 5.25 + rnd(seed, -0.35, 0.15) || fromPool < 2.72 || z > -0.4) continue;
    const back = smoothstep(-z + Math.abs(x) * 0.25, 1.7, 4.1);
    let h = 4.55 * Math.exp(-(x * x) / (2 * 1.75 * 1.75)) * (0.36 + 0.64 * back) + 0.12 + rnd(seed + 1, -0.42, 0.42);
    h *= 1 - 0.55 * smoothstep(r, 4.3, 5.3);
    if (Math.abs(x) < 0.95) h = z > LOW.z0 + 0.1 ? LOW.y - 0.34 : z > UP.z0 + 0.35 ? UP.y - 0.3 : 4.15 + rnd(seed + 2, -0.2, 0.35);
    out.push({ x, z, h: Math.max(0.16, Math.round(h / 0.13) * 0.13), seed });
  }
  return out;
}

function buildRock(b: Bin, m: ManaMaterials) {
  const cols = columns(), near = (x: number, z: number) => cols.find((c) => Math.hypot(c.x - x, c.z - z) < 0.12);
  b.moss = 0.85;
  for (const c of cols) {
    const tint = shade(BASALT[Math.floor(hash01(c.seed) * BASALT.length)], c.seed, 0.12), R = COL_R * 0.994, tiltX = rnd(c.seed + 8, -0.02, 0.02), tiltZ = rnd(c.seed + 9, -0.02, 0.02);
    // Umriss: Sechseck mit gerundeten Ecken, Fläche k zeigt nach k·60° (k = 0 nach +Z)
    const per = b.far ? 1 : 4, rim: Array<{ x: number; z: number; k: number }> = [];
    for (let k = 0; k < 6; k++) for (let q = 0; q < per; q++) {
      const ca = ((k + 0.5) * Math.PI) / 3, corner = v3(Math.sin(ca), 0, Math.cos(ca)).multiplyScalar(R);
      if (b.far) { rim.push({ x: corner.x, z: corner.z, k }); continue; }
      const na = ((k + q / (per - 1)) * Math.PI) / 3, rr = 0.05;
      rim.push({ x: corner.x - Math.sin(ca) * rr * 1.155 + Math.sin(na) * rr, z: corner.z - Math.cos(ca) * rr * 1.155 + Math.cos(na) * rr, k });
    }
    const hN = range(0, 5, 5).map((k) => near(c.x + Math.sin((k * Math.PI) / 3) * COL_S, c.z + Math.cos((k * Math.PI) / 3) * COL_S)?.h ?? 0);
    const joints: number[] = [];
    for (let y = rnd(c.seed + 3, 0.35, 0.8); y < c.h - 0.25; y += rnd(c.seed + y * 9, 0.45, 0.85)) joints.push(y);
    const place = (x: number, y: number, z: number) => v3(c.x + x + tiltX * y, y, c.z + z + tiltZ * y);
    const n = rim.length, bev = b.far ? 0.03 : 0.045;
    let around = 0;
    for (let i = 0; i < n; i++) {
      const p = rim[i], q = rim[(i + 1) % n], flat = b.far || i % per === per - 1, face = (p.k + 1) % 6, u0 = around, u1 = (around += Math.hypot(q.x - p.x, q.z - p.z));
      const hid = flat ? hN[face] : Math.min(hN[p.k], hN[(p.k + 1) % 6]);
      if (hid >= c.h) continue;
      const ys: Array<[number, number]> = [[Math.max(0, hid - 0.6), 0]];
      if (!b.far) for (const y of joints) if (y > hid + 0.05) ys.push([y - 0.022, 0], [y, 0.022], [y + 0.022, 0]);
      ys.push([c.h - bev, 0], [c.h - bev * 0.3, bev * 0.3], [c.h, bev]);
      const nor = (e: typeof p, own: number): V => (flat ? pol((face * Math.PI) / 3, 1, 0) : pol(((e.k + own / (per - 1)) * Math.PI) / 3, 1, 0));
      const n0 = nor(p, i % per), n1 = nor(q, flat ? 0 : (i % per) + 1);
      for (let j = 0; j < ys.length - 1; j++) {
        const [y0, in0] = ys[j], [y1, in1] = ys[j + 1], slope = j >= ys.length - 3 ? (j === ys.length - 2 ? 1.1 : 0.45) : 0;
        const vert = (e: typeof p, nn: V, y: number, inset: number, uu: number) => {
          const k = 1 - inset / R, ao = 0.42 + 0.58 * smoothstep(y, hid - 0.05, hid + 0.75), groove = inset > 0.01 && y < c.h - bev - 0.01 ? 0.55 : 1, worn = y > c.h - bev - 0.01 ? 1.22 : 1;
          b.vertex(m.stone, place(e.x * k, y, e.z * k), nn.clone().setY(slope).normalize(), uu / TILE + c.seed * 0.37, y / TILE + c.seed * 0.21, tint, ao * groove * worn * (0.93 + 0.07 * hash01(c.seed + Math.floor(y * 1.7))));
        };
        vert(p, n0, y0, in0, u0); vert(q, n1, y0, in0, u1); vert(q, n1, y1, in1, u1);
        vert(p, n0, y0, in0, u0); vert(q, n1, y1, in1, u1); vert(p, n0, y1, in1, u0);
      }
    }
    // Kopf: leicht hohl und uneben
    const rings = b.far ? 1 : 2;
    b.grid(m.stone, range(0, n, n), range(0, 1, rings), (i, t) => {
      const e = rim[i % n], k = (1 - bev / R) * (1 - t);
      const x = e.x * k, z = e.z * k;
      return { p: place(x, c.h - 0.022 * t * (2 - t) + (b.far || t === 0 ? 0 : (noise((c.x + x) * 5 + 40, (c.z + z) * 5 + 40) - 0.5) * 0.03), z), uv: [(c.x + x) / TILE, (c.z + z) / TILE], c: tint, s: 1.16 - 0.14 * t };
    }, { closed: true });
  }

  // Geröll und Brocken am Fuß
  const spots: Array<[number, number, number]> = [[-3.75, 0.15, 0.5], [3.7, 0.05, 0.56], [-4.55, -0.75, 0.42], [4.6, -0.6, 0.38], [-4.75, -2.1, 0.34], [4.7, -2.3, 0.4], [3.1, 0.75, 0.26], [-3.2, 0.9, 0.24], [-2.6, -4.75, 0.42], [2.7, -4.7, 0.36], [0.3, -5.3, 0.4], [-1.1, -5.25, 0.3], [1.5, -5.25, 0.32]];
  spots.forEach(([x, z, s], i) => b.rock(m.stone, v3(x, s * 0.32, z), s * 1.15, s * 0.8, s, shade(BASALT[i % 5], i + 70, 0.1).multiplyScalar(1.05), i + 11, 0.36, 16, 10));

  // Behauene Rinnen, aus denen das Mana fällt: Platte, Wangen, Goldkante
  const spout = (y: number, z0: number, z1: number, w: number, t: number, seed: number) => {
    const L = z1 - z0, zc = (z0 + z1) / 2, tint = shade(CARVED[seed % 4], seed, 0.05);
    b.moss = 0.45;
    b.boxAt(m.stone, v3(0, y - t / 2 - 0.07, zc), w, t, L, 0.05, tint, 0, { div: [3, 1, 3], wear: 0.22 });
    for (const s of [-1, 1]) {
      b.boxAt(m.stone, v3(s * (w / 2 - 0.11), y + 0.07, zc - 0.03), 0.22, 0.32, L - 0.1, 0.055, tint, 0, { div: [1, 1, 3], wear: 0.22 });
      b.moss = 0;
      b.boxAt(m.gold, v3(s * (w / 2 - 0.11), y + 0.07, z1 - 0.075), 0.255, 0.355, 0.07, 0.02, new THREE.Color(GOLD));
      b.within(frame(v3(s * (w / 2 - 0.11), y + 0.07, z1 - 0.038), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.095, -0.01], [0.095, 0.018], [0.08, 0.03], [0.06, 0.018], [0.001, 0.018]], 20, () => new THREE.Color(GOLD)));
      b.self = 1.2;
      b.rock(m.gem, v3(s * (w / 2 - 0.11), y + 0.07, z1 - 0.02), 0.052, 0.052, 0.03, CYAN, 3, 0, 12, 6);
      b.self = 0;
      b.moss = 0.45;
    }
    b.moss = 0;
    b.boxAt(m.gold, v3(0, y - t / 2 - 0.07, z1 - 0.02), w + 0.03, 0.07, 0.07, 0.02, new THREE.Color(GOLD));
  };
  spout(UP.y, UP.z0, UP.z1, 1.42, 0.3, 1);
  spout(LOW.y, LOW.z0, LOW.z1, 1.66, 0.34, 2);
  // Behauener Pfeiler unter der unteren Stufe
  b.moss = 0.3;
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) b.boxAt(m.stone, v3(s * 0.36, 0.26 + k * 0.42, -1.88), 0.71, 0.41, 0.95 - k * 0.02, 0.045, shade(CARVED[(k + (s > 0 ? 1 : 0)) % 4], k * 3 + s, 0.07));
  b.moss = 0;
}

// ── Becken ──────────────────────────────────────────
function buildBasin(b: Bin, m: ManaMaterials) {
  const cyanRune = CYAN.clone().lerp(new THREE.Color(1, 1, 1), 0.15);
  const inBack = (a: number, r: number) => Math.cos(a) * r + CZ < -1.55 && Math.abs(Math.sin(a) * r) > 0.9 && r > 2.75;
  b.within(frame(v3(0, 0, CZ)), () => {
    // Zwei runde Stufen aus einzelnen Platten; vorn lassen sie den Ablauf frei
    b.moss = 0.5;
    const ring = (n: number, r0: number, r1: number, y0: number, y1: number, seed: number, gap: number) => {
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * TAU + gap, a1 = ((i + 1) / n) * TAU + gap, am = wrapPi((a0 + a1) / 2), j = 0.008 / r1;
        if (inBack(am, (r0 + r1) / 2)) continue;
        const cut = Math.asin(0.36 / r1); // Rinne des Bachs
        let p = a0 + j, q = a1 - j;
        if (Math.abs(am) < cut + (a1 - a0)) {
          const lo = wrapPi(p), hi = lo + (q - p);
          if (lo >= -cut && hi <= cut) continue;
          p = lo; q = hi;
          if (lo < -cut && hi > -cut) q = -cut; else if (lo < cut && hi > cut) p = cut;
          if (q - p < 0.03) continue;
        }
        const dy = rnd(seed + i, -0.012, 0.012);
        b.arc(m.stone, p, q, r0, r1 + rnd(seed + i * 3, -0.03, 0.03), y0, y1 + dy, 0.035, shade(CARVED[Math.floor(hash01(seed + i * 5) * 4)], seed + i, 0.1), seed + i, { wear: 0.2, foot: 0.08 });
      }
    };
    ring(26, 2.9, 3.52, -0.05, 0.17, 100, 0.06);
    ring(20, 2.2, 2.98, 0.0, 0.34, 200, 0.02);

    // Beckenwand aus gebogenen Quadern, darüber die Deckplatten
    b.moss = 0.12;
    const N = 16;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU;
      const wall = (p: number, q: number, top: number) => b.arc(m.stone, p + 0.004, q - 0.004, POOL_R + 0.02, 2.26, 0.3, top, 0.03, shade(CARVED[i % 4], i + 300, 0.08), i + 300, { foot: 0.14 });
      // Am Auslauf ist die Wand niedriger als das Wasser, damit es über die Lippe fließt
      if (i === 0) { wall(0, 0.172, 0.65); wall(0.172, a1, 0.74); } else if (i === N - 1) { wall(a0, TAU - 0.172, 0.74); wall(TAU - 0.172, TAU, 0.65); } else wall(a0, a1, 0.74);
    }
    b.moss = 0.3;
    for (let i = 0; i < N; i++) {
      let a0 = ((i - 0.5) / N) * TAU + 0.005, a1 = ((i + 0.5) / N) * TAU - 0.005;
      if (i === 0) { b.arc(m.stone, -0.196, -0.172, 1.78, 2.4, 0.735, 0.9, 0.01, shade(CARVED[0], 1), 1); b.arc(m.stone, 0.172, 0.196, 1.78, 2.4, 0.735, 0.9, 0.01, shade(CARVED[0], 2), 2); continue; }
      if (i === 1) a0 -= 0.0; if (i === N - 1) a1 += 0.0;
      b.arc(m.stone, a0, a1, 1.78, 2.4, 0.735, 0.9, 0.045, shade(CARVED[(i * 3) % 4], i + 330, 0.07).multiplyScalar(1.08), i + 330, { wear: 0.2 });
    }
    b.moss = 0;
    // Goldbänder und Runenfries auf der Außenwand
    const gold = new THREE.Color(GOLD), seg = b.far ? 24 : 72;
    const band = (r: number, y: number, h: number, t: number) => b.grid(m.gold, range(0.17, TAU - 0.17, seg), [0, 1, 2, 3], (a, k) => ({
      p: pol(a, r + (k === 1 || k === 2 ? t : 0), y + (k < 2 ? -h / 2 : h / 2) * (k === 1 || k === 2 ? 0.8 : 1)), uv: [a, k * 0.03], c: gold,
    }));
    band(2.255, 0.395, 0.055, 0.03);
    band(2.255, 0.69, 0.055, 0.03);
    // Einlage oben auf den Deckplatten
    b.grid(m.gold, range(0.2, TAU - 0.2, seg), [0, 1], (a, k) => ({ p: pol(a, 2.2 - k * 0.05, 0.906), uv: [a, k * 0.03], c: gold }));
    b.self = 1.25;
    for (let i = 0; i < 40; i++) {
      const a = ((i + 0.5) / 40) * TAU;
      if (Math.abs(wrapPi(a)) < 0.2 || Math.cos(a) < -0.72) continue;
      b.within(frame(pol(a, 2.264, 0.545), a), () => rune(b, m.gem, 0.19, cyanRune, i * 3 + 1));
    }
    b.self = 0;

    // Sechs Pfeiler mit Goldkappe und Kristall in einer Klaue
    for (const a of [0.52, 1.36, 2.18, -0.52, -1.36, -2.18]) {
      const seed = a * 10 + 40;
      b.within(frame(pol(a, 2.27, 0), a), () => {
        b.boxAt(m.stone, v3(0, 0.62, 0.02), 0.44, 0.72, 0.5, 0.05, shade(CARVED[1], seed, 0.06), 0, { wear: 0.24, foot: 0.2 });
        b.boxAt(m.stone, v3(0, 1.0, 0.02), 0.52, 0.12, 0.58, 0.04, shade(CARVED[2], seed + 1, 0.05).multiplyScalar(1.06), 0, { wear: 0.24 });
        b.boxAt(m.gold, v3(0, 1.075, 0.02), 0.4, 0.05, 0.44, 0.018, gold);
        b.within(frame(v3(0, 0, 0.02)), () => b.lathe(m.gold, [[0.17, 1.09], [0.175, 1.13], [0.12, 1.16], [0.09, 1.2], [0.13, 1.235], [0.001, 1.24]], 16, () => gold));
        for (let k = 0; k < 4; k++) {
          const q = (k / 4) * TAU + Math.PI / 4;
          b.within(frame(v3(0, 1.31, 0.02).add(pol(q, 0.125, 0)), q, 0.18), () => b.box(m.gold, 0.035, 0.2, 0.026, 0.01, gold));
        }
        const hue = 0.5 + 0.5 * Math.sin(a * 1.7);
        b.crystal(m.crystal, v3(0, 1.22, 0.02), v3(0, 1, 0), 0.52, 0.105, hue, seed + 3);
        b.emit(v3(0, 1.5, 0.02), hueColor(hue), 0.16);
        // Goldenes Runenschild an der Front
        b.boxAt(m.gold, v3(0, 0.66, 0.275), 0.25, 0.36, 0.03, 0.012, gold);
        b.self = 1.25;
        b.within(frame(v3(0, 0.66, 0.294)), () => rune(b, m.gem, 0.24, cyanRune, seed * 3));
        b.self = 0;
      });
    }
    // Wasserfläche und Beckenwand innen
    b.grid(m.stone, range(0, TAU, b.far ? 20 : 48), [0, 1], (a, t) => ({ p: pol(a, POOL_R, t ? 0.4 : 0.88), uv: [(a * POOL_R) / TILE, t * 0.3], c: new THREE.Color(CARVED[1]), s: 0.8 }), { closed: true });
    b.grid(m.water, range(0, TAU, b.far ? 24 : 64), range(0, 1, b.far ? 2 : 8), (a, t) => {
      const r = lerp(POOL_R + 0.01, 0.001, t), p = pol(a, r, WATER_Y);
      return { p, c: gold, x: [p.x, p.z, POOL_R, 0] };
    }, { closed: true });
    for (let i = 0; i < 6; i++) b.emit(pol((i / 6) * TAU, 1.15, WATER_Y + 0.15), hueColor(i % 2 ? 0.75 : 0.05), 0.34);
  });

  // Goldlippe am Auslauf
  b.within(frame(v3(0, 0, CZ + 2.36)), () => {
    b.boxAt(m.stone, v3(0, 0.54, -0.02), 0.78, 0.16, 0.62, 0.04, shade(CARVED[2], 5, 0.04), 0, { wear: 0.24 });
    for (const s of [-1, 1]) {
      b.boxAt(m.stone, v3(s * 0.345, 0.69, -0.02), 0.13, 0.24, 0.6, 0.04, shade(CARVED[2], 6 + s, 0.04), 0, { wear: 0.24 });
      b.boxAt(m.gold, v3(s * 0.345, 0.69, 0.27), 0.155, 0.265, 0.05, 0.016, new THREE.Color(GOLD));
    }
    b.boxAt(m.gold, v3(0, 0.53, 0.285), 0.8, 0.055, 0.045, 0.014, new THREE.Color(GOLD));
  });
}

// ── Wasserläufe ─────────────────────────────────────
interface Flow { x: number; y: number; z: number; w: number; fall: number; a?: number }
function flow(b: Bin, m: ManaMaterials, pts: Flow[], cells: number, bulge = 0) {
  const pos = new THREE.CatmullRomCurve3(pts.map((p) => v3(p.x, p.y, p.z)), false, 'centripetal'), aux = (t: number, key: 'w' | 'fall' | 'a') => {
    const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f));
    return lerp(pts[i][key] ?? 1, pts[i + 1][key] ?? 1, f - i);
  };
  const n = b.far ? Math.ceil(cells / 3) : cells, P = range(0, n, n).map((i) => pos.getPoint(i / n)), T = [0];
  for (let i = 1; i <= n; i++) T.push(T[i - 1] + P[i].distanceTo(P[i - 1]) / lerp(0.75, 1.9, aux(i / n, 'fall')));
  b.grid(m.water, range(-1, 1, b.far ? 2 : 8), range(0, n, n), (s, i) => {
    const t = i / n, k = Math.round(i), w = aux(t, 'w'), fall = aux(t, 'fall');
    const d = P[Math.min(n, k + 1)].clone().sub(P[Math.max(0, k - 1)]).setY(0);
    if (d.lengthSq() < 1e-6) d.set(0, 0, 1);
    d.normalize();
    return { p: P[k].clone().add(v3(d.z * s * w, 0, -d.x * s * w)).addScaledVector(d, fall * bulge * (1 - s * s)), c: new THREE.Color(1, 1, 1), x: [T[k], s, fall, 1 + aux(t, 'a')] as X4 };
  }, { flip: true });
}

function buildWater(b: Bin, m: ManaMaterials) {
  // Oberer Fall
  flow(b, m, [
    { x: 0, y: UP.y, z: UP.z0 + 0.15, w: 0.46, fall: 0, a: 0.9 }, { x: 0, y: UP.y, z: -3.2, w: 0.49, fall: 0 }, { x: 0, y: UP.y, z: UP.z1 - 0.08, w: 0.49, fall: 0.15 },
    { x: 0, y: UP.y - 0.1, z: UP.z1 + 0.1, w: 0.47, fall: 0.8 }, { x: 0, y: UP.y - 0.55, z: UP.z1 + 0.22, w: 0.5, fall: 1 }, { x: 0, y: LOW.y + 0.02, z: UP.z1 + 0.3, w: 0.56, fall: 1 },
  ], 36, 0.05);
  // Untere Stufe und zweiter Fall
  flow(b, m, [
    { x: 0, y: LOW.y + 0.005, z: LOW.z0 + 0.1, w: 0.58, fall: 0, a: 0.95 }, { x: 0, y: LOW.y, z: -1.9, w: 0.61, fall: 0 }, { x: 0, y: LOW.y, z: LOW.z1 - 0.06, w: 0.61, fall: 0.2 },
    { x: 0, y: LOW.y - 0.1, z: LOW.z1 + 0.12, w: 0.6, fall: 0.85 }, { x: 0, y: LOW.y - 0.55, z: LOW.z1 + 0.25, w: 0.64, fall: 1 }, { x: 0, y: WATER_Y + 0.01, z: LOW.z1 + 0.32, w: 0.72, fall: 1 },
  ], 36, 0.07);
  // Überlauf vorn und Bach
  const zl = CZ + 2.36;
  flow(b, m, [
    { x: 0, y: WATER_Y + 0.004, z: CZ + 1.55, w: 0.25, fall: 0, a: 0 }, { x: 0, y: WATER_Y + 0.003, z: CZ + 1.8, w: 0.27, fall: 0 }, { x: 0, y: WATER_Y - 0.012, z: zl - 0.2, w: 0.275, fall: 0 }, { x: 0, y: WATER_Y - 0.02, z: zl + 0.24, w: 0.275, fall: 0.2 },
    { x: 0, y: WATER_Y - 0.12, z: zl + 0.40, w: 0.27, fall: 0.8 }, { x: 0, y: 0.32, z: zl + 0.50, w: 0.29, fall: 1 }, { x: 0, y: 0.05, z: zl + 0.56, w: 0.34, fall: 1, a: 0.9 },
  ], 27, 0.04);
  flow(b, m, range(3.0, 5.8, 9).map((z, i) => ({ x: streamX(z), y: 0.075 - i * 0.003, z, w: 0.36 + 0.07 * Math.sin(z * 2.3) + (i === 0 ? 0.06 : 0), fall: 0, a: 1 - smoothstep(z, 5.2, 5.78) })), 34);
  for (const [y, z] of [[2.5, -2.05], [2.0, -1.95], [1.4, -0.65], [0.95, -0.6], [1.86, -1.6]]) b.emit(v3(0, y, z), hueColor(0.2), 0.17);
  b.emit(v3(0, 0.45, 3.35), CYAN, 0.1);
  for (let z = 3.4; z < 5.7; z += 0.5) b.emit(v3(streamX(z), 0.2, z), hueColor(0.5 + 0.5 * Math.sin(z * 3)), 0.055);
}

// ── Kristalle ───────────────────────────────────────
function cluster(b: Bin, m: ManaMaterials, at: V, lean: V, h: number, n: number, hue: number, seed: number, light = 1) {
  const L = lean.clone().normalize();
  b.crystal(m.crystal, at, L, h, h * 0.135, hue, seed);
  b.emit(at.clone().addScaledVector(L, h * 0.45).addScaledVector(L, 0.05), hueColor(hue), 0.10 * h * light);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rnd(seed + i, -0.35, 0.35), out = v3(Math.sin(a), 0, Math.cos(a)), hh = h * rnd(seed + i * 3 + 1, 0.26, 0.66), tilt = rnd(seed + i * 5, 0.3, 0.75);
    if (b.far && hh < 0.3) continue;
    b.crystal(m.crystal, at.clone().addScaledVector(out, h * rnd(seed + i + 9, 0.06, 0.11)).add(v3(0, -0.09 * h, 0)), L.clone().addScaledVector(out, tilt), hh, hh * rnd(seed + i, 0.13, 0.19), clamp(hue + rnd(seed + i * 7, -0.3, 0.3), 0, 1), seed + i * 13 + 1);
  }
}
/** Große Gruppen: auch Startpunkte der Lichtteilchen. */
const CLUSTERS: Array<{ at: [number, number, number]; lean: [number, number, number]; h: number; n: number; hue: number }> = [
  { at: [0.05, 3.95, -4.25], lean: [0.02, 1, 0.05], h: 2.0, n: 9, hue: 0.55 },
  { at: [-1.38, 3.2, -3.55], lean: [-0.34, 1, 0.12], h: 1.5, n: 7, hue: 0.12 },
  { at: [1.42, 3.1, -3.6], lean: [0.36, 1, 0.1], h: 1.4, n: 7, hue: 0.92 },
  { at: [-2.95, 0.55, -1.75], lean: [-0.32, 1, 0.42], h: 1.55, n: 8, hue: 0.85 },
  { at: [2.98, 0.55, -1.7], lean: [0.34, 1, 0.4], h: 1.65, n: 8, hue: 0.15 },
  { at: [-4.05, 0.02, 0.75], lean: [-0.25, 1, 0.2], h: 0.95, n: 7, hue: 0.2 },
  { at: [4.1, 0.02, 0.8], lean: [0.2, 1, 0.25], h: 1.0, n: 7, hue: 0.8 },
  { at: [1.35, 0.02, 4.62], lean: [0.25, 1, 0.1], h: 0.55, n: 6, hue: 0.65 },
  { at: [-2.95, 0.02, 3.72], lean: [-0.2, 1, 0.2], h: 0.7, n: 6, hue: 0.95 },
  { at: [-3.6, 0.3, -3.35], lean: [-0.4, 1, -0.2], h: 1.1, n: 6, hue: 0.4 },
  { at: [3.65, 0.3, -3.3], lean: [0.4, 1, -0.25], h: 1.15, n: 6, hue: 0.6 },
];
function buildCrystals(b: Bin, m: ManaMaterials) {
  const cols = columns();
  CLUSTERS.forEach((c, i) => {
    const at = v3(...c.at), col = cols.reduce((p, q) => (Math.hypot(q.x - at.x, q.z - at.z) < Math.hypot(p.x - at.x, p.z - at.z) ? q : p));
    // Auf dem Fels sitzen die Kristalle auf dem Kopf der nächsten Säule
    if (i < 5 || i > 8) at.set(col.x, col.h - 0.05, col.z);
    cluster(b, m, at, v3(...c.lean), c.h, c.n, c.hue, i * 37 + 5);
  });
  // Einzelne Triebe zwischen den Säulen und an den Stufen
  for (const c of cols) if (hash01(c.seed + 77) > 0.72 && Math.abs(c.x) > 0.9 && !b.far) {
    const s = rnd(c.seed + 5, 0.16, 0.4), out = v3(c.x * 0.2, 1, 0.35), hue = hash01(c.seed + 6);
    for (let k = 0; k < 3; k++) b.crystal(m.crystal, v3(c.x + rnd(c.seed + k, -0.14, 0.14), c.h - 0.04, c.z + rnd(c.seed + k + 4, -0.1, 0.16)), out.clone().add(v3(rnd(c.seed + k * 2, -0.5, 0.5), 0, rnd(c.seed + k * 3, -0.3, 0.5))), s * rnd(c.seed + k + 9, 0.6, 1.1), s * 0.14, hue, c.seed + k);
  }
}

// ── Runensteine ─────────────────────────────────────
interface Stele { a: number; r: number; h: number; w: number; lean: number; broken?: boolean }
const STELES: Stele[] = [
  { a: 0.36, r: 4.75, h: 2.35, w: 0.78, lean: 0.01 }, { a: -0.36, r: 4.75, h: 2.35, w: 0.78, lean: -0.015 },
  { a: 1.0, r: 4.85, h: 1.95, w: 0.7, lean: 0.05 }, { a: -1.0, r: 4.85, h: 1.9, w: 0.7, lean: -0.03 },
  { a: 1.66, r: 4.95, h: 1.75, w: 0.66, lean: -0.06 }, { a: -1.66, r: 4.95, h: 1.2, w: 0.7, lean: 0.05, broken: true },
];
function buildStele(b: Bin, m: ManaMaterials, s: Stele, seed: number) {
  const gold = new THREE.Color(GOLD), D = s.w * 0.44, tint = shade(RUNESTONE[seed % 3], seed, 0.05);
  // Alle Schriftseiten schauen zum Platz vor der Quelle bzw. nach außen; Rückseite trägt ebenfalls Runen
  b.within(frame(pol(s.a, s.r, 0), s.a, 0, s.lean), () => {
    b.moss = 0.6;
    b.boxAt(m.stone, v3(0, 0.09, 0), s.w + 0.42, 0.24, D + 0.44, 0.06, shade(CARVED[seed % 4], seed + 1, 0.08), 0, { wear: 0.2, foot: 0.1 });
    b.boxAt(m.stone, v3(0, 0.28, 0), s.w + 0.2, 0.18, D + 0.22, 0.05, shade(CARVED[(seed + 2) % 4], seed + 2, 0.06), 0, { wear: 0.22 });
    b.moss = 0.35;
    const y0 = 0.36, H = s.h - y0, taper = (t: number) => 1 - 0.16 * t;
    const topY = (x: number) => (s.broken ? 0.16 * Math.sin(x * 5 + 1) + x * 0.55 : 0.2 * Math.sqrt(Math.max(0, 1 - Math.pow(x / (s.w * 0.52), 2))) - 0.1);
    b.within(frame(v3(0, y0 + H / 2, 0)), () => b.box(m.stone, s.w, H, D, 0.055, tint, {
      seed, div: [8, 10, 3], wear: 0.16, foot: 0.3,
      warp: (p) => {
        const t = clamp(p.y / H + 0.5, 0, 1), k = taper(t), rough = (noise(p.x * 3.4 + seed * 9, p.y * 3.4 + 30, p.z * 3.4 + 30) - 0.5) * 0.05 * (Math.abs(p.x) > s.w * 0.4 || t > 0.93 || s.broken && t > 0.8 ? 1.5 : 0.22);
        return v3(p.x * k * (1 + rough), p.y + topY(p.x) * smoothstep(t, 0.72, 1) + rough * 0.6, p.z * k * (1 + rough * 1.6));
      },
    }));
    b.moss = 0;
    const zAt = (y: number) => (D / 2) * taper(clamp((y - y0) / H, 0, 1)), wAt = (y: number) => s.w * taper(clamp((y - y0) / H, 0, 1));
    // Goldreifen unten, bei den heilen Steinen auch oben, mit Goldkappe
    const hoop = (y: number, h: number) => b.boxAt(m.gold, v3(0, y, 0), wAt(y) + 0.05, h, 2 * zAt(y) + 0.05, 0.02, gold);
    hoop(y0 + 0.13, 0.1);
    const top = s.broken ? s.h - 0.42 : s.h - 0.3;
    if (!s.broken) hoop(top, 0.09);
    for (const side of [1, -1]) b.within(frame(v3(0, 0, 0), side > 0 ? 0 : Math.PI), () => {
      const slope = Math.atan((0.16 * D) / 2 / H), lo = y0 + 0.27, hi = top - 0.12, n = s.broken ? 2 : Math.max(3, Math.round((hi - lo) / 0.38));
      // Goldrahmen
      const bar = (x: number, y: number, w: number, h: number) => b.within(frame(v3(x, y, zAt(y) + 0.003), 0, -slope), () => b.box(m.gold, w, h, 0.03, 0.011, gold, { inlay: true }));
      const inner = s.w * 0.33;
      for (const q of [-1, 1]) bar(q * inner, (lo + hi) / 2, 0.035, hi - lo);
      if (!s.broken) bar(0, hi, inner * 2 + 0.035, 0.035);
      bar(0, lo, inner * 2 + 0.035, 0.035);
      b.self = 1.3;
      for (let i = 0; i < n; i++) {
        const y = lerp(lo, hi, (i + 0.5) / n);
        b.within(frame(v3(0, y, zAt(y) + 0.004), 0, -slope), () => rune(b, m.gem, Math.min(0.3, ((hi - lo) / n) * 0.74), new THREE.Color(0xffb63c), seed * 17 + i + side));
      }
      b.self = 0;
      if (!s.broken) {
        // Rundes Goldmedaillon mit Kristallauge über dem Reif
        b.within(frame(v3(0, top + 0.155, zAt(top) + 0.0), 0, Math.PI / 2 - slope), () => b.lathe(m.gold, [[0.105, -0.01], [0.105, 0.02], [0.085, 0.032], [0.062, 0.022], [0.001, 0.022]], 20, () => gold));
        b.self = 1.2;
        b.rock(m.gem, v3(0, top + 0.155, zAt(top) + 0.024), 0.05, 0.05, 0.026, CYAN, 3, 0, 12, 6);
        b.self = 0;
      }
    });
    // Schein der goldenen Runen auf dem Stein selbst
    for (const side of [1, -1]) for (const y of [0.36, 0.72]) b.emit(v3(0, s.h * y, side * 0.62), new THREE.Color(0xffa848), 0.16);
    if (s.broken) {
      // Abgebrochenes Stück liegt daneben
      b.moss = 0.5;
      b.within(frame(v3(0.3, 0.17, 0.58), 0.7, 0.12, 0.2), () => b.box(m.stone, 0.56, 0.3, 0.44, 0.06, tint, { seed: seed + 3, div: [4, 2, 3], warp: (p) => p.multiplyScalar(1 + (noise(p.x * 4 + 60, p.y * 4 + 60, p.z * 4 + 60) - 0.5) * 0.3) }));
      b.rock(m.stone, v3(-0.32, 0.07, 0.58), 0.14, 0.1, 0.12, tint, seed + 5);
      b.moss = 0;
    }
  });
}

// ── Pflanzen und Boden ──────────────────────────────
function fern(b: Bin, m: ManaMaterials, x: number, z: number, size: number, seed: number) {
  const n = b.far ? 5 : 9, pairs = b.far ? 1 : 11;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rnd(seed + i, -0.3, 0.3), L = size * rnd(seed + i * 3, 0.75, 1.15), rise = rnd(seed + i * 5, 0.65, 1.0), d = v3(Math.sin(a), 0, Math.cos(a)), side = v3(d.z, 0, -d.x);
    const at = (t: number) => v3(x, 0.02, z).addScaledVector(d, L * (0.08 + 0.92 * t)).setY(0.02 + L * rise * (1.5 * t - 1.25 * t * t));
    const c = shade(hash01(seed + i * 7) > 0.5 ? 0x5fae62 : 0x4a9a68, seed + i, 0.14), nn = v3(0, 1, 0).addScaledVector(d, 0.3).normalize();
    const tri = (p: V, q: V, r: V, s0: number, s1: number) => { b.vertex(m.plant, p, nn, 0, 0, c, s0); b.vertex(m.plant, q, nn, 0, 0, c, s0); b.vertex(m.plant, r, nn, 0, 0, c, s1); };
    if (b.far) { const w = L * 0.16, mid = at(0.5); tri(at(0), mid.clone().addScaledVector(side, w), at(1), 0.6, 1.1); tri(at(0), at(1), mid.clone().addScaledVector(side, -w), 0.8, 0.9); continue; }
    for (let k = 0; k < 6; k++) { const p = at(k / 6), q = at((k + 1) / 6), w = size * 0.012; tri(p.clone().addScaledVector(side, -w), p.clone().addScaledVector(side, w), q, 0.6, 0.8); }
    for (let k = 0; k < pairs; k++) {
      const t = 0.12 + (k / pairs) * 0.86, p = at(t), dir = at(Math.min(1, t + 0.05)).sub(p).normalize(), w = L * 0.27 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.22 + 0.76 * t)), 0.8);
      for (const s of [-1, 1]) tri(p.clone().addScaledVector(dir, -L * 0.026), p.clone().addScaledVector(dir, L * 0.034), p.clone().addScaledVector(side, s * w).addScaledVector(dir, w * 0.5).add(v3(0, -w * 0.25, 0)), 0.72 + 0.2 * t, 1.12);
    }
  }
}
function tuft(b: Bin, m: ManaMaterials, x: number, z: number, size: number, seed: number, flower?: number) {
  const n = b.far ? 3 : 7;
  for (let i = 0; i < n; i++) {
    const a = hash01(seed + i) * TAU, h = size * rnd(seed + i + 20, 0.6, 1.2), lean = h * rnd(seed + i + 40, 0.2, 0.6), d = v3(Math.sin(a), 0, Math.cos(a)), s = v3(d.z, 0, -d.x).multiplyScalar(size * 0.075);
    const p = v3(x, 0.01, z).addScaledVector(d, size * 0.12), mid = p.clone().addScaledVector(d, lean * 0.35).setY(h * 0.6), top = p.clone().addScaledVector(d, lean).setY(h), nn = v3(0, 1, 0).addScaledVector(d, 0.35).normalize();
    const c = shade(hash01(seed + i + 60) > 0.6 ? 0x9cc060 : 0x68a24e, seed + i, 0.15), put = (q: V, k: number) => b.vertex(m.plant, q, nn, 0, 0, c, k);
    const l = p.clone().sub(s), r = p.clone().add(s), ml = mid.clone().addScaledVector(s, -0.7), mr = mid.clone().addScaledVector(s, 0.7);
    put(l, 0.55); put(r, 0.55); put(mr, 0.9); put(l, 0.55); put(mr, 0.9); put(ml, 0.9); put(ml, 0.9); put(mr, 0.9); put(top, 1.1);
    if (flower !== undefined && i < 4 && !b.far) {
      const fc = shade(flower, seed + i, 0.08), R = size * 0.15;
      b.self = 0.5;
      for (let k = 0; k < 5; k++) {
        const e = (t: number) => top.clone().add(v3(Math.sin((t / 5) * TAU) * R, 0.012, Math.cos((t / 5) * TAU) * R));
        b.vertex(m.plant, top, nn, 0, 0, new THREE.Color(0xfff0b0)); b.vertex(m.plant, e(k + 0.1), nn, 0, 0, fc); b.vertex(m.plant, e(k + 0.9), nn, 0, 0, fc);
      }
      b.self = 0;
    }
  }
}
function mushroom(b: Bin, m: ManaMaterials, x: number, y: number, z: number, h: number, hue: number, seed: number) {
  const R = h * rnd(seed, 0.42, 0.6), cap = hueColor(hue).lerp(new THREE.Color(0xff8ae0), hue > 0.7 ? 0.35 : 0), stem = new THREE.Color(0xe8e4f4), lx = rnd(seed + 1, -0.22, 0.22), lz = rnd(seed + 2, -0.22, 0.22);
  b.within(frame(v3(x, y, z), 0, lz, lx), () => {
    b.self = 0.28;
    b.lathe(m.gem, [[h * 0.10, 0], [h * 0.065, h * 0.3], [h * 0.06, h * 0.7]], 7, () => stem);
    b.self = 0.8;
    b.lathe(m.gem, [[h * 0.05, h * 0.68], [R * 0.9, h * 0.62], [R, h * 0.66], [R * 0.94, h * 0.76], [R * 0.66, h * 0.92], [R * 0.3, h * 0.99], [0.001, h]], 12, (k) => (k < 2 ? stem.clone().lerp(cap, 0.4) : cap.clone().multiplyScalar(k === 2 ? 1.15 : 0.95)));
    if (!b.far) for (let i = 0; i < 4; i++) {
      const a = i * 2.4 + seed, t = 0.35 + 0.1 * (i % 3);
      b.rock(m.gem, pol(a, R * (0.42 + 0.1 * (i % 2)), h * (0.975 - t * 0.2)), R * 0.1, R * 0.04, R * 0.1, new THREE.Color(0xf4fbff), i, 0, 5, 2);
    }
    b.self = 0;
  });
}

const rim = (a: number) => 5.45 + 0.22 * Math.sin(a * 3 + 0.7) + (noise(Math.cos(a) * 3 + 20, Math.sin(a) * 3 + 20) - 0.5) * 0.5;
function buildGround(b: Bin, m: ManaMaterials) {
  const earth = new THREE.Color(0x9a8a74), mossA = new THREE.Color(0x7ba650), mossB = new THREE.Color(0x5d9468), pale = new THREE.Color(0xb9ac98);
  b.grid(m.soil, range(0, TAU, b.far ? 48 : 120), range(0, 1, b.far ? 9 : 34), (a, t) => {
    const r = lerp(5.93, 0.6, t), x = Math.sin(a) * r, z = Math.cos(a) * r, n1 = noise(x * 0.9 + 40, z * 0.9 + 40), n2 = noise(x * 2.6 + 60, z * 2.6 + 60), n3 = noise(x * 7 + 80, z * 7 + 80);
    const c = earth.clone().lerp(pale, smoothstep(n2, 0.5, 0.9) * 0.6).lerp(n1 > 0.5 ? mossA : mossB, smoothstep(n1 * 0.6 + n2 * 0.4 + n3 * 0.16, 0.42, 0.66) * 0.9);
    const bed = Math.exp(-Math.pow((x - streamX(z)) / 0.5, 2)) * smoothstep(z, 2.6, 3.2);
    c.lerp(new THREE.Color(0x6c7488), bed * 0.8);
    const near = smoothstep(Math.hypot(x, z - CZ), 3.3, 3.95), edge = rim(a) + bed * 0.4 - r + (n2 - 0.5) * 0.7 + (n3 - 0.5) * 0.3;
    return { p: v3(x, 0.022 + 0.02 * t, z), uv: [x / 1.3, z / 1.3], c, s: 0.66 + 0.34 * near, a: smoothstep(edge, -0.05, 0.5) };
  }, { closed: true });

  const cols = columns(), poolD = (x: number, z: number) => Math.hypot(x, z - CZ);
  const free = (x: number, z: number, pad = 0) => poolD(x, z) > 3.6 + pad && Math.abs(x - streamX(z)) > (z > 2.5 ? 0.62 + pad : 0) && !cols.some((c) => Math.hypot(c.x - x, c.z - z) < COL_R + 0.05 + pad) && !STELES.some((s) => { const p = pol(s.a, s.r, 0); return Math.hypot(p.x - x, p.z - z) < 0.62 + pad; });

  // Unregelmäßige alte Platten rund um die Stufen
  b.moss = 0.75;
  const plates: Array<[number, number, number]> = [];
  for (let i = 0; i < 260; i++) {
    const a = hash01(i * 3 + 900) * TAU, r = 3.72 + Math.pow(hash01(i * 3 + 901), 1.5) * 1.7, x = Math.sin(a) * r, z = CZ + Math.cos(a) * r, s = rnd(i * 3 + 902, 0.17, 0.33) * (1.15 - (r - 3.7) * 0.2);
    if (!free(x, z, s * 0.75) || Math.hypot(x, z) + s > 5.4 || plates.some(([px, pz, ps]) => Math.hypot(px - x, pz - z) < ps + s + 0.02)) continue;
    plates.push([x, z, s]);
    const nC = 7, seed = i * 7, tint = shade(CARVED[i % 4], i + 500, 0.12), ang = range(0, nC, nC).map((k) => ((k + rnd(seed + (k % nC), -0.25, 0.25)) / nC) * TAU);
    b.grid(m.stone, range(0, nC, nC), b.far ? [0, 2, 3] : [0, 1, 2, 3], (k, j) => {
      const rr = s * rnd(seed + (k % nC) + 20, 0.9, 1.15) * [1, 1, 0.86, 0][j], aa = ang[k % nC] + (k === nC ? TAU : 0);
      return { p: v3(x + Math.sin(aa) * rr, [0, 0.055, 0.075, 0.072][j] + rnd(seed, -0.01, 0.015), z + Math.cos(aa) * rr), uv: [(x + Math.sin(aa) * rr) / TILE, (z + Math.cos(aa) * rr) / TILE], c: tint, s: [0.55, 1.1, 1.12, 1][j] };
    }, { closed: true });
  }
  // Einfassung des Bachs aus Flusssteinen
  for (const s of [-1, 1]) for (let z = 3.3, i = 0; z < 5.6; z += rnd(i * 5 + s, 0.2, 0.32), i++) {
    const k = rnd(i * 9 + s * 3, 0.10, 0.2);
    b.rock(m.stone, v3(streamX(z) + s * (0.5 + rnd(i + s * 7, -0.03, 0.07)), k * 0.28, z), k * 1.05, k * 0.72, k, shade(CARVED[(i + 1) % 4], i * 3 + s, 0.12), i * 11 + s, 0.22, 10, 6);
  }
  // Kiesel
  if (!b.far) for (let i = 0; i < 90; i++) {
    const a = hash01(i * 3 + 1) * TAU, r = 3.6 + hash01(i * 3 + 2) * 2, x = Math.sin(a) * r, z = Math.cos(a) * r, k = 0.025 + Math.pow(hash01(i * 3 + 3), 3) * 0.08;
    if (free(x, z)) b.rock(m.stone, v3(x, k * 0.3 + 0.02, z), k * 1.2, k * 0.7, k, shade(CARVED[i % 4], i, 0.15), i, 0.2, 6, 4);
  }
  b.moss = 0;

  // Farne: am Fels dicht, sonst locker am Rand
  const ferns: Array<[number, number, number]> = [[-3.45, 0.75, 0.62], [3.35, 0.95, 0.58], [-4.75, -0.1, 0.66], [4.85, 0.0, 0.62], [-4.95, -1.55, 0.6], [5.0, -1.5, 0.56], [-4.55, 1.85, 0.5], [4.6, 1.95, 0.52], [2.55, 3.75, 0.46], [-2.2, 4.25, 0.5], [2.75, 4.35, 0.36], [-3.65, 3.2, 0.44], [1.95, 5.05, 0.34], [-1.25, 5.1, 0.36], [-4.35, -2.9, 0.5], [4.45, -2.95, 0.5], [-2.0, -5.0, 0.5], [2.1, -5.05, 0.5], [0.6, -5.35, 0.4]];
  ferns.forEach(([x, z, s], i) => fern(b, m, x, z, s, i * 23 + 3));
  // Leuchtpilze in Gruppen
  const groups: Array<[number, number, number]> = [[-3.75, 1.35, 0.2], [3.75, 1.5, 0.85], [-1.05, 4.35, 0.75], [0.95, 3.95, 0.1], [-4.9, 0.55, 0.9], [4.95, 0.75, 0.2], [2.35, 4.75, 0.9], [-2.55, 4.7, 0.15], [-3.3, 0.4, 0.6], [4.3, -1.55, 0.7], [-4.3, -1.45, 0.3]];
  groups.forEach(([x, z, hue], i) => {
    for (let k = 0; k < (b.far ? 2 : 7); k++) {
      const a = k * 2.4 + i, r = 0.04 + 0.075 * Math.sqrt(k) * 1.3;
      mushroom(b, m, x + Math.sin(a) * r, 0.02, z + Math.cos(a) * r, rnd(i * 9 + k, 0.1, 0.3) * (k === 0 ? 1.25 : 0.85), clamp(hue + rnd(i + k * 3, -0.12, 0.12), 0, 1), i * 13 + k);
    }
    b.emit(v3(x, 0.32, z), hueColor(hue), 0.05);
  });
  // Gras und Blumen
  for (let i = 0; i < 210; i++) {
    const a = hash01(i * 5 + 700) * TAU, r = i % 4 === 0 ? rnd(i, 3.7, 5) : rim(a) - 0.4 + hash01(i * 5 + 701) * 0.7, x = Math.sin(a) * r, z = Math.cos(a) * r, f = hash01(i * 5 + 702);
    if (!free(x, z) || r > 5.62) continue;
    tuft(b, m, x, z, rnd(i * 5 + 703, 0.13, 0.32), i * 11, f > 0.88 ? 0xb890ff : f > 0.76 ? 0x8fe8ff : f > 0.7 ? 0xffffff : undefined);
  }
}

// ── Schöpfplatz des Weisen ──────────────────────────
function buildScoop(b: Bin, m: ManaMaterials) {
  const gold = new THREE.Color(GOLD);
  b.within(frame(pol(0.98, 3.18, 0).add(v3(0, 0.17, CZ)), 0.98), () => {
    b.moss = 0.2;
    b.lathe(m.stone, [[0.34, 0], [0.34, 0.09], [0.3, 0.12], [0.2, 0.17], [0.17, 0.24], [0.17, 0.62], [0.21, 0.68], [0.33, 0.73]], 20, (k) => shade(CARVED[2], 3, 0).multiplyScalar(k < 2 ? 0.9 : 1));
    b.lathe(m.stone, [[0.33, 0.73], [0.37, 0.75], [0.37, 0.81], [0.35, 0.83], [0.001, 0.83]], 24, () => shade(CARVED[2], 4, 0).multiplyScalar(1.1));
    b.moss = 0;
    b.lathe(m.gold, [[0.172, 0.4], [0.185, 0.41], [0.185, 0.46], [0.172, 0.47]], 20, () => gold);
    b.lathe(m.gold, [[0.37, 0.765], [0.38, 0.77], [0.38, 0.79], [0.37, 0.795]], 28, () => gold);
    // Drei Phiolen mit Mana, eine goldene Schale
    const flask = (x: number, z: number, h: number, hue: number) => b.within(frame(v3(x, 0.83, z)), () => {
      b.self = 0.8;
      b.lathe(m.gem, [[0.01, 0], [h * 0.26, 0.004], [h * 0.31, h * 0.12], [h * 0.3, h * 0.3], [h * 0.2, h * 0.48]], 14, () => hueColor(hue));
      b.self = 0.2;
      b.lathe(m.gem, [[h * 0.2, h * 0.48], [h * 0.1, h * 0.6], [h * 0.085, h * 0.82], [h * 0.12, h * 0.85], [h * 0.11, h * 0.88]], 14, () => new THREE.Color(0xcfe6f4));
      b.self = 0;
      b.lathe(m.stone, [[h * 0.085, h * 0.86], [h * 0.095, h], [0.001, h]], 9, () => new THREE.Color(0xc49a68));
      b.lathe(m.gold, [[h * 0.1, h * 0.58], [h * 0.125, h * 0.6], [h * 0.1, h * 0.64]], 12, () => gold);
    });
    flask(-0.17, 0.09, 0.27, 0.05); flask(0.0, -0.17, 0.34, 0.8); flask(-0.2, -0.13, 0.22, 0.5);
    b.within(frame(v3(0.14, 0.83, 0.08)), () => {
      b.lathe(m.gold, [[0.06, 0], [0.05, 0.015], [0.1, 0.05], [0.125, 0.09], [0.115, 0.09], [0.09, 0.055]], 20, () => gold);
      b.self = 1.2;
      b.lathe(m.gem, [[0.108, 0.076], [0.001, 0.078]], 16, () => CYAN);
      b.self = 0;
    });
    b.emit(v3(0, 1.15, 0), CYAN, 0.03);
  });
}

// ── Schwebender Kristall ────────────────────────────
function floatingCrystal(m: ManaMaterials, far: boolean): THREE.Group {
  const g = new THREE.Group(), core = new Bin(far, m.gold), gold = new THREE.Color(GOLD);
  g.name = 'schwebt';
  core.crystal(m.crystal, v3(0, 0, 0), v3(0, 1, 0), 0.98, 0.35, 0.38, 77, true);
  const cg = core.build([]);
  cg.name = 'kern';
  g.add(cg);
  // Zwei Goldringe mit Runen, gegeneinander geneigt
  [[0.86, 0.10, 'ring1'], [1.14, 0.085, 'ring2']].forEach(([R, w, name], q) => {
    const b = new Bin(far, m.gold), r = R as number, h = w as number, seg = far ? 20 : 64;
    b.emit(v3(0, 0, 0), hueColor(0.3), 0.55);
    b.grid(m.gold, range(0, TAU, seg), range(0, 8, 8), (a, k) => {
      const [dr, dy] = [[-1, -0.7], [-0.7, -1], [0.7, -1], [1, -0.7], [1, 0.7], [0.7, 1], [-0.7, 1], [-1, 0.7], [-1, -0.7]][k];
      return { p: pol(a, r + dr * 0.02, dy * h * 0.5), uv: [a, k * 0.03], c: gold };
    }, { closed: true });
    const n = q ? 22 : 16;
    b.self = 1.2;
    if (!far) for (let i = 0; i < n; i++) for (const s of [1, -1]) {
      const a = (i / n) * TAU;
      b.within(frame(pol(a, r + s * 0.021, 0), a + (s < 0 ? Math.PI : 0)), () => rune(b, m.gem, h * 0.66, CYAN.clone(), i * 5 + q));
    }
    b.self = 0;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      b.within(frame(pol(a, r, 0), a), () => b.box(m.gold, 0.1, h * 1.5, 0.075, 0.02, gold));
      b.crystal(m.crystal, pol(a, r + 0.03, 0), pol(a, 1, 0), 0.13, 0.035, q ? 0.8 : 0.1, i + 3);
    }
    const rg = b.build([]);
    rg.name = name as string;
    g.add(rg);
  });
  // Splitter, die den Kristall umkreisen
  const s = new Bin(far, m.gold);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + rnd(i, -0.2, 0.2), h = rnd(i + 5, 0.09, 0.2);
    s.crystal(m.crystal, pol(a, rnd(i + 9, 1.32, 1.58), rnd(i + 3, -0.5, 0.55)), v3(rnd(i, -0.6, 0.6), 1, rnd(i + 1, -0.6, 0.6)), h, h * 0.32, hash01(i + 2), i * 9 + 2, true);
  }
  const sg = s.build([]);
  sg.name = 'splitter';
  g.add(sg);
  return g;
}

// ── Nebel und Licht ─────────────────────────────────
function buildEffects(m: ManaMaterials, few: boolean): THREE.Group {
  const g = new THREE.Group(), mist: MistPuff[] = [], glow: GlowMote[] = [], n = (k: number) => Math.ceil(few ? k * 0.4 : k);
  // Dampf über dem Becken
  for (let i = 0; i < n(16); i++) { const p = pol(i * 2.4, 0.3 + 1.35 * Math.sqrt(hash01(i + 1)), 0.95); mist.push({ x: p.x, y: p.y, z: p.z + CZ, size: rnd(i, 1.1, 1.7), flat: 0.55, rise: 0.75, drift: 0.35, speed: rnd(i + 3, 0.06, 0.1), alpha: 0.27, hue: hash01(i + 9) }); }
  // Gischt am Fuß der Fälle
  for (let i = 0; i < n(8); i++) mist.push({ x: rnd(i, -0.5, 0.5), y: 0.85, z: -0.72 + rnd(i + 1, -0.1, 0.25), size: rnd(i + 2, 0.7, 1.1), flat: 0.8, rise: 0.6, drift: 0.35, speed: 0.16, alpha: 0.26, hue: 0.1 });
  for (let i = 0; i < n(5); i++) mist.push({ x: rnd(i, -0.5, 0.5), y: 1.98, z: -1.95 + rnd(i + 1, -0.1, 0.2), size: rnd(i + 2, 0.6, 0.9), flat: 0.8, rise: 0.45, drift: 0.25, speed: 0.15, alpha: 0.24, hue: 0.15 });
  for (let i = 0; i < n(4); i++) mist.push({ x: rnd(i, -0.2, 0.2), y: 0.2, z: 3.35 + rnd(i + 1, -0.1, 0.15), size: rnd(i + 2, 0.5, 0.75), flat: 0.7, rise: 0.35, drift: 0.2, speed: 0.17, alpha: 0.24, hue: 0.1 });
  // Bodennebel, der zwischen den Steinen hervorkriecht
  for (let i = 0; i < n(26); i++) { const p = pol(i * 2.4 + 0.5, rnd(i * 3, 3.3, 4.6), 0.3); mist.push({ x: p.x, y: 0.3, z: p.z, size: rnd(i * 3 + 1, 1.5, 2.5), flat: 0.34, rise: 0.18, drift: 0.55, speed: rnd(i + 5, 0.035, 0.06), alpha: 0.33, hue: hash01(i * 7 + 2) }); }
  // Schleier auf den Säulen
  for (let i = 0; i < n(8); i++) mist.push({ x: rnd(i * 3, -2.6, 2.6), y: rnd(i, 2.2, 3.4), z: rnd(i + 1, -4.2, -3), size: rnd(i + 2, 1.2, 1.9), flat: 0.4, rise: 0.4, drift: 0.4, speed: 0.05, alpha: 0.24, hue: hash01(i + 5) });

  const cols = columns();
  CLUSTERS.forEach((c, i) => {
    const at = v3(...c.at);
    if (i < 5 || i > 8) at.y = cols.reduce((p, q) => (Math.hypot(q.x - at.x, q.z - at.z) < Math.hypot(p.x - at.x, p.z - at.z) ? q : p)).h;
    const mid = at.clone().addScaledVector(v3(...c.lean).normalize(), c.h * 0.5), color = hueColor(c.hue).getHex();
    glow.push({ x: mid.x, y: mid.y, z: mid.z, size: c.h * 2.1, alpha: 0.42, color });
    for (let k = 0; k < n(5); k++) glow.push({ x: mid.x + rnd(i * 9 + k, -0.4, 0.4) * c.h * 0.6, y: mid.y - c.h * 0.2, z: mid.z + rnd(i * 7 + k + 3, -0.4, 0.4) * c.h * 0.6, size: rnd(k + i, 0.07, 0.15), rise: rnd(k * 3 + i, 1.1, 2.4), speed: rnd(k * 5 + i, 0.07, 0.15), alpha: 1.0, color });
  });
  glow.push({ x: 0, y: FLOAT_Y, z: CZ, size: 3.2, alpha: 0.42, color: hueColor(0.3).getHex() });
  glow.push({ x: 0, y: WATER_Y + 0.4, z: CZ, size: 4.6, alpha: 0.26, color: hueColor(0.2).getHex() });
  for (let i = 0; i < n(26); i++) { const p = pol(i * 2.4, 1.7 * Math.sqrt(hash01(i + 50)), WATER_Y); glow.push({ x: p.x, y: p.y, z: p.z + CZ, size: rnd(i + 7, 0.06, 0.14), rise: rnd(i + 8, 1.0, 2.6), speed: rnd(i + 9, 0.08, 0.16), alpha: 1.0, color: hueColor(hash01(i + 11)).getHex() }); }
  g.add(mistMesh(m.u, mist, 7), glowMesh(m.u, glow, 8));
  return g;
}

/** Das ganze Modell; `far` = einfache Fassung für die Ferne. */
export function manaquelleModel(kit: BauKit, far = false): THREE.Group {
  const m = manaMaterials(kit), b = new Bin(far, m.gold), g = new THREE.Group();
  b.within(frame(v3(0, FLOAT_Y, CZ)), () => b.emit(v3(0, 0, 0), hueColor(0.35), 0.42));
  buildGround(b, m);
  buildRock(b, m);
  buildBasin(b, m);
  buildWater(b, m);
  buildCrystals(b, m);
  STELES.forEach((s, i) => buildStele(b, m, s, i + 1));
  buildScoop(b, m);
  g.add(b.build([m.soil, m.water]));
  const f = floatingCrystal(m, far);
  f.position.set(0, FLOAT_Y, CZ);
  g.add(f, buildEffects(m, far || kit.lowPower));
  return g;
}

/** Licht der Quelle an die Tageszeit anpassen (die Karte tut das einmal beim Öffnen). */
export function setManaquelleDaylight(kit: BauKit, day: DaylightState) {
  setMystikDaylight(manaMaterials(kit).u, day);
}

/** Manaquelle fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. */
export function buildManaquelle(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  setManaquelleDaylight(kit, daylight);
  const model = new DetailModel(kit, 'manaquelle', (far) => manaquelleModel(kit, far), 55), u = manaMaterials(kit).u;
  live(model);
  const g = new THREE.Group();
  g.add(model);
  anims.push((t) => {
    u.uTime.value = t;
    for (const s of model.parts('schwebt')) s.position.y = FLOAT_Y + 0.07 * Math.sin(t * 0.7);
    for (const s of model.parts('kern')) s.rotation.y = t * 0.22;
    for (const s of model.parts('ring1')) s.rotation.set(0.34 * Math.sin(t * 0.21 + 0.9), t * 0.3, 0.42);
    for (const s of model.parts('ring2')) s.rotation.set(-0.38, -t * 0.2, 0.3 * Math.cos(t * 0.17));
    for (const s of model.parts('splitter')) s.rotation.y = -t * 0.14;
  });
  return g;
}
