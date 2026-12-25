import { describe, expect, it } from 'vitest';
import { BERTHS, NET } from '../src/map3d/bau/fischer-stufen';
import { HULL } from '../src/map3d/bau/kahn';
import * as THREE from 'three';
import { FILL_STAGES, mapSlots, slotSize } from '../src/data/map';
import { BAU_PROBE_SPECS } from '../src/map3d/bau/buildings';
import { DetailModel } from '../src/map3d/bau/detail';
import type { BauKit } from '../src/map3d/bau/kit';
import { holzlagerModel } from '../src/map3d/bau/holzlager';
import { HOLZLAGER_STUFEN } from '../src/map3d/bau/holzlager-stufen';
import { schilflagerModel } from '../src/map3d/bau/schilflager';
import { SCHILFLAGER_STUFEN } from '../src/map3d/bau/schilflager-stufen';
import { steinlagerModel } from '../src/map3d/bau/steinlager';
import { STEINLAGER_STUFEN } from '../src/map3d/bau/steinlager-stufen';
import { kaserneModel } from '../src/map3d/bau/kaserne';
import { KASERNE_STUFEN } from '../src/map3d/bau/kaserne-stufen';
import { schiesshausModel } from '../src/map3d/bau/schiesshaus';
import { SCHIESSHAUS_STUFEN } from '../src/map3d/bau/schiesshaus-stufen';
import { kriegerlagerModel } from '../src/map3d/bau/kriegerlager';
import { KRIEGERLAGER_STUFEN } from '../src/map3d/bau/kriegerlager-stufen';
import { lagerfeuerModel } from '../src/map3d/bau/lagerfeuer';
import { LAGERFEUER_STUFEN } from '../src/map3d/bau/lagerfeuer-stufen';
import { jagdgrundModel } from '../src/map3d/bau/jagdgrund';
import { JAGDGRUND_STUFEN } from '../src/map3d/bau/jagdgrund-stufen';
import { sammelplatzModel } from '../src/map3d/bau/sammelplatz';
import { SAMMELPLATZ_STUFEN } from '../src/map3d/bau/sammelplatz-stufen';
import { schilfsammlerModel } from '../src/map3d/bau/schilfsammler';
import { HOLZFAELLER_STUFEN } from '../src/map3d/bau/holzfaellerplatz-stufen';
import { holzfaellerplatzModel } from '../src/map3d/bau/holzfaellerplatz';
import { STEINSAMMLER_STUFEN } from '../src/map3d/bau/steinsammler-stufen';
import { steinsammlerModel } from '../src/map3d/bau/steinsammler';
import { SCHILFSAMMLER_STUFEN } from '../src/map3d/bau/schilfsammler-stufen';
import { forsthausModel } from '../src/map3d/bau/forsthaus';
import { FORSTHAUS_STUFEN } from '../src/map3d/bau/forsthaus-stufen';
import { feldModel } from '../src/map3d/bau/feld';
import { FELD_STUFEN } from '../src/map3d/bau/feld-stufen';
import { pferchModel } from '../src/map3d/bau/pferch';
import { PFERCH_STUFEN } from '../src/map3d/bau/pferch-stufen';
import { fischerModel } from '../src/map3d/bau/fischer';
import { FISCHER_STUFEN } from '../src/map3d/bau/fischer-stufen';
import { steinbruchModel } from '../src/map3d/bau/steinbruch';
import { STEINBRUCH_STUFEN } from '../src/map3d/bau/steinbruch-stufen';
import { lehmgrubeModel } from '../src/map3d/bau/lehmgrube';
import { LEHMGRUBE_STUFEN } from '../src/map3d/bau/lehmgrube-stufen';
import { steinmetzModel } from '../src/map3d/bau/steinmetz';
import { STEINMETZ_STUFEN } from '../src/map3d/bau/steinmetz-stufen';
import { saegewerkModel } from '../src/map3d/bau/saegewerk';
import { SAEGEWERK_STUFEN } from '../src/map3d/bau/saegewerk-stufen';
import { brunnenModel } from '../src/map3d/bau/brunnen';
import { BRUNNEN_STUFEN } from '../src/map3d/bau/brunnen-stufen';
import { heilerhuetteModel } from '../src/map3d/bau/heilerhuette';
import { HEILER_STUFEN } from '../src/map3d/bau/heilerhuette-stufen';
import { lagerhausModel } from '../src/map3d/bau/lagerhaus';
import { LAGERHAUS_STUFEN } from '../src/map3d/bau/lagerhaus-stufen';
import { ahnenfeuerModel } from '../src/map3d/bau/ahnenfeuer';
import { AHNENFEUER_STUFEN } from '../src/map3d/bau/ahnenfeuer-stufen';
import { rathausModel } from '../src/map3d/bau/rathaus';
import { RATHAUS_STUFEN } from '../src/map3d/bau/rathaus-stufen';
import { loadStages, missingStages, STAGE_AGES } from '../src/map3d/bau/stufen-laden';
import { stageFor, stageModel, type Stages } from '../src/map3d/bau/stufen';
import { vorratsgrubeModel } from '../src/map3d/bau/vorratsgrube';
import { VORRATSGRUBE_STUFEN } from '../src/map3d/bau/vorratsgrube-stufen';
import { brennofenModel } from '../src/map3d/bau/brennofen';
import { BRENNOFEN_STUFEN } from '../src/map3d/bau/brennofen-stufen';
import { koehlereiModel } from '../src/map3d/bau/koehlerei';
import { KOEHLEREI_STUFEN } from '../src/map3d/bau/koehlerei-stufen';
import { steinofenModel } from '../src/map3d/bau/steinofen';
import { STEINOFEN_STUFEN } from '../src/map3d/bau/steinofen-stufen';
import { toepfereiModel } from '../src/map3d/bau/toepferei';
import { TOEPFEREI_STUFEN } from '../src/map3d/bau/toepferei-stufen';
import { spitzenmacherModel } from '../src/map3d/bau/spitzenmacher';
import { SPITZENMACHER_STUFEN } from '../src/map3d/bau/spitzenmacher-stufen';
import { ruestmacherModel } from '../src/map3d/bau/ruestmacher';
import { RUESTMACHER_STUFEN } from '../src/map3d/bau/ruestmacher-stufen';
import { seilereiModel } from '../src/map3d/bau/seilerei';
import { SEILEREI_STUFEN } from '../src/map3d/bau/seilerei-stufen';
import { gerbereiModel } from '../src/map3d/bau/gerberei';
import { GERBEREI_STUFEN } from '../src/map3d/bau/gerberei-stufen';
import { waffenkammerModel } from '../src/map3d/bau/waffenkammer';
import { WAFFENKAMMER_STUFEN } from '../src/map3d/bau/waffenkammer-stufen';
import { werkzeuglagerModel } from '../src/map3d/bau/werkzeuglager';
import { WERKZEUGLAGER_STUFEN } from '../src/map3d/bau/werkzeuglager-stufen';
import { werkplatzModel } from '../src/map3d/bau/werkplatz';
import { WERKPLATZ_STUFEN } from '../src/map3d/bau/werkplatz-stufen';
import { wohnhausModel } from '../src/map3d/bau/wohnhaus';
import { WOHNHAUS_STUFEN } from '../src/map3d/bau/wohnhaus-stufen';
import type { DaylightState } from '../src/map3d/grund';
import { footprint, levelScale } from '../src/map3d/models';

