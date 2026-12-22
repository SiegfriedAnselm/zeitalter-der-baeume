// Gemeinsame Teile aus Leder und Fell (zuerst Rüstmacher), gedacht auch für Gerberei und spätere Rüstkammern:
// Brustpanzer, Helme, Rüstungsständer, Spannrahmen mit aufgezogener Haut, Häute über einer Stange, Lederrollen.
import * as THREE from 'three';
import { lashing, log, OCHRE as RED, POLE, type Ctx } from './jungstein';
import { hash01 } from './kit';
import { EARTH, feather, PAINT_WHITE, SUN, TEAL } from './krieger';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { antlers, BONE, hide, hideRim, overLog, paint, peeled, ROPE, type UrzeitBuilder } from './urzeit';

const { clamp } = THREE.MathUtils;

export const LEATHER = [0xcf9258, 0xb97a48, 0xdfa76c, 0xa0683e];
const X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);

// ── Brustpanzer ─────────────────────────────────────

/** Umriss eines Oberkörpers: Höhe, halbe Breite, halbe Tiefe (Saum bis Hals). */
const BODY = new THREE.CatmullRomCurve3([[0.74, 0.255, 0.175], [0.88, 0.232, 0.158], [1.02, 0.232, 0.158], [1.16, 0.262, 0.182], [1.28, 0.268, 0.178], [1.38, 0.235, 0.14], [1.44, 0.15, 0.1], [1.47, 0.098, 0.085]].map(([y, w, d]) => v3(y, w, d)), false, 'centripetal');
/** Punkt auf dem Panzer: `a` rundum (0 = vorn), `k` 0 = Saum … 1 = Hals, `lift` nach außen. */
const body = (a: number, k: number, lift = 0) => { const q = BODY.getPoint(clamp(k, 0, 1)); return v3(Math.sin(a) * (q.y + lift), q.x, Math.cos(a) * (q.z + lift) * (1 + 0.05 * Math.cos(a))); };
const facing = (a: number, k: number) => { const q = BODY.getPoint(clamp(k, 0, 1)); return Math.atan2(Math.sin(a) / q.y, Math.cos(a) / q.z); };
/** `k` zur Höhe `y`. */
const level = (y: number) => { let lo = 0, hi = 1; for (let i = 0; i < 18; i++) { const c = (lo + hi) / 2; if (BODY.getPoint(c).x < y) lo = c; else hi = c; } return lo; };

