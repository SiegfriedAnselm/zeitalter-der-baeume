// Holzturm (Epoche 1, tw_wood): Wehrturm der Urzeit aus rohen Stämmen, Seilbindungen, Fell und Stroh, ohne Metall.
// Die Leiterseite (+Z) zeigt zur Stadtmitte; die Palisade der Mauer läuft entlang X zwischen den vier Pfosten hindurch.
// - Nahfassung: jede Bindung, jeder Pfahl und jedes Strohbündel ist ein eigenes Teil
// - Fernfassung (`far`): gleiche Maße und Farben mit wenigen Flächen und fast nur einem Material (es stehen bis zu 36 Türme)
// Alles ist in Metern gebaut (Standfläche rund 1,8 m Radius, passend zu `TOWER_SIZE`).
import * as THREE from 'three';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { hash01, type BauKit } from './kit';
import {
  bakeTextures, clothTextures, frame, PartBin, partMaterials, pol, range, shade, soft, TAU, tileNoise, tuft, v3,
  type PartMaterials, type TexSet, type V,
} from './teile';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Farben ──────────────────────────────────────────
const BARK = [0xc49a72, 0xb58a64, 0xcfa883];
const PEELED = [0xe6b67c, 0xdca669, 0xefc48e];
const FRESH = 0xffdfae;
const ROPE = 0xf0cb94;
const STRAW = [0xf3c877, 0xe8b665, 0xfbd894, 0xd9a35a];
const OCHRE = 0xc4512c;
const BONE = 0xecdab6;
const STONE = [0xd6bf9c, 0xc4b092, 0xe2c698, 0xb8a78e];

// ── Maße ────────────────────────────────────────────
const POST_TOP = 7.12;
const DECK = 4.72;
const RIM = 1.66;
const EAVE = 6.82;
const APEX = 9.15;
const EAVE_W = 2.12;
const HATCH = { x: 0.4, z0: -0.82, z1: 0.34 };
const postAt = (sx: number, sz: number, y: number): V => {
  const k = lerp(1.22, 1.0, y / POST_TOP);
  return v3(sx * k, y, sz * k);
};
const postR = (y: number) => lerp(0.175, 0.125, y / POST_TOP);

// ── Material ────────────────────────────────────────

/** Borke: grobe, senkrecht gestreckte Schollen mit Rissen; hell und neutral, Farbe aus den Vertex-Farben. */
function barkTextures() {
  return bakeTextures(512, 5, (u, v, o) => {
    const uu = u + (tileNoise(u, v, 9, 10, 71) - 0.5) * 0.07;
    const plates = Math.min(Math.abs(tileNoise(uu, v, 17, 5, 72) - 0.5) * 2.4, Math.abs(tileNoise(uu + 0.31, v, 26, 9, 69) - 0.5) * 3.4);
    const fine = tileNoise(uu, v, 44, 14, 73), grain = tileNoise(u, v, 150, 60, 74);
    const crack = 1 - smoothstep(plates, 0.02, 0.3);
    const k = 0.84 + fine * 0.2 + grain * 0.1 - crack * 0.38;
    o.r = 246 * k; o.g = 238 * k * (1 - crack * 0.05); o.b = 228 * k * (1 - crack * 0.1);
    o.h = (1 - crack) * 0.8 + fine * 0.35 + grain * 0.12;
    o.rough = 0.95;
  });
}
/** Hirnholz mit Jahresringen und Trockenrissen, Mitte = (0,5 | 0,5). */
function endTextures() {
  return bakeTextures(256, 2.4, (u, v, o) => {
    const x = u - 0.5, y = v - 0.5, a = Math.atan2(y, x);
    const r = Math.hypot(x, y) * (1 + (tileNoise(u, v, 5, 5, 75) - 0.5) * 0.18) * 2;
    const ring = 0.5 + 0.5 * Math.sin(r * 44 + tileNoise(u, v, 9, 9, 76) * 2);
    const ray = Math.pow(Math.abs(Math.cos(a * 2.5 + 0.7)), 60) * smoothstep(r, 0.12, 0.3) * (1 - smoothstep(r, 0.7, 0.95));
    const k = 0.98 - ring * 0.13 - ray * 0.4 - smoothstep(r, 0.86, 1) * 0.22 - (1 - smoothstep(r, 0, 0.12)) * 0.2;
    o.r = 250 * k; o.g = 240 * k; o.b = 220 * k;
    o.h = ring * 0.3 - ray * 0.8;
    o.rough = 0.9;
  });
}
/** Gedrehtes Seil: schräge Litzen, U um das Seil, V entlang. */
function ropeTextures() {
  return bakeTextures(128, 3, (u, v, o) => {
    const s = Math.abs(Math.sin((u * 2 + v * 2) * Math.PI));
    const f = tileNoise(u + v, v - u, 40, 40, 77);
    const k = 0.58 + Math.pow(s, 0.6) * 0.38 + (f - 0.5) * 0.16;
    o.r = 250 * k; o.g = 243 * k; o.b = 228 * k;
    o.h = s * 1.4 + f * 0.25;
    o.rough = 0.95;
  });
}
/** Stroh: dicht liegende Halme entlang V. */
function strawTextures() {
  return bakeTextures(512, 3.4, (u, v, o) => {
    const uu = u + (tileNoise(u, v, 8, 6, 78) - 0.5) * 0.05;
    const a = tileNoise(uu, v, 110, 5, 79), b = tileNoise(uu + v * 0.03, v, 60, 7, 80);
    const gap = smoothstep(b, 0.7, 0.95);
    const k = 0.74 + a * 0.32 - gap * 0.3;
    o.r = 250 * k; o.g = 243 * k; o.b = 225 * k * (1 - gap * 0.1);
    o.h = a * 0.8 - gap * 0.8;
    o.rough = 0.92;
  });
}

interface TurmMaterials extends Pick<PartMaterials, 'wood' | 'stone' | 'soil' | 'plant'> {
  parts: PartMaterials;
  bark: THREE.Material; end: THREE.Material; rope: THREE.Material; straw: THREE.Material; hide: THREE.Material; flame: THREE.Material;
}
const nearCache = new WeakMap<BauKit, TurmMaterials>();

