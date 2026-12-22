// Rahmen für Werkhöfe der Jungsteinzeit (zuerst Sägewerk, Spitzenmacher, Rüstmacher), gedacht auch für die nächsten Werkstätten:
// beide Fassungen, Bannerpfahl, Fackeln und beliebige bewegte Teile. Das Gebäude selbst liefert nur `fill` und `moving`.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { jung, log, OCHRE as RED, POLE, type Ctx } from './jungstein';
import type { BauKit } from './kit';
import { banner, flicker, torch, torchFlames, type BannerStyle } from './krieger';
import { torchGlow } from './lager';
import { pol, v3, type V } from './teile';
import { UrzeitBuilder, urzeitMaterials } from './urzeit';

/** Bewegtes Teil: eigene Gruppe mit Drehpunkt `at`, um `ry` gedreht; `move` bekommt die innere Gruppe (Ruhelage = Ursprung) und die Zeit. */
export interface Moving { name: string; at: V; ry?: number; build: (t: UrzeitBuilder, x: Ctx) => void; move: (o: THREE.Object3D, t: number) => void }
export interface WorkYard {
  key: string;
  /** Kameraabstand, ab dem die einfache Fassung reicht. */
  distance: number;
  fill: (t: UrzeitBuilder, x: Ctx) => void;
  /** Bannerpfahl: Fußpunkt, Höhe und Zeichen. */
  sign: V; signH?: number; motif: BannerStyle['motif'];
  torches: V[];
  moving?: Moving[];
  seed: number;
}

/** Eine Fassung des Hofs; Banner, Fackelflammen und bewegte Teile sind eigene Gruppen. */
export function yardModel(kit: BauKit, far: boolean, s: WorkYard): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far), H = s.signH ?? 2.75, x = jung(t);
  t.stones = [8, 5];
  s.fill(t, x);
  log(x, s.sign.clone().setY(-0.05), s.sign.clone().setY(H), 0.07, 0.055, POLE, s.seed, 0.01);
  for (let i = 0; i < 5; i++) t.pebble(pol(i * 1.26, 0.17, 0.05).add(s.sign), 0.12, 0.09, 0.11, s.seed + 1 + i);
  s.torches.forEach((p, i) => torch(t, p, s.seed + 10 + i * 5));
  const g = t.b.build([m.soil, m.ember]);
  const part = (p: Omit<Moving, 'move'>) => {
    const q = new UrzeitBuilder(m, !far, far), o = new THREE.Group();
    q.stones = [8, 5];
    p.build(q, jung(q));
    const inner = q.b.build();
    inner.name = p.name;
    o.position.copy(p.at); o.rotation.y = p.ry ?? 0;
    g.add(o.add(inner));
  };
  part({ name: 'banner', at: s.sign.clone().add(v3(0, H - 0.23, 0.1)), build: (q) => banner(q, 0.7, 1.0, { ground: 0xe9d3a4, motif: s.motif, ink: 0x5a3626, trim: RED }, s.seed + 30) });
  s.moving?.forEach(part);
  if (!far) torchFlames(g, m, s.torches);
  return g;
}

/** Werkhof fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle. */
export function buildWorkYard(kit: BauKit, daylight: DaylightState, anims: Anim[], s: WorkYard): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, s.key, (far) => yardModel(kit, far, s), s.distance);
  live(model);
  g.add(model);
  anims.push((t) => {
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    s.torches.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
    for (const p of s.moving ?? []) for (const o of model.parts(p.name)) p.move(o, t);
  });
  torchGlow(g, kit, daylight, s.torches);
  return g;
}
