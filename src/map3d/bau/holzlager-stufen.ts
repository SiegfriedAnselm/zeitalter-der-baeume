// Holzlager, Ausbaustufen 2–6 (s_woodstore). Immer dasselbe Bild: ein langes, vorn offenes Haus mit drei Feldern, links Stämme, in der Mitte Stangen, rechts Scheite.
// Neu ab Stufe 2: über dem mittleren Feld ein Speichergiebel mit Kranbalken. Ein Bündel wird vom Wagen in den Speicher gezogen und wieder herabgelassen.
// Im Hof bleiben Hackklotz und Sägebock. 2 Langhaus aus Lehm unter Stroh, 3 Magazin mit roten Säulen (Knossos), 4 Halle aus Marmor mit Tempelgiebeln (Zea, Halle des Philon),
// 5 Steinhaus mit Bögen, Rundtürmen und Kranbalken (Speicher der Hansestädte), 6 Arsenal mit Bogenhallen und Kuppel (Venedig). Meter (Platz 5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { axes, crown, stoneWall } from './antikhof';
import * as B from './bronze';
import { finial } from './gotik';
import { split } from './lager';
import { BEAM, coil, court, craneBeam, dray, bedOf, dunnage, ground, hoistParts, hollow, logRack, poleBundle, splitRack, trunkDisc, type Hoist, type Rack } from './lager-stufen';
import { daubDots, daubStripe, daubWall, flatWall, log, OCHRE as EARTH_RED, POLE, ridgeRoll, thatch } from './jungstein';
import { hash01 } from './kit';
import { club, torch, TORCH_H } from './krieger';
import { coneRoof, corbelRing, cornice, cresset, drum, gableRoof, onFace, QUOIN, quoins, treeShield, wall, type Box } from './mittelalter';
import { ASHLAR_TONES, BLUE as REN_BLUE, CORNICE_H, dome, domeLantern, facade, hipRoof, pilaster, rustica, starCornice, stringCourse, tone, type Bay } from './renaissance';
import { SLATE } from './stahl';
import { eachSide, polySlab, type Kits, type Stages } from './stufen';
import { frame, pick, shade, TAU, v3 } from './teile';
import { bark, FRESH, peeled } from './urzeit';

const { lerp } = THREE.MathUtils;

const R = 4.5, C = 1.5, ZB = -3.55, ZF = 0, CF = 0.35, ZC = (ZB + ZF) / 2, OUT = 1.75;
/** Je Stufe: halbe Länge, Sockel, lichte Höhe der Felder, Geschosse übereinander, Speicherboden, Oberkante der Luke, Radius der Rolle. Der Vorrat selbst wächst sichtbar mit (Spieler, 24.12.). */
const D: Record<number, { X: number; P: number; H: number; F: number; L: number; O: number; r: number }> = {
  2: { X: 3.5, P: 0.16, H: 2.65, F: 1, L: 3.05, O: 4.8, r: 0.17 }, 3: { X: 3.6, P: 0.32, H: 3.3, F: 2, L: 3.98, O: 5.8, r: 0.18 }, 4: { X: 3.7, P: 0.42, H: 3.9, F: 2, L: 4.7, O: 6.57, r: 0.2 },
  5: { X: 3.75, P: 0.3, H: 4.55, F: 2, L: 5.3, O: 7.3, r: 0.21 }, 6: { X: 3.85, P: 0.4, H: 5.2, F: 2, L: 6.15, O: 8.2, r: 0.22 },
};
/** Höhe eines Geschosses und sein Boden. */
const storey = (n: number) => D[n].H / D[n].F, deckAt = (n: number, j: number) => D[n].P + j * storey(n);
const axle = (n: number) => D[n].O - 0.07 - BEAM.h - 0.07 - D[n].r;
const BLOCK = v3(2.95, 0, 1.8), BOCK = v3(-2.95, 0, 1.75);
const outside = (x: number, z: number) => Math.hypot(x, z) > 3.6 && (z < -3.2 || Math.abs(x) > 3.9 || (z > 2.6 && Math.abs(Math.abs(x) - 2.7) > 1 && Math.abs(x) > 0.8));

