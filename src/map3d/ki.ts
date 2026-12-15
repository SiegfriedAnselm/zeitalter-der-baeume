// KI-Modelle (Runde 3, Phase 6.6): fertige .glb-Modelle aus der lokalen KI-Kette (scripts/ki-modelle/) auf ihre Plätze.
// Die Liste `public/models/ki/modelle.json` schreibt `uebernehmen.ts`; fehlt sie oder ein Modell, bleibt das
// Modell aus Grundformen (models.ts) stehen. Geladen wird nur, was auf der Karte gerade gebaut steht.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { FillStage, MapModel } from '../data/map';
import { buildFillGoods, FILL_EXTENT, footprint, levelScale } from './models';

export interface KiModelEntry {
  /** Zusätzliche Drehung in Grad (im Uhrzeigersinn von oben). 0 = Vorderseite des Modells (glTF +Z) schaut zur Stadtmitte. */
  drehung?: number;
  /** Größe gegenüber dem Platz (1 = füllt den Fußabdruck), falls ein Modell zu wuchtig oder zu klein wirkt. */
  groesse?: number;
}

export interface KiManifest {
  /** Schlüssel = Dateiname ohne .glb (Modell-ID aus gebaeude.json, Stufen-Varianten mit `_s2`/`_s3`). */
  modelle: Record<string, KiModelEntry>;
}

export const KI_BASE = './models/ki/';

/** Welche Datei für Modell `id` in Stufe `tier`? Erst die Stufen-Variante (`_s3`, `_s2` …), dann das Grundmodell. */
export function kiVariant(manifest: KiManifest, id: string, tier: number): string | undefined {
  for (let t = Math.min(3, tier); t >= 1; t--) if (manifest.modelle[`${id}_s${t}`]) return `${id}_s${t}`;
  return manifest.modelle[id] ? id : undefined;
}

/** Quantisierte Attribute (Meshopt) in Float32 umwandeln, damit die Karte die Modelle zusammenfassen kann (merge.ts). */
function dequantize(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    for (const name of Object.keys(m.geometry.attributes)) {
      const a = m.geometry.getAttribute(name) as THREE.BufferAttribute;
      if (a.array instanceof Float32Array && !a.normalized) continue;
      const out = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
      m.geometry.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
    }
    m.castShadow = true;
    m.receiveShadow = true;
  });
}

export class KiModels {
  private loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private loading = new Map<string, Promise<void>>();
  private scenes = new Map<string, THREE.Object3D>();

  constructor(readonly manifest: KiManifest, private base = KI_BASE) {}

  /** Liste laden; ohne Liste (noch keine Modelle übernommen) eine leere. */
  static async open(base = KI_BASE): Promise<KiModels> {
    try {
      const res = await fetch(`${base}modelle.json`, { cache: 'no-cache' });
      const json = res.ok ? ((await res.json()) as KiManifest) : null;
      return new KiModels(json?.modelle ? json : { modelle: {} }, base);
    } catch {
      return new KiModels({ modelle: {} }, base);
    }
  }

  get count(): number { return Object.keys(this.manifest.modelle).length; }

  variant(id: string, tier: number): string | undefined { return kiVariant(this.manifest, id, tier); }

  /** Lädt die Modelle (einmal je Datei); defekte Dateien werden übersprungen, dort bleibt das Grundformen-Modell. */
  preload(keys: Iterable<string>): Promise<void> {
    const jobs: Array<Promise<void>> = [];
    for (const key of keys) {
      if (!this.manifest.modelle[key]) continue;
      let job = this.loading.get(key);
      if (!job) {
        job = this.loader.loadAsync(`${this.base}${key}.glb`).then(
          (gltf) => { dequantize(gltf.scene); this.scenes.set(key, gltf.scene); },
          (err) => console.warn(`KI-Modell ${key} nicht ladbar:`, err),
        );
        this.loading.set(key, job);
      }
      jobs.push(job);
    }
    return Promise.all(jobs).then(() => undefined);
  }

  isLoaded(key: string): boolean { return this.scenes.has(key); }

  /**
   * Fertig eingepasstes Modell für einen Platz: gedreht (Vorderseite zur Mitte), auf den Fußabdruck `size` mal
   * Level-Größe skaliert. Mit Füllstand rückt das Gebäude nach hinten und die Waren stehen davor.
   */
  instance(key: string, size: number, level: number, fill?: FillStage, fillKind?: MapModel): THREE.Group | null {
    const src = this.scenes.get(key);
    if (!src) return null;
    const entry = this.manifest.modelle[key] ?? {};
    const model = src.clone(true);
    model.rotation.y = Math.PI + ((entry.drehung ?? 0) * Math.PI) / 180;
    const inner = new THREE.Group();
    inner.add(model);
    const R = size * levelScale(level) * (entry.groesse ?? 1);
    const goods = fill !== undefined && fillKind && FILL_EXTENT[fillKind] ? buildFillGoods(fillKind, fill) : null;
    const share = goods ? 0.72 : 1;
    inner.scale.setScalar((R * share) / Math.max(0.1, footprint(inner)));
    const g = new THREE.Group();
    g.add(inner);
    if (goods) {
      inner.position.z = R * 0.25;
      goods.scale.setScalar(R / FILL_EXTENT[fillKind!]!);
      g.add(goods);
    }
    return g;
  }
}
