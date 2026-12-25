import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { mapSlots, slotSize } from '../src/data/map';
import { baeckereiModel } from '../src/map3d/bau/baeckerei';
import { BAU_PROBE_SPECS } from '../src/map3d/bau/buildings';
import { loadStages, STAGE_AGES } from '../src/map3d/bau/stufen-laden';
import type { BauKit } from '../src/map3d/bau/kit';
import { raeuchereiModel } from '../src/map3d/bau/raeucherei';
import { siedereiModel } from '../src/map3d/bau/siederei';
import { marmorlagerModel } from '../src/map3d/bau/marmorlager';
import { salpetersiedereiModel } from '../src/map3d/bau/salpetersiederei';
import { pulvermuehleModel } from '../src/map3d/bau/pulvermuehle';
import { pulvermagazinModel } from '../src/map3d/bau/pulvermagazin';
import { kanonengiessereiModel } from '../src/map3d/bau/kanonengiesserei';
import { buechsenmachereiModel } from '../src/map3d/bau/buechsenmacherei';
import { steinschleifereiModel } from '../src/map3d/bau/steinschleiferei';
import { wagnereiModel } from '../src/map3d/bau/wagnerei';
import { wegebauModel } from '../src/map3d/bau/wegebau';
import { burgModel } from '../src/map3d/bau/burg';
import { domModel } from '../src/map3d/bau/dom';
import { domplatzModel } from '../src/map3d/bau/domplatz';
import { palazzoModel } from '../src/map3d/bau/palazzo';
import { kathedraleModel } from '../src/map3d/bau/kathedrale';
import { kathedralplatzModel } from '../src/map3d/bau/kathedralplatz';
import { gestuetModel } from '../src/map3d/bau/gestuet';
import { haferfeldModel } from '../src/map3d/bau/haferfeld';
import { schaefereiModel } from '../src/map3d/bau/schaeferei';
import { stahlschmiedeModel } from '../src/map3d/bau/stahlschmiede';
import { hammerwerkModel } from '../src/map3d/bau/hammerwerk';
import { bognerModel } from '../src/map3d/bau/bogner';
import { leimsiedereiModel } from '../src/map3d/bau/leimsiederei';
import { pechsiedereiModel } from '../src/map3d/bau/pechsiederei';
import { zimmereiModel } from '../src/map3d/bau/zimmerei';
import { plattnereiModel } from '../src/map3d/bau/plattnerei';
import { stahllagerModel } from '../src/map3d/bau/stahllager';
import { glockengiessereiModel } from '../src/map3d/bau/glockengiesserei';
import { sandgrubeModel } from '../src/map3d/bau/sandgrube';
import { kalkofenModel } from '../src/map3d/bau/kalkofen';
import { faerbereiModel } from '../src/map3d/bau/faerberei';
import { faerbergartenModel } from '../src/map3d/bau/faerbergarten';
import { moertelmischerModel } from '../src/map3d/bau/moertelmischer';
import { walkmuehleModel } from '../src/map3d/bau/walkmuehle';
import { druckereiModel } from '../src/map3d/bau/druckerei';
import { papiermuehleModel } from '../src/map3d/bau/papiermuehle';
import { tintenkuecheModel } from '../src/map3d/bau/tintenkueche';
import { glashuetteModel } from '../src/map3d/bau/glashuette';
import { schleifereiModel } from '../src/map3d/bau/schleiferei';
import { hochofenModel } from '../src/map3d/bau/hochofen';
import { kohlemineModel } from '../src/map3d/bau/kohlemine';
import { pumpwerkModel } from '../src/map3d/bau/pumpwerk';
import { schwefelgrubeModel } from '../src/map3d/bau/schwefelgrube';
import { pyramideModel } from '../src/map3d/bau/pyramide';
import { HOLZLAGER_STUFEN } from '../src/map3d/bau/holzlager-stufen';
import { SCHILFLAGER_STUFEN } from '../src/map3d/bau/schilflager-stufen';
import { STEINLAGER_STUFEN } from '../src/map3d/bau/steinlager-stufen';
import { KASERNE_STUFEN } from '../src/map3d/bau/kaserne-stufen';
import { KRIEGERLAGER_STUFEN } from '../src/map3d/bau/kriegerlager-stufen';
import { BRENNOFEN_STUFEN } from '../src/map3d/bau/brennofen-stufen';
import { KOEHLEREI_STUFEN } from '../src/map3d/bau/koehlerei-stufen';
import { STEINOFEN_STUFEN } from '../src/map3d/bau/steinofen-stufen';
import { TOEPFEREI_STUFEN } from '../src/map3d/bau/toepferei-stufen';
import { SPITZENMACHER_STUFEN } from '../src/map3d/bau/spitzenmacher-stufen';
import { RUESTMACHER_STUFEN } from '../src/map3d/bau/ruestmacher-stufen';
import { SEILEREI_STUFEN } from '../src/map3d/bau/seilerei-stufen';
import { GERBEREI_STUFEN } from '../src/map3d/bau/gerberei-stufen';
import { AHNENFEUER_STUFEN } from '../src/map3d/bau/ahnenfeuer-stufen';
import { BRUNNEN_STUFEN } from '../src/map3d/bau/brunnen-stufen';
import { FORSTHAUS_STUFEN } from '../src/map3d/bau/forsthaus-stufen';
import { FELD_STUFEN } from '../src/map3d/bau/feld-stufen';
import { PFERCH_STUFEN } from '../src/map3d/bau/pferch-stufen';
import { FISCHER_STUFEN } from '../src/map3d/bau/fischer-stufen';
import { STEINBRUCH_STUFEN } from '../src/map3d/bau/steinbruch-stufen';
import { LEHMGRUBE_STUFEN } from '../src/map3d/bau/lehmgrube-stufen';
import { STEINMETZ_STUFEN } from '../src/map3d/bau/steinmetz-stufen';
import { SAEGEWERK_STUFEN } from '../src/map3d/bau/saegewerk-stufen';
import { HEILER_STUFEN } from '../src/map3d/bau/heilerhuette-stufen';
import { LAGERHAUS_STUFEN } from '../src/map3d/bau/lagerhaus-stufen';
import { LAGERFEUER_STUFEN } from '../src/map3d/bau/lagerfeuer-stufen';
import { SCHIESSHAUS_STUFEN } from '../src/map3d/bau/schiesshaus-stufen';
import { RATHAUS_STUFEN } from '../src/map3d/bau/rathaus-stufen';
import { stageModel, type Stages } from '../src/map3d/bau/stufen';
import { VORRATSGRUBE_STUFEN } from '../src/map3d/bau/vorratsgrube-stufen';
import { WAFFENKAMMER_STUFEN } from '../src/map3d/bau/waffenkammer-stufen';
import { WERKZEUGLAGER_STUFEN } from '../src/map3d/bau/werkzeuglager-stufen';
import { JAGDGRUND_STUFEN } from '../src/map3d/bau/jagdgrund-stufen';
import { SAMMELPLATZ_STUFEN } from '../src/map3d/bau/sammelplatz-stufen';
import { HOLZFAELLER_STUFEN } from '../src/map3d/bau/holzfaellerplatz-stufen';
import { STEINSAMMLER_STUFEN } from '../src/map3d/bau/steinsammler-stufen';
import { SCHILFSAMMLER_STUFEN } from '../src/map3d/bau/schilfsammler-stufen';
import { WERKPLATZ_STUFEN } from '../src/map3d/bau/werkplatz-stufen';
import { WOHNHAUS_STUFEN } from '../src/map3d/bau/wohnhaus-stufen';