/** Hackklotz mit Beil und Sägebock mit halb geschältem Stamm, auf jeder Stufe an derselben Stelle; Axt und Säge werden besser. */
function gear(k: Kits, n: number, y: number) {
  const { t, b, M, a, S } = k, { m, hi } = t, blade = n === 3 ? a.m.bronze : n === 6 ? S.r.iron : M.m.iron, bc = new THREE.Color([0, 0, 0, B.BRONZE, 0xb8c0c6, 0xc4ccd4, 0xd4dce4][n]);
  b.within(frame(BLOCK.clone().setY(y)), () => {
    t.log(v3(0, -0.03, 0), v3(0, 0.52, 0), 0.31, 0.28, { tint: bark(9500), seed: 9500, seg: 20, rings: 5, ground: true, knots: 2 });
    if (n === 2) b.within(new THREE.Matrix4().makeRotationZ(0.25).setPosition(v3(0.05, 0.67, 0)).scale(v3(1.25, 1.25, 1.25)), () => club(t, v3(-0.62, 0.42, 0), v3(0.12, 0.05, 0), 1, 9510));
    else {
      // Axt steckt mit der Schneide im Klotz
      t.log(v3(0.02, 0.63, 0), v3(-0.62, 1.02, 0), 0.026, 0.022, { mat: m.wood, tint: peeled(9511), seed: 9511, seg: 8, rings: 3 });
      b.within(frame(v3(0.02, 0.63, 0), 0, 0, 0.55), () => { b.block(blade, 0.02, 0.02, 0, 0.09, 0.1, 0.08, bc, 'y', 0.15); for (const s of [-1, 1]) b.quad(blade, ...((q: THREE.Vector3[]) => (s > 0 ? q : [q[1], q[0], q[3], q[2]]))([v3(-0.12, -0.17, s * 0.004), v3(0.1, -0.17, s * 0.004), v3(0.055, 0.0, s * 0.032), v3(-0.02, 0.0, s * 0.032)]) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3], bc); });
    }
    for (let i = 0; i < 9; i++) b.within(frame(v3(0.55 + (i % 3) * 0.14, 0.08 + Math.floor(i / 3) * 0.12, -0.12 + (i % 2) * 0.08), 0.35 + (hash01(i) - 0.5) * 1.1), () => split(t, 0, i % 2 ? 0.08 : -0.06, -0.26, 0.26, 0.16, (i % 2 ? -2.2 : 0.9) + hash01(i + 3) * 0.7, 9520 + i));
    if (hi) for (let i = 0; i < 46; i++) { const e = hash01(i) * TAU, r = 0.34 + hash01(i + 80) * 0.45, q = hash01(i + 7) * 3; b.within(frame(v3(Math.sin(e) * r, 0.03, Math.cos(e) * r), q), () => b.beam(m.wood, v3(-0.04, 0, 0), v3(0.04, 0.012, 0), 0.03, 0.009, shade(FRESH, i, 0.12), { bevel: 0 })); }
  });
  b.within(frame(BOCK.clone().setY(y), 0.06), () => {
    for (const s of [-1, 1]) { for (const z of [-1, 1]) t.log(v3(s * 0.66, -0.04, z * 0.34), v3(s * 0.66, 0.92, -z * 0.25), 0.05, 0.043, { mat: m.wood, tint: peeled(9600 + s + z), seed: 9600 + s * 2 + z, seg: 8, rings: 2 }); if (hi) t.lash(v3(s * 0.66, 0.52, 0), v3(0, 0.96, -0.6), 0.046, v3(0, 0.96, 0.6), 0.046, v3(1, 0, 0), 9610 + s, 4, 0.014, true); }
    b.beam(m.wood, v3(-0.62, 0.3, 0), v3(0.62, 0.3, 0), 0.05, 0.05, peeled(9615), { bevel: 0.2 });
    t.log(v3(-0.98, 0.76, 0), v3(0.12, 0.76, 0), 0.16, 0.155, { mat: m.wood, tint: shade(FRESH, 4, 0.05), seed: 9620, seg: 16, rings: 4, bend: 0, knots: 1 }); t.log(v3(0.1, 0.76, 0), v3(0.95, 0.77, 0), 0.173, 0.16, { tint: bark(9621), seed: 9620, seg: 16, rings: 4, bend: 0, knots: 1 });
    // Säge im Schnitt: ab der Bronzezeit
    if (n > 2) { const x = -0.36; b.beam(blade, v3(x, 0.8, -0.52), v3(x, 0.8, 0.52), 0.012, 0.09, bc, { bevel: 0 }); for (const s of [-1, 1]) b.beam(m.wood, v3(x, 0.72, s * 0.52), v3(x, 1.18, s * 0.47), 0.035, 0.05, shade(0xb98d5e, s), { bevel: 0.2 }); b.beam(m.wood, v3(x, 0.98, -0.49), v3(x, 0.98, 0.49), 0.03, 0.04, shade(0xb98d5e, 3), { bevel: 0.2 }); if (hi) b.tube(m.rope, [v3(x, 1.16, -0.47), v3(x, 1.14, 0), v3(x, 1.16, 0.47)], [0.011], new THREE.Color(0xd8b884), 5); }
  });
  coil(k, v3(1.75, y + 0.01, 0.95), 9700);
  b.within(frame(v3(0.0, y, OUT), Math.PI / 2), () => dray(k, n, 9750));
}

// ── Ware ────────────────────────────────────────────

const rack = (n: number, i: number, j = 0): Rack => { const { X } = D[n], o = { y: deckAt(n, j) + (j ? 0.02 : 0.13), h: storey(n) - (j ? 0.31 : 0.42) - (i ? 0 : 0.05), z0: ZB + 0.4 }; return i === 0 ? { ...o, x0: -C + 0.34, x1: C - 0.34, z1: CF - 0.45 } : i < 0 ? { ...o, x0: -X + 0.36, x1: -C - 0.16, z1: ZF - 0.35 } : { ...o, x0: C + 0.16, x1: X - 0.36, z1: ZF - 0.35 }; };
const stock = (n: number) => (k: Kits, fill: number) => {
  // Geschoss für Geschoss von unten her
  const { L, F, O } = D[n]; for (let j = 0; j < F; j++) { const q = THREE.MathUtils.clamp(fill * F - j, 0, 1); if (!q) break; logRack(k, rack(n, -1, j), 0.2, 8420 + j * 700, 0.85, q); logRack(k, rack(n, 0, j), k.far ? 0.19 : 0.105, 8600 + j * 700, 0.45, q); splitRack(k, rack(n, 1, j), 8900 + j * 700, q); }
  // Stangen auf dem Speicherboden, hinter dem Bündel; von weitem ein Block
  const h = O - L - 0.85, q: Rack = { x0: -1.08, x1: 1.08, y: L + 0.02, h, z0: -2.45, z1: -1.4 };
  if (!k.far) logRack(k, q, 0.105, 8300, 0.45, fill); else if (fill) k.b.block(k.t.m.wood, 0, q.y + (h * fill) / 2, (q.z0 + q.z1) / 2, q.x1 - q.x0, h * fill, q.z1 - q.z0, shade(0xe3bb84, 2), 'z', 0);
};
/** Räume hinter den Öffnungen: drei Felder und der Speicher. */
function rooms(k: Kits, n: number, mat: THREE.Material, c: number, floor: number) {
  const { X, P, H, L, O } = D[n], f = { floor: new THREE.Color(floor) }, y1 = P + H + 0.02;
  hollow(k, { x0: -X + 0.24, x1: -C - 0.06, y0: P + 0.012, y1, z0: ZB + 0.24, z1: ZF - 0.02 }, mat, c, f); hollow(k, { x0: C + 0.06, x1: X - 0.24, y0: P + 0.012, y1, z0: ZB + 0.24, z1: ZF - 0.02 }, mat, c, f);
  hollow(k, { x0: -C + 0.2, x1: C - 0.2, y0: P + 0.012, y1, z0: ZB + 0.24, z1: CF - 0.02 }, mat, c, f); hollow(k, { x0: -C + 0.2, x1: C - 0.2, y0: L + 0.012, y1: O + 0.12, z0: -2.55, z1: CF - 0.02 }, mat, c);
  for (const i of [-1, 0, 1]) { const q = rack(n, i); dunnage(k, q.x0, q.x1, P, [q.z0 + 0.35, q.z1 - 0.35], 8400 + i * 5); }
  // Zwischenböden aus Bohlen auf einem kräftigen Balken
  for (let j = 1; j < D[n].F; j++) for (const i of [-1, 0, 1]) { const q = rack(n, i, j), w = i ? 0.14 : 0.16, x0 = q.x0 - w, x1 = q.x1 + w, y = deckAt(n, j), zf = (i ? ZF : CF) - 0.2; k.b.block(k.x.m.wood, (x0 + x1) / 2, y - 0.05, (ZB + 0.26 + zf) / 2, x1 - x0, 0.09, zf - ZB - 0.26, shade(0xcfa878, i + 3), 'x', 0); k.b.block(k.x.m.wood, (x0 + x1) / 2, y - 0.12, zf - 0.02, x1 - x0, 0.22, 0.14, shade(0xb98d5e, i + 5), 'x', 0.1); }
}

