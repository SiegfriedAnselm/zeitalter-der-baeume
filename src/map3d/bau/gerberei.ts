// Gerberei (Epoche 2, s_tannery): in der Mitte drei runde Gruben mit Kalkmilch, Eichenlohe und Rötelsud, darin weichen die Häute.
// Hinten rechts das Räucherzelt aus bemalten Häuten, hinten links die Hütte mit gefärbtem Leder unter dem Vordach. Rechts spannen Häute
// in Rahmen, links liegt eine auf dem Schabebaum, vorn wird Rinde zu Lohe zerrieben. Alles in Metern (Fußabdruck 4,5 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { addSoftSmoke } from './effekte';
import { daubDots, daubStripe, daubWall, doorFrame, flatWall, lashing, log, OCHRE as RED, POLE, pot, ridgeRoll, SPLIT, thatch, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { barkRoof, heap, planeRoof } from './lager';
import { still } from './landbau';
import { hideRoll, hungSheet, stretchFrame } from './leder';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { basket, BONE, dressYard, flatStone, hide, overLog, paint, peeled, ROPE, yard, type UrzeitBuilder } from './urzeit';
import { buildWorkYard, yardModel, type Moving, type WorkYard } from './werkhof';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 4.4;
const rim = (a: number) => 4.12 + 0.12 * Math.sin(a * 5 + 4) + (soft(Math.cos(a) * 3.2 + 10, Math.sin(a) * 3.2 + 10, 911) - 0.5) * 0.36;
const X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);
/** Haus wie beim Rüstmacher aufgebaut, aber mit flacherem Vordach; Traufen quer. */
const H = { x0: -3.05, x1: -0.35, z0: -2.95, z1: -1.4, ridge: -2.1, top: 3.15, eaveF: -0.35, yF: 1.82, eaveB: -3.3, yB: 1.62 };
const under = (z: number) => (z > H.ridge ? lerp(H.top, H.yF, (z - H.ridge) / (H.eaveF - H.ridge)) : lerp(H.top, H.yB, (H.ridge - z) / (H.ridge - H.eaveB)));
const TENT = { at: v3(1.75, 0, -1.95), r: 1.2, h: 2.75, ry: -0.35 };
type Vat = { at: V; r: number; h: number; liquid: number; foam: number; seed: number };
const VATS: Vat[] = [
  { at: v3(-0.75, 0, 0.55), r: 0.72, h: 0.44, liquid: 0xf3ead6, foam: 0xffffff, seed: 111000 },
  { at: v3(1.05, 0, 0.35), r: 0.66, h: 0.5, liquid: 0x8a4a24, foam: 0xd29a5c, seed: 111100 },
  { at: v3(0.35, 0, 1.95), r: 0.62, h: 0.42, liquid: 0xb5432a, foam: 0xe88a5c, seed: 111200 },
];
const DYED = [0xb5482c, 0x6f9a8c, 0xe0a040];