/** bone = Knochenplättchen in Reihen, painted = gehärtetes Leder mit Malerei, fur = Fellweste mit Kragen, plain = roh genähtes Leder. */
export type CuirassKind = 'bone' | 'painted' | 'fur' | 'plain';
/** Brustpanzer in Lebensgröße, Ursprung = Boden unter der Mitte, Vorderseite +Z. */
export function cuirass(t: UrzeitBuilder, kind: CuirassKind, seed: number) {
  const { b, m, hi } = t, base = new THREE.Color({ bone: 0xa66c40, painted: 0xd8924e, fur: 0x9c6a42, plain: 0xd8a468 }[kind]), dark = new THREE.Color(0x3a261a);
  b.grid(m.hide, range(0, TAU, hi ? 40 : 10), range(0, 1, hi ? 22 : 5), (a, k) => {
    const p = body(a, k, hi && kind === 'plain' ? 0.006 * Math.sin(a * 9 + k * 7) : 0), c = base.clone().multiplyScalar(0.88 + 0.22 * soft(a * 2.2 + seed, k * 7 + 9, 871));
    if (kind === 'painted') { if (p.y < 0.84) c.set(RED); else if (p.y < 0.865 || (p.y > 1.02 && p.y < 1.04)) c.set(PAINT_WHITE); else if (p.y < 1.02) c.lerp(new THREE.Color(EARTH), 0.55); }
    if (!hi && kind === 'bone' && k > 0.15) c.lerp(new THREE.Color(BONE), Math.round(k * 5) % 2 ? 0.95 : 0.65);
    return { p, uv: [a * 0.25, p.y], c };
  }, { closed: true });
  // Halsloch, Armlöcher mit eingefasstem Rand
  b.within(frame(body(0, 1).setX(0).setZ(0)), () => b.lathe(m.hide, [[0.092, 0], [0.001, -0.004]], 16, () => dark));
  if (hi) t.tube(m.hide, range(0, TAU, 20).slice(0, 20).map((a) => body(a, 1, 0.004)), 0.016, Y, new THREE.Color(kind === 'fur' ? 0xe4cba0 : RED), { sides: 7, closed: true });
  for (const s of [-1, 1]) b.within(frame(v3(s * 0.232, 1.25, 0), s * Math.PI / 2, -0.14), () => {
    b.blob(m.hide, v3(0, 0, 0), 0.08, 0.115, 0.045, dark, 1, 1, 0, 16, 8);
    if (hi) t.tube(m.hide, range(0, TAU, 18).slice(0, 18).map((a) => v3(Math.sin(a) * 0.083, Math.cos(a) * 0.118, 0.02)), 0.017, Z, new THREE.Color(kind === 'fur' ? 0xe4cba0 : EARTH), { sides: 7, closed: true });
  });
  if (kind === 'bone') {
    const rows = hi ? 8 : 0;
    for (let j = 0; j < rows; j++) { const y = 0.83 + j * 0.068, k = level(y), n = 22; for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * TAU, side = Math.abs(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) - Math.PI / 2); if (y > 1.1 && side < 0.42) continue; const s = seed + j * 31 + i; b.within(frame(body(a, k, 0.012), facing(a, k), -0.12), () => { b.beam(m.stone, v3(0, 0.038, 0), v3(0, -0.042, 0.004), 0.058, 0.013, shade(BONE, s, 0.09), { up: Z, w1: 0.046, bevel: 0.22, seed: s }); b.blob(m.rope, v3(0, 0.026, 0.009), 0.009, 0.007, 0.006, new THREE.Color(RED), 1, 1, 0, 5, 3); }); } }
  }
  if (kind === 'painted' && hi) {
    const at = (cy: number) => (px: number, y: number) => { const k = level(cy + y), q = BODY.getPoint(k); return body(Math.asin(clamp(px / q.y, -0.95, 0.95)), k, 0.007); }, nrm = (p: V) => v3(p.x * 1.4, 0, p.z * 3).normalize();
    paint(t, 'sun', 0.27, at(1.2), nrm, 0x7c2a18); paint(t, 'zigzag', 0.3, at(0.945), nrm, SUN);
    for (const s of [-1, 1]) paint(t, 'spiral', 0.1, (px, y) => at(1.12)(px * -s + s * 0.15, y), nrm, PAINT_WHITE);
  }
  if (kind === 'fur') {
    const tones = [0xb98556, 0x9a6b42, 0xd3a676, 0x7c5434];
    if (hi) for (let i = 0; i < 1500; i++) { const s = seed + i * 5, a = hash01(s) * TAU, k = hash01(s + 1) * 0.93, p = body(a, k, 0.004), o = v3(Math.sin(a), 0, Math.cos(a)); t.blade(m.plant, p, v3((hash01(s + 2) - 0.5) * 0.5, -1, 0).addScaledVector(o, 0.32).normalize(), 0.06 + hash01(s + 3) * 0.05, 0.013, o.clone().setY(0.3), shade(tones[i % 4], s, 0.14), 0.82, 1.1); }
  }
  // Schulterklappen
  for (const s of [-1, 1]) b.within(frame(v3(s * 0.19, 1.395, 0), 0, 0, -s * 0.42), () => {
    if (kind === 'fur') { b.blob(m.hide, v3(0, 0, 0), 0.13, 0.055, 0.15, new THREE.Color(0xe9d2a8), seed + s, 1, 0.03, 12, 7); if (hi) for (let i = 0; i < 420; i++) { const q = seed + 9000 + i * 4 + s, a = hash01(q) * TAU, r = Math.sqrt(hash01(q + 1)), o = v3(Math.sin(a) * r, 0.55, Math.cos(a) * r).normalize(); t.blade(m.plant, v3(Math.sin(a) * r * 0.125, 0.052 * Math.sqrt(1 - r * r), Math.cos(a) * r * 0.145), o.clone().add(v3(s * 0.55, -1.15, 0.1)).normalize(), 0.045 + hash01(q + 2) * 0.03, 0.015, o, shade(0xf0dcb6, q, 0.14), 0.85, 1.1); } }
    else for (let i = 0; i < (hi ? 3 : 1); i++) b.blob(m.hide, v3(s * i * 0.045, 0.014 - i * 0.022, 0), 0.105 - i * 0.012, 0.042, 0.135 - i * 0.008, shade(kind === 'bone' ? 0xb97a48 : i % 2 ? RED : base.getHex(), seed + i, 0.07), seed + i, 0.9, 0.01, 14, 7);
  });
  // Zunge an Zunge: der Schurz unter dem Saum
  const n = hi ? 16 : 0;
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, c = shade(kind === 'painted' ? (i % 2 ? RED : 0xd8924e) : LEATHER[i % 4], seed + i, 0.08), l = kind === 'plain' ? 0.13 : 0.2; b.within(frame(body(a, 0.01, 0.004), facing(a, 0), -0.1), () => { b.beam(m.hide, v3(0, 0.02, 0), v3(0, -l, 0), 0.092, 0.012, c, { up: Z, w1: 0.075, bevel: 0.2 }); if (kind !== 'plain') b.blob(m.stone, v3(0, -l + 0.035, 0.009), 0.013, 0.013, 0.007, new THREE.Color(BONE), i, 1, 0, 7, 4); }); }
  // Schnürung vorn, Gürtel
  if (hi && (kind === 'plain' || kind === 'fur')) for (let i = 0; i < 7; i++) { const y = 0.86 + i * 0.075, p = body(-0.13, level(y), 0.012), q = body(0.13, level(y + 0.05), 0.012), mid = body(0, level(y + 0.025), 0.022); for (const f of [1, -1]) t.tube(m.rope, [p.clone().setX(p.x * f), mid, q.clone().setX(q.x * f)], 0.0075, Z, shade(ROPE, i), { sides: 4 }); }
  if (hi) { const k = level(0.95); t.tube(m.hide, range(0, TAU, 26).slice(0, 26).map((a) => body(a, k, kind === 'bone' ? 0.022 : 0.012)), 0.019, Y, new THREE.Color(kind === 'painted' ? 0x7a4a2c : EARTH), { sides: 6, closed: true }); b.blob(m.stone, body(0, k, 0.034), 0.036, 0.036, 0.014, new THREE.Color(BONE), 1, 1, 0.02, 12, 6); }
}

