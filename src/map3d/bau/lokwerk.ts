// Lokwerk (Epoche 7, r_locoworks): Montagehalle aus Backstein mit großem Rundbogentor, aus dem eine neue Dampflok rollt.
// Rechts Anbau mit Sheddach (Kesselschmiede) und Schornstein, links Büro mit Ziegeldach, vorn Bockkran mit Kessel am Haken.
// Vorderseite (Tor, Gleis) zeigt nach +Z; alles liegt in einem Kreis mit 9,6 m Radius.
// - Tor und Fenster sind echte Öffnungen; durch das Tor sieht man die nächste Lok im Bau
// - Baukasten (PartBin, Mauer-/Holztexturen) kommt aus teile.ts, Detailstufen aus detail.ts
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { addRisingSmoke } from './effekte';
import { BauKit, hash01 } from './kit';
import {
  type V, v3, TAU, type PartMaterials, partMaterials, PartBin, bakeTextures, tileNoise, lattice,
  OAK, OAK_LIGHT, OAK_DARK, SANDSTONE, BRICK_TONES, TILE_TONES, BRICK_TILE,
  range, shade, pick, frame, soft, brickArch, plankLeaf, barrel, tuft,
} from './teile';

type C = THREE.Color;
const { lerp, clamp, smoothstep } = THREE.MathUtils;
const col = (hex: number) => new THREE.Color(hex);

// ── Farben ──────────────────────────────────────────
const CREAM = 0xf4ecd6;
const TEAL = 0x2f7f8c;
const LOCO_GREEN = 0x2f8a55;
const LOCO_RED = 0xcf3f2c;
const BRASS = 0xf0be50;
const COPPER = 0xd98456;
const STEEL = 0xc3c9cd;
const IRON = 0x4c565e;
const BLACK = 0x34383d;
const YELLOW = 0xf0b832;
const PRIMER = 0xc4694a;
const ZINC = [0xdce3e4, 0xcfd8da, 0xe6eaea, 0xc4d0d3];
const BAND = 0xe2b98a;

// ── Material ────────────────────────────────────────

interface LokMaterials extends PartMaterials {
  /** Lack und Gusseisen */
  paint: THREE.Material;
  /** Blanker Stahl, Messing, Kupfer, Zinkblech */
  metal: THREE.Material;
  pane: THREE.Material;
  cobble: THREE.Material;
  sign: THREE.Material;
}
const cache = new WeakMap<BauKit, LokMaterials>();

function paintTextures(brushed: boolean) {
  return bakeTextures(256, brushed ? 0.8 : 0.5, (u, v, o) => {
    const fine = tileNoise(u, v, brushed ? 90 : 60, brushed ? 6 : 60, 101), big = tileNoise(u, v, 6, 6, 102);
    const k = 0.92 + (fine - 0.5) * 0.09 + (big - 0.5) * 0.09;
    o.r = 250 * k; o.g = 249 * k; o.b = 246 * k;
    o.h = fine * 0.5 + big * 0.6;
    o.rough = clamp((brushed ? 0.36 : 0.42) + big * 0.22 + fine * 0.08, 0, 1);
  });
}

/** Kopfsteinpflaster in versetzten Reihen (Kachel = 1,6 m). */
function cobbleTextures() {
  return bakeTextures(512, 5, (u, v, o) => {
    const wob = (tileNoise(u, v, 12, 12, 111) - 0.5) * 0.22, rows = 10, cols = 8;
    const rf = v * rows + wob, row = ((Math.floor(rf) % rows) + rows) % rows;
    const cf = u * cols + (row & 1) * 0.5 + wob, c = ((Math.floor(cf) % cols) + cols) % cols;
    const fx = Math.abs(cf - Math.floor(cf) - 0.5) * 2, fy = Math.abs(rf - Math.floor(rf) - 0.5) * 2;
    const d = Math.pow(Math.pow(fx, 4) + Math.pow(fy, 4), 0.25), face = 1 - smoothstep(d, 0.74, 0.95);
    const h1 = lattice(c, row, 112), h2 = lattice(c, row, 113), grain = tileNoise(u, v, 120, 120, 114) - 0.5;
    const k = (0.82 + h1 * 0.26 + grain * 0.16) * lerp(0.8, 1, face);
    o.r = lerp(168, 206 + h2 * 22, face) * k; o.g = lerp(150, 194 + h2 * 12, face) * k; o.b = lerp(122, 176, face) * k;
    o.h = face * (1 - d * d * 0.55) * (0.8 + h2 * 0.2) + grain * 0.12;
    o.rough = 0.8 + grain * 0.15;
  });
}

/** Schild, Zifferblatt und Fabriknummer auf einer gemeinsamen Textur (1024 × 512). */
function signTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1f5f86'; g.fillRect(0, 0, 1024, 208);
  g.strokeStyle = '#f6ecd2'; g.lineWidth = 9; g.strokeRect(17, 17, 990, 174);
  g.fillStyle = '#f9f1dc'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 134px Georgia, "Times New Roman", serif';
  const word = 'LOKWERK', step = 128;
  for (let i = 0; i < word.length; i++) g.fillText(word[i], 512 + (i - 3) * step, 110);
  // Zifferblatt (256 × 256 ab 0/256)
  g.translate(128, 384);
  g.fillStyle = '#f8f1df'; g.fillRect(-128, -128, 256, 256);
  g.strokeStyle = '#2b3038'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 112, 0, TAU); g.stroke();
  g.fillStyle = '#23282f'; g.font = 'bold 34px Georgia, serif';
  ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => {
    g.save(); g.rotate((i / 12) * TAU); g.fillText(t, 0, -84); g.fillRect(-2.5, -111, 5, 9); g.restore();
  });
  g.setTransform(1, 0, 0, 1, 0, 0);
  // Fabrikschild (256 × 128 ab 300/256)
  g.fillStyle = '#a8322a'; g.fillRect(300, 256, 256, 128);
  g.strokeStyle = '#f3cd6a'; g.lineWidth = 9; g.strokeRect(310, 266, 236, 108);
  g.fillStyle = '#f7d880'; g.font = 'bold 84px Georgia, serif'; g.fillText('7001', 428, 324);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function lokMaterials(kit: BauKit): LokMaterials {
  const hit = cache.get(kit);
  if (hit) return hit;
  // Nachtlicht wie die übrigen Fenster der Karte (0 = Tag, 1 = Nacht)
  const glow = clamp(((kit.mats.glassWarm as THREE.MeshStandardMaterial).emissiveIntensity ?? 0) / 1.45, 0, 1);
  const base = { vertexColors: true, roughness: 1 };
  const mats: LokMaterials = {
    ...partMaterials(kit),
    paint: new THREE.MeshStandardMaterial({ ...(paintTextures(false) ?? {}), ...base, metalness: 0.08, envMapIntensity: 1.6, normalScale: new THREE.Vector2(0.35, 0.35) }),
    metal: new THREE.MeshStandardMaterial({ ...(paintTextures(true) ?? {}), ...base, roughness: 0.85, metalness: 0.3, envMapIntensity: 2.6, normalScale: new THREE.Vector2(0.4, 0.4) }),
    pane: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.25, envMapIntensity: 2.4, emissive: 0xffa644, emissiveIntensity: glow }),
    cobble: new THREE.MeshStandardMaterial({ ...(cobbleTextures() ?? {}), ...base, metalness: 0, envMapIntensity: 0.7, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    sign: new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.35, metalness: 0.05, envMapIntensity: 1.2, emissive: 0xffffff, emissiveMap: signTexture(), emissiveIntensity: glow * 0.25 }),
  };
  mats.pane.name = 'lokwerk-glas';
  mats.sign.name = 'lokwerk-schild';
  cache.set(kit, mats);
  return mats;
}

// ── Grundformen ─────────────────────────────────────

/** Koordinatensystem mit Ursprung `p`, dessen Y-Achse nach `dir` zeigt. */
function along(p: V, dir: V): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), dir.clone().normalize())).setPosition(p);
}
/** Drehteil mit scharfen Kanten zwischen den Profilabschnitten. */
function turn(b: PartBin, mat: THREE.Material, prof: Array<[number, number]>, seg: number, c: C) {
  for (let i = 0; i < prof.length - 1; i++) b.lathe(mat, [prof[i], prof[i + 1]], seg, () => c, 0.6);
}
/** Rundstab bzw. Rohr. */
function rod(b: PartBin, mat: THREE.Material, p: V, q: V, r: number, c: C, seg = 10, caps = true) {
  if (b.far && r < 0.022) return;
  const L = p.distanceTo(q);
  b.within(along(p, q.clone().sub(p)), () => turn(b, mat, caps ? [[0.001, 0], [r, 0], [r, L], [0.001, L]] : [[r, 0], [r, L]], seg, c));
}
/** Rohr entlang mehrerer Punkte. */
function pipe(b: PartBin, mat: THREE.Material, pts: V[], r: number, c: C, seg = 8) {
  for (let i = 0; i < pts.length - 1; i++) {
    rod(b, mat, pts[i], pts[i + 1], r, c, seg, i === 0 || i === pts.length - 2);
    if (i > 0 && !b.far) b.blob(mat, pts[i], r, r, r, c, 1, 1, 0, seg, 4);
  }
}
/** Nietreihe von `p` nach `q`, Köpfe zeigen nach `n`. */
function rivets(b: PartBin, mat: THREE.Material, p: V, q: V, n: V, count: number, c: C, r = 0.018) {
  if (b.far) return;
  for (let i = 0; i < count; i++) {
    b.within(along(p.clone().lerp(q, count > 1 ? i / (count - 1) : 0.5), n), () => b.lathe(mat, [[r, 0], [r * 0.75, r * 0.6], [0.0005, r * 0.85]], 5, () => c));
  }
}
/** Torus-Reifen um die Y-Achse. */
function hoop(b: PartBin, mat: THREE.Material, R: number, y: number, w: number, t: number, c: C, seg = 24) {
  if (b.far && Math.max(t, w) < 0.07) return;
  turn(b, mat, [[R, y - w / 2], [R + t, y - w / 2], [R + t, y + w / 2], [R, y + w / 2]], seg, c);
}
/** Dach-Koordinaten: +X entlang der Traufe, +Y dachaufwärts, +Z nach außen. */
function roofFrame(eave: V, up: V, n: V): THREE.Matrix4 {
  return new THREE.Matrix4().makeBasis(v3(0, 0, 0).crossVectors(up, n), up, n).setPosition(eave);
}

// ── Mauern mit Öffnungen ────────────────────────────

interface Hole { x: number; y: number; w: number; h: number; kind: 'arch' | 'round' | 'gate' | 'door' }
const holeTop = (o: Hole, x: number) => o.y + o.h - o.w / 2 + Math.sqrt(Math.max(0, (o.w * o.w) / 4 - (x - o.x) * (x - o.x)));
const holeBottom = (o: Hole, x: number) => (o.kind === 'round' ? 2 * (o.y + o.h - o.w / 2) - holeTop(o, x) : o.y);

/** Backsteinwand in der XY-Ebene (außen = +Z): folgt der Oberkante `top` und spart Bögen genau aus. */
function wall(b: PartBin, m: LokMaterials, x0: number, x1: number, y0: number, top: (x: number) => number, holes: Hole[], seed: number, breaks: number[] = [], depth = 0.27) {
  const cut = b.far ? holes.filter((o) => o.kind === 'gate') : holes;
  const n = Math.max(1, Math.round((x1 - x0) / (b.far ? 1.6 : 0.55)));
  const arcs = b.far ? 6 : 14;
  const xs = [...range(x0, x1, n), ...breaks, ...cut.flatMap((o) => range(0, 1, arcs).map((t) => o.x - (o.w / 2) * Math.cos(t * Math.PI)))]
    .filter((x) => x >= x0 && x <= x1).sort((a, c) => a - c).filter((x, i, l) => i === 0 || x - l[i - 1] > 1e-4);
  const nor = v3(0, 0, 1);
  const put = (x: number, y: number) => {
    const patch = soft(x * 1.3 + seed * 17 + 20, y * 1.2 + 9, 73), streak = soft(x * 3.4 + seed * 7 + 8, y * 0.3 + 4, 74);
    const t = top(x);
    const s = (0.92 + 0.2 * patch) * (0.8 + 0.2 * smoothstep(y, 0, 0.9)) * (1 - 0.13 * smoothstep(y, t - 0.8, t) * streak * 1.6);
    b.vertex(m.brick, v3(x, y, 0), nor, (x + seed * 0.37) / BRICK_TILE, y / BRICK_TILE, col(0xffffff), s);
  };
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i], c = xs[i + 1], mid = (a + c) / 2;
    const hit = cut.filter((o) => Math.abs(mid - o.x) < o.w / 2).sort((p, q) => p.y - q.y);
    const lo: Array<(x: number) => number> = [() => y0, ...hit.map((o) => (x: number) => holeTop(o, x))];
    const hi: Array<(x: number) => number> = [...hit.map((o) => (x: number) => holeBottom(o, x)), top];
    lo.forEach((f, k) => {
      const g = hi[k], tall = g(mid) - f(mid);
      if (tall < 1e-4) return;
      const rows = Math.max(1, Math.round(tall / (b.far ? 2 : 0.7)));
      for (let j = 0; j < rows; j++) {
        const at = (x: number, t: number): [number, number] => [x, lerp(f(x), g(x), t / rows)];
        for (const [x, t] of [[a, j], [c, j], [c, j + 1], [a, j], [c, j + 1], [a, j + 1]]) put(...at(x, t));
      }
    });
  }
  // Laibungen
  if (!b.far) for (const o of cut) {
    const line: V[] = o.kind === 'round' ? [] : [v3(o.x - o.w / 2, o.y, 0)];
    const cy = o.y + o.h - o.w / 2, N = 18, sweep = o.kind === 'round' ? TAU : Math.PI;
    for (let i = 0; i <= N; i++) line.push(v3(o.x - Math.cos((i / N) * sweep) * (o.w / 2), cy + Math.sin((i / N) * sweep) * (o.w / 2), 0));
    if (o.kind !== 'round') line.push(v3(o.x + o.w / 2, o.y, 0));
    for (let i = 0; i < line.length - 1; i++) {
      const p = line[i], q = line[i + 1], back = v3(0, 0, -depth);
      b.quad(m.brick, p, p.clone().add(back), q.clone().add(back), q, col(0xffffff), BRICK_TILE, [0, i * 0.12], [0.82, 0.82]);
    }
  }
}

