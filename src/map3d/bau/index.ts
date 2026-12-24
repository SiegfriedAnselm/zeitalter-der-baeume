// Einstiegspunkt für Gebäude im Code (Phase 6.6 Probe, aktiv über ?bau=1).
import * as THREE from 'three';
import type { FillStage, MapModel } from '../../data/map';
import type { DaylightState } from '../grund';
import { buildFillGoods, FILL_EXTENT, footprint, levelScale, type Anim } from '../models';
import { mergeStatic } from '../merge';
import { BAU_PROBE_SPECS, type BauBuildingId } from './buildings';
import { BauKit } from './kit';
import { createBauMaterials, loadBauAssets, type BauAssets, type BauMaterialMap } from './materials';

export { loadBauAssets, type BauAssets } from './materials';
export { BAU_PROBE_SPECS, EARTH_YARDS, MEADOWS, type BauBuildingId, type BauPlazaContext } from './buildings';

export interface BauSystem {
  assets: BauAssets;
  mats: BauMaterialMap;
  kit: BauKit;
}

/** Lädt die Baukasten-Texturen und erzeugt den gemeinsamen Material-Satz (einmalig bei ?bau=1). */
export async function initBauSystem(
  renderer: THREE.WebGLRenderer,
  daylight: DaylightState,
  lowPower: boolean,
  age?: number,
): Promise<BauSystem> {
  const assets = await loadBauAssets(renderer, lowPower, age);
  const mats = createBauMaterials(assets, daylight);
  const kit = new BauKit(mats, lowPower);
  return { assets, mats, kit };
}

export function hasBauSlot(slotId: string): boolean {
  return slotId in BAU_PROBE_SPECS;
}

export function bauIdOfSlot(slotId: string): BauBuildingId | undefined {
  return BAU_PROBE_SPECS[slotId]?.id;
}

/** Maximaler euklidischer Abstand (X/Z) aller Eckpunkte eines Objekts vom Ursprung. */
function radialExtent(obj: THREE.Object3D): number {
  obj.updateMatrixWorld(true);
  let maxR2 = 0;
  const v = new THREE.Vector3();
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry) return;
    const pos = m.geometry.getAttribute('position');
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      const r2 = v.x * v.x + v.z * v.z;
      if (r2 > maxR2) maxR2 = r2;
    }
  });
  return Math.sqrt(maxR2);
}

/**
 * Baut ein Code-Gebäude für den Platz `slotId`:
 * - skaliert das eigentliche Gebäude exakt auf den Fußabdruck `size * levelScale(level)` (wie KI-Modelle in `ki.ts`)
 * - baut einen optionalen eigenständigen Vorplatz (`spec.buildPlaza`) getrennt im freien Ring (`size + free`),
 *   ohne dass der Platz das Gebäude verkleinert oder jemals über `size + free` hinausragt
 * - dreht Vorderseite (+Z) zur Stadtmitte (`Math.PI`, passend zu `face()` in `main.ts`)
 * - fasst statische Teile je Material über `mergeStatic` zusammen (minimalste Zeichenaufrufe).
 */
export function buildBauSlot(
  sys: BauSystem,
  slotId: string,
  size: number,
  level: number,
  daylight: DaylightState,
  anims: Anim[],
  free = 0,
  tier = 1,
  age?: number,
  fill?: FillStage,
  fillKind?: MapModel,
): THREE.Group | null {
  const spec = BAU_PROBE_SPECS[slotId];
  if (!spec) return null;

  const model = spec.build(sys.kit, daylight, anims, tier, age, fill);
  if (spec.flipFront !== false) model.rotation.y = Math.PI;
  const inner = new THREE.Group();
  inner.add(model);

  const goods = !spec.ownStock && fill !== undefined && fillKind && FILL_EXTENT[fillKind] ? buildFillGoods(fillKind, fill) : null;
  // Lager mit eigener Ware sind klein gebaut: ganz auf den Platz gezogen wären Balken und Fackeln gröber als bei den Nachbarn.
  // Die Ausbaustufen haben mehr Grundfläche und füllen den Platz ganz, sonst wären sie auf der Karte kaum höher als das erste Lager.
  const share = goods ? 0.72 : spec.ownStock && tier < 2 ? 0.86 : 1;

  let targetR = size * levelScale(level, tier);
  let buildingScale = 1;
  if (spec.fixedScale) {
    // Direkt in Weltmetern gebaut: nur sicherheitskappen, falls etwas über `size` hinausragt
    const ext = radialExtent(inner);
    const limit = size + (spec.waterReach ?? 0) - 0.05;
    if (ext > limit) {
      buildingScale = limit / ext;
      inner.scale.setScalar(buildingScale);
    }
    targetR = Math.min(size, ext * buildingScale);
  } else {
    const fp = Math.max(0.1, footprint(inner));
    buildingScale = (targetR * share) / fp;
    inner.scale.setScalar(buildingScale);
  }

  const root = new THREE.Group();
  root.add(inner);

  if (goods) {
    inner.position.z = targetR * 0.25;
    goods.scale.setScalar(targetR / FILL_EXTENT[fillKind!]!);
    root.add(goods);
  }

  if (spec.buildPlaza) {
    const maxRadius = size + Math.max(0, free);
    const plaza = spec.buildPlaza(
      sys.kit,
      { size, free: Math.max(0, free), buildingRadius: targetR, buildingScale, maxRadius },
      daylight,
      anims,
    );
    plaza.rotation.y = Math.PI;
    const plazaWrap = new THREE.Group();
    plazaWrap.add(plaza);
    const ext = radialExtent(plazaWrap);
    if (ext > maxRadius - 0.05) {
      plazaWrap.scale.setScalar((maxRadius - 0.05) / ext);
    }
    root.add(plazaWrap);
  }

  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = !sys.assets.lowPower && m.castShadow !== false;
      m.receiveShadow = true;
    }
  });
  mergeStatic(root);
  return root;
}