// Die Karte lädt die Stufen erst bei Bedarf nach; hier alle vorweg.
await loadStages(STAGE_AGES);

/** Je Gebäude: Grundmodell, Stufen, Obergrenze der Fern-Fassung; `near` = Obergrenze der Nahfassung (sonst 120000). Neue Gruppen tragen ihre Gebäude hier ein. */
const LINES: Record<string, { first: (kit: BauKit, far?: boolean) => THREE.Group; later: Stages; far: number; near?: number }> = {
  k_fire: { first: lagerfeuerModel, later: LAGERFEUER_STUFEN, far: 6000 },
  k_townhall: { first: rathausModel, later: RATHAUS_STUFEN, far: 9000 },
  k_house1: { first: wohnhausModel, later: WOHNHAUS_STUFEN, far: 9000 },
  k_barracks: { first: kaserneModel, later: KASERNE_STUFEN, far: 9000 },
  k_range: { first: schiesshausModel, later: SCHIESSHAUS_STUFEN, far: 9000 },
  k_camp: { first: kriegerlagerModel, later: KRIEGERLAGER_STUFEN, far: 9000 },
  s_woodstore: { first: holzlagerModel, later: HOLZLAGER_STUFEN, far: 9000 },
  s_stonestore: { first: steinlagerModel, later: STEINLAGER_STUFEN, far: 9000 },
  s_reedstore: { first: schilflagerModel, later: SCHILFLAGER_STUFEN, far: 9000 },
  s_toolstore: { first: werkzeuglagerModel, later: WERKZEUGLAGER_STUFEN, far: 9000 },
  s_armorystore: { first: waffenkammerModel, later: WAFFENKAMMER_STUFEN, far: 9000 },
  s_granary: { first: vorratsgrubeModel, later: VORRATSGRUBE_STUFEN, far: 9000 },
  s_workbench: { first: werkplatzModel, later: WERKPLATZ_STUFEN, far: 7000 },
  // Ab A1.5 wachsen die Höfe auch in der Fläche (das Doppelte und mehr). Ihre Grundmodelle voller Pflanzen haben schon 150000 bis 190000 Dreiecke von nah.
  r_hunt: { first: jagdgrundModel, later: JAGDGRUND_STUFEN, far: 16500, near: 200000 },
  r_bushes: { first: sammelplatzModel, later: SAMMELPLATZ_STUFEN, far: 14000, near: 190000 },
  r_reeds: { first: schilfsammlerModel, later: SCHILFSAMMLER_STUFEN, far: 16500, near: 135000 },
  r_lumber: { first: holzfaellerplatzModel, later: HOLZFAELLER_STUFEN, far: 16500, near: 170000 },
  r_stones: { first: steinsammlerModel, later: STEINSAMMLER_STUFEN, far: 14000, near: 170000 },
  k_ancestor: { first: ahnenfeuerModel, later: AHNENFEUER_STUFEN, far: 9000 },
  k_hospital: { first: heilerhuetteModel, later: HEILER_STUFEN, far: 9800 },
  s_warehouse: { first: lagerhausModel, later: LAGERHAUS_STUFEN, far: 9000 },
  s_well: { first: brunnenModel, later: BRUNNEN_STUFEN, far: 6000 },
  // A2.2 wächst ebenfalls in der Fläche: Baumreihen, Getreide, Heu und Schilf brauchen die Dreiecke.
  r_forest: { first: forsthausModel, later: FORSTHAUS_STUFEN, far: 18000, near: 160000 },
  r_field: { first: feldModel, later: FELD_STUFEN, far: 18000, near: 200000 },
  r_pen: { first: pferchModel, later: PFERCH_STUFEN, far: 16000, near: 150000 },
  r_fish: { first: fischerModel, later: FISCHER_STUFEN, far: 11500, near: 180000 },
  r_quarry: { first: steinbruchModel, later: STEINBRUCH_STUFEN, far: 16000, near: 160000 },
  r_clay: { first: lehmgrubeModel, later: LEHMGRUBE_STUFEN, far: 12000, near: 140000 },
  s_mason: { first: steinmetzModel, later: STEINMETZ_STUFEN, far: 9000, near: 80000 },
  s_sawmill: { first: saegewerkModel, later: SAEGEWERK_STUFEN, far: 9000, near: 90000 },
  // Öfen: Köhlerei und Töpferei bekommen mit der Fläche weitere Öfen, Auslagen und Gefäße
  s_charcoal: { first: koehlereiModel, later: KOEHLEREI_STUFEN, far: 11000 },
  s_brickkiln: { first: brennofenModel, later: BRENNOFEN_STUFEN, far: 9000 },
  s_oven: { first: steinofenModel, later: STEINOFEN_STUFEN, far: 9000 },
  s_pottery: { first: toepfereiModel, later: TOEPFEREI_STUFEN, far: 12000 },
  s_tipmaker: { first: spitzenmacherModel, later: SPITZENMACHER_STUFEN, far: 12000 },
  s_armorer: { first: ruestmacherModel, later: RUESTMACHER_STUFEN, far: 12000 },
  s_ropery: { first: seilereiModel, later: SEILEREI_STUFEN, far: 12000 },
  s_tannery: { first: gerbereiModel, later: GERBEREI_STUFEN, far: 12000 },
};
const kit = () => ({ mats: { iron: new THREE.MeshStandardMaterial(), glassWarm: new THREE.MeshStandardMaterial() } }) as unknown as BauKit;
const triangles = (g: THREE.Object3D) => { let n = 0; g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) n += m.geometry.getAttribute('position').count / 3; }); return n; };
const box = (g: THREE.Object3D) => new THREE.Box3().setFromObject(g);