/** Gusseisernes Sprossenfenster mit einzelnen, leicht verschieden getönten Scheiben. */
function ironWindow(b: PartBin, m: LokMaterials, o: Hole, seed: number, frameCol = CREAM) {
  const r = o.w / 2, spring = o.h - r, z = b.far ? 0.03 : -0.2, c = col(frameCol), n = v3(0, 0, 1);
  const topAt = (x: number) => spring + Math.sqrt(Math.max(0, r * r - x * x));
  b.within(frame(v3(o.x, o.y, 0)), () => {
    const cols = b.far ? 2 : Math.max(3, Math.round(o.w / 0.3)), rows = b.far ? 2 : Math.max(2, Math.round(o.h / 0.36)), sub = b.far ? 2 : 4;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const h = hash01(seed * 3.1 + i * 7.7 + j * 13.3);
      const tint = col(h > 0.82 ? 0xb9dbe2 : h > 0.4 ? 0x7fb0c2 : 0x6699b0).multiplyScalar(0.8 + h * 0.25);
      const y0 = (j / rows) * o.h, y1 = ((j + 1) / rows) * o.h;
      for (let k = 0; k < sub; k++) {
        const x0 = -r + ((i + k / sub) / cols) * o.w, x1 = -r + ((i + (k + 1) / sub) / cols) * o.w;
        const a = Math.min(y1, topAt(x0)), d = Math.min(y1, topAt(x1));
        if (Math.max(a, d) <= y0) continue;
        const P = [v3(x0, y0, z), v3(x1, y0, z), v3(x1, Math.max(y0, d), z), v3(x0, Math.max(y0, a), z)];
        for (const q of [0, 1, 2, 0, 2, 3]) b.vertex(m.pane, P[q], n, 0, 0, tint);
      }
    }
    const bar = (p: V, q: V, w = 0.032) => b.beam(m.paint, p.setZ(z + 0.02), q.setZ(z + 0.02), b.far ? 0.02 : 0.05, b.far ? 0.06 : w, c, { up: n, bevel: 0, ends: false });
    for (let i = 1; i < cols; i++) {
      const x = -r + (i / cols) * o.w;
      b.beam(m.paint, v3(x, 0, z + 0.02), v3(x, topAt(x), z + 0.02), b.far ? 0.06 : 0.032, b.far ? 0.02 : 0.05, c, { up: n, bevel: 0, ends: false });
    }
    for (let j = 1; j < rows; j++) {
      const y = (j / rows) * o.h, w = y > spring ? Math.sqrt(Math.max(0, r * r - (y - spring) ** 2)) : r;
      if (w > 0.06) b.beam(m.paint, v3(-w, y, z + 0.02), v3(w, y, z + 0.02), b.far ? 0.02 : 0.05, b.far ? 0.06 : 0.032, c, { up: v3(0, 1, 0), bevel: 0, ends: false });
    }
    // Rahmen
    for (const s of [-1, 1]) b.block(m.paint, s * (r - 0.03), spring / 2, z + 0.03, 0.06, spring, 0.09, c, 'y', 0);
    const seg = b.far ? 5 : 12, rim = (k: number) => v3(-Math.cos((k / seg) * Math.PI) * (r - 0.03), spring + Math.sin((k / seg) * Math.PI) * (r - 0.03), z + 0.03);
    for (let k = 0; k < seg; k++) b.beam(m.paint, rim(k - 0.04), rim(k + 1.04), 0.09, 0.06, c, { up: rim(k + 0.5).setZ(0).sub(v3(0, spring, 0)).normalize(), bevel: 0, ends: false });
    bar(v3(-r, 0.03, 0), v3(r, 0.03, 0), 0.06);
    // Bogen und Sohlbank
    if (b.far) farArch(b, m, r, spring, 0.24, seed);
    else b.within(frame(v3(0, spring, 0)), () => brickArch(b, m, r, 0.24, 0.26, seed));
    b.block(m.stone, 0, -0.06, -0.02, o.w + 0.32, 0.13, 0.42, shade(SANDSTONE, seed, 0.05), 'x', 0.1);
  });
}
function farArch(b: PartBin, m: LokMaterials, r: number, spring: number, thick: number, seed: number) {
  for (let k = 0; k < 6; k++) {
    const at = (i: number, rr: number) => v3(-Math.cos((i / 6) * Math.PI) * rr, spring + Math.sin((i / 6) * Math.PI) * rr, 0.035);
    b.quad(m.stone, at(k, r), at(k + 1, r), at(k + 1, r + thick), at(k, r + thick), shade(BRICK_TONES[1], seed, 0.05));
  }
  b.block(m.stone, 0, spring + r + thick / 2, 0.03, 0.16, thick + 0.06, 0.1, shade(SANDSTONE, seed));
}

function woodDoor(b: PartBin, m: LokMaterials, o: Hole, seed: number, color: number) {
  const r = o.w / 2, spring = o.h - r;
  b.within(frame(v3(o.x, o.y, 0)), () => {
    if (b.far) farArch(b, m, r, spring, 0.24, seed);
    else b.within(frame(v3(0, spring, 0)), () => brickArch(b, m, r, 0.24, 0.26, seed));
    plankLeaf(b, m, -r + 0.03, r - 0.03, r - 0.03, spring, b.far ? 2 : 6, b.far ? 0.0 : -0.2, color, seed);
    b.block(m.stone, 0, -0.02, 0.08, o.w + 0.2, 0.12, 0.5, shade(SANDSTONE, seed), 'x', 0.06);
    if (b.far) return;
    for (const y of [0.4, spring - 0.05]) b.beam(m.paint, v3(-r + 0.05, y, -0.13), v3(r * 0.6, y, -0.13), 0.025, 0.06, col(IRON), { bevel: 0 });
    b.blob(m.metal, v3(r * 0.66, 0.95, -0.11), 0.045, 0.045, 0.045, col(BRASS), 1, 1, 0, 8, 5);
  });
}

/** Wandvorlage mit Sockel, Fase und Sandsteinkopf. */
function pilaster(b: PartBin, m: LokMaterials, x: number, y1: number, w: number, d: number, seed: number) {
  const face = (a: V, c: V, uv: number) => b.quad(m.brick, a, c, c.clone().setY(y1), a.clone().setY(y1), col(0xffffff), BRICK_TILE, [uv, 0], [0.86, 1.02]);
  const h = w / 2;
  face(v3(x - h, 0, d), v3(x + h, 0, d), 0.25);
  face(v3(x - h, 0, 0), v3(x - h, 0, d), 0);
  face(v3(x + h, 0, d), v3(x + h, 0, 0), 0);
  b.block(m.stone, x, 0.24, d / 2 + 0.02, w + 0.12, 0.5, d + 0.1, shade(SANDSTONE, seed, 0.06), 'y', 0.05);
  b.block(m.stone, x, y1 + 0.02, d / 2 + 0.01, w + 0.1, 0.14, d + 0.1, shade(SANDSTONE, seed + 1, 0.05), 'y', 0.08);
}

/** Zahnfries und Gesims unter der Traufe. */
function cornice(b: PartBin, m: LokMaterials, x0: number, x1: number, y: number, seed: number) {
  b.block(m.stone, (x0 + x1) / 2, y, 0.06, x1 - x0, 0.12, 0.16, shade(SANDSTONE, seed, 0.03), 'x', 0.1);
  b.block(m.stone, (x0 + x1) / 2, y - 0.3, 0.03, x1 - x0, 0.09, 0.08, col(BAND), 'x', 0);
  if (b.far) return;
  const n = Math.round((x1 - x0) / 0.27);
  for (let i = 0; i < n; i++) b.block(m.stone, lerp(x0, x1, (i + 0.5) / n), y - 0.16, 0.05, 0.13, 0.19, 0.11, pick(BRICK_TONES, seed + i), 'y', 0);
}

// ── Dächer ──────────────────────────────────────────

/** Wellblech aus einzelnen Tafeln; Ursprung = Mitte der Traufe. */
function corrugated(b: PartBin, m: LokMaterials, W: number, L: number, rows: number, seed: number, tones = ZINC, skip?: (x: number, y: number) => boolean) {
  const cols = Math.max(1, Math.round(W / 0.84)), sw = W / cols, waves = 6;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x0 = -W / 2 + i * sw, y0 = (j / rows) * L, y1 = Math.min(L, ((j + 1) / rows) * L + 0.06), s = seed + i * 7 + j * 31;
    if (skip?.(x0 + sw / 2, (y0 + y1) / 2)) continue;
    const c = pick(tones, s), rust = hash01(s + 4) > 0.86;
    if (rust) c.lerp(col(0xc98a62), 0.35);
    const us = b.far ? [0, 1] : range(0, 1, waves * 4);
    b.grid(m.metal, us, b.far ? [0, 1] : [0, 0.5, 1], (u, t) => ({
      p: v3(x0 + u * sw * (b.far ? 1 : 1.03), lerp(y0, y1, t), (b.far ? 0.02 : Math.sin(u * waves * TAU) * 0.021) + (1 - t) * 0.022 + 0.02),
      uv: [x0 + u * sw, lerp(y0, y1, t)], c, s: (b.far ? 1 : 0.9 + 0.1 * Math.sin(u * waves * TAU)) * (1 - 0.16 * smoothstep(t, 0.8, 1)),
    }));
    if (!b.far) for (const u of [1.25, 3.25, 5.25]) rivets(b, m.metal, v3(x0 + (u / waves) * sw, y0 + 0.07, 0.062), v3(x0 + (u / waves) * sw, y0 + 0.07, 0.062), v3(0, 0, 1), 1, col(0x8d979c), 0.02);
  }
  // Unterseite und Kanten
  b.quad(m.wood, v3(W / 2, 0, -0.04), v3(-W / 2, 0, -0.04), v3(-W / 2, L, -0.04), v3(W / 2, L, -0.04), col(OAK), 0.9, [0, 0], [0.8, 0.8]);
  b.beam(m.wood, v3(-W / 2, 0.02, -0.02), v3(W / 2, 0.02, -0.02), 0.06, 0.05, col(CREAM), { bevel: 0 });
}

/** Verglastes Feld mit Eisensprossen in Dach-Koordinaten. */
function glazing(b: PartBin, m: LokMaterials, x0: number, x1: number, y0: number, y1: number, z: number, cols: number, rows: number, seed: number, frameCol = CREAM) {
  const c = col(frameCol);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const h = hash01(seed + i * 5.3 + j * 11.9), X = [lerp(x0, x1, i / cols), lerp(x0, x1, (i + 1) / cols)], Y = [lerp(y0, y1, j / rows), lerp(y0, y1, (j + 1) / rows)];
    b.quad(m.pane, v3(X[0], Y[0], z), v3(X[1], Y[0], z), v3(X[1], Y[1], z), v3(X[0], Y[1], z), col(h > 0.75 ? 0xbfe0e8 : h > 0.35 ? 0x8fbfd0 : 0x74a8bd).multiplyScalar(0.85 + h * 0.2));
  }
  const up = v3(0, 0, 1);
  for (let i = 0; i <= cols; i++) b.beam(m.paint, v3(lerp(x0, x1, i / cols), y0, z + 0.02), v3(lerp(x0, x1, i / cols), y1, z + 0.02), 0.045, 0.06, c, { up, bevel: 0 });
  for (let j = 0; j <= rows; j++) b.beam(m.paint, v3(x0, lerp(y0, y1, j / rows), z + 0.015), v3(x1, lerp(y0, y1, j / rows), z + 0.015), 0.045, 0.05, c, { up, bevel: 0 });
}

function gutter(b: PartBin, m: LokMaterials, p: V, q: V, down: V[]) {
  const c = col(0x6fae9c); // Kupfer mit Patina
  rod(b, m.metal, p, q, 0.075, c, 10);
  for (const d of down) {
    pipe(b, m.metal, [d, v3(d.x, 0.12, d.z)], 0.05, c, 8);
    if (!b.far) for (let y = 0.8; y < d.y - 0.3; y += 1.3) b.within(frame(v3(d.x, y, d.z)), () => hoop(b, m.metal, 0.05, 0, 0.05, 0.018, c, 10));
  }
}

/** S-förmige Dachpfannen in Dach-Koordinaten. */
function pantiles(b: PartBin, m: LokMaterials, W: number, L: number, seed: number) {
  const rows = Math.round(L / 0.36), cols = Math.round(W / 0.215), cw = W / cols, E = L / rows;
  b.quad(m.wood, v3(-W / 2, 0, -0.02), v3(W / 2, 0, -0.02), v3(W / 2, L, -0.02), v3(-W / 2, L, -0.02), b.far ? col(TILE_TONES[0]) : col(OAK_DARK));
  b.quad(m.wood, v3(W / 2, 0, -0.05), v3(-W / 2, 0, -0.05), v3(-W / 2, L, -0.05), v3(W / 2, L, -0.05), col(OAK));
  if (b.far) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) b.quad(m.stone, v3(-W / 2 + (i / 7) * W, (j / 4) * L, 0.05), v3(-W / 2 + ((i + 1) / 7) * W, (j / 4) * L, 0.05), v3(-W / 2 + ((i + 1) / 7) * W, ((j + 1) / 4) * L, 0.02), v3(-W / 2 + (i / 7) * W, ((j + 1) / 4) * L, 0.02), pick(TILE_TONES, i + j * 9));
    return;
  }
  const wave = (q: number) => 0.012 + 0.036 * Math.pow(Math.sin(q * Math.PI * 0.98 + 0.15), 2) - 0.018 * Math.sin(q * TAU), qs = [0, 0.2, 0.45, 0.72, 1.06];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const s = seed + j * 57 + i, c = pick(TILE_TONES, s), X = -W / 2 + i * cw, y0 = j * E + (hash01(s + 2) - 0.5) * 0.012, y1 = Math.min(L, (j + 1) * E + 0.05);
    b.grid(m.stone, qs, [0, 1], (q, t) => ({ p: v3(X + q * cw, t ? y1 : y0, wave(q) + (t ? 0.004 : 0.034)), uv: [q * cw * 2 + s, t * E * 2], c, s: t ? 0.62 : 1 }));
    b.grid(m.stone, qs, [0, 1], (q, t) => ({ p: v3(X + q * cw, y0, wave(q) + (t ? 0.034 : 0.008)), uv: [q * cw * 2, t * 0.05], c, s: 0.62 }));
  }
}

// ── Montagehalle ────────────────────────────────────
const HALL = { x: -0.6, hw: 4, z0: -7.9, z1: 1.8, eave: 4.9, pitch: 0.6 };
const RIDGE = HALL.eave + HALL.hw * HALL.pitch;
const RAIL_Y = 0.27;
const gableTop = (x: number) => (Math.abs(x) > 3.5 ? 5.72 : HALL.eave + (HALL.hw - Math.abs(x)) * HALL.pitch + 0.5);