function turmMaterials(kit: BauKit, far: boolean): TurmMaterials {
  const parts = partMaterials(kit), { wood, stone, soil, plant } = parts;
  // Von weitem trägt ein Material alles: ein Zeichenaufruf für den ganzen Turm plus Boden
  if (far) return { parts, wood, soil, stone: wood, plant: wood, bark: wood, end: wood, rope: wood, straw: wood, hide: wood, flame: wood };
  const hit = nearCache.get(kit);
  if (hit) return hit;
  const std = (tex: TexSet | null, normal: number, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({
      ...(tex ?? {}), normalScale: new THREE.Vector2(normal, normal),
      vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.75, ...o,
    });
  const mats: TurmMaterials = {
    parts, wood, stone, soil, plant,
    bark: std(barkTextures(), 1.1),
    end: std(endTextures(), 0.8),
    rope: std(ropeTextures(), 1),
    straw: std(strawTextures(), 0.9, { side: THREE.DoubleSide }),
    hide: std(clothTextures(), 0.25, { side: THREE.DoubleSide }),
    flame: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
  };
  nearCache.set(kit, mats);
  return mats;
}

// ── Grundteile ──────────────────────────────────────

/** Baut die Teile einer Fassung; `hi` = Nahfassung. */
class TurmBuilder {
  readonly b = new PartBin();
  constructor(readonly m: TurmMaterials, readonly hi: boolean) {}

  /** Rechtwinkliges System um eine Achse (Y = Achse), so dass Flächen aus (sin, cos) nach außen zeigen. */
  private axes(dir: V, ref?: V): [V, V] {
    let r = ref ?? v3(0, 0, 1);
    if (Math.abs(r.dot(dir)) > 0.95) r = v3(1, 0, 0);
    const z = r.clone().addScaledVector(dir, -r.dot(dir)).normalize();
    return [v3(0, 0, 0).crossVectors(dir, z), z];
  }

  disc(at: V, dir: V, r: number, tint: THREE.Color, seg: number, spin: number) {
    const [x, z] = this.axes(dir);
    const p = (k: number) => at.clone().addScaledVector(x, Math.sin((k / seg) * TAU) * r).addScaledVector(z, Math.cos((k / seg) * TAU) * r);
    const uv = (k: number) => [0.5 + Math.sin((k / seg) * TAU + spin) * 0.49, 0.5 + Math.cos((k / seg) * TAU + spin) * 0.49];
    for (let k = 0; k < seg; k++) {
      this.b.vertex(this.m.end, at.clone().addScaledVector(dir, r * 0.04), dir, 0.5, 0.5, tint);
      this.b.vertex(this.m.end, p(k), dir, uv(k)[0], uv(k)[1], tint);
      this.b.vertex(this.m.end, p(k + 1), dir, uv(k + 1)[0], uv(k + 1)[1], tint);
    }
  }

  /**
   * Gewachsener Stamm von `p` nach `q`: leicht krumm, unrund, mit Astansätzen und Hirnholz an den Enden.
   * `point` = Länge der angespitzten Spitze (helles, frisch geschlagenes Holz in Facetten).
   */
  log(p: V, q: V, r0: number, r1: number, o: {
    mat?: THREE.Material; tint: THREE.Color; seed: number; seg?: number; rings?: number; bend?: number; knots?: number;
    stops?: number[]; point?: number; caps?: [boolean, boolean]; paint?: (y: number, a: number) => THREE.Color | null; ground?: boolean;
  }) {
    const { b, m, hi } = this, mat = o.mat ?? m.bark;
    const dir = q.clone().sub(p), len = dir.length();
    dir.divideScalar(len);
    const [x, z] = this.axes(dir), s = o.seed;
    const seg = hi ? o.seg ?? 10 : 5, body = len - (o.point ?? 0);
    const rings = hi ? o.rings ?? Math.max(2, Math.round(len / 0.45)) : 1;
    const bend = hi ? o.bend ?? 0.012 * len : 0, b0 = hash01(s + 1) * TAU;
    const center = (y: number) => {
      const w = Math.sin((y / len) * Math.PI) * bend + Math.sin((y / len) * TAU * 1.5 + s) * bend * 0.3;
      return p.clone().addScaledVector(dir, y).addScaledVector(x, Math.sin(b0) * w).addScaledVector(z, Math.cos(b0) * w);
    };
    const rad = (y: number, a: number) => {
      const r = lerp(r0, r1, y / len);
      return hi ? r * (1 + 0.055 * Math.sin(a * 2 + s) + 0.04 * Math.sin(a * 3 + y * 3.1 + s * 2) + 0.045 * Math.sin(y * 5.3 + s)) : r;
    };
    const wrap = Math.max(1, Math.round((TAU * r0) / 0.55)), u0 = hash01(s + 2), v0 = hash01(s + 3) * 3;
    const ys = [...range(0, body, rings), ...(o.stops ?? [])].sort((e, f) => e - f);
    b.grid(mat, range(0, TAU, seg), ys, (a, y) => {
      const r = rad(y, a), c = o.paint?.(y, a) ?? o.tint;
      return {
        p: center(y).addScaledVector(x, Math.sin(a) * r).addScaledVector(z, Math.cos(a) * r),
        uv: [u0 + (a / TAU) * wrap, v0 + y / 0.9], c,
        s: o.ground ? 0.62 + 0.38 * smoothstep(y, 0, 0.7) : 1,
      };
    }, { closed: true });
    if (o.point) {
      const n = hi ? Math.min(seg, 7) : 4, at = (a: number, y: number, k: number) => {
        const r = rad(body, a) * k;
        return center(y).addScaledVector(x, Math.sin(a) * r).addScaledVector(z, Math.cos(a) * r);
      };
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, y0 = body - (hi ? hash01(s + i * 3) * 0.05 : 0);
        b.quad(m.wood, at(a0, y0, 1.02), at(a1, y0, 1.02), at(a1, len, 0.12), at(a0, len, 0.12), shade(FRESH, s + i, 0.1), 0.5, [hash01(s + i), 0], [0.92, 1.02]);
      }
    }
    const [c0, c1] = o.caps ?? [true, true];
    if (hi && c0 && !o.ground) this.disc(p, dir.clone().negate(), r0 * 0.99, shade(FRESH, s + 8, 0.08).multiplyScalar(0.95), seg, s);
    if (c1 && !o.point) this.disc(center(len), dir, r1 * 0.99, shade(FRESH, s + 9, 0.08), seg, s);
    if (!hi) return;
    for (let i = 0; i < (o.knots ?? 0); i++) {
      // Abgeschlagener Ast: kurzer Stummel mit hellem Schnitt
      const y = len * (0.12 + 0.76 * hash01(s + i * 7 + 20)), a = hash01(s + i * 7 + 21) * TAU, r = rad(y, a);
      const out = x.clone().multiplyScalar(Math.sin(a)).addScaledVector(z, Math.cos(a)).addScaledVector(dir, 0.55).normalize();
      const from = center(y).addScaledVector(out, r * 0.55), kr = r0 * (0.2 + hash01(s + i) * 0.14);
      b.grid(mat, range(0, TAU, 6), [0, 1], (t, k) => {
        const [kx, kz] = this.axes(out), e = from.clone().addScaledVector(out, k * r * 0.95), rr = lerp(kr * 1.6, kr, k);
        return { p: e.addScaledVector(kx, Math.sin(t) * rr).addScaledVector(kz, Math.cos(t) * rr), uv: [t / TAU, k * 0.2], c: o.tint };
      }, { closed: true });
      this.disc(from.clone().addScaledVector(out, r * 0.95), out, kr, shade(FRESH, i + s, 0.1), 6, i);
    }
  }

  /** Schlauch entlang einer Punktreihe (Seil, Horn, Rute); `ref` hält den Querschnitt ruhig. */
  tube(mat: THREE.Material, pts: V[], r: number | ((t: number) => number), ref: V, tint: THREE.Color | ((t: number) => THREE.Color), o: { sides?: number; closed?: boolean; vScale?: number } = {}) {
    const n = pts.length, sides = o.sides ?? 4, total = o.closed ? n : n - 1;
    const len: number[] = [0];
    for (let i = 1; i <= total; i++) len.push(len[i - 1] + pts[i % n].distanceTo(pts[i - 1]));
    this.b.grid(mat, range(0, TAU, sides), range(0, total, total), (a, k) => {
      const i = Math.round(k), at = pts[i % n];
      const prev = o.closed ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)], next = o.closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
      const t = next.clone().sub(prev).normalize(), [x, z] = this.axes(t, ref), rr = typeof r === 'number' ? r : r(k / total);
      return {
        p: at.clone().addScaledVector(x, Math.sin(a) * rr).addScaledVector(z, Math.cos(a) * rr),
        uv: [a / TAU, len[i] * (o.vScale ?? 9)], c: typeof tint === 'function' ? tint(k / total) : tint,
      };
    }, { closed: true });
  }

  /** Wicklung um einen Stamm: `turns` Umläufe ab `at` entlang `dir`. */
  coil(at: V, dir: V, r: number, turns: number, rope = 0.016, seed = 0) {
    if (!this.hi) return;
    const d = dir.clone().normalize(), [x, z] = this.axes(d), n = Math.round(turns * 9), a0 = hash01(seed) * TAU;
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const a = a0 + (i / 9) * TAU, rr = r + rope * 0.7;
      return at.clone().addScaledVector(d, (i / 9 - turns / 2) * rope * 1.95).addScaledVector(x, Math.sin(a) * rr).addScaledVector(z, Math.cos(a) * rr);
    });
    this.tube(this.m.rope, pts, rope, d, shade(ROPE, seed, 0.1), { sides: 4 });
  }

  /**
   * Rechtwinkliger Bund: jede Windung läuft hinter dem Pfosten (d1) entlang und kommt links und rechts über den Riegel (d2).
   * `at` = Berührpunkt, `n` zeigt vom Pfosten (r1) zum Riegel (r2).
   */
  square(at: V, d1: V, r1: number, d2: V, r2: number, n: V, seed: number, strands = 4, rope = 0.017) {
    if (!this.hi) return;
    const A = d1.clone().normalize(), N = n.clone().addScaledVector(A, -n.dot(A)).normalize(), B = d2.clone().addScaledVector(N, -d2.dot(N)).normalize();
    for (let i = 0; i < strands; i++) {
      const off = i * rope * 1.95, R1 = r1 * 1.05 + rope, R2 = r2 * 1.04 + rope, pts: V[] = [];
      const put = (nn: number, a: number, bb: number) => pts.push(at.clone().addScaledVector(N, nn).addScaledVector(A, a).addScaledVector(B, bb));
      for (const s of [-1, 1]) {
        for (const f of range(1, -1, 5)) put(r2 + Math.cos((f * Math.PI) / 2) * R2, -s * Math.sin((f * Math.PI) / 2) * R2 * -1, s * (R1 + off));
        for (const f of range(1, -1, 6)) put(-r1 - Math.cos((f * Math.PI) / 2) * R1, s * -1 * (R2 + off), s * Math.sin((f * Math.PI) / 2) * R1);
      }
      this.tube(this.m.rope, pts, rope, N.clone().addScaledVector(A, 0.31).addScaledVector(B, 0.17), shade(ROPE, seed + i, 0.12), { sides: 4, closed: true });
    }
  }

  /**
   * Kreuzbund: Seil liegt in beiden Diagonalen straff um zwei sich berührende Stämme.
   * `at` = Berührpunkt, `n` zeigt vom ersten (d1, r1) zum zweiten Stamm (d2, r2).
   */
  lash(at: V, d1: V, r1: number, d2: V, r2: number, n: V, seed: number, strands = 5, rope = 0.017, both = false) {
    if (!this.hi) return;
    const N = n.clone().normalize(), a = d1.clone().normalize(), c = d2.clone().normalize();
    if (a.dot(c) < 0) c.negate();
    for (const [k, e] of [a.clone().sub(c).normalize(), ...(both ? [a.clone().add(c).normalize()] : [])].entries()) {
      const w = N.clone().cross(e).normalize();
      const semi = (d: V, r: number) => r / Math.max(0.5, Math.sqrt(Math.max(0, 1 - Math.pow(d.dot(e), 2))));
      const b1 = semi(a, r1), b2 = semi(c, r2);
      for (let s = 0; s < strands; s++) {
        const off = (s - (strands - 1) / 2) * rope * 2.0, lift = rope * (0.6 + k * 0.9), pts: V[] = [];
        const f1 = Math.sqrt(Math.max(0.3, 1 - (off / r1) ** 2)), f2 = Math.sqrt(Math.max(0.3, 1 - (off / r2) ** 2));
        for (let i = 0; i < 14; i++) {
          // Stützpunkte der konvexen Hülle beider Querschnitte = straff gespanntes Seil
          const t = ((i + 0.5) / 14) * TAU, cu = Math.cos(t), su = Math.sin(t);
          const h1 = -r1 * cu + Math.hypot(r1 * f1 * cu, b1 * f1 * su), h2 = r2 * cu + Math.hypot(r2 * f2 * cu, b2 * f2 * su);
          const [cn, rr, bb, hh] = h1 > h2 ? [-r1, r1 * f1, b1 * f1, Math.hypot(r1 * f1 * cu, b1 * f1 * su)] : [r2, r2 * f2, b2 * f2, Math.hypot(r2 * f2 * cu, b2 * f2 * su)];
          pts.push(at.clone().addScaledVector(N, cn + (rr * rr * cu) / hh + cu * lift).addScaledVector(e, (bb * bb * su) / hh + su * lift).addScaledVector(w, off));
        }
        this.tube(this.m.rope, pts, rope, w, shade(ROPE, seed + s + k * 5, 0.12), { sides: 4, closed: true });
      }
    }
  }

  /** Loses, ausgefranstes Seilende, hängt vom Punkt nach unten. */
  tail(at: V, len: number, out: V, seed: number, rope = 0.014) {
    if (!this.hi) return;
    const side = v3(hash01(seed) - 0.5, 0, hash01(seed + 1) - 0.5).multiplyScalar(0.5);
    const p = (t: number) => at.clone().addScaledVector(out, Math.sin(t * 2.2) * 0.05).addScaledVector(side, t * t * len * 0.5).add(v3(0, -t * len, 0));
    const c = shade(ROPE, seed, 0.1);
    this.tube(this.m.rope, range(0, 1, 6).map(p), rope, v3(1, 0, 0.3), c, { sides: 4 });
    for (let i = 0; i < 7; i++) this.blade(this.m.straw, p(0.97), v3(hash01(seed + i) - 0.5, -1.6, hash01(seed + i + 9) - 0.5).normalize(), 0.07, 0.008, v3(hash01(i) - 0.5, 0, 0.6), c);
  }

  /** Schmales, spitz zulaufendes Blatt (Halm, Haar, Feder). */
  blade(mat: THREE.Material, p: V, dir: V, len: number, w: number, face: V, c: THREE.Color, s0 = 0.75, s1 = 1.05, nrm?: V) {
    const side = v3(0, 0, 0).crossVectors(dir, face).normalize().multiplyScalar(w / 2), n = nrm ?? face.clone().normalize();
    const q = p.clone().addScaledVector(dir, len), u = hash01(p.x * 91 + p.y * 37 + p.z * 53);
    this.b.vertex(mat, p.clone().sub(side), n, u, 0, c, s0);
    this.b.vertex(mat, q, n, u + w / 2, len, c, s1);
    this.b.vertex(mat, p.clone().add(side), n, u + w, 0, c, s0);
  }

  /** Runder Feld- oder Bachkiesel (viele Flächen, damit nichts kantig wirkt). */
  pebble(c: V, sx: number, sy: number, sz: number, seed: number) {
    const [nu, nv] = this.hi ? [12, 8] : [5, 3];
    this.b.within(frame(c, hash01(seed) * TAU), () =>
      this.b.blob(this.m.stone, v3(0, 0, 0), sx, sy, sz, shade(STONE[Math.floor(hash01(seed + 1) * STONE.length)], seed, 0.1), seed, 0.86, this.hi ? 0.035 : 0, nu, nv));
  }
}

