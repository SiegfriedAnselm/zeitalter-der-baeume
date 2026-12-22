import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { BauKit } from '../src/map3d/bau/kit';
import { lokwerkModel } from '../src/map3d/bau/lokwerk';

describe('Lokwerk (r_locoworks, ?bau=1)', () => {
  it('hat eine leichte Fern-Fassung mit gleichem Grundriss und denselben bewegten Teilen', () => {
    const kit = { mats: { iron: new THREE.MeshStandardMaterial(), glassWarm: new THREE.MeshStandardMaterial() } } as unknown as BauKit;
    const near = lokwerkModel(kit), far = lokwerkModel(kit, true);
    const triangles = (g: THREE.Object3D) => {
      let n = 0;
      g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) n += m.geometry.getAttribute('position').count / 3; });
      return n;
    };
    expect(triangles(far)).toBeLessThan(20000);
    expect(triangles(near)).toBeLessThan(180000);
    const a = new THREE.Box3().setFromObject(near), b = new THREE.Box3().setFromObject(far);
    for (const key of ['x', 'z'] as const) {
      expect(Math.abs(a.min[key] - b.min[key])).toBeLessThan(0.1);
      expect(Math.abs(a.max[key] - b.max[key])).toBeLessThan(0.1);
      // Kreis mit 9,6 m Radius: Der Platz in map.ts (10 m) reicht auch auf Level 5
      expect(Math.max(-a.min[key], a.max[key])).toBeLessThan(9.6);
    }
    for (const g of [near, far]) for (const name of ['katze', 'last']) expect(g.getObjectByName(name)).toBeDefined();
  });
});
