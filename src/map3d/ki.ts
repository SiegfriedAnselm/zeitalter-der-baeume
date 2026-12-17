// KI-Modelle (Runde 3, Phase 6.5/6.6): fertige .glb-Modelle aus der lokalen KI-Kette (scripts/ki-modelle/) auf ihre Plätze.
// - Lädt nur gebaute Plätze und priorisiert nach Kamera-Nähe / Sichtbarkeit (nah zuerst, Fernes/Unsichtbares im Leerlauf).
// - Unterstützt 2 Detailstufen: LOD0 (`<id>.glb`, nah) und LOD1 (`lod/<id>.glb`, fern / Sparmodus `?spar=1`).
// - Fehlt ein LOD1 (z. B. frisch übernommenes Modell ohne `lod/`), fällt die Karte automatisch auf LOD0 zurück.
// - Im Sparmodus fasst `buildLowPowerLodBatch` alle geladenen Vertex-Color-LOD1-Gebäude in wenige räumliche
//   Chunks (1 gemeinsames Material) zusammen – drastisch weniger Zeichenaufrufe bei erhaltener Frustum-Ausblendung.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { FillStage, MapModel } from '../data/map';
import { buildFillGoods, FILL_EXTENT, footprint, levelScale } from './models';
import { mergeStatic } from './merge';

export interface KiModelEntry {
  /** Zusätzliche Drehung in Grad (im Uhrzeigersinn von oben). 0 = Vorderseite des Modells (glTF +Z) schaut zur Stadtmitte. */
  drehung?: number;
  /** Größe gegenüber dem Platz (1 = füllt den Fußabdruck), falls ein Modell zu wuchtig oder zu klein wirkt. */
  groesse?: number;
}

export interface KiManifest {
  /** Optionaler Unterordner für vereinfachte LOD1-Modelle (z. B. `"lod/"`). */
  lod?: string;
  /** Schlüssel = Dateiname ohne .glb (Modell-ID aus gebaeude.json, Stufen-Varianten mit `_s2`/`_s3`). */
  modelle: Record<string, KiModelEntry>;
}

export type KiDetail = 'hi' | 'lod';

export interface KiRequest {
  key: string;
  detail: KiDetail;
  /** Kleinere Zahl = höhere Priorität (z. B. Abstand zur Kamera; ≥ 1000 = Hintergrund/Leerlauf). */
  priority: number;
}

export const KI_BASE = './models/ki/';

/** Welche Datei für Modell `id` in Stufe `tier`? Erst die Stufen-Variante (`_s3`, `_s2` …), dann das Grundmodell. */
export function kiVariant(manifest: KiManifest, id: string, tier: number): string | undefined {
  for (let t = Math.min(3, tier); t >= 1; t--) if (manifest.modelle[`${id}_s${t}`]) return `${id}_s${t}`;
  return manifest.modelle[id] ? id : undefined;
}

/** Normalisiert geladene KI-Meshes für realistisches PBR-Licht & Schatten (ohne überstrahlte Highlights). */
function prepareScene(root: THREE.Object3D, castShadow: boolean) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = castShadow;
    m.receiveShadow = true;
    const mat = m.material as THREE.MeshStandardMaterial | undefined;
    if (mat && mat.isMeshStandardMaterial) {
      if (mat.roughness < 0.48 && !mat.roughnessMap) mat.roughness = 0.80;
      mat.envMapIntensity = Math.min(mat.envMapIntensity ?? 0.55, 0.55);
    }
  });
}

const scheduleIdle = (fn: () => void) => {
  const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback;
  if (ric) ric(fn, { timeout: 180 });
  else setTimeout(fn, 60);
};

/** Gemeinsames Material für zusammengefasste Vertex-Color-LOD1-Chunks im Sparmodus. */
const sharedLowPowerLodMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  vertexColors: true,
  roughness: 0.84,
  metalness: 0.08,
  envMapIntensity: 0.50,
  side: THREE.DoubleSide,
});

/** Prüft, ob ein KI-Objekt ausschließlich aus Vertex-Color-LOD1-Meshes ohne Textur besteht. */
function isBatchableVertexColorLod(obj: THREE.Object3D): boolean {
  let found = false;
  let ok = true;
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    found = true;
    const mat = m.material as THREE.MeshStandardMaterial | undefined;
    if (!mat || Array.isArray(m.material) || mat.map || !m.geometry.getAttribute('color')) ok = false;
  });
  return found && ok;
}

