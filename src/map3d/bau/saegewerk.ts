// Sägewerk (Epoche 2, s_sawmill, „Spaltplatz“): Auf hohen Böcken liegt ein Eichenstamm, durch den eine Rahmensäge mit Feuersteinzähnen läuft.
// Eine federnde Stange zieht sie hoch, der Tritt zieht sie herunter. Rechts wird ein Stamm mit Keilen gespalten, dahinter trocknen Bretter.
// Hinten die offene Halle mit Strohdach, Trockenstapeln und Schnitzbank, links das Rundholz, vorn ein beladener Schlitten.
// Alles in Metern (Fußabdruck 6 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { FLINT, maul } from './fels';
import { board, boardRow, boardStack, cleftLog, sawdust, shavings, wedge } from './holz';
import { lashing, log, OCHRE, POLE, pot, ridgeRoll, SPLIT, thatch, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { club } from './krieger';
import { ropeCoil, sled } from './lager';
import { frame, range, shade, soft, v3 } from './teile';
import { bark, basket, dressYard, peeled, ROPE, seat, stroke, yard, type UrzeitBuilder } from './urzeit';
import { buildWorkYard, yardModel, type WorkYard } from './werkhof';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 5.9;
const rim = (a: number) => 5.5 + 0.16 * Math.sin(a * 5 + 2) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 841) - 0.5) * 0.5;
const X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);
/** Halle: halbe Breite, Tiefe, Traufen, First. */
const H = { w: 2.85, z0: -4.15, z1: -1.25, ridge: -2.6, back: 1.9, front: 2.35, top: 4.1 };
/** Sägebock: Lage, Höhe der Stammmitte, Radius, Ort des Sägeblatts entlang des Stamms, Hub. */
const S = { at: v3(-1.35, 0, 1.75), ry: 0.3, y: 1.72, r: 0.28, cut: 0.2, lift: 0.19 };
const FORK = v3(-0.55, 2.35, -1.15), TIP = v3(S.cut, 3.42, 0), SPEED = 2.3;
const inSaw = (p: THREE.Vector3) => p.clone().applyMatrix4(frame(S.at, S.ry));