function gable(b: PartBin, m: LokMaterials, holes: Hole[], seed: number) {
  wall(b, m, -HALL.hw, HALL.hw, 0, gableTop, holes, seed, [-3.5001, -3.4999, 0, 3.4999, 3.5001], 0.34);
  // Rückseite der Brüstung über dem Dach
  b.within(frame(v3(0, 0, -0.36), Math.PI), () => wall(b, m, -HALL.hw, HALL.hw, 4.7, gableTop, [], seed + 3, [-3.5001, -3.4999, 0, 3.4999, 3.5001]));
  for (const s of [-1, 1]) {
    // Abdeckplatten aus Sandstein
    const p = v3(s * 3.5, gableTop(3.4999) + 0.05, -0.18), q = v3(0, gableTop(0) + 0.05, -0.18), n = b.far ? 1 : 7;
    for (let i = 0; i < n; i++) b.beam(m.stone, p.clone().lerp(q, i / n + 0.004), p.clone().lerp(q, (i + 1) / n - 0.004), 0.54, 0.12, shade(SANDSTONE, seed + i * 3 + s, 0.06), { up: v3(0, 1, 0), bevel: 0.08 });
    b.block(m.stone, s * 3.76, 5.78, -0.18, 0.66, 0.13, 0.6, shade(SANDSTONE, seed + s, 0.05), 'x', 0.08);
    b.within(frame(v3(s * 3.76, 5.84, -0.18)), () => { turn(b, m.stone, [[0.2, 0], [0.2, 0.1], [0.1, 0.18], [0.1, 0.26]], 12, shade(SANDSTONE, 4)); b.blob(m.stone, v3(0, 0.42, 0), 0.19, 0.19, 0.19, shade(SANDSTONE, 5), 1, 1, 0, 14, 8); });
    pilaster(b, m, s * 3.72, 4.72, 0.56, 0.16, seed + 20 + s);
    b.quad(m.brick, v3(s * 4, 4.6, s > 0 ? 0 : -0.36), v3(s * 4, 4.6, s > 0 ? -0.36 : 0), v3(s * 4, 5.72, s > 0 ? -0.36 : 0), v3(s * 4, 5.72, s > 0 ? 0 : -0.36), col(0xffffff), BRICK_TILE);
  }
  b.within(frame(v3(0, gableTop(0) + 0.05, -0.18)), () => turn(b, m.stone, [[0.3, -0.02], [0.3, 0.12], [0.13, 0.24], [0.13, 0.34], [0.22, 0.38], [0.22, 0.46], [0.001, 0.46]], 12, shade(SANDSTONE, 9)));
}

function signQuad(b: PartBin, m: LokMaterials, w: number, h: number, z: number, uv: [number, number, number, number]) {
  const n = v3(0, 0, 1), c = col(0xffffff);
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) b.vertex(m.sign, v3((sx * w) / 2, (sy * h) / 2, z), n, sx < 0 ? uv[0] : uv[2], sy < 0 ? uv[1] : uv[3], c);
}

function buildHall(b: PartBin, m: LokMaterials, hour: number) {
  const { hw, z0, z1, eave } = HALL, L = z1 - z0, zm = (z0 + z1) / 2, W = 0xffffff;
  const gate: Hole = { x: 0, y: 0, w: 3.5, h: 4.3, kind: 'gate' };
  const front: Hole[] = [gate, { x: -2.76, y: 1.05, w: 1.0, h: 2.7, kind: 'arch' }, { x: 2.76, y: 1.05, w: 1.0, h: 2.7, kind: 'arch' }, { x: 0, y: 5.98, w: 1.1, h: 1.1, kind: 'round' }];
  b.within(frame(v3(HALL.x, 0, z1)), () => {
    gable(b, m, front, 1);
    front.slice(1, 3).forEach((o, i) => ironWindow(b, m, o, 11 + i * 7));
    // Torbogen: zwei Ringe, Prellsteine
    const r = gate.w / 2, spring = gate.h - r;
    if (b.far) farArch(b, m, r, spring, 0.42, 3);
    else {
      b.within(frame(v3(0, spring, 0)), () => brickArch(b, m, r, 0.26, 0.34, 31));
      b.within(frame(v3(0, spring, 0.02)), () => brickArch(b, m, r + 0.27, 0.17, 0.1, 47));
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < (b.far ? 1 : 4); i++) b.block(m.stone, s * (r + 0.13), b.far ? 0.8 : 0.24 + i * 0.4, -0.1, i % 2 ? 0.3 : 0.42, b.far ? 1.6 : 0.385, 0.42, shade(SANDSTONE, i + s * 3, 0.07), 'y', 0.05);
      b.within(frame(v3(s * (r + 0.02), 0, 0.3)), () => turn(b, m.paint, [[0.17, 0], [0.16, 0.42], [0.1, 0.56], [0.001, 0.6]], 12, col(IRON)));
    }
    // Firmenschild
    b.within(frame(v3(0, 5.32, 0.1)), () => {
      b.block(m.paint, 0, 0, -0.04, 3.36, 0.74, 0.08, col(CREAM), 'x', 0.03);
      signQuad(b, m, 3.24, 0.64, 0.012, [0, 1 - 208 / 512, 1, 1]);
      for (const s of [-1, 1]) for (const t of [-1, 1]) rivets(b, m.metal, v3(s * 1.64, t * 0.33, 0), v3(s * 1.64, t * 0.33, 0), v3(0, 0, 1), 1, col(BRASS), 0.03);
    });
    // Uhr
    b.within(frame(v3(0, 6.53, 0)), () => {
      const n = v3(0, 0, 1), seg = b.far ? 10 : 36, uc = 128 / 1024, vc = 1 - 384 / 512, R = 0.54;
      for (let k = 0; k < seg; k++) for (const a of [null, k, k + 1]) {
        const x = a === null ? 0 : Math.cos((a / seg) * TAU), y = a === null ? 0 : Math.sin((a / seg) * TAU);
        b.vertex(m.sign, v3(x * R, y * R, 0.02), n, uc + (x * 118) / 1024, vc + (y * 118) / 512, col(W));
      }
      b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => turn(b, m.metal, [[0.53, 0.02], [0.53, 0.07], [0.6, 0.09], [0.66, 0.05], [0.66, -0.02]], 36, col(BRASS)));
      for (const [ang, len, w] of [[(hour % 12) / 12, 0.27, 0.05], [hour % 1, 0.41, 0.036]]) {
        const d = v3(Math.sin(ang * TAU), Math.cos(ang * TAU), 0);
        b.beam(m.paint, d.clone().multiplyScalar(-0.08).setZ(0.05), d.clone().multiplyScalar(len).setZ(0.05), w, 0.012, col(BLACK), { up: n, bevel: 0, w1: 0.02 });
      }
      b.blob(m.metal, v3(0, 0, 0.055), 0.035, 0.035, 0.02, col(BRASS), 1, 1, 0, 8, 4);
    });
    // Torflügel, weit offen
    for (const s of [-1, 1]) b.within(frame(v3(s * (r + 0.03), 0.09, 0.05), s * -1.75), () => {
      // Flügel in eigenen Koordinaten: Die Bogenmitte liegt an der freien Kante, das Band am Drehpunkt
      const R = r - 0.04, [l, h] = s > 0 ? [0, R] : [-R, 0];
      b.within(frame(v3(-s * R, 0, 0)), () => {
        plankLeaf(b, m, l, h, R, spring - 0.1, b.far ? 2 : 9, -0.04, TEAL, 60 + s);
        for (const z of [-0.07, 0.04]) for (const y of [0.18, 1.35, 2.35]) b.block(m.wood, (l + h) / 2, y, z, R - 0.06, 0.2, 0.06, shade(TEAL, y * 9, 0.05).multiplyScalar(0.92), 'x', 0.06);
        if (b.far) return;
        for (const y of [0.18, 2.35]) for (const q of [1, -1]) {
          b.beam(m.paint, v3(s * R, y, q * 0.085), v3(s * 0.25, y, q * 0.085), 0.03, 0.09, col(IRON), { h1: 0.05, bevel: 0 });
          rivets(b, m.metal, v3(s * R * 0.94, y, q * 0.1), v3(s * 0.32, y, q * 0.1), v3(0, 0, q), 6, col(STEEL), 0.02);
        }
        for (const q of [0.045, -0.075]) b.beam(m.wood, v3(s * 0.12, 0.28, q), v3(s * (R - 0.12), 1.25, q), 0.05, 0.14, shade(TEAL, 7, 0.05).multiplyScalar(0.92), { bevel: 0.05 });
      });
    });
    // Wandlaternen
    for (const s of [-1, 1]) lantern(b, m, frame(v3(s * 1.98, 3.95, 0)));
  });

  // Rückwand
  b.within(frame(v3(HALL.x, 0, z0), Math.PI), () => {
    const hs: Hole[] = [{ x: 0, y: 1.2, w: 1.7, h: 3.7, kind: 'arch' }, { x: -2.3, y: 1.2, w: 1.1, h: 2.8, kind: 'arch' }, { x: 2.3, y: 1.2, w: 1.1, h: 2.8, kind: 'arch' }];
    gable(b, m, hs, 5);
    hs.forEach((o, i) => ironWindow(b, m, o, 70 + i * 9));
    cornice(b, m, -3.4, 3.4, 5.35, 90);
  });
  // Seitenwände
  for (const s of [-1, 1]) b.within(frame(v3(HALL.x + s * hw, 0, zm), (s * Math.PI) / 2), () => {
    const lx = (z: number) => -s * (z - zm);
    const hs: Hole[] = s < 0 ? [{ x: lx(-6.55), y: 1.2, w: 1.15, h: 2.8, kind: 'arch' }, { x: lx(0.98), y: 1.2, w: 0.8, h: 2.5, kind: 'arch' }] : [];
    wall(b, m, -L / 2, L / 2, 0, () => eave, hs, 7 + s, []);
    hs.forEach((o, i) => ironWindow(b, m, o, 100 + i * 9));
    for (const z of s < 0 ? [-7.6, -5.45, 1.52] : [-7.6, 1.52]) pilaster(b, m, lx(z), 4.4, 0.46, 0.13, 40 + z);
    cornice(b, m, -L / 2 + 0.05, L / 2 - 0.05, eave - 0.12, 120 + s);
  });

  // Dach mit verglastem Laternenaufsatz
  const sl = Math.hypot(1, HALL.pitch), over = 0.28, run = (hw + over) * sl, D = L - 0.76, rz = zm;
  for (const s of [-1, 1]) {
    const up = v3(-s, HALL.pitch, 0).normalize(), n = v3(s * HALL.pitch, 1, 0).normalize();
    b.within(roofFrame(v3(HALL.x + s * (hw + over), eave - over * HALL.pitch + 0.12, rz), up, n), () => {
      // Oberlichtband auf halber Höhe
      corrugated(b, m, D, run, 4, 200 + s * 50, ZINC, (x, y) => y > run * 0.25 && y < run * 0.5 && Math.abs(x) < D * 0.4);
      glazing(b, m, -D * 0.4 - 0.05, D * 0.4 + 0.05, run * 0.25 + 0.02, run * 0.5 + 0.02, 0.06, b.far ? 6 : 18, 2, 300 + s, 0x7f98a4);
    });
    gutter(b, m, v3(HALL.x + s * (hw + over + 0.04), eave - 0.03, z0 + 0.45), v3(HALL.x + s * (hw + over + 0.04), eave - 0.03, z1 - 0.2), s < 0 ? [v3(HALL.x + s * (hw + 0.32), eave - 0.05, z1 - 0.28)] : []);
  }
  const lw = 0.95, ly0 = RIDGE - lw * HALL.pitch, ly1 = RIDGE + 0.45, zA = z0 + 1.0, zB = z1 - 1.3;
  for (const s of [-1, 1]) {
    b.within(roofFrame(v3(HALL.x + s * lw, 0, (zA + zB) / 2), v3(0, 1, 0), v3(s, 0, 0)), () => {
      const h = (zB - zA) / 2;
      b.quad(m.paint, v3(-h, ly0, 0), v3(h, ly0, 0), v3(h, ly0 + 0.34, 0), v3(-h, ly0 + 0.34, 0), col(TEAL));
      glazing(b, m, -h, h, ly0 + 0.34, ly1, 0.01, b.far ? 5 : 14, 2, 400 + s);
    });
    const up = v3(-s, 0.55, 0).normalize(), n = v3(s * 0.55, 1, 0).normalize();
    b.within(roofFrame(v3(HALL.x + s * (lw + 0.22), ly1 - 0.05, (zA + zB) / 2), up, n), () => corrugated(b, m, zB - zA + 0.4, (lw + 0.22) * Math.hypot(1, 0.55), 1, 500 + s * 40));
    // Giebel der Laterne
    b.within(frame(v3(HALL.x, 0, s > 0 ? zB : zA), s > 0 ? 0 : Math.PI), () => {
      const top = (x: number) => ly1 - 0.03 + (lw - Math.abs(x)) * 0.55;
      for (let i = 0; i < 10; i++) {
        const a = lerp(-lw, lw, i / 10), c = lerp(-lw, lw, (i + 1) / 10) - 0.012;
        b.quad(m.wood, v3(a, ly0, 0), v3(c, ly0, 0), v3(c, top(c), 0), v3(a, top(a), 0), shade(CREAM, i, 0.05), 0.9);
      }
      b.block(m.wood, 0, ly1 - 0.3, 0.03, 0.7, 0.5, 0.05, col(TEAL), 'x', 0);
      if (!b.far) for (let k = 0; k < 6; k++) b.within(frame(v3(0, ly1 - 0.5 + k * 0.08, 0.07), 0, 0.6), () => b.block(m.wood, 0, 0, 0, 0.62, 0.015, 0.08, shade(TEAL, k, 0.06), 'x', 0));
    });
  }
  rod(b, m.metal, v3(HALL.x, ly1 + 0.62, zA - 0.2), v3(HALL.x, ly1 + 0.62, zB + 0.2), 0.08, col(ZINC[1]), 10);
  for (const [i, z] of [-5.4, -3, -0.7].entries()) b.within(frame(v3(HALL.x, ly1 + 0.6, z)), () => {
    // Lüfterhauben
    turn(b, m.metal, [[0.17, 0], [0.17, 0.32], [0.3, 0.32], [0.3, 0.36], [0.05, 0.56], [0.001, 0.56]], 16, col(ZINC[i % 2]));
    b.blob(m.metal, v3(0, 0.6, 0), 0.05, 0.05, 0.05, col(BRASS), 1, 1, 0, 8, 5);
  });
  // Firstbleche seitlich
  for (const e of [[z0 + 0.4, zA], [zB, z1 - 0.38]]) rod(b, m.metal, v3(HALL.x, RIDGE + 0.17, e[0]), v3(HALL.x, RIDGE + 0.17, e[1]), 0.08, col(ZINC[0]), 10);

  buildInterior(b, m);
}

function lantern(b: PartBin, m: LokMaterials, at: THREE.Matrix4) {
  const c = col(IRON);
  b.within(at, () => {
    b.beam(m.paint, v3(0, 0.3, 0), v3(0, 0.36, 0.44), 0.04, 0.04, c);
    b.beam(m.paint, v3(0, 0.02, 0), v3(0, 0.32, 0.3), 0.03, 0.03, c);
    lampHead(b, m, v3(0, 0.05, 0.44));
  });
}
function lampHead(b: PartBin, m: LokMaterials, at: V) {
  b.within(frame(at, Math.PI / 4), () => {
    b.lathe(m.pane, [[0.09, -0.15], [0.14, 0.12]], 4, () => col(0xf6e6b8));
    turn(b, m.paint, [[0.001, -0.19], [0.1, -0.18], [0.1, -0.15]], 4, col(IRON));
    turn(b, m.paint, [[0.18, 0.12], [0.18, 0.15], [0.05, 0.27], [0.05, 0.31], [0.001, 0.34]], 4, col(IRON));
    if (!b.far) for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; b.beam(m.paint, v3(Math.sin(a) * 0.095, -0.15, Math.cos(a) * 0.095), v3(Math.sin(a) * 0.145, 0.12, Math.cos(a) * 0.145), 0.018, 0.018, col(IRON), { bevel: 0, ends: false }); }
  });
}

