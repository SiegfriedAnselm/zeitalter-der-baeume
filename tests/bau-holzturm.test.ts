import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { TOWER_SIZE } from '../src/data/map';
import { buildHolzturm, holzturmModel } from '../src/map3d/bau/holzturm';
import type { BauKit } from '../src/map3d/bau/kit';
import type { Anim } from '../src/map3d/models';

const kit = () => ({ mats: { iron: new THREE.MeshStandardMaterial(), glassWarm: new THREE.MeshStandardMaterial() } }) as unknown as BauKit;
const meshes = (g: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); });
  return out;
};
const triangles = (g: THREE.Object3D) => meshes(g).reduce((n, m) => n + (m.geometry.index ?? m.geometry.getAttribute('position')).count / 3, 0);

describe('Holzturm im Code (?bau=1)', () => {
  it('Die Fern-Fassung ist sehr leicht (bis zu 36 Türme) und gleich groß', () => {
    const k = kit(), near = holzturmModel(k), far = holzturmModel(k, true);
    expect(triangles(far)).toBeLessThan(3000);
    expect(meshes(far).length).toBeLessThanOrEqual(4);
    const a = new THREE.Box3().setFromObject(near), b = new THREE.Box3().setFromObject(far);
    for (const key of ['x', 'y', 'z'] as const) {
      expect(Math.abs(a.min[key] - b.min[key])).toBeLessThan(0.15);
      expect(Math.abs(a.max[key] - b.max[key])).toBeLessThan(0.15);
    }
  });

  it('Die Pfosten stehen innerhalb der Turm-Standfläche', () => {
    // Fern-Fassung: tragende Teile ohne Kleinkram; der Boden (transparent) darf weicher auslaufen
    const body = meshes(holzturmModel(kit(), true)).filter((m) => !(m.material as THREE.Material).transparent);
    let r = 0;
    for (const m of body) {
      const p = m.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.01) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i)));
    }
    expect(r).toBeGreaterThan(1);
    expect(r).toBeLessThan(TOWER_SIZE + 0.4);
  });

  it('Der Wimpel erscheint ab Level 5, die Animation läuft ohne Nahfassung', () => {
    const k = kit(), anims: Anim[] = [];
    const low = buildHolzturm(k, 3, anims), high = buildHolzturm(k, 5, anims);
    for (const a of anims) a(1.5, 0.016);
    expect(low.getObjectByName('wimpel')!.visible).toBe(false);
    expect(high.getObjectByName('wimpel')!.visible).toBe(true);
  });
});
