// Bleihütte (Epoche 4, s_erz_res1): links ein runder, niedriger Ofen unter einer Haube aus Bleiblech. Weil Bleirauch giftig ist, führt ihn ein
// gemauerter Rauchgang auf Bögen im Halbkreis um den Hof und immer höher bis in einen hohen, schlanken Schlot (so beschrieb es Strabon).
// Bleiglanz rutscht aus dem Erzturm in den Ofen. Zieht der Stopfen hoch, läuft silbernes Blei durch die Rinne in die Gussplatte und füllt
// eine Form nach der anderen. Ist es erstarrt, sinkt ein Gegengewicht, die Platte kippt und die Barren rutschen in den Kasten.
// Alles in Metern (Platz 5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { amphora, antikMaterials, BLUE, GOLD, lampStand, marble, OAK, RED, type AntikMaterials } from './antike';
import { antikModel, buildAntikYard, paving, type Antik, type AntikYard } from './antikhof';
import { addSoftSmoke } from './effekte';
import { bar, oreHeap, slagHeap, spot, tongs } from './erz';
import { cord, HEARTH, IRON_DARK, stack, stretch, swarm } from './esse';
import { cycle, quicksilver, ribbon, slide, track, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcSlab, arcStones } from './kultur';
import { coalHeap, kilnFire } from './ofen';
import { frame, pick, pol, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

const R = 4.9;
const rim = (a: number) => 4.55 + 0.12 * Math.sin(a * 3 + 1.1) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 4601) - 0.5) * 0.4;
const LEAD = 0x9fb0c6, LEAD_DARK = 0x71819a, GALENA = [0x7d8592, 0x959dab, 0x68707e, 0xc8bca4], PALE = [0xf0e6d0, 0xe4d8be, 0xf6eedc, 0xd9ccb2];

/** Ofen, Rauchgang (Mitte des Bogens, Radius, Winkel von Ofen bis Schlot), Schlot. */
const D = v3(-2.45, 0, -0.75), DR = 1.42, DH = 2.0, WALL = 0.95;
const K = v3(0.35, 0, 0.35), KR = 3.0, KA0 = Math.atan2(D.x - K.x, D.z - K.z) - 0.2, KA1 = -TAU + 1.95, FW = 0.42;
const flueY = (k: number) => lerp(1.25, 3.0, k);
const CH = pol(KA1, KR, 0).add(K), CHH = 6.6;
/** Gussplatte: Mitte, Höhe, halbe Maße; Angel an der Vorderkante. */
const B = v3(1.2, 0.86, 1.55), BX = 1.52, BZ = 0.72, HINGE = v3(B.x, B.y, B.z + BZ), COLS = 5, PITCH = 0.54, PL = 0.44, PW = 0.27;
const colX = (i: number) => (i - (COLS - 1) / 2) * PITCH + 0.12;
const TAPDIR = v3(1.18, 0, 0.95).normalize();
const RUN = [D.clone().addScaledVector(TAPDIR, DR - 0.35).setY(1.12), D.clone().addScaledVector(TAPDIR, DR + 0.16).setY(1.08), v3(-0.95, 1.02, 0.98), v3(B.x - BX - 0.02, 0.965, B.z), v3(B.x - BX + 0.12, 0.905, B.z)];
const BOX = v3(B.x, 0, 3.55), TILT = 0.78;
/** Galgen über der Platte, Gewicht rechts daneben. */
const GAL = { z: B.z - BZ - 0.28, y: 3.0, x0: B.x - 1.5, x1: 3.75 }, WX = 3.4;
const SILO = v3(-3.85, 0, 1.75);

const T = 25, OPEN = 0.8, SHUT = 9.4, SPEED = 0.62;
const tilt = (t: number) => track(t, [[15.6, 0], [17.6, TILT], [19.6, TILT], [21.8, 0]]);
const plug = (t: number) => track(t, [[OPEN - 0.6, 0], [OPEN, 1], [SHUT, 1], [SHUT + 0.5, 0]]);

// ── Ofen, Rauchgang, Schlot ─────────────────────────