// ── Stufe 2: Langhaus aus Lehm unter Stroh ──────────
function longhouse(k: Kits) {
  const { t, x, b, far } = k, m = x.m, { X, P, H, L, O } = D[2], eave = 2.8, top = 4.38, W = 2.02, ce = 3.95, ct = 6.32, under = (z: number) => lerp(top, eave, Math.abs(z - ZC) / (ZF + 0.45 - ZC)) - 0.12, gable = (px: number) => lerp(ct, ce, Math.abs(px) / W) - 0.14;
  ground(k, R, outside);
  b.quad(m.daub, v3(-X - 0.12, P, CF + 0.12), v3(X + 0.12, P, CF + 0.12), v3(X + 0.12, P, ZB), v3(-X - 0.12, P, ZB), new THREE.Color(0xe6c294), 1);
  for (let i = 0, N = far ? 8 : 17; i < N; i++) { const px = lerp(-X, X, (i + 0.5) / N); t.pebble(v3(px, 0.08, CF + 0.14), (X / N) * 1.12, 0.15, 0.17, 300 + i); }
  // Außenwände mit rotem Fuß, Giebel oben mit Malerei
  const dado: [number, number] = [0.4, EARTH_RED], cell = 0.36;
  daubWall(x, flatWall(v3(X, P, ZB), v3(-X, P, ZB)), { s0: 0, s1: X - C, top: under(ZB) - P, seed: 320, tint: 0xf6d6a2, dado, cell, posts: 1.0 }); daubWall(x, flatWall(v3(X, P, ZB), v3(-X, P, ZB)), { s0: X + C, s1: X * 2, top: under(ZB) - P, seed: 322, tint: 0xf6d6a2, dado, cell, posts: 1.0 });
  daubWall(x, flatWall(v3(C, P, ZB), v3(-C, P, ZB)), { s0: 0, s1: C * 2, top: (s) => gable(C - s) - P, seed: 324, tint: 0xfbe2b4, dado, cell });
  for (const s of [-1, 1]) {
    const at = s > 0 ? flatWall(v3(X, P, ZF), v3(X, P, ZB)) : flatWall(v3(-X, P, ZB), v3(-X, P, ZF));
    daubWall(x, at, { s0: 0, s1: ZF - ZB, top: (q) => under(s > 0 ? ZF - q : ZB + q) - P, seed: 330 + s, tint: 0xf9dcaa, dado, cell, posts: 1.2 }); if (!far) { daubStripe(x, at, 0.3, ZF - ZB - 0.3, 1.5, 0.07, 0x9c4a2c, () => false, 0.09, 0.34); daubDots(x, at, 0.4, ZF - ZB - 0.4, 1.25, 0.04, 0.24, 0x7a4a2e); }
    const up = s > 0 ? flatWall(v3(C, P + H, CF), v3(C, P + H, ZB)) : flatWall(v3(-C, P + H, ZB), v3(-C, P + H, CF)); daubWall(x, up, { s0: 0, s1: CF - ZB, top: gable(C) - P - H, seed: 336 + s, tint: 0xfbe2b4, cell, footless: true });
    // Stirn der Zwischenwände und Giebelfelder neben der Luke
    const jamb = 1.02; daubWall(x, flatWall(v3(s > 0 ? jamb : -C, P + H, CF), v3(s > 0 ? C : -jamb, P + H, CF)), { s0: 0, s1: C - jamb, top: (q) => gable(s > 0 ? jamb + q : C - q) - P - H, seed: 340 + s, tint: 0xfbe2b4, cell: 0.24, footless: true });
    t.log(v3(s * jamb, L - 0.1, CF + 0.05), v3(s * jamb, O + 0.02, CF + 0.05), 0.085, 0.075, { mat: m.wood, tint: shade(POLE, 350 + s), seed: 350 + s, seg: 10 });
  }
  const over = flatWall(v3(-1.02, O - 0.02, CF), v3(1.02, O - 0.02, CF)); daubWall(x, over, { s0: 0, s1: 2.04, top: (q) => gable(-1.02 + q) - O + 0.02, seed: 344, tint: 0xfbe2b4, cell: 0.2, footless: true });
  log(x, v3(-1.3, O - 0.02, CF + 0.1), v3(1.3, O - 0.02, CF + 0.1), 0.09, 0.08, POLE, 352, 0.01, 'both'); log(x, v3(-C - 0.2, L - 0.12, CF + 0.08), v3(C + 0.2, L - 0.12, CF + 0.08), 0.12, 0.11, POLE, 353, 0.01, 'both');
  // Pfosten und Riegel vor den Feldern, rot und weiß bemalt
  for (const px of [-X + 0.12, -C, C, X - 0.12]) t.log(v3(px, -0.05, Math.abs(px) < 2 ? CF : ZF), v3(px, Math.abs(px) < 2 ? L - 0.1 : P + H + 0.05, Math.abs(px) < 2 ? CF : ZF), 0.15, 0.125, { mat: t.m.wood, tint: shade(0xe6b67c, 360 + px), seed: 360 + px, seg: 14, rings: 8, bend: 0.01, ground: true, stops: far ? [] : [0.85, 0.86, 1.05, 1.06, 1.25, 1.26], paint: (y) => (y > 0.855 && y < 1.055 ? new THREE.Color(EARTH_RED) : y > 1.055 && y < 1.255 ? new THREE.Color(0xf6ead0) : null) });
  for (const s of [-1, 1]) log(x, v3(s * (C + 0.02), P + H + 0.06, ZF), v3(s * (X + 0.3), P + H + 0.06, ZF), 0.11, 0.1, POLE, 356 + s, 0.01, 'end');
  // Dächer: zwei Flügel, darüber quer der hohe Speicher
  rooms(k, 2, m.daub, 0xf0cc96, 0xdcb886);
  for (const s of [-1, 1]) {
    const S = X + 0.45 - C; for (const f of [-1, 1]) thatch(x, (u, q) => { const e = (f * s > 0 ? u : S - u) + C; return v3(s * e, lerp(eave, top, q) - 0.1 * Math.sin(q * Math.PI), ZC + f * (ZF + 0.45 - ZC) * (1 - q)); }, { S, closed: false, courses: 6, run: 2.75, thick: 0.2, seed: 370 + s * 3 + f, density: 0.2, cell: 0.32 });
    ridgeRoll(x, (q) => v3(s * lerp(C + 0.02, X + 0.5, q), top + 0.1, ZC), v3(0, 0, 1), 0.17, 2, 380 + s);
    const S2 = CF + 0.5 - ZB + 0.35; thatch(x, (u, q) => v3(s * W * (1 - q), lerp(ce, ct, q) - 0.12 * Math.sin(q * Math.PI), s > 0 ? CF + 0.5 - u : ZB - 0.35 + u), { S: S2, closed: false, courses: 7, run: 3.1, thick: 0.22, seed: 390 + s, density: 0.2, cell: 0.32 });
  }
  ridgeRoll(x, (q) => v3(0, ct + 0.12, lerp(ZB - 0.4, CF + 0.56, q)), v3(1, 0, 0), 0.2, 4, 396);
  craneBeam(k, 2, axle(2), D[2].r, -2.4, OUT + 0.45, 397); b.within(frame(v3(0, 5.38, CF + 0.02)), () => trunkDisc(k, 2, 0.28, 398));
  gear(k, 2, 0); for (const s of [-1, 1]) torch(t, v3(s * 1.85, 0, 0.85), 1960 + s * 5);
}

