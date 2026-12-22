// Gemeinsame Teile für Öfen und Meiler (zuerst Köhlerei, Brennofen, Steinofen der Jungsteinzeit), gedacht auch für Schmelze, Rennofen, Bäckerei:
// Holzkohle, Lehmziegel, Ofenmund mit Lehm- oder Ziegelbogen, Brote, Rechen. Das Feuer selbst steckt nie im Modell:
// `kilnFire` legt Glut, Flammen und Feuerschein als bewegten Effekt in den Ofenmund.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { addCampfireFlames } from './effekte';
import { tube, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { flicker, torchFlames } from './krieger';
import { heap, torchGlow } from './lager';
import { frame, PartBin, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { peeled, UrzeitBuilder, urzeitMaterials, type UrzeitMaterials } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Farben ──────────────────────────────────────────
export const COAL = [0x4a474a, 0x5a5553, 0x3d3b40, 0x6a6460];
export const FIRED = [0xd97a4c, 0xe08c58, 0xc96842, 0xe8a06c];
export const RAW_BRICK = [0xe0b57e, 0xd4a672, 0xeac692];
export const SOOT = 0x54443a;
export const CLAY = 0xeab888;
export const CLAY_HOT = 0xd4774a;

// ── Holzkohle ───────────────────────────────────────

/** Ein Stück Holzkohle: kurzer, kantiger Astabschnitt mit mattem Glanz auf den Bruchflächen. */
export function coalPiece(t: UrzeitBuilder, at: V, size: number, seed: number) {
  const { b, m, hi } = t;
  b.within(frame(at, hash01(seed) * TAU, (hash01(seed + 1) - 0.5) * 1.1, (hash01(seed + 2) - 0.5) * 1.1), () => b.blob(m.stone, v3(0, 0, 0), size * (1 + hash01(seed + 3) * 0.7), size * 0.55, size * 0.6, shade(COAL[Math.floor(hash01(seed + 4) * 4)], seed, 0.2), seed, 0.5, hi ? 0.1 : 0, 7, 4));
}
export function coalHeap(t: UrzeitBuilder, at: V, R: number, H: number, size: number, seed: number) {
  heap(t, at, R, H, size, 0x39363a, seed, (p, i) => coalPiece(t, p, size * (0.62 + hash01(seed + i * 3) * 0.4) * (t.hi ? 1 : 1.7), seed + i * 5));
}
/** Kohle oben in einem Korb mit Radius `R` und Höhe `h`; im System des Korbs aufrufen. */
export function coalFill(t: UrzeitBuilder, R: number, h: number, seed: number) {
  if (t.hi) for (let i = 0; i < 26; i++) coalPiece(t, pol(i * 2.4, Math.sqrt(i / 26) * R * 0.85, h * 0.95 + (1 - i / 26) * 0.09), 0.05, seed + i * 5);
}

// ── Ziegel ──────────────────────────────────────────

/** Handgestrichener Ziegel, Mitte = Ursprung, liegt entlang X. */
export function brick(t: UrzeitBuilder, local: THREE.Matrix4, w: number, h: number, d: number, tones: number[], seed: number, dim = 1) {
  t.b.within(local, () => t.b.block(t.m.stone, 0, 0, 0, w, h, d, shade(tones[Math.floor(hash01(seed) * tones.length)], seed + 1, 0.12).multiplyScalar(dim), 'x', 0.1));
}
/** Ziegelstapel, Lagen abwechselnd längs und quer, mit Luft dazwischen; `nx` × `nz` = Felder je Lage (ein Feld = zwei Ziegel), `missing` = fehlende Ziegel oben. */
export function brickStack(t: UrzeitBuilder, at: V, ry: number, nx: number, nz: number, rows: number, tones: number[], seed: number, missing = 3) {
  const { b, m, hi } = t, L = 0.34, h = 0.105, W = nx * (L + 0.02), D = nz * (L + 0.02);
  b.within(frame(at, ry), () => {
    if (!hi) { b.block(m.stone, 0, (rows - 0.4) * h / 2, 0, W, (rows - 0.4) * h, D, new THREE.Color(tones[0]), 'x', 0); for (let i = 0; i < nx; i++) b.block(m.stone, -W / 2 + (i + 0.5) * (L + 0.02), (rows - 0.5) * h, 0, L * 0.8, h, D * 0.96, new THREE.Color(tones[1]), 'x', 0); return; }
    let left = missing;
    for (let j = rows - 1; j >= 0; j--) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) for (const s of [-1, 1]) {
      const inner = j < rows - 2 && i > 0 && i < nx - 1 && k > 0 && k < nz - 1, q = seed + j * 211 + i * 37 + k * 7 + s, along = (i + j + k) % 2 === 0;
      if (inner) continue;
      if (j === rows - 1 && left > 0 && hash01(q + 3) > 0.45) { left--; continue; }
      const x = -W / 2 + (i + 0.5) * (L + 0.02), z = -D / 2 + (k + 0.5) * (L + 0.02);
      brick(t, frame(v3(x + (along ? 0 : s * 0.088), h * (j + 0.5), z + (along ? s * 0.088 : 0)), (along ? 0 : Math.PI / 2) + (hash01(q) - 0.5) * 0.09), L * 0.97, h * 0.93, 0.155, tones, q);
    }
  });
}
/** Einzelne Ziegel in Reihen auf dem Boden, zum Trocknen ausgelegt. */
export function brickField(t: UrzeitBuilder, at: V, ry: number, nx: number, nz: number, tones: number[], seed: number) {
  t.b.within(frame(at, ry), () => { for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) brick(t, frame(v3((i - (nx - 1) / 2) * 0.43, 0.065, (k - (nz - 1) / 2) * 0.25), (hash01(seed + i * 7 + k) - 0.5) * 0.14), 0.34, 0.1, 0.16, tones, seed + i * 31 + k * 5); });
}