function buildHall(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, L = H.w * 2 + 0.9, half = L / 2;
  for (const s of [-1, 0, 1]) {
    log(x, v3(s * H.w, -0.05, H.z1), v3(s * H.w, H.front, H.z1), 0.15, 0.125, POLE, 87000 + s, 0.012); log(x, v3(s * H.w, -0.05, H.z0), v3(s * H.w, H.back, H.z0), 0.14, 0.115, POLE, 87004 + s, 0.012);
    if (s) log(x, v3(s * H.w, -0.05, H.ridge), v3(s * H.w, H.top - 0.12, H.ridge), 0.15, 0.11, POLE, 87008 + s, 0.012);
    for (const [z, y] of [[H.z1, H.front], [H.z0, H.back]] as const) lashing(x, v3(s * H.w, y - 0.03, z), X, 0.16, 87012 + s + z, 5);
    log(x, v3(s * H.w, H.front - 0.42, H.z1 + 0.5), v3(s * H.w, H.top + 0.02, H.ridge), 0.07, 0.06, POLE, 87020 + s, 0.008, 'both'); log(x, v3(s * H.w, H.back - 0.36, H.z0 - 0.35), v3(s * H.w, H.top + 0.02, H.ridge), 0.07, 0.06, POLE, 87024 + s, 0.008, 'both');
    // Kopfbänder an den vorderen Pfosten
    for (const d of [-1, 1]) if (Math.abs(s + d) < 2) log(x, v3(s * H.w, H.front - 0.8, H.z1), v3(s * H.w + d * 0.7, H.front - 0.06, H.z1), 0.055, 0.05, POLE, 87028 + s * 3 + d, 0.01, 'none');
    if (s) log(x, v3(s * H.w, H.back - 0.02, H.z0 - 0.15), v3(s * H.w, H.front - 0.02, H.z1 + 0.15), 0.08, 0.075, POLE, 87034 + s, 0.008, 'both');
    for (const z of [H.z1, H.z0]) for (let i = 0; i < 5; i++) t.pebble(v3(s * H.w + Math.sin(i * 1.26) * 0.22, 0.05, z + Math.cos(i * 1.26) * 0.22), 0.13, 0.1, 0.12, 87040 + i + z * 3);
  }
  for (const [y, z] of [[H.front, H.z1], [H.back, H.z0], [H.top - 0.14, H.ridge]] as const) log(x, v3(-half + 0.1, y, z), v3(half - 0.1, y + 0.02, z), 0.11, 0.1, POLE, 87050 + z, 0.008, 'both');
  const sag = (s: number) => -0.09 * Math.sin((s / L) * Math.PI), o = { S: L, closed: false, courses: 6, run: 2.4, thick: 0.2, density: 0.42, cell: 0.26 };
  thatch(x, (s, k) => v3(-half + s, lerp(H.front - 0.38, H.top + 0.1, k) + sag(s), lerp(H.z1 + 0.62, H.ridge, k)), { ...o, seed: 87100 });
  thatch(x, (s, k) => v3(half - s, lerp(H.back - 0.32, H.top + 0.1, k) + sag(s), lerp(H.z0 - 0.45, H.ridge, k)), { ...o, seed: 87200 });
  ridgeRoll(x, (k) => v3(lerp(-half - 0.12, half + 0.12, k), H.top + 0.29 - 0.09 * Math.sin(k * Math.PI), H.ridge), Z, 0.17, 5, 87300);
  // Rückwand und linker Giebel aus aufrecht gestellten Brettern: das eigene Erzeugnis
  const up = (px: number, z: number, ry: number, h: number, w: number, s: number) => b.within(frame(v3(px, h / 2, z), ry), () => b.block(m.wood, 0, 0, 0, w, h, 0.055, shade([SPLIT, 0xe9bd82, 0xcfa572][s % 3], s, 0.1), 'y', 0.1));
  const n = hi ? 22 : 7, dn = hi ? 11 : 4, D = H.z1 - 0.15 - H.z0;
  for (let i = 0; i < n; i++) up(lerp(-H.w + 0.12, H.w - 0.12, i / (n - 1)), H.z0 + 0.02 + (i % 2) * 0.05, 0, 1.55 + hash01(i + 87) * 0.16, ((H.w * 2) / n) * 1.06, 87320 + i);
  for (let i = 0; i < dn; i++) up(-H.w - 0.02 - (i % 2) * 0.05, lerp(H.z0 + 0.12, H.z1 - 0.3, i / (dn - 1)), Math.PI / 2, 1.6 + hash01(i + 88) * 0.2, (D / dn) * 1.06, 87350 + i);
  for (const y of [0.5, 1.3]) { log(x, v3(-H.w, y, H.z0 + 0.13), v3(H.w, y, H.z0 + 0.13), 0.045, 0.042, POLE, 87370 + y * 3, 0.006); log(x, v3(-H.w + 0.08, y, H.z0), v3(-H.w + 0.08, y, H.z1 - 0.15), 0.045, 0.042, POLE, 87374 + y * 3, 0.006); }
  // Beile und Hämmer hängen an der Rückwand
  for (let i = 0; i < 5; i++) { const px = 0.55 + i * 0.42; if (i % 2) maul(t, v3(px, 0.72, H.z0 + 0.22), v3(px + 0.04, 1.4, H.z0 + 0.2), X, 0.13, 87380 + i); else club(t, v3(px, 0.7, H.z0 + 0.22), v3(px, 1.46, H.z0 + 0.2), 1, 87380 + i); }
  boardStack(t, x, v3(-1.5, 0, -2.95), 0.0, 2.3, 4, 9, 87400, 2);
  boardStack(t, x, v3(-1.45, 0, -1.75), 0.03, 2.1, 2, 5, 87900, 1);
  buildShaveHorse(t, x);
}