// ── Stufe 3: Magazin mit roten Säulen ───────────────
function magazine(k: Kits) {
  const { a, b, far } = k, m = a.bronze, { X, P, H, L, O } = D[3], top = P + H + 0.66, T = O + 0.22;
  ground(k, R, outside, 50);
  b.slab(m.stone, -X - 0.25, X + 0.25, 0, P - 0.12, ZB - 0.15, CF + 0.5, B.STONE_TONES.map((q) => new THREE.Color(q))[1], { bev: 0.03 }); b.slab(m.stone, -X - 0.08, X + 0.08, P - 0.12, P, ZB - 0.05, CF + 0.25, new THREE.Color(B.LIMESTONE), { bev: 0.03 });
  for (const s of [-1, 1]) {
    const o: B.Body = { x0: s < 0 ? -X : C, x1: s < 0 ? -C : X, z0: ZB, z1: ZF, top };
    for (const side of [s < 0 ? 'left' : 'right', 'back'] as const) B.onSide(b, o, side, (w) => { B.plasterWall(b, m, w, top - P, [], 400 + s + w); B.orthostats(b, m, w, 0.5, 404 + s); B.stripe(b, m, w, 0.62, 0.14, B.RED); B.beamEnds(b, m, w, H + 0.18, 406 + s, 0.2, 0.42); B.stripe(b, m, w, H - 0.16, 0.12, B.BLUE); }, P);
    B.clayRoof(b, m, o, top, 410 + s); B.parapet(b, m, o, 0.3, 412 + s, [s < 0 ? 'left' : 'right', 'back', 'front']);
    b.within(frame(v3((o.x0 + o.x1) / 2, P + H, ZF)), () => { b.within(new THREE.Matrix4().makeScale(1, 0.79, 1), () => B.entablature(b, m, X - C + 0.02, 414 + s)); b.block(m.wood, 0, 0.02, -0.14, X - C, 0.1, 0.24, new THREE.Color(B.OCHRE), 'x', 0); });
    B.onSide(b, o, 'front', (w) => { b.quad(m.plaster, v3(-w / 2, H + 0.6, -0.02), v3(w / 2, H + 0.6, -0.02), v3(w / 2, top - P + 0.3, -0.02), v3(-w / 2, top - P + 0.3, -0.02), new THREE.Color(B.PLASTER), 2.4); }, P);
    // Zwei Säulenreihen übereinander, dazwischen ein bemalter Balken
    const mid = deckAt(3, 1); b.block(m.wood, (o.x0 + o.x1) / 2, mid - 0.1, ZF - 0.1, X - C, 0.22, 0.24, new THREE.Color(B.BLUE), 'x', 0.06); if (s > 0) b.block(m.wood, 0, mid - 0.1, CF - 0.09, C * 2 + 0.3, 0.24, 0.26, new THREE.Color(B.BLUE), 'x', 0.06);
    for (const [y0, y1, g] of [[P, mid - 0.2, 0], [mid + 0.01, P + H, 0.06]]) { B.column(b, m, s * (X - 0.2), ZF - 0.12, y0, y1, 0.72 - g, 416 + s + g); B.column(b, m, s * (C + 0.02), CF - 0.08, y0, y1 + (g ? 0.02 : 0), 0.84 - g, 418 + s + g); }
    B.horns(b, m, v3(s * (C + X) / 2, top + 0.36, ZF - 0.12), 0.72); B.horns(b, m, v3(s * (X - 0.14), top + 0.36, ZC), 0.66, Math.PI / 2);
  }
  rooms(k, 3, m.plaster, 0xf4dcb2, 0xe2cda2);
  // Speicherturm
  const q: B.Body = { x0: -C, x1: C, z0: ZB, z1: CF, top: T }, y0 = P + H;
  B.onSide(b, q, 'front', (w) => { B.plasterWall(b, m, w, T - y0, [{ x: 0, y: L - y0, w: 2.04, h: O - L, depth: 0.24 }], 420, 0xfbe6bc); for (const e of [-1, 1]) { b.block(m.wood, e * 1.1, (L + O) / 2 - y0, 0.04, 0.16, O - L, 0.14, new THREE.Color(B.RED), 'y', 0.08); b.block(m.wood, e * 1.1, O - 0.09 - y0, 0.05, 0.24, 0.18, 0.18, new THREE.Color(B.BLACK), 'y', 0.12); } b.block(m.wood, 0, L - y0 - 0.12, 0.08, w + 0.24, 0.2, 0.24, new THREE.Color(B.BLUE), 'x', 0.08); b.block(m.wood, 0, O - y0 + 0.08, 0.05, 2.5, 0.16, 0.18, new THREE.Color(B.OCHRE), 'x', 0.08); }, y0);
  for (const side of ['left', 'right', 'back'] as const) B.onSide(b, q, side, (w) => { const lo = side === 'back' ? P : y0; B.plasterWall(b, m, w, T - lo, [], 424 + w, 0xfbe6bc); B.stripe(b, m, w, T - lo - 0.5, 0.16, B.RED); if (!far) B.stripe(b, m, w, T - lo - 0.72, 0.08, B.BLUE); if (side === 'back') B.orthostats(b, m, w, 0.5, 426); }, side === 'back' ? P : y0);
  for (const side of ['front', 'left', 'right', 'back'] as const) B.onSide(b, q, side, (w) => b.within(new THREE.Matrix4().makeScale(1, 0.85, 1), () => B.entablature(b, m, w + 0.1, 428)), T);
  const roof = T + 0.72; B.clayRoof(b, m, { ...q, top: roof }, roof - 0.04, 430); for (const [px, pz, ry] of [[0, CF - 0.1, 0], [-C + 0.1, ZC, Math.PI / 2], [C - 0.1, ZC, Math.PI / 2], [0, ZB + 0.1, 0]] as const) B.horns(b, m, v3(px, roof + 0.02, pz), px ? 0.8 : 1.15, ry);
  craneBeam(k, 3, axle(3), D[3].r, -2.4, OUT + 0.5, 432); b.within(frame(v3(0, L - 0.34, CF + 0.04)), () => trunkDisc(k, 3, 0.2, 433));
  gear(k, 3, 0); for (const s of [-1, 1]) B.brazier(b, m, v3(s * 2.02, 0, 1.0));
}