const bark = (s: number) => shade(BARK[Math.floor(hash01(s) * 3)], s + 1, 0.1);
const peeled = (s: number) => shade(PEELED[Math.floor(hash01(s) * 3)], s + 1, 0.09);

// ── Gerüst ──────────────────────────────────────────

function buildFrame(t: TurmBuilder) {
  const { m, hi } = t;
  const ochre = new THREE.Color(OCHRE), white = new THREE.Color(0xeedcba);
  let id = 0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    id++;
    const seed = id * 31, tint = bark(seed);
    t.log(postAt(sx, sz, 0), postAt(sx, sz, POST_TOP), postR(0), postR(POST_TOP), {
      tint, seed, seg: 16, rings: 34, bend: 0.03, knots: 6, ground: true,
      // Farbbänder des Stammes: Ocker zwischen zwei weißen Ringen
      stops: [1.8, 2.02, 2.46, 2.66].flatMap((y) => [y - 0.006, y + 0.006]),
      paint: (y) => (y > 2.02 && y < 2.46 ? ochre : y > 1.8 && y < 2.66 ? white : null),
    });
    // Steinpackung am Pfostenfuß
    const n = hi ? 11 : 3, foot = postAt(sx, sz, 0);
    for (let i = 0; i < n; i++) {
      const up = i >= 8, a = (i / (up ? 3 : hi ? 8 : 3)) * TAU + id, r = up ? 0.2 : 0.31, s = up ? 0.8 : 1;
      t.pebble(foot.clone().add(v3(Math.sin(a) * r, up ? 0.17 : 0.06, Math.cos(a) * r)), (0.135 + hash01(seed + i) * 0.07) * s, (0.08 + hash01(seed + i + 3) * 0.03) * s, (0.1 + hash01(seed + i + 6) * 0.03) * s, seed + i);
    }
  }

  // Querriegel: außen an die Pfosten gebunden
  const ledger = (axis: 'x' | 'z', sgn: number, y: number, r: number, over: number, seed: number) => {
    const k = Math.abs(postAt(1, 1, y).x), off = k + postR(y) + r, L = k + over;
    const at = (u: number) => (axis === 'x' ? v3(u, y, sgn * off) : v3(sgn * off, y, u));
    const e0 = hash01(seed) * 0.1, e1 = hash01(seed + 1) * 0.1;
    t.log(at(-L - e0), at(L + e1), r * 1.06, r * 0.94, { mat: m.wood, tint: peeled(seed), seed, seg: 12, bend: 0.012, knots: 2 });
    const out = axis === 'x' ? v3(0, 0, sgn) : v3(sgn, 0, 0), d2 = axis === 'x' ? v3(1, 0, 0) : v3(0, 0, 1);
    for (const u of [-1, 1]) {
      const px = axis === 'x' ? u : sgn, pz = axis === 'x' ? sgn : u;
      const d1 = postAt(px, pz, y + 1).sub(postAt(px, pz, y));
      t.square(postAt(px, pz, y).addScaledVector(out, postR(y)), d1, postR(y), d2, r, out, seed + u + 3);
      if (hash01(seed + u * 5) > 0.45) t.tail(at(u * (k + 0.07)).addScaledVector(out, r).add(v3(0, -r, 0)), 0.22 + hash01(seed + u) * 0.16, out, seed + u);
    }
  };
  ledger('z', -1, 1.2, 0.085, 0.3, 201); ledger('z', 1, 1.2, 0.085, 0.3, 203); ledger('x', -1, 0.82, 0.085, 0.3, 205);
  ledger('z', -1, 3.1, 0.08, 0.3, 207); ledger('z', 1, 3.1, 0.08, 0.3, 209); ledger('x', -1, 2.72, 0.08, 0.3, 211); ledger('x', 1, 2.72, 0.08, 0.3, 213);
  ledger('x', -1, 4.36, 0.1, 0.5, 215); ledger('x', 1, 4.36, 0.1, 0.5, 217);

  // Andreaskreuze an beiden Seiten und hinten (vorn bleibt der Weg zur Leiter frei), innen an den Pfosten
  const brace = (axis: 'x' | 'z', sgn: number, y0: number, y1: number, seed: number) => {
    const r = 0.062, dirs: V[] = [], mids: V[] = [];
    const inward = axis === 'x' ? v3(0, 0, -sgn) : v3(-sgn, 0, 0);
    for (const [i, s] of [-1, 1].entries()) {
      const pt = (u: number, y: number) => {
        const q = axis === 'x' ? postAt(u, sgn, y) : postAt(sgn, u, y);
        return q.addScaledVector(inward, postR(y) + r + i * 2 * r);
      };
      const p = pt(-s, y0), q = pt(s, y1), d = q.clone().sub(p).normalize();
      t.log(p.clone().addScaledVector(d, -0.22), q.clone().addScaledVector(d, 0.2), r * 1.08, r * 0.92, { mat: m.wood, tint: peeled(seed + i * 4), seed: seed + i * 9, seg: 10, bend: 0.01, knots: 2 });
      dirs.push(d); mids.push(p.clone().lerp(q, 0.5));
      if (i === 0) for (const [u, y] of [[-s, y0], [s, y1]] as const) {
        const post = axis === 'x' ? postAt(u, sgn, y) : postAt(sgn, u, y);
        t.lash(post.addScaledVector(inward, postR(y)), v3(0, 1, 0), postR(y), d, r, inward, seed + u);
      } else for (const [u, y] of [[-s, y0], [s, y1]] as const) t.coil(pt(u, y).addScaledVector(d, 0), d, r, 4, 0.016, seed + u);
    }
    t.lash(mids[0].clone().lerp(mids[1], 0.5), dirs[0], r, dirs[1], r, inward, seed + 7, 4, 0.015, true);
  };
  brace('z', -1, 0.42, 2.72, 301); brace('z', 1, 0.42, 2.72, 321); brace('x', -1, 0.4, 2.5, 341);

  // Kopfbänder unter der Plattform
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const seed = 400 + sx * 3 + sz * 7, y = 3.42, r = 0.055;
    const p = postAt(sx, sz, y).add(v3(sx * (postR(y) + r) * 0.72, 0, 0)), q = v3(sx * 1.52, 4.3, sz * 1.06), d = q.clone().sub(p).normalize();
    t.log(p.clone().addScaledVector(d, -0.14), q, r, r, { mat: m.wood, tint: peeled(seed), seed, seg: 9 });
    t.lash(postAt(sx, sz, y).add(v3(sx * postR(y), 0, 0)), v3(0, 1, 0), postR(y), d, r, v3(sx, 0, 0), seed, 5, 0.015);
  }
}

