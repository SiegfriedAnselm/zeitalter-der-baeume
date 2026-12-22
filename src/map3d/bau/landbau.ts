// Gemeinsame Teile für Felder und Tierhaltung (zuerst Feld, Pferch und Förster der Jungsteinzeit): wogendes Getreide, Ackerfurchen,
// Garbenhocken, Heuhaufen, Tröge aus halben Stämmen, Wasserjoch. Alles in Metern, Boden bei y = 0.
import * as THREE from 'three';
import type { Anim } from '../models';
import { lashing, log, POLE, pot, stalk, type Ctx } from './jungstein';
import { hash01 } from './kit';
import { sheaf } from './lager';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { peeled, ROPE, STRAW, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Wogendes Getreide ───────────────────────────────

const windTime = { value: 0 };
let cropMaterial: THREE.MeshStandardMaterial | null = null;
/**
 * Material für stehende Halme: Der Wind läuft in Wellen darüber, dabei hellen sich die Ähren auf.
 * UV.y = Höhe im Halm (0 = Wurzel, steht still; 1 = Spitze). Ein Material für alle Felder, also ein Zeichenaufruf je Feld.
 */
export function cropWind(): THREE.MeshStandardMaterial {
  if (cropMaterial) return cropMaterial;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.82, metalness: 0, envMapIntensity: 0.5 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = windTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWind;\nfloat cropWave(vec2 p) { return sin(dot(p, vec2(0.55, 0.3)) - uWind * 1.5) * 0.6 + sin(dot(p, vec2(-0.35, 0.9)) - uWind * 1.05) * 0.3 + sin(dot(p, vec2(2.3, 1.7)) - uWind * 3.1) * 0.16; }')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float crop = cropWave((modelMatrix * vec4(transformed, 1.0)).xz) * uv.y * uv.y;
        transformed += vec3(0.13, -0.025, 0.07) * crop;`)
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvColor.rgb *= 1.0 + 0.16 * crop;');
  };
  mat.customProgramCacheKey = () => 'crop-wind';
  return (cropMaterial = mat);
}
/** Lässt den Wind über alle Felder laufen; einmal je Gebäude mit `cropWind` aufrufen. */
export const blowWind = (anims: Anim[]) => { anims.push((t) => { windTime.value = t; }); };

export interface CropOptions {
  /** Halmhöhe in Metern. */
  h: number;
  /** Halme je Quadratmeter in der Nahfassung. */
  density: number;
  stem: number[]; ear: number[]; seed: number;
  /** false = junges Getreide ohne Ähren. */
  ears?: boolean;
  /** Abstand der Saatreihen. */
  row?: number;
  /** Große Äcker: Die Fernfassung zeigt Saatstreifen statt Flecken. */
  striped?: boolean;
}
/**
 * Bestand aus stehendem Getreide im Rechteck `box` (x0, z0, x1, z1). `inside(x, z)` = Abstand zum Rand in Metern (negativ = außerhalb).
 * Unter den Halmen liegt eine dichte Fläche, damit man von oben nicht auf den Boden sieht.
 */
export function crop(t: UrzeitBuilder, box: [number, number, number, number], inside: (x: number, z: number) => number, o: CropOptions) {
  const { b, hi } = t, mat = cropWind(), [x0, z0, x1, z1] = box, ears = o.ears ?? true, row = o.row ?? 0.24, up = v3(0, 1, 0);
  const tall = (x: number, z: number) => o.h * (0.88 + 0.24 * soft(x * 0.5 + 40, z * 0.5 + 40, 511));
  const tone = (list: number[], x: number, z: number, s: number) => shade(list[Math.floor(hash01(s) * list.length)], s, 0.12).multiplyScalar(0.92 + 0.18 * soft(x * 0.7 + 60, z * 0.7 + 60, 512));
  const step = hi ? 0.3 : 0.75, dense = hi ? (o.striped ? 0.56 : 0.5) : 0.97, main = (ears ? o.ear : o.stem)[0], xs = range(x0, x1, Math.ceil((x1 - x0) / step)), zs = range(z1, z0, Math.ceil((z1 - z0) / step));
  b.grid(mat, xs, zs, (x, z) => {
    const d = inside(x, z), k = hi ? smoothstep(d, 0.3, 0.95) : smoothstep(d, -0.05, 0.4), s = Math.round(x * 40) * 3 + (o.striped && !hi ? 0 : Math.round(z * 40) * 7);
    // Große Äcker: der Grund ist heller und ruhiger, damit nah und fern gleich wirken
    if (o.striped) return { p: v3(x, k > 0 ? tall(x, z) * dense * k * (hi ? 1 : 0.94 + 0.12 * hash01(s)) : -0.06, z), uv: [0, k * dense], c: tone(hi ? o.stem : ears ? o.ear : o.stem, x, z, s).lerp(new THREE.Color(main), 0.55).multiplyScalar(hi ? lerp(0.2, 0.46 + 0.12 * hash01(s), k) : 0.58 + 0.26 * k) };
    return { p: v3(x, tall(x, z) * dense * k * (hi ? 1 : 0.9 + 0.2 * hash01(s)), z), uv: [0, k * dense], c: tone(hi ? o.stem : ears ? o.ear : o.stem, x, z, s).multiplyScalar(hi ? lerp(0.05, 0.31 + 0.12 * hash01(s), k * k) : 0.58 + 0.3 * k) };
  }, { skip: (x, z) => inside(x, z) < -step * 0.45 });
  const put = (p: V, n: V, k: number, c: THREE.Color, s: number) => b.vertex(mat, p, n, 0, k, c, s);
  const rows = Math.round((x1 - x0) / row), per = o.density * row * (hi ? 1 : 0.075), n = Math.round((z1 - z0) * per);
  for (let i = 0; i <= rows; i++) for (let j = 0; j < n; j++) {
    const s = o.seed + i * 1013 + j * 7, x = x0 + (i + (hash01(s) - 0.5) * (hi ? 0.6 : 1)) * row, z = z0 + ((j + hash01(s + 1)) / n) * (z1 - z0);
    const edge = inside(x, z);
    // am Rand dicht an dicht, innen lockerer: dort sieht man nur die Ähren
    if (edge < 0.02 || (hi && !o.striped && hash01(s + 9) < 0.34 * smoothstep(edge, 0.4, 1.8))) continue;
    const H = tall(x, z) * (0.86 + hash01(s + 2) * 0.26), a = hash01(s + 3) * TAU, f = v3(Math.sin(a), 0, Math.cos(a)), side = v3(f.z, 0, -f.x), lean = H * (0.05 + hash01(s + 4) * 0.12), base = v3(x, 0, z), top = base.clone().addScaledVector(f, lean).setY(H);
    const sc = tone(o.stem, x, z, s + 5), ec = tone(o.ear, x, z, s + 6), nn = up.clone().addScaledVector(f, 0.5).normalize(), w = hi ? 0.012 : 0.09;
    if (!hi) {
      // von weitem: breite Büschel über der Fläche
      const e = base.clone().setY(H * 0.6);
      put(e.clone().addScaledVector(side, -w), nn, 0.6, ears ? ec : sc, 0.8); put(e.clone().addScaledVector(side, w), nn, 0.6, ears ? ec : sc, 0.8); put(top.clone().setY(H * 1.12), nn, 1, ears ? ec : sc, 1.18);
      continue;
    }
    if (o.striped) {
      // sparsamer Halm: Stängel, einfache Blätter, Ähre als eine breite Raute mit Granne (rund halb so viele Dreiecke)
      put(base.clone().addScaledVector(side, -w), nn, 0, sc, 0.55); put(base.clone().addScaledVector(side, w), nn, 0, sc, 0.55); put(top, nn, 1, sc, 1.05);
      for (let e = 0; e < (ears ? 1 : 4); e++) { const q = pol(a + 1.4 + e * 1.9, 1, 0), l = base.clone().lerp(top, 0.25 + e * 0.15), sd = v3(q.z, 0, -q.x).multiplyScalar(0.02); put(l.clone().add(sd), nn, 0.3 + e * 0.12, sc, 0.75); put(l.clone().sub(sd), nn, 0.3 + e * 0.12, sc, 0.75); put(l.clone().addScaledVector(q, H * 0.3).add(v3(0, H * 0.3, 0)), nn, 0.7, sc, 1.2); }
      if (!ears) continue;
      const d = v3(f.x * 0.4, 1, f.z * 0.4).normalize(), mid = top.clone().addScaledVector(d, 0.09), tip = top.clone().addScaledVector(d, 0.23), l = mid.clone().addScaledVector(side, -0.03), r = mid.clone().addScaledVector(side, 0.03);
      put(top, nn, 1, ec, 0.85); put(r, nn, 1, ec, 1.08); put(l, nn, 1, ec, 1); put(l, nn, 1, ec, 1); put(r, nn, 1, ec, 1.08); put(tip, nn, 1, ec, 1.2);
      put(l, nn, 1, ec, 1.1); put(r, nn, 1, ec, 1.1); put(tip.addScaledVector(d, 0.12).addScaledVector(side, (hash01(s + 8) - 0.5) * 0.1), nn, 1, ec, 1.35);
      continue;
    }
    put(base.clone().addScaledVector(side, -w), nn, 0, sc, 0.5); put(base.clone().addScaledVector(side, w), nn, 0, sc, 0.5); put(top, nn, 1, sc, 1);
    // Blatt, das nach außen überhängt
    for (let e = 0; e < (ears ? 1 : 3); e++) {
      const q = pol(a + 1.4 + e * 2.1, 1, 0), l0 = base.clone().lerp(top, 0.2 + e * 0.16), l1 = l0.clone().addScaledVector(q, H * 0.13).add(v3(0, H * 0.26, 0)), l2 = l0.clone().addScaledVector(q, H * 0.34).add(v3(0, H * 0.22, 0)), sd = v3(q.z, 0, -q.x).multiplyScalar(0.013);
      put(l0, nn, 0.2, sc, 0.7); put(l1.clone().add(sd), nn, 0.5, sc, 1); put(l1.clone().sub(sd), nn, 0.5, sc, 1);
      put(l1.clone().sub(sd), nn, 0.5, sc, 1); put(l1.clone().add(sd), nn, 0.5, sc, 1); put(l2, nn, 0.5, sc, 1.12);
    }
    if (!ears) continue;
    // Ähre: zwei gekreuzte Rauten, darüber Grannen
    const L = 0.17 + hash01(s + 7) * 0.06, d = v3(f.x * 0.45, 1, f.z * 0.45).normalize(), tip = top.clone().addScaledVector(d, L), mid = top.clone().addScaledVector(d, L * 0.4);
    for (const q of [side, f]) {
      const l = mid.clone().addScaledVector(q, -0.018), r = mid.clone().addScaledVector(q, 0.018);
      put(top, nn, 1, ec, 0.82); put(r, nn, 1, ec, 1.05); put(l, nn, 1, ec, 1); put(l, nn, 1, ec, 1); put(r, nn, 1, ec, 1.05); put(tip, nn, 1, ec, 1.15);
    }
    for (const q of [-1, 1]) { const m0 = mid.clone().addScaledVector(side, q * 0.012); put(m0.clone().addScaledVector(side, 0.004), nn, 1, ec, 1); put(m0.clone().addScaledVector(side, -0.004), nn, 1, ec, 1.05); put(tip.clone().addScaledVector(d, 0.12).addScaledVector(side, q * 0.05), nn, 1, ec, 1.3); }
  }
}

/** Ackerboden mit Furchen entlang X; außerhalb von `inside` taucht die Erde unter die Wiese. */
export function furrows(t: UrzeitBuilder, box: [number, number, number, number], inside: (x: number, z: number) => number, pitch: number, h: number, seed: number, color = 0xa87e52) {
  const { b, m, hi } = t, [x0, z0, x1, z1] = box, n = Math.round((z1 - z0) / pitch), dark = new THREE.Color(color).multiplyScalar(0.72);
  b.grid(m.parts.mound, range(x0, x1, Math.ceil((x1 - x0) / (hi ? 0.28 : 1))), range(z1, z0, n * (hi ? 6 : 2)), (x, z) => {
    const q = 0.5 - 0.5 * Math.cos(((z - z0) / pitch) * TAU), k = smoothstep(inside(x, z), -0.12, 0.25), clod = hi ? (soft(x * 6 + 30, z * 6 + 30, seed) - 0.5) * 0.06 : 0;
    return { p: v3(x, lerp(-0.08, 0.03 + q * h + clod, k), z), uv: [x * 0.9, z * 0.9], c: dark.clone().lerp(shade(color, Math.floor(x * 3) + Math.floor(z / pitch) * 9 + seed, 0.09), q) };
  }, { skip: (x, z) => inside(x, z) < -0.35 });
}
/** Mitte der Furchenkämme im Rechteck (für Saatreihen). */
export const ridges = (z0: number, z1: number, pitch: number) => { const n = Math.round((z1 - z0) / pitch); return range(0, n - 1, n - 1).map((i) => z0 + ((i + 0.5) * (z1 - z0)) / n); };

// ── Ernte und Heu ───────────────────────────────────

/** Hocke: Garben, die gegeneinander zum Trocknen stehen, oben eine quer als Dach. */
export function stook(t: UrzeitBuilder, at: V, ry: number, n: number, seed: number) {
  const o = { gold: true, plume: true, blades: 26, ties: [0.45] };
  t.b.within(frame(at, ry), () => {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; t.b.within(frame(pol(a, 0.34, 0), a, -0.27), () => sheaf(t, 1.12, 0.17, seed + i * 31, o)); }
  });
}

/** Heuhaufen um eine Stange: unten schmal, bauchig, oben spitz, mit herausstehenden Halmen. */
export function haystack(t: UrzeitBuilder, x: Ctx, at: V, R: number, H: number, seed: number) {
  const { b, m, hi } = t, HAY = [0xe2c27a, 0xd2b06c, 0xf0d48e, 0xc0a866], prof: Array<[number, number]> = [[0.8, 0], [0.96, 0.12], [1, 0.28], [0.93, 0.45], [0.74, 0.63], [0.47, 0.8], [0.2, 0.93], [0.03, 1]];
  const rad = (k: number) => { const q = Math.min(0.9999, k) * 7, i = Math.floor(q); return lerp(prof[i][0], prof[i + 1][0], q - i) * R; }, y = (k: number) => { const q = Math.min(0.9999, k) * 7, i = Math.floor(q); return lerp(prof[i][1], prof[i + 1][1], q - i) * H; };
  b.within(frame(at), () => {
    b.grid(m.straw, range(0, TAU, hi ? 30 : 9), range(0, 1, hi ? 16 : 5), (a, k) => { const r = rad(k) * (1 + (soft(Math.sin(a) * 2 + 20, Math.cos(a) * 2 + 20 + k * 4, seed) - 0.5) * 0.14); return { p: pol(a, r, y(k)), uv: [a * R * 0.5, k * H * 0.6], c: pick(HAY, Math.floor(a * 3) + Math.floor(k * 8) * 7 + seed), s: 0.76 + 0.28 * smoothstep(k, 0, 0.35) }; }, { closed: true });
    if (hi) for (let i = 0; i < 1500; i++) {
      const s = seed + i * 5, a = hash01(s) * TAU, k = Math.pow(hash01(s + 1), 1.2) * 0.96, n = pol(a, 1, 0.45).normalize(), p = pol(a, rad(k) * 1.0, y(k)), d = v3(Math.sin(a) * 0.5 + (hash01(s + 2) - 0.5) * 0.9, -0.95, Math.cos(a) * 0.5 + (hash01(s + 3) - 0.5) * 0.9).normalize();
      const end = p.clone().addScaledVector(d, 0.2 + hash01(s + 4) * 0.22);
      stalk(x, p, end.setY(Math.max(0.01, end.y)), v3(n.z, 0, -n.x), n, 0.016, pick(HAY, s), 0.85, 1.15);
    }
    log(x, v3(0, H * 0.85, 0), v3(0.02, H + 0.45, 0), 0.05, 0.035, POLE, seed, 0.01);
    // Seile mit Steinen halten das Heu im Wind
    for (let i = 0; i < 4; i++) { const a = i * (TAU / 4) + 0.5; t.tube(m.rope, range(0, 1, hi ? 10 : 3).map((q) => pol(a, rad(0.94 - q * 0.62) + 0.035, y(0.94 - q * 0.62))), hi ? 0.014 : 0.03, pol(a, 1, 0), shade(ROPE, i), { sides: 4 }); t.pebble(pol(a, R * 1.0, H * 0.32), 0.11, 0.1, 0.1, seed + i); }
  });
}

/** Heuraufe: V aus Sprossen, darin Heu. */
export function hayRack(t: UrzeitBuilder, x: Ctx, local: THREE.Matrix4, L: number, seed: number) {
  const { b, m, hi } = t, HAYS = [0xd8b86c, 0xc0a65e, 0xe8cc84, 0xb09c58];
  b.within(local, () => {
    for (const s of [-1, 1]) {
      for (const f of [-1, 1]) log(x, v3(s * L * 0.5, -0.04, f * 0.36), v3(s * L * 0.5, 1.32, -f * 0.4), 0.052, 0.045, POLE, seed + s + f * 3, 0.012);
      lashing(x, v3(s * L * 0.5, 0.62, 0), v3(1, 0, 0), 0.085, seed + 9 + s, 5);
      log(x, v3(-L * 0.56, 1.24, s * 0.4), v3(L * 0.56, 1.24, s * 0.4), 0.045, 0.04, POLE, seed + 12 + s, 0.01, 'both');
      const n = hi ? Math.round(L / 0.17) : 5;
      for (let i = 0; i <= n; i++) log(x, v3(lerp(-L / 2, L / 2, i / n), 0.6, s * 0.02), v3(lerp(-L / 2, L / 2, i / n), 1.26, s * 0.4), 0.02, 0.018, POLE, seed + 20 + i + s * 50, 0.01, 'none');
    }
    log(x, v3(-L * 0.56, 0.6, 0), v3(L * 0.56, 0.6, 0), 0.05, 0.045, POLE, seed + 15, 0.01, 'both');
    const prof = [[0.03, 0.66], [0.3, 1.12], [0.36, 1.32], [0.22, 1.5], [0, 1.55], [-0.22, 1.5], [-0.36, 1.32], [-0.3, 1.12], [-0.03, 0.66]];
    b.grid(m.straw, range(-L * 0.47, L * 0.47, hi ? 14 : 2), range(0, 8, 8).reverse(), (px, k) => { const e = 1 - 0.35 * Math.pow(Math.abs(px) / (L * 0.47), 4), j = hi ? (hash01(Math.round(px * 9) + k * 7) - 0.5) * 0.07 : 0; return { p: v3(px, 0.66 + (prof[k][1] - 0.66) * e + j, prof[k][0] * e), uv: [px * 1.3, k * 0.16], c: pick(HAYS, Math.floor(px * 5) + k * 9) }; });
    if (hi) for (let i = 0; i < 700; i++) { const s = seed + 100 + i * 4, a = lerp(-1.5, 1.5, hash01(s)), px = lerp(-L * 0.48, L * 0.48, hash01(s + 1)), p = v3(px, 1.2 + 0.32 * Math.cos(a), 0.36 * Math.sin(a)), d = v3(hash01(s + 2) - 0.5, (hash01(s + 3) - 0.6) * 1.2, Math.sin(a) * 0.9).normalize(); stalk(x, p, p.clone().addScaledVector(d, 0.16 + hash01(s) * 0.2), v3(1, 0, 0), v3(0, Math.cos(a), Math.sin(a)), 0.013, pick(HAYS, s), 0.85, 1.15); }
  });
}

/** Loses Stroh oder Heu, das flach auf dem Boden liegt. */
export function litter(t: UrzeitBuilder, x: Ctx, n: number, spot: (i: number) => V | null, seed: number, len = 0.3) {
  for (let i = 0; i < n; i += t.hi ? 1 : 6) {
    const p = spot(i); if (!p) continue;
    const s = seed + i * 5, a = hash01(s) * TAU, d = pol(a, 1, 0), L = len * (0.6 + hash01(s + 1) * 0.8);
    stalk(x, p.clone().add(v3(0, 0.03 + hash01(s + 2) * 0.02, 0)), p.clone().addScaledVector(d, L).add(v3(0, 0.035 + hash01(s + 3) * 0.05, 0)), v3(d.z, 0, -d.x), v3(0, 1, 0), t.hi ? 0.016 : 0.07, pick(STRAW, s), 0.9, 1.1);
  }
}

// ── Tröge und Wasser ────────────────────────────────

export const WATER = 0x5f7f80;
let waterMaterial: THREE.MeshStandardMaterial | null = null;
/** Ruhiges Wasser in Trögen, Krügen und Rinnen (von weitem trägt es das gemeinsame Material). */
export const still = (t: UrzeitBuilder): THREE.Material => (t.hi ? (waterMaterial ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0, envMapIntensity: 0.5 })) : t.m.stone);
/** Trog aus einem halben, ausgehöhlten Stamm entlang X; `fill` = Farbe des Inhalts (`WATER` glänzt), `feet` = Stützhölzer. Unterseite bei y = 0. */
export function trough(t: UrzeitBuilder, len: number, r: number, seed: number, fill?: number, level = 0.72, feet = true) {
  const { b, m, hi } = t, L = len / 2, seg = hi ? 12 : 4, bark = shade(0xb98a62, seed, 0.08), inner = shade(0xe2b67e, seed, 0.08);
  const arc = (px: number, a: number, rr: number) => v3(px, r + Math.cos(a) * -rr, Math.sin(a) * rr);
  b.grid(m.bark, range(-L, L, hi ? 8 : 1), range(-Math.PI / 2, Math.PI / 2, seg), (px, a) => ({ p: arc(px, a, r * (hi ? 1 + 0.04 * Math.sin(px * 5 + seed) : 1)), uv: [a * 0.4, px / 0.9], c: bark }));
  b.grid(m.wood, range(-L + 0.09, L - 0.09, 1), range(-Math.PI / 2, Math.PI / 2, seg), (px, a) => ({ p: arc(px, a, r * 0.78), uv: [a * 0.3, px], c: inner, s: 0.62 + 0.38 * Math.abs(a) / 1.6 }), { flip: true });
  for (const s of [-1, 1]) {
    b.quad(m.wood, v3(-L, r, s * r * (s > 0 ? 1 : 0.78)), v3(L, r, s * r * (s > 0 ? 1 : 0.78)), v3(L, r, s * r * (s > 0 ? 0.78 : 1)), v3(-L, r, s * r * (s > 0 ? 0.78 : 1)), inner);
    // Stirnseiten: außen halbe Scheibe, innen Wand
    for (const [px, n] of [[s * L, s], [s * (L - 0.09), -s]] as const) for (let i = 0; i < seg; i++) { const a = [i, i + 1].map((q) => (q / seg - 0.5) * Math.PI), tri = [v3(px, r, 0), arc(px, a[0], r * (n === s ? 1 : 0.78)), arc(px, a[1], r * (n === s ? 1 : 0.78))]; if (n < 0) tri.reverse(); for (const p of tri) b.vertex(m.wood, p, v3(n, 0, 0), p.z, p.y, inner, n === s ? 1 : 0.8); }
    b.block(m.wood, s * (L - 0.045), r + 0.004, 0, 0.09, 0.01, r * 1.7, inner, 'z', 0);
  }
  if (fill !== undefined) { const w = Math.sin(Math.acos(1 - level)) * r * 0.78; b.grid(fill === WATER ? still(t) : m.stone, range(-L + 0.09, L - 0.09, hi ? 14 : 1), range(w, -w, hi ? 4 : 1), (px, z) => ({ p: v3(px, r * (0.22 + 0.78 * level) + (fill !== WATER && hi ? 0.05 * soft(px * 9 + 20, z * 9 + 20, seed) : 0), z), uv: [px, z], c: new THREE.Color(fill) })); }
  if (feet) for (const s of [-1, 1]) for (const f of [-1, 1]) t.log(v3(s * L * 0.62, -0.02, f * r * 1.15), v3(s * L * 0.62, r * 0.75, f * r * 0.86), 0.05, 0.04, { mat: m.wood, tint: peeled(seed + s + f), seed: seed + s * 3 + f, seg: 7, rings: 2 });
}

/** Tragjoch mit zwei gefüllten Wasserkrügen, abgestellt auf dem Boden; Joch liegt quer über den Krügen. */
export function waterYoke(t: UrzeitBuilder, x: Ctx, at: V, ry: number, seed: number) {
  t.b.within(frame(at, ry), () => {
    for (const s of [-1, 1]) { pot(x, 'jar', s > 0 ? 'wave' : 'plain', v3(s * 0.55, 0, 0), 0.46, seed + s, { handles: 2 }); t.b.within(frame(v3(s * 0.55, 0.42, 0)), () => t.b.lathe(still(t), [[0.13, 0], [0.001, 0.004]], t.hi ? 14 : 12, () => new THREE.Color(WATER))); }
    t.tube(t.m.wood, range(0, 1, t.hi ? 12 : 3).map((k) => v3(lerp(-0.85, 0.85, k), 0.49 + 0.09 * Math.sin(k * Math.PI), 0.02)), (k) => 0.026 + 0.02 * Math.sin(k * Math.PI), v3(0, 1, 0), peeled(seed), { sides: 8, vScale: 1 });
  });
}