// ── Stufe 4: Halle aus Marmor ───────────────────────
const clear4 = (x: number, z: number) => !(Math.abs(x) < 4 && z < 0.85 && z > -3.9);
/** Gebälk zwischen den beiden Säulenreihen (Stoa des Attalos), Oberkante = Boden des zweiten Geschosses. */
function tier4({ a, b }: Kits, x: number, w: number, z: number, seed: number) {
  const { m } = a, y = deckAt(4, 1); b.slab(m.marble, x - w / 2, x + w / 2, y - 0.24, y, z - 0.4, z, A.marble(seed), { bev: 0.02, under: true });
  b.band(m.paint, v3(x - w / 2, y - 0.2, z + 0.004), v3(x + w / 2, y - 0.2, z + 0.004), v3(x + w / 2, y - 0.05, z + 0.004), v3(x - w / 2, y - 0.05, z + 0.004), A.BAND.meander, Math.round(w / 0.15));
}
function stoa(k: Kits) {
  const { a, b, far } = k, { m } = a, { X, P, H, L, O } = D[4], wing = (X - C) / 2, hz = (ZF - ZB) / 2, kk = 0.42, y1 = P + H, T = O + 0.14;
  ground(k, R, outside, 30); court(k, 4, 4.05, 0.72, clear4, [[-1.1, 1.1]]);
  for (const [e, y] of [[0.42, P - 0.28], [0.26, P - 0.14], [0.1, P]] as const) b.slab(m.marble, -X - e, X + e, y - 0.14, y, ZB - e, CF + e + 0.12, A.marble(e * 40), { bev: 0.02 });
  for (const s of [-1, 1]) {
    const cx = s * (C + X) / 2;
    b.within(frame(v3(cx, P, 0)), () => { b.within(frame(v3(0, 0, ZB), Math.PI), () => stoneWall(a, X - C, H, [], 440 + s)); b.within(frame(v3(s * (X - C) / 2, 0, ZC), s * Math.PI / 2), () => stoneWall(a, ZF - ZB, H, [0.75, 2.6].map((y) => ({ x: 0, y, w: 0.6, h: 0.8 })), 442 + s)); });
    for (const px of [X - 0.2, X - 1.12]) if (px === X - 0.2 || !far) for (const j of [0, 1]) A.column(b, m, s * px, ZF - 0.2, deckAt(4, j), storey(4) - (j ? 0 : 0.24), 0.17 - j * 0.02, 444 + s * px + j, 16);
    tier4(k, cx, X - C + 0.06, ZF, 470 + s);
    b.within(frame(v3(cx, 0, ZC), s * Math.PI / 2), () => crown(b, m, { x: 0, z: 0, hx: hz + 0.04, hz: wing + 0.02, y: y1, k: kk, axesX: axes(hz - 0.2, 5), axesZ: axes(wing - 0.15, 3), slope: 0.44, seed: 450 + s * 9, sides: ['front', 'left', 'right'], sparse: s > 0 ? ['left'] : ['right'], gables: [1], tile: 0.6 }));
  }
  rooms(k, 4, m.ashlar, 0xf6e8cc, 0xe6d8bd);
  tier4(k, 0, C * 2 + 0.1, CF + 0.08, 478);
  // Mitte: zwei starke Säulen, darüber die Speicherwand mit Luke und Giebel
  for (const s of [-1, 1]) { for (const j of [0, 1]) A.column(b, m, s * (C - 0.16), CF - 0.12, deckAt(4, j), storey(4) - (j ? 0 : 0.24), 0.21 - j * 0.02, 460 + s + j, 18); b.within(frame(v3(s * C, y1, (CF + ZB) / 2), s * Math.PI / 2), () => stoneWall(a, CF - ZB, T - y1, [], 462 + s)); }
  b.slab(m.marble, -C - 0.08, C + 0.08, y1 - 0.01, L - 0.02, CF - 0.35, CF + 0.12, A.marble(464), { bev: 0.02, under: true }); b.band(m.paint, v3(-C, y1 + 0.08, CF + 0.125), v3(C, y1 + 0.08, CF + 0.125), v3(C, L - 0.1, CF + 0.125), v3(-C, L - 0.1, CF + 0.125), A.BAND.meander, 14);
  b.within(frame(v3(0, L - 0.02, CF)), () => stoneWall(a, C * 2, T - L + 0.02, [{ x: 0, y: 0.02, w: 2.04, h: O - L, open: true, door: true }], 466)); b.within(frame(v3(0, P, ZB), Math.PI), () => stoneWall(a, C * 2, T - P, [{ x: 0, y: 2.4, w: 0.7, h: 0.9 }, { x: 0, y: L - P + 0.35, w: 0.7, h: 0.9 }], 468));
  crown(b, m, { x: 0, z: (CF + ZB) / 2, hx: C + 0.06, hz: (CF - ZB) / 2 + 0.06, y: T, k: kk, axesX: axes(C - 0.1, 4), axesZ: axes(hz, 6), slope: 0.5, seed: 470, tile: 0.6, relief: (f) => { if (f) b.within(frame(v3(0, 0.85, 0.06)), () => trunkDisc(k, 4, 0.5, 471)); } });
  craneBeam(k, 4, axle(4), D[4].r, -2.4, OUT + 0.5, 472);
  gear(k, 4, 0.05); for (const s of [-1, 1]) { A.lampStand(b, m, v3(s * 2.0, 0.05, 1.05), 1.1); A.cypress(b, m, v3(s * 4.08, 0, 0.75), 2.6, 474 + s); }
}

