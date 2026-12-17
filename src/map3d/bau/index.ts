// Einstiegspunkt für Gebäude im Code (Phase 6.6 Probe, aktiv über ?bau=1).
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { footprint, levelScale, type Anim } from '../models';
import { mergeStatic } from '../merge';
import { BAU_PROBE_SPECS, type BauBuildingId } from './buildings';
import { BauKit } from './kit';
import { createBauMaterials, loadBauAssets, type BauAssets, type BauMaterialMap } from './materials';

export { loadBauAssets, type BauAssets } from './materials';
export { BAU_PROBE_SPECS, type BauBuildingId } from './buildings';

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
): Promise<BauSystem> {
  const assets = await loadBauAssets(renderer, lowPower);
  const mats = createBauMaterials(assets, daylight);
  const kit = new BauKit(mats);
  return { assets, mats, kit };
}

export function hasBauSlot(slotId: string): boolean {
  return slotId in BAU_PROBE_SPECS;
}

export function bauIdOfSlot(slotId: string): BauBuildingId | undefined {
  return BAU_PROBE_SPECS[slotId]?.id;
}

/**
 * Baut ein Code-Gebäude für den Platz `slotId`:
 * - skaliert exakt auf den Fußabdruck `size * levelScale(level)` (wie KI-Modelle in `ki.ts`)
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
): THREE.Group | null {
  const spec = BAU_PROBE_SPECS[slotId];
  if (!spec) return null;

  const model = spec.build(sys.kit, daylight, anims);
  model.rotation.y = Math.PI;
  const inner = new THREE.Group();
  inner.add(model);

  const targetR = size * levelScale(level);
  const fp = Math.max(0.1, footprint(inner));
  inner.scale.setScalar(targetR / fp);

  const root = new THREE.Group();
  root.add(inner);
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