/** Blick durchs Tor: helle Halle, Dachbinder, Laufkran und die nächste Lok im Rohbau. */
function buildInterior(b: PartBin, m: LokMaterials) {
  const X = HALL.hw - 0.3, z0 = HALL.z0 + 0.42, z1 = HALL.z1 - 0.34, white = col(0xf6eedc), dado = col(0x8fb5a4), H = HALL.eave;
  b.within(frame(v3(HALL.x, 0, 0)), () => {
    b.quad(m.stone, v3(-X, 0.05, z1), v3(X, 0.05, z1), v3(X, 0.05, z0), v3(-X, 0.05, z0), col(0xcabfa8), 1.4, [0, 0], [1, 0.9]);
    const side = (p: V, q: V) => {
      b.quad(m.stone, p.clone().setY(0), q.clone().setY(0), q.clone().setY(1.3), p.clone().setY(1.3), dado, 1.4);
      b.quad(m.stone, p.clone().setY(1.3), q.clone().setY(1.3), q.clone().setY(H), p.clone().setY(H), white, 1.4);
    };
    side(v3(-X, 0, z0), v3(X, 0, z0));
    side(v3(-X, 0, z1), v3(-X, 0, z0));
    side(v3(X, 0, z0), v3(X, 0, z1));
    for (const p of [v3(-X, H, z0), v3(X, H, z0), v3(0, RIDGE, z0)]) b.vertex(m.stone, p, v3(0, 0, 1), p.x, p.y, white);
    if (b.far) return;
    for (const [x, w, h] of [[0, 1.7, 3.7], [-2.3, 1.1, 2.8], [2.3, 1.1, 2.8]]) b.within(frame(v3(x, 1.2, z0 + 0.03)), () => {
      const r = w / 2, sp = h - r, n = v3(0, 0, 1), g = col(0xe6f6fa).multiplyScalar(1.5);
      b.quad(m.pane, v3(-r, 0, 0), v3(r, 0, 0), v3(r, sp, 0), v3(-r, sp, 0), g);
      for (let k = 0; k < 10; k++) for (const a of [null, k + 1, k]) b.vertex(m.pane, a === null ? v3(0, sp, 0) : v3(-Math.cos((a / 10) * Math.PI) * r, sp + Math.sin((a / 10) * Math.PI) * r, 0), n, 0, 0, g);
      for (let i = 0; i <= 4; i++) b.block(m.paint, lerp(-r, r, i / 4), sp / 2 + 0.2, 0.02, 0.05, sp + 0.4, 0.04, col(IRON), 'y', 0);
      for (let j = 0; j < 7; j++) b.block(m.paint, 0, (j / 7) * h, 0.02, w, 0.05, 0.04, col(IRON), 'x', 0);
    });
    // Binder und Laufkran
    for (const z of [0.4, -1.9, -4.2, -6.4]) {
      const c = col(0x6f8f94);
      b.beam(m.paint, v3(-X, H - 0.05, z), v3(X, H - 0.05, z), 0.1, 0.14, c, { bevel: 0 });
      for (const s of [-1, 1]) {
        b.beam(m.paint, v3(s * X, H - 0.05, z), v3(0, RIDGE - 0.25, z), 0.1, 0.12, c, { bevel: 0 });
        b.beam(m.paint, v3(s * 1.7, H, z), v3(s * 1.7, H + 1.2, z), 0.07, 0.07, c, { bevel: 0 });
        b.beam(m.paint, v3(0, H, z), v3(s * 1.7, H + 1.2, z), 0.06, 0.06, c, { bevel: 0 });
      }
      b.beam(m.paint, v3(0, H, z), v3(0, RIDGE - 0.25, z), 0.07, 0.07, c, { bevel: 0 });
    }
    for (const s of [-1, 1]) b.beam(m.paint, v3(s * (X - 0.15), 4.35, z0), v3(s * (X - 0.15), 4.35, z1), 0.16, 0.22, col(YELLOW), { bevel: 0 });
    b.beam(m.paint, v3(-X + 0.1, 4.55, -3.4), v3(X - 0.1, 4.55, -3.4), 0.3, 0.3, col(YELLOW), { bevel: 0 });
    rod(b, m.metal, v3(0.2, 4.4, -3.4), v3(0.2, 3.2, -3.4), 0.03, col(STEEL), 6);
    // Lok im Rohbau
    b.within(frame(v3(0, RAIL_Y, -3.95)), () => {
      chassis(b, m, false);
      b.within(frame(v3(0, 1.98, 0), 0, Math.PI / 2), () => {
        turn(b, m.metal, [[0.001, -1.2], [0.57, -1.2], [0.57, 1.9], [0.001, 1.9]], 28, col(0xd88f6a));
        for (const z of [-1.1, -0.2, 0.7, 1.75]) hoop(b, m.metal, 0.57, z, 0.09, 0.012, col(0xc07a58), 28);
      });
    });
    // Werkbank links, Radsatz rechts
    b.block(m.wood, -2.9, 0.86, -0.6, 0.8, 0.1, 2.6, shade(OAK_LIGHT, 2), 'z', 0.05);
    for (const z of [-1.7, 0.5]) for (const x of [-3.2, -2.6]) b.block(m.wood, x, 0.43, z, 0.12, 0.8, 0.12, shade(OAK, z), 'y', 0.05);
    wheelset(b, m, v3(2.6, 0.05 + 0.6, -0.7), 0.6, 0);
  });
}

// ── Lokomotive ──────────────────────────────────────

/** Speichenrad mit Stahlreifen; Achse = Z, Spurkranz innen (−Z). `crank` = Winkel des Kurbelzapfens. */
function railWheel(b: PartBin, m: LokMaterials, R: number, spokes: number, color: number, crank?: number) {
  const seg = R > 0.5 ? 40 : 26, red = col(color);
  if (b.far) {
    // Fern: Reifen, rote Scheibe mit angedeuteten Speichen
    b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => turn(b, m.metal, [[R, -0.06], [R, 0.06], [R - 0.08, 0.06]], seg, col(STEEL)));
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI; b.beam(m.paint, v3(-Math.cos(a) * (R - 0.06), -Math.sin(a) * (R - 0.06), 0), v3(Math.cos(a) * (R - 0.06), Math.sin(a) * (R - 0.06), 0), 0.09, 0.05, red, { up: v3(0, 0, 1) }); }
    return;
  }
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => {
    turn(b, m.metal, [[R - 0.07, -0.06], [R + 0.03, -0.06], [R + 0.03, -0.035], [R, -0.02], [R, 0.06], [R - 0.07, 0.06], [R - 0.07, -0.06]], seg, col(STEEL));
    turn(b, m.paint, [[R - 0.14, -0.045], [R - 0.07, -0.045], [R - 0.07, 0.045], [R - 0.14, 0.045], [R - 0.14, -0.045]], seg, red);
    turn(b, m.paint, [[R * 0.2, -0.07], [R * 0.2, 0.08], [R * 0.13, 0.1]], 16, red);
    turn(b, m.metal, [[R * 0.13, 0.1], [R * 0.11, 0.12], [0.001, 0.12]], 14, col(STEEL));
  });
  for (let k = 0; k < spokes; k++) {
    const a = (k / spokes) * TAU, d = v3(Math.cos(a), Math.sin(a), 0);
    b.beam(m.paint, d.clone().multiplyScalar(R * 0.17), d.clone().multiplyScalar(R - 0.12), 0.062, 0.05, red, { up: v3(0, 0, 1), w1: 0.045, bevel: 0.2, ends: false });
  }
  if (crank === undefined) return;
  // Gegengewicht als Kreisabschnitt, Kurbelzapfen
  const n = 9, half = 0.62, r0 = R - 0.13, at = (i: number, z: number) => { const a = crank + Math.PI + lerp(-half, half, i / n); return v3(Math.cos(a) * r0, Math.sin(a) * r0, z); };
  const mid = at(0, 0.05).lerp(at(n, 0.05), 0.5);
  for (let i = 0; i < n; i++) for (const p of [mid, at(i, 0.05), at(i + 1, 0.05)]) b.vertex(m.paint, p, v3(0, 0, 1), p.x, p.y, red);
  b.quad(m.paint, at(n, 0.05), at(0, 0.05), at(0, -0.03), at(n, -0.03), red);
  const c = v3(Math.cos(crank), Math.sin(crank), 0);
  b.beam(m.paint, c.clone().multiplyScalar(R * 0.1), c.clone().multiplyScalar(R * 0.5), 0.17, 0.12, red, { up: v3(0, 0, 1), w1: 0.13, bevel: 0.2 });
}

/** Radsatz mit Achse entlang X; `at` = Achsmitte. */
function wheelset(b: PartBin, m: LokMaterials, at: V, R: number, crank: number, ry = 0) {
  b.within(frame(at, ry), () => {
    rod(b, m.metal, v3(-0.75, 0, 0), v3(0.75, 0, 0), 0.075, col(STEEL), 12);
    for (const s of [-1, 1]) b.within(frame(v3(s * 0.64, 0, 0), (s * Math.PI) / 2), () => railWheel(b, m, R, 12, LOCO_RED, crank));
  });
}

const DRIVERS = [-0.45, -2.1];
const BOGIE = [1.45, 2.4];
const CRANK = -0.6;

/** Rahmen, Räder, Zylinder und Gestänge; Ursprung = Gleismitte auf Schienenoberkante, vorn = +Z. */
function chassis(b: PartBin, m: LokMaterials, complete: boolean) {
  const red = col(LOCO_RED), R = 0.72, r = 0.37;
  for (const s of [-1, 1]) {
    b.beam(m.paint, v3(s * 0.5, 0.92, -3.55), v3(s * 0.5, 0.92, 3.05), 0.07, 0.42, red, { bevel: 0 });
    for (const [i, z] of [...DRIVERS, ...BOGIE].entries()) {
      const big = i < 2;
      // Kurbelwinkel im Radsystem: auf beiden Seiten zeigt der Zapfen in dieselbe Richtung (Weltachse Z)
      const ang = s > 0 ? Math.PI - CRANK : CRANK;
      b.within(frame(v3(s * 0.64, big ? R : r, z), (s * Math.PI) / 2), () => railWheel(b, m, big ? R : r, big ? 15 : 9, LOCO_RED, big ? ang : undefined));
    }
  }
  for (const z of DRIVERS) rod(b, m.metal, v3(-0.7, R, z), v3(0.7, R, z), 0.08, col(STEEL), 10);
  for (const z of BOGIE) rod(b, m.metal, v3(-0.7, r, z), v3(0.7, r, z), 0.055, col(STEEL), 10);
  if (!complete) return;
  for (const s of [-1, 1]) {
    // Drehgestellrahmen
    b.beam(m.paint, v3(s * 0.79, r + 0.06, 1.2), v3(s * 0.79, r + 0.06, 2.65), 0.05, 0.16, red, { bevel: 0.05 });
    for (const z of BOGIE) b.block(m.paint, s * 0.81, r, z, 0.09, 0.22, 0.24, col(BLACK), 'y', 0.12);
    // Zylinder
    b.within(frame(v3(s * 0.95, 0.84, 1.5), 0, Math.PI / 2), () => {
      turn(b, m.paint, [[0.001, 0], [0.26, 0], [0.26, 0.84], [0.001, 0.84]], 26, col(LOCO_GREEN));
      for (const y of [0.03, 0.81]) hoop(b, m.metal, 0.26, y, 0.06, 0.02, col(BRASS), 26);
      turn(b, m.metal, [[0.22, 0.84], [0.2, 0.88], [0.08, 0.9], [0.06, 0.95], [0.001, 0.96]], 20, col(STEEL));
      if (!b.far) for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; rivets(b, m.metal, v3(Math.sin(a) * 0.17, 0.885, Math.cos(a) * 0.17), v3(Math.sin(a) * 0.17, 0.885, Math.cos(a) * 0.17), v3(0, 1, 0), 1, col(0x8a9094), 0.022); }
    });
    b.block(m.paint, s * 0.93, 1.2, 1.92, 0.38, 0.22, 0.8, col(LOCO_GREEN), 'z', 0.1);
    // Kreuzkopf, Treib- und Kuppelstange
    const x = s * 0.93, pin = (z: number) => v3(x, R + Math.sin(CRANK) * 0.34, z + -Math.cos(CRANK) * 0.34);
    const cross = v3(x, 0.84, 0.95);
    rod(b, m.metal, v3(x, 0.84, 1.52), cross, 0.035, col(STEEL), 8);
    for (const y of [0.72, 0.96]) b.beam(m.metal, v3(x, y, 1.5), v3(x, y, 0.42), 0.09, 0.035, col(STEEL), { bevel: 0 });
    b.block(m.metal, x, 0.84, 0.93, 0.13, 0.2, 0.26, col(0xa8afb3), 'z', 0.1);
    b.beam(m.metal, cross, pin(DRIVERS[0]), 0.05, 0.1, col(0xdfe4e6), { bevel: 0.08 });
    b.beam(m.metal, pin(DRIVERS[0]).add(v3(-s * 0.07, 0, 0)), pin(DRIVERS[1]).add(v3(-s * 0.07, 0, 0)), 0.05, 0.1, col(0xdfe4e6), { bevel: 0.08 });
    for (const z of DRIVERS) rod(b, m.metal, pin(z).add(v3(-s * 0.16, 0, 0)), pin(z).add(v3(s * 0.05, 0, 0)), 0.075, col(BRASS), 12);
  }
}