describe('Ausbaustufen', () => {
  it('Ein Ausbau schrumpft nie: neue Stufen fangen fast in voller Größe an und wachsen mit dem Level', () => {
    expect(levelScale(1)).toBeCloseTo(0.8);
    for (const tier of [2, 3, 6]) { expect(levelScale(1, tier)).toBeGreaterThanOrEqual(0.95); for (let l = 2; l <= 5; l++) expect(levelScale(l, tier)).toBeGreaterThan(levelScale(l - 1, tier)); expect(levelScale(5, tier)).toBeCloseTo(1); }
  });

  it('Fehlt eine Stufe noch, bleibt die letzte fertige stehen', () => {
    const later = { 2: LAGERFEUER_STUFEN[2], 4: LAGERFEUER_STUFEN[4] };
    expect([1, 2, 3, 4, 9].map((n) => stageFor(later, n)?.key)).toEqual([undefined, 'lagerfeuer-2', 'lagerfeuer-2', 'lagerfeuer-4', 'lagerfeuer-4']);
  });

  it('Nachladen: Alle Stufen stehen danach in der Gebäudetabelle, jede genau einmal eingetragen', async () => {
    const build = BAU_PROBE_SPECS.k_fire.build;
    await loadStages(STAGE_AGES);
    expect(BAU_PROBE_SPECS.k_fire.build).toBe(build);
    expect(missingStages([{ def: { id: 'k_fire' }, status: 'built', tier: 3 }], 3)).toEqual([]);
    for (const [id, l] of Object.entries(LINES)) expect(Object.keys(BAU_PROBE_SPECS[id].workTier ?? {}), id).toEqual(Object.keys(l.later));
  });

  it('Das Wohnhaus hat keine Ausbaustufen und wechselt sein Aussehen mit der Epoche', () => {
    const spec = BAU_PROBE_SPECS.k_house1, day = { nightGlow: 0 } as DaylightState;
    expect(spec.tierBy).toBe('age');
    const keys = [1, 2, 3, 4, 5, 6, 7].map((age) => { const seen: string[] = []; spec.build(kit(), day, [], 1, age).traverse((o) => { if (o instanceof DetailModel) seen.push(o.key); }); return seen[0]; });
    expect(keys).toEqual(['wohnhaus-1', 'wohnhaus-2', 'wohnhaus-3', 'wohnhaus-4', 'wohnhaus-5', 'wohnhaus-6', 'wohnhaus-6']);
  });

  it('Keine Stufe teilt sich den Namen mit einer anderen, sonst bliebe das alte Modell stehen', () => {
    const owner = new Map<string, string>(), k = kit(), day = { nightGlow: 0 } as DaylightState;
    for (const [id, line] of Object.entries(LINES)) for (const n of [1, ...Object.keys(line.later).map(Number)]) {
      const mine = new Set<string>();
      BAU_PROBE_SPECS[id].build(k, day, [], n, n).traverse((o) => { if (o instanceof DetailModel) mine.add(o.key); });
      for (const key of mine) { expect(owner.get(key), `${key}: ${id} Stufe ${n}`).toBeUndefined(); owner.set(key, `${id} Stufe ${n}`); }
    }
  }, 120000);

  const stores = Object.entries(LINES).flatMap(([id, l]) => Object.entries(l.later).filter(([, s]) => s.stock).map(([n, s]) => [`${id} Stufe ${n}`, s] as const));
  it.each(stores)('%s: Die Ware wächst mit dem Füllstand, das Haus bleibt gleich groß', (_name, spec) => {
    const k = kit(), size = footprint(stageModel(k, spec, true));
    for (const far of [true, false]) {
      const n = FILL_STAGES.map((f) => { const g = stageModel(k, spec, far, f); expect(footprint(g)).toBeCloseTo(far ? size : footprint(stageModel(k, spec)), 1); return triangles(g); });
      for (let i = 1; i < n.length; i++) expect(n[i]).toBeGreaterThan(n[i - 1]);
    }
  });

  const all = Object.entries(LINES).flatMap(([id, l]) => Object.entries(l.later).map(([n, s]) => [`${id} Stufe ${n}`, id, l, Number(n), s] as const));
  it.each(all)('%s: passt auf den Platz, von weitem leicht und gleich groß', (_name, id, line, n, spec) => {
    const k = kit(), size = slotSize(mapSlots.find((q) => q.id === id)!, n) + (BAU_PROBE_SPECS[id].waterReach ?? 0), near = stageModel(k, spec), far = stageModel(k, spec, true), a = box(near), b = box(far);
    expect(BAU_PROBE_SPECS[id].workTier?.[n]).toBe(spec.work);
    expect(spec.key.endsWith(`-${n}`)).toBe(true);
    expect(triangles(far)).toBeLessThan(line.far);
    expect(triangles(near)).toBeGreaterThan(triangles(far) * 2);
    expect(triangles(near)).toBeLessThan(line.near ?? 120000);
    // Am Ufer ragt Schilf über den Rand; von weitem sind seine Halme gröber, deshalb zählt dort eine Blattlänge mehr
    for (const key of ['x', 'y', 'z'] as const) { const d = BAU_PROBE_SPECS[id].waterReach && key !== 'y' ? 1 : 0.15; expect(Math.abs(a.min[key] - b.min[key])).toBeLessThan(d); expect(Math.abs(a.max[key] - b.max[key])).toBeLessThan(d); }
    for (const x of [a.min.x, a.max.x, a.min.z, a.max.z]) expect(Math.abs(x)).toBeLessThanOrEqual(size);
    for (const g of [near, far]) g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) for (const key of ['position', 'normal']) expect(m.geometry.getAttribute(key).array.every(Number.isFinite)).toBe(true); });
    // Bewegte Teile gibt es in beiden Fassungen, sie bewegen sich und bleiben endlich
    for (const p of spec.moving ?? []) {
      for (const g of [near, far]) expect(g.getObjectByName(p.name), p.name).toBeDefined();
      const o = new THREE.Object3D(), seen = new Set<string>();
      for (let t = 0; t < 70; t += 0.37) { p.move(o, t); const v = [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z, o.scale.y, ...(o.matrixAutoUpdate ? [] : o.matrix.elements)]; expect(v.every(Number.isFinite)).toBe(true); seen.add(v.map((q) => q.toFixed(3)).join()); }
      expect(seen.size, p.name).toBeGreaterThan(10);
    }
  });

  it.each(Object.entries(LINES))('%s: Jede Stufe ist höher als die davor', (_id, line) => {
    const k = kit(), tops = [box(line.first(k, true)).max.y, ...Object.values(line.later).map((s) => box(stageModel(k, s, true)).max.y)];
    for (let i = 1; i < tops.length; i++) expect(tops[i], tops.map((q) => q.toFixed(1)).join(' ')).toBeGreaterThan(tops[i - 1]);
  });
});