// ── Kerbleiter ──────────────────────────────────────

/** Steigbaum: ein schräger Stamm mit eingeschlagenen Tritten, helles Holz in den Kerben. */
function buildLadder(t: TurmBuilder) {
  const { b, m, hi } = t;
  const foot = v3(0, -0.05, 1.36), top = v3(0, 5.62, -0.5), dir = top.clone().sub(foot), len = dir.length();
  dir.normalize();
  const front = v3(0, -dir.z, dir.y), side = v3(1, 0, 0), R = 0.175, step = 0.34, seg = hi ? 18 : 6;
  if (!hi) { t.log(foot, top, R, R, { mat: m.wood, tint: peeled(51), seed: 51 }); return; }
  const ys: Array<[number, number]> = [[0, R]];
  for (let y = 0.3; y < len - 0.2; y += step) ys.push([y, R * 1.02], [y + 0.02, 0.05], [y + 0.21, R * 1.02]);
  ys.push([len, R * 1.02]);
  const at = (k: number, i: number) => {
    const [y, cut] = ys[k], a = (i / seg) * TAU, r = R * (1 + 0.05 * Math.sin(a * 3 + y)) * lerp(1, 0.88, y / len);
    const z = Math.cos(a) * r;
    return { p: foot.clone().addScaledVector(dir, y).addScaledVector(side, Math.sin(a) * r).addScaledVector(front, Math.min(z, cut)), cut: z > cut + 1e-4 };
  };
  const tone = peeled(51), fresh = new THREE.Color(FRESH).lerp(tone, 0.55);
  for (let k = 0; k < ys.length - 1; k++) for (let i = 0; i < seg; i++) {
    const q = [at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i)], hewn = q.filter((e) => e.cut).length >= 2;
    const c = hewn ? fresh.clone().multiplyScalar(0.94 + hash01(k * 9) * 0.12) : tone;
    const v0 = ys[k][0] / 0.9;
    b.quad(m.wood, q[0].p, q[1].p, q[2].p, q[3].p, c, 0.9, [i / seg, v0], hewn && ys[k][1] > 0.1 ? [0.96, 0.7] : hewn ? [0.78, 1] : [1, 1]);
  }
  t.disc(top, dir, R * 0.86, fresh, seg, 1);
  // Handlauf: straffes Seil neben dem Steigbaum, unten an einen Pflock gebunden
  for (const s of [-1, 1]) {
    const lo = v3(s * 0.42, 0.62, 1.36), hi2 = v3(s * 0.37, DECK + 0.6, -0.1);
    t.log(v3(s * 0.44, -0.05, 1.42), v3(s * 0.42, 0.74, 1.36), 0.035, 0.03, { tint: bark(55 + s), seed: 55 + s, seg: 8 });
    t.coil(lo, v3(0, 1, 0), 0.032, 4, 0.013, s + 60);
    t.tube(m.rope, range(0, 1, 14).map((k) => lo.clone().lerp(hi2, k).add(v3(0, -Math.sin(k * Math.PI) * 0.12, 0))), 0.015, v3(1, 0, 0), shade(ROPE, 61 + s));
    t.log(v3(s * 0.37, DECK - 0.05, -0.1), v3(s * 0.37, DECK + 0.75, -0.1), 0.035, 0.032, { mat: m.wood, tint: peeled(65 + s), seed: 65 + s, seg: 8 });
    t.coil(hi2, v3(0, 1, 0), 0.034, 4, 0.013, s + 70);
  }
}

// ── Plattform und Brustwehr ─────────────────────────

function buildDeck(t: TurmBuilder) {
  const { b, m, hi } = t;
  if (!hi) {
    b.block(m.wood, 0, DECK - 0.1, 0, RIM * 2, 0.2, RIM * 2, peeled(1), 'x', 0);
    return;
  }
  // Unterzüge aus Rundholz, am Luk ausgewechselt
  const jy = 4.36 + 0.1 + 0.07;
  for (let i = 0; i < 7; i++) {
    const x = -1.44 + i * 0.48, seed = 500 + i, parts: Array<[number, number]> = i === 3 ? [[-1.6, HATCH.z0 - 0.02], [HATCH.z1 + 0.02, 1.6]] : [[-1.6 - hash01(seed) * 0.05, 1.6 + hash01(seed + 3) * 0.05]];
    for (const [z0, z1] of parts) t.log(v3(x, jy, z0), v3(x, jy, z1), 0.074, 0.068, { tint: bark(seed), seed: seed + z1, seg: 9, bend: 0.008 });
    for (const s of [-1, 1]) t.square(v3(x, jy - 0.07, s * 1.24), v3(1, 0, 0), 0.1, v3(0, 0, 1), 0.07, v3(0, 1, 0), seed + s, 2, 0.014);
  }
  // Gespaltene Stämme als Bohlen
  const n = 21;
  for (let i = 0; i < n; i++) {
    const z0 = -1.6 + (i / n) * 3.2, z1 = -1.6 + ((i + 1) / n) * 3.2, z = (z0 + z1) / 2, w = z1 - z0 - 0.008;
    const hole = z > HATCH.z0 && z < HATCH.z1, y = DECK - 0.045 + (hash01(i + 5) - 0.5) * 0.014;
    const parts: Array<[number, number]> = hole ? [[-1.61, -HATCH.x], [HATCH.x, 1.61]] : [[-1.61, 1.61]];
    for (const [x0, x1] of parts) b.beam(m.wood, v3(x0 + hash01(i) * 0.02, y, z), v3(x1 - hash01(i + 9) * 0.02, y + (hash01(i + 3) - 0.5) * 0.01, z), w, 0.085, peeled(520 + i), { bevel: 0.26, seed: i * 3 });
  }
}

/** Führt `fn` für alle vier Seiten aus; lokal läuft X an der Kante entlang, +Z zeigt nach außen. */
function sides(t: TurmBuilder, fn: (side: number) => void) {
  for (let i = 0; i < 4; i++) t.b.within(frame(v3(0, 0, 0), (i * Math.PI) / 2), () => fn(i));
}
/** Höhe der Pfähle: zwei Scharten je Seite, dazwischen volle Deckung. */
const stakeTop = (x: number, seed: number) => (Math.abs(Math.abs(x) - 0.78) < 0.17 ? 5.44 : 6.0) + (hash01(seed) - 0.5) * 0.13;

function buildParapet(t: TurmBuilder) {
  const { m, hi } = t;
  const tiltOut = 0.075, y0 = 4.24;
  sides(t, (sd) => {
    const n = hi ? 22 : 9, gap = (RIM * 2) / n;
    for (let i = 0; i < n; i++) {
      const seed = 600 + sd * 40 + i, x = -RIM + (i + 0.5) * gap + (hi ? (hash01(seed) - 0.5) * 0.02 : 0), top = stakeTop(x, seed);
      const r = hi ? 0.069 + hash01(seed + 1) * 0.012 : gap * 0.52, z = RIM + 0.06;
      const lo = y0 - hash01(seed + 2) * 0.16, zAt = (y: number) => z + (y - DECK) * tiltOut;
      const plain = hash01(seed + 4) > 0.45;
      const band = hi && i % 4 === 1 ? new THREE.Color(OCHRE) : null;
      t.log(v3(x, lo, zAt(lo)), v3(x + (hash01(seed + 3) - 0.5) * 0.03, top, zAt(top)), r, r * 0.92, {
        mat: plain ? m.wood : m.bark, tint: plain ? peeled(seed) : bark(seed), seed, seg: 9, rings: 5, bend: 0.008, point: 0.24, knots: hash01(seed + 6) > 0.6 ? 1 : 0,
        paint: band ? (y) => (top - lo - y > 0.27 && top - lo - y < 0.42 ? band : null) : undefined,
      });
    }
    if (!hi) return;
    // Riegel innen, davor zwei gegenläufig um die Pfähle geflochtene Seile
    for (const [k, y] of [4.62, 5.18].entries()) {
      const z = RIM + 0.06 + (y - DECK) * tiltOut, seed = 780 + sd * 10 + k;
      t.log(v3(-RIM - 0.02, y, z - 0.125), v3(RIM + 0.02, y, z - 0.125), 0.045, 0.042, { mat: m.wood, tint: peeled(seed), seed, seg: 8 });
      for (const [j, ph] of [0, Math.PI, 0].entries()) {
        const pts = range(0, n * 4, n * 4).map((q) => v3(-RIM + (q / (n * 4)) * RIM * 2, y - 0.034 + j * 0.034, z + Math.sin((q / 4) * Math.PI + ph) * 0.094));
        t.tube(m.rope, pts, 0.017, v3(0, 1, 0), shade(ROPE, seed + j, 0.1), { sides: 4 });
      }
      t.tail(v3(-1.1 + hash01(seed) * 2, y - 0.04, z + 0.09), 0.26, v3(0, 0, 1), seed);
    }
    // Eckpfosten der Brustwehr
    t.log(v3(RIM + 0.03, 4.2, RIM + 0.03), v3(RIM + 0.16, 6.24, RIM + 0.16), 0.085, 0.08, { tint: bark(800 + sd), seed: 800 + sd, seg: 11, rings: 6, point: 0.32, knots: 1 });
    for (const y of [4.62, 5.18]) t.coil(v3(RIM + 0.03 + (y - 4.2) * 0.064, y, RIM + 0.03 + (y - 4.2) * 0.064), v3(0.06, 1, 0.06), 0.088, 6, 0.017, sd + y);
  });
}