/** Extrahiert eine nicht-indizierte Float32-Kopie (position, normal, color) im Welt-Raum von `root`. */
function extractWorldVertexColorGeo(mesh: THREE.Mesh, invRoot: THREE.Matrix4): THREE.BufferGeometry {
  const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
  const posAttr = src.getAttribute('position');
  const colAttr = src.getAttribute('color');
  const norAttr = src.getAttribute('normal');
  const count = posAttr.count;

  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = posAttr.getX(i);
    pos[i * 3 + 1] = posAttr.getY(i);
    pos[i * 3 + 2] = posAttr.getZ(i);
    col[i * 3] = colAttr.getX(i);
    col[i * 3 + 1] = colAttr.getY(i);
    col[i * 3 + 2] = colAttr.getZ(i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (norAttr) {
    const nor = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      nor[i * 3] = norAttr.getX(i);
      nor[i * 3 + 1] = norAttr.getY(i);
      nor[i * 3 + 2] = norAttr.getZ(i);
    }
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  } else {
    g.computeVertexNormals();
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m4 = new THREE.Matrix4().multiplyMatrices(invRoot, mesh.matrixWorld);
  g.applyMatrix4(m4);
  if (src !== mesh.geometry) src.dispose();
  return g;
}

export interface BatchableHolder {
  group: THREE.Group;
  chunk: string;
  shown: 'placeholder' | 'lod' | 'hi';
}

/**
 * Sparmodus-Batching: fasst alle geladenen Vertex-Color-LOD1-Gebäude je räumlichem Chunk (Ring/Sektor)
 * zu einem einzigen Mesh mit gemeinsamem Material zusammen. Die Einzel-Meshes werden ausgeblendet,
 * Frustum-Culling bleibt pro Chunk erhalten; Modelle ohne LOD1 (LOD0-Fallback) bleiben normal sichtbar.
 */
export function buildLowPowerLodBatch(root: THREE.Object3D, holders: BatchableHolder[]): THREE.Group {
  const batch = new THREE.Group();
  batch.userData.live = true;
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const chunks = new Map<string, THREE.BufferGeometry[]>();

  for (const h of holders) {
    // Vorherige Ausblendung zurücksetzen
    h.group.traverse((o) => {
      if (o.userData.batchedKi) o.visible = true;
    });
    if (h.shown !== 'lod') continue;
    const inner = h.group.children[0]?.children[0]; // g -> inner (KI-Modell); goods bleiben unberührt
    if (!inner || !inner.userData.sharedKi || !isBatchableVertexColorLod(inner)) continue;

    inner.updateMatrixWorld(true);
    let list = chunks.get(h.chunk);
    if (!list) chunks.set(h.chunk, (list = []));
    inner.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      list!.push(extractWorldVertexColorGeo(m, invRoot));
      m.userData.batchedKi = true;
      m.visible = false;
    });
  }

  for (const geos of chunks.values()) {
    if (!geos.length) continue;
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, sharedLowPowerLodMat);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    batch.add(mesh);
  }
  return batch;
}

export class KiModels {
  private loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private scenes = new Map<string, THREE.Object3D>();
  private loading = new Map<string, Promise<void>>();
  private failed = new Set<string>();
  private lodMissing = new Set<string>();
  private queue = new Map<string, KiRequest>();
  private active = 0;
  private idleScheduled = false;
  private notifyTimer: number | null = null;
  private listeners = new Set<() => void>();
  private idleWaiters: Array<() => void> = [];
  private castShadow = true;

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

  setCastShadow(on: boolean) {
    this.castShadow = on;
  }

  get count(): number { return Object.keys(this.manifest.modelle).length; }
  get hasLod(): boolean { return Boolean(this.manifest.lod); }

  variant(id: string, tier: number): string | undefined { return kiVariant(this.manifest, id, tier); }

  private effectiveDetail(key: string, detail: KiDetail): KiDetail {
    if (detail === 'lod' && (!this.manifest.lod || this.lodMissing.has(key))) return 'hi';
    return detail;
  }

  private cacheKey(key: string, detail: KiDetail): string {
    return `${this.effectiveDetail(key, detail)}:${key}`;
  }

  private urlFor(key: string, detail: KiDetail): string {
    const eff = this.effectiveDetail(key, detail);
    if (eff === 'lod' && this.manifest.lod) return `${this.base}${this.manifest.lod}${key}.glb`;
    return `${this.base}${key}.glb`;
  }

  isLoaded(key: string, detail: KiDetail = 'hi'): boolean {
    return this.scenes.has(this.cacheKey(key, detail));
  }

  /** Liefert das beste bereits geladene Detail für `key` (`prefer` zuerst, sonst das andere). */
  bestLoaded(key: string, prefer: KiDetail): KiDetail | null {
    const eff = this.effectiveDetail(key, prefer);
    if (this.scenes.has(`${eff}:${key}`)) return eff;
    const other: KiDetail = eff === 'hi' ? 'lod' : 'hi';
    if (this.scenes.has(`${other}:${key}`)) return other;
    return null;
  }