/** Schnitzbank: schräger Auflegetisch, Klemmkopf, ein Brett in Arbeit. */
function buildShaveHorse(t: UrzeitBuilder, x: Ctx) {
  const { b, m } = t;
  b.within(frame(v3(1.4, 0, -2.0), -0.35), () => {
    for (const [px, z] of [[-0.7, -0.22], [-0.7, 0.22], [0.75, -0.2], [0.75, 0.2]] as const) log(x, v3(px * 1.12, 0, z * 1.25), v3(px, 0.48, z * 0.5), 0.045, 0.04, POLE, 88200 + px * 3 + z * 9, 0.005, 'none');
    b.block(m.wood, 0, 0.51, 0, 1.75, 0.09, 0.27, shade(SPLIT, 88210, 0.08), 'x', 0.15);
    b.within(frame(v3(0.42, 0.68, 0), 0, 0, -0.2), () => b.block(m.wood, 0, 0, 0, 0.85, 0.05, 0.22, shade(SPLIT, 88211, 0.08), 'x', 0.12));
    log(x, v3(0.3, 0.08, 0), v3(0.22, 0.95, 0), 0.035, 0.03, POLE, 88212, 0.005); b.block(m.wood, 0.22, 0.86, 0, 0.12, 0.15, 0.3, shade(POLE, 88213), 'z', 0.15);
    board(t, frame(v3(0.42, 0.75, 0), 0, 0, -0.2), 1.35, 0.17, 0.05, 88214);
    maul(t, v3(-0.7, 0.6, 0.02), v3(-0.35, 0.62, 0.05), Z, 0.09, 88215);
    shavings(t, v3(0.25, 0, 0.35), 0.75, 90, 88220, 0.75);
  });
}

function buildSaw(t: UrzeitBuilder, x: Ctx) {
  const { b, hi } = t, { y, r, cut } = S;
  b.within(frame(S.at, S.ry), () => {
    // Böcke aus gekreuzten Stämmen, längs verbunden
    for (const px of [-1.6, 1.6]) {
      for (const f of [-1, 1]) log(x, v3(px + f * 0.07, -0.05, f * 0.86), v3(px + f * 0.07, y + 0.32, -f * 0.36), 0.105, 0.085, POLE, 88300 + px * 3 + f, 0.008);
      lashing(x, v3(px, y - r - 0.12, 0), X, 0.15, 88310 + px, 6);
      log(x, v3(px, 0.42, -0.78), v3(px, 0.42, 0.78), 0.055, 0.05, POLE, 88312 + px, 0.006, 'both');
      for (const f of [-1, 1]) for (let i = 0; i < 4; i++) t.pebble(v3(px + Math.sin(i * 1.57) * 0.19, 0.05, f * 0.86 + Math.cos(i * 1.57) * 0.17), 0.12, 0.09, 0.11, 88320 + i + px * 5 + f);
    }
    for (const f of [-1, 1]) log(x, v3(-1.85, 0.3, f * 0.72), v3(1.85, 0.3, f * 0.72), 0.06, 0.055, POLE, 88330 + f, 0.006, 'both');
    // Der Stamm: links noch ganz, rechts schon in zwei Hälften gesägt, am Ende hält ein Keil den Schnitt offen
    t.log(v3(-2.35, y, 0), v3(cut - 0.04, y, 0), r * 1.03, r, { tint: bark(88340), seed: 88340, seg: 20, rings: 7, knots: 2, bend: 0.006 });
    cleftLog(t, cut - 0.05, 2.3, y, r * 0.99, (px) => lerp(0.012, 0.045, (px - cut) / (2.3 - cut)), 88350, true, 0.15);
    wedge(t, v3(1.95, y + 0.04, 0), 0.36, 88352, 0);
    // Rötelstrich: So weit geht der Schnitt
    if (hi) stroke(t, range(-2.3, cut - 0.05, 16).map((px) => v3(px, y + r * 1.075 + 0.012, 0.006 * Math.sin(px * 4))), () => Y, 0.035, OCHRE);
    sawdust(t, v3(cut, 0, -0.3), 0.85, 0.3, 88360);
    // Widerlager der Federstange: zwei gekreuzte Stützen, hinten ein Pflock
    for (const f of [-1, 1]) log(x, v3(FORK.x + f * 0.5, -0.05, FORK.z - 0.12), v3(FORK.x - f * 0.16, FORK.y + 0.34, FORK.z), 0.075, 0.06, POLE, 88370 + f, 0.008);
    lashing(x, v3(FORK.x, FORK.y - 0.02, FORK.z), Y, 0.13, 88374, 5);
    // Rampe für den nächsten Stamm
    for (const px of [-2.0, -1.25]) log(x, v3(px, 0.02, -1.9), v3(px, y - 0.42, -0.42), 0.085, 0.07, POLE, 88380 + px, 0.008, 'both');
    // Achse des Tritts
    for (const f of [-1, 1]) log(x, v3(cut + f * 0.24, -0.05, 1.45), v3(cut + f * 0.24, 0.24, 1.45), 0.05, 0.045, POLE, 88390 + f, 0);
    log(x, v3(cut - 0.34, 0.12, 1.45), v3(cut + 0.34, 0.12, 1.45), 0.035, 0.033, POLE, 88393, 0, 'both');
  });
}