function buildHut(t: UrzeitBuilder, x: Ctx) {
  const { hi } = t, W = H.x1 - H.x0, D = H.z1 - H.z0, tint = 0xf0cc98, front = flatWall(v3(H.x0, 0, H.z1), v3(H.x1, 0, H.z1)), door = { s: 1.9, y: 0.05, w: 0.84, h: 1.6, door: true }, dado: [number, number] = [0.34, 0x8a5a3a];
  daubWall(x, front, { s0: 0, s1: W, top: under(H.z1) - 0.04, seed: 110000, tint, holes: [door], dado, cell: 0.28 });
  doorFrame(x, front, door, 110010, 0.09);
  daubStripe(x, front, 0.1, W - 0.1, 0.54, 0.05, RED, (s) => Math.abs(s - door.s) < 0.6, 0.07, 0.24); daubDots(x, front, 0.12, W - 0.12, 1.98, 0.03, 0.16, 0x5a3626);
  daubWall(x, flatWall(v3(H.x1, 0, H.z0), v3(H.x0, 0, H.z0)), { s0: 0, s1: W, top: under(H.z0) - 0.04, seed: 110020, tint, dado, posts: 1.2, cell: 0.32, bare: [{ s: 0.8, y: 0.8, rs: 0.34, ry: 0.32 }] });
  daubWall(x, flatWall(v3(H.x1, 0, H.z1), v3(H.x1, 0, H.z0)), { s0: 0, s1: D, top: (s) => under(H.z1 - s) - 0.05, seed: 110030, tint, dado, cell: 0.3 });
  const left = flatWall(v3(H.x0, 0, H.z0), v3(H.x0, 0, H.z1));
  daubWall(x, left, { s0: 0, s1: D, top: (s) => under(H.z0 + s) - 0.05, seed: 110040, tint, dado, cell: 0.3 });
  // Hirsch an der Giebelwand
  paint(t, 'stag', 0.95, (px, y) => left(D * 0.5 + px, 1.25 + y, 0.068), () => v3(-1, 0, 0), RED);
  for (const [i, px] of [H.x0, (H.x0 + H.x1) / 2, H.x1].entries()) {
    const z = -0.55; log(x, v3(px, -0.05, z), v3(px, under(z) - 0.12, z), 0.095, 0.08, POLE, 110050 + i, 0.012); lashing(x, v3(px, under(z) - 0.16, z), X, 0.11, 110055 + i, 5);
    for (let k = 0; k < (hi ? 5 : 2); k++) t.pebble(pol(k * 1.26, 0.16, 0.05).add(v3(px, 0, z)), 0.11, 0.08, 0.1, 110060 + k + i * 6);
  }
  const L = W + 0.7, xa = (H.x0 + H.x1) / 2 - L / 2, sag = (s: number) => -0.06 * Math.sin((s / L) * Math.PI), o = { S: L, closed: false, density: 0.5, cell: 0.26, thick: 0.17 };
  log(x, v3(xa + 0.08, under(-0.55) - 0.1, -0.55), v3(xa + L - 0.08, under(-0.55) - 0.08, -0.55), 0.075, 0.07, POLE, 110080, 0.008, 'both');
  if (hi) for (let i = 0; i < 7; i++) { const px = lerp(xa + 0.15, xa + L - 0.15, i / 6); log(x, v3(px, under(H.eaveF) - 0.05, H.eaveF), v3(px, H.top - 0.05, H.ridge), 0.042, 0.038, POLE, 110090 + i, 0.006, 'both'); }
  thatch(x, (s, k) => v3(xa + s, lerp(H.yF, H.top, k) + sag(s), lerp(H.eaveF, H.ridge, k)), { ...o, courses: 6, run: 2.2, seed: 110200 });
  thatch(x, (s, k) => v3(xa + L - s, lerp(H.yB, H.top, k) + sag(s), lerp(H.eaveB, H.ridge, k)), { ...o, courses: 5, run: 1.95, seed: 110300 });
  ridgeRoll(x, (k) => v3(lerp(xa - 0.1, xa + L + 0.1, k), H.top + 0.19 - 0.06 * Math.sin(k * Math.PI), H.ridge), Z, 0.14, 4, 110400);
  for (const [i, [px, y, z]] of ([[-2.65, 0, -1.0], [-2.65, 0, -0.72], [-2.65, 0.23, -0.86]] as const).entries()) hideRoll(t, frame(v3(px, y, z), (hash01(i) - 0.5) * 0.1), 0.72, 0.135, [0xb5482c, 0xd9a066, 0x6f9a8c][i], 110420 + i);
}
/** Gefärbtes Leder an der Vordachstange, jedes ein bewegtes Teil. */
const LEATHERS: Moving[] = [-2.78, -2.37, -1.96].map((px, i) => ({ name: `leder${i}`, at: v3(px, 1.6, -0.5), build: (t) => hungSheet(t, 0.045, 0.36, 0.72 - i * 0.05, DYED[i], 110500 + i * 9), move: (o, t) => { o.rotation.x = 0.08 * Math.sin(t * 1.3 + i * 1.2) + 0.025 * Math.sin(t * 3 + i); } }));

