import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { mapSlots } from '../src/data/map';
import { BAU_PROBE_SPECS } from '../src/map3d/bau/buildings';
import type { BauKit } from '../src/map3d/bau/kit';
import { sternwarteModel } from '../src/map3d/bau/sternwarte';

const kit = () => ({ mats: { iron: new THREE.MeshStandardMaterial(), glassWarm: new THREE.MeshStandardMaterial() } }) as unknown as BauKit;
const triangles = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) n += m.geometry.getAttribute('position').count / 3; });
  return n;
};

describe('Sternwarte (?bau=1)', () => {
  it('Die Fern-Fassung ist viel leichter, aber gleich groß; Kuppel und Zeiger sind in beiden Fassungen da', () => {
    const k = kit(), near = sternwarteModel(k), far = sternwarteModel(k, true);
    expect(triangles(far)).toBeLessThan(25000);
    expect(triangles(near)).toBeLessThan(150000);
    expect(triangles(near)).toBeGreaterThan(triangles(far) * 4);
    const a = new THREE.Box3().setFromObject(near), b = new THREE.Box3().setFromObject(far);
    for (const key of ['x', 'y', 'z'] as const) {
      expect(Math.abs(a.min[key] - b.min[key])).toBeLessThan(0.1);
      expect(Math.abs(a.max[key] - b.max[key])).toBeLessThan(0.1);
    }
    for (const g of [near, far]) for (const name of ['kuppel', 'sonne', 'mond']) expect(g.getObjectByName(name)).toBeTruthy();
  });

  it('enthält nur gültige Zahlen', () => {
    sternwarteModel(kit()).traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      for (const name of ['position', 'normal', 'uv', 'color']) expect((m.geometry.getAttribute(name).array as Float32Array).every(Number.isFinite)).toBe(true);
    });
  });

  it('steht auf ihrem Platz aus dem Bebauungsplan', () => {
    const slot = mapSlots.find((s) => s.id === 'k_observatory')!;
    expect(BAU_PROBE_SPECS.k_observatory.age).toBe(slot.age);
  });
});