/** Rahmensäge; Ursprung = Stammmitte am Blatt. Das Blatt steht längs zum Stamm, die Holme laufen links und rechts daran vorbei. */
function buildFrameSaw(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, h = 0.98, w = 0.47;
  for (const s of [-1, 1]) { log(x, v3(0, -h - 0.1, s * w), v3(0, h + 0.1, s * w), 0.05, 0.046, 0xe3b67c, 88400 + s, 0.004, 'both'); log(x, v3(0, s * h, -w - 0.13), v3(0, s * h, w + 0.13), 0.06, 0.055, 0xc96a42, 88404 + s, 0.004, 'both'); for (const f of [-1, 1]) lashing(x, v3(0, s * h, f * w), Y, 0.068, 88408 + s * 3 + f, 5); }
  // Blatt: zähe Eichenleiste, in die Kante sind Feuersteinzähne gekittet
  b.block(m.wood, 0.03, 0, 0, 0.17, h * 2, hi ? 0.024 : 0.05, new THREE.Color(0xa8703e), 'y', 0.1);
  const n = hi ? 26 : 0;
  for (let i = 0; i < n; i++) { const y = lerp(-h + 0.1, h - 0.1, i / (n - 1)); b.beam(m.stone, v3(-0.045, y, 0), v3(-0.135, y - 0.014, 0), 0.026, 0.07, shade(i % 4 ? 0x747884 : FLINT, i, 0.2), { up: Y, h1: 0.012, w1: 0.008, bevel: 0 }); }
  // Seile: oben zur Federstange, unten zum Tritt
  const c = shade(ROPE, 3);
  t.tube(m.rope, [v3(0, h, 0), v3(0, TIP.y - S.y, 0)], hi ? 0.02 : 0.03, X, c, { sides: hi ? 5 : 3 }); t.tube(m.rope, [v3(0, -h, 0), v3(0, 0.3 - S.y, 0)], hi ? 0.02 : 0.03, X, c, { sides: hi ? 5 : 3 });
  t.coil(v3(0, h, 0), Z, 0.056, 5, 0.018, 88420); t.coil(v3(0, -h, 0), Z, 0.056, 5, 0.018, 88421);
}
/** Federnde Stange, Ursprung = Auflager; vorn hängt die Säge. */
function buildSpring(t: UrzeitBuilder) {
  const { m, hi } = t, tip = TIP.clone().sub(FORK), tail = v3(-tip.x * 1.35, -2.2, -tip.z * 1.25), pts = range(-1, 1, hi ? 16 : 4).map((k) => (k < 0 ? tail.clone().multiplyScalar(-k) : tip.clone().multiplyScalar(k)).add(v3(0, 0.3 * (1 - k * k) - 0.18, 0)));
  t.tube(m.wood, pts, (k) => 0.078 - k * 0.044, X, peeled(88430), { sides: hi ? 10 : 4, vScale: 1.1 });
  t.coil(tip.clone().add(v3(0, -0.19, -0.02)), v3(0, 0.6, 1), 0.04, 6, 0.018, 88431);
}
function buildTreadle(t: UrzeitBuilder) {
  board(t, frame(v3(0, 0.03, -0.72), Math.PI / 2), 1.62, 0.26, 0.055, 88440);
  t.coil(v3(0, 0.03, -1.42), X, 0.05, 3, 0.018, 88441);
}