const capR = (y: number) => DR * Math.pow(Math.max(0, 1 - Math.pow((y - WALL) / (DH + 0.12 - WALL), 2.2)), 0.55);
function buildFurnace(a: Antik) {
  const { b, m } = a, tapA = Math.atan2(TAPDIR.x, TAPDIR.z);
  b.within(frame(D), () => {
    arcStones(b, m.marble, { r0: 0.5, r1: DR + 0.22, y0: -0.04, y1: 0.12, a0: 0, a1: TAU }, 0.7, marble, 4610, { outer: true, inner: false });
    // Mauer aus hellen Bruchsteinen, vorn das Schürloch
    const rows = b.far ? 2 : 4, h = (WALL - 0.12) / rows, fire = -0.12;
    for (let j = 0; j < rows; j++) arcStones(b, m.marble, { r0: DR - 0.3, r1: DR + 0.02, y0: 0.12 + j * h, y1: 0.12 + (j + 1) * h, a0: fire + 0.27, a1: fire + TAU - 0.27 }, 0.44, (s) => pick(PALE, s), 4620 + j * 40, { outer: true, bev: 0.02 });
    b.within(frame(v3(0, 0, 0), fire), () => { b.slab(m.marble, -0.46, 0.46, 0.68, WALL, DR - 0.3, DR + 0.1, marble(3), { bev: 0.02, under: true }); for (const s of [-1, 1]) b.slab(m.marble, s * 0.39 - 0.09, s * 0.39 + 0.09, 0.1, 0.68, DR - 0.3, DR + 0.1, marble(5 + s), { bev: 0.02 }); });
    arcStones(b, m.marble, { r0: DR - 0.25, r1: DR + 0.13, y0: WALL, y1: WALL + 0.13, a0: 0, a1: TAU }, 0.6, marble, 4700, { outer: true, bev: 0.018 });
    arcSlab(b, m.marble, { r0: DR, r1: DR + 0.14, y0: WALL + 0.03, y1: WALL + 0.09, a0: 0, a1: TAU }, new THREE.Color(BLUE), { outer: true, inner: false, bev: 0, ends: false, seg: b.far ? 14 : 48 });
    // Haube aus Bleiblech: Bahnen mit stehenden Falzen
    const n = b.far ? 12 : 48, ys = b.far ? [WALL + 0.1, 1.5, 1.85, DH + 0.1] : range(WALL + 0.1, DH + 0.1, 14);
    b.grid(m.bronze, range(0, TAU, n), ys, (q, y) => ({ p: pol(q, Math.max(0.2, capR(y)), y), uv: b.far ? [0.1, 0.1] : [q * 2, y * 2], c: shade(LEAD, Math.floor((q / TAU) * 16) + (y > 1.6 ? 40 : 0), 0.09), s: 0.95 }), { closed: true });
    for (let i = 0; i < (b.far ? 0 : 16); i++) b.tube(m.bronze, ys.map((y) => pol((i / 16) * TAU, Math.max(0.2, capR(y)) + 0.012, y)), [0.028], new THREE.Color(LEAD_DARK), 6);
    if (!b.far) b.tube(m.bronze, range(0, TAU, 40).map((q) => pol(q, capR(1.6) + 0.014, 1.6)), [0.022], new THREE.Color(LEAD_DARK), 6);
    // Einfülltrichter
    b.lathe(m.bronze, [[0.26, DH - 0.02], [0.3, DH + 0.08], [0.26, DH + 0.14], [0.42, DH + 0.42], [0.46, DH + 0.44], [0.4, DH + 0.42], [0.2, DH + 0.1], [0.001, DH + 0.08]], 24, (_q, k) => new THREE.Color(k > 4 ? 0x2c2a30 : LEAD_DARK));
    // Goldene Nägel im Fries
    for (let i = 0; i < (b.far ? 0 : 20); i++) b.within(frame(pol((i / 20) * TAU, DR + 0.145, WALL + 0.06), (i / 20) * TAU, Math.PI / 2), () => b.lathe(m.gold, [[0.026, 0], [0.018, 0.012], [0.001, 0.016]], 8, () => new THREE.Color(GOLD)));
    // Abstich mit Führung für den Stopfen
    b.within(frame(v3(0, 0, 0), tapA), () => { b.slab(m.marble, -0.3, 0.3, WALL + 0.02, WALL + 0.62, DR - 0.45, DR + 0.06, marble(8), { bev: 0.03 }); b.slab(m.marble, -0.11, 0.11, 1.09, 1.33, DR + 0.055, DR + 0.066, new THREE.Color(0x3a1c12), { bev: 0 }); for (const s of [-1, 1]) b.slab(m.bronze, s * 0.17 - 0.035, s * 0.17 + 0.035, 1.05, 1.95, DR + 0.06, DR + 0.15, new THREE.Color(IRON_DARK), { bev: 0.01 }); b.slab(m.bronze, -0.23, 0.23, 1.93, 2.0, DR + 0.04, DR + 0.17, new THREE.Color(GOLD), { bev: 0.01, under: true }); });
  });
}