// ── Ofenmund ────────────────────────────────────────

export interface MouthOptions { w: number; h: number; z0: number; z1: number; wall?: number; bricks?: boolean }
/** Schürkanal mit Bogen, Öffnung nach +Z, Ursprung = Mitte der Sohle; `w` = halbe lichte Weite, `h` = lichte Höhe, `z0`…`z1` = Länge. */
export function fireMouth(t: UrzeitBuilder, x: Ctx, o: MouthOptions, seed: number) {
  const { b, hi } = t, { w, h, z0, z1 } = o, wall = o.wall ?? 0.17, body = new THREE.Color(CLAY), hot = new THREE.Color(CLAY_HOT), soot = new THREE.Color(SOOT);
  const arch = (q: number, ww: number, hh: number, z: number) => v3(-Math.cos(q) * ww, Math.pow(Math.max(0, Math.sin(q)), 0.8) * hh, z), qs = range(0, Math.PI, hi ? 18 : 6);
  b.grid(x.m.daub, qs, range(0, 1, hi ? 5 : 1), (q, k) => ({ p: arch(q, w + wall + (soft(q * 3 + 10, k * 4 + 10, seed % 90) - 0.5) * (hi ? 0.05 : 0) + (1 - k) * 0.05, h + wall + (1 - k) * 0.05, lerp(z0, z1, k)), uv: [q * 0.5, k * 0.5], c: body.clone().lerp(hot, 0.3 + 0.3 * k), s: 0.94 }), { flip: true });
  b.grid(x.m.daub, qs, range(0, 1, hi ? 3 : 1), (q, k) => ({ p: arch(q, w, h, lerp(z0 - 0.12, z1, k)), uv: [q * 0.4, k * 0.5], c: hot.clone().lerp(soot, 0.6), s: lerp(0.6, 0.8, k) }));
  if (o.bricks) {
    const n = hi ? 11 : 7;
    for (let i = 0; i < n; i++) {
      const q = ((i + 0.5) / n) * Math.PI, p = arch(q, w + wall * 0.5, h + wall * 0.5, z1), d = arch(q + 0.05, w + wall * 0.5, h + wall * 0.5, z1).sub(arch(q - 0.05, w + wall * 0.5, h + wall * 0.5, z1));
      brick(t, frame(p, 0, 0, Math.atan2(d.y, d.x)), ((w + h) * 1.62) / n * 0.93, wall * 1.15, 0.17, FIRED, seed + i, 1.02);
    }
  } else tube(x, x.m.daub, qs.map((q) => arch(q, w + wall * 0.55, h + wall * 0.55, z1)), (k) => wall * 0.62 * (1 + hash01(k + seed) * 0.12), hi ? 10 : 5, body.clone().lerp(hot, 0.45).lerp(soot, 0.1), { tile: 1.3, up: v3(0, 0, 1) });
}