describe('Fischer: Boote am Kai', () => {
  const half = (T: number, turn: number) => { const [L, W] = HULL(T + 1), s = Math.abs(Math.sin(turn)), c = Math.abs(Math.cos(turn)); return { x: (L + 0.15) * s + W * c, z: (L + 0.15) * c + W * s }; };
  for (const T of [2, 3, 4, 5]) it(`Stufe ${T}: der Überlauf fällt in den Fluss, die Boote liegen frei`, () => {
    const boats = BERTHS(T).map(([x, z, turn]) => ({ x, z, h: half(T, turn) }));
    // Strahl: 0,2 m breit zu jeder Seite, trifft das Wasser 0,64 m vor dem Kai
    for (const b of boats) expect(Math.abs(NET(T).basin.x - b.x) > b.h.x + 0.2 || Math.abs(-0.64 - b.z) > b.h.z + 0.2).toBe(true);
    boats.forEach((a, i) => boats.slice(i + 1).forEach((b) => expect(Math.abs(a.x - b.x) > a.h.x + b.h.x || Math.abs(a.z - b.z) > a.h.z + b.h.z).toBe(true)));
  });
});

describe('Fahnenmasten stehen frei', () => {
  const STAGES: Record<string, Stages> = { STEINBRUCH_STUFEN, LEHMGRUBE_STUFEN, STEINMETZ_STUFEN, SAEGEWERK_STUFEN, KOEHLEREI_STUFEN, BRENNOFEN_STUFEN, STEINOFEN_STUFEN, TOEPFEREI_STUFEN, SPITZENMACHER_STUFEN, RUESTMACHER_STUFEN, SEILEREI_STUFEN, GERBEREI_STUFEN, HOLZFAELLER_STUFEN, STEINSAMMLER_STUFEN };
  const HEIGHTS = [0.15, 0.25, 0.5, 0.8, 1.1, 1.4, 1.7, 2, 2.5, 3];
  it.each(Object.entries(STAGES).flatMap(([id, s]) => Object.keys(s).map(Number).map((T) => [id, T, s[T]!] as const)))('%s, Stufe %i: kein Mast steckt in Pfeiler, Mauer oder Ware', (_id, _T, spec) => {
    const g = stageModel(kit(), spec, true), v = [0, 1, 2].map(() => new THREE.Vector3()), tri = new THREE.Triangle(), q = new THREE.Vector3(), c = new THREE.Vector3(), hits = new Map<number, number>(); g.updateMatrixWorld(true);
    g.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh || m.name.startsWith('wimpel') || m.geometry.index) return; const p = m.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i += 3) {
        v.forEach((a, k) => a.fromBufferAttribute(p, i + k).applyMatrix4(m.matrixWorld));
        spec.flags!.forEach((f, j) => {
          const d = v.map((a) => Math.hypot(a.x - f.at.x, a.z - f.at.z)); if (Math.max(...d) < 0.31 || Math.min(...d) > 4) return; tri.set(v[0], v[1], v[2]);
          if (HEIGHTS.some((y) => { if (y > f.top) return false; tri.closestPointToPoint(q.set(f.at.x, f.at.y + y, f.at.z), c); return Math.hypot(c.x - q.x, c.z - q.z) < (y < 0.3 ? 0.2 : 0.09) && Math.abs(c.y - q.y) < 0.12; })) hits.set(j, (hits.get(j) ?? 0) + 1);
        });
      }
    });
    expect([...hits]).toEqual([]);
  });
});