// Die Karte lädt die Stufen erst bei Bedarf nach; hier alle vorweg.
await loadStages(STAGE_AGES);

/** Nahfassung je Gebäude mit vorgemerkten Arbeitsplätzen. */
const MODELS: Record<string, (kit: BauKit) => THREE.Object3D> = { s_saltpeter: salpetersiedereiModel, s_powdermill: pulvermuehleModel, s_magazine: pulvermagazinModel, s_cannonfoundry: kanonengiessereiModel, s_gunsmith: buechsenmachereiModel, s_papermill: papiermuehleModel, s_printer: druckereiModel, s_ink: tintenkuecheModel, s_glass: glashuetteModel, s_lens: schleifereiModel, s_pumpworks: pumpwerkModel, r_coal: kohlemineModel, r_sulfur: schwefelgrubeModel, s_blastfurnace: hochofenModel, s_bakery: baeckereiModel, s_smokehouse: raeuchereiModel, s_potash: siedereiModel, s_marblestore: marmorlagerModel, s_polisher: steinschleifereiModel, s_cartwright: wagnereiModel, s_roads: wegebauModel, r_pyramid: pyramideModel, r_stud: gestuetModel, r_sheep: schaefereiModel, r_oats: haferfeldModel, s_steelworks: stahlschmiedeModel, s_hammer: hammerwerkModel, s_plater: plattnereiModel, s_steelstore: stahllagerModel, s_bellfoundry: glockengiessereiModel, r_sand: sandgrubeModel, s_limekiln: kalkofenModel, s_mortar: moertelmischerModel, s_longbow: bognerModel, s_glue: leimsiedereiModel, s_pitch: pechsiedereiModel, s_carpentry: zimmereiModel, r_cathedral: (k) => new THREE.Group().add(kathedraleModel(k), kathedralplatzModel(k)), s_fulling: walkmuehleModel, s_dyeworks: faerbereiModel, r_dyegarden: faerbergartenModel, r_dome: (k) => new THREE.Group().add(domModel(k), domplatzModel(k)) };
const stages = (id: string, later: Stages) => Object.fromEntries(Object.entries(later).map(([n, s]) => [`${id} Stufe ${n}`, (k: BauKit) => stageModel(k, s)]));
/** Je Stufe ein eigenes Modell: Hauptgebäude und Ausbaustufen. */
const TIERS: Record<string, (kit: BauKit) => THREE.Object3D> = { 'k_hall Stufe 5': burgModel, 'k_hall Stufe 6': palazzoModel, ...stages('k_fire', LAGERFEUER_STUFEN), ...stages('k_ancestor', AHNENFEUER_STUFEN), ...stages('s_tipmaker', SPITZENMACHER_STUFEN), ...stages('s_armorer', RUESTMACHER_STUFEN), ...stages('s_ropery', SEILEREI_STUFEN), ...stages('s_tannery', GERBEREI_STUFEN), ...stages('s_charcoal', KOEHLEREI_STUFEN), ...stages('s_brickkiln', BRENNOFEN_STUFEN), ...stages('s_oven', STEINOFEN_STUFEN), ...stages('s_pottery', TOEPFEREI_STUFEN), ...stages('r_forest', FORSTHAUS_STUFEN), ...stages('r_field', FELD_STUFEN), ...stages('r_pen', PFERCH_STUFEN), ...stages('r_fish', FISCHER_STUFEN), ...stages('r_quarry', STEINBRUCH_STUFEN), ...stages('r_clay', LEHMGRUBE_STUFEN), ...stages('s_mason', STEINMETZ_STUFEN), ...stages('s_sawmill', SAEGEWERK_STUFEN), ...stages('k_hospital', HEILER_STUFEN), ...stages('s_warehouse', LAGERHAUS_STUFEN), ...stages('s_well', BRUNNEN_STUFEN), ...stages('r_hunt', JAGDGRUND_STUFEN), ...stages('r_bushes', SAMMELPLATZ_STUFEN), ...stages('r_reeds', SCHILFSAMMLER_STUFEN), ...stages('r_lumber', HOLZFAELLER_STUFEN), ...stages('r_stones', STEINSAMMLER_STUFEN), ...stages('k_townhall', RATHAUS_STUFEN), ...stages('k_house1', WOHNHAUS_STUFEN), ...stages('k_barracks', KASERNE_STUFEN), ...stages('k_range', SCHIESSHAUS_STUFEN), ...stages('k_camp', KRIEGERLAGER_STUFEN), ...stages('s_woodstore', HOLZLAGER_STUFEN), ...stages('s_stonestore', STEINLAGER_STUFEN), ...stages('s_reedstore', SCHILFLAGER_STUFEN), ...stages('s_toolstore', WERKZEUGLAGER_STUFEN), ...stages('s_armorystore', WAFFENKAMMER_STUFEN), ...stages('s_granary', VORRATSGRUBE_STUFEN), ...stages('s_workbench', WERKPLATZ_STUFEN) };
const LOW = 0.25, HIGH = 1.7, HALF = 0.3;
type P = [number, number];