// ── Brot und Werkzeug ───────────────────────────────

/** Fladenbrot: flach, außen Wulst, Fingerdellen und braune Blasen; Ursprung = Unterseite. */
export function flatbread(t: UrzeitBuilder, local: THREE.Matrix4, r: number, seed: number, raw = false) {
  const { b, m, hi } = t, pale = new THREE.Color(raw ? 0xf6e6c4 : 0xf0c882), crust = new THREE.Color(raw ? 0xecd6ae : 0xc98440), burn = new THREE.Color(raw ? 0xe4cca0 : 0x7e4826);
  b.within(local, () => b.grid(raw ? m.plant : m.stone, range(0, TAU, hi ? 20 : 7), hi ? [0, 0.35, 0.62, 0.85, 1, 1.12] : [0, 0.8, 1.1], (a, k) => {
    const e = Math.min(1, k), rr = r * (k > 1 ? 0.92 : Math.max(0.001, e)) * (1 + 0.05 * Math.sin(a * 2 + seed) + 0.03 * Math.sin(a * 3 + seed * 2)), x = Math.sin(a) * rr, z = Math.cos(a) * rr, n = soft(x * 16 + 30 + (seed % 50), z * 16 + 30, 421);
    const y = k > 1 ? 0 : 0.03 + 0.009 * smoothstep(e, 0.55, 0.85) * (1 - smoothstep(e, 0.9, 1.05)) - (hi ? 0.009 * smoothstep(n, 0.5, 0.8) * (1 - e * 0.6) : 0);
    return { p: v3(x, y * (r / 0.17), z), uv: [x * 2, z * 2], c: pale.clone().lerp(crust, smoothstep(e, 0.5, 0.95) * 0.75).lerp(burn, smoothstep(n, 0.62, 0.8) * 0.6) };
  }, { closed: true, flip: true }));
}

/** Holzrechen von `p` (Griff) nach `q` (Kopf); `across` = Richtung des Kopfs. */
export function rake(t: UrzeitBuilder, p: V, q: V, across: V, seed: number, w = 0.3) {
  const { m } = t, d = q.clone().sub(p).normalize();
  t.log(p, q, 0.022, 0.024, { mat: m.wood, tint: peeled(seed), seed, seg: 8, rings: 5, bend: 0.01 });
  t.log(q.clone().addScaledVector(across, -w), q.clone().addScaledVector(across, w), 0.03, 0.028, { mat: m.wood, tint: peeled(seed + 1), seed: seed + 1, seg: 8, rings: 2 });
  if (t.hi) for (let i = 0; i < 6; i++) { const e = q.clone().addScaledVector(across, lerp(-w * 0.86, w * 0.86, i / 5)); t.log(e, e.clone().addScaledVector(d, 0.05).add(v3(0, -0.14, 0)), 0.014, 0.008, { mat: m.wood, tint: peeled(seed + i), seed: seed + i, seg: 6, rings: 1 }); }
}

// ── Feuer als Effekt ────────────────────────────────

/** Ofenmund mit Feuer: Mitte der Sohle, `ry` = Blickrichtung, `w`/`h` = halbe Weite und Höhe, `deep` = Tiefe der Glut, `flame` = Höhe der Flammen (0 = nur Glut). */
export interface Fire { at: V; ry: number; w: number; h: number; deep: number; flame: number }

const glut = new THREE.MeshBasicMaterial({ vertexColors: true });
const EMBER = [0xf07a22, 0xf79a38, 0xc8440e, 0x64281a, 0x3c2420];

