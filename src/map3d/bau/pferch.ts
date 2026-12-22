// Pferch (Epoche 2, r_pen): Gehege für die Ziegen. Hoher Flechtzaun um den mit Stroh gestreuten Auslauf, hinten ein bogenförmiger Stall mit
// Strohdach und Lehmrückwand, davor zwei Futterraufen, Wasser- und Korntrog, ein Schattenbaum, ein Kletterfelsen mit Rampe und ein kleiner Pferch für die Zicklein. Vorn das Gattertor unter gehörnten
// Schädeln, daneben Heuhaufen, Spannrahmen für die Felle und Melkplatz. Die Tiere selbst kommen mit Phase 6.8.
// Alles in Metern (Fußabdruck 10,9 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { daubDots, daubStripe, daubWall, jung, lashing, log, POLE, pot, SPLIT, stalk, thatch, wattle, WITHY, type Ctx, type WallSurface } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, flicker, torch, torchFlames } from './krieger';
import { torchGlow } from './lager';
import { haystack, litter, trough, WATER } from './landbau';
import { bush, leafTree, tracks } from './natur';
import { frame, pick, pol, range, shade, soft, TAU, v3 } from './teile';
import { basket, BONE, boulder, dressYard, hide, OCHRE, overLog, pouch, seat, STRAW, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

const R = 10.9;
const rim = (a: number) => 10.5 + 0.15 * Math.sin(a * 5 + 1) + (soft(Math.cos(a) * 6 + 10, Math.sin(a) * 6 + 10, 581) - 0.5) * 0.6;
const C = v3(-0.7, 0, -0.95), PR = 8.8, H = 1.2, GATE = 0.12, GATE_W = 0.125;
/** Punkt im Gehege: Winkel um die Mitte `C`, Abstand. */
const at = (a: number, r: number, y = 0) => pol(a, r, y).add(C);
const HAY = v3(7.0, 0, 6.2), FLAG = v3(2.5, 0, 8.9), TORCHES = [v3(-1.25, 0, 8.9), v3(1.75, 0, 8.9)];
const SHADE = v3(2.9, 0, -0.6), KIDS = v3(-5.2, 0, 2.1);
const GOATS: Array<[number, number, number]> = [[0xf4ead6, 0xc9a37c, 0xe0c8a4], [0xb9835a, 0xf0dfc0, 0x7a5236], [0x8a7264, 0xefe2cc, 0x5c4a40]];
// Stall: Bogen entlang der Rückseite, First bei `RIDGE`
const S0 = Math.PI - 0.72, S1 = Math.PI + 0.72, RIDGE = 7.7, BACK = 8.85, FRONT = 6.4, TOP = 3.25;

// ── Zaun und Tor ────────────────────────────────────

function goatSkull(t: UrzeitBuilder, size: number) {
  const { b, m, hi } = t, bone = new THREE.Color(BONE), dark = new THREE.Color(0x3b2c22), prof = [[0.12, 0.01, 0.01], [0.1, 0.075, 0.06], [0.02, 0.1, 0.085], [-0.08, 0.085, 0.075], [-0.2, 0.052, 0.055], [-0.31, 0.04, 0.04], [-0.34, 0.005, 0.01]];
  b.within(new THREE.Matrix4().makeScale(size, size, size), () => {
    b.grid(m.stone, range(0, TAU, hi ? 16 : 6), hi ? [6, 5, 4, 3, 2, 1, 0] : [6, 4, 2, 0], (a, k) => ({ p: v3(Math.sin(a) * prof[k][1], prof[k][0], 0.03 + Math.cos(a) * prof[k][2]), uv: [a * 0.2, prof[k][0]], c: bone, s: 0.9 + 0.1 * Math.cos(a) }), { closed: true });
    for (const s of [-1, 1]) {
      // Hörner schwingen weit nach hinten und außen, mit Wachstumsringen
      const n = hi ? 20 : 4;
      t.tube(m.stone, range(0, 1, n).map((k) => v3(s * (0.045 + 0.3 * k * k), 0.1 + 0.5 * Math.sin(k * 1.9), 0.02 - 0.42 * k * k)), (k) => 0.045 * (1 - k * 0.92) * (hi && Math.round(k * n) % 2 ? 1.14 : 1), v3(1, 0, 0), new THREE.Color(0x9a7c58), { sides: hi ? 8 : 4, vScale: 2 });
      if (hi) b.blob(m.stone, v3(s * 0.082, 0.0, 0.075), 0.026, 0.03, 0.022, dark, 3, 1, 0, 9, 5);
    }
  });
}

/** Flechtzaun mit starken Pfosten, oben ein Handlauf. */
function buildFence(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, a0 = GATE + GATE_W, a1 = GATE - GATE_W + TAU, L = (a1 - a0) * PR, n = Math.round(L / 1.02), rows = hi ? Math.round(H / 0.105) : 1, path = (k: number) => at(lerp(a0, a1, k), PR), out = (k: number) => pol(lerp(a0, a1, k), 1, 0);
  for (const f of [-1, 1]) b.grid(m.wood, range(0, 1, hi ? n * 5 : Math.ceil(n * 0.8)), hi ? range(0, rows, rows * 2) : [0, rows], (k, y) => {
    const w = hi ? Math.sin(k * n * 2 * Math.PI + Math.PI / 2 + Math.floor(y) * Math.PI) * Math.sin((y % 1) * Math.PI) : 0;
    return { p: path(k).addScaledVector(out(k), f * 0.026 + w * 0.05).setY(0.03 + (y / rows) * H * (1 + 0.03 * Math.sin(k * 61))), uv: [y * 0.05, k * L], c: shade(WITHY[(Math.floor(y) * 3 + 1) % 4], Math.floor(y) + (hi ? 0 : 5), 0.12), s: hi ? 1 + f * w * 0.15 - (y % 1 === 0 ? 0.42 : 0) : 0.95 };
  }, { flip: f > 0 });
  for (let i = 0; i <= n; i += hi ? 1 : 3) { const p = path(i / n), h = H + 0.22 + hash01(i) * 0.12; log(x, p.clone().setY(-0.05), p.clone().setY(h), 0.075, 0.066, POLE, 80000 + i, 0.014); if (hi && i % 2) t.coil(p.clone().setY(H + 0.03), v3(0, 1, 0), 0.072, 3, 0.014, i); }
  for (let i = 0; i < n; i += hi ? 1 : 3) log(x, path(i / n).addScaledVector(out(i / n), -0.09).setY(H + 0.05), path(Math.min(1, (i + (hi ? 1.1 : 3)) / n)).addScaledVector(out(Math.min(1, (i + (hi ? 1.1 : 3)) / n)), -0.09).setY(H + 0.04), 0.036, 0.032, POLE, 80100 + i, 0.012);
  // Felle hängen über dem Zaun
  for (const [i, a] of [-0.5, 0.42, -0.95, 1.5].entries()) t.b.within(frame(at(a, PR - 0.02, H + 0.02), a), () => hide(t, 0.56, 0.72, GOATS[i % 3], 80200 + i, { hairs: 900, ties: false, warp: overLog(0.12) }));

  // Tor: zwei Pfosten, Querbalken mit Schädeln, Gatter steht einen Spalt offen
  const pa = at(GATE - GATE_W, PR), pb = at(GATE + GATE_W, PR), d = pb.clone().sub(pa).normalize(), W = pa.distanceTo(pb), face = Math.atan2(-d.z, d.x);
  for (const [i, p] of [pa, pb].entries()) { log(x, p.clone().setY(-0.05), p.clone().setY(2.5), 0.125, 0.105, POLE, 80300 + i, 0.012); if (hi) for (const y of [1.45, 1.6]) t.coil(p.clone().setY(y), v3(0, 1, 0), 0.118, 3, 0.018, y * 9 + i); }
  log(x, pa.clone().addScaledVector(d, -0.45).setY(2.36), pb.clone().addScaledVector(d, 0.45).setY(2.4), 0.09, 0.08, POLE, 80310, 0.012, 'both');
  for (const p of [pa, pb]) lashing(x, p.clone().setY(2.38), d, 0.125, 80320 + p.x, 6);
  b.within(frame(pa.clone().lerp(pb, 0.5).add(v3(0, 2.44, 0.14)), face), () => goatSkull(t, 1.25));
  for (const p of [pa, pb]) b.within(frame(p.clone().add(v3(0, 1.98, 0.13)), face, -0.05), () => goatSkull(t, 0.72));
  b.within(frame(pa.clone().setY(0), face - 0.5), () => {
    const w = W - 0.24;
    for (const px of [0.14, w]) log(x, v3(px, 0.06, 0), v3(px, 1.34, 0), 0.05, 0.045, POLE, 80330 + px, 0.012, 'both');
    if (hi) wattle(x, (s, y, off) => v3(s, y, off), 0.14, w, 0.16, 1.18, 0.3, 0.024, 80340, 2.4); else b.quad(m.wood, v3(0.14, 0.14, 0.02), v3(w, 0.14, 0.02), v3(w, 1.18, 0.02), v3(0.14, 1.18, 0.02), shade(WITHY[0], 3));
    log(x, v3(0.1, 0.2, 0.07), v3(w, 1.16, 0.07), 0.036, 0.032, POLE, 80350, 0.012, 'both');
    if (hi) for (const y of [0.3, 1.1]) t.coil(v3(0.06, y, 0), v3(0, 1, 0), 0.13, 3, 0.018, y * 7);
  });
}

// ── Stall ───────────────────────────────────────────

function buildStable(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, arc = S1 - S0, L = arc * RIDGE;
  // Rückwand und Giebel; `s` läuft von außen gesehen nach rechts
  const back: WallSurface = (s, y, off = 0) => at(lerp(S0, S1, s / L), BACK - 0.42 + off, y);
  const win = [0.12, 0.31, 0.5, 0.69, 0.88].map((k) => ({ s: L * k, y: 0.75, w: 0.4, h: 0.34 }));
  const off = (s: number) => win.some((q) => Math.abs(s - q.s) < 0.36);
  daubWall(x, back, { s0: 0, s1: L, top: 1.5, seed: 81000, holes: win, posts: 1.4, cell: 0.28, dado: [0.36, 0xb5482c], bare: hi ? [{ s: L * 0.35, y: 0.75, rs: 0.36, ry: 0.32 }] : [] });
  // Innenseiten: glatter Lehm, unten dunkler vom Vieh
  const inner = new THREE.Color(0xdcae78);
  b.grid(x.m.daub, range(S0, S1, hi ? 30 : 8), hi ? [0, 0.35, 0.8, 1.5] : [0, 1.5], (a, y) => ({ p: at(a, BACK - 0.7, y), uv: [a * 3, y * 0.7], c: inner, s: 0.7 + 0.3 * smoothstep(y, 0, 0.8) }), { flip: true, skip: (a, y) => hi && y > 0.8 && y < 1 && off(((a - S0) / arc) * L) });
  daubStripe(x, back, 0.1, L - 0.1, 1.24, 0.05, OCHRE, off, 0.07, 0.24);
  daubDots(x, back, 0.1, L - 0.1, 0.55, 0.035, 0.22, 0x6a4030, off);
  for (const [i, a] of [S0, S1].entries()) {
    const o = pol(a, 1, 0), lo = FRONT + 0.75, gable: WallSurface = (s, y, k = 0) => at(a, i ? lo + s : BACK - 0.42 - s, y).addScaledVector(v3(o.z, 0, -o.x), (i ? 1 : -1) * k), w = BACK - 0.42 - lo;
    daubWall(x, gable, { s0: 0, s1: w, top: (s) => { const r = i ? lo + s : BACK - 0.42 - s; return r > RIDGE ? lerp(TOP - 0.2, 1.5, (r - RIDGE) / (BACK - 0.42 - RIDGE)) : lerp(TOP - 0.2, 2.55, (RIDGE - r) / (RIDGE - lo)); }, seed: 81100 + i * 40, cell: 0.28, dado: [0.36, 0xb5482c] });
    b.grid(x.m.daub, [lo, RIDGE, BACK - 0.7], [0, 1], (r, k) => ({ p: at(a, r, k * (r === RIDGE ? TOP - 0.2 : r > RIDGE ? 1.5 : 2.55)).addScaledVector(v3(o.z, 0, -o.x), i ? -0.14 : 0.14), uv: [r * 0.7, k * 2], c: inner, s: 0.7 + 0.3 * k }), { flip: !i });
  }
  // Pfosten vorn und unter dem First
  const N = 8;
  for (let i = 0; i <= N; i++) {
    const a = lerp(S0 + 0.05, S1 - 0.05, i / N), p = at(a, FRONT + 0.32), q = at(a, RIDGE);
    log(x, p.clone().setY(-0.05), p.clone().setY(2.0), 0.095, 0.082, POLE, 81200 + i, 0.014);
    if (i % 2) log(x, q.clone().setY(-0.05), q.clone().setY(TOP - 0.1), 0.1, 0.085, POLE, 81210 + i, 0.014);
    log(x, at(a, FRONT - 0.08, 1.84), at(a, RIDGE + 0.05, TOP - 0.02), 0.052, 0.048, POLE, 81220 + i, 0.01);
    log(x, at(a, BACK + 0.02, 1.38), at(a, RIDGE - 0.05, TOP - 0.02), 0.052, 0.048, POLE, 81230 + i, 0.01);
    if (i < N) { const e = lerp(S0 + 0.05, S1 - 0.05, (i + 1) / N); log(x, p.clone().setY(1.98), at(e, FRONT + 0.32, 1.99), 0.075, 0.07, POLE, 81240 + i, 0.012, 'both'); lashing(x, p.clone().setY(1.95), pol(a + Math.PI / 2, 1, 0), 0.105, 81250 + i, 5); log(x, q.clone().setY(TOP - 0.1), at(e, RIDGE, TOP - 0.1), 0.07, 0.065, POLE, 81260 + i, 0.012); }
  }
  // Zwei Strohflächen im Bogen: vorn zum Auslauf, hinten nach außen
  const A0 = S0 - 0.07, A1 = S1 + 0.07, sag = (k: number) => 0.1 * Math.sin(clamp(k, 0, 1) * Math.PI);
  const Lf = (A1 - A0) * FRONT, Lb = (A1 - A0) * BACK, o = { closed: false, courses: 4, thick: 0.17, density: 0.42, cell: 0.24 };
  thatch(x, (s, k) => at(lerp(A1, A0, s / Lf), lerp(FRONT - 0.14, RIDGE, k), lerp(1.86, TOP, k) - sag(k)), { ...o, S: Lf, run: 1.95, seed: 81300, density: 0.6 });
  thatch(x, (s, k) => at(lerp(A0, A1, s / Lb), lerp(BACK + 0.05, RIDGE, k), lerp(1.42, TOP, k) - sag(k)), { ...o, S: Lb, run: 2.15, seed: 81400 });
  // First: zwei Strohwülste im Bogen mit gekreuzten Reitern
  const spine = (k: number, y: number) => at(lerp(A0 - 0.02, A1 + 0.02, k), RIDGE, TOP + y);
  for (const [r, y] of [[0.17, 0.12], [0.1, 0.24]]) t.tube(m.straw, range(0, 1, hi ? 40 : 8).map((k) => spine(k, y)), (k) => r * (hi ? 1 + (hash01(k * 31) - 0.5) * 0.12 : 1), v3(0, 1, 0), (k) => pick(STRAW, Math.floor(k * 24)), { sides: hi ? 10 : 5, vScale: 0.8 });
  for (let i = 0; i < (hi ? 11 : 4); i++) { const a = lerp(A0, A1, (i + 0.5) / (hi ? 11 : 4)), tan = pol(a + Math.PI / 2, 0.035, 0); for (const s of [-1, 1]) log(x, at(a, RIDGE + s * 0.52, TOP - 0.24).addScaledVector(tan, s), at(a, RIDGE - s * 0.26, TOP + 0.56).addScaledVector(tan, s), 0.038, 0.028, POLE, 81500 + i * 2 + s, 0.012, hi ? 'both' : 'none'); lashing(x, at(a, RIDGE, TOP + 0.32), pol(a + Math.PI / 2, 1, 0), 0.07, 81520 + i, 4); }
  if (hi) for (const e of [0, 1]) for (let i = 0; i < 60; i++) { const s = 81530 + i * 3 + e * 300, p = spine(e, 0.14 + (hash01(s) - 0.5) * 0.24), a = e ? A1 : A0, dd = pol(a + (e ? 1 : -1) * Math.PI / 2, 1, (hash01(s + 1) - 0.4) * 0.5).normalize(); stalk(x, p, p.clone().addScaledVector(dd, 0.16 + hash01(s + 2) * 0.12), v3(0, 1, 0), pol(a, 1, 0.3).normalize(), 0.02, pick(STRAW, s), 0.8, 1.1); }
  // Dicke Einstreu, Trennwände, Heu an der Rückwand
  b.grid(m.straw, range(S0 + 0.04, S1 - 0.04, hi ? 56 : 10), range(FRONT + 0.1, BACK - 0.5, hi ? 12 : 2), (a, r) => ({ p: at(a, r, 0.03 + smoothstep(r, FRONT + 0.1, FRONT + 0.7) * (0.1 + 0.2 * soft(a * 12 + 20, r * 1.8 + 20, 583))), uv: [a * 7, r], c: pick(STRAW, Math.floor(a * 34) + Math.floor(r * 4) * 7).multiplyScalar(0.92) }), { flip: true });
  litter(t, x, 340, (i) => at(lerp(S0 + 0.08, S1 - 0.08, hash01(i * 3)), lerp(FRONT + 0.4, BACK - 0.7, hash01(i * 3 + 1)), 0.14), 81600, 0.36);
  for (const k of [0.25, 0.5, 0.75]) { const a = lerp(S0, S1, k); for (const r of [FRONT + 0.55, BACK - 0.6]) log(x, at(a, r, 0), at(a, r, 1.15), 0.055, 0.05, POLE, 81900 + r + k, 0.012); if (hi) wattle(x, (s, y, q) => at(a, FRONT + 0.55 + s, y).addScaledVector(pol(a + Math.PI / 2, 1, 0), q), 0, BACK - FRONT - 1.15, 0.12, 0.98, 0.3, 0.024, 81910 + k * 10, 2.4); else for (const f of [-1, 1]) { const p = at(a, FRONT + 0.55), q = at(a, BACK - 0.6); if (f < 0) b.quad(m.wood, p, q, q.clone().setY(1), p.clone().setY(1), shade(WITHY[1], 2)); else b.quad(m.wood, q, p, p.clone().setY(1), q.clone().setY(1), shade(WITHY[1], 2)); } }
}

// ── Futterstellen und Kletterfelsen ─────────────────

/** Heuraufe: V aus Sprossen, darin Heu. */
function hayRack(t: UrzeitBuilder, x: Ctx, local: THREE.Matrix4, L: number, seed: number) {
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

function buildRocks(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  // Ziegen klettern gern: drei Felsen, eine Rampe mit Trittleisten und ein Balken zum Balancieren
  b.within(frame(at(-2.05, 4.9), 0.75), () => {
    boulder(t, v3(0, 0.62, 0), 0.98, 0.86, 0.85, 82000, { moss: 0.5 });
    boulder(t, v3(1.02, 0.3, 0.52), 0.66, 0.5, 0.6, 82011, { moss: 0.3, ry: 1 });
    boulder(t, v3(-0.75, 0.26, 0.82), 0.52, 0.42, 0.5, 82022, { moss: 0.6, ry: 2 });
    b.within(frame(v3(0.15, 1.38, 0.1)), () => boulder(t, v3(0, 0, 0), 0.6, 0.3, 0.52, 82033, { tint: 0xe2c698 }));
    const p = v3(0.2, 0.03, 2.5), q = v3(0.1, 1.28, 0.5), d = q.clone().sub(p);
    for (const s of [-1, 0, 1]) b.beam(m.wood, p.clone().add(v3(s * 0.2, 0, 0)), q.clone().add(v3(s * 0.2, 0, 0)), 0.185, 0.06, shade(SPLIT, s + 3, 0.12));
    for (let i = 1; i < (hi ? 9 : 4); i++) { const c = p.clone().addScaledVector(d, i / (hi ? 9 : 4)).add(v3(0, 0.05, 0.02)); log(x, c.clone().add(v3(-0.31, 0, 0)), c.clone().add(v3(0.31, 0, 0)), 0.024, 0.022, POLE, 82100 + i, 0.01, 'both'); }
  });
  // Balken hinüber zu einem Holzklotz
  const base = at(-2.05, 4.9), from = base.clone().add(v3(1.2, 0.86, 0.35)), to = base.clone().add(v3(3.1, 0.66, 0.9));
  log(x, from, to, 0.12, 0.1, POLE, 82120, 0.012, 'both');
  t.log(to.clone().setY(-0.04).add(v3(-0.05, 0, 0)), to.clone().setY(0.58).add(v3(-0.05, 0, 0)), 0.3, 0.28, { mat: m.bark, tint: shade(0xb98a62, 5), seed: 82130, seg: 16, rings: 4 });
}

/** Kleiner Pferch für die Zicklein: niedriger Flechtzaun mit Schlupfloch, darin ein Strohnest unter einem Schutzdach. */
function buildKids(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, r = 1.75, a0 = 1.95, a1 = a0 + TAU - 0.55, L = (a1 - a0) * r, on = (s: number, y: number, off = 0) => pol(a0 + s / r, r + off, y);
  b.within(frame(KIDS), () => {
    if (hi) wattle(x, on, 0, L, 0.06, 0.66, 0.4, 0.024, 85000, 2.4);
    else for (const f of [-1, 1]) b.grid(m.wood, range(0, L, 10), [0.03, 0.66], (s, y) => ({ p: on(s, y, f * 0.03), uv: [y, s], c: shade(WITHY[1], 2), s: 0.9 }), { flip: f > 0 });
    for (let i = 0, n = 10; i <= n; i += hi ? 1 : 2) { const p = on((L * i) / n, 0); log(x, p.clone().setY(-0.04), p.clone().setY(0.8), 0.05, 0.042, POLE, 85100 + i, 0.012); }
    b.grid(m.straw, range(0, TAU, hi ? 24 : 8), [0.001, 0.5, 0.8, 1], (a, k) => ({ p: v3(-0.45 + Math.sin(a) * k * 0.85, 0.03 + 0.14 * (1 - k * k) + (hi ? 0.05 * hash01(Math.floor(a * 9) + k * 7) : 0), -0.35 + Math.cos(a) * k * 0.75), uv: [k * 2, a], c: pick(STRAW, Math.floor(a * 5) + k * 9) }), { closed: true, flip: true });
    // Schutzdach auf vier Pfosten
    for (const [px, pz, h] of [[-1.15, -1.0, 0.95], [0.25, -1.0, 0.95], [-1.15, 0.3, 1.3], [0.25, 0.3, 1.3]]) log(x, v3(px, -0.04, pz), v3(px, h, pz), 0.045, 0.04, POLE, 85200 + px * 9 + pz, 0.012);
    thatch(x, (s, k) => v3(0.45 - s, lerp(0.97, 1.36, k), lerp(-1.25, 0.5, k)), { closed: false, courses: 2, thick: 0.1, density: 0.4, cell: 0.24, S: 1.8, run: 1.8, seed: 85300 });
  });
}

function buildYard(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  hayRack(t, x, frame(at(1.05, 5.4), -0.5), 2.3, 83000);
  hayRack(t, x, frame(at(2.9, 3.4), 0.2), 2.3, 83800);
  b.within(frame(at(0.55, 6.9), 0.55), () => trough(t, 2.3, 0.3, 83200, WATER));
  b.within(frame(at(-0.36, 6.6), -0.36), () => trough(t, 1.9, 0.22, 83210, 0xf0c860, 0.8));
  // Schattenbaum mit benagter Rinde, darunter ein Ring aus Steinen
  leafTree(t, SHADE, hi ? 5.4 : 4.8, 2.1, 83900, { leaves: 2000, farLeaves: 260 });
  for (let i = 0; i < 7; i++) boulder(t, pol(i * 0.9 + 0.3, 0.72, 0.1).add(SHADE), 0.24, 0.18, 0.2, 83920 + i, { moss: 0.4 });
  buildKids(t, x);
  buildRocks(t, x);
  litter(t, x, 560, (i) => { const a = hash01(i * 3) * TAU, r = Math.sqrt(hash01(i * 3 + 1)) * (PR - 0.35); return at(a, r); }, 83300, 0.34);
  for (const [i, [a0, a1]] of ([[0.1, 0.9], [0.1, -1.0], [2.6, 0.7]] as const).entries()) tracks(t, (k) => at(lerp(a0, a1, k), lerp(8.1, i === 2 ? 2.4 : 3.4, k) + 0.3 * Math.sin(k * 6)), 14, 83400 + i * 20);

  // Draußen rechts: Heuhaufen mit Holzgabel
  haystack(t, x, HAY, 1.12, 2.35, 84000);
  const fork = HAY.clone().add(v3(-1.35, 0.02, 1.35)), tip = HAY.clone().add(v3(-0.8, 1.5, 0.7));
  log(x, fork, tip, 0.028, 0.025, POLE, 84100, 0.012); for (const s of [-1, 0, 1]) log(x, fork.clone().add(v3(0, 0.36, 0)).lerp(tip, -0.02), fork.clone().add(v3(s * 0.13, 0.0, s * 0.09)), 0.018, 0.01, POLE, 84105 + s, 0.02);
  // Links vorn: Spannrahmen mit Fell, darunter Schaber und Beutel
  b.within(frame(v3(-4.7, 0, 8.05), -0.5), () => {
    for (const s of [-1, 1]) { log(x, v3(s * 0.82, -0.04, 0.1), v3(s * 0.8, 1.98, -0.12), 0.05, 0.043, POLE, 84200 + s, 0.012); for (const y of [0.3, 1.8]) lashing(x, v3(s * 0.81, y, 0), v3(0, 1, 0), 0.07, 84210 + s + y, 4); }
    for (const y of [0.3, 1.8]) log(x, v3(-0.98, y, 0.08 - y * 0.1), v3(0.98, y, 0.08 - y * 0.1), 0.042, 0.038, POLE, 84220 + y, 0.01, 'both');
    b.within(frame(v3(0, 1.06, 0.03), 0, -0.1), () => hide(t, 0.66, 0.64, GOATS[1], 84230, { hairs: 2200 }));
  });
  pouch(t, v3(-3.75, 0.01, 8.6), 0.34, 84240, 0xe2b57c);
  // Melkplatz neben dem Tor
  b.within(frame(v3(-2.35, 0, 8.75), 0.3), () => { for (let i = 0; i < 3; i++) { const p = pol(i * 2.1, 0.16, 0); log(x, p, p.clone().multiplyScalar(0.7).setY(0.34), 0.026, 0.024, POLE, 84300 + i, 0.01); } t.log(v3(0, 0.33, 0), v3(0, 0.4, 0), 0.2, 0.2, { mat: m.bark, tint: shade(0xc49a72, 4), seed: 84310, seg: 14, rings: 1 }); });
  pot(x, 'jug', 'cream', v3(-1.95, 0.01, 9.1), 0.44, 84320, { handles: 1 }); pot(x, 'bowl', 'red', v3(-2.75, 0.01, 9.15), 0.16, 84321); pot(x, 'jar', 'band', v3(-2.95, 0.01, 8.8), 0.5, 84322);
  // Rechts vorn: Körbe mit Korn, Sitzstamm
  b.within(frame(v3(3.7, 0.01, 8.6), 0), () => { basket(t, 0.3, 0.32, 84400, false, 0xf2c860, false); b.lathe(m.stone, [[0.27, 0.27], [0.15, 0.35], [0.001, 0.38]], hi ? 16 : 18, (a) => pick([0xf4cc6c, 0xe6b450], Math.floor(a * 3))); });
  seat(t, v3(3.6, 0, 9.3), 0.35, 1.0, 0.17, 84410);
  log(x, FLAG.clone().setY(-0.05), FLAG.clone().setY(3.1), 0.075, 0.055, POLE, 84500, 0.01);
  TORCHES.forEach((p, i) => torch(t, p, 84510 + i * 5));
  for (const [i, [a, r]] of ([[1.75, 9.7], [2.05, 9.9], [4.35, 10.0], [3.85, 10.0], [5.1, 10.0]] as const).entries()) bush(t, pol(a, r, 0), 0.48, 0.65, 84600 + i * 40, { leaves: hi ? 260 : 0, fruit: i % 2 ? [0xd0303a] : undefined, fruits: 8 });
  for (const [i, [a, r]] of ([[1.9, 10.1], [2.5, 10.1], [4.5, 10.1]] as const).entries()) boulder(t, pol(a, r, 0.12), 0.36, 0.3, 0.32, 84700 + i, { moss: 0.9 });
}

/** Eine Fassung des Pferchs; Banner und Flammen sind eigene, bewegte Gruppen. */
export function pferchModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far), x = jung(t);
  t.stones = [8, 5];
  yard(t, R, rim, (px, z, c) => {
    const r = Math.hypot(px - C.x, z - C.z);
    c.lerp(new THREE.Color(0xd8b878), 0.45 * smoothstep(PR - r, 0, 1.4) * soft(px * 1.6 + 30, z * 1.6 + 30, 584)); // eingetretenes Stroh
    c.lerp(new THREE.Color(0xe2c794), 0.45 * Math.exp(-Math.pow((px - 0.1) / 0.7, 2)) * smoothstep(z, 4, 8));
    // In den ruhigen Ecken wächst abgefressenes Gras
    const g = smoothstep(soft(px * 0.55 + 40, z * 0.55 + 40, 585), 0.5, 0.72) * smoothstep(PR - r, 0.2, 1.2) * smoothstep(r, 1.5, 3.5) * smoothstep(z, -5.5, -3.5) * smoothstep(Math.abs(px - 0.2), 0.8, 1.8);
    c.lerp(new THREE.Color(0x8fa352), 0.62 * g);
  });
  buildFence(t, x);
  buildStable(t, x);
  buildYard(t, x);
  dressYard(t, R, rim, 130, 150, (px, z) => { const r = Math.hypot(px - C.x, z - C.z); return (r > PR + 0.25 && !(Math.abs(px) < 1.2 && z > 0) && Math.hypot(px - HAY.x, z - HAY.z) > 1.2) || (r < PR - 0.4 && z > -4 && t.hi); });
  const g = t.b.build([m.soil, m.ember, x.m.ember]), q = new UrzeitBuilder(m, !far, far);
  banner(q, 0.8, 1.12, { ground: 0xf4e0b0, motif: 'goat', ink: 0x6a4030, trim: OCHRE }, 84800);
  const o = q.b.build();
  o.name = 'banner';
  o.position.copy(FLAG).add(v3(0, 2.86, 0.12));
  g.add(o);
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

/** Pferch fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. */
export function buildPferch(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'pferch-1', (far) => pferchModel(kit, far), 68);
  live(model);
  g.add(model);
  anims.push((t) => {
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    TORCHES.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  torchGlow(g, kit, daylight, TORCHES);
  return g;
}