/** Räucherzelt: Stangenkegel, darüber zusammengenähte Häute mit Malerei; vorn ein offener Schlitz, in dem es glimmt. */
function buildTent(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, { r, h } = TENT, gap = 0.3;
  const at = (a: number, k: number, lift = 0) => { const rr = r * (1 - k * 0.86) * (1 + 0.03 * Math.cos(a * 9)) + lift - 0.05 * Math.sin(k * Math.PI); return pol(a, rr, k * h * 0.9 + 0.02); }, nrm = (a: number) => pol(a, 1, 0.5).normalize();
  b.within(frame(TENT.at, TENT.ry), () => {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.35, p = pol(a, r * 0.9, -0.03), q = pol(a + Math.PI + 0.25, 0.3 + hash01(i) * 0.08, h * (1.2 + hash01(i + 3) * 0.1)); log(x, p, q, 0.045, 0.03, POLE, 110600 + i, 0.004); }
    const tones = [0xdcae78, 0xcb9560, 0xe6c08c, 0xc08a58, 0xd8a468];
    // Eine Bahn je Haut; am Schlitz sind die Kanten zurückgeschlagen
    const as = [...range(gap, TAU - gap, hi ? 54 : 11)], ks = hi ? range(0, 1, 16) : [0, 0.55, 1];
    b.grid(m.hide, as, ks, (a, k) => { const g = gap * Math.max(0, 1 - k / 0.56), u = (a - gap) / (TAU - 2 * gap), aa = lerp(g, TAU - g, u), patch = Math.floor(u * 5) + 5 * Math.floor(k * 2.4 + 0.4 * Math.sin(Math.floor(u * 5) * 3)), c = shade(tones[patch % 5], patch, 0.07); if (k > 0.86) c.lerp(new THREE.Color(0x6a4a34), 0.55 * smoothstep(k, 0.84, 1)); return { p: at(aa, k, hi ? 0.012 * Math.sin(aa * 14 + k * 9) : 0), uv: [aa, k * 2], c: k < 0.07 ? new THREE.Color(RED) : c }; });
    // Glimmen dahinter
    b.grid(m.ember, range(-gap, gap, hi ? 6 : 2), range(0, 0.54, hi ? 6 : 2), (a, k) => ({ p: at(a * (1 - k / 0.56), k, -0.16), uv: [a, k], c: new THREE.Color(0x2a160e).lerp(new THREE.Color(0xf08030), 0.75 * (1 - smoothstep(k, 0, 0.42)) * (1 - Math.abs(a) / gap * 0.5)) }));
    if (!hi) return;
    for (const s of [-1, 1]) t.tube(m.hide, range(0, 0.56, 9).map((k) => at(s * gap * (1 - k / 0.56), k, 0.01)), 0.035, pol(s, 1, 0), new THREE.Color(0xf0d2a2), { sides: 6 });
    // Nähte, Holznadeln über dem Schlitz, Pflöcke am Saum
    for (let i = 1; i < 5; i++) for (let k = 0; k < 18; k++) { const a = gap + (i / 5) * (TAU - 2 * gap), q = 0.06 + k * 0.048; t.tube(m.rope, [at(a - 0.035 / (1.1 - q), q, 0.016), at(a + 0.035 / (1.1 - q), q + 0.012, 0.016)], 0.008, Y, new THREE.Color(0xf6e4c0), { sides: 3 }); }
    for (let i = 0; i < 5; i++) { const p = at(0, 0.6 + i * 0.06, 0.02); t.tube(m.wood, [p.clone().add(v3(-0.09, 0, 0.0)), p.clone().add(v3(0.09, 0.01, 0.0))], 0.01, Y, peeled(i), { sides: 5 }); }
    for (let i = 0; i < 12; i++) { const a = gap + 0.15 + (i / 11) * (TAU - 2 * gap - 0.3); t.log(at(a, 0, 0.1).setY(-0.02), at(a, 0, 0.05).setY(0.16), 0.022, 0.018, { mat: m.wood, tint: peeled(i + 40), seed: i, seg: 6, rings: 2 }); }
    for (const [a0, y0, mot, size, col] of [[1.05, 0.95, 'aurochs', 0.85, 0x7c2a18], [-1.05, 0.95, 'stag', 0.8, 0x7c2a18], [2.35, 1.0, 'sun', 0.7, RED], [-2.35, 1.0, 'spiral', 0.7, 0x5a3626], [Math.PI, 0.8, 'hand', 0.55, RED]] as const) paint(t, mot, size, (px, y) => { const k = (y0 + y) / (h * 0.9), rr = r * (1 - k * 0.86); return at(a0 + px / rr, k, 0.02); }, () => nrm(a0), col);
    paintBand(t, at);
  });
}
function paintBand(t: UrzeitBuilder, at: (a: number, k: number, lift?: number) => V) {
  for (let i = 0; i < 34; i++) { const a = 0.4 + i * 0.16, p = [at(a, 0.09, 0.02), at(a + 0.08, 0.15, 0.02), at(a + 0.16, 0.09, 0.02)]; t.tube(t.m.stone, p, 0.013, pol(a, 1, 0), new THREE.Color(0xf6ead0), { sides: 3 }); }
}