const kit = () => ({ mats: { iron: new THREE.MeshStandardMaterial(), glassWarm: new THREE.MeshStandardMaterial() } }) as unknown as BauKit;

/** Abstand eines Punkts von einer Strecke (XZ). */
function toSegment([x, z]: P, [ax, az]: P, [bx, bz]: P): number {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, k = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
  return Math.hypot(x - ax - dx * k, z - az - dz * k);
}
const side = (a: P, b: P, c: P) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function segments(a: P, b: P, c: P, d: P): number {
  if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return 0;
  return Math.min(toSegment(a, c, d), toSegment(b, c, d), toSegment(c, a, b), toSegment(d, a, b));
}
/** Teil des Dreiecks zwischen zwei Höhen, von oben gesehen. */
function slice(tri: THREE.Vector3[], low: number, high: number): P[] {
  let poly = tri;
  for (const [sign, y] of [[1, low], [-1, high]] as const) {
    const out: THREE.Vector3[] = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], dp = sign * (p.y - y), dq = sign * (q.y - y);
      if (dp >= 0) out.push(p);
      if (dp * dq < 0) out.push(p.clone().lerp(q, dp / (dp - dq)));
    });
    poly = out;
  }
  return poly.map((p): P => [p.x, p.z]);
}
/** Abstand einer Strecke von einem Vieleck. */
function toPolygon(a: P, b: P, poly: P[]): number {
  const s = poly.map((p, i) => side(p, poly[(i + 1) % poly.length], a));
  if (poly.length > 2 && s.some((v) => Math.abs(v) > 1e-9) && (s.every((v) => v >= 0) || s.every((v) => v <= 0))) return 0;
  return Math.min(...poly.map((p, i) => segments(a, b, p, poly[(i + 1) % poly.length])));
}
/** Kleinster Abstand der Strecke zu allem, was zwischen Knie und Kopf im Weg steht, und wo. */
function clearance(tris: THREE.Vector3[][], a: P, b: P, y: number): { d: number; at: P } {
  let best = { d: Infinity, at: [0, 0] as P };
  for (const t of tris) {
    const xs = t.map((p) => p.x), zs = t.map((p) => p.z), m = 0.5;
    if (Math.min(...xs) > Math.max(a[0], b[0]) + m || Math.max(...xs) < Math.min(a[0], b[0]) - m || Math.min(...zs) > Math.max(a[1], b[1]) + m || Math.max(...zs) < Math.min(a[1], b[1]) - m) continue;
    const poly = slice(t, y + LOW, y + HIGH);
    if (!poly.length) continue;
    const d = toPolygon(a, b, poly);
    if (d < best.d) best = { d, at: poly[0] };
  }
  return best;
}
function trianglesOf(g: THREE.Object3D): THREE.Vector3[][] {
  const out: THREE.Vector3[][] = [];
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const pos = m.geometry.getAttribute('position'), index = m.geometry.index, n = index ? index.count : pos.count;
    const at = (i: number) => new THREE.Vector3().fromBufferAttribute(pos, index ? index.getX(i) : i).applyMatrix4(m.matrixWorld);
    for (let i = 0; i < n; i += 3) out.push([at(i), at(i + 1), at(i + 2)]);
  });
  return out;
}