function buildFlue(a: Antik) {
  const { b, m } = a, n = b.far ? 9 : 26, A = (k: number) => lerp(KA0, KA1, k), prof = range(0, Math.PI, b.far ? 4 : 9);
  b.within(frame(K), () => {
    // Pfeiler und Bögen
    const piers = 5;
    for (let i = 0; i <= piers; i++) {
      const k = 0.1 + (i / piers) * 0.83, y = flueY(k) - 0.62, q = A(k), rows = b.far ? 1 : Math.max(2, Math.round(y / 0.34));
      b.within(frame(pol(q, KR, 0), q), () => { b.slab(m.marble, -0.3, 0.3, -0.04, 0.12, -FW - 0.12, FW + 0.12, marble(i), { bev: 0.02 }); for (let j = 0; j < rows; j++) b.slab(m.marble, -0.22, 0.22, 0.12 + ((y - 0.12) * j) / rows, 0.12 + ((y - 0.12) * (j + 1)) / rows, -FW, FW, pick(PALE, i * 9 + j), { bev: 0.016 }); b.slab(m.marble, -0.28, 0.28, y, y + 0.1, -FW - 0.06, FW + 0.06, marble(i + 7), { bev: 0.014, under: true }); });
      if (i === piers) continue;
      const k1 = 0.1 + ((i + 1) / piers) * 0.83, e = b.far ? 5 : 12;
      // Bogenlaibung und Zwickel zwischen zwei Pfeilern
      const arch = (u: number) => { const kk = lerp(k, k1, u), w = Math.abs(u - 0.5) * 2, foot = lerp(flueY(k), flueY(k1), u) - 0.52; return { q: A(kk), y: foot - 0.42 + 0.42 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, w / 0.86), 2))), top: flueY(kk) + 0.02 }; };
      for (let j = 0; j < e; j++) {
        const p = arch(j / e), s = arch((j + 1) / e), c = shade(0xeee4cf, i * 40 + (j >> 1), 0.05);
        for (const f of [1, -1]) { const r = KR + f * FW, v = [pol(p.q, r, p.y), pol(s.q, r, s.y), pol(s.q, r, s.top), pol(p.q, r, p.top)]; if (f > 0) v.reverse(); b.quad(m.marble, v[0], v[1], v[2], v[3], c, 1.4, [j * 0.2, 0]); }
        b.quad(m.marble, pol(p.q, KR - FW, p.y), pol(p.q, KR + FW, p.y), pol(s.q, KR + FW, s.y), pol(s.q, KR - FW, s.y), c, 1.4, [0, 0], [0.7, 0.7]);
      }
    }
    // Gang: gemauerte Seiten, darüber ein Gewölbe aus Bleiblech mit Rippen
    for (let j = 0; j < n; j++) {
      const k0 = j / n, k1 = (j + 1) / n, c = shade(0xeee4cf, 4800 + (j >> 1), 0.05);
      for (const f of [1, -1]) { const r = KR + f * (FW + 0.03), v = [pol(A(k0), r, flueY(k0) - 0.1), pol(A(k1), r, flueY(k1) - 0.1), pol(A(k1), r, flueY(k1) + 0.3), pol(A(k0), r, flueY(k0) + 0.3)]; if (f > 0) v.reverse(); b.quad(m.marble, v[0], v[1], v[2], v[3], c, 1.4, [j * 0.3, 0]); }
      for (const f of [1, -1]) { const r = KR + f * (FW + 0.045), v = [pol(A(k0), r, flueY(k0) + 0.2), pol(A(k1), r, flueY(k1) + 0.2), pol(A(k1), r, flueY(k1) + 0.3), pol(A(k0), r, flueY(k0) + 0.3)]; if (f > 0) v.reverse(); b.quad(m.marble, v[0], v[1], v[2], v[3], new THREE.Color(BLUE)); }
    }
    const vault = (q: number, k: number, up = 0) => pol(A(k), KR + Math.cos(q) * (FW + 0.08 + up), flueY(k) + 0.3 + Math.sin(q) * (0.44 + up));
    b.grid(m.bronze, prof, range(0, 1, n), (q, k) => ({ p: vault(q, k), uv: b.far ? [0.1, 0.1] : [q, k * 9], c: shade(LEAD, Math.floor(k * n + 0.01) + 60, 0.1), s: 0.96 }));
    for (let j = 0; j <= (b.far ? 0 : 13); j++) b.tube(m.bronze, prof.map((q) => vault(q, clamp(j / 13, 0.004, 0.996), 0.02)), [0.035], new THREE.Color(LEAD_DARK), 6);
  });
  // Schlot, oben mit blauem Band und Bleikragen
  const w = 0.6;
  for (let j = 0; j < 2; j++) b.slab(m.marble, CH.x - w - 0.22 + j * 0.1, CH.x + w + 0.22 - j * 0.1, -0.04 + j * 0.16, 0.12 + j * 0.16, CH.z - w - 0.22 + j * 0.1, CH.z + w + 0.22 - j * 0.1, marble(4810 + j), { bev: 0.03 });
  stack(b, m, CH.clone().setY(0.28), w, 0.33, CHH - 0.6, 4820, { tones: PALE, soot: 0.35 });
  for (const [y, c] of [[4.35, BLUE], [4.62, RED]] as const) { const e = lerp(w, 0.33, (y - 0.28) / (CHH - 0.6)) + 0.035; b.slab(m.marble, CH.x - e, CH.x + e, y, y + 0.16, CH.z - e, CH.z + e, new THREE.Color(c), { bev: 0.01, under: true }); }
}

// ── Erzturm mit Rutsche ─────────────────────────────