/** Gerbgrube: runder Lehmrand auf Feldsteinen, Sud mit Schlieren, eine Haut hängt über den Rand. */
function buildVat(t: UrzeitBuilder, x: Ctx, v: Vat, drape: number, tones: [number, number, number]) {
  const { b, m, hi } = t, w = 0.15, clay = new THREE.Color(0xeab888), stain = new THREE.Color(v.liquid);
  b.within(frame(v.at), () => {
    const prof: Array<[number, number]> = [[v.r + w + 0.09, 0], [v.r + w + 0.03, v.h * 0.55], [v.r + w - 0.02, v.h - 0.03], [v.r + w * 0.5, v.h + 0.02], [v.r + 0.01, v.h - 0.02], [v.r - 0.02, v.h - 0.2]];
    b.grid(x.m.daub, range(0, TAU, hi ? 40 : 11), prof.map((_, i) => i), (a, i) => { const [r, y] = prof[i], q = hi ? 1 + 0.015 * Math.sin(a * 5 + v.seed) + 0.012 * Math.sin(a * 11 + i) : 1; return { p: pol(a, r * q, y), uv: [a * v.r, i * 0.2], c: clay.clone().lerp(stain, i > 2 ? 0.35 + 0.3 * soft(a * 3 + 9, i + v.seed, 912) : 0.1 * soft(a * 4 + 9, i * 2 + 9, 913)), s: 0.84 + 0.05 * i }; }, { closed: true });
    // Sud: Schlieren und Rindenstücke
    b.grid(still(t), range(0, TAU, hi ? 30 : 9), hi ? range(0.001, 1, 9) : [0.001, 1], (a, k) => { const r = k * (v.r + 0.01), px = Math.sin(a) * r, z = Math.cos(a) * r; return { p: v3(px, v.h - 0.1, z), uv: [px, z], c: stain.clone().lerp(new THREE.Color(v.foam), 0.75 * smoothstep(soft(px * 4 + Math.sin(z * 5) + 20, z * 4 + 20 + v.seed, 914), 0.55, 0.85)).multiplyScalar(1 - 0.15 * k) }; }, { closed: true, flip: true });
    const n = hi ? 17 : 7;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + v.seed, s = (hi ? 0.13 : 0.24) + hash01(v.seed + i) * 0.04; t.pebble(pol(a, v.r + w + 0.13, s * 0.45), s * 1.15, s * 0.8, s, v.seed + i); }
    // Haut über dem Rand: innen in den Sud, außen herab
    b.within(frame(pol(drape, v.r + w * 0.5, v.h - 0.035), drape), () => hide(t, 0.36, 0.42, tones, v.seed + 40, { hairs: hi ? 420 : 0, warp: overLog(0.075), ties: false }));
    if (hi) for (let i = 0; i < 16; i++) { const a = hash01(v.seed + i * 3) * TAU, r = Math.sqrt(hash01(v.seed + i * 3 + 1)) * v.r * 0.85; if (v === VATS[1]) b.within(frame(pol(a, r, v.h - 0.092), i), () => b.block(m.wood, 0, 0, 0, 0.05 + hash01(i) * 0.06, 0.012, 0.035, shade(0x7a4a2c, i, 0.2), 'x', 0)); }
  });
}
/** Rührstangen und die Haut, die gerade aus dem Sud gezogen wird. */
const STIR: Moving[] = VATS.slice(0, 2).map((v, i) => ({
  name: `ruehrer${i}`, at: v.at.clone().setY(v.h - 0.1),
  build: (t, x) => { log(x, v3(0, -0.05, 0), v3(0.12, 1.35, -0.42), 0.03, 0.026, POLE, 111300 + i, 0.006); t.b.blob(t.m.wood, v3(0, 0.0, 0), 0.09, 0.03, 0.06, shade(SPLIT, i), i, 1, 0, 10, 5); },
  move: (o, t) => { const a = t * 0.8 + i * 2; o.position.set(Math.sin(a) * 0.24, 0, Math.cos(a) * 0.24); o.rotation.set(0.12 * Math.cos(a), 0, -0.12 * Math.sin(a)); },
}));