// ── Strohdach ───────────────────────────────────────

/** Punkt auf dem Dach: `a` Winkel, `k` 0 = Traufe … 1 = Spitze; unten rundlich-viereckig, oben rund. */
function roofPoint(a: number, k: number, lift = 0): V {
  const w = lerp(EAVE_W, 0.1, Math.pow(k, 0.93)) + lift, sq = lerp(5, 2, Math.pow(k, 0.6));
  const s = Math.sin(a), c = Math.cos(a);
  const r = w / Math.pow(Math.pow(Math.abs(s), sq) + Math.pow(Math.abs(c), sq), 1 / sq);
  return v3(s * r, lerp(EAVE, APEX, k) + lift * 0.7 - 0.07 * Math.pow(Math.sin(k * Math.PI), 2), c * r);
}
function roofNormal(a: number, k: number): V {
  const e = 0.02, du = roofPoint(a + e, k).sub(roofPoint(a - e, k)), dv = roofPoint(a, Math.min(1, k + e)).sub(roofPoint(a, Math.max(0, k - e)));
  return du.cross(dv).normalize();
}

function buildRoof(t: TurmBuilder) {
  const { b, m, hi } = t;
  // Rähm auf den Pfosten
  if (hi) for (const s of [-1, 1]) {
    const y = POST_TOP - 0.1;
    t.log(v3(-1.6, y, s * (1.0 + 0.125 + 0.08)), v3(1.6, y, s * (1.0 + 0.125 + 0.08)), 0.082, 0.078, { mat: m.wood, tint: peeled(900 + s), seed: 900 + s, seg: 11, knots: 2 });
    t.log(v3(s * 1.04, y + 0.155, -1.62), v3(s * 1.04, y + 0.155, 1.62), 0.078, 0.074, { mat: m.wood, tint: peeled(905 + s), seed: 905 + s, seg: 11, knots: 2 });
    for (const u of [-1, 1]) {
      t.square(v3(u * 1.0, y, s * 1.125), v3(0, 1, 0), 0.125, v3(1, 0, 0), 0.08, v3(0, 0, s), 910 + s + u * 3);
      t.square(v3(s * 1.04, y + 0.078, u * 1.205), v3(1, 0, 0), 0.08, v3(0, 0, 1), 0.076, v3(0, 1, 0), 920 + s + u * 3, 2, 0.015);
    }
  }
  // Sparren, an der Spitze gekreuzt und über das Stroh hinausragend
  const poles = hi ? 12 : 4;
  for (let i = 0; i < poles; i++) {
    const a = (i / poles) * TAU + Math.PI / 4;
    if (hi) t.log(roofPoint(a, 0.03, -0.16), roofPoint(a, 0.93, -0.12), 0.052, 0.036, { tint: bark(930 + i), seed: 930 + i, seg: 8, bend: -0.03 });
    if (i % (poles / 4) === 0) t.log(pol(a, 0.2, APEX - 0.35), pol(a, -0.24, APEX + 0.46 + hash01(i) * 0.14), 0.04, 0.034, { tint: bark(960 + i), seed: 960 + i, seg: 9, bend: 0 });
  }
  // Dachhaut: außen und innen (Untersicht), Traufkante mit Dicke
  const nA = hi ? 72 : 16, base = STRAW.map((c) => new THREE.Color(c));
  const tone = (a: number, k: number, d = 1) => base[1].clone().lerp(base[0], soft(a * 6 + 9, k * 14, 91)).multiplyScalar(d * (0.9 + 0.2 * soft(a * 14, k * 6 + 3, 92)));
  const kn = hi ? 14 : 3, perim = (k: number) => lerp(15, 0.8, k);
  b.grid(m.straw, range(0, TAU, nA), range(0, 1, kn), (a, k) => ({ p: roofPoint(a % TAU, k), uv: [(a / TAU) * Math.round(perim(0.35) / 1.1), k * 3], c: tone(a % TAU, k, hi ? 0.78 : 1) }), { closed: true });
  b.grid(m.straw, range(0, TAU, nA), hi ? range(0, 0.96, 6) : [0, 0.9], (a, k) => ({ p: roofPoint(a % TAU, k, -0.17).setY(roofPoint(a, k).y - (k < 0.01 ? 0.03 : 0.17)), uv: [(a / TAU) * 14, k * 3], c: tone(a % TAU, k, 0.62) }), { closed: true, flip: true });
  b.grid(m.straw, range(0, TAU, nA), [0, 1], (a, k) => ({ p: k ? roofPoint(a % TAU, 0) : roofPoint(a % TAU, 0, -0.17).setY(EAVE - 0.03), uv: [(a / TAU) * 14, k * 0.2], c: tone(a % TAU, 0, 0.8) }), { closed: true });
  if (!hi) return;
  // Latten unter dem Stroh
  for (const k of [0.16, 0.42, 0.66]) t.tube(m.wood, range(0, 39, 39).map((i) => { const p = roofPoint((i / 40) * TAU, k, -0.2); return p.setY(p.y - 0.05); }), 0.024, v3(0, 1, 0), peeled(950 + k * 9), { closed: true, vScale: 1.1 });

  // Lagen aus Strohbündeln: jede Lage hängt über die nächste
  const courses = 8;
  for (let j = 0; j < courses; j++) {
    const k0 = j / courses, n = Math.round(perim(k0) / 0.019);
    for (let i = 0; i < n; i++) {
      const s = j * 1009 + i, a = ((i + hash01(s)) / n) * TAU, k = Math.min(0.985, k0 + 0.115 + hash01(s + 1) * 0.05);
      const nn = roofNormal(a, k), root = roofPoint(a, k).addScaledVector(nn, 0.012 + hash01(s + 2) * 0.03);
      // Bündelrhythmus: benachbarte Halme enden gemeinsam etwas höher oder tiefer
      const clump = soft(a * lerp(26, 10, k0), j * 7.3, 93), tipK = k0 - 0.03 - clump * 0.03 - hash01(s + 3) * 0.022;
      const tip = roofPoint(a + (hash01(s + 4) - 0.5) * 0.05, Math.max(0, tipK), 0.055 + clump * 0.035 + hash01(s + 5) * 0.03);
      if (tipK < 0) tip.y += tipK * 2.6;
      const d = tip.clone().sub(root), L = d.length();
      const c = shade(STRAW[Math.floor(hash01(s + 6) * 4)], s, 0.12).multiplyScalar(0.86 + clump * 0.3);
      if (hash01(s + 8) > 0.985) c.lerp(new THREE.Color(0x9da456), 0.5);
      t.blade(m.straw, tip, d.divideScalar(-L), L, 0.034 + hash01(s + 7) * 0.026, nn, c, 1.12, 0.6);
    }
  }
  // Schopf an der Spitze, zweimal abgebunden
  for (let i = 0; i < 520; i++) {
    const a = hash01(i * 3) * TAU, up = i % 4 === 0, o = pol(a, 1, 0), p = pol(a, 0.105 + hash01(i) * 0.03, APEX - 0.02 + hash01(i + 7) * 0.1);
    const d = up ? o.clone().multiplyScalar(0.55 + hash01(i + 2) * 0.4).add(v3(0, 1, 0)) : o.clone().multiplyScalar(0.62 + hash01(i + 4) * 0.25).add(v3(0, -1, 0));
    const L = up ? 0.2 + hash01(i + 1) * 0.12 : 0.34 + hash01(i + 1) * 0.16;
    const dn = d.normalize();
    t.blade(m.straw, p.clone().addScaledVector(dn, L), dn.clone().negate(), L, 0.036, o.clone().add(v3(0, 0.5, 0)), shade(STRAW[i % 4], i, 0.12), 1.08, 0.7);
  }
  t.coil(v3(0, APEX + 0.05, 0), v3(0, 1, 0), 0.145, 5, 0.022, 960);
  // Haselruten und Seile halten das Stroh; an den Seilen hängen Steine über die Traufe
  for (const k of [0.27, 0.6]) {
    const pts = range(0, 63, 63).map((i) => roofPoint((i / 64) * TAU, k, 0.075 + Math.sin(i * 1.7) * 0.006));
    t.tube(m.wood, pts, 0.02, v3(0, 1, 0), shade(0xb98a54, k * 10, 0.05), { sides: 6, closed: true, vScale: 1.1 });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + (i % 2 ? 0.42 : -0.02) + 0.18, pts: V[] = [];
    for (const k of range(0.95, 0, 16)) pts.push(roofPoint(a, k, 0.082));
    const e = roofPoint(a, 0, 0.1), drop = 0.34 + hash01(i + 970) * 0.16;
    pts.push(e.clone().add(v3(0, -0.12, 0)), e.clone().add(v3(0, -drop, 0)));
    t.tube(m.rope, pts, 0.015, pol(a, 1, 0.3), shade(ROPE, i, 0.1), { sides: 4 });
    const c = e.clone().add(v3(0, -drop - 0.1, 0)), sx = 0.085, sy = 0.115;
    t.pebble(c, sx, sy, sx, 980 + i);
    for (const q of [0, Math.PI / 2]) t.tube(m.rope, range(0, 13, 13).map((z) => { const u = (z / 14) * TAU; return c.clone().add(v3(Math.sin(u) * Math.cos(q) * (sx + 0.012), Math.cos(u) * (sy + 0.01), Math.sin(u) * Math.sin(q) * (sx + 0.012))); }), 0.01, v3(Math.sin(q), 0, -Math.cos(q)), shade(ROPE, i + 4), { sides: 4, closed: true });
    for (const k of [0.27, 0.6]) t.coil(roofPoint(a, k, 0.082), v3(Math.cos(a), 0, -Math.sin(a)), 0.024, 3, 0.012, i + k);
  }
}