const SLIDE = [SILO.clone().add(v3(0.16, 3.02, -0.3)), D.clone().add(v3(-0.18, DH + 0.62, 0.34))];
const wallAt = (y: number) => lerp(0.42, 0.62, clamp((y - 2.3) / 1.0, 0, 1));
function buildSilo(t: UrzeitBuilder, a: Antik) {
  const { b, m, bronze } = a, d = SLIDE[1].clone().sub(SLIDE[0]).setY(0).normalize(), ry = Math.atan2(d.x, d.z), side = v3(d.z, 0, -d.x);
  b.within(frame(SILO, ry), () => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) { b.slab(m.marble, x * 0.56 - 0.13, x * 0.56 + 0.13, -0.03, 0.14, z * 0.56 - 0.13, z * 0.56 + 0.13, marble(x + z * 3), { bev: 0.02 }); b.beam(m.wood, v3(x * 0.56, 0.1, z * 0.56), v3(x * 0.46, 2.6, z * 0.46), 0.14, 0.14, shade(OAK, x + z * 2), { bevel: 0.14 }); }
    for (const s of [-1, 1]) { b.beam(m.wood, v3(s * 0.55, 0.4, -0.54), v3(s * 0.48, 2.2, 0.48), 0.09, 0.09, shade(OAK, s + 5), { bevel: 0.15 }); b.beam(m.wood, v3(-0.55 * s, 0.4, -0.54 * -s), v3(0.48 * s, 2.2, 0.48 * s), 0.09, 0.09, shade(OAK, s + 8), { bevel: 0.15 }); }
    // Trichterkasten aus Bohlen mit rotem Rand
    const rows = b.far ? 1 : 5, y0 = 2.45, y1 = 3.75;
    for (let j = 0; j < rows; j++) for (let k = 0; k < 4; k++) { const ya = lerp(y0, y1, j / rows), yb = lerp(y0, y1, (j + 1) / rows) - (b.far ? 0 : 0.012), wa = wallAt(ya), wb = wallAt(yb), c = shade(OAK, j * 5 + k, 0.12); b.within(frame(v3(0, 0, 0), (k * Math.PI) / 2), () => { if (k === 0 && yb < 3.1 && !b.far) { for (const s of [-1, 1]) { const q = [v3(s * 0.2, ya, wa), v3(s * wa, ya, wa), v3(s * wb, yb, wb), v3(s * 0.2, yb, wb)]; if (s < 0) q.reverse(); b.quad(m.wood, q[0], q[1], q[2], q[3], c, 0.9); } } else b.quad(m.wood, v3(-wa, ya, wa), v3(wa, ya, wa), v3(wb, yb, wb), v3(-wb, yb, wb), c, 0.9); b.quad(m.wood, v3(wa - 0.05, ya, wa - 0.05), v3(-wa + 0.05, ya, wa - 0.05), v3(-wb + 0.05, yb, wb - 0.05), v3(wb - 0.05, yb, wb - 0.05), c, 0.9, [0, 0], [0.6, 0.6]); }); }
    for (let k = 0; k < 4; k++) b.within(frame(v3(0, 0, 0), (k * Math.PI) / 2), () => b.beam(m.wood, v3(-0.68, y1, 0.63), v3(0.68, y1, 0.63), 0.1, 0.12, new THREE.Color(RED), { bevel: 0.15 }));
    oreHeap(t, bronze, v3(0, 3.62, 0), 0.4, 0.24, 26, 4830, GALENA, 0xd3dce6);
  });
  const p = SLIDE[0], q = SLIDE[1], dn = v3(0, -0.06, 0);
  b.beam(m.wood, p.clone().add(dn), q.clone().add(dn), 0.4, 0.05, shade(OAK, 4840), { bevel: 0.05 });
  for (const s of [-1, 1]) b.beam(m.wood, p.clone().addScaledVector(side, s * 0.2).add(v3(0, 0.04, 0)), q.clone().addScaledVector(side, s * 0.2).add(v3(0, 0.04, 0)), 0.05, 0.22, shade(OAK, 4841 + s), { bevel: 0.12 });
}

// ── Gussplatte, Galgen, Kasten ──────────────────────