/** Schabebaum: schräger, glatter Stamm auf zwei Beinen, darüber eine Haut; daneben Schaber und Haarreste. */
function buildBeam(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  b.within(frame(v3(-2.65, 0, 1.35), 0.5), () => {
    const p = v3(0, 0.02, 0.95), q = v3(0, 0.98, -0.6), d = q.clone().sub(p), f = Math.atan2(d.y, -d.z);
    t.log(p, q, 0.17, 0.16, { mat: m.wood, tint: peeled(111400), seed: 111400, seg: 16, rings: 6, bend: 0 });
    for (const s of [-1, 1]) log(x, v3(s * 0.42, -0.05, -0.62), v3(s * 0.06, 0.86, -0.42), 0.055, 0.05, POLE, 111410 + s, 0.006, 'none');
    // die Haut liegt quer über dem Stamm: seine Achse wird zur X-Achse des Fells
    b.within(frame(p.clone().lerp(q, 0.55), Math.PI / 2, 0, 0).multiply(frame(v3(0, 0, 0), 0, 0, f)), () => hide(t, 0.55, 0.62, [0xe8c294, 0xf6e2c0, 0xd2a070], 111420, { hairs: hi ? 900 : 0, warp: overLog(0.185), ties: false }));
    // Schaber: gebogener Knochen mit zwei Griffen
    t.tube(m.stone, range(-1, 1, hi ? 10 : 2).map((k) => v3(k * 0.26, 0.84 + 0.02 * k * k, -0.03 + 0.1 * k * k)), 0.017, Y, new THREE.Color(BONE), { sides: 6 }); for (const s of [-1, 1]) log(x, v3(s * 0.24, 0.855, 0.06), v3(s * 0.38, 0.87, 0.14), 0.026, 0.024, RED, 111430 + s, 0, 'both');
    if (hi) for (let i = 0; i < 130; i++) { const a = hash01(i * 3) * TAU, r = Math.sqrt(hash01(i * 3 + 1)) * 0.6; t.blade(m.plant, v3(Math.sin(a) * r, 0.035, 0.75 + Math.cos(a) * r), pol(hash01(i) * TAU, 1, 0.1).normalize(), 0.08 + hash01(i + 5) * 0.05, 0.015, Y, shade([0xb98556, 0xf0dcb6, 0x8a5f3c][i % 3], i, 0.15)); }
  });
}

