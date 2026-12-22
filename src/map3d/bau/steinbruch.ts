// Steinbruch (Epoche 2, r_quarry): ein angeschnittener Kalkhügel mit echter Grube. Hinten steigt die Wand in Stufen aus gebrochenen Blöcken
// hoch, oben wachsen Gras, Tannen und Büsche; im Fels stecken ein Ammonshorn, Feuersteinbänder und ein gemalter Auerochse. Vorn führt eine
// Bohlenrampe hinunter, darauf ein Schlitten am Zugseil. Unten wird ein Block mit Holzkeilen gespalten, ein Menhir liegt auf Rollen.
// Rechts schwenkt ein Hebebaum die Blöcke nach oben zu den Stapeln, links liegen Schutt und Unterstand.
// Alles in Metern (Fußabdruck 11,4 m), Vorderseite +Z, Grubensohle bei y = −3.
import * as THREE from 'three';
import { landHole } from '../boden';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { ammonite, antlerPick, blockStack, chips, FLINT, ladder, LIME, maul, rope, rubble, stoneBlock } from './fels';
import { jung, lashing, log, POLE, pot, SPLIT, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, flicker, torch, torchFlames } from './krieger';
import { planeRoof, ropeCoil, sled, torchGlow } from './lager';
import { still } from './landbau';
import { bush, fern, fir, HAZEL_LEAF, leafTree } from './natur';
import { frame, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { basket, boulder, dressYard, OCHRE, paint, peeled, pouch, seat, thatch, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

const R = 11.4;
const rim = (a: number) => 11.0 + 0.2 * Math.sin(a * 5 + 1) + (soft(Math.cos(a) * 6 + 10, Math.sin(a) * 6 + 10, 601) - 0.5) * 0.7;
/** Mitte der Grube, Sohle, Radius des Lochs im Gelände. */
const C = v3(0.4, 0, 0.7), FLOOR = -3, HOLE = 6.0;
const at = (a: number, r: number, y = 0) => pol(a, r, y).add(C);
/** Winkel zur Vorderseite, 0 … π. */
const turn = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
/** Stufen der Wand: Radius der Vorderkante, Fuß, Höhe, ab welchem Winkel sie steht, Farbe der Schicht. */
const BENCHES = [
  { r: 4.6, y: FLOOR, h: 1.55, from: 0, tone: 0xcfc6b2 },
  { r: 5.4, y: -1.45, h: 1.5, from: 0, tone: 0xe6d3aa },
  { r: 6.15, y: 0.05, h: 1.7, from: 1.3, tone: 0xd9bb84 },
  { r: 6.9, y: 1.75, h: 1.65, from: 1.72, tone: 0xf0e4c8 },
  { r: 7.65, y: 3.4, h: 1.5, from: 2.2, tone: 0xdfc594 },
];

/** Der Fels bricht nicht im Kreis: Buchten und Vorsprünge, je Stufe etwas anders. */
const bay = (a: number, j: number) => (j < 2 ? 0.24 : 0.42) * Math.sin(a * 3 + 0.6 + j * 0.35) + (j < 2 ? 0.1 : 0.24) * Math.sin(a * 7 + j * 1.9) + (j < 2 ? 0 : 0.12);

// ── Rampe ───────────────────────────────────────────

const RA = -0.36, RD = pol(RA, 1, 0), RS = v3(RD.z, 0, -RD.x), R0 = 2.7, R1 = 9.2, RW = 1.05;
/** Lage zur Rampe: Abstand von der Grubenmitte entlang der Rampe, Abstand quer dazu. */
const ramp = (x: number, z: number): [number, number] => { const p = v3(x - C.x, 0, z - C.z); return [p.dot(RD), p.dot(RS)]; };
const rampY = (s: number) => FLOOR * (1 - clamp((s - R0) / (R1 - R0), 0, 1));
const onRamp = (s: number, q: number, up = 0) => C.clone().addScaledVector(RD, s).addScaledVector(RS, q).setY(rampY(s) + up);

/** Höhe des Hügels hinter der Wand. */
function hill(a: number, r: number): number {
  const g = turn(a), step = BENCHES.slice(2).reduce((s, b, i) => s + b.h * smoothstep(g, b.from - 0.02, b.from + 0.24) * smoothstep(r - bay(a, 2 + i), b.r + 0.3, b.r + 0.5), 0);
  // läuft bis zum Rand des Platzes aus
  const p = at(a, r), k = clamp((r - 8.2) / 3.4, 0, 1), edge = smoothstep(R - 0.25 - Math.hypot(p.x, p.z), 0, 1.3);
  const side = 1 - smoothstep(r, 6.8, 9.6) * (1 - smoothstep(g, 1.75, 2.35));
  return (step + 0.55 * smoothstep(g, 2.0, 2.6) * Math.sin(k * Math.PI)) * (1 - Math.pow(k, 1.5)) * edge * side;
}
const onHill = (a: number, r: number, up = 0) => at(a, r, hill(a, r) + up);

function buildRock(t: UrzeitBuilder) {
  const { b, m, hi } = t, chalk = new THREE.Color(0xd8c7a2), dust = new THREE.Color(0xeadbb8), deep = new THREE.Color(0x9c8a6c);
  // Sohle und Kern der Wand hinter den Blöcken
  const prof: Array<[number, number]> = [[0.001, FLOOR], [1.6, FLOOR], [3.2, FLOOR], [4.8, FLOOR], [4.85, -1.5], [5.6, -1.5], [5.65, -0.05], [6.4, -0.05]];
  b.grid(m.stone, range(0, TAU, hi ? 72 : 28), range(0, prof.length - 1, prof.length - 1), (a, i) => {
    const [r0, y] = prof[i], r = r0 + (i > 2 && i < 7 ? bay(a, i < 5 ? 0 : 1) : 0), p = at(a, r), [s, q] = ramp(p.x, p.z), n = soft(p.x * 1.3 + 40, p.z * 1.3 + 40, 602), cut = i > 3 ? smoothstep(Math.abs(q), 1.2, 1.7) : 1;
    return { p: p.setY((s > 0 ? lerp(Math.min(y, rampY(s) - 0.25), y, cut) : y) + (i < 4 && hi ? (n - 0.5) * 0.1 : 0)), uv: [p.x * 0.6, p.z * 0.6 + y * 0.6], c: i < 4 ? chalk.clone().lerp(dust, n) : deep.clone().lerp(chalk, 0.3 * n) };
  }, { closed: true, flip: true });
  // Rand der Grube und Hügel
  const grass = new THREE.Color(0x7d9a48), lush = new THREE.Color(0x93ac52), earth = new THREE.Color(0xbd9a6a), pale = new THREE.Color(0xe0cfa6);
  const rs = hi ? [5.7, 6.1, 6.55, 6.75, 7.05, 7.32, 7.52, 7.8, 8.07, 8.27, 8.7, 9.2, 9.7, 10.2, 10.7, 11.2, 12.1] : [5.7, 6.55, 6.8, 7.3, 7.55, 8.05, 8.3, 9.5, 10.7, 12.1];
  b.grid(m.parts.mound, range(0, TAU, hi ? 108 : 36), rs, (a, r) => {
    const max = R - 0.04, dir = pol(a, 1, 0), dot = dir.dot(C), reach = -dot + Math.sqrt(dot * dot + max * max - C.lengthSq()), rr = Math.min(r + bay(a, r < 6 ? 1 : 2) * (1 - smoothstep(r, 8.4, 9.4)), reach), p = onHill(a, rr), h = p.y, [s, q] = ramp(p.x, p.z);
    const n = soft(p.x * 1.1 + 40, p.z * 1.1 + 40, 603), f = soft(p.x * 4 + 40, p.z * 4 + 40, 604), slope = smoothstep(rr, 7.9, 8.6) * smoothstep(h, 0.05, 0.6);
    const c = earth.clone().lerp(pale, 0.5 * f * (1 - smoothstep(rr, 6.6, 8.2))).lerp(n > 0.5 ? lush : grass, Math.max(slope, smoothstep(turn(a), 1.35, 1.9) * smoothstep(rr, 7.8, 8.6)) * (0.7 + 0.3 * f));
    const flat = h < 0.03 ? 0.012 - 0.09 * smoothstep(rr, 6.5, 7.6) : h + (hi ? (f - 0.5) * 0.12 : 0);
    const cut = s > 0 && s < R1 ? 1 - smoothstep(Math.abs(q), 1.35, 1.8) : 0;
    return { p: p.setY(flat - cut * (0.35 - rampY(s))), uv: [p.x * 0.7, p.z * 0.7], c };
  }, { closed: true, flip: true });
  // Rampe: getretene Erde mit Kalkstaub, die Flanken sind Fels
  const bed = (q: number, s: number) => {
    const r = Math.hypot(s, q), base = r < 4.7 ? FLOOR - 0.25 : r < 5.6 ? -1.5 : 0.0, k = smoothstep(Math.abs(q), RW, r > 5.6 ? 1.7 : 1.85), n = soft(s * 2 + 40, q * 2 + 40, 605);
    return { n, p: onRamp(s, q).setY(lerp(rampY(s) - 0.02, Math.max(base, rampY(s) - 1.6), k) + 0.02 + (hi ? (n - 0.5) * 0.08 * (1 - smoothstep(s, R1 - 0.6, R1)) : 0) - 0.05 * smoothstep(s, R1, R1 + 0.5)) };
  };
  const along = range(R1 + 0.5, R0 - 0.9, hi ? 34 : 12);
  b.grid(m.parts.mound, range(-1.12, 1.12, hi ? 8 : 2), along, (q, s) => { const { n, p } = bed(q, s); return { p, uv: [q * 0.7, s * 0.7], c: earth.clone().lerp(pale, 0.35 + 0.4 * n) }; });
  for (const f of [-1, 1]) b.grid(m.stone, range(f > 0 ? 1.1 : -1.95, f > 0 ? 1.95 : -1.1, hi ? 7 : 3), along, (q, s) => { const { n, p } = bed(q, s); return { p, uv: [s * 0.6, p.y * 0.6 + q * 0.3], c: chalk.clone().lerp(deep, 0.6 * n).lerp(earth, 0.75 * smoothstep(p.y, -0.3, 0)) }; });
}

/** Die Wand: Blöcke in Schichten, jeder etwas anders tief, dazwischen Feuersteinknollen. */
function buildWall(t: UrzeitBuilder) {
  const { b, m, hi } = t, inward = (a: number) => a + Math.PI;
  BENCHES.forEach((B, j) => {
    const n = Math.round((TAU * B.r) / 1.22);
    for (let i = 0; i < n; i++) {
      const s = 600000 + j * 1000 + i * 13, a = ((i + (j % 2) * 0.5 + (hash01(s) - 0.5) * 0.24) / n) * TAU, w = ((TAU * B.r) / n) * (1.06 + hash01(s + 1) * 0.16), p = at(a, B.r), [along, q] = ramp(p.x, p.z);
      if (turn(a) < B.from || (along > 0 && Math.abs(q) < 1.45 + w / 2)) continue;
      // Tafel mit Ammonshorn bzw. Malerei: ein großer, glatter Block
      const front = j === 1 && turn(a) < BENCHES[2].from + 0.15, back = front ? hash01(s + 2) * 0.2 : hash01(s + 2) * 0.42 - 0.24, two = hash01(s + 3) > 0.4, cut = two ? 0.35 + hash01(s + 4) * 0.3 : 1, end = j > 1 && turn(a) < B.from + 0.2 ? 0.55 + hash01(s + 9) * 0.25 : 1;
      let y = B.y;
      for (const [e, part] of (two ? [cut, 1 - cut] : [1]).entries()) {
        const h = B.h * part * (e || !two ? (front ? 0.98 : 0.82 + hash01(s + 5) * 0.34) : 1) * end * (front ? 0.9 : 1), d = front ? 0.5 : 1.3, off = back + bay(a, j) + (e ? hash01(s + 6) * 0.16 : 0), tone = shade(B.tone, s + e, 0.08).lerp(new THREE.Color(LIME[Math.floor(hash01(s + 7 + e) * 4)]), 0.35);
        stoneBlock(t, frame(at(a, B.r + off + d / 2, y + h / 2), inward(a) + (hash01(s + 8 + e) - 0.5) * 0.12), w, h + 0.03, d, tone, s + e, {
          rough: 0.075, round: 0.07, open: true, cell: 0.42,
          paint: hi ? (q3, c) => { c.multiplyScalar(0.93 + 0.13 * Math.sin((q3.y + y) * 9 + hash01(s) * 0.8) * 0.5); if (j > 1 && q3.y > h * 0.4 && e === (two ? 1 : 0)) c.lerp(new THREE.Color(0x93a557), 0.45 * soft(q3.x * 3 + 40, q3.z * 3 + 40 + s, 606)); } : undefined,
        });
        y += h - 0.01;
      }
      if (hi && j === 3) for (let e = 0; e < 2; e++) { const f = at(a + (hash01(s + 20 + e) - 0.5) * 0.16, B.r + back + bay(a, j) - 0.03, B.y + B.h * (0.62 + hash01(s + 22 + e) * 0.07)); b.within(frame(f, inward(a)), () => b.blob(m.stone, v3(0, 0, 0), 0.1 + hash01(s + 24 + e) * 0.08, 0.06, 0.09, shade(FLINT, s + e, 0.14), s + e, 0.9, 0.1, 9, 6)); }
    }
  });
  // Zwei Schautafeln, vor die Wand gesetzt
  const panel = (a: number, j: number, w: number, h: number, tint: number, seed: number, fn: () => void) => { const B = BENCHES[j]; b.within(frame(at(a, B.r - 0.2 + bay(a, j), B.y + h / 2), inward(a)), () => { stoneBlock(t, frame(v3(0, 0, -0.35)), w, h, 0.9, new THREE.Color(tint), seed, { rough: 0.03, round: 0.1 }); b.within(frame(v3(0, 0, 0.115)), fn); }); };
  panel(Math.PI + 0.3, 2, 1.9, 1.62, 0xe6d0a0, 610, () => ammonite(t, 0.68, 611));
  panel(Math.PI - 0.52, 3, 2.3, 1.55, 0xf4ead2, 612, () => { paint(t, 'aurochs', 1.55, (x, y) => v3(x, y + 0.02, 0.012), () => v3(0, 0, 1), OCHRE); if (!hi) b.quad(m.stone, v3(-0.6, -0.3, 0.02), v3(0.5, -0.3, 0.02), v3(0.8, 0.25, 0.02), v3(-0.6, 0.3, 0.02), new THREE.Color(OCHRE)); });
}

function buildCrown(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  fir(t, onHill(Math.PI - 0.55, 9.1, -0.1), 4.3, 1.35, 62000);
  fir(t, onHill(Math.PI + 0.52, 9.4, -0.1), 3.5, 1.15, 62100);
  fir(t, onHill(Math.PI + 0.98, 9.3, -0.1), 2.7, 0.95, 62200);
  leafTree(t, onHill(Math.PI + 0.06, 9.3, -0.1), 3.9, 1.5, 62300, { leaves: 1300, farLeaves: 130, tones: HAZEL_LEAF });
  for (const [i, [a, r, w, h]] of ([[2.05, 8.7, 0.62, 0.8], [2.4, 9.7, 0.75, 0.9], [-2.05, 9.0, 0.65, 0.85], [-2.75, 10.2, 0.7, 0.85], [2.9, 10.5, 0.7, 0.8], [-1.62, 8.6, 0.5, 0.65]] as const).entries()) bush(t, onHill(a, r, -0.08), w, h, 62400 + i * 50, { leaves: hi ? 330 : 0, fruit: i % 3 === 1 ? [0xd0303a] : undefined, fruits: 10 });
  for (const [i, [a, r, s]] of ([[2.25, 10.4, 0.7], [-2.35, 10.6, 0.65], [2.65, 9.0, 0.5], [-1.75, 9.9, 0.6], [1.75, 9.7, 0.7], [3.1, 11.0, 0.6], [-2.9, 8.9, 0.45]] as const).entries()) boulder(t, onHill(a, r, s * 0.2), s, s * 0.7, s * 0.85, 62700 + i, { moss: 1 });
  // Gras hängt über die Kante, Farn in den Stufen
  for (let i = 0; i < 230; i += hi ? 1 : 7) {
    const s = 62800 + i * 3, a = 1.5 + hash01(s) * (TAU - 3), g = turn(a), top = g > 2.32 ? 8.15 : g > 1.85 ? 7.4 : 6.65, p = onHill(a, top + Math.pow(hash01(s + 1), 1.6) * 3.2, -0.03), f = hash01(s + 2);
    b.within(frame(v3(0, p.y, 0)), () => tuft(b, m.parts, p.x, p.z, 0.2 + hash01(s + 1) * 0.2, i * 9, f > 0.92 ? 0xe0503a : f > 0.8 ? 0xfaf4e4 : f > 0.74 ? 0x8a8ce8 : undefined));
  }
  for (let i = 0; i < 9; i++) { const j = 2 + (i % 3), B = BENCHES[j], a = Math.PI + (hash01(i + 628) - 0.5) * 2 * (Math.PI - B.from - 0.3); fern(t, at(a, B.r + 0.45, B.y + B.h), 0.38, 62900 + i * 5); }
}

// ── Arbeit in der Grube ─────────────────────────────

function buildPit(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, F = FLOOR + 0.03;
  // Bohlen auf der Rampe, Schlitten mit Block, Zugseile zur Winde
  for (let s = R0 + 0.35; s < R1 - 0.3; s += hi ? 0.42 : 0.84) { const k = Math.round(s * 50); log(x, onRamp(s, -RW - 0.08 - hash01(k) * 0.14, 0.05), onRamp(s, RW + 0.08 + hash01(k + 1) * 0.14, 0.05), 0.075, 0.07, k % 3 ? POLE : SPLIT, k, 0.008, 'both'); }
  const slope = Math.atan2(-FLOOR, R1 - R0), S = frame(onRamp(5.9, 0, 0.12), RA, -slope);
  sled(t, S);
  b.within(S, () => {
    stoneBlock(t, frame(v3(0, 0.72, -0.1)), 0.86, 0.68, 1.3, new THREE.Color(0xeedfbd), 63000, { rough: 0.03 });
    for (const z of [-0.45, 0.25]) t.tube(m.rope, [v3(-0.46, 0.34, z), v3(-0.46, 1.0, z), v3(-0.36, 1.09, z), v3(0.36, 1.09, z), v3(0.46, 1.0, z), v3(0.46, 0.34, z)], 0.02, v3(0, 0, 1), new THREE.Color(0xf0cb94), { sides: 5 });
  });
  const W = at(RA, 9.95), up = v3(0, 1, 0);
  for (const s of [-1, 1]) {
    const p = W.clone().addScaledVector(RS, s * 0.95);
    log(x, p.clone().setY(-0.05), p.clone().setY(1.15), 0.12, 0.105, POLE, 63010 + s, 0.01);
    for (let i = 0; i < 4; i++) t.pebble(pol(i * 1.57, 0.2, 0.05).add(p), 0.13, 0.1, 0.12, 63015 + i);
    rope(t, onRamp(6.85, s * 0.33, 0.5), W.clone().addScaledVector(RS, s * 0.3).setY(0.82), 0.1, 0.022, 63020 + s);
  }
  log(x, W.clone().addScaledVector(RS, -1.3).setY(0.8), W.clone().addScaledVector(RS, 1.3).setY(0.8), 0.12, 0.115, SPLIT, 63030, 0.006, 'both');
  for (const s of [-1, 1]) { t.coil(W.clone().addScaledVector(RS, s * 0.3).setY(0.8), RS, 0.12, 7, 0.022, 63031 + s); for (const e of [0, 1.57]) log(x, W.clone().addScaledVector(RS, s * 1.2).add(pol(RA, -Math.cos(e + 0.5) * 0.55, 0.8 - Math.sin(e + 0.5) * 0.55)), W.clone().addScaledVector(RS, s * 1.2).add(pol(RA, Math.cos(e + 0.5) * 0.55, 0.8 + Math.sin(e + 0.5) * 0.55)), 0.034, 0.032, POLE, 63040 + e + s, 0.01, 'both'); }
  // Gespaltener Block: Keile in einer Reihe, der Riss läuft durch
  b.within(frame(v3(1.5, F, -1.9), 0.35), () => {
    for (const s of [-1, 1]) stoneBlock(t, frame(v3(s * 0.62, 0.6, 0), 0, 0, -s * 0.025), 1.16, 1.2, 1.5, new THREE.Color(0xf0e2c2), 63100 + s, { rough: 0.05 });
    for (let i = 0; i < 6; i++) { const z = -0.58 + i * 0.232; b.beam(m.wood, v3(0, 1.08, z), v3(0, 1.4 + hash01(i) * 0.06, z), 0.035, 0.1, peeled(63110 + i), { w1: 0.1, h1: 0.11, up: v3(0, 0, 1) }); }
    maul(t, v3(1.0, 1.24, 0.55), v3(0.35, 1.29, 0.2), v3(0.4, 0, 1), 0.17, 63120);
    pot(x, 'jug', 'wave', v3(-0.75, 1.2, 0.3), 0.36, 63121, { handles: 1 });
    antlerPick(t, v3(1.35, 0, 0.75), v3(1.22, 0.85, 0.45), v3(-0.4, 0, -1).normalize(), 63122);
  });
  // Menhir auf Rollhölzern, die Spitze zeigt zur Rampe
  b.within(frame(v3(-2.0, F, -0.6), 0.18), () => {
    for (let i = 0; i < 5; i++) log(x, v3(-0.75, 0.1, -1.45 + i * 0.72), v3(0.75, 0.1, -1.45 + i * 0.72), 0.1, 0.095, i % 2 ? POLE : SPLIT, 63200 + i, 0.006, 'both');
    const shape = (k: number) => lerp(0.56, 0.3, Math.pow(k, 1.6)) * (1 - Math.pow(Math.max(0, k - 0.82) / 0.18, 2.2) * 0.95) * (k < 0.02 ? 0.02 : 1);
    b.grid(m.stone, range(0, TAU, hi ? 26 : 8), hi ? [0, 0.021, ...range(0.08, 1, 15)] : [0, 0.021, 0.5, 0.82, 1], (a, k) => {
      const pw = (q: number) => Math.sign(q) * Math.pow(Math.abs(q), 0.62), r = shape(k) * (hi ? 1 + (soft(Math.sin(a) * 2 + 20, k * 7 + Math.cos(a) + 20, 607) - 0.5) * 0.2 : 1);
      return { p: v3(pw(Math.sin(a)) * r, 0.66 - pw(Math.cos(a)) * r * 0.8, lerp(-1.75, 1.85, k)), uv: [a * 0.45, k * 2], c: shade(0xe0cfac, Math.floor(k * 9), 0.05) };
    }, { closed: true });
    paint(t, 'spiral', 0.62, (px, z) => v3(px, 0.66 + 0.8 * lerp(0.56, 0.42, (z + 1.2) / 2) * 1.02 + 0.03, -z - 0.45), () => up, OCHRE);
    chips(t, 40, (i) => v3((hash01(i + 632) - 0.5) * 2.2, 0, (hash01(i + 732) - 0.5) * 3.6), 63250);
  });
  // Steinhaufen, Körbe, Pfütze
  rubble(t, v3(3.35, F, 0.9), 0.95, 0.75, 46, 63300);
  rubble(t, v3(-0.6, F, -3.0), 0.75, 0.5, 26, 63350);
  for (const [i, [px, z]] of ([[2.35, 1.9], [1.75, 2.25], [-2.9, 1.7]] as const).entries()) b.within(frame(v3(px, F, z), i), () => { basket(t, 0.33, 0.36, 63400 + i, false, i === 1 ? 0x5a5c66 : 0xd8c7a2, false); for (let e = 0; e < (hi ? 9 : 0); e++) b.blob(m.stone, pol(e * 2.4, Math.sqrt(e / 9) * 0.23, 0.36 + (e < 3 ? 0.07 : 0)), 0.1, 0.07, 0.085, shade(i === 1 ? FLINT : LIME[e % 4], e, 0.1), e, 0.75, 0.08, 8, 5); });
  b.grid(still(t), range(0, TAU, hi ? 26 : 8), [0.001, 1], (a, k) => ({ p: v3(3.1 + Math.sin(a) * k * (0.6 + 0.12 * Math.sin(a * 3)), F + 0.05, -1.1 + Math.cos(a) * k * (0.5 + 0.1 * Math.sin(a * 2))), uv: [a, k], c: new THREE.Color(0x71877a) }), { closed: true, flip: true });
  chips(t, 150, (i) => { const p = at(hash01(i + 635) * TAU, Math.sqrt(hash01(i + 835)) * 4.2, F); return p; }, 63500, 0.06);
  // Ein Stück Wand ist nachgerutscht: Schutt liegt über alle Stufen, darin wächst schon wieder Grün
  for (const [i, [w, r, y, R0, h]] of ([[2.62, 7.2, 1.7, 0.85, 0.7], [2.58, 6.45, 0.0, 1.05, 1.0], [2.6, 5.6, -1.45, 1.15, 1.05], [2.56, 4.5, FLOOR, 1.35, 1.1]] as const).entries()) rubble(t, at(w, r, y), R0, h, 30 + i * 8, 63450 + i * 260);
  bush(t, at(2.66, 6.7, 0.75), 0.5, 0.6, 63440, { leaves: hi ? 200 : 0 }); bush(t, at(-1.98, 6.55, 1.65), 0.45, 0.5, 63445, { leaves: hi ? 170 : 0 });
  // Leitern von Stufe zu Stufe, dazu ein Gerüst an der Rückwand
  const lad = (a: number, r0: number, y0: number, r1: number, y1: number, s: number) => ladder(t, x, at(a, r0, y0), at(a, r1, y1), v3(Math.cos(a), 0, -Math.sin(a)), s);
  lad(1.95, 3.75, FLOOR, 4.6, -0.95, 63600); lad(2.12, 4.75, -1.45, 5.45, 0.6, 63620); lad(3.0, 5.6, 0.05, 6.2, 2.25, 63640); lad(-2.55, 6.35, 1.72, 6.95, 3.95, 63660);
  b.within(frame(at(-2.35, 5.05, 0), -2.35 + Math.PI), () => {
    // vorn stehen die Pfosten auf der Sohle, hinten auf der ersten Stufe
    for (const px of [-1.35, 0, 1.35]) { log(x, v3(px, FLOOR, 1.15), v3(px, 1.35, 1.0), 0.075, 0.062, POLE, 63700 + px, 0.012); log(x, v3(px, -1.45, 0.12), v3(px, 1.35, 0.12), 0.07, 0.062, POLE, 63703 + px, 0.012); log(x, v3(px, 0.62, 1.2), v3(px, 0.62, -0.05), 0.05, 0.046, POLE, 63706 + px, 0.01, 'both'); lashing(x, v3(px, 0.62, 1.03), v3(0, 0, 1), 0.085, 63709 + px, 4); }
    for (const y of [0.62, 1.2]) log(x, v3(-1.6, y + 0.02, 1.1), v3(1.6, y, 1.1), 0.048, 0.044, POLE, 63720 + y, 0.01, 'both');
    log(x, v3(-1.4, -2.7, 1.2), v3(1.4, 0.5, 1.1), 0.045, 0.04, POLE, 63725, 0.01);
    for (let i = 0; i < 4; i++) b.block(m.wood, 0.02 * i, 0.7, 0.2 + i * 0.26, 3.1, 0.055, 0.25, shade(SPLIT, i + 63, 0.12), 'x', 0.1);
    b.within(frame(v3(0.85, 0.73, 0.5)), () => basket(t, 0.22, 0.24, 63730, true, 0xd8c7a2, false));
    maul(t, v3(-0.9, 0.76, 0.85), v3(-0.35, 0.8, 0.6), v3(0.5, 0, 1), 0.13, 63731);
  });
}

// ── Oben am Rand ────────────────────────────────────

const HA = 1.02, APEX = at(HA, 3.9, 3.35), SIGN = v3(4.6, 0, 9.0), TORCHES = [at(RA - 0.2, 9.0), at(RA + 0.21, 9.0)];
function buildRim(t: UrzeitBuilder, x: Ctx) {
  const { b, hi } = t, out = pol(HA, 1, 0), side = v3(out.z, 0, -out.x);
  // Hebebaum: zwei Beine lehnen über die Grube, ein Seil hält sie nach hinten
  for (const s of [-1, 1]) {
    const foot = at(HA, 6.75).addScaledVector(side, s * 1.25), d = APEX.clone().sub(foot).normalize();
    log(x, foot.clone().setY(-0.05), APEX.clone().addScaledVector(side, -s * 0.05).addScaledVector(d, 0.5), 0.13, 0.095, POLE, 64000 + s, 0.008, 'both');
    for (let i = 0; i < 5; i++) t.pebble(pol(i * 1.26, 0.22, 0.07).add(foot), 0.17, 0.13, 0.15, 64010 + i);
    rope(t, APEX, at(HA, 9.3).addScaledVector(side, s * 0.5).setY(0.42), 0.18, 0.022, 64020 + s);
    const peg = at(HA, 9.35).addScaledVector(side, s * 0.5); log(x, peg.clone().add(v3(0, -0.1, 0)).addScaledVector(out, -0.12), peg.clone().addScaledVector(out, 0.16).setY(0.62), 0.075, 0.065, POLE, 64025 + s, 0.01);
  }
  const k = 0.42, p0 = at(HA, 6.75).lerp(APEX, k);
  log(x, p0.clone().addScaledVector(side, -1.0), p0.clone().addScaledVector(side, 1.0), 0.07, 0.065, POLE, 64030, 0.01, 'both');
  lashing(x, APEX, out, 0.17, 64031, 9); lashing(x, APEX, side, 0.16, 64032, 7);
  // Stapel fertiger Quader und Platten
  blockStack(t, x, v3(6.9, 0, 6.1), 0.72, [3, 3, 2], [0.8, 0.5, 0.62], 64100);
  blockStack(t, x, v3(8.7, 0, 3.75), 1.15, [2, 2], [0.95, 0.46, 0.66], 64150);
  for (let i = 0; i < 4; i++) stoneBlock(t, frame(v3(7.6 + i * 0.02, 0.12 + i * 0.17, 1.5), 1.45 + (hash01(i + 64) - 0.5) * 0.16), 1.5 - i * 0.09, 0.16, 1.0 - i * 0.05, shade(LIME[i % 4], i, 0.06), 64200 + i, { rough: 0.03, round: 0.04 });
  stoneBlock(t, frame(v3(5.35, 0.38, 7.55), 0.4), 0.95, 0.78, 0.72, new THREE.Color(0xf0e2c2), 64210, { rough: 0.05 });
  chips(t, 90, (i) => v3(4.6 + hash01(i + 642) * 3.4, 0.01, 3.6 + hash01(i + 742) * 4.4), 64220);
  // Unterstand links: Schrägdach, Werkzeug, Sitzstamm
  b.within(frame(v3(-7.0, 0, 5.3), 0.92), () => {
    for (const s of [-1, 1]) { log(x, v3(s * 1.45, -0.05, 0.75), v3(s * 1.45, 2.3, 0.75), 0.095, 0.08, POLE, 64300 + s, 0.012); log(x, v3(s * 1.45, -0.05, -0.95), v3(s * 1.45, 1.3, -0.95), 0.09, 0.08, POLE, 64303 + s, 0.012); lashing(x, v3(s * 1.45, 2.24, 0.75), v3(1, 0, 0), 0.12, 64306 + s, 5); }
    log(x, v3(-1.8, 2.32, 0.75), v3(1.8, 2.34, 0.75), 0.08, 0.074, POLE, 64310, 0.012, 'both'); log(x, v3(-1.75, 1.34, -0.95), v3(1.75, 1.32, -0.95), 0.075, 0.07, POLE, 64311, 0.012, 'both');
    thatch(t, planeRoof(v3(1.85, 1.12, -1.42), v3(-1.85, 1.12, -1.42), v3(1.85, 2.5, 1.12), v3(-1.85, 2.5, 1.12)), { length: () => 3.7, courses: 6, cols: 14, thick: 0.17, seed: 64320, density: 0.5 });
    // Werkzeug lehnt am Balken, daneben Wasserkrug und Seil
    log(x, v3(-1.45, 0.95, -0.72), v3(1.45, 0.95, -0.72), 0.05, 0.046, POLE, 64330, 0.01);
    for (let i = 0; i < 4; i++) maul(t, v3(-1.05 + i * 0.42, 0.02, -0.25), v3(-1.0 + i * 0.42, 0.92, -0.62), v3(1, 0, 0), 0.15 + (i % 2) * 0.03, 64340 + i);
    for (let i = 0; i < 2; i++) antlerPick(t, v3(0.75 + i * 0.35, 0.02, -0.25), v3(0.78 + i * 0.35, 0.92, -0.6), v3(0, 0.1, 1).normalize(), 64350 + i);
    pot(x, 'amphora', 'band', v3(-1.0, 0.01, 0.3), 0.8, 64360, { handles: 2 }); pot(x, 'bowl', 'red', v3(-0.55, 0.01, 0.55), 0.14, 64361);
    ropeCoil(t, v3(0.95, 0.02, 0.35), 0.24, 5, 64362);
    pouch(t, v3(0.4, 0.01, 0.4), 0.32, 64363, 0xe2b57c);
  });
  seat(t, v3(-4.6, 0, 7.0), 0.9, 1.2, 0.2, 64400);
  // Abraum neben der Rampe
  rubble(t, v3(-8.5, 0, 1.5), 1.4, 1.0, 74, 64410);
  rubble(t, v3(-9.6, 0, -0.5), 0.9, 0.6, 34, 64450);
  boulder(t, v3(-5.2, 0.3, 8.9), 0.62, 0.5, 0.55, 64460, { moss: 0.7 }); boulder(t, v3(1.35, 0.22, 10.2), 0.5, 0.4, 0.46, 64461, { moss: 0.5 });
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(3.5), 0.085, 0.062, POLE, 64470, 0.01);
  for (let i = 0; i < 6; i++) t.pebble(pol(i * 1.05, 0.22, 0.06).add(SIGN), 0.16, 0.12, 0.14, 64480 + i);
  TORCHES.forEach((p, i) => torch(t, p, 64490 + i * 5));
  if (hi) for (let i = 0; i < 22; i++) { const a = 0.35 + (i / 22) * (1.3) + (i > 10 ? TAU - 2.35 : 0), p = at(a, 6.05 + hash01(i + 648) * 0.35), [s, q] = ramp(p.x, p.z); if (s < 0 || Math.abs(q) > 1.9) t.pebble(p.setY(0.07), 0.2, 0.14, 0.17, 64500 + i); }
}

/** Eine Fassung des Steinbruchs; Last am Hebebaum, Banner und Flammen sind eigene, bewegte Gruppen. */
export function steinbruchModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far), x = jung(t);
  t.stones = [8, 5];
  yard(t, R, rim, (px, z, c) => {
    const [s, q] = ramp(px, z);
    c.lerp(new THREE.Color(0xe6d4ac), 0.55 * (1 - smoothstep(Math.hypot(px - C.x, z - C.z), 6.2, 9)) + 0.4 * (1 - smoothstep(Math.abs(q), 0.8, 1.8)) * smoothstep(s, 8, 9.5));
  }, 0.75, (px, z) => { const [s, q] = ramp(px, z); return smoothstep(Math.hypot(px - C.x, z - C.z), HOLE + 0.1, HOLE + 0.55) * (s > 0 && s < R1 ? smoothstep(Math.abs(q), 1.5, 1.9) : 1) * (1 + 2.2 * smoothstep(s, 7.5, 9) * (1 - smoothstep(Math.abs(q), 1.2, 2.6)) + 0.8 * smoothstep(px, 2, 5) * smoothstep(z, 1, 4)); });
  buildRock(t);
  buildWall(t);
  buildCrown(t);
  buildPit(t, x);
  buildRim(t, x);
  dressYard(t, R, rim, 120, 130, (px, z) => { const [s, q] = ramp(px, z), a = Math.atan2(px - C.x, z - C.z), r = Math.hypot(px - C.x, z - C.z); return r > HOLE + 0.7 && hill(a, r) < 0.02 && !(s > 0 && Math.abs(q) < 1.9) && Math.hypot(px, z) < R - 0.1; });
  const g = t.b.build([m.soil, m.ember]);
  const part = (name: string, p: V, fn: (q: UrzeitBuilder, y: Ctx) => void) => { const q = new UrzeitBuilder(m, !far, far); fn(q, jung(q)); const o = q.b.build(); o.name = name; o.position.copy(p); g.add(o); };
  part('banner', SIGN.clone().add(v3(0, 3.25, 0.12)), (q) => banner(q, 0.95, 1.35, { ground: 0xe9d3a4, motif: 'blocks', ink: 0x5a3626, trim: OCHRE }, 64600));
  part('last', APEX, (q) => {
    const L = 2.9;
    for (const s of [-1, 1]) for (const z of [-1, 1]) rope(q, v3(0, -L + 1.0, 0), v3(s * 0.36, -L + 0.36, z * 0.26), 0, 0.018, 64610 + s + z);
    rope(q, v3(0, 0.05, 0), v3(0, -L + 0.98, 0), 0, 0.026, 64615);
    stoneBlock(q, frame(v3(0, -L, 0), 0.4), 0.95, 0.6, 0.68, new THREE.Color(0xf2e6cc), 64620, { rough: 0.02 });
    for (const s of [-1, 1]) q.b.within(frame(v3(0, -L, 0), 0.4), () => q.tube(q.m.rope, [v3(s * 0.28, 0.33, -0.37), v3(s * 0.28, -0.33, -0.37), v3(s * 0.28, -0.33, 0.37), v3(s * 0.28, 0.33, 0.37)], 0.02, v3(1, 0, 0), new THREE.Color(0xf0cb94), { sides: 5, closed: true }));
  });
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

/** Steinbruch fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle; das Gelände bekommt ein echtes Loch. */
export function buildSteinbruch(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'steinbruch-1', (far) => steinbruchModel(kit, far), 66);
  const holes = [landHole(C, HOLE), landHole(onRamp(6.7, 0), 1.72), landHole(onRamp(7.5, 0), 1.6)];
  live(model, ...holes);
  g.add(model, ...holes);
  anims.push((t) => {
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    for (const f of model.parts('last')) f.rotation.set(0.035 * Math.sin(t * 1.05), 0.22 * Math.sin(t * 0.31), 0.03 * Math.sin(t * 0.9 + 1));
    TORCHES.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  torchGlow(g, kit, daylight, TORCHES);
  return g;
}