function buildLoco(b: PartBin, m: LokMaterials) {
  const green = col(LOCO_GREEN), brass = col(BRASS), black = col(BLACK), red = col(LOCO_RED), cream = col(CREAM);
  const fine = b.far ? 24 : 40, zAxis = (y: number, z = 0) => frame(v3(0, y, z), 0, Math.PI / 2);
  chassis(b, m, true);
  // Pufferbohlen
  for (const e of [-1, 1]) {
    const z = e > 0 ? 3.1 : -3.72;
    b.block(m.paint, 0, 0.98, z, 2.0, 0.44, 0.12, red, 'x', 0.03);
    b.within(frame(v3(0, 0.98, z + e * 0.065), e > 0 ? 0 : Math.PI), () => {
      for (const y of [-0.19, 0.19]) b.block(m.paint, 0, y, 0, 1.94, 0.025, 0.008, cream, 'x', 0);
      for (const x of [-0.96, 0.96]) b.block(m.paint, x, 0, 0, 0.025, 0.38, 0.008, cream, 'y', 0);
      for (const x of [-0.68, 0.68]) b.within(frame(v3(x, 0.02, 0), 0, Math.PI / 2), () => {
        turn(b, m.paint, [[0.15, 0], [0.15, 0.04], [0.1, 0.06], [0.1, 0.26]], 18, black);
        turn(b, m.metal, [[0.06, 0.26], [0.06, 0.4], [0.18, 0.41], [0.18, 0.44], [0.12, 0.465], [0.001, 0.475]], 22, col(STEEL));
      });
      // Kupplung
      b.block(m.metal, 0, 0, 0.09, 0.07, 0.12, 0.18, col(STEEL), 'z', 0.1);
      if (!b.far) for (let k = 0; k < 3; k++) b.within(frame(v3(0, -0.1 - k * 0.13, 0.15), k % 2 ? Math.PI / 2 : 0), () => chainLink(b, m, 0.085, 0.018, col(0xa6adb1)));
    });
  }
  if (!b.far) for (const s of [-1, 1]) pipe(b, m.paint, [v3(s * 0.33, 0.95, 3.15), v3(s * 0.33, 1.08, 3.3), v3(s * 0.33, 0.6, 3.34)], 0.032, black);
  // Umlaufblech mit Messingkante und Radkästen
  for (const s of [-1, 1]) {
    b.beam(m.paint, v3(s * 0.78, 1.34, -3.7), v3(s * 0.78, 1.34, 3.1), 0.46, 0.05, black, { bevel: 0 });
    b.beam(m.metal, v3(s * 1.02, 1.33, -3.7), v3(s * 1.02, 1.33, 3.1), 0.025, 0.08, brass, { bevel: 0 });
    for (const z of DRIVERS) {
      const N = b.far ? 6 : 14, R = 0.82, a0 = 0.86;
      const at = (i: number, x: number) => { const a = lerp(-a0, a0, i / N); return v3(x, 0.72 + Math.cos(a) * R, z + Math.sin(a) * R); };
      for (let i = 0; i < N; i++) {
        const o = s * 0.92, k = s * 0.55, [p, q] = s > 0 ? [i, i + 1] : [i + 1, i];
        b.quad(m.paint, at(p, o), at(q, o), at(q, k), at(p, k), green);
        b.beam(m.metal, at(i, o), at(i + 1, o), 0.03, 0.035, brass, { up: at(i + 0.5, 0).sub(v3(0, 0.72, z)).normalize(), bevel: 0, ends: false });
        const y = 1.36, f = (j: number) => at(j, o), g = (j: number) => at(j, o).setY(y), n = v3(s, 0, 0);
        const quad = s > 0 ? [g(i + 1), g(i), f(i), g(i + 1), f(i), f(i + 1)] : [g(i), g(i + 1), f(i + 1), g(i), f(i + 1), f(i)];
        for (const v of quad) b.vertex(m.paint, v, n, v.z, v.y, green);
      }
    }
    // Aufstiege
    for (const z of [2.86, -2.75]) for (const y of [0.55, 0.95]) b.block(m.paint, s * 0.93, y, z, 0.26, 0.035, 0.3, black, 'x', 0);
    for (const z of [2.72, 3.0, -2.89, -2.61]) b.block(m.paint, s * 1.0, 0.94, z, 0.03, 0.8, 0.03, black, 'y', 0);
  }
  // Kessel: Langkessel, Bänder, Rauchkammer
  const by = 2.0;
  b.within(zAxis(by), () => {
    b.lathe(m.paint, [[0.6, -1.3], [0.6, 1.62]], fine, () => green);
    for (const z of [-0.78, -0.05, 0.68, 1.5]) hoop(b, m.metal, 0.6, z, 0.055, 0.012, brass, fine);
    turn(b, m.paint, [[0.63, 1.58], [0.65, 1.6], [0.65, 2.5], [0.62, 2.54]], fine, black);
    turn(b, m.paint, [[0.62, 2.54], [0.5, 2.55]], fine, black);
    b.lathe(m.paint, [[0.5, 2.55], [0.49, 2.6], [0.38, 2.66], [0.2, 2.7], [0.001, 2.71]], fine, () => black);
    hoop(b, m.metal, 0.485, 2.585, 0.03, 0.025, col(STEEL), fine);
    if (!b.far) for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU, p = v3(Math.sin(a) * 0.575, 2.547, Math.cos(a) * 0.575); rivets(b, m.paint, p, p, v3(0, 1, 0), 1, black, 0.018); }
  });
  // Rauchkammertür: Bänder und Handrad
  for (const y of [-0.22, 0.22]) b.beam(m.metal, v3(-0.47, by + y, 2.72), v3(0.3, by + y, 2.72), 0.07, 0.055, col(STEEL), { bevel: 0 });
  b.within(zAxis(by, 2.7), () => {
    turn(b, m.metal, [[0.03, 0], [0.03, 0.14], [0.001, 0.14]], 10, col(STEEL));
    hoop(b, m.metal, 0.1, 0.1, 0.024, 0.024, brass, 18);
    if (!b.far) for (let k = 0; k < 2; k++) rod(b, m.metal, k ? v3(-0.11, 0.1, 0) : v3(0, 0.1, -0.11), k ? v3(0.11, 0.1, 0) : v3(0, 0.1, 0.11), 0.012, brass, 6);
  });
  // Rauchkammersattel
  b.block(m.paint, 0, 1.22, 2.05, 0.9, 0.5, 0.86, black, 'z', 0.06);
  // Stehkessel
  b.within(zAxis(by, -1.95), () => turn(b, m.paint, [[0.66, 0], [0.68, 0.02], [0.68, 0.7], [0.6, 0.74]], fine, green));
  b.block(m.paint, 0, 1.6, -1.6, 1.24, 0.7, 0.72, green, 'z', 0.05);
  b.within(zAxis(by, -1.95), () => hoop(b, m.metal, 0.68, 0.66, 0.05, 0.012, brass, fine));
  // Schornstein mit Kupferkrone
  b.within(frame(v3(0, by + 0.58, 2.05)), () => {
    b.lathe(m.paint, [[0.34, 0], [0.25, 0.06], [0.2, 0.14], [0.19, 0.26], [0.2, 0.66]], 28, () => black);
    b.lathe(m.metal, [[0.2, 0.64], [0.23, 0.7], [0.3, 0.8], [0.31, 0.86], [0.27, 0.9], [0.2, 0.9]], 28, () => col(COPPER));
    turn(b, m.paint, [[0.2, 0.9], [0.17, 0.6], [0.001, 0.6]], 20, col(0x15171a));
  });
  // Dampfdom, Sanddom, Sicherheitsventile, Pfeife
  b.within(frame(v3(0, by + 0.56, 0.32)), () => {
    b.lathe(m.metal, [[0.38, 0], [0.31, 0.06], [0.28, 0.14], [0.28, 0.38], [0.26, 0.48], [0.18, 0.56], [0.07, 0.6], [0.001, 0.605]], 30, () => brass);
    hoop(b, m.metal, 0.28, 0.16, 0.03, 0.012, col(COPPER), 30);
  });
  b.within(frame(v3(0, by + 0.56, 1.12)), () => b.lathe(m.paint, [[0.29, 0], [0.23, 0.06], [0.21, 0.13], [0.21, 0.26], [0.18, 0.34], [0.09, 0.38], [0.001, 0.385]], 26, () => green));
  for (const s of [-1, 1]) b.within(frame(v3(s * 0.13, by + 0.64, -1.5)), () => turn(b, m.metal, [[0.07, 0], [0.07, 0.08], [0.045, 0.1], [0.045, 0.3], [0.075, 0.33], [0.075, 0.37], [0.001, 0.39]], 14, brass));
  if (!b.far) b.within(frame(v3(0.36, by + 0.55, -1.72)), () => turn(b, m.metal, [[0.025, 0], [0.025, 0.2], [0.05, 0.22], [0.05, 0.36], [0.001, 0.42]], 12, brass));
  // Handstangen, Speiseleitung
  for (const s of [-1, 1]) {
    rod(b, m.metal, v3(s * 0.7, by + 0.26, -1.9), v3(s * 0.7, by + 0.26, 2.4), 0.022, brass, 8);
    if (!b.far) {
      for (const z of [-1.2, -0.1, 1, 2.2]) rod(b, m.metal, v3(s * 0.56, by + 0.22, z), v3(s * 0.71, by + 0.26, z), 0.018, brass, 6);
      pipe(b, m.metal, [v3(s * 0.55, by + 0.02, 1.0), v3(s * 0.68, by - 0.06, 1.0), v3(s * 0.72, 1.55, 0.9), v3(s * 0.72, 1.42, 0.4), v3(s * 0.72, 1.42, -1.9)], 0.03, col(COPPER));
    }
  }
  // Führerhaus
  const cz0 = -3.05, cz1 = -1.95, cw = 0.98, y0 = 1.36, ys = 2.28, yt = 3.12;
  for (const s of [-1, 1]) {
    const x = s * cw;
    b.block(m.paint, x, (y0 + ys) / 2, (cz0 + cz1) / 2, 0.05, ys - y0, cz1 - cz0, green, 'y', 0);
    // Zierlinien und Fabrikschild
    b.within(frame(v3(s * (cw + 0.03), (y0 + ys) / 2, (cz0 + cz1) / 2), (s * Math.PI) / 2), () => {
      const w = (cz1 - cz0) / 2 - 0.09, h = (ys - y0) / 2 - 0.09, line = col(0xf3d27a);
      for (const q of [-1, 1]) { b.block(m.paint, 0, q * h, 0, 2 * w, 0.022, 0.008, line, 'x', 0); b.block(m.paint, q * w, 0, 0, 0.022, 2 * h, 0.008, line, 'y', 0); }
      signQuad(b, m, 0.56, 0.28, 0.012, [300 / 1024, 1 - 384 / 512, 556 / 1024, 0.5]);
    });
    for (const z of [cz0 + 0.04, cz1 - 0.04]) b.block(m.paint, x, (ys + yt) / 2, z, 0.05, yt - ys, 0.09, green, 'y', 0);
    b.block(m.paint, x, yt - 0.06, (cz0 + cz1) / 2, 0.05, 0.14, cz1 - cz0, green, 'z', 0);
    b.beam(m.metal, v3(x, ys + 0.015, cz0), v3(x, ys + 0.015, cz1), 0.08, 0.035, brass, { bevel: 0.1 });
    rod(b, m.metal, v3(s * 1.03, 1.45, cz0 - 0.02), v3(s * 1.03, 2.5, cz0 - 0.02), 0.018, brass, 6);
  }
  // Stirnwand mit runden Fenstern (Kessel davor), Rückwand halbhoch
  for (const s of [-1, 1]) {
    b.block(m.paint, s * 0.82, (y0 + yt) / 2, cz1, 0.32, yt - y0, 0.05, green, 'y', 0);
    b.within(zAxis(2.78, cz1 + 0.03), () => b.within(frame(v3(s * 0.55, 0, 0)), () => { b.lathe(m.pane, [[0.17, 0.02], [0.001, 0.021]], 20, () => col(0x9fcddc)); hoop(b, m.metal, 0.17, 0.01, 0.05, 0.03, brass, 22); }));
  }
  b.block(m.paint, 0, 2.86, cz1 - 0.01, 1.9, 0.52, 0.04, green, 'x', 0);
  b.block(m.paint, 0, 1.4, (cz0 + cz1) / 2, 1.9, 0.06, cz1 - cz0, col(OAK), 'x', 0);
  // Dach: flache Tonne, cremefarben
  const N = b.far ? 6 : 14, roof = (i: number, z: number, lift = 0) => { const a = lerp(-1, 1, i / N); return v3(a * (cw + 0.12), yt + 0.26 * (1 - a * a) + lift, z); };
  for (let i = 0; i < N; i++) {
    b.quad(m.paint, roof(i, cz1 + 0.22, 0.05), roof(i + 1, cz1 + 0.22, 0.05), roof(i + 1, cz0 - 0.3, 0.05), roof(i, cz0 - 0.3, 0.05), cream);
    b.quad(m.paint, roof(i + 1, cz1 + 0.22), roof(i, cz1 + 0.22), roof(i, cz0 - 0.3), roof(i + 1, cz0 - 0.3), col(0xb9b09c));
    b.quad(m.paint, roof(i, cz1 + 0.22), roof(i + 1, cz1 + 0.22), roof(i + 1, cz1 + 0.22, 0.05), roof(i, cz1 + 0.22, 0.05), red);
    b.quad(m.paint, roof(i + 1, cz0 - 0.3), roof(i, cz0 - 0.3), roof(i, cz0 - 0.3, 0.05), roof(i + 1, cz0 - 0.3, 0.05), red);
  }
  for (const s of [-1, 1]) b.beam(m.paint, v3(s * (cw + 0.12), yt + 0.02, cz0 - 0.3), v3(s * (cw + 0.12), yt + 0.02, cz1 + 0.22), 0.04, 0.08, red, { bevel: 0 });
  // Kohlenkasten
  b.block(m.paint, 0, 1.86, -3.4, 1.96, 1.0, 0.62, green, 'y', 0.03);
  b.beam(m.metal, v3(-0.99, 2.37, -3.72), v3(0.99, 2.37, -3.72), 0.05, 0.05, brass, { bevel: 0.1 });
  if (!b.far) for (let i = 0; i < 26; i++) b.blob(m.stone, v3((hash01(i) - 0.5) * 1.7, 2.38 + hash01(i + 9) * 0.1, -3.4 + (hash01(i + 5) - 0.5) * 0.44), 0.12, 0.1, 0.11, shade(0x4b4e55, i, 0.2), i, 0.9, 0.25, 6, 4);
  // Laternen
  for (const [x, y, z] of [[-0.74, 1.36, 2.9], [0.74, 1.36, 2.9], [0, by + 0.62, 2.6]]) headlamp(b, m, v3(x, y, z));
}

function headlamp(b: PartBin, m: LokMaterials, at: V) {
  b.within(frame(at), () => {
    b.block(m.paint, 0, 0.04, -0.02, 0.1, 0.08, 0.12, col(BLACK), 'y', 0);
    b.block(m.metal, 0, 0.2, -0.02, 0.2, 0.26, 0.18, col(BRASS), 'y', 0.12);
    b.within(frame(v3(0, 0.2, 0.07), 0, Math.PI / 2), () => { hoop(b, m.metal, 0.085, 0.015, 0.06, 0.022, col(BRASS), 18); b.lathe(m.pane, [[0.085, 0.02], [0.05, 0.035], [0.001, 0.04]], 16, () => col(0xfff2c8)); });
    turn(b, m.metal, [[0.05, 0.32], [0.05, 0.37], [0.07, 0.38], [0.001, 0.42]], 10, col(BRASS));
  });
}

