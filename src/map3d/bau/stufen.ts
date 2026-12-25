// Ausbaustufen (Phase 6.6): Muster dafür, wie ein Gebäude wächst. Regeln und Gruppen: docs/GEBAEUDE-BAU.md, „Ausbaustufen“.
// - Stufe T erscheint in der Epoche Start + T − 1 und trägt deren Bauweise; Grundriss-Idee, Mitte und Arbeitsablauf bleiben die der Stufe davor.
// - Je Gebäude eine Datei `<name>-stufen.ts` mit einer Tabelle Stufe → `StageSpec`. Die Karte baut immer nur die aktuelle Stufe,
//   viele Stufen kosten also weder Speicher noch Ladezeit der Szene, nur etwas Programmtext.
// - Lager (`stock`): Die Ware ist ein eigenes Modell, bei neuem Füllstand entsteht nur sie neu. Der Umriss bleibt bei jedem Füllstand gleich.
// - `staged(erste, spätere)` macht daraus die `build`-Funktion für die Gebäudetabelle; fehlt eine Stufe noch, bleibt die letzte fertige stehen.
import * as THREE from 'three';
import type { FillStage } from '../../data/map';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import type { AntikBin } from './antike';
import { antikModel, buildAntikYard, type Antik, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { DetailModel, keepOnly } from './detail';
import { addCampfireFlames, addFireSparks, addSoftSmoke } from './effekte';
import { swarmOf, type Swarm } from './esse';
import { gotik, type Gotik } from './gotik';
import type { Ctx } from './jungstein';
import type { BauKit } from './kit';
import type { Hof } from './landgut';
import { OAK, OAK_DARK, tiles, type Mittel, type TileOptions } from './mittelalter';
import { renaissance, type Ren } from './renaissance';
import { hofOf } from './stahl';
import { frame, pol, shade, TAU, v3, type V } from './teile';
import type { UrzeitBuilder } from './urzeit';

const { lerp } = THREE.MathUtils;

/** Bauteile aller Epochen über demselben Sammler: So kann eine Stufe Altes behalten und Neues dazustellen. */
export interface Kits { t: UrzeitBuilder; a: Antik; b: AntikBin; x: Ctx; H: Hof; M: Mittel; readonly S: Ren; readonly G: Gotik; far: boolean }
interface StagePart { name: string; at: V; ry?: number; build: (k: Kits) => void; move: (o: THREE.Object3D, t: number) => void }
export interface StageSpec extends Omit<AntikYard, 'fill' | 'moving'> {
  build: (k: Kits) => void;
  /** Ware eines Lagers, `fill` = 0 (leer) … 1 (voll); bleibt innerhalb des Umrisses von `build`. */
  stock?: (k: Kits, fill: number) => void;
  /** Bewegte Teile, hängen nur an der Zeit. */
  moving?: StagePart[];
  effects?: (g: THREE.Group, daylight: DaylightState, anims: Anim[], kit: BauKit) => void;
  work: WorkSpot[];
}
export type Stages = Record<number, StageSpec>;

function kits(kit: BauKit, t: UrzeitBuilder, a: Antik): Kits {
  const H = hofOf(kit, t, a);
  let ren: Ren | undefined, got: Gotik | undefined;
  a.b.lean = true;
  return { t, a, b: a.b, x: a.x, H, M: H.M, far: a.b.far, get S() { return (ren ??= renaissance(kit, a)); }, get G() { return (got ??= gotik(kit, a)); } };
}
const asYard = (kit: BauKit, { build, moving, stock: _s, effects: _e, work: _w, ...rest }: StageSpec): AntikYard => ({
  ...rest, fill: (t, a) => build(kits(kit, t, a)), moving: moving?.map((p) => ({ ...p, build: (t: UrzeitBuilder, a: Antik) => p.build(kits(kit, t, a)) })),
});

const stockModel = (kit: BauKit, s: StageSpec, far: boolean, fill: FillStage): THREE.Group => antikModel(kit, far, { key: '', distance: 0, fill: (t, a) => s.stock!(kits(kit, t, a), fill / 100) });
/** Eine Fassung einer Stufe (für Tests und Ansichten), Lager samt Ware. */
export function stageModel(kit: BauKit, s: StageSpec, far = false, fill: FillStage = 100): THREE.Group {
  const house = antikModel(kit, far, asYard(kit, s));
  return s.stock ? new THREE.Group().add(house, stockModel(kit, s, far, fill)) : house;
}

type Build = (kit: BauKit, daylight: DaylightState, anims: Anim[], tier?: number, age?: number, fill?: FillStage) => THREE.Group;
/** Höchste fertige Stufe bis `tier`; `undefined` = Grundgebäude. */
export const stageFor = (later: Stages, tier: number): StageSpec | undefined => later[Math.max(0, ...Object.keys(later).map(Number).filter((n) => n <= tier))];
/** `by: 'age'` = Gebäude ohne Ausbaustufen, dessen Aussehen mit der Epoche wechselt (Wohnhaus); die Schlüssel der Tabelle sind dann Epochen. */
export function staged(first: Build, later: Stages, by: 'tier' | 'age' = 'tier'): Build {
  return (kit, daylight, anims, tier = 1, age = 1, fill = 100) => {
    const s = stageFor(later, by === 'age' ? age : tier);
    if (!s) return first(kit, daylight, anims, tier, age, fill);
    const g = buildAntikYard(kit, daylight, anims, asYard(kit, s));
    if (s.stock) {
      const ware = `${s.key}-ware-`, stock = new DetailModel(kit, ware + fill, (far) => stockModel(kit, s, far, fill), s.distance);
      keepOnly(kit, ware, ware + fill); live(stock); g.add(stock);
    }
    s.effects?.(g, daylight, anims, kit);
    return g;
  };
}
/** Viele gleiche Teile mit allen Bausätzen der Epochen; Ort und Farbton je Stück setzt der Aufrufer. */
export const kitSwarm = (g: THREE.Object3D, kit: BauKit, day: DaylightState, n: number, build: (k: Kits) => void): Swarm => swarmOf(g, n, antikModel(kit, false, { key: '', distance: 0, fill: (t, a) => build(kits(kit, t, a)) }, day));
/** Arbeitsplätze je Stufe für die Gebäudetabelle (`workTier`). */
export const stageWork = (later: Stages): Record<number, WorkSpot[]> => Object.fromEntries(Object.entries(later).map(([n, s]) => [n, s.work]));

// ── Vieleckige Bauten ───────────────────────────────

/** Seitenlänge eines Vielecks mit `n` Seiten und Innenradius `r`. */
export const sideWidth = (r: number, n = 8) => 2 * r * Math.tan(Math.PI / n);
/** Führt `fn` auf jeder Seite aus: Ursprung = Mitte der Außenkante in Höhe `y`, +Z nach außen. Seite 0 liegt vorn. */
export function eachSide(b: AntikBin, r: number, y: number, fn: (k: number, w: number) => void, n = 8) {
  for (let k = 0; k < n; k++) b.within(frame(pol((k / n) * TAU, r, y), (k / n) * TAU), () => fn(k, sideWidth(r, n)));
}
/** Ecke `k` des Vielecks, rechts von Seite `k`. */
export const corner = (r: number, k: number, y: number, n = 8): V => pol(((k + 0.5) / n) * TAU, r / Math.cos(Math.PI / n), y);
/** Vieleckige Platte mit Schrägkante außen (Stufen, Decken, Kranz). `r0` = Innenradius einer Öffnung. */
export function polySlab(b: AntikBin, mat: THREE.Material, r: number, y0: number, y1: number, tint: (k: number) => THREE.Color, o: { r0?: number; under?: boolean; n?: number; tile?: number } = {}) {
  const n = o.n ?? 8, r0 = o.r0 ?? 0, T = o.tile ?? 1.6;
  for (let k = 0; k < n; k++) {
    const c = tint(k), P = (q: number, i: number, y: number) => corner(q, i, y, n), uv = [k * 0.37, k * 0.21];
    b.quad(mat, P(r, k - 1, y0), P(r, k, y0), P(r, k, y1), P(r, k - 1, y1), c, T, uv, [0.86, 1]);
    b.quad(mat, P(r, k - 1, y1), P(r, k, y1), P(r0, k, y1), P(r0, k - 1, y1), c, T, uv);
    if (o.under) b.quad(mat, P(r, k, y0), P(r, k - 1, y0), P(r0, k - 1, y0), P(r0, k, y0), c, T, uv, [0.72, 0.72]);
    if (r0 > 0) b.quad(mat, P(r0, k, y0), P(r0, k - 1, y0), P(r0, k - 1, y1), P(r0, k, y1), c, T, uv, [0.7, 0.9]);
  }
}
/** Vieleckiges Zeltdach von Radius `r0` in Höhe `y0` bis `r1` in Höhe `y1`, mit Untersicht und Gratziegeln. */
export function polyRoof(M: Mittel, r0: number, y0: number, r1: number, y1: number, seed: number, o: TileOptions = {}, n = 8) {
  const { b, m } = M, run = Math.hypot(r0 - r1, y1 - y0), slope = Math.atan2(y1 - y0, r0 - r1), W0 = sideWidth(r0, n), W1 = sideWidth(r1, n);
  eachSide(b, r0, y0, (k) => b.within(frame(v3(0, 0, 0), 0, slope - Math.PI / 2), () => {
    tiles(M, W0, run, seed + k * 97, { ...o, edge: (y) => { const w = lerp(W0, W1, y / run) / 2; return [-w, w]; } });
    b.quad(m.wood, v3(W0 / 2, 0, -0.05), v3(-W0 / 2, 0, -0.05), v3(-W1 / 2, run, -0.05), v3(W1 / 2, run, -0.05), shade(OAK, seed + k), 0.9, [0, 0], [0.75, 0.6]);
    b.beam(m.wood, v3(-W0 / 2, 0, -0.02), v3(W0 / 2, 0, -0.02), 0.08, 0.09, shade(OAK_DARK, seed + k), { bevel: 0 });
  }), n);
  for (let k = 0; k < n; k++) { const p = corner(r0, k, y0 + 0.03, n), q = corner(r1, k, y1 + 0.03, n), N = b.far ? 1 : Math.round(run / 0.32); for (let i = 0; i < N; i++) b.beam(o.mat ?? m.tile, p.clone().lerp(q, i / N), p.clone().lerp(q, (i + 1) / N + 0.012), 0.13, 0.08, shade(o.tones?.[i % o.tones.length] ?? 0xcb6238, seed + i + k * 9, 0.1), { bevel: 0.25, w1: 0.11 }); }
}

// ── Feuer ───────────────────────────────────────────

/** Offenes Feuer als Effekt; `smoke` = Höhe, in der der Rauch entsteht (über dem Dach, wenn eines darüber liegt). */
export function openFire(at: V, r: number, h: number, o: { smoke?: V; light?: number; seed?: number; sparks?: boolean } = {}) {
  return (g: THREE.Group, daylight: DaylightState, anims: Anim[]) => {
    const seed = o.seed ?? 7;
    addCampfireFlames(g, daylight, anims, { x: at.x, y: at.y, z: at.z, radius: r, height: h, dayOpacity: 1, nightOpacity: 1, seed, light: true, lightIntensity: o.light ?? 9, lightRange: 10, lightDecay: 1.6, halo: true, haloScale: 0.9, haloOpacity: 0.34 });
    if (o.sparks !== false) addFireSparks(g, daylight, anims, { x: at.x, y: at.y + h * 0.4, z: at.z, radius: r * 0.6, height: h * 1.35, count: 14, seed, size: 0.36 });
    addSoftSmoke(g, daylight, anims, o.smoke ?? at.clone().add(v3(0, h * 0.75, 0)), { opacity: 0.2, size: 0.7 });
  };
}