/** Rechts vorn: Stamm mit Keilen spalten, daneben die gespaltenen Bretter. */
function buildSplitting(t: UrzeitBuilder, x: Ctx) {
  const r = 0.36;
  t.b.within(frame(v3(3.05, 0, 2.35), 0.62), () => {
    for (const px of [-0.8, 0.8]) log(x, v3(px, 0.075, -0.6), v3(px, 0.075, 0.6), 0.08, 0.075, POLE, 88500 + px, 0.006, 'both');
    const gap = (px: number) => 0.01 + 0.15 * smoothstep(px, -1.25, 1.25);
    cleftLog(t, -1.25, 1.25, 0.15 + r, r, gap, 88510);
    for (const [i, px] of [0.95, 0.4, -0.15].entries()) wedge(t, v3(px, 0.15 + r * (1.35 - i * 0.06), 0), 0.5 - i * 0.04, 88520 + i, Math.PI / 2 * 0);
    maul(t, v3(-0.45, 0.94, 0.52), v3(-0.72, 0.17 + r * 2.05, 0.06), v3(1, 0, 0.3), 0.19, 88530);
    for (let i = 0; i < 5; i++) board(t, frame(v3(0.1 + (hash01(i) - 0.5) * 0.12, 0.05 + Math.floor(i / 2) * 0.07, 0.8 + (i % 2) * 0.3), (hash01(i + 3) - 0.5) * 0.08), 2.1, 0.27, 0.055, 88540 + i);
    shavings(t, v3(0.2, 0, 0.1), 1.45, 90, 88560, 0.1);
  });
}

function buildYardParts(t: UrzeitBuilder, x: Ctx) {
  const { m } = t;
  // Rundholz, von Pflöcken gehalten; Schnittflächen nach vorn
  t.b.within(frame(v3(-4.35, 0, -0.75), 0.1), () => {
    const r = 0.24;
    for (const z of [-0.9, 0.9]) t.log(v3(-0.95, 0.08, z), v3(0.95, 0.08, z), 0.085, 0.08, { tint: bark(88600 + z), seed: 88600 + z, seg: 9 });
    [3, 2, 1].forEach((n, j) => { for (let i = 0; i < n; i++) { const s = 88610 + j * 20 + i * 3, rr = r * (0.93 + hash01(s) * 0.12), px = (i - (n - 1) / 2) * r * 2.04, y = 0.16 + r + j * r * 1.75, off = (hash01(s + 1) - 0.5) * 0.24, clean = hash01(s + 2) > 0.7; t.log(v3(px, y, -1.4 + off), v3(px, y, 1.4 + off), rr, rr * 0.95, { mat: clean ? m.wood : m.bark, tint: clean ? peeled(s) : bark(s), seed: s, seg: 15, rings: 6, knots: 2, bend: 0.01 }); } });
    for (const s of [-1, 1]) for (const z of [-0.95, 0.95]) t.log(v3(s * 0.82, -0.05, z), v3(s * 0.88, 0.85, z), 0.055, 0.045, { mat: m.wood, tint: peeled(88650 + s + z), seed: 88650 + s * 3 + z, seg: 9, rings: 3, point: 0.12 });
  });
  boardRow(t, x, v3(4.45, 0, -0.75), 1.42, 2.5, 9, 2.25, 88700);
  // Schlitten mit Brettern, fertig zum Abholen
  const SL = frame(v3(0.65, 0, 4.35), 0.12);
  sled(t, SL);
  t.b.within(SL, () => { for (let i = 0; i < 9; i++) { const j = Math.floor(i / 3); board(t, frame(v3(((i % 3) - 1) * 0.27, 0.4 + j * 0.062, (hash01(i + 5) - 0.5) * 0.12), Math.PI / 2 + (hash01(i) - 0.5) * 0.03), 1.75, 0.25, 0.055, 88800 + i); } if (t.hi) for (const z of [-0.45, 0.4]) t.tube(m.rope, [v3(-0.43, 0.32, z), v3(-0.43, 0.575, z), v3(0, 0.585, z), v3(0.43, 0.575, z), v3(0.43, 0.32, z)], 0.017, Z, shade(ROPE, z * 5), { sides: 5 }); });
  // Hackklotz mit Beil, Korb voller Keile, Seil, Krug, Sitzstamm
  const B = v3(-3.55, 0, 3.3);
  t.log(B.clone().setY(-0.04), B.clone().setY(0.5), 0.32, 0.3, { tint: bark(88850), seed: 88850, seg: 18, rings: 4, ground: true, bend: 0 });
  club(t, B.clone().add(v3(0.55, 1.02, 0.25)), B.clone().add(v3(0.02, 0.56, 0.02)), 1, 88855);
  shavings(t, B, 0.95, 60, 88860, 0.15);
  t.b.within(frame(v3(1.3, 0, 2.75)), () => { basket(t, 0.25, 0.3, 88900, false, 0xe6b67c); if (t.hi) for (let i = 0; i < 9; i++) t.b.within(frame(v3(Math.sin(i * 2.4) * 0.12, 0.2, Math.cos(i * 2.4) * 0.12), i, (hash01(i) - 0.5) * 0.7, (hash01(i + 4) - 0.5) * 0.7), () => wedge(t, v3(0, 0, 0), 0.26, 88910 + i)); });
  ropeCoil(t, v3(1.95, 0.02, 3.65), 0.24, 5, 88930);
  pot(x, 'amphora', 'band', v3(-3.6, 0, 1.0), 0.7, 88940, { handles: 2 }); pot(x, 'jug', 'cream', v3(-3.3, 0, 1.25), 0.36, 88941, { handles: 1 });
  seat(t, v3(-1.5, 0, 4.6), 0.1, 1.05, 0.18, 88950);
}