// ── Stufe 5: Steinhaus mit Kranbalken ───────────────
/** So viel höher stehen die Ecktürme über dem zweiten Geschoss. */
const UP = 1.85, TWR = { x: 3.72, z: -0.02, r: 0.56 };
function granary(k: Kits) {
  const { b, M, G, far } = k, { m } = M, { X, P, H, L, O } = D[5], y1 = P + H, T = O + 0.24, slate = { tones: SLATE, w: 0.2, e: 0.22 }, rise = 2.55, FULL = new THREE.Color(0xffffff), stone = (s: number) => pick(QUOIN, s);
  ground(k, R, outside, 30); court(k, 5, 4.05, 0.62, clear4, [[-1.1, 1.1]]);
  b.slab(m.stone, -X - 0.16, X + 0.16, 0, P - 0.012, ZB - 0.16, CF + 0.42, stone(3), { bev: 0.04 });
  for (const s of [-1, 1]) {
    const q: Box = { x0: s < 0 ? -X : C, x1: s < 0 ? -C : X, z0: ZB, z1: ZF }, w = X - C, cx = (q.x0 + q.x1) / 2, d = (ZF - ZB) / 2;
    onFace(b, q, 'front', P, () => { wall(M, w, H + 0.2, [0, 1].map((j) => ({ x: -s * 0.1, y: j * storey(5), w: 1.66, h: storey(5) - 0.24, arch: 'round' as const, kind: 'open' as const, T: 0.42 })), 500 + s, { dry: true }); }); onFace(b, q, 'back', P, () => wall(M, w, H + 0.2, [{ x: 0, y: 1.1, w: 0.4, h: 0.9, kind: 'slit' }], 503 + s, { dry: true })); onFace(b, q, s < 0 ? 'left' : 'right', P, (l) => { wall(M, l, H + 0.2, [[-0.85, 0.9], [0.85, 0.9], [-0.85, 3.0], [0.85, 3.0]].map(([px, y]) => ({ x: px, y, w: 0.5, h: 1.05, arch: 'round' as const, kind: 'window' as const })), 506 + s, { dry: true }); cornice(M, l, H + 0.05, 508); });
    onFace(b, q, 'front', P, () => cornice(M, w, H + 0.05, 509 + s)); onFace(b, q, 'back', P, () => cornice(M, w, H + 0.05, 510 + s));
    // Giebel außen, steiles Schieferdach
    const gx = s * X, gy = y1 + 0.2; b.within(frame(v3(gx, gy, ZC), s * Math.PI / 2), () => { b.tri(m.rubble, v3(-d, 0, 0), v3(d, 0, 0), v3(0, 1.75, 0), FULL, 2.7); for (const e of [-1, 1]) b.beam(m.stone, v3(e * (d + 0.1), -0.02, -0.08), v3(0, 1.86, -0.08), 0.3, 0.13, stone(512 + e), { up: v3(e * 0.7, 0.7, 0), bevel: 0.12 }); finial(G, v3(0, 1.88, -0.08), 0.34, 514 + s); b.within(frame(v3(0, 0.62, 0.05)), () => treeShield(M, 0.42, s < 0 ? 0xb8402e : 0x2f5f9e, 516)); });
    b.within(frame(v3(cx, 0, ZC)), () => gableRoof(M, { L: w / 2, d, y: gy, rise: 1.75, over: 0.22, seed: 520 + s, ...slate }));
    // Runde Ecktürme mit Kegeldach
    b.within(frame(v3(s * TWR.x, 0, TWR.z)), () => { drum(M, (y) => TWR.r + 0.1 * Math.max(0, 1 - y / 0.8), 0, 4.1 + UP, [{ a: 0, y: 1.3, w: 0.13, h: 0.8 }, { a: 0, y: 3.7, w: 0.13, h: 0.8 }, { a: s * 1.5, y: 2.6, w: 0.13, h: 0.8 }], 530 + s); corbelRing(M, TWR.r, 0.14, 3.75 + UP, 0.3, 532 + s); b.lathe(m.rubble, [[TWR.r + 0.1, 4.15 + UP], [TWR.r + 0.1, 4.72 + UP]], far ? 14 : 24, () => FULL, 2.7); for (let i = 0; i < (far ? 0 : 6); i++) b.within(frame(v3(Math.sin((i / 6) * TAU) * (TWR.r + 0.1), 4.28 + UP, Math.cos((i / 6) * TAU) * (TWR.r + 0.1)), (i / 6) * TAU), () => { b.quad(m.glow, v3(-0.09, 0, 0.02), v3(0.09, 0, 0.02), v3(0.09, 0.32, 0.02), v3(-0.09, 0.32, 0.02), FULL); for (const e of [-1, 1]) b.slab(m.stone, e * 0.13 - 0.04, e * 0.13 + 0.04, -0.03, 0.36, -0.03, 0.05, stone(i + e), { bev: 0.01 }); }); b.within(frame(v3(0, 4.72 + UP, 0)), () => coneRoof(M, TWR.r + 0.3, 1.75, 535 + s, SLATE)); b.blob(m.gold, v3(0, 6.54 + UP, 0), 0.09, 0.09, 0.09, new THREE.Color(A.GOLD), 1, 1, 0, 10, 7); });
  }
  rooms(k, 5, m.plaster, 0xf0dcb4, 0xd8c4a0);
  // Speicherhaus in der Mitte
  const q: Box = { x0: -C, x1: C, z0: ZB, z1: CF }, zc = (CF + ZB) / 2, d = (CF - ZB) / 2;
  onFace(b, q, 'front', P, (w) => { wall(M, w, T - P, [...[0, 1].map((j) => ({ x: 0, y: j * storey(5), w: 2.1, h: storey(5) - 0.2, arch: 'round' as const, kind: 'open' as const, T: 0.42 })), { x: 0, y: L - P, w: 2.1, h: O - L, arch: 'flat', kind: 'open', T: 0.24 }], 540, { dry: true }); b.slab(m.stone, -C - 0.06, C + 0.06, L - P - 0.16, L - P, -0.02, 0.2, stone(541), { bev: 0.03, under: true }); });
  onFace(b, q, 'back', P, (w) => wall(M, w, T - P, [{ x: 0, y: 1.0, w: 0.7, h: 1.4, arch: 'point', kind: 'twin' }, { x: 0, y: 3.1, w: 0.8, h: 1.4, arch: 'point', kind: 'twin' }, { x: 0, y: L - P + 0.2, w: 0.9, h: 1.5, arch: 'point', kind: 'twin' }], 542, { dry: true }));
  for (const s of [-1, 1]) b.slab(m.stone, s > 0 ? C - 0.17 : -C + 0.02, s > 0 ? C - 0.02 : -C + 0.17, P, y1, ZF - 0.12, CF - 0.05, stone(543 + s), { bev: 0.02 });
  for (const f of ['left', 'right'] as const) onFace(b, q, f, y1, (w) => { wall(M, w, T - y1, [], 544, { dry: true }); cornice(M, w, T - y1 - 0.16, 545); });
  for (const sx of [-1, 1]) { quoins(M, sx * C, CF, sx, 1, P, T, 546 + sx); quoins(M, sx * C, ZB, sx, -1, P, T, 548 + sx); }
  for (const f of [1, -1]) b.within(frame(v3(0, T, f > 0 ? CF : ZB), f > 0 ? 0 : Math.PI), () => { b.tri(m.rubble, v3(-C, 0, 0), v3(C, 0, 0), v3(0, rise, 0), FULL, 2.7); for (const e of [-1, 1]) { b.beam(m.stone, v3(e * (C + 0.12), -0.04, -0.1), v3(0, rise + 0.14, -0.1), 0.36, 0.15, stone(550 + e), { up: v3(e * 0.8, 0.6, 0), bevel: 0.12 }); b.slab(m.stone, e * C - 0.2, e * C + 0.2, -0.18, 0.14, -0.34, 0.14, stone(552 + e), { bev: 0.04, under: true }); } finial(G, v3(0, rise + 0.16, -0.1), 0.5, 554); if (f > 0) b.within(frame(v3(0, 0.78, 0.03)), () => trunkDisc(k, 5, 0.42, 555)); });
  b.within(frame(v3(0, 0, zc), Math.PI / 2), () => gableRoof(M, { L: d - 0.02, d: C, y: T, rise, over: 0.24, seed: 560, ...slate }));
  craneBeam(k, 5, axle(5), D[5].r, -2.4, OUT + 0.5, 562);
  gear(k, 5, 0.05); for (const s of [-1, 1]) b.within(frame(v3(s * (C + 0.0), 2.35, CF + 0.04)), () => cresset(M));
}