// ── Felle, Schädel, Speere ──────────────────────────

/** Umriss eines aufgespannten Fells (Hals oben, vier Beine, Schwanz). */
const hideRim = (a: number) => {
  const lobe = (c: number, w: number, h: number) => h * Math.exp(-Math.pow(Math.atan2(Math.sin(a - c), Math.cos(a - c)) / w, 2));
  return 0.62 + lobe(0, 0.3, 0.3) + lobe(0.85, 0.17, 0.4) + lobe(-0.85, 0.17, 0.4) + lobe(2.25, 0.17, 0.5) + lobe(-2.25, 0.17, 0.5) + lobe(Math.PI, 0.13, 0.36) + 0.025 * Math.sin(a * 13);
};

/** Fell über der Brustwehr; lokaler Ursprung = Fellmitte, +Z nach außen. */
function hide(t: TurmBuilder, w: number, h: number, colors: [number, number, number], seed: number) {
  const { b, m, hi } = t;
  const at = (a: number, k: number) => {
    const r = hideRim(a) * k, x = Math.sin(a) * r * w, y = Math.cos(a) * r * h;
    return v3(x, y, 0.03 + 0.022 * Math.sin(x * 9 + seed) * k + 0.05 * k * k * soft(x * 5 + seed, y * 5 + 4, 95) + Math.max(0, -y) * 0.05);
  };
  const [c0, c1, c2] = colors.map((c) => new THREE.Color(c));
  const tone = (p: V) => {
    const spot = smoothstep(soft(p.x * 6.5 + seed * 3, p.y * 6.5 + 7, 96), 0.53, 0.6), back = Math.exp(-Math.pow(p.x / (w * 0.13), 2));
    return c0.clone().lerp(c1, spot).lerp(c2, back * 0.75);
  };
  b.grid(m.hide, range(0, TAU, hi ? 56 : 12), hi ? range(0.001, 1, 7) : [0.001, 1], (a, k) => { const p = at(a, k); return { p, uv: [p.x, p.y], c: tone(p).multiplyScalar(hi ? 0.8 : 1) }; }, { closed: true, flip: true });
  if (!hi) return;
  for (let i = 0; i < 4200; i++) {
    const a = hash01(seed + i * 3) * TAU, k = i < 500 ? 0.985 : Math.sqrt(hash01(seed + i * 3 + 1)), p = at(a, k);
    const edge = i < 500, d = v3((hash01(i) - 0.5) * 0.55 + (edge ? Math.sin(a) * 0.7 : 0), edge ? Math.cos(a) * 0.5 - 0.7 : -1, 0.2 + hash01(i + 5) * 0.32).normalize();
    t.blade(m.plant, p.add(v3(0, 0, 0.004)), d, 0.05 + hash01(i + 9) * 0.045, 0.012, v3(0, 0.25, 1), shade(0xffffff, i, 0.16).multiply(tone(p)), 0.8, 1.12);
  }
  // Schnüre an den Beinen
  for (const a of [0.85, -0.85, 2.25, -2.25]) {
    const p = at(a, 0.93), q = p.clone().add(v3(Math.sin(a) * 0.12, Math.cos(a) * 0.14, -0.02));
    t.tube(m.rope, [p.clone().add(v3(0, 0, 0.02)), p.clone().lerp(q, 0.5).add(v3(0, 0, 0.025)), q], 0.011, v3(0, 0, 1), shade(ROPE, a));
    b.blob(m.rope, p.clone().add(v3(0, 0, 0.022)), 0.022, 0.022, 0.018, shade(ROPE, a + 1), seed, 1, 0.05, 7, 5);
  }
}

/** Auerochsenschädel mit Hörnern; lokaler Ursprung = Stirn, +Z nach außen. */
function skull(t: TurmBuilder, size: number) {
  const { b, m, hi } = t, bone = new THREE.Color(BONE), dark = new THREE.Color(0x3b2c22);
  b.within(new THREE.Matrix4().makeScale(size, size, size), () => {
    // Längsprofil: [y, halbe Breite, halbe Tiefe, z]
    const prof: number[][] = [[0.13, 0.005, 0.01, 0], [0.12, 0.09, 0.05, 0], [0.06, 0.125, 0.075, 0.01], [-0.02, 0.12, 0.08, 0.02], [-0.1, 0.125, 0.075, 0.03], [-0.17, 0.09, 0.066, 0.035], [-0.28, 0.066, 0.055, 0.035], [-0.38, 0.062, 0.045, 0.03], [-0.44, 0.066, 0.035, 0.025], [-0.47, 0.04, 0.02, 0.02], [-0.475, 0.004, 0.005, 0.02]];
    b.grid(m.stone, range(0, TAU, hi ? 20 : 6), hi ? prof.map((_, i) => prof.length - 1 - i) : [9, 4, 1], (a, k) => {
      const [y, w, d, z] = prof[k], ridge = 1 + 0.1 * Math.cos(a * 2);
      return { p: v3(Math.sin(a) * w, y, z + Math.cos(a) * d * ridge), uv: [a * 0.2, y], c: bone, s: 0.9 + 0.1 * Math.cos(a) };
    }, { closed: true });
    for (const s of [-1, 1]) {
      const pts = range(0, 1, hi ? 14 : 4).map((k) => v3(s * (0.09 + 0.36 * Math.sin(k * 1.75)), 0.085 - 0.05 * Math.sin(k * 3) + 0.34 * k * k * k, 0.02 + 0.2 * k * k));
      t.tube(m.stone, pts, (k) => 0.045 * Math.pow(1 - k * 0.97, 0.7), v3(0, 0, 1), (k) => bone.clone().lerp(new THREE.Color(0x6a5644), smoothstep(k, 0.35, 0.9)).multiplyScalar(k < 0.12 ? 0.75 : 1), { sides: hi ? 10 : 4, vScale: 2 });
      if (!hi) continue;
      b.blob(m.stone, v3(s * 0.092, -0.055, 0.068), 0.03, 0.034, 0.024, dark, 3, 1, 0, 10, 6);
      b.blob(m.stone, v3(s * 0.112, -0.01, 0.05), 0.042, 0.018, 0.034, bone, 4, 1, 0.02, 10, 6);
      b.within(frame(v3(s * 0.024, -0.375, 0.064), 0, 0, s * 0.25), () => b.blob(m.stone, v3(0, 0, 0), 0.013, 0.045, 0.016, dark, 5, 1, 0, 8, 5));
    }
  });
}