function chainLink(b: PartBin, m: LokMaterials, h: number, r: number, c: C) {
  const n = 8, at = (k: number) => v3(Math.sin((k / n) * TAU) * h * 0.55, Math.cos((k / n) * TAU) * h, 0);
  for (let k = 0; k < n; k++) b.beam(m.metal, at(k), at(k + 1), r * 2, r * 2, c, { up: v3(0, 0, 1), bevel: 0.2, ends: false });
}
function chain(b: PartBin, m: LokMaterials, p: V, q: V, r: number, c: C) {
  const L = p.distanceTo(q), n = Math.max(1, Math.round(L / 0.115));
  if (b.far) { b.beam(m.metal, p, q, 0.045, 0.045, c, { bevel: 0, ends: false }); return; }
  b.within(along(p, q.clone().sub(p)), () => { for (let i = 0; i < n; i++) b.within(frame(v3(0, ((i + 0.5) / n) * L, 0), i % 2 ? Math.PI / 2 : 0), () => chainLink(b, m, 0.078, r, c)); });
}

// ── Kesselschmiede mit Sheddach ─────────────────────
const SHED = { x0: 3.4, x1: 7.4, z0: -5.6, z1: 1.0, low: 3.1, high: 4.65, teeth: 3, rake: 0.3 };

function buildShed(b: PartBin, m: LokMaterials) {
  const { x0, x1, z0, z1, low, high, teeth, rake } = SHED, P = (z1 - z0) / teeth, cx = (x0 + x1) / 2, hw = (x1 - x0) / 2, zm = (z0 + z1) / 2, L = z1 - z0;
  const front: Hole[] = [{ x: -0.95, y: 0.06, w: 1.25, h: 2.4, kind: 'door' }, { x: 0.85, y: 0.95, w: 1.0, h: 1.65, kind: 'arch' }];
  b.within(frame(v3(cx, 0, z1)), () => {
    wall(b, m, -hw, hw, 0, () => low, front, 21);
    woodDoor(b, m, front[0], 210, TEAL);
    ironWindow(b, m, front[1], 220);
    pilaster(b, m, hw - 0.2, low - 0.32, 0.42, 0.12, 230);
    cornice(b, m, -hw, hw, low - 0.04, 240);
  });
  b.within(frame(v3(cx, 0, z0), Math.PI), () => {
    wall(b, m, -hw, hw, 0, () => low, [{ x: -0.5, y: 0.95, w: 1.1, h: 1.7, kind: 'arch' }], 22);
    ironWindow(b, m, { x: -0.5, y: 0.95, w: 1.1, h: 1.7, kind: 'arch' }, 250);
    cornice(b, m, -hw, hw, low - 0.04, 260);
  });
  // Außenwand mit Sägezahnkante
  const saw = (x: number) => {
    const t = clamp(x + L / 2, 0, L - 1e-6) % P;
    return t < rake ? lerp(low, high, t / rake) : lerp(high, low, (t - rake) / (P - rake));
  };
  const edges = range(0, teeth, teeth).flatMap((i) => [-L / 2 + i * P - 1e-4, -L / 2 + i * P + 1e-4, -L / 2 + i * P + rake]);
  for (const [x, ry] of [[x1, Math.PI / 2]] as const) b.within(frame(v3(x, 0, zm), ry), () => {
    const hs: Hole[] = range(0, teeth - 1, teeth - 1).map((i) => ({ x: -L / 2 + (i + 0.5) * P, y: 0.95, w: 1.15, h: 1.75, kind: 'arch' }));
    wall(b, m, -L / 2, L / 2, 0, saw, hs, 23, edges);
    hs.forEach((o, i) => ironWindow(b, m, o, 270 + i * 5));
    for (let i = 0; i <= teeth; i++) pilaster(b, m, clamp(-L / 2 + i * P, -L / 2 + 0.2, L / 2 - 0.2), low - 0.32, 0.4, 0.12, 290 + i);
    b.block(m.stone, 0, low - 0.04, 0.04, L, 0.1, 0.12, col(BAND), 'x', 0);
    for (let i = 0; i < teeth; i++) {
      const s = -L / 2 + i * P;
      b.beam(m.stone, v3(s, low + 0.05, -0.05), v3(s + rake, high + 0.07, -0.05), 0.28, 0.09, shade(SANDSTONE, i), { up: v3(-1, 0, 0), bevel: 0.08 });
      b.beam(m.stone, v3(s + rake - 0.05, high + 0.07, -0.05), v3(s + P, low + 0.06, -0.05), 0.28, 0.09, shade(SANDSTONE, i + 5), { bevel: 0.08 });
    }
  });
  for (let i = 0; i < teeth; i++) {
    const zf = z1 - i * P, w = x1 - x0 - 0.2;
    // Glasfront
    const gu = v3(0, high - low, -rake).normalize(), gn = v3(0, rake, high - low).normalize();
    b.within(roofFrame(v3(cx - 0.1, low, zf - 0.02), gu, gn), () => glazing(b, m, -w / 2, w / 2, 0.06, Math.hypot(high - low, rake), 0, b.far ? 4 : 8, 3, 310 + i * 7));
    b.beam(m.paint, v3(x0, high + 0.05, zf - rake), v3(x1 - 0.15, high + 0.05, zf - rake), 0.2, 0.12, col(TEAL), { bevel: 0 });
    // Blechrücken
    const up = v3(0, high - low, P - rake).normalize(), n = v3(0, P - rake, -(high - low)).normalize();
    b.within(roofFrame(v3(cx - 0.05, low + 0.02, zf - P), up, n), () => corrugated(b, m, w, Math.hypot(high - low, P - rake), 2, 330 + i * 60));
  }
}

function buildChimney(b: PartBin, m: LokMaterials) {
  const H0 = 3.3, H1 = 13.6, R = (y: number) => lerp(0.72, 0.5, smoothstep(y, H0 - 1, H1) * 0.5 + clamp((y - H0) / (H1 - H0), 0, 1) * 0.5), white = col(0xffffff);
  b.within(frame(v3(4.42, 0, -6.72)), () => {
    for (let k = 0; k < 4; k++) b.within(frame(v3(0, 0, 0), (k * Math.PI) / 2).multiply(frame(v3(0, 0, 0.88))), () => {
      wall(b, m, -0.88, 0.88, 0, () => H0 - 0.15, [], 30 + k);
      b.block(m.stone, 0, 0.24, 0.03, 1.94, 0.5, 0.12, shade(SANDSTONE, k), 'x', 0.06);
      // Spiegel im Sockel
      if (!b.far) for (const [x, y, w, h] of [[0, 2.62, 1.2, 0.1], [0, 0.85, 1.2, 0.1], [-0.6, 1.73, 0.1, 1.86], [0.6, 1.73, 0.1, 1.86]]) b.block(m.stone, x, y, 0.02, w, h, 0.07, col(BAND), w > h ? 'x' : 'y', 0);
    });
    b.block(m.stone, 0, H0 - 0.09, 0, 2.0, 0.16, 2.0, shade(SANDSTONE, 3), 'y', 0.03);
    turn(b, m.stone, [[0.98, H0 - 0.02], [0.98, H0 + 0.1], [0.74, H0 + 0.36]], 32, shade(SANDSTONE, 6));
    const seg = b.far ? 12 : 32;
    b.grid(m.brick, range(0, TAU, seg), range(H0, H1, b.far ? 5 : 16), (a, y) => ({
      p: v3(Math.sin(a) * R(y), y, Math.cos(a) * R(y)), uv: [(a / TAU) * 2, y / BRICK_TILE], c: white, s: (0.94 + 0.16 * soft(Math.sin(a) * 3 + 9, y * 0.7, 77)) * (1 - 0.3 * smoothstep(y, H1 - 1.6, H1)),
    }), { closed: true });
    // Helle Ziegelbänder und Eisenreifen
    for (const y of [4.6, 7.4, 10.2]) {
      b.lathe(m.stone, [[R(y) + 0.004, y], [R(y) + 0.018, y + 0.005], [R(y + 0.3) + 0.018, y + 0.3], [R(y + 0.3) + 0.004, y + 0.305]], 32, () => col(BAND));
      hoop(b, m.paint, R(y + 1.4), y + 1.4, 0.1, 0.02, col(IRON), 32);
    }
    // Krone
    const ring = (y: number, h: number, r: number, c: C) => turn(b, m.stone, [[r - 0.12, y], [r, y], [r, y + h], [r - 0.12, y + h]], 32, c);
    ring(H1 - 0.62, 0.12, 0.6, col(BAND));
    if (!b.far) for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; b.within(frame(v3(Math.sin(a) * 0.57, H1 - 0.36, Math.cos(a) * 0.57), a), () => b.block(m.stone, 0, 0, 0, 0.09, 0.4, 0.13, pick(BRICK_TONES, i + 600), 'y', 0)); }
    ring(H1 - 0.16, 0.16, 0.7, shade(BRICK_TONES[0], 3));
    ring(H1, 0.12, 0.76, shade(SANDSTONE, 5));
    turn(b, m.stone, [[0.68, H1 + 0.12], [0.6, H1 + 0.3], [0.42, H1 + 0.3], [0.4, H1 - 0.6], [0.001, H1 - 0.6]], 24, shade(0xb0664a, 5));
    if (b.far) return;
    // Steigleiter und Blitzableiter
    for (let y = 1.0; y < H1 - 0.4; y += 0.34) {
      const z = y < H0 ? 0.88 : R(y);
      b.within(frame(v3(0, y, z), 0), () => { rod(b, m.paint, v3(-0.16, 0, 0.1), v3(0.16, 0, 0.1), 0.016, col(IRON), 6); for (const s of [-1, 1]) rod(b, m.paint, v3(s * 0.16, 0, -0.03), v3(s * 0.16, 0, 0.1), 0.014, col(IRON), 6); });
    }
    rod(b, m.metal, v3(0.6, H1 - 0.1, 0), v3(0.6, H1 + 1.1, 0), 0.018, col(STEEL), 6);
  });
}

// ── Büro ────────────────────────────────────────────

function buildOffice(b: PartBin, m: LokMaterials) {
  const x0 = -7.6, x1 = -4.6, z0 = -5.2, z1 = 0.2, lo = 2.75, k = 0.46, w = x1 - x0, L = z1 - z0;
  const rise = (x: number) => lo + (x + w / 2) * k;
  const front: Hole[] = [{ x: 0.55, y: 0.14, w: 1.0, h: 2.15, kind: 'door' }, { x: -0.8, y: 0.95, w: 0.8, h: 1.35, kind: 'arch' }];
  b.within(frame(v3((x0 + x1) / 2, 0, z1)), () => {
    wall(b, m, -w / 2, w / 2, 0, rise, front, 41);
    woodDoor(b, m, front[0], 410, 0xb8402e);
    ironWindow(b, m, front[1], 420);
    flowerBox(b, m, v3(-0.8, 0.72, 0.2), 0.95, 1);
    b.block(m.stone, 0.55, 0.06, 0.42, 1.5, 0.14, 0.5, shade(SANDSTONE, 8), 'x', 0.05);
    lantern(b, m, frame(v3(-0.16, 2.0, 0)));
  });
  b.within(frame(v3((x0 + x1) / 2, 0, z0), Math.PI), () => {
    wall(b, m, -w / 2, w / 2, 0, (x) => rise(-x), [{ x: 0.2, y: 0.95, w: 0.8, h: 1.35, kind: 'arch' }], 42);
    ironWindow(b, m, { x: 0.2, y: 0.95, w: 0.8, h: 1.35, kind: 'arch' }, 430);
  });
  b.within(frame(v3(x0, 0, (z0 + z1) / 2), -Math.PI / 2), () => {
    const hs: Hole[] = [-1.75, 0, 1.75].map((x) => ({ x, y: 0.95, w: 0.85, h: 1.4, kind: 'arch' as const }));
    wall(b, m, -L / 2, L / 2, 0, () => lo, hs, 43);
    hs.forEach((o, i) => { ironWindow(b, m, o, 440 + i * 6); flowerBox(b, m, v3(o.x, 0.72, 0.2), 1.0, 5 + i); });
    b.block(m.stone, 0, lo - 0.16, 0.03, L, 0.1, 0.1, col(BAND), 'x', 0);
  });
  for (const [x, z] of [[x0, z1], [x0, z0]]) for (let i = 0; i < (b.far ? 1 : 7); i++) {
    const s = z > 0 ? -1 : 1, long = i % 2 === 0;
    b.block(m.stone, x + (long ? 0.14 : 0.08), b.far ? 1.3 : 0.2 + i * 0.36, z + s * (long ? 0.08 : 0.14), long ? 0.34 : 0.22, b.far ? 2.5 : 0.33, long ? 0.22 : 0.34, shade(SANDSTONE, i + z, 0.07), 'y', 0.05);
  }
  const up = v3(1, k, 0).normalize(), n = v3(-k, 1, 0).normalize(), over = 0.3;
  b.within(roofFrame(v3(x0 - over, lo - over * k + 0.07, (z0 + z1) / 2), up, n), () => pantiles(b, m, L + 0.5, (w + over) * Math.hypot(1, k), 460));
  for (const z of [z0 - 0.26, z1 + 0.26]) b.beam(m.wood, v3(x0 - over, lo - over * k + 0.05, z), v3(x1, lo + w * k + 0.05, z), 0.05, 0.18, col(CREAM), { bevel: 0.06 });
  gutter(b, m, v3(x0 - over - 0.03, lo - 0.14, z0 - 0.2), v3(x0 - over - 0.03, lo - 0.14, z1 + 0.2), []);
  // Schornstein des Büros
  b.block(m.brick, -5.7, 4.25, -3.9, 0.46, 1.3, 0.46, col(0xffffff), 'y', 0);
  b.block(m.stone, -5.7, 4.93, -3.9, 0.6, 0.12, 0.6, shade(SANDSTONE, 2), 'y', 0.06);
  b.within(frame(v3(-5.7, 4.98, -3.9)), () => turn(b, m.stone, [[0.13, 0], [0.11, 0.28], [0.14, 0.3], [0.001, 0.3]], 12, col(TILE_TONES[0])));
}

function flowerBox(b: PartBin, m: LokMaterials, at: V, w: number, seed: number) {
  b.within(frame(at), () => {
    b.block(m.wood, 0, 0, 0, w, 0.2, 0.22, shade(TEAL, seed), 'x', 0.06);
    const tones = [0xe2443a, 0xf6a5b4, 0xf8f0e0, 0xf0b038];
    for (let i = 0; i < (b.far ? 5 : 22); i++) {
      const x = (hash01(seed * 9 + i) - 0.5) * (w - 0.1), z = (hash01(seed * 7 + i + 50) - 0.4) * 0.22, y = 0.13 + hash01(seed + i + 90) * 0.12, r = b.far ? 0.1 : 0.05;
      b.blob(m.plant, v3(x, y, z), r, r * 0.8, r, i % 2 ? shade(0x5f9a40, i, 0.15) : shade(tones[(i >> 1) % 4], i, 0.1), i, 1, 0.2, 6, 3);
    }
  });
}

