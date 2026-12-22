// Gemeinsame Teile der Urzeit-Gebäude (Epoche 1): rohe Stämme, Seilbindungen, Fell, Stroh, Bachsteine, Feuerstelle.
// Zuerst für den Holzturm gebaut; Lagerfeuer, Wohnhaus und Rathaus benutzen dieselben Farben, Texturen und Handgriffe.
// - Die Texturen entstehen einmal je Baukasten und erst, wenn die erste Nahfassung sie braucht
// - Fernfassungen (`hi` = false) kommen mit einem Material plus Boden aus
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { addCampfireFlames, addFireSparks, addSoftSmoke } from './effekte';
import { hash01, type BauKit } from './kit';
import {
  bakeTextures, clothTextures, frame, PartBin, partMaterials, pol, range, shade, soft, TAU, tileNoise, tuft, v3,
  type PartMaterials, type TexSet, type V,
} from './teile';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Farben ──────────────────────────────────────────
export const BARK = [0xc49a72, 0xb58a64, 0xcfa883];
export const PEELED = [0xe6b67c, 0xdca669, 0xefc48e];
export const FRESH = 0xffdfae;
export const ROPE = 0xf0cb94;
export const STRAW = [0xf3c877, 0xe8b665, 0xfbd894, 0xd9a35a];
export const OCHRE = 0xc4512c;
export const BONE = 0xecdab6;
export const STONE = [0xd6bf9c, 0xc4b092, 0xe2c698, 0xb8a78e];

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

export interface UrzeitMaterials extends Pick<PartMaterials, 'wood' | 'stone' | 'soil' | 'plant'> {
  parts: PartMaterials;
  bark: THREE.Material; end: THREE.Material; rope: THREE.Material; straw: THREE.Material; hide: THREE.Material; flame: THREE.Material; ember: THREE.Material;
}
const nearCache = new WeakMap<BauKit, UrzeitMaterials>();