// ── Helme ───────────────────────────────────────────

export type HelmetKind = 'tusk' | 'horned' | 'crest' | 'cap';
/** Helm in Lebensgröße, Ursprung = Mitte des unteren Rands. */
export function helmet(t: UrzeitBuilder, kind: HelmetKind, seed: number) {
  const { b, m, hi } = t, c = new THREE.Color({ tusk: 0x9a6238, horned: 0xb97a48, crest: 0xcf9258, cap: 0xdfa76c }[kind]);
  const at = (a: number, k: number, lift = 0) => { const f = (k * Math.PI) / 2; return v3(Math.sin(a) * (0.118 * Math.pow(Math.cos(f), 0.8) + lift * Math.cos(f)), 0.175 * Math.sin(f) + lift * Math.sin(f), Math.cos(a) * (0.142 * Math.pow(Math.cos(f), 0.8) + lift * Math.cos(f))); };
  b.grid(m.hide, range(0, TAU, hi ? 28 : 8), range(0, 1, hi ? 9 : 3), (a, k) => ({ p: at(a, Math.min(k, 0.999)), uv: [a * 0.15, k * 0.2], c: c.clone().multiplyScalar(0.88 + 0.2 * soft(a * 3 + seed, k * 4 + 7, 872)) }), { closed: true });
  // Randwulst, Wangenklappen
  t.tube(m.hide, range(0, TAU, hi ? 20 : 7).slice(0, -1).map((a) => at(a, 0.02, 0.008)), 0.017, Y, new THREE.Color(kind === 'crest' ? RED : EARTH), { sides: hi ? 7 : 3, closed: true });
  if (!hi) { if (kind === 'horned') b.within(frame(v3(0, 0.1, 0)), () => antlers(t, 0.34)); if (kind === 'tusk') b.lathe(m.stone, [[0.13, 0.03], [0.115, 0.11]], 18, () => new THREE.Color(BONE)); return; }
  for (const s of [-1, 1]) b.within(frame(v3(s * 0.112, -0.005, 0.035), s * 1.3, 0.12 * s), () => b.beam(m.hide, v3(0, 0.02, 0), v3(0, -0.12, 0), 0.085, 0.01, c, { up: Z, w1: 0.045, bevel: 0.25 }));
  if (kind === 'tusk') for (let j = 0; j < 4; j++) { const n = 18 - j * 3; for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * TAU, dir = j % 2 ? 1 : -1; t.tube(m.stone, range(0, 1, 4).map((q) => at(a + dir * 0.17 * Math.sin(q * 2.2), 0.1 + j * 0.21 + q * 0.19, 0.01)), (q) => 0.0135 * (1 - q * 0.55), pol(a, 1, 0), shade(BONE, seed + i + j * 20, 0.08), { sides: 5 }); } }
  else for (const [a, w] of [[0, 0.03], [Math.PI / 2, 0.026]] as const) for (const f of [0, Math.PI]) t.tube(m.hide, range(0, 0.99, 8).map((k) => at(a + f, k, 0.004)), w * 0.5, pol(a + f + Math.PI / 2, 1, 0), new THREE.Color(kind === 'horned' ? RED : EARTH), { sides: 6 });
  if (kind === 'horned') { b.within(frame(v3(0, 0.1, 0)), () => antlers(t, 0.34)); b.blob(m.stone, at(0, 0.35, 0.012), 0.027, 0.027, 0.012, new THREE.Color(BONE), 1, 1, 0, 10, 5); }
  if (kind === 'crest') for (let i = 0; i < 11; i++) { const q = i / 10, a = q < 0.5 ? 0 : Math.PI, k = q < 0.5 ? 0.42 + q * 1.15 : 1 - (q - 0.5) * 1.15, p = at(a, Math.min(k, 0.99), 0.006); feather(t, p, v3((hash01(i) - 0.5) * 0.16, 1, -0.25 - q * 0.75).normalize(), 0.2 + 0.05 * Math.sin(q * 3), X, [0xfaf2e2, RED, TEAL][i % 3]); }
  if (kind === 'cap') b.blob(m.hide, v3(0, 0.178, 0), 0.025, 0.02, 0.025, new THREE.Color(RED), 1, 1, 0, 8, 5);
}