// ── Hof: Gleis, Kran, Lager ─────────────────────────

function track(b: PartBin, m: LokMaterials, x: number, z0: number, z1: number) {
  const n = Math.round((z1 - z0) / (b.far ? 1.3 : 0.65));
  // Schotterbett
  b.grid(m.stone, [-1.35, -1.1, -0.4, 0.4, 1.1, 1.35], range(z0, z1, b.far ? 3 : 22), (u, z) => ({
    p: v3(x + u * (1 + (soft(u * 3 + 9, z * 2 + 20, 91) - 0.5) * 0.1), Math.abs(u) > 1.2 ? 0.02 : 0.09, z), uv: [u, z], c: shade(0xb7aea0, Math.round(z * 7 + u * 5), 0.1),
  }), { flip: true });
  if (!b.far) for (let i = 0; i < 280; i++) {
    const u = (hash01(i * 3 + 7) - 0.5) * 2.6, z = lerp(z0, z1, hash01(i * 3 + 8)), s = 0.035 + hash01(i * 3 + 9) * 0.035;
    b.blob(m.stone, v3(x + u, 0.08 - Math.max(0, Math.abs(u) - 1.1) * 0.2, z), s * 1.2, s * 0.8, s, shade([0xcfc6b6, 0xa8a49c, 0xbcae98][i % 3], i, 0.14), i, 0.9, 0.2, 5, 3);
  }
  for (let i = 0; i < n; i++) {
    const z = lerp(z0, z1, (i + 0.5) / n), c = shade(0x9a7450, i, 0.12);
    b.block(m.wood, x, 0.11, z, 2.1, 0.13, 0.25, c, 'x', 0.1);
    if (!b.far) for (const s of [-1, 1]) for (const q of [-1, 1]) b.block(m.paint, x + s * 0.64 + q * 0.09, 0.185, z, 0.07, 0.03, 0.12, col(IRON), 'y', 0);
  }
  for (const s of [-1, 1]) rail(b, m, v3(x + s * 0.64, 0.17, z0), v3(x + s * 0.64, 0.17, z1));
}
function rail(b: PartBin, m: LokMaterials, p: V, q: V) {
  const up = (y: number) => v3(0, y, 0), rust = col(0xa87a60);
  if (!b.far) b.beam(m.paint, p.clone().add(up(0.01)), q.clone().add(up(0.01)), 0.13, 0.022, rust, { bevel: 0 });
  b.beam(m.paint, p.clone().add(up(0.045)), q.clone().add(up(0.045)), 0.03, 0.07, rust, { bevel: 0 });
  b.beam(m.metal, p.clone().add(up(0.085)), q.clone().add(up(0.085)), 0.07, 0.03, col(0xdfe5e8), { bevel: 0 });
}

const CRANE = { x0: 2.75, x1: 7.5, z: 4.1, y: 4.5 };

function buildCrane(b: PartBin, m: LokMaterials) {
  const { x0, x1, z, y } = CRANE, c = col(YELLOW), up = v3(0, 1, 0);
  for (const x of [x0, x1]) {
    for (const s of [-1, 1]) {
      b.beam(m.paint, v3(x, 0.28, z + s * 1.15), v3(x, y - 0.3, z + s * 0.3), 0.16, 0.16, c, { up: v3(1, 0, 0), bevel: 0.05 });
      b.block(m.stone, x, 0.1, z + s * 1.17, 0.55, 0.24, 0.55, shade(SANDSTONE, x + s), 'y', 0.06);
      b.block(m.paint, x, 0.26, z + s * 1.16, 0.34, 0.07, 0.34, col(IRON), 'y', 0);
      for (const q of [-1, 1]) for (const e of [-1, 1]) rivets(b, m.metal, v3(x + q * 0.12, 0.295, z + s * 1.16 + e * 0.12), v3(x + q * 0.12, 0.295, z + s * 1.16 + e * 0.12), up, 1, col(STEEL), 0.026);
    }
    const w = (h: number) => lerp(1.15, 0.3, (h - 0.28) / (y - 0.58)), hs = [0.9, 2.1, 3.2];
    hs.forEach((h, i) => {
      b.beam(m.paint, v3(x, h, z - w(h)), v3(x, h, z + w(h)), 0.08, 0.1, c, { bevel: 0 });
      const g = hs[i + 1] ?? y - 0.35;
      for (const s of [-1, 1]) b.beam(m.paint, v3(x + s * 0.03, h, z - s * w(h)), v3(x + s * 0.03, g, z + s * w(g)), 0.03, 0.07, c, { bevel: 0 });
    });
    b.block(m.paint, x, y - 0.26, z, 0.3, 0.1, 0.9, c, 'z', 0);
  }
  // Zwei Fachwerkträger
  const a = x0 - 0.3, e = x1 + 0.2, n = 9;
  for (const s of [-1, 1]) {
    const zz = z + s * 0.34;
    for (const h of [y - 0.16, y + 0.36]) b.beam(m.paint, v3(a, h, zz), v3(e, h, zz), 0.13, 0.1, c, { bevel: 0 });
    for (let i = 0; i <= n; i++) {
      const x = lerp(a + 0.05, e - 0.05, i / n), x2 = lerp(a + 0.05, e - 0.05, (i + 1) / n);
      b.beam(m.paint, v3(x, y - 0.16, zz), v3(x, y + 0.36, zz), 0.07, 0.05, c, { bevel: 0, ends: false });
      for (const h of [y - 0.16, y + 0.36]) rivets(b, m.paint, v3(x - 0.05, h, zz + s * 0.065), v3(x + 0.05, h, zz + s * 0.065), v3(0, 0, s), 2, col(0xd9a22c), 0.02);
      if (i < n) b.beam(m.paint, i % 2 ? v3(x, y - 0.12, zz) : v3(x, y + 0.32, zz), i % 2 ? v3(x2, y + 0.32, zz) : v3(x2, y - 0.12, zz), 0.055, 0.045, c, { bevel: 0, ends: false });
    }
    b.beam(m.metal, v3(a + 0.05, y + 0.43, zz), v3(e - 0.05, y + 0.43, zz), 0.05, 0.05, col(STEEL), { bevel: 0 });
  }
  for (const x of [a, e]) b.block(m.paint, x, y + 0.1, z, 0.1, 0.62, 0.86, c, 'y', 0);
}

/** Laufkatze mit Kette und Kessel; Ursprung = Aufhängung auf Höhe des Trägers. */
function buildHoist(m: LokMaterials, far: boolean): THREE.Group {
  const b = new PartBin(far), red = col(LOCO_RED), steel = col(STEEL);
  b.block(m.paint, 0, 0.52, 0, 0.9, 0.1, 0.86, red, 'x', 0.04);
  for (const x of [-0.3, 0.3]) for (const s of [-1, 1]) b.within(frame(v3(x, 0.52, s * 0.34), 0, Math.PI / 2), () => turn(b, m.metal, [[0.001, -0.05], [0.09, -0.05], [0.09, 0.05], [0.001, 0.05]], 16, steel));
  b.within(frame(v3(0, 0.72, 0), 0, Math.PI / 2), () => { turn(b, m.paint, [[0.001, -0.3], [0.2, -0.3], [0.2, -0.26], [0.13, -0.26], [0.13, 0.26], [0.2, 0.26], [0.2, 0.3], [0.001, 0.3]], 18, red); if (!far) for (let k = 0; k < 9; k++) hoop(b, m.metal, 0.13, -0.22 + k * 0.055, 0.04, 0.02, steel, 16); });
  const load = new THREE.Group();
  load.name = 'last';
  const g = b.build();
  const l = new PartBin(far), dark = col(0xa2a9ad);
  chain(l, m, v3(0, 0.6, 0), v3(0, -0.92, 0), 0.014, dark);
  // Hakenflasche und Haken
  l.block(m.paint, 0, -1.02, 0, 0.18, 0.26, 0.16, red, 'y', 0.12);
  pipe(l, m.metal, [v3(0, -1.14, 0), v3(0, -1.22, 0), v3(0.07, -1.29, 0), v3(0.02, -1.37, 0), v3(-0.06, -1.33, 0)], 0.026, steel);
  for (const s of [-1, 1]) for (const q of [-1, 1]) chain(l, m, v3(0, -1.34, 0), v3(s * 0.8, -1.98, q * 0.4), 0.012, dark);
  // Neuer Kessel: Rostschutzrot, Nietreihen, Rohrwand
  l.within(frame(v3(-1.2, -2.3, 0), 0, 0, -Math.PI / 2), () => {
    l.lathe(m.paint, [[0.52, 0], [0.52, 2.4]], 36, () => col(PRIMER));
    for (const y of [0.05, 0.8, 1.6, 2.35]) {
      hoop(l, m.paint, 0.52, y, 0.11, 0.014, shade(PRIMER, y, 0.06), 36);
      if (!far) for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU, d = v3(Math.sin(a), 0, Math.cos(a)); for (const o of [-0.03, 0.03]) rivets(l, m.paint, d.clone().multiplyScalar(0.534).setY(y + o), d.clone().multiplyScalar(0.534).setY(y + o), d, 1, shade(PRIMER, k, 0.08), 0.015); }
    }
    turn(l, m.metal, [[0.52, 2.4], [0.48, 2.41], [0.001, 2.41]], 36, col(0xb9c0c4));
    turn(l, m.metal, [[0.001, -0.01], [0.48, -0.01], [0.52, 0]], 36, col(0xb9c0c4));
    if (!far) for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
      const x = i * 0.095 + (j & 1) * 0.047, z = j * 0.085;
      if (Math.hypot(x, z) < 0.42) l.within(frame(v3(x, 2.411, z)), () => l.lathe(m.paint, [[0.032, 0.002], [0.0005, 0.003]], 8, () => col(0x23272b)));
    }
    l.within(frame(v3(-0.5, 1.2, 0), 0, 0, Math.PI / 2), () => turn(l, m.paint, [[0.22, 0], [0.22, 0.1], [0.25, 0.1], [0.25, 0.14], [0.001, 0.14]], 22, col(PRIMER)));
  });
  load.add(l.build());
  g.add(load);
  g.name = 'katze';
  return g;
}

function crate(b: PartBin, m: LokMaterials, at: V, w: number, h: number, d: number, ry: number, seed: number) {
  b.within(frame(at, ry), () => {
    if (b.far) { b.block(m.wood, 0, h / 2, 0, w, h, d, shade(OAK_LIGHT, seed), 'x', 0); return; }
    const n = Math.max(2, Math.round(h / 0.17));
    for (let i = 0; i < n; i++) {
      const y = ((i + 0.5) / n) * h, t = h / n - 0.012;
      for (const s of [-1, 1]) { b.block(m.wood, 0, y, s * (d / 2 - 0.015), w - 0.02, t, 0.03, shade(OAK_LIGHT, seed + i + s, 0.12), 'x', 0); b.block(m.wood, s * (w / 2 - 0.015), y, 0, 0.03, t, d - 0.06, shade(OAK_LIGHT, seed + i + s * 3, 0.12), 'z', 0); }
    }
    for (let i = 0; i < 5; i++) b.block(m.wood, 0, h, ((i + 0.5) / 5 - 0.5) * d, w, 0.03, d / 5 - 0.01, shade(OAK_LIGHT, seed + i + 30, 0.12), 'x', 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.block(m.wood, sx * (w / 2 - 0.05), h / 2, sz * (d / 2 + 0.012), 0.09, h, 0.03, shade(OAK, seed + sx), 'y', 0);
    for (const sz of [-1, 1]) b.beam(m.wood, v3(-w / 2 + 0.08, 0.06, sz * (d / 2 + 0.012)), v3(w / 2 - 0.08, h - 0.06, sz * (d / 2 + 0.012)), 0.03, 0.09, shade(OAK, seed + 4), { bevel: 0 });
  });
}

/** Zahnrad, Achse = Z. */
function gear(b: PartBin, m: LokMaterials, at: THREE.Matrix4, R: number, teeth: number, c: C) {
  b.within(at, () => {
    b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => {
      turn(b, m.metal, [[R - 0.12, -0.06], [R, -0.06], [R, 0.06], [R - 0.12, 0.06], [R - 0.12, -0.06]], 28, c);
      turn(b, m.metal, [[0.05, -0.08], [0.13, -0.08], [0.13, 0.08], [0.05, 0.08], [0.05, -0.08]], 14, c);
    });
    for (let k = 0; k < 5; k++) { const d = v3(Math.cos((k / 5) * TAU), Math.sin((k / 5) * TAU), 0); b.beam(m.metal, d.clone().multiplyScalar(0.11), d.clone().multiplyScalar(R - 0.1), 0.09, 0.06, c, { up: v3(0, 0, 1), bevel: 0.1, ends: false }); }
    if (!b.far) for (let k = 0; k < teeth; k++) { const d = v3(Math.cos((k / teeth) * TAU), Math.sin((k / teeth) * TAU), 0); b.beam(m.metal, d.clone().multiplyScalar(R - 0.01), d.clone().multiplyScalar(R + 0.075), 0.085, 0.115, c, { up: v3(0, 0, 1), w1: 0.045, bevel: 0 }); }
  });
}