const YARD: WorkYard = {
  key: 'saegewerk-1', distance: 52, seed: 89000, motif: 'saw', sign: v3(-3.0, 0, 4.35), signH: 3.1, torches: [v3(-4.75, 0, 2.3), v3(2.45, 0, 4.75)],
  fill: (t, x) => {
    const light = new THREE.Color(0xf0d09a), c0 = inSaw(v3(S.cut, 0, 0));
    yard(t, R, rim, (px, z, c) => { c.lerp(light, 0.55 * Math.max(1 - smoothstep(Math.hypot(px - c0.x, z - c0.z), 0.8, 2.2), 1 - smoothstep(Math.hypot(px - 3.05, z - 2.35), 0.6, 1.9))); return 1.1; });
    buildHall(t, x); buildSaw(t, x); buildSplitting(t, x); buildYardParts(t, x);
    shavings(t, c0, 1.7, 80, 89100, 0.2);
    dressYard(t, R, rim, 80, 80, (px, z) => Math.hypot(px, z) < R - 0.1 && !(Math.abs(px) < H.w + 0.2 && z < H.z1 && z > H.z0 - 0.2) && Math.hypot(px + 4.35, z + 0.75) > 1.6 && Math.hypot(px - 4.45, z + 0.75) > 1.3);
  },
  moving: [
    { name: 'saege', at: inSaw(v3(S.cut, S.y, 0)), ry: S.ry, build: buildFrameSaw, move: (o, t) => { o.position.y = S.lift * Math.sin(t * SPEED); } },
    { name: 'feder', at: inSaw(FORK), ry: S.ry, build: buildSpring, move: (o, t) => { o.rotation.x = -(S.lift / Math.abs(FORK.z)) * Math.sin(t * SPEED); } },
    { name: 'tritt', at: inSaw(v3(S.cut, 0.12, 1.45)), ry: S.ry, build: buildTreadle, move: (o, t) => { o.rotation.x = 0.13 + (S.lift / 1.42) * Math.sin(t * SPEED); } },
  ],
};

export const saegewerkModel = (kit: BauKit, far = false): THREE.Group => yardModel(kit, far, YARD);
/** Sägewerk fürs Spiel: Säge, Federstange und Tritt laufen im selben Takt. */
export const buildSaegewerk = (kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group => buildWorkYard(kit, daylight, anims, YARD);