function buildCasting(a: Antik) {
  const { b, m } = a, iron = new THREE.Color(IRON_DARK);
  // Rinne vom Ofen zur Platte
  for (let i = 1; i < 3; i++) { const p = RUN[i], q = RUN[i + 1], d = q.clone().sub(p).setY(0).normalize(), s0 = v3(-d.z, 0, d.x), dn = v3(0, -0.07, 0); b.beam(m.marble, p.clone().add(dn).addScaledVector(d, i > 1 ? -0.08 : 0), q.clone().add(dn).addScaledVector(d, i > 1 ? -0.04 : 0.08), 0.34, 0.1, pick(HEARTH, i), { bevel: 0.05 }); for (const s of [-1, 1]) b.beam(m.marble, p.clone().addScaledVector(s0, s * 0.17).addScaledVector(d, -0.03), q.clone().addScaledVector(s0, s * 0.17).addScaledVector(d, i > 1 ? -0.04 : 0.03), 0.09, 0.2, marble(i * 3 + s), { bevel: 0.15 }); }
  for (const [x, z, y] of [[-0.95, 0.98, 0.9], [-0.52, 1.35, 0.86]] as const) { b.slab(m.marble, x - 0.16, x + 0.16, -0.03, y, z - 0.16, z + 0.16, pick(PALE, x * 9), { bev: 0.03 }); b.slab(m.marble, x - 0.21, x + 0.21, -0.03, 0.12, z - 0.21, z + 0.21, marble(x * 7), { bev: 0.02 }); }
  // Lager der Platte: vorn zwei Steine mit der Angel, hinten eine Auflage
  for (const s of [-1, 1]) { const x = B.x + s * (BX - 0.22); b.slab(m.marble, x - 0.15, x + 0.15, -0.03, HINGE.y - 0.14, HINGE.z - 0.2, HINGE.z + 0.14, pick(PALE, s + 40), { bev: 0.025 }); b.slab(m.marble, x - 0.15, x + 0.15, -0.03, B.y - 0.14, B.z - BZ, B.z - BZ + 0.3, pick(PALE, s + 44), { bev: 0.025 }); b.slab(m.gold, x - 0.09, x + 0.09, HINGE.y - 0.15, HINGE.y - 0.03, HINGE.z - 0.1, HINGE.z + 0.04, new THREE.Color(GOLD), { bev: 0.015 }); }
  // Galgen
  for (const x of [GAL.x0, GAL.x1]) { b.slab(m.marble, x - 0.2, x + 0.2, -0.03, 0.2, GAL.z - 0.2, GAL.z + 0.2, marble(x * 5), { bev: 0.025 }); b.beam(m.wood, v3(x, 0.15, GAL.z), v3(x, GAL.y + 0.12, GAL.z), 0.18, 0.18, shade(OAK, x * 3), { bevel: 0.13 }); const s = x < 1 ? 1 : -1; b.beam(m.wood, v3(x, GAL.y - 0.62, GAL.z), v3(x + s * 0.5, GAL.y - 0.06, GAL.z), 0.1, 0.1, shade(OAK, x * 4), { bevel: 0.15 }); b.within(frame(v3(x, GAL.y + 0.24, GAL.z)), () => b.lathe(m.gold, [[0.1, -0.02], [0.13, 0.08], [0.06, 0.2], [0.001, 0.28]], 14, () => new THREE.Color(GOLD))); }
  b.beam(m.wood, v3(GAL.x0 - 0.25, GAL.y + 0.1, GAL.z), v3(GAL.x1 + 0.22, GAL.y + 0.1, GAL.z), 0.2, 0.22, new THREE.Color(RED), { bevel: 0.13 });
  for (const x of [B.x, WX]) for (const s of [-1, 1]) b.beam(m.bronze, v3(x + s * 0.07, GAL.y, GAL.z), v3(x + s * 0.07, GAL.y - 0.26, GAL.z), 0.03, 0.06, iron, { bevel: 0.1 });
  // Blech, auf dem die Barren von der Platte in den Kasten rutschen
  b.beam(m.bronze, v3(B.x, 0.6, HINGE.z + 0.14), v3(B.x, 0.43, BOX.z - 0.44), BX * 2 - 0.1, 0.05, new THREE.Color(LEAD_DARK), { bevel: 0.02 });
  for (const s of [-1, 1]) b.beam(m.bronze, v3(B.x + s * (BX - 0.08), 0.66, HINGE.z + 0.14), v3(B.x + s * (BX - 0.08), 0.49, BOX.z - 0.46), 0.05, 0.12, new THREE.Color(IRON_DARK), { bevel: 0.1 });
  // Barrenkasten
  b.within(frame(BOX), () => {
    const hx = 1.52, hz = 0.52, h = 0.52;
    for (const s of [-1, 1]) { const top = s < 0 ? 0.4 : h; b.slab(m.wood, -hx, hx, 0.04, top, s * hz - 0.04, s * hz + 0.04, shade(OAK, 50 + s), { bev: 0.012 }); b.slab(m.wood, s * hx - 0.04, s * hx + 0.04, 0.04, h, -hz, hz, shade(OAK, 53 + s), { bev: 0.012 }); for (const x of [-1.1, 0, 1.1]) b.slab(m.bronze, x - 0.05, x + 0.05, 0.03, top + 0.01, s * hz - 0.052, s * hz + 0.052, iron, { bev: 0 }); }
    b.slab(m.wood, -hx, hx, 0, 0.08, -hz, hz, shade(OAK, 58), { bev: 0 });
    for (let j = 0; j < 2; j++) for (let i = 0; i < (b.far ? 4 : 9); i++) { const q = 4900 + j * 20 + i, s = b.far ? 2.2 : 1; bar({ b, m: a.m, hi: !b.far } as unknown as UrzeitBuilder, a.bronze, frame(v3(lerp(-1.3, 1.3, (i + 0.5) / (b.far ? 4 : 9)), 0.09 + j * 0.12, (hash01(q) - 0.5) * 0.3), Math.PI / 2 + (hash01(q + 1) - 0.5) * 0.5, 0, 0), PL * (b.far ? 1.5 : 1), 0.12, PW * 0.8 * s, LEAD, q); }
  });
}