// ── Stufe 6: Arsenal ────────────────────────────────
function arsenal(k: Kits) {
  const { S, b } = k, { m } = S, { X, P, H, L, O } = D[6], y1 = P + H, T = O + 0.22, stone = (s: number) => pick(ASHLAR_TONES, s), kc = 0.72;
  ground(k, R, outside, 26); court(k, 6, 4.05, 0.72, clear4, [[-1.1, 1.1]]);
  b.slab(m.stone, -X - 0.3, X + 0.3, 0, P - 0.18, ZB - 0.25, CF + 0.62, stone(1), { bev: 0.04 }); b.slab(m.stone, -X - 0.14, X + 0.14, P - 0.18, P, ZB - 0.12, CF + 0.36, stone(2), { bev: 0.03 });
  const corniced = (w: number, seed: number) => b.within(new THREE.Matrix4().makeScale(1, kc, kc), () => starCornice(S, w, 0, seed, { corner: 0.26, stars: 0.55 }));
  for (const s of [-1, 1]) {
    const q: Box = { x0: s < 0 ? -X : C, x1: s < 0 ? -C : X, z0: ZB, z1: ZF }, w = X - C, open = [0, 1].map((j): Bay => ({ x: 0, y: j * storey(6), w: 1.72, h: storey(6) - 0.24, kind: 'open', T: 0.36 })), win = (x: number, y = 0.9): Bay => ({ x, y, w: 0.62, h: 1.0, kind: 'grille' });
    onFace(b, q, 'front', P, () => { facade(S, w, H, open, 600 + s, { mat: 'stone', tint: 0xecd09a }); rustica(S, w, 0, H - 0.02, open, 602 + s, 0.05); stringCourse(S, w, storey(6) - 0.14, 603 + s, 0.08, 0.14); });
    onFace(b, q, 'back', P, () => { facade(S, w, H, [win(0), win(0, 3.4)], 604 + s); }); onFace(b, q, s < 0 ? 'left' : 'right', P, (l) => { facade(S, l, H, [win(-0.95), win(0.95), win(-0.95, 3.4), win(0.95, 3.4)], 606 + s); b.slab(m.stone, -l / 2, l / 2, 0, 0.4, -0.02, 0.08, stone(9), { bev: 0.03 }); for (const e of [-1, 0, 1]) pilaster(S, e * (l / 2 - 0.17), 0.4, H, 0.26, 608 + e); });
    for (const f of ['front', 'back', s < 0 ? 'left' : 'right'] as const) onFace(b, q, f, y1, (l) => corniced(l, 610 + s));
    hipRoof(S, { ...q, x0: q.x0 + (s < 0 ? 0 : 0.12), x1: q.x1 - (s < 0 ? 0.12 : 0) }, y1 + CORNICE_H * kc, 1.15, 616 + s * 3, 0.26);
  }
  rooms(k, 6, m.plaster, 0xf6e6c4, 0xe4d0a8);
  // Mittelbau: Tor mit Rustika, darüber die Speicherluke, Pilaster, Sternenfries
  const q: Box = { x0: -C, x1: C, z0: ZB, z1: CF }, gate = [0, 1].map((j): Bay => ({ x: 0, y: j * storey(6), w: 2.0, h: storey(6) - 0.2, kind: 'open', T: 0.36 }));
  onFace(b, q, 'front', P, (w) => { facade(S, w, H, gate, 620, { mat: 'stone', tint: 0xecd09a }); rustica(S, w, 0, H - 0.02, gate, 622, 0.06); stringCourse(S, w, storey(6) - 0.13, 623, 0.1, 0.13); });
  onFace(b, q, 'front', y1, (w) => { const h = T - y1, o: [number, number] = [L - y1, O - y1], J = 1.03; stringCourse(S, w + 0.16, -0.06, 624, 0.16, 0.2);
    // Wand neben und über der Luke, Gewände aus Sandstein
    for (const s of [-1, 1]) { b.within(frame(v3(s * (J + C) / 2, 0, 0)), () => facade(S, C - J, h, [], 626 + s)); pilaster(S, s * (C - 0.2), 0.14, h, 0.3, 628 + s); b.slab(m.stone, s > 0 ? J - 0.02 : -J - 0.12, s > 0 ? J + 0.12 : -J + 0.02, o[0], o[1], -0.24, 0.07, stone(630 + s), { bev: 0.02 }); }
    b.slab(m.stone, -J - 0.02, J + 0.02, 0, o[0], -0.2, 0.06, stone(632), { bev: 0.02 }); b.slab(m.stone, -J - 0.2, J + 0.2, o[1], h, -0.24, 0.09, stone(633), { bev: 0.02, under: true }); });
  onFace(b, q, 'back', P, (w) => { facade(S, w, T - P, [{ x: 0, y: 0.8, w: 0.9, h: 1.5, kind: 'cross', top: 'flat' }, { x: 0, y: 3.4, w: 0.9, h: 1.4, kind: 'cross', top: 'flat' }, { x: 0, y: L - P + 0.25, w: 0.95, h: 1.35, kind: 'cross', top: 'tri' }], 634); stringCourse(S, w + 0.1, H - 0.05, 635); });
  for (const f of ['left', 'right'] as const) onFace(b, q, f, y1, (w) => facade(S, w, T - y1, [], 636));
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, T, (w) => corniced(w, 638));
  const yr = T + CORNICE_H * kc, zc = (CF + ZB) / 2; b.slab(m.stone, -C - 0.2, C + 0.2, yr - 0.02, yr + 0.08, ZB - 0.2, CF + 0.2, stone(640), { bev: 0.03 });
  b.within(frame(v3(0, yr + 0.08, zc)), () => {
    const e = 1.3; polySlab(b, m.stone, e + 0.14, 0, 0.18, (j) => stone(j)); eachSide(b, e, 0.18, (j, w) => { facade(S, w, 1.05, j % 2 ? [] : [{ x: 0, y: 0.2, w: 0.44, h: 0.66, kind: 'arch' }], 642 + j); b.slab(m.stone, w / 2 - 0.07, w / 2 + 0.07, 0, 1.05, -0.06, 0.06, stone(j + 11), { bev: 0.01 }); });
    polySlab(b, m.stone, e + 0.1, 1.23, 1.33, (j) => stone(j + 20), { under: true }); polySlab(b, m.stone, e + 0.04, 1.33, 1.56, () => tone(REN_BLUE)); polySlab(b, m.stone, e + 0.22, 1.56, 1.68, (j) => stone(j + 30), { under: true });
    b.within(frame(v3(0, 1.7, 0)), () => { dome(S, 1.34, 1.45, 8, 650); b.within(frame(v3(0, 1.45, 0)), () => domeLantern(S, 0.3, 0.66, 655)); });
  });
  for (const s of [-1, 1]) b.slab(m.stone, s > 0 ? C - 0.26 : -C, s > 0 ? C : -C + 0.26, P, y1 - 0.02, ZF - 0.12, CF - 0.03, stone(656 + s), { bev: 0.02 });
  // Runde Steinscheibe mit goldenem Rand über dem Tor
  b.within(frame(v3(0, y1 + 0.11, CF + 0.1)), () => trunkDisc(k, 6, 0.24, 658));
  craneBeam(k, 6, axle(6), D[6].r, -2.4, OUT + 0.5, 660);
  gear(k, 6, 0.05); for (const s of [-1, 1]) b.within(frame(v3(s * 1.36, 2.5, CF + 0.07)), () => cresset(S));
}