/** Material-Satz der Urzeit; von weitem trägt ein Material alles. */
export function urzeitMaterials(kit: BauKit, far: boolean): UrzeitMaterials {
  const parts = partMaterials(kit), { wood, stone, soil, plant } = parts;
  // Von weitem trägt ein Material alles: ein Zeichenaufruf für das ganze Gebäude plus Boden
  if (far) return { parts, wood, soil, stone: wood, plant: wood, bark: wood, end: wood, rope: wood, straw: wood, hide: wood, flame: wood, ember: wood };
  const hit = nearCache.get(kit);
  if (hit) return hit;
  const std = (tex: TexSet | null, normal: number, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({
      ...(tex ?? {}), normalScale: new THREE.Vector2(normal, normal),
      vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.75, ...o,
    });
  const mats: UrzeitMaterials = {
    parts, wood, stone, soil, plant,
    bark: std(barkTextures(), 1.1),
    end: std(endTextures(), 0.8),
    rope: std(ropeTextures(), 1),
    straw: std(strawTextures(), 0.9, { side: THREE.DoubleSide }),
    hide: std(clothTextures(), 0.25, { side: THREE.DoubleSide }),
    ember: new THREE.MeshBasicMaterial({ vertexColors: true }),
    flame: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
  };
  nearCache.set(kit, mats);
  return mats;
}

// ── Grundteile ──────────────────────────────────────

/** Baut die Teile einer Fassung; `hi` = Nahfassung. */
export class UrzeitBuilder {
  readonly b: PartBin;
  /** `coarse` = Kleinteile der Fernfassung (Steine, Gras) mit noch weniger Flächen. */
  constructor(readonly m: UrzeitMaterials, readonly hi: boolean, coarse = false, bin?: PartBin) { this.b = bin ?? new PartBin(coarse); }

  /** Rechtwinkliges System um eine Achse (Y = Achse), so dass Flächen aus (sin, cos) nach außen zeigen. */
  axes(dir: V, ref?: V): [V, V] {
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
  tube(mat: THREE.Material, pts: V[], r: number | ((t: number) => number), ref: V, tint: THREE.Color | ((t: number) => THREE.Color), o: { sides?: number; closed?: boolean; vScale?: number; uScale?: number } = {}) {
    const n = pts.length, sides = o.sides ?? 4, total = o.closed ? n : n - 1;
    const len: number[] = [0];
    for (let i = 1; i <= total; i++) len.push(len[i - 1] + pts[i % n].distanceTo(pts[i - 1]));
    this.b.grid(mat, range(0, TAU, sides), range(0, total, total), (a, k) => {
      const i = Math.round(k), at = pts[i % n];
      const prev = o.closed ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)], next = o.closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
      const t = next.clone().sub(prev).normalize(), [x, z] = this.axes(t, ref), rr = typeof r === 'number' ? r : r(k / total);
      return {
        p: at.clone().addScaledVector(x, Math.sin(a) * rr).addScaledVector(z, Math.cos(a) * rr),
        uv: [(a / TAU) * (o.uScale ?? 1), len[i] * (o.vScale ?? 9)], c: typeof tint === 'function' ? tint(k / total) : tint,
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

  /** Feinheit der größeren Steine; Gebäude mit sehr vielen Teilen setzen sie herab. */
  stones: [number, number] = [12, 8];

  /** Runder Feld- oder Bachkiesel (viele Flächen, damit nichts kantig wirkt). */
  pebble(c: V, sx: number, sy: number, sz: number, seed: number) {
    const [nu, nv] = !this.hi ? [5, 3] : Math.max(sx, sz) < 0.12 ? [Math.min(9, this.stones[0]), Math.min(6, this.stones[1])] : this.stones;
    this.b.within(frame(c, hash01(seed) * TAU), () =>
      this.b.blob(this.m.stone, v3(0, 0, 0), sx, sy, sz, shade(STONE[Math.floor(hash01(seed + 1) * STONE.length)], seed, 0.1), seed, 0.86, this.hi ? 0.035 : 0, nu, nv));
  }
}

/**
 * Findling: groß, rund und unregelmäßig, mit weich abgeschliffenen Flächen, hellen Flechten und Moos obenauf (`moss` 0…1).
 * Rückgabe: Punkt auf der Oberfläche in Richtung `d` (Länge egal, `lift` hebt ab), z. B. für Malerei.
 */
export function boulder(t: UrzeitBuilder, at: V, sx: number, sy: number, sz: number, seed: number, o: { tint?: number; moss?: number; ry?: number } = {}): (d: V, lift?: number) => V {
  const { b, m, hi } = t, big = Math.max(sx, sy, sz), turn = frame(at, o.ry ?? 0), base = new THREE.Color(o.tint ?? STONE[seed % STONE.length]), green = new THREE.Color(0x8fa050), lichen = new THREE.Color(0xf3e8cc);
  const cuts = range(0, 5, 5).map((i) => ({ n: v3(hash01(seed + i * 3) - 0.5, (hash01(seed + i * 3 + 1) - 0.35) * 0.9, hash01(seed + i * 3 + 2) - 0.5).normalize(), k: 0.84 + hash01(seed + i * 5) * 0.12 }));
  const rad = (d: V) => {
    let r = 1 + (soft(d.x * 1.5 + 20 + seed, d.y * 1.5 + d.z * 0.8 + 20, 311) - 0.5) * 0.26 + (soft(d.z * 1.7 + 20, d.x * 0.9 - d.y * 1.4 + 20 + seed, 312) - 0.5) * 0.22;
    // Ebenen schneiden Kuppen ab, `max` mit weichem Übergang: abgeschliffen statt kantig
    for (const c of cuts) { const q = r * d.dot(c.n) - c.k; if (q > -0.08) r -= Math.min(q + 0.08, Math.pow(q + 0.08, 2) / 0.32 + 0.02 * smoothstep(q, -0.08, 0.1)) * 0.75; }
    return hi ? r + (soft(d.x * 7 + 30, d.y * 7 + d.z * 5 + 30, 313) - 0.5) * 0.035 : r;
  };
  const at0 = (dir: V, lift = 0) => { const d = dir.clone().normalize(), r = rad(d) + lift / big; return v3(d.x * sx * r, d.y * sy * r, d.z * sz * r); };
  const nu = hi ? (big > 0.7 ? 40 : 22) : big > 0.7 ? 10 : 7, nv = hi ? (big > 0.7 ? 24 : 13) : big > 0.7 ? 6 : 4;
  b.within(turn, () => b.grid(m.stone, range(0, TAU, nu), range(-Math.PI / 2, Math.PI / 2, nv), (a, e) => {
    const d = v3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), p = at0(d), n = soft(p.x * 2.6 + 40, p.z * 2.6 + p.y * 1.7 + 40 + seed, 314);
    const c = base.clone().multiplyScalar(0.92 + 0.18 * soft(p.y * 5 + 30, p.x * 0.9 + 30, 315)).lerp(lichen, 0.55 * smoothstep(n, 0.62, 0.8));
    return { p, uv: [(a / TAU) * Math.max(1, Math.round(3 * (sx + sz))), e * sy * 1.4], c: c.lerp(green, (o.moss ?? 0) * smoothstep(d.y + (n - 0.5) * 0.9, 0.45, 0.8)), s: 0.72 + 0.28 * smoothstep(d.y, -0.7, 0.2) };
  }, { closed: true }));
  return (d, lift) => at0(d, lift).applyMatrix4(turn);
}

/** Flacher, rund geschliffener Stein (Trittstein, Amboss, Reibstein); Ursprung = Mitte der Unterseite, Oberseite bei y = `h`. */
export function flatStone(t: UrzeitBuilder, sx: number, h: number, sz: number, tint: THREE.Color, seed: number) {
  const { b, m, hi } = t, prof = hi ? [[0.001, 0], [0.86, 0], [0.97, 0.22], [1, 0.5], [0.96, 0.78], [0.86, 0.95], [0.7, 1], [0.35, 0.985], [0.001, 0.98]] : [[0.98, 0], [0.9, 0.9], [0.001, 1]];
  b.grid(m.stone, range(0, TAU, hi ? 30 : 8), prof.map((_, i) => i), (a, i) => {
    const [k, y] = prof[i], r = k * (1 + (soft(Math.sin(a) * 1.4 + 20 + seed, Math.cos(a) * 1.4 + 20, 316) - 0.5) * 0.34), x = Math.sin(a) * r * sx, z = Math.cos(a) * r * sz, wrap = 1 + ((1 - y) * h) / Math.max(sx, sz);
    return { p: v3(x, (y + (hi && i > 4 ? (soft(x * 5 + 20, z * 5 + 20 + seed, 317) - 0.5) * 0.08 : 0)) * h, z), uv: [x * wrap * 1.5 + seed * 0.37, z * wrap * 1.5], c: tint, s: 0.76 + 0.24 * Math.min(1, y * 1.4) };
  }, { closed: true });
}

export const bark = (s: number) => shade(BARK[Math.floor(hash01(s) * 3)], s + 1, 0.1);
export const peeled = (s: number) => shade(PEELED[Math.floor(hash01(s) * 3)], s + 1, 0.09);

// ── Felle, Schädel, Speere, Körbe ───────────────────

/** Umriss eines aufgespannten Fells (Hals oben, vier Beine, Schwanz). */
export const hideRim = (a: number) => {
  const lobe = (c: number, w: number, h: number) => h * Math.exp(-Math.pow(Math.atan2(Math.sin(a - c), Math.cos(a - c)) / w, 2));
  return 0.62 + lobe(0, 0.3, 0.3) + lobe(0.85, 0.17, 0.4) + lobe(-0.85, 0.17, 0.4) + lobe(2.25, 0.17, 0.5) + lobe(-2.25, 0.17, 0.5) + lobe(Math.PI, 0.13, 0.36) + 0.025 * Math.sin(a * 13);
};

/**
 * Fell mit einzelnen Haaren; lokaler Ursprung = Fellmitte, +Z nach außen.
 * `warp` legt es über eine Rundung: liefert zu jedem Punkt (x, y) des flachen Fells dessen Lage im Raum (Z = Haarseite).
 */
export function hide(t: UrzeitBuilder, w: number, h: number, colors: [number, number, number], seed: number, o: { hairs?: number; warp?: (x: number, y: number) => THREE.Matrix4; ties?: boolean } = {}) {
  const { b, m, hi } = t;
  const at = (a: number, k: number) => {
    const r = hideRim(a) * k, x = Math.sin(a) * r * w, y = Math.cos(a) * r * h;
    return v3(x, y, 0.03 + 0.022 * Math.sin(x * 9 + seed) * k + 0.05 * k * k * soft(x * 5 + seed, y * 5 + 4, 95) + Math.max(0, -y) * 0.05);
  };
  const lay = (p: V) => (o.warp ? v3(0, 0, p.z).applyMatrix4(o.warp(p.x, p.y)) : p);
  const [c0, c1, c2] = colors.map((c) => new THREE.Color(c));
  const tone = (p: V) => {
    const spot = smoothstep(soft(p.x * 6.5 + seed * 3, p.y * 6.5 + 7, 96), 0.53, 0.6), back = Math.exp(-Math.pow(p.x / (w * 0.13), 2));
    return c0.clone().lerp(c1, spot).lerp(c2, back * 0.75);
  };
  b.grid(m.hide, range(0, TAU, hi ? 56 : 12), hi ? range(0.001, 1, o.warp ? 12 : 7) : o.warp ? [0.001, 0.4, 1] : [0.001, 1], (a, k) => { const p = at(a, k); return { p: lay(p), uv: [p.x, p.y], c: tone(p).multiplyScalar(hi ? 0.8 : 1) }; }, { closed: true, flip: true });
  if (!hi) return;
  const rimHairs = Math.round((o.hairs ?? 4200) * 0.119);
  for (let i = 0; i < (o.hairs ?? 4200); i++) {
    const a = hash01(seed + i * 3) * TAU, k = i < rimHairs ? 0.985 : Math.sqrt(hash01(seed + i * 3 + 1)), p = at(a, k);
    const edge = i < rimHairs, d = v3((hash01(i) - 0.5) * 0.55 + (edge ? Math.sin(a) * 0.7 : 0), edge ? Math.cos(a) * 0.5 - 0.7 : -1, 0.2 + hash01(i + 5) * 0.32).normalize();
    const c = shade(0xffffff, i, 0.16).multiply(tone(p)), face = v3(0, 0.25, 1), len = 0.05 + hash01(i + 9) * 0.045;
    if (o.warp) {
      const f = o.warp(p.x, p.y);
      d.transformDirection(f);
      face.transformDirection(f);
    }
    t.blade(m.plant, lay(p.add(v3(0, 0, 0.004))), d, len, 0.012, face, c, 0.8, 1.12);
  }
  if (o.ties === false) return;
  // Schnüre an den Beinen
  for (const a of [0.85, -0.85, 2.25, -2.25]) {
    const p = at(a, 0.93), q = p.clone().add(v3(Math.sin(a) * 0.12, Math.cos(a) * 0.14, -0.02));
    t.tube(m.rope, [p.clone().add(v3(0, 0, 0.02)), p.clone().lerp(q, 0.5).add(v3(0, 0, 0.025)), q], 0.011, v3(0, 0, 1), shade(ROPE, a));
    b.blob(m.rope, p.clone().add(v3(0, 0, 0.022)), 0.022, 0.022, 0.018, shade(ROPE, a + 1), seed, 1, 0.05, 7, 5);
  }
}

/** Auerochsenschädel mit Hörnern; lokaler Ursprung = Stirn, +Z nach außen. */
export function skull(t: UrzeitBuilder, size: number) {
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
export function spear(t: UrzeitBuilder, p: V, q: V, seed: number, feathers = true) {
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

/** Geflochtener Korb; Ursprung = Bodenmitte. `farTop` = Farbe des Inhalts in der Fernfassung, `fine` = false spart Flächen, wo viele Körbe stehen. */
export function basket(t: UrzeitBuilder, R: number, h: number, seed: number, fill: boolean, farTop = fill ? 0xc4b092 : 0xa8503a, fine = true) {
  const { b, m, hi } = t, n = fine ? 28 : 18, rows = fine ? 10 : 6;
  const prof = (k: number) => R * (0.74 + 0.3 * Math.sin(k * 1.9));
  if (!hi) {
    b.grid(m.wood, range(0, TAU, 7), [0, rows], (a, k) => ({ p: pol(a, prof(k / rows), (k / rows) * h), uv: [a, k * 0.03], c: shade(0xc79556, seed) }), { closed: true });
    b.grid(m.wood, range(0, TAU, 7), [0, 1], (a, k) => ({ p: pol(a, k * prof(1), h * 0.94), uv: [a, k], c: shade(farTop, seed) }), { closed: true, flip: true });
    return;
  }
  // innen genügt ein grobes Geflecht
  for (const flip of [false, true]) b.grid(m.wood, range(0, TAU, flip ? n : n * 2), range(0, rows, flip ? rows : rows * 2), (a, k) => {
    const wave = Math.cos((a / TAU) * n * Math.PI + Math.floor(k) * Math.PI) * Math.sin((k % 1) * Math.PI);
    return { p: pol(a, prof(k / rows) + wave * 0.011 - (flip ? 0.012 : 0), (k / rows) * h), uv: [a * 0.6, k * 0.03], c: shade(0xcf9d5c, seed + Math.floor(k), 0.12), s: 0.84 + wave * 0.18 - (k % 1 === 0 ? 0.24 : 0) };
  }, { closed: true, flip });
  b.lathe(m.wood, [[prof(1) - 0.02, h], [prof(1), h + 0.018], [prof(1) + 0.022, h], [prof(1), h - 0.018]], 24, (a) => shade(0xb98548, Math.floor(a * 6), 0.16));
  if (fill) for (let i = 0; i < 12; i++) {
    const a = i * 2.4, r = Math.sqrt(i / 12) * R * 0.72;
    t.pebble(pol(a, r, h * 0.94 + (i < 4 ? 0.05 : 0)), 0.068, 0.055, 0.062, seed + i);
  }
}

/** Flamme aus drei ineinander steckenden Tropfen, Ursprung = Fackelkopf. */
export function buildFlame(m: UrzeitMaterials): THREE.Group {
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


/** Legt ein Fell quer über einen Stamm mit Radius `r` (Achse = X); die Enden hängen gerade herab. */
export const overLog = (r: number) => (x: number, y: number): THREE.Matrix4 => {
  const f = clamp(-y / r, -1.45, 1.45), rest = Math.abs(y / r) > 1.45 ? Math.abs(y) - r * 1.45 : 0, s = Math.sin(f), c = Math.cos(f);
  return new THREE.Matrix4().makeBasis(v3(1, 0, 0), v3(0, s, -c), v3(0, c, s)).setPosition(v3(x, c * r - rest, s * r));
};

// ── Farbe auf Leder, Stein und Holz ─────────────────

/** Gemalter Strich: flaches Band entlang `pts`, `nrm` gibt je Punkt die Flächennormale an. */
export function stroke(t: UrzeitBuilder, pts: V[], nrm: (p: V, i: number) => V, w: number | ((k: number) => number), color: number) {
  const n = pts.length, c = new THREE.Color(color);
  t.b.grid(t.m.stone, [-1, 1], range(0, n - 1, n - 1), (s, q) => {
    const i = Math.round(q), nn = nrm(pts[i], i), dir = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
    const side = dir.cross(nn).normalize(), ww = (typeof w === 'number' ? w : w(i / (n - 1))) * (0.85 + 0.3 * hash01(i * 3 + n));
    return { p: pts[i].clone().addScaledVector(side, (s * ww) / 2), uv: [s * 0.1, i * 0.05], c };
  });
}

/** Höhlenmalerei: Strichfiguren in Einheiten von rund 1 (x nach rechts, y nach oben). */
export const MOTIFS: Record<'stag' | 'aurochs' | 'hunter' | 'sun' | 'spiral' | 'hand' | 'zigzag' | 'axe' | 'logs' | 'stones' | 'reeds' | 'spears' | 'fish' | 'berries' | 'jar' | 'leaf' | 'tree' | 'grain' | 'goat' | 'blocks' | 'spade' | 'chisel' | 'drops' | 'fox' | 'flame' | 'bricks' | 'bread' | 'saw' | 'point' | 'vest' | 'rope' | 'pelt' | 'horse' | 'ram' | 'tablet' | 'hen' | 'flax' | 'bull' | 'pick' | 'ingot' | 'crucible' | 'loom' | 'bow' | 'arrow' | 'plates' | 'ham' | 'saltpan', Array<{ w: number; p: Array<[number, number]> }>> = (() => {
  const arc = (x: number, y: number, r: number, a0: number, a1: number, n: number, grow = 0) => range(a0, a1, n).map((a, i): [number, number] => [x + Math.cos(a) * (r + grow * i), y + Math.sin(a) * (r + grow * i)]);
  return {
    stag: [
      { w: 0.17, p: [[-0.36, 0.0], [-0.1, 0.03], [0.14, 0.0], [0.3, 0.08]] }, { w: 0.08, p: [[0.26, 0.06], [0.36, 0.22], [0.42, 0.36]] }, { w: 0.07, p: [[0.4, 0.36], [0.56, 0.29]] },
      { w: 0.035, p: [[-0.36, 0.0], [-0.42, -0.2], [-0.38, -0.46]] }, { w: 0.035, p: [[-0.28, -0.02], [-0.24, -0.24], [-0.3, -0.46]] }, { w: 0.035, p: [[0.16, -0.02], [0.14, -0.24], [0.2, -0.46]] }, { w: 0.035, p: [[0.26, 0.0], [0.34, -0.2], [0.3, -0.44]] },
      { w: 0.028, p: [[0.4, 0.38], [0.3, 0.54], [0.34, 0.74]] }, { w: 0.024, p: [[0.32, 0.52], [0.18, 0.6]] }, { w: 0.024, p: [[0.33, 0.64], [0.2, 0.74]] },
      { w: 0.028, p: [[0.44, 0.38], [0.54, 0.54], [0.52, 0.74]] }, { w: 0.024, p: [[0.53, 0.52], [0.66, 0.6]] }, { w: 0.024, p: [[0.53, 0.64], [0.66, 0.73]] },
    ],
    aurochs: [
      { w: 0.26, p: [[-0.44, 0.02], [-0.2, 0.05], [0.08, 0.1], [0.26, 0.08]] }, { w: 0.16, p: [[0.26, 0.1], [0.46, 0.02], [0.56, -0.06]] },
      { w: 0.045, p: [[-0.44, 0.0], [-0.5, -0.2], [-0.46, -0.4]] }, { w: 0.045, p: [[-0.32, -0.04], [-0.3, -0.24], [-0.34, -0.4]] }, { w: 0.045, p: [[0.12, -0.04], [0.1, -0.24], [0.16, -0.4]] }, { w: 0.045, p: [[0.26, -0.02], [0.3, -0.22], [0.26, -0.4]] },
      { w: 0.032, p: [[0.42, 0.08], [0.44, 0.26], [0.58, 0.34]] }, { w: 0.032, p: [[0.48, 0.05], [0.58, 0.18], [0.72, 0.2]] }, { w: 0.025, p: [[-0.46, 0.08], [-0.58, 0.0], [-0.6, -0.2]] },
    ],
    hunter: [
      { w: 0.07, p: [[0, 0.28], [0, -0.05]] }, { w: 0.09, p: arc(0, 0.4, 0.035, 0, TAU, 8) }, { w: 0.04, p: [[0, -0.05], [-0.12, -0.24], [-0.16, -0.46]] }, { w: 0.04, p: [[0, -0.05], [0.12, -0.22], [0.22, -0.42]] },
      { w: 0.035, p: [[0, 0.22], [0.16, 0.16], [0.26, 0.26]] }, { w: 0.035, p: [[0, 0.22], [-0.16, 0.14], [-0.22, 0.02]] }, { w: 0.02, p: [[-0.2, 0.18], [0.26, 0.26], [0.66, 0.34]] },
    ],
    sun: [{ w: 0.07, p: arc(0, 0, 0.2, 0, TAU, 18) }, ...range(0, 9, 9).map((i) => { const a = (i / 10) * TAU, c = Math.cos(a), s = Math.sin(a); return { w: 0.045, p: [[c * 0.3, s * 0.3], [c * 0.46, s * 0.46]] as Array<[number, number]> }; })],
    spiral: [{ w: 0.06, p: arc(0, 0, 0.03, 0, TAU * 2.6, 44, 0.0094) }],
    hand: [{ w: 0.24, p: [[0, -0.2], [0, 0.08]] }, ...[[-0.1, 0.08, -0.15, 0.36], [-0.035, 0.1, -0.05, 0.43], [0.035, 0.1, 0.05, 0.42], [0.1, 0.06, 0.15, 0.34], [-0.1, -0.12, -0.27, 0.06]].map(([a, b, c, d]) => ({ w: 0.062, p: [[a, b], [c, d]] as Array<[number, number]> }))],
    // Zeichen der Lager: was darin liegt
    axe: [{ w: 0.075, p: [[-0.26, -0.5], [-0.06, 0.02], [0.08, 0.5]] }, { w: 0.2, p: [[-0.1, 0.27], [0.14, 0.24]] }, { w: 0.3, p: [[0.14, 0.24], [0.3, 0.2]] }, { w: 0.03, p: [[-0.08, 0.12], [0.1, 0.08]] }],
    logs: [[-0.24, -0.2], [0.24, -0.2], [0, 0.2]].flatMap(([x, y]) => [{ w: 0.06, p: arc(x, y, 0.19, 0, TAU, 16) }, { w: 0.045, p: arc(x, y, 0.085, 0, TAU, 10) }]),
    stones: [[-0.25, -0.24, 0.22], [0.24, -0.26, 0.2], [0, 0.1, 0.19], [0.02, 0.38, 0.12]].map(([x, y, r]) => ({ w: r, p: arc(x, y, r / 2, 0, TAU, 14) })),
    reeds: [...[[-0.34, 0.3], [-0.16, 0.42], [0, 0.5], [0.17, 0.4], [0.34, 0.28]].flatMap(([x, y]) => [{ w: 0.032, p: [[x * 0.35, -0.5], [x * 0.3, -0.12], [x, y]] as Array<[number, number]> }, { w: 0.1, p: [[x * 0.86, y - 0.08], [x * 1.02, y + 0.1]] as Array<[number, number]> }]), { w: 0.07, p: [[-0.17, -0.14], [0.17, -0.14]] }],
    spears: [...[-1, 1].flatMap((s) => [{ w: 0.05, p: [[s * -0.36, -0.48], [s * 0.3, 0.36]] as Array<[number, number]> }, { w: 0.13, p: [[s * 0.28, 0.33], [s * 0.34, 0.41]] as Array<[number, number]> }]), { w: 0.08, p: arc(0, -0.04, 0.22, 0, TAU, 18) }, { w: 0.14, p: [[-0.02, -0.04], [0.02, -0.04]] }],
    fish: [{ w: 0.05, p: [[-0.3, 0], [-0.1, 0.17], [0.14, 0.2], [0.34, 0.12], [0.48, 0], [0.34, -0.12], [0.14, -0.2], [-0.1, -0.17], [-0.3, 0]] }, { w: 0.05, p: [[-0.3, 0], [-0.5, 0.18], [-0.44, 0], [-0.5, -0.18], [-0.3, 0]] }, { w: 0.05, p: [[0.32, 0.03], [0.35, 0.03]] }, ...[-0.08, 0.05, 0.18].map((x) => ({ w: 0.035, p: [[x, 0.11], [x + 0.05, 0], [x, -0.11]] as Array<[number, number]> }))],
    berries: [{ w: 0.05, p: [[-0.04, 0.5], [0.02, 0.3], [0, 0.08]] }, { w: 0.05, p: [[0.02, 0.3], [0.2, 0.16]] }, { w: 0.05, p: [[0.02, 0.3], [-0.18, 0.18]] }, { w: 0.13, p: [[0.05, 0.36], [0.2, 0.44], [0.32, 0.42]] },
      ...[[0, -0.08, 0.2], [0.24, 0.02, 0.18], [-0.22, 0.04, 0.18], [0.13, -0.3, 0.17], [-0.12, -0.32, 0.17]].map(([x, y, r]) => ({ w: r, p: arc(x, y, r / 2, 0, TAU, 12) }))],
    jar: [{ w: 0.06, p: [[-0.16, 0.46], [-0.12, 0.26], [-0.34, 0.04], [-0.32, -0.24], [-0.16, -0.46], [0.16, -0.46], [0.32, -0.24], [0.34, 0.04], [0.12, 0.26], [0.16, 0.46], [-0.16, 0.46]] }, { w: 0.05, p: [[-0.3, 0.08], [-0.2, -0.08], [-0.1, 0.08], [0, -0.08], [0.1, 0.08], [0.2, -0.08], [0.3, 0.08]] }, { w: 0.05, p: [[-0.3, -0.2], [0.3, -0.2]] }],
    leaf: [{ w: 0.045, p: [[0, -0.52], [0.02, 0], [0, 0.44]] }, ...[-0.3, -0.08, 0.14].flatMap((y) => [-1, 1].map((d) => ({ w: 0.12, p: [[d * 0.05, y + 0.02], [d * 0.2, y + 0.12], [d * 0.32, y + 0.24]] as Array<[number, number]> }))), { w: 0.13, p: [[0, 0.36], [0, 0.5]] }],
    tree: [{ w: 0.07, p: [[0, -0.52], [0, 0.44]] }, ...[-0.26, -0.02, 0.2].map((y, i) => ({ w: 0.085, p: [[-0.38 + i * 0.09, y - 0.1], [0, y + 0.18], [0.38 - i * 0.09, y - 0.1]] as Array<[number, number]> }))],
    grain: [{ w: 0.045, p: [[0, -0.54], [0, 0.42]] }, ...[-0.14, 0.0, 0.14, 0.28].flatMap((y) => [-1, 1].map((d) => ({ w: 0.1, p: [[d * 0.07, y], [d * 0.17, y + 0.12]] as Array<[number, number]> }))), { w: 0.1, p: [[0, 0.42], [0, 0.56]] }],
    goat: [
      { w: 0.24, p: [[-0.36, 0.02], [-0.1, 0.05], [0.16, 0.04]] }, { w: 0.13, p: [[0.16, 0.08], [0.3, 0.3]] }, { w: 0.13, p: [[0.28, 0.33], [0.46, 0.25]] }, { w: 0.04, p: [[0.42, 0.2], [0.41, 0.06]] },
      ...[[-0.4, -0.44], [-0.28, -0.32], [0.06, 0.08], [0.2, 0.18]].map(([a, b], i) => ({ w: 0.042, p: [[a, -0.04], [b + (i % 2 ? 0.04 : -0.03), -0.24], [b, -0.48]] as Array<[number, number]> })),
      { w: 0.042, p: [[0.3, 0.38], [0.24, 0.56], [0.08, 0.62], [-0.06, 0.52]] }, { w: 0.05, p: [[-0.46, 0.08], [-0.56, 0.2]] },
    ],
    blocks: [[-0.27, -0.3, 0.46], [0.27, -0.3, 0.46], [0, 0.06, 0.46], [0, 0.4, 0.3]].map(([x, y, w]) => ({ w: 0.055, p: [[x - w / 2, y - 0.15], [x + w / 2, y - 0.15], [x + w / 2, y + 0.13], [x - w / 2, y + 0.13], [x - w / 2, y - 0.17]] as Array<[number, number]> })),
    spade: [{ w: 0.07, p: [[0, 0.52], [0, -0.05]] }, { w: 0.07, p: [[-0.14, 0.52], [0.14, 0.52]] }, { w: 0.3, p: [[0, -0.02], [0, -0.34]] }, { w: 0.18, p: [[0, -0.34], [0, -0.48]] }],
    chisel: [{ w: 0.07, p: [[-0.36, -0.44], [0.16, 0.24]] }, { w: 0.24, p: [[0.0, 0.36], [0.3, 0.12]] }, { w: 0.08, p: [[0.36, -0.44], [-0.04, 0.02]] }, { w: 0.05, p: [[-0.3, 0.2], [-0.44, 0.34]] }, { w: 0.05, p: [[-0.2, 0.32], [-0.26, 0.5]] }],
    drops: [...[[0, 0.26, 0.3], [-0.24, -0.12, 0.22], [0.24, -0.12, 0.22]].map(([x, y, r]) => ({ w: 0.055, p: [[x, y + r], [x - r * 0.52, y - r * 0.1], [x - r * 0.3, y - r * 0.55], [x + r * 0.3, y - r * 0.55], [x + r * 0.52, y - r * 0.1], [x, y + r]] as Array<[number, number]> })), { w: 0.06, p: range(0, 12, 12).map((i): [number, number] => [-0.48 + i * 0.08, -0.42 + 0.05 * Math.sin(i * 1.57)]) }],
    fox: [
      { w: 0.2, p: [[-0.24, 0.0], [0.0, 0.04], [0.2, 0.05]] }, { w: 0.13, p: [[0.2, 0.09], [0.34, 0.2]] }, { w: 0.1, p: [[0.3, 0.22], [0.52, 0.13]] }, { w: 0.05, p: [[0.3, 0.24], [0.27, 0.38]] }, { w: 0.05, p: [[0.36, 0.25], [0.37, 0.38]] },
      ...[[-0.28, -0.4], [-0.18, -0.24], [0.1, 0.02], [0.2, 0.26]].map(([a, b]) => ({ w: 0.045, p: [[a, -0.04], [(a + b) / 2 + 0.03, -0.22], [b, -0.42]] as Array<[number, number]> })),
      { w: 0.12, p: [[-0.28, 0.04], [-0.44, 0.16], [-0.5, 0.36]] }, { w: 0.06, p: [[-0.5, 0.36], [-0.47, 0.48]] },
    ],
    flame: [
      { w: 0.075, p: [[0.02, 0.56], [0.1, 0.3], [0.3, 0.06], [0.33, -0.2], [0.2, -0.42], [0, -0.48], [-0.2, -0.42], [-0.33, -0.2], [-0.28, 0.06], [-0.16, 0.2], [-0.12, 0.06], [-0.04, 0.3], [0.02, 0.56]] },
      { w: 0.13, p: [[0.02, 0.0], [0.09, -0.16], [0.02, -0.32], [-0.07, -0.18], [0.02, 0.0]] },
    ],
    bricks: [[-0.24, -0.34], [0.24, -0.34], [-0.48, -0.1], [0, -0.1], [0.48, -0.1], [-0.24, 0.14], [0.24, 0.14], [0, 0.38]].map(([x, y]) => ({ w: 0.17, p: [[x - 0.13, y], [x + 0.13, y]] as Array<[number, number]> })),
    bread: [
      { w: 0.07, p: arc(0, 0, 0.42, 0, TAU, 22) }, { w: 0.05, p: [[-0.26, -0.26], [0.26, 0.26]] }, { w: 0.05, p: [[0.26, -0.26], [-0.26, 0.26]] },
      ...[[0, 0.24], [0, -0.24], [0.24, 0], [-0.24, 0]].map(([x, y]) => ({ w: 0.09, p: arc(x, y, 0.025, 0, TAU, 8) })),
    ],
    saw: [
      { w: 0.12, p: [[-0.5, 0.1], [0.5, 0.1]] }, { w: 0.05, p: range(0, 12, 12).map((i): [number, number] => [-0.48 + i * 0.08, i % 2 ? -0.18 : 0.02]) },
      ...[-0.54, 0.54].map((x) => ({ w: 0.075, p: [[x, 0.44], [x, -0.44]] as Array<[number, number]> })), { w: 0.05, p: [[-0.54, 0.4], [0.54, 0.4]] },
    ],
    point: [
      { w: 0.06, p: [[0, 0.56], [0.2, 0.22], [0.34, -0.2], [0.12, -0.1], [0.11, -0.44], [-0.11, -0.44], [-0.12, -0.1], [-0.34, -0.2], [-0.2, 0.22], [0, 0.56]] },
      { w: 0.05, p: [[0, 0.42], [0, -0.1]] }, ...[0.16, -0.02].flatMap((y) => [-1, 1].map((d) => ({ w: 0.035, p: [[0, y + 0.06], [d * 0.18, y - 0.04]] as Array<[number, number]> }))),
    ],
    vest: [
      { w: 0.065, p: [[-0.14, 0.46], [-0.4, 0.38], [-0.44, 0.14], [-0.28, 0.08], [-0.32, -0.44], [0.32, -0.44], [0.28, 0.08], [0.44, 0.14], [0.4, 0.38], [0.14, 0.46], [0, 0.32], [-0.14, 0.46]] },
      ...[-0.02, -0.18, -0.32].map((y) => ({ w: 0.05, p: [[-0.24, y], [0.24, y]] as Array<[number, number]> })), { w: 0.05, p: [[0, 0.28], [0, 0.04]] },
    ],
    horse: [
      { w: 0.25, p: [[-0.36, 0.02], [-0.1, 0.04], [0.14, 0.04]] }, { w: 0.17, p: [[0.12, 0.06], [0.24, 0.24], [0.31, 0.38]] }, { w: 0.12, p: [[0.29, 0.38], [0.42, 0.3], [0.52, 0.2]] }, { w: 0.05, p: [[0.3, 0.42], [0.31, 0.54]] },
      { w: 0.06, p: [[0.02, 0.18], [0.12, 0.34], [0.22, 0.48]] }, { w: 0.07, p: [[-0.46, 0.06], [-0.58, -0.04], [-0.6, -0.26]] },
      ...[[-0.42, -0.46], [-0.3, -0.3], [0.08, 0.04], [0.2, 0.28]].map(([a, b], i) => ({ w: 0.055, p: [[a, -0.05], [(a + b) / 2 + (i < 2 ? -0.03 : 0.04), -0.26], [b, -0.5]] as Array<[number, number]> })),
    ],
    ram: [
      { w: 0.36, p: [[-0.3, 0.04], [-0.06, 0.07], [0.12, 0.05]] }, { w: 0.17, p: [[0.2, 0.16], [0.36, 0.14], [0.46, 0.04]] }, { w: 0.05, p: arc(0.24, 0.24, 0.03, 0.4, TAU * 1.5, 22, 0.0066) },
      ...[-0.34, -0.2, 0.04, 0.16].map((q) => ({ w: 0.055, p: [[q, -0.1], [q, -0.44]] as Array<[number, number]> })), { w: 0.06, p: [[-0.48, 0.06], [-0.54, -0.08]] },
    ],
    bull: [
      { w: 0.3, p: [[-0.42, 0.04], [-0.1, 0.03], [0.14, 0.08], [0.24, 0.1]] }, { w: 0.24, p: [[0.1, 0.16], [0.28, 0.17]] }, { w: 0.2, p: [[0.24, 0.14], [0.42, 0.12]] }, { w: 0.13, p: [[0.4, 0.12], [0.5, 0.05], [0.56, -0.02]] },
      ...[[-0.48, -0.02], [-0.36, 0.04], [0.14, 0.03], [0.26, -0.01]].map(([x, dx]) => ({ w: 0.085, p: [[x, -0.02], [x + dx, -0.24], [x + dx * 0.4, -0.45]] as Array<[number, number]> })),
      { w: 0.045, p: [[0.4, 0.2], [0.47, 0.32], [0.62, 0.36], [0.7, 0.46]] }, { w: 0.045, p: [[0.36, 0.2], [0.36, 0.34], [0.46, 0.43], [0.47, 0.54]] }, { w: 0.035, p: [[-0.52, 0.12], [-0.64, 0.04], [-0.64, -0.2]] }, { w: 0.07, p: [[-0.64, -0.2], [-0.65, -0.28]] },
    ],
    hen: [
      { w: 0.34, p: [[-0.2, -0.04], [0.0, -0.08], [0.12, -0.02]] }, { w: 0.17, p: [[0.12, 0.04], [0.22, 0.22], [0.24, 0.34]] }, { w: 0.07, p: [[0.3, 0.34], [0.44, 0.29]] }, { w: 0.08, p: [[0.14, 0.46], [0.24, 0.5], [0.33, 0.44]] },
      ...[[-0.52, 0.32], [-0.58, 0.16], [-0.42, 0.42]].map(([x, y]) => ({ w: 0.075, p: [[-0.26, 0.0], [x * 0.8, y * 0.7], [x, y]] as Array<[number, number]> })), ...[-0.08, 0.07].map((x) => ({ w: 0.04, p: [[x, -0.2], [x, -0.46], [x + 0.11, -0.48]] as Array<[number, number]> })),
    ],
    flax: [
      ...[-0.24, 0, 0.24].map((x) => ({ w: 0.04, p: [[x * 0.2, -0.54], [x * 0.5, -0.1], [x, 0.22]] as Array<[number, number]> })), ...[[-0.24, 0.32], [0, 0.42], [0.24, 0.32]].flatMap(([x, y]) => range(0, 4, 4).map((i) => ({ w: 0.1, p: [[x, y], [x + Math.sin(i * 1.257) * 0.1, y + Math.cos(i * 1.257) * 0.1]] as Array<[number, number]> }))),
    ],
    tablet: [
      { w: 0.06, p: [[-0.34, -0.46], [0.34, -0.46], [0.34, 0.46], [-0.34, 0.46], [-0.34, -0.49]] },
      ...[0.28, 0.06, -0.16, -0.34].flatMap((y, i) => [-0.2, 0, 0.2].filter((_, k) => k < 3 - (i % 2)).map((q) => ({ w: 0.055, p: [[q - 0.05, y + 0.05], [q, y], [q + 0.02, y - 0.07]] as Array<[number, number]> }))),
    ],
    rope: [
      { w: 0.085, p: arc(0, 0.06, 0.4, 0, TAU, 24) }, { w: 0.085, p: arc(0, 0.06, 0.26, 0, TAU, 20) }, { w: 0.085, p: [[0.3, -0.2], [0.42, -0.4], [0.3, -0.54]] },
      ...[0.5, 2.6, 4.71].map((a) => ({ w: 0.055, p: [[Math.cos(a) * 0.17, 0.06 + Math.sin(a) * 0.17], [Math.cos(a) * 0.5, 0.06 + Math.sin(a) * 0.5]] as Array<[number, number]> })),
    ],
    pelt: [{ w: 0.06, p: range(0, TAU, 44).map((a): [number, number] => [Math.sin(a) * hideRim(a) * 0.46, Math.cos(a) * hideRim(a) * 0.52]) }, { w: 0.07, p: [[0, 0.24], [0, -0.26]] }],
    pick: [-1, 1].flatMap((s) => [{ w: 0.07, p: [[s * 0.36, -0.46], [-s * 0.26, 0.34]] as Array<[number, number]> }, { w: 0.1, p: range(-1, 1, 10).map((k): [number, number] => [-s * 0.27 + k * 0.27 * s, 0.36 + s * k * 0.12 - k * k * 0.17 + 0.06]) }]),
    ingot: [...[-0.26, -0.13, 0, 0.13, 0.26].map((x) => ({ w: 0.15, p: [[x, -0.34 + Math.abs(x) * -0.2], [x, 0.34 + Math.abs(x) * 0.2]] as Array<[number, number]> })), ...[-1, 1].flatMap((s) => [-1, 1].map((f) => ({ w: 0.15, p: [[s * 0.26, f * 0.36], [s * 0.44, f * 0.5]] as Array<[number, number]> })))],
    crucible: [{ w: 0.09, p: range(-1, 1, 14).map((k): [number, number] => [k * 0.4, -0.38 + Math.pow(Math.abs(k), 2.4) * 0.5]) }, { w: 0.09, p: [[-0.42, 0.13], [0.42, 0.13]] }, { w: 0.1, p: [[-0.26, -0.02], [0.26, -0.02]] }, ...[-0.22, 0, 0.22].map((x, i) => ({ w: 0.07, p: [[x, 0.24], [x + 0.06, 0.34], [x - 0.03, 0.42], [x, 0.54 + (i === 1 ? 0.08 : 0)]] as Array<[number, number]> }))],
    loom: [
      ...[-0.42, 0.42].map((x) => ({ w: 0.08, p: [[x, -0.5], [x, 0.5]] as Array<[number, number]> })), { w: 0.1, p: [[-0.52, 0.44], [0.52, 0.44]] }, ...[0.31, 0.17, 0.03].map((y) => ({ w: 0.11, p: [[-0.3, y], [0.3, y]] as Array<[number, number]> })),
      ...[-0.27, -0.09, 0.09, 0.27].flatMap((x) => [{ w: 0.03, p: [[x, 0], [x, -0.34]] as Array<[number, number]> }, { w: 0.1, p: [[x, -0.34], [x, -0.43]] as Array<[number, number]> }]),
    ],
    bow: [{ w: 0.08, p: range(-1, 1, 16).map((k): [number, number] => [0.3 - 0.52 * k * k, k * 0.52]) }, { w: 0.03, p: [[-0.22, 0.52], [-0.22, -0.52]] }, { w: 0.045, p: [[-0.36, 0], [0.5, 0]] }, { w: 0.05, p: [[0.38, 0.1], [0.52, 0], [0.38, -0.1]] }],
    arrow: [{ w: 0.06, p: [[-0.36, -0.36], [0.36, 0.36]] }, { w: 0.09, p: [[0.12, 0.42], [0.42, 0.42], [0.42, 0.12]] }, ...[0, 0.12, 0.24].flatMap((k) => [{ w: 0.055, p: [[-0.4 + k, -0.4 + k], [-0.56 + k, -0.38 + k]] as Array<[number, number]> }, { w: 0.055, p: [[-0.4 + k, -0.4 + k], [-0.38 + k, -0.56 + k]] as Array<[number, number]> }])],
    plates: [[0.3, 0.42], [0.08, 0.5], [-0.14, 0.42]].flatMap(([y, w]) => [{ w: 0.12, p: [[-w, y], [w, y]] as Array<[number, number]> }]).concat([{ w: 0.06, p: [[0, -0.52], [0, -0.26]] }, { w: 0.06, p: [[-0.13, -0.38], [0, -0.24], [0.13, -0.38]] }]),
    ham: [{ w: 0.34, p: [[-0.14, -0.2], [0.02, -0.06]] }, { w: 0.22, p: [[0.02, -0.04], [0.16, 0.14]] }, { w: 0.09, p: [[0.16, 0.14], [0.32, 0.34]] }, { w: 0.1, p: [[0.27, 0.38], [0.38, 0.29]] }],
    saltpan: [{ w: 0.09, p: [[-0.52, 0.0], [-0.4, -0.2], [0.4, -0.2], [0.52, 0.0]] }, { w: 0.13, p: [[-0.22, -0.06], [0, 0.14], [0.22, -0.06]] }, ...[-0.24, 0, 0.24].map((x) => ({ w: 0.05, p: [[x, -0.32], [x - 0.05, -0.42], [x + 0.03, -0.54]] as Array<[number, number]> })), ...[-0.2, 0.2].map((x) => ({ w: 0.045, p: [[x, 0.2], [x + 0.07, 0.32], [x - 0.02, 0.44], [x + 0.05, 0.56]] as Array<[number, number]> }))],
    zigzag: [{ w: 0.05, p: range(0, 12, 12).map((i): [number, number] => [-0.6 + i * 0.1, i % 2 ? 0.07 : -0.07]) }],
  };
})();

/** Malt ein Motiv auf eine Fläche: `map` liefert zu (x, y) den Punkt, `nrm` die Normale. */
export function paint(t: UrzeitBuilder, motif: keyof typeof MOTIFS, size: number, map: (x: number, y: number) => V, nrm: (p: V) => V, color = OCHRE) {
  if (!t.hi) return;
  for (const { w, p } of MOTIFS[motif]) {
    const fine: V[] = [];
    for (let i = 0; i < p.length - 1; i++) {
      const steps = Math.max(1, Math.ceil((Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) * size) / 0.05));
      for (let k = i ? 1 : 0; k <= steps; k++) fine.push(map(lerp(p[i][0], p[i + 1][0], k / steps) * size, lerp(p[i][1], p[i + 1][1], k / steps) * size));
    }
    stroke(t, fine, nrm, w * size, color);
  }
}

// ── Strohdach auf beliebiger Fläche ─────────────────

/** Dachfläche: `u` läuft 0…1 an der Traufe entlang (von außen gesehen nach rechts), `k` 0 = Traufe … 1 = First, `lift` hebt nach außen ab. */
export type RoofSurface = (u: number, k: number, lift?: number) => V;

/** Strohdeckung in überlappenden Lagen aus einzelnen Halmbündeln, dazu Untersicht und dicke Traufkante. */
export function thatch(t: UrzeitBuilder, roof: RoofSurface, o: { length: (k: number) => number; courses: number; cols: number; thick?: number; seed?: number; density?: number; tint?: THREE.Color }) {
  const { b, m, hi } = t, thick = o.thick ?? 0.2, seed = o.seed ?? 0, L0 = o.length(0), dye = o.tint ?? new THREE.Color(0xffffff), base = STRAW.map((c) => new THREE.Color(c).multiply(dye));
  const normal = (u: number, k: number) => {
    const e = 0.004, k0 = clamp(k, 0.02, 0.96), u0 = clamp(u, e, 1 - e);
    return roof(u0 + e, k0).sub(roof(u0 - e, k0)).cross(roof(u0, k0 + 0.02).sub(roof(u0, k0 - 0.02))).normalize();
  };
  const tone = (u: number, k: number, d: number) => base[1].clone().lerp(base[0], soft(u * L0 * 1.2 + 9 + seed, k * 14, 91)).multiplyScalar(d * (0.9 + 0.2 * soft(u * L0 * 2.4, k * 6 + 3, 92)));
  const us = range(0, 1, hi ? o.cols : Math.max(3, Math.round(o.cols / 4))), ks = range(0, 1, hi ? 12 : 3), face = (u: number, k: number, lift: number, d: number) => ({ p: roof(u, k, lift), uv: [(u * L0) / 0.9, k * 3] as [number, number], c: tone(u, k, d) });
  b.grid(m.straw, us, ks, (u, k) => face(u, k, 0, hi ? 0.78 : 1));
  b.grid(m.straw, us, hi ? range(0, 1, 6) : [0, 1], (u, k) => face(u, k, -thick, 0.66), { flip: true });
  b.grid(m.straw, us, [0, 1], (u, k) => face(u, 0, k ? 0 : -thick, 0.82));
  for (const u of [0, 1]) b.grid(m.straw, [0, 1], ks, (q, k) => ({ ...face(u, k, (u ? q : 1 - q) * -thick, 0.82), uv: [k * 5, q * 0.2] as [number, number] }));
  if (!hi) {
    // Von weitem deuten dunklere Stufen die Lagen an
    for (let j = 1; j < 5; j++) b.grid(m.straw, us, [0, 1], (u, q) => face(u, j / 5 - (q ? 0 : 0.02), q ? 0.005 : 0.07, q ? 0.95 : 0.7));
    return;
  }
  // Schnittkante an den offenen Enden: kurze Halmbüschel stehen nach außen
  for (const u of [0, 1]) {
    const out = roof(u, 0.5).sub(roof(u ? 0.995 : 0.005, 0.5)).normalize(), down = roof(u, 0.4).sub(roof(u, 0.6)).normalize(), len = roof(u, 0).distanceTo(roof(u, 1));
    if (out.lengthSq() > 0.5) for (let i = 0; i < len * 260; i++) {
      const s = seed + 9000 + i * 5 + u, k = hash01(s), q = Math.pow(hash01(s + 1), 0.8), p = roof(u, k, 0.03 - q * thick), d = out.clone().multiplyScalar(0.75).addScaledVector(down, 0.7 + hash01(s + 2) * 0.5).normalize(), L = 0.09 + hash01(s + 3) * 0.09;
      t.blade(m.straw, p.clone().addScaledVector(d, L), d.clone().negate(), L, 0.03, out, shade(STRAW[i % 4], s, 0.14).multiply(dye), 1.12 - q * 0.2, 0.7);
    }
  }
  for (let j = 0; j < o.courses; j++) {
    const k0 = j / o.courses, step = 1 / o.courses, n = Math.round((o.length(k0) / 0.019) * (o.density ?? 1));
    for (let i = 0; i < n; i++) {
      const s = seed + j * 2003 + i, u = (i + hash01(s)) / n, k = Math.min(0.995, k0 + step * (0.95 + hash01(s + 1) * 0.4)), nn = normal(u, k);
      const clump = soft(u * o.length(k0) * 1.7, j * 7.3 + seed, 93), tipK = k0 - step * (0.22 + clump * 0.24 + hash01(s + 3) * 0.18);
      const root = roof(u, k, 0.012 + hash01(s + 2) * 0.03), tip = roof(clamp(u + (hash01(s + 4) - 0.5) * (0.16 / L0), 0, 1), Math.max(0, tipK), 0.055 + clump * 0.035 + hash01(s + 5) * 0.03);
      if (tipK < 0) tip.add(roof(u, 0).sub(roof(u, 0.05)).multiplyScalar((-tipK / 0.05) * 0.9));
      const d = tip.clone().sub(root), len = d.length(), c = shade(STRAW[Math.floor(hash01(s + 6) * 4)], s, 0.12).multiply(dye).multiplyScalar(0.86 + clump * 0.3);
      if (hash01(s + 8) > 0.985) c.lerp(new THREE.Color(0x9da456), 0.5);
      t.blade(m.straw, tip, d.divideScalar(-len), len, 0.034 + hash01(s + 7) * 0.026, nn, c, 1.12, 0.6);
    }
  }
}

// ── Boden und Hof ───────────────────────────────────

/** Festgetretene Erde, die zum Rand hin in Grasflecken übergeht (Dichte = Alpha, siehe `boden.ts`); `rim(a)` = Radius je Richtung, `mix` färbt einzelne Stellen (Weg, Asche), `solid(x, z)` = 0 lässt die Erde weg (Gruben). */
export function yard(t: UrzeitBuilder, R: number, rim: (a: number) => number, mix?: (x: number, z: number, c: THREE.Color) => number | void, grain = 1, solid?: (x: number, z: number) => number) {
  const { b, m, hi } = t, A = new THREE.Color(0xcba878), B = new THREE.Color(0xa98458), C = new THREE.Color(0xe2c898), fine = Math.round(R * 3.6 * grain);
  b.grid(m.soil, range(0, TAU, hi ? Math.max(48, Math.round(R * 12 * grain)) : 24), range(0.001, 1, hi ? fine : Math.max(4, Math.round(R))), (a, k) => {
    const r = k * R, x = Math.sin(a) * r, z = Math.cos(a) * r, n1 = soft(x * 1.1 + 20, z * 1.1 + 20, 82), n2 = soft(x * 3.2 + 30, z * 3.2 + 30, 83);
    const c = A.clone().lerp(B, n1 * 0.7).lerp(C, smoothstep(n2, 0.5, 0.95) * 0.5), s = mix?.(x, z, c) ?? 1;
    return { p: v3(x, 0.014 + 0.012 * (1 - k), z), uv: [x * 0.7, z * 0.7], c, s, a: smoothstep(rim(a % TAU) - r + (n2 - 0.5) * R * 0.2 + (n1 - 0.5) * R * 0.16, -0.05, 0.3 + R * 0.24) * smoothstep(R - r, 0, 0.3) * (solid?.(x, z) ?? 1) };
  }, { closed: true, flip: true });
}

/** Kiesel auf dem Hof, Gras und Blumen am Rand; `free` hält Wege und Bauteile frei. */
export function dressYard(t: UrzeitBuilder, R: number, rim: (a: number) => number, pebbles: number, tufts: number, free: (x: number, z: number) => boolean) {
  const { b, m, hi } = t;
  if (hi) for (let i = 0; i < pebbles; i++) {
    const a = hash01(i * 3 + 1) * TAU, r = Math.sqrt(hash01(i * 3 + 2)) * (R - 0.2), x = Math.sin(a) * r, z = Math.cos(a) * r, s = 0.018 + Math.pow(hash01(i * 3 + 3), 3) * 0.06;
    if (free(x, z)) b.blob(m.stone, v3(x, s * 0.35 + 0.015, z), s * 1.25, s * 0.75, s, shade(STONE[i % 4], i, 0.12), i, 0.9, 0.06, 6, 4);
  }
  for (let i = 0; i < tufts; i += hi ? 1 : 4) {
    const a = hash01(i * 5 + 700) * TAU, r = Math.min(R - 0.22, rim(a) - 0.3 + hash01(i * 5 + 701) * 0.55), x = Math.sin(a) * r, z = Math.cos(a) * r, f = hash01(i * 5 + 702);
    if (free(x, z)) tuft(b, m.parts, x, z, 0.14 + hash01(i * 5 + 703) * 0.16, i * 11, f > 0.9 ? 0xe0503a : f > 0.79 ? 0xfaf4e4 : f > 0.71 ? 0x8a8ce8 : undefined);
  }
}

// ── Feuerstelle ─────────────────────────────────────

/** Steinkreis mit heller Asche, Glut und schlanken, oben angekohlten Hölzern. Flammen und Funken sind Effekte (`fireEffects`). */
export function fireplace(t: UrzeitBuilder, at: V, R: number, seed: number, embers = 150) {
  const { b, m, hi } = t, glow = [0xff7a1e, 0xffa030, 0xf0481a, 0xffc255, 0xd63a14];
  b.within(frame(at), () => {
    const ash = [new THREE.Color(0xd9cfc0), new THREE.Color(0xb3a698), new THREE.Color(0xf07028)];
    b.grid(m.stone, range(0, TAU, hi ? 40 : 10), hi ? range(0.001, 1, 10) : [0.001, 0.5, 1], (a, k) => {
      const r = k * R * 0.96, x = Math.sin(a) * r, z = Math.cos(a) * r, n = soft(x * 9 + 20, z * 9 + 20 + seed, 97);
      return { p: v3(x, 0.03 + 0.055 * (1 - k * k) + (hi ? n * 0.02 : 0), z), uv: [x, z], c: ash[0].clone().lerp(ash[1], n).lerp(ash[2], (1 - smoothstep(k, 0.25, 0.7)) * 0.8) };
    }, { closed: true, flip: true });
    const n = Math.round((TAU * R) / 0.225);
    for (let i = 0; i < n; i += hi ? 1 : 2) {
      const a = ((i + (hash01(seed + i) - 0.5) * 0.3) / n) * TAU, s = (0.105 + hash01(seed + i + 9) * 0.035) * (hi ? 1 : 1.5);
      b.within(frame(pol(a, R + hash01(seed + i + 4) * 0.05, s * 0.55), a), () => t.pebble(v3(0, 0, 0), s * 1.12, s * (0.85 + hash01(i) * 0.3), s, seed + i));
    }
    // Hölzer: schlank, oben zusammengestellt, die Spitzen glühen
    const sticks = hi ? 11 : 6, char = new THREE.Color(0x5a463a), hot = new THREE.Color(0xff6a20);
    for (let i = 0; i < sticks; i++) {
      const s = seed + 60 + i, a = ((i + hash01(s) * 0.5) / sticks) * TAU, r0 = R * (0.6 + hash01(s + 1) * 0.16), len = R * (0.92 + hash01(s + 2) * 0.35), lean = 0.62 + hash01(s + 3) * 0.16;
      const p = pol(a, r0, 0.05), q = pol(a, r0 - Math.cos(lean) * len * 1.02, 0.05 + Math.sin(lean) * len), rr = R * (0.036 + hash01(s + 4) * 0.018), tint = i % 3 ? bark(s) : peeled(s);
      t.log(p, q, rr * 1.1, rr * 0.8, { mat: i % 3 ? m.bark : m.wood, tint, seed: s, seg: 9, rings: 8, bend: 0.02, knots: i % 4 === 0 ? 1 : 0, paint: (y) => (y > len * 0.42 ? tint.clone().lerp(char, smoothstep(y / len, 0.42, 0.62)).lerp(hot, smoothstep(y / len, 0.86, 1) * 0.7) : null) });
    }
    for (let i = 0; i < (hi ? embers : 7); i++) {
      const s = seed + 200 + i, a = hash01(s) * TAU, k = Math.sqrt(hash01(s + 1)), r = k * R * 0.6, z = 0.012 + hash01(s + 2) * 0.017;
      // außen erkaltet die Glut: graue Kruste, dazwischen einzelne glühende Stücke
      const cold = hi && hash01(s + 5) < k * 0.75, c = cold ? shade(0x9c8c7e, s, 0.2) : shade(glow[Math.floor(hash01(s + 3) * 5)], s, 0.1);
      b.blob(cold ? m.stone : m.ember, pol(a, r, 0.088 + 0.03 * (1 - k)), z * (hi ? 1.4 : 4), z, z * (hi ? 1.05 : 3.6), c, s, 0.75, 0.14, 6, 4);
    }
  });
}

/** Sitzstamm: Rinde rundum, oben eine glatt gesessene helle Fläche, auf zwei Kieseln gegen das Wegrollen. */
export function seat(t: UrzeitBuilder, at: V, ry: number, len: number, r: number, seed: number, pelt?: [number, number, number]) {
  const { b, m, hi } = t;
  b.within(frame(at, ry), () => {
    t.log(v3(-len / 2, r * 0.92, 0), v3(len / 2, r * 0.92, 0), r, r * 0.94, { tint: bark(seed), seed, seg: 16, rings: 7, bend: 0.015, knots: 2 });
    if (hi) for (const s of [-1, 1]) for (const z of [-1, 1]) t.pebble(v3(s * len * 0.34, 0.04, z * r * 0.86), 0.07, 0.055, 0.06, seed + s * 3 + z);
    if (pelt) b.within(frame(v3(0, r * 0.92, 0)), () => hide(t, len * 0.36, r * 2.3, pelt, seed, { hairs: 2600, warp: overLog(r * 1.05), ties: false }));
    else if (hi) b.grid(m.wood, range(-len * 0.4, len * 0.4, 12), range(-0.55, 0.55, 5), (x, f) => ({ p: v3(x, r * 0.92 + Math.cos(f) * r * 1.0 + 0.014 * Math.cos(f * 2.6), Math.sin(-f) * r * 1.02), uv: [f * 0.2, x], c: peeled(seed + 3) }));
  });
}

/** Aufgeschichtetes Brennholz aus dünnen Ästen, seitlich von Pflöcken gehalten; Hölzer liegen entlang Z. */
export function firewood(t: UrzeitBuilder, at: V, ry: number, cols: number, rows: number, len: number, seed: number) {
  const { b, m, hi } = t, d = 0.125;
  b.within(frame(at, ry), () => {
    if (!hi) {
      const w = cols * d, h = rows * d * 0.88;
      b.block(m.wood, 0, h / 2, 0, w, h, len, peeled(seed), 'z', 0);
      return;
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols - (j % 2); i++) {
      const k = seed + j * 31 + i * 7, x = (i - (cols - 1) / 2 + (j % 2) * 0.5) * d, y = 0.066 + j * d * 0.87, l = len * (0.88 + hash01(k) * 0.2), r = 0.054 + hash01(k + 1) * 0.012, off = (hash01(k + 5) - 0.5) * 0.06;
      t.log(v3(x, y, -l / 2 + off), v3(x + (hash01(k + 2) - 0.5) * 0.02, y, l / 2 + off), r, r * 0.95, { mat: hash01(k + 3) > 0.35 ? m.bark : m.wood, tint: hash01(k + 3) > 0.35 ? bark(k) : peeled(k), seed: k, seg: 8, rings: 2, bend: 0.006 });
    }
    for (const s of [-1, 1]) for (const z of [-0.3, 0.3]) t.log(v3(s * ((cols / 2) * d + 0.03), -0.04, z * len), v3(s * ((cols / 2) * d + 0.05), rows * d + 0.03, z * len), 0.026, 0.022, { mat: m.wood, tint: peeled(seed + s + z), seed: seed + s + z, seg: 8 });
  });
}

/** Fisch, Kopf nach +Y, Ursprung = Mitte; `tones` = Rücken, Bauch, Schimmer. */
export function fish(t: UrzeitBuilder, len: number, seed: number, tones: [back: number, belly: number, tinge: number] = [0x8f8a76, 0xf0dfc0, 0xd99850]) {
  const { b, m, hi } = t, back = shade(tones[0], seed, 0.1), belly = new THREE.Color(tones[1]), rust = new THREE.Color(tones[2]);
  const prof: Array<[number, number, number]> = [[-0.5, 0.02, 0.012], [-0.4, 0.05, 0.03], [-0.2, 0.12, 0.06], [0.05, 0.16, 0.08], [0.25, 0.15, 0.075], [0.4, 0.1, 0.055], [0.5, 0.012, 0.012]];
  b.grid(m.stone, range(0, TAU, hi ? 14 : 5), hi ? prof.map((_, i) => i) : [0, 3, 6], (a, k) => {
    const [y, w, d] = prof[k];
    return { p: v3(Math.sin(a) * w * len, y * len, Math.cos(a) * d * len), uv: [a * 0.1, y], c: back.clone().lerp(belly, smoothstep(Math.sin(a), -0.2, 0.7)).lerp(rust, 0.35 * soft(y * 20 + seed, a * 2, 98)) };
  }, { closed: true });
  for (const s of [-1, 1]) t.blade(m.plant, v3(s * 0.12 * len, -0.68 * len, 0), v3(-s * 0.55, 1, 0).normalize(), 0.24 * len, 0.1 * len, v3(0, 0, 1), back, 0.9, 1);
  if (!hi) return;
  t.blade(m.plant, v3(-0.2 * len, -0.06 * len, 0), v3(0.5, 1, 0).normalize(), 0.2 * len, 0.12 * len, v3(0, 0, 1), back);
  for (const s of [-1, 1]) b.blob(m.stone, v3(-0.02 * len, 0.36 * len, s * 0.06 * len), 0.016 * len, 0.016 * len, 0.01 * len, new THREE.Color(0x2c241e), 1, 1, 0, 7, 4);
}

/** Lederbeutel mit gerafftem, zugeschnürtem Hals; Ursprung = Boden. */
export function pouch(t: UrzeitBuilder, at: V, h: number, seed: number, color = 0xd9ab74) {
  const { b, m, hi } = t, prof: Array<[number, number]> = [[0.02, 0], [0.34, 0.03], [0.46, 0.2], [0.44, 0.42], [0.3, 0.62], [0.13, 0.74], [0.12, 0.78], [0.21, 0.9], [0.26, 1]];
  b.within(frame(at, hash01(seed) * 6), () => {
    b.grid(m.hide, range(0, TAU, hi ? 28 : 6), hi ? prof.map((_, i) => i) : [0, 2, 4, 5, 8], (a, k) => {
      const [r, y] = prof[k], fold = 1 + Math.sin(a * 7 + seed) * (k > 3 ? 0.13 : 0.02);
      return { p: v3(Math.sin(a) * r * h * fold, y * h, Math.cos(a) * r * h * fold * 0.9), uv: [a * 0.2, y * h], c: shade(color, seed, 0.06), s: k === 5 || k === 6 ? 0.7 : 0.85 + 0.15 * Math.min(1, y * 3) };
    }, { closed: true });
    t.coil(v3(0, h * 0.76, 0), v3(0, 1, 0), h * 0.125, 3, 0.011, seed);
    t.tail(v3(h * 0.14, h * 0.76, 0), h * 0.35, v3(1, 0, 0), seed, 0.009);
  });
}

/** Trommel: ausgehöhlter Stamm mit gespanntem Fell und Zickzack-Schnürung. */
export function drum(t: UrzeitBuilder, at: V, r: number, h: number, seed: number) {
  const { b, m, hi } = t;
  b.within(frame(at, seed), () => {
    t.log(v3(0, 0, 0), v3(0, h, 0), r * 0.86, r, { mat: m.wood, tint: peeled(seed), seed, seg: 24, rings: 7, bend: 0, caps: [false, false], stops: hi ? [h * 0.1, h * 0.11, h * 0.2, h * 0.21] : [], paint: (y) => (y > h * 0.105 && y < h * 0.205 ? new THREE.Color(OCHRE) : null) });
    b.lathe(m.hide, [[r * 1.05, h * 0.84], [r * 1.07, h * 0.98], [r * 1.02, h * 1.02], [r * 0.5, h * 1.012], [0.001, h * 1.01]], hi ? 28 : 8, (a, k) => shade(k > 2 ? 0xf6e4c2 : 0xe6c795, Math.floor(a * 3), 0.04));
    if (!hi) return;
    const n = 9, pts = range(0, n * 2, n * 2).map((i) => { const k = i % 2 ? 0.86 : 0.28; return pol((i / (n * 2)) * TAU, r * lerp(0.9, 1.05, k) + 0.022, h * k); });
    const fine = pts.slice(0, -1).flatMap((p, i) => range(0, 1, 3).slice(0, 3).map((k) => { const q = p.clone().lerp(pts[i + 1], k), l = Math.hypot(q.x, q.z), rr = r * lerp(0.86, 1, q.y / h) * 1.06 + 0.014; return v3((q.x / l) * rr, q.y, (q.z / l) * rr); }));
    t.tube(m.rope, fine, 0.011, v3(0, 1, 0), shade(ROPE, seed), { closed: true });
    t.coil(v3(0, h * 0.86, 0), v3(0, 1, 0), r * 1.05, 2, 0.014, seed);
  });
}

/** Beeren, Nüsse oder Wurzeln oben im Korb. */
export function basketFill(t: UrzeitBuilder, R: number, h: number, seed: number, tones: number[], size = 0.028, count = 56) {
  if (!t.hi) return;
  for (let i = 0; i < count; i++) {
    const a = i * 2.4, r = Math.sqrt(i / count) * R * 0.84;
    t.b.blob(t.m.parts.plant, pol(a, r, h * 0.93 + (1 - i / count) * 0.05 + hash01(seed + i) * 0.012), size, size * 0.95, size, shade(tones[i % tones.length], seed + i, 0.14), i, 1, 0.03, 6, 4);
  }
}

/** Hirschgeweih; Ursprung = Schädelansatz, wächst nach +Y, `size` = Höhe in Metern. */
export function antlers(t: UrzeitBuilder, size: number) {
  const { m, hi } = t, bone = new THREE.Color(0xd8bd92), tip = new THREE.Color(0xf6ead0);
  for (const s of [-1, 1]) {
    const beam = (k: number) => v3(s * (0.06 + 0.52 * Math.sin(k * 1.9)), k * 0.98, 0.16 * Math.sin(k * 2.6)).multiplyScalar(size);
    const col = (k: number) => bone.clone().lerp(tip, smoothstep(k, 0.6, 1));
    t.tube(m.stone, range(0, 1, hi ? 14 : 4).map(beam), (k) => size * 0.036 * (1 - k * 0.75), v3(0, 0, 1), col, { sides: hi ? 8 : 3, vScale: 2 });
    for (const [k, dx, dy, dz, l] of [[0.08, 0.1, 0.3, 0.9, 0.3], [0.3, 0.15, 0.5, 0.8, 0.3], [0.55, -0.55, 0.85, 0.2, 0.34], [0.74, -0.4, 1, -0.1, 0.28], [0.88, 0.7, 0.8, 0, 0.22]] as const) {
      const p = beam(k), d = v3(s * dx, dy, dz).normalize();
      t.tube(m.stone, range(0, 1, hi ? 6 : 1).map((q) => p.clone().addScaledVector(d, q * l * size).add(v3(0, q * q * 0.07 * size, 0))), (q) => size * 0.024 * (1 - q * 0.85), v3(d.z, 0.1, -d.x), col, { sides: hi ? 7 : 3, vScale: 2 });
    }
  }
}

/** Flammen, Funken, Rauch und nachts ein warmes Licht über einer Feuerstelle (`fireplace`) mit Radius `R`. */
export function fireEffects(g: THREE.Group, daylight: DaylightState, anims: Anim[], at: V, R: number, seed: number, light: { intensity: number; range: number }) {
  addCampfireFlames(g, daylight, anims, {
    x: at.x, y: at.y + 0.09, z: at.z, radius: R * 0.74, height: R * 1.95, dayOpacity: 1, nightOpacity: 1, seed,
    light: true, lightIntensity: light.intensity, lightRange: light.range, lightDecay: 1.6, halo: true, haloScale: 0.9, haloOpacity: 0.36,
  });
  addFireSparks(g, daylight, anims, { x: at.x, y: at.y + R * 0.6, z: at.z, radius: R * 0.42, height: R * 2.6, count: 14, seed, size: 0.36 });
  addSoftSmoke(g, daylight, anims, at.clone().add(v3(0, R * 1.3, 0)), { opacity: 0.2, size: 0.7 });
}