  onUpdate(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private scheduleNotify() {
    if (this.notifyTimer !== null) return;
    this.notifyTimer = window.setTimeout(() => {
      this.notifyTimer = null;
      for (const cb of this.listeners) cb();
    }, 90);
  }

  /** Meldet gewünschte Modelle mit Priorität an (Kamera-Nähe zuerst, Fernes im Leerlauf). */
  request(items: Iterable<KiRequest>): void {
    let added = false;
    for (const item of items) {
      if (!this.manifest.modelle[item.key]) continue;
      const eff = this.effectiveDetail(item.key, item.detail);
      const ck = `${eff}:${item.key}`;
      if (this.scenes.has(ck) || this.loading.has(ck) || this.failed.has(ck)) continue;
      const prev = this.queue.get(ck);
      if (!prev || item.priority < prev.priority) {
        this.queue.set(ck, { key: item.key, detail: eff, priority: item.priority });
        added = true;
      }
    }
    if (added) this.pump();
  }

  /** Lädt eine feste Liste direkt (kompatibel zur alten Schnittstelle). */
  preload(keys: Iterable<string>, detail: KiDetail = 'hi'): Promise<void> {
    let i = 0;
    const list: KiRequest[] = [];
    for (const key of keys) list.push({ key, detail, priority: i++ });
    this.request(list);
    return this.waitForIdle();
  }

  /** Wartet, bis alle aktuell angeforderten Modelle fertig geladen sind (für Tests & Fotos). */
  waitForIdle(): Promise<void> {
    if (this.active === 0 && this.queue.size === 0) return Promise.resolve();
    return new Promise((resolve) => this.idleWaiters.push(resolve));
  }

  private checkIdle() {
    if (this.active === 0 && this.queue.size === 0 && this.idleWaiters.length) {
      const list = this.idleWaiters.splice(0);
      for (const r of list) r();
    }
  }

  private pump() {
    const MAX_URGENT = 6;
    const MAX_IDLE = 2;
    while (this.queue.size > 0) {
      let bestCk = '';
      let bestReq: KiRequest | null = null;
      for (const [ck, req] of this.queue) {
        if (!bestReq || req.priority < bestReq.priority) {
          bestReq = req;
          bestCk = ck;
        }
      }
      if (!bestReq) break;
      const isBackground = bestReq.priority >= 1000;
      const limit = isBackground ? MAX_IDLE : MAX_URGENT;
      if (this.active >= limit) break;

      if (isBackground && this.active > 0) {
        if (!this.idleScheduled) {
          this.idleScheduled = true;
          scheduleIdle(() => {
            this.idleScheduled = false;
            this.pump();
          });
        }
        break;
      }

      this.queue.delete(bestCk);
      this.startLoad(bestCk, bestReq);
    }
    this.checkIdle();
  }

  private startLoad(ck: string, req: KiRequest) {
    this.active++;
    const job = this.loader.loadAsync(this.urlFor(req.key, req.detail)).then(
      (gltf) => {
        prepareScene(gltf.scene, this.castShadow);
        this.scenes.set(ck, gltf.scene);
        this.scheduleNotify();
      },
      (err) => {
        this.failed.add(ck);
        if (req.detail === 'lod') {
          // Fehlt ein LOD1, automatisch auf LOD0 zurückfallen
          this.lodMissing.add(req.key);
          const hiCk = `hi:${req.key}`;
          if (!this.scenes.has(hiCk) && !this.loading.has(hiCk) && !this.failed.has(hiCk)) {
            this.queue.set(hiCk, { key: req.key, detail: 'hi', priority: req.priority });
          } else {
            this.scheduleNotify();
          }
        } else {
          console.warn(`KI-Modell ${ck} nicht ladbar:`, err);
        }
      },
    ).finally(() => {
      this.loading.delete(ck);
      this.active--;
      this.pump();
      this.checkIdle();
    });
    this.loading.set(ck, job);
  }

  /**
   * Fertig eingepasstes Modell für einen Platz: gedreht (Vorderseite zur Mitte), auf den Fußabdruck `size` mal
   * Level-Größe skaliert. Mit Füllstand rückt das Gebäude nach hinten und die Waren stehen davor.
   * Markiert das KI-Teil mit `userData.sharedKi = true`, damit geteilte Geometrien beim Umbau nie zerstört werden.
   */
  instance(key: string, size: number, level: number, fill?: FillStage, fillKind?: MapModel, detail: KiDetail = 'hi'): THREE.Group | null {
    const ck = this.cacheKey(key, detail);
    const src = this.scenes.get(ck);
    if (!src) return null;
    const entry = this.manifest.modelle[key] ?? {};
    const model = src.clone(true);
    model.userData.sharedKi = true;
    model.traverse((o) => {
      o.userData.sharedKi = true;
      const m = o as THREE.Mesh;
      if (m.isMesh) { m.castShadow = this.castShadow; m.receiveShadow = true; }
    });
    model.rotation.y = Math.PI + ((entry.drehung ?? 0) * Math.PI) / 180;
    const inner = new THREE.Group();
    inner.userData.sharedKi = true;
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
      mergeStatic(goods);
      g.add(goods);
    }
    return g;
  }
}
