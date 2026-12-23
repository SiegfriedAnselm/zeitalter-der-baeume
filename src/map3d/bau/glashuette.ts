// Glashütte (Epoche 6, s_glass): runder Schmelzofen unter einem Backsteinkegel, daneben das Haus mit Gemengekammer und Glaslager.
// Ablauf in Schleife: Aus der Luke rutschen Sand und Pottasche in den Ofen und schmelzen im Hafen, die Schmelze fließt über die Rinne ins
// Becken. Am Drehkran hängt die Glasmacherpfeife: Sie taucht ein, dreht den Posten auf, schwenkt zur Klappform, der Blasebalg am Kran bläst
// die Blase, die Form schließt sich und gibt ihr die Gestalt einer Flasche. Der Kran stellt sie auf das Plattenband des Kühlofens, dort
// erkaltet sie langsam von Orange bis klar und fährt durch das Tor ins Lager. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikMaterials } from './antike';
import { antikModel, buildAntikYard, paving, pool, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { chute, crate, SAND, SAND_GRAINS, sandHeap } from './baustoff';
import { lukeLeaf, luke, lukeRoom, shelf, SHUTTER, table } from './druck';
import { addSoftSmoke } from './effekte';
import { cord, IRON, IRON_DARK, LEATHER, piece, steam, stretch, swarm, wedgeBellows } from './esse';
import { cycle, pour, stream, streamMaterial, track } from './fliessen';
import { batchMaterial, blown, BUBBLE, FLASK, FLASK_H, flaskGeometry, GATHER, glassMaterial, hose, meltMaterial, mouldHalf, wares } from './glas';
import { hash01, type BauKit } from './kit';
import { kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { BEAM, chamber, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, treeShield, type Box } from './mittelalter';
import { coalHeap, kilnFire } from './ofen';
import { BLUE, boxTree, facade, GOLD, hipRoof, renaissance, renMaterials, roundWall, rustica, star, starCornice, stoneArch, stringCourse, tone, turned, type Bay, type Ren } from './renaissance';
import { hofOf } from './stahl';
import { frame, pick, pol, range, shade, soft, TAU, v3, type Opening, type V } from './teile';
import { dressYard, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 5.5, rim = (a: number) => 5.2 + 0.1 * Math.sin(a * 3 + 1.9) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 15001) - 0.5) * 0.3;
const MAIN: Box = { x0: -0.9, x1: 4.75, z0: -4.2, z1: -1.45 }, MCX = (MAIN.x0 + MAIN.x1) / 2, MCZ = (MAIN.z0 + MAIN.z1) / 2, FLOOR = 2.35, EAVE = 4.5;
const WING: Box = { x0: 3.2, x1: 4.95, z0: -1.9, z1: 1.6 }, WCZ = (WING.z0 + WING.z1) / 2, WFLOOR = 1.95, WEAVE = 3.2;
/** Ofen: Mitte, Radius, Oberkante der Trommel, Kegel. */
const F = v3(-3.0, 0, -1.7), FR = 1.35, FH = 2.0, CONE = 6.0, CR = 0.4;
/** Arbeitsöffnung (Winkel, Unterkante, Weite, Höhe), Schürloch, Einwurf. */
const WORKING: Opening = { a: 0.32, y: 0.72, w: 0.74, h: 0.82, kind: 'gate' }, FIRE: Opening = { a: -0.62, y: 0.12, w: 0.56, h: 0.66, kind: 'gate' }, CHARGE: Opening = { a: Math.PI / 2 - 0.12, y: 1.1, w: 0.5, h: 0.62, kind: 'gate' };
/** Becken, Drehkran, Klappform, Band. */
const BASIN = v3(F.x + Math.sin(WORKING.a) * 2.02, 0, F.z + Math.cos(WORKING.a) * 2.02), BR = 0.3, BY = 0.92;
const P = v3(-1.22, 0, 0.57), ARM = Math.hypot(P.x - BASIN.x, P.z - BASIN.z), YB = Math.PI - Math.atan2(P.z - BASIN.z, P.x - BASIN.x), YM = (3 * Math.PI) / 2, YE = TAU;
const M = v3(P.x, 0.66, P.z + ARM), E = v3(P.x + ARM, 0, P.z), PITCH = 0.72, BELT = 0.6, BELT0 = E.x - 0.3, BELT1 = 4.1;
const PIPE = 1.0, SLEEVE = 1.72, BEAM_Y = 2.72;
/** Kühlofen, Tor ins Lager, Gemengeluke. */
const LEHR: Box = { x0: E.x + 0.4, x1: E.x + 1.84, z0: E.z - 0.42, z1: E.z + 0.42 }, LH = 1.2, GATE = { y: 0.55, w: 0.6, h: 0.72 };
const HATCH = { z: -2.05, y: 2.3, w: 0.6, h: 0.62 }, SLIDE = [v3(MAIN.x0 + 0.5, HATCH.y + 0.22, HATCH.z), v3(MAIN.x0 - 0.02, HATCH.y + 0.03, HATCH.z), v3(F.x + FR - 0.05, CHARGE.y + 0.16, -1.68), v3(F.x + 0.85, CHARGE.y - 0.12, -1.6)];

// ── Ablauf ──────────────────────────────────────────
const T = 24;
/** Drehung des Krans, Höhe der Pfeifenspitze, Form, Blasebalg, Band, Tor, Luke. */
const yaw = (t: number) => track(cycle(t, T), [[4.0, YB], [6.0, YM], [13.6, YM], [15.6, YE], [18.4, YE], [21.6, YB]]);
const UP = 1.46, DIP = 0.83, IN = M.y + FLASK_H, ON = BELT + FLASK_H + 0.004;
const tip = (c: number) => track(c, [[0.2, UP], [1.3, DIP], [2.6, DIP], [3.9, UP], [8.4, UP], [9.3, IN], [12.8, IN], [13.6, UP], [15.7, UP], [16.7, ON], [17.4, ON], [18.3, UP]]);
const mould = (t: number) => track(cycle(t, T), [[9.3, 1], [10.0, 0], [11.9, 0], [12.7, 1]]);
const bag = (t: number) => track(cycle(t, T), [[0, 0.88], [1, 1], [6.1, 1], [8.0, 0.45], [10.1, 0.45], [11.4, 0], [15.5, 0], [24, 0.88]]);
const shift = (c: number) => track(c, [[18.6, 0], [21.8, 1]]);
const gate = (t: number) => track(cycle(t, T), [[17.2, 0], [18.4, 1], [22.0, 1], [23.4, 0]]);
const hatch = (t: number) => track(cycle(t, T), [[3.0, 0], [4.2, 1], [8.2, 1], [9.4, 0]]);
const OFF = 17.0;

// ── Haus ────────────────────────────────────────────
const cross = (x: number, y: number, w: number, h: number, top?: 'flat' | 'tri' | 'seg'): Bay => ({ x, y, w, h, kind: 'cross', top });
const plinth = ({ b, m }: Ren, w: number, x0 = -w / 2 - 0.04, x1 = w / 2 + 0.04) => b.slab(m.stone, x0, x1, 0, 0.28, -0.02, 0.09, tone(0xe0c898), { bev: b.far ? 0 : 0.02 });
function buildHouse(S: Ren) {
  const { b } = S, L = (x: number) => x - MCX, GROUND = 0xe2caa0, slot = luke(HATCH.z - MCZ, HATCH.y - FLOOR - 0.14, HATCH.w, HATCH.h, 0.2);
  for (const f of ['front', 'back', 'left', 'right'] as const) {
    const side = f === 'left' || f === 'right', low: Bay[] = f === 'front' ? [{ x: L(0.0), y: 0, w: 0.84, h: 1.85, kind: 'leaf' }, cross(L(1.25), 0.8, 0.7, 0.98, 'flat'), cross(L(2.42), 0.8, 0.7, 0.98, 'flat')] : f === 'back' ? [-1.9, 0, 1.9].map((x) => cross(x, 0.8, 0.7, 0.98, 'flat')) : f === 'right' ? [cross(0.3, 0.8, 0.7, 0.98, 'flat')] : [];
    const high: Bay[] = f === 'front' ? [0.0, 1.25, 2.42].map((x) => cross(L(x), 0.36, 0.7, 0.95)) : f === 'back' ? [-1.9, 0, 1.9].map((x) => cross(x, 0.36, 0.7, 0.95)) : f === 'right' ? [cross(0, 0.36, 0.7, 0.95)] : [slot];
    onFace(b, MAIN, f, 0, (w) => { facade(S, w, FLOOR, low, 1501 + w, { mat: 'stone', tint: GROUND }); rustica(S, w, 0.28, FLOOR - 0.02, low, 15010 + w, 0.05); plinth(S, w); stringCourse(S, w, FLOOR - 0.02, 15020, 0.13, 0.16); });
    onFace(b, MAIN, f, FLOOR + 0.14, (w) => {
      facade(S, w, EAVE - FLOOR - 0.14, high, 1506 + w); starCornice(S, w, EAVE - FLOOR - 0.14 - 0.55, 15030 + (side ? 7 : 0), { corner: side ? 0.296 : 0.3, stars: 0.5 });
      if (f === 'left') lukeRoom(S, slot, 1.3, 15035, () => { sandHeap(S, v3(-0.12, 0, -0.72), 0.36, 0.42, 15036); sandHeap(S, v3(0.26, 0, -0.5), 0.2, 0.2, 15037, 0xf4ecda); b.within(frame(v3(0.26, 0, -1.0)), () => crate(S, 0.3, 0.3, 0, 0.26, 15038)); }, { side: 0.14, up: 0.1, tint: 0xe0c090 });
    });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(S, sx < 0 ? MAIN.x0 : MAIN.x1, sz < 0 ? MAIN.z0 : MAIN.z1, sx, sz, FLOOR + 0.16, EAVE - 0.57, 15040 + sx * 3 + sz);
  hipRoof(S, MAIN, EAVE + 0.15, 1.35, 15050, 0.34);
  onFace(b, MAIN, 'front', FLOOR + 0.14, () => b.within(frame(v3(L(0.63), 0.86, 0.06)), () => treeShield(S, 0.26, BLUE, 15055)));
  // Seitenflügel mit dem Glaslager: Das Band läuft durch das Tor hinein
  const door: Bay = { x: E.z - WCZ, y: GATE.y, w: GATE.w, h: GATE.h, kind: 'grille' };
  for (const f of ['front', 'left', 'right'] as const) {
    const low = f === 'left' ? [door] : [cross(f === 'right' ? 0.5 : 0, 0.7, 0.7, 0.85, 'flat')];
    onFace(b, WING, f, 0, (w) => {
      if (f === 'left') gateWall(S, w, door); else facade(S, w, WFLOOR, low, 1510 + w, { mat: 'stone', tint: GROUND });
      rustica(S, w, 0.28, WFLOOR - 0.02, f === 'left' ? [{ ...door, h: 1.4 }] : low, 15060 + w, 0.05); if (f === 'left') { plinth(S, w, -w / 2, door.x - 0.36); plinth(S, w, door.x + 0.36, w / 2 + 0.04); } else plinth(S, w); stringCourse(S, w, WFLOOR - 0.02, 15070, 0.12, 0.14);
    });
    onFace(b, WING, f, WFLOOR + 0.1, (w) => { facade(S, w, WEAVE - WFLOOR - 0.1, [cross(f === 'left' ? door.x : 0, 0.2, 0.62, 0.72)], 1514 + w); stringCourse(S, w + 0.16, WEAVE - WFLOOR - 0.24, 15075, 0.14, 0.14); });
  }
  for (const sx of [-1, 1]) quoins(S, sx < 0 ? WING.x0 : WING.x1, WING.z1, sx, 1, WFLOOR + 0.13, WEAVE - 0.16, 15085 + sx, 0.55);
  hipRoof(S, { ...WING, z0: -2.8 }, WEAVE, 0.9, 15090, 0.28);
}
/** Wand des Lagers mit rechteckigem Tor für das Band, dahinter der Raum mit Regalen. */
function gateWall(S: Ren, w: number, q: Bay) {
  const { b, m } = S, c = tone(0xe2caa0), x0 = q.x - q.w / 2, x1 = q.x + q.w / 2, y1 = q.y + q.h, T2 = 0.2, F4 = (a: number, e: number, y: number, Y: number) => b.quad(m.stone, v3(a, y, 0), v3(e, y, 0), v3(e, Y, 0), v3(a, Y, 0), c, 2.2, [a / 2.2, y / 2.2]);
  F4(-w / 2, x0, 0, WFLOOR); F4(x1, w / 2, 0, WFLOOR); F4(x0, x1, 0, q.y); F4(x0, x1, y1, WFLOOR);
  for (const s of [-1, 1]) { const X = s < 0 ? x0 : x1, e = [v3(X, q.y, 0), v3(X, q.y, -T2), v3(X, y1, -T2), v3(X, y1, 0)]; b.quad(m.stone, ...(s < 0 ? e : [e[1], e[0], e[3], e[2]]) as [V, V, V, V], tone(0xf0d8a8), 1.4, [0, 0], [0.8, 0.9]); b.slab(m.stone, s < 0 ? x0 - 0.13 : x1, s < 0 ? x0 : x1 + 0.13, q.y - 0.1, y1 + 0.13, -0.02, 0.05, tone(0xf0d8a8), { bev: b.far ? 0 : 0.012 }); }
  b.quad(m.stone, v3(x0, y1, -T2), v3(x1, y1, -T2), v3(x1, y1, 0), v3(x0, y1, 0), tone(0xf0d8a8), 1.4, [0, 0], [0.7, 0.7]); b.quad(m.stone, v3(x0, q.y, 0), v3(x1, q.y, 0), v3(x1, q.y, -T2), v3(x0, q.y, -T2), tone(0xe0c898), 1.4);
  b.slab(m.stone, x0, x1, y1, y1 + 0.13, -0.02, 0.05, tone(0xf0d8a8), { bev: b.far ? 0 : 0.012, under: true });
  // Führung des Schiebers und Rolle darüber
  for (const s of [-1, 1]) b.block(m.wood, q.x + s * (q.w / 2 + 0.06), q.y + 0.71, 0.105, 0.08, 1.46, 0.11, shade(OAK_DARK, 15065 + s), 'y', 0.1); b.block(m.wood, q.x, q.y + 1.47, 0.105, 0.84, 0.1, 0.13, shade(BEAM, 15067), 'x', 0.1);
  chamber(S, q.x - 0.62, q.x + 0.62, 0.0, 1.75, -T2, 1.35, 15068, { tint: 0xe0b888 });
  if (!b.far) for (const [i, y] of [0.5, 0.95, 1.4].entries()) shelf(S, q.x - 0.6, q.x + 0.6, y, -T2 - 1.05, 0.28, 15069 + i);
}

// ── Ofen ────────────────────────────────────────────
const wide = (o: Opening) => Math.asin(o.w / 2 / FR);
/** Ofenloch: Laibung aus Backstein mit Bogen, innen eine tiefe, rötliche Kammer; Ursprung = Mitte der Unterkante, Blick nach +Z. */
function mouth(S: Ren, o: Opening, deep: number, seed: number) {
  const { b, m, r } = S, W = o.w / 2, spring = o.h - W, hot = tone(0xd88a5c), deepHot = tone(0xa85030), n = b.far ? 5 : 14;
  if (b.far) b.quad(m.wood, v3(-W, 0, 0.09), v3(W, 0, 0.09), v3(W, spring + W * 0.7, 0.09), v3(-W, spring + W * 0.7, 0.09), tone(0xc85a24));
  else {
    const L = range(0, Math.PI, n).map((a) => v3(-Math.cos(a) * W, spring + Math.sin(a) * W, 0)), line = [v3(-W, 0, 0), ...L, v3(W, 0, 0)], at = (p: V, z: number) => p.clone().setZ(z);
    for (let i = 0; i + 1 < line.length; i++) { const p = line[i], q = line[i + 1]; b.quad(m.brick, at(p, -0.075), at(p, -deep), at(q, -deep), at(q, -0.075), hot.clone().lerp(deepHot, 0.35), 1.4, [i * 0.3, 0], [1, 0.8]); }
    b.quad(m.brick, v3(-W, 0, 0.06), v3(W, 0, 0.06), v3(W, 0, -deep), v3(-W, 0, -deep), hot, 1.4, [0, 0], [1, 0.8]);
    b.quad(m.brick, v3(-W, 0, -deep), v3(W, 0, -deep), v3(W, o.h, -deep), v3(-W, o.h, -deep), deepHot, 1.4);
  }
  b.within(frame(v3(0, spring, 0)), () => stoneArch(b, r, W, Math.max(0.16, W * 0.44), 0.08, seed, false, 0.1));
  const k = b.far ? 1 : Math.max(1, Math.round(spring / 0.2)); for (const s of [-1, 1]) for (let i = 0; i < k; i++) b.slab(m.stone, s > 0 ? W : -W - 0.17, s > 0 ? W + 0.17 : -W, (i * spring) / k + 0.003, ((i + 1) * spring) / k - 0.003, -0.08, i % 2 ? 0.085 : 0.1, pick(QUOIN, seed + i * 3 + s), { bev: 0.012 });
}
const inFace = (S: Ren, o: Opening, fn: () => void) => S.b.within(frame(pol(o.a, Math.sqrt(FR * FR - (o.w * o.w) / 4), o.y).add(F), o.a), fn);
function buildFurnace(S: Ren) {
  const { b, m, r } = S, seg = b.far ? 36 : 48;
  b.within(frame(F), () => {
    roundWall(b, m.brick, FR, 0, FH, [WORKING, FIRE, CHARGE], 2.1, (_a, y) => ({ c: tone(0xffffff), s: 0.9 + 0.1 * smoothstep(y, 0, 0.6) }));
    // Sockel aus Quadern, vor den Öffnungen unterbrochen
    const cuts = [WORKING, FIRE].filter((o) => o.y < 0.3).map((o) => [o.a - wide(o) - 0.13, o.a + wide(o) + 0.13]), n = b.far ? 9 : 18;
    for (let i = 0; i < n; i++) { const a0 = -Math.PI + (i / n) * TAU, a1 = a0 + TAU / n; if (cuts.some(([p, q]) => a1 > p && a0 < q)) continue; b.within(frame(pol((a0 + a1) / 2, FR * Math.cos(TAU / n / 2) - 0.02, 0), (a0 + a1) / 2), () => { const w = Math.tan(TAU / n / 2) * (FR + 0.1); b.slab(m.stone, -w + 0.006, w - 0.006, 0, 0.34, -0.05, 0.12, pick(QUOIN, 15100 + i), { bev: 0.02 }); }); }
    turned(b, m.stone, [[FR - 0.02, FH - 0.14], [FR + 0.1, FH - 0.12], [FR + 0.14, FH], [FR + 0.06, FH + 0.04], [FR - 0.1, FH + 0.05]], seg, (a) => shade(0xf2d6a0, Math.floor((a / TAU) * 12 + 0.01) + 15110, 0.05));
    turned(b, m.stone, [[FR - 0.02, FH - 0.44], [FR + 0.045, FH - 0.43], [FR + 0.045, FH - 0.39], [FR + 0.018, FH - 0.385], [FR + 0.018, FH - 0.14]], seg, (_a, k) => (k > 5 ? tone(BLUE) : tone(0xf0d8a8)));
    if (!b.far) for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + 0.05; b.within(frame(pol(a, FR + 0.021, FH - 0.27), a), () => star(b, r.brass, i % 2 ? 0.05 : 0.08, i % 2 ? 5 : 8, tone(GOLD), 0.42, 0.2)); }
    // Kegel, nach oben schlanker, mit Steinringen und Kranz
    const rad = (k: number) => lerp(FR - 0.03, CR, 1 - (1 - k) ** 1.35), y = (k: number) => FH + 0.03 + k * (CONE - FH), rep = 4;
    b.grid(m.brick, range(-Math.PI, Math.PI, b.far ? 14 : 44), range(0, 1, b.far ? 4 : 12), (a, k) => ({ p: pol(a, rad(k), y(k)), uv: [((a + Math.PI) / TAU) * rep, y(k) / 2.1], c: tone(0xffffff).lerp(tone(0x8a7466), 0.45 * smoothstep(k, 0.78, 1)), s: 0.96 }), { closed: true });
    for (const k of [0.36, 0.7]) turned(b, m.stone, [[rad(k) - 0.02, y(k) - 0.07], [rad(k) + 0.05, y(k) - 0.06], [rad(k) + 0.035, y(k) + 0.06], [rad(k) - 0.03, y(k) + 0.07]], seg, (a) => shade(0xf2d6a0, Math.floor((a / TAU) * 10 + 0.01) + k * 90, 0.05));
    turned(b, m.stone, [[CR, CONE - 0.16], [CR + 0.12, CONE - 0.1], [CR + 0.14, CONE + 0.04], [CR + 0.02, CONE + 0.08], [CR - 0.08, CONE + 0.08], [CR - 0.1, CONE - 0.1]], b.far ? 30 : 28, () => shade(0xe6cfa0, 15120, 0.05)); b.lathe(m.stone, [[CR - 0.09, CONE - 0.02], [0.001, CONE - 0.03]], 20, () => tone(0x7a5a48));
  });
  inFace(S, WORKING, () => mouth(S, WORKING, 0.62, 15130)); inFace(S, FIRE, () => mouth(S, FIRE, 0.5, 15140)); inFace(S, CHARGE, () => mouth(S, CHARGE, 0.5, 15150));
  // Hafen im Arbeitsloch: Tontiegel
  if (!b.far) inFace(S, WORKING, () => b.within(frame(v3(0, 0, -0.27)), () => b.lathe(m.stone, [[0.2, 0], [0.27, 0.16], [0.28, 0.24], [0.25, 0.24], [0.24, 0.19]], 26, () => tone(0xc88a62))));
  // Rinne und Becken aus feuerfestem Ton
  const d = v3(Math.sin(WORKING.a), 0, Math.cos(WORKING.a)), from = F.clone().addScaledVector(d, FR - 0.02), to = BASIN.clone().addScaledVector(d, -BR + 0.02), side = v3(d.z, 0, -d.x), clay = tone(0xdca27a);
  b.beam(m.stone, from.clone().setY(BY - 0.0), to.clone().setY(BY - 0.03), 0.2, 0.08, clay, { bevel: 0 }); for (const s of [-1, 1]) b.beam(m.stone, from.clone().addScaledVector(side, s * 0.11).setY(BY + 0.05), to.clone().addScaledVector(side, s * 0.11).setY(BY + 0.03), 0.06, 0.13, clay, { bevel: 0.1 });
  b.slab(m.brick, (from.x + to.x) / 2 - 0.13, (from.x + to.x) / 2 + 0.13, 0, BY - 0.04, (from.z + to.z) / 2 - 0.13, (from.z + to.z) / 2 + 0.13, tone(0xffffff), { bev: 0, tile: 2.1 });
  b.within(frame(BASIN), () => {
    b.lathe(m.stone, [[BR + 0.16, 0], [BR + 0.16, 0.16], [BR + 0.1, 0.2]], b.far ? 24 : 24, (a) => pick(QUOIN, 15160 + Math.floor((a / TAU) * 6 + 3)));
    b.lathe(m.brick, [[BR + 0.09, 0.18], [BR + 0.09, BY - 0.12]], 24, () => tone(0xffffff), 2.1);
    b.lathe(m.stone, [[BR + 0.09, BY - 0.13], [BR + 0.13, BY - 0.1], [BR + 0.13, BY + 0.05], [BR + 0.1, BY + 0.075], [BR + 0.02, BY + 0.075], [BR - 0.03, BY - 0.12], [0.001, BY - 0.14]], 28, () => clay);
    if (!b.far) for (const y of [0.34, 0.66]) b.lathe(m.iron, [[BR + 0.09, y - 0.03], [BR + 0.106, y - 0.025], [BR + 0.106, y + 0.025], [BR + 0.09, y + 0.03]], 24, () => tone(IRON_DARK));
  });
}

// ── Kühlofen und Band ───────────────────────────────
function buildLehr(S: Ren) {
  const { b, m, r } = S, q = LEHR, cx = (q.x0 + q.x1) / 2, W = q.x1 - q.x0, D = q.z1 - q.z0, arch = (x: number, w: number): Bay => ({ x, y: 0.5, w, h: 0.6, kind: 'open', T: 0.16 });
  onFace(b, q, 'front', 0, (w) => facade(S, w, LH, [arch(-0.35, 0.5), arch(0.35, 0.5)], 1520)); onFace(b, q, 'back', 0, (w) => facade(S, w, LH, [], 1522));
  for (const f of ['left', 'right'] as const) onFace(b, q, f, 0, (w) => facade(S, w, LH, [arch(0, 0.46)], 1523 + (f === 'left' ? 0 : 1)));
  // Innenwände, von der Glut warm
  const i = 0.16, warm = tone(0xe89a68); b.quad(m.brick, v3(q.x0 + i, 0.4, q.z0 + i), v3(q.x1 - i, 0.4, q.z0 + i), v3(q.x1 - i, LH, q.z0 + i), v3(q.x0 + i, LH, q.z0 + i), warm, 2.1, [0, 0], [1, 0.75]);
  b.quad(m.brick, v3(q.x0 + i, 1.12, q.z0 + i), v3(q.x1 - i, 1.12, q.z0 + i), v3(q.x1 - i, 1.12, q.z1 - i), v3(q.x0 + i, 1.12, q.z1 - i), warm, 2.1, [0, 0], [0.7, 0.7]); b.quad(m.brick, v3(q.x0 + i, 0.4, q.z1 - i), v3(q.x1 - i, 0.4, q.z1 - i), v3(q.x1 - i, 0.4, q.z0 + i), v3(q.x0 + i, 0.4, q.z0 + i), warm, 2.1);
  // Gewölbe aus Backstein mit Randsteinen, zwei kleine Abzüge
  const as = range(0, Math.PI, b.far ? 4 : 14), V2 = (a: number, x: number) => v3(x, LH + Math.sin(a) * 0.3, E.z + Math.cos(a) * (D / 2 - 0.02));
  b.grid(m.brick, [q.x0 + 0.04, cx, q.x1 - 0.04], as, (x, a) => ({ p: V2(a, x), uv: [x / 2.1, (a * 0.42) / 2.1], c: tone(0xffffff), s: 0.96 }));
  for (const s of [-1, 1]) { const x = s < 0 ? q.x0 + 0.04 : q.x1 - 0.04; for (let k = 0; k + 1 < as.length; k++) { const [p, e] = [V2(as[k], x), V2(as[k + 1], x)], c = v3(x, LH, E.z); if (s > 0) b.tri(m.brick, c, p, e, tone(0xf0e0d0), 2.1); else b.tri(m.brick, c, e, p, tone(0xf0e0d0), 2.1); } }
  for (const z of [q.z0, q.z1]) b.slab(m.stone, q.x0 - 0.05, q.x1 + 0.05, LH - 0.07, LH + 0.02, z - 0.07, z + 0.07, tone(0xf0d8a8), { bev: b.far ? 0 : 0.015, under: true }); for (const x of [q.x0, q.x1]) b.slab(m.stone, x - 0.07, x + 0.07, LH - 0.07, LH + 0.021, q.z0 + 0.07, q.z1 - 0.07, tone(0xf0d8a8), { bev: b.far ? 0 : 0.015, under: true });
  for (const x of [cx - W * 0.26, cx + W * 0.26]) { b.slab(m.brick, x - 0.12, x + 0.12, LH + 0.2, LH + 0.62, E.z - 0.12, E.z + 0.12, tone(0xffffff), { bev: 0, tile: 2.1 }); b.slab(m.stone, x - 0.16, x + 0.16, LH + 0.62, LH + 0.69, E.z - 0.16, E.z + 0.16, tone(0xf0d8a8), { bev: b.far ? 0 : 0.012, under: true }); b.within(frame(v3(x, LH + 0.69, E.z)), () => turned(b, r.patina, [[0.13, 0], [0.06, 0.12], [0.001, 0.16]], b.far ? 12 : 12, () => tone(0xd8f0e4))); }
  // Gestell des Bands
  const zs = [E.z - 0.215, E.z + 0.215]; for (const z of zs) b.block(m.wood, (BELT0 + BELT1) / 2, BELT - 0.085, z, BELT1 - BELT0, 0.1, 0.05, shade(OAK, 15200 + z), 'x', 0.08);
  for (const x of [BELT0 + 0.04, 2.35, 3.08]) for (const z of zs) b.block(m.wood, x, (BELT - 0.13) / 2 + 0.04, z, 0.08, BELT - 0.05, 0.08, shade(OAK_DARK, 15205 + x + z), 'y', 0.1); for (const x of [BELT0 + 0.04, 2.35]) b.block(m.wood, x, 0.22, E.z, 0.06, 0.07, 0.4, shade(OAK, 15210 + x), 'z', 0.1);
}

// ── Kran ────────────────────────────────────────────
const dark = () => new THREE.Color(IRON_DARK);
/** Drehbarer Mast, Ausleger nach +X, hinten der Tisch des Blasebalgs; Ursprung = Fuß des Mastes. */
const mast = ({ b, m, r }: Ren) => {
  b.block(m.wood, 0, 1.5, 0, 0.17, 2.6, 0.17, shade(BEAM, 15300), 'y', 0.16); for (const y of [0.32, 1.4, 2.55]) b.block(m.iron, 0, y, 0, 0.19, 0.05, 0.19, dark(), 'y', 0.16);
  b.block(m.wood, (ARM + 0.1) / 2 - 0.2, BEAM_Y, 0, ARM + 0.6, 0.13, 0.12, shade(BEAM, 15302), 'x', 0.1); b.beam(m.wood, v3(0.06, 2.1, 0), v3(0.62, BEAM_Y - 0.06, 0), 0.09, 0.09, shade(OAK, 15303), { bevel: 0.1 });
  // Führung der Pfeife: Hülse aus Messing am unteren Arm
  b.block(m.wood, ARM / 2 - 0.02, SLEEVE, 0, ARM - 0.12, 0.09, 0.08, shade(OAK, 15305), 'x', 0.1); b.beam(m.wood, v3(0.06, 1.42, 0), v3(0.42, SLEEVE - 0.03, 0), 0.06, 0.06, shade(OAK, 15306), { bevel: 0.1 }); b.within(frame(v3(ARM, SLEEVE, 0)), () => turned(b, r.brass, [[0.024, -0.07], [0.05, -0.07], [0.05, 0.07], [0.024, 0.07], [0.024, -0.07]], 16, () => tone(GOLD)));
  // Rollen des Seils
  for (const x of [ARM, -0.16]) { b.block(m.iron, x, BEAM_Y - 0.02, 0, 0.05, 0.12, 0.15, dark(), 'y', 0); b.within(frame(v3(x, BEAM_Y - 0.1, 0), 0, Math.PI / 2), () => turned(b, m.wood, [[0.001, -0.025], [0.055, -0.025], [0.042, 0], [0.055, 0.025], [0.001, 0.025]], 16, () => shade(OAK_LIGHT, 15308))); }
  // Tisch des Blasebalgs mit Streben und Windrohr
  b.slab(m.wood, -1.0, -0.09, 1.5, 1.55, -0.21, 0.21, shade(OAK, 15310), { bev: 0.008, under: true }); for (const s of [-1, 1]) b.beam(m.wood, v3(-0.08, 1.05, s * 0.06), v3(-0.72, 1.49, s * 0.15), 0.07, 0.07, shade(OAK_DARK, 15311 + s), { bevel: 0.1 });
  b.tube(r.brass, [v3(-0.12, 1.62, 0.1), v3(0.0, 1.62, 0.12), v3(0.02, 1.72, 0.115), v3(0.02, 2.5, 0.115), v3(0.06, 2.58, 0.1), v3(0.16, 2.6, 0.09), v3(ARM - 0.42, 2.6, 0.09)], [0.026], tone(0xd9a441), 9);
  b.beam(m.wood, v3(0.06, 1.12, 0), v3(0.58, 1.08, 0), 0.05, 0.05, shade(OAK_LIGHT, 15313), { bevel: 0.25 });
};
const spec = (kit: BauKit): AntikYard => {
  const S = (t: Hof['t'], a: Hof['a']) => { hofOf(kit, t, a); return renaissance(kit, a); };
  return {
    key: 'glashuette', distance: 60, fires: [torchFlame(v3(2.5, 0, 2.95))],
    flags: [{ at: v3(MAIN.x1 - 1.4, EAVE + 1.45, MCZ), top: 1.15, len: 0.95, h: 0.42, dir: 1, color: 0x2f62b8 }],
    moving: [
      { name: 'kran', at: P, build: (t, a) => mast(S(t, a)), move: (o, t) => { o.rotation.y = yaw(t); } },
      ...([-1, 1] as const).map((s) => ({ name: `form${s}`, at: M.clone().add(v3(0, 0, -0.21)), build: (t: Hof['t'], a: Hof['a']) => { const q = S(t, a); q.b.within(frame(v3(0, 0, 0.21)), () => mouldHalf(q.b, q.m.wood, q.m.iron, s, 15320 + s)); if (!q.b.far) q.b.beam(q.m.wood, v3(s * 0.19, 0.12, 0.25), v3(s * 0.46, 0.12, 0.3), 0.035, 0.035, shade(OAK_LIGHT, 15322 + s), { bevel: 0.25 }); }, move: (o: THREE.Object3D, t: number) => { o.rotation.y = s * 1.25 * mould(t); } })),
      { name: 'tor', at: v3(WING.x0 - 0.105, GATE.y, E.z), ry: -Math.PI / 2, build: (t, a) => { const { b, m } = S(t, a), n = b.far ? 1 : 4; for (let i = 0; i < n; i++) b.slab(m.wood, lerp(-0.32, 0.32, i / n) + 0.002, lerp(-0.32, 0.32, (i + 1) / n) - 0.002, 0.005, GATE.h + 0.01, -0.018, 0.018, shade(SHUTTER, 15330 + i, 0.08), { bev: 0, under: true }); if (!b.far) for (const y of [0.14, 0.56]) b.block(m.iron, 0, y, 0.025, 0.6, 0.045, 0.014, dark(), 'x', 0); b.block(m.iron, 0, GATE.h + 0.03, 0, 0.05, 0.06, 0.03, dark(), 'y', 0.2); }, move: (o, t) => { o.position.y = GATE.h * 0.93 * gate(t); } },
      ...([-1, 1] as const).map((s) => ({ name: `laden${s}`, at: v3(MAIN.x0 - 0.09, HATCH.y + 0.01, HATCH.z + s * (HATCH.w / 2 + 0.01)), ry: -Math.PI / 2, build: (t: Hof['t'], a: Hof['a']) => lukeLeaf(S(t, a), -s as 1 | -1, HATCH.w / 2, HATCH.h - 0.02, true, 15335 + s), move: (o: THREE.Object3D, t: number) => { o.rotation.y = -Math.PI / 2 + s * 2.4 * hatch(t); } })),
    ],
    fill: (t, a) => {
      a.b.lean = true;
      const h = hofOf(kit, t, a), Q = renaissance(kit, a), { b, m } = Q;
      yard(t, R, rim, () => 0.93, 0.95);
      buildHouse(Q); buildFurnace(Q); buildLehr(Q); buildYard(h, Q);
      chute(Q, SLIDE[1].clone().add(v3(0.04, -0.02, 0)), SLIDE[2].clone().add(v3(-0.03, -0.02, 0)), 0.34, 15340, 0.12);
      b.block(m.wood, -1.3, (SLIDE[1].y + SLIDE[2].y) / 4 - 0.02, -1.86, 0.09, (SLIDE[1].y + SLIDE[2].y) / 2 - 0.1, 0.09, shade(OAK_DARK, 15343), 'y', 0.1); b.block(m.stone, -1.3, 0.08, -1.86, 0.24, 0.2, 0.24, pick(QUOIN, 15344), 'y', 0.1);
      paving(a.b, a.m, -4.45, WING.x0 - 0.03, MAIN.z1 + 0.08, 3.1, 0.64, 0.09, 15350); paving(a.b, a.m, WING.x0 - 0.02, 4.75, WING.z1 + 0.12, 3.1, 0.64, 0.09, 15351); kerbs(h, -4.5, 4.8, WING.z1 + 0.12, 3.15, 0.13, 15352, 'rf'); kerbs(h, -4.5, 4.8, MAIN.z1 + 0.08, 3.15, 0.13, 15353, 'l');
      dressYard(t, R, rim, 46, 74, (x, z) => Math.hypot(x, z) < R - 0.45 && !(x > -1.2 && z < 1.9) && Math.hypot(x - F.x, z - F.z) > FR + 0.35 && !(x > -4.75 && x < 5 && z > -1.6 && z < 3.35) && Math.abs(x + 1.2) > 0.6);
    },
  };
};
export const glashuetteModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

function buildYard(h: Hof, S: Ren) {
  const { b, m, r } = S;
  // Fuß des Krans, Ständer der Form mit Fußplatte und Angel
  b.block(m.stone, P.x, 0.13, P.z, 0.46, 0.26, 0.46, pick(QUOIN, 15400), 'y', 0.12); b.block(m.iron, P.x, 0.27, P.z, 0.26, 0.04, 0.26, dark(), 'y', 0.2);
  b.within(frame(v3(M.x, 0, M.z)), () => { b.lathe(m.stone, [[0.26, 0.05], [0.25, 0.2], [0.17, 0.26], [0.16, M.y - 0.18], [0.26, M.y - 0.12], [0.28, M.y - 0.055], [0.001, M.y - 0.05]], 24, (e) => shade(0xeedcb8, 15402 + Math.floor((e / TAU) * 4), 0.05)); b.block(m.iron, 0, M.y + 0.12, -0.235, 0.05, 0.36, 0.05, dark(), 'y', 0.2); });
  // Kohlenkasten am Schürloch
  b.within(frame(v3(-4.35, 0.09, 1.15), 0.1), () => crate(S, 0.62, 0.72, 0, 0.4, 15410)); coalHeap(h.t, v3(-4.35, 0.26, 1.15), 0.33, 0.36, 0.075, 15412);
  // Verkaufstisch, Strohkisten
  b.within(frame(v3(0.75, 0.09, 2.45), 0.06), () => table(S, 1.7, 0.62, 0.66, 15420));
  for (const [i, [x, z]] of [[3.75, 2.55], [4.38, 2.3]].entries()) b.within(frame(v3(x, 0.09, z), 0.15 - i * 0.3), () => { crate(S, 0.52, 0.44, 0, 0.32, 15430 + i * 9); if (!b.far) for (let k = 0; k < 26; k++) b.beam(m.plant, v3((hash01(k + i * 40) - 0.5) * 0.42, 0.26 + 0.05 * hash01(k * 3), (hash01(k * 5) - 0.5) * 0.34), v3((hash01(k * 7 + 1) - 0.5) * 0.46, 0.29 + 0.07 * hash01(k * 11), (hash01(k * 13) - 0.5) * 0.38), 0.012, 0.012, shade(0xe8cc7c, k, 0.14), { bevel: 0 }); });
  boxTree(b, r, 2.75, -0.98, 0.09, 15440); torchPost(h, v3(2.5, 0, 2.95), 15445);
}

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const GLASHUETTE_WORK: WorkSpot[] = [
  { at: [-1.22, 2.75], face: Math.PI, job: 'öffnet und schließt die Form und bläst die Flasche', path: [[-1.1, 5.0], [-1.22, 3.8], [-1.22, 2.75]] },
  { at: [-3.55, 0.65], face: Math.PI + 0.4, job: 'schürt das Feuer und wirft Kohle nach', path: [[-3.2, 4.2], [-3.3, 2.2], [-3.55, 0.65]] },
  { at: [2.4, 1.55], face: Math.PI, job: 'prüft das kalte Glas am Band', path: [[1.95, 4.8], [1.95, 2.4], [2.4, 1.55]] },
];

/** Schmelze, Gemenge, Pfeife, Glas, Band, Balg. */
function work(g: THREE.Group, kit: BauKit, daylight: DaylightState, anims: Anim[]) {
  const mats = renMaterials(kit), am = antikMaterials(kit), d = v3(Math.sin(WORKING.a), 0, Math.cos(WORKING.a)), up = (p: V, y: number) => p.clone().setY(y);
  // Hafen und Becken
  const melt = meltMaterial(anims, 0.045), flow = meltMaterial(anims, 0.16, 0.95), pot = F.clone().addScaledVector(d, Math.sqrt(FR * FR - WORKING.w ** 2 / 4) - 0.27);
  g.add(pool(0.243, WORKING.y + 0.215, up(pot, 0), melt), stream([up(pot.clone().addScaledVector(d, 0.2), WORKING.y + 0.225), up(F.clone().addScaledVector(d, FR - 0.02), BY + 0.045), up(BASIN.clone().addScaledVector(d, -BR - 0.03), BY + 0.022), up(BASIN.clone().addScaledVector(d, -BR + 0.05), BY - 0.03), up(BASIN.clone().addScaledVector(d, -BR + 0.07), BY - 0.1)], 0.15, flow, 0.07));
  const bath = pool(BR - 0.015, 0, v3(0, 0, 0), melt); bath.position.copy(BASIN); g.add(bath);
  // Gemenge rutscht nach und schmilzt im Hafen ein
  const batch = batchMaterial(), heap = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 9, 0, TAU, 0, Math.PI / 2), batch.mat); heap.position.copy(up(pot, WORKING.y + 0.21)); heap.userData.live = true; g.add(heap);
  const sandy = streamMaterial(anims, SAND, 1.5, { streak: 0xf6ead0, amount: 0.8, fine: 2.2, rough: 1 }), way = SLIDE.map((p) => p.clone().add(v3(0, 0.03, 0))); g.add(stream(way, 0.24, sandy.mat, 0.09));
  pour(g, anims, way, { n: 60, size: 0.022, tones: [...SAND_GRAINS, 0xfaf2e0], time: 1.3, during: 3.0, width: 0.24, seed: 15500, age: (t) => { const c = cycle(t, T) - 4.3; return c < 0 ? -1 : c; }, ease: 1.2 });
  // Kran: Balg, Gewicht, Pfeife, Seil, Schlauch
  const crane = new THREE.Group(); crane.position.copy(P); g.add(crane);
  const lid = piece(crane, (b) => wedgeBellows(b, am, 0.72, 0.36, 15510)); lid.position.set(-0.17, 1.552, 0); lid.rotation.y = -Math.PI / 2;
  const stone = piece(crane, (b) => { b.block(mats.stone, 0, 0.06, 0, 0.2, 0.12, 0.22, pick(QUOIN, 15512), 'y', 0.1); b.block(mats.iron, 0, 0.13, 0, 0.03, 0.05, 0.1, dark(), 'y', 0.2); });
  const pipe = new THREE.Group(); pipe.position.x = ARM; crane.add(pipe); const spin = new THREE.Group(); pipe.add(spin);
  piece(spin, (b) => { b.tube(mats.iron, [v3(0, -0.012, 0), v3(0, PIPE, 0)], [0.017], tone(IRON), 10); b.tube(mats.wood, [v3(0, 0.56, 0), v3(0, 0.6, 0), v3(0, 0.78, 0), v3(0, 0.82, 0)], [0.018, 0.0225, 0.0225, 0.018], shade(0xa8623a, 3), 10); b.blob(mats.brass, v3(0.017, 0.4, 0), 0.008, 0.02, 0.008, tone(GOLD), 1, 1, 0, 6, 4); });
  piece(pipe, (b) => { b.within(frame(v3(0, PIPE, 0)), () => b.lathe(mats.brass, [[0.018, -0.02], [0.034, -0.015], [0.034, 0.05], [0.02, 0.07], [0.001, 0.07]], 14, () => tone(GOLD))); b.block(mats.brass, -0.05, PIPE + 0.02, 0.045, 0.08, 0.035, 0.035, tone(GOLD), 'x', 0.2); });
  const hempMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), r1 = cord(crane, hempMat, 0.009, 0xd8b880), r2 = cord(crane, hempMat, 0.009, 0xd8b880), r3 = cord(crane, hempMat, 0.009, 0xd8b880); stretch(r2, v3(ARM, BEAM_Y - 0.046, 0), v3(-0.16, BEAM_Y - 0.046, 0));
  const lead = piece(crane, (b) => b.lathe(mats.iron, [[0.001, 0], [0.06, 0.01], [0.066, 0.2], [0.02, 0.25], [0.012, 0.29], [0.001, 0.29]], 16, () => tone(IRON_DARK))), pipeHose = hose(crane, new THREE.MeshStandardMaterial({ color: LEATHER, roughness: 0.85, side: THREE.DoubleSide }), 0.026, 26);
  // Glas an der Pfeife und auf dem Band
  const hot = glassMaterial(), drop = blown(spin, hot.mat), flask = flaskGeometry(), row = range(0, 4, 4).map(() => { const q = glassMaterial(), o = new THREE.Mesh(flask, q.mat); o.castShadow = true; o.renderOrder = 3; o.userData.live = true; g.add(o); return { o, q }; });
  const plates = swarm(g, 72, (b) => b.block(mats.stone, 0, 0, 0, 0.105, 0.02, 0.36, tone(0x9a7258), 'z', 0)), roller = piece(g, (b) => b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(mats.wood, [[0.001, -0.25], [0.02, -0.25], [0.02, -0.2], [0.06, -0.2], [0.06, 0.2], [0.02, 0.2], [0.02, 0.28], [0.001, 0.28]], 14, (e) => shade(OAK, 15520 + Math.floor(e * 2), 0.1)); b.block(mats.iron, 0.03, 0.27, 0, 0.12, 0.03, 0.03, tone(IRON_DARK), 'x', 0.1); })); roller.position.set(BELT0, BELT - 0.08, E.z);
  // Seil des Tors
  const gr = cord(g, hempMat, 0.009, 0xd8b880), run = BELT1 - BELT0, bend = 0.07 * Math.PI, loop = 2 * run + 2 * bend, step1 = loop / 72, eul = new THREE.Euler();
  const step = (t: number) => {
    const c = cycle(t, T), y = tip(c), s = shift(c), n = Math.floor(t / T);
    crane.rotation.y = yaw(t); pipe.position.y = y; const on = c > 1.25 && c < OFF; spin.rotation.y = t * 2.6;
    stretch(r1, v3(ARM, y + PIPE + 0.06, 0), v3(ARM, BEAM_Y - 0.14, 0)); const wy = 1.78 + (UP - y); lead.position.set(-0.215, wy, 0); stretch(r3, v3(-0.215, wy + 0.28, 0), v3(-0.215, BEAM_Y - 0.1, 0));
    const a0 = v3(ARM - 0.42, 2.6, 0.09), a1 = v3(ARM - 0.09, y + PIPE + 0.02, 0.045), drop0 = Math.sqrt(Math.max(0.02, 0.98 ** 2 - (a1.y - a0.y) ** 2)) * 0.52, c0 = a0.clone().add(v3(0.16, -0.02, 0.0)), c1 = a1.clone().add(v3(-0.16, 0, 0)), low = Math.min(a0.y, a1.y) - drop0 * 0.62;
    pipeHose((k) => { const q = 1 - k; return v3(q ** 3 * a0.x + 3 * q * q * k * c0.x + 3 * q * k * k * c1.x + k ** 3 * a1.x, q ** 3 * a0.y + 3 * q * q * k * lerp(c0.y, low, 0.35) + 3 * q * k * k * low + k ** 3 * a1.y, lerp(a0.z, a1.z, k) + 0.1 * Math.sin(k * Math.PI)); });
    const hgt = lerp(0.07, 0.36, bag(t)); lid.scale.set(1, hgt, 1); const q = Math.atan(hgt / 0.72); stone.position.set(-0.67, 1.552 + hgt * (0.5 / 0.72 + 0.09), 0); stone.rotation.z = -q;
    // Posten, Blase, Flasche
    drop.mesh.visible = on; const first = track(c, [[6.2, 0], [8.0, 1]]), last = track(c, [[10.1, 0], [11.4, 1]]), size = track(c, [[1.2, 0.35], [2.6, 1]]), heat = track(c, [[2.6, 1], [6, 0.86], [10, 0.68], [13, 0.5], [17, 0.42]]);
    if (on) { const wob = 0.12 * Math.sin(t * 5.2) * (1 - first) * smoothstep(c, 3, 4); if (last > 0) drop.shape(BUBBLE, FLASK, last); else drop.shape(GATHER, BUBBLE, first, size, 0.25 * smoothstep(c, 3, 6) * (1 - first) + wob); hot.set(heat); }
    row.forEach(({ o, q: m }, i) => { const x = E.x + (i + s) * PITCH, p = i + s; o.visible = i > 0 || c >= OFF; o.position.set(x, BELT + 0.003, E.z); o.rotation.y = (n - i) * 2.4; m.set(track(p, [[0, 0.42], [0.8, 0.36], [2.1, 0.08], [2.6, 0]])); });
    for (let i = 0; i < 72; i++) {
      const w = (((i * step1 + (n + s) * PITCH) % loop) + loop) % loop, z = E.z, r = 0.07;
      if (w < run) plates.put(i, v3(BELT0 + w, BELT - 0.01, z)); else if (w < run + bend) { const e = (w - run) / r; plates.put(i, v3(BELT1 + Math.sin(e) * r, BELT - 0.08 + Math.cos(e) * r, z), eul.set(0, 0, -e)); }
      else if (w < 2 * run + bend) plates.put(i, v3(BELT1 - (w - run - bend), BELT - 0.15, z)); else { const e = (w - 2 * run - bend) / r; plates.put(i, v3(BELT0 - Math.sin(e) * r, BELT - 0.08 - Math.cos(e) * r, z), eul.set(0, 0, -e)); }
    }
    plates.done(); roller.rotation.z = -((n + s) * PITCH) / 0.07;
    stretch(gr, v3(WING.x0 - 0.105, GATE.y + GATE.h * (1 + 0.93 * gate(t)) + 0.05, E.z), v3(WING.x0 - 0.105, GATE.y + 1.44, E.z)); gr.visible = gate(t) < 0.9;
    bath.position.y = BY + 0.035 - 0.03 * track(c, [[1.4, 0], [3, 1], [18, 0]]);
    const k = track(c, [[5.2, 0], [8.4, 1]]), w = track(c, [[8.6, 0], [20, 1]]); heap.visible = c > 5.2 && w < 0.99; heap.scale.set(0.2 * Math.sqrt(k) * (1 + 0.15 * w), Math.max(0.001, 0.17 * k * (1 - w)), 0.2 * Math.sqrt(k) * (1 + 0.15 * w)); batch.set(w);
    if (c > 4.3 && c < 8.9) sandy.set((c - 4.3) * 1.5, (c - 7.3) * 1.5); else sandy.set(-1);
  };
  step(0); anims.push(step);
  steam(g, daylight, anims, M.clone().add(v3(0, FLASK_H, 0)), (t) => cycle(t, T) - 10.1, { n: 16, size: 0.45, height: 0.8, life: 1.6, during: 1.4 });
  // Glas auf dem Tisch, in den Kisten und in den Regalen des Lagers
  const on = (x: number, z: number) => { const q = 0.06; return v3(0.75 + x * Math.cos(q) + z * Math.sin(q), 0.752, 2.45 - x * Math.sin(q) + z * Math.cos(q)); };
  wares(g, [
    ...[[-0.7, 0.05, 3, 1], [-0.42, -0.12, 1, 0], [-0.3, 0.1, 1, 0], [-0.17, -0.1, 1, 0], [0.05, 0.05, 0, 3], [0.33, -0.08, 2, 1], [0.33, 0.13, 2, 2], [0.5, 0.02, 2, 4], [0.72, 0, 3, 2]].map(([x, z, kind, tint]) => ({ at: on(x, z), kind, tint, size: 0.95 })),
    ...[[3.68, 2.62], [3.85, 2.5], [4.32, 2.36], [4.46, 2.24]].map(([x, z], i) => ({ at: v3(x, 0.3, z), kind: 0, tint: i % 3, size: 0.8 })),
    ...range(0, 14, 14).map((i) => ({ at: v3(WING.x0 + 0.2 + 1.18, 0.5 + 0.45 * Math.floor(i / 5), E.z - 0.46 + (i % 5) * 0.23), kind: i % 4, tint: (i * 3) % 5, size: 0.8 })),
  ]);
}

export function buildGlashuette(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit)), hole = (o: Opening, dy: number) => pol(o.a, Math.sqrt(FR * FR - (o.w * o.w) / 4) + 0.02, o.y + dy).add(F);
  kilnFire(g, kit, daylight, anims, [{ at: hole(FIRE, 0.01), ry: FIRE.a, w: 0.2, h: 0.4, deep: 0.46, flame: 0.42 }, { at: hole(WORKING, 0.01), ry: WORKING.a, w: 0.28, h: 0.6, deep: 0.58, flame: 0 }, { at: hole(CHARGE, 0.01), ry: CHARGE.a, w: 0.18, h: 0.4, deep: 0.46, flame: 0 }]);
  work(g, kit, daylight, anims); addSoftSmoke(g, daylight, anims, v3(F.x, CONE + 0.1, F.z), { size: 0.75, height: 2.6, opacity: 0.4, tone: 0.72 });
  return g;
}