/** Rüstungsständer: Pfosten auf Kreuzfuß, Panzer, geschnitzter Kopf mit Helm. */
export function armorStand(t: UrzeitBuilder, x: Ctx, at: V, ry: number, kind: CuirassKind, helm: HelmetKind, seed: number) {
  const { b, m, hi } = t;
  b.within(frame(at, ry), () => {
    log(x, v3(0, -0.02, 0), v3(0, 1.62, 0), 0.05, 0.042, POLE, seed, 0.004, 'none');
    for (const f of [0, 1]) b.within(frame(v3(0, 0, 0), 0.785 + (f * Math.PI) / 2), () => log(x, v3(-0.36, 0.05, 0), v3(0.36, 0.05, 0), 0.042, 0.04, POLE, seed + 1 + f, 0.004, 'both'));
    for (const [px, z] of [[-0.24, 0.24], [0.24, 0.24], [0, -0.3]] as const) log(x, v3(px, 0.05, z), v3(0, 0.46, 0), 0.026, 0.024, POLE, seed + 4 + px * 9, 0.004, 'none');
    log(x, v3(-0.34, 1.33, 0), v3(0.34, 1.33, 0), 0.032, 0.03, POLE, seed + 9, 0.004, 'both');
    cuirass(t, kind, seed + 10);
    b.blob(m.wood, v3(0, 1.64, 0.005), 0.095, 0.135, 0.115, peeled(seed), seed, 1, 0, 16, 10);
    if (hi) { for (const s of [-1, 1]) b.blob(m.stone, v3(s * 0.038, 1.645, 0.103), 0.017, 0.01, 0.01, new THREE.Color(0x4a3020), 1, 1, 0, 8, 4); b.beam(m.wood, v3(0, 1.655, 0.112), v3(0, 1.6, 0.125), 0.02, 0.02, peeled(seed + 1), { bevel: 0.2 }); }
    b.within(frame(v3(0, 1.69, 0), 0, -0.05), () => helmet(t, helm, seed + 20));
  });
}

// ── Häute ───────────────────────────────────────────

/** Spannrahmen mit aufgezogener Haut; Ursprung = Boden, lehnt um `lean` nach hinten auf einer Stütze. `hairs` 0 = geschabtes Leder. */
export function stretchFrame(t: UrzeitBuilder, x: Ctx, at: V, ry: number, W: number, H: number, tones: [number, number, number], seed: number, hairs = 0, lean = 0.2) {
  const { b, m, hi } = t, y0 = 0.32, cy = (y0 + H) / 2, w = W * 0.4, h = (H - y0) * 0.42;
  b.within(frame(at, ry), () => {
    b.within(frame(v3(0, 0, 0), 0, -lean), () => {
      for (const s of [-1, 1]) log(x, v3((s * W) / 2, -0.05, 0), v3((s * W) / 2, H + 0.16, 0), 0.05, 0.042, POLE, seed + s, 0.01);
      for (const y of [y0, H]) { log(x, v3(-W / 2 - 0.16, y, 0.04), v3(W / 2 + 0.16, y, 0.04), 0.042, 0.038, POLE, seed + 4 + y, 0.008, 'both'); for (const s of [-1, 1]) lashing(x, v3((s * W) / 2, y, 0.02), X, 0.072, seed + 8 + y + s, 4); }
      b.within(frame(v3(0, cy, 0)), () => hide(t, w, h, tones, seed, { hairs, ties: false }));
      // Schnüre ziehen den Rand ringsum zum Rahmen
      for (let i = 0; i < (hi ? 22 : 0); i++) {
        const a = ((i + 0.5) / 22) * TAU, r = hideRim(a) * 0.96, p = v3(Math.sin(a) * r * w, cy + Math.cos(a) * r * h, 0.045), d = v3(Math.sin(a) * W, Math.cos(a) * (H - y0), 0).normalize();
        const k = Math.min((W / 2 - Math.abs(p.x)) / Math.max(1e-3, Math.abs(d.x)), (p.y > cy ? H - p.y : p.y - y0) / Math.max(1e-3, Math.abs(d.y))), q = p.clone().addScaledVector(d, k).setZ(0.05);
        t.tube(m.rope, [p, p.clone().lerp(q, 0.5).add(v3(0, 0, 0.004)), q], 0.009, Z, shade(ROPE, i), { sides: 4 });
      }
    });
    log(x, v3(0, -0.05, -H * 0.55), v3(0, H * 0.86, -H * 0.86 * Math.tan(lean) - 0.04), 0.042, 0.036, POLE, seed + 20, 0.01);
  });
}