/** Glut und Feuerschein aller Feuerstellen eines Gebäudes (ein Netz, pulsiert), dazu Flammen und nachts der Schein auf dem Boden. */
export function kilnFire(g: THREE.Group, kit: BauKit, daylight: DaylightState, anims: Anim[], fires: Fire[]) {
  const b = new PartBin(), hot = new THREE.Color(0xff9a34), mid = new THREE.Color(0xc2481a), dark = new THREE.Color(0x2c1610);
  fires.forEach((f, n) => b.within(frame(f.at, f.ry), () => {
    // Rückwand im Feuerschein
    b.grid(glut, range(-1, 1, 6), range(0, 1, 6), (u, k) => { const e = Math.min(1, k * 1.1 + u * u * 0.35); return { p: v3(u * f.w * (f.flame ? 2.1 : 1.25), k * f.h * 1.3, -f.deep), uv: [0, 0], c: e < 0.35 ? hot.clone().lerp(mid, e / 0.35) : mid.clone().lerp(dark, (e - 0.35) / 0.65) }; });
    b.grid(glut, [-1, 1], [0, 1], (u, k) => ({ p: v3(u * f.w * (1 + k * 0.6), 0.012, lerp(-f.deep * 0.12, -f.deep, k)), uv: [0, 0], c: k ? mid : dark }));
    for (let i = 0; i < 64; i++) {
      const s = n * 100 + i, k = hash01(s), r = 0.013 + hash01(s + 1) * 0.02;
      b.blob(glut, v3((hash01(s + 2) - 0.5) * f.w * 1.7, 0.02 + r * 0.5 + (1 - k) * 0.03, -k * f.deep * 0.95), r * 1.35, r * 0.85, r, shade(EMBER[(i + n) % 5], s, 0.25), s, 0.8, 0.2, 6, 3);
    }
  }));
  const bed = b.build([glut]);
  bed.traverse((o) => {
    o.receiveShadow = false;
    // Risse und Asche: die Glut leuchtet fleckig statt einfarbig
    const geo = (o as THREE.Mesh).geometry, p = geo?.getAttribute('position'), c = geo?.getAttribute('color');
    if (p) for (let i = 0; i < p.count; i++) { const k = 0.5 + 0.85 * soft(p.getX(i) * 34 + 90, p.getY(i) * 40 + p.getZ(i) * 31 + 200, 422); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k * k, c.getZ(i) * k * k); }
  });
  live(bed);
  g.add(bed);
  anims.push((t) => glut.color.setScalar(0.94 + 0.1 * Math.sin(t * 6.1) + 0.06 * Math.sin(t * 15.3 + 1)));
  fires.forEach((f, i) => {
    if (!f.flame) return;
    const p = v3(0, 0.03, -f.deep * 0.45).applyMatrix4(frame(f.at, f.ry));
    addCampfireFlames(g, daylight, anims, { x: p.x, y: p.y, z: p.z, radius: f.w * 0.5, height: f.flame, dayOpacity: 0.85, seed: 3 + i * 4 });
  });
  torchGlow(g, kit, daylight, fires.map((f) => v3(0, -f.at.y, 0.45).applyMatrix4(frame(f.at, f.ry))));
}

/** Rahmen für ein Ofengebäude im Spiel: beide Fassungen, Banner, Fackeln und Feuer. Rauch setzt das Gebäude selbst. */
export function kilnHouse(kit: BauKit, daylight: DaylightState, anims: Anim[], key: string, make: (kit: BauKit, far: boolean) => THREE.Group, distance: number, torches: V[], fires: Fire[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, key, (far) => make(kit, far), distance);
  live(model);
  g.add(model);
  anims.push((t) => {
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    torches.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  kilnFire(g, kit, daylight, anims, fires);
  torchGlow(g, kit, daylight, torches);
  return g;
}

/** Setzt eine Fassung zusammen: `fill` baut das feste Modell, `hang` das Banner am Punkt `at`; Fackelflammen nur in der Nahfassung. */
export function kilnModel(kit: BauKit, far: boolean, fill: (t: UrzeitBuilder) => void, at: V, hang: (t: UrzeitBuilder) => void, torches: V[]): THREE.Group {
  const m: UrzeitMaterials = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far), q = new UrzeitBuilder(m, !far, far);
  t.stones = [8, 5];
  fill(t);
  hang(q);
  const g = t.b.build([m.soil]), flag = q.b.build();
  flag.name = 'banner';
  flag.position.copy(at);
  g.add(flag);
  if (!far) torchFlames(g, m, torches);
  return g;
}