// ── Abläufe ─────────────────────────────────────────
const hoist = (n: number, count: number, drop: number): Hoist => ({ n, axle: axle(n), r: D[n].r, out: OUT, in: -0.78, end: -2.35, low: (n > 3 ? 0.05 : 0) + bedOf(n) + 0.005, high: D[n].L + 0.01, drop, load: (k) => poleBundle(k, 1.86, count, drop, 700 + n) });
const work = [
  { at: [2.95, 2.75] as [number, number], face: Math.PI, job: 'spaltet Scheite am Hackklotz', path: [[2.4, 4.9], [2.95, 2.75]] as Array<[number, number]> },
  { at: [-2.95, 2.7] as [number, number], face: Math.PI, job: 'sägt am Bock', path: [[-2.4, 4.9], [-2.95, 2.7]] as Array<[number, number]> },
  { at: [0, 2.95] as [number, number], face: Math.PI, job: 'bindet die Bündel an den Haken', path: [[0, 4.9], [0, 2.95]] as Array<[number, number]> },
];
const flags = (x: number, z: number, y: number, top: number, c: [number, number]) => [-1, 1].map((s) => ({ at: v3(s * x, y, z), top, len: 0.95, h: 0.46, dir: s as 1 | -1, color: c[s < 0 ? 0 : 1] }));
const lights = (x: number, y: number, z: number, r: number) => [-1, 1].map((s) => ({ at: v3(s * x, y, z), r, h: 0.4, light: 4 }));
export const HOLZLAGER_STUFEN: Stages = {
  2: { key: 'holzlager-2', distance: 58, build: longhouse, stock: stock(2), moving: hoistParts(hoist(2, 3, 0.62)), fires: lights(1.85, TORCH_H, 0.85, 0.08), flags: flags(3.55, 0.75, 0, 5.2, [EARTH_RED, 0xe6a63c]), work },
  3: { key: 'holzlager-3', distance: 60, build: magazine, stock: stock(3), moving: hoistParts(hoist(3, 3, 0.62)), fires: lights(2.02, 0.84, 1.0, 0.13), flags: flags(3.55, 0.75, 0, 6.2, [B.RED, B.BLUE]), work },
  4: { key: 'holzlager-4', distance: 62, build: stoa, stock: stock(4), moving: hoistParts(hoist(4, 4, 0.66)), fires: lights(2.0, 1.22, 1.05, 0.12), work },
  5: { key: 'holzlager-5', distance: 64, build: granary, stock: stock(5), moving: hoistParts(hoist(5, 5, 0.7)), fires: lights(1.5, 2.47, 0.81, 0.09), flags: [{ at: v3(0, D[5].O + 0.24 + 2.6, -2.6), top: 1.6, len: 1.1, h: 0.5, dir: 1, color: 0xb5392f }], work },
  6: { key: 'holzlager-6', distance: 66, build: arsenal, stock: stock(6), moving: hoistParts(hoist(6, 6, 0.74)), fires: lights(1.36, 2.62, 0.84, 0.09), flags: flags(3.6, -3.3, D[6].P + D[6].H + 0.5, 2.4, [REN_BLUE, 0xc4442e]), work },
};
