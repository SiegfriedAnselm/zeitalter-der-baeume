// Zwei Detailstufen je Gebäude: einfache Fassung für die Ferne, volle Fassung beim Heranzoomen.
// - Die volle Fassung entsteht erst, wenn die Kamera das erste Mal nahe kommt (kurzer Start, wenig Speicher)
// - Beide Fassungen bleiben je Baukasten im Speicher: Baut die Karte sich neu auf, sind sie sofort wieder da
import * as THREE from 'three';

type Templates = Map<string, { far: THREE.Group; near?: THREE.Group }>;
const cache = new WeakMap<object, Templates>();

/** Geometrien gehören dem Zwischenspeicher; `disposeTree` der Karte lässt sie mit `sharedGeo` in Ruhe. */
function template(g: THREE.Group): THREE.Group {
  g.traverse((o) => { o.userData.sharedGeo = true; });
  return g;
}

/** Wirft alle Modelle weg, deren Schlüssel mit `prefix` beginnt, außer `key` (z. B. die Ware der anderen Füllstände eines Lagers). */
export function keepOnly(owner: object, prefix: string, key: string) {
  const all = cache.get(owner);
  for (const [k, e] of all ?? []) if (k.startsWith(prefix) && k !== key) {
    all!.delete(k);
    for (const g of [e.far, e.near]) g?.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }
}

/**
 * Einsatz in einem Gebäude (Beispiel `windmuehle.ts`):
 *   const model = new DetailModel(kit, 'name', (far) => meinModell(kit, far), 75);
 *   live(model); group.add(model);
 * `far` = true baut die einfache Fassung (gleicher Grundriss wie die volle, damit die Größe stimmt).
 * Bewegte Teile bekommen einen `name`; die Animation holt sie je Bild über `model.parts(name)`.
 * Der Schlüssel muss alles enthalten, was das Aussehen ändert (Gebäude, Stufe, Epoche).
 *
 * Muss mit `live()` markiert werden, damit `mergeStatic` die Teile nicht zusammenfasst.
 */
export class DetailModel extends THREE.LOD {
  private readonly entry: { far: THREE.Group; near?: THREE.Group };
  private readonly farModel: THREE.Group;
  private nearModel: THREE.Group | null = null;
  private pending = false;

  /** `distance` = Kameraabstand in Metern, ab dem die einfache Fassung reicht. */
  constructor(owner: object, readonly key: string, private readonly make: (far: boolean) => THREE.Group, private readonly distance: number) {
    super();
    let all = cache.get(owner);
    if (!all) cache.set(owner, (all = new Map()));
    let entry = all.get(key);
    if (!entry) all.set(key, (entry = { far: template(make(true)) }));
    this.entry = entry;
    this.farModel = entry.far.clone();
    this.addLevel(this.farModel, 0);
  }

  /** Alle vorhandenen Teile mit diesem Namen (in beiden Fassungen), z. B. drehende Flügel. */
  parts(name: string): THREE.Object3D[] {
    return [this.farModel, this.nearModel].flatMap((g) => g?.getObjectByName(name) ?? []);
  }

  private attachNear() {
    this.nearModel = this.entry.near!.clone();
    // Sparmodus schaltet Schatten an den Teilen der einfachen Fassung ab: genauso übernehmen
    let shadows = false;
    this.farModel.traverse((o) => { shadows ||= (o as THREE.Mesh).isMesh && o.castShadow; });
    if (!shadows) this.nearModel.traverse((o) => { o.castShadow = false; });
    this.levels[0].distance = this.distance;
    this.levels[0].hysteresis = 0.08;
    this.addLevel(this.nearModel, 0);
    // entsteht mitten im Bild: ohne Weltmatrix stünde das Gebäude ein Bild lang in der Kartenmitte (Aufblitzen)
    this.nearModel.updateWorldMatrix(false, true);
  }

  update(camera: THREE.Camera) {
    if (!this.nearModel) {
      const e = this.matrixWorld.elements, c = camera.matrixWorld.elements;
      if (Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]) < this.distance) {
        if (this.entry.near) this.attachNear();
        else if (!this.pending) {
          // nicht mitten im Bild bauen: bis dahin bleibt die einfache Fassung stehen
          this.pending = true;
          setTimeout(() => { this.entry.near ??= template(this.make(false)); }, 0);
        }
      }
    }
    super.update(camera);
  }
}
