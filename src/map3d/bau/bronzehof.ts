// Rahmen für Gebäude der Bronzezeit (zuerst Palast, Schreiber, Stall): beide Fassungen, wehende Wimpel, Flammen, bewegte Teile und
// nachts Lichtkreise auf dem Boden. Das Gebäude selbst liefert nur `fill`. Bauteile: `bronze.ts`, für Holz, Stroh und Krüge auch `urzeit.ts` und `jungstein.ts`.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { bronzeMaterials, mast, pennant, waveFlag, type BronzeMaterials } from './bronze';
import { DetailModel } from './detail';
import { jung, type Ctx } from './jungstein';
import type { BauKit } from './kit';
import { flicker } from './krieger';
import { torchGlow } from './lager';
import { v3, type PartBin, type V } from './teile';
import { buildFlame, UrzeitBuilder, urzeitMaterials } from './urzeit';

export interface Flag { at: V; top: number; len: number; h: number; dir: 1 | -1; color: number }
export interface BronzeYard {
  key: string;
  /** Kameraabstand, ab dem die einfache Fassung reicht. */
  distance: number;
  /** Eigener Teile-Sammler (Antike), sonst `PartBin`. */
  bin?: (far: boolean) => PartBin;
  fill: (t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) => void;
  flags: Flag[];
  /** Flammen in Feuerbecken: Fußpunkt der Flamme, Größe, Bodenhöhe des Lichtkreises. */
  flames: Array<{ at: V; size: number; floor?: number }>;
  moving?: Array<{ name: string; at: V; ry?: number; build: (t: UrzeitBuilder, m: BronzeMaterials, x: Ctx) => void; move: (o: THREE.Object3D, t: number) => void }>;
}

/** Eine Fassung des Gebäudes. */
export function bronzeModel(kit: BauKit, far: boolean, s: BronzeYard): THREE.Group {
  const um = urzeitMaterials(kit, far), m = bronzeMaterials(kit, far), t = new UrzeitBuilder(um, !far, far, s.bin?.(far));
  t.stones = [8, 5];
  s.fill(t, m, jung(t));
  for (const [i, f] of s.flags.entries()) mast(t.b, m, f.at, f.top, i);
  const g = t.b.build([m.soil, m.mudbrick]);
  for (const [i, f] of s.flags.entries()) {
    const flag = pennant(t.b, m, f.len, f.h, f.dir, f.color);
    flag.name = `wimpel${i}`;
    flag.position.copy(f.at).setY(f.at.y + f.top - f.h * 0.7);
    g.add(flag);
  }
  for (const p of s.moving ?? []) {
    const q = new UrzeitBuilder(um, !far, far, s.bin?.(far)), o = new THREE.Group();
    q.stones = [8, 5];
    p.build(q, m, jung(q));
    const inner = q.b.build();
    inner.name = p.name;
    o.position.copy(p.at); o.rotation.y = p.ry ?? 0;
    g.add(o.add(inner));
  }
  if (!far) for (const [i, f] of s.flames.entries()) {
    const o = new THREE.Group(), flame = buildFlame(um);
    flame.name = `flamme${i}`;
    o.position.copy(f.at); o.scale.setScalar(f.size);
    g.add(o.add(flame));
  }
  return g;
}

/** Gebäude fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. */
export function buildBronzeYard(kit: BauKit, daylight: DaylightState, anims: Anim[], s: BronzeYard): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, s.key, (far) => bronzeModel(kit, far, s), s.distance);
  live(model);
  g.add(model);
  anims.push((t) => {
    s.flags.forEach((f, i) => { for (const o of model.parts(`wimpel${i}`)) waveFlag(o as THREE.Mesh, t, i * 2.3, f.len); });
    s.flames.forEach((_, i) => { for (const o of model.parts(`flamme${i}`)) flicker(o, t, i); });
    for (const p of s.moving ?? []) for (const o of model.parts(p.name)) p.move(o, t);
  });
  torchGlow(g, kit, daylight, s.flames.map((f) => v3(f.at.x, f.floor ?? 0, f.at.z)));
  return g;
}