/** Speer mit geschlagener Feuersteinspitze, Schnur und Federn. */
function spear(t: TurmBuilder, p: V, q: V, seed: number, feathers = true) {
  const { b, m, hi } = t, d = q.clone().sub(p).normalize();
  t.log(p, q, 0.021, 0.018, { mat: m.wood, tint: peeled(seed), seed, seg: 8, rings: 5, bend: 0.01 });
  const up = Math.abs(d.y) > 0.9 ? v3(0, 0, 1) : v3(0, 1, 0), x = v3(0, 0, 0).crossVectors(d, up).normalize(), z = v3(0, 0, 0).crossVectors(x, d);
  // Blattform: je Station Breite, in der Mitte dicker; Muschelbrüche als wechselnde Facetten
  const st = hi ? [[-0.05, 0.016], [0.02, 0.04], [0.07, 0.046], [0.13, 0.036], [0.19, 0.017], [0.23, 0.001]] : [[-0.05, 0.02], [0.06, 0.045], [0.23, 0.001]];
  const pt = (k: number, s: number, f: number) => {
    const [y, w] = st[k], j = hi && s ? 1 + (hash01(seed + k * 3 + s) - 0.5) * 0.3 : 1;
    return q.clone().addScaledVector(d, y).addScaledVector(x, s * w * j).addScaledVector(z, s ? 0 : f * w * 0.36);
  };
  for (let k = 0; k < st.length - 1; k++) for (const f of [-1, 1]) for (const s of [-1, 1]) {
    const c = shade(0x8d8f98, seed + k * 5 + f + s * 2, 0.24), e = [pt(k, 0, f), pt(k, s, f), pt(k + 1, s, f), pt(k + 1, 0, f)];
    if (s * f < 0) e.reverse();
    b.quad(m.stone, e[0], e[1], e[2], e[3], c, 0.6);
  }
  if (!hi) return;
  t.coil(q.clone().addScaledVector(d, -0.03), d, 0.019, 5, 0.009, seed);
  if (feathers) for (let i = 0; i < 3; i++) {
    const at = q.clone().addScaledVector(d, -0.1), dd = v3((hash01(seed + i) - 0.5) * 0.7, -1, (hash01(seed + i + 4) - 0.5) * 0.7).normalize();
    t.blade(m.plant, at.clone().addScaledVector(dd, 0.2), dd.clone().negate(), 0.2, 0.034, v3(1, 0.2, 0.6), new THREE.Color([0xf3ead8, OCHRE, 0x4c4a50][i]), 1, 0.8);
  }
}

/** Geflochtener Korb; Ursprung = Bodenmitte. */
function basket(t: TurmBuilder, R: number, h: number, seed: number, fill: boolean) {
  const { b, m } = t, n = 28, rows = 10;
  const prof = (k: number) => R * (0.74 + 0.3 * Math.sin(k * 1.9));
  for (const flip of [false, true]) b.grid(m.wood, range(0, TAU, n * 2), range(0, rows, rows * 2), (a, k) => {
    const wave = Math.cos((a / TAU) * n * Math.PI + Math.floor(k) * Math.PI) * Math.sin((k % 1) * Math.PI);
    return { p: pol(a, prof(k / rows) + wave * 0.011 - (flip ? 0.012 : 0), (k / rows) * h), uv: [a * 0.6, k * 0.03], c: shade(0xcf9d5c, seed + Math.floor(k), 0.12), s: 0.84 + wave * 0.18 - (k % 1 === 0 ? 0.24 : 0) };
  }, { closed: true, flip });
  b.lathe(m.wood, [[prof(1) - 0.02, h], [prof(1), h + 0.018], [prof(1) + 0.022, h], [prof(1), h - 0.018]], 24, (a) => shade(0xb98548, Math.floor(a * 6), 0.16));
  if (fill) for (let i = 0; i < 12; i++) {
    const a = i * 2.4, r = Math.sqrt(i / 12) * R * 0.72;
    t.pebble(pol(a, r, h * 0.94 + (i < 4 ? 0.05 : 0)), 0.068, 0.055, 0.062, seed + i);
  }
}

function buildGear(t: TurmBuilder) {
  const { b, m, hi } = t;
  const out = (y: number) => RIM + 0.06 + (y - DECK) * 0.075 + 0.1;
  // Felle an beiden Seiten und zur Feindseite
  const drape = (side: number, x: number, y: number, w: number, h: number, c: [number, number, number], seed: number) =>
    b.within(frame(v3(0, 0, 0), (side * Math.PI) / 2), () => b.within(frame(v3(x, y, out(y) - 0.02), 0, 0.075), () => hide(t, w, h, c, seed)));
  drape(1, 0.0, 5.02, 0.82, 0.62, [0xc07c48, 0xf3dfbd, 0x86502f], 11);
  drape(3, -0.05, 5.02, 0.8, 0.62, [0xcaa87c, 0xe9d8b8, 0x8f6a48], 23);
  drape(2, 0.1, 5.0, 0.9, 0.64, [0xa08c78, 0xdccbb0, 0x6b5a4c], 37);
  // Schädel über dem Aufgang
  b.within(frame(v3(0, 5.36, out(5.36) + 0.02), 0, 0.075), () => skull(t, 1.25));
  if (hi) for (const s of [-1, 1]) t.coil(v3(s * 0.1, 5.46, out(5.46) + 0.035), v3(1, 0, 0), 0.06, 3, 0.012, 40 + s);

  // Speere in den Scharten
  sides(t, (sd) => {
    if (sd === 0) return;
    for (const s of [-1, 1]) {
      const x = s * 0.78;
      spear(t, v3(x * 0.8, 5.28, 0.95), v3(x * 1.06, 5.72, 2.4), 1100 + sd * 5 + s, sd !== 2 || s > 0);
    }
  });
  if (!hi) return;
  // Ersatzspeere in der Ecke, Korb mit Wurfsteinen
  for (let i = 0; i < 5; i++) spear(t, v3(-1.12 + i * 0.09, DECK, 1.02 - i * 0.03), v3(-1.36 + i * 0.13, DECK + 1.75 + hash01(i) * 0.12, 1.5), 1200 + i, i % 2 === 0);
  b.within(frame(v3(1.12, DECK, 1.12)), () => basket(t, 0.24, 0.32, 1300, true));
  b.within(frame(v3(1.1, DECK, -1.1)), () => basket(t, 0.2, 0.28, 1310, true));

  // Lastseil mit Korb an einem Ausleger
  const bx = -2.0, bz = 0.92, by = 1.42;
  t.log(v3(-0.9, 4.5, bz), v3(-2.2, 4.62, bz), 0.06, 0.05, { mat: m.wood, tint: peeled(1320), seed: 1320, seg: 10 });
  t.coil(v3(bx, 4.6, bz), v3(-1, 0.09, 0), 0.054, 4, 0.016, 1321);
  t.tube(m.rope, [v3(bx, 4.55, bz), v3(bx, 3, bz + 0.01), v3(bx, by + 0.72, bz)], 0.017, v3(1, 0, 0), shade(ROPE, 1322));
  b.within(frame(v3(bx, by, bz), 0.4), () => {
    basket(t, 0.21, 0.3, 1330, true);
    for (let i = 0; i < 3; i++) { const p = pol((i / 3) * TAU, 0.215, 0.29); t.tube(m.rope, [p, p.clone().lerp(v3(0, 0.74, 0), 0.5).multiply(v3(1.08, 1, 1.08)), v3(0, 0.74, 0)], 0.012, v3(1, 0, 0.2), shade(ROPE, i)); }
  });
  b.blob(m.rope, v3(bx, by + 0.73, bz), 0.032, 0.045, 0.032, shade(ROPE, 1323), 2, 1, 0.08, 9, 6);

  // Fackel am vorderen Pfosten (Flamme bewegt sich, siehe buildHolzturm)
  const [f0, f1] = TORCH;
  t.log(f0, f1, 0.026, 0.034, { mat: m.wood, tint: peeled(1340), seed: 1340, seg: 9 });
  t.coil(f0.clone().lerp(f1, 0.25), f1.clone().sub(f0), 0.032, 3, 0.013, 1341);
  t.coil(f1.clone(), f1.clone().sub(f0), 0.045, 6, 0.018, 1342);
}
const TORCH: [V, V] = [v3(1.24, 1.6, 1.4), v3(1.4, 2.12, 1.7)];

// ── Boden ───────────────────────────────────────────