describe('Vorgemerkte Arbeitsplätze (für die Menschen aus Phase 6.9)', () => {
  const specs = Object.values(BAU_PROBE_SPECS).filter((s) => s.work);

  it('Jedes Gebäude mit Arbeitsplätzen wird hier geprüft', () => {
    expect(specs.map((s) => s.slotId).sort()).toEqual(Object.keys(MODELS).sort());
  });

  const tiers = Object.values(BAU_PROBE_SPECS).flatMap((s) => Object.entries(s.workTier ?? {}).map(([tier, work]) => ({ name: `${s.slotId} Stufe ${tier}`, tier: Number(tier), slotId: s.slotId, work })));
  it('Jede Stufe mit Arbeitsplätzen wird hier geprüft', () => {
    expect(tiers.map((s) => s.name).sort()).toEqual(Object.keys(TIERS).sort());
  });

  const all = [...specs.map((s) => ({ name: s.slotId as string, slotId: s.slotId, work: s.work!, tier: 1, model: MODELS[s.slotId] })), ...tiers.map((s) => ({ ...s, model: TIERS[s.name] }))];
  it.each(all.map((s) => [s.name, s] as const))('%s: Platz und Weg sind frei und beginnen am Hofrand', (_name, { slotId, work, tier, model }) => {
    const size = slotSize(mapSlots.find((q) => q.id === slotId)!, tier), tris = trianglesOf(model(kit()));
    expect(work.length).toBeGreaterThanOrEqual(1);
    expect(work.length).toBeLessThanOrEqual(3);
    for (const w of work) {
      expect(w.job.length).toBeGreaterThan(5);
      expect(Number.isFinite(w.face)).toBe(true);
      expect(Math.hypot(...w.at)).toBeLessThan(size);
      // Der Weg kommt von außen und endet am Platz
      expect(Math.hypot(...w.path[0])).toBeGreaterThan(size * 0.75);
      expect(w.path[w.path.length - 1]).toEqual(w.at);
      const spot = clearance(tris, w.at, w.at, w.y ?? 0);
      expect(spot.d, `${w.job}: am Platz steht etwas bei ${spot.at}`).toBeGreaterThanOrEqual(HALF);
      for (let i = 1; i < w.path.length; i++) {
        const way = clearance(tris, w.path[i - 1], w.path[i], w.y ?? 0);
        expect(way.d, `${w.job}: im Weg steht etwas bei ${way.at}`).toBeGreaterThanOrEqual(HALF);
      }
    }
  });
});