/** Rinde: Haufen unter einem kleinen Rindendach, Reibplatte, Korb voll Lohe. */
function buildBark(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, tones = [0x9a6238, 0xb5784a, 0x7f4f30, 0xc48a58], at = v3(2.55, 0, 2.55);
  b.within(frame(at, 0.75), () => {
    for (const s of [-1, 1]) { log(x, v3(s * 0.72, -0.05, 0.42), v3(s * 0.72, 1.32, 0.42), 0.06, 0.05, POLE, 111500 + s, 0.01); log(x, v3(s * 0.72, -0.05, -0.5), v3(s * 0.72, 0.86, -0.5), 0.06, 0.05, POLE, 111503 + s, 0.01); log(x, v3(s * 0.72, 0.78, -0.72), v3(s * 0.72, 1.36, 0.62), 0.045, 0.04, POLE, 111506 + s, 0.006, 'both'); }
    barkRoof(t, planeRoof(v3(0.95, 0.84, -0.8), v3(-0.95, 0.84, -0.8), v3(0.95, 1.46, 0.7), v3(-0.95, 1.46, 0.7)), 1.9, 1.6, 3, 5, 111510);
    b.blob(m.wood, v3(0, 0.02, -0.08), 0.62, 0.42, 0.42, new THREE.Color(0x8a5836), 3, 0.7, hi ? 0.08 : 0, hi ? 18 : 7, hi ? 9 : 4);
    for (let i = 0; i < (hi ? 170 : 14); i++) { const s = 111600 + i * 5, a = hash01(s) * TAU, k = Math.sqrt(hash01(s + 1)), y = 0.05 + 0.42 * Math.sqrt(Math.max(0, 1 - k * k)), q = hi ? 1 : 2; b.within(frame(v3(Math.sin(a) * k * 0.66, y, -0.08 + Math.cos(a) * k * 0.46), hash01(s + 2) * TAU, (hash01(s + 3) - 0.5) * 0.9, (hash01(s + 4) - 0.5) * 0.9), () => b.block(m.bark, 0, 0, 0, 0.09 * q, 0.018 * q, 0.2 * q, shade(tones[i % 4], s, 0.14), 'z', 0)); }
  });
  // Reibplatte mit Läufer
  b.within(frame(v3(1.35, 0, 3.25), -0.35), () => { flatStone(t, 0.42, 0.18, 0.27, new THREE.Color(0xd6bf9c), 111700); b.blob(m.stone, v3(0.06, 0.225, 0), 0.075, 0.055, 0.19, new THREE.Color(0xc4b092), 3, 0.9, 0.02, 14, 8); b.within(frame(v3(-0.18, 0.17, 0.05)), () => b.lathe(m.stone, [[0.14, 0], [0.001, 0.05]], 18, () => new THREE.Color(0xa8693c))); });
  b.within(frame(v3(1.95, 0, 3.4)), () => { basket(t, 0.23, 0.26, 111710, false, 0xa8693c); if (hi) heap(t, v3(0, 0.17, 0), 0.2, 0.12, 0.05, 0xa8693c, 111715, (p, i) => b.within(frame(p, i), () => b.block(m.wood, 0, 0, 0, 0.05, 0.014, 0.08, shade(0xa8693c, i, 0.2), 'z', 0))); });
}