function buildGround(t: TurmBuilder) {
  const { b, m, hi } = t;
  const cA = new THREE.Color(0xc2a072), cB = new THREE.Color(0x9f7e54), cC = new THREE.Color(0xd8c096);
  const R = (a: number) => 2.15 + 0.22 * Math.sin(a * 2 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 81) - 0.5) * 0.7;
  b.grid(m.soil, range(0, TAU, hi ? 64 : 14), hi ? range(0.001, 1, 14) : [0.001, 0.65, 1], (a, k) => {
    const r = k * (R(a % TAU) + 0.3), x = Math.sin(a) * r, z = Math.cos(a) * r;
    const path = Math.exp(-Math.pow(x / 0.5, 2)) * smoothstep(z, 0.6, 1.4), n1 = soft(x * 2 + 20, z * 2 + 20, 82), n2 = soft(x * 6 + 30, z * 6 + 30, 83);
    let sh = 1;
    if (hi) for (const sx of [-1, 1]) for (const sz of [-1, 1]) sh -= 0.35 * Math.exp(-Math.pow(Math.hypot(x - sx * 1.22, z - sz * 1.22) / 0.4, 2));
    return {
      p: v3(x, 0.012, z), uv: [x * 0.8, z * 0.8], c: cA.clone().lerp(cB, n1 * 0.7).lerp(cC, smoothstep(n2, 0.5, 0.95) * 0.5 + path * 0.4), s: sh,
      a: 1 - smoothstep(k + (n2 - 0.5) * 0.3, 0.68, 0.98),
    };
  }, { closed: true, flip: true });
  if (!hi) return;
  for (let i = 0; i < 34; i++) {
    const a = hash01(i * 5 + 1) * TAU, r = 1.0 + hash01(i * 5 + 2) * 1.15, s = 0.02 + hash01(i * 5 + 3) * 0.035;
    t.pebble(pol(a, r, s * 0.3), s * 1.3, s * 0.8, s, 1400 + i);
  }
  for (let i = 0; i < 26; i++) {
    const a = hash01(i * 7 + 3) * TAU, r = R(a) - 0.12 + hash01(i * 7 + 4) * 0.25;
    if (Math.abs(Math.sin(a) * r) < 0.6 && Math.cos(a) > 0) continue;
    tuft(b, m.parts, Math.sin(a) * r, Math.cos(a) * r, 0.17 + hash01(i) * 0.14, i * 13, i % 6 === 0 ? 0xf6f0ea : i % 6 === 3 ? 0xe58a9a : undefined);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 2; i++) tuft(b, m.parts, sx * (1.36 + i * 0.26), sz * (1.62 - i * 0.24), 0.2, 700 + sx * 5 + sz * 9 + i * 20);
  // Späne vom Anspitzen
  for (let i = 0; i < 60; i++) {
    const a = hash01(i + 40) * TAU, r = 0.15 + hash01(i + 80) * 0.5, p = v3(-0.72 + Math.sin(a) * r, 0.022, 0.72 + Math.cos(a) * r);
    b.within(frame(p, hash01(i) * TAU, (hash01(i + 5) - 0.5) * 0.5), () => b.block(m.wood, 0, 0, 0, 0.022, 0.008, 0.06 + hash01(i + 6) * 0.05, shade(FRESH, i, 0.1), 'z', 0));
  }
  // Hackklotz mit Steinbeil
  const top = v3(-0.72, 0.4, 0.72);
  t.log(v3(-0.72, -0.02, 0.72), top, 0.2, 0.18, { tint: bark(1500), seed: 1500, seg: 16, rings: 4, ground: true });
  const h0 = v3(-0.67, 0.43, 0.75), h1 = v3(-0.36, 0.86, 0.98), hd = h1.clone().sub(h0).normalize();
  t.log(h0.clone().addScaledVector(hd, -0.02), h1, 0.022, 0.018, { mat: m.wood, tint: peeled(1510), seed: 1510, seg: 8 });
  b.within(new THREE.Matrix4().lookAt(v3(0, 0, 0), v3(0, 0, 0).crossVectors(hd, v3(0, 1, 0)).normalize().cross(hd), hd).setPosition(h0.clone().addScaledVector(hd, 0.03)), () =>
    b.blob(m.stone, v3(0, 0, 0.03), 0.026, 0.045, 0.12, shade(0x8fa09a, 3), 12, 0.9, 0.02, 12, 8));
  t.coil(h0.clone().addScaledVector(hd, 0.05), hd, 0.036, 5, 0.01, 1511);
  // Angespitzte Ersatzpfähle, an den linken Pfosten gelehnt
  for (let i = 0; i < 4; i++) t.log(v3(-1.86 + i * 0.12, -0.02, 1.62 + (i % 2) * 0.1), v3(-1.5 + i * 0.05, 1.75 + hash01(i) * 0.2, 1.36 + (i % 2) * 0.1), 0.05, 0.046, { mat: i % 2 ? m.bark : m.wood, tint: i % 2 ? bark(1520 + i) : peeled(1520 + i), seed: 1520 + i, seg: 9, point: 0.22, knots: 1 });
  // Wurfsteine auf Vorrat
  for (let i = 0; i < 14; i++) {
    const l = i < 9 ? 0 : i < 13 ? 1 : 2, a = i * 2.4, r = [0.2, 0.1, 0][l] * (i === 0 ? 0 : 1);
    t.pebble(v3(0.74 + Math.sin(a) * r, 0.06 + l * 0.095, 0.7 + Math.cos(a) * r), 0.085, 0.065, 0.078, 1600 + i);
  }
}

// ── Zusammenbau ─────────────────────────────────────

/** Flamme aus drei ineinander steckenden Tropfen, Ursprung = Fackelkopf. */
function buildFlame(m: TurmMaterials): THREE.Group {
  const b = new PartBin();
  for (const [r, h, c0, c1, a0] of [[0.07, 0.36, 0xff8a24, 0xe2401a, 0.5], [0.052, 0.26, 0xffb838, 0xff7a1c, 0.7], [0.032, 0.16, 0xfff2b8, 0xffcc48, 0.95]] as const) {
    const lo = new THREE.Color(c0), hi = new THREE.Color(c1);
    b.grid(m.flame, range(0, TAU, 12), range(0, 1, 10), (a, t) => {
      const w = r * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.9) * (1 + 0.16 * Math.sin(a * 3 + t * 7)) + 0.0005;
      return { p: v3(Math.sin(a) * w + 0.02 * Math.sin(t * 5) * t, t * h - 0.02, Math.cos(a) * w), uv: [0, 0], c: lo.clone().lerp(hi, t), a: a0 * (1 - 0.55 * t) };
    }, { closed: true });
  }
  return b.build([m.flame]);
}

/** Wimpel aus ockerrotem Leder an der Dachspitze, mit Stange. */
function buildPennant(m: TurmMaterials, hi: boolean): THREE.Group {
  const n = hi ? 14 : 3, geo = new THREE.PlaneGeometry(PENNANT, 1, n, 2), pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const base = Float32Array.from(pos.array), col = new Float32Array(pos.count * 3), red = new THREE.Color(OCHRE), pale = new THREE.Color(0xf0dfba);
  for (let i = 0; i < pos.count; i++) (Math.abs(base[i * 3] + PENNANT / 2 - 0.2) < 0.06 ? pale : red).toArray(col, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.userData.base = base;
  wavePennant(geo, 0);
  geo.computeBoundingSphere();
  const cloth = new THREE.Mesh(geo, m.hide);
  cloth.name = 'tuch';
  cloth.castShadow = cloth.receiveShadow = true;
  cloth.position.set(0.02, APEX + 1.02, 0);
  const t = new TurmBuilder(m, hi);
  t.log(v3(0, APEX - 0.1, 0), v3(0.01, APEX + 1.25, 0), 0.026, 0.018, { mat: m.wood, tint: peeled(5), seed: 5, seg: 8 });
  for (const y of [0.88, 1.15]) t.coil(v3(0.01, APEX + y, 0), v3(0, 1, 0), 0.02, 3, 0.011, y * 10);
  const group = t.b.build();
  group.add(cloth);
  return group;
}
const PENNANT = 1.15;
/** Alle Türme teilen sich ein Tuch, deshalb rechnet nur der erste Aufruf je Bild. */
function wavePennant(geo: THREE.BufferGeometry, t: number) {
  if (geo.userData.time === t) return;
  geo.userData.time = t;
  const pos = geo.getAttribute('position') as THREE.BufferAttribute, base = geo.userData.base as Float32Array;
  for (let i = 0; i < pos.count; i++) {
    const k = base[i * 3] / PENNANT + 0.5, w = lerp(0.34, 0.1, k);
    pos.setXYZ(i, k * PENNANT * 0.97, base[i * 3 + 1] * w - k * k * 0.16 + Math.sin(k * 5 - t * 4) * 0.035 * k, Math.sin(k * 7 - t * 5) * 0.09 * k);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

/** Eine Fassung des Turms in Metern, Ursprung = Boden in der Mitte. Bewegte Teile: `flamme`, `wimpel`. */
export function holzturmModel(kit: BauKit, far = false): THREE.Group {
  const m = turmMaterials(kit, far), t = new TurmBuilder(m, !far);
  for (const part of [buildGround, buildFrame, buildLadder, buildDeck, buildParapet, buildRoof, buildGear]) part(t);
  const g = t.b.build([m.soil]);
  if (!far) {
    const flame = buildFlame(m);
    flame.name = 'flamme';
    flame.position.copy(TORCH[1]).add(v3(0.01, 0.05, 0.02));
    g.add(flame);
  }
  const pennant = buildPennant(m, !far);
  pennant.name = 'wimpel';
  g.add(pennant);
  return g;
}

/** Abstand, ab dem die einfache Fassung reicht (Meter). */
export const HOLZTURM_FAR = 55;

/** Holzturm für die Karte, schaltet zwischen Nah- und Fernfassung um. Ab Level 5 weht ein Wimpel (wie beim alten Turmmodell). */
export function buildHolzturm(kit: BauKit, level: number, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'tw_wood-1', (far) => holzturmModel(kit, far), HOLZTURM_FAR);
  live(model);
  g.add(model);
  g.scale.setScalar(0.9 + 0.02 * clamp(level, 1, 5));
  const update = (t: number) => {
    for (const p of model.parts('wimpel')) p.visible = level >= 5;
    for (const f of model.parts('flamme')) {
      if (!f.parent?.visible) continue;
      f.scale.set(1 + 0.08 * Math.sin(t * 13), 1 + 0.14 * Math.sin(t * 9.1) + 0.08 * Math.sin(t * 17.3), 1 + 0.08 * Math.cos(t * 11));
      f.rotation.set(0.1 * Math.sin(t * 5.1), t * 0.9, 0.1 * Math.sin(t * 6.3));
      const cloth = f.parent.getObjectByName('tuch') as THREE.Mesh | undefined;
      if (cloth && level >= 5) wavePennant(cloth.geometry, t);
    }
  };
  update(0);
  anims.push(update);
  return g;
}