function buildYard(b: PartBin, m: LokMaterials) {
  const N = b.far ? 40 : 110, R = 9.55;
  const rim = (a: number) => 9.0 + (soft(Math.cos(a) * 4 + 12, Math.sin(a) * 4 + 12, 81) - 0.5) * 1.0;
  // Festgetretener, heller Hofboden mit ausfransendem Rand
  const sA = col(0xd2b98e), sB = col(0xb39a72), sC = col(0xe6d4ae);
  b.grid(m.soil, range(0, TAU, N), range(0.05, 1, b.far ? 8 : 40), (a, t) => {
    const r = t * R, x = Math.sin(a) * r, z = Math.cos(a) * r, n1 = soft(x * 0.9 + 20, z * 0.9 + 20, 82), n2 = soft(x * 2.8 + 40, z * 2.8 + 40, 83);
    const c = sA.clone().lerp(sB, n1 * 0.7).lerp(sC, smoothstep(n2, 0.5, 0.95) * 0.6);
    return { p: v3(x, 0.015, z), uv: [x / 1.5, z / 1.5], c, s: 0.98, a: smoothstep(rim(a) - r + (n2 - 0.5) * 0.9, -0.1, 0.6) };
  }, { closed: true, flip: true });
  // Pflaster vor Halle, Büro und unter dem Kran
  const paved = (x: number, z: number) => {
    const n = (soft(x * 1.1 + 30, z * 1.1 + 30, 84) - 0.5) * 1.3 + (soft(x * 3 + 50, z * 3 + 50, 85) - 0.5) * 0.5;
    return Math.min(8.35 - Math.hypot(x, z), z + 0.9 + (x < -4.6 ? 0 : 1)) + n;
  };
  const s = b.far ? 0.8 : 0.26, xs = range(-8.6, 8.6, Math.round(17.2 / s)), zs = range(-1.6, 9, Math.round(10.6 / s));
  b.grid(m.cobble, xs, zs, (x, z) => {
    const n = soft(x * 0.8 + 60, z * 0.8 + 60, 86);
    return { p: v3(x, 0.045, z), uv: [x / 1.6, z / 1.6], c: col(0xffffff).lerp(col(0xf0dcb8), n * 0.6), s: 0.92 + n * 0.16, a: clamp(0.5 + paved(x, z) * 0.8, 0, 1) };
  }, { flip: true, skip: (x, z) => paved(x, z) < -0.9 || Math.hypot(x, z) > 9.2 });

  track(b, m, HALL.x, HALL.z0 + 0.5, 9.3);

  // Unter dem Kran: Stapelhölzer; davor drei fertige Radsätze auf kurzem Gleis
  for (const x of [4.35, 5.85]) for (let k = 0; k < 3; k++) for (const q of [-1, 1]) {
    if (k % 2) b.block(m.wood, x + q * 0.2, 0.14 + k * 0.2, CRANE.z, 0.19, 0.19, 1.2, shade(OAK, x + k + q, 0.12), 'z', 0.06);
    else b.block(m.wood, x, 0.14 + k * 0.2, CRANE.z + q * 0.42, 0.7, 0.19, 0.19, shade(OAK, x + k + q, 0.12), 'x', 0.06);
  }
  for (const q of [-1, 1]) rail(b, m, v3(2.4, 0.06, 6.55 + q * 0.64), v3(5.9, 0.06, 6.55 + q * 0.64));
  [3.05, 4.3, 5.45].forEach((x, i) => wheelset(b, m, v3(x, 0.16 + 0.55, 6.55), 0.55, i * 1.3, Math.PI / 2));

  // Schienenstapel und Träger rechts an der Kesselschmiede
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4 - k; i++) b.within(frame(v3(8.15 + (i + k * 0.5 - 1.5) * 0.19, 0.12 + k * 0.17, -1.4)), () => rail(b, m, v3(0, 0, -2.1), v3(0, 0, 2.1)));
  for (const z of [-2.8, 0]) b.block(m.wood, 8.15, 0.07, z, 1.0, 0.12, 0.16, shade(OAK_DARK, z), 'x', 0.05);

  // Wasserkran links am Gleis
  b.within(frame(v3(-3.0, 0.03, 5.9), 1.2), () => {
    const c = col(0x3f7fa8);
    turn(b, m.stone, [[0.42, 0], [0.42, 0.16], [0.36, 0.2], [0.001, 0.2]], 18, shade(SANDSTONE, 2));
    turn(b, m.paint, [[0.24, 0.2], [0.24, 0.3], [0.15, 0.4], [0.13, 2.7], [0.19, 2.74], [0.19, 2.86], [0.13, 2.9], [0.13, 3.1]], 18, c);
    for (const y of [0.7, 1.7]) hoop(b, m.metal, 0.14, y, 0.06, 0.025, col(BRASS), 18);
    b.blob(m.metal, v3(0, 3.24, 0), 0.13, 0.15, 0.13, col(BRASS), 1, 1, 0, 14, 8);
    pipe(b, m.paint, [v3(0, 2.95, 0), v3(1.35, 2.95, 0), v3(1.5, 2.85, 0), v3(1.52, 2.55, 0)], 0.085, c, 14);
    b.within(frame(v3(1.52, 1.95, 0)), () => b.lathe(m.cloth, [[0.12, 0], [0.09, 0.2], [0.11, 0.6]], 14, () => col(0xe0c79a)));
    b.beam(m.paint, v3(0.1, 2.2, 0), v3(1.0, 2.88, 0), 0.05, 0.05, c);
    b.within(frame(v3(0, 1.25, 0.24)), () => { rod(b, m.metal, v3(0, 0, -0.12), v3(0, 0, 0), 0.03, col(STEEL)); b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => hoop(b, m.paint, 0.15, 0, 0.035, 0.03, col(LOCO_RED), 18)); for (let k = 0; k < 2; k++) b.beam(m.paint, k ? v3(-0.16, 0, 0) : v3(0, -0.16, 0), k ? v3(0.16, 0, 0) : v3(0, 0.16, 0), 0.03, 0.025, col(LOCO_RED), { bevel: 0 }); });
  });

  // Formsignal
  b.within(frame(v3(1.65, 0.03, 8.2)), () => {
    b.block(m.stone, 0, 0.1, 0, 0.5, 0.22, 0.5, shade(SANDSTONE, 5), 'y', 0.06);
    b.beam(m.paint, v3(0, 0.2, 0), v3(0, 5.0, 0), 0.17, 0.17, col(CREAM), { bevel: 0.1, w1: 0.12, h1: 0.12 });
    for (let k = 0; k < 4; k++) b.beam(m.paint, v3(0, 0.5 + k * 1.0, 0), v3(0, 0.95 + k * 1.0, 0), 0.177 - k * 0.012, 0.177 - k * 0.012, col(LOCO_RED), { bevel: 0.1 });
    b.blob(m.metal, v3(0, 5.12, 0), 0.1, 0.13, 0.1, col(BRASS), 1, 1, 0, 12, 7);
    b.within(frame(v3(0, 4.5, 0.12), 0, 0, 0.7), () => {
      b.block(m.paint, 0.62, 0, 0, 1.15, 0.2, 0.03, col(LOCO_RED), 'x', 0);
      b.block(m.paint, 0.72, 0, 0.017, 0.75, 0.07, 0.01, col(0xffffff), 'x', 0);
      b.within(frame(v3(1.22, 0, 0), 0, Math.PI / 2), () => { turn(b, m.paint, [[0.001, -0.015], [0.19, -0.015], [0.19, 0.015], [0.001, 0.015]], 22, col(LOCO_RED)); b.lathe(m.paint, [[0.12, 0.018], [0.001, 0.019]], 20, () => col(0xffffff)); });
    });
    lampHead(b, m, v3(-0.26, 4.25, 0));
    b.beam(m.paint, v3(0, 4.05, 0), v3(-0.28, 4.05, 0), 0.04, 0.04, col(IRON));
    if (!b.far) for (let y = 0.6; y < 4; y += 0.36) rod(b, m.paint, v3(-0.2, y, -0.09), v3(0.2, y, -0.09), 0.016, col(IRON), 6);
  });

  // Kohlenbansen
  b.within(frame(v3(-6.1, 0.03, 4.35), 0.55), () => {
    const w = 2.5, d = 1.7;
    for (let k = 0; k < 4; k++) {
      const y = 0.13 + k * 0.235;
      b.block(m.wood, 0, y, -d / 2, w, 0.22, 0.07, shade(OAK, k + 60, 0.12), 'x', 0.06);
      for (const s of [-1, 1]) if (k < 3 || s < 0) b.block(m.wood, (s * w) / 2, y, 0, 0.07, 0.22, d, shade(OAK, k * 3 + s + 70, 0.12), 'z', 0.06);
    }
    for (const x of [-w / 2, 0, w / 2]) b.block(m.wood, x, 0.55, -d / 2 - 0.08, 0.13, 1.1, 0.13, shade(OAK_DARK, x), 'y', 0.1);
    for (const s of [-1, 1]) b.block(m.wood, (s * w) / 2 + s * 0.08, 0.45, d / 2 - 0.1, 0.13, 0.9, 0.13, shade(OAK_DARK, s), 'y', 0.1);
    const top = (x: number, z: number) => clamp(0.86 - Math.abs(x) * 0.28 - (z + d / 2) * 0.42, 0.04, 0.8);
    b.grid(m.stone, range(-w / 2 + 0.04, w / 2 - 0.04, 8), range(-d / 2 + 0.04, d / 2 + 0.25, 6), (x, z) => ({ p: v3(x, top(x, z), z), uv: [x, z], c: col(0x4a4d55) }), { flip: true });
    for (let i = 0; i < (b.far ? 22 : 110); i++) {
      const x = (hash01(i * 5) - 0.5) * (w - 0.24), z = lerp(-d / 2 + 0.1, d / 2 + 0.35, hash01(i * 5 + 1)), r = 0.07 + hash01(i * 5 + 2) * 0.075;
      b.blob(m.stone, v3(x, top(x, z) + 0.02, z), r * 1.15, r * 0.9, r, shade(0x565a64, i, 0.22), i, 0.95, 0.28, 6, 4);
    }
  });
  // Schaufel am Kohlenbansen
  if (!b.far) {
    b.beam(m.wood, v3(-4.75, 0.35, 4.55), v3(-4.95, 1.4, 4.2), 0.045, 0.045, shade(OAK_LIGHT, 3), { bevel: 0.25 });
    b.beam(m.metal, v3(-4.68, 0.04, 4.66), v3(-4.75, 0.38, 4.54), 0.28, 0.03, col(STEEL), { bevel: 0, w1: 0.2 });
  }

  // Zahnräder, Kisten, Fässer
  gear(b, m, frame(v3(-4.0, 0.68, 2.28), 0.05, -0.2), 0.58, 26, col(0xc2a878));
  gear(b, m, frame(v3(-3.05, 0.45, 2.42), -0.25, -0.22), 0.36, 18, col(BRASS));
  gear(b, m, frame(v3(2.15, 0.5, 2.3), 0.12, -0.2), 0.4, 20, col(STEEL));
  crate(b, m, v3(-5.35, 0.04, 1.75), 0.95, 0.7, 0.75, 0.2, 80);
  crate(b, m, v3(-5.3, 0.77, 1.72), 0.62, 0.48, 0.52, -0.15, 90);
  crate(b, m, v3(6.95, 0.04, 1.85), 0.85, 0.62, 0.7, -0.3, 95);
  barrel(b, m, v3(-6.45, 0.03, 1.55), 0.92, 1.3);
  barrel(b, m, v3(-7.05, 0.03, 1.95), 0.84, 2.4);
  barrel(b, m, v3(7.75, 0.03, 2.35), 0.88, 3.1);
  // Kübel mit Buchsbaum am Bürotor
  for (const x of [-6.35, -4.85]) b.within(frame(v3(x, 0.03, 0.62)), () => {
    turn(b, m.stone, [[0.17, 0], [0.24, 0.34], [0.27, 0.34], [0.27, 0.4], [0.001, 0.38]], 16, col(TILE_TONES[0]));
    for (let i = 0; i < (b.far ? 3 : 26); i++) { const a = i * 2.4, h = i / (b.far ? 3 : 26), r = 0.24 * Math.sin(Math.PI * (0.2 + h * 0.75)); b.blob(m.plant, v3(Math.sin(a) * r, 0.46 + h * 0.5, Math.cos(a) * r), 0.13, 0.12, 0.13, shade(0x5f9440, i, 0.14), i, 1, 0.22, 7, 4); }
  });

  // Hofleuchte
  b.within(frame(v3(-6.7, 0.03, 6.0)), () => {
    turn(b, m.paint, [[0.2, 0], [0.2, 0.12], [0.12, 0.2], [0.09, 0.7], [0.06, 0.76], [0.045, 2.9], [0.09, 2.95], [0.09, 3.0], [0.03, 3.02]], 16, col(0x2f6b6e));
    b.beam(m.paint, v3(-0.28, 2.7, 0), v3(0.28, 2.7, 0), 0.03, 0.03, col(0x2f6b6e));
    lampHead(b, m, v3(0, 3.2, 0));
  });

  // Gras und Blumen am Rand
  const busy = (x: number, z: number) => Math.abs(x - HALL.x) < 1.5 && z > 1.8 || x > -7.95 && x < 5.4 && z < 0.4 && z > -8.05 && (x < 3.5 || z < -5.7) || x > 3 && x < 8.7 && z < 1.2 && z > -5.8;
  for (let i = 0; i < (b.far ? 60 : 250); i++) {
    const a = hash01(i * 5 + 700) * TAU, r = rim(a) - 0.5 + hash01(i * 5 + 701) * 0.75, x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (r > 9.4 || busy(x, z)) continue;
    const f = hash01(i * 5 + 702);
    tuft(b, m, x, z, 0.2 + hash01(i * 5 + 703) * 0.22, i * 11, f > 0.9 ? 0xe2503a : f > 0.8 ? 0xf8f0dc : f > 0.72 ? 0xf0c040 : undefined);
  }
  // Rabatte am Büro
  for (let i = 0; i < (b.far ? 12 : 46); i++) { const z = lerp(-5.1, 0, hash01(i + 40)); tuft(b, m, -7.78 - hash01(i + 80) * 0.22, z, 0.26 + hash01(i) * 0.16, 2000 + i * 9, i % 2 ? [0xe05a7a, 0xf4ead8, 0xf0b038][i % 3] : undefined); }
}

// ── Zusammenbau ─────────────────────────────────────

/** Platz der Lok auf dem Gleis: Führerhaus gerade aus dem Tor heraus. */
const LOCO_Z = 4.75;

/** Eine Fassung des Lokwerks: statischer Teil plus Laufkatze (Gruppen `katze` und `last`). */
export function lokwerkModel(kit: BauKit, far = false, hour = 10.2): THREE.Group {
  const m = lokMaterials(kit), b = new PartBin(far);
  buildYard(b, m);
  buildHall(b, m, hour);
  buildShed(b, m);
  buildChimney(b, m);
  buildOffice(b, m);
  buildCrane(b, m);
  b.within(frame(v3(HALL.x, RAIL_Y, LOCO_Z)), () => buildLoco(b, m));
  const g = b.build([m.soil, m.cobble]);
  const hoist = buildHoist(m, far);
  hoist.position.set((CRANE.x0 + CRANE.x1) / 2, CRANE.y, CRANE.z);
  g.add(hoist);
  return g;
}

/** Lokwerk fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. */
export function buildLokwerk(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const model = new DetailModel(kit, 'lokwerk', (far) => lokwerkModel(kit, far, daylight.hour), 75);
  live(model);
  const g = new THREE.Group();
  g.add(model);
  const mid = (CRANE.x0 + CRANE.x1) / 2;
  anims.push((t) => {
    // Die Laufkatze fährt langsam hin und her, der Kessel pendelt leicht nach
    for (const k of model.parts('katze')) k.position.x = mid + 0.7 * Math.sin(t * 0.22);
    for (const l of model.parts('last')) l.rotation.set(0.012 * Math.sin(t * 1.1), 0.05 * Math.sin(t * 0.31), -0.022 * Math.cos(t * 0.22) + 0.01 * Math.sin(t * 1.35));
  });
  addRisingSmoke(g, daylight, anims, { x: 4.42, y: 13.9, z: -6.72, height: 4.2, radius: 0.62, count: 12, opacity: 0.4, drift: 1.6, speed: 0.13, seed: 3 });
  addRisingSmoke(g, daylight, anims, { x: HALL.x, y: 3.75, z: LOCO_Z + 2.05, height: 2.0, radius: 0.3, count: 8, opacity: 0.42, drift: 0.5, speed: 0.26, seed: 7 });
  return g;
}