function buildRest(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  stretchFrame(t, x, v3(3.3, 0, 0.75), -0.75, 1.35, 1.95, [0xb7895c, 0xf0dcb8, 0x8a5f3c], 111800, 1500);
  stretchFrame(t, x, v3(3.35, 0, -0.75), -1.15, 1.2, 1.7, [0xe2b078, 0xd29a60, 0xf2cf9c], 111850);
  // Trittbretter zwischen den Gruben
  for (const [i, [px, z, ry, L]] of ([[0.15, 0.3, 1.5, 1.5], [-0.35, 1.45, -0.5, 1.2]] as const).entries()) b.within(frame(v3(px, 0.055, z), ry), () => b.block(m.wood, 0, 0, 0, L, 0.06, 0.3, shade(SPLIT, 111900 + i, 0.08), 'x', 0.12));
  // Kalkkörbe, Rötel, Krüge
  b.within(frame(v3(-1.75, 0, 0.15)), () => { basket(t, 0.22, 0.25, 111910, false, 0xf6f0e2); if (hi) for (let i = 0; i < 16; i++) b.blob(m.stone, pol(i * 2.4, Math.sqrt(i / 16) * 0.16, 0.24), 0.05, 0.042, 0.048, shade(0xfaf4e6, i, 0.06), i, 0.8, 0.06, 8, 5); });
  pot(x, 'kumpf', 'red', v3(-0.5, 0, 2.15), 0.36, 111920); b.within(frame(v3(-0.5, 0.31, 2.15)), () => b.lathe(m.stone, [[0.16, 0], [0.001, 0.04]], 18, () => new THREE.Color(0xb5432a)));
  pot(x, 'amphora', 'band', v3(-1.6, 0, 2.55), 0.68, 111930, { handles: 2 }); pot(x, 'jar', 'brown', v3(-1.2, 0, 2.85), 0.42, 111931);
  if (hi) t.tube(m.rope, range(0, 1, 10).map((k) => v3(1.6 + k * 0.7, 0.03, 1.35 + 0.12 * Math.sin(k * 8))), 0.018, Y, shade(ROPE, 3), { sides: 5 });
}

const YARD: WorkYard = {
  key: 'gerberei-1', distance: 45, seed: 112000, motif: 'pelt', sign: v3(-2.75, 0, 2.85), signH: 2.85, torches: [v3(-3.85, 0, 0.1), v3(0.35, 0, 3.95)],
  fill: (t, x) => {
    const wet = new THREE.Color(0x9a7450);
    // Rund um die Gruben ist die Erde feucht vom Sud
    yard(t, R, rim, (px, z, c) => { c.lerp(wet, 0.55 * Math.max(...VATS.map((v) => 1 - smoothstep(Math.hypot(px - v.at.x, z - v.at.z), v.r + 0.1, v.r + 0.75)))); return 1.12; });
    buildHut(t, x); buildTent(t, x); buildBeam(t, x); buildBark(t, x); buildRest(t, x);
    buildVat(t, x, VATS[0], 2.6, [0xf0dcb8, 0xfaf0d8, 0xe0c090]); buildVat(t, x, VATS[1], 1.0, [0xb0703e, 0x9a5a30, 0xc88850]); buildVat(t, x, VATS[2], -0.5, [0xc65c3a, 0xb5482c, 0xdc7a50]);
    log(x, v3(H.x0 - 0.1, 1.6, -0.5), v3(H.x1 + 0.1, 1.6, -0.5), 0.038, 0.035, POLE, 112010, 0.006, 'both');
    dressYard(t, R, rim, 60, 62, (px, z) => Math.hypot(px, z) < R - 0.1 && !(px > H.x0 - 0.2 && px < H.x1 + 0.2 && z < -0.4 && z > H.z0 - 0.2) && Math.hypot(px - TENT.at.x, z - TENT.at.z) > 1.45 && VATS.every((v) => Math.hypot(px - v.at.x, z - v.at.z) > v.r + 0.3));
  },
  moving: [...LEATHERS, ...STIR],
};

export const gerbereiModel = (kit: BauKit, far = false): THREE.Group => yardModel(kit, far, YARD);
/** Gerberei fürs Spiel, dazu der Rauch aus dem Räucherzelt und Dampf über der warmen Lohe. */
export function buildGerberei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildWorkYard(kit, daylight, anims, YARD);
  addSoftSmoke(g, daylight, anims, TENT.at.clone().setY(TENT.h * 0.95), { opacity: 0.6, size: 1.0, height: 2.8 });
  addSoftSmoke(g, daylight, anims, VATS[1].at.clone().setY(0.5), { opacity: 0.25, size: 0.7, height: 1.0 });
  return g;
}