function buildGoods(t: UrzeitBuilder, a: Antik) {
  const { b, m, bronze } = a;
  oreHeap(t, bronze, v3(-3.75, 0, 3.05), 0.8, 0.6, 70, 5000, GALENA, 0xd3dce6);
  slagHeap(t, bronze, v3(-0.2, 0, -1.2), 0.85, 0.5, 60, 5100);
  coalHeap(t, v3(-1.55, 0, 2.75), 0.75, 0.6, 0.12, 5200);
  // Gestapelte Barren unter dem Rauchgang, daneben Rohre
  b.within(frame(v3(1.6, 0, -1.55), 0.12), () => { for (const s of [-1, 1]) b.beam(m.wood, v3(-0.95, 0.06, s * 0.3), v3(0.95, 0.06, s * 0.3), 0.1, 0.1, shade(OAK, s), { bevel: 0.15 }); for (let j = 0; j < 5; j++) for (let k = 0; k < 6 - (j > 3 ? 2 : 0); k++) bar(t, bronze, frame(v3((k - (j > 3 ? 1.5 : 2.5)) * 0.31, 0.12 + j * 0.125, 0), Math.PI / 2), 0.72, 0.12, 0.27, LEAD, 5300 + j * 9 + k); });
  b.within(frame(v3(3.75, 0, 2.6), 0.3), () => { for (let j = 0; j < 3; j++) for (let k = 0; k < 4 - j; k++) b.within(frame(v3((k - (3 - j) / 2) * 0.19, 0.1 + j * 0.165, 0), 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.055, -0.62], [0.092, -0.62], [0.092, 0.62], [0.055, 0.62], [0.045, 0.3]], b.far ? 8 : 14, (_q, i) => shade(i > 2 ? 0x4c5058 : LEAD, k + j * 5, 0.07))); });
  tongs(t, bronze, v3(-0.75, 0.05, 3.9), v3(-0.55, 0.08, 3.0), v3(1, 0, 0.2).normalize(), 5320);
  amphora(b, m, v3(-2.6, 0, 3.55), 0.75, 5330);
  paving(b, m, -0.95, 3.0, 0.45, 2.85, 0.6, 0.1, 5340, (x, z) => Math.hypot(x - D.x, z - D.z) > DR + 0.6 && !(x < 0 && z > 2.2));
}