/** Haut über einer Stange (Achse X, Radius `r`), Ursprung = Stangenmitte; hängt vorn und hinten herab. */
export function hungHide(t: UrzeitBuilder, r: number, w: number, h: number, tones: [number, number, number], seed: number, hairs = 500) { hide(t, w, h, tones, seed, { hairs, warp: overLog(r), ties: false }); }

/** Zugeschnittenes, gefärbtes Leder über einer Stange (Achse X, Radius `r`), Ursprung = Stangenmitte; vorn `h`, hinten etwas kürzer. */
export function hungSheet(t: UrzeitBuilder, r: number, w: number, h: number, color: number, seed: number) {
  const { b, m, hi } = t, c = new THREE.Color(color), lay = overLog(r);
  // Rand wie von Hand geschnitten: unten rund, an den Seiten leicht eingezogen
  const at = (u: number, k: number) => { const px = u * w * 0.5 * (1 - 0.07 * Math.sin(Math.abs(k) * 3) + (hi ? 0.03 * Math.sin(k * 11 + seed) : 0)), y = -k * h * (k < 0 ? 0.72 : 1) * (1 - 0.13 * Math.pow(Math.abs(u), 3) * Math.abs(k)); return v3(0, 0, 0.012 + (hi ? 0.022 * Math.sin(u * 5 + seed) * Math.abs(k) : 0)).applyMatrix4(lay(px, y)); };
  for (const flip of hi ? [false] : [false, true]) b.grid(m.hide, range(-1, 1, hi ? 10 : 1), hi ? range(-1, 1, 26) : [-1, -0.08, 0.08, 1], (u, k) => ({ p: at(u, k), uv: [u * w, k * h], c: c.clone().multiplyScalar(0.88 + 0.22 * soft(u * 3 + seed, k * 4 + 9, 875)) }), { flip });
  if (hi) t.tube(m.hide, range(-1, 1, 12).map((u) => at(u * 0.98, 0.97)), 0.008, Z, c.clone().multiplyScalar(0.7), { sides: 4 });
}

/** Gerolltes Leder, liegt entlang X auf dem Boden, mit zwei Riemen. */
export function hideRoll(t: UrzeitBuilder, local: THREE.Matrix4, len: number, r: number, color: number, seed: number) {
  const { b, m, hi } = t, c = shade(color, seed, 0.06);
  b.within(local, () => {
    b.grid(m.hide, range(0, TAU, hi ? 16 : 6), hi ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.5, 0.5], (a, k) => ({ p: v3(k * len, r + Math.cos(a) * r, -Math.sin(a) * r), uv: [a * r, k * len], c, s: 0.9 + 0.1 * Math.cos(a) }), { closed: true, flip: true });
    for (const s of [-1, 1]) {
      b.grid(m.hide, range(0, TAU, hi ? 16 : 6), [0.001, 1], (a, k) => ({ p: v3((s * len) / 2, r + Math.cos(a) * r * k, -Math.sin(a) * r * k), uv: [a, k * r], c: new THREE.Color(0x8a5a36) }), { closed: true, flip: s > 0 });
      if (hi) { t.tube(m.hide, range(0, 1, 26).map((k) => v3(s * (len / 2 + 0.004), r + Math.cos(k * 15) * r * (0.12 + k * 0.82), Math.sin(k * 15) * r * (0.12 + k * 0.82))), 0.007, X, c.clone().multiplyScalar(1.2), { sides: 4 }); t.coil(v3(s * len * 0.28, r, 0), X, r * 1.01, 3, 0.011, seed + s); }
    }
  });
}
