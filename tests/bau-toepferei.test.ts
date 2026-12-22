import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { BauKit } from '../src/map3d/bau/kit';
import { toepfereiModel } from '../src/map3d/bau/toepferei';

const kit = () => ({ mats: {} }) as unknown as BauKit;
const triangles = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) n += m.geometry.getAttribute('position').count / 3; });
  return n;
};

describe('Töpferei im Code (?bau=1)', () => {
  const k = kit(), near = toepfereiModel(k), far = toepfereiModel(k, true);

  it('Die Fern-Fassung ist viel leichter, aber gleich groß', () => {
    expect(triangles(far)).toBeLessThan(16000);
    expect(triangles(near)).toBeGreaterThan(triangles(far) * 4);
    expect(triangles(near)).toBeLessThan(150000);
    const a = new THREE.Box3().setFromObject(near), b = new THREE.Box3().setFromObject(far);
    for (const axis of ['x', 'y', 'z'] as const) {
      expect(Math.abs(a.max[axis] - b.max[axis])).toBeLessThan(0.45);
      expect(Math.abs(a.min[axis] - b.min[axis])).toBeLessThan(0.45);
    }
  });

  it('Beide Fassungen haben die drehende Töpferscheibe und nur gültige Punkte', () => {
    for (const g of [near, far]) {
      expect(g.getObjectByName('scheibe')).toBeTruthy();
      g.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) for (const key of ['position', 'normal', 'color']) expect((m.geometry.getAttribute(key).array as Float32Array).every(Number.isFinite)).toBe(true);
      });
    }
  });
});