const LAMP = v3(3.1, 0, 1.75);
const S: AntikYard = {
  key: 'bleihuette-1', distance: 58,
  fires: [{ at: LAMP.clone().setY(1.27), r: 0.15, h: 0.42, light: 6, halo: false }],
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x857a70), 0.5 * spot(x, z, -1.6, 1.4, 2.6)); return 0.88 + 0.12 * smoothstep(Math.hypot(x - D.x, z - D.z), 1.5, 2.2); }, 0.95);
    buildFurnace(a); buildFlue(a); buildSilo(t, a); buildCasting(a); buildGoods(t, a); lampStand(a.b, a.m, LAMP, 1.25);
    dressYard(t, R, rim, 60, 90, (x, z) => (z > 2.4 && Math.abs(x - B.x) > 1.8 && Math.hypot(x + 3.75, z - 3.05) > 1 && Math.hypot(x + 1.55, z - 2.75) > 0.9 && Math.hypot(x - 3.75, z - 2.6) > 0.8 && Math.hypot(x + 2.6, z - 3.55) > 0.4) || (z < -1 && Math.hypot(x, z) > 4.1 && Math.hypot(x - CH.x, z - CH.z) > 1.1));
  },
  moving: [
    {
      name: 'stopfen', at: D.clone().addScaledVector(TAPDIR, DR + 0.11).setY(1.06), ry: Math.atan2(TAPDIR.x, TAPDIR.z),
      build: (_t, a) => { const { b, m } = a; b.slab(m.marble, -0.14, 0.14, 0, 0.3, -0.035, 0.035, new THREE.Color(0xb86a48), { bev: 0.02, under: true }); b.beam(m.bronze, v3(0, 0.28, 0), v3(0, 1.35, 0), 0.04, 0.04, new THREE.Color(IRON_DARK), { bevel: 0.2 }); b.blob(m.gold, v3(0, 1.4, 0), 0.075, 0.075, 0.075, new THREE.Color(GOLD), 1, 1, 0, 10, 7); },
      move: (o, t) => { o.position.y = plug(cycle(t, T)) * 0.32; },
    },
    {
      // Gussplatte: dunkles Eisen mit hellem Rand, darin die Formen; Ursprung = Angel vorn
      name: 'platte', at: HINGE,
      build: (_t, a) => {
        const { b, m } = a, c = new THREE.Color(0x9a7a52), pit = new THREE.Color(0x3a2c26), z0 = -BZ * 2;
        b.slab(m.bronze, -BX, BX, -0.13, 0.0, z0, 0, c, { bev: 0.02, under: true });
        for (const s of [-1, 1]) b.slab(m.bronze, s * (BX - 0.04) - 0.05, s * (BX - 0.04) + 0.05, 0, 0.07, z0, 0, new THREE.Color(LEAD_DARK), { bev: 0.012 });
        b.slab(m.bronze, -BX + 0.09, BX - 0.09, 0, 0.07, z0, z0 + 0.09, new THREE.Color(LEAD_DARK), { bev: 0.012 });
        // Stege zwischen den Formen: was dazwischen liegt, ist vertieft
        b.quad(m.bronze, v3(-BX + 0.1, 0.004, -0.02), v3(BX - 0.1, 0.004, -0.02), v3(BX - 0.1, 0.004, z0 + 0.1), v3(-BX + 0.1, 0.004, z0 + 0.1), pit);
        for (const f of [-1, 1]) { const zc = -BZ + f * (0.09 + PL / 2 + 0.03), xs = [-BX + 0.1, ...range(0, COLS - 1, COLS - 1).flatMap((i) => [colX(i) - PW / 2, colX(i) + PW / 2]), BX - 0.1]; for (let i = 0; i < xs.length; i += 2) b.slab(m.bronze, xs[i], xs[i + 1], 0, 0.055, zc - PL / 2 - 0.03, zc + PL / 2 + 0.03, c, { bev: 0.012 }); }
        for (const s of [-1, 1]) { b.beam(m.bronze, v3(s * (BX - 0.35), -0.08, 0), v3(s * (BX - 0.08), -0.08, 0), 0.09, 0.09, new THREE.Color(GOLD), { bevel: 0.25 }); b.beam(m.bronze, v3(s * 0.75, 0, z0 - 0.03), v3(0, 0.06, z0 - 0.06), 0.05, 0.06, new THREE.Color(IRON_DARK), { bevel: 0.2 }); }
      },
      move: (o, t) => { o.rotation.x = tilt(cycle(t, T)); },
    },
  ],
};

export const bleihuetteModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

// ── Guss ────────────────────────────────────────────

/** Fläche aus Rechtecken auf der Platte; `uv.y` = Weg des Bleis ab dem Einguss, damit sich die Formen der Reihe nach füllen. */
function castSheet(mat: THREE.Material): { mesh: THREE.Mesh; length: number } {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  const strip = (x0: number, x1: number, z0: number, z1: number, way: (x: number, z: number) => number) => {
    const nx = 6, nz = 6;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); pos.push(x, 0, z); uv.push(x + z * 0.7, way(x, z)); if (i < nx && j < nz) { const k = pos.length / 3 - 1; index.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } }
  };
  const start = -BX + 0.12, end = colX(COLS - 1) + PW / 2;
  strip(start, end, -BZ - 0.09, -BZ + 0.09, (x, z) => (x - start) * 1.5 + Math.abs(z + BZ) * 0.6);
  // jede Form nimmt sich Zeit: Weg ab dem Abzweig zählt doppelt
  for (let i = 0; i < COLS; i++) for (const f of [-1, 1]) { const z0 = -BZ + f * 0.09, z1 = -BZ + f * (0.12 + PL); strip(colX(i) - PW / 2, colX(i) + PW / 2, Math.min(z0, z1), Math.max(z0, z1), (x, z) => (colX(i) - start) * 1.5 + Math.abs(z - z0) * 2 + Math.abs(x - colX(i)) * 0.5); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(index); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; live(mesh);
  return { mesh, length: (end - start) * 1.5 + PL * 2 + 0.3 };
}

