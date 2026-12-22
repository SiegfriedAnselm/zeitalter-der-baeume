import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { mapSlots } from '../src/data/map';
import { BAU_PROBE_SPECS } from '../src/map3d/bau/buildings';
import { animateFusionsreaktor, fusionsreaktorModel } from '../src/map3d/bau/fusionsreaktor';

const triangles = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) n += (m.geometry.index ?? m.geometry.getAttribute('position')).count / 3; });
  return n;
};

describe('Fusionsreaktor (?bau=1)', () => {
  const owner = {}, near = fusionsreaktorModel(owner), far = fusionsreaktorModel(owner, true);

  it('steht auf seinem geplanten Platz und füllt ihn in beiden Fassungen gleich aus', () => {
    const slot = mapSlots.find((s) => s.id === 'r_fusion')!;
    expect(BAU_PROBE_SPECS.r_fusion.age).toBe(slot.age);
    const a = new THREE.Box3().setFromObject(near), b = new THREE.Box3().setFromObject(far);
    for (const key of ['x', 'y', 'z'] as const) {
      expect(Math.abs(a.min[key] - b.min[key])).toBeLessThan(0.1);
      expect(Math.abs(a.max[key] - b.max[key])).toBeLessThan(0.1);
    }
    for (const v of [-a.min.x, a.max.x, -a.min.z, a.max.z]) {
      expect(v).toBeLessThanOrEqual(slot.size);
      expect(v).toBeGreaterThan(slot.size * 0.97);
    }
  });

  it('ist von weitem viel leichter und hat keine kaputten Eckpunkte', () => {
    expect(triangles(far)).toBeLessThan(32000);
    expect(triangles(near)).toBeGreaterThan(triangles(far) * 5);
    for (const g of [near, far]) g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) for (const k of ['position', 'normal']) expect((m.geometry.getAttribute(k).array as Float32Array).every(Number.isFinite)).toBe(true);
    });
  });

  it('dreht die Lüfterräder in beiden Fassungen', () => {
    animateFusionsreaktor(owner, [near, far], 1);
    for (const g of [near, far]) expect(g.getObjectByName('luefter')!.children.map((f) => f.rotation.y !== 0)).toEqual([true, true, true]);
  });
});