function casting(g: THREE.Group, m: AntikMaterials, anims: Anim[]) {
  const L = wayLength(RUN), run = quicksilver(anims, LEAD, 0.75), bed = quicksilver(anims, 0xaebdd2), cast = castSheet(bed.mat), plate = new THREE.Group();
  g.add(ribbon(RUN, 0.24, run.mat));
  live(plate); plate.position.copy(HINGE); plate.add(cast.mesh); g.add(plate);
  const N = COLS * 2, bars = swarm(plate, N, (b) => { b.slab(m.bronze, -PW / 2 + 0.01, PW / 2 - 0.01, 0.005, 0.085, -PL / 2, PL / 2, new THREE.Color(0xaebdd2), { bev: 0.025, under: true }); });
  // Seile vom hinteren Rand über die Rollen zum Gewicht
  const back = v3(B.x, 0, 0), r0 = v3(B.x, GAL.y - 0.24, GAL.z), r1 = v3(WX, GAL.y - 0.24, GAL.z), ropes = [0, 1, 2].map(() => cord(g, m.wood, 0.022));
  const wheels = swarm(g, 2, (b) => b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(m.gold, [[0.001, -0.045], [0.15, -0.045], [0.115, 0], [0.15, 0.045], [0.001, 0.045]], 18, () => new THREE.Color(GOLD)); if (!b.far) b.block(m.bronze, 0.07, 0, 0, 0.05, 0.1, 0.05, new THREE.Color(IRON_DARK), 'y', 0); }));
  const weight = swarm(g, 1, (b) => { b.lathe(m.bronze, [[0.001, -0.62], [0.24, -0.62], [0.27, -0.56], [0.27, -0.14], [0.19, -0.05], [0.05, -0.02], [0.05, 0.05], [0.001, 0.06]], 20, () => new THREE.Color(LEAD_DARK)); b.lathe(m.gold, [[0.272, -0.42], [0.285, -0.4], [0.285, -0.33], [0.272, -0.31]], 20, () => new THREE.Color(GOLD)); });
  const X = v3(1, 0, 0), e = new THREE.Euler(), p = v3(0, 0, 0), D0 = back.clone().setY(HINGE.y + 0.06).setZ(HINGE.z - BZ * 2 - 0.05).distanceTo(r0);
  const step = (time: number) => {
    const t = cycle(time, T), q = tilt(t), solid = t > 14.6 && t < 21.5;
    run.set(clamp(t - OPEN, 0, 99) * 1.5, t < SHUT ? -1 : (t - SHUT) * 1.7, 1);
    const reach = OPEN + L / 1.5;
    cast.mesh.visible = t > reach - 0.2 && t < 21.5;
    bed.set(clamp((t - reach) * SPEED, 0, cast.length), solid ? 99 : -1, 1 - smoothstep(t, 10.8, 14.4));
    cast.mesh.position.y = lerp(0.03, 0.075, smoothstep(t, reach, SHUT));
    plate.rotation.x = q;
    for (let i = 0; i < N; i++) {
      const c = i % COLS, f = i < COLS ? 1 : -1, z = -BZ + f * (0.12 + PL / 2), wait = 17.0 + (f > 0 ? 0 : 0.35) + hash01(i + 5400) * 0.35, k = clamp((t - wait) / 1.0, 0, 1);
      if (!solid || k >= 1) { bars.hide(i); continue; }
      // rutscht auf der Platte talwärts, dann übers Blech und fällt in den Kasten (Ort von der Angel aus, zurückgedreht in die Platte)
      const way = z + k * k * 2.4, over = Math.max(0, way), lean = smoothstep(over, 0, 0.25), drop = Math.max(0, over - 0.95);
      p.set(colX(c), 0, Math.min(0, way)).applyAxisAngle(X, q);
      if (over > 0) p.add(v3(0, -over * 0.24 - 0.17 * lean - drop * drop * 3, over * 0.97));
      p.applyAxisAngle(X, -q); e.set(lerp(0, 0.24 - q, lean), 0, 0);
      bars.put(i, p, e);
    }
    const rim0 = v3(0, 0.06, -BZ * 2 - 0.05).applyAxisAngle(v3(1, 0, 0), q).add(HINGE), pull = D0 - rim0.distanceTo(r0), w = v3(WX, 2.05 - pull, GAL.z);
    stretch(ropes[0], rim0, r0.clone().add(v3(-0.0, 0.0, 0))); stretch(ropes[1], r0.clone().add(v3(0, 0.15, 0)), r1.clone().add(v3(0, 0.15, 0))); stretch(ropes[2], w, r1.clone().add(v3(0.15, 0, 0)).setX(WX + 0.0));
    for (const [i, r] of [r0, r1].entries()) { e.set(0, 0, -pull / 0.15); wheels.put(i, r, e); }
    weight.put(0, w); for (const o of [bars, wheels, weight]) o.done();
  };
  step(0); anims.push(step);
}

/** Bleihütte fürs Spiel: Blei, rutschendes Erz, Feuer und der bleiche Rauch als Effekte. */
export function buildBleihuette(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), m = antikMaterials(kit, daylight), f = pol(-0.12, DR + 0.02, 0.13).add(D);
  kilnFire(g, kit, daylight, anims, [{ at: f, ry: -0.12, w: 0.28, h: 0.52, deep: 0.7, flame: 0.5 }]);
  casting(g, m, anims);
  slide(g, anims, [SLIDE[0].clone(), SLIDE[1].clone(), D.clone().add(v3(-0.05, DH + 0.3, 0.08)), D.clone().add(v3(0, DH + 0.05, 0))], { n: 22, size: 0.075, tones: GALENA, time: 2.6, loads: 3, width: 0.3, seed: 5420 });
  addSoftSmoke(g, daylight, anims, CH.clone().setY(CHH + 0.1), { opacity: 0.5, size: 1.0, height: 3.4, tone: 0.95 });
  return g;
}
